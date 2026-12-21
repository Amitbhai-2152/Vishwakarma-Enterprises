import {TEST_REGISTER,testPage} from './test-environment.js';
export const REGISTER_ENDPOINT=TEST_REGISTER;
export function isTestRegisterPage(page){return testPage(page,'cart');}
// Compatibility export for the existing cart and tests. Production is impossible on this branch.
export function isProductionRegisterPage(){return false;}
