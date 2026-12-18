// Phase 6 TEST checkout: exact hosted preview + explicit opt-in only.
export const REGISTER_TEST=location.origin==='https://raw.githack.com'&&/^\/Amitbhai-2152\/Vishwakarma-Enterprises\/[a-f0-9]{40}\/cart\.html$/i.test(location.pathname)&&new URLSearchParams(location.search).get('register-test')==='1';
const PRODUCTION='https://script.google.com/macros/s/AKfycbyS_TyC3UeD6q8qKuU-cPwBNnjFibHpZRyaj1Utz2b3l4hKbcHF-J6oP6rrzLoId9c/exec';
const TEST='https://script.google.com/macros/s/AKfycbyeSR0naFflDahxOgoua1HZFDUiw-Hbg7z4KTfaVnx8-8hh4fqcqvdTASi0L4SdiZ_jRQ/exec';
export const REGISTER_ENDPOINT=REGISTER_TEST?TEST:PRODUCTION;
export function isProductionRegisterPage(page){
  return page?.origin==='https://amitbhai-2152.github.io'&&
    /^\/Vishwakarma-Enterprises\/(?:cart\.html)?$/i.test(page.pathname);
}
