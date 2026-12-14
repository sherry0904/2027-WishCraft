# WishCraft · 後續擴充備忘（V2 公開分享版）

此文件記錄目前兩人版先精簡省略、未來若要正式分享給多組朋友使用時可快速補上的機制：

1. **自助「忘記密碼？」與重設密碼視窗**
   - 在 `AuthGateModal.vue` 的登入頁加上「忘記密碼？」按鈕，呼叫 `supabase.auth.resetPasswordForEmail(email, { redirectTo })`。
   - 監聽 `PASSWORD_RECOVERY` 事件，跳出「設定新密碼」彈窗並呼叫 `supabase.auth.updateUser({ password })`。
   - 需於 Supabase `Authentication → URL Configuration` 設定正式網域的 `Site URL` 與 `Redirect URLs`（Supabase 內建寄信免費額度為每小時 2 封，對偶發重設密碼已足夠；若未來用戶量大可再接 Resend 自訂 SMTP）。
   - *兩人版現況*：由專案擁有者透過 Supabase `Authentication → Users → Send password recovery` 處理即可。

2. **正式上線前移除測試工具**
   - 確認雙人配對與互動卡流程測試完畢後，移除 `CampSettingsView.vue` 底部的「測試：補 10 點互動積分」按鈕。
