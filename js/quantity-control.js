(()=>{
  let currentProduct=null,quantity=1;
  const WA_NUMBER="918709820193";
  const SHEET_URL="https://script.google.com/macros/s/AKfycbxirzEod41QJDpIUBgkgy22KoPedZrXLuxU8PPazpzQ7_jJkU9da8gjOZxsHbVKSSVt/exec";
  let customer={name:"",mobile:"",address:""};
  const lang=()=>document.documentElement.lang==="en"?"en":"hi";
  const units={piece:{en:"Piece",hi:"पीस"},meter:{en:"Meter",hi:"मीटर"},kg:{en:"Kg",hi:"किग्रा"},litre:{en:"Litre",hi:"लीटर"},box:{en:"Box",hi:"बॉक्स"}};
  const unitPer={piece:{en:"MRP per piece",hi:"प्रति पीस MRP"},meter:{en:"MRP per meter",hi:"प्रति मीटर MRP"},kg:{en:"MRP per kg",hi:"प्रति किग्रा MRP"},litre:{en:"MRP per litre",hi:"प्रति लीटर MRP"},box:{en:"MRP per box",hi:"प्रति बॉक्स MRP"}};
  const labels={hi:{quantity:"मात्रा",total:"कुल MRP",minus:"मात्रा घटाएँ",plus:"मात्रा बढ़ाएँ",customer:"ग्राहक की जानकारी",name:"नाम",mobile:"मोबाइल नंबर",address:"पता",namePh:"अपना नाम लिखें",mobilePh:"10 अंकों का मोबाइल नंबर",addressPh:"अपना पूरा पता लिखें",required:"कृपया नाम, मोबाइल नंबर और पता भरें।",mobileError:"कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें।",detailsNote:"WhatsApp भेजने से पहले ग्राहक की जानकारी भरें।",sending:"जांच भेजी जा रही है…"},en:{quantity:"Quantity",total:"Total MRP",minus:"Decrease quantity",plus:"Increase quantity",customer:"Customer details",name:"Name",mobile:"Mobile number",address:"Address",namePh:"Enter your name",mobilePh:"Enter 10-digit mobile number",addressPh:"Enter your full address",required:"Please enter name, mobile number and address.",mobileError:"Please enter a valid 10-digit mobile number.",detailsNote:"Enter customer details before sending the WhatsApp enquiry.",sending:"Sending enquiry…"}};
  const text=()=>labels[lang()];
  const unitKey=product=>Object.prototype.hasOwnProperty.call(units,product?.unit)?product.unit:"piece";
  const unitName=product=>units[unitKey(product)][lang()];
  const unitPerLabel=product=>unitPer[unitKey(product)][lang()];
  const money=value=>{const n=Number(value);return Number.isFinite(n)&&n>0?`₹${n.toLocaleString("en-IN",{maximumFractionDigits:2})}`:"—"};
  const safeQuantity=value=>Math.min(9999,Math.max(1,Math.floor(Number(value)||1)));
  const selectedVariant=()=>{const buttons=[...document.querySelectorAll(".size-option")],active=Number(buttons.find(b=>b.classList.contains("active"))?.dataset.sizeIndex),sizes=currentProduct?.sizes||[];return sizes[active]||null};
  const variantName=()=>{const variant=selectedVariant();return variant&&typeof variant==="object"?String(variant.name??variant.size??""):String(variant??"")};
  const variantMrp=()=>{const variant=selectedVariant(),value=currentProduct?.sizes?.length&&!variant?0:variant&&typeof variant==="object"?Number(variant.mrp):Number(currentProduct?.mrp);return Number.isFinite(value)&&value>0?value:0};
  const getCustomer=()=>{const form=document.getElementById("customer-enquiry-form");if(!form)return customer;const fd=new FormData(form);customer={name:String(fd.get("customerName")||"").trim(),mobile:String(fd.get("customerMobile")||"").replace(/\D/g,"").slice(0,10),address:String(fd.get("customerAddress")||"").trim()};return customer};
  const restoreCustomer=form=>{if(!form)return;const nameField=form.elements.customerName,mobileField=form.elements.customerMobile,addressField=form.elements.customerAddress;if(nameField)nameField.value=customer.name;if(mobileField)mobileField.value=customer.mobile;if(addressField)addressField.value=customer.address};
  const buildMessage=()=>{const c=getCustomer(),productName=currentProduct?.name?.[lang()]||currentProduct?.name?.en||currentProduct?.id||"this product",category=currentProduct?.category||"-",brand=currentProduct?.brand||"-",size=variantName()||"-",perMrp=money(variantMrp()),total=money(variantMrp()*quantity),u=unitName(currentProduct),perLabel=unitPerLabel(currentProduct);return lang()==="en"?`NEW PRODUCT ENQUIRY\n\nCUSTOMER DETAILS\nName: ${c.name||"-"}\nMobile: ${c.mobile||"-"}\nAddress: ${c.address||"-"}\n\nPRODUCT DETAILS\nProduct: ${productName}\nBrand: ${brand}\nCategory: ${category}\nSelected size: ${size}\nQuantity: ${quantity} ${u}\n${perLabel}: ${perMrp}\nTotal MRP: ${total}\n\nPlease share availability and further details.`:`नया उत्पाद पूछताछ\n\nग्राहक की जानकारी\nनाम: ${c.name||"-"}\nमोबाइल नंबर: ${c.mobile||"-"}\nपता: ${c.address||"-"}\n\nउत्पाद की जानकारी\nउत्पाद: ${productName}\nब्रांड: ${brand}\nश्रेणी: ${category}\nचुना गया साइज़: ${size}\nमात्रा: ${quantity} ${u}\n${perLabel}: ${perMrp}\nकुल MRP: ${total}\n\nकृपया उपलब्धता और आगे की जानकारी साझा करें।`};
  const setError=message=>{const error=document.querySelector(".customer-form-error");if(error)error.textContent=message};
  const saveToSheet=()=>{const c=getCustomer(),params=new URLSearchParams({name:c.name,mobile:c.mobile,address:c.address,product:currentProduct?.name?.[lang()]||currentProduct?.name?.en||currentProduct?.id||"",size:variantName(),quantity:String(quantity),unit:unitKey(currentProduct),mrpPerUnit:String(variantMrp()),totalMrp:String(variantMrp()*quantity),language:lang()});let beacon=document.getElementById("sheet-enquiry-beacon");if(!beacon){beacon=document.createElement("img");beacon.id="sheet-enquiry-beacon";beacon.alt="";beacon.setAttribute("aria-hidden","true");beacon.style.cssText="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none";document.body.appendChild(beacon)}beacon.src=`${SHEET_URL}?${params.toString()}`;return true};
  const openWhatsApp=()=>{const message=buildMessage();window.location.href=`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`};
  const sendEnquiry=event=>{event.preventDefault();if(!document.querySelector(".quantity-input")?.reportValidity())return;const form=document.getElementById("customer-enquiry-form"),t=text();getCustomer();if(currentProduct.sizes.length&&!selectedVariant()){setError(lang()==="hi"?"कृपया साइज़ चुनें।":"Choose a size first.");document.querySelector(".size-option")?.focus();return}if(form&&!form.checkValidity()){setError((!customer.name||!customer.mobile||!customer.address)?t.required:t.mobileError);form.reportValidity();return}if(customer.mobile.length!==10){setError(t.mobileError);form.elements.customerMobile?.focus();return}const button=event.currentTarget;button.classList.add("is-sending");button.textContent=t.sending;setError("");saveToSheet();setTimeout(openWhatsApp,200)};
  const ensureForm=card=>{
    let form=card.querySelector("#customer-enquiry-form");
    if(!form){
      form=document.createElement("form");form.id="customer-enquiry-form";form.className="customer-form";
      form.innerHTML=`<div class="customer-form-title">${text().customer}</div><div class="customer-form-note">${text().detailsNote}</div><div class="customer-form-grid"><label><span>${text().name}</span><input type="text" name="customerName" autocomplete="name" placeholder="${text().namePh}" required></label><label><span>${text().mobile}</span><input type="tel" name="customerMobile" inputmode="numeric" autocomplete="tel" maxlength="10" pattern="[0-9]{10}" placeholder="${text().mobilePh}" required></label><label class="customer-address"><span>${text().address}</span><textarea name="customerAddress" rows="3" autocomplete="street-address" placeholder="${text().addressPh}" required></textarea></label></div><div class="customer-form-error" role="alert" aria-live="polite"></div>`;
      const enquiry=card.querySelector("#product-enquiry");(enquiry||card.lastElementChild)?.insertAdjacentElement("beforebegin",form);
    }else{
      form.querySelector(".customer-form-title").textContent=text().customer;form.querySelector(".customer-form-note").textContent=text().detailsNote;form.querySelector("label:nth-child(1) span").textContent=text().name;form.querySelector("label:nth-child(2) span").textContent=text().mobile;form.querySelector(".customer-address span").textContent=text().address;form.elements.customerName.placeholder=text().namePh;form.elements.customerMobile.placeholder=text().mobilePh;form.elements.customerAddress.placeholder=text().addressPh;setError("")
    }
    restoreCustomer(form);
    if(!form.dataset.bound){form.addEventListener("input",()=>{getCustomer();setError("")});form.elements.customerMobile.addEventListener("input",()=>{form.elements.customerMobile.value=form.elements.customerMobile.value.replace(/\D/g,"").slice(0,10);getCustomer()});form.dataset.bound="true"}
  };
  const render=product=>{
    currentProduct=product;
    const t=text(),mrp=variantMrp(),card=document.querySelector(".product-info-card");
    if(!card)return;
    let mrpBox=card.querySelector(".product-detail-mrp");
    if(mrpBox){mrpBox.innerHTML=`<span>${unitPerLabel(product)}</span><strong>${money(mrp)}</strong>`;mrpBox.setAttribute("aria-label",`${unitPerLabel(product)}: ${money(mrp)}`)}
    let control=card.querySelector(".quantity-control");
    if(!control){control=document.createElement("div");control.className="quantity-control";(card.querySelector(".size-options")||mrpBox||card.querySelector("h1"))?.insertAdjacentElement("afterend",control)}
    const u=unitName(product);
    const priceText=mrp>0
      ? `${t.total}: <strong>${money(mrp*quantity)}</strong> <span aria-hidden="true">(${unitPerLabel(product)}: ${money(mrp)})</span>`
      : product.sizes.length && !selectedVariant()
        ? (lang()==='hi'?'पहले साइज़ चुनें।':'Select a size first.')
        : (lang()==='hi'?'दाम दुकान से पूछें।':'Ask the shop for the price.');
    control.innerHTML=`<span class="quantity-label">${t.quantity}</span><div class="quantity-stepper"><button type="button" class="quantity-btn quantity-minus" aria-label="${t.minus}">−</button><input class="quantity-input" type="number" min="1" max="9999" required step="1" inputmode="numeric" value="${quantity}" aria-label="${t.quantity}"><button type="button" class="quantity-btn quantity-plus" aria-label="${t.plus}">+</button></div><span class="quantity-unit">${priceText}</span>`;
    const field=control.querySelector(".quantity-input");
    control.querySelector(".quantity-minus").addEventListener("click",()=>{getCustomer();quantity=safeQuantity(quantity-1);render(currentProduct)});
    control.querySelector(".quantity-plus").addEventListener("click",()=>{getCustomer();quantity=safeQuantity(quantity+1);render(currentProduct)});
    field.addEventListener("input",()=>{
      if(!field.validity.valid)return;
      quantity=Number(field.value);
      if(mrp>0)control.querySelector(".quantity-unit strong").textContent=money(mrp*quantity);
    });
    ensureForm(card);
    window.veSlip?.mount(card,product);
    const enquiry=document.getElementById("product-enquiry");
    if(enquiry&&!enquiry.dataset.sheetWhatsappBound){enquiry.addEventListener("click",sendEnquiry);enquiry.dataset.sheetWhatsappBound="true"}
  };
  if(!document.getElementById("ve-quantity-customer-styles")){
    const style=document.createElement("style");style.id="ve-quantity-customer-styles";
    style.textContent='.customer-form{margin:4px 0 18px;padding:16px;border:1px solid #e2e6eb;border-radius:13px;background:#fafbfc}.customer-form-title{font-weight:800;color:#273142;font-size:16px;margin-bottom:4px}.customer-form-note{color:#667085;font-size:12px;margin-bottom:13px}.customer-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.customer-form-grid label{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;color:#273142}.customer-form-grid input,.customer-form-grid textarea{box-sizing:border-box;width:100%;border:1px solid #d7dce3;border-radius:10px;background:#fff;padding:10px 11px;font:400 14px Poppins,sans-serif;outline:0}.customer-form-grid input:focus,.customer-form-grid textarea:focus{border-color:var(--primary);box-shadow:0 0 0 3px rgba(0,0,0,.04)}.customer-address{grid-column:1/-1}.customer-form-grid textarea{resize:vertical;min-height:78px}.customer-form-error{min-height:18px;margin-top:7px;color:#b42318;font-size:12px;font-weight:600}.quantity-control{display:grid;grid-template-columns:auto auto 1fr;align-items:center;gap:12px;margin:0 0 20px;padding:13px 14px;border:1px solid #e2e6eb;border-radius:13px;background:#fafbfc}.quantity-label{font-weight:700;color:#273142}.quantity-stepper{display:flex;align-items:center;border:1px solid #d7dce3;border-radius:10px;overflow:hidden;background:#fff}.quantity-btn{width:38px;height:38px;border:0;background:#fff;color:var(--primary);font-size:22px;cursor:pointer}.quantity-btn:hover{background:#fff1f1}.quantity-input{width:55px;height:38px;border:0;border-left:1px solid #edf0f3;border-right:1px solid #edf0f3;text-align:center;font:600 15px Poppins,sans-serif;outline:0}.quantity-unit{justify-self:end;color:#667085;font-size:12px;text-align:right}.quantity-unit strong{color:var(--primary);font-size:14px}.customer-form .is-sending{opacity:.7;pointer-events:none}@media(max-width:576px){.customer-form-grid{grid-template-columns:1fr}.customer-address{grid-column:auto}.quantity-control{grid-template-columns:1fr auto;gap:9px}.quantity-unit{grid-column:1/-1;justify-self:start;text-align:left}.quantity-label{font-size:14px}.quantity-stepper{justify-self:end}}';
    document.head.appendChild(style)
  }
  document.addEventListener("productLoaded",event=>{const product=event.detail?.product;if(!product)return;getCustomer();if(!currentProduct||String(currentProduct.id)!==String(product.id))quantity=1;render(product)});
  document.addEventListener("productVariantChanged",event=>{const product=event.detail?.product;if(!product||!currentProduct)return;if(String(currentProduct.id)!==String(product.id))return;getCustomer();render(currentProduct)});
})();