(function(root){'use strict';
const VERSION='4.4.0', DB_API_VERSION=1, DATA_SCHEMA_VERSION=2, KEY='travelbook.jeju2027.v1', DAYS=['2027-04-28','2027-04-29','2027-04-30','2027-05-01','2027-05-02'], AREAS=['濟州市・機場周邊','濟州西部（暫定）','濟州東部（暫定）','西歸浦及南部（暫定）','濟州市・返程'], CATEGORIES=['機票','住宿','租車','餐飲','門票','購物','交通','其他'];
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);const clone=x=>JSON.parse(JSON.stringify(x));
function seed(){const members=Array.from({length:8},(_,i)=>({id:'m'+(i+1),name:i===7?'小朋友':`成人 ${i+1}`,adult:i!==7,family:''}));const rows=[
[0,'07:00','台中國際機場出發','','航班 IT632','已排定'],[0,'10:00','抵達濟州國際機場','제주국제공항','入境、領取行李','已排定'],[0,'','租車取車','','九人座及行李空間待確認'],[0,'','梨湖紅白馬燈塔','이호테우해수욕장','海岸拍照；實際停車位置待確認'],[0,'','道頭洞彩虹海岸道路','도두동 무지개해안도로','海岸拍照'],[0,'','住宿 Check-in','','Summer’s home（待確認）'],[1,'','涯月海岸','애월해안도로','散步、咖啡廳'],[1,'','挾才海水浴場','협재해수욕장','親子景點'],[1,'','午餐及購物','','共同規劃'],[2,'','城山日出峰','성산일출봉','自然景點'],[2,'','涉地可支','섭지코지','海岸景點'],[2,'','美食及伴手禮','','共同規劃'],[3,'','自然景點','','共同規劃'],[3,'','親子景點','','共同規劃'],[3,'','市場購物','','伴手禮候選'],[4,'','HARIBO 相關景點','하리보 제주','確切地點及營業資訊待確認'],[4,'','最後採買','','伴手禮'],[4,'','租車還車','','預留機場報到時間'],[4,'20:15','濟州國際機場出發','제주국제공항','航班 IT633','已排定'],[4,'21:30','抵達台中','','旅程結束','已排定']];
const events=rows.map((r,i)=>({id:'e'+i,date:DAYS[r[0]],time:r[1],title:r[2],korean:r[3],note:r[4],status:r[5]||'候選',duration:'',drive:'',address:'',map:'',lat:'',lng:'',category:'其他'}));const tasks=[['證件','護照效期確認'],['證件','韓國入境相關文件確認'],['證件','國際駕照及台灣駕照'],['交通住宿','機票及行李確認'],['交通住宿','住宿訂房確認'],['交通住宿','九人座租車及保險確認'],['交通住宿','機場接駁安排'],['網路付款','eSIM／網卡'],['網路付款','下載 NAVER Map'],['網路付款','下載 Papago'],['網路付款','韓元及信用卡準備'],['家庭旅遊','兒童安全座椅確認'],['家庭旅遊','兒童用品及常備藥品'],['家庭旅遊','旅遊保險'],['家庭旅遊','行動電源及充電設備']];
return upgrade({schema:1,trip:{title:'JEJU 2027',subtitle:'濟州島家庭旅行',start:DAYS[0],end:DAYS[4],budget:0},members,events,expenses:[{id:'flight-cost',date:'',title:'台灣虎航來回機票',category:'機票',currency:'TWD',amount:107095,rate:1,payer:'',split:members.map(m=>m.id),event:'',note:'去程 49,992；回程 57,103。付款人及分攤待確認。'}],shopping:[],places:[],repayments:[],tasks:tasks.map((t,i)=>({id:'t'+i,group:t[0],title:t[1],owner:'',due:'',done:i===3})),hotel:{name:'Summer’s home（待確認）',address:'',map:'',checkin:'2027-04-28',checkout:'2027-05-02',note:'先前住宿規劃，是否已訂及實際地址待確認。'},car:{name:'九人座（待確認）',address:'',map:'',pickup:'2027-04-28',return:'2027-05-02',note:'確認座位數、8 人行李空間、兒童安全座椅、保險及取還車。'},updated:''});}
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);const str=x=>typeof x==='string';const validDate=x=>str(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;const finite=x=>typeof x==='number'&&Number.isFinite(x);const pos=x=>finite(x)&&x>0&&x<=1e9;const validText=(o,keys)=>keys.every(k=>str(o[k])&&o[k].length<=10000);const listOK=(a,fn)=>Array.isArray(a)&&a.length<=10000&&a.every(x=>isObj(x)&&validId(x.id)&&fn(x))&&new Set(a.map(x=>x.id)).size===a.length;
const CURRENCIES=['TWD','KRW','JPY','USD','EUR','GBP','HKD','THB','SGD','AUD','CNY','VND'];
const CURRENCY_SYMBOLS=Object.freeze({"TWD": "NT$", "KRW": "₩", "JPY": "¥", "USD": "US$", "EUR": "€", "GBP": "£", "HKD": "HK$", "THB": "฿", "SGD": "S$", "AUD": "A$", "CNY": "CN¥", "VND": "₫"});
function currencyLabel(code){return Object.hasOwn(CURRENCY_SYMBOLS,code)?CURRENCY_SYMBOLS[code]+' '+code:String(code??'');}
function formatMoney(value,code='TWD'){const n=Number(value);if(!Number.isFinite(n))return '—';const symbol=Object.hasOwn(CURRENCY_SYMBOLS,code)?CURRENCY_SYMBOLS[code]:String(code??'');return (n<0?'−':'')+symbol+' '+Math.abs(n).toLocaleString('zh-TW',{maximumFractionDigits:2});}
function days(s){const {start,end}=s.trip;if(!validDate(start)||!validDate(end))throw Error('請輸入有效日期');const a=Date.parse(start+'T00:00:00Z'),b=Date.parse(end+'T00:00:00Z'),n=(b-a)/86400000+1;if(n<1||n>90)throw Error('旅程須為 1～90 天');return Array.from({length:n},(_,i)=>new Date(a+i*86400000).toISOString().slice(0,10));}
const validId=v=>str(v)&&/^[A-Za-z0-9_-]{1,100}$/.test(v)&&!['__proto__','constructor','prototype','toString','valueOf','hasOwnProperty'].includes(v);
const coords=e=>str(e.lat)&&str(e.lng)&&e.lat.trim()!==''&&e.lng.trim()!==''&&Number.isFinite(Number(e.lat))&&Number.isFinite(Number(e.lng))&&Math.abs(Number(e.lat))<=90&&Math.abs(Number(e.lng))<=180;
const legacyFlights=()=>[{id:'flight-out',name:'台灣虎航 IT632',date:'2027-04-28',from:'RMQ 台中',to:'CJU 濟州',depart:'07:00',arrive:'10:00',note:'每人 20 kg 托運'},{id:'flight-back',name:'台灣虎航 IT633',date:'2027-05-02',from:'CJU 濟州',to:'RMQ 台中',depart:'20:15',arrive:'21:30',note:'每人 20 kg 托運'}];
const blankHotel=()=>({name:'',address:'',map:'',checkin:'',checkout:'',note:''}),blankCar=()=>({name:'',address:'',map:'',pickup:'',return:'',note:''});
function validateExtra(s){if(s.schema===1)return;const t=s.trip;if(!validText(t,['country','currency','nav','cover','lat','lng'])||!CURRENCIES.includes(t.currency)||!['naver','google'].includes(t.nav)||t.cover&&!receiptLink(t.cover)||!(!t.lat&&!t.lng||coords(t))||(t.archived!==undefined&&typeof t.archived!=='boolean'))throw Error('旅程設定格式不符');for(const [k,fields] of [['flights',['name','date','from','to','depart','arrive','note']],['hotels',['name','address','map','checkin','checkout','note']],['cars',['name','address','map','pickup','return','note']]]){if(!listOK(s[k],x=>validText(x,fields)&&x.name.trim()&&(!x.map||safeMap(x.map))&&['date','checkin','checkout','pickup','return'].every(f=>!x[f]||validDate(x[f]))&&['depart','arrive'].every(f=>!x[f]||/^([01]\d|2[0-3]):[0-5]\d$/.test(x[f]))&&(!x.checkin||!x.checkout||x.checkin<=x.checkout)&&(!x.pickup||!x.return||x.pickup<=x.return)))throw Error('交通住宿資料格式不符');}}
function validate(s){if(!isObj(s)||![1,2].includes(s.schema)||!isObj(s.trip)||!validText(s.trip,['title','subtitle','start','end'])||!validDate(s.trip.start)||!validDate(s.trip.end)||!finite(s.trip.budget)||s.trip.budget<0||!listOK(s.members,m=>validText(m,['name'])&&m.name.trim()&&typeof m.adult==='boolean'&&(m.family===undefined||str(m.family)&&m.family.length<=100))||s.members.length<1||s.members.length>100||!s.members.some(m=>!m.inactive)||s.members.some(m=>m.inactive!==undefined&&typeof m.inactive!=='boolean'))throw Error('旅程或成員資料格式不符 V0.1');if(s.trip.weatherName!==undefined&&(!str(s.trip.weatherName)||s.trip.weatherName.length>200))throw Error('天氣地區名稱不符');const dates=days(s);if(!s.trip.title.trim()||s.trip.title.length>200||s.trip.budget>1e9)throw Error('旅程名稱或預算不符');if(s.schema===1&&(s.trip.start!==DAYS[0]||s.trip.end!==DAYS[4]||s.members.length!==8))throw Error('舊版旅程資料格式不符');const mids=new Set(s.members.map(m=>m.id));if(!listOK(s.events,e=>validText(e,['date','time','title','korean','note','status','duration','drive','address','map','lat','lng','category'])&&dates.includes(e.date)&&(e.durationManual===undefined||typeof e.durationManual==='boolean')&&e.title.trim()&&(!e.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time))&&['候選','已排定','已預約','已完成','取消'].includes(e.status)&&(!e.lat&&!e.lng||coords(e))))throw Error('行程資料格式不符');const ids=new Set(s.events.map(e=>e.id));if(!listOK(s.expenses,e=>validText(e,['date','title','category','currency','payer','event','note'])&&e.title.trim()&&(!e.date||validDate(e.date))&&CATEGORIES.includes(e.category)&&CURRENCIES.includes(e.currency)&&pos(e.amount)&&pos(e.rate)&&e.rate<=100&& (e.currency!=='TWD'||e.rate===1)&&e.amount*e.rate<=1e9&&(!e.payer||mids.has(e.payer))&&Array.isArray(e.split)&&e.split.length>0&&e.split.every(id=>mids.has(id))&&new Set(e.split).size===e.split.length&&(!e.event||ids.has(e.event))))throw Error('記帳資料格式不符');for(const e of s.expenses)validateFinance(e);if(s.repayments!==undefined&&!listOK(s.repayments,r=>validText(r,['date','from','to','note'])&&validDate(r.date)&&mids.has(r.from)&&mids.has(r.to)&&r.from!==r.to&&Number.isSafeInteger(r.amount)&&r.amount>0&&r.amount<=1e9))throw Error('還款紀錄格式不符');if(!listOK(s.shopping,e=>validText(e,['title','event','owner','recipient','note','status','currency'])&&e.title.trim()&&(!e.event||ids.has(e.event))&&(!e.owner||mids.has(e.owner))&&CURRENCIES.includes(e.currency)&&['待購買','待比價','已購買','取消'].includes(e.status)&&finite(e.qty)&&Number.isInteger(e.qty)&&e.qty>0&&e.qty<=10000&&finite(e.price)&&e.price>=0&&e.price<=1e9&&(e.rate===undefined||e.rate===null||finite(e.rate)&&e.rate>=.000001&&e.rate<=100)&&(e.currency!=='TWD'||e.rate==null||e.rate===1)&&(e.date===undefined||e.date===''||validDate(e.date))&&(e.fxDate===undefined||e.fxDate===''||validDate(e.fxDate))&&(e.fxSource===undefined||['manual','Frankfurter','TWD'].includes(e.fxSource))))throw Error('購物資料格式不符');if(!listOK(s.tasks,t=>validText(t,['group','title','owner','due'])&&t.title.trim()&&(!t.owner||mids.has(t.owner))&&(!t.due||validDate(t.due))&&typeof t.done==='boolean'&&(t.memberDone===undefined||!t.owner&&isObj(t.memberDone)&&Object.keys(t.memberDone).length<=100&&Object.entries(t.memberDone).every(([id,v])=>mids.has(id)&&typeof v==='boolean'))))throw Error('待辦資料格式不符');if(!isObj(s.hotel)||!validText(s.hotel,['name','address','map','checkin','checkout','note'])||!isObj(s.car)||!validText(s.car,['name','address','map','pickup','return','note'])||!str(s.updated))throw Error('住宿、租車或版本資料格式不符');for(const e of s.events){if(e.travelMode!==undefined&&!Object.hasOwn(ROAD_MODES,e.travelMode)||e.distance!==undefined&&(!str(e.distance)||e.distance!==''&&routeNumber(e.distance,10000)===null))throw Error('交通方式或距離格式不符');}validatePlaces(s);validateExtra(s);validateAssistant(s);validateMedia(s);validateLocationDM(s);validateTravelExtras(s);return s;}

