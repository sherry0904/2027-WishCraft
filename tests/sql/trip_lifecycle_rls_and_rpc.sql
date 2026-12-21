-- ============================================================================
-- 隔離 PostgreSQL 驗證腳本：驗證 20261221_trip_lifecycle.sql 的 RPC、約束與 RLS
-- 使用方式（在隔離的本機 PostgreSQL 空資料庫，先載入 supabase/schema.sql 與
-- supabase/migrations/20261221_trip_lifecycle.sql 後執行）：
--   psql "$ISOLATED_TEST_DB_URL" -f tests/sql/trip_lifecycle_rls_and_rpc.sql
-- 預設整個測試在交易內執行並 rollback，不殘留測試資料。
-- 切勿在真實線上 Supabase 執行！
-- ============================================================================
\set ON_ERROR_STOP on

begin;

-- 測試輔助：在隔離環境模擬 auth.uid()（若為 Supabase 測試實例則使用 JWT claims）
create or replace function pg_temp.set_test_user(p_uid uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_uid::text, ''), true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid::text, 'role', 'authenticated')::text, true);
end;
$$;

do $$
declare
  u_a uuid := '11111111-1111-4111-8111-111111111111';
  u_b uuid := '22222222-2222-4222-8222-222222222222';
  u_c uuid := '33333333-3333-4333-8333-333333333333';
  s1_id uuid;
  s1_code text;
  s1_retry_id uuid;
  s2_id uuid;
  s2_code text;
  joined_id uuid;
  v_archived boolean;
  v_count integer;
begin
  -- 準備 3 位測試帳號（隔離資料庫 auth.users 與 profiles）
  insert into auth.users (id, email)
  values (u_a, 'a@test.local'), (u_b, 'b@test.local'), (u_c, 'c@test.local')
  on conflict (id) do nothing;

  insert into public.profiles (id, display_name, has_completed_onboarding)
  values (u_a, '旅人 A', true), (u_b, '旅人 B', true), (u_c, '旅人 C', true)
  on conflict (id) do nothing;

  -- 切換為前端 authenticated 角色以驗證真實 RLS
  execute 'set local role authenticated';

  -- 1. A 建立旅程 1，重試應回傳同一趟不重複建房
  perform pg_temp.set_test_user(u_a);
  select space_id, invite_code into s1_id, s1_code from public.create_space_for_user('旅程一', '一起吃早午餐');
  select space_id into s1_retry_id from public.create_space_for_user('旅程一重試', '心願');
  if s1_id is distinct from s1_retry_id then
    raise exception 'create_space_for_user retry created duplicate space';
  end if;

  -- 2. B 加入旅程 1，重試應安全回傳同一 space_id
  perform pg_temp.set_test_user(u_b);
  joined_id := public.join_space_by_code(s1_code);
  if joined_id is distinct from s1_id then
    raise exception 'B failed to join space 1';
  end if;
  if public.join_space_by_code(s1_code) is distinct from s1_id then
    raise exception 'B retry join failed';
  end if;

  -- 3. C 嘗試加入已滿 2 人的旅程 1，應被 P1003 阻擋
  perform pg_temp.set_test_user(u_c);
  begin
    perform public.join_space_by_code(s1_code);
    raise exception 'C should not join full space 1';
  exception when sqlstate 'P1003' then null;
  end;

  -- 4. 負向安全測試：前端不得直接修改生命週期欄位
  perform pg_temp.set_test_user(u_a);
  begin
    update public.space_members set status = 'left' where space_id = s1_id and user_id = u_a;
    raise exception 'direct status tamper should be blocked';
  exception when raise_exception then null;
  end;

  begin
    update public.spaces set status = 'archived' where id = s1_id;
    raise exception 'direct archive tamper should be blocked';
  exception when raise_exception then null;
  end;

  -- 5. 雙方皆在場時，A 不可單方面封存旅程 1（應報 P1005）
  begin
    perform * from public.archive_current_space(s1_id);
    raise exception 'archive should fail while partner is active';
  exception when sqlstate 'P1005' then null;
  end;

  -- 6. B 離開旅程 1 → 旅程 1 維持 active、B 位置保留；B 開啟旅程 2
  perform pg_temp.set_test_user(u_b);
  select archived into v_archived from public.leave_current_space(s1_id);
  if v_archived then
    raise exception 'space 1 should remain active when A is still in it';
  end if;

  -- 負向 RLS：B 離開後不可再讀取旅程 1，亦不可讀取 A 的 profile
  select count(*) into v_count from public.spaces where id = s1_id;
  if v_count <> 0 then
    raise exception 'departed B can still read space 1';
  end if;
  select count(*) into v_count from public.profiles where id = u_a;
  if v_count <> 0 then
    raise exception 'departed B can still read A profile';
  end if;

  -- B 開啟旅程 2，C 加入旅程 2
  select space_id, invite_code into s2_id, s2_code from public.create_space_for_user('B的新旅程', '去海邊');
  perform pg_temp.set_test_user(u_c);
  if public.join_space_by_code(s2_code) is distinct from s2_id then
    raise exception 'C failed to join space 2';
  end if;

  -- 負向 RLS：A 看得到旅程 1（含 B 的保留位置），但看不到旅程 2 與 C 的 profile
  perform pg_temp.set_test_user(u_a);
  select count(*) into v_count from public.space_members where space_id = s1_id;
  if v_count <> 2 then
    raise exception 'A should see both seats (including preserved left seat) in space 1';
  end if;
  select count(*) into v_count from public.spaces where id = s2_id;
  if v_count <> 0 then
    raise exception 'A should never see B new space 2';
  end if;
  select count(*) into v_count from public.profiles where id = u_c;
  if v_count <> 0 then
    raise exception 'A should never see C profile';
  end if;

  -- 7. B 仍在旅程 2 時，輸入旅程 1 邀請碼應被 P1002 阻擋
  perform pg_temp.set_test_user(u_b);
  begin
    perform public.join_space_by_code(s1_code);
    raise exception 'B should be blocked from rejoining space 1 while active in space 2';
  exception when sqlstate 'P1002' then null;
  end;

  -- 8. B 離開旅程 2、C 也離開旅程 2 → 旅程 2 自動封存
  select archived into v_archived from public.leave_current_space(s2_id);
  if v_archived then
    raise exception 'space 2 should stay active while C is still in it';
  end if;
  perform pg_temp.set_test_user(u_c);
  select archived into v_archived from public.leave_current_space(s2_id);
  if not v_archived then
    raise exception 'space 2 should auto-archive when last active member leaves';
  end if;

  -- 9. B 持 A 的邀請碼重返旅程 1 → 恢復原本保留位置，不新增第 3 個位置
  perform pg_temp.set_test_user(u_b);
  if public.join_space_by_code(s1_code) is distinct from s1_id then
    raise exception 'B failed to rejoin space 1';
  end if;
  select count(*) into v_count from public.space_members where space_id = s1_id;
  if v_count <> 2 then
    raise exception 'rejoin should reuse preserved seat without creating a 3rd row';
  end if;

  -- 10. B 再次離開後，A 主動封存旅程 1 → 封存後雙方皆不可讀取亦不可再加入
  select archived into v_archived from public.leave_current_space(s1_id);
  perform pg_temp.set_test_user(u_a);
  select archived into v_archived from public.archive_current_space(s1_id);
  if not v_archived then
    raise exception 'A failed to archive space 1';
  end if;

  select count(*) into v_count from public.spaces where id = s1_id;
  if v_count <> 0 then
    raise exception 'archived space 1 should no longer be visible to A via client RLS';
  end if;

  perform pg_temp.set_test_user(u_b);
  begin
    perform public.join_space_by_code(s1_code);
    raise exception 'archived space 1 should reject rejoin';
  exception when sqlstate 'P1001' then null;
  end;
end;
$$;

select 'trip_lifecycle_rls_and_rpc: all assertions passed' as result;
rollback;
