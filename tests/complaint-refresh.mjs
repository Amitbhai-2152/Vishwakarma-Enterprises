import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('complaint.html'),css=read('customer-complaint.css'),motion=read('complaint-motion.js'),js=read('customer-complaint.js');
for(const id of ['lang','mode','formCard','form','name','mobile','order','issue','website','privacyLink','submit','message','success','successTitle','receipt','copy','copyStatus','again'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
assert(!html.includes('♡'));assert.match(html,/class="hero-icon" aria-hidden="true"><span class="support-bubble"/);
assert.match(html,/class="privacy-note"/);assert.match(html,/id="website" tabindex="-1" autocomplete="off"/);
assert.match(html,/id="mobile" type="tel" inputmode="numeric"/);
assert.match(html,/id="success" hidden/);assert.match(html,/id="successTitle" tabindex="-1"/);
assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/grid-template-columns:minmax\(0,1fr\)/);assert.match(motion,/customerSuccess/);assert.match(motion,/customerAgain/);
function fixture(){
 const ids=['lang','mode','formCard','form','name','mobile','order','issue','website','privacyLink','submit','message','success','successTitle','receipt','copy','copyStatus','again'],nodes=Object.fromEntries(ids.map(id=>[id,{id,value:'',textContent:'',hidden:false,focus(){},scrollIntoView(){},setAttribute(){},removeAttribute(){},reset(){for(const id of ['name','mobile','order','issue','website'])nodes[id].value='';}}]));
 const translated=[...html.matchAll(/data-t="([^"]+)"/g)].map(m=>({dataset:{t:m[1]},textContent:''})),help={hidden:false};let calls=0,clip='';const played=[];
 const context=vm.createContext({document:{documentElement:{lang:'hi'},getElementById:id=>nodes[id],querySelectorAll:()=>translated,querySelector:()=>help},location:{origin:'https://sample-review.example',pathname:'/complaint.html',search:''},window:{VEComplaintMotion:{run:s=>played.push(s)}},localStorage:{getItem:()=>'hi',setItem(){}},crypto:{randomUUID:()=> 'mock-request'},URLSearchParams,matchMedia:()=>({matches:true}),navigator:{clipboard:{writeText:async x=>{clip=x;}}},fetch:async()=>{calls++;throw Error('Preview must never contact backend');}});
 vm.runInContext(js,context);return {nodes,translated,help,played,calls:()=>calls,clip:()=>clip,context};
}
const f=fixture();assert.equal(f.nodes.mode.hidden,false);assert.equal(f.help.hidden,true);assert.equal(f.context.document.documentElement.lang,'hi');f.nodes.lang.onclick();assert.equal(f.context.document.documentElement.lang,'en');assert.equal(f.translated.find(x=>x.dataset.t==='title').textContent,'Submit a complaint');
await f.nodes.form.onsubmit({preventDefault(){}});assert.match(f.nodes.message.textContent,/valid/);
Object.assign(f.nodes.name,{value:'DEMO ONLY'});f.nodes.mobile.value='9000000000';f.nodes.issue.value='Fictional sample issue';await f.nodes.form.onsubmit({preventDefault(){}});
assert.equal(f.nodes.receipt.textContent,'VE-C00001');assert.equal(f.nodes.formCard.hidden,true);assert.equal(f.nodes.success.hidden,false);await f.nodes.copy.onclick();assert.equal(f.clip(),'VE-C00001');f.nodes.again.onclick();assert.equal(f.nodes.formCard.hidden,false);assert.equal(f.nodes.success.hidden,true);assert.equal(f.calls(),0);assert(f.played.includes('customerSuccess'));assert(f.played.includes('customerAgain'));
console.log('PASS: required fields, support illustration, responsive/reduced-motion rules, bilingual preview form, validation, sample receipt, copy, reset, zero network calls.');
