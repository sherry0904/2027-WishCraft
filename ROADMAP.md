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
   - **可擴充目標類型、階段任務每日小記、大數值顯示與設定同步修復（已完成，2026-12-26）**：
     - 新增資料驅動設定檔 [app/config/goalTypes.ts](./app/config/goalTypes.ts)（`數值遞減`／`數值累積`／`階段任務`，含 `buildEvenlySpacedStages`、`formatStageTargetLabel` 與 `tests/goalTypes.test.mjs`）與共用預設檔 [app/config/presets.ts](./app/config/presets.ts)（頭像、代表色、預設微習慣，統一引導頁與設定頁）。
     - 新增大數值格式化與智慧步進工具 [app/utils/formatMetric.ts](./app/utils/formatMetric.ts)（`tests/formatMetric.test.mjs`）：窄空間（頂部 HUD、地圖站點牌、折線圖 Y 軸）滿萬精簡為 `3.5萬`／`10萬`，寬空間加千分位（`100,000`），打卡 `+/-` 步進量依起終點差距自動縮放（如目標 10 萬為 `±1,000`）。
     - 修復設定抽屜表單快取與雲端寫入靜默失敗：`index.vue` 改以 `v-if="activeSheet === 'settings'"` 確保每次重載最新雲端資料，`CampSettingsView.vue` 移除原生 `<select>` 改三顆卡片按鈕，數值型 5 階段條件改為真實 `targetValue` 數字輸入＋單位後綴，勾選／取消「依起終點均分」即時生效並真實影響解鎖判斷。
     - 補齊階段任務型「今日進度小記」與時間軸：複用既有 `metric_logs.note` 欄位（`logMilestoneNote()` 嚴格保留原有 `value`，不覆蓋數值避免切換目標類型時誤觸 100%）；打卡頁以小記為主、下一站與「標記本站完成」置底；趨勢頁預設顯示最新 5 則＋「查看更多（還有 N 則）」／收合。
     - 地圖角色氣泡改顯示實質進度（數值型 `萱 · 64.9kg`／`3.5萬元`，階段型 `萱 · 1/5 站`），並微調 100% 山頂座標避免被頂部賽季膠囊遮擋。
   - **可擴充地圖主題引擎、3D 軟黏土全身小旅人與通用站點特效（已完成，2026-12-26）**：
     - 新增資料驅動地圖主題註冊表 [app/config/mapThemes.ts](./app/config/mapThemes.ts)（含 `tests/mapThemes.test.mjs`）與通用站點特效元件 [app/components/MapStationEffect.vue](./app/components/MapStationEffect.vue)（`petals`／`steam`／`sparkles`／`stars`／`flag_firework` 5 種通用積木，未來新增同風格不同風景只需新增設定檔即可套用全部動畫）。
     - 鎖定 [JourneyMapCanvas.vue](./app/components/JourneyMapCanvas.vue) 為滿版精準 9:16 舞台並對原圖取樣 31 個像素級道路中心點，確保任何比例手機上小人雙腳皆 100% 穩踩路面中央；起點 `起` 木牌移至路頭正旁，第 1～5 站改為一體成型雙色立體小徽章（未達成奶油底＋深棕圓章、已達成森綠底＋暖金圓章）。
     - 新增 3D 軟黏土全身去背小旅人角色庫 [app/config/characters.ts](./app/config/characters.ts)（4 隻全身小旅人＋保留「大頭照圓牌」，含 3 隻雙影格換腳走路圖），與「個人頭像（大頭貼）」完全分離；支援初次設定（`OnboardingWizard.vue`）與個人資料頁（`CampSettingsView.vue`）挑選，並以 Supabase `profiles.map_character_id` 雲端同步（[20261226_profile_map_character.sql](./supabase/migrations/20261226_profile_map_character.sql)）。
     - 升級地圖角色動態：腳底貼地呼吸、沿路自動左右轉身（前進上坡／倒退下坡皆自然面向行進方向）、雙影格換腳邁步＋淡金腳印尾跡、兩人幾乎同格時左右並肩＋交錯標籤＋上方輕盈愛心、抵達新階段先原地歡呼跳躍 1.5 秒並綻放暖金星星再接藏書票慶賀卡。
     - 配對邀請卡（`CampSettingsView.vue` 與 `index.vue`）新增一鍵「複製邀請碼」純 6 碼按鈕，保留 LINE 分享與複製完整連結。
   - **頭像閃爍、捲動合成與登出狀態修正（已完成，2026-12-29）**：
     - [app/utils/mediaPath.ts](./app/utils/mediaPath.ts) 新增 `createSignedUrlCache`（TTL 內沿用同 `?token=`、重傳失效、登出清空，補 `tests/mediaPath.test.mjs`）；[app/composables/useSupabaseSync.ts](./app/composables/useSupabaseSync.ts) 接入快取、補 250ms Realtime 防抖合併，並於 `signOut()` 重設 `bypassAuthForDemo`；[app/composables/useWishcraftStore.ts](./app/composables/useWishcraftStore.ts) 改為先簽完所有媒體再一次性寫入畫面並統一攔截無效 `storage://`；[app/assets/css/main.css](./app/assets/css/main.css) 移除 `.atlas-card` 巢狀 `backdrop-filter`，並於 [app/components/PostcardBookView.vue](./app/components/PostcardBookView.vue) 與 [app/components/GameBottomSheet.vue](./app/components/GameBottomSheet.vue) 補齊捲動穩定化。
   - **明信片郵戳與地圖主題地景收斂（已完成，2026-12-29）**：
     - 將原本寫死於 `useWishcraftStore.ts` 的 `BIOME_STATIONS` 正式收進 [app/config/mapThemes.ts](./app/config/mapThemes.ts) 各主題下（`stationPins` 統一擁有地景名稱、副標、配色、座標與通用特效，`getThemeStation` 動態讀取），未來新增地圖風格時地景與郵戳皆隨主題切換。
     - 採用方案 A 升級版：左副標以「站別＋地景」（`起點 · 啟程營地`、`第 1 站 · 晨霧松林`）建立與地圖編號的認知連結；右側虛線郵票框改為跨年日期郵戳（上排 `YYYY` 年份、下排 `MM/DD`）；明信片頂部 5px 色條改為綁定寄件人代表色（`travelers[card.fromId].color`）以便一眼區分雙方來信；零資訊重複、無舊測試格式過渡補丁，並保留互動卡 `TRUTH ·`／`DARE ·` 前綴判斷（[app/utils/postcardPostmark.ts](./app/utils/postcardPostmark.ts)、[tests/postcardPostmark.test.mjs](./tests/postcardPostmark.test.mjs)）。
   - **投遞轉場動畫分級、頂部黃金三欄 HUD、全站字型統一與圓牌細節修正（已完成，2026-12-30）**：
     - 新增輕量純 CSS 動畫元件 [app/components/SendFlightEffect.vue](./app/components/SendFlightEffect.vue)（僅動 GPU `transform`／`opacity`，零 `canvas` 與毛玻璃，Teleport 至 `body` `z-[95]`），將日常投遞與互動卡回覆從「濫用彩帶」收斂為三拍實體手作摺紙信封動畫（3D 封口蓋闔上＋浮雕火漆章壓印 → 蓄力後仰 → 100% 實色雙軸拋物線飛出螢幕外＋星塵尾跡）與紀念章壓印收進左下角紀念冊；彩帶保留給階段達標、賽季結算、慶功圓夢、現實小券實現與雙人支線共同解鎖。
     - 重構 [app/pages/index.vue](./app/pages/index.vue) 頂部 HUD 為「清晰白字標題列（今日日期＋冒險名稱＋極簡工具鈕）＋ 黃金三欄（左玩家暖奶油主卡｜中央大字暖金倒數牌含 D-day 錨點｜右玩家暖奶油主卡）」，徹底閃開雪山觀景台與第 5 站，並與深炭黑系統 Toast 通知做出明確材質區隔。
     - 統一全站字型（[nuxt.config.ts](./nuxt.config.ts) 與 [app/assets/css/main.css](./app/assets/css/main.css)）：移除偽粗體擠糊的 `Fredoka`，將全站英數統一為圓潤清晰的 `Nunito`（`500/600/700/800`＋`tabular-nums`＋`font-synthesis-weight: none`），中文銜接 `Zen Maru Gothic`；同步清除 `.map-pin-3d` 在圓形徽章造成頂緣月牙錯位縫的無模糊 `inset` 內光。
     - 微習慣預設單一真相與去重（[app/config/presets.ts](./app/config/presets.ts)、[tests/presets.test.mjs](./tests/presets.test.mjs)）：移除造成開局頁與設定頁分裂的 `shortTitle` 與多餘 `subtitle`，重寫 9 項單一動作、清晰有生活感的推薦微習慣；設定頁已加入項目顯示森綠鎖定態 `✓ 項目名` 防重複點擊，Store 層 `addHabit()` 補齊同名去重提示，打卡頁與引導頁同步改為俐落單行微習慣。
   - **下一階段分期規劃（2026-12-30 討論定案，依序分階段實作）**：
     - **階段一 · 補齊 3D 小旅人外觀與雙影格步態（已完成，2026-12-30）**：已補齊 `traveler-1b.png`（毛帽登山客換腳步態圖），並新增 2 隻同風格 3D 軟黏土男生小旅人「連帽慢跑客（`traveler-5.png`／`5b.png`）」與「牛仔外套旅人（`traveler-6.png`／`6b.png`）」，6 隻全身小旅人皆具完整雙影格換腳走路與去背透明 PNG（[app/config/characters.ts](./app/config/characters.ts)、[tests/presets.test.mjs](./tests/presets.test.mjs)）。
     - **階段二 · 季節地圖「開季預覽＋每季鎖定」機制與美術重製交接（機制已完成，美術待重畫，2026-12-30）**：
       - **已完成之機制**：共用預覽挑選＋9:16 燈箱元件 [app/components/MapThemePicker.vue](./app/components/MapThemePicker.vue)（已修正縮圖裁切至頂部主角區 `h-36 object-[50%_22%]` 與標題斷行），串接於開新冒險（`OnboardingWizard.vue`）與開啟下一季（`SeasonPassportView.vue`）；地圖歸屬升格為雙人空間 `spaces.map_theme`（[20261230_space_map_theme.sql](./supabase/migrations/20261230_space_map_theme.sql)），開季後於 `CampSettingsView.vue` 鎖定唯讀顯示，直到開啟下一季才能更換，並同步寫入 `season_history` 與邀請碼預覽 API；夜間地標光暈（`nightGlows`）亦已自 `JourneyMapCanvas.vue` 抽離並收進 `mapThemes.ts` 各主題設定，整套地圖引擎已達成 100% 資料驅動無硬編碼殘留；目前線上暫留 3 款並已正名對齊實景：**森林雪山秘境（`fresh`）**、**秋日楓紅山城（`autumn`）**、**暮光熱氣球綠洲（`desert`）**（舊海島圖因與雪山過度雷同已先移除）。
       - **目前停在這裡（待下位 AI 於畫圖額度恢復後接手）**：原本生成的 3 張地圖因強參考 `journey-map-fresh.jpg` 的 S 型構圖，導致地形與建築擺位過於相似（像同一張圖換濾鏡）。接手重畫時**務必遵守**：① 僅參考 3D 軟黏土材質與光影，**禁止複製 `fresh` 的同一條 S 型道路與相同建築擺位**；② 每張新地圖各自設計**截然不同的地形輪廓、主色系與獨立道路走向**，再各自獨立取樣 30+ 條 `waypoints` 與 6 個 `stationPins` 並以疊圖驗證踩路準確；③ 優先重畫**真正藍海沙灘版「海島燈塔」**（大片湛藍海水包圍金色沙灘與跨海木棧道，不要綠草山坡），並視需要將 `autumn`／`desert` 亦改為獨立地形（或新增真正深藍滿天星夜空＋發光營火的星夜主題），目標補滿 4～6 款一眼就能認出差別的專屬季節風景。
     - **階段三 · 年度旅途紀念海報、跨季精準分組與「再次挑戰」機制（已完成，2026-12-30）**：新增 [app/utils/annualRecapPoster.ts](./app/utils/annualRecapPoster.ts)（純函式歲末視窗判斷 `getAnnualRecapSurpriseYear`、自動雙人年度稱號 `pickAnnualDuoTitle`、三條件跨季分組 `summarizeAnnualPlayerSeasons`、再次挑戰快捷選項 `buildRematchGoalPresets` 與純前端 HTML5 Canvas `1080×1920` 9:16 繪本風海報引擎，支援多季不同地圖拼貼長卷、無遮擋頭像稱號排版、獨立解鎖站數膠囊、旅途篇章＋心願雙層卡與自適應圓形郵戳）、[app/components/AnnualPosterModal.vue](./app/components/AnnualPosterModal.vue)（預覽與一鍵下載 PNG／iPhone 長按存相簿）與 [tests/annualRecapPoster.test.mjs](./tests/annualRecapPoster.test.mjs)；於 `SeasonPassportView.vue` 年度總回顧常駐「生成年度紀念海報」按鈕、支援 `?recapPreview=multi5` 5 季跨目標預覽、並於「開啟新一季旅途」新增零資料庫改動的「↻ 再次挑戰過往目標」快捷膠囊（與年度回顧共用 `buildGoalCanonicalKey` 確保跨季同目標自動合併）；`index.vue` 加入每年 `12/20～隔年 1/7` 每年度自動送達一次且避開右側 `支線` 球的暖金歲末驚喜入口。
   - **實體手機 PWA 推播與忘記密碼驗收**：請先至 Supabase SQL Editor 執行 `supabase/migrations/20261226_private_media_bucket.sql`、`supabase/migrations/20261226_daily_reminder_preference.sql`、`supabase/migrations/20261226_profile_map_character.sql` 與 `supabase/migrations/20261230_space_map_theme.sql`，部署至 Vercel 後雙機加入主畫面實測推播與照片載入並清理測試帳號即可正式啟用。

