# TravelBook｜雲端設定及驗收

適用 V4.4.0。使用者教學見 [README](README.md)，更新見 [DEPLOYMENT](DEPLOYMENT.md)。

## V4.4.0 地址備援與圖釘

Nominatim 為選用、手動觸發的公開地點查詢後端；視操作者 geocoding-config.json 設定，預設關閉。地址資料不與 Supabase 帳密、私人旅程資料或圖片傳送；不應查詢私人地址。公共 API 只可透過符合規範的共用代理或私有相容服務。參考 DEPLOYMENT.md。網址與座標本機解析，自訂圖釘使用既有 lat/lng 與名稱欄位，不需變更 SQL／Sync／Media。雲端離線唯讀限制不變。

## V4.3.0 地點搜尋

先比對已載入的本旅程地點，不跨旅程搜尋。公開查詢仍使用既有 Photon／OSM 和選用 Wikipedia 名稱查找，不傳送登入憑證或完整分享網址。搜尋與排名在裝置執行，沒有 schema、DB API、Sync 或 Media 版本變更；選入收藏沿用既有 sourcePlace 與照片關聯；雲端離線唯讀權限不變。

## V4.2.0 紙本匯出

旅遊書於本機生成 HTML，由使用者的瀏覽器列印或另存 PDF。不將內容傳給新服務，不改寫雲端或新增 SQL。選定的私人圖片沿用原本旅程 Storage 權限讀取，下載後即脫離雲端權限保護。個人分帳、收據、文件及登入資訊不匯出，照片、整趟旅費與自訂電話為選填。匯出中若旅程／帳號／權限切換，停止輸出。圖片讀取失敗會通知未加入張數。

## V4.1.0 照片關聯與停留時間

- 行程以既有 sourcePlace 關聯查詢同一旅程的收藏照片。共用原本的附件與 Storage 權限，不增加圖片副本；移除收藏或收藏照片亦會影響引用它的行程。行程獨立照片不受影響。
- 自動停留時間由已同步的抵達時間、站點順序與下一站交通時間即時計算。保留手動時間與可選的 durationManual 欄位（缺省為自動），不將衍生值另行同步。雲端仍沿用原有資料格式及七份 Migration。
- 請共同編輯者一併升級，先在測試旅程驗證收藏照片與時間計算。

## V4.0.0 照片顯示與權限

- 從 V3.1.0 升級沿用現有資料表、Storage Bucket、權限和旅程格式。首頁縮圖與相簿使用既有照片關聯及私人圖片讀取流程，沒有新增同步欄位或額外的照片上傳。
- 雲端相簿的照片仍由既有旅程成員依權限檢視。照片需連網載入，離線快取只預載網站素材和使用手冊。請用測試旅程確認管理者、編輯者與瀏覽者的操作範圍，再分享邀請。
- 相簿不列出收據、購物商品圖或 PDF。要修改、移除或重選主圖，請到原本的行程或收藏景點。取消照片關聯和刪除雲端檔案是兩種獨立操作。

## 原有共享內容

- 從 V3.0.1 升級不需新的 Migration 或 API Key。沿用 Data Schema 2，成員可選填 `members[].budget`，旅程可選填 `emergencyContacts`。舊資料沒有這兩項時分別視為未設定與空清單。共用進度仍使用 `tasks[].memberDone`。
- 群組與分類由當前旅程的 `family` 和 `group` 文字彙整。家庭群組用於帳務統計。群組及「本人」對應都不會改變雲端權限。預算和自訂電話會與整趟雲端旅程共用，也可出現在完整 JSON 備份與版本快照。
- 管理者和編輯者可協助修改，瀏覽者只能查看。不同成員或不同聯絡人的變動可分別合併。同一筆資料兩邊有不同修改時會要求處理衝突。雲端離線維持原有讀取限制，請事先下載離線小冊。
- 公用緊急號碼快取僅存於這台裝置。查詢會將對應的國家路徑送給 GOV.UK，請求不含旅程名稱、座標、登入憑證或自訂聯絡人。雲端照片按 × 只解除旅程關聯，不刪除私人儲存空間中的檔案。

## 登入與開啟旅程

本機 Demo 的移除與重複清理僅使用目前裝置的瀏覽器儲存空間。此操作不呼叫雲端刪除，也不會登出或改動雲端旅程的版本。

