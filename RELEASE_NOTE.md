# TravelBook V0.2.0 — Cloud Collaboration

## New Features
- 新增 Supabase Email 帳號登入／註冊、登入狀態管理。
- 保留 V0.1 本機資料與 JSON 備份；支援建立私人雲端副本及切換模式。
- 新增管理者、編輯者、瀏覽者角色與成員權限管理。
- 支援指定 Email、一次性、7 天有效的邀請連結及撤銷。
- 行程、記帳、伴手禮、準備清單及住宿租車資料使用同一份共享資料。
- 新增 revision 版本衝突防護、草稿下載、約 15 秒輪詢同步。
- 提供 Supabase SQL、完整部署教學、模擬與真實 API 驗收腳本。

## Known Limitations
- 需自行完成 Supabase 設定與真實權限驗收；預設仍是本機模式。
- 雲端整份 JSON 同步，不支援自動合併、離線寫入、照片上傳、Google OAuth。
- 固定 JEJU 2027 日期及 8 位分帳成員；PWA、真機及 Supabase 端測試待執行。
