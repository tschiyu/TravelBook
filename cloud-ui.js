'use strict';
// Cloud state is deliberately separate from the existing local backup. No cloud document is written to localStorage.
let cloud={identity:null,id:'',revision:0,role:'',busy:false,stale:false,problem:'',list:[],management:null,link:'',notice:'',locked:false,draft:null,trash:[],history:[],historyLoaded:false};
const roleName=r=>({admin:'管理者',editor:'編輯者',viewer:'瀏覽者'}[r]||r);
let inviteToken='';try{const h=new URLSearchParams(location.hash.slice(1));const t=h.get('invite');if(t&&/^[a-f0-9]{64}$/.test(t))sessionStorage.setItem('tb.pendingInvite',t);inviteToken=sessionStorage.getItem('tb.pendingInvite')||'';if(location.hash)history.replaceState(null,'',location.pathname+location.search)}catch{}
const cloudActive=()=>!!cloud.id;
const cloudWritable=()=>!cloud.busy&&(!cloudActive()||(!cloud.locked&&!cloud.stale&&!cloud.busy&&navigator.onLine&&['admin','editor'].includes(cloud.role)));
const cloudMutations=new Set(['favorite-toggle','edit-budget','edit-contact','delete-contact','prep-add','prep-template','fab-toggle','road-day','road-disable','leg-edit','addpick-open','addpick-insert','addpick-center','travel-expense','trip-template','plan-add','plan-create','plan-insert','plan-custom','plan-locate','dm-add','locphoto-primary','edit-event','edit-expense','edit-shop','edit-task','edit-hotel','edit-car','edit-trip','edit-member','delete-event','delete-expense','delete-shop','delete-task','move-up','move-down','shop-event','expense-event','bought','shop-expense','import','reset','edit-repayment','delete-repayment','repay-suggestion','edit-place','delete-place','place-add-day','place-save-event','edit-flight','delete-flight','delete-hotel','delete-car','toggle-member','delete-member','copy-trip','quick-add','archive-trip','edit-luggage','delete-luggage','edit-packing','delete-packing','edit-filelink','delete-filelink','assist-pack','assist-link','assist-bulk','assist-template']);
function cloudError(e){const s=e.message||String(e);
 if(s.includes('TB_TRAVELER_BUSY'))return '這位旅伴已被對應或保留。請更新名單後再選擇。';
 if(s.includes('TB_TRAVELER_CHANGED'))return '成員名單或對應已變更，請更新名單後再確認。';
 if(s.includes('TB_TRAVELER_EMAIL'))return '已有這個帳號或待接受的邀請，請直接在名單對應或撤銷舊邀請。';
 if(s.includes('TB_TRAVELER_INVALID'))return '旅伴已停用或不存在，請重新同步。';
 if(s.includes('TB_CLIENT_UPDATE')||s.includes('TB_UNKNOWN_ACTION'))return '雲端版本不相容：請確認最新 GitHub Actions Migration 成功並更新所有裝置。';if(s.includes('TB_CONFLICT'))return '其他成員已更新資料，請先下載未儲存草稿（如有），關閉表單並重新同步，再修改。';if(s.includes('TB_FORBIDDEN'))return '已無此旅程的存取／編輯權限。';if(s.includes('TB_INVITE_EMAIL'))return '請用邀請指定且已驗證的 Email 登入。';if(s.includes('TB_INVITE_INVALID'))return '邀請已過期、撤銷、使用過或無效。';if(s.includes('TB_FILES_REMAIN'))return '仍有私人附件：先還原旅程，再從旅遊工具移除附件，之後移入回收筒才能永久刪除。';if(s.includes('TB_HISTORY_LEGACY'))return '此歷史版本為舊格式，請先下載 JSON，透過設定匯入（管理者）。';if(s.includes('TB_HISTORY_MISSING'))return '該歷史版本已超出保留範圍。';if(s.includes('TB_INVALID_DATA'))return '雲端拒絕資料格式或超過 2 MB。';return s}
