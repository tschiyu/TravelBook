# TravelBook 旅伴｜V0.4.0

手機優先的家庭旅遊小冊。第一個旅程：JEJU 2027，2027/04/28–05/02，7 大 1 小，自駕五天四夜。本機模式不需 npm、API Key 或後端；雲端模式需一次性設定 Supabase。

> **V0.4 智慧行程及旅程管理**：保留 V0.1 的本機資料及 JSON 格式，登入後可建立雲端副本、邀請家人及分配角色。請先完成 `CLOUD_V0.4.md` 中的 Supabase 設定、版本遷移與實際權限驗收；未設定時僅能使用本機模式。不得上傳個資、備份或管理金鑰至公開 GitHub。

## 1. 功能

- 首頁：出發倒數（韓國時區）、費用及準備進度、快速入口。
- 行程：五日切換、新增／編輯／刪除、上下排序、跨日、時間／停留／車程／韓文名稱／地址／狀態。
- 地圖：NAVER 網頁搜尋或分享連結、App 搜尋；填入已確認座標後提供 App 自駕導航。
- 記帳：TWD/KRW、手動匯率（1 原幣 = 多少 TWD）、付款人、指定分攤成員、成人／家庭快速選取、均分／整數權重／指定台幣金額、個人分攤預覽、付款方式、收據編號與私人 HTTPS 連結、日期及關鍵字篩選、還款台帳、結算及 CSV。只計算實際登錄支出，不將購物清單自動計入。
- 伴手禮：景點關聯、數量、單價、購買人、送禮／代購對象、購買狀態，可轉為待確認的記帳表單。
- 交通住宿：預載兩段航班、可編輯住宿租車、外部旅遊工具。
- 行前清單：完成狀態、負責人、期限。
- 設定：旅程名稱、預算、8 位成員顯示名稱、JSON 備份與還原、更新檢查、列印目前頁面。
- PWA：HTTPS 或 localhost 支援安裝及網站資源離線快取；不保證外部地圖離線可用。

## V0.4 新功能
- 更多 → 景點收藏：新增、修改、移除候選景點，記錄每位旅客的意願（共同編輯者可代填），依票數排序；選擇日期後排入每日行程。每日行程亦可按「☆ 收藏」複製到候選清單。加入後為獨立副本，修改不互相覆蓋。既有行程不會自動變成收藏。
- 景點及行程支援 HTTPS 照片連結；點擊才開啟外部照片頁，不上傳圖片，也不在背景載入遠端照片。
- 每日路線總覽：依手動順序列出站點、停留與車程分鐘、未填筆數及相鄰行程可能重疊提示。填入至少兩個有效座標後顯示相對位置及直線示意（非道路或地圖底圖）。地圖／導航逐站開啟 NAVER；車程手動輸入，無即時路線 API。
- 桌面可拖曳同日行程卡片排序；手機使用上下箭頭，跨日請編輯日期。
- 我的雲端旅程：顯示 ID 末 8 碼、日期、版本、更新時間、目前使用中標記。可單獨匯出備份；僅建立者 Admin 可永久刪除。請先確認並備份指定旅程，再輸入畫面提示的 DELETE + ID 末 8 碼。刪除包含所有旅程資料、權限、邀請，不會刪除帳號、其他旅程或本機資料；刪除目前旅程會切回本機。若 revision 改變，拒絕刪除並重新確認。不要直接依同名判斷哪筆應刪。
- 雲端建立同名旅程時會提示先檢查既有旅程。保留原本資料格式；新增欄位可選，舊備份可讀。

## 2. Windows 本機安裝及執行

1. 下載完整 ZIP，解壓縮到例如 `C:\TravelBook`，保留資料夾內的所有檔案。
2. 若未安裝 Python 3，到 https://www.python.org/downloads/ 下載，安裝時勾選 Add Python to PATH。
3. 開啟解壓後的 `start.bat`（或開啟 CMD，切換到有 `index.html` 的目錄，執行 `py -3 -m http.server 8000 --bind 127.0.0.1`）。
4. 瀏覽器輸入 `http://localhost:8000/`。保持 CMD 視窗執行，按 Ctrl+C 可停止。
5. macOS/Linux 可使用 `./start.sh` 或 `python3 -m http.server 8000 --bind 127.0.0.1`。

不要直接雙擊 index.html 使用 file://：各瀏覽器的本機儲存行為可能不同，且不支援 Service Worker。不同網域、連接埠、瀏覽器的資料各自獨立，切換前請先備份。啟動工具僅綁定 localhost，不會公開本機檔案至區域網路。

## 3. GitHub Pages 部署（不需建置工具）

### 網頁上傳方式

