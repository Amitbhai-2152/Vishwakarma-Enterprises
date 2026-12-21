// Dedicated TEST-only deployment. This branch must never be merged into production.
export const TEST_ORIGIN='https://vishwakarma-enterprises-test.netlify.app';
export const TEST_ADMIN='https://ve-test-workspace--leafy-panda-558fad.netlify.app';
export const TEST_REGISTER='https://script.google.com/macros/s/AKfycbyeSR0naFflDahxOgoua1HZFDUiw-Hbg7z4KTfaVnx8-8hh4fqcqvdTASi0L4SdiZ_jRQ/exec';
export const TEST_TRACKING='https://script.google.com/macros/s/AKfycbwgEaTa6nFcDPZeGTFrjcDvcysjw_TzGc5W7DXWYg-LvpvInF-0QUqbCMTu-nfn_dI4sQ/exec';
export const TEST_CONTROLS='https://raw.githubusercontent.com/Amitbhai-2152/Vishwakarma-Enterprises/phase11a2-catalogue-controls/data/catalogue-controls.json';
export const LIVE_OFFERS_READONLY='https://raw.githubusercontent.com/Amitbhai-2152/Vishwakarma-Enterprises/main/data/offers.json';
export function testPage(page,kind){
 if(page?.origin!==TEST_ORIGIN)return false;
 const path=page.pathname;
 const groups={cart:['/cart','/cart.html'],track:['/track','/track.html'],complaint:['/complaint','/complaint.html'],site:['/','/index.html','/products','/products.html','/product','/product.html']};
 return kind?Object.hasOwn(groups,kind)&&groups[kind].includes(path):[...groups.cart,...groups.track].includes(path);
}
