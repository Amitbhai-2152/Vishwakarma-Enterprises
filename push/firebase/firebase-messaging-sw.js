/* Separate dedicated FCM scope only. Never import, replace or unregister the PWA/OneSignal worker. */
importScripts('config.js');
const c=self.veCustomerFcmConfig(self.location.origin,self.location.pathname);
if(c&&self.registration.scope==='https://vishwakarma-enterprises.navodaya2152.workers.dev/push/firebase/'){
 importScripts('https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js');
 importScripts('https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js');
 firebase.initializeApp(c.firebase);
 firebase.messaging();
}
