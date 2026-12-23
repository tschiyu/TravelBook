'use strict';
const C=TB,$=s=>document.querySelector(s),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money=(x,code='TWD')=>C.formatMoney(x,code),fmt=x=>Number(x).toLocaleString('zh-TW'),attr=esc;
const rememberedSelection=savedSelection();
let restoring=false,resumeMessage='',savingNow=false;
let resumeTarget=!inviteToken&&rememberedSelection?.kind==='cloud'?rememberedSelection:null;
let localBook=rememberedSelection?.kind==='local'?rememberedSelection.id:C.localRecent(localStorage);
let initial=C.load(localStorage,localBook),state=initial.data,blocked=!!initial.error,tab='home',day=0,filter='全部',shopFilter='全部',expenseSearch='',expenseDay='',editing=null,toastTimer,waitingWorker;
// Device-local theme; not part of shared trip data.
const THEME_KEY='travelbook.appearance.v1';
function themePreference(){try{const v=localStorage.getItem(THEME_KEY);return ['light','dark','system'].includes(v)?v:'system'}catch{return 'system'}}
function applyTheme(mode=themePreference()){const dark=mode==='dark'||(mode==='system'&&!!window.matchMedia?.('(prefers-color-scheme: dark)').matches);document.documentElement?.setAttribute?.('data-theme',dark?'dark':'light');document.querySelector('meta[name="theme-color"]')?.setAttribute?.('content',dark?'#101e34':'#f3f8ff');const field=document.querySelector('#appearance-mode');if(field)field.value=mode;}
function setTheme(mode){if(!['light','dark','system'].includes(mode))return;try{localStorage.setItem(THEME_KEY,mode)}catch{}applyTheme(mode)}
applyTheme();window.matchMedia?.('(prefers-color-scheme: dark)')?.addEventListener?.('change',()=>{if(themePreference()==='system')applyTheme()});
window.addEventListener?.('storage',e=>{if(e.key===THEME_KEY)applyTheme()});
let travelFocusDate='',travelDone=new Set(),travelFocusScope='';
let prepOwner='',prepScope='',prepGroup='',budgetScope='',budgetOwner='';
let detailSelection=null;
let libraryFilter='all';
let autoRoadBusy=false;
let addGeneration=0;
let fabOpen=false,addMode='favorites',addHits=[],addScope='',addArea='',addKeyword='',addLang='zh',addCenter=null,addBusy=false;
let planView=window.matchMedia?.("(min-width:1100px)").matches?"auto":"list",planAdding=false,planQuery="";
const svgIcon=(key)=>{const paths={home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',itinerary:'M4 5h16v16H4z M4 9h16 M8 3v4 M16 3v4 M8 13h8 M8 17h6',expenses:'M3 6h17v14H3z M3 9h17 M15 13h5v4h-5z',shopping:'M3 8h18v4H3z M5 12h14v9H5z M12 8v13 M12 8C4 8 4 1 9 4l3 4 M12 8c8 0 8-7 3-4z',travel:'M3 11l18-7-7 16-3-6-8-3z',tasks:'M5 4h14v17H5z M8 9l2 2 4-4 M8 16h8',settings:'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.2 2.2 M16.2 16.2l2.2 2.2 M5.6 18.4l2.2-2.2 M16.2 7.8l2.2-2.2 M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',cloud:'M5 18h14a4 4 0 0 0 0-8 7 7 0 0 0-13-2 5 5 0 0 0-1 10z',places:'M12 21s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12z M12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',tools:'M3 7h18v14H3z M8 7V3h8v4 M3 12h18',assistant:'M5 7h14v14H5z M9 7V3h6v4 M8 11v7 M16 11v7 M3 11v6 M21 11v6',mapstudio:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16',more:'M4 6h16 M4 12h16 M4 18h16'};return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]||paths.more}"/></svg>`};const tabs=[['home','⌂','首頁'],['itinerary','▤','行程'],['expenses','＄','記帳'],['shopping','◇','伴手禮'],['travel','✈','交通住宿'],['tasks','✓','準備清單'],['settings','⚙','設定'],['cloud','☁','共同編輯'],['places','☆','景點收藏'],['tools','▣','旅遊工具'],['assistant','▤','旅遊助手'],['mapstudio','⌖','地圖規劃'],['library','▤','我的旅程'],['ontrip','⌖','旅途中'],['album','▧','旅程相簿']];const mobile=[...tabs.slice(0,4),['more','☰','更多']];
const memberName=id=>{const m=state.members.find(m=>m.id===id);return m?travelerLabel(m):'待確認'},eventName=id=>state.events.find(e=>e.id===id)?.title||'未關聯';
const btn=(text,action,id='',cls='secondary',extra='')=>`<button class="${cls}" data-action="${action}" data-id="${attr(id)}" ${extra}>${esc(text)}</button>`;const go=(text,t)=>`<button class="secondary" data-tab="${t}">${esc(text)}</button>`;const tag=(s,cls='')=>`<span class="tag ${cls}">${esc(s)}</span>`;const empty=s=>`<div class="empty">${esc(s)}</div>`;const page=(title,desc,button='')=>`<div class="page-head"><div><h1><span class="page-mark" aria-hidden="true">${sketch(tab)}</span>${esc(title)}</h1>${desc?`<p>${esc(desc)}</p>`:''}</div>${button}</div>`;const stat=(label,value,sub='')=>`<div class="card stat"><small>${esc(label)}</small><strong>${esc(value)}</strong>${sub?`<span class="mini muted">${esc(sub)}</span>`:''}</div>`;
// Book selection belongs to this device. A cloud link is scoped to its project and user.
// The cloud document itself never enters the local book collection.
function selectionKey(uid=TBCloud.user()?.id){
 return uid?'travelbook.resume.v3.'+encodeURIComponent(TBCloud.project||'')+'.'+encodeURIComponent(uid):'';
}
function savedSelection(){
 const key=selectionKey();
 if(!key||TBCloud.recoveryState?.())return null;
 try{
  const obj=JSON.parse(localStorage.getItem(key)||'null');
  if(obj?.kind==='cloud'&&typeof obj.id==='string'&&obj.id)return obj;
  if(obj?.kind==='local'&&C.localIds(localStorage).includes(obj.id))return obj;
 }catch{}
 // V2.1 only stored an active cloud ID in this tab. The server must still authorize get.
 try{const id=sessionStorage.getItem('tb.activeTrip');if(id)return {kind:'cloud',id}}catch{}
 return null;
}
function forgetSelection(){
 const key=selectionKey();
 try{if(key)localStorage.removeItem(key)}catch{}
 try{sessionStorage.removeItem('tb.activeTrip')}catch{}
}
function rememberTrip(kind,id){
 if(!id)return;
 const key=selectionKey();
 try{
  if(kind==='local')localStorage.setItem(C.LAST_LOCAL,id);
  if(key)localStorage.setItem(key,JSON.stringify({kind,id}));
  try{sessionStorage.removeItem('tb.activeTrip')}catch{}
  return true;
 }catch{return false}
}
function hasOpenBook(){
 return !cloud.locked&&!blocked&&!resumeTarget&&(cloudActive()||initial.raw!=null);
}
function resetBookView(){
 day=0;prepGroup=budgetScope=budgetOwner=prepOwner=prepScope=travelFocusDate=travelFocusScope=expenseSearch=expenseDay=planQuery='';
 travelDone.clear();detailSelection=null;filter=shopFilter='全部';fabOpen=planAdding=false;
 addHits=[];addCenter=null;addGeneration++;toolWeather=null;weatherPreview=null;
 toolClear();mediaReset();closeSwitcher();
}
function chooseLocal(id){
 if(cloud.busy||editing||mediaWorking)return;
 if(cloud.draft&&!confirm('有未儲存的雲端草稿，離開前請先下載備份。仍要切換？'))return;
 if(!C.localIds(localStorage).includes(id)){notify('找不到這趟本機旅程，請更新清單。');return;}
 localBook=id;
 cloudSetLocal();
 setTab(blocked?'settings':'home');
}
function createLocal(n,selfId='',demo=false){
 if(cloud.busy||cloud.locked||cloud.draft)return false;
 try{
  // The origin belongs to the local storage key, never to shared data or exported JSON.
  const id=demo?'demo-'+C.uid():C.legacyDemo(n)?'book-'+C.uid():localStorage.getItem(C.KEY)===null?'first':C.uid();
  if(localStorage.getItem(C.localBookKey(id))!==null)throw Error('旅程識別碼重複，請再試一次。');
  const data=C.normalizePrep(n);data.updated=new Date().toISOString();
  C.save(localStorage,data,id);
  localBook=id;
  cloudSetLocal();
  if(!storeLocalTraveler(selfId))notify('旅程已建立，請在設定選擇「我是誰」。');
  return true;
 }catch(e){notify('無法新增本機旅程，原有旅程已保留。'+e.message);return false}
}
function demoBooks(books=C.localCatalogue(localStorage)){
 return books.filter(t=>t.demo);
}
function demoActions(settingsPage=false,items=demoBooks()){
 const current=items.find(t=>t.id===localBook&&!cloudActive()&&!resumeTarget);
 const button=settingsPage&&current?btn('移除本機 Demo','remove-local-demo',current.id,'danger'):
  btn(items.length?'開啟本機 Demo':'建立本機 Demo','add-demo');
 return button+(items.length>1||settingsPage&&items.length&&!current?go('管理 Demo（'+items.length+'）','library'):'');
}
function openOrCreateDemo(){
 const open=async()=>{
  if(editing||mediaSession||mediaWorking||cloud.busy||cloud.locked||cloud.draft||restoring||savingNow){
   notify('請先完成編輯或儲存，再開啟 Demo。');return;
  }
  const items=demoBooks();
  if(items.length){
   const item=items.find(t=>t.id===localBook&&!cloudActive())||items[0];
   chooseLocal(item.id);
  }else if(createLocal(C.demoSeed(),'',true)){
   setTab('home');notify('已建立本機 Demo');
  }
 };
 // Serialize simultaneous clicks across tabs where Web Locks are available.
 if(navigator.locks?.request)return navigator.locks.request('travelbook.create-demo',open).catch(()=>notify('暫時無法開啟 Demo，請稍後再試。'));
 return open();
}
function demoWhen(item){
 const d=new Date(item.updated);
 return Number.isFinite(d.getTime())?'最後修改 '+d.toLocaleString('zh-TW',{hour12:false}):'';
}
function duplicateDemos(items){
 // Never combine a V3.0 per-member seed with a V3.1 shared seed.
 const batches=['original','legacy'].map(kind=>items.filter(t=>t.demo===kind)).filter(rows=>rows.length>=2);
 const originals=batches.find(rows=>rows.some(t=>t.id===localBook&&!cloudActive()&&!resumeTarget))||batches[0]||[];
 const keep=originals.find(t=>t.id===localBook&&!cloudActive()&&!resumeTarget)||originals[0];
 return {keep,remove:originals.filter(t=>t!==keep)};
}
function clearDemoReferences(id){
 // Only references to this local ID. Never remove a session, cloud pointer or unrelated preference.
 try{
  if(localStorage.getItem(C.LAST_LOCAL)===id)localStorage.removeItem(C.LAST_LOCAL);
  localStorage.removeItem(localSelfKey(id));
  for(let i=localStorage.length-1;i>=0;i--){
   const k=localStorage.key(i);
   try{
    if(k?.startsWith('travelbook.resume.v3.')){
     const ref=JSON.parse(localStorage.getItem(k));
     if(ref?.kind==='local'&&ref.id===id)localStorage.removeItem(k);
    }else if(k?.startsWith('travelbook.auto-road.v1:')){
     const ref=JSON.parse(k.slice('travelbook.auto-road.v1:'.length));
     if(Array.isArray(ref)&&ref[0]===(id==='first'?'local':'local:'+id))localStorage.removeItem(k);
    }
   }catch{}
  }
 }catch{}
}
function afterLocalRemoval(){
 const books=C.localCatalogue(localStorage);
 const next=books.find(t=>!t.demo&&!t.error)||books.find(t=>!t.error);
 localBook=next?.id||C.localRecent(localStorage);
 if(cloudActive()||resumeTarget||cloud.locked){initial=C.load(localStorage,localBook);render();return}
 cloudSetLocal();
 setTab(blocked?'settings':!next?'home':tab==='library'?'library':'home');
}
function removeLocalDemo(id,bulk=false){
 if(cloud.busy||cloud.locked||editing||mediaSession||mediaWorking||restoring||savingNow){
  notify('請先完成編輯或儲存，再移除 Demo。');return;
 }
 const items=demoBooks();
 const {keep,remove}=duplicateDemos(items);
 const targets=bulk?remove:items.filter(t=>t.id===id);
 const stale=()=>{render();notify('旅程資料已變動，請重新確認清單。')};
 if(!targets.length){stale();return}
 const selected=targets[0];
 const before=new Map();
 const removed=[];
 try{
  for(const t of bulk?[keep,...targets]:targets){
   const raw=localStorage.getItem(C.localBookKey(t.id));
   if(!raw||C.localDemoKind(t.id,JSON.parse(raw))!==t.demo||
    (t.id===localBook&&!cloudActive()&&!resumeTarget&&initial.raw!==raw)){stale();return}
   before.set(t.id,raw);
  }
  const prompt=bulk?
   `確定移除 ${targets.length} 份重複的本機 Demo？\n保留${keep.id===localBook&&!cloudActive()?'目前開啟':'最近儲存'}的原始 Demo，以及所有已修改的旅程。\n移除後無法復原。`:
   [`確定移除本機 Demo「${selected.title}」？`,demoWhen(selected),
    selected.demo==='changed'?'這份 Demo 已修改，若要保留內容，請先取消並匯出 JSON。':'',
    '本機行程、記帳及照片會一併移除，無法復原。雲端旅程不受影響。'].filter(Boolean).join('\n');
  if(!confirm(prompt))return;
  // Re-read after the modal. If another tab changed the list, leave the books alone.
  const unchanged=t=>localStorage.getItem(C.localBookKey(t.id))===before.get(t.id);
  if(!targets.every(unchanged)||(bulk&&!unchanged(keep))){stale();return}
  for(const t of targets){
   if(!unchanged(t)||(bulk&&!unchanged(keep)))break;
   localStorage.removeItem(C.localBookKey(t.id));
   removed.push(t.id);
   clearDemoReferences(t.id);
  }
 }catch{
  if(!removed.length){notify('無法移除本機 Demo，請確認瀏覽器的儲存權限。');return}
 }
 if(removed.includes(localBook))afterLocalRemoval();else render();
 notify(removed.length!==targets.length?`已移除 ${removed.length} 份，其餘請重新確認。`:
  bulk?`已清理 ${removed.length} 份重複 Demo`:'已移除本機 Demo');
}
function showCloudTitle(){
 return cloudActive()&&!cloud.locked?state.trip.title:'';
}
function currentTripRows(compact=false){
 const local=C.localCatalogue(localStorage);
 let remote=TBCloud.user()?cloud.list.slice():[];
 if(showCloudTitle()&&!remote.some(t=>t.id===cloud.id)){
  remote.unshift({...state.trip,id:cloud.id,role:cloud.role});
 }
 const group=(label,items,online)=>{
  if(!items.length)return '';
  const demos=online?[]:demoBooks(items);
  const count=compact?0:duplicateDemos(demos).remove.length;
  const clean=count?`<div class="demo-clean"><span>只清理內容相同的原始 Demo，保留一份。</span>${btn('清理重複 Demo（'+count+'）','clean-local-demos','','secondary')}</div>`:'';
  const rows=items.map(t=>{
   const active=!resumeTarget&&!cloud.locked&&(online?cloud.id===t.id:!cloudActive()&&localBook===t.id);
   const title=active&&!blocked?state.trip.title:t.title;
   const dates=active&&!blocked?state.trip:t;
   const demo=!online&&t.demo;
   const hint=demo?'Demo'+(demos.length>1?' '+(demos.indexOf(t)+1):'')+' · '+(demo==='changed'?'已修改':demo==='legacy'?'原始範例 V3.0':'原始範例'):'';
   const sub=[hint,demo&&!compact?demoWhen(t):dates.start&&dates.end?dates.start+' – '+dates.end:'',online?roleName(active?cloud.role:t.role):'',dates.archived?'已封存':''].filter(Boolean).join(' · ');
   return `<div class="pick-row ${demo&&!compact?'demo-row ':''}${active?'is-open':''}"><button class="pick-target" data-action="${active&&!blocked?'open-current':online?'cloud-open':'open-local'}" data-id="${attr(t.id)}" ${active?'aria-current="true"':''}>
    <span class="pick-icon">${svgIcon(online?'cloud':'itinerary')}</span><span class="pick-copy"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="pick-tick" aria-hidden="true">${active?'✓':'›'}</span>
   </button>${!compact&&online?btn('備份','cloud-backup-trip',t.id):''}${!compact&&demo?btn('移除 Demo','remove-local-demo',t.id,'danger','aria-label="移除 '+attr(hint+' '+title)+'"'):''}</div>`;
  }).join('');
  return `<section class="pick-group"><h3>${label} <span>${items.length}</span></h3>${clean}${rows}</section>`;
 };
 if(!compact&&libraryFilter!=='all')remote=remote.filter(t=>!!t.archived===(libraryFilter==='archived'));
 const localGroup=group('本機旅程',local,false);
 const cloudGroup=group('雲端旅程',remote,true);
 return (cloudActive()||resumeTarget?cloudGroup+localGroup:localGroup+cloudGroup);
}
function closeSwitcher(focus=false){
 const p=$('#trip-menu');
 if(!p)return;
 p.hidden=true;
 $('#trip-switch')?.setAttribute?.('aria-expanded','false');
 if(focus)$('#trip-switch')?.focus?.();
}
function fillSwitcher(){
 const rows=currentTripRows(true);
 $('#trip-menu').innerHTML=`<div class="pick-heading"><strong>切換旅程</strong>${TBCloud.user()?btn('更新','shelf-refresh'):go('登入','cloud')}</div><div class="pick-scroll">${rows||'<p class="mini muted">還沒有旅程，建立第一趟旅行吧。</p>'}</div>
 <div class="pick-footer">${btn('＋ 建立新旅程','new-trip') }${btn('以範本建立','pick-template')}${go('我的旅程','library')}</div>`;
}
function toggleSwitcher(keyboard=false){
 if(TBCloud.recoveryState?.()||restoring)return;
 const panel=$('#trip-menu');
 if(panel.hidden===false&&!keyboard){closeSwitcher();return;}
 $('#quick-panel')?.remove?.();
 fillSwitcher();panel.hidden=false;
 $('#trip-switch').setAttribute?.('aria-expanded','true');
 if(keyboard)panel.querySelector?.('.pick-target, .pick-footer button')?.focus?.();
}
document.addEventListener('keydown',e=>{
 const p=$('#trip-menu');
 if(e.key==='ArrowDown'&&e.target.id==='trip-switch'){e.preventDefault();toggleSwitcher(true);return;}
 if(p?.hidden!==false)return;
 if(e.key==='Escape'){e.preventDefault();closeSwitcher(true);return;}
 if(['ArrowDown','ArrowUp'].includes(e.key)&&p.contains?.(e.target)){
  const buttons=[...p.querySelectorAll('button:not(:disabled)')],i=buttons.indexOf(e.target);
  e.preventDefault();buttons[(i+(e.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length]?.focus();
 }
});
document.addEventListener('click',e=>{
 if(!e.target.closest?.('#trip-picker'))closeSwitcher();
});
document.addEventListener('focusin',e=>{
 if(!e.target.closest?.('#trip-picker'))closeSwitcher();
});
function saveAvailability(){
 if(!hasOpenBook())return '請先開啟旅程';
 if(cloud.busy||savingNow||mediaWorking||editing)return '處理中，請稍候';
 if(cloudActive()){
  if(cloud.role==='viewer')return '瀏覽者僅可查看';
  if(!navigator.onLine)return '雲端旅程需連線才能儲存';
  if(cloud.draft||cloud.stale)return '請先在共同編輯確認草稿並重新同步';
  if(!cloudWritable())return '目前無法儲存';
 }
 return '';
}
function updateSaveControl(){
 const button=$('#trip-save');if(!button)return;
 const reason=saveAvailability();
 button.disabled=!!reason;
 button.title=reason||(cloudActive()?'儲存至雲端':'儲存至本機');
 button.setAttribute?.('aria-label',button.title);
 button.setAttribute?.('aria-busy',String(savingNow));
}
async function saveCurrent(){
 const reason=saveAvailability();if(reason){notify(reason);return false;}
 savingNow=true;updateSaveControl();
 const id=cloud.id,local=localBook;
 try{
  const ok=await commit(C.clone(state));
  if(!ok||cloud.id!==id||localBook!==local)return false;
  const remembered=rememberTrip(id?'cloud':'local',id||localBook);
  const stamp=new Date().toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit',hour12:false});
  notify((id?'已儲存至雲端 · Rev '+cloud.revision:'已儲存至本機')+' · '+stamp+(remembered?'':' · 此裝置無法記住旅程'));
  return true;
 }catch(e){notify('儲存失敗，請檢查同步狀態。');return false}
 finally{savingNow=false;updateSaveControl();}
}


function notify(msg){const t=$('#toast');t.textContent=msg;t.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.display='none',3200)}
async function commit(next,{recover=false,selfId}={}){C.normalizePrep(next);if(next.trip.lat!==state.trip.lat||next.trip.lng!==state.trip.lng||next.trip.weatherName!==state.trip.weatherName||next.trip.country!==state.trip.country){toolWeather=null;weatherPreview=null;}if(cloudActive())return cloudSave(next);if(cloud.busy)return false;if(blocked&&!recover){notify('原始資料讀取失敗，請先備份或匯入');return false;}try{next.updated=new Date().toISOString();if(localStorage.getItem(C.localBookKey(localBook))!==initial.raw){notify('其他分頁已修改本機旅程，請保留草稿並關閉表單後重新載入。');return false}C.save(localStorage,next,localBook);rememberTrip('local',localBook);
 const selected=selfId??(recover?'':localTraveler());
 if(selfId!==undefined||recover||selected&&!next.members.some(m=>m.id===selected&&!m.inactive)){
  if(!storeLocalTraveler(next.members.some(m=>m.id===selected&&!m.inactive)?selected:''))notify('旅程已儲存，請在設定重新指定本人。');
 }
 initial={data:next,error:'',raw:JSON.stringify(next)};state=next;blocked=false;render();return true}catch(e){notify('儲存失敗：'+e.message);return false}}
function mutate(fn){try{const n=C.clone(state);fn(n);return commit(n)}catch(e){notify(e.message);return false}}
function nav(){const moreTabs=['album','travel','tasks','settings','cloud','places','tools','assistant','mapstudio','library','ontrip','detail'];const item=([k,i,t])=>`<button data-tab="${k}" class="${tab===k||(k==='more'&&moreTabs.includes(tab))?'active':''}" ${tab===k?'aria-current="page"':''}><span class="navicon" aria-hidden="true">${sketch(k)}</span><span>${t}</span></button>`;$('#side-nav').innerHTML=[['旅程',['home','library','ontrip','itinerary','mapstudio','places','album']],['旅途工具',['expenses','shopping','travel','tasks','assistant','tools']],['管理',['cloud','settings']]].map(([title,keys])=>`<div class="side-group-label">${title}</div>${keys.map(k=>item(tabs.find(t=>t[0]===k))).join('')}`).join('');$('#bottom-nav').innerHTML=mobile.map(item).join('')}
function setTab(t){closeSwitcher();if(restoring)return;planAdding=false;fabOpen=false;addHits=[];addCenter=null;planQuery="";if(TBCloud.recoveryState?.())t='cloud';if(![...tabs.map(x=>x[0]),'more','detail','templates'].includes(t))return;tab=t;render();window.scrollTo(0,0);$('#main').focus({preventScroll:true})}
function localDate(){const parts=new Intl.DateTimeFormat('en-US',{year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=k=>parts.find(p=>p.type===k).value;return `${v('year')}-${v('month')}-${v('day')}`}
function countdown(){const n=Math.round((Date.parse(state.trip.start+'T00:00:00Z')-Date.parse(localDate()+'T00:00:00Z'))/86400000);return n>0?`距出發 ${n} 天`:localDate()<=state.trip.end?'旅途中':'旅程已結束'}
function flightCard(f){return `<div class="card"><div class="card-head">${tag(f.date||'日期待定')}<b>${esc(f.name)}</b></div><div class="flight-route"><div><strong>${esc(f.depart||'—')}</strong><b>${esc(f.from)}</b></div><span class="flight-line">✈</span><div><strong>${esc(f.arrive||'—')}</strong><b>${esc(f.to)}</b></div></div><p class="mini">${esc(f.note)} · 當地時間</p></div>`}
// Journal presentation. None of the artwork is written to a trip or its backups.
function sketch(key) {
 const drawings={
  home:'<path fill="#ffe2a0" d="M9 22l15-12 15 12v18L10 41z"/><path fill="#ff9477" d="M5 21L23 5q2-1 4 1l16 14-4 5L24 13 9 26z"/><path fill="#80c0ff" d="M19 40V28q6-6 11 0v12"/>',
  itinerary:'<path fill="#fffdf6" d="M8 10L39 8q3 0 3 4l-1 27q0 3-3 3L8 43q-3 0-3-4l1-26q0-3 2-3z"/><path fill="#79baff" d="M6 20V12q0-3 5-3l28-1q4 0 3 4v7z"/><path d="M15 5v8M33 4v9"/><path fill="#ffd159" d="M24 22l3 5 6 1-5 4 1 6-6-3-5 3 1-6-4-4 6-1z"/>',
  travel:'<g transform="rotate(-13 24 25)"><path fill="#fffdf6" d="M5 26l13-5L13 6l6-2 11 14 9-2q5 0 5 4 0 3-4 4l-10 3-6 16-5 1 1-15-10 2-4 5-3-1z"/><path fill="#71baff" d="M19 5l11 13-7 2zM20 29l10-2-6 15-5 1z"/><path d="M35 20l1 2"/></g><path stroke="#3779d3" d="M5 43l8-3M35 35l6-3"/>',
  tasks:'<g transform="rotate(6 24 25)"><path fill="#ffcf61" d="M9 8h30q2 1 2 4l-1 29q-1 3-5 2H9q-3 0-3-4l1-28q0-3 2-3z"/><path fill="#fffdf9" d="M11 12l25 1v25l-25-1z"/><path fill="#76bfff" d="M17 6l4-1a3 3 0 0 1 6 0l4 1 1 8H16z"/><path d="M16 21l2 2 4-5M25 21h6M16 30l2 2 4-5M25 30h6"/></g>',
  shopping:'<path fill="#ffbeac" d="M7 22h34l-1 18q0 2-3 2L9 41z"/><path fill="#fff3da" d="M5 16l38-1-1 9H5z"/><path fill="#ff9275" d="M20 16h8v26h-8zM23 15Q2 14 12 6q6-4 11 9zm1 0Q29 1 36 6q7 7-12 9z"/>',
  expenses:'<path fill="#ffc553" d="M6 15l30-9q5-1 5 5v24L7 38z"/><path fill="#93d3ff" d="M5 17q1-3 5-3l27-1q5 0 5 5v19q0 4-5 4H9q-5 0-5-5z"/><path fill="#fff9ee" d="M44 22H32q-9 0-7 7 1 5 7 5l12-1z"/><circle cx="32" cy="28" r="1.5" fill="#23395e"/><path d="M10 20v15" stroke-dasharray="2 4"/>',
  album:'<g transform="rotate(6 23 25)"><path fill="#ffcf5a" d="M8 14l10-1 3-6h11l3 6h6q4 0 4 5l-1 17q0 5-4 5H7q-4-1-4-6V19q0-5 5-5z"/><path fill="#fffdf7" d="M4 22h40v12H4z"/><circle cx="25" cy="26" r="11" fill="#fff"/><circle cx="25" cy="26" r="7" fill="#6db1ff"/><path stroke="#fff" d="M21 25l3-3"/><path d="M9 18h4"/></g>',
  ontrip:'<path fill="#c6e5fc" d="M5 17l12-5 13 5 13-4-1 25-12 5-14-5-12 5z"/><path d="M17 13l-1 25M30 17v25"/><path d="M8 34q6-10 12-4t17-3" stroke-dasharray="2 4"/><path fill="#ff8f76" d="M25 29Q9 14 17 6a11 11 0 0 1 17 2q5 8-9 21z"/><circle cx="25" cy="12.5" r="4" fill="#fff"/>',
  places:'<path fill="#ffd457" d="M24 4l6 13 14 3-10 10 1 13-12-7-12 6 2-13-9-11 14-1z"/><path d="M22 14l-3 7" stroke="#fff"/>',
  more:'<path fill="#91c5ff" d="M5 10q0-5 5-5l10 1-1 14H6zM27 6h12q4 0 4 4l-1 10H27zM6 28h13l1 14H9q-4 0-4-4z"/><circle cx="35" cy="35" r="8" fill="#ffda70"/>',
  tools:'<path fill="#fff1c2" d="M6 8q8-4 18 2 10-5 19-2v31q-10-4-19 1-10-5-19-1z"/><path d="M24 10v30M10 16h9m-9 6h8m-8 6h5"/><path fill="#ff9275" d="M30 7l7-1v16l-4-3-4 3z"/>',
  library:'<path d="M17 14V6h14v8" stroke-width="3"/><path fill="#79baff" d="M7 12h34q3 0 3 4v20q0 4-4 4H8q-4 0-4-4V16q0-4 3-4z"/><path fill="#ffce60" d="M12 12h5v28h-5zm19 0h5v28h-5z"/><path d="M11 41v2M35 41v2"/><circle fill="#fffbe5" cx="24" cy="25" r="5"/>',
  cloud:'<path fill="#ecfaff" d="M14 36C-2 36 1 17 12 18 14 1 36 4 36 20c13 0 10 17-2 16z"/><path d="M17 23v2M29 23v2M21 29q2 3 5 0"/><path stroke="#ff9380" d="M14 29h2M31 29h2"/>'
 };
 const drawing=drawings[{mapstudio:'ontrip',assistant:'library',templates:'tools',detail:'places'}[key]||key];
 if(!drawing)return svgIcon(key);
 return `<svg class="sketch" aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="#20395e" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.35">${drawing}</svg>`;
}
function planeTrail(){
 return `<svg class="plane-trail" viewBox="0 0 200 85" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
  <path d="M3 44c26 30 93 33 103 3 10-33-37-24-25 1 11 23 46 6 70-14" stroke-dasharray="5 7"/>
  <path fill="#fffef8" stroke="#1c4279" d="m139 21 55-15-19 44-13-15-10 6 1-14z"/><path fill="#82b7fd" stroke="#1c4279" d="m153 27 41-21-32 29-10 6z"/><path d="m157 3 2 5m-16-1 4 4m40 39 6 4"/>
 </svg>`;
}
function journalScene(n=0){
 // The full-width panorama and six 4:3 detail tiles share one cached image.
 return `<span aria-hidden="true" class="journal-scene scene-${n}"><i></i></span>`;
}
function sampleScene(type,x){
 if(!C.legacyDemo(state)||!/^demo-[ep]\d+$/.test(x.id)||!['event','place'].includes(type))return 0;
 const matches=[[/機場/,1],[/綠茶/,2],[/瀑布/,3],[/燈塔|涉地可支/,4],[/東門市場/,5],[/涯月|李仲燮|海水浴場/,6]];
 return matches.find(([re])=>re.test(x.title))?.[1]||0;
}
function journalDay(d,i,example){
 const events=state.events.filter(e=>e.date===d&&e.status!=='取消');
 let picture='';
 for(const e of events){
  const list=locationPhotos('event',e.id);
  const m=list.find(m=>m.id===e.primaryMedia)||list[0];
  if(m){picture=mediaImage(m,'day-shot');break}
 }
 if(!picture&&example&&events.length)picture=journalScene([1,2,3,4,5][i]||6);
 const weekday='日一二三四五六'[new Date(d+'T00:00:00Z').getUTCDay()];
 return `<button type="button" class="home-day card" data-action="open-day" data-id="${i}">
 <span class="journal-thumb">${picture||sketch(['travel','ontrip','places','album','library'][i%5])}</span>
 <span class="home-day-text"><span class="day-meta"><em>Day ${String(i+1).padStart(2,'0')}</em>${esc(d.slice(5).replace('-','/'))}（${weekday}） · ${events.length} 站</span>
 <b>${esc(state.trip.dayLabels?.[d]||'行程規劃')}</b>
 <span class="day-route">${esc(events.slice(0,3).map(e=>e.title).join(' → ')||'還沒安排景點')}</span></span>
 <span class="journal-chevron" aria-hidden="true">›</span></button>`;
}
function journalCover(dates,ms,example){
 const t=state.trip,custom=C.mediaFor(state,'cover','cover').length>0;
 const title=t.title==='JEJU 2027 · DEMO'&&example?'濟州島自駕之旅':t.title;
 const sub=t.subtitle==='濟州島五天四夜自駕｜官方地點資料・示範行程'&&example?'':t.subtitle;
 const datesText=t.start.replaceAll('-','.')+' – '+(t.end.slice(0,4)===t.start.slice(0,4)?t.end.slice(5):t.end).replaceAll('-','.');
 const link=!custom&&t.cover&&C.receiptLink(t.cover);
 return `<section class="hero journal-cover ${custom?'has-cover':'default-view'}">
 ${custom?mediaCover():`<div class="postcard">
  ${journalScene(example?0:1)}${planeTrail()}
  <span class="countdown-note">${svgIcon('itinerary')}${esc(countdown())}</span>
  ${mediaWritable()?`<button class="hero-change" aria-label="更換封面" data-action="media-add" data-id="cover|cover|photo">${sketch('album')}<span>更換封面</span></button>`:''}
  <img class="traveler" src="assets/companion.webp" alt="">
  <span class="postmark" aria-hidden="true">${example?'Jeju Island':'Bon voyage!'}</span></div>`}
 <div class="hero-content">
  ${custom?`<span class="pill">${esc(countdown())}</span>`:''}
  <div class="cover-title"><h1>${esc(title)}</h1>${example?'<span class="demo-label">DEMO</span>':''}</div>
  ${sub?`<p class="trip-caption">${esc(sub)}</p>`:''}
  <div class="trip-meta"><span>${svgIcon('itinerary')}${esc(datesText)}</span><span>${dates.length} 天 ${dates.length-1} 夜</span><span>${ms.length} 人</span>${travelerStatus()}</div>
  ${coverWeatherMarkup()}
  ${link?`<a class="linkbtn" href="${attr(link)}" target="_blank" rel="noopener noreferrer">查看旅程封面</a>`:''}${coverActions()}
 </div></section>`;
}
function home(){
 const s=C.summary(state),prep=C.prepProgress(state),dates=C.days(state),today=dates.indexOf(localDate()),ms=C.activeMembers(state),example=C.legacyDemo(state);
 const hubs=[['itinerary','每日行程'],['travel','交通住宿'],['tasks','行前準備'],['album','旅程相簿']];
 const progress=prep.total?Math.round(100*prep.done/prep.total):0;
 const lists=[['expenses','旅遊記帳',money(s.total)],['places','景點收藏',(state.places||[]).length+' 個景點'],['cloud','邀請旅伴',ms.length+' 位旅遊成員'],['tools','旅遊書／小冊','匯出 PDF 及離線行程']];
 return `<div class="home-heading"><div><h1>旅程總覽</h1><span class="handnote" aria-hidden="true">My trip</span></div>
 <button class="to-trip" data-tab="ontrip">${svgIcon('travel')}旅途中模式</button></div>
 ${journalCover(dates,ms,example)}
 <div class="journal-hubs">${hubs.map(([k,t])=>`<button ${k==='itinerary'?`data-action="open-day" data-id="${Math.max(0,today)}"`:`data-tab="${k}"`}>${sketch(k)}<span>${t}</span></button>`).join('')}</div>
 <div class="home-columns">
  <section><div class="section-head"><h2>${today>=0?'今日行程':'每日行程'}</h2>${go('查看全部','itinerary')}</div>
   <div class="home-days">${(today>=0?[dates[today]]:dates.slice(0,7)).map(d=>journalDay(d,dates.indexOf(d),example)).join('')}
    ${today>=0||dates.length>7?go('查看全部 '+dates.length+' 天','itinerary'):''}</div>
   ${example?'<p class="sample-credit">Demo 的內建風景圖為 AI 示意圖。</p>':''}
  </section>
  <section><div class="section-head"><h2>旅程準備</h2>${go('所有工具','more')}</div>
   <button class="prep-summary" data-tab="tasks"><span>${sketch('library')}</span><span><b>行前準備</b><span>${prep.done} / ${prep.total} 已完成</span>
    <span class="progress"><span style="width:${progress}%"></span></span></span><strong>${progress}%</strong></button>
   <div class="home-tool-list">${lists.map(([k,t,sub])=>`<button class="home-tool" data-tab="${k}"><span class="tool-icon">${sketch(k)}</span><span><b>${t}</b><small>${esc(sub)}</small></span><span aria-hidden="true">›</span></button>`).join('')}</div>
   <details class="card home-flights" open><summary>航班資訊</summary>${state.flights.slice(0,2).map(flightCard).join('')||empty('尚未新增航班')}</details>
  </section>
 </div>`;
}

// Read-only gallery built from the existing photo records. Never includes receipts.
function tripAlbum(){
 const dates=C.days(state);
 const groups=[['旅程封面',C.mediaFor(state,'cover','cover').filter(m=>m.kind==='photo'&&!/\.pdf$/i.test(m.name||'')).map(m=>[m,state.trip.title])]];
 const photos=(type,rows)=>rows.flatMap(x=>locationPhotos(type,x.id).filter(m=>!m.legacy||!/^receipt-/i.test(m.name||'')).map(m=>[m,x.title]));
 const byDay=new Map();
 for(const e of state.events){if(!byDay.has(e.date))byDay.set(e.date,[]);byDay.get(e.date).push(e)}
 dates.forEach((d,i)=>groups.push(['Day '+(i+1)+'　'+d.slice(5).replace('-','/'),photos('event',byDay.get(d)||[])]));
 groups.push(['景點收藏',photos('place',state.places||[])]);
 const visible=groups.filter(([,items])=>items.length);
 const total=visible.reduce((sum,[,items])=>sum+items.length,0);
 return page('旅程相簿',total?`共 ${total} 張 · 封面、每日行程與收藏景點`:'從封面或行程加入第一張照片',go('回首頁','home'))+
 (total?visible.map(([label,items])=>`<section class="album-group"><h2>${esc(label)}</h2><div class="album-grid">${items.map(([m,title])=>`<button class="album-print" data-action="media-view" data-id="${attr(m.id)}">${mediaImage(m)}<span>${esc(title)}</span></button>`).join('')}</div></section>`).join(''):
 `<section class="card album-empty">${sketch('album')}<h2>把旅途照片收在一起</h2><p>在行程或景點收藏按「選擇照片」，就能在這裡按日期回顧。收據、商品圖和示意圖會留在原來的頁面。</p><div class="actions">${mediaWritable()?btn('上傳封面','media-add','cover|cover|photo','primary'):''}${go('前往行程','itinerary')}</div></section>`);
}


function mapButtons(e){const provider=state.trip.nav==='naver'&&C.coords(e)&&Number(e.lat)>=21&&Number(e.lat)<=26&&Number(e.lng)>=119&&Number(e.lng)<=122.5?'google':state.trip.nav,l=C.mapLinks(e,provider);if(!e.title&&!e.address&&!e.map&&!e.lat)return '';return `<a class="linkbtn" target="_blank" rel="noopener noreferrer" href="${attr(l.web)}">↗ ${provider==='google'?'Google Maps':'NAVER 地圖'}</a><a class="linkbtn" href="${attr(l.search)}">App 搜尋</a>${l.nav?`<a class="linkbtn" href="${attr(l.nav)}">自駕導航</a>`:''}`}
function planLeg(road,id){const l=road.legs.find(x=>x.to.id===id);if(!l)return '';const f=(v,u,src)=>v==null?'待補':`${src==='estimate'?'約 ':src==='road'?'道路約 ':''}${v} ${u}`;return `<div class="plan-leg"><span class="leg-line"></span><div>${esc(C.ROAD_MODES[l.mode])} · ${f(l.distance,'km',l.distanceSource)} · ${f(l.time,'分',l.timeSource)}</div>${cloudWritable()?btn('交通 ›','leg-edit',id,'secondary'):''}<a href="${attr(C.roadDirections(l,state.trip.nav))}" target="_blank" rel="noopener noreferrer">導航 ↗</a></div>`}
function planMatches(q=''){
 const date=C.days(state)[day],plan=C.placeQueryPlan(q,state.trip.country,state.trip.country);
 return (state.places||[]).filter(p=>!q.trim()||C.placeMatch(p,plan).match>0).sort((a,b)=>C.placeMatch(b,plan).match-C.placeMatch(a,plan).match).slice(0,12).map(p=>`<div class="plan-result"><div><b>${esc(p.title)}</b><small>${esc(p.korean&&p.korean!==p.title?p.korean:p.category||'景點')} · ${C.coords(p)?'已定位':'未定位'}${p.address?' · '+esc(p.address):''}</small></div>${C.alreadyScheduled(state,date,{...p,favoriteId:p.id})?tag('已加入'):btn('＋ 加入','plan-insert',p.id)}</div>`).join('')||'<p class="mini muted">沒有符合的收藏，可搜尋公開地點或手動新增。</p>';
}
function planAddPanel(){return `<section class="card plan-add-panel"><div class="row"><h2>加入本日景點</h2>${btn('關閉','plan-add')}</div><label class="field">搜尋收藏或輸入新景點名稱<input id="plan-query" type="search" maxlength="200" value="${attr(planQuery)}" placeholder="例如：梨湖紅白馬燈塔"></label><div class="actions">${btn('＋ 直接加入','plan-create','','primary')}${btn('詳細設定','plan-custom')}${btn('外部地圖搜尋','plan-external')}</div><div id="plan-results">${planMatches(planQuery)}</div><p class="mini muted">搜尋自己的收藏；外部地圖結果需自行確認，沒有付費 API。</p></section>`}
function planNav(e){const l=C.mapLinks(e,state.trip.nav);return `<a class="linkbtn" href="${attr(l.web)}" target="_blank" rel="noopener noreferrer">↗ 地圖</a>`;}
async function planInsert(id='',title='',extra={}){if(!cloudWritable())return false;const p=id?(state.places||[]).find(x=>x.id===id):null;if(id&&!p){notify('找不到收藏景點');return false}const name=(p?.title||title).trim(),date=C.days(state)[day];if(!name||name.length>200){notify('請輸入景點名稱（最多 200 字）');return false}if(C.alreadyScheduled(state,date,{...p,...extra,title:name,favoriteId:p?.id||''})){notify('本日已安排此景點');return false}const fields=p?Object.fromEntries(['korean','address','map','lat','lng','note','category','duration','photo','hours','admission','parking','official','tips','dmUrl'].filter(k=>Object.hasOwn(p,k)).map(k=>[k,p[k]])):{};const next=C.clone(state);next.events.push({id:C.uid(),date,time:'',title:name,korean:'',address:'',map:'',lat:'',lng:'',note:'',category:'景點',duration:'',drive:'',distance:'',travelMode:'drive',status:'候選',...fields,...extra,...(p?{sourcePlace:p.id}:{})});try{C.validate(next);if(await commit(next)){planAdding=false;fabOpen=false;addHits=[];addCenter=null;planQuery='';render();notify('已加入本日行程');return true}}catch(err){notify(err.message)}return false;}
function recordNavigation(x){const l=C.mapLinks(x,state.trip.nav);return planNav(x)+(l.nav&&l.nav!==l.web?`<a class="linkbtn" href="${attr(l.nav)}" ${l.nav.startsWith('https:')?'target="_blank" rel="noopener noreferrer"':''}>導航 ↗</a>`:l.search&&l.search!==l.web?`<a class="linkbtn" href="${attr(l.search)}">App 搜尋</a>`:'');}
function favoriteStar(type,x){const saved=type==='place'?x:C.favoriteFor(state,x),label=saved?'取消收藏':'加入收藏';return `<button type="button" class="favorite-star ${saved?'is-saved':''}" data-action="${type==='place'?'delete-place':'favorite-toggle'}" data-id="${attr(x.id)}" aria-label="${label}：${attr(x.title)}" title="${label}" aria-pressed="${!!saved}" ${cloudWritable()?'':'disabled'}>${saved?'★':'☆'}</button>`;}
function placeHeading(type,x){return `<div class="record-title">${favoriteStar(type,x)}<h3><button class="event-title-link" data-action="detail-open" data-id="${attr(type+'|'+x.id)}" title="查看景點詳情">${esc(x.title)}</button></h3></div>`;}
function eventCard(e,i,rows,road){const writable=cloudWritable();return `<article class="card event unified-record" data-event-row="${attr(e.id)}" draggable="${writable}"><div class="record-heading">${placeHeading('event',e)}${tag(e.status,e.status==='候選'?'orange':e.status==='取消'?'gray':'')}</div><div class="event-preview unified-preview"><div class="record-time"><span class="timeline-dot">${e.status==='取消'?'×':road.stops.findIndex(x=>x.id===e.id)+1}</span><b>${esc(e.time||'待定')}</b>${road.stays[e.id]?.minutes!=null?`<small class="stay-value" data-source="${road.stays[e.id].source}">${esc(road.stays[e.id].minutes)} 分${road.stays[e.id].source==='auto'?'<span class="stay-auto">自動</span>':''}</small>`:road.stays[e.id]?.source==='conflict'?'<small class="stay-conflict">時間衝突</small>':''}${writable?'<button type="button" class="drag-handle" aria-label="觸控拖曳行程">⋮⋮</button>':''}</div>${locationPhotoCard('event',e)}<div class="event-copy">${e.korean?`<small>${esc(e.korean)}</small>`:''}${e.address?`<p class="mini">${esc(e.address)}</p>`:''}${e.note?`<p class="muted">${esc(e.note)}</p>`:''}</div></div>${detailPanel(e)}${photoLink(e.photo)}${mediaGallery('event',e.id,false)}<div class="record-actions">${recordNavigation(e)}${locationDMButton('event',e)}${writable?`${btn('編輯','edit-event',e.id)}${!C.coords(e)?btn('搜尋定位','plan-locate',e.id):''}${btn('＋ 伴手禮','shop-event',e.id)}${btn('＋ 記帳','expense-event',e.id)}${btn('↑','move-up',e.id,'secondary',`aria-label="向上移動" title="向上移動" ${i===0?'disabled':''}`)}${btn('↓','move-down',e.id,'secondary',`aria-label="向下移動" title="向下移動" ${i===rows.length-1?'disabled':''}`)}${btn('×','delete-event',e.id,'event-delete',`aria-label="刪除 ${attr(e.title)}" title="刪除行程"`)}`:''}${attachmentButton('event',e.id)}</div></article>`;}
function itinerary(){const d=C.days(state)[day],rows=state.events.filter(e=>e.date===d),road=C.roadPlan(rows);return `<div class="planner-head">${page('每日行程','',cloudWritable()?btn('＋ 搜尋地點','addpick-open','region','primary'):'')}<div class="date-tabs">${C.days(state).map((v,i)=>`<button data-action="day" data-id="${i}" class="${i===day?'active':''}" aria-pressed="${i===day}"><small>DAY ${i+1}</small><strong>${v.slice(5).replace('-','/')}</strong><small>${'日一二三四五六'[new Date(v+'T00:00:00Z').getUTCDay()]}</small></button>`).join('')}</div><div class="planner-toolbar"><div><h2>${esc(state.trip.dayLabels?.[d]||'行程規劃')}</h2><small>${road.stops.length} 站 · ${road.legs.length&&road.missingDistance<road.legs.length?(road.estimatedDistance?'約 ':'')+road.distance+' km':'距離待補'} · ${road.legs.length&&road.missingTime<road.legs.length?(road.estimatedTime?'約 ':'')+road.time+' 分':'車程待補'}${road.missingDistance||road.missingTime?'（部分待補）':''}</small><div class="actions">${cloudWritable()?btn(autoRoadBusy?'道路查詢中…':smartRoadEnabled()?'重新查詢待補道路':'啟用自動道路','road-day','','secondary',autoRoadBusy?'disabled':''):''}${cloudWritable()&&smartRoadEnabled()?btn('停用自動','road-disable','','secondary',autoRoadBusy?'disabled':''):''}</div><small class="mini muted">道路：<a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener noreferrer">OSRM</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">修正地圖</a> · 自動查詢會送出相鄰座標，私人地點請停用。</small></div><div class="view-switch" aria-label="行程顯示模式">${[['list','行程'],['map','地圖'],['flow','流程'],['auto','並排']].map(([v,t])=>btn(t,'plan-view',v,'view-btn '+(planView===v?'selected':''),`aria-pressed="${planView===v}"`)).join('')}</div></div></div><div class="plan-workspace plan-mode-${planView}"><section class="plan-list"><div class="itinerary">${rows.map((e,i)=>`${planLeg(road,e.id)}${eventCard(e,i,rows,road)}`).join('')||empty('這天尚無行程，新增想去的景點吧！')}</div><div class="plan-footer">${cloudWritable()?btn('＋ 加入景點','plan-add','','primary'):''}${go('景點收藏與投票','places')}</div></section><section class="plan-map">${planAdding&&addMode==='map'&&addScope===pickerScope()?'':dailyActualMap(road.stops)}${go('完整地圖規劃','mapstudio')}</section>${planView==='flow'?dailyFlow(road.stops):''}</div>${cloudWritable()?plannerFloating():''}${planAdding&&cloudWritable()?plannerAddSheet():''}`}
const methodName=m=>({equal:'均分',weight:'自訂比例',amount:'指定金額'}[m||'equal']);
function expenses(){const s=C.summary(state),rows=state.expenses.filter(e=>(filter==='全部'||e.category===filter)&&(!expenseDay||e.date===expenseDay)&&(!expenseSearch||[e.title,e.note,memberName(e.payer),eventName(e.event)].join(' ').toLowerCase().includes(expenseSearch.toLowerCase())));return page('旅遊記帳','',btn('＋ 記帳','edit-expense','','primary'))+`<div class="stats">${stat('總支出',money(s.total))}${stat('旅程預算剩餘',state.trip.budget?money(state.trip.budget-s.total):'未設定')}${stat('待指定付款人',money(s.pending),'不納入結算')}</div>${budgetPanel()}<div class="section-head"><h2>消費明細</h2>${btn('匯出 CSV','csv')}</div><details class="card compact-details" open><summary>搜尋與篩選 · ${rows.length} 筆</summary><div class="form-grid"><label class="field">類別<select id="expense-filter">${['全部',...C.CATEGORIES].map(c=>`<option ${c===filter?'selected':''}>${c}</option>`).join('')}</select></label><label class="field">日期<input id="expense-day" type="date" value="${attr(expenseDay)}"></label></div><label class="field">搜尋項目、備註、付款人<input id="expense-search" value="${attr(expenseSearch)}" placeholder="輸入關鍵字後按 Enter 或離開欄位"></label>${btn('清除篩選','clear-expense-filter')}<small>顯示 ${rows.length} 筆 · ${money(rows.reduce((n,e)=>n+C.twd(e),0))}（全團結算不受篩選影響）</small></details><div class="stack">${rows.map(e=>`<div class="card"><div class="row"><div><h3>${esc(e.title)}</h3><small>${esc(e.date||'日期待確認')} · ${esc(e.category)} · ${esc(memberName(e.payer))}付款 · ${esc(e.payment||'未指定')}</small></div><div style="text-align:right"><b class="num">${money(C.twd(e))}</b>${e.currency!=='TWD'?`<div class="mini muted">${esc(money(e.amount,e.currency))} · ${esc(e.currency)} · 匯率 ${esc(e.rate)}${e.fxSource==='Frankfurter'&&e.fxDate?' · '+esc(e.fxDate):''}</div>`:''}</div></div><p class="mini muted">${methodName(e.method)} · ${e.event?esc(eventName(e.event)):'未關聯行程'}</p><details open><summary>個人分攤明細</summary>${Object.entries(C.shares(e)).map(([id,n])=>`<div class="row mini"><span>${esc(memberName(id))}</span><b>${money(n)}</b></div>`).join('')}</details>${e.note?`<p class="note">${esc(e.note)}</p>`:''}${e.receipt?`<p class="mini">收據：${esc(e.receipt)}</p>`:''}${C.receiptLink(e.receiptUrl)?`<a class="linkbtn" href="${attr(C.receiptLink(e.receiptUrl))}" target="_blank" rel="noopener noreferrer">開啟收據連結</a>`:''}${mediaGallery("expense",e.id)}${attachmentButton("expense",e.id)}<div class="actions">${btn('編輯','edit-expense',e.id)}${btn('刪除','delete-expense',e.id,'danger')}</div></div>`).join('')||empty('尚無符合條件的消費紀錄')}</div><details class="card compact-details" open><summary>支出分類與預算</summary><div class="card-head"><div class="actions">${btn('設定預算','edit-trip')}${btn('進階分析','assist-section','analysis')}</div></div>${C.CATEGORIES.filter(c=>s.byCategory[c]>0).map(c=>`<div class="row"><span>${c}</span><b>${money(s.byCategory[c])}</b></div><div class="progress"><span style="width:${s.total?100*s.byCategory[c]/s.total:0}%"></span></div>`).join('')||'<p class="muted">尚無支出</p>'}</details><details class="finance-fold" open><summary>費用結算與轉帳</summary><div class="section-head"><h2>費用結算</h2>${btn('結算 CSV','settlement-csv')}</div><div class="card"><p class="muted mini">全部以台幣整數計算，比例採最大餘數法；正值應收、負值應付。已登錄還款不計入旅遊支出。</p>${s.pending?`<div class="notice">${money(s.pending)} 尚未指定付款人，以下為部分結算。</div>`:''}<div class="table-wrap"><table><thead><tr><th>成員</th><th>代墊</th><th>分攤</th><th>已還</th><th>已收</th><th>淨額</th></tr></thead><tbody>${state.members.map(m=>{const d=s.details[m.id];return `<tr><td>${esc(travelerLabel(m))}</td>${[d.paid,d.share,d.sent,d.received].map(v=>`<td class="num">${fmt(v)}</td>`).join('')}<td class="num ${s.balance[m.id]>0?'balance-pos':s.balance[m.id]<0?'balance-neg':''}">${s.balance[m.id]>0?'+':''}${fmt(s.balance[m.id])}</td></tr>`}).join('')}</tbody></table></div><h3>家庭群組淨額（僅統計）</h3>${C.families(state).map(g=>`<div class="row"><span>${esc(g.name)}</span><b>${money(g.ids.reduce((n,id)=>n+s.balance[id],0))}</b></div>`).join('')}<h3 style="margin-top:15px">建議轉帳</h3>${s.transfers.map(t=>`<div class="row wrap"><span>${esc(memberName(t.from))} → ${esc(memberName(t.to))}</span><b>${money(t.amount)}</b>${btn('登錄還款','repay-suggestion',t.from+'|'+t.to)}</div>`).join('')||'<p class="muted">目前已知代墊款無需轉帳。</p>'}</div></details><details class="finance-fold" open><summary>還款紀錄</summary><div class="section-head"><h2>還款紀錄</h2>${btn('＋ 還款','edit-repayment','','primary')}</div><div class="stack">${(state.repayments||[]).map(r=>`<div class="card"><div class="row"><b>${esc(memberName(r.from))} → ${esc(memberName(r.to))}</b><b>${money(r.amount)}</b></div><p class="mini muted">${esc(r.date)} · ${esc(r.note)}</p><div class="actions">${btn('編輯','edit-repayment',r.id)}${btn('刪除','delete-repayment',r.id,'danger')}</div></div>`).join('')||empty('尚無還款紀錄；實際轉帳後再登錄。')}</div></details>`;}
function shopping(){const dm=currentDM(),base=dm?dm.items:state.shopping,rows=C.dmAudience(base,dmAudienceFilter).filter(e=>(shopFilter==='全部'||e.status===shopFilter)&&(!dmOwnerFilter||e.owner===dmOwnerFilter));return page(dm?dm.location.title+'｜購物 DM':'伴手禮清單',dm?'商品照片 · 全家一起選購':'可連結景點、紀錄購買人與送禮對象',cloudWritable()?btn('＋ 新增商品',dm?'dm-add':'edit-shop','','primary'):'')+dmControls(dm)+dmResearchPanel(dm)+`<div class="stats">${stat('全部商品',base.length+' 項')}${stat('待購買',base.filter(e=>['待購買','待比價'].includes(e.status)).length+' 項')}${stat('已購買',base.filter(e=>e.status==='已購買').length+' 項')}</div><div class="filters"><label>狀態 <select id="shop-filter">${['全部','待購買','待比價','已購買','取消'].map(c=>`<option ${c===shopFilter?'selected':''}>${c}</option>`).join('')}</select></label></div><div class="${dm?'dm-product-grid':'stack'}">${rows.map(e=>`<article class="card dm-product">${dmProductPhoto(e)}<div class="row"><div><h3>${esc(e.title)}</h3><small>${esc(e.place&&!e.event?(state.places||[]).find(p=>p.id===e.place)?.title||'未關聯':eventName(e.event))} · ${esc(memberName(e.owner))}</small></div>${tag(e.status,e.status==='待購買'?'orange':'')}</div><p>${e.qty} 件 · ${e.price?esc(money(e.price,e.currency))+' / 件 · '+esc(money(e.qty*e.price,e.currency))+' 小計':'價格待確認'}</p>${e.currency!=='TWD'&&e.price?`<p class="mini muted">${C.shopTwd(e)===null?'台幣小計待確認':'約 '+esc(money(C.shopTwd(e)))+' · '+(e.fxDate?esc(e.fxDate)+' 參考匯率':'手動／示範匯率')}</p>`:''}<p class="muted mini">${tag(e.audience||'全家')} · 送給：${esc(e.recipient||'待定')}</p><p class="note">${esc(e.note)}</p>${C.receiptLink(e.sourceUrl||'')?`<a href="${attr(C.receiptLink(e.sourceUrl))}" target="_blank" rel="noopener noreferrer">商品來源 ↗</a>`:''}${mediaGallery("shop",e.id,false)}<div class="record-actions dm-primary">${cloudWritable()&&['待購買','待比價'].includes(e.status)?btn('標記已購買','bought',e.id,'primary'):''}${cloudWritable()?`${btn('編輯','edit-shop',e.id)}${btn('＋ 商品照片','media-add','shop|'+e.id+'|photo')}${btn('＋ 收據','media-add','shop|'+e.id+'|receipt')}${btn('建立記帳','shop-expense',e.id)}${btn('刪除','delete-shop',e.id,'danger')}`:''}</div></article>`).join('')||empty('還沒有伴手禮，可從行程景點直接新增。')}</div><p class="muted mini">伴手禮金額不會自動列入記帳；建立記帳前請確認未重複登錄。</p>`}
function travel(){const card=(x,type)=>`<article class="card"><div class="row"><h3>${esc(x.name)}</h3>${btn('編輯','edit-'+type,x.id)}</div><p>${esc(type==='hotel'?x.checkin:x.pickup)} ～ ${esc(type==='hotel'?x.checkout:x.return)}</p><p>${esc(x.address)}</p><p class="note muted">${esc(x.note)}</p><div class="actions">${mapButtons({title:x.name,address:x.address,map:x.map,lat:x.lat,lng:x.lng})}${btn('刪除','delete-'+type,x.id,'danger')}</div></article>`;return page('交通與住宿','自訂多段航班、住宿及租車')+`<div class="section-head"><h2>航班／交通</h2>${btn('＋ 新增','edit-flight','','primary')}</div><div class="two">${state.flights.map(f=>flightCard(f)+`<div class="actions">${btn('編輯','edit-flight',f.id)}${btn('刪除','delete-flight',f.id,'danger')}</div>`).join('')||empty('尚未新增')}</div><div class="section-head"><h2>住宿</h2>${btn('＋ 新增','edit-hotel','','primary')}</div><div class="two">${state.hotels.map(x=>card(x,'hotel')).join('')||empty('尚未新增')}</div><div class="section-head"><h2>租車</h2>${btn('＋ 新增','edit-car','','primary')}</div><div class="two">${state.cars.map(x=>card(x,'car')).join('')||empty('尚未新增')}</div>`}
// A single select with an inline creation field. New values become available on save.
function labelSelect(kind,owner,value){
 const group=kind==='group',label=group?'分類':'家庭群組';
 const names=group?C.prepGroups(state,owner):C.familyNames(state);
 const current=names.find(x=>C.labelKey(x)===C.labelKey(value));
 const creating=group&&!names.length;
 const choices=group?names:[['','未分組'],...names];
 return `<div class="label-picker" id="${kind}-picker">
  <label class="field">${label}<select name="${kind}" data-label-type="${kind}">${opt(choices,current||'')}
  <option value="__create_label__" data-create-label ${creating?'selected':''}>＋ 建立新${label}</option></select></label>
  <label class="field new-label" ${creating?'':'hidden'}>新${label}名稱
   <input name="${kind}Custom" placeholder="${group?'例如，藥品與保健':'例如，蔡家'}" maxlength="${group?200:100}" required ${creating?'':'disabled'}>
  </label></div>`;
}
function saveLabel(v,kind){
 const group=kind==='group',key=kind+'Custom';
 const raw=Object.hasOwn(v,key)?v[key]:v[kind];
 const options=group?C.prepGroups(state,v.owner):C.familyNames(state);
 v[kind]=!group&&!raw&&!Object.hasOwn(v,key)?'':C.chooseLabel(raw,options,group?200:100);
 if(!group&&v[kind]==='未分組')v[kind]='';
 delete v[key];
}
function updatePrepFields(target){
 const kind=target.dataset?.labelType;
 if(kind==='family'||kind==='group'){
  const creating=target.selectedOptions[0]?.hasAttribute('data-create-label');
  const more=target.closest('.label-picker').querySelector('.new-label'),input=more.querySelector('input');
  more.hidden=!creating;input.disabled=!creating;if(creating)input.focus();
 }else if(editing?.type==='task'&&target.name==='owner'){
  const fields=$('#editor').elements,current=fields.group.value;
  const draft=fields.groupCustom.disabled?'':fields.groupCustom.value;
  $('#group-picker').outerHTML=labelSelect('group',target.value,current);
  if(draft){
   fields.group.selectedIndex=fields.group.options.length-1;
   updatePrepFields(fields.group);
   fields.groupCustom.value=draft;
  }
 }
}
function countryChoices(){
 buildHelpCountries();
 return '<datalist id="trip-countries">'+[...helpCountries.values()].map(d=>'<option value="'+attr(d.name)+'">'+d.code+'</option>').join('')+'</datalist>';
}
function budgetInput(x){
 return field('個人預算 TWD','budget',x.budget||'','number','inputmode="numeric" min="0" max="1000000000" step="1" placeholder="未設定"')+
  '<small class="muted">留白或填 0 可取消預算。個人預算與整趟旅程的總預算分開計算。'+(cloudActive()?'同一趟雲端旅程的成員可查看，具編輯權限者可修改。':'')+'</small>';
}
function budgetPanel(){
 const scope=mediaScope();
 if(scope!==budgetScope){budgetScope=scope;budgetOwner=''}
 const id=state.members.some(m=>m.id===budgetOwner)?budgetOwner:myTraveler()||C.activeMembers(state)[0].id;
 const b=C.memberSpending(state,id),over=b.left<0;
 const percent=b.percent===null?'':(b.percent>0&&b.percent<.1?'<0.1':Number(b.percent.toFixed(1)))+'%';
 return `<section class="card personal-budget ${over?'over-limit':''}">
  <div class="budget-head"><h2>個人預算</h2><select aria-label="查看成員預算" id="budget-owner">${opt(state.members.map(m=>[m.id,travelerLabel(m)+(m.inactive?'（停用）':'')]),id)}</select>
   ${cloudWritable()?btn(b.budget?'調整預算':'設定個人預算','edit-budget',id):''}</div>
  <div class="budget-metrics">
   <div><small>已分攤</small><strong>${money(b.used)}</strong></div>
   <div><small>個人預算</small><strong>${b.budget?money(b.budget):'未設定'}</strong></div>
   <div><small>${over?'超出預算':'剩餘可用'}</small><strong>${b.budget?money(Math.abs(b.left)):'—'}</strong></div>
  </div>
  ${b.budget?`<div class="budget-meter"><progress max="100" value="${Math.min(100,b.percent)}" aria-label="預算使用率"></progress><b>${esc(percent)}</b></div>`:''}
  ${b.categories.length?`<div class="budget-cats">${b.categories.map(([k,value])=>`<span>${esc(k)} <b>${money(value)}</b></span>`).join('')}</div>`:''}
  <p class="mini muted">按整趟旅程的應分攤金額計算。實付 ${money(b.paid)}，代墊與還款不重複計入。${b.pending?'另有 '+money(b.pending)+' 待指定付款人，暫未計入。':''}</p>
 </section>`;
}
function prepLine(t){
 const shared=!t.owner,mixed=shared&&!prepOwner&&t.sharedCount>0&&t.sharedCount<t.sharedTotal;
 return `<div class="checkline prep-check">
  <input type="checkbox" id="task-${attr(t.id)}" data-task="${attr(t.id)}" data-prep-owner="${attr(prepOwner)}" ${mixed?'data-partial="true" aria-checked="mixed"':''} ${t.done?'checked':''} ${cloudWritable()?'':'disabled'}>
  <label for="task-${attr(t.id)}" class="${t.done?'done':''}">${esc(t.title)}${shared?`<br><small class="prep-shared-label">全家共用 · ${t.sharedCount}/${t.sharedTotal} 人完成</small>`:''}${t.due?`<br><small>${esc(t.due)}</small>`:''}</label>
  ${!cloudWritable()||shared&&prepOwner?'':btn('編輯','edit-task',t.id)+btn('×','delete-task',t.id,'danger','aria-label="刪除待辦"')}</div>`;
}
function tasks(){
 const scope=mediaScope();
 if(scope!==prepScope){prepScope=scope;prepGroup=prepOwner=''}
 const members=C.activeMembers(state),writable=cloudWritable();
 if(prepOwner&&!members.some(m=>m.id===prepOwner))prepGroup=prepOwner='';
 const rows=C.prepRows(state,prepOwner),progress=C.prepProgress(state,prepOwner),all=C.prepProgress(state),groups=C.prepGroups(state,prepOwner);
 if(!groups.includes(prepGroup))prepGroup='';
 const visible=prepGroup?[prepGroup]:groups;
 const archived=state.tasks.filter(t=>t.owner&&!members.some(m=>m.id===t.owner));
 const meter=p=>`<div class="progress"><span style="width:${p.total?100*p.done/p.total:0}%"></span></div>`;
 return page('行前準備','共用清單同步到每位成員，個人事項分開管理。',writable?btn('＋ 新增','prep-add','','primary'):'')+`
  <section class="card prep-overview"><div class="row"><h2>全體準備進度</h2><b>${all.done} / ${all.total}</b></div>${meter(all)}
  <small class="muted">在「全家共用」勾選會同步所有人。個別勾選只更新該成員，全部完成時共用項目才會打勾。</small></section>
  <div class="prep-members" aria-label="選擇成員">${[{id:'',name:'全家共用'},...members].map(m=>{
   const p=C.prepProgress(state,m.id);
   return `<button data-action="prep-select" data-id="${attr(m.id)}" class="prep-person ${m.id===prepOwner?'active':'secondary'}" aria-pressed="${m.id===prepOwner}"><b>${esc(travelerLabel(m))}</b><small>${p.done} / ${p.total}</small></button>`;
  }).join('')}</div>
  <section class="card prep-filter"><div class="row"><h2>${esc(prepOwner?memberName(prepOwner):'全家共用')}</h2><b>${progress.done} / ${progress.total}</b></div>${meter(progress)}
  <div class="prep-controls"><label class="field">清單分類<select id="prep-group">${opt([['','全部分類'],...groups],prepGroup)}</select></label>
  ${!writable?'':prepOwner?btn('建立此成員清單','prep-template',prepOwner):btn('建立全員基本清單','prep-template','all')}</div></section>
  ${visible.map(g=>`<div class="section-head"><h2>${esc(g)}</h2></div><div class="card">${rows.filter(t=>(C.labelKey(t.group)||'其他')===C.labelKey(g)).map(prepLine).join('')}</div>`).join('')||empty('尚無事項，可新增或建立基本清單。')}
  ${!prepOwner&&archived.length?`<details class="card" open><summary>停用成員的準備紀錄</summary>${archived.map(t=>`<div class="checkline"><span>${esc(memberName(t.owner))} · ${esc(t.title)} · ${t.done?'已完成':'未完成'}</span>${writable?btn('編輯','edit-task',t.id):''}</div>`).join('')}</details>`:''}`;
}
async function buildPrepTemplate(id){
 if(!cloudWritable()||blocked)return;
 const shared=!prepOwner;
 if(shared?!confirm('在「全家共用」補齊基本清單？舊版產生且未改寫的相同事項會合併，保留個別勾選進度。'):
  !confirm('只為這位成員補上缺少的個人事項？已共用的項目會略過。'))return;
 const n=C.clone(state);
 try{
  const {added,merged}=shared?C.addSharedPrep(n):{added:C.addMemberPrep(n,[prepOwner]),merged:0};
  if(!added&&!merged){notify('基本清單已齊全');return}
  prepGroup='';
  if(await commit(n))notify('已新增 '+added+' 項'+(merged?'，合併 '+merged+' 筆舊有基本事項':''));
 }catch(e){notify(e.message)}
}


function settings(){const ms=C.activeMembers(state),scope=cloudActive()?'雲端旅程 · '+roleName(cloud.role):'本機旅程 · 此裝置保存';return page('設定與備份',scope)+`<div class="settings-stack"><section class="card settings-trip"><div class="row"><div><small>目前旅程</small><h2>${esc(state.trip.title)}</h2></div>${btn('編輯','edit-trip')}</div><p>${esc(state.trip.subtitle)}</p><small>${esc(state.trip.country)} · ${esc(state.trip.start)} ～ ${esc(state.trip.end)} · ${esc(C.currencyLabel(state.trip.currency))}</small><details class="settings-extra" open><summary>其他旅程操作</summary><p>預算：${state.trip.budget?money(state.trip.budget):'未設定'}</p><div class="actions">${btn('建立新旅程','new-trip')}${btn('複製旅程','copy-trip')}${btn(state.trip.archived?'取消封存':'封存旅程','archive-trip')}</div></details></section><div class="settings-label">旅程管理</div><div class="menu-surface settings-menu"><details class="setting-group" open><summary><span class="tool-icon">${svgIcon('places')}</span><span class="menu-copy"><b>旅遊成員</b><small>${ms.length} 位使用中 · 管理成員</small></span><span class="setting-chevron">›</span></summary><div class="setting-content">${travelerPanel()}<div class="row"><small>有帳務需先確認承接或重新均分。</small>${btn('＋ 新增','edit-member')}</div>${state.members.map(m=>`<div class="checkline traveler-line ${m.id===myTraveler()?'is-me':''}"><span><b>${esc(travelerLabel(m))}</b> ${tag(m.adult?'成人':'兒童','gray')} ${esc(m.family||'未分組')} ${m.budget?`<small class="member-limit">預算 ${money(m.budget)}</small>`:''} ${m.inactive?tag('停用'):''}</span><div class="traveler-buttons">${btn('編輯','edit-member',m.id)}${btn(m.inactive?'啟用':'停用','toggle-member',m.id)}${btn('刪除','delete-member',m.id,'danger')}</div></div>`).join('')}</div></details><button class="menu-row" data-tab="cloud"><span class="tool-icon">${svgIcon('cloud')}</span><span class="menu-copy"><b>多人共同編輯</b><small>帳號、密碼、邀請與權限</small></span><span aria-hidden="true">›</span></button></div><div class="settings-label">外觀</div><section class="card appearance-card"><label class="field">顯示模式<select id="appearance-mode">${opt([['light','日間'],['dark','夜間'],['system','隨系統']],themePreference())}</select></label><small>只套用於目前裝置，不影響其他旅伴。</small></section><div class="settings-label">資料與 App</div><div class="menu-surface settings-menu"><details class="setting-group" open><summary><span class="tool-icon">${svgIcon('tools')}</span><span class="menu-copy"><b>資料管理</b><small>${cloudActive()?'匯出、匯入與 CSV':'匯出、匯入與本機 Demo'}</small></span><span class="setting-chevron">›</span></summary><div class="setting-content"><p>${cloudActive()?'匯入會取代共享資料，請先備份。':'匯入 JSON 會另建本機旅程，保留原有旅程。'}</p><div class="actions">${btn('匯出 JSON','export','','primary')}${blocked?btn('匯出原始資料','raw'):''}${!cloudActive()||cloud.role==='admin'?btn('匯入 JSON','import'):''}${btn('匯出記帳 CSV','csv')}${cloudActive()?'':demoActions(true)}</div><small>最後修改：${esc(state.updated?new Date(state.updated).toLocaleString('zh-TW'):'尚未修改')}</small></div></details><details class="setting-group" open><summary><span class="tool-icon">${svgIcon('settings')}</span><span class="menu-copy"><b>安裝與更新</b><small>APP V${C.VERSION} · 檢查網站更新</small></span><span class="setting-chevron">›</span></summary><div class="setting-content"><div class="actions">${btn('檢查網站更新','update','','primary')}${btn('列印目前頁面','print')}</div><p>iPhone：Safari → 分享 → 加入主畫面。Android／Chrome：瀏覽器選單 → 安裝應用程式（依裝置支援）。</p><p class="muted mini">DB API V${C.DB_API_VERSION} · Data Schema ${C.DATA_SCHEMA_VERSION} · Sync 1 · Media 1。外部地圖需網路。</p></div></details></div><div class="settings-bottom">TravelBook 旅伴 · V${C.VERSION}</div></div>`}
function more(){const groups=[['旅程規劃',['library','ontrip','mapstudio','travel','places','album','tasks']],['旅行實用工具',['assistant','tools']],['帳號與資料',['cloud','settings']]],descs={album:'查看封面、行程和收藏照片',library:'切換、建立與複製',ontrip:'今日行程與下一站',mapstudio:'景點位置及路線',travel:'航班、住宿、租車',places:'想去的地方與投票',tasks:'行前準備進度',assistant:'行李、照片、消費分析',tools:'緊急資訊、離線小冊、天氣與文件',cloud:'登入、邀請及同步',settings:'成員、備份、更新'};return page('更多功能','')+`<div class="more-groups">${groups.map(([title,keys])=>`<section class="more-list"><h2>${title}</h2><div class="menu-surface">${keys.map(k=>{const [,i,t]=tabs.find(x=>x[0]===k);return `<button class="menu-row" data-tab="${k}"><span class="tool-icon">${sketch(k)}</span><span class="menu-copy"><b>${t}</b><small>${descs[k]}</small></span><span aria-hidden="true">›</span></button>`}).join('')}</div></section>`).join('')}</div>`}

// UI for poster.js. Keep the active day in the planner independent of the preview.
let posterSession=null;
function posterRefresh(){
  const ui=posterSession;
  if(!ui||!ui.dialog.open)return;
  if(blocked||cloud.locked||TBCloud.recoveryState?.()||mediaScope()!==ui.scope||
      ui.start!==state.trip.start||ui.end!==state.trip.end){ui.dialog.close();return;}
  if(ui.source!==state){ui.picks.clear();renderPoster(ui);}
}
function posterZoom(ui,on){
  ui.canvas.classList.toggle('print-full',on);
  ui.zoom.setAttribute('aria-pressed',String(on));
  ui.zoom.textContent=on?'符合寬度':'放大預覽';
}
function posterPicker(ui,open){
  ui.picker.hidden=!open;
  ui.customize.setAttribute('aria-expanded',String(open));
  ui.customize.textContent=open?'返回預覽':'換插畫';
  ui.scroll.scrollTop=ui.scroll.scrollLeft=0;
  if(!open)return;
  if(!ui.icons.children.length){
    for(const {id,name,sheet,grid,i} of TBPoster.stamps){
      const button=document.createElement('button');
      button.type='button';button.dataset.stamp=String(id);
      const preview=document.createElement('span');
      preview.style.backgroundImage='url("assets/'+sheet+'.webp")';
      preview.style.backgroundSize=(grid*100)+'% '+(grid*100)+'%';
      preview.style.backgroundPosition=(i%grid)*100/(grid-1)+'% '+Math.floor(i/grid)*100/(grid-1)+'%';
      button.append(preview,name);ui.icons.appendChild(button);
    }
  }
  const highlight=()=>{
    ui.reset.disabled=!ui.picks.has(ui.stop.value);
    const selected=ui.stop.selectedOptions[0]?.dataset.stamp;
    for(const button of ui.icons.children)button.setAttribute('aria-pressed',String(button.dataset.stamp===selected));
  };
  const select=id=>{
    if(id===null)ui.picks.delete(ui.stop.value);else ui.picks.set(ui.stop.value,id);
    renderPoster(ui);ui.customize.focus?.();
  };
  ui.stop.onchange=highlight;
  ui.reset.onclick=()=>select(null);
  ui.icons.onclick=ev=>{
    const button=ev.target.closest('button[data-stamp]');
    if(button)select(Number(button.dataset.stamp));
  };
  highlight();
}
async function renderPoster(ui){
  const seq=++ui.seq,active=()=>ui===posterSession&&seq===ui.seq&&ui.dialog.open;
  ui.request?.abort();
  ui.request=null;
  ui.credit.hidden=true;
  ui.customize.disabled=true;posterPicker(ui,false);
  const overview=ui.index===null;
  ui.source=state;
  ui.all.setAttribute('aria-pressed',String(overview));
  ui.choose.value=overview?'':String(ui.index);
  ui.save.disabled=ui.zoom.disabled=true;
  ui.canvas.hidden=true;
  ui.scroll.scrollTop=ui.scroll.scrollLeft=0;
  ui.msg.textContent='正在製作旅行圖…';
  posterZoom(ui,false);
  try{
    const want=ui.streets.checked, style=ui.theme.value;
    let m=TBPoster.model(state,ui.index,ui.page,style,want,ui.picks);
    ui.page=m.page;
    ui.pages.hidden=m.pages<2;
    ui.pageText.textContent=(m.page+1)+' / '+m.pages;
    ui.prev.disabled=!m.page;
    ui.next.disabled=m.page===m.pages-1;
    if(!m.stops.length){
      ui.msg.textContent=overview?'這一頁還沒有安排景點。':'這天尚無行程。請選其他日期或切換全程總覽。';
      return;
    }
    const art=await TBPoster.artAssets();
    if(!active())return;
    let overlay=null;
    if(want&&m.located&&navigator.onLine!==false&&typeof AbortController!=='undefined'){
      ui.msg.textContent='正在載入街道… 取消勾選即可使用本機插畫。';
      ui.request=new AbortController();
      const proj=TBPoster.projection(m),key=JSON.stringify(proj.frame);
      try{
        if(ui.layer?.key===key&&key)overlay=ui.layer.image;
        else overlay=await TBPoster.streetLayer(proj,mapLibrary,ui.request.signal);
        if(active()&&overlay)ui.layer={key,image:overlay};
      }
      catch{/* The optional map must not block the local print. */}
      if(!active())return;
      ui.request=null;
    }
    if(want&&!overlay)m=TBPoster.model(state,ui.index,ui.page,style,false,ui.picks);
    TBPoster.draw(ui.canvas,m,{...art,overlay});
    ui.credit.hidden=!overlay;
    if(!overlay)ui.layer=null;
    const old=ui.stop.value;
    ui.stop.replaceChildren(...m.days.flatMap(d=>d.stops.map(e=>{
      const item=new Option('D'+d.n+' · '+e.n+' '+e.title,d.date+'#'+e.n);
      item.dataset.stamp=String(e.stamp);
      return item;
    })));
    if(Array.from(ui.stop.options).some(o=>o.value===old))ui.stop.value=old;
    ui.customize.disabled=false;
    ui.canvas.hidden=false;
    ui.file=m.name;
    ui.save.disabled=ui.zoom.disabled=false;
    const missing=m.stops.length-m.located;
    const chosen=m.artJeju&&art.island?'濟州島水彩':m.theme.label;
    ui.msg.textContent=(style==='auto'?'自動選擇 · ':'')+chosen+
      (overlay?'＋街道。':want&&m.located?'。街道暫時無法顯示，已改用本機插畫。':'。')+
      (!art.sheet||!art.travel||!art.landmarks||!art.motifs||!art.scenes||m.artJeju&&!art.island?'部分插畫未載入。':'')+
      (!m.located?'尚無定位，依站序製作手帳。':missing?missing+' 站未定位，保留行程順序。':'')+
      '導航請用實際地圖。';
  }catch(e){
    if(active())ui.msg.textContent='無法產生旅行圖，請重新開啟或改選其他日期。';
  }
}
function showPoster(){
  if(blocked||cloud.locked||TBCloud.recoveryState?.())return;
  if(typeof TBPoster==='undefined'){notify('請重新載入最新版本後再製圖。');return;}
  const el=id=>document.getElementById('poster-'+id);
  const ui=posterSession={dialog:el('dialog'),canvas:el('canvas'),choose:el('day'),all:el('all'),
    theme:el('theme'),streets:el('streets'),credit:el('credit'),picks:new Map(),
    customize:el('customize'),picker:el('picker'),stop:el('stop'),icons:el('icons'),reset:el('reset'),
    scroll:el('scroll'),msg:el('message'),save:el('save'),zoom:el('zoom'),pages:el('pages'),
    pageText:el('page'),prev:el('prev'),next:el('next'),scope:mediaScope(),source:state,
    start:state.trip.start,end:state.trip.end,index:day,last:day,seq:0,page:0};
  ui.choose.replaceChildren(new Option('選擇單日',''),...C.days(state).map((date,i)=>
    new Option('Day '+(i+1)+' · '+date.slice(5).replace('-','/'),String(i))));
  ui.choose.options[0].disabled=true;
  ui.theme.replaceChildren(new Option('畫風 · 自動選擇','auto'),
    ...TBPoster.themes.map(t=>new Option(t.label,t.id)));
  ui.theme.value='auto';ui.streets.checked=false;
  ui.theme.onchange=ui.streets.onchange=()=>renderPoster(ui);
  ui.choose.onchange=()=>{ui.last=ui.index=Number(ui.choose.value);ui.page=0;renderPoster(ui);};
  ui.all.onclick=()=>{ui.index=ui.index===null?ui.last:null;ui.page=0;renderPoster(ui);};
  ui.prev.onclick=()=>{ui.page--;renderPoster(ui);};
  ui.next.onclick=()=>{ui.page++;renderPoster(ui);};
  ui.customize.onclick=()=>posterPicker(ui,ui.picker.hidden);
  ui.zoom.onclick=()=>{posterPicker(ui,false);posterZoom(ui,!ui.canvas.classList.contains('print-full'));};
  ui.save.onclick=()=>{
    const seq=ui.seq;
    ui.save.disabled=true;
    const fail=()=>{ui.save.disabled=false;ui.msg.textContent='無法儲存圖片，請在網站或本機伺服器開啟後重試。';};
    try{
      ui.canvas.toBlob(blob=>{
        if(posterSession!==ui||!ui.dialog.open||seq!==ui.seq||blocked||cloud.locked||ui.scope!==mediaScope())return;
        if(!blob){fail();return;}
        const a=document.createElement('a');
        a.download=ui.file;a.href=URL.createObjectURL(blob);
        ui.dialog.appendChild(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);ui.save.disabled=false;
      },'image/png');
    }catch{fail();}
  };
  el('close').onclick=()=>ui.dialog.close();
  ui.dialog.onclose=()=>{
    ui.request?.abort();
    posterSession=null;
    ui.canvas.width=ui.canvas.height=1;
    ui.canvas.removeAttribute('aria-label');
    ui.canvas.hidden=true;ui.msg.textContent='';
    ui.choose.replaceChildren();ui.stop.replaceChildren();ui.source=null;
    ui.picks.clear();ui.layer=null;ui.icons.onclick=ui.stop.onchange=ui.reset.onclick=null;
    scheduleSmartRoad();
  };
  ui.dialog.showModal();renderPoster(ui);
}

const pages={templates:tripTemplates,album:tripAlbum,ontrip:onTripPage,detail:placeDetailPage,library:tripLibrary,home,itinerary,expenses,shopping,travel,tasks,settings,more,cloud:cloudPanel,places:placesPage,tools:toolsPage,assistant:assistantPage,mapstudio:mapStudioPage};function render(){const keepHelp=tab==='ontrip'&&$('.ontrip-help')?.open;mapUnmount();if(typeof posterRefresh==='function')posterRefresh();if(TBCloud.recoveryState?.())tab='cloud';day=Math.max(0,Math.min(day,C.days(state).length-1));nav();if(renderBooks())return;const banner=cloudActive()?`<div class="${cloud.stale||cloud.problem||cloud.draft||cloud.locked?'notice':'cloud-status'}">☁ ${esc(roleName(cloud.role))} · Rev ${cloud.revision} ${navigator.onLine?'':'· 離線唯讀'} ${cloud.stale?'· 待重新同步':''} ${esc(cloud.problem)} ${cloud.draft&&!cloud.locked?btn('下載未儲存草稿','cloud-draft'):''} ${tab==='cloud'||(!cloud.stale&&!cloud.problem&&!cloud.draft&&!cloud.locked)?'':go('共同編輯','cloud')}</div>`:!navigator.onLine?'<div class="cloud-status">離線模式 · 資料僅存於本機</div>':'';$('#main').setAttribute?.('data-page',tab);$('#main').innerHTML=banner+(blocked?`<div class="notice">${esc(initial.error)} ${go('前往設定','settings')}</div>`:'')+(cloud.locked&&tab!=='cloud'?'<div class="notice">此旅程目前無法存取。'+go('返回共同編輯','cloud')+'</div>':(pages[tab]||home)());$('#net').textContent=cloudActive()?(navigator.onLine?'雲端 '+roleName(cloud.role):'雲端離線唯讀'):(navigator.onLine?'本機模式':'離線模式');if(cloudActive()&&!cloudWritable()&&document.querySelectorAll){document.querySelectorAll('#main button[data-action],#main input[data-task]').forEach(b=>{if(cloudMutations.has(b.dataset.action)||b.dataset.task)b.disabled=true})}if(tab==='tasks'&&document.querySelectorAll)document.querySelectorAll('input[data-partial]').forEach(el=>{el.indeterminate=true});mediaHydrate();mapMount();scheduleSmartRoad();hydrateCoverWeather();void hydrateEmergency();if(tab==='ontrip'){if(keepHelp&&$('.ontrip-help'))$('.ontrip-help').open=true;const strip=$('.travel-day-select'),active=$('.travel-day-select button.active');if(strip&&active&&strip.getBoundingClientRect&&active.getBoundingClientRect){const a=active.getBoundingClientRect(),r=strip.getBoundingClientRect();if(a.right>r.right)strip.scrollLeft+=a.right-r.right+2;else if(a.left<r.left)strip.scrollLeft-=r.left-a.left+2;}}}
// Form builders: all user data is escaped; the model is validated before every write.
const opt=(items,v)=>items.map(x=>{const [k,t]=Array.isArray(x)?x:[x,x];return `<option value="${attr(k)}" ${String(k)===String(v??'')?'selected':''}>${esc(t)}</option>`}).join('');
const field=(label,n,v='',type='text',extra='')=>`<label class="field">${esc(label)}<input name="${n}" type="${type}" value="${attr(v)}" ${extra}></label>`;
const select=(label,n,items,v)=>`<label class="field">${esc(label)}<select name="${n}">${opt(n==='currency'?items.map(c=>[c,C.currencyLabel(c)]):items,v)}</select></label>`;
const area=(label,n,v='')=>`<label class="field">${esc(label)}<textarea name="${n}">${esc(v)}</textarea></label>`;
const people=[['','待確認']];const peopleOptions=()=>[...people,...state.members.map(m=>[m.id,travelerLabel(m)])];const eventOptions=()=>[['','未關聯'],...state.events.map(e=>[e.id,e.date.slice(5)+' '+e.title])];
function formSection(label,content,open=false){return `<details class="form-section" open><summary>${esc(label)}</summary><div class="form-section-body">${content}</div></details>`;}
// Expense reference rates: only currency and requested date leave the device.
const fxCache=new Map();let fxSequence=0,expenseSaving=false;
function expenseEventOptions(date){return [['','未關聯'],...state.events.filter(e=>e.date===date).map(e=>[e.id,(e.time?e.time+' ':'')+e.title])];}
function expenseEventFilter(){const f=$('#editor'),date=f.elements.date.value,e=f.elements.event,old=e.value;e.innerHTML=opt(expenseEventOptions(date),old);if(!expenseEventOptions(date).some(x=>x[0]===old))e.value='';$('#expense-event-status').textContent=expenseEventOptions(date).length===1?'該日尚無行程，可不關聯。':'只顯示所選日期的行程。';}
function fxStatus(t){if($('#fx-status'))$('#fx-status').textContent=t;}
function fxEditor(){return ['expense','shop'].includes(editing?.type);}
function fxPreview(){if(editing?.type==='expense'){allocationPreview();return;}if(editing?.type!=='shop')return;const f=$('#editor').elements,r=f.currency.value==='TWD'?1:Number(f.rate.value),v=Number(f.price.value)*Number(f.qty.value)*r;$('#fx-total').textContent=r>0&&Number.isFinite(v)?'小計約 '+money(Math.round(v)):'台幣小計待確認';}
function fxManual(){fxSequence++;if(fxEditor()){editing.fxInfo=null;fxStatus('手動匯率 · 將依輸入值儲存');}}
async function fetchExpenseRate(currency,date,today=localDate()){
 if(currency==='TWD')return {rate:1,date:today,source:'TWD'};
 const future=date>today,requested=date&&!future?date:'',key=currency+'|'+(requested||'latest'),cached=fxCache.get(key);
 if(cached&&Date.now()-cached.at<15*60*1000)return cached.value;
 const url=new URL('https://api.frankfurter.dev/v2/rates');url.searchParams.set('base',currency);url.searchParams.set('quotes','TWD');if(requested)url.searchParams.set('date',requested);
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8000);
 try{const r=await fetch(url.href,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('匯率服務暫不可用');const rows=await r.json(),hit=Array.isArray(rows)&&rows.find(x=>x.base===currency&&x.quote==='TWD'&&typeof x.rate==='number'&&Number.isFinite(x.rate)&&x.rate>=.000001&&x.rate<=100&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.date<=(requested||today));if(!hit)throw Error('無符合的匯率');const value={rate:hit.rate,date:hit.date,source:'Frankfurter'};if(fxCache.size>=64)fxCache.delete(fxCache.keys().next().value);fxCache.set(key,{at:Date.now(),value});return value;}finally{clearTimeout(timer)}
}
async function expenseAutoRate({clear=false}={}){if(!fxEditor())return;const mark=editing,f=$('#editor'),currency=f.elements.currency.value,date=f.elements.date.value,seq=++fxSequence;if(currency==='TWD'){syncRate();fxPreview();return;}if(clear){f.elements.rate.value='';mark.fxInfo=null;}const previous=f.elements.rate.value;fxStatus('查詢每日參考匯率…');fxPreview();try{const v=await fetchExpenseRate(currency,date);if(editing!==mark||seq!==fxSequence||f.elements.currency.value!==currency||f.elements.date.value!==date||f.elements.rate.value!==previous)return;f.elements.rate.value=String(v.rate);mark.fxInfo=v;fxStatus('Frankfurter · '+v.date+(date>localDate()?'（未來日期：最新參考值）':v.date!==date?'（最近可用資料）':''));fxPreview();}catch{if(editing===mark&&seq===fxSequence)fxStatus('查詢失敗，可重試或手動輸入匯率。');}}
// Stage the selected attachment; private cloud storage uses the existing authenticated policy.
async function expenseAttachment(file,n,target,mark){
 if(!file)return false;if(!file.size)throw Error('照片檔案為空，請重新選擇');
 if(!mediaMime[file.type]||file.size>10485760||file.type==='application/pdf'&&!cloudActive())throw Error('照片須為 JPEG、PNG、WebP（雲端另支援 PDF），最多 10 MB');
 const scope=mediaScope(),before=state,revision=cloud.revision,entry={id:C.uid(),type:'expense',target,kind:'receipt',label:file.name.slice(0,200),name:'',src:''};
 const valid=()=>editing===mark&&mediaScope()===scope&&state===before&&cloud.revision===revision&&cloudWritable();
 const img=file.type==='application/pdf'?null:await mediaDecode(file);if(!valid())throw Error('旅程已變更，請重新開啟表單');
 if(cloudActive()){entry.name='receipt-'+crypto.randomUUID()+'-image.'+mediaMime[file.type];n.media??=[];n.media.push(entry);C.validate(n);await TBCloud.storage('object/'+TB_BUCKET+'/'+toolFilePath(cloud.id,entry.name),{body:file,contentType:file.type});if(!valid())throw Error('照片已上傳，但旅程已變更；原檔可於旅遊工具查看，請重新編輯。');return true;}
 entry.src=await mediaLocalData(img);if(!valid())throw Error('旅程已變更，請重新開啟表單');n.media??=[];n.media.push(entry);C.validate(n);return false;
}
function editor(type,id='',preset={}){if(!cloudWritable()&&!(type==='new-trip'&&TBCloud.user()&&!cloud.busy&&!cloud.locked)){notify('目前為唯讀，請確認雲端權限或同步狀態');return;}const source={event:'events',expense:'expenses',shop:'shopping',task:'tasks',member:'members',budget:'members',contact:'emergencyContacts',flight:'flights',hotel:'hotels',car:'cars',repayment:'repayments',place:'places',luggage:'luggage',packing:'packing',filelink:'fileLinks'}[type];let x=source?(state[source]||[]).find(e=>e.id===id):state[type];x={...x,...preset};let title='',html='';const row=(...s)=>`<div class="form-grid">${s.join('')}</div>`;const req='required maxlength="200"';
if(type==='event'){title='行程';html=field('景點／行程名稱','title',x.title,'text',req)+coordinateTools(x)+row(select('日期','date',C.days(state),x.date||C.days(state)[day]),field('抵達時間（可留空）','time',x.time,'time'))+row(select('狀態','status',['候選','已排定','已預約','已完成','取消'],x.status||'候選'),select('分類','category',['景點','餐飲','購物','交通','住宿','其他'],x.category||'其他'))+area('備註（營業時間、停車等）','note',x.note)+formSection('交通與停留時間',row(field('停留分鐘','duration',x.duration,'number','min="0" max="1440" step="1"'),field('前往本站交通時間（分鐘，選填）','drive',x.drive,'number','min="0" max="1440" step="1"'))+row(select('前往本站交通方式','travelMode',Object.entries(C.ROAD_MODES),x.travelMode||'drive'),field('前往本站距離（km，選填）','distance',x.distance,'number','min="0" max="10000" step="0.1"'))+`<p class="mini muted">未填時間或距離時，可查詢線上道路或手動填寫；航班／渡輪請手動填寫。第一站不計入站間路線。</p><label class="field stay-manual-option"><span><input type="checkbox" name="durationManual" ${x.durationManual===true?'checked':''}> 特殊情況手動指定停留（例如跨時區航班）</span></label><p class="mini muted" id="stay-preview" role="status">停留時間依同日下一站抵達時間減本站抵達時間及下一段交通時間計算。</p>`)+formSection('地址與地圖定位',field('當地語言名稱','korean',x.korean)+field('地址','address',x.address)+field('地圖分享網址','map',x.map,'url'))+formSection('照片連結',field('照片 HTTPS 連結（選填）','photo',x.photo,'url'))}
if(type==='place'){title='收藏景點';html=field('景點名稱','title',x.title,'text',req)+coordinateTools(x)+select('分類','category',['景點','餐飲','購物','交通','住宿','其他'],x.category||'景點')+area('推薦理由／備註','note',x.note)+formSection('地址與地圖定位',field('當地語言名稱','korean',x.korean)+field('地址','address',x.address)+field('地圖分享網址','map',x.map,'url'))+formSection('停留時間與照片',field('停留分鐘','duration',x.duration,'number','min="0" max="1440" step="1"')+field('照片 HTTPS 連結','photo',x.photo,'url'))+formSection('旅客意願投票',`<p class="muted mini">紀錄各旅客意願（可由共同編輯者代填，不代表帳號驗證投票）。</p>`+state.members.map(m=>`<label><input type="checkbox" name="votes" value="${attr(m.id)}" ${(x.votes||[]).includes(m.id)?'checked':''}> ${esc(travelerLabel(m))}</label>`).join(' '))}
if(['event','place'].includes(type))html+=formSection('營業資訊與購物 DM',detailFields(x)+field('店家 DM／商品目錄網址（選填）','dmUrl',x.dmUrl,'url'));
if(['luggage','packing','filelink'].includes(type)){title=({luggage:'行李額度與重量',packing:'打包項目',filelink:'私人附件關聯'})[type];html=assistantFields(type,x);}
if(type==='expense'){title='記帳';const date=x.date||C.days(state)[day];html=field('消費項目','title',x.title,'text',req)+field('日期','date',date,'date','required')+row(select('分類','category',C.CATEGORIES,x.category||'其他'),select('付款人','payer',peopleOptions(),x.payer))+row(select('幣別','currency',C.CURRENCIES,x.currency||state.trip.currency),field('原幣金額','amount',x.amount,'number','required min="0.01" max="1000000000" step="0.01" inputmode="decimal"'))+`<div class="fx-box">${field('每 1 原幣等於多少台幣','rate',x.rate??((x.currency||state.trip.currency)!=='TWD'?'':1),'number','required min="0.000001" max="100" step="any" inputmode="decimal"')}<div class="fx-line"><small id="fx-status" role="status"></small><button type="button" id="fx-refresh" class="secondary">更新匯率</button></div><strong id="fx-total">—</strong></div>`+select('關聯當日行程','event',expenseEventOptions(date),x.event)+`<small class="mini muted" id="expense-event-status"></small>`+`<div class="expense-photo-box"><label class="field">照片／收據（選填）<input id="expense-photo" type="file" accept="image/jpeg,image/png,image/webp${cloudActive()?',application/pdf':''}"></label><small id="expense-photo-status" class="mini muted">${id?C.mediaFor(state,'expense',id).length+' 張既有附件 · ':''}可從相簿選取，儲存時一併附加</small></div>`+formSection('分攤方式與成員',select('分攤方式','method',[['equal','均分'],['weight','比例滑桿'],['amount','指定金額']],x.method||'equal')+`<div class="actions">${btn('全選','split-all')}${btn('只選成人','split-adults')}${btn('清除','split-none')}${C.families(state).filter(g=>g.name!=='未分組').map(g=>btn(g.name,'split-family',g.name)).join('')}</div><div class="stack">${state.members.map(m=>`<div class="allocation-row allocation-slider-row"><label><input type="checkbox" name="split" value="${attr(m.id)}" ${(x.split||C.activeMembers(state).map(m=>m.id)).includes(m.id)?'checked':''}> ${esc(travelerLabel(m))} ${m.inactive?'（停用）':''} ${esc(m.family||'')}</label><div class="allocation-controls"><input aria-label="${attr(travelerLabel(m))} 分攤滑桿" data-allocation-slider="${attr(m.id)}" type="range" min="1" max="10" step="1" value="1"><input aria-label="${attr(travelerLabel(m))} 分攤值" data-allocation="${attr(m.id)}" type="number" min="0" max="1000000000" step="1" value="${attr(x.allocation?.[m.id]??'')}" placeholder="分攤值"></div><small data-allocation-share="${attr(m.id)}" class="allocation-share"></small></div>`).join('')}</div><p class="mini muted" id="allocation-hint"></p>`,!!x.method&&x.method!=='equal')+`<div class="allocation-compact"><p id="allocation-summary" class="mini"></p><div class="notice" id="allocation-preview" aria-live="polite"></div></div>`+formSection('付款方式、收據與備註',select('付款方式','payment',['未指定','現金','信用卡','其他'],x.payment||'未指定')+field('收據編號／備註','receipt',x.receipt,'text','maxlength="1000"')+field('私人收據 HTTPS 連結（選填）','receiptUrl',x.receiptUrl,'url','maxlength="2000"')+area('備註','note',x.note))}
if(type==='repayment'){title='還款紀錄';html=field('實際還款日期','date',x.date||localDate(),'date','required')+select('付款方','from',peopleOptions(),x.from)+select('收款方','to',peopleOptions(),x.to)+field('實際還款金額 TWD','amount',x.amount,'number','required min="1" max="1000000000" step="1"')+area('備註／轉帳末碼（選填）','note',x.note)+`<p class="muted mini">只登錄已實際支付的款項，不增加旅遊支出。</p>`}
if(type==='shop'){title='伴手禮';html=field('商品名稱','title',x.title,'text',req)+`<p class="mini muted">${esc(x.event?eventName(x.event):x.place?(state.places||[]).find(p=>p.id===x.place)?.title||'收藏景點':'未關聯地點')}</p>`+formSection('關聯行程與地點',select('關聯行程','event',eventOptions(),x.event)+select('關聯收藏地點','place',[['','未關聯'],...(state.places||[]).map(p=>[p.id,p.title])],x.place))+select('適合／想購買的對象','audience',C.DM_AUDIENCES,x.audience||'全家')+row(field('數量','qty',x.qty??1,'number','required min="1" max="10000" step="1"'),select('幣別','currency',C.CURRENCIES,x.currency||state.trip.currency))+row(field('單價（未定填 0）','price',x.price??0,'number','required min="0" max="1000000000" step="0.01"'),select('狀態','status',['待購買','待比價','已購買','取消'],x.status||'待購買'))+field('估價／購買日期','date',x.date||state.events.find(e=>e.id===x.event)?.date||localDate(),'date','required')+`<div class="fx-box">${field('每 1 原幣等於多少台幣','rate',x.rate??((x.currency||state.trip.currency)==='TWD'?1:''),'number','min="0.000001" max="100" step="any" inputmode="decimal"')}<div class="fx-line"><small id="fx-status" role="status"></small><button type="button" id="fx-refresh" class="secondary">更新匯率</button></div><strong id="fx-total">—</strong><small class="mini muted">查無匯率可先留空，不影響購物清單。</small></div>`+select('購買人','owner',peopleOptions(),x.owner)+formSection('贈送對象、來源與備註',field('贈送／代購對象','recipient',x.recipient)+field('網路商品來源（HTTPS）','sourceUrl',x.sourceUrl,'url','maxlength="2000"')+area('備註','note',x.note))}
if(type==='task'){title='待辦事項';html=field('事項','title',x.title,'text',req)+select('準備成員','owner',[['','全家共用'],...state.members.map(m=>[m.id,travelerLabel(m)+(m.inactive?'（停用）':'')])],x.owner)+labelSelect('group',x.owner||'',x.group)+formSection('期限',field('完成期限','due',x.due,'date'))+select('完成狀態','done',[['false','未完成'],['true','已完成']],String(!!x.done))}
if(type==='hotel'||type==='car'){title=type==='hotel'?'住宿資訊':'租車資訊';html=field('名稱','name',x.name,'text',req)+coordinateTools(x)+(type==='hotel'?row(field('入住日期','checkin',x.checkin,'date'),field('退房日期','checkout',x.checkout,'date')):row(field('取車日期','pickup',x.pickup,'date'),field('還車日期','return',x.return,'date')))+formSection('地址、導航與備註',field('地址','address',x.address)+field('地圖分享網址','map',x.map,'url')+area('備註','note',x.note))}
if(type==='flight'){title='航班／交通';html=field('班號／名稱','name',x.name,'text',req)+field('日期','date',x.date||C.days(state)[day],'date')+row(field('出發地','from',x.from),field('目的地','to',x.to))+row(field('出發時間','depart',x.depart,'time'),field('抵達時間','arrive',x.arrive,'time'))+area('備註／行李','note',x.note)}
if(type==='trip'||type==='new-trip'){title=type==='trip'?'旅程設定':preset.template?'以範本建立':'建立新旅程';if(type==='new-trip')x={title:'',subtitle:'',start:localDate(),end:localDate(),country:'',currency:'TWD',nav:'google',budget:0,cover:'',lat:'',lng:'',...preset};html=field('旅程名稱','title',x.title,'text',req)+(type==='new-trip'&&TBCloud.user()?select('儲存位置','bookScope',[['cloud','私人雲端旅程'],['local','這台裝置（本機）']],navigator.onLine?'cloud':'local'):'')+(type==='new-trip'?newCoverFields():'')+field('國家／地區','country',x.country,'text','list="trip-countries" placeholder="例如，韓國或日本"')+countryChoices()+row(field('出發日期','start',x.start,'date','required'),field('返回日期','end',x.end,'date','required'))+(type==='new-trip'?row(field('成人','adults',x.adults??1,'number','required min="0" max="100" step="1"'),field('兒童','children',x.children??0,'number','required min="0" max="100" step="1"'))+select('我是誰（選填）','selfChoice',draftTravelers(x.adults??1,x.children??0),''):'')+row(select('主要消費幣別','currency',C.CURRENCIES,x.currency),select('導航','nav',[['naver','NAVER Map'],['google','Google Maps']],x.nav))+formSection('預算與其他設定',field('總預算 TWD（0 為未設定）','budget',x.budget,'number','required min="0" max="1000000000" step="1"')+field('副標題','subtitle',x.subtitle)+field('封面 HTTPS 連結（點擊開啟）','cover',x.cover,'url'))+weatherEditorFields(x);}
if(type==='member-delete'){const m=state.members.find(m=>m.id===id);if(!m||!state.members.some(x=>x.id!==id&&!x.inactive)){notify('至少保留一位使用中的成員');return;}const r=C.memberRemovalInfo(state,id),fin=r.expenses+r.repayments;title='刪除成員';html=`<div class="notice"><b>${esc(travelerLabel(m))}</b> · 此操作永久移除目前旅程的成員（將解除本人對應，登入帳號及共同編輯權限保留）。</div><p>記帳 ${r.expenses} 筆（已指定付款人 ${r.paid} 筆）、還款 ${r.repayments} 筆；購物 ${r.shopping}、待辦 ${r.tasks}、投票 ${r.votes} 筆；打包 ${r.packing}、行李額度 ${r.luggage} 筆。</p><p class="mini muted">購物與待辦解除負責人、移除投票及個人行李資料。建議先匯出 JSON 備份。</p>`+(fin?select('帳務處理方式','strategy',[['','請選擇'],...(!r.paid&&!r.repayments&&!state.expenses.some(e=>e.split.includes(id)&&((e.method||'equal')!=='equal'||e.split.length===1))?[['pending','僅未指定付款人的均分帳務：移除後重新均分']]:[]),['transfer','指定其他成員承接原有帳務（保留金額）']],'')+select('帳務承接人（選擇承接時必填）','replacement',[['','請選擇'],...C.activeMembers(state).filter(x=>x.id!==id).map(x=>[x.id,travelerLabel(x)])],''):`<input type="hidden" name="strategy" value="detach">`)+field('輸入 DELETE 確認刪除','confirmation','','text','required autocomplete="off"');}
if(type==='member'){title='成員';html=field('顯示名稱','name',x.name,'text',req)+select('類型','adult',[['true','成人'],['false','兒童']],String(x.adult!==false))+labelSelect('family','',x.family)+formSection('預算',budgetInput(x))}
if(type==='budget'){
 if(!x.id){notify('請先選擇旅遊成員');return}
 title='個人預算';html=`<div class="budget-editor"><h3>${esc(travelerLabel(x))}</h3><p>已分攤 ${money(C.memberSpending(state,id).used)}</p></div>`+budgetInput(x);
}
if(type==='contact'){
 title='緊急聯絡人';html=field('名稱','name',x.name,'text','required maxlength="100" placeholder="例如，旅遊保險海外專線"')+
  field('電話','phone',x.phone,'tel','required maxlength="36" inputmode="tel" placeholder="含國碼或當地號碼"')+
  field('備註','note',x.note,'text','maxlength="250" placeholder="服務時間、分機或所在地區"')+
  '<p class="mini muted">聯絡資料會隨旅程儲存，雲端旅伴可查看。更換國家時仍會保留。</p>';
}
editorGeoHits=[];editorGeoSeq++;clearTimeout(editorGeoTimer);editing={type,id,source,x,manualStay:type==='event'?String(x.duration??''):undefined};$('#dialog-title').textContent=type==='member-delete'?title:(type==='trip'||type==='new-trip'?title:(id?'編輯':'新增')+title);$('#fields').innerHTML=html;$('#fields').scrollTop=0;$('#form-error').textContent='';$('#dialog').showModal();if(type==='event')refreshStayEditor();syncRate();if(type==='expense'){expenseEventFilter();if(x.event&&!expenseEventOptions(x.date||C.days(state)[day]).some(e=>e[0]===x.event))$('#expense-event-status').textContent='原關聯不在此日期，儲存時將解除關聯。';if(x.rate){editing.fxInfo=x.fxSource==='Frankfurter'&&x.fxDate?{source:x.fxSource,date:x.fxDate,rate:x.rate}:null;fxStatus(x.currency==='TWD'?'台幣固定 1':editing.fxInfo?'已儲存匯率 · '+x.fxDate:'沿用已儲存匯率');}else if(!x.rate&&$('#editor').elements.currency.value!=='TWD')expenseAutoRate();}if(type==='shop'){if(x.rate){editing.fxInfo=x.fxSource==='Frankfurter'&&x.fxDate?{source:x.fxSource,date:x.fxDate,rate:x.rate}:null;fxStatus(x.currency==='TWD'?'台幣固定 1':editing.fxInfo?'已儲存匯率 · '+x.fxDate:'沿用已儲存參考匯率');}else if($('#editor').elements.currency.value!=='TWD')expenseAutoRate();}fxPreview()}
function refreshStayEditor(){
 if(editing?.type!=='event')return;
 const form=$('#editor'),f=form?.elements,info=$('#stay-preview');
 if(!f?.duration||!info)return;
 const n=C.clone(state),id=editing.id||'__preview_event__',draft={...editing.x,id,date:f.date.value,time:f.time.value,status:f.status.value,drive:f.drive.value,distance:f.distance.value,travelMode:f.travelMode.value,duration:editing.manualStay??'',durationManual:!!f.durationManual?.checked};
 if(editing.id)n.events=n.events.map(e=>e.id===id?draft:e);else n.events.push(draft);
 C.reconcileEditedLegs(state,n,id);
 const stay=C.roadPlan(n.events.filter(x=>x.date===draft.date)).stays[id];
 const auto=stay?.source==='auto',conflict=stay?.source==='conflict';
 f.duration.readOnly=!!(auto||conflict);
 f.duration.value=auto?String(stay.minutes):conflict?'':editing.manualStay??'';
 info.textContent=draft.status==='取消'?'已取消的行程不計入停留及交通。':draft.durationManual?'已選手動指定停留時間。':auto?'自動計算：下一站抵達 − 本站抵達 − 下一段交通 = '+stay.minutes+' 分鐘。':conflict?'時間衝突：抵達時間間隔小於下一段交通時間，請調整抵達時間或交通時間。':stay?.reason==='last'?'本日最後一站，請手動填寫停留分鐘。':'下一站抵達時間或交通時間未齊全，可暫時手動填寫停留分鐘。';
 info.classList?.toggle('stay-conflict',!!conflict);
}
function syncRate(){if(!fxEditor())return;const f=$('#editor'),rate=f.elements.rate,twd=f.elements.currency.value==='TWD';rate.readOnly=twd;$('#fx-refresh').disabled=twd;if(twd){fxSequence++;rate.value='1';editing.fxInfo=null;fxStatus('台幣固定 1');}}
function allocationPreview(){if(editing?.type!=='expense'||!document.querySelectorAll)return;const f=$('#editor'),els=f.elements,mode=els.method.value,selected=[...document.querySelectorAll('input[name="split"]:checked')].map(c=>c.value),inputs=[...document.querySelectorAll('[data-allocation]')],total=Math.round(Number(els.amount.value)*(els.currency.value==='TWD'?1:Number(els.rate.value)));$('#fx-total').textContent=Number(els.amount.value)>0&&Number(els.rate.value)>0&&Number.isFinite(total)?'約 '+money(total):'—';
for(const i of inputs){const enabled=mode!=='equal'&&selected.includes(i.dataset.allocation),slider=i.parentElement.querySelector('[data-allocation-slider]');i.disabled=!enabled;i.hidden=!enabled;i.min=mode==='weight'?'1':'0';i.max=mode==='weight'?'1000000':'1000000000';if(mode==='weight'&&(!i.value||Number(i.value)<1))i.value='1';slider.hidden=!enabled;slider.disabled=!enabled;slider.min=mode==='weight'?'1':'0';slider.max=String(mode==='weight'?Math.max(10,Math.min(1000000,Number(i.value)||1)):Math.max(1,Number.isFinite(total)?Math.min(1e9,total):1,Number(i.value)||0));slider.value=i.value||slider.min;}
$('#allocation-summary').textContent=selected.length+' 位分攤 · '+methodName(mode);$('#allocation-hint').textContent=mode==='weight'?'拉動滑桿調整權重（例如成人 2、兒童 1），或直接輸入數字。':mode==='amount'?'滑桿／數字設定台幣整數，各成員加總必須等於總額。':'依選取成員均分，尾數依成員順序。';for(const t of document.querySelectorAll('[data-allocation-share]'))t.textContent='';try{if(!selected.length)throw Error('請選擇成員');const e={amount:Number(els.amount.value),rate:Number(els.rate.value),currency:els.currency.value,method:mode,split:selected,allocation:Object.fromEntries(inputs.filter(i=>selected.includes(i.dataset.allocation)).map(i=>[i.dataset.allocation,i.value===''?NaN:Number(i.value)]))};if(!(e.amount>0&&e.rate>0&&e.amount*e.rate<=1e9))throw Error('請輸入有效金額及匯率');const shares=C.shares(e);$('#allocation-preview').textContent='換算 '+money(C.twd(e))+' ｜ '+Object.entries(shares).map(([id,n])=>memberName(id)+' '+fmt(n)).join('、');for(const t of document.querySelectorAll('[data-allocation-share]'))if(Object.hasOwn(shares,t.dataset.allocationShare))t.textContent=money(shares[t.dataset.allocationShare]);}catch(e){$('#allocation-preview').textContent=e.message}}


$('#editor').addEventListener('invalid',e=>{let el=e.target;while(el){if(el.tagName==='DETAILS')el.open=true;el=el.parentElement;}},true);
$('#editor').addEventListener('submit',async e=>{e.preventDefault();if(!editing||cloud.busy||expenseSaving)return;const mark=editing,{type,id,source,x}=editing;let uploadedExpensePhoto=false;const fd=new FormData(e.currentTarget),v=Object.fromEntries(fd);try{for(const k of Object.keys(v))if(typeof v[k]==='string')v[k]=v[k].trim();if(v.sourceUrl&&!C.receiptLink(v.sourceUrl))throw Error('商品來源網址須為 HTTPS');if(v.dmUrl&&!C.receiptLink(v.dmUrl))throw Error('DM 網址須為 HTTPS');if('map'in v&&v.map&&!C.safeMap(v.map))throw Error('請使用 NAVER 或 Google Maps HTTPS 分享網址');if(['event','place','trip','new-trip','hotel','car'].includes(type)&&((!!v.lat!==!!v.lng)||(v.lat&&!C.coords(v))))throw Error('定位資料不完整，請重新搜尋地點。');if(type==='event'){if(e.currentTarget.elements.duration?.readOnly)v.duration=mark.manualStay??'';if(e.currentTarget.elements.durationManual?.checked)v.durationManual=true;else if(Object.hasOwn(x,'durationManual'))v.durationManual=false;else delete v.durationManual;}if(type==='place')v.votes=fd.getAll('votes');if(type==='expense'){if(v.event&&!expenseEventOptions(v.date).some(x=>x[0]===v.event))throw Error('請選擇當日行程');v.fxSource=mark.fxInfo?.source||'manual';v.fxDate=mark.fxInfo?.date||'';v.amount=Number(v.amount);v.rate=v.currency==='TWD'?1:Number(v.rate);v.split=fd.getAll('split');if(!v.split.length)throw Error('請選擇至少一位分攤成員');v.allocation=v.method==='equal'?{}:Object.fromEntries([...document.querySelectorAll('[data-allocation]')].filter(i=>v.split.includes(i.dataset.allocation)).map(i=>[i.dataset.allocation,i.value===''?NaN:Number(i.value)]));}if(type==='repayment')v.amount=Number(v.amount);if(type==='shop'){v.qty=Number(v.qty);v.price=Number(v.price);v.rate=v.currency==='TWD'?1:v.rate===''?null:Number(v.rate);v.fxSource=v.currency==='TWD'?'TWD':mark.fxInfo?.source||'manual';v.fxDate=mark.fxInfo?.date||'';if(v.event&&v.place&&state.events.find(e=>e.id===v.event)?.sourcePlace!==v.place)throw Error('請選同一地點的行程，或只選一種關聯');}if(type==='task'){saveLabel(v,'group');v.done=v.done==='true'}
if(type==='contact'&&(!v.name||!C.dialNumber(v.phone)))throw Error('請輸入名稱與有效電話，可使用國碼、空格、括號或連字號。');
if(type==='member'||type==='budget'){
 if(type==='member')saveLabel(v,'family');
 v.budget=Number(v.budget||0);
 if(!Number.isSafeInteger(v.budget)||v.budget<0||v.budget>1e9)throw Error('請輸入 0 到 10 億的台幣整數。');
}
if(type==='packing'){v.qty=Number(v.qty);v.packed=v.packed==='true';}if(['luggage','packing','filelink'].includes(type))assistantCheck(type,v,id,x);if(type==='member-delete'){if(v.confirmation!=='DELETE')throw Error('請輸入 DELETE 確認');const n=C.clone(state);C.removeMember(n,id,{strategy:v.strategy,replacement:v.replacement});if(await commit(n)){$('#dialog').close();editing=null;notify('成員已刪除')}else $('#form-error').textContent=cloud.problem||'刪除未完成，請確認同步狀態';return;}if(type==='member')v.adult=v.adult==='true';if(type==='trip'||type==='new-trip')v.budget=Number(v.budget);if(type==='new-trip'){expenseSaving=true;$('#editor button[type=submit]').disabled=true;$('#fields').inert=true;const scope=mediaScope();const before=state;const {adults,children,selfChoice,bookScope,...trip}=v;const fresh=C.newTrip(trip,Number(adults),Number(children));if(x.template)C.applyTripTemplate(fresh,x.template);if(mark.coverPending)throw Error('封面仍在處理，請稍後再儲存');if(mark.coverError)throw Error('請重新選擇封面或移除圖片');if(mark.coverImage){const src=await mediaLocalData(mark.coverImage);if(editing!==mark||scope!==mediaScope()||state!==before)throw Error('旅程狀態已變更，請重新開啟表單');fresh.media.push({id:C.uid(),frame:newCoverCrop(),type:'cover',target:'cover',kind:'photo',label:'首頁封面',name:'',src});}C.validate(fresh);if(await createNewTrip(fresh,draftTravelerId(fresh,selfChoice),bookScope)){$('#dialog').close();editing=null;setTab('home');notify('已建立旅程')}return;}const n=C.clone(state);if(source){n[source]??=[];const item={...x,...v,id:id||C.uid()};if(type==='task'){if(item.owner||x.owner!==item.owner||v.done!==x.done)delete item.memberDone;}if(id)n[source]=n[source].map(a=>a.id===id?item:a);else n[source].push(item)}else n[type]={...n[type],...v};if(type==='event'&&id)C.reconcileEditedLegs(state,n,id);if(['hotel','car'].includes(type))C.syncLegacy(n);if(type==='trip'&&n.events.some(e=>!C.days(n).includes(e.date)))throw Error('新日期範圍不包含既有行程；請先移動或刪除範圍外行程。');C.validate(n);if(type==='expense'){fxSequence++;expenseSaving=true;$('#editor button[type=submit]').disabled=true;$('#fields').inert=true;const file=$('#expense-photo').files?.[0];if(file){$('#expense-photo-status').textContent='正在處理照片…';uploadedExpensePhoto=await expenseAttachment(file,n,id||n.expenses.at(-1).id,mark);}}if(type==='task'){prepOwner=v.owner;prepGroup=''}
if(await commit(n)){$('#dialog').close();editing=null;if(type==='event'){planAdding=false;planQuery='';render()}notify('已儲存')}else $('#form-error').textContent=cloudActive()?(cloud.problem||'雲端儲存未完成'):'儲存未完成，請確認本機儲存空間；若其他分頁已更新，請保留輸入內容、關閉表單後再編輯。'}catch(err){$('#form-error').textContent=err.message}finally{if(type==='new-trip'){expenseSaving=false;$('#editor button[type=submit]').disabled=false;$('#fields').inert=false;}if(type==='expense'){expenseSaving=false;$('#editor button[type=submit]').disabled=false;$('#fields').inert=false;if(uploadedExpensePhoto&&editing===mark)$('#form-error').textContent+='；照片原檔已上傳，若尚未連結可在旅遊工具查看。';if(editing===mark&&$('#expense-photo').files?.[0])$('#expense-photo-status').textContent='已選擇：'+$('#expense-photo').files[0].name;}}});
async function createNewTrip(n,selfId='',bookScope=''){
 if(cloud.busy||cloud.locked)return false;
 if(cloud.draft)throw Error('請先下載未儲存的草稿並確認同步狀態，再建立旅程。');
 if(bookScope==='local'||!bookScope&&!TBCloud.user()&&!cloudActive())return createLocal(n,selfId);
 if(TBCloud.user()){if(!navigator.onLine)throw Error('建立雲端旅程需要網路');cloud.busy=true;try{const r=await TBCloud.rpc('create',{data:n,traveler:selfId});cloudUse({...r,data:n});cloud.management=null;cloud.link='';day=0;try{await cloudList();await cloudManage()}catch{}return true}finally{cloud.busy=false;render()}}throw Error('請重新登入');}
function quickAdd(){if(!cloudWritable())return;if(tab==='itinerary'){fabOpen=!fabOpen;render();return;}if($('#quick-panel')){$('#quick-panel').remove();return;}$('#main').insertAdjacentHTML('afterbegin',`<div id="quick-panel" class="quick-overlay"><button class="quick-shade" data-action="quick-add" aria-label="關閉快速新增"></button><section class="quick-sheet" role="dialog" aria-label="快速新增"><div class="row"><h2>新增</h2>${btn('×','quick-add','','iconbtn','aria-label="關閉快速新增"')}</div><div class="quick-sheet-grid">${[['行程','edit-event','itinerary'],['記帳','edit-expense','expenses'],['伴手禮','edit-shop','shopping'],['景點','edit-place','places'],['待辦','edit-task','tasks'],['行李','edit-packing','assistant']].map(([t,a,k])=>`<button class="quick-choice" data-action="${a}">${svgIcon(k)}<span>${t}</span></button>`).join('')}</div></section></div>`)}
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function backup(){download('TravelBook-trip-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(state,null,2),'application/json')}
const editTypes={'edit-budget':'budget','edit-contact':'contact','edit-event':'event','edit-expense':'expense','edit-shop':'shop','edit-task':'task','edit-hotel':'hotel','edit-car':'car','edit-flight':'flight','edit-trip':'trip','edit-member':'member','edit-repayment':'repayment','edit-place':'place','edit-luggage':'luggage','edit-packing':'packing','edit-filelink':'filelink'};const deleteTypes={'delete-contact':'emergencyContacts','delete-event':'events','delete-expense':'expenses','delete-shop':'shopping','delete-task':'tasks','delete-repayment':'repayments','delete-place':'places','delete-hotel':'hotels','delete-car':'cars','delete-flight':'flights','delete-luggage':'luggage','delete-packing':'packing','delete-filelink':'fileLinks'};
document.addEventListener('click',async e=>{const b=e.target.closest('button[data-action],button[data-tab]');if(!b)return;if(b.closest('#editor')&&b.type==='submit'&&!b.dataset.action)return;e.preventDefault();if(b.dataset.action!=='switch-list')closeSwitcher();if(b.dataset.tab){if(cloud.busy)return;setTab(b.dataset.tab);return}const a=b.dataset.action,id=b.dataset.id;if(a!=='quick-add'&&b.closest('#quick-panel'))$('#quick-panel')?.remove();if(TBCloud.recoveryState?.()&&a!=='cloud-recovery-cancel')return;if(a==='switch-list'){toggleSwitcher();if($('#trip-menu').hidden===false)void refreshShelf();return}
 if(a==='help-refresh'){await hydrateEmergency(true);return}
 if(a==='save-current'){await saveCurrent();return}
 if(a==='resume-cloud'){await resumeLastTrip();await refreshShelf();return}
 if(a==='shelf-refresh'){if(!navigator.onLine){notify('連線後才能更新雲端清單。');return;}await cloudRun(cloudList);notify(cloud.notice||'已更新旅程清單');return}
 if(a==='open-current'){setTab('home');return}
 if(a==='open-local'){chooseLocal(id);return}
 if(a==='pick-template'){setTab('templates');return}
 if(a==='add-demo'||a==='reset'){await openOrCreateDemo();return}
 if(a==='remove-local-demo'){removeLocalDemo(id);return}
 if(a==='clean-local-demos'){removeLocalDemo('',true);return}
 if(a==='trip-template'||a==='new-trip'){
  if(cloud.busy||cloud.locked||cloud.draft){notify('請先確認同步及草稿狀態。');return}
  editor('new-trip','',a==='trip-template'?C.tripTemplate(id,localDate()):{});return
 }
 if(a==='travel-print'){showPoster();return}if(a==='new-cover-clear'){newCoverClear();return}if(a.startsWith('weather-')){await weatherPickerAction(a,id);return}if(a.startsWith('dm-')||a.startsWith('locphoto-')){await locationAction(a,id,b);return}if(a.startsWith('map-')){await mapStudioAction(a,id);return}if(a.startsWith('addpick-')||a==='road-day'||a==='road-disable'||a==='leg-edit'||a==='fab-toggle'){await plannerExtraAction(a,id);return}if(a.startsWith('route-')){await routeAction(a,id);return}if(a.startsWith('media-')){await mediaAction(a,id);return}if(a.startsWith('assist-')){await assistantAction(a,id);return}if(a.startsWith('tool-')){await toolAction(a,id);return}if(a.startsWith('cloud-')){await cloudAction(a,id);if(a==='cloud-open'&&tab==='home')window.scrollTo(0,0);return}if(cloud.busy&&a!=='close')return;if(cloudActive()&&(cloud.locked||(!cloudWritable()&&cloudMutations.has(a)))&&a!=='close'){notify('目前無法修改或存取雲端旅程');return}if(a==='import'&&cloudActive()&&cloud.role!=='admin'){notify('僅管理者可透過介面整份匯入');return}if(a==='prep-select'){prepOwner=id||'';prepGroup='';render();return}if(a==='prep-add'){editor('task','',{owner:prepOwner,group:prepGroup});return}if(a==='prep-template'){await buildPrepTemplate(id);return}if(a==='close'){if(cloud.busy||expenseSaving)return;$('#dialog').close();editing=null;return}if(a.startsWith('split-')){document.querySelectorAll('input[name="split"]').forEach(c=>c.checked=!state.members.find(m=>m.id===c.value)?.inactive&&(a==='split-all'||a==='split-adults'&&state.members.find(m=>m.id===c.value)?.adult||a==='split-family'&&C.labelKey(state.members.find(m=>m.id===c.value)?.family)===C.labelKey(id)));allocationPreview();return}if(a==='place-add-day'){const p=(state.places||[]).find(x=>x.id===id);if(p){const {id:_id,votes,...fields}=p;editor('event','',{...fields,sourcePlace:p.id,primaryMedia:'',date:C.days(state)[day],status:'候選',time:'',drive:'',distance:'',travelMode:'drive'});}return}if(a==='favorite-toggle'){const e=state.events.find(x=>x.id===id);if(!e||!cloudWritable()||blocked)return;const p=C.favoriteFor(state,e);if(p){if(confirm('取消全家收藏「'+p.title+'」？收藏的投票與附件關聯將移除；每日行程、記帳及商品仍保留。'))await mutate(n=>C.removeFavorite(n,p.id));}else await mutate(n=>C.addFavorite(n,id));return;}if(a==='delete-place'){const p=(state.places||[]).find(x=>x.id===id);if(p&&cloudWritable()&&!blocked&&confirm('取消全家收藏「'+p.title+'」？收藏的投票與附件關聯將移除；每日行程、記帳及商品仍保留。'))await mutate(n=>C.removeFavorite(n,id));return;}if(a==='place-save-event'){const e=state.events.find(x=>x.id===id);if(e){const {id:_id,date,time,drive,distance,travelMode,status,...fields}=e;editor('place','',{...fields,sourcePlace:'',primaryMedia:'',votes:[]});}return}if(editTypes[a]){editor(editTypes[a],id);return}if(a==='delete-event'){const ev=state.events.find(x=>x.id===id);if(ev&&cloudWritable()&&confirm('刪除「'+ev.title+'」？相關記帳與伴手禮保留，但解除行程關聯；受影響的下一段交通資料將清除，可重新查詢。'))await mutate(n=>C.deletePlannerStop(n,id));return}if(deleteTypes[a]){if(confirm('確定刪除？'+(a==='delete-event'?' 相關記帳及伴手禮將保留，但解除行程關聯。':'')))mutate(n=>a==='delete-event'?C.removeEvent(n,id):(n[deleteTypes[a]]=n[deleteTypes[a]].filter(x=>x.id!==id),a==='delete-expense'&&C.unlinkTarget(n,'expense',id),a==='delete-shop'&&C.removeMedia(n,'shop',id),a==='delete-place'&&(C.removeMedia(n,'place',id),n.shopping.forEach(x=>{if(x.place===id)x.place=''}),n.events.forEach(x=>{if(x.sourcePlace===id)x.sourcePlace=''})),['delete-hotel','delete-car'].includes(a)&&C.syncLegacy(n)));return}switch(a){case 'travel-date':travelFocusDate=id;render();break;case 'travel-done':{if(travelDone.has(id))travelDone.delete(id);else travelDone.add(id);render();break;}case 'travel-reset':if(confirm('清除本次個人行程勾選？')){travelDone.clear();render()}break;case 'travel-expense':editor('expense','',{date:travelFocusDate,currency:state.trip.currency,event:id||'',title:state.events.find(e=>e.id===id)?.title||''});break;case 'detail-open':{detailSelection={target:id,scope:detailScope()};setTab('detail');break;}case 'library-filter':libraryFilter=id;render();break;case 'library-local':if(cloudActive())await cloudAction('cloud-local','');if(!cloudActive())setTab('home');break;case 'archive-trip':if(confirm(state.trip.archived?'取消封存？':'封存旅程？資料仍可開啟及編輯。')){if(await mutate(n=>n.trip.archived=!n.trip.archived)&&cloudActive())await cloudRun(cloudList);}break;case 'copy-trip':{const title=prompt('新旅程名稱',state.trip.title+' 副本');if(title?.trim())try{if(await createNewTrip(C.copyTrip(state,title.trim())))setTab('home')}catch(e){notify(e.message)}break;}case 'toggle-member':{const m=state.members.find(m=>m.id===id);if(m&&!m.inactive&&C.activeMembers(state).length===1){notify('至少保留一位使用中的成員');break;}await mutate(n=>{const x=n.members.find(m=>m.id===id);x.inactive=!x.inactive});break;}case 'delete-member':editor('member-delete',id);break;case 'quick-add':quickAdd();break;case 'clear-expense-filter':filter='全部';expenseDay='';expenseSearch='';render();break;case 'settlement-csv':download('TravelBook-settlement.csv',C.settlementCsv(state),'text/csv;charset=utf-8');break;case 'repay-suggestion':{const [from,to]=id.split('|');const t=C.summary(state).transfers.find(t=>t.from===from&&t.to===to);if(t)editor('repayment','',t);break;}case 'plan-view':if(['auto','list','map','flow'].includes(id)){planView=id;if(id==='map'&&navigator.onLine)mapTileKey=mapConsentScope();render();window.scrollTo(0,0)}break;case 'plan-add':if(cloudWritable()){if(planAdding){planAdding=false;fabOpen=false;render()}else openAddPicker('region')}break;case 'plan-locate':if(cloudWritable()&&state.events.some(x=>x.id===id)){editor('event',id);const field=$('#geo-query');if(field){field.scrollIntoView({block:'center'});field.focus();await editorGeoSearch()}}break;case 'plan-create':await planInsert('',($('#plan-query')?.value||''));break;case 'plan-insert':await planInsert(id);break;case 'plan-custom':if(cloudWritable()){const q=($('#plan-query')?.value||$('#add-keyword')?.value||'').trim().slice(0,200);planAdding=false;fabOpen=false;render();editor('event','',{title:q,category:'景點'});}break;case 'plan-external':{const q=($('#plan-query')?.value||'').trim();if(!q){notify('請先輸入景點名稱');break}const query=q+' '+(state.trip.country||'');if(confirm('將景點搜尋文字送至外部地圖？'))window.open(state.trip.nav==='naver'?'https://map.naver.com/p/search/'+encodeURIComponent(query):'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query),'_blank','noopener,noreferrer');break;}case 'day':day=Number(id);planAdding=false;fabOpen=false;addHits=[];addCenter=null;planQuery="";mapSelected='';render();window.scrollTo(0,0);break;case 'open-day':day=Number(id);setTab('itinerary');break;case 'move-up':case 'move-down':mutate(n=>C.moveEvent(n,id,a==='move-up'?-1:1));break;case 'shop-event':editor('shop','',{event:id});break;case 'expense-event':{const ev=state.events.find(x=>x.id===id);editor('expense','',{event:id,date:ev.date,title:ev.title});break}case 'bought':mutate(n=>n.shopping.find(x=>x.id===id).status='已購買');break;case 'shop-expense':{const s=state.shopping.find(x=>x.id===id);if(!confirm('建立購物記帳？請確認尚未登錄此筆支出。'))break;editor('expense','',{title:s.title,category:'購物',event:s.event&&(!s.date||state.events.find(e=>e.id===s.event)?.date===s.date)?s.event:'',date:s.date||state.events.find(e=>e.id===s.event)?.date||C.days(state)[day],currency:s.currency,amount:s.qty*s.price,payer:s.owner,rate:s.currency==='TWD'?1:s.rate??'',fxSource:s.fxSource,fxDate:s.fxDate});break}case 'export':backup();break;case 'raw':download('TravelBook-original.json',localStorage.getItem(C.localBookKey(localBook))||'','application/json');break;case 'import':$('#import-file').click();break;case 'csv':download('TravelBook-expenses.csv',C.csv(state),'text/csv;charset=utf-8');break;case 'print':window.print();break;case 'update':if(editing||mediaSession||mediaWorking){notify('請先關閉編輯或圖片視窗，再更新網站。');break;}if(cloud.draft&&!confirm('目前有未儲存草稿，請先下載備份。確定仍要更新？'))break;try{const r=await navigator.serviceWorker?.getRegistration();if(!r){notify('需 HTTPS 或 localhost 才支援網站更新');break}await r.update();if(r.waiting){waitingWorker=r.waiting;if(confirm('發現新版，立即重新載入？'))waitingWorker.postMessage('SKIP_WAITING')}else notify('已要求檢查更新；如有新版本將提示')}catch{notify('目前無法檢查更新')}break;}});
document.addEventListener('change',async e=>{const t=e.target;if(editing?.type==='event'&&t.closest?.('#editor')){if(t.name==='duration'&&!t.readOnly)editing.manualStay=t.value;else if(['time','date','status','drive','distance','travelMode','durationManual'].includes(t.name))refreshStayEditor();}
if(t.id==='prep-group'){prepGroup=t.value;render();return}
if(t.id==='budget-owner'){budgetOwner=t.value;render();return}
if(editing&&t.closest?.('#editor')&&(t.name==='owner'&&editing.type==='task'||t.dataset?.labelType)){updatePrepFields(t);return}
if(t.id==='add-lang'){addGeneration++;addLang=t.value;addHits=[];render();}if(t.id==='expense-day'){expenseDay=t.value;render()}if(t.id==='expense-search'){expenseSearch=t.value;render()}if(t.id==='expense-filter'){filter=t.value;render()}if(t.id==='shop-filter'){shopFilter=t.value;render()}if(t.id==='dm-audience'){dmAudienceFilter=t.value;render()}if(t.id==='dm-owner'){dmOwnerFilter=t.value;render()}if(t.id==='dm-location'){dmSelect(t.value);render()}if(t.dataset.task){if(!cloudWritable()){render();return}if(!await mutate(n=>C.setPrepDone(n,t.dataset.task,t.dataset.prepOwner||'',t.checked)))render()}if(editing?.type==='expense'&&t.closest('#editor')){if(t.name==='currency'||t.name==='date'){expenseEventFilter();syncRate();expenseAutoRate({clear:true});}if(t.name==='method'){const f=$('#editor'),sel=[...f.querySelectorAll('input[name=split]:checked')].map(x=>x.value),total=Math.round(Number(f.elements.amount.value)*(f.elements.currency.value==='TWD'?1:Number(f.elements.rate.value)));for(const i of f.querySelectorAll('[data-allocation]')){const k=sel.indexOf(i.dataset.allocation);i.value=t.value==='weight'?'1':t.value==='amount'&&k>=0&&Number.isSafeInteger(total)&&total>=0?String(Math.floor(total/sel.length)+(k<total%sel.length?1:0)):'';}}if(t.id==='expense-photo'){$('#expense-photo-status').textContent=t.files?.[0]?'已選擇：'+t.files[0].name:'尚未選擇照片';}}if(editing?.type==='shop'&&t.closest('#editor')&&(t.name==='currency'||t.name==='date')){syncRate();expenseAutoRate({clear:true});}if(fxEditor())fxPreview()});
document.addEventListener('input',e=>{if(editing?.type==='event'&&e.target.closest?.('#editor')){if(e.target.name==='duration'&&!e.target.readOnly)editing.manualStay=e.target.value;else if(['time','date','status','drive','distance','travelMode','durationManual'].includes(e.target.name))refreshStayEditor();}if(['add-area','add-keyword'].includes(e.target.id)){if(e.target.id==='add-area')addArea=e.target.value;else addKeyword=e.target.value;pickerSeq++;addBusy=false;clearTimeout(pickerTimer);const q=addKeyword.trim(),out=$('#picker-results'),status=$('#picker-status'),paste=C.parsePlaceInput(q);addHits=paste?.hit?[{...paste.hit,id:'pasted-0',sourceKind:'pin'}]:paste?[]:placeLocalRows(q,addArea);if(out)out.innerHTML=pickerRows();if(status)status.textContent=addHits.length?(q?'旅程內相符地點':'收藏與旅程內地點'):'輸入名稱或按搜尋。';refreshPickerPins(addHits);if(paste?.hit&&e.inputType==='insertFromPaste'){void pickerSearch(addMode==='map'?'map':'region',false);return;}if(q.length>=2){const scope=pickerScope(),g=addGeneration;pickerTimer=setTimeout(()=>{if(planAdding&&scope===pickerScope()&&g===addGeneration)pickerSearch(addMode==='map'?'map':'region',true)},650);}}if(['geo-query','geo-area'].includes(e.target.id)){editorGeoSeq++;editorGeoHits=[];editorLocalPreview();clearTimeout(editorGeoTimer);const mark=editing;if(($('#geo-query')?.value||'').trim().length>=2)editorGeoTimer=setTimeout(()=>{if(editing===mark)editorGeoSearch(true)},850);}if(e.target.id==='plan-query'&&$('#plan-results')){planQuery=e.target.value.slice(0,200);$('#plan-results').innerHTML=planMatches(planQuery);}if(fxEditor()&&e.target.closest('#editor')){const t=e.target;if(t.name==='rate')fxManual();if(t.dataset.allocationSlider){const input=t.parentElement.querySelector('[data-allocation]');input.value=t.value;}fxPreview()}});
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;if(e.target.id==='add-keyword'||e.target.id==='add-area'){e.preventDefault();pickerSearch(addMode==='map'?'map':'region',false,true);}else if(e.target.id==='geo-query'||e.target.id==='geo-area'){e.preventDefault();editorGeoSearch(false,true);}else if(e.target.id==='map-pin-name'){e.preventDefault();void saveCustomMapPin();}});
$('#import-file').addEventListener('change',async e=>{const f=e.target.files[0],mode=cloud.id,rev=cloud.revision,book=localBook;e.target.value='';if(!f||!cloudWritable()||mode&&cloud.role!=='admin')return;try{if(f.size>10*1024*1024)throw Error('備份超過 10 MB');const n=C.upgrade(JSON.parse(await f.text()));if(mode!==cloud.id||book!==localBook||rev!==cloud.revision||!cloudWritable()||mode&&cloud.role!=='admin')throw Error('旅程或版本已改變，請重新匯入');if(!mode){if(createLocal(n)){setTab('home');notify('已匯入為新的本機旅程')}return}if(confirm('匯入會取代目前雲端旅程的內容，所有成員都會受影響。確定？')){if(!blocked)backup();if(await commit(n,{recover:true}))notify('已匯入備份')}}catch(err){notify('匯入失敗：'+err.message)}});
window.addEventListener('online',render);
function rememberVisibleBook(){
 if(hasOpenBook()&&!TBCloud.recoveryState?.()&&!inviteToken&&(cloudActive()||C.localIds(localStorage).includes(localBook)))rememberTrip(cloudActive()?'cloud':'local',cloud.id||localBook);
}
window.addEventListener('pagehide',rememberVisibleBook);
document.addEventListener('visibilitychange',()=>{if(document.hidden)rememberVisibleBook();});
window.addEventListener('offline',render);
window.addEventListener('online',()=>{helpFailures.clear();void hydrateEmergency()});
window.addEventListener('storage',e=>{
 if(e.key===null||e.key===C.localBookKey(localBook)||e.key===localSelfKey()){
  refreshLocalSnapshot(true);
 }else if((e.key===C.KEY||e.key?.startsWith(C.BOOK_PREFIX))&&!editing&&!mediaSession&&!mediaWorking&&!cloud.busy){
  if(['library','templates','settings'].includes(tab))render();
  else if($('#trip-menu')?.hidden===false)fillSwitcher();
 }
});
function refreshLocalSnapshot(force=false){
 if(editing||mediaSession||mediaWorking||cloud.busy||restoring)return;
 const r=C.load(localStorage,localBook);
 if(initial.raw!=null&&r.raw===null&&!r.error){afterLocalRemoval();return}
 if(cloudActive()||resumeTarget||cloud.locked){if(force===true&&tab==='library')render();return}
 if(force===true||r.raw!==initial.raw||r.error!==initial.error){initial=r;state=r.data;blocked=!!r.error;render()}
}
window.addEventListener('focus',()=>refreshLocalSnapshot());$('#dialog').addEventListener('close',()=>{editing=null;refreshLocalSnapshot();scheduleSmartRoad()});$('#media-dialog').addEventListener('close',scheduleSmartRoad);window.addEventListener('focus',()=>{if(hasOpenBook()){scheduleSmartRoad();hydrateCoverWeather()}});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&hasOpenBook()){scheduleSmartRoad();hydrateCoverWeather()}});render();cloudInit();if('serviceWorker'in navigator&&location.protocol!=='file:'){let refreshing=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(waitingWorker&&!refreshing){if(editing||mediaSession||mediaWorking||cloud.busy){notify('新版已啟用，請先保留草稿，再重新開啟網站。');return}refreshing=true;location.reload()}});navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>{if(r.waiting)waitingWorker=r.waiting;r.addEventListener('updatefound',()=>{const w=r.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)notify('新版已下載，請到設定檢查網站更新')})})}).catch(()=>notify('離線快取無法啟用'))}

