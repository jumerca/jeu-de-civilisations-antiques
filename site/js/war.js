// Escarmouches : escouades, camps rivaux, combats et raids. Aucun bouton ici, seulement ce qui se passe sur le terrain.
import * as T from 'three';
import { Kit, rng } from './kit.js';
import { height, WATER, HALF, FLAT, addPad, removePad, geo } from './world.js';
import { rule } from './rules.js';
import { Empires } from './empires.js';
import { DECK } from './build.js';
import { CIVS, ageOf } from './ages.js';
import { gift } from './gifts.js';
import { KINDS, BEATS, stat, outfit, Crowd, camp as drawCamp, campName, CAMP, kindsOf } from './troops.js';

const SINCE = [0, 0, 1, 1, 2, 2, 3, 3, 4, 5], DIST = [350, 440, 560, 680, 800, 930, 1050, 1170, 1290, 1400], LEVEL = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5];
const GUARD = [[], ['pied'], ['pied', 'tir'], ['pied', 'tir', 'monte'], ['pied', 'pied', 'tir', 'monte'], ['pied', 'monte', 'tir', 'monte']], FORCE = [0, 0.7, 0.85, 0.95, 1, 1.12];
export const MAX = 8, PER = 3, TRAIN = 12;
const near2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/* ---------- chemins : grille grossière, ponts, gués lents ---------- */
const C = 16, N = HALF * 2 / C, cellOf = v => Math.max(0, Math.min(N - 1, Math.floor((v + HALF) / C))), mid = i => (i + 0.5) * C - HALF;
const land = new Float32Array(N * N), sea = new Float32Array(N * N); let cost = land; // sea : pour ceux que l'eau n'arrête pas
function costAt(i, j) {
  const k = j * N + i; if (cost[k]) return cost[k]; if (i < 2 || j < 2 || i > N - 3 || j > N - 3) return (cost[k] = 1e6); const x = mid(i), z = mid(j), h = height(x, z); let c = 1, s = 0; for (const [a, b] of [[C, 0], [0, C]]) s = Math.max(s, Math.abs(height(x + a, z + b) - h) / C);
  if (h < 1.3 && cost === sea) c += 0.15; else if (h < 1.3) c += h < -3.4 ? 16 : 6; else for (const [a, b] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) if (height(x + a, z + b) < 1.1) { c += 1.5; break; } c += s > 0.9 ? 40 : s > 0.5 ? 9 : s > 0.28 ? 2 : 0; if (Math.abs(x) < 46 && z > -42 && z < 24) c += 3; return (cost[k] = c);
}
const clearLine = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 7); for (let i = 1; i < n; i++) if (costAt(cellOf(a[0] + (b[0] - a[0]) * i / n), cellOf(a[1] + (b[1] - a[1]) * i / n)) > 2.6) return false; return true; };
export function route(from, to, links, ford) {
  cost = ford ? sea : land;
  if (clearLine(from, to)) return [to]; const S = cellOf(from[1]) * N + cellOf(from[0]), G = cellOf(to[1]) * N + cellOf(to[0]), gi = G % N, gj = (G / N) | 0, best = new Map([[S, 0]]), prev = new Map(), heap = [[0, S]], jump = new Map(), shut = new Set();
  for (const [a, b] of links) for (const [p, q] of [[a, b], [b, a]]) { const k = cellOf(p[1]) * N + cellOf(p[0]); if (!jump.has(k)) jump.set(k, []); jump.get(k).push([cellOf(q[1]) * N + cellOf(q[0]), p, q]); }
  const push = (f, k) => { let i = heap.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t[1]; };
  let n = 0; while (heap.length && n++ < 40000) {
    const k = pop(); if (k === G) break; if (shut.has(k)) continue; shut.add(k); const i = k % N, j = (k / N) | 0, g = best.get(k);
    const go = (q, c, via) => { const d = g + c; if (d < (best.get(q) ?? 1e9)) { best.set(q, d); prev.set(q, [k, via]); push(d + Math.hypot(q % N - gi, ((q / N) | 0) - gj), q); } };
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { const I = i + a, J = j + b; if (I >= 0 && J >= 0 && I < N && J < N) go(J * N + I, costAt(I, J) * (a && b ? 1.414 : 1)); }
    for (const [q, p, r] of jump.get(k) || []) go(q, Math.hypot(r[0] - p[0], r[1] - p[1]) / C, [p, r]);
  }
  if (!prev.has(G) && S !== G) return [to]; const P = [[...to]]; for (let k = G; k !== S && prev.has(k);) { const [q, via] = prev.get(k); if (via) P.push([...via[1], 1], [...via[0], 1]); else P.push([mid(q % N), mid((q / N) | 0)]); k = q; } P.reverse();
  const out = []; let at = from, i = 0; while (i < P.length) { if (P[i][2]) { out.push(P[i]); at = P[i++]; continue; } let j = i; for (let q = Math.min(P.length - 1, i + 40); q > i; q--) { if (P.slice(i, q).some(p => p[2])) continue; if (clearLine(at, P[q])) { j = q; break; } } out.push(P[j]); at = P[j]; i = j + 1; } return out;
}

