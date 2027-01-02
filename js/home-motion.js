/* Finite, lazy, opt-in motion. No checkout, data interfaces, or external dependencies. */
(()=>{
  const still=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const connection=navigator.connection;
  const supported=()=>!still?.matches;
  // Keep static illustrations on constrained hardware or while the tab is hidden.
  const weakDevice=()=>typeof navigator.deviceMemory==='number'&&navigator.deviceMemory<=2||typeof navigator.hardwareConcurrency==='number'&&navigator.hardwareConcurrency<=2;
  const allowedArt=()=>supported()&&!weakDevice()&&!document.hidden&&!connection?.saveData&&!['slow-2g','2g','3g'].includes(connection?.effectiveType);
  const root=document.querySelector('.ve-home');
  if(!root||!supported())return;
  const permitted=new Set(['truck-delivery-service','box']);
  let observer=null;
  const active=new Set();
  const stopArt=()=>{for(const img of active){img.remove();}active.clear();};
  const stop=()=>{root.classList.remove('ve-motion-on');observer?.disconnect();stopArt();};
  const check=()=>{if(!supported())stop();else if(!allowedArt())stopArt();};
  still?.addEventListener?.('change',check);
  connection?.addEventListener?.('change',check);
  document.addEventListener?.('visibilitychange',check);
  window.addEventListener('pagehide',stop,{once:true});
  root.classList.add('ve-motion-on');
  if(!('IntersectionObserver' in window))return;
  observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      observer.unobserve(entry.target);
      if(!supported())continue;
      const target=entry.target;
      if(target.hasAttribute('data-ve-reveal'))target.classList.add('ve-revealed');
      const id=target.dataset.veMotion;
      if(!permitted.has(id)||!allowedArt())continue;
      const img=document.createElement('img');
      img.alt='';img.width=192;img.height=122;img.decoding='async';img.hidden=true;
      img.addEventListener('load',()=>{if(allowedArt()&&active.has(img))img.hidden=false;else img.remove();},{once:true});
      img.addEventListener('error',()=>{active.delete(img);img.remove();},{once:true});
      active.add(img);target.append(img);img.src='images/order-motion/'+id+'.webp';
    }
  },{threshold:.16});
  for(const element of root.querySelectorAll('[data-ve-reveal],[data-ve-motion]'))observer.observe(element);
})();
