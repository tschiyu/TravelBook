'use strict';
// Offline projection, stamp selection, app assets and opt-in street overlay.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../core.js'),P=require('../poster.js'),A=require('../atlas.js');
const src=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
const date='2027-03-09';
const state=(title,stops)=>({trip:{title,start:date,end:date,dayLabels:{}},
  events:stops.map(([title,x='',y=''],i)=>({id:'s'+i,date,time:'',title,lat:String(y),lng:String(x)}))});
const t=state('環島',[['臺北 101',121.565,25.033],['七星潭海灘',121.63,24.03],['高雄港',120.28,22.61]]);
const before=JSON.stringify(t);
assert.equal(C.VERSION,'4.0.0');
assert.equal(A.themes.length,8);
assert.equal(new Set(A.stamps.map(x=>x.id)).size,57);
for(const item of A.stamps)assert.ok(item.i>=0&&item.i<item.grid**2&&item.name);
for(const [title,style] of [['Paris','town'],['瑞士','alpine'],['芬蘭','winter'],['沖繩','tropical'],
  ['大阪','sakura'],['台南','lantern'],['紐約','city'],['Egypt','desert']]){
  const m=P.model(state(title,[['散步']]),0);
  assert.equal(m.theme.id,style);assert.equal(m.located,0);
  assert.equal(P.model(t,0,0,style).theme.id,style);
}
for(const [title,id] of [['清水寺',30],['河畔咖啡',27],['湖畔早餐',27],['山頂午餐',26],['경복궁',47],
  ['東京鐵路',15],['台北101',33],['Eiffel Tower',50],['金門大橋',55],['台中機場',0],['烤肉午餐',49],
  ['海遊館水族館',37],['Grand Canyon',57],['東京タワー',32],['大阪城',31],['Taj Mahal',60],['Big Ben',52]]){
  assert.equal(P.model(state('test',[[title]])).stops[0].stamp,id,title);
}
assert.equal(P.model(t,0,0,'auto',false,new Map([[date+'#1',0]])).stops[0].stamp,0);
assert.equal(P.model(t,0,0,'auto',false,new Map([[date+'#1',999]])).stops[0].stamp,33);
assert.equal(P.model(t).stops[0].stamp,33);
assert.equal(JSON.stringify(t),before);
const taiwan=P.projection(P.model(t));
assert.ok(taiwan([121.565,25.033])[1]<taiwan([120.28,22.61])[1]);
assert.ok(taiwan([121.565,25.033])[0]>taiwan([120.28,22.61])[0]);
assert.ok(A.coastFor(taiwan,1124,749).some(p=>p.length>60));
const city=P.projection(P.model(state('京都',[['古寺',135.785,34.995],['市場',135.764,35.005]])));
assert.deepEqual(A.coastFor(city,1124,749),[]);
const empty=P.projection(P.model(state('無座標',[['待決定']])));
assert.deepEqual(A.coastFor(empty,1124,749),[]);
const dateLine=P.projection(P.model(state('南太平洋',[['1',179.86,-15],['2',-179.89,-15]])));
assert.ok(dateLine.frame.sx<.4&&Math.abs(dateLine.frame.center[0])>179);
for(const pair of [[179.86,-15],[-179.89,-15]])assert.ok(dateLine(pair).every(x=>x>=0&&x<=1));
for(const [lng,lat] of [[0,0],[180,-90],[-180,89],[85,66],[-77.3,11.4]]){
  const m=P.model(state('測試',[['甲',lng,lat],['乙',lng,lat]]));
  assert.ok(P.projection(m)([lng,lat]).every(v=>Math.abs(v-.5)<1e-7));
}
const demo=C.demoSeed();
assert.ok(P.model(demo).artJeju);
assert.ok(!P.model(demo,0,0,'auto',true).artJeju);
assert.ok(!P.model(demo,0,0,'winter').artJeju);
const sw=src('sw.js'),deploy=src('.github/workflows/deploy.yml'),update=src('scripts/update.py'),html=src('index.html');
for(const file of ['atlas.js','assets/coast.js','assets/motifs.webp','assets/landmarks.webp','assets/scenes.webp']){
  assert.ok([sw,deploy,update].every(s=>s.includes(file)));
  assert.ok(fs.statSync(require.resolve('../'+file)).size>2000);
}
assert.ok(html.indexOf('src="assets/coast.js"')<html.indexOf('src="atlas.js"')&&html.indexOf('src="atlas.js"')<html.indexOf('src="poster.js"'));
assert.match(html,/id="poster-streets" type="checkbox" aria-describedby="poster-hint">/);
const browser=vm.createContext({TB:C,atob});
for(const file of ['assets/coast.js','atlas.js','poster.js'])vm.runInContext(src(file),browser);
const fromScript=browser.TBPoster.model(t);
assert.equal(fromScript.located,3);
assert.equal(browser.TBAtlas.coastFor(browser.TBPoster.projection(fromScript),1124,749).length,A.coastFor(taiwan,1124,749).length);
assert.equal(A.streetStyle().sources.landscape.url,'https://tiles.openfreemap.org/planet/latest');
assert.doesNotMatch(JSON.stringify(A.streetStyle()),/token|api[_-]?key|geojson|臺北|環島|七星潭/i);
async function testLayer(){
  let removed=0,disposed=0,mode='ok',calls=0;
  class MapMock{
    constructor(opts){this.opts=opts;assert.equal(opts.interactive,false);assert.equal(opts.canvasContextAttributes.preserveDrawingBuffer,true);}
    on(_,cb){if(mode==='error')setImmediate(cb);}
    once(event,cb){assert.equal(event,'idle');if(mode!=='hang')setImmediate(cb);}
    getCenter(){const [lng,lat]=this.opts.center;return {lng,lat:mode==='moved'?lat+.1:lat};}
    getZoom(){return this.opts.zoom;}
    getCanvas(){return {width:1405,height:936};}
    remove(){removed++;}
  }
  global.document={body:{appendChild(){}},createElement:()=>({style:{},setAttribute(){},remove(){disposed++;},
    getContext:()=>({drawImage(){},getImageData(){if(mode==='taint')throw Error('taint');}})})};
  const load=async()=>{calls++;return {Map:MapMock};};
  assert.equal(await A.streetLayer(empty,load),null);
  const ac=new AbortController();ac.abort();
  assert.equal(await A.streetLayer(city,load,ac.signal),null);assert.equal(calls,0);
  assert.equal((await A.streetLayer(city,load)).width,1405);
  for(mode of ['moved','error','taint','hang'])assert.equal(await A.streetLayer(city,load,null,40),null);
  const running=new AbortController();
  const result=A.streetLayer(city,load,running.signal);setImmediate(()=>running.abort());
  assert.equal(await result,null);assert.equal(calls,6);
  assert.equal(removed,calls);assert.equal(disposed,calls);
  assert.equal(await A.streetLayer(city,async()=>{throw Error('offline');}),null);
  delete global.document;
}
testLayer().then(()=>console.log('PASS: world art, coast, geography, opt-in street rendering, cancellation and fallbacks.')).catch(e=>{console.error(e);process.exitCode=1;});

