# WishCraft · 後續擴充備忘

1. **旅程生命週期與資料庫約束（核心流程已完成實測）**
   - 完整設計、遷移與驗證紀錄見 [TRIP_LIFECYCLE_DESIGN.md](./TRIP_LIFECYCLE_DESIGN.md) 與 [FEATURE_BOUNDARIES.md](./FEATURE_BOUNDARIES.md)。
   - 已於 `codex/invite-onboarding-safety` 完成資料庫遷移與 RLS（[20261221_trip_lifecycle.sql](./supabase/migrations/20261221_trip_lifecycle.sql)）、前端原子 RPC 對接、離開／保留位置／持邀請碼歸位／主動封存、啟程選擇頁與重整過場修正，並於測試 Supabase 完成雙人實測。
   - 後續擴大公開前再補齊：隔離環境強制並發測試。

2. **畫面狀態機收斂（已完成）**
   - 已抽離純函數 [app/utils/appScreen.ts](./app/utils/appScreen.ts) 與單元測試 [tests/appScreen.test.mjs](./tests/appScreen.test.mjs)，將 `index.vue`、`AuthGateModal.vue`、`OnboardingWizard.vue` 與 `JourneyMapCanvas.vue` 收斂為單一 `appScreen`（`loading | auth | onboarding | ready`）。
   - 徹底分離示範假資料與雲端初始空白狀態（`createBlankState()`），未明確進入示範模式前絕不載入假資料。

3. **賽季日期、新手引導與年度回顧整理（已完成）**
   - 統一以本地時區為日期基準（`getLocalToday`），解除 90 天與 12/31 的隱性綁定（新增不重複快選 `buildSeasonDurationPresets` 與 [tests/seasonDate.test.mjs](./tests/seasonDate.test.mjs) 測試，同時保留自由自訂起訖日期與未來啟程日「距啟程 X 天」顯示）。
   - 重排新手引導步驟為「個人資料 → 冒險名稱與日期區間 → 本季目標（帶出天數）→ 選填微習慣（預設 0 項全不勾選）」。
   - 於 `SeasonPassportView.vue` 補上年度總回顧的跨年年份切換檢視，並將入口頁「已經有帳號？登入回到我的冒險」強化為明顯按鈕。

4. **正式上線前測試工具清理、安全強化與體驗打磨（已完成，2026-12-23）**
   - 已移除 `CampSettingsView.vue` 底部的「測試：補 10 點互動積分」按鈕，並將示範工具按鈕收斂為僅未登入示範模式顯示；已配對時 `配對設定` 改顯示「已與旅伴並肩同行」狀態卡。
   - 已移除未使用的舊版 LINE webhook（`server/api/line/webhook.post.ts`）與相關設定，改為純 PWA Web Push，並為 `/api/push/subscribe` 與 `/api/notify/partner` 補上 Supabase JWT 身分驗證與同空間活躍旅伴授權檢查。
   - 趨勢頁 7 日移動平均改為真正 7 個日曆天內平均（`app/utils/movingAverage.ts`），補齊日期輸入防呆與跨日自動刷新；新手引導第 3 步改為中性提示且不預填範例，新增 `/api/space/preview` 讓被邀請者在設目標前先看到冒險名稱、起訖天數與共同慶功心願。
   - 內容與互動升級：明信片改為每日專屬 3 句靈感（425 句庫 `app/data/postcardPrompts.ts`）、中文站點郵戳與動態年份、新增 `小券` 分頁且紅點看過即消；真心話與輕鬆大冒險各擴充至 365 題（共 730 題不重複，`app/data/truthOrDareCards.ts`）；階段達標改為「抽屜收起→頭像走完→彩帶蓋章慶賀卡→報喜自動寄出站點紀念明信片」；全域 Toast 改 Teleport 至 `body`（`z-[100]`）不被抽屜遮擋；`GameBottomSheet.vue` 支援按住頂部橫槓拉高至 97% 與實色滑出收合；首頁頂部強化今日日期與倒數徽章，移除地圖疊加虛線並修正同進度頭像前後排序；打卡頁顯示「下一站還差多少」。

