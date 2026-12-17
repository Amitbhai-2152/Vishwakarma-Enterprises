// Each browser keeps a random 30-bit series code and a persistent counter.
// The issue date is stored separately and displayed in Asia/Kolkata.
// These are estimate references, not a shop-wide tax-invoice sequence.
// Use a new key for the short-reference format so older cached preview tabs
// cannot repeatedly replace a reference they do not recognize.
export const referenceKey = 've-estimate-reference-v2';
export const seriesKey = 've-estimate-series-v3';
const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const codePattern = /^[0-9A-HJKMNP-TV-Z]{6}$/;
const numberPattern = /^VE-([0-9A-HJKMNP-TV-Z]{6})-(\d{3,9})$/;
const MAX = 999999999;

export function readReference(storage) {
  try {
    const record=JSON.parse(storage.getItem(referenceKey));
    const match=typeof record?.number==='string' && numberPattern.exec(record.number);
    if (!match || Number(match[2])<1 || typeof record.createdAt!=='string') return null;
    const date=new Date(record.createdAt);
    if (!Number.isFinite(date.getTime())) return null;
    return {number:record.number,createdAt:date.toISOString()};
  } catch { return null; }
}

function readSeries(storage) {
  try {
    const state=JSON.parse(storage.getItem(seriesKey));
    if (state && typeof state.code==='string' && codePattern.test(state.code) && Number.isSafeInteger(state.last) &&
        state.last>=0 && state.last<MAX) return state;
  } catch {}
  return null;
}

function createSeries(random) {
  const bytes=random.getRandomValues(new Uint8Array(6));
  return {code:Array.from(bytes,b=>alphabet[b&31]).join(''),last:0};
}

// Called under an exclusive browser-origin lock. Write the counter before
// the reference; interrupted allocations may skip a number but never reuse it.
export function allocateReference(storage, now = new Date(), random = crypto) {
  const existing=readReference(storage);
  if(existing) return existing;
  const state=readSeries(storage) || createSeries(random);
  state.last+=1;
  const record={
    number:'VE-'+state.code+'-'+String(state.last).padStart(3,'0'),
    createdAt:now.toISOString()
  };
  storage.setItem(seriesKey,JSON.stringify(state));
  storage.setItem(referenceKey,JSON.stringify(record));
  return record;
}

// Older browsers may lack Web Locks. An IndexedDB read-write transaction
// can serialize the same synchronous localStorage allocation across tabs.
function indexedLock(task) {
  return new Promise((resolve,reject)=>{
    if (!globalThis.indexedDB) {reject(new Error('Estimate storage unavailable'));return;}
    const request=indexedDB.open('ve-estimate-lock-v3',1);
    let finished=false;
    const fail=error=>{if(!finished){finished=true;clearTimeout(timer);reject(error);}};
    const timer=setTimeout(()=>fail(new Error('Estimate storage timed out')),5000);
    request.onupgradeneeded=()=>request.result.createObjectStore('mutex');
    request.onerror=()=>fail(request.error);
    request.onblocked=()=>fail(new Error('Estimate storage blocked'));
    request.onsuccess=()=>{
      const db=request.result;
      if(finished){db.close();return;}
      const tx=db.transaction('mutex','readwrite');
      const gate=tx.objectStore('mutex').get('allocate');
      let result,error;
      gate.onsuccess=()=>{
        if(finished){tx.abort();return;}
        try {result=task();} catch(e){error=e;tx.abort();}
      };
      tx.oncomplete=()=>{db.close();if(!finished){finished=true;clearTimeout(timer);resolve(result);}};
      tx.onabort=tx.onerror=()=>{db.close();fail(error||tx.error||new Error('Estimate allocation failed'));};
    };
  });
}

export async function ensureReference(storage) {
  const existing=readReference(storage);
  if(existing) return existing;
  const allocate=()=>allocateReference(storage);
  if(globalThis.navigator?.locks?.request)
    return navigator.locks.request('ve-estimate-sequence-v3',allocate);
  return indexedLock(allocate);
}
