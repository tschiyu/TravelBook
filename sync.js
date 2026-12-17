// Conservative three-way merge. No blind last-write-wins; unknown arrays and financial rows are atomic.
(function(root){'use strict';
const missing=Symbol('missing'), obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x), keys=x=>Object.keys(x), own=(x,k)=>Object.hasOwn(x,k)?x[k]:missing;
function equal(a,b){if(a===b)return true;if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((x,i)=>equal(x,b[i]));if(obj(a)&&obj(b))return keys(a).length===keys(b).length&&keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));return false;}
const collections=new Set(['members','events','expenses','shopping','tasks','places','repayments','flights','hotels','cars','packing','luggage','fileLinks','media','emergencyContacts']);
const atomic=new Set(['members','expenses','repayments','shopping','luggage','fileLinks','media','emergencyContacts']);
const records=a=>Array.isArray(a)&&a.every(x=>obj(x)&&typeof x.id==='string')&&new Set(a.map(x=>x.id)).size===a.length;
function merge(base,local,remote){
 // Shared-task completion is derived from per-member booleans; normalize legacy rows only when needed.
 const versions=[base,local,remote].map(x=>JSON.parse(JSON.stringify(x)));[base,local,remote]=versions;
 if(versions.some(v=>v.emergencyContacts))for(const v of versions)v.emergencyContacts??=[];
 const sharedIds=new Set(versions.flatMap(x=>(x.tasks||[]).filter(t=>!t.owner&&obj(t.memberDone)).map(t=>t.id)));
 for(const x of versions)for(const t of x.tasks||[])if(!t.owner&&sharedIds.has(t.id)){t.memberDone=Object.fromEntries((x.members||[]).map(m=>[m.id,t.memberDone===undefined?!!t.done:t.memberDone[m.id]===true]));t.done=false;}
 const conflicts=[];function fail(path){conflicts.push(path.join('.')||'旅程');return remote;}
 function walk(b,l,r,path){if(equal(l,r))return l;if(equal(b,l))return r;if(equal(b,r))return l;
  if(path.length===1&&collections.has(path[0])&&records(b)&&records(l)&&records(r)){
   const bm=new Map(b.map(x=>[x.id,x])),lm=new Map(l.map(x=>[x.id,x])),rm=new Map(r.map(x=>[x.id,x]));
   const all=[...new Set([...bm.keys(),...lm.keys(),...rm.keys()])], out=new Map();
   for(const id of all){const bv=bm.get(id)??missing,lv=lm.get(id)??missing,rv=rm.get(id)??missing;let v;
    if(atomic.has(path[0])&&!equal(lv,rv)&&!equal(bv,lv)&&!equal(bv,rv))v=fail([...path,id]);else v=walk(bv,lv,rv,[...path,id]);if(v!==missing)out.set(id,v);}
   // If both sides edit order, insert in the middle, or combine reorder with membership changes, ask user.
   const ids=a=>a.map(x=>x.id), bi=ids(b),li=ids(l),ri=ids(r);
   const simple=a=>equal(a.filter(id=>bm.has(id)),bi.filter(id=>a.includes(id)))&&a.every((id,i)=>bm.has(id)||a.slice(i).every(x=>!bm.has(x)));
   let order;if(equal(li,ri))order=li;else if(equal(li,bi))order=ri;else if(equal(ri,bi))order=li;else if(simple(li)&&simple(ri))order=[...bi,...li.filter(x=>!bm.has(x)),...ri.filter(x=>!bm.has(x)&&!lm.has(x))];else return fail([...path,'順序']);
   return order.filter(id=>out.has(id)).map(id=>out.get(id));
  }
  if(obj(b)&&obj(l)&&obj(r)){const o=Object.create(null);for(const k of new Set([...keys(b),...keys(l),...keys(r)])){if(path.length===0&&k==='updated'){o[k]=r[k];continue;}const v=walk(own(b,k),own(l,k),own(r,k),[...path,k]);if(v!==missing)o[k]=v;}return o;}
  // Concurrent delete vs edit, scalar clash, or unknown arrays.
  return fail(path);
 }
 const data=walk(base,local,remote,[]);if(!conflicts.length&&data?.tasks&&data?.members)for(const t of data.tasks)if(!t.owner&&obj(t.memberDone)){t.memberDone=Object.fromEntries(data.members.map(m=>[m.id,t.memberDone[m.id]===true]));t.done=data.members.filter(m=>!m.inactive).every(m=>t.memberDone[m.id]);}return {data:conflicts.length?null:JSON.parse(JSON.stringify(data)),conflicts};}
const api={merge,equal};root.TBSync=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
