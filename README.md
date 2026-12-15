# TravelBook 旅伴 | V0.5.0

濟州島家庭旅行（2027/04/28–05/02，7 大 1 小）手機優先小冊。**網站 V0.5.0 / DB API V1 / Data Schema 1**。本機版可獨立使用；雲端為私人旅程。V0.5 首次需要資料庫遷移，後續相容前端版本不用新增 SQL。

## 1. 功能
- V0.1–V0.4 保留：首頁、每日行程（收藏、投票、順序、手動車程、NAVER Map）、多幣記帳、家庭分帳、還款、伴手禮、交通住宿、待辦、JSON/CSV、私人雲端旅程、邀請與權限、旅程刪除。
- 更多 → 旅遊工具：獨立 HTML 離線小冊、列印版（瀏覽器另存 PDF）、Open-Meteo 濟州市 16 日預報、私人照片/收據/PDF 上傳、下載及刪除。天氣超出可預報期限時顯示近期天氣，不捏造旅遊日期預報。天氣 API 使用非商業方案；商用需另確認授權。
- 小冊不含帳務、登入資訊及私人附件，但含旅程與住宿地址；請私下保存。HTML 是靜態快照，不會自動同步。地圖需網路。手機列印／PDF 操作視瀏覽器而異。
- 私人檔案以雲端 Storage 儲存，無公開網址。Admin / Editor 可上傳；Viewer 可讀取；Admin 可永久刪除。每檔 10 MB，JPEG / PNG / WebP / PDF；檔案名稱會轉成 ASCII 安全名稱，中文可能成為底線。尚未支援行程/收據逐筆附件關聯、圖片內嵌預覽或本機檔案上傳。旅程刪除前先由 Admin 清空私人檔案。JSON 不包含附件，需分別下載。不要將護照、信用卡、密碼等不必要資訊上傳；已下載的檔案無法遠端撤回。
- V0.5 仍限定 JEJU 2027 的五天及 8 位旅客，航班固定，日期及人數一般化留待後版。未知 JSON 欄位在正常編輯時保留，缺少的舊版收藏/還款/家庭欄位讀取時補預設值；不相容 schema 拒絕。雲端仍是整份 JSON + revision，非欄位即時合併。

## 2. 本機執行
1. 解壓縮完整 ZIP 到新目錄，先不要覆蓋 Git 工作目錄。安裝 Python 3（https://www.python.org/downloads/，Windows 建議 Python Launcher）。
2. Windows 雙擊 `start.bat`；macOS/Linux 使用 `./start.sh`。啟動器會在缺少時從 `cloud-config.example.js` 產生空 `cloud-config.js`，不覆蓋既有設定。
3. 開啟 http://localhost:8000/ 。停止：Ctrl+C。或手動複製 config 範例後執行 `py -3 -m http.server 8000 --bind 127.0.0.1`。
4. 不建議直接雙擊 index.html（file:// 的儲存與 PWA 行為不同）。不同瀏覽器、網域、連接埠的本機資料獨立。首次連網完成快取；離線前測試飛航模式及下載小冊。雲端離線不允許寫入，重新開啟不會自動載入私人雲端資料。

## 3. 現有網站更新（推薦自動部署）
**先讀 CLOUD_V0.5.md。** 既有 V0.2–V0.4 Supabase 可直接升級 DB API V1，不用逐版執行舊 SQL；先備份並停止成員修改。不要再次執行歷史 migration。

一次性設定：現有 GitHub Repository → Settings → Secrets and variables → Actions → Secret `SUPABASE_DB_URL`（Supabase Connect → Session pooler，port 5432，密碼正確 URL encode，sslmode=require）。Variables 新增 `TB_AUTO_DEPLOY=true`；Settings → Pages → Source 選 GitHub Actions。Secrets 不要傳給 ChatGPT、放入程式碼或公開 GitHub。維持原本 `cloud-config.js`（Project URL + Publishable Key/anon Key），勿加入 secret/service_role/DB password。詳細步驟、備援及安全注意事項見 CLOUD_V0.5.md。

