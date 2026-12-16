// TravelBook travel prints. The renderer is local and reads the same ordered stops
// and verified road geometries as the daily map. No trip state is written.
(function(root){
'use strict';
const C=typeof module!=='undefined'&&module.exports ? require('./core.js') : root.TB;
const A=typeof module!=='undefined'&&module.exports?require('./atlas.js'):root.TBAtlas;
const colors=['#bd4231','#147555','#3864a0','#8f497e','#b36313','#166f83'];
const pad=n=>String(n).padStart(2,'0'), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dateShort=d=>d.slice(5).replace('-','.'), weekday=d=>'日一二三四五六'[new Date(d+'T00:00Z').getUTCDay()];
const clean=v=>String(v??'').replace(/\s+/g,' ').trim();
const insideIsland=([lon,lat])=>lon>=126.14&&lon<=126.99&&lat>=33.19&&lat<=33.58;
const atTaichung=([lon,lat])=>Math.abs(lon-120.6)<0.02&&Math.abs(lat-24.254)<0.02;
const xy=e=>C.coords(e)?[Number(e.lng),Number(e.lat)]:null;
const shortNames=new Map([
 ['台中國際機場出發','台中機場'],['抵達台中國際機場','台中機場'],['抵達濟州國際機場','濟州機場'],
 ['LOTTE 租車取車（示範）','租車取車'],['LOTTE 租車還車（示範）','租車還車'],
 ['梨湖海水浴場・紅白馬燈塔','梨湖紅白馬燈塔'],['涯月漢潭海岸步道','漢潭海岸步道'],
 ['O’Sulloc 綠茶博物館','綠茶博物館'],['世界汽車與鋼琴博物館','汽車與鋼琴博物館'],
 ['SNOOPY GARDEN 史努比庭園','史努比庭園'],['ECOLAND 森林小火車','森林小火車'],
 ['濟州國際機場報到','機場報到'],['濟州國際機場出發','濟州起飛']
]);
const motifs=[
  [/飛機|航班|機場|空港|airport|flight|공항/i,0],[/鋼琴|汽車博物館/i,10],
  [/租車|取車|還車|自駕|rent.?a.?car/i,1],[/龍頭岩|용두암|yongduam/i,2],
  [/市場|購物|市集|夜市|商店|商場|Shopping|market/i,3],[/馬燈塔|이호|iho\b/i,4],
  [/住宿|飯店|酒店|民宿|旅館|hotel|stay|旅舍|退房|入住/i,5],
  [/海岸|涉地可支|漢潭|步道|海邊|seopjikoji/i,6],[/沙灘|海水浴場|海灘|beach/i,7],
  [/茶園|茶博物館|綠茶|sulloc|抹茶/i,9],[/獨立岩|외돌개|oedolgae/i,11],
  [/瀑布|falls|폭포/i,12],[/畫廊|美術|藝術|art museum|李仲燮/i,13],
  [/日出峰|성산|seongsan/i,14],[/火車|列車|鐵道|ecoland|train/i,15],
  [/庭園|公園|花園|植物園|森林|garden|park|花海/i,8]
];
function motif(e){
  for(const [re,n] of motifs)if(re.test(e.title))return n;
  return ({住宿:5,交通:1,航班:0,購物:3,餐飲:16})[e.category]??17;
}
// Secondary motifs differentiate check-in, departure, arrival, and returning home.
function illustration(e,art){
  const s=e.title;
  if(art===0){
    if(/報到|check.?in/i.test(s))return 21;
    if(/抵達台中|返家|回家/.test(s))return 22;
    if(/抵達|入境|arrival/i.test(s))return 20;
  }
  if(/史努比|snoopy/i.test(s))return 23;
  if(/涉地可支|seopjikoji/i.test(s))return 24;
  if(/shilla stay|住宿出發|返回住宿/i.test(s))return 25;
  if(/退房|check.?out/i.test(s))return 25;
  if(/咖啡|早餐|下午茶|café|cafe|coffee/i.test(s))return 27;
  if(art===16||/午餐|晚餐|麵店|餐廳|美食/.test(s))return 26;
  if(art===17)return 28;
  return art;
}
function dayModel(s,date,i){
  const plan=C.roadPlan(s.events.filter(e=>e.date===date));
  const stops=plan.stops.map((e,j)=>{
    const title=clean(e.title)||'未命名',art=motif(e);
    return {n:j+1,title,brief:shortNames.get(title)||title,time:clean(e.time),p:xy(e),art,stamp:A.stampFor(e,illustration(e,art),C.coords(e)&&insideIsland(xy(e)))};
  });
  const legs=plan.legs.map((l,j)=>{
    const a=stops[j].p,b=stops[j+1].p;
    if(!a||!b)return null;
    const road=l.road?.points;
    const valid=Array.isArray(road)&&road.length>1&&road.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90);
    return {points:valid?road:[a,b],road:valid,mode:l.mode,time:l.time,from:j,to:j+1};
  });
  return {n:i+1,date,label:clean(s.trip.dayLabels?.[date]),color:colors[i%colors.length],stops,legs};
}
function model(s,dayIndex=null,page=0,choice='auto',streets=false,overrides=null){
  const dates=C.days(s), all=dayIndex===null;
  const index=all?0:clamp(Math.trunc(Number(dayIndex))||0,0,dates.length-1);
  const cur=all?null:dayModel(s,dates[index],index);
  const limit=all?6:8,total=all?dates.length:cur.stops.length;
  const pages=Math.max(1,Math.ceil(total/limit));
  page=clamp(Math.trunc(Number(page))||0,0,pages-1);
  const start=page*limit;
  // A continuation repeats the previous pin only on the map so the boundary leg survives.
  const days=all?dates.slice(start,start+limit).map((d,j)=>dayModel(s,d,j+start)):[{
    ...cur,stops:cur.stops.slice(start,start+limit),previous:cur.stops[start-1],
    legs:cur.legs.slice(Math.max(0,start-1),start+limit-1)
  }];
  const stops=days.flatMap(d=>d.stops), located=stops.filter(e=>e.p);
  const shown=days.flatMap(d=>d.previous?[d.previous,...d.stops]:d.stops);
  const present=shown.filter(e=>e.p);
  // Only detach an airport with a matching flight. Stand-alone Taiwan stops stay on the full map.
  const airStops=new Set();
  for(const d of days){
    const list=d.previous?[d.previous,...d.stops]:d.stops;
    for(const [i,leg] of d.legs.entries()){
      if(leg?.mode!=='other')continue;
      const a=list[i],b=list[i+1];
      if(a.art!==0||b.art!==0)continue;
      if(atTaichung(a.p)&&insideIsland(b.p))airStops.add(a);
      if(insideIsland(a.p)&&atTaichung(b.p))airStops.add(b);
    }
  }
  const island=present.some(e=>insideIsland(e.p))&&airStops.size<=2&&
    present.every(e=>insideIsland(e.p)||airStops.has(e));
  const offIsland=e=>island&&e.p&&!insideIsland(e.p);
  const flights=[];
  for(const d of days){
    const list=d.previous?[d.previous,...d.stops]:d.stops;
    d.pins=list.filter(e=>e.p&&!offIsland(e));
    d.lines=d.legs.filter((l,i)=>{
      if(!l)return false;
      const a=list[i],b=list[i+1];
      if(!island||(!offIsland(a)&&!offIsland(b)))return true;
      if(offIsland(a)!==offIsland(b)&&l.mode==='other'&&a.art===0&&b.art===0)
        flights.push({from:a,to:b,time:l.time,color:d.color});
      return false;
    });
  }
  const demo=s.trip.title==='JEJU 2027 · DEMO'&&island;
  const data={all,days,stops,located:located.length,island,flights,demo,page,pages,
    title:demo&&dates.length===5?'濟州島五天四夜自駕遊':clean(s.trip.title),
    dateStart:dates[0],dateEnd:dates.at(-1),count:dates.length,
    name:'TravelBook-'+(all?dates[0]+'-Overview':'Day'+pad(index+1)+'-'+dates[index])+(pages>1?'-'+pad(page+1):'')+'.png'};
  data.theme=A.themeFor(data,choice);
  // The selection belongs to the preview only. Keep inferred terrain and saved data intact.
  if(overrides?.size)for(const d of days)for(const e of d.stops){
    const custom=overrides.get(d.date+'#'+e.n);
    if(A.stamps.some(item=>item.id===custom))e.stamp=custom;
  }
  data.artJeju=island&&choice==='auto'&&!streets;
  return data;
}
// Control points register real longitude and latitude to the perspective painting.
// The registration is deliberately schematic. Never use it for navigation or distances.
const control=[
 [126.15,33.30,30,570],[126.45,33.495,340,222],[126.495,33.506,531,184],
 [126.512,33.515,648,158],[126.526,33.512,726,172],[126.491,33.486,594,259],
 [126.31,33.459,247,336],[126.23899,33.39248,96,459],[126.24024,33.38911,124,493],[126.29,33.306,236,667],
 [126.35,33.283,390,682],[126.546,33.24,708,768],[126.572,33.245,836,748],[126.5644,33.24555,787,703],
 [126.53,33.363,755,383],[126.78,33.442,1124,307],[126.936,33.462,1421,300],
 [126.93,33.424,1354,389],[126.67,33.462,949,244],[126.84,33.54,1222,132]
];
function islandPoint([lon,lat]){
  const base=(x,y)=>[34+1750*(x-126.15),176+2040*(33.51-y)-365*(x-126.5)];
  const p=base(lon,lat);
  let dx=0,dy=0,sum=0;
  for(const [x,y,u,v] of control){
    const b=base(x,y),w=1/(0.00000001+((x-lon)**2+1.45*(y-lat)**2)**1.35);
    dx+=w*(u-b[0]);dy+=w*(v-b[1]);sum+=w;
  }
  return [clamp((p[0]+dx/sum)/1536,.03,.97),clamp((p[1]+dy/sum)/1024,.06,.94)];
}
function projection(m){
  return m.artJeju?islandPoint:A.projection(m);
}
const ink='#173f3c',sepia='#5b4333',red='#b54832',paper='#fff8e8',rule='#aa8d65';
const serif='"Iowan Old Style","Noto Serif CJK TC","Songti TC","PMingLiU",serif';
const sans='"Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",sans-serif';
const hand='"TravelPen","Caveat",cursive';
const W=1200,mapX=38,mapY=210,mapW=W-mapX*2,mapH=mapW/1.5;
function painter(c,art){
  const text=(s,x,y,size,color=ink,family=serif,weight=700,align='center',width)=>{
    c.font=weight+' '+size+'px '+family;c.fillStyle=color;c.textBaseline='middle';c.textAlign=align;
    if(width)c.fillText(s,x,y,width);else c.fillText(s,x,y);
  };
  function fit(s,w,size=26,family=serif,weight=700){
    c.font=weight+' '+size+'px '+family;
    if(c.measureText(s).width<=w)return s;
    let out='';
    for(const ch of s){if(c.measureText(out+ch+'…').width>w)break;out+=ch;}
    return out+'…';
  }
  function stroke(col,width=1,dashes=[]){
    c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dashes);c.stroke();c.setLineDash([]);
  }
  function line(x,y,xx,yy,col=rule,width=1,dash=[]){
    c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);stroke(col,width,dash);
  }
  function box(x,y,w,h,r,bg,col,width=1){
    c.beginPath();
    if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
    if(bg){c.fillStyle=bg;c.fill();}if(col)stroke(col,width);
  }
  function circle(x,y,r,bg,out,width=1){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=bg;c.fill();if(out)stroke(out,width);
  }
  function diamond(x,y,r,col){
    c.save();c.translate(x,y);c.rotate(Math.PI/4);box(-r,-r,r*2,r*2,1,col);c.restore();
  }
  function stamp(n,x,y,size,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);
    const atlas=n>=46?art.landmarks:art.motifs;
    if(n>=30&&n<=61&&atlas){
      const u=atlas.naturalWidth/4,v=atlas.naturalHeight/4,j=(n-30)%16;
      c.globalCompositeOperation='multiply';
      c.drawImage(atlas,j%4*u+3,Math.floor(j/4)*v+3,u-6,v-6,-size/2,-size/2,size,size);
    }else if(art.travel&&n>=20&&n<=28){
      const u=art.travel.naturalWidth/3,j=n-20;
      c.globalCompositeOperation='multiply';
      c.drawImage(art.travel,j%3*u+3,Math.floor(j/3)*u+3,u-6,u-6,-size/2,-size/2,size,size);
    }else if(art.sheet&&n>=0&&n<16){
      const unit=art.sheet.naturalWidth/4;
      c.globalCompositeOperation='multiply';
      c.drawImage(art.sheet,n%4*unit+2,Math.floor(n/4)*unit+2,unit-4,unit-4,-size/2,-size/2,size,size);
    }else{
      // A small original compass or plate if a place has no matching vignette.
      c.scale(size/160,size/160);
      circle(0,0,58,'#f7dfaa',sepia,2);circle(0,0,49,paper,rule,1.5);
      if(n===16){
        circle(0,0,37,'#faf4e4',ink,2);circle(0,0,20,'#f1b94e',sepia,2);
        for(const side of [-1,1]){line(68*side,36,68*side,-29,sepia,5);circle(68*side,-28,8,rule,sepia,2);}
      }else{
        c.rotate(.47);
        for(let i=0;i<8;i++){
          c.rotate(Math.PI/4);c.beginPath();c.moveTo(-10,1);c.lineTo(0,i%2?-44:-28);c.lineTo(10,1);c.fillStyle=i===7?red:'#47887e';c.fill();stroke(sepia,1);
        }circle(0,0,6,paper,sepia,1.5);
      }
    }
    c.restore();
  }
  function ground(h){
    c.fillStyle=paper;c.fillRect(0,0,W,h);c.lineJoin=c.lineCap='round';
    // A repeatable paper texture at print resolution.
    const g=c.createRadialGradient(560,h*.52,250,560,h*.52,h*.74);
    g.addColorStop(0,'#fffdf26b');g.addColorStop(1,'#cb9b4f2e');c.fillStyle=g;c.fillRect(0,0,W,h);
    let seed=43;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    c.fillStyle='#b58f5421';
    for(let j=0;j<46000;j++)c.fillRect(rnd()*W,rnd()*h,rnd()*2+.4,rnd()*1.4+.2);
    box(16,16,W-32,h-32,14,null,'#836f51',2);
    box(23,23,W-46,h-46,10,null,'#bea478',1);
    for(const x of [23,W-23])for(const y of [23,h-23]){
      circle(x,y,8,paper,rule,2);diamond(x,y,3.4,sepia);
    }
  }
  function header(m){
    const d=m.days[0],col=m.all?red:d.color;
    const left=m.all?(m.island?1:28):[22,4,28,8,1][(d.n-1)%5];
    const right=m.all?(m.island?0:22):[0,27,13,24,21][(d.n-1)%5];
    const heading=m.artJeju?'Jeju Island':m.theme.en;
    const main=m.stops.find(e=>e.stamp>=30&&e.stamp!==m.theme.right);
    stamp(m.artJeju?left:main?.stamp??m.theme.left,155,111,169,-.06);
    stamp(m.artJeju?right:m.theme.right,1046,111,174,.04);
    const top=m.all?heading+'   /   '+m.dateStart.slice(0,4):'Day '+pad(d.n)+'   /   '+heading;
    text(top,600,57,38,col,hand,700,'center',475);
    line(290,58,389,58,rule,1.6);line(811,58,910,58,rule,1.6);diamond(392,58,4,col);diamond(808,58,4,col);
    const name=m.all?m.title:(d.label||m.title);
    text(fit(name,875,39),600,114,61,ink,serif,700,'center',737);
    const summary=m.all?(m.dateStart.replaceAll('-','.')+(m.dateEnd!==m.dateStart?'  —  '+m.dateEnd.replaceAll('-','.'):'')+'    /    '+m.count+' 天'+(m.count>1?' '+(m.count-1)+' 夜':'')):
      (d.date.replaceAll('-','.')+'  週'+weekday(d.date)+'    /    '+(d.label?m.title+'    /    ':'')+d.stops.length+' 站');
    text(fit(summary,788,20,sans,500),600,174,23,sepia,sans,500,'center',720);
  }
  return {text,fit,stroke,line,box,circle,diamond,stamp,ground,header};
}