export class War {
  constructor(o) { Object.assign(this, o); this.crowd = new Crowd(this.scene, this.mat, 230); this.squads = []; this.camps = []; this.queue = []; this.shots = []; this.falls = []; this.raids = true; this.nextRaid = 300; this.t = 0; this.ids = 1; this.sel = new Set(); this.beat = 0; this.rings = []; this.emp = new Empires(this, o.empires); }
  ageFor(s) { return s?.emp ? s.emp.age : this.age; }
  path(s, to) { return route([s.x, s.z], to, this.links(), s.wade); }
  get all() { return [...this.camps, ...this.emp.seats]; }
  get age() { return ageOf(this.state()); }
  get mine() { return this.squads.filter(s => !s.foe); }
  civOfCamp(c) { const L = CIVS.filter(k => k !== this.civ()); return L[c.who % L.length]; }
  barracks() { return this.placed().filter(b => b.id === 'caserne'); }
  room() { return Math.min(MAX, this.barracks().length * PER) - this.mine.length - this.queue.length; }
  links() { const L = [[[0, 27.5], [0, 53.5]]]; for (const r of this.roads()) if (r.g?.wet) L.push([r.a, r.b]); return L; }
  ground(x, z) { const s = this.surface(x, z), h = height(x, z); if (Math.abs(x) < 2.6 && z > 28 && z < 53) return s; return this.nearRoad(x, z, 2.7) ? Math.max(h, DECK + 0.13) : Math.max(h, WATER - 0.85); }
  stale() { land.fill(0); sea.fill(0); }
  gifts(s) { return gift(s?.emp ? this.emp.state(s.emp) : this.state(), s?.foe || this.civ()); }
  get drill() { return TRAIN * (this.gifts().train || 1); }

