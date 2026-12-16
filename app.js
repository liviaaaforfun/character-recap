const DEMO=[]; // V0.47: public site starts blank; demo images removed
const $=id=>document.getElementById(id), cv=$('art');let ctx=cv.getContext('2d');const previewCtx=ctx;let renderPass=null;const PLATFORM_DEFAULT='卿卿我我';let platform=PLATFORM_DEFAULT,editCues=true,platformBox=null;const YEAR=2026;
/* v1.5：兩種總結。content（格子、填表人、問答、自訂獎項）各自存草稿；外觀設定也跟著各自的草稿。 */
const EDITIONS={character:{label:'角色總結',suffix:'年度角色總結',file:'character-recap',latin:'ANNUAL CHARACTER RECAP ',qLabel:'年度幸福問答',qHint:'寫下今年的幸福回憶…',maskQ:'年度幸福問答',maskA:'最後的幸福回憶 · 尚未揭曉',nameLabel:'角色名稱',
  cats:['年度第一名','最喜歡的設定','車速最狠','療癒力 Max','錢包大失血','自訂年度獎項'],qs:['今年和他最開心的事','印象最深刻的劇情／一句話','今年最心動的瞬間','今年最想珍藏的回憶','想對他說的一句話','明年想和他一起完成的事']},
 commission:{label:'委託總結',suffix:'年度委託總結',file:'commission-recap',latin:'ANNUAL COMMISSION RECAP ',qLabel:'年度委託問答',qHint:'寫下今年的委託心得…',maskQ:'年度委託問答',maskA:'最後的幸福回憶 · 尚未揭曉',nameLabel:'名稱（角色／繪師）',
  cats:['年度第一名','委託最多次','荷包大失血','通靈王之作','選一張當頭貼','自訂年度獎項'],qs:['今年的委託心得','今年的委託總金額','想對繪師說的話','今年最喜歡的一張委託','明年想委託的主題','最想再合作的繪師']}};
let edition=(()=>{try{return localStorage.getItem('recap-edition')==='commission'?'commission':'character'}catch(e){return 'character'}})();
let cats=EDITIONS[edition].cats.slice(), qs=EDITIONS[edition].qs.slice();
const ED=()=>EDITIONS[edition];
/* v1.8：iPhone 從備忘錄、Threads、LINE 等複製含圖片／貼圖／特殊附件的文字時，會夾帶看不見的「物件取代字元」U+FFFC，
   畫在畫布上會變成 [OBJ] 方框。輸入、草稿還原時一律移除這類看不見的控制字元（保留換行、emoji 連接符與變體選擇符）。 */
const INVISIBLE_RE=/[\uFFFC\uFFFD\uFFF9-\uFFFB\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B\u200E\u200F\u2028\u2029\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;
function cleanText(t,keepNewlines){let v=String(t==null?'':t).replace(/\r\n?/g,'\n').replace(INVISIBLE_RE,'');if(!keepNewlines)v=v.replace(/\n/g,' ');return v;}
function cleanInput(el,keepNewlines){const v=cleanText(el.value,keepNewlines);if(v!==el.value){const pos=el.selectionStart,drop=el.value.length-v.length;el.value=v;try{const p=Math.max(0,(pos||v.length)-drop);el.setSelectionRange(p,p);}catch(_){}}return v;}
const palettes={awards:[["午夜香檳", "#20232e", "#c7ad88", "#c7ad88", "#c7ad88", "#343945", "#363943"], ["勃根地玫瑰金", "#4c2535", "#c99aa2", "#c99aa2", "#c99aa2", "#613647", "#5e3b49"], ["墨綠古金", "#223c34", "#b8aa77", "#b8aa77", "#b8aa77", "#344e43", "#385048"], ["霧紫銀金", "#454253", "#c2bbd1", "#c2bbd1", "#c2bbd1", "#565367", "#585564"], ["深海藍銀", "#1f3650", "#93b3c9", "#93b3c9", "#93b3c9", "#294963", "#354a62"], ["焦糖琥珀", "#4b3428", "#c89b6d", "#c89b6d", "#c89b6d", "#61483a", "#5d483e"], ["鉑金灰", "#606671", "#b4b7bf", "#b4b7bf", "#b4b7bf", "#737985", "#70757f"], ["黑曜玫瑰", "#242327", "#c5939e", "#c5939e", "#c5939e", "#393037", "#3a393d"]],album:[["霧藍日記", "#b0bcc0", "#f9f8f5", "#2f3c43", "#dadfdd", "#8b99a0", "#f3f3f0"], ["鼠尾草綠", "#afb6a9", "#f6f6f1", "#384339", "#d8dbd0", "#869084", "#f1f1e9"], ["莓果牛奶", "#c7aeb8", "#fdf7f8", "#593d4c", "#e1d5db", "#aa8f9b", "#f5ebef"], ["薰衣草", "#b6b0c3", "#fbf9fd", "#49405a", "#dcd7e4", "#928aa3", "#f1eef5"], ["檸檬奶油", "#dcd1ae", "#f4f1e8", "#635a3a", "#ede7ce", "#beb590", "#f8f4e4"], ["復古磚紅", "#a5867e", "#ece5e2", "#402e2a", "#d8c4bd", "#8a6c66", "#f4e9e3"], ["灰階手帳", "#aaacae", "#f5f5f5", "#36383c", "#dadbdc", "#83868a", "#ededee"], ["海鹽薄荷", "#b4c8c4", "#e7efec", "#3e5551", "#d4e0dc", "#8ba7a1", "#edf4f1"]]};let awardIndex=0, theme='awards', colors=palettes.awards[0].slice(1), slots=[], author='',answer='',question=qs[0],custom='',active=0;const themeColors={awards:colors.slice(),album:palettes.album[0].slice(1)};let albumIndex=0;

const imageCache=new Map();function getImg(src){if(!src)return null;if(!imageCache.has(src)){let im=new Image;im.onload=draw;im.src=src;imageCache.set(src,im)}let im=imageCache.get(src);return im.complete&&im.naturalWidth?im:null}function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}function line(x,y,w,c){rect(x,y,w,1.5,c)}function text(s,x,y,size,c,align='left',serif=false,max=1000){ctx.fillStyle=c;ctx.font=`${size}px ${serif?'"Noto Serif TC", "Songti TC", serif':'"PingFang TC", "Microsoft JhengHei", sans-serif'}`;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(s,x,y,max)}function wrap(s,x,y,w,size,c,maxLines=4){ctx.font=`${size}px sans-serif`;let lines=[],l='';for(let ch of s){if(ch==='\n'||ctx.measureText(l+ch).width>w){lines.push(l);l=ch==='\n'?'':ch}else l+=ch}if(l)lines.push(l);lines.slice(0,maxLines).forEach((v,i)=>text(v+(i===maxLines-1&&lines.length>maxLines?'…':''),x,y+i*(size+10),size,c,'left',false,w))}function contrast(hex){let a=hex.slice(1).match(/../g).map(x=>parseInt(x,16));return .299*a[0]+.587*a[1]+.114*a[2]>150?'#292b31':'#faf7f0'}function cover(im,x,y,w,h,s){let z=Math.max(w/im.width,h/im.height)*s.zoom, iw=im.width*z,ih=im.height*z;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(im,x+(w-iw)*(s.px+1)/2,y+(h-ih)*(s.py+1)/2,iw,ih);ctx.restore()}

const MATERIAL_ASSET="assets/awards-laurel.png";
const img=new Image();img.onload=()=>draw();img.src=MATERIAL_ASSET;
const MATERIAL_DEFAULTS=Object.freeze({general:Object.freeze({shine:31,light:100,matte:33,contrast:23,highlightDim:0}),platinum:Object.freeze({shine:30,light:89,matte:0,contrast:18,highlightDim:1})});
function materialParams(){return MATERIAL_DEFAULTS[awardIndex===6?"platinum":"general"];}
function hexToRgb(h){h=h.replace('#','');return{r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16)}}
function rgbToHex(r,g,b){return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('')}
function mix(a,b,t){let A=hexToRgb(a),B=hexToRgb(b);return rgbToHex(A.r*(1-t)+B.r*t,A.g*(1-t)+B.g*t,A.b*(1-t)+B.b*t)}
function rgba(h,a){let c=hexToRgb(h);return `rgba(${c.r},${c.g},${c.b},${a})`}
function luminance(r,g,b){return (0.299*r+0.587*g+0.114*b)/255}
function metalStops(base,shine=0.74,matte=0.42){
  const dark=mix(base,'#3c2610',0.52*(0.9+matte*.4));
  const edge=mix(base,'#775229',0.35);
  const mid=mix(base,'#fff5cc',0.24+shine*0.08);
  const dim=awardIndex===6 ? materialParams().highlightDim/100 : 0;
  const hi=mix(mix(base,'#ffffff',0.62+shine*0.25),'#000000',dim);
  const hi2=mix(mix(base,'#fff7d9',0.78),'#000000',dim);
  const low=mix(base,'#8a5c23',0.24+matte*0.18);
  return [
    [0.00,dark],
    [0.10,edge],
    [0.24,hi],
    [0.38,mid],
    [0.50,hi2],
    [0.62,low],
    [0.79,hi],
    [1.00,dark]
  ];
}
function sampleGradient(stops,t){
  for(let i=0;i<stops.length-1;i++){
    let [p1,c1]=stops[i],[p2,c2]=stops[i+1];
    if(t>=p1&&t<=p2){let lt=(t-p1)/(p2-p1||1); return mix(c1,c2,lt);}
  }
  return stops[stops.length-1][1];
}
function recolorAsset(base,scale=1,shine=74,contrast=55){
  const sw=Math.max(1,Math.round(img.naturalWidth*scale)), sh=Math.max(1,Math.round(img.naturalHeight*scale));
  const off=document.createElement('canvas'); off.width=sw; off.height=sh; const o=off.getContext('2d');
  o.drawImage(img,0,0,sw,sh);
  let id=o.getImageData(0,0,sw,sh), d=id.data; const stops=metalStops(base,shine/100,0.42);
  const ctr=(contrast-50)/50;
  for(let i=0;i<d.length;i+=4){
    const a=d[i+3]; if(a===0) continue;
    let lum=luminance(d[i],d[i+1],d[i+2]);
    lum=Math.max(0,Math.min(1,(lum-.5)*(1+ctr*.6)+.5));
    const c=hexToRgb(sampleGradient(stops,lum));
    d[i]=c.r; d[i+1]=c.g; d[i+2]=c.b;
  }
  o.putImageData(id,0,0);
  return off;
}
// Dedicated B-style raster alpha silhouette, flat dark theme ink.
function plaqueLeafInk(bg){
  let ink=mix(bg,'#000000',.22), c=hexToRgb(ink);
  let lum=luminance(c.r,c.g,c.b);
  if(lum>.34)ink=mix(ink,'#000000',1-.34/lum);
  return ink;
}
const PLAQUE_LEAF_B=new Image();
const plaqueBColorCache=new Map();
PLAQUE_LEAF_B.onload=()=>{if(img.complete&&img.naturalWidth)draw();};
PLAQUE_LEAF_B.src='assets/awards-plaque-laurel-b.png';
function plaqueBSilhouette(ink){
  if(!PLAQUE_LEAF_B.complete||!PLAQUE_LEAF_B.naturalWidth)return null;
  if(plaqueBColorCache.has(ink))return plaqueBColorCache.get(ink);
  const c=document.createElement('canvas');c.width=PLAQUE_LEAF_B.naturalWidth;c.height=PLAQUE_LEAF_B.naturalHeight;
  const o=c.getContext('2d');o.drawImage(PLAQUE_LEAF_B,0,0);o.globalCompositeOperation='source-in';o.fillStyle=ink;o.fillRect(0,0,c.width,c.height);
  if(plaqueBColorCache.size>=32)plaqueBColorCache.clear();plaqueBColorCache.set(ink,c);return c;
}
function drawPlaqueLeaves(x,y,w,h,bg){
  const leaf=plaqueBSilhouette(plaqueLeafInk(bg));if(!leaf)return;
  const hh=28,ww=hh*leaf.width/leaf.height;
  for(const side of [-1,1]){
    ctx.save();ctx.translate(x+(side===-1?34:w-34),y+h/2);ctx.scale(side===-1?1:-1,1);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(leaf,-ww/2,-hh/2,ww,hh);ctx.restore();
  }
}
function titleFill(base,x,y,w,h,shine=74,matte=42){
  const stops=metalStops(base,shine/100,matte/100); let g=ctx.createLinearGradient(x,y,x+w,y+h); for(const [p,c] of stops) g.addColorStop(p,c); return g;
}
function drawTitleText(str,x,y,size,maxW,base,align='center'){
  ctx.save();
  let s=size; ctx.font=`${s}px "Noto Serif TC", "Songti TC", serif`;
  while(ctx.measureText(str).width>maxW&&s>18){s--;ctx.font=`${s}px "Noto Serif TC", "Songti TC", serif`;}
  ctx.textAlign=align; ctx.textBaseline='alphabetic';
  const width=Math.min(maxW,ctx.measureText(str).width+16);
  const startX=align==='center'?x-width/2:x;
  ctx.fillStyle=titleFill(base,startX,y-s,width,s*1.35,materialParams().shine,materialParams().matte);
  ctx.fillText(str,x,y,maxW);
  ctx.strokeStyle=rgba(mix(mix(base,'#fff7dd',.82),'#000000',awardIndex===6?materialParams().highlightDim/100:0),.34); ctx.lineWidth=1.1; ctx.strokeText(str,x,y,maxW);
  ctx.restore();
}
function fadeLine(x,y,w,c){let g=ctx.createLinearGradient(x,y,x+w,y);g.addColorStop(0,rgba(c,0));g.addColorStop(.24,rgba(c,.8));g.addColorStop(.76,rgba(c,.8));g.addColorStop(1,rgba(c,0));ctx.fillStyle=g;ctx.fillRect(x,y,w,1.6)}
function star(x,y,r,c){let g=titleFill(c,x-r,y-r,2*r,2*r,materialParams().shine,20);ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.14,y-r*.14,x+r*.75,y);ctx.quadraticCurveTo(x+r*.14,y+r*.14,x,y+r);ctx.quadraticCurveTo(x-r*.14,y+r*.14,x-r*.75,y);ctx.quadraticCurveTo(x-r*.14,y-r*.14,x,y-r);ctx.closePath();ctx.fill()}
// v1.2: WebKit (every iOS browser, desktop Safari) ignores ctx.filter, so the spotlight beams and halo came out hard-edged
// on phones. Where the filter really works it is used exactly as before; elsewhere the light is painted at quarter
// resolution, blurred in software (3-pass box ≈ Gaussian, premultiplied) and drawn back with the same 'screen' blend.
const CANVAS_FILTER_OK=(()=>{try{if(/[?&]softblur\b/.test(location.search))return false;const c=document.createElement('canvas');c.width=c.height=12;const o=c.getContext('2d');if(!('filter' in o))return false;o.filter='blur(2px)';if(o.filter!=='blur(2px)')return false;o.fillStyle='#fff';o.fillRect(6,6,1,1);return o.getImageData(2,6,1,1).data[3]>0;}catch(e){return false}})();
const SOFT_CACHE=new Map();
function boxBlurRGBA(d,w,h,r){if(r<1)return;const n=w*h,t=new Float32Array(n*4),a=new Float32Array(n*4);for(let i=0;i<n;i++){const al=d[i*4+3]/255;a[i*4]=d[i*4]*al;a[i*4+1]=d[i*4+1]*al;a[i*4+2]=d[i*4+2]*al;a[i*4+3]=d[i*4+3];}
 const pass=(src,dst,len,count,stride,step)=>{const inv=1/(2*r+1);for(let l=0;l<count;l++){const base=l*stride;for(let ch=0;ch<4;ch++){let sum=0;for(let k=-r;k<=r;k++){const j=Math.min(len-1,Math.max(0,k));sum+=src[(base+j*step)*4+ch];}for(let i=0;i<len;i++){dst[(base+i*step)*4+ch]=sum*inv;const add=Math.min(len-1,i+r+1),rem=Math.max(0,i-r);sum+=src[(base+add*step)*4+ch]-src[(base+rem*step)*4+ch];}}}};
 for(let it=0;it<3;it++){pass(a,t,w,h,w,1);pass(t,a,h,w,1,w);}
 for(let i=0;i<n;i++){const al=a[i*4+3];d[i*4+3]=al;if(al>0){const k=255/al;d[i*4]=Math.min(255,a[i*4]*k);d[i*4+1]=Math.min(255,a[i*4+1]*k);d[i*4+2]=Math.min(255,a[i*4+2]*k);}else d[i*4]=d[i*4+1]=d[i*4+2]=0;}}
