# V0.1.0 測試與驗收

## 已執行
- `node --check core.js`, `node --check app.js`, `node --check sw.js`：語法通過。
- `node tests/core.test.js`：PASS，包含初始費用、未指定付款人、整元分攤守恆、KRW 轉換、NAVER 連結、行程排序、解除關聯、格式驗證、CSV 公式注入防護、本機儲存。
- `node tests/render.test.js`：PASS，使用最小 DOM double 檢查頁面渲染、表單輸出、儲存與 HTML escaping；非真實瀏覽器驗證。
- 本機 HTTP Server：curl 回傳 200。

## 未完成
執行 Playwright Chromium 時，本環境瀏覽器回傳 `net::ERR_BLOCKED_BY_ADMINISTRATOR`，因此未完成實際瀏覽器操作、響應式截圖、PWA 離線測試。提供 `tests/browser_smoke.py` 供使用者在一般環境執行，不能視為已通過。尚未部署 GitHub Pages、未測試 iOS/Android NAVER App。

## 實機驗收清單
- [ ] Chrome/Safari 開啟，無 JS console 錯誤；390px 手機無水平溢出。
- [ ] 新增、編輯、刪除、移動行程；重新整理仍保留。
- [ ] KRW 40000 × 0.023 = NT$920，記帳總額 NT$108,015；成人均分正負淨額總和 0。
- [ ] 伴手禮連結景點及轉記帳，刪除景點後關聯解除但帳務保留。
- [ ] JSON 匯出、匯入有效備份及拒絕錯誤資料；CSV 可於 Excel 開啟。
- [ ] 安裝 PWA，首次連網後切換飛航模式並重新開啟，確認本機行程保留。
- [ ] 真機 NAVER App 搜尋、網頁備援及已核對座標的導航。
- [ ] GitHub Pages 子目錄部署、版本更新及既有本機資料保留。
- [ ] V0.2 正式雲端協作驗收（本版未實作）。
