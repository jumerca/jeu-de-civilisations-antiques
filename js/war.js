// Escarmouches : escouades, camps rivaux, combats et raids. Aucun bouton ici, seulement ce qui se passe sur le terrain.
import * as T from 'three';
import { Kit, rng } from './kit.js';
import { height, WATER, HALF, FLAT, addPad, removePad, geo, moved } from './world.js';
import { rule } from './rules.js';
import { Empires } from './empires.js';
import { DECK } from './build.js';
import { CIVS, ageOf } from './ages.js';
import { gift } from './gifts.js';
import { rival } from './tech.js';
import { KINDS, BEATS, TEAM, stat, outfit, Crowd, camp as drawCamp, campName, CAMP, kindsOf } from './troops.js';
import { Walls, RAID } from './walls.js';
import { FORMS, formOf, canSquare, shape, spin, array } from './orders.js';

const SINCE = [0, 0, 1, 1, 2, 2, 3, 3, 4, 5], DIST = [350, 440, 560, 680, 800, 930, 1050, 1170, 1290, 1400], LEVEL = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]; // les dix camps de la carte de quatre kilomètres
for (let i = 0; i < 20; i++) { SINCE.push([0, 1, 1, 2, 2, 3, 3, 4, 4, 5][i % 10]); DIST.push(i < 10 ? 1500 + i * 190 : 3300 + (i - 10) * 210); LEVEL.push([2, 2, 3, 3, 3, 4, 4, 5, 5, 5][i % 10]); }
const CAMPS = () => geo.size * 10;
const GUARD = [[], ['pied'], ['pied', 'tir'], ['pied', 'tir', 'monte'], ['pied', 'pied', 'tir', 'monte'], ['pied', 'monte', 'tir', 'monte']], FORCE = [0, 0.7, 0.85, 0.95, 1, 1.12];
export const MAX = 16, PER = 4, TRAIN = 12, NEAR = 110; // NEAR : soldats dessinés dans le détail
const ALL_KINDS = [...KINDS, 'siege'], RETREAT = 30, STEADY = 55;
const near2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/* ---------- chemins : grille grossière, ponts, gués lents ---------- */
let N = 256; const C = 16, cellOf = v => Math.max(0, Math.min(N - 1, Math.floor((v + HALF) / C))), mid = i => (i + 0.5) * C - HALF;
let land = new Float32Array(N * N), sea = new Float32Array(N * N), cost = land; // sea : pour ceux que l'eau n'arrête pas
// la grille suit la taille de la carte, et seuls les terrains touchés sont recalculés
function regrid(all) {
  const n = HALF * 2 / C; if (n !== N) { N = n; land = new Float32Array(N * N); sea = new Float32Array(N * N); moved.length = 0; return; } if (all || moved.length > 400) { land.fill(0); sea.fill(0); moved.length = 0; return; }
  for (const [x, z, r] of moved.splice(0)) for (let j = cellOf(z - r - C * 1.5); j <= cellOf(z + r + C * 1.5); j++) for (let i = cellOf(x - r - C * 1.5); i <= cellOf(x + r + C * 1.5); i++) land[j * N + i] = sea[j * N + i] = 0;
}
function costAt(i, j) {
  const k = j * N + i; if (cost[k]) return cost[k]; if (i < 2 || j < 2 || i > N - 3 || j > N - 3) return (cost[k] = 1e6); const x = mid(i), z = mid(j), h = height(x, z); let c = 1, s = 0; for (const [a, b] of [[C, 0], [0, C]]) s = Math.max(s, Math.abs(height(x + a, z + b) - h) / C);
  if (h < 1.3 && cost === sea) c += 0.15; else if (h < 1.3) c += h < -3.4 ? 16 : 6; else for (const [a, b] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) if (height(x + a, z + b) < 1.1) { c += 1.5; break; } c += s > 0.9 ? 40 : s > 0.5 ? 9 : s > 0.28 ? 2 : 0; if (Math.abs(x) < 46 && z > -42 && z < 24) c += 3; return (cost[k] = c);
}
let fence = null; // les remparts, quand il y en a
const clearLine = (a, b, by) => { if (fence?.list.length && fence.shut(a[0], a[1], b[0], b[1], by)) return false; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 7); for (let i = 1; i < n; i++) if (costAt(cellOf(a[0] + (b[0] - a[0]) * i / n), cellOf(a[1] + (b[1] - a[1]) * i / n)) > 2.6) return false; return true; };
// by : à qui sont ceux qui marchent (null : au joueur, un empire, RAID pour les pillards) ; sans rien, tout le monde ouvre ses portes
export function route(from, to, links, ford, by) {
  regrid();
  cost = ford ? sea : land; const F = fence?.list.length ? fence : null, E = F?.edges(C, N, HALF);
  if (clearLine(from, to, by)) return [to]; const S = cellOf(from[1]) * N + cellOf(from[0]), G = cellOf(to[1]) * N + cellOf(to[0]), gi = G % N, gj = (G / N) | 0, best = new Map(), prev = new Map(), heap = [], jump = new Map(), shut = new Set();
  // les mailles d'où l'on voit un point sans buter sur un mur
  const seen = (p, max) => { const I = cellOf(p[0]), J = cellOf(p[1]), L = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const i = I + a, j = J + b; if (i >= 0 && j >= 0 && i < N && j < N && costAt(i, j) < 1e5 && !F.shut(p[0], p[1], mid(i), mid(j), by)) L.push([Math.hypot(mid(i) - p[0], mid(j) - p[1]) / C, j * N + i]); } return L.sort((a, b) => a[0] - b[0]).slice(0, max); };
  for (const [a, b] of links) for (const [p, q] of [[a, b], [b, a]]) { const k = cellOf(p[1]) * N + cellOf(p[0]); if (!jump.has(k)) jump.set(k, []); jump.get(k).push([cellOf(q[1]) * N + cellOf(q[0]), p, q]); }
  if (F) for (const [a, b] of F.doors(by)) { const A = seen(a, 3), B = seen(b, 3); for (const [P, Q, p, q] of [[A, B, a, b], [B, A, b, a]]) for (const [, k] of P) for (const [, g] of Q) { if (!jump.has(k)) jump.set(k, []); jump.get(k).push([g, p, q]); } }
  const push = (f, k) => { let i = heap.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t[1]; };
  const near = F ? seen(from, 9) : [], goals = new Set(F ? seen(to, 9).map(q => q[1]) : []); if (!near.length) near.push([0, S]); if (!goals.size) goals.add(G); let end = G; for (const [d, k] of near) { best.set(k, d); push(d, k); } const roots = new Set(near.map(q => q[1]));
  let n = 0; while (heap.length && n++ < 40000 * geo.size) {
    const k = pop(); if (goals.has(k)) { end = k; break; } if (shut.has(k)) continue; shut.add(k); const i = k % N, j = (k / N) | 0, g = best.get(k);
    const go = (q, c, via) => { const d = g + c; if (d < (best.get(q) ?? 1e9)) { best.set(q, d); prev.set(q, [k, via]); push(d + Math.hypot(q % N - gi, ((q / N) | 0) - gj) * (geo.size > 1 ? 1.25 : 1), q); } };
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { const I = i + a, J = j + b; if (I >= 0 && J >= 0 && I < N && J < N) { let c = costAt(I, J) * (a && b ? 1.414 : 1); if (E?.size) for (const p of E.get(k * 9 + (a + 1) * 3 + b + 1) || []) c += F.toll(p, by); go(J * N + I, c); } }
    for (const [q, p, r] of jump.get(k) || []) go(q, Math.hypot(r[0] - p[0], r[1] - p[1]) / C, [p, r]);
  }
  if (!prev.has(end) && !roots.has(end)) return [to]; const P = [[...to]]; if (F) P.push([mid(end % N), mid((end / N) | 0)]); for (let k = end; !roots.has(k) && prev.has(k);) { const [q, via] = prev.get(k); if (via) P.push([...via[1], 1], [...via[0], 1]); else P.push([mid(q % N), mid((q / N) | 0)]); k = q; } P.reverse();
  const out = []; let at = from, i = 0; while (i < P.length) { if (P[i][2]) { out.push(P[i]); at = P[i++]; continue; } let j = i; for (let q = Math.min(P.length - 1, i + 40); q > i; q--) { if (P.slice(i, q).some(p => p[2])) continue; if (clearLine(at, P[q], by)) { j = q; break; } } out.push(P[j]); at = P[j]; i = j + 1; } return out;
}

