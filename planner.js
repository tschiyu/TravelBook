'use strict';
// Links are opened on demand; no third-party photo requests during rendering.
function photoLink(url){const href=C.receiptLink(url||'');return href?`<p><a class="linkbtn" href="${attr(href)}" target="_blank" rel="noopener noreferrer">▧ 查看景點照片</a></p>`:''}
function placesPage(){const rows=[...(state.places||[])].sort((a,b)=>b.votes.length-a.votes.length||a.title.localeCompare(b.title,'zh-Hant'));return page('景點收藏','全家候選景點 · 意願紀錄 · 排入行程',cloudWritable()?btn('＋ 新增','edit-place','','primary'):'')+`<div class="notice">星號為全家共享收藏；點亮表示已收藏。依意願票數排序，加入行程建立獨立副本。</div><div class="card"><label class="field">加入行程的預設日期<select id="place-day">${C.days(state).map((d,i)=>`<option value="${i}" ${i===day?'selected':''}>${d}</option>`).join('')}</select></label>${go('回每日行程','itinerary')}</div><div class="stack">${rows.map(p=>`<article class="card unified-record"><div class="record-heading">${placeHeading('place',p)}${tag('♥ '+p.votes.length+' / '+state.members.length)}</div><div class="unified-preview">${locationPhotoCard('place',p)}<div class="event-copy"><p class="mini muted">${esc(p.category)} · ${esc(p.korean)}</p><p class="mini">${esc(p.address)}</p><p>${esc(p.note)}</p><p class="mini">${esc(p.votes.map(memberName).join('、')||'尚無意願紀錄')}</p></div></div>${detailPanel(p)}${photoLink(p.photo)}${mediaGallery('place',p.id,false)}<div class="record-actions">${recordNavigation(p)}${locationDMButton('place',p)}${cloudWritable()?`${btn('＋ 排入行程','place-add-day',p.id,'primary')}${btn('編輯／投票','edit-place',p.id)}`:''}</div></article>`).join('')||empty('尚未收藏景點，可從每日行程按 ☆ 收藏。')}</div>`}
function plannerInit(){let dragged=null;document.addEventListener('change',e=>{if(e.target.id==='place-day')day=Number(e.target.value)});document.addEventListener('dragstart',e=>{const el=e.target.closest('[data-event-row]');if(!el||!cloudWritable())return;dragged=el.dataset.eventRow;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragged)});document.addEventListener('dragover',e=>{if(dragged&&e.target.closest('[data-event-row]')&&cloudWritable()){e.preventDefault();e.dataTransfer.dropEffect='move'}});document.addEventListener('drop',e=>{const t=e.target.closest('[data-event-row]');if(!dragged||!t||!cloudWritable())return;e.preventDefault();const id=dragged;dragged=null;const n=C.clone(state);if(C.reorderEvent(n,id,t.dataset.eventRow))commit(n)});document.addEventListener('dragend',()=>{dragged=null});}
plannerInit();

