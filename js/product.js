const copy={hi:{home:"होम",products:"उत्पाद",features:"मुख्य विशेषताएँ",specifications:"तकनीकी विशिष्टताएँ",selectSize:"साइज़ चुनें",enquire:"WhatsApp पर पूछें",relatedLabel:"और देखें",relatedTitle:"संबंधित उत्पाद",familyBrands:"उपलब्ध ब्रांड",details:"विवरण देखें",unavailable:"उत्पाद उपलब्ध नहीं है।",loading:"उत्पाद लोड हो रहा है…",error:"उत्पाद लोड नहीं हो सका। कृपया बाद में फिर कोशिश करें।",message:"नमस्ते, मुझे {product} के बारे में जानकारी चाहिए। चुना गया साइज़: {size}। मात्रा: {quantity}। कुल MRP: {total}।",mrp:"MRP"},en:{home:"Home",products:"Products",features:"Key Features",specifications:"Technical Specifications",selectSize:"Select size",enquire:"Enquire on WhatsApp",relatedLabel:"More to explore",relatedTitle:"Related Products",familyBrands:"Available brands",details:"View Details",unavailable:"Product unavailable.",loading:"Loading product…",error:"Unable to load this product. Please try again later.",message:"Hello, I would like to enquire about {product}. Selected size: {size}. Quantity: {quantity}. Total MRP: {total}.",mrp:"MRP"}};
const units={piece:{en:"Piece",hi:"प्रति पीस"},meter:{en:"Meter",hi:"प्रति मीटर"},kg:{en:"Kg",hi:"प्रति किग्रा"},litre:{en:"Litre",hi:"प्रति लीटर"},box:{en:"Box",hi:"प्रति बॉक्स"}};
const availabilityCopy={hi:{confirm:"उपलब्धता की पुष्टि करें",available:"उपलब्ध",on_order:"ऑर्डर पर उपलब्ध",unavailable:"फिलहाल अनुपलब्ध"},en:{confirm:"Confirm availability",available:"Available",on_order:"Available on order",unavailable:"Currently unavailable"}};

