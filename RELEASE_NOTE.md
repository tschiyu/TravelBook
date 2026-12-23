# TravelBook V4.4.0｜地址備援、直接定位、自訂圖釘

## 新增
- Photon 查無地點且手動搜尋，或 Enter，使用一次已設定的 Nominatim 備援，合併並排序結果；來源及 OSM 署名。
- Nominatim 預設關閉，支援可切換的相容端點，附 Python 單實例節流／快取代理及部署說明。公共 API 不做 autocomplete；代理帶自訂 User-Agent 及操作者聯絡方式。
- 支援 Google Maps 完整連結、@ 緯經度及直接座標；地標座標優先，畫面中心候選必須核對、不當成已驗證地標。短網址仍需先開啟。
- 地圖任意處點擊／長按、輸入自訂名稱即可加入行程；拖曳不新增，取消不儲存。
- 保留 V4.3 地點搜尋、V4.2 旅遊書、V4.1 收藏照片與停留時間等功能。

## 更新
沿用 GitHub Pages + PWA + Supabase，Migration 不變，無需改 DB。先備份重要旅程與附件，解壓後執行 update.bat，確認 APP V4.4.0。Nominatim 備援需要操作者設定自己的端點；代理未對外部署。其餘功能無需新增金鑰。