從**新解壓縮目錄**雙擊 `update.bat`，預設目標 `D:\_GitHub_Owner_WorkSpace\_TravelBook_Github`，按提示確認目錄、pull、檔案差異、commit/push。要求乾淨 main 分支，不 force push、不碰 .git 或 cloud-config.js；只 stage 清單中的發布檔案。若不想執行 commit/push 可在提示輸入 N。請先審閱完整 staged diff，不要只看檔案數；不支援自動還原本機改動。

手動方式：先 `git status`、`git pull --ff-only origin main`，再將 ZIP 的內部發布檔案（包含隱藏的 `.github`、`.nojekyll`）覆蓋至 Git 工作目錄。本 ZIP 刻意不提供 `cloud-config.js`，只提供 example，避免覆蓋設定；新專案才從 example 複製並填入公開配置。確認無私人備份及金鑰，再 `git add` 已審核的檔案、`git diff --cached`、`git commit -m "Release TravelBook V0.5.0"`、`git push origin main`。

GitHub Actions → TravelBook gated deployment：測試 → 準備靜態網站白名單 artifact → SQL migration ledger → Pages deploy。SQL 或測試失敗時不發布新網站；但 DB 成功後若 Pages 部署失敗，第一次升級可能暫時無法登入舊版，需重跑同一個 workflow（migration 已完成則跳過）。不要直接降版。

相容的後續版本不需要新增 migration；已執行檔案保留且不可修改，未來新增 migration 使用新的 14 碼時間戳名稱，系統只執行尚未登錄的檔案。

## 4. 不設定 GitHub Secret 的替代方案
繼續使用原本 Pages 的 Deploy from a branch（main / root），不要啟用 TB_AUTO_DEPLOY。先於 Supabase SQL Editor 執行 `supabase/migrate_to_api_v1.sql`（既有 V0.2–V0.4）或 `supabase/setup.sql`（新專案），兩份內容相同，選一份。確認成功才 Push 新版。後續無新 migration 的版本直接 push 即可。有新的 DB 功能仍需手動執行相應 SQL，這個模式不會阻擋 Pages 的自動發布。

## 5. 全新部署／共同編輯
新建 GitHub repo（Public Pages 只公開匿名範例程式碼），根目錄保留 index.html。新 Supabase Project 設定及帳號/SMTP/邀請流程見 CLOUD_V0.5.md。既有旅程、帳號及邀請不需要重建。家人共用網站但各自登入，不需要 GitHub 帳號。管理者可在「更多 → 共同編輯」選旅程、邀請指定 Email、修改權限。請勿再次將本機建立成同名雲端旅程。刪除旅程前備份、核對 ID 與成員及清空私人附件。

網站 https://tschiyu.github.io/TravelBook/ ，設定 → 檢查網站更新，確定所有成員升級 V0.5.0；iOS Safari 分享 → 加入主畫面、Android Chrome 選單 → 安裝應用程式（依平台支援）。

## 6. 開發與驗證
無 npm 依賴。Node 22 執行 `node tests/core.test.js`、`node tests/finance.test.js`、`node tests/planner.test.js`、`node tests/render.test.js`、`node tests/cloud.test.js`、`node tests/tools.test.js`。Python `python -m unittest discover -s tests -p "test_*.py"`。`tests/cloud_live.test.js` 只在專用測試 Supabase 與三個測試帳號執行（見檔首環境變數；會建立/刪除測試資料）。不得使用正式旅程測試刪除。`TEST_REPORT.md` 列出尚待真實驗收項目。

## 7. 安全及維護
公開 repository 不得存個人 JSON、HTML 小冊、收據、照片、訂位代號、管理金鑰、DB URI。雲端 RPC、Storage RLS、已驗證 Email、revision 仍為授權邊界；勿以放寬權限解決版本錯誤。首次完成 migration 後請測試 Admin / Editor / Viewer / 非成員；若專案曾有其他寬鬆 Storage RLS policy，必須審查（PostgreSQL permissive policies 可合併授權）。雲端服務容量、暫停、備份及方案限制以 Supabase Dashboard 最新資訊為準。已套用 SQL 不得修改；新增資料 schema 不相容時須新增 API 能力及版本，而非強制綁 APP 版本。正式行前重新驗證 PWA、下載小冊與附件、備份 JSON。
