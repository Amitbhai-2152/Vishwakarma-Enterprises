(() => {
  'use strict';
  const $=id=>document.getElementById(id), lessons=[...document.querySelectorAll('.lesson')], links=[...document.querySelectorAll('.chapter-nav a')];
  if(!lessons.length)return;
  let index=0,qty=1,status=0;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=media.matches;
  const states=[
    ['दुकान की पुष्टि बाकी','आपका अनुरोध दर्ज हो गया है।','delivery-time'],
    ['ऑर्डर पक्का हुआ','दुकान ने कीमत और उपलब्धता की पुष्टि कर दी है।','success-check'],
    ['सामान तैयार है','सामान दुकान से लेने के लिए तैयार है।','box'],
    ['सामान भेज दिया गया','दुकान ने सामान डिलीवरी के लिए भेज दिया है।','truck-delivery-service'],
    ['ऑर्डर पूरा हुआ','दुकान ने ऑर्डर पूरा दर्ज किया है।','truck-delivery-done'],
    ['ऑर्डर रद्द हुआ','अधिक जानकारी के लिए दुकान से संपर्क करें।','box']
  ];
  function art(name){return paused?'images/user-guide/'+name+'-still.webp':'images/order-motion/'+name+'.webp';}
  function motion(){
    document.body.classList.toggle('motion-off',paused);
    $('motion-toggle').setAttribute('aria-pressed',String(paused));
    $('motion-toggle').textContent=paused?'एनीमेशन चलाएँ':'एनीमेशन रोकें';
    $('motion-toggle').disabled=media.matches;
    for(const el of document.querySelectorAll('[data-guide-art]'))el.src=art(el.dataset.guideArt);
    $('status-motion').src=art(states[status][2]);
    $('status-motion').hidden=status===5;
  }
  function show(i,focus=false){
    index=Math.min(Math.max(i,0),lessons.length-1);
    for(const [j,lesson] of lessons.entries())lesson.hidden=j!==index;
    for(const [j,link] of links.entries())j===index?link.setAttribute('aria-current','step'):link.removeAttribute('aria-current');
    $('guide-progress').textContent='अध्याय '+(index+1)+' / '+lessons.length;
    $('guide-meter').value=index+1;
    $('previous').disabled=index===0;$('next').textContent=index===lessons.length-1?'फिर शुरू करें':'अगला →';
    if(focus){lessons[index].querySelector('h2').focus({preventScroll:true});lessons[index].scrollIntoView({block:'start',behavior:'auto'});}
  }
  function select(i){const hash='#'+lessons[i].id;if(location.hash===hash)show(i,true);else location.hash=hash;}
  function fromHash(){const i=lessons.findIndex(l=>'#'+l.id===location.hash);show(i<0?0:i, i>=0);}
  function renderQty(){$('demo-count').textContent=qty;$('demo-result').textContent='नमूना मात्रा: '+qty;$('demo-minus').disabled=qty<=1;$('demo-plus').disabled=qty>=9;}
  function renderStatus(i){status=i;const [name,detail]=states[i];$('status-name').textContent=name;$('status-detail').textContent=detail;for(const b of document.querySelectorAll('[data-status]'))b.setAttribute('aria-pressed',String(+b.dataset.status===i));motion();}
  $('demo-minus').onclick=()=>{qty=Math.max(1,qty-1);renderQty();};$('demo-plus').onclick=()=>{qty=Math.min(9,qty+1);renderQty();};
  for(const b of document.querySelectorAll('[data-status]'))b.onclick=()=>renderStatus(+b.dataset.status);
  $('previous').onclick=()=>select(Math.max(0,index-1));$('next').onclick=()=>select((index+1)%lessons.length);
  $('replay').onclick=()=>{const section=lessons[index];if(index===3){qty=1;renderQty();}if(index===6)renderStatus(0);for(const node of section.querySelectorAll('.tap')){node.style.animation='none';void node.offsetWidth;node.style.animation='';}for(const img of section.querySelectorAll('[data-guide-art],#status-motion'))if(!paused){const src=img.src;img.removeAttribute('src');img.src=src;}};
  $('motion-toggle').onclick=()=>{paused=media.matches||!paused;motion();};media.addEventListener?.('change',()=>{paused=media.matches;motion();});
  window.addEventListener('hashchange',fromHash);
  document.body.classList.add('enhanced');document.querySelector('.lesson-controls').hidden=false;document.querySelector('.lesson-footer').hidden=false;
  renderQty();renderStatus(0);fromHash();
})();