function creationChoices(){
 return `<div class="book-choices">
  <button class="book-choice is-new" data-action="new-trip"><span class="book-symbol">${sketch("library")}</span><span><b>建立新旅程</b><small>自己安排日期、成員與行程</small></span><span aria-hidden="true">›</span></button>
  <button class="book-choice" data-action="pick-template"><span class="book-symbol">${sketch("tools")}</span><span><b>以範本建立</b><small>選一種旅行方式，再調整細節</small></span><span aria-hidden="true">›</span></button>
 </div>`;
}
function tripTemplates(){
 const demos=demoBooks();
 const choices=[['family','家庭自由行','5 天 · 家庭準備清單'],['japan','日本自由行','4 天 · JPY'],['korea','韓國自由行','5 天 · KRW'],['weekend','國內小旅行','2 天 · TWD']];
 return page('以範本建立','選擇範本後，可先修改日期、人數與幣別。',go('返回','library'))+
 `<div class="library-grid">${choices.map(([id,t,d])=>`<button class="card template-card" data-action="trip-template" data-id="${id}"><span>${sketch(({family:'library',japan:'travel',korea:'album',weekend:'ontrip'})[id])}</span><b>${t}</b><small>${d}</small></button>`).join('')}</div>
 <div class="card sample-book"><span class="sample-photo">${journalScene(0)}</span><div><b>濟州島示範旅程</b><p class="mini muted">${demos.length?'本機已有示範旅程，開啟後可接續使用。可在「我的旅程」移除。':'含 5 天行程、記帳與行前準備，儲存在這台裝置。'}</p></div><div class="actions">${demoActions(false,demos)}</div></div>`;
}
function welcomePage(){
 return `<section class="book-welcome">
 <div class="book-paint" aria-hidden="true">
  <div class="souvenir-view">${journalScene(0)}<span class="tape"></span></div>
  <div class="snapshot">${journalScene(5)}<i>Jeju</i></div>
  <img class="travel-bear" src="assets/companion.webp" alt="">${planeTrail()}
  <span class="trip-stamp">Bon voyage!</span></div>
 <div class="book-intro">
 <h1>下一站，去哪裡？</h1>
 <p>和旅伴一起排行程、記帳，收藏沿途的照片。</p>
 ${creationChoices()}
 <button class="sample-link" data-action="add-demo" title="在這台裝置建立或開啟示範旅程"><span class="small-preview">${journalScene(4)}</span><span>先逛逛濟州島</span><small>5 天 4 夜 · 本機 Demo</small><span aria-hidden="true">›</span></button>
 <div class="book-alternate">${TBCloud.user()?go('我的雲端旅程','cloud'):go('登入或註冊','cloud')}<i aria-hidden="true"></i>${btn('匯入本機備份','import')}</div>
 </div></section>`;
}
function tripLibrary(){
 const u=TBCloud.user(),opened=hasOpenBook(),rows=currentTripRows();
 return page('我的旅程','選擇旅程，或從這裡開始規劃',u?btn('更新清單','shelf-refresh'):go('登入','cloud'))+
 (opened?`<section class="card library-current"><div class="row wrap"><div><small>目前旅程 · ${cloudActive()?'雲端':'本機'}</small><h2>${esc(state.trip.title)}</h2><p class="mini muted">${esc(state.trip.start)} ～ ${esc(state.trip.end)}</p></div>${go('繼續規劃','home')}</div><div class="actions">${cloudWritable()?btn('快速複製','copy-trip'):''}${go('設定','settings')}</div></section>`:'')+
 creationChoices()+
 (u?`<div class="actions book-filters">${[['all','全部雲端'],['active','規劃中'],['archived','已封存']].map(([v,t])=>btn(t,'library-filter',v,libraryFilter===v?'primary':'secondary')).join('')}</div>`:'')+
 (rows?`<div class="card shelf-list">${rows}</div>`:'')+
 `<div class="actions book-links">${!cloudActive()?btn('匯入本機備份','import'):''}${go('帳號、權限與回收筒','cloud')}</div>`;
}
function noTripSettings(){
 return page('設定與備份','裝置設定')+
 `<section class="card stack"><label class="field">外觀<select id="appearance-mode">${opt([['system','隨系統'],['light','日間'],['dark','夜間']],themePreference())}</select></label>
 <div class="actions">${go('我的旅程','library')}${go('共同編輯','cloud')}${btn('匯入本機備份','import')}${blocked?btn('匯出原始備份','raw'):''}</div>
 <div class="row wrap"><b>TravelBook V${esc(C.VERSION)}</b>${btn('檢查網站更新','update')}</div></section>`;
}
function renderBooks(){
 if(TBCloud.recoveryState?.()||cloud.locked)tab='cloud';
 const waiting=!!resumeTarget;
 const open=hasOpenBook();
 if(!open&&!['templates','library','cloud','settings','home'].includes(tab))tab='home';
 const title=open?state.trip.title:restoring?'載入旅程中…':'選擇旅程';
 const sw=$('#trip-switch');
 sw.innerHTML=`<span>${esc(title)}</span><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>`;
 sw.title=title;sw.setAttribute?.('aria-label',open?'切換旅程，目前為'+title:'選擇旅程');
 sw.disabled=!!TBCloud.recoveryState?.()||restoring;
 if($('#trip-menu')?.hidden===false)fillSwitcher();else closeSwitcher();
 document.body?.classList?.toggle('without-book',!open);
 $('#quick-top').disabled=!open||!cloudWritable()||!!TBCloud.recoveryState?.();
 $('#side-trip-name').textContent=title;
 $('#side-trip-dates').textContent=open?state.trip.start+' ～ '+state.trip.end:'';
 updateSaveControl();
 if(open&&!TBCloud.recoveryState?.())return false;
 $('#net').textContent=TBCloud.user()?'已登入':'本機模式';
 $('#main').setAttribute?.('data-page',tab);
 let content='';
 if(tab==='cloud')content=cloudPanel();
 else if(tab==='settings')content=noTripSettings();
 else if(tab==='templates')content=tripTemplates();
 else if(waiting&&tab==='home')content=`<section class="card book-loading" role="status">${svgIcon('cloud')}<h1>${restoring?'正在開啟上次的旅程':'上次的雲端旅程尚未開啟'}</h1><p>${esc(resumeMessage||'正在確認帳號及雲端版本…')}</p>${restoring?'':`<div class="actions">${btn('再試一次','resume-cloud','','primary')}${go('選擇其他旅程','library')}${go('帳號設定','cloud')}</div>`}</section>`;
 else if(tab==='library'||TBCloud.user()&&cloud.list.length||blocked)content=tripLibrary();
 else content=welcomePage();
 $('#main').innerHTML=(blocked&&tab!=='cloud'?`<div class="notice">${esc(initial.error)} ${go('前往設定','settings')}</div>`:'')+content;
 return true;
}


