import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {enhanceSharePDF,shareFileNames,shareCustomerNumber} from '../scripts/shop-share-review.mjs';
const source=readFileSync(new URL('../js/bill-pdf.js',import.meta.url),'utf8');
const {makePDF}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const css=readFileSync(new URL('../css/cart-refresh.css',import.meta.url),'utf8');
assert.match(css,/@page\{size:A4;margin:10mm 11mm\}/);
assert.match(css,/\.mast \.storefront\{display:block!important/);
assert.match(css,/grid-template-columns:5% minmax\(0,48%\) 16% 13% 18%/);
assert.match(css,/break-inside:avoid/);
const parts=['यूपीवीसी पाइप','यूपीवीसी एल्बो','सीपीवीसी टी','ब्रास एमटीए','टैंक निप्पल','सॉकेट','बॉल वाल्व','पाइप क्लैंप','एंड कैप','यूनियन'];
const fixture={shop:'विश्वकर्मा एंटरप्राइजेज',proprietor:'प्रो: जितेंद्र कुमार',addressLines:['शिव मंदिर के पास, कजपा, जाखिम','रफीगंज, औरंगाबाद, बिहार'],phone:'+91 90060 73802',reference:'VE-DEMO1234',dateLabel:'दिनांक',date:'27/12/2026',title:'अनुमानित बिल',status:'पुष्टि बाकी',countText:'10 तरह के सामान',numberLabel:'पर्ची नंबर',buyer:['ग्राहक का विवरण','नाम – नमूना ग्राहक | मोबाइल – 6000000000','पता – काल्पनिक गाँव, 123456, नमूना पता','खास बात – दोपहर बाद'],columns:['#','सामान','प्रति यूनिट MRP','मात्रा','राशि'],rows:parts.map((title,i)=>({title,brand:'Sample',size:'25 mm',id:'DEMO-'+String(i+1).padStart(2,'0'),priceText:'₹450',qtyText:'2 पीस',amountText:'₹900',rate:45000})),label:'सामान की कुल MRP',total:'₹9,000',discount:'ऑफर छूट',discountValue:'−₹150',netLabel:'छूट के बाद सामान का जोड़',netValue:'₹8,850',freight:'डिलीवरी शुल्क',freightValue:'₹50',finalLabel:'अनुमानित कुल',finalValue:'₹8,900',pending:'',termsTitle:'नियम व शर्तें',terms:['दुकान की पुष्टि और आपकी सहमति से ही ऑर्डर पक्का होगा।','दाम, छूट और स्टॉक दुकान से पक्के करें।','डिलीवरी शुल्क और समय पहले तय करें।','सामान का साइज़, मात्रा और हालत जाँचें। समस्या, वापसी या बदलाव पर दुकान से संपर्क करें।'],legal:'यह टैक्स इनवॉइस या भुगतान की रसीद नहीं है।',thanks:'धन्यवाद'};
function mockCanvas(){
 const pages=[];let current;
 const ctx={font:'16px sans-serif',textAlign:'left',scale(){},save(){},restore(){},translate(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(x,y,w,h){if(x===0&&y===0&&w===900&&h===1273){current=[];pages.push(current);}},measureText(v){const n=Number(this.font.match(/(\d+)px/)[1]);return{width:Array.from(v).length*n*.62};},fillText(v,x,y,max){current.push({v,x,y,max});}};
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx,toBlob(cb){cb(new Blob([new Uint8Array([255,216,255,217])],{type:'image/jpeg'}));}})};
 return pages;
}
async function run(data){
 const pages=mockCanvas();const blob=await makePDF(data,null);
 const pdf=await blob.text();assert.equal(blob.type,'application/pdf');assert.match(pdf,new RegExp('/Count '+pages.length+' /Kids'));
 for(const page of pages)for(const t of page){assert(t.y>=0&&t.y<=1240,'text outside A4: '+t.v);assert(t.x>=41.99&&t.x<=858.01);}
 return pages;
}
const full=await run(fixture);assert.equal(full.length,1,'ten typical items plus delivery, discounts, buyer and terms should fit one page');
const normalized=v=>v.replace(/\s+/g,'');const text=normalized(full.flat().map(t=>t.v).join(''));for(const part of parts)assert(text.includes(normalized(part)),part);for(const term of fixture.terms)assert(text.includes(normalized(term)),term);
assert(text.includes(normalized(fixture.finalValue)));assert(text.includes(normalized(fixture.legal)));
const pickup=await run({...fixture,discount:'',freight:'',buyer:fixture.buyer.slice(0,2)});assert.equal(pickup.length,1);
const many=Array.from({length:50},(_,i)=>({...fixture.rows[i%10],id:'LONG-'+i,title:'Product '+i+' लंबा उत्पाद नाम सुविधाजनक आकार ब्रास फिटिंग'}));
const multi=await run({...fixture,rows:many,countText:'50 items'});assert(multi.length>1);const all=multi.flat().map(t=>t.v).join(' ');for(const row of many)assert(all.includes(row.id),row.id);assert(all.includes(fixture.finalValue));assert(multi.filter(p=>p.some(t=>t.v==='सामान')).length>1,'repeat table headings');
const pending=await run({...fixture,rows:[{...fixture.rows[0],rate:0,priceText:'—',amountText:'दाम पूछें'}],pending:'1 सामान के दाम दुकान से पूछें।',finalValue:'दुकान से पुष्टि के बाद'});assert(normalized(pending.flat().map(t=>t.v).join('')).includes(normalized('दाम पूछें')));
const once=(s,a,b)=>{assert.equal(s.split(a).length,2);return s.replace(a,b);};
const {makePDF:makeShared}=await import('data:text/javascript;base64,'+Buffer.from(enhanceSharePDF(source,once)).toString('base64'));
const sharedPages=mockCanvas();
const images=await makeShared({...fixture,rows:many},null,'jpg');
assert.equal(images.length,sharedPages.length);assert(images.length>1);
for(const image of images)assert.equal(image.type,'image/jpeg');
assert.equal(shareFileNames('VE-DEMO1234','jpg',images.length).length,images.length);
assert.equal(shareFileNames('VE-DEMO1234','pdf',1)[0],'VE-DEMO1234-DEMO.pdf');
assert.deepEqual(shareFileNames('VE-DEMO1234','jpg',2),['VE-DEMO1234-DEMO-page-1.jpg','VE-DEMO1234-DEMO-page-2.jpg']);
assert.throws(()=>shareFileNames('../bad','jpg',1));assert.throws(()=>shareFileNames('VE-DEMO1234','pdf',2));
assert.equal(shareCustomerNumber('9000000000'),'+919000000000');
for(const bad of ['+919000000000','09000000000','123','9999999999x',''])assert.equal(shareCustomerNumber(bad),null);
mockCanvas();assert.equal((await makeShared(fixture,null,'pdf')).type,'application/pdf');
console.log('PASS sample share PDF/JPG, multi-page images, safe filenames and Indian customer number.');
delete globalThis.document;
console.log('PASS compact A4 layout: 10-item delivery/pickup one-page model, all terms and amounts, 50-item pagination, repeated headings, pending prices');