export class War {
  constructor(o) { Object.assign(this, o); this.crowd = new Crowd(this.scene, this.mat, 230); this.squads = []; this.camps = []; this.queue = []; this.shots = []; this.falls = []; this.raids = true; this.nextRaid = 300; this.t = 0; this.ids = 1; this.sel = new Set(); this.beat = 0; this.rings = []; this.walls = fence = new Walls(this.scene, this.mat, { age: s => (s ? s.age : this.age), civ: s => (s ? s.civ : this.civ()) }); this.emp = new Empires(this, o.empires); }
  ageFor(s) { return s?.emp ? s.emp.age : this.age; }
  // ceux qui partent ensemble pour loin suivent la même route : un seul calcul
  path(s, to) {
    const by = this.camp(s), l = Math.hypot(to[0] - s.x, to[1] - s.z); if (l < 500) return route([s.x, s.z], to, this.links(), s.wade, by); this.trails = (this.trails || []).filter(q => this.t - q.t < 2 && q.t <= this.t);
    for (const q of this.trails) if (q.by === by && q.wade === s.wade && q.P.length > 1 && Math.hypot(q.a[0] - s.x, q.a[1] - s.z) < 110 && Math.hypot(q.b[0] - to[0], q.b[1] - to[1]) < 90 && clearLine([s.x, s.z], q.P[0], by) && clearLine(q.P.at(-2), to, by)) return [...q.P.slice(0, -1), to];
    const P = route([s.x, s.z], to, this.links(), s.wade, by); this.trails.push({ t: this.t, by, wade: s.wade, a: [s.x, s.z], b: to, P }); return P.slice();
  }
  camp(s) { return s.emp || (s.foe ? RAID : null); } // à qui obéissent les portes
  cut(s, m) { return this.walls.between(s.x, s.z, m.x, m.z, this.camp(s)); } // le pan de mur qui sépare deux escouades
  get all() { return [...this.camps, ...this.emp.seats]; }
  get age() { return ageOf(this.state()); }
  sees() { return true; }
  holed() {}
  get mine() { return this.squads.filter(s => !s.foe); }
  civOfCamp(c) { const L = CIVS.filter(k => k !== this.civ()); return L[c.who % L.length]; }
  barracks() { return this.placed().filter(b => b.id === 'caserne'); }
  room() { return Math.min(MAX, this.barracks().length * PER) - this.mine.length - this.queue.length; }
  links() { const L = [[[0, 27.5], [0, 53.5]]]; for (const r of this.roads()) if (r.g?.wet) L.push([r.a, r.b]); return L; }
  ground(x, z) { const s = this.surface(x, z), h = height(x, z); if (Math.abs(x) < 2.6 && z > 28 && z < 53) return s; return this.nearRoad(x, z, 2.7) ? Math.max(h, DECK + 0.13) : Math.max(h, WATER - 0.85); }
  stale(all) { regrid(all); }
  gifts(s) { return s?.emp ? rival(s.emp.civ, s.emp.age) : s?.foe ? gift(this.state(), s.foe) : gift(this.state()); } // un empire et le joueur ont leurs technologies, pas les pillards
  tune() { for (const s of this.mine) { const k = s.hp / s.max; s.st = this.stat(s); s.max = s.st.hp * s.force; s.hp = s.max * k; } }
  stat(s) { return stat(s.kind, this.ageFor(s), s.foe || this.civ(), this.gifts(s)); }
  get drill() { return TRAIN * (this.gifts().train || 1); }

