// Arbres, rochers, herbes : tout est instancié.
import * as T from 'three';
import { Kit, rng } from './kit.js';
import { palm, farPalm } from './egypt.js';
import { height, noise, riverZ, smooth, forest, humid, EDGES } from './world.js';

function treeGeos() {
  const G = {}, tone = (k, y0, y1) => { for (let i = 0; i < k.C.length; i += 3) { const t = Math.min(1, Math.max(0, (k.P[i + 1] - y0) / (y1 - y0))), f = 0.62 + t * 0.55; k.C[i] *= f; k.C[i + 1] *= f; k.C[i + 2] *= f * (1 - t * 0.12); } };
  let k = new Kit(3); // chêne
  k.cyl(0, -0.4, 0, 0.22, 0.38, 2.8, '#7a5636', { seg: 6 }); for (const [x, y, z, r] of [[0, 4.5, 0, 1.75], [1.2, 3.6, 0.5, 1.25], [-1.15, 3.7, 0.2, 1.3], [0.1, 3.5, -1.2, 1.2], [-0.1, 3.4, 1.2, 1.15]]) k.rock(x, y, z, r, '#74ab3d', { soft: 1, jit: 0.05, sy: 0.86 }); tone(k, 2, 6); G.oak = k.build(0);
  k = new Kit(4); // sapin
  k.cyl(0, -0.4, 0, 0.16, 0.26, 1.6, '#6b4a2e', { seg: 5 }); for (let i = 0; i < 5; i++) k.thatch(0, 0.9 + i * 1.05, 0, 3.5 - i * 0.62, 3.5 - i * 0.62, 1.75, 0, '#3f7f42', { layers: 1, seg: 9, dark: '#28552e', pow: 1 }); tone(k, 0.4, 6.8); G.fir = k.build(0);
  k = new Kit(5); // bouleau
  k.cyl(0, -0.4, 0, 0.1, 0.17, 4, '#ece6d8', { seg: 6 }); for (const y of [0.8, 1.5, 2.3]) k.cyl(0, y, 0, 0.15, 0.16, 0.12, '#4b443c', { seg: 6 }); for (const [x, y, z, r] of [[0, 5.2, 0, 1.05], [0.4, 4.2, 0.3, 1], [-0.45, 3.9, -0.2, 0.95], [0.1, 3.3, -0.5, 0.75]]) k.rock(x, y, z, r, '#a9c94a', { soft: 1, jit: 0.05, sy: 1.15 }); tone(k, 2.4, 6.2); G.birch = k.build(0);
  k = new Kit(6); k.cyl(0, -0.4, 0, 0.2, 0.3, 2, '#6b4a2e', { seg: 4 }); k.ball(0, 3.4, 0, 1.9, '#6ba03c', { det: 0, sy: 0.95 }).ball(0.9, 2.8, 0.4, 1.3, '#6ba03c', { det: 0 }); tone(k, 1.4, 5.2); G.farOak = k.build(0);
  k = new Kit(7); for (let i = 0; i < 3; i++) k.cone(0, 0.7 + i * 1.6, 0, 1.7 - i * 0.42, 2.6, '#3f7f42', { seg: 6 }); tone(k, 0.4, 6); G.farFir = k.build(0);
  k = new Kit(13); palm(k, 0, 0, 6.4); tone(k, 3, 7.4); G.palm = k.build(0); k = new Kit(14); farPalm(k); tone(k, 3, 7); G.farPalm = k.build(0);
  G.farBirch = G.farOak; // arbres des peuples ajoutés
  k = new Kit(15); k.beam([0, -0.4, 0], [0.25, 2.2, 0], 0.26, '#5a4038', { r2: 0.18, seg: 6 }); for (const [x, y, z, r] of [[0, 4.1, 0, 1.45], [1.35, 3.4, 0.4, 1.1], [-1.25, 3.5, 0.3, 1.15], [0.2, 3.3, -1.25, 1.05], [0, 3.1, 1.3, 1]]) { k.beam([0.2, 2, 0], [x * 0.8, y - 0.3, z * 0.8], 0.1, '#5a4038', { r2: 0.05, seg: 4 }); k.rock(x, y, z, r, '#f4b4cc', { soft: 1, jit: 0.05, sy: 0.74 }); } tone(k, 0.4, 5.4); G.sakura = k.build(0);
  k = new Kit(16); k.cyl(0, -0.4, 0, 0.18, 0.28, 2, '#5a4038', { seg: 4 }).ball(0, 3.3, 0, 1.9, '#f0a8c4', { det: 0, sy: 0.8 }).ball(0.9, 2.8, 0.4, 1.3, '#f4b8d0', { det: 0 }); tone(k, 0.2, 5); G.farSakura = k.build(0);
  k = new Kit(17); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.25 + i * 0.09, x = Math.cos(a) * q, z = Math.sin(a) * q, h = k.rand(4.6, 7), bx = x * 2.1, bz = z * 2.1; for (let j = 0; j < 4; j++) k.beam([x + (bx - x) * (j / 4) ** 2, -0.4 + (h + 0.4) * j / 4, z + (bz - z) * (j / 4) ** 2], [x + (bx - x) * ((j + 1) / 4) ** 2, -0.4 + (h + 0.4) * (j + 1) / 4, z + (bz - z) * ((j + 1) / 4) ** 2], 0.075, j % 2 ? '#8fb04a' : '#7fa03e', { seg: 5, r2: 0.06 }); for (let j = 0; j < 7; j++) { const t = 0.5 + j * 0.08, b = k.rand(0, 6.28), X = x + (bx - x) * t * t, Z = z + (bz - z) * t * t, y = h * t, l = k.rand(0.7, 1.1), u = Math.cos(b), v = Math.sin(b); for (const s of [1, -1]) k.tri([X - v * 0.16 * s, y, Z + u * 0.16 * s], [X + v * 0.16 * s, y, Z - u * 0.16 * s], [X + u * l, y - 0.25, Z + v * l], '#8fbf48'); } } tone(k, 0, 6.5); G.bamboo = k.build(0);
  k = new Kit(18); for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5; k.cyl(x, -0.4, z, 0.07, 0.09, 4, '#7fa03e', { seg: 3 }).ball(x * 1.5, 4.4, z * 1.5, 1, '#86b444', { det: 0, sy: 1.6 }); } tone(k, 0, 6.4); G.farBamboo = k.build(0);
  k = new Kit(19); k.cyl(0, -0.4, 0, 0.2, 0.34, 2.8, '#6b4a36', { seg: 6 }); for (const [x, y, z, r, c] of [[0, 4.6, 0, 1.55, '#e8862e'], [1.05, 3.7, 0.5, 1.15, '#d9582a'], [-1.05, 3.8, 0.2, 1.2, '#f0a83a'], [0.1, 3.5, -1.1, 1.1, '#d9582a'], [-0.1, 3.4, 1.15, 1.05, '#e8862e']]) k.rock(x, y, z, r, c, { soft: 1, jit: 0.05, sy: 0.9 }); tone(k, 1, 6); G.maple = k.build(0);
  k = new Kit(20); k.cyl(0, -0.4, 0, 0.2, 0.3, 2, '#6b4a2e', { seg: 4 }); k.ball(0, 3.4, 0, 1.8, '#e0802e', { det: 0, sy: 0.95 }).ball(0.9, 2.8, 0.4, 1.3, '#d9602a', { det: 0 }); tone(k, 0.6, 5.2); G.farMaple = k.build(0);
  k = new Kit(8); k.rock(0, 0.2, 0, 1, '#aca497', { jit: 0.02 }); G.rock = k.build(0);
  k = new Kit(9); for (let i = 0; i < 6; i++) { const a = i * 1.05, l = k.rand(0.4, 0.8); k.tri([Math.cos(a) * 0.08 - 0.06, 0, Math.sin(a) * 0.08], [Math.cos(a) * 0.08 + 0.06, 0, Math.sin(a) * 0.08], [Math.cos(a) * 0.35, l, Math.sin(a) * 0.35], '#9ccb4e'); } tone(k, -0.2, 0.7); G.tuft = k.build(0);
  k = new Kit(10); for (let i = 0; i < 8; i++) { const a = i * 0.8, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3, h = k.rand(1.1, 1.9); k.beam([x, -0.4, z], [x * 1.5, h, z * 1.5], 0.035, '#7d9a3c', { seg: 3 }); if (i % 2) k.beam([x * 1.4, h * 0.85, z * 1.4], [x * 1.55, h * 1.12, z * 1.55], 0.08, '#7a4f2a', { seg: 5 }); } G.reed = k.build(0);
  k = new Kit(11); for (let i = 0; i < 5; i++) { const x = k.rand(-0.5, 0.5), z = k.rand(-0.5, 0.5); k.beam([x, 0, z], [x, 0.35, z], 0.02, '#6a9a38', { seg: 3 }).ball(x, 0.4, z, 0.1, '#ffffff', { det: 0 }); } G.flower = k.build(0);
  return G;
}

