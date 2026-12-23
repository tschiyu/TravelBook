"""Build the current guide from UI screenshots and poster exports. See tests/v170_browser.py, tests/v400_browser.py and scripts/print-samples.cjs.
Usage: python scripts/generate-guide.py /path/to/current/screenshots
Requires reportlab, Pillow and a CJK TrueType font. TB_GUIDE_FONT can override the font path.
This guide text must be reviewed and updated for each release; do not just change the version.
"""
import os,re,sys
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from xml.sax.saxutils import escape
from PIL import Image
R=Path(__file__).resolve().parents[1]; S=Path(sys.argv[1]); version=re.search(r"const VERSION='([^']+)'",(R/'core.js').read_text()).group(1)
font=os.environ.get('TB_GUIDE_FONT','/usr/share/fonts/truetype/arphic/uming.ttc');pdfmetrics.registerFont(TTFont('TC',font,subfontIndex=0))
pdfmetrics.registerFont(TTFont('TCBold',os.environ.get('TB_GUIDE_BOLD') or font,subfontIndex=0))
pdfmetrics.registerFont(TTFont('Caveat',str(R/'assets/Caveat.ttf')))
W,H=A4; c=canvas.Canvas(str(R/'assets/TravelBook_User_Guide.pdf'),pagesize=A4);c.setTitle(f'TravelBook V{version} User Guide');c.setAuthor('TravelBook');c.setSubject('Illustrated user guide with clickable contents; app screenshots and current travel prints; simulated service data')
ink='#17365E';green='#205DC5';soft='#E6F0FF';muted='#476386';line='#CDDEFA';paper='#F4F8FF';gold='#F7BF4D'
# (title, subtitle, screenshot1, caption1, screenshot2, caption2, detailed steps, caution)
chapters=[
# 01
('開始使用與安裝', '第一次開啟，先決定想怎麼開始。', 'welcome40', '沒有旅程時，選擇建立、登入或匯入。', 'picker30', '已有旅程時，點頂部名稱就能切換。', [
 ('在手機開啟', '用 Safari 或 Chrome 開啟已部署的 TravelBook。iPhone 可從分享選單加入主畫面，Android 可從瀏覽器選單選擇安裝或加入主畫面。'),
 ('建立第一趟旅程', '點「建立新旅程」自行安排。想先試用，按「先逛逛濟州島」。若本機已有這份 Demo，會接著上次的內容開啟。'),
 ('接續已有的旅程', '以前存過本機旅程，就用原本的瀏覽器開啟。換裝置時可以匯入 JSON 備份，或登入帳號選擇雲端旅程。'),
 ('認識導覽', '頂部名稱可切換旅程，磁碟圖示可儲存，＋ 可新增資料，齒輪開啟設定，？ 開啟本手冊。手機底部可切換主要功能。'),
], '手機主畫面捷徑和一般瀏覽器可能使用不同的儲存空間。請從日後常用的入口登入。'),
# 02
('帳號註冊與登入', '使用雲端協作前，先完成 Email 驗證。', 'auth', '在共同編輯頁填寫 Email 與密碼。', 'login30', '在固定裝置登入，共用裝置用完請登出。', [
 ('打開共同編輯', '在開始頁按「登入或註冊」。已有旅程時，點「更多」再選「共同編輯」。若網站未設定 Supabase，請先使用本機旅程。'),
 ('註冊帳號', '填寫能收信的 Email 與密碼，按註冊。若已收到旅伴邀請，請用邀請指定的信箱。'),
 ('完成驗證', '打開信箱，點擊驗證信中的連結。若未收到，先檢查垃圾郵件與收件地址。已驗證的帳號可直接登入。'),
 ('回到常用入口', '在平常使用的 App 或瀏覽器輸入相同帳號和密碼，按「登入」。收到邀請的旅伴可再次開啟邀請連結，確認後加入。'),
], '本機使用可略過註冊。登入後會在這台裝置保留登入狀態。換手機、登出或清除網站資料後，需重新登入。'),
# 03
('忘記密碼與帳號安全', '不需要重新建立旅程，也不需要管理員知道你的密碼', 'reset', '找到忘記密碼，填帳號 Email', 'account', '已登入：找到更改密碼或登出', [
 ('忘記密碼', '共同編輯登入畫面 → 忘記密碼？→ 輸入註冊 Email → 寄送密碼重設信。請勿反覆點擊，寄信服務有頻率限制。'),
 ('重設密碼', '從信件開啟重設連結，輸入並再次確認新密碼（至少 8 字元）。成功後用新密碼登入。連結逾時請重新寄送。'),
 ('已登入時更改', '找到更改密碼，輸入目前密碼及兩次新密碼。儲存後重新登入；原有雲端旅程及權限不因更改密碼而消失。'),
 ('共用裝置', '使用完畢請登出；如需重新登入，先確認是否有未儲存草稿，必要時下載備份。'),
], '重設連結若無法回到 App，請管理者檢查 Supabase Authentication 的 Site URL、Redirect URLs 及郵件設定。'),
# 04
('建立旅程與範本', '範本預填起始條件，儲存前仍可以調整。', 'templates40', '建立示範旅程，已有 Demo 時可直接開啟。', 'new30', '登入後會多出「儲存位置」欄位。', [
 ('選起點', '從開始頁或頂部旅程選單，點「建立新旅程」或「以範本建立」。家庭、日本、韓國與國內小旅行均可修改天數及幣別。'),
 ('選儲存位置', '未登入時儲存在本機。登入且連線時預選「私人雲端旅程」，只想留在這台裝置請改選「這台裝置（本機）」。'),
 ('確認資料', '填旅程名稱、國家、起訖日期及成人與兒童人數。可選封面、我是誰、導航方式及天氣地區。'),
 ('儲存與試用', '儲存後會進入新旅程首頁。濟州島 Demo 留在本機，再選一次會開啟已有的版本。要移除或清理重複項目，請看第 18 章。'),
], '本機旅程與雲端旅程分開儲存。同名旅程仍是不同資料，切換時請看群組、日期及權限。'),
# 05
('封面、天氣與外觀', '照片、城市天氣及裝置外觀各自設定', 'fit21', '首頁更換封面 · 完整顯示', 'weather_city', '在旅遊工具搜尋城市及更新天氣', [
 ('選擇封面', '新增旅程或在首頁按「更換封面」，選擇圖片。預設保留整張圖，若想使用橫幅請選「填滿裁切」。重新構圖請見第 19 章。'),
 ('天氣城市', '旅程設定或更多 → 旅遊工具 → 天氣地區，輸入韓國、濟州等名稱，選擇具體城市並更新。無需手填經緯度。'),
 ('查看封面天氣', '首頁顯示天氣圖示、溫度、城市及資料時間。使用免費 Open-Meteo，目前天氣不是未來旅遊日預報；超出預報範圍不顯示虛構資料。'),
 ('切換外觀', '右上齒輪 → 外觀，選日間、夜間或隨系統。此偏好儲存在各自裝置。'),
], '天氣、地址搜尋及路線資料依外部免費服務可用性而定；手冊中的天氣是模擬資料。'),
# 06
('每日行程與排序', '依抵達時間及下一段交通自動計算停留', 'v410_day', '收藏照片隨行程顯示，停留時間標示自動。', 'v410_editor', '編輯抵達時間時即時預覽自動停留。', [
 ('選擇日期', '底部行程 → 點 DAY 日期。日期列可以左右滑動；桌面可用行程與地圖並排。'),
 ('修改景點', '按編輯設定抵達時間。停留＝下一站抵達－本站抵達－下一段交通。例如 09:00 至 10:30，交通 20 分鐘，停留 70 分鐘。'),
 ('改變順序', '可拖曳或按上下鍵排序。修改抵達時間、交通、順序或取消站點會重新計算。交通以手填優先，否則採已取得的道路估算。'),
 ('刪除或取消', '取消站點不計算。交通或時間不足會提醒；缺少時間、最後一站可手動填寫。跨時區或特殊行程可勾選手動指定。'),
], '原本的抵達時間及手填停留時間會保留，自動計算只更新顯示。'),
# 07
('搜尋景點與收藏', '先查旅程內地點，再查公開地圖。', 'v430-local', '收藏名稱與照片可直接沿用。', 'v440-backup', '手動查詢取得 Nominatim 候選（測試畫面）。', [
 ('直接搜尋', '選日期，按每日行程右上「＋ 搜尋地點」。輸入公開地名、店名、完整門牌或當地語言，預設沿用旅程國家。'),
 ('備援查詢', '先查 Photon。按搜尋且查無結果，或按 Enter 時，可補查一次 Nominatim；自動輸入提示不查備援。須由網站管理者設定端點。'),
 ('選取後加入', '核對名稱、地址、來源，點「地圖」確認，再按「＋ 加入」。收藏沿用原地址、備註及照片；未定位收藏也能先加入。'),
 ('地圖沒有地點', '貼上完整網址或座標，或到地圖選擇，點擊或長按新增自訂圖釘。詳細操作見第 24 章。'),
], 'Nominatim 預設關閉；管理者請依部署說明及 OSMF 使用規範設定共用代理。勿搜尋私人地址。'),
# 08
('地圖、道路與行程流程', '看清整日順序與站間交通，不必逐段手算', 'print_arrival', '同一份地圖資料可畫成旅行圖。航班另列。', 'flow', '流程：時間軸、交通與停留', [
 ('開啟每日地圖', '切換地圖；若尚未載入，按載入實際地圖。圖釘依站點編號，拖曳、縮放、點圖釘看景點。'),
 ('自動補道路', '預設開啟查詢待補道路，僅對已定位的相鄰自駕／步行路段、具編輯權限的當日查詢。每批最多 8 段、節流及失敗冷卻。'),
 ('看懂路線', '實線代表已取得 OSRM 道路，虛線只表示行程順序，非實際道路。手填交通資料優先；可點交通按鈕改方式與時間。'),
 ('流程與航班', '切流程看起點、終點、已知時間。跨國航班不使用開車估算，Demo 按當地時間及時差填 120／135 分鐘。'),
], '公開 OSRM 會收到相鄰座標。若含私人住址，應先停用自動道路；此設定保留在裝置。非即時交通。'),
# 09
('製作插畫旅行圖', '同一份行程可做成每日路線或全程總覽，旅伴用手機就能看圖。', 'print_taiwan', '台灣環島｜用日期色彩對照每天的路線。', 'print_japan', '京都一日｜從第 1 站沿箭頭讀到第 6 站。', [
 ('從每日地圖開始', '在「行程」選一天，切到「地圖」，點「產生旅行圖」。即使沒有先載入實際地圖，也能使用內附素材製圖。'),
 ('切換單日和全程', '日期選單可換天。「全程總覽」會標出每天的代表站點，再按一次回到原先那天。單日圖按編號和箭頭讀，第二排從右往左。'),
 ('核對路線', '實線沿已查到的道路繪製，虛線表示站序。沒有定位的景點會保留在清單，路線在該站中斷。想修正順序，請關閉預覽，到行程用上下箭頭調整。'),
 ('下載清晰的圖片', '按「放大預覽」檢查文字，再按「下載 PNG」儲存這一頁。單日每頁最多 8 站，總覽每頁最多 6 天。有多頁時，請翻到下一頁再下載。'),
], '圖片寬 2160 像素。總覽會縮短過長的站名，密集處會省略部分圖示。分享前請確認行程日期、住宿及私人地點。'),
# 10
('換畫風、插畫與街道', '讓同一份行程呈現不同風格，沒有座標時也能做成有時間表的手帳。', 'print_winter', '雪國小鎮｜以冬季景色襯托芬蘭路線。', 'print_alps', '瑞士山林｜沒有座標，按時間和站序閱讀。', [
 ('選擇畫風', '預設依旅程名稱、當日主題、景點與座標配圖。點「畫風 · 自動選擇」可以改用歐洲古城、山林步道、雪國小鎮、海島田園等 8 種畫風。'),
 ('替換一站的插畫', '點「換插畫」，用選單選一站，再點喜歡的圖。可從 57 張插畫中選擇。要撤銷時，選回該站按「恢復自動」。關閉預覽前請先下載。'),
 ('依資料調整版面', '縮放範圍合適時會畫出海岸。市區以站點和路線為主。全頁都沒有座標時顯示「尚未定位」，插畫按站序排列。補好定位後再開預覽即可重畫。'),
 ('需要街道時再勾選', '勾「疊加街道」會向 OpenFreeMap 查詢目前圖幅，不需金鑰。裝置無法顯示或網路逾時時，會自動使用本機插畫。'),
], '插畫僅供辨認行程，請用實際地圖導航。換圖只套用於這次預覽。若要完全離線，請先連網完成快取，並注意獨立的道路與天氣查詢設定。'),
# 11
('記帳、日期與匯率', '把外幣支出換算成台幣，並附上收據', 'expense_edit', '新增／編輯記帳：日期、匯率、付款人', 'expenses', '消費清單：分類、預算、結算', [
 ('新增支出', '記帳 → ＋記帳，輸入消費項目、日期、分類、付款人、幣別及原幣金額。'),
 ('參考匯率', 'Frankfurter v2 自動取得每日參考值；過去日期用歷史資料、未來日期用最新參考值。台幣固定 1，可更新或手動輸入。'),
 ('關聯與照片', '選日期後只顯示當日行程。可從相簿選收據，儲存時一併加入；既有記帳也可從卡片附加其他圖片。'),
 ('核對再儲存', '確認台幣換算、付款人、分攤及照片後儲存。已儲存匯率不會因未來市場變動而重新計價。'),
], '匯率是每日參考值，不等同刷卡實際匯率。若 API 異常，請自行填入正確匯率。'),
# 12
('分攤、結算與還款', '均分、比例或指定金額，讓家庭帳務可核對', 'split', '分攤區：成員及比例／指定金額操作', 'expenses', '往下查看費用結算與還款紀錄', [
 ('選分攤方式', '編輯記帳 → 找到分攤方式與成員，選均分、比例或指定金額。勾選真正分攤的成員。'),
 ('比例滑桿', '拖動每位成員的權重或輸入數字，例如成人 2、兒童 1。系統依比例分配台幣整數及尾差。'),
 ('指定金額', '拖動或輸入每人台幣金額；加總必須等於消費台幣總額，否則無法儲存。切換模式後請重新核對。'),
 ('結算與還款', '回記帳往下查看費用結算與轉帳、還款紀錄。代墊須指定付款人；還款另存紀錄。個人預算的計算方式見第 26 章。'),
], '刪除有歷史帳務的旅遊成員前，請先決定承接方式或重新分攤，並備份資料。'),
# 13
('伴手禮、購物 DM 與匯率', '記錄商品、購買對象與外幣小計', 'shopping', '購物清單：依對象、購買人、狀態篩選', 'shop_fx', '商品：幣別、估價日期、匯率及台幣小計', [
 ('進購物 DM', '每日景點按購物 DM，或底部伴手禮。可從該地點搜尋商品、官方 DM 或圖片，再手動加入確認過的商品。'),
 ('填商品資料', '名稱、數量、單價、幣別、估價／購買日期與購買人。可選全家、長輩、成人、兒童，或關聯景點。'),
 ('使用匯率', '自動查詢每日參考匯率並顯示台幣小計；可按更新匯率或手動輸入。查不到可留空，不妨礙儲存商品。'),
 ('完成購買', '標記已購買、上傳收據或選照片。直接按建立記帳可帶入商品小計及已儲存匯率，確認後才儲存支出。'),
], '購物清單不會自動列入支出，避免重複計價。商品價格、庫存及參考匯率需自行核對。'),
# 14
('航班、住宿與租車', '集中管理交通和住宿，不必翻找其他 App', 'travel', '交通與住宿：航班與飯店卡片', 'itinerary', '每日行程可安排機場與交通站點', [
 ('航班資料', '更多 → 交通住宿 → 新增航班，填名稱、日期、起迄地、出發抵達時間及行李等備註。可新增多段。'),
 ('住宿資訊', '新增飯店，設定地址、入住、退房與導航連結。可在每日行程另加住宿出發或返回的站點。'),
 ('租車資訊', '新增租車紀錄，填取還車日期、地址及備註；建議確認保險、兒童座椅、駕照及行李空間。'),
 ('核對時間與位置', 'Demo 的台中機場國際航廈、濟州機場及租車點都有定位；航班以當地時間顯示，飛行時間按時差換算，不以道路距離代替。'),
], 'Demo 中接駁預留時間為示範安排，不是實際接駁班次；出發前請以航空公司及租車確認單為準。'),
# 15
('成員行前準備與行李', '全家清單與每個人自己的準備進度', 'prep30', '共用清單和每位成員的完成進度', 'luggage', '旅遊助手：打包、行李及照片收據', [
 ('建立基本清單', '在「更多 → 行前準備 → 全家共用」建立全員基本清單。適用單一成員的事項可切到個人新增，分類選擇見第 25 章。'),
 ('雙向同步', '全家共用勾選會同步至所有使用中成員；個人勾選只更新自己，全家顯示完成數，全員完成才勾選全家項目。'),
 ('個人專屬', '切換個人後可管理自己的事項。管理者／編輯者可協助勾選，瀏覽者只能查看。'),
 ('行李管理', '更多 → 旅遊助手 → 行李管理，選成員及去回程，登錄額度、實際重量及打包狀態。'),
], '行前清單完成不代表已取得入境資格；證件與簽證、航空公司行李規定須另外確認。'),
# 16
('紙本旅遊書與離線小冊', '將行程編排成 A5 或 A4 的旅遊書，出發前列印。', 'v420_options', '旅遊工具：選紙張、風格、章節及照片。', 'v420_preview', '預覽後可按列印／另存 PDF。', [
 ('開啟旅遊書', '首頁 → 旅遊書／小冊，或更多 → 旅遊工具。選 A5 旅遊手帳或 A4，選海洋藍、森林綠、暖沙米。'),
 ('選擇內容', '封面、目錄、行程、交通住宿固定匯出。可選路線示意、行李、美食、伴手禮、筆記；私人照片、旅費總額及自訂電話須另外勾選。'),
 ('預覽與列印', '按預覽旅遊書，在新頁按列印／另存 PDF。列印選相符紙張、100% 比例、背景圖形，關閉額外頁首頁尾。手機可從分享或列印保存 PDF。'),
 ('離線使用', '下載 HTML 旅遊書可離線開啟；原本標準、精簡、圖文離線小冊仍保留。旅途中模式仍可查看今日與下一站、標記完成及快速記帳。'),
], '旅遊書是快照，請妥善保存；無街道底圖，導航及未下載雲端照片需連網。PDF 由瀏覽器產生。'),
# 17
('雲端協作、邀請與權限', '讓家人一起編輯同一趟旅程。', 'account', '在共同編輯管理雲端旅程。', 'picker30', '頂部清單會分開列出本機及雲端旅程。', [
 ('建立私人旅程', '登入後 → 共同編輯 → 將本機資料建立為私人旅程。確認名稱與資料，避免建立重複旅程。'),
 ('邀請家人', '管理者開啟雲端旅程，填邀請 Email、角色，可先指定旅遊成員。產生連結後私下傳給家人。帳號對應詳見第 20 章。'),
 ('接受邀請', '家人開啟連結，以指定且已驗證的 Email 註冊／登入，按接受邀請，再開啟旅程。管理者可管理角色、撤銷邀請。'),
 ('同步與權限', '管理者可管理旅程，編輯者可修改，瀏覽者唯讀。檢查修訂號與同步狀態；衝突時先備份未儲存草稿，再重新同步。'),
], '雲端離線為唯讀。原始附件採私人儲存，請勿分享公開備份或登入資訊。'),
# 18
('備份、更新與移除 Demo', '先備份想留下的內容，再清理這台裝置裡的示範旅程。', 'backup30', '開啟 Demo，在「設定與備份」匯出 JSON。', 'delete30', '點頂部旅程名稱，選「我的旅程」逐筆檢查。', [
 ('備份與匯入', '從「設定與備份 → 資料管理」匯出 JSON。匯回本機會另建旅程。雲端附件需另存，管理者匯入前要確認是否要取代共享內容。'),
 ('移除一份', '在「我的旅程」比對名稱與最後修改時間，再按「移除 Demo」。也可在目前 Demo 的資料管理按「移除本機 Demo」。確認後無法復原。'),
 ('清理重複項目', '有兩份以上原始範例才會顯示清理按鈕。優先保留正在看的原始範例，否則留下最近儲存的一份。已修改的 Demo 會保留。'),
 ('檢查網站更新', '先儲存表單，再到「安裝與更新」檢查網站更新。關閉舊分頁，從平常使用的入口重開，確認版本號。'),
], '只想移除 Demo 時，請保留網站資料。移除最後一趟本機旅程後會回到開始頁，雲端旅程不受影響。資料讀取異常時，請先匯出原始備份。'),
# 19
('封面完整顯示與裁切', '地圖、海報用完整顯示。風景照片想做成橫幅時，再選填滿裁切。', 'fit21', '完整顯示 · 地圖四周都保留', 'fill21', '填滿裁切 · 拖曳圖片決定橫幅範圍', [
 ('選擇圖片', '新增旅程時選取封面，或從首頁按「更換封面」。選擇 JPEG、PNG 或 WebP 圖片，檔案上限 10 MB。'),
 ('確認四個角落', '預設用「完整顯示」。預覽會配合原圖比例，首頁把旅程名稱和天氣排在圖片外。儲存後點圖片或「查看大圖」可放大檢查。'),
 ('需要窄橫幅時', '改選「填滿裁切」。可拖曳圖片或調整縮放、左右及上下位置。某一方向沒有可移動的空間時，滑桿會停用。按「重設裁切」回到置中。'),
 ('日後想改構圖', '在首頁按「更換封面」→「調整目前封面」。新版保留完整構圖。切回「完整顯示」再儲存即可。旅伴可查看完整封面，請勿以裁切隱藏隱私。'),
], '舊版若已把邊緣裁掉，請重新選取原始圖片一次。App 會壓縮封面，請另外保留原始檔。'),
# 20
('帳號對應與本人標記', '同一份旅程中，每人只會在自己的名字旁看到「本人」。', 'roster21', '管理者 · 對應自己與已加入的帳號', 'invite21', '旅伴 · 用指定信箱加入後查看自己的標記', [
 ('只在本機使用', '新增旅程可選「我是誰」。日後到「更多 → 設定與備份 → 旅遊成員」修改，只影響這台裝置的本機旅程。'),
 ('為已加入的帳號設定', '雲端旅程管理者到「旅遊成員 → 帳號對應」，按「更新名單」。找到自己或旅伴的信箱，選擇旅遊成員，按「套用」。'),
 ('邀請時先保留名額', '在「共同編輯」填寫 Email、角色與「對應旅遊成員」，產生連結並私下傳送。對方用同一信箱完成驗證、接受邀請後就會看到標記。'),
 ('需要換人時', '管理者先將原帳號改成「暫不對應」並套用，再指定新帳號。若名額已保留，先撤銷待接受邀請。編輯者與瀏覽者請聯絡管理者修改。'),
], '標記只用來辨認自己，不會改動成員姓名、角色權限或分攤比例。若管理者看不到名單，請確認網站已套用 V2.1.0 的資料庫更新。'),
# 21
('切換旅程與重開首頁', '每次開啟都從上次那一趟的首頁出發。', 'picker30', '點旅程名稱，勾號表示目前這一趟。', 'resume30', '離線時先選本機旅程，也可等待重新連線。', [
 ('開啟下拉清單', '點頂部目前旅程的名稱。清單以「本機旅程」和「雲端旅程」分組。名稱太長時，展開後可查看完整文字及日期。'),
 ('切換或新增', '點目標旅程直接回到它的首頁。要接續規劃另一趟，點「建立新旅程」或「以範本建立」。'),
 ('滑掉 App 再開啟', '正常儲存後，App 會記住最後開啟的旅程。即使關閉前在記帳或行程頁，下次也會先顯示那一趟的首頁。'),
 ('找不到上次那一趟', '先確認帳號和連線，再更新清單。上次的雲端旅程已移除或無權讀取時，可改選其他旅程，不會自動載入示範資料。'),
], '重開雲端旅程需要連線確認最新版本及權限。若已改選本機旅程，網路恢復後仍留在目前旅程。'),
# 22
('手動儲存與保持登入', '辨認儲存成功的訊息，避免把未同步的草稿當成已存檔。', 'save30', '按頂端磁碟圖示，核對儲存位置及時間。', 'login30', '重新開啟時沿用有效登入，直到主動登出。', [
 ('先完成表單', '先按表單底部的「儲存」。頂端磁碟圖示用於再次儲存目前整趟旅程，不會收集尚未送出的欄位。'),
 ('看儲存回覆', '本機旅程顯示「已儲存至本機」。雲端旅程會送到伺服器，收到新版本號才顯示「已儲存至雲端」和 Rev 編號。'),
 ('遇到同步問題', '瀏覽者或離線狀態無法儲存雲端旅程。若出現衝突，先到共同編輯下載未儲存草稿，再重新同步及核對。'),
 ('保持登入', '升級後若原登入已失效，請登入一次。使用同一瀏覽器或同一主畫面 App，憑證有效且網站資料仍在，即可接續使用。'),
], '共用裝置請到共同編輯登出。使用私密瀏覽、重設密碼或登入被撤銷時，可能需要重新登入。'),
# 23
('店名找不到時，改用地址', '以濟州的 Summer’s House 為例，將訂房頁上的門牌帶進旅程。', 'search30', '搜尋英文店名或 14-14, Sinseongmaeul-gil。', 'address30', '用韓文門牌核對地圖與房東提供的位置。', [
 ('從住宿編輯頁開始', '開啟「交通與住宿」，新增或編輯住宿。填好名稱後按「用名稱查」，也可在搜尋欄直接貼上英文路名與門牌。'),
 ('核對韓文地址', '比對 제주특별자치도 제주시 신성마을길 14-14。這筆候選對應到門牌，請以住宿方提供的正確入口為準。'),
 ('開啟其他地圖', '韓國地區可直接開啟 NAVER 或 KakaoMap，也可用 Google 地圖或網頁搜尋。其他國家可先查 Google 地圖與 OpenStreetMap。'),
 ('帶回旅程', '點正確候選並儲存。以後在本趟行程再次搜尋，已定位的住宿也會列入結果。租車、收藏和行程表單同樣可以查地址。'),
], '查無結果時，先移除括號中的房型或宣傳文字。輸入完整公開門牌通常比輸入平台暱稱更容易核對。'),
# 24
('貼上連結或座標與自訂圖釘', '不必找到地圖上的商家，也能直接選取正確位置。', 'pin30', '貼上緯度與經度，直接定位（操作示意）。', 'v440-pin', '地圖點擊或長按後，輸入自訂地點名稱（模擬底圖）。', [
 ('貼入座標或網址', '輸入 24.78, 121.01 或 Google Maps 完整網址。按 Enter 或貼上有效座標可預覽圖釘，完全不查地理編碼 API。'),
 ('確認畫面中心', '含明確地標座標時優先採用地標。只有 @ 緯經度時是待確認地圖中心，請核對實際入口再加入；短連結先開啟並複製座標。'),
 ('自訂圖釘', '每日行程 → 搜尋地點 → 地圖選擇。點擊或長按地圖約半秒，輸入地點名稱，如「民宿停車場入口」。按加入行程或取消，不查反向地址。'),
 ('確認每日路線', '已定位地點加入每日行程後，檢查圖釘、順序及交通。拖曳與縮放地圖不會新增圖釘。'),
], '座標本機解析，地圖顯示及道路估算仍依賴線上圖資；勿將私人位置送往公開服務。'),
]
chapters.extend([
('共用清單與個人分類', '先選準備成員，再決定這個分類要給誰用。', 'prep30', '全家共用一次建立 8 項，所有成員可勾選', 'group30', '個人分類會和全家共用分類一起顯示', [
 ('建立共用事項', '在「更多 → 行前準備」選「全家共用」，點「建立全員基本清單」並確認。證件、行李等 8 項只會建立一份，重按會跳過已存在的項目。'),
 ('新增個人分類', '切到自己的名字，按「＋ 新增」。輸入事項並確認準備成員，在分類選「＋ 建立新分類」，填入「攝影」後儲存。'),
 ('沿用與篩選', '下次新增可直接選「攝影」。清單上方的「清單分類」可篩選事項。個人選單合併自己與全家分類，重複名稱只列一次。'),
 ('確認進度', '全家勾選會一次更新所有使用中成員。個人勾選只更新自己，全家頁會顯示完成的人數。要讓全家都看到新分類，請把事項設為全家共用。'),
], '升級不會自動改寫清單。確認建立全員基本清單後，舊版自動建立且未改寫的同一事項會合併，保留各人進度。自訂內容和改過期限的事項仍會保留。'),
('家庭群組與個人預算', '用一筆晚餐分清楚誰先付款、誰實際負擔。', 'family30', '選用已建立的家庭群組，或直接新增一組', 'budget30', '記帳可切換成員，檢查個人可用金額', [
 ('選擇家庭群組', '在「設定 → 旅遊成員」編輯成員，選「＋ 建立新家庭群組」，輸入「林家」後儲存。下一位成員可直接選「林家」，也能選「未分組」。'),
 ('設定個人預算', '在成員資料填寫台幣預算，或在「記帳 → 個人預算」選人後設定。已對應本人時會優先顯示自己。留白或填 0 即可取消額度。'),
 ('看懂分攤', '假設小林替兩人先付晚餐 1,200 元，兩人均分。小林的實付是 1,200 元，這餐只用掉他 600 元的預算。之後收到還款不會再扣一次。'),
 ('核對剩餘額度', '個人預算 12,000 元，先前已分攤 6,600 元，加上晚餐後為 7,200 元，還剩 4,800 元。未選付款人的費用另列，指定後才計入。'),
], '個人預算和旅程總預算各自設定。雲端旅程的同行成員可看到預算，管理者與編輯者可以修改。請依照需要選擇同行者的權限。'),
('切換與移除行程照片', '相片操作集中在原圖上。移除前先看清楚目前顯示的照片。', 'photo30', '點右下角切換相片，右上角 × 移除目前這張', 'remove30', '移除前會再次確認，本機與雲端處理方式不同', [
 ('新增照片', '打開每日行程，找到要加照片的景點。按「選擇照片 → 上傳私人照片」，選取圖片並儲存。每個景點只顯示一張預覽。'),
 ('切換與放大', '有多張時，點相片右下角的張數切換下一張。點照片可放大。若要指定預設主圖，按「選擇照片」，再點已上傳的相片名稱。'),
 ('移除單張', '先切到想移除的照片，點右上角的 ×。按「取消」可保留，確認後只會移除這一張。若移除主圖，仍有其他照片時會接替顯示。'),
 ('確認檔案去向', '本機照片會從這趟旅程中刪除，手機相簿的原圖不受影響。雲端照片只會解除關聯，仍保留在私人儲存空間。'),
], '瀏覽者可查看與切換照片。新增、指定主圖和移除需有編輯權限。要保留本機旅程中的相片，請先匯出備份。'),
('各國緊急資訊與聯絡人', '依旅程設定顯示當地電話。出發前先核對，並留一份離線備用。', 'help30', '旅遊工具會列出國家、服務類型與來源', 'contact30', '可另存保險、住宿或親友電話與備註', [
 ('填寫旅遊國家', '在旅程設定填寫國家或地區。跨國旅程可填「台灣、日本、韓國」或「TW、JP、KR」。這裡依設定查詢，請先確認人在哪個國家。'),
 ('開啟緊急資訊', '到「更多 → 旅遊工具」或展開「旅途中」的緊急資訊。可按「重新查詢」或開啟官方來源核對。點電話可交給裝置的撥號功能。'),
 ('加入聯絡人', '按「＋ 新增聯絡人」，填寫名稱、電話與備註。海外聯絡電話可寫國碼，分機請另填在備註中。更換目的地後仍保留自訂資料。'),
 ('出發前備份', '線上查詢失敗時會使用內建資料或有效快取。若沒有可核對的號碼，請查當地官方資料後手動補上。下載離線小冊可保留當下的電話。'),
], '雲端自訂聯絡人會分享給同行成員。離線小冊預設不匯出自訂電話，需勾選「包含自訂緊急聯絡人」才會加入。出發前請核對當地官方公告。')
])
chapters.extend([
('藍色手帳與旅程總覽', '從旅程封面查看倒數與天氣，點選當天的卡片即可查看各站安排。', 'home40', '日間模式，在封面下方選擇常用功能。', 'night40', '夜間模式，照片保留原本的色彩。', [
 ('找到旅程', '第一次使用可點「先逛逛濟州島」。已建立旅程時，先按上方旅程名稱，再選要開啟的旅程。首頁會顯示日期、天數和人數。'),
 ('使用四個捷徑', '在封面下方點「每日行程」查看各站。要找航班或飯店就選「交通住宿」。打包時點「行前準備」，拍好照片則可到「旅程相簿」回顧。'),
 ('按日期查看安排', '出發前會列出前七天的卡片。旅途中優先顯示當天。點日期卡片直達該日，或按「查看全部」切換日期。每張卡片會列出前幾站和總站數。'),
 ('查看進度與外觀', '往下滑到「旅程準備」，便能查看打包進度及記帳金額。電腦寬螢幕會將準備區排在右方。右上齒輪可選日間、夜間或隨系統。'),
], '封面顯示的天氣是所選城市的目前觀測資料。手冊中以範例資料示範。若要更換封面或調整裁切，請參閱第 05、19 章。'),
('旅程相簿與每日照片', '相簿會依旅程日期整理照片。在原本的行程或景點管理照片即可。', 'day40', '按該站「選擇照片」加入自己的相片。', 'album40', '示範加入六張照片後，相簿按日分組。', [
 ('為景點加一張照片', '在每日行程找到想記錄的景點，按「選擇照片」再按「上傳私人照片」。挑選檔案，確認預覽後儲存。景點收藏也能加入照片。'),
 ('挑選每日縮圖', '首頁會採用當日第一個有照片且未取消的行程。該站有多張照片時，會優先採用指定主圖。若要更換主圖，請回到該站的「選擇照片」。'),
 ('在相簿查看大圖', '在首頁或「更多」點「旅程相簿」，依序查看自訂封面、每日行程與收藏景點。點縮圖可放大，點「關閉」返回。沒有照片的日期會略過。'),
 ('管理照片', '收藏加入行程會引用原照片，行程仍可新增自己的照片或選主圖。移除收藏或其照片會影響引用該照片的行程；行程獨立照片不受影響。'),
], '畫面中的濟州風景是 AI 示意圖。一般 Demo 不會將這些圖加入相簿或備份。此頁用範例照片示範上傳後的畫面。雲端私人照片需連線及相對應的權限。')
])
N=len(chapters)+2

