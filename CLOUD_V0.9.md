# V0.9 RC｜雲端圖片與部署

## 從 V0.8 更新

沿用既有 GitHub Actions gated deployment。備份各旅程 JSON 與私人附件，暫停其他家人修改，從新版 ZIP 的解壓縮目錄執行 `update.bat`。保留 cloud-config.js、GitHub Secret/Variable、原 Git History。不要手動重跑歷史 SQL。

預期 Actions build 的 Apply pending database migrations：

```
Already applied: 20261215000100_api_v1.sql
Already applied: 20261215000200_schema_v2.sql
Already applied: 20261215000300_sync_v1.sql
Applied: 20261215000400_media_v1.sql
```

若從更舊版本升級，未套用的 Migration 會依序執行。下一次部署四份均應 Already applied。Migration 成功後才發布 Pages。所有家庭成員需更新，舊版客戶端會被拒絕雲端操作。DB API 1、Data Schema 2、Sync 1 維持，Media capability 1 新增。Migration 只更新 RPC 函式與驗證，不刪除原資料或修改原 Storage RLS。

## 資料及權限

- 新的 `media` 陣列是可選欄位；舊資料讀取補空陣列，保留原有 fileLinks。圖片可關聯 cover、shop、event、place、expense；每旅程只有一個封面。
- 雲端照片和收據存入既有私人 `travelbook-private` bucket，透過旅程 UUID + 檔名存取，使用登入憑證下載 Blob，不建立公開網址。檔案上限 10 MB，顯示前檢查 MIME，PDF 在點擊時下載。
- 本機照片壓縮成 JPEG 內嵌資料（單張最多 350000 Base64 字元，合計 1000000 字元）。匯入或將本機資料建立雲端旅程時內嵌圖會隨資料共享，受同一旅程權限保護，並計入 2 MB 旅程 JSON 上限。雲端上傳使用檔案引用，不受此內嵌容量上限影響。
- Admin/Editor 上傳及解除圖片關聯；Viewer 僅可查看。Admin 從旅遊工具刪除原檔；原檔移除後可能造成歷史版本中的附件無法查看。
- 新封面儲存後保留舊原檔，可供歷史還原；移除關聯不刪原檔。若上傳成功但資料儲存失敗，檔案仍在旅遊工具，避免誤刪可恢復的資料。重新關聯需使用既有附件管理（行程/記帳）或重新上傳。請定期檢查無用檔案。回收筒永久刪除仍須先清空私人附件。
- 已有照片及收據原檔不會因 JSON 備份自動下載。新旅程複製不包含任何上傳圖片或原始附件。JSON 匯入其他旅程的雲端引用可能找不到原檔；應下載原檔並在目標旅程重新上傳。

## 真實雲端驗收（測試旅程）

1. 管理者建立測試旅程，邀請一個 Editor、一個 Viewer；另準備非成員帳號。
2. Admin 更換封面（選圖、縮放、調整位置、儲存），另一台裝置刷新確認畫面。Editor 新增商品與兩張照片，記帳上傳發票及 PDF，Viewer 可看不可改。
3. 以非成員存取附件路徑，應被 RLS 拒絕；移除成員後重新同步，該成員不應取得新附件。確認同名旅程不會串圖。
4. 兩人同時新增不同商品／照片應合併；兩人同時改封面應阻止覆蓋，並保留草稿或報錯。
5. 恢復預設封面、刪除商品、歷史還原，確認資料及原檔行為符合說明。回收筒的附件應暫停存取。
6. 以 iPhone/Android 測試相簿選取、裁切預覽、橫直圖、PDF 下載、重新載入及 PWA 更新。HEIC 不支援，先轉 JPEG。

目前正式 Supabase SQL、RLS、手機及 GitHub Actions 尚未在使用者專案驗證。本版為 RC，不應視為正式安全驗收完成。
