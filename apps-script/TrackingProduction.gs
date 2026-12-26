// Vishwakarma Enterprises — Phase 7E, standalone PRODUCTION-only tracking bridge.
// No changes to Estimate Register, Order Activity, numbering or admin/products.
// Create a NEW standalone Apps Script project; never paste into existing scripts.
const TRACKING_VERSION = 1;
const TRACKING_MODE = 'PRODUCTION';
const TRACKING_PROD_NAME = 'Vishwakarma Enterprises – Estimate Register';
const TRACKING_SHEET_PROP = 'TRACKING_PROD_SHEET_ID';
const TRACKING_BOUND_PROP = 'TRACKING_BOUND_PROD_SHEET_ID';
const TRACKING_REVOKE_PROP = 'TRACKING_REVOKE_REFERENCE';
const TRACKING_REGISTER = 'Estimate Register';
const TRACKING_ACTIVITY = 'Order Activity';
const TRACKING_ACCESS = 'Tracking Access';
const TRACKING_REGISTER_HEADERS = ['Private estimate no.','Sequence','Public reference','Registered at (IST)','Draft created (IST)','Buyer name','Mobile','Fulfilment','Delivery address','Instructions','Items MRP (INR)','Missing prices','Discount (INR)','Net items (INR)','Delivery fee (INR)','Final amount (INR)','Applied offer','Status','Items JSON','Request key hash','Payload hash'];
const TRACKING_ACTIVITY_HEADERS = ['Private estimate no.','Public reference','Revision','Changed at (IST)','Status','Confirmed items (paise)','Delivery fee (paise)','Final amount (paise)','Internal note'];
const TRACKING_ACCESS_HEADERS = ['Public reference','Tracking token hash','Created at (IST)','Expires at (IST)','Access state','Revoked at (IST)','Source binding hash'];
const TRACKING_LIMIT = Object.freeze({body:1024,orders:10000,events:50000,access:10000,amount:100000000000,days:90,enrolDays:7,globalPerMinute:90,credentialPerMinute:12});
const TRACKING_DAY = 86400000;

