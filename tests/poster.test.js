'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const C=require('../core.js'),P=require('../poster.js');
const src=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
const demo=C.demoSeed(),before=JSON.stringify(demo),all=P.model(demo);
assert.equal(all.title,'濟州島五天四夜自駕遊');
assert.equal(all.island,true);
assert.equal(all.stops.length,31);
assert.equal(all.located,31);
assert.deepEqual(all.days.map(d=>d.stops.length),[7,6,6,5,7]);
assert.deepEqual(all.days.map(d=>d.lines.length),[5,5,5,4,5]);
assert.deepEqual(all.flights.map(f=>f.time),[120,135]);
for(const [k,d] of all.days.entries()){
  const m=P.model(demo,k);
  assert.deepEqual(m.days[0],{...d,previous:undefined});
  assert.deepEqual(m.stops.map(e=>e.title),demo.events.filter(e=>e.date===d.date).map(e=>e.title));
  assert.equal(m.located,m.stops.length);
  for(const e of m.stops)assert.ok(!('note' in e||'address' in e||'id' in e));
  const proj=P.projection(m);
  for(const e of m.days[0].pins)assert.ok(proj(e.p).every(v=>v>0&&v<1));
}
assert.equal(JSON.stringify(demo),before);
const date=demo.trip.start;
const a={date,id:'a',title:'A',lat:'33.5',lng:'126.5',time:'09:00'};
const b={date,id:'b',title:'B',lat:'33.6',lng:'126.6',travelMode:'drive',time:'10:00'};
const stop={date,id:'c',title:'取消',status:'取消'},missing={date,id:'m',title:'未定位'};
function custom(events,end=date){
  return {trip:{start:date,end,title:'旅行 & <旅人>',dayLabels:{}},events};
}
let m=P.model(custom([a,missing,b,stop]),0);
assert.equal(m.located,2);
assert.equal(m.stops.length,3);
assert.equal(m.days[0].lines.length,0);
assert.equal(m.title,'旅行 & <旅人>');
assert.equal(m.island,false);
assert.equal(P.model(custom([stop]),0).stops.length,0);
assert.deepEqual(P.projection(P.model(custom([missing])))() ,[.5,.5]);
assert.equal(P.model(custom([a,stop,b])).days[0].lines.length,1);
b.roadResult=C.decodeRoad({code:'Ok',routes:[{distance:5000,duration:600,
  geometry:{coordinates:[[126.5,33.5],[126.55,33.52],[126.6,33.6]]}}],
  waypoints:[{distance:0},{distance:0}]},a,b,'drive');
