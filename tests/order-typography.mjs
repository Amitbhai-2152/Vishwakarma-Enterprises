import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync('css/order-refresh.css','utf8');
const html=readFileSync('track.html','utf8');
const font=readFileSync('fonts/eczar-bold.woff');
assert.equal(font.subarray(0,4).toString(),'wOFF');
assert.ok(font.length<150_000,'local display font budget');
assert.match(readFileSync('fonts/eczar-OFL.txt','utf8'),/SIL Open Font License, Version 1\.1/);
assert.match(css,/@font-face\{[^}]*font-display:swap/);
assert.match(html,/rel="preload" href="fonts\/eczar-bold\.woff" as="font"/);
assert.match(html,/order-refresh\.css\?v=22a2/);
assert.match(css,/font:500 17px\/1\.65 var\(--font\)/);
assert.match(css,/\.ve-orders \.step p\{font-size:16px;font-weight:500/);
assert.match(css,/prefers-reduced-motion:reduce[^]*animation:none!important;transition:none!important/);
assert.match(css,/orders-halo-in \.72s/);
assert.doesNotMatch(css,/url\(["']?https?:/);
function luminance(hex){
 const rgb=hex.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const pairs=[];
for(const bg of ['205c43','103a2c','895113','503018','235b83','182f51','71416d','3e254b','8f3540','4f1e32']){
 assert.ok(css.includes('#'+bg));for(const fg of ['fff9f2','fff7eb'])pairs.push([fg,bg]);
}
pairs.push(['574650','fffefa'],['70451c','f3e3cb'],['ffffff','8a3048']);
for(const [fg,bg] of pairs)assert.ok(contrast(fg,bg)>=4.5,`contrast ${fg}/${bg}: ${contrast(fg,bg)}`);
console.log('PASS: local licensed font, text sizes, reduced motion, and 23 base colour contrast pairs');
