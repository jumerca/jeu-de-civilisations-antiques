// Végétation : feuillages découpés, qui bougent au vent et laissent passer la lumière.
import * as T from 'three';
import { Kit, rng } from './kit.js';
import { palm, farPalm } from './egypt.js';
import { LEAF, tex } from './gfx.js';
import { height, noise, veil, uni, groundColor, padAt, WATER } from './world.js';

const V = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), N = new T.Vector3(), Z = new T.Vector3(0, 0, 1), Q = new T.Quaternion(), SOLID = [(LEAF.solid % 4 + 0.5) / 4, ((LEAF.solid >> 2) + 0.5) / 2];
class Flora extends Kit {
  constructor(s) { super(s); this.U = []; }
  fill() { while (this.U.length / 2 < this.P.length / 3) this.U.push(...SOLID); return this; }
  // une carte de feuillage : centre, taille, orientation, normale adoucie, ton
  card(x, y, z, w, h, dir, up, tile, col, n, tone = 1, foot = false) {
    this.fill(); const c = new T.Color(col), j = tone * (1 + (this.r() - 0.5) * 0.16), u0 = (tile % 4) / 4 + 0.006, v0 = (tile >> 2) / 2 + 0.012, u1 = u0 + 0.238, v1 = v0 + 0.476; A.copy(up).cross(dir).normalize().multiplyScalar(w / 2); B.copy(dir).cross(A).normalize().multiplyScalar(h / 2);
    const P = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [a, b] of P) { const X = x + A.x * a + B.x * (foot ? b + 1 : b), Y = y + A.y * a + B.y * (foot ? b + 1 : b), Zz = z + A.z * a + B.z * (foot ? b + 1 : b); this.P.push(X, Y, Zz); N.set(n[0] + A.x * a * 0.3, n[1], n[2] + A.z * a * 0.3).normalize(); this.N.push(N.x, N.y, N.z); this.C.push(c.r * j, c.g * j, c.b * j); this.G.push(0); this.U.push(a < 0 ? u0 : u1, b < 0 ? v1 : v0); } return this;
  }
  // une couronne : cœur sombre et cartes tournées vers l'extérieur
  crown(L, n, tile, size, col, o = {}) {
    let cx = 0, cy = 0, cz = 0, W = 0; for (const [x, y, z, r] of L) { cx += x * r; cy += y * r; cz += z * r; W += r; } cx /= W; cy /= W; cz /= W; const lo = Math.min(...L.map(b => b[1] - b[3])), hi = Math.max(...L.map(b => b[1] + b[3]));
    for (const [x, y, z, r] of L) { const i = this.P.length; this.ball(x, y, z, r * (o.core ?? 0.74), col, { det: 0, sy: 0.9, jit: 0 }); for (let k = i; k < this.C.length; k++) this.C[k] *= 0.36; } this.fill();
    for (let i = 0; i < n; i++) {
      const [x, y, z, r] = L[i % L.length], t = 1 - 2 * ((i * 0.618 + 0.13) % 1), a = i * 2.39996 + this.r() * 0.5, q = Math.sqrt(Math.max(0, 1 - t * t)); V.set(Math.cos(a) * q, t * 0.95 + 0.1, Math.sin(a) * q).normalize();
      const px = x + V.x * r * 0.86, py = y + V.y * r * 0.8, pz = z + V.z * r * 0.86, d = V.clone().add(new T.Vector3(this.rand(-0.5, 0.5), this.rand(-0.2, 0.55), this.rand(-0.5, 0.5))).normalize(), up = new T.Vector3(this.rand(-1, 1), 1, this.rand(-1, 1)).normalize(), s = size * this.rand(0.85, 1.2), k = Math.min(1, Math.max(0, (py - lo) / (hi - lo)));
      this.card(px, py, pz, s, s, d, up, tile, Array.isArray(o.cols) ? o.cols[i % o.cols.length] : col, [(px - cx) * 0.75, (py - cy) * 0.75 + 0.55, (pz - cz) * 0.75], 0.62 + 0.62 * k);
    } return this;
  }
  done() { this.fill(); const g = this.build(0); g.deleteAttribute('glow'); g.setAttribute('uv', new T.Float32BufferAttribute(this.U, 2)); return g; }
}

