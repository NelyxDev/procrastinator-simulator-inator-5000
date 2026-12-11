// Procrastination Engine service worker. Bump VERSION on every release.
const VERSION = 'pe-v1.1.0';
const CORE = ['./', 'index.html', 'style.css', 'app.js', 'messages.js', 'messages-more.js', 'manifest.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'sounds/notify.wav', 'sounds/click.wav', 'sounds/dismiss.wav'];
const OPTIONAL = ['fonts/COMIC.TTF'].concat(['android-notification-loud.mp3', 'baka-cirno.mp3', 'dio-timemovesagain.mp3', 'dio-wryyyyyy.mp3', 'discord-notification.mp3', 'fears-to-fathom-notification-sound.mp3', 'formula-1-radio-notification.mp3', 'luigi-scream.mp3', 'magic-mirror-terraria.mp3', 'messenger-notification-android-iphone.mp3', 'notification_o14egLP.mp3', 'samsung-spaceline-notification.mp3', 'snapchat-message.mp3', 'steam_notification.mp3', 'twitter-sound.mp3', 'whatsapp-notification-sound-meme.mp3', 'when-someone-is-suspicious.mp3'].map((f) => 'sounds/mp3/' + f)); // may be missing; must not break install
importScripts('messages.js', 'messages-more.js');

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(CORE);
    await Promise.all(OPTIONAL.map((u) => c.add(u).catch(() => {})));
  })());
});
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  if (d.type === 'SETTINGS') e.waitUntil(saveSettings(d.settings));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('pe-v') && k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); }
    catch (err) { if (req.mode === 'navigate') return caches.match('index.html'); throw err; }
  })());
});

// Settings mirror for background use (Cache API, no extra deps)
const SKEY = 'pe-settings.json';
async function saveSettings(s) { await (await caches.open('pe-settings')).put(SKEY, new Response(JSON.stringify(s))); }
async function loadSettings() {
  const r = await (await caches.open('pe-settings')).match(SKEY);
  return r ? r.json() : null;
}
function pick(s) {
  const lang = s.lang === 'en' ? 'en' : 'pt';
  const cats = Object.keys(PE_MESSAGES[lang]);
  const cat = s.personality === 'random' ? cats[Math.floor(Math.random() * cats.length)] : s.personality;
  const list = PE_MESSAGES[lang][cat] || PE_MESSAGES[lang].baka;
  return list[Math.floor(Math.random() * list.length)];
}
// Best effort only: Chromium installed PWAs, browser decides how often (often ~12h+).
self.addEventListener('periodicsync', (e) => {
  if (e.tag !== 'pe-nag') return;
  e.waitUntil((async () => {
    const s = await loadSettings();
    if (!s || !s.running || Notification.permission !== 'granted') return;
    if (Date.now() - (s.lastFired || 0) < (s.intervalSec || 900) * 1000) return;
    await self.registration.showNotification('Procrastination Engine', {
      body: pick(s), tag: 'pe-nag', renotify: true,
      icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: './index.html' }
    });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (all.length) return all[0].focus();
    return clients.openWindow('./index.html');
  })());
});
self.addEventListener('notificationclose', (e) => {
  e.waitUntil((async () => {
    for (const c of await clients.matchAll({ type: 'window' })) c.postMessage({ type: 'NOTIF_DISMISSED' });
  })());
});