def rect(x,y,w,h,color,r=0,stroke=None):
 c.setFillColor(HexColor(color));c.setStrokeColor(HexColor(stroke or color));c.roundRect(x,y,w,h,r,fill=1,stroke=int(stroke is not None))
def txt(x,y,s,size=12,color=ink):
 c.setFillColor(HexColor(color));c.setFont('TCBold' if size>=12 else 'TC',size);c.drawString(x,y,s)
def para(x,top,s,w,size=11,leading=15,color=ink):
 p=Paragraph(escape(s),ParagraphStyle('p',fontName='TC',fontSize=size,leading=leading,textColor=HexColor(color),wordWrap='CJK'));_,h=p.wrap(w,1000);p.drawOn(c,x,top-h);return h

def footer(n,back=True):
 c.setStrokeColor(HexColor(line));c.line(32,40,W-32,40);txt(32,23,f'TravelBook V{version}  |  使用指南',9,muted);txt(W-82,23,f'{n:02d} / {N:02d}',9,muted)
 if back:
  txt(W-166,23,'返回目錄',10,green);c.linkRect('', 'contents',(W-170,18,W-117,35),relative=0,thickness=0)

def head(n,k,title,sub):
 rect(0,0,W,H,paper);rect(0,H-9,W,9,green);c.drawImage(str(R/'assets/icon-192.png'),32,H-62,34,34,mask='auto');txt(76,H-45,'TravelBook 旅伴',15,green);txt(W-115,H-45,f'CHAPTER {k:02d}',10,green);txt(32,H-98,title,25);para(32,H-111,sub,W-64,12,16,muted);footer(n)

