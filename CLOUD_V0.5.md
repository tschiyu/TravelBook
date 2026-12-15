# TravelBook V0.5｜一次設定、自動更新 Supabase

## 0. 選擇方案
- **自動（推薦）**：一次設定 GitHub Actions Secret + Variable + Pages Source；不用手動貼 SQL。V0.5 自動執行 DB API V1 baseline；未來無新 SQL 的進版只檢查 ledger，不重跑 SQL。
- **手動（更少初次設定）**：維持原本 branch deployment，這次執行一份 SQL；後續一般前端更新不必執行 SQL。未來新 DB 結構才需 SQL。
- **本機**：不需 Supabase；使用 start.bat。

目前資料庫假設為 TravelBook 專用專案，既有 V0.2–V0.4 SQL 沒有自行改表。V0.5 不刪除原有 tb_trips / tb_members / tb_invites，重建 RPC 與加入 Storage bucket/policy。原本 schema:1 保留。首次 migration 後 V0.4 及更舊客戶端將被拒絕，所有人需刷新。之後 APP_VERSION 可獨立進版，固定 api:1，只有不相容資料或安全變更才升級 DB。先停止家人編輯，備份每個旅程 JSON、原本 cloud-config.js，並確認 Supabase 資料庫備份方式；附件另下載。

## 1. 既有專案：自動模式設定（一次）
1. Supabase Dashboard → 你的 TravelBook Project → Connect → Session pooler。使用 port 5432、database postgres。複製 URI 格式，填入專案自己的 DB 密碼；若含 @、:、/、#、% 等字元，必須 URI percent-encode 密碼部分。加上 `?sslmode=require`（已有 query 時使用 &）。範例（非實際憑證）：`postgresql://postgres.PROJECT_REF:PERCENT_ENCODED_PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres?sslmode=require`。不使用 transaction pooler port 6543。若密碼不確定，於 Dashboard 依安全流程重設，注意其他應用可能受影響。絕不傳送密碼給 ChatGPT 或家人。
2. GitHub https://github.com/tschiyu/TravelBook/settings/secrets/actions → Repository secrets → New repository secret，Name `SUPABASE_DB_URL`，Secret 為上一步 URI。這個 URI 具有 DB 管理能力；僅限信任的 repo 維護者，保護 main branch、勿執行不可信 PR workflow。若公開過請立即輪換。自動腳本只在 main push / main workflow_dispatch 使用 Secret，不在前端或 artifact 保存它。無需 Supabase Access Token 或 CLI。
3. Settings → Secrets and variables → Actions → Variables → New repository variable，Name `TB_AUTO_DEPLOY`，Value `true`（小寫）。
4. Settings → Pages → Source **GitHub Actions**（不再使用 Deploy from a branch）。要在 Push 新版前切換；否則舊的 branch Pages 可能不經 migration 就發布，無法保證 gating。若因切換暫時不可使用，完成新版部署即可。
5. 按 README 執行新解壓資料夾的 update.bat 或手動複製，保留舊 `cloud-config.js`；Push 至 main。Actions → TravelBook gated deployment。首次 baseline 應顯示 Applied，第二次及後續相同 migration 顯示 Already applied。若沒有自動執行，在 Actions 選 workflow → Run workflow → main。
6. `build` 與 `deploy` 成功後開啟原有網站，檢查更新。若 build fail，不發布新 Pages；閱讀錯誤，修正 Secret/設定或 SQL 後重新執行，**不要任意重置資料庫**。若已遷移但 deploy fail，重新執行同一 workflow，不用還原 DB 或重做 SQL。相容 DB API 與資料格式的未來版本不會造成第一次版本切換時的中斷。

## 2. Migration 如何避免重複執行
`supabase/migrations/20261215000100_api_v1.sql` 為第一個受控 baseline（亦可手動執行）。`scripts/migrate.py` 透過 psql 依檔名順序執行，使用 private `travelbook_meta.applied_migrations` 及 SHA-256 checksum，transaction + advisory lock。成功的 SQL 與 ledger 同一 transaction；失敗回滾，不標記成功；已執行同 checksum 跳過；已執行但檔案內容改變停止。腳本核對 URI project ref 與 cloud-config.js，不匹配即拒絕。V0.2–V0.4 的手動 SQL 不在本 ledger，因此不需要對 Supabase CLI 舊歷史做 repair；baseline 使用 IF NOT EXISTS / CREATE OR REPLACE / policy replace。它不覆寫既有旅程資料。若已手動執行 V0.5，再切換自動模式，第一次會安全重套此 baseline 並寫 ledger；若曾自行修改 DB，先審查差異，不要盲目執行。

