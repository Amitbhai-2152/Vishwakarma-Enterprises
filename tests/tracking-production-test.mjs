// Run: node tests/tracking-test.mjs. No Google access; synthetic fixtures only.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {createHash,createHmac,randomUUID} from 'node:crypto';

const code=fs.readFileSync(new URL('../apps-script/TrackingProduction.gs',import.meta.url),'utf8')+'\n'+fs.readFileSync(new URL('../apps-script/OrderPushPilot.gs',import.meta.url),'utf8');
const digest=v=>createHash('sha256').update(v,'utf8').digest('hex');
const day=86400000,initial=Date.UTC(2026,11,18,4,30,1,123);
const id='PROD_SHEET_ID_ONLY_123456789',name='Vishwakarma Enterprises – Estimate Register';
const REGS=['Private estimate no.','Sequence','Public reference','Registered at (IST)','Draft created (IST)','Buyer name','Mobile','Fulfilment','Delivery address','Instructions','Items MRP (INR)','Missing prices','Discount (INR)','Net items (INR)','Delivery fee (INR)','Final amount (INR)','Applied offer','Status','Items JSON','Request key hash','Payload hash'];
const ACT=['Private estimate no.','Public reference','Revision','Changed at (IST)','Status','Confirmed items (paise)','Delivery fee (paise)','Final amount (paise)','Internal note'];
const ACCESS=['Public reference','Tracking token hash','Created at (IST)','Expires at (IST)','Access state','Revoked at (IST)','Source binding hash'];
const A={id:'VE-000001',ref:'VE-WSY64EYW',proof:'1a'.repeat(16),token:'c1'.repeat(32),method:'delivery'};
const B={id:'VE-000002',ref:'VE-3S45J4SN',proof:'2b'.repeat(16),token:'d2'.repeat(32),method:'pickup'};
const C={id:'VE-000003',ref:'VE-7K8D2Q9R',proof:'3c'.repeat(16),token:'e3'.repeat(32),method:'delivery'};
const allSecret=['Fictional Buyer','9000000000','Fictional private address','PRIVATE INSTRUCTION','PRIVATE NOTE','PRIVATE ITEM','PRIVATE OFFER',A.id,B.id,C.id,A.proof,B.proof,C.proof,A.token,B.token,C.token,digest(A.proof),digest(A.token)];
const makeRow=(o,i)=>[o.id,i,o.ref,new Date(initial-600000),new Date(initial-700000),'Fictional Buyer','9000000000',o.method,'Fictional private address','PRIVATE INSTRUCTION',2500,0,50,2450,'Pending confirmation','Pending confirmation','PRIVATE OFFER','UNCONFIRMED','PRIVATE ITEM',digest(o.proof),'9'.repeat(64)];
const clone=v=>JSON.parse(JSON.stringify(v));
let checks=0;
const equal=(a,b,m)=>{assert.deepEqual(clone(a),clone(b),m);checks++;};
const yes=(v,m)=>{assert.ok(v,m);checks++;};
const throws=(fn,m)=>{assert.throws(fn,m);checks++;};
const denied={ok:false,version:1,mode:'PRODUCTION',code:'UNAVAILABLE'},retry={ok:false,version:1,mode:'PRODUCTION',code:'RETRY'};