const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const cleared = { at: () => false };
export const AQ = { a: [-104, -66], b: [-37, -21] };
const inTown = (x, z, m = 0) => (Math.abs(x) / (41 + m)) ** 2.9 + (Math.abs(z + 4) / (35 + m)) ** 2.9 < 1 && z < 30;
export function buildNature(scene, mat, light) {
  const G = treeGeos(), r = rng(11), items = [], bridge = (x, z) => Math.abs(x) < 7 && z > 22 && z < 58;
  const road = (x, z, d) => EDGES.L.some(([a, b]) => segD(x, z, EDGES.N[a], EDGES.N[b]) < d);
  const field = (x, z) => z > 54 && z < 89 && Math.abs(x) < 38 && Math.abs(x) > 8;
  const add = (kind, x, z, s, mask, col) => items.push({ kind, x, z, y: height(x, z) - 0.05, s, ry: r() * 6.28, mask, col, c: 1 });
  // masque : 1 préhistoire, 2 gaulois, 4 romains
  const PALE = ['#ffffff', '#f3ffe0', '#e3f2c8', '#fff3c4', '#d8efd0'];
  for (let i = 0; i < 2400; i++) {
    const a = r() * 6.283, R = 24 + 82 * Math.sqrt(r()), x = Math.cos(a) * R * 1.1, z = Math.sin(a) * R, d = Math.abs(z - riverZ(x)); if (d < 12 || bridge(x, z)) continue;
    const dens = noise(x * 0.045 + 9, z * 0.045); let mask = 7;
    if (inTown(x, z, 4)) { if (inTown(x, z, -9) || Math.abs(x) < 6) continue; mask = 1; if (r() < 0.45) continue; } else if (dens < 0.42 && r() < 0.88) continue;
    if (road(x, z, 4.5)) mask &= 1; if (field(x, z)) { mask &= 1; if (r() < 0.6) continue; }
    if (Math.hypot(x - 58, (z + 20)) < 20) mask &= 1; if (segD(x, z, AQ.a, AQ.b) < 6.5) mask &= 3; if (Math.abs(x) < 10 && z > 54 && z < 80) mask &= 1; if (z > 50 && r() < 0.55) continue;
    if (Math.hypot(x - 43, z - 21) < 11) mask &= 6; if (mask === 7 && r() < 0.22) mask = 3; if (!mask) continue;
    if (items.some(t => Math.abs(t.x - x) < 2.6 && Math.abs(t.z - z) < 2.6)) continue;
    const fir = noise(x * 0.03 + 50, z * 0.03) + (z < -40 ? 0.15 : 0) > 0.56, kind = fir ? 'fir' : r() < 0.2 ? 'birch' : 'oak'; add(kind, x, z, 0.85 + r() * 0.55, mask, r() < 0.06 && !fir ? '#ffd27a' : PALE[Math.floor(r() * 5)]);
  }
  { const rp = rng(23); for (const t of items.slice()) if (Math.abs(t.z - riverZ(t.x)) < 34 ? rp() < 0.55 : rp() < 0.1) { const { x, z } = t; if (inTown(x, z, 5) || road(x, z, 4.5) || field(x, z) || Math.hypot(x - 58, z + 20) < 21 || (Math.abs(x) < 14 && z > 54 && z < 80)) continue; add('palm', x, z, 0.8 + rp() * 0.5, 8, PALE[Math.floor(rp() * 3)]); } }
  const free = (x, z) => !inTown(x, z, 1) && !road(x, z, 3) && !field(x, z) && !bridge(x, z);
  for (let i = 0; i < (light ? 3400 : 5200); i++) { const x = (r() - 0.5) * 170, z = -62 + r() * 160, d = Math.abs(z - riverZ(x)); if (d < 9.5) continue; const f = free(x, z); if (!f && (road(x, z, 2.6) || Math.hypot(x, z - 2) < 15)) continue; add(r() < 0.14 ? 'flower' : 'tuft', x, z, 0.7 + r() * 0.9, f ? 7 : inTown(x, z, 0) ? (r() < 0.35 ? 3 : 1) : 1, ['#ffffff', '#fff1a8', '#f7b8d0', '#c5b3f5'][Math.floor(r() * 4)]); if (items.at(-1).kind === 'tuft') items.at(-1).col = PALE[Math.floor(r() * 5)]; if (f && d < 24) items.at(-1).mask |= 8; }
  for (let i = 0; i < 520; i++) { const x = (r() - 0.5) * 200, s = r() < 0.5 ? 1 : -1, z = riverZ(x) + s * (6.6 + r() * 2.6), h = height(x, z); if (Math.abs(x) < 6 || (s < 0 && x > 10 && x < 34) || h > 1 || h < -0.7) continue; add(r() < 0.72 ? 'reed' : 'rock', x, z, 0.5 + r() * 0.6, 15, '#ffffff'); }
  for (let i = 0; i < 130; i++) { const a = r() * 6.283, R = 42 + r() * 90, x = Math.cos(a) * R, z = Math.sin(a) * R; if (Math.abs(z - riverZ(x)) < 11 || !free(x, z)) continue; add('rock', x, z, 0.4 + r() * 1.3, 15, '#ffffff'); }
  for (const t of items) if (Math.hypot(t.x + 64, t.z + 24) > 20 || t.kind === 'tuft') t.mask |= (t.mask & 4 ? 16 : 0) | (t.mask & 8 ? 32 : 0); // dès le Moyen Âge, un terrain à l'ouest attend les merveilles
  const groups = {}; for (const t of items) (groups[t.kind] ||= []).push(t);
  const o = new T.Object3D(), c = new T.Color(), list = [];
  for (const [kind, arr] of Object.entries(groups)) {
    const im = new T.InstancedMesh(G[kind], mat, arr.length); im.castShadow = ['oak', 'fir', 'birch', 'rock', 'palm'].includes(kind); im.receiveShadow = !kind.startsWith('far'); im.frustumCulled = false;
    arr.forEach((t, i) => { im.setColorAt(i, c.set(t.col)); t.d = Math.hypot(t.x, t.z - 2); }); scene.add(im); list.push({ im, arr });
  }
  const put = (im, t, i) => { o.position.set(t.x, t.y, t.z); o.rotation.y = t.ry; o.scale.setScalar(Math.max(1e-4, t.s * t.c)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); };
  return {
    flora(f) { for (const { im, arr } of list) im.geometry = G[f?.[arr[0].kind] || arr[0].kind]; },
    count: items.length, show(d) { for (const { im } of list) im.visible = d < 900 && (d < 240 || im.castShadow); },
    set(bit) { for (const { im, arr } of list) { arr.forEach((t, i) => { t.c = t.mask & bit && !t.cut && !cleared.at(t.x, t.z) ? 1 : 0; put(im, t, i); }); im.instanceMatrix.needsUpdate = true; } },
    // arbres et rochers encore debout près d'un point
    near(x, z, r, f) { for (const { im, arr } of list) if (im.castShadow) arr.forEach((t, i) => { if (t.c > 0.5 && Math.hypot(t.x - x, t.z - z) < r) f(t.kind === 'rock' ? 'pierre' : 'bois', t.x, t.y, t.z, t.s, () => { t.cut = 1; t.c = 0; put(im, t, i); im.instanceMatrix.needsUpdate = true; }); }); },
    wave(from, to, R) { for (const { im, arr } of list) { let ch = false; arr.forEach((t, i) => { if (t.cut || cleared.at(t.x, t.z)) return; const a = t.mask & from ? 1 : 0, b = t.mask & to ? 1 : 0; if (a === b) return; const k = smooth(t.d - 2, t.d + 10, R), v = a + (b - a) * k; if (v !== t.c) { t.c = v; put(im, t, i); ch = true; } }); if (ch) im.instanceMatrix.needsUpdate = true; } },
  };
}

