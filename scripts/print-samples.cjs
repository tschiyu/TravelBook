// Optional for documentation authors only. The app itself has no Node requirement.
// npm install --no-save @napi-rs/canvas ; node scripts/print-samples.cjs ../examples [japan taiwan ...]
// All dates, stops and coordinates here are illustrative fixtures, not booking or navigation data.
'use strict';
const {loadImage,createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const P=require('../poster.js'),C=require('../core.js');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'');
if(!process.argv[2]||out===root||out.startsWith(root+path.sep))throw Error('Pass an output folder outside the project.');
fs.mkdirSync(out,{recursive:true});
for(const kind of ['Sans','Serif'])for(const w of ['Regular','Bold']){
  const font=process.env['TB_'+kind.toUpperCase()+'_'+w.toUpperCase()];
  if(font)GlobalFonts.registerFromPath(font,'Noto '+kind+' CJK TC');
}
GlobalFonts.registerFromPath(path.join(root,'assets/Caveat.ttf'),'TravelPen');
function trip(title,ds){
  const plus=(i)=>new Date(Date.parse(title.includes('芬蘭')?'2027-02-07':'2027-04-01')+86400000*i).toISOString().slice(0,10);
  const s={trip:{title,start:plus(0),end:plus(ds.length-1),dayLabels:{}},events:[]};
  ds.forEach(([label,...rows],i)=>{
    const date=plus(i);s.trip.dayLabels[date]=label;
    rows.forEach(([title,time,lng,lat],j)=>s.events.push({id:i+'-'+j,title,time,date,lat:String(lat??''),lng:String(lng??'')}));
  });
  return s;
}
const taiwan=trip('台灣環島・沿著海岸旅行',[
['北部・山城與港灣',['台北 101','09:00',121.565,25.034],['九份老街','11:00',121.845,25.109],['宜蘭車站','17:30',121.758,24.754]],
['東部・太平洋的風',['宜蘭車站','08:00',121.758,24.754],['七星潭海灘','11:00',121.628,24.03],['池上伯朗大道','16:00',121.213,23.1],['台東車站','18:00',121.123,22.793]],
['南部・海島日光',['台東車站','08:30',121.123,22.793],['墾丁白沙灣','12:30',120.716,21.932],['高雄港','17:00',120.28,22.61]],
['西部・慢遊古都',['高雄港','08:00',120.28,22.61],['台南孔廟','10:00',120.205,22.99],['鹿港天后宮','14:30',120.43,24.059],['台中車站','17:00',120.687,24.137]],
['回到北方・城市散步',['台中車站','08:00',120.687,24.137],['新竹城隍廟','11:00',120.966,24.804],['大稻埕碼頭','16:00',121.507,25.057],['台北 101','18:00',121.565,25.034]]]);
const japan=trip('關西春日小旅行',[
['京都・櫻花與古寺',['京都車站','08:30',135.758,34.986],['伏見稻荷大社','09:30',135.772,34.967],['清水寺','12:30',135.785,34.994],['祇園抹茶咖啡','14:30',135.777,35.003],['二条城','16:00',135.748,35.014],['錦市場','17:00',135.764,35.005]],
['大阪・城下町漫步',['大阪城','09:30',135.526,34.687],['海遊館水族館','13:00',135.429,34.654],['天保山摩天輪','16:30',135.432,34.656],['道頓堀','18:30',135.502,34.669]]
]);
const winter=trip('芬蘭・雪國慢旅行',[
['羅瓦涅米的冬日',['羅瓦涅米車站','09:00',25.705,66.5],['河畔咖啡','10:00',25.738,66.502],['北極圈聖誕老人村','12:00',25.846,66.543],['森林步道','15:30',25.8,66.51],['極光小屋','19:00',25.91,66.55]]]);
const france=trip('巴黎散步日記',[
['巴黎・沿著塞納河',['巴黎鐵塔','09:00',2.2945,48.8582],['亞歷山大三世橋','11:00',2.313,48.864],['羅浮宮','13:00',2.337,48.861],['巴黎聖母院','16:30',2.35,48.853],['拉丁區咖啡','18:00',2.34,48.847]]]);
const korea=trip('首爾的日常',[
['首爾・老城與新街',['景福宮','09:30',126.976,37.579],['北村韓屋村','11:30',126.986,37.582],['烤肉午餐','13:30',126.992,37.569],['廣藏市場','15:00',126.999,37.57],['明洞逛街','17:00',126.985,37.563],['首爾車站','19:00',126.972,37.554]]]);
const alps=trip('瑞士山林小旅行',[['山林散策',['湖畔早餐','08:00'],['登山纜車','10:00'],['山頂午餐','12:30'],['森林步道','14:30'],['小鎮散步','17:00'],['木屋飯店','18:00']]]);
const tropical=trip('沖繩親海假期',[['沖繩・向北看海',['那霸機場','09:00',127.65,26.20],['美國村摩天輪','11:30',127.76,26.32],['萬座毛海岸','13:30',127.85,26.5],['美麗海水族館','15:00',127.878,26.695],['古宇利大橋','17:20',128.015,26.68]]]);
const desert=trip('埃及散策',[['開羅・古文明足跡',['吉薩金字塔','09:00',31.134,29.98],['埃及博物館','12:00',31.23,30.048],['哈利利市場','15:00',31.26,30.047],['尼羅河遊船','18:00',31.225,30.04]]]);
const mset={taiwan:[taiwan,null],tw:[taiwan,0],japan:[japan,0],osaka:[japan,1],winter:[winter,0],france:[france,0],korea:[korea,0],alps:[alps,0],tropical:[tropical,0],desert:[desert,0],jeju:[C.demoSeed(),null],daily:[C.demoSeed(),3],arrival:[C.demoSeed(),0]};
(async()=>{
 const art={};for(let n of ['travel','vignettes','island','scenes','motifs','landmarks'])art[n==='vignettes'?'sheet':n]=await loadImage(path.join(root,'assets',n+'.webp'));
 const args=process.argv.slice(3);
 for(let name of args.length?args:Object.keys(mset)){
   if(!Object.hasOwn(mset,name))throw Error('Unknown fixture '+name);
   const [s,di]=mset[name];
   const m=P.model(s,di),c=createCanvas(1,1);
   c.setAttribute=()=>{};
   P.draw(c,m,art);
   assert.equal(c.width,2160);
   assert.equal(m.located,name==='alps'?0:m.stops.length);
   console.log(name,m.theme.id,m.stops.map(e=>e.stamp).join(' '),c.width,c.height)
   fs.writeFileSync(path.join(out,name+'.png'),c.toBuffer('image/png'));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});

