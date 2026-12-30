// Review-only, in-memory model. No provider SDK, network, browser permission, or persistence.
const STATES=new Set(['off','permission','pending','verified','blocked','withdrawing','revoked','dismissed']);
const initial=Object.freeze({status:'off',online:true,eligible:false});
export const initialConsent=()=>({...initial});
export function transition(model,action){
 if(!model||!STATES.has(model.status)||typeof model.online!=='boolean'||model.eligible!==false)throw Error('REVIEW_STATE');
 const {status,online}=model;
 const set=s=>({status:s,online,eligible:false});
 if(action==='offline'||action==='online')return {...model,online:action==='online'};
 if(action==='reset')return initialConsent();
 if(action==='dismiss'&&status==='off')return set('dismissed');
 if(action==='allow'&&online&&['off','revoked','dismissed'].includes(status))return set('permission');
 if(action==='grant'&&online&&status==='permission')return set('pending');
 if(action==='deny'&&status==='permission')return set('blocked');
 if(action==='settings-reset'&&status==='blocked')return set('off');
 if(action==='proof'&&online&&status==='pending')return set('verified');
 // Local off intent wins even when a confirmation cannot be obtained. Never silently re-enroll.
 if(action==='withdraw'&&['permission','pending','verified'].includes(status))return set('withdrawing');
 if(action==='confirm-withdrawal'&&online&&status==='withdrawing')return set('revoked');
 return {...model};
}
const copy={
 off:['अभी बंद है','ऑफ़र और नए सामान की सूचना चुनने पर ही चालू होगी।'],
 permission:['आपकी अनुमति चाहिए','यह सिर्फ नमूना है। वास्तविक ब्राउज़र अनुमति नहीं मांगी जाएगी।'],
 pending:['डिवाइस की पुष्टि बाकी','अनुमति मिली है, लेकिन पुष्टि के बिना सूचना नहीं भेजी जाएगी।'],
 verified:['नमूना: डिवाइस की पुष्टि हो गई','यह केवल डिज़ाइन परीक्षण है। असली संदेश नहीं भेजे जाएंगे।'],
 blocked:['अनुमति नहीं मिली','खरीदारी जारी रख सकते हैं। बाद में ब्राउज़र की सेटिंग से अनुमति बदल सकते हैं।'],
 withdrawing:['बंद करने का अनुरोध सुरक्षित है','नमूना सर्वर की पुष्टि बाकी है। दोबारा अनुमति लिए बिना चालू नहीं होगा।'],
 revoked:['सूचनाएँ बंद हैं','फिर चालू करने के लिए नई अनुमति चाहिए।'],
 dismissed:['अभी नहीं','आप बाद में अपनी पसंद बदल सकते हैं।']
};
export function mountReview(doc){
 const root=doc.getElementById('firebase-consent-review');
 if(!root||root.dataset.review!=='true')return false;
 const byId=id=>doc.getElementById(id);
 let state=initialConsent();
 const actions=[...root.querySelectorAll('[data-review-action]')];
 const allowed=()=>({off:['allow','dismiss'],permission:['grant','deny','withdraw'],pending:['proof','withdraw'],verified:['withdraw'],blocked:['settings-reset'],withdrawing:['confirm-withdrawal'],revoked:['allow'],dismissed:['allow']}[state.status]);
 function render(){
  byId('review-status').textContent=copy[state.status][0];byId('review-detail').textContent=copy[state.status][1];
  byId('review-network').textContent=state.online?'नमूना ऑनलाइन':'नमूना ऑफ़लाइन';
  byId('review-network-toggle').textContent=state.online?'ऑफ़लाइन स्थिति देखें':'ऑनलाइन स्थिति देखें';
  for(const button of actions){const a=button.dataset.reviewAction;button.hidden=!allowed().includes(a)&&a!=='reset';button.disabled=!state.online&&['allow','grant','proof','confirm-withdrawal'].includes(a);}
 }
 for(const button of actions)button.addEventListener('click',()=>{state=transition(state,button.dataset.reviewAction);render();});
 byId('review-network-toggle').addEventListener('click',()=>{state=transition(state,state.online?'offline':'online');render();});
 render();return true;
}
if(typeof document!=='undefined')mountReview(document);
