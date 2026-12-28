// Les faubourgs : autour de chaque ville, des rues de maisons poussent toutes seules avec la population. Aucun bouton ici.
import * as T from 'three';
import { Kit, rng } from './kit.js';
import { height, noise, soil } from './world.js';
import { TYPE, model } from './build.js';
import { ageOf } from './ages.js';

// maisons d'une capitale selon l'époque : au départ, par bâtiment posé, au plus
const BASE = [16, 56, 105, 165, 225, 290], EACH = [2, 3.4, 4.6, 5.6, 6.4, 7], TOP = [44, 180, 310, 440, 580, 720], CELL = 24;
export const housesFor = (age, built, capital = true) => Math.round(Math.min(TOP[age] * (capital ? 1 : 0.55), (capital ? BASE[age] : BASE[age] * 0.4 * Math.min(1, built / 6)) + EACH[age] * built));

// rangées de maisons, dos à dos, coupées par six avenues : toujours les mêmes pour une ville donnée
function streets(q) {
  const r = rng(q.seed), L = []; for (let j = 0; j < 25; j++) {
    const R = q.r0 + (j >> 1) * 28 + (j % 2) * 11.5, m = Math.floor(6.283 * R / 13.4); for (let i = 0; i < m; i++) {
      const a = (i + 0.5 + (j % 2) * 0.3) / m * 6.283, u = r(), v = r(), w = r(), k = r(); if (Math.abs(Math.sin(3 * (a - q.ry))) / 3 * R < 6.2 || k < 0.06) continue; const d = R + (u - 0.5) * 1.6;
      L.push({ x: q.x + Math.sin(a) * d, z: q.z + Math.cos(a) * d, a: a + (j % 2 ? 0 : Math.PI) + (v - 0.5) * 0.12, v: Math.floor(w * 6), o: d * (0.76 + 0.5 * noise(Math.sin(a) * 1.8 + q.seed % 97, Math.cos(a) * 1.8 + 31)), t: Math.floor(k * 90) % 6 });
    }
  }
  return L.sort((a, b) => a.o - b.o);
}
const ends = h => { const c = Math.cos(h.a), s = Math.sin(h.a); return [[-5.6, -4.6], [5.6, -4.6], [-5.6, 4.6], [5.6, 4.6]].map(([i, j]) => [h.x + i * c + j * s, h.z - i * s + j * c]); };