/* ---------- forêts du grand monde, semées par cellules autour de la caméra ---------- */
const CS = 64, KINDS = ['oak', 'fir', 'birch', 'rock', 'farOak', 'farFir', 'tuft', 'flower', 'palm', 'farPalm', 'farBirch'];
export class Wild {
  constructor(scene, mat, light) {
    const G = this.G = treeGeos(); this.cells = new Map(); this.light = light; this.cap = light ? { near: 560, far: 5600, bit: 1700 } : { near: 1100, far: 10500, bit: 3600 }; this.im = {}; this.last = null;
    for (const k of KINDS) { const n = k === 'farBirch' ? this.cap.far * 0.4 : k.startsWith('far') ? this.cap.far : k === 'tuft' || k === 'flower' ? this.cap.bit : this.cap.near, m = new T.InstancedMesh(G[k], mat, n); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.frustumCulled = false; m.count = 0; m.castShadow = ['oak', 'fir', 'birch', 'rock', 'palm'].includes(k); m.receiveShadow = m.castShadow; scene.add(m); this.im[k] = m; }
  }
  cell(i, j) {
    const k = i * 1e4 + j; let c = this.cells.get(k); if (c) return c; if (this.left-- <= 0) { this.late = true; return null; }
    const r = rng((i * 73856093) ^ (j * 19349663)), t = [], b = [];
    for (let n = 0; n < 92; n++) {
      const x = (i + r()) * CS, z = (j + r()) * CS, u = r(), v = r(), w = r(), a = r() * 6.283; if (Math.hypot(x / 1.1, z) < 107) continue; const f = forest(x, z); if (f < 0.5 && u > 0.03 + smooth(0.42, 0.5, f) * 0.22) continue; if (f < 0.57 && n > 56) continue;
      const y = height(x, z); if (y < 1.75 || y > 92 - v * 26 || cleared.at(x, z)) continue; const fir = noise(x * 0.006 + 50, z * 0.006) + smooth(18, 60, y) * 0.5 > 0.55; t.push([x, y - 0.12, z, 0.85 + v * 0.7, a, fir ? 1 : w < 0.18 ? 2 : 0, w > 0.955 && !fir ? 5 : Math.floor(w * 5), v < 0.05 + 0.8 * humid(x, z) ? 1 : 0]);
    }
    for (let n = 0; n < 95; n++) { const x = (i + r()) * CS, z = (j + r()) * CS, w = r(), s = 0.7 + r(), a = r() * 6.28; if (Math.hypot(x, z) < 88) continue; const y = height(x, z); if (y < 1.7 || y > 80 || cleared.at(x, z)) continue; b.push([x, y, z, w < 0.06 ? s * 0.9 : s, a, w < 0.06 ? 3 : w < 0.25 ? 7 : 6, Math.floor(w * 40) % 4, w < 0.06 || w - 0.06 < humid(x, z) ? 1 : 0]); }
    c = { t, b }; this.cells.set(k, c); return c;
  }
  flora(f) { for (const k of KINDS) this.im[k].geometry = this.G[f?.[k] || k]; }
  clear(x, z, r) { for (const k of [...this.cells.keys()]) { const j = ((k % 1e4) + 1.5e4) % 1e4 - 5e3, i = Math.round((k - j) / 1e4); if (x + r > i * CS && x - r < (i + 1) * CS && z + r > j * CS && z - r < (j + 1) * CS) this.cells.delete(k); } this.last = null; }
  wake(x, z, r) { this.left = 99; for (let i = Math.floor((x - r) / CS); i <= Math.floor((x + r) / CS); i++) for (let j = Math.floor((z - r) / CS); j <= Math.floor((z + r) / CS); j++) this.cell(i, j); }
  near(x, z, r, f) { for (let i = Math.floor((x - r) / CS); i <= Math.floor((x + r) / CS); i++) for (let j = Math.floor((z - r) / CS); j <= Math.floor((z + r) / CS); j++) { const c = this.cells.get(i * 1e4 + j); if (!c) continue; for (const [L, k] of [[c.t, 'bois'], [c.b, 'pierre']]) for (const o of L) if (!o[8] && (k === 'bois' ? !this.dry || o[7] : o[5] === 3) && Math.hypot(o[0] - x, o[2] - z) < r) f(k, o[0], o[1], o[2], o[3], () => { o[8] = 1; this.last = null; }); } }
  update(tx, tz, dist) {
    const L = this.last; if (L && !this.late && Math.hypot(tx - L[0], tz - L[1]) < 14 + dist * 0.1 && Math.abs(dist / L[2] - 1) < 0.18) return; this.last = [tx, tz, dist]; this.late = false; this.left = L ? 60 : 1e9;
    if (this.cells.size > 2600) { for (const k of this.cells.keys()) { if (this.cells.size < 1500) break; this.cells.delete(k); } }
    const R1 = dist > 420 ? 0 : Math.min(190, (this.light ? 62 : 85) + dist * (this.light ? 0.3 : 0.45)), R2 = Math.min(this.light ? 1000 : 1350, 520 + dist * 0.9), n = Object.fromEntries(KINDS.map(k => [k, 0])), im = this.im, P = Wild.pal ||= ['#ffffff', '#f3ffe0', '#e3f2c8', '#fff3c4', '#d8efd0', '#ffd27a', '#ffffff', '#fff1a8', '#f7b8d0', '#c5b3f5'].map(c => new T.Color(c));
    const put = (k, o, s, col) => { const m = im[k], q = n[k]; if (q >= m.instanceMatrix.count) return; const A = m.instanceMatrix.array, f = q * 16, c = Math.cos(o[4]) * s, d = Math.sin(o[4]) * s; A[f] = c; A[f + 1] = 0; A[f + 2] = -d; A[f + 3] = 0; A[f + 4] = 0; A[f + 5] = s; A[f + 6] = 0; A[f + 7] = 0; A[f + 8] = d; A[f + 9] = 0; A[f + 10] = c; A[f + 11] = 0; A[f + 12] = o[0]; A[f + 13] = o[1]; A[f + 14] = o[2]; A[f + 15] = 1; const C = m.instanceColor.array; C[q * 3] = col.r; C[q * 3 + 1] = col.g; C[q * 3 + 2] = col.b; n[k]++; };
    const ci = Math.floor(tx / CS), cj = Math.floor(tz / CS), K = Math.ceil(R2 / CS), list = []; for (let i = -K; i <= K; i++) for (let j = -K; j <= K; j++) { const d = Math.hypot((ci + i + 0.5) * CS - tx, (cj + j + 0.5) * CS - tz); if (d < R2) list.push([d, ci + i, cj + j]); } list.sort((a, b) => a[0] - b[0]);
    for (const [d, i, j] of list) {
      const c = this.cell(i, j); if (!c) continue; const near = d < R1, step = d < 250 && dist < 420 ? 1 : d < 480 ? 2 : d < 820 ? 3 : 4, big = [0, 1, 1.2, 1.5, 1.8][step];
      for (let q = 0; q < c.t.length; q += step) { const o = c.t[q]; if (o[8]) continue; if (this.dry) { if (!o[7]) continue; const s = o[3] * (near ? 0.95 : big); put(near ? 'palm' : 'farPalm', [o[0], o[1], o[2], 0, o[4]], s, P[o[6] % 3]); continue; } if (near) put(KINDS[o[5]], o, o[3], P[o[6]]); else put(o[5] === 1 ? 'farFir' : o[5] === 2 ? 'farBirch' : 'farOak', o, o[3] * big, P[o[6]]); }
      if (d < 125 && dist < 230) for (const o of c.b) if (!o[8] && (!this.dry || o[7])) put(KINDS[o[5]], o, o[3], o[5] === 7 ? P[6 + o[6]] : P[o[6]]);
    }
    for (const k of KINDS) { const m = im[k]; m.count = n[k]; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n[k] * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n[k] * 3); m.instanceColor.needsUpdate = true; }
  }
}