assert.equal(P.model(custom([a,b])).days[0].lines[0].points.length,3);
assert.equal(P.model(custom([a,b])).days[0].lines[0].road,true);
assert.equal(P.model(custom([b,a])).days[0].lines[0].road,false);
assert.equal(P.model(custom([a,{...b,lat:'33.7'}])).days[0].lines[0].road,false);
assert.deepEqual(P.model(custom([a,b].reverse())).stops.map(e=>e.title),['B','A']);
const many=custom(Array.from({length:17},(_,i)=>({...a,id:String(i),lng:String(110+i*.1),title:'地點'+i})),'2027-05-06');
for(const k of [0,1,2]){
  const page=P.model(many,0,k);
  assert.equal(page.pages,3);
  assert.equal(page.stops[0].n,k*8+1);
  assert.equal(page.days[0].lines.length,[7,8,1][k]);
  if(k)assert.equal(page.days[0].previous.n,k*8);
}
assert.equal(P.model(many,null,1).days[0].n,7);
assert.equal(P.model(many,null,60).page,1);
assert.equal(P.model(many,null).days.length,6);
const dateline=P.model(custom([{...a,lng:'179.9'},{...b,lng:'-179.8'},{...a,lng:'179.99'}]));
const project=P.projection(dateline);
assert.ok(project(dateline.stops[0].p)[0]<project(dateline.stops[1].p)[0]);
assert.equal(P.model(custom([demo.events[0],missing,a])).island,false);
const planner=src('planner.js'),app=src('app.js'),html=src('index.html'),cache=src('sw.js');
assert.match(planner,/產生旅行圖','travel-print/);
assert.ok(html.indexOf('src="poster.js"')>0&&html.indexOf('src="poster.js"')<html.indexOf('src="app.js"'));
assert.ok(app.includes("if(a==='travel-print'){showPoster();return}"));
for(const file of ['poster.js','assets/island.webp','assets/vignettes.webp','assets/travel.webp','assets/Caveat.ttf']){
  assert.ok(cache.includes('./'+file));assert.ok(fs.statSync(require.resolve('../'+file)).size>100);
}
// Exercise the production dialog handlers against lightweight controls, including async races.
async function testUI(){
  const elements={},downloads=[],renders=[];
  const control=key=>{
    const classes=new Set();
    return elements[key]??={
      disabled:false,hidden:false,options:[],open:false,children:[],
      setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];},
      replaceChildren(...items){this.options=items;this.value=items[0]?.value;},
      get selectedOptions(){return this.options.filter(o=>o.value===this.value);},
      showModal(){this.open=true;},
      close(){this.open=false;this.onclose();},appendChild(x){this.children.push(x);},
      classList:{contains:s=>classes.has(s),toggle:(s,v)=>v?classes.add(s):classes.delete(s)},
      toBlob(cb,type){assert.equal(type,'image/png');cb({});}
    };
  };
  const ctx={C,state:demo,day:3,blocked:false,cloud:{},mediaScope:()=>1,TBCloud:{},scheduleSmartRoad(){},
    Option:class{constructor(text,value){Object.assign(this,{text,value,dataset:{}});}},
    document:{getElementById:key=>control(key.slice(7)),createElement:()=>({style:{},dataset:{},setAttribute(k,v){this[k]=v;},append(){},click(){downloads.push(this.download);},remove(){}})},
    URL:{createObjectURL:()=>'blob:local'},setTimeout:()=>{},
    navigator:{onLine:true},AbortController,mapLibrary(){},
    TBPoster:{...P,streetLayer:async()=>null,artAssets:async()=>({sheet:true,island:true,travel:true}),draw(cv,m){renders.push(m);}}};
  vm.createContext(ctx);
  vm.runInContext(app.slice(app.indexOf('let posterSession='),app.indexOf('const pages={templates:')),ctx);
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  ctx.showPoster();await tick();
  const {day,all,canvas,save,zoom,dialog,close,next,prev}=elements;
  assert.equal(day.options.length,6);assert.equal(day.value,'3');
  assert.equal(canvas.hidden,false);assert.equal(save.disabled,false);
  save.onclick();assert.equal(downloads[0],'TravelBook-Day04-2027-05-01.png');
  all.onclick();await tick();assert.ok(renders.at(-1).all);
  zoom.onclick();assert.equal(zoom['aria-pressed'],'true');
  all.onclick();await tick();assert.equal(day.value,'3');assert.equal(zoom['aria-pressed'],'false');
  day.value='1';day.onchange();await tick();assert.equal(renders.at(-1).days[0].n,2);
  assert.equal(ctx.day,3);
  const {customize,picker,icons,stop,reset}=elements;
  customize.onclick();assert.equal(picker.hidden,false);assert.equal(icons.children.length,57);
  stop.value=stop.options[1].value;stop.onchange();assert.equal(reset.disabled,true);
  icons.onclick({target:{closest:()=>icons.children[0]}});await tick();
  assert.equal(picker.hidden,true);assert.equal(renders.at(-1).stops[1].stamp,30);
  all.onclick();await tick();assert.equal(renders.at(-1).days[1].stops[1].stamp,30);
  all.onclick();await tick();customize.onclick();assert.equal(reset.disabled,false);
  reset.onclick();await tick();assert.notEqual(renders.at(-1).stops[1].stamp,30);
  const {theme,streets,message,credit}=elements;
  assert.equal(theme.options.length,9);assert.equal(streets.checked,false);
  theme.value='winter';theme.onchange();await tick();
  assert.equal(renders.at(-1).theme.id,'winter');assert.equal(renders.at(-1).artJeju,false);
  theme.value='auto';theme.onchange();await tick();assert.equal(renders.at(-1).artJeju,true);
  streets.checked=true;streets.onchange();await tick();assert.equal(credit.hidden,true);
  assert.match(message.textContent,/已改用本機/);assert.equal(renders.at(-1).artJeju,true);
  let resolveLayer,signal;
  ctx.TBPoster.streetLayer=(_,l,s)=>new Promise(r=>{resolveLayer=r;signal=s;});
  streets.onchange();await tick();assert.ok(save.disabled);
  streets.checked=false;streets.onchange();await tick();assert.ok(signal.aborted);
  resolveLayer({});await tick();assert.ok(credit.hidden);assert.equal(renders.at(-1).artJeju,true);
  ctx.TBPoster.streetLayer=async()=>({});streets.checked=true;streets.onchange();await tick();
  assert.equal(credit.hidden,false);assert.equal(renders.at(-1).artJeju,false);
  streets.checked=false;streets.onchange();await tick();
  let finish;
  ctx.TBPoster.artAssets=()=>new Promise(r=>{finish=r;});
  day.value='2';day.onchange();assert.equal(save.disabled,true);
  const delayed=finish;
  day.value='0';day.onchange();finish({});await tick();delayed({});await tick();
  assert.equal(renders.at(-1).days[0].n,1);
  let send;canvas.toBlob=cb=>{send=cb;};save.onclick();close.onclick();send({});
  assert.equal(downloads.length,1);assert.equal(canvas.hidden,true);
  ctx.TBPoster.artAssets=async()=>({});ctx.state=many;ctx.day=0;ctx.showPoster();await tick();
  next.onclick();await tick();assert.equal(renders.at(-1).page,1);
  prev.onclick();await tick();assert.equal(renders.at(-1).page,0);
  day.value='2';day.onchange();await tick();assert.equal(save.disabled,true);assert.equal(canvas.hidden,true);
  ctx.cloud.locked=true;ctx.posterRefresh();assert.equal(dialog.open,false);
  ctx.showPoster();assert.equal(dialog.open,false);
  ctx.cloud.locked=false;ctx.showPoster();await tick();ctx.mediaScope=()=>2;ctx.posterRefresh();assert.equal(dialog.open,false);
}
testUI().then(()=>console.log('PASS: poster data, geometry, airport insets, pagination, privacy and preview controls.')).catch(err=>{console.error(err);process.exitCode=1;});
