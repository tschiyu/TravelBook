// TravelBook V2 • Offline, destination-independent map art.
// Coast geometry is public-domain Natural Earth, generalized for regional use.
// The opt-in online layer renders a single map view, never an offline tile archive.
(function(root){
'use strict';
const node=typeof module!=='undefined'&&module.exports;
const themes=[
  ['town','歐洲古城','Old Town',39,38],
  ['alpine','山林步道','Mountain Trails',42,28],
  ['winter','雪國小鎮','Winter Days',43,27],
  ['tropical','海島田園','Island Life',7,48],
  ['sakura','日式街景','Spring Streets',30,31],
  ['lantern','老街燈火','Lantern Walk',35,34],
  ['city','都會漫遊','City Walk',28,27],
  ['desert','沙漠旅途','Desert Trails',57,28]
].map(([id,label,en,left,right],i)=>({id,label,en,left,right,i}));
// Each entry is a stable cell on one of the four bundled sprite sheets.
const stamps=[
  [30,'motifs',4,'鳥居 日式城堡 東京鐵塔 台北101 古廟 老街 拉麵 水族館 教堂 古城 博物館 河橋 山林 極光 渡輪 摩天輪'],
  [46,'landmarks',4,'富士山 韓式宮殿 稻田 燒肉 巴黎鐵塔 競技場 大笨鐘 荷蘭風車 自由女神 金門大橋 雪梨歌劇院 峽谷 金字塔 泰式寺院 泰姬瑪哈陵 動物園'],
  [20,'travel',3,'機場 護照 行李 花園小狗 燈塔 旅館 湯麵 咖啡 相機'],
  [0,'vignettes',4,'飛機 自駕 礁岩 水果攤 馬燈塔 民宿 海濱步道 沙灘 溫室 茶園 老車 海蝕柱 瀑布 畫架 日出峰 火車']
].flatMap(([id,sheet,grid,names])=>names.split(' ').map((name,i)=>({id:id+i,name,sheet,grid,i})));
const byId=id=>themes.find(t=>t.id===id);
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const rad=Math.PI/180,latMax=85.05112878;
const wrap=lon=>((lon+180)%360+360)%360-180;
const merc=lat=>-Math.asinh(Math.tan(rad*clamp(lat,-latMax,latMax)))/rad;
const inverse=y=>Math.atan(Math.sinh(-y*rad))/rad;
const inBox=([x,y],[a,b,c,d])=>x>=a&&y>=b&&x<=c&&y<=d;
const tags=[
  [46,/富士山|河口湖|mount fuji|mt\.? fuji|fujisan/i],
  [47,/景福宮|昌德宮|德壽宮|韓屋|경복궁|한옥|gyeongbokgung|hanok|changdeokgung/i],
  [48,/稻田|梯田|水田|稻穗|稲田|伯朗大道|rice (paddy|terrace|field)|田園/i],
  [49,/烤肉|燒肉|燒烤|烤牛|黑豬肉|烤豬|삼겹살|불고기|bbq|bulgogi|barbecue|yakiniku/i],
  [50,/艾菲爾|巴黎鐵塔|埃菲爾|eiffel/i],
  [51,/羅馬競技場|鬥獸場|colosseum|colosseo/i],
  [52,/大[笨本]鐘|英國國會|big ben|westminster palace/i],
  [53,/荷蘭風車|風車村|羊角村|鬱金香|windmill|kinderdijk|zaanse schans|keukenhof/i],
  [54,/自由[女神]{2,3}|statue of liberty/i],
  [55,/金門大橋|golden gate bridge/i],
  [56,/雪梨歌劇院|悉尼歌劇院|sydney opera/i],
  [57,/大峽谷|沙漠|紅岩|戈壁|canyon|desert|sahara|mojave/i],
  [58,/金字塔|獅身人面|pyramid|giza/i],
  [59,/大皇宮|臥佛寺|玉佛寺|鄭王廟|清邁古城|雙龍寺|พระ|wat (pho|arun|phra)|grand palace|doi suthep/i],
  [60,/泰姬[陵瑪]|taj mahal/i],[61,/動物園|老虎|野生動物|zoo|safari|動物公園/i],
  [32,/東京(?:鐵塔|塔)|東京タワー|tokyo tower/i],
  [33,/台北\s*101|臺北\s*101|taipei\s*101|信義101/i],
  [31,/大阪城|姬路城|大阪[城址]公園|熊本城|松本城|名古屋城|天守閣|二条城|himeji|osaka castle/i],
  [30,/神社|神宮|大社|鳥居|稻荷|稲荷|清水寺|金閣寺|淺草寺|浅草寺|東大寺|伏見|嵐山|櫻花|桜|torii|shrine|kiyomizu|asakusa|senso.?ji|sakura|fushimi/i],
  [34,/寺廟|行天宮|媽祖|龍山寺|孔廟|宮廟|文武廟|城隍|天后宮|廟宇|保安宮|天壇|longshan|[寺廟]$/i],
  [35,/老街|古街|夜市|街屋|燈籠|九份|十分|胡同|老城區|迪化街|道頓堀|old street|jiufen|night market|chinatown/i],
  [36,/拉麵|牛肉麵|刀削麵|烏龍麵|蕎麥麵|麵館|麵線|麵店|小吃|拉面|ラーメン|ramen|noodle|udon/i],
  [27,/咖啡|早餐|早午餐|蛋糕|甜點|下午茶|café|cafe|coffee|brunch|bakery|カフェ|카페/i],
  [26,/午餐|晚餐|餐廳|餐館|小館|燉飯|美食|定食|壽司|海鮮|lunch|dinner|bistro|restaurant|pizza|sushi/i],
  [37,/水族|海生館|海洋館|海洋公園|aquarium|水族館/i],
  [38,/教堂|修道院|聖母院|大聖堂|cathedral|church|basilica|duomo|abbey|notre dame/i],
  [39,/廣場|古城|古堡|城堡|市政廳|老城|小鎮|廣埸|town hall|square|burg|piazza|palace|plaza|castle|old town|ch[âa]teau/i],
  [40,/博物館|紀念館|羅浮宮|故宮|圖書館|展覽館|museum|louvre|memorial|library|박물관/i],
  [41,/大橋|吊橋|石橋|運河|河畔|河濱|河岸|川沿|橋$|canal|river|bridge|ponte|pont /i],
  [43,/極光|雪地|雪村|雪屋|滑雪|聖誕|馴鹿|冰河|雪橇|雪場|北極|雪山|凍湖|santa|snow|ski resort|aurora|glacier|arctic/i],
  [42,/登山|纜車|山頂|峽谷|森林|國家公園|健行|步道|峰$|高地|高原|湖畔|[山湖]$|mountain|alpine|hike|hiking|mount |forest|trail|national park|lake /i],
  [44,/渡輪|遊船|碼頭|港口|港灣|搭船|郵輪|[港船]$|ferry|cruise|harbou?r|pier|boat|port of/i],
  [45,/摩天輪|遊樂園|主題樂園|樂園|遊園|環球影城|theme park|amusement|disney|universal studios|ferris|usj\b/i],
  [0,/空港|航空|[機机][場场]|airport|공항|\bflight\b/i],
  [15,/車站|火車|鐵道|鐵路|新幹線|列車|電車|高鐵|地鐵|[駅站]$|train|station|gare |railway|역$/i],
  [7,/海水浴場|海灘|沙灘|沙洲|白沙|海浜|beach|해수욕장/i],
  [6,/海岸|海邊|燈塔|岬角|coast|seaside|lighthouse/i],
  [8,/公園|庭園|花園|農場|植物園|動物農莊|花田|花海|garden|park|jardin|공원/i],
  [3,/購物|市場|市集|商場|百貨|賣場|逛街|outlet|shopping|market|mall|bazaar|시장/i],
  [5,/住宿|酒店|旅館|飯店|旅舍|民宿|[入退]房|民泊|hotel|hostel|lodg(e|ing)|resort|ホテル|호텔/i],
  [1,/自駕|巴士|公車|搭車|租車|bus\b|taxi|rent.?a.?car/i]
];
// Retain Jeju's dedicated landmarks and differentiate departure vs arrival.
function stampFor(e,base,jeju){
  if(jeju||[20,21,22,23,24,25].includes(base))return base;
  const name=String(e.title||'').normalize('NFKC');
  if(/機場|空港|airport|공항/i.test(name))return base===28?0:base;
  if(/check.?out|退房/i.test(name))return 22;
  const marker=tags.find(([,re])=>re.test(name))||
    (e.korean&&tags.find(([,re])=>re.test(String(e.korean).normalize('NFKC'))));
  if(marker)return marker[0];
  if(base===28){
    const cat=({住宿:5,飯店:5,餐廳:26,餐飲:26,美食:26,交通:1,航班:0,機票:0,購物:3,租車:1,自然:42,景觀:42,遊樂園:45})[e.category];
    if(Number.isInteger(cat))return cat;
  }
  if([2,4,10,11,14].includes(base))return 28;
  return base;
}
function themeFor(m,choice='auto'){
  if(byId(choice))return byId(choice);
  const title=(m.title+' '+m.days.map(d=>d.label).join(' ')).normalize('NFKC');
  const points=m.stops.filter(e=>e.p);
  const near=box=>points.length>0&&points.filter(e=>inBox(e.p,box)).length>points.length*.5;
  const hits=ids=>m.stops.filter(e=>ids.includes(e.stamp)).length;
  if(/雪|北極|極光|冬季|冰島|冬日|芬蘭|winter|lapland|arctic|aurora|iceland/i.test(title)||hits([43])||near([-180,65,180,90])||near([-180,-90,180,-60]))return byId('winter');
  if(/沙漠|大峽谷|埃及|杜拜|金字塔|摩洛哥|desert|sahara|dubai|egypt/i.test(title)||hits([57,58]))return byId('desert');
  if(/海島|海灘|沖繩|宿霧|蘇美|普吉|墾丁|花東|澎湖|小琉球|夏威夷|峇里|蘭嶼|綠島|okinawa|bali|beach|hawaii|maldives/i.test(title)||hits([7,48])>0||near([125,32.8,127.3,33.9]))return byId('tropical');
  if(/登山|山林|森林|高山|阿爾卑斯|健行|阿里山|瑞士|紐西蘭|alps|mountains|hike|swiss/i.test(title)||hits([42,46])>1)return byId('alpine');
  if(/京[都阪]|大阪|奈良|日本|京都|櫻|日式|kyoto|osaka|japan|sakura/i.test(title)||hits([30,31])||(near([129,30,146,46])&&!hits([32])))return byId('sakura');
  if(/老街|廟宇|古都|臺灣|台灣|台南|臺南|九份|北港|taiwan|tainan/i.test(title)||hits([34,35])||near([119,21.5,122.1,25.5])&&!hits([33]))return byId('lantern');
  if(/歐洲|英國|法國|德國|義大利|西班牙|葡萄牙|荷蘭|波蘭|奧地利|捷克|巴黎|威尼斯|倫敦|羅馬|歐風|europe|paris|london|rome|italy/i.test(title)||hits([38,39,50,51,52,53])||near([-12,36,30,62]))return byId('town');
  if(hits([42,46,12])||hits([8])>=2)return byId('alpine');
  if(hits([6,44])>=2||near([95,-10,130,16])&&!hits([40,45]))return byId('tropical');
  return byId('city');
}


// Cut the longitude circle through its largest empty gap (e.g. Fiji / Samoa).
function projection(m){
  const pts=m.days.flatMap(d=>d.pins.map(e=>e.p));
  if(!pts.length)return ()=>[.5,.5];
  const sorted=pts.map(p=>wrap(p[0])).sort((a,b)=>a-b);
  let gap=-1,cut;
  for(let i=0;i<sorted.length;i++){
    const next=i===sorted.length-1?sorted[0]+360:sorted[i+1];
    if(next-sorted[i]>gap){gap=next-sorted[i];cut=(next+sorted[i])/2-180;}
  }
  const unroll=lon=>cut+wrap(lon-cut);
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  const include=([lon,lat])=>{
    const x=unroll(lon),y=merc(lat);
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  };
  pts.forEach(include);
  for(const d of m.days)for(const leg of d.lines)if(leg.road)leg.points.forEach(include);
  const cx=(x0+x1)/2,cy=(y0+y1)/2,sx=Math.max((x1-x0)/.68,(y1-y0)*1.5/.62,.012),sy=sx/1.5;
  const project=([lon,lat])=>[.5+(unroll(lon)-cx)/sx,.5+(merc(lat)-cy)/sy];
  project.frame={cx,cy,sx,sy,center:[wrap(cx),inverse(cy)],zoom:Math.log2(1124*360/(512*sx))};
  return project;
}
let shoreline;
function readCoast(){
  if(shoreline)return shoreline;
  const packed=node?require('./assets/coast.js'):root.TBCoast;
  if(!packed||typeof atob!=='function')return [];
  const raw=atob(packed);let i=0;
  function take(){
    let shift=0,u=0;
    for(;;){
      if(i>=raw.length||shift>28)throw Error('Invalid coast');
      const v=raw.charCodeAt(i++);
      u|=(v&127)<<shift;if(!(v&128))return u;
      shift+=7;
    }
  }
  const delta=()=>{const n=take();return (n>>>1)^-(n&1);};
  const rings=[];
  while(i<raw.length){
    const len=take();
    if(len<3||len>1000000)throw Error('Invalid geometry');
    const array=new Float32Array(2*len);
    let x=0,y=0,x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(let j=0;j<array.length;j+=2){
      x+=delta();y+=delta();
      const lon=x/1e4,my=merc(y/1e4);
      array[j]=lon;array[j+1]=my;
      x0=Math.min(x0,lon);x1=Math.max(x1,lon);y0=Math.min(y0,my);y1=Math.max(y1,my);
    }
    rings.push({array,x0,x1,y0,y1});
  }
  shoreline=rings;return rings;
}
// Polygon clip outside the visible frame, avoiding extreme coordinates at street scale.
function trim(poly,axis,bound,sign){
  const result=[];
  let a=poly.at(-1);
  for(const b of poly){
    const inside=sign*(b[axis]-bound)>=0;
    if(inside!==(sign*(a[axis]-bound)>=0)){
      const t=(bound-a[axis])/(b[axis]-a[axis]);
      result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
    if(inside)result.push(b);
    a=b;
  }
  return result;
}
function coastFor(project,w,h){
  const f=project.frame;
  // A generalized coastline has too little detail for a neighborhood map.
  if(!f||f.sx*Math.cos(f.center[1]*rad)<.24||f.sx>360||Math.abs(f.cy)+f.sy/2>180)return [];
  const {cx,cy,sx,sy}=f,polys=[];
  let coast=false;
  const left=cx-sx*.55,right=cx+sx*.55,top=cy-sy*.55,bottom=cy+sy*.55;
  for(const {x0,x1,y0,y1,array} of readCoast()){
    if(y0>bottom||y1<top||((x1-x0)*w/sx<1&&(y1-y0)*h/sy<1))continue;
    const start=Math.ceil((left-x1)/360),last=Math.floor((right-x0)/360);
    for(let k=start;k<=last;k++){
      let poly=[],px=-1e6,py=-1e6;
      for(let i=0;i<array.length;i+=2){
        const x=(.5+(array[i]+k*360-cx)/sx)*w,y=(.5+(array[i+1]-cy)/sy)*h;
        if(Math.abs(x-px)+Math.abs(y-py)<1.15)continue;
        px=x;py=y;poly.push([x,y]);
      }
      for(const [axis,bound,sign] of [[0,-30,1],[0,w+30,-1],[1,-30,1],[1,h+30,-1]]){
        poly=trim(poly,axis,bound,sign);
        if(poly.length<3)break;
      }
      if(poly.length>=3){
        if(poly.some(([x,y])=>x>-10&&x<w+10&&y>-10&&y<h+10))coast=true;
        polys.push(poly);
      }
    }
  }
  return coast?polys:[];
}
function mixSeed(seed){
  let seedValue=41;
  for(const ch of seed)seedValue=(Math.imul(seedValue,33)^ch.codePointAt(0))>>>0;
  function rnd(){seedValue=(Math.imul(seedValue,1664525)+1013904223)>>>0;return seedValue/4294967296;}
  return rnd;
}
function coastPath(c,polys){
  c.beginPath();
  for(const poly of polys){
    c.moveTo(...poly[0]);for(let i=1;i<poly.length;i++)c.lineTo(...poly[i]);c.closePath();
  }
}
function glow(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(.66,col);g.addColorStop(1,col.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function ocean(c,w,h,rnd){
  const g=c.createLinearGradient(0,0,w*.33,h);
  for(const [v,col] of [[0,'#70ced0'],[.52,'#389cae'],[1,'#215f8c']])g.addColorStop(v,col);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let j=0;j<620;j++){
    const x=rnd()*w,y=rnd()*h;
    c.save();c.translate(x,y);c.scale(1,.24+rnd()*.45);glow(c,0,0,18+rnd()*113,j%2?'#f7f9e90b':'#09489b0c');c.restore();
  }
  c.lineCap='round';
  for(let i=0;i<2100;i++){
    const x=rnd()*w,y=rnd()*h,s=rnd()*22;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*.5,y+2,x+s,y);
    c.lineWidth=.4+rnd()*1.9;c.strokeStyle=i%3?'#d8fffa66':'#05467436';c.stroke();
  }
}
function deckle(c,w,h,rnd){
  c.beginPath();
  for(const [x,y,dx,dy,n] of [[0,0,1,0,w],[w,0,0,1,h],[w,h,-1,0,w],[0,h,0,-1,h]]){
    for(let j=0;j<n;j+=4){
      const a=3+rnd()*6+Math.cos(j*.097)*2;
      c.lineTo(x+dx*j-dy*a,y+dy*j+dx*a);
    }
  }
  c.closePath();
}
function terrain(c,art,t,w,h,rnd,p){
  const idx=[0,1,2,3,1,3,0,1][t.i],sample=art.scenes;
  const tint=['#ffedc9','#deeabb','#dfedf6','#ffefb3','#f9d7d5','#fcd3ac','#deecee','#f0c389'][t.i];
  c.fillStyle=tint;c.fillRect(0,0,w,h);
  if(sample){
    const sx=sample.naturalWidth/2,sy=sample.naturalHeight/2;
    c.save();c.globalAlpha=t.i<4?.88:[.49,.5,.43,.22][t.i-4];
    c.drawImage(sample,idx%2*sx+5,Math.floor(idx/2)*sy+5,sx-10,sy-10,0,0,w,h);
    c.restore();
  }
  if(t.i>=4){
    const tone=[['#d45d7973','#fff8db96','#ce50727a'],['#e6822b42','#e3b83a66','#bd3d295e'],
      ['#43859e42','#4f9a7b47','#f0eecc88'],['#c2642b55','#fef1c481','#e8a73377']][t.i-4];
    for(let i=0;i<185;i++){
      const x=rnd()*w,y=rnd()*h;
      if(x>w*.15&&x<w*.85&&y>h*.19&&y<h*.78)continue;
      c.save();c.translate(x,y);c.scale(1,t.i===7?.24:.72);glow(c,0,0,rnd()*37+10,tone[i%3]);c.restore();
    }
    const items=[[30,8,31],[34,35,48],[40,41,45],[57,28,22]][t.i-4];
    for(const [idx,x,y,width] of [[0,w*.1,h*.85,220],[1,w*.87,h*.15,219],[2,w*.91,h*.83,204]]){
      c.save();glow(c,x,y,width*.72,'#fffaeadd');c.globalAlpha=.66;p.stamp(items[idx],x,y,width,0);c.restore();
    }
    // Painted petals, lanterns, architectural terraces or drifting sand.
    for(let j=0;j<(t.i===5?19:220);j++){
      const x=rnd()*w,y=rnd()*h;
      if(x>w*.09&&x<w*.91&&y>h*.12&&y<h*.92)continue;
      c.save();c.translate(x,y);
      const radius=3+7*rnd();
      if(t.i===5){
        c.strokeStyle='#82532999';c.lineWidth=1.4;c.beginPath();c.moveTo(0,-19);c.lineTo(0,21);c.stroke();
        c.beginPath();c.ellipse(0,0,10,14,0,0,Math.PI*2);c.fillStyle='#c14020ee';c.fill();
        c.fillStyle='#ffa953';c.fillRect(-5,-11,3,20);
      }else if(t.i===4){
        for(let a=0;a<5;a++){c.rotate(Math.PI*.4);c.beginPath();c.ellipse(0,radius*.54,.48*radius,.68*radius,0,0,Math.PI*2);
          c.fillStyle=['#f5859cbb','#fff8e9bb','#ea6b96ad'][j%3];c.fill();}
        p.circle(0,0,radius*.19,'#9d485c');
      }else{
        c.rotate(t.i===6?-.36:-.22);
        c.fillStyle=tone[j%3];c.fillRect(-radius,0,radius*(t.i===6?2:7),t.i===6?radius*2:1.5);
      }
      c.restore();
    }
  }
  c.save();c.translate(w/2,h/2);c.scale(1,.64);
  glow(c,0,0,w*.48,'#fff5df39');c.restore();
}
function paint(c,m,art,p,w,h,proj){
  const rnd=mixSeed(m.title+m.days[0].date+m.theme.id);
  c.save();
  deckle(c,w,h,rnd);c.save();c.clip();
  let coast=[];
  if(!art.overlay){try{coast=coastFor(proj,w,h);}catch{/* keep the landscape if shoreline data is missing */}}
  if(coast.length){
    ocean(c,w,h,rnd);coastPath(c,coast);
    for(const [col,lw] of [['#a2f5d94b',33],['#82e2ce92',18],['#fcf5cbdf',7],['#886533',2.8]]){
      c.lineWidth=lw;c.strokeStyle=col;c.stroke();
    }
    c.save();c.clip('evenodd');
  }
  terrain(c,art,m.theme,w,h,rnd,p);
  if(coast.length)c.restore();
  if(art.overlay)c.drawImage(art.overlay,0,0,w,h);
  c.fillStyle='#59350d17';
  for(let i=0;i<16000;i++)c.fillRect(rnd()*w,rnd()*h,rnd()*2+.3,rnd()*2+.25);
  c.restore();
  // compass rose points to geographic north in the Mercator frame
  if(m.located){
    const x=69,y=78;
    glow(c,x,y,68,'#fff8e4de');
    p.circle(x,y,35,'#fff8e446','#815838',1.6);
    c.save();c.translate(x,y);
    for(let i=0;i<8;i++){
      const length=i%2?29:44;
      c.beginPath();c.moveTo(0,-length);c.lineTo(-6,0);c.lineTo(6,0);c.closePath();
      c.fillStyle=i?'#49625e':'#ae3523';c.fill();
      c.beginPath();c.moveTo(0,-length);c.lineTo(0,0);c.lineTo(6,0);c.closePath();
      c.fillStyle='#fff1c9';c.fill();c.strokeStyle='#68553a';c.lineWidth=1.1;c.stroke();c.rotate(Math.PI/4);
    }
    c.restore();p.text('N',x,22,18,'#4f321f');
  }
  c.restore();return coast.length;
}


function streetStyle(){
  const style={version:8,sources:{landscape:{type:'vector',url:'https://tiles.openfreemap.org/planet/latest'}},layers:[]};
  const layer=(id,source,type,paint,filter,minzoom=0)=>{
    const item={id,source:'landscape','source-layer':source,type,paint,minzoom};
    if(filter)item.filter=filter;
    if(type==='line')item.layout={'line-join':'round','line-cap':'round'};
    style.layers.push(item);
  };
  const cls=(...values)=>['in',['get','class'],['literal',values]];
  const width=(a,b)=>['interpolate',['linear'],['zoom'],6,a,14,b];
  layer('parks','landcover','fill',{'fill-color':'#84aa59','fill-opacity':.36},cls('wood','grass','farmland'));
  layer('squares','park','fill',{'fill-color':'#79ad66','fill-opacity':.4});
  layer('lakes','water','fill',{'fill-color':'#499fb8','fill-opacity':.91,'fill-outline-color':'#3a7888'});
  layer('rivers','waterway','line',{'line-color':'#459bad','line-width':width(1,4),'line-opacity':.77},cls('river','canal'),6);
  layer('blocks','building','fill',{'fill-color':'#bc886b','fill-opacity':.21},null,13);
  const major=cls('motorway','trunk','primary','secondary','tertiary');
  layer('sidewalk','transportation','line',{'line-color':'#fff1ce','line-width':width(.8,2),'line-opacity':.72},cls('minor','residential','service'),11);
  layer('ink','transportation','line',{'line-color':'#93694f','line-width':width(1.2,5.7),'line-opacity':.55},major,7);
  layer('roads','transportation','line',{'line-color':'#fff5d8','line-width':width(.7,4),'line-opacity':.93},major,7);
  return style;
}
function streetLayer(proj,load,signal,timeout=10000){
  const f=proj?.frame;
  if(!f||signal?.aborted||f.zoom<.8||f.zoom>18||Math.abs(f.cy)+f.sy/2>179.9||
    typeof load!=='function'||typeof document==='undefined')return Promise.resolve(null);
  // No trip state, pin labels, custom URLs or GeoJSON data are attached to the map.
  return new Promise(resolve=>{
    let map=null,div=null,done=false;
    const cancel=()=>finish(null);
    const timer=setTimeout(cancel,timeout);
    const finish=surface=>{
      if(done)return;
      done=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);
      try{map?.remove();}catch{}
      div?.remove();resolve(surface);
    };
    signal?.addEventListener('abort',cancel,{once:true});
    Promise.resolve().then(()=>done?null:load()).then(lib=>{
      if(done)return;
      div=document.createElement('div');
      div.style.cssText='position:fixed;left:-4000px;top:0;width:1124px;height:749px;opacity:0;pointer-events:none;overflow:hidden;';
      div.setAttribute('aria-hidden','true');document.body.appendChild(div);
      map=new lib.Map({container:div,style:streetStyle(),center:f.center,zoom:f.zoom,
        interactive:false,trackResize:false,attributionControl:false,renderWorldCopies:true,
        pixelRatio:1.25,canvasContextAttributes:{preserveDrawingBuffer:true},fadeDuration:0});
      map.on('error',cancel);
      map.once('idle',()=>{
        if(done)return;
        try{
          const live=map.getCanvas(),out=document.createElement('canvas');
          if(!live.width||!live.height||Math.abs(map.getZoom()-f.zoom)>.002)return cancel();
          const center=map.getCenter();
          if(Math.abs(merc(center.lat)-f.cy)>f.sy*.001||Math.abs(wrap(center.lng-f.cx))>f.sx*.001)return cancel();
          out.width=live.width;out.height=live.height;
          const ctx=out.getContext('2d');
          ctx.drawImage(live,0,0);
          ctx.getImageData(0,0,1,1); // A tainted layer must never prevent PNG download.
          finish(out);
        }catch{cancel();}
      });
    }).catch(cancel);
  });
}
const api={themes,stamps,themeFor,stampFor,projection,paint,streetLayer,streetStyle,glow,coastFor};
if(node)module.exports=api;else root.TBAtlas=api;
})(globalThis);
