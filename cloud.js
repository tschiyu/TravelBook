(function(root){'use strict';
const config=root.TRAVELBOOK_CLOUD||{};
const url=String(config.url||'').replace(/\/$/,'');const key=String(config.key||'');
const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&(key.startsWith('sb_publishable_')||legacyAnon(key));
function legacyAnon(k){try{return JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{return false}}
let session=null,refreshing=null,financeReady=false,authEpoch=0;
// The project URL scopes both the persistent session and the last open cloud trip.
// Only the response fields in clean() are stored. A recovery credential is memory-only.
const slot='travelbook.auth.'+url;
const durableKey='travelbook.v3.session.'+url;
let durable=false,authListener=null;
function decode(raw){
 if(!raw)return null;
 try{
  const s=JSON.parse(raw);
  if(!Number.isFinite(s.expires_at))return null;
  return clean(s);
 }catch{return null}
}
function readPersistent(){try{return decode(localStorage.getItem(durableKey))}catch{return null}}
function store(s){
 if(session?.user?.id!==s?.user?.id)financeReady=false;
 session=s;durable=false;
 // Remove the old per-tab slot, including after explicit logout or password reset.
 try{sessionStorage.removeItem(slot)}catch{}
 try{
  if(!s)localStorage.removeItem(durableKey);
  else{localStorage.setItem(durableKey,JSON.stringify(s));durable=true;}
 }catch{
  try{localStorage.removeItem(durableKey)}catch{}
  try{if(s)sessionStorage.setItem(slot,JSON.stringify(s))}catch{}
 }
}
if(configured){
 session=readPersistent();durable=!!session;
 try{
  const previous=decode(sessionStorage.getItem(slot));
  if(!session&&previous)store(previous);
  else sessionStorage.removeItem(slot);
 }catch{}
}
function acceptExternalSession(next){
 const changed=next?.user?.id!==session?.user?.id;
 session=next;durable=!!next;
 if(changed){authEpoch++;financeReady=false;authListener?.();}
}
root.addEventListener?.('storage',e=>{
 if(!configured||recovery||recoveryError||e.key!==durableKey&&e.key!==null)return;
 if(session&&!durable)return;
 acceptExternalSession(readPersistent());
});
function ensureSession(epoch){
 if(epoch!==authEpoch)throw Error('登入狀態已變更');
 if(!durable)return;
 const saved=readPersistent();
 if(saved?.user?.id!==session?.user?.id){
  acceptExternalSession(saved);
  throw Error('登入狀態已變更');
 }
 if(saved&&saved.refresh_token!==session.refresh_token)session=saved;
}

function clean(s){if(typeof s?.access_token!=='string'||!s.access_token||typeof s.refresh_token!=='string'||!s.refresh_token||typeof s.user?.id!=='string'||!s.user.id)throw Error('登入回應不完整');return {access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(Date.now()/1000)+(s.expires_in||3600),user:{id:s.user.id,email:s.user.email}}}
async function timedFetch(path,options,ms){if(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function')return fetch(path,{...options,signal:AbortSignal.timeout(ms)});if(typeof AbortController==='undefined')return fetch(path,options);const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);try{return await fetch(path,{...options,signal:controller.signal})}finally{clearTimeout(timer)}}
async function request(path,body,token,method='POST',ms=20000){if(!configured)throw Error('尚未設定 Supabase');const h={'apikey':key,'Content-Type':'application/json'};if(token)h.Authorization='Bearer '+token;const res=await timedFetch(url+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'},ms);let out;try{out=await res.json()}catch{out=null}if(!res.ok){const e=Error(out?.message||out?.msg||out?.error_description||out?.error||`HTTP ${res.status}`);e.status=res.status;throw e}return out}
async function login(email,password){const epoch=++authEpoch;const s=await request('/auth/v1/token?grant_type=password',{email,password});if(epoch!==authEpoch)throw Error('登入狀態已變更');store(clean(s));return session.user}
async function signup(email,password,redirect){const epoch=++authEpoch;const s=await request('/auth/v1/signup?redirect_to='+encodeURIComponent(redirect),{email,password});if(epoch!==authEpoch)throw Error('登入狀態已變更');if(s?.access_token)store(clean(s));return !!s?.access_token}
async function token(rejected=''){
 const epoch=authEpoch;
 ensureSession(epoch);
 if(!session)throw Error('請先登入');
 if(session.access_token!==rejected&&session.expires_at>Date.now()/1000+60)return session.access_token;
 if(refreshing?.epoch===epoch)return refreshing.promise;
 const task={epoch};refreshing=task;
 async function rotate(){
  // A different tab may already have rotated the single-use refresh token.
  ensureSession(epoch);
  if(session.access_token!==rejected&&session.expires_at>Date.now()/1000+60)return session.access_token;
  const previous=session.refresh_token;
  try{
   const result=clean(await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:previous}));
   ensureSession(epoch);
   if(result.user.id!==session.user.id)throw Error('登入狀態已變更');
   if(previous===session.refresh_token)store(result);
   return session.access_token;
  }catch(e){
   ensureSession(epoch);
   if(session&&previous!==session.refresh_token)return session.access_token;
   if([400,401,403].includes(e.status)){authEpoch++;store(null);}
   throw e;
  }
 }
 const locks=root.navigator?.locks;
 task.promise=(durable&&locks?.request?locks.request(durableKey,rotate):rotate())
  .finally(()=>{if(refreshing===task)refreshing=null});
 return task.promise;
}
async function rpc(op,args={}){
 const epoch=authEpoch;
 let t=await token();
 ensureSession(epoch);
 const call=async payload=>{
  const endpoint='/rest/v1/rpc/tb_action';
  try{return await request(endpoint,payload,t)}
  catch(e){
   ensureSession(epoch);
   // Only retry a pre-execution rejection by the JWT gateway. Never replay a save on a timeout.
   if(e.status!==401||!/JWT expired|token (?:has )?expired|expired (?:JWT|token)/i.test(e.message))throw e;
   t=await token(t);ensureSession(epoch);
   return request(endpoint,payload,t);
  }
 };
 if(!financeReady){
  let c;
  try{c=await call({op:'capabilities',args:{}})}
  catch(e){if(/TB_FORBIDDEN|TB_UNKNOWN_ACTION/.test(e.message))throw Error('TB_CLIENT_UPDATE');throw e}
  ensureSession(epoch);
  if(c?.db_api!==1||c?.data_schema!==2||c?.finance!==3||c?.planner!==4||c?.sync!==1||c?.media!==1)throw Error('TB_CLIENT_UPDATE');
  financeReady=true;
 }
 const out=await call({op,args:{...args,api:1,schema:2,sync:1,media:1}});
 ensureSession(epoch);
 return out;
}
async function logout(){
 // Clear this device immediately, including if the network call is interrupted.
 const access=session?.access_token;
 authEpoch++;store(null);
 if(access)await request('/auth/v1/logout?scope=local',{},access);
}

// Storage authorization is enforced by the private bucket's RLS, not this client.
async function storage(path,{method='POST',body,contentType='application/json',binary=false}={}){const epoch=authEpoch,t=await token();ensureSession(epoch);const headers={apikey:key,Authorization:'Bearer '+t};if(body!==undefined)headers['Content-Type']=contentType;const r=await timedFetch(url+'/storage/v1/'+path,{method,headers,body,cache:'no-store'},30000);if(!r.ok){let msg;try{const j=await r.json();msg=j.message||j.error}catch{}throw Error(msg||'Storage HTTP '+r.status)}const result=await (binary?r.blob():r.json());ensureSession(epoch);return result}
// Recovery tokens are memory-only and never promoted to the normal travel session.
let recovery=null,recoveryError='';
try{if(configured&&root.location){const h=new URLSearchParams(root.location.hash.slice(1));const isRecovery=h.get('type')==='recovery'||new URLSearchParams(root.location.search).get('tb_recovery')==='1';if(isRecovery){authEpoch++;store(null);try{sessionStorage.removeItem('tb.activeTrip')}catch{};const t=h.get('access_token');recovery=t&&h.get('type')==='recovery'?t:null;recoveryError=recovery?'':'重設連結無效或已過期，請重新寄送。';root.history.replaceState(null,'',root.location.pathname);}}}catch{recovery=null;recoveryError='重設連結無法讀取，請重新寄送。'}
async function resetEmail(email,redirect){await request('/auth/v1/recover?redirect_to='+encodeURIComponent(redirect),{email});}
function checkPassword(p){if(typeof p!=='string'||p.length<8||p.length>128)throw Error('新密碼需 8–128 字元');}
async function changePassword(oldPassword,newPassword){checkPassword(newPassword);if(!session)throw Error('請先登入');const epoch=authEpoch,id=session.user.id,email=session.user.email;const fresh=clean(await request('/auth/v1/token?grant_type=password',{email,password:oldPassword}));if(epoch!==authEpoch||fresh.user.id!==id)throw Error('登入狀態已變更');let done=false;try{await request('/auth/v1/user',{password:newPassword},fresh.access_token,'PUT');done=true;}finally{try{await request('/auth/v1/logout?scope='+(done?'global':'local'),{},fresh.access_token)}catch{}if(done&&epoch===authEpoch){authEpoch++;store(null)}}}
async function finishRecovery(newPassword){checkPassword(newPassword);const t=recovery;if(!t)throw Error('重設連結無效，請重新寄送');await request('/auth/v1/user',undefined,t,'GET');if(t!==recovery)throw Error('重設狀態已變更');await request('/auth/v1/user',{password:newPassword},t,'PUT');recovery=null;recoveryError='';try{await request('/auth/v1/logout?scope=global',{},t)}catch{}authEpoch++;store(null);}
function cancelRecovery(){recovery=null;recoveryError='';authEpoch++;store(null)}
const api={configured,project:url,persistent:()=>durable,onSessionChange:fn=>{authListener=fn},storage,resetEmail,changePassword,finishRecovery,cancelRecovery,recoveryState:()=>recovery?'ready':recoveryError?'error':'',user:()=>session?.user||null,login,signup,rpc,logout,clear:()=>{authEpoch++;store(null)}};
root.TBCloud=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
