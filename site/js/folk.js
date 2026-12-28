// Panneau des villageois (former, placer), comptoir du marché, et accès aux technologies.
import { RES, cost, quote, lot, assign, spread } from './eco.js';
import { ageOf } from './ages.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const NAME = ['Bûcherons', 'Paysans', 'Carriers', 'Mineurs'], AWAY = ['', '', '', 'Bâtissez une mine près d’un filon'];
// appui long : la même action se répète
function hold(b, f) { let t = 0, u = 0; const stop = () => { clearTimeout(t); clearInterval(u); }; b.addEventListener('click', e => { if (!b.dataset.long) f(); delete b.dataset.long; e.stopPropagation(); }); b.addEventListener('pointerdown', () => { delete b.dataset.long; t = setTimeout(() => { b.dataset.long = 1; u = setInterval(() => { if (b.disabled) stop(); else f(); }, 90); }, 380); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, stop); }
export function folk(o) {
  let open = '', rows = [], deals = []; const eco = () => o.eco(), flow = () => o.flow(), fr = n => Math.floor(n).toLocaleString('fr'), sign = v => `${v < 0 ? '−' : '+'}${fr(Math.abs(Math.round(v)))}/min`;
  const pic = i => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#r' + i); e.setAttribute('aria-hidden', 'true'); e.append(u); return e; };
  $('metiers').replaceChildren(...RES.map((r, i) => { const d = el('div', 'metier'), t = el('div'), n = el('b', '', NAME[i]), s = el('small'), less = el('button', '', '−'), v = el('output'), more = el('button', '', '+'); less.type = more.type = 'button'; less.setAttribute('aria-label', `${NAME[i]} : un de moins`); more.setAttribute('aria-label', `${NAME[i]} : un de plus`); t.append(n, s); d.append(pic(i), t, less, v, more); const go = up => () => { if (assign(eco(), i, up, flow().posts)) { o.changed(); fill(); } }; hold(less, go(false)); hold(more, go(true)); rows.push({ d, s, v, less, more }); return d; }));
  $('echanges').replaceChildren(...[0, 1, 2].map(i => { const d = el('div', 'metier echange'), t = el('b'), sell = el('button'), buy = el('button'), mk = (b, w) => { const n = el('span', '', w), p = el('small'); p.append(pic(3), el('b')); b.append(n, p); b.type = 'button'; return p.lastChild; }; const ps = mk(sell, 'Vendre'), pb = mk(buy, 'Acheter'); d.append(pic(i), t, sell, buy); hold(sell, () => { if (o.deal(i, true)) fill(); }); hold(buy, () => { if (o.deal(i, false)) fill(); }); deals.push({ t, sell, buy, ps, pb }); return d; }));
  function fill() {
    if (open === 'savoir') return o.lab.fill();
    const e = eco(), f = flow(), s = o.state(), A = ageOf(s), price = cost('villageois', s)[1];
    if (open === 'peuple') {
      const L = f.lazy, room = f.max - e.v - e.q, full = room <= 0; $('bras').textContent = `${e.v} villageois sur ${f.max}`; $('oisifs').textContent = L ? `${L} sans travail` : e.q ? `${e.q} en formation : ${Math.max(1, Math.ceil(e.left))} s` : full ? 'Il faut d’autres maisons' : 'Tous au travail'; $('oisifs').className = L ? 'alerte' : '';
      rows.forEach((r, i) => { const n = e.j[i], P = f.posts[i]; r.d.hidden = i === 3 && !A; r.v.textContent = n; r.less.disabled = !n; r.more.disabled = i === 3 && n >= P; r.s.textContent = i === 3 && !P ? AWAY[3] : `${sign(f.r[i])}, ${P ? `postes ${Math.min(n, P)}/${P}` : 'cueillette'}`; r.s.classList.toggle('moins', f.r[i] < 0); });
      const b = $('naitre'); b.disabled = full || (!e.free && e.s[1] < price); b.querySelector('b').textContent = price; $('boucle').setAttribute('aria-pressed', !!e.loop); $('comptoir').hidden = !A || !o.markets();
    } else if (open === 'bourse') {
      const n = lot(s); $('tresor').textContent = e.free ? 'Or illimité' : `${fr(e.s[3])} or en réserve`; const R = o.routes(); $('routes').textContent = R.n ? `${R.n} caravane${R.n > 1 ? 's' : ''} : ${sign(R.gold)} en or` : 'Pas encore de caravane : bâtissez un marché dans une autre ville, ou prenez un camp';
      deals.forEach((d, i) => { const a = quote(e, i, true, s), b = quote(e, i, false, s); d.t.textContent = `${n} ${RES[i]}${i === 2 ? 's' : ''}`; d.ps.textContent = `+${a}`; d.pb.textContent = `−${b}`; d.sell.disabled = e.free || e.s[i] < n || e.s[3] >= f.cap; d.buy.disabled = e.free || e.s[3] < b || e.s[i] >= f.cap; });
    }
  }
  function show(k = 'peuple', tab) { if (o.busy()) return; o.clear(); open = k; if (tab) o.lab.pick(tab); document.body.classList.add('foyer'); $('villageois').hidden = k !== 'peuple'; $('bourse').hidden = k !== 'bourse'; $('recherche').hidden = k !== 'savoir'; fill(); }
  function hide() { if (!open) return; open = ''; document.body.classList.remove('foyer'); $('villageois').hidden = $('bourse').hidden = $('recherche').hidden = true; }
  for (const b of document.querySelectorAll('[data-fin]')) b.onclick = hide; $('comptoir').onclick = () => show('bourse'); $('retourFolk').onclick = () => show('peuple'); $('versSavoir').onclick = () => show('savoir');
  hold($('naitre'), () => { const e = eco(), p = cost('villageois', o.state()); if (e.v + e.q >= flow().max || (!e.free && e.s[1] < p[1])) return; o.pay(p); e.q++; o.changed(); fill(); });
  $('boucle').onclick = () => { eco().loop = !eco().loop; o.changed(); fill(); }; $('repartir').onclick = () => { o.spread(spread); fill(); }; $('stock').onclick = () => { if (open === 'peuple') hide(); else show(); };
  return { show, hide, fill, get open() { return open; } };
}
