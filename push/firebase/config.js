/* Public Firebase configuration for the dedicated customer web app. Both activation gates deliberately remain false. Never put secrets here. */
globalThis.VE_CUSTOMER_FCM={
  "enabled": false,
  "releaseApproved": false,
  "ownerAcceptance": true,
  "firebase": {
    "apiKey": "AIzaSyCYriYoPu546DUCL5CksE_n_BpeDnCuOaQ",
    "projectId": "ve-push-pilot-2152",
    "messagingSenderId": "91701592045",
    "appId": "1:91701592045:web:32fb6ebc574a5253b6b1e4"
  },
  "excludedAppIds": [
    "1:91701592045:web:5ada7a82a45c5cbbb6b1e4",
    "1:91701592045:web:5a1b745bf583b55ab6b1e4",
    "1:91701592045:web:b18ad31327c9930bb6b1e4"
  ],
  "vapidKey": "BBM_50HsQk2KDt8CTML3eaH473UhrS0s54F7A7HdpjJOibX_QF78HYNGdJyXQy-Jfe9IC_GZWjzGHHZC8f9_RpA",
  "turnstileSiteKey": "0x4AAAAAAHJXu20hZO7BRRT8"
};
globalThis.veCustomerFcmConfig=function(origin,path){
 const c=globalThis.VE_CUSTOMER_FCM;
 if(origin!=='https://vishwakarma-enterprises.navodaya2152.workers.dev'||!(['/firebase-notifications.html','/push/firebase/firebase-messaging-sw.js'].includes(path)||c?.ownerAcceptance===false&&['/','/index.html'].includes(path))||!c||c.enabled!==true||c.releaseApproved!==true)return null;
 const f=c.firebase,excluded=c.excludedAppIds;
 if(!f||typeof f.projectId!=='string'||!/^[a-z][a-z0-9-]{4,29}$/.test(f.projectId)||typeof f.messagingSenderId!=='string'||!/^\d{5,20}$/.test(f.messagingSenderId)||typeof f.appId!=='string'||!f.appId.startsWith('1:'+f.messagingSenderId+':web:')||!/^[a-f0-9]+$/.test(f.appId.split(':').at(-1))||typeof f.apiKey!=='string'||!/^AIza[\w-]{30,50}$/.test(f.apiKey)||!Array.isArray(excluded)||excluded.length<3||excluded.some(x=>typeof x!=='string')||excluded.includes(f.appId)||typeof c.vapidKey!=='string'||!/^B[A-Za-z0-9_-]{86}$/.test(c.vapidKey)||typeof c.turnstileSiteKey!=='string'||!/^[A-Za-z0-9_-]{10,100}$/.test(c.turnstileSiteKey))return null;
 return {firebase:{apiKey:f.apiKey,projectId:f.projectId,messagingSenderId:f.messagingSenderId,appId:f.appId},vapidKey:c.vapidKey,turnstileSiteKey:c.turnstileSiteKey,ownerAcceptance:c.ownerAcceptance===true};
};
