import {TEST_TRACKING,testPage} from './test-environment.js';
export const TRACKING_ENDPOINT=TEST_TRACKING;
export const TRACKING_MODE='TEST';
export const validTrackingEndpoint=value=>value===TEST_TRACKING;
// Legacy client function name; the implementation authorizes only the TEST customer origin.
export const productionPage=(page,kind)=>testPage(page,kind);
export const trackingEnabled=(page=globalThis.location,kind,endpoint=TRACKING_ENDPOINT)=>testPage(page,kind)&&validTrackingEndpoint(endpoint);
