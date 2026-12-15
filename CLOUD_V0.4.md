# TravelBook V0.4.0｜雲端部署及共同編輯

## 0. 本版範圍
沿用 V0.1 schema:1、本機 storage key 及 JEJU 2027 資料；登入後將本機複製為雲端旅程。分帳的 8 人與登入帳號分離。每次儲存整份 JSON + revision（非逐欄同步）；約 15 秒輪詢，編輯中暫停讀取。衝突拒絕寫入，不自動合併；可下載未儲存草稿再手動重做，**不可直接把舊草稿整份匯入覆蓋他人更新**。離線僅可讀取目前頁面記憶體中的雲端內容，重新開啟沒有雲端快取；本機模式獨立。Session 在 sessionStorage，雲端旅程內容不寫入 localStorage。登出／撤銷後清除畫面，已下載的備份無法遠端收回。固定日期及航班尚未一般化，不支援照片上傳、Google OAuth、密碼重設 UI、完整離線編輯、Realtime WebSocket。

## 1. 先備份 V0.1/V0.2/V0.3
開 https://tschiyu.github.io/TravelBook/ → 設定 → 匯出 JSON；保存在私人資料夾，不可上傳 GitHub。若各裝置都有不同修改，先由主編手動整合。

## 1.1 已有 V0.2 或 V0.3 Supabase 專案（重要）
先停止全員編輯，在管理者帳號匯出每個雲端旅程 JSON，並備份本機 JSON、既有 `cloud-config.js`。建議另於 Dashboard 備份資料庫。SQL Editor 只執行 `supabase/migrate_v0.3_to_v0.4.sql`（不要重新執行 setup.sql）。此 migration 使用 CREATE OR REPLACE FUNCTION，不刪除資料表或旅程、成員、邀請；新增 planner capability、旅程識別欄位、Admin 刪除 RPC 與收藏欄位的部分驗證；保留 V0.3 分帳驗證。執行後 V0.2/V0.3 雲端客戶端會被拒絕，全部裝置需升級 V0.4；不要直接降版。新版連到未遷移的資料庫也會拒絕雲端操作。更新 GitHub 時保留既有公開設定。若完全未建立 Supabase，才走下一節；僅本機使用不需 SQL。

## 2. 建立 Supabase 專案（一次性，新專案才做）
1. 前往 https://supabase.com/dashboard ，登入並建立專案（建議名稱 TravelBook，選鄰近台灣且可用的區域）。
2. 設定高強度 Database Password，妥善保存，不必提供給 ChatGPT、家人或 GitHub。
3. SQL Editor → New query → 開啟 ZIP 的 `supabase/setup.sql`，複製全部 SQL 執行（Run）。只執行一次，使用全新專案；失敗時確認 transaction 回滾及錯誤，不要重複建立或任意 DROP。應有 tb_trips、tb_members、tb_invites 及 tb_action RPC。
4. 在 Project Settings / Connect / API Keys 取得 Project URL 及 **Publishable key**（`sb_publishable_...`；亦支援舊 anon JWT）。切勿使用 `sb_secret_`、`service_role`、DB 密碼。
5. Authentication → URL Configuration：Site URL 設為 `https://tschiyu.github.io/TravelBook/`，Redirect URLs 允許完全相同網址；如需本機測試才另加 `http://localhost:8000/`。保持 Email provider 啟用、Confirm email 開啟，密碼最少 8 字元（可設更強）。

## 3. 家庭成員帳號：二選一
A. 建議正式家庭使用：設定 Custom SMTP（Authentication → Emails / SMTP；依 Dashboard 介面名稱而異），保留 Confirm email，再允許註冊。成員用自己的 Email 註冊、驗證、登入。官方預設 SMTP 僅支援組織團隊成員且限流，**不要為了寄信把家人加成 Supabase 組織管理者，不要關閉 Confirm email**。SMTP 官方指南：https://supabase.com/docs/guides/auth/auth-smtp

B. 少量測試／家庭封閉帳號：由你在 Authentication → Users → Add user → Create new user 手動建立使用者，親自核對每個人的 Email，勾選 Auto Confirm User，使用各自唯一強密碼並以私人安全管道交付；可關閉公開註冊，保留 Confirm email。此方式不需寄註冊驗證信，但由管理者負責確認身分，密碼重設需透過 Supabase 管理流程／SMTP。本版 UI 的註冊按鈕在關閉註冊時會由 Auth 拒絕。請勿共用帳號或密碼。

## 4. 設定前端及 GitHub
在現有 Git 工作目錄先 `git pull --ff-only origin main`，再覆蓋 ZIP 內部所有專案檔案（保留 .git）。編輯 cloud-config.js：

```js
window.TRAVELBOOK_CLOUD = {
  url: 'https://YOUR_PROJECT_REF.supabase.co',
  key: 'sb_publishable_YOUR_PUBLIC_KEY'
};
```

公開 key 是給瀏覽器的識別金鑰，真正權限由 Auth + RPC + RLS 控制。將 `sw.js` 的 CACHE 版本改成未使用過的字串（若已上傳空設定版）。檢查 Git staged 檔案沒有任何個人資料、備份或私密金鑰，再 commit / push。GitHub Pages 維持原設定，不需重新建立。Actions 成功後到網站 → 設定 → 檢查網站更新，確認 V0.4.0。如遇快取問題，先備份本機資料，再清除 Service Worker 或使用無痕視窗驗證；不要直接清除全部網站資料。

