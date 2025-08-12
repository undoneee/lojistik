// PWA Registration and Cache Management - DISABLED FOR FRESH LOADING
console.log('📱 PWA yükleniyor... (Service Worker DISABLED)');

// Service Worker Registration - DISABLED
// if ('serviceWorker' in navigator) {
//     window.addEventListener('load', function() {
//         navigator.serviceWorker.register('./sw.js?v=1.0.1')
//             .then(function(registration) {
//                 console.log('✅ Service Worker başarıyla kaydedildi:', registration.scope);
//                 
//                 // Check for updates
//                 registration.addEventListener('updatefound', function() {
//                     console.log('🔄 Service Worker güncelleme bulundu');
//                     const newWorker = registration.installing;
//                     
//                     newWorker.addEventListener('statechange', function() {
//                         if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
//                             console.log('🆕 Yeni Service Worker yüklendi - sayfa yenileniyor');
//                             showUpdatePrompt();
//                         }
//                     });
//                 });
//                 
//                 // Handle controller change
//                 navigator.serviceWorker.addEventListener('controllerchange', function() {
//                     console.log('🔄 Service Worker controller değişti');
//                     location.reload();
//                 });
//             })
//             .catch(function(error) {
//                 console.error('❌ Service Worker kayıt hatası:', error);
//             });
//     });
// }

// Unregister any existing service workers
// Do not unregister service workers during OAuth; leave as is.

// Cache Management - DISABLED
function clearAllCaches() { /* disabled to keep auth flow stable */ }

// Force reload function
function forceReload() {
    console.log('🔄 Sayfa zorla yenileniyor...');
    clearAllCaches();
    location.reload(true);
}

// Update prompt - DISABLED
function showUpdatePrompt() {
    // Disabled - no service worker updates
    console.log('🔄 Update prompt disabled');
}

// Reload app function
function reloadApp() {
    clearAllCaches();
    location.reload(true);
}

// Install prompt - DISABLED
function showInstallPrompt() {
    // Disabled - no install prompts
    console.log('📱 Install prompt disabled');
}

// Install app function - DISABLED
function installApp() {
    // Disabled - no install functionality
    console.log('📱 Install app disabled');
}

// Close install prompt - DISABLED
function closeInstallPrompt() {
    // Disabled - no install prompts
    console.log('📱 Close install prompt disabled');
}

// Before install prompt - DISABLED
// window.addEventListener('beforeinstallprompt', function(e) {
//     e.preventDefault();
//     window.deferredPrompt = e;
//     showInstallPrompt();
// });

// App installed - DISABLED
// window.addEventListener('appinstalled', function() {
//     console.log('✅ PWA başarıyla yüklendi');
//     window.deferredPrompt = null;
// });

// Online/Offline handling
window.addEventListener('online', function() {
    console.log('🌐 Çevrimiçi');
    showToast('🌐 İnternet bağlantısı geri geldi');
});

window.addEventListener('offline', function() {
    console.log('📴 Çevrimdışı');
    showToast('📴 İnternet bağlantısı kesildi - Çevrimdışı mod');
});

// Force reload on F5 or Ctrl+R - ENHANCED
// Do not clear caches on unload; can break OAuth

// Check for updates on page load - ENHANCED
window.addEventListener('load', function() {
    console.log('📱 PWA yüklendi - v1.0.1 (Service Worker DISABLED)');
});

console.log('📱 PWA script yüklendi - v1.0.1 (Service Worker DISABLED)');