(function(root){'use strict';
const config=root.TRAVELBOOK_CLOUD||{};
const url=String(config.url||'').replace(/\/$/,'');const key=String(config.key||'');
const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&(key.startsWith('sb_publishable_')||legacyAnon(key));
function legacyAnon(k){try{return JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{return false}}
let session=null,refreshing=null,financeReady=false;
const slot='travelbook.auth.'+url;
try{if(configured){const raw=sessionStorage.getItem(slot);if(raw)session=JSON.parse(raw)}}catch{}
function store(s){if(session?.user?.id!==s?.user?.id)financeReady=false;session=s;try{s?sessionStorage.setItem(slot,JSON.stringify(s)):sessionStorage.removeItem(slot)}catch{}}
function clean(s){if(!s?.access_token||!s?.refresh_token||!s?.user?.id)throw Error('登入回應不完整');return {access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(Date.now()/1000)+(s.expires_in||3600),user:{id:s.user.id,email:s.user.email}}}
async function request(path,body,token){if(!configured)throw Error('尚未設定 Supabase');const h={'apikey':key,'Content-Type':'application/json'};if(token)h.Authorization='Bearer '+token;const res=await fetch(url+path,{method:'POST',headers:h,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(20000)});let out;try{out=await res.json()}catch{out=null}if(!res.ok){const e=Error(out?.message||out?.msg||out?.error_description||out?.error||`HTTP ${res.status}`);e.status=res.status;throw e}return out}
async function login(email,password){const s=await request('/auth/v1/token?grant_type=password',{email,password});store(clean(s));return session.user}
async function signup(email,password,redirect){const s=await request('/auth/v1/signup?redirect_to='+encodeURIComponent(redirect),{email,password});if(s?.access_token)store(clean(s));return !!s?.access_token}
async function token(){if(!session)throw Error('請先登入');if(session.expires_at>Date.now()/1000+60)return session.access_token;if(!refreshing)refreshing=(async()=>{try{const s=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:session.refresh_token});store(clean(s));return session.access_token}catch(e){if(e.status===400||e.status===401||e.status===403)store(null);throw e}finally{refreshing=null}})();return refreshing}
async function rpc(op,args={}){const t=await token();if(!financeReady){let c;try{c=await request('/rest/v1/rpc/tb_action',{op:'capabilities',args:{}},t)}catch(e){if(/TB_FORBIDDEN|TB_UNKNOWN_ACTION/.test(e.message))throw Error('TB_CLIENT_UPDATE');throw e}if(c?.db_api!==1||c?.data_schema!==2||c?.finance!==3||c?.planner!==4||c?.sync!==1||c?.media!==1)throw Error('TB_CLIENT_UPDATE');financeReady=true;}return request('/rest/v1/rpc/tb_action',{op,args:{...args,api:1,schema:2,sync:1,media:1}},t)}
async function logout(){try{if(session)await request('/auth/v1/logout?scope=local',{},await token())}finally{store(null)}}
// Storage authorization is enforced by the private bucket's RLS, not this client.
async function storage(path,{method='POST',body,contentType='application/json',binary=false}={}){const t=await token();const headers={apikey:key,Authorization:'Bearer '+t};if(body!==undefined)headers['Content-Type']=contentType;const r=await fetch(url+'/storage/v1/'+path,{method,headers,body,cache:'no-store',signal:AbortSignal.timeout(30000)});if(!r.ok){let msg;try{const j=await r.json();msg=j.message||j.error}catch{}throw Error(msg||'Storage HTTP '+r.status)}return binary?r.blob():r.json()}
const api={configured,storage,user:()=>session?.user||null,login,signup,rpc,logout,clear:()=>store(null)};
root.TBCloud=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
