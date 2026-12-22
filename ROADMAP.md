# WishCraft · 後續擴充備忘

1. **旅程生命週期與資料庫約束（核心流程已完成實測）**
   - 完整設計、遷移與驗證紀錄見 [TRIP_LIFECYCLE_DESIGN.md](./TRIP_LIFECYCLE_DESIGN.md) 與 [FEATURE_BOUNDARIES.md](./FEATURE_BOUNDARIES.md)。
   - 已於 `codex/invite-onboarding-safety` 完成資料庫遷移與 RLS（[20261221_trip_lifecycle.sql](./supabase/migrations/20261221_trip_lifecycle.sql)）、前端原子 RPC 對接、離開／保留位置／持邀請碼歸位／主動封存、啟程選擇頁與重整過場修正，並於測試 Supabase 完成雙人實測。
   - 後續擴大公開前再補齊：隔離環境強制並發測試、Storage 照片私有化與存取權限檢查。

2. **畫面狀態機收斂（已完成）**
   - 已抽離純函數 [app/utils/appScreen.ts](./app/utils/appScreen.ts) 與單元測試 [tests/appScreen.test.mjs](./tests/appScreen.test.mjs)，將 `index.vue`、`AuthGateModal.vue`、`OnboardingWizard.vue` 與 `JourneyMapCanvas.vue` 收斂為單一 `appScreen`（`loading | auth | onboarding | ready`）。
   - 徹底分離示範假資料與雲端初始空白狀態（`createBlankState()`），未明確進入示範模式前絕不載入假資料。

3. **賽季日期、新手引導與年度回顧整理（已完成）**
   - 統一以本地時區為日期基準（`getLocalToday`），解除 90 天與 12/31 的隱性綁定（新增不重複快選 `buildSeasonDurationPresets` 與 [tests/seasonDate.test.mjs](./tests/seasonDate.test.mjs) 測試，同時保留自由自訂起訖日期與未來啟程日「距啟程 X 天」顯示）。
   - 重排新手引導步驟為「個人資料 → 冒險名稱與日期區間 → 本季目標（帶出天數）→ 選填微習慣（預設 0 項全不勾選）」。
   - 於 `SeasonPassportView.vue` 補上年度總回顧的跨年年份切換檢視，並將入口頁「已經有帳號？登入回到我的冒險」強化為明顯按鈕。

4. **正式上線前測試工具清理與安全強化（已完成）**
   - 已移除 `CampSettingsView.vue` 底部的「測試：補 10 點互動積分」按鈕，並修正 390px 小螢幕按鈕換行與膠囊截斷細節。
   - 已移除未使用的舊版 LINE webhook（`server/api/line/webhook.post.ts`）與相關設定，改為純 PWA Web Push，並為 `/api/push/subscribe` 與 `/api/notify/partner` 補上 Supabase JWT 身分驗證與同空間活躍旅伴授權檢查。
   - 趨勢頁 7 日移動平均改為真正 7 個日曆天內平均（`app/utils/movingAverage.ts`），補齊日期輸入防呆與跨日自動刷新；新手引導第 3 步改為中性提示且不預填範例，避免框架限制玩法。

5. **未來公開分享給多組朋友時的選配升級**
   - 如未來有大量註冊／忘記密碼寄信需求（超過 Supabase 內建免費每小時 2 封），可在 Supabase 串接 Resend 免費 SMTP（每月 3,000 封免費）。
   - 可選擇性在 Supabase 開啟 Google OAuth 一鍵登入，與現有 Email ＋ 密碼並存。
