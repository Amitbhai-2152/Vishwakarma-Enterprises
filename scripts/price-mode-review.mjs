// Used exclusively by the generated Cloudflare REVIEW build. Not authentication.
// All prices, codes, and register rows are fictitious. Nothing is sent to a server.
export function parseReviewPrice(raw){
  if(typeof raw!=='string'||!/^\d{1,6}(?:\.\d{1,2})?$/.test(raw.trim()))return null;
  const [whole,fraction='']=raw.trim().split('.');
  const paise=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  return paise>0&&paise<=99999999?paise:null;
}
export function createReviewMode(){
  let code='STAFF-DEMO',active=false;
  const overrides=new Map();
  const key=r=>JSON.stringify([r.id,r.brand,r.size,r.occurrence??0,r.unit]);
  return {
    get active(){return active;},
    unlock(raw){if(raw!==code)return false;active=true;return true;},
    lock(){active=false;overrides.clear();},
    rotate(raw){if(!active||!/^STAFF-[A-Z0-9]{4,18}$/.test(raw)||raw===code)return false;code=raw;this.lock();return true;},
    set(row,raw){const value=parseReviewPrice(raw);if(!active||!row||value===null)return false;overrides.set(key(row),value);return true;},
    reset(row){if(active&&row)overrides.delete(key(row));},
    price(row){return active?overrides.get(key(row))??null:null;},
    count(){return active?overrides.size:0;}
  };
}
export function reviewCatalogue(products,rows,mode){
  return products.map(p=>({...p,sizes:p.sizes.map((s,i)=>{
    const occurrence=p.sizes.slice(0,i).filter(v=>v.name===s.name).length;
    const row=rows.find(r=>r.id===p.id&&r.brand===p.brand&&r.size===s.name&&(r.occurrence??0)===occurrence&&r.unit===p.unit);
    const paise=row&&mode.price(row);
    return paise==null?{...s}:{...s,mrp:paise/100};
  })}));
}
export function enhanceReviewScript(source,once){
  source=once(source,"const demo=true;", "const demo=true;\nconst staff=createReviewMode();");
  source="import {createReviewMode,reviewCatalogue} from './price-mode-review.js';\n"+source;
  source=once(source,"return {...r,title:productName(r.name)||row.id};",`const override=staff.price(row);
  if(override!==null&&catalogueVerified&&!r.blocked){
    const amount=override*r.qty;
    return {...r,rate:override,amount:Number.isSafeInteger(amount)?amount:null,invalidAmount:!Number.isSafeInteger(amount),title:productName(r.name)||row.id};
  }
  return {...r,title:productName(r.name)||row.id};`);
  source=once(source,"t('सामान की कुल MRP','Items total MRP');","(staff.active?t('सामान की कुल राशि','Items selling total'):t('सामान की कुल MRP','Items total MRP'));");
  source=once(source,"t('प्रति यूनिट MRP','Unit MRP')","staff.active?t('प्रति यूनिट दाम','Unit price'):t('प्रति यूनिट MRP','Unit MRP')");
  source=once(source,"<span class=\"rate\" data-price=\"\${!!r.rate}\">\${r.rate ? money(r.rate) : '—'}</span>",`<span class="rate" data-price="\${!!r.rate}">\${r.rate ? money(r.rate) : '—'}</span>
    \${staff.active&&stage===0&&!r.blocked?`+"\x60"+`<form class="staff-rate-editor" data-staff-line="\${i}"><label for="staff-rate-\${i}">\${t('बिक्री का दाम ₹','Selling price ₹')} <small>MRP \${r.latest===null?'—':money(r.latest)}</small></label><div><input id="staff-rate-\${i}" name="rate" inputmode="decimal" autocomplete="off" maxlength="9" value="\${r.rate===null?'':r.rate/100}" required><button type="submit">\${t('सेव','Save')}</button>\${staff.price(r)!==null?'<button type="button" data-staff-reset="'+i+'">'+t('मूल दाम','Reset')+'</button>':''}</div><small class="staff-save-feedback" role="status"></small></form>`+"\x60"+`:''}`);
  source=once(source,"function offerPanel(info) {",`function offerPanel(info) {
  const shopPanel=staff.active?`+"\x60"+`<section class="staff-panel"><div class="staff-state"><span aria-hidden="true">✓</span><div><strong>\${t('दुकान मोड चालू','Shop mode active')}</strong><small>\${t('केवल इस पर्ची के दाम बदलें।','Change prices for this estimate only.')}</small></div></div><p>\${t('ऑफर नीचे लगा सकते हैं। छूट बिक्री के दाम पर लगेगी।','Apply an offer below. Discounts use the selling prices.')}</p><button type="button" class="staff-lock" data-staff-lock>\${t('दुकान मोड बंद करें','Lock shop mode')}</button><details><summary>\${t('नमूना कोड बदलें','Change sample code')}</summary><form id="staff-rotate"><label for="staff-new-code">STAFF- + A–Z / 0–9 (4–18)</label><input id="staff-new-code" name="code" type="password" autocomplete="new-password" maxlength="24" required><button type="submit">\${t('बदलें और लॉक करें','Change & lock')}</button></form></details></section>`+"\x60"+`:'';`);
  source=once(source, 'return `<div class="offer-panel">', 'return `\${shopPanel}<div class="offer-panel">');
  source=once(source,"function applyCode(raw) {",`function applyCode(raw) {
  if(typeof raw==='string'&&raw.trim().toUpperCase().startsWith('STAFF-')){
    const field=$('#offer-code');if(field)field.value='';
    if(!staff.unlock(raw.trim().toUpperCase())){notice(t('नमूना कोड सही नहीं है।','Incorrect sample code.'));return;}
    move(0);notice(t('दाम बदलने के लिए हर सामान के नीचे नया दाम भरें।','Enter a new selling price below each item.'));return;
  }`);
  source=once(source,"document.addEventListener('submit',async e=>{",`// Keep the edited input anchored and focus in place; never call the top notice on a price save.
function staffFeedback(index,message,invalid=false){
  const form=$('[data-staff-line="'+index+'"]');
  if(!form)return;
  const status=form.querySelector('.staff-save-feedback');
  status.textContent=message;status.classList.toggle('is-error',invalid);
  form.querySelector('input').setAttribute('aria-invalid',String(invalid));
}
function staffRenderAt(index,message){
  const selector='#staff-rate-'+index;
  const before=$(selector)?.getBoundingClientRect().top;
  show();
  const field=$(selector);
  if(field){
    field.closest('form').querySelector('button[type=submit]').focus({preventScroll:true});
    if(Number.isFinite(before))window.scrollBy({top:field.getBoundingClientRect().top-before,behavior:'instant'});
    staffFeedback(index,message);
  }
}
document.addEventListener('submit',async e=>{`);
  source=once(source,"if(e.target.id==='offer-form')",`if(e.target.matches('[data-staff-line]')){
    if(busy||orderInFlight||stage!==0||!staff.active)return;
    const index=Number(e.target.dataset.staffLine),row=list[index];
    if(!row||priced(row).blocked||!staff.set(row,new FormData(e.target).get('rate'))){staffFeedback(index,t('सही दाम भरें (₹0.01–₹9,99,999.99)।','Enter a valid price (₹0.01–₹9,99,999.99).'),true);return;}
    staffRenderAt(index,t('✓ दाम सेव हो गया','✓ Price saved'));return;
  }
  if(e.target.id==='staff-rotate'){
    if(busy||orderInFlight||stage!==0||!staff.active)return;
    const code=String(new FormData(e.target).get('code')).trim().toUpperCase();
    if(!staff.rotate(code)){notice(t('अलग STAFF- कोड बनाएँ।','Choose a different valid STAFF- code.'));return;}
    move(0);notice(t('नमूना कोड बदल गया। पुराने दाम लागू हैं।','Sample code changed. Original prices restored.'));return;
  }
  if(e.target.id==='offer-form')`);
  source=once(source,"if ('removeOffer' in d",`if('staffLock' in d&&stage===0){staff.lock();move(0);notice(t('दुकान मोड बंद है।','Shop mode locked.'));return;}
  if('staffReset' in d&&stage===0&&staff.active){const index=Number(d.staffReset);staff.reset(list[index]);staffRenderAt(index,t('मूल दाम लागू','Original price restored'));return;}
  if ('removeOffer' in d`);
  source=once(source,"if ('resetDemo' in d && demo){","if ('resetDemo' in d && demo){staff.lock();");
  source=once(source,"if ('remove' in d) {","if ('remove' in d) {staff.reset(list[Number(d.remove)]);");
  source=once(source,"response=await demoRegistration(payload,catalogue,rules,deliverySettings,(storeControls?.minDelivery??0)*100);","response=await demoRegistration(payload,staff.active?reviewCatalogue(catalogue,list,staff):catalogue,rules,deliverySettings,(storeControls?.minDelivery??0)*100);");
  // Do not let the sample credentials or custom prices survive a refresh.
  source=once(source,"if(saved.stage===1)stage=1;","if(saved.stage===1&& !saved.staffReview)stage=1;");
  source=once(source,"if(saved.stage===2 &&","if(!saved.staffReview && saved.stage===2 &&");
  source=once(source,"list:JSON.stringify(list),stage,details:","staffReview:staff.active,list:JSON.stringify(list),stage,details:");
  return source;
}
export const reviewStyle=`
@media screen{
.ve-bill .staff-panel{display:grid;gap:12px;background:linear-gradient(145deg,#eaf7ee,#f8fcf5)!important;border:1px solid #b8d9c5!important;border-radius:17px!important;padding:16px!important;box-shadow:none!important;color:#173f2e;animation:staff-enter .24s ease-out}
.staff-state{display:flex;gap:11px;align-items:center}.staff-state>span{display:grid;place-items:center;width:42px;height:42px;border-radius:14px;background:#146449;color:white;font-size:23px;font-weight:800;flex:none}
.staff-state strong,.staff-state small{display:block}.staff-state strong{font-size:19px}.staff-state small,.staff-panel p{font-size:14px;color:#315d49}.staff-panel details{border-top:1px solid #b8d9c5;padding-top:8px}.staff-panel summary{cursor:pointer;font-weight:700;font-size:15px}
.staff-panel form{display:grid;gap:8px;margin-top:10px}.staff-panel label{font-size:13px}
.ve-bill #paper .staff-rate-editor{grid-column:1/-1;grid-area:staff;display:grid;gap:5px;margin:4px 0 0;padding:10px 12px;background:#ecf6ed;border:1px solid #c6e0cd;border-radius:12px;color:#173f2e;min-width:0}
.ve-bill #paper .line:has(.staff-rate-editor){grid-template-areas:"serial item rate count amount" "staff staff staff staff staff" "adjust adjust adjust adjust adjust"}
.ve-bill #paper .line:has(.staff-rate-editor) .serial{grid-area:serial}.ve-bill #paper .line:has(.staff-rate-editor) .item{grid-area:item}.ve-bill #paper .line:has(.staff-rate-editor) .rate{grid-area:rate}.ve-bill #paper .line:has(.staff-rate-editor) .count{grid-area:count}.ve-bill #paper .line:has(.staff-rate-editor) .amount{grid-area:amount}.ve-bill #paper .line:has(.staff-rate-editor) .adjust{grid-area:adjust}.staff-save-feedback:empty{display:none}.staff-save-feedback{color:#146449;font-weight:750;text-align:left}.staff-save-feedback.is-error{color:#a13330}.staff-rate-editor label{display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;font-size:14px;font-weight:750}.staff-rate-editor small{color:#3b6650;font-size:13px;font-weight:600}.staff-rate-editor>div{display:flex;gap:7px;flex-wrap:wrap}
.ve-bill .staff-rate-editor input,.ve-bill .staff-panel input{flex:1;min-width:85px;width:100%;border:1px solid #9cc7ad;border-radius:9px;background:#fff;padding:9px 12px;min-height:44px;font-size:17px;font-weight:700;color:#203e30}
.ve-bill .staff-rate-editor button,.ve-bill .staff-panel button{border:1px solid #146449;border-radius:9px;background:#146449;color:white;font-size:14px;font-weight:750;padding:8px 14px;min-height:44px;transition:background .15s,transform .15s}.ve-bill .staff-rate-editor button:active,.ve-bill .staff-panel button:active{transform:scale(.98)}.ve-bill .staff-rate-editor button[data-staff-reset],.ve-bill .staff-panel .staff-lock{background:#fff;color:#146449}
@keyframes staff-enter{from{opacity:.5;transform:translateY(5px)}to{opacity:1;transform:none}}
@media(max-width:570px){.ve-bill #paper .line:has(.staff-rate-editor){grid-template-areas:"item item item" "count rate amount" "staff staff staff" "adjust adjust adjust"}.ve-bill #paper .line:has(.staff-rate-editor) .serial{display:none}}
@media(prefers-reduced-motion:reduce){.staff-panel{animation:none!important}.staff-rate-editor button,.staff-panel button{transition:none!important}}
}
@media print{.staff-panel,.staff-rate-editor{display:none!important}}
`;
