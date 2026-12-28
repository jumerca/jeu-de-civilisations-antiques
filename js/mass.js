// La masse : des centaines de soldats en silhouettes légères. Un appel de dessin par tenue, une matrice par homme,
// et les jambes, les bras et les armes bougent dans la carte graphique.
import * as T from 'three';
import { veil } from './world.js';
import { Kit } from './kit.js';

const S = 1.32, CAP = 460, STEEL = '#c3c8cf', WOOD = '#8a6038', GOLD = '#d9a93c';
// chaque sommet sait à quel membre il appartient : [membre, hauteur et profondeur de l'articulation]
// 0 corps, 1 et 2 jambes, 3 bras droit, 4 bras gauche, 5 arme
class Doll {
  constructor() { this.k = new Kit(3); this.H = []; this.s = 1; this.y = 0; this.z = 0; }
  at(s, y, z, f) { const o = [this.s, this.y, this.z]; this.k.push(0, y, z, 0, s); this.s = s; this.y = y; this.z = z; f(this); this.k.pop(); [this.s, this.y, this.z] = o; return this; }
  limb(id, y, z, f) { const a = this.k.P.length / 3; f(this.k); for (let i = a; i < this.k.P.length / 3; i++) this.H.push(id, this.y + y * this.s, this.z + z * this.s); return this; }
  build() { const g = this.k.build(0); g.setAttribute('limb', new T.Float32BufferAttribute(this.H, 3)); return g; }
}
const NO = { jit: 0 }, q3 = { seg: 3, jit: 0 }, q4 = { seg: 4, jit: 0 };
function hat(k, O, I) {
  const has = n => I.includes(n), dome = c => k.ball(0, 1.02, -0.02, 0.27, c, { det: 0, jit: 0 });
  if (has('helmR')) dome(GOLD).box(0, 1.16, -0.04, 0.09, 0.26, 0.5, '#c22a28', NO); else if (has('helmG')) dome('#b9893f').cone(0, 1.2, 0, 0.09, 0.26, '#b9893f', q4); else if (has('helmC')) dome('#c98f3a').box(0, 1.14, -0.06, 0.08, 0.28, 0.56, '#2b7fc4', NO);
  else if (has('helmS')) dome(STEEL).cyl(0, 0.98, -0.02, 0.31, 0.33, 0.05, '#aeb4bc', { seg: 6, jit: 0 }); else if (has('helmV')) dome('#b8bec6'); else if (has('helmK')) dome('#6a7078').ball(0, 1.42, -0.02, 0.09, '#d8281f', { det: 0, jit: 0 }); else if (has('helmJ')) dome('#2f333c').cyl(0, 0.84, -0.03, 0.28, 0.38, 0.14, '#b3323a', { seg: 6, jit: 0 });
  else if (has('helm5')) dome(O.helm); else if (has('cap')) k.cyl(0, 1.05, 0.02, 0.24, 0.26, 0.22, O.cap || O.tunic, { seg: 6, jit: 0 }); else if (has('turban')) k.ball(0, 1.12, -0.02, 0.29, '#fbf4e2', { det: 0, sy: 0.7, jit: 0 }); else if (has('tiara')) k.cyl(0, 1.0, -0.02, 0.29, 0.25, 0.34, '#e4b83e', { seg: 6, jit: 0 }); else if (has('nemes')) k.box(0, 0.74, -0.06, 0.5, 0.48, 0.34, '#eab93c', NO);
  else { k.ball(0, 1.01, -0.045, 0.245, O.hair[0], { det: 0, jit: 0 }); if (has('plumes')) for (const s of [-1, 0, 1]) k.beam([s * 0.12, 1.06, -0.16], [s * 0.32, 1.55, -0.24], 0.05, '#f6eedc', q3); if (has('bandeau')) k.cyl(0, 1, -0.02, 0.25, 0.25, 0.08, O.tunic, { seg: 6, jit: 0 }); }
}
function soldier(d, O, ride) {
  const I = O.items, has = n => I.includes(n), sk = O.skin[1 % O.skin.length], tu = O.bare ? sk : O.tunic, lg = O.bare ? sk : O.leg, slv = O.sleeve && !O.bare ? tu : sk;
  if (ride) d.limb(0, 0, 0, k => { for (const s of [-1, 1]) k.beam([s * 0.18, 0, 0], [s * 0.42, -0.62, 0.32], 0.1, lg, q4); }); else for (const s of [-1, 1]) d.limb(s < 0 ? 1 : 2, 0, 0, k => k.beam([s * 0.12, -0.86, 0], [s * 0.12, 0.02, 0], 0.095, lg, q4));
  d.limb(0, 0, 0, k => {
    k.cyl(0, -0.22, 0, 0.29, 0.28, 0.98, tu, { seg: 6, jit: 0 }); if (has('robe')) k.cyl(0, -0.82, 0, 0.27, 0.46, 0.7, tu, { seg: 6, jit: 0 }); if (has('pagne')) k.cyl(0, -0.5, 0, 0.29, 0.36, 0.62, '#fbf4e2', { seg: 6, jit: 0 });
    if (has('armor') || has('armorJ')) k.cyl(0, 0.2, 0, 0.33, 0.31, 0.5, has('armor') ? STEEL : O.shield, { seg: 6, jit: 0 }); if (has('cape')) k.quad([-0.28, 0.7, -0.24], [0.28, 0.7, -0.24], [0.38, -0.45, -0.46], [-0.38, -0.45, -0.46], O.cape, NO);
    k.ball(0, 0.94, 0.01, 0.225, sk, { det: 0, jit: 0 }); if (has('beard')) k.ball(0, 0.82, 0.13, 0.15, O.hair[0], { det: 0, jit: 0 }); hat(k, O, I);
    if (has('scutum')) k.box(-0.36, -0.42, 0.5, 0.66, 1.16, 0.08, '#c22a28', NO).box(-0.36, 0.1, 0.55, 0.14, 0.14, 0.06, GOLD, NO); if (has('ovalShield')) k.cyl(-0.36, 0.2, 0.44, 0.34, 0.34, 0.07, O.shield, { seg: 7, rx: 1.571, fz: 1.7, jit: 0 }); if (has('aspis') || has('rond')) k.cyl(-0.36, 0.2, 0.44, 0.46, 0.46, 0.07, has('aspis') ? '#c98f3a' : O.shield, { seg: 8, rx: 1.571, jit: 0 }).cyl(-0.36, 0.2, 0.5, 0.3, 0.3, 0.04, has('aspis') ? '#2b7fc4' : '#f2ead8', { seg: 6, rx: 1.571, jit: 0 });
  });
  d.limb(3, 0.62, 0, k => { k.beam([0.33, 0.62, 0], [0.35, -0.02, 0], 0.085, slv, q4); if (has('sword')) k.beam([0.35, -0.04, -0.1], [0.35, -0.04, 1.05], 0.045, '#dfe3e8', q3); if (has('club')) k.beam([0.35, -0.04, -0.2], [0.35, -0.04, 1], 0.06, WOOD, { ...q3, r2: 0.15 }); });
  d.limb(4, 0.62, 0, k => { k.beam([-0.33, 0.62, 0], [-0.35, -0.02, 0], 0.085, slv, q4); if (has('bow')) for (const s of [-1, 1]) k.beam([-0.33, 0.1, s * 0.85], [-0.33, -0.2, 0], 0.045, WOOD, q3); });
  if (has('gun') || has('xbow')) d.limb(5, 0.52, 0.3, k => { k.beam([0.1, 0.5, 0], [0.1, 0.54, has('gun') ? 1.55 : 1.05], 0.055, has('gun') ? '#4a3a30' : WOOD, q3); if (has('xbow')) k.box(0.1, 0.5, 0.95, 1.1, 0.05, 0.08, '#33383f', NO); });
  const pole = ['spear', 'pike', 'lance', 'rod'].find(has); if (pole) d.limb(5, 0.42, 0.28, k => { const h = { spear: 1.3, pike: 3.4, lance: 2.4, rod: 1 }[pole]; k.beam([0.4, -0.8, 0.36], [0.4, 0.42 + h, 0.36], 0.04, WOOD, q3).cone(0.4, 0.4 + h, 0.36, 0.09, 0.42, pole === 'rod' ? '#f2ead8' : STEEL, { seg: 3, jit: 0 }); if (pole === 'lance') k.quad([0.4, 2, 0.4], [0.4, 2.5, 0.4], [0.4, 2.4, 0.95], [0.4, 2.1, 0.95], O.tunic, NO); });
}
function horse(d) {
  d.limb(0, 0, 0, k => k.ball(0, 1.5, 0, 1, '#7a4e30', { det: 0, sx: 0.42, sy: 0.5, sz: 1.05, jit: 0 }).beam([0, 1.7, 0.7], [0, 2.5, 1.25], 0.24, '#7a4e30', { ...q4, r2: 0.18 }).ball(0, 2.6, 1.5, 0.22, '#7a4e30', { det: 0, sz: 1.9, jit: 0 }).beam([0, 1.9, 0.45], [0, 2.8, 1.05], 0.1, '#2a1c14', q3).beam([0, 1.7, -0.9], [0, 0.8, -1.2], 0.1, '#2a1c14', q3));
  for (const [id, a] of [[1, 1], [2, -1]]) d.limb(id, 1, 0, k => { for (const s of [-1, 1]) k.beam([s * 0.24, -0.05, s * a * 0.6], [s * 0.24, 1.35, s * a * 0.6], 0.09, '#5a3620', { ...q3, r2: 0.13 }); });
}
function elephant(d) {
  d.limb(0, 0, 0, k => { k.ball(0, 2.15, 0, 1, '#8f8a92', { det: 0, sx: 0.95, sy: 1.02, sz: 1.75, jit: 0 }).ball(0, 2.75, 1.85, 0.75, '#949098', { det: 0, jit: 0 }).beam([0, 2.5, 2.4], [0, 0.7, 2.9], 0.26, '#8f8a92', { ...q4, r2: 0.12 }).box(0, 2.95, 0, 1.4, 0.2, 1.7, '#d43a3a', NO); for (const s of [-1, 1]) k.ball(s * 0.85, 2.75, 1.6, 0.62, '#7f7a84', { det: 0, sx: 0.22, jit: 0 }).beam([s * 0.36, 2.2, 2.35], [s * 0.45, 1.85, 3.3], 0.1, '#f4ead2', { ...q3, r2: 0.03 }).box(s * 0.92, 1.9, 0, 0.08, 1.1, 1.7, '#d43a3a', NO); });
  for (const [id, a] of [[1, 1], [2, -1]]) d.limb(id, 1.15, 0, k => { for (const s of [-1, 1]) k.beam([s * 0.54, -0.05, s * a * 1], [s * 0.54, 1.7, s * a * 1], 0.27, '#7f7a84', q4); });
}
function doll(O) {
  const d = new Doll(), man = (y, z, ride) => d.at(S, y + 0.9 * S, z, q => soldier(q, O, ride)); if (O.kind !== 'monte' || O.mount === 'foot') return man(0, 0, 0).build();
  if (O.mount === 'elephant') { d.at(1.12, 0, 0, elephant); return man(2.75, 0.3, 1).build(); } d.at(1.15, 0, 0, horse);
  if (O.civ === 'egypt' && O.a === 1) { d.at(1.15, 0, 0, q => q.limb(0, 0, 0, k => { k.box(0, 0.75, -2.5, 1.3, 0.12, 1.3, WOOD, NO).box(0, 0.85, -1.85, 1.35, 0.95, 0.1, '#e9b93c', NO).beam([0, 0.85, -1.9], [0, 1.35, 0.2], 0.06, WOOD, q3); for (const s of [-1, 1]) k.cyl(s * 0.86, 0.78, -2.6, 0.76, 0.76, 0.12, '#7a5230', { rz: -s * 1.571, seg: 8, jit: 0 }); })); return man(0.95, -2.85, 0).build(); }
  return man(1.42, -0.1, 1).build();
}

