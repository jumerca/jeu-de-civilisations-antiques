// Caravanes : chaque marché commerce avec le plus lointain marché de vos autres villes, ou avec un avant-poste conquis.
import * as T from 'three';
import { Kit } from './kit.js';
import { route } from './war.js';
const FAR = 1100, NEAR = 85, MAX = 26, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const worth = (d, post) => (5 + Math.min(d, FAR) / 60) * (post ? 0.6 : 1); // or par minute, avant l'époque
// markets : [{x, z, town}] · posts : [{x, z}] ; une route par marché, deux au plus vers le même endroit
export function pairs(markets, posts) {
  const L = [], seen = new Set(), load = new Map(), pick = (m, G, post) => { let b = null; for (const o of G) { const d = far(m, o); if (o === m || d < NEAR || d > FAR || (!post && o.town === m.town) || (load.get(o) || 0) > 1) continue; if (!b || d > b.d) b = { o, d }; } return b && { a: m, b: b.o, d: b.d, post }; };
  for (const m of markets) { const r = pick(m, markets, false) || pick(m, posts, true); if (!r) continue; const k = [`${r.a.x},${r.a.z}`, `${r.b.x},${r.b.z}`].sort().join('/'); if (seen.has(k)) continue; seen.add(k); load.set(r.b, (load.get(r.b) || 0) + 1); L.push({ ...r, k, gold: worth(r.d, r.post) }); } return L;
}
function wagon(k, a) {
  if (a > 4) { k.box(0, 0.55, -0.5, 2, 2.1, 4.2, '#f4f1ea').box(0, 0.55, 2.3, 1.9, 1.6, 1.3, '#c8352c').box(0, 1.35, 2.92, 1.6, 0.6, 0.1, '#2a3540').box(0, 1.4, -0.5, 2.06, 0.5, 4.2, '#e0a52a'); for (const s of [-1, 1]) for (const z of [-1.9, -0.8, 2.2]) k.cyl(s * 0.95, 0.45, z, 0.45, 0.45, 0.3, '#22252a', { rz: 1.571, seg: 10 }); return; }
  k.box(0, 0.8, -1.3, 1.5, 0.18, 2.6, '#94683f').box(0, 0.95, -2.5, 1.5, 0.5, 0.12, '#7a5230'); for (const s of [-1, 1]) { k.box(s * 0.72, 0.95, -1.3, 0.1, 0.5, 2.6, '#7a5230').beam([s * 0.5, 0.95, 0], [s * 0.35, 1.05, 2.1], 0.06, '#7a5230'); for (const z of a > 2 ? [-2.1, -0.5] : [-1.4]) { k.cyl(s * 0.95, 0.72, z, 0.72, 0.72, 0.14, '#6b4a2a', { rz: 1.571, seg: 12 }).cyl(s * 1, 0.72, z, 0.2, 0.2, 0.2, '#e0b45a', { rz: 1.571, seg: 8 }); } }
  if (a > 1) { for (let i = 0; i < 7; i++) { const u = i / 6 * Math.PI, w = (i + 1) / 6 * Math.PI; if (i < 6) k.quad([Math.cos(u) * 0.8, 1.3 + Math.sin(u) * 1, -2.55], [Math.cos(w) * 0.8, 1.3 + Math.sin(w) * 1, -2.55], [Math.cos(w) * 0.8, 1.3 + Math.sin(w) * 1, -0.1], [Math.cos(u) * 0.8, 1.3 + Math.sin(u) * 1, -0.1], '#f4ead2'); } } else { for (const [x, z, c] of [[-0.35, -1.9, '#d8b070'], [0.35, -1.8, '#c8402f'], [0, -0.9, '#e6cf96'], [-0.4, -0.7, '#3f7f8a'], [0.42, -0.8, '#d9a23a']]) k.ball(x, 1.25, z, 0.42, c, { det: 0, sy: 0.85 }); }
  const H = '#8a5a3a'; k.ball(0, 1.5, 2.1, 1, H, { det: 1, sx: 0.42, sy: 0.5, sz: 1.05 }).beam([0, 1.7, 2.8], [0, 2.5, 3.35], 0.24, H, { r2: 0.18 }).ball(0, 2.6, 3.55, 0.22, H, { det: 0, sz: 1.8 }).beam([0, 1.9, 2.55], [0, 2.8, 3.15], 0.09, '#2a1c14').beam([0, 1.7, 1.2], [0, 0.8, 0.95], 0.1, '#2a1c14'); for (const s of [-1, 1]) for (const z of [1.5, 2.75]) k.beam([s * 0.24, 0, z + s * 0.18], [s * 0.24, 1.35, z], 0.09, '#5a3620', { r2: 0.13 });
  k.cyl(0, 1, -0.15, 0.32, 0.24, 0.85, '#b8442e', { seg: 8 }).ball(0, 2.08, -0.15, 0.23, '#d9a27a', { det: 1 }).cone(0, 2.2, -0.15, 0.42, 0.3, '#e0c07a', { seg: 9 });
}
export class Trade {
  constructor(scene, mat, ground) { this.ground = ground; this.scene = scene; this.mat = mat; this.G = {}; this.m = null; this.L = []; this.t = 0; this.paths = new Map(); this.o = new T.Object3D(); this.o.rotation.order = 'YXZ'; }
  dress(a) { const e = a > 4 ? 5 : a > 1 ? 3 : 1; if (this.era === e) return; this.era = e; if (this.m) { this.scene.remove(this.m); this.m.dispose(); } const k = new Kit(17); wagon(k, e); this.G[e] ||= k.build(0); this.m = new T.InstancedMesh(this.G[e], this.mat, MAX); this.m.castShadow = true; this.m.frustumCulled = false; this.m.count = 0; this.scene.add(this.m); }
  set(L, age) { this.dress(age); this.L = L; for (const k of this.paths.keys()) if (!L.some(r => r.k === k)) this.paths.delete(k); }
  get gold() { return this.L.reduce((s, r) => s + r.gold, 0); }
  forget() { this.paths.clear(); }
  step(dt, links, at) { // un seul chemin calculé à la fois ; les chariots font l'aller-retour
    this.t += dt; if (!this.m) return; let n = 0; const todo = this.L.find(r => !this.paths.has(r.k)); if (todo && (this.wait = (this.wait || 0) + dt) > 0.4) { this.wait = 0; const a = [todo.a.x, todo.a.z], P = [a, ...route(a, [todo.b.x, todo.b.z], links(), false)].map(p => [p[0], p[1]]), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.paths.set(todo.k, { P, S, len: Math.max(1, S.at(-1)) }); }
    const v = this.era > 4 ? 13 : 5; for (const r of this.L) { const W = this.paths.get(r.k); if (!W) continue; const c = Math.min(3, 1 + Math.floor(W.len / 260)); for (let j = 0; j < c && n < MAX; j++) { let s = (this.t * v + j * 2 * W.len / c + W.len * 0.3) % (2 * W.len); const back = s > W.len; if (back) s = 2 * W.len - s; let i = 1; while (i < W.P.length - 1 && W.S[i] < s) i++; const A = W.P[i - 1], B = W.P[i], l = Math.max(0.01, W.S[i] - W.S[i - 1]), u = Math.min(1, Math.max(0, (s - W.S[i - 1]) / l)), dx = (B[0] - A[0]) / l * (back ? -1 : 1), dz = (B[1] - A[1]) / l * (back ? -1 : 1), x = A[0] + (B[0] - A[0]) * u + dz * 1.1, z = A[1] + (B[1] - A[1]) * u - dx * 1.1; if (Math.hypot(x - at.x, z - at.z) > 260 + at.d) continue; const y = this.ground(x, z), y2 = this.ground(x + dx * 2, z + dz * 2), O = this.o; O.position.set(x, y + Math.abs(Math.sin(this.t * 5 + j)) * 0.05, z); O.rotation.set(-Math.atan2(y2 - y, 2), Math.atan2(dx, dz), 0); O.scale.setScalar(this.era > 4 ? 1 : 1.15); O.updateMatrix(); this.m.setMatrixAt(n++, O.matrix); } }
    this.m.count = at.d > 560 ? 0 : n; this.m.instanceMatrix.needsUpdate = true;
  }
}
