// A local shopping-list reference. The date uses IST and the random suffix
// uses 50 bits of entropy. No customer information enters the identifier.
export const referenceKey = 've-estimate-reference-v1';
const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone:'Asia/Kolkata', year:'2-digit', month:'2-digit', day:'2-digit'
});
function dateCode(date) {
  const p = Object.fromEntries(dateFormat.formatToParts(date).map(x=>[x.type,x.value]));
  return p.year+p.month+p.day;
}
export function createReference(now = new Date(), random = crypto) {
  const bytes = random.getRandomValues(new Uint8Array(10));
  return {
    number:'VE-'+dateCode(now)+'-'+Array.from(bytes,b=>alphabet[b&31]).join(''),
    createdAt:now.toISOString()
  };
}
export function readReference(storage) {
  try {
    const record=JSON.parse(storage.getItem(referenceKey));
    if(!record || typeof record.number!=='string' || typeof record.createdAt!=='string') return null;
    const date=new Date(record.createdAt);
    if(!Number.isFinite(date.getTime())) return null;
    if(!/^VE-\d{6}-[0-9A-HJKMNP-TV-Z]{10}$/.test(record.number) ||
        record.number.slice(3,9)!==dateCode(date)) return null;
    return {number:record.number,createdAt:date.toISOString()};
  } catch { return null; }
}
export function ensureReference(storage, now = new Date(), random = crypto) {
  const existing=readReference(storage);
  if(existing) return existing;
  const record=createReference(now,random);
  storage.setItem(referenceKey,JSON.stringify(record));
  return readReference(storage) || record;
}
