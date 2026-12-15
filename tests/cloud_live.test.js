// Optional real Supabase verification. Use a dedicated test project and THREE manually confirmed test accounts.
// Environment: TB_URL, TB_KEY, TB_ADMIN_EMAIL/PASSWORD, TB_EDITOR_EMAIL/PASSWORD, TB_VIEWER_EMAIL/PASSWORD.
// Creates a disposable trip, leaves it for dashboard cleanup; never run against personal trip data.
const assert=require('node:assert/strict'),C=require('../core.js');
const url=process.env.TB_URL?.replace(/\/$/,'')||'',key=process.env.TB_KEY||'';
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!key.startsWith('sb_publishable_'))throw Error('Set TB_URL and TB_KEY (publishable key only).');
async function post(path,body,token){const r=await fetch(url+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});const x=await r.json();if(!r.ok)throw Error(x.message||x.msg||JSON.stringify(x));return x}
async function login(role){return post('/auth/v1/token?grant_type=password',{email:process.env['TB_'+role+'_EMAIL'],password:process.env['TB_'+role+'_PASSWORD']})}
const rpc=(u,op,args={})=>post('/rest/v1/rpc/tb_action',{op,args:{...args,client:C.VERSION}},u?.access_token);
(async()=>{const [a,b,c]=await Promise.all(['ADMIN','EDITOR','VIEWER'].map(login));const data=C.seed();data.trip.title='TravelBook TEST '+new Date().toISOString();const {id}=await rpc(a,'create',{data});console.log('Disposable test trip:',id);
 await assert.rejects(rpc(null,'list'));await assert.rejects(rpc(b,'get',{id}),/TB_FORBIDDEN/);
 const eb=await rpc(a,'invite',{id,email:b.user.email,role:'editor'});await assert.rejects(rpc(c,'accept',{token:eb.token}),/TB_INVITE_EMAIL/);await rpc(b,'accept',{token:eb.token});await assert.rejects(rpc(b,'accept',{token:eb.token}),/TB_INVITE_INVALID/);
 const ec=await rpc(a,'invite',{id,email:c.user.email,role:'viewer'});await rpc(c,'accept',{token:ec.token});assert.equal((await rpc(c,'get',{id})).role,'viewer');await assert.rejects(rpc(c,'save',{id,revision:1,data}),/TB_FORBIDDEN/);await assert.rejects(rpc(b,'invite',{id,email:c.user.email,role:'editor'}),/TB_FORBIDDEN/);
 assert.equal((await rpc(b,'save',{id,revision:1,data})).revision,2);await assert.rejects(rpc(a,'save',{id,revision:1,data}),/TB_CONFLICT/);
 const rev=await rpc(a,'invite',{id,email:b.user.email,role:'editor'});const m=await rpc(a,'manage',{id});const i=m.invites.find(x=>x.email===b.user.email);await rpc(a,'revoke',{id,target:i.id});await assert.rejects(rpc(b,'accept',{token:rev.token}),/TB_INVITE_INVALID/);
 await rpc(a,'member_role',{id,target:b.user.id,role:'viewer'});await assert.rejects(rpc(b,'save',{id,revision:2,data}),/TB_FORBIDDEN/);await rpc(a,'remove',{id,target:b.user.id});await assert.rejects(rpc(b,'get',{id}),/TB_FORBIDDEN/);
 const direct=await fetch(url+'/rest/v1/tb_trips?select=*',{headers:{apikey:key,Authorization:'Bearer '+a.access_token}});assert.ok(!direct.ok||JSON.stringify(await direct.json())==='[]');console.log('PASS: real Auth, non-member/anon denial, invitation binding/replay/revocation, viewer denial, optimistic conflict, role change, removal, direct table isolation.');
})().catch(e=>{console.error(e.message);process.exitCode=1});
