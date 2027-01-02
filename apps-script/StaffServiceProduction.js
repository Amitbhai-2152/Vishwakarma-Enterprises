// Separately signed service registration, using the same bound owner bridge,
// HMAC/epoch and locked register sequence. The release lock is intentionally
// unconditional until Admin Orders/payment/inventory/finance/archive are ready.
function staffServiceReleaseReady(){return false;}
function staffServiceAuthorize(body){
  if(!staffServiceReleaseReady()||PropertiesService.getScriptProperties().getProperty('STAFF_SERVICE_PROD_REGISTER_ENABLED')!=='true')throw registerError('STAFF_DENIED');
  const r=body?.request,e=r?.estimate,walkIn=r?.version===4;
  if(!staffPriceExact(body,['actor','request','overrides','services',...(walkIn?['walkInPayment']:[])])||
     !staffPriceExact(r,['version','requestId','estimate','contact','requestedCode'])||![1,2,4].includes(r.version)||
     !staffPriceExact(e,['schemaVersion','reference','createdAt','currency','items','knownSubtotalPaise','unpricedItems','discountPaise','netItemsPaise','offer','delivery','status'])||
     !staffPriceExact(r.contact,['name','mobile','address','note'])||
     !staffPriceExact(e.delivery,['method','feePaise'])||e.delivery.method!=='pickup'||e.delivery.feePaise!==0||
     e.currency!=='INR'||e.status!=='unconfirmed'||e.unpricedItems!==0||e.discountPaise!==0||e.offer!==null||r.requestedCode!==''||
     !Array.isArray(e.items)||e.items.some(i=>!staffPriceExact(i,['productId','brand','size','occurrence','unit','quantity','unitMrpPaise','amountPaise'])||
       typeof i.productId!=='string'||i.productId.startsWith('SVC-')))throw registerError('BAD_REQUEST');
  // Existing cleaner checks contact, reference, body, exact item identity,
  // walk-in full payment and owner-declared price overrides. No new auth.
  const auth=staffPriceCleanBody({actor:body.actor,request:r,overrides:body.overrides,...(walkIn?{walkInPayment:body.walkInPayment}:{})},{allowEmptyItems:true});
  let services;try{services=cleanMeteredServiceLines(body.services,e.items.length);}catch{throw registerError('BAD_REQUEST');}
  let productSubtotal=0;
  for(const item of auth.request.estimate.items){
    if(!Number.isSafeInteger(item.unitMrpPaise)||item.unitMrpPaise<=0||
      !Number.isSafeInteger(item.amountPaise)||item.amountPaise!==item.unitMrpPaise*item.quantity)throw registerError('PRICE_CHANGED');
    productSubtotal+=item.amountPaise;
  }
  const total=productSubtotal+services.subtotalPaise;
  if(!Number.isSafeInteger(total)||total<=0||total>SERVICE_LIMITS.subtotalPaise||
    e.knownSubtotalPaise!==total||e.netItemsPaise!==total)throw registerError('PRICE_CHANGED');
  return {...auth,serviceSchemaVersion:1,services:services.items};
}
function staffServiceVerify(auth,products,now){
  const request=auth.request,e=request.estimate;
  // Validate actual product prices/availability independently using the original
  // staff verifier with no offers and the exact product-only subtotal.
  const productSubtotal=e.items.reduce((n,i)=>n+i.amountPaise,0);
  const shadow={...request,estimate:{...e,knownSubtotalPaise:productSubtotal,netItemsPaise:productSubtotal}};
  const verified=staffPriceVerify({...auth,request:shadow},products,[],now,deliveryDefaults(),0);
  const serviceRows=auth.services.map(line=>{
    const {amountPaise,...raw}=line;let canonical;
    try{canonical=cleanMeteredServiceLine(raw);}catch{throw registerError('BAD_REQUEST');}
    if(canonical.amountPaise!==amountPaise)throw registerError('PRICE_CHANGED');
    const service=SERVICE_CATALOGUE.find(s=>s.id===line.serviceId);
    return {...canonical,name:service.name.en,nameHi:service.name.hi,priceSource:'STAFF_SERVICE',staffActor:auth.actor};
  });
  const subtotal=verified.estimate.netItemsPaise+serviceRows.reduce((n,i)=>n+i.amountPaise,0);
  if(!Number.isSafeInteger(subtotal)||subtotal!==e.netItemsPaise||subtotal!==e.knownSubtotalPaise||subtotal>SERVICE_LIMITS.subtotalPaise)throw registerError('PRICE_CHANGED');
  // Distinct service rows are not synthetic SKUs; downstream readers must
  // explicitly understand the service kind before the release lock can open.
  return {...request,estimate:{...e,items:[...verified.estimate.items,...auth.services]},
    displayItems:[...verified.displayItems.map(i=>({...i,kind:'product'})),...serviceRows]};
}