5. **待討論與下一步優化方向（交接備忘）**
   - **數值累積型／遞減型「本次新增／減少」與個人偏好記憶（已完成，2026-12-25）**：已於 `DailyPassportDrawer.vue` 與 `app/utils/metricInputMode.ts` 實作雙模式切換（`numeric_up` 預設「本次新增 (`+`)」↔「填目前總數」、`weight_loss` 預設「填目前數值」↔「本次減少 (`−`)」），以 `localStorage` 依空間／使用者／目標類型記住個人習慣、提供即時預覽與送出後清空防重複累加，並放寬 `logMetric` 允許記錄 `0`（支援目標值為 0 的遞減目標），補上單元測試 `tests/metricInputMode.test.mjs`。
   - **登入死鎖修正、紀念冊分頁收納、支線題庫與趨勢圖整理（已完成，2026-12-26）**：
     - 修正 `useSupabaseSync.ts` 在 `onAuthStateChange` 內直接查詢 Supabase 造成的 Auth Lock 死鎖與登入後閃跳建立檔案頁問題。
     - 賽季到期提醒改為結束日隔天（`today > seasonEndDate`）才觸發，結束日當天顯示「今日截止」；微習慣未勾選虛線圈補上淡色勾勾提示；願望標記已實現後停用回應按鈕並改為靜態圓夢徽章。
     - 支線冊「挑戰進行中」補齊照片預覽、移除與格式錯誤提示；今日營火支線與支線冊同步補上「對方已完成／已收藏」解鎖提示；將 70 題純問答題由 `dailyChallenges.ts` 移至 `dailyQuestions.ts`（問答庫 435 題），並補上 70 題真實動手／拍照小挑戰（小挑戰庫 365 題）。
     - 旅途紀念冊（`PostcardBookView.vue` 與 `app/utils/albumList.ts`、`tests/albumList.test.mjs`）全面加入「預設顯示最新 10 筆＋查看更多」、明信片跨月動態月份下拉選單、支線冊依日期新到舊混排＋分類篩選、互動卡待回覆置頂＋分類篩選、許願池「已圓夢的心願」折疊區與照片 `loading="lazy"`。
     - 趨勢頁（`JourneyTrendView.vue`）移除 7 日平滑均線，改為附 Y 軸刻度與漸層面積的單一真實每日折線圖（摘要顯示 `目前最新`／`目前累積` 與 `較前次 +/-Δ`），並將「管理日常微習慣」移至「設定 → 我的目標」（`CampSettingsView.vue`）。
     - 移除打卡頁與設定頁的「充電日」UI 與每週額度欄位；完成 Storage 媒體照片私有化（[20261226_private_media_bucket.sql](./supabase/migrations/20261226_private_media_bucket.sql) 將 `wishcraft-media` 改為私有 bucket 並以 RLS 限同空間活躍旅伴存取，前端以 [app/utils/mediaPath.ts](./app/utils/mediaPath.ts) 存 `storage://` 路徑並批次換取 1 小時限時 Signed URL，補上 `tests/mediaPath.test.mjs`）；補齊 PWA 專屬 App 圖示、每日 21:00 溫柔提醒推播排程與獨立雙開關（`vercel.json` + `/api/cron/daily-reminder` + `tests/dailyReminder.test.mjs` + `20261226_daily_reminder_preference.sql`）；新增上線驚喜接力飛收動畫（`ArrivalGiftRelay.vue` + `app/utils/arrivalGifts.ts` + `tests/arrivalGifts.test.mjs`），並於底部「今日打卡」鈕顯示本人頭像方便辨識目前帳號。
   - **實體手機 PWA 推播與忘記密碼驗收**：請先至 Supabase SQL Editor 執行 `supabase/migrations/20261226_private_media_bucket.sql`，待本地改動 push 部署至 Vercel 後，雙機加入主畫面實測推播與照片載入並清理測試帳號即可正式啟用。

6. **未來公開分享給多組朋友時的選配升級**
   - 如未來有大量註冊／忘記密碼寄信需求（超過 Supabase 內建免費每小時 2 封），可在 Supabase 串接 Resend 免費 SMTP（每月 3,000 封免費）。
   - 可選擇性在 Supabase 開啟 Google OAuth 一鍵登入，與現有 Email ＋ 密碼並存。