// Viewer-specific names are derived at render time. Never put account fields in the trip JSON.
const SELF_KEY='travelbook.local-traveler.v1';
function localSelfKey(id=localBook){return id==='first'?SELF_KEY:SELF_KEY+'.'+id;}
function localTraveler(){
 try{return localStorage.getItem(localSelfKey())||''}catch{return ''}
}
function storeLocalTraveler(id){
 try{
  if(id)localStorage.setItem(localSelfKey(),id);
  else localStorage.removeItem?.(localSelfKey());
  return true;
 }catch{return false}
}
function applyTravelerIdentity(result){
 const uid=TBCloud.user()?.id;
 cloud.identity=uid&&cloud.id?{trip:cloud.id,uid,member:result.my_traveler||''}:null;
}
function myTraveler(){
 if(blocked||cloud.locked||TBCloud.recoveryState?.())return '';
 const who=cloud.identity;
 const id=cloudActive()?(who&&who.trip===cloud.id&&who.uid===TBCloud.user()?.id?who.member:''):localTraveler();
 return id&&state.members.some(m=>m.id===id&&!m.inactive)?id:'';
}
function travelerLabel(m){
 return m.name+(m.id&&m.id===myTraveler()?'（本人）':'');
}
function travelerStatus(){
 const id=myTraveler();
 return id?`<span class="self-badge">${esc(memberName(id))}</span>`:'';
}
function travelerAccounts(){
 const u=TBCloud.user(),mg=cloud.management;
 if(!u||!cloudActive()||cloud.locked||cloud.role!=='admin'||!mg||!Object.hasOwn(mg,'owner_traveler'))return [];
 return [{id:u.id,email:u.email,role:'admin',traveler:mg.owner_traveler},...(mg.members||[])];
}
function travelerTaken(){
 const slots=new Set(travelerAccounts().map(a=>a.traveler).filter(Boolean));
 for(const item of cloud.management?.invites||[])if(item.traveler&&Date.parse(item.expires_at)>Date.now())slots.add(item.traveler);
 return slots;
}
function travelerChoices(selected='',taken=new Set(),empty='暫不對應'){
 return opt([['',empty]],selected)+C.activeMembers(state).map(m=>{
  const busy=m.id!==selected&&taken.has(m.id);
  return `<option value="${attr(m.id)}" ${m.id===selected?'selected':''} ${busy?'disabled':''}>${esc(travelerLabel(m))}${busy?' · 已對應或保留':''}</option>`;
 }).join('');
}
function accountRow(account,taken){
 const own=account.role==='admin',selected=account.traveler||'',label=account.email||account.id;
 return `<div class="binding-row">
  <div class="binding-name"><b>${esc(label)}</b><small>${esc(roleName(account.role))}${own?' · 我的帳號':''}</small></div>
  <div class="binding-fields">
   <select aria-label="${attr(label)} 對應的旅遊成員" data-binding="${attr(account.id)}" data-previous="${attr(selected)}" ${cloudWritable()?'':'disabled'}>${travelerChoices(selected,taken)}</select>
   <button type="button" class="secondary" data-action="cloud-link-traveler" data-id="${attr(account.id)}" disabled>套用</button>
  </div>
 </div>`;
}
function travelerPanel(){
 const id=myTraveler();
 if(!cloudActive())return `<div class="traveler-links"><label class="field">我是誰<select id="device-traveler">${travelerChoices(id,new Set(),'尚未指定')}</select></label><small>只記在這台裝置的本機旅程，姓名旁會顯示「本人」。</small></div>`;
 if(cloud.role!=='admin')return `<div class="traveler-links">${travelerStatus()||'<b>帳號尚未對應旅遊成員</b>'}<p class="mini">需要更改時，請聯絡旅程管理者。</p></div>`;
 const accounts=travelerAccounts(),taken=travelerTaken();
 return `<section class="traveler-links" aria-label="帳號對應">
  <div class="row wrap"><b>帳號對應</b>${btn('更新名單','cloud-manage')}</div>
  ${accounts.length?`<p class="mini muted">每個帳號可對應一位旅伴。選好按「套用」，只有本人會看到自己的標記。</p>
    ${accounts.map(a=>accountRow(a,taken)).join('')}
    ${(cloud.management.invites||[]).filter(i=>i.traveler).map(i=>`<p class="mini binding-pending">待接受 · ${esc(i.email)} → ${esc(memberName(i.traveler))}</p>`).join('')}
    <small>換人前，請先選「暫不對應」並套用。待接受的名額可在「共同編輯」撤銷邀請。</small>`:
    `<p class="mini">${cloud.management?'請確認 V2.1.0 資料庫更新已完成，再更新名單。':'請按「更新名單」載入已加入的帳號。'}</p>`}
  ${tab==='settings'?go('邀請旅伴','cloud'):''}
 </section>`;
}
function inviteTraveler(){
 if(!travelerAccounts().length)return '';
 return `<label class="field">對應旅遊成員（選填）<select name="traveler">${travelerChoices('',travelerTaken(),'加入後再設定')}</select></label><small>選好後會保留名額，對方接受邀請後即可看到「本人」。</small>`;
}
function syncRosterSlots(){
 if(!cloud.management)return;
 const valid=id=>state.members.some(m=>!m.inactive&&m.id===id);
 const mg=cloud.management;
 if(Object.hasOwn(mg,'owner_traveler')&&!valid(mg.owner_traveler))mg.owner_traveler=null;
 for(const a of [...(mg.members||[]),...(mg.invites||[])])if(!valid(a.traveler))a.traveler=null;
}
async function linkTraveler(accountId){
 const account=travelerAccounts().find(a=>a.id===accountId);
 if(!account||!cloudWritable()||cloud.busy||editing)return;
 const field=Array.from(document.querySelectorAll('select[data-binding]')).find(el=>el.dataset.binding===accountId);
 if(!field||field.dataset.previous!==(account.traveler||''))return;
 const value=field.value;
 if(value===(account.traveler||''))return;
 if(value&&(!C.activeMembers(state).some(m=>m.id===value)||travelerTaken().has(value))){notify('這位旅伴無法選用，請更新名單。');return;}
 const trip=cloud.id,uid=TBCloud.user()?.id;
 await cloudRun(async()=>{
  try{
   await TBCloud.rpc('link_traveler',{id:trip,target:accountId,traveler:value,previous:account.traveler||''});
   if(trip!==cloud.id||uid!==TBCloud.user()?.id)return;
   if(accountId===uid){cloud.management.owner_traveler=value||null;applyTravelerIdentity({my_traveler:value});}
   else account.traveler=value||null;
   cloud.notice=value?'已對應至 '+memberName(value):'已解除帳號對應。';
   notify(cloud.notice);
  }catch(e){
   if(e.message?.includes('TB_FORBIDDEN')||!TBCloud.user())cloudLock(cloudError(e));
   else if(e.message?.includes('TB_TRAVELER'))try{await cloudManage()}catch{}
   notify(cloudError(e));throw e;
  }
 });
}
function draftTravelers(adults,children){
 const choices=[['','稍後設定']];
 for(const [type,name,count] of [['a','成人',adults],['c','兒童',children]]){
  for(let i=0;i<Math.min(100,Number(count)||0);i++)choices.push([type+i,name+' '+(i+1)]);
 }
 return choices;
}
function draftTravelerId(fresh,choice){
 if(!choice)return '';
 const target=fresh.members.filter(m=>m.adult===(choice[0]==='a'))[Number(choice.slice(1))];
 if(!target)throw Error('請重新選擇本人對應的旅遊成員。');
 return target.id;
}
document.addEventListener('input',e=>{
 if(editing?.type!=='new-trip'||!['adults','children'].includes(e.target.name))return;
 const fields=$('#editor').elements,sel=fields.selfChoice;
 if(sel)sel.innerHTML=opt(draftTravelers(fields.adults.value,fields.children.value),sel.value);
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='device-traveler'&&!cloudActive()&&!blocked){
  if(t.value&&!C.activeMembers(state).some(m=>m.id===t.value))return;
  if(!storeLocalTraveler(t.value))notify('裝置無法儲存本人設定。');
  render();return;
 }
 if(t.dataset?.binding){
  const button=t.closest('.binding-fields')?.querySelector('button');
  if(button)button.disabled=!cloudWritable()||t.dataset.previous===t.value;
 }
});


