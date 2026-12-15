# V0.6 Cloud upgrade / Data Schema 2

## 既有 V0.5 自動部署（推薦）

你的 V0.5 已建立的 GitHub Actions、`SUPABASE_DB_URL` secret、`TB_AUTO_DEPLOY=true` variable、Pages Source = GitHub Actions、cloud-config.js 均沿用。先備份旅程及附件，暫停家人編輯。執行新版 update.bat，確認 workflow 的 build migration log：

```
Already applied: 20261215000100_api_v1.sql
Applied: 20261215000200_schema_v2.sql
```

這是預期輸出，並非本次已觀察到的正式部署紀錄。如果前次使用手動 baseline，ledger 可能會第一次套用 baseline 再套用 schema 2；應先確認資料庫處於 V0.5 API V1 狀態且尚未有新版資料。不要自行變更 ledger 或 checksum。未執行 SQL 失敗會阻止 Pages 發布。部署後所有客戶端須更新；切換旅程檢查既有帳務、附件與權限。

## SQL 變更

- `supabase/migrations/20261215000100_api_v1.sql` 原始位元不變；`setup.sql` 與 `migrate_to_api_v1.sql` 是歷史 baseline，不是完整 V0.6 單檔安裝。
- `20261215000200_schema_v2.sql` 只替換 `tb_action` 函式，沒有重建或刪除表，也不批次寫入旅程。舊旅程讀取時前端依既有 schema1 規則轉換為 schema2：保留 UUID、費用、既有成員 ID、行程、收藏、待辦、住宿租車，補入原有固定航班與濟州預設欄位。
- 新 RPC 要求 `api:1, schema:2`；已快取的舊 V0.5 客戶端也不能寫入。角色、revision、邀請、附件刪除檢查仍存在。Storage policy 不變。
- 伺服器資料驗證放寬日期、人數、幣別；保留金額、分攤、付款人、還款、選取成員、投票驗證。其他細節仍由前端驗證，不視為對不受信任使用者的完整 schema 防護。

## 手動模式（只適用未啟用自動部署者）

1. 現有 V0.5 DB：只執行 `supabase/migrations/20261215000200_schema_v2.sql` 一次，再發布 V0.6。
2. 全新 DB 或 V0.2–V0.4：先依 `CLOUD_V0.5.md` 執行 baseline (`setup.sql` 或 `migrate_to_api_v1.sql`，兩者擇一)，再執行 schema2 SQL。不要在已使用 V0.6 的 DB 重跑 baseline。
3. 此路徑不會自動建立 migration ledger。改用自動模式前，先備份與驗證 DB 並建立正確歷史，避免舊版函式意外覆蓋。推薦從一開始就採用自動模式。

## 驗收

- 檢查原 JEJU 2027 帳務、航班、住宿、成員仍正確，備份及刪除流程正常。
- 建立測試旅程，例如任意不同日期、2 位成員、JPY；加入支出與住宿，重新登入切換旅程驗證資料隔離。
- 使用獨立測試帳號檢查 Editor／Viewer、過期/撤銷邀請、Revision、舊協定拒絕、附件存取及刪除。測試帳號需事先驗證 Email；不得提供 DB password 或 token 給第三者。
- 重新 Run workflow 時新 migration 應顯示 Already applied。GitHub Actions 更新至 checkout v6、setup-node v6、configure-pages v6、upload-pages-artifact v5、deploy-pages v5；仍須實際驗證 runner 與 artifact 發布。
- DB update 成功但 Pages 失敗時，修正 workflow 並重跑；不要回退只支援 schema1 的程式或重跑舊 SQL。
