// Remparts et portes : le tracé, les pans que l'on abat un par un, et leur allure selon le peuple et l'époque.
import * as T from 'three';
import { Kit } from './kit.js';
import { height, WATER } from './world.js';
import { TEAM } from './troops.js';
import { gift } from './gifts.js';
import { ageOf, civOf } from './ages.js';
import { rule } from './rules.js';

export const PAN = 11, GATE = 9, RAID = 'raid'; // longueur d'un pan, d'une porte ; RAID : ceux que tous les murs arrêtent
const HARD = [120, 250, 340, 430, 480, 540], PRICE = [1, 1, 1.5, 2.2, 3.2, 4.6];
const NAME = { gaul: 'Mur gaulois', viking: 'Levée palissadée', native: 'Palissade enduite', egypt: 'Enceinte de brique crue', persia: 'Enceinte de brique crue', china: 'Muraille de terre et de brique', japan: 'Enceinte de pierre et de plâtre' };
export const wallName = (civ, a) => (!a ? 'Palissade' : a === 1 ? NAME[civ] || 'Rempart de pierre' : ['Muraille crénelée', 'Enceinte bastionnée', 'Fortifications de brique', 'Barrière de béton'][a - 2]);
export const wallCost = (len, s) => { const a = ageOf(s), f = PRICE[a] * (gift(s).wall || 1); return a ? [Math.round(len * 0.08 * f), 0, Math.round(len * 0.42 * f), 0] : [Math.round(len * 0.32), 0, 0, 0]; };
const cross2 = (a, b, c, d) => a * d - b * c;

export class Walls {
  // o : { age(côté), civ(côté), changed() }
  constructor(scene, mat, o) { this.scene = scene; this.mat = mat; Object.assign(this, o); this.list = []; this.turn = 0; this.grid = null; this.open = new Map(); }
  get mine() { return this.list.filter(w => w.side === null); }
  length() { return this.mine.reduce((n, w) => n + w.p.filter(p => !p.own).reduce((a, p) => a + p.s1 - p.s0, 0), 0); }
  touch(shape) { this.open.clear(); if (shape) { this.grid = null; this.turn++; } }
  hard(w, gate) { return Math.round(HARD[this.age(w.side)] * (gate ? 0.75 : 1) * (w.side ? rule.foe : 1)); }

