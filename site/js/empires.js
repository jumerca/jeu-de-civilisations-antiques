// Empires rivaux : une ville qui grandit, change d'époque, lève des armées et attaque. Aucun bouton ici.
import * as T from 'three';
import { rng } from './kit.js';
import { height, HALF, FLAT, addPad, removePad, geo } from './world.js';
import { footprint, model, hit } from './build.js';
import { CIVS, CIV, LAST, ageOf, civOf, stateOf, townName } from './ages.js';
import { rule } from './rules.js';
import { outfit, kindsOf } from './troops.js';
import { canSquare } from './orders.js';
import { segRect } from './build.js';

export const RIVALS = 5, most = size => (size > 1 ? RIVALS : 3); // une petite carte n'en contient que trois
const ERA = [0, 9, 24, 38, 52, 64], FULL = 32; // minutes de jeu avant chaque époque, en difficulté normale ; bâtiments d'une ville achevée
const PLAN = ['maison', 'champ', 'caserne', 'bois', 'maison', 'pierre', 'maison', 'grenier', 'tour', 'maison', 'champ', 'place', 'sacre', 'maison', 'marche', 'maison', 'tour', 'atelier', 'maison', 'champ', 'caserne', 'maison', 'fete', 'maison', 'tour', 'grand', 'maison', 'atelier', 'maison', 'champ', 'tour', 'maison'];
const ARMY = [1, 3, 4, 6, 7, 8], near2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const HOLD = { maison: 110, champ: 70, bois: 90, pierre: 110, grenier: 120, chef: 200, place: 90, sacre: 180, savoir: 150, marche: 130, atelier: 120, fete: 140, tour: 260, caserne: 240, grand: 520 }; // solidité des bâtiments
const area = (id, x, z, a, v) => { const [w, d, i, j] = footprint(id, v), c = Math.cos(a), s = Math.sin(a); return { x: x + i * c + j * s, z: z - i * s + j * c, w, d, a }; };
const corners = r => { const c = Math.cos(r.a), s = Math.sin(r.a), o = []; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) o.push([r.x + i * r.w * c + j * r.d * s, r.z - i * r.w * s + j * r.d * c]); return o; };

// w : la guerre en cours ; o : { march(E, L, cible), taken(E), lost(), broke(b), before() }
export class Empires {
  constructor(w, o) { this.w = w; Object.assign(this, o); this.list = []; this.home = { pad: true, home: true, own: false, x: 0, z: 2, h: FLAT, ry: 0, hp: 1, max: 1, hit: -99 }; this.age = -1; this.siege = 0; }
  get alive() { return this.list.filter(e => !e.seat.own); }
  get towns() { return this.list.filter(e => e.seat.own).length; }
  get seats() { return this.list.map(e => e.seat); }
  reset() { for (const e of this.list) { for (const b of e.b) this.unface(b), removePad(b.pad); } this.list = []; this.age = -1; this.siege = 0; this.home.hp = this.home.max = 1; this.home.hit = -99; }

