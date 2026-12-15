# TravelBook V0.8.0 測試報告

## 已執行測試

| 項目 | 結果 |
| --- | --- |
| Node.js 9 組測試（core、finance、planner、render、cloud、tools、multitrip、assistant、sync） | PASS |
| Python Migration script 5 項（含新 sync SQL 產生與檢查） | PASS |
| 不同紀錄／欄位合併、相同欄位衝突、同一筆帳務原子性 | PASS（核心測試） |
| 刪除／修改衝突、相容新增、排序衝突、跨紀錄關聯驗證 | PASS（核心測試） |
| 版本衝突後讀取新版、合併並帶新版 revision 重試一次 | PASS（REST 模擬） |
| 歷史清單、還原歷史、回收筒還原、指定 UUID/revision/PURGE | PASS（REST 模擬） |
| 既有權限撤銷、Viewer 寫入阻擋、雲端／本機隔離 | PASS（REST 模擬） |
| 既有 NT$107,095 機票、分帳、行李及附件資料相容 | PASS（範例及核心測試） |
| 真實本機 Git Repository 更新工具：pull/copy/stage/commit/push | PASS（隔離 bare remote，非正式 GitHub） |
| cloud-config.js 保留與前兩份 SQL SHA-256 相同 | PASS |
| 新增 sync.js、README、部署文件與 SQL 已納入發布清單及 workflow | PASS（檔案檢查） |

## 尚待驗收／限制

- Chromium 實際測試已嘗試，`page.goto(http://127.0.0.1:8765/)` 被執行環境政策以 `ERR_BLOCKED_BY_ADMINISTRATOR` 阻擋。靜態 DOM 渲染不是實際手機測試。
- 沒有正式 Supabase 帳號或 PostgreSQL 伺服器，未執行新 SQL、真實 RLS、多人併發、Storage 或歷史還原測試。Migration 腳本測試只驗證產生內容與 ledger 規則，不代表 SQL 已在資料庫執行成功。請依 CLOUD_V0.8.md 以隔離測試旅程驗收；已更新 live test script。
- 未直接修改使用者 GitHub Repository，正式 GitHub Actions 與手機 PWA 更新待驗證。
- 雲端同步仍為整份 JSON＋revision、15 秒輪詢；無 WebSocket、離線寫入佇列或操作級持久化草稿。只在相容修改時自動合併一次。
- 歷史只記錄 V0.8 起被取代的旅遊內容，限 20 個快照；不是完整權限/附件操作審計。回收筒不自動清空，永久刪除需要先清空附件。
- 檔案連結的歷史還原不會回復原檔；DB 空間用量需監控。既有伺服器驗證仍非所有欄位的完整 schema 驗證，適合受信任的家庭成員。
