-- ============================================================================
-- WishCraft · 20261221_trip_lifecycle.sql 對應回滾腳本（供緊急回復參考）
-- 注意：此腳本只回復函式、觸發器、RLS 與新增索引；為避免資料遺失，
--       預設不刪除 spaces.status / space_members.status 等新增欄位。
-- ============================================================================

begin;

drop function if exists public.create_space_for_user(text, text, date, date);
drop function if exists public.leave_current_space(uuid);
drop function if exists public.archive_current_space(uuid);

drop trigger if exists trg_guard_space_member_lifecycle_columns on public.space_members;
drop function if exists public.guard_space_member_lifecycle_columns();
drop trigger if exists trg_guard_space_lifecycle_columns on public.spaces;
drop function if exists public.guard_space_lifecycle_columns();

drop index if exists public.idx_space_members_one_active_per_user;
drop index if exists public.idx_space_members_space_seat;

-- 回復舊版 is_space_member
create or replace function public.is_space_member(target_space_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.space_members
    where space_id = target_space_id
      and user_id = auth.uid()
  );
$$;

-- 回復舊版 RLS policies
drop policy if exists "profiles_select_self_or_partner" on public.profiles;
create policy "profiles_select_self_or_partner" on public.profiles
  for select using (
    id = auth.uid()
    or exists (
      select 1 from public.space_members m1
      join public.space_members m2 on m1.space_id = m2.space_id
      where m1.user_id = auth.uid() and m2.user_id = profiles.id
    )
  );

drop policy if exists "spaces_select_member" on public.spaces;
create policy "spaces_select_member" on public.spaces
  for select using (created_by = auth.uid() or public.is_space_member(id));

create policy "spaces_insert_auth" on public.spaces
  for insert with check (auth.uid() is not null);

drop policy if exists "spaces_update_member" on public.spaces;
create policy "spaces_update_member" on public.spaces
  for update using (public.is_space_member(id));

drop policy if exists "space_members_update_self" on public.space_members;
create policy "space_members_modify_self" on public.space_members
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "stages_modify_self" on public.stages;
create policy "stages_modify_self" on public.stages
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "habits_modify_self" on public.habits;
create policy "habits_modify_self" on public.habits
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "checkins_modify_self" on public.checkins;
create policy "checkins_modify_self" on public.checkins
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "metric_logs_modify_self" on public.metric_logs;
create policy "metric_logs_modify_self" on public.metric_logs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 回復舊版 join_space_by_code
create or replace function public.join_space_by_code(code text)
returns uuid
language plpgsql
security definer
as $$
declare
  target_id uuid;
  member_count integer;
begin
  select id into target_id
  from public.spaces
  where upper(invite_code) = upper(trim(code))
  limit 1;

  if target_id is null then
    raise exception '找不到這個邀請碼，請再確認一次！';
  end if;

  if exists (
    select 1 from public.space_members
    where space_id = target_id and user_id = auth.uid()
  ) then
    return target_id;
  end if;

  select count(*) into member_count
  from public.space_members
  where space_id = target_id;

  if member_count >= 2 then
    raise exception '這個旅途空間已經配對滿 2 人囉！';
  end if;

  insert into public.space_members (space_id, user_id, role)
  values (target_id, auth.uid(), 'member')
  on conflict (space_id, user_id) do nothing;

  return target_id;
end;
$$;

commit;