/* ---------- deux dessins par maison : le vrai modèle de près, un volume simple de loin ---------- */
const join = L => { const g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['glow', 1]]) { const A = L.map(q => q.attributes[k].array), o = new Float32Array(A.reduce((s, a) => s + a.length, 0)); let i = 0; for (const a of A) { o.set(a, i); i += a.length; } g.setAttribute(k, new T.BufferAttribute(o, n)); } return g; };
const plinth = (b, c) => { const k = new Kit(2); k.box((b.min.x + b.max.x) / 2, -2.4, (b.min.z + b.max.z) / 2, (b.max.x - b.min.x) * 0.86, 2.46, (b.max.z - b.min.z) * 0.86, c, { jit: 0.04 }); return k.build(0); };
// le modèle vu bien à plat depuis une direction : pour chaque case, la couleur, la lueur et la profondeur de ce qui est devant
function flat(g, n, m, u, v, w, s, box) {
  const P = g.attributes.position.array, C = g.attributes.color.array, G = g.attributes.glow.array, D = new Float32Array(n * m).fill(-1e9), K = new Float32Array(n * m * 4), [u0, u1, v0, v1] = box, U = q => (q - u0) / (u1 - u0) * n - 0.5, V = q => (q - v0) / (v1 - v0) * m - 0.5;
  for (let i = 0; i < P.length; i += 9) {
    const ax = U(P[i + u]), ay = V(P[i + v]), bx = U(P[i + 3 + u]), by = V(P[i + 3 + v]), cx = U(P[i + 6 + u]), cy = V(P[i + 6 + v]), S = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(S) < 1e-6) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(m - 1, Math.floor(Math.max(ay, by, cy))); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(n - 1, Math.floor(Math.max(ax, bx, cx))); x++) {
      const e = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / S, f = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / S, h = 1 - e - f; if (e < -1e-4 || f < -1e-4 || h < -1e-4) continue; const d = (P[i + w] * e + P[i + 3 + w] * f + P[i + 6 + w] * h) * s, k = y * n + x; if (d <= D[k]) continue; D[k] = d; for (let q = 0; q < 3; q++) K[k * 4 + q] = C[i + q] * e + C[i + 3 + q] * f + C[i + 6 + q] * h; K[k * 4 + 3] = G[i / 3];
    }
  }
  return { D, K };
}
// de loin : le relief du toit et quatre façades, avec une image peinte d'après le vrai modèle, en moins de trois cents triangles
const W = 64, SHEET = [W * 3, W * 2], SPOT = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]], srgb = v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
function paste(px, v, spot) { // vue à plat recopiée dans l'image ; les vides prennent la couleur voisine
  const m = [0, 0, 0]; let t = 0; for (let k = 0; k < W * W; k++) if (v.D[k] > -1e8) { for (let q = 0; q < 3; q++) m[q] += v.K[k * 4 + q]; t++; } for (let q = 0; q < 3; q++) m[q] /= t || 1;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let k = y * W + x; for (let r = 1; r < 6 && !(v.D[k] > -1e8); r++) for (const [i, j] of [[0, -r], [r, 0], [-r, 0], [0, r]]) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < W && v.D[Y * W + X] > -1e8) { k = Y * W + X; break; } } const ok = v.D[k] > -1e8, o = ((SPOT[spot][1] * W + y) * SHEET[0] + SPOT[spot][0] * W + x) * 4, g = ok ? v.K[k * 4 + 3] : 0; for (let q = 0; q < 3; q++) px[o + q] = srgb(Math.max(0, Math.min(1, ok ? v.K[k * 4 + q] : m[q]))); px[o + 3] = g > 0.8 && g < 1.5 ? 255 : 0; }
}
function rough(g, b) {
  const H = b.max.y, F = W, px = new Uint8Array(SHEET[0] * SHEET[1] * 4), top = flat(g, F, F, 0, 2, 1, 1, [b.min.x, b.max.x, b.min.z, b.max.z]), tall = (i, j) => top.D[j * F + i]; paste(px, top, 0);
  let i0 = F, i1 = -1, j0 = F, j1 = -1; for (const need of [0.4, 0.2, 0.02]) { for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) if (tall(i, j) > H * need) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); } if (i1 - i0 > 9 && j1 - j0 > 9) break; }
  const X = i => b.min.x + (b.max.x - b.min.x) * i / F, Z = j => b.min.z + (b.max.z - b.min.z) * j / F, x0 = X(i0), x1 = X(i1 + 1), z0 = Z(j0), z1 = Z(j1 + 1), N = 9, P = [], A = [], C = [], V = [], hs = [], uv = (s, u, v) => [(SPOT[s][0] * W + 0.7 + u * (W - 1.4)) / SHEET[0], (SPOT[s][1] * W + 0.7 + v * (W - 1.4)) / SHEET[1]];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const I = Math.min(i1, Math.max(i0, Math.round(i0 - 0.5 + (i1 + 1 - i0) * i / N))), J = Math.min(j1, Math.max(j0, Math.round(j0 - 0.5 + (j1 + 1 - j0) * j / N))); let h = 0; for (const [a, c] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) h = Math.max(h, tall(Math.min(i1, Math.max(i0, I + a)), Math.min(j1, Math.max(j0, J + c)))); hs.push(Math.max(0.2, h)); }
  const quad = (q, t) => { const [a, c, , e] = q, n = new T.Vector3(...c).sub(new T.Vector3(...a)).cross(new T.Vector3(...e).sub(new T.Vector3(...a))).normalize(); for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); V.push(...t[k]); A.push(n.x, n.y, n.z); C.push(1, 1, 1); } };
  const at = (i, j) => hs[j * (N + 1) + i], roof = (i, j) => [[x0 + (x1 - x0) * i / N, at(i, j), z0 + (z1 - z0) * j / N], uv(0, (i0 + (i1 + 1 - i0) * i / N) / F, (j0 + (j1 + 1 - j0) * j / N) / F)]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = [roof(i, j + 1), roof(i + 1, j + 1), roof(i + 1, j), roof(i, j)]; quad(q.map(e => e[0]), q.map(e => e[1])); }
  [[0, 2, 1, x0, x1, z1], [0, 2, -1, x0, x1, z0], [2, 0, 1, z0, z1, x1], [2, 0, -1, z0, z1, x0]].forEach(([u, w, s, a0, a1, q], f) => {
    const E = i => (w === 2 ? at(i, s > 0 ? N : 0) : at(s > 0 ? N : 0, i)), up = Math.max(...Array.from({ length: N + 1 }, (_, i) => E(i))); paste(px, flat(g, W, W, u, 1, w, s, [a0, a1, 0, up]), f + 1);
    const pt = (i, y) => { const a = a0 + (a1 - a0) * i / N; return [w === 2 ? [a, y, q] : [q, y, a], uv(f + 1, i / N, Math.max(0, y) / up)]; }, face = L => { if ((w === 2) !== (s > 0)) L = [L[1], L[0], L[3], L[2]]; quad(L.map(e => e[0]), L.map(e => e[1])); };
    for (let i = 0; i < N; i++) face([pt(i, 0), pt(i + 1, 0), pt(i + 1, E(i + 1)), pt(i, E(i))]); face([pt(0, -2.2), pt(N, -2.2), pt(N, 0), pt(0, 0)]);
  });
  const o = new T.BufferGeometry(); for (const [k, L, n] of [['position', P, 3], ['normal', A, 3], ['color', C, 3], ['uv', V, 2], ['glow', new Array(P.length / 3).fill(0), 1]]) o.setAttribute(k, new T.Float32BufferAttribute(L, n));
  const t = o.userData.sheet = new T.DataTexture(px, ...SHEET, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return o;
}

