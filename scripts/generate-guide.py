"""Build the current guide from UI screenshots and poster exports. See tests/v170_browser.py and scripts/print-samples.cjs.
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
W,H=A4; c=canvas.Canvas(str(R/'assets/TravelBook_User_Guide.pdf'),pagesize=A4);c.setTitle(f'TravelBook V{version} User Guide');c.setAuthor('TravelBook');c.setSubject('Illustrated user guide with clickable contents; app screenshots and current travel prints; simulated service data')
ink='#18363A';green='#1C6258';soft='#E7F1EE';muted='#52636E';line='#D4E0DC';paper='#F7FAF8';gold='#C68A35'
# (title, subtitle, screenshot1, caption1, screenshot2, caption2, detailed steps, caution)
chapters=[
('開始使用與安裝','從手機主畫面開始，認識頂部與底部導覽','home','首頁：目前旅程、天氣與每日入口','library','我的旅程：切換、建立或複製',[
('開啟網站','Safari 或 Chrome 開啟 tschiyu.github.io/TravelBook/。iPhone 點分享、加入主畫面；Android 點選單、安裝或加入主畫面（視裝置支援）。'),('認識導覽','頂部旅程名稱切換旅程，＋快速新增，齒輪進設定，？開啟本手冊。底部可直達首頁、行程、記帳、伴手禮、更多。'),('先試用 Demo','沒有本機資料時會顯示 JEJU 2027 · DEMO。點日期進入每日行程；示範時間、匯率及費用不是實際訂位。'),('選擇使用方式','本機不需帳號，資料只在裝置內。若要與家人同步，請先註冊登入並建立私人雲端旅程。')],'不要將個人備份或密碼放到公開 GitHub。離線可查看已有本機資料，但外部地圖與同步需網路。'),
('帳號註冊與登入','建立家庭共享旅程前，先完成 Email 驗證','auth','共同編輯：Email、密碼及註冊按鈕','account','登入後：可建立私人雲端旅程',[
('找到共同編輯','底部「更多」→ 共同編輯（設定也有入口）。若顯示尚未連接 Supabase，請管理者先依部署教學完成網站設定。'),('註冊帳號','輸入可收信的 Email 與至少 8 字元密碼，按「註冊」。使用家人邀請時必須與邀請指定的 Email 一致。'),('驗證信箱','開啟驗證信中的連結，回到 TravelBook。未收到信時檢查垃圾郵件、Email 是否正確，或稍後再試。'),('登入與確認','回共同編輯，用同一 Email、密碼按登入；畫面出現帳號及雲端旅程列表後才算登入完成。')],'畫面中的 demo@example.test 是虛構測試帳號。註冊、驗證與登入需正式 Supabase；本手冊未使用真實帳號。'),
('忘記密碼與帳號安全','不需要重新建立旅程，也不需要管理員知道你的密碼','reset','找到忘記密碼，填帳號 Email','account','已登入：找到更改密碼或登出',[
('忘記密碼','共同編輯登入畫面 → 忘記密碼？→ 輸入註冊 Email → 寄送密碼重設信。請勿反覆點擊，寄信服務有頻率限制。'),('重設密碼','從信件開啟重設連結，輸入並再次確認新密碼（至少 8 字元）。成功後用新密碼登入。連結逾時請重新寄送。'),('已登入時更改','找到更改密碼，輸入目前密碼及兩次新密碼。儲存後重新登入；原有雲端旅程及權限不因更改密碼而消失。'),('共用裝置','使用完畢請登出；如需重新登入，先確認是否有未儲存草稿，必要時下載備份。')],'重設連結若無法回到 App，請管理者檢查 Supabase Authentication 的 Site URL、Redirect URLs 及郵件設定。'),
('建立旅程與範本','依目的地、日期及成員建立一個獨立旅程','library','我的旅程：空白旅程、四種範本','newtrip21','設定封面與選擇自己的身分',[
('新增或選範本','點頂部旅程名稱 → 我的旅程 → 空白旅程，或選家庭、日本、韓國、國內小旅行範本。範本的天數與幣別都可改。'),('輸入基本資料','填名稱、國家、起訖日期、成人與兒童人數、幣別及導航方式。可在「我是誰」選自己的名字，未選時不會自動指定。'),('確認後儲存','目前本機旅程如有重要資料先匯出 JSON；建立新旅程可能切換本機內容。不要把 Demo 當作正式訂位。'),('複製與封存','我的旅程可快速複製行程與收藏。帳務、購物、私人附件與共享權限不隨複製帶入。雲端旅程可由管理者管理。')],'雲端旅程與本機資料是不同的資料來源。頂部旅程名稱及共同編輯狀態是確認目前旅程的依據。'),
('封面、天氣與外觀','照片、城市天氣及裝置外觀各自設定','fit21','首頁更換封面 · 完整顯示','weather_city','旅遊工具：搜尋城市及更新天氣',[
('選擇封面','新增旅程或在首頁按「更換封面」，選擇圖片。預設保留整張圖，若想使用橫幅請選「填滿裁切」。重新構圖請見第 19 章。'),('天氣城市','旅程設定或更多 → 旅遊工具 → 天氣地區，輸入韓國、濟州等名稱，選擇具體城市並更新。無需手填經緯度。'),('查看封面天氣','首頁顯示天氣圖示、溫度、城市及資料時間。使用免費 Open-Meteo，目前天氣不是未來旅遊日預報；超出預報範圍不顯示虛構資料。'),('切換外觀','右上齒輪 → 外觀，選日間、夜間或隨系統。此偏好儲存在各自裝置。')],'天氣、地址搜尋及路線資料依外部免費服務可用性而定；手冊中的天氣是模擬資料。'),
('每日行程與排序','直接查看每一天、快速調整站點順序','card_light','行程：名稱左側星號、直接操作與上下移動','place_edit','編輯：欄位分組預設展開',[
('選擇日期','底部行程 → 點 DAY 日期。日期列可以左右滑動；桌面可用行程與地圖並排。'),('修改景點','點名稱進詳情；按編輯可改時間、分類、停留。星號在名稱左邊，點擊即可收藏；照片選擇及所有操作直接顯示。'),('改變順序','直接使用卡片上的向上／向下按鈕，或拖曳排序。首站／末站不適用的方向按鈕停用；受影響的道路會重新判斷。'),('刪除或取消','按 × 再確認刪除。相關記帳及商品不會被連帶刪除；若只是暫時不去，可改狀態為取消。')],'已填寫的預約時間不會因排序被自動改寫，請自行核對停留及交通時間。'),
('搜尋景點與收藏','用中文、英文或當地名稱，直接帶入位置','fab','右下＋：地圖、區域搜尋、收藏','places','收藏：投票、定位與加入行程',[
('從地圖選擇','行程右下＋ → 從地圖選擇。載入地圖、移動區域、搜尋公開景點或點選位置，選結果加入當日。'),('選區域搜尋','輸入關鍵字與區域，例如「史努比」及「韓國」。系統會嘗試 Snoopy Garden、韓文等別名，並顯示地址候選。'),('從收藏選擇','選收藏後直接加入本日，保留已有名稱、地址、位置及停留資料。收藏頁可投票、查看或編輯；點亮星號代表全家收藏，取消須確認。'),('定位既有景點','編輯行程 → 搜尋地點；選正確候選後儲存。若查不到，換當地名稱、地圖選點或先保留名稱。')],'Photon／百科資料不是完整商家資料庫。搜尋只使用公開景點名稱，請勿輸入私人住址。'),
('地圖、道路與行程流程','看清整日順序與站間交通，不必逐段手算','print_arrival','同一份地圖資料可畫成旅行圖。航班另列。','flow','流程：時間軸、交通與停留',[
('開啟每日地圖','切換地圖；若尚未載入，按載入實際地圖。圖釘依站點編號，拖曳、縮放、點圖釘看景點。'),('自動補道路','預設開啟查詢待補道路，僅對已定位的相鄰自駕／步行路段、具編輯權限的當日查詢。每批最多 8 段、節流及失敗冷卻。'),('看懂路線','實線代表已取得 OSRM 道路，虛線只表示行程順序，非實際道路。手填交通資料優先；可點交通按鈕改方式與時間。'),('流程與航班','切流程看起點、終點、已知時間。跨國航班不使用開車估算，Demo 按當地時間及時差填 120／135 分鐘。')],'公開 OSRM 會收到相鄰座標。若含私人住址，應先停用自動道路；此設定保留在裝置。非即時交通。'),
('製作插畫旅行圖','同一份行程可做成每日路線或全程總覽，旅伴用手機就能看圖。','print_taiwan','台灣環島｜用日期色彩對照每天的路線。','print_japan','京都一日｜從第 1 站沿箭頭讀到第 6 站。',[
('從每日地圖開始','在「行程」選一天，切到「地圖」，點「產生旅行圖」。即使沒有先載入實際地圖，也能使用內附素材製圖。'),
('切換單日和全程','日期選單可換天。「全程總覽」會標出每天的代表站點，再按一次回到原先那天。單日圖按編號和箭頭讀，第二排從右往左。'),
('核對路線','實線沿已查到的道路繪製，虛線表示站序。沒有定位的景點會保留在清單，路線在該站中斷。想修正順序，請關閉預覽，到行程用上下箭頭調整。'),
('下載清晰的圖片','按「放大預覽」檢查文字，再按「下載 PNG」儲存這一頁。單日每頁最多 8 站，總覽每頁最多 6 天。有多頁時，請翻到下一頁再下載。')],
'圖片寬 2160 像素。總覽會縮短過長的站名，密集處會省略部分圖示。分享前請確認行程日期、住宿及私人地點。'),
('換畫風、插畫與街道','讓同一份行程呈現不同風格，沒有座標時也能做成有時間表的手帳。','print_winter','雪國小鎮｜以冬季景色襯托芬蘭路線。','print_alps','瑞士山林｜沒有座標，按時間和站序閱讀。',[
('選擇畫風','預設依旅程名稱、當日主題、景點與座標配圖。點「畫風 · 自動選擇」可以改用歐洲古城、山林步道、雪國小鎮、海島田園等 8 種畫風。'),
('替換一站的插畫','點「換插畫」，用選單選一站，再點喜歡的圖。可從 57 張插畫中選擇。要撤銷時，選回該站按「恢復自動」。關閉預覽前請先下載。'),
('依資料調整版面','縮放範圍合適時會畫出海岸。市區以站點和路線為主。全頁都沒有座標時顯示「尚未定位」，插畫按站序排列。補好定位後再開預覽即可重畫。'),
('需要街道時再勾選','勾「疊加街道」會向 OpenFreeMap 查詢目前圖幅，不需金鑰。裝置無法顯示或網路逾時時，會自動使用本機插畫。')],
'插畫僅供辨認行程，請用實際地圖導航。換圖只套用於這次預覽。若要完全離線，請先連網完成快取，並注意獨立的道路與天氣查詢設定。'),
('記帳、日期與匯率','把外幣支出換算成台幣，並附上收據','expense_edit','新增／編輯記帳：日期、匯率、付款人','expenses','消費清單：分類、預算、結算',[
('新增支出','記帳 → ＋記帳，輸入消費項目、日期、分類、付款人、幣別及原幣金額。'),('參考匯率','Frankfurter v2 自動取得每日參考值；過去日期用歷史資料、未來日期用最新參考值。台幣固定 1，可更新或手動輸入。'),('關聯與照片','選日期後只顯示當日行程。可從相簿選收據，儲存時一併加入；既有記帳也可從卡片附加其他圖片。'),('核對再儲存','確認台幣換算、付款人、分攤及照片後儲存。已儲存匯率不會因未來市場變動而重新計價。')],'匯率是每日參考值，不等同刷卡實際匯率。若 API 異常，請自行填入正確匯率。'),
('分攤、結算與還款','均分、比例或指定金額，讓家庭帳務可核對','split','分攤區：成員及比例／指定金額操作','expenses','往下查看費用結算與還款紀錄',[
('選分攤方式','編輯記帳 → 找到分攤方式與成員，選均分、比例或指定金額。勾選真正分攤的成員。'),('比例滑桿','拖動每位成員的權重或輸入數字，例如成人 2、兒童 1。系統依比例分配台幣整數及尾差。'),('指定金額','拖動或輸入每人台幣金額；加總必須等於消費台幣總額，否則無法儲存。切換模式後請重新核對。'),('結算與還款','回記帳往下查看費用結算與轉帳、還款紀錄。代墊須指定付款人；還款另存為紀錄，不是新的消費。可匯出 CSV。')],'刪除有歷史帳務的旅遊成員前，請先決定承接方式或重新分攤，並備份資料。'),
('伴手禮、購物 DM 與匯率','記錄商品、購買對象與外幣小計','shopping','購物清單：依對象、購買人、狀態篩選','shop_fx','商品：幣別、估價日期、匯率及台幣小計',[
('進購物 DM','每日景點按購物 DM，或底部伴手禮。可從該地點搜尋商品、官方 DM 或圖片，再手動加入確認過的商品。'),('填商品資料','名稱、數量、單價、幣別、估價／購買日期與購買人。可選全家、長輩、成人、兒童，或關聯景點。'),('使用匯率','自動查詢每日參考匯率並顯示台幣小計；可按更新匯率或手動輸入。查不到可留空，不妨礙儲存商品。'),('完成購買','標記已購買、上傳收據或選照片。直接按建立記帳可帶入商品小計及已儲存匯率，確認後才儲存支出。')],'購物清單不會自動列入支出，避免重複計價。商品價格、庫存及參考匯率需自行核對。'),
('航班、住宿與租車','集中管理交通和住宿，不必翻找其他 App','travel','交通與住宿：航班與飯店卡片','itinerary','每日行程可安排機場與交通站點',[
('航班資料','更多 → 交通住宿 → 新增航班，填名稱、日期、起迄地、出發抵達時間及行李等備註。可新增多段。'),('住宿資訊','新增飯店，設定地址、入住、退房與導航連結。可在每日行程另加住宿出發或返回的站點。'),('租車資訊','新增租車紀錄，填取還車日期、地址及備註；建議確認保險、兒童座椅、駕照及行李空間。'),('核對時間與位置','Demo 的台中機場國際航廈、濟州機場及租車點都有定位；航班以當地時間顯示，飛行時間按時差換算，不以道路距離代替。')],'Demo 中接駁預留時間為示範安排，不是實際接駁班次；出發前請以航空公司及租車確認單為準。'),
('成員行前準備與行李','全家清單與每個人自己的準備進度','prep','行前準備：全家／每位成員','luggage','旅遊助手：打包、行李及照片收據',[
('建立基本清單','更多 → 行前準備，使用全員基本清單或個人基本清單；也可新增事項、期限及負責人，已有項目會跳過。'),('雙向同步','全家共用勾選會同步至所有使用中成員；個人勾選只更新自己，全家顯示完成數，全員完成才勾選全家項目。'),('個人專屬','切換個人後可管理自己的事項。管理者／編輯者可協助勾選，瀏覽者只能查看。'),('行李管理','更多 → 旅遊助手 → 行李管理，選成員及去回程，登錄額度、實際重量及打包狀態。')],'行前清單完成不代表已取得入境資格；證件與簽證、航空公司行李規定須另外確認。'),
('旅途中與離線小冊','出發後只看當天、下一站與重要資訊','ontrip','旅途中：下一站、進度及快速記帳','tools','旅遊工具：離線小冊版型及匯出',[
('切換旅途中','首頁 → 旅途中模式，系統依日期選擇當日，亦可手動預覽其他天。用日期卡片切換。'),('查看下一站','按導航前往，亦可快速記帳、開購物 DM。點完成此站切到下一個；個人完成進度是當次工作階段暫存。'),('下載小冊','更多 → 旅遊工具 → 離線旅遊小冊／PDF。選標準、精簡或圖文版。若勾選封面，會沿用完整顯示或橫幅裁切設定。'),('列印與保存','下載 HTML 可離線開啟；使用列印版可另存 PDF。小冊含每日行程、交通住宿及導航連結，不含私人帳務收據。')],'請出發前先下載小冊；外部導航、地圖及尚未下載的私人附件需要網路。'),
('雲端協作、邀請與權限','在同一份私人旅程共同編輯，而不是交換多份檔案','account','登入後：建立私人雲端旅程','library','我的旅程：選取及開啟雲端旅程',[
('建立私人旅程','登入後 → 共同編輯 → 將本機資料建立為私人旅程。確認名稱與資料，避免建立重複旅程。'),('邀請家人','管理者開啟雲端旅程，填邀請 Email、角色，可先指定旅遊成員。產生連結後私下傳給家人。帳號對應詳見第 20 章。'),('接受邀請','家人開啟連結，以指定且已驗證的 Email 註冊／登入，按接受邀請，再開啟旅程。管理者可管理角色、撤銷邀請。'),('同步與權限','管理者可管理旅程，編輯者可修改，瀏覽者唯讀。檢查修訂號與同步狀態；衝突時先備份未儲存草稿，再重新同步。')],'雲端離線為唯讀。原始附件採私人儲存，請勿分享公開備份或登入資訊。'),
('備份、更新與問題排除','重要資料先備份，再更新或重新載入 Demo','settings','設定：成員、帳號、外觀、更新','backup','資料管理：匯出、匯入及 Demo',[
('備份與匯入','設定 → 資料管理 → 匯出 JSON／CSV。匯入 JSON 會取代目前資料，雲端模式會影響全體旅伴；請先確認並備份，私人附件原檔另存。'),('載入最新版 Demo','本機模式可點載入最新 Demo（取代本機），須先備份；既有正式資料不會因 App 版本更新而自動覆蓋。'),('更新 App','設定 → 安裝與更新 → 檢查網站更新，依提示重新載入。管理者使用 update.bat、輸入本機 Git 路徑、一次 Y；安全檢查失敗會停止。'),('常見問題','地圖空白先確認網路並載入底圖；匯率查不到可手填；道路失敗可稍後重試；收不到驗證信檢查垃圾郵件及請管理者確認 SMTP。')],'本手冊隨每版更新。右上？開啟網站內建 PDF；若仍看見舊版，先確認 App 版本與快取更新。')]
chapters.extend([
 ('封面完整顯示與裁切','地圖、海報用完整顯示。風景照片想做成橫幅時，再選填滿裁切。','fit21','完整顯示 · 地圖四周都保留','fill21','填滿裁切 · 拖曳圖片決定橫幅範圍',[
 ('選擇圖片','新增旅程時選取封面，或從首頁按「更換封面」。選擇 JPEG、PNG 或 WebP 圖片，檔案上限 10 MB。'),
 ('確認四個角落','預設用「完整顯示」。預覽會配合原圖比例，首頁把旅程名稱和天氣排在圖片外。儲存後點圖片或「查看大圖」可放大檢查。'),
 ('需要窄橫幅時','改選「填滿裁切」。可拖曳圖片或調整縮放、左右及上下位置。某一方向沒有可移動的空間時，滑桿會停用。按「重設裁切」回到置中。'),
 ('日後想改構圖','在首頁按「更換封面」→「調整目前封面」。新版保留完整構圖。切回「完整顯示」再儲存即可。旅伴可查看完整封面，請勿以裁切隱藏隱私。')],
 '舊版若已把邊緣裁掉，請重新選取原始圖片一次。App 會壓縮封面，請另外保留原始檔。'),
 ('帳號對應與本人標記','同一份旅程中，每人只會在自己的名字旁看到「本人」。','roster21','管理者 · 對應自己與已加入的帳號','invite21','旅伴 · 用指定信箱加入後查看自己的標記',[
 ('只在本機使用','新增旅程可選「我是誰」。日後到「更多 → 設定與備份 → 旅遊成員」修改，只影響這台裝置的本機旅程。'),
 ('為已加入的帳號設定','雲端旅程管理者到「旅遊成員 → 帳號對應」，按「更新名單」。找到自己或旅伴的信箱，選擇旅遊成員，按「套用」。'),
 ('邀請時先保留名額','在「共同編輯」填寫 Email、角色與「對應旅遊成員」，產生連結並私下傳送。對方用同一信箱完成驗證、接受邀請後就會看到標記。'),
 ('需要換人時','管理者先將原帳號改成「暫不對應」並套用，再指定新帳號。若名額已保留，先撤銷待接受邀請。編輯者與瀏覽者請聯絡管理者修改。')],
 '標記只用來辨認自己，不會改動成員姓名、角色權限或分攤比例。若管理者看不到名單，請確認網站已套用 V2.1.0 的資料庫更新。')
])

N=len(chapters)+2

def rect(x,y,w,h,color,r=0,stroke=None):
 c.setFillColor(HexColor(color));c.setStrokeColor(HexColor(stroke or color));c.roundRect(x,y,w,h,r,fill=1,stroke=int(stroke is not None))
def txt(x,y,s,size=12,color=ink):
 c.setFillColor(HexColor(color));c.setFont('TC',size);c.drawString(x,y,s)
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
def diagram(name,x,top,w,h):
 c.saveState();c.translate(x,top-h);white='#FFFFFF'
 rect(0,0,w,h,white,12,line)
 def pill(x,y,width,label,active=False):
  rect(x,y,width,26,green if active else soft,6)
  c.setFillColor(HexColor(white if active else green));c.setFont('TC',10);c.drawCentredString(x+width/2,y+9,label)
 def field(y,label,value):
  txt(15,y+35,label,10,muted);rect(14,y,224,28,'#F7FAF8',5,line);txt(22,y+9,value,11)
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
rect(0,0,W,H,green);c.bookmarkPage('cover');c.addOutlineEntry('封面','cover',0,False)
c.drawImage(str(R/'assets/icon-192.png'),44,H-116,64,64,mask='auto');txt(44,H-159,'TravelBook 旅伴',35,'#FFFFFF');txt(44,H-198,'完整圖解操作手冊',27,'#FFFFFF');txt(44,H-230,f'V{version}  |  完整封面與旅伴設定',15,'#D8EBE2');para(44,H-253,'從註冊到規劃行程、插畫旅行圖與家庭記帳。第 19、20 章介紹如何保留封面全圖，並為每位旅伴設定「本人」。',W-88,15,22,'#FFFFFF');shot('print_taiwan','台灣環島旅行圖  ·  見第 09、10 章',W/2-113,H-317,226,345,'#D8EBE2');rect(44,62,W-88,44,'#FFFFFF',10);txt(62,78,'開始閱讀  ·  點選進入章節目錄',15,green);c.linkRect('','contents',(44,62,W-44,106),relative=0,thickness=0);c.showPage()
# Contents
rect(0,0,W,H,paper);rect(0,H-9,W,9,green);c.bookmarkPage('contents');c.addOutlineEntry('章節目錄','contents',0,False);txt(32,H-53,'章節目錄',29,green);para(32,H-68,'點擊任一章節跳轉。每頁右下「返回目錄」可快速返回；PDF 閱讀器也可使用章節書籤。',W-64,12,17,muted)
for i,item in enumerate(chapters):
 col=i//10; row=i%10;x=32+col*(W/2-8);y=H-119-row*57;w=W/2-40
 rect(x,y-51,w,53,'#FFFFFF',8,line);txt(x+12,y-19,f'{i+1:02d}',13,green);txt(x+39,y-20,item[0],12,ink);txt(x+w-36,y-40,f'{i+3:02d}',10,muted);c.linkRect('',f'ch{i+1}',(x,y-51,x+w,y+2),relative=0,thickness=0)
para(32,126,'第 04、05、19、20 章含新版操作示意圖。步驟相同的部分沿用舊版截圖與旅程範例。帳號、天氣及帳務數字僅供示範。',W-64,11,16,muted);footer(2,False);c.showPage()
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
