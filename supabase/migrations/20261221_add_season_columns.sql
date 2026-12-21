-- 使用者回報於 2026-12-21 在目前的測試 Supabase 專案執行成功。
-- 與 supabase/schema.sql 的賽季欄位一致；執行前請確認資料庫、備份與現有 schema。
-- 若欄位已存在，IF NOT EXISTS 不會驗證或修正現有欄位的型別、預設值或限制。
-- 新增欄位的預設值也會套用到既有空間；歷史日期不一定是真實開始或結束日期。
begin;

alter table public.spaces add column if not exists season_number integer not null default 1;
alter table public.spaces add column if not exists season_start_date date not null default current_date;
alter table public.spaces add column if not exists season_end_date date not null default (current_date + interval '90 days')::date;
alter table public.spaces add column if not exists season_history jsonb not null default '[]'::jsonb;

commit;
