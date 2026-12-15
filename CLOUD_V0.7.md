# TravelBook V0.7.0 雲端更新

APP 0.7.0 / DB API 1 / Data Schema 2。從 V0.6 升級沒有新的資料庫 migration，也不需重新設定 GitHub Secret 或 cloud-config.js。保留兩份既有 SQL 完整位元內容。

## 既有使用者
1. 匯出旅程 JSON、另行下載附件備份。
2. 解壓本版至獨立目錄，執行 update.bat，預設原有 TravelBook Git 工作目錄。確認遠端及 main 分支；保留 cloud-config.js。
3. Actions → TravelBook gated deployment → build → Apply pending database migrations：應顯示兩份 `Already applied`（若已完成 V0.6），而非新增 SQL。若自 V0.5 直接更新，schema V2 才會執行。現有 SUPABASE_DB_URL / TB_AUTO_DEPLOY / Pages Source 不變。
4. 確認 build、deploy 成功，設定 → 檢查網站更新。建議所有成員更新 V0.7.0。

## 資料與權限
可選 JSON 欄位 `luggage`, `packing`, `fileLinks`，行程／收藏的 `hours`, `admission`, `parking`, `official`, `tips`。現有 RPC 儲存完整 payload；不更改 Auth/RLS 或 Storage。新欄位由前端驗證，無新增伺服器端欄位約束。Admin/Editor 可編輯；Viewer 唯讀；檔案存取仍由原有 Storage policies 授權。關聯 metadata 不是檔案本身，不授予額外檔案存取。每筆關聯只能指向當前載入的旅程附件及行程/記帳。既有 0.6 客戶端仍可連線，但不顯示新功能，應更新並避免使用舊版整份匯入或重置；舊版操作可能留下無效關聯（可手動清除）。JSON 備份不含二進位附件；不要公開備份。

## 全新部署
依 CLOUD_V0.5.md 及 CLOUD_V0.6.md 設定。自動部署會依序套用 baseline 和 schema V2。不要在已更新的資料庫重跑 setup.sql 或歷史 SQL。手動安裝僅依先前流程建立兩份 SQL，本版無新增 SQL。

## 驗收
用測試旅程：新增去/回程托運額度、打包項目；兩裝置同步；上傳測試圖片和 PDF、分別關聯行程與記帳；Editor 可修改關聯但不能刪原檔；Viewer 不能寫入；切換旅程看不到別團檔案；刪行程後原檔仍存在。若原檔刪除成功而關聯儲存失敗，重新同步後手動解除。確認舊帳務金額、附件、成員與邀請仍在。
