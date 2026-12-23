# WishCraft · 串接與上線操作手冊

這份文件整理了 **WishCraft** 從本機開發、串接 Supabase 免費方案、開啟免費無上限 PWA Web Push 推播，到正式部署上 Vercel 的完整步驟。

## 本機 Node.js 版本

使用 nvm 的開發環境可在專案根目錄執行 `nvm use`，採用 `.nvmrc` 指定的 Node.js 版本；若尚未安裝該版本，先執行 `nvm install`。再用 `node --version` 確認目前終端機的版本。這不會自動切換已在執行的服務，需重新啟動開發伺服器。

`.nvmrc` 指定 26.15.1，以避開 [CVE-2026-143945](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability) 影響的 Node.js 26 版本。部署平台與 CI 的 Node.js 版本需分別確認；`.nvmrc` 不保證這些環境會自動採用此版本。

---

## 一、Supabase 後台設定（全部免費）

### 1. 建表與安全規則（RLS）
1. 打開 Supabase 專案 → 左側 **SQL Editor** → **New query**。
2. 複製 [supabase/schema.sql](./supabase/schema.sql) 全部內容貼上 → 點 **Run**。
3. 確認左側 **Table Editor** 出現 12 張資料表，且 **Storage** 出現 `wishcraft-media` 空間。

> **若之前已經跑過舊版 SQL**：
> 1. 請確保已執行過 `join_space_by_code` 的 2 人上限版本與 `spaces_select_member` 讀取規則；
> 2. 升級**賽季制與旅程護照**前，先確認實際資料表結構、備份與欄位用途。以下指令會為缺少欄位的既有空間套用預設值；預設日期不一定是實際旅程日期。若欄位已存在但型別或預設值不同，`if not exists` 不會修正。請先審核並在適當環境測試：
> ```sql
> alter table public.spaces add column if not exists season_number integer not null default 1;
> alter table public.spaces add column if not exists season_start_date date not null default current_date;
> alter table public.spaces add column if not exists season_end_date date not null default (current_date + interval '90 days')::date;
> alter table public.spaces add column if not exists season_history jsonb not null default '[]'::jsonb;
> ```

### 2. 關閉 Email 驗證信（讓 Email ＋ 密碼 0 秒建立、不吃每小時 2 封信限制）
1. 左側點 **Authentication → Sign In / Providers → Email**。
2. 找到 **`Confirm email`** 開關，將它 **關閉（Off）** → 點 **Save**。
3. 完成後，你與對方只需各註冊一次 Email ＋ 密碼，登入一次就會自動記住，以後從手機桌面開啟不需重登。

### 3. 取得 3 個 Supabase 金鑰填入 `.env`
建立專案根目錄的 `.env`（已加入 `.gitignore`，不會進 Git）：
- **`NUXT_PUBLIC_SUPABASE_URL`**：左側 `Integrations → Data API` 裡的 **API URL**（建議只留根網域 `https://你的專案代號.supabase.co`，不要尾端的 `/rest/v1`；程式端也已加上自動去除保護）。
- **`NUXT_PUBLIC_SUPABASE_ANON_KEY`**：左側 `Project Settings → API Keys` 裡的 **Publishable key (`default`)**。
- **`SUPABASE_SERVICE_ROLE_KEY`**：同頁下方的 **Secret keys (`default`)**（僅供後端發推播用，絕不公開）。

---

## 二、免費無上限 PWA Web Push（即時推播設定）

Web Push 透過瀏覽器標準協議發送，**完全免費、無則數上限**（不走 Vercel Cron，不受一天 1 次限制）。

### 1. 在終端機產生專屬 VAPID 金鑰（1 秒免費產生）
在專案資料夾執行：
```bash
npx web-push generate-vapid-keys
```
會印出 `Public Key` 與 `Private Key`，貼進 `.env`：
- `NUXT_PUBLIC_VAPID_PUBLIC_KEY` ＝ Public Key
- `VAPID_PRIVATE_KEY` ＝ Private Key

### 2. 手機開啟推播的方法
- **iPhone（iOS）**：必須用 Safari 打開正式 HTTPS 網址 → 點底部分享按鈕 → **「加入主畫面」** → 從桌面圖示打開 App → 進 `設定 → 配對設定` 點 **「開啟即時推播通知」**。
- **Android**：用 Chrome 打開正式 HTTPS 網址 → 點「安裝應用程式／加入主畫面」 → 進 `設定 → 配對設定` 點 **「開啟即時推播通知」**。