從 V2.1.0 升級無新增資料庫變更。沿用原有七份 Migration 和相同的 Supabase 專案。搜尋功能也不需要新增任何金鑰。

- 正常登入會在相同網站的 localStorage 保存專案限定的 access token、refresh token、期限和最少帳號資訊，沒有密碼。舊版尚未關閉的分頁可接續有效登入。如果瀏覽器禁止持續儲存，登入只在目前分頁或記憶體中有效。
- 重開時在需要存取雲端前刷新到期憑證。對同時發生的刷新請求共用工作。在支援 Web Locks 的瀏覽器，其他分頁會等候並重新讀取新憑證。撤銷登入、密碼重設和明確登出時清除使用中憑證。密碼復原權杖只在記憶體使用。
- 登入憑證可由該網站來源上的指令碼讀取。請以可信任的獨立網站來源部署，避免在共用電腦保持登入，不要把網站儲存空間的內容交給第三人。使用者登出不會刪除本機旅程。
- 上次雲端旅程的識別碼依專案與使用者分開保存。每次開啟經過 get 授權後才顯示資料。未將雲端旅程複製到本機清單。若原旅程已移除或權限撤銷，改選其他旅程。當前登入使用者有明確未完成邀請或重設密碼流程時，先處理該流程。
- 支援登入持續性的範圍為相同裝置、網站及儲存空間。手機主畫面 App 和瀏覽器可能各自需要登入。服務端權限、登入期限及裝置清除資料都會影響接續登入。
- 管理者及編輯者按磁碟圖示時提交當前 revision 與資料，收到新版 revision 後才確認成功。未送出的編輯表單不包含在內。瀏覽者或離線狀態不會寫入。衝突時先下載草稿再同步。
- 正式驗收請以測試帳號各自建立及加入旅程，確認關閉重開、切換帳號、離線後恢復、撤銷角色及跨裝置查看新版本。不要使用真實預約資料進行測試。

## V2.1.0 帳號對應

已使用自動部署的網站沿用原設定。`supabase/migrations/20261216000100_traveler_links.sql` 是 V2.1.0 新增的第七份 SQL。舊版的六份檔案保持原內容，請確認 Actions 已套用第七份。未遷移時，舊旅程的對應為空，管理者看不到可編輯的帳號對應清單。此功能無需額外的 API Key。

- `tb_trips.owner_traveler` 記錄管理者，`tb_members.traveler` 記錄已加入的成員，`tb_invites.traveler` 記錄待接受邀請。欄位皆可空白，值為該趟旅程中的成員 ID。
- `tb_action` 沿用 DB API 1、Schema 2、Sync 1、Media 1，能力查詢增加 `travelers=1`。讀取傳回呼叫者的 `my_traveler`。管理者才能經由 `manage` 取得名單與信箱，或經由 `link_traveler` 變更對應。變更會檢查帳號、先前的對應、有效成員及邀請保留。`TB_TRAVELER_CHANGED` 或 `TB_TRAVELER_BUSY` 表示應先更新名單。
- 指定名額的邀請在接受、到期或撤銷前保留名額。編輯與瀏覽權限沿用原邏輯。移除帳號會一併撤銷相同信箱尚未使用的邀請。刪除或停用旅遊成員會解除該名額的對應。
- 「本人」依目前登入的使用者顯示。對應不附加到姓名，不包含在旅行 JSON 或旅程歷史中。編輯姓名會保留對應。還原內容或匯入 JSON 後，請確認同一成員 ID 仍是原本的旅伴。本機重新匯入資料後需重選「我是誰」。
- 旅行資料版本不會因單獨改動帳號對應而增加。其他裝置重新同步或再開啟旅程後會取得新的標記。

### 建議驗收

1. 管理者對應成人 1，在邀請編輯者時指定成人 2。改用編輯者帳號接受，分別查看首頁、記帳與行前準備，各自應有一個「本人」標記。
2. 邀請瀏覽者，加入後再對應成人 3。確認瀏覽者只能看自己的標記，無法修改對應。檢查已佔用的成員不能再指派。
3. 驗證解除、撤銷邀請、停用成員和切換旅程。舊版已裁圖的封面要重選一次。用另一台裝置檢查新封面，再調整目前封面。
4. 在隔離的 Supabase 測試專案可設定 `tests/cloud_live.test.js` 檔首列出的測試帳號及環境變數，執行 `node tests/cloud_live.test.js`。此測試會寫入和清除測試旅程及附件。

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