function fixture({title=name,configured=true,activity=true,access=false,sourceRows=[A,B,C]}={}){
 let now=initial,locked=false,blocked=false,flushes=0,failFlush=false;
 const props=new Map(configured?[['TRACKING_PROD_SHEET_ID',id]]:[]),cache=new Map(),reads=[],writes=[],logs=[];
 const cells=new Map(),books=new Map(),pushes=[];let providerFailure=false;
 const fakeDate=class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}};
 class Range{
  constructor(sheet,r,c,n=1,m=1){this.s=sheet;this.r=r;this.c=c;this.n=n;this.m=m;}
  getRow(){return this.r;}
  getValues(){reads.push([this.s.name,this.r,this.c,this.n,this.m]);return Array.from({length:this.n},(_,i)=>Array.from({length:this.m},(_,j)=>this.s.rows[this.r+i-1]?.[this.c+j-1]??''));}
  getValue(){return this.getValues()[0][0];}
  getFormulas(){return Array.from({length:this.n},(_,i)=>Array.from({length:this.m},(_,j)=>this.s.formulas.get((this.r+i)+':'+(this.c+j))||''));}
  setValues(values){
   assert.ok(['Tracking Access','Order Push Consent','Order Push Outbox'].includes(this.s.name),'attempted write to an existing source tab');
   assert.equal(values.length,this.n);assert.ok(values.every(r=>r.length===this.m));
   writes.push([this.s.name,this.r,this.c,this.n,this.m]);
   for(let i=0;i<this.n;i++){const row=this.s.rows[this.r+i-1]??(this.s.rows[this.r+i-1]=[]);for(let j=0;j<this.m;j++)row[this.c+j-1]=values[i][j];}
   return this;
  }
  format(){assert.ok(['Tracking Access','Order Push Consent','Order Push Outbox'].includes(this.s.name),'attempted format of source tab');return this;}
  setBackground(){return this.format();}setFontColor(){return this.format();}setFontWeight(){return this.format();}setNumberFormat(){return this.format();}
  createTextFinder(v){
   const self=this,options={};return {
    matchCase(v){options.case=v;return this;},matchEntireCell(v){options.entire=v;return this;},useRegularExpression(v){options.regex=v;return this;},matchFormulaText(v){options.formula=v;return this;},
    findAll(){assert.deepEqual(options,{case:true,entire:true,regex:false,formula:false});assert.equal(self.m,1);return self.getValues().flatMap((r,i)=>r[0]===v?[new Range(self.s,self.r+i,self.c)]:[]);}
   };
  }
 }
 class Sheet{
  constructor(name,rows=[]){this.name=name;this.rows=rows;this.max=1000;this.formulas=new Map();}
  getLastRow(){return this.rows.length;}
  getLastColumn(){return this.rows.reduce((max,r)=>Math.max(max,r.length),0);}
  getMaxRows(){return this.max;}
  getRange(r,c,n,m){return new Range(this,r,c,n,m);}
  insertRowsAfter(old,num){assert.ok(['Tracking Access','Order Push Consent','Order Push Outbox'].includes(this.name));assert.equal(old,this.max);this.max+=num;}
  setFrozenRows(){assert.ok(['Tracking Access','Order Push Consent','Order Push Outbox'].includes(this.name));}setColumnWidth(){assert.ok(['Tracking Access','Order Push Consent','Order Push Outbox'].includes(this.name));}setColumnWidths(){assert.ok(['Tracking Access','Order Push Consent','Order Push Outbox'].includes(this.name));}
 }
 const register=new Sheet('Estimate Register',[REGS.slice(),...sourceRows.map((o,i)=>makeRow(o,i+1))]);cells.set(register.name,register);
 const history=new Sheet('Order Activity',[ACT.slice()]);if(activity)cells.set(history.name,history);
 if(access)cells.set('Tracking Access',new Sheet('Tracking Access',[ACCESS.slice()]));
 let bookTitle=title;
 const book={getId:()=>id,getName:()=>bookTitle,getSheetByName:n=>cells.get(n)||null,insertSheet:n=>{assert.ok(['Tracking Access','Order Push Consent','Order Push Outbox'].includes(n));assert.ok(!cells.has(n));const sheet=new Sheet(n);cells.set(n,sheet);return sheet;}};
 books.set(id,book);
 const scriptProperties={getProperty:k=>props.get(k)??null,setProperty:(k,v)=>{props.set(k,v);return scriptProperties;},deleteProperty:k=>{props.delete(k);return scriptProperties;}};
 const ctx=vm.createContext({
  Date:fakeDate,console:{log:v=>logs.push(v)},
  PropertiesService:{getScriptProperties:()=>scriptProperties},
  SpreadsheetApp:{openById:key=>{if(!books.has(key))throw Error('wrong sheet');return books.get(key);},flush(){flushes++;if(failFlush){failFlush=false;throw Error('simulated lost response');}}},
  LockService:{getScriptLock:()=>({tryLock(){if(blocked||locked)return false;locked=true;return true;},releaseLock(){assert.ok(locked);locked=false;}})},
  CacheService:{getScriptCache:()=>({get:k=>cache.get(k)??null,put:(k,v)=>{assert.ok(locked);cache.set(k,v);}})},
  UrlFetchApp:{fetch(url,options){assert.equal(locked,false,'no provider network under lock');assert.equal(url,'https://api.onesignal.com/notifications');const payload=JSON.parse(options.payload);pushes.push({payload,options});if(providerFailure)throw Error('simulated timeout');return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({id:randomUUID()})};}},
 Utilities:{getUuid:randomUUID,computeHmacSha256Signature:(value,key)=>[...createHmac('sha256',key).update(value).digest()].map(b=>b>127?b-256:b),DigestAlgorithm:{SHA_256:'SHA_256'},Charset:{UTF_8:'UTF_8'},computeDigest:(algo,value,charset)=>{assert.equal(algo,'SHA_256');assert.equal(charset,'UTF_8');return [...Buffer.from(digest(value),'hex')].map(b=>b>127?b-256:b);}},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:body=>({setMimeType(v){assert.equal(v,'json');return this;},getContent:()=>body})}
 });
 vm.runInContext(code,ctx);
 const call=(body,extra={})=>JSON.parse(ctx.doPost({postData:{contents:typeof body==='string'?body:JSON.stringify(body)},...extra}).getContent());
 const enrol=(o,hash=digest(o.token),req=o.proof,ref=o.ref)=>call({version:1,mode:'PRODUCTION',action:'enrol',reference:ref,requestId:req,tokenHash:hash});
 const lookup=token=>call({version:1,mode:'PRODUCTION',action:'lookup',token});
 const event=(o,status,revision,items='',fee='',total='',date=new Date(now-1000),ref=o.ref,id=o.id)=>history.rows.push([id,ref,revision,date,status,items,fee,total,'PRIVATE NOTE']);
 return {ctx,props,cache,reads,writes,logs,pushes,providerError:()=>providerFailure=true,providerRecover:()=>providerFailure=false,register,history,book,cells,call,enrol,lookup,event,setup:()=>ctx.setupTracking(),verify:()=>ctx.verifyTrackingSetup(),access:()=>cells.get('Tracking Access'),setNow:v=>now=v,advance:ms=>now+=ms,now:()=>now,clearRate:()=>cache.clear(),rename:v=>bookTitle=v,setBlocked:v=>blocked=v,lostResponse:()=>failFlush=true,locked:()=>locked,flushes:()=>flushes};
}
function privacy(reply){
 const serial=JSON.stringify(reply);
 for(const s of allSecret)yes(!serial.includes(s),'no private output '+s);
}
function sourceUnchanged(f,original){equal(f.register.rows,original,'estimate register must be byte-equivalent');yes(f.writes.every(w=>w[0]==='Tracking Access'),'writes only to tracking');}

