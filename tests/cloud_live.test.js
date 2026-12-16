// Optional real Supabase verification. Use a dedicated test project and THREE manually confirmed test accounts.
// Environment: TB_URL, TB_KEY, TB_ADMIN_EMAIL/PASSWORD, TB_EDITOR_EMAIL/PASSWORD, TB_VIEWER_EMAIL/PASSWORD.
// Creates and deletes only a disposable trip; never run against personal trip data.
const assert=require('node:assert/strict'),C=require('../core.js');
const url=process.env.TB_URL?.replace(/\/$/,'')||'',key=process.env.TB_KEY||'';
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!key.startsWith('sb_publishable_'))throw Error('Set TB_URL and TB_KEY (publishable key only).');
async function post(path,body,token){const r=await fetch(url+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});const x=await r.json();if(!r.ok)throw Error(x.message||x.msg||JSON.stringify(x));return x}
async function login(role){return post('/auth/v1/token?grant_type=password',{email:process.env['TB_'+role+'_EMAIL'],password:process.env['TB_'+role+'_PASSWORD']})}
const rpc=(u,op,args={})=>post('/rest/v1/rpc/tb_action',{op,args:{...args,api:C.DB_API_VERSION,schema:C.DATA_SCHEMA_VERSION,sync:1,media:1}},u?.access_token);
(async()=>{const [a,b,c]=await Promise.all(['ADMIN','EDITOR','VIEWER'].map(login));const data=C.seed();data.luggage.push({id:'test-luggage',owner:'m1',leg:'去程',kind:'托運',limit:'20',actual:'19',note:''});data.packing.push({id:'test-packing',owner:'m1',title:'測試用品',kind:'手提',qty:1,weight:'0.1',packed:true,note:''});data.trip.title='TravelBook TEST '+new Date().toISOString();const {id}=await rpc(a,'create',{data});await assert.rejects(post('/rest/v1/rpc/tb_action',{op:'list',args:{api:1}},a.access_token),/TB_CLIENT_UPDATE/);console.log('Disposable test trip:',id);
 await assert.rejects(rpc(null,'list'));await assert.rejects(rpc(b,'get',{id}),/TB_FORBIDDEN/);
 const link=(u,target,previous,traveler)=>rpc(u,'link_traveler',{id,target:target.user.id,previous,traveler});
 await link(a,a,'','m1');
 assert.equal((await rpc(a,'get',{id})).my_traveler,'m1');
 const eb=await rpc(a,'invite',{id,email:b.user.email,role:'editor',traveler:'m2'});
 await assert.rejects(link(a,a,'m1','m2'),/TB_TRAVELER_BUSY/);
 await assert.rejects(rpc(c,'accept',{token:eb.token}),/TB_INVITE_EMAIL/);await rpc(b,'accept',{token:eb.token});await assert.rejects(rpc(b,'accept',{token:eb.token}),/TB_INVITE_INVALID/);
 assert.equal((await rpc(b,'get',{id})).my_traveler,'m2');
 await assert.rejects(link(b,b,'m2','m3'),/TB_FORBIDDEN/);
 await assert.rejects(link(a,b,'m2','m1'),/TB_TRAVELER_BUSY/);
 const ec=await rpc(a,'invite',{id,email:c.user.email,role:'viewer'});await rpc(c,'accept',{token:ec.token});
 await link(a,c,'','m3');
 const visible=await rpc(c,'get',{id});
 assert.equal(visible.my_traveler,'m3');
 assert.equal(visible.data.my_traveler,undefined);
 assert.equal(visible.owner_traveler,undefined);
 await assert.rejects(link(a,c,'','m4'),/TB_TRAVELER_CHANGED/);
 assert.equal(visible.role,'viewer');assert.deepEqual(visible.data.luggage,data.luggage);assert.deepEqual(visible.data.packing,data.packing);await assert.rejects(rpc(c,'save',{id,revision:1,data}),/TB_FORBIDDEN/);await assert.rejects(rpc(b,'invite',{id,email:c.user.email,role:'editor'}),/TB_FORBIDDEN/);
 // Private bucket verification. Only synthetic 1x1 PNG, no personal data.
 const filename=id+'/photo-00000000-0000-4000-8000-000000000000-test.png';
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jX1sAAAAASUVORK5CYII=','base64');
 const st=(u,path,method='GET',body,ct)=>fetch(url+'/storage/v1/'+path,{method,headers:{apikey:key,...(u?{Authorization:'Bearer '+u.access_token}:{}),...(ct?{'Content-Type':ct}:{})},body});
 const object='object/travelbook-private/'+filename, read='object/authenticated/travelbook-private/'+filename;
 assert.ok(!(await st(c,object,'POST',png,'image/png')).ok,'viewer upload must fail');
 assert.ok((await st(b,object,'POST',png,'image/png')).ok,'editor upload');
 assert.ok((await st(c,read)).ok,'viewer read');assert.ok(!(await st(null,read)).ok,'anonymous read denied');
 assert.ok(!(await st(null,'object/public/travelbook-private/'+filename)).ok,'public read denied');
 await st(b,'object/travelbook-private','DELETE',JSON.stringify({prefixes:[filename]}),'application/json');assert.ok((await st(a,read)).ok,'editor cannot remove file');
 // Soft deletion is tested below; permanent purge still requires removal of attachments.
 assert.ok((await st(a,'object/travelbook-private','DELETE',JSON.stringify({prefixes:[filename]}),'application/json')).ok,'admin file deletion');assert.ok(!(await st(a,read)).ok,'file deleted');
 await assert.rejects(rpc(b,'delete_trip',{id,revision:1,confirmation:'DELETE '+id.slice(-8)}),/TB_FORBIDDEN/);
 data.members[1].inactive=true;
 assert.equal((await rpc(b,'save',{id,revision:1,data})).revision,2);
 assert.equal((await rpc(b,'get',{id})).my_traveler,null);
 await assert.rejects(rpc(a,'save',{id,revision:1,data}),/TB_CONFLICT/);
 const rev=await rpc(a,'invite',{id,email:b.user.email,role:'editor'});const m=await rpc(a,'manage',{id});const i=m.invites.find(x=>x.email===b.user.email);await rpc(a,'revoke',{id,target:i.id});await assert.rejects(rpc(b,'accept',{token:rev.token}),/TB_INVITE_INVALID/);
 await rpc(a,'member_role',{id,target:b.user.id,role:'viewer'});await assert.rejects(rpc(b,'save',{id,revision:2,data}),/TB_FORBIDDEN/);await rpc(a,'remove',{id,target:b.user.id});await assert.rejects(rpc(b,'get',{id}),/TB_FORBIDDEN/);
 const confirmation='DELETE '+id.slice(-8);await assert.rejects(rpc(c,'delete_trip',{id,revision:2,confirmation}),/TB_FORBIDDEN/);await assert.rejects(rpc(a,'delete_trip',{id,revision:1,confirmation}),/TB_CONFLICT/);await assert.rejects(rpc(a,'delete_trip',{id,revision:2,confirmation:'wrong'}),/TB_INVALID_CONFIRMATION/);const twin=await rpc(a,'create',{data});console.log('Disposable duplicate trip:',twin.id);assert.notEqual(twin.id,id);assert.equal((await rpc(a,'history',{id})).length,1);await assert.rejects(rpc(c,'history',{id}),/TB_FORBIDDEN/);await rpc(a,'delete_trip',{id,revision:2,confirmation});assert.ok((await rpc(a,'trash_list')).some(t=>t.id===id));await assert.rejects(rpc(a,'get',{id}),/TB_FORBIDDEN/);await assert.rejects(rpc(c,'get',{id}),/TB_FORBIDDEN/);assert.equal((await rpc(a,'get',{id:twin.id})).id,twin.id);await rpc(a,'restore_trip',{id,revision:3});assert.equal((await rpc(a,'get',{id})).revision,4);await rpc(a,'restore_version',{id,revision:4,version:1});assert.equal((await rpc(a,'get',{id})).revision,5);await rpc(a,'delete_trip',{id,revision:5,confirmation});await rpc(a,'purge_trip',{id,revision:6,confirmation:'PURGE '+id.slice(-8)});await rpc(a,'delete_trip',{id:twin.id,revision:1,confirmation:'DELETE '+twin.id.slice(-8)});await rpc(a,'purge_trip',{id:twin.id,revision:2,confirmation:'PURGE '+twin.id.slice(-8)});
 const direct=await fetch(url+'/rest/v1/tb_trips?select=*',{headers:{apikey:key,Authorization:'Bearer '+a.access_token}});assert.ok(!direct.ok||JSON.stringify(await direct.json())==='[]');console.log('PASS: real Auth, non-member/anon denial, invitation binding/replay/revocation, viewer denial, optimistic conflict, role change, removal, direct table isolation.');
})().catch(e=>{console.error(e.message);process.exitCode=1});