// No synthetic coordinates. A separate journal layout keeps unlocated stops useful.
function unlocatedJournal(c,m,p){
  const {text,fit,box,stamp,line}=p;
  const arr=m.all?m.days.filter(d=>d.stops.length).map(d=>({e:d.stops.find(e=>e.stamp>=30)||d.stops[0],
    label:d.label||d.stops[0].brief,n:'D'+d.n,color:d.color})):
    m.stops.map(e=>({e,label:e.brief,n:pad(e.n),color:m.days[0].color}));
  if(!arr.length)return;
  box(mapW/2-143,34,286,46,23,paper,sepia,1.3);
  text('尚未定位  ·  依行程排列',mapW/2,57,21,sepia,sans);
  const rows=arr.length>4?2:1,first=Math.ceil(arr.length/rows),rowH=588/rows;
  const slots=arr.map((item,j)=>{
    const row=j>=first?1:0,len=row?arr.length-first:first,slot=1040/len;
    const x=42+((row?len-1-j%first:j%first)+.5)*slot,y=91+(row+.46)*rowH;
    const size=Math.min(260,slot*.62,rows===1?260:177);
    return {...item,x,y,size,slot,row};
  });
  // The arrows are a reading order, never a geographically positioned line.
  for(let j=1;j<slots.length;j++){
    const a=slots[j-1],b=slots[j],vertical=b.row!==a.row;
    const sign=vertical?1:(a.row?-1:1),radius=a.size*.45;
    const x=a.x+(vertical?radius:radius*sign),y=a.y;
    const xx=b.x+(vertical?radius:-radius*sign),yy=b.y;
    const mx=(x+xx)*.5+(vertical?80:0),my=(y+yy)*.5+(vertical?0:-42);
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,xx,yy);
    p.stroke(paper,9);p.stroke(b.color,4,[9,7]);
    c.save();c.translate((x+2*mx+xx)/4,(y+2*my+yy)/4);c.rotate(Math.atan2(yy-y,xx-x));
    c.beginPath();c.moveTo(-9,-9);c.lineTo(11,0);c.lineTo(-9,9);c.closePath();
    p.stroke(paper,4);c.fillStyle=b.color;c.fill();c.restore();
  }
  slots.forEach(({e,n,label,color,x,y,slot,size})=>{
    A.glow(c,x,y,size*.85,'#fffae8f9');stamp(e.stamp,x,y,size);
    const t=fit(label,Math.min(250,slot-86),23,sans);
    c.font='700 23px '+sans;
    const w=c.measureText(t).width+83,yy=y+size/2+11;
    box(x-w/2,yy-22,w,44,9,paper,sepia,1.3);
    box(x-w/2+2,yy-20,52,40,8,color);
    text(n,x-w/2+28,yy,21,'white',sans,700,'center',48);
    text(t,x+24,yy,23,ink,sans);
  });
}
function drawMap(c,m,art,p){
  const {text,fit,stroke,line,box,circle,stamp}=p;
  const project=projection(m),loc=pair=>{const [x,y]=project(pair);return [x*mapW,y*mapH];};
  c.save();c.translate(mapX,mapY);
  if(m.artJeju&&art.island){
    c.drawImage(art.island,0,0,mapW,mapH);
  }else{
    A.paint(c,m,art,p,mapW,mapH,project);
    if(!m.located){unlocatedJournal(c,m,p);c.restore();return;}
  }
  function route(leg,col){
    const pts=leg.points.map(loc),[x,y]=pts[0],[a,b]=pts.at(-1),dist=Math.hypot(x-a,y-b);
    if(!leg.road&&dist<1)return;
    c.beginPath();c.moveTo(x,y);
    if(leg.road){
      for(const v of pts.slice(1))c.lineTo(...v);
    }else{
      // A modest bend separates identical outbound and return journeys.
      const bend=Math.min(52,dist*.19);
      c.quadraticCurveTo((x+a)/2+(b-y)/dist*bend,(y+b)/2+(x-a)/dist*bend,a,b);
    }
    stroke('#fffbebef',m.all?8.5:11);
    stroke(col,m.all?5.5:7,leg.road?[]:[12,9]);
    if(!leg.road&&dist>124){
      const bend=Math.min(52,dist*.19)/2;
      c.save();c.translate((x+a)/2+(b-y)/dist*bend,(y+b)/2+(x-a)/dist*bend);
      c.rotate(Math.atan2(b-y,a-x));c.beginPath();c.moveTo(-9,-8);c.lineTo(9,0);c.lineTo(-9,8);c.closePath();
      stroke(paper,4);c.fillStyle=col;c.fill();c.restore();
    }
  }
  for(const d of m.days)for(const leg of d.lines)route(leg,d.color);
  const dots=[],wanted=[],used=new Set(),blocked=[];
  const isInside=(x,y,r)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
  const intersects=(a,b,gap=6)=>a.x<b.x+b.w+gap&&b.x<a.x+a.w+gap&&a.y<b.y+b.h+gap&&b.y<a.y+a.h+gap;
  function origin(pt){return pt.map(v=>v.toFixed(5)).join(',');}
  for(const d of m.days){
    const groups=new Map();
    for(const e of d.pins){
      const key=origin(e.p);
      if(!groups.has(key)){
        const [x,y]=loc(e.p),dot={x,y,color:d.color,key,e,ids:[]};
        groups.set(key,dot);dots.push(dot);
      }
      groups.get(key).ids.push(e.n);
    }
    const arr=[...groups.values()];
    if(!m.all)wanted.push(...arr);
    else {
      // Spread a few highlights over the whole page. The itinerary below keeps the order.
      const score=it=>it.e.stamp>=30?4:[4,9,12,14,15].includes(it.e.art)?4:[2,3,7,8,10,11,13,16,17].includes(it.e.art)?3:[0,1,5].includes(it.e.art)?0:2;
      arr.sort((a,b)=>score(b)-score(a));
      const chosen=[];
      for(const v of arr){
        if(used.has(v.key)||chosen.some(a=>Math.hypot(a.x-v.x,a.y-v.y)<135)||chosen.length>=2||chosen.length&&score(v)<1)continue;
        used.add(v.key);chosen.push(v);wanted.push({...v,day:d.n});
      }
    }
  }
  if(m.artJeju&&art.island)blocked.push({x:0,y:0,w:146,h:146});
  if(!m.artJeju||!art.island)blocked.push({x:0,y:0,w:133,h:138});
  // Long flights would compress the useful part of the island. Give them a separate inset.
  if(m.flights.length){
    const flights=m.flights.slice(0,2);
    const r={x:mapW*.255,y:mapH-28-flights.length*50,w:mapW*.49,h:flights.length*50+6};
    blocked.push(r);box(r.x,r.y,r.w,r.h,12,'#fff9e9f5',sepia,1.4);
    flights.forEach((v,i)=>{
      const label=e=>e.art===0&&atTaichung(e.p)?'台中':'濟州';
      const t=[v.from,v.to].map(e=>(m.all?'':pad(e.n)+'  ')+label(e)+' '+(e.time||'待定'));
      const cy=r.y+28+i*50;
      text(t[0],r.x+17,cy,23,v.color,sans,700,'left',166);
      text(t[1],r.x+r.w-17,cy,23,v.color,sans,700,'right',166);
      text(v.time===null?'飛往  →':'飛行 '+v.time+' 分  →',mapW/2,cy,21,sepia,sans,500);
    });
  }
  const labels=[],painted=new Set();
  // Reserve space for the individual stamp as well as the label. In a dense area
  // prefer a smaller stamp or a text-only callout over obscuring another pin.
  const samples=[];
  for(const d of m.days)for(const leg of d.lines){
    const pts=leg.points,step=Math.max(1,Math.floor(pts.length/10));
    if(leg.road){for(let i=0;i<pts.length;i+=step)samples.push(loc(pts[i]));}
    else{
      const [x,y]=loc(pts[0]),[u,v]=loc(pts[1]);
      for(let k=1;k<10;k++)samples.push([x+(u-x)*k/10,y+(v-y)*k/10]);
    }
    if(samples.length>500)break;
  }
  for(const v of wanted){
    const numbers=v.day?'D'+v.day:v.ids.map(pad).join('·');
    const name=v.ids.length>1&&v.e.art===5?'住宿':v.ids.length>1&&v.e.art===0&&m.island?'濟州機場':v.e.brief;
    const size=23,caption=fit(name,219,size,sans);
    c.font='700 '+size+'px '+sans;
    const tag=Math.min(105,Math.ceil(c.measureText(numbers).width+19));
    const w=tag+Math.ceil(c.measureText(caption).width)+25,h=43;
    let best=null,loss=Infinity;
    // Try both sides, above/below and progressively wider offsets. Labels never cover prior labels.
    const allow=!m.artJeju&&!painted.has(v.e.stamp);
    const iconSize=wanted.length<=4?158:wanted.length<=6?134:108;
    for(const icon of allow?[iconSize,87,0]:[0]){
    for(let gap=25;gap<mapH+20;gap+=29){
      for(const side of [-1,1]){
        for(const [rx,ry] of [[v.x-w/2,v.y+side*(gap+h/2)-h/2],[v.x+side*(gap+w/2)-w/2,v.y-h/2],
          [v.x+side*gap-w/2,v.y-gap-h],[v.x+side*gap-w/2,v.y+gap],
          [v.x+side*(gap+w/2)-w/2,v.y+gap],[v.x+side*(gap+w/2)-w/2,v.y-gap-h]]){
          const x=clamp(rx,15,mapW-15-w),y=clamp(ry,13,mapH-14-h);
          const below=(y+h/2>=v.y);
          const boxY=below?y:y-icon;
          const r={x:x-Math.max(0,(icon-w)/2),y:boxY,w:Math.max(w,icon),h:h+icon};
          if(r.x<11||r.x+r.w>mapW-11||r.y<11||r.y+r.h>mapH-11||blocked.some(b=>intersects(r,b,9)))continue;
          const ax=clamp(v.x,x+9,x+w-9),ay=clamp(v.y,y+4,y+h-4);
          const len=Math.hypot(ax-v.x,ay-v.y);
          if(len<18)continue;
          const over=dots.some(o=>isInside(o.x,o.y,{x:r.x-14,y:r.y-14,w:r.w+28,h:r.h+28}));
          if(over&&icon)continue;
          const obscures=icon?samples.reduce((n,[xx,yy])=>n+(isInside(xx,yy,r)?1:0),0):0;
          let cross=0;
          for(let t=0;t<=1;t+=.08){
            if(blocked.some(b=>isInside(v.x+t*(ax-v.x),v.y+t*(ay-v.y),b)))cross+=20;
          }
          const cost=len+over*4200+cross+obscures*22+Math.hypot(x+w/2-v.x,y+h/2-v.y)*.20
            +(m.artJeju&&intersects(r,{x:466,y:247,w:183,h:136})?40:0)+(allow?icon===0?162:icon===87?62:0:0);
          if(cost<loss){best={r,x,y,w,h,ax,ay,v,tag,caption,numbers,icon,iy:below?y+h+icon/2-3:y-icon/2+3};loss=cost;}
        }
      }
      if(loss<gap||gap>240&&icon)break;
    }
    if(loss<78)break;
    }
    if(best){blocked.push(best.r);labels.push(best);if(best.icon)painted.add(v.e.stamp);}
  }
  for(const {x,w,icon,iy,v} of labels){
    if(!icon)continue;
    A.glow(c,x+w/2,iy,icon*.75,'#fff9e7fb');
    stamp(v.e.stamp,x+w/2,iy,icon,(v.e.n%2?.03:-.03));
  }
  for(const {ax,ay,v} of labels){
    line(v.x,v.y,ax,ay,paper,5);line(v.x,v.y,ax,ay,sepia,2.4);
  }
  for(const v of dots){
    circle(v.x,v.y,m.all?8:10,v.color,'#fffbed',3.5);
    if(!m.all)circle(v.x,v.y,3,paper);
  }
  for(const r of labels){
    const {x,y,w,h,tag,v,numbers,caption}=r;
    c.save();c.shadowColor='#26261e72';c.shadowOffsetY=3;c.shadowBlur=6;
    box(x,y,w,h,10,paper,sepia,1.3);c.restore();
    box(x+2.5,y+2.5,tag,h-5,8,v.color);
    text(numbers,x+tag/2+2,y+h/2,21,'#fffef4',sans,700,'center',tag-10);
    text(caption,x+tag+12,y+h/2,23,'#2f3731',sans,700,'left');
  }
  c.restore();
}
function drawOverview(c,m,p,y){
  const {text,fit,line,stamp,stroke,diamond}=p,row=139;
  const featured=new Set();
  for(const [j,d] of m.days.entries()){
    const top=y+j*row,mid=top+row/2;
    if(j)line(68,top,W-68,top,rule,1.2,[3,6]);
    c.save();c.translate(138,mid-18);c.rotate(-.04);
    c.beginPath();c.moveTo(-76,-25);c.lineTo(76,-25);c.lineTo(67,0);c.lineTo(76,25);c.lineTo(-76,25);c.lineTo(-67,0);c.closePath();
    c.fillStyle=d.color;c.fill();text('Day '+pad(d.n),0,0,37,'#fff8e8',hand);c.restore();
    text(dateShort(d.date)+'  週'+weekday(d.date),138,mid+32,21,sepia,sans,600);
    line(236,mid-40,236,mid+41,'#c4aa80',1.4);diamond(236,mid,4,d.color);
    const items=d.stops,hero=items.find(e=>e.stamp>=30&&!featured.has(e.stamp))||items.find(e=>e.stamp>=30)||items.find(e=>[4,9,12,14,15].includes(e.art))||items.find(e=>![0,1,5].includes(e.art))||items[0];
    if(hero){featured.add(hero.stamp);stamp(hero.stamp,1062,mid,134,j%2?.03:-.03);}
    const name=d.label||hero?.title||'自由安排';
    text(fit(name,728,34),265,mid-34,34,d.color,serif,700,'left');
    const max=720;
    function wrap(size){
      c.font='500 '+size+'px '+sans;
      const lines=[];
      for(const e of items){
        const t=fit(e.brief,max,size,sans,500),last=lines.length-1;
        if(last>=0&&c.measureText(lines[last]+' → '+t).width<=max)lines[last]+=' → '+t;
        else lines.push(last<0?t:'→ '+t);
      }
      return lines;
    }
    let size=25,lines=wrap(size);
    while(lines.length>2&&size>21)lines=wrap(--size);
    if(lines.length>2)lines=[lines[0],fit(lines[1],max-160,size,sans,500)+' … 共 '+items.length+' 站'];
    if(!items.length)lines=['這天還沒有安排行程'];
    lines.forEach((s,k)=>text(s,265,mid+(lines.length===1?19:5)+k*34,size,ink,sans,500,'left',max));
  }
}
// A compact timetable accompanies the full illustrated journal when there are no coordinates.
function drawTimetable(c,m,p,y){
  const {text,fit,box,line}=p,d=m.days[0];
  for(const [j,e] of d.stops.entries()){
    const cy=y+41+j*82;
    if(j)line(86,cy-41,1114,cy-41,'#bd9f75',1.25,[4,6]);
    box(88,cy-23,74,46,10,d.color);
    text(pad(e.n),125,cy,25,'white',sans,700,'center',58);
    text(e.time||'待定',254,cy,30,d.color,sans,700,'center',145);
    line(354,cy-20,354,cy+20,rule,1.3);
    text(fit(e.title,685,31),397,cy,31,ink,serif,700,'left',688);
  }
}
function drawDaily(c,m,p,y){
  const {text,fit,stamp,stroke,box,circle}=p,d=m.days[0],n=d.stops.length;
  const rows=n>4?2:1,first=Math.ceil(n/rows);
  const rowH=325,slots=[];
  for(let j=0;j<n;j++){
    const row=j<first?0:1,len=row?n-first:first,idx=row?n-j-1:j;
    const unit=1070/len,x=65+unit*(idx+.5),cy=y+row*rowH+117;
    slots.push({x,cy,unit,row});
  }
  for(let i=1;i<n;i++){
    const a=slots[i-1],b=slots[i],sign=b.row?-1:1;
    c.beginPath();
    if(a.row===b.row){
      const start=a.x+sign*95,end=b.x-sign*95;
      c.moveTo(start,a.cy);c.bezierCurveTo((start+end)/2,a.cy-56,(start+end)/2,b.cy+56,end,b.cy);
      stroke(d.color,3.6,[5,8]);c.beginPath();
      c.moveTo(end-sign*14,b.cy-5);c.lineTo(end,b.cy);c.lineTo(end-sign*2,b.cy+14);
    }else{
      c.moveTo(a.x+96,a.cy);
      c.bezierCurveTo(1175,a.cy,1155,b.cy,b.x+99,b.cy);stroke(d.color,3.6,[5,8]);c.beginPath();
      c.moveTo(b.x+112,b.cy-12);c.lineTo(b.x+99,b.cy);c.lineTo(b.x+115,b.cy+8);
    }
    stroke(d.color,3.3);
  }
  d.stops.forEach((e,i)=>{
    const {x,cy,unit}=slots[i],col=d.color;
    stamp(e.stamp,x,cy,193,i%2?.023:-.035);
    circle(x-83,cy-68,25,col,paper,4);
    text(pad(e.n),x-83,cy-68,21,'white',sans,700,'center',39);
    box(x-54,cy+98,108,35,17,col);
    text(e.time||'待定',x,cy+115,22,'white',sans,700);
    const title=e.title.replace(/（示範）$/,'').replace('O’Sulloc',"O'Sulloc"),size=26;
    c.font='700 '+size+'px '+serif;
    let lines=[title];
    if(c.measureText(title).width>unit-25){
      let split=title.search(/[・ ](?!.*[・ ])/);
      const chars=Array.from(title);
      if(split<=1||c.measureText(title.slice(0,split)).width>unit-20)split=Math.ceil(chars.length/2);
      lines=[chars.slice(0,split).join(''),chars.slice(split).join('').replace(/^[・ ]/,'')];
    }
    lines.forEach((t,k)=>text(fit(t,unit-16,size),x,cy+159+k*32,size,ink,serif,700,'center',unit-22));
  });
}