  /* ----- camps ----- */
  reset() { this.walls.clear(); this.emp.reset(); for (const c of this.camps) this.raze(c); this.camps = []; this.squads = []; this.queue = []; this.shots = []; this.falls = []; this.sel.clear(); this.nextRaid = rule.first; this.raids = true; this.kills = this.losses = 0; this.stale(true); }
  raze(c) { this.hide(c); removePad(c.pad); }
  hide(c) { if (c.m) { this.scene.remove(c.m); c.m.geometry.dispose(); c.m = null; c.em = []; c.look = ''; } }
  place(x, z, i, own, quiet) {
    let h = 0; for (let j = 0; j < 9; j++) h += height(x + (j % 3 - 1) * 12, z + (Math.floor(j / 3) - 1) * 12) / 9; const c = { x, z, i, who: i * 4, lvl: LEVEL[i], own: !!own, h, ry: Math.atan2(-x, 45 - z), em: [], look: '', guards: 0, back: 0, pad: { x, z, w: CAMP.pad, d: CAMP.pad, a: 0, h } }; c.max = c.hp = 130 + 55 * c.lvl; addPad(c.pad); this.camps.push(c); this.stale(); if (!quiet) this.cleared(x, z, 40); return c;
  }
  site(i) { // un plateau sec, loin des villes
    for (let tol = 0; tol < 4; tol++) { const r = rng(911 + i * 77 + tol + geo.seed * 1009); for (let q = 0; q < 700; q++) { const a = r() * 6.283, d = DIST[i] * geo.reach * (0.86 + r() * 0.3 + tol * 0.1 * r()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) > HALF - 160 || Math.abs(z) > HALF - 160 || this.camps.some(c => Math.hypot(c.x - x, c.z - z) < 260 * geo.reach) || this.emp.seats.some(s => Math.hypot(s.x - x, s.z - z) < 300) || this.towns().some(t => Math.hypot(t.x - x, t.z - z) < 270) || this.placed().some(b => Math.hypot(b.x - x, b.z - z) < 120)) continue; let lo = 99, hi = -99; for (let k = 0; k < 17; k++) { const u = k ? (k > 8 ? 27 : 15) : 0, h = height(x + Math.cos(k * 0.785) * u, z + Math.sin(k * 0.785) * u); lo = Math.min(lo, h); hi = Math.max(hi, h); if (lo < 1.9 || hi - lo > 2.4 + tol * 1.6) break; } if (lo < 1.9 || hi - lo > 2.4 + tol * 1.6 || this.nearRoad(x, z, 30)) continue; return [Math.round(x), Math.round(z)]; } } return null;
  }
  // de nouveaux camps apparaissent à chaque époque
  grow(quiet) { let n = 0; for (let i = 0; i < CAMPS(); i++) if (SINCE[i] <= this.age && !this.camps.some(c => c.i === i)) { const p = this.site(i); if (p) { this.place(p[0], p[1], i, 0, quiet); n++; } } for (const c of this.camps) if (!c.own) { c.hp = c.max; } this.squads = this.squads.filter(s => !s.foe || s.emp); for (const c of this.camps) c.guards = 0; return n; }
  garrison(c) { return this.age ? GUARD[c.lvl].length : 1; }
  title(c) { return c.home ? 'Votre cité' : c.empire ? this.emp.name(c.empire) : c.own ? 'Avant-poste conquis' : campName(this.civOfCamp(c), this.age, c.i); }
  guard(c) { GUARD[c.lvl].slice(0, this.age ? 9 : 1).forEach((k, i, L) => { if (this.age === 0 && k === 'monte') k = 'tir'; const q = (i - (L.length - 1) / 2) * 11, s = Math.sin(c.ry), o = Math.cos(c.ry), z = 23 + (i % 2) * 5, sq = this.spawn(k, c.x + q * o + z * s, c.z - q * s + z * o, this.civOfCamp(c), FORCE[c.lvl] * rule.foe); sq.camp = c; sq.home = [sq.x, sq.z]; sq.ry = c.ry; }); c.guards = 1; }
  blocks(x, z, r = 0) { return this.camps.some(c => Math.hypot(c.x - x, c.z - z) < (c.own ? 24 : 80) + r) || this.emp.blocks(x, z, r); }
  posts() { return this.camps.filter(c => c.own).length; }

  /* ----- escouades ----- */
  spawn(kind, x, z, foe, force = 1, emp = null) { const st = this.stat({ kind, foe, emp }), s = { id: this.ids++, kind, emp, foe: foe || '', x, z, ry: 0, path: [], order: null, hp: st.hp * force, max: st.hp * force, force, xp: 0, men: [], hit: -9, t: Math.random() * 9, form: 'ligne', mo: 100 }; this.form(s); this.squads.push(s); return s; }
  form(s) { const A = this.ageFor(s), st = s.st = this.stat(s), k = s.hp / s.max; s.wade = !!this.gifts(s).ford; s.max = st.hp * s.force; s.hp = s.max * k; s.look = outfit(s.foe || this.civ(), A, s.kind, s.foe); if (s.form === 'carre' && !canSquare(s.kind, st)) s.form = 'ligne'; s.men = []; const n = Math.ceil(st.n * k); for (let i = 0; i < n; i++) { const [a, b] = this.slot(s, i, n); s.men.push({ i, v: i, x: a, z: b, ry: s.ry, cd: Math.random() * (st.vol ? 0.5 : 2.2) }); } }
  setForm(s, f) { if (!FORMS[f] || s.form === f || (f === 'carre' && !canSquare(s.kind, s.st))) return false; s.form = f; s.formed = this.t; return true; }
  slot(s, i, n = s.men.length) { const L = shape(s.st, s.form, Math.max(1, n)), p = L[i % L.length], j = s.st.n > 4 ? Math.sin(i * 7.3) * 0.1 : 0, [x, z] = spin((p[0] + j) * (s.slim ?? 1), p[1], s.ry); return [s.x + x, s.z + z, p[2]]; }
  train(kind) { this.queue.push({ kind, left: this.drill }); }
  // un groupe arrive en ordre de bataille, tourné vers l'endroit visé
  send(list, x, z, look) { list = list.filter(s => !s.rout); if (!list.length) return; const L = this.links(), cx = list.reduce((a, s) => a + s.x, 0) / list.length, cz = list.reduce((a, s) => a + s.z, 0) / list.length, face = look ?? (Math.hypot(x - cx, z - cz) > 18 ? Math.atan2(x - cx, z - cz) : list[0].ry), A = array(list.map(s => s.kind)); list.forEach((s, i) => { let p = [x, z]; for (const k of [1, 0.65, 0.35]) { const [a, b] = spin(A[i][0] * k, A[i][1] * k, face); if (height(x + a, z + b) > 0.9) { p = [x + a, z + b]; break; } } s.order = { type: 'move', face, to: p }; s.mark = s.wall = null; s.turn = null; const c = this.all.find(c => near2(c, s) < 17); s.path = c ? [this.gate(c, 23), ...route(this.gate(c, 23), p, L, s.wade, null)] : this.path(s, p); }); }
  gate(c, r, s) { const a = c.ry + (s ? ((s.id * 3) % 7 - 3) * 0.3 : 0); return [c.x + Math.sin(a) * r, c.z + Math.cos(a) * r]; } // chacun arrive un peu de côté
  strike(list, t) { for (const s of list) { if (s.rout) continue; s.turn = null; s.order = { type: 'hit', t }; s.mark = s.wall = null; s.path = []; s.plan = -9; } }
  haven(s) { let b = null; for (const q of this.barracks()) if (!b || near2(q, s) < near2(b, s)) b = q; return b; }
  recall(list) { const G = new Map(); for (const s of list) { const b = this.haven(s); if (!G.has(b)) G.set(b, []); G.get(b).push(s); } for (const [b, L] of G) { if (!b) { this.send(L, 0, 22, Math.PI); continue; } const back = Math.max(17, 11 + Math.ceil(L.length / 5) * 7); this.send(L, b.x + Math.sin(b.a) * back, b.z + Math.cos(b.a) * back, b.a); } }
  safe(s) { return this.barracks().some(b => near2(b, s) < 42) || this.all.some(c => c.own && near2(c, s) < 42); }
  damage(q, n, from) {
    if (q.pad) { if (q.own) return; const E = q.wall ? q.wall.side : q.empire; n /= (E ? rival(E.civ, E.age) : q.home || q.b || q.wall ? this.gifts() : {}).fort || 1; q.hp -= n; if (q.home || q.b || (q.wall && !q.wall.side)) { if (this.t - q.hit > 25) this.under?.(q); } q.hit = this.t; if (Math.random() < 0.05) this.puff(q.x, q.h + 3, q.z, 3); if (q.hp <= 0) this.fall(q); return; }
    q.hp -= n; q.hit = this.t; q.by = from; if (q.kind !== 'siege') q.mo -= n / q.max * 78 * formOf(q).mo * (from?.st?.gun ? 1.3 : 1) * (1 - 0.13 * q.xp) * (this.home(q) ? 0.65 : 1); const alive = Math.max(0, Math.ceil(q.st.n * q.hp / q.max));
    // ceux de derrière bouchent les trous
    while (q.men.length > alive) { const j = Math.floor(Math.random() ** 1.6 * q.men.length), m = q.men[j], last = q.men.pop(); if (last !== m) { last.i = j; q.men[j] = last; } if (this.falls.length < 150) this.falls.push({ m, look: q.look, t: 0 }); } if (q.hp <= 0) this.lose(q, from);
  }
  home(s) { return s.foe ? !!s.camp || (s.emp && !s.army && near2(s, s.emp.seat) < 130) : Math.hypot(s.x, s.z) < 95 || this.safe(s); } // chez soi, on tient mieux
  shake(q, n, r = 55) { for (const s of this.squads) if (s !== q && s.kind !== 'siege' && near2(s, q) < r) s.mo = Math.min(100, Math.max(0, s.mo + (!!s.foe === !!q.foe ? -n : n * 0.6))); } // la peur est contagieuse, la victoire aussi
  flee(s) {
    if (s.rout || s.camp || s.kind === 'siege') return; s.rout = true; s.order = null; s.mark = s.wall = null; s.fight = false; s.turn = null; this.shake(s, 9); if (s.army) s.army.go = false; if (s.raid) { s.raid.back = true; s.raid.left = 0; } if (s.form !== 'ligne') s.form = 'ligne'; const b = s.foe ? null : this.haven(s);
    s.path = this.path(s, s.emp ? s.home : s.raid ? [s.raid.c.x, s.raid.c.z] : b ? [b.x + Math.sin(b.a) * 15, b.z + Math.cos(b.a) * 15] : [0, 24]); if (s.foe) { if (this.t - (this.cheer ?? -99) > 12) { this.cheer = this.t; this.say('L’ennemi fuit !'); } } else this.say(`En déroute : ${this.name(s)}`);
  }
  nerve(s, foes, dt) { // le moral se perd au combat et revient au calme
    if (s.kind === 'siege') return; const calm = this.t - s.hit; if (calm > 4) s.mo = Math.min(100, s.mo + (this.home(s) ? 7 : 3.2) * dt); else if (!s.camp) { let a = 0, b = 0; for (const q of this.squads) if (!q.rout && near2(q, s) < 48) !!q.foe === !!s.foe ? a++ : b++; if (b > a * 1.8) s.mo -= (b / Math.max(1, a) - 1) * 0.9 * dt; }
    if (!s.rout && s.mo < RETREAT && calm < 4) this.flee(s); else if (s.rout && (s.mo > STEADY || (!s.path.length && calm > 6))) { s.rout = false; s.mo = Math.max(s.mo, 45); if (!s.foe) this.say(`Ralliés : ${this.name(s)}`); }
  }
  lose(q, from) { const i = this.squads.indexOf(q); if (i < 0) return; this.squads.splice(i, 1); this.shake(q, 11); this.sel.delete(q); if (from && !from.pad) { from.xp = Math.min(3, from.xp + (from.foe ? 0 : this.gifts().xp || 1)); } this[q.foe ? 'kills' : 'losses']++; if (!q.foe) this.say(`Escouade perdue : ${this.name(q)}`); else if (q.army && !this.squads.some(s => s.army?.go)) this.say('Attaque repoussée !'); else if (q.raid) { this.say('Raid repoussé !'); this.stolen(q, -1); } this.changed(); }
  breach(p) { p.hp = 0; p.own = true; this.walls.touch(); for (let j = 0; j < 16; j++) this.puff(p.x + p.wall.u[0] * (j % 8 - 3.5) * 1.3, p.h + 0.6 + (j % 3) * 1.4, p.z + p.wall.u[1] * (j % 8 - 3.5) * 1.3, 4); for (const s of this.squads) if (s.order?.t === p) { s.order = null; s.mark = null; } this.holed(p); }
  fall(c) {
    if (c.wall) return this.breach(c);
    if (c.home || c.b || c.empire) return this.emp.fall(c);
    c.own = true; c.hp = 0; c.look = ''; for (let j = 0; j < 26; j++) { const a = j * 0.9, r = 3 + (j % 5) * 3; this.puff(c.x + Math.cos(a) * r, c.h + 1 + (j % 3) * 2, c.z + Math.sin(a) * r, 5); } for (const s of this.squads) if (s.order?.t === c) { s.order = null; s.mark = null; } for (const s of this.squads.filter(s => s.camp === c)) this.squads.splice(this.squads.indexOf(s), 1); this.won(c); this.changed();
  }
  puff(x, y, z, s = 2.4) { this.smoke.add({ x, y, z, vx: (Math.random() - 0.5) * 3, vy: 1.4 + Math.random(), vz: (Math.random() - 0.5) * 3, dr: 1.4, l: 1.1 + Math.random() * 0.6, s0: s * 0.45, s1: s * 1.6, a: 0.55, tone: 1 }); }

  /* ----- raids ----- */
  raid() {
    const L = this.camps.filter(c => !c.own), B = this.placed(); if (!L.length || !B.length) return false; const t = B[Math.floor(Math.random() * B.length)]; L.sort((a, b) => near2(a, t) - near2(b, t)); const c = L[0], a = this.age, n = a > 2 ? 2 : 1, K = kindsOf(this.state());
    for (let i = 0; i < n; i++) { const s = this.spawn(K[Math.floor(Math.random() * K.length)], c.x + Math.sin(c.ry) * (30 + i * 14), c.z + Math.cos(c.ry) * (30 + i * 14), this.civOfCamp(c), (0.62 + 0.04 * a) * rule.foe); s.raid = { c, x: t.x + Math.sin(t.a) * 14 + i * 9, z: t.z + Math.cos(t.a) * 14, left: 14, back: false }; s.path = this.path(s, [s.raid.x, s.raid.z]); if (!i) this.alert(s, c); } return true;
  }

  /* ----- un pas de temps ----- */
  step(dt, view) {
    this.t += dt; this.beat += dt; if (this.beat > 0.12) { const d = this.beat; this.beat = 0; this.think(d); } for (const s of this.squads) this.move(s, dt); for (const f of this.falls) f.t += dt; this.falls = this.falls.filter(f => f.t < 7);
    for (const p of this.shots) p.t += dt; this.shots = this.shots.filter(p => { if (p.t < p.T) return true; if (p.boom) this.puff(p.b[0], p.b[1], p.b[2], 3.4); return false; }); this.show(view);
  }
  think(dt) {
    for (const q of this.queue.slice(0, Math.max(1, this.barracks().length))) if ((q.left -= dt) <= 0) { this.queue.splice(this.queue.indexOf(q), 1); const B = this.barracks(), b = B[this.mine.length % B.length]; if (!b) continue; const s = this.spawn(q.kind, b.x + Math.sin(b.a) * 11, b.z + Math.cos(b.a) * 11); s.ry = b.a; this.form(s); { const j = this.mine.length - 1, u = (j % 3 - 1) * 15, w = 19 + (Math.floor(j / 3) % 3) * 13, [X, Z] = spin(u, w, b.a); this.send([s], b.x + X, b.z + Z, b.a); } this.say(`${this.name(s)} : prêts`); this.changed(); }
    const mine = this.mine, foes = this.squads.filter(s => s.foe); if (this.raids && this.barracks().length && !foes.some(s => s.raid || s.army?.go)) { this.nextRaid -= dt; if (this.nextRaid <= 0) { this.nextRaid = rule.gap[0] + Math.random() * rule.gap[1]; this.raid(); } }
    for (const c of this.camps) if (!c.own) { // garnison : présente quand on approche, reformée si on l'a laissée tranquille
      const d = Math.min(1e9, ...mine.map(s => near2(s, c))), G = this.squads.filter(s => s.camp === c); if (!c.guards && d < 420) this.guard(c); else if (c.guards && !G.length && d > 160) { c.back += dt; if (c.back > 200) { c.back = 0; c.guards = 0; } } if (d > 200 && c.hp < c.max) c.hp = Math.min(c.max, c.hp + dt * 4); else if (d > 700 && G.length && G.every(s => s.hp >= s.max)) { this.squads = this.squads.filter(s => s.camp !== c); c.guards = 0; }
      if (d < 36 && c.hp > 0) { const s = mine.reduce((a, b) => (near2(a, c) < near2(b, c) ? a : b)); this.damage(s, 2.2 * dt * (0.7 + c.lvl * 0.12), c); if (Math.random() < dt * 1.1) this.fire([c.x + 3.4, c.h + 7, c.z], s, 0); }
    }
    const G = this.gifts(), tw = (G.tower || 1) * (G.fort || 1), far = G.tower > 1 ? 1.35 : 1; for (const b of this.placed()) if (b.id === 'tour') { const s = foes.find(s => near2(s, b) < 46 * far); if (s) { this.damage(s, 3.4 * tw * dt, b); if (Math.random() < dt * 1.3) this.fire([b.x, b.r.h + 7, b.z], s, 0); } }
    this.emp.think(dt); this.walls.step(dt, this.t);
    for (const s of [...this.squads]) { if (!this.squads.includes(s)) continue; this.nerve(s, s.foe ? mine : foes, dt); this.decide(s, s.foe ? mine : foes, dt); }
    for (let i = 0; i < this.squads.length; i++) { const a = this.squads[i]; if (a.path.length || a.rout) continue; for (let j = i + 1; j < this.squads.length; j++) { const b = this.squads[j]; if (!!a.foe !== !!b.foe || b.path.length || b.rout) continue; const d = near2(a, b), m = a.fight || b.fight ? 5 : 9; if (d >= m) continue; const u = d > 0.1 ? (b.x - a.x) / d : Math.cos(b.id), w = d > 0.1 ? (b.z - a.z) / d : Math.sin(b.id), k = Math.min(1, dt * 1.6) * (m - d) / 2, free = (s, e) => !s.close?.length || !this.walls.scan(s.x, s.z, s.x + u * e * 4, s.z + w * e * 4, () => true, s.close); if (free(a, -1)) { a.x -= u * k; a.z -= w * k; } if (free(b, 1)) { b.x += u * k; b.z += w * k; } } } // on ne se marche pas dessus
  }
  decide(s, others, dt) {
    const st = s.st; if (s.rout) { s.mark = null; s.fight = false; if (s.raid && !s.path.length) this.squads.splice(this.squads.indexOf(s), 1); return; } if (s.mark && (s.mark.pad ? s.mark.own : !this.squads.includes(s.mark))) s.mark = null; let best = null, bd = 1e9; for (const o of others) { const d = near2(o, s); if (d < bd) { bd = d; best = o; } }
    if (!s.foe) {
      const o = s.order; if (o?.type === 'hit') { const t = o.t; if (t.pad ? t.own : !this.squads.includes(t)) { s.order = null; s.mark = null; s.path = []; } else { const def = t.pad && !st.siege ? others.filter(q => near2(q, t) < 75 && near2(q, s) < 95).sort((a, b) => near2(a, s) - near2(b, s))[0] : null; s.mark = def || t; } } else if (o?.type === 'move' && (s.path.length || s.wall)) s.mark = null; else { s.order = null; s.mark = best && bd < Math.max(42, st.r + 6, this.t - s.hit < 3 ? 75 : 0) ? best : null; }
      if (this.t - s.hit > 6 && s.hp < s.max && this.safe(s)) { s.hp = Math.min(s.max, s.hp + s.max * 0.035 * (this.gifts().heal || 1) * dt); this.refill(s); }
    } else if (s.emp) { this.emp.order(s, others, dt); }
    else if (s.raid) {
      const r = s.raid; s.mark = !r.back && best && bd < Math.max(26, st.r, this.t - s.hit < 3 ? 60 : 0) ? best : null; if (!s.mark && !s.path.length) { if (r.back) { if (Math.hypot(s.x - r.c.x, s.z - r.c.z) < 60) { this.squads.splice(this.squads.indexOf(s), 1); this.changed(); return; } s.path = this.path(s, [r.c.x + Math.sin(r.c.ry) * 26, r.c.z + Math.cos(r.c.ry) * 26]); } else if (Math.hypot(s.x - r.x, s.z - r.z) > 20) s.path = this.path(s, [r.x, r.z]); else { r.left -= dt; s.loot = 1; if (Math.random() < dt * 2) this.puff(s.x + (Math.random() - 0.5) * 12, height(s.x, s.z) + 1, s.z + (Math.random() - 0.5) * 12); if (r.left <= 0) { r.back = true; this.stolen(s, 1); } } } if (r.c.own && r.back) r.c = { ...r.c, own: false };
    } else {
      const c = s.camp; s.mark = best && near2(best, c) < 88 && bd < 95 ? best : null; if (!s.mark && Math.hypot(s.x - s.home[0], s.z - s.home[1]) > 6 && !s.path.length) s.path = [s.home]; if (!s.mark && !s.path.length) s.ry = c.ry; if (!s.mark && this.t - s.hit > 8 && s.hp < s.max) { s.hp = Math.min(s.max, s.hp + s.max * 0.03 * dt); this.refill(s); }
    }
    if (s.wall) { // un rempart barre la route : on l'abat, sauf si un ennemi est à portée
      const w = s.wall, back = s.raid?.back || (s.army && !s.army.go), q = s.mark; if (w.own || !this.walls.closed(w, this.camp(s)) || near2(w, s) > 70 + st.r) { s.wall = null; s.plan = -9; if (!q || q === w) s.mark = null; s.path = s.order?.to ? this.path(s, s.order.to) : []; } else if (!(q && !q.pad && near2(q, s) <= st.r + 3 && (st.r > 6 || !this.cut(s, q))) && !(q === s.order?.t && q?.pad && st.r > 6 && near2(q, s) <= st.r + 13)) { if (s.mark !== w) s.path = []; s.mark = w; } if (back && s.wall) s.mark = s.wall; }
    if (s.mark && !s.mark.pad && this.walls.list.length && (s.foe ? s.emp && !s.army && this.t - s.hit > 3 : !s.order) && (st.r < 6 || near2(s.mark, s) > st.r) && this.shelter(s, s.mark)) s.mark = null; // à l'abri de ses murs, on ne sort pas sans ordre
    s.fight = false; const m = s.mark; if (!m) return; const d = near2(m, s), base = m.pad && m.wall ? 5 : m.pad ? 13 : 0, reach = st.r + base + (st.r < 6 && !m.pad ? 2.4 : 0);
    if (d > reach) { if (this.t - (s.plan ?? -9) > (d > 90 ? 4 : 0.5)) { s.plan = this.t; const g = m.pad && !m.wall && st.r < 6 && d > 27 ? this.gate(m, 25, s) : null, to = g || [m.x, m.z]; s.path = d > 90 || (this.walls.list.length && this.walls.shut(s.x, s.z, to[0], to[1], this.camp(s))) ? this.path(s, to) : [to]; if (g) s.path.push(this.gate(m, 14, s)); } return; }
    if (st.r < 6 && !m.pad && this.walls.list.length) { const w = this.cut(s, m); if (w) { if (w.wall.side !== this.camp(s)) s.wall = w; else if (this.t - (s.plan ?? -9) > 2) { s.plan = this.t; s.path = this.path(s, [m.x, m.z]); } return; } } s.path = []; s.fight = true; const a = Math.atan2(m.x - s.x, m.z - s.z); let turn = a - s.ry; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); s.ry += turn * Math.min(1, dt * 4);
    const F = formOf(s), Q = m.pad ? null : formOf(m), gun = st.gun && st.r > 40, side = m.pad || m.form === 'carre' || m.st.siege ? 0 : Math.abs(Math.atan2(Math.sin(a + Math.PI - m.ry), Math.cos(a + Math.PI - m.ry))), flank = side > 1.9 ? 1.25 : 1; if (flank > 1) m.mo -= 1.6 * dt; // pris à revers
    const k = (st.siege ? (m.pad ? (st.ram ? 3.4 : 2.9) : st.ram ? 0.35 : d < 13 ? 0.3 : m.kind === 'monte' ? 0.55 : 1) : m.pad ? (s.kind === 'tir' ? 1.15 : 0.9) : m.st.siege ? (s.kind === 'tir' ? (m.st.ram ? 0.5 : 0.9) : s.kind === 'monte' ? 1.8 : 1.35) : BEATS[s.kind] === m.kind ? 1.65 : BEATS[m.kind] === s.kind ? 0.75 : 1) * F.d * flank * (Q ? Q.take * (s.kind === 'monte' ? Q.monte : 1) * (gun ? Q.gun : 1) : 1) * (m.rout ? 1.25 : 1) * (!m.pad && st.r > 6 && this.walls.list.length && this.shelter(m, s) ? (st.siege ? 0.85 : 0.6) : 1), gapA = Math.min(1.5, Math.max(0.65, 1 + 0.13 * (this.ageFor(s) - (m.empire ? m.empire.age : m.pad && m.wall?.side ? m.wall.side.age : this.ageFor(m))))); this.damage(m, gapA * st.d * s.force * Math.max(0.35, s.men.length / st.n) * k * (1 + s.xp * 0.1) * (0.8 + Math.random() * 0.4) * dt, s);
  }
  // s est-il derrière un de ses murs, face à m ?
  shelter(s, m) { if (near2(s, m) > 95) return false; const by = this.camp(s); if (by === RAID) return false; const w = this.walls.scan(s.x, s.z, m.x, m.z, (p, t) => !p.own && p.wall.side === by && t * near2(s, m) < 26); return !!w; }
  // le mur ennemi qu'on touche presque
  bump(s, dx, dz) {
    if (!this.walls.list.length) return false; if (!s.look3 || this.t - s.look3 > 0.6) { s.look3 = this.t; s.close = this.walls.near(s.x, s.z, 45); } if (!s.close.length) { s.slim = 1; return false; } const by = this.camp(s), D = 5.5, w = this.walls.scan(s.x, s.z, s.x + dx * D, s.z + dz * D, p => this.walls.closed(p, by) && p.wall.side !== by, s.close); let slim = 1; for (const c of s.close) for (const p of c.p) if (!this.walls.closed(p, by) && near2(p, s) < 15) slim = 0.3; s.slim = (s.slim ?? 1) + (slim - (s.slim ?? 1)) * 0.08;
    if (!w) return false; if (!s.wall || s.wall.own) { const mate = this.squads.find(q => q !== s && this.camp(q) === by && q.wall && !q.wall.own && near2(q.wall, s) < 26); s.wall = mate ? mate.wall : w; if (s.army) s.emp.breach = s.wall; } return true;
  }
  refill(s) { const n = Math.ceil(s.st.n * s.hp / s.max); while (s.men.length < n) { const i = s.men.length, [x, z] = this.slot(s, i, i + 1); s.men.push({ i, v: Math.floor(Math.random() * 60), x, z, ry: s.ry, cd: Math.random() * 2 }); } }
  // sur les grandes cartes, une troupe loin de tout ennemi force la marche
  haste(s, dt) { const e = s.path.at(-1), to = geo.size > 1 && !s.mark && this.t - s.hit > 8 && Math.hypot(e[0] - s.x, e[1] - s.z) > 110 ? 1.2 + geo.size * 0.25 : 1; return (s.pace = (s.pace || 1) + (to - (s.pace || 1)) * Math.min(1, dt * (to > 1 ? 0.6 : 2))); }
  move(s, dt) {
    const st = s.st; let going = false; if (s.path.length) { const p = s.path[0], dx = p[0] - s.x, dz = p[1] - s.z, d = Math.hypot(dx, dz), h = height(s.x, s.z), wet = h < 0.6 && this.ground(s.x, s.z) < WATER, v = st.v * (wet && !s.wade ? 0.45 : 1) * (s.rout ? 1.2 : formOf(s).v) * (s.raid?.back ? 1.15 : 1) * this.haste(s, dt), lag = s.men.length ? near2(s.men[0], { x: this.slot(s, s.men[0].i)[0], z: this.slot(s, s.men[0].i)[1] }) : 0; going = true; if (d < v * dt + 0.4) { s.x = p[0]; s.z = p[1]; s.path.shift(); if (!s.path.length && s.order?.type === 'move') { s.turn = s.order.face ?? null; s.order = null; this.arrived?.(s); } } else { const k = this.bump(s, dx / d, dz / d) ? 0 : Math.min(1, 9 / Math.max(9, lag)); s.x += dx / d * v * dt * k; s.z += dz / d * v * dt * k; let a = Math.atan2(dx, dz) - s.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); s.ry += a * Math.min(1, dt * 3.5); } } else if (s.turn != null && !s.fight) { let a = s.turn - s.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); s.ry += a * Math.min(1, dt * 2.4); if (Math.abs(a) < 0.02) s.turn = null; }
    if (!s.seen) { s.wait = (s.wait || 0) + dt; if (s.wait < 0.25) return; dt = s.wait; s.wait = 0; } // hors de vue, les hommes suivent par à-coups
    if (!s.look2 || this.t - s.look2 > 0.5) { s.look2 = this.t; s.near = this.placed().filter(b => Math.abs(b.x - s.x) < 48 && Math.abs(b.z - s.z) < 48).map(b => b.r); for (const r of this.houses?.(s.x, s.z, 40) || []) s.near.push(r); for (const e of this.emp.list) if (Math.hypot(e.x - s.x, e.z - s.z) < 160) for (const b of e.b) if (Math.abs(b.x - s.x) < 48 && Math.abs(b.z - s.z) < 48) s.near.push(b.r); }
    const m = s.mark; if (!m) s.fight = false; const melee = s.fight && st.r < 6; for (const q of s.men) {
      let [x, z, out] = this.slot(s, q.i), face = s.ry + out, stop = 0.25; if (melee) { if (m.pad && m.wall) { const u = m.wall.u, n = Math.sign((s.x - m.x) * -u[1] + (s.z - m.z) * u[0]) || 1, a = (q.i / s.men.length - 0.5) * 11, b = 1.7 + (q.i % 4) * 1.2; x = m.x + u[0] * a - u[1] * n * b; z = m.z + u[1] * a + u[0] * n * b; face = Math.atan2(u[1] * n, -u[0] * n); } else if (m.pad) { const a = Math.atan2(s.x - m.x, s.z - m.z) + (q.i / s.men.length - 0.5) * (st.n > 20 ? 2.2 : 3), R = 10 + (q.i % 3) * 1.4; x = m.x + Math.sin(a) * R; z = m.z + Math.cos(a) * R; face = Math.atan2(m.x - q.x, m.z - q.z); } else if (m.men.length) { const o = m.men[q.i % m.men.length], a = q.i * 2.4 + s.id; stop = st.horse ? 1.6 : 0.5; x = o.x + Math.cos(a) * (st.horse ? 2.6 : 1.5); z = o.z + Math.sin(a) * (st.horse ? 2.6 : 1.5); face = Math.atan2(o.x - q.x, o.z - q.z); } } else if (s.fight && m) { if (s.form !== 'carre') face = Math.atan2(m.x - q.x, m.z - q.z); }
      const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); q.run = d > (going ? 0.05 : 0.35) || going; if (d > stop) { const v = Math.min(d / Math.max(dt, 0.001), st.v * (going ? 1.02 * (s.pace || 1) : 0.7) + Math.max(0, d - 2) * 1.3); q.x += dx / d * v * dt; q.z += dz / d * v * dt; if (d > 0.6) face = melee && d < 3 ? face : Math.atan2(dx, dz); }
      for (const r of s.near) { const c = Math.cos(r.a), o = Math.sin(r.a), X = q.x - r.x, Z = q.z - r.z, u = X * c - Z * o, w = X * o + Z * c, W = r.w + 0.5, D = r.d + 0.5; if (Math.abs(u) < W && Math.abs(w) < D) { const a = W - Math.abs(u), b = D - Math.abs(w), U = a < b ? Math.sign(u || 1) * W : u, V = a < b ? w : Math.sign(w || 1) * D; q.x = r.x + U * c + V * o; q.z = r.z - U * o + V * c; } }
      let a = face - q.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); q.ry += a * Math.min(1, dt * 8);
      if (s.fight && st.r > 6 && m && (q.cd -= dt) < 0) { if (st.vol && (s.salvo ?? -9) < this.t) s.salvo = this.t + 3.1; q.cd = st.vol ? Math.max(0.6, s.salvo - this.t) + Math.random() * 0.45 : st.siege ? 4.2 + Math.random() : st.gun ? 3.4 : st.tank ? 2.8 : 1.7 + Math.random() * 1.1; if (s.seen) { const y = this.ground(q.x, q.z), t = m.pad && m.wall ? { men: [], x: m.x + (Math.random() - 0.5) * 6, z: m.z + (Math.random() - 0.5) * 6 } : m.pad ? { men: [], x: m.x + (Math.random() - 0.5) * 18, z: m.z + (Math.random() - 0.5) * 18 } : m; this.fire([q.x + Math.sin(q.ry) * (st.tank ? 4 : st.gun ? 2 : 0.8), y + (st.tank ? 2 : st.gun ? 1.6 : 2), q.z + Math.cos(q.ry) * (st.tank ? 4 : st.gun ? 2 : 0.8)], t, st.siege && !st.ram && this.ageFor(s) < 3 ? 3 : st.gun || st.tank ? 2 : this.ageFor(s) > 3 || (this.ageFor(s) === 3 && s.kind === 'tir') ? 1 : 0); } }
    }
  }
  fire(a, t, sort) { const o = t.men?.length ? t.men[Math.floor(Math.random() * t.men.length)] : t, b = [o.x + (Math.random() - 0.5), this.ground(o.x, o.z) + 1.2, o.z + (Math.random() - 0.5)], d = Math.hypot(b[0] - a[0], b[2] - a[2]); if (this.shots.length < 210) this.shots.push({ a, b, t: 0, T: Math.max(0.12, d / [34, 120, 62, 27][sort]), up: [d * 0.13, 0, d * 0.09, d * 0.3][sort], n: sort ? 'ball' : 'arrow', boom: sort > 1, hide: sort === 1 }); if (sort && sort < 3 && (sort > 1 || Math.random() < 0.55)) { for (let i = 0; i < (sort === 2 ? 4 : 1); i++) this.smoke.add({ x: a[0], y: a[1], z: a[2], vx: (b[0] - a[0]) / d * 3 + (Math.random() - 0.5), vy: 0.6, vz: (b[2] - a[2]) / d * 3 + (Math.random() - 0.5), dr: 1.6, l: 0.9 + Math.random() * 0.5, s0: 0.5 * sort, s1: 2 * sort, a: 0.5 }); this.flame.add({ x: a[0], y: a[1], z: a[2], vx: 0, vy: 0, vz: 0, l: 0.09, s0: 0.9 * sort, s1: 0.5 * sort, a: 0.9 }); } }

  /* ----- affichage ----- */
  show({ x, z, d }) {
    const K = this.crowd, far = d > 900; K.begin(); let made = false; this.emp.show(x, z, d, this.t); this.walls.show(x, z, d); this.extra?.(K, x, z, d, this.t);
    for (const c of this.camps) { const q = Math.hypot(c.x - x, c.z - z), look = `${this.state()}/${this.civ()}/${c.own ? 1 : 0}`; if (c.look !== look && q < 700 + d && d < 1500 && !made) { made = true; const old = c.m, k = new Kit(c.i * 13 + 5); drawCamp(k, c.own ? this.civ() : this.civOfCamp(c), this.age, c.lvl, c.own); const m = new T.Mesh(k.build(), this.mat); m.position.set(c.x, c.h, c.z); m.rotation.y = c.ry; m.castShadow = m.receiveShadow = true; m.updateMatrixWorld(); this.scene.add(m); if (old) { this.scene.remove(old); old.geometry.dispose(); } c.m = m; c.look = look; c.em = k.em.map(e => { const v = new T.Vector3(e.x, e.y, e.z).applyMatrix4(m.matrixWorld); return { type: e.type, x: v.x, y: v.y, z: v.z, s: e.s, acc: 0 }; }); this.lit(); } else if (c.m && q > 1500 + d * 1.5) { this.hide(c); this.lit(); } }
    const eye = this.eye || { x, y: d * 0.6, z: z + d * 0.8 }, V = []; for (const s of this.squads) { s.seen = !far && Math.hypot(s.x - x, s.z - z) < 130 + d * 1.1 && (!s.foe || this.sees(s.x, s.z)); if (s.seen) V.push([Math.hypot(s.x - eye.x, s.z - eye.z, eye.y - height(s.x, s.z)), s]); } V.sort((a, b) => a[0] - b[0]); let rest = this.near ?? NEAR; // les plus proches gardent tous leurs détails
    for (const [D, s] of V) { const low = !(D < 78 && rest >= s.men.length); if (!low) rest -= s.men.length; s.low = low; if (s.men.length && !s.look.heavy && this.ageFor(s) > 0) { const q = s.men[Math.min(s.men.length - 1, s.form === 'ligne' ? Math.floor(Math.min(s.st.cols, s.men.length) / 2) : 0)]; if (!s.rout) K.banner(TEAM[s.foe || this.civ()], q.x - Math.sin(s.ry) * 0.6, this.ground(q.x, q.z) + (s.st.horse ? 1.2 : 0), q.z - Math.cos(s.ry) * 0.6, s.ry, this.t); } for (const q of s.men) { if (!(Math.abs(q.x - q.gx) + Math.abs(q.z - q.gz) < 0.22) || this.t - q.gt > 2) { q.gx = q.x; q.gz = q.z; q.gt = this.t + Math.random(); q.y = this.ground(q.x, q.z); q.p = s.st.horse || s.st.tank ? -Math.atan2(this.ground(q.x + Math.sin(q.ry) * 1.6, q.z + Math.cos(q.ry) * 1.6) - q.y, 1.6) : 0; } const y = q.y, p = q.p, pose = s.fight && !q.run ? (s.st.r < 6 ? 2 : 3) : s.fight && s.st.r < 6 ? 2 : q.run ? 1 : 0; K.unit(s.look, q.v, q.x, y, q.z, q.ry, pose, this.t, 0, p, low); } }
    if (!far) for (const { m, look, t } of this.falls) K.unit(look, m.v, m.x, (m.fy ??= this.ground(m.x, m.z)) - Math.max(0, t - 6) * 0.5, m.z, m.ry, 0, this.t, Math.min(1, t * 1.8), 0, true);
    for (const p of this.shots) if (!p.hide) { const k = p.t / p.T, y = k => p.a[1] + (p.b[1] - p.a[1]) * k + Math.sin(k * Math.PI) * p.up, dx = p.b[0] - p.a[0], dz = p.b[2] - p.a[2], l = Math.hypot(dx, dz); K.shot(p.n, p.a[0] + dx * k, y(k), p.a[2] + dz * k, Math.atan2(dx, dz), -Math.atan2((y(k + 0.02) - y(k)) / 0.02, l)); } K.end();
    let i = 0; for (const s of this.sel) { let r = this.rings[i]; if (!r) { r = new T.Mesh(new T.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.85, depthTest: false, side: T.DoubleSide, fog: false })); r.renderOrder = 4; this.scene.add(r); this.rings.push(r); } r.visible = !far; r.position.set(s.x, this.ground(s.x, s.z) + 0.2, s.z); r.scale.setScalar(Math.max(4, Math.max(...shape(s.st, s.form, Math.max(1, s.men.length)).map(p => Math.hypot(p[0], p[1]))) + 1.6)); i++; } for (; i < this.rings.length; i++) this.rings[i].visible = false;
  }
  // changement d'époque : tout le monde se modernise
  restyle() { this.walls.resize(); for (const s of this.squads) if (!s.foe) this.form(s); }

  /* ----- sauvegarde ----- */
  save() { return { e: this.emp.save(), m: this.walls.save(), c: this.camps.map(c => [c.x, c.z, c.i, c.own ? 1 : 0]), s: this.mine.map(s => [s.kind, +(s.hp / s.max).toFixed(3), Math.round(s.x), Math.round(s.z), s.xp, s.form, Math.round(s.mo)]), q: this.queue.map(q => [q.kind, Math.ceil(q.left)]), n: Math.round(this.nextRaid), r: this.raids ? 1 : 0 }; }
  load(o) { this.reset(); this.emp.load(o?.e, this.age); this.walls.load(o?.m); for (const [x, z, i, own] of o?.c || []) if (i >= 0 && i < SINCE.length) this.place(+x, +z, +i, own, true); for (const [k, hp, x, z, xp, fm, mo] of (o?.s || []).slice(0, MAX)) if (ALL_KINDS.includes(k) && (k !== 'siege' || this.age)) { const s = this.spawn(k, +x, +z); s.hp = s.max * Math.min(1, Math.max(0.05, +hp)); s.xp = +xp || 0; if (FORMS[fm]) s.form = fm; s.mo = Math.min(100, Math.max(45, mo ?? 100)); this.form(s); } this.queue = (o?.q || []).filter(q => ALL_KINDS.includes(q[0])).map(([kind, left]) => ({ kind, left: +left || 1 })); if (o) { this.nextRaid = Math.max(60, +o.n || rule.first); this.raids = o.r !== 0; } }
}
