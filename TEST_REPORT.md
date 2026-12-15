# TravelBook V0.7.0 測試報告

## 已執行
- 8 組 Node.js 測試：core、finance、planner、render、cloud、tools、multitrip、assistant，全部 PASS。render/cloud 是 DOM/API 模擬，不是真實瀏覽器或資料庫。
- 4 項 Python migration script 測試：PASS。
- V0.6 原始 ZIP 的兩份 migration SHA-256 比對：完全相同。
  - 20261215000100_api_v1.sql: f4b9ce201f97557ccca6dcb72677b3accaadb2ab10cb5601bb434e4cc72af7d2
  - 20261215000200_schema_v2.sql: a8d0c975e7b1c3dacf6df1141f46488278d5eadbe63c4a5454d60ba7ac3535e1
- 新增行李測試：空白/0 區別、超重、精確到克、重複額度拒絕、批次設定不覆蓋、常用清單不重複、成員關聯保護。
- 新增資料測試：舊資料補欄、未知欄位保留、複製不帶附件關聯/行李、行程刪除解除附件關聯、拒絕無效檔名與網址、HTML escape。
- 新增統計測試：未填日期/旅程外/每日支出總和等於支出、韓元換算、付款方式與還款排除。
- 新增附件模擬測試：選擇已載入同旅程檔案、拒絕無效檔案、Viewer 禁止寫入、不同旅程不顯示舊檔案。

## 尚未驗證
- 已嘗試 Playwright Chromium，但 `Page.goto: net::ERR_BLOCKED_BY_ADMINISTRATOR` 阻擋 localhost；未完成真實瀏覽器 CRUD、PWA 與手機驗收。
- 未連接使用者的 Supabase / GitHub，正式 Storage RLS、多人同步、附件關聯、GitHub Actions 實際部署待驗證。已擴充可選的 `tests/cloud_live.test.js`，僅限測試專案與測試帳號執行。
- 未在 Windows 實機執行 update.bat。

## 建議使用者驗收
先用測試旅程確認行李 CRUD、個人篩選、實秤超重提醒；再驗證原有記帳、附件兩種角色與跨旅程隔離；最後回到 JEJU 2027 核對費用、成員、行程、邀請及附件。詳細見 CLOUD_V0.7.md。

- 另於隔離的本機 Git Repository 及 bare remote 實際執行 V0.7 更新工具（Pull、檔案複製、Stage、Commit、Push）：PASS；原 cloud-config.js、既有 Git History、兩份 Migration 內容保持不變，新 assistant.js 及測試檔均有上傳。這是 Linux 模擬 Git 流程，不代表 Windows BAT 實機測試。
