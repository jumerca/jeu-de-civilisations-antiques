// Panneau des technologies : une carte par ligne de recherche, à la forge ou à l'école.
import { ageOf } from './ages.js';
import { linesOf, level, sites, price, time, running, says, lore } from './tech.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const cut = s => (s >= 60 ? `${Math.floor(s / 60)} min ${Math.ceil(s % 60) || ''}` : `${Math.max(1, Math.ceil(s))} s`);
// o : civ, state, count(lieu), name(lieu), price(coût), lack(coût), go(ligne), build(lieu), troop(genre), era(époque), toast
export function lab(o) {
  let tab = 'atelier', sig = '', bars = [];
  function list() { const A = ageOf(o.state()); return linesOf(o.civ()).filter(l => { const n = level(l), v = l.lv[n]; return (v ? sites(l) : l.at) === tab && (A ? true : v?.[0] === 0); }).map(l => { const n = level(l), v = l.lv[n], q = lore.j.find(q => q[0] === l.id); return { l, n, v, q, st: q ? 0 : v && v[0] <= A ? 1 : v ? 2 : 3 }; }).sort((a, b) => a.st - b.st); }
  function fill() {
    const A = ageOf(o.state()), n = o.count(tab), busy = running(tab, o.civ()), full = busy >= Math.min(3, n), L = list(), key = [tab, o.state(), n, lore.ver, L.map(x => x.l.id + x.n + x.st).join()].join('/');
    $('ongletForge').textContent = o.name('atelier'); $('ongletEcole').textContent = o.name('savoir'); $('ongletEcole').hidden = !A; for (const [b, k] of [['ongletForge', 'atelier'], ['ongletEcole', 'savoir']]) $(b).setAttribute('aria-pressed', tab === k);
    $('labo').textContent = !n ? 'Aucun bâtiment pour chercher' : full ? `${busy} en cours, ${n < 3 ? 'une par bâtiment' : 'trois au plus'}` : busy ? 'Une autre recherche est possible' : 'Choisissez une recherche'; $('fonder').hidden = !!n; $('fonder').textContent = `Bâtir : ${o.name(tab).toLowerCase()}`;
    if (key !== sig) { sig = key; bars = []; const top = $('savoirs').scrollTop; $('savoirs').replaceChildren(...L.map(x => { const { l, n, v, st, q } = x, b = el(st === 1 ? 'button' : 'div', `tech${l.own ? ' propre' : ''}${st > 1 ? ' plus-tard' : ''}`), h = el('div', 'entete'); if (st === 1) b.type = 'button'; b.dataset.id = l.id; h.append(el('b', '', v ? v[1] : l.lv.at(-1)[1])); if (l.lv.length > 1) { const p = el('span', 'points'); p.setAttribute('aria-label', `niveau ${n} sur ${l.lv.length}`); l.lv.forEach((_, i) => p.append(el('i', i < n ? 'su' : ''))); h.append(p); } b.append(h, el('small', '', `${l.own ? 'Votre peuple seul. ' : ''}${says(l, o.troop)}`));
      if (st === 0) { const j = el('div', 'jauge'), s = el('s'), t = el('em'); j.append(s); b.append(j, t); bars.push({ q, s, t, all: time(l, o.state()) }); } else if (st === 1) { const c = price(l, o.state()), p = o.price(c); p.append(el('em', '', cut(time(l, o.state())))); b.append(p); b.onclick = () => { const e = !o.count(sites(l)) ? 'Il faut d’abord le bâtiment' : running(sites(l), o.civ()) >= Math.min(3, o.count(sites(l))) ? 'Une recherche est déjà en cours ici' : o.lack(c); if (e) return o.toast(e); o.go(l, c); fill(); }; x.c = c; } else b.append(el('em', '', st === 2 ? `Époque : ${o.era(v[0])}` : 'Tout est découvert')); return b; })); $('savoirs').scrollTop = top; }
    for (const r of bars) { r.s.style.width = `${Math.min(100, Math.max(2, 100 - r.q[1] / r.all * 100))}%`; r.t.textContent = `Prêt dans ${cut(r.q[1])}`; } o.mark($('savoirs')); for (const b of $('savoirs').querySelectorAll('button')) b.classList.toggle('ferme', !n || full);
  }
  const pick = k => { tab = k; sig = ''; $('savoirs').scrollTop = 0; fill(); };
  $('ongletForge').onclick = () => pick('atelier'); $('ongletEcole').onclick = () => pick('savoir'); $('fonder').onclick = () => o.build(tab);
  return { fill, pick };
}