  /* ----- le tracé ----- */
  add(a, b, side = null, gates = [], code = '') {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = { a, b, L, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], side, g: [...gates].sort((x, y) => x - y), p: [], m: null, look: '' }; this.cut(w);
    for (const [i, p] of w.p.entries()) { const c = code[i]; if (c === undefined) continue; const k = c >= 'a' ? c.charCodeAt(0) - 97 : +c; p.hp = k ? p.max * Math.min(1, (k + 0.5) / 9.5) : 0; p.own = !k; } this.list.push(w); this.touch(1); return w;
  }
  drop(w) { w.gone = true; this.list.splice(this.list.indexOf(w), 1); this.hide(w); this.touch(1); }
  clear() { for (const w of this.list) this.hide(w); this.list = []; this.touch(1); }
  hide(w) { if (w.m) { this.scene.remove(w.m); w.m.geometry.dispose(); w.m = null; w.look = ''; } }
  cut(w) { // un pan tous les onze mètres, et les portes à leur place exacte
    const old = w.p, S = []; let at = 0; const solid = to => { const l = to - at; if (l < 0.4) return; const n = Math.max(1, Math.round(l / PAN)); for (let i = 0; i < n; i++) S.push([at + l * i / n, at + l * (i + 1) / n, 0]); at = to; };
    w.g = w.g.map(g => Math.min(w.L - Math.min(GATE, w.L) / 2, Math.max(Math.min(GATE, w.L) / 2, g))).filter((g, i, A) => !i || g - A[i - 1] > GATE - 0.5); for (const g of w.g) { solid(g - GATE / 2); const s0 = Math.max(at, g - GATE / 2), s1 = Math.min(w.L, g + GATE / 2); S.push([s0, s1, 1]); at = s1; } solid(w.L);
    w.p = S.map(([s0, s1, gate], i) => { const s = (s0 + s1) / 2, x = w.a[0] + w.u[0] * s, z = w.a[1] + w.u[1] * s, was = old.find(p => s >= p.s0 && s < p.s1), k = was ? was.hp / was.max : 1, max = this.hard(w, gate); return { pad: true, wall: w, i, s0, s1, gate: !!gate, x, z, h: height(x, z), ry: Math.atan2(-w.u[1], w.u[0]), max, hp: max * k, own: k <= 0, hit: -99 }; });
  }
  gateAt(w, s) { if (w.g.some(g => Math.abs(g - s) < GATE - 0.5)) return false; w.g = [...w.g, s].sort((a, b) => a - b); this.cut(w); this.touch(1); return true; }
  shutGate(w, p) { const s = (p.s0 + p.s1) / 2; w.g = w.g.filter(g => Math.abs(g - s) > 1); this.cut(w); this.touch(1); }
  resize() { for (const w of this.list) for (const p of w.p) { const k = p.hp / p.max; p.max = this.hard(w, p.gate); p.hp = p.max * k; } } // nouvelle époque : les murs se modernisent
  code(w) { return w.p.map(p => { const k = p.own ? 0 : Math.max(1, Math.min(9, Math.round(p.hp / p.max * 9))); return p.gate ? String.fromCharCode(97 + k) : k; }).join(''); }
  save(side = null) { return this.list.filter(w => w.side === side).map(w => [...w.a, ...w.b, w.g.map(g => +g.toFixed(1)), this.code(w)]); }
  load(L, side = null) { for (const q of Array.isArray(L) ? L.slice(0, 400) : []) { const n = q.slice(0, 4).map(Number); if (n.every(Number.isFinite) && Math.hypot(n[2] - n[0], n[3] - n[1]) > 2) this.add([n[0], n[1]], [n[2], n[3]], side, (Array.isArray(q[4]) ? q[4] : []).map(Number).filter(Number.isFinite), String(q[5] ?? '')); } }

  /* ----- qui passe, qui ne passe pas ----- */
  // tous les pans traversés par un trajet ; f rend vrai pour s'arrêter
  scan(ax, az, bx, bz, f, L = this.list) {
    const dx = bx - ax, dz = bz - az; for (const w of L) { const X = w.a[0] - ax, Z = w.a[1] - az, ex = w.b[0] - w.a[0], ez = w.b[1] - w.a[1], den = cross2(dx, dz, ex, ez); if (Math.abs(den) < 1e-9) continue; const t = cross2(X, Z, ex, ez) / den; if (t < 0 || t > 1) continue; const s = cross2(X, Z, dx, dz) / den * w.L; if (s < -0.7 || s > w.L + 0.7) continue; const p = w.p.find(p => s < p.s1) || w.p.at(-1); if (f(p, t, s)) return p; } return null;
  }
  closed(p, by) { return !p.own && !(p.gate && (by === undefined || p.wall.side === by)); }
  // un trajet droit bute-t-il ? une porte ouverte se passe par le milieu
  shut(ax, az, bx, bz, by) { return !!this.list.length && !!this.scan(ax, az, bx, bz, (p, t, s) => this.closed(p, by) || Math.abs(s - (p.s0 + p.s1) / 2) > 2.4); }
  between(ax, az, bx, bz, by, L) { return this.list.length ? this.scan(ax, az, bx, bz, p => this.closed(p, by), L) : null; }
  toll(p, by) { return p.wall.side === by || by === undefined ? 45 : p.own ? 14 : p.gate ? 22 : 28; } // prix d'un passage en force, en mailles de la carte des chemins
  // passages : portes à soi et brèches, avec un point de chaque côté
  doors(by) { const k = by === undefined ? 'tous' : by || 'moi'; if (!this.open.has(k)) { const L = []; for (const w of this.list) for (const p of w.p) if (!this.closed(p, by)) { const n = [-w.u[1] * 7, w.u[0] * 7]; L.push([[p.x + n[0], p.z + n[1]], [p.x - n[0], p.z - n[1]]]); } this.open.set(k, L); } return this.open.get(k); }
  // pans qui séparent deux mailles voisines de la carte des chemins
  edges(C, N, HALF) {
    if (this.grid) return this.grid; const M = this.grid = new Map(), mid = i => (i + 0.5) * C - HALF, cell = v => Math.floor((v + HALF) / C);
    for (const w of this.list) for (let j = Math.max(0, cell(Math.min(w.a[1], w.b[1])) - 1); j <= Math.min(N - 1, cell(Math.max(w.a[1], w.b[1])) + 1); j++) for (let i = Math.max(0, cell(Math.min(w.a[0], w.b[0])) - 1); i <= Math.min(N - 1, cell(Math.max(w.a[0], w.b[0])) + 1); i++) { const x = mid(i), z = mid(j); if (Math.abs(cross2(x - w.a[0], z - w.a[1], w.u[0], w.u[1])) > C * 1.5) continue; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) this.scan(x, z, x + a * C, z + b * C, p => { const k = (j * N + i) * 9 + (a + 1) * 3 + b + 1; if (!M.has(k)) M.set(k, []); M.get(k).push(p); }, [w]); }
    return M;
  }
  near(x, z, r) { return this.list.filter(w => { const s = Math.min(w.L, Math.max(0, (x - w.a[0]) * w.u[0] + (z - w.a[1]) * w.u[1])); return Math.hypot(w.a[0] + w.u[0] * s - x, w.a[1] + w.u[1] * s - z) < r; }); }
  at(x, z, r = 4) { let best = null; for (const w of this.near(x, z, r)) for (const p of w.p) { const d = Math.hypot(p.x - x, p.z - z); if (!best || d < best.d) best = { d, p }; } return best?.p || null; }

  /* ----- le temps ----- */
  step(dt, t) { for (const w of this.list) for (const p of w.p) if (!p.own && p.hp < p.max && t - p.hit > 20) { p.hp = Math.min(p.max, p.hp + p.max * 0.008 * dt); } }
  broken(L = this.mine) { return L.flatMap(w => w.p.filter(p => p.own || p.hp < p.max * 0.98)); }
  mendCost(L, s) { let n = 0; for (const p of L) n += (p.s1 - p.s0) * (p.own ? 0.7 : 0.5 * (1 - p.hp / p.max)); return wallCost(n, s); }
  mend(L) { for (const p of L) { p.hp = p.max; p.own = false; p.hit = -99; } this.touch(); }

  /* ----- affichage ----- */
  show(x, z, d) {
    let made = 0; for (const w of this.list) {
      const mx = (w.a[0] + w.b[0]) / 2, mz = (w.a[1] + w.b[1]) / 2, q = Math.hypot(mx - x, mz - z); if (q > 1900 + d * 1.6) { if (w.m) this.hide(w); continue; } if (q > 1400 + d * 1.2 || made > 3) continue;
      const a = this.age(w.side), civ = this.civ(w.side), look = `${civ}${a}/${w.p.map(p => (p.own ? 0 : p.hp < p.max * 0.5 ? 1 : 2) + (p.gate ? 'p' : '')).join('')}/${this.turn}`; if (w.look === look) continue; made++; const old = w.m, k = new Kit(Math.abs(Math.round(mx * 7 + mz * 3)) + 1); k.push(0, 0, 0); raise(k, w, civ, a, s => height(w.a[0] + w.u[0] * s, w.a[1] + w.u[1] * s), !this.list.some(q => q !== w && Math.hypot(q.a[0] - w.b[0], q.a[1] - w.b[1]) < 0.6));
      w.m = new T.Mesh(k.build(0), this.mat); w.m.position.set(w.a[0], 0, w.a[1]); w.m.rotation.y = Math.atan2(-w.u[1], w.u[0]); w.m.castShadow = w.m.receiveShadow = true; w.m.userData.wall = w; this.scene.add(w.m); w.m.updateMatrixWorld(); w.look = look; if (old) { this.scene.remove(old); old.geometry.dispose(); }
    }
  }
}

/* ---------- l'allure des murs ---------- */
const WOOD = '#8a6238', DARK = '#5a3d24', STONE = { gaul: '#c9bea8', rome: '#ddd1b6', greek: '#ebe2cd', egypt: '#dcbc86', persia: '#d0a974', india: '#cf9468', china: '#aaa296', japan: '#8f8a80', viking: '#b4aea2', native: '#cda878' };
const kind = (civ, a) => (!a ? 'pieux' : a === 1 && civ === 'gaul' ? 'gaulois' : a === 1 && (civ === 'viking' || civ === 'native') ? 'levee' : a === 3 ? 'bastion' : a === 4 ? 'brique' : a === 5 ? 'beton' : civ === 'japan' ? 'japon' : ['egypt', 'persia', 'india', 'native'].includes(civ) ? 'terre' : 'pierre');
const TOP = { pieux: 2.8, gaulois: 4, levee: 3.6, pierre: 4.4, terre: 4.6, japon: 4.4, bastion: 3.4, brique: 3.6, beton: 3.4 }, DEEP = { pieux: 0.5, gaulois: 1.9, levee: 1.6, pierre: 1.9, terre: 2.2, japon: 1.7, bastion: 4, brique: 1, beton: 0.5 };
const slope = (k, x0, x1, y0, y1, w0, w1, col, o) => { for (const s of [-1, 1]) k.quad(...(s > 0 ? [[x0, y0, w0 / 2], [x1, y0, w0 / 2], [x1, y1, w1 / 2], [x0, y1, w1 / 2]] : [[x1, y0, -w0 / 2], [x0, y0, -w0 / 2], [x0, y1, -w1 / 2], [x1, y1, -w1 / 2]]), col, o); for (const [x, q] of [[x0, -1], [x1, 1]]) { const A = [x, y0, w0 / 2 * q], B = [x, y0, -w0 / 2 * q], C = [x, y1, -w1 / 2 * q], D = [x, y1, w1 / 2 * q]; k.quad(A, B, C, D, col, o); } return k.quad([x0, y1, w1 / 2], [x1, y1, w1 / 2], [x1, y1, -w1 / 2], [x0, y1, -w1 / 2], col, o); };
const stake = (k, x, y, z, h, r, c) => k.cyl(x, y, z, r, r * 1.1, h, c, { seg: 5, jit: 0.16 }).cone(x, y + h, z, r, r * 2.6, c, { seg: 5, jit: 0.1 });

