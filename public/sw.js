// Keeps a full copy of the game on the phone.
// Online: checks for newer game files each time it opens. Offline: uses the saved copy.
const CACHE = 'gull-trip-1';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/main.js', 'js/cities/index.js', 'js/cities/brighton.js', 'js/cities/brighton-pier.js', 'js/cities/brighton-house.js', 'js/cities/brighton-dyke.js', 'js/cities/brighton-missions.js',
  ...['mesher', 'world', 'physics', 'loot', 'gull', 'people', 'effects', 'audio', 'missions', 'rides', 'screams', 'sea', 'town', 'downs', 'survival', 'gang', 'night'].map(n => `js/engine/${n}.js`),
  'vendor/three.module.min.js', 'vendor/three.core.min.js', 'vendor/rapier.mjs', 'fonts/title.woff2', 'fonts/text.woff2', 'fonts/bold.woff2', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.searchParams.has('signin') || u.pathname.startsWith('/cdn-cgi/')) return; // straight to the network, so a sign-in page in front of the game can show
  const saved = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
  const fetchNew = () => fetch(e.request).then(async r => { if (r.ok && r.type === 'basic' && !r.redirected) { const c = await caches.open(CACHE); await c.put(e.request, r.clone()); } return r; });
  if (/\/(vendor|fonts|icons)\//.test(u.pathname)) { e.respondWith(saved().then(r => r || fetchNew())); return; } // big files that never change
  e.respondWith(new Promise(done => {
    let over = false; const give = r => { if (!over && r) { over = true; done(r); } };
    const t = setTimeout(() => saved().then(give), 2500); // weak signal: do not wait for ever
    fetchNew().then(r => { clearTimeout(t); if (r.ok) give(r); else saved().then(s => give(s || r)); }).catch(() => { clearTimeout(t); saved().then(r => give(r || Response.error())); });
  }));
});