function detailScope(){return JSON.stringify([mediaScope(),state.trip.title,state.trip.start]);}
function placeDetailPage(){const [type,id]=(detailSelection?.target||'').split('|'),x=detailSelection?.scope===detailScope()?locRecord(type,id):null;if(!x)return page('景點詳情','請從行程或收藏選擇景點')+go('返回行程','itinerary');return page('景點詳情',x.korean||x.category||'',go('返回'+(type==='place'?'收藏':'行程'),type==='place'?'places':'itinerary'))+`<section class="card place-detail"><div class="record-heading">${placeHeading(type,x)}</div>${locationPreview(type,x,true)}<div class="actions">${mapButtons(x)}${cloudWritable()?btn('編輯',type==='event'?'edit-event':'edit-place',id):''}${locationDMButton(type,x)}</div><p>${esc(x.note||'尚未填寫介紹')}</p>${x.address?`<p><b>地址</b> ${esc(x.address)}</p>`:''}${detailPanel(x)}${mediaGallery(type,id)}${attachmentButton(type,id)}</section>`;}

function dmProductPhoto(e){const m=mediaItems('shop',e.id).find(m=>m.kind==='photo'&&!m.name?.endsWith('.pdf'));return m?`<button class="dm-cover" data-action="media-view" data-id="${attr(m.id)}" aria-label="查看商品圖片">${mediaImage(m)}</button>`:`<div class="dm-cover empty-photo">${sketch("shopping")}<span>尚無商品圖片</span></div>`;}