function draw(canvas,m,art,scale=1.8){
  const y=mapY+mapH+64;
  const end=y+(m.all?m.days.length*139:!m.located?m.stops.length*82:(m.stops.length>4?650:325));
  const H=Math.ceil(end+92);
  canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
  const c=canvas.getContext('2d',{alpha:false});
  if(!c)throw Error('圖片過大，請關閉其他分頁後重試。');
  // The local watercolor and a geographic overlay always use the same projection as their pins.
  if(m.artJeju&&!art.island)m={...m,artJeju:false};
  c.scale(scale,scale);
  const p=painter(c,art);
  p.ground(H);p.header(m);drawMap(c,m,art,p);
  const subtitle=m.all?'Daily Routes':'Today’s Stops';
  p.text(subtitle,600,y-31,35,m.all?sepia:m.days[0].color,hand);
  for(const side of [-1,1]){
    p.line(600+side*143,y-29,600+side*524,y-29,rule,1.4);
    p.diamond(600+side*143,y-29,4,sepia);
  }
  if(m.all)drawOverview(c,m,p,y);else if(!m.located)drawTimetable(c,m,p,y);else drawDaily(c,m,p,y);
  p.line(67,end+6,1133,end+6,rule,1.3);
  const extra=m.stops.length>m.located?'  ·  '+(m.stops.length-m.located)+' 站未定位':'';
  const roads=m.days.some(d=>d.lines.some(l=>l.road));
  const info=(m.demo?'示範行程  ·  ':'')+(m.located?'插畫示意  '+(roads?'實線為已查道路，':'')+'虛線為站序'+extra:'行程順序示意  ·  尚未定位');
  const credit=art.overlay?'OpenFreeMap © OpenMapTiles  ·  Data from OpenStreetMap © contributors  ·  osm.org/copyright':
    roads?'© OpenStreetMap contributors  ·  osm.org/copyright':'';
  p.text(info,70,end+(credit?27:36),18,sepia,sans,500,'left',803);
  if(credit)p.text(credit,70,end+49,15,sepia,sans,500,'left',817);
  p.text('TravelBook'+(m.pages>1?'   '+(m.page+1)+' / '+m.pages:''),1127,end+36,29,ink,hand,700,'right');
  canvas.setAttribute('aria-label',m.title+'，'+m.days.map(d=>'第'+d.n+'天，'+d.stops.map(e=>[e.n,e.time,e.title].join(' ')).join('、')).join('。'));
}
let loaded=null;
function artAssets(){
  if(loaded)return loaded;
  const image=src=>new Promise(resolve=>{
    const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src='assets/'+src;
  });
  const names=['vignettes','island','travel','motifs','landmarks','scenes'];
  loaded=Promise.all([...names.map(n=>image(n+'.webp')),document.fonts?.load('700 36px TravelPen').catch(()=>{})])
    .then(([sheet,island,travel,motifs,landmarks,scenes])=>{
      if(!sheet||!island||!travel||!motifs||!landmarks||!scenes)loaded=null;
      return {sheet,island,travel,motifs,landmarks,scenes};
    });
  return loaded;
}
const api={model,projection,draw,artAssets,stamps:A?.stamps||[],themes:A?.themes||[],streetLayer:A?.streetLayer};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TBPoster=api;
})(globalThis);