6. **AI 接手必讀 · 核心開發原則與維護慣例（Handoff Notes）**
   - **核心開發原則（動工前必守，禁止急改打補丁）**：
     1. **改源頭，不在尾端打補丁（No Tail-Patching）**：變更資料格式、權限或核心流程時，必須將上游寫入點一起整理乾淨，禁止只在函式尾端追加轉換或修補程式，避免中間態寫入畫面造成閃爍或錯亂。
     2. **外部同步與資源預設考量「頻率與穩定性」（Stable & Coalesced Sync）**：寫 Realtime、輪詢、簽署網址或資料重載邏輯前，必須先處理短時間連觸發的防抖／合併，以及資源網址的快取與差異比對（沒變就不重寫、不換 `?token=` 觸發重抓）。
     3. **寫 UI 必看「外層容器上下文」（Context-Aware UI）**：加動畫、毛玻璃、定位或捲動樣式時，須連同外層容器（如毛玻璃抽屜、捲動清單、固定 HUD）一起檢查，以手機實機（特別是 iOS Safari）為基準，避免雙層 `backdrop-filter` 或過度使用 `transition-all`。
     4. **狀態轉移採「成對重置」（Complete State Transitions）**：凡涉及登入／登出、示範／正式、開季／封存等狀態切換，所有會影響 `appScreen` 狀態機的旗標必須在轉移入口成對歸零，避免跨路徑操作殘留舊狀態。
     5. **驗收必走「非預設的真實路徑」（Test Real Paths, Not Just Defaults）**：單元測試只保底純邏輯；凡涉及檔案上傳、私有權限、即時同步、身分切換或手機捲動，驗收不可只用預設靜態資料走快樂路徑，必須實測真實使用路徑。
     6. **資料隨主題歸位、正式上線前不留過渡相容（Domain Co-location & Zero Pre-Launch Legacy）**：屬於同一主題的設定（如地圖底圖、路徑、站點地景名稱、配色與特效）必須集中在同一份主題設定檔（`mapThemes.ts`），不可拆散寫死；正式上線前調整格式一律直接改源頭並清理測試資料，不在程式碼堆疊舊格式相容補丁；跨年紀念資訊一律保留年份，文案須以玩家畫面上看得到的名詞（如 `起點／第 X 站`）作為認知橋樑。
   - **單一真相設定檔**：新增或調整目標類型請改 [app/config/goalTypes.ts](./app/config/goalTypes.ts)；預設頭像／代表色／微習慣請改 [app/config/presets.ts](./app/config/presets.ts)；地圖主題與路徑請改 [app/config/mapThemes.ts](./app/config/mapThemes.ts)（目前暫啟用 `fresh`／`autumn`／`desert` 3 款，開季前透過 `MapThemePicker.vue` 預覽挑選並存於 `spaces.map_theme`，開季後整季鎖定直到下一季；待重畫獨立地形之海島與其他季節圖）；3D 軟黏土小旅人造型請改 [app/config/characters.ts](./app/config/characters.ts)；數值顯示與步進請一律透過 [app/utils/formatMetric.ts](./app/utils/formatMetric.ts)。
   - **地圖座標與造型原則**：地圖背景採「療癒微縮 3D 軟黏土等角模型風」，舞台固定鎖定 9:16 滿版置中（避免 `object-cover` 造成細長手機座標偏移），小人以腳底（`-translate-y-full`）對齊道路；個人大頭照（HUD／明信片／打卡鈕）與地圖小旅人分開設定，外觀 ID 統一存 Supabase `profiles.map_character_id`（不用 `localStorage`）。
   - **資料隔離紅線**：`metric_logs` 同時服務數值紀錄與階段小記（`note`），寫入小記時絕不可覆蓋既有 `value`；`recomputeMapProgress()` 以 `t.currentValue` 計算達標，避免歷史或小記資料污染進度。
   - **已知避坑紀錄（勿回退）**：
     - `useSupabaseSync.ts` 的 `onAuthStateChange` 內不可直接 `await` Supabase 查詢（會觸發 GoTrue Auth Lock 死鎖），須維持 `setTimeout(..., 0)` + `authLoading` 保護。
     - Realtime 訂閱不可在每次 `hydrateFromSupabase` 重建同 topic channel（會觸發 `cannot add postgres_changes callbacks after subscribe()`）。
     - `useSupabaseClient()` 回傳 `{ client, isConfigured }`，勿當作 `SupabaseClient` 直接呼叫。
     - `CampSettingsView` 在 `index.vue` 必須保留 `v-if="activeSheet === 'settings'"`，確保開啟設定時表單與雲端同步。
     - 私有媒體 `storage://` 須先經 `createSignedUrlCache`（[app/utils/mediaPath.ts](./app/utils/mediaPath.ts)）完成批次簽署與快取命中後再一次性寫入畫面；`subscribeSpaceRealtime` 保留 250ms 防抖合併；`signOut()` 須一併重設 `bypassAuthForDemo`；`GameBottomSheet` 內捲動卡片勿疊加 `backdrop-filter`；圓形／膠囊徽章（`.map-pin-3d`）勿加無模糊的 `inset 0 1.5px 0` 頂緣內光以免出現月牙錯位縫。
   - **產品共識**：已移除「充電日」機制；頂部狀態條保持簡潔（以底部「今日打卡」按鈕內的迷你頭像辨識本人帳號）；地圖角色氣泡顯示實質進度而非重複 `%`；媒體採私有 bucket ＋ 1 小時 Signed URL（DB 僅存 `storage://`）；推播採「即時推播」與「每日 21:00 提醒」獨立雙開關（`vercel.json` 使用現代 `schedules` 語法）。
   - **開發與驗證流程**：目前共有 **75 項單元測試**，每次修改請執行 `node --test tests/*.test.mjs` 與 `HOME=/tmp NUXT_TELEMETRY_DISABLED=1 npm run build` 驗證；日常修改先留本地，**等使用者確認沒問題再 `git push`**；遇到視覺或互動設計取捨先簡短討論再動手。

7. **未來公開分享給多組朋友時的選配升級**
   - 如未來有大量註冊／忘記密碼寄信需求（超過 Supabase 內建免費每小時 2 封），可在 Supabase 串接 Resend 免費 SMTP（每月 3,000 封免費）。
   - 可選擇性在 Supabase 開啟 Google OAuth 一鍵登入，與現有 Email ＋ 密碼並存。
   - 若未來新增大型模組（如跨季排行榜等），再依領域逐步拆分 `useWishcraftStore.ts`（目前約 2,970 行）與多分頁大抽屜；短期無需為了拆而硬拆。
