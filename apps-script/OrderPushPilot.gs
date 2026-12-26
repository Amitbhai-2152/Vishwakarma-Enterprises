// Phase 17B — restricted PRODUCTION owner pilot. Deploy only with TrackingProduction.gs.
// No automatic status sender, customer audience, broadcasts, dashboard changes or customer aliases.
const ORDER_PUSH_SHEET='Order Push PILOT';
const ORDER_PUSH_HEADERS=['Public reference','Tracking token hash','Subscription ID','Consent state','Challenge ID','Challenge digest','Challenge issued (ISO)','Challenge expires (ISO)','Failed attempts','Consent changed (ISO)'];
const ORDER_PUSH_WINDOW=15*60000, ORDER_PUSH_TTL=5*60000, ORDER_PUSH_MAX=10000;
const ORDER_PUSH_APP='25d16bf7-106c-49c4-a728-ea011b943504'; // existing Cloudflare production app
const ORDER_PUSH_SITE='https://vishwakarma-enterprises.navodaya2152.workers.dev/track.html';
function orderPushUuid(v){return typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)&&v!=='00000000-0000-0000-0000-000000000000';}
function orderPushParse(r){
  if(!r||r.version!==1||r.mode!=='PRODUCTION'||!trackingHex(r.token,64))return null;
  // The browser cannot choose a recipient. Only the owner's pre-bound device can receive a challenge.
  if(['push_stop','push_begin','push_status'].includes(r.action)&&trackingKeys(r,['version','mode','action','token']))return r;
  if(r.action==='push_confirm'&&trackingKeys(r,['version','mode','action','token','code'])&&trackingHex(r.code,8))return r;
  return null;
}
function orderPushIdentity(requireBound=true){
  const p=trackingProps(),ref=p.getProperty('ORDER_PUSH_PILOT_REFERENCE')||'',subscriptionId=p.getProperty('ORDER_PUSH_PILOT_SUBSCRIPTION_ID')||'';
  if(TRACKING_MODE!=='PRODUCTION'||!trackingReference(ref)||!orderPushUuid(subscriptionId))trackingFail('CONFIG');
  const fingerprint=trackingHash('ve-pilot-v1:'+ORDER_PUSH_APP+':'+ref+':'+subscriptionId);
  if(requireBound&&!trackingSame(p.getProperty('ORDER_PUSH_PILOT_BOUND')||'',fingerprint))trackingFail('CONFIG');
  return {ref,subscriptionId,fingerprint};
}
function orderPushConfig(){
  const p=trackingProps();
  if(p.getProperty('ORDER_PUSH_PILOT_ENABLE')!=='ENABLE OWNER ORDER PUSH PILOT')trackingFail('DENIED');
  const identity=orderPushIdentity(),key=p.getProperty('ORDER_PUSH_PILOT_REST_KEY')||'';
  if(key.length<24||key.length>512||/\s/.test(key))trackingFail('CONFIG');
  return {app:ORDER_PUSH_APP,key,...identity};
}
function orderPushTable(tables){
  const s=tables.ss.getSheetByName(ORDER_PUSH_SHEET);
  if(!trackingHeader(s,ORDER_PUSH_HEADERS,true))trackingFail('SCHEMA');
  trackingCount(s,ORDER_PUSH_MAX);return s;
}
// Owner-only setup. Never runs from a public request; can safely run while disabled.
function setupOrderPushPilot(){
  return trackingLocked(()=>{
    const tables=trackingOpen();let s=tables.ss.getSheetByName(ORDER_PUSH_SHEET);
    if(!s)s=tables.ss.insertSheet(ORDER_PUSH_SHEET);
    if(s.getLastRow()===0){s.getRange(1,1,1,ORDER_PUSH_HEADERS.length).setValues([ORDER_PUSH_HEADERS]).setFontWeight('bold');s.setFrozenRows(1);SpreadsheetApp.flush();}
    orderPushTable(tables);console.log('PASS: isolated owner pilot order push table ready; existing order and tracking rows untouched.');
  });
}
// Owner-only: bind one genuine existing, nonterminal order and the owner's subscribed device.
function bindOrderPushPilot(){
  return trackingLocked(()=>{
    const tables=trackingOpen();orderPushTable(tables);
    const p=trackingProps(),i=orderPushIdentity(false),bound=p.getProperty('ORDER_PUSH_PILOT_BOUND');
    if(p.getProperty('ORDER_PUSH_PILOT_ENABLE')||(bound&&bound!==i.fingerprint))trackingFail('CONFIG');
    const row=trackingSingle(tables.access,1,i.ref,TRACKING_LIMIT.access);
    if(row===null)trackingFail('DENIED');
    const entry=trackingAccessRow(tables,row),now=Date.now();trackingActive(entry,now);
    const sourceRow=trackingSingle(tables.register,3,i.ref,TRACKING_LIMIT.orders);
    if(sourceRow===null)trackingFail('DENIED');
    const order=trackingSource(tables,sourceRow),sourceHash=tables.register.getRange(sourceRow,20).getValue();
    if(!trackingSame(entry.binding,trackingBinding(sourceHash))||trackingSingle(tables.register,20,sourceHash,TRACKING_LIMIT.orders)!==sourceRow||trackingSingle(tables.register,1,order.id,TRACKING_LIMIT.orders)!==sourceRow)trackingFail('DENIED');
    if(['COMPLETED','CANCELLED'].includes(trackingOrderStatus(tables,order,now).status))trackingFail('DENIED');
    p.setProperty('ORDER_PUSH_PILOT_BOUND',i.fingerprint);console.log('PASS: single existing order and owner device bound; sending remains off.');
  });
}
function orderPushHmac(key,v){return Utilities.computeHmacSha256Signature(v,key,Utilities.Charset.UTF_8).map(b=>((b+256)%256).toString(16).padStart(2,'0')).join('');}
function orderPushDigest(key,id,code){return orderPushHmac(key,'ve-device-confirm-v1:'+id+':'+code);}
function orderPushRow(s,row,reference,hash){
  const range=s.getRange(row,1,1,ORDER_PUSH_HEADERS.length),v=range.getValues()[0];
  if(range.getFormulas()[0].some(Boolean)||v[0]!==reference||!trackingSame(v[1],hash)||!['PENDING','ACTIVE','STOPPED'].includes(v[3])||!trackingInteger(v[8],0,4))trackingFail('SCHEMA');
  const issued=trackingDate(v[6]),expires=trackingDate(v[7]);trackingDate(v[9]);
  if(expires-issued!==ORDER_PUSH_TTL||!orderPushUuid(v[4]))trackingFail('SCHEMA');
  if(v[3]==='PENDING'?(!orderPushUuid(v[2])||!trackingHex(v[5],64)):v[3]==='ACTIVE'?(!orderPushUuid(v[2])||v[5]!==''):(v[2]!==''||v[5]!==''))trackingFail('SCHEMA');
  return {v,issued,expires};
}
function orderPushWrite(s,row,v){
  if(row-1>ORDER_PUSH_MAX)trackingFail('RETRY');
  if(row>s.getMaxRows())s.insertRowsAfter(s.getMaxRows(),Math.max(100,row-s.getMaxRows()));
  s.getRange(row,1,1,8).setNumberFormat('@');s.getRange(row,10).setNumberFormat('@');
  s.getRange(row,1,1,ORDER_PUSH_HEADERS.length).setValues([v]);SpreadsheetApp.flush();
}
function orderPushReserveLimit(now){
  // Durable, tiny owner-pilot global limit. No retry loops, no broadcast, no new sends after a lost response.
  const p=trackingProps(),raw=p.getProperty('ORDER_PUSH_PILOT_SEND_WINDOW')||'[]';let times;
  try{times=JSON.parse(raw);}catch{trackingFail('CONFIG');}
  if(!Array.isArray(times)||times.length>3||times.some(t=>!Number.isSafeInteger(t)||t>now||t<0))trackingFail('CONFIG');
  times=times.filter(t=>now-t<ORDER_PUSH_WINDOW);if(times.length>=3)trackingFail('RETRY');
  p.setProperty('ORDER_PUSH_PILOT_SEND_WINDOW',JSON.stringify([...times,now]));
}
function orderPushReply(state,expiry){return {ok:true,version:1,mode:'PRODUCTION',state,...(state==='PENDING'?{expiresAt:trackingISO(expiry)}:{})};}
function orderPushPrepare(request,now){
  trackingRate(request,now);const tables=trackingOpen(),hash=trackingHash(request.token),lookup=trackingLookup(request,tables,now),ref=lookup.order.reference;
  const identity=orderPushIdentity();if(!trackingSame(ref,identity.ref))trackingFail('DENIED');
  request={...request,subscriptionId:identity.subscriptionId};
  const s=orderPushTable(tables),row=trackingSingle(s,2,hash,ORDER_PUSH_MAX),byRef=trackingSingle(s,1,ref,ORDER_PUSH_MAX);
  if(row!==byRef)trackingFail('SCHEMA');
  const old=row===null?null:orderPushRow(s,row,ref,hash);
  // Opt-out remains available with the send switch off; the private order token authorizes it.
  if(request.action==='push_stop'){
    if(old&&old.v[3]!=='STOPPED'){const v=old.v.slice();v[2]='';v[3]='STOPPED';v[5]='';v[9]=trackingISO(now);orderPushWrite(s,row,v);}
    return {reply:orderPushReply('STOPPED')};
  }
  const cfg=orderPushConfig();
  if(['COMPLETED','CANCELLED'].includes(lookup.order.status))trackingFail('DENIED');
  if(request.action==='push_status'){
    if(old&&old.v[2]===request.subscriptionId&&old.v[3]==='ACTIVE')return {reply:orderPushReply('ACTIVE')};
    if(old&&old.v[2]===request.subscriptionId&&old.v[3]==='PENDING'&&now<old.expires&&old.v[8]<4)return {reply:orderPushReply('PENDING',old.expires)};
    return {reply:orderPushReply('INACTIVE')};
  }
  if(request.action==='push_confirm'){
    if(!old||old.v[2]!==request.subscriptionId)trackingFail('DENIED');
    // Exact retry after successful confirmation (no further data or sends).
    if(old.v[3]==='ACTIVE')return {reply:orderPushReply('ACTIVE')};
    if(old.v[3]!=='PENDING'||now>=old.expires||now<old.issued||old.v[8]>=4)trackingFail('DENIED');
    const v=old.v.slice();
    if(!trackingSame(v[5],orderPushDigest(cfg.key,v[4],request.code))){v[8]++;v[9]=trackingISO(now);orderPushWrite(s,row,v);trackingFail('DENIED');}
    v[3]='ACTIVE';v[5]='';v[9]=trackingISO(now);orderPushWrite(s,row,v);return {reply:orderPushReply('ACTIVE')};
  }
  if(old&&old.v[3]==='ACTIVE'){
    if(old.v[2]!==request.subscriptionId)trackingFail('DENIED');return {reply:orderPushReply('ACTIVE')};
  }
  if(old&&now<old.expires){
    if(old.v[3]==='PENDING'&&old.v[2]===request.subscriptionId&&old.v[8]<4)return {reply:orderPushReply('PENDING',old.expires)};
    trackingFail('RETRY');
  }
  orderPushReserveLimit(now);
  const id=Utilities.getUuid().toLowerCase();if(!orderPushUuid(id))trackingFail('CONFIG');
  const code=orderPushHmac(cfg.key,'ve-device-code-v1:'+id+':'+hash+':'+request.subscriptionId).slice(0,8),expiry=now+ORDER_PUSH_TTL;
  const v=[ref,hash,request.subscriptionId,'PENDING',id,orderPushDigest(cfg.key,id,code),trackingISO(now),trackingISO(expiry),0,trackingISO(now)];
  orderPushWrite(s,row===null?s.getLastRow()+1:row,v);
  return {reply:orderPushReply('PENDING',expiry),send:{cfg,id,code,subscriptionId:request.subscriptionId}};
}
function orderPushSendChallenge(send){
  // No order reference, tracking token, customer details or subscription aliases leave for OneSignal.
  // Single exact subscription, generic short-lived challenge, no notification retries.
  // Check the kill switch and bound app again immediately before the request.
  const cfg=orderPushConfig();if(cfg.app!==send.cfg.app||cfg.subscriptionId!==send.subscriptionId||cfg.fingerprint!==send.cfg.fingerprint||!trackingSame(cfg.key,send.cfg.key))trackingFail('CONFIG');
  const payload={app_id:cfg.app,include_subscription_ids:[send.subscriptionId],target_channel:'push',headings:{en:'Vishwakarma Enterprises — verification'},contents:{en:'Device verification code: '+send.code},url:ORDER_PUSH_SITE,ttl:300,idempotency_key:send.id};
  let response;try{response=UrlFetchApp.fetch('https://api.onesignal.com/notifications',{method:'post',contentType:'application/json',headers:{Authorization:'Key '+cfg.key},payload:JSON.stringify(payload),muteHttpExceptions:true,followRedirects:false});}catch{trackingFail('RETRY');}
  if(response.getResponseCode()<200||response.getResponseCode()>=300)trackingFail('RETRY');
  let data;try{data=JSON.parse(response.getContentText());}catch{trackingFail('RETRY');}
  if(!data||!orderPushUuid(data.id)||data.errors)trackingFail('RETRY');
}
function orderPushHandle(request){
  // Do not hold the existing tracking lock during a provider network operation.
  if(request.action!=='push_stop')orderPushConfig(); // disabled requests do not read order data
  const prepared=trackingLocked(()=>orderPushPrepare(request,Date.now()));
  if(prepared.send)orderPushSendChallenge(prepared.send);
  return prepared.reply;
}
