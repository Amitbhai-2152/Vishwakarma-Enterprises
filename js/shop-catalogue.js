import {getProducts} from './product-repository.js?v=phase11a4';
import {searchTokens,productSearchText,matchesSearchText,summarize,groupProducts,sortGroups} from './shop-catalogue-model.js?v=31a1';
const copy={
 hi:{title:'अपनी ज़रूरत का सामान खोजें',subtitle:'ब्रांड, साइज़ और कीमत देखकर सही सामान चुनें।',shopPhoto:'हमारी दुकान · कजपा',search:'उत्पाद, ब्रांड या साइज़ खोजें…',category:'श्रेणी',brand:'ब्रांड',sort:'क्रम',reset:'फ़िल्टर हटाएँ',more:'और उत्पाद देखें',retry:'फिर कोशिश करें',all:'सभी उत्पाद',allBrands:'सभी ब्रांड',sorts:['सामान्य','कम MRP पहले','अधिक MRP पहले','नाम के अनुसार'],loading:'उत्पाद लोड हो रहे हैं…',fail:'उत्पाद सूची अभी उपलब्ध नहीं है।',empty:'कोई उत्पाद नहीं मिला। फ़िल्टर बदलकर या दूसरा नाम लिखकर देखें।',count:(shown,total)=>`${total} उत्पाद समूह · ${shown} दिख रहे हैं`,details:'उत्पाद देखें',brands:'ब्रांड चुनें',ask:'दाम पूछें',some:'कुछ साइज़ के दाम पूछें',mixed:'ब्रांड और साइज़ के अनुसार MRP',from:'से',availability:{confirm:'उपलब्धता की पुष्टि करें',available:'उपलब्ध',on_order:'ऑर्डर पर उपलब्ध',unavailable:'फिलहाल अनुपलब्ध'},units:{piece:'प्रति पीस',meter:'प्रति मीटर',kg:'प्रति किग्रा',litre:'प्रति लीटर',box:'प्रति बॉक्स'}},
 en:{title:'Find the right hardware',subtitle:'Browse brands, sizes and prices before you choose.',shopPhoto:'Our shop · Kajpa',search:'Search product, brand or size…',category:'Category',brand:'Brand',sort:'Sort',reset:'Clear filters',more:'Show more products',retry:'Try again',all:'All products',allBrands:'All brands',sorts:['Default','Lowest MRP first','Highest MRP first','By name'],loading:'Loading products…',fail:'The product catalogue is temporarily unavailable.',empty:'No products found. Change the filters or try a different search.',count:(shown,total)=>`${total} product groups · ${shown} shown`,details:'View product',brands:'Choose brand',ask:'Ask for price',some:'Ask for prices of some sizes',mixed:'MRP varies by brand and size',from:'from',availability:{confirm:'Confirm availability',available:'Available',on_order:'Available on order',unavailable:'Currently unavailable'},units:{piece:'Per piece',meter:'Per metre',kg:'Per kg',litre:'Per litre',box:'Per box'}}
};
const categories={plumbing:['प्लंबिंग पाइप और फिटिंग्स','Plumbing Pipes & Fittings'],water:['पानी भंडारण','Water Storage'],pumps:['पंप और मोटर','Pumps & Motors'],sanitary:['सेनेटरीवेयर','Sanitaryware'],bathroom:['बाथरूम फिटिंग्स','Bathroom Fittings'],valves:['वाल्व और नल','Valves & Taps'],hardware:['हार्डवेयर और पार्ट्स','Hardware & Parts'],electrical:['इलेक्ट्रिकल','Electrical'],irrigation:['कृषि और सिंचाई','Agriculture & Irrigation'],adhesives:['एडहेसिव और सीलेंट','Adhesives & Sealants'],other:['अन्य','Other']};
const $=id=>document.getElementById(id),lang=()=>document.documentElement.lang==='en'?'en':'hi',t=()=>copy[lang()],catLabel=id=>categories[id]?.[lang()==='hi'?0:1]||id;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const image=s=>{if(typeof s!=='string')return 'images/product-placeholder.svg';if(/^https:\/\//i.test(s)){try{const u=new URL(s);if(!u.username&&!u.password)return u.href}catch{}}if(/^(?:\.\/)?images\/[A-Za-z0-9_./-]+$/i.test(s)&&!s.split('/').includes('..'))return s;return 'images/product-placeholder.svg'};
const price=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2}),name=p=>p.name?.[lang()]||p.name?.en||p.name?.hi||p.id,href=p=>'product.html?id='+encodeURIComponent(p.id);
const PAGE_SIZE=24;
let data=[],state='loading',limit=PAGE_SIZE,debounce=null,searchIndex=new Map(),visibleGroups=[],shown=0;
function readState(){const q=new URLSearchParams(location.search);$('searchInput').value=(q.get('q')||'').slice(0,120);return {category:Object.hasOwn(categories,q.get('category'))?q.get('category'):'all',brand:q.get('brand')||'all',sort:['asc','desc','name'].includes(q.get('sort'))?q.get('sort'):'default'}}
let selection;
function saveState(){const u=new URL(location.href);for(const [k,v,d] of [['q',$('searchInput').value.trim(),''],['category',selection.category,'all'],['brand',selection.brand,'all'],['sort',selection.sort,'default']]){if(v===d)u.searchParams.delete(k);else u.searchParams.set(k,v)}history.replaceState(history.state,'',u)}
function option(value,label){return '<option value="'+esc(value)+'">'+esc(label)+'</option>'}
function filters(){
 const c=t();$('categoryFilter').innerHTML=option('all',c.all)+Object.keys(categories).map(id=>option(id,catLabel(id))).join('');$('categoryFilter').value=selection.category;
 const brands=[...new Set(data.filter(p=>selection.category==='all'||p.category===selection.category).map(p=>p.brand).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 if(state==='ready'&&!brands.includes(selection.brand))selection.brand='all';
 $('brandFilter').innerHTML=option('all',c.allBrands)+brands.map(b=>option(b,b)).join('');$('brandFilter').value=selection.brand;
 $('shopSort').innerHTML=['default','asc','desc','name'].map((id,i)=>option(id,c.sorts[i])).join('');$('shopSort').value=selection.sort;
 $('shop-categories').innerHTML=['all',...Object.keys(categories).filter(id=>data.some(p=>p.category===id))].map(id=>`<button type="button" data-category="${id}" aria-pressed="${selection.category===id}">${esc(id==='all'?c.all:catLabel(id))}</button>`).join('');
}
function card(items,i,animate=false){
 const p=items[0],c=t(),s=summarize(items),n=name(p),family=items.length>1;
 const amount=s.mixed?esc(c.mixed):s.min?price(s.min)+(s.max>s.min?' – '+price(s.max):'') :esc(c.ask);
 const availability=family?'':`<span class="product-availability availability-${Object.hasOwn(c.availability,p.availability)?p.availability:'confirm'}">${esc(c.availability[p.availability]||c.availability.confirm)}</span>`;
 const variants=family?'<div class="shop-brand-options" aria-label="'+esc(c.brands)+'">'+items.map(item=>'<a class="family-brand-option" href="'+href(item)+'">'+esc(item.brand||name(item))+'</a>').join('')+'</div>':`<a class="shop-action" href="${href(p)}">${esc(c.details)} <span aria-hidden="true">→</span></a>`;
 const desc=p.description?.[lang()]||p.description?.en||p.description?.hi||'';
 return `<article class="product-card shop-card${animate?' shop-card-enter':''}" style="--card-delay:${Math.min(i,7)*35}ms"><a class="shop-image" href="${href(p)}" aria-label="${esc(n)}"><img src="${esc(image(p.image))}" alt="${esc(n)}" loading="${i<4?'eager':'lazy'}" decoding="async" width="300" height="230"></a><div class="product-card-content"><span class="product-category">${esc(catLabel(p.category))}</span><h3><a href="${href(p)}">${esc(n)}</a></h3>${family?'':`<span class="shop-brand">${esc(p.brand||'')}</span>`}${availability}<div class="shop-price"><strong>${amount}</strong>${s.min&&!s.mixed?`<small>MRP · ${esc(c.units[s.unit]||c.units.piece)}</small>`:''}${s.unknown&&s.min&&!s.mixed?`<small>${esc(c.some)}</small>`:''}</div>${desc?`<p class="shop-description">${esc(desc)}</p>`:''}${variants}</div></article>`;
}
function countAndMore(){
 $('shop-count').textContent=t().count(shown,visibleGroups.length);
 $('shop-more').hidden=shown>=visibleGroups.length;
}
function render(animate=false){
 const grid=$('products-grid'),c=t();grid.setAttribute('aria-busy',String(state==='loading'));$('shop-more').hidden=true;$('shop-retry').hidden=state!=='error';
 shown=0;visibleGroups=[];
 if(state!=='ready'){const msg=state==='loading'?c.loading:c.fail;$('shop-count').textContent=msg;grid.innerHTML=state==='loading'?'<div class="shop-skeleton"></div>'.repeat(8):'<p class="shop-empty">'+esc(msg)+'</p>';return}
 const tokens=searchTokens($('searchInput').value);
 const list=data.filter(p=>(selection.category==='all'||p.category===selection.category)&&(selection.brand==='all'||p.brand===selection.brand)&&matchesSearchText(searchIndex.get(p),tokens));
 visibleGroups=sortGroups(groupProducts(list),selection.sort,lang());
 shown=Math.min(limit,visibleGroups.length);
 grid.innerHTML=shown?visibleGroups.slice(0,shown).map((g,i)=>card(g,i,animate&&i<8)).join(''):'<p class="shop-empty">'+esc(c.empty)+'</p>';
 countAndMore();
}
function labels(){const c=t();document.querySelectorAll('[data-shop]').forEach(el=>{el.textContent=c[el.dataset.shop]});$('searchInput').placeholder=c.search;$('searchInput').setAttribute('aria-label',c.search);filters();render()}
function changed(rebuild=false){clearTimeout(debounce);debounce=null;limit=PAGE_SIZE;if(rebuild)filters();saveState();render()}
function showMore(){
 // If the user types and immediately taps More, apply the latest query first.
 if(debounce!==null)changed();
 if(state!=='ready'||shown>=visibleGroups.length)return;
 const grid=$('products-grid'),start=shown;
 limit+=PAGE_SIZE;shown=Math.min(limit,visibleGroups.length);
 grid.insertAdjacentHTML('beforeend',visibleGroups.slice(start,shown).map((g,i)=>card(g,start+i)).join(''));
 countAndMore();
 grid.children[start]?.querySelector('a')?.focus({preventScroll:true});
}
async function load(){state='loading';limit=PAGE_SIZE;render();try{data=await getProducts();searchIndex=new Map(data.map(p=>[p,productSearchText(p,(categories[p.category]||[]).join(' '))]));state='ready';filters()}catch{data=[];searchIndex.clear();state='error'}render(true)}
function init(){selection=readState();labels();$('searchInput').addEventListener('input',()=>{clearTimeout(debounce);debounce=setTimeout(()=>changed(),130)});$('categoryFilter').addEventListener('change',e=>{selection.category=e.target.value;selection.brand='all';changed(true)});$('brandFilter').addEventListener('change',e=>{selection.brand=e.target.value;changed()});$('shopSort').addEventListener('change',e=>{selection.sort=e.target.value;changed()});$('shop-categories').addEventListener('click',e=>{const button=e.target.closest('button[data-category]');if(!button)return;selection.category=button.dataset.category;selection.brand='all';changed(true);[...$('shop-categories').children].find(b=>b.dataset.category===selection.category)?.focus({preventScroll:true})});$('shop-reset').addEventListener('click',()=>{$('searchInput').value='';selection={category:'all',brand:'all',sort:'default'};changed(true);$('searchInput').focus()});$('shop-more').addEventListener('click',showMore);$('products-grid').addEventListener('error',e=>{const img=e.target;if(img?.tagName==='IMG'&&img.getAttribute('src')!=='images/product-placeholder.svg')img.src='images/product-placeholder.svg'},true);$('shop-retry').addEventListener('click',load);document.addEventListener('languageChanged',labels);load()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