// Touch/pen-only reorder: drag the dedicated grip; scrolling elsewhere stays native.
(function(){let grip=null,start=null,target=null,originTrip='',originRev=0;function clear(){if(target)target.classList.remove('drop-target');if(grip)grip.classList.remove('dragging');grip=null;target=null;start=null;}document.addEventListener('pointerdown',e=>{const g=e.target.closest?.('.drag-handle');if(!g||e.pointerType==='mouse'||!cloudWritable())return;const row=g.closest('[data-event-row]');if(!row)return;e.preventDefault();grip=g;start=row.dataset.eventRow;originTrip=cloud.id;originRev=cloud.revision;g.classList.add('dragging');g.setPointerCapture(e.pointerId);});document.addEventListener('pointermove',e=>{if(!grip)return;if(target)target.classList.remove('drop-target');target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-event-row]');if(target)target.classList.add('drop-target');});document.addEventListener('pointerup',e=>{if(!grip)return;const id=start,to=target?.dataset.eventRow;clear();if(id&&to&&cloudWritable()&&cloud.id===originTrip&&cloud.revision===originRev){const n=C.clone(state);if(C.reorderEvent(n,id,to))commit(n);}});document.addEventListener('pointercancel',clear);})();

// Nominatim is a manual-only backup. The owner sets a compliant proxy or private endpoint.
let routeBusy=false,routeLast=0;
// Search is opt-in by typing in a clearly labelled public-place field; no background geocoding.
let photonCache=new Map(),photonLast=0,photonQueue=Promise.resolve();
async function photonLookup(q,area='',center=null,lang='',valid=()=>true){const url=C.photonURL(q,area,center,lang);const key=url,hit=photonCache.get(key);if(hit&&Date.now()-hit.at<300000)return hit.rows;const run=async()=>{if(!valid())return [];const old=photonCache.get(key);if(old&&Date.now()-old.at<300000)return old.rows;const wait=Math.max(0,1250-(Date.now()-photonLast));if(wait)await new Promise(r=>setTimeout(r,wait));if(!valid())return [];photonLast=Date.now();const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);try{const r=await fetch(url,{signal:ctrl.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});if(!r.ok)throw Error(r.status===429?'搜尋服務忙碌，請稍後再試。':'搜尋服務暫時無法使用。');const rows=C.photonCandidates(await r.json());if(photonCache.size>=32)photonCache.delete(photonCache.keys().next().value);photonCache.set(key,{at:Date.now(),rows});return rows;}finally{clearTimeout(timer);}};const task=photonQueue.then(run,run);photonQueue=task.catch(()=>{});return task;}
// The config is fetched from the site's origin only when a manual backup is necessary; never PWA-cached.
let backupCache=new Map(),backupQueue=Promise.resolve(),backupLast=0,backupBlockedUntil=0;
async function backupEndpoint(){
 try{
  const r=await fetch(new URL('geocoding-config.json',location.href).href,{cache:'no-store',credentials:'same-origin'});
  if(!r.ok)return '';const cfg=await r.json();if(cfg.enabled!==true||typeof cfg.endpoint!=='string'||!cfg.endpoint.trim())return '';
  const u=new URL(cfg.endpoint,location.href),local=['localhost','127.0.0.1','[::1]'].includes(u.hostname)&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  // Public API is accessed only by the operator-controlled shared proxy, never directly by clients.
  if((u.protocol!=='https:'&&!(local&&u.protocol==='http:'))||u.username||u.password||u.search||u.hash||/(^|\.)openstreetmap\.org$/i.test(u.hostname))return '';
  return u.href;
 }catch{return ''}
}
async function nominatimLookup(q,area,country,valid){
 const endpoint=await backupEndpoint();if(!valid())return {rows:[],info:''};
 if(!endpoint)return {rows:[],info:'Nominatim 備援尚未設定；可使用外部地圖或貼上座標。'};
 const url=C.nominatimURL(endpoint,q,C.placeSearchArea(area,q),country),run=async()=>{
  if(!valid())return {rows:[],info:''};
  const old=backupCache.get(url);if(old&&Date.now()-old.at<3600000)return {rows:old.rows,info:old.rows.length?'Nominatim 備援結果（快取）':'Nominatim 未找到地點（快取）'};
  if(Date.now()<backupBlockedUntil)return {rows:[],info:'備援搜尋冷卻中，請稍後再試。'};
  const wait=Math.max(0,1250-(Date.now()-backupLast));if(wait)await new Promise(r=>setTimeout(r,wait));if(!valid())return {rows:[],info:''};
  backupLast=Date.now();const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
  try{
   const r=await fetch(url,{signal:ctrl.signal,credentials:'omit',cache:'no-store',referrerPolicy:'origin',headers:{Accept:'application/json'}});
   if(!r.ok){if([403,429,503].includes(r.status))backupBlockedUntil=Date.now()+60000;throw Error('backup unavailable')}
   const data=await r.json();if(!Array.isArray(data))throw Error('invalid response');const rows=C.nominatimCandidates(data);
   if(backupCache.size>=64)backupCache.delete(backupCache.keys().next().value);backupCache.set(url,{at:Date.now(),rows});
   return {rows,info:rows.length?'Nominatim 備援結果':'Nominatim 未找到地點'};
  }catch{return {rows:[],info:'Nominatim 備援暫時不可用，可改貼座標。'};}finally{clearTimeout(timer);}
 };
 const task=backupQueue.then(run,run);backupQueue=task.catch(()=>{});return task;
}
function nominatimCredit(){return '<small class="mini muted">地點資料：<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> · <a href="https://operations.osmfoundation.org/policies/nominatim/" target="_blank" rel="noopener noreferrer">Nominatim 使用規範</a></small>';}
 // Bounded alias lookup; optional encyclopedia language fallback on unmatched place names.
let wikiAliasLast=0;const wikiAliasCache=new Map();
async function wikiAliasLookup(q,region,valid){const key=region+'|'+q,old=wikiAliasCache.get(key);if(old&&Date.now()-old.at<300000)return old.terms;if(!valid()||Date.now()-wikiAliasLast<3000)return [];wikiAliasLast=Date.now();const u=new URL('https://zh.wikipedia.org/w/api.php');for(const [k,v] of Object.entries({action:'query',generator:'search',gsrsearch:q,gsrlimit:'3',prop:'coordinates|langlinks',lllimit:'100',format:'json',formatversion:'2',origin:'*'}))u.searchParams.set(k,v);const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),7000);try{const r=await fetch(u.href,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok||!valid())return [];const terms=C.wikiPlaceTerms(await r.json(),region);if(wikiAliasCache.size>=32)wikiAliasCache.delete(wikiAliasCache.keys().next().value);wikiAliasCache.set(key,{at:Date.now(),terms});return terms;}catch{return [];}finally{clearTimeout(timer);}}
async function multilingualLookup(q,area,center,valid,automatic=false){
 const country=state.trip.country||'',plan=C.placeQueryPlan(q,area,country),rows=[],used=new Set();
 // Bias a default destination search to the trip reference point, not to a
 // previous stop which might be an airport in another country.
 const bias=center||(C.coords(state.trip)&&C.simplePlace(plan.area)===C.simplePlace(country)?state.trip:null);
 let tries=0,failed=null;
 const lookup=async(term,region=plan.area)=>{
  const translated=C.placeSearchArea(region,term),key=term+'|'+translated;
  if(!valid()||tries>=3||used.has(key))return;
  used.add(key);tries++;
  const hits=await photonLookup(term,translated,bias,'',valid);
  if(!valid())return;
  for(const h of hits)rows.push({...h,matchedTerm:term});
 };
 const best=()=>C.rankPlaceCandidates(rows,q,plan.area,country,{limit:12});
 const good=()=>best().some(x=>!x.foreign&&x.matchScore>=(plan.generic?66:76));
 for(const term of plan.terms){
  if(!valid()||tries>=3)break;
  try{await lookup(term);}catch(err){failed=err;break;}
  // For known bilingual names, do a second bounded query when the first
  // result lacks a local name, or when it only returned irrelevant places.
  const relevant=best().find(x=>!x.foreign&&x.matchScore>=76);
  if(good()&&(plan.generic||!plan.aliases.length||relevant?.korean||tries>=2))break;
  if(automatic&&tries>=2&&good())break;
 }
 if(!good()&&!failed&&valid()&&tries<3&&/[\u3400-\u9fff]/.test(plan.query)&&(!automatic||plan.query.trim().length>=3)){
  const extras=await wikiAliasLookup(plan.query,plan.region,valid);
  for(const term of extras){if(!valid()||tries>=3)break;try{await lookup(term);}catch(err){failed=err;break;}if(good())break;}
 }
 if(!rows.length&&failed)throw failed;
 return valid()?best():[];
}
// Queries containing URLs or coordinates never go to geocoding providers.
function externalPlaceChoices(q,area){
 if(C.parsePlaceInput(area))return '';
 const targets=C.placeSearchLinks(q,area);
 if(!targets.length)return '';
 return `<div class="lookup-links"><span>也可開啟外部搜尋</span><div>${targets.map(([t,url])=>`<a href="${attr(url)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('')}</div>
 <small>回到旅伴，貼上地標完整網址或「緯度, 經度」。短網址請先開啟，再長按地標複製座標。</small></div>`;
}
function placeExplanation(h){
 const secondary=[h.aliasLabel,h.korean,h.english].filter((v,i,a)=>v&&C.simplePlace(v)!==C.simplePlace(h.title)&&a.findIndex(x=>C.simplePlace(x)===C.simplePlace(v))===i);
 const source=h.source||'公開地圖';
 return `<div class="lookup-meta"><span class="lookup-source ${h.foreign?'lookup-warning':''}">${esc(source)}</span><span class="lookup-category">${esc(h.category||'景點')}</span>${h.unlocated?'<span class="lookup-warning">未定位</span>':h.foreign?'<span class="lookup-warning">其他國家</span>':h.matchScore>=100?'<span class="lookup-exact">名稱相符</span>':h.matchScore>=76?'<span class="lookup-category">名稱接近</span>':h.sourceKind==='online'&&!h.matchScore?'<span class="lookup-warning">其他候選</span>':''}</div>${secondary.length?`<small class="lookup-name">${esc(secondary.join(' · '))}</small>`:''}<small class="lookup-address">${esc(h.address||(h.pin?h.lat+', '+h.lng:h.unlocated?'尚無座標':'地址未提供'))}</small>`;
}
function placeLocalRows(q,area,editorOnly=false){
 return C.savedPlaces(state,q,area,{allowEmpty:!editorOnly,includeUnlocated:!editorOnly,limit:q?16:6});
}
async function placesForQuery(q,area,center,valid,automatic,editorOnly=false,forceBackup=false){
 if(C.parsePlaceInput(area))return {rows:[],links:'',info:'網址與座標請貼在地點搜尋欄，區域欄只填地名。'};
 const paste=C.parsePlaceInput(q);
 if(paste){
  const canKeep=!paste.hit&&C.safeMap(q)&&q.length<=2000;
  const linkButton=canKeep?`<div class="lookup-links">${btn(editing?'保留地圖連結':'以連結新增行程',editing?'route-keep-link':'addpick-keep-link','','secondary','type="button"')}<small>可保留分享網址，之後補定位。</small></div>`:'';
  const lookup=paste.lookup?`<div class="lookup-links">${btn('搜尋地標名稱：'+paste.lookup,editorOnly?'route-paste-name':'addpick-paste-name',paste.lookup,'primary','type="button"')}</div>`:'';
  return {rows:paste.hit?[{...paste.hit,id:'pasted-0',sourceKind:'pin'}]:[],info:paste.warning||'',links:lookup+linkButton};
 }
 const plan=C.placeQueryPlan(q,area,state.trip.country),local=placeLocalRows(q,plan.area,editorOnly);
 if(!q.trim())return {rows:local,info:local.length?'收藏與本旅程地點':'輸入名稱、地址或座標即可搜尋。',links:''};
 let links=externalPlaceChoices(plan.query,plan.area);
 let online=[],info='';
 if(!navigator.onLine)info='目前離線 · 可使用旅程內地點或座標。';
 // Exact, located local results are immediately reusable; manual Search also
 // queries public data except the explicit building-address reference.
 else if(!local.some(x=>x.reference)&&(!automatic||!local.some(x=>!x.unlocated&&x.matchScore>=100&&!x.foreign))){
  try{online=await multilingualLookup(q,plan.area,center,valid,automatic);}
  catch(e){info='公開地圖搜尋暫時無法使用，可改用外部地圖或貼上座標。';}
 }else if(!local.some(x=>x.reference))info='已找到旅程內地點 · 按搜尋可查更多公開結果。';
 // Never call Nominatim on typing, map moves, pasted coordinates/links, or background tasks.
 if(!automatic&&navigator.onLine&&valid()&&(forceBackup||!local.some(x=>x.reference)&&!online.length)){
  const back=await nominatimLookup(plan.query,plan.area,state.trip.country,valid);if(valid()){online.push(...back.rows);info=[info,back.info].filter(Boolean).join(' · ');if(back.rows.length)links=nominatimCredit()+links;}
 }else if(automatic&&!online.length&&!local.length&&navigator.onLine)info=[info,'按搜尋或 Enter 可查地址備援。'].filter(Boolean).join(' · ');
 const rows=C.rankPlaceCandidates([...local,...online],q,plan.area,state.trip.country,{limit:12});
 if(!rows.length)info=['查無相符地點，試試當地名稱、地址或貼上座標。',info].filter(Boolean).join(' · ');
 if(plan.embedded&&rows.length)info=[info,'搜尋區域：'+plan.area].filter(Boolean).join(' · ');
 return {rows,info,links};
}
function coordinateTools(x={},weather=false){
 const initial=x.title||x.name||x.address||'';
 return `<section class="geo-picker"><div class="row wrap"><b>${weather?'天氣查詢地區（選填）':'地點搜尋與定位'}</b><span id="geo-status" class="mini muted">${C.coords(x)?'已定位':'尚未定位'}</span></div>
 <label class="field">搜尋地點<input id="geo-query" type="search" maxlength="4096" value="${attr((weather?x.country:initial)||'')}" placeholder="名稱、地址、地圖連結或座標"></label>
 <label class="field geo-area">搜尋區域（可修改）<input id="geo-area" maxlength="100" value="${attr((weather?x.country:state.trip.country)||'')}"></label>
 <div class="actions">${btn('搜尋地點','route-geocode','','primary','type="button"')}${btn('用名稱查','route-by-name','','secondary','type="button"')}${btn('用地址查','route-by-address','','secondary','type="button"')}${btn('清除定位','route-clear','','secondary','type="button"')}</div>
 <div id="geo-results" class="geo-results" aria-live="polite"></div><p class="mini muted">可用中文、英文或當地名稱；座標及網址在裝置解析。公開名稱會送至 Photon；手動搜尋可能查詢設定的 Nominatim 備援，請勿搜尋私人地址。</p></section><input type="hidden" name="lat" value="${attr(x.lat||'')}"><input type="hidden" name="lng" value="${attr(x.lng||'')}">`;
}
function editorGeoRows(rows,info='',links=''){
 return (info?'<p>'+esc(info)+'</p>':'')+rows.map(h=>`<button type="button" class="geo-hit" data-action="route-select" data-id="${attr(h.id)}"><b>${esc(h.title)}</b>${placeExplanation(h)}</button>`).join('')+links;
}
function editorLocalPreview(){
 const out=$('#geo-results'),q=($('#geo-query')?.value||'').trim(),area=($('#geo-area')?.value||'').trim();
 if(!out)return;
 const paste=C.parsePlaceInput(q);
 editorGeoHits=paste?.hit?[{...paste.hit,id:'pasted-0'}]:paste||!q?[]:placeLocalRows(q,area,true);
 out.innerHTML=editorGeoRows(editorGeoHits,editorGeoHits.length?'旅程內相符地點':'');
}
let editorGeoHits=[],editorGeoSeq=0,editorGeoTimer;
async function editorGeoSearch(automatic=false,forceBackup=false){
 clearTimeout(editorGeoTimer);
 const marker=editing,out=$('#geo-results'),q=($('#geo-query')?.value||'').trim(),area=($('#geo-area')?.value||'').trim(),scope=mapConsentScope(),seq=++editorGeoSeq;
 if(!marker||!out||!cloudWritable())return;
 editorGeoHits=[];
 if(!q){out.textContent='請輸入名稱、地址或座標。';return;}
 const valid=()=>editing===marker&&scope===mapConsentScope()&&seq===editorGeoSeq&&cloudWritable()&&($('#geo-query')?.value||'').trim()===q&&($('#geo-area')?.value||'').trim()===area;
 editorLocalPreview();out.innerHTML=editorGeoRows(editorGeoHits,editorGeoHits.length?'旅程內地點 · 搜尋公開地圖中…':'搜尋中…');
 const {rows,info,links}=await placesForQuery(q,area,null,valid,automatic,true,forceBackup);
 if(!valid())return;
 editorGeoHits=rows;
 out.innerHTML=editorGeoRows(rows,info,links);
}
function editorGeoSelect(id){
 const h=editorGeoHits.find(x=>x.id===id),f=$('#editor');
 if(!h||!C.coords(h)||!editing||!cloudWritable())return;
 const field=k=>f.querySelector('[name='+k+']');
 if(field('lat')?.value!==h.lat||field('lng')?.value!==h.lng){
  if(field('map'))field('map').value=C.safeMap(h.map||'')||'';
 }
 for(const [k,v] of Object.entries({lat:h.lat,lng:h.lng,address:h.address,korean:h.korean})){
  if(field(k)&&v)field(k).value=v;
 }
 const title=field('title')||field('name');
 if(title&&(!title.value.trim()||(!editing.id&&!h.pin&&['event','place'].includes(editing.type)&&title.value.trim()===($('#geo-query')?.value||''))))title.value=h.title;
 const category=field('category');
 if(!h.pin&&category&&['其他','景點'].includes(category.value))category.value=h.category;
 $('#geo-status').textContent=(h.camera?'地圖中心 · 請核對':'已定位')+' · '+h.title;
 $('#geo-results').textContent='已帶入位置，請核對名稱、地址及交通時間後儲存。';
 editorGeoHits=[];editorGeoSeq++;
}

async function routeJSON(url){if(routeBusy||Date.now()-routeLast<1200)throw Error('請勿連續查詢，稍後再試');routeBusy=true;routeLast=Date.now();const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);try{const res=await fetch(url,{signal:ctrl.signal,cache:'no-store',credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin'});if(!res.ok)throw Error('服務暫時無法取得（'+res.status+'）');return await res.json();}finally{clearTimeout(timer);routeBusy=false;}}
async function routeAction(a,id){if(blocked||cloud.locked||cloud.busy||!cloudWritable())return;try{if(a==='route-keep-link'){
 const link=C.safeMap(($('#geo-query')?.value||'').trim()),f=$('#editor');
 if(!editing||!link||link.length>2000||!f.querySelector('[name=map]'))return;
 if(f.querySelector('[name=lat]')?.value&&!confirm('保留新連結會清除舊的定位，繼續嗎？'))return;
 f.querySelector('[name=map]').value=link;
 for(const k of ['lat','lng'])f.querySelector('[name='+k+']').value='';
 $('#geo-status').textContent='已帶入連結 · 尚未定位';$('#geo-results').textContent='請填寫名稱並儲存。';return;
}if(a==='route-by-name'||a==='route-by-address'){
 const f=$('#editor'),byName=a==='route-by-name';
 const q=(byName?(f.querySelector('[name=title]')||f.querySelector('[name=name]')):f.querySelector('[name=address]'))?.value?.trim();
 if(!q){$('#geo-results').textContent=byName?'請先填寫名稱。':'請先在地址欄填入地點的公開門牌。';return;}
 $('#geo-query').value=q;await editorGeoSearch();return;
}if(a==='route-paste-name'){const parsed=C.parsePlaceInput(($('#geo-query')?.value||'').trim());if(parsed?.lookup===id){$('#geo-query').value=id;await editorGeoSearch();}return;}if(a==='route-geocode'){await editorGeoSearch();return;}if(a==='route-select'){editorGeoSelect(id);return;}if(a==='route-clear'){clearTimeout(editorGeoTimer);const f=$('#editor');if(!editing)return;for(const k of ['lat','lng']){const el=f.querySelector('[name='+k+']');if(el)el.value='';}$('#geo-status').textContent='尚未定位';editorGeoHits=[];editorGeoSeq++;$('#geo-results').textContent='已清除定位，儲存後生效。';return;}
if(a==='route-fetch'){const date=C.days(state)[day],leg=C.roadPlan(state.events.filter(e=>e.date===date)).legs.find(l=>l.to.id===id);if(!leg||!['drive','walk'].includes(leg.mode)||!C.coords(leg.from)||!C.coords(leg.to))return;const scope=cloud.id,baseState=state,account=TBCloud.user()?.id||'',original=C.roadFingerprint(leg.from,leg.to,leg.mode);if(!confirm('將兩站座標送至 FOSSGIS / OSRM 道路服務（服務可能保留查詢紀錄）？只適合公開景點，非即時交通。'))return;const base='https://routing.openstreetmap.de/routed-'+(leg.mode==='walk'?'foot':'car')+'/route/v1/driving/';const path=[leg.from,leg.to].map(x=>Number(x.lng)+','+Number(x.lat)).join(';');const data=await routeJSON(base+path+'?overview=simplified&geometries=geojson&steps=false');const result=C.decodeRoad(data,leg.from,leg.to,leg.mode);if(scope!==cloud.id||account!==(TBCloud.user()?.id||'')||(!scope&&state!==baseState)||!cloudWritable()||C.days(state)[day]!==date)throw Error('旅程或日期已切換，未儲存');const now=C.roadPlan(state.events.filter(e=>e.date===date)).legs.find(l=>l.to.id===id);if(!now||C.roadFingerprint(now.from,now.to,now.mode)!==original)throw Error('路線已變更，請重新查詢');if(await mutate(n=>{n.events.find(e=>e.id===id).roadResult=result}))notify('已儲存道路預估；手填數值仍優先');}
}catch(e){notify(e.message||'路線服務無法取得');}}

let mapSearch='',mapSelected='',mapTileKey='',mapContext='';
function mapKey(){return JSON.stringify([cloud.id,TBCloud.user()?.id||'',state.trip.title,C.days(state)[day],state.events.filter(e=>e.date===C.days(state)[day]).map(e=>[e.id,e.lat,e.lng,e.status,e.roadResult?.key,e.roadResult?.at])]);}
let mapViewState=null,mapViewKey='',mapViewModel=null,mapDrag=null,wikiBusy=false,wikiLast=0,wikiResults=[],wikiScope='';
function mapViewFor(rows){const key=JSON.stringify([mapConsentScope(),C.days(state)[day],rows.map(e=>[e.id,e.lat,e.lng,e.roadResult?.key])]);if(key!==mapViewKey){mapViewKey=key;mapViewState=null;}return mapViewState;}
// MapLibre uses actual OpenFreeMap vector tiles. No schematic map fallback.
const MAPLIBRE_CDN='https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/';
const OPENFREE_STYLE='https://tiles.openfreemap.org/styles/liberty';
let liveMap=null,liveMapMount=null,mapLoadPromise=null,mapPayload=null,liveMapTimer=null,mapEpoch=0,liveMapReady=false,liveLib=null,liveMarkers=[],mapFocusOverride=null;
function mapLibrary(){if(mapLoadPromise)return mapLoadPromise;if(window.maplibregl)return Promise.resolve(window.maplibregl);mapLoadPromise=new Promise((resolve,reject)=>{const local=typeof location!=='undefined'&&(['localhost','127.0.0.1','[::1]'].includes(location.hostname)||location.protocol==='file:');const base=local?MAPLIBRE_CDN:'./vendor/';const link=document.createElement('link');link.rel='stylesheet';link.href=base+'maplibre-gl.css';const script=document.createElement('script');script.src=base+'maplibre-gl.js';script.async=true;let css=false,js=false,done=false;const timer=setTimeout(()=>fail(),15000);function fail(){if(done)return;done=true;clearTimeout(timer);script.remove();link.remove();reject(Error('地圖引擎無法載入'));}function ready(){if(!done&&css&&js){if(!window.maplibregl){fail();return}done=true;clearTimeout(timer);resolve(window.maplibregl);}}link.onerror=script.onerror=fail;link.onload=()=>{css=true;ready()};script.onload=()=>{js=true;ready()};document.head.append(link,script);}).catch(e=>{mapLoadPromise=null;throw e;});return mapLoadPromise;}
function mapDefaultCenter(){const t=state.trip;if(C.coords(t))return [Number(t.lng),Number(t.lat)];const title=t.title||'';if(/JEJU|濟州|제주/i.test(title))return [126.53,33.45];const centers={'韓國':[127.8,36.4],'日本':[138,36.5],'台灣':[120.95,23.7],'臺灣':[120.95,23.7]};return centers[t.country]||[0,20];}
function mapUnmount(){mapEpoch++;clearTimeout(liveMapTimer);liveMapReady=false;liveLib=null;for(const marker of liveMarkers){try{marker.remove()}catch{}}liveMarkers=[];if(liveMap){try{liveMap.remove();}catch{}liveMap=null;}liveMapMount=null;mapPayload=null;}
// Lines only connect consecutive located stops, never invent a route or bridge an unknown location.
function dailyMapLines(rows){return C.roadPlan(rows).legs.flatMap(l=>{if(!C.coords(l.from)||!C.coords(l.to))return [];const p=l.road?.points,road=Array.isArray(p)&&p.length>=2&&p.every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&C.coords({lng:String(v[0]),lat:String(v[1])}));return [{type:'Feature',properties:{kind:road?'road':'order',from:l.from.id,to:l.to.id},geometry:{type:'LineString',coordinates:road?p:[[Number(l.from.lng),Number(l.from.lat)],[Number(l.to.lng),Number(l.to.lat)]]}}];});}
function dailyFlow(rows){const r=C.roadPlan(rows);if(!r.stops.length)return '<section class="card daily-flow"><h2>本日行程流程</h2><p class="muted">尚未安排景點。</p></section>';const icon=e=>({景點:'📍',餐飲:'🍴',交通:'🚗',住宿:'🏨',購物:'🛍',航班:'✈',其他:'●'}[e.category]||'📍');return `<section class="card daily-flow"><div class="flow-header"><div><span class="flow-kicker">DAY ${typeof day==='number'?day+1:1} / ITINERARY</span><h2>本日行程流程</h2></div><span class="flow-count">${r.stops.length} 站</span></div><div class="flow-metrics"><div><small>道路距離</small><strong>${r.legs.length&&r.missingDistance<r.legs.length?r.distance+' km':'待補'}</strong></div><div><small>交通時間</small><strong>${r.legs.length&&r.missingTime<r.legs.length?r.time+' 分':'待補'}</strong></div><div><small>已知停留</small><strong>${r.stay} 分</strong></div></div><p class="mini muted">${r.missingDistance||r.missingTime?'部分交通待補 · ':''}依行程順序 · 非地理位置圖</p><ol class="flow-stops">${r.stops.map((e,i)=>{const l=r.legs[i-1];return `<li>${l?`<div class="flow-leg"><span class="flow-connector">↓</span><span class="flow-travel">${esc(C.ROAD_MODES[l.mode])} · ${l.distance==null?'距離待補':esc(l.distance)+' km'} · ${l.time==null?'時間待補':esc(l.time)+' 分'}${l.distanceSource==='road'||l.timeSource==='road'?'（道路預估）':''}</span></div>`:''}<button class="flow-stop" data-action="detail-open" data-id="${attr('event|'+e.id)}"><span class="flow-number">${i+1}</span><span class="flow-category" aria-hidden="true">${icon(e)}</span><span class="flow-copy"><small class="flow-time">${esc(e.time||'時間待定')} ${i===0?' · 起點':i===r.stops.length-1?' · 終點':''}</small><strong>${esc(e.title)}</strong><small>${esc(e.category||'景點')}${r.stays[e.id]?.minutes!=null?' · 停留 '+esc(r.stays[e.id].minutes)+' 分'+(r.stays[e.id].source==='auto'?'（自動）':''):r.stays[e.id]?.source==='conflict'?' · 時間衝突':''}</small></span><span aria-hidden="true">›</span></button></li>`}).join('')}</ol><p class="mini muted">道路：<a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener noreferrer">FOSSGIS / OSRM</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">修正地圖</a></p></section>`;}
function actualMapCanvas(rows,online){if(!online)return '';const picker=planAdding&&addMode==='map'&&addScope===pickerScope();mapViewFor(rows);if(picker&&mapFocusOverride){mapViewState=mapFocusOverride;mapFocusOverride=null;}mapPayload={rows:rows.filter(C.coords),all:rows,picker,key:mapViewKey,view:mapViewState};return `<div class="live-map-shell"><div id="live-map" class="live-map" aria-label="實際道路地圖"></div><p id="live-map-status" class="mini muted" role="status">載入線上地圖…</p><div class="actions">${btn('全部站點','map-fit')}<a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></div></div>`;}
function fitLiveMap(m,p){const rows=p.rows;if(rows.length>1){const lng0=Number(rows[0].lng),xs=rows.map(x=>lng0+((Number(x.lng)-lng0+540)%360)-180),ys=rows.map(x=>Number(x.lat));m.fitBounds([[Math.min(...xs),Math.min(...ys)],[Math.max(...xs),Math.max(...ys)]],{padding:45,maxZoom:15,duration:0});}else if(rows.length)m.jumpTo({center:[Number(rows[0].lng),Number(rows[0].lat)],zoom:13});else m.jumpTo({center:mapDefaultCenter(),zoom:mapDefaultCenter()[0]===0?2:7});}
function mapMount(){const p=mapPayload,el=$('#live-map'),status=$('#live-map-status');if(!p||!el||!status||!document.createElement||!el.getClientRects().length)return;const epoch=mapEpoch;const valid=()=>epoch===mapEpoch&&el.isConnected&&navigator.onLine;const fail=()=>{if(!valid())return;clearTimeout(liveMapTimer);try{liveMap?.remove();}catch{}liveMap=null;liveMapReady=false;liveMarkers=[];el.hidden=true;status.textContent='地圖暫時無法載入，請使用景點導航或重新開啟地圖。';};mapLibrary().then(lib=>{if(!valid())return;try{const m=new lib.Map({container:el,style:OPENFREE_STYLE,center:p.view?.center||mapDefaultCenter(),zoom:p.view?.zoom??(mapDefaultCenter()[0]===0?2:7),renderWorldCopies:false,attributionControl:true,maxPitch:0});liveMap=m;liveMapMount=p;liveLib=lib;if(!p.view?.center)fitLiveMap(m,p);m.addControl(new lib.NavigationControl({showCompass:false}),'top-right');let ready=false,initialError=false;liveMapTimer=setTimeout(()=>{if(!ready)fail();},18000);m.on('error',()=>{if(!ready){initialError=true;status.textContent='地圖載入中或圖資暫時不可用…';}});m.on('load',()=>{if(!valid()||liveMap!==m)return;if(initialError){fail();return;}try{ready=true;liveMapReady=true;clearTimeout(liveMapTimer);status.textContent='';const lines=p.picker?[]:dailyMapLines(p.all);if(lines.length){m.addSource('tb-routes',{type:'geojson',data:{type:'FeatureCollection',features:lines}});m.addLayer({id:'tb-routes-outline',type:'line',source:'tb-routes',filter:['==',['get','kind'],'road'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':7}});m.addLayer({id:'tb-routes',type:'line',source:'tb-routes',filter:['==',['get','kind'],'road'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#176757','line-width':4}});m.addLayer({id:'tb-order-links',type:'line',source:'tb-routes',filter:['==',['get','kind'],'order'],layout:{'line-cap':'round'},paint:{'line-color':'#b85e20','line-width':3,'line-dasharray':[2,2]}});}renderLivePins();if(p.fitOnLoad)fitLiveMap(m,p);m.on('moveend',()=>{if(valid()&&liveMap===m){const c=m.getCenter();mapViewState={center:[c.lng,c.lat],zoom:m.getZoom()};}});if(p.picker)bindPickerMapGestures(m,el,valid);}catch{fail();}});}catch{fail();}}).catch(fail);}
// Only the search picker's map accepts custom pins. Map marker/control taps and pans never create one.
function bindPickerMapGestures(m,el,valid){
 let hold=null,start=null,active=null,suppressedUntil=0;
 const canvas=typeof m.getCanvas==='function'?m.getCanvas():el;
 const eligible=()=>valid()&&liveMap===m&&liveMapReady&&cloudWritable()&&planAdding&&addMode==='map';
 const clear=()=>{clearTimeout(hold);hold=null;start=null;active=null;};
 const isControl=e=>!!e?.target?.closest?.('.tb-map-pin,.tb-custom-pin,.maplibregl-ctrl,.maplibregl-popup');
 m.on('click',e=>{if(!eligible()||Date.now()<suppressedUntil||isControl(e.originalEvent))return;showCustomMapPin(e.lngLat);});
 m.on('contextmenu',e=>{if(!eligible()||Date.now()<suppressedUntil||isControl(e.originalEvent))return;e.preventDefault?.();e.originalEvent?.preventDefault();clear();suppressedUntil=Date.now()+800;showCustomMapPin(e.lngLat);});
 canvas.addEventListener('pointerdown',e=>{
  if(active!==null){clear();return;}
  if(!eligible()||!['touch','pen'].includes(e.pointerType)||isControl(e)||!e.isPrimary)return;
  active=e.pointerId;start={x:e.clientX,y:e.clientY};hold=setTimeout(()=>{
   if(!eligible()||!start||typeof m.unproject!=='function'){clear();return;}
   const rect=canvas.getBoundingClientRect(),point=m.unproject([start.x-rect.left,start.y-rect.top]);clear();suppressedUntil=Date.now()+1000;showCustomMapPin(point);
  },650);
 },{passive:true});
 canvas.addEventListener('pointermove',e=>{if(e.pointerId===active&&start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)clear();},{passive:true});
 for(const type of ['pointerup','pointercancel','pointerleave'])canvas.addEventListener(type,clear,{passive:true});
 m.on('dragstart',clear);m.on('zoomstart',clear);m.on('remove',clear);
}
function renderLivePins(){if(!liveMapReady||!liveMap||!liveLib||!liveMapMount)return;for(const marker of liveMarkers)marker.remove();liveMarkers=[];const p=liveMapMount;for(const x of p.rows){if(x.id==='picker-center')continue;const b=document.createElement('button');b.type='button';b.className='tb-map-pin';b.textContent=String(p.all.filter(y=>y.id!=='picker-center').findIndex(y=>y.id===x.id)+1);b.setAttribute('aria-label',x.title);b.title=x.title;b.dataset.action=p.picker?'addpick-focus':'map-select';b.dataset.id=x.id;liveMarkers.push(new liveLib.Marker({element:b}).setLngLat([Number(x.lng),Number(x.lat)]).addTo(liveMap));}
 const custom=p.picker&&activeCustomMapPin();if(custom){const el=document.createElement('span');el.className='tb-custom-pin';el.textContent='📍';el.title='自訂圖釘';el.setAttribute('aria-label','自訂圖釘');liveMarkers.push(new liveLib.Marker({element:el,anchor:'bottom'}).setLngLat([Number(custom.lng),Number(custom.lat)]).addTo(liveMap));}}

function refreshPickerPins(hits,fit=false){if(!liveMap||!liveMapMount?.picker)return;liveMapMount.rows=hits.filter(C.coords);liveMapMount.all=hits;renderLivePins();if(fit&&hits.length){if(liveMapReady)fitLiveMap(liveMap,liveMapMount);else liveMapMount.fitOnLoad=true;}}
function dailyActualMap(rows){if(planAdding&&addMode==='map'&&addScope===pickerScope())return '<section class="card"><h2>每日地圖</h2><p class="mini muted">請在新增景點視窗操作地圖。</p></section>';const positioned=rows.filter(C.coords).length,online=mapOnline();return `<section class="card daily-map"><div class="row wrap"><h2>每日地圖</h2><div class="actions map-art-actions">${btn(online?'關閉地圖':'載入實際地圖','map-tiles')}${btn('產生旅行圖','travel-print','','primary','aria-haspopup="dialog"')}</div></div>${!online?'<p class="mini muted">'+(navigator.onLine?'開啟線上地圖查看景點標記。':'目前無網路，地圖暫不可用。')+'</p>':actualMapCanvas(rows,true)}${positioned<rows.length?`<p class="mini muted">${rows.length-positioned} 站尚未定位，不會跨越未定位站點連線。</p>`:''}${positioned>1?'<div class="map-legend mini"><span><i class="map-road-key"></i> 已查詢道路</span><span><i class="map-order-key"></i> 行程順序（非道路）</span></div>':''}${mapSelected&&rows.some(e=>e.id===mapSelected)?`<div class="map-selected">${esc(rows.find(e=>e.id===mapSelected).title)} ${mapButtons(rows.find(e=>e.id===mapSelected))}</div>`:''}</section>`;}
function mapConsentScope(){return JSON.stringify([cloud.id||(typeof localBook==='string'?localBook:''),TBCloud.user()?.id||'',state.trip.title]);}
function mapOnline(){return navigator.onLine&&mapTileKey===mapConsentScope();}
function mapStudioPage(){const scope=mapConsentScope();if(mapContext!==scope){mapContext=scope;mapSearch='';mapSelected='';}const dates=C.days(state),date=dates[day],rows=state.events.filter(e=>e.date===date&&e.status!=='取消'),q=mapSearch.trim().toLowerCase(),search=[...state.events.map(x=>({x,type:'event'})),...(state.places||[]).map(x=>({x,type:'place'}))].filter(({x})=>q&&[x.title,x.korean,x.address].some(v=>String(v||'').toLowerCase().includes(q))).slice(0,30),online=mapOnline(),selected=rows.find(e=>e.id===mapSelected);const rec=C.recommendPlaces(state,date);
return page('地圖規劃','依日期查看站點、查找景點、比較路線',(cloudWritable()?btn('＋ 搜尋地點','map-discover','','primary'):go('每日行程','itinerary')))+`<div class="date-tabs">${dates.map((d,i)=>`<button data-action="map-day" data-id="${i}" class="${i===day?'active':''}">DAY ${i+1}<br>${esc(d.slice(5))}</button>`).join('')}</div><div class="stack"><section class="card"><div class="row"><h2>DAY ${day+1} 地圖</h2>${tag(rows.filter(C.coords).length+' / '+rows.length+' 站定位')}</div>${cloudWritable()?`<div class="actions">${btn(autoRoadBusy?'道路查詢中…':smartRoadEnabled()?'重新查詢待補道路':'啟用自動道路','road-day','','secondary',autoRoadBusy?'disabled':'')}${smartRoadEnabled()?btn('停用自動','road-disable','','secondary',autoRoadBusy?'disabled':''):''}</div>`:''}<p class="mini muted">預設自動道路會將相鄰座標送至公開 OSRM 服務；私人住址請停用。</p>${dailyActualMap(rows)}${dailyFlow(rows)}${selected?`<div class="notice"><b>${esc(selected.title)}</b><p>${esc(selected.address||selected.korean||'地址待補')}</p><div class="actions">${mapButtons(selected)}${cloudWritable()?btn('編輯','edit-event',selected.id):''}</div></div>`:''}<div class="stack">${rows.map((e,i)=>`<div class="row wrap"><div><b>${i+1}. ${esc(e.title)}</b><p class="mini muted">${esc(e.time||'待定')} · ${C.coords(e)?'已定位':'待定位'}</p></div><div class="actions">${btn('查看','map-select',e.id)}${cloudWritable()?btn(C.coords(e)?'編輯':'搜尋定位','plan-locate',e.id):''}</div></div>`).join('')}</div></section><section class="card"><h2>搜尋旅程內景點</h2><label class="field">景點名稱、當地名稱或地址<input id="map-query" type="search" value="${attr(mapSearch)}" placeholder="搜尋自己的行程／收藏"></label><div class="actions">${btn('搜尋','map-search','','primary')}${btn('Google Maps 搜尋','map-external','google')}${btn('NAVER 搜尋','map-external','naver')}</div><p class="mini muted">新增景點可使用 Photon 搜尋，自動帶入地點。外部地圖搜尋仍可輔助核對。</p>${search.map(({x,type})=>`<div class="row wrap"><div><b>${esc(x.title)}</b><p class="mini muted">${type==='event'?esc(x.date):'收藏'} · ${C.coords(x)?'已定位':'待定位'}</p></div><div class="actions">${type==='event'?btn('查看','map-goto',x.id):cloudWritable()?btn('排入本日','place-add-day',x.id):''}${cloudWritable()?btn('編輯',type==='event'?'edit-event':'edit-place',x.id):''}</div></div>`).join('')||'<p class="mini muted">'+(q?'沒有符合的旅程資料':'輸入名稱即可搜尋既有資料。')+'</p>'}</section><section class="card"><h2>本日候選景點建議</h2><p class="mini muted">依全團收藏票數排序。未安排到任何日期的收藏才列出。</p>${rec.map(({p,distance})=>`<div class="row wrap"><div><b>${esc(p.title)}</b><p class="mini muted">${p.votes.length} 票</p></div>${cloudWritable()?btn('排入本日','place-add-day',p.id):''}</div>`).join('')||empty('沒有尚未安排的收藏景點')}${go('管理收藏','places')}</section></div>`;}
async function mapStudioAction(a,id){if(blocked||cloud.locked||cloud.busy)return;if(a==='map-zoom'){if(liveMap)liveMap.setZoom(liveMap.getZoom()+Number(id));return}if(a==='map-fit'){if(liveMap&&liveMapMount)fitLiveMap(liveMap,liveMapMount);return}if(a==='map-pan'){const v={left:[-110,0],right:[110,0],up:[0,-80],down:[0,80]}[id];if(v&&liveMap)liveMap.panBy(v);return}if(a==='map-discover'){if(cloudWritable()){setTab('itinerary');openAddPicker('region')}return}if(a==='map-day'){day=Math.max(0,Math.min(C.days(state).length-1,Number(id)||0));mapSelected='';render();return;}if(a==='map-tiles'){if(mapTileKey===mapConsentScope())mapTileKey='';else if(confirm('載入 OpenFreeMap 線上底圖？地圖服務可推知查看區域，不會送出姓名或帳務。請避免顯示私人位置。'))mapTileKey=mapConsentScope();render();return;}if(a==='map-select'){mapSelected=id;render();return;}if(a==='map-goto'){const e=state.events.find(x=>x.id===id);if(e){day=C.days(state).indexOf(e.date);mapSelected=id;render();}return;}if(a==='map-search'){mapSearch=($('#map-query')?.value||'').slice(0,200);render();return;}if(a==='map-external'){const q=($('#map-query')?.value||'').trim();if(!q){notify('請先輸入公開景點名稱');return;}const dest=q+' '+(state.trip.country||'');if(confirm('將搜尋文字送至 '+(id==='google'?'Google Maps':'NAVER Map')+'？'))window.open(id==='google'?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(dest):'https://map.naver.com/p/search/'+encodeURIComponent(dest),'_blank','noopener,noreferrer');}}

// Location-specific shopping catalog; no duplicate shopping records or public sharing.
let dmTarget='',dmScope='',dmAudienceFilter='全部',dmOwnerFilter='';
function dmSelect(value){dmTarget=value;dmScope=mediaScope()+'|'+state.trip.title;dmAudienceFilter='全部';dmOwnerFilter='';shopFilter='全部';}
function currentDM(){if(dmScope!==mediaScope()+'|'+state.trip.title){dmTarget='';dmScope=mediaScope()+'|'+state.trip.title;dmAudienceFilter='全部';dmOwnerFilter='';return null;}const [type,id]=dmTarget.split('|');return C.locationDM(state,type,id);}
function locationDMButton(type,x){const count=C.locationDM(state,type,x.id)?.items.length||0;return `<div class="dm-entry">${btn('🛍 購物 DM · '+count+' 項','dm-open',type+'|'+x.id,'secondary')}${C.receiptLink(x.dmUrl||'')?`<a class="linkbtn" href="${attr(C.receiptLink(x.dmUrl))}" target="_blank" rel="noopener noreferrer">店家官方／自填 DM</a>`:''}</div>`;}
function dmResearchQuery(dm){return [dm.location.korean||dm.location.title,state.trip.country].filter(Boolean).join(' ').slice(0,200);}
function dmResearchPanel(dm){if(!dm)return '';const q=dmResearchQuery(dm);return `<section class="dm-research card"><h2>免費商品搜尋</h2><p class="mini muted">開啟外部搜尋查找商品、價格及官方型錄，再將確認的商品加入本地點 DM。不會呼叫付費 API 或自動記帳。</p><div class="form-grid"><label class="field">公開店家／景點名稱<input id="dm-research-query" maxlength="200" value="${attr(q)}"></label><label class="field">搜尋對象<select id="dm-research-audience">${opt(C.DM_AUDIENCES,dmAudienceFilter==='全部'?'全家':dmAudienceFilter)}</select></label></div><div class="actions">${btn('搜尋商品與價格','dm-web','','primary')}${btn('搜尋官方 DM','dm-web','official')}${btn('搜尋商品圖片','dm-web','images')}</div></section>`;}
function dmWebURL(query,audience,kind){const a={'長輩':' 長輩 送禮','成人':' 成人 伴手禮','兒童':' 兒童 伴手禮'}[audience]||'';const q=query+(kind==='official'?' 官方 商品 目錄 DM':kind==='images'?' 商品 包裝 圖片':' 伴手禮 商品 價格')+(kind==='official'?'':a);return 'https://www.google.com/search?'+(kind==='images'?'tbm=isch&':'')+'q='+encodeURIComponent(q);}
function dmWebAction(id){if(!currentDM()||blocked||cloud.locked)return;const query=($('#dm-research-query')?.value||'').trim().slice(0,200),audience=$('#dm-research-audience')?.value||'全家';if(!query){notify('請輸入公開店家名稱');return;}if(confirm('將公開店家名稱送到 Google 搜尋？請勿輸入私人地址。'))window.open(dmWebURL(query,audience,id),'_blank','noopener,noreferrer');}
function dmControls(dm){return `<div class="card dm-controls"><label class="field">購物地點<select id="dm-location">${opt([['','全部地點'],...state.events.map(x=>['event|'+x.id,x.date.slice(5)+' '+x.title]),...(state.places||[]).map(x=>['place|'+x.id,'收藏 · '+x.title])],dm?dmTarget:'')}</select></label>${dm?`<p class="mini muted">從此地點新增商品會自動關聯；這是同行者共用清單，不是店家即時庫存。</p>${C.receiptLink(dm.location.dmUrl||'')?`<a class="linkbtn" href="${attr(C.receiptLink(dm.location.dmUrl))}" target="_blank" rel="noopener noreferrer">開啟店家 DM</a>`:''}`:''}<div class="form-grid"><label class="field">適合對象<select id="dm-audience">${opt(['全部',...C.DM_AUDIENCES],dmAudienceFilter)}</select></label><label class="field">購買人<select id="dm-owner">${opt([['','所有人'],...state.members.map(m=>[m.id,travelerLabel(m)])],dmOwnerFilter)}</select></label></div></div>`;}
// No Google API: only external search links and user-supplied private images.
try{localStorage.removeItem('travelbook.google.photos.key');localStorage.removeItem('travelbook.google.photos.enabled');}catch{}
function locRecord(type,id){return (type==='event'?state.events:type==='place'?state.places||[]:[]).find(x=>x.id===id);}
function locationPhotoCard(type,x){const id=type+'|'+x.id,preview=locationPreview(type,x),scene=typeof sampleScene==='function'&&!preview?sampleScene(type,x):0;const query=[x.korean||x.title,/台中|台灣|臺中|臺灣|Taichung|Taiwan/i.test(x.title)?'台灣':state.trip.country].filter(Boolean).join(' '),google='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query),images='https://www.google.com/search?tbm=isch&q='+encodeURIComponent(query);return `<div class="loc-photo" data-loc-photo="${attr(id)}"><div class="loc-photo-frame">${preview||`<a class="loc-photo-placeholder${scene?' sample-location':''}" href="${attr(images)}" target="_blank" rel="noopener noreferrer" aria-label="搜尋景點照片，另開視窗">${scene?`${journalScene(scene)}<small>示意圖 ↗</small>`:'▧<br>搜尋景點照片 ↗'}</a>`}</div><div class="loc-photo-actions">${cloudWritable()?btn('選擇照片','locphoto-choose',id,'secondary'):''}</div></div>`;}
async function locationAction(a,id,b){if(blocked||cloud.locked||cloud.busy)return;if(a==='dm-web'){dmWebAction(id);return;}if(a==='dm-open'){dmSelect(id);if(currentDM())setTab('shopping');return}if(a==='dm-add'){if(!cloudWritable())return;const dm=currentDM();if(!dm)return;const [type,target]=dmTarget.split('|');editor('shop','',type==='event'?{event:target,place:(state.places||[]).some(p=>p.id===dm.location.sourcePlace)?dm.location.sourcePlace:''}:{event:'',place:target});return}const [type,target]=String(id).split('|'),x=locRecord(type,target);if(!x||!cloudWritable())return;if(a==='locphoto-choose'){const card=b.closest('.loc-photo'),photos=locationPhotos(type,target);const host=card.closest('.unified-preview')||card;let chooser=host.querySelector('.loc-photo-chooser');if(chooser){chooser.remove();return}chooser=document.createElement('div');chooser.className='loc-photo-chooser';chooser.innerHTML=`<p class="mini">上傳有權使用的照片，或選擇已上傳照片作為主要圖片。</p>${photos.filter(m=>!m.legacy).map(m=>btn((m.label||'私人照片')+(m.inherited?'（收藏）':''),'locphoto-primary',id+'|'+m.id)).join('')}${btn('上傳私人照片','media-add',id+'|photo')}`;host.append(chooser);return}if(a==='locphoto-primary'){const mId=String(id).split('|')[2];if(!locationPhotos(type,target).some(m=>m.id===mId&&!m.legacy))return;displayedPhotos.delete(type+'|'+target);await mutate(n=>{(type==='event'?n.events:n.places).find(y=>y.id===target).primaryMedia=mId});}}

// Drag only the map background, never a pin. One render/request after release.


// Auto-routing defaults on; explicit device-local opt-out persists. Active day only, serialized, no blind retries.
let smartRoadTimer=null;const smartRoadFailures=new Map(),smartRoadCounts=new Map();
function smartRoadKey(){return JSON.stringify([cloud.id||(typeof localBook==='string'&&localBook!=='first'?'local:'+localBook:'local'),TBCloud.user()?.id||'',state.trip.title,state.trip.start,state.trip.end]);}
function smartRoadEnabled(){try{return localStorage.getItem('travelbook.auto-road.v1:'+smartRoadKey())!=='no';}catch{return false;}}
function smartRoadSet(on){try{localStorage.setItem('travelbook.auto-road.v1:'+smartRoadKey(),on?'yes':'no');}catch{} }
function scheduleSmartRoad(){clearTimeout(smartRoadTimer);if(!['itinerary','mapstudio'].includes(tab)||!smartRoadEnabled()||autoRoadBusy||routeBusy||blocked||!cloudWritable()||!navigator.onLine||editing||planAdding||document.hidden||document.querySelector?.('dialog[open]'))return;const key=smartRoadKey();if(Date.now()-(smartRoadFailures.get(key)||0)<300000||(smartRoadCounts.get(key+'|'+C.days(state)[day])||0)>=24)return;if(!C.pendingRoadLegs(state.events.filter(e=>e.date===C.days(state)[day])).length)return;smartRoadTimer=setTimeout(()=>{if(!document.hidden&&!editing&&!planAdding&&!document.querySelector?.('dialog[open]')&&['itinerary','mapstudio'].includes(tab)&&smartRoadEnabled())calculateDayRoad(true);},1600);}
