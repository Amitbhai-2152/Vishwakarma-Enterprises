import {refreshProducts} from './product-repository.js?v=20261206-1';

import {ensureReference, readReference, referenceKey} from './estimate-reference.js?v=20261217-6';
import {illustration, storefront} from './bill-art.js?v=20261217-3';
const $ = selector => document.querySelector(selector);
const {read,write,key} = window.veSlip;
let list = [], catalogue = [], stage = 0, undo, estimate, busy = false;
let confirmingNew = false, loadSequence=0;
const details = {method:'pickup', name:'', address:'', note:''};
const lang = () => document.documentElement.lang;
const t = (hi,en) => lang() === 'en' ? en : hi;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = paise => '₹' + (paise/100).toLocaleString('en-IN',{maximumFractionDigits:2});
const issueDate = () => new Date(estimate.createdAt).toLocaleDateString(t('hi-IN','en-IN'),{
  day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'
});
const paths = {
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  down:'M12 4v16m-7-7 7 7 7-7',
  print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
  truck:'M3 17V5h11v12H8m6-9h4l3 5v4h-2M3 17h1m10 0h1M6 15a2 2 0 1 0 .01 0M17 15a2 2 0 1 0 .01 0',
  store:'M4 11v10h16V11M2 9l3-6h14l3 6q-2 5-5 1-2 4-5 0-3 4-5 0-3 4-5-1M9 21v-6h6v6',
  next:'M4 12h16m-7-7 7 7-7 7', back:'M20 12H4m7 7-7-7 7-7',
  chat:'M5 17 3 21l5-1a9 9 0 1 0-3-3M8 10h8M8 14h5',
  edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  copy:'M9 9h11v12H9zM15 9V3H3v12h6',
  check:'M4 12l5 5L20 6',phone:'M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4Q4 23 3 4Z'
};
const icon = k => '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const unit = k => ({piece:t('पीस','pc'),box:t('बॉक्स','box'),kg:t('किलो','kg'),litre:t('लीटर','L'),meter:t('मीटर','m')})[k] || t('पीस','pc');
const productName = n => n?.[lang()] || n?.en || n?.hi || (typeof n === 'string' ? n : '');
const delivery = () => details.method === 'delivery';
const methodLabel = () => delivery() ? t('घर पर डिलीवरी','Home delivery') : t('दुकान से लेंगे','Store pickup');

