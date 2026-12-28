// Commander : panneau Armée, repères à l'écran, fiches de camps, alertes.
import * as T from 'three';
import { height } from './world.js';
import { ageOf, stateOf } from './ages.js';
import { kindsOf, armsOf, ramOf, troopName, stat, BEATS, outfit, Crowd } from './troops.js';
import { FORMS, canSquare } from './orders.js';
import { MAX, PER } from './war.js';
import { skill } from './gifts.js';

const $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
const glyph = k => { const e = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#k-' + k); e.append(u); e.setAttribute('aria-hidden', 'true'); return e; };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

const cap = t => t[0].toUpperCase() + t.slice(1);
export function front(o) {
  const { war, cam, ctl } = o; let open = false, hire = false, sig = '', camp = null, at = 0; const v = new T.Vector3(), pool = [], layer = $('marques');
  const name = s => troopName(s.foe ? war.state() === 'pre' ? 'pre' : s.foe + (war.ageFor(s) > 1 ? war.ageFor(s) : '') : war.state(), s.kind); war.name = name;
  const say = t => { $('ordre').textContent = t; }, chosen = () => [...war.sel];
  const px = (x, y, z) => { v.set(x, y, z).project(cam); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]; };
  const scale = (x, y, z) => innerHeight / (2 * Math.tan(cam.fov * Math.PI / 360)) / cam.position.distanceTo(v.set(x, y, z));

  /* portraits tirés des vraies silhouettes */
  const faces = {}; function face(kind) {
    const key = war.state() + war.civ() + kind; if (faces[key]) return faces[key]; const sc = new T.Scene(), K = new Crowd(sc, o.mat, 6), st = stat(kind, war.age, war.civ()), L = outfit(war.civ(), war.age, kind, ''); K.begin(); const big = st.gun || st.tank || st.horse || st.siege; for (const [i, x, z] of big ? [[0, 0, 0]] : [[0, 0, 0.6], [1, -1.3, -0.5], [2, 1.3, -0.5]]) K.unit(L, i, x, 0, z, 0.35, st.gun || st.siege ? 0 : big ? 1 : kind === 'tir' ? 3 : 0, 0.4, 0); K.end();
    faces[key] = o.photo(sc, new T.Vector3(0, st.siege ? 2 : st.tank ? 1.4 : st.gun ? 1.4 : st.horse ? 2.5 : 1.75, 0), st.siege ? 4.2 : st.tank ? 3 : st.gun ? 2.4 : st.horse ? 2.3 : 1.9); for (const n in K.I) K.I[n].dispose(); return faces[key];
  }
  const copy = c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); return d; };

  /* panneau */
  function show(list) { if (o.busy()) return; if (o.building()) o.endBuild(); o.closeCard(); open = true; hire = false; sig = ''; document.body.classList.add('guerre'); $('troupe').hidden = false; war.sel = new Set(list || (war.mine.length === 1 ? war.mine : [])); fill(); hint(); }
  function hide() { open = false; war.sel.clear(); document.body.classList.remove('guerre'); $('troupe').hidden = true; }
  function hint() {
    const n = war.mine.length, s = chosen(); if (hire) return; if (!n && !war.barracks().length) return say('Il vous faut une caserne pour former des escouades'); if (!n) return say(war.queue.length ? 'Votre première escouade s’entraîne' : 'Formez votre première escouade');
    say(!s.length ? 'Touchez une escouade, ou « Toutes »' : s.length > 1 ? `${s.length} escouades : touchez une destination ou un ennemi` : `${name(s[0])} : touchez une destination ou un ennemi`);
  }
  function fill() {
    ranks(); const key = [hire, war.state(), war.civ(), war.mine.map(s => s.id), war.queue.map(q => q.kind), war.barracks().length].join('/'); if (key !== sig) {
      sig = key; const box = $('escouades'), room = war.room(); if (hire) {
        box.replaceChildren(...armsOf(war.state()).map(k => { const b = el('button', 'recrue'), d = el('div'); b.type = 'button'; b.dataset.kind = k; d.append(el('b', '', troopName(war.state(), k)), el('i', '', k === 'siege' ? (ramOf(war.civ(), war.age) ? 'Enfoncent palais et bâtiments, au contact' : 'Écrasent palais et bâtiments, de loin. À protéger') : kindsOf(war.state()).includes(BEATS[k]) ? `Forts contre ${troopName(war.state(), BEATS[k])}` : 'Au contact'), ...(war.age && skill(war.civ(), k, war.gifts()) ? [el('i', 'don', cap(skill(war.civ(), k, war.gifts())))] : []), o.price(k)); b.append(copy(face(k)), d); b.onclick = () => enlist(k); return b; }));
      } else {
        const L = war.mine.map(s => { const b = el('button', 'esc'), bar = el('u'); b.type = 'button'; b.dataset.id = s.id; bar.append(el('s')); const mo = el('u', 'moral'); mo.append(el('s')); b.append(copy(face(s.kind)), el('span', '', name(s)), bar, mo); b.onclick = () => { if (war.sel.has(s) && war.sel.size === 1) { o.flyTo(s.x, s.z); } else war.sel = new Set([s]); hint(); fill(); }; return b; });
        for (const q of war.queue) { const b = el('div', 'esc attend'), bar = el('u'); bar.append(el('s')); b.append(copy(face(q.kind)), el('span', '', 'Entraînement'), bar); b.q = q; L.push(b); } if (!L.length) L.push(el('p', 'vide', war.barracks().length ? `Chaque caserne accueille ${PER} escouades. Elles avancent, se battent et se soignent près d’elle.` : 'La caserne se trouve dans Construire. Elle forme vos escouades et soigne les blessés.')); box.replaceChildren(...L);
      }
    }
    for (const b of $('escouades').children) { if (b.dataset.id) { const s = war.mine.find(s => s.id === +b.dataset.id); if (!s) continue; b.setAttribute('aria-pressed', war.sel.has(s)); const u = b.querySelector('s'), k = s.hp / s.max; u.style.width = `${k * 100}%`; u.className = k < 0.35 ? 'bas2' : ''; b.querySelector('.moral s').style.width = `${s.mo}%`; b.classList.toggle('fuite', !!s.rout); const t = s.rout ? 'En déroute' : name(s), z = b.querySelector('span'); if (z.textContent !== t) z.textContent = t; } else if (b.q) b.querySelector('s').style.width = `${Math.max(0, 1 - b.q.left / war.drill) * 100}%`; else if (b.dataset.kind) b.disabled = !!o.short(b.dataset.kind) || war.room() < 1; }
    const none = !war.barracks().length; $('former').textContent = none ? 'Bâtir une caserne' : hire ? 'Retour' : 'Former'; $('former').classList.toggle('fort', none || (!hire && !war.mine.length)); $('toutes').hidden = $('rappel').hidden = hire || !war.mine.length; $('toutes').setAttribute('aria-pressed', war.mine.length > 0 && war.sel.size === war.mine.length); $('rappel').disabled = !war.sel.size;
    if (hire) { const n = war.room(); say(n > 0 ? `Encore ${n} place${n > 1 ? 's' : ''} en caserne` : war.mine.length + war.queue.length >= MAX ? `${MAX} escouades au maximum` : 'Casernes pleines : bâtissez-en une autre'); }
  }
  // choisir une arme d'un geste, et donner une formation
  function ranks() {
    const box = $('rangs'), L = chosen(); box.hidden = hire || !war.mine.length; if (box.hidden) return;
    for (const b of box.querySelectorAll('[data-arme]')) { const G = war.mine.filter(s => s.kind === b.dataset.arme); b.hidden = !G.length; b.querySelector('b').textContent = G.length; b.setAttribute('aria-pressed', G.length > 0 && L.length === G.length && G.every(s => war.sel.has(s))); }
    for (const b of box.querySelectorAll('[data-forme]')) { const f = b.dataset.forme, ok = L.filter(s => !s.rout && (f !== 'carre' || canSquare(s.kind, s.st))); b.disabled = !ok.length; b.setAttribute('aria-pressed', ok.length > 0 && ok.every(s => s.form === f)); }
  }
  for (const b of $('rangs').querySelectorAll('[data-arme]')) b.onclick = () => { const G = war.mine.filter(s => s.kind === b.dataset.arme), all = war.sel.size === G.length && G.every(s => war.sel.has(s)); war.sel = new Set(all ? [] : G); fill(); hint(); };
  for (const b of $('rangs').querySelectorAll('[data-forme]')) b.onclick = () => { const f = b.dataset.forme; let n = 0; for (const s of chosen()) if (!s.rout && war.setForm(s, f)) n++; fill(); say(`${FORMS[f].name} : ${FORMS[f].text}`); if (n) o.save(); };
  function enlist(k) { if (war.room() < 1 || o.short(k)) return; o.pay(k); war.train(k); sig = ''; if (war.room() < 1) hire = false; fill(); hint(); o.save(); }
  $('armee').onclick = () => show(); $('finArmee').onclick = hide; $('former').onclick = () => { if (!war.barracks().length) { hide(); o.buildBarracks(); return; } hire = !hire; fill(); hint(); }; $('toutes').onclick = () => { war.sel = new Set(war.sel.size === war.mine.length ? [] : war.mine); fill(); hint(); }; $('rappel').onclick = () => { war.recall(chosen()); say('Retour à la caserne'); };

  /* viser */
  function squadAt(x, y) { let best = null; for (const s of war.squads) { if (Math.hypot(s.x - ctl.target.x, s.z - ctl.target.z) > 900 || (s.foe && !war.sees(s.x, s.z))) continue; const Y = height(s.x, s.z) + 1.6, p = px(s.x, Y, s.z); if (!p) continue; const r = Math.max(26, scale(s.x, Y, s.z) * 7), q = Math.min(Math.hypot(p[0] - x, p[1] - y) / r, Math.hypot((p[0] - x) / 30, (p[1] - 34 - y) / 18)); if (q < 1 && (!best || q < best.q)) best = { q, s }; } return best?.s; }
  function campAt(x, y) { let best = null; for (const c of war.all) { if (!o.knows(c.x, c.z)) continue; const p = px(c.x, c.h + 2, c.z); if (!p) continue; const r = Math.max(24, scale(c.x, c.h, c.z) * (c.empire ? 32 : 17)), t = px(c.x, c.h + (c.empire ? 22 : 14), c.z), q = Math.min(Math.hypot(p[0] - x, (p[1] - y) * 1.3) / r, t ? Math.hypot((t[0] - x) / 60, (t[1] - y) / 20) : 9); if (q < 1 && (!best || q < best.q)) best = { q, c }; } return best?.c; }
  function ping(x, z, red) { const m = o.ping; m.position.set(x, height(x, z) + 0.3, z); m.material.color.set(red ? '#ff5a3a' : '#ffffff'); m.visible = true; m.userData.t = 1; }
  function attack(t) { const L = chosen().length ? chosen() : war.mine; if (!L.length) return false; war.strike(L, t); ping(t.x, t.z, 1); return true; }
  function tap(x, y) {
    const s = squadAt(x, y); if (s && !s.foe) { hire = false; war.sel = new Set([s]); fill(); return hint(); } if (hire) return; const L = chosen(); if (s && s.foe) { if (!L.length) return say('Choisissez d’abord une escouade'); attack(s); return say(`À l’attaque : ${name(s)}`); }
    const c = campAt(x, y); if (c && !c.own) { if (!L.length) return card(c); attack(c); return say(`À l’attaque : ${war.title(c)}`); } const w = o.wallAt(x, y)?.p; if (w?.wall.side && !w.own) { if (!L.length) return wall(w); attack(w); return say('À l’attaque : le rempart'); } const g = o.groundAt(x, y); if (!g) return; if (!L.length) return say(war.mine.length ? 'Choisissez d’abord une escouade' : 'Aucune escouade pour l’instant'); war.send(L, ...g); ping(...g); say('En route');
  }
  function peek(x, y) { const s = squadAt(x, y); if (s && !s.foe) { show([s]); return true; } const c = campAt(x, y); if (c) { card(c); return true; } return false; }
  const warn = c => { const a = c.empire ? c.empire.age : war.age, f = c.empire?.civ || war.civOfCamp(c), L = a ? kindsOf(stateOf(f, a)).filter(k => skill(f, k)).map(k => `${troopName(stateOf(f, a), k)} : ${skill(f, k)}`) : []; return L.length ? ` ${L.join('. ')}.` : ''; }; // ce que vaut l'adversaire
  function card(c) {
    if (open) hide(); camp = c; const foes = war.squads.filter(s => s.camp === c), a = war.age; $('nom').textContent = war.title(c); o.bare(); const B = $('attaquer');
    if (c.empire) { const e = c.empire, n = war.emp.troops(e).length, m = Math.max(2, n + 1); B.hidden = c.own; $('texte').textContent = c.own ? 'Cette cité est à vous. Toutes les récoltes +12 %, et vos escouades s’y soignent.' : `Capitale ${o.of(e)}. ${o.era(e)}, ${n} escouade${n > 1 ? 's' : ''}, ${e.b.length} bâtiments. Conseillé : au moins ${Math.min(MAX, m)}. Abattez ${e.age ? 'le palais' : 'la hutte du chef'} pour prendre ${e.age ? 'la cité' : 'le camp'}. Butin : ${o.loot(c)}.${warn(c)}`; if (!c.own) B.textContent = war.mine.length ? war.mine.length > 1 ? `Attaquer avec ${war.mine.length} escouades` : 'Attaquer' : war.barracks().length ? 'Former une escouade' : 'Bâtir une caserne'; }
    else if (c.own) { $('texte').textContent = 'Cet avant-poste est à vous. Toutes les récoltes +4 %, et vos escouades s’y soignent.'; B.hidden = true; } else { const n = foes.length || war.garrison(c); $('texte').textContent = `${a > 4 ? 'Grandes manœuvres entre voisins. ' : ''}Garnison : ${n} escouade${n > 1 ? 's' : ''}. Conseillé : au moins ${c.lvl + 1}. Butin : ${o.loot(c)}. Une fois pris, toutes les récoltes +4 %.${warn(c)}`; B.hidden = false; B.textContent = war.mine.length ? war.mine.length > 1 ? `Attaquer avec ${war.mine.length} escouades` : 'Attaquer' : war.barracks().length ? 'Former une escouade' : 'Bâtir une caserne'; }
    $('fiche').hidden = false; o.ring(c.x, c.h + 0.3, c.z, 21.5);
  }
  function wall(p) { if (open) hide(); o.closeCard(); o.bare(); camp = p; const e = p.wall.side, B = $('attaquer'); $('nom').textContent = p.gate ? `Porte ${o.of(e)}` : `Rempart ${o.of(e)}`; $('texte').textContent = `${o.wallText(p)}${p.own ? '' : ' Les engins de siège percent bien plus vite que les autres troupes.'}`; B.hidden = p.own || !war.mine.length; B.textContent = 'Attaquer'; $('fiche').hidden = false; o.ring(p.x, p.h + 0.3, p.z, 6.5); }
  $('attaquer').onclick = () => { const c = camp; o.closeCard(); if (!c || c.own) return; if (war.mine.length) { war.sel = new Set(war.mine); attack(c); show(war.mine); say(c.wall ? 'En marche vers le rempart' : `En marche vers : ${war.title(c)}`); } else if (war.barracks().length) { show(); hire = true; fill(); } else o.buildBarracks(); };
  let al = null, alT; function alert(txt, s) { al = s; const e = $('alerte'); e.querySelector('span').textContent = txt; e.hidden = false; clearTimeout(alT); alT = setTimeout(() => { e.hidden = true; }, 15000); } $('alerte').onclick = () => { $('alerte').hidden = true; if (al && (al.pad || war.squads.includes(al))) o.flyTo(al.x, al.z); };

  /* repères au-dessus des escouades et des camps */
  function marks(dt) {
    const m = o.ping; if (m.visible) { m.userData.t -= dt * 1.4; if (m.userData.t <= 0) m.visible = false; else { m.scale.setScalar(2.5 + (1 - m.userData.t) * 4); m.material.opacity = m.userData.t; } }
    at += dt; if (at > 0.25) { at = 0; if (open) { fill(); if (!hire && $('ordre').textContent.startsWith('Votre première') && war.mine.length) { war.sel = new Set(war.mine); hint(); } } }
    const D = cam.position.distanceTo(ctl.target), T0 = ctl.target, list = []; for (const c of war.camps) { const d = Math.hypot(c.x - T0.x, c.z - T0.z); if (d < 700 + D && D < 2200 && o.knows(c.x, c.z)) list.push([c.x, c.h + 14, c.z, c.own ? 'camp pris' : 'camp', '', war.title(c), !c.own && c.hp < c.max ? c.hp / c.max : -1]); }
    for (const c of war.emp.seats) if (Math.hypot(c.x - T0.x, c.z - T0.z) < 1100 + D * 1.3 && D < 2800 && o.knows(c.x, c.z)) list.push([c.x, c.h + 22, c.z, c.own ? 'camp pris' : 'camp rival', '', war.title(c), !c.own && c.hp < c.max ? c.hp / c.max : -1]);
    if (D < 900) for (const c of [war.emp.home, ...war.placed().map(b => b.tgt)]) if (c && c.hp < c.max * 0.995 && c.hp > 0) list.push([c.x, c.h + (c.home ? 16 : 10), c.z, 'camp pris', '', c.home ? 'Votre cité' : '', c.hp / c.max]);
    if (D < 700) for (const w of war.walls.list) for (const c of w.p) if (!c.own && c.hp < c.max * 0.995 && war.t - c.hit < 14) list.push([c.x, c.h + 6, c.z, 'camp pris', '', '', c.hp / c.max]);
    for (const s of war.squads) { const d = Math.hypot(s.x - T0.x, s.z - T0.z); if (s.foe && !war.sees(s.x, s.z)) continue; if (s.foe ? d > 260 + D * 0.7 || D > 700 : D > 1500) continue; list.push([s.x, war.ground(s.x, s.z) + (s.look.heavy ? 4.6 : 6.6), s.z, (s.foe ? 'foe' : war.sel.has(s) ? 'moi sel' : 'moi') + (s.rout ? ' fuite' : ''), s.rout ? 'fuite' : s.kind, s.xp ? '★'.repeat(s.xp) : '', s.hp / s.max]); }
    while (pool.length < list.length) { const e = el('div'), i = el('span'), t = el('em'), u = el('u'); u.append(el('s')); e.append(i, t, u); layer.append(e); pool.push({ e, i, t, u, k: '' }); }
    pool.forEach((p, n) => { const L = list[n], q = L && px(L[0], L[1], L[2]); if (!q || q[0] < -60 || q[0] > innerWidth + 60 || q[1] < -20 || q[1] > innerHeight + 20) { if (!p.e.hidden) p.e.hidden = true; return; } if (p.e.hidden) p.e.hidden = false; const key = L[3] + L[4] + L[5]; if (p.k !== key) { p.k = key; p.e.className = L[3]; p.i.replaceChildren(...(L[4] ? [glyph(L[4])] : [])); p.t.textContent = L[5]; } p.u.hidden = L[6] < 0; p.u.firstChild.style.width = `${Math.max(4, L[6] * 100)}%`; p.e.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-100%)`; });
  }
  return { wall, show, hide, tap, peek, card, marks, alert, refresh: () => { sig = ''; if (open) { for (const s of war.sel) if (!war.squads.includes(s)) war.sel.delete(s); fill(); hint(); } }, get open() { return open; } };
}
