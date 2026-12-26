let productData=[];

// Ten ready-to-edit catalogue cards. Replace the image files and text below with your real products.
// The first four are marked featured so they appear in the Home page's Popular Products section.
let catalogueLoadFailed=false;
let catalogueLoading=true;

const productCopy={hi:{all:"सभी उत्पाद",plumbing:"प्लंबिंग",water:"पानी भंडारण",pumps:"पंप और मोटर",hardware:"हार्डवेयर और पार्ट्स",brand:"ब्रांड",category:"श्रेणी",allBrands:"सभी ब्रांड",availableBrands:"उपलब्ध ब्रांड",multipleBrands:"कई ब्रांड",details:"विवरण देखें",enquire:"WhatsApp पर पूछें",empty:"कोई उत्पाद नहीं मिला।",loading:"उत्पाद सूची लोड हो रही है…",catalogueUnavailable:"उत्पाद सूची अभी उपलब्ध नहीं है। कृपया बाद में फिर कोशिश करें या WhatsApp पर संपर्क करें।",mrp:"एमआरपी"},en:{all:"All Products",plumbing:"Plumbing",water:"Water Storage",pumps:"Pumps & Motors",hardware:"Hardware & Parts",brand:"Brand",category:"Category",allBrands:"All brands",availableBrands:"Available brands",multipleBrands:"Multiple brands",details:"View Details",enquire:"WhatsApp Enquiry",empty:"No products found.",loading:"Loading product catalogue…",catalogueUnavailable:"The product catalogue is temporarily unavailable. Please try again or contact us on WhatsApp.",mrp:"MRP"}};
const homeCopy={hi:{reviews:"ग्राहकों की राय",reviewsTitle:"हमारे ग्राहकों का भरोसा",rating:"औसत रेटिंग",gallery:"हमारी दुकान की झलक",galleryTitle:"देखें हमारी दुकान",map:"हम तक पहुँचें",mapTitle:"दुकान का स्थान",directions:"दिशा-निर्देश पाएँ",openMap:"Google Maps में खोलें",contact:"संपर्क करें",contactTitle:"आज ही बात करें",hours:"व्यावसायिक समय",hoursText:"सोमवार–शनिवार: सुबह 6:00 – शाम 8:00",call:"कॉल करें",whatsapp:"WhatsApp करें",email:"ईमेल करें",review1:"सही सामान और बहुत अच्छा व्यवहार।",review2:"पाइप और पंप की अच्छी रेंज मिली।",review3:"उचित कीमत और जल्दी सेवा।",customer1:"राहुल कुमार",customer2:"संजय सिंह",customer3:"पूजा देवी"},en:{reviews:"Customer Reviews",reviewsTitle:"Trusted by Our Customers",rating:"Average Rating",gallery:"Our Store",galleryTitle:"A Look Inside Our Shop",map:"Find Us",mapTitle:"Visit Our Store",directions:"Get Directions",openMap:"Open in Google Maps",contact:"Contact Us",contactTitle:"Talk to Us Today",hours:"Business Hours",hoursText:"Monday–Saturday: 6:00 AM – 8:00 PM",call:"Call Now",whatsapp:"WhatsApp Us",email:"Email Us",review1:"The right materials and very helpful service.",review2:"Found a good range of pipes and pumps.",review3:"Fair prices and quick service.",customer1:"Rahul Kumar",customer2:"Sanjay Singh",customer3:"Pooja Devi"}};
const language=()=>document.documentElement.lang==="en"?"en":"hi";
const categoryCopy={
  hi:{
    plumbing:"प्लंबिंग पाइप और फिटिंग्स",
    water:"पानी भंडारण",
    pumps:"पंप और मोटर",
    sanitary:"सेनेटरीवेयर",
    bathroom:"बाथरूम फिटिंग्स",
    valves:"वाल्व और नल",
    hardware:"हार्डवेयर और पार्ट्स",
    electrical:"इलेक्ट्रिकल",
    irrigation:"कृषि और सिंचाई",
    adhesives:"एडहेसिव और सीलेंट",
    other:"अन्य"
  },
  en:{
    plumbing:"Plumbing Pipes & Fittings",
    water:"Water Storage",
    pumps:"Pumps & Motors",
    sanitary:"Sanitaryware",
    bathroom:"Bathroom Fittings",
    valves:"Valves & Taps",
    hardware:"Hardware & Parts",
    electrical:"Electrical",
    irrigation:"Agriculture & Irrigation",
    adhesives:"Adhesives & Sealants",
    other:"Other"
  }
};
const categoryIds=["plumbing","water","pumps","sanitary","bathroom","valves","hardware","electrical","irrigation","adhesives","other"];
homeCopy.hi.hoursText="रविवार–शनिवार: सुबह 6:00 – शाम 8:00";
homeCopy.en.hoursText="Sunday–Saturday: 6:00 AM – 8:00 PM";
const formatMrp=(value)=>{const n=Number(value);return Number.isFinite(n)&&n>0?`₹${n.toLocaleString("en-IN",{maximumFractionDigits:2})}`:""};
const unitLabels={piece:{hi:"प्रति पीस",en:"Per piece"},meter:{hi:"प्रति मीटर",en:"Per meter"},kg:{hi:"प्रति किग्रा",en:"Per kg"},litre:{hi:"प्रति लीटर",en:"Per litre"},box:{hi:"प्रति बॉक्स",en:"Per box"}};
const unitLabel=product=>{const key=Object.prototype.hasOwnProperty.call(unitLabels,product?.unit)?product.unit:"piece";return unitLabels[key][language()]};


