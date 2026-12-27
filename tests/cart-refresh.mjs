import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('cart.html'),css=read('css/cart-refresh.css'),bill=read('js/bill.js');
assert.match(html,/cart-refresh\.css\?v=23a3/);
assert.match(html,/js\/bill\.js\?v=24e1/);
assert.match(html,/preload" href="fonts\/eczar-bold.woff"/);
assert.match(css,/@media screen\{/);
assert.match(css,/font:500 17px\/1\.65/);
assert.match(css,/\.item strong\{font-size:18px/);
assert.match(css,/grid-template-areas:"item item item" "count rate amount" "adjust adjust adjust"/);
assert.match(css,/min-height:56px/);
assert.match(css,/prefers-reduced-motion:reduce[^]*animation:none!important/);
assert.doesNotMatch(css,/url\(["']?https?:/);
assert.match(bill,/\$\('#cart-intro'\)\.hidden=false/);
assert.match(bill,/cart-empty-art/);
assert.match(bill,/aria-current="step"/);
assert.match(bill,/stage===1 && matchMedia\('\(max-width:930px\)'\)\.matches \? \$\('#actions'\)/);
function luminance(hex){const rgb=hex.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;}
for(const [fg,bg] of [['fff9f0','462036'],['fff9f0','703047'],['fff9f0','8b4a47'],['ffffff','542038'],['ffffff','86334e'],['ffffff','087048'],['5a4b53','fffefa'],['542038','f4e3d3'],['174c36','d7ecdd'],['fff9ef','552039'],['754811','fff0d3']]){
 const a=luminance(fg),b=luminance(bg);assert((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,fg+'/'+bg);
}
assert.doesNotMatch(bill,/ऑर्डर से पहले पढ़ें:|Before ordering:/);
assert.match(bill,/\$\{orderButton\(\)\}\s*<p class="checkout-policy"><a href="terms.html"[^>]*>T&amp;C apply<\/a><\/p>/);
assert.match(bill,/cart-draft-terms[^]*?T&amp;C apply/);
assert.match(bill,/दुकान की पुष्टि और आपकी सहमति/);
assert.match(bill,/दाम, छूट और स्टॉक/);
assert.match(bill,/डिलीवरी शुल्क और समय पहले तय करें/);
assert.match(bill,/समस्या, वापसी या बदलाव/);
assert.match(bill,/टैक्स इनवॉइस या भुगतान की रसीद नहीं/);
const terms=read('terms.html');
for(const page of ['privacy.html','delivery.html','returns.html'])assert(terms.includes('href="'+page+'"'),page);
console.log('PASS cart styling, mobile item grid, accessible controls, finite animation, 11 base colour contrast pairs');