function softScreen(key,sigma,b,paint){ctx.save();ctx.globalCompositeOperation='screen';
 if(CANVAS_FILTER_OK){ctx.filter=`blur(${sigma}px)`;paint(ctx);ctx.restore();return;}
 let im=SOFT_CACHE.get(key);if(!im){const k=.25,w=Math.ceil((b.x1-b.x0)*k),h=Math.ceil((b.y1-b.y0)*k),c=newSurface(w,h),o=c.getContext('2d');o.scale(k,k);o.translate(-b.x0,-b.y0);paint(o);
  const id=o.getImageData(0,0,w,h),sq=sigma*k;boxBlurRGBA(id.data,w,h,Math.max(1,Math.round(Math.sqrt(sq*sq+.25)-.5)));o.putImageData(id,0,0);im={c,w:w/k,h:h/k};if(SOFT_CACHE.size>24)SOFT_CACHE.clear();SOFT_CACHE.set(key,im);}
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(im.c,b.x0,b.y0,im.w,im.h);ctx.restore();}
function drawBeam(xTop,yTop,xBottom,yBottom,topWidth,bottomWidth,c,a){const sigma=bottomWidth*.08,m=sigma*3;
 softScreen('beam|'+[xTop,yTop,xBottom,yBottom,topWidth,bottomWidth,c,a.toFixed(4)].join(','),sigma,{x0:Math.min(xTop-topWidth/2,xBottom-bottomWidth/2)-m,x1:Math.max(xTop+topWidth/2,xBottom+bottomWidth/2)+m,y0:yTop-m,y1:yBottom+m},o=>{
 let g=o.createLinearGradient(xTop,yTop,xBottom,yBottom);g.addColorStop(0,rgba(mix(c,'#ffffff',.35),a*.95));g.addColorStop(.25,rgba(c,a*.7));g.addColorStop(.7,rgba(c,a*.18));g.addColorStop(1,rgba(c,0));o.fillStyle=g;o.beginPath();o.moveTo(xTop-topWidth/2,yTop);o.lineTo(xTop+topWidth/2,yTop);o.lineTo(xBottom+bottomWidth/2,yBottom);o.lineTo(xBottom-bottomWidth/2,yBottom);o.closePath();o.fill();});}
function drawHalo(base,light){softScreen('halo|'+base+','+light.toFixed(4),70,{x0:-250,x1:670,y0:-280,y1:640},o=>{
 let halo=o.createRadialGradient(150,26,0,150,35,310); halo.addColorStop(0,rgba(mix(base,'#fffbe8',.72),.5*light+.08)); halo.addColorStop(.42,rgba(base,.11*light)); halo.addColorStop(1,rgba(base,0));
 o.fillStyle=halo; o.fillRect(-40,-70,500,500);});}
function drawPlaque(x,y,w,h,base){
  const matte=materialParams().matte/100;
  const g=ctx.createLinearGradient(x,y,x+w,y+h); for(const [p,c] of metalStops(base,materialParams().shine/100,matte)) g.addColorStop(p,c);
  ctx.beginPath();
  ctx.moveTo(x+18,y); ctx.lineTo(x+w-10,y); ctx.quadraticCurveTo(x+w,y,x+w-2,y+8); ctx.lineTo(x+w-16,y+h-6); ctx.quadraticCurveTo(x+w-19,y+h,x+w-26,y+h); ctx.lineTo(x,y+h); ctx.lineTo(x+13,y+6); ctx.quadraticCurveTo(x+15,y,x+18,y); ctx.closePath();
  ctx.fillStyle=g; ctx.fill();
  ctx.strokeStyle=rgba(mix(mix(base,'#fff7dc',.42),'#000000',awardIndex===6?materialParams().highlightDim/100:0),.36); ctx.lineWidth=1; ctx.stroke();
}
function drawFrameSample(x,y,w,h,base){
  let g=titleFill(base,x,y,w,h,materialParams().shine,20); ctx.strokeStyle=g; ctx.lineWidth=3; ctx.strokeRect(x,y,w,h);
  ctx.fillStyle='rgba(255,255,255,.02)'; ctx.fillRect(x+3,y+3,w-6,h-6);
}
function fitText(s,x,y,size,c,max,align='center',serif=true){let font=serif?'"Noto Serif TC", "Songti TC", serif':'sans-serif';ctx.font=`${size}px ${font}`;while(ctx.measureText(s).width>max&&size>14){size--;ctx.font=`${size}px ${font}`}text(s,x,y,size,c,align,serif,max)}
const AWARD_SERIF='"Noto Serif TC", "Noto Serif CJK TC", "Songti TC", "PMingLiU", serif';
const AWARD_ANSWER=AWARD_SERIF;
// V0.29: album signature and answer use Cactus Classical Serif (仙人掌明體, OFL 1.1, no Reserved Font Name),
// self-hosted as unicode-range WOFF2 slices in fonts/cactus/ so only the glyphs actually typed are downloaded.
const ALBUM_HAND_FAMILY='Cactus Classical Serif';
const ALBUM_HAND='"'+ALBUM_HAND_FAMILY+'", '+AWARD_SERIF;
let albumHandReady=false,albumHandCss=null;
function albumHandStatus(msg){const fs=$('albumFontStatus');if(fs)fs.textContent=msg;}
function loadAlbumHandCss(){if(!albumHandCss)albumHandCss=new Promise((ok,fail)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='fonts/cactus/cactus.css';l.onload=()=>ok(true);l.onerror=()=>fail(new Error('font css'));document.head.append(l);});return albumHandCss;}
// Resolves true once every character of the current album signature/answer is loaded in the album face.
async function ensureAlbumHand(){
  const sample=(author+answer).replace(/\s/g,'')||'仙人掌明體';const spec='400 32px "'+ALBUM_HAND_FAMILY+'"';
  try{await loadAlbumHandCss();await document.fonts.load(spec,sample);}catch(e){albumHandReady=false;albumHandStatus('仙人掌明體載入失敗，目前以宋體替代。');return false;}
  albumHandReady=document.fonts.check(spec,sample);
  albumHandStatus(albumHandReady?'相簿回答字型：仙人掌明體已載入。':'仙人掌明體載入失敗，目前以宋體替代。');
  if(theme==='album')draw();return albumHandReady;
}
let albumHandTimer=0;function queueAlbumHand(){if(theme!=='album')return;clearTimeout(albumHandTimer);albumHandTimer=setTimeout(ensureAlbumHand,250);}

const WATERMARK='@koigoromo_livwei75';
const AWARD_LATIN='Georgia, "Times New Roman", "Liberation Serif", serif';
// v1.1: the platform name in the heading is editable in place. Its box is recorded only when drawing the on-screen
// preview; the thin underline is an editing cue and is never drawn into PNG / MP4 output (editCues off, or another context).
function notePlatformBox(x,baseline,w,size,weight,family,ink){if(ctx!==previewCtx||renderPass)return;const m=ctx.getTransform(),vw=Math.max(w,size*1.6);platformBox={x:x*m.a+m.e,y:(baseline-size*.95)*m.d+m.f,w:vw*m.a,h:size*1.25*m.d,size,weight,family,ink};if(editCues&&w>0){ctx.save();ctx.fillStyle=ink;ctx.globalAlpha=.6;ctx.fillRect(x,baseline+Math.max(5,size*.13),w,Math.max(1.5,size*.03));ctx.restore();}}
function awardText(s,x,y,size,ink,max=1000,align='left',weight=400,family=AWARD_SERIF){
  ctx.save();ctx.font=`${weight} ${size}px ${family}`;
  while(size>13&&ctx.measureText(s).width>max){size--;ctx.font=`${weight} ${size}px ${family}`;}
  ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=ink;ctx.fillText(s,x,y,max);const width=ctx.measureText(s).width;ctx.restore();return width;
}
function trackedWidth(s,spacing){return Array.from(s).reduce((v,ch)=>v+ctx.measureText(ch).width,0)+Math.max(0,Array.from(s).length-1)*spacing;}
function trackedAwardsSubtitle(base){ctx.save();ctx.font=`400 17px ${AWARD_LATIN}`;ctx.textAlign='left';ctx.textBaseline='alphabetic';const s='ANNUAL AWARDS',spacing=12.2,w=trackedWidth(s,spacing),start=540-w/2;ctx.fillStyle=mix(base,'#fff0d0',.38);let x=start;for(const ch of s){ctx.fillText(ch,x,47);x+=ctx.measureText(ch).width+spacing;}ctx.restore();fadeLine(start-118,41,76,base);fadeLine(start+w+42,41,76,base);}
function awardHeading(fg,params){
  const year=String(YEAR),title=platform+ED().suffix,gap=28;let ys=65,ts=58,yw,tw;
  function metrics(){ctx.font=`400 ${ys}px ${AWARD_LATIN}`;yw=ctx.measureText(year).width;ctx.font=`700 ${ts}px ${AWARD_SERIF}`;tw=ctx.measureText(title).width;}
  metrics();while(yw+gap+tw>790&&ts>30){ts--;if(ys>ts+9)ys--;metrics();}
  const w=yw+gap+tw,x=540-w/2,y=132;const fill=ctx.createLinearGradient(x,y-Math.max(ys,ts),x+w,y);const dim=awardIndex===6?params.highlightDim/100:0;
  // Heading-specific bright foil, with restrained shadows for legibility against the spotlight.
  for(const [at,l] of [[0,.39],[.22,.78],[.46,.38],[.65,.78],[.83,.48],[1,.33]])fill.addColorStop(at,mix(mix(fg,'#ffffff',l), '#000000',dim));
  ctx.save();ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle=fill;ctx.font=`400 ${ys}px ${AWARD_LATIN}`;ctx.fillText(year,x,y);ctx.font=`700 ${ts}px ${AWARD_SERIF}`;ctx.fillText(title,x+yw+gap,y);const pw=ctx.measureText(platform).width;ctx.restore();notePlatformBox(x+yw+gap,y,pw,ts,700,AWARD_SERIF,mix(fg,'#ffffff',.45));
  return {left:x,right:x+w,yearWidth:yw,titleWidth:tw,yearSize:ys,titleSize:ts,gap};
}
// Independent question ribbon, asymmetric long silhouette: rounded upper-left and lower-right, no small laurels.
function questionRibbon(x,y,w,h,tag){
  const end=x+w, bottom=y+h;ctx.save();let g=ctx.createLinearGradient(x,y,end,bottom);
  g.addColorStop(0,mix(tag,'#ffffff',.27));g.addColorStop(.48,mix(tag,'#ffffff',.11));g.addColorStop(1,tag);
  ctx.beginPath();ctx.moveTo(x+42,y);ctx.lineTo(end,y);ctx.lineTo(end-20,bottom-19);ctx.quadraticCurveTo(end-29,bottom,end-53,bottom);ctx.lineTo(x,bottom);ctx.lineTo(x+19,y+19);ctx.quadraticCurveTo(x+28,y,x+42,y);ctx.closePath();ctx.fillStyle=g;ctx.fill();ctx.restore();
}
let format="4:5";
function tall(){return format==="9:16";}
function layerBase(){return !renderPass||renderPass.type==='base';}
function layerCard(i){return !renderPass||(renderPass.type==='card'&&renderPass.index===i);}
function layerQuestion(){return !renderPass||renderPass.type==='question';}
function layerMasked(){return !!(renderPass&&renderPass.masked);}
const ALBUM_ASSETS={"page": "assets/album-page.webp", "note": "assets/album-note.webp", "tape": "assets/album-tape.webp", "photo": "assets/album-photo.webp", "clip": "assets/album-clip.webp", "flower": "assets/album-flower.webp", "texture": "assets/album-texture.jpg"};ALBUM_ASSETS.stamp="assets/album-stamp-final.png";ALBUM_ASSETS.noteTape="assets/album-noteTape-final.webp";ALBUM_ASSETS.flowerTape="assets/album-flowerTape-final.webp";ALBUM_ASSETS.flower="assets/album-flower-final.webp";ALBUM_ASSETS.deepPaper="assets/album-deepPaper-fibre.webp";ALBUM_ASSETS.noteRich="assets/album-noteRich-final.png";const albumImages={};for(const [k,v] of Object.entries(ALBUM_ASSETS)){const a=new Image();a.onload=()=>draw();a.src=v;albumImages[k]=a;}
const albumTintCache=new Map();
// Render scale for hi-res animation snapshots. Canvas shadows ignore the transform, so shadow sizes are multiplied by RS.
let RS=1;
function albumAsset(k,x,y,w,h,tint=null,shadow=0){const a=albumImages[k];if(!a||!a.complete||!a.naturalWidth)return;let src=a;if(tint){const key=k+tint;if(!albumTintCache.has(key)){const c=document.createElement('canvas');c.width=a.naturalWidth;c.height=a.naturalHeight;const o=c.getContext('2d');o.drawImage(a,0,0);const d=o.getImageData(0,0,c.width,c.height),rgb=hexToRgb(tint);for(let i=0;i<d.data.length;i+=4){const l=(d.data[i]*.299+d.data[i+1]*.587+d.data[i+2]*.114)/255;const f=k==='deepPaper'?Math.max(-.095,Math.min(.095,(l-.775)*1.4)):k==='noteRich'?Math.max(-.13,Math.min(.10,(l-.83)*2.15)):(l-.79)*.62;for(let j=0;j<3;j++)d.data[i+j]=Math.max(0,Math.min(255,[rgb.r,rgb.g,rgb.b][j]+f*255));}o.putImageData(d,0,0);albumTintCache.set(key,c);}src=albumTintCache.get(key);}ctx.save();if(shadow){ctx.shadowColor='rgba(36,39,40,.34)';ctx.shadowBlur=shadow*RS;ctx.shadowOffsetX=shadow*.27*RS;ctx.shadowOffsetY=shadow*.56*RS;ctx.drawImage(src,x,y,w,h);ctx.shadowColor='rgba(26,29,30,.23)';ctx.shadowBlur=Math.max(2,shadow*.27)*RS;ctx.shadowOffsetX=1*RS;ctx.shadowOffsetY=2*RS;ctx.drawImage(src,x,y,w,h);ctx.shadowColor='transparent';}ctx.drawImage(src,x,y,w,h);ctx.restore();}
function albumBack(x,y,w,h,i){const ink=contrast(colors[4]);albumAsset('texture',x,y,w,h,colors[4]);awardText('MEMORY',x+w/2,y+h*.40,17,ink,w-20,'center',400,AWARD_LATIN);awardText(String(i+1).padStart(2,'0'),x+w/2,y+h*.63,56,ink,w-20,'center',400,AWARD_LATIN);}
// V0.31: main page tilted a little more and lowered, so its top edge shows at the upper right and the binder clip can grip it.
const ALBUM_PAGE_ROT=.115;function albumPageDy(H){return H>1500?PG916.dy:28;}function albumPageDx(H){return H>1500?PG916.dx:0;}function albumPageRot(H){return H>1500?PG916.rot:ALBUM_PAGE_ROT;}const PG916={dx:-34,dy:112,rot:.115}; // V0.42: 9:16 page moved up-left so the title rule clears the page edge
// Visible top edge of album-page.webp (asset px 683x936), measured from its alpha channel.
const ALBUM_PAGE_TOP=[[5,48],[50,45],[100,42],[200,38],[300,31],[400,24],[500,15],[600,8],[650,13]];
function albumPageEdgeY(x,H){const c=Math.cos(albumPageRot(H)),s=Math.sin(albumPageRot(H));const pts=ALBUM_PAGE_TOP.map(([a,b])=>{const lx=-550+a*1100/683,ly=-H*.53+b*H*1.05/936;return[540+albumPageDx(H)+lx*c-ly*s,H/2+albumPageDy(H)+lx*s+ly*c];});
 let i=pts.findIndex((p,k)=>k<pts.length-1&&x>=p[0]&&x<=pts[k+1][0]);if(i<0)i=x<pts[0][0]?0:pts.length-2;const [x1,y1]=pts[i],[x2,y2]=pts[i+1];return y1+(y2-y1)*(x-x1)/(x2-x1);}
