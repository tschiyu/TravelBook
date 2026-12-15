# TravelBook｜雲端設定及驗收

適用 V1.5.4；使用者教學見 [README](README.md)，更新見 [DEPLOYMENT](DEPLOYMENT.md)。

## 首次設定（既有自動部署者跳過）

1. Supabase Dashboard → 你的 TravelBook Project → Connect → Session pooler。使用 port 5432、database postgres。複製 URI 格式，填入專案自己的 DB 密碼；若含 @、:、/、#、% 等字元，必須 URI percent-encode 密碼部分。加上 `?sslmode=require`（已有 query 時使用 &）。範例（非實際憑證）：`postgresql://postgres.PROJECT_REF:PERCENT_ENCODED_PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres?sslmode=require`。不使用 transaction pooler port 6543。若密碼不確定，於 Dashboard 依安全流程重設，注意其他應用可能受影響。絕不傳送密碼給 ChatGPT 或家人。
2. GitHub https://github.com/tschiyu/TravelBook/settings/secrets/actions → Repository secrets → New repository secret，Name `SUPABASE_DB_URL`，Secret 為上一步 URI。這個 URI 具有 DB 管理能力；僅限信任的 repo 維護者，保護 main branch、勿執行不可信 PR workflow。若公開過請立即輪換。自動腳本只在 main push / main workflow_dispatch 使用 Secret，不在前端或 artifact 保存它。無需 Supabase Access Token 或 CLI。
3. Settings → Secrets and variables → Actions → Variables → New repository variable，Name `TB_AUTO_DEPLOY`，Value `true`（小寫）。
4. Settings → Pages → Source **GitHub Actions**（不再使用 Deploy from a branch）。要在 Push 新版前切換；否則舊的 branch Pages 可能不經 migration 就發布，無法保證 gating。若因切換暫時不可使用，完成新版部署即可。
5. 按 README 執行新解壓資料夾的 update.bat 或手動複製，保留舊 `cloud-config.js`；Push 至 main。Actions → TravelBook gated deployment。首次 baseline 應顯示 Applied，第二次及後續相同 migration 顯示 Already applied。若沒有自動執行，在 Actions 選 workflow → Run workflow → main。
6. `build` 與 `deploy` 成功後開啟原有網站，檢查更新。若 build fail，不發布新 Pages；閱讀錯誤，修正 Secret/設定或 SQL 後重新執行，**不要任意重置資料庫**。若已遷移但 deploy fail，重新執行同一 workflow，不用還原 DB 或重做 SQL。相容 DB API 與資料格式的未來版本不會造成第一次版本切換時的中斷。


## 新建專案與帳號

建立專用 Project，選擇合適 Region、強 DB 密碼。取得 Project URL、Publishable key（或舊 anon JWT），將 cloud-config.example.js 複製為 cloud-config.js 後填入。公開 key 不是管理金鑰；嚴禁使用 service_role 或 sb_secret。Authentication → URL Configuration：Site URL https://tschiyu.github.io/TravelBook/ ，Redirect URLs 同網址；本機測試才加 localhost。Email Provider / Confirm email 啟用，密碼至少 8 字元。

家庭使用者：預設 Supabase SMTP 可能只允許組織團隊 Email；建議設定 Custom SMTP（https://supabase.com/docs/guides/auth/auth-smtp）後由家人註冊驗證。封閉家庭亦可由管理者在 Authentication → Users → Add user → Create new user，親自核對 Email、使用各自不同密碼並 Auto Confirm User，私下交付；不需要加入 Supabase 管理團隊。管理者在 TravelBook 登入一次，建立或開啟已存在的私人旅程，對每個成員指定 Email 及 Editor/Viewer 產生邀請連結（7 天有效、一次性）。不要為了避免重複帳號或寄信限制關閉驗證或分享共用密碼。


## Migration 管理

`supabase/migrations/20261215000100_api_v1.sql` 為第一個受控 baseline（亦可手動執行）。`scripts/migrate.py` 透過 psql 依檔名順序執行，使用 private `travelbook_meta.applied_migrations` 及 SHA-256 checksum，transaction + advisory lock。成功的 SQL 與 ledger 同一 transaction；失敗回滾，不標記成功；已執行同 checksum 跳過；已執行但檔案內容改變停止。腳本核對 URI project ref 與 cloud-config.js，不匹配即拒絕。V0.2–V0.4 的手動 SQL 不在本 ledger，因此不需要對 Supabase CLI 舊歷史做 repair；baseline 使用 IF NOT EXISTS / CREATE OR REPLACE / policy replace。它不覆寫既有旅程資料。若已手動執行 V0.5，再切換自動模式，第一次會安全重套此 baseline 並寫 ledger；若曾自行修改 DB，先審查差異，不要盲目執行。

