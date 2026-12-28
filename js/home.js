// L'accueil : continuer, créer une partie, retrouver les anciennes, réglages. Les règles du jeu n'en savent rien.
import { CIVS, CIV, LAST, info, epoch, stateOf, civOf, ageOf, townName, STATES } from './ages.js';
import { GIFT } from './gifts.js';
import { LANDS, SIZES, preview } from './world.js';
import { LEVELS, about, stockAt } from './rules.js';
import { room, word } from './eco.js';
import { RIVALS, most } from './empires.js';
const $ = id => document.getElementById(id), KEPT = 'premiers-feux-parties', LAST_PICK = 'premiers-feux-choix', FULL = 12, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, tick = () => new Promise(r => setTimeout(r));
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const people = c => CIV[c].name.replace(/^Les /, ''), date = t => (t ? new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '');
// ce qu'on dit d'une partie : [nom de la ville, résumé]
export function describe(o) { const s = STATES.includes(o.state) ? o.state : 'pre', c = civOf(s) || (o.e?.own && CIVS.includes(o.civ) ? o.civ : null), n = o.b?.length || 0, land = LANDS[o.g?.[0]] || LANDS.pays; return [String(o.nom || townName(0, s)), `${[c && people(c), epoch(c, ageOf(s)), land.name].filter(Boolean).join(', ')}, ${n ? `${n} bâtiment${n > 1 ? 's' : ''}` : 'rien de bâti'}`]; }
const kept = () => read(KEPT, []).filter(g => typeof g?.json === 'string');
export const keepAside = json => { const L = kept(); return L.length < FULL && write(KEPT, [{ id: Date.now().toString(36), json }, ...L]); };

