# TravelBook｜部署與維護

給自行架設及更新網站的管理者；一般旅遊使用者請看 [README](README.md)。

## 本版更新

V4.4.0 從 V4.3.0 升級沿用七份 SQL 和原本的雲端設定，不需新增金鑰或重建資料庫。請保留原網址、瀏覽器資料與設定檔。上線前，先將重要旅程匯出為 JSON，雲端附件請另外下載。

新增 travelbook-print.js（裝置端紙本旅遊書排版），納入 Pages 發布及 PWA 快取。沒有新增第三方套件、API 金鑰或 SQL。

前版透過既有收藏 ID 讀取共享照片，並依行程資料計算停留時間。無新增 Migration，亦不覆寫既有手填時間。

完整套件含手繪圖示、相機小熊與風景圖。更新工具和 Pages 工作流程已納入 `assets/companion.webp`、`assets/jeju-journal.webp` 及新版手冊。首次連網載入後，請讓網站完成離線快取。雲端附件、即時天氣和線上服務仍需連網。

舊版自動建立的個人基本事項不會在安裝時變更。若要整併，備份後由一位有權限的使用者在「行前準備 → 全家共用」確認「建立全員基本清單」。已自行修改的事項會保留，合併的項目沿用個人勾選進度。

## 既有自動部署環境

1. 暫停家庭成員修改旅程，匯出各重要旅程 JSON，私人附件另行下載。保留既有 `cloud-config.js`，不要上傳備份至 GitHub。
2. 安裝 Git 與 Python 3（Windows 可使用 `py -3 --version`、`git --version` 確認）。從版本 ZIP 解壓到**新資料夾**，不要覆蓋 Git 工作目錄。
3. 雙擊 `update.bat`，輸入 GitHub 本機工作目錄（預設 `D:\_GitHub_Owner_WorkSpace\_TravelBook_Github`），核對 origin 與流程後輸入一次 `Y`。自動同步、驗證、複製、清理已知淘汰檔、Commit、Push 與最終核對。任何檢查失敗立即停止；保留 cloud-config.js、.git、正式 Migration 與自訂檔案。不強推、不 reset、不 git clean。
4. 開啟 https://github.com/tschiyu/TravelBook/actions ，確認 `TravelBook gated deployment` 的 build 及 deploy 都成功，並展開 build → Apply pending database migrations。
5. 從 V2.1.0 升級時，確認七份 Migration 都已套用。

```
Already applied: 20261215000100_api_v1.sql
Already applied: 20261215000200_schema_v2.sql
Already applied: 20261215000300_sync_v1.sql
Already applied: 20261215000400_media_v1.sql
Already applied: 20261215000500_dm_quota.sql
Already applied: 20261215000600_disable_paid_dm.sql
Already applied: 20261216000100_traveler_links.sql
```

第七份首次顯示 `Applied`，之後顯示 `Already applied`。更早版本會依序套用缺少的檔案。不要改動已套用的 SQL 或重跑 baseline。

6. 開啟 https://tschiyu.github.io/TravelBook/ ，設定與備份 → 安裝與更新 → 檢查網站更新，確認 APP V4.4.0、DB API V1、Data Schema 2、Sync 1、Media 1。請共同編輯的成員一併更新。
7. 依 [CLOUD.md](CLOUD.md) 進行測試旅程驗收。

## 本機安裝及使用

