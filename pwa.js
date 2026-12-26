'use strict';
const offlineNotice = document.getElementById('offline-notice');
function updateConnection() { offlineNotice.hidden = navigator.onLine; }
window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);
updateConnection();
if ('serviceWorker' in navigator) {
 navigator.serviceWorker.register('./sw.js').then(registration => {
  const notice = document.getElementById('update-notice');
  const showUpdate = () => { if (registration.waiting && navigator.serviceWorker.controller) notice.hidden = false; };
  showUpdate();
  registration.addEventListener('updatefound', () => {
   const worker = registration.installing;
   if (worker) worker.addEventListener('statechange', () => { if (worker.state === 'installed') showUpdate(); });
  });
  let requestedUpdate = false, hadController = !!navigator.serviceWorker.controller;
  document.getElementById('update-app').addEventListener('click', () => {
   if (registration.waiting) { requestedUpdate = true; registration.waiting.postMessage('SKIP_WAITING'); }
   else window.location.reload();
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
   if (requestedUpdate) window.location.reload();
   else if (hadController) notice.hidden = false;
   hadController = true;
  });
 }).catch(() => { /* App remains usable online without offline support. */ });
}
