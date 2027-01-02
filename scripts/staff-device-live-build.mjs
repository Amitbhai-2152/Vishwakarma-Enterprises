export function enhanceApprovedHandoff(source,once){
 const from=source.indexOf('  unlock(code,reference){'),to=source.indexOf('  async submit(request,overrides,walkInPayment){',from);
 if(from<0||to<0||!source.slice(from,to).includes('window.open(')||!source.includes('credential=c;prepared=null;authorized=true'))throw Error('Unexpected staff handoff');
 const replacement=`  async unlock(code,reference){
   if(!/^STAFF-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/.test(code)||location.origin!==SHOP||location.pathname!=='/cart.html'||!isRef(reference))return {ok:false,code:'CODE'};
   close();const generation=epoch;
   const r=await unlockApprovedDevice(code,reference);
   if(epoch!==generation)return {ok:false,code:'STAFF_DENIED'};
   if(!r.ok)return r;
   credential=r.credential;authorized=true;channel=credential.channel;
   return {ok:true,paymentAvailable:r.paymentAvailable,walkInAvailable:r.walkInAvailable,...(r.serviceAvailable===true?{serviceAvailable:true}:{})};
  },
`;
 const next="import {unlockApprovedDevice} from './staff-approved-client.js?v=device1';\n"+source.slice(0,from)+replacement+source.slice(to);
 if(next.includes('window.open('))throw Error('Popup remained in approved-device client');
 return next;
}
export function enhanceApprovedBill(source,once){
 source=once(source,"./staff-price-handoff.js?v=selfclose2","./staff-price-handoff.js?v=approveddevice1");
 source=once(source,"if(r.ok&&estimate?.number===reference){staff.enable();","if(r.ok&&estimate?.number===reference){const setup=$('#staff-device-setup');if(setup)setup.hidden=true;staff.enable();");
 return once(source,"notice(t('दुकान मोड नहीं खुला। नया कोड, एडमिन लॉगिन और पॉपअप जाँचें।','Shop mode unavailable. Check current code, admin sign-in and popup permission.'));","notice(t('दुकान मोड नहीं खुला। नया कोड और डिवाइस की मंज़ूरी जाँचें।','Shop mode unavailable. Check the current code and device approval.'));const setup=$('#staff-device-setup');if(setup)setup.hidden=false;");
}

