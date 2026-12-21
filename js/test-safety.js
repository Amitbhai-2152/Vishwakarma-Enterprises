// Dedicated test site. Retain the existing layout, but prevent contacting the shop.
(()=>{const allowed=location.origin==='https://vishwakarma-enterprises-test.netlify.app';
 const block=a=>{if(!a)return false;const href=a.getAttribute('href')||'';return href==='#test-contact-disabled'||/^(tel:|mailto:|whatsapp:|https?:\/\/(?:wa\.me|(?:api\.|web\.)?whatsapp\.com)\/)/i.test(href)};
 const scrub=()=>{for(const a of document.querySelectorAll('a[href]'))if(block(a)&&a.getAttribute('aria-disabled')!=='true'){a.setAttribute('href','#test-contact-disabled');a.removeAttribute('target');a.setAttribute('aria-disabled','true');a.classList.add('ve-test-disabled');a.title='Disabled in TEST';}};
 const start=()=>{const banner=document.createElement('div');banner.className='ve-test-banner';banner.textContent='TEST ONLY · ';const small=document.createElement('small');small.textContent=allowed?'Fictional information only. No real orders or messages.':'Preview only · submissions disabled.';banner.append(small);const a=document.createElement('a');a.href='https://ve-test-workspace--leafy-panda-558fad.netlify.app/environment-manager.html';a.textContent='TEST admin ↗';banner.append(a);document.body.prepend(banner);scrub();new MutationObserver(scrub).observe(document.body,{childList:true,subtree:true});};
 document.addEventListener('click',e=>{if(block(e.target.closest?.('a'))){e.preventDefault();e.stopImmediatePropagation();}},true);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
