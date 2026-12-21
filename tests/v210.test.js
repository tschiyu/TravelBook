// Standalone Node smoke/regression suite. No network or cloud credentials.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict');
const TB=require('../core.js'),source=f=>fs.readFileSync(require.resolve('../'+f),'utf8');
const nodes=new Map(),stored=new Map(),listeners={},calls=[];
const sample='data:image/jpeg;base64,/9j/2Q==';
const field={dataset:{},value:''};
function el(s){
 if(!nodes.has(s))nodes.set(s,{value:'',innerHTML:'',textContent:'',dataset:{},style:{},attributes:{},
   addEventListener(){},focus(){},setAttribute(k,v){this.attributes[k]=v},showModal(){this.open=true},close(){this.open=false},
   querySelector:el,getContext(){return {fillRect(){},drawImage(...args){calls.push(args)}}},toDataURL(){return sample}});
 return nodes.get(s);
}
let who=null,reply;
const ctx=vm.createContext({TB,console,Date,Intl,URL,Blob,atob,crypto,
 navigator:{onLine:true},window:{addEventListener(){},scrollTo(){}},
 localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)},
 document:{createElement:el,querySelector:el,querySelectorAll:s=>s==='select[data-binding]'?[field]:[],
 addEventListener:(k,fn)=>(listeners[k]??=[]).push(fn)},
 setTimeout:()=>0,clearTimeout(){},setInterval(){},confirm:()=>true,
 TBCloud:{user:()=>who,configured:false,rpc:async(op,body)=>{calls.push({op,body});return reply}}});
