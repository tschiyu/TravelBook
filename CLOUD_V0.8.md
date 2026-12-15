# V0.8｜Advanced Cloud Synchronization

APP 0.8.0 / DB API 1 / Data Schema 2 / Sync protocol 1。

## 更新方式

V0.7 已部署者只需備份並執行新版 update.bat；原本的 Secret、Variable、Pages、cloud-config.js 均保留。新增 `20261215000300_sync_v1.sql`，舊兩份 migration 原始位元不變。自動部署詳細步驟見 DEPLOYMENT.md。若是手動模式、且確定已完成 schema 2，僅執行第三份 migration 一次；未完成 schema 2 時需依序執行缺少的 migration，禁止重跑舊 baseline。手動模式不建立 ledger，日後轉自動須核對歷史。

## 同步與權限

- 新增 `sync:1` 協定參數及 capabilities 驗證，阻止舊前端覆蓋新版內容；資料 schema 保持 2。
- 每次 save 仍需 revision。第一次發生 `TB_CONFLICT` 時讀取最新版，前端用 base/local/remote 三方比較；不同紀錄及相容欄位可自動合併，保留財務紀錄原子性。合併後驗證全份資料關聯，再以最新 revision 提交一次。第二次衝突不循環重試。相同欄位、刪除對修改、不可辨識陣列或不相容排序拒絕合併。未知欄位盡量保留。
- 非逐筆 SQL patch、無 WebSocket 即時訂閱、無離線寫入佇列；仍是整份 JSON 的 optimistic concurrency，15 秒輪詢。衝突草稿仍在當前頁記憶體，應先下載，不要整份覆蓋新版。
- 新增 `tb_trip_history`，RLS 開啟、無一般使用者直接讀寫權限。成功 save 前將原內容及原 revision、更新操作者、時間寫入歷史；每旅程最多 20 個被取代的快照，與更新同交易。管理者可讀取歷史及下載 JSON，還原 schema2 歷史以原有伺服器驗證與 revision 寫成新版本，舊 schema1 快照先下載並由前端轉換。沒有 V0.8 之前的操作紀錄，也不是完整不可竄改審計系統。歷史不涵蓋權限/邀請或附件的變更，附件原檔不會還原；可能有過期關聯。
- 新增 `deleted_at`，移入回收筒保留原 trip ID、資料、成員及附件，撤銷未接受邀請。被回收旅程不可 get/save/invite/accept，也不能讀寫私人 Storage，只有 owner 可列出、還原或永久刪除。還原復原既有成員權限，未接受邀請需重發。永久刪除必須比對 revision、輸入 PURGE 確認及確認無附件；如仍有附件，先還原旅程清理檔案，再移入回收筒。永久刪除透過原外鍵 cascade 清除成員、邀請、歷史。回收筒不自動清除。
- 既有旅程、帳務、成員、邀請、附件不批次重寫；保留原有 RLS、金額驗證與 2 MB JSON 限制。歷史最多約 40 MB 原始 JSON/旅程（實際資料庫用量受 TOAST、索引等影響），請留意儲存額度。

## 部署驗收（使用獨立測試旅程）

1. 三份 SQL 自動完成、重跑均 Already applied；V0.7 客戶端應被拒絕，V0.8 能登入。
2. 兩台裝置開啟同一旅程：修改不同景點，均應保留；修改同一欄應拒絕第二筆並保留草稿；同一筆帳務衝突不可合併。
3. 管理者載入歷史，核對帳號與時間、下載及還原。Editor/Viewer 嘗試呼叫歷史 RPC 應拒絕。
4. 使用含私人附件的測試旅程移入回收筒；家人不可開啟、原有附件不可讀取、舊邀請不可接受。還原後確認權限和附件恢復。
5. 再移入回收筒，永久刪除需先清空附件；確認另一同名旅程及本機資料不受影響。
6. 檢查既有機票金額、歷史分帳、行李資料、離線小冊及手機更新。

未在正式 Supabase 執行本版 SQL，不得把模擬測試當作權限實測結果。