未來新增 migration：新增 `YYYYMMDDHHMMSS_description.sql`，用外層 begin; / commit;，禁止內層 transaction 或 psql meta commands，保留所有歷史檔案不改內容。資料庫已套用的 schema 不會被自動回滾；破壞性 migration 不應自動部署，先備份並安排人工驗收。

## 3. 不設定 Secret 的手動模式
維持 Pages → Deploy from a branch → main / root，TB_AUTO_DEPLOY 不設定或為 false。Supabase SQL Editor → New query → 貼完整 `supabase/migrate_to_api_v1.sql` → Run（V0.2/0.3/0.4 通用）。新專案用 `supabase/setup.sql`（內容相同）。只執行一份，確認完成才更新 GitHub。不要執行舊版 SQL。後續不需要 SQL 時直接更新前端；若未來需要新 migration 要自己執行。此模式沒有自動 DB gate；如果之前開啟自動模式，請明確切回 branch 並檢查版本相容性。

## 4. 新建 Supabase（已有的跳過）
建立專用 Project，選擇合適 Region、強 DB 密碼。取得 Project URL、Publishable key（或舊 anon JWT），將 cloud-config.example.js 複製為 cloud-config.js 後填入。公開 key 不是管理金鑰；嚴禁使用 service_role 或 sb_secret。Authentication → URL Configuration：Site URL https://tschiyu.github.io/TravelBook/ ，Redirect URLs 同網址；本機測試才加 localhost。Email Provider / Confirm email 啟用，密碼至少 8 字元。

家庭使用者：預設 Supabase SMTP 可能只允許組織團隊 Email；建議設定 Custom SMTP（https://supabase.com/docs/guides/auth/auth-smtp）後由家人註冊驗證。封閉家庭亦可由管理者在 Authentication → Users → Add user → Create new user，親自核對 Email、使用各自不同密碼並 Auto Confirm User，私下交付；不需要加入 Supabase 管理團隊。管理者在 TravelBook 登入一次，建立或開啟已存在的私人旅程，對每個成員指定 Email 及 Editor/Viewer 產生邀請連結（7 天有效、一次性）。不要為了避免重複帳號或寄信限制關閉驗證或分享共用密碼。

## 5. 私人 Storage 驗收
Bucket `travelbook-private` 為 private，10 MB，限定 JPEG/PNG/WebP/PDF。路徑 `trip_uuid/category-random_uuid-filename.ext`。RLS 讀取檢查 verified user 與成員，insert 需 Admin/Editor，delete 需 Admin，無 update policy。從瀏覽器透過使用者 JWT 下載，不產生公開/長期 signed URL。請確認 Storage 中沒有其他過寬 policy 允許這個 bucket。不要只依 UI 按鈕判斷安全。

測試：專用測試專案建立 Admin/Editor/Viewer 三個確認帳號，使用 `tests/cloud_live.test.js` 的環境變數執行，確認 Viewer 上傳/刪除受拒、Editor 可上傳但不可刪除、非成員／未登入不可讀、Admin 可刪除、旅程有附件時拒絕刪除。若測試中途失敗，依輸出的測試旅程 ID 手動清除測試附件及旅程；不可用正式旅程。測試未執行前不要上傳敏感文件。已下載的檔案無法撤回；移除權限後伺服器拒絕之後的新請求。刪除旅程前先清空所有附件（Storage API，勿直接刪 storage.objects 資料列），先下載備份。JSON 只包含旅程，不含二進位附件、原邀請/權限。

## 6. 排錯
- `TB_CLIENT_UPDATE`：新版還沒部署或 baseline 未執行；不要降低安全檢查。先查 Actions 與 SQL，再網站設定 → 檢查更新。
- Actions skipped：確認 TB_AUTO_DEPLOY=true 及 main。Pages Source 必須 GitHub Actions。
- DB URI mismatch：檢查 pooler username `postgres.<project_ref>`、port 5432、cloud-config.js 的 Project URL；不要把 secret 放進 config。
- Migration checksum mismatch：恢復歷史 migration 原始檔，不要任意刪 ledger；需要調整用新檔案。
- Private Storage 403：檢查 migration、目前旅程與權限；不可將 bucket 改 Public。先使用測試檔案。
- 頁面仍為 V0.4：設定 → 檢查網站更新，完成新版 SW 安裝再確認 reload。先備份本機資料，不要直接清除全部網站儲存。
- 服務無法連線：保留本機資料/離線小冊，查看 Supabase Project 狀態及方案；切勿為解決此問題降低 RLS。

官方參考：https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site 、https://supabase.com/docs/guides/database/connecting-to-postgres 、https://supabase.com/docs/guides/storage/security/access-control 。本版採 psql 私有 ledger，而非 Supabase CLI migration history。
