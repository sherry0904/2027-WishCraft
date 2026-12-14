-- ============================================================================
-- WishCraft 2027 · 雙人旅途冒險地圖 (完整多組空間 + RLS + Storage + Realtime)
-- 請直接全選貼到 Supabase SQL Editor 點擊 Run 執行
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. 使用者基本資料（與 Supabase Auth 綁定）
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '旅人',
  avatar_url text not null default '/images/avatar-a.jpg',
  accent_color text not null default '#d96b43',
  map_style text not null default 'fresh' check (map_style in ('fresh', 'storybook')),
  line_user_id text unique,
  has_completed_onboarding boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. 雙人旅途空間（支援多組伴侶／夥伴，含賽季期限與旅程護照歷史）
create table if not exists public.spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default '我們的新旅程',
  invite_code text not null unique default upper(substr(md5(random()::text), 1, 6)),
  shared_wish text not null default '一起去一趟不趕行程的小旅行',
  season_number integer not null default 1,
  season_start_date date not null default current_date,
  season_end_date date not null default (current_date + interval '90 days')::date,
  season_history jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. 空間成員與個人年度目標
create table if not exists public.space_members (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  goal_title text not null default '更輕盈健康的自己',
  goal_type text not null default 'weight_loss' check (goal_type in ('weight_loss', 'numeric_up', 'milestone_only')),
  goal_start_value numeric(10, 2) default 68,
  goal_target_value numeric(10, 2) default 58,
  goal_unit text not null default 'kg',
  step_points integer not null default 0,
  weekly_recharge_quota integer not null default 2,
  joined_at timestamptz not null default now(),
  unique (space_id, user_id)
);

-- 4. 5 個階段里程碑（celebrated_at = null 用於跨 LINE / 網頁只展示一次抵達紀念卡）
create table if not exists public.stages (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  stage_index integer not null check (stage_index between 1 and 5),
  title text not null,
  target_label text not null,
  target_value numeric(10, 2),
  reward_title text not null default '解鎖小慶祝',
  unlocked_at timestamptz,
  celebrated_at timestamptz,
  unique (space_id, user_id, stage_index)
);

-- 5. 日常微習慣
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subtitle text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 6. 每日打卡與快樂充電日
create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid references public.habits(id) on delete cascade,
  log_date date not null default current_date,
  is_recharge_day boolean not null default false,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_checkins_space_date on public.checkins(space_id, log_date desc);

-- 7. 體重／進度數值紀錄（用於計算 7 日移動平均線與每日明細）
create table if not exists public.metric_logs (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  value numeric(10, 2) not null,
  note text,
  created_at timestamptz not null default now(),
  unique (space_id, user_id, log_date)
);

