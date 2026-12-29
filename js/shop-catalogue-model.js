// Presentation-only helpers. No changes to catalogue, cart or registration rules.
export const validPrice=n=>Number.isFinite(Number(n))&&Number(n)>0?Number(n):0;
export const normalizeSearch=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[०-९]/g,c=>String('०१२३४५६७८९'.indexOf(c))).replace(/(\d)\s+(?=mm\b|cm\b|kg\b|hp\b|इंच|मिमी)/g,'$1').replace(/[\s,/_-]+/g,' ').trim();
const aliases={elbo:'elbow','एल्बो':'elbow','एल्बोव':'elbow','पाइप':'pipe','टंकी':'tank'};
const expand=s=>normalizeSearch(s).split(' ').map(w=>aliases[w]??w).join(' ');
// Build the searchable text once per catalogue load and normalize each query once.
export const searchTokens=query=>expand(query).split(' ').filter(Boolean);
export const productSearchText=(product,categoryNames='')=>expand([product.id,product.brand,product.name?.hi,product.name?.en,product.description?.hi,product.description?.en,categoryNames,product.unit,...(product.sizes||[]).map(s=>s.name)].join(' '));
export const matchesSearchText=(text,tokens)=>tokens.every(t=>text.includes(t));
export function matches(product,query,categoryNames=''){
 return matchesSearchText(productSearchText(product,categoryNames),searchTokens(query));
}
export function summarize(items){
 const units=new Set(items.map(p=>p.unit||'piece'));
 const values=items.flatMap(p=>p.sizes?.length?p.sizes.filter(s=>p.mrpMode!=='hide'||validPrice(s.mrp)).map(s=>validPrice(s.mrp)):[validPrice(p.mrp)]);
 const priced=values.filter(Boolean);
 return {min:priced.length?Math.min(...priced):0,max:priced.length?Math.max(...priced):0,unknown:values.some(v=>!v),mixed:units.size>1,unit:items[0]?.unit||'piece'};
}
export function groupProducts(items){
 const groups=new Map();
 for(const p of items){const family=String(p.familyId||'').trim().toUpperCase();const key=/^F\d{3,}$/.test(family)?'family:'+family:'product:'+p.id;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p)}
 return [...groups.values()];
}
export function sortGroups(groups,mode,lang){
 if(mode==='name')return [...groups].sort((a,b)=>String(a[0].name?.[lang]||a[0].name?.en||'').localeCompare(String(b[0].name?.[lang]||b[0].name?.en||''),lang));
 if(mode==='asc'||mode==='desc'){
  // Decorate each group once; the comparator must not repeatedly scan variant prices.
  return groups.map(group=>{const s=summarize(group);return {group,price:s.mixed?0:s.min}}).sort((a,b)=>{const xp=a.price,yp=b.price;return !xp&&!yp?0:!xp?1:!yp?-1:mode==='asc'?xp-yp:yp-xp}).map(entry=>entry.group);
 }
 return groups;
}
