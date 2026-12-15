# TravelBook 旅伴 | V0.6.0

通用家庭旅行規劃小冊：行程、NAVER／Google Maps、共同記帳、伴手禮、私人文件、離線 HTML、天氣、家庭協作。保留 JEJU 2027 範例與 V0.5 相容資料。

**APP 0.6.0 / DB API 1 / Data Schema 2**。本版有一份新的 SQL migration；已啟用 V0.5 gated deployment 的使用者不用手動操作 Supabase。原有 SQL 的內容及 checksum 不變。真實部署前備份並暫停其他成員編輯。

## 1. 既有 GitHub 使用者更新（Windows）

1. 網站設定與備份 → 匯出各旅程 JSON；私人附件另行下載，保留原 `cloud-config.js`。JSON 不含成員邀請權限或附件。不要將私人備份放進 Git。
2. 解壓本 ZIP 至**另一個資料夾**（不要直接覆蓋 Git repo）。雙擊 `update.bat`。需要 Python 3 (`py -3 --version`) 與 Git (`git --version`)。下載：https://www.python.org/downloads/ 、https://git-scm.com/downloads 。
3. 工具預設 `D:\_GitHub_Owner_WorkSpace\_TravelBook_Github`；可輸入其他既有 Git 目錄。確認 main、remote、工作區乾淨，依提示 Pull、檢查、Commit、Push。只複製發布清單，保留 `.git`、`cloud-config.js`，不使用 force。Git diff 使用 `--no-pager`，不再需要按 q。
4. 查看 https://github.com/tschiyu/TravelBook/actions 的 `TravelBook gated deployment`。build → Apply pending database migrations 應列出 `Already applied: 20261215000100_api_v1.sql`（若早已套用），以及 `Applied: 20261215000200_schema_v2.sql`；再次發布兩者都會跳過。確認 build、deploy 成功。
5. 開啟 https://tschiyu.github.io/TravelBook/ → 設定 → 檢查網站更新，必要時重新載入。所有家人升級 V0.6.0。DB API V1、Data Schema 2。舊客戶端不能再使用新版 RPC，防止覆寫。資料庫 migration 不會改寫舊旅程資料列；第一次成功儲存才提交 schema 2。

**如果 Actions 失敗**：不要手動執行 SQL 或重新建立旅程。先查看 build log。資料庫遷移成功但 Pages 發布失敗時，舊版會暫時不能存取雲端；修正部署後重跑，不要回退舊 API。已存在的 `SUPABASE_DB_URL`、`TB_AUTO_DEPLOY=true`、GitHub Pages Source = GitHub Actions 及公開 cloud config 不需更動。

### 手動 Git 更新（同一個自動部署機制）

```cmd
cd /d D:\_GitHub_Owner_WorkSpace\_TravelBook_Github
git status
git pull --ff-only origin main
```

將新 ZIP 內部檔案覆蓋到工作目錄，包含 `.github`、`.gitattributes`、`.nojekyll`。保留原本 `.git` 與 `cloud-config.js`；確認工作區無私人備份或 secret。審查並 stage 發布檔案後，執行 `git --no-pager diff --cached --stat`、`git commit -m "Release TravelBook V0.6.0"`、`git push origin main`。建議優先使用 `update.bat` 的明確檔案清單。

## 2. 新使用者本機安裝及啟動

安裝 Python 3，解壓 ZIP，Windows 雙擊 `start.bat`；macOS/Linux 執行 `sh start.sh`，或從專案目錄 `python -m http.server 8000 --bind 127.0.0.1`。瀏覽 `http://localhost:8000/`。不需 npm 或外部前端套件。缺少 cloud-config.js 不影響本機模式；要避免該檔 404 可把 example 複製成 cloud-config.js 並保持空值。

本機只保存一個作用中旅程（既有 localStorage key 不變）。建立新本機旅程會要求匯出舊旅程備份並確認取代；若需多旅程同時保留及跨裝置切換，使用雲端。不同瀏覽器的本機資料不會自動同步。

## 3. 新使用者雲端部署

建立 Supabase 專案，參考 `CLOUD_V0.5.md` 的帳號、Email 驗證、Storage、GitHub Secret 和 Pages 設定。完整 V0.6 順序見 `CLOUD_V0.6.md`。自動模式會依序執行兩份 migration，不需先執行 setup.sql。`setup.sql` 保留 V0.5 baseline，手動新安裝需接著執行 schema 2 SQL；不要把舊 baseline 重跑在已升級資料庫。`cloud-config.js` 由 example 複製，只填 Project URL 與 publishable/anon key，不可放 DB password、service_role 或 secret key。使用 GitHub Actions 管理秘密。

