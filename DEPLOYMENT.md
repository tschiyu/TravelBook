# TravelBook｜部署與維護

給自行架設及更新網站的管理者；一般旅遊使用者請看 [README](README.md)。

## 既有 V0.5–V0.10 自動部署環境

1. 暫停家庭成員修改旅程，匯出各重要旅程 JSON，私人附件另行下載。保留既有 `cloud-config.js`，不要上傳備份至 GitHub。
2. 安裝 Git 與 Python 3（Windows 可使用 `py -3 --version`、`git --version` 確認）。從版本 ZIP 解壓到**新資料夾**，不要覆蓋 Git 工作目錄。
3. 雙擊 `update.bat`，預設 `D:\_GitHub_Owner_WorkSpace\_TravelBook_Github`，依提示確認 Pull、差異、Commit、Push。工具只複製發布清單，並列出已知淘汰檔案，詢問是否使用 git rm 清理；請輸入 y 以清除舊文件及重複 SQL。保留 cloud-config.js、.git、四份正式 Migration 與自訂檔案；不強制推送、不執行 git clean。
4. 開啟 https://github.com/tschiyu/TravelBook/actions ，確認 `TravelBook gated deployment` 的 build 及 deploy 都成功，並展開 build → Apply pending database migrations。
5. 從已完成 V0.9／V0.10 的環境升級預期顯示（本版無新增 SQL）：

```
Already applied: 20261215000100_api_v1.sql
Already applied: 20261215000200_schema_v2.sql
Already applied: 20261215000300_sync_v1.sql
Already applied: 20261215000400_media_v1.sql
```

若已部署 V0.9，四份均應為 `Already applied`。從 V0.5 直接升級則後續三份會依序套用。請勿手動重跑歷史 SQL 或改動已套用的 checksum。

6. 開啟 https://tschiyu.github.io/TravelBook/ ，設定與備份 → 檢查網站更新，確認 APP V1.1.2、DB API V1、Data Schema 2、Sync 1、Media 1。建議所有成員更新；V0.9、V0.10 與本版使用相同協定。
7. 依 [CLOUD.md](CLOUD.md) 進行測試旅程驗收。

## 本機安裝及使用

- 安裝 [Python 3](https://www.python.org/downloads/)；更新工具需要 [Git](https://git-scm.com/downloads)。
- Windows 解壓 ZIP 後雙擊 `start.bat`；macOS/Linux 執行 `sh start.sh`。或在專案根目錄執行 `python -m http.server 8000 --bind 127.0.0.1`。
- 開啟 http://localhost:8000/ 。不用 npm 或其他前端套件。本機沒有雲端設定仍可使用；啟動工具會在缺少 `cloud-config.js` 時從 example 建立空設定。

## 首次雲端架設

1. 建立 GitHub Repository，包含完整專案（含隱藏目錄 `.github`）。
2. 建立 Supabase Project，從 `cloud-config.example.js` 複製 `cloud-config.js`，填入 Project URL 與 publishable／anon key；**不可放入 DB 密碼、secret key、service_role**。
3. 依 [CLOUD.md](CLOUD.md) 設定 Auth、已驗證 Email、必要的自訂 SMTP、GitHub Actions Secret `SUPABASE_DB_URL`（Session pooler，5432，TLS）、Variable `TB_AUTO_DEPLOY=true`、Pages Source = GitHub Actions。使用自己的網址取代教學範例。
4. 推送 main。自動模式會依序執行 `supabase/migrations/` 四份 SQL，不需要手動執行 SQL。舊版重複 setup.sql 已移除。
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

## V1.1.2 驗收

- `python tests/release_browser.py` 可執行內嵌 Chromium UI 測試（需 Playwright、Pillow 與 Chromium，可用 CHROMIUM 指定執行檔）。這不是正式網站、PWA 或資料庫測試。
- 正式部署後，用獨立測試旅程確認 iPhone/Android 安裝、離線小冊、兩台裝置共同修改、圖片及收據權限。
- 若同時開啟多個本機分頁，測試第一頁先儲存，再於舊頁儲存，應拒絕覆寫；保留輸入、關閉編輯視窗、重新開啟後再修改。
- GitHub Actions 會自動執行新增 release 測試；正式 GitHub Actions 成功才代表發布成功。

### V1.1.2 新增驗收

- 在測試旅程填兩個座標、手動距離與交通時間，核對 RoadMap 和小冊。未定位不得顯示假估算。
- 測試刪除無帳務旅客、待確認均分重算、已付款費用承接；確認支出總額不變。不要在正式旅程測試刪除。
- 下載離線 HTML，核對每天、空白日、交通住宿與列印版。
- 本版無新增 SQL；使用原自動部署。請所有編輯者更新，舊版仍可使用相同 API，無法在伺服器強制阻止舊版客戶端。

## 本次升級注意事項

維持 DB API 1、Schema 2、Sync 1、Media 1；四份既有 Migration 不變。若從 V1.0.1 升級，不必執行新 SQL。道路結果為可選 JSON 欄位，舊前端可能忽略或整份匯入時覆蓋，建議全員更新。定位服務 URL 僅保存在裝置，不能包含金鑰，查詢不傳送帳務或成員資料。

## 選用 Google 景點照片

預設關閉，不需新增 Supabase SQL。若要全團共用已受限的瀏覽器金鑰，可在現有 cloud-config.js 加入 `window.TRAVELBOOK_GOOGLE_PHOTOS = {key: 'YOUR_RESTRICTED_BROWSER_KEY'};`（保留原 Supabase 設定），或個別裝置於設定頁輸入。每個瀏覽器仍需同意啟用。Google Cloud 啟用 Maps JavaScript API、Places API (New) 及計費；將金鑰限制為網站來源 `https://tschiyu.github.io/*`（或自己的實際部署來源）與必要 API，設定配額／預算提醒。瀏覽器金鑰會對客戶端可見，禁止使用服務帳戶、伺服器金鑰或資料庫密碼。Google 的照片、圖片網址與作者資訊不得存入雲端／備份／離線小冊；只在當次畫面顯示作者歸屬與 Google Maps 標記。第三方 SDK 會在使用者同意後執行。請於正式網域測試金鑰限制及 Google 計費。
官方文件：https://developers.google.com/maps/documentation/javascript/place-photos ； https://developers.google.com/maps/documentation/javascript/policies