// Optional metadata stays compatible with schema 2. Orphaned optional links remain readable.
const DM_AUDIENCES=['全家','長輩','成人','兒童'];
function validateLocationDM(s){for(const x of s.shopping){if(x.sourceUrl!==undefined&&(!str(x.sourceUrl)||x.sourceUrl.length>2000||x.sourceUrl&&!receiptLink(x.sourceUrl)))throw Error('購物來源網址格式不符');if(x.place!==undefined&&(!str(x.place)||x.place&&!validId(x.place))||x.audience!==undefined&&!DM_AUDIENCES.includes(x.audience))throw Error('購物 DM 分類或地點格式不符');}for(const x of [...s.events,...(s.places||[])]){if(x.sourcePlace!==undefined&&(!str(x.sourcePlace)||x.sourcePlace&&!validId(x.sourcePlace))||x.primaryMedia!==undefined&&(!str(x.primaryMedia)||x.primaryMedia&&!validId(x.primaryMedia))||x.dmUrl!==undefined&&(!str(x.dmUrl)||x.dmUrl.length>2000||x.dmUrl&&!receiptLink(x.dmUrl)))throw Error('景點 DM 或照片設定格式不符');}}
function locationDM(s,type,id){const loc=(type==='event'?s.events:type==='place'?s.places||[]:[]).find(x=>x.id===id);if(!loc)return null;const place=type==='place'?id:loc.sourcePlace;const eventIds=new Set(type==='event'?[id]:(s.events||[]).filter(e=>e.sourcePlace===id).map(e=>e.id));return {location:loc,items:s.shopping.filter(x=>eventIds.has(x.event)||!!place&&x.place===place)};}
function dmAudience(items,a){return items.filter(x=>a==='全部'||(x.audience||'全家')==='全家'||x.audience===a);}
function validateAssistant(s){
 const kg=v=>v===''||str(v)&&/^\d{1,3}(?:\.\d{1,3})?$/.test(v)&&Number(v)<=500;
 if(s.luggage!==undefined&&(!listOK(s.luggage,x=>validId(x.owner)&&['去程','回程'].includes(x.leg)&&['托運','手提'].includes(x.kind)&&kg(x.limit)&&kg(x.actual)&&validText(x,['note']))||new Set(s.luggage.map(x=>JSON.stringify([x.owner,x.leg,x.kind]))).size!==s.luggage.length))throw Error('行李額度格式不符或重複');
 if(s.packing!==undefined&&!listOK(s.packing,x=>validId(x.owner)&&validText(x,['title','kind','weight','note'])&&x.title.trim()&&x.title.length<=200&&['托運','手提','隨身','未分類'].includes(x.kind)&&kg(x.weight)&&Number.isInteger(x.qty)&&x.qty>=1&&x.qty<=1000&&typeof x.packed==='boolean'))throw Error('行李清單格式不符');
 if(s.fileLinks!==undefined&&(!listOK(s.fileLinks,x=>validText(x,['name','type','target','label'])&&/^(photo|receipt|document)-[0-9a-f-]{36}-[a-zA-Z0-9_-]{1,50}\.(jpg|png|webp|pdf)$/.test(x.name)&&['event','expense'].includes(x.type)&&validId(x.target)&&x.label.length<=200)||new Set(s.fileLinks.map(x=>x.name)).size!==s.fileLinks.length))throw Error('附件關聯格式不符');
 for(const x of [...s.events,...(s.places||[])])for(const k of ['hours','admission','parking','tips','official'])if(x[k]!==undefined&&(!str(x[k])||x[k].length>1000||k==='official'&&x[k]&&!receiptLink(x[k])))throw Error('景點詳細資料格式不符');
}
const MEDIA_NAME=/^(photo|receipt|document)-[0-9a-f-]{36}-[a-zA-Z0-9_-]{1,50}\.(jpg|png|webp|pdf)$/;
const MEDIA_DATA=/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const mediaTargets={event:'events',place:'places',shop:'shopping',expense:'expenses'};
function mediaTarget(s,type,id){return type==='cover'?id==='cover':Object.hasOwn(mediaTargets,type)&&!!(s[mediaTargets[type]]||[]).find(x=>x.id===id);}
function validateMedia(s){if(s.media===undefined)return;const a=s.media;if(!listOK(a,x=>['cover','event','place','shop','expense'].includes(x.type)&&mediaTarget(s,x.type,x.target)&&['photo','receipt'].includes(x.kind)&&str(x.label)&&x.label.length<=200&&str(x.name)&&str(x.src)&&((x.name===''&&x.src.length<=350000&&MEDIA_DATA.test(x.src))||(x.src===''&&MEDIA_NAME.test(x.name)))&&(x.type!=='cover'||x.kind==='photo'&&!x.name.endsWith('.pdf')))||a.length>500||a.filter(x=>x.type==='cover').length>1||a.reduce((n,x)=>n+x.src.length,0)>1000000)throw Error('圖片資料格式不符或超過容量上限');}
function mediaFor(s,type,id){return (s.media||[]).filter(x=>x.type===type&&x.target===id);}
function locationMedia(s,type,id,includeLegacy=false){
 const own=(t,target)=>[...mediaFor(s,t,target),...(includeLegacy?(s.fileLinks||[]).filter(x=>x.type===t&&x.target===target).map(x=>({...x,id:'legacy-'+x.id,kind:x.name.startsWith('receipt-')?'receipt':'photo',src:'',legacy:true})):[])].filter(m=>m.kind==='photo'&&!/\.pdf$/i.test(m.name||''));
 const photos=own(type,id);
 if(type!=='event')return photos;
 const event=(s.events||[]).find(x=>x.id===id),place=(s.places||[]).find(x=>x.id===event?.sourcePlace);
 if(!place)return photos;
 const shared=own('place',place.id),primary=shared.find(x=>x.id===place.primaryMedia);
 const ordered=primary?[primary,...shared.filter(x=>x.id!==primary.id)]:shared;
 // Shared items keep their original id and owner; the event can view but never remove the source.
 const seen=new Set(photos.map(x=>x.name||x.id));
 for(const m of ordered){const key=m.name||m.id;if(!seen.has(key)){seen.add(key);photos.push({...m,inherited:true});}}
 return photos;
}
function locationPrimary(s,type,id,includeLegacy=false){
 const row=(type==='event'?s.events:s.places||[]).find(x=>x.id===id),photos=locationMedia(s,type,id,includeLegacy);
 return photos.find(m=>m.id===row?.primaryMedia)||photos[0]||null;
}
function removeMedia(s,type,id){if(s.media)s.media=s.media.filter(x=>x.type!==type||x.target!==id);}
function luggageStatus(x){const limit=x.limit===''?null:Math.round(Number(x.limit)*1000),actual=x.actual===''?null:Math.round(Number(x.actual)*1000);return {limit,actual,remaining:limit===null||actual===null?null:limit-actual};}
function travelAnalysis(s){const base=summary(s),daily=Object.fromEntries(days(s).map(d=>[d,0])),outside={},currencies={},payments={};let undated=0;for(const e of s.expenses){const n=twd(e);if(!e.date)undated+=n;else if(Object.hasOwn(daily,e.date))daily[e.date]+=n;else outside[e.date]=(outside[e.date]||0)+n;currencies[e.currency]=(currencies[e.currency]||0)+n;const k=['現金','信用卡','其他'].includes(e.payment)?e.payment:'未指定';payments[k]=(payments[k]||0)+n;}return {total:base.total,pending:base.pending,daily,outside,undated,currencies,payments,byCategory:base.byCategory,budget:s.trip.budget||0};}
function unlinkTarget(s,type,id){removeMedia(s,type,id);if(s.fileLinks)s.fileLinks=s.fileLinks.filter(x=>x.type!==type||x.target!==id);}

function validatePlaces(s){const mids=new Set(s.members.map(m=>m.id));if(s.places!==undefined&&!listOK(s.places,p=>validText(p,['title','korean','address','map','lat','lng','note','category','duration','photo'])&&p.title.trim()&&p.title.length<=200&&(!p.map||safeMap(p.map))&&(!p.photo||receiptLink(p.photo))&&(!p.lat&&!p.lng||coords(p))&&Array.isArray(p.votes)&&p.votes.every(v=>mids.has(v))&&new Set(p.votes).size===p.votes.length))throw Error('收藏景點資料格式不符');for(const e of s.events){if(e.photo!==undefined&&(!str(e.photo)||e.photo&&!receiptLink(e.photo)))throw Error('照片須為 HTTPS 連結');}return s;}
function predecessorMap(s,date){const ids=s.events.filter(e=>e.date===date&&e.status!=='取消').map(e=>e.id);return new Map(ids.map((id,i)=>[id,ids[i-1]||'']));}
function clearChangedLegs(s,date,before){const after=predecessorMap(s,date);for(const e of s.events.filter(e=>e.date===date)){if(before.get(e.id)!==after.get(e.id)){e.drive='';e.distance='';delete e.roadResult;}}}
function reorderEvent(s,id,target){const a=s.events.find(e=>e.id===id),b=s.events.find(e=>e.id===target);if(!a||!b||a===b||a.date!==b.date)return false;const before=predecessorMap(s,a.date),indices=s.events.map((e,i)=>e.date===a.date?i:-1).filter(i=>i>=0),daily=indices.map(i=>s.events[i]);const from=daily.indexOf(a),to=daily.indexOf(b);daily.splice(from,1);daily.splice(to,0,a);indices.forEach((i,j)=>s.events[i]=daily[j]);clearChangedLegs(s,a.date,before);return true;}
function routeSummary(rows){let stay=0,drive=0,missingStay=0,missingDrive=0,warnings=[];let prev=null;for(const e of rows.filter(e=>e.status!=='取消')){const mins=x=>x!==''&&x!=null&&Number.isInteger(Number(x))&&Number(x)>=0&&Number(x)<=1440?Number(x):null;const d=mins(e.duration),v=mins(e.drive);if(d===null)missingStay++;else stay+=d;if(v===null)missingDrive++;else drive+=v;const t=e.time?Number(e.time.slice(0,2))*60+Number(e.time.slice(3,5)):null;if(prev!==null&&t!==null&&t<prev+(v||0))warnings.push(e.id);prev=t!==null&&d!==null?t+d:null;}return {stay,drive,missingStay,missingDrive,warnings};}
// Backfill optional fields only. Retain unknown fields and reject incompatible schema versions.
function upgrade(s){validate(s);const n=clone(s);if(n.schema===1){n.schema=2;Object.assign(n.trip,{country:'韓國',currency:'KRW',nav:'naver',cover:'',lat:'33.50',lng:'126.53',dayLabels:Object.fromEntries(DAYS.map((d,i)=>[d,AREAS[i]]))});n.flights=legacyFlights();n.hotels=n.hotel.name?[{...n.hotel,id:'legacy-hotel'}]:[];n.cars=n.car.name?[{...n.car,id:'legacy-car'}]:[];}n.places??=[];n.repayments??=[];n.luggage??=[];n.packing??=[];n.fileLinks??=[];n.media??=[];for(const m of n.members){m.family??='';m.inactive??=false;}normalizePrep(n);return validate(n);}
function newTrip(t,adults=1,children=0){if(!Number.isInteger(adults)||!Number.isInteger(children)||adults<0||children<0||adults+children<1||adults+children>100)throw Error('請輸入 1～100 位成員');const n={schema:2,trip:{title:'',subtitle:'',country:'',currency:'TWD',nav:'google',cover:'',lat:'',lng:'',budget:0,...t},members:Array.from({length:adults+children},(_,i)=>({id:uid(),name:i<adults?'成人 '+(i+1):'兒童 '+(i-adults+1),adult:i<adults,family:'',inactive:false})),events:[],expenses:[],repayments:[],shopping:[],places:[],tasks:[],flights:[],hotels:[],cars:[],media:[],hotel:blankHotel(),car:blankCar(),updated:''};return validate(n);}
function copyTrip(s,title){const n=newTrip({...clone(s.trip),title,budget:0},1);n.members=clone(s.members);for(const m of n.members)delete m.budget;n.events=clone(s.events).map(e=>({...e,primaryMedia:''}));n.places=clone(s.places||[]).map(p=>({...p,primaryMedia:'',votes:[]}));n.tasks=clone(s.tasks).map(t=>{delete t.memberDone;return {...t,done:false};});n.trip.archived=false;return validate(n);}
function memberUsed(s,id){return (s.luggage||[]).some(x=>x.owner===id)||(s.packing||[]).some(x=>x.owner===id)||s.expenses.some(e=>e.payer===id||e.split.includes(id))||(s.repayments||[]).some(r=>r.from===id||r.to===id)||s.shopping.some(e=>e.owner===id)||s.tasks.some(t=>t.owner===id)||(s.places||[]).some(p=>p.votes.includes(id));}
function activeMembers(s){return s.members.filter(m=>!m.inactive);}
function syncLegacy(s){s.hotel=s.hotels[0]?{...s.hotels[0]}:blankHotel();s.car=s.cars[0]?{...s.cars[0]}:blankCar();return s;}

