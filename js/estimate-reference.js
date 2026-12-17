// Opaque public estimate references contain no customer or shop-volume data.
// A future private register will verify uniqueness globally. Until then the
// 40-bit random reference is browser-local and is NOT a tax invoice number.
export const referenceKey = 've-estimate-reference-v3';
const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const numberPattern = /^VE-[0-9A-HJKMNP-TV-Z]{8}$/;

export function readReference(storage) {
  try {
    const record=JSON.parse(storage.getItem(referenceKey));
    if (typeof record?.number!=='string' || !numberPattern.test(record.number) ||
        typeof record.createdAt!=='string') return null;
    const date=new Date(record.createdAt);
    if (!Number.isFinite(date.getTime())) return null;
    return {number:record.number,createdAt:date.toISOString()};
  } catch { return null; }
}

// Preserve the same reference/date for the active list across refreshes.
// Older preview versions use different keys and cannot replace this value.
export function allocateReference(storage, now = new Date(), random = crypto) {
  const existing=readReference(storage);
  if(existing) return existing;
  const bytes=random.getRandomValues(new Uint8Array(5));
  let bits=0, value=0, code='';
  for(const byte of bytes){
    value=(value<<8)|byte;bits+=8;
    while(bits>=5){bits-=5;code+=alphabet[(value>>>bits)&31];}
  }
  const record={number:'VE-'+code,createdAt:now.toISOString()};
  storage.setItem(referenceKey,JSON.stringify(record));
  return record;
}

// Older browsers may lack Web Locks. An IndexedDB read-write transaction
// can serialize the same synchronous localStorage allocation across tabs.
function indexedLock(task) {
  return new Promise((resolve,reject)=>{
    if (!globalThis.indexedDB) {reject(new Error('Estimate storage unavailable'));return;}
    const request=indexedDB.open('ve-estimate-lock-v4',1);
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
    return navigator.locks.request('ve-estimate-reference-lock-v4',allocate);
  return indexedLock(allocate);
}