function cloudPanel(){if(TBCloud.recoveryState?.())return recoveryPanel();const u=TBCloud.user();if(!TBCloud.configured)return page('共同編輯','雲端協作')+`<div class="card"><h2>尚未連接 Supabase</h2><p>依 DEPLOYMENT.md 的雲端部署步驟建立資料庫，如缺少設定，先由 cloud-config.example.js 建立 cloud-config.js，再填入公開設定並重新部署。原本的本機模式仍可使用。</p>${go('返回本機設定','settings')}</div>`;
const status=cloud.notice?`<div class="notice" role="status">${esc(cloud.notice)}</div>`:'';const pending=inviteToken?`<div class="notice">已收到旅程邀請。${u?btn('接受邀請','cloud-accept','','primary'): '請使用指定 Email 註冊／登入後接受。'} ${btn('清除邀請','cloud-clear-invite')}</div>`:'';
if(!u)return page('共同編輯','登入後使用私人旅程',go('我的旅程','library'))+status+pending+`<div class="card"><h2>Email 登入／註冊</h2><form id="cloud-auth-form" class="stack"><label class="field">Email<input name="email" type="email" autocomplete="email" required></label><label class="field">密碼（至少 8 字元）<input name="password" type="password" autocomplete="current-password" minlength="8" required></label><div class="actions"><button class="primary" type="submit" value="login">登入</button><button class="secondary" type="submit" value="signup">註冊</button></div></form><details class="record-more" open><summary>忘記密碼？</summary><form id="cloud-reset-form"><label class="field">帳號 Email<input name="email" type="email" autocomplete="email" required></label><button class="secondary" type="submit">寄送密碼重設信</button></form></details><p class="muted mini">此裝置預設保持登入。共用手機或電腦使用完畢，請按「登出」。註冊後請先驗證 Email，再回此頁登入。若邀請消失，重新開啟家人提供的連結。</p></div>`;
return page('共同編輯','私人旅程 · 雲端資料同步')+status+pending+`<div class="card"><div class="row"><div><h2>${esc(u.email||'已登入')}</h2><p class="muted mini">${cloudActive()?`目前旅程：${esc(state.trip.title)} · ${roleName(cloud.role)} · Rev ${cloud.revision} ${travelerStatus()}`:hasOpenBook()?'目前使用本機資料':'尚未開啟旅程'}</p></div>${btn('登出','cloud-logout')}</div><details class="record-more" open><summary>更改密碼</summary><form id="cloud-change-form" class="stack"><label class="field">目前密碼<input name="oldPassword" type="password" autocomplete="current-password" required></label>${passwordFields()}<button class="secondary" type="submit">更改密碼並重新登入</button></form></details><div class="actions">${btn('更新旅程列表','cloud-list')+go('我的旅程','library')}${cloudActive()?btn('重新同步','cloud-refresh')+btn('切回本機','cloud-local')+(cloud.draft&&!cloud.locked?btn('下載未儲存草稿','cloud-draft'):''):hasOpenBook()?btn('將本機資料建立為私人旅程','cloud-create','','primary'):go('選擇旅程','library')}</div></div><div class="card"><div class="row"><h2>我的雲端旅程</h2>${btn("＋ 新旅程","new-trip")}</div>${[...cloud.list].sort((a,b)=>Number(!!a.archived)-Number(!!b.archived)).map(t=>cloudTripRow(t)).join('')||'<p class="muted">尚無旅程，請接受邀請或由管理者建立。</p>'}</div>`+(cloudActive()&&cloud.role==='admin'&&!cloud.locked?`<div class="card"><h2>邀請及管理成員</h2>${travelerPanel()}<form id="cloud-invite-form" class="stack"><label class="field">家人的 Email<input name="email" type="email" required></label><label class="field">權限<select name="role"><option value="editor">編輯者</option><option value="viewer">瀏覽者</option></select></label>${inviteTraveler()}<button type="submit" class="primary">產生邀請連結</button></form><p class="mini muted">指定 Email、7 天有效、僅可接受一次。請私下分享。</p>${cloud.link?`<label class="field">邀請連結（僅本次顯示）<input id="cloud-link" readonly value="${attr(cloud.link)}"></label>${btn('複製邀請連結','cloud-copy')}`:''}<h3>已加入成員</h3>${(cloud.management?.members||[]).map(m=>`<div class="row wrap"><div><b>${esc(m.email||m.id)}</b><p class="mini">${roleName(m.role)}${m.traveler?' · '+esc(memberName(m.traveler)):''}</p></div><div class="actions">${btn(m.role==='editor'?'改為瀏覽者':'改為編輯者','cloud-role',m.id)}${btn('移除','cloud-remove',m.id,'danger')}</div></div>`).join('')||'<p class="muted mini">目前沒有其他成員（管理者不列於此）。</p>'}<h3>待接受邀請</h3>${(cloud.management?.invites||[]).map(i=>`<div class="row"><div><b>${esc(i.email)}</b><p class="mini">${roleName(i.role)}${i.traveler?' · '+esc(memberName(i.traveler)):''} · ${esc(new Date(i.expires_at).toLocaleDateString('zh-TW'))} 到期</p></div>${btn('撤銷','cloud-revoke',i.id,'danger')}</div>`).join('')||'<p class="muted mini">無待接受邀請。</p>'}</div>`:'')+`<div class="card"><h2>同步方式</h2><p>每次儲存即提交，約每 15 秒及回到前景時檢查更新。不同欄位或紀錄的相容變更會嘗試合併一次；同欄、同一筆帳務、刪除與修改、排序衝突仍拒絕覆蓋，保留草稿。離線不可修改雲端旅程。</p></div>`+syncPanel()}
function cloudTripRow(t){const active=cloud.id===t.id&&!cloud.locked;return `<div class="cloud-trip-row"><div class="row"><div><b>${esc(t.title||'旅程')} ${active?tag('使用中'):''} ${t.archived?tag('已封存','gray'):''}</b><p class="muted mini">${roleName(t.role)} · Rev ${esc(t.revision)} · ID ${esc(t.id.slice(-8))}</p><p class="muted mini">${esc(t.start||'')} ～ ${esc(t.end||'')} · 更新 ${esc(t.updated_at?new Date(t.updated_at).toLocaleString('zh-TW'):'未提供')}</p></div>${btn(active?'目前旅程':'開啟','cloud-open',t.id,'secondary',active?'disabled':'')}</div><div class="actions">${btn('備份 JSON','cloud-backup-trip',t.id)}${t.role==='admin'?btn('移入回收筒','cloud-delete-trip',t.id,'danger'):''}</div></div>`}
function cloudSetLocal(){
 resetBookView();cloud.identity=null;resumeTarget=null;
 cloud.id='';cloud.revision=0;cloud.role='';cloud.locked=false;cloud.stale=false;cloud.problem='';cloud.draft=null;cloud.history=[];cloud.historyLoaded=false;cloud.management=null;cloud.link='';initial=C.load(localStorage,localBook);state=initial.data;blocked=!!initial.error;
 if(initial.raw!=null&&!blocked)rememberTrip('local',localBook);else forgetSelection();
}
function cloudUse(r){
 C.validate(r.data);
 const opened=cloud.id!==r.id||cloud.locked||!!resumeTarget;
 if(opened){resetBookView();cloud.management=null;cloud.link='';cloud.draft=null;cloud.history=[];cloud.historyLoaded=false;}if(state.trip.lat!==r.data.trip.lat||state.trip.lng!==r.data.trip.lng||state.trip.weatherName!==r.data.trip.weatherName||state.trip.country!==r.data.trip.country){toolWeather=null;weatherPreview=null;}cloud.id=r.id;cloud.revision=r.revision;cloud.role=r.role;applyTravelerIdentity(r);if(r.role!=='admin'){cloud.management=null;cloud.link='';}cloud.stale=false;cloud.problem='';cloud.locked=false;state=C.upgrade(r.data);blocked=false;resumeTarget=null;if(opened)rememberTrip('cloud',r.id);
}
function cloudLock(msg){cloud.identity=null;mediaReset();toolClear();cloud.locked=true;cloud.draft=null;cloud.history=[];cloud.historyLoaded=false;cloud.problem=msg;cloud.role='';cloud.link='';cloud.management=null;state=C.blankState();cloud.list=cloud.list.filter(t=>t.id!==cloud.id);if(editing){$('#dialog').close();editing=null;}tab='cloud';}
async function cloudList(){
 const uid=TBCloud.user()?.id,seq=++shelfQuery;
 const list=await TBCloud.rpc('list');
 if(seq!==shelfQuery||uid!==TBCloud.user()?.id)return;
 cloud.list=list;cloud.trash=[];
 const trash=await TBCloud.rpc('trash_list');
 if(seq===shelfQuery&&uid===TBCloud.user()?.id)cloud.trash=trash;
}
async function cloudManage(){
 const id=cloud.id,uid=TBCloud.user()?.id;
 if(!id||cloud.role!=='admin'||cloud.locked||!uid){cloud.management=null;return;}
 const mg=await TBCloud.rpc('manage',{id});
 if(cloud.id!==id||uid!==TBCloud.user()?.id||cloud.role!=='admin'||cloud.locked)return;
 cloud.management=mg;
 if(mg&&Object.hasOwn(mg,'owner_traveler'))applyTravelerIdentity({my_traveler:mg.owner_traveler});
}
async function cloudOpen(id){
 const r=await TBCloud.rpc('get',{id});
 if(r.id!==id)throw Error('無法確認旅程識別碼。');
 cloudUse(r);rememberTrip('cloud',id);cloud.management=null;cloud.link='';
 if(cloud.role==='admin')try{await cloudManage()}catch{cloud.notice='旅程已開啟，可稍後更新成員名單。'}
}
async function cloudRefresh(){if(!cloudActive())return;const r=await TBCloud.rpc('get',{id:cloud.id});const changed=r.revision!==cloud.revision||r.role!==cloud.role||cloud.stale||cloud.locked||cloud.problem||(r.my_traveler||'')!==(cloud.identity?.member||'');if(changed){cloudUse(r);if(r.role!=='admin'){cloud.management=null;cloud.link='';cloud.history=[];cloud.historyLoaded=false}else if(tab==='cloud'||tab==='settings')await cloudManage();else syncRosterSlots()}return !!changed}
async function cloudRun(fn){if(cloud.busy||editing)return;cloud.busy=true;cloud.notice='';updateSaveControl();try{await fn()}catch(e){cloud.notice=cloudError(e);if(cloudActive()&&!TBCloud.user())cloudLock('登入已失效，請重新登入。')}finally{cloud.busy=false;if(tab!=='cloud'&&cloud.notice)notify(cloud.notice);render()}}
async function cloudAction(a,id){if(a==='cloud-link-traveler')return linkTraveler(id);if(a==='cloud-recovery-cancel'){if(cloud.busy)return;TBCloud.cancelRecovery();cloudSetLocal();cloud.notice='';tab='cloud';render();return;}if(a==='cloud-draft'){if(cloud.draft&&!cloud.locked)download('TravelBook-unsaved-draft.json',JSON.stringify(cloud.draft,null,2),'application/json');return}if(a==='cloud-copy'){const el=$('#cloud-link');try{await navigator.clipboard.writeText(el.value);notify('已複製邀請連結')}catch{el.select();notify('請手動複製連結')}return}if(a==='cloud-clear-invite'){inviteToken='';try{sessionStorage.removeItem('tb.pendingInvite')}catch{}render();return}if(cloud.draft&&['cloud-open','cloud-local','cloud-logout','cloud-create','cloud-delete-trip','cloud-history-restore'].includes(a)&&!confirm('目前有未儲存草稿。請先下載備份；確定仍要繼續？'))return;await cloudRun(async()=>{switch(a){case 'cloud-list':await cloudList();break;case 'cloud-open':await cloudOpen(id);tab='home';break;
case 'cloud-history':{if(cloud.role!=='admin'||cloud.locked)throw Error('TB_FORBIDDEN');cloud.history=await TBCloud.rpc('history',{id:cloud.id});cloud.historyLoaded=true;break;}
case 'cloud-history-backup':{if(cloud.role!=='admin'||cloud.locked)throw Error('TB_FORBIDDEN');const r=await TBCloud.rpc('history_get',{id:cloud.id,version:Number(id)});C.validate(r.data);download('TravelBook-history-'+cloud.id+'-rev'+id+'.json',JSON.stringify(r.data,null,2),'application/json');break;}
case 'cloud-history-restore':{if(cloud.role!=='admin'||cloud.locked||cloud.stale)throw Error('請先重新同步，並確認管理者權限。');if(!confirm('以 Rev '+id+' 的旅遊內容建立新版本？目前內容將進入歷史紀錄。附件原檔、成員權限與邀請不會回復。'))break;await TBCloud.rpc('restore_version',{id:cloud.id,revision:cloud.revision,version:Number(id)});cloud.draft=null;await cloudRefresh();cloud.history=await TBCloud.rpc('history',{id:cloud.id});cloud.notice='歷史內容已還原為新版本。';break;}
case 'cloud-trash-restore':{const t=cloud.trash.find(x=>x.id===id);if(!t)throw Error('TB_FORBIDDEN');if(!confirm('還原旅程「'+t.title+'」？既有成員權限會恢復；未接受邀請須重新發送。'))break;await TBCloud.rpc('restore_trip',{id,revision:t.revision});await cloudList();cloud.notice='旅程已還原。';break;}
case 'cloud-trash-purge':{const t=cloud.trash.find(x=>x.id===id);if(!t)throw Error('TB_FORBIDDEN');const phrase='PURGE '+id.slice(-8);if(prompt('永久刪除「'+t.title+'」及全部歷史、成員與邀請？無法復原。請輸入 '+phrase)!==phrase)break;await TBCloud.rpc('purge_trip',{id,revision:t.revision,confirmation:phrase});await cloudList();cloud.notice='旅程已永久刪除。';break;}
case 'cloud-backup-trip':{const r=await TBCloud.rpc('get',{id});C.validate(r.data);download('TravelBook-trip-'+id+'.json',JSON.stringify(r.data,null,2),'application/json');break;}
case 'cloud-delete-trip':{const listed=cloud.list.find(t=>t.id===id);if(!listed||listed.role!=='admin')throw Error('TB_FORBIDDEN');const r=await TBCloud.rpc('get',{id});if(r.role!=='admin')throw Error('TB_FORBIDDEN');if(r.revision!==listed.revision){await cloudList();throw Error('旅程已有更新，請重新確認並備份後再刪除。');}const phrase='DELETE '+id.slice(-8);const answer=prompt('將「'+r.data.trip.title+'」移入回收筒？\n識別碼：'+id+'\nRev '+r.revision+'；家人暫時無法存取，未接受邀請將撤銷。\n確認請輸入 '+phrase);if(answer!==phrase){cloud.notice='未刪除旅程。';break;}await TBCloud.rpc('delete_trip',{id,revision:r.revision,confirmation:phrase});cloud.list=cloud.list.filter(t=>t.id!==id);if(cloud.id===id){cloudSetLocal();tab='cloud';}cloud.notice='旅程已移入回收筒；本機資料不受影響。';try{await cloudList()}catch{cloud.notice+=' 旅程列表暫時無法更新，請稍後重整。'}break;}
case 'cloud-create':if(!hasOpenBook()||cloud.id)throw Error('請先選擇本機旅程');if(blocked)throw Error('本機資料格式錯誤，請先修復備份');if(confirm((cloud.list.some(t=>t.title===state.trip.title)?'已有同名旅程！建議先開啟既有旅程，避免重複建立。\n':'')+'將目前本機資料複製到私人雲端旅程？原本本機資料會保留。')){const r=await TBCloud.rpc('create',{data:state,traveler:myTraveler()});await cloudOpen(r.id);await cloudList();cloud.notice='已建立私人雲端旅程。'}break;case 'cloud-local':cloudSetLocal();tab='home';break;
 case 'cloud-logout':
  forgetSelection();
  try{await TBCloud.logout();cloud.notice='已登出。'}catch{cloud.notice='已清除本機登入，未能向雲端確認登出。'}
  finally{cloudSetLocal();cloud.list=[];cloud.trash=[];tab='cloud';}break;case 'cloud-accept':{const r=await TBCloud.rpc('accept',{token:inviteToken});inviteToken='';try{sessionStorage.removeItem('tb.pendingInvite')}catch{}await cloudOpen(r.id);await cloudList();tab='home';break}case 'cloud-refresh':try{await cloudRefresh();cloud.notice='已同步最新資料。'}catch(e){if(e.message?.includes('TB_FORBIDDEN'))cloudLock(cloudError(e));throw e}break;case 'cloud-manage':await cloudManage();notify('已更新成員名單');break;case 'cloud-role':{const m=cloud.management?.members.find(x=>x.id===id);if(m&&confirm('變更此成員權限？'))await TBCloud.rpc('member_role',{id:cloud.id,target:id,role:m.role==='editor'?'viewer':'editor'});await cloudManage();break}case 'cloud-remove':if(confirm('移除此成員？')){await TBCloud.rpc('remove',{id:cloud.id,target:id});await cloudManage()}break;case 'cloud-revoke':if(confirm('撤銷此邀請？')){await TBCloud.rpc('revoke',{id:cloud.id,target:id});cloud.link='';await cloudManage()}break;}})}