const run=s=>vm.runInContext(s,ctx), copy=x=>JSON.parse(JSON.stringify(x));
for(const file of ['sync','cloud-ui','planner','tools','assistant','media','app'])run(source(file+'.js'));
(async()=>{
 a.equal(TB.VERSION,'4.0.0');
 const fit={mode:'fit',zoom:1,x:50,y:50};
 a.deepEqual(copy(run('coverFrame(null)')),fit);
 a.deepEqual(copy(run('coverFrame({mode:"fill",zoom:99,x:-5,y:1000})')),{mode:'fill',zoom:3,x:0,y:100});
 a.deepEqual(copy(run('mediaCropRect(1260,959,2.4)')),{x:0,y:217,w:1260,h:525});
 for(const [w,h] of [[1260,959],[400,1500],[4000,200],[1200,500],[500,500]]){
   ctx.img={naturalWidth:w,naturalHeight:h};
   run("mediaOpen('cover','cover','photo');mediaSession.img=img;mediaSession.file={};mediaPreview()");
   a.deepEqual(calls.at(-1).slice(1,5),[0,0,w,h]);
   a.equal(el('#crop-fit').attributes['aria-pressed'],'true');
   run("adjustFrame('crop','fill')");
   a.equal(el('#crop-sliders').hidden,false);
   run("mediaSession.crop.zoom=2;mediaSession.crop.x=100;mediaSession.crop.y=100;mediaPreview()");
   const [,x,y,cw,ch]=calls.at(-1);
   a.ok(Math.abs(cw/ch-2.4)<1e-6&&Math.abs(x+cw-w)<1e-5&&Math.abs(y+ch-h)<1e-5);
   await run("mediaLocalData(img)");
   a.deepEqual(calls.at(-1).slice(1,5),[0,0,w,h]);
   run("adjustFrame('crop','reset');adjustFrame('crop','fit');mediaClose()");
   run("editing={type:'new-trip',frame:coverFrame(),coverImage:img};newCoverPreview()");
   a.deepEqual(calls.at(-1).slice(1,5),[0,0,w,h]);
   a.equal(el('#new-cover-crop-fit').attributes['aria-pressed'],'true');
   run("adjustFrame('new-cover-crop','fill');newCoverClear();editing=null");
 }
 ctx.img={naturalWidth:1260,naturalHeight:959};
 run("mediaOpen('cover','cover','photo');mediaSession.img=img;mediaSession.file={};mediaPreview()");
 // On the map, dragging upwards reveals the lower edge. The locked axis stays centred.
 run("adjustFrame('crop','fill')");
 const canvas=el('#media-canvas');
 canvas.id='media-canvas';
 canvas.getBoundingClientRect=()=>({width:360,height:150});
 canvas.setPointerCapture=pid=>a.equal(pid,17);
 for(const listener of listeners.pointerdown)listener({target:canvas,button:0,pointerId:17,clientX:80,clientY:190});
 canvas.onpointermove({pointerId:17,clientX:20,clientY:10});
 a.equal(run("mediaSession.crop.y"),100);a.equal(run("mediaSession.crop.x"),50);
 a.equal(el('#crop-x').disabled,true);a.equal(el('#crop-y').disabled,false);
 canvas.onlostpointercapture();a.equal(canvas.onpointermove,null);
 run("adjustFrame('crop','reset');adjustFrame('crop','fit')");
 await run("mediaSave()");
 let m=TB.mediaFor(TB.load(ctx.localStorage).data,'cover','cover')[0];
 a.deepEqual(m.frame,fit);a.equal(m.src,sample);
 a.match(run("home()"),/cover-image cover-fit/);a.match(run("home()"),/查看大圖/);
 run("mediaOpen('cover','cover','photo');mediaSession.reuse=state.media[0];mediaSession.img=img;mediaSession.file={};mediaSession.crop=coverFrame({mode:'fill',x:0,y:100,zoom:2});");
 await run('mediaSave()');
 a.match(run('home()'),/cover-image cover-fill/);a.match(run('home()'),/top:-100%/);
 a.equal(run("state.media.length"),1);a.equal(run("state.media[0].src"),sample);
 a.equal(run("coverMarkup({id:'a',frame:{mode:'fill',x:'10;evil',zoom:'3px'}}).includes('evil')"),false);
 a.match(run("coverMarkup({id:'a'})"),/cover-fit/);
 // Exports match the chosen framing. A banner does not embed the entire uncropped photo.
 ctx.coverSrc=sample;
 run("mediaDecode=async()=>img");
 a.equal(await run("mediaForBooklet({type:'cover',src:coverSrc})"),sample);
 await run("mediaForBooklet({type:'cover',src:coverSrc,frame:{mode:'fill',zoom:1,y:100}})");
 a.deepEqual(calls.at(-1).slice(1,5),[0,434,1260,525]);
 await run("mediaForBooklet({type:'cover',frame:{mode:'fit'}},{})");
 a.deepEqual(calls.at(-1).slice(1,5),[0,0,1260,959]);
 a.match(run("bookletHTML(state,{images:{cover:coverSrc}})"),/book-cover-photo\{[^}]*object-fit:contain/);
 run("mediaOpen('cover','cover','photo')");
 await run("useExistingCover()");
 a.equal(run("mediaSession.crop.mode"),'fill');
 run("adjustFrame('crop','fit')");
 await run("mediaSave()");
 a.equal(run("state.media[0].frame.mode"),'fit');
 a.equal(run("state.media[0].src"),sample);
 const base=TB.seed();ctx.base=base;
 run("state=C.clone(base);storeLocalTraveler('m1');setTab('settings')");
 a.match(el('#main').innerHTML,/成人 1（本人）/);
 a.match(run('tasks()'),/成人 1（本人）/);
 a.match(run('expenses()'),/成人 1（本人）/);
 a.equal(run("peopleOptions().find(m=>m[0]==='m1')[1]"),'成人 1（本人）');
 a.equal(run("draftTravelerId(base,'c0')"),'m8');
 a.ok(!run("JSON.stringify(state)").includes('本人'));
 a.equal(await run("mutate(n=>{n.members[0].inactive=true})"),true);a.equal(run("localTraveler()"),'');
 run("storeLocalTraveler('m2')");await run("commit(C.clone(base),{recover:true})");a.equal(run('myTraveler()'),'');
 run("storeLocalTraveler('m2')");
 who={id:'owner',email:'owner@example.invalid'};
 run("cloudUse({id:'trip',revision:1,role:'admin',my_traveler:'m1',data:base});cloud.management={owner_traveler:'m1',members:[{id:'friend',role:'viewer',email:'friend@example.invalid',traveler:null}],invites:[{email:'other@example.invalid',traveler:'m3',expires_at:'2099-01-01'}]}");
 a.equal(run('myTraveler()'),'m1');a.ok(run("travelerTaken().has('m3')"));a.match(run("inviteTraveler()"),/name="traveler"/);
 a.match(run('settings()'),/owner@example.invalid/);a.match(run('settings()'),/friend@example.invalid/);
 field.dataset={binding:'friend',previous:''};field.value='m1';
 const count=calls.length;await run("linkTraveler('friend')");a.equal(calls.length,count);
 field.value='m3';await run("linkTraveler('friend')");a.equal(calls.length,count);
 field.value='m2';reply={ok:true};await run("linkTraveler('friend')");
 a.deepEqual(copy(calls.at(-1)),{op:'link_traveler',body:{id:'trip',target:'friend',traveler:'m2',previous:''}});
 a.equal(run("cloud.management.members[0].traveler"),'m2');
 a.equal(run("myTraveler()"),'m1');a.ok(!JSON.stringify(run('state')).includes('example.invalid'));
 field.dataset={binding:'owner',previous:'m1'};field.value='';await run("linkTraveler('owner')");
 a.equal(run('myTraveler()'),'');
 who={id:'friend',email:'friend@example.invalid'};
 run("cloudUse({id:'trip',revision:1,role:'viewer',my_traveler:'m2',data:base})");
 a.equal(run("memberName('m1')"),'成人 1');a.equal(run("memberName('m2')"),'成人 2（本人）');
 a.doesNotMatch(run("settings()"),/owner@example|data-binding=/);a.equal(run("cloudWritable()"),false);
 const size=calls.length;await run("linkTraveler('friend')");a.equal(calls.length,size);
 reply={id:'trip',revision:1,role:'viewer',my_traveler:'m5',data:base};
 a.ok(await run("cloudRefresh()"));a.equal(run("myTraveler()"),'m5');
 who={id:'other'};a.equal(run("myTraveler()"),'');
 run("cloudUse({id:'second',revision:1,role:'editor',data:base})");a.equal(run('myTraveler()'),'');
 run("cloudLock('test');cloudSetLocal()");a.equal(run("myTraveler()"),'m2');
 console.log('PASS: V4.0.0 fit/fill, retained image, local storage and owner/viewer/account mapping.');
})().catch(e=>{console.error(e);process.exitCode=1});