function drawAlbumBaseDecor(H){const [bg,frame,fg]=colors;rect(0,0,1080,H,bg);albumAsset('deepPaper',0,0,1080,1920,bg);/* V0.33: fibre texture 1080x1920 drawn unstretched; 4:5 shows the top part */ctx.save();ctx.translate(540+albumPageDx(H),H/2+albumPageDy(H));ctx.rotate(albumPageRot(H));albumAsset('page',-550,-H*.53,1100,H*1.05,mix(frame,bg,.10),27);ctx.restore();}
// V0.31: the binder clip grips the main page edge together with the middle torn paper, the photo and the label.
// Everything is anchored to the page edge point under the clip.
function drawAlbumClipCluster(){const [bg,frame,fg]=colors,H=cv.height,xc=990,ye=albumPageEdgeY(xc,H),edgeRot=Math.atan2(albumPageEdgeY(xc+40,H)-albumPageEdgeY(xc-40,H),80);
 const pw=420,ph=pw*705/1244,px=xc+6,py=ye+8,photoRot=-.04; // photo top-right corner tucked under the clip
 const nw=380,nh=nw/1.953;ctx.save();ctx.translate(px-4,py+22);ctx.rotate(.139+photoRot-.03);albumAsset('note',-nw,0,nw,nh,mix(frame,'#d5c7b3',.30),8);ctx.restore();
 ctx.save();ctx.translate(px,py);ctx.rotate(photoRot);albumAsset('photo',-pw*1224/1244,-ph*170/705,pw,ph,null,9);ctx.restore();
 const lr=-.19;ctx.save();ctx.translate(xc-8-130*Math.cos(lr),ye+28-130*Math.sin(lr));ctx.rotate(lr);albumAsset('tape',-130,-34,260,68,'#e6dbc5',6);awardText('年度回憶相簿',-8,9,25,fg,214,'center',600);ctx.restore();
 ctx.save();ctx.translate(xc,ye);ctx.rotate(edgeRot);ctx.scale(.9,.9);ctx.translate(0,-12);albumAsset('clip',-39,-44,78,97,null,6/.9);ctx.restore();}