function onTripPage(){const scope=JSON.stringify([mediaScope(),state.trip.title,state.trip.start,state.trip.end]);if(scope!==travelFocusScope){travelFocusScope=scope;travelFocusDate='';travelDone=new Set();}const dates=C.days(state),today=localDate(),actual=dates.includes(today);if(!dates.includes(travelFocusDate))travelFocusDate=actual?today:dates[0];const d=travelFocusDate,rows=state.events.filter(e=>e.date===d&&e.status!=='取消'),next=rows.find(e=>!travelDone.has(e.id));return page('旅途中',actual&&d===today?'今天的旅行':'預覽指定日期 · 不代表今日實際行程',go('返回規劃','itinerary'))+`<details class="ontrip-help"><summary>緊急資訊 · 當地電話與自訂聯絡人</summary>${emergencyPanel()}</details><div class="travel-day-select date-tabs">${dates.map((x,i)=>`<button class="${d===x?'active':'secondary'}" data-action="travel-date" data-id="${attr(x)}" aria-pressed="${d===x}"><small>DAY ${i+1}</small><strong>${esc(x.slice(5).replace('-','/'))}</strong></button>`).join('')}</div><section class="card travel-focus"><small>${esc(d)} · ${esc(state.trip.dayLabels?.[d]||'每日行程')}</small><h2>${next?'下一站：'+esc(next.title):rows.length?'本日行程已勾選完成':'尚未安排景點'}</h2>${next?`<p>${esc(next.time||'時間待定')} · ${esc(next.status)} ${esc(next.address||next.korean||'')}</p><div class="actions travel-big">${mapButtons(next)}${locationDMButton('event',next)}${cloudWritable()?btn('快速記帳','travel-expense',next.id):''}${btn('✓ 完成此站','travel-done',next.id,'primary')}</div>`:''}<p class="mini muted">進度 ${rows.filter(e=>travelDone.has(e.id)).length}/${rows.length} · 個人暫存勾選，重新載入會重置，不改變共享行程。</p></section><div class="actions travel-big">${cloudWritable()?btn('＋ 快速記帳','travel-expense','','primary'):''}${go('伴手禮','shopping')}${go('離線小冊','tools')}${go('交通住宿','travel')}</div><h2>本日行程</h2><div class="stack">${rows.map(e=>`<div class="card travel-stop"><div class="row"><div><small>${esc(e.time||'待定')} · ${esc(e.status)}</small>${placeHeading('event',e)}</div>${btn(travelDone.has(e.id)?'已完成 ✓':'完成','travel-done',e.id,travelDone.has(e.id)?'secondary':'primary')}</div><div class="actions">${recordNavigation(e)}</div></div>`).join('')||empty('尚無行程')}</div>${btn('重置個人勾選','travel-reset')}<p class="mini muted">雲端離線維持原有唯讀限制；請出發前下載離線小冊。</p>`;}

