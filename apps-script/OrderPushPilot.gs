// Phase 17C — customer consent and owner-triggered production outbox.
// No public send action, no broadcast, no source sheet writes.
const ORDER_PUSH_SHEET='Order Push Consent';
const ORDER_PUSH_HEADERS=['Public reference','Tracking token hash','Subscription ID','Consent state','Challenge ID','Challenge digest','Challenge issued (ISO)','Challenge expires (ISO)','Failed attempts','Consent changed (ISO)','Last queued revision'];
const ORDER_PUSH_WINDOW=15*60000, ORDER_PUSH_TTL=5*60000, ORDER_PUSH_MAX=10000;
const ORDER_PUSH_APP='25d16bf7-106c-49c4-a728-ea011b943504'; // existing Cloudflare production app
const ORDER_PUSH_SITE='https://vishwakarma-enterprises.navodaya2152.workers.dev/track.html';
function orderPushUuid(v){return typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)&&v!=='00000000-0000-0000-0000-000000000000';}
function orderPushParse(r){
  if(!r||r.version!==1||r.mode!=='PRODUCTION')return null;
  if(r.action==='push_confirm_tap'&&trackingKeys(r,['version','mode','action','challengeId','browserTicket','tapProof'])&&orderPushUuid(r.challengeId)&&trackingHex(r.browserTicket,64)&&trackingHex(r.tapProof,64))return r;
  if(!trackingHex(r.token,64))return null;
  // An unverified subscription receives only a generic challenge.
  if(['push_stop','push_status'].includes(r.action)&&trackingKeys(r,['version','mode','action','token']))return r;
  if(r.action==='push_begin'&&trackingKeys(r,['version','mode','action','token','subscriptionId'])&&orderPushUuid(r.subscriptionId))return r;
  if(r.action==='push_confirm'&&trackingKeys(r,['version','mode','action','token','code'])&&trackingHex(r.code,8))return r;
  return null;
}
function orderPushConfig(dispatch=false){
  const p=trackingProps();
  if(TRACKING_MODE!=='PRODUCTION'||p.getProperty('ORDER_PUSH_ENROL_ENABLE')!=='ENABLE ORDER PUSH ENROLMENT'||p.getProperty('ORDER_PUSH_PROMO_SEGMENT_CONFIRMED')!=='PROMOTIONS TARGET OPTED IN ONLY'||(dispatch&&p.getProperty('ORDER_PUSH_DISPATCH_ENABLE')!=='ENABLE ORDER PUSH DISPATCH'))trackingFail('DENIED');
  const key=p.getProperty('ORDER_PUSH_REST_KEY')||'';
  if(key.length<24||key.length>512||/\s/.test(key))trackingFail('CONFIG');
  return {app:ORDER_PUSH_APP,key};
}
function orderPushTable(tables){
  const s=tables.ss.getSheetByName(ORDER_PUSH_SHEET);
  if(!trackingHeader(s,ORDER_PUSH_HEADERS,true))trackingFail('SCHEMA');
  trackingCount(s,ORDER_PUSH_MAX);return s;
}
// Owner-only setup. Never runs from a public request; can safely run while disabled.
function setupOrderPush(){
  return trackingLocked(()=>{
    const tables=trackingOpen();let s=tables.ss.getSheetByName(ORDER_PUSH_SHEET);
    if(!s)s=tables.ss.insertSheet(ORDER_PUSH_SHEET);
    if(s.getLastRow()===0){s.getRange(1,1,1,ORDER_PUSH_HEADERS.length).setValues([ORDER_PUSH_HEADERS]).setFontWeight('bold');s.setFrozenRows(1);SpreadsheetApp.flush();}
    orderPushTable(tables);orderPushSetupOutbox(tables);console.log('PASS: private consent and outbox tables ready; existing order and tracking rows untouched.');
  });
}
function orderPushHmac(key,v){return Utilities.computeHmacSha256Signature(v,key,Utilities.Charset.UTF_8).map(b=>((b+256)%256).toString(16).padStart(2,'0')).join('');}
function orderPushDigest(key,id,code){return orderPushHmac(key,'ve-device-confirm-v1:'+id+':'+code);}
function orderPushRow(s,row,reference,hash){
  const range=s.getRange(row,1,1,ORDER_PUSH_HEADERS.length),v=range.getValues()[0];
  if(range.getFormulas()[0].some(Boolean)||!trackingReference(reference)||!trackingHex(hash,64)||v[0]!==reference||!trackingSame(v[1],hash)||!['PENDING','ACTIVE','STOPPED'].includes(v[3])||!trackingInteger(v[8],0,4)||!trackingInteger(v[10],0,20))trackingFail('SCHEMA');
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
  // Durable global limit shared by verification and status messages. No retry loops, no broadcast, no new sends after a lost response.
  const p=trackingProps(),raw=p.getProperty('ORDER_PUSH_SEND_WINDOW')||'[]';let times;
  try{times=JSON.parse(raw);}catch{trackingFail('CONFIG');}
  if(!Array.isArray(times)||times.length>3||times.some(t=>!Number.isSafeInteger(t)||t>now||t<0))trackingFail('CONFIG');
  times=times.filter(t=>now-t<ORDER_PUSH_WINDOW);if(times.length>=3)trackingFail('RETRY');
  p.setProperty('ORDER_PUSH_SEND_WINDOW',JSON.stringify([...times,now]));
}
function orderPushReply(state,expiry){return {ok:true,version:1,mode:'PRODUCTION',state,...(state==='PENDING'?{expiresAt:trackingISO(expiry)}:{})};}
// Separate 256-bit proofs. The browser receives only its order-scoped ticket through
// authenticated status/begin. The push recipient receives only the tap proof.
function orderPushProof(key,kind,id,hash,subscription){return orderPushHmac(key,'ve-tap-v1:'+kind+':'+id+':'+hash+':'+subscription);}
function orderPushPending(v,expires,cfg){
  const reply=orderPushReply('PENDING',expires);
  return cfg?{...reply,challengeId:v[4],browserTicket:orderPushProof(cfg.key,'browser',v[4],v[1],v[2])}:reply;
}
function orderPushConfirmTap(request,now){
  const cfg=orderPushConfig();
  trackingRate({action:'push_confirm',token:request.challengeId},now);
  const tables=trackingOpen(),s=orderPushTable(tables),row=trackingSingle(s,5,request.challengeId,ORDER_PUSH_MAX);
  if(row===null)trackingFail('DENIED');
  const base=s.getRange(row,1,1,2).getValues()[0],old=orderPushRow(s,row,base[0],base[1]),v=old.v.slice();
  if(!['PENDING','ACTIVE'].includes(v[3])||now>=old.expires||now<old.issued||v[8]>=4||trackingSingle(s,2,v[1],ORDER_PUSH_MAX)!==row||trackingSingle(s,1,v[0],ORDER_PUSH_MAX)!==row)trackingFail('DENIED');
  if(!trackingSame(request.browserTicket,orderPushProof(cfg.key,'browser',v[4],v[1],v[2])))trackingFail('DENIED');
  if(!trackingSame(request.tapProof,orderPushProof(cfg.key,'notification',v[4],v[1],v[2])))trackingFail('DENIED');
  const lookup=trackingLookupHash(v[1],tables,now);if(lookup.order.reference!==v[0]||['COMPLETED','CANCELLED'].includes(lookup.order.status))trackingFail('DENIED');
  if(v[3]==='ACTIVE')return orderPushReply('ACTIVE');
  v[3]='ACTIVE';v[5]='';v[9]=trackingISO(now);v[10]=lookup.order.milestones.length-1;orderPushWrite(s,row,v);return orderPushReply('ACTIVE');
}
function orderPushPrepare(request,now){
  trackingRate(request,now);const tables=trackingOpen(),hash=trackingHash(request.token),lookup=trackingLookup(request,tables,now),ref=lookup.order.reference;
  const s=orderPushTable(tables),row=trackingSingle(s,2,hash,ORDER_PUSH_MAX),byRef=trackingSingle(s,1,ref,ORDER_PUSH_MAX);
  if(row!==byRef)trackingFail('SCHEMA');
  const old=row===null?null:orderPushRow(s,row,ref,hash);
  // Opt-out remains available with the send switch off; the private order token authorizes it.
  if(request.action==='push_stop'){
    if(old&&old.v[3]!=='STOPPED'){const v=old.v.slice();v[2]='';v[3]='STOPPED';v[5]='';v[9]=trackingISO(now);orderPushWrite(s,row,v);}
    return {reply:orderPushReply('STOPPED')};
  }
  if(request.action==='push_status'){
    if(old&&old.v[3]==='ACTIVE')return {reply:orderPushReply('ACTIVE')};
    if(old&&old.v[3]==='PENDING'&&now<old.expires&&old.v[8]<4){let cfg;try{cfg=orderPushConfig();}catch{}return {reply:orderPushPending(old.v,old.expires,cfg)};}
    orderPushConfig();if(['COMPLETED','CANCELLED'].includes(lookup.order.status))trackingFail('DENIED');return {reply:orderPushReply('INACTIVE')};
  }
  const cfg=orderPushConfig();
  if(['COMPLETED','CANCELLED'].includes(lookup.order.status))trackingFail('DENIED');
  if(request.action==='push_confirm'){
    if(!old)trackingFail('DENIED');
    // Exact retry after successful confirmation (no further data or sends).
    if(old.v[3]==='ACTIVE')return {reply:orderPushReply('ACTIVE')};
    if(old.v[3]!=='PENDING'||now>=old.expires||now<old.issued||old.v[8]>=4)trackingFail('DENIED');
    const v=old.v.slice();
    if(!trackingSame(v[5],orderPushDigest(cfg.key,v[4],request.code))){v[8]++;v[9]=trackingISO(now);orderPushWrite(s,row,v);trackingFail('DENIED');}
    v[3]='ACTIVE';v[5]='';v[9]=trackingISO(now);v[10]=lookup.order.milestones.length-1;orderPushWrite(s,row,v);return {reply:orderPushReply('ACTIVE')};
  }
  if(old&&old.v[3]==='ACTIVE'){
    if(old.v[2]!==request.subscriptionId)trackingFail('DENIED');return {reply:orderPushReply('ACTIVE')};
  }
  if(old&&now<old.expires){
    if(old.v[3]==='PENDING'&&old.v[2]===request.subscriptionId&&old.v[8]<4)return {reply:orderPushPending(old.v,old.expires,cfg)};
    trackingFail('RETRY');
  }
  orderPushReserveLimit(now);
  const id=Utilities.getUuid().toLowerCase();if(!orderPushUuid(id))trackingFail('CONFIG');
  const code=orderPushHmac(cfg.key,'ve-device-code-v1:'+id+':'+hash+':'+request.subscriptionId).slice(0,8),expiry=now+ORDER_PUSH_TTL;
  const v=[ref,hash,request.subscriptionId,'PENDING',id,orderPushDigest(cfg.key,id,code),trackingISO(now),trackingISO(expiry),0,trackingISO(now),lookup.order.milestones.length-1];
  orderPushWrite(s,row===null?s.getLastRow()+1:row,v);
  return {reply:orderPushPending(v,expiry,cfg),send:{cfg,id,code,tapProof:orderPushProof(cfg.key,'notification',id,hash,request.subscriptionId),subscriptionId:request.subscriptionId}};
}
function orderPushSendChallenge(send){
  // No order reference, tracking token, customer details or subscription aliases leave for OneSignal.
  // Single exact subscription, generic short-lived challenge, no notification retries.
  // Check the kill switch and bound app again immediately before the request.
  const cfg=orderPushConfig();if(cfg.app!==send.cfg.app||!trackingSame(cfg.key,send.cfg.key))trackingFail('CONFIG');
  const current=trackingLocked(()=>{const tables=trackingOpen(),s=orderPushTable(tables),row=trackingSingle(s,5,send.id,ORDER_PUSH_MAX);if(row===null)return false;const base=s.getRange(row,1,1,2).getValues()[0],r=orderPushRow(s,row,base[0],base[1]);return r.v[3]==='PENDING'&&r.v[2]===send.subscriptionId&&Date.now()<r.expires&&trackingLookupHash(r.v[1],tables,Date.now()).order.reference===r.v[0];});
  if(!current)trackingFail('DENIED');
  const payload={app_id:cfg.app,include_subscription_ids:[send.subscriptionId],target_channel:'push',headings:{en:'Vishwakarma Enterprises — सत्यापन'},contents:{en:'सूचना चालू करने के लिए टैप करें। कोड: '+send.code},url:'https://vishwakarma-enterprises.navodaya2152.workers.dev/order-notification-verify.html#'+send.id+':'+send.tapProof,ttl:300,idempotency_key:send.id};
  let response;try{response=UrlFetchApp.fetch('https://api.onesignal.com/notifications',{method:'post',contentType:'application/json',headers:{Authorization:'Key '+cfg.key},payload:JSON.stringify(payload),muteHttpExceptions:true,followRedirects:false});}catch{trackingFail('RETRY');}
  if(response.getResponseCode()<200||response.getResponseCode()>=300)trackingFail('RETRY');
  let data;try{data=JSON.parse(response.getContentText());}catch{trackingFail('RETRY');}
  if(!data||!orderPushUuid(data.id)||data.errors)trackingFail('RETRY');
}
function orderPushHandle(request){
  // Do not hold the existing tracking lock during a provider network operation.
  if(!['push_stop','push_status'].includes(request.action))orderPushConfig(); // disabled requests do not read order data
  if(request.action==='push_confirm_tap')return trackingLocked(()=>orderPushConfirmTap(request,Date.now()));
  const prepared=trackingLocked(()=>orderPushPrepare(request,Date.now()));
  if(prepared.send)orderPushSendChallenge(prepared.send);
  return prepared.reply;
}

