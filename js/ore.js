// Filons d'or posés sur la carte, et la mine qu'on bâtit à côté.
import * as T from 'three';
import { Kit, rng } from './kit.js';
import { height, HALF, geo, smooth } from './world.js';
import { TEAM } from './troops.js';

export const REACH = 25; // distance entre la mine et son filon
const flat = (x, z) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 9; i++) { const a = i * 0.785, r = i ? 15 : 0, h = height(x + Math.cos(a) * r, z + Math.sin(a) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); } return lo > 2.4 && hi < 80 && hi - lo < 5.5; };
const rich = (x, z) => +(0.85 + Math.min(0.45, Math.hypot(x, z) / 3000) + smooth(8, 40, height(x, z)) * 0.3).toFixed(2);
export const vein = (x, z) => ({ x, z, k: rich(x, z), h: height(x, z), r: { x, z, w: 3.6, d: 3.6, a: 0 } });
export function findVeins(free) { // deux filons près du premier village, les autres au loin : il faut aller les chercher
  const r = rng(geo.seed * 7919 + geo.id.length * 131 + geo.id.charCodeAt(1)), L = [], apart = (x, z, d) => L.every(v => Math.hypot(v.x - x, v.z - z) > d), add = (x, z) => { x = Math.round(x); z = Math.round(z); if (flat(x, z) && free(x, z)) L.push(vein(x, z)); };
  for (let i = 0; i < 1400 && L.length < 2; i++) { const a = r() * 6.283, R = 125 + r() * 90 + i * 0.25, x = Math.cos(a) * R, z = Math.sin(a) * R; if (apart(x, z, 110)) add(x, z); }
  for (let i = 0; i < 1600 * geo.size && L.length < MAX(); i++) { const x = (r() - 0.5) * (HALF * 2 - 260), z = (r() - 0.5) * (HALF * 2 - 260); if (Math.hypot(x, z) > 330 && apart(x, z, 300)) add(x, z); } return L;
}
export const MAX = () => [0, 26, 64, 110][geo.size]; // plus la carte est grande, plus il y a de filons
export const nearVein = (L, x, z, d = REACH) => L.reduce((b, v) => { const q = Math.hypot(v.x - x, v.z - z); return q < d && (!b || q < b.q) ? { v, q } : b; }, null)?.v || null;
const nuggets = (k, x, y, z, r, n) => { for (let i = 0; i < n; i++) { const a = k.rand(0, 6.283), b = k.rand(0.15, 1.25); k.ball(x + Math.cos(a) * Math.cos(b) * r, y + Math.sin(b) * r * 0.85, z + Math.sin(a) * Math.cos(b) * r, k.rand(0.08, 0.2), i % 3 ? '#f2b92c' : '#ffd95e', { det: 0 }); } };
export class Ore {
  constructor(scene, mat) { const k = new Kit(41); for (const [x, z, s, c] of [[0, 0, 1.7, '#8d8478'], [1.9, 0.7, 1.1, '#9c9284'], [-1.6, 1.1, 1.25, '#857c70'], [-0.7, -1.7, 1.2, '#978d80'], [1.3, -1.5, 0.85, '#8a8074'], [0.4, 2.2, 0.7, '#a0968a']]) { k.rock(x, s * 0.45, z, s, c); nuggets(k, x, s * 0.4, z, s * 0.98, Math.round(s * 13)); } this.m = new T.InstancedMesh(k.build(0), mat, 30); this.at = [0, 0]; this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.m.count = 0; scene.add(this.m); this.list = []; }
  set(L) { this.list = L; this.fill(); }
  // on ne dessine que les trente filons les plus proches
  show(x, z) { if (this.list.length > 30 && Math.hypot(x - this.at[0], z - this.at[1]) > 200) { this.at = [x, z]; this.fill(); } }
  fill() { const [x, z] = this.at, L = this.list.map((v, i) => [Math.hypot(v.x - x, v.z - z), v, i]); if (L.length > 30) L.sort((a, b) => a[0] - b[0]); const o = new T.Object3D(); L.slice(0, 30).forEach(([, v, i], n) => { o.position.set(v.x, v.h - 0.2, v.z); o.rotation.y = i * 2.1; o.scale.setScalar(0.95 + v.k * 0.25); o.updateMatrix(); this.m.setMatrixAt(n, o.matrix); }); this.m.count = Math.min(30, L.length); this.m.instanceMatrix.needsUpdate = true; }
}

