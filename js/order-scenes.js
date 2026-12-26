// Order status artwork: local rendered IconScout cards with original vector fallback. Only status enums are accepted.
// Lottie Web lightweight SVG renderer is loaded from this repository when needed.
const C={navy:'#173554',white:'#fffdf3',gold:'#f4bf70',goldDark:'#d99947',goldLight:'#ffe1a4',green:'#72d5b5',greenDark:'#1c856d',sky:'#a4dcff',blue:'#4c99d7',violet:'#c5b5f4',red:'#ffa9a7',ink:'#234663',line:'#d9ebf7'};
const rgb=hex=>{const n=parseInt(hex.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255,1]};
const val=k=>({a:0,k});
const key=(frames)=>({a:1,k:frames.map(([t,s],i)=>({t,s:Array.isArray(s)?s:[s],...(i<frames.length-1?{i:{x:.22,y:1},o:{x:.25,y:.1}}:{})}))});
const fill=c=>({ty:'fl',c:val(rgb(c)),o:val(100),r:1,bm:0,nm:'Fill'});
const stroke=(c,w)=>({ty:'st',c:val(rgb(c)),o:val(100),w:val(w),lc:2,lj:2,bm:0,nm:'Stroke'});
const tr=()=>({ty:'tr',p:val([0,0]),a:val([0,0]),s:val([100,100]),r:val(0),o:val(100),sk:val(0),sa:val(0)});
const group=(shape,c,s,w)=>({ty:'gr',it:[shape,...(c?[fill(c)]:[]),...(s?[stroke(s,w)]:[]),tr()],nm:'Vector'});
const rect=(x,y,w,h,r,c,s,sw)=>group({ty:'rc',p:val([x,y]),s:val([w,h]),r:val(r),d:1},c,s,sw);
const ellipse=(x,y,w,h,c,s,sw)=>group({ty:'el',p:val([x,y]),s:val([w,h]),d:1},c,s,sw);
const path=(v,c,s,w,closed=true)=>group({ty:'sh',ks:val({v,i:v.map(()=>[0,0]),o:v.map(()=>[0,0]),c:closed}),d:1},c,s,w);
let index=0;
const layer=(name,shapes,{p=val([0,0,0]),s=val([100,100,100]),r=val(0),o=val(100),a=val([0,0,0])}={})=>({ddd:0,ind:++index,ty:4,nm:name,sr:1,ks:{o,r,p,a,s},ao:0,shapes:[...shapes].reverse(),ip:0,op:100,st:0,bm:0});
const animatedIn=(x,y,delay=0)=>({p:key([[0,[x,y+14,0]],[delay+17,[x,y-2,0]],[delay+30,[x,y,0]]]),o:key([[0,0],[delay+6,100]]),s:key([[0,[84,84,100]],[delay+20,[105,105,100]],[delay+33,[100,100,100]]])});
const base=[ellipse(150,135,180,15,'#163a53'),rect(150,139,202,5,3,C.sky)];
const box=[path([[-54,-18],[0,-43],[54,-18],[0,7]],C.goldLight),path([[-54,-18],[0,7],[0,58],[-54,30]],C.gold),path([[0,7],[54,-18],[54,30],[0,58]],C.goldDark),path([[-12,-38],[38,-14],[26,-8],[-25,-32]],C.white),path([[26,-8],[38,-14],[38,4],[26,10]],C.white),rect(-28,15,23,13,3,C.white),rect(-28,14,13,2,1,C.ink),rect(-28,18,9,2,1,C.ink)];
const badge=(kind)=>[ellipse(0,0,60,60,kind==='cancel'?C.red:C.green,C.white,2),...(kind==='cancel'?[path([[-11,-11],[11,11]],null,C.navy,6,false),path([[11,-11],[-11,11]],null,C.navy,6,false)]:[path([[-14,0],[-4,10],[15,-11]],null,C.navy,7,false)])];
const clipboard=[rect(0,0,87,108,12,C.white,C.sky,2),rect(0,-53,39,13,6,C.gold),rect(-19,-28,13,13,3,C.greenDark),path([[-23,-28],[-20,-24],[-15,-32]],null,C.white,2.4,false),rect(12,-28,31,5,2,C.ink),rect(-19,-2,13,13,3,C.greenDark),path([[-23,-2],[-20,2],[-15,-6]],null,C.white,2.4,false),rect(12,-2,31,5,2,C.ink),rect(-19,24,13,13,3,C.sky),rect(12,24,31,5,2,C.ink)];
const clock=[ellipse(0,0,52,52,C.gold,C.white,2),ellipse(0,0,4,4,C.navy),path([[0,-14],[0,0],[11,6]],null,C.navy,4,false)];
const truck=[rect(-25,-10,110,67,9,C.white),rect(-23,-10,96,53,7,C.sky),rect(-29,-6,43,31,6,C.blue),path([[-43,-6],[-30,4],[-14,-15]],null,C.white,5,false),path([[30,23],[30,-28],[62,-28],[88,-1],[88,23]],C.gold),path([[45,-19],[61,-19],[75,-2],[45,-2]],C.navy),rect(77,12,17,7,3,C.white),rect(5,23,160,8,3,C.ink),ellipse(-48,27,30,30,C.navy),ellipse(-48,27,14,14,C.sky),ellipse(61,27,30,30,C.navy),ellipse(61,27,14,14,C.sky)];
const shop=[rect(0,11,141,90,7,C.white),rect(0,-30,151,18,5,C.violet),rect(0,-44,123,15,4,C.violet),rect(-42,16,29,41,5,C.blue),rect(29,12,50,51,5,C.navy),rect(29,12,38,41,3,C.sky),rect(0,55,153,7,4,C.gold)];
const confetti=(x,y,c)=>layer('Celebration', [rect(0,0,7,12,2,c)],{p:key([[12,[150,68,0]],[36,[x,y,0]],[67,[x,y+19,0]]]),r:key([[12,0],[45,160],[67,220]]),o:key([[0,0],[14,100],[56,100],[74,0]])});
const statuses=new Set(['UNCONFIRMED','CONFIRMED','READY','OUT_FOR_DELIVERY','COMPLETED','CANCELLED']);
export function sceneData(status){
 if(!statuses.has(status))return null;
 index=0;
 let layers=[];
 if(status==='UNCONFIRMED')layers=[layer('Clock',clock,animatedIn(192,89,10)),layer('Review list',clipboard,animatedIn(137,73))];
 if(status==='CONFIRMED')layers=[layer('Confirmed',badge('check'),animatedIn(207,67,10)),layer('Packed estimate',box,animatedIn(139,78))];
 if(status==='READY')layers=[layer('Ready package',box,{p:key([[0,[179,49,0]],[21,[179,43,0]],[30,[179,51,0]]]),s:val([56,56,100]),o:key([[0,0],[12,100]])}),layer('Shop',shop,animatedIn(133,78))];
 if(status==='OUT_FOR_DELIVERY')layers=[layer('Moving delivery truck',truck,{p:key([[0,[43,92,0]],[23,[104,84,0]],[55,[173,86,0]],[76,[177,86,0]]]),s:val([82,82,100]),o:key([[0,0],[10,100]])}),layer('Motion streaks',[rect(44,87,39,4,2,C.sky),rect(27,100,30,4,2,C.white),rect(58,110,24,4,2,C.sky)],{p:key([[0,[0,0,0]],[55,[-27,0,0]]]),o:key([[0,0],[13,75],[49,45],[67,0]])})];
 if(status==='COMPLETED')layers=[confetti(66,23,C.gold),confetti(231,28,C.sky),confetti(90,9,C.green),confetti(210,12,C.gold),confetti(49,65,C.violet),confetti(250,63,C.white),layer('Completed badge',badge('check'),{p:val([202,62,0]),s:key([[0,[25,25,100]],[22,[128,128,100]],[36,[100,100,100]]]),o:key([[0,0],[12,100]])}),layer('Delivered parcel',box,animatedIn(130,78))];
 if(status==='CANCELLED')layers=[layer('Cancelled',badge('cancel'),animatedIn(202,68,8)),layer('Parcel',box,animatedIn(134,78))];
 layers.push(layer('Ground',base));
 return {v:'5.13.0',fr:36,ip:0,op:100,w:300,h:155,nm:'Vishwakarma original '+status,ddd:0,assets:[],layers};
}
let runtime,active=null,seq=0,current='',container=null;
const media=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
function loadRuntime(){
 if(window.lottie)return Promise.resolve(window.lottie);
 if(!runtime)runtime=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=new URL('../vendor/lottie-light-5.13.0.min.js',import.meta.url).href;s.async=true;
  s.onload=()=>window.lottie?resolve(window.lottie):reject(Error('Unavailable'));s.onerror=reject;document.head.appendChild(s);
 }).catch(e=>{runtime=null;throw e});
 return runtime;
}
// Completed pickup is not a delivery; never show a truck for that order.
export function sceneAsset(status,method){
 const name={UNCONFIRMED:'delivery-time',CONFIRMED:'success-check',READY:'box',OUT_FOR_DELIVERY:'truck-delivery-service',COMPLETED:method==='delivery'?'truck-delivery-done':'success-check'}[status];
 return statuses.has(status)&&name?`../images/order-motion/${name}.webp`:null;
}
export function clearOrderScene(){seq++;current='';if(active){active.destroy();active=null;}if(container){container.hidden=true;container.replaceChildren();}}
export async function showOrderScene(status,host,method){
 if(!host||!statuses.has(status)||!media||media.matches){clearOrderScene();return;}
 const asset=sceneAsset(status,method),key=status+':'+(asset||'original');
 if(current===key&&container===host)return;
 clearOrderScene();container=host;current=key;const rev=seq;
 if(asset){
  const img=document.createElement('img');img.alt='';img.decoding='async';img.width=192;img.height=122;
  img.addEventListener('load',()=>{if(rev===seq&&!media.matches&&host.isConnected){host.hidden=false;}},{once:true});
  img.addEventListener('error',()=>{if(rev===seq){host.replaceChildren();showOriginal(status,host,rev);}},{once:true});
  host.replaceChildren(img);img.src=new URL(asset,import.meta.url).href;return;
 }
 return showOriginal(status,host,rev);
}
async function showOriginal(status,host,rev){
 try{
  const lib=await loadRuntime();if(rev!==seq||media.matches||!host.isConnected)return;
  host.hidden=false;active=lib.loadAnimation({container:host,renderer:'svg',loop:false,autoplay:true,animationData:sceneData(status),rendererSettings:{preserveAspectRatio:'xMidYMid meet',progressiveLoad:false}});
  active.addEventListener('data_failed',()=>{if(rev===seq)clearOrderScene()});
 }catch{if(rev===seq)clearOrderScene()}
}
media?.addEventListener?.('change',()=>{if(media.matches)clearOrderScene()});
