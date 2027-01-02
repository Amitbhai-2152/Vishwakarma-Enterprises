// Google Apps Script adapter. Build Code.gs; do not paste this file alone.
const REG_SHEET='Estimate Register';
const REG_ID_PROPERTY='PRIVATE_REGISTER_SPREADSHEET_ID';
const REG_SEQ_PROPERTY='PRIVATE_REGISTER_HIGH_WATER';
const REG_CONTROLS='https://raw.githubusercontent.com/Amitbhai-2152/Vishwakarma-Enterprises/main/data/catalogue-controls.json';
const REG_TEST_CONTROLS='https://raw.githubusercontent.com/Amitbhai-2152/Vishwakarma-Enterprises/phase11a2-catalogue-controls/data/catalogue-controls.json';
const REG_OFFERS='https://raw.githubusercontent.com/Amitbhai-2152/Vishwakarma-Enterprises/main/data/offers.json';

// Owner: run once from the private Sheet's Extensions > Apps Script editor.
// Does not delete, replace, or reset existing rows. Do not deploy as a separate
// project against the same sheet (script locks are project-specific).
function setupRegister(){
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  if(!ss)throw Error('Open Apps Script from a private Google spreadsheet.');
  const props=PropertiesService.getScriptProperties();
  const prior=props.getProperty(REG_ID_PROPERTY);
  if(prior&&prior!==ss.getId())throw Error('This script is linked to another spreadsheet.');
  let sheet=ss.getSheetByName(REG_SHEET);
  if(!sheet)sheet=ss.insertSheet(REG_SHEET);
  if(sheet.getLastRow()===0){
    sheet.getRange(1,1,1,REGISTER_HEADERS.length).setValues([REGISTER_HEADERS])
      .setBackground('#123b64').setFontColor('#ffffff').setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1,155);sheet.setColumnWidth(3,160);sheet.setColumnWidth(4,200);
    sheet.setColumnWidths(5,6,190);sheet.setColumnWidths(11,8,150);sheet.setColumnWidth(19,330);
    [1,3,6,7,8,9,10,17,18,19,20,21].forEach(c=>sheet.getRange(2,c,sheet.getMaxRows()-1,1).setNumberFormat('@'));
    sheet.getRange(2,4,sheet.getMaxRows()-1,2).setNumberFormat('dd/MM/yyyy HH:mm:ss');
    sheet.getRange(2,11,sheet.getMaxRows()-1,1).setNumberFormat('₹#,##0.00');
    sheet.getRange(2,13,sheet.getMaxRows()-1,4).setNumberFormat('₹#,##0.00');
    sheet.hideColumns(20,2);
  }
  assertHeader(sheet);
  ss.setSpreadsheetTimeZone('Asia/Kolkata');
  props.setProperty(REG_ID_PROPERTY,ss.getId());
  SpreadsheetApp.flush();
}
function assertHeader(sheet){
  if(!sheet||sheet.getLastRow()<1||JSON.stringify(sheet.getRange(1,1,1,REGISTER_HEADERS.length).getValues()[0])!==JSON.stringify(REGISTER_HEADERS))
    throw registerError('REGISTER_UNAVAILABLE');
}
function registerSheet(){
  const id=PropertiesService.getScriptProperties().getProperty(REG_ID_PROPERTY);
  if(!id)throw registerError('REGISTER_UNAVAILABLE');
  const sheet=SpreadsheetApp.openById(id).getSheetByName(REG_SHEET);
  assertHeader(sheet);return sheet;
}
function readIndex(sheet){
  const count=sheet.getLastRow()-1;
  if(count<1)return [];
  const left=sheet.getRange(2,1,count,7).getValues(),right=sheet.getRange(2,20,count,2).getValues();
  return left.map((r,i)=>{r[19]=right[i][0];r[20]=right[i][1];return r;});
}
function hashText(text){
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,text,Utilities.Charset.UTF_8)
    .map(b=>((b+256)%256).toString(16).padStart(2,'0')).join('');
}
function result(value){return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);}
function doGet(){return result({ok:true,version:REGISTER_VERSION,service:'estimate-register'});}
function withRegisterLock(task){
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(15000))throw registerError('RETRY');
  try{return task();}finally{lock.releaseLock();}
}
function getHighWater(){
  const v=PropertiesService.getScriptProperties().getProperty(REG_SEQ_PROPERTY);
  return v===null?0:Number(v);
}
function loadPublishedData(){
  // Only these owner-controlled fixed URLs are ever fetched, never client URLs.
  const props=PropertiesService.getScriptProperties();
  const test=props.getProperty('CATALOGUE_CONTROLS_TEST');
  // A test override cannot be enabled against the production register.
  if(test!==null&&(test!=='true'||SpreadsheetApp.openById(props.getProperty(REG_ID_PROPERTY)).getName()!=='Vishwakarma Enterprises – Estimate Register (TEST)'))throw registerError('DATA_UNAVAILABLE');
  const urls=[CATALOGUE_URL,REG_OFFERS,test==='true'?REG_TEST_CONTROLS:REG_CONTROLS].map(url=>({url:url+'?v='+Date.now(),muteHttpExceptions:true,followRedirects:true}));
  const replies=UrlFetchApp.fetchAll(urls);
  if(replies.some(r=>r.getResponseCode()!==200))throw registerError('DATA_UNAVAILABLE');
  const raw=JSON.parse(replies[0].getContentText());
  if(!Array.isArray(raw))throw registerError('DATA_UNAVAILABLE');
  const products=raw.map((item,index)=>normalizeProduct(item?.id||'P'+(index+1),item||{})).filter(p=>p.status!=='hidden');
  let controls;try{controls=validateStoreControls(JSON.parse(replies[2].getContentText()));}catch{throw registerError('DATA_UNAVAILABLE');}
  return {products:applyCatalogueControls(products,controls.mrpMode),controls,rules:validateOffers(JSON.parse(replies[1].getContentText()))};
}
// Only the existing bound register's exact title chooses the fixed configuration URL.
function loadDeliverySettings(method){
  if(method!=='delivery')return deliveryDefaults();
  const props=PropertiesService.getScriptProperties();
  const book=SpreadsheetApp.openById(props.getProperty(REG_ID_PROPERTY));
  const title=book.getName();
  if(!['Vishwakarma Enterprises – Estimate Register','Vishwakarma Enterprises – Estimate Register (TEST)'].includes(title))throw registerError('DATA_UNAVAILABLE');
  const branch=title.endsWith(' (TEST)')?'ve-test-customer':'main';
  const url='https://raw.githubusercontent.com/Amitbhai-2152/Vishwakarma-Enterprises/'+branch+'/data/delivery-settings.json?v='+Date.now();
  try{const response=UrlFetchApp.fetch(url,{muteHttpExceptions:true,followRedirects:true});if(response.getResponseCode()!==200)throw Error();return validateDeliverySettings(JSON.parse(response.getContentText()));}catch{throw registerError('DATA_UNAVAILABLE');}
}
function doPost(event){
  try{
    const raw=event?.postData?.contents;
    if(typeof raw!=='string'||raw.length>REG_LIMITS.body)throw registerError('BAD_REQUEST');
    let body;try{body=JSON.parse(raw);}catch{throw registerError('BAD_REQUEST');}
    if(body?.bridge==='restrictions')return rstBridge(body);
    const staff=['staff-price-prod','staff-price-prod-probe','staff-service-prod'].includes(body?.bridge)?staffPriceAuthorize(body,Date.now()):null;
    if(staff?.probe){registerSheet();return result({ok:true,service:'staff-price-prod',version:1,walkInAvailable:true});}
    const request=staff?staff.request:cleanRegistration(body);
    const service=staff?.serviceSchemaVersion===1;
    const keyHash=hashText(request.requestId),payloadHash=hashText(JSON.stringify(staff?{source:service?'STAFF_SERVICE_PRODUCTION':'STAFF_PRODUCTION',...staff}:request));
    const ack=()=>({...publicAck(request),...(service?{serviceBillingSaved:true}:{})});
    const verify=(published,deliverySettings,now)=>service?staffServiceVerify(staff,published.products,now):staff?
      staffPriceVerify(staff,published.products,published.controls.offers?published.rules:[],now,deliverySettings,published.controls.minDelivery*100):
      verifyRegistration(request,published.products,published.rules,now,deliverySettings,published.controls.minDelivery*100);
    // A lost response can be retried even after MRP changes; only the exact
    // previously committed request can receive its existing acknowledgement.
    const already=withRegisterLock(()=>{
      if(staff)staffPriceAuthorize(body,Date.now());
      const sheet=registerSheet();
      const now=Date.now(),decision=registerDecision(readIndex(sheet),request,keyHash,payloadHash,now,getHighWater());
      if(!decision.existing)rstOrderCheck(request.contact.mobile,now);
      return decision.existing;
    });
    if(already)return result(ack());
    const published=loadPublishedData();
    const deliverySettings=loadDeliverySettings(request.estimate.delivery.method);
    verify(published,deliverySettings,Date.now());
    return withRegisterLock(()=>{
      const sheet=registerSheet(),now=Date.now();
      if(staff)staffPriceAuthorize(body,now);
      const decision=registerDecision(readIndex(sheet),request,keyHash,payloadHash,now,getHighWater());
      if(!decision.existing){
        rstOrderCheck(request.contact.mobile,now);
        // Revalidate time-limited promotions after waiting for the lock.
        const record=verify(published,deliverySettings,now);
        const issue=storeOrderIssue(published.controls,record.estimate.items,record.estimate.delivery.method,record.estimate.netItemsPaise);if(issue)throw registerError(issue);
        const row=makeRegisterRow(record,decision.sequence,keyHash,payloadHash,now);
        const next=sheet.getLastRow()+1;
        if(next>sheet.getMaxRows())sheet.insertRowsAfter(sheet.getMaxRows(),Math.max(100,next-sheet.getMaxRows()));
        [1,3,6,7,8,9,10,17,18,19,20,21].forEach(c=>sheet.getRange(next,c).setNumberFormat('@'));
        sheet.getRange(next,4,1,2).setNumberFormat('dd/MM/yyyy HH:mm:ss');
        sheet.getRange(next,11,1,1).setNumberFormat('₹#,##0.00');
        sheet.getRange(next,13,1,4).setNumberFormat('₹#,##0.00');
        sheet.getRange(next,1,1,row.length).setValues([row]);
        SpreadsheetApp.flush();
        // Monotone floor in addition to row scan: even a removed highest row
        // will not cause reuse if the owner kept this script's properties.
        PropertiesService.getScriptProperties().setProperty(REG_SEQ_PROPERTY,String(decision.sequence));
      }
      return result(ack());
    });
  }catch(err){
    const allowed=['BAD_REQUEST','BAD_CONTACT','PRICE_CHANGED','DELIVERY_CHANGED','PIN_MISMATCH','REQUEST_CONFLICT','REFERENCE_CONFLICT','RATE_LIMIT','ORDER_UNAVAILABLE','QUANTITY_LIMIT','FULFILMENT_UNAVAILABLE','DELIVERY_MINIMUM','RETRY','REGISTER_UNAVAILABLE','DATA_UNAVAILABLE','STAFF_DENIED','STAFF_INCOMPLETE'];
    return result({ok:false,version:REGISTER_VERSION,code:allowed.includes(err?.code)?err.code:'REGISTER_UNAVAILABLE'});
  }
}