1. 登入 GitHub：https://github.com/new 。建立 `TravelBook` repository，使用 Public（免費 Pages 的常用方式）；公開的只有程式及匿名範例資料。
2. 將解壓縮後的 **內部檔案與 assets 資料夾** 上傳到 repository 根目錄，不要把 ZIP 或外層 `TravelBook_V0.4` 資料夾當作網站入口。確認根目錄有 `index.html`、`style.css`、`core.js`、`app.js`、`sw.js`、`manifest.webmanifest` 及 `assets/`。另外在 GitHub 建立空檔 `.nojekyll`（若未上傳）。
3. Commit changes 到 `main`。
4. Settings → Pages → Build and deployment → Source 選 Deploy from a branch → Branch 選 `main`、`/(root)` → Save。
5. 到 Actions / Settings → Pages 確認部署成功。實際網址以 Pages 顯示為準；若帳號為 `tschiyu`，一般為 `https://tschiyu.github.io/TravelBook/`。
6. 首次進入網站、確認行程及版本，再分享給家人。設定雲端後才可共同編輯。

### Git 指令方式（首次建立空 repository；已部署請使用下方進版方式）

在 ZIP 解壓後的內部資料夾執行，先安裝 Git：https://git-scm.com/ 。

```sh
git init -b main
git add .
git commit -m "Release TravelBook V0.4.0"
git remote add origin https://github.com/YOUR_USERNAME/TravelBook.git
git push -u origin main
```

將 YOUR_USERNAME 換成自己的 GitHub 名稱。如果 repository 已有內容，先 clone 並將新檔案複製進去；不要使用 force push。建議 `git config pull.ff only`。後續更新先 fetch/pull，比對差異，確認後 commit、push。

官方說明：https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 4. 手機使用

- iPhone：Safari 開啟已部署的 HTTPS 網址 → 分享 → 加入主畫面（依 iOS 版本介面為準）。
- Android：Chrome 開啟 HTTPS 網址 → 選單 → 安裝應用程式或加入主畫面（依瀏覽器支援）。
- 首次須連網讓網站完成快取；飛航模式前先實測重新開啟。離線資料不會自動雲端備份。
- 若有新版：設定 → 檢查網站更新；待新版 Service Worker 就緒後確認重新載入。開發者更新檔案時必須同步更新 `sw.js` 的 CACHE 版本與 `core.js` 的 VERSION。

## 5. 日常維護及分享

| 需求 | 操作 |
|---|---|
| 加景點 | 行程 → 選日期 → 新增；使用上下箭頭排序，編輯日期跨日 |
| 景點導航 | 填韓文名稱／分享網址；如已核對經緯度可直接啟動 NAVER App 導航 |
| 新增旅費 | 記帳 → 新增，指定付款人及分攤成員；KRW 請填實際匯率 |
| 記伴手禮 | 在行程卡片點「＋伴手禮」，或在購物頁新增 |
| 購物轉記帳 | 伴手禮 → 建立記帳，檢查金額與分攤後才儲存；避免重複登錄 |
| 變更成員顯示名稱 | 設定 → 旅遊成員 → 編輯 |
| 備份 | 設定 → 匯出 JSON，放在私人雲端資料夾或本機 |
| 換手機／部署後搬移 | 舊裝置匯出 JSON，新裝置開啟網站 → 匯入 JSON |
| 邀請家人 | 共同編輯 → 登入 → 建立私人旅程 → 填寫 Email 與角色 → 複製邀請連結 |
| 印出 | 設定中的列印只印目前頁面；也可直接使用瀏覽器列印當前行程 |

匯入會取代全部本機資料，先確認備份；正常匯入前會嘗試下載現有備份。不要使用多人各自編輯再互相覆蓋的方式做共同記帳。本機模式無法合併衝突；雲端模式採 revision 檢查，不會自動合併。請勿在多個分頁同時編輯，以免最後寫入覆蓋較早的修改。

## 5.1 進階記帳操作（V0.3）

1. 設定 → 旅遊成員 → 編輯 → 家庭群組，同一家庭填相同名稱。家庭僅供分攤快速選取和淨額統計，仍按個人結算。
2. 記帳 → 新增，輸入原幣金額、匯率、付款人、付款方式，選均分、整數權重或指定台幣金額。可多次勾選個人；家庭快速鍵會取代目前選取。權重例：成人 2、兒童 1。指定金額加總必須等於台幣換算後總額。預覽顯示每人分攤。
3. 實際匯款後，從建議轉帳點「登錄還款」，或自行新增還款。填實際日期及金額，可部分還款；轉帳不是額外旅遊支出。錯誤可編輯或刪除；超額還款可能反向產生應收款，請核對。
4. 消費明細可展開個人分攤、按類別/日期/關鍵字篩選。結算仍以全部支出為準。匯出消費及結算兩種 CSV。
5. 收據支援編號、備註與私人 HTTPS 連結，請自行在私人 Drive 等處儲存照片並只分享給必要成員。未支援直接上傳照片；連結不代表存取權限已設定，請勿貼公開個資或包含密碼/存取 token 的網址。