未來新增 migration：新增 `YYYYMMDDHHMMSS_description.sql`，用外層 begin; / commit;，禁止內層 transaction 或 psql meta commands，保留所有歷史檔案不改內容。資料庫已套用的 schema 不會被自動回滾；破壞性 migration 不應自動部署，先備份並安排人工驗收。


V1.0 沒有新增 SQL。四份正式 SQL 保留在 `supabase/migrations/`，歷史重複 SQL 已移除，禁止在已遷移的正式 DB 重跑 baseline。手動模式切換自動部署前需確認實際 DB 與 ledger。

## 私人附件


- 新的 `media` 陣列是可選欄位；舊資料讀取補空陣列，保留原有 fileLinks。圖片可關聯 cover、shop、event、place、expense；每旅程只有一個封面。
- 雲端照片和收據存入既有私人 `travelbook-private` bucket，透過旅程 UUID + 檔名存取，使用登入憑證下載 Blob，不建立公開網址。檔案上限 10 MB，顯示前檢查 MIME，PDF 在點擊時下載。
- 本機照片壓縮成 JPEG 內嵌資料（單張最多 350000 Base64 字元，合計 1000000 字元）。匯入或將本機資料建立雲端旅程時內嵌圖會隨資料共享，受同一旅程權限保護，並計入 2 MB 旅程 JSON 上限。雲端上傳使用檔案引用，不受此內嵌容量上限影響。
- Admin/Editor 上傳及解除圖片關聯；Viewer 僅可查看。Admin 從旅遊工具刪除原檔；原檔移除後可能造成歷史版本中的附件無法查看。
- 新封面儲存後保留舊原檔，可供歷史還原；移除關聯不刪原檔。若上傳成功但資料儲存失敗，檔案仍在旅遊工具，避免誤刪可恢復的資料。重新關聯需使用既有附件管理（行程/記帳）或重新上傳。請定期檢查無用檔案。回收筒永久刪除仍須先清空私人附件。
- 已有照片及收據原檔不會因 JSON 備份自動下載。新旅程複製不包含任何上傳圖片或原始附件。JSON 匯入其他旅程的雲端引用可能找不到原檔；應下載原檔並在目標旅程重新上傳。


## 同步、歷史與回收筒

- 新增 `sync:1` 協定參數及 capabilities 驗證，阻止舊前端覆蓋新版內容；資料 schema 保持 2。
- 每次 save 仍需 revision。第一次發生 `TB_CONFLICT` 時讀取最新版，前端用 base/local/remote 三方比較；不同紀錄及相容欄位可自動合併，保留財務紀錄原子性。合併後驗證全份資料關聯，再以最新 revision 提交一次。第二次衝突不循環重試。相同欄位、刪除對修改、不可辨識陣列或不相容排序拒絕合併。未知欄位盡量保留。
- 非逐筆 SQL patch、無 WebSocket 即時訂閱、無離線寫入佇列；仍是整份 JSON 的 optimistic concurrency，15 秒輪詢。衝突草稿仍在當前頁記憶體，應先下載，不要整份覆蓋新版。
- 新增 `tb_trip_history`，RLS 開啟、無一般使用者直接讀寫權限。成功 save 前將原內容及原 revision、更新操作者、時間寫入歷史；每旅程最多 20 個被取代的快照，與更新同交易。管理者可讀取歷史及下載 JSON，還原 schema2 歷史以原有伺服器驗證與 revision 寫成新版本，舊 schema1 快照先下載並由前端轉換。沒有 V0.8 之前的操作紀錄，也不是完整不可竄改審計系統。歷史不涵蓋權限/邀請或附件的變更，附件原檔不會還原；可能有過期關聯。
- 新增 `deleted_at`，移入回收筒保留原 trip ID、資料、成員及附件，撤銷未接受邀請。被回收旅程不可 get/save/invite/accept，也不能讀寫私人 Storage，只有 owner 可列出、還原或永久刪除。還原復原既有成員權限，未接受邀請需重發。永久刪除必須比對 revision、輸入 PURGE 確認及確認無附件；如仍有附件，先還原旅程清理檔案，再移入回收筒。永久刪除透過原外鍵 cascade 清除成員、邀請、歷史。回收筒不自動清除。
- 既有旅程、帳務、成員、邀請、附件不批次重寫；保留原有 RLS、金額驗證與 2 MB JSON 限制。歷史最多約 40 MB 原始 JSON/旅程（實際資料庫用量受 TOAST、索引等影響），請留意儲存額度。

