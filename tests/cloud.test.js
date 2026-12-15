// Mocked REST client and frontend state test. Does not prove Supabase policies.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),TB=require('../core.js');
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
(async()=>{
 const ss=store(),ls=store(),els=new Map();const el=s=>{if(!els.has(s))els.set(s,{innerHTML:'',textContent:'',style:{},addEventListener(){},focus(){},close(){},showModal(){}});return els.get(s)};
 const calls=[];let response=null;const c={TB,TRAVELBOOK_CLOUD:{url:'https://demo.supabase.co',key:'sb_publishable_test'},sessionStorage:ss,localStorage:ls,atob,fetch:async(url,req)=>{calls.push([url,req]);return JSON.parse(req.body).op==='capabilities'?{ok:true,status:200,json:async()=>({finance:3})}:response},AbortSignal,URLSearchParams,location:{hash:'',pathname:'/TravelBook/',search:'',origin:'https://demo.github.io'},history:{replaceState(){}},navigator:{onLine:true},document:{querySelector:el,addEventListener(){}},window:null,console,Intl,Date,setTimeout,clearTimeout,setInterval(){},addEventListener(){},scrollTo(){}};c.window=c;vm.createContext(c);
 const run=s=>vm.runInContext(s,c);for(const name of ['cloud.js','cloud-ui.js','app.js'])run(fs.readFileSync(require.resolve('../'+name),'utf8'));
 const ok=x=>({ok:true,status:200,json:async()=>x});const err=(message,status=400)=>({ok:false,status,json:async()=>({message})});
 response=ok({access_token:'access',refresh_token:'refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'owner',email:'owner@example.test'}});
 await run("TBCloud.login('owner@example.test','password123')");assert.ok(calls.at(-1)[0].includes('grant_type=password'));assert.equal(calls.at(-1)[1].headers.Authorization,undefined);
 const remote=TB.seed();remote.trip.title='私人旅程';c.remote=remote;run("cloudUse({id:'trip',revision:1,role:'admin',data:remote})");
 response=ok({revision:2});assert.equal(await run("commit({...C.clone(state),trip:{...state.trip,title:'雲端修改'}})"),true);assert.equal(run('cloud.revision'),2);assert.equal(calls.at(-1)[1].headers.Authorization,'Bearer access');assert.equal(JSON.parse(calls.at(-1)[1].body).args.revision,1);assert.equal(ls.getItem(TB.KEY),null);
 response=err('TB_CONFLICT');assert.equal(await run("commit({...C.clone(state),trip:{...state.trip,title:'衝突草稿'}})"),false);assert.equal(run('state.trip.title'),'雲端修改');assert.equal(run('cloud.draft.trip.title'),'衝突草稿');assert.equal(run('cloudWritable()'),false);
 response=ok({id:'trip',revision:3,role:'viewer',data:remote});await run('cloudRefresh()');assert.equal(run('cloud.role'),'viewer');assert.equal(run('cloudWritable()'),false);const n=calls.length;assert.equal(await run('commit(C.clone(state))'),false);assert.equal(calls.length,n);
 response=err('TB_FORBIDDEN',403);await run('cloudPoll()');assert.equal(run('cloud.locked'),true);assert.equal(run('cloud.draft'),null);assert.equal(run('state.trip.title'),'JEJU 2027');run('cloudSetLocal()');assert.equal(run('cloudWritable()'),true);assert.equal(run('state.trip.title'),'JEJU 2027');assert.equal(ls.getItem(TB.KEY),null);
 console.log('PASS: Auth REST header, cloud/local isolation, optimistic revision, conflict draft, viewer write guard, revoked access clearing, local fallback (mock).');
})().catch(e=>{console.error(e);process.exitCode=1});