## 5. 建立 JEJU 2027 與邀請家人
1. 原本的瀏覽器開啟 V0.4，確認 V0.1 資料仍在；若換裝置，先在本機模式匯入 JSON。
2. 更多 → 共同編輯（電腦側邊欄直接進入）。以管理者帳號登入。
3. 按「將本機資料建立為私人旅程」並確認；本機原資料不會被清除。只需建立一次；家人不應各自建立雲端副本。
4. 在「邀請及管理成員」輸入家人的 Email，選編輯者或瀏覽者 → 產生邀請連結 → 複製，私下傳送 LINE。
5. 家人開啟連結，用指定帳號登入 → 接受邀請。若註冊驗證後邀請消失，重新開啟原連結。邀請為一次性、7 日到期、Email 綁定；不能轉交別人。
6. 管理者可變更 Editor/Viewer、移除成員、撤銷未使用邀請。登入後可從「我的雲端旅程」重新開啟；切回本機不會刪除雲端資料。

## 5.1 刪除雲端旅程（V0.4）
1. 「更多 → 共同編輯 → 我的雲端旅程 → 更新旅程列表」。同名旅程請依 ID 末 8 碼、日期、更新時間、Rev 及實際內容確認；也可開啟各旅程查看已加入成員。
2. 在要刪除的旅程列點「備份 JSON」並確認檔案已下載。JSON 僅包含旅程資料，不包含成員帳號權限、邀請或完整資料庫備份；還原只能建立新的旅程，需重新邀請。
3. 只有 Admin 可按「刪除旅程」，輸入畫面指定 `DELETE xxxxxxxx`。RPC 在旅程鎖內再次驗證 owner、revision、確認文字及 ID。刪除後透過外鍵 cascade 一併刪除成員及邀請，其他同名旅程不受影響。
4. 刪除目前旅程會切回本機；其他使用者下一次同步將失去存取權。其他已下載的資料無法遠端收回。不要假設有資源回收筒。
5. 若顯示版本衝突，先更新列表、重新確認及備份；不要重試過期的刪除指令。

## 6. 安全設計與限制
三個資料表開 RLS 且拒絕 anon/authenticated 直接存取；唯一公開 RPC 僅授權 authenticated，SECURITY DEFINER 固定 search_path，明確檢查已確認 Email、auth.uid()、旅程角色；鎖定旅程 row 後再修改及驗證 revision。邀請 token 僅存 SHA-256 hash；以兩個隨機 UUID 形成 64 hex 字元。管理者為建立者，不支援轉移所有權；Editor 可以編輯整份旅程，Viewer 唯讀但可匯出；管理者可在 UI 匯入整份備份。由於是整份 JSON，受信任 Editor 透過 RPC 也具有整份資料寫入能力。伺服器驗證必要結構、固定日期、大小 2 MB 等；新增部分分帳、成員及還款驗證；完整欄位及關聯驗證仍在前端，尚未做到所有欄位的後端 schema 驗證。只邀請信任的家人。不要把護照、訂位碼、付款卡號等敏感資料放進旅遊資料。公開前端的同 origin 其他網頁亦應由你控制。

## 7. 正式驗收（必須做）
以測試旅程、三個不同已驗證帳號與兩個瀏覽器／手機進行。測試過程不得使用正式資料。
- 未登入及未邀請帳號看不到資料；嘗試直接 REST table 查詢失敗／無資料。
- 管理者建立旅程，Editor 用指定 Email 接受邀請；其他 Email、重複使用及撤銷連結均失敗。
- 驗證 V0.2/V0.3 客戶端被拒絕、V0.3 舊備份可讀取；測試加權、指定金額、部分還款與 CSV，在兩個裝置得到相同結算。
- Editor 新增景點、記帳，另一裝置在輪詢後看到更新；Viewer 無法儲存、邀請或變更角色。
- 兩位 Editor 或 Admin 同時編輯同一 revision；先存者成功，後存者被拒絕，草稿保留，最新資料不被覆蓋。
- 管理者把 Editor 改成 Viewer，再移除成員；確認下一次 API 讀寫失敗，前端鎖定舊資料。
- 建立兩筆同名測試旅程；確認 Viewer/Editor 不能刪除，Admin 錯誤確認文字或過期 Rev 不能刪除；正確刪除後另一筆仍存在、已加入成員及邀請無法再讀取。
- 離線雲端不能修改；重新連線後需成功同步。切回本機、登出、重新登入、JSON 備份都正常；手機 PWA 更新與 NAVER App 導航實測。

可使用 `tests/cloud_live.test.js` 做真實 API 驗收（Node.js 18+，建議專用測試專案）。需設定環境變數 TB_URL、TB_KEY、TB_ADMIN_EMAIL/PASSWORD、TB_EDITOR_EMAIL/PASSWORD、TB_VIEWER_EMAIL/PASSWORD（完整變數名稱例如 TB_ADMIN_PASSWORD）。切勿提交含密碼的批次檔。執行 `node tests/cloud_live.test.js`。測試會建立同名測試旅程並以 RPC 刪除；若中途失敗，請依輸出的 UUID 核對並清理該筆測試資料，不可刪除正式旅程。

本次交付已通過模擬測試，但未實際連線到你的 Supabase，SQL 尚未在真實 PostgreSQL 執行，不能將 RLS/API 測試視為已通過。請完成以上流程後才輸入正式資料及分享給家人。
