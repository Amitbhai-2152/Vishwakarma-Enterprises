(() => {
  'use strict';
  const $=id=>document.getElementById(id), lessons=[...document.querySelectorAll('.lesson')], links=[...document.querySelectorAll('.chapter-nav a')];
  if(!lessons.length)return;
  const motionMedia=matchMedia('(prefers-reduced-motion: reduce)'), mobileMedia=matchMedia('(max-width:700px)');
  let index=0,qty=1,status=0,paused=motionMedia.matches;
  const states=[
    ['दुकान की पुष्टि बाकी','आपका अनुरोध दर्ज हो गया है।','delivery-time'],
    ['ऑर्डर पक्का हुआ','दुकान ने ऑर्डर की पुष्टि कर दी है।','success-check'],
    ['सामान तैयार है','दुकान से सामान ले सकते हैं।','box'],
    ['सामान भेज दिया गया','सामान डिलीवरी के लिए भेजा गया है।','truck-delivery-service'],
    ['ऑर्डर पूरा हुआ','दुकान ने ऑर्डर पूरा दर्ज किया है।','truck-delivery-done'],
    ['ऑर्डर रद्द हुआ','जानकारी के लिए दुकान से पूछें।','box']
  ];
  const searchItems={all:['UPVC पाइप','स्टॉप वाल्व','सबमर्सिबल पंप'],plumbing:['UPVC पाइप'],pumps:['सबमर्सिबल पंप']};
  function still(name){return 'images/user-guide/'+name+'-still.webp'}
  function art(name,active){return paused||!active?still(name):'images/order-motion/'+name+'.webp'}
  function motion(){
    document.body.classList.toggle('motion-off',paused);
    $('motion-toggle').setAttribute('aria-pressed',String(paused));
    $('motion-toggle').textContent=motionMedia.matches?'एनीमेशन बंद':paused?'एनीमेशन चलाएँ':'एनीमेशन रोकें';
    $('motion-toggle').disabled=motionMedia.matches;
    for(const el of document.querySelectorAll('[data-guide-art]')){
      const src=art(el.dataset.guideArt,lessons[index].contains(el));
      if(el.getAttribute('src')!==src)el.setAttribute('src',src);
    }
    const statusImage=$('status-motion');
    const src=art(states[status][2],lessons[index].id==='tracking'&&status!==5);
    if(statusImage.getAttribute('src')!==src)statusImage.setAttribute('src',src);
    statusImage.hidden=status===5;
  }
  function show(i,focus=false){
    index=Math.min(Math.max(i,0),lessons.length-1);
    for(const [j,lesson] of lessons.entries())lesson.hidden=j!==index;
    for(const [j,link] of links.entries())j===index?link.setAttribute('aria-current','step'):link.removeAttribute('aria-current');
    $('guide-progress').textContent='अध्याय '+(index+1)+' / '+lessons.length;
    $('section-topic').textContent=lessons[index].querySelector('h2').textContent;
    $('guide-meter').value=index+1;
    $('previous').disabled=index===0;
    $('next').textContent=index===lessons.length-1?'फिर शुरू करें':'अगला →';
    if(focus&&mobileMedia.matches)$('topic-menu').open=false;
    motion();
    if(focus){lessons[index].querySelector('h2').focus({preventScroll:true});lessons[index].scrollIntoView({block:'start',behavior:paused?'instant':'smooth'});}
  }
  function select(i){const hash='#'+lessons[i].id;if(location.hash===hash)show(i,true);else location.hash=hash}
  function fromHash(){const i=lessons.findIndex(l=>'#'+l.id===location.hash);show(i<0?0:i,i>=0)}
  function renderQty(){
    $('demo-count').textContent=qty;$('demo-result').textContent='कुल MRP: ₹'+(100*qty).toLocaleString('en-IN');
    $('demo-minus').disabled=qty<=1;$('demo-plus').disabled=qty>=9;$('demo-added').textContent='';
  }
  function renderStatus(i){
    status=i;const [name,detail]=states[i];$('status-name').textContent=name;$('status-detail').textContent=detail;
    for(const b of document.querySelectorAll('[data-status]'))b.setAttribute('aria-pressed',String(+b.dataset.status===i));
    motion();
  }
  function choice(selector,key,value){for(const button of document.querySelectorAll(selector))button.setAttribute('aria-pressed',String(button.dataset[key]===value))}
  function renderSearch(value){
    choice('[data-search-demo]','searchDemo',value);
    const results=$('search-results');results.replaceChildren(...searchItems[value].map(name=>{const n=document.createElement('span');n.textContent=name;return n}));
  }
  function renderDelivery(value){
    choice('[data-delivery-demo]','deliveryDemo',value);
    $('delivery-demo').textContent=value==='home'?'घर पर डिलीवरी के लिए गाँव, PIN और पूरा पता भरें।':'दुकान से लेने के लिए डिलीवरी पता नहीं चाहिए।';
  }
  $('demo-minus').onclick=()=>{qty=Math.max(1,qty-1);renderQty()};
  $('demo-plus').onclick=()=>{qty=Math.min(9,qty+1);renderQty()};
  $('demo-add').onclick=()=>{const feedback=$('demo-added');feedback.textContent='✓ अभ्यास की पर्ची में '+qty+' सामान जुड़े।';feedback.classList.remove('confirm');if(!paused){void feedback.offsetWidth;feedback.classList.add('confirm')}};
  for(const b of document.querySelectorAll('[data-status]'))b.onclick=()=>{renderStatus(+b.dataset.status);const panel=document.querySelector('.status-demo');panel.classList.remove('changed');if(!paused){void panel.offsetWidth;panel.classList.add('changed')}};
  for(const b of document.querySelectorAll('[data-search-demo]'))b.onclick=()=>renderSearch(b.dataset.searchDemo);
  for(const b of document.querySelectorAll('[data-delivery-demo]'))b.onclick=()=>renderDelivery(b.dataset.deliveryDemo);
  for(const [i,link] of links.entries())link.onclick=e=>{e.preventDefault();select(i)};
  $('previous').onclick=()=>select(Math.max(0,index-1));
  $('next').onclick=()=>select((index+1)%lessons.length);
  $('replay').onclick=()=>{
    const section=lessons[index];
    if(section.id==='product'){qty=1;renderQty()}
    if(section.id==='search')renderSearch('all');
    if(section.id==='delivery')renderDelivery('pickup');
    if(section.id==='tracking')renderStatus(0);
    if(!paused){for(const node of [section,...section.querySelectorAll('.step-list li,.visual')]){node.style.animation='none';void node.offsetWidth;node.style.animation=''}}
  };
  $('motion-toggle').onclick=()=>{paused=motionMedia.matches||!paused;motion()};
  motionMedia.addEventListener?.('change',()=>{paused=motionMedia.matches;motion()});
  mobileMedia.addEventListener?.('change',()=>{$('topic-menu').open=!mobileMedia.matches});
  $('topic-menu').open=!mobileMedia.matches;
  window.addEventListener('hashchange',fromHash);
  document.body.classList.add('enhanced');document.querySelector('.lesson-controls').hidden=false;document.querySelector('.lesson-footer').hidden=false;
  renderQty();renderSearch('all');renderDelivery('pickup');fromHash();
})();