{
 const f=fixture(),original=clone(f.register.rows),history=clone(f.history.rows);
 equal(JSON.parse(f.ctx.doGet().getContent()),{ok:true,service:'order-tracking',version:1,mode:'PRODUCTION'},'minimal health');
 equal(f.lookup(A.token),retry,'cannot lookup before setup');
 f.clearRate();
 f.setup();equal(f.access().rows,[ACCESS],'setup headers only');
 equal(f.props.get('TRACKING_BOUND_PROD_SHEET_ID'),id,'bound to exact sheet');
 const before=f.writes.length;f.setup();equal(f.writes.length,before,'rerun does not rewrite headers');
 f.verify();yes(f.logs.at(-1).includes('No data rows read or changed'),'diagnostic');
 sourceUnchanged(f,original);equal(f.history.rows,history,'activity unchanged');
 yes(!f.logs.join(' ').includes(id),'no sheet ID logged');
}

for(const options of [{title:'Vishwakarma Enterprises – Estimate Register (TEST)'},{activity:false},{configured:false}]){
 const f=fixture(options);throws(()=>f.setup());yes(!f.access(),'no new tab on wrong spreadsheet or missing source schema');
}
{
 const f=fixture();f.register.rows[0][19]='Wrong heading';throws(()=>f.setup());yes(!f.access(),'schema fail before insert');
}
{
 const f=fixture({access:true});f.access().rows[0][1]='Wrong';const original=clone(f.access().rows);
 throws(()=>f.setup());equal(f.access().rows,original,'incompatible tracking tab preserved');
}
{
 const f=fixture();f.setup();const old=clone(f.access().rows);f.rename('Production');equal(f.enrol(A),retry,'title guard on every request');equal(f.access().rows,old,'no accidental TEST write');f.rename(name);
 f.props.set('TRACKING_PROD_SHEET_ID','OTHER_SHEET_ID_1234567890');throws(()=>f.setup());equal(f.lookup(A.token),retry,'cannot switch bound sheet');
}
{
 const f=fixture();f.setup();const original=clone(f.register.rows);
 equal(f.enrol(A,digest(A.token),'0'.repeat(32)),denied,'wrong proof');
 equal(f.enrol(A,digest(A.token),A.proof,B.ref),denied,'wrong reference');
 equal(f.lookup(A.token),denied,'unknown token');
 equal(f.call({version:1,mode:'PRODUCTION',action:'lookup',reference:A.ref}),denied,'reference only');
 equal(f.call({version:1,mode:'PRODUCTION',action:'lookup',token:'9000000000'}),denied,'mobile not a credential');
 equal(f.call({version:1,mode:'PRODUCTION',action:'list'}),denied,'no list');
 equal(f.call({version:1,mode:'PRODUCTION',action:'update',status:'COMPLETED'}),denied,'no update');
 equal(f.call({version:1,mode:'PRODUCTION',action:'lookup',token:A.token,reference:A.ref}),denied,'extra keys rejected');
 equal(f.call({version:2,action:'lookup',token:A.token}),denied,'version guard');
 equal(f.call({version:1,mode:'PRODUCTION',action:'lookup',token:'A'.repeat(64)}),denied,'canonical lowercase');
 equal(f.call({version:1,mode:'PRODUCTION',action:'lookup',token:A.token},{queryString:'token='+A.token}),denied,'query secrets rejected');
 equal(f.call('{'),denied,'malformed JSON');
 equal(f.call(' '.repeat(1025)),denied,'body bound');
 equal(f.access().rows.length,1,'denials never create rows');
 f.clearRate();
 const r=f.enrol(A);yes(r.ok,'valid enrol');privacy(r);
 const count=f.access().rows.length,entry=clone(f.access().rows[1]);
 equal(entry[0],A.ref,'correct mapping');equal(entry[1],digest(A.token),'hash only');
 equal(entry[6],digest('VE-tracking-source-v1:'+digest(A.proof)),'separate registration binding');
 equal(Date.parse(entry[3])-Date.parse(entry[2]),90*day,'fixed 90 day expiry');
 for(const raw of [A.token,A.proof,A.id,digest(A.proof)])yes(!JSON.stringify(entry).includes(raw),'no raw secret or private ID');
 f.advance(1000);equal(f.enrol(A),r,'idempotent retry, same expiry');equal(f.access().rows.length,count,'single enrolment');equal(f.access().rows[1],entry,'no mutation on retry');
 equal(f.enrol(A,digest(B.token)),denied,'cannot replace existing tracking token');
 equal(f.enrol(B,digest(A.token)),denied,'cannot use token hash of another order');yes(f.enrol(B).ok,'another order has independent link');
 equal(f.lookup(digest(A.token)),denied,'hash cannot be used as bearer');
 const ra=f.lookup(A.token),rb=f.lookup(B.token);
 equal(ra.order,{reference:A.ref,method:'delivery',status:'UNCONFIRMED',registeredAt:new Date(initial-600000).toISOString(),updatedAt:new Date(initial-600000).toISOString(),milestones:[{status:'UNCONFIRMED',at:new Date(initial-600000).toISOString()}],confirmed:null},'unconfirmed is not a confirmed sale');
 equal(rb.order.reference,B.ref,'correct isolation');privacy(ra);privacy(rb);
 // Status transitions are read from real Phase 6 row format, not from raw estimate amounts.
 f.event(A,'CONFIRMED',1,245000,15000,260000);f.clearRate();let response=f.lookup(A.token);
 equal(response.order.status,'CONFIRMED','confirmation');equal(response.order.confirmed,{itemsPaise:245000,deliveryPaise:15000,totalPaise:260000},'confirmed amount');privacy(response);
 f.advance(1000);f.event(A,'OUT_FOR_DELIVERY',2,245000,15000,260000);response=f.lookup(A.token);
 equal(response.order.status,'OUT_FOR_DELIVERY','delivery state');equal(response.order.milestones.map(e=>e.status),['UNCONFIRMED','CONFIRMED','OUT_FOR_DELIVERY'],'actual history');
 f.advance(1000);f.event(A,'COMPLETED',3,245000,15000,260000);response=f.lookup(A.token);
 equal(response.order.status,'COMPLETED','delivery done');equal(response.order.milestones.length,4,'milestones');
 f.event(B,'CONFIRMED',1,245000,0,245000);equal(f.lookup(B.token).order.confirmed.deliveryPaise,0,'pickup fee is zero');
 f.advance(1000);f.event(B,'READY',2,245000,0,245000);equal(f.lookup(B.token).order.status,'READY','store ready');
 f.advance(1000);f.event(B,'CANCELLED',3,245000,0,245000);response=f.lookup(B.token);
 equal(response.order.status,'CANCELLED','cancelled after confirmation');equal(response.order.confirmed,null,'cancelled hides confirmed amount');equal(response.order.milestones.map(e=>e.status),['UNCONFIRMED','CONFIRMED','READY','CANCELLED'],'prior milestones retained');
 // Ensure no customer details beyond the header were even read by the service.
 yes(f.reads.filter(r=>r[0]==='Estimate Register'&&r[1]>1).every(r=>[1,3,8,18,20].includes(r[2])&&!(r[2]===1&&r[4]>4)),'no buyer/phone/address/items read');
 yes(f.reads.filter(r=>r[0]==='Order Activity'&&r[1]>1).every(r=>r[2]+r[4]-1<=8),'no internal notes read');
 sourceUnchanged(f,original);yes(!f.locked(),'lock released');
}
{
 const f=fixture();f.setup();f.enrol(A);f.event(A,'CANCELLED',1);
 equal(f.lookup(A.token).order.milestones.map(e=>e.status),['UNCONFIRMED','CANCELLED'],'direct cancellation');
 f.props.set('TRACKING_REVOKE_REFERENCE',A.ref);f.ctx.revokeTracking();
 equal(f.access().rows[1][4],'REVOKED','revoked');yes(f.access().rows[1][5] instanceof Date,'revocation date');
 equal(f.props.has('TRACKING_REVOKE_REFERENCE'),false,'one-shot revoke property cleared');
 equal(f.lookup(A.token),denied,'revocation immediate for future lookup');
 equal(f.enrol(A),denied,'cannot revive revoked link');
 equal(f.enrol(A,digest(B.token)),denied,'cannot replace revoked link');
 const before=clone(f.access().rows);f.props.set('TRACKING_REVOKE_REFERENCE',A.ref);f.ctx.revokeTracking();equal(f.access().rows,before,'revoke idempotent');
}
{
 const f=fixture();f.setup();f.enrol(A);const r=clone(f.access().rows[1]);f.setNow(Date.parse(r[3])-1);f.clearRate();yes(f.lookup(A.token).ok,'valid until expiry');
 f.setNow(Date.parse(r[3]));f.clearRate();equal(f.lookup(A.token),denied,'expired at boundary');equal(f.enrol(A),denied,'expired retry denied');equal(f.access().rows[1],r,'expired row kept');
 f.setNow(initial+8*day);f.clearRate();equal(f.enrol(B),denied,'old unenrolled proof cannot enroll after 7 days');
}
{
 const f=fixture();f.setup();f.enrol(A);f.register.rows[1][19]=digest(B.proof);
 equal(f.lookup(A.token),denied,'source replacement with same reference fails binding');
}
{
 const f=fixture();f.setup();f.enrol(A);f.access().rows.push(f.access().rows[1].slice());
 equal(f.lookup(A.token),retry,'duplicate token mapping fails closed');
}
{
 const f=fixture();f.setup();f.enrol(A);f.access().rows[1][6]='f'.repeat(64);
 equal(f.lookup(A.token),denied,'corrupt source binding does not return status');
}
{
 const f=fixture();f.setup();f.register.rows[2][19]=f.register.rows[1][19];equal(f.enrol(A),retry,'duplicate proof fails closed');equal(f.access().rows.length,1,'no row allocated');
}
{
 const f=fixture();f.setup();f.enrol(A);f.access().formulas.set('2:2','=FORMULA()');
 equal(f.lookup(A.token),retry,'formula in access row rejected');
}
for(const mutate of [
 f=>f.event(A,'COMPLETED',1,245000,15000,260000),
 f=>f.event(A,'CONFIRMED',2,245000,15000,260000),
 f=>f.event(A,'CONFIRMED',1,245000,15000,260001),
 f=>f.event(A,'CONFIRMED',1,-1,0,-1),
 f=>f.event(A,'CONFIRMED',1,245000,15000,260000,new Date(f.now()+1000)),
 f=>f.event(A,'CONFIRMED',1,245000,15000,260000,new Date(initial-700000)),
 f=>f.event(A,'CONFIRMED',1,245000,15000,260000,new Date(initial-1000),B.ref),
 f=>{f.event(A,'CONFIRMED',1,245000,15000,260000);f.event(A,'OUT_FOR_DELIVERY',2,245000,16000,261000);},
 f=>{f.event(A,'CONFIRMED',1,245000,15000,260000);f.event(A,'READY',2,245000,15000,260000);},
 f=>{f.event(A,'CANCELLED',1);f.event(A,'CONFIRMED',2,245000,15000,260000);}
]){
 const f=fixture();f.setup();f.enrol(A);mutate(f);equal(f.lookup(A.token),retry,'invalid activity never returns partial data');
}
{
 const f=fixture();f.setup();f.enrol(B);f.event(B,'CONFIRMED',1,245000,1,245001);
 equal(f.lookup(B.token),retry,'pickup may not have nonzero delivery fee');
}
{
 const f=fixture();f.setup();f.enrol(A);f.setBlocked(true);equal(f.lookup(A.token),retry,'busy lock safely fails');f.setBlocked(false);yes(f.lookup(A.token).ok,'can retry');
 f.clearRate();for(let i=0;i<12;i++)yes(f.lookup(A.token).ok,'within per-credential limit');equal(f.lookup(A.token),retry,'per-credential limit');f.advance(60000);yes(f.lookup(A.token).ok,'next window');
 f.clearRate();for(let i=0;i<90;i++)equal(f.lookup(digest('invalid-'+i)),denied,'invalid token requests still counted');equal(f.lookup(A.token),retry,'global rate limit');
}
{
 const f=fixture();f.setup();f.lostResponse();equal(f.enrol(A),retry,'lost append response is retryable');equal(f.access().rows.length,2,'append persisted');yes(f.enrol(A).ok,'exact retry recovers');equal(f.access().rows.length,2,'no duplicates after lost response');yes(!f.locked(),'lock released after error');
}
{
 const f=fixture();f.setup();const before=clone(f.access().rows);
 equal(f.call({version:1,action:'enrol',reference:A.ref,requestId:A.proof,tokenHash:digest(A.token)}),denied,'legacy TEST enrol denied');
 equal(f.call({version:1,mode:'TEST',action:'enrol',reference:A.ref,requestId:A.proof,tokenHash:digest(A.token)}),denied,'explicit TEST enrol denied');
 equal(f.access().rows,before,'cross-mode request cannot write');
}
console.log('PASS: '+checks+' assertions; isolated PRODUCTION setup, authorization, privacy, immutable source rows, expiry, binding, status validation, revocation and retry safeguards.');

