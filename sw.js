// Guarda só a "casca" do app (telas e desenhos), nunca os dados. Sempre tenta a versão nova primeiro.
const NOME = 'juntin-13';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== NOME).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.php')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(NOME).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
// Avisos: mostra a notificação e, no toque, abre o lugar certo do app
self.addEventListener('push', e => {
  let a = {}; try { a = e.data.json(); } catch { /* aviso sem texto */ }
  e.waitUntil(Promise.all([
    self.registration.showNotification(a.t || 'Juntin', { body: a.b || 'Abra para ver.', tag: a.tag || 'finly', renotify: true, icon: 'img/icone-192.png', badge: 'img/aviso.png', lang: 'pt-BR', data: { ir: a.ir || 'inicio' } }),
    clients.matchAll({ type: 'window' }).then(l => l.forEach(c => c.postMessage({ chegou: a.tag }))),
  ]));
});
self.addEventListener('notificationclick', e => {
  const ir = e.notification.data?.ir || 'inicio'; e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l[0]; if (!c) return clients.openWindow('./#' + ir); c.postMessage({ ir }); return c.focus(); }));
});
