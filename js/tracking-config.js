// Production-only feature flag: owner supplies the NEW production tracking /exec
// URL after separate read-only setup verification. Empty means no tracking traffic.
export const TRACKING_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwcmA1aQVSjSCPoN_2XqneYub_MQTVUD7Qb6SdjRVnd7GP-QgQh6bzffd7yAvQ8HrVl/exec';
export const TRACKING_MODE = 'PRODUCTION';
const root='/Vishwakarma-Enterprises/';
const host='https://amitbhai-2152.github.io';
const excluded=new Set([
  'https://script.google.com/macros/s/AKfycbw7XSxEnLwgd8_GqG0zqnQjQmsm40t9MNJ74MGN9rdZZz6-29VCQ-pd0J7wS2GpL1mS/exec',
  'https://script.google.com/macros/s/AKfycbwgEaTa6nFcDPZeGTFrjcDvcysjw_TzGc5W7DXWYg-LvpvInF-0QUqbCMTu-nfn_dI4sQ/exec',
  'https://script.google.com/macros/s/AKfycbyeSR0naFflDahxOgoua1HZFDUiw-Hbg7z4KTfaVnx8-8hh4fqcqvdTASi0L4SdiZ_jRQ/exec',
  'https://script.google.com/macros/s/AKfycbyS_TyC3UeD6q8qKuU-cPwBNnjFibHpZRyaj1Utz2b3l4hKbcHF-J6oP6rrzLoId9c/exec',
  'https://script.google.com/macros/s/AKfycbzPoQSJDzkrcrDnpO90JtMvnkXqSm_SfaiSk7nYtqlt2HYllYfF1L2kxe-PutTGfz5xxg/exec'
]);
export const validTrackingEndpoint=v=>typeof v==='string'&&/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{30,200}\/exec$/.test(v)&&!excluded.has(v);
export function productionPage(page=location,kind){
  if(kind==='tap')return host==='https://vishwakarma-enterprises.navodaya2152.workers.dev'&&page?.origin===host&&page.pathname==='/order-notification-verify.html'&&page.search==='';
  if(page?.origin!==host)return false;
  if(kind==='site')return [root,root+'index.html',root+'products.html',root+'product.html'].includes(page.pathname);
  if(page.search!=='')return false;
  return kind==='cart'?page.pathname===root+'cart.html':kind==='track'?page.pathname===root+'track.html':[root+'cart.html',root+'track.html'].includes(page.pathname);
}
export const trackingEnabled=(page=location,kind,endpoint=TRACKING_ENDPOINT)=>productionPage(page,kind)&&validTrackingEndpoint(endpoint);
