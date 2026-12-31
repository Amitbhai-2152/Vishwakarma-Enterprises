// Production checkout only. No admin credentials, grants or signing keys in this window.
const ADMIN='https://leafy-panda-558fad.netlify.app';
const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
export function createStaffHandoff(){
  let popup=null,channel='',ready=false,authorized=false,pending=null;
  function finish(value){if(!pending)return;const p=pending;pending=null;clearTimeout(p.timer);p.resolve(value);}
  function close(){finish({ok:false,code:'STAFF_DENIED'});if(popup&&!popup.closed)popup.close();popup=null;ready=false;authorized=false;channel='';}
  window.addEventListener('message',e=>{
    const b=e.data;if(e.origin!==ADMIN||e.source!==popup||b?.channel!==channel||!pending)return;
    if(b.ready===true&&!ready){ready=true;popup.postMessage(pending.message,ADMIN);return;}
    if(b.id===pending.message.id){if(pending.message.action==='unlock')authorized=b.ok===true;finish(b);}
  });
  function exchange(message){return new Promise(resolve=>{
    if(pending||!popup||popup.closed){resolve({ok:false,code:'STAFF_DENIED'});return;}
    const full={...message,channel,id:nonce()};
    pending={message:full,resolve,timer:setTimeout(()=>finish({ok:false,code:'RETRY'}),20000)};
    if(ready)popup.postMessage(full,ADMIN);
  });}
  return {
    unlock(code){
      if(!/^STAFF-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/.test(code))return Promise.resolve({ok:false,code:'CODE'});
      close();channel=nonce();
      popup=window.open(ADMIN+'/staff-price-production.html#'+new URLSearchParams({origin:location.origin,channel}),'_blank','popup,width=470,height=420');
      if(!popup)return Promise.resolve({ok:false,code:'POPUP'});
      return exchange({action:'unlock',code});
    },
    submit(request,overrides,walkInPayment){if(!authorized||!popup||popup.closed)return Promise.resolve({ok:false,code:'STAFF_DENIED'});return exchange({action:'submit',request,overrides,...(request.version===4?{walkInPayment}:{})});},
    close
  };
}
