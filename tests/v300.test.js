'use strict';
// A new VM has its own globals, memory and sessionStorage. Only localStorage survives.
// All requests go to the double below. No external account or network is used.
const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict'),TB=require('../core.js');
class Storage{
 constructor(){this.items=new Map();}
 get length(){return this.items.size}
 key(i){return Array.from(this.items.keys())[i]??null}
 getItem(k){return this.items.get(k)??null}
 setItem(k,v){this.items.set(k,String(v))}
 removeItem(k){this.items.delete(k)}
}
const url='https://travel-test.supabase.co',auth='travelbook.v3.session.'+url;
const session=(user='A',i=0)=>({user:{id:user,email:user+'@example.test'},access_token:'token-'+user+i,refresh_token:'refresh-'+user+i,expires_in:3600,other:'discard'});
const trip=title=>TB.newTrip({title,country:'韓國',start:'2027-04-28',end:'2027-04-29'},2,0);
const remote={id:'jeju-cloud',role:'editor',revision:8,data:trip('共享的濟州')};
let expireGateway=false,failRefresh=0,deny=false,failSave=false,rotations=0,saves=0,photon=0,loadCount=0;
const response=(data,status=200)=>({ok:status===200,status,json:async()=>structuredClone(data)});
async function fetch(urlStr,req){
 const u=new URL(urlStr),body=JSON.parse(req.body||'{}');
 if(u.host==='photon.komoot.io'){
  photon++;
  if(u.searchParams.get('q').includes('missing'))return response({features:[]});
  return response({features:[{properties:{name:'Cafe & park',osm_key:'amenity',osm_value:'cafe'},geometry:{type:'Point',coordinates:[127.02,37.5]}}]});
 }
 if(u.origin!==url)throw Error('Unexpected request');
 if(u.searchParams.get('grant_type')==='password')return response(session(body.email[0]));
 if(u.searchParams.get('grant_type')==='refresh_token'){
  rotations++;if(failRefresh)return response({message:'refresh failed'},failRefresh);
  return response(session('A',rotations));
 }
 if(u.pathname.includes('/logout'))return response({});
 a.match(req.headers.Authorization,/^Bearer token-/);
 if(expireGateway&&body.op==='list'){expireGateway=false;return response({message:'JWT expired'},401)}
switch(body.op){
  case 'capabilities':return response({db_api:1,data_schema:2,finance:3,planner:4,sync:1,media:1});
  case 'list':return response(deny?[]:[{id:remote.id,title:remote.data.trip.title,role:remote.role,start:remote.data.trip.start,end:remote.data.trip.end}]);
  case 'trash_list':return response([]);
  case 'get':a.equal(body.args.id,remote.id);loadCount++;return deny?response({message:'TB_FORBIDDEN'},403):response(remote);
  case 'save':
   saves++;if(failSave)return response({message:'temporarily unavailable'},503);
   a.equal(body.args.id,remote.id);a.equal(body.args.revision,remote.revision);
   remote.data=body.args.data;return response({revision:++remote.revision});
  default:throw Error('Unexpected operation '+body.op);
 }
}
async function boot(ls,online=true,ss=new Storage()){
 const nodes=new Map(),listeners={},clicks=[];
 function el(selector){
  if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',style:{},hidden:true,dataset:{},value:'',
   setAttribute(k,v){this[k]=v},addEventListener(){},focus(){},close(){},showModal(){},querySelector:s=>el(selector+' '+s),querySelectorAll:()=>[]});
  return nodes.get(selector);
 }
 const c={TB,TRAVELBOOK_CLOUD:{url,key:'sb_publishable_dummy'},sessionStorage:ss,localStorage:ls,fetch,URL,URLSearchParams,atob,AbortSignal,AbortController,
  location:{hash:'',pathname:'/TravelBook/',search:'',origin:'https://example.test'},history:{replaceState(){}},navigator:{onLine:online,locks:{request:(name,fn)=>fn()}},
  document:{querySelector:el,querySelectorAll:()=>[],addEventListener(k,fn){if(k==='click')clicks.push(fn)}},scrollTo(){},confirm:()=>true,crypto:globalThis.crypto,
  addEventListener:(event,fn)=>(listeners[event]??=[]).push(fn),setTimeout(){},clearTimeout(){},setInterval(){},console,Date,Intl};
 c.window=c;vm.createContext(c);
 const run=src=>vm.runInContext(src,c);
 for(const name of ['cloud.js','sync.js','cloud-ui.js','planner.js','tools.js','assistant.js','media.js','app.js']){
  const src=fs.readFileSync(require.resolve('../'+name),'utf8').replace('render();cloudInit();if','render();globalThis.started=cloudInit();if');
  vm.runInContext(src,c,{filename:name});
 }
 a.ok(c.started);await c.started;
 const click=async(action,id='')=>{
  const target={dataset:{action,id},closest:s=>s==='button[data-action],button[data-tab]'?target:null};
  for(const fn of clicks)await fn({target,preventDefault(){}});
 };
 return {c,run,el,click,fire:(key,arg={})=>(listeners[key]||[]).forEach(f=>f(arg))};
}
function expire(ls){const s=JSON.parse(ls.getItem(auth));s.expires_at=1;ls.setItem(auth,JSON.stringify(s));}
async function test(){
 const ls=new Storage(),first=await boot(ls);
 a.equal(first.run('hasOpenBook()'),false);a.equal(ls.getItem(TB.KEY),null);
 a.match(first.el('#main').innerHTML,/建立新旅程/);a.match(first.el('#main').innerHTML,/以範本建立/);
 a.doesNotMatch(first.el('#main').innerHTML,/JEJU 2027/);a.ok(first.el('#trip-save').disabled);
 first.run("setTab('templates')");a.match(first.el('#main').innerHTML,/日本自由行/);a.equal(ls.getItem(TB.KEY),null);
 first.c.fresh=trip('首爾 <第一趟>');
 a.equal(await first.run("createNewTrip(fresh,'','local')"),true);
 first.run("setTab('home')");a.ok(!first.el('#trip-save').disabled);
 const old=ls.getItem(TB.KEY);
 first.c.fresh=trip('東京假期');
 a.equal(await first.run("createNewTrip(fresh,'','local')"),true);
 first.run("setTab('expenses');toggleSwitcher()");a.match(first.el('#trip-menu').innerHTML,/首爾 &lt;第一趟&gt;/);
 a.equal(TB.localIds(ls).length,2);a.equal(ls.getItem(TB.KEY),old);
 a.equal(await first.run("saveCurrent()"),true);a.match(first.el('#toast').textContent,/已儲存至本機/);
 first.fire('pagehide');const restart=await boot(ls);
 a.equal(restart.run("state.trip.title"),'東京假期');a.equal(restart.run('tab'),'home');
 restart.run("chooseLocal('first')");a.equal(restart.run('state.trip.title'),'首爾 <第一趟>');
 a.equal((await boot(ls)).run('state.trip.title'),'首爾 <第一趟>');
 await restart.run("TBCloud.login('A@example.test','not-in-storage')");
 a.equal(JSON.stringify([...ls.items]).includes('not-in-storage'),false);
 a.equal(JSON.parse(ls.getItem(auth)).other,undefined);
 await restart.run("refreshShelf()");restart.run("toggleSwitcher()");a.match(restart.el('#trip-menu').innerHTML,/共享的濟州/);
 await restart.run("cloudAction('cloud-open','jeju-cloud')");a.equal(restart.run('cloud.id'),remote.id);
 a.equal(await restart.run("saveCurrent()"),true);a.match(restart.el('#toast').textContent,/雲端 · Rev 9/);
 a.equal(ls.getItem(TB.KEY),old);a.ok(!JSON.stringify([...ls.items]).includes('共享的濟州'));
 restart.run("setTab('expenses')");restart.fire('pagehide');expire(ls);
 remote.data.trip.title='另一位成員剛儲存';remote.revision++;
 const back=await boot(ls);a.equal(rotations,1);a.equal(JSON.parse(ls.getItem(auth)).refresh_token,'refresh-A1');
 a.equal(back.run('tab'),'home');a.equal(back.run('state.trip.title'),remote.data.trip.title);
 a.equal(back.run('cloud.revision'),remote.revision);a.equal(back.c.TBCloud.user().id,'A');
 const off=await boot(ls,false);a.equal(off.run('hasOpenBook()'),false);a.match(off.el('#main').innerHTML,/離線/);
 off.c.navigator.onLine=true;await off.run('resumeLastTrip()');a.equal(off.run('state.trip.title'),remote.data.trip.title);
 const offlineChoice=await boot(ls,false);offlineChoice.run("chooseLocal('first')");
 offlineChoice.c.navigator.onLine=true;await offlineChoice.run('resumeLastTrip()');a.equal(offlineChoice.run('cloud.id'),'');
 a.equal((await boot(ls)).run('state.trip.title'),'首爾 <第一趟>');
 await back.run("cloudOpen('jeju-cloud')");back.run("cloud.role='viewer'");a.equal(await back.run('saveCurrent()'),false);a.equal(saves,1);
 back.run("cloud.role='editor';navigator.onLine=false");a.equal(await back.run('saveCurrent()'),false);a.equal(saves,1);
 back.c.navigator.onLine=true;failSave=true;a.equal(await back.run("saveCurrent()"),false);failSave=false;
 a.doesNotMatch(back.el('#toast').textContent,/已儲存至雲端/);a.equal(ls.getItem(TB.KEY),old);
 expire(ls);failRefresh=503;const retry=await boot(ls);a.ok(ls.getItem(auth));a.equal(retry.run('hasOpenBook()'),false);
 failRefresh=0;await retry.run('resumeLastTrip()');a.equal(retry.run('cloud.id'),remote.id);
 const rotationsBefore=rotations;expireGateway=true;
 await retry.c.TBCloud.rpc('list');a.equal(rotations,rotationsBefore+1);
 expire(ls);retry.fire('storage',{key:auth});const concurrentRefresh=rotations;
 await Promise.all([retry.c.TBCloud.rpc('list'),retry.c.TBCloud.rpc('list')]);
 a.equal(rotations,concurrentRefresh+1);
 const copy=new Storage();for(const [k,v] of ls.items)copy.setItem(k,v);
 expire(copy);failRefresh=400;const rejected=await boot(copy);a.equal(copy.getItem(auth),null);a.equal(rejected.c.TBCloud.user(),null);
 failRefresh=0;deny=true;const lost=await boot(ls);a.equal(lost.run('cloud.id'),'');a.doesNotMatch(lost.el('#main').innerHTML,/另一位成員剛儲存/);deny=false;
 const previous=new Storage();previous.setItem('travelbook.auth.'+url,JSON.stringify({...session(),expires_at:Date.now()/1000+900}));
 previous.setItem('tb.activeTrip',remote.id);const upgrade=new Storage();const oldTab=await boot(upgrade,true,previous);
 a.equal(oldTab.run('cloud.id'),remote.id);a.ok(upgrade.getItem(auth));a.equal(previous.getItem('travelbook.auth.'+url),null);
 const before=loadCount;await oldTab.c.TBCloud.login('B@example.test','abc');
 const other=await boot(upgrade);a.equal(loadCount,before);a.equal(other.run("cloud.id"),'');
 await other.c.TBCloud.logout();a.equal(upgrade.getItem(auth),null);a.equal((await boot(upgrade)).c.TBCloud.user(),null);
 const oldLS=new Storage();TB.save(oldLS,trip('原有的 V2.1 旅程'));
 const legacy=await boot(oldLS);a.equal(legacy.run('state.trip.title'),'原有的 V2.1 旅程');
 const snapshot=oldLS.getItem(TB.KEY);
 oldLS.setItem=()=>{throw Error('Quota')};a.equal(await legacy.run('saveCurrent()'),false);
 a.equal(oldLS.getItem(TB.KEY),snapshot);a.match(legacy.el('#toast').textContent,/儲存失敗/);
 const corrupt=new Storage();corrupt.setItem(TB.KEY,'{');
 const broken=await boot(corrupt);a.equal(await broken.run('saveCurrent()'),false);a.equal(corrupt.getItem(TB.KEY),'{');
 const denied=new Storage();denied.setItem=()=>{throw Error('Quota')};const transient=await boot(denied);
 await transient.c.TBCloud.login('A@example.test','abc');a.equal(transient.c.TBCloud.persistent(),false);
 await searchTest(first);
 await localDemoTest();
 console.log('PASS: V3.0.1 empty launch, switch, save, resume, identity, session and place search (mock REST).');
}

