import {testPage,TEST_REGISTER_ENDPOINT} from './tracking-client.js';
export const REGISTER_TEST=testPage(location,'cart');
export const REGISTER_ENDPOINT=REGISTER_TEST?TEST_REGISTER_ENDPOINT:'';
export function isProductionRegisterPage(){return false;}