function drawAlbumHeading(T){const [bg,frame,fg,tag]=colors;const y=T?154:57;rect(91,y+6,2,113,fg);{const l1=YEAR+' '+platform;awardText(l1,118,y+45,53,fg,475,'left',700);ctx.save();let fs=53;ctx.font=`700 ${fs}px ${AWARD_SERIF}`;while(fs>13&&ctx.measureText(l1).width>475){fs--;ctx.font=`700 ${fs}px ${AWARD_SERIF}`;}const pre=ctx.measureText(YEAR+' ').width,pw=ctx.measureText(platform).width;ctx.restore();notePlatformBox(118+pre,y+45,pw,fs,700,AWARD_SERIF,fg);}awardText(ED().suffix,118,y+105,53,fg,475,'left',700);ctx.save();ctx.font=`400 15px ${AWARD_LATIN}`;ctx.textAlign='left';ctx.fillStyle=fg;let x=118;for(const ch of ED().latin+YEAR){ctx.fillText(ch,x,y+139);x+=ctx.measureText(ch).width+3.4;}ctx.restore();const ay=T?350:239;const aw=awardText('填表人：',84,ay,26,fg,150,'left',600);awardText(author,84+aw+12,ay,32,fg,390,'left',400,ALBUM_HAND);line(84+aw+12,ay+8,190,rgba(fg,.55));drawAlbumClipCluster();}
function drawAlbumCard(r,s,i,cat){const [bg,frame,fg,tag,mask,paper]=colors;const {x,y,w,h,ix,iy,iw,ih}=r,im=getImg(s.src),masked=layerMasked();albumAsset('texture',x,y,w,h+49,frame,14);if(masked)albumBack(x+ix,y+iy,iw,ih,i);else if(im)cover(im,x+ix,y+iy,iw,ih,s);else{albumAsset('texture',x+ix,y+iy,iw,ih,mask);awardText('♡',x+w/2,y+h/2-12,40,contrast(mask),w-20,'center');awardText(s.name?'尚未上傳圖片':'留給未來的心動',x+w/2,y+h/2+29,21,contrast(mask),w-25,'center');}if(!masked&&s.name)awardText(s.name,x+w/2,y+h+24,22,fg,w-38,'center',400);const tw=w-24,ty=y+h+35;albumAsset('tape',x+12,ty,tw,51,tag,8);awardText(cat,x+w/2,ty+33,24,fg,tw-40,'center',700);}
function drawAlbumQuestion(y,h){const [bg,frame,fg,tag,mask,paper]=colors;albumAsset('noteRich',48,y,984,h,paper,22);ctx.save();ctx.translate(67,y+31);ctx.rotate(-.10);albumAsset('noteTape',-57,-21,112,59,mix(bg,fg,.22),9);ctx.restore();awardText(question,140,y+63,29,fg,680,'left',700);line(140,y+78,375,rgba(fg,.65));ctx.save();ctx.globalAlpha=.47;albumAsset('stamp',737,y+17,192,96);ctx.restore();const ans=layerMasked()?ED().maskA:answer;const answerFont=layerMasked()?AWARD_ANSWER:ALBUM_HAND;let size=32,lines=[];function measure(){ctx.font=`400 ${size}px ${answerFont}`;let out=[],l='';for(const ch of ans){if(ch==='\n'||(l&&ctx.measureText(l+ch).width>720)){out.push(l);l=ch==='\n'?'':ch;}else l+=ch;}if(l)out.push(l);return out;}lines=measure();while(size>13&&lines.length*(size+12)>h-102){size--;lines=measure();}const max=Math.floor((h-102)/(size+12));lines.slice(0,max).forEach((v,i)=>awardText(v,140,y+111+size+i*(size+12),size,fg,720,'left',400,answerFont));albumAsset('flower',895,y+h-248,170,250,null,11);albumAsset('flowerTape',925,y+h-59,105,43,null,6);}
function drawAlbum(){const H=cv.height,T=tall(),fg=colors[2];if(layerBase()){drawAlbumBaseDecor(H);drawAlbumHeading(T);}for(let i=0;i<6;i++)if(layerCard(i))drawAlbumCard(cardRect(i),slots[i],i,i===5?custom||cats[i]:cats[i]);if(layerQuestion())drawAlbumQuestion(T?1450:1055,T?310:244);if(layerBase()){awardText(WATERMARK,T?928:962,H-(T?105:20),19,rgba(fg,.5),340,'right',400,AWARD_LATIN); /* album: kept clear of the main page's right edge */}}
// v1.4 trial: background ornaments for the awards theme. Painted once per (kind, colour, height) into an offscreen layer,
// then composited between the background gradient and the spotlights. AWARDS_DECOR: '', 'A','B','C','D' or e.g. 'BC'.
let DECOR_STRENGTH=1.5;/* 使用者 2026-12-04 選定「明顯」 */const AWARD_PATTERNS=['','P1','P5','P6','P7'];let AWARDS_DECOR=(()=>{const m=/[?&]decor=([A-DP0-9]{0,6})/.exec(location.search);return m?m[1]:'P1';})();
const DECOR_CACHE=new Map();
function decorRand(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function decorDamask(o,H,c){ // A: double ogee trellis with rosettes and leaf sprigs, tiled, faded toward the middle
 const tw=170,th=236,t=newSurface(tw,th),p=t.getContext('2d');p.strokeStyle=c;p.fillStyle=c;p.lineCap='round';
 const ogee=(cx,dx)=>{p.beginPath();p.moveTo(cx,0);p.bezierCurveTo(cx+dx,th*.2,cx+dx,th*.3,cx,th*.5);p.bezierCurveTo(cx-dx,th*.7,cx-dx,th*.8,cx,th);p.stroke();};
 for(const [dx,lw] of [[58,1.5],[50,.8]]){p.lineWidth=lw;ogee(0,dx);ogee(tw,dx);p.save();p.translate(tw,0);p.scale(-1,1);ogee(0,dx);ogee(tw,dx);p.restore();}
 const leaf=(x,y,a,l,w)=>{p.save();p.translate(x,y);p.rotate(a);p.beginPath();p.moveTo(0,0);p.quadraticCurveTo(l*.5,-w,l,0);p.quadraticCurveTo(l*.5,w,0,0);p.fill();p.restore();};
 const rosette=(x,y,s)=>{p.save();p.translate(x,y);p.scale(s,s);
  for(let k=0;k<8;k++){const a=k*Math.PI/4;p.save();p.rotate(a);p.beginPath();p.moveTo(0,0);p.bezierCurveTo(7,-6,16,-5,19,0);p.bezierCurveTo(16,5,7,6,0,0);p.globalAlpha=k%2?.55:1;p.fill();p.restore();}
  p.globalAlpha=1;p.lineWidth=1.2;p.beginPath();p.arc(0,0,24,0,7);p.stroke();p.beginPath();p.arc(0,0,4,0,7);p.save();p.globalCompositeOperation='destination-out';p.fill();p.restore();
  for(const a of [-Math.PI/2,Math.PI/2]){leaf(0,a<0?-26:26,a,24,6);leaf(0,a<0?-30:30,a-.5,16,4.5);leaf(0,a<0?-30:30,a+.5,16,4.5);}
  p.restore();};
 rosette(tw/2,th*.5,1);for(const [x,y] of [[0,0],[tw,0],[0,th],[tw,th]])rosette(x,y,.62);
 for(const [x,y] of [[tw/2,0],[tw/2,th],[0,th/2],[tw,th/2]]){p.beginPath();p.arc(x,y,2.6,0,7);p.fill();}
 const pat=o.createPattern(t,'repeat');o.save();o.globalAlpha=Math.min(1,.085*DECOR_STRENGTH);o.fillStyle=pat;o.translate(540-tw*3.5,-th*.25);o.fillRect(-tw,-th,1080+tw*8,H+th*2);o.restore();
 o.save();o.globalCompositeOperation='destination-out';const g=o.createRadialGradient(540,H*.5,60,540,H*.5,Math.max(640,H*.52));g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');o.fillStyle=g;o.fillRect(0,0,1080,H);o.restore();}
function decorDeco(o,H,c){ // B: Art Deco frame, stepped corners and corner sunbursts
 o.save();o.strokeStyle=c;o.fillStyle=c;o.lineCap='square';
 const frame=(i,a,lw)=>{o.globalAlpha=a;o.lineWidth=lw;const s=26;o.beginPath();o.moveTo(i+s,i);o.lineTo(1080-i-s,i);o.lineTo(1080-i-s,i+8);o.lineTo(1080-i-8,i+8);o.lineTo(1080-i-8,i+s);o.lineTo(1080-i,i+s);o.lineTo(1080-i,H-i-s);o.lineTo(1080-i-8,H-i-s);o.lineTo(1080-i-8,H-i-8);o.lineTo(1080-i-s,H-i-8);o.lineTo(1080-i-s,H-i);o.lineTo(i+s,H-i);o.lineTo(i+s,H-i-8);o.lineTo(i+8,H-i-8);o.lineTo(i+8,H-i-s);o.lineTo(i,H-i-s);o.lineTo(i,i+s);o.lineTo(i+8,i+s);o.lineTo(i+8,i+8);o.lineTo(i+s,i+8);o.closePath();o.stroke();};
 frame(14,.42,1.4);frame(22,.22,1);
 const fan=(x,y,ang)=>{o.save();o.translate(x,y);o.rotate(ang);
  for(let k=0;k<=12;k++){const a=k/12*Math.PI/2;o.globalAlpha=k%3===0?.26:.13;o.lineWidth=k%3===0?1.3:.9;o.beginPath();o.moveTo(Math.cos(a)*18,Math.sin(a)*18);o.lineTo(Math.cos(a)*(k%3===0?132:104),Math.sin(a)*(k%3===0?132:104));o.stroke();}
  for(const [r,a] of [[46,.3],[72,.18],[140,.22]]){o.globalAlpha=a;o.lineWidth=1.1;o.beginPath();o.arc(0,0,r,0,Math.PI/2);o.stroke();}
  o.globalAlpha=.4;o.beginPath();o.arc(0,0,7,0,Math.PI/2);o.lineTo(0,0);o.fill();o.restore();};
 fan(30,30,0);fan(1050,30,Math.PI/2);fan(1050,H-30,Math.PI);fan(30,H-30,-Math.PI/2);
 // a small stepped crest centred on the bottom edge
 o.globalAlpha=.3;o.lineWidth=1.2;const by=H-14;o.beginPath();for(const [w,h] of [[150,0],[110,9],[70,18]]){o.moveTo(540-w/2,by-h);o.lineTo(540+w/2,by-h);}o.stroke();
 o.restore();}
function decorDust(o,H,c){ // C: drifting gold motes and a few four-point sparkles, denser under the spotlights
 const r=decorRand(20261204),spark=(x,y,s,a)=>{o.globalAlpha=a;o.beginPath();o.moveTo(x,y-s);o.quadraticCurveTo(x+s*.12,y-s*.12,x+s*.7,y);o.quadraticCurveTo(x+s*.12,y+s*.12,x,y+s);o.quadraticCurveTo(x-s*.12,y+s*.12,x-s*.7,y);o.quadraticCurveTo(x-s*.12,y-s*.12,x,y-s);o.fill();};
 o.save();o.fillStyle=c;const hot=(x,y)=>Math.max(Math.exp(-(((x-200)/170)**2)-((y-260)/420)**2),.7*Math.exp(-(((x-865)/150)**2)-((y-250)/400)**2));
 let n=0;while(n<190){const x=r()*1080,y=r()*H;if(r()>.18+hot(x,y)*.82)continue;n++;const s=.8+r()*r()*2.6,a=.24+r()*.5*(.45+hot(x,y));
  const g=o.createRadialGradient(x,y,0,x,y,s*4);g.addColorStop(0,rgba(mix(c,'#ffffff',.5),a));g.addColorStop(.35,rgba(c,a*.45));g.addColorStop(1,rgba(c,0));o.fillStyle=g;o.globalAlpha=1;o.fillRect(x-s*4,y-s*4,s*8,s*8);}
 o.fillStyle=mix(c,'#ffffff',.35);for(const [x,y,s,a] of [[96,330,9,.45],[318,470,6,.35],[742,300,7,.38],[985,420,10,.42],[520,262,5,.3],[60,H*.62,7,.28],[1022,H*.7,8,.3],[880,H*.9,6,.25],[170,H*.93,5,.22]])spark(x,y,s,a);
 o.restore();}
function decorCurtain(o,H,c,bg){ // D: stage drapes at both edges with a scalloped valance
 o.save();const dark=mix(bg,'#000000',.35);
 for(const side of [0,1]){o.save();if(side){o.translate(1080,0);o.scale(-1,1);}
  const w=118;const g=o.createLinearGradient(0,0,w,0);g.addColorStop(0,rgba(dark,.55));g.addColorStop(1,rgba(dark,0));o.fillStyle=g;o.fillRect(0,0,w,H);
  for(let k=0;k<5;k++){const x=6+k*21+(k%2)*3,lw=9+(k%3)*3;const lg=o.createLinearGradient(x-lw,0,x+lw,0);lg.addColorStop(0,rgba(c,0));lg.addColorStop(.5,rgba(mix(c,'#ffffff',.2),.11-k*.017));lg.addColorStop(1,rgba(c,0));o.fillStyle=lg;
   o.beginPath();o.moveTo(x-lw,0);o.bezierCurveTo(x-lw+4,H*.35,x-lw-6,H*.7,x-lw+2,H);o.lineTo(x+lw+2,H);o.bezierCurveTo(x+lw-6,H*.7,x+lw+4,H*.35,x+lw,0);o.closePath();o.fill();}
  o.restore();}
 // valance: shallow scallops along the top edge, with a thin gold hem
 const sw=72,sh=20;o.fillStyle=rgba(dark,.5);o.beginPath();o.moveTo(0,0);for(let x=0;x<1080;x+=sw){o.quadraticCurveTo(x+sw/2,sh*2,x+sw,0);}o.lineTo(1080,0);o.closePath();o.fill();
 o.strokeStyle=rgba(c,.32);o.lineWidth=1.3;o.beginPath();o.moveTo(0,0);for(let x=0;x<1080;x+=sw){o.quadraticCurveTo(x+sw/2,sh*2,x+sw,0);}o.stroke();
 o.restore();}
// v1.4 trial: full-bleed wallpaper patterns, all faint and faded toward the middle (same treatment as the first damask).
function decorTiled(o,H,c,tw,th,paint,alpha=.085){const t=newSurface(tw,th),p=t.getContext('2d');p.strokeStyle=c;p.fillStyle=c;p.lineCap='round';p.lineJoin='round';paint(p,tw,th);
 const pat=o.createPattern(t,'repeat');o.save();o.globalAlpha=Math.min(1,alpha*DECOR_STRENGTH);o.fillStyle=pat;o.translate(540-tw*Math.ceil(540/tw)-tw/2,-th*.25);o.fillRect(-tw,-th,1080+tw*8,H+th*2);o.restore();
 o.save();o.globalCompositeOperation='destination-out';const g=o.createRadialGradient(540,H*.5,60,540,H*.5,Math.max(640,H*.52));g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');o.fillStyle=g;o.fillRect(0,0,1080,H);o.restore();}
const leafAt=(p,x,y,a,l,w)=>{p.save();p.translate(x,y);p.rotate(a);p.beginPath();p.moveTo(0,0);p.quadraticCurveTo(l*.5,-w,l,0);p.quadraticCurveTo(l*.5,w,0,0);p.fill();p.restore();};
const WALLPAPERS={
 // P2 classic damask medallion: mirrored acanthus scrolls around a lily, half-drop repeat
 P2:(o,H,c)=>decorTiled(o,H,c,200,300,(p,tw,th)=>{const med=(x,y,s)=>{p.save();p.translate(x,y);p.scale(s,s);
   for(const sx of [1,-1]){p.save();p.scale(sx,1);
    p.lineWidth=2;p.beginPath();p.moveTo(0,70);p.bezierCurveTo(40,60,62,20,44,-14);p.bezierCurveTo(30,-40,8,-38,10,-20);p.stroke();
    p.beginPath();p.arc(16,-18,5,0,7);p.fill();
    for(const [x,y,a,l] of [[44,-14,-2.2,26],[52,16,-.4,30],[38,48,.5,26],[22,64,1.2,20]])leafAt(p,x,y,a,l,7);
    p.lineWidth=1.4;p.beginPath();p.moveTo(0,-62);p.bezierCurveTo(18,-80,30,-96,14,-112);p.stroke();leafAt(p,14,-112,-1.9,18,5);
    p.beginPath();p.moveTo(0,86);p.bezierCurveTo(14,96,30,100,40,92);p.stroke();p.beginPath();p.arc(40,92,3,0,7);p.fill();
    p.restore();}
   p.beginPath();p.moveTo(0,-70);p.bezierCurveTo(12,-50,12,-24,0,-6);p.bezierCurveTo(-12,-24,-12,-50,0,-70);p.fill();
   p.beginPath();p.moveTo(0,-6);p.lineTo(0,84);p.lineWidth=1.6;p.stroke();for(const y of [10,34,58])leafAt(p,0,y,-.55,16,4.5),leafAt(p,0,y,Math.PI+.55,16,4.5);
   p.restore();};
  med(tw/2,th/2,.95);med(0,0,.95);med(tw,0,.95);med(0,th,.95);med(tw,th,.95);
  for(const [x,y] of [[0,th/2],[tw,th/2],[tw/2,0],[tw/2,th]]){p.beginPath();for(let k=0;k<4;k++){const a=k*Math.PI/2;leafAt(p,x,y,a,12,4);}p.arc(x,y,2.4,0,7);p.fill();}
 },.08),
 // P3 laurel: small wreaths echoing the heading's laurel branch, offset grid
 P3:(o,H,c)=>decorTiled(o,H,c,150,150,(p,tw,th)=>{const wreath=(x,y,r)=>{p.save();p.translate(x,y);
   for(const sx of [1,-1]){p.save();p.scale(sx,1);p.lineWidth=1.3;p.beginPath();p.arc(0,0,r,Math.PI*.62,Math.PI*1.38+Math.PI*.0);p.stroke();
    for(let k=0;k<7;k++){const a=Math.PI*.66+k*.1*Math.PI;const x2=Math.cos(a)*r,y2=Math.sin(a)*r;leafAt(p,x2,y2,a+Math.PI/2+.5,11,3.6);leafAt(p,x2,y2,a-Math.PI/2-.5+Math.PI,11,3.6);}
    p.restore();}
   p.beginPath();p.arc(0,r*.05,2.4,0,7);p.fill();p.restore();};
  wreath(tw/2,th/2,24);for(const [x,y] of [[0,0],[tw,0],[0,th],[tw,th]]){p.save();p.translate(x,y);p.beginPath();p.moveTo(0,-5);p.quadraticCurveTo(.7,-.7,4,0);p.quadraticCurveTo(.7,.7,0,5);p.quadraticCurveTo(-.7,.7,-4,0);p.quadraticCurveTo(-.7,-.7,0,-5);p.fill();p.restore();}
 },.09),
 // P4 Art Deco fan scales (seigaiha-like), concentric arcs
 P4:(o,H,c)=>decorTiled(o,H,c,96,48,(p,tw,th)=>{const r=tw/2;p.lineWidth=1.1;const fan=(x,y)=>{for(const k of [1,.78,.56,.34]){p.beginPath();p.arc(x,y,r*k,Math.PI,0);p.stroke();}p.beginPath();p.arc(x,y,2,0,7);p.fill();};
  fan(0,th);fan(tw,th);fan(tw/2,th*.5);fan(0,0+th*0);fan(tw,0);fan(tw/2,th*1.5);},.075),
 // P5 harlequin: thin diamond lattice with tiny four-point stars at the crossings
 P5:(o,H,c)=>decorTiled(o,H,c,110,150,(p,tw,th)=>{p.lineWidth=1;p.beginPath();p.moveTo(tw/2,0);p.lineTo(tw,th/2);p.lineTo(tw/2,th);p.lineTo(0,th/2);p.closePath();p.stroke();
  const st=(x,y,s)=>{p.beginPath();p.moveTo(x,y-s);p.quadraticCurveTo(x+s*.14,y-s*.14,x+s*.7,y);p.quadraticCurveTo(x+s*.14,y+s*.14,x,y+s);p.quadraticCurveTo(x-s*.14,y+s*.14,x-s*.7,y);p.quadraticCurveTo(x-s*.14,y-s*.14,x,y-s);p.fill();};
  for(const [x,y] of [[tw/2,0],[tw,th/2],[tw/2,th],[0,th/2]])st(x,y,9);st(tw/2,th/2,4);p.beginPath();p.arc(tw/4,th/4,1.3,0,7);p.arc(tw*.75,th*.75,1.3,0,7);p.fill();},.11),
 // P6 vine: flowing stems with leaves and small blossoms, diagonal flow
 P6:(o,H,c)=>decorTiled(o,H,c,220,220,(p,tw,th)=>{p.lineWidth=1.4;
  const stem=(dx)=>{p.beginPath();p.moveTo(dx,th);p.bezierCurveTo(dx+60,th*.7,dx-30,th*.35,dx+40,0);p.stroke();};stem(30);stem(30+tw);stem(30-tw);
  const bud=(x,y,s)=>{p.save();p.translate(x,y);for(let k=0;k<5;k++){p.rotate(Math.PI*2/5);leafAt(p,0,0,0,s,s*.42);}p.globalCompositeOperation='destination-out';p.beginPath();p.arc(0,0,s*.22,0,7);p.fill();p.restore();};
  for(const [t,a] of [[.15,-.6],[.32,2.6],[.5,-.3],[.68,2.8],[.85,-.7]]){const y=th*(1-t),x=30+((1-t)**3*0+3*(1-t)**2*t*60+3*(1-t)*t*t*-30+t**3*40);leafAt(p,x,y,a,20,6);}
  bud(150,70,15);bud(120,175,10);bud(185,140,7);p.beginPath();p.arc(150,70,2.2,0,7);p.fill();
  p.beginPath();p.moveTo(52,128);p.bezierCurveTo(84,120,106,140,120,175);p.stroke();p.beginPath();p.moveTo(64,62);p.bezierCurveTo(96,52,128,56,150,70);p.stroke();},.085),
 // P7 quatrefoil (Moroccan) lattice
 P7:(o,H,c)=>decorTiled(o,H,c,120,120,(p,tw,th)=>{p.lineWidth=1.3;const q=(x,y,r)=>{p.beginPath();for(let k=0;k<4;k++){const a=k*Math.PI/2;p.moveTo(x+Math.cos(a)*r*1.2+Math.cos(a+Math.PI/2)*r*.5,y+Math.sin(a)*r*1.2+Math.sin(a+Math.PI/2)*r*.5);p.arc(x+Math.cos(a)*r*.75,y+Math.sin(a)*r*.75,r*.62,a+Math.PI/2,a-Math.PI/2,true);}p.stroke();};
  for(const [x,y] of [[0,0],[tw,0],[0,th],[tw,th],[tw/2,th/2]])q(x,y,30);for(const [x,y] of [[tw/2,0],[0,th/2],[tw,th/2],[tw/2,th]]){p.beginPath();p.arc(x,y,2.4,0,7);p.fill();}},.09),
 // P8 hearts: tiny hearts and dots on a soft trellis (echoes the empty-card ♡)
 P8:(o,H,c)=>decorTiled(o,H,c,120,104,(p,tw,th)=>{const heart=(x,y,s,fill)=>{p.save();p.translate(x,y);p.scale(s,s);p.beginPath();p.moveTo(0,4);p.bezierCurveTo(-10,-4,-6,-12,0,-6);p.bezierCurveTo(6,-12,10,-4,0,4);p.closePath();if(fill)p.fill();else{p.lineWidth=1.2/s;p.stroke();}p.restore();};
  heart(tw/2,th/2,1.5,false);heart(0,0,1.5,false);heart(tw,0,1.5,false);heart(0,th,1.5,false);heart(tw,th,1.5,false);
  for(const [x,y] of [[tw/2,0],[0,th/2],[tw,th/2],[tw/2,th]]){p.beginPath();p.arc(x,y,1.8,0,7);p.fill();}
  p.lineWidth=.8;p.setLineDash([2,5]);p.beginPath();p.moveTo(0,th/2);p.lineTo(tw/2,0);p.lineTo(tw,th/2);p.lineTo(tw/2,th);p.closePath();p.stroke();},.1),
};
function drawAwardsDecor(base,bg){if(!AWARDS_DECOR)return;const H=cv.height,key=AWARDS_DECOR+'|'+DECOR_STRENGTH+'|'+base+'|'+bg+'|'+H;let layer=DECOR_CACHE.get(key);
 if(!layer){layer=newSurface(1080,H);const o=layer.getContext('2d');
  const pm=/P\d/.exec(AWARDS_DECOR);if(pm){if(pm[0]==='P1')decorDamask(o,H,base);else if(WALLPAPERS[pm[0]])WALLPAPERS[pm[0]](o,H,base);}else if(AWARDS_DECOR.includes('A'))decorDamask(o,H,base);if(AWARDS_DECOR.includes('D'))decorCurtain(o,H,base,bg);if(AWARDS_DECOR.includes('B'))decorDeco(o,H,base);if(AWARDS_DECOR.includes('C'))decorDust(o,H,base);
  if(DECOR_CACHE.size>12)DECOR_CACHE.clear();DECOR_CACHE.set(key,layer);}
 ctx.drawImage(layer,0,0,1080,H);}
function drawAwards(){

  const [bg,base,fg,tag,mask,paper]=colors; const params=materialParams(),light=params.light/100,masked=layerMasked();
  if(layerBase()){
  ctx.clearRect(0,0,1080,cv.height);
  let bgGrad=ctx.createLinearGradient(0,0,1080,cv.height); bgGrad.addColorStop(0,mix(bg,'#000000',.22)); bgGrad.addColorStop(.56,bg); bgGrad.addColorStop(1,mix(bg,'#0e0e0e',.08)); ctx.fillStyle=bgGrad; ctx.fillRect(0,0,1080,cv.height);
  drawAwardsDecor(base,bg);
  {
    drawBeam(138,-20,250,585,52,295,base,.34*light+.06);
    drawBeam(920,-16,810,560,44,235,base,.18*light+.03);
    drawHalo(base,light);

  }
  ctx.save();if(tall())ctx.translate(0,90);
  trackedAwardsSubtitle(base);
  const heading=awardHeading(fg,params);
  if(img.complete&&img.naturalWidth){const branch=recolorAsset(base,0.085,params.shine,params.contrast);const lx=heading.left-25-branch.width/2,rx=heading.right+25+branch.width/2;ctx.drawImage(branch,lx-branch.width/2,112-branch.height/2);ctx.save();ctx.translate(rx,112);ctx.scale(-1,1);ctx.drawImage(branch,-branch.width/2,-branch.height/2);ctx.restore();}
  fadeLine(230,171,294,base);fadeLine(556,171,294,base);star(540,171,14,base);
  const authorLabel=awardText('填表人：',76,222,26,mix(fg,'#ffffff',.48),180,'left',600);
  awardText(author,76+authorLabel+10,222,29,titleFill(fg,75+authorLabel,182,200,45,params.shine,24),790-authorLabel,'left',600,AWARD_SERIF);

  ctx.restore();
  }
  for(let i=0;i<6;i++){
    if(!layerCard(i))continue;
    const {x,y,w,h}=cardRect(i),s=slots[i],cat=i===5?custom||cats[i]:cats[i],im=getImg(s.src);
    rect(x+1.5,y+1.5,w-3,h-3,mask);
    if(masked){text('A W A R D',x+w/2,y+h*.34,15,base,'center',true);text(String(i+1).padStart(2,'0'),x+w/2,y+h*.62,72,fg,'center',true);fadeLine(x+100,y+h*.70,88,base)}
    else if(im)cover(im,x+1.5,y+1.5,w-3,h-3,s);
    else {text('♡',x+w/2,y+h/2-17,44,fg,'center',true);text(s.name?'尚未上傳圖片':'留給未來的心動',x+w/2,y+h/2+24,22,contrast(mask),'center',true,w-20)}
    ctx.strokeStyle=titleFill(base,x,y,w,h,params.shine,20);ctx.lineWidth=3;ctx.strokeRect(x,y,w,h);
    const tx=x+8,ty=y+h-15,tw=w-16;
    drawPlaque(tx,ty,tw,43,tag);
    drawPlaqueLeaves(tx,ty,tw,43,bg);
    // Reserve central 182 px for the award caption, just like the Lab.
    awardText(cat,x+w/2,ty+29,25,'#1f2024',182,'center',700);
    if(!masked&&s.name){
      const nameWidth=awardText(s.name,x+w/2,ty+74,22,titleFill(fg,tx+50,ty+48,170,28,params.shine,30),180,'center',600);
      if(nameWidth<=110){fadeLine(tx+16,ty+65,46,base);fadeLine(tx+tw-62,ty+65,46,base)}
    }
  }
  if(layerQuestion()){
  const qx=60,qy=tall()?1440:1040,qw=960,qh=tall()?300:234;
  ctx.beginPath();ctx.roundRect(qx,qy,qw,qh,34);ctx.fillStyle=rgba(paper,.16);ctx.fill();ctx.strokeStyle=titleFill(base,qx,qy,qw,qh,params.shine,25);ctx.lineWidth=1.8;ctx.stroke();
  ctx.font=`700 29px ${AWARD_SERIF}`;const tw=Math.min(850,Math.max(455,ctx.measureText(question).width+112));
  questionRibbon(qx+15,qy-28,tw,57,tag);awardText(question,qx+15+tw/2,qy+10,29,contrast(tag),tw-88,'center',700);star(qx+qw-60,qy,15,base);
  if(masked){awardText(ED().maskA,540,qy+130,27,mix(fg,'#ffffff',.48),850,'center',400,AWARD_ANSWER)}
  else {
    let size=32,lines=[];const font=AWARD_ANSWER;
    function measure(){ctx.font=`400 ${size}px ${font}`;const out=[];let l='';for(const ch of answer){if(ch==='\n'){out.push(l);l='';continue}if(l&&ctx.measureText(l+ch).width>850){out.push(l);l=ch}else l+=ch}if(l||answer.endsWith('\n'))out.push(l);return out}
    const answerRoom=tall()?228:162;lines=measure();while(size>12&&lines.length*(size+15)>answerRoom){size--;lines=measure()}
    const maxLines=Math.floor(answerRoom/(size+15));if(lines.length>maxLines){lines=lines.slice(0,maxLines);let l=lines[maxLines-1];while(l&&ctx.measureText(l+'…').width>850)l=l.slice(0,-1);lines[maxLines-1]=l+'…'}
    // For short two-line answers prefer a natural punctuation break, retaining all original text.
    if(lines.length===2&&!answer.includes('\n')){const chars=Array.from(answer),candidates=[];ctx.font=`400 ${size}px ${font}`;for(let i=1;i<chars.length;i++){if(!/[，、。！？；：]/.test(chars[i-1]))continue;const a=chars.slice(0,i).join(''),b=chars.slice(i).join('');const wa=ctx.measureText(a).width,wb=ctx.measureText(b).width;if(wa<=850&&wb<=850&&Math.min(wa,wb)>250)candidates.push({a,b,score:Math.abs(wa-wb)});}if(candidates.length){candidates.sort((a,b)=>a.score-b.score);lines=[candidates[0].a,candidates[0].b];}}
    const ink=mix(fg,'#ffffff',.68);const startY=qy+45+size+(Math.max(0,answerRoom-2-lines.length*(size+15)))/2;
    lines.forEach((v,i)=>awardText(v,105,startY+i*(size+15),size,ink,850,'left',400,font));
  }
  }
  if(layerBase()){text(YEAR+' / ANNUAL RECAP',62,tall()?1815:1322,14,fg,'left',true);awardText(WATERMARK,1018,tall()?1815:1322,19,rgba(fg,.5),340,'right',400,AWARD_LATIN);}
}

function draw(){drawArtwork();if($('editor').open)drawCropPreview();syncPlatformTarget();queueDraftSave();}
function drawArtwork(){if(theme==='awards'){drawAwards();return;}drawAlbum();}
function controls(){const fs=$('albumFontStatus');if(fs)fs.hidden=theme!=='album';

  document.querySelectorAll('#themes [data-theme]').forEach(b=>{const on=b.dataset.theme===theme;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
  document.querySelectorAll('[data-palette-group]').forEach(g=>{g.hidden=g.dataset.paletteGroup!==theme});
  document.querySelectorAll('[data-palette-index]').forEach(b=>{const on=Number(b.dataset.paletteIndex)===(b.dataset.paletteTheme==='awards'?awardIndex:albumIndex);b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
  syncPatternButtons();
  $('author').value=author;$('answer').value=answer;$('question').value=question;syncEditTargets();
}

// v1.4: awards background pattern picker (無 + four wallpapers). Swatches are painted with the current palette.
function syncPatternButtons(){const box=$('patternBox');if(!box)return;box.hidden=theme!=='awards';const [bg,base]=themeColors.awards||colors;
 document.querySelectorAll('#patterns [data-pattern]').forEach(b=>{const on=b.dataset.pattern===AWARDS_DECOR;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
  const c=b.querySelector('canvas');if(!c)return;const key=b.dataset.pattern+bg+base;if(c.dataset.key===key)return;c.dataset.key=key;const o=c.getContext('2d');o.fillStyle=bg;o.fillRect(0,0,96,96);
  const big=newSurface(1080,420),bo=big.getContext('2d'),k=b.dataset.pattern;const old=DECOR_STRENGTH;DECOR_STRENGTH=3.2;try{if(k==='P1')decorDamask(bo,420,base);else WALLPAPERS[k](bo,420,base);}finally{DECOR_STRENGTH=old;}
  o.drawImage(big,0,0,192,192,0,0,96,96);});}
$('patterns').addEventListener('click',e=>{const b=e.target.closest('[data-pattern]');if(!b)return;AWARDS_DECOR=b.dataset.pattern;syncPatternButtons();draw();});
$('presets').addEventListener('click',e=>{const b=e.target.closest('[data-palette-index]');if(!b||b.dataset.paletteTheme!==theme)return;const i=Number(b.dataset.paletteIndex);if(theme==='awards')awardIndex=i;else albumIndex=i;colors=palettes[theme][i].slice(1);themeColors[theme]=colors.slice();controls();draw()});
function reset(demo){demo=false;slots=cats.map((_,i)=>({src:demo?DEMO[i]:'',name:demo?'周元':'',zoom:1,px:0,py:0}));author=demo?'Liv':'';answer=demo?'「以我有限的情感認知，我確定，你是我此生唯一想要共度一生的人。」——周元':'';question=demo?qs[1]:qs[0];custom=demo?'年度最想結婚':'';controls();draw();queueAlbumHand()}function edit(i){active=i;let s=slots[i];$('slotTitle').textContent=i===5?custom||cats[i]:cats[i];$('name').value=s.name;$('customLabel').hidden=i!==5;$('custom').disabled=i!==5;$('custom').value=i===5?custom:'';$('upload').value='';$('zoom').value=s.zoom;$('panX').value=s.px;$('panY').value=s.py;$('editor').showModal();drawCropPreview()}$('name').oninput=()=>{slots[active].name=cleanInput($('name'));draw()};$('custom').oninput=()=>{if(active!==5)return;custom=cleanInput($('custom'));$('slotTitle').textContent=custom||cats[5];draw()};for(let [id,key] of [['zoom','zoom'],['panX','px'],['panY','py']])$(id).oninput=()=>{slots[active][key]=+$(id).value;draw()};$('upload').onchange=async()=>{let f=$('upload').files[0];if(!f)return;let idx=active;try{let bitmap=await createImageBitmap(f),c=document.createElement('canvas'),r=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));c.width=Math.round(bitmap.width*r);c.height=Math.round(bitmap.height*r);c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();Object.assign(slots[idx],{src:c.toDataURL('image/png'),zoom:1,px:0,py:0});$('zoom').value=1;$('panX').value=0;$('panY').value=0;draw()}catch(e){tellUser('無法讀取這張圖片，請嘗試 JPG 或 PNG。')}};$('remove').onclick=()=>{slots[active].src='';draw()};$('close').onclick=()=>$('editor').close();$('editor').onclose=()=>{syncEditTargets()};function cardRect(i){const row=Math.floor(i/3),col=i%3;if(tall())return theme==='awards'?{x:76+col*324,y:350+row*515,w:280,h:423,ix:1.5,iy:1.5,iw:277,ih:420}:{x:80+col*320,y:400+row*505,w:280,h:414,ix:10,iy:10,iw:260,ih:394};return theme==='awards'?{x:76+col*324,y:260+row*380,w:280,h:284,ix:1.5,iy:1.5,iw:277,ih:281}:{x:80+col*320,y:278+row*372,w:280,h:289,ix:10,iy:10,iw:260,ih:279};}
// v1.4: drag a filled card onto another card to swap them (picture, crop and name travel together; award titles stay).
// Mouse/pen: press and move. Touch: hold ~0.4 s (a short buzz where supported), then drag; a quick tap still opens the editor.
var dragSwap={from:-1,over:-1,active:false,suppress:false,ghost:null,timer:0,sx:0,sy:0,id:null};
function slotFilled(i){const s=slots[i];return !!(s&&(s.src||s.name));}
function slotAt(cx,cy){const r=cv.getBoundingClientRect(),scale=Math.min(r.width/cv.width,r.height/cv.height),x=(cx-r.left-(r.width-cv.width*scale)/2)/scale,y=(cy-r.top-(r.height-cv.height*scale)/2)/scale;for(let i=0;i<6;i++){const g=cardRect(i);if(x>=g.x&&x<=g.x+g.w&&y>=g.y&&y<=g.y+g.h)return i;}return -1;}
function dragGhost(i){const g=cardRect(i),w=Math.round(Math.min(104,g.w*.38)),h=Math.round(w*g.h/g.w),c=document.createElement('canvas');c.width=w*2;c.height=h*2;c.className='drag-ghost';c.style.width=w+'px';c.style.height=h+'px';c.getContext('2d').drawImage(cv,g.x,g.y,g.w,g.h,0,0,c.width,c.height);document.body.append(c);return c;}
function moveGhost(x,y){const g=dragSwap.ghost;if(g){g.style.left=(x-g.offsetWidth/2)+'px';g.style.top=(dragSwap.touch?y-g.offsetHeight-28:y-g.offsetHeight*.6)+'px';}}
function markDrop(j){const bs=[...$('editTargets').children];bs.forEach((b,k)=>{b.classList.toggle('drop-target',k===j&&j!==dragSwap.from);b.classList.toggle('drag-source',k===dragSwap.from);});dragSwap.over=j;}
function startSlotDrag(i,x,y){dragSwap.active=true;dragSwap.from=i;dragSwap.ghost=dragGhost(i);moveGhost(x,y);markDrop(i);document.body.classList.add('slot-dragging');try{navigator.vibrate&&navigator.vibrate(12);}catch(e){}}
function endSlotDrag(commit){clearTimeout(dragSwap.timer);const was=dragSwap.active,from=dragSwap.from,to=dragSwap.over;
 if(dragSwap.ghost)dragSwap.ghost.remove();dragSwap.ghost=null;document.body.classList.remove('slot-dragging');[...$('editTargets').children].forEach(b=>b.classList.remove('drop-target','drag-source'));
 dragSwap.active=false;dragSwap.from=-1;dragSwap.over=-1;dragSwap.id=null;
 if(was){dragSwap.suppress=true;setTimeout(()=>{dragSwap.suppress=false},350);if(commit&&to>=0&&to!==from)openDropMenu(from,to,dragSwap.lx,dragSwap.ly);}}
// v1.7: after a drop, choose 交換位置 (or 移到這格 for an empty card) / 複製到這格 / 取消. A copy duplicates picture, crop and name.
var dropMenu=null;
function closeDropMenu(){if(!dropMenu)return;dropMenu.el.remove();document.removeEventListener('pointerdown',dropMenu.outside,true);document.removeEventListener('keydown',dropMenu.key,true);[...$('editTargets').children].forEach(b=>b.classList.remove('drop-target','drag-source'));dropMenu=null;}
function openDropMenu(from,to,x,y){closeDropMenu();const bs=[...$('editTargets').children];bs[from]&&bs[from].classList.add('drag-source');bs[to]&&bs[to].classList.add('drop-target');
 const el=document.createElement('div');el.className='drop-menu';el.setAttribute('role','menu');const empty=!slotFilled(to);
 const item=(label,fn,cls)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.textContent=label;if(cls)b.className=cls;b.onclick=e=>{e.stopPropagation();closeDropMenu();fn&&fn();};el.append(b);return b;};
 const first=item(empty?'移到這格':'交換位置',()=>{const t=slots[from];slots[from]=slots[to];slots[to]=t;draw();});
 item('複製到這格',()=>{const a=slots[from];slots[to]={src:a.src,name:a.name,zoom:a.zoom,px:a.px,py:a.py};draw();});
 item('取消',null,'ghost');
 document.body.append(el);const w=el.offsetWidth,h=el.offsetHeight,vw=innerWidth,vh=innerHeight;el.style.left=Math.max(8,Math.min(vw-w-8,x-w/2))+'px';el.style.top=Math.max(8,Math.min(vh-h-8,y+14))+'px';
 const outside=e=>{if(!el.contains(e.target)){e.stopPropagation();e.preventDefault();closeDropMenu();}},key=e=>{if(e.key==='Escape'){e.preventDefault();closeDropMenu();}};
 dropMenu={el,outside,key};setTimeout(()=>{if(dropMenu&&dropMenu.el===el){document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key,true);}},0);first.focus({preventScroll:true});}
function wireSlotDrag(b,i){
 b.addEventListener('pointerdown',e=>{dragSwap.suppress=false;if(e.button!==0||!slotFilled(i))return;dragSwap.id=e.pointerId;dragSwap.touch=e.pointerType==='touch';dragSwap.sx=e.clientX;dragSwap.sy=e.clientY;dragSwap.from=i;
  if(e.pointerType==='touch'){clearTimeout(dragSwap.timer);dragSwap.timer=setTimeout(()=>{if(dragSwap.id===e.pointerId){try{b.setPointerCapture(e.pointerId)}catch(_){}startSlotDrag(i,dragSwap.sx,dragSwap.sy);}},400);}});
 b.addEventListener('pointermove',e=>{if(dragSwap.id!==e.pointerId)return;const d=Math.hypot(e.clientX-dragSwap.sx,e.clientY-dragSwap.sy);
  if(!dragSwap.active){if(e.pointerType==='touch'){if(d>10){clearTimeout(dragSwap.timer);dragSwap.id=null;}return;}if(d>6){try{b.setPointerCapture(e.pointerId)}catch(_){}startSlotDrag(i,e.clientX,e.clientY);}else return;}
  e.preventDefault();dragSwap.lx=e.clientX;dragSwap.ly=e.clientY;moveGhost(e.clientX,e.clientY);markDrop(slotAt(e.clientX,e.clientY));});
 b.addEventListener('pointerup',e=>{if(dragSwap.id!==e.pointerId)return;if(dragSwap.active){e.preventDefault();endSlotDrag(true);}else{clearTimeout(dragSwap.timer);dragSwap.id=null;}});
 b.addEventListener('pointercancel',()=>{clearTimeout(dragSwap.timer);if(dragSwap.active)endSlotDrag(false);dragSwap.id=null;});
 b.addEventListener('touchmove',e=>{if(dragSwap.active)e.preventDefault();},{passive:false});
 b.addEventListener('contextmenu',e=>{if(dragSwap.active||dragSwap.id!==null)e.preventDefault();});
 b.addEventListener('dragstart',e=>e.preventDefault());}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dragSwap.active)endSlotDrag(false);});