// Each trip owns its document. The legacy key remains an ordinary first trip.
// No separate catalogue can lose a document when localStorage runs out of space.
const BOOK_PREFIX='travelbook.localTrip.v3.';
const LAST_LOCAL='travelbook.lastLocal.v3';
const localBookKey=id=>id==='first'?KEY:BOOK_PREFIX+id;
const bookIdOK=id=>typeof id==='string'&&/^[a-z0-9-]{1,80}$/i.test(id);
function blankState(){
 const today=new Date().toISOString().slice(0,10);
 return newTrip({title:'尚未開啟旅程',start:today,end:today},1,0);
}
function localIds(store){
 const ids=[];
 try{
  if(store.getItem(KEY)!==null)ids.push('first');
  for(let i=0;i<store.length;i++){
   const key=store.key(i);
   if(key?.startsWith(BOOK_PREFIX)){
    const id=key.slice(BOOK_PREFIX.length);
    if(bookIdOK(id)&&id!=='first')ids.push(id);
   }
  }
 }catch{}
 return ids;
}
function localRecent(store){
 try{
  const id=store.getItem(LAST_LOCAL);
  if(bookIdOK(id)&&store.getItem(localBookKey(id))!==null)return id;
 }catch{}
 return localIds(store)[0]||'first';
}
// V3.0 saved examples as ordinary books. A title alone isn't evidence of origin.
// Copies made by the trip editor do not inherit the sample bookings or expenses.
function legacyDemo(s){
 const includes=(rows,re)=>Array.isArray(rows)&&rows.some(row=>re.test(row?.id));
 return (s?.trip?.subtitle==='濟州島五天四夜自駕｜官方地點資料・示範行程'||s?.trip?.title==='JEJU 2027 · DEMO')&&
  includes(s.events,/^demo-e\d+$/)&&
  [includes(s.expenses,/^demo-x\d+$/),includes(s.hotels,/^demo-h0$/),
   includes(s.flights,/^demo-(out|back)$/),includes(s.cars,/^demo-car$/)].filter(Boolean).length>=2;
}
let demoReference,legacyDemoReference;
function localDemoKind(id,s){
 if(!bookIdOK(id)||id.startsWith('book-')||(!id.startsWith('demo-')&&!legacyDemo(s)))return '';
 try{validate(s)}catch{return ''}
 // Strict equality apart from the timestamp. Keep even small or unknown changes out of bulk cleanup.
 demoReference??=JSON.stringify({...normalizePrep(demoSeed()),updated:''});
 const content=JSON.stringify({...s,updated:''});
 if(content===demoReference)return 'original';
 legacyDemoReference??=JSON.stringify({...normalizePrep(demoSeed(true)),updated:''});
 return content===legacyDemoReference?'legacy':'changed';
}
function localCatalogue(store){
 return localIds(store).map(id=>{
  try{
   const data=JSON.parse(store.getItem(localBookKey(id))),{trip,updated}=data;
   if(!trip||typeof trip.title!=='string')throw Error('format');
   return {id,demo:localDemoKind(id,data),title:trip.title,start:trip.start||'',end:trip.end||'',updated,archived:!!trip.archived};
  }catch{return {id,title:'本機資料需要修復',error:true}}
 }).sort((a,b)=>String(b.updated||'').localeCompare(String(a.updated||'')));
}
function load(store,id='first'){
 let raw;
 try{
  if(!bookIdOK(id))throw Error('id');
  raw=store.getItem(localBookKey(id));
  return {data:raw===null?blankState():upgrade(JSON.parse(raw)),error:'',raw};
 }catch{return {data:blankState(),error:'無法讀取本機資料，原資料尚未覆蓋。請匯出原始備份或匯入正確備份後再編輯。',raw}}
}
function save(store,s,id='first'){
 if(!bookIdOK(id))throw Error('旅程識別碼無效');
 validate(s);store.setItem(localBookKey(id),JSON.stringify(s));
}