const device='b1111111-2222-4333-8444-555555555555',other='c1111111-2222-4333-8444-555555555555';
const push=(f,action,token=A.token,extra={})=>f.call({version:1,mode:'PRODUCTION',action,token,...extra});
const otp=f=>f.pushes.at(-1).payload.contents.en.match(/[a-f0-9]{8}$/)[0];
function customerFixture(){
 const f=fixture();f.setup();f.enrol(A);f.enrol(B);f.ctx.setupOrderPush();
 f.props.set('ORDER_PUSH_REST_KEY','fixture-only-fake-secret-not-a-real-key');return f;
}
function enable(f){f.props.set('ORDER_PUSH_ENROL_ENABLE','ENABLE ORDER PUSH ENROLMENT');f.props.set('ORDER_PUSH_PROMO_SEGMENT_CONFIRMED','PROMOTIONS TARGET OPTED IN ONLY');}
function dispatch(f){f.props.set('ORDER_PUSH_DISPATCH_ENABLE','ENABLE ORDER PUSH DISPATCH');}
function verifyDevice(f,o,d){
 equal(push(f,'push_begin',o.token,{subscriptionId:d}).state,'PENDING');const c=otp(f);
 equal(push(f,'push_confirm',o.token,{code:c}).state,'ACTIVE');
}
{
 const f=customerFixture(),source=clone(f.register.rows),access=clone(f.access().rows);
 equal(push(f,'push_begin',A.token,{subscriptionId:device}),denied);equal(f.pushes.length,0);
 enable(f);equal(push(f,'push_begin',digest(A.token),{subscriptionId:device}),denied);
 equal(push(f,'push_status').state,'INACTIVE');
 equal(push(f,'push_send',A.token,{subscriptionId:device}),denied);
 equal(push(f,'push_begin',A.token,{subscriptionId:device,mode:'TEST'}),denied);
 equal(push(f,'push_begin',A.token,{subscriptionId:device}).state,'PENDING');
 const c=otp(f);equal(f.pushes[0].payload.include_subscription_ids,[device]);privacy(f.pushes[0].payload);
 yes(!JSON.stringify(f.cells.get('Order Push Consent').rows[1]).includes(c));
 equal(push(f,'push_begin',A.token,{subscriptionId:device}).state,'PENDING');equal(f.pushes.length,1);
 equal(push(f,'push_confirm',B.token,{code:c}),denied);
 equal(push(f,'push_confirm',A.token,{code:c}).state,'ACTIVE');
 verifyDevice(f,B,other);
 equal(push(f,'push_begin',A.token,{subscriptionId:other}),denied);
 f.event(A,'CONFIRMED',1,245000,15000,260000);
 f.ctx.orderPushDispatchTick();equal(f.pushes.length,2,'dispatch disabled');
 dispatch(f);f.ctx.orderPushDispatchTick();equal(f.pushes.length,3);const p=f.pushes[2].payload;
 equal(p.include_subscription_ids,[device]);yes(!p.included_segments);privacy(p);yes(!JSON.stringify(p).includes(A.ref));yes(!JSON.stringify(p).includes(B.ref));
 f.ctx.orderPushDispatchTick();equal(f.pushes.length,3,'no duplicate event');
 f.advance(900001);f.clearRate();f.event(B,'CONFIRMED',1,245000,0,245000);
 f.ctx.orderPushDispatchTick();equal(f.pushes.length,4);equal(f.pushes[3].payload.include_subscription_ids,[other]);
 f.event(A,'OUT_FOR_DELIVERY',2,245000,15000,260000);equal(push(f,'push_stop').state,'STOPPED');
 f.ctx.orderPushDispatchTick();equal(f.pushes.length,4);equal(f.cells.get('Order Push Consent').rows[1][2],'');
 equal(f.register.rows,source);equal(f.access().rows,access);
}
{
 const f=customerFixture();enable(f);verifyDevice(f,A,device);dispatch(f);
 f.event(A,'CONFIRMED',1,245000,15000,260000);f.providerError();f.ctx.orderPushDispatchTick();equal(f.pushes.length,2);
 const key=f.pushes[1].payload.idempotency_key;f.ctx.orderPushDispatchTick();equal(f.pushes.length,2);
 f.advance(900001);f.providerRecover();f.ctx.orderPushDispatchTick();equal(f.pushes.length,3);equal(f.pushes[2].payload.idempotency_key,key);
 f.ctx.orderPushDispatchTick();equal(f.pushes.length,3);
}
{
 const f=customerFixture();enable(f);verifyDevice(f,A,device);dispatch(f);
 f.event(A,'CONFIRMED',1,245000,15000,260000);
 const job=f.ctx.trackingLocked(()=>f.ctx.orderPushClaim(f.now()));yes(job);
 equal(push(f,'push_stop').state,'STOPPED');equal(f.ctx.orderPushSendStatus(job),'DISCARDED');equal(f.pushes.length,1);
}
{
 const f=customerFixture();enable(f);f.event(A,'CONFIRMED',1,245000,15000,260000);verifyDevice(f,A,device);dispatch(f);f.ctx.orderPushDispatchTick();equal(f.pushes.length,1,'no historical notification');
 f.props.delete('ORDER_PUSH_ENROL_ENABLE');equal(push(f,'push_status').state,'ACTIVE');equal(push(f,'push_stop').state,'STOPPED');
}
{
 const f=customerFixture();enable(f);push(f,'push_begin',A.token,{subscriptionId:device});const c=otp(f),wrong=c==='ffffffff'?'00000000':'ffffffff';
 for(let i=0;i<4;i++)equal(push(f,'push_confirm',A.token,{code:wrong}),denied);
 equal(push(f,'push_confirm',A.token,{code:c}),denied);
 f.advance(300001);f.clearRate();equal(push(f,'push_confirm',A.token,{code:c}),denied);
 equal(push(f,'push_begin',A.token,{subscriptionId:device}).state,'PENDING');
 f.advance(300001);f.clearRate();equal(push(f,'push_begin',A.token,{subscriptionId:device}).state,'PENDING');
 throws(()=>f.ctx.orderPushReserveLimit(f.now()),'fourth within rolling window denied');
}
console.log('PASS: '+checks+' assertions total, including customer consent, exact-recipient delivery, no historical sends, stable retry UUID, stop and rate safeguards.');

