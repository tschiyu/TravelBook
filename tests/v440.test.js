const C=require('../core.js'),a=require('node:assert/strict');
a.equal(C.VERSION,'4.4.0');
const direct=C.parsePlaceInput('２４.７８，１２１.０１').hit;a.equal(direct.lat,'24.78');a.equal(direct.lng,'121.01');a.ok(!direct.camera);
for(const q of ['@24.78,121.01','https://www.google.com/maps/@24.78,121.01,16z','https://www.google.com/maps/place/Test/@24.78,121.01,16z']){
 const p=C.parsePlaceInput(q);a.equal(p.hit.lat,'24.78');a.ok(p.hit.camera);a.ok(p.warning.includes('地圖中心'));
}
a.equal(C.parsePlaceInput('https://www.google.com/maps/place/Test/@24.78,121.01,16z/data=!3d24.77!4d121.02').hit.lat,'24.77');
a.equal(C.parsePlaceInput('https://www.google.com/maps/place/Test/@24.78,121.01,16z/data=!3d24.77!4d121.02').hit.camera,undefined);
for(const q of ['@100,121.01','@24.78,181','24.78,181','https://maps.app.goo.gl/abc','https://example.org/@24.78,121.01','https://www.google.com/maps/dir/A/B/@24.78,121.01,16z','https://www.google.com/maps/place/Test/@24.78,121.01,16z/data=!3d24.77!4d121.02!3d24.7!4d121.1'])a.ok(!C.parsePlaceInput(q).hit,q);
const u=new URL(C.nominatimURL('https://geo.example.org/search','신성마을길 14-14','濟州','韓國'));a.equal(u.searchParams.get('countrycodes'),'kr');a.equal(u.searchParams.get('q'),'신성마을길 14-14, 濟州');a.equal(u.searchParams.get('format'),'jsonv2');a.equal(u.searchParams.get('limit'),'8');a.equal(u.searchParams.get('namedetails'),'1');
a.throws(()=>C.nominatimURL('https://geo.example.org/search','24.78,121.01','台灣'));a.throws(()=>C.nominatimURL('https://geo.example.org/search','https://maps.app.goo.gl/x','台灣'));a.throws(()=>C.nominatimURL('https://geo.example.org/search?foo=bar','test','台灣'));
const data=[{lat:'33.4',lon:'126.5',name:'테스트',category:'tourism',type:'hotel',osm_type:'way',osm_id:42,address:{road:'신성마을길',house_number:'14-14',country:'대한민국',country_code:'kr'},namedetails:{'name:en':'Test Hotel','name:ko':'테스트'}},{lat:'999',lon:'1',name:'wrong'},{lat:null,lon:'0',name:'null'},{lat:'',lon:'0',name:'empty'}];
const rows=C.nominatimCandidates(data);a.equal(rows.length,1);a.equal(rows[0].osmId,'W42');a.equal(rows[0].source,'Nominatim / OSM');a.equal(rows[0].category,'住宿');a.match(rows[0].address,/14-14/);a.equal(rows[0].korean,'테스트');a.equal(rows[0].english,'Test Hotel');a.equal(rows[0].countrycode,'KR');
a.deepEqual(C.nominatimCandidates({error:'invalid'}),[]);
console.log('PASS V4.4 explicit pins, camera warnings, invalid/short/directions links, Nominatim URL/metadata/ranges.');
