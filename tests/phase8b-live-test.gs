// OWNER-ONLY TEST helper. Add as a separate .gs file in Estimate Register TEST.
// Run verifyPhase8BTest from the editor ONCE. Never add to production.
function verifyPhase8BTest() {
  const endpoint='https://script.google.com/macros/s/AKfycbyeSR0naFflDahxOgoua1HZFDUiw-Hbg7z4KTfaVnx8-8hh4fqcqvdTASi0L4SdiZ_jRQ/exec';
  const expectedTitle='Vishwakarma Enterprises - Estimate Register (TEST)';
  const requireTest=()=>{
    if(![endpoint,'https://script.google.com/macros/s/AKfycbzO-gfmqjWCSrqvHzhmr73Jgppj9YB1l8j_1cTI8F31/dev'].includes(ScriptApp.getService().getUrl()))throw Error('STOP: this is not the approved TEST deployment.');
    const id=PropertiesService.getScriptProperties().getProperty('PRIVATE_REGISTER_SPREADSHEET_ID');
    if(!id)throw Error('STOP: missing TEST spreadsheet binding.');
    const book=SpreadsheetApp.openById(id);
    if(book.getName().replace(/[–—]/g,'-').trim()!==expectedTitle)throw Error('STOP: bound workbook is not Estimate Register (TEST).');
    const active=SpreadsheetApp.getActiveSpreadsheet();
    if(active&&active.getId()!==id)throw Error('STOP: active spreadsheet and binding differ.');
    const sheet=book.getSheetByName('Estimate Register');
    assertHeader(sheet);
    return sheet;
  };
  const prior=readIndex(requireTest());
  if(REG_LIMITS.perPhoneFiveMinutes!==3)throw Error('STOP: updated Phase 8B code is not saved.');
  const used=new Set(prior.map(r=>String(r[6]).replace(/^'/,'')));
  const freshPhone=()=>{
    for(let i=0;i<50;i++){
      const phone='9'+String(Math.floor(Math.random()*1e9)).padStart(9,'0');
      if(!used.has(phone)){used.add(phone);return phone;}
    }
    throw Error('STOP: could not select unused fictional test contact.');
  };
  const a=freshPhone(),b=freshPhone();
  const published=loadPublishedData();
  // Select a real active catalogue item. An empty MRP is valid in our
  // estimate system; the backend records it as pending, never invents a price.
  const eligible=published.products.filter(p=>p.availability!=='unavailable');
  const hasPrice=p=>p.sizes.length?p.sizes.some(s=>mrpPaise(s.mrp)!==null):mrpPaise(p.mrp)!==null;
  const product=eligible.find(hasPrice)||eligible[0];
  if(!product)throw Error('STOP: no eligible product in published catalogue.');
  const size=product.sizes.find(s=>mrpPaise(s.mrp)!==null)||product.sizes[0];
  const row=priceRow({id:product.id,brand:String(product.brand||''),size:size?.name||'',
    occurrence:size?product.sizes.filter(s=>s.name===size.name).indexOf(size):0,
    unit:product.unit,qty:1,price:size?size.mrp:product.mrp},published.products,true);
  if(row.blocked||row.changed||row.invalidAmount)throw Error('STOP: no valid catalogue estimate.');
  const rows=[row],summary=estimateTotals(rows);
  console.log(summary.missing?'INFO: using a product with pending MRP (no price invented).':'INFO: using a product with published MRP.');
  const newPayload=mobile=>{
    const id=Utilities.getUuid().replace(/-/g,'').toLowerCase();
    const ref='VE-'+id.slice(0,8).toUpperCase();
    const estimate=estimateRecord({number:ref,createdAt:new Date().toISOString()},
      rows,'pickup',evaluateOffers(published.rules,'',summary,true,Date.now()));
    return {version:1,requestId:id,estimate,contact:{name:'PHASE 8B TEST ONLY',
      mobile,address:'',note:'Fictional verification - DO NOT fulfil'},requestedCode:''};
  };
  const requests=[newPayload(a),newPayload(a),newPayload(a),newPayload(a),newPayload(b)];
  // Validate every payload locally before making any HTTP request.
  for(const p of requests)verifyRegistration(cleanRegistration(p),published.products,published.rules,Date.now());
  const refs=requests.map(p=>p.estimate.reference);
  if(new Set(refs).size!==5||prior.some(r=>refs.includes(r[2])))throw Error('STOP: reference collision.');
  const post=(p)=>{
    requireTest();
    const response=UrlFetchApp.fetch(endpoint,{method:'post',contentType:'text/plain;charset=UTF-8',
      payload:JSON.stringify(p),muteHttpExceptions:true,followRedirects:true});
    if(response.getResponseCode()!==200)throw Error('TEST HTTP failure: '+response.getResponseCode()+'. Do not rerun until reviewed.');
    try{return JSON.parse(response.getContentText());}catch(e){throw Error('TEST endpoint did not return JSON. Do not rerun.');}
  };
  const expectAck=(response,p,label)=>{
    if(response.ok!==true||response.status!=='registered'||response.reference!==p.estimate.reference||response.requestId!==p.requestId)
      throw Error('FAIL '+label+': '+(response.code||'invalid acknowledgement')+'. Do not rerun until reviewed.');
    console.log('PASS: '+label);
  };
  for(let i=0;i<3;i++)expectAck(post(requests[i]),requests[i],'new order '+(i+1));
  const blocked=post(requests[3]);
  if(blocked.ok!==false||blocked.code!=='RATE_LIMIT')throw Error('FAIL: fourth order was not blocked. Do not rerun.');
  console.log('PASS: fourth new order blocked.');
  expectAck(post(requests[0]),requests[0],'exact retry accepted after limit');
  expectAck(post(requests[4]),requests[4],'different fictional mobile accepted');
  const after=readIndex(requireTest());
  const expected=[refs[0],refs[1],refs[2],refs[4]];
  const added=after.filter(r=>refs.includes(r[2]));
  if(after.length!==prior.length+4||added.length!==4||
     expected.some(r=>added.filter(a=>a[2]===r).length!==1)||
     added.some((r,i)=>i>0&&r[1]!==added[i-1][1]+1))
    throw Error('FAIL: row count or sequence check. Inspect TEST register; do not rerun.');
  console.log('PASS: exactly 4 new TEST rows, consecutive private numbers, no duplicate or rejected row.');
  console.log('COMPLETE: Phase 8B deployed TEST backend verified. No WhatsApp messages sent.');
}
