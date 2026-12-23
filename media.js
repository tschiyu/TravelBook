'use strict';
// Images remain private. Cloud objects use authenticated downloads, never public URLs.
let mediaSession=null, mediaEpoch=0, mediaObserver=null, mediaURLs=[], mediaWorking=false, mediaPreviewURL='';
const mediaTypes={cover:'首頁封面',shop:'伴手禮',expense:'記帳',event:'行程',place:'收藏景點'};
const mediaMime={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf'};
const mediaScope=()=>(cloud.id||('local:'+(typeof localBook==='string'?localBook:'first')))+'|'+(TBCloud.user()?.id||'')+'|'+(cloud.locked?'locked':'open');
function mediaItems(type,id){const own=C.mediaFor(state,type,id);const legacy=cloudActive()?(state.fileLinks||[]).filter(x=>x.type===type&&x.target===id).map(x=>({...x,id:'legacy-'+x.id,kind:x.name.startsWith('receipt-')?'receipt':'photo',src:'',legacy:true})):[];return [...own,...legacy];}
function mediaById(id){return (state.media||[]).find(x=>x.id===id)|| (id.startsWith('legacy-')?(state.fileLinks||[]).filter(x=>'legacy-'+x.id===id).map(x=>({...x,id,src:'',legacy:true,kind:x.name.startsWith('receipt-')?'receipt':'photo'}))[0]:null);}
function mediaWritable(){return !blocked&&!mediaWorking&&cloudWritable();}
function mediaImage(m,cls=''){return `<img class="${cls}" alt="${attr(m.label||'旅遊圖片')}" ${m.src&&C.MEDIA_DATA.test(m.src)?`src="${attr(m.src)}"`:m.name&&C.MEDIA_NAME.test(m.name)&&!m.name.endsWith('.pdf')&&cloudActive()?`data-private-media="${attr(m.name)}"`:''} decoding="async" referrerpolicy="no-referrer">`;}
// One preview per location. The photo cycle is a viewing choice, never a shared edit.
const displayedPhotos=new Map();
function locationPhotos(type,id){
 return C.locationMedia(state,type,id,cloudActive());
}
function locationPreview(type,x,detail=false){
 const key=type+'|'+x.id,items=locationPhotos(type,x.id);
 if(!items.length)return '';
 const current=items.find(m=>m.id===displayedPhotos.get(key))||items.find(m=>m.id===x.primaryMedia)||items[0];
 const index=items.indexOf(current),next=items[(index+1)%items.length];
 return `<div class="location-image${detail?' location-full':''}">
  <button class="${detail?'detail-cover':'loc-photo-preview'}" data-action="media-view" data-id="${attr(current.id)}" aria-label="查看${attr(current.label||'行程照片')}">${mediaImage(current)}</button>
  ${mediaWritable()&&!current.inherited?btn('×','media-remove',current.id,'photo-dismiss','title="移除這張照片" aria-label="移除第 '+(index+1)+' 張照片"'):''}
   ${current.inherited?'<span class="shared-photo-note">收藏照片</span>':''}
  ${items.length>1?btn((index+1)+' / '+items.length+' ›','media-cycle',key+'|'+next.id,'photo-pager','aria-label="下一張照片，目前第 '+(index+1)+' 張，共 '+items.length+' 張"'):''}
 </div>`;
}
function cyclePhoto(key){
 const [type,id,photo]=String(key).split('|');
 if(!['event','place'].includes(type)||!locationPhotos(type,id).some(m=>m.id===photo))return;
 displayedPhotos.set(type+'|'+id,photo);render();
}

function mediaGallery(type,id,showActions=true){
 const list=mediaItems(type,id).filter(m=>!['event','place'].includes(type)||m.kind!=='photo'||m.name?.toLowerCase().endsWith('.pdf'));
 if(!list.length&&!showActions)return '';
 return `<div class="media-gallery" aria-label="${mediaTypes[type]}圖片及收據">${list.length?`<div class="media-grid">${list.map(m=>`<div class="media-tile"><button class="media-thumb" data-action="media-view" data-id="${attr(m.id)}" aria-label="查看${attr(m.label||'附件')}">${m.name?.endsWith('.pdf')?'<span class="media-pdf">PDF</span>':mediaImage(m)}<span>${esc(m.label|| (m.kind==='receipt'?'收據':'照片'))}</span></button>${mediaWritable()?btn('移除','media-remove',m.id,'media-remove'):''}</div>`).join('')}</div>`:''}${showActions&&mediaWritable()?`<div class="actions media-actions">${btn('＋ 圖片','media-add',type+'|'+id+'|photo')}${['shop','expense'].includes(type)?btn('＋ 收據／發票','media-add',type+'|'+id+'|receipt'):''}</div>`:''}</div>`;}
// One editor model for trip creation, the home picker and re-framing a saved cover.
// Only the preview is cropped. The stored source always retains all four edges.
function coverFrame(value={}){
 const number=(v,min,max,fallback)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
 return {mode:value?.mode==='fill'?'fill':'fit',zoom:number(value?.zoom,1,3,1),x:number(value?.x,0,100,50),y:number(value?.y,0,100,50)};
}
function coverMarkup(m){
 const c=coverFrame(m.frame),fill=c.mode==='fill',z=c.zoom;
 // Scale the frame and align it about the same focal point used by object-position.
 const style=fill?`style="width:${z*100}%;height:${z*100}%;left:${(1-z)*c.x}%;top:${(1-z)*c.y}%;object-position:${c.x}% ${c.y}%"`:'';
 const image=mediaImage(m,'hero-photo').replace('<img ',`<img ${style} `);
 return `<button type="button" class="cover-image cover-${c.mode}" data-action="media-view" data-id="${attr(m.id)}" aria-label="查看完整封面">${image}</button>`;
}
function mediaCover(){
 const m=C.mediaFor(state,'cover','cover')[0];
 if(m)return coverMarkup(m);
 return mediaWritable()?`<button class="hero-hit" aria-label="更換首頁封面" data-action="media-add" data-id="cover|cover|photo"></button>${btn('📷 更換封面','media-add','cover|cover|photo','hero-change')}`:'';
}
function coverActions(){
 const m=C.mediaFor(state,'cover','cover')[0];if(!m)return '';
 return `<div class="cover-actions">${btn('查看大圖','media-view',m.id)}${mediaWritable()?btn('更換封面','media-add','cover|cover|photo','hero-change'):''}</div>`;
}
function coverControls(prefix){
 const slider=(k,label,min,max,step,v)=>`<label class="frame-slider" for="${prefix}-${k}"><span>${label}</span><input type="range" id="${prefix}-${k}" min="${min}" max="${max}" step="${step}" value="${v}"><output id="${prefix}-${k}-out" for="${prefix}-${k}"></output></label>`;
 return `<div id="${prefix==='crop'?'media-crop':prefix}" class="frame-panel" hidden>
  <div class="frame-modes" role="group" aria-label="封面顯示方式">
   <button type="button" id="${prefix}-fit" data-frame="${prefix}" data-mode="fit" aria-pressed="true">完整顯示</button>
   <button type="button" id="${prefix}-fill" data-frame="${prefix}" data-mode="fill" aria-pressed="false">填滿裁切</button>
  </div>
  <p class="mini muted" id="${prefix}-hint" aria-live="polite"></p>
  <div id="${prefix}-sliders" hidden>
   ${slider('zoom','縮放',1,3,.05,1)}${slider('x','左右位置',0,100,1,50)}${slider('y','上下位置',0,100,1,50)}
   <button type="button" class="secondary" data-frame="${prefix}" data-mode="reset">重設裁切</button>
  </div>
 </div>`;
}
function updateFrameUI(prefix,frame,img){
 const fill=frame.mode==='fill';
 for(const mode of ['fit','fill'])$('#'+prefix+'-'+mode).setAttribute('aria-pressed',String(frame.mode===mode));
 $('#'+prefix+'-sliders').hidden=!fill;
 $('#'+prefix+'-hint').textContent=fill?'橫幅比例 2.4 : 1，拖曳圖片或調整滑桿。':'保留整張圖片，標題與天氣會排在圖片外。';
 const r=mediaCropRect(img.naturalWidth,img.naturalHeight,2.4,frame.zoom,frame.x,frame.y);
 for(const k of ['zoom','x','y']){
  const range=$('#'+prefix+'-'+k);
  range.value=String(frame[k]);range.disabled=!fill||k==='x'&&img.naturalWidth-r.w<.01||k==='y'&&img.naturalHeight-r.h<.01;
  $('#'+prefix+'-'+k+'-out').textContent=Math.round(frame[k]*(k==='zoom'?100:1))+'%';
 }
}
function coverCanvas(canvas,img,frame,prefix){
 const c=coverFrame(frame);
 mediaDraw(img,canvas,c.mode==='fill',c.zoom,c.x,c.y,900);
 canvas.dataset.framing=c.mode;
 updateFrameUI(prefix,c,img);
}
function frameTarget(prefix){
 if(prefix==='crop'&&mediaSession?.cover&&mediaSession.img&&!mediaWorking)return {model:mediaSession.crop,img:mediaSession.img,draw:mediaPreview};
 if(prefix==='new-cover-crop'&&editing?.type==='new-trip'&&editing.coverImage&&!expenseSaving)return {model:editing.frame,img:editing.coverImage,draw:newCoverPreview};
}
function adjustFrame(prefix,mode){
 const target=frameTarget(prefix);if(!target)return;
 if(mode==='reset')Object.assign(target.model,coverFrame({mode:'fill'}));
 else if(['fill','fit'].includes(mode))target.model.mode=mode;
 target.draw();
}
document.addEventListener('click',e=>{
 const el=e.target.closest?.('button[data-frame]');if(!el)return;
 e.preventDefault();adjustFrame(el.dataset.frame,el.dataset.mode);
});
document.addEventListener('input',e=>{
 const m=/^(crop|new-cover-crop)-(zoom|x|y)$/.exec(e.target.id);if(!m)return;
 const target=frameTarget(m[1]);if(!target||target.model.mode!=='fill')return;
 target.model[m[2]]=Number(e.target.value);target.draw();
});
// Capture primary pointers only while cropping so portrait previews still scroll.
document.addEventListener('pointerdown',e=>{
 const el=e.target;
 if(!['new-cover-canvas','media-canvas'].includes(el.id)||e.button!==0||e.isPrimary===false)return;
 const prefix=el.id==='media-canvas'?'crop':'new-cover-crop';
 const current=frameTarget(prefix);if(!current||current.model.mode!=='fill')return;
 const {img,model}=current, {x,y,zoom}=model, bounds=el.getBoundingClientRect();
 const w=img.naturalWidth,h=img.naturalHeight, r=mediaCropRect(w,h,2.4,zoom);
 el.setPointerCapture(e.pointerId);
 const pos=(v,d,span,free,pixels)=>free<.01?50:Math.round(Math.max(0,Math.min(100,v-d*span*100/(pixels*free))));
 el.onpointermove=p=>{
  if(p.pointerId!==e.pointerId||frameTarget(prefix)?.model!==model||model.mode!=='fill')return;
  model.x=pos(x,p.clientX-e.clientX,r.w,w-r.w,bounds.width);
  model.y=pos(y,p.clientY-e.clientY,r.h,h-r.h,bounds.height);
  current.draw();
 };
 el.onlostpointercapture=()=>{el.onpointermove=null;el.onlostpointercapture=null;};
});
async function useExistingCover(){
 const s=mediaSession,m=C.mediaFor(state,'cover','cover')[0];
 if(!s?.cover||mediaWorking||!m||m.id!==s.baseCover||!mediaWritable())return;
 const seq=++s.selection,save=$('#media-dialog').querySelector('[data-action="media-save"]');
 save.disabled=true;s.file=s.img=s.reuse=null;$('#media-input').value='';
 $('#media-preview').hidden=$('#media-crop').hidden=true;
 $('#media-error').textContent='正在載入目前封面…';
 try{
  let blob;
  if(m.src&&C.MEDIA_DATA.test(m.src)){
   blob=mediaJpegBlob(m.src);
  }else if(cloudActive()&&C.MEDIA_NAME.test(m.name)){
   blob=await TBCloud.storage('object/authenticated/'+TB_BUCKET+'/'+toolFilePath(cloud.id,m.name),{method:'GET',binary:true});
  }
  if(!blob||blob.size>10485760||!/^image\/(jpeg|png|webp)$/.test(blob.type))throw Error('無法讀取封面，請重新選擇圖片。');
  const img=await mediaDecode(blob);
  if(mediaSession!==s||s.selection!==seq||s.scope!==mediaScope())return;
  s.reuse=m;s.file=blob;s.img=img;s.crop=coverFrame(m.frame);mediaPreview();save.disabled=false;
  $('#media-error').textContent=m.frame?'':'這張封面可能已在舊版裁切。若要顯示原圖，請重新選檔。';
 }catch(e){if(mediaSession===s&&s.selection===seq)$('#media-error').textContent=e.message;}
}

function mediaClearImages(){mediaEpoch++;mediaObserver?.disconnect();mediaObserver=null;for(const u of mediaURLs)URL.revokeObjectURL(u);mediaURLs=[];}
function mediaClose(){if(mediaPreviewURL){URL.revokeObjectURL(mediaPreviewURL);mediaPreviewURL='';}mediaSession=null;const d=document.querySelector('#media-dialog');if(d?.open)d.close();}
function mediaReset(){displayedPhotos.clear();mediaClearImages();mediaClose();}
function mediaHydrate(){if(!document.querySelectorAll)return;mediaClearImages();if(!cloudActive()||cloud.locked||!TBCloud.user()||!navigator.onLine)return;const epoch=mediaEpoch,scope=mediaScope(),trip=cloud.id;let pending=[],running=0;const requests=new Map(),mediaURLsByName=new Map();const pump=()=>{while(running<3&&pending.length){const img=pending.shift();if(epoch!==mediaEpoch)return;running++;(async()=>{try{const name=img.dataset.privateMedia;if(!C.MEDIA_NAME.test(name)||name.endsWith('.pdf'))return;if(mediaURLsByName.has(name)){img.src=mediaURLsByName.get(name);return;}if(!requests.has(name))requests.set(name,TBCloud.storage('object/authenticated/'+TB_BUCKET+'/'+toolFilePath(trip,name),{method:'GET',binary:true}));const blob=await requests.get(name);if(epoch!==mediaEpoch||scope!==mediaScope()||!img.isConnected)return;if(!/^image\/(jpeg|png|webp)$/.test(blob.type)||blob.size>10485760)throw Error('不支援的圖片');let u=mediaURLsByName.get(name);if(!u){u=URL.createObjectURL(blob);mediaURLs.push(u);mediaURLsByName.set(name,u);}requests.delete(name);img.src=u;}catch{if(epoch===mediaEpoch&&img.isConnected){img.alt='圖片無法載入，請點擊查看';img.classList.add('media-unavailable');}}finally{running--;pump();}})();}};const add=img=>{pending.push(img);pump();};const imgs=document.querySelectorAll('#main img[data-private-media]');if(typeof IntersectionObserver==='function'){mediaObserver=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){mediaObserver?.unobserve(e.target);add(e.target)}},{rootMargin:'120px'});imgs.forEach(i=>mediaObserver.observe(i));}else imgs.forEach(add);}
function mediaCropRect(w,h,ratio,zoom=1,x=50,y=50){const z=Math.max(1,Math.min(3,Number(zoom)||1));const cw=Math.min(w,h*ratio)/z,ch=cw/ratio;return {x:(w-cw)*Math.max(0,Math.min(100,x))/100,y:(h-ch)*Math.max(0,Math.min(100,y))/100,w:cw,h:ch};}
function mediaDraw(img,canvas,cover,zoom=1,x=50,y=50,max=1600){const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h||w*h>100000000)throw Error('圖片尺寸太大或無法讀取');const r=cover?mediaCropRect(w,h,2.4,zoom,x,y):{x:0,y:0,w,h};const scale=cover?Math.min(1200,max)/r.w:Math.min(1,max/Math.max(w,h));canvas.width=Math.max(1,Math.round(r.w*scale));canvas.height=Math.max(1,Math.round(r.h*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,r.x,r.y,r.w,r.h,0,0,canvas.width,canvas.height);return canvas;}
function mediaDecode(file){return new Promise((resolve,reject)=>{const u=URL.createObjectURL(file),img=new Image();img.onload=()=>{URL.revokeObjectURL(u);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(u);reject(Error('無法讀取圖片，請改用 JPEG、PNG 或 WebP（HEIC 請先轉換）'))};img.src=u;});}
function mediaJpegBlob(src){
 if(!C.MEDIA_DATA.test(src)||src.length>350000)throw Error('無法讀取本機圖片');
 const bytes=Uint8Array.from(atob(src.split(',')[1]),v=>v.charCodeAt(0));
 return new Blob([bytes],{type:'image/jpeg'});
}
// Cropping is only for a flattened export. The editable trip keeps all four edges.
function mediaJpegData(img,frame){
 const c=document.createElement('canvas'),f=coverFrame(frame);
 for(const max of [1600,1200,900,640]){
  mediaDraw(img,c,f.mode==='fill',f.zoom,f.x,f.y,max);
  for(const q of [.82,.65,.48,.32]){
   const v=c.toDataURL('image/jpeg',q);
   if(v.length<=350000&&C.MEDIA_DATA.test(v))return v;
  }
 }
 throw Error('圖片仍然過大，請先縮小圖片');
}
async function mediaLocalData(img){return mediaJpegData(img);}
async function mediaForBooklet(entry,blob){
 const frame=entry.type==='cover'?coverFrame(entry.frame):coverFrame();
 if(!blob&&frame.mode==='fit')return entry.src;
 const img=await mediaDecode(blob||mediaJpegBlob(entry.src));
 return mediaJpegData(img,frame);
}
function mediaBlob(c){return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('無法產生封面')),'image/jpeg',.9));}
function mediaOpen(type,target,kind){if(!mediaWritable()||!C.mediaTarget(state,type,target))return;mediaClose();const cover=type==='cover';mediaSession={scope:mediaScope(),type,target,kind,cover,baseCover:C.mediaFor(state,'cover','cover')[0]?.id||'',img:null,file:null,selection:0,reuse:null,crop:coverFrame()};const d=$('#media-dialog');d.innerHTML=`<div class="media-dialog-body"><div class="dialog-head"><h2 id="media-title">${cover?'更換首頁封面':kind==='receipt'?'新增收據／發票':'新增圖片'}</h2><button type="button" data-action="media-close" class="iconbtn" aria-label="關閉">×</button></div>${cover&&mediaSession.baseCover?btn('調整目前封面','media-reframe','','secondary adjust-current'):''}<label class="field">選擇${cover?'封面圖片':'照片或檔案'}<input id="media-input" type="file" accept="image/jpeg,image/png,image/webp${!cover&&cloudActive()&&kind==='receipt'?',application/pdf':''}"></label><p class="mini muted">${cloudActive()?'檔案上限 10 MB，僅旅程成員可存取。':'本機照片會縮小並存入 JSON，全部圖片最多約 1 MB。'} 支援 JPEG、PNG、WebP${!cover&&cloudActive()&&kind==='receipt'?'、PDF':''}。</p><div id="media-preview" class="${cover?'is-cover':''}" hidden><canvas id="media-canvas" aria-label="圖片預覽"></canvas></div>${cover?coverControls('crop'):`<label class="field">圖片名稱（選填）<input id="media-label" maxlength="200" placeholder="例如 柑橘巧克力／餐廳發票"></label>`}<p id="media-error" class="mini" role="alert"></p><div class="dialog-foot">${cover&&mediaSession.baseCover?btn('恢復預設封面','media-remove',mediaSession.baseCover,'danger'):''}${btn('取消','media-close')}${btn('儲存','media-save','','primary','disabled')}</div></div>`;d.showModal();}
function mediaPreview(){const s=mediaSession;if(!s?.img)return;const canvas=$('#media-canvas');if(s.cover)coverCanvas(canvas,s.img,s.crop,'crop');else mediaDraw(s.img,canvas,false,1,50,50,700);$('#media-preview').hidden=false;if(s.cover)$('#media-crop').hidden=false;}
async function mediaSelect(input){const s=mediaSession;if(!s||mediaWorking)return;const file=input.files?.[0];const selection=s.selection=(s.selection||0)+1;s.file=null;s.img=null;s.reuse=null;s.crop=coverFrame();const d=$('#media-dialog');d.querySelector('[data-action="media-save"]').disabled=true;$('#media-preview').hidden=true;if(s.cover)$('#media-crop').hidden=true;$('#media-error').textContent='';if(!file)return;try{if(!mediaMime[file.type]||file.size===0||file.size>10485760||file.type==='application/pdf'&&(s.cover||!cloudActive()||s.kind!=='receipt'))throw Error('檔案格式或大小不符');const img=file.type==='application/pdf'?null:await mediaDecode(file);if(mediaSession!==s||s.selection!==selection)return;s.file=file;s.img=img;if(img)mediaPreview();else $('#media-error').textContent='已選擇 PDF：'+file.name;d.querySelector('[data-action="media-save"]').disabled=false;}catch(e){if(mediaSession===s&&s.selection===selection)$('#media-error').textContent=e.message;}}
async function mediaSave(){const s=mediaSession;if(!s?.file||!mediaWritable()||s.scope!==mediaScope())return;const trip=cloud.id;mediaWorking=true;const d=$('#media-dialog');const save=d.querySelector('[data-action="media-save"]');save.disabled=true;d.querySelector('.media-dialog-body').inert=true;let uploaded='';try{if(!C.mediaTarget(state,s.type,s.target))throw Error('資料已被刪除');if(s.cover&&(C.mediaFor(state,'cover','cover')[0]?.id||'')!==s.baseCover)throw Error('封面已被其他人更換，請關閉後重新選擇');const entry={id:C.uid(),type:s.type,target:s.target,kind:s.kind,label:s.cover?'首頁封面':($('#media-label').value.trim()||s.file.name).slice(0,200),name:'',src:''};if(s.cover)entry.frame=coverFrame(s.crop);
 if(s.reuse){entry.name=s.reuse.name;entry.src=s.reuse.src;}
 else if(trip){const blob=s.cover?await mediaBlob(mediaDraw(s.img,document.createElement('canvas'),false,1,50,50,2048)):s.file;entry.name=s.kind+'-'+crypto.randomUUID()+'-image.'+mediaMime[blob.type];if(s.scope!==mediaScope()||!cloudWritable())throw Error('旅程或權限已變更');await TBCloud.storage('object/'+TB_BUCKET+'/'+toolFilePath(trip,entry.name),{body:blob,contentType:blob.type});uploaded=entry.name;}else entry.src=await mediaLocalData(s.img);if(s.scope!==mediaScope()||!cloudWritable()||!C.mediaTarget(state,s.type,s.target))throw Error('旅程、權限或目標已變更');if(s.cover&&(C.mediaFor(state,'cover','cover')[0]?.id||'')!==s.baseCover)throw Error('封面已被其他人更換');const ok=await mutate(n=>{n.media??=[];if(s.cover)C.removeMedia(n,'cover','cover');n.media.push(entry);});if(!ok)throw Error('圖片關聯未儲存，請檢查同步狀態');mediaClose();notify('已儲存'+(s.cover?'封面':'圖片'));}catch(e){if(mediaSession===s)$('#media-error').textContent=e.message+(uploaded?'；檔案已上傳，可在旅遊工具查看，未自動刪除。':'');else notify(e.message);}finally{mediaWorking=false;if(mediaSession===s){save.disabled=false;d.querySelector('.media-dialog-body').inert=false;}render();}}