function tapRequest(f,o,d){
 const pending=push(f,'push_begin',o.token,{subscriptionId:d});
 const notification=f.pushes.at(-1).payload;
 const url=new URL(notification.url),[challengeId,tapProof]=url.hash.slice(1).split(':');
 equal(url.pathname,'/order-notification-verify.html');equal(pending.challengeId,challengeId);
 yes(/^[a-f0-9]{64}$/.test(tapProof));yes(/^[a-f0-9]{64}$/.test(pending.browserTicket));yes(tapProof!==pending.browserTicket);
 yes(!JSON.stringify(notification).includes(pending.browserTicket));privacy(notification);
 yes(!JSON.stringify(pending).includes(tapProof));yes(!JSON.stringify(notification).includes(o.ref));
 return {version:1,mode:'PRODUCTION',action:'push_confirm_tap',challengeId,browserTicket:pending.browserTicket,tapProof};
}
{
 const f=customerFixture();enable(f);const a=tapRequest(f,A,device),b=tapRequest(f,B,other);
 equal(f.call({...a,browserTicket:b.browserTicket}),denied,'wrong browser');equal(f.call({...a,tapProof:b.tapProof}),denied,'wrong notification');
 equal(f.call({...a,token:A.token}),denied,'strict request schema');
 equal(f.call({...a,mode:'TEST'}),denied);equal(f.call(a).state,'ACTIVE');equal(f.call(a).state,'ACTIVE','idempotent tap');
 equal(push(f,'push_status',B.token).state,'PENDING');equal(f.call(b).state,'ACTIVE');
 equal(f.pushes.length,2,'no additional sends');
 equal(push(f,'push_stop',A.token).state,'STOPPED');equal(f.call(a),denied,'stopped proof cannot reactivate');
}
{
 const f=customerFixture();enable(f);const a=tapRequest(f,A,device);f.advance(300001);f.clearRate();equal(f.call(a),denied,'expired proof');
 const next=tapRequest(f,A,device);yes(next.challengeId!==a.challengeId);equal(f.call(a),denied,'old generation');equal(f.call(next).state,'ACTIVE');
}
{
 const f=customerFixture();enable(f);const a=tapRequest(f,A,device);f.props.delete('ORDER_PUSH_ENROL_ENABLE');equal(f.call(a),denied,'enrollment switch required');
}
{
 const f=customerFixture();enable(f);const a=tapRequest(f,A,device);f.event(A,'CANCELLED',1);equal(f.call(a),denied,'terminal order');
}
console.log('PASS: '+checks+' assertions total including two-proof tap, recipient isolation, expiry, stop, replay and kill-switch.');
