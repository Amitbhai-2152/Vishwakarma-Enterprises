import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('track.html'),source=read('js/order-tracking.js').replace(/^import .*;$/gm,'');
class Node{
 constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.hidden=false;this.disabled=false;this.className='';this.value='';this.classList={add(){},remove(){}};this.events={};this._text='';}
 set textContent(v){this._text=String(v);this.children=[];}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
 append(...nodes){this.children.push(...nodes);}
 appendChild(n){this.append(n);return n;}
 setAttribute(k,v){this.attributes[k]=v;}
 addEventListener(k,fn){this.events[k]=fn;}
 querySelector(sel){if(!this.sub)this.sub={};return this.sub[sel]??=(this.children.find(n=>n.tagName===sel)||new Node(sel));}
}
const nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Node()]));
const document={documentElement:{lang:'hi'},getElementById:id=>nodes[id],querySelectorAll:()=>[],createElement:t=>new Node(t),hidden:false,events:{},addEventListener(k,fn){this.events[k]=fn;}};
const token='a'.repeat(64),reference='VE-ABCDEFGH',at='2026-12-22T09:00:00.000Z',expiry='2027-03-22T00:00:00.000Z';
const storage={getItem:()=>null,setItem(){}};
const locator={hash:'',assign(v){this.href=v;}};
const events={},navigator={onLine:true};
let mode='UNCONFIRMED',method='delivery',calls=0,entries=[];
const record=()=>{const stages=['UNCONFIRMED','CONFIRMED',method==='pickup'?'READY':'OUT_FOR_DELIVERY','COMPLETED'];const milestones=mode==='CANCELLED'?[{status:'UNCONFIRMED',at},{status:'CANCELLED',at}]:stages.slice(0,stages.indexOf(mode)+1).map(status=>({status,at}));return {order:{reference,method,status:mode,registeredAt:at,updatedAt:at,milestones,confirmed:['UNCONFIRMED','CANCELLED'].includes(mode)?null:{itemsPaise:50000,deliveryPaise:3000,totalPaise:53000}}};};
const store={list:()=>entries,read:()=>null,async lookup(){calls++;if(mode==='ERROR'||mode==='INVALID')throw Object.assign(Error(mode),{code:mode==='INVALID'?'UNAVAILABLE':'RETRY'});return record();}};
const context={document,window:{addEventListener(k,fn){events[k]=fn;}},navigator,location:locator,localStorage:storage,trackingEnabled:()=>true,createTrackingStore:()=>store,createTransport:()=>null,validToken:v=>v===token,trackingLink:v=>'#'+v,savedListLink:()=> 'track.html',showOrderScene(){},clearOrderScene(){},createOrderPilot:()=>({update(){}}),matchMedia:()=>({matches:true}),setTimeout:()=>1,clearTimeout(){},Date,Intl};
vm.runInNewContext(source,context);
assert.equal(calls,0);assert.match(nodes['saved-list'].textContent,/अभी कोई ऑर्डर नहीं/);
entries=[{reference,token,state:'ready',createdAt:Date.now(),expiresAt:expiry}];events.storage({key:'ve-order-tracking-v1:'+reference});assert.equal(calls,0);assert.match(nodes['saved-list'].textContent,/VE-ABCDEFGH/);assert.match(nodes['saved-list'].textContent,/स्थिति देखें/);
locator.hash='#'+token;events.hashchange();await new Promise(setImmediate);assert.equal(nodes.workspace.dataset.status,'UNCONFIRMED');assert.equal(nodes.timeline.children.length,4);assert.deepEqual(nodes.journeyMeter.children.map(s=>s.dataset.state),['current','pending','pending','pending']);assert.match(nodes.nextText.textContent,/WhatsApp/);assert.equal(nodes.nextCall.hidden,true);
for(const status of ['CONFIRMED','OUT_FOR_DELIVERY','COMPLETED']){mode=status;await nodes.refresh.onclick();assert.equal(nodes.workspace.dataset.status,status);}
assert.equal(nodes.nextShop.hidden,false);assert.equal(nodes.nextCall.hidden,true);assert.deepEqual(nodes.journeyMeter.children.map(s=>s.dataset.state),['done','done','done','current']);
mode='ERROR';await nodes.refresh.onclick();assert.equal(nodes.workspace.hidden,false);assert.equal(nodes.staleNotice.hidden,false);assert.equal(nodes.workspace.dataset.status,'COMPLETED');
mode='CANCELLED';await nodes.refresh.onclick();assert.equal(nodes.staleNotice.hidden,true);assert.equal(nodes.timeline.children.length,2);assert.equal(nodes.nextCall.hidden,false);assert.deepEqual(nodes.journeyMeter.children.map(s=>s.dataset.state),['done','cancelled']);
navigator.onLine=false;events.offline();assert.equal(nodes.refresh.disabled,true);assert.equal(nodes.staleNotice.hidden,false);
navigator.onLine=true;mode='OUT_FOR_DELIVERY';events.online();await new Promise(setImmediate);assert.equal(nodes.staleNotice.hidden,true);assert.equal(nodes.workspace.dataset.status,'OUT_FOR_DELIVERY');
nodes.language.onclick();assert.equal(nodes.statusTitle.textContent,'Out for delivery');assert.equal(nodes.nextCall.hidden,false);
method='pickup';mode='READY';await nodes.refresh.onclick();assert.equal(nodes.workspace.dataset.status,'READY');assert.deepEqual(nodes.journeyMeter.children.map(s=>s.dataset.state),['done','done','current','pending']);assert.match(nodes.timeline.children[2].textContent,/Ready for pickup/);assert.equal(nodes.nextCall.hidden,false);
mode='INVALID';await nodes.refresh.onclick();assert.equal(nodes.workspace.hidden,true);assert.equal(nodes.problem.hidden,false);
assert(html.includes('href="tel:+919006073802"'));assert(html.includes("noindex,nofollow"));assert(html.includes("no-referrer"));assert(!source.includes('localStorage.setItem('));
console.log('PASS: My orders empty and saved views (no lookups), all delivery states, next actions, stale refresh, offline/reconnect, language, invalid link clearing.');
