-- WishCraft: persist each traveler's chosen 3D clay map character on profiles
alter table public.profiles
  add column if not exists map_character_id text;
