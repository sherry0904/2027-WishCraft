# WishCraft · 後續擴充備忘

1. **旅程生命週期與資料庫約束（進行中規劃）**
   - 完整設計、未決事項與本機概念驗證詳見 [TRIP_LIFECYCLE_DESIGN.md](./TRIP_LIFECYCLE_DESIGN.md) 與 [FEATURE_BOUNDARIES.md](./FEATURE_BOUNDARIES.md)。
   - 目前已在 `codex/invite-onboarding-safety` 完成前端邀請防呆（`62fd74b`）與登出狀態清除（`5bf7d5f`），並以 [tests/sql/trip_lifecycle_prototype.sql](./tests/sql/trip_lifecycle_prototype.sql) 在隔離本機資料庫完成概念驗證（**不可直接套用於 Supabase**）。
   - 後續待確認並實作：離開旅程、保留原旅伴位置、主動／雙離封存、一人一趟進行中旅程的資料庫約束、RLS 與 Storage 權限隔離、以及正式遷移與回復方案。

2. **正式上線前移除測試工具**
   - 確認雙人配對與互動卡流程測試完畢後，移除 `CampSettingsView.vue` 底部的「測試：補 10 點互動積分」按鈕。

3. **未來公開分享給多組朋友時的選配升級**
   - 如未來有大量註冊／忘記密碼寄信需求（超過 Supabase 內建免費每小時 2 封），可在 Supabase 串接 Resend 免費 SMTP（每月 3,000 封免費）。
   - 可選擇性在 Supabase 開啟 Google OAuth 一鍵登入，與現有 Email ＋ 密碼並存。
