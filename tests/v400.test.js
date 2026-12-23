// Exercise the new views with a V3-compatible trip, without network calls or a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const TB = require('../core.js');
const read = name => fs.readFileSync(path.join(__dirname, '..', name),'utf8');
const elements = new Map();
function element(s) {
  if (!elements.has(s)) elements.set(s,{innerHTML:'',textContent:'',style:{},addEventListener(){},focus(){},showModal(){},close(){}});
  return elements.get(s);
}
const original = JSON.stringify(TB.demoSeed());
const ctx = vm.createContext({
  TB, document:{querySelector:element,addEventListener(){}},
  window:{addEventListener(){},scrollTo(){}},
  localStorage:{getItem:key=>key===TB.KEY?original:null,setItem(){}},
  navigator:{onLine:true},console,Intl,Date,setTimeout,clearTimeout,setInterval(){},
  TBCloud:{configured:false,user:()=>null}
});
const run = code=>vm.runInContext(code,ctx);
for(const js of ['cloud-ui','planner','tools','assistant','media','atlas','poster','app']) run(read(js+'.js'));
assert.equal(TB.VERSION,'4.4.0');
const before = run('JSON.stringify(state)');
const preview=run('home()');
assert.match(preview,/scene-0/);
assert.match(preview,/旅程相簿/);
assert.match(run('tripAlbum()'),/album-empty/);
assert.equal(run('JSON.stringify(state)'),before,'Viewing demo art must not change a trip');
assert.doesNotMatch(before,/jeju-journal\.webp|companion\.webp/);
const populated=JSON.parse(before);
const first=populated.events[0], next=populated.events.find(e=>e.date>first.date);
first.title='<羽翼 & 航班>';
first.primaryMedia='primary';
const photo = (id,type,target,extra={})=>({id,type,target,kind:'photo',name:'',label:id,src:'data:image/jpeg;base64,AAAA',...extra});
populated.places=[{id:'my-place',title:'收藏的海邊'}];
populated.media=[
  photo('later','event',next.id),photo('other','event',first.id),
  photo('primary','event',first.id),photo('store','shop','s1'),
  photo('my-receipt','expense','x1',{kind:'receipt'}),
  photo('scan','event',first.id,{kind:'receipt'}),
  photo('document','event',first.id,{src:'',name:'tickets.PDF'}),
  photo('cover-photo','cover','cover'),photo('saved-place','place','my-place')
];
ctx.sample=populated;
run('state=sample');
const frozen=JSON.stringify(populated);
const album=run('tripAlbum()');
assert.equal((album.match(/class="album-print"/g)||[]).length,5);
assert.match(album,/&lt;羽翼 &amp; 航班&gt;/);
assert.doesNotMatch(album,/my-receipt|store|scan|document|<羽翼/);
const ordered=['cover-photo','other','primary','later','saved-place'].map(id=>album.indexOf('data-id="'+id+'"'));
assert.ok(ordered.every((pos,i)=>pos>=0 && (!i||pos>ordered[i-1])));
assert.match(run("journalDay(C.days(state)[0],0,true)"),/alt="primary"/);
assert.doesNotMatch(run("journalDay(C.days(state)[0],0,true)"),/journal-scene/);
assert.equal(JSON.stringify(populated),frozen);
run("state.events=[];state.media=[];state.places=[];");
assert.doesNotMatch(run("journalDay(C.days(state)[0],0,false)"),/journal-scene/);
assert.match(run('tripAlbum()'),/album-empty/);
const sw=read('sw.js'),deploy=read('.github/workflows/deploy.yml'),updater=read('scripts/update.py');
assert.ok(sw.includes("PREFIX+'"+TB.VERSION+"'"));
for (const asset of ['assets/companion.webp','assets/jeju-journal.webp','assets/TravelBook_User_Guide.pdf',...JSON.parse(read('manifest.webmanifest')).icons.map(x=>x.src)]){
  const file=asset.split('?')[0];
  assert.ok(sw.includes('./'+asset),asset+' missing from offline cache');
  assert.ok(updater.includes(file)&&deploy.includes(file),file+' missing from a distribution list');
  assert.ok(fs.statSync(path.join(__dirname,'..',file)).size>0,file+' is empty');
}
assert.ok(deploy.includes('tests/v400.test.js'));
console.log('PASS: V4.4.0 journal, photo priority, album order/privacy/escaping, read-only rendering, offline and release assets.');