function priced(row) {
  const product = catalogue.find(p => p.id === row.id && String(p.brand||'') === row.brand);
  const size = product?.sizes.filter(s => s.name === row.size)[row.occurrence];
  const blocked = !product || product.availability === 'unavailable' || product.unit !== row.unit ||
    (row.size ? !size : product.sizes.length !== 0);
  const current = blocked ? 0 : (size ? size.mrp : product.mrp);
  const rate = current > 0 && Number.isSafeInteger(Math.round(current*100)*row.qty) ? Math.round(current*100) : 0;
  return {...row, title:productName(product?.name || row.name) || row.id,
    blocked, rate, amount:rate*row.qty, changed:!blocked && current !== row.price};
}
function totals() {
  const rows = list.map(priced);
  const sum = rows.reduce((n,r) => n+r.amount,0);
  const missing = rows.some(r=>!r.rate);
  const label = !sum ? t('दाम','Prices') : missing ? t('उपलब्ध दामों का जोड़','Priced items only') : t('कुल MRP','Total MRP');
  const total = sum ? money(sum) : t('दुकान से पूछें','Ask shop');
  return {rows,label,total,blocked:rows.some(r=>r.blocked)};
}
function deliveryLines() {
  return [methodLabel(),details.name.trim() && t('नाम – ','Name – ')+details.name.trim(),
          delivery() && t('पता – ','Address – ')+details.address.trim(),
          details.note.trim() && t('खास बात – ','Note – ')+details.note.trim()].filter(Boolean);
}
function line(r,i) {
  const unknown = r.blocked ? t('उपलब्ध नहीं','Unavailable') : t('दाम पूछें','Ask shop');
  const extra = [r.brand,r.size].filter(Boolean).join(' · ');
  return `<div class="line">
    <span class="serial">${String(i+1).padStart(2,'0')}</span>
    <div class="item"><strong>${esc(r.title)}</strong><small>${esc(extra)}</small>
    ${r.changed ? '<small class="warning">'+t('दाम बदल गया है','Price changed')+'</small>' : ''}</div>
    <span class="rate" data-price="${!!r.rate}">${r.rate ? money(r.rate) : '—'}</span>
    <span class="count">${r.qty} ${unit(r.unit)}</span>
    <strong class="amount ${r.rate?'':'warning'}">${r.rate ? money(r.amount) : unknown}</strong>
    ${stage === 0 ? `<div class="adjust">
      <button data-remove="${i}" aria-label="${t('हटाएँ','Remove')} ${esc(r.title)}">${t('हटाएँ','Remove')}</button>
      <div class="stepper">
        <button data-minus="${i}" aria-label="${t('कम करें','Decrease')} ${esc(r.title)}" ${r.qty===1?'disabled':''}>−</button>
        <input data-qty="${i}" aria-label="${t('मात्रा','Quantity')} ${esc(r.title)}" type="text" inputmode="numeric" maxlength="4" value="${r.qty}">
        <button data-plus="${i}" aria-label="${t('बढ़ाएँ','Increase')} ${esc(r.title)}" ${r.qty===9999?'disabled':''}>+</button>
      </div></div>` : ''}
    </div>`;
}
function billData(info) {
  const waiting = info.rows.filter(r=>!r.rate && !r.blocked).length;
  const shipping = stage===2 && delivery();
  return {
    ...info, reference:estimate.number, date:issueDate(), shipping, waiting,
    numberLabel:t('पर्ची नंबर','Estimate no.'), dateLabel:t('दिनांक','Date'),
    shop:t('विश्वकर्मा एंटरप्राइजेज','Vishwakarma Enterprises'),
    proprietor:t('मालिक: जितेंद्र कुमार','Proprietor: Jitendra Kumar'),
    addressLines:[t('शिव मंदिर के पास, कजपा, जाखिम','Near Shiv Temple, Kajpa, Jakhim'),t('रफीगंज, औरंगाबाद, बिहार','Rafiganj, Aurangabad, Bihar')],
    phone:'+91 90060 73802', title:t('अनुमानित बिल','Price estimate'),
    status:t('पुष्टि बाकी','Awaiting confirmation'),
    countText:t(`${info.rows.length} तरह के सामान`,`${info.rows.length} ${info.rows.length===1?'item':'items'}`),
    buyer:stage===2 ? deliveryLines() : [],
    columns:['#',t('सामान','Item'),t('प्रति यूनिट MRP','Unit MRP'),t('मात्रा','Qty'),t('राशि','Amount')],
    pending:waiting ? t(`${waiting} सामान के दाम दुकान से पूछें।`,`Ask the shop for ${waiting} missing ${waiting===1?'price':'prices'}.`) : '',
    freight:shipping ? t('डिलीवरी शुल्क','Delivery charge') : '',
    freightValue:t('तय होना बाकी','To be confirmed'),
    finalLabel:t('अंतिम राशि','Final amount'),
    finalValue:t('दुकान से पुष्टि के बाद','After shop confirmation'),
    note:t('दाम और उपलब्धता दुकान से पक्की करें।','Confirm prices and stock with the shop.'),
    termsTitle:t('नियम व शर्तें','Terms & conditions'),
    terms:[
      t('यह खरीदारी से पहले का अनुमान है। ऑर्डर दुकान की पुष्टि के बाद पक्का होगा।','This is a pre-order estimate. The shop will confirm the order.'),
      t('दिखाए गए दाम उपलब्ध MRP हैं। सामान की कीमत और उपलब्धता खरीदारी से पहले पक्की करें।','Listed prices use available MRP. Confirm final prices and availability before purchase.'),
      t('घर पर डिलीवरी का खर्च और समय दुकान से पहले तय करें।','Agree on delivery charges and timing with the shop before ordering.'),
      t('सामान लेते समय साइज़, संख्या और हालत जाँचें। समस्या होने पर दुकान से संपर्क करें।','Check size, quantity and condition on receipt. Contact the shop if there is an issue.')
    ],
    legal:t('यह टैक्स इनवॉइस या भुगतान की रसीद नहीं है।','Estimate only. Not a tax invoice or proof of payment.'),
    thanks:t('धन्यवाद','Thank you'),
    ask:t('दाम पूछें','Ask shop')
  };
}
function receipt(info) {
  const b=billData(info);
  return `<div class="mast">
    ${storefront}
    <div class="brand"><img crossorigin="anonymous" alt="" width="72" height="64" src="images/logo.png">
      <div><h1>${b.shop}</h1><p class="proprietor">${b.proprietor}</p><p class="shop-address">${b.addressLines.join('<br>')}</p>
      <a href="tel:9006073802">${icon('phone')}${b.phone}</a></div></div>
    </div>
    <div class="meta">
      <div><h2>${b.title}</h2><span class="estimate-status">${b.status}</span><span>${b.countText}</span></div>
      <div class="number"><span class="number-label">${b.numberLabel}</span>
        <div class="id-row"><b id="estimate-number">${esc(b.reference)}</b><button type="button" class="copy-number" data-copy-number aria-label="${t('पर्ची नंबर कॉपी करें','Copy estimate number')}" title="${t('पर्ची नंबर कॉपी करें','Copy estimate number')}">${icon('copy')}</button></div>
        <span>${b.dateLabel} · ${b.date}</span></div>
    </div>
    ${b.buyer.length ? `<section class="buyer">${icon(delivery()?'truck':'store')}<div><b>${esc(b.buyer[0])}</b>
      ${b.buyer.length>1?`<p>${b.buyer.slice(1).map(esc).join('<br>')}</p>`:''}</div></section>` : ''}
    <div class="line heads">${b.columns.map(x=>'<span>'+x+'</span>').join('')}</div>
    ${b.rows.map(line).join('')}
    <div class="summary">
      <div class="sum"><b>${b.label}</b><strong>${b.total}</strong></div>
      ${b.freight?`<div class="fee charge-row"><span>${icon('truck')}${b.freight}</span><b>${b.freightValue}</b></div>`:''}
      ${b.freight || b.pending?`<div class="charge-row final-row"><span>${b.finalLabel}</span><b>${b.finalValue}</b></div>`:''}
      ${b.pending?`<p class="pending">${b.pending}</p>`:''}
      <section class="estimate-terms"><h3>${b.termsTitle}</h3><ol>${b.terms.map(term=>'<li>'+esc(term)+'</li>').join('')}</ol></section>
      <div class="stamp"><span>${b.legal}</span><b>${b.thanks}</b></div>
    </div>`;
}
const newButton = () => confirmingNew ? `<div class="new-confirm"><p>${t('नई पर्ची बनाने पर यह सामान हट जाएगा।','Starting a new list will clear these items.')}</p>
    <button class="plain danger" data-confirm-new>${t('हाँ, नई पर्ची','Yes, start new')}</button>
    <button class="plain" data-cancel-new>${t('रहने दें','Keep this list')}</button></div>` :
    `<button class="new-list" data-new>${t('नई पर्ची बनाएँ','Start a new list')}</button>`;
