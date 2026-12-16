# TravelBook｜部署與維護

給自行架設及更新網站的管理者；一般旅遊使用者請看 [README](README.md)。

## 本版更新

可由 V1.7.0 或 V1.8.0 直接更新至 V2.0.0。本版擴充所有旅程的插畫地圖，無新增 SQL、製圖金鑰或後端服務。既有協作網站繼續使用自己的雲端公開設定、資料庫連線及部署檢查。本機試用可使用空白設定。

## 既有自動部署環境

1. 暫停家庭成員修改旅程，匯出各重要旅程 JSON，私人附件另行下載。保留既有 `cloud-config.js`，不要上傳備份至 GitHub。
2. 安裝 Git 與 Python 3（Windows 可使用 `py -3 --version`、`git --version` 確認）。從版本 ZIP 解壓到**新資料夾**，不要覆蓋 Git 工作目錄。
3. 雙擊 `update.bat`，輸入 GitHub 本機工作目錄（預設 `D:\_GitHub_Owner_WorkSpace\_TravelBook_Github`），核對 origin 與流程後輸入一次 `Y`。自動同步、驗證、複製、清理已知淘汰檔、Commit、Push 與最終核對。任何檢查失敗立即停止；保留 cloud-config.js、.git、正式 Migration 與自訂檔案。不強推、不 reset、不 git clean。
4. 開啟 https://github.com/tschiyu/TravelBook/actions ，確認 `TravelBook gated deployment` 的 build 及 deploy 都成功，並展開 build → Apply pending database migrations。
5. 從已套用 6 份 Migration 的 V1.7.0 或 V1.8.0 升級時，確認下列項目均已套用。

```
Already applied: 20261215000100_api_v1.sql
Already applied: 20261215000200_schema_v2.sql
Already applied: 20261215000300_sync_v1.sql
Already applied: 20261215000400_media_v1.sql
Already applied: 20261215000500_dm_quota.sql
Already applied: 20261215000600_disable_paid_dm.sql
```

若已部署 V1.2.0，前五份均應為 `Already applied`；第六份第一次會執行，之後跳過。若自 V1.1.4 升級，第五、六份依序執行。從 V0.5 直接升級則後續 Migration 會依序套用。請勿手動重跑歷史 SQL 或改動已套用的 checksum。

6. 開啟 https://tschiyu.github.io/TravelBook/ ，設定與備份 → 安裝與更新 → 檢查網站更新，確認 APP V2.0.0、DB API V1、Data Schema 2、Sync 1、Media 1。建議所有成員更新；V0.9、V0.10 與本版使用相同協定。
7. 依 [CLOUD.md](CLOUD.md) 進行測試旅程驗收。

## 本機安裝及使用

