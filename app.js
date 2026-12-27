// Version installable : bouton d'installation, mises à jour. Le jeu lui-même n'en dépend pas.
const $ = id => document.getElementById(id), ready = () => document.body.classList.contains('pret'), seated = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone, KEY = 'premiers-feux-install';
let offer = null, asked = false; const ios = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function band(text, action, go, quit) { // bandeau en haut de l'écran
  $('bandeau')?.remove(); const d = document.createElement('div'), t = document.createElement('span'), x = document.createElement('button'); d.id = 'bandeau'; d.setAttribute('role', 'status'); const i = new Image(40, 40); i.src = 'icone-192.png'; i.alt = ''; t.textContent = text; d.append(i, t); if (action) { const b = document.createElement('button'); b.className = 'oui'; b.textContent = action; b.onclick = go; d.append(b); } x.className = 'non'; x.textContent = '×'; x.setAttribute('aria-label', 'Plus tard'); x.onclick = () => { d.remove(); quit?.(); }; d.append(x); document.body.append(d);
}
const when = f => { if (ready()) return f(); const o = new MutationObserver(() => { if (ready()) { o.disconnect(); setTimeout(f, 2500); } }); o.observe(document.body, { attributes: true, attributeFilter: ['class'] }); };
const install = async () => { if (!offer) return; const o = offer; offer = null; $('bandeau')?.remove(); o.prompt(); const { outcome } = await o.userChoice; $('installer').hidden = true; if (outcome !== 'accepted') localStorage.setItem(KEY, 'non'); };
const b = document.createElement('button'); b.id = 'installer'; b.textContent = 'Installer le jeu sur cet appareil'; b.hidden = true; b.onclick = install; $('emporter').before(b); { const v = document.createElement('p'); v.id = 'version'; v.textContent = `Version du ${document.documentElement.dataset.version}`; $('neuve').after(v); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; b.hidden = false; if (!localStorage.getItem(KEY)) when(() => { if (offer && !$('bandeau')) band('Installez Premiers feux comme une application', 'Installer', install, () => localStorage.setItem(KEY, 'non')); }); });
addEventListener('appinstalled', () => { b.hidden = true; $('bandeau')?.remove(); });
if (ios && !seated && !localStorage.getItem(KEY)) when(() => band('Pour installer le jeu : Partager, puis « Sur l’écran d’accueil »', '', null, () => localStorage.setItem(KEY, 'non')));
if ('serviceWorker' in navigator) (async () => {
  let reloaded = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked && !reloaded) { reloaded = true; location.reload(); } });
  const reg = await navigator.serviceWorker.register('sw.js'); const pass = w => { asked = true; if (ready()) window.scene3d?.save(); w.postMessage('maintenant'); };
  const fresh = w => { if (!navigator.serviceWorker.controller) return; if (!ready()) return pass(w); band('Une nouvelle version est prête', 'Mettre à jour', () => pass(w)); }; // pendant le chargement : tout de suite ; en pleine partie : on propose
  if (reg.waiting) fresh(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') fresh(w); }); });
  let last = Date.now(); const look = () => { if (Date.now() - last > 600000) { last = Date.now(); reg.update().catch(() => {}); } }; document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); }); setInterval(look, 900000); navigator.storage?.persist?.();
})().catch(e => console.warn('Mode hors ligne indisponible', e));