export function treeGeos() {
  const G = {}, OAK = '#7d9f45', FIR = '#4f7d49', BIR = '#a3b659';
  let k = new Flora(3); // chêne
  k.cyl(0, -0.4, 0, 0.2, 0.4, 2.6, '#6a4d35', { seg: 7 }); for (const [x, y, z] of [[1.1, 3.6, 0.5], [-1.1, 3.7, 0.2], [0.1, 3.6, -1.1], [-0.1, 3.5, 1.1], [0, 4.4, 0]]) k.beam([0, 1.9, 0], [x * 0.8, y, z * 0.8], 0.14, '#5f4430', { r2: 0.05, seg: 4 });
  k.crown([[0, 4.7, 0, 1.7], [1.25, 3.7, 0.5, 1.3], [-1.2, 3.8, 0.2, 1.35], [0.1, 3.6, -1.25, 1.25], [-0.1, 3.5, 1.25, 1.2]], 62, LEAF.broad, 1.95, OAK); G.oak = k.done();
  k = new Flora(4); // sapin
  k.cyl(0, -0.4, 0, 0.1, 0.27, 6, '#5d4330', { seg: 5 }); k.cone(0, 1, 0, 1.15, 5.6, '#1f3a26', { seg: 7, jit: 0 }); for (let l = 0; l < 9; l++) { const t = l / 8, y = 1.05 + t * 5.3, R = 2.05 * (1 - t) ** 0.85 + 0.28, m = Math.round(8 - t * 4); for (let i = 0; i < m; i++) { const a = i / m * 6.283 + l * 0.7, c = Math.cos(a), s = Math.sin(a), dr = 0.38 + t * -0.1; k.card(c * R * 0.52, y - R * 0.16, s * R * 0.52, R * 0.95 + 0.25, R * 1.12, new T.Vector3(c * dr, 1, s * dr).normalize(), new T.Vector3(c, -dr, s), LEAF.bough, FIR, [c * 0.8, 0.7, s * 0.8], 0.66 + t * 0.5); } } k.card(0, 6.6, 0, 0.7, 1.3, new T.Vector3(1, 0, 0.3).normalize(), new T.Vector3(0, 1, 0), LEAF.bough, FIR, [0, 1, 0], 1.15); G.fir = k.done();
  k = new Flora(5); // bouleau
  k.cyl(0, -0.4, 0, 0.09, 0.17, 4.6, '#e4ded0', { seg: 6 }); for (const y of [0.8, 1.5, 2.3]) k.cyl(0, y, 0, 0.15, 0.16, 0.12, '#4b443c', { seg: 6 }); k.crown([[0, 5.3, 0, 1.05], [0.45, 4.2, 0.3, 1.05], [-0.45, 3.9, -0.2, 1], [0.1, 3.2, -0.4, 0.8]], 42, LEAF.small, 1.35, BIR, { core: 0.55 }); G.birch = k.done();
  k = new Flora(6); k.cyl(0, -0.4, 0, 0.2, 0.32, 2.6, '#6a4d35', { seg: 4 }).crown([[0, 3.9, 0, 2.05]], 13, LEAF.broad, 2.9, OAK, { core: 0.82 }); G.farOak = k.done();
  k = new Flora(26); k.cyl(0, -0.4, 0, 0.12, 0.2, 3, '#e4ded0', { seg: 4 }).crown([[0, 4.3, 0, 1.45]], 9, LEAF.small, 2.3, BIR, { core: 0.7 }); G.farBirch = k.done();
  k = new Flora(7); k.cone(0, 0.8, 0, 1.25, 5.8, '#26442c', { seg: 5, jit: 0 }); for (let l = 0; l < 4; l++) { const t = l / 3, y = 1.2 + t * 4.4, R = 2.05 - t * 1.4; for (let i = 0; i < 4; i++) { const a = i * 1.5708 + l * 0.8, c = Math.cos(a), s = Math.sin(a); k.card(c * R * 0.5, y - R * 0.1, s * R * 0.5, R * 1.5, R * 1.25, new T.Vector3(c * 0.6, 1, s * 0.6).normalize(), new T.Vector3(c, -0.6, s), LEAF.bough, FIR, [c * 0.7, 0.7, s * 0.7], 0.7 + t * 0.5); } } G.farFir = k.done();
  const shade = (k, y0, y1) => { for (let i = 0; i < k.C.length; i += 3) { const t = Math.min(1, Math.max(0, (k.P[i + 1] - y0) / (y1 - y0))), f = 0.6 + t * 0.5; k.C[i] *= f; k.C[i + 1] *= f; k.C[i + 2] *= f; } };
  k = new Flora(13); palm(k, 0, 0, 6.4); shade(k, 3, 7.4); G.palm = k.done(); k = new Flora(14); farPalm(k); shade(k, 3, 7); G.farPalm = k.done();
  const PK = ['#f3bfd2', '#f7d2de', '#eda9c4']; k = new Flora(15); k.beam([0, -0.4, 0], [0.25, 2.2, 0], 0.26, '#4e3730', { r2: 0.16, seg: 6 }); const SK = [[0, 4.1, 0, 1.45], [1.35, 3.5, 0.4, 1.1], [-1.25, 3.6, 0.3, 1.15], [0.2, 3.4, -1.25, 1.05], [0, 3.2, 1.3, 1]]; for (const [x, y, z] of SK) k.beam([0.2, 1.9, 0], [x * 0.9, y, z * 0.9], 0.11, '#4e3730', { r2: 0.04, seg: 4 }); k.crown(SK, 54, LEAF.bloom, 1.75, '#eeb0c8', { cols: PK, core: 0.6 }); G.sakura = k.done();
  k = new Flora(16); k.cyl(0, -0.4, 0, 0.18, 0.28, 2.4, '#4e3730', { seg: 4 }).crown([[0, 3.6, 0, 1.95]], 13, LEAF.bloom, 2.7, '#eeb0c8', { cols: PK, core: 0.78 }); G.farSakura = k.done();
  k = new Flora(17); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.25 + i * 0.09, x = Math.cos(a) * q, z = Math.sin(a) * q, h = k.rand(4.6, 7), bx = x * 2.1, bz = z * 2.1; for (let j = 0; j < 4; j++) k.beam([x + (bx - x) * (j / 4) ** 2, -0.4 + (h + 0.4) * j / 4, z + (bz - z) * (j / 4) ** 2], [x + (bx - x) * ((j + 1) / 4) ** 2, -0.4 + (h + 0.4) * (j + 1) / 4, z + (bz - z) * ((j + 1) / 4) ** 2], 0.075, j % 2 ? '#8a9f4c' : '#7a9142', { seg: 5, r2: 0.06 }); for (let j = 0; j < 4; j++) { const t = 0.55 + j * 0.14, b = k.rand(0, 6.28), u = Math.cos(b), v = Math.sin(b); k.card(x + (bx - x) * t * t + u * 0.5, h * t, z + (bz - z) * t * t + v * 0.5, 1.3, 1.6, new T.Vector3(-v, 0.35, u).normalize(), new T.Vector3(u, 0.5, v).normalize(), LEAF.reed, '#94b154', [u * 0.7, 0.7, v * 0.7], 0.75 + t * 0.35); } } G.bamboo = k.done();
  k = new Flora(18); for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5; k.cyl(x, -0.4, z, 0.07, 0.09, 4.4, '#7a9142', { seg: 3 }); for (let j = 0; j < 2; j++) k.card(x * 1.4, 4 + j * 1.3, z * 1.4, 2, 2.2, new T.Vector3(Math.cos(a + j * 1.5), 0.2, Math.sin(a + j * 1.5)).normalize(), new T.Vector3(0, 1, 0), LEAF.reed, '#94b154', [x, 0.8, z], 0.9 + j * 0.2); } G.farBamboo = k.done();
  const MA = ['#d9803a', '#c95a30', '#e0a040']; k = new Flora(19); k.cyl(0, -0.4, 0, 0.18, 0.36, 2.8, '#5c4032', { seg: 6 }).crown([[0, 4.6, 0, 1.55], [1.05, 3.8, 0.5, 1.2], [-1.05, 3.9, 0.2, 1.25], [0.1, 3.6, -1.1, 1.15], [-0.1, 3.5, 1.15, 1.1]], 58, LEAF.small, 1.8, '#d9803a', { cols: MA }); G.maple = k.done();
  k = new Flora(20); k.cyl(0, -0.4, 0, 0.2, 0.3, 2.4, '#5c4032', { seg: 4 }).crown([[0, 3.8, 0, 1.95]], 13, LEAF.small, 2.8, '#d9803a', { cols: MA, core: 0.8 }); G.farMaple = k.done();
  k = new Flora(8); k.rock(0, 0.2, 0, 1, '#9c958a', { jit: 0.02 }).rock(0.75, 0.05, 0.4, 0.5, '#a59d90', { jit: 0.02 }); G.rock = k.done();
  k = new Flora(9); for (let i = 0; i < 3; i++) { const a = i * 1.05; k.card(0, -0.04, 0, 1.5, 0.95, new T.Vector3(Math.cos(a), 0, Math.sin(a)), new T.Vector3(0, 1, 0), LEAF.grass, '#a4b765', [0, 1, 0], 1, true); } G.tuft = k.done();
  k = new Flora(10); for (let i = 0; i < 3; i++) { const a = i * 1.05; k.card(0, -0.3, 0, 1.5, 2.2, new T.Vector3(Math.cos(a), 0, Math.sin(a)), new T.Vector3(0, 1, 0), LEAF.grass, '#8f9b52', [0, 1, 0], 0.95, true); } for (let i = 0; i < 6; i++) { const a = i * 1.1, x = Math.cos(a) * 0.35, z = Math.sin(a) * 0.35, h = k.rand(1.3, 2); k.beam([x, -0.4, z], [x * 1.4, h, z * 1.4], 0.03, '#7d8a3c', { seg: 3 }).beam([x * 1.4, h * 0.9, z * 1.4], [x * 1.5, h * 1.13, z * 1.5], 0.075, '#6e4627', { seg: 5 }); } G.reed = k.done();
  k = new Flora(11); for (let i = 0; i < 2; i++) { const a = i * 1.57 + 0.4; k.card(0, -0.03, 0, 1.1, 0.75, new T.Vector3(Math.cos(a), 0, Math.sin(a)), new T.Vector3(0, 1, 0), LEAF.flower, '#ffffff', [0, 1, 0], 1, true).card(0.1, -0.03, 0.1, 1, 0.5, new T.Vector3(-Math.sin(a), 0, Math.cos(a)), new T.Vector3(0, 1, 0), LEAF.grass, '#8fae55', [0, 1, 0], 0.9, true); } G.flower = k.done();
  k = new Flora(12); for (let i = 0; i < 2; i++) { const a = i * 1.57 + 0.3; k.card(0, -0.05, 0, 2.1, 0.62, new T.Vector3(Math.cos(a), 0, Math.sin(a)), new T.Vector3(0, 1, 0), LEAF.grass, '#ffffff', [0, 1, 0], 1, true); } G.blade = k.done();
  return G;
}