// H(s) : hauteur du sol à s mètres du départ ; last : le bout n'est pas repris par un autre mur
export function raise(k, w, civ, a, H, last = true) {
  const K = kind(civ, a), c = a === 3 ? (['rome', 'greek', 'egypt', 'persia', 'india', 'native', 'japan', 'china'].includes(civ) ? STONE[civ] : '#b87458') : a === 4 ? '#a9604a' : a === 5 ? '#b9bbb8' : STONE[civ], team = TEAM[civ] || '#b8442e', up = TOP[K] + (a === 2 ? 0.8 : 0), ground = s => Math.max(H(s), WATER - 7);
  const teeth = (x0, x1, y, D, low) => { const n = Math.max(1, Math.round((x1 - x0) / 1.25)), l = (x1 - x0) / n; for (let i = 0; i < n; i++) { if (low && i % 3) continue; const x = x0 + l * (i + 0.5); for (const s of [-1, 1]) { if (K === 'terre') k.box(x, y, s * (D / 2 - 0.2), l * 0.62, 0.5, 0.4, c).box(x, y + 0.5, s * (D / 2 - 0.2), l * 0.3, 0.35, 0.4, c); else k.box(x, y, s * (D / 2 - 0.2), l * 0.56, 0.85, 0.4, c); } } };
  const bit = (x0, x1, low) => { // un morceau de mur de deux à trois mètres
    const g0 = ground(x0), g1 = ground(x1), g = (g0 + g1) / 2, b = Math.min(g0, g1) - 1.6, t = g + up - (low ? 0.9 : 0), x = (x0 + x1) / 2, l = x1 - x0 + 0.02, D = DEEP[K]; if (g < WATER - 0.3) { const n = Math.round(l / 0.9); for (let i = 0; i < n; i++) stake(k, x0 + (i + 0.5) * l / n, ground(x0) - 1, (i % 2 - 0.5) * 0.4, WATER + 1.6 - ground(x0) + 1, 0.17, DARK); k.box(x, WATER + 0.7, 0, l, 0.2, 0.3, WOOD); return; } // dans l'eau : une estacade
    if (K === 'pieux') { const n = Math.max(2, Math.round(l / 0.56)); for (let i = 0; i < n; i++) if (!low || i % 3) { const f = (i + 0.5) / n; stake(k, x0 + l * f, g0 + (g1 - g0) * f - 0.8, 0, up + 0.5 + k.rand(-0.2, 0.2), 0.24, i % 2 ? WOOD : '#7a5530'); } k.beam([x0, g0 + 1.7, -0.32], [x1, g1 + 1.7, -0.32], 0.1, DARK, { seg: 4 }); }
    if (K === 'gaulois') { k.box(x, b, 0, l, t - 1.2 - b, D, c, { jit: 0.05 }); for (const y of [0.55, 1.35, 2.15]) for (let i = 0; i < 2; i++) k.box(x0 + l * (0.27 + i * 0.5) + (y > 1 && y < 2 ? l * 0.2 : 0), g + y, 0, 0.3, 0.3, D + 0.24, DARK); for (const s of low ? [1] : [-1, 1]) k.box(x, t - 1.2, s * (D / 2 - 0.1), l, 1.15, 0.14, WOOD, { jit: 0.12 }); for (const s of [-1, 1]) k.box(x0 + 0.1, t - 1.3, s * (D / 2 - 0.05), 0.2, 1.55, 0.26, DARK); }
    if (K === 'levee') { slope(k, x0, x1, b, g + 1.3, 5.4, 1.9, civ === 'viking' ? '#7f8f4c' : '#a08a5c', { jit: 0.05 }); const n = Math.max(2, Math.round(l / 0.55)); for (let i = 0; i < n; i++) if (!low || i % 3) stake(k, x0 + l * (i + 0.5) / n, g + 0.9, 0, 2.4 + k.rand(-0.15, 0.15), 0.24, civ === 'native' ? (i % 2 ? '#d3b083' : '#c7a274') : i % 2 ? WOOD : '#94683f'); if (civ === 'native') k.box(x, g + 1.2, 0, l, 1.5, 0.52, '#d8b98d'); }
    if (K === 'pierre') { k.box(x, b, 0, l, t - 0.9 - b, D, c, { jit: 0.04 }); for (let i = 0; i < 3; i++) k.box(k.rand(x0 + 0.4, x1 - 0.4), g + k.rand(0.1, up - 1.5), 0, k.rand(0.5, 0.9), k.rand(0.28, 0.42), D + 0.07, c, { jit: 0.14 }); k.box(x, t - 1.05, 0, l, 0.2, D + 0.22, c, { jit: 0.02 }); teeth(x0, x1, t - 0.85, D + 0.2, low); }
    if (K === 'terre') { slope(k, x0, x1, b, t - 0.85, D + 1.1, D, c, { jit: 0.05 }); k.box(x, g + up * 0.45, 0, l, 0.16, D + 0.72, civ === 'india' ? '#a9643f' : '#b98f5c'); teeth(x0, x1, t - 0.85, D, low); }
    if (K === 'japon') { slope(k, x0, x1, b, g + 1.9, D + 1.6, D, c, { jit: 0.12 }); k.box(x, g + 1.9, 0, l, t - g - 2.6, 0.7, '#f1ebdd', { jit: 0.02 }); k.box(x, g + 2.2, 0, 0.24, 0.5, 0.74, '#3a3732'); if (!low) { for (const s of [-1, 1]) k.quad([x0, t - 0.75, s * 0.95], [x1, t - 0.75, s * 0.95], [x1, t - 0.05, 0], [x0, t - 0.05, 0], '#4d545c', { jit: 0.08 }); k.box(x, t - 0.12, 0, l, 0.16, 0.22, '#5d656e'); } }
    if (K === 'bastion') { slope(k, x0, x1, b, t - 0.9, D + 2.2, D, c, { jit: 0.04 }); k.box(x, t - 1, 0, l, 0.2, D + 0.3, '#ded4be'); for (const s of low ? [1] : [-1, 1]) k.box(x, t - 0.8, s * (D / 2 - 0.4), l, 0.8, 0.8, c, { jit: 0.03 }); k.box(x, t - 0.82, 0, l, 0.06, D - 1.5, '#86a352'); }
    if (K === 'brique') { k.box(x, b, 0, l, t - 0.3 - b, 0.7, c, { jit: 0.05 }).box(x0 + 0.3, b, 0, 0.62, t + 0.15 - b, 1.05, '#8f4d3a').box(x0 + 0.3, t + 0.1, 0, 0.8, 0.2, 1.2, '#d9cfba'); if (!low) { k.box(x, t - 0.3, 0, l, 0.22, 0.95, '#d9cfba'); for (let i = 0; i < 4; i++) k.cone(x0 + l * (i + 0.5) / 4, t - 0.08, 0, 0.07, 0.65, '#33363a', { seg: 4 }); } k.box(x + 0.3, g + 1.7, 0, 0.16, 0.7, 0.74, '#2e2622'); }
    if (K === 'beton') { k.box(x, b, 0, l - 0.08, t - 0.8 - b, 0.34, c, { jit: 0.05 }).box(x, b, 0, l, g + 0.5 - b, 0.9, '#a3a5a2').box(x0 + 0.15, b, 0, 0.3, t - 0.55 - b, 0.5, '#8d908e'); if (!low) { k.beam([x0 + 0.15, t - 0.6, 0], [x0 + 0.15, t + 0.05, 0.4], 0.05, '#5c6166', { seg: 4 }); for (const q of [0.3, 0.65, 1]) k.beam([x0, t - 0.6 + q * 0.62, q * 0.4], [x1, t - 0.6 + q * 0.62, q * 0.4], 0.025, '#7e858b', { seg: 3 }); } }
  };
  const run = (s0, s1, low) => { const n = Math.max(1, Math.round((s1 - s0) / 2.75)); for (let i = 0; i < n; i++) bit(s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n, low); };
  const heap = (s0, s1) => { const wood = K === 'pieux' || K === 'levee'; for (let i = 0; i < 9; i++) { const x = k.rand(s0 + 0.6, s1 - 0.6), z = k.rand(-2.2, 2.2), r = k.rand(0.3, 0.75); if (wood) k.beam([x, ground(x) + 0.1, z], [x + k.rand(-1.4, 1.4), ground(x) + k.rand(0.2, 0.9), z + k.rand(-1, 1)], 0.17, WOOD, { seg: 5 }); else k.rock(x, ground(x) + r * 0.25, z, r, c, { jit: 0.15 }); } for (const [x, e] of [[s0, 1], [s1, -1]]) if (!wood) k.rock(x + e * 0.5, ground(x) + 0.7, 0, 1.15, c); };
  const door = (s0, s1, low) => { // deux piles, un passage de cinq mètres, un linteau
    const m = (s0 + s1) / 2, g = Math.max(ground(m), WATER + 0.4), R = 2.5, D = DEEP[K]; if (s0 < m - R - 1.4) run(s0, m - R - 1.4, low); if (s1 > m + R + 1.4) run(m + R + 1.4, s1, low); const b = Math.min(ground(m - R), ground(m + R)) - 1.4;
    if (K === 'pieux' || K === 'levee') { for (const s of [-1, 1]) { stake(k, m + s * (R + 0.35), b, 0, g - b + 4, 0.34, DARK); stake(k, m + s * (R + 1.1), b, 0, g - b + 3.4, 0.3, WOOD); k.box(m + s * (R - 0.15), g + 0.1, s * 1.1 + 0.2, 0.14, 2.7, 2.1, WOOD, { ry: s * 0.25 }); } k.box(m, g + 3.5, 0, R * 2 + 1.3, 0.36, 0.5, DARK); k.quad([m - 0.6, g + 2.4, 0.3], [m + 0.6, g + 2.4, 0.3], [m + 0.6, g + 3.5, 0.3], [m - 0.6, g + 3.5, 0.3], team); return; }
    if (K === 'beton') { for (const s of [-1, 1]) k.box(m + s * (R + 0.7), b, 0, 1.3, g - b + 3.2, 1.5, '#9a9d9a').box(m + s * (R + 0.7), g + 3.2, 0, 1.5, 0.2, 1.7, team).box(m + s * (R + 0.7), g + 2.2, 0.78, 0.5, 0.5, 0.06, '#ffe6a8', { glow: 1 }); for (let i = 0; i < 5; i++) k.box(m - R + 0.5 + i, g + 1, 0.4, 1, 0.16, 0.16, i % 2 ? '#d84a35' : '#f4f1ea'); return; }
    const t = up + (a === 3 ? 0.8 : 1), dp = K === 'brique' ? 1.7 : K === 'bastion' ? D * 0.8 : D + 0.7, col = K === 'brique' ? '#d9cfba' : c; for (const s of [-1, 1]) { k.box(m + s * (R + 0.75), b, 0, 1.5, g - b + t, dp, col, { jit: 0.04 }); if (K === 'gaulois') k.box(m + s * (R + 0.75), g + t, 0, 1.8, 0.2, dp + 0.3, DARK); else if (K !== 'japon') { k.box(m + s * (R + 0.75), g + t, 0, 1.75, 0.22, dp + 0.3, col); for (const q of [-0.55, 0.55]) k.box(m + s * (R + 0.75) + q, g + t + 0.2, 0, 0.5, 0.6, dp, col); } k.box(m + s * (R - 0.12), g + 0.1, s * (dp / 2 + 0.6), 0.16, 2.9, 2.2, K === 'brique' ? '#33363a' : WOOD, { ry: s * 0.2 }); }
    k.box(m, g + 3.3, 0, R * 2, Math.max(0.5, t - 3.7), dp - 0.3, K === 'gaulois' ? WOOD : col, { jit: 0.03 }); if (K === 'japon') { for (const s of [-1, 1]) k.quad([m - R - 2, g + t - 0.3, s * (dp / 2 + 0.9)], [m + R + 2, g + t - 0.3, s * (dp / 2 + 0.9)], [m + R + 1.2, g + t + 1.1, 0], [m - R - 1.2, g + t + 1.1, 0], '#4d545c'); } else if (K === 'pierre' || K === 'terre') teeth(m - R, m + R, g + t - 0.4, dp - 0.3, 0);
    for (const s of [-1, 1]) for (const q of [-1, 1]) { const z = q * (dp / 2 + 0.06), x = m + s * (R + 0.75); k.quad([x - 0.42, g + 1.9, z], [x + 0.42, g + 1.9, z], [x + 0.42, g + 3.7, z], [x - 0.42, g + 3.7, z], team); }
  };
  const tower = s => { // au bout de chaque tronçon : un appui rond, carré ou bastionné
    const g = ground(s), b = g - 2; if (g < WATER - 0.3) { stake(k, s, b, 0, WATER + 2.6 - b, 0.4, DARK); return; } const R = DEEP[K] / 2 + 0.7, h = up + 1.1;
    if (K === 'pieux') { for (let i = 0; i < 5; i++) stake(k, s + Math.cos(i * 1.257) * 0.42, g - 0.8, Math.sin(i * 1.257) * 0.42, up + 1.2, 0.26, i % 2 ? WOOD : DARK); return; }
    if (K === 'gaulois' || K === 'levee') { for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(s + x * 1.2, b, z * 1.2, 0.3, h + 2.2 - 0.2, 0.3, DARK); k.box(s, g + (K === 'levee' ? 0.6 : 0), 0, 2.5, h - 1.2, 2.5, K === 'levee' ? WOOD : c, { jit: 0.05 }).box(s, g + h - 0.8, 0, 3, 0.2, 3, DARK); for (const q of [-1, 1]) k.box(s, g + h - 0.6, q * 1.4, 3, 0.7, 0.12, WOOD).box(s + q * 1.4, g + h - 0.6, 0, 0.12, 0.7, 3, WOOD); k.pyr(s, g + h + 0.5, 0, 3.6, 1.6, '#b08d52', { rows: 3 }); return; }
    if (K === 'japon') { k.cyl(s, b, 0, 2, 2.9, g + 2.4 - b, c, { seg: 4, flat: 1, ry: Math.PI / 4 }).box(s, g + 2.4, 0, 2.6, 2, 2.6, '#f1ebdd').box(s, g + 3, 0, 1.2, 0.5, 2.66, '#3a3732').pyr(s, g + 4.4, 0, 4.2, 1.7, '#4d545c', { rows: 4 }); return; }
    if (K === 'terre') { k.cyl(s, b, 0, R * 1.2, R * 1.6, g + h - b, c, { seg: 4, flat: 1, ry: Math.PI / 4, jit: 0.03 }).box(s, g + h, 0, R * 1.85, 0.2, R * 1.85, c); for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || z) k.box(s + x * R * 0.75, g + h + 0.2, z * R * 0.75, 0.55, 0.75, 0.55, c); return; }
    if (K === 'bastion') { k.cyl(s, b, 0, 3.4, 4.6, g + up - 0.8 - b, c, { seg: 6, flat: 1, jit: 0.03 }).cyl(s, g + up - 0.9, 0, 3.6, 3.6, 0.22, '#ded4be', { seg: 6, flat: 1 }).cyl(s, g + up - 0.75, 0, 3.3, 3.3, 0.55, c, { seg: 6, flat: 1 }).cyl(s, g + up - 0.2, 0, 0.75, 0.75, 1.9, '#ded4be', { seg: 7 }).cone(s, g + up + 1.7, 0, 1, 0.95, '#5b5550', { seg: 7 }); return; }
    if (K === 'brique') { k.cyl(s, b, 0, 1.35, 1.45, g + up + 0.7 - b, c, { seg: 10, jit: 0.03 }).cyl(s, g + up + 0.6, 0, 1.6, 1.6, 0.22, '#d9cfba', { seg: 10 }).cone(s, g + up + 0.8, 0, 1.7, 1.5, '#55606b', { seg: 10 }); return; }
    if (K === 'beton') { k.box(s, b, 0, 1.5, g + 3.6 - b, 1.5, '#a3a5a2').box(s, g + 3.6, 0, 2.3, 1.2, 2.3, '#8fb4c4').box(s, g + 4.8, 0, 2.7, 0.2, 2.7, '#6d7276').beam([s, g + 5, 0], [s, g + 7, 0], 0.05, '#5c6166', { seg: 4 }).box(s, g + 4.1, 1.18, 1.4, 0.4, 0.05, '#ffe6a8', { glow: 1 }); return; }
    k.cyl(s, b, 0, R, R * 1.12, g + h - 0.3 - b, c, { seg: 10, jit: 0.03 }).cyl(s, g + h - 0.4, 0, R + 0.25, R + 0.25, 0.3, c, { seg: 10 }); if (a === 2 && civ === 'gaul') k.cone(s, g + h - 0.1, 0, R + 0.5, 2.6, '#5d6a78', { seg: 10 }); else for (let i = 0; i < 7; i++) k.box(s + Math.cos(i * 0.898) * (R - 0.05), g + h - 0.1, Math.sin(i * 0.898) * (R - 0.05), 0.6, 0.8, 0.45, c, { ry: -i * 0.898 + Math.PI / 2 });
  };
  for (const p of w.p) { const low = p.hp < p.max * 0.5; if (p.own) heap(p.s0, p.s1); else if (p.gate) door(p.s0, p.s1, low); else run(p.s0, p.s1, low); if (p.own || !low) continue; heap(p.s0 + 1, p.s1 - 1); } tower(0); if (last) tower(w.L);
}
