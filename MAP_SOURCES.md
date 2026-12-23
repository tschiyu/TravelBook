# TravelBook V2.1.0｜旅行圖的資料與素材

## 本機繪圖

- 海岸輪廓來自 [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)，資料為公有領域。採用 [QGIS 內附 world_map.gpkg](https://github.com/qgis/QGIS/tree/master/resources/data) 的 countries 幾何，其上游為 Natural Earth 1:10m v4.1.0，經簡化及合併。程式再合併陸地、量化並編碼，不帶行政屬性。內附 3,768 個環與 173,188 個頂點，用於區域示意。沿岸或小島會有誤差，街區尺度略過簡化海岸。
- 若需更新海岸，請使用安裝 GDAL/OGR Python bindings 的環境執行 `python3 scripts/build-coast.py /path/to/world_map.gpkg`。發布後不需要 GDAL、QGIS 或外部資料庫。
- 素材包含原有濟州手繪風底圖、兩套舊插畫及本版新增的風景圖、通用插畫和地標圖。這些預先生成的水彩風插畫隨套件提供，與海岸及定位資料分開，製圖時無需呼叫生圖服務。圖樣與實景可能不同。每張圖的站名、日期、站序及線條均由程式繪入，無定位不推測座標。
- 手寫英文字體 [Caveat](https://github.com/google/fonts/tree/main/ofl/caveat) 以 SIL Open Font License 1.1 提供，詳見 [授權](assets/Caveat-OFL.txt)。中文使用裝置字型，字寬可能略有差異。
- 內附示範旅程的資料說明見 [DEMO_SOURCES.md](DEMO_SOURCES.md)。文件用其他範例取自 `scripts/print-samples.cjs`，採用測試日期、約略座標及示意時間。

## 選用的街道與道路

- 「疊加街道」預設關閉。啟用時以 [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) 顯示單一圖幅，再合成至 PNG。Pages 沿用專案固定版本 5.24.2 與隨附授權檔。本機開發時沿用原有地圖載入機制，可能從 CDN 取得該套件。
- [OpenFreeMap](https://openfreemap.org/) 公開向量圖磚不需 API Key 或帳號。資料結構參考 [OpenMapTiles](https://openmaptiles.org/schema/)，圖資來自 [OpenStreetMap 貢獻者](https://www.openstreetmap.org/copyright)，依 ODbL 提供。在採用街道的圖中保留 OpenFreeMap、OpenMapTiles 和 OpenStreetMap 標示。若再出版，請保留圖資標示與來源連結。
- 僅於使用者勾選後為旅行圖請求可見圖幅。服務方可見 IP、請求圖磚涵蓋的大致地區與縮放程度。沒有上傳行程名稱、景點名稱、照片、帳務或完整行程檔。應用不批次預抓圖磚、不保存離線街道包。逾時、繪圖環境不支援或載入失敗時恢復本機圖。
- 實線取自行程裡已驗證的 [OSRM](https://routing.openstreetmap.de/) 路線幾何，使用 OpenStreetMap 資料。虛線只表示站序。製作旅行圖不會主動要求新的路線。原有實際地圖、道路查詢、搜尋、天氣和共同編輯等功能各自連網。重視位置隱私時，先在行程停用自動補道路，並保持街道圖層關閉。



## Nominatim（V4.4 選用）
- [Nominatim Search API](https://nominatim.org/release-docs/latest/api/Search/)；[OSMF 使用規範](https://operations.osmfoundation.org/policies/nominatim/)；[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。
- 不直接呼叫官方公共 API；使用操作者設定的 HTTPS 相容服務或受限單實例代理。明確按搜尋／Enter 才能備援，禁止 autocomplete；畫面標示來源及資料署名。不保證完整性或營業資訊。
