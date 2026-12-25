-- ============================================================================
-- WishCraft · Storage 媒體照片私有化遷移（Private Bucket + 嚴格 RLS）
-- 日期：2026-12-26
-- 目的：將 wishcraft-media 由公開讀取改為私有儲存桶，僅允許同一個進行中旅程的
--       活躍旅伴透過限時 Signed URL 讀取頭像、挑戰照片與互動卡照片。
-- ============================================================================

begin;

-- 1. 將 wishcraft-media 轉為私有儲存桶（若尚未建立則以私有建立）
insert into storage.buckets (id, name, public)
values ('wishcraft-media', 'wishcraft-media', false)
on conflict (id) do update set public = false;

-- 2. 權限檢查輔助函數（SECURITY DEFINER + 固定 search_path）
create or replace function public.can_read_wishcraft_media(object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, storage
as $$
declare
  uid uuid := auth.uid();
  parts text[];
  prefix text;
  target_id text;
begin
  if uid is null or object_name is null then
    return false;
  end if;

  parts := storage.foldername(object_name);
  if array_length(parts, 1) < 2 then
    return false;
  end if;

  prefix := parts[1];
  target_id := parts[2];

  -- 頭像：本人可讀，或同一個進行中旅程的活躍旅伴可讀
  if prefix = 'avatars' then
    if target_id = uid::text then
      return true;
    end if;
    return exists (
      select 1
      from public.space_members me
      join public.space_members other
        on other.space_id = me.space_id
      join public.spaces sp
        on sp.id = me.space_id
      where me.user_id = uid
        and me.status = 'active'
        and other.user_id::text = target_id
        and other.status = 'active'
        and sp.status = 'active'
    );
  end if;

  -- 互動卡與挑戰照片：僅限該進行中旅程的活躍成員可讀
  if prefix in ('cards', 'challenges') then
    return exists (
      select 1
      from public.space_members me
      join public.spaces sp
        on sp.id = me.space_id
      where me.user_id = uid
        and me.status = 'active'
        and sp.status = 'active'
        and me.space_id::text = target_id
    );
  end if;

  return false;
end;
$$;

create or replace function public.can_write_wishcraft_media(object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, storage
as $$
declare
  uid uuid := auth.uid();
  parts text[];
  prefix text;
  target_id text;
begin
  if uid is null or object_name is null then
    return false;
  end if;

  parts := storage.foldername(object_name);
  if array_length(parts, 1) < 2 then
    return false;
  end if;

  prefix := parts[1];
  target_id := parts[2];

  -- 頭像：僅本人可上傳／覆寫／刪除自己的頭像
  if prefix = 'avatars' then
    return target_id = uid::text;
  end if;

  -- 互動卡與挑戰照片：僅限該進行中旅程的活躍成員可上傳／更新／刪除
  if prefix in ('cards', 'challenges') then
    return exists (
      select 1
      from public.space_members me
      join public.spaces sp
        on sp.id = me.space_id
      where me.user_id = uid
        and me.status = 'active'
        and sp.status = 'active'
        and me.space_id::text = target_id
    );
  end if;

  return false;
end;
$$;

-- 3. 移除舊版公開讀取與寬鬆上傳政策，建立私有 RLS 政策
drop policy if exists "wishcraft_media_public_read" on storage.objects;
drop policy if exists "wishcraft_media_auth_upload" on storage.objects;
drop policy if exists "wishcraft_media_private_read" on storage.objects;
drop policy if exists "wishcraft_media_private_insert" on storage.objects;
drop policy if exists "wishcraft_media_private_update" on storage.objects;
drop policy if exists "wishcraft_media_private_delete" on storage.objects;

create policy "wishcraft_media_private_read" on storage.objects
  for select
  using (bucket_id = 'wishcraft-media' and public.can_read_wishcraft_media(name));

create policy "wishcraft_media_private_insert" on storage.objects
  for insert
  with check (bucket_id = 'wishcraft-media' and public.can_write_wishcraft_media(name));

create policy "wishcraft_media_private_update" on storage.objects
  for update
  using (bucket_id = 'wishcraft-media' and public.can_write_wishcraft_media(name))
  with check (bucket_id = 'wishcraft-media' and public.can_write_wishcraft_media(name));

create policy "wishcraft_media_private_delete" on storage.objects
  for delete
  using (bucket_id = 'wishcraft-media' and public.can_write_wishcraft_media(name));

commit;
