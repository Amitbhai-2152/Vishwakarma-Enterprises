/* Deliberately unconfigured. Production release requires a separately reviewed config and build. */
globalThis.VE_CUSTOMER_FCM=null;
globalThis.veCustomerFcmConfig=function(origin,path){
 const c=globalThis.VE_CUSTOMER_FCM;
 if(origin!=='https://vishwakarma-enterprises.navodaya2152.workers.dev'||!['/firebase-notifications.html','/push/firebase/firebase-messaging-sw.js'].includes(path)||!c||c.enabled!==true||c.releaseApproved!==true)return null;
 const f=c.firebase,excluded=c.excludedAppIds;
 if(!f||typeof f.projectId!=='string'||!/^[a-z][a-z0-9-]{4,29}$/.test(f.projectId)||typeof f.messagingSenderId!=='string'||!/^\d{5,20}$/.test(f.messagingSenderId)||typeof f.appId!=='string'||!f.appId.startsWith('1:'+f.messagingSenderId+':web:')||!/^[a-f0-9]+$/.test(f.appId.split(':').at(-1))||typeof f.apiKey!=='string'||!/^AIza[\w-]{30,50}$/.test(f.apiKey)||!Array.isArray(excluded)||excluded.length<3||excluded.some(x=>typeof x!=='string')||excluded.includes(f.appId)||typeof c.vapidKey!=='string'||!/^B[A-Za-z0-9_-]{86}$/.test(c.vapidKey)||typeof c.turnstileSiteKey!=='string'||!/^[A-Za-z0-9_-]{10,100}$/.test(c.turnstileSiteKey))return null;
 return {firebase:{apiKey:f.apiKey,projectId:f.projectId,messagingSenderId:f.messagingSenderId,appId:f.appId},vapidKey:c.vapidKey,turnstileSiteKey:c.turnstileSiteKey};
};