/* ---------- la mine, à chaque époque ---------- */
const WOOD = '#7a5230', DARK = '#4a3222', EARTH = ['#8f7f68', '#9c8a70', '#7f7060'];
const wagon = (k, x, z, ry, c = WOOD) => { k.push(x, 0, z, ry).box(0, 0.45, 0, 1, 0.6, 1.5, c); for (const s of [-1, 1]) for (const q of [-0.5, 0.5]) k.cyl(s * 0.5, 0.28, q, 0.26, 0.26, 0.1, '#33302c', { rz: 1.571, seg: 8 }); k.ball(0, 1.05, 0, 0.55, '#8d8478', { det: 0, sy: 0.5, sz: 1.3 }); nuggets(k, 0, 1, 0, 0.5, 9); k.pop(); };
const heap = (k, x, z, s) => { k.ball(x, 0, z, s, '#8d8478', { det: 0, sy: 0.65 }); nuggets(k, x, 0, z, s * 0.85, 10); };
function hill(k) { for (const [x, z, r, i] of [[0, -2.6, 2.5, 0], [-3, -2.7, 1.9, 1], [3, -2.6, 2, 2], [-4.6, -2.2, 1.2, 0], [4.7, -2, 1.2, 1], [0.8, -3.1, 2.2, 2]]) k.rock(x, r * 0.5, z, r, EARTH[i]); }
const portal = (k, c, h = 2.5) => { k.box(0, 0, 0.05, 2, h, 1, '#1d1712', { jit: 0 }); for (const s of [-1, 1]) k.box(s * 1.15, 0, 0.35, 0.34, h, 0.6, c); k.box(0, h, 0.35, 3.1, 0.36, 0.7, c); };
const rails = k => { for (const s of [-0.4, 0.4]) k.box(s, 0.06, 2.1, 0.1, 0.1, 4.6, '#4a4f55', { jit: 0 }); for (let i = 0; i < 6; i++) k.box(0, 0.02, 0.2 + i * 0.8, 1.3, 0.08, 0.24, DARK); };
const frame3 = (k, c, h) => { for (const s of [-1, 1]) for (const z of [-0.9, 0.9]) k.beam([3.3 + s * 1, 0, 0.8 + z], [3.3 + s * 0.35, h, 0.8 + z * 0.3], 0.13, c); k.box(3.3, h, 0.8, 1.2, 0.2, 1, c).cyl(3.3, h + 0.75, 0.8, 0.75, 0.75, 0.16, c, { rx: 1.571, seg: 14 }).cyl(3.3, h + 0.75, 0.8, 0.5, 0.5, 0.2, '#2a2622', { rx: 1.571, seg: 12 }); };
function draw(k, civ, a) {
  const team = TEAM[civ] || '#b8442e', stone = ['egypt', 'persia', 'india', 'native'].includes(civ) ? '#dcc190' : '#c9c0b0'; hill(k);
  if (!a) { heap(k, -1.8, 1.2, 0.9); heap(k, 1.6, 1.7, 0.7); k.cyl(0.2, 0, 2.6, 0.55, 0.4, 0.35, '#b48748', { seg: 9 }); nuggets(k, 0.2, 0.2, 2.6, 0.4, 6); return; }
  portal(k, a > 3 ? '#8a4a3a' : a > 1 ? stone : WOOD, a > 2 ? 2.8 : 2.5); heap(k, -4.3, 2.6, 1); if (a > 2) rails(k); wagon(k, a > 2 ? 0 : 1.7, a > 2 ? 2.7 : 2.2, a > 2 ? 0 : 0.6, a > 3 ? '#4a5058' : WOOD);
  if (a < 4) { for (const [x, z] of [[-4.8, 1], [-2, 1], [-4.8, 3.6], [-2, 3.6]]) k.beam([x, 0, z], [x, 2.4, z], 0.1, WOOD); k.quad([-5.1, 2.3, 0.7], [-1.7, 2.3, 0.7], [-1.7, 2.75, 3.9], [-5.1, 2.75, 3.9], team).box(-3, 0, 1.6, 1.4, 0.8, 0.8, WOOD).box(-3, 0.8, 1.6, 1.2, 0.1, 0.6, '#c49a63'); nuggets(k, -3, 0.85, 1.6, 0.35, 8); }
  if (a === 1) { k.beam([3.2, 0, 1], [3.2, 2.6, 1], 0.12, WOOD).beam([4.6, 0, 1], [4.6, 2.6, 1], 0.12, WOOD).beam([3, 2.5, 1], [4.8, 2.5, 1], 0.16, WOOD).beam([3.9, 2.5, 1], [3.9, 0.9, 1], 0.04, '#e8dab8').cyl(3.9, 0.4, 1, 0.38, 0.28, 0.5, '#94683f', { seg: 9 }); }
  if (a === 2 || a === 3) { frame3(k, WOOD, a === 2 ? 3.4 : 4.4); if (a === 3) k.box(3.3, 0, 0.8, 2.5, 1.2, 2.3, stone); k.beam([-1.6, 0, 0.2], [-1.6, 3.6, 0.2], 0.08, DARK).quad([-1.6, 2.5, 0.2], [-0.5, 2.5, 0.2], [-0.5, 3.4, 0.2], [-1.6, 3.4, 0.2], team); }
  if (a === 4) { k.box(-3.2, 0, 1.4, 3, 2.6, 2.6, '#a5553f'); k.quad([-4.9, 2.6, -0.1], [-1.5, 2.6, -0.1], [-1.5, 3.8, 1.4], [-4.9, 3.8, 1.4], '#4f5a66').quad([-4.9, 3.8, 1.4], [-1.5, 3.8, 1.4], [-1.5, 2.6, 2.9], [-4.9, 2.6, 2.9], '#4f5a66').cyl(-4.3, 2.4, 0.6, 0.42, 0.34, 4, '#9a4f3c', { seg: 10 }).emit('smoke', -4.3, 6.6, 0.6, 1.1); for (const x of [-3.9, -2.5]) k.box(x, 1, 2.72, 0.6, 1, 0.08, '#f2d79a', { glow: 1 }); frame3(k, '#5a3f2a', 5); }
  if (a === 5) { frame3(k, '#d8dde2', 6); k.box(-3.3, 0, 1.3, 3, 2.4, 2.8, '#eef0f2').box(-3.3, 2.4, 1.3, 3.2, 0.2, 3, team).beam([1.6, 0.6, 3.4], [-1.4, 3, 2.6], 0.2, '#e0a52a'); heap(k, 2.2, 3.7, 0.8); for (const x of [-4.1, -2.6]) k.box(x, 0.9, 2.72, 0.9, 0.9, 0.08, '#bfe0f0', { glow: 1 }); }
}
const TEXT = ['Des pierres qui brillent. Leur valeur viendra plus tard.', 'Une galerie étayée suit le filon.', 'Un treuil remonte le minerai du puits.', 'Des wagonnets roulent sur des rails de bois.', 'La machine à vapeur pompe l’eau des galeries.', 'Un puits profond, des tapis et des capteurs.'];
export const mineDef = (civ, a) => [k => draw(k, civ, a), a ? (a > 3 ? 'Mine d’or profonde' : 'Mine d’or') : 'Pierres dorées', TEXT[a]];