# Embed the bundled artwork once as compressed PDF image data.
from io import BytesIO
art_buffer=BytesIO()
with Image.open(R/'assets/island.webp') as island:
 island.convert('RGB').save(art_buffer,format='JPEG',quality=90)
art_buffer.seek(0)
cover_demo=ImageReader(art_buffer)
def ui30(name,x,top,w,h):
 c.saveState();c.translate(x,top-h);white='#FFFFFF';pale='#F4F8FF';deep='#143765'
 rect(0,0,w,h,white,12,line)
 def centered(x,y,width,label,size=10,clr=ink):
  c.setFillColor(HexColor(clr));c.setFont('TC',size);c.drawCentredString(x+width/2,y,label)
 def button(x,y,width,label,on=False):
  rect(x,y,width,28,green if on else soft,7)
  centered(x,y+9,width,label,10,white if on else green)
 def box(y,heading,caption='',selected=False):
  rect(14,y,224,44,soft if selected else pale,8,green if selected else line)
  txt(24,y+25,heading,11,green if selected else ink);txt(24,y+9,caption,9,muted)
  if selected:txt(218,y+18,'✓',12,green)
 def tag(y,t):
  txt(15,y,t,9.5,muted)
 def bar(title):
  txt(15,282,title,14,deep);txt(195,284,'操作示意',9,muted)
  c.setStrokeColor(HexColor(line));c.setLineWidth(.7);c.line(14,269,238,269)
 def iconbar():
  c.drawImage(str(R/'assets/icon-192.png'),13,272,25,25,mask='auto')
  rect(44,271,118,27,soft,6);txt(51,280,'濟州家庭旅行',10.4,green)
  c.setLineWidth(1);c.setStrokeColor(HexColor(green));c.line(145,287,149,283);c.line(149,283,153,287)
  rect(168,271,26,27,'#FFF0D5',6);c.setStrokeColor(HexColor(deep));c.setLineWidth(1.3)
  p=c.beginPath();p.moveTo(175,278);p.lineTo(175,291);p.lineTo(184,291);p.lineTo(188,287);p.lineTo(188,278);p.close();c.drawPath(p,stroke=1)
  c.rect(178,278,7,5);c.line(178,287,183,287);txt(202,280,'＋    ?',12,green)
  c.setLineWidth(.7);c.setStrokeColor(HexColor(line));c.line(14,261,238,261)
 if name=='start30':
  bar('TravelBook  旅伴')
  c.saveState();p=c.beginPath();p.roundRect(14,170,224,87,8);c.clipPath(p,stroke=0);iw,ih=cover_demo.getSize()
  c.drawImage(cover_demo,14,213-112*ih/iw,224,224*ih/iw);c.restoreState()
  txt(15,144,'下一站，去哪裡？',16,deep);tag(125,'建立第一趟旅程，和旅伴一起安排每天的去處。')
  button(14,84,224,'＋   建立新旅程',True);button(14,49,224,'以範本建立')
  centered(12,23,228,'登入或註冊     /     匯入本機備份',10,green)
 elif name=='picker30':
  iconbar();txt(15,238,'切換旅程',14,deep);txt(208,239,'更新',10,green)
  tag(215,'雲端旅程    1');box(162,'濟州家庭旅行','2027-04-28 ～ 2027-05-02  ·  管理者',True)
  tag(143,'本機旅程    2');box(92,'大阪自由行','2027-06-06 ～ 2027-06-09');box(43,'台南週末','2027-08-14 ～ 2027-08-15')
  centered(0,19,252,'＋ 建立新旅程     以範本建立     我的旅程',10,green)
 elif name=='template30':
  bar('以範本建立');tag(246,'選擇範本後，可先修改日期、人數與幣別。')
  for i,(name,desc) in enumerate([('家庭自由行','5 天 · 準備清單'),('日本自由行','4 天 · JPY'),('韓國自由行','5 天 · KRW'),('國內小旅行','2 天 · TWD')]):
   bx=14+(i%2)*116;by=176-(i//2)*66
   rect(bx,by,108,58,soft if i==2 else pale,9,green if i==2 else line)
   txt(bx+10,by+34,name,11,green);txt(bx+10,by+14,desc,9.5,muted)
  txt(15,83,'濟州島示範旅程',12,deep);tag(65,'含 5 天行程、記帳與行前準備，儲存在這台裝置。')
  button(14,20,224,'建立本機 Demo')
 elif name=='backup30':
  bar('設定與備份');tag(246,'本機旅程    /    JEJU 2027 · DEMO')
  rect(14,92,224,144,white,9,line);txt(23,217,'資料管理',12,deep)
  txt(23,198,'匯入 JSON 會另建本機旅程，保留原有旅程。',9,muted)
  button(23,155,97,'匯出 JSON',True);button(126,155,103,'匯入 JSON')
  button(23,119,97,'匯出記帳 CSV')
  rect(126,119,103,28,'#FCEFEA',7);centered(126,128,103,'移除本機 Demo',10,'#9D382D')
  txt(23,101,'最後修改   2026/12/16  14:15:26',9,muted)
  rect(14,14,224,70,pale,8,line);txt(23,64,'安裝與更新',11,deep)
  txt(23,35,'APP V'+version,10,green);button(126,26,103,'檢查網站更新')
 elif name=='delete30':
  bar('我的旅程');tag(246,'本機旅程    3')
  rect(14,182,224,54,pale,8)
  txt(23,220,'只清理內容相同的原始 Demo，保留一份。',9.4,muted)
  button(23,187,206,'清理重複 Demo（1）')
  for i,(label,kind,t) in enumerate([('JEJU 2027 · DEMO','原始範例','14:15:26'),('我的濟州行','已修改','13:20:18'),('JEJU 2027 · DEMO','原始範例','12:18:55')]):
   y=127-i*55
   rect(14,y,224,49,soft if i==0 else white,7,green if i==0 else line)
   txt(21,y+33,label,10.2,deep)
   txt(21,y+20,'Demo '+str(i+1)+'  ·  '+kind,9,green if i==1 else muted)
   txt(21,y+7,'最後修改  2026/12/16  '+t,8.3,muted)
   rect(164,y+11,68,27,'#FCEFEA',6);centered(164,y+20,68,'移除 Demo',9.4,'#9D382D')
 elif name=='prep30':
  bar('行前準備')
  button(14,222,80,'全家共用',True);button(99,222,62,'小林');button(166,222,72,'小安')
  tag(196,'清單分類')
  button(14,157,90,'全部分類');button(110,157,128,'建立全員基本清單',True)
  tag(132,'證件')
  box(76,'確認護照或身分證','全家共用     1 / 2 人完成')
  box(23,'確認入境文件／簽證需求','全家共用     2 / 2 人完成',True)
 elif name=='group30':
  bar('待辦事項')
  box(209,'帶相機與充電器','準備成員      小林（本人）')
  tag(185,'分類')
  rect(14,84,224,91,pale,7,line)
  txt(25,153,'證件',10);txt(25,129,'行李',10)
  button(19,89,214,'＋ 建立新分類',True)
  tag(64,'新分類名稱')
  rect(14,20,140,32,white,6,line);txt(24,31,'攝影',11)
  button(164,22,74,'儲存',True)
 elif name=='family30':
  bar('成員')
  box(210,'小安','成人')
  tag(187,'家庭群組')
  rect(14,96,224,82,pale,7,line);txt(25,159,'未分組',10)
  button(19,122,214,'林家',True);txt(25,103,'＋ 建立新家庭群組',10,green)
  tag(76,'個人預算 TWD')
  rect(14,34,135,32,white,6,line);txt(25,45,'8,000',12)
  button(157,36,81,'儲存',True)
 elif name=='budget30':
  bar('個人預算')
  button(14,220,132,'小林（本人）');button(152,220,86,'調整預算',True)
  rect(14,128,224,78,soft,8)
  txt(26,181,'已分攤',10,green);txt(26,151,'$7,200',21,deep)
  txt(137,181,'剩餘可用',10,green);txt(137,151,'$4,800',21,deep)
  rect(15,100,182,8,pale,4,line);rect(15,100,109.2,8,green,4);txt(209,100,'60%',10,green)
  tag(78,'個人預算      $12,000')
  button(14,39,109,'住宿   $6,600');button(129,39,109,'餐飲   $600')
  tag(17,'依照整趟旅程的應分攤金額統計。')
 elif name in ('photo30','remove30'):
  bar('每日行程')
  txt(15,244,'09:30     濟州島海岸散步',13,deep)
  c.saveState();p=c.beginPath();p.roundRect(14,79,224,149,9);c.clipPath(p,stroke=0);iw,ih=cover_demo.getSize()
  scale=max(224/iw,149/ih);c.drawImage(cover_demo,126-iw*scale/2,153.5-ih*scale/2,iw*scale,ih*scale);c.restoreState()
  rect(201,192,30,30,deep,15,white);centered(201,201,30,'×',19,white)
  rect(171,85,60,23,deep,11,white);centered(171,92,60,'1 / 2  ›',11,white)
  if name=='photo30':
   button(14,39,224,'選擇照片')
   tag(17,'點照片放大，點張數切換。')
  else:
   rect(8,16,236,126,white,12,line);txt(21,119,'移除這張照片？',13,deep)
   txt(21,95,'本機圖片會一併刪除。',10,muted)
   button(20,37,96,'取消');rect(126,37,105,28,'#A64236',7)
   centered(126,46,105,'確定',10,white)
 elif name=='help30':
  bar('緊急資訊')
  button(14,221,100,'重新查詢');button(119,221,119,'＋ 新增聯絡人',True)
  txt(15,193,'台灣',13,deep);txt(173,194,'台灣政府 ↗',9,green)
  for i,(label,num) in enumerate([('警察','110'),('消防／救護','119'),('警察','112'),('消防／救護','119')]):
   yy=121 if i<2 else 24;xx=14+(i%2)*115
   rect(xx,yy,109,61,soft,7);txt(xx+12,yy+40,label,10,green);txt(xx+12,yy+10,num,23,deep)
  txt(15,95,'韓國',13,deep);txt(154,96,'韓國觀光公社 ↗',9,green)
 elif name=='contact30':
  bar('緊急聯絡人')
  box(209,'名稱','海外旅遊保險專線')
  box(155,'電話','＋886 2 XXXX XXXX')
  box(101,'備註','24 小時服務，撥通後轉分機')
  button(14,56,80,'取消');button(100,56,138,'儲存',True)
  tag(32,'示意號碼，請依保單填寫實際數字。')
  tag(16,'雲端旅程的同行成員可以看到此聯絡人。')
 elif name=='new30':
  bar('建立新旅程');box(214,'旅程名稱','濟州家庭旅行');box(162,'儲存位置','私人雲端旅程',True)
  box(110,'封面圖片','選擇照片  ·  完整顯示');box(58,'出發日期                         返回日期','2027-04-28                     2027-05-02')
  button(14,16,70,'取消');button(92,16,146,'儲存',True)
 elif name=='login30':
  bar('共同編輯');box(211,'Email','me@example.test');box(160,'密碼','•  •  •  •  •  •  •  •')
  button(14,120,108,'登入',True);button(130,120,108,'註冊')
  tag(100,'此裝置預設保持登入。');tag(83,'使用共用裝置時，記得在離開前登出。')
  rect(14,18,224,48,pale,8);txt(22,45,'已登入',10,green);txt(22,30,'me@example.test',9.5,ink)
  button(168,28,61,'登出')
 elif name=='resume30':
  iconbar();rect(14,37,224,203,pale,10,line)
  c.setStrokeColor(HexColor(green));c.setLineWidth(1.5)
  for rad in [8,16,24]:c.arc(126-rad,180-rad,126+rad,180+rad,46,88)
  c.line(110,207,143,176);centered(14,154,224,'上次的雲端旅程尚未開啟',13,deep)
  centered(14,132,224,'目前離線，連上網路後會自動再試。',10,muted)
  button(28,90,196,'再試一次',True);button(28,56,196,'選擇其他旅程')
  centered(14,17,224,'網路恢復後，重新確認旅程權限。',9,muted)
 elif name=='save30':
  iconbar();txt(15,235,'儲存目前旅程',13,deep);tag(211,'本機旅程')
  rect(14,166,224,35,deep,8);centered(14,179,224,'已儲存至本機   ·   14:03',11,white)
  tag(144,'雲端旅程');rect(14,99,224,35,deep,8);centered(14,112,224,'已儲存至雲端  ·  Rev 9  ·  14:05',11,white)
  box(30,'有未儲存的草稿？','先下載草稿，再確認同步狀態。')
 elif name in ('search30','address30','pin30','short30'):
  bar('地點搜尋與定位')
  value={'search30':"Summer's House",'address30':'14-14, Sinseongmaeul-gil','pin30':'33.4948988, 126.4893983','short30':'https://maps.app.goo.gl/…'}[name]
  box(212,'名稱、地址、地圖網址或座標',value)
  tag(193,'區域     韓國');button(14,152,105,'搜尋地點',True);button(127,152,111,'清除定位')
  if name=='short30':
   para(15,135,'這個連結沒有可辨識的地標座標。請先開啟地圖，長按正確位置，再複製座標或貼上門牌。',221,10,15,muted)
   button(14,57,224,'保留地圖連結');tag(29,'保留連結後仍需補上位置，才能估算距離。')
  elif name=='pin30':
   box(91,'33.4948988, 126.4893983','貼上的座標 · 請核對位置',True)
   button(14,47,90,'地圖');button(112,47,126,'＋ 加入',True);tag(22,'輸入自訂名稱，儲存後開啟每日地圖。')
  else:
   rect(14,69,224,72,soft,8);txt(23,121,"Summer’s House",12,deep)
   txt(23,105,'濟州市門牌 · 請核對入口',9,green);txt(23,88,'제주특별자치도 제주시 신성마을길 14-14',9.4,ink)
   tag(51,'也可開啟外部搜尋')
   for i,t in enumerate(['NAVER 地圖','KakaoMap','Google 地圖']):
    rect(14+i*76,12,71,28,pale,6,line);centered(14+i*76,21,71,t,9.5,green)
 else:raise ValueError(name)
 c.restoreState()


def diagram(name,x,top,w,h):
 c.saveState();c.translate(x,top-h);white='#FFFFFF'
 rect(0,0,w,h,white,12,line)
 def pill(x,y,width,label,active=False):
  rect(x,y,width,26,green if active else soft,6)
  c.setFillColor(HexColor(white if active else green));c.setFont('TC',10);c.drawCentredString(x+width/2,y+9,label)
 def field(y,label,value):
  txt(15,y+35,label,10,muted);rect(14,y,224,28,'#F4F8FF',5,line);txt(22,y+9,value,11)
  if label not in ('邀請 Email','旅程名稱','封面圖片'):
   c.setStrokeColor(HexColor(green));c.setLineWidth(1.1);c.line(218,y+16,222,y+12);c.line(222,y+12,226,y+16)
 def banner(y,first,second):
  rect(14,y,224,48,soft,6);txt(23,y+29,first,10,green);txt(23,y+11,second,11,ink)
 title={'fit21':'更換首頁封面','fill21':'更換首頁封面','newtrip21':'新增旅程','roster21':'帳號對應','invite21':'邀請旅伴'}[name]
 txt(15,281,title,14,green);txt(193,283,'操作示意',10,muted)
 c.setLineWidth(.6);c.setStrokeColor(HexColor(line));c.line(14,269,238,269)
 if name in ('fit21','fill21'):
  fit=name=='fit21'
  art=cover_demo
  iw,ih=art.getSize();height=224*ih/iw if fit else 224/2.4;bottom=255-height
  c.saveState();p=c.beginPath();p.rect(14,bottom,224,height);c.clipPath(p,stroke=0)
  c.drawImage(art,14,bottom+(height-224*ih/iw)/2,224,224*ih/iw)
  c.restoreState()
  pill(14,bottom-35,108,'完整顯示',fit);pill(130,bottom-35,108,'填滿裁切',not fit)
  if fit:txt(15,49,'保留整張圖片，標題與天氣排在圖片外。',10,muted)
  else:
   for i,(label,progress) in enumerate([('縮放',0),('左右位置',.5),('上下位置',.5)]):
    yy=105-i*19;txt(14,yy,label,9,muted);rect(61,yy+3,133,3,line,1)
    c.setFillColor(HexColor(green if i!=1 else muted));c.circle(61+progress*133,yy+4.5,4.2,stroke=0,fill=1)
    txt(207,yy,'100%' if i==0 else '50%',9,muted)
   txt(15,46,'重設裁切',9,green)
  pill(14,11,64,'取消');pill(86,11,152,'儲存',True)
 elif name=='newtrip21':
  field(216,'旅程名稱','濟州島五日遊')
  field(157,'封面圖片','濟州島地圖.webp')
  pill(14,118,108,'完整顯示',True);pill(130,118,108,'填滿裁切')
  field(55,'我是誰（選填）','成人 1')
  pill(14,13,224,'儲存',True)
 elif name=='roster21':
  pill(14,233,83,'更新名單')
  for i,(role,mail,who) in enumerate([('管理者  ·  我的帳號','me@example.com','成人 1（本人）'),('瀏覽者','family@example.com','成人 2')]):
   y=155-88*i;txt(15,y+52,role,9,muted);txt(15,y+34,mail,11)
   rect(14,y,153,26,paper,6,line);txt(22,y+8,who,11,green)
   c.setStrokeColor(HexColor(green));c.setLineWidth(1.1);c.line(148,y+15,152,y+11);c.line(152,y+11,156,y+15)
   pill(174,y,64,'套用',True)
  rect(14,14,224,37,'#FCF3E2',6);txt(22,28,'待接受  ·  guest@example.com  →  成人 3',9,'#855427')
 else:
  field(217,'邀請 Email','family@example.com')
  field(159,'角色','瀏覽者')
  field(101,'對應旅遊成員（選填）','成人 2')
  pill(14,66,224,'產生邀請連結',True)
  banner(10,'對方接受邀請後，會看到','成人 1     /     成人 2（本人）')
 c.restoreState()


def shot(name,caption,x,top,w,h,caption_color=muted):
 if name.endswith('30'):
  ui30(name,x,top,w,h)
  para(x,top-h-11,caption,w,10,13,caption_color)
  return
 if name in ('fit21','fill21','newtrip21','roster21','invite21'):
  diagram(name,x,top,w,h)
  para(x,top-h-11,caption,w,10,13,caption_color)
  return
 src=S/(name+'.png');src=src.with_suffix('.jpg') if name.startswith('print_') and src.with_suffix('.jpg').is_file() and (not src.exists() or src.with_suffix('.jpg').stat().st_mtime>=src.stat().st_mtime) else src
 im=ImageReader(str(src));iw,ih=im.getSize();scale=min(w/iw,h/ih);dw,dh=iw*scale,ih*scale;xx=x+(w-dw)/2;yy=top-dh
 rect(xx-4,yy-4,dw+8,dh+8,'#FFFFFF',8,line);c.drawImage(im,xx,yy,dw,dh);para(x,top-h-11,caption,w,10,13,caption_color)

def step(n,title,body,y):
 c.setFillColor(HexColor(green));c.circle(43,y-8,10,fill=1,stroke=0);c.setFont('Helvetica-Bold',10);c.setFillColor(HexColor('#FFFFFF'));c.drawCentredString(43,y-11,str(n));txt(61,y-11,title,12,green);h=para(61,y-18,body,W-96,10.5,14);return y-max(42,h+23)

# Cover
rect(0,0,W,H,paper);c.bookmarkPage('cover');c.addOutlineEntry('封面','cover',0,False)
def center(x,y,s,font,size,color):
 c.setFillColor(HexColor(color));c.setFont(font,size);c.drawCentredString(x,y,s)
def mobile(name,mid,top,width,label,anchor):
 im=ImageReader(str(S/(name+'.png')));iw,ih=im.getSize();height=width*ih/iw;left=mid-width/2;bottom=top-height
 rect(left-8,bottom-12,width+16,height+17,'#D8E6FA',17)
 rect(left-8,bottom-8,width+16,height+16,'#FFFFFF',17,line)
 c.saveState();clip=c.beginPath();clip.roundRect(left,bottom,width,height,10);c.clipPath(clip,stroke=0)
 c.drawImage(im,left,bottom,width,height);c.restoreState()
 center(mid,bottom-37,label,'TCBold',12,ink)
 c.linkRect('',anchor,(left-8,bottom-44,left+width+8,top+8),relative=0,thickness=0)
rect(0,H-9,W,9,green)
c.drawImage(str(R/'assets/icon-192.png'),42,H-93,54,54,mask='auto')
c.setFillColor(HexColor(green));c.setFont('Caveat',40);c.drawString(107,H-81,'TravelBook')
rect(W-139,H-80,95,30,'#FFE28B',15);center(W-91.5,H-70,'V'+version,'Helvetica-Bold',13,ink)
txt(42,H-144,'旅伴使用手冊',31)
txt(43,H-174,'從規劃第一天的行程，到把旅途照片收進相簿。',14,muted)
mobile('welcome40',166,H-217,207,'建立旅程   /   第 01 章','ch1')
mobile('home40',W-166,H-217,207,'旅程總覽   /   第 29 章','ch29')
rect(43,48,W-86,47,green,12);center(W/2,66,'開啟目錄     ·     30 個圖解章節','TCBold',15,'#FFFFFF')
c.linkRect('','contents',(43,48,W-43,95),relative=0,thickness=0)
center(W/2,25,'本手冊以濟州島示範旅程說明，風景圖為 AI 示意。','TC',9,muted);c.showPage()
# Contents
rect(0,0,W,H,paper);rect(0,H-9,W,9,green);c.bookmarkPage('contents');c.addOutlineEntry('章節目錄','contents',0,False);txt(32,H-53,'章節目錄',29,green);para(32,H-68,'點選章節即可跳轉。每頁右下可「返回目錄」，也可使用 PDF 閱讀器的書籤。',W-64,12,17,muted)
for i,item in enumerate(chapters):
 col=i//15; row=i%15;x=32+col*(W/2-8);y=H-103-row*43;w=W/2-40
 rect(x,y-40,w,38,soft if i>=28 else '#FFFFFF',8,line);txt(x+11,y-26,f'{i+1:02d}',12,green);txt(x+36,y-26,item[0],11,ink);txt(x+w-27,y-25,f'{i+3:02d}',10,muted);c.linkRect('',f'ch{i+1}',(x,y-40,x+w,y-2),relative=0,thickness=0)
para(32,75,'第 16 章介紹 A5 紙本旅遊書與離線匯出。圖中帳號、金額及服務回應皆為範例，部分畫面為簡化的操作示意圖。',W-64,10,13,muted);footer(2,False);c.showPage()
# Chapters
for k,(title,sub,p1,cap1,p2,cap2,steps,tip) in enumerate(chapters,1):
 c.bookmarkPage(f'ch{k}');c.addOutlineEntry(f'{k:02d} {title}',f'ch{k}',0,False);head(k+2,k,title,sub);top=H-140
 shot(p1,cap1,34,top,252,309);shot(p2,cap2,309,top,252,309)
 y=top-345
 if k in (9,10):
  row=['行程','地圖','產生旅行圖','全程總覽','下載 PNG'] if k==9 else ['畫風','換插畫','選擇站點','點選插畫','下載 PNG']
  for n,label in enumerate(row):
   x=32+109*n
   rect(x,y-21,94,23,green if n==4 else soft,7)
   c.setFont('TC',10);c.setFillColor(HexColor('#FFFFFF' if n==4 else green));c.drawCentredString(x+47,y-13,label)
   if n<4:
    c.setLineWidth(1); c.setStrokeColor(HexColor(green));c.line(x+97,y-9,x+105,y-9);c.line(x+102,y-6,x+105,y-9);c.line(x+102,y-12,x+105,y-9)
  y-=32
 for j,(st,body) in enumerate(steps,1):y=step(j,st,body,y)
 # Bottom tip; keep page footer clear. Dynamic layout sanity check.
 if y<98: raise RuntimeError(f'Chapter {k} overflow {y}')
 rect(32,49,W-64,49,soft,8);h=para(43,91,tip,W-86,10,13,green)
 if h>42: raise RuntimeError(f'Chapter {k} note overflow')
 c.showPage()
c.save()
print(f'Created {N}-page V{version} PDF with {len(chapters)} chapter links and page bookmarks.')
