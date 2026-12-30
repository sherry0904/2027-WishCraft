-- WishCraft: 每季共同地圖目的地（開季挑選、整季鎖定，開啟下一季時可更換新風景）
-- 可重複執行（冪等），不會影響現有資料；既有旅程預設沿用 'fresh'（森林雪山秘境）。

alter table public.spaces
  add column if not exists map_theme text not null default 'fresh';

comment on column public.spaces.map_theme is
  'Current season shared 3D map theme id (e.g. fresh, island, autumn, desert). Locked for the season and changeable when starting the next season.';
