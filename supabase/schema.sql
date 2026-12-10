-- ============================================================================
-- WishCraft 2027 · 雙人旅途冒險地圖 (Multi-Pair + RLS Production Schema)
-- 直接貼到 Supabase SQL Editor 執行即可建立完整資料庫與安全權限
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. 使用者基本資料（與 Supabase Auth 綁定）
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '旅人',
  avatar_emoji text not null default '🦊',
  accent_color text not null default '#d96b43',
  line_user_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. 雙人旅途空間（支援多組伴侶／夥伴，完全隔離）
create table if not exists public.spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default '2027 雙人旅途',
  invite_code text not null unique default upper(substr(md5(random()::text), 1, 6)),
  shared_wish text not null default '一起完成 2027 環島小旅行',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. 空間成員與個人北極星目標
create table if not exists public.space_members (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  goal_title text not null default '更輕盈健康的自己',
  goal_type text not null default 'weight_loss' check (goal_type in ('weight_loss', 'numeric_up', 'habit_journey')),
  goal_start_value numeric(10, 2),
  goal_target_value numeric(10, 2),
  goal_unit text not null default 'kg',
  step_points integer not null default 0,
  starlight integer not null default 0,
  weekly_recharge_quota integer not null default 2,
  joined_at timestamptz not null default now(),
  unique (space_id, user_id)
);

-- 4. 階段里程碑（每人 5 個站點，例如 -2kg / -4kg / -6kg / -8kg / -10kg）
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

-- 5. 溫柔日常微習慣（分保底 core / 加分 bonus）
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subtitle text not null default '',
  icon text not null default '💧',
  tier text not null default 'core' check (tier in ('core', 'bonus')),
  points integer not null default 10,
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
  mood_emoji text,
  note text,
  points_earned integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_checkins_space_date on public.checkins(space_id, log_date desc);

-- 7. 體重／目標數值紀錄（用於計算 7 日移動平均線）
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

-- 8. 旅途明信片（加油卡＋可附帶現實小券）
create table if not exists public.postcards (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  from_user_id uuid not null references auth.users(id) on delete cascade,
  to_user_id uuid not null references auth.users(id) on delete cascade,
  station_name text not null default '草原起點站',
  stamp_emoji text not null default '💌',
  theme text not null default 'terracotta',
  message text not null,
  coupon_title text,
  coupon_redeemed boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_postcards_space on public.postcards(space_id, created_at desc);

-- 9. Web Push 推播訂閱（免費無上限即時通知）
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Row Level Security (RLS)：確保每對伴侶的資料 100% 獨立隔離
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
alter table public.push_subscriptions enable row level security;

-- Profiles: 可讀自己與同一空間旅伴的資料，只能改自己的
create policy "profiles_select_self_or_partner" on public.profiles
  for select using (
    id = auth.uid()
    or exists (
      select 1 from public.space_members m1
      join public.space_members m2 on m1.space_id = m2.space_id
      where m1.user_id = auth.uid() and m2.user_id = profiles.id
    )
  );

create policy "profiles_upsert_self" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

-- Spaces: 只有成員能讀寫（加入房間可透過 RPC join_space_by_code）
create policy "spaces_select_member" on public.spaces
  for select using (public.is_space_member(id));

create policy "spaces_insert_auth" on public.spaces
  for insert with check (auth.uid() is not null);

create policy "spaces_update_member" on public.spaces
  for update using (public.is_space_member(id));

-- Space members
create policy "space_members_select_member" on public.space_members
  for select using (public.is_space_member(space_id));

create policy "space_members_modify_self" on public.space_members
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Stages / Habits / Checkins / Metric logs: 同空間皆可互相看見，只能改自己的紀錄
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

-- Postcards: 同空間成員可閱讀、可寄給對方、收件人可標記已讀或兌換小券
create policy "postcards_select_member" on public.postcards
  for select using (public.is_space_member(space_id));
create policy "postcards_insert_sender" on public.postcards
  for insert with check (from_user_id = auth.uid() and public.is_space_member(space_id));
create policy "postcards_update_recipient" on public.postcards
  for update using (to_user_id = auth.uid() and public.is_space_member(space_id));

-- Push subscriptions: 僅本人管理
create policy "push_subscriptions_self" on public.push_subscriptions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 6 碼邀請碼安全加入房間的 RPC
create or replace function public.join_space_by_code(code text)
returns uuid
language plpgsql
security definer
as $$
declare
  target_id uuid;
begin
  select id into target_id
  from public.spaces
  where upper(invite_code) = upper(trim(code))
  limit 1;

  if target_id is null then
    raise exception '找不到這個邀請碼，請再確認一次喔！';
  end if;

  insert into public.space_members (space_id, user_id, role)
  values (target_id, auth.uid(), 'member')
  on conflict (space_id, user_id) do nothing;

  return target_id;
end;
$$;

-- 開啟 Realtime 即時同步（讓對方打卡、寄明信片時畫面免重整即跳出）
alter publication supabase_realtime add table public.checkins;
alter publication supabase_realtime add table public.postcards;
alter publication supabase_realtime add table public.metric_logs;