// Private outbox, written only from the authenticated tracking source by the owner's clock trigger.
// Generation (challenge UUID) prevents a previously opted-out device receiving a queued event.
const ORDER_PUSH_OUTBOX='Order Push Outbox', ORDER_PUSH_OUTBOX_MAX=50000;
const ORDER_PUSH_OUTBOX_HEADERS=['Event key','Tracking token hash','Consent generation','Revision','Status','Idempotency UUID','State','Created ISO','Retry after ISO','Attempts'];
const ORDER_PUSH_TEXT={UNCONFIRMED:'ऑर्डर प्राप्त हुआ',CONFIRMED:'ऑर्डर की पुष्टि हुई',READY:'ऑर्डर तैयार है',OUT_FOR_DELIVERY:'ऑर्डर डिलीवरी के लिए निकल गया है',COMPLETED:'ऑर्डर पूरा हुआ',CANCELLED:'ऑर्डर रद्द हुआ'};
function orderPushOutbox(tables){
  const s=tables.ss.getSheetByName(ORDER_PUSH_OUTBOX);
  if(!trackingHeader(s,ORDER_PUSH_OUTBOX_HEADERS,true))trackingFail('SCHEMA');
  trackingCount(s,ORDER_PUSH_OUTBOX_MAX);return s;
}
function orderPushSetupOutbox(tables){
  let s=tables.ss.getSheetByName(ORDER_PUSH_OUTBOX);
  if(!s)s=tables.ss.insertSheet(ORDER_PUSH_OUTBOX);
  if(!s.getLastRow()){s.getRange(1,1,1,ORDER_PUSH_OUTBOX_HEADERS.length).setValues([ORDER_PUSH_OUTBOX_HEADERS]).setFontWeight('bold');s.setFrozenRows(1);SpreadsheetApp.flush();}
  orderPushOutbox(tables);
}
function orderPushEventKey(hash,generation,revision){return trackingHash('ve-order-event-v1:'+hash+':'+generation+':'+revision);}
function orderPushEvent(s,row){
  const range=s.getRange(row,1,1,10),v=range.getValues()[0];
  if(range.getFormulas()[0].some(Boolean)||!trackingHex(v[1],64)||!orderPushUuid(v[2])||!trackingInteger(v[3],1,20)||!Object.prototype.hasOwnProperty.call(ORDER_PUSH_TEXT,v[4])||!orderPushUuid(v[5])||!['QUEUED','SENDING','ACCEPTED','FAILED','DISCARDED'].includes(v[6])||!trackingInteger(v[9],0,3)||v[0]!==orderPushEventKey(v[1],v[2],v[3]))trackingFail('SCHEMA');
  trackingDate(v[7]);trackingDate(v[8]);return v;
}
function orderPushEventWrite(s,row,v){
  if(row-1>ORDER_PUSH_OUTBOX_MAX)trackingFail('RETRY');
  if(row>s.getMaxRows())s.insertRowsAfter(s.getMaxRows(),Math.max(100,row-s.getMaxRows()));
  s.getRange(row,1,1,3).setNumberFormat('@');s.getRange(row,5,1,5).setNumberFormat('@');
  s.getRange(row,1,1,10).setValues([v]);SpreadsheetApp.flush();
}
function orderPushClear(s,row,v,now){v[2]='';v[3]='STOPPED';v[5]='';v[9]=trackingISO(now);orderPushWrite(s,row,v);}
function orderPushScan(tables,now){
  const s=orderPushTable(tables),out=orderPushOutbox(tables),n=trackingCount(s,ORDER_PUSH_MAX),p=trackingProps();
  let cursor=Number(p.getProperty('ORDER_PUSH_SCAN_CURSOR')||0);
  if(!trackingInteger(cursor,0,ORDER_PUSH_MAX))trackingFail('CONFIG');
  for(let i=0;i<Math.min(20,n);i++){
    const row=2+((cursor+i)%n),base=s.getRange(row,1,1,2).getValues()[0];
    const {v,expires}=orderPushRow(s,row,base[0],base[1]);
    if(v[3]==='STOPPED')continue;
    if(v[3]==='PENDING'){if(now>=expires)orderPushClear(s,row,v,now);continue;}
    if(trackingSingle(s,2,v[1],ORDER_PUSH_MAX)!==row||trackingSingle(s,1,v[0],ORDER_PUSH_MAX)!==row)trackingFail('SCHEMA');
    let order;try{order=trackingLookupHash(v[1],tables,now).order;}catch(e){if(e.code==='DENIED'){orderPushClear(s,row,v,now);continue;}throw e;}
    if(order.reference!==v[0])trackingFail('SCHEMA');
    const revision=order.milestones.length-1;
    if(revision<v[10])trackingFail('SCHEMA');
    if(revision===v[10])continue;
    const key=orderPushEventKey(v[1],v[4],revision),existing=trackingSingle(out,1,key,ORDER_PUSH_OUTBOX_MAX);
    if(existing===null)orderPushEventWrite(out,out.getLastRow()+1,[key,v[1],v[4],revision,order.status,Utilities.getUuid().toLowerCase(),'QUEUED',trackingISO(now),trackingISO(now),0]);
    else if(orderPushEvent(out,existing)[4]!==order.status)trackingFail('SCHEMA');
    // Flush event first: a crash before advancing the cursor cannot duplicate it.
    v[10]=revision;orderPushWrite(s,row,v);
  }
  if(n)p.setProperty('ORDER_PUSH_SCAN_CURSOR',String((cursor+Math.min(20,n))%n));
}
function orderPushEligible(tables,v,now){
  const s=orderPushTable(tables),row=trackingSingle(s,2,v[1],ORDER_PUSH_MAX);
  if(row===null)return null;
  const base=s.getRange(row,1,1,2).getValues()[0],c=orderPushRow(s,row,base[0],v[1]).v;
  if(c[3]!=='ACTIVE'||c[4]!==v[2]||trackingSingle(s,1,c[0],ORDER_PUSH_MAX)!==row)return null;
  let order;try{order=trackingLookupHash(v[1],tables,now).order;}catch(e){if(e.code==='DENIED'){orderPushClear(s,row,c,now);return null;}throw e;}
  if(order.reference!==c[0]||order.milestones.length-1!==v[3]||order.status!==v[4])return null;
  return {s,row,c,subscriptionId:c[2]};
}
function orderPushClaim(now){
  const cfg=orderPushConfig(true),tables=trackingOpen();orderPushScan(tables,now);
  const out=orderPushOutbox(tables);
  const rows=[...trackingMatches(out,7,'QUEUED',ORDER_PUSH_OUTBOX_MAX),...trackingMatches(out,7,'SENDING',ORDER_PUSH_OUTBOX_MAX)].sort((a,b)=>a-b).slice(0,20);
  for(const row of rows){
    const v=orderPushEvent(out,row);if(trackingDate(v[8])>now)continue;
    const binding=orderPushEligible(tables,v,now);
    if(!binding||now-trackingDate(v[7])>=86400000||v[9]>=3){
      v[6]=binding?'FAILED':'DISCARDED';orderPushEventWrite(out,row,v);
      if(binding&&['COMPLETED','CANCELLED'].includes(v[4]))orderPushClear(binding.s,binding.row,binding.c,now);
      continue;
    }
    if(trackingSingle(out,1,v[0],ORDER_PUSH_OUTBOX_MAX)!==row)trackingFail('SCHEMA');
    orderPushReserveLimit(now);v[6]='SENDING';v[8]=trackingISO(now+10*60000);v[9]++;orderPushEventWrite(out,row,v);
    return {cfg,v,subscriptionId:binding.subscriptionId};
  }
  return null;
}
function orderPushSendStatus(job){
  const cfg=orderPushConfig(true);
  if(!trackingSame(cfg.key,job.cfg.key))return 'RETRY';
  // Recheck consent immediately before network operation. A request already in flight cannot be recalled.
  const allowed=trackingLocked(()=>{
    const tables=trackingOpen(),out=orderPushOutbox(tables),row=trackingSingle(out,1,job.v[0],ORDER_PUSH_OUTBOX_MAX);
    if(row===null)return false;
    const v=orderPushEvent(out,row),b=orderPushEligible(tables,v,Date.now());
    return v[6]==='SENDING'&&v[9]===job.v[9]&&b&&b.subscriptionId===job.subscriptionId;
  });
  if(!allowed)return 'DISCARDED';
  orderPushConfig(true);
  const payload={app_id:cfg.app,include_subscription_ids:[job.subscriptionId],target_channel:'push',headings:{en:'Vishwakarma Enterprises'},contents:{en:ORDER_PUSH_TEXT[job.v[4]]+' — मेरे ऑर्डर में देखें।'},url:ORDER_PUSH_SITE,ttl:3600,idempotency_key:job.v[5]};
  try{
    const r=UrlFetchApp.fetch('https://api.onesignal.com/notifications',{method:'post',contentType:'application/json',headers:{Authorization:'Key '+cfg.key},payload:JSON.stringify(payload),muteHttpExceptions:true,followRedirects:false});
    const code=r.getResponseCode();
    if(code===429||code>=500)return 'RETRY';
    if(code<200||code>=300)return 'FAILED';
    const data=JSON.parse(r.getContentText());return data&&orderPushUuid(data.id)&&!data.errors?'ACCEPTED':'FAILED';
  }catch{return 'RETRY';}
}
function orderPushFinish(job,result,now){
  const tables=trackingOpen(),out=orderPushOutbox(tables),row=trackingSingle(out,1,job.v[0],ORDER_PUSH_OUTBOX_MAX);
  if(row===null)trackingFail('SCHEMA');
  const v=orderPushEvent(out,row);
  if(v[6]!=='SENDING'||v[9]!==job.v[9])return;
  v[6]=result==='RETRY'?(v[9]>=3?'FAILED':'QUEUED'):result;orderPushEventWrite(out,row,v);
  if(['ACCEPTED','FAILED','DISCARDED'].includes(v[6])&&['COMPLETED','CANCELLED'].includes(v[4])){
    const b=orderPushEligible(tables,v,now);if(b)orderPushClear(b.s,b.row,b.c,now);
  }
}
// Install from the owner editor. Neither this function nor dispatch is reachable through doPost.
function installOrderPushTrigger(){
  trackingLocked(()=>{const tables=trackingOpen();orderPushTable(tables);orderPushOutbox(tables);
    if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='orderPushDispatchTick'))ScriptApp.newTrigger('orderPushDispatchTick').timeBased().everyMinutes(5).create();
  });
}
function orderPushDispatchTick(){
  try{
    orderPushConfig(true);
    const job=trackingLocked(()=>orderPushClaim(Date.now()));
    if(job){const result=orderPushSendStatus(job);trackingLocked(()=>orderPushFinish(job,result,Date.now()));}
  }catch(e){if(e.code!=='DENIED'&&e.code!=='RETRY')console.warn('Order push dispatch paused: check private configuration or schema.');}
}