## 部署驗收（使用獨立測試旅程）

1. 六份 SQL 自動完成、重跑均 Already applied；V0.8 及以前客戶端不支援 Media 1，V0.9／V0.10／V1.0 使用相同協定。
2. 兩台裝置開啟同一旅程：修改不同景點，均應保留；修改同一欄應拒絕第二筆並保留草稿；同一筆帳務衝突不可合併。
3. 管理者載入歷史，核對帳號與時間、下載及還原。Editor/Viewer 嘗試呼叫歷史 RPC 應拒絕。
4. 使用含私人附件的測試旅程移入回收筒；家人不可開啟、原有附件不可讀取、舊邀請不可接受。還原後確認權限和附件恢復。
5. 再移入回收筒，永久刪除需先清空附件；確認另一同名旅程及本機資料不受影響。
6. 檢查既有機票金額、歷史分帳、行李資料、離線小冊及手機更新。

V1.0 無新增 SQL；正式 Supabase 權限及多人操作仍需實測，不得把模擬測試當作權限實測結果。

## 圖片實機驗收


1. 管理者建立測試旅程，邀請一個 Editor、一個 Viewer；另準備非成員帳號。
2. Admin 更換封面（選圖、縮放、調整位置、儲存），另一台裝置刷新確認畫面。Editor 新增商品與兩張照片，記帳上傳發票及 PDF，Viewer 可看不可改。
3. 以非成員存取附件路徑，應被 RLS 拒絕；移除成員後重新同步，該成員不應取得新附件。確認同名旅程不會串圖。
4. 兩人同時新增不同商品／照片應合併；兩人同時改封面應阻止覆蓋，並保留草稿或報錯。
5. 恢復預設封面、刪除商品、歷史還原，確認資料及原檔行為符合說明。回收筒的附件應暫停存取。
6. 以 iPhone/Android 測試相簿選取、裁切預覽、橫直圖、PDF 下載、重新載入及 PWA 更新。HEIC 不支援，先轉 JPEG。

請在測試旅程驗收正式 Supabase SQL、RLS、手機及 GitHub Actions。本版未完成正式實機驗收。

## V1.0 維護注意事項

未新增 SQL 或修改歷史 Migration。前端新增登入刷新競態保護、舊瀏覽器逾時控制備援及本機多分頁版本檢查；雲端仍使用相同的權限、Revision 與 15 秒輪詢。衝突草稿僅保存在當頁記憶體，應在切換／登出／更新之前下載。PWA 快取以安裝 scope 隔離，只攔截指定靜態檔案及首頁導覽；不快取雲端 API。舊版未分 scope 的快取不主動刪除，以免影響其他安裝。

## V1.5.4 相容性

路線的 `travelMode`、`distance` 為選填行程 JSON 欄位，前端驗證，沒有新增資料表或 Migration。旅客刪除重用現有 Revision 儲存與帳務／成員參照驗證；刪除遇到雲端版本衝突時新版拒絕自動合併。所有編輯者建議更新，舊版相同協定仍可寫入。已付款承接及個人資料清理為前端操作，並非獨立伺服器刪除 API。

## 本次升級注意事項

維持 DB API 1、Schema 2、Sync 1、Media 1；六份正式 Migration 完全不變，V1.5.4 無新增 SQL。V1.2.1 的 `20261215000600_disable_paid_dm.sql` 停用原有付費商品研究 RPC 並撤銷執行權限，不改動旅程、會員、附件、帳務及歷史資料。即使舊 Edge Function 仍在線上，它也無法通過研究額度 RPC。若曾部署，請另外依 DEPLOYMENT.md 刪除專屬 Function、撤銷 API Key。密碼重設、私人照片及商品 DM 均保留；Google 照片改為外部搜尋，不需要 API 金鑰。Supabase 免費方案仍受儲存、流量、Auth 寄信等額度限制。

V1.5.4 個人準備沿用 tasks.owner、tasks.done，每人每項是獨立資料列，不增加資料庫 schema。不同成員的勾選可透過既有三方合併。全員範本採穩定項目 ID，避免同步時重複新增同一標準事項。既有 Admin/Editor 可編輯全部旅程；Viewer 唯讀。未建立新的個人帳號對應權限。
