# WishCraft · 後續擴充備忘

1. **正式上線前移除測試工具**
   - 確認雙人配對與互動卡流程測試完畢後，移除 `CampSettingsView.vue` 底部的「測試：補 10 點互動積分」按鈕。

2. **未來公開分享給多組朋友時的選配升級**
   - 如未來有大量註冊／忘記密碼寄信需求（超過 Supabase 內建免費每小時 2 封），可在 Supabase 串接 Resend 免費 SMTP（每月 3,000 封免費）。
   - 可選擇性在 Supabase 開啟 Google OAuth 一鍵登入，與現有 Email ＋ 密碼並存。