async function localDemoTest(){
 // First run, no network, two quick presses, cancel, and removal of the last book.
 const ls=new Storage(),one=await boot(ls,false);
 const main=o=>o.el('#main').innerHTML;
 one.run("setTab('templates')");a.match(main(one),/建立本機 Demo/);
 await Promise.all([one.click('add-demo'),one.click('add-demo')]);
 const id=one.run('localBook');
 a.match(id,/^demo-/);a.deepEqual(TB.localIds(ls),[id]);
 a.equal(TB.localCatalogue(ls)[0].demo,'original');
 one.run("setTab('templates')");a.match(main(one),/開啟本機 Demo/);
 one.run("setTab('settings')");a.match(main(one),/移除本機 Demo/);a.doesNotMatch(main(one),/另建本機 Demo/);
 one.run("setTab('library');toggleSwitcher()");
 a.match(main(one),/移除 Demo/);a.doesNotMatch(one.el('#trip-menu').innerHTML,/remove-local-demo/);
 const before=[...ls.items];
 one.c.confirm=msg=>{a.match(msg,/JEJU 2027/);return false};
 await one.click('remove-local-demo',id);a.deepEqual([...ls.items],before);
 // Changing title and subtitle must not detach a new Demo from its origin.
 a.equal(await one.run("mutate(n=>{n.trip.title='自己修改';n.trip.subtitle='自訂';})"),true);
 a.equal(TB.localCatalogue(ls)[0].demo,'changed');
 await one.click('add-demo');a.equal(one.run("state.trip.title"),'自己修改');
 const selfKey=one.run('localSelfKey()'),road='travelbook.auto-road.v1:'+one.run('smartRoadKey()');
 ls.setItem(selfKey,'m2');ls.setItem(road,'no');
 const sibling=await boot(ls,false);
 one.c.confirm=msg=>{a.match(msg,/自己修改/);a.match(msg,/匯出 JSON/);return true};
 await one.click('remove-local-demo',id);
 a.deepEqual(TB.localIds(ls),[]);a.equal(ls.getItem(TB.LAST_LOCAL),null);
 a.equal(ls.getItem(selfKey),null);a.equal(ls.getItem(road),null);
 a.match(main(one),/下一站/);a.equal(one.run('hasOpenBook()'),false);a.ok(one.el('#trip-save').disabled);
 sibling.fire('pagehide');a.equal(ls.getItem(TB.LAST_LOCAL),null);
 sibling.fire('storage',{key:TB.localBookKey(id)});a.match(main(sibling),/下一站/);
 a.equal((await boot(ls)).run('hasOpenBook()'),false);
 // Browsers without Web Locks still reuse existing copies. A storage error must not report success.
 delete one.c.navigator.locks;
 await one.click('add-demo');await one.click('add-demo');a.equal(TB.localIds(ls).length,1);
 const newId=one.run('localBook');a.notEqual(id,newId);one.c.confirm=()=>true;
 const drop=ls.removeItem;ls.removeItem=()=>{throw Error('Storage disabled')};
 await one.click('remove-local-demo',newId);a.equal(TB.localIds(ls).length,1);
 a.match(one.el('#toast').textContent,/無法移除/);ls.removeItem=drop;
 await one.click('remove-local-demo',newId);a.equal(TB.localIds(ls).length,0);
 // Old IDs. The current original wins even if a more recent unedited copy exists.
 const old=new Storage();
 const oldBook=(key,day,edit)=>{const s=TB.demoSeed();s.updated='2026-12-'+day+'T15:00:00Z';edit?.(s);TB.save(old,s,key)};
 oldBook('first',10);oldBook('other',11);oldBook('extra',12);
 oldBook('edited',13,s=>{s.expenses[0].title='保留我的帳務'});
 TB.save(old,trip('JEJU 2027 · DEMO'),'normal');
 TB.save(old,TB.copyTrip(TB.demoSeed(),'JEJU 2027 · DEMO'),'copied');
 old.setItem(TB.localBookKey('bad'),'{');
 const tripRaw=key=>old.getItem(TB.localBookKey(key));
 const preserved=['edited','normal','copied','bad'].map(tripRaw);
 old.setItem(TB.LAST_LOCAL,'first');
 const oldApp=await boot(old);
 oldApp.run("setTab('library')");
 a.equal((main(oldApp).match(/data-action="remove-local-demo"/g)||[]).length,4);
 a.match(main(oldApp),/清理重複 Demo（2）/);a.match(main(oldApp),/已修改/);
 oldApp.c.confirm=()=>false;await oldApp.click('clean-local-demos');a.equal(TB.localIds(old).length,7);
 // Changing the intended keeper during confirmation cancels the whole cleanup.
 oldApp.c.confirm=()=>{oldBook('first',15,s=>s.trip.title='Changed in another tab');return true};
 await oldApp.click('clean-local-demos');a.equal(TB.localIds(old).length,7);
 oldBook('first',10);oldApp.fire('storage',{key:TB.KEY});
 oldApp.c.confirm=()=>true;await oldApp.click('clean-local-demos');
 a.equal(TB.localIds(old).length,5);a.ok(tripRaw('first'));a.equal(tripRaw('other'),null);a.equal(tripRaw('extra'),null);
 a.doesNotMatch(main(oldApp),/清理重複 Demo/);
 for(const key of ['normal','copied','bad','does-not-exist','../first'])await oldApp.click('remove-local-demo',key);
 a.deepEqual(['edited','normal','copied','bad'].map(tripRaw),preserved);
 // An update in another tab while confirmation is displayed must win.
 oldApp.c.confirm=()=>{oldBook('edited',14,s=>s.trip.title='剛變更');return true};
 await oldApp.click('remove-local-demo','edited');a.equal(TB.load(old,'edited').data.trip.title,'剛變更');
 oldApp.c.confirm=()=>true;
 await oldApp.click('remove-local-demo','first');a.equal(tripRaw('first'),null);
 a.equal(oldApp.run('localBook'),'normal');
 oldApp.run("setTab('settings')");a.match(main(oldApp),/管理 Demo（1）/);
 a.equal((await boot(old)).run('localBook'),'normal');
 const count=TB.localIds(old).length;
 await oldApp.click('add-demo');a.equal(oldApp.run('localBook'),'edited');a.equal(TB.localIds(old).length,count);
 // A JSON backup restored by the user is an independent ordinary book, even if it is an exact copy.
 oldApp.run('createLocal(C.demoSeed())');const imported=oldApp.run('localBook');
 a.match(imported,/^book-/);a.equal(TB.localCatalogue(old).find(t=>t.id===imported).demo,'');
 await oldApp.click('remove-local-demo',imported);a.ok(tripRaw(imported));
 oldApp.run("chooseLocal('normal')");await oldApp.click('remove-local-demo','edited');
 a.equal(oldApp.run('localBook'),'normal');a.equal(tripRaw('edited'),null);
 // With a shared book on screen, a local cleanup must not touch login, draft, cloud save or active target.
 const cloudLs=new Storage(),online=await boot(cloudLs);
 await online.click('add-demo');const local=online.run('localBook');
 await online.run("TBCloud.login('A@example.test','test');");
 await online.run("cloudOpen('jeju-cloud')");online.run("setTab('library')");
 const scoped=online.run('selectionKey()'),authRaw=cloudLs.getItem(auth),prior=cloudLs.getItem(scoped);
 const other='travelbook.resume.v3.p.B';
 cloudLs.setItem(other,JSON.stringify({kind:'local',id:local}));
 const shared=online.run('JSON.stringify(state)'),saveCount=saves;
 await online.click('remove-local-demo',local);
 a.equal(online.run('cloud.id'),remote.id);a.equal(online.run('JSON.stringify(state)'),shared);
 a.equal(saves,saveCount);a.equal(cloudLs.getItem(auth),authRaw);a.equal(cloudLs.getItem(scoped),prior);
 a.equal(cloudLs.getItem(other),null);a.deepEqual(TB.localIds(cloudLs),[]);
 a.equal((await boot(cloudLs)).run('cloud.id'),remote.id);
 console.log('PASS: V3.0.1 local demo reuse, single delete, clean duplicates, legacy data, cancel, modified data, stale tabs, local and cloud isolation.');
}
async function searchTest({run,el,c}){
 const lat='33.4948988',lng='126.4893983';
 for(const query of ["Summer's House",'Summer’s House','Summers House','14-14, Sinseongmaeul-gil, 濟州市, 濟州','제주특별자치도 제주시 신성마을길 14-14']){
  const r=TB.addressHint(query,'韓國');a.equal(r.lat,lat);a.equal(r.lng,lng);a.ok(r.address.includes('신성마을길 14-14'));
 }
 a.equal(TB.addressHint("Summer's House",'日本'),null);
 a.equal(TB.addressHint("Summer's House",'Seoul'),null);
 a.equal(TB.addressHint('신성마을길 14-141'),null);
 for(const q of ['33.4948988, 126.4893983','33.4948988 126.4893983','33.4948988，126.4893983',
  'https://www.google.com/maps/place/Test/@33.1,126.0,15z/data=!4m1!3d33.4948988!4d126.4893983',
  'https://www.google.com/maps/search/?api=1&query=33.4948988%2C126.4893983',
  'https://maps.apple.com/?coordinate=33.4948988,126.4893983',
  'https://map.kakao.com/link/map/House,33.4948988,126.4893983',
  'https://map.naver.com/p/?lat=33.4948988&lng=126.4893983',
  'https://www.openstreetmap.org/?mlat=33.4948988&mlon=126.4893983']){
  const r=TB.parsePlaceInput(q).hit;a.equal(r?.lat,lat,q);a.equal(r.lng,lng);
 }
 for(const q of ['91,180','-10,-181','https://maps.app.goo.gl/example','https://naver.me/abcd',
  'https://example.com/?q=12,11','https://www.google.com/maps/@33.4,126.5,12z',
  'https://maps.apple.com/?ll=33.5,126.5','https://www.google.com.evil.invalid/maps?q=33,120']){
  a.ok(TB.parsePlaceInput(q)?.warning,q);a.deepEqual(TB.placeSearchLinks(q,'韓國'),[]);
 }
 a.equal(TB.parsePlaceInput('14-14, Sinseongmaeul-gil'),null);
 a.equal(TB.parsePlaceInput('0,0').hit.lat,'0');
 a.ok(TB.placeSearchLinks("Summer's House",'韓國').some(([name,url])=>name.includes('NAVER')&&decodeURIComponent(url).includes('신성마을길 14-14')));
 a.ok(TB.extraPlaceTerms("O'Brien Hotel").includes('OBrien Hotel'));
 a.ok(TB.extraPlaceTerms('20, Bongeunsa-ro').includes('Bongeunsa-ro 20'));
 c.navigator.onLine=false;
 run("setTab('itinerary');openAddPicker('region')");
 el('#add-keyword').value='Summer’s House';el('#add-area').value='濟州';
 await run("pickerSearch('region')");a.match(el('#picker-results').innerHTML,/門牌/);a.equal(run('addHits[0].lat'),lat);
 await run("plannerExtraAction('addpick-insert',addHits[0].id)");
 a.equal(run('state.events.at(-1).category'),'住宿');a.equal(run('state.events.at(-1).lng'),lng);
 a.equal(TB.savedPlaces(run('state'),'Summer','韓國')[0].source,'本旅程行程');
 run("editing={type:'hotel',id:''}");el('#geo-area').value='韓國';el('#geo-query').value="Summer's House";
 el('#editor [name=title]').value='自訂房名';
 await run("editorGeoSearch()");a.match(el('#geo-results').innerHTML,/신성마을길/);
 run("editorGeoSelect(editorGeoHits[0].id)");a.equal(el('#editor [name=lat]').value,lat);a.equal(el('#editor [name=title]').value,'自訂房名');
 a.match(el('#editor [name=address]').value,/14-14/);
 c.navigator.onLine=true;el('#geo-query').value='https://maps.app.goo.gl/little';
 await run('editorGeoSearch()');a.match(el('#geo-results').innerHTML,/複製/);a.equal(photon,0);
 a.match(el('#geo-results').innerHTML,/保留地圖連結/);
 await run("routeAction('route-keep-link','')");a.equal(el('#editor [name=map]').value,'https://maps.app.goo.gl/little');a.equal(el('#editor [name=lat]').value,'');
 el('#geo-query').value='Pine cafe';await run('editorGeoSearch()');a.equal(photon,1);
 a.match(el('#geo-results').innerHTML,/Cafe &amp; park/);
 el('#geo-query').value='missing';run('photonLast=0');await run('editorGeoSearch()');
 a.match(el('#geo-results').innerHTML,/查無相符/);a.match(el('#geo-results').innerHTML,/KakaoMap/);
}
test().catch(e=>{console.error(e.stack?.split('\n').map(s=>s.slice(0,240)).join('\n'));process.exitCode=1});