function trackingFail(code){const error=new Error(code);error.code=code;throw error;}
function trackingProps(){return PropertiesService.getScriptProperties();}
function trackingHash(value){
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,value,Utilities.Charset.UTF_8)
    .map(b=>((b+256)%256).toString(16).padStart(2,'0')).join('');
}
function trackingBinding(proofHash){
  if(!trackingHex(proofHash,64))trackingFail('SCHEMA');
  return trackingHash('VE-tracking-source-v1:'+proofHash);
}
function trackingReference(value){return typeof value==='string'&&/^VE-[0-9A-HJKMNP-TV-Z]{8}$/.test(value);}
function trackingHex(value,length){return typeof value==='string'&&value.length===length&&/^[a-f0-9]+$/.test(value);}
function trackingInteger(value,min,max){return Number.isSafeInteger(value)&&value>=min&&value<=max;}
function trackingAmount(value){return trackingInteger(value,0,TRACKING_LIMIT.amount);}
function trackingSame(a,b){
  if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;
  let mismatch=0;for(let i=0;i<a.length;i++)mismatch|=a.charCodeAt(i)^b.charCodeAt(i);return mismatch===0;
}
function trackingKeys(value,keys){
  return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(value,k));
}
function trackingDate(value){
  // The existing scripts write Date cells; accept canonical ISO timestamps too.
  const d=Object.prototype.toString.call(value)==='[object Date]'?value:
    typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)?new Date(value):null;
  if(!d||!Number.isFinite(d.getTime())||(typeof value==='string'&&d.toISOString()!==value))trackingFail('SCHEMA');
  return d.getTime();
}
function trackingISO(ms){return new Date(ms).toISOString();}
function trackingHeader(sheet,headers,exact=false){
  return !!sheet&&sheet.getLastRow()>=1&&sheet.getLastColumn()>=headers.length&&
    (!exact||sheet.getLastColumn()===headers.length)&&
    JSON.stringify(sheet.getRange(1,1,1,headers.length).getValues()[0])===JSON.stringify(headers);
}
function trackingCount(sheet,max){
  const n=sheet.getLastRow()-1;if(n<0||n>max)trackingFail('SCHEMA');return n;
}
function trackingLocked(fn){
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(5000))trackingFail('RETRY');
  try{return fn();}finally{lock.releaseLock();}
}
function trackingOpen(configure=false){
  const props=trackingProps(),id=props.getProperty(TRACKING_SHEET_PROP)||'',bound=props.getProperty(TRACKING_BOUND_PROP)||'';
  if(TRACKING_MODE!=='PRODUCTION'||!/^[-_A-Za-z0-9]{20,150}$/.test(id)||(!configure&&bound!==id)||(bound&&bound!==id))trackingFail('CONFIG');
  const ss=SpreadsheetApp.openById(id);
  // Defence against accidentally using the TEST register ID.
  if(ss.getId()!==id||ss.getName()!==TRACKING_PROD_NAME)trackingFail('CONFIG');
  const register=ss.getSheetByName(TRACKING_REGISTER),activity=ss.getSheetByName(TRACKING_ACTIVITY);
  if(!trackingHeader(register,TRACKING_REGISTER_HEADERS)||!trackingHeader(activity,TRACKING_ACTIVITY_HEADERS))trackingFail('SCHEMA');
  trackingCount(register,TRACKING_LIMIT.orders);trackingCount(activity,TRACKING_LIMIT.events);
  const access=ss.getSheetByName(TRACKING_ACCESS);
  if(!configure){
    if(!trackingHeader(access,TRACKING_ACCESS_HEADERS,true))trackingFail('SCHEMA');
    trackingCount(access,TRACKING_LIMIT.access);
  }
  return {ss,register,activity,access,id};
}
// Owner-only setup in the NEW script editor. Does not write to either source tab.
function setupTracking(){
  return trackingLocked(()=>{
    let tables;
    try{tables=trackingOpen(true);}
    catch(err){throw Error(err.code==='CONFIG'?'Set TRACKING_PROD_SHEET_ID to the ID of the exact PRODUCTION spreadsheet. This script cannot use TEST or switch an already bound spreadsheet.':'Existing Estimate Register and Order Activity headers must match. Stop; do not change either existing tab.');}
    const {ss,id}=tables;
    let access=tables.access;
    if(!access)access=ss.insertSheet(TRACKING_ACCESS);
    if(access.getLastRow()===0){
      access.getRange(1,1,1,TRACKING_ACCESS_HEADERS.length).setValues([TRACKING_ACCESS_HEADERS]).setBackground('#173b60').setFontColor('#ffffff').setFontWeight('bold');
      access.setFrozenRows(1);
      access.setColumnWidth(1,190);access.setColumnWidth(2,340);access.setColumnWidths(3,4,190);access.setColumnWidth(7,340);
      access.getRange(2,1,access.getMaxRows()-1,2).setNumberFormat('@');
      access.getRange(2,3,access.getMaxRows()-1,2).setNumberFormat('dd/MM/yyyy HH:mm:ss');
      access.getRange(2,5,access.getMaxRows()-1,1).setNumberFormat('@');
      access.getRange(2,6,access.getMaxRows()-1,1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
      access.getRange(2,7,access.getMaxRows()-1,1).setNumberFormat('@');
    }
    if(!trackingHeader(access,TRACKING_ACCESS_HEADERS,true))throw Error('Tracking Access already exists with incompatible headers. Stop; no existing data was overwritten.');
    trackingCount(access,TRACKING_LIMIT.access);
    SpreadsheetApp.flush();
    trackingProps().setProperty(TRACKING_BOUND_PROP,id);
    console.log('PASS: PRODUCTION Tracking Access ready. Existing Estimate Register and Order Activity were not modified.');
  });
}
// Exact text-only lookup inside a single bounded column. No list endpoint.
function trackingMatches(sheet,column,value,limit){
  const n=trackingCount(sheet,limit);
  if(!n)return [];
  const found=sheet.getRange(2,column,n,1).createTextFinder(value).matchCase(true).matchEntireCell(true).useRegularExpression(false).matchFormulaText(false).findAll();
  return found.map(r=>r.getRow()).sort((a,b)=>a-b);
}
function trackingSingle(sheet,column,value,limit){
  const found=trackingMatches(sheet,column,value,limit);
  if(found.length>1)trackingFail('SCHEMA');return found.length===1?found[0]:null;
}
function trackingSource(tables,row){
  const s=tables.register,[id,sequence,reference,registered]=s.getRange(row,1,1,4).getValues()[0],
    method=s.getRange(row,8).getValue(),status=s.getRange(row,18).getValue();
  if(!trackingInteger(sequence,1,Number.MAX_SAFE_INTEGER)||id!=='VE-'+String(sequence).padStart(6,'0')||
    !trackingReference(reference)||!['pickup','delivery'].includes(method)||status!=='UNCONFIRMED')trackingFail('SCHEMA');
  const registeredAt=trackingDate(registered);
  return {id,reference,registeredAt,method};
}
function trackingProof(tables,request){
  const proofHash=trackingHash(request.requestId);
  const row=trackingSingle(tables.register,20,proofHash,TRACKING_LIMIT.orders);
  if(row===null)trackingFail('DENIED');
  // Proof is validated before any client-supplied reference is used in a search.
  if(!trackingSame(tables.register.getRange(row,20).getValue(),proofHash))trackingFail('DENIED');
  const order=trackingSource(tables,row);
  if(!trackingSame(order.reference,request.reference))trackingFail('DENIED');
  if(trackingSingle(tables.register,3,order.reference,TRACKING_LIMIT.orders)!==row||
    trackingSingle(tables.register,1,order.id,TRACKING_LIMIT.orders)!==row)trackingFail('SCHEMA');
  return {...order,binding:trackingBinding(proofHash)};
}
function trackingAccessRow(tables,row){
  const range=tables.access.getRange(row,1,1,TRACKING_ACCESS_HEADERS.length);
  const [reference,hash,created,expires,state,revoked,binding]=range.getValues()[0];
  if(range.getFormulas()[0].some(Boolean)||!trackingReference(reference)||!trackingHex(hash,64)||!trackingHex(binding,64)||
     !['ACTIVE','REVOKED'].includes(state))trackingFail('SCHEMA');
  const issuedAt=trackingDate(created),expiresAt=trackingDate(expires);
  if(expiresAt!==issuedAt+TRACKING_LIMIT.days*TRACKING_DAY||
     (state==='ACTIVE'?revoked!=='':revoked===''||trackingDate(revoked)<issuedAt))trackingFail('SCHEMA');
  return {reference,hash,issuedAt,expiresAt,state,binding};
}
function trackingActive(entry,now){
  if(entry.state!=='ACTIVE'||now<entry.issuedAt||now>=entry.expiresAt)trackingFail('DENIED');
}
function trackingEnrol(request,tables,now){
  const order=trackingProof(tables,request),a=tables.access;
  const byRef=trackingSingle(a,1,order.reference,TRACKING_LIMIT.access);
  const byHash=trackingSingle(a,2,request.tokenHash,TRACKING_LIMIT.access);
  if(byRef!==null){
    const entry=trackingAccessRow(tables,byRef);
    if(byHash!==byRef||!trackingSame(entry.hash,request.tokenHash)||!trackingSame(entry.binding,order.binding))trackingFail('DENIED');
    trackingActive(entry,now);
    // Exact retry after a lost response: no new rows and no renewed expiry.
    return {ok:true,version:TRACKING_VERSION,mode:TRACKING_MODE,reference:entry.reference,expiresAt:trackingISO(entry.expiresAt)};
  }
  if(byHash!==null||now<order.registeredAt||now-order.registeredAt>=TRACKING_LIMIT.enrolDays*TRACKING_DAY)trackingFail('DENIED');
  const index=a.getLastRow()+1;
  if(index-1>TRACKING_LIMIT.access)trackingFail('RETRY');
  if(index>a.getMaxRows())a.insertRowsAfter(a.getMaxRows(),Math.max(100,index-a.getMaxRows()));
  const issuedAt=Math.floor(now/1000)*1000,expiresAt=issuedAt+TRACKING_LIMIT.days*TRACKING_DAY;
  a.getRange(index,1,1,2).setNumberFormat('@');
  a.getRange(index,3,1,2).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  a.getRange(index,5).setNumberFormat('@');
  a.getRange(index,6).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  a.getRange(index,7).setNumberFormat('@');
  a.getRange(index,1,1,7).setValues([[order.reference,request.tokenHash,new Date(issuedAt),new Date(expiresAt),'ACTIVE','',order.binding]]);
  SpreadsheetApp.flush(); // Commit before releasing the single tracking-project lock.
  return {ok:true,version:TRACKING_VERSION,mode:TRACKING_MODE,reference:order.reference,expiresAt:trackingISO(expiresAt)};
}
function trackingNext(status,method){
  if(status==='UNCONFIRMED')return ['CONFIRMED','CANCELLED'];
  if(status==='CONFIRMED')return [method==='pickup'?'READY':'OUT_FOR_DELIVERY','CANCELLED'];
  if(status==='READY'||status==='OUT_FOR_DELIVERY')return ['COMPLETED','CANCELLED'];
  return [];
}
function trackingOrderStatus(tables,order,now){
  // Compare both indexes, so mismatched/stray activity rows for this order fail closed.
  const ids=trackingMatches(tables.activity,1,order.id,TRACKING_LIMIT.events),
    refs=trackingMatches(tables.activity,2,order.reference,TRACKING_LIMIT.events);
  if(ids.length>3||JSON.stringify(ids)!==JSON.stringify(refs))trackingFail('SCHEMA');
  let status='UNCONFIRMED',updatedAt=order.registeredAt,items=null,delivery=null,total=null;
  if(updatedAt>now)trackingFail('SCHEMA');
  const milestones=[{status,at:trackingISO(updatedAt)}];
  for(let i=0;i<ids.length;i++){
    // Only columns A-H are read; internal note column I is never read.
    const [id,reference,revision,date,next,itemValue,deliveryValue,totalValue]=tables.activity.getRange(ids[i],1,1,8).getValues()[0];
    const at=trackingDate(date),a=itemValue===''?null:itemValue,b=deliveryValue===''?null:deliveryValue,c=totalValue===''?null:totalValue;
    if(id!==order.id||reference!==order.reference||revision!==i+1||at<updatedAt||at>now||
      !trackingNext(status,order.method).includes(next))trackingFail('SCHEMA');
    if(next==='CONFIRMED'){
      if(!trackingAmount(a)||!trackingAmount(b)||!trackingAmount(c)||a+b!==c||(order.method==='pickup'&&b!==0))trackingFail('SCHEMA');
    }else if(a!==items||b!==delivery||c!==total)trackingFail('SCHEMA');
    items=a;delivery=b;total=c;status=next;updatedAt=at;
    milestones.push({status,at:trackingISO(at)});
  }
  // Exhaustive allowlist. Never return request ID, token hash, sequential ID,
  // names, phones, addresses, item list, original estimate, or internal notes.
  return {reference:order.reference,method:order.method,status,registeredAt:trackingISO(order.registeredAt),
    updatedAt:trackingISO(updatedAt),milestones,
    confirmed:status==='UNCONFIRMED'||status==='CANCELLED'?null:{itemsPaise:items,deliveryPaise:delivery,totalPaise:total}};
}
function trackingLookup(request,tables,now){
  return trackingLookupHash(trackingHash(request.token),tables,now);
}
function trackingLookupHash(hash,tables,now){
  if(!trackingHex(hash,64))trackingFail('DENIED');
  const a=tables.access;
  const row=trackingSingle(a,2,hash,TRACKING_LIMIT.access);
  if(row===null)trackingFail('DENIED');
  const entry=trackingAccessRow(tables,row);
  if(!trackingSame(entry.hash,hash)||trackingSingle(a,1,entry.reference,TRACKING_LIMIT.access)!==row)trackingFail('DENIED');
  trackingActive(entry,now);
  const sourceRow=trackingSingle(tables.register,3,entry.reference,TRACKING_LIMIT.orders);
  if(sourceRow===null)trackingFail('DENIED');
  const order=trackingSource(tables,sourceRow);
  if(order.reference!==entry.reference||trackingSingle(tables.register,1,order.id,TRACKING_LIMIT.orders)!==sourceRow)trackingFail('SCHEMA');
  const sourceHash=tables.register.getRange(sourceRow,20).getValue();
  if(!trackingSame(entry.binding,trackingBinding(sourceHash))||trackingSingle(tables.register,20,sourceHash,TRACKING_LIMIT.orders)!==sourceRow)trackingFail('DENIED');
  return {ok:true,version:TRACKING_VERSION,mode:TRACKING_MODE,expiresAt:trackingISO(entry.expiresAt),order:trackingOrderStatus(tables,order,now)};
}
function trackingParse(event){
  const raw=event&&event.postData&&event.postData.contents;
  if(typeof raw!=='string'||!raw.length||raw.length>TRACKING_LIMIT.body)trackingFail('DENIED');
  // Tokens must never appear in the query string; no JSONP or GET lookup.
  if(event.queryString)trackingFail('DENIED');
  let r;try{r=JSON.parse(raw);}catch{trackingFail('DENIED');}
  if(trackingKeys(r,['version','mode','action','reference','requestId','tokenHash'])&&r.version===TRACKING_VERSION&&r.mode===TRACKING_MODE&&r.action==='enrol'&&
    trackingReference(r.reference)&&trackingHex(r.requestId,32)&&trackingHex(r.tokenHash,64))return r;
  if(trackingKeys(r,['version','mode','action','token'])&&r.version===TRACKING_VERSION&&r.mode===TRACKING_MODE&&r.action==='lookup'&&trackingHex(r.token,64))return r;
  if(typeof orderPushParse==='function'){const push=orderPushParse(r);if(push)return push;}
  trackingFail('DENIED');
}
function trackingRate(request,now){
  // Best-effort cache throttling, under the script lock. Never cache or store
  // raw secrets or customer status. Cache eviction and quota abuse are possible.
  const cache=CacheService.getScriptCache(),bucket=Math.floor(now/60000);
  const global='ve-track-global-'+bucket;
  const hash=trackingHash(request.action==='enrol'?'proof:'+request.requestId:'lookup:'+request.token);
  const per='ve-track-credential-'+bucket+'-'+hash;
  const x=Number(cache.get(global)||0),y=Number(cache.get(per)||0);
  if(!trackingInteger(x,0,TRACKING_LIMIT.globalPerMinute)||!trackingInteger(y,0,TRACKING_LIMIT.credentialPerMinute)||
    x>=TRACKING_LIMIT.globalPerMinute||y>=TRACKING_LIMIT.credentialPerMinute)trackingFail('RETRY');
  cache.put(global,String(x+1),120);cache.put(per,String(y+1),120);
}
function trackingOutput(value){return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);}
function doGet(){
  // Connectivity only. No customer data, schema, keys, or sheet IDs.
  return trackingOutput({ok:true,service:'order-tracking',version:TRACKING_VERSION,mode:TRACKING_MODE});
}
function doPost(event){
  try{
    const request=trackingParse(event);
    if(request.action.startsWith('push_'))return trackingOutput(orderPushHandle(request));
    return trackingLocked(()=>{
      const now=Date.now();
      trackingRate(request,now);
      const tables=trackingOpen();
      return trackingOutput(request.action==='enrol'?trackingEnrol(request,tables,now):trackingLookup(request,tables,now));
    });
  }catch(err){
    // Identical response for malformed, unknown, wrong or revoked credentials;
    // do not log/return exception text, requests, tokens or customer information.
    return trackingOutput({ok:false,version:TRACKING_VERSION,mode:TRACKING_MODE,code:err&&err.code==='DENIED'?'UNAVAILABLE':'RETRY'});
  }
}
// OPTIONAL owner-only revoke, NOT a public action. Keep the row permanently,
// including expired/revoked rows, to prevent the old proof enrolling again.
function revokeTracking(){
  return trackingLocked(()=>{
    const ref=trackingProps().getProperty(TRACKING_REVOKE_PROP)||'';
    if(!trackingReference(ref))throw Error('Set TRACKING_REVOKE_REFERENCE to the public order reference in this PRODUCTION script.');
    const tables=trackingOpen(),row=trackingSingle(tables.access,1,ref,TRACKING_LIMIT.access);
    if(row===null)throw Error('No tracking entry found. Nothing was changed.');
    const entry=trackingAccessRow(tables,row),now=Date.now();
    if(entry.state==='ACTIVE'){
      if(now<entry.issuedAt)throw Error('Invalid clock. Nothing was changed.');
      tables.access.getRange(row,5,1,2).setValues([['REVOKED',new Date(now)]]);
      SpreadsheetApp.flush();
    }
    trackingProps().deleteProperty(TRACKING_REVOKE_PROP);
    console.log('PASS: PRODUCTION tracking link revoked; source records unchanged.');
  });
}
// Optional read-only owner diagnostic. No fictional or live records created.
function verifyTrackingSetup(){
  return trackingLocked(()=>{
    trackingOpen();
    const response=doGet().getContent();
    if(JSON.parse(response).mode!=='PRODUCTION')throw Error('Unexpected tracking mode.');
    console.log('PASS: PRODUCTION tracking setup and source headers verified. No data rows read or changed.');
  });
}