---

## 三、部署到 Vercel（免費 Hobby 方案）

1. 將專案推上你的 GitHub Repository。
2. 登入 https://vercel.com → **Add New Project** → 匯入 `2027-WishCraft`。
3. 在 **Environment Variables** 貼上你在 `.env` 設好的 6 個變數：
   - `NUXT_PUBLIC_SUPABASE_URL`
   - `NUXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NUXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
   - `NUXT_PUBLIC_APP_URL`（填入你的 Vercel 正式網址，例如 `https://2027-wishcraft.vercel.app`）
4. 點 **Deploy**，部署完成後再到 Supabase 左側 **Authentication → URL Configuration**，將 Vercel 正式網址填入 **Site URL**（這樣「忘記密碼？」寄出的重設連結才會正確導回你的網站），接著就能邀請旅伴開始旅程！

---

## 四、兩人開始使用流程與核心玩法

1. **先開局的人**：打開網址 → 點 **`開啟新的雙人冒險`** → 設 Email 與密碼 → 填暱稱與頭像 → 設定冒險名稱、慶功心願與第一季起訖區間 → 自由訂下本季目標（不預填範例，隨時可改）→ 選填微習慣（預設 0 項全不勾選）→ 建立完成會直接彈出邀請視窗。
2. **邀請另一半／夥伴**：直接點 **`用 LINE 傳送邀請連結給旅伴`**（或複製連結），網址會自動帶入 `?invite=6碼邀請碼`；之後也可隨時點地圖右上角 **`等待旅伴加入`** 或進 `設定 → 配對設定` 再次分享。
3. **對方加入**：點開連結（邀請碼自動帶好） → 設自己的 Email 與密碼 → 填暱稱與目標 → 配對完成！房間滿 2 人後該邀請碼會自動鎖死失效。
4. **核心玩法設計**：
   - **地圖進度（0% → 100%）**：純粹由目標本身決定（看最新一筆體重／進度或 5 階段完成度，即時反映、不與微習慣混算；趨勢頁保留 7 日移動平均線供檢視長期走勢）。
   - **微習慣互動積分**：每勾選 1 個微習慣 `+1` 點（不設微習慣也完全沒問題），集滿 **10 點** 即可在「今日打卡」兌換一張 **真心話卡** 或 **輕鬆大冒險卡**（各 365 題不重複，也可自己改寫題目），送出後對方會在 `紀念冊 → 互動卡` 直接打字或附照片回覆並永久收錄。
   - **賽季制 × 旅程護照 × 年度總回顧**：點地圖頂部中間的賽季膠囊即可打開「旅程護照」，支援自由設定每季長短（30／60／90 天、對齊年底 12/31 或任意自訂日期）、延長 14 天衝刺、每季結算蓋章收錄（可各自延續數值或換全新目標、可標記慶功心願已實現），並自動彙整「年度總回顧」。
   - **每日營火支線、明信片與許願池**：全部跨季永久保留並串接 Supabase 即時同步，且每人只能編輯自己的目標與個人資料。

### 測試階段如何清空測試帳號重測
1. 在 Supabase 左側點 **Authentication → Users** → 找到測試帳號右側 `...` → **Delete user**（連動刪除所有該帳號的資料表紀錄）。
2. 在手機網頁進 **設定 → 配對設定 → 登出帳號** 並重新整理即可從頭體驗。
3. 本機可執行 `node --test tests/appScreen.test.mjs tests/seasonDate.test.mjs tests/movingAverage.test.mjs tests/joinExistingSpace.test.mjs tests/tripLifecycleContract.test.mjs` 執行全部單元與契約測試；賽季欄位 SQL 腳本與唯讀前置檢查分別位於 [supabase/migrations/20261221_add_season_columns.sql](./supabase/migrations/20261221_add_season_columns.sql) 與 [supabase/checks/trip_lifecycle_preflight.sql](./supabase/checks/trip_lifecycle_preflight.sql)。
4. 推播 API（`/api/push/subscribe`、`/api/notify/partner`）皆需帶入 Supabase 登入者的 `Bearer` token，並驗證雙方同屬進行中旅程後才發送純 PWA Web Push；舊版 LINE webhook 已移除。
