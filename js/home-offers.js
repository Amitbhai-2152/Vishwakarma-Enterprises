import {getStoreControls} from './product-repository.js?v=phase11a4';
import {validateOffers} from './offer-model.js';
import {validateOfferDisplay,publicCouponRules} from './offer-visibility.js';
import {LIVE_OFFERS_READONLY} from './test-environment.js';
const host=document.getElementById('ve-home-offers'),list=document.getElementById('ve-home-coupons');
async function showPublicOffers(){
  if(!host||!list)return;
  host.hidden=true;list.replaceChildren();
  try{
    const c=await getStoreControls();if(!c.offers||!c.orders)return;
    const url=new URL(LIVE_OFFERS_READONLY);url.searchParams.set('v',String(Date.now()));
    const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(6500)});if(!response.ok)return;
    const rules=publicCouponRules(validateOfferDisplay(await response.json(),validateOffers));
    for(const rule of rules){const card=document.createElement('article'),code=document.createElement('strong');code.textContent=rule.code;card.append(code);list.append(card);}
    host.hidden=!rules.length;
  }catch{} // A failed/unverified config never displays offers.
}
showPublicOffers();
