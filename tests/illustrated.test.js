const C=require('../core'),a=require('node:assert/strict');
const rows=C.seed().events.slice(0,6);let svg=C.illustratedMaps(rows,{heading:'DAY 1 · 旅遊地圖'});
a.ok(svg.includes('非地理位置'));a.ok(svg.includes('待補'));a.ok(svg.includes('梨湖紅白馬燈塔'));a.equal((svg.match(/class="illustrated-map"/g)||[]).length,1);a.ok(!svg.includes('<image'));a.ok(!svg.includes('https://tile.'));
rows[1].distance='3.2';rows[1].drive='8';a.ok(C.illustratedMaps(rows).includes('3.2 km'));a.ok(C.illustratedMaps(rows).includes('8 分'));
rows[0].title='<script>alert(1)</script>';a.ok(!C.illustratedMaps(rows).includes('<script>'));rows[0].status='取消';a.ok(!C.illustratedMaps(rows).includes('alert(1)'));
const all=Array.from({length:13},(_,i)=>({id:'a'+i,title:'站點'+i,status:'已排定'}));a.equal((C.illustratedMaps(all).match(/class="illustrated-map"/g)||[]).length,3);a.equal(C.illustratedMaps([]),'');
const geo=[{id:'a',title:'第一站',lat:'0',lng:'0'},{id:'b',title:'第二站',lat:'0',lng:'1'}];a.ok(C.illustratedMaps(geo).includes('依已填座標定位'));geo[1].lng='0';a.ok(C.illustratedMaps(geo).includes('非地理位置'));
console.log('PASS: offline illustration, missing data, escaped names, cancellation, pagination, distance labels, geographic layout/fallback');
