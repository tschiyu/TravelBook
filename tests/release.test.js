// V1.0 release guards: auth races and scope-specific PWA cache (mocked APIs).
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=n=>fs.readFileSync(require.resolve('../'+n),'utf8');
async function auth(){
 const store=new Map(),url='https://demo.supabase.co';let resolveRefresh;
 const ok=x=>({ok:true,status:200,json:async()=>x});
 const login=(id,expires_at)=>({access_token:id+'-access',refresh_token:id+'-refresh',expires_at,user:{id,email:id+'@example.test'}});
 const c={TRAVELBOOK_CLOUD:{url,key:'sb_publishable_test'},sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},atob,AbortController,AbortSignal:{},setTimeout,clearTimeout,Date,fetch:async(path,opt)=>{
  assert.ok(opt.signal,'older browser gets AbortController signal');
  if(path.includes('grant_type=refresh_token'))return new Promise(r=>resolveRefresh=r);
  if(path.includes('grant_type=password'))return ok(login(JSON.parse(opt.body).email,JSON.parse(opt.body).email==='old'?1:Date.now()/1000+3600));
  throw Error('unexpected '+path);
 }};vm.createContext(c);vm.runInContext(read('cloud.js'),c);
 await c.TBCloud.login('old','pw');const pending=c.TBCloud.rpc('list');while(!resolveRefresh)await new Promise(r=>setImmediate(r));
 c.TBCloud.clear();await c.TBCloud.login('new','pw');resolveRefresh(ok(login('old',Date.now()/1000+3600)));await assert.rejects(pending,/登入狀態已變更/);assert.equal(c.TBCloud.user().id,'new');assert.ok([...store.values()][0].includes('new-access'));
 console.log('PASS: stale refresh cannot overwrite a new login; AbortController fallback.');
}
async function worker(){
 const events={},scope='https://example.test/TravelBook/',prefix='travelbook:'+scope+':',deleted=[],opened=[];let claimed=false,added=[];const cache={addAll:async a=>{added=a},add:async()=>{},match:async r=>({url:String(r.url||r)})};
 const c={URL,Request,Set,self:{registration:{scope},location:{origin:'https://example.test'},clients:{claim:async()=>{claimed=true}},addEventListener:(n,f)=>events[n]=f,skipWaiting:async()=>{}},caches:{open:async k=>{opened.push(k);return cache},keys:async()=>[prefix+'0.10.0',prefix+'1.0.0',prefix+'1.1.0',prefix+'1.1.1',prefix+'1.1.2',prefix+'1.1.3',prefix+'1.1.4',prefix+'1.2.0',prefix+'1.2.1',prefix+'1.2.2',prefix+'1.3.0',prefix+'1.3.1',prefix+'1.3.2',prefix+'1.3.3',prefix+'1.4.0',prefix+'1.4.1',prefix+'1.7.0',prefix+'1.8.0',prefix+'2.0.0','travelbook:https://example.test/Other/:1.0.1','travelbook-v0.10.0'],delete:async k=>deleted.push(k)},fetch:async()=>{throw Error('unexpected network')}};
 vm.createContext(c);vm.runInContext(read('sw.js'),c);
 async function life(n){let p;events[n]({waitUntil:x=>p=x});await p}
 await life('install');assert.ok(added.every(r=>r.cache==='reload'));assert.ok(added.some(r=>r.url.endsWith('media.js')));await life('activate');assert.deepEqual(deleted,[prefix+'0.10.0',prefix+'1.0.0',prefix+'1.1.0',prefix+'1.1.1',prefix+'1.1.2',prefix+'1.1.3',prefix+'1.1.4',prefix+'1.2.0',prefix+'1.2.1',prefix+'1.2.2',prefix+'1.3.0',prefix+'1.3.1',prefix+'1.3.2',prefix+'1.3.3',prefix+'1.4.0',prefix+'1.4.1',prefix+'1.7.0',prefix+'1.8.0',prefix+'2.0.0']);assert.ok(claimed);
 function request(url,mode='cors'){let p;events.fetch({request:{method:'GET',url,mode},respondWith:v=>p=v});return p;}
 assert.ok(await request(scope+'core.js'));assert.equal(request('https://demo.supabase.co/rest/v1/x'),undefined);assert.equal(request(scope+'unknown-private.json'),undefined);assert.equal(request(scope+'public-config.js'),undefined);assert.equal(request('https://example.test/Other/core.js'),undefined);assert.ok(await request(scope,'navigate'));assert.ok(opened.every(k=>k===prefix+'3.0.0'));
 console.log('PASS: fresh app shell, scope isolation, no external/private request caching.');
}
(async()=>{await auth();await worker()})().catch(e=>{console.error(e);process.exitCode=1});
