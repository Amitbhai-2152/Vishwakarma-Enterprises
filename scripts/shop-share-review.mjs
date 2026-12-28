// Fictional checkout only. No direct messaging transport.
export function shareCustomerNumber(mobile){
  return typeof mobile==='string'&&/^[6-9]\d{9}$/.test(mobile)?'+91'+mobile:null;
}
export function shareFileNames(reference,format,count){
  if(typeof reference!=='string'||!/^VE-[A-Z0-9-]{1,30}$/.test(reference))throw Error('Invalid reference');
  if(!Number.isSafeInteger(count)||count<1||count>100)throw Error('Invalid pages');
  if(format==='pdf'&&count===1)return [reference+'-DEMO.pdf'];
  if(format==='jpg')return Array.from({length:count},(_,i)=>reference+'-DEMO'+(count===1?'':'-page-'+(i+1))+'.jpg');
  throw Error('Invalid format');
}
// Injected as module-level code in the generated fictional checkout, where the
// existing renderer, order registration and payment snapshot are available.
function shareRuntime(){
  let preparedShare=null,shareBusy=false,shareMessage='';
  function shareSnapshot(){
    const number=shareCustomerNumber(normalizeMobile(details.mobile));
    if(!staff.active||stage!==2||!registered()||!canExport()||!number||
      (payment.mode&&!evaluatePayment(paymentTotal(),payment).ok))return '';
    try{if(readReference(refStorage)?.number!==estimate?.number||JSON.stringify(read())!==JSON.stringify(list))return '';}catch{return '';}
    return JSON.stringify([registrationFingerprint(),number,paymentLines()]);
  }
  function billSharePanel(){
    if(!staff.active||stage!==2)return '';
    const number=shareCustomerNumber(normalizeMobile(details.mobile));
    if(!number||!registered())return '<p class="ve-store-notice">'+t('पर्ची दर्ज होने पर बिल भेज सकते हैं।','Register the estimate to share its bill.')+'</p>';
    return '<section class="payment-review bill-share" aria-label="'+t('बिल भेजें','Send bill')+'">'+
      '<div class="payment-head"><span class="payment-mark" aria-hidden="true">↗</span><div><h3>'+t('बिल भेजें','Send bill')+'</h3><p>'+t('ग्राहक का मोबाइल','Customer mobile')+': <strong>'+esc(number)+'</strong></p></div></div>'+
      '<div class="bill-share-actions"><button type="button" class="plain" data-share-prepare="pdf">PDF</button><button type="button" class="plain" data-share-prepare="jpg">'+t('तस्वीर (JPG)','Image (JPG)')+'</button></div>'+
      '<p id="bill-share-status" role="status"></p>'+
      '<div id="bill-share-files" hidden><button type="button" class="primary" data-share-native>'+t('फ़ाइल शेयर करें','Share file')+'</button><div id="bill-share-downloads"></div></div>'+
      '<button type="button" class="plain" disabled>'+t('ग्राहक का WhatsApp खोलें · TEST में बंद','Open customer WhatsApp · disabled in TEST')+'</button>'+
      '<p>'+t('नमूना फ़ाइल ही शेयर करें। WhatsApp में ग्राहक खुद चुनें।','Sample files only. Select the customer yourself in WhatsApp.')+'</p></section>';
  }
  function clearShare(){
    preparedShare=null;shareMessage='';
  }
  function updateShareUI(){
    const key=shareSnapshot();
    if(preparedShare&&(!key||preparedShare.key!==key))clearShare();
    const status=$('#bill-share-status'),files=$('#bill-share-files');
    if(!status||!files)return;
    status.textContent=shareMessage;
    for(const button of document.querySelectorAll('[data-share-prepare]'))button.disabled=shareBusy||!key;
    files.hidden=!preparedShare;
    if(!preparedShare)return;
    const list=$('#bill-share-downloads');
    list.replaceChildren(...preparedShare.files.map((file,i)=>{
      const b=document.createElement('button');b.type='button';b.className='plain';b.dataset.shareDownload=String(i);
      b.textContent=t('डाउनलोड ','Download ')+file.name;return b;
    }));
    const button=$('[data-share-native]');
    try{button.disabled=typeof navigator.share!=='function'||typeof navigator.canShare!=='function'||!navigator.canShare({files:preparedShare.files});}
    catch{button.disabled=true;}
    if(button.disabled)status.textContent=t('इस डिवाइस पर डाउनलोड करके भेजें।','Download the file to send it on this device.');
  }
  async function prepareBillShare(format){
    if(shareBusy||!['pdf','jpg'].includes(format))return;
    const key=shareSnapshot();if(!key)return;
    shareBusy=true;preparedShare=null;shareMessage=t('बिल बन रहा है…','Preparing bill…');updateShareUI();
    try{
      if(!await refresh()||shareSnapshot()!==key)return;
      const data=billData(totals());
      data.buyer=deliveryLines(true);
      data.rows=data.rows.map(r=>({...r,qtyText:r.qty+' '+unit(r.unit),priceText:r.rate?money(r.rate):'—',amountText:r.rate?money(r.amount):data.ask}));
      const {makePDF}=await import('./bill-payment-review-pdf.js');
      const output=await makePDF(data,$('.brand img'),format);
      const blobs=format==='pdf'?[output]:output;
      const names=shareFileNames(data.reference,format,blobs.length);
      if(shareSnapshot()!==key)return;
      preparedShare={key,files:blobs.map((blob,i)=>new File([blob],names[i],{type:blob.type}))};
      shareMessage=t('नमूना बिल तैयार है।','Sample bill ready.');
    }catch{shareMessage=t('बिल नहीं बन पाया। फिर कोशिश करें।','Could not prepare bill. Try again.');}
    finally{shareBusy=false;if(!preparedShare&&shareSnapshot()!==key)shareMessage='';updateShareUI();}
  }
  document.addEventListener('click',async e=>{
    const b=e.target.closest?.('button');if(!b||b.disabled)return;
    if(b.dataset.sharePrepare){await prepareBillShare(b.dataset.sharePrepare);return;}
    if(!('shareNative' in b.dataset)&&!('shareDownload' in b.dataset))return;
    if(!preparedShare||preparedShare.key!==shareSnapshot()){updateShareUI();return;}
    if('shareNative' in b.dataset){
      try{await navigator.share({files:preparedShare.files,title:'Vishwakarma Enterprises — DEMO'});shareMessage=t('शेयर अनुरोध पूरा हुआ।','Share request completed.');}
      catch(error){if(error.name!=='AbortError')shareMessage=t('शेयर नहीं हुआ। फ़ाइल डाउनलोड करें।','Sharing unavailable. Download the file.');}
      updateShareUI();return;
    }
    const file=preparedShare.files[Number(b.dataset.shareDownload)];if(!file)return;
    const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  });
}
export function enhanceShareReview(source,once){
  const runtime=shareRuntime.toString();
  const body=runtime.slice(runtime.indexOf('{')+1,runtime.lastIndexOf('}'));
  source=once(source,'function paymentTotal(info=totals()){',shareCustomerNumber.toString()+'\n'+shareFileNames.toString()+'\n'+body+'\nfunction paymentTotal(info=totals()){');
  source=once(source,'    ${printButton()}<button','    ${billSharePanel()}\n    ${printButton()}<button');
  source=once(source,'  updatePayment();\n}\n// The mobile shortcut','  updatePayment();\n  updateShareUI();\n}\n// The mobile shortcut');
  source=once(source,'paper.hidden=!lines.length;}','paper.hidden=!lines.length;}\n  updateShareUI();');
  source=once(source,"paymentKey='';}","paymentKey='';clearShare();}");
  source=once(source,'paymentKey=key;}','paymentKey=key;clearShare();}');
  return source;
}
export function enhanceSharePDF(source,once){
  source=once(source,'export async function makePDF(b, logo) {',"export async function makePDF(b, logo, format='pdf') {");
  return once(source,'await end();const file=pdfFile(sheets,canvas.width,canvas.height);',"await end();const file=format==='jpg'?sheets:pdfFile(sheets,canvas.width,canvas.height);");
}
