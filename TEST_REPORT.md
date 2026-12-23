# TravelBook V4.4.0 開發測試

以 V4.3.0 完整套件為基準。於隔離的 Node.js、Python、Playwright／Chromium 執行，未使用正式旅程、GitHub 遠端或 Supabase。

| 測項 | 結果 | 實際檢查 |
| --- | --- | --- |
| JavaScript | 35 組通過 | 既有離線單元測試；新增明確地標優先、@ 地圖中心警告、無效／短網址／路線網址、座標、Nominatim JSON/OSM ID/來源/門牌/分類/國家。 |
| Python | 32 項通過 | 既有更新、SQL 測試及新增代理：輸入限制、自訂 User-Agent、快取、共享限流、並行拒絕、冷卻。 |
| V4.4 地點與圖釘 | 320／390／1280 px 通過 | 模擬 Photon 與 Nominatim Proxy：自動輸入不查備援，空結果按 Enter 查一次，重複快取、Photon 已相符但 Enter 可補查、未設定備援。Google @ URL 與明確座標可定位不查服務。模擬 MapLibre 真實 UI 事件：點擊、長按、移動抑制、名稱輸入、加入、取消、圖釘及原始座標。 |
| V4.3 搜尋 | 3 種寬度通過 | 收藏離線、圖片關聯、韓文別名、不同商家、未定位與短連結、表單。 |
| V4.2 旅遊書 | 3 種寬度通過 | A5 預覽、A4 獨立檔、照片、路線、原旅程不變。 |
| V4.1 行程 | 3 種寬度通過 | 收藏照片帶入、自動停留時間、衝突、手填、取消。 |
| V4 首頁與相簿 | 5 種寬度通過 | 首頁、照片、主圖、離線重開及手冊。 |
| 原址升級 | 通過 | V4.3.0 → V4.4.0，兩筆本機旅程、封面、預算、夜間設定保留；舊快取移除。 |
| 操作手冊 | 通過 | 32 頁、32 書籤、63 個連結；更新第 7、24 章；實際 UI 擷取，模擬底圖已標示。 |

## 重現

```sh
for f in tests/*.test.js; do
  [ "$f" = tests/cloud_live.test.js ] || node "$f" || exit 1
done
python3 -m unittest discover -s tests -p 'test_*.py'
python3 tests/v440_browser.py ./proof
python3 tests/v430_browser.py
python3 tests/v410_browser.py
python3 tests/v420_browser.py
python3 tests/v400_browser.py
python3 tests/v400_upgrade.py ../TravelBook_V4.3.0
python3 scripts/check-guide.py
```

瀏覽器測試使用 Python Playwright、Pillow、Chromium；若需指定 Chromium 路徑，設定 CHROMIUM_PATH。Nominatim、Photon、MapLibre 圖資均使用模擬回傳／事件，不代表第三方即時服務已測通。未架設正式 HTTPS 代理、未測實體 iOS/Android 長按及全球多裝置連線。Nominatim 預設停用，部署者須依 DEPLOYMENT.md 設定共用端點、遵守官方使用限制。七份 SQL 與 V4.3.0 內容相同。