const language=()=>document.documentElement.lang==="en"?"en":"hi";
const escapeHTML=value=>String(value??"").replace(/[&<>'\"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
const formatMrp=value=>{const n=Number(value);return Number.isFinite(n)&&n>0?`₹${n.toLocaleString("en-IN",{maximumFractionDigits:2})}`:""};
const unitText=unit=>{const key=Object.prototype.hasOwnProperty.call(units,unit)?unit:"piece";return units[key][language()]};
const fallbackImage="images/product-placeholder.svg";
function safeImage(value){
  if(typeof value!=="string"||!value.trim())return fallbackImage;
  const candidate=value.trim();
  if(/^https:\/\//i.test(candidate)){try{const parsed=new URL(candidate);if(parsed.protocol==="https:"&&parsed.hostname&&!parsed.username&&!parsed.password)return parsed.href}catch{}return fallbackImage}
  if(/^(?:\.\/)?images\/[A-Za-z0-9_./-]+$/i.test(candidate)&&!candidate.split("/").includes(".."))return candidate;
  return fallbackImage;
}
function showState(target,text){target.innerHTML=`<p class="empty-state">${text}</p>`}
function updateLabels(){const text=copy[language()],links=document.querySelectorAll(".breadcrumb a");if(links[0])links[0].textContent=text.home;if(links[1])links[1].textContent=text.products;const rl=document.getElementById("related-label"),rt=document.getElementById("related-title");if(rl)rl.textContent=text.relatedLabel;if(rt)rt.textContent=text.relatedTitle}
function dispatchProductLoaded(product){document.dispatchEvent(new CustomEvent("productLoaded",{detail:{product,url:location.href.split("#")[0]}}))}
function dispatchProductVariantChanged(product,index){document.dispatchEvent(new CustomEvent("productVariantChanged",{detail:{product,sizeIndex:index}}))}
function sizeName(size){return size&&typeof size==="object"?String(size.name??size.size??""):String(size??"")}
function sizeMrp(size,product){const value=size&&typeof size==="object"?Number(size.mrp):Number(product?.mrp);return Number.isFinite(value)&&value>0?value:0}

document.addEventListener("DOMContentLoaded",async()=>{
  const target=document.getElementById("product-detail");
  if(!target)return;
  updateLabels();
  showState(target,copy[language()].loading);
  try{
    const {getProducts}=await import("./product-repository.js?v=phase11a4");
    const products=await getProducts();
    if(!Array.isArray(products))throw new Error("Products data is not an array");
    const requestedId=new URLSearchParams(location.search).get("id");
    const normalizedRequestedId=requestedId==null?"":String(requestedId).trim();
    const product=(normalizedRequestedId?products.find(item=>String(item.id).trim()===normalizedRequestedId):products[0])||null;
    if(!product){showState(target,copy[language()].unavailable);return}

    const allProducts=products;
    const sizes=Array.isArray(product.sizes)?product.sizes:[];
    const visibleIndices=sizes.map((size,index)=>index).filter(index=>product.mrpMode!=='hide'||sizeMrp(sizes[index],product)>0);
    let selectedSizeIndex=visibleIndices.length>1?-1:(visibleIndices[0]??0);
    let selectedImage=0;
    let currentQuantity=1;

    const selectedVariant=()=>sizes[selectedSizeIndex]||null;
    const selectedSizeText=()=>sizeName(selectedVariant())||"-";
    const selectedMrp=()=>selectedSizeIndex<0?0:sizeMrp(selectedVariant(),product);
    const productNameForLanguage=()=>product.name?.[language()]||product.name?.en||product.name?.hi||product.id||"Product";
    const selectedUnitText=()=>unitText(product.unit);

    const updateEnquiry=()=>{
      const link=target.querySelector("#product-enquiry");
      if(link){
        link.dataset.baseWhatsappMessage=copy[language()].message
          .replace("{product}",productNameForLanguage())
          .replace("{size}",selectedSizeText())
          .replace("{quantity}",`${currentQuantity} ${selectedUnitText()}`)
          .replace("{total}",formatMrp(selectedMrp()*currentQuantity)||"—");
      }
    };

    const renderRelated=()=>{
      const text=copy[language()];
      const sameFamily=item=>Boolean(product.familyId)&&item.familyId===product.familyId;
      const related=allProducts.filter(item=>String(item.id)!==String(product.id)&&!sameFamily(item)&&item.category===product.category);
      const items=(related.length?related:allProducts.filter(item=>String(item.id)!==String(product.id)&&!sameFamily(item))).slice(0,3);
      const relatedTarget=document.getElementById("related-products");
      if(!relatedTarget)return;
      relatedTarget.innerHTML=items.length?items.map(item=>{
        const values=(item.sizes||[]).map(s=>sizeMrp(s,item)).filter(v=>v>0);
        const display=values.length?Math.min(...values):Number(item.mrp)||0;
        const fromLabel=values.length>1?(language()==="en"?"From ":"से "):"";
        const image=safeImage(item.image);
        return `<article class="product-card"><img src="${escapeHTML(image)}" loading="lazy" decoding="async" alt="${escapeHTML(item.name?.[language()]||item.name?.en||item.name?.hi||item.id)}"><div class="product-card-content"><h3>${escapeHTML(item.name?.[language()]||item.name?.en||item.name?.hi||item.id)}</h3>${display?`<div class="product-mrp"><span>${fromLabel}${text.mrp}</span><strong>${formatMrp(display)}</strong></div>`:""}<p>${escapeHTML(item.description?.[language()]||item.description?.en||item.description?.hi||"")}</p><a class="primary-btn" href="product.html?id=${encodeURIComponent(item.id)}">${text.details}</a></div></article>`;
      }).join(""): `<p class="empty-state">${text.unavailable}</p>`;
      relatedTarget.querySelectorAll("img").forEach(img=>img.addEventListener("error",()=>{img.src=fallbackImage;img.onerror=null},{once:true}));
    };

    let lightbox=null;
    const ensureLightbox=()=>{
      if(lightbox)return lightbox;
      lightbox=document.createElement("div");
      lightbox.id="product-lightbox";
      lightbox.className="lightbox";
      lightbox.innerHTML='<button type="button" aria-label="Close">×</button><img alt="">';
      document.body.appendChild(lightbox);
      const close=()=>{lightbox.classList.remove("open")};
      lightbox.querySelector("button").addEventListener("click",close);
      lightbox.addEventListener("click",event=>{if(event.target===lightbox)close()});
      document.addEventListener("keydown",event=>{if(event.key==="Escape")close()});
      return lightbox;
    };

    const render=()=>{
      const text=copy[language()];
      const name=productNameForLanguage();
      const mrp=formatMrp(selectedMrp());
      document.getElementById("breadcrumb-product").textContent=name;
      document.title=`${name} | Vishwakarma Enterprises`;

      const gallery=Array.isArray(product.gallery)&&product.gallery.length?product.gallery:[product.image];
      const mainImage=safeImage(gallery[selectedImage]||gallery[0]);
      const featureValues=(product.features?.[language()]||product.features?.en||product.features?.hi||[]);
      const availabilityKey=["confirm","available","on_order","unavailable"].includes(product.availability)?product.availability:"confirm";
      const availability=availabilityCopy[language()][availabilityKey];
      const familyProducts=product.familyId?allProducts.filter(item=>item.familyId===product.familyId):[];
      const familyMarkup=familyProducts.length>1?'<div class="product-family-switcher"><h2 class="detail-heading">'+text.familyBrands+'</h2><div class="family-brand-options">'+familyProducts.map(item=>{
        const label=String(item.brand||item.name?.[language()]||item.name?.en||item.id);
        return String(item.id)===String(product.id)?'<span class="family-brand-current" aria-current="page">'+escapeHTML(label)+'</span>':'<a class="family-brand-option" href="product.html?id='+encodeURIComponent(item.id)+'">'+escapeHTML(label)+'</a>';
      }).join('')+'</div></div>':'';
      const specificationRows=[];
      const storedRows=Array.isArray(product.specifications?.rows)?product.specifications.rows:[];
      storedRows.forEach(row=>{
        const preferred=row?.[language()]||{};
        const alternate=row?.[language()==="hi"?"en":"hi"]||{};
        const label=preferred.label||alternate.label||"";
        const value=preferred.value||alternate.value||"";
        if(label&&value)specificationRows.push({label,value});
      });
      if(!specificationRows.length){
        const stored=product.specifications?.[language()]||product.specifications?.en||product.specifications?.hi||{};
        if(stored&&typeof stored==="object"&&!Array.isArray(stored))Object.entries(stored).forEach(([label,value])=>{if(label&&value)specificationRows.push({label:String(label),value:String(value)})});
      }
      const specificationMarkup=specificationRows.length?'<h2 class="detail-heading">'+text.specifications+'</h2><dl class="product-specifications">'+specificationRows.map(row=>'<div><dt>'+escapeHTML(row.label)+'</dt><dd>'+escapeHTML(row.value)+'</dd></div>').join('')+'</dl>':'';

      target.innerHTML=`<div class="product-detail-layout"><section class="product-gallery" aria-label="${escapeHTML(name)} gallery"><img class="product-main-image" id="main-product-image" src="${escapeHTML(mainImage)}" alt="${escapeHTML(name)}" tabindex="0" role="button" aria-label="Open ${escapeHTML(name)} image"><div class="thumbnail-list">${gallery.filter(Boolean).map((image,index)=>`<button type="button" class="thumbnail ${index===selectedImage?"active":""}" data-image-index="${index}" aria-pressed="${index===selectedImage}" aria-label="${escapeHTML(name)} image ${index+1}"><img src="${escapeHTML(safeImage(image))}" alt="" loading="lazy" decoding="async"></button>`).join("")}</div></section><section class="product-info-card"><span class="product-meta">${escapeHTML(product.brand||"")}</span><h1>${escapeHTML(name)}</h1>${familyMarkup}<span class="product-availability availability-${availabilityKey}">${escapeHTML(availability)}</span>${mrp?`<div class="product-detail-mrp"><span>${escapeHTML(selectedUnitText())} MRP</span><strong>${mrp}</strong></div>`:""}<p>${escapeHTML(product.description?.[language()]||product.description?.en||product.description?.hi||"")}</p>${sizes.length?`<h2 class="detail-heading">${text.selectSize}</h2><div class="size-options" role="group" aria-label="${escapeHTML(text.selectSize)}">${sizes.map((size,index)=>!visibleIndices.includes(index)||sizes.findIndex(other=>sizeName(other)===sizeName(size)&&sizeMrp(other,product)===sizeMrp(size,product))!==index?"":`<button type="button" class="size-option ${index===selectedSizeIndex?"active":""}" data-size-index="${index}" aria-pressed="${index===selectedSizeIndex}">${escapeHTML(sizeName(size))}${sizeMrp(size,product)>0?` <span class="size-option-mrp">(${formatMrp(sizeMrp(size,product))})</span>`:` <span class="size-option-mrp">(${language()==="hi"?"दाम पूछें":"Ask price"})</span>`}</button>`).join("")}</div>`:""}${specificationMarkup}${featureValues.length?`<h2 class="detail-heading">${text.features}</h2><ul class="feature-list">${featureValues.map(feature=>`<li>${escapeHTML(feature)}</li>`).join("")}</ul>`:""}<a class="secondary-btn detail-enquiry" id="product-enquiry" target="_blank" rel="noopener" href="#">${text.enquire}</a></section></div>`;

      target.querySelectorAll(".thumbnail").forEach(button=>button.addEventListener("click",()=>{const next=Math.max(0,Number(button.dataset.imageIndex)||0);
        if (next===selectedImage) return;
        selectedImage=next;
        target.querySelector("#main-product-image").src=safeImage(gallery[next]||gallery[0]);
        target.querySelectorAll(".thumbnail").forEach(thumb=>{
          thumb.classList.toggle("active",thumb===button);
          thumb.setAttribute("aria-pressed",String(thumb===button));
        })}));
      target.querySelectorAll(".thumbnail img").forEach(img=>img.addEventListener("error",()=>{img.src=fallbackImage;img.onerror=null},{once:true}));
      target.querySelectorAll(".size-option").forEach(button=>button.addEventListener("click",()=>{const nextIndex=Math.max(0,Number(button.dataset.sizeIndex)||0);selectedSizeIndex=nextIndex;render();dispatchProductVariantChanged(product,selectedSizeIndex)}));
      const main=target.querySelector("#main-product-image");
      if(main){
        main.addEventListener("error",()=>{main.src=fallbackImage;main.onerror=null},{once:true});
        const open=()=>{const box=ensureLightbox();box.querySelector("img").src=safeImage(gallery[selectedImage]||gallery[0]);box.querySelector("img").alt=name;box.classList.add("open")};
        main.addEventListener("click",open);
        main.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();open()}});
      }
      updateEnquiry();
    };

    render();
    renderRelated();
    dispatchProductLoaded(product);
    document.addEventListener("languageChanged",()=>{updateLabels();render();renderRelated();dispatchProductLoaded(product)});
  }catch(error){
    console.error("Product page load failed",error);
    showState(target,copy[language()].error);
  }
});

