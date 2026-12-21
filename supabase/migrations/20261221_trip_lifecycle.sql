-- ============================================================================
-- WishCraft · 旅程生命週期遷移草案（一人一趟進行中旅程、保留位置、離開、封存、RLS）
-- 執行前請先以 supabase/checks/trip_lifecycle_preflight.sql 確認現有資料無異常，
-- 並先備份資料庫。此腳本不自動刪除或覆寫任何異常成員資料，若偵測到違規會直接中止回滾。
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 0. 遷移前安全檢查（不修改資料；有異常即中止）
-- ----------------------------------------------------------------------------
do $$
declare
  multi_user_count integer;
  oversized_space_count integer;
begin
  select count(*) into multi_user_count
  from (
    select user_id
    from public.space_members
    group by user_id
    having count(*) > 1
  ) t;

  -- 若 status 欄位尚未建立，直接禁止多筆成員；若已重跑遷移，改檢查多筆 active 成員
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'space_members'
      and column_name = 'status'
  ) then
    execute $q$
      select count(*)
      from (
        select user_id
        from public.space_members
        where status = 'active'
        group by user_id
        having count(*) > 1
      ) t
    $q$ into multi_user_count;
  end if;

  if multi_user_count > 0 then
    raise exception '遷移中止：偵測到 % 位使用者同時有多筆進行中旅程紀錄，請先人工確認後再執行遷移。', multi_user_count;
  end if;

  select count(*) into oversized_space_count
  from (
    select space_id
    from public.space_members
    group by space_id
    having count(*) > 2
  ) t;

  if oversized_space_count > 0 then
    raise exception '遷移中止：偵測到 % 個空間成員超過 2 人，請先人工確認後再執行遷移。', oversized_space_count;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. 擴充 spaces 與 space_members 欄位（additive / 可重跑）
-- ----------------------------------------------------------------------------
alter table public.spaces
  add column if not exists status text not null default 'active',
  add column if not exists archived_at timestamptz,
  add column if not exists archived_reason text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'spaces_status_check'
  ) then
    alter table public.spaces
      add constraint spaces_status_check
      check (status in ('active', 'archived'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'spaces_archived_reason_check'
  ) then
    alter table public.spaces
      add constraint spaces_archived_reason_check
      check (archived_reason is null or archived_reason in ('all_left', 'archived_by_remaining_member'));
  end if;
end;
$$;

alter table public.space_members
  add column if not exists seat_number integer,
  add column if not exists status text not null default 'active',
  add column if not exists left_at timestamptz,
  add column if not exists rejoined_at timestamptz;

-- 補齊既有成員的 seat_number（依加入時間順序分配 1、2）
with ranked as (
  select
    id,
    row_number() over (partition by space_id order by joined_at asc, id asc) as rn
  from public.space_members
  where seat_number is null
)
update public.space_members m
set seat_number = r.rn
from ranked r
where m.id = r.id;

alter table public.space_members
  alter column seat_number set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'space_members_seat_number_check'
  ) then
    alter table public.space_members
      add constraint space_members_seat_number_check
      check (seat_number in (1, 2));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'space_members_status_check'
  ) then
    alter table public.space_members
      add constraint space_members_status_check
      check (status in ('active', 'left'));
  end if;
end;
$$;

-- 每個空間固定 2 個不重複位置（保留位置不可被第三人覆蓋）
create unique index if not exists idx_space_members_space_seat
  on public.space_members (space_id, seat_number);

-- 資料庫層級權威限制：每人同時最多只能有一筆「進行中」旅程位置
create unique index if not exists idx_space_members_one_active_per_user
  on public.space_members (user_id)
  where status = 'active';

-- ----------------------------------------------------------------------------
-- 2. 防止前端直接竄改生命週期欄位（僅允許透過已審查 RPC 異動）
-- ----------------------------------------------------------------------------
create or replace function public.guard_space_member_lifecycle_columns()
returns trigger
language plpgsql
as $$
begin
  if current_setting('wishcraft.lifecycle_rpc', true) = 'on' then
    return new;
  end if;

  if new.space_id is distinct from old.space_id
     or new.user_id is distinct from old.user_id
     or new.seat_number is distinct from old.seat_number
     or new.role is distinct from old.role
     or new.status is distinct from old.status
     or new.left_at is distinct from old.left_at
     or new.rejoined_at is distinct from old.rejoined_at then
    raise exception '不可直接修改旅程成員狀態或位置，請透過系統流程操作。';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_space_member_lifecycle_columns on public.space_members;
create trigger trg_guard_space_member_lifecycle_columns
  before update on public.space_members
  for each row
  execute function public.guard_space_member_lifecycle_columns();

create or replace function public.guard_space_lifecycle_columns()
returns trigger
language plpgsql
as $$
begin
  if current_setting('wishcraft.lifecycle_rpc', true) = 'on' then
    return new;
  end if;

  if new.status is distinct from old.status
     or new.archived_at is distinct from old.archived_at
     or new.archived_reason is distinct from old.archived_reason then
    raise exception '不可直接修改旅程封存狀態，請透過封存流程操作。';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_space_lifecycle_columns on public.spaces;
create trigger trg_guard_space_lifecycle_columns
  before update on public.spaces
  for each row
  execute function public.guard_space_lifecycle_columns();

-- ----------------------------------------------------------------------------
-- 3. 更新 RLS 輔助函式與權限規則
--    規則：只有「進行中旅程」的「進行中成員」可存取空間與互動資料；
--          已離開者或已封存空間皆無法透過前端 RLS 讀寫。
-- ----------------------------------------------------------------------------
create or replace function public.is_space_member(target_space_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.space_members m
    join public.spaces s on s.id = m.space_id
    where m.space_id = target_space_id
      and m.user_id = auth.uid()
      and m.status = 'active'
      and s.status = 'active'
  );
$$;

-- profiles：自己可讀；進行中旅程的參與者可讀同空間另一位成員（含已離開保留位置）的公開顯示資料，
-- 但已離開者無法再讀原旅伴，亦無法透過原旅程探知對方新旅程。
drop policy if exists "profiles_select_self_or_partner" on public.profiles;
create policy "profiles_select_self_or_partner" on public.profiles
  for select using (
    id = auth.uid()
    or exists (
      select 1
      from public.space_members m1
      join public.spaces s on s.id = m1.space_id
      join public.space_members m2 on m2.space_id = m1.space_id
      where m1.user_id = auth.uid()
        and m1.status = 'active'
        and s.status = 'active'
        and m2.user_id = profiles.id
    )
  );

-- spaces：僅進行中成員可讀／更新；建立新空間統一改由 create_space_for_user RPC 執行
drop policy if exists "spaces_select_member" on public.spaces;
create policy "spaces_select_member" on public.spaces
  for select using (public.is_space_member(id));

drop policy if exists "spaces_insert_auth" on public.spaces;

drop policy if exists "spaces_update_member" on public.spaces;
create policy "spaces_update_member" on public.spaces
  for update using (public.is_space_member(id))
  with check (public.is_space_member(id));

-- space_members：進行中成員可讀同空間兩個位置（供顯示「旅伴已離開」）；
-- 僅允許更新自己於進行中旅程的目標欄位，禁止前端直接 INSERT / DELETE。
drop policy if exists "space_members_select_member" on public.space_members;
create policy "space_members_select_member" on public.space_members
  for select using (public.is_space_member(space_id));

drop policy if exists "space_members_modify_self" on public.space_members;
drop policy if exists "space_members_update_self" on public.space_members;
create policy "space_members_update_self" on public.space_members
  for update
  using (user_id = auth.uid() and status = 'active' and public.is_space_member(space_id))
  with check (user_id = auth.uid() and status = 'active' and public.is_space_member(space_id));

-- stages / habits / checkins / metric_logs：同時要求本人且屬於進行中旅程
drop policy if exists "stages_modify_self" on public.stages;
create policy "stages_modify_self" on public.stages
  for all
  using (user_id = auth.uid() and public.is_space_member(space_id))
  with check (user_id = auth.uid() and public.is_space_member(space_id));

drop policy if exists "habits_modify_self" on public.habits;
create policy "habits_modify_self" on public.habits
  for all
  using (user_id = auth.uid() and public.is_space_member(space_id))
  with check (user_id = auth.uid() and public.is_space_member(space_id));

drop policy if exists "checkins_modify_self" on public.checkins;
create policy "checkins_modify_self" on public.checkins
  for all
  using (user_id = auth.uid() and public.is_space_member(space_id))
  with check (user_id = auth.uid() and public.is_space_member(space_id));

drop policy if exists "metric_logs_modify_self" on public.metric_logs;
create policy "metric_logs_modify_self" on public.metric_logs
  for all
  using (user_id = auth.uid() and public.is_space_member(space_id))
  with check (user_id = auth.uid() and public.is_space_member(space_id));

