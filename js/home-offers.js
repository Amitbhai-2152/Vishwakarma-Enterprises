import {getStoreControls} from './product-repository.js?v=phase11a4';
import {validateOffers} from './offer-model.js';
import {validateOfferDisplay,publicCouponRules} from './offer-visibility.js';
const host=document.getElementById('ve-home-offers'),list=document.getElementById('ve-home-coupons');
async function showPublicOffers(){
  if(!host||!list)return;
  host.hidden=true;list.replaceChildren();
  try{
    const c=await getStoreControls();if(!c.offers||!c.orders)return;
    const url=new URL('../data/offers.json',import.meta.url);url.searchParams.set('v',String(Date.now()));
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
    let payload;try{const response=await fetch(url,{cache:'no-store',signal:controller.signal});if(!response.ok)return;payload=await response.json();}finally{clearTimeout(timer);}
    const rules=publicCouponRules(validateOfferDisplay(payload,validateOffers));
    for(const rule of rules){const card=document.createElement('article'),code=document.createElement('strong');code.textContent=rule.code;card.append(code);list.append(card);}
    host.hidden=!rules.length;
  }catch{} // A failed/unverified config never displays offers.
}
showPublicOffers();
