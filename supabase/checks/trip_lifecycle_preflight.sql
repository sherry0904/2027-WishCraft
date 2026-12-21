-- 唯讀遷移前檢查；只回傳統計數字，不輸出使用者 ID、邀請碼或內容。
-- 使用前先確認是預期的 Supabase 專案，並檢查實際 schema 與權限。
-- 需要能完整讀取相關資料的適當管理者權限；RLS 過濾的結果不可視為全域統計。
-- 此檔不進行遷移，不修正或刪除資料，不代表封存／離開功能已完成。
begin read only;

-- 同一人有多筆成員紀錄；目前資料模型尚未區分參與中與保留位置。
select count(*) as users_with_multiple_memberships
from (
  select user_id
  from public.space_members
  group by user_id
  having count(*) > 1
) as multiple_memberships;

-- 人數超過目前雙人旅程上限的空間數。
select count(*) as spaces_with_more_than_two_members
from (
  select space_id
  from public.space_members
  group by space_id
  having count(*) > 2
) as oversized_spaces;

-- 已完成引導、但目前沒有任何成員紀錄的帳號數；不能自動判定原因。
select count(*) as completed_profiles_without_membership
from public.profiles as p
where p.has_completed_onboarding = true
  and not exists (
    select 1 from public.space_members as m where m.user_id = p.id
  );

-- 沒有任何成員的空間數；不能據此自動刪除或判定資料無用。
select count(*) as spaces_without_members
from public.spaces as s
where not exists (
  select 1 from public.space_members as m where m.space_id = s.id
);

rollback;