function passwordFields(){return `<label class="field">新密碼（至少 8 字元）<input type="password" name="newPassword" autocomplete="new-password" minlength="8" maxlength="128" required></label><label class="field">再次輸入新密碼<input type="password" name="confirmPassword" autocomplete="new-password" minlength="8" maxlength="128" required></label>`;}
function recoveryPanel(){return page('重設密碼','透過 Supabase 驗證信重新設定帳號密碼')+`<div class="card">${cloud.notice?`<p role="alert">${esc(cloud.notice)}</p>`:''}${TBCloud.recoveryState()==='ready'?`<form id="cloud-recovery-form" class="stack">${passwordFields()}<button type="submit" class="primary">儲存新密碼</button></form>`:'<p>連結無效或已過期，請回到登入頁重新寄送。</p>'}<div class="actions">${btn('返回登入','cloud-recovery-cancel')}</div></div>`;}
async function cloudForm(e){const f=e.target;if(!['cloud-auth-form','cloud-invite-form','cloud-reset-form','cloud-change-form','cloud-recovery-form'].includes(f.id))return;e.preventDefault();if(cloud.busy)return;const v=Object.fromEntries(new FormData(f));const signup=e.submitter?.value==='signup';if(f.id==='cloud-reset-form'){await cloudRun(async()=>{try{await TBCloud.resetEmail(v.email.trim(),location.origin+location.pathname+'?tb_recovery=1');}catch(err){if(err.status===429)throw Error('請稍後再試，重設信寄送頻率受限。');if(!err.status||err.status>=500)throw Error('目前無法寄送重設信，請稍後再試。');}cloud.notice='若帳號存在且可寄送，將收到密碼重設信。請檢查信箱及垃圾郵件。';});return;}if(['cloud-change-form','cloud-recovery-form'].includes(f.id)){if(v.newPassword!==v.confirmPassword){notify('兩次新密碼不一致');return;}if(cloud.draft&&!confirm('有未儲存草稿，請先備份。確定繼續更改密碼？'))return;for(const el of f.querySelectorAll('input[type=password]'))el.value='';await cloudRun(async()=>{if(f.id==='cloud-change-form')await TBCloud.changePassword(v.oldPassword,v.newPassword);else await TBCloud.finishRecovery(v.newPassword);cloudSetLocal();cloud.list=[];cloud.trash=[];tab='cloud';cloud.notice='密碼已更新，請以新密碼重新登入。';});return;}if(f.id==='cloud-auth-form'){f.elements.password.value='';await cloudRun(async()=>{if(signup){const ok=await TBCloud.signup(v.email.trim(),v.password,location.origin+location.pathname);if(!ok){cloud.notice='請確認驗證信，再回來登入。';return}}else await TBCloud.login(v.email.trim(),v.password);cloud.notice=TBCloud.persistent?.()===false?'已登入，但此裝置無法持續儲存登入狀態。':'已登入。';
 await cloudList();
 if(!inviteToken){const previous=savedSelection();
  if(previous?.kind==='cloud'&&cloud.list.some(t=>t.id===previous.id)){await cloudOpen(previous.id);tab='home';}
  else if(previous?.kind==='local'){localBook=previous.id;cloudSetLocal();tab='home';}
  else if(!hasOpenBook()&&cloud.list.length)tab='library';
  else if(hasOpenBook()&&!cloudActive())rememberTrip('local',localBook);
 }
});}else await cloudRun(async()=>{const r=await TBCloud.rpc('invite',{id:cloud.id,email:v.email.trim(),role:v.role,traveler:v.traveler||''});cloud.link=location.origin+location.pathname+'#invite='+r.token;await cloudManage();cloud.notice='已產生邀請連結。';})}
async function cloudSave(next){if(!cloudWritable()){notify('目前無法編輯雲端旅程，請確認權限、連線及同步狀態。');return false}cloud.busy=true;updateSaveControl();const base=C.clone(state),id=cloud.id;try{next.updated=new Date().toISOString();C.validate(next);let r,merged=false;
 try{r=await TBCloud.rpc('save',{id,revision:cloud.revision,data:next});}catch(e){if(!e.message?.includes('TB_CONFLICT'))throw e;
  const latest=await TBCloud.rpc('get',{id});if(!['admin','editor'].includes(latest.role))throw Error('TB_FORBIDDEN');const remote=C.upgrade(latest.data);if([next,remote].some(n=>base.members.some(m=>!n.members.some(x=>x.id===m.id))))throw Error('TB_CONFLICT：成員刪除涉及帳務及關聯，請重新載入並確認後再操作');const result=TBSync.merge(base,next,remote);if(result.conflicts.length)throw Error('TB_CONFLICT：'+result.conflicts.slice(0,4).join('、'));
  const combined=C.normalizePrep(result.data);combined.updated=new Date().toISOString();try{C.validate(combined)}catch{throw Error('TB_CONFLICT：合併後資料關聯不一致')}
  r=await TBCloud.rpc('save',{id,revision:latest.revision,data:combined});next=combined;cloud.role=latest.role;merged=true;
 }
 if(cloud.id!==id||!Number.isSafeInteger(r?.revision)||r.revision<=cloud.revision)throw Error('雲端未確認新的版本號');
 cloud.revision=r.revision;state=next;
 const row=cloud.list.find(t=>t.id===id);
 if(row)Object.assign(row,{revision:r.revision,title:next.trip.title,start:next.trip.start,end:next.trip.end,archived:!!next.trip.archived});
 if(Object.hasOwn(r,'my_traveler'))applyTravelerIdentity(r);syncRosterSlots();cloud.problem='';cloud.draft=null;cloud.historyLoaded=false;if(merged)notify('已合併其他成員的相容變更並儲存。');return true;
 }catch(e){if(e.message?.includes('TB_FORBIDDEN')||!TBCloud.user()){cloudLock(cloudError(e));notify(cloud.problem);return false}cloud.draft=C.clone(next);cloud.stale=true;cloud.problem=cloudError(e);if(e.message?.startsWith('TB_CONFLICT：'))cloud.problem+=' '+e.message.slice(12);notify(cloud.problem);return false}finally{cloud.busy=false;render()}}
