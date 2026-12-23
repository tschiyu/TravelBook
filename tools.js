'use strict';
// On-demand travel tools. No cloud content is cached persistently by this module.
const TB_BUCKET='travelbook-private';
let toolWeather=null,toolFiles=[],toolFilesTrip='',toolBusy=false,toolFilesMore=false;
// Public numbers only. The country code is matched locally. A request sends only
// a GOV.UK country slug and never a trip name, GPS position or custom contact.
const ISO_HELP='AWABW AFAFG AOAGO AIAIA AXALA ALALB ADAND AEARE ARARG AMARM ASASM AQATA TFATF AGATG AUAUS ATAUT AZAZE BIBDI BEBEL BJBEN BQBES BFBFA BDBGD BGBGR BHBHR BSBHS BABIH BLBLM BYBLR BZBLZ BMBMU BOBOL BRBRA BBBRB BNBRN BTBTN BVBVT BWBWA CFCAF CACAN CCCCK CHCHE CLCHL CNCHN CICIV CMCMR CDCOD CGCOG CKCOK COCOL KMCOM CVCPV CRCRI CUCUB CWCUW CXCXR KYCYM CYCYP CZCZE DEDEU DJDJI DMDMA DKDNK DODOM DZDZA ECECU EGEGY ERERI EHESH ESESP EEEST ETETH FIFIN FJFJI FKFLK FRFRA FOFRO FMFSM GAGAB GBGBR GEGEO GGGGY GHGHA GIGIB GNGIN GPGLP GMGMB GWGNB GQGNQ GRGRC GDGRD GLGRL GTGTM GFGUF GUGUM GYGUY HKHKG HMHMD HNHND HRHRV HTHTI HUHUN IDIDN IMIMN ININD IOIOT IEIRL IRIRN IQIRQ ISISL ILISR ITITA JMJAM JEJEY JOJOR JPJPN KZKAZ KEKEN KGKGZ KHKHM KIKIR KNKNA KRKOR KWKWT LALAO LBLBN LRLBR LYLBY LCLCA LILIE LKLKA LSLSO LTLTU LULUX LVLVA MOMAC MFMAF MAMAR MCMCO MDMDA MGMDG MVMDV MXMEX MHMHL MKMKD MLMLI MTMLT MMMMR MEMNE MNMNG MPMNP MZMOZ MRMRT MSMSR MQMTQ MUMUS MWMWI MYMYS YTMYT NANAM NCNCL NENER NFNFK NGNGA NINIC NUNIU NLNLD NONOR NPNPL NRNRU NZNZL OMOMN PKPAK PAPAN PNPCN PEPER PHPHL PWPLW PGPNG PLPOL PRPRI KPPRK PTPRT PYPRY PSPSE PFPYF QAQAT REREU ROROU RURUS RWRWA SASAU SDSDN SNSEN SGSGP GSSGS SHSHN SJSJM SBSLB SLSLE SVSLV SMSMR SOSOM PMSPM RSSRB SSSSD STSTP SRSUR SKSVK SISVN SESWE SZSWZ SXSXM SCSYC SYSYR TCTCA TDTCD TGTGO THTHA TJTJK TKTKL TMTKM TLTLS TOTON TTTTO TNTUN TRTUR TVTUV TWTWN TZTZA UGUGA UAUKR UMUMI UYURY USUSA UZUZB VAVAT VCVCT VEVEN VGVGB VIVIR VNVNM VUVUT WFWLF WSWSM YEYEM ZAZAF ZMZMB ZWZWE'.split(' ');
const EU_HELP=new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' '));
const STATIC_HELP={
 TW:['110','119','119'],JP:['110','119','119'],KR:['112','119','119'],CN:['110','119','120'],
 HK:['999'],MO:['999'],SG:['999','995','995'],TH:['191','199','1669'],VN:['113','114','115'],MY:['999'],
 KH:['117','118','119'],PH:['911'],US:['911'],CA:['911'],MX:['911'],GB:['999'],AU:['000'],NZ:['111'],
 IS:['112'],NO:['112','110','113'],CH:['117','118','144'],IN:['112'],TR:['112'],AE:['999','997','998'],
 EG:['122','180','123'],IL:['100','102','101'],ZA:['10111','10177','10177'],BR:['190','193','192']
};
const HELP_SOURCES={
 TW:['台灣政府','https://talent.nat.gov.tw/zh/life/emergency-preparedness-in-taiwan-a-practical-guide-for-foreign-residents'],
 JP:['日本政府觀光局','https://www.japan.travel/tw/plan/hotline/'],
 KR:['韓國觀光公社','https://english.visitkorea.or.kr/svc/contents/infoBscView.do?vcontsId=140042'],
 CN:['北京市政府','https://english.beijing.gov.cn/travellinginbeijing/quickguideontravelservices/traveltips/202108/t20210811_2466839.html'],
 MY:['馬來西亞政府','https://www.malaysia.gov.my/en/topics/mers-999-emergency-line'],
 HK:['香港政府','https://www.hkengage.gov.hk/en/essentials/basics/emergency-ambulance-services/'],
 GB:['英國政府','https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers'],
 AU:['澳洲政府','https://www.infrastructure.gov.au/media-communications/phone/triple-zero'],
 EU:['歐盟執委會','https://digital-strategy.ec.europa.eu/en/policies/112']
};
const HELP_SLUG={US:'usa',KR:'south-korea',KP:'north-korea',HK:'hong-kong',MO:'macao',TW:'taiwan',CN:'china',PS:'the-occupied-palestinian-territories',CZ:'czech-republic',TR:'turkey',AE:'united-arab-emirates',VN:'vietnam',BA:'bosnia-and-herzegovina',CD:'democratic-republic-of-the-congo',CG:'congo',CI:'cote-d-ivoire',TL:'timor-leste',GM:'the-gambia',BS:'bahamas',MM:'myanmar',VA:'vatican-city'};
const HELP_LABELS=['警察','消防','救護'];
const helpCountries=new Map(),helpAliases=new Map(),helpPending=new Map(),helpCache=new Map(),helpFailures=new Map();
function helpName(text){return C.labelKey(text).replace(/[\s.·]/gu,'')}
function buildHelpCountries(){
 if(helpCountries.size)return;
 const names=[];
 for(const locale of ['zh-Hant-TW','en','zh-Hans']){
  try{names.push(new Intl.DisplayNames([locale],{type:'region'}))}catch{names.push(null)}
 }
 for(const record of ISO_HELP){
  const code=record.slice(0,2),iso3=record.slice(2),localized=names.map(f=>f?.of(code)||'');
  const name=({TW:'台灣',HK:'香港',MO:'澳門',KR:'韓國',US:'美國',GB:'英國',CN:'中國',AU:'澳洲'})[code]||localized[0]||code;
  const slug=HELP_SLUG[code]||localized[1].normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  helpCountries.set(code,{code,name,slug});
  for(const alias of [name,code,iso3,...localized,...(WEATHER_COUNTRIES[code]||[])])if(alias)helpAliases.set(helpName(alias),code);
 }
 for(const [alias,code] of Object.entries({'大韓民國':'KR','韓國濟州島':'KR','濟州島':'KR','首爾':'KR','釜山':'KR','日本國':'JP','東京':'JP','京都':'JP','大阪':'JP','日本沖繩':'JP','臺灣':'TW','香港特別行政區':'HK','澳門特別行政區':'MO','澳门':'MO','澳大利亞':'AU','紐西蘭':'NZ','英格蘭':'GB','蘇格蘭':'GB','美利堅合眾國':'US','新西蘭':'NZ','中國大陸':'CN','大陸':'CN','阿聯酋':'AE','杜拜':'AE','土耳其':'TR','捷克':'CZ','Korea, Republic of':'KR'}))
  helpAliases.set(helpName(alias),code);
}
function helpDestinations(raw,unknown=[]){
 buildHelpCountries();
 const value=String(raw||'').trim();
 const parts=helpAliases.has(helpName(value))?[value]:value.split(/[,，、/／;；\n→]+/);
 const codes=new Set();
 for(const part of parts){
  const code=helpAliases.get(helpName(part))||helpAliases.get(helpName(part.replace(/[（(][^()（）]*[）)]$/u,'')));
  if(code)codes.add(code);else if(part.trim())unknown.push(part.trim());
 }
 return Array.from(codes,code=>helpCountries.get(code));
}
function helpSource(d){
 if(HELP_SOURCES[d.code])return HELP_SOURCES[d.code];
 if(EU_HELP.has(d.code))return HELP_SOURCES.EU;
 return ['英國外交部 FCDO','https://www.gov.uk/foreign-travel-advice/'+d.slug+'/getting-help'];
}
function localNumbers(code){return STATIC_HELP[code]||(EU_HELP.has(code)?['112']:[])}
function validHelpNumbers(v){
 return Array.isArray(v)&&[1,3].includes(v.length)&&v.every(n=>typeof n==='string'&&/^\d{2,6}$/.test(n));
}
// Only exact, complete, nationwide service labels under the emergency heading.
// Ignore narrative text, figures, embassy numbers, links and regional subheadings.
function parseOfficialHelp(payload,d){
 if(!d.slug||payload?.base_path!=='/foreign-travel-advice/'+d.slug||!Array.isArray(payload.details?.parts))return null;
 for(const part of payload.details.parts){
  const bodies=Array.isArray(part?.body)?part.body.filter(b=>b?.content_type==='text/html').map(b=>b.content):[part?.body];
  for(const html of bodies){
   if(typeof html!=='string')continue;
   const section=html.match(/<h2\b[^>]*>\s*Emergency services(?:\s+in\s+[^<]*)?<\/h2>([\s\S]*?)(?=<h[1-4]\b|$)/i)?.[1];
   if(!section)continue;
   const service={},all=[];
   for(const match of section.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)){
    const line=match[2].replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/ig,' ').replace(/\s+/g,' ').trim().replace(/\.$/,'').toLowerCase();
    const single=line.match(/^telephone\s*:\s*(\d{2,6})\s*\((?:ambulance, fire, police|police, fire, ambulance)\)$/);
    if(single){all.push(single[1]);continue}
    const v=line.match(/^(police|fire|ambulance)(?: and (police|fire|ambulance))?\s*:\s*(\d{2,6})$/);
    if(!v)continue;
    for(const key of v.slice(1,3).filter(Boolean)){
     if(service[key]&&service[key]!==v[3])return null;
     service[key]=v[3];
    }
   }
   const complete=[service.police,service.fire,service.ambulance];
   if(!all.length&&validHelpNumbers(complete))return complete;
   if(all.length===1&&complete.every(n=>!n||n===all[0]))return all;
  }
 }
 return null;
}
const HELP_KEY='travelbook.help.v1.',HELP_DAY=86400000;
function helpSnapshot(d){
 if(!helpCache.has(d.code)){
  try{
   const v=JSON.parse(localStorage.getItem(HELP_KEY+d.code));
   if(v?.code===d.code&&Number.isSafeInteger(v.at)&&v.at>0&&v.at<=Date.now()&&validHelpNumbers(v.numbers))helpCache.set(d.code,v);
  }catch{}
 }
 const value=helpCache.get(d.code),fallback=localNumbers(d.code);
 const fresh=value&&Date.now()-value.at<HELP_DAY;
 const usable=value&&Date.now()-value.at<30*HELP_DAY;
 // An official local emergency service or EU-wide number remains available
 // even when international travel advice lists different domestic lines.
 const localFirst=!!(HELP_SOURCES[d.code]||EU_HELP.has(d.code));
 const useRemote=usable&&(!localFirst||!fallback.length);
 return {numbers:useRemote?value.numbers:fallback,at:usable?value.at:0,fresh,
   fixed:localFirst&&fallback.length>0,different:localFirst&&usable&&value.numbers.join('/')!==fallback.join('/')};
}
function refreshHelpDOM(){
 if(typeof tab==='undefined'||!['tools','ontrip'].includes(tab)||!hasOpenBook())return;
 const box=$('#official-help');if(box)box.innerHTML=officialHelpHTML(state.trip.country);
}
async function getOfficialHelp(d,force=false){
 if(helpPending.has(d.code))return helpPending.get(d.code);
 if(typeof fetch!=='function'||typeof AbortController!=='function'||typeof navigator==='undefined'||navigator.onLine===false||!d.slug||d.code==='GB')return;
 if(!force&&(helpSnapshot(d).fresh||Date.now()-(helpFailures.get(d.code)||0)<600000))return;
 const request=(async()=>{
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8000);
  try{
   const response=await fetch('https://www.gov.uk/api/content/foreign-travel-advice/'+d.slug,
    {signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
   if(!response.ok)throw Error('unavailable');
   const numbers=parseOfficialHelp(await response.json(),d);
   if(!numbers)throw Error('unrecognised service list');
   const item={code:d.code,at:Date.now(),numbers};
   helpCache.set(d.code,item);helpFailures.delete(d.code);
   try{localStorage.setItem(HELP_KEY+d.code,JSON.stringify(item))}catch{}
  }catch{helpFailures.set(d.code,Date.now())}
  finally{clearTimeout(timer)}
 })();
 helpPending.set(d.code,request);
 refreshHelpDOM();
 try{await request}finally{helpPending.delete(d.code);refreshHelpDOM()}
}
async function hydrateEmergency(force=false){
 if(!hasOpenBook()||!['home','tools','ontrip'].includes(tab))return;
 const scope=mediaScope(),country=state.trip.country;
 for(const d of helpDestinations(country)){
  if(scope!==mediaScope()||state.trip.country!==country||!hasOpenBook())return;
  await getOfficialHelp(d,force);
 }
}
function groupedNumbers(numbers){
 if(!validHelpNumbers(numbers))return [];
 const groups=new Map();
 const values=numbers.length===1?Array(3).fill(numbers[0]):numbers;
 values.forEach((n,i)=>groups.set(n,[...(groups.get(n)||[]),HELP_LABELS[i]]));
 return [...groups].map(([number,labels])=>({number,label:labels.join('／')}));
}
function officialHelpHTML(raw){
 const unknown=[],places=helpDestinations(raw,unknown);
 if(!places.length)return `<p class="mini muted">${raw?'無法辨識「'+esc(raw)+'」，請在旅程設定填寫完整國名或兩碼國別代碼。':'請在旅程設定填寫國家／地區。'} 也可以直接新增聯絡人。</p>`;
 const warning=unknown.length?'<p class="mini">無法辨識「'+esc(unknown.join('、'))+'」，請在旅程設定確認國家／地區或手動新增聯絡人。</p>':'';
 return warning+places.map(d=>{
  const s=helpSnapshot(d),[source,url]=helpSource(d),rows=groupedNumbers(s.numbers);
  const busy=helpPending.has(d.code),offline=navigator.onLine===false,failed=helpFailures.has(d.code);
  const stamp=s.at?new Date(s.at).toLocaleDateString('zh-TW'):'';
  const status=busy?'查詢中…':offline?'目前離線':failed?'線上查詢未完成':s.at?'最近查詢 '+stamp:'';
  const sourceNote=s.fixed||!s.at?'內建核對 2026/12/17':'查詢快取 '+stamp;
  return `<article class="help-country">
   <div class="help-heading"><h3>${esc(d.name)}</h3><small class="muted">${esc(status)}</small></div>
   ${rows.length?`<div class="help-grid">${rows.map(x=>`<a href="tel:${x.number}" aria-label="撥打${esc(d.name)}${x.label} ${x.number}"><span>${x.label}</span><b>${x.number}</b></a>`).join('')}</div>`:
    `<p class="mini">${busy?'正在核對當地緊急號碼。':'尚無可核對的完整號碼，請查看官方資訊並手動新增。'}</p>`}
   <small class="muted">${rows.length?sourceNote+' · ':''}<a href="${attr(url)}" target="_blank" rel="noopener noreferrer">${esc(source)} ↗</a>${s.different?' · 旅遊指引另列其他號碼，這裡採當地官方或歐盟通用號碼。':''}</small>
  </article>`;
 }).join('');
}
function emergencyPanel(){
 const contacts=state.emergencyContacts||[],writable=cloudWritable();
 return `<section class="card emergency-panel" id="emergency-panel">
  <div class="help-heading"><h2>緊急資訊</h2><div class="actions">${navigator.onLine!==false?btn('重新查詢','help-refresh'):''}${writable?btn('＋ 新增聯絡人','edit-contact','','primary'):''}</div></div>
  <div id="official-help" aria-live="polite">${officialHelpHTML(state.trip.country)}</div>
  <p class="mini muted">依旅程國家顯示，請確認目前所在地。點號碼可開啟撥號畫面。</p>
  ${contacts.length?`<h3>自訂聯絡人</h3>${contacts.map(c=>`<div class="custom-contact">
   <div><b>${esc(c.name)}</b> <a href="tel:${C.dialNumber(c.phone)}">${esc(c.phone)}</a>${c.note?`<small>${esc(c.note)}</small>`:''}</div>
   ${writable?`<div class="actions">${btn('編輯','edit-contact',c.id)}${btn('移除','delete-contact',c.id,'danger')}</div>`:''}
  </div>`).join('')}`:''}
 </section>`;
}
function bookletHelp(s,includeCustom=false){
 const unknown=[],parts=helpDestinations(s.trip.country,unknown).map(d=>{
  const value=helpSnapshot(d),list=groupedNumbers(value.numbers);
  return `<p><b>${esc(d.name)}</b>　${list.map(x=>x.label+' '+x.number).join(' ｜ ')||'請事先向當地官方確認緊急電話。'}${list.length?'（'+esc(helpSource(d)[0])+'）':''}</p>`;
 });
 if(unknown.length)parts.push('<p>請自行確認「'+esc(unknown.join('、'))+'」的緊急電話。</p>');
 if(includeCustom)for(const c of s.emergencyContacts||[])parts.push(`<p>${esc(c.name)} · ${esc(c.phone)}　${esc(c.note)}</p>`);
 return parts.join('')||'<p>請事先確認目的地緊急聯絡方式。</p>';
}


function bookletHTML(s,options={}){const h=esc,dates=C.days(s),active=C.activeMembers(s),adults=active.filter(x=>x.adult).length;const t=s.trip;const theme=['classic','compact','photo'].includes(options.theme)?options.theme:'classic';const image=(key,cls,label)=>{const src=options.images?.[key];return typeof src==='string'&&C.MEDIA_DATA.test(src)&&src.length<=350000?`<img class="${cls}" src="${h(src)}" alt="${h(label)}">`:''};const range=(a,b)=>[a,b].filter(Boolean).join(' ～ ');const fact=(k,v)=>v?`<div class="fact"><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`:'';const notes=v=>v?`<p class="note">${h(v)}</p>`:'';const link=(url,label)=>`<a class="map" href="${h(url)}" rel="noopener noreferrer">${h(label)} ↗</a>`;const placeLink=x=>x.address||x.korean||x.map||C.coords(x)?link(C.mapLinks(x,t.nav).web,'地圖（需網路）'):'';const section=(name,body)=>`<section class="section"><h2>${h(name)}</h2>${body||'<p class="muted">尚未登錄</p>'}</section>`;const flight=f=>`<article class="record"><h3>${h(f.name)}</h3><p class="flight"><b>${h(f.depart||'待定')}</b> ${h(f.from||'—')} <span>→</span> <b>${h(f.arrive||'待定')}</b> ${h(f.to||'—')}</p>${notes(f.note)}</article>`;const stay=x=>`<article class="record"><h3>${h(x.name)}</h3><dl>${fact('入住／退房',range(x.checkin,x.checkout))}${fact('地址',x.address)}</dl>${notes(x.note)}${placeLink(x)}</article>`;const car=x=>`<article class="record"><h3>${h(x.name)}</h3><dl>${fact('取車／還車',range(x.pickup,x.return))}${fact('地址',x.address)}</dl>${notes(x.note)}${placeLink(x)}</article>`;
const summary=(r,k,unit,missing,estimate)=>!r.legs.length||r[missing]===r.legs.length?'—':`${r[estimate]?'約 ':''}${r[k]} ${unit}${r[missing]?'（另 '+r[missing]+' 段待補）':''}`;const legVal=(v,unit,src)=>v===null?'待補':`${src==='estimate'?'約 ':src==='road'?'道路約 ':''}${v} ${unit}`;
const daySection=(d,i)=>{const rows=s.events.filter(e=>e.date===d),r=C.roadPlan(rows),cancelled=rows.filter(e=>e.status==='取消'),dayFlights=s.flights.filter(f=>f.date===d),dayHotels=s.hotels.filter(x=>x.checkin&&x.checkout&&x.checkin<=d&&d<=x.checkout||x.checkin===d||x.checkout===d),dayCars=s.cars.filter(x=>x.pickup&&x.return&&x.pickup<=d&&d<=x.return||x.pickup===d||x.return===d);return `<section class="day" id="day-${i+1}"><header class="day-head"><div class="day-number">DAY ${i+1}</div><div><h2>${h(t.dayLabels?.[d]||'每日行程')}</h2><p>${h(d)}（${'日一二三四五六'[new Date(d+'T00:00:00Z').getUTCDay()]}） · ${r.stops.length} 站</p></div></header><div class="metrics"><div><small>站間距離</small><strong>${h(summary(r,'distance','km','missingDistance','estimatedDistance'))}</strong></div><div><small>站間交通</small><strong>${h(summary(r,'time','分','missingTime','estimatedTime'))}</strong></div><div><small>已填停留</small><strong>${r.stay} 分${r.missingStay?'（'+r.missingStay+' 站待補）':''}</strong></div></div><h3 class="subhead">詳細行程</h3><div class="timeline">${r.stops.map((e,j)=>`<article class="stop"><div class="stop-head"><span class="num">${j+1}</span><div><span class="time">${h(e.time||'時間待定')}</span><h3>${h(e.title)}</h3></div><span class="status">${h(e.status)}</span></div><dl>${fact('分類',e.category)}${fact('當地名稱',e.korean)}${fact('地址',e.address)}${fact('停留',r.stays[e.id]?.minutes!=null?r.stays[e.id].minutes+' 分'+(r.stays[e.id].source==='auto'?'（自動）':''):r.stays[e.id]?.source==='conflict'?'時間衝突':'')}${fact('營業時間',e.hours)}${fact('門票／預約',e.admission)}${fact('停車／交通',e.parking)}${fact('旅遊提示',e.tips)}</dl>${image(e.id,"spot-photo",e.title)}${notes(e.note)}${r.warnings.includes(e.id)?'<p class="warn">時間可能重疊，請重新確認。</p>':''}${placeLink(e)}${C.receiptLink(e.official||'')?link(C.receiptLink(e.official),'官方資訊'):''}</article>${j<r.legs.length?`<div class="leg"><b>${h(C.ROAD_MODES[r.legs[j].mode])}</b> · ${h(legVal(r.legs[j].distance,'km',r.legs[j].distanceSource))} · ${h(legVal(r.legs[j].time,'分',r.legs[j].timeSource))}  ${link(C.roadDirections(r.legs[j],t.nav),t.nav==='naver'||r.legs[j].mode==='other'?'查下一站':'路線導航')}</div>`:''}`).join('')||'<p class="muted">本日尚無已安排的行程。</p>'}</div>${r.firstInbound!==null?`<p class="muted">第一站之前手填交通時間 ${r.firstInbound} 分（未計入站間合計）。</p>`:''}${cancelled.length?`<p class="muted">已取消：${h(cancelled.map(x=>x.title).join('、'))}</p>`:''}${dayFlights.length?`<h3 class="subhead">本日航班與交通</h3>${dayFlights.map(flight).join('')}`:''}${dayHotels.length?`<h3 class="subhead">本日住宿</h3>${dayHotels.map(stay).join('')}`:''}${dayCars.length?`<h3 class="subhead">本日租車</h3>${dayCars.map(car).join('')}`:''}</section>`;};
return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(t.title)}｜旅遊小冊</title><style>
:root{color-scheme:light;--ink:#213c36;--muted:#5f716b;--line:#dce6e1;--green:#245e53}*{box-sizing:border-box}body{margin:0;background:#f3f6f4;color:var(--ink);font:15px/1.55 system-ui,-apple-system,"Noto Sans TC",sans-serif;overflow-wrap:anywhere}main{max-width:850px;margin:auto;padding:24px 20px 40px}h1,h2,h3,p,figure,dl{margin:0}h1{font-size:32px;line-height:1.15}h2{font-size:20px}h3{font-size:16px}a{color:var(--green);text-decoration:underline;text-underline-offset:2px}.muted,small,figcaption{color:var(--muted);font-size:12px}.cover{background:#e6f0ea;border-top:5px solid var(--green);padding:24px;border-radius:13px}.eyebrow{font-size:11px;letter-spacing:.16em;font-weight:750;color:var(--green);margin-bottom:14px}.cover p{margin-top:7px}.cover .dates{font-weight:700}.meta{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:12px;font-size:13px}.toc,.section,.day{background:white;border:1px solid var(--line);border-radius:12px;padding:18px;margin-top:18px}.toc h2,.section h2{margin-bottom:12px}.toc a{display:block;padding:6px 0;border-bottom:1px solid var(--line);text-decoration:none}.toc a:last-child{border:0}.toc b{display:inline-block;min-width:62px;color:var(--green)}.record{padding:10px 0;border-bottom:1px solid var(--line);break-inside:avoid}.record:last-child{border:0}.flight{margin-top:5px}.flight span{padding:0 7px;color:var(--muted)}.note{white-space:pre-wrap;color:#445b53;margin:6px 0}.fact{display:grid;grid-template-columns:minmax(66px,100px) 1fr;gap:6px;margin-top:4px;font-size:13px}.fact dt{color:var(--muted)}.fact dd{margin:0;white-space:pre-wrap}.day-head{display:flex;align-items:center;gap:12px;border-bottom:2px solid var(--green);padding-bottom:12px;break-after:avoid}.day-number{background:var(--green);color:white;font-weight:750;padding:8px 10px;border-radius:8px;white-space:nowrap}.day-head p{color:var(--muted);font-size:13px}.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:12px 0;break-inside:avoid}.metrics>div{padding:9px;background:#edf3ef;border-radius:7px}.metrics strong,.metrics small{display:block}.metrics strong{font-size:13px}figure{margin:10px 0;break-inside:avoid;text-align:center}figure svg{width:100%;max-height:180px}figcaption{margin-top:2px}.subhead{margin:14px 0 5px;font-size:13px;letter-spacing:.05em;color:var(--green);border-bottom:1px solid var(--line);padding-bottom:5px;break-after:avoid}.stop{padding:12px 0;break-inside:avoid}.stop-head{display:flex;align-items:center;gap:8px}.stop-head>div{flex:1}.num{display:grid;place-items:center;border-radius:50%;width:27px;height:27px;flex:none;background:var(--green);color:white;font-weight:700}.time{color:var(--green);font-size:12px;font-weight:750}.status{font-size:11px;border:1px solid var(--line);padding:2px 5px;border-radius:5px;flex:none}.stop dl,.stop .note,.stop .map,.stop .warn{margin-left:35px}.leg{margin-left:13px;border-left:2px dashed #92afa2;padding:6px 10px 6px 20px;color:#48635a;font-size:12px;break-inside:avoid;break-after:avoid}.map{font-size:12px;display:inline-block;margin:5px 10px 0 0}.warn{color:#94551d;font-size:12px}.foot{font-size:12px;color:var(--muted);margin-top:20px;padding-top:12px;border-top:1px solid var(--line)}@media(max-width:420px){main{padding:10px}.cover,.toc,.section,.day{padding:12px}.cover h1{font-size:26px}.metrics>div{padding:6px}.metrics strong{font-size:12px}.fact{grid-template-columns:73px 1fr}.stop .map{margin-left:35px}}@page{size:A4;margin:13mm 14mm}@media print{body{background:#fff;font-size:12px}main{padding:0;max-width:none}.cover,.toc,.section,.day{border-radius:0;margin-top:10px;padding:10px 0;border:0}.cover{border-top:3px solid var(--green);padding:15px 0;background:white}.day{break-before:page}.day-head{break-after:avoid}.metrics>div{border:1px solid #b8c9c0;background:white}.day-number,.num{background:white;color:var(--green);border:1px solid var(--green)}.toc a{color:inherit}.map{color:inherit}.record,.stop,.leg{break-inside:avoid}.foot{margin-top:10px}a{word-break:break-word}h2,h3{break-after:avoid}}

.book-cover-photo{display:block;width:100%;height:auto;max-height:280px;object-fit:contain;border-radius:0;margin:0 0 15px}.spot-photo{display:block;width:min(100%,340px);max-height:170px;object-fit:contain;margin:9px 0;border-radius:7px;break-inside:avoid}.compact .stop{padding:6px 0}.compact .record{padding:6px 0}.compact .day{padding:12px}.compact .fact{margin-top:2px}.compact .day-head{padding-bottom:6px}.photo .spot-photo{width:100%;max-height:240px;object-fit:cover}.photo .cover{background:#e6f0ea}.photo .book-cover-photo{max-height:360px}@media print{.compact .day{break-before:auto;break-inside:auto}.compact .day-head{break-after:avoid}.spot-photo{max-height:36mm}.photo .spot-photo{max-height:55mm}.book-cover-photo{max-height:70mm}}
.illustrated-wrap{margin:12px 0}.illustrated-map{display:block;width:100%;height:auto;margin:10px 0;break-inside:avoid;max-height:172mm}@media print{.illustrated-map{max-height:145mm;print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head><body class="${theme}"><main><header class="cover">${image('cover','book-cover-photo','旅程封面')}<div class="eyebrow">TRAVELBOOK · TRAVEL GUIDE</div><h1>${h(t.title)}</h1>${t.subtitle?`<p>${h(t.subtitle)}</p>`:''}<p class="dates">${h(range(t.start,t.end))}</p><div class="meta"><span>${h(t.country||'目的地未設定')}</span><span>${dates.length} 天 ${dates.length-1} 晚</span><span>${active.length} 人（${adults} 大 ${active.length-adults} 小）</span></div><p class="muted">離線快照 · 匯出 ${h(new Date().toLocaleString('zh-TW'))}</p></header><nav class="toc" aria-label="目錄"><h2>行程目錄</h2>${dates.map((d,i)=>`<a href="#day-${i+1}"><b>DAY ${i+1}</b> ${h(d)} · ${h(t.dayLabels?.[d]||'每日行程')}</a>`).join('')}</nav>${section('航班與交通總覽',s.flights.map(f=>`<div class="record"><p class="muted">${h(f.date||'日期待定')}</p>${flight(f)}</div>`).join(''))}${section('住宿總覽',s.hotels.map(stay).join(''))}${section('租車總覽',s.cars.map(car).join(''))}${dates.map(daySection).join('')}${section('緊急資訊',bookletHelp(s,options.contacts===true))}<footer class="foot"><p>路線為規劃用途：手填優先，其次 OSRM 道路估算（非即時路況）。道路資料 © OpenStreetMap contributors；FOSSGIS / OSRM。未查詢的路段保留待補，距離與交通合計不含第一站之前的交通。地圖連結需網路。航班時間依登錄資料顯示，請確認當地時區。</p><p>本小冊不含帳務、成員 Email、收據／文件或邀請碼；若選擇匯出圖片，圖片已嵌入檔案且可離線查看。行程及住宿地址可能敏感，請妥善保存。可使用瀏覽器列印／另存 PDF。</p></footer></main></body></html>`}
function weatherRows(x){if(!x||!Array.isArray(x.time))throw Error('天氣資料格式異常');return x.time.map((d,i)=>({date:d,low:x.temperature_2m_min?.[i],high:x.temperature_2m_max?.[i],rain:x.precipitation_probability_max?.[i],code:x.weather_code?.[i]})).filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date))}
function weatherText(code){return code===0?'晴':code>=1&&code<=3?'多雲':code===45||code===48?'霧':code>=51&&code<=67?'雨':code>=71&&code<=77?'雪':code>=80&&code<=82?'陣雨':code>=95?'雷雨':'未提供'}
function toolsPage(){const filesAllowed=cloudActive()&&!cloud.locked&&!!TBCloud.user();const files=filesAllowed&&toolFilesTrip===cloud.id?toolFiles:[];return page('旅遊工具','旅遊書 · 離線小冊 · 緊急資訊 · 天氣')+`<div class="stack">${printBookPanel()}${emergencyPanel()}<section class="card"><h2>離線旅遊小冊 / PDF</h2><p>下載獨立 HTML 快照，沒有外部圖片、腳本或登入需求，可離線開啟。使用瀏覽器列印並選擇另存 PDF。包含目錄、每日行程、分段距離與交通時間、航班、住宿、租車及景點資訊。不含帳務及收據。標準與圖文版每天另起新頁，精簡版連續排版。</p><div class="book-options"><label class="field">小冊版型<select id="book-theme"><option value="classic">標準｜每天獨立分頁</option><option value="compact">精簡｜節省列印紙張</option><option value="photo">圖文｜放大景點照片</option></select></label><label><input type="checkbox" id="book-cover"> 包含自訂首頁封面</label><label><input type="checkbox" id="book-contacts"> 包含自訂緊急聯絡人（預設不匯出）</label><label><input type="checkbox" id="book-photos"> 包含各站第一張景點照片（最多 20 張）</label><p class="mini muted">圖片預設不匯出。勾選後會把選定私人照片嵌入小冊；不包含收據、PDF 或外部圖片連結。</p></div><div class="actions">${btn('下載離線小冊','tool-booklet','','primary')}${btn('開啟列印版','tool-print')}</div><p class="mini muted">檔案不會自動更新，出發前重新下載；地圖導航需要網路。請勿公開上傳快照。</p></section><section class="card"><h2>旅遊天氣</h2><p>選擇旅遊城市，查詢 Open-Meteo 最多 16 天預報；未進入預報範圍的旅遊日期不會顯示假預報。</p>${weatherToolControls()}<div class="stack">${toolWeather?`<p class="mini">${esc(toolWeather.title||'')} · 更新：${esc(toolWeather.at)} · ${toolWeather.rows.some(r=>C.days(state).includes(r.date))?'旅遊日期已進入部分預報範圍':'旅遊日期尚未進入預報範圍，以下為近期天氣'}</p>${toolWeather.rows.filter(r=>toolWeather.rows.some(x=>C.days(state).includes(x.date))?C.days(state).includes(r.date):true).map(r=>`<div class="row"><b>${esc(r.date)} · ${esc(weatherText(r.code))}</b><span>${esc(r.low??'—')}～${esc(r.high??'—')}°C · 降雨 ${esc(r.rain??'—')}%</span></div>`).join('')}`:'<p class="muted mini">尚未查詢。</p>'}</div><p class="mini"><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">資料來源 Open-Meteo</a></p></section><section class="card"><h2>私人照片及文件</h2>${filesAllowed?`<p>限本旅程已授權成員讀取。管理者／編輯者可上傳，只有管理者可刪除。每個檔案最多 10 MB（JPEG、PNG、WebP、PDF）；請勿存護照、信用卡等不必要個資。</p><div class="actions">${btn('更新文件列表','tool-files')}${cloudWritable()?btn('＋ 上傳照片／收據／文件','tool-upload','','primary'):''}</div><input id="tool-file-input" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" hidden>${files.map(f=>`<div class="row wrap tool-file"><div><b>${esc(f.name.replace(/^(photo|receipt|document)-[0-9a-f-]{36}-/,''))}</b><p class="mini muted">${esc(({photo:'照片',receipt:'收據',document:'文件'})[f.name.split('-')[0]]||'文件')} · ${Math.round((Number(f.metadata?.size)||0)/1024)} KB</p></div><div class="actions">${btn('下載','tool-download',f.name)}${cloud.role==='admin'&&cloudWritable()?btn('刪除','tool-delete',f.name,'danger'):''}</div></div>`).join('')||'<p class="mini muted">尚未載入文件或沒有檔案。</p>'}${toolFilesMore?btn('載入更多','tool-more'):''}<p class="mini muted">檔案不包含在 JSON 備份。刪除旅程前需先清空私人文件。</p>`:'<p>請先登入並開啟私人雲端旅程。本機模式可使用離線小冊及天氣功能。</p>'+go('前往共同編輯','cloud')}</section></div>`}
const toolFilePath=(id,name)=>`${encodeURIComponent(id)}/${encodeURIComponent(name)}`;
function toolClear(){toolWeather=null;weatherPreview=null;weatherToolSeq++;toolFiles=[];toolFilesTrip='';toolFilesMore=false}
async function toolLoad(id,append=false){const rows=await TBCloud.storage('object/list/'+TB_BUCKET,{body:JSON.stringify({prefix:id,limit:100,offset:append&&toolFilesTrip===id?toolFiles.length:0,sortBy:{column:'name',order:'asc'}})});if(cloud.id!==id||cloud.locked||!TBCloud.user())return;const valid=rows.filter(f=>typeof f.name==='string'&&f.id&&!f.name.includes('/'));toolFiles=append&&toolFilesTrip===id?[...toolFiles,...valid]:valid;toolFilesTrip=id;toolFilesMore=rows.length===100}
async function toolAction(a,id){if(cloud.busy||toolBusy||cloud.locked||blocked)return;if(a==='tool-printbook-preview'||a==='tool-printbook-html'){await exportPrintBook(a);return}if(a==='tool-booklet'||a==='tool-print'){await exportBooklet(a);return}if(a==='tool-upload'){if(cloudActive()&&cloudWritable())$('#tool-file-input').click();return}const trip=cloud.id;if(a!=='tool-weather'&&(!trip||!TBCloud.user()||!navigator.onLine))return;toolBusy=true;try{if(a==='tool-weather'){const selected=activeWeatherLocation();if(!selected)throw Error('請先選擇天氣城市（例如濟州或首爾）');const {lat,lng,title}=selected,scope=weatherScope();const payload=await weatherFetch('https://api.open-meteo.com/v1/forecast?latitude='+encodeURIComponent(lat)+'&longitude='+encodeURIComponent(lng)+'&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16',15000);const result=weatherRows(payload.daily);const current=activeWeatherLocation();if(scope===weatherScope()&&current?.lat===lat&&current?.lng===lng&&current?.title===title)toolWeather={title,at:new Date().toLocaleString('zh-TW'),rows:result}}else if(a==='tool-files'||a==='tool-more')await toolLoad(trip,a==='tool-more');else if(toolFilesTrip===trip&&toolFiles.some(f=>f.name===id)){if(a==='tool-download'){const blob=await TBCloud.storage('object/authenticated/'+TB_BUCKET+'/'+toolFilePath(trip,id),{method:'GET',binary:true});if(cloud.id!==trip||cloud.locked||!TBCloud.user())return;download(id,blob,blob.type||'application/octet-stream')}else if(a==='tool-delete'&&cloud.role==='admin'&&cloudWritable()&&confirm('永久刪除此私人檔案？')){await TBCloud.storage('object/'+TB_BUCKET,{method:'DELETE',body:JSON.stringify({prefixes:[trip+'/'+id]})});await toolLoad(trip);if(cloud.id===trip&&cloudWritable()&&((state.fileLinks||[]).some(x=>x.name===id)||(state.media||[]).some(x=>x.name===id))){if(!await mutate(n=>{n.fileLinks=(n.fileLinks||[]).filter(x=>x.name!==id);n.media=(n.media||[]).filter(x=>x.name!==id)}))notify('檔案已刪除；關聯未同步，可在旅遊助手解除')}}}}catch(e){notify('旅遊工具：'+e.message)}finally{toolBusy=false;if(['tools','assistant'].includes(tab))render()}}
document.addEventListener('change',async e=>{if(e.target.id!=='tool-file-input')return;const f=e.target.files[0];e.target.value='';if(!f||toolBusy||!cloudActive()||!cloudWritable())return;if(f.size>10485760||f.size===0||!['image/jpeg','image/png','image/webp','application/pdf'].includes(f.type)){notify('僅支援 10 MB 以內的 JPEG、PNG、WebP、PDF');return}const category=prompt('輸入分類：photo（照片）、receipt（收據）或 document（文件）','document');if(category===null)return;if(!['photo','receipt','document'].includes(category)){notify('分類不正確');return}const trip=cloud.id;const extension=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf'})[f.type];const filename=f.name.replace(/\.[^.]*$/,'').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,50)||'file';const name=category+'-'+crypto.randomUUID()+'-'+filename+'.'+extension;toolBusy=true;try{await TBCloud.storage('object/'+TB_BUCKET+'/'+toolFilePath(trip,name),{body:f,contentType:f.type});if(cloud.id===trip&&!cloud.locked){await toolLoad(trip);notify('檔案已上傳')}}catch(err){notify('上傳失敗：'+err.message)}finally{toolBusy=false;if(['tools','assistant'].includes(tab))render()}});

// Independent paper edition; the original offline booklet remains unchanged.
function printBookPanel(){return `<section class="card printbook-panel" id="printbook-panel"><div class="printbook-heading"><div class="printbook-mark">A5</div><div><h2>紙本旅遊書 / PDF</h2><p>將這趟旅程編排成有封面、目錄、每日路線與景點圖文的旅遊書。</p></div></div><div class="printbook-settings"><label class="field">紙張<select id="printbook-size"><option value="A5">A5 ｜ 旅遊手帳</option><option value="A4">A4 ｜ 一般列印</option></select></label><label class="field">風格<select id="printbook-theme"><option value="blue">海洋藍</option><option value="forest">森林綠</option><option value="sand">暖沙米</option></select></label></div><div class="printbook-checks"><label><input type="checkbox" id="printbook-cover"> 包含私人封面照片</label><label><input type="checkbox" id="printbook-photos"> 包含景點及購物照片</label><label><input type="checkbox" id="printbook-maps" checked> 每日路線示意圖</label><label><input type="checkbox" id="printbook-prep" checked> 行前準備及行李</label><label><input type="checkbox" id="printbook-food" checked> 必吃美食</label><label><input type="checkbox" id="printbook-shopping" checked> 伴手禮・購物</label><label><input type="checkbox" id="printbook-notes" checked> 印章票券及筆記頁</label><label><input type="checkbox" id="printbook-budget"> 旅費分類總額</label><label><input type="checkbox" id="printbook-contacts"> 自訂緊急聯絡人</label></div><p class="mini muted">封面、行程總覽、交通住宿及每日詳細行程固定匯出。照片、旅費與私人聯絡人須自行勾選；不含收據、PDF、個人分攤或登入資料。圖為座標示意，無街道底圖。</p><div class="actions">${btn('預覽旅遊書／另存 PDF','tool-printbook-preview','','primary')}${btn('下載 HTML 旅遊書','tool-printbook-html')}</div><p class="mini muted">列印版請選 A5 或 A4、100% 比例、開啟背景圖形。手機使用瀏覽器列印／分享功能轉存 PDF。HTML 檔可離線開啟。</p></section>`;}
async function exportPrintBook(action){
 const raw={size:$('#printbook-size')?.value,theme:$('#printbook-theme')?.value};
 for(const k of ['cover','photos','maps','prep','food','shopping','notes','budget','contacts'])raw[k]=!!$('#printbook-'+k)?.checked;
 const opts=TBPrintBook.options(raw);
 if(!confirm('旅遊書包含行程及住宿地址'+(opts.prep?'、行前清單（可含成員名稱）':'')+(opts.cover||opts.photos?'、私人照片':'')+(opts.budget?'、旅費總額':'')+(opts.contacts?'、私人聯絡資料':'')+'。匯出檔不再受雲端權限保護，請妥善保存。確定匯出？'))return;
 const snapshot=C.clone(state),scope=mediaScope(),trip=cloud.id,images=Object.create(null),cache=new Map();
 const valid=()=>!blocked&&!cloud.locked&&scope===mediaScope();
 let win=null,omitted=0,total=0;
 toolBusy=true;try{
  if(action==='tool-printbook-preview'){win=window.open('about:blank','_blank');if(win){win.opener=null;win.document.title='準備旅遊書';win.document.body.textContent='正在編排旅遊書，請稍候…';}}
  const selection=TBPrintBook.selection(snapshot,opts);
  for(const {key,m} of selection){
   if(!valid())throw Error('旅程或權限已變更，取消匯出');
   // Reuse a shared photo's processed pixels, not another network read.
   try{
    const cacheKey=m.name||m.id;
    let src=cache.get(cacheKey);
    if(!src){let blob;if(!m.src){if(!trip||!C.MEDIA_NAME.test(m.name)||!navigator.onLine)throw Error('附件不可用');blob=await TBCloud.storage('object/authenticated/'+TB_BUCKET+'/'+toolFilePath(trip,m.name),{method:'GET',binary:true});if(blob.size>10485760||!/^image\/(jpeg|png|webp)$/.test(blob.type))throw Error('格式不支援');}src=await mediaForBooklet(m,blob);if(!C.MEDIA_DATA.test(src)||src.length>350000)throw Error('圖片容量上限');cache.set(cacheKey,src);}
    if(total+src.length>18000000)throw Error('旅遊書圖片上限');images[key]=src;total+=src.length;
   }catch{omitted++;}
  }
  if(!valid())throw Error('旅程或權限已變更，取消匯出');
  const temp=document.createElement('div');temp.innerHTML=bookletHelp(snapshot,opts.contacts);
  const help=[...temp.querySelectorAll('p')].map(x=>x.textContent).join('\n');
  const html=TBPrintBook.html(snapshot,{...opts,images,help});
  if(win&&!win.closed){const u=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));win.location.replace(u);setTimeout(()=>URL.revokeObjectURL(u),120000);}
  else download('TravelBook-'+opts.size+'-Guide.html',html,'text/html;charset=utf-8');
  notify(omitted?'已匯出旅遊書；'+omitted+' 張照片未能加入':'旅遊書已匯出');
 }catch(err){if(win&&!win.closed)win.close();notify(err.message||'旅遊書匯出失敗');}finally{toolBusy=false;}
}

function bookletSelection(s,cover,photos){const items=[];const first=(type,id)=>C.mediaFor(s,type,id).find(x=>x.kind==='photo'&&(x.src||x.name&&!x.name.endsWith('.pdf')));if(cover){const m=first('cover','cover');if(m)items.push({key:'cover',m});}if(photos)for(const e of s.events.filter(e=>e.status!=='取消')){if(items.filter(x=>x.key!=='cover').length>=20)break;const m=C.locationPrimary(s,'event',e.id,true);if(m)items.push({key:e.id,m});}return items;}
async function exportBooklet(a){const theme=$('#book-theme')?.value||'classic',cover=!!$('#book-cover')?.checked,photos=!!$('#book-photos')?.checked,contacts=!!$('#book-contacts')?.checked;if(!confirm('小冊包含住宿地址及行程'+(contacts?'、自訂緊急聯絡人':'')+(cover||photos?'，及選定的私人圖片':'')+'。下載檔案不再受雲端權限保護，請妥善保存。確定匯出？'))return;const snapshot=C.clone(state),scope=cloud.id,user=TBCloud.user()?.id||'',images=Object.create(null);const valid=()=>!blocked&&!cloud.locked&&cloud.id===scope&&(TBCloud.user()?.id||'')===user;let win=null,omitted=0,total=0;toolBusy=true;try{if(a==='tool-print'){win=window.open('about:blank','_blank');if(win)win.opener=null;}for(const {key,m} of bookletSelection(snapshot,cover,photos)){if(!valid())throw Error('旅程或權限已變更，取消匯出');try{let blob;if(!m.src){if(!scope||!C.MEDIA_NAME.test(m.name)||!navigator.onLine)throw Error('附件不可用');blob=await TBCloud.storage('object/authenticated/'+TB_BUCKET+'/'+toolFilePath(scope,m.name),{method:'GET',binary:true});if(blob.size>10485760||!/^image\/(jpeg|png|webp)$/.test(blob.type))throw Error('格式不支援');}const src=await mediaForBooklet(m,blob);if(!C.MEDIA_DATA.test(src)||src.length>350000||total+src.length>4500000)throw Error('圖片容量上限');images[key]=src;total+=src.length;}catch{omitted++;}}if(!valid())throw Error('旅程或權限已變更，取消匯出');const html=bookletHTML(snapshot,{theme,images,contacts});if(win&&!win.closed){const u=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));win.location.replace(u);setTimeout(()=>URL.revokeObjectURL(u),120000);}else download('TravelBook-offline.html',html,'text/html;charset=utf-8');notify(omitted?'已匯出；'+omitted+' 張圖片未能加入':'小冊已匯出');}catch(e){if(win&&!win.closed)win.close();notify(e.message||'匯出失敗');}finally{toolBusy=false;}}

// Weather cities are not POIs. Country shortcuts use approximate city reference points
// from GeoNames (CC BY 4.0); forecasts are always fetched from Open-Meteo.
const WEATHER_COUNTRIES={KR:['韓國','韩国','南韓','南韩','South Korea','Korea','Republic of Korea','한국','대한민국','KR'],JP:['日本','Japan','JP'],TW:['台灣','臺灣','台湾','Taiwan','TW'],US:['美國','美国','United States','USA','US'],GB:['英國','英国','United Kingdom','UK','GB'],FR:['法國','法国','France','FR'],TH:['泰國','Thailand','TH'],SG:['新加坡','Singapore','SG'],HK:['香港','Hong Kong','HK'],VN:['越南','Vietnam','VN'],AU:['澳洲','澳大利亞','Australia','AU'],CN:['中國','中国','China','CN'],FI:['芬蘭','Finland','FI'],NO:['挪威','Norway','NO']};
const WEATHER_CITIES=[
 ['KR','濟州市','Jeju City','제주시',33.50972,126.52194,['濟州','濟州島','济州','济州岛','Jeju','제주']],
 ['KR','西歸浦市','Seogwipo','서귀포',33.25333,126.56181,['西歸浦','西归浦','西归浦市','서귀포시']],
 ['KR','首爾','Seoul','서울',37.566,126.978,['首尔','首爾市']],
 ['KR','釜山','Busan','부산',35.102,129.030,['釜山市']],
 ['JP','東京','Tokyo','東京',35.68950,139.69171,['东京','東京都']],
 ['JP','大阪','Osaka','大阪',34.694,135.501,['大阪市']]
];
function weatherKey(v){return String(v||'').normalize('NFKC').trim().toLowerCase();}
function weatherCountry(v){const k=weatherKey(v);return Object.keys(WEATHER_COUNTRIES).find(c=>WEATHER_COUNTRIES[c].some(n=>weatherKey(n)===k))||'';}
function weatherPreset(row){return {id:'city-'+row[0]+'-'+row[2].replace(/\s/g,'-'),title:row[1],address:[row[2],row[3],WEATHER_COUNTRIES[row[0]][0]].filter((x,i,a)=>a.indexOf(x)===i).join(' · '),lat:String(row[4]),lng:String(row[5]),preset:true,code:row[0]};}
function weatherPresets(query,country){const q=weatherKey(query),countryQuery=weatherCountry(query),countryCode=weatherCountry(country);const code=countryQuery||countryCode;return WEATHER_CITIES.filter(r=>(!code||r[0]===code)&&(!q||countryQuery||[r[1],r[2],r[3],...r[6]].some(a=>weatherKey(a)===q))).map(weatherPreset);}
function weatherCandidates(payload,code=''){const rows=[];for(const x of (Array.isArray(payload?.results)?payload.results:[]).slice(0,30)){if(!Number.isSafeInteger(x?.id)||x.id<=0||typeof x.name!=='string'||!x.name.trim()||typeof x.latitude!=='number'||typeof x.longitude!=='number'||!C.coords({lat:String(x.latitude),lng:String(x.longitude)})||(code&&x.country_code!==code))continue;const text=v=>typeof v==='string'?v.trim().slice(0,150):'';const title=text(x.name),address=[text(x.admin1),text(x.country)].filter((v,i,a)=>v&&v!==title&&a.indexOf(v)===i).join(' · ');if(!rows.some(r=>r.id==='weather-'+x.id))rows.push({id:'weather-'+x.id,title,address,lat:String(x.latitude),lng:String(x.longitude),code:text(x.country_code)});}return rows.slice(0,10);}
const weatherCityCache=new Map();let weatherLast=0;
async function weatherFetch(url,ms=12000){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),ms);try{const r=await fetch(url,{signal:ctrl.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('天氣服務暫時無法取得（'+r.status+'）');return await r.json();}finally{clearTimeout(timer)}}
async function weatherLookup(query,country,valid=()=>true){const q=String(query||'').trim().slice(0,100),code=weatherCountry(q)||weatherCountry(country);const presets=weatherPresets(q,country);if(weatherCountry(q)||!q)return presets;if(presets.length)return presets;if(q.length<2)return [];if(!navigator.onLine)throw Error('目前無網路，請使用常用城市或稍後重試');const key=code+'|'+weatherKey(q),hit=weatherCityCache.get(key);if(hit&&Date.now()-hit.at<600000)return hit.rows;const delay=Math.max(0,1000-(Date.now()-weatherLast));if(delay)await new Promise(r=>setTimeout(r,delay));if(!valid())return [];weatherLast=Date.now();const url=new URL('https://geocoding-api.open-meteo.com/v1/search');url.searchParams.set('name',q);url.searchParams.set('count','10');url.searchParams.set('language','zh');url.searchParams.set('format','json');if(code)url.searchParams.set('countryCode',code);const rows=weatherCandidates(await weatherFetch(url),code);if(weatherCityCache.size>=32)weatherCityCache.delete(weatherCityCache.keys().next().value);weatherCityCache.set(key,{at:Date.now(),rows});return rows;}
function weatherLocationLabel(t){return t.weatherName||'已設定位置（舊資料，未命名）';}
function weatherButtons(rows,prefix){return rows.map(h=>`<button type="button" class="weather-result" data-action="weather-${prefix}-select" data-id="${attr(h.id)}"><b>${esc(h.title)}</b><small>${esc(h.address)}${h.preset?' · 城市參考點':''}</small></button>`).join('');}
function weatherAttribution(){return '<small class="mini muted">城市資料：<a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a> · <a href="https://open-meteo.com/en/docs/geocoding-api" target="_blank" rel="noopener noreferrer">Open-Meteo</a>。請選擇城市，而非整個國家。</small>';}
let weatherEditorHits=[],weatherEditorSeq=0,weatherToolHits=[],weatherToolSeq=0,weatherPreview=null;
function weatherEditorFields(x){weatherEditorSeq++;weatherEditorHits=weatherPresets('',x.country);return `<section class="weather-picker"><div class="row"><b>天氣查詢地區（選填）</b><small id="weather-city-status">${C.coords(x)?esc(weatherLocationLabel(x)):'尚未選擇城市'}</small></div><label class="field">搜尋城市<input id="weather-city-query" type="search" maxlength="100" placeholder="濟州、首爾、東京…" value="${attr(x.weatherName||'')}"></label><div class="actions">${btn('搜尋城市','weather-editor-search','','primary','type="button"')}${btn('清除地區','weather-editor-clear','','secondary','type="button"')}</div><div class="weather-results" id="weather-city-results" aria-live="polite">${weatherButtons(weatherEditorHits,'editor')}</div>${weatherAttribution()}</section><input type="hidden" name="lat" value="${attr(x.lat||'')}"><input type="hidden" name="lng" value="${attr(x.lng||'')}"><input type="hidden" name="weatherName" value="${attr(x.weatherName||'')}">`;}
function weatherEditorInvalidate(){weatherEditorSeq++;weatherEditorHits=[];const out=$('#weather-city-results');if(out)out.innerHTML='';}
function weatherEditorClear(){const f=$('#editor');for(const k of ['lat','lng','weatherName'])if(f.elements[k])f.elements[k].value='';$('#weather-city-status').textContent='尚未選擇城市';}
function weatherCountryChanged(v){if(!$('#weather-city-query'))return;const f=$('#editor'),q=$('#weather-city-query');const old=editing.weatherCountry??editing.x.country??'';editing.weatherCountry=v;if(weatherKey(old)!==weatherKey(v)){weatherEditorClear();q.value='';}weatherEditorSeq++;weatherEditorHits=weatherPresets('',v);$('#weather-city-results').innerHTML=weatherButtons(weatherEditorHits,'editor');}
async function weatherEditorSearch(){const mark=editing,out=$('#weather-city-results'),f=$('#editor');if(!mark||!out||!['trip','new-trip'].includes(mark.type)||expenseSaving)return;const q=$('#weather-city-query').value.trim(),country=f.elements.country.value.trim(),seq=++weatherEditorSeq;const valid=()=>editing===mark&&seq===weatherEditorSeq&&$('#weather-city-query')?.value.trim()===q&&f.elements.country.value.trim()===country;weatherEditorHits=[];out.textContent='搜尋城市中…';try{const rows=await weatherLookup(q,country,valid);if(!valid())return;weatherEditorHits=rows;out.innerHTML=rows.length?weatherButtons(rows,'editor'):'找不到城市；請輸入城市名稱，例如 Jeju、Seoul。';}catch(e){if(valid())out.textContent=e.message;}}
function weatherScope(){return JSON.stringify([cloud.id,TBCloud.user()?.id||'',state.trip.title,state.trip.start,state.trip.end,state.trip.country]);}
function activeWeatherLocation(){if(weatherPreview?.scope===weatherScope())return weatherPreview;return C.coords(state.trip)?{lat:state.trip.lat,lng:state.trip.lng,title:weatherLocationLabel(state.trip)}:null;}
function weatherToolControls(){const loc=activeWeatherLocation();weatherToolSeq++;weatherToolHits=weatherPresets('',state.trip.country);return `<div class="weather-picker"><div class="row"><b>天氣地區</b><small>${loc?esc(loc.title):'尚未選擇城市'}</small></div><label class="field">搜尋城市<input id="weather-tool-query" type="search" maxlength="100" placeholder="濟州、首爾、東京…"></label><div class="actions">${btn('搜尋城市','weather-tool-search','','secondary')}${btn('更新天氣','tool-weather','','primary')}</div><div class="weather-results" id="weather-tool-results" aria-live="polite">${weatherButtons(weatherToolHits,'tool')}</div>${weatherAttribution()}<p class="mini muted">${cloudWritable()?'選取後儲存為旅程天氣地區並查詢。':'唯讀旅伴可選擇城市預覽，不會修改共享旅程。'}</p></div>`;}
function weatherToolInvalidate(){weatherToolSeq++;weatherToolHits=[];const out=$('#weather-tool-results');if(out)out.innerHTML='';}
async function weatherToolSearch(){const out=$('#weather-tool-results'),q=$('#weather-tool-query')?.value.trim()||'',scope=weatherScope(),seq=++weatherToolSeq;if(!out||toolBusy)return;const valid=()=>scope===weatherScope()&&seq===weatherToolSeq&&$('#weather-tool-query')?.value.trim()===q;weatherToolHits=[];out.textContent='搜尋城市中…';try{const rows=await weatherLookup(q,state.trip.country,valid);if(!valid())return;weatherToolHits=rows;out.innerHTML=rows.length?weatherButtons(rows,'tool'):'找不到城市；請輸入城市名稱，例如 Jeju、Seoul。';}catch(e){if(valid())out.textContent=e.message;}}
async function weatherPickerAction(a,id){if(cloud.busy||cloud.locked||blocked||expenseSaving||toolBusy)return;if(a==='weather-editor-search')return weatherEditorSearch();if(a==='weather-editor-clear'){if(!['trip','new-trip'].includes(editing?.type))return;weatherEditorClear();$('#weather-city-query').value='';weatherCountryChanged($('#editor').elements.country.value);return;}if(a==='weather-editor-select'){const h=weatherEditorHits.find(x=>x.id===id);if(!h||!['trip','new-trip'].includes(editing?.type))return;const f=$('#editor');f.elements.lat.value=h.lat;f.elements.lng.value=h.lng;f.elements.weatherName.value=h.title;$('#weather-city-query').value=h.title;$('#weather-city-status').textContent='已選擇：'+h.title;weatherEditorInvalidate();return;}if(a==='weather-tool-search')return weatherToolSearch();if(a==='weather-tool-select'){const h=weatherToolHits.find(x=>x.id===id);if(!h||tab!=='tools')return;const scope=weatherScope();weatherToolSeq++;if(cloudWritable()){if(!await mutate(n=>{n.trip.lat=h.lat;n.trip.lng=h.lng;n.trip.weatherName=h.title}))return;if(scope!==weatherScope())return;weatherPreview=null;}else{weatherPreview={...h,scope};}toolWeather=null;await toolAction('tool-weather','');}}

const coverWeatherCache=new Map(),coverWeatherPending=new Map();
function coverWeatherKey(){return C.coords(state.trip)?JSON.stringify([weatherScope(),state.trip.lat,state.trip.lng,state.trip.weatherName]):'';}
function coverWeatherIcon(code,isDay){return code===0?(isDay===0?'🌙':'☀️'):code===1||code===2?(isDay===0?'☁️':'⛅'):code===3?'☁️':code===45||code===48?'🌫️':code>=95?'⛈️':code>=71&&code<=77||code>=85&&code<=86?'❄️':code>=51&&code<=67||code>=80&&code<=82?'🌧️':'—';}
function coverWeatherText(code){return code===0?'晴天':code===1||code===2?'多雲':code===3?'陰天':code===45||code===48?'霧':code>=95?'雷雨':code>=71&&code<=77||code>=85&&code<=86?'下雪':code>=51&&code<=67||code>=80&&code<=82?'下雨':'天氣未提供';}
function coverWeatherMarkup(){const key=coverWeatherKey();if(!key)return '';return `<div class="cover-weather" id="cover-weather" role="status"><span>${esc(weatherLocationLabel(state.trip))} · 天氣載入中</span></div>`;}
function paintCoverWeather(key){const el=$('#cover-weather');if(!el||key!==coverWeatherKey()||tab!=='home'||cloud.locked)return;const cached=coverWeatherCache.get(key),x=cached?.data;el.innerHTML=x?`<span class="cover-weather-icon" aria-hidden="true">${coverWeatherIcon(x.code,x.isDay)}</span><span><strong>${esc(String(x.temp))}°C · ${coverWeatherText(x.code)}</strong><small>${esc(weatherLocationLabel(state.trip))} · 目前 ${esc(x.time.replace('T',' '))}${!navigator.onLine?' · 快取':''} · Open-Meteo</small></span>`:`<span>${esc(weatherLocationLabel(state.trip))} · ${cached?'天氣暫無資料':navigator.onLine?'天氣載入中':'離線，無天氣資料'}</span>`;}
function hydrateCoverWeather(){if(tab!=='home'||cloud.locked||blocked||!$('#cover-weather'))return;const key=coverWeatherKey();if(!key)return;const cached=coverWeatherCache.get(key);paintCoverWeather(key);if(!navigator.onLine||coverWeatherPending.has(key)||cached&&Date.now()-cached.at<(cached.data?900000:300000))return;const {lat,lng}=state.trip;const task=weatherFetch('https://api.open-meteo.com/v1/forecast?latitude='+encodeURIComponent(lat)+'&longitude='+encodeURIComponent(lng)+'&current=temperature_2m,weather_code,is_day&timezone=auto&temperature_unit=celsius').then(p=>{const x=p?.current;if(!x||!Number.isFinite(x.temperature_2m)||!Number.isInteger(x.weather_code)||typeof x.time!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(x.time))throw Error('invalid current weather');return {temp:Math.round(x.temperature_2m),code:x.weather_code,isDay:x.is_day,time:x.time};}).catch(()=>null).then(data=>{if(coverWeatherCache.size>=16)coverWeatherCache.delete(coverWeatherCache.keys().next().value);coverWeatherCache.set(key,{at:Date.now(),data});paintCoverWeather(key);}).finally(()=>coverWeatherPending.delete(key));coverWeatherPending.set(key,task);}
