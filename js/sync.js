// Une seule partie, retrouvée sur tous les appareils du même compte. Un seul appareil joue à la fois.
const sid = Math.random().toString(36).slice(2, 10), mint = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// o : { key, pack(), at(), blank(), busy(), load(json), ask({ mode, d, go, keep }), clear(), status(k), halt(bool) }
export function link(o) {
  let doc = null, joined = false, held = false, sending = false, again = false, timer = 0, since = 0, last = null, asked = false, boot = o.at(), acted = false;
  let tie = {}; try { tie = JSON.parse(localStorage.getItem(o.key + '-lien')) || {}; } catch { /* rien */ }
  const mark = (rev, at) => { tie = { rev, at }; since = 0; try { localStorage.setItem(o.key + '-lien', JSON.stringify(tie)); } catch { /* stockage indisponible */ } };
  const revOf = d => d.rev || 'v' + d.at, wait = ms => new Promise(r => setTimeout(r, ms));
  const claim = async () => { try { await doc.update({ dev: sid }); } catch (e) { console.warn('Prise en main impossible', e); } };
  const hold = v => { held = v; o.halt(v); };
  async function take(d) { while (o.busy()) await wait(400); o.load(d.json); mark(revOf(d), o.at()); acted = false; asked = false; hold(false); o.clear(); joined = true; o.status('ok'); await claim(); }
  async function keep() { asked = false; hold(false); o.clear(); joined = true; since = since || Date.now(); await write(); }
  const ask = (mode, d) => { asked = mode; hold(true); o.ask({ mode, d, go: () => take(last || d), keep }); };
  function meet(d) { // d : partie en ligne confirmée, ou null
    last = d; if (asked) { if (d && d.dev !== sid) ask(asked, d); return; } o.status('ok');
    if (!d) { joined = true; if (o.at() && !o.blank()) write(); return; }
    if (joined) { if (d.dev === sid || (!d.dev && revOf(d) === tie.rev)) return; const own = since && Date.now() - since > 15000 && revOf(d) !== tie.rev; ask(own ? 'choix' : 'pause', d); return; }
    const ahead = boot > (tie.at || 0) || acted;
    if (revOf(d) === tie.rev) { joined = true; if (o.at() > (tie.at || 0)) write(); else claim(); } else if (o.blank() || !ahead) take(d); else ask('choix', d);
  }
  async function write() {
    if (!doc || !joined || held) return; if (sending) { again = true; return; } sending = true;
    try { if (last) { const s = await doc.get(); if (s.exists && !s.metadata?.fromCache) { const d = s.data(); if (d.dev && d.dev !== sid && last.dev === sid) { sending = again = false; meet(d); return; } } }
      const rev = mint(), at = o.at(), body = { json: o.pack(), at, rev, dev: sid }; await doc.set(body); last = body; mark(rev, at); o.status('ok');
    } catch (e) { console.warn('Sauvegarde en ligne impossible', e); o.status('off'); clearTimeout(timer); timer = setTimeout(write, 20000); }
    sending = false; if (again) { again = false; write(); }
  }
  function listen() { doc.onSnapshot(s => { if (s.metadata?.fromCache || s.metadata?.hasPendingWrites) return; meet(s.exists ? s.data() : null); }, e => { console.warn('Suivi en ligne interrompu', e); o.status('off'); if (e?.code === 'unavailable') setTimeout(listen, 30000); }); }
  async function start() { let db = null; try { db = await window.claude?.use?.('db'); } catch { /* sans base */ } if (!db) return o.status('off'); doc = db.doc('parties/monde'); listen(); }
  let hand = 0; for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { hand = Date.now(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', async () => { if (!doc || !joined || asked) return; if (document.hidden) { if (since) { clearTimeout(timer); write(); } return; }
    /* au réveil : on vérifie qu'un autre appareil n'a pas pris la suite avant de laisser le temps couler */ hold(true); try { const s = await Promise.race([doc.get(), wait(4000)]); if (s?.exists && !s.metadata?.fromCache) meet(s.data()); } catch { /* hors ligne */ } if (!asked) hold(false); });
  start();
  return { sid, get held() { return held; }, touch() { if (Date.now() - hand < 4000) acted = true; since = since || Date.now(); clearTimeout(timer); timer = setTimeout(write, 1500); } };
}
