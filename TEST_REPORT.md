# V0.2.0 測試報告

| 項目 | 結果 |
|---|---|
| JS syntax core/app/cloud/cloud-ui/sw | PASS |
| V0.1 seed、TWD/KRW、機票總額、尾數分帳、資料驗證、CSV、防護 | PASS（Node） |
| DOM double：原頁面、設定及共同編輯未設定畫面、HTML escape | PASS |
| Mock Auth REST headers、雲端與本機資料分離、revision、衝突草稿、Viewer guard、撤銷後清除畫面 | PASS（模擬） |
| 真實瀏覽器 smoke | BLOCKED：Chromium ERR_BLOCKED_BY_ADMINISTRATOR，未完成 |
| Supabase SQL migration、RLS、Auth、邀請、跨裝置同步 | NOT RUN：無使用者專案及測試帳號 |
| iOS／Android、PWA 安裝離線、NAVER 實機導航 | NOT RUN |

執行：node tests/core.test.js、node tests/render.test.js、node tests/cloud.test.js。真實 API 測試見 CLOUD_V0.2.md；尚未執行，不可視為已通過。伺服器結構驗證非完整欄位驗證，僅供信任家人協作。