V0.1/V0.2 schema:1 備份可直接讀取：沒有新欄位時視為均分、無家庭群組、無還款。V0.4 備份不要匯入舊版使用，舊版無法正確計算權重與還款。雲端 migration 不會改寫既有旅程或帳號。

## 6. 初始資料與核對

- IT632 04/28 台中 07:00 → 濟州 10:00，NT$49,992。
- IT633 05/02 濟州 20:15 → 台中 21:30，NT$57,103。
- 合計 NT$107,095；7 大 1 小，每人每段託運 20 kg。以上來自使用者提供的訂購畫面，未向航空公司重新核對。
- 機票預載一筆金額，付款人未指定，因此不計入結算；分攤初始選擇 8 人均分，請修改為實際付款及分攤安排。換算至整元後，尾數依分攤清單順序分配，總和守恆。
- 住宿 Summer’s home、九人座租車及候選景點皆待確認；未預填未驗證的地圖座標、票價、營業時間或租車價格。
- 航班卡片及旅遊日期是此旅程固定顯示，若航班變更須調整 `app.js` 的 flightCard、`core.js` 的預設資料與現有行程/記帳；V0.4 可選擇多個雲端副本，但仍限 JEJU 2027 固定日期及八位分帳成員。
- 未放入訂位代號、真實姓名、座位或憑證；成員可在本機改暱稱。

NAVER 官方 App URL Scheme：https://guide.ncloud-docs.com/docs/en/application-maps-url-scheme-vpc 。網頁搜尋入口及真機 App 開啟須在實際裝置確認；導航前先核對地點及座標。

## 7. 雲端部署（V0.4）與現有 GitHub 更新

完整逐步設定請見 [CLOUD_V0.4.md](CLOUD_V0.4.md)。先在舊版匯出本機及各雲端旅程 JSON，另備份現有 `cloud-config.js`。已執行 V0.2 或 V0.3 setup/migration 的專案只執行 `supabase/migrate_v0.3_to_v0.4.sql`；未建資料庫才執行新版 `supabase/setup.sql`。Migration 後舊版雲端客戶端會被拒絕，請安排所有成員停止修改、同步更新。只用本機模式則不需 SQL。完成後將 V0.4 專案檔案覆蓋現有 Git 工作目錄並還原既有公開 config。不要刪除 `.git`，不要重建 origin。

```cmd
cd /d D:\_GitHub_Owner_WorkSpace\_TravelBook_Github
git status
git pull --ff-only origin main
```

此時再複製 V0.4 ZIP 內部檔案到此目錄（保留 `.git`），填好公開的 cloud-config.js，檢查：

```cmd
git status
git diff --stat
git add .
git diff --cached --stat
git commit -m "Release TravelBook V0.4.0"
git push origin main
```

Pages 維持 main / root，不需重設。Actions 成功後開啟 https://tschiyu.github.io/TravelBook/，設定 → 檢查網站更新，確認版本 V0.4.0。若只有 config 變動也要改 `sw.js` 的 CACHE 字串，例如 `travelbook-v0.4.0-config2`，讓 PWA 取得新設定。

## 8. 開發者及驗收

```text
index.html          網頁入口、版面、對話框
style.css           手機／電腦響應式設計
core.js             初始資料、驗證、結算、導航及匯出
app.js              UI、表單及資料存取
cloud-config.js     Supabase 公開端點及 publishable key
cloud.js            Auth / RPC REST client
cloud-ui.js         登入、邀請、同步、權限介面
supabase/setup.sql  一次性資料庫 migration
sw.js               PWA 離線快取與更新
manifest.webmanifest PWA 定義
assets/             本機原創向量插畫及 App 圖示
start.bat / start.sh 本機啟動工具
tests/              核心測試、DOM double 測試、瀏覽器驗收腳本
```

安裝 Node.js 18+（僅測試需要），執行 `node tests/core.test.js`、`node tests/finance.test.js
node tests/planner.test.js`、`node tests/render.test.js`、`node tests/cloud.test.js`、`node --check app.js`、`node --check sw.js`。瀏覽器測試：安裝 Python playwright、`playwright install chromium`，另一視窗執行 `python -m http.server 8765 --bind 127.0.0.1`，再執行 `python tests/browser_smoke.py`。詳細結果及待驗證項目見 `TEST_REPORT.md`。