目前七份正式 SQL 保留在 `supabase/migrations/`，歷史重複 SQL 已移除，禁止在已遷移的正式 DB 重跑 baseline。手動模式切換自動部署前需確認實際 DB 與 ledger。

## 私人附件

V2.1.0 把構圖參數另存至封面的 `frame`。第一次建立旅程選圖時採內嵌 JPEG。在已建立的雲端旅程更換封面時，會把未裁切的壓縮圖片放入私人儲存空間。重新構圖沿用同一張圖。選擇裁切無法限制旅伴查看完整封面。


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

1. 七份 SQL 自動完成、重跑均 Already applied；V0.8 及以前客戶端不支援 Media 1，V0.9／V0.10／V1.0 使用相同協定。
2. 兩台裝置開啟同一旅程：修改不同景點，均應保留；修改同一欄應拒絕第二筆並保留草稿；同一筆帳務衝突不可合併。
3. 管理者載入歷史，核對帳號與時間、下載及還原。Editor/Viewer 嘗試呼叫歷史 RPC 應拒絕。
4. 使用含私人附件的測試旅程移入回收筒；家人不可開啟、原有附件不可讀取、舊邀請不可接受。還原後確認權限和附件恢復。
5. 再移入回收筒，永久刪除需先清空附件；確認另一同名旅程及本機資料不受影響。
6. 檢查既有機票金額、歷史分帳、行李資料、離線小冊及手機更新。

V1.0 無新增 SQL；正式 Supabase 權限及多人操作仍需實測，不得把模擬測試當作權限實測結果。

## 圖片實機驗收


1. 管理者建立測試旅程，邀請一個 Editor、一個 Viewer；另準備非成員帳號。
2. Admin 更換封面（完整顯示、填滿裁切、拖曳、儲存、重新調整），另一台裝置刷新確認畫面。Editor 新增商品與兩張照片，記帳上傳發票及 PDF，Viewer 可看不可改。
3. 以非成員存取附件路徑，應被 RLS 拒絕；移除成員後重新同步，該成員不應取得新附件。確認同名旅程不會串圖。
4. 兩人同時新增不同商品／照片應合併；兩人同時改封面應阻止覆蓋，並保留草稿或報錯。
5. 恢復預設封面、刪除商品、歷史還原，確認資料及原檔行為符合說明。回收筒的附件應暫停存取。
6. 以 iPhone/Android 測試相簿選取、裁切預覽、橫直圖、PDF 下載、重新載入及 PWA 更新。HEIC 不支援，先轉 JPEG。

請在測試旅程驗收正式 Supabase SQL、RLS、手機及 GitHub Actions。本版未完成正式實機驗收。

## V1.0 維護注意事項

未新增 SQL 或修改歷史 Migration。前端新增登入刷新競態保護、舊瀏覽器逾時控制備援及本機多分頁版本檢查；雲端仍使用相同的權限、Revision 與 15 秒輪詢。衝突草稿僅保存在當頁記憶體，應在切換／登出／更新之前下載。PWA 快取以安裝 scope 隔離，只攔截指定靜態檔案及首頁導覽；不快取雲端 API。舊版未分 scope 的快取不主動刪除，以免影響其他安裝。

## V1.5.2 相容性

路線的 `travelMode`、`distance` 為選填行程 JSON 欄位，前端驗證，沒有新增資料表或 Migration。旅客刪除重用現有 Revision 儲存與帳務／成員參照驗證；刪除遇到雲端版本衝突時新版拒絕自動合併。所有編輯者建議更新，舊版相同協定仍可寫入。已付款承接及個人資料清理為前端操作，並非獨立伺服器刪除 API。

## V1.5.2 舊版維護紀錄

維持 DB API 1、Schema 2、Sync 1、Media 1；六份正式 Migration 完全不變，V1.5.2 無新增 SQL。V1.2.1 的 `20261215000600_disable_paid_dm.sql` 停用原有付費商品研究 RPC 並撤銷執行權限，不改動旅程、會員、附件、帳務及歷史資料。即使舊 Edge Function 仍在線上，它也無法通過研究額度 RPC。若曾部署，請另外依 DEPLOYMENT.md 刪除專屬 Function、撤銷 API Key。密碼重設、私人照片及商品 DM 均保留；Google 照片改為外部搜尋，不需要 API 金鑰。Supabase 免費方案仍受儲存、流量、Auth 寄信等額度限制。
