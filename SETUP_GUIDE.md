# WishCraft 2027 · 串接與上線操作手冊

這份文件整理了 `2027-WishCraft` 從本機開發、串接 Supabase 免費方案、開啟免費無上限 PWA Web Push 推播，到正式部署上 Vercel 的完整步驟。

---

## 一、Supabase 後台設定（全部免費）

### 1. 建表與安全規則（RLS）
1. 打開 Supabase 專案 → 左側 **SQL Editor** → **New query**。
2. 複製 [supabase/schema.sql](./supabase/schema.sql) 全部內容貼上 → 點 **Run**。
3. 確認左側 **Table Editor** 出現 12 張資料表，且 **Storage** 出現 `wishcraft-media` 空間。

> **若之前已經跑過舊版 SQL**：只需把 `schema.sql` 裡的 `create or replace function public.join_space_by_code(...)` 段落貼到 SQL Editor 再執行一次，就會套用「每個房間上限 2 人、滿員後邀請碼自動失效」的保護規則。

### 2. 關閉 Email 驗證信（讓 Email ＋ 密碼 0 秒建立、不吃每小時 2 封信限制）
1. 左側點 **Authentication → Providers → Email**。
2. 找到 **`Confirm email`** 開關，將它 **關閉（Off）** → 點 **Save**。
3. 完成後，你與對方只需各註冊一次 Email ＋ 密碼，登入一次就會自動記住，以後從手機桌面開啟不需重登。

### 3. 取得 3 個 Supabase 金鑰填入 `.env`
複製 [.env.example](./.env.example) 為 `.env`（已加入 `.gitignore`，不會進 Git）：
- **`NUXT_PUBLIC_SUPABASE_URL`**：左側 `Integrations → Data API` 裡的 **API URL**。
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
4. 點 **Deploy**，部署完成即可用正式 HTTPS 網址邀請旅伴開始 2027 旅途！

---

## 四、兩人開始使用流程

1. **先開局的人**：打開網址 → 點 **`開啟新的夥伴目標挑戰`** → 設 Email 與密碼 → 填名稱、頭像、2027 目標、微習慣與冒險名稱 → 直接進地圖開始使用。
2. **邀請另一半／夥伴**：點地圖右上角 **`等待旅伴加入（點此複製邀請連結）`**，直接貼給對方（網址會自動帶入 `?invite=6碼邀請碼`）。
3. **對方加入**：點開連結（邀請碼自動帶好） → 設自己的 Email 與密碼 → 填名稱與目標 → 配對完成！房間滿 2 人後該邀請碼會自動鎖死失效。