  /* ----- naissance ----- */
  spot(r) { // le meilleur plateau, loin de vous et des autres
    let best = null; for (let q = 0; q < 420 * geo.size; q++) { const a = r() * 6.283, d = [0, 900 + r() * 420, 1500 + r() * 1700, 2000 + r() * 2900][geo.size] * geo.reach, x = Math.cos(a) * d, z = Math.sin(a) * d, gap = Math.min(...this.seats.map(s => Math.hypot(s.x - x, s.z - z)), 1500 * geo.size); if (Math.max(Math.abs(x), Math.abs(z)) > HALF - 230 || gap < [0, 620, 950, 1300][geo.size] * geo.reach) continue; const h = height(x, z); if (h < 2 || h > 60) continue; let ok = 0; for (let k = 0; k < 48; k++) { const R = 12 + (k % 4) * 21, u = k * 0.7854 + (k >> 3), y = height(x + Math.cos(u) * R, z + Math.sin(u) * R), y2 = height(x + Math.cos(u) * R + 7, z + Math.sin(u) * R + 5); if (y > 1.8 && Math.abs(y - h) < 9 && Math.abs(y - y2) < 2.2) ok++; else if (k < 1) ok -= 20; } const score = ok + gap / 200 / geo.size * (geo.size > 1 ? 1.5 : 1); if (!best || score > best.score) best = { score, x: Math.round(x), z: Math.round(z) }; } return best;
  }
  found(n, age) { const seed = Math.floor(Math.random() * 1e6), r = rng(seed), L = CIVS.filter(c => c !== this.w.civ()); for (let i = 0; i < Math.min(most(geo.size), n); i++) { const p = this.spot(r); if (!p) break; const civ = L.splice(Math.floor(r() * L.length), 1)[0], e = this.make({ civ, x: p.x, z: p.z, seed: seed + i * 17, age, t: ERA[age] * 60, luck: 0.92 + r() * 0.18, next: (rule.peace + i * rule.war * 0.5) * 60 }); this.build(e, 'chef', true); this.rise(e, true); for (let k = 0; k < Math.ceil(ARMY[age] / 2); k++) this.levy(e); } }
  make(o) { const e = { train: 60, wave: 0, b: [], ...o }; e.ry = Math.atan2(-e.x, -e.z); e.look = rng(e.seed + 5); e.seat = { pad: true, empire: e, own: false, x: e.x, z: e.z, h: height(e.x, e.z), ry: e.ry, hp: 1, max: 1, lvl: 5, hit: -99 }; this.size(e); e.seat.hp = e.seat.max; this.list.push(e); return e; }
  size(e) { const m = Math.round((800 + 350 * e.age) * rule.foe), k = e.seat.hp / e.seat.max; e.seat.max = m; e.seat.hp = m * k; }
  state(e) { return stateOf(e.civ, e.age); }
  name(e) { return e.age ? townName(0, this.state(e)) : `Clan des ${CIV[e.civ].name.slice(4)}`; }

  /* ----- la ville ----- */
  want(e) { return e.seat.own ? 0 : Math.min(FULL, Math.floor(5 + e.t / 60 * 0.62 * rule.pace)); }
  rise(e, quiet) { let made = 0; while (e.b.length - 1 < this.want(e) && e.b.length <= PLAN.length) { if (!this.build(e, PLAN[e.b.length - 1], quiet)) break; if (++made && !quiet) break; } this.fence(e, quiet); return made; }
  build(e, id, quiet) {
    const v = Math.floor(e.look() * 12); for (let i = id === 'chef' ? 0 : 3; i < 900; i++) { const g = i * 2.4, R = 5.2 * Math.sqrt(i), x = Math.round((e.x + Math.cos(g) * R) * 10) / 10, z = Math.round((e.z + Math.sin(g) * R) * 10) / 10, face = i ? Math.atan2(e.x - x, e.z - z) : e.ry, a = +(e.ry + Math.round((face - e.ry) / (Math.PI / 2)) * Math.PI / 2).toFixed(3), r = area(id, x, z, a, v), q = { ...r, w: r.w + 1.6, d: r.d + 1.6 }; if (R > 105) break; if (id !== 'chef' && Math.abs((x - e.x) * Math.cos(e.ry) - (z - e.z) * Math.sin(e.ry)) < Math.hypot(r.w, r.d) * 0.75 + 2.5 && (x - e.x) * Math.sin(e.ry) + (z - e.z) * Math.cos(e.ry) > 0) continue; // l'allée devant le palais reste libre
      if (e.b.some(b => hit(q, b.r))) continue; const H = corners(r).map(p => height(...p)), lo = Math.min(...H), hi = Math.max(...H); if (id !== 'chef' && (lo < 1.6 || hi - lo > 5) || this.w.placed().some(b => hit(q, b.r)) || this.w.camps.some(c => Math.hypot(c.x - x, c.z - z) < 44)) continue; return this.put(e, id, x, z, a, v, H.reduce((p, c) => p + c) / 9, quiet); }
    return null;
  }
  put(e, id, x, z, a, v, h, quiet) { const r = area(id, x, z, a, v), b = { id, x, z, a, v, r: { ...r, h }, pad: { ...r, h }, m: null, em: [], look: '', born: quiet ? 0 : this.w.t }; addPad(b.pad); e.b.push(b); if (id === 'chef') e.seat.h = h; this.w.stale(); if (!quiet) { this.w.cleared(x, z, Math.hypot(r.w, r.d) + 12); for (let j = 0; j < 8; j++) this.w.puff(x + Math.cos(j) * r.w, h + 0.6, z + Math.sin(j) * r.d, 3); } return b; }
  unface(b) { if (b.m) { this.w.scene.remove(b.m); b.m = null; b.em = []; b.look = ''; } }