const escapeHTML=value=>String(value??"").replace(/[&<>"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[char]));
const availabilityCopy={hi:{confirm:"उपलब्धता की पुष्टि करें",available:"उपलब्ध",on_order:"ऑर्डर पर उपलब्ध",unavailable:"फिलहाल अनुपलब्ध"},en:{confirm:"Confirm availability",available:"Available",on_order:"Available on order",unavailable:"Currently unavailable"}};
function safeProductImage(value){
  const fallback="images/product-placeholder.svg";
  if(typeof value!=="string"||!value.trim())return fallback;
  const candidate=value.trim();
  if(/^https:\/\//i.test(candidate)){
    try{const parsed=new URL(candidate);if(parsed.protocol==="https:"&&parsed.hostname&&!parsed.username&&!parsed.password)return parsed.href}catch{}
    return fallback;
  }
  if(/^(?:\.\/)?images\/[A-Za-z0-9_./-]+$/i.test(candidate)&&!candidate.split("/").includes(".."))return candidate;
  return fallback;
}
function card(product){
  const copy=productCopy[language()];
  const name=product.name?.[language()]||product.name?.en||"Product";
  const description=product.description?.[language()]||product.description?.en||"";
  const mrp=formatMrp(product.mrp);
  const brand=product.brand||"Vishwakarma";
  const categoryId=product.category||"hardware";
  const category=categoryCopy[language()][categoryId]||categoryId;
  const image=safeProductImage(product.image);
  const availabilityKey=["confirm","available","on_order","unavailable"].includes(product.availability)?product.availability:"confirm";
  const availability=availabilityCopy[language()][availabilityKey];
  return '<article class="product-card"><div class="product-card-image-wrap"><img src="'+escapeHTML(image)+'" loading="lazy" decoding="async" alt="'+escapeHTML(name)+'" onerror="this.onerror=null;this.src=\'images/product-placeholder.svg\'"><span class="product-badge">'+(product.featured?"Popular":escapeHTML(brand))+'</span></div><div class="product-card-content"><span class="product-category">'+escapeHTML(category)+'</span><span class="product-availability availability-'+availabilityKey+'">'+escapeHTML(availability)+'</span><h3>'+escapeHTML(name)+'</h3>'+(mrp?'<div class="product-mrp"><span>'+unitLabel(product)+'</span><strong>'+mrp+'</strong></div>':"")+'<p>'+escapeHTML(description)+'</p><div class="product-actions"><a class="primary-btn" href="product.html?id='+encodeURIComponent(product.id)+'">'+copy.details+'</a><a class="product-enquiry" target="_blank" rel="noopener" href="https://wa.me/918709820193">'+copy.enquire+'</a></div></div></article>';
}
function familyCard(items){
  const product=items[0];
  const copy=productCopy[language()];
  const name=product.name?.[language()]||product.name?.en||"Product";
  const description=product.description?.[language()]||product.description?.en||"";
  const categoryId=product.category||"hardware";
  const category=categoryCopy[language()][categoryId]||categoryId;
  const brandOptions=items.map(item=>{
    const label=String(item.brand||item.name?.[language()]||item.name?.en||item.id);
    return '<a class="family-brand-option" href="product.html?id='+encodeURIComponent(item.id)+'">'+escapeHTML(label)+'</a>';
  }).join("");
  return '<article class="product-card family-product-card"><div class="product-card-image-wrap"><img src="'+escapeHTML(safeProductImage(product.image))+'" loading="lazy" decoding="async" alt="'+escapeHTML(name)+'" onerror="this.onerror=null;this.src=\'images/product-placeholder.svg\'"><span class="product-badge">'+copy.multipleBrands+'</span></div><div class="product-card-content"><span class="product-category">'+escapeHTML(category)+'</span><h3>'+escapeHTML(name)+'</h3><p>'+escapeHTML(description)+'</p><div class="family-brand-section"><span class="family-brand-label">'+copy.availableBrands+'</span><div class="family-brand-options">'+brandOptions+'</div></div></div></article>';
}
function renderProductCards(items){
  const groups=new Map();
  items.forEach(product=>{
    const rawFamilyId=typeof product.familyId==="string"?product.familyId.trim().toUpperCase():"";
    const familyId=/^F\d{3,}$/.test(rawFamilyId)?rawFamilyId:"";
    const key=familyId?"family:"+familyId:"product:"+String(product.id);
    if(!groups.has(key))groups.set(key,{familyId,items:[]});
    groups.get(key).items.push(product);
  });
  return [...groups.values()].map(group=>group.familyId&&group.items.length>1?familyCard(group.items):card(group.items[0])).join("");
}
function renderFeatured(){
  const target=document.getElementById("featured-products");
  if(!target)return;
  if(!productData.length){
    const message=catalogueLoadFailed?productCopy[language()].catalogueUnavailable:catalogueLoading?productCopy[language()].loading:productCopy[language()].empty;
    target.innerHTML='<p class="empty-state">'+escapeHTML(message)+'</p>';
    return;
  }
  const featured=productData.filter(product=>product.featured);
  const featuredIds=new Set(featured.map(item=>item.id)),featuredFamilies=new Set(featured.map(item=>item.familyId).filter(Boolean));
  const selected=featured.length?productData.filter(product=>featuredIds.has(product.id)||featuredFamilies.has(product.familyId)):productData.slice(0,4);
  if(document.getElementById("ve-home-refresh")){
    const keys=new Set(),limited=selected.filter(p=>{const k=p.familyId||p.id;if(keys.has(k))return true;if(keys.size>=4)return false;keys.add(k);return true;});
    target.innerHTML=renderProductCards(limited);
  }else target.innerHTML=renderProductCards(selected);
}
function renderCatalogue(){
  const target=document.getElementById("products-grid");
  if(!target)return;
  if(!productData.length){
    const message=catalogueLoadFailed?productCopy[language()].catalogueUnavailable:catalogueLoading?productCopy[language()].loading:productCopy[language()].empty;
    target.innerHTML='<p class="empty-state">'+escapeHTML(message)+'</p>';
    return;
  }
  const category=document.getElementById("categoryFilter")?.value||"all";
  const brand=document.getElementById("brandFilter")?.value||"all";
  const query=document.getElementById("searchInput")?.value.toLowerCase()||"";
  const products=productData.filter(product=>{
    const localizedCategory=[categoryCopy.hi[product.category],categoryCopy.en[product.category],product.category].filter(Boolean).join(" ");
    return (category==="all"||product.category===category)&&
      (brand==="all"||product.brand===brand)&&
      [product.name?.hi,product.name?.en,product.brand,product.description?.hi,product.description?.en,localizedCategory].join(" ").toLowerCase().includes(query);
  });
  target.innerHTML=products.length?renderProductCards(products):'<p class="empty-state">'+productCopy[language()].empty+'</p>';
}
function buildFilters(){
  const categories=document.getElementById("categoryFilter");
  const categoryLabel=document.getElementById("categoryFilterLabel");
  const brand=document.getElementById("brandFilter");
  const brandLabel=document.getElementById("brandFilterLabel");
  const search=document.getElementById("searchInput");
  if(categoryLabel)categoryLabel.textContent=productCopy[language()].category;
  if(brandLabel)brandLabel.textContent=productCopy[language()].brand;
  if(categories){
    const selected=categories.value==="all"||categoryIds.includes(categories.value)?categories.value:"all";
    const filters=[{id:"all",label:productCopy[language()].all},...categoryIds.map(id=>({id,label:categoryCopy[language()][id]}))];
    categories.innerHTML=filters.map(({id,label})=>
      '<option value="'+id+'">'+escapeHTML(label)+'</option>'
    ).join("");
    categories.value=selected;
    if(!categories.dataset.bound){
      categories.addEventListener("change",renderCatalogue);
      categories.dataset.bound="true";
    }
  }
  if(brand){
    const selected=brand.value||"all";
    brand.innerHTML='<option value="all">'+productCopy[language()].allBrands+'</option>'+
      [...new Set(productData.map(product=>product.brand).filter(Boolean))].map(item=>'<option value="'+escapeHTML(item)+'">'+escapeHTML(item)+'</option>').join("");
    brand.value=selected;
    if(!brand.dataset.bound){
      brand.addEventListener("change",renderCatalogue);
      brand.dataset.bound="true";
    }
  }
  if(search&&!search.dataset.bound){
    search.addEventListener("input",renderCatalogue);
    search.dataset.bound="true";
  }
}
function loadSprintStyles(){if(document.getElementById("sprint3-styles"))return;const link=document.createElement("link");link.id="sprint3-styles";link.rel="stylesheet";link.href="css/sprint3.css";document.head.appendChild(link)}
function animateCounters(){const values=[1000,10,98],suffixes=["+","+","%"];const counters=[...document.querySelectorAll(".stats-grid strong")];counters.forEach((counter,index)=>{counter.dataset.target=values[index];counter.dataset.suffix=suffixes[index];counter.textContent="0"});const start=()=>counters.forEach(counter=>{const target=Number(counter.dataset.target),startTime=performance.now();const tick=time=>{const value=Math.min(target,Math.floor((time-startTime)/1000*target));counter.textContent=`${value}${counter.dataset.suffix}`;if(value<target)requestAnimationFrame(tick)};requestAnimationFrame(tick)});const observer=new IntersectionObserver(entries=>{if(entries[0]?.isIntersecting){start();observer.disconnect()}},{threshold:.4});const section=document.querySelector(".stats-section");if(section)observer.observe(section)}
function renderSprint3(){const main=document.querySelector("main");if(!main||!document.getElementById("featured-products")||document.getElementById("ve-home-refresh"))return;loadSprintStyles();const lang=language(),copy=homeCopy[lang],reviews=[1,2,3].map(number=>({text:copy[`review${number}`],name:copy[`customer${number}`]}));let root=document.getElementById("sprint3-components");if(!root){root=document.createElement("div");root.id="sprint3-components";main.appendChild(root)}root.innerHTML=`<section class="section reviews-section"><div class="container"><div class="section-title"><span>${copy.reviews}</span><h2>${copy.reviewsTitle}</h2></div><div class="review-summary"><strong>4.8</strong><div><span class="stars" aria-label="4.8 out of 5 stars">★★★★★</span><p>${copy.rating} · 50+ reviews</p></div></div><div class="reviews-carousel" aria-live="polite"><button class="carousel-control previous" aria-label="Previous review">‹</button><article class="testimonial-card"><div class="stars">★★★★★</div><blockquote>“${reviews[0].text}”</blockquote><p>— ${reviews[0].name}</p></article><button class="carousel-control next" aria-label="Next review">›</button></div></div></section><section class="section section-soft"><div class="container"><div class="section-title"><span>${copy.gallery}</span><h2>${copy.galleryTitle}</h2></div><div class="store-gallery">${["images/shop1.jpeg","images/shop2.jpeg","images/shop3.jpeg"].map((image,index)=>`<button class="gallery-item" data-gallery-image="${image}" aria-label="Open shop image ${index+1}"><img src="${image}" loading="lazy" alt="Vishwakarma Enterprises shop view ${index+1}"></button>`).join("")}</div></div></section><section class="section"><div class="container map-contact-grid"><div class="map-panel"><span class="eyebrow">${copy.map}</span><h2>${copy.mapTitle}</h2><iframe title="Vishwakarma Enterprises location" loading="lazy" src="https://www.google.com/maps?q=Shiv%20Temple%20Kajpa%20Rafiganj%20Bihar&output=embed"></iframe><div class="map-actions"><a class="primary-btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=Shiv%20Temple%20Kajpa%20Rafiganj%20Bihar">${copy.directions}</a><a class="map-link" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=Shiv%20Temple%20Kajpa%20Rafiganj%20Bihar">${copy.openMap}</a></div></div><div class="contact-panel"><span class="eyebrow">${copy.contact}</span><h2>${copy.contactTitle}</h2><div class="contact-details"><p><strong>${copy.hours}</strong><br>${copy.hoursText}</p><p><strong>📞 9006073802</strong><br><strong>💬 8709820193</strong><br>✉ jitendra.hardware.shop@gmail.com</p></div><div class="contact-actions"><a class="primary-btn" href="tel:9006073802">${copy.call}</a><a class="secondary-btn" target="_blank" rel="noopener" href="https://wa.me/918709820193">${copy.whatsapp}</a><a class="map-link" href="mailto:jitendra.hardware.shop@gmail.com">${copy.email}</a></div></div></div></section>`;let index=0;const testimonial=root.querySelector(".testimonial-card"),show=()=>{const review=reviews[index];testimonial.innerHTML=`<div class="stars">★★★★★</div><blockquote>“${review.text}”</blockquote><p>— ${review.name}</p>`};root.querySelector(".previous").addEventListener("click",()=>{index=(index+reviews.length-1)%reviews.length;show()});root.querySelector(".next").addEventListener("click",()=>{index=(index+1)%reviews.length;show()});setInterval(()=>{index=(index+1)%reviews.length;show()},6000);root.querySelectorAll(".gallery-item").forEach(button=>button.addEventListener("click",()=>openGalleryLightbox(button.dataset.galleryImage,button.querySelector("img").alt)));animateCounters()}
function openGalleryLightbox(src,alt){let box=document.getElementById("gallery-lightbox");if(!box){box=document.createElement("div");box.id="gallery-lightbox";box.className="gallery-lightbox";box.innerHTML='<button type="button" aria-label="Close image">×</button><img alt="">';document.body.appendChild(box);box.querySelector("button").addEventListener("click",()=>box.classList.remove("open"));box.addEventListener("click",event=>{if(event.target===box)box.classList.remove("open")})}box.querySelector("img").src=src;box.querySelector("img").alt=alt;box.classList.add("open")}

async function loadProducts(){
  catalogueLoadFailed=false;
  catalogueLoading=true;
  productData=[];
  buildFilters();
  if(document.getElementById("products-grid")){
    const query=new URLSearchParams(location.search),search=document.getElementById("searchInput"),category=document.getElementById("categoryFilter");
    if(search&&query.has("q"))search.value=query.get("q").trim().slice(0,120);
    if(category&&categoryIds.includes(query.get("category")))category.value=query.get("category");
  }
  renderFeatured();
  renderCatalogue();
  renderSprint3();
  try{
    const remoteProducts=await import("./product-repository.js?v=phase11a4").then(({getProducts})=>getProducts());
    if(!Array.isArray(remoteProducts))throw new Error("The live catalogue response is invalid.");
    productData=remoteProducts;
    catalogueLoading=false;
    buildFilters();
    renderFeatured();
    renderCatalogue();
    renderHomeDiscovery();
  }catch(error){
    catalogueLoadFailed=true;
    catalogueLoading=false;
    productData=[];
    buildFilters();
    renderFeatured();
    renderCatalogue();
    renderHomeDiscovery();
    console.warn("Live product catalogue could not be loaded; no sample products will be shown.",error);
  }
}
document.addEventListener("DOMContentLoaded",()=>{document.querySelector(".hero-float")?.remove();loadProducts()});
document.addEventListener("languageChanged",()=>{buildFilters();renderFeatured();renderCatalogue();if(productData.length)renderSprint3();renderHomeDiscovery()});


// Visually reviewed category representatives, ordered by image clarity and relevance.
// IDs are only preferences: every candidate must still exist, be visible and belong to the current category.
const homeCategoryPhotoPreferences=Object.freeze({
  plumbing:["P020","P019","P029","P003"],
  water:["P087","P095","P076","P093"],
  pumps:["P177","P179","P178","P180"],
  bathroom:["P170","P171","P172","P164"],
  valves:["P114","P121","P163","P129"]
});
function categoryPhotoCandidates(id,items){
  const visible=items.filter(p=>p.category===id&&p.status!=="hidden"&&p.availability!=="unavailable");
  const preferred=(homeCategoryPhotoPreferences[id]||[]).map(wanted=>visible.find(p=>p.id===wanted)).filter(Boolean);
  const others=[...visible].sort((a,b)=>Number(Boolean(b.featured))-Number(Boolean(a.featured)));
  const images=[...new Set([...preferred,...others].map(p=>safeProductImage(p.image)).filter(src=>src!=="images/product-placeholder.svg"))];
  return images.slice(0,4); // bounded fallback: never load every product image in a category
}
function appendCategoryPhoto(card,images){
  if(!images.length)return;
  const img=document.createElement("img");img.alt="";img.loading="lazy";img.decoding="async";img.width=180;img.height=120;
  let index=0;
  img.addEventListener("error",()=>{index++;if(index<images.length)img.src=images[index];else img.remove();});
  card.append(img);img.src=images[index];
}

// Homepage reads the same validated catalogue; no second fetch or sample products.
function renderHomeDiscovery(){
  const target=document.getElementById("ve-home-categories");if(!target)return;
  const lang=language();target.replaceChildren();
  const categories=categoryIds.filter(id=>productData.some(p=>p.category===id&&! (p.status==="hidden")));
  if(!categories.length){const p=document.createElement("p");p.className="ve-home-status";p.textContent=catalogueLoadFailed?productCopy[lang].catalogueUnavailable:catalogueLoading?productCopy[lang].loading:productCopy[lang].empty;target.append(p);}
  for(const id of categories){
    const items=productData.filter(p=>p.category===id);
    const a=document.createElement("a");a.className="ve-category";a.dataset.category=id;a.href="products.html?category="+encodeURIComponent(id);
    appendCategoryPhoto(a,categoryPhotoCandidates(id,items));
    const label=document.createElement("span");label.className="ve-category-label";label.textContent=categoryCopy[lang][id];a.append(label);target.append(a);
  }
  const host=document.getElementById("ve-home-brands"),list=document.getElementById("ve-home-brand-list");if(!host||!list)return;
  list.replaceChildren();const brands=[...new Set(productData.map(p=>String(p.brand||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  for(const brand of brands.slice(0,16)){const span=document.createElement("span");span.textContent=brand;list.append(span);}
  host.hidden=!brands.length;
}
