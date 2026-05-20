const CACHE_NAME = 'girlfriend-app-v25';
const FILES_TO_CACHE = [
    '/',
    '/css/style.css',
    '/js/app.js',
    '/js/api.js',
    '/js/push.js',
    '/manifest.json',
    '/icons/kuromi.png',
    '/icons/kuromi_stamp.png',
    '/icons/kuromi_stamp_small.png',
    '/icons/kuromi_portrait.png',
    '/icons/kuromi_full.png',
    '/icons/mymelody.png',
    '/icons/mymelody_1.png',
    '/icons/mymelody_2.png',
    '/icons/mymelody_3.png',
    '/icons/mymelody_4.png',
    '/icons/0054ea5482eb5d9dd40b5ed47ad347f7.png',
    '/icons/921ec999bdec7e96da7b09e4368d7ac5.png',
    '/icons/b31d00f7341567a4c0677a7fd887c893.png',
    '/icons/2f03fb3c8a0c80e10f7e9b2eb34874b5.png',
    '/icons/d588dd7fc69c12febaefa8d1b219ecd4.png',
    '/icons/kuromi_bg_1.jpg',
    '/icons/kuromi_bg_2.png',
    '/icons/kuromi_bg_3.png',
    '/icons/kuromi_bg_4.jpg',
    '/icons/mymelody_bg_1.jpg',
    '/icons/mymelody_bg_2.jpg',
    '/icons/mymelody_bg_3.jpg',
    '/icons/mymelody_bg_4.jpg',
    '/icons/mymelody_bg_5.jpg',
    '/icons/cinnamoroll_bg_1.jpg',
    '/icons/cinnamoroll_bg_2.png',
    '/icons/cinnamoroll_bg_3.jpg',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES_TO_CACHE))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)));
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    if (event.request.url.includes('/api/')) return;
    event.respondWith(
        caches.match(event.request).then((cached) => {
            return cached || fetch(event.request).then((response) => {
                if (response.ok) {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                }
                return response;
            });
        })
    );
});

self.addEventListener('push', (event) => {
    let data = { title: '小易日常', body: '有新的消息' };
    if (event.data) {
        try { data = event.data.json(); } catch (e) {}
    }
    const options = {
        body: data.body,
        icon: '/icons/kuromi_stamp.png',
        badge: '/icons/kuromi_stamp.png',
        vibrate: [200, 100, 200],
    };
    event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        clients.matchAll({ type: 'window' }).then((clientList) => {
            for (const client of clientList) {
                if (client.url.includes(self.location.origin) && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) return clients.openWindow('/');
        })
    );
});
