// Public, anonymous submission URL, not a secret or a read-access credential.
// Only the canonical customer checkout may use the production register.
// This is an accidental-preview safeguard, not a server authentication check.
export const REGISTER_ENDPOINT='https://script.google.com/macros/s/AKfycbyS_TyC3UeD6q8qKuU-cPwBNnjFibHpZRyaj1Utz2b3l4hKbcHF-J6oP6rrzLoId9c/exec';
export function isProductionRegisterPage(page){
  return page?.origin==='https://amitbhai-2152.github.io'&&
    /^\/Vishwakarma-Enterprises\/(?:cart\.html)?$/i.test(page.pathname);
}