-- 8. 旅途明信片與現實小券三步核銷
create table if not exists public.postcards (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  from_user_id uuid not null references auth.users(id) on delete cascade,
  to_user_id uuid not null references auth.users(id) on delete cascade,
  station_index integer not null default 0,
  station_name text not null default '草原起點營地',
  postmark_label text not null default 'CAMP 00 · 草原郵戳',
  message text not null,
  coupon_title text,
  coupon_status text check (coupon_status in ('unused', 'requested', 'fulfilled', 'verified')),
  coupon_verified_at timestamptz,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_postcards_space on public.postcards(space_id, created_at desc);

-- 9. 每日營火支線：雙人盲盒問答（僅有互動時才寫入保留）
create table if not exists public.daily_questions (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  quest_date date not null,
  prompt_index integer not null,
  prompt text not null,
  answers jsonb not null default '{}'::jsonb,
  answered_at jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (space_id, quest_date)
);

-- 10. 每日營火支線：雙人輕鬆小挑戰（支援壓縮照片 URL）
create table if not exists public.daily_challenges (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  quest_date date not null,
  prompt_index integer not null,
  prompt text not null,
  accepted_by uuid[] not null default '{}',
  submissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (space_id, quest_date)
);

-- 11. 雙人許願池
create table if not exists public.wish_pool (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  scope text not null default 'together' check (scope in ('together', 'personal')),
  title text not null,
  note text,
  resonated_by uuid[] not null default '{}',
  fulfilled boolean not null default false,
  fulfilled_at date,
  created_at timestamptz not null default now()
);

-- 12. Web Push 推播訂閱
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Row Level Security (RLS)：確保每對伴侶資料 100% 隔離
-- ============================================================================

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

alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.stages enable row level security;
alter table public.habits enable row level security;
alter table public.checkins enable row level security;
alter table public.metric_logs enable row level security;
alter table public.postcards enable row level security;
alter table public.daily_questions enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.wish_pool enable row level security;
alter table public.push_subscriptions enable row level security;

create policy "profiles_select_self_or_partner" on public.profiles
  for select using (
    id = auth.uid()
    or exists (
      select 1 from public.space_members m1
      join public.space_members m2 on m1.space_id = m2.space_id
      where m1.user_id = auth.uid() and m2.user_id = profiles.id
    )
  );
create policy "profiles_modify_self" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "spaces_select_member" on public.spaces
  for select using (created_by = auth.uid() or public.is_space_member(id));
create policy "spaces_insert_auth" on public.spaces
  for insert with check (auth.uid() is not null);
create policy "spaces_update_member" on public.spaces
  for update using (public.is_space_member(id));

create policy "space_members_select_member" on public.space_members
  for select using (public.is_space_member(space_id));
create policy "space_members_modify_self" on public.space_members
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "stages_select_member" on public.stages
  for select using (public.is_space_member(space_id));
create policy "stages_modify_self" on public.stages
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "habits_select_member" on public.habits
  for select using (public.is_space_member(space_id));
create policy "habits_modify_self" on public.habits
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "checkins_select_member" on public.checkins
  for select using (public.is_space_member(space_id));
create policy "checkins_modify_self" on public.checkins
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "metric_logs_select_member" on public.metric_logs
  for select using (public.is_space_member(space_id));
create policy "metric_logs_modify_self" on public.metric_logs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "postcards_select_member" on public.postcards
  for select using (public.is_space_member(space_id));
create policy "postcards_insert_sender" on public.postcards
  for insert with check (from_user_id = auth.uid() and public.is_space_member(space_id));
create policy "postcards_update_member" on public.postcards
  for update using (public.is_space_member(space_id));

create policy "daily_questions_member" on public.daily_questions
  for all using (public.is_space_member(space_id)) with check (public.is_space_member(space_id));

create policy "daily_challenges_member" on public.daily_challenges
  for all using (public.is_space_member(space_id)) with check (public.is_space_member(space_id));

create policy "wish_pool_member" on public.wish_pool
  for all using (public.is_space_member(space_id)) with check (public.is_space_member(space_id));

create policy "push_subscriptions_self" on public.push_subscriptions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 6 碼邀請碼安全加入房間 RPC（強制上限 2 人，滿員後邀請碼自動失效）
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

  -- 若自己已在該房間，直接回傳
  if exists (
    select 1 from public.space_members
    where space_id = target_id and user_id = auth.uid()
  ) then
    return target_id;
  end if;

  -- 檢查人數上限：每個雙人冒險最多 2 位成員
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

-- Storage Bucket：存放自訂頭像與壓縮後挑戰照片（1GB 免費額度）
insert into storage.buckets (id, name, public)
values ('wishcraft-media', 'wishcraft-media', true)
on conflict (id) do nothing;

create policy "wishcraft_media_public_read" on storage.objects
  for select using (bucket_id = 'wishcraft-media');

create policy "wishcraft_media_auth_upload" on storage.objects
  for insert with check (bucket_id = 'wishcraft-media' and auth.uid() is not null);

-- 開啟 Realtime 即時同步
alter publication supabase_realtime add table public.checkins;
alter publication supabase_realtime add table public.postcards;
alter publication supabase_realtime add table public.metric_logs;
alter publication supabase_realtime add table public.daily_questions;
alter publication supabase_realtime add table public.daily_challenges;
alter publication supabase_realtime add table public.wish_pool;