let MAT = null; function material() {
  if (MAT) return MAT; MAT = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  MAT.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 limb;attribute vec4 mv;').replace('#include <begin_vertex>', `#include <begin_vertex>
    if(limb.x>.5){float an=limb.x<1.5?mv.x:limb.x<2.5?-mv.x:limb.x<3.5?mv.y:limb.x<4.5?mv.z:mv.w;float c=cos(an),n=sin(an);vec2 p=transformed.yz-limb.yz;transformed.yz=limb.yz+vec2(c*p.x-n*p.y,n*p.x+c*p.y);}`); };
  return veil(MAT);
}
const TINT = [0.92, 1.06, 0.98, 1.12, 0.86, 1.02, 0.95];
export class Mass {
  constructor(scene) { this.scene = scene; this.M = new Map(); this.drawn = 0; }
  begin() { for (const b of this.M.values()) b.n = 0; }
  bank(O) {
    let b = this.M.get(O); if (b) return b; const g = doll(O), mv = new T.InstancedBufferAttribute(new Float32Array(CAP * 4), 4), m = new T.InstancedMesh(g, material(), CAP); mv.setUsage(T.DynamicDrawUsage); g.setAttribute('mv', mv); m.castShadow = true; m.frustumCulled = false; m.visible = false; m.setColorAt(0, new T.Color(1, 1, 1)); this.scene.add(m);
    const I = O.items, has = (...n) => n.some(q => I.includes(q)); b = { m, mv, n: 0, tris: g.attributes.position.count / 3, heavy: has('pike', 'spear', 'lance'), shoot: has('gun', 'xbow'), bow: has('bow'), spear: has('spear'), wall: has('ovalShield', 'scutum', 'aspis', 'rond'), ride: O.kind === 'monte' && O.mount !== 'foot', car: O.civ === 'egypt' && O.a === 1 && O.kind === 'monte' }; this.M.set(O, b); return b;
  }
  // mêmes poses que les soldats détaillés : 0 attente, 1 marche, 2 corps à corps, 3 tir
  put(O, i, x, y, z, ry, pose, t, fall = 0, pitch = 0) {
    const b = this.bank(O), n = b.n; if (n >= CAP) return; b.n++; const w = t * (b.ride ? 11 : 9) + i * 1.7, d = Math.min(1, fall * 1.7); let leg = 0, aa = -0.12, ab = b.wall ? -0.85 : -0.12, tilt = b.shoot ? -0.7 : 0.06, lean = 0, up = 0;
    if (pose === 1) { leg = Math.sin(w) * (b.ride ? 0.55 : 0.75); if (!b.ride) { aa = -leg * 0.7; if (!b.wall) ab = leg * 0.7; lean = 0.1; } up = Math.abs(Math.cos(w)) * 0.09; if (b.heavy) tilt = 0.25; } if (b.heavy) aa = -0.8; if (b.shoot && !b.ride) aa = ab = -1.05;
    if (pose === 2) { const s = Math.sin(t * 6.5 + i * 2.1); if (b.heavy) { tilt = 1.36 + s * 0.12; aa = -1 - s * 0.3; } else aa = -1.55 - s * 1.05; lean = b.ride ? -Math.max(0, Math.sin(t * 3.1 + i * 1.9)) * 0.14 : 0.1 + s * 0.08; if (!b.ride) leg = 0.35; }
    if (pose === 3) { if (b.bow) { ab = -1.5; aa = -1.35 - Math.max(0, Math.sin(t * 2.8 + i)) * 0.25; } else if (b.spear) { aa = -2.5 + Math.max(0, Math.sin(t * 2.8 + i)) * 1.5; tilt = 1.2; } else { aa = ab = -1.35; tilt = 0; } if (!b.ride) leg = 0.2; }
    const rx = lean + pitch - d * (b.ride ? 0.2 : 1.45), k = 0.95 + (i * 37 % 10) * 0.01, c = Math.cos(ry) * k, s = Math.sin(ry) * k, cx = Math.cos(rx), sx = Math.sin(rx), M = b.m.instanceMatrix.array, o = n * 16, V = b.mv.array, C = b.m.instanceColor.array, l = TINT[i % 7]; y += up + (b.ride ? -d * 1.5 : d * 0.25);
    M[o] = c; M[o + 1] = 0; M[o + 2] = -s; M[o + 3] = 0; M[o + 4] = s * sx; M[o + 5] = cx * k; M[o + 6] = c * sx; M[o + 7] = 0; M[o + 8] = s * cx; M[o + 9] = -sx * k; M[o + 10] = c * cx; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1;
    V[n * 4] = leg; V[n * 4 + 1] = aa; V[n * 4 + 2] = ab; V[n * 4 + 3] = tilt; C[n * 3] = C[n * 3 + 1] = C[n * 3 + 2] = l;
  }
  end() { this.drawn = 0; for (const b of this.M.values()) { const { m, mv, n } = b; m.count = n; m.visible = n > 0; this.drawn += n; if (!n) continue; for (const [a, k] of [[m.instanceMatrix, 16], [m.instanceColor, 3], [mv, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true; } } }
}
