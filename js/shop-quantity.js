// TEST product details only. Reuses the existing slip engine; no enquiry network request or personal information.
(()=>{
 let product=null,quantity=1;
 const hi=()=>document.documentElement.lang!=='en';
 const money=n=>'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});
 const max=()=>Math.min(9999,Math.max(1,Number(product?.maxOrderQuantity)||9999));
 const active=card=>product?.sizes?.[Number(card.querySelector('.size-option.active')?.dataset.sizeIndex)];
 const price=card=>{const n=Number(product?.sizes?.length?active(card)?.mrp:product?.mrp);return Number.isFinite(n)&&n>0?n:0};
 function render(next){
  if(!product||product.id!==next.id)quantity=1;
  product=next;
  const card=document.querySelector('.product-info-card');if(!card)return;
  quantity=Math.min(quantity,max());
  const unit=({piece:['प्रति पीस','Per piece'],meter:['प्रति मीटर','Per metre'],kg:['प्रति किग्रा','Per kg'],litre:['प्रति लीटर','Per litre'],box:['प्रति बॉक्स','Per box']}[product.unit]||['प्रति पीस','Per piece'])[hi()?0:1];
  let control=card.querySelector('.quantity-control');
  if(!control){
   control=document.createElement('div');control.className='quantity-control';(card.querySelector('.size-options')||card.querySelector('.product-detail-mrp')||card.querySelector('h1')).insertAdjacentElement('afterend',control);
   control.innerHTML='<span class="quantity-label"></span><div class="quantity-stepper"><button type="button" class="quantity-btn quantity-minus">−</button><input class="quantity-input" type="number" min="1" required step="1" inputmode="numeric"><button type="button" class="quantity-btn quantity-plus">+</button></div><div class="quantity-unit" aria-live="polite"></div>';
   const field=control.querySelector('input'),minus=control.querySelector('.quantity-minus'),plus=control.querySelector('.quantity-plus');
   const step=delta=>{quantity=Math.max(1,Math.min(max(),quantity+delta));field.value=quantity;update()};
   minus.addEventListener('click',()=>step(-1));plus.addEventListener('click',()=>step(1));
   field.addEventListener('input',()=>{if(field.validity.valid){quantity=Number(field.value);update()}else control.querySelector('.quantity-unit').textContent=hi()?'मान्य मात्रा लिखें।':'Enter a valid quantity.'});
   field.addEventListener('change',()=>{if(!field.validity.valid)field.value=quantity;update()});
  }
  const field=control.querySelector('input');field.max=max();field.value=quantity;
  control.querySelector('.quantity-label').textContent=hi()?'मात्रा':'Quantity';field.setAttribute('aria-label',hi()?'मात्रा':'Quantity');
  control.querySelector('.quantity-minus').setAttribute('aria-label',hi()?'मात्रा घटाएँ':'Decrease quantity');control.querySelector('.quantity-plus').setAttribute('aria-label',hi()?'मात्रा बढ़ाएँ':'Increase quantity');
  function update(){
   const p=price(card),total=control.querySelector('.quantity-unit'),mrp=card.querySelector('.product-detail-mrp');
   if(mrp){mrp.querySelector('span').textContent=unit+' MRP';mrp.querySelector('strong').textContent=p?money(p):product.sizes?.length&&!active(card)?'—':hi()?'दाम पूछें':'Ask price'}
   total.textContent=p?(hi()?'कुल MRP: ':'Total MRP: ')+money(Math.round(p*100)*quantity/100):product.sizes?.length&&!active(card)?hi()?'पहले साइज़ चुनें।':'Select a size first.':hi()?'दाम दुकान से पूछें।':'Ask the shop for the price.';
   control.querySelector('.quantity-minus').disabled=quantity<=1;control.querySelector('.quantity-plus').disabled=quantity>=max();
   const add=card.querySelector('#ve-add');if(add){const selected=product.sizes?.length?active(card):product;const blocked=product.availability==='unavailable'||(selected&&['disable','hide'].includes(product.mrpMode)&&!(price(card)>0));add.disabled=Boolean(blocked);if(!add.classList.contains('added'))add.textContent=product.availability==='unavailable'?(hi()?'अभी उपलब्ध नहीं है':'Currently unavailable'):blocked?(hi()?'दाम उपलब्ध नहीं · ऑर्डर बंद':'Price unavailable · ordering disabled'):(hi()?'＋ पर्ची में जोड़ें':'+ Add to list')}
  }
  const enquiry=card.querySelector('#product-enquiry');
  if(!card.querySelector('#customer-enquiry-form')){
   // Existing slip.mount expects this anchor form. No personal fields and no submit action.
   const form=document.createElement('form');form.id='customer-enquiry-form';form.hidden=true;form.addEventListener('submit',e=>e.preventDefault());enquiry.before(form);
   enquiry.href='#test-contact-disabled';enquiry.removeAttribute('target');enquiry.setAttribute('aria-disabled','true');enquiry.textContent=hi()?'TEST में WhatsApp बंद है':'WhatsApp disabled in TEST';
   window.veSlip?.mount(card,product);
  }
  update();
 }
 document.addEventListener('productLoaded',e=>{if(e.detail?.product)render(e.detail.product)});
 document.addEventListener('productVariantChanged',e=>{if(e.detail?.product)render(e.detail.product)});
})();
