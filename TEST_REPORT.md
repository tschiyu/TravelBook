# TravelBook V4.0.0 測試報告

本次以原始 V3.1.0 套件為基準，在隔離的本機環境使用 Node.js 24、Python 3.12、Playwright 與 Chromium 驗證。測試資料皆為範例。

## 驗證結果

| 測項 | 結果 | 實際檢查內容 |
| --- | --- | --- |
| JavaScript | 31 組通過 | 執行全部離線 `*.test.js`。含旅程、帳務、同步邏輯、海報、相簿順序、主圖優先、收據排除、資料不變及部署檔案清單。 |
| Python | 28 項通過 | SQL 遷移程式的靜態檢查、更新清單與暫存 Git 儲存庫測試，包含版本保護、同步與保留環境設定。 |
| V4 首頁及相簿 | 5 種寬度通過 | 320、390、430、768、1280 px。開始頁、範本、四個捷徑、當日行程、選檔上傳、封面裁切、每日縮圖、相簿放大及深色模式。 |
| 離線重開 | 5 種寬度通過 | Service Worker 安裝完成後停用網路並重新載入。驗證本機照片與封面仍可顯示，兩組新圖像資產和使用手冊可離線讀取。 |
| V3.1.0 原址升級 | 通過 | 在同一測試網址先安裝舊版，建立兩趟本機旅程及上傳封面，再安裝 V4.0.0。確認兩筆旅程儲存字串前後完全相同、預算和行程名稱正確、夜間偏好保留、舊快取移除。離線重開後仍可從相簿查看原有封面。 |
| 版面及原有功能 | 通過 | 日夜版面、收藏、行程操作、匯率與購物轉記帳、天氣及封面各測 5 種寬度。旅程切換、重開、準備清單、家庭群組、個人預算和照片操作測 4 種寬度。 |
| 插畫旅行圖 | 3 種寬度通過 | 320、390、1280 px。對話框、縮放、插畫切換及 PNG 匯出。 |
| 操作手冊 | 通過 | 32 頁均可渲染，含 32 個書籤和 63 個內部連結。逐一核對封面目的頁、所有目錄項與每章返回目錄的目標。 |

## 重現方式

在專案根目錄執行。瀏覽器測試需搭配 Python Playwright 和 Chromium。若使用自行安裝的瀏覽器，設定 `CHROMIUM_PATH`，插畫測試使用 `TB_CHROMIUM`。最後一行的路徑請改成舊版解壓目錄。

```sh
for f in tests/*.test.js; do
  [ "$f" = tests/cloud_live.test.js ] || node "$f" || exit 1
done
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/check-guide.py
python3 tests/v170_browser.py
python3 tests/appearance_weather_browser.py
python3 tests/v300_browser.py
python3 tests/poster_browser.py
python3 tests/v400_browser.py
python3 tests/v400_upgrade.py ../TravelBook_V3.1.0
```

## 驗證範圍

地圖、道路、匯率、天氣及帳號服務使用測試回應或封鎖外部請求。未連線到正式 Supabase，未執行 `cloud_live.test.js`、實際資料庫異動、GitHub 推送或 Pages 部署。手機版以模擬螢幕寬度及觸控測試，未使用實體 iPhone、Android 裝置或 Windows 雙擊批次檔。
