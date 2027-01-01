// Amount calculation and QR rendering. Review mode never emits a payment URI.
// The future live payee must come from a reviewed owner-controlled build, never a URL or form.
import {qrcode} from './upi-qr-encoder.mjs';

const paise = raw => {
  if(typeof raw!=='string')return null;
  const s=raw.trim();
  if(!s)return 0;
  if(!/^\d{1,9}(?:\.\d{1,2})?$/.test(s))return null;
  const [r,p='']=s.split('.');
  const n=Number(r)*100+Number(p.padEnd(2,'0'));
  return Number.isSafeInteger(n)?n:null;
};
export function remainingUpiPaise(total, amounts){
  if(!Number.isSafeInteger(total)||total<=0||total>99999999999)return null;
  const values=['cash','upi','bank'].map(k=>paise(amounts?.[k]));
  if(values.some(v=>v===null))return null;
  const remainder=total-values.reduce((a,b)=>a+b,0);
  return remainder>0?remainder:null;
}
export function rupees(amount){
  if(!Number.isSafeInteger(amount)||amount<=0||amount>99999999999)throw Error('AMOUNT');
  return Math.floor(amount/100)+'.'+String(amount%100).padStart(2,'0');
}
// Pure helper only; no real payee or payment URI is used by the review UI.
export function buildUpiUri({vpa,name,reference,amount}){
  if(typeof vpa!=='string'||vpa.length>100||!/^[A-Za-z0-9._-]+@[A-Za-z0-9.-]+$/.test(vpa))throw Error('PAYEE');
  if(typeof name!=='string'||!/^[A-Za-z0-9 .&()-]{1,60}$/.test(name)||!name.trim())throw Error('PAYEE');
  if(typeof reference!=='string'||!/^VE-[0-9A-HJKMNP-TV-Z]{8}-[a-f0-9]{16}$/.test(reference))throw Error('REFERENCE');
  const fields={pa:vpa,pn:name,tr:reference,am:rupees(amount),cu:'INR'};
  return 'upi://pay?'+Object.entries(fields).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
}
export function previewQrText(amount){
  return 'VE REVIEW ONLY - NOT A PAYMENT - INR '+rupees(amount);
}
export function qrMatrix(text){
  if(typeof text!=='string'||!text||text.length>500)throw Error('QR');
  const qr=qrcode(0,'M');qr.addData(text,'Byte');qr.make();
  const n=qr.getModuleCount();
  return Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>qr.isDark(y,x)));
}
function draw(canvas, text){
  const matrix=qrMatrix(text),n=matrix.length,scale=8,pad=4;
  canvas.width=canvas.height=(n+pad*2)*scale;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('QR');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#000';
  matrix.forEach((row,y)=>row.forEach((dark,x)=>{if(dark)ctx.fillRect((x+pad)*scale,(y+pad)*scale,scale,scale);}));
}
const snapshots=new WeakMap();
export function qrPanel(t){
  return '<section class="ve-upi-review" aria-label="UPI QR"><div class="ve-upi-head"><span class="ve-upi-symbol" aria-hidden="true">₹</span><div><h4>'+t('UPI से भुगतान','Pay by UPI')+'</h4><p>'+t('वैकल्पिक · राशि अपने आप तैयार','Optional · amount filled automatically')+'</p></div></div><div class="ve-upi-amount"><small>'+t('QR के लिए बाकी राशि','Remaining for QR')+'</small><strong data-qr-amount>—</strong></div><button type="button" class="ve-upi-toggle" data-qr-toggle>'+t('QR कोड दिखाएँ','Show QR code')+'</button><div data-qr-body hidden><div class="ve-upi-code"><canvas role="img" aria-label="'+t('केवल नमूना QR, भुगतान नहीं','Preview QR, not a payment code')+'"></canvas><span>'+t('केवल नमूना · असली भुगतान नहीं','DEMO · no real payment')+'</span></div><p>'+t('भुगतान मिलने की पुष्टि बैंक ऐप में करें। फिर नीचे UPI राशि दर्ज करें।','Check your bank for receipt, then enter the actual UPI amount below.')+'</p></div><p data-qr-status role="status"></p></section>';
}
export function syncQrPanel(panel,{total,amounts,mode,key,locked,t,money}){
  if(!panel)return;
  const amount=remainingUpiPaise(total,amounts);
  const stamp=JSON.stringify([key,total,amounts?.cash,amounts?.upi,amounts?.bank,mode,locked]);
  const button=panel.querySelector('[data-qr-toggle]'),body=panel.querySelector('[data-qr-body]'),canvas=panel.querySelector('canvas'),status=panel.querySelector('[data-qr-status]');
  const invalidate=()=>{body.hidden=true;canvas.width=canvas.height=1;button.textContent=t('QR कोड दिखाएँ','Show QR code');};
  if(snapshots.get(panel)!==stamp){invalidate();snapshots.set(panel,stamp);}
  const enabled=!locked&&!!key&&amount!==null&&mode!=='unpaid';
  button.disabled=!enabled;
  panel.querySelector('[data-qr-amount]').textContent=amount===null?'—':money(amount);
  status.textContent=locked?t('बिक्री दर्ज हो रही है या दर्ज हो चुकी है।','Sale already recorded or in progress.'):mode==='unpaid'?t('भुगतान के लिए पहले स्थिति बदलें।','Change unpaid status first.'):amount===null?t('QR के लिए बाकी राशि नहीं है या दर्ज राशि जाँचें।','No remaining amount, or check entered amounts.'):'';
  if(!enabled)invalidate();
  button.onclick=()=>{
    if(!enabled||snapshots.get(panel)!==stamp)return;
    if(!body.hidden){invalidate();return;}
    try{draw(canvas,previewQrText(amount));body.hidden=false;button.textContent=t('QR छिपाएँ','Hide QR');}
    catch{invalidate();status.textContent=t('QR नहीं बना। फिर प्रयास करें।','Could not generate QR. Try again.');}
  };
}
