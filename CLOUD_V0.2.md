# V0.2 雲端協作設計（尚未實作）

## 架構
GitHub Pages 靜態前端 + Supabase Auth + PostgreSQL + Row Level Security (RLS)。V0.1 `core.js` 的資料操作可重用，但同步需建立獨立 repository adapter，避免把 localStorage 當成共享資料庫。

## 資料表及關聯
- trips(id, title, start_date, end_date, owner_id, revision)
- trip_members(trip_id, user_id, role, status)：每個 Auth 使用者與旅程的角色關聯。
- participants(id, trip_id, name, adult)：分帳成員與登入帳號分離，小朋友不必有帳號。
- itinerary, expenses, expense_splits, shopping, tasks, travel_details：皆帶 trip_id，跨表關聯同時驗證 trip_id。保留 created_at/updated_at/updated_by/version。
- invitations：僅儲存高熵 token 的雜湊、到期時間、使用次數、撤銷狀態與角色。以受保護的 server-side/RPC 驗證邀請，不能由用戶自行插入 membership。

## 權限矩陣
| 操作 | Admin | Editor | Viewer |
|---|---|---|---|
| 瀏覽所屬旅程 | 是 | 是 | 是 |
| 編輯行程、帳務、購物、待辦 | 是 | 是 | 否 |
| 邀請／移除成員／角色設定 | 是 | 否 | 否 |
| 刪除整個旅程 | 是（確認） | 否 | 否 |

RLS 每張表都啟用，預設拒絕；SELECT 檢查已接受會員，INSERT/UPDATE/DELETE 檢查 Admin/Editor 且新舊資料旅程一致。成員表的角色修改只由管理者的受控函式處理；禁止使用者自行提升角色。管理金鑰 service_role 僅存伺服器端，絕不可放進公開網站。若使用 Storage，採 private bucket 及相同旅程權限，不用公開 URL。前端可公開 publishable/anon key，但必須完成並驗證 RLS。

## 交付流程
1. 使用者建立 Supabase 專案及設定 Auth 登入方式，GitHub Pages 設定合法 redirect URL。
2. 以 migration 建立表格、RLS policies、邀請流程及測試帳號；確認未登入、非成員、Viewer、Editor、Admin 權限差異。
3. 前端增加登入、旅程選擇、邀請／撤銷介面；管理者匯入 V0.1 JSON 為私人旅程，經確認後提交。
4. 實作 optimistic concurrency：更新需帶原 revision，衝突時重新載入並提示，不可靜默覆蓋；離線先採唯讀，日後再做佇列與合併。
5. 邀請連結示意 `https://YOUR_USERNAME.github.io/TravelBook/?invite=TOKEN`；登入後驗證 token 才能加入。不是現有可使用的連結。
6. 驗收：兩個不同帳號與裝置、同時修改、資料隔離、撤銷生效、過期 token、備份/還原、使用者刪除與退出旅程。

在上述驗收通過前，不宣稱具備多人共同編輯。若使用免費服務，部署時重新確認方案限制及暫停政策。
