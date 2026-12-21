(() => {
  'use strict';
  const key = 've-shopping-list-v1';
  const referenceKey = 've-estimate-reference-v3';
  const hi = () => document.documentElement.lang !== 'en';
  function read() {
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(list) || !list.every(r => r && typeof r.id === 'string' &&
        typeof r.brand === 'string' && typeof r.size === 'string' &&
        Number.isInteger(r.qty) && r.qty > 0 && r.qty <= 9999)) throw Error('Invalid list');
    return list;
  }
  function write(list) {
    // Keep the number through ordinary edits. An empty list starts a fresh
    // shopping session, even when the next item is added on another page.
    if (!list.length || !read().length) localStorage.removeItem(referenceKey);
    localStorage.setItem(key, JSON.stringify(list));
    renderLink();
  }
  function renderLink() {
    if (document.body.classList.contains('ve-bill')) return;
    let total;
    try { total = read().length; } catch { return; }
    document.body.classList.toggle('ve-has-slip', total > 0);
    let link = document.getElementById('ve-view');
    if (!total) return link?.remove();
    if (!link) {
      link = document.createElement('a');
      link.id = 've-view';
      link.href = 'cart.html';
      document.body.append(link);
    }
    link.textContent = hi() ? 'मेरी पर्ची (' + total + ')  ·  बिल देखें →' : 'My list (' + total + ')  ·  View bill →';
  }
  function mount(card, product) {
    const form = card.querySelector('#customer-enquiry-form');
    if (!form || card.querySelector('#ve-add')) return;
    const group = document.createElement('div');
    group.className = 've-group';
    const add = document.createElement('button');
    add.type = 'button';
    add.id = 've-add';
    add.textContent = hi() ? '＋ पर्ची में जोड़ें' : '+ Add to list';
    const selectedIndex=Number(card.querySelector('.size-option.active')?.dataset.sizeIndex);
    const selected=product.sizes?.length ? product.sizes[selectedIndex] : product;
    const missingBlocked=selected && ['disable','hide'].includes(product.mrpMode) && !(selected.mrp>0);
    if(missingBlocked){add.disabled=true;add.textContent=hi()?'दाम उपलब्ध नहीं · ऑर्डर बंद':'Price unavailable · ordering disabled';}
    if (product.availability === 'unavailable') {
      add.disabled = true;
      add.textContent = hi() ? 'अभी उपलब्ध नहीं है' : 'Currently unavailable';
    }
    const status = document.createElement('div');
    status.setAttribute('role','status');
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = hi() ? 'सिर्फ़ इस सामान के लिए WhatsApp पर पूछें' : 'Ask about just this item on WhatsApp';
    form.before(group);
    group.append(add, status, details);
    details.append(summary, form, card.querySelector('#product-enquiry'));
    let locked = false;
    add.onclick = () => {
      if (locked) return;
      const field = card.querySelector('.quantity-input');
      if (!field?.reportValidity()) return;
      const index = Number(card.querySelector('.size-option.active')?.dataset.sizeIndex);
      const sizes = product.sizes || [];
      if (sizes.length && !sizes[index]) {
        status.textContent = hi() ? 'पहले साइज़ चुनें।' : 'Choose a size first.';
        card.querySelector('.size-option')?.focus();
        return;
      }
      const variant = sizes[index];
      if(product.availability==='unavailable'||(['disable','hide'].includes(product.mrpMode)&&!((variant?variant.mrp:product.mrp)>0))){status.textContent=hi()?'इस साइज़ का दाम दुकान से पूछें।':'Ask the shop for this price.';return;}
      const size = variant?.name || '';
      const row = {id: String(product.id), brand: String(product.brand || ''), size,
        occurrence: sizes.slice(0,index).filter(s => s.name === size).length,
        unit: product.unit, name: product.name, qty: Number(field.value), price: variant ? variant.mrp : product.mrp};
      try {
        const list = read();
        const match = list.find(r => ['id','brand','size','occurrence','unit'].every(k => r[k] === row[k]));
        const limit=product.maxOrderQuantity||9999;
        if (row.qty + (match?.qty || 0) > limit) {
          status.textContent = hi() ? 'अधिकतम मात्रा '+limit+' है।' : 'The maximum quantity is '+limit+'.';
          return;
        }
        if (match) match.qty += row.qty;
        else list.push(row);
        write(list);
        status.textContent = (hi() ? '✓ पर्ची में जोड़ा गया' : '✓ Added to list') + ' · ' + [row.brand,size,'× ' + row.qty].filter(Boolean).join(' · ');
        locked = true;
        add.classList.add('added');
        add.textContent=hi()?'✓ जुड़ गया':'✓ Added';
        setTimeout(() => {
          locked = false;
          if (!add.isConnected) return;
          add.classList.remove('added');
          add.textContent=hi()?'＋ पर्ची में जोड़ें':'+ Add to list';
        }, 700);
      } catch {
        status.textContent = hi() ? 'पर्ची सेव नहीं हुई। ब्राउज़र की स्टोरेज जाँचें।' : 'Could not save. Check your browser storage.';
      }
    };
  }
  document.addEventListener('languageChanged',renderLink);
  window.addEventListener('pageshow',renderLink);
  window.addEventListener('storage',renderLink);
  window.veSlip = {read,write,key,mount};
  renderLink();
})();
