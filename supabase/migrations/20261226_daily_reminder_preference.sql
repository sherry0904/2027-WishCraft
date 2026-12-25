-- ============================================================================
-- WishCraft · 個人「每日 21:00 提醒推播」獨立開關欄位
-- 日期：2026-12-26
-- ============================================================================

begin;

alter table public.profiles
  add column if not exists daily_reminder_enabled boolean not null default false;

commit;