- 安裝 [Python 3](https://www.python.org/downloads/)；更新工具需要 [Git](https://git-scm.com/downloads)。
- Windows 解壓 ZIP 後雙擊 `start.bat`；macOS/Linux 執行 `sh start.sh`。或在專案根目錄執行 `python -m http.server 8000 --bind 127.0.0.1`。
- 開啟 http://localhost:8000/ 。不用 npm 或其他前端套件。本機沒有雲端設定仍可使用；啟動工具會在缺少 `cloud-config.js` 時從 example 建立空設定。

## 首次雲端架設

1. 建立 GitHub Repository，包含完整專案（含隱藏目錄 `.github`）。
2. 建立 Supabase Project，從 `cloud-config.example.js` 複製 `cloud-config.js`，填入 Project URL 與 publishable／anon key；**不可放入 DB 密碼、secret key、service_role**。
3. 依 [CLOUD.md](CLOUD.md) 設定 Auth、已驗證 Email、必要的自訂 SMTP、GitHub Actions Secret `SUPABASE_DB_URL`（Session pooler，5432，TLS）、Variable `TB_AUTO_DEPLOY=true`、Pages Source = GitHub Actions。使用自己的網址取代教學範例。
4. 推送 main。自動模式會依序執行 `supabase/migrations/` 六份 SQL，不需要手動執行 SQL。舊版重複 setup.sql 已移除。
5. 確認 build、deploy，建立測試帳號及旅程並驗收。Supabase 預設寄信服務有限制；可由管理者在 Auth Users 中建立並核對 Email 的帳號，或自行設定 SMTP。

## 排查

- 更新工具要求乾淨工作目錄；先備份並處理既有修改。`git --no-pager` 避免 `(END)` 停頓。
- Actions 失敗時先看 log。若 Migration 未成功，禁止新版 Pages 發布；若 Migration 已成功但 Pages 失敗，修正部署並重跑，勿回退舊協定或重跑 baseline。
- 版本不相容：先檢查 Migration log，再更新所有裝置。`TB_CLIENT_UPDATE` 表示雲端協定不一致。
- 權限拒絕：檢查已登入的 Email 與旅程角色；不要改寫 RLS 或公開 Storage。
- 如果之前是手動 SQL 模式，請依 CLOUD 文件確認真實 DB 狀態及正確 migration ledger，再切換自動模式，不可直接重跑舊 baseline。

## 測試指令

```sh
for t in core finance planner render cloud tools multitrip assistant sync media currency release; do node "tests/$t.test.js" || exit 1; done
python -m unittest discover -s tests -p 'test_*.py'
```

測試使用 Node.js、Python。真實 DB 測試 `tests/cloud_live.test.js` 僅在隔離測試專案執行。詳見 [TEST_REPORT.md](TEST_REPORT.md)。

## App Icon

新版 iOS/Android 安裝圖示可能仍受系統快取影響。先確認網頁更新，再視需要移除舊主畫面捷徑並重新加入；不要清除網站資料或卸載前未備份的本機資料。

## V2.0.0 驗收

- `python tests/release_browser.py` 可執行內嵌 Chromium UI 測試（需 Playwright、Pillow 與 Chromium，可用 CHROMIUM 指定執行檔）。這不是正式網站、PWA 或資料庫測試。
- 正式部署後，用獨立測試旅程確認 iPhone/Android 安裝、離線小冊、兩台裝置共同修改、圖片及收據權限。
- 若同時開啟多個本機分頁，測試第一頁先儲存，再於舊頁儲存，應拒絕覆寫；保留輸入、關閉編輯視窗、重新開啟後再修改。
- GitHub Actions 會自動執行新增 release 測試；正式 GitHub Actions 成功才代表發布成功。

### V2.0.0 簡化表單驗收

- 新增行程僅填名稱，確認預設日期及分類狀態正確。
- 編輯既有行程時不展開進階欄位，確認地址、座標、交通及 DM 資料保留。
- 隱藏進階欄位出現原生格式驗證錯誤時，應自動展開對應區塊。
- 檢查 320／390／1280 px 下的儲存按鈕、分帳摘要及設定頁收合操作。

### 既有功能驗收

- 在測試旅程搜尋並選取兩個地點、手動距離與交通時間，核對 站間交通和小冊。未定位不得顯示假估算。
- 測試刪除無帳務旅客、待確認均分重算、已付款費用承接；確認支出總額不變。不要在正式旅程測試刪除。
- 下載離線 HTML，核對每天、空白日、交通住宿與列印版。
- V2.0.0 無新增 SQL；保留 V1.2.1 停用舊付費入口的 SQL，使用原自動部署。請所有編輯者更新，舊版仍可使用相同 API，無法在伺服器強制阻止舊版客戶端。

## 本次升級注意事項

維持 DB API 1、Schema 2、Sync 1、Media 1。六份正式 Migration 原樣保留；V1.2.1 的 `20261215000600_disable_paid_dm.sql` 使舊研究 RPC 一律拒絕並撤銷執行權限，避免舊 Edge Function 觸發付費 API。沒有刪除任何旅程或附件。由既有 Actions 自動套用，不需手動 SQL。

## 移除舊付費服務（僅先前設定過才需要）

- 先在 Google Cloud 停用／刪除 TravelBook 專用 Google API Key，並在 GitHub Actions Secrets 移除 `TB_GOOGLE_BROWSER_KEY`。不要移除 `SUPABASE_DB_URL`。若 Google 金鑰亦用於其他應用，先確認用途後再撤銷。舊 PWA 仍可能有快取，因此不能只依賴新版移除按鈕。
- 如已部署 `travelbook-dm`，從 Supabase Edge Functions 刪除該 Function，移除專屬 `OPENAI_API_KEY` secret，並在 OpenAI API 專案撤銷 TravelBook 專用金鑰。若金鑰共用，先確認其他用途。新版 Migration 會額外停用舊版研究 RPC。已開始的請求及先前用量不會因新版退回。
- 新版 update.bat 列出已淘汰檔案時請選 y，移除舊 public-config.js、部署生成器、Edge Function 原始碼及舊測試。GitHub 的歷史 commit 不重寫。
- 新版不必建立任何 Google／OpenAI 金鑰。舊照片與購物清單資料保留，外部搜尋及私人上傳仍可使用。

## 一次性設定：忘記密碼／更改密碼

Supabase Dashboard → Authentication → URL Configuration：Site URL 設為 `https://tschiyu.github.io/TravelBook/`。在 Redirect URLs 加入 `https://tschiyu.github.io/TravelBook/?tb_recovery=1` 與 `https://tschiyu.github.io/TravelBook/index.html?tb_recovery=1`，並保留原本登入／註冊驗證 URL。不要加入任意不受控制的網域。預設 Reset Password 信件範本請保留 `{{ .ConfirmationURL }}`；若已自訂 PKCE/token_hash 範本，需改成此靜態網站支援的 implicit recovery link 或另外整合，不能直接混用。建議設定 Custom SMTP，以便一般家庭 Email 收信；檢查 Auth 寄信速率限制。連結開啟後憑證只留在當次頁面記憶體，不存旅程、URL 會清除。重新整理若失去重設狀態須重新寄信。密碼變更會嘗試全域登出；既有短期 Access Token 可能直到到期才失效。

## 免費方案使用原則

使用既有 GitHub Pages 與 Supabase Free 方案，在各服務額度內使用；定期檢查儲存與流量，勿自行升級付費方案。OpenFreeMap／Photon／OSRM 公共地圖服務與 Open-Meteo 非商業服務有使用條款及可用性限制，不能當成有 SLA 的商業服務。不需自訂定位端點或輸入經緯度；Photon 公共服務僅限合理查詢量。Supabase 預設寄信有限制，若需自訂 SMTP，可選用符合需求的免費額度服務；本版不要求購買 SMTP。

## V2.0.0 跨電腦安全更新工具

`update.bat` 呼叫 `scripts/update.py`；預設直接同步＋進版，只要求一次 Y。僅同步使用 `update.bat --sync-only`（可加工作目錄參數），不複製 ZIP、不 commit、不 push。兩者先確認根目錄、origin fetch/push URL、main、乾淨工作樹、無進行中 Git 操作及無隱藏 index flags。

進版順序：fetch origin/main → ls-remote 核對遠端真實 SHA → 僅允許 fast-forward → HEAD 與遠端 SHA 完全相等且工作樹乾淨 → 確認 ZIP 版本嚴格高於遠端 core.js 版本 → 檢查所有發布檔及歷史 SQL → 再查遠端 SHA → 複製 → 確認差異 → Commit 前、Push 前再次查遠端 SHA → 普通非強制 Push → fetch/ls-remote 再核對。

| 情況 | 處理方式 |
|---|---|
| 本機落後 | 自動 fast-forward，檢查一致後才可繼續 |
| 本機超前或分歧 | 停止，保留 commit；由管理者檢視差異 |
| 本機未提交或未追蹤資料 | 停止，先備份、處理修改 |
| ZIP 等於或早於遠端版本 | 停止進版；僅同步可繼續 |
| 遠端在覆蓋／Commit／Push 前改變 | 停止並保留本機進度，先檢查差異 |
| Push 競態被 Git 拒絕 | 保留本機 commit，不強推、不自動 rebase |
| GitHub 連線或驗證失敗 | 停止，不離線進版 |

排查可先使用 `git status --short`、`git fetch origin`、`git log --oneline --left-right HEAD...origin/main` 與 `git diff HEAD`。不要為通過檢查而直接 reset --hard、git clean 或 force push。若先前進版已複製、暫存或提交而停止，工具不會自動清除；先備份並人工整合，確認是否應以更新 ZIP 重新進版。允許保留原有 ignored 私人檔；若與發布檔衝突則停止。不同電腦應各自使用獨立 clone；不要同時操作同一個實體工作目錄。正常非強制 push 可防一般遠端向前更新的競態，不能取代禁止遠端強制推送的分支保護。更新工具檢查的是 GitHub origin/main 的受 Git 管理內容，不保證未追蹤的忽略檔與其他電腦相同。GitHub Pages 部署仍需另看 Actions。

請只使用此版或更新版的更新工具，舊 ZIP 內舊工具沒有版本防退保護。既有已提交設定會跟隨 GitHub 同步，但 ZIP 不覆蓋 cloud-config.js。

## Windows CP950 編碼問題（V1.1.4 起修正）

若 V1.1.3 在同步 PASS 後出現 `UnicodeDecodeError: 'cp950'` 及 `TypeError: ... NoneType`，代表 Git 讀取 UTF-8 `core.js` 時被 Windows 預設編碼誤解碼；該錯誤發生在複製發布檔案前。直接下載 V2.0.0 完整 ZIP，解壓到獨立目錄後執行 `update.bat`，確認一次 Y。新版 BAT 啟用 Python UTF-8 模式，核心程式以 bytes 接收 Git stdout 並嚴格以 UTF-8 解碼；只有錯誤診斷文字容許替代字元。所有安全檢查仍保留。不需修改 Windows 地區設定，也不需操作 Supabase。

若僅需暫時執行原 V1.1.3 更新工具，可從原 ZIP 解壓目錄執行 `py -3 -X utf8 scripts\update.py`，但仍建議使用 V2.0.0 修正版。相同或較舊 ZIP 仍會被拒絕；若 Git 工作樹已有其他修改，應先檢查並備份，而不是強制 reset。


## 本版新增驗收

- 我的旅程與範本：點頂部旅程名稱 → 我的旅程；選擇目前旅程、規劃中／已封存／全部雲端旅程，或按更新列表。可從家庭、日本、韓國、國內旅行範本開始，日期、人數、幣別、導航均可再修改；範本會帶入基本待辦，不預設訂位或支出。快速複製只複製目前旅程的規劃資料（日期、成員、行程、收藏及待辦），不複製帳務、附件或邀請；本機仍只保留一份，建立／複製前會備份並確認。
- 互動地圖與景點資料：每日行程切換地圖，或進入地圖規劃。MapLibre + OpenFreeMap 顯示實際向量底圖；可拖曳、縮放、看編號圖釘及已取得的道路線。右下＋開啟地點搜尋，Photon 自動帶入地址、分類及座標。選地點後加入，不須手填座標。
- 景點詳情與購物 DM：每日行程或景點收藏 → 景點詳情，集中查看地址、備註、營業時間、門票、交通、照片與購物 DM。伴手禮卡片優先顯示商品照片、價格、數量及購買狀態，保留對象與購買人篩選；按商品照片可上傳／放大查看，收據可快速上傳，其餘功能收合。私人圖片同次頁面渲染重用相同附件下載，不建立公共網址；照片與商品仍採免費外部搜尋或自行上傳。
- 旅途中模式：首頁 → 旅途中模式（或更多 → 旅途中）。若裝置日期落在旅程中，預設今天；否則預覽第一天，也可手動切換日期。大按鈕顯示下一站、導航、購物 DM、快速記帳、完成此站，以及交通住宿和離線小冊。勾選是本次工作階段暫存，不改變共享行程，重新載入會重置。快速記帳會帶入日期、幣別及可選景點，仍需確認金額和分帳；雲端離線維持唯讀，應先下載離線小冊。

公開服務不保證可用或永久免費；本版未新增需計費 API、金鑰或訂閱。Photon 文件 https://github.com/komoot/photon/blob/master/docs/api-v1.md；OpenFreeMap https://openfreemap.org/quick_start/；MapLibre https://maplibre.org/maplibre-gl-js/docs/ 。正式外部服務仍須部署後測試。

### V2.0.0 快速規劃驗收

- 確認每日行程右下＋選單三種入口可用；收藏及 Photon 候選可加入，地圖可移動中心。搜尋僅對公開景點使用，不會背景大量查詢。
- 用測試旅程刪除有關聯的行程，確認消費總額不變、下一段舊交通數據清除。
- 預設開啟，進入每日行程或地圖規劃自動查詢道路模型數據，最多 8 段，逐次間隔至少 1.25 秒，已有道路結果／手填完整者跳過。請避免大批或高頻使用公共服務；外部服務中斷則維持待補。實際 API / iOS / Android 待部署驗收。
- 不需新增 SQL、API Key、Secrets；保留六份歷史 Migration 及原有安全更新工具。

## V2.0.0 地圖引擎與搜尋

- GitHub Actions 在準備網站時執行 `npm pack maplibre-gl@5.24.2 --ignore-scripts`，複製 JS、CSS、授權檔至 `_site/vendor/`，不把第三方套件或金鑰寫入 Repository。不需要修改 GitHub Secrets。此步驟如無法取得 npm 套件會停止部署，不會發布不完整網站。
- 正式站使用同來源 vendor 資源，localhost / file 本機測試載入固定版本 jsDelivr CDN；地圖仍需網路與支援 WebGL 的瀏覽器。地圖引擎和圖資不放入離線 PWA 快取。
- 圖資：`https://tiles.openfreemap.org/styles/liberty`，保留 OpenFreeMap / OpenMapTiles / OpenStreetMap 歸屬。
- 地點：`https://photon.komoot.io/api/`，最多 10 筆候選、850ms 輸入防抖、每工作階段請求序列化且起始間隔至少 1.25 秒、5 分鐘記憶體快取（最多 32 筆查詢）。不做批次爬取或背景定位。公共示範服務可限流，無可用性保證；只傳送使用者選擇輸入的公開地點及搜尋中心。
- 本次不需 SQL、API key 或付費設定，六份正式 Migration 完全不變。
- 驗收：先更新網站，開獨立測試旅程，搜尋餐廳／景點，核對地址與圖釘、兩站交通查詢，再測試手機。MapLibre CDN/npm 及真實 Photon/OpenFreeMap/OSRM 在交付環境無網路，未完成實際連線驗收。

## V2.0.0 專項驗收
- iPhone Safari 實機：旅途中日期列逐日切換，最後一天可見、不重疊，窄螢幕可橫向滑動；核對行程及各表單儲存。
- 搜尋史努比、Snoopy Garden、스누피가든，核對候選地址和地圖；未知中文名查無結果可自動嘗試 Wikipedia 跨語言標題備援，短名稱可按搜尋。公共服務不保證覆蓋或可用性，不需 API Key。
- 建立全員基本清單、切換兩位成員、分別勾選、重複建立確認不重複、雙裝置同步及 Viewer 不可修改。原資料與 schema 保留。
- 無新 SQL／Secrets。原六份 migration checksum 必須一致。

## V2.0.0 新增驗收

- 設定日間、夜間、隨系統，確認系統變更後切換；每台裝置獨立。
- 建立空白旅程時選圖片、縮放、裁切、取消及儲存，確認封面。
- 搜尋韓國並選濟州市，再更新天氣；正式查詢需網路，不代表遠期旅行天氣。
- 每日地圖確認實線／虛線圖例，未定位站點不跨越連線；調整順序後舊道路資料失效。
- 流程模式顯示全部未取消站點，不需要定位；缺少交通數據顯示待補。
- 點右上角問號，確認 `assets/TravelBook_User_Guide.pdf` 開啟。PDF 已納入靜態部署與版本快取。
- 無新增 Migration 或付費 API。實際 iPhone、Supabase 及外部地圖與天氣服務需部署後驗收。

### V2.0.0 專項驗收
- 自動道路預設開啟（可停用）後，兩個已定位且相鄰的公開景點自動查詢。每批 8 段、每次至少 1.25 秒、單次工作階段每日自動最多 24 段。失敗 5 分鐘冷卻，可手動重試或停用；需確認 OSRM 實際覆蓋及結果，不提供即時交通。
- 封面顯示選定城市目前天氣及資料時間，不是未來旅遊天氣。測試成功及 API 失敗；驗證 15 分鐘快取。
- 一次 Y 更新流程包含已知淘汰檔刪除、提交及推送；任何錯誤保留本機進度。Windows Git 認證若尚未設定，Git 本身仍可能要求登入。

## V2.0.0 Demo 與行前準備驗收
- 全新瀏覽器載入 31 筆行程；既有本機及雲端資料保持原樣。備份後才可手動載入最新 Demo。
- 確認 ↑ ↓ 順序按鈕、機票比例切換指定金額並儲存、全家勾選及個人部分完成狀態。
- 全體共同編輯者更新至 V2.0.0；本版無新增 SQL 或 Secrets。

## V2.0.0 匯率、道路與手冊

- 伴手禮與記帳共用 Frankfurter v2：估價／購買日期、幣別、每日參考匯率、台幣小計；查無匯率可留空，手動更新才會改變既有儲存值。建立記帳可帶入商品小計及已儲存匯率，仍需確認實際交易資料。
- 道路預設開啟，已明確停用的裝置設定保留。只在開啟當日行程或地圖規劃且具編輯權限時查詢。公開服務會收到相鄰座標，請勿用於私人住址，可事先停用；維持節流、冷卻及查詢額度。
- Demo 31 筆都有位置，航班依當地時間及台韓時差設定 120／135 分鐘；無法使用道路服務計算飛行路程。舊本機或雲端資料不會自動覆蓋。
- 每次發布均須同步更新 `assets/TravelBook_User_Guide.pdf`，使用當版畫面、可點擊目錄及章節書籤。部署前檢查 PDF 版號與 APP 版號一致。

## V2.0.0 世界插畫旅行圖驗收

- 更新工具清單與 Pages 流程包含 `atlas.js`、`poster.js`、`assets/coast.js`、6 張 WebP、Caveat 字型與授權文件。Service Worker 會快取本機製圖素材及本版手冊。只需沿用原有部署流程。來源見 [MAP_SOURCES.md](MAP_SOURCES.md)。
- 在「行程 → 地圖 → 產生旅行圖」檢查單日與總覽，確認台中至濟州的航班有獨立標示。另用一筆非濟州的測試旅程，檢查封面名稱、站序、方向及顏色。跨區域會視位置顯示海岸。
- 測試切換畫風、換插畫、恢復自動、縮放與 PNG 下載。每頁上限分別為單日 8 站及總覽 6 天。景點缺少定位時仍須保留站名且不跨站接線。若每站皆未定位，應出現手帳。
- 首次完整連網載入後關閉頁面再開啟，切成離線檢查旅行圖。連網測試「疊加街道」時檢查街道位置、來源標示及匯出圖片，阻擋圖磚後應回到本機繪圖。此項預設關閉。每日地圖原有的自動補道路選項與本功能分開。
- 不要將私人旅行圖或備份放進公開儲存庫。

### 更新手冊與驗證

1. 另建專案外的素材目錄。安裝 Playwright 與 Chromium，執行 `python3 tests/v170_browser.py ../shots` 擷取操作畫面，以及 `python3 tests/poster_browser.py ../shots` 驗證三種螢幕寬度及匯出。前者預期 Chromium 在 /usr/bin/chromium，後者可設定 TB_CHROMIUM。
2. 在獨立的文件建置環境安裝 Node.js 與 @napi-rs/canvas。安裝 Noto Sans CJK TC 與 Noto Serif CJK TC，或以 TB_SANS_REGULAR、TB_SANS_BOLD、TB_SERIF_REGULAR、TB_SERIF_BOLD 指向對應字型。執行 `node scripts/print-samples.cjs ../samples`。依序將列名為 taiwan、japan、winter、alps、arrival 的 PNG 複製至 ../shots，檔名前加 print_。可改用同名的高品質 JPEG。素材使用測試行程，無需帳號。
3. 核對 `scripts/generate-guide.py` 章節文字，安裝 ReportLab、Pillow 並將 TB_GUIDE_FONT 指向可嵌入的繁體中文 TrueType 字型。執行 `python3 scripts/generate-guide.py ../shots` 與 `python3 scripts/check-guide.py`。發布前檢閱內容、每個目錄目的頁與返回連結。
4. 執行 `node tests/atlas.test.js`、`node tests/poster.test.js` 及工作流程中的其餘回歸測試。若更動海岸，另參閱 MAP_SOURCES.md。

上述建置工具僅供維護者產生文件與測試使用，瀏覽器繪圖不需要安裝這些工具。