async function mediaView(id){const m=mediaById(id);if(!m||cloud.locked||blocked)return;mediaClose();const scope=mediaScope(),d=$('#media-dialog');mediaSession={view:true,scope};const marker=mediaSession;d.innerHTML=`<div class="media-dialog-body"><div class="dialog-head"><h2 id="media-title">${esc(m.label||'圖片／收據')}</h2>${btn('關閉','media-close')}</div><div id="media-full">載入中…</div></div>`;d.showModal();try{let src=m.src;if(!src){if(!cloudActive()||!TBCloud.user()||!navigator.onLine||!C.MEDIA_NAME.test(m.name))throw Error('私人附件需要雲端旅程及網路');const blob=await TBCloud.storage('object/authenticated/'+TB_BUCKET+'/'+toolFilePath(cloud.id,m.name),{method:'GET',binary:true});if(marker!==mediaSession||scope!==mediaScope())return;if(blob.type==='application/pdf'){download(m.label?.endsWith('.pdf')?m.label:'TravelBook-receipt.pdf',blob,blob.type);$('#media-full').textContent='PDF 已下載，請以裝置的 PDF 閱讀器開啟。';return;}if(!/^image\/(jpeg|png|webp)$/.test(blob.type)||blob.size>10485760)throw Error('不支援的圖片');mediaPreviewURL=URL.createObjectURL(blob);src=mediaPreviewURL;}else if(!C.MEDIA_DATA.test(src))throw Error('圖片格式不符');if(marker===mediaSession&&scope===mediaScope())$('#media-full').innerHTML=`<img class="media-full-image" src="${attr(src)}" alt="${attr(m.label||'圖片')}">`;}catch(e){if(marker===mediaSession)$('#media-full').textContent='無法查看：'+e.message;}}
async function mediaAction(a,id){if(a==='media-close'){if(!mediaWorking)mediaClose();return;}if(mediaWorking||cloud.locked||blocked)return;if(a==='media-view')return mediaView(id);if(a==='media-cycle')return cyclePhoto(id);if(!mediaWritable())return;if(a==='media-add'){const [type,target,kind]=String(id).split('|');if(!Object.hasOwn(mediaTypes,type)||!['photo','receipt'].includes(kind)||type==='cover'&&kind!=='photo')return;return mediaOpen(type,target,kind);}if(a==='media-reframe')return useExistingCover();if(a==='media-save')return mediaSave();if(a==='media-remove'){const m=mediaById(id);if(!m||!confirm(m.type==='cover'?'恢復預設封面？雲端原檔將保留。':(m.src?'移除這張照片？本機圖片會一併刪除。':'移除這張照片的關聯？雲端原檔將保留。')))return;const ok=await mutate(n=>{if(m.legacy)n.fileLinks=(n.fileLinks||[]).filter(x=>'legacy-'+x.id!==id);else n.media=(n.media||[]).filter(x=>x.id!==id);if(m.type==='cover')n.trip.cover='';
 if(m.type==='event'||m.type==='place'){
  const loc=(m.type==='event'?n.events:n.places||[]).find(x=>x.id===m.target);
  if(loc?.primaryMedia===id)loc.primaryMedia=(n.media||[]).find(x=>x.type===m.type&&x.target===m.target&&x.kind==='photo'&&!x.name?.toLowerCase().endsWith('.pdf'))?.id||'';
  displayedPhotos.delete(m.type+'|'+m.target);
 }});if(ok)mediaClose();}}