const printButton = () => `<div class="exports">
  <button class="plain" data-pdf>${icon('download')}${t('PDF डाउनलोड','Save PDF')}</button>
  <button class="plain" data-print>${icon('print')}${t('प्रिंट','Print')}</button>
</div>`;
function highlight(index) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const field=$(`[data-qty="${index}"]`);
  if (!field) return;
  const line=field.closest('.line');
  const target=line.querySelector('.rate').dataset.price==='true' ? line.querySelector('.amount') : line.querySelector('.count');
  for(const el of [target,$('.sum strong')]) {
    if (el!==target && target.classList.contains('count')) continue;
    el.classList.remove('updated');
    void el.offsetWidth;
    el.classList.add('updated');
  }
}
function options(blocked) {
  const head = (i,title) => `<div class="intro"><div><span class="kicker">${t('चरण','Step')} ${i} / 3</span><h2 id="heading" tabindex="-1">${title}</h2></div>${illustration(stage)}</div>`;
  const edit = `<button class="plain" data-stage="0">${icon('edit')}${t('पर्ची बदलें','Edit list')}</button>`;
  if (stage===0) return `${head(1,t('मेरी पर्ची','My list'))}
    <p>${blocked?t('जो सामान उपलब्ध नहीं है उसे हटाएँ, फिर आगे बढ़ें।','Remove unavailable items to continue.'):t('साइज़ और गिनती देख लें। फिर चुनें कि सामान कैसे लेंगे।','Check sizes and quantities, then choose how to get your items.')}</p>
    <button class="primary" data-stage="1" ${blocked?'disabled':''}>${t('डिलीवरी चुनें','Choose delivery')}${icon('next')}</button>
    <a class="plain" href="products.html">＋ ${t('और सामान जोड़ें','Add more items')}</a>${blocked ? '' : printButton()}${newButton()}`;
  if (stage===1) return `${head(2,t('सामान कैसे लेंगे?','How will you get it?'))}
    <form id="delivery">
    ${[['pickup','store',t('दुकान से लेंगे','Store pickup')],['delivery','truck',t('घर पर मँगाएँगे','Home delivery')]].map(([type,k,label])=>
      `<label class="choice">${icon(k)}${label}<input type="radio" name="method" value="${type}" ${details.method===type?'checked':''}></label>`).join('')}
    <label>${t('नाम (ज़रूरी नहीं)','Name (optional)')}<input name="name" autocomplete="name" maxlength="72" value="${esc(details.name)}"></label>
    <label id="place" ${delivery()?'':'hidden'}>${t('गाँव, पता और पास की पहचान','Village, address and landmark')}
      <textarea name="address" maxlength="280" rows="3" autocomplete="street-address" ${delivery()?'required':'disabled'}>${esc(details.address)}</textarea></label>
    <label>${t('समय या खास बात (ज़रूरी नहीं)','Time or instructions (optional)')}
      <textarea name="note" rows="2" maxlength="180" placeholder="${t('जैसे, दोपहर बाद','For example, after 2 pm')}">${esc(details.note)}</textarea></label>
    <button type="submit" class="primary">${t('बिल जाँचें','Review invoice')}${icon('next')}</button>
    </form>${edit}`;
  return `${head(3,t('बिल जाँच लें','Review your invoice'))}
    <p>${t('WhatsApp खुलेगा। वहाँ भेजने का बटन दबाएँ। दुकान से जवाब मिलने पर ही ऑर्डर पक्का होगा।','Tap Send in WhatsApp. Your order still needs confirmation from the shop.')}</p>
    <button class="primary send" data-send>${icon('chat')}${t('WhatsApp खोलें','Open WhatsApp')}</button>
    ${printButton()}<button class="plain" data-stage="1">${icon('truck')}${t('डिलीवरी बदलें','Edit delivery')}</button>${edit}
    <details id="message"><summary>${t('मैसेज देखें या कॉपी करें','View or copy message')}</summary>
    <textarea rows="8" readonly aria-label="WhatsApp">${esc(message())}</textarea><button class="plain" data-copy>${t('कॉपी करें','Copy')}</button></details>${newButton()}`;
}
function message() {
  const {rows,label,total} = totals();
  return [t('नमस्ते, कृपया दाम और उपलब्धता बताएं।','Please confirm prices and stock.'),
    'Vishwakarma Enterprises · '+estimate.number+' · '+issueDate(),'',
    ...rows.map((r,i) => (i+1)+'. '+[r.title,r.brand,r.size].filter(Boolean).join(' · ')+' — '+r.qty+' '+unit(r.unit)+(r.rate ? ' × '+money(r.rate)+' = '+money(r.amount) : t(' · दाम पूछें',' · Ask for price'))),
    '',label+' — '+total, ...deliveryLines(),
    delivery()?t('डिलीवरी शुल्क व अंतिम राशि की पुष्टि करें।','Please confirm delivery charges and final amount.'):''].join('\n');
}
function notice(msg='') {
  $('#alerts').textContent = msg;
  if(msg && !$('#desk').hidden) $('#alerts').scrollIntoView({block:'nearest'});
}
function show() {
  $('#desk').classList.remove('enter');
  $('#back').innerHTML = icon('back')+t('सामान देखें','Browse products');
  $('#locale').textContent = t('English','हिन्दी');
  document.title = t('मेरी पर्ची','My list')+' · Vishwakarma Enterprises';
  $('#steps').innerHTML = list.length ? [t('पर्ची','My list'),t('डिलीवरी','Delivery'),t('बिल','Review')].map((s,i)=>
    `<div ${i===stage?'aria-current="step"':''} class="${i<=stage?'on':''}"><span>${i<stage?icon('check'):i+1}</span>${s}</div>`).join('') : '';
  $('#steps').setAttribute('aria-label',t('आपका चरण','Progress'));
  $('#desk').hidden = !list.length;
  $('#jump').hidden = !list.length || stage===1;
  $('#jump').innerHTML = (stage===0?t('डिलीवरी के विकल्प','Delivery options'):t('बिल सेव करें या भेजें','Save or send'))+icon('down');
  document.body.dataset.stage=String(stage);
  $('#steps').classList.remove('progress');
  if(!list.length) {
    document.body.classList.remove('below');
    $('#steps').innerHTML = `<div class="empty">${t('पर्ची अभी खाली है','Your list is empty')}<a class="primary" href="products.html">${t('सामान जोड़ें','Add items')}</a></div>`;
    $('#paper').textContent='';
    $('#actions').textContent='';
    return;
  }
  const info = totals();
  $('#paper').innerHTML = receipt(info);
  $('#actions').innerHTML = `<section>${options(info.blocked)}</section>
    <a class="help" href="tel:9006073802">${icon('phone')}${t('दुकान पर कॉल करें','Call the shop')}</a>`;
}
// The mobile shortcut only moves focus. It never opens WhatsApp or submits a form.
const actions = $('#actions');
const actionObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  const entry = entries[entries.length-1];
  if (entry.isIntersecting) actions.classList.remove('waiting');
  document.body.classList.toggle('below', !entry.isIntersecting && entry.boundingClientRect.top>0);
}) : null;
function reveal(target) {
  target.tabIndex=-1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
}
function animateStep() {
  const root=$('#desk');
  root.classList.remove('enter');
  if (actionObserver) {
    // Start the illustration when it first comes into view on a small phone.
    actionObserver.disconnect();
    actions.classList.add('waiting');
    actionObserver.observe(actions);
  }
  // Apply animations only to deliberate stage changes, never to a quantity re-render.
  void root.offsetWidth;
  root.classList.add('enter');
}
function move(next) {
  stage = next;
  undo = null;
  confirmingNew = false;
  notice();
  show();
  animateStep();
  $('#steps').classList.add('progress');
  reveal(stage===1 && matchMedia('(max-width:930px)').matches ? $('#actions') : $('#steps'));
}
function save(next, restoreEstimate = null) {
  try {
    write(next);
    list = next;
    if (restoreEstimate) localStorage.setItem(referenceKey,JSON.stringify(restoreEstimate));
    estimate = list.length ? readReference(localStorage) : null;
    if(list.length && !estimate){load();return false;}
    show();
    notice();
    return true;
  } catch {
    if(!list.length || estimate) show(); else load();
    notice(t('बदलाव सेव नहीं हुआ।','Changes could not be saved.'));
    return false;
  }
}
function update(index,qty) {
  if(!Number.isInteger(qty) || qty < 1 || qty>9999) {
    show();
    notice(t('1 से 9999 तक गिनती भरें।','Enter a number from 1 to 9999.'));
    return;
  }
  const next = list.slice();
  next[index] = {...next[index],qty};
  if (save(next)) highlight(index);
}
async function refresh() {
  if (busy) return false;
  busy = true;
  const before = JSON.stringify(totals());
  const old = JSON.stringify(list);
  try {
    catalogue = await refreshProducts();
    list = read();
    const previousEstimate=estimate?.number;
    estimate=list.length ? await ensureReference(localStorage) : null;
    if (previousEstimate!==estimate?.number) Object.assign(details,{method:'pickup',name:'',address:'',note:''});
    if (previousEstimate!==estimate?.number || old !== JSON.stringify(list) || before !== JSON.stringify(totals()) || totals().blocked) {
      move(0);
      notice(t('पर्ची बदली है। दाम और सामान फिर जाँचें।','Your list changed. Review items and prices again.'));
      return false;
    }
    return true;
  } catch {
    notice(t('दाम नहीं जाँच पाए। इंटरनेट देखकर दोबारा कोशिश करें।','Could not verify prices. Check your connection and retry.'));
    return false;
  } finally {busy=false;}
}
async function load() {
  const seq=++loadSequence;
  try {
    list = read();
    if (list.length) {
      notice(t('दाम जाँच रहे हैं…','Checking prices…'));
      const products=await refreshProducts();
      if (seq!==loadSequence) return;
      catalogue=products;
      list = read();
    }
    const prior=estimate?.number;
    const nextEstimate=list.length ? await ensureReference(localStorage) : null;
    if(seq!==loadSequence) return;
    estimate=nextEstimate;
    if (prior && prior!==estimate?.number) Object.assign(details,{method:'pickup',name:'',address:'',note:''});
    notice();
    show();
    animateStep();
  } catch {
    if (seq!==loadSequence) return;
    $('#desk').hidden = true;
    notice(t('पर्ची नहीं खुली। इंटरनेट और ब्राउज़र स्टोरेज जाँचें।','Unable to open your list. Check your connection and browser storage.'));
    $('#steps').innerHTML = '<button class="plain" data-retry>'+t('फिर कोशिश करें','Retry')+'</button>';
  }
}
document.addEventListener('input', ({target:f}) => {
  if (f.matches('[data-qty]')) {
    const n = Number(f.dataset.qty);
    if (/^[1-9]\d{0,3}$/.test(f.value)) {
      const next = list.slice();
      next[n] = {...next[n],qty:Number(f.value)};
      try {write(next);} catch {notice(t('बदलाव सेव नहीं हुआ।','Could not save changes.'));return;}
      list = next;
      const info = totals();
      const row = info.rows[n];
      if(row.rate) f.closest('.line').querySelector('.amount').textContent = money(row.amount);
      f.closest('.line').querySelector('.count').textContent = row.qty+' '+unit(row.unit);
      f.closest('.line').querySelector('[data-minus]').disabled = row.qty===1;
      f.closest('.line').querySelector('[data-plus]').disabled = row.qty===9999;
      $('.sum strong').textContent = info.total;
      highlight(n);
    }
    return;
  }
  if(!f.closest('#delivery')) return;
  details[f.name] = f.value;
  if(f.name === 'method') {
    $('#place').hidden = !delivery();
    const address = $('#place textarea');
    address.disabled = !delivery();
    address.required = delivery();
  }
  if(f.name==='address') f.setCustomValidity('');
});
function waitingButton(button, label) {
  const previous=button.innerHTML;
  button.disabled=true;
  button.setAttribute('aria-busy','true');
  button.innerHTML='<span class="spinner" aria-hidden="true"></span>'+label;
  return ()=>{
    button.disabled=false;
    button.removeAttribute('aria-busy');
    button.innerHTML=previous;
  };
}
document.addEventListener('submit',async e=>{
  e.preventDefault();
  if (busy) return;
  const data = new FormData(e.target);
  for (const k of ['name','address','note','method']) {
    if (data.has(k)) details[k]=String(data.get(k));
  }
  const field = $('#place textarea');
  if(delivery() && !details.address.trim()) {
    field.setCustomValidity(t('कृपया पता लिखें।','Enter your address.'));
    return field.reportValidity();
  }
  const form = e.target;
  const done=waitingButton(form.querySelector('[type=submit]'),t('जाँच रहे हैं…','Checking…'));
  const inputs = form.querySelectorAll(':enabled');
  inputs.forEach(f=>{ f.disabled=true; });
  const verified = await refresh();
  inputs.forEach(f=>{ f.disabled=false; });
  done();
  if(verified && stage===1) move(2);
});
document.addEventListener('change',({target:f})=>{
  if (f.matches('[data-qty]')) {
    const n = Number(f.dataset.qty);
    if (+f.value !== list[n].qty) update(n, /^\d+$/.test(f.value)? Number(f.value):0);
    else f.value = list[n].qty;
  }
});
document.addEventListener('click',async e=>{
  const b = e.target.closest('button');
  if (!b || b.type==='submit' && b.form) return;
  const d = b.dataset;
  if (b.id==='jump') return reveal($('#actions'));
  if ('retry' in d) return location.reload();
  if (busy) return;
  if (b.id==='locale') {
    const language = t('en','hi');
    document.documentElement.lang = language;
    try {localStorage.setItem('ve-language', language);} catch {}
    if(estimate || !list.length){notice();show();} else location.reload();
  }
  if ('stage' in d) move(Number(d.stage));
  if ('plus' in d || 'minus' in d) {
    const i = Number(d.plus ?? d.minus);
    update(i,list[i].qty+('plus' in d?1:-1));
    $(`[data-${'plus' in d?'plus':'minus'}="${i}"]`)?.focus({preventScroll:true});
  }
  if ('remove' in d) {
    const old = list, oldEstimate = estimate;
    confirmingNew=false;
    if(save(list.filter((r,i)=>i!==Number(d.remove)))) {
      undo = {list:old,estimate:oldEstimate};
      $('#alerts').innerHTML = t('सामान हटा दिया।','Item removed.')+' <button data-undo>'+t('वापस जोड़ें','Undo')+'</button>';
      $('#alerts').scrollIntoView({block:'nearest'});
    }
  }
  if ('undo' in d && undo) {save(undo.list,undo.estimate);undo=null;}
  if ('new' in d || 'cancelNew' in d) {
    confirmingNew='new' in d;
    const section=$('#actions section');
    const panel=section.querySelector('.new-list,.new-confirm');
    panel.outerHTML=newButton();
    section.querySelector(confirmingNew?'[data-cancel-new]':'[data-new]').focus({preventScroll:true});
    return;
  }
  if ('confirmNew' in d) {
    confirmingNew=false;
    if (save([])) {
      stage=0;undo=null;
      Object.assign(details,{method:'pickup',name:'',address:'',note:''});
      show();
      notice(t('नई पर्ची तैयार है। सामान जोड़ें।','Your new list is ready. Add items.'));
      reveal($('#steps'));
    }
    return;
  }
  if ('copyNumber' in d) {
    try {
      await navigator.clipboard.writeText(estimate.number);
      b.innerHTML=icon('check');
      b.setAttribute('aria-label',t('नंबर कॉपी हो गया','Number copied'));
      setTimeout(()=>{if(b.isConnected){b.innerHTML=icon('copy');b.setAttribute('aria-label',t('पर्ची नंबर कॉपी करें','Copy estimate number'));}},1400);
    } catch {
      const range=document.createRange();
      range.selectNodeContents($('#estimate-number'));
      const selection=window.getSelection();
      selection.removeAllRanges();selection.addRange(range);
      notice(t('नंबर चुन दिया गया है। इसे कॉपी करें।','Number selected. Copy it now.'));
    }
    return;
  }
  if ('pdf' in d) {
    if (b.disabled) return;
    const done=waitingButton(b,t('बन रहा है…','Preparing…'));
    try {
      if (!await refresh() || stage===1) return;
      const data=billData(totals());
      const snapshot=JSON.stringify(list);
      const logo=$('.brand img');
      data.rows=data.rows.map(r=>({...r,qtyText:r.qty+' '+unit(r.unit),
        priceText:r.rate?money(r.rate):'—',amountText:r.rate?money(r.amount):data.ask}));
      const {makePDF}=await import('./bill-pdf.js?v=20261217-5');
      const blob=await makePDF(data,logo);
      if (!b.isConnected || JSON.stringify(list)!==snapshot ||
          readReference(localStorage)?.number!==data.reference) return;
      notice();
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download=data.reference+'.pdf';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    } catch (error) {
      console.warn('Estimate PDF export failed', error.name, error.message);
      notice(t('PDF नहीं बना। प्रिंट से सेव करने की कोशिश करें।','PDF unavailable. Try saving through Print.'));
    } finally {
      done();
    }
    return;
  }
  if ('print' in d) {
    const done=waitingButton(b,t('जाँच रहे हैं…','Checking…'));
    const ready = await refresh();
    done();
    if (ready && stage !== 1) {notice();show();window.print();}
  }
  if ('copy' in d) {
    const f = $('#message textarea');
    f.select();
    try {await navigator.clipboard.writeText(f.value);b.textContent=t('कॉपी हो गया','Copied');}
    catch {b.textContent=t('चुना हुआ मैसेज कॉपी करें','Copy the selected text');}
  }
  if ('send' in d) {
    const done=waitingButton(b,t('जाँच रहे हैं…','Checking…'));
    const ready = await refresh();
    done();
    if (!ready || stage!==2) return;
    notice();
    const url = 'https://wa.me/918709820193?text='+encodeURIComponent(message());
    if(url.length>7500) {
      $('#message').open = true;
      if (!$('#message a')) $('#message').insertAdjacentHTML('beforeend','<a class="plain" href="https://wa.me/918709820193">WhatsApp →</a>');
      notice(t('लंबी पर्ची है। मैसेज कॉपी करके WhatsApp में पेस्ट करें।','Long list. Copy the message and paste it in WhatsApp.'));
      $('#message summary').textContent = t('मैसेज कॉपी करके WhatsApp में पेस्ट करें।','Copy and paste the message in WhatsApp.');
      $('#message').scrollIntoView();
    } else location.assign(url);
  }
});
try {document.documentElement.lang = localStorage.getItem('ve-language') === 'en'?'en':'hi';} catch {}
window.addEventListener('storage',e=>{if(e.key===key || e.key===referenceKey || !e.key) {stage=0;undo=null;confirmingNew=false;load();}});
window.addEventListener('pageshow',e=>{if(e.persisted){stage=0;load();}});
load();