  /* ----- camps ----- */
  reset() { this.emp.reset(); for (const c of this.camps) this.raze(c); this.camps = []; this.squads = []; this.queue = []; this.shots = []; this.falls = []; this.sel.clear(); this.nextRaid = rule.first; this.raids = true; this.kills = this.losses = 0; this.stale(); }
  raze(c) { this.hide(c); removePad(c.pad); }
  hide(c) { if (c.m) { this.scene.remove(c.m); c.m.geometry.dispose(); c.m = null; c.em = []; c.look = ''; } }
  place(x, z, i, own, quiet) {
    let h = 0; for (let j = 0; j < 9; j++) h += height(x + (j % 3 - 1) * 12, z + (Math.floor(j / 3) - 1) * 12) / 9; const c = { x, z, i, who: i * 4, lvl: LEVEL[i], own: !!own, h, ry: Math.atan2(-x, 45 - z), em: [], look: '', guards: 0, back: 0, pad: { x, z, w: CAMP.pad, d: CAMP.pad, a: 0, h } }; c.max = c.hp = 130 + 55 * c.lvl; addPad(c.pad); this.camps.push(c); this.stale(); if (!quiet) this.cleared(x, z, 40); return c;
  }
  site(i) { // un plateau sec, loin des villes
    for (let tol = 0; tol < 4; tol++) { const r = rng(911 + i * 77 + tol + geo.seed * 1009); for (let q = 0; q < 700; q++) { const a = r() * 6.283, d = DIST[i] * geo.reach * (0.86 + r() * 0.3 + tol * 0.1 * r()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) > HALF - 160 || Math.abs(z) > HALF - 160 || this.camps.some(c => Math.hypot(c.x - x, c.z - z) < 260 * geo.reach) || this.emp.seats.some(s => Math.hypot(s.x - x, s.z - z) < 300) || this.towns().some(t => Math.hypot(t.x - x, t.z - z) < 270) || this.placed().some(b => Math.hypot(b.x - x, b.z - z) < 120)) continue; let lo = 99, hi = -99; for (let k = 0; k < 17; k++) { const u = k ? (k > 8 ? 27 : 15) : 0, h = height(x + Math.cos(k * 0.785) * u, z + Math.sin(k * 0.785) * u); lo = Math.min(lo, h); hi = Math.max(hi, h); if (lo < 1.9 || hi - lo > 2.4 + tol * 1.6) break; } if (lo < 1.9 || hi - lo > 2.4 + tol * 1.6 || this.nearRoad(x, z, 30)) continue; return [Math.round(x), Math.round(z)]; } } return null;
  }
  // de nouveaux camps apparaissent à chaque époque
  grow(quiet) { let n = 0; for (let i = 0; i < SINCE.length; i++) if (SINCE[i] <= this.age && !this.camps.some(c => c.i === i)) { const p = this.site(i); if (p) { this.place(p[0], p[1], i, 0, quiet); n++; } } for (const c of this.camps) if (!c.own) { c.hp = c.max; } this.squads = this.squads.filter(s => !s.foe || s.emp); for (const c of this.camps) c.guards = 0; return n; }
  garrison(c) { return this.age ? GUARD[c.lvl].length : 1; }
  title(c) { return c.home ? 'Votre cité' : c.empire ? this.emp.name(c.empire) : c.own ? 'Avant-poste conquis' : campName(this.civOfCamp(c), this.age, c.i); }
  guard(c) { GUARD[c.lvl].slice(0, this.age ? 9 : 1).forEach((k, i, L) => { if (this.age === 0 && k === 'monte') k = 'tir'; const q = (i - (L.length - 1) / 2) * 11, s = Math.sin(c.ry), o = Math.cos(c.ry), z = 23 + (i % 2) * 5, sq = this.spawn(k, c.x + q * o + z * s, c.z - q * s + z * o, this.civOfCamp(c), FORCE[c.lvl] * rule.foe); sq.camp = c; sq.home = [sq.x, sq.z]; sq.ry = c.ry; }); c.guards = 1; }
  blocks(x, z, r = 0) { return this.camps.some(c => Math.hypot(c.x - x, c.z - z) < (c.own ? 24 : 80) + r) || this.emp.blocks(x, z, r); }
  posts() { return this.camps.filter(c => c.own).length; }

  /* ----- escouades ----- */
  spawn(kind, x, z, foe, force = 1, emp = null) { const st = stat(kind, emp ? emp.age : this.age, foe || this.civ()), s = { id: this.ids++, kind, emp, foe: foe || '', x, z, ry: 0, path: [], order: null, hp: st.hp * force, max: st.hp * force, force, xp: 0, men: [], hit: -9, t: Math.random() * 9 }; this.form(s); this.squads.push(s); return s; }
  form(s) { const A = this.ageFor(s), st = s.st = stat(s.kind, A, s.foe || this.civ()), k = s.hp / s.max; s.wade = !!this.gifts(s).ford; s.max = st.hp * s.force; s.hp = s.max * k; s.look = outfit(s.foe || this.civ(), A, s.kind, s.foe); s.men = []; for (let i = 0; i < Math.ceil(st.n * k); i++) { const [a, b] = this.slot(s, i); s.men.push({ i, x: a, z: b, ry: s.ry, cd: Math.random() * 2.2 }); } }
  slot(s, i) { const { cols, gap, n } = s.st, r = Math.floor(i / cols), q = (i % cols - (Math.min(cols, n - r * cols) - 1) / 2) * gap, z = -(r - (Math.ceil(n / cols) - 1) / 2) * gap * 1.05, c = Math.cos(s.ry), o = Math.sin(s.ry), j = s.st.n > 4 ? Math.sin(i * 7.3) * 0.16 : 0; return [s.x + (q + j) * c + z * o, s.z - (q + j) * o + z * c]; }
  train(kind) { this.queue.push({ kind, left: this.drill }); }
  send(list, x, z) { const L = this.links(); list.forEach((s, i) => { const r = Math.ceil(i / 6) * 13, a = i * 1.047, p = [x + Math.cos(a) * r * (i ? 1 : 0), z + Math.sin(a) * r * (i ? 1 : 0)]; s.order = { type: 'move' }; s.mark = null; const c = this.all.find(c => near2(c, s) < 17); s.path = c ? [this.gate(c, 23), ...route(this.gate(c, 23), p, L, s.wade)] : route([s.x, s.z], p, L, s.wade); }); }
  gate(c, r) { return [c.x + Math.sin(c.ry) * r, c.z + Math.cos(c.ry) * r]; }
  strike(list, t) { for (const s of list) { s.order = { type: 'hit', t }; s.mark = null; s.path = []; s.plan = -9; } }
  recall(list) { for (const s of list) { let b = null; for (const q of this.barracks()) if (!b || near2(q, s) < near2(b, s)) b = q; const p = b ? [b.x + Math.sin(b.a) * 13, b.z + Math.cos(b.a) * 13] : [0, 24]; this.send([s], ...p); } }
  safe(s) { return this.barracks().some(b => near2(b, s) < 42) || this.all.some(c => c.own && near2(c, s) < 42); }
  damage(q, n, from) {
    if (q.pad) { if (q.own) return; q.hp -= n; if (q.home || q.b) { if (this.t - q.hit > 25) this.under?.(q); } q.hit = this.t; if (Math.random() < 0.05) this.puff(q.x, q.h + 3, q.z, 3); if (q.hp <= 0) this.fall(q); return; }
    q.hp -= n; q.hit = this.t; q.by = from; const alive = Math.max(0, Math.ceil(q.st.n * q.hp / q.max)); while (q.men.length > alive) { const m = q.men.splice(Math.floor(Math.random() * q.men.length), 1)[0]; this.falls.push({ m, look: q.look, t: 0 }); } if (q.hp <= 0) this.lose(q, from);
  }
  lose(q, from) { const i = this.squads.indexOf(q); if (i < 0) return; this.squads.splice(i, 1); this.sel.delete(q); if (from && !from.pad) { from.xp = Math.min(3, from.xp + (from.foe ? 0 : this.gifts().xp || 1)); } this[q.foe ? 'kills' : 'losses']++; if (!q.foe) this.say(`Escouade perdue : ${this.name(q)}`); else if (q.army && !this.squads.some(s => s.army?.go)) this.say('Attaque repoussée !'); else if (q.raid) { this.say('Raid repoussé !'); this.stolen(q, -1); } this.changed(); }
  fall(c) {
    if (c.home || c.b || c.empire) return this.emp.fall(c);
    c.own = true; c.hp = 0; c.look = ''; for (let j = 0; j < 26; j++) { const a = j * 0.9, r = 3 + (j % 5) * 3; this.puff(c.x + Math.cos(a) * r, c.h + 1 + (j % 3) * 2, c.z + Math.sin(a) * r, 5); } for (const s of this.squads) if (s.order?.t === c) { s.order = null; s.mark = null; } for (const s of this.squads.filter(s => s.camp === c)) this.squads.splice(this.squads.indexOf(s), 1); this.won(c); this.changed();
  }
  puff(x, y, z, s = 2.4) { this.smoke.add({ x, y, z, vx: (Math.random() - 0.5) * 3, vy: 1.4 + Math.random(), vz: (Math.random() - 0.5) * 3, dr: 1.4, l: 1.1 + Math.random() * 0.6, s0: s * 0.45, s1: s * 1.6, a: 0.55, tone: 1 }); }

  /* ----- raids ----- */
  raid() {
    const L = this.camps.filter(c => !c.own), B = this.placed(); if (!L.length || !B.length) return false; const t = B[Math.floor(Math.random() * B.length)]; L.sort((a, b) => near2(a, t) - near2(b, t)); const c = L[0], a = this.age, n = a > 2 ? 2 : 1, K = kindsOf(this.state());
    for (let i = 0; i < n; i++) { const s = this.spawn(K[Math.floor(Math.random() * K.length)], c.x + Math.sin(c.ry) * (30 + i * 14), c.z + Math.cos(c.ry) * (30 + i * 14), this.civOfCamp(c), (0.62 + 0.04 * a) * rule.foe); s.raid = { c, x: t.x + Math.sin(t.a) * 14 + i * 9, z: t.z + Math.cos(t.a) * 14, left: 14, back: false }; s.path = route([s.x, s.z], [s.raid.x, s.raid.z], this.links(), s.wade); if (!i) this.alert(s, c); } return true;
  }

  /* ----- un pas de temps ----- */
  step(dt, view) {
    this.t += dt; this.beat += dt; if (this.beat > 0.12) { const d = this.beat; this.beat = 0; this.think(d); } for (const s of this.squads) this.move(s, dt); for (const f of this.falls) f.t += dt; this.falls = this.falls.filter(f => f.t < 1.7);
    for (const p of this.shots) p.t += dt; this.shots = this.shots.filter(p => { if (p.t < p.T) return true; if (p.boom) this.puff(p.b[0], p.b[1], p.b[2], 3.4); return false; }); this.show(view);
  }
  think(dt) {
    for (const q of this.queue.slice(0, Math.max(1, this.barracks().length))) if ((q.left -= dt) <= 0) { this.queue.splice(this.queue.indexOf(q), 1); const B = this.barracks(), b = B[this.mine.length % B.length]; if (!b) continue; const s = this.spawn(q.kind, b.x + Math.sin(b.a) * 11, b.z + Math.cos(b.a) * 11); s.ry = b.a; this.form(s); this.send([s], b.x + Math.sin(b.a) * 17 + Math.cos(b.a) * (this.mine.length % 3 - 1) * 11, b.z + Math.cos(b.a) * 17 - Math.sin(b.a) * (this.mine.length % 3 - 1) * 11); this.say(`${this.name(s)} : prêts`); this.changed(); }
    const mine = this.mine, foes = this.squads.filter(s => s.foe); if (this.raids && this.barracks().length && !foes.some(s => s.raid || s.army?.go)) { this.nextRaid -= dt; if (this.nextRaid <= 0) { this.nextRaid = rule.gap[0] + Math.random() * rule.gap[1]; this.raid(); } }
    for (const c of this.camps) if (!c.own) { // garnison : présente quand on approche, reformée si on l'a laissée tranquille
      const d = Math.min(1e9, ...mine.map(s => near2(s, c))), G = this.squads.filter(s => s.camp === c); if (!c.guards && d < 420) this.guard(c); else if (c.guards && !G.length && d > 160) { c.back += dt; if (c.back > 200) { c.back = 0; c.guards = 0; } } if (d > 200 && c.hp < c.max) c.hp = Math.min(c.max, c.hp + dt * 4); else if (d > 700 && G.length && G.every(s => s.hp >= s.max)) { this.squads = this.squads.filter(s => s.camp !== c); c.guards = 0; }
      if (d < 36 && c.hp > 0) { const s = mine.reduce((a, b) => (near2(a, c) < near2(b, c) ? a : b)); this.damage(s, 2.2 * dt * (0.7 + c.lvl * 0.12), c); if (Math.random() < dt * 1.1) this.fire([c.x + 3.4, c.h + 7, c.z], s, 0); }
    }
    const tw = this.gifts().tower || 1, far = tw > 1 ? 1.35 : 1; for (const b of this.placed()) if (b.id === 'tour') { const s = foes.find(s => near2(s, b) < 46 * far); if (s) { this.damage(s, 3.4 * tw * dt, b); if (Math.random() < dt * 1.3) this.fire([b.x, b.r.h + 7, b.z], s, 0); } }
    this.emp.think(dt);
    for (const s of [...this.squads]) { if (!this.squads.includes(s)) continue; this.decide(s, s.foe ? mine : foes, dt); }
  }
  decide(s, others, dt) {
    const st = s.st; if (s.mark && (s.mark.pad ? s.mark.own : !this.squads.includes(s.mark))) s.mark = null; let best = null, bd = 1e9; for (const o of others) { const d = near2(o, s); if (d < bd) { bd = d; best = o; } }
    if (!s.foe) {
      const o = s.order; if (o?.type === 'hit') { const t = o.t; if (t.pad ? t.own : !this.squads.includes(t)) { s.order = null; s.mark = null; s.path = []; } else { const def = t.pad ? others.filter(q => near2(q, t) < 75 && near2(q, s) < 95).sort((a, b) => near2(a, s) - near2(b, s))[0] : null; s.mark = def || t; } } else if (o?.type === 'move' && s.path.length) s.mark = null; else { s.order = null; s.mark = best && bd < Math.max(42, st.r + 6, this.t - s.hit < 3 ? 75 : 0) ? best : null; }
      if (this.t - s.hit > 6 && s.hp < s.max && this.safe(s)) { s.hp = Math.min(s.max, s.hp + s.max * 0.035 * dt); this.refill(s); }
    } else if (s.emp) { this.emp.order(s, others, dt); }
    else if (s.raid) {
      const r = s.raid; s.mark = !r.back && best && bd < Math.max(26, st.r, this.t - s.hit < 3 ? 60 : 0) ? best : null; if (!s.mark && !s.path.length) { if (r.back) { if (Math.hypot(s.x - r.c.x, s.z - r.c.z) < 60) { this.squads.splice(this.squads.indexOf(s), 1); this.changed(); return; } s.path = route([s.x, s.z], [r.c.x + Math.sin(r.c.ry) * 26, r.c.z + Math.cos(r.c.ry) * 26], this.links(), s.wade); } else if (Math.hypot(s.x - r.x, s.z - r.z) > 20) s.path = route([s.x, s.z], [r.x, r.z], this.links(), s.wade); else { r.left -= dt; s.loot = 1; if (Math.random() < dt * 2) this.puff(s.x + (Math.random() - 0.5) * 12, height(s.x, s.z) + 1, s.z + (Math.random() - 0.5) * 12); if (r.left <= 0) { r.back = true; this.stolen(s, 1); } } } if (r.c.own && r.back) r.c = { ...r.c, own: false };
    } else {
      const c = s.camp; s.mark = best && near2(best, c) < 88 && bd < 95 ? best : null; if (!s.mark && Math.hypot(s.x - s.home[0], s.z - s.home[1]) > 6 && !s.path.length) s.path = [s.home]; if (!s.mark && !s.path.length) s.ry = c.ry; if (!s.mark && this.t - s.hit > 8 && s.hp < s.max) { s.hp = Math.min(s.max, s.hp + s.max * 0.03 * dt); this.refill(s); }
    }
    s.fight = false; const m = s.mark; if (!m) return; const d = near2(m, s), base = m.pad ? 13 : 0, reach = st.r + base + (st.r < 6 && !m.pad ? 2.4 : 0);
    if (d > reach) { if (this.t - (s.plan ?? -9) > (d > 90 ? 4 : 0.5)) { s.plan = this.t; const g = m.pad && st.r < 6 ? this.gate(m, 25) : null, to = g || [m.x, m.z], dg = g ? Math.hypot(g[0] - s.x, g[1] - s.z) : 0; if (!g || dg > 5) s.path = d > 90 ? route([s.x, s.z], to, this.links(), s.wade) : [to]; else s.path = []; if (g) s.path.push(this.gate(m, 14)); } return; }
    s.path = []; s.fight = true; const a = Math.atan2(m.x - s.x, m.z - s.z); s.ry = a; const k = m.pad ? (s.kind === 'tir' ? 1.15 : 0.9) : BEATS[s.kind] === m.kind ? 1.65 : BEATS[m.kind] === s.kind ? 0.75 : 1, gapA = Math.min(1.5, Math.max(0.65, 1 + 0.13 * (this.ageFor(s) - (m.empire ? m.empire.age : this.ageFor(m))))); this.damage(m, gapA * st.d * s.force * Math.max(0.35, s.men.length / st.n) * k * (1 + s.xp * 0.1) * (0.8 + Math.random() * 0.4) * dt, s);
  }
  refill(s) { const n = Math.ceil(s.st.n * s.hp / s.max); while (s.men.length < n) { const used = new Set(s.men.map(m => m.i)); let i = 0; while (used.has(i)) i++; const [x, z] = this.slot(s, i); s.men.push({ i, x, z, ry: s.ry, cd: Math.random() * 2 }); } }
  move(s, dt) {
    const st = s.st; let going = false; if (s.path.length) { const p = s.path[0], dx = p[0] - s.x, dz = p[1] - s.z, d = Math.hypot(dx, dz), h = height(s.x, s.z), wet = h < 0.6 && this.ground(s.x, s.z) < WATER, v = st.v * (wet && !s.wade ? 0.45 : 1) * (s.raid?.back ? 1.15 : 1), lag = s.men.length ? near2(s.men[0], { x: this.slot(s, s.men[0].i)[0], z: this.slot(s, s.men[0].i)[1] }) : 0; going = true; if (d < v * dt + 0.4) { s.x = p[0]; s.z = p[1]; s.path.shift(); if (!s.path.length && s.order?.type === 'move') { s.order = null; this.arrived?.(s); } } else { const k = Math.min(1, 9 / Math.max(9, lag)); s.x += dx / d * v * dt * k; s.z += dz / d * v * dt * k; let a = Math.atan2(dx, dz) - s.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); s.ry += a * Math.min(1, dt * 3.5); } }
    if (!s.look2 || this.t - s.look2 > 0.5) { s.look2 = this.t; s.near = this.placed().filter(b => Math.abs(b.x - s.x) < 48 && Math.abs(b.z - s.z) < 48).map(b => b.r); for (const e of this.emp.list) if (Math.hypot(e.x - s.x, e.z - s.z) < 160) for (const b of e.b) if (Math.abs(b.x - s.x) < 48 && Math.abs(b.z - s.z) < 48) s.near.push(b.r); }
    const m = s.mark; if (!m) s.fight = false; const melee = s.fight && st.r < 6; for (const q of s.men) {
      let [x, z] = this.slot(s, q.i), face = s.ry, stop = 0.25; if (melee) { if (m.pad) { const a = q.i / st.n * 6.283 + s.id; x = m.x + Math.cos(a) * 10; z = m.z + Math.sin(a) * 10; face = Math.atan2(m.x - q.x, m.z - q.z); } else if (m.men.length) { const o = m.men[q.i % m.men.length], a = q.i * 2.4 + s.id; stop = st.horse ? 1.6 : 0.5; x = o.x + Math.cos(a) * (st.horse ? 2.6 : 1.5); z = o.z + Math.sin(a) * (st.horse ? 2.6 : 1.5); face = Math.atan2(o.x - q.x, o.z - q.z); } } else if (s.fight && m) face = Math.atan2(m.x - q.x, m.z - q.z);
      const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); q.run = d > (going ? 0.05 : 0.35) || going; if (d > stop) { const v = Math.min(d / Math.max(dt, 0.001), st.v * (going ? 1.02 : 0.7) + Math.max(0, d - 2) * 1.3); q.x += dx / d * v * dt; q.z += dz / d * v * dt; if (d > 0.6) face = melee && d < 3 ? face : Math.atan2(dx, dz); }
      for (const r of s.near) { const c = Math.cos(r.a), o = Math.sin(r.a), X = q.x - r.x, Z = q.z - r.z, u = X * c - Z * o, w = X * o + Z * c, W = r.w + 0.5, D = r.d + 0.5; if (Math.abs(u) < W && Math.abs(w) < D) { const a = W - Math.abs(u), b = D - Math.abs(w), U = a < b ? Math.sign(u || 1) * W : u, V = a < b ? w : Math.sign(w || 1) * D; q.x = r.x + U * c + V * o; q.z = r.z - U * o + V * c; } }
      let a = face - q.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); q.ry += a * Math.min(1, dt * 8);
      if (s.fight && st.r > 6 && m && (q.cd -= dt) < 0) { q.cd = st.gun ? 3.4 : st.tank ? 2.8 : 1.7 + Math.random() * 1.1; if (s.seen) { const y = this.ground(q.x, q.z), t = m.pad ? { men: [], x: m.x + (Math.random() - 0.5) * 18, z: m.z + (Math.random() - 0.5) * 18 } : m; this.fire([q.x + Math.sin(q.ry) * (st.tank ? 4 : st.gun ? 2 : 0.8), y + (st.tank ? 2 : st.gun ? 1.6 : 2), q.z + Math.cos(q.ry) * (st.tank ? 4 : st.gun ? 2 : 0.8)], t, st.gun || st.tank ? 2 : this.ageFor(s) > 3 || (this.ageFor(s) === 3 && s.kind === 'tir') ? 1 : 0); } }
    }
  }
  fire(a, t, sort) { const o = t.men?.length ? t.men[Math.floor(Math.random() * t.men.length)] : t, b = [o.x + (Math.random() - 0.5), this.ground(o.x, o.z) + 1.2, o.z + (Math.random() - 0.5)], d = Math.hypot(b[0] - a[0], b[2] - a[2]); if (this.shots.length < 90) this.shots.push({ a, b, t: 0, T: Math.max(0.12, d / [34, 120, 62][sort]), up: [d * 0.13, 0, d * 0.09][sort], n: sort ? 'ball' : 'arrow', boom: sort === 2, hide: sort === 1 }); if (sort) { for (let i = 0; i < (sort === 2 ? 4 : 1); i++) this.smoke.add({ x: a[0], y: a[1], z: a[2], vx: (b[0] - a[0]) / d * 3 + (Math.random() - 0.5), vy: 0.6, vz: (b[2] - a[2]) / d * 3 + (Math.random() - 0.5), dr: 1.6, l: 0.9 + Math.random() * 0.5, s0: 0.5 * sort, s1: 2 * sort, a: 0.5 }); this.flame.add({ x: a[0], y: a[1], z: a[2], vx: 0, vy: 0, vz: 0, l: 0.09, s0: 0.9 * sort, s1: 0.5 * sort, a: 0.9 }); } }

  /* ----- affichage ----- */
  show({ x, z, d }) {
    const K = this.crowd, far = d > 620; K.begin(); let made = false; this.emp.show(x, z, d, this.t);
    for (const c of this.camps) { const q = Math.hypot(c.x - x, c.z - z), look = `${this.state()}/${this.civ()}/${c.own ? 1 : 0}`; if (c.look !== look && q < 700 + d && d < 1500 && !made) { made = true; const old = c.m, k = new Kit(c.i * 13 + 5); drawCamp(k, c.own ? this.civ() : this.civOfCamp(c), this.age, c.lvl, c.own); const m = new T.Mesh(k.build(), this.mat); m.position.set(c.x, c.h, c.z); m.rotation.y = c.ry; m.castShadow = m.receiveShadow = true; m.updateMatrixWorld(); this.scene.add(m); if (old) { this.scene.remove(old); old.geometry.dispose(); } c.m = m; c.look = look; c.em = k.em.map(e => { const v = new T.Vector3(e.x, e.y, e.z).applyMatrix4(m.matrixWorld); return { type: e.type, x: v.x, y: v.y, z: v.z, s: e.s, acc: 0 }; }); this.lit(); } else if (c.m && q > 1500 + d * 1.5) { this.hide(c); this.lit(); } }
    for (const s of this.squads) { s.seen = !far && Math.hypot(s.x - x, s.z - z) < 130 + d * 1.1; if (!s.seen) continue; for (const q of s.men) { const y = this.ground(q.x, q.z), pose = s.fight && !q.run ? (s.st.r < 6 ? 2 : 3) : s.fight && s.st.r < 6 ? 2 : q.run ? 1 : 0; let p = 0; if (s.st.horse || s.st.tank) p = -Math.atan2(this.ground(q.x + Math.sin(q.ry) * 1.6, q.z + Math.cos(q.ry) * 1.6) - y, 1.6); K.unit(s.look, q.i, q.x, y, q.z, q.ry, pose, this.t, 0, p); } }
    if (!far) for (const { m, look, t } of this.falls) K.unit(look, m.i, m.x, this.ground(m.x, m.z) - Math.max(0, t - 1.1) * 1.6, m.z, m.ry, 0, this.t, Math.min(1, t * 1.8));
    for (const p of this.shots) if (!p.hide) { const k = p.t / p.T, y = k => p.a[1] + (p.b[1] - p.a[1]) * k + Math.sin(k * Math.PI) * p.up, dx = p.b[0] - p.a[0], dz = p.b[2] - p.a[2], l = Math.hypot(dx, dz); K.shot(p.n, p.a[0] + dx * k, y(k), p.a[2] + dz * k, Math.atan2(dx, dz), -Math.atan2((y(k + 0.02) - y(k)) / 0.02, l)); } K.end();
    let i = 0; for (const s of this.sel) { let r = this.rings[i]; if (!r) { r = new T.Mesh(new T.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.85, depthTest: false, side: T.DoubleSide, fog: false })); r.renderOrder = 4; this.scene.add(r); this.rings.push(r); } r.visible = !far; r.position.set(s.x, this.ground(s.x, s.z) + 0.2, s.z); r.scale.setScalar(s.st.gap * (s.st.cols + 1) * 0.62); i++; } for (; i < this.rings.length; i++) this.rings[i].visible = false;
  }
  // changement d'époque : tout le monde se modernise
  restyle() { for (const s of this.squads) if (!s.foe) this.form(s); }

  /* ----- sauvegarde ----- */
  save() { return { e: this.emp.save(), c: this.camps.map(c => [c.x, c.z, c.i, c.own ? 1 : 0]), s: this.mine.map(s => [s.kind, +(s.hp / s.max).toFixed(3), Math.round(s.x), Math.round(s.z), s.xp]), q: this.queue.map(q => [q.kind, Math.ceil(q.left)]), n: Math.round(this.nextRaid), r: this.raids ? 1 : 0 }; }
  load(o) { this.reset(); this.emp.load(o?.e, this.age); for (const [x, z, i, own] of o?.c || []) if (i >= 0 && i < SINCE.length) this.place(+x, +z, +i, own, true); for (const [k, hp, x, z, xp] of (o?.s || []).slice(0, MAX)) if (KINDS.includes(k)) { const s = this.spawn(k, +x, +z); s.hp = s.max * Math.min(1, Math.max(0.05, +hp)); s.xp = +xp || 0; this.form(s); } this.queue = (o?.q || []).filter(q => KINDS.includes(q[0])).map(([kind, left]) => ({ kind, left: +left || 1 })); if (o) { this.nextRaid = Math.max(60, +o.n || rule.first); this.raids = o.r !== 0; } }
}