  /* ----- les remparts : un anneau autour de la ville, ouvert de deux portes ----- */
  fence(e, quiet) {
    if (e.fenced || e.age < rule.wall || e.b.length < 9) return; e.fenced = true; const R = 172, n = 18,  P = [], W = this.w.walls; for (let i = 0; i < n; i++) { const a = e.ry + (i + 0.5) / n * 6.283; P.push([+(e.x + Math.sin(a) * R).toFixed(1), +(e.z + Math.cos(a) * R).toFixed(1)]); }
    for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.round(l / 9), at = q => [+(a[0] + (b[0] - a[0]) * q / m).toFixed(1), +(a[1] + (b[1] - a[1]) * q / m).toFixed(1)], ok = q => { const A = at(q), B = at(q + 1), h = height(...A), k = height(...B); return h > -5 && k > -5 && Math.abs(h - k) < 7 && Math.max(Math.abs(B[0]), Math.abs(B[1])) < HALF - 30 && !this.w.placed().some(b => hit(segRect(A, B, 4), b.r)) && !e.b.some(b => hit(segRect(A, B, 3), b.r)) && !this.w.camps.some(c => Math.hypot(c.x - A[0], c.z - A[1]) < 30); }; let from = -1; for (let q = 0; q <= m; q++) { const good = q < m && ok(q); if (good && from < 0) from = q; if (!good && from >= 0) { const A = at(from), B = at(q), L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L > 6) W.add(A, B, e, (i === 0 || i === n / 2) && L > 20 ? [L / 2] : []); from = -1; } } }
    if (!quiet) for (const w of W.list) if (w.side === e) { const x = (w.a[0] + w.b[0]) / 2, z = (w.a[1] + w.b[1]) / 2; this.w.cleared(x, z, w.L / 2 + 6); }
  }
  // hors des combats, on relève un pan tombé de temps en temps
  mason(e, dt) { if (!e.fenced || (e.mend = (e.mend || 0) + dt) < 90) return; e.mend = 0; const p = this.w.walls.list.filter(w => w.side === e).flatMap(w => w.p).find(p => p.own && this.w.t - p.hit > 120); if (p && !this.w.mine.some(s => near2(s, e.seat) < 220)) this.w.walls.mend([p]); }

  /* ----- l'armée ----- */
  troops(e) { return this.w.squads.filter(s => s.emp === e); }
  room(e) { return clamp(Math.round((ARMY[e.age] + e.wave / 3) * rule.host), 1, 12); } // de plus en plus nombreux à chaque vague
  levy(e, kind, hp = 1) { const K = kindsOf(this.state(e)), H = this.troops(e), i = H.length, k = K.includes(kind) || (kind === 'siege' && e.age) ? kind : e.age && e.wave && H.filter(s => s.kind === 'siege').length < Math.floor(this.room(e) / 4) ? 'siege' : K[Math.floor(e.look() * K.length)], q = (i % 4 - 1.5) * 15, f = 28 + Math.floor(i / 4) * 13, s = Math.sin(e.ry), c = Math.cos(e.ry), x = e.x + q * c + f * s, z = e.z - q * s + f * c, u = this.w.spawn(k, x, z, e.civ, rule.foe * 0.95, e); u.home = [x, z]; u.ry = e.ry; u.hp = u.max * hp; this.w.form(u); return u; }
  // une vague : d'abord les faubourgs, puis la ville elle-même
  target(e, s) { const L = this.w.placed(), far = e.wave > 2; let best = null, bd = 1e9; for (const b of L) { const d = near2(b, s) + (b.id === 'champ' ? 40 : 0) - (this.siege && b.id === 'grand' ? 900 : 0); if (d < bd) { bd = d; best = b; } } if (best && (!far || bd < 60 || (this.siege && best.id === 'grand'))) return this.hold(best); return this.home; }
  hold(b) { if (!b.tgt) { const m = Math.round((HOLD[b.id] || 100) * (1 + 0.25 * this.w.age)); b.tgt = { pad: true, b, own: false, x: b.r.x, z: b.r.z, h: b.r.h, ry: b.a, hp: m, max: m, hit: -99 }; } return b.tgt; }
  launch(e, all) {
    const w = this.w, L = this.troops(e).filter(s => !s.army && !s.rout && s.hp > s.max * 0.6), n = all ? L.length : Math.max(1, Math.min(L.length, Math.ceil(this.room(e) * Math.min(1, 0.3 + e.wave * 0.17)))); if (!L.length) return false; e.next = 240; this.before(); e.wave++; e.next = rule.war * 60 * (0.6 + 0.4 * this.alive.length) * (0.85 + Math.random() * 0.3); const P = L.slice(0, n), t = this.target(e, e.seat); for (const s of P) { s.army = { go: true, t, raze: 0 }; w.setForm(s, 'colonne'); } this.march(e, P, t); return true;
  }
  order(s, mine, dt) { // les décisions d'une escouade d'empire, dix fois par seconde
    const w = this.w, e = s.emp, a = s.army, hurt = w.t - s.hit < 3; if (w.t - (s.formed ?? -9) > 5) w.setForm(s, s.mark?.kind === 'monte' && canSquare(s.kind, s.st) ? 'carre' : s.mark || !s.path.length || (a && near2(a.t, s) < 150) ? 'ligne' : 'colonne'); let foe = null, fd = 1e9; for (const m of mine) { const d = near2(m, s); if (d < fd) { fd = d; foe = m; } }
    if (!a) { s.mark = foe && near2(foe, e.seat) < 125 && fd < 130 ? foe : null; if (!s.mark && !s.path.length) { if (Math.hypot(s.x - s.home[0], s.z - s.home[1]) > 6) s.path = near2(s, e.seat) > 140 ? w.path(s, s.home) : [s.home]; else s.ry = e.ry; } if (!s.mark && w.t - s.hit > 8 && s.hp < s.max && near2(s, e.seat) < 90) { s.hp = Math.min(s.max, s.hp + s.max * 0.02 * dt); w.refill(s); } return; }
    if (a.go && (s.hp < s.max * (e.wave > 2 ? 0.12 : 0.28) || (a.raze >= 2 && e.wave < 3))) { a.go = false; s.path = []; s.mark = null; }
    if (!a.go) { s.mark = foe && fd < 14 && hurt ? foe : null; if (!s.mark && !s.path.length) { if (near2(s, e.seat) < 75) { s.army = null; return; } s.path = w.path(s, s.home); } return; }
    if (a.t.b && !w.placed().includes(a.t.b)) { a.raze++; a.t = this.target(e, s); s.path = []; }
    if (foe && fd < (s.st.siege ? 18 : Math.max(34, s.st.r + 4, hurt ? 70 : 0))) { if (s.mark !== foe) s.path = []; s.mark = foe; return; } const d = near2(a.t, s); if (s.st.siege && e.breach && !e.breach.own && !e.breach.wall.gone && near2(e.breach, s) < s.st.r + 45) { if (s.mark !== e.breach) s.path = []; s.mark = e.breach; return; } // les engins ouvrent la brèche
    if (d < 85) { if (s.mark !== a.t) s.path = []; s.mark = a.t; } else { s.mark = null; if (!s.path.length) s.path = w.path(s, [a.t.x + Math.sin(a.t.ry) * 26, a.t.z + Math.cos(a.t.ry) * 26]); }
  }

  /* ----- le temps ----- */
  think(dt) {
    const w = this.w, A = w.age, H = this.home, mine = w.mine; if (A !== this.age) { const m = 520 + 230 * A, k = H.hp / H.max; H.max = m; H.hp = m * k; this.age = A; for (const b of w.placed()) b.tgt = null; for (const e of this.list) if (e.seat.own && e.age !== A) e.age = Math.max(A, 1); }
    const foes = w.squads.filter(s => s.foe), in62 = foes.filter(s => Math.hypot(s.x, s.z) < 62); if (in62.length) { const p = Math.min(1.8, (2 + 0.9 * A) / in62.length); for (const s of in62) { w.damage(s, p * dt, null); if (Math.random() < dt) w.fire([Math.sign(s.x) * 30, FLAT + 7, s.z > 0 ? 20 : -20], s, 0); } } // la vieille ville se défend
    if (w.t - H.hit > 20 && H.hp < H.max) H.hp = Math.min(H.max, H.hp + H.max * 0.006 * dt); for (const b of w.placed()) if (b.tgt && b.tgt.hp < b.tgt.max && w.t - b.tgt.hit > 15) b.tgt.hp = Math.min(b.tgt.max, b.tgt.hp + b.tgt.max * 0.02 * dt);
    for (const e of this.alive) {
      e.t += dt; const S = e.seat, m = e.t / 60 * rule.pace * e.luck; if (e.age < LAST && m > ERA[e.age + 1] && e.age <= A && near2(mine[0] || H, S) > 200) this.advance(e); if ((e.grow = (e.grow || 0) + dt) > 4) { e.grow = 0; this.rise(e); } this.mason(e, dt);
      if (this.troops(e).length < this.room(e) && e.b.some(b => b.id === 'caserne') && (e.train -= dt) <= 0) { e.train = rule.levy; this.levy(e); }
      if (A > 0 && !foes.some(s => s.army?.go)) { e.next -= dt; if (e.next <= 0 && !this.launch(e)) e.next = 40; } else if (!A && e.next > 300) e.next -= dt; // pas de guerre contre des chasseurs
      const near = mine.filter(s => near2(s, S) < 130); if (near.length) { for (const [x, z, h, r, p] of [[S.x, S.z, S.h + 9, 40, 2.6 + 0.6 * e.age], ...e.b.filter(b => b.id === 'tour').map(b => [b.x, b.z, b.r.h + 7, 46, 2.4])]) { let t = null, d = r; for (const s of near) { const q = Math.hypot(s.x - x, s.z - z); if (q < d) { d = q; t = s; } } if (t) { w.damage(t, p * rule.foe * dt, S); if (Math.random() < dt * 1.2) w.fire([x, h, z], t, 0); } } } else if (S.hp < S.max && w.t - S.hit > 25) S.hp = Math.min(S.max, S.hp + S.max * 0.008 * dt);
    }
  }
  advance(e) { e.age++; this.size(e); this.w.walls.resize(); this.fence(e); for (const s of this.troops(e)) this.w.form(s); if (this.w.age) this.w.say(`${CIV[e.civ].name} changent d’époque`); this.w.changed(); }
  // une cible de pierre vient de tomber
  fall(q) { if (q.home) { q.hp = 0; this.lost(); } else if (q.b) { q.own = true; this.broke(q.b); } else { const e = q.empire; q.own = true; q.hp = 0; for (const w of this.w.walls.list) if (w.side === e) w.side = null; this.w.walls.resize(); this.w.walls.touch(1); e.age = Math.max(1, e.age); for (const s of this.troops(e)) this.w.squads.splice(this.w.squads.indexOf(s), 1); for (let j = 0; j < 30; j++) this.w.puff(q.x + Math.cos(j * 0.9) * (4 + j), q.h + 1 + (j % 3) * 2, q.z + Math.sin(j * 0.9) * (4 + j), 5); for (const s of this.w.squads) if (s.order?.t === q) { s.order = null; s.mark = null; } this.taken(e); } }
  // la merveille s'élève : tout le monde veut l'abattre
  rally() { this.siege = 1; for (const [i, e] of this.alive.entries()) e.next = Math.min(e.next, 40 + i * 50); }

  /* ----- affichage ----- */
  show(x, z, d, t) {
    let made = 0; for (const e of this.list) {
      const q = Math.hypot(e.x - x, e.z - z); if (q > 2300 + d * 1.6) { if (e.b[0]?.m) { for (const b of e.b) this.unface(b); this.w.lit(); } continue; } if (q > 1500 + d * 1.2) continue; const s = this.state(e);
      for (const b of e.b) { if (b.look !== s && made < 2) { made++; const g = model(b.id, s, b.v); if (!b.m) { b.m = new T.Mesh(g.g, this.w.mat); b.m.castShadow = b.m.receiveShadow = true; b.m.position.set(b.x, b.r.h, b.z); b.m.rotation.y = b.a; this.w.scene.add(b.m); } else b.m.geometry = g.g; b.m.updateMatrixWorld(); b.look = s; b.em = g.em.map(k => { const v = new T.Vector3(k.x, k.y, k.z).applyMatrix4(b.m.matrixWorld); return { type: k.type, x: v.x, y: v.y, z: v.z, s: k.s, acc: Math.random() }; }); this.w.lit(); } if (b.m && b.born) { const k = Math.min(1, (this.w.t - b.born) / 1.2); b.m.scale.y = Math.max(0.02, k); if (k >= 1) b.born = 0; } }
      if (q < 260 + d * 0.4 && d < 330 && e.b.length > 2) { const L = e.folk?.s === s ? e.folk : (e.folk = { s, o: { ...outfit(e.civ, e.age, 'pied', ''), items: [], sleeve: true } }), N = Math.min(16, e.b.length); for (let i = 0; i < N; i++) { const A = e.b[i % e.b.length], B = e.b[(i * 5 + 3) % e.b.length]; if (A === B) continue; const f = (b, u) => { const w = b.r.d + 2.4; return u ? b.x + Math.sin(b.a) * w : b.z + Math.cos(b.a) * w; }, p = [f(A, 1), f(A, 0)], r = [f(B, 1), f(B, 0)], D = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, T0 = (t * 2.2 + i * 31) % (D * 2), k = T0 < D ? T0 / D : 2 - T0 / D, X = p[0] + (r[0] - p[0]) * k, Z = p[1] + (r[1] - p[1]) * k; if (e.b.some(b => { const c = Math.cos(b.r.a), o = Math.sin(b.r.a), u = X - b.r.x, w = Z - b.r.z; return Math.abs(u * c - w * o) < b.r.w && Math.abs(u * o + w * c) < b.r.d; })) continue; this.w.crowd.man(L.o, i, X, this.w.ground(X, Z), Z, Math.atan2(r[0] - p[0], r[1] - p[1]) + (T0 < D ? 0 : Math.PI), 1, t); } }
    }
  }
  get em() { return this.list.flatMap(e => e.b.flatMap(b => b.em)); }
  // le joueur peut-il bâtir ici ?
  blocks(x, z, r = 0) { return this.list.some(e => (e.seat.own ? e.b.some(b => Math.hypot(b.r.x - x, b.r.z - z) < Math.hypot(b.r.w, b.r.d) + r) : Math.hypot(e.x - x, e.z - z) < 196 + r)); }

  /* ----- sauvegarde ----- */
  save() { return this.list.map(e => ({ c: e.civ, x: e.x, z: e.z, s: e.seed, a: e.age, t: Math.round(e.t), l: +e.luck.toFixed(3), n: Math.round(this.troops(e).some(s => s.army?.go) ? 60 : e.next), w: e.wave, o: e.seat.own ? 1 : 0, h: +(e.seat.hp / e.seat.max).toFixed(3), b: e.b.map(b => [b.id, b.x, b.z, b.a, b.v, +b.r.h.toFixed(2)]), m: e.seat.own ? [] : this.w.walls.save(e), y: e.fenced ? 1 : 0, q: this.troops(e).map(s => [s.kind, +(s.hp / s.max).toFixed(2)]) })); }
  load(L, age) {
    if (typeof L === 'number') return this.found(L, age); for (const o of (Array.isArray(L) ? L : []).slice(0, RIVALS)) { if (!CIVS.includes(o.c)) continue; const e = this.make({ civ: o.c, x: +o.x, z: +o.z, seed: +o.s || 1, age: clamp(o.a | 0, 0, LAST), t: +o.t || 0, luck: +o.l || 1, next: +o.n || 300, wave: o.w | 0 }); for (const [id, x, z, a, v, h] of o.b || []) if (HOLD[id]) this.put(e, id, +x, +z, +a, +v, +h, true); e.fenced = !!o.y; e.seat.own = !!o.o; this.w.walls.load(o.m, e); e.seat.hp = e.seat.max * clamp(+o.h || 0, 0.02, 1); if (!e.seat.own) for (const [k, hp] of (o.q || []).slice(0, 12)) this.levy(e, k, clamp(+hp || 1, 0.05, 1)); }
  }
}