function syncPanel(){const trash=cloud.trash||[];return (cloudActive()&&cloud.role==='admin'&&!cloud.locked?`<div class="card"><div class="row"><h2>旅程修改歷史</h2>${btn('載入／更新','cloud-history')}</div><p class="mini muted">最多保留最近 20 次被取代的內容；顯示執行該次更新的帳號。還原會建立新版本，不回復附件原檔、權限或邀請。</p>${cloud.historyLoaded?cloud.history.map(h=>`<div class="cloud-trip-row"><b>Rev ${esc(h.revision)} · ${esc(h.title||'旅程')}</b><p class="mini muted">${esc(h.actor)} · ${esc(h.action==='restore'?'還原':'儲存')} · ${esc(new Date(h.replaced_at).toLocaleString('zh-TW'))}</p><div class="actions">${btn('下載 JSON','cloud-history-backup',String(h.revision))}${h.schema===2?btn('還原此版本','cloud-history-restore',String(h.revision)):''}</div></div>`).join('')||'<p class="muted">尚無歷史版本。</p>':'<p class="muted">按載入查看。</p>'}</div>`:'')+`<div class="card"><div class="row"><h2>旅程回收筒</h2>${btn('更新','cloud-list')}</div><p class="mini muted">只有旅程管理者可查看；不自動清除。永久刪除前須清空私人附件。</p>${trash.map(t=>`<div class="cloud-trip-row"><b>${esc(t.title||'旅程')}</b><p class="mini muted">ID ${esc(t.id.slice(-8))} · Rev ${esc(t.revision)} · ${esc(new Date(t.deleted_at).toLocaleString('zh-TW'))}</p><div class="actions">${btn('還原旅程','cloud-trash-restore',t.id)}${btn('永久刪除','cloud-trash-purge',t.id,'danger')}</div></div>`).join('')||'<p class="muted">回收筒目前沒有旅程。</p>'}</div>`}
let pollBusy=false;
async function cloudPoll(){if($('#trip-menu')?.hidden===false||cloud.busy||pollBusy||editing||mediaWorking||mediaSession||cloud.locked||!cloudActive()||!navigator.onLine)return;pollBusy=true;cloud.busy=true;let changed=false;try{changed=await cloudRefresh()}catch(e){if(e.message?.includes('TB_FORBIDDEN')||!TBCloud.user()){cloudLock(cloudError(e));changed=true}else{const msg='無法同步：'+cloudError(e);changed=cloud.problem!==msg||!cloud.stale;cloud.problem=msg;cloud.stale=true}}finally{cloud.busy=false;pollBusy=false;if(changed)render()}}
// The link is a locator, not an authorization. Only an authenticated get can open a book.
async function resumeLastTrip(){
 if(!resumeTarget||!TBCloud.user()||inviteToken||TBCloud.recoveryState?.()||cloud.busy||restoring)return;
 if(!navigator.onLine){resumeMessage='目前離線。連上網路後會自動再試，也可以先選擇本機旅程。';render();return;}
 const target=resumeTarget,uid=TBCloud.user().id;
 restoring=cloud.busy=true;resumeMessage='';tab='home';render();
 try{
  const result=await TBCloud.rpc('get',{id:target.id});
  if(TBCloud.user()?.id!==uid||target!==resumeTarget)return;
  if(result?.id!==target.id)throw Error('雲端旅程回應不符');
  cloudUse(result);
  tab='home';
 }catch(e){
  if(target!==resumeTarget)return;
  if(!TBCloud.user()){
   resumeTarget=null;tab='cloud';cloud.notice='登入已失效，請重新登入。';
  }else if(/TB_FORBIDDEN|TB_NOT_FOUND|TB_DELETED/.test(e.message)){
   forgetSelection();resumeTarget=null;tab='library';
   cloud.list=cloud.list.filter(t=>t.id!==target.id);
   notify('上次的旅程已移除或權限已變更，請改選其他旅程。');
  }else{
   resumeMessage='暫時無法取得雲端資料，請確認連線後再試。';
  }
 }finally{
  restoring=cloud.busy=false;
  render();
 }
 if(TBCloud.user()?.id===uid&&!resumeTarget&&cloud.role==='admin')void cloudManage().catch(()=>{});
}
async function refreshShelf(){
 if(!TBCloud.user()||!navigator.onLine)return;
 const uid=TBCloud.user().id,sequence=++shelfQuery;
 try{
  const rows=await TBCloud.rpc('list');
  if(uid!==TBCloud.user()?.id||sequence!==shelfQuery||!Array.isArray(rows))return;
  cloud.list=rows;
  if($('#trip-menu')?.hidden===false)fillSwitcher();
  if(!editing&&!cloud.busy&&(tab==='library'||tab==='home'&&!hasOpenBook()&&!resumeTarget))render();
 }catch(e){
  if(!TBCloud.user()&&cloudActive())cloudLock('登入已失效，請重新登入。');
  if(!TBCloud.user()){cloud.list=[];cloud.trash=[];render();}
 }
}
let shelfQuery=0;
async function cloudInit(){
 document.addEventListener('submit',cloudForm);
 setInterval(cloudPoll,15000);
 window.addEventListener('focus',cloudPoll);
 window.addEventListener('online',()=>{if(resumeTarget)resumeLastTrip().then(refreshShelf);else cloudPoll()});
 TBCloud.onSessionChange?.(()=>{
  // Invalidate views and asynchronous writes when another tab signs out or changes account.
  cloud.list=[];cloud.trash=[];cloud.management=null;cloud.link='';cloud.identity=null;
  resumeTarget=null;restoring=false;cloud.busy=false;
  if(cloudActive())cloudLock('登入狀態已變更，請重新開啟旅程。');
  else if(editing||mediaSession){$('#dialog').close();editing=null;mediaReset();}
  closeSwitcher();render();
  if(TBCloud.user())refreshShelf();
 });
 if(TBCloud.recoveryState?.()){tab='cloud';render();return;}
 if(inviteToken)setTab('cloud');
 if(!TBCloud.configured||!TBCloud.user())return;
 if(!inviteToken&&resumeTarget)await resumeLastTrip();
 if(!TBCloud.user()||resumeTarget)return;
 if(tab==='cloud')await cloudRun(cloudList);
 else await refreshShelf();
}