function twd(e){return Math.round(e.amount*(e.currency==='TWD'?1:e.rate));}
// Optional V0.3 fields preserve schema-1 backups and cloud documents.
const METHODS=['equal','weight','amount'];
function receiptLink(v){try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
function validateFinance(e){const mode=e.method??'equal';if(!METHODS.includes(mode))throw Error('分攤方式不符');if(e.payment!==undefined&&!['未指定','現金','信用卡','其他'].includes(e.payment))throw Error('付款方式不符');if(e.receipt!==undefined&&(!str(e.receipt)||e.receipt.length>1000))throw Error('收據編號或備註不符');if(e.receiptUrl!==undefined&&(!str(e.receiptUrl)||e.receiptUrl.length>2000||e.receiptUrl&&!receiptLink(e.receiptUrl)))throw Error('收據連結須為 HTTPS');if(mode!=='equal'){if(!isObj(e.allocation)||Object.keys(e.allocation).length!==e.split.length||!e.split.every(id=>Object.prototype.hasOwnProperty.call(e.allocation,id)&&Number.isSafeInteger(e.allocation[id])&&e.allocation[id]>=(mode==='weight'?1:0)&&e.allocation[id]<=(mode==='weight'?1000000:1e9)))throw Error('請為每位分攤成員輸入有效整數');if(mode==='amount'&&e.split.reduce((n,id)=>n+e.allocation[id],0)!==twd(e))throw Error('自訂台幣分攤加總必須等於換算後總額');}}
function shares(e){validateFinance(e);const v=twd(e),mode=e.method??'equal';if(mode==='amount')return Object.fromEntries(e.split.map(id=>[id,e.allocation[id]]));const weights=e.split.map(id=>mode==='weight'?e.allocation[id]:1),sum=weights.reduce((a,b)=>a+b,0); // integer largest-remainder, deterministic ties by selection order
const result=weights.map((w,i)=>({id:e.split[i],i,n:Math.floor(v*w/sum),rem:(v*w)%sum}));let rest=v-result.reduce((a,b)=>a+b.n,0);for(const r of [...result].sort((a,b)=>b.rem-a.rem||a.i-b.i))if(rest-->0)r.n++;return Object.fromEntries(result.map(r=>[r.id,r.n]));}
function summary(s){const byCategory=Object.fromEntries(CATEGORIES.map(c=>[c,0]));let total=0,pending=0;const balance=Object.fromEntries(s.members.map(m=>[m.id,0])),details=Object.fromEntries(s.members.map(m=>[m.id,{paid:0,share:0,sent:0,received:0}]));for(const e of s.expenses){const v=twd(e);total+=v;byCategory[e.category]+=v;if(!e.payer){pending+=v;continue;}details[e.payer].paid+=v;for(const [id,n] of Object.entries(shares(e)))details[id].share+=n;}for(const r of s.repayments||[]){details[r.from].sent+=r.amount;details[r.to].received+=r.amount;}for(const [id,d] of Object.entries(details))balance[id]=d.paid-d.share+d.sent-d.received;const debt=Object.entries(balance).filter(x=>x[1]<0).map(x=>[x[0],-x[1]]),credit=Object.entries(balance).filter(x=>x[1]>0).map(x=>[...x]);const transfers=[];let i=0,j=0;while(i<debt.length&&j<credit.length){const n=Math.min(debt[i][1],credit[j][1]);if(n)transfers.push({from:debt[i][0],to:credit[j][0],amount:n});debt[i][1]-=n;credit[j][1]-=n;if(!debt[i][1])i++;if(!credit[j][1])j++;}return{total,pending,byCategory,balance,details,transfers};}
function families(s){const groups=new Map();for(const m of s.members){const name=m.family?.trim()||'未分組',key=[...groups.keys()].find(v=>labelKey(v)===labelKey(name))||name;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(m.id)}return [...groups].map(([name,ids])=>({name,ids}));}
function settlementCsv(s){const a=summary(s);const rows=[['類型','成員／付款方','收款方','已代墊','應分攤','已付還款','已收還款','淨額／還款金額','日期','備註'],...s.members.map(m=>{const d=a.details[m.id];return ['成員',m.name,'',d.paid,d.share,d.sent,d.received,a.balance[m.id],'','']}),...(s.repayments||[]).map(r=>['還款',s.members.find(m=>m.id===r.from).name,s.members.find(m=>m.id===r.to).name,'','','','',r.amount,r.date,r.note])];return csvRows(rows);}
function csvRows(rows){const clean=v=>{let t=String(v??'');if(/^[\s]*[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'};return '\uFEFF'+rows.map(r=>r.map(clean).join(',')).join('\r\n');}
function safeMap(s){try{const u=new URL(s);return u.protocol==='https:'&&['map.naver.com','naver.me','m.map.naver.com','www.google.com','maps.google.com','maps.app.goo.gl'].includes(u.hostname)&&(!['www.google.com','maps.google.com'].includes(u.hostname)||u.pathname.startsWith('/maps')||u.hostname==='maps.google.com')&&!u.username&&!u.password?u.href:''}catch{return ''}}
function mapLinks(e,provider='naver'){if(provider==='naver'&&coords(e)&&Number(e.lat)>=21&&Number(e.lat)<=26&&Number(e.lng)>=119&&Number(e.lng)<=122.5)provider='google';const q=e.korean||e.address||e.title||e.name||'',enc=encodeURIComponent(q),has=coords(e),shared=safeMap(e.map);if(provider==='google'){const target=encodeURIComponent(has?e.lat+','+e.lng:e.address||e.title||e.name||q);return {web:shared||'https://www.google.com/maps/search/?api=1&query='+target,search:'https://www.google.com/maps/search/?api=1&query='+target,nav:'https://www.google.com/maps/dir/?api=1&destination='+target};}const app='&appname=TravelBook',inside=has&&Number(e.lat)>=31.43&&Number(e.lat)<=44.35&&Number(e.lng)>=122.37&&Number(e.lng)<=132;return {web:shared||'https://map.naver.com/p/search/'+enc,search:'nmap://search?query='+enc+app,nav:inside?'nmap://navigation?dlat='+encodeURIComponent(e.lat)+'&dlng='+encodeURIComponent(e.lng)+'&dname='+enc+app:''};}
function removeEvent(s,id){unlinkTarget(s,'event',id);s.events=s.events.filter(e=>e.id!==id);[...s.expenses,...s.shopping].forEach(e=>{if(e.event===id)e.event=''})}
function moveEvent(s,id,dir){const e=s.events.find(x=>x.id===id);if(!e)return;const daily=s.events.filter(x=>x.date===e.date);const i=daily.indexOf(e),t=daily[i+dir];if(!t)return;const before=predecessorMap(s,e.date),a=s.events.indexOf(e),b=s.events.indexOf(t);[s.events[a],s.events[b]]=[s.events[b],s.events[a]];clearChangedLegs(s,e.date,before);}
function csv(s){const name=id=>s.members.find(m=>m.id===id)?.name||'待確認';return csvRows([['日期','項目','類別','幣別','原幣金額','TWD/原幣','台幣','付款人','分攤成員','備註','分攤方式','個人台幣分攤','付款方式','收據備註'],...s.expenses.map(e=>[e.date,e.title,e.category,e.currency,e.amount,e.rate,twd(e),name(e.payer),e.split.map(name).join('、'),e.note,e.method||'equal',Object.entries(shares(e)).map(([id,n])=>name(id)+': '+n).join('、'),e.payment||'未指定',e.receipt||''])]);}

// Distance/time planning is deliberately offline: no route or traffic provider is queried.
const ROAD_MODES=Object.freeze({'drive':'自駕／計程車','walk':'步行','transit':'大眾運輸','other':'航班／渡輪／其他'});
const routeNumber=(v,max)=>v!==''&&v!=null&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max?Number(v):null;
function airDistance(a,b){if(!coords(a)||!coords(b))return null;const r=Math.PI/180,lat1=Number(a.lat)*r,lat2=Number(b.lat)*r,dlat=lat2-lat1,dlng=(Number(b.lng)-Number(a.lng))*r;const z=Math.sin(dlat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dlng/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,z))));}
function coordinatePair(text){const raw=String(text||'').trim();let pair=raw;try{const u=new URL(raw);if(u.protocol!=='https:')return null;const host=u.hostname.toLowerCase();if(host==='www.google.com'||host==='maps.google.com'){pair=u.searchParams.get('query')||u.searchParams.get('q')||'';if(!pair){const matches=[...u.pathname.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)];if(matches.length===1)pair=matches[0][1]+','+matches[0][2];}}else if(host==='map.naver.com'){const lat=u.searchParams.get('dlat'),lng=u.searchParams.get('dlng');pair=lat!==null&&lng!==null?lat+','+lng:'';}else if(host==='www.openstreetmap.org'||host==='openstreetmap.org'){const lat=u.searchParams.get('mlat'),lng=u.searchParams.get('mlon');pair=lat!==null&&lng!==null?lat+','+lng:'';}else return null;}catch{if(/https?:/i.test(raw))return null;}const m=pair.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);if(!m)return null;const a={lat:String(Number(m[1])),lng:String(Number(m[2]))};return coords(a)?a:null;}
function roadFingerprint(a,b,mode){return coords(a)&&coords(b)?JSON.stringify([a.id,b.id,Number(a.lat),Number(a.lng),Number(b.lat),Number(b.lng),mode]):'';}
function verifiedRoad(a,b,mode){const r=b?.roadResult,key=roadFingerprint(a,b,mode);return key&&r&&r.key===key&&r.source==='OSRM'&&['drive','walk'].includes(mode)&&typeof r.distance==='number'&&typeof r.time==='number'&&routeNumber(r.distance,10000)!==null&&routeNumber(r.time,1440)!==null&&typeof r.at==='string'&&Number.isFinite(Date.parse(r.at))?r:null;}
function decodeRoad(payload,a,b,mode){const key=roadFingerprint(a,b,mode),r=payload?.routes?.[0],w=payload?.waypoints;if(!key||!['drive','walk'].includes(mode)||payload?.code!=='Ok'||!r||!Number.isFinite(r.distance)||!Number.isFinite(r.duration)||r.distance<0||r.distance>10000000||r.duration<0||r.duration>86400||!Array.isArray(w)||w.length!==2||w.some(x=>!Number.isFinite(x.distance)||x.distance>1000||x.distance<0))throw Error('道路結果不可用或定位偏離道路，請確認座標');const geo=r.geometry?.coordinates;const points=Array.isArray(geo)&&geo.length>=2&&geo.length<=3000&&geo.every(p=>Array.isArray(p)&&p.length===2&&typeof p[0]==='number'&&typeof p[1]==='number'&&coords({lat:String(p[1]),lng:String(p[0])}))?geo.filter((_,i)=>i===geo.length-1||i%Math.max(1,Math.ceil(geo.length/200))===0):[];return {key,source:'OSRM',distance:Math.round(r.distance/100)/10,time:Math.ceil(r.duration/60),at:new Date().toISOString(),points};}
function arrivalMinutes(t){
 return /^([01]\d|2[0-3]):[0-5]\d$/.test(t||'')?Number(t.slice(0,2))*60+Number(t.slice(3,5)):null;
}
function plannedStay(e,next,leg){
 const manual=routeNumber(e.duration,1440);
 if(e.durationManual===true)return {minutes:manual,source:manual===null?'unknown':'manual',reason:'override'};
 if(!next||e.date!==next.date)return {minutes:manual,source:manual===null?'unknown':'manual',reason:'last'};
 const a=arrivalMinutes(e.time),b=arrivalMinutes(next.time),travel=leg?.time;
 if(a===null||b===null||travel==null)return {minutes:manual,source:manual===null?'unknown':'manual',reason:'pending'};
 if(b-a-travel<0)return {minutes:null,source:'conflict',reason:'overlap'};
 return {minutes:Math.floor(b-a-travel),source:'auto',reason:'calculated'};
}
function roadPlan(rows){
 const stops=rows.filter(e=>e.status!=='取消'),legs=[];
 for(let i=1;i<stops.length;i++){
  const e=stops[i],from=stops[i-1],mode=Object.hasOwn(ROAD_MODES,e.travelMode)?e.travelMode:'drive';
  const direct=airDistance(from,e),actual=verifiedRoad(from,e,mode);
  let distance=routeNumber(e.distance,10000),time=routeNumber(e.drive,1440);
  let distanceSource=distance===null?'unknown':'manual',timeSource=time===null?'unknown':'manual';
  if(actual){if(distance===null){distance=actual.distance;distanceSource='road';}if(time===null){time=actual.time;timeSource='road';}}
  legs.push({from,to:e,mode,direct,distance,time,distanceSource,timeSource,road:actual});
 }
 const stays=Object.create(null),warnings=[];let stay=0,missingStay=0;
 for(let i=0;i<stops.length;i++){
  const e=stops[i],next=stops[i+1],result=plannedStay(e,next,legs[i]);
  stays[e.id]=result;
  if(result.minutes===null)missingStay++;else stay+=result.minutes;
  if(result.source==='conflict'&&next)warnings.push(next.id);
 }
 const sum=key=>legs.reduce((n,l)=>n+(l[key]??0),0);
 return {stops,legs,stays,stay,missingStay,warnings,distance:Math.round(sum('distance')*10)/10,time:sum('time'),missingDistance:legs.filter(l=>l.distance===null).length,missingTime:legs.filter(l=>l.time===null).length,estimatedDistance:legs.some(l=>['estimate','road'].includes(l.distanceSource)),estimatedTime:legs.some(l=>['estimate','road'].includes(l.timeSource)),firstInbound:stops.length?routeNumber(stops[0].drive,1440):null};
}
// When an editor changes a date or cancellation status, invalidate the affected incoming
// legs just as reordering/deleting does. Explicit new values typed for the edited stop survive.
function reconcileEditedLegs(before,after,id){
 const old=before.events.find(e=>e.id===id),changed=after.events.find(e=>e.id===id);
 if(!old||!changed||old.date===changed.date&&old.status===changed.status)return;
 const entered={};
 for(const k of ['drive','distance'])if(changed[k]!==old[k])entered[k]=changed[k];
 for(const date of new Set([old.date,changed.date])){
  const prev=predecessorMap(before,date),now=predecessorMap(after,date);
  for(const e of after.events.filter(x=>x.date===date&&x.status!=='取消')){
   if(prev.get(e.id)!==now.get(e.id)){
    e.drive='';e.distance='';delete e.roadResult;
    if(e.id===id)Object.assign(e,entered);
   }
  }
 }
}
// Web Mercator map fitting; no tile fetch in the core.
function mapStudioModel(rows,view=null){const valid=rows.filter(coords);if(!valid.length)return null;const W=512,H=320,first=Number(valid[0].lng),wrap=l=>first+((l-first+540)%360)-180;const merc=(lat,lng)=>{const rad=Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180;return [(wrap(lng)+180)/360,(1-Math.log(Math.tan(rad)+1/Math.cos(rad))/Math.PI)/2];};const stops=valid.map(e=>({e,p:merc(Number(e.lat),Number(e.lng))}));const points=stops.map(s=>s.p);for(const l of roadPlan(rows).legs){const g=l.road?.points;if(Array.isArray(g)&&g.length<=201&&g.every(x=>Array.isArray(x)&&x.length===2&&typeof x[0]==='number'&&typeof x[1]==='number'&&coords({lat:String(x[1]),lng:String(x[0])})))for(const x of g)points.push(merc(x[1],x[0]));}const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;let z=15;while(z>0&&((Math.max(...xs)-Math.min(...xs))*256*2**z>W-80||(Math.max(...ys)-Math.min(...ys))*256*2**z>H-80))z--;const baseZ=z;if(view&&Number.isFinite(view.z))z=Math.max(0,Math.min(18,Math.round(view.z)));const vx=view&&Number.isFinite(view.cx)?Math.max(cx-1,Math.min(cx+1,view.cx)):cx,vy=view&&Number.isFinite(view.cy)?Math.max(0,Math.min(1,view.cy)):cy;const scale=256*2**z,left=vx*scale-W/2,top=vy*scale-H/2,xy=(lat,lng)=>{const p=merc(lat,lng);return [p[0]*scale-left,p[1]*scale-top].map(x=>Math.round(x*100)/100)};const tiles=[];for(let x=Math.floor(left/256);x<=Math.floor((left+W-0.001)/256);x++)for(let y=Math.floor(top/256);y<=Math.floor((top+H-0.001)/256);y++){if(y<0||y>=2**z)continue;tiles.push({z,x:((x%2**z)+2**z)%2**z,y,left:x*256-left,top:y*256-top});}return {W,H,z,cx:vx,cy:vy,baseZ,tiles,xy,stops:stops.map(({e})=>({id:e.id,xy:xy(Number(e.lat),Number(e.lng))}))};}
function recommendPlaces(s,date){const used=new Set(s.events.map(e=>e.title.trim().toLowerCase()));return (s.places||[]).filter(p=>!used.has(p.title.trim().toLowerCase())).map(p=>({p,distance:null})).sort((a,b)=>b.p.votes.length-a.p.votes.length||a.p.title.localeCompare(b.p.title)).slice(0,12);}
function shopTwd(e){const r=e.currency==='TWD'?1:e.rate;return typeof r==='number'&&Number.isFinite(r)&&r>0?Math.round(e.price*e.qty*r):null;}
function roadDirections(leg,provider){if(provider==='naver'||leg.mode==='other')return mapLinks(leg.to,provider).web;const loc=e=>coords(e)?e.lat+','+e.lng:e.address||e.title||'';return 'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(loc(leg.from))+'&destination='+encodeURIComponent(loc(leg.to))+(leg.mode==='other'?'':'&travelmode='+({drive:'driving',walk:'walking',transit:'transit'}[leg.mode]||'driving'));}
function memberRemovalInfo(s,id){return {expenses:s.expenses.filter(e=>e.payer===id||e.split.includes(id)).length,paid:s.expenses.filter(e=>e.payer&&(e.payer===id||e.split.includes(id))).length,repayments:(s.repayments||[]).filter(r=>r.from===id||r.to===id).length,shopping:s.shopping.filter(e=>e.owner===id).length,tasks:s.tasks.filter(t=>t.owner===id).length,votes:(s.places||[]).filter(p=>p.votes.includes(id)).length,packing:(s.packing||[]).filter(x=>x.owner===id).length,luggage:(s.luggage||[]).filter(x=>x.owner===id).length};}
// Explicit deletion: pending equal splits may be recalculated, or all financial shares transferred exactly.
function removeMember(s,id,{strategy='detach',replacement=''}={}){const m=s.members.find(x=>x.id===id);if(!m)throw Error('找不到成員');if(!s.members.some(x=>x.id!==id&&!x.inactive))throw Error('至少保留一位使用中的成員');const info=memberRemovalInfo(s,id),financial=info.expenses+info.repayments>0;if(financial){if(strategy==='pending'){if(info.paid||info.repayments)throw Error('已有已付款或還款紀錄，請選擇帳務承接人');if(s.expenses.some(e=>e.split.includes(id)&&((e.method||'equal')!=='equal'||e.split.length===1)))throw Error('單人成本或指定比例／金額不能自動均分，請選擇承接人');for(const e of s.expenses)if(e.split.includes(id)){e.split=e.split.filter(x=>x!==id);e.allocation={};}}
 else if(strategy==='transfer'){if(!s.members.some(x=>x.id===replacement&&x.id!==id&&!x.inactive))throw Error('請選擇其他使用中成員承接帳務');if((s.repayments||[]).some(r=>r.from===id&&r.to===replacement||r.to===id&&r.from===replacement))throw Error('兩人之間已有還款紀錄，不能合併為同一人；請選擇其他承接人，或先處理還款紀錄');for(const e of s.expenses){if(e.split.includes(id)){const old=shares(e),ids=[...new Set(e.split.map(x=>x===id?replacement:x))];const allocation=Object.fromEntries(ids.map(x=>[x,(old[x]||0)+(x===replacement?old[id]:0)]));e.split=ids;e.method='amount';e.allocation=allocation;}if(e.payer===id)e.payer=replacement;}for(const r of s.repayments||[]){if(r.from===id)r.from=replacement;if(r.to===id)r.to=replacement;}}
 else throw Error('此成員有帳務，請明確選擇處理方式');}
 for(const e of [...s.shopping,...s.tasks])if(e.owner===id)e.owner='';for(const p of s.places||[])p.votes=p.votes.filter(x=>x!==id);s.packing=(s.packing||[]).filter(x=>x.owner!==id);s.luggage=(s.luggage||[]).filter(x=>x.owner!==id);s.members=s.members.filter(x=>x.id!==id);normalizePrep(s);return validate(s);}

// Illustrated itinerary map. It deliberately avoids invented coastlines, roads or landmarks.
// Geographic placement is used only for fully located, well-separated stops; otherwise a sequence sketch.
// Public travel itinerary adapted for a fictional demonstration, not a booking.
function demoSeed(legacyPrep=false){
 const s=seed();
 const locations={"rmq": ["台中國際機場", "臺中國際機場", "臺中市沙鹿區中航路一段168號，台灣", "24.25383", "120.59968", "https://www.tca.gov.tw/cht/index.php?code=list&ids=327"], "cju": ["濟州國際機場", "제주국제공항", "2 Gonghang-ro, Jeju-si, Jeju-do, South Korea", "33.5063344", "126.4952613", "https://www.visitjeju.net/en/detail/view?contentsid=CNTS_000000000019568"], "car": ["LOTTE Rent-a-Car Jeju Auto House", "롯데렌터카 제주오토하우스", "92 Yonghae-ro, Jeju-si, Jeju-do, South Korea", "33.50895004", "126.5014788", "https://lotterentacar.net/hp/eng/carLife/jejuAuto.do"], "dragon": ["龍頭岩", "용두암", "15 Yongduam-gil, Jeju-si, Jeju-do, South Korea", "33.5149624", "126.5116869", "https://www.visitjeju.net/en/detail/view?contentsid=CONT_000000000500469"], "market": ["東門市場", "동문재래시장", "14 Gwandeok-ro, Jeju-si, Jeju-do, South Korea（官方市場服務中心）", "33.5116033", "126.5260192", "https://www.visitjeju.net/en/detail/view?contentsid=CONT_000000000500745"], "iho": ["梨湖海水浴場・紅白馬燈塔", "이호테우해변", "20 Dori-ro, Jeju-si, Jeju-do, South Korea", "33.4961851", "126.4559518", "https://www.visitjeju.net/en/detail/view?contentsid=CNTS_200000000007344"], "hotel": ["Shilla Stay Jeju", "신라스테이 제주", "100 Noyeon-ro, Jeju-si, Jeju-do, South Korea", "33.48558", "126.49097", "https://www.visitjeju.net/en/detail/view?contentsid=CNTS_000000000018160"], "handam": ["涯月漢潭海岸步道", "애월한담해안산책로", "1359 Gwakji-ri, Aewol-eup, Jeju-si, Jeju-do, South Korea", "33.45906", "126.3106", "https://www.visitjeju.net/en/detail/view?contentsid=CNTS_000000000020159"], "hyeop": ["挾才海水浴場", "협재해수욕장", "2497-1 Hyeopjae-ri, Hallim-eup, Jeju-si, Jeju-do, South Korea", "33.3924809", "126.2389861", "https://www.visitjeju.net/en/detail/view?contentsid=CONT_000000000500697"], "hallim": ["翰林公園", "한림공원", "300 Hallim-ro, Hallim-eup, Jeju-si, Jeju-do, South Korea", "33.38911", "126.24024", "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=104761"], "tea": ["O’Sulloc 綠茶博物館", "오설록티뮤지엄", "15 Sinhwayeoksa-ro, Andeok-myeon, Seogwipo-si, Jeju-do, South Korea", "33.30601", "126.2901309", "https://www.visitjeju.net/en/detail/view?contentsid=CONT_000000000500457"], "auto": ["世界汽車與鋼琴博物館", "세계자동차&피아노박물관", "1610 Jungsanganseo-ro, Andeok-myeon, Seogwipo-si, Jeju-do, South Korea", "33.283195", "126.34977", "https://www.visitjeju.net/en/detail/view?contentsid=CONT_000000000500355"], "rock": ["獨立岩", "외돌개", "791 Seohong-dong, Seogwipo-si, Jeju-do, South Korea", "33.240063", "126.54573", "https://www.visitjeju.net/en/detail/view?contentsid=CNTS_000000000018409"], "falls": ["正房瀑布", "정방폭포", "37 Chilsimni-ro 214beon-gil, Seogwipo-si, Jeju-do, South Korea", "33.244854", "126.5718", "https://www.visitjeju.net/en/detail/view?contentsid=CONT_000000000500531"], "art": ["李仲燮美術館周邊", "이중섭미술관", "33 Lee Jung-seop-ro, Seogwipo-si, Jeju-do, South Korea", "33.2455473", "126.5644088", "https://www.visitjeju.net/en/themtour/view?contentsid=CNTS_300000000013541"], "snoopy": ["SNOOPY GARDEN 史努比庭園", "스누피가든", "930 Geumbaekjo-ro, Gujwa-eup, Jeju-si, Jeju-do, South Korea", "33.4424906", "126.7773313", "https://www.visitjeju.net/en/detail/view?contentsid=CNTS_200000000010956"], "peak": ["城山日出峰", "성산일출봉", "284-12 Ilchul-ro, Seongsan-eup, Seogwipo-si, Jeju-do, South Korea", "33.462147", "126.936424", "https://www.visitjeju.net/en/detail/view?contentsid=CONT_000000000500349"], "cape": ["涉地可支", "섭지코지", "262 Seopjikoji-ro, Seongsan-eup, Seogwipo-si, Jeju-do, South Korea", "33.4236948", "126.9296022", "https://www.visitjeju.net/en/detail/view?contentsid=CONT_000000000500343"], "eco": ["ECOLAND 森林小火車", "에코랜드테마파크", "1278-169 Beonyeong-ro, Jocheon-eup, Jeju-si, Jeju-do, South Korea", "33.4617075", "126.6703845", "https://www.visitjeju.net/en/detail/view?contentsid=CONT_000000000500438"]};
 const rows=[[0, "07:00", "rmq", "交通", 0, "示範航班；出發前另預留報到時間", "other", "台中國際機場出發"], [0, "10:00", "cju", "交通", 60, "韓國當地時間；示範飛行 120 分鐘，入境領行李", "other", "抵達濟州國際機場"], [0, "11:45", "car", "交通", 60, "接駁車交通預留 15 分鐘（示範，非即時班次）；確認保險與兒童座椅", "other", "LOTTE 租車取車（示範）"], [0, "13:15", "dragon", "景點", 35, "海岸散步", "drive"], [0, "14:15", "market", "購物", 75, "午餐及小吃，晚到可改簡餐", "drive"], [0, "16:15", "iho", "景點", 60, "海灘散步；圖釘為官方海灘位置", "drive"], [0, "18:00", "hotel", "住宿", 60, "入住、附近晚餐；示範飯店未訂房", "drive"], [1, "08:30", "hotel", "住宿", 15, "早餐後出發", "other", "住宿出發"], [1, "10:00", "handam", "景點", 60, "步道散步、咖啡", "drive"], [1, "11:45", "hyeop", "景點", 75, "海邊休息與附近午餐", "drive"], [1, "13:30", "hallim", "景點", 90, "園區步行；營業時間出發前再查", "drive"], [1, "15:45", "tea", "購物", 75, "茶點及伴手禮", "drive"], [1, "18:15", "hotel", "住宿", 60, "回住宿、晚餐", "drive", "返回住宿"], [2, "08:30", "hotel", "住宿", 15, "早餐後出發", "other", "住宿出發"], [2, "10:00", "auto", "景點", 100, "室內博物館；親子參觀", "drive"], [2, "13:00", "rock", "景點", 45, "西歸浦海岸，留意階梯", "drive"], [2, "14:30", "falls", "景點", 60, "留意步道與天候", "drive"], [2, "16:00", "art", "景點", 75, "附近街區散步、用餐；美術館開放另查", "drive"], [2, "19:00", "hotel", "住宿", 30, "回住宿休息", "drive", "返回住宿"], [3, "08:30", "hotel", "住宿", 15, "早餐後出發", "other", "住宿出發"], [3, "10:00", "snoopy", "景點", 150, "室內展館、戶外花園及午餐", "drive"], [3, "13:45", "peak", "景點", 75, "依長輩及兒童體力選擇步道", "drive"], [3, "15:45", "cape", "景點", 60, "海岸散步，留意風勢", "drive"], [3, "18:30", "hotel", "住宿", 60, "回住宿及晚餐", "drive", "返回住宿"], [4, "08:00", "hotel", "住宿", 30, "退房、確認行李", "other", "住宿退房"], [4, "09:45", "eco", "景點", 120, "森林小火車；天候及營業時間另查", "drive"], [4, "13:00", "market", "購物", 90, "午餐及最後採買", "drive"], [4, "15:30", "car", "交通", 60, "先加油、還車及搭接駁車", "drive", "LOTTE 租車還車（示範）"], [4, "17:15", "cju", "交通", 150, "接駁預留 15 分鐘（示範）；報到、托運及安檢", "other", "濟州國際機場報到"], [4, "20:15", "cju", "交通", 0, "示範航班；韓國當地時間 20:15 出發", "other", "濟州國際機場出發"], [4, "21:30", "rmq", "交通", 0, "台灣當地時間；示範飛行 135 分鐘", "other", "抵達台中國際機場"]];
 Object.assign(s.trip,{title:'JEJU 2027 · DEMO',subtitle:'濟州島五天四夜自駕｜官方地點資料・示範行程',budget:120000,weatherName:'濟州市',lat:'33.50',lng:'126.53',dayLabels:Object.fromEntries(DAYS.map((d,i)=>[d,['抵達・濟州市區','西線・海岸與茶園','南線・博物館與瀑布','東線・史努比與火山海岸','中部・採買與返程'][i]]))});
 const place=(key)=>{const [title,korean,address,lat,lng,official]=locations[key];return {title,korean,address,lat,lng,official,map:'',photo:'',hours:'',admission:'',parking:'',tips:'官方圖釘為景點參考位置，不一定是停車入口；營業資訊出發前確認。'};};
 s.events=rows.map((r,i)=>({...place(r[2]),id:'demo-e'+i,date:DAYS[r[0]],time:r[1],title:r[7]||locations[r[2]][0],category:r[3],duration:String(r[4]),note:r[5],travelMode:r[6],drive:({1:'120',2:'15',28:'15',29:'0',30:'135'})[i]||'',distance:i===29?'0':'',status:'候選'}));
 s.flights=legacyFlights().map((f,i)=>({...f,id:i?'demo-back':'demo-out',name:f.name+'（示範）',note:'示範航班及每人 20 kg 托運，非實際訂位'}));
 const hotel=place('hotel'),car=place('car');
 s.hotels=[{id:'demo-h0',name:hotel.title+'（示範）',address:hotel.address,map:'',checkin:DAYS[0],checkout:DAYS[4],note:'四晚同一間飯店；非實際訂房。'+hotel.official}];
 s.cars=[{id:'demo-car',name:car.title+'（示範）',address:car.address,map:'',pickup:DAYS[0],return:DAYS[4],note:'未預約；確認九人座與行李空間。'+car.official}];syncLegacy(s);
 const split=s.members.map(m=>m.id);
 s.expenses=[['機票','機票','TWD',64000,1,'m1','','weight'],['住宿','住宿','TWD',24000,1,'m2','','amount'],['租車','租車','TWD',16000,1,'m3','','equal'],['市場午餐','餐飲','KRW',80000,.023,'m4','demo-e26','equal']].map((r,i)=>({id:'demo-x'+i,date:DAYS[i===3?4:0],title:r[0]+'（示範）',category:r[1],currency:r[2],amount:r[3],rate:r[4],payer:r[5],split:[...split],event:r[6],method:r[7],allocation:r[7]==='weight'?Object.fromEntries(split.map((id,j)=>[id,j===7?1:2])):r[7]==='amount'?Object.fromEntries(split.map(id=>[id,3000])):{},payment:'信用卡',receipt:'',receiptUrl:'',fxSource:'manual',fxDate:'',note:'虛構測試金額與匯率，非實際交易或報價'}));
 s.shopping=[['柑橘巧克力','全家',8000,4,'m1','demo-e26'],['綠茶禮盒','長輩',15000,2,'m2','demo-e11'],['石頭爺爺鑰匙圈','成人',5000,3,'m3','demo-e26'],['史努比玩偶','兒童',12000,1,'m4','demo-e20']].map((r,i)=>({id:'demo-s'+i,title:r[0],audience:r[1],qty:r[3],price:r[2],currency:'KRW',rate:.023,fxSource:'manual',fxDate:'',date:s.events.find(e=>e.id===r[5]).date,event:r[5],owner:r[4],recipient:'',status:'待比價',sourceUrl:'',place:'',note:'示範商品、價格及匯率；實際庫存與售價待查'}));
 s.places=['snoopy','tea','eco','iho'].map((k,i)=>({...place(k),id:'demo-p'+i,category:'景點',duration:'60',note:'收藏範例',votes:i===0?['m1','m2']:[]}));
 s.tasks.forEach(t=>t.done=false);if(legacyPrep===true)addMemberPrep(s,split);else addSharedPrep(s);
 s.luggage=split.flatMap((owner,i)=>['去程','回程'].map((leg,j)=>({id:'demo-l'+i+'-'+j,owner,leg,kind:'托運',limit:'20',actual:'',note:'示範額度，請以機票為準'})));
 s.packing=split.map((owner,i)=>({id:'demo-pack'+i,owner,title:'換洗衣物',kind:'托運',weight:'',qty:1,packed:false,note:'個人打包示範'}));
 s.repayments=[{id:'demo-r0',date:DAYS[0],from:'m2',to:'m1',amount:1000,note:'示範還款，非實際交易'}];
 return validate(s);
}

function tripTemplate(id,start){const presets={family:['家庭自由行','', 'TWD','google',5,2,1],japan:['日本自由行','日本','JPY','google',4,2,0],korea:['韓國自由行','韓國','KRW','naver',5,2,0],weekend:['國內小旅行','台灣','TWD','google',2,2,0]};const p=presets[id];if(!p||!validDate(start))throw Error('無效範本');const end=new Date(Date.parse(start+'T00:00:00Z')+(p[4]-1)*86400000).toISOString().slice(0,10);return {template:id,title:p[0],country:p[1],currency:p[2],nav:p[3],start,end,adults:p[5],children:p[6]};}
function applyTripTemplate(n,id){if(!['family','japan','korea','weekend'].includes(id))throw Error('無效範本');const labels=id==='weekend'?['確認交通','確認住宿','準備行李']:['確認證件','確認航班／交通','確認住宿','準備行李','確認網路'];for(const title of labels)n.tasks.push({id:uid(),title,group:'行前準備',owner:'',due:'',done:false});return validate(n);}
function wikiCandidates(j){return (Array.isArray(j?.query?.search)?j.query.search:[]).filter(x=>Number.isSafeInteger(x.pageid)&&x.pageid>0&&typeof x.title==='string'&&x.title.trim()).slice(0,5).map(x=>({title:x.title.slice(0,200),url:'https://zh.wikipedia.org/?curid='+x.pageid}));}
// V1.5.4: safe adjacent-leg recalculation and grounded search candidates.
function deletePlannerStop(s,id){const e=s.events.find(x=>x.id===id);if(!e)return;const stops=s.events.filter(x=>x.date===e.date&&x.status!=='取消'),i=stops.findIndex(x=>x.id===id),next=i>=0?stops[i+1]:null;removeEvent(s,id);if(next){next.drive='';next.distance='';delete next.roadResult;}}
function pickerCandidates(payload){const pages=Object.values(payload?.query?.pages||{});return pages.flatMap(p=>{const c=Array.isArray(p?.coordinates)?p.coordinates.find(c=>c&&c.primary!==undefined)||p.coordinates[0]:null;if(!Number.isSafeInteger(p?.pageid)||p.pageid<=0||typeof p.title!=='string'||!p.title.trim()||!c||typeof c.lat!=='number'||typeof c.lon!=='number'||!coords({lat:String(c.lat),lng:String(c.lon)}))return [];return [{id:'wiki-'+p.pageid,title:p.title.slice(0,200),lat:String(c.lat),lng:String(c.lon),travelMode:'other',status:'候選'}]}).slice(0,15);}
function pendingRoadLegs(rows){return roadPlan(rows).legs.filter(l=>!l.road&&['drive','walk'].includes(l.mode)&&l.direct!==null&&(l.distanceSource!=='manual'||l.timeSource!=='manual'));}
// Photon API results are untrusted: accept only finite Point coordinates and bounded text.
// Offline public address reference. Name comes from the supplied booking card.
// The reference is the building address. It does not establish a business entrance.
const JEJU_ADDRESS={title:"Summer's House",address:'제주특별자치도 제주시 신성마을길 14-14',english:'14-14, Sinseongmaeul-gil, Jeju-si, Jeju-do',category:'住宿',lat:'33.4948988',lng:'126.4893983',source:'濟州市門牌 · 請核對入口',reference:'https://findby.co.kr/details/63116-501104848139-st-652b20a98c641f9e38947e06'};
const placeWords=s=>String(s||'').normalize('NFKC').toLowerCase().normalize('NFD').replace(/([a-z])\p{M}+/gu,'$1').normalize('NFC').replace(/[’‘ʼ']/g,'').replace(/[济韩东门场园馆铁岛台湾树龙头桥滨滩艺术馆尔购卖乐厅饮国广马条归来卫线]/g,c=>({'济':'濟','韩':'韓','东':'東','门':'門','场':'場','园':'園','馆':'館','铁':'鐵','岛':'島','湾':'灣','树':'樹','龙':'龍','头':'頭','桥':'橋','滨':'濱','滩':'灘','艺':'藝','术':'術','尔':'爾','购':'購','卖':'賣','乐':'樂','厅':'廳','饮':'飲','国':'國','广':'廣','马':'馬','条':'條','归':'歸','来':'來','卫':'衛','线':'線'}[c]||c));
const simplePlace=s=>placeWords(s).replace(/[^\p{L}\p{N}]/gu,'');
const placeTokens=s=>placeWords(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

function addressHint(q,area=''){
 const name=simplePlace(q),a=String(area||'').trim();
 const street=/(?:14[-‐‑–－]14[,\s，]*sinseongmaeul[-\s]*gil|신성마을길\s*14[-‐‑–－]14)(?![0-9a-z-])/i;
 const listed=/^(?:jejusi|jeju|濟州市?|濟州島|제주시?)?summers?house(?:jejusi|jeju|濟州市?|濟州島|제주시?)?$/.test(name);
 if(street.test(String(q).normalize('NFKC'))||listed&&(!a||/濟州|济州|제주|jeju|^韓國$|^南韓$|^韩国$|^(?:south )?korea$|^대한민국$|^한국$|^kr$/i.test(a)))return {...JEJU_ADDRESS};
 return null;
}
// Parse explicit pins first; Google camera centres are only unverified custom candidates.
function parsePlaceInput(value){
 const s=String(value||'').normalize('NFKC').trim().replaceAll('−','-');
 function point(a,b,name=''){
  const decimal=/^[+-]?\d{1,3}(?:\.\d+)?$/;
  if(!decimal.test(a)||!decimal.test(b)||!coords({lat:a,lng:b}))return null;
  const lat=String(Number(a)),lng=String(Number(b));
  return {lat,lng,address:'',title:name.trim().slice(0,160)||lat+', '+lng,category:'景點',source:'貼上的座標 · 請核對位置',pin:true};
 }
 function pair(t){
  const r=String(t||'').trim().match(/^([+-]?\d{1,3}(?:\.\d+)?)\s*[,、]\s*([+-]?\d{1,3}(?:\.\d+)?)(?:\s*\(([^()]+)\))?$/)||
   String(t||'').trim().match(/^([+-]?\d{1,3}\.\d+)\s+([+-]?\d{1,3}\.\d+)$/);
  return r?point(r[1],r[2],r[3]):null;
 }
 const direct=pair(s);
 if(direct)return {hit:direct};
 const cameraPoint=(lat,lng,name='')=>{const h=point(lat,lng,name);return h?{...h,camera:true,source:'地圖中心座標 · 非已驗證地標'}:null;};
 const rawCamera=s.match(/^@([+-]?\d{1,3}(?:\.\d+)?),\s*([+-]?\d{1,3}(?:\.\d+)?)(?:,\d+(?:\.\d+)?z)?$/i);
 if(rawCamera){const hit=cameraPoint(rawCamera[1],rawCamera[2]);return hit?{hit,warning:'已解析地圖中心；請先確認實際地點。'}:{warning:'座標超出範圍，請確認緯度與經度。'};}

 if(s.startsWith('@'))return {warning:'地圖中心座標格式不正確，請核對緯度與經度。'};
 const link=s.match(/https?:\/\/[^\s<>"「」]+/i)?.[0];
 if(!link)return /(?:\w+:\/\/|^(?:geo:|www\.|[+-]?\d+(?:\.\d+)?\s*[,、 ]\s*[+-]?\d+(?:\.\d+)?$))/i.test(s)?{warning:'請確認座標順序與範圍，格式為「緯度, 經度」。'}:null;
 const unknown={warning:'這個連結沒有可辨識的地標座標。請先開啟地圖，長按正確位置，再複製「緯度, 經度」或貼上門牌。'};
 try{
  const u=new URL(link),h=u.hostname,p=u.searchParams;
  if(u.protocol!=='https:'||u.username||u.password||u.port)return unknown;
  let hit=null,lookup='';
  if(/^(?:(?:www|maps)\.)?google\.(?:com|com\.tw|co\.jp|co\.kr|com\.hk|co\.uk|de|fr|ca|es|it|com\.au)$/.test(h)&&(u.pathname.startsWith('/maps')||h.startsWith('maps.'))){
   const path=decodeURIComponent(u.pathname);
   const name=path.match(/^\/maps\/(?:place|search)\/([^/]+)/)?.[1]||p.get('query')||p.get('q')||'';
   const clean=name.replace(/\+/g,' ').trim().slice(0,150);
   if(clean&&!pair(clean)&&!/^[@!]/.test(clean)&&!/^https?:/i.test(clean)&&!/^[+\-\d.,\s]+$/.test(clean))lookup=clean;
   const pins=[...path.matchAll(/!3d([+-]?\d+(?:\.\d+)?)!4d([+-]?\d+(?:\.\d+)?)(?=[!/?]|$)/g)];
   if(pins.length===1)hit=point(pins[0][1],pins[0][2],lookup);
   if(!pins.length)hit=pair(p.get('query'))||pair(p.get('q'))||pair(p.get('destination'))||pair(path.match(/^\/maps\/(?:place|search)\/([^/]+)/)?.[1]);
   // Only a single valid Google Maps viewport coordinate, never an opaque short link.
   if(!hit&&!pins.length&&!path.startsWith('/maps/dir/')){const cameras=[...path.matchAll(/(?:^|\/)@([+-]?\d{1,3}(?:\.\d+)?),([+-]?\d{1,3}(?:\.\d+)?)(?=,|\/|$)/g)];if(cameras.length===1)hit=cameraPoint(cameras[0][1],cameras[0][2],lookup);}
  }else if(/^(?:www\.)?openstreetmap\.org$/.test(h)){
   hit=point(p.get('mlat')||'',p.get('mlon')||'');
  }else if(h==='maps.apple.com'){
   hit=pair(p.get('coordinate'))||pair(p.get('q'))||pair(p.get('daddr'));
   if(!hit&&p.get('q')&&!/^https?:/i.test(p.get('q')))lookup=p.get('q').trim().slice(0,150);
  }else if(h==='map.kakao.com'){
   const m=decodeURIComponent(u.pathname).match(/^\/link\/(?:map|to)\/([^,]+),([^,]+),([^,/]+)\/?$/);
   if(m)hit=point(m[2],m[3],m[1]);
  }else if(/^(?:m\.)?map\.naver\.com$/.test(h)){
   hit=point(p.get('lat')||p.get('dlat')||'',p.get('lng')||p.get('dlng')||'');
  }
  return hit?{hit:{...hit,map:safeMap(link)||''},...(hit.camera?{warning:'已解析地圖中心；請在地圖核對後再加入。',lookup}: {})}:lookup?{...unknown,lookup}:unknown;
 }catch{return unknown}
}
// Local candidates are from the selected trip only. Keep stable favorite identity.
function savedPlaces(s,q,area='',opts={}){
 const key=simplePlace(q),out=[],hint=key.length>=2?addressHint(q,area):null,plan=placeQueryPlan(q,area,s.trip?.country);
 if(!key&&!opts.allowEmpty||key.length===1)return [];
 if(hint)out.push({...hint,sourceKind:'reference',countrycode:'KR'});
 for(const [kind,source] of [['places','收藏景點'],['hotels','本旅程住宿'],['cars','本旅程租車'],['events','本旅程行程']]){
  const list=(s[kind]||[]).filter(x=>kind!=='events'||x.status!=='取消');
  for(const item of list){
   const title=item.name||item.title||'',located=coords(item);
   if(!title||!located&&!opts.includeUnlocated)continue;
   const favoriteId=kind==='places'?item.id:kind==='events'?(s.places||[]).some(p=>p.id===item.sourcePlace)?item.sourcePlace:'':'';
   const result={title,address:item.address||'',korean:item.korean||'',lat:located?item.lat:'',lng:located?item.lng:'',category:item.category||(kind==='hotels'?'住宿':kind==='cars'?'交通':'景點'),source,sourceKind:kind,localId:item.id,favoriteId,unlocated:!located};
   if(!key||placeMatch(result,plan).match>0)out.push(result);
  }
 }
 return rankPlaceCandidates(out,q,area,s.trip?.country,{localOnly:true,limit:opts.limit||20});
}
function extraPlaceTerms(q){
 const text=String(q).normalize('NFKC').trim().replace(/[’‘ʼ]/g,"'"),street=text.match(/^(\d+(?:-\d+)?)\s*,?\s+([a-z0-9-]+-(?:gil|ro|daero))\b/i);
 const variants=[];
 if(street)variants.push(street[2]+' '+street[1],street[1]+' '+street[2]);
 if(text.includes("'"))variants.push(text,text.replaceAll("'",""));
 if(/[（(]/.test(text))variants.push(text.replace(/\([^)]*\)/g,' ').trim());
 return [...new Set(variants)].filter(t=>t&&t!==q);
}
function placeSearchLinks(q,area=''){
 q=String(q||'').trim().slice(0,220);
 if(!q||parsePlaceInput(q))return [];
 const hint=addressHint(q,area),a=String(area||'').trim().slice(0,100),region=searchRegion(a);
 const plan=placeQueryPlan(q,a,a),alias=plan.aliases.length&&!plan.generic?plan.terms:[],english=alias.find(t=>/^[a-z0-9]/i.test(t)),local=alias.find(t=>/[가-힣]/.test(t));
 const query=[q,a&&!q.includes(a)?a:''].filter(Boolean).join(' '),ko=hint?.address||[local||q,local?placeSearchArea(a,local):a&&!q.includes(a)?a:''].filter(Boolean).join(' '),google=[english||q,english?placeSearchArea(a,english):a&&!q.includes(a)?a:''].filter(Boolean).join(' ');
 const g=['Google 地圖','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(hint?.english||google)];
 const w=['網頁搜尋','https://www.google.com/search?q='+encodeURIComponent(query)];
 const osm=['OpenStreetMap','https://www.openstreetmap.org/search?query='+encodeURIComponent(query)];
 const kr=[['NAVER 地圖','https://map.naver.com/p/search/'+encodeURIComponent(ko)],['KakaoMap','https://map.kakao.com/?q='+encodeURIComponent(ko)]];
 return region==='KR'||hint||/[가-힣]/.test(q)?[...kr,g,w]:[g,osm,w,...(!a?kr:[])];
}


function photonCandidates(payload){
 const out=[],seen=new Set();
 for(const f of (Array.isArray(payload?.features)?payload.features:[]).slice(0,40)){
  const p=f?.properties,g=f?.geometry;if(!p||g?.type!=='Point'||!Array.isArray(g.coordinates)||g.coordinates.length!==2)continue;
  const [lng,lat]=g.coordinates;if(typeof lat!=='number'||typeof lng!=='number'||!coords({lat:String(lat),lng:String(lng)}))continue;
  const txt=v=>typeof v==='string'?v.trim().slice(0,200):'',title=txt(p.name)||[txt(p.street),txt(p.housenumber)].filter(Boolean).join(' ')||txt(p.city)||txt(p.locality);if(!title)continue;
  const address=[txt(p.street),txt(p.housenumber),txt(p.district),txt(p.city),txt(p.county),txt(p.state),txt(p.postcode),txt(p.country)].filter((v,i,a)=>v&&a.indexOf(v)===i&&v!==title).join(' · ').slice(0,400);
  const oid=(typeof p.osm_id==='number'&&Number.isSafeInteger(p.osm_id)&&p.osm_id>0||typeof p.osm_id==='string'&&/^\d{1,18}$/.test(p.osm_id))&&/^[NWR]$/i.test(p.osm_type||'')?String(p.osm_type).toUpperCase()+p.osm_id:'';
  const key=oid||[simplePlace(title),lat.toFixed(6),lng.toFixed(6)].join('|');if(seen.has(key))continue;seen.add(key);
  const osmKey=txt(p.osm_key),osmValue=txt(p.osm_value),category=osmKey==='shop'?'購物':osmKey==='amenity'&&/^(restaurant|cafe|fast_food|bar|food_court|ice_cream)$/.test(osmValue)?'餐飲':osmKey==='tourism'&&/^(hotel|hostel|guest_house|motel|apartment|camp_site)$/.test(osmValue)?'住宿':/^(aeroway|railway|public_transport)$/.test(osmKey)||osmValue==='bus_station'?'交通':'景點';
  const local=txt(p['name:ko']||p.name_ko||p.names?.ko||p['name:ja']||p.name_ja||p.names?.ja)||(/[가-힣ぁ-ゟ゠-ヿ]/.test(title)?title:'');
  const english=txt(p['name:en']||p.name_en||p.names?.en);
  const countrycode=txt(p.countrycode||p.country_code).toUpperCase();
  out.push({id:'photon-'+out.length,title,address,lat:String(lat),lng:String(lng),category,korean:local,english,countrycode:/^[A-Z]{2}$/.test(countrycode)?countrycode:'',city:txt(p.city||p.county),country:txt(p.country),osmId:oid,osmKey,osmValue,sourceKind:'online',travelMode:'other',status:'候選'});if(out.length>=10)break;
 }
 return out;
}
// Nominatim-compatible JSON search; only a configurable, explicitly enabled backend.
function nominatimURL(endpoint,query,area='',country=''){
 const u=new URL(endpoint),q=String(query||'').trim().slice(0,150),a=String(area||'').trim().slice(0,100);
 if(!q||parsePlaceInput(q)||parsePlaceInput(a)||u.username||u.password||u.search||u.hash||!['https:','http:'].includes(u.protocol))throw Error('不支援的搜尋端點或地名');
 const region=placeCountry(a||country),countryOnly=region&&COUNTRY_NAMES[region]?.some(x=>simplePlace(x)===simplePlace(a));
 u.searchParams.set('q',countryOnly?q:[q,a&&!simplePlace(q).includes(simplePlace(a))?a:''].filter(Boolean).join(', '));
 u.searchParams.set('format','jsonv2');u.searchParams.set('addressdetails','1');u.searchParams.set('namedetails','1');u.searchParams.set('limit','8');u.searchParams.set('accept-language','zh-TW,zh,en,ko,ja');if(region)u.searchParams.set('countrycodes',region.toLowerCase());return u.href;
}
function nominatimCandidates(payload){
 if(!Array.isArray(payload))return [];
 const txt=v=>typeof v==='string'?v.trim().slice(0,200):'';
 return photonCandidates({features:payload.slice(0,20).flatMap(p=>{
  if(!p||!['string','number'].includes(typeof p.lat)||!['string','number'].includes(typeof p.lon)||String(p.lat).trim()===''||String(p.lon).trim()==='')return [];
  const lat=Number(p.lat),lng=Number(p.lon);if(!Number.isFinite(lat)||!Number.isFinite(lng)||!coords({lat:String(lat),lng:String(lng)}))return [];
  const a=p.address||{},n=p.namedetails||{},name=txt(p.name)||txt(n.name)||[txt(a.road||a.pedestrian),txt(a.house_number)].filter(Boolean).join(' ')||txt(p.display_name).split(',')[0];
  const osm=({node:'N',way:'W',relation:'R'})[p.osm_type]||'';
  return [{geometry:{type:'Point',coordinates:[lng,lat]},properties:{name,street:txt(a.road||a.pedestrian),housenumber:txt(a.house_number),district:txt(a.suburb||a.city_district),city:txt(a.city||a.town||a.village||a.municipality),county:txt(a.county),state:txt(a.state),postcode:txt(a.postcode),country:txt(a.country),countrycode:txt(a.country_code),osm_id:p.osm_id,osm_type:osm,osm_key:txt(p.category||p.class),osm_value:txt(p.type),'name:ko':txt(n['name:ko']),'name:ja':txt(n['name:ja']),'name:en':txt(n['name:en']),display_name:txt(p.display_name)}}];
 })}).map(x=>({...x,source:'Nominatim / OSM',provider:'nominatim'}));
}
function photonURL(query,area='',center=null,lang=''){const q=String(query||'').trim().slice(0,150),a=String(area||'').trim().slice(0,100),codes={'台灣':'TW','臺灣':'TW','台湾':'TW','Taiwan':'TW','韓國':'KR','南韓':'KR','South Korea':'KR','한국':'KR','日本':'JP','Japan':'JP','香港':'HK','新加坡':'SG','泰國':'TH','美國':'US','英國':'GB','法國':'FR','澳洲':'AU','越南':'VN','中國':'CN'};const u=new URL('https://photon.komoot.io/api/');const code=codes[a]||Object.entries(COUNTRY_NAMES).find(([,names])=>names.some(n=>simplePlace(n)===simplePlace(a)))?.[0];u.searchParams.set('q',q?(code?q:[q,a].filter(Boolean).join(' ')):a);u.searchParams.set('limit','10');if(q&&code)u.searchParams.set('countrycode',code);if(center&&coords(center)){u.searchParams.set('lat',center.lat);u.searchParams.set('lon',center.lng);u.searchParams.set('zoom','12');}if(['en','de','fr','it'].includes(lang))u.searchParams.set('lang',lang);return u.href;}
// Regional aliases are search hints only, never fabricated coordinates.
const PLACE_ALIASES=[
 ['KR',['史努比','史努比庭園','史努比花園','史努比花园','snoopy garden','스누피가든'],['Snoopy Garden','스누피가든']],
 ['KR',['黑豬肉一條街','黑豬肉街','黑豬一條街','黑猪肉一条街','Black Pork Street','흑돼지거리'],['Black Pork Street','흑돼지거리']],
 ['KR',['偶來市場','偶來每日市場','西歸浦偶來市場','西归浦偶来市场','Olle Market','Seogwipo Maeil Olle Market','서귀포매일올레시장'],['Seogwipo Maeil Olle Market','서귀포매일올레시장']],
 ['KR',['濟州機場','濟州國際機場','Jeju International Airport','제주국제공항'],['Jeju International Airport','제주국제공항']],
 ['KR',['龍頭岩','龍頭巖','Yongduam Rock','용두암'],['Yongduam Rock','용두암']],
 ['KR',['挾才海水浴場','挾才海灘','Hyeopjae Beach','협재해수욕장'],['Hyeopjae Beach','협재해수욕장']],
 ['KR',['正房瀑布','Jeongbang Waterfall','정방폭포'],['Jeongbang Waterfall','정방폭포']],
 ['KR',['涯月','涯月海岸','Aewol','애월'],['Aewol','애월']],
 ['KR',['東門夜市','Dongmun Market','동문시장'],['Dongmun Traditional Market','동문재래시장']],

 ['KR',['東門市場','东门市场','濟州東門市場','동문시장','동문재래시장'],['Dongmun Traditional Market','동문재래시장']],
 ['KR',['城山日出峰','城山日出峯','성산일출봉'],['Seongsan Ilchulbong','성산일출봉']],
 ['KR',['梨湖紅白馬燈塔','梨湖海水浴場','梨湖燈塔','이호테우해수욕장'],['Iho Tewoo Beach','이호테우해수욕장']],
 ['KR',['道頭洞彩虹海岸','彩虹海岸','도두동 무지개해안도로'],['Dodu Rainbow Coastal Road','도두동 무지개해안도로']],
 ['KR',['綠茶博物館','雪綠茶博物館','오설록'],['O sulloc Tea Museum','오설록 티뮤지엄']],
 ['KR',['牛島','우도'],['Udo','우도']],['KR',['漢拏山','漢拿山','한라산'],['Hallasan','한라산']],
 ['KR',['咖啡廳','咖啡店','咖啡馆'],['카페','cafe']],['KR',['餐廳','餐厅','美食'],['음식점','restaurant']],['KR',['超市','超級市場'],['마트','supermarket']],['KR',['住宿','飯店','酒店','旅館'],['호텔','hotel']],
 ['JP',['東京鐵塔','東京塔','东京塔'],['Tokyo Tower','東京タワー']],['JP',['晴空塔','天空樹'],['Tokyo Skytree','東京スカイツリー']],['JP',['環球影城','大阪環球影城','USJ','Universal Studios Japan'],['Universal Studios Japan','ユニバーサル・スタジオ・ジャパン']],['JP',['清水寺','Kiyomizu-dera','きよみずでら'],['Kiyomizu-dera','清水寺']],['JP',['道頓堀','Dotonbori','道頓堀'],['Dotonbori','道頓堀']],['JP',['東京迪士尼海洋','迪士尼海洋','DisneySea'],['Tokyo DisneySea','東京ディズニーシー']],['JP',['咖啡廳','咖啡店'],['カフェ','cafe']],['JP',['餐廳','餐厅'],['レストラン','restaurant']],
 ['',['機場','机场'],['airport']],['',['博物館','博物馆'],['museum']],['',['動物園','动物园'],['zoo']],['',['咖啡廳','咖啡店'],['cafe']],['',['餐廳','餐厅'],['restaurant']],['',['住宿','飯店','酒店','旅館'],['hotel']],['',['超市','超級市場'],['supermarket']]
];
function searchRegion(area,country=''){const v=String(area||country).trim();if(/韓國|韩国|南韓|濟州|济州|首爾|釜山|Korea|Jeju|한국|제주/i.test(v))return 'KR';if(/日本|東京|东京|大阪|京都|Japan|Tokyo|Osaka|日本国/i.test(v))return 'JP';if(!area)return '';return '';}
function placeSearchTerms(q,area='',country=''){const text=String(q||'').trim().slice(0,150),key=simplePlace(text),region=searchRegion(area,country)||(!area||!/台灣|臺灣|台湾|Taiwan|香港|中國|中国|China|美國|美国|USA|英國|UK|新加坡|Singapore|泰國|Thailand|越南|Vietnam|法國|France|澳洲|Australia/i.test(area)?searchRegion(country):'');const row=PLACE_ALIASES.find(([r,n])=>(r===region||!r)&&n.some(x=>simplePlace(x)===key));return [...new Set([...(row?row[2]:[]),text])].filter(Boolean).slice(0,3);}
function placeSearchArea(area,term){const a=String(area||'').trim(),ko=/[\uac00-\ud7af]/.test(term),ja=/[\u3040-\u30ff]/.test(term);const names={ '濟州':['Jeju','제주'],'濟州島':['Jeju','제주'],'济州岛':['Jeju','제주'],'濟州市':['Jeju-si','제주시'],'济州市':['Jeju-si','제주시'],'西歸浦':['Seogwipo','서귀포'],'西歸浦市':['Seogwipo','서귀포시'],'首爾':['Seoul','서울'],'釜山':['Busan','부산'],'東京':['Tokyo','東京'],'大阪':['Osaka','大阪'],'京都':['Kyoto','京都']};return Object.hasOwn(names,a)?names[a][ko||ja?1:0]:a;}
function wikiPlaceTerms(payload,region){const langs=region==='KR'?['ko','en']:region==='JP'?['ja','en']:['en'];const pages=Object.values(payload?.query?.pages||{});const out=[];for(const p of pages){if(!Array.isArray(p?.coordinates)||!p.coordinates.some(c=>typeof c.lat==='number'&&typeof c.lon==='number'&&coords({lat:String(c.lat),lng:String(c.lon)})))continue;for(const l of langs){const x=p.langlinks?.find?.(v=>v.lang===l);const t=x?.title||x?.['*'];if(typeof t==='string'&&t.trim()&&t.length<=150)out.push(t.trim());}if(out.length)break;}return [...new Set(out)].slice(0,2);}
const PLACE_REGIONS=[
 ['KR','濟州',['濟州島','濟州市','濟州','Jeju Island','Jeju-si','Jeju','제주시','제주']],
 ['KR','西歸浦',['西歸浦市','西歸浦','Seogwipo','서귀포시','서귀포']],
 ['KR','首爾',['首爾','Seoul','서울']],['KR','釜山',['釜山','Busan','부산']],
 ['JP','東京',['東京','Tokyo','とうきょう']],['JP','大阪',['大阪','Osaka','おおさか']],['JP','京都',['京都','Kyoto']],
 ['TW','新竹',['新竹市','新竹','Hsinchu']],['TW','台北',['台北市','臺北市','台北','臺北','Taipei']],
 ['TW','台中',['台中市','臺中市','台中','臺中','Taichung']],['TW','高雄',['高雄市','高雄','Kaohsiung']],
 ['CN','上海',['上海','Shanghai']],['CN','北京',['北京','Beijing']],
 ['HK','香港',['香港','Hong Kong']],['SG','新加坡',['新加坡','Singapore']]
];
const COUNTRY_NAMES={KR:['韓國','南韓','South Korea','Korea','대한민국','한국','KR'],JP:['日本','Japan','日本国','JP'],TW:['台灣','臺灣','Taiwan','TW'],CN:['中國','China','CN'],HK:['香港','Hong Kong','HK'],SG:['新加坡','Singapore','SG'],TH:['泰國','Thailand','TH'],US:['美國','United States','USA','US'],GB:['英國','United Kingdom','UK','GB'],FR:['法國','France','FR'],AU:['澳洲','Australia','AU'],VN:['越南','Vietnam','VN']};
function placeCountry(area=''){
 const key=simplePlace(area);if(!key)return '';
 for(const [code,labels] of Object.entries(COUNTRY_NAMES))if(labels.some(x=>simplePlace(x)===key))return code;
 const region=PLACE_REGIONS.find(([,name,names])=>[name,...names].some(x=>simplePlace(x)===key));return region?.[0]||'';
}
function placeQueryPlan(q,area='',country=''){
 const text=String(q||'').normalize('NFKC').trim().replace(/\s+/g,' ').slice(0,150),chosen=String(area||'').trim(),home=String(country||'').trim();
 let query=text,searchArea=chosen||home,embedded='';
 // Strip only a recognisable standalone city at either end (also common CJK compact prefixes).
 for(const [code,label,names] of PLACE_REGIONS){
  for(const name of [...names].sort((a,b)=>b.length-a.length)){
   const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),cjk=/[\u3400-\u9fff가-힣]/.test(name),sep=cjk?'[\\s,，·・]*':'[\\s,，·・]+';
   const re1=new RegExp('^'+escaped+sep+'(.+)$','i'),re2=new RegExp('^(.+?)'+sep+escaped+'$','i');
   const m=text.match(re1)||text.match(re2);
   if(m&&simplePlace(m[1]).length>=2){
    // Do not silently override a specifically chosen different region.
    if(!chosen||simplePlace(chosen)===simplePlace(home)||placeCountry(chosen)===code&&COUNTRY_NAMES[code]?.some(x=>simplePlace(x)===simplePlace(chosen))||names.some(x=>simplePlace(x)===simplePlace(chosen))){
     query=m[1].trim();searchArea=label;embedded=label;
    }break;
   }
  }
  if(embedded)break;
 }
 const region=placeCountry(searchArea),aliasRegion=region||placeCountry(home),key=simplePlace(query);
 const row=PLACE_ALIASES.find(([r,n,terms])=>(r===aliasRegion||!r)&&[...n,...terms].some(x=>simplePlace(x)===key||simplePlace(x)===simplePlace(text)));
 const terms=[...new Set([...(row?row[2]:[]),query,...extraPlaceTerms(query),text])].filter(Boolean).slice(0,5);
 return {query,text,area:searchArea,region,embedded,terms,aliases:row?[...row[1],...row[2]]:[],aliasLabel:row&&/[\u3400-\u9fff]/.test(row[1][0])?row[1][0]:'',generic:genericPlaceCategory(query)};
}
function genericPlaceCategory(q){
 const k=simplePlace(q);
 if(['咖啡廳','咖啡店','咖啡館','cafe','카페','カフェ','餐廳','美食','餐飲','restaurant','음식점','レストラン'].some(x=>simplePlace(x)===k))return '餐飲';
 if(['住宿','飯店','酒店','旅館','hotel','호텔'].some(x=>simplePlace(x)===k))return '住宿';
 if(['超市','超級市場','supermarket','마트','購物','商店'].some(x=>simplePlace(x)===k))return '購物';
 if(['機場','airport','車站','station'].some(x=>simplePlace(x)===k))return '交通';
 return '';
}
function placeMatch(h,plan){
 const title=[h.title,h.korean,h.english].filter(Boolean),names=title.map(simplePlace),address=simplePlace(h.address),terms=[...new Set([plan.query,...plan.aliases,...plan.terms].map(simplePlace).filter(x=>x.length>=2))];
 let match=0;
 for(const k of terms){
  if(names.includes(k))match=Math.max(match,100);
  else if(names.some(n=>n.includes(k)))match=Math.max(match,76);
  else if(names.some(n=>n.length>=3&&k.includes(n)))match=Math.max(match,57);
  else if(address.includes(k))match=Math.max(match,48);
 }
 const tokens=placeTokens(plan.query).filter(x=>x.length>1);
 if(tokens.length>=2){
  const nameWords=title.flatMap(placeTokens),addressWords=placeTokens(h.address),all=[...nameWords,...addressWords];
  if(tokens.every(x=>nameWords.some(v=>v===x||v.startsWith(x))))match=Math.max(match,88);
  else if(tokens.every(x=>all.some(v=>v===x||v.startsWith(x))))match=Math.max(match,64);
 }
 if(plan.generic&&h.category===plan.generic)match=Math.max(match,66);
 // Do not treat a generic category or same coordinates alone as proof of identity.
 const region=String(h.countrycode||'').toUpperCase()||placeCountry(h.country);
 const foreign=!!(plan.region&&region&&region!==plan.region);
 const areaNames=PLACE_REGIONS.find(([,name,names])=>[name,...names].some(x=>simplePlace(x)===simplePlace(plan.area)))?.[2]||[];
 const areaMatch=areaNames.some(x=>simplePlace(x).length>=2&&simplePlace([h.title,h.city,h.address].join(' ')).includes(simplePlace(x)));
 const priority=h.sourceKind==='places'?22:h.sourceKind==='reference'?18:h.sourceKind==='hotels'||h.sourceKind==='cars'?15:h.sourceKind==='events'?12:0;
 const relevance=match+priority+(areaMatch?15:0)+(region&&region===plan.region?9:0)-(foreign?80:0)-(h.unlocated?18:0);
 return {match,relevance,foreign,areaMatch,exact:match>=100};
}
function sameSearchPlace(a,b,plan){
 // Different explicit favorites stay separate, including same-building businesses.
 if(a.favoriteId&&b.favoriteId&&a.favoriteId!==b.favoriteId)return false;
 if(a.favoriteId&&a.favoriteId===b.favoriteId)return true;
 if(a.osmId&&b.osmId&&a.osmId===b.osmId)return true;
 if(!coords(a)||!coords(b))return a.sourceKind===b.sourceKind&&a.localId&&a.localId===b.localId;
 const d=airDistance(a,b);if(d===null||d>0.035)return false;
 const names=x=>[x.title,x.korean,x.english].map(simplePlace).filter(Boolean);
 const aa=names(a),bb=names(b);
 if(aa.some(x=>bb.includes(x)))return true;
 // For an explicit, non-generic bilingual alias only: require both names
 // to match the same alias family and be close, never just shared coordinates.
 const aliases=plan?.generic?[]:(plan?.aliases||[]).map(simplePlace);
 return aliases.length>0&&aa.some(x=>aliases.includes(x))&&bb.some(x=>aliases.includes(x));
}
function rankPlaceCandidates(items,q,area='',country='',opts={}){
 const plan=placeQueryPlan(q,area,country),rows=[];
 for(const h of items||[]){
  if(!h?.title||(!coords(h)&&!h.unlocated))continue;
  const m=placeMatch(h,plan);if(opts.localOnly&&plan.query&&!m.match)continue;
  // Explicit foreign online hits are not thrown away, but clearly labelled and deprioritized.
  const aliasLabel=plan.aliasLabel&&m.match>=100&&!plan.generic?plan.aliasLabel:'';
  const ranked={...h,aliasLabel,matchScore:m.match,foreign:m.foreign,relevance:m.relevance,matchLabel:m.foreign?'其他國家':m.match>=100?'名稱相符':m.match>=76?'名稱接近':m.match>=48?'相關候選':'其他候選'};
  // First keep all candidates, then sort before combining, prioritising a real favorite.
  rows.push(ranked);
 }
 rows.sort((a,b)=>Number(a.foreign)-Number(b.foreign)||b.relevance-a.relevance||b.matchScore-a.matchScore);
 const result=[];
 for(let h of rows){
  const i=result.findIndex(x=>sameSearchPlace(x,h,plan));
  if(i<0){result.push(h);continue;}
  const cur=result[i],winner=h.favoriteId&&!cur.favoriteId?h:cur,other=winner===h?cur:h;
  // A linked favorite owns its existing location data; fill only display aliases,
  // not the underlying stored coordinates, map or address.
  result[i]={...winner,korean:winner.korean||other.korean||'',english:winner.english||other.english||'',aliasLabel:winner.aliasLabel||other.aliasLabel||'',osmId:winner.osmId||other.osmId||''};
 }
 const focused=plan.query&&!plan.generic&&result.some(x=>!x.foreign&&x.matchScore>=100)?result.filter(x=>x.matchScore>0||x.sourceKind!=='online'):result;
 return focused.slice(0,opts.limit||12).map((x,i)=>({...x,id:'choice-'+i}));
}
function alreadyScheduled(s,date,h){
 return s.events.some(x=>x.date===date&&x.status!=='取消'&&(
  h.favoriteId&&x.sourcePlace===h.favoriteId||
  simplePlace(x.title)===simplePlace(h.title)&&(!coords(x)||!coords(h)||airDistance(x,h)<=0.035)
 ));
}
const PREP_TEMPLATE=[['證件','確認護照或身分證'],['證件','確認入境文件／簽證需求'],['行李','準備衣物與盥洗用品'],['行李','確認手提／托運行李限制'],['健康','準備個人常用藥品'],['通訊','確認手機網路及充電設備'],['行前','確認集合時間與交通資訊'],['行前','確認旅遊保險需求']];
function prepTemplateId(owner,index){if(owner.length<=86)return 'prep-'+owner+'-'+index;let a=2166136261,b=0x9e3779b9;for(const c of owner){a=Math.imul(a^c.charCodeAt(0),16777619);b=Math.imul(b^c.charCodeAt(0),2246822519);}return 'prep-long-'+(a>>>0).toString(16)+'-'+(b>>>0).toString(16)+'-'+index;}
// The choices belong to the trip. Store only the chosen labels on records.
const labelText=value=>String(value??'').normalize('NFKC').trim().replace(/\s+/gu,' ');
const labelKey=value=>labelText(value).toLowerCase();
function uniqueLabels(values){
 const matched=new Map();
 for(const value of values){
  const key=labelKey(value);
  if(key&&!matched.has(key))matched.set(key,String(value).trim());
 }
 return [...matched.values()];
}
function prepGroups(s,owner=''){
 const shared=s.tasks.filter(t=>!t.owner),own=owner?s.tasks.filter(t=>t.owner===owner):[];
 return uniqueLabels([...shared,...own].map(t=>labelKey(t.group)?t.group:'其他'));
}
function familyNames(s){return uniqueLabels(s.members.map(m=>m.family));}
function chooseLabel(value,options,maximum){
 const clean=labelText(value);
 if(!clean||clean.length>maximum)throw Error('請填寫 1 到 '+maximum+' 個字的名稱。');
 return options.find(x=>labelKey(x)===labelKey(clean))||clean;
}
// Merge only V3.0's unaltered per-person template records when explicitly requested.
// Titles, deadlines, notes or other customizations on private tasks must survive.
function addSharedPrep(s){
 let added=0,merged=0;
 for(const [i,[group,title]] of PREP_TEMPLATE.entries()){
  const id='tb-shared-prep-'+i;
  let row=s.tasks.find(t=>!t.owner&&(t.id===id||labelKey(t.title)===labelKey(title)));
  const old=s.tasks.filter(t=>t.owner&&t.id===prepTemplateId(t.owner,i)&&t.group===group&&t.title===title&&!t.due&&
   Object.keys(t).every(k=>['id','title','owner','due','group','done'].includes(k)));
  if(!row){
   if(s.tasks.some(t=>t.id===id))throw Error('基本清單識別碼已使用，請先檢查既有事項。');
   row={id,owner:'',group,title,due:'',done:false};
   s.tasks.push(row);added++;
  }
  if(old.length&&labelKey(row.title)===labelKey(title)){
   row.memberDone=Object.fromEntries(s.members.map(m=>[m.id,sharedPrepDone(row,m.id)||old.some(t=>t.owner===m.id&&t.done)]));
   const remove=new Set(old);
   s.tasks=s.tasks.filter(t=>!remove.has(t));merged+=old.length;
  }
 }
 normalizePrep(s);
 return {added,merged};
}
// A budget follows the member's own share, regardless of who paid the bill.
// Pending transactions remain estimates until a payer is assigned.
function memberSpending(s,id){
 const person=s.members.find(m=>m.id===id);
 if(!person)throw Error('找不到這位成員');
 const budget=person.budget||0,byCategory=new Map();
 let used=0,pending=0,paid=0;
 for(const e of s.expenses){
  if(e.payer===id)paid+=twd(e);
  if(!e.split.includes(id))continue;
  const part=shares(e)[id];
  if(!e.payer){pending+=part;continue}
  used+=part;byCategory.set(e.category,(byCategory.get(e.category)||0)+part);
 }
 return {id,budget,used,pending,paid,left:budget?budget-used:null,percent:budget?used/budget*100:null,
  categories:[...byCategory].filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])};
}
function dialNumber(raw){
 const phone=String(raw??'').normalize('NFKC').trim().replace(/[\s().-]/g,'');
 return /^\+?\d{2,18}$/.test(phone)?phone:'';
}
function validateTravelExtras(s){
 if(s.members.some(m=>m.budget!==undefined&&(!Number.isSafeInteger(m.budget)||m.budget<0||m.budget>1e9)))
  throw Error('個人預算請填 0 到 10 億的台幣整數。');
 const rows=s.emergencyContacts;
 if(rows!==undefined&&(!Array.isArray(rows)||rows.length>100||!listOK(rows,x=>
   validText(x,['name','phone','note'])&&x.name.trim()&&x.name.length<=100&&x.phone.length<=36&&dialNumber(x.phone)&&x.note.length<=250)))
  throw Error('請檢查緊急聯絡人的名稱與電話，聯絡資料最多 100 筆。');
}

function addMemberPrep(s,owners){const ids=new Set(activeMembers(s).map(m=>m.id)),selected=[...new Set(owners)];if(!selected.length||selected.some(id=>!ids.has(id)))throw Error('請選擇使用中成員');let count=0;for(const owner of selected)for(const [index,[group,title]] of PREP_TEMPLATE.entries()){if(s.tasks.some(t=>(!t.owner||t.owner===owner)&&labelKey(t.title)===labelKey(title)))continue;const id=prepTemplateId(owner,index),existing=s.tasks.find(t=>t.id===id);if(existing){if(existing.owner===owner)continue;throw Error('準備清單識別碼衝突，請手動新增');}s.tasks.push({id,owner,group,title,due:'',done:false});count++;}return count;}
function sharedPrepDone(t,id){return t.memberDone===undefined?!!t.done:t.memberDone[id]===true;}
function prepRows(s,owner=''){const members=activeMembers(s);return s.tasks.filter(t=>t.owner===owner||owner&&!t.owner).map(t=>{if(t.owner)return t;const count=members.filter(m=>sharedPrepDone(t,m.id)).length;return {...t,done:owner?sharedPrepDone(t,owner):count===members.length,sharedCount:count,sharedTotal:members.length};});}
function prepProgress(s,owner){const rows=owner===undefined?activeMembers(s).flatMap(m=>prepRows(s,m.id)):prepRows(s,owner);return {done:rows.filter(t=>t.done).length,total:rows.length};}
function normalizePrep(s){for(const t of s.tasks){if(t.owner){delete t.memberDone;continue;}if(t.memberDone!==undefined){const old=t.memberDone;t.memberDone=Object.fromEntries(s.members.map(m=>[m.id,old[m.id]===true]));t.done=activeMembers(s).every(m=>t.memberDone[m.id]);}}return s;}
function setPrepDone(s,id,owner,done){const t=s.tasks.find(x=>x.id===id);if(!t)throw Error('找不到準備事項');if(t.owner){if(owner!==t.owner)throw Error('成員不符');t.done=!!done;return;}if(owner&&!activeMembers(s).some(m=>m.id===owner))throw Error('成員不符');t.memberDone??=Object.fromEntries(s.members.map(m=>[m.id,!!t.done]));for(const m of activeMembers(s))if(!owner||m.id===owner)t.memberDone[m.id]=!!done;normalizePrep(s);}

// A favorite remains a shared place record; matching is conservative, never title-only for located places.
function favoriteFor(s,e){const places=s.places||[],linked=places.find(p=>p.id===e.sourcePlace);if(linked)return linked;const name=x=>String(x.title||'').trim().toLocaleLowerCase(),address=x=>String(x.address||'').trim().toLocaleLowerCase();const matches=places.filter(p=>name(p)===name(e)&&(coords(p)&&coords(e)?Math.abs(Number(p.lat)-Number(e.lat))<.0001&&Math.abs(Number(p.lng)-Number(e.lng))<.0001:address(p)&&address(p)===address(e)||!coords(p)&&!coords(e)&&!address(p)&&!address(e)));return matches.length===1?matches[0]:null;}
function addFavorite(s,id){const e=s.events.find(x=>x.id===id);if(!e)throw Error('找不到行程');s.places??=[];let p=favoriteFor(s,e);if(!p){p={id:uid(),votes:[]};for(const k of ['title','korean','address','map','lat','lng','note','category','duration','photo','hours','admission','parking','tips','official','dmUrl'])p[k]=String(e[k]??'');s.places.push(p);}e.sourcePlace=p.id;return p.id;}
function removeFavorite(s,id){if(!(s.places||[]).some(p=>p.id===id))return false;const linked=s.events.filter(e=>e.sourcePlace===id);for(const e of linked){e.sourcePlace='';if(e.primaryMedia&&!mediaFor(s,'event',e.id).some(m=>m.id===e.primaryMedia))e.primaryMedia='';}for(const x of s.shopping)if(x.place===id)x.place='';unlinkTarget(s,'place',id);s.places=s.places.filter(p=>p.id!==id);return true;}
const api={nominatimURL,nominatimCandidates,placeQueryPlan,placeMatch,rankPlaceCandidates,sameSearchPlace,placeCountry,alreadyScheduled,simplePlace,prepGroups,labelKey,chooseLabel,familyNames,addSharedPrep,memberSpending,dialNumber,addressHint,savedPlaces,parsePlaceInput,placeSearchLinks,extraPlaceTerms,localBookKey,localIds,localRecent,localCatalogue,localDemoKind,legacyDemo,blankState,LAST_LOCAL,BOOK_PREFIX,favoriteFor,addFavorite,removeFavorite,shopTwd,prepRows,normalizePrep,setPrepDone,placeSearchArea,placeSearchTerms,searchRegion,wikiPlaceTerms,addMemberPrep,prepProgress,photonCandidates,photonURL,deletePlannerStop,pickerCandidates,pendingRoadLegs,wikiCandidates,tripTemplate,applyTripTemplate,DM_AUDIENCES,locationDM,dmAudience,demoSeed,mapStudioModel,recommendPlaces,coordinatePair,roadFingerprint,verifiedRoad,decodeRoad,ROAD_MODES,airDistance,roadPlan,plannedStay,reconcileEditedLegs,roadDirections,memberRemovalInfo,removeMember,VERSION,DB_API_VERSION,DATA_SCHEMA_VERSION,KEY,DAYS,AREAS,CATEGORIES,CURRENCIES,CURRENCY_SYMBOLS,currencyLabel,formatMoney,days,coords,newTrip,copyTrip,memberUsed,activeMembers,syncLegacy,uid,clone,seed,validate,upgrade,load,save,twd,summary,shares,families,receiptLink,settlementCsv,safeMap,mapLinks,removeEvent,moveEvent,reorderEvent,routeSummary,csv,luggageStatus,travelAnalysis,unlinkTarget,locationMedia,locationPrimary,mediaFor,mediaTarget,removeMedia,MEDIA_NAME,MEDIA_DATA};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TB=api;})(globalThis);