export function floraMaterial() {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map: tex.leaf.value, alphaTest: 0.42 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float aT;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        {vec3 io=instanceMatrix[3].xyz;float w=max(0.,position.y);float g=sin(aT*.9+io.x*.05+io.z*.035)*.5+.5;transformed.x+=(sin(aT*1.7+io.x*.3+position.y*.6)*.012+g*.02)*w;transformed.z+=(cos(aT*2.1+io.z*.3+position.x*1.3)*.014)*w;}
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec2 td=fwidth(vMapUv*vec2(1024.,512.));float ld=max(0.,log2(max(td.x,td.y)));vec4 lf=texture2D(map,vMapUv);lf.a=clamp(lf.a*(1.+ld*.34),0.,1.);diffuseColor.a*=lf.a;diffuseColor.rgb*=vMapUv.x>.5&&vMapUv.x<.75&&vMapUv.y>.5?vec3(1.):.2+1.5*lf.rgb*lf.rgb*1.1;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <opaque_fragment>', 'vec3 wv=normalize(vA-cameraPosition);outgoingLight+=diffuseColor.rgb*aSunC*(pow(max(dot(wv,aSun),0.),3.)*.55+.07)*aDay;\n#include <opaque_fragment>');
  }; return veil(m);
}

/* ---------- herbe épaisse autour du regard ---------- */
const C = 10;
export class Grass {
  constructor(scene, mat, geo, o) { this.n = o.n; this.per = o.per; this.bare = o.bare; this.cells = new Map(); this.last = null; const m = this.m = new T.InstancedMesh(geo, mat, o.n); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(o.n * 3), 3); m.frustumCulled = false; m.count = 0; m.receiveShadow = true; m.castShadow = false; scene.add(m); }
  reset() { this.cells.clear(); this.last = null; }
  cell(i, j) {
    const k = i * 1e5 + j; let c = this.cells.get(k); if (c) return c; if (this.left-- <= 0) { this.late = true; return null; } const r = rng((i * 92821) ^ (j * 68917)), D = []; const col = new T.Color();
    for (let q = 0; q < this.per; q++) { const x = (i + r()) * C, z = (j + r()) * C, s = 0.65 + r() * 0.75, a = r() * 6.283, w = r(); const y = height(x, z); if (y < WATER + 1.1 || y > 85 || noise(x * 0.09 + 7, z * 0.09) < 0.3 + w * 0.2 || padAt(x, z, 1.2) || this.bare(x, z)) continue; groundColor(col, x, y, z, 1); if (col.g < col.r * 1.04) continue; const t = 1.55 + w * 0.5; D.push(x, y, z, s, a, col.r * t, col.g * t, col.b * t * 0.9); }
    this.cells.set(k, D); return D;
  }
  forget(x, z, r) { for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) this.cells.delete(i * 1e5 + j); this.last = null; }
  update(x, z, d, off, key) {
    if (key && key !== this.key) { this.key = key; this.reset(); }
    if (off || d > 210) { this.m.visible = false; return; } this.m.visible = true; const L = this.last; if (L && !this.late && Math.hypot(x - L[0], z - L[1]) < 4 + d * 0.03 && Math.abs(d / L[2] - 1) < 0.15) return; this.last = [x, z, d]; this.left = L ? 14 : 400; this.late = false; if (this.cells.size > 900) this.cells.clear();
    const R = Math.min(78, 26 + d * 0.5), K = Math.ceil(R / C), ci = Math.floor(x / C), cj = Math.floor(z / C), list = []; for (let i = -K; i <= K; i++) for (let j = -K; j <= K; j++) { const q = Math.hypot((ci + i + 0.5) * C - x, (cj + j + 0.5) * C - z); if (q < R) list.push([q, ci + i, cj + j]); } list.sort((a, b) => a[0] - b[0]);
    const M = this.m.instanceMatrix.array, S = this.m.instanceColor.array; let n = 0; for (const [q, i, j] of list) { const D = this.cell(i, j); if (!D) continue; const f = Math.min(1, (R - q) / 14 + 0.25); for (let e = 0; e < D.length && n < this.n; e += 8) { const o = n * 16, s = D[e + 3] * f, c = Math.cos(D[e + 4]) * s, u = Math.sin(D[e + 4]) * s; M[o] = c; M[o + 1] = 0; M[o + 2] = -u; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = s; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = u; M[o + 9] = 0; M[o + 10] = c; M[o + 11] = 0; M[o + 12] = D[e]; M[o + 13] = D[e + 1]; M[o + 14] = D[e + 2]; M[o + 15] = 1; S[n * 3] = D[e + 5]; S[n * 3 + 1] = D[e + 6]; S[n * 3 + 2] = D[e + 7]; n++; } }
    this.m.count = n; for (const a of [this.m.instanceMatrix, this.m.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
}