// V1.4.1: floating entry and explicitly requested free public place discovery.
function pickerScope(){return JSON.stringify([mediaScope(),state.trip.title,state.trip.start,state.trip.end,C.days(state)[day]]);}
function openAddPicker(mode){if(!cloudWritable())return;clearTimeout(pickerTimer);mapFocusOverride=null;mapCustomDraft=null;addGeneration++;fabOpen=false;planAdding=true;addMode=mode;addScope=pickerScope();addArea=state.trip.country||'';addHits=mode==='favorites'?[]:placeLocalRows('',addArea);addKeyword='';planQuery='';if(mode==='map'&&navigator.onLine)mapTileKey=mapConsentScope();const r=state.events.filter(e=>e.date===C.days(state)[day]&&C.coords(e)).at(-1)||state.trip;addCenter=C.coords(r)?{lat:String(r.lat),lng:String(r.lng)}:null;mapViewKey='';mapViewState=null;render();if(mode==='favorites')$('#plan-query')?.focus();else if(mode==='region')$('#add-keyword')?.focus();}
function plannerFloating(){return `<div class="planner-fab">${fabOpen?`<button class="fab-shade" data-action="fab-toggle" aria-label="關閉新增選單"></button><div class="fab-menu" role="group" aria-label="新增景點"><b>新增景點</b>${btn('⌕ 搜尋地點','addpick-open','region','primary')}${btn('⌖ 從地圖選擇','addpick-open','map')}${btn('♡ 從收藏選擇','addpick-open','favorites')}</div>`:''}${btn(fabOpen?'×':'＋','fab-toggle','','fab-main',`aria-label="${fabOpen?'關閉新增選單':'新增景點選單'}" aria-expanded="${fabOpen}"`)}</div>`;}
let pickerTimer=null,pickerSeq=0,mapCustomDraft=null;
function activeCustomMapPin(){return mapCustomDraft&&mapCustomDraft.scope===pickerScope()&&mapCustomDraft.generation===addGeneration&&planAdding&&addMode==='map'?mapCustomDraft:null;}
function pickerCustomPanel(){const p=activeCustomMapPin();return '<div id="picker-custom-panel">'+(p?`<section class="custom-map-card" aria-label="自訂地點"><b>新增自訂圖釘</b><small class="muted">${esc(p.lat+', '+p.lng)} · 自選位置</small><label class="field">地點名稱<input id="map-pin-name" maxlength="200" value="${attr(p.name||'')}" placeholder="例如：民宿停車場入口" autocomplete="off"></label><div class="actions">${btn('取消','addpick-custom-cancel')}${btn('＋ 加入行程','addpick-custom-save','','primary')}</div></section>`:'')+'</div>';}
function showCustomMapPin(ll){
 if(!planAdding||addMode!=='map'||addScope!==pickerScope()||!cloudWritable()||!liveMapReady||!ll)return;
 const lat=String(Number(Number(ll.lat).toFixed(7))),lng=String(Number((((Number(ll.lng)+540)%360)-180).toFixed(7)));
 if(!Number.isFinite(Number(ll.lat))||!Number.isFinite(Number(ll.lng))||!C.coords({lat,lng}))return;
 mapCustomDraft={lat,lng,name:'',scope:pickerScope(),generation:addGeneration};addCenter={lat,lng};
 renderLivePins();const old=$('#picker-custom-panel');if(old)old.outerHTML=pickerCustomPanel();
 const name=$('#map-pin-name');if(name){name.focus({preventScroll:true});name.scrollIntoView({block:'nearest',behavior:'smooth'});}
 if($('#live-map-status'))$('#live-map-status').textContent='已放置自訂圖釘，輸入名稱後加入。';
}
function cancelCustomMapPin(){mapCustomDraft=null;const old=$('#picker-custom-panel');if(old)old.outerHTML=pickerCustomPanel();renderLivePins();if($('#live-map-status'))$('#live-map-status').textContent='';}
async function saveCustomMapPin(){
 const p=activeCustomMapPin(),name=($('#map-pin-name')?.value||'').trim();if(!p||!cloudWritable())return;
 if(!name||name.length>200){notify('請輸入地點名稱（最多 200 字）');$('#map-pin-name')?.focus();return;}
 p.name=name;const ok=await planInsert('',name,{lat:p.lat,lng:p.lng,category:'景點'});if(ok)mapCustomDraft=null;
}
function focusPastedMap(hit){
 if(!hit||!C.coords(hit)||!planAdding||!cloudWritable()||addScope!==pickerScope()||!navigator.onLine)return false;
 if(addMode==='map'&&mapOnline()&&liveMapReady&&liveMap){refreshPickerPins(addHits);liveMap.jumpTo({center:[Number(hit.lng),Number(hit.lat)],zoom:15});return true;}
 addMode='map';mapTileKey=mapConsentScope();addCenter={lat:hit.lat,lng:hit.lng};mapFocusOverride={center:[Number(hit.lng),Number(hit.lat)],zoom:15};render();return true;
}
function pickerFields(){return `<div class="place-search-bar"><label class="field"><span class="sr-only">搜尋地點</span><input id="add-keyword" type="search" value="${attr(addKeyword)}" maxlength="4096" placeholder="景點、店名、地址或地圖連結"></label>${btn('搜尋','addpick-search',addMode==='map'?'map':'region','primary')}</div><label class="field place-search-area"><span>區域</span><input id="add-area" value="${attr(addArea)}" maxlength="100" placeholder="例如：濟州、台北"></label><div class="place-search-chips" aria-label="快速搜尋">${['咖啡廳','餐廳','住宿','超市','機場'].map(q=>btn(q,'addpick-chip',q,'secondary')).join('')}</div><small class="mini muted">支援中英當地名稱、網址及座標；按 Enter 可查備援。請勿搜尋私人地址。</small>`;}
function pickerRows(){const date=C.days(state)[day];return addHits.map(h=>`<div class="plan-result photon-result ${h.sourceKind==='places'?'lookup-favorite':''}"><div class="lookup-main"><b>${esc(h.title)}</b>${placeExplanation(h)}</div><div class="actions lookup-actions">${C.coords(h)?btn('地圖','addpick-focus',h.id,'secondary'):''}${C.alreadyScheduled(state,date,h)?tag('已加入'):btn(h.camera?'確認並加入':'＋ 加入','addpick-insert',h.id,'primary')}</div></div>`).join('');}
function pickerMap(){const anchor=addCenter?{id:'picker-center',title:'選擇區域中心',...addCenter,travelMode:'other'}:null;const rows=anchor?[anchor,...addHits]:addHits;return `<div class="picker-map">${actualMapCanvas(rows,mapOnline())||'<p class="mini muted">目前無網路或地圖尚未開啟。</p>'}</div><div class="actions">${btn(mapOnline()?'關閉地圖':'載入實際地圖','map-tiles')}${mapOnline()?btn('優先搜尋此區域','addpick-search','map','primary')+btn('加入地圖中心位置','addpick-center'):''}</div><p class="mini muted">直接點擊或長按地圖放置自訂圖釘；拖曳移動地圖不會新增。也可加入目前地圖中心。</p>${pickerCustomPanel()}`;}
function plannerAddSheet(){if(addScope!==pickerScope())return '';return `<div class="add-overlay" role="presentation"><section class="add-sheet card" role="dialog" aria-label="加入本日景點"><div class="row"><h2>加入本日景點</h2>${btn('×','addpick-close','','secondary','aria-label="關閉新增景點"')}</div><div class="actions add-tabs">${[['region','搜尋地點'],['map','地圖選擇'],['favorites','我的收藏']].map(([v,t])=>btn(t,'addpick-open',v,v===addMode?'primary':'secondary')).join('')}</div>${addMode==='favorites'?planAddPanel():`${pickerFields()}${addMode==='map'?pickerMap():''}<p id="picker-status" class="mini muted" role="status">${addBusy?'搜尋中…':addHits.length&&!addKeyword?'收藏與旅程內地點':''}</p><div id="picker-results" class="stack">${pickerRows()}</div><div class="actions">${btn('手動新增名稱','plan-custom')}</div><p class="mini muted">找不到地點？可改貼地址、座標或選地圖。</p>`}</section></div>`;}
function currentPickerCenter(){if(!liveMap)return addCenter;const c=liveMap.getCenter(),lat=String(c.lat),lng=String(((c.lng+540)%360)-180);return C.coords({lat,lng})?{lat,lng}:null;}
async function pickerSearch(mode,automatic=false,forceBackup=false){clearTimeout(pickerTimer);if(!cloudWritable()||!planAdding||addScope!==pickerScope())return;const area=($('#add-area')?.value||'').trim().slice(0,100),q=($('#add-keyword')?.value||'').trim().slice(0,4096),center=mode==='map'?currentPickerCenter():null,status=$('#picker-status'),scope=addScope,kind=addMode,generation=addGeneration,seq=++pickerSeq;const valid=()=>planAdding&&scope===pickerScope()&&addScope===scope&&addMode===kind&&generation===addGeneration&&seq===pickerSeq&&cloudWritable()&&($('#add-area')?.value||'').trim()===area&&($('#add-keyword')?.value||'').trim()===q;if(!status)return;if(!q){addHits=placeLocalRows('',area);status.textContent=addHits.length?'收藏與旅程內地點':'請輸入景點、地址或類型名稱。';$('#picker-results').innerHTML=pickerRows();return}addArea=area;addKeyword=q;addBusy=true;const pasted=C.parsePlaceInput(q);addHits=pasted?(pasted.hit?[{...pasted.hit,id:'pasted-0',sourceKind:'pin'}]:[]):placeLocalRows(q,area);status.textContent=addHits.length?'已找到旅程內地點 · 查詢公開地圖中…':'搜尋中…';
 const out=$('#picker-results');out.innerHTML=pickerRows();
 try{
  const {rows,info,links}=await placesForQuery(q,area,center,valid,automatic,false,forceBackup);
  if(!valid())return;
  addHits=rows;
  status.textContent=(rows.length?rows.length+' 筆地點 · 選擇即可加入　':'')+info;
  out.innerHTML=pickerRows()+links;
  if(kind==='map'&&liveMap)refreshPickerPins(rows,!automatic);
  if(pasted?.hit&&!automatic){focusPastedMap(rows[0]);const next=$('#picker-status');if(next)next.textContent=pasted.warning||'已定位 · 核對圖釘後加入';const results=$('#picker-results');if(results)results.innerHTML=pickerRows()+links;}
 }finally{if(seq===pickerSeq)addBusy=false;}
}
async function calculateDayRoad(automatic=false){if(autoRoadBusy||routeBusy||!cloudWritable()||blocked||!navigator.onLine||editing||planAdding)return;const scope=pickerScope(),date=C.days(state)[day],baseState=state,rev=cloud.revision,legs=C.pendingRoadLegs(state.events.filter(e=>e.date===date)).slice(0,8);if(!legs.length){if(!automatic)notify('沒有待查詢道路的站間路線；請先定位景點或確認交通方式。');return}if(!automatic&&!smartRoadEnabled()){if(!confirm('啟用此旅程自動道路查詢？相鄰公開景點座標將送至免費 FOSSGIS / OSRM。請勿用於私人住址。非即時交通，可隨時停用。'))return;smartRoadSet(true);}if(!smartRoadEnabled())return;const key=smartRoadKey(),countKey=key+'|'+date,valid=()=>scope===pickerScope()&&state===baseState&&cloud.revision===rev&&cloudWritable()&&['itinerary','mapstudio'].includes(tab)&&!editing&&!planAdding&&!document.querySelector?.('dialog[open]')&&!document.hidden&&navigator.onLine&&smartRoadEnabled();if(!valid())return;autoRoadBusy=true;render();const results=[];let failed=false;try{for(const l of legs){if(!valid()||(automatic&&(smartRoadCounts.get(countKey)||0)>=24))break;const wait=Math.max(0,1250-(Date.now()-routeLast));if(wait)await new Promise(r=>setTimeout(r,wait));if(!valid())break;try{const base='https://routing.openstreetmap.de/routed-'+(l.mode==='walk'?'foot':'car')+'/route/v1/driving/';const path=[l.from,l.to].map(x=>Number(x.lng)+','+Number(x.lat)).join(';');smartRoadCounts.set(countKey,(smartRoadCounts.get(countKey)||0)+1);const data=await routeJSON(base+path+'?overview=simplified&geometries=geojson&steps=false');results.push([l.to.id,C.decodeRoad(data,l.from,l.to,l.mode)]);}catch{failed=true;break;}}if(!valid())return;if(failed)smartRoadFailures.set(key,Date.now());if(results.length){const ok=await mutate(n=>{for(const [id,r] of results){const e=n.events.find(x=>x.id===id);if(e)e.roadResult=r;}});if(!ok)smartRoadFailures.set(key,Date.now());if(ok&&!automatic)notify(`已更新 ${results.length} 段道路${failed?'；其餘待補':''}`);}else if(failed)notify('道路服務未取得結果，維持待補；可稍後重試。');}finally{autoRoadBusy=false;if(['itinerary','mapstudio'].includes(tab)&&!editing&&!planAdding)render();}}