function syncEditTargets(){const r=cv.getBoundingClientRect(),wr=$('artWrap').getBoundingClientRect(),scale=Math.min(r.width/cv.width,r.height/cv.height);const ox=r.left-wr.left+(r.width-cv.width*scale)/2,oy=r.top-wr.top+(r.height-cv.height*scale)/2;for(const [i,b] of [...$('editTargets').children].entries()){const g=cardRect(i);Object.assign(b.style,{left:(ox+g.x*scale)+'px',top:(oy+g.y*scale)+'px',width:g.w*scale+'px',height:g.h*scale+'px'});b.setAttribute('aria-label','編輯第'+(i+1)+'格：'+(i===5?custom||cats[i]:cats[i]));}}
function drawCropPreview(){const c=$('cropPreview'),g=cardRect(active),s=slots[active];if(!s)return;c.width=Math.round(g.iw*2);c.height=Math.round(g.ih*2);const o=c.getContext('2d');o.fillStyle=colors[4];o.fillRect(0,0,c.width,c.height);const im=getImg(s.src);if(im){let z=Math.max(c.width/im.width,c.height/im.height)*s.zoom,iw=im.width*z,ih=im.height*z;o.drawImage(im,(c.width-iw)*(s.px+1)/2,(c.height-ih)*(s.py+1)/2,iw,ih)}else{o.fillStyle=contrast(colors[4]);o.font='28px system-ui';o.textAlign='center';o.textBaseline='middle';o.fillText('尚未上傳圖片',c.width/2,c.height/2);}}
for(let i=0;i<6;i++){const b=document.createElement('button');b.type='button';b.innerHTML='<span aria-hidden="true">編輯</span>';b.onclick=()=>{if(dragSwap.suppress)return;edit(i)};wireSlotDrag(b,i);$('editTargets').append(b)}
var platformBtn=document.createElement('button');platformBtn.type='button';platformBtn.className='title-target';platformBtn.title='點選修改';platformBtn.onclick=()=>openPlatformEdit();
var platformInput=document.createElement('input');platformInput.className='platform-input';platformInput.maxLength=12;platformInput.hidden=true;platformInput.setAttribute('aria-label','標題中的平台名稱');platformInput.autocomplete='off';platformInput.spellcheck=false;
$('artWrap').append(platformBtn,platformInput);let platformBefore='';
function previewGeom(){const r=cv.getBoundingClientRect(),wr=$('artWrap').getBoundingClientRect(),scale=Math.min(r.width/cv.width,r.height/cv.height);return{scale,ox:r.left-wr.left+(r.width-cv.width*scale)/2,oy:r.top-wr.top+(r.height-cv.height*scale)/2};}
function syncPlatformTarget(){if(!platformBtn||!platformInput)return;const b=platformBox;if(!b){platformBtn.hidden=true;return;}const {scale,ox,oy}=previewGeom();const pos={left:(ox+b.x*scale)+'px',top:(oy+b.y*scale)+'px',height:b.h*scale+'px'};platformBtn.hidden=!platformInput.hidden;Object.assign(platformBtn.style,pos,{width:b.w*scale+'px'});platformBtn.setAttribute('aria-label','修改標題中的平台名稱：'+platform);Object.assign(platformInput.style,pos,{width:Math.max(b.w,b.size*5)*scale+'px',font:`${b.weight} ${b.size*scale}px ${b.family}`,lineHeight:b.h*scale+'px',caretColor:b.ink});}
function openPlatformEdit(){platformBefore=platform;platformInput.value=platform;platformInput.hidden=false;syncPlatformTarget();platformInput.focus();platformInput.select();}
function closePlatformEdit(keep){if(platformInput.hidden)return;platform=keep?(platformInput.value.trim()||PLATFORM_DEFAULT):platformBefore;platformInput.hidden=true;draw();}
platformInput.oninput=()=>{platform=cleanInput(platformInput).replace(/^\s+/,'');draw();};
platformInput.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();platformInput.blur();}else if(e.key==='Escape'){e.preventDefault();closePlatformEdit(false);}};
platformInput.onblur=()=>closePlatformEdit(true);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{syncEditTargets();syncPlatformTarget();}).observe(cv);window.addEventListener('resize',()=>{syncEditTargets();syncPlatformTarget();});
cv.onclick=e=>{const r=cv.getBoundingClientRect(),scale=Math.min(r.width/cv.width,r.height/cv.height),x=(e.clientX-r.left-(r.width-cv.width*scale)/2)/scale,y=(e.clientY-r.top-(r.height-cv.height*scale)/2)/scale;for(let i=0;i<6;i++){const g=cardRect(i);if(x>=g.x&&x<=g.x+g.w&&y>=g.y&&y<=g.y+g.h){edit(i);break}}};document.querySelectorAll('#themes [data-theme]').forEach(b=>b.onclick=()=>{themeColors[theme]=colors.slice();theme=b.dataset.theme;if(theme==='album')ensureAlbumHand();colors=themeColors[theme].slice();controls();draw()});function applyEditionText(){const E=ED(),site='我推。'+E.suffix;document.title=site;const h=document.querySelector('h1 span');if(h)h.textContent=site;
 const set=(id,t)=>{const el=$(id);if(el)el.textContent=t;};set('questionLabel',E.qLabel);set('nameLabel',E.nameLabel);$('answer').placeholder=E.qHint;$('answer').setAttribute('aria-label',E.qLabel+'回答');
 document.querySelectorAll('#editions [data-edition]').forEach(b=>{const on=b.dataset.edition===edition;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});}
