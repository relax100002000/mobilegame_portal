/* Mobile Game Portal 的 service worker：網路優先，離線時用上次看過的檔案。
 * 入口頁安裝時就存好，各遊戲開過一次後才會存；遊戲資料由各頁自己快取。持有紀錄在 localStorage，這裡不碰。 */
const CACHE = 'mobilegame-shell-v1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('mobilegame-shell-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = e.request.url.split(/[?#]/)[0];
  if (e.request.method !== 'GET' || !url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(url, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url, copy)).catch(() => {})); }
    return r;
  }).catch(() => caches.match(url).then(r => r || Response.error())));
});