-- ----------------------------------------------------------------------------
-- 4. 原子生命週期 RPC（SECURITY DEFINER + 行鎖 + 部分唯一索引雙重保護）
-- ----------------------------------------------------------------------------

-- 4.1 建立新雙人旅程（原子建立 spaces + seat 1）
create or replace function public.create_space_for_user(
  p_name text default '我們的新旅程',
  p_shared_wish text default '一起去一趟不趕行程的小旅行',
  p_season_start_date date default current_date,
  p_season_end_date date default (current_date + interval '90 days')::date
)
returns table(space_id uuid, invite_code text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_existing_space_id uuid;
  v_existing_code text;
  v_new_space_id uuid;
  v_new_code text;
begin
  if v_uid is null then
    raise exception using errcode = 'P1000', message = '請先登入帳號後再建立旅程。';
  end if;

  -- 若使用者已有進行中旅程，回傳既有旅程（安全重試，不重複建房）
  select s.id, s.invite_code
  into v_existing_space_id, v_existing_code
  from public.space_members m
  join public.spaces s on s.id = m.space_id
  where m.user_id = v_uid
    and m.status = 'active'
    and s.status = 'active'
  limit 1;

  if v_existing_space_id is not null then
    return query select v_existing_space_id, v_existing_code;
    return;
  end if;

  perform set_config('wishcraft.lifecycle_rpc', 'on', true);

  insert into public.spaces (
    name,
    shared_wish,
    season_start_date,
    season_end_date,
    status,
    created_by
  )
  values (
    coalesce(nullif(trim(p_name), ''), '我們的新旅程'),
    coalesce(nullif(trim(p_shared_wish), ''), '一起去一趟不趕行程的小旅行'),
    coalesce(p_season_start_date, current_date),
    coalesce(p_season_end_date, (current_date + interval '90 days')::date),
    'active',
    v_uid
  )
  returning id, spaces.invite_code into v_new_space_id, v_new_code;

  insert into public.space_members (space_id, user_id, seat_number, role, status)
  values (v_new_space_id, v_uid, 1, 'owner', 'active');

  return query select v_new_space_id, v_new_code;
exception
  when unique_violation then
    raise exception using errcode = 'P1002', message = '你目前已經有一趟進行中的旅程，無法重複建立。';
end;
$$;

-- 4.2 透過 6 碼邀請碼加入或重返旅程（保留原簽名 join_space_by_code(code text) returns uuid）
create or replace function public.join_space_by_code(code text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_target_id uuid;
  v_space_status text;
  v_existing_status text;
  v_free_seat integer;
begin
  if v_uid is null then
    raise exception using errcode = 'P1000', message = '請先登入帳號後再加入旅程。';
  end if;

  -- 鎖定目標空間列，序列化同一空間的加入／離開／封存操作
  select id, status
  into v_target_id, v_space_status
  from public.spaces
  where upper(invite_code) = upper(trim(coalesce(code, '')))
  for update;

  if v_target_id is null then
    raise exception using errcode = 'P1001', message = '找不到這個邀請碼，請再確認一次！';
  end if;

  if v_space_status <> 'active' then
    raise exception using errcode = 'P1001', message = '這趟旅程已經封存結束，無法再加入。';
  end if;

  select status
  into v_existing_status
  from public.space_members
  where space_id = v_target_id and user_id = v_uid;

  -- 同一旅程安全重試
  if v_existing_status = 'active' then
    return v_target_id;
  end if;

  -- 檢查是否已在其他進行中旅程
  if exists (
    select 1
    from public.space_members m
    join public.spaces s on s.id = m.space_id
    where m.user_id = v_uid
      and m.status = 'active'
      and s.status = 'active'
      and m.space_id <> v_target_id
  ) then
    raise exception using errcode = 'P1002', message = '你目前已經有一趟進行中的旅程，請先離開或封存目前旅程後再加入。';
  end if;

  perform set_config('wishcraft.lifecycle_rpc', 'on', true);

  -- 原旅伴持邀請碼歸位：恢復自己保留的位置
  if v_existing_status = 'left' then
    update public.space_members
    set status = 'active',
        left_at = null,
        rejoined_at = now()
    where space_id = v_target_id
      and user_id = v_uid;
    return v_target_id;
  end if;

  -- 新旅伴加入：僅能使用尚未被保留的空位（1 或 2）
  select n into v_free_seat
  from generate_series(1, 2) as n
  where not exists (
    select 1
    from public.space_members
    where space_id = v_target_id
      and seat_number = n
  )
  order by n
  limit 1;

  if v_free_seat is null then
    raise exception using errcode = 'P1003', message = '這個旅途空間已經配對滿 2 人囉！';
  end if;

  insert into public.space_members (space_id, user_id, seat_number, role, status)
  values (v_target_id, v_uid, v_free_seat, 'member', 'active');

  return v_target_id;
exception
  when unique_violation then
    raise exception using errcode = 'P1002', message = '無法完成加入（可能已在其他進行中旅程或名額已滿），請重新確認。';
end;
$$;

-- 4.3 離開目前進行中旅程（保留原位置；若成為最後一位離開者則自動軟封存）
create or replace function public.leave_current_space(p_space_id uuid)
returns table(space_id uuid, archived boolean)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_space_status text;
  v_archived boolean := false;
begin
  if v_uid is null then
    raise exception using errcode = 'P1000', message = '請先登入帳號後再操作。';
  end if;

  select status
  into v_space_status
  from public.spaces
  where id = p_space_id
  for update;

  if v_space_status is null or v_space_status <> 'active' then
    raise exception using errcode = 'P1001', message = '這趟旅程不存在或已封存。';
  end if;

  perform set_config('wishcraft.lifecycle_rpc', 'on', true);

  update public.space_members
  set status = 'left',
      left_at = now()
  where public.space_members.space_id = p_space_id
    and user_id = v_uid
    and status = 'active';

  if not found then
    raise exception using errcode = 'P1004', message = '你目前不是這趟旅程的進行中成員。';
  end if;

  -- 若雙方皆已離開（或原本只有一人），自動軟封存
  if not exists (
    select 1
    from public.space_members
    where public.space_members.space_id = p_space_id
      and status = 'active'
  ) then
    update public.spaces
    set status = 'archived',
        archived_at = now(),
        archived_reason = 'all_left'
    where id = p_space_id;
    v_archived := true;
  end if;

  return query select p_space_id, v_archived;
end;
$$;

-- 4.4 留下來的人主動封存原旅程（僅限另一位尚未加入或已離開時可執行）
create or replace function public.archive_current_space(p_space_id uuid)
returns table(space_id uuid, archived boolean)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_space_status text;
  v_other_active boolean;
begin
  if v_uid is null then
    raise exception using errcode = 'P1000', message = '請先登入帳號後再操作。';
  end if;

  select status
  into v_space_status
  from public.spaces
  where id = p_space_id
  for update;

  if v_space_status is null or v_space_status <> 'active' then
    raise exception using errcode = 'P1001', message = '這趟旅程不存在或已封存。';
  end if;

  if not exists (
    select 1
    from public.space_members
    where public.space_members.space_id = p_space_id
      and user_id = v_uid
      and status = 'active'
  ) then
    raise exception using errcode = 'P1004', message = '你目前不是這趟旅程的進行中成員。';
  end if;

  select exists (
    select 1
    from public.space_members
    where public.space_members.space_id = p_space_id
      and user_id <> v_uid
      and status = 'active'
  ) into v_other_active;

  if v_other_active then
    raise exception using errcode = 'P1005', message = '旅伴目前仍在旅程中，無法單方面封存；若想退出請使用「離開旅程」。';
  end if;

  perform set_config('wishcraft.lifecycle_rpc', 'on', true);

  update public.space_members
  set status = 'left',
      left_at = now()
  where public.space_members.space_id = p_space_id
    and user_id = v_uid
    and status = 'active';

  update public.spaces
  set status = 'archived',
      archived_at = now(),
      archived_reason = 'archived_by_remaining_member'
  where id = p_space_id;

  return query select p_space_id, true;
end;
$$;

revoke all on function public.create_space_for_user(text, text, date, date) from public;
revoke all on function public.join_space_by_code(text) from public;
revoke all on function public.leave_current_space(uuid) from public;
revoke all on function public.archive_current_space(uuid) from public;

grant execute on function public.create_space_for_user(text, text, date, date) to authenticated;
grant execute on function public.join_space_by_code(text) to authenticated;
grant execute on function public.leave_current_space(uuid) to authenticated;
grant execute on function public.archive_current_space(uuid) to authenticated;

commit;