let editionBusy=false;
async function switchEdition(e){if(e===edition||editionBusy||!EDITIONS[e])return;editionBusy=true;
 try{clearTimeout(draftTimer);if(draftReady){try{await saveDraft();}catch(_){}}
  edition=e;try{localStorage.setItem('recap-edition',e)}catch(_){}
  cats=ED().cats.slice();qs=ED().qs.slice();draftReady=false;reset(false);fillQuestions();applyEditionText();
  await restoreDraft();fillQuestions();controls();draw();}
 finally{editionBusy=false;}}
function fillQuestions(){const sel=$('question');sel.innerHTML='';qs.forEach(q=>{let o=document.createElement('option');o.textContent=q;sel.append(o)});if(!qs.includes(question))question=qs[0];sel.value=question;}fillQuestions();applyEditionText();$('editions').addEventListener('click',ev=>{const b=ev.target.closest('[data-edition]');if(b)switchEdition(b.dataset.edition);});$('author').oninput=()=>{author=cleanInput($('author'));draw();queueAlbumHand()};$('answer').oninput=()=>{answer=cleanInput($('answer'),true);draw();queueAlbumHand()};$('question').onchange=()=>{question=$('question').value;draw()};$('save').onclick=async()=>{if(theme==='album'&&!(await ensureAlbumHand())){if(!(await askUser('仙人掌明體載入失敗，目前使用宋體替代。仍要下載嗎？')))return;}editCues=false;try{draw();await document.fonts.ready;draw();cv.toBlob(b=>{saveFile(b,YEAR+'-'+ED().file+'-'+format.replace(':','x')+'.png')},'image/png');}finally{editCues=true;draw();}};reset(false);$('initStatus').hidden=true;
document.querySelectorAll('[data-format]').forEach(b=>b.onclick=()=>{format=b.dataset.format;cv.height=tall()?1920:1350;document.querySelectorAll('[data-format]').forEach(a=>{const on=a.dataset.format===format;a.classList.toggle('active',on);a.setAttribute('aria-pressed',String(on))});$('formatNote').textContent=format+' · 1080 × '+cv.height;draw();syncEditTargets();requestAnimationFrame(syncEditTargets)});
function refreshAwardFonts(){
  const families=[...document.fonts];const has=(n)=>families.some(f=>f.family.replace(/['"]/g,'')===n&&f.status==='loaded');
  
  draw();
}
document.fonts.addEventListener('loadingdone',refreshAwardFonts);
document.fonts.ready.then(refreshAwardFonts);
const fontLink=document.createElement('link');fontLink.rel='stylesheet';fontLink.href='https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;600;700&display=swap';fontLink.onload=()=>Promise.allSettled([document.fonts.load('700 58px "Noto Serif TC"','卿卿我我年度角色總結'),document.fonts.load('600 26px "Noto Serif TC"','填表人'),document.fonts.load('400 32px "Noto Serif TC"',answer)]).then(refreshAwardFonts);fontLink.onerror=refreshAwardFonts;document.head.append(fontLink);
/* V0.13: animation snapshots share the static Canvas renderer, but play in a separate dialog. */
const ANIM_TIMING=Object.freeze({intro:1.8,zoom:.55,pause:.8,reveal:.65,hold:2.7,return:.45,empty:.8,questionDelay:1.5,questionReveal:.8,questionHold:3.2,complete:3.0,endingFade:1.35,endingHold:3.6});
const animCanvas=$('animationArt'), animCtx=animCanvas.getContext('2d');
let anim=null,animRAF=0,animPreparing=false;
function newSurface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;
 // V0.29: detached canvases have no language, so the generic 'serif' fallback resolved to a different face than the
 // on-page canvas (lang zh-Hant). Match the document language so animation layers equal the static artwork.
 try{const x=c.getContext('2d');if('lang' in x)x.lang=document.documentElement.lang||'zh-Hant';}catch(e){}
 return c;}
function snapshot(pass,bounds,scale=1){
 if(scale!==1&&bounds)return snapshotHi(pass,bounds,scale);
 const c=newSurface(cv.width,cv.height),old=ctx,oldPass=renderPass,oldQ=question,oldA=answer;
 try{ctx=c.getContext('2d');renderPass=pass;
   if(pass&&pass.type==='question'&&pass.masked){question=ED().maskQ;answer=ED().maskA;}
   drawArtwork();
 }finally{ctx=old;renderPass=oldPass;question=oldQ;answer=oldA;}
 if(!bounds)return c;
 const {x,y,w,h}=bounds,out=newSurface(w,h);out.getContext('2d').drawImage(c,x,y,w,h,0,0,w,h);c.width=c.height=1;return out;
}
// V0.29: sharp zoom. Draw only the card region at the zoom factor, so the centred close-up is not an upscaled bitmap.
function snapshotHi(pass,b,k){
 const c=newSurface(Math.ceil(b.w*k),Math.ceil(b.h*k)),old=ctx,oldPass=renderPass,oldQ=question,oldA=answer,oldRS=RS;
 try{ctx=c.getContext('2d');ctx.setTransform(k,0,0,k,-b.x*k,-b.y*k);renderPass=pass;RS=k;
   if(pass&&pass.type==='question'&&pass.masked){question=ED().maskQ;answer=ED().maskA;}
   drawArtwork();
 }finally{ctx=old;renderPass=oldPass;question=oldQ;answer=oldA;RS=oldRS;}
 return c;
}
function zoomScale(b,H){return Math.min(780/b.w,(H*.66)/b.h);}
function cardBounds(i){const g=cardRect(i);if(theme==='album')return{x:g.x-22,y:g.y-20,w:g.w+48,h:g.h+130};return{x:g.x-6,y:g.y-4,w:g.w+14,h:g.h+(theme==='awards'?73:90)+4};}
function questionBounds(){if(theme==='album')return{x:0,y:tall()?1420:1025,w:1080,h:tall()?375:310};return{x:46,y:tall()?1405:(theme==='awards'?1005:1068),w:988,h:tall()?343:(theme==='awards'?280:220)};}
// V0.31: album ending A「便條封底」. The postmark is a separate layer, stamped on last (see ENDING_STAMP).
function albumEndingFrame(H,draw){const cy=H*.49,k=H>1500?1.06:1,oRS=RS;ctx.save();ctx.translate(540,cy);ctx.scale(k,k);ctx.translate(-540,-cy);RS=oRS*k;try{draw(cy);}finally{ctx.restore();RS=oRS;}}
function drawAlbumEnding(H){const [bg,frame,fg,tag,mask,paper]=colors;drawAlbumBaseDecor(H);albumEndingFrame(H,cy=>{
 ctx.save();ctx.translate(540,cy-30);ctx.rotate(-.025);albumAsset('noteRich',-440,-225,880,450,paper,22);ctx.restore();
 ctx.save();ctx.translate(152,cy-238);ctx.rotate(-.12);albumAsset('noteTape',-70,-37,140,74,mix(bg,fg,.22),9);ctx.restore();
 ctx.save();ctx.font=`400 17px ${AWARD_LATIN}`;ctx.fillStyle=fg;let x=196;for(const ch of 'ANNUAL MEMORIES'){ctx.fillText(ch,x,cy-150);x+=ctx.measureText(ch).width+5;}ctx.restore();
 line(196,cy-132,250,rgba(fg,.55));
 awardText('今年很幸福，',196,cy-36,66,fg,640,'left',700);awardText('明年也會的！',196,cy+56,66,fg,640,'left',700);
 awardText(YEAR+'  —  '+(YEAR+1),198,cy+122,26,rgba(fg,.8),400,'left',400,AWARD_LATIN);
 albumAsset('flower',812,cy-20,196,289,null,11);albumAsset('flowerTape',846,cy+214,118,47,null,6);});}
function drawAlbumEndingStamp(H){albumEndingFrame(H,cy=>{ctx.save();ctx.globalAlpha=.47;albumAsset('stamp',700,cy-222,200,95);ctx.restore();});}
function albumEndingStampCenter(H){const cy=H*.49,k=H>1500?1.06:1;return{x:540+(800-540)*k,y:cy+(-174.5)*k};}
const ENDING_STAMP=Object.freeze({delay:1.0,press:.35,from:1.18});
function snapshotEnding(){
 const c=newSurface(cv.width,cv.height),old=ctx;const [bg,base,fg,tag]=colors;const H=cv.height;
 try{ctx=c.getContext('2d');rect(0,0,1080,H,bg);
  if(theme==='awards'){
   const params=materialParams();const g=ctx.createLinearGradient(0,0,1080,H);g.addColorStop(0,mix(bg,'#000000',.22));g.addColorStop(.56,bg);g.addColorStop(1,mix(bg,'#0e0e0e',.08));rect(0,0,1080,H,g);drawAwardsDecor(base,bg);
   drawBeam(138,-20,250,585,52,295,base,.34*params.light/100+.06);drawBeam(920,-16,810,560,44,235,base,.18*params.light/100+.03);
   const y=H*.48;star(540,y-180,20,base);fadeLine(300,y-180,208,base);fadeLine(572,y-180,208,base);
   awardText('今年很幸福，',540,y,67,titleFill(fg,190,y-75,700,95,params.shine,24),860,'center',700);
   awardText('明年也會的！',540,y+100,67,titleFill(fg,190,y+25,700,95,params.shine,24),860,'center',700);
   fadeLine(350,y+158,380,base);awardText(YEAR+'  —  '+(YEAR+1),540,y+228,27,mix(fg,'#ffffff',.35),700,'center',400,AWARD_LATIN);
  }else{
   drawAlbumEnding(H);
  }
 }finally{ctx=old;}return c;
}
function snapshotLayer(fn){const c=newSurface(cv.width,cv.height),old=ctx;try{ctx=c.getContext('2d');fn(cv.height);}finally{ctx=old;}return c;}
function buildAnimation(){
 const timing=ANIM_TIMING;const cards=[];let end=timing.intro;
 for(let i=0;i<6;i++){
   const bounds=cardBounds(i),empty=!slots[i].src&&!slots[i].name.trim(),duration=empty?timing.empty:timing.zoom+timing.pause+timing.reveal+timing.hold+timing.return;
   const k=empty?1:Math.min(3,Math.ceil(zoomScale(bounds,cv.height)*10)/10);
   cards.push({i,bounds,empty,start:end,end:end+duration,label:i===5?custom||cats[i]:cats[i],open:snapshot({type:'card',index:i,masked:false},bounds),closed:snapshot({type:'card',index:i,masked:true},bounds),
     openHi:k>1?snapshot({type:'card',index:i,masked:false},bounds,k):null,closedHi:k>1?snapshot({type:'card',index:i,masked:true},bounds,k):null});end+=duration;
 }
 const qb=questionBounds(),full=newSurface(cv.width,cv.height);full.getContext('2d').drawImage(cv,0,0);
 const questionStart=end+timing.questionDelay,completeStart=questionStart+timing.questionReveal+timing.questionHold,endingStart=completeStart+timing.complete,duration=endingStart+timing.endingFade+timing.endingHold;
 return{cards,base:snapshot({type:'base'}),full,questionOpen:snapshot({type:'question'},qb),questionClosed:snapshot({type:'question',masked:true},qb),qb,ending:snapshotEnding(),endingStamp:theme==='album'?snapshotLayer(drawAlbumEndingStamp):null,questionStart,completeStart,endingStart,duration,time:0,playing:false,last:null};
}
function unit(x){return Math.max(0,Math.min(1,x));}function ease(x){x=unit(x);return x*x*(3-2*x);}
function paintLayer(c,b,alpha=1){if(alpha<=0)return;animCtx.save();animCtx.globalAlpha=unit(alpha);animCtx.drawImage(c,b.x,b.y,b.w,b.h);animCtx.restore();}
// V0.38: album reveal is a 3D card flip around the card's vertical centre (MEMORY back -> photo front), drawn in
// perspective strips. Timing stays ANIM_TIMING.reveal; the page-turn sound is aligned to its start (sound.js).
const turnSurf={a:null};
function turnSurface(key,w,h){let c=turnSurf[key];if(!c){c=turnSurf[key]=document.createElement('canvas');}if(c.width!==w||c.height!==h){c.width=w;c.height=h;}const o=c.getContext('2d');o.setTransform(1,0,0,1,0,0);o.clearRect(0,0,w,h);return c;}
// Draw `src` into animCtx as a plane rotated by phi about a vertical axis at axisFrac of its width; shade darkens towards edge-on.
function drawTurnedPlane(src,b,axisFrac,phi,shade){
 const W=Math.ceil(b.w),H=Math.ceil(b.h),surf=turnSurface('a',W,H),o=surf.getContext('2d');
 const N=90,D=b.w*2.4,ax=axisFrac*b.w,c=Math.cos(phi),sn=Math.sin(phi),cy=b.h/2;o.imageSmoothingEnabled=true;o.imageSmoothingQuality='high';
 for(let k=0;k<N;k++){const s0=k/N,s1=(k+1)/N,u0=s0*b.w-ax,u1=s1*b.w-ax;
  const k0=D/(D-u0*sn),k1=D/(D-u1*sn),x0=ax+u0*c*k0,x1=ax+u1*c*k1;if(Math.abs(x1-x0)<.05)continue;
  const sc=(k0+k1)/2,hh=b.h*sc,left=Math.min(x0,x1),wd=Math.abs(x1-x0)+.6;
  o.drawImage(src,s0*src.width,0,(s1-s0)*src.width,src.height,left,cy-hh/2,wd,hh);}
 if(shade>0){o.globalCompositeOperation='source-atop';o.fillStyle='rgba(20,22,24,'+shade+')';o.fillRect(0,0,W,H);o.globalCompositeOperation='source-over';}
 animCtx.drawImage(surf,b.x,b.y);
}
function paintCardFlip(card,b,p,hi){
 const open=hi&&card.openHi||card.open,closed=hi&&card.closedHi||card.closed;
 if(p<=0){paintLayer(closed,b);return;}if(p>=1){paintLayer(open,b);return;}
 const phi=Math.PI*ease(p),axis=(22+140)/b.w0; // card body centre inside the snapshot bounds
 if(phi<Math.PI/2)drawTurnedPlane(closed,b,axis,phi,.28*Math.sin(phi));
 else drawTurnedPlane(open,b,axis,phi-Math.PI,.28*Math.sin(phi));
}
function paintCard(card,b,alpha,hi=false){ // blend the two card images without doubling semi-transparent edges
 const open=hi&&card.openHi||card.open,closed=hi&&card.closedHi||card.closed;
 if(alpha>=1){paintLayer(open,b);return;}if(alpha<=0){paintLayer(closed,b);return;}
 paintLayer(closed,b);paintLayer(open,b,alpha);
}
function renderAnimation(time){
 if(!anim)return;const a=anim,T=ANIM_TIMING,H=animCanvas.height;const t=Math.max(0,Math.min(a.duration,time));a.time=t;let label='開場 · 等待揭曉';
 animCtx.clearRect(0,0,1080,H);
 if(t>=a.endingStart){
   const fadeEnd=a.endingStart+T.endingFade;
   if(t<fadeEnd){
     animCtx.drawImage(a.full,0,0);
     const u=ease((t-a.endingStart)/T.endingFade);
     animCtx.save();animCtx.globalAlpha=u;animCtx.drawImage(a.ending,0,0);animCtx.restore();
     label='片尾轉場 · 慢慢迎接幸福';
   }else{
     animCtx.drawImage(a.ending,0,0);
     label='獨立祝福片尾';
     if(a.endingStamp){const S=ENDING_STAMP,u=(t-fadeEnd-S.delay)/S.press;if(u>0){const e=ease(u),k=S.from+(1-S.from)*e,c=albumEndingStampCenter(H);
       animCtx.save();animCtx.globalAlpha=unit(e);animCtx.translate(c.x,c.y);animCtx.scale(k,k);animCtx.translate(-c.x,-c.y);animCtx.drawImage(a.endingStamp,0,0);animCtx.restore();
       label=u<1?'片尾 · 蓋上郵戳':'獨立祝福片尾';}}
   }
 }
 else if(t>=a.completeStart){animCtx.drawImage(a.full,0,0);label='完整年度總結 · 幸福停留';}
 else{
   animCtx.drawImage(a.base,0,0);let activeCard=null;
   for(const c of a.cards){
     if(t>=c.end)paintLayer(c.open,c.bounds);
     else if(t<c.start)paintLayer(c.closed,c.bounds);
     else if(c.empty){paintCard(c,c.bounds,ease((t-c.start)/T.empty));label=(c.i+1)+'/6 · 留給未來的心動';}
     else activeCard=c;
   }
   if(t>=a.questionStart){
     const u=ease((t-a.questionStart)/T.questionReveal);
     if(u>=1)animCtx.drawImage(a.full,0,0);else{paintLayer(a.questionClosed,a.qb,1-u);paintLayer(a.questionOpen,a.qb,u);}label=ED().maskQ;
   }
   else paintLayer(a.questionClosed,a.qb);
   if(activeCard){
     const c=activeCard,dt=t-c.start,revealStart=T.zoom+T.pause,returnAt=revealStart+T.reveal+T.hold;const z=dt<T.zoom?ease(dt/T.zoom):dt>=returnAt?1-ease((dt-returnAt)/T.return):1;const reveal=ease((dt-revealStart)/T.reveal);const b=c.bounds;
     const scale=zoomScale(b,H),w=b.w*(1+(scale-1)*z),h=b.h*(1+(scale-1)*z);
     const centerX=(b.x+b.w/2)*(1-z)+540*z,centerY=(b.y+b.h/2)*(1-z)+H*.49*z;
     animCtx.fillStyle='rgba(10,12,16,'+(.60*z)+')';animCtx.fillRect(0,0,1080,H);
     animCtx.save();animCtx.imageSmoothingEnabled=true;animCtx.imageSmoothingQuality='high';if(theme==='album')paintCardFlip(c,{x:centerX-w/2,y:centerY-h/2,w,h,w0:b.w},unit((dt-revealStart)/T.reveal),z>0);else paintCard(c,{x:centerX-w/2,y:centerY-h/2,w,h},reveal,z>0);animCtx.restore();
     label=(c.i+1)+'/6 · '+c.label+' · '+(dt<T.zoom?'浮出':dt<revealStart?'停留':dt<revealStart+T.reveal?'揭曉':dt<returnAt?'展示':'歸位');
   }else if(t<a.questionStart && t>=a.questionStart-T.questionDelay){
     animCtx.drawImage(a.base,0,0);
     for(const c of a.cards){if(t>=c.end)paintLayer(c.open,c.bounds)}
     paintLayer(a.questionClosed,a.qb);
     label='六張揭曉完成 · 準備進入問答';
   }
 }
 $('animationStage').textContent=label;$('animationClock').textContent=t.toFixed(1)+' / '+a.duration.toFixed(1)+' 秒';$('animationSeek').value=String(t);
}
// V0.32: sound. When sound is on the animation clock follows the audio clock, so picture and sound stay in sync.
let soundOn=true;
function syncSoundButton(){const b=$('animationSound');if(!b)return;b.textContent=soundOn?'音效：開':'音效：關';b.setAttribute('aria-pressed',String(soundOn));}
function stopAnimation(){cancelAnimationFrame(animRAF);animRAF=0;if(window.RecapSound)RecapSound.stop();if(anim){anim.playing=false;anim.last=null;anim.clock=null;}$('animationPlay').textContent='播放';}
function animationTick(now){if(!anim||!anim.playing)return;if(anim.clock){const k=anim.clock;renderAnimation(k.offset+Math.max(0,k.ac.currentTime-k.at));}else{if(anim.last===null)anim.last=now;const dt=Math.min(.15,Math.max(0,(now-anim.last)/1000));anim.last=now;renderAnimation(anim.time+dt);}if(anim.time>=anim.duration){stopAnimation();return;}animRAF=requestAnimationFrame(animationTick);}
function playAnimation(){if(!anim||anim.playing)return;if(anim.time>=anim.duration)renderAnimation(0);anim.playing=true;anim.last=null;anim.clock=soundOn&&anim.soundtrack&&window.RecapSound?RecapSound.play(anim.soundtrack.buffer,anim.time):null;$('animationPlay').textContent='暫停';animRAF=requestAnimationFrame(animationTick);}
// V0.44: draft autosave in IndexedDB (images, text, theme, palettes, format, crops). Stays on this device/browser only.
var DRAFT_DB='recap-draft',DRAFT_STORE='draft',draftReady=false,draftTimer=0; // var: draw() runs before this line during start-up
function draftStatus(msg){const e=$('draftStatus');if(e)e.textContent=msg;}
function draftDb(){return new Promise((ok,fail)=>{let rq;try{rq=indexedDB.open(DRAFT_DB,1);}catch(e){fail(e);return;}rq.onupgradeneeded=()=>rq.result.createObjectStore(DRAFT_STORE);rq.onsuccess=()=>ok(rq.result);rq.onerror=()=>fail(rq.error);rq.onblocked=()=>fail(new Error('blocked'));});}
async function draftTx(mode,fn){const db=await draftDb();try{return await new Promise((ok,fail)=>{const tx=db.transaction(DRAFT_STORE,mode),rq=fn(tx.objectStore(DRAFT_STORE));tx.oncomplete=()=>ok(rq&&rq.result);tx.onerror=tx.onabort=()=>fail(tx.error);});}finally{db.close();}}
function draftSnapshot(){return{v:1,savedAt:Date.now(),theme,format,awardIndex,albumIndex,author,answer,question,custom,platform,pattern:AWARDS_DECOR,slots:slots.map(s=>({src:s.src,name:s.name,zoom:s.zoom,px:s.px,py:s.py}))};}
function draftKey(){return edition==='commission'?'commission':'current';}
function queueDraftSave(){if(!draftReady)return;clearTimeout(draftTimer);draftTimer=setTimeout(saveDraft,700);}
async function saveDraft(){try{await draftTx('readwrite',st=>st.put(draftSnapshot(),draftKey()));const d=new Date();draftStatus('草稿已自動保存在這台裝置（'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+'）。');}catch(e){draftStatus('這個瀏覽器目前無法保存草稿（例如無痕模式或空間不足），離開頁面後內容不會保留。');}}
async function deleteDraft(){clearTimeout(draftTimer);try{await draftTx('readwrite',st=>st.delete(draftKey()));}catch(e){}}
async function restoreDraft(){let d=null;try{d=await withTimeout(draftTx('readonly',st=>st.get(draftKey())),4000,null);}catch(e){}
 try{if(d&&d.v===1&&Array.isArray(d.slots)&&d.slots.length===6){
  slots=d.slots.map(s=>({src:typeof s.src==='string'?s.src:'',name:cleanText(s.name),zoom:Math.min(3,Math.max(1,+s.zoom||1)),px:Math.min(1,Math.max(-1,+s.px||0)),py:Math.min(1,Math.max(-1,+s.py||0))}));
  author=cleanText(d.author);answer=cleanText(d.answer,true);custom=cleanText(d.custom);platform=cleanText(d.platform).trim().slice(0,12)||PLATFORM_DEFAULT;if(typeof d.pattern==='string'&&AWARD_PATTERNS.includes(d.pattern)&&!/[?&]decor=/.test(location.search))AWARDS_DECOR=d.pattern;question=qs.includes(d.question)?d.question:qs[0];
  awardIndex=d.awardIndex>=0&&d.awardIndex<8?d.awardIndex|0:2;albumIndex=d.albumIndex>=0&&d.albumIndex<8?d.albumIndex|0:0;
  themeColors.awards=palettes.awards[awardIndex].slice(1);themeColors.album=palettes.album[albumIndex].slice(1);colors=themeColors[theme].slice();
  const tb=document.querySelector('#themes [data-theme="'+(d.theme==='album'?'album':'awards')+'"]');if(tb)tb.click();
  const fb=document.querySelector('[data-format="'+(d.format==='9:16'?'9:16':'4:5')+'"]');if(fb)fb.click();
  controls();draw();const t=new Date(d.savedAt||Date.now());draftStatus('已還原上次的草稿（'+(t.getMonth()+1)+'/'+t.getDate()+' '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0')+' 保存）。');}
 }catch(e){console.error(e);}
 draftReady=true;}
// V0.40: in-page messages instead of alert()/confirm(), which embedded previews and some in-app browsers block silently.
function withTimeout(p,ms,fallback){return Promise.race([p,new Promise(r=>setTimeout(()=>r(fallback),ms))]);}
function askUser(msg,okOnly=false){return new Promise(res=>{const d=$('messageDialog');$('messageText').textContent=msg;$('messageCancel').hidden=okOnly;
 const done=v=>{d.onclose=null;$('messageOk').onclick=$('messageCancel').onclick=null;if(d.open)d.close();res(v);};
 $('messageOk').onclick=()=>done(true);$('messageCancel').onclick=()=>done(false);d.onclose=()=>done(false);
 try{d.showModal();}catch(e){d.setAttribute('open','');}});}
function tellUser(msg){return askUser(msg,true);}
async function waitPreviewAssets(){let fontNote='';if(theme==='album'&&!(await withTimeout(ensureAlbumHand(),6000,false)))fontNote='仙人掌明體尚未載入，這次預覽先以宋體替代。';const fn=$('animationFontNote');if(fn){fn.textContent=fontNote;fn.hidden=!fontNote;}const jobs=slots.filter(s=>s.src).map(s=>{getImg(s.src);const im=imageCache.get(s.src);return im.decode?im.decode():Promise.resolve();});if(theme==='awards'){jobs.push(img.decode(),PLAQUE_LEAF_B.decode());}else jobs.push(...Object.values(albumImages).map(a=>a.decode()));await withTimeout(Promise.allSettled(jobs),6000);await withTimeout(document.fonts.ready,1600);}
$('startAnimation').onclick=async()=>{if(animPreparing)return;animPreparing=true;if(window.RecapSound)RecapSound.unlock();const btn=$('startAnimation');btn.disabled=true;btn.textContent='準備動畫中…';try{await waitPreviewAssets();stopAnimation();anim=buildAnimation();try{anim.soundtrack=window.RecapSound?await withTimeout(RecapSound.renderSoundtrack(anim,ANIM_TIMING,theme,ENDING_STAMP),10000,null):null;}catch(e){console.error(e);anim.soundtrack=null;}syncSoundButton();syncVolume();buildMixer();animCanvas.width=cv.width;animCanvas.height=cv.height;$('animationSeek').max=String(anim.duration);$('animationDialog').showModal();renderAnimation(0);playAnimation();}catch(e){console.error(e);tellUser('動畫預覽無法啟動。請把下面這行訊息回報給開發者：\n'+(e&&(e.name+': '+e.message)||String(e)));}finally{animPreparing=false;btn.disabled=false;btn.textContent='▶ 動畫預覽';}};
$('animationPlay').onclick=()=>{if(anim&&anim.playing)stopAnimation();else playAnimation();};$('animationReplay').onclick=()=>{if(!anim)return;stopAnimation();renderAnimation(0);playAnimation();};$('animationSeek').oninput=()=>{if(!anim)return;stopAnimation();renderAnimation(Number($('animationSeek').value));};
// V0.39: volume + per-sound mixer. Mixer changes re-render the soundtrack and resume from the current time.
function syncVolume(){const v=Math.round((window.RecapSound?RecapSound.volume():.8)*100);$('soundVolume').value=String(v);$('soundVolumeOut').textContent=v+'%';}
$('soundVolume').oninput=()=>{const v=+$('soundVolume').value;if(window.RecapSound)RecapSound.setVolume(v/100);$('soundVolumeOut').textContent=v+'%';if(!(anim&&anim.playing))queueSoundPreview(previewKind());};
// v1.4: hear a change straight away. Each per-sound slider plays that sound at its new level (at most every 0.3 s while
// dragging, plus once on release); the master slider does the same with the reveal sound when the animation is paused —
// while it plays, the master level already changes live. The full soundtrack still re-renders in the background.
function previewKind(){return 'reveal';}
let previewTimer=0,previewLast=0,previewPending=null,previewJob=0;
function queueSoundPreview(kind){if(!window.RecapSound||!RecapSound.renderSample)return;previewPending=kind;const wait=Math.max(0,300-(performance.now()-previewLast));clearTimeout(previewTimer);previewTimer=setTimeout(runSoundPreview,wait);}
async function runSoundPreview(){const kind=previewPending;if(!kind||!soundOn)return;previewPending=null;previewLast=performance.now();const job=++previewJob;
 try{RecapSound.unlock();const buf=await RecapSound.renderSample(theme,kind);if(job!==previewJob)return;RecapSound.playSample(buf);}catch(e){console.error(e);}}
function fmtDb(v){return (v>0?'+':'')+v.toFixed(0)+' dB';}
function buildMixer(){const box=$('mixerRows');box.textContent='';if(!window.RecapSound)return;
 for(const [kind,label] of RecapSound.MIX_KINDS[theme]){const row=document.createElement('label');row.className='mix-row';
  const name=document.createElement('span');name.textContent=label;const r=document.createElement('input');r.type='range';r.min='-24';r.max='12';r.step='1';r.value=String(RecapSound.mixDb(theme,kind));r.setAttribute('aria-label',label+' 音量');
  const out=document.createElement('output');out.textContent=fmtDb(+r.value);r.oninput=()=>{out.textContent=fmtDb(+r.value);RecapSound.setMix(theme,kind,+r.value);queueSoundRerender();queueSoundPreview(kind);};r.onchange=()=>{queueSoundPreview(kind);};
  row.append(name,r,out);box.append(row);}
 $('mixerExport').hidden=true;}
let mixTimer=0,mixJob=0;
function queueSoundRerender(){clearTimeout(mixTimer);mixTimer=setTimeout(async()=>{if(!anim||!window.RecapSound)return;const job=++mixJob,a=anim,wasPlaying=a.playing;
 try{const st=await RecapSound.renderSoundtrack(a,ANIM_TIMING,theme,ENDING_STAMP);if(job!==mixJob||anim!==a)return;a.soundtrack=st;
  const n=RecapSound.lastNormalize(),note=$('mixerNote');note.hidden=n>=.999;note.textContent=n<.999?'已達音量上限，整段音軌自動降低 '+(-20*Math.log10(n)).toFixed(1)+' dB 以免破音。':'';
  if(wasPlaying&&a.playing){stopAnimation();playAnimation();}}catch(e){console.error(e);}},250);}
$('mixerReset').onclick=()=>{if(!window.RecapSound)return;RecapSound.resetMix(theme);buildMixer();queueSoundRerender();};
$('mixerCopy').onclick=async()=>{if(!window.RecapSound)return;const txt=JSON.stringify(RecapSound.exportMix(),null,1);const ta=$('mixerExport');ta.value=txt;ta.hidden=false;ta.select();
 let ok=false;try{await navigator.clipboard.writeText(txt);ok=true;}catch(e){try{ok=document.execCommand('copy');}catch(e2){}}$('mixerCopy').textContent=ok?'已複製':'請手動複製下方文字';setTimeout(()=>{$('mixerCopy').textContent='複製設定';},1800);};
// Save a generated file. On a normal website this is a plain download; inside a claude.ai preview page direct downloads are
// blocked, so the page's `downloads` capability is used when present. Returns 'saved' | 'declined' | 'failed'.
async function saveFile(blob,name){
 try{const dl=window.claude&&window.claude.use?await withTimeout(window.claude.use('downloads'),3000,null):null;
  if(dl){try{await dl.save({filename:name,data:blob});return 'saved';}catch(e){if(e&&e.code==='declined')return 'declined';console.error(e);}}}catch(e){}
 try{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);return 'saved';}catch(e){return 'failed';}
}
// V0.43: MP4 export (export.js). Frames come from renderAnimation(), audio from the same soundtrack as the preview.
let exporting=false,exportCancel=false,exportUrl='';
function exportStatus(msg){const e=$('exportStatus');e.textContent=msg||'';e.hidden=!msg;}
function setExportUi(on){exporting=on;for(const id of ['animationPlay','animationReplay','animationSeek','animationSound','mixerReset'])$(id).disabled=on;document.querySelectorAll('#mixerRows input').forEach(i=>i.disabled=on);$('exportSound').disabled=on;$('exportMp4').textContent=on?'取消製作':'下載 MP4 影片';}
$('exportMp4').onclick=async()=>{
 if(exporting){exportCancel=true;return;}
 if(!anim)return;const a=anim;stopAnimation();
 if(!window.RecapExport){tellUser('MP4 模組沒有載入，請重新整理網頁再試。');return;}
 const sup=await RecapExport.support(animCanvas.width,animCanvas.height);
 if(!sup.video){tellUser('這個瀏覽器無法在裝置上製作 MP4。\n請改用新版 Chrome、Edge 或 Safari（iPhone／iPad 需 iOS 16.4 以上）；或先下載靜態 PNG。');return;}
 let track=$('exportSound').checked&&a.soundtrack?a.soundtrack.buffer:null;
 if($('exportSound').checked&&!track){if(!(await askUser('音效尚未準備好，要製作無聲影片嗎？')))return;}
 if(track&&!sup.audio){if(!(await askUser('這個瀏覽器無法把聲音編進 MP4，只能製作無聲影片。\n要繼續製作無聲影片嗎？')))return;track=null;}
 const back=a.time;exportCancel=false;setExportUi(true);$('exportLink').hidden=true;exportStatus('製作中 0%');const t0=performance.now();
 try{
  const out=await RecapExport.encode({canvas:animCanvas,duration:a.duration,renderFrame:renderAnimation,soundtrack:track,isCancelled:()=>exportCancel||anim!==a,onProgress:p=>exportStatus('製作中 '+Math.round(p*100)+'%')});
  if(exportUrl)URL.revokeObjectURL(exportUrl);exportUrl=URL.createObjectURL(out.blob);
  const name=YEAR+'-'+ED().file+'-'+format.replace(':','x')+(out.hasAudio?'':'-silent')+'.mp4';
  const link=$('exportLink');link.href=exportUrl;link.download=name;link.hidden=false;
  const saved=await saveFile(out.blob,name);link.onclick=async ev=>{if(window.claude&&window.claude.use){ev.preventDefault();await saveFile(out.blob,name);}};
  exportStatus('完成：'+(out.blob.size/1048576).toFixed(1)+' MB，'+(out.hasAudio?'含音效':'無聲')+'，耗時 '+((performance.now()-t0)/1000).toFixed(0)+' 秒。');
  window.__lastExport=out;
 }catch(e){if(e&&e.code==='cancelled')exportStatus('已取消。');else{console.error(e);exportStatus('');tellUser('MP4 製作失敗。請把下面這行訊息回報給開發者：\n'+(e&&(e.name+': '+e.message)||String(e)));}}
 finally{setExportUi(false);if(anim===a)renderAnimation(back);}
};
$('animationSound').onclick=()=>{soundOn=!soundOn;syncSoundButton();if(anim&&anim.playing){stopAnimation();playAnimation();}};
$('animationClose').onclick=()=>$('animationDialog').close();$('animationDialog').addEventListener('close',()=>{exportCancel=true;exportStatus('');$('exportLink').hidden=true;stopAnimation();anim=null;animCanvas.width=1;animCanvas.height=1;});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&anim&&anim.playing)stopAnimation();});
// V0.45: light/dark look of the maker page (not the artwork). Remembered on this device.
function setLook(m,save){if(m!=='dark')m='light';document.documentElement.setAttribute('data-look',m);const b=$('look');b.dataset.mode=m;const tip=m==='dark'?'切換成淺色':'切換成深色';b.setAttribute('aria-label',tip);b.title=tip;b.setAttribute('aria-pressed',String(m==='dark'));
 const mt=document.querySelector('meta[name="theme-color"]');if(mt)mt.content=m==='dark'?'#151b24':'#f4eff0';if(save){try{localStorage.setItem('recap-look',m);}catch(e){}}}
$('look').onclick=()=>setLook(document.documentElement.getAttribute('data-look')==='dark'?'light':'dark',true);
setLook(document.documentElement.getAttribute('data-look'));
restoreDraft(); // last: every handler and constant above is ready
