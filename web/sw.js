// Le jeu fonctionne hors ligne et se met à jour seul. FILES est rempli par build.mjs : chemin → empreinte.
const VERSION = '__VERSION__', FILES = __FILES__, STORE = 'premiers-feux', FONTS = 'premiers-feux-polices';
const key = p => new URL(`${p}?h=${FILES[p].slice(0, 16)}`, self.registration.scope).href;
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
async function bring(c, p) { // seuls les fichiers qui ont changé sont téléchargés, et vérifiés
  if (await c.match(key(p))) return; const r = await fetch(key(p), { cache: 'no-cache' }); if (!r.ok) throw new Error(`${p} : ${r.status}`); const b = await r.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', b)) !== FILES[p]) throw new Error(`${p} : version différente`);
  await c.put(key(p), new Response(b, { headers: { 'content-type': r.headers.get('content-type') || '' } }));
}
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(STORE), L = Object.keys(FILES); for (let i = 0; i < L.length; i += 6) await Promise.all(L.slice(i, i + 6).map(p => bring(c, p))); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { const c = await caches.open(STORE), ok = new Set(Object.keys(FILES).map(key)); for (const r of await c.keys()) if (!ok.has(r.url)) await c.delete(r); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'maintenant') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith((async () => { const c = await caches.open(FONTS), hit = await c.match(r); if (hit) return hit; const n = await fetch(r); if (n.ok) c.put(r, n.clone()); return n; })());
  if (!u.href.startsWith(self.registration.scope)) return; const p = u.href.slice(self.registration.scope.length).split(/[?#]/)[0] || 'index.html'; if (FILES[p]) e.respondWith((async () => (await (await caches.open(STORE)).match(key(p))) || fetch(r))());
});