async function plannerExtraAction(a,id){if(blocked||!cloudWritable())return;if(a==='fab-toggle'){fabOpen=!fabOpen;render();return}if(a==='road-disable'){smartRoadSet(false);render();return}if(a==='road-day'){if(!smartRoadEnabled()){if(!confirm('啟用此旅程自動道路？將公開景點座標送至 FOSSGIS / OSRM，可隨時停用。'))return;smartRoadSet(true);}smartRoadFailures.delete(smartRoadKey());await calculateDayRoad();render();return}if(a==='leg-edit'){const e=state.events.find(x=>x.id===id);if(!e)return;editor('event',id);const f=$('#editor [name=travelMode]');if(f){const d=f.closest('details');if(d)d.open=true;f.focus();f.scrollIntoView({block:'center'});}return}if(a==='addpick-open'){if(['map','region','favorites'].includes(id))openAddPicker(id);return}if(a==='addpick-close'){mapCustomDraft=null;addGeneration++;planAdding=false;fabOpen=false;addHits=[];render();return}if(!planAdding||addScope!==pickerScope())return;if(a==='addpick-custom-save'){await saveCustomMapPin();return}if(a==='addpick-custom-cancel'){cancelCustomMapPin();return}if(a==='addpick-keep-link'){
 const map=C.safeMap(($('#add-keyword')?.value||'').trim());
 if(map&&map.length<=2000){planAdding=false;fabOpen=false;render();editor('event','',{map,category:'景點'});}
 return;
}if(a==='addpick-chip'){if(!['咖啡廳','餐廳','住宿','超市','機場'].includes(id))return;$('#add-keyword').value=id;await pickerSearch(addMode==='map'?'map':'region');return}if(a==='addpick-paste-name'){const p=C.parsePlaceInput(($('#add-keyword')?.value||'').trim());if(p?.lookup===id){$('#add-keyword').value=id;await pickerSearch(addMode==='map'?'map':'region');}return}if(a==='addpick-search'){await pickerSearch(id);return}if(a==='addpick-focus'){const h=addHits.find(x=>x.id===id);if(h){addCenter=h;mapTileKey=mapConsentScope();if(addMode==='map'&&liveMapReady&&liveMap){liveMap.jumpTo({center:[Number(h.lng),Number(h.lat)],zoom:15});}else{addMode='map';mapFocusOverride={center:[Number(h.lng),Number(h.lat)],zoom:15};render();}}return}if(a==='addpick-insert'){const h=addHits.find(x=>x.id===id);if(h){
 if(h.favoriteId){await planInsert(h.favoriteId);return}
 if(h.camera&&!confirm('這是地圖畫面中心，不一定是店家入口。確認要使用此座標？'))return;
 const name=h.pin&&h.title===h.lat+', '+h.lng?prompt('為這個位置命名',''):h.title;
 if(name?.trim()){
  const item=h.sourceKind==='events'?state.events.find(x=>x.id===h.localId):h.sourceKind==='hotels'?state.hotels.find(x=>x.id===h.localId):h.sourceKind==='cars'?state.cars.find(x=>x.id===h.localId):null;
  const detail=item?Object.fromEntries(['duration','note','hours','admission','parking','official','tips','dmUrl'].filter(k=>typeof item[k]==='string').map(k=>[k,item[k]])):{};
  await planInsert('',name,{...detail,lat:h.lat||'',lng:h.lng||'',address:h.address||'',korean:h.korean||'',category:h.category||'景點',map:C.safeMap(h.map||item?.map||'')||''});
 }
}return}if(a==='addpick-center'){const p=liveMapReady?currentPickerCenter():null;if(!p){notify('請先開啟地圖');return}showCustomMapPin(p);return}}

$('#editor').addEventListener('click',e=>{if(e.target.id==='fx-refresh')expenseAutoRate();});
$('#dialog').addEventListener('cancel',e=>{if(expenseSaving)e.preventDefault();else editing=null;});

// Appearance, draft cover, and dedicated weather picker controls.
document.addEventListener('change',e=>{const t=e.target;if(t.id==='appearance-mode')setTheme(t.value);if(t.id==='new-cover-input')newCoverSelect(t);if(t.name==='country'&&['trip','new-trip'].includes(editing?.type))weatherCountryChanged(t.value);});
document.addEventListener('input',e=>{if(['weather-city-query'].includes(e.target.id))weatherEditorInvalidate();if(e.target.id==='weather-tool-query')weatherToolInvalidate();});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&['weather-city-query','weather-tool-query'].includes(e.target.id)){e.preventDefault();if(e.target.id==='weather-city-query')weatherEditorSearch();else weatherToolSearch();}});