- 安裝 [Python 3](https://www.python.org/downloads/)；更新工具需要 [Git](https://git-scm.com/downloads)。
- Windows 解壓 ZIP 後雙擊 `start.bat`；macOS/Linux 執行 `sh start.sh`。或在專案根目錄執行 `python -m http.server 8000 --bind 127.0.0.1`。
- 開啟 http://localhost:8000/ 。不用 npm 或其他前端套件。本機沒有雲端設定仍可使用；啟動工具會在缺少 `cloud-config.js` 時從 example 建立空設定。

## 首次雲端架設

1. 建立 GitHub Repository，包含完整專案（含隱藏目錄 `.github`）。
2. 建立 Supabase Project，從 `cloud-config.example.js` 複製 `cloud-config.js`，填入 Project URL 與 publishable／anon key；**不可放入 DB 密碼、secret key、service_role**。
3. 依 [CLOUD.md](CLOUD.md) 設定 Auth、已驗證 Email、必要的自訂 SMTP、GitHub Actions Secret `SUPABASE_DB_URL`（Session pooler，5432，TLS）、Variable `TB_AUTO_DEPLOY=true`、Pages Source = GitHub Actions。使用自己的網址取代教學範例。
4. 推送 main。自動模式會依序執行 `supabase/migrations/` 七份 SQL，不需要手動執行 SQL。舊版重複 setup.sql 已移除。
5. 確認 build、deploy，建立測試帳號及旅程並驗收。Supabase 預設寄信服務有限制；可由管理者在 Auth Users 中建立並核對 Email 的帳號，或自行設定 SMTP。

## 排查

- 更新工具要求乾淨工作目錄；先備份並處理既有修改。`git --no-pager` 避免 `(END)` 停頓。
- Actions 失敗時先看 log。若 Migration 未成功，禁止新版 Pages 發布；若 Migration 已成功但 Pages 失敗，修正部署並重跑，勿回退舊協定或重跑 baseline。
- 版本不相容：先檢查 Migration log，再更新所有裝置。`TB_CLIENT_UPDATE` 表示雲端協定不一致。
- 權限拒絕：檢查已登入的 Email 與旅程角色；不要改寫 RLS 或公開 Storage。
- 如果之前是手動 SQL 模式，請依 CLOUD 文件確認真實 DB 狀態及正確 migration ledger，再切換自動模式，不可直接重跑舊 baseline。

## 測試指令

```sh
for t in tests/*.test.js; do case "$t" in *cloud_live*) continue;; esac; node "$t" || exit 1; done
python scripts/check-guide.py
python -m unittest discover -s tests -p 'test_*.py'
```

測試使用 Node.js、Python。真實 DB 測試 `tests/cloud_live.test.js` 僅在隔離測試專案執行。詳見 [TEST_REPORT.md](TEST_REPORT.md)。

## App Icon

新版 iOS/Android 安裝圖示可能仍受系統快取影響。先確認網頁更新，再視需要移除舊主畫面捷徑並重新加入；不要清除網站資料或卸載前未備份的本機資料。

## V4.0.0 驗收

1. 用空白設定檔開啟開始頁，點「先逛逛濟州島」。檢查海岸封面、四個捷徑、每日卡片和準備進度。切換日間、夜間與隨系統，檢查手機和桌機顯示。
2. 在同一天的行程上傳照片，返回首頁確認縮圖。重新選擇主圖，確認每日卡片跟著更新。檢查旅程相簿的日期、封面、收藏和放大功能。新增商品圖片及記帳收據後，相簿數量應保持不變。
3. 在同一網址完成一次快取後切到離線，重開本機旅程與手冊。打開舊版旅程確認成員、準備清單、帳務及照片仍可使用。
4. 可安裝 Python Playwright 及其 Chromium 後執行 `python3 tests/v400_browser.py`。如使用自行安裝的 Chromium，以 `CHROMIUM_PATH` 指向執行檔。
5. 舊版套件放在相鄰目錄時，執行 `python3 tests/v400_upgrade.py ../TravelBook_V3.1.0`，可測試同一網址更新前後的本機旅程與快取。

### 旅程與帳號

1. 用新建瀏覽器設定檔進入開始頁，建立兩趟本機旅程，使用頂部選單切換。舊瀏覽器設定檔應保留原本旅程。避免清除既有網站儲存空間。
2. 儲存後停留在記帳頁，關閉 App 再從同一入口重開，確認顯示該趟首頁。再用測試帳號登入，開啟雲端旅程重做相同步驟，確認不需重新輸入密碼。
3. 用管理者或編輯者儲存，核對新的 Rev 與另一台裝置上的資料。測試登出、唯讀角色、離線恢復及登入撤銷。
4. 在新增住宿或行程搜尋 Summer’s House，核對韓文門牌與候選座標。以一個未收錄的旅店檢查其他地圖入口、貼入座標及短連結提示。
5. 可另外安裝 Python Playwright 和 Chromium 後執行 python3 tests/v300_browser.py。測試自行啟動本機 HTTP 伺服器並封鎖外部請求。帳號流程另見 CLOUD.md。

### 家庭旅行功能驗收

1. 在空白旅程建立全員基本清單兩次。確認共用新增 8 筆，個人頁可勾選同一筆。另用舊版備份確認個別勾選進度與改過期限的事項仍在。
2. 在個人頁新增「攝影」，切換成員確認不會混入其他人自己的分類。用兩位成員加入同一個家庭群組，確認統計合併。
3. 替兩人分別設預算。新增兩人均分的支出，核對各人已分攤與實付數字。切換到瀏覽者，確認只能查看。
4. 同一站上傳兩張照片，從右下角切換，先取消、再確認移除。核對只有目前這張消失。雲端檔案可在私人儲存空間另行管理。
5. 用台灣、韓國及多國旅程核對緊急資訊與來源，測試離線開啟、查無資料和重新查詢。請勿實際撥打緊急電話來測試。確認自訂聯絡人預設不會匯出至小冊。
6. 緊急服務線上查詢使用 https://www.gov.uk/api/content/foreign-travel-advice/ 下的目的地頁面。若主機有自訂 CSP，請確認 connect-src 允許 https://www.gov.uk 。外部服務或跨來源請求受限時，請核對內建、快取及「官方來源」連結。

### 本機 Demo 驗收

請使用測試瀏覽器設定檔。

1. 以範本建立本機 Demo，再從範本重新開啟。確認數量不增加。
2. 到「我的旅程」按「移除 Demo」，先取消並核對資料仍在，再確認移除。只剩一份且無其他旅程時，重開應回到開始頁。
3. 在 V3.0.0 測試環境建立三份 Demo，只修改其中一份。更新後清理重複 Demo，確認保留修改的旅程和一份原始範例。
4. 以雲端測試旅程為目前旅程，在清單移除本機 Demo。核對雲端名稱、版本與登入狀態均未變更。

### 封面與旅伴相容性

1. 從「我的旅程」建立測試旅程，選用含文字的地圖，核對四邊及角落均可見。新增時先選「我是誰」。首頁核對標題、天氣與圖片分開。
2. 從「更換封面 → 調整目前封面」改為填滿裁切，拖曳並儲存。重開後改回完整顯示。勾選離線小冊的封面並比對匯出結果。
3. 對照 [雲端驗收](CLOUD.md)，檢查已加入帳號、管理者本人、尚未接受的邀請、瀏覽者及跨裝置同步。
4. 右上角「？」開啟 32 頁圖解手冊，點目錄第 29、30 章及右下角「返回目錄」。

## 移除舊付費服務（僅先前設定過才需要）

- 先在 Google Cloud 停用／刪除 TravelBook 專用 Google API Key，並在 GitHub Actions Secrets 移除 `TB_GOOGLE_BROWSER_KEY`。不要移除 `SUPABASE_DB_URL`。若 Google 金鑰亦用於其他應用，先確認用途後再撤銷。舊 PWA 仍可能有快取，因此不能只依賴新版移除按鈕。
- 如已部署 `travelbook-dm`，從 Supabase Edge Functions 刪除該 Function，移除專屬 `OPENAI_API_KEY` secret，並在 OpenAI API 專案撤銷 TravelBook 專用金鑰。若金鑰共用，先確認其他用途。新版 Migration 會額外停用舊版研究 RPC。已開始的請求及先前用量不會因新版退回。
- 新版 update.bat 列出已淘汰檔案時請選 y，移除舊 public-config.js、部署生成器、Edge Function 原始碼及舊測試。GitHub 的歷史 commit 不重寫。
- 新版不必建立任何 Google／OpenAI 金鑰。舊照片與購物清單資料保留，外部搜尋及私人上傳仍可使用。

## 一次性設定：忘記密碼／更改密碼

Supabase Dashboard → Authentication → URL Configuration：Site URL 設為 `https://tschiyu.github.io/TravelBook/`。在 Redirect URLs 加入 `https://tschiyu.github.io/TravelBook/?tb_recovery=1` 與 `https://tschiyu.github.io/TravelBook/index.html?tb_recovery=1`，並保留原本登入／註冊驗證 URL。不要加入任意不受控制的網域。預設 Reset Password 信件範本請保留 `{{ .ConfirmationURL }}`；若已自訂 PKCE/token_hash 範本，需改成此靜態網站支援的 implicit recovery link 或另外整合，不能直接混用。建議設定 Custom SMTP，以便一般家庭 Email 收信；檢查 Auth 寄信速率限制。連結開啟後憑證只留在當次頁面記憶體，不存旅程、URL 會清除。重新整理若失去重設狀態須重新寄信。密碼變更會嘗試全域登出；既有短期 Access Token 可能直到到期才失效。

## 免費方案使用原則

使用既有 GitHub Pages 與 Supabase Free 方案，在各服務額度內使用；定期檢查儲存與流量，勿自行升級付費方案。OpenFreeMap／Photon／OSRM 公共地圖服務與 Open-Meteo 非商業服務有使用條款及可用性限制，不能當成有 SLA 的商業服務。不需自訂定位端點或輸入經緯度；Photon 公共服務僅限合理查詢量。Supabase 預設寄信有限制，若需自訂 SMTP，可選用符合需求的免費額度服務；本版不要求購買 SMTP。

## 跨電腦安全更新工具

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

若 V1.1.3 在同步 PASS 後出現 `UnicodeDecodeError: 'cp950'` 及 `TypeError: ... NoneType`，代表 Git 讀取 UTF-8 `core.js` 時被 Windows 預設編碼誤解碼；該錯誤發生在複製發布檔案前。直接下載 V2.1.0 完整 ZIP，解壓到獨立目錄後執行 `update.bat`，確認一次 Y。新版 BAT 啟用 Python UTF-8 模式，核心程式以 bytes 接收 Git stdout 並嚴格以 UTF-8 解碼；只有錯誤診斷文字容許替代字元。所有安全檢查仍保留。不需修改 Windows 地區設定，也不需操作 Supabase。

若僅需暫時執行原 V1.1.3 更新工具，可從原 ZIP 解壓目錄執行 `py -3 -X utf8 scripts\update.py`，但仍建議使用 V4.0.0 隨附工具。相同或較舊 ZIP 仍會被拒絕；若 Git 工作樹已有其他修改，應先檢查並備份，而不是強制 reset。


## 既有功能回歸

- 確認建立與切換旅程、行程排序、地點搜尋、每日地圖、流程、預估交通、天氣、記帳與分攤、伴手禮、行前準備及私人圖片。額外驗收項目見 [使用說明](README.md) 與 [雲端設定](CLOUD.md)。
- 既有地圖與插畫授權及服務條件見 [地圖來源](MAP_SOURCES.md)。

## 世界插畫旅行圖驗收

- 更新工具清單與 Pages 流程包含 `atlas.js`、`poster.js`、`assets/coast.js`、8 張 WebP、Caveat 字型與授權文件。Service Worker 會快取本機製圖素材及本版手冊。只需沿用原有部署流程。來源見 [MAP_SOURCES.md](MAP_SOURCES.md)。
- 在「行程 → 地圖 → 產生旅行圖」檢查單日與總覽，確認台中至濟州的航班有獨立標示。另用一筆非濟州的測試旅程，檢查封面名稱、站序、方向及顏色。跨區域會視位置顯示海岸。
- 測試切換畫風、換插畫、恢復自動、縮放與 PNG 下載。每頁上限分別為單日 8 站及總覽 6 天。景點缺少定位時仍須保留站名且不跨站接線。若每站皆未定位，應出現手帳。
- 首次完整連網載入後關閉頁面再開啟，切成離線檢查旅行圖。連網測試「疊加街道」時檢查街道位置、來源標示及匯出圖片，阻擋圖磚後應回到本機繪圖。此項預設關閉。每日地圖原有的自動補道路選項與本功能分開。
- 不要將私人旅行圖或備份放進公開儲存庫。

### 更新手冊與驗證

1. 另建專案外的素材目錄。安裝 Playwright 與 Chromium，依序執行 `python3 tests/v400_browser.py ../shots` 和 `python3 tests/v170_browser.py ../shots` 擷取新版及既有操作畫面，再用 `python3 tests/poster_browser.py ../shots` 驗證三種螢幕寬度及匯出。前兩個測試可設定 CHROMIUM_PATH，最後一個可設定 TB_CHROMIUM。
2. 在獨立的文件建置環境安裝 Node.js 與 @napi-rs/canvas。安裝 Noto Sans CJK TC 與 Noto Serif CJK TC，或以 TB_SANS_REGULAR、TB_SANS_BOLD、TB_SERIF_REGULAR、TB_SERIF_BOLD 指向對應字型。執行 `node scripts/print-samples.cjs ../samples`。依序將列名為 taiwan、japan、winter、alps、arrival 的 PNG 複製至 ../shots，檔名前加 print_。可改用同名的高品質 JPEG。素材使用測試行程，無需帳號。
3. 核對 `scripts/generate-guide.py` 章節文字，安裝 ReportLab、Pillow 並將 TB_GUIDE_FONT 指向可嵌入的繁體中文 TrueType 字型。TB_GUIDE_BOLD 可另外指定粗體字型。執行 `python3 scripts/generate-guide.py ../shots` 與 `python3 scripts/check-guide.py`。發布前檢閱內容、每個目錄目的頁與返回連結。
4. 執行 `node tests/atlas.test.js`、`node tests/poster.test.js` 及工作流程中的其餘回歸測試。若更動海岸，另參閱 MAP_SOURCES.md。

上述建置工具僅供維護者產生文件與測試使用，瀏覽器繪圖不需要安裝這些工具。


## V4.4.0 Nominatim 選用備援

**預設不啟用**。官網規範：[OSMF Nominatim Usage Policy](https://operations.osmfoundation.org/policies/nominatim/)。不得用於 autocomplete、定期或批次，公共服務全站合計每秒至多 1 次；使用者選擇公開地點查詢，不得送私人／機密資料。操作者須負責遵守政策及署名。TravelBook 的瀏覽器不直接連公共 Nominatim，必須設定部署者自己的 HTTPS Nominatim 相容端點或代理。

### 本機測試（Windows）

1. 開啟套件目錄，執行 start.bat，網址 http://localhost:8000。
2. 複製 geocoding-config.example.json 為 geocoding-config.json，改成：
   ```json
   {"enabled": true, "endpoint": "http://127.0.0.1:8765/search"}
   ```
3. 另開命令列，在相同目錄執行（把 contact 換成操作者真實聯絡信箱）：
   ```bat
   py -3 scripts/nominatim_proxy.py --contact owner@example.com --origin http://localhost:8000 --origin http://127.0.0.1:8000 --accept-policy
   ```
4. 在搜尋框輸入公開店名或門牌後按 Enter。出現 Nominatim / OSM 表示取得備援候選。此工具僅本機測試，手機無法使用 PC 的 localhost。

### GitHub Pages / 旅伴共同使用

- 將代理以**單一執行個體**部署在自己控制、網路可達的主機；在前方配置 HTTPS reverse proxy（例如 Nginx/Caddy）。傳入實際 Origin（例如 https://tschiyu.github.io，無 /TravelBook 路徑）、有效聯絡方式、--accept-policy。不得多執行個體繞過全站速率限制，也不得把代理當作公開搜尋服務。代理對所有瀏覽器合計限流，最多 30 次上游查詢／小時、至少相隔 1.25 秒、快取 24 小時，重複查詢優先重用，忙碌回 429，上游 403/429/503 冷卻 5 分鐘。記憶體快取在重啟後清除；長期部署應另設持久化快取、監控及存取控制。
- 設定檔 endpoint 改為該 HTTPS 位址（/search），也可使用自行部署的 Nominatim 相容搜尋服務，須自行遵守其政策。配置檔僅公開端點，**不能放入私密金鑰**。
- 在原 GitHub Repository 提交 geocoding-config.json（update.bat 不會覆蓋該檔案）；GitHub Actions 放入網站。修改 enabled 為 false 或更換 endpoint 並重新部署即可停用或更換，PWA 不需更換版本。
- 未提供外部主機、有效地址或聯絡方式，因此此次只提供代理程式及設定，沒有對外架設服務。未啟用時 Photon、網址及圖釘功能照常運作。外部地圖連結亦可手動查詢。