document.addEventListener('change',e=>{if(e.target.id==='media-input')mediaSelect(e.target);});

// Native Escape closes the picker only when no upload is in progress.
document.addEventListener('cancel',e=>{if(e.target.id==='media-dialog'){e.preventDefault();if(!mediaWorking)mediaClose();}},true);
if(typeof module!=='undefined')module.exports={mediaCropRect,coverFrame,mediaDraw};

function newCoverFields(){return `<section class="new-cover-box"><div class="row wrap"><b>旅程封面（選填）</b><button type="button" class="secondary" data-action="new-cover-clear">恢復預設</button></div><div class="new-cover-preview"><canvas id="new-cover-canvas" hidden aria-label="旅程封面預覽"></canvas><span id="new-cover-placeholder">預設旅行封面</span></div><label class="field">從相簿選擇封面<input type="file" id="new-cover-input" accept="image/jpeg,image/png,image/webp"></label>${coverControls('new-cover-crop')}<small id="new-cover-status" role="status">JPEG、PNG、WebP · 最多 10 MB，建立時壓縮儲存。</small></section>`;}
function newCoverCrop(){return coverFrame(editing?.frame)}
function newCoverPreview(){if(editing?.type!=='new-trip'||!editing.coverImage)return;coverCanvas($('#new-cover-canvas'),editing.coverImage,newCoverCrop(),'new-cover-crop');$('#new-cover-canvas').hidden=false;$('#new-cover-placeholder').hidden=true;$('#new-cover-crop').hidden=false;}
function newCoverClear(){if(editing?.type!=='new-trip')return;editing.coverSequence=(editing.coverSequence||0)+1;editing.coverImage=null;editing.coverPending=false;editing.coverError=false;$('#new-cover-input').value='';$('#new-cover-canvas').hidden=true;$('#new-cover-placeholder').hidden=false;$('#new-cover-crop').hidden=true;$('#new-cover-status').textContent='使用預設封面';}
async function newCoverSelect(input){const mark=editing;if(mark?.type!=='new-trip')return;const f=input.files?.[0];if(!f)return;const seq=mark.coverSequence=(mark.coverSequence||0)+1;mark.coverImage=null;mark.coverPending=true;mark.coverError=false;$('#new-cover-canvas').hidden=true;$('#new-cover-placeholder').hidden=false;$('#new-cover-crop').hidden=true;$('#new-cover-status').textContent='讀取圖片中…';try{if(!['image/jpeg','image/png','image/webp'].includes(f.type)||!f.size||f.size>10485760)throw Error('請選擇 10 MB 以內的 JPEG、PNG 或 WebP');const img=await mediaDecode(f);if(editing!==mark||seq!==mark.coverSequence)return;mark.frame=coverFrame();mark.coverImage=img;newCoverPreview();$('#new-cover-status').textContent='已選擇：'+f.name;}catch(e){if(editing===mark&&seq===mark.coverSequence){mark.coverImage=null;mark.coverError=true;$('#new-cover-canvas').hidden=true;$('#new-cover-placeholder').hidden=false;$('#new-cover-crop').hidden=true;$('#new-cover-status').textContent=e.message;}}finally{if(editing===mark&&seq===mark.coverSequence)mark.coverPending=false;}}