// o : { blank(), pack(), launch(json), resume(), gifts(civ), say(texte), quality(q), art }
export function home(o) {
  const body = document.body, pick = { civ: 'gaul', land: 'pays', seed: 0, age: 0, mode: 'histoire', level: 'normal', raids: true, fog: true, foes: 2, size: 2, ...read(LAST_PICK, {}) }; let sure = '', drawn = 0, busy = false;
  if (!CIVS.includes(pick.civ)) pick.civ = 'gaul'; if (!Object.hasOwn(LANDS, pick.land)) pick.land = 'pays'; if (!Object.hasOwn(LEVELS, pick.level)) pick.level = 'normal'; if (!SIZES[pick.size]) pick.size = 2; pick.size = +pick.size; pick.foes = Math.min(most(pick.size), Math.max(0, pick.foes | 0)); pick.age = Math.min(LAST, Math.max(0, pick.age | 0));
  const panels = ['creer', 'parties', 'apprendre', 'reglages'], open = id => { for (const p of panels) $(p).hidden = p !== id; $('accueil').inert = !!id; if (id) { $(id).querySelector('.corps').scrollTop = 0; $(id).querySelector('.retour').focus({ preventScroll: true }); } else sure = ''; };
  for (const p of panels) $(p).querySelector('.retour').onclick = () => open('');
  addEventListener('keydown', e => { if (e.key === 'Escape' && !busy) open(''); });
  function refresh() {
    const blank = o.blank(), n = kept().length, c = $('continuer'); c.hidden = blank; if (!blank) { const [a, b] = describe(JSON.parse(o.pack())); c.querySelector('b').textContent = `Continuer : ${a}`; c.querySelector('small').textContent = b; }
    c.classList.toggle('fort', !blank); $('nouvelle').classList.toggle('fort', blank); $('charger').disabled = !n; $('charger').querySelector('small').textContent = n ? `${n} partie${n > 1 ? 's' : ''} gardée${n > 1 ? 's' : ''} sur cet appareil` : 'Aucune autre partie gardée'; if (!$('parties').hidden) list();
  }
  // un seul choix possible dans un groupe : [clé, bouton]
  const group = (id, items, key, make) => { const box = $(id); box.replaceChildren(...items.map(v => { const b = el('button'); b.setAttribute('role', 'radio'); b.dataset.v = v; make(b, v); b.onclick = () => { pick[key] = v; if (key === 'size') { pick.foes = Math.min(most(+v), pick.foes); maps(); } show(); }; return b; })); };

  /* ----- nouvelle partie ----- */
  group('choixPeuple', CIVS, 'civ', (b, c) => { const i = new Image(); i.src = `${c}.jpg`; i.alt = ''; i.loading = 'lazy'; const t = el('b', '', people(c)); const sv = $(c).querySelector('svg').cloneNode(true); b.append(i, sv, t, el('small', '', GIFT[c].sum)); });
  group('choixPays', Object.keys(LANDS), 'land', (b, l) => { const c = el('canvas'); c.width = c.height = 160; b.append(c, el('b', '', LANDS[l].name), el('small', '', LANDS[l].level)); });
  group('choixEpoque', [0, 1, 2, 3, 4, 5], 'age', b => b.append(el('b')));
  group('choixMode', ['histoire', 'libre'], 'mode', (b, m) => b.append(el('b', '', m === 'libre' ? 'Construction libre' : 'Histoire'), el('small', '', m === 'libre' ? 'Tout est gratuit, et on change d’époque quand on veut.' : 'On récolte, on remplit des objectifs, on avance d’époque en époque.')));
  group('choixNiveau', Object.keys(LEVELS), 'level', (b, l) => b.append(el('b', '', LEVELS[l].name)));
  group('choixTaille', Object.keys(SIZES), 'size', (b, n) => b.append(el('b', '', SIZES[n][0]), el('small', '', `${SIZES[n][1]} km`)));
  group('choixRivaux', Array.from({ length: RIVALS + 1 }, (_, i) => i), 'foes', (b, n) => b.append(el('b', '', String(n))));
  async function maps() { const me = ++drawn; for (const b of $('choixPays').children) { await tick(); if (me !== drawn) return; const c = b.firstChild; preview(c, b.dataset.v, pick.seed, +pick.size); const x = c.getContext('2d'); x.beginPath(); x.arc(80, 80, 5, 0, 7); x.fillStyle = '#c8281e'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); } }
  const start = () => stateOf(pick.civ, pick.age);
  function show() {
    for (const [id, k] of [['choixPeuple', 'civ'], ['choixPays', 'land'], ['choixEpoque', 'age'], ['choixMode', 'mode'], ['choixNiveau', 'level'], ['choixRivaux', 'foes'], ['choixTaille', 'size']]) for (const b of $(id).children) b.setAttribute('aria-checked', b.dataset.v === String(pick[k]));
    const c = pick.civ, L = LANDS[pick.land], s = start(), free = pick.mode === 'libre'; $('creer').style.setProperty('--acc', CIV[c].color); $('detailPeuple').replaceChildren(el('b', '', CIV[c].path), el('p', '', CIV[c].text), ...o.gifts(c));
    { const t = el('div', 'puces'); t.append(...L.good.map(x => el('span', 'plus', x)), ...L.bad.map(x => el('span', 'moins', x))); $('detailPays').replaceChildren(el('b', '', L.name), el('p', '', L.text), t); } $('relief').value = pick.seed;
    [...$('choixEpoque').children].forEach((b, i) => { b.firstChild.textContent = epoch(c, i); }); $('detailEpoque').textContent = pick.age ? `${info(s).date}. Vous partez d’une petite ville de cette époque, avec les réserves qui vont avec.` : `${info(s).date}. ${CIV[c].name} n’ont encore qu’un campement : leurs forces jouent dès l’Antiquité.`;
    for (const b of $('choixRivaux').children) b.hidden = +b.dataset.v > most(+pick.size); $('detailTaille').textContent = `${['', 'Les voisins sont proches, les guerres arrivent vite.', 'De longues marches, de la place pour plusieurs grandes villes et jusqu’à cinq rivaux.', 'Un continent à explorer : trente camps, cent filons d’or, des rivaux très loin.'][pick.size]}`;
    $('nomVille').placeholder = townName(0, s); $('blocNiveau').hidden = free; $('detailNiveau').textContent = about(pick.level); $('avecRaids').checked = pick.raids; $('avecBrume').checked = pick.fog; $('detailRivaux').textContent = +pick.foes ? `${+pick.foes > 1 ? 'Ils fondent leurs villes' : 'Il fonde sa ville'} loin de la vôtre, ${+pick.foes > 1 ? 'grandissent, changent d’époque et vous attaquent' : 'grandit, change d’époque et vous attaque'}. Pour gagner : prendre ${+pick.foes > 1 ? 'toutes leurs capitales' : 'sa capitale'}, ou garder une merveille debout dix minutes à la dernière époque. Si le centre de votre cité tombe, c’est perdu.` : 'Vous bâtissez sans adversaire de votre taille, et la partie n’a pas de fin.';
    const S = stockAt(pick.level, s, room(s)); $('depart').replaceChildren(el('span', '', free ? 'Ressources illimitées' : 'Réserves de départ'), ...(free ? [] : S.map((v, i) => { const b = el('b'); b.innerHTML = `<svg role="img" aria-label="${word(i, 2)}"><use href="#r${i}"/></svg>`; b.append(v.toLocaleString('fr')); return b; }))); $('commencer').textContent = sure === 'neuve' ? 'Commencer quand même' : pick.age ? 'Fonder la cité' : 'Allumer le premier feu';
  }
  $('hasard').onclick = () => { const L = CIVS.filter(c => c !== pick.civ); pick.civ = L[Math.floor(Math.random() * L.length)]; show(); $('choixPeuple').querySelector('[aria-checked=true]').scrollIntoView({ block: 'nearest' }); };
  $('autre').onclick = () => { pick.seed = (pick.seed + 1 + Math.floor(Math.random() * 97)) % 100; show(); maps(); }; $('relief').onchange = e => { pick.seed = Math.min(99, Math.max(0, Math.floor(+e.target.value) || 0)); show(); maps(); }; $('avecRaids').onchange = e => { pick.raids = e.target.checked; }; $('avecBrume').onchange = e => { pick.fog = e.target.checked; };
  $('nouvelle').onclick = () => { sure = ''; if (!o.blank()) pick.seed = 1 + Math.floor(Math.random() * 99); $('nomVille').value = ''; open('creer'); show(); maps(); };
  async function go(json) { busy = true; body.classList.add('attend'); try { await o.launch(json); open(''); } finally { busy = false; body.classList.remove('attend'); } }
  $('commencer').onclick = async () => {
    if (busy) return; if (!o.blank() && sure !== 'neuve' && !keepAside(o.pack())) { sure = 'neuve'; o.say(kept().length >= FULL ? `${FULL} parties sont déjà gardées : la partie en cours sera perdue` : 'Impossible de garder la partie en cours : elle sera perdue'); show(); return; }
    const s = start(), nom = $('nomVille').value.replace(/\s+/g, ' ').trim().slice(0, 24), now = Date.now(); write(LAST_PICK, pick); sure = '';
    await go(JSON.stringify({ v: 1, at: now, e: { s: stockAt(pick.level, s, room(s)), free: pick.mode === 'libre', top: false, t: now, own: true }, civ: pick.civ, state: s, hour: 0, w: { e: +pick.foes, c: [], s: [], q: [], n: LEVELS[pick.level].first, r: pick.raids ? 1 : 0 }, b: [], r: [], t: [], g: [pick.land, pick.seed, +pick.size], d: pick.level, y: [pick.fog ? 1 : 0], nom }));
  };

  /* ----- anciennes parties ----- */
  function list() {
    const L = kept(); $('gardees').replaceChildren(...L.map(g => { let d; try { d = JSON.parse(g.json); } catch { d = {}; } const [a, b] = describe(d), li = el('li'), play = el('button', 'ouvre'), del = el('button', 'jette', sure === g.id ? 'Effacer ?' : 'Effacer'); play.append(el('b', '', a), el('small', '', b), el('small', '', date(d.e?.t || d.at))); del.setAttribute('aria-label', `Effacer ${a}${sure === g.id ? ', confirmer' : ''}`);
      play.onclick = () => { if (busy) return; const R = kept().filter(q => q.id !== g.id); if (!write(KEPT, o.blank() ? R : [{ id: Date.now().toString(36), json: o.pack() }, ...R])) return o.say('Impossible de garder la partie en cours'); go(g.json); };
      del.onclick = () => { if (sure !== g.id) { sure = g.id; return list(); } sure = ''; write(KEPT, kept().filter(q => q.id !== g.id)); refresh(); if (!kept().length) open(''); }; li.append(play, del); return li; }));
  }
  $('charger').onclick = () => { sure = ''; open('parties'); list(); }; $('continuer').onclick = () => { if (!busy) o.resume(); };

  /* ----- réglages et aide ----- */
  let q = read('premiers-feux-image', 'auto'); if (!['auto', 'belle', 'legere'].includes(q)) q = 'auto'; const image = () => { for (const b of $('choixImage').children) b.setAttribute('aria-checked', b.dataset.v === q); o.quality(q); };
  for (const b of $('choixImage').children) b.onclick = () => { q = b.dataset.v; write('premiers-feux-image', q); image(); }; image();
  $('ouvrirAide').onclick = () => open('apprendre'); $('ouvrirReglages').onclick = () => open('reglages');
  return { refresh, close: () => open(''), show() { refresh(); open(''); body.classList.add('accueil'); $('accueil').hidden = false; }, hide() { body.classList.remove('accueil'); $('accueil').hidden = true; open(''); } };
}
