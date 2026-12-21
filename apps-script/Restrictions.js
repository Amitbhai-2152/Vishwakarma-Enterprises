// Private, append-only order restriction history. Same bound script and lock
// as registration: an admin update cannot race the final append decision.
const RST_TAB='Order Restrictions';
const RST_HEADERS=['Mobile','Revision','Action','Reason','Changed at (epoch ms)','Expires at (epoch ms, 0 = permanent)','Request nonce'];
const RST_REASONS=['spam','fake','cancel','other'];
const RST_DAYS=['1','7','30','permanent'];
const RST_MAX=5000;
const rstExact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.prototype.hasOwnProperty.call(o,k));
function rstConfig(){
  const p=PropertiesService.getScriptProperties(),mode=p.getProperty('RESTRICTIONS_MODE'),key=p.getProperty('RESTRICTIONS_API_KEY'),id=p.getProperty(REG_ID_PROPERTY),bound=p.getProperty('RESTRICTIONS_BOUND_TAB');
  if(!mode&&!key&&!bound)return null; // old deployments preserve existing behaviour until explicitly configured
  if(!['TEST','PRODUCTION'].includes(mode)||! /^[a-f0-9]{64}$/.test(key||'')||!id)throw registerError('UNCONFIGURED');
  const name=mode==='TEST'?'Vishwakarma Enterprises – Estimate Register (TEST)':'Vishwakarma Enterprises – Estimate Register';
  return {p,mode,key,id,name,bound};
}
function rstBook(c){
  const b=SpreadsheetApp.openById(c.id);
  if(b.getName()!==c.name)throw registerError('UNCONFIGURED');
  return b;
}
function rstSheet(c){
  if(!c.bound||c.p.getProperty('RESTRICTIONS_BOUND_ID')!==c.id||c.p.getProperty('RESTRICTIONS_BOUND_MODE')!==c.mode)throw registerError('UNCONFIGURED');
  const s=rstBook(c).getSheetByName(RST_TAB);
  if(!s||String(s.getSheetId())!==c.bound||s.getLastRow()<1||JSON.stringify(s.getRange(1,1,1,RST_HEADERS.length).getValues()[0])!==JSON.stringify(RST_HEADERS))throw registerError('SCHEMA');
  return s;
}
// Run manually in the EXISTING bound estimate Apps Script project.
function setupRestrictions(){
  return withRegisterLock(()=>{
    const c=rstConfig();if(!c)throw registerError('UNCONFIGURED');
    const b=rstBook(c);registerSheet(); // validates the pre-existing register, never changes it
    if(c.bound){rstRows(rstSheet(c));console.log('PASS: restriction register already ready.');return;}
    if(b.getSheetByName(RST_TAB))throw registerError('SCHEMA');
    const s=b.insertSheet(RST_TAB);
    s.getRange(1,1,1,RST_HEADERS.length).setValues([RST_HEADERS]).setFontWeight('bold').setBackground('#173c64').setFontColor('#ffffff');
    s.setFrozenRows(1);s.setColumnWidths(1,RST_HEADERS.length,165);s.hideColumns(7);
    c.p.setProperty('RESTRICTIONS_BOUND_ID',c.id);c.p.setProperty('RESTRICTIONS_BOUND_MODE',c.mode);c.p.setProperty('RESTRICTIONS_BOUND_TAB',String(s.getSheetId()));
    SpreadsheetApp.flush();console.log('PASS: '+c.mode+' restriction register ready. Existing orders unchanged.');
  });
}
function rstRows(s){
  const n=s.getLastRow()-1;if(n>RST_MAX)throw registerError('CAPACITY');
  const a=n?s.getRange(2,1,n,RST_HEADERS.length).getValues():[],latest=new Map(),nonces=new Set();
  for(const r of a){
    const [mobile,rev,action,reason,at,end,nonce]=r,prev=latest.get(mobile);
    if(typeof mobile!=='string'||!/^[6-9]\d{9}$/.test(mobile)||!Number.isSafeInteger(rev)||rev!==(prev?prev[1]+1:1)||
      !['RESTRICT','REMOVE'].includes(action)||!RST_REASONS.includes(reason)||!Number.isSafeInteger(at)||at<0||
      !Number.isSafeInteger(end)||end<0||action==='RESTRICT'&&end!==0&&(![1,7,30].includes((end-at)/86400000))||
      action==='REMOVE'&&(!prev||prev[2]!=='RESTRICT'||end!==0||reason!==prev[3])||
      typeof nonce!=='string'||!/^[a-f0-9]{32}$/.test(nonce)||nonces.has(nonce))throw registerError('SCHEMA');
    latest.set(mobile,r);nonces.add(nonce);
  }
  return {a,latest,nonces};
}
function rstStatus(r,now){return r[2]==='REMOVE'?'REMOVED':r[5]!==0&&now>=r[5]?'EXPIRED':'ACTIVE';}
function rstView(r,now){return {mobile:r[0],revision:r[1],reason:r[3],changedAt:r[4],expiresAt:r[5]||null,status:rstStatus(r,now)};}
function rstOrderCheck(mobile,now){
  // All callers already hold the register lock. Exact retries skip this check.
  let c,state;try{c=rstConfig();if(!c)return;state=rstRows(rstSheet(c));}catch{throw registerError('REGISTER_UNAVAILABLE');}
  const r=state.latest.get(mobile);
  if(r&&rstStatus(r,now)==='ACTIVE')throw registerError('ORDER_UNAVAILABLE');
}
function rstValid(p){
  return !!(rstExact(p,['action','query','status','page'])&&p.action==='list'&&typeof p.query==='string'&&/^\d{0,10}$/.test(p.query)&&['ALL','ACTIVE','EXPIRED','REMOVED'].includes(p.status)&&Number.isInteger(p.page)&&p.page>=1&&p.page<=200||
    rstExact(p,['action','mobile','reason','duration'])&&p.action==='restrict'&&typeof p.mobile==='string'&&/^[6-9]\d{9}$/.test(p.mobile)&&RST_REASONS.includes(p.reason)&&RST_DAYS.includes(p.duration)||
    rstExact(p,['action','mobile','revision'])&&p.action==='remove'&&typeof p.mobile==='string'&&/^[6-9]\d{9}$/.test(p.mobile)&&Number.isSafeInteger(p.revision)&&p.revision>=1);
}
function rstExecute(c,p,nonce,now){
  if(!rstValid(p))throw registerError('BAD_REQUEST');
  const s=rstSheet(c),state=rstRows(s),all=[...state.latest.values()];
  if(p.action==='list'){
    const matches=all.filter(r=>(p.status==='ALL'||rstStatus(r,now)===p.status)&&r[0].includes(p.query)).sort((a,b)=>(rstStatus(a,now)!=='ACTIVE')-(rstStatus(b,now)!=='ACTIVE')||b[4]-a[4]||a[0].localeCompare(b[0]));
    return {records:matches.slice((p.page-1)*25,p.page*25).map(r=>rstView(r,now)),total:matches.length,active:all.filter(r=>rstStatus(r,now)==='ACTIVE').length,expired:all.filter(r=>rstStatus(r,now)==='EXPIRED').length,removed:all.filter(r=>rstStatus(r,now)==='REMOVED').length};
  }
  if(state.nonces.has(nonce))throw registerError('REPLAY');
  const prev=state.latest.get(p.mobile),active=prev&&rstStatus(prev,now)==='ACTIVE';
  let row;
  if(p.action==='restrict'){
    if(active)throw registerError('ALREADY_RESTRICTED');
    row=[p.mobile,(prev?prev[1]:0)+1,'RESTRICT',p.reason,now,p.duration==='permanent'?0:now+Number(p.duration)*86400000,nonce];
  }else{
    if(!prev||!active||prev[1]!==p.revision)throw registerError('STALE');
    row=[p.mobile,prev[1]+1,'REMOVE',prev[3],now,0,nonce];
  }
  // Reserve one event per active restriction so a lift is always possible.
  if(state.a.length>=RST_MAX||p.action==='restrict'&&state.a.length+all.filter(r=>rstStatus(r,now)==='ACTIVE').length+2>RST_MAX)throw registerError('CAPACITY');
  const next=s.getLastRow()+1;if(next>s.getMaxRows())s.insertRowsAfter(s.getMaxRows(),100);
  s.getRange(next,1).setNumberFormat('@');s.getRange(next,7).setNumberFormat('@');
  s.getRange(next,1,1,RST_HEADERS.length).setValues([row]);SpreadsheetApp.flush();
  return {record:rstView(row,now)};
}
function rstHex(bytes){return bytes.map(b=>((b+256)%256).toString(16).padStart(2,'0')).join('');}
function rstEqual(a,b){if(typeof a!=='string'||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0;}
function rstBridge(e){
  let c;try{
    c=rstConfig();if(!c||!rstExact(e,['bridge','mode','issuedAt','nonce','payload','signature'])||e.bridge!=='restrictions'||e.mode!==c.mode||
      !Number.isSafeInteger(e.issuedAt)||Math.abs(Date.now()-e.issuedAt)>120000||typeof e.nonce!=='string'||!/^[a-f0-9]{32}$/.test(e.nonce)||typeof e.payload!=='string'||e.payload.length>4000)throw Error();
    const sign=rstHex(Utilities.computeHmacSha256Signature('RESTRICTIONS\n'+c.mode+'\n'+e.issuedAt+'\n'+e.nonce+'\n'+e.payload,c.key));
    if(!rstEqual(e.signature,sign))throw Error();
  }catch{return result({ok:false,code:'DENIED'});}
  const base={mode:c.mode,nonce:e.nonce};try{return withRegisterLock(()=>{
    if(Math.abs(Date.now()-e.issuedAt)>120000)throw registerError('DENIED');
    let p;try{p=JSON.parse(e.payload)}catch{throw registerError('BAD_REQUEST');}
    return result({ok:true,...base,...rstExecute(c,p,e.nonce,Date.now())});
  });}catch(err){const allowed=['BAD_REQUEST','UNCONFIGURED','SCHEMA','CAPACITY','ALREADY_RESTRICTED','STALE','REPLAY','RETRY','DENIED'];return result({ok:false,...base,code:allowed.includes(err?.code)?err.code:'UNAVAILABLE'});}
}