// o : { free(x, z, a) la place est-elle libre, paint(image) la matière des maisons lointaines, touch(x, z, r) le sol à refaire }
export class Suburbs {
  constructor(scene, mat, o) { Object.assign(this, o); this.scene = scene; this.mat = mat; this.list = new Map(); this.grid = new Map(); this.pools = new Map(); this.geos = new Map(); this.skins = new Map(); this.last = null; this.tints = ['#ffffff', '#fff3e0', '#f2ece2', '#ffe9d2', '#eef2e6', '#f7e2cf'].map(c => new T.Color(c)); this.o3 = new T.Object3D(); soil.at = (x, z) => this.soil(x, z); }
  reset() { this.list.clear(); this.grid.clear(); this.last = null; for (const p of this.pools.values()) p.m.count = 0; }
  key(x, z) { return Math.floor(x / CELL) * 4096 + Math.floor(z / CELL); }
  each(h, f) { for (let i = Math.floor((h.x - 12) / CELL); i <= Math.floor((h.x + 12) / CELL); i++) for (let j = Math.floor((h.z - 12) / CELL); j <= Math.floor((h.z + 12) / CELL); j++) f(i * 4096 + j); }
  at(x, z, r) { const L = this.grid.get(this.key(x, z)); return !!L && L.some(h => Math.hypot(h.x - x, h.z - z) < r); }
  soil(x, z) { const L = this.grid.get(this.key(x, z)); if (!L) return 0; let d = 99; for (const h of L) d = Math.min(d, Math.hypot(h.x - x, h.z - z)); return Math.max(0, Math.min(1, (11.5 - d) / 4)); }
  near(x, z, r) { const S = new Set(); for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const h of this.grid.get(i * 4096 + j) || []) S.add(h.r); return S; }
  // une ville : { id, x, z, ry, seed, r0, state, n, rev } ; rien ne bouge tant que rev, n et l'époque restent les mêmes
  town(t, quiet) {
    let q = this.list.get(t.id); if (!q || q.x !== t.x || q.z !== t.z || q.seed !== t.seed) { if (q) this.leave(t.id); q = { ...t, sig: '', on: [] }; q.all = streets(q); this.list.set(t.id, q); } const sig = `${t.n}/${t.rev}`; if (q.state !== t.state) { q.state = t.state; this.last = null; } if (q.sig === sig) return false; q.sig = sig; q.n = t.n;
    const old = new Set(q.on), now = []; for (const h of q.all) { if (now.length >= t.n) break; if (h.ok === undefined) { const E = ends(h), H = E.map(p => height(...p)), lo = Math.min(...H), hi = Math.max(...H); h.ok = lo > 1.95 && hi < 75 && hi - lo < 2.7; h.y = lo + (hi - lo) * 0.55; h.r = { x: h.x, z: h.z, w: 5.6, d: 4.6, a: h.a, h: h.y }; } if (h.ok && this.free(h)) now.push(h); }
    const fresh = new Set(now); q.on = now; for (const h of old) if (!fresh.has(h)) { this.each(h, k => { const L = this.grid.get(k), i = L?.indexOf(h) ?? -1; if (i >= 0) L.splice(i, 1); }); if (!quiet) this.touch(h.x, h.z, 13); } for (const h of now) if (!old.has(h)) { this.each(h, k => { if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(h); }); if (!quiet) this.touch(h.x, h.z, 13); }
    q.r = now.length ? Math.max(...now.map(h => Math.hypot(h.x - q.x, h.z - q.z))) : 0; this.last = null; return true;
  }
  leave(id) { const q = this.list.get(id); if (!q) return; this.list.delete(id); for (const h of q.on) { this.each(h, k => { const L = this.grid.get(k), i = L?.indexOf(h) ?? -1; if (i >= 0) L.splice(i, 1); }); this.touch(h.x, h.z, 13); } this.last = null; }
  geo(s, v, far) { const k = `${s}/${v}/${far}`; let g = this.geos.get(k); if (!g) { const m = model('maison', s, v); g = far ? rough(m.g, m.bb) : join([plinth(m.bb, ageOf(s) > 3 ? '#8d8a84' : '#9a8a70'), m.g]); this.geos.set(k, g); } return g; }
  update(cam, t, d, light) {
    const L = this.last, c = cam.position, ux = (t.x - c.x) / (Math.hypot(t.x - c.x, t.z - c.z) || 1), uz = (t.z - c.z) / (Math.hypot(t.x - c.x, t.z - c.z) || 1); if (L && Math.hypot(c.x - L[0], c.z - L[1]) < 9 + d * 0.06 && Math.abs(d / L[2] - 1) < 0.15 && ux * L[3] + uz * L[4] > 0.94) return; this.last = [c.x, c.z, d, ux, uz]; const close = [], rest = [], near = d > 520 ? 0 : light ? 40 : 90, end = 1500 + d * 3;
    for (const q of this.list.values()) { if (Math.hypot(q.x - t.x, q.z - t.z) > end) continue; for (const h of q.on) { const e = Math.hypot(h.x - c.x, h.z - c.z, h.y - c.y) + ((h.x - c.x) * ux + (h.z - c.z) * uz < -8 ? 400 : 0); (e < 210 ? close : rest).push([e, h, q.state]); } } close.sort((a, b) => a[0] - b[0]); rest.push(...close.splice(near));
    const N = new Map(), put = (h, s, far) => { const v = h.v % TYPE.maison.vars, k = `${s}/${v}/${far}`; if (!N.has(k)) N.set(k, { s, v, far, L: [] }); N.get(k).L.push(h); }; for (const [, h, s] of close) put(h, s, 0); for (const [, h, s] of rest) put(h, s, 1);
    for (const [k, p] of this.pools) if (!N.has(k)) { this.scene.remove(p.m); p.m.dispose(); this.pools.delete(k); const g = this.geos.get(k); if (g) { g.dispose(); this.geos.delete(k); g.userData.sheet?.dispose(); this.skins.get(k)?.dispose(); this.skins.delete(k); } }
    for (const [k, { s, v, far, L }] of N) { let p = this.pools.get(k); if (!p || p.cap < L.length) { if (p) { this.scene.remove(p.m); p.m.dispose(); } const cap = Math.ceil(L.length * 1.4) + 8, g = this.geo(s, v, far); if (far && !this.skins.has(k)) this.skins.set(k, this.paint(g.userData.sheet)); const m = new T.InstancedMesh(g, far ? this.skins.get(k) : this.mat, cap); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m); this.pools.set(k, p = { m, cap }); } const o = this.o3; L.forEach((h, i) => { o.position.set(h.x, h.y, h.z); o.rotation.y = h.a; o.updateMatrix(); p.m.setMatrixAt(i, o.matrix); p.m.setColorAt(i, this.tints[h.t]); }); p.m.count = L.length; p.m.instanceMatrix.needsUpdate = true; p.m.instanceColor.needsUpdate = true; }
  }
}
