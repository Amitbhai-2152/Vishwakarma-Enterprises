export function enhanceStaffTest(source,once){
  source="import {createStaffHandoff} from './staff-handoff-client.js';\n"+source;
  source=once(source,'const staff=createReviewMode();','const staff=createReviewMode();\nconst handoff=createStaffHandoff();\nlet unlocking=false;');
  source=once(source,"if(!staff.unlock(raw.trim().toUpperCase())){notice(t('नमूना कोड सही नहीं है।','Incorrect sample code.'));return;}\n    move(0);notice(t('दाम बदलने के लिए हर सामान के नीचे नया दाम भरें।','Enter a new selling price below each item.'));return;",
    "if(unlocking)return;unlocking=true;\n    handoff.unlock(raw.trim().toUpperCase()).then(r=>{if(r.ok){staff.unlock('STAFF-DEMO');move(0);notice(t('दुकान मोड चालू।','TEST shop mode enabled.'));}else notice(t('एडमिन लॉगिन, नया कोड और पॉपअप जाँचें।','Check admin sign-in, current code and popup permission.'));}).finally(()=>{unlocking=false;});return;");
  source=source.replace(/if\(e.target.id==='staff-rotate'\)\{[\s\S]*?\n  \}\n  if\(e.target.id==='offer-form'\)/,"if(e.target.id==='offer-form')");
  source=source.replace(/<details><summary>\$\{t\('नमूना कोड बदलें'[\s\S]*?<\/details>/,'');
  source=once(source,"if('staffLock' in d&&stage===0){staff.lock();","if('staffLock' in d&&stage===0){handoff.close();staff.lock();");
  source=once(source,"if ('resetDemo' in d && demo){staff.lock();","if ('resetDemo' in d && demo){handoff.close();staff.lock();");
  source=once(source,"response=await demoRegistration(payload,staff.active?reviewCatalogue(catalogue,list,staff):catalogue,rules,deliverySettings,(storeControls?.minDelivery??0)*100);",`const overrides=list.flatMap(row=>{
    const sellingPaise=staff.price(row),expectedMrpPaise=priced(row).latest;
    return sellingPaise===null||sellingPaise===expectedMrpPaise?[]:[{productId:row.id,brand:row.brand,size:row.size,occurrence:row.occurrence??0,unit:row.unit,expectedMrpPaise,sellingPaise}];
  });
  response=await handoff.submit(payload,overrides);`);
  source=once(source,"if((demo&&!registerDemo)||!requireCompleteEstimate())return;","if(!staff.active||!list.some(row=>staff.price(row)!==null&&staff.price(row)!==priced(row).latest)){notice(t('पहले दुकान मोड चालू कर एक दाम बदलें।','Enable TEST shop mode and change at least one price.'));return;}\n    if((demo&&!registerDemo)||!requireCompleteEstimate())return;");
  source=once(source,"const dictionary={","const dictionary={\n    STAFF_DENIED:t('दुकान मोड की अनुमति खत्म हुई। वापस जाकर नया कोड लगाएँ।','Shop authorization expired. Go back and apply a current code.'),");
  source=source.replaceAll('ve-offer-demo-','ve-staff-test-').replaceAll('cart-review.html','cart-staff-test.html');
  source=source.replaceAll('नमूना पर्ची सुरक्षित दर्ज हुई।','TEST रजिस्टर में पर्ची दर्ज हुई।').replaceAll('Sample estimate registered.','TEST register saved.');
  return source;
}