## 4. 使用說明

- 首頁：頂部旅程名稱前往共同編輯，快速新增 `＋`；底部導航切換主要功能。手機版精簡間距、SVG 導覽圖示、橫向日期選擇。
- 建立旅程：設定 → 建立新旅程（已登入時建立新的私人雲端旅程），或共同編輯 → 我的雲端旅程 → ＋新旅程。輸入名稱、國家、開始／結束日期、成人／兒童數、幣別、導航、預算。支援 1～90 天、1～100 位旅客；最少一位使用中成員。封面為 HTTPS 連結，點擊開啟，不自動下載外部照片。
- 既有旅程：共同編輯 → 開啟；頂部可回到列表。設定可複製旅程（同日期、成員、景點、行程、未完成待辦；不複製帳務、伴手禮、航班住宿租車訂位、附件、帳號權限或邀請），封存/取消封存（列表標記，仍可編輯），或在共同編輯頁備份、刪除（管理者專屬，先清空附件）。
- 日期：可延長；縮短或移動日期區間之前，先調整/移除不在新範圍內的既有行程。系統拒絕直接丟棄，不自動搬移資料。
- 成員：新增、改名、成人/兒童、家庭群組、停用/啟用；有帳務、投票、購物或待辦關聯的成員不能直接從介面移除。停用保留舊帳務，預設與快速分攤排除停用者；手動選擇仍可用於既有帳務調整。
- 行程：新增、編輯、跨日移動、收藏、NAVER/Google Maps 分享連結、關聯記帳/購物。電腦拖曳，手機使用 ⋮⋮ 把手或上下箭頭；路線圖為座標示意，車程需自行確認。
- 記帳：支援 TWD/KRW/JPY/USD/EUR/GBP/HKD/THB/SGD/AUD/CNY/VND，逐筆手動輸入 TWD 換算匯率，TWD 固定 1；均分、權重、指定台幣金額、部分還款，分帳以 TWD 為基準。保留原始金額及匯率，不使用即時匯率。收據可存連結或集中上傳私人文件。
- 交通住宿：新增多段航班/其他交通、多筆住宿、租車；日期、時間、地址及備註。班次當地時間；跨夜抵達日期需寫入備註。費用另從記帳管理，不會自動建立重複費用。
- 天氣：設定目的地的緯度/經度；旅遊工具 → 更新天氣，透過 Open-Meteo 查詢。尚未進入預報日期時只顯示近期資料。
- 離線：旅遊工具 → 下載獨立 HTML；內容以現有旅程動態產生。列印可另存 PDF。導航仍需網路；雲端離線不可編輯。
- 共同編輯：管理者建立邀請，指定 Email、Editor 或 Viewer；七天有效。需登入及驗證 Email。完整 Auth/SMTP 設定見 `CLOUD_V0.5.md`；帳號與分帳成員獨立。私人附件政策保持 V0.5，最多 10 MB；不建議上傳護照或信用卡。

## 5. 測試

```sh
node tests/core.test.js
node tests/finance.test.js
node tests/planner.test.js
node tests/render.test.js
node tests/cloud.test.js
node tests/tools.test.js
node tests/multitrip.test.js
python -m unittest discover -s tests -p 'test_*.py'
```

測試需 Node.js 及 Python 3。`tests/schema1.json` 是 V0.5 初始匿名範例快照，用於驗證資料升級。選用 `tests/browser_smoke.py`（Playwright，另啟動 port 8765）和 `tests/cloud_live.test.js`（測試 Supabase 三個角色帳號，不得使用個人旅程）進行部署驗收；本次真實瀏覽器 localhost 受管理政策阻擋，未完成實機及 live DB 驗收。詳見 `TEST_REPORT.md`。

## 6. 版本管理與限制

APP 與 DB API 分離；新 migration 不修改過去 migration。自動部署用 SHA-256 ledger，只套用尚未執行的檔案。DB API 維持 1，Schema 2 新協定要求所有裝置更新；未來相容 UI 更新不需新增 SQL。更新工具保留 cloud config。主要限制：雲端整份 JSON + revision 同步（非逐欄合併），資料上限 2 MB；本機單一旅程；封面連結非直接上傳；照片/收據尚未逐筆附件關聯，無帳號到旅客對應、自訂代表色、即時匯率、即時路線。手機真機、GitHub Actions 新版本及 Supabase Migration 仍待驗收。
