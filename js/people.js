// Habitants, soldats, bêtes et charrettes.
import * as T from 'three';
import { Kit, rng } from './kit.js';
import { height, riverZ, EDGES } from './world.js';
import { cart } from './buildings.js';
import { carriage, car } from './later.js';
import { CIVS, ageOf, civOf, arid } from './ages.js';
import { LAND, NEW } from './lands.js';

const MAX = 270, SC = 1.32;
export function parts() {
  const P = {}, one = (n, f) => { const k = new Kit(n.length); f(k); P[n] = k.build(0); };
  one('leg', k => k.cyl(0, -0.82, 0, 0.115, 0.085, 0.82, '#ffffff', { jit: 0 }).box(0, -0.86, 0.05, 0.17, 0.11, 0.3, '#6b4a33', { jit: 0 }));
  one('body', k => k.cyl(0, -0.22, 0, 0.2, 0.31, 0.5, '#ffffff', { jit: 0, seg: 10 }).cyl(0, 0.28, 0, 0.27, 0.2, 0.42, '#ffffff', { jit: 0, seg: 10 }).cyl(0, 0.22, 0, 0.225, 0.225, 0.08, '#6b4a33', { jit: 0, seg: 10 }).ball(0, 0.69, 0, 0.26, '#ffffff', { jit: 0, sy: 0.4 }));
  one('head', k => k.ball(0, 0.94, 0, 0.225, '#ffffff', { jit: 0, det: 2 }).cyl(0, 0.68, 0, 0.09, 0.1, 0.15, '#f2e6dc', { jit: 0 }).ball(-0.08, 0.96, 0.205, 0.03, '#2a1c14', { jit: 0, det: 0 }).ball(0.08, 0.96, 0.205, 0.03, '#2a1c14', { jit: 0, det: 0 }).ball(0, 0.9, 0.225, 0.04, '#eccfc0', { jit: 0, det: 0 }));
  one('hair', k => k.ball(0, 1.01, -0.045, 0.24, '#ffffff', { jit: 0, det: 1, sy: 0.88 }));
  one('beard', k => k.ball(0, 0.82, 0.14, 0.13, '#ffffff', { jit: 0, det: 0, sz: 0.7 }).ball(-0.1, 0.85, 0.2, 0.06, '#ffffff', { jit: 0, det: 0, sy: 1.8 }).ball(0.1, 0.85, 0.2, 0.06, '#ffffff', { jit: 0, det: 0, sy: 1.8 }));
  one('arm', k => k.cyl(0, -0.34, 0, 0.09, 0.075, 0.36, '#ffffff', { jit: 0 }));
  one('hand', k => k.cyl(0, -0.62, 0, 0.065, 0.055, 0.3, '#ffffff', { jit: 0 }).ball(0, -0.64, 0, 0.075, '#ffffff', { jit: 0, det: 0 }));
  one('cape', k => k.quad([-0.27, 0.68, -0.2], [0.27, 0.68, -0.2], [0.36, -0.42, -0.42], [-0.36, -0.42, -0.42], '#ffffff', { jit: 0 }).quad([-0.27, 0.68, -0.2], [-0.36, -0.42, -0.42], [-0.34, -0.3, -0.16], [-0.28, 0.6, 0], '#e6e6e6', { jit: 0 }).quad([0.27, 0.68, -0.2], [0.36, -0.42, -0.42], [0.34, -0.3, -0.16], [0.28, 0.6, 0], '#e6e6e6', { jit: 0 }));
  one('basket', k => k.cyl(0, 1.2, 0, 0.36, 0.24, 0.28, '#b48748', { jit: 0, seg: 9 }).ball(0, 1.46, 0, 0.3, '#ffffff', { jit: 0, det: 0, sy: 0.5 }));
  one('spear', k => k.beam([0, -1.3, 0.08], [0, 1.25, 0.08], 0.03, '#8a6038').cone(0, 1.22, 0.08, 0.07, 0.34, '#c4c9d0', { seg: 4 }));
  one('tool', k => k.beam([0, -0.62, -0.1], [0, -0.62, 0.95], 0.035, '#8a6038').box(0, -0.8, 0.86, 0.07, 0.36, 0.14, '#8f959d'));
  one('ovalShield', k => k.cyl(0, -0.45, 0.17, 0.33, 0.33, 0.07, '#ffffff', { jit: 0, seg: 12, rx: 1.571, fz: 1.8 }).ball(0, -0.45, 0.27, 0.12, '#e4b83e', { jit: 0, det: 0 }).box(0, -0.98, 0.25, 0.06, 1.06, 0.03, '#e4b83e'));
  one('scutum', k => { for (let i = -1; i <= 1; i++) k.box(i * 0.24, -1, 0.22 - Math.abs(i) * 0.07, 0.26, 1.16, 0.06, '#c22a28', { ry: i * 0.45, jit: 0 }); k.ball(0, -0.42, 0.29, 0.12, '#e4b83e', { det: 0 }).box(0, -0.45, 0.262, 0.6, 0.06, 0.03, '#e4b83e').box(0, -0.92, 0.262, 0.06, 1, 0.03, '#e4b83e'); });
  one('helmR', k => { k.ball(0, 1.02, -0.02, 0.265, '#d9a93c', { sy: 0.85 }).box(0, 0.86, -0.22, 0.42, 0.07, 0.16, '#d9a93c'); for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.32; k.box(0, 1.02 + Math.cos(a) * 0.2, -0.02 - Math.sin(a) * 0.24, 0.09, 0.24, 0.11, '#c22a28', { rx: -a }); } for (const s of [-1, 1]) k.box(s * 0.2, 0.76, 0.06, 0.05, 0.24, 0.14, '#d9a93c'); });
  one('helmG', k => { k.ball(0, 1.02, -0.02, 0.26, '#b9893f', { sy: 0.9 }).cone(0, 1.2, 0, 0.09, 0.22, '#b9893f'); for (const s of [-1, 1]) k.box(s * 0.27, 1.05, 0, 0.05, 0.34, 0.2, '#f2ead8', { rz: -s * 0.35 }); });
  one('armor', k => { for (let i = 0; i < 4; i++) k.cyl(0, 0.24 + i * 0.1, 0, 0.27 + i * 0.012, 0.265 + i * 0.012, 0.09, '#c3c8cf', { seg: 10, jit: 0.02 }); for (const s of [-1, 1]) k.ball(s * 0.27, 0.64, 0, 0.13, '#c3c8cf', { det: 0 }); });
  one('pagne', k => { k.cyl(0, -0.52, 0, 0.27, 0.36, 0.72, '#ffffff', { jit: 0, seg: 10 }).box(0, -0.42, 0.3, 0.14, 0.6, 0.06, '#eab93c', { jit: 0 }); });
  one('nemes', k => { k.box(0, 0.74, -0.06, 0.5, 0.46, 0.34, '#eab93c', { jit: 0 }); for (let i = 0; i < 3; i++) k.box(0, 0.79 + i * 0.14, -0.06, 0.52, 0.06, 0.36, '#28456e', { jit: 0 }); });
  one('helmS', k => { k.ball(0, 1.02, -0.02, 0.262, '#c3c8cf', { sy: 0.95, jit: 0 }).cyl(0, 0.98, -0.02, 0.31, 0.33, 0.05, '#aeb4bc', { seg: 12, jit: 0 }).box(0, 1.1, -0.02, 0.05, 0.22, 0.4, '#dfe3e8', { jit: 0 }); });
  one('cap', k => k.cyl(0, 1.07, -0.02, 0.235, 0.25, 0.2, '#ffffff', { seg: 12, jit: 0 }).box(0, 1.05, 0.24, 0.3, 0.04, 0.16, '#e2e2e2', { jit: 0 }));
  one('topH', k => k.cyl(0, 1.08, -0.02, 0.36, 0.36, 0.04, '#26282e', { seg: 14, jit: 0 }).cyl(0, 1.1, -0.02, 0.24, 0.22, 0.34, '#26282e', { seg: 14, jit: 0 }).cyl(0, 1.12, -0.02, 0.236, 0.232, 0.07, '#7a2430', { seg: 14, jit: 0 }));
  one('turban', k => { for (let i = 0; i < 9; i++) { const a = i * 0.698; k.ball(Math.cos(a) * 0.17, 1.1, -0.02 + Math.sin(a) * 0.17, 0.12, '#ffffff', { det: 0, jit: 0, sy: 0.8 }); } k.ball(0, 1.18, -0.02, 0.17, '#e8dcc0', { det: 0, jit: 0 }); });
  one('helmC', k => { k.ball(0, 1, -0.02, 0.268, '#c98f3a', { sy: 0.98, jit: 0 }).box(0, 0.74, 0.17, 0.05, 0.24, 0.12, '#c98f3a', { jit: 0 }); for (const s of [-1, 1]) k.box(s * 0.17, 0.72, 0.1, 0.12, 0.26, 0.2, '#c98f3a', { jit: 0 }); for (let i = 0; i < 9; i++) { const a = -1.1 + i * 0.33; k.box(0, 1.02 + Math.cos(a) * 0.24, -0.02 - Math.sin(a) * 0.27, 0.08, 0.26, 0.12, i % 2 ? '#2b7fc4' : '#f6f0e2', { rx: -a, jit: 0 }); } });
  one('aspis', k => k.cyl(0, -0.45, 0.17, 0.47, 0.47, 0.06, '#c98f3a', { jit: 0, seg: 16, rx: 1.571 }).cyl(0, -0.45, 0.21, 0.39, 0.39, 0.05, '#2b7fc4', { jit: 0, seg: 16, rx: 1.571 }).box(0, -0.68, 0.27, 0.07, 0.46, 0.02, '#f6f0e2', { jit: 0 }).box(0, -0.48, 0.27, 0.42, 0.07, 0.02, '#f6f0e2', { jit: 0 }));
  one('tiara', k => { k.cyl(0, 1.02, -0.02, 0.29, 0.245, 0.34, '#e4b83e', { seg: 12, jit: 0.05 }).cyl(0, 1.02, -0.02, 0.255, 0.255, 0.08, '#7a2f7a', { seg: 12, jit: 0 }); });
  one('douli', k => k.cone(0, 1.04, -0.02, 0.5, 0.36, '#ffffff', { seg: 16, jit: 0 }).cyl(0, 1.02, -0.02, 0.5, 0.48, 0.03, '#d9c08a', { seg: 16, jit: 0 }));
  one('bun', k => k.ball(0, 1.27, -0.1, 0.11, '#ffffff', { det: 1, jit: 0 }).beam([-0.17, 1.26, -0.1], [0.17, 1.3, -0.1], 0.02, '#e4b83e', { seg: 4 }));
  one('bandeau', k => k.cyl(0, 1.0, -0.02, 0.246, 0.246, 0.08, '#ffffff', { seg: 14, jit: 0 }).beam([0.08, 1.05, -0.24], [0.16, 1.5, -0.34], 0.045, '#f6eedc', { r2: 0.02, seg: 4 }).beam([0.145, 1.42, -0.325], [0.165, 1.55, -0.35], 0.04, '#2f2a2a', { r2: 0.01, seg: 4 }));
  one('plumes', k => { k.cyl(0, 1.0, -0.02, 0.252, 0.252, 0.09, '#b5482a', { seg: 14, jit: 0 }); for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4, x = Math.sin(a) * 0.23, X = Math.sin(a) * 0.46, y = 1.06 + Math.cos(a) * 0.5; k.beam([x, 1.06, -0.16], [X, y, -0.24], 0.05, '#f6eedc', { r2: 0.045, seg: 4 }).beam([X, y, -0.24], [X * 1.14, y + 0.1, -0.26], 0.042, '#2f2a2a', { r2: 0.01, seg: 4 }); } });
  one('helmV', k => { k.ball(0, 1.02, -0.02, 0.262, '#b8bec6', { sy: 1, jit: 0 }).cyl(0, 0.97, -0.02, 0.272, 0.272, 0.07, '#b9893f', { seg: 14, jit: 0 }).box(0, 0.84, 0.24, 0.055, 0.18, 0.05, '#b9893f', { jit: 0 }).box(0, 1.04, -0.02, 0.05, 0.25, 0.5, '#b9893f', { jit: 0 }); for (const s of [-1, 1]) k.box(s * 0.1, 0.92, 0.24, 0.13, 0.04, 0.04, '#b9893f', { jit: 0 }); });
  one('helmK', k => { k.ball(0, 1.02, -0.02, 0.262, '#6a7078', { sy: 1.02, jit: 0 }).cyl(0, 0.96, -0.02, 0.27, 0.285, 0.06, '#e4b83e', { seg: 14, jit: 0 }).box(0, 0.76, -0.2, 0.42, 0.24, 0.08, '#6a7078', { jit: 0 }).cone(0, 1.26, -0.02, 0.05, 0.2, '#e4b83e', { seg: 6 }).ball(0, 1.5, -0.02, 0.09, '#d8281f', { det: 0, sy: 1.5 }); for (const s of [-1, 1]) k.box(s * 0.235, 0.76, 0.02, 0.05, 0.24, 0.18, '#6a7078', { jit: 0 }); });
  one('helmJ', k => { k.ball(0, 1.03, -0.02, 0.265, '#2f333c', { sy: 0.95, jit: 0 }).cyl(0, 0.94, -0.02, 0.28, 0.3, 0.05, '#e4b83e', { seg: 14, jit: 0 }); for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { const a = 1.35 + j * 0.74 * 0.78, r = 0.29 + i * 0.035; k.box(Math.sin(a) * r, 0.86 - i * 0.075, -0.02 + Math.cos(a) * r, 0.19, 0.07, 0.04, i % 2 ? '#2f333c' : '#b3323a', { ry: a, jit: 0 }); } for (const s of [-1, 1]) k.arc([[s * 0.05, 1.12, 0.24], [s * 0.2, 1.3, 0.26], [s * 0.24, 1.6, 0.2]], 0.035, 0.012, '#e4b83e', { n: 4, seg: 4 }); });
  one('armorJ', k => { for (let i = 0; i < 4; i++) k.cyl(0, 0.2 + i * 0.1, 0, 0.275 + i * 0.012, 0.28 + i * 0.012, 0.085, i % 2 ? '#2f333c' : '#ffffff', { seg: 10, jit: 0 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(s * 0.36, 0.34 + i * 0.11, 0, 0.07, 0.1, 0.3, i % 2 ? '#2f333c' : '#ffffff', { rz: s * 0.2, jit: 0 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.box(Math.sin(a) * 0.32, -0.3, Math.cos(a) * 0.32, 0.26, 0.44, 0.05, i % 2 ? '#2f333c' : '#ffffff', { ry: a, jit: 0 }); } });
  one('rond', k => k.cyl(0, -0.45, 0.17, 0.42, 0.42, 0.06, '#ffffff', { jit: 0, seg: 16, rx: 1.571 }).cyl(0, -0.45, 0.2, 0.425, 0.425, 0.03, '#8a6038', { jit: 0, seg: 16, rx: 1.571 }).cyl(0, -0.45, 0.21, 0.36, 0.36, 0.05, '#ffffff', { jit: 0, seg: 16, rx: 1.571 }).box(0, -0.8, 0.27, 0.1, 0.7, 0.02, '#f2ead8', { jit: 0 }).box(0, -0.5, 0.27, 0.7, 0.1, 0.02, '#f2ead8', { jit: 0 }).ball(0, -0.45, 0.28, 0.11, '#c3c8cf', { det: 0, jit: 0 }));
  one('robe', k => k.cyl(0, -0.8, 0, 0.34, 0.5, 0.52, '#ffffff', { jit: 0, seg: 10 }).cyl(0, -0.3, 0, 0.27, 0.34, 0.36, '#ffffff', { jit: 0, seg: 10 }));
  for (const n of ['head', 'hair', 'beard', 'helmR', 'helmG', 'nemes', 'helmS', 'cap', 'topH', 'turban', 'helmC', 'tiara', 'douli', 'bun', 'bandeau', 'plumes', 'helmV', 'helmK', 'helmJ', 'basket']) if (P[n]) { const f = n === 'basket' ? 0.92 : 0.84; P[n].translate(0, -0.7, 0).scale(f, f, f).translate(0, 0.7, 0); } // des têtes à l'échelle du corps
  return P;
}

const AGES = { // tenues du Moyen Âge à aujourd'hui, communes ; teint et cheveux suivent le peuple
  2: { tunic: ['#7a3b4a', '#3b5f7a', '#b8862e', '#5a7a4a', '#a5452e', '#d9c49a', '#4a4a7a'], leg: ['#6d5a3a', '#5a4632', '#8a3b2e', '#3f5a4a'] },
  3: { tunic: ['#8f1f3a', '#1f4f7a', '#d0982a', '#2f6a5a', '#6a2f6a', '#f2e6cc', '#c05a2a'], leg: ['#f2e6cc', '#8f1f3a', '#3a3a4a', '#d0982a'] },
  4: { tunic: ['#33363f', '#4a3f38', '#5a6a7a', '#7a2f3a', '#e6ddc8', '#3f5a4a', '#8a7a5a'], leg: ['#2c2f36', '#4a4038', '#5a554a'] },
  5: { tunic: ['#e84a3a', '#2f8fd0', '#f4f4f0', '#3fa86a', '#f2b42e', '#8a5ad0', '#2c3440', '#f08aa8'], leg: ['#2f4a7a', '#24282f', '#c9b48a', '#5a6a7a'] },
};
export const LOOK = {
  pre: { tunic: ['#9c6b41', '#b98754', '#7d5535', '#c89a68'], leg: ['#8a5a38', '#d9a27a', '#a06c44'], hair: ['#2f2118', '#4a3020', '#6b4326'], skin: ['#c98d63', '#d9a27a', '#b87c55'], sleeve: 0 },
  gaul: { tunic: ['#3f7f4a', '#2f6f9f', '#b8442e', '#d8a23a', '#7a4f8c', '#e3d2a4', '#5a8f8a'], leg: ['#a5452e', '#3b5f7a', '#6d6a3a', '#8a6038', '#c79a4a'], hair: ['#e0a83e', '#c9742a', '#a5552a', '#f0cf74', '#7a4a28'], skin: ['#f0c3a0', '#e8b48e', '#f4cfb0'], sleeve: 1 },
  egypt: { tunic: ['#fbf4e2', '#fbf4e2', '#fbf4e2', '#f0dcae', '#2f8f9a', '#d9a23a'], leg: ['#b5774a', '#a4683f', '#c48a5a'], hair: ['#1c1410', '#2a1c14', '#18100c'], skin: ['#b5774a', '#a4683f', '#c48a5a', '#8f5834'], sleeve: 0 },
  greek: { tunic: ['#fbf8f0', '#fbf8f0', '#4a8fd0', '#e6c98a', '#d8703f', '#f0e2c4', '#7fb0dc'], leg: ['#d9a27a', '#c98d63', '#e0ab82'], hair: ['#2a1c14', '#4a3020', '#6b4326', '#8a5a34'], skin: ['#e0ab82', '#d9a27a', '#c98d63', '#eab994'], sleeve: 0 },
  persia: { tunic: ['#7a2f7a', '#d9a23a', '#1f8a8f', '#b8402c', '#2f5fa8', '#f0dcae', '#4f8a4a'], leg: ['#e6c98a', '#7a2f4a', '#2f5f7a', '#c9702a'], hair: ['#1c1410', '#2a1c14', '#3a261a'], skin: ['#d2996c', '#c98d63', '#dca97e', '#b87c55'], sleeve: 1 },
  rome: { tunic: ['#f7f0df', '#f7f0df', '#c8342c', '#e6c98a', '#5f8fb8', '#f0e2c4', '#a8507a'], leg: ['#d9a27a', '#c98d63', '#e8b48e'], hair: ['#2a1c14', '#4a3020', '#6b4326', '#3a2a1e'], skin: ['#e0ab82', '#d9a27a', '#c98d63', '#eab994'], sleeve: 0 },
};
for (const c of NEW) LOOK[c] = LAND[c].look;
for (const c of CIVS) for (const a in AGES) { const e = arid(c) && a < 4; LOOK[c + a] = { ...LOOK[c], ...AGES[a], ...(e ? { tunic: ['#f4ead0', '#e3cfa0', '#3f7f8a', '#a5452e', '#d9a23a', '#6a7a4a'] } : {}), ...(LAND[c]?.later && a <= Math.min(4, LAND[c].dress.till) ? { tunic: LAND[c].later } : {}), ...(c === 'gaul' ? { hair: ['#7a4a28', '#4a3020', '#c9942a', '#a5552a', '#2f2118'] } : {}), sleeve: 1 }; }
export const COUNT = s => ({ pre: 26, gaul: 78, rome: 92, egypt: 88, greek: 90, persia: 90 }[s] || (ageOf(s) === 1 ? 88 : 104)); // silhouettes du premier village

export function buildPeople(scene, mat, surface) {
  const P = parts(), I = {}, two = new Set(['leg', 'arm', 'hand']);
  for (const n in P) { const m = new T.InstancedMesh(P[n], mat, two.has(n) ? MAX * 2 : MAX); m.castShadow = ['leg', 'body', 'head', 'scutum', 'basket', 'cape', 'pagne', 'robe'].includes(n); m.frustumCulled = false; m.setColorAt(0, new T.Color('#fff')); scene.add(m); I[n] = m; }
  const N = { ...EDGES.N }; let adj = {}, homes = []; const base = new Set(Object.keys(N));
  // réseau des rues : celui du village, plus les routes et constructions du joueur
  function network(nodes, links, hs) { for (const k in N) if (!base.has(k)) delete N[k]; Object.assign(N, nodes); adj = {}; for (const [a, b] of [...EDGES.L, ...links]) { (adj[a] ||= []).push(b); (adj[b] ||= []).push(a); } homes = hs; }
  network({}, [], []);
  const groundY = (x, z) => surface(x, z, state);
  const loop = new T.CatmullRomCurve3([[-13, 2], [-7, 4], [0, 9.2], [7, 4], [13, 2], [25, 2], [13.6, -9], [13, -28], [0, -31], [-13, -28], [-13, -10]].map(p => new T.Vector3(p[0], 0, p[1])), true, 'catmullrom', 0.25).getSpacedPoints(500), LEN = 500;
  let people = [], state = 'pre', r = rng(5), jobs = [];
  const c = new T.Color(), root = new T.Matrix4(), tmp = new T.Matrix4(), loc = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), v = new T.Vector3(), s1 = new T.Vector3(1, 1, 1), zero = new T.Matrix4().makeScale(0, 0, 0);

  const WORK = {
    pre: [['sit', 3.4, 3.8, 2.4], ['sit', -3.5, 3.6, -2.2], ['sit', 0.6, 6.4, 3.1], ['sit', -0.8, -2.2, 0], ['hammer', -13, 14.6, 0.3], ['hammer', -14.6, 13.4, 1.2], ['hoe', 13.5, -2.2, 3.1], ['talk', 3, -9.5, 0.7], ['talk', 4.4, -8.4, -2.3], ['fish', 4, 31, 0.2], ['fish', -5, 30, -0.2], ['chop', -30, 9, 1]],
    gaul: [['hammer', -20.4, 11.4, 2], ['talk', 20.6, -0.6, 0.4], ['talk', 21.2, 1, -2.8], ['talk', 25, -0.4, -0.5], ['sit', 19.6, 14.4, 1.6], ['sit', 25.6, 13.4, -1.6], ['sit', 20, 12.6, 1.6], ['talk', 3.4, 4.8, 0.8], ['talk', 4.4, 5.8, -2.3], ['hoe', -14, 62, 0.4], ['hoe', -28, 71.6, 2], ['hoe', 15, 71.6, 1], ['hoe', 30, 58, 0], ['fish', 24.6, 43.2, 0.3], ['chop', -47, 12, 2], ['chop', -49, -7, 0.6], ['talk', 50, -14, 1], ['talk', 51, -12.6, 2.6], ['talk', 1.6, -7.2, 3], ['hammer', -29, 10.6, 1]],
    rome: [['hammer', -20.2, 12.8, 2.2], ['talk', 18.6, -0.2, 3.1], ['talk', 23, -0.1, 3.1], ['talk', 27.4, -0.2, 3], ['talk', 24.6, 0.6, -2.4], ['sit', 21.4, 15.2, 3.1], ['sit', 25.2, 15.2, 3.1], ['talk', 6, 5.6, 0.8], ['talk', 7, 6.6, -2.3], ['talk', -7, -3.6, 0.6], ['talk', -6.4, -2.2, 3.4], ['hoe', -14, 71.8, 0.4], ['hoe', -28, 71.6, 2], ['hoe', 15, 71.6, 1], ['hoe', 30, 71.6, 0], ['fish', 14.8, 37, 0.3], ['talk', 25.6, 35.6, 1.2], ['chop', -47, 12, 2], ['talk', 46, -9, 1], ['talk', 47, -7.8, 2.6], ['talk', 1.6, -7, 3], ['talk', -1.8, -6.8, 3.2], ['chop', -28, 10.5, 1]],
    egypt: [['hammer', -21.4, 12.2, 2.2], ['hammer', -18.6, 12.6, -1], ['talk', 18.6, -0.4, 0.4], ['talk', 21, 1, -2.8], ['talk', 25, -0.4, -0.5], ['talk', 6, 5.6, 0.8], ['talk', 7, 6.6, -2.3], ['talk', -7, -3.6, 0.6], ['talk', -6.4, -2.2, 3.4], ['sit', 19.2, 16.8, 3.1], ['sit', 25, 16.8, 3.1], ['hoe', -14, 71.8, 0.4], ['hoe', -28, 71.6, 2], ['hoe', 15, 71.6, 1], ['hoe', 30, 71.6, 0], ['fish', 14.8, 37, 0.3], ['talk', 25.6, 35.6, 1.2], ['talk', 46, -9, 1], ['talk', 47, -7.8, 2.6], ['talk', 1.6, -3, 3], ['talk', -1.8, -2.8, 3.2], ['chop', -28, 10.5, 1]],
  };
  WORK.greek = WORK.rome.filter(w => w[0] !== 'sit' && w[1] !== -20.2); WORK.persia = WORK.egypt.filter(w => w[0] !== 'sit' && w[0] !== 'hammer'); for (const c of NEW) WORK[c] = WORK.greek;
  WORK.later = [['talk', 5.6, 4.6, 0.8], ['talk', 6.6, 5.6, -2.3], ['talk', -5.8, -1.6, 0.6], ['talk', -5.2, -0.2, 3.4], ['talk', 1.6, -6.4, 3], ['talk', -1.8, -6.2, 3.2], ['talk', 21, 1, -2.8], ['talk', 25, 0.8, 0.5], ['talk', 25.6, 34.6, 1.2], ['fish', 14.8, 37.4, 0.3], ['talk', 46, -9, 1], ['talk', 47, -7.8, 2.6], ['talk', -52, -9, 2.4], ['talk', -53.4, -8, -0.6]];
  WORK.fields = [['hoe', -14, 71.8, 0.4], ['hoe', -28, 71.6, 2], ['hoe', 15, 71.6, 1], ['hoe', 30, 71.6, 0]];
  function populate(st) {
    state = st; const age = ageOf(st), folk = civOf(st) || 'pre', east = arid(folk), gre = st === 'greek', per = st === 'persia'; r = rng(st.charCodeAt(0)); people = []; const D = LAND[folk]?.dress, G = LAND[folk]?.guard, on = D && age <= D.till, K = LOOK[st], pk = a => a[Math.floor(r() * a.length)];
    const mk = o => people.push({ x: 0, z: 0, ry: 0, ph: r() * 6, h: 0.93 + r() * 0.15, sp: 1.5 + r() * 0.7, lat: (r() - 0.5) * 1.9, born: 0, ...o });
    for (const [kind, x, z, ry] of WORK[st] || (age < 5 ? [...WORK.later, ...WORK.fields] : WORK.later)) mk({ kind, x, z, ry });
    const sold = age === 5 ? 0 : age > 1 ? 12 : st === 'pre' ? 4 : st === 'gaul' ? 10 : st === 'egypt' ? 12 : 18; for (let i = 0; i < sold; i++) { const w = st === 'rome' ? 3 : 2; mk({ kind: 'march', row: Math.floor(i / w), lat: (i % w - (w - 1) / 2) * 0.95, sold: 1, h: 1, ph: 0 }); }
    const names = Object.keys(N).filter(n => base.has(n) && adj[n] && !(st === 'pre' && !['CW', 'CE', 'CN', 'CS', 'S', 'K', 'A', 'B', 'Q'].includes(n)));
    while (people.length < COUNT(st)) { const a = pk(names), opts = adj[a].filter(n => names.includes(n)); if (!opts.length) continue; mk({ kind: 'walk', a, b: pk(opts), t: r(), names, carry: r() < 0.3 }); }
    for (const j of jobs) if (people.length < MAX) mk({ kind: 'work', job: j, x: j.x, z: j.z, sp: 1.5 + r() * 0.5, ph: r() * 40 });
    for (const h of homes) { if (people.length >= MAX) break; if (adj[h]?.length) for (let i = 0; i < 2 && people.length < MAX; i++) mk({ kind: 'walk', a: h, b: pk(adj[h]), t: r() * 0.6, names: null, carry: r() < 0.3 }); }
    people.forEach((p, i) => {
      const f = r() < 0.45 && !p.sold, set = (n, j, col) => I[n].setColorAt(j, c.set(col)), sk = pk(K.skin), tu = p.sold && st === 'rome' ? '#b8262a' : p.sold && age > 1 ? { gaul: '#2b4f9e', rome: age === 4 ? '#3f5a4a' : '#a8262a', egypt: age === 4 ? '#33507a' : '#1f7d74', greek: age === 4 ? '#2f4f8a' : '#2b7fc4', persia: age === 4 ? '#3a5a4a' : '#7a2f7a' }[folk] || (age === 4 ? LAND[folk].cap4 : LAND[folk].team) : p.sold && D ? LAND[folk].team : pk(K.tunic), le = p.sold && age === 4 ? '#a8262a' : f && st !== 'pre' && (age < 5 || r() < 0.3) ? tu : pk(K.leg), ha = pk(K.hair);
      for (const s of [0, 1]) { set('leg', i * 2 + s, le); set('arm', i * 2 + s, K.sleeve || p.sold ? tu : f ? tu : sk); set('hand', i * 2 + s, sk); }
      const nu = st === 'egypt' && !f, robe = (gre && f) || (per && (f || p.sold || r() < 0.7)) || (on && age < 5 && !p.sold && r() < (f ? D.f : D.m)) || (age > 1 && !(on && !f) && age < 5 && !p.sold && (f || (east && r() < 0.8))), hat = r(), lid = on && !p.sold && hat < D.p * (age === 5 ? 0.25 : 1) && !(f && D.hat === 'turban'); for (const n of ['douli', 'bun', 'bandeau', 'rond', 'armorJ']) set(n, i, n === 'douli' ? '#f0dca4' : n === 'bun' ? ha : n === 'bandeau' ? pk(['#a8442a', '#2f8f94', '#e4b83e']) : D ? LAND[folk].team : '#ffffff'); for (const n of ['plumes', 'helmV', 'helmK', 'helmJ']) set(n, i, '#ffffff'); set('robe', i, tu); set('cap', i, p.sold ? tu : folk === 'egypt' ? '#b3262a' : folk === 'persia' ? '#2a2c32' : pk(['#7a2430', '#2c3440', '#8a6a3a', '#3f5a7a'])); set('turban', i, p.sold ? LAND[folk]?.team || '#fbf4e2' : pk(D?.hats || ['#fbf4e2', '#fbf4e2', '#d9a23a', '#5a8f8a'])); set('pagne', i, '#fbf4e2'); set('nemes', i, '#ffffff'); if (nu) for (const s of [0, 1]) set('arm', i * 2 + s, sk); set('body', i, nu ? sk : tu); set('head', i, sk); set('hair', i, ha); set('beard', i, ha); set('cape', i, st === 'pre' ? '#8a5a38' : st === 'rome' ? (p.sold ? '#b8262a' : '#f4ead2') : pk(['#2f6f4a', '#7a3a2a', '#c79a3a', '#34597a'])); set('basket', i, pk(['#c8402f', '#e0a83a', '#7f9f3a', '#e9dcc0'])); set('ovalShield', i, pk(['#2f6f9f', '#b43a2a', '#3f7a3a', '#d08a2a']));
      p.f = f; p.show = { beard: !f && (st === 'gaul' ? 1 : st === 'pre' ? r() < 0.8 : r() < (age > 1 && age < 5 ? 0.45 : 0.15)), helmC: p.sold && gre, aspis: p.sold && gre, tiara: per && !f && (p.sold || r() < 0.5), cape: st === 'egypt' || per || age > 3 ? false : p.sold ? st !== 'pre' : r() < (st === 'pre' ? 0.7 : 0.35), helmR: p.sold && st === 'rome', helmG: p.sold && st === 'gaul', pagne: nu, nemes: st === 'egypt' && (p.sold || (!f && r() < 0.15)), robe, helmS: p.sold && (age === 2 || age === 3), turban: east && !f && !p.sold && (age === 2 || age === 3) && hat < 0.7, topH: !east && age === 4 && !f && !p.sold && hat < 0.45, cap: age === 4 ? p.sold || (!f && hat > 0.45 && hat < 0.8) : (age === 3 && !east && !f && !p.sold && hat < 0.5) || (age === 5 && hat < 0.12), armor: p.sold && (st === 'rome' || age === 2 || age === 3), scutum: p.sold && st === 'rome', ovalShield: p.sold && (st === 'gaul' || st === 'egypt' || per || age === 2), spear: p.sold || p.kind === 'fish', basket: (p.carry && age < 4) || p.kind === 'work', tool: ['chop', 'hoe', 'hammer', 'work'].includes(p.kind) };
      if (D) { const s = p.show, own = p.sold && (age === 1 || (age < 4 && (LAND[folk].later23 || LAND[folk].soft23))); if (own) { s.helmS = s.armor = s.ovalShield = false; for (const n of [...G.all, ...G.pied]) s[n] = true; if (G.all.includes('beard')) s.beard = true; } else if (!p.sold) { if (on) { s.topH = false; s.cap = false; if (lid) s[D.hat] = true; else if (D.bun) s.bun = f || (age < 4 && r() < 0.6); if (s.basket && s.douli) s.douli = false; } if (!f && age < 4 && D.beard) s.beard = r() < D.beard; else if (!D.beard && folk !== 'india') s.beard = !f && r() < 0.08; s.cape = age < 4 && !!D.cape && r() < D.cape; } }
    });
    for (const n in I) { if (I[n].instanceColor) I[n].instanceColor.needsUpdate = true; I[n].visible = ['leg', 'body', 'head', 'hair', 'arm', 'hand'].includes(n) || people.some(p => p.show[n]); }
  }
  const setP = (n, i, x, y, z, rx = 0, rz = 0) => { loc.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, 0, rz)), s1); I[n].setMatrixAt(i, tmp.multiplyMatrices(root, loc)); };
  function update(t, dt, scale = 1) {
    const n = scale > 0 ? people.length : 0; if (!n) { for (const k in I) I[k].count = 0; return; } for (const k in I) I[k].count = two.has(k) ? n * 2 : n;
    for (let i = 0; i < n; i++) {
      const p = people[i]; let kind = p.kind, move = 0, bob = 0, la = 0, lb = 0, aa = 0, ab = 0, dy = 0, lean = 0;
      if (p.kind === 'walk') {
        const A = N[p.a], B = N[p.b], l = Math.hypot(B[0] - A[0], B[1] - A[1]); p.t += p.sp * dt / l; if (p.t >= 1) { const o = adj[p.b].filter(m => (!p.names || p.names.includes(m))), nx = o.filter(m => m !== p.a); const from = p.b; if (!adj[from]?.length) { p.t = 1; continue; } p.b = nx.length ? nx[Math.floor(r() * nx.length)] : p.a; p.a = from; p.t = 0; }
        const a = N[p.a], b = N[p.b], L2 = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L2, uz = (b[1] - a[1]) / L2, side = Math.abs(p.lat) + 0.35, tx = a[0] + (b[0] - a[0]) * p.t - uz * side, tz = a[1] + (b[1] - a[1]) * p.t + ux * side;
        if (!p.init) { p.x = tx; p.z = tz; p.init = 1; } const k = Math.min(1, dt * 3.5); p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; let d = Math.atan2(ux, uz) - p.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); p.ry += d * Math.min(1, dt * 6); move = p.sp;
      } else if (p.kind === 'march') {
        const f = i2 => loop[((Math.floor(i2) % LEN) + LEN) % LEN], u = t * 4.6 - p.row * 4.6, a = f(u), b = f(u + 1), g = u - Math.floor(u), d = f(u + 5), ang = Math.atan2(d.x - a.x, d.z - a.z); p.x = a.x + (b.x - a.x) * g + Math.cos(ang) * p.lat; p.z = a.z + (b.z - a.z) * g - Math.sin(ang) * p.lat; p.ry = ang; move = 1.9; p.ph = 0;
      }
      else if (kind === 'work') { // du bâtiment à l'arbre, au rocher ou au filon, puis retour chargé
        const j = p.job, dx = j.tx - j.x, dz = j.tz - j.z, l = Math.max(0.01, Math.hypot(dx, dz)), T1 = l / p.sp, C = T1 * 2 + 9, u = (t + p.ph) % C, out = u < T1, act = !out && u < T1 + 8; if (!j.on) { p.show.basket = false; } else { const k = out ? u / T1 : act ? 1 : Math.max(0, 1 - (u - T1 - 8) / T1); p.x = j.x + dx * k; p.z = j.z + dz * k; const a = Math.atan2(dx, dz) + (out || act ? 0 : Math.PI); let d = a - p.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); p.ry += d * Math.min(1, dt * 7); move = act || (k === 0 && u > 1) ? 0 : p.sp; p.show.basket = !out && !act; p.show.tool = !p.show.basket; kind = act ? j.act : 'talk'; }
      }
      const w = t * (p.sold ? 7 : 4.6 * move) + p.ph;
      if (move) { la = Math.sin(w) * 0.55; lb = -la; aa = -la * 0.8; ab = la * 0.8; bob = Math.abs(Math.cos(w)) * 0.05; if (p.show.basket) { aa = ab = -2.75; } if (p.sold) { ab = -1.15; aa = state === 'pre' ? aa : -0.75; } }
      else if (kind === 'sit') { la = lb = -1.45; dy = -0.42; aa = -0.7 + Math.sin(t * 1.3 + p.ph) * 0.35; ab = -0.6; }
      else if (kind === 'talk') { aa = -0.5 + Math.sin(t * 2.2 + p.ph) * 0.5; ab = Math.sin(t * 1.4 + p.ph) * 0.15 - 0.1; bob = Math.sin(t * 1.7 + p.ph) * 0.012; }
      else if (kind === 'fish') { ab = -1.1 + Math.sin(t * 0.8 + p.ph) * 0.1; aa = -0.9; }
      else { const s = Math.sin(t * (kind === 'hammer' ? 5 : 2.8) + p.ph), k = s > 0 ? s : s * 0.6; aa = ab = -1.35 - k * 1.05; lean = 0.14 - k * 0.14; la = 0.2; lb = -0.25; }
      const g = groundY(p.x, p.z), S = SC * p.h * (p.f ? 0.95 : 1) * scale * (p.job && !p.job.on ? 0 : 1);
      root.compose(v.set(p.x, g + (0.9 + bob + dy) * S, p.z), q.setFromEuler(e.set(lean, p.ry, 0, 'YXZ')), new T.Vector3(S, S, S));
      setP('leg', i * 2, -0.12, 0, 0, la); setP('leg', i * 2 + 1, 0.12, 0, 0, lb); setP('body', i, 0, 0, 0); setP('head', i, 0, 0, 0); setP('hair', i, 0, 0, 0);
      for (const a of ['arm', 'hand']) { setP(a, i * 2, -0.31, 0.62, 0, ab, -0.1); setP(a, i * 2 + 1, 0.31, 0.62, 0, aa, 0.1); }
      const sh = p.show, opt = (n, ...a) => { if (sh[n]) setP(n, i, ...a); else if (I[n].visible) I[n].setMatrixAt(i, zero); };
      opt('beard', 0, 0, 0); opt('cape', 0, 0, 0, move ? 0.12 + Math.sin(w * 2) * 0.05 : 0); opt('basket', 0, 0, 0); opt('helmR', 0, 0, 0); opt('helmG', 0, 0, 0); opt('armor', 0, 0, 0); opt('pagne', 0, 0, 0); opt('nemes', 0, 0, 0); for (const n of ['helmS', 'helmC', 'helmV', 'helmK', 'helmJ', 'armorJ', 'tiara', 'cap', 'topH', 'turban', 'robe', 'douli', 'bun', 'bandeau', 'plumes']) opt(n, 0, 0, 0); opt('aspis', -0.36, 0.68, 0.24); opt('rond', -0.36, 0.68, 0.24);
      opt('scutum', -0.36, 0.62, 0.28); opt('ovalShield', -0.36, 0.68, 0.24); opt('spear', 0.4, 0.42, 0.28, p.kind === 'fish' ? 1.1 : 0.06); opt('tool', 0.2, 0.62, 0, aa + 1.35 - 0.2);
    }
    for (const n in I) I[n].instanceMatrix.needsUpdate = true;
  }
  return { populate, update, network, workers: L => { jobs = L; }, get list() { return people; }, groundY };
}

/* ---------- animaux ---------- */
export function beast(o) {
  const parts = [new Kit(o.seed), new Kit(2), new Kit(3)], [b, l1, l2] = parts, { L, H, W, leg, c, c2 = c } = o;
  b.ball(0, leg + H / 2, 0, 1, c, { det: 2, sx: W / 2, sy: H / 2, sz: L / 2, jit: 0 });
  o.extra?.(b);
  for (const [k, a] of [[l1, 1], [l2, -1]]) for (const s of [-1, 1]) k.cyl(s * W * 0.3, -leg - 0.05, s * a * L * 0.3, o.lr || W * 0.17, (o.lr || W * 0.17) * 0.8, leg + H * 0.35, c2, { jit: 0.02 });
  return { b: b.build(0), l1: l1.build(0), l2: l2.build(0), leg };
}
export const horse = () => beast({ seed: 7, L: 2, H: 1, W: 0.8, leg: 1, c: '#6b4227', c2: '#5a3620', lr: 0.1, extra: k => { k.beam([0, 1.7, 0.7], [0, 2.5, 1.25], 0.24, '#6b4227').ball(0, 2.6, 1.5, 0.22, '#6b4227', { sz: 1.9 }).beam([0, 1.9, 0.5], [0, 2.75, 1.1], 0.1, '#2a1c14').beam([0, 1.7, -0.9], [0, 0.8, -1.2], 0.1, '#2a1c14'); for (const s of [-1, 1]) k.cone(s * 0.1, 2.75, 1.2, 0.06, 0.2, '#6b4227', { seg: 4 }); } });
export const elephant = () => beast({ seed: 8, L: 3.4, H: 2, W: 1.8, leg: 1.15, c: '#8f8a92', c2: '#7f7a84', lr: 0.3, extra: k => { k.ball(0, 2.75, 1.85, 0.72, '#949098', { sy: 1.1 }).arc([[0, 2.6, 2.4], [0, 1.8, 2.85], [0, 1, 2.75], [0, 0.6, 3.05]], 0.24, 0.1, '#8f8a92'); for (const s of [-1, 1]) k.ball(s * 0.85, 2.75, 1.6, 0.62, '#7f7a84', { sx: 0.22 }).arc([[s * 0.36, 2.2, 2.35], [s * 0.5, 1.75, 2.95], [s * 0.4, 1.95, 3.4]], 0.11, 0.03, '#f4ead2', { n: 5 }).ball(s * 0.5, 2.95, 2.32, 0.07, '#1c120a', { det: 0 }); k.beam([0, 2.2, -1.65], [0, 1.2, -1.95], 0.07, '#7f7a84'); for (let i = 0; i < 5; i++) k.box(0, 3.02 - Math.abs(i - 2) * 0.05, -0.75 + i * 0.36, 1.3, 0.14, 0.38, i % 2 ? '#e4b83e' : '#d43a3a'); for (const s of [-1, 1]) k.box(s * 0.9, 1.9, 0, 0.08, 1.05, 1.7, '#d43a3a', { rz: s * 0.12 }).box(s * 0.94, 1.82, 0, 0.08, 0.14, 1.75, '#e4b83e'); k.box(0, 3.32, 2, 0.5, 0.12, 0.6, '#e4b83e', { rx: 0.5 }); } });
export function buildAnimals(scene, mat, groundY) {
  const D = {
    mammoth: beast({ seed: 1, L: 4.4, H: 2.7, W: 2.3, leg: 1.25, c: '#7a4c2c', c2: '#6b4227', lr: 0.42, extra: k => { k.ball(0, 3.5, 0.9, 1.15, '#85552f', { sy: 0.9 }).ball(0, 3.55, 2.3, 0.95, '#7a4c2c', { sy: 1.15 }).ball(0, 4.45, 2.2, 0.6, '#8f5c34').arc([[0, 3.2, 3.1], [0, 2, 3.6], [0, 0.9, 3.4], [0, 0.5, 3.8]], 0.36, 0.14, '#7a4c2c'); for (const s of [-1, 1]) k.arc([[s * 0.5, 2.8, 2.9], [s * 0.95, 1.7, 3.9], [s * 0.8, 1.5, 5], [s * 0.2, 2.3, 5.5]], 0.17, 0.05, '#f4ead2').ball(s * 0.95, 3.6, 2.05, 0.45, '#6b4227', { sx: 0.3 }).ball(s * 0.66, 3.75, 2.95, 0.09, '#1c120a', { det: 0 }); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; k.cone(Math.sin(a) * 1.05, 2, Math.cos(a) * 1.95, 0.3, 1.25, '#6b4227', { rx: Math.PI, seg: 5, jit: 0.14 }); } } }),
    deer: beast({ seed: 2, L: 1.5, H: 0.7, W: 0.6, leg: 0.95, c: '#a86d3a', lr: 0.07, extra: k => { k.beam([0, 1.45, 0.55], [0, 2.1, 0.95], 0.16, '#a86d3a').ball(0, 2.2, 1.08, 0.19, '#a86d3a', { sz: 1.5 }).ball(0, 1.45, -0.75, 0.13, '#f2ead8', { det: 0 }); for (const s of [-1, 1]) k.arc([[s * 0.08, 2.32, 1], [s * 0.4, 2.7, 0.8], [s * 0.45, 3.2, 1]], 0.045, 0.02, '#e9d8b4').beam([s * 0.35, 2.65, 0.82], [s * 0.35, 2.95, 1.2], 0.03, '#e9d8b4'); } }),
    sheep: beast({ seed: 3, L: 1.35, H: 0.85, W: 0.85, leg: 0.4, c: '#f4ecdc', c2: '#4b3f36', lr: 0.075, extra: k => { for (let i = 0; i < 12; i++) k.ball(k.rand(-0.32, 0.32), 0.85 + k.rand(-0.1, 0.35), k.rand(-0.5, 0.5), 0.3, '#f7f0e2', { det: 0, jit: 0.03 }); k.ball(0, 1.1, 0.78, 0.2, '#4b3f36', { sz: 1.35 }); for (const s of [-1, 1]) k.ball(s * 0.2, 1.14, 0.7, 0.1, '#4b3f36', { det: 0, sy: 0.5 }); } }),
    boar: beast({ seed: 4, L: 1.5, H: 0.8, W: 0.7, leg: 0.36, c: '#8a5a3c', c2: '#6b4227', lr: 0.09, extra: k => { k.ball(0, 0.75, 0.75, 0.34, '#7d5035', { sz: 1.2 }).cyl(0, 0.68, 1.02, 0.12, 0.15, 0.25, '#c98d7a', { rx: 1.57 }); for (const s of [-1, 1]) k.cone(s * 0.19, 1, 0.7, 0.1, 0.2, '#6b4227', { seg: 4 }); } }),
    ox: beast({ seed: 5, L: 2.3, H: 1.15, W: 1, leg: 0.72, c: '#c08a55', lr: 0.13, extra: k => { k.ball(0, 1.65, 1.15, 0.36, '#c08a55', { sz: 1.35 }).ball(0, 1.52, 1.58, 0.22, '#ecd9bf'); for (const s of [-1, 1]) k.arc([[s * 0.2, 1.85, 1.05], [s * 0.6, 1.95, 1.1], [s * 0.72, 2.3, 1.2]], 0.075, 0.025, '#f2ead8', { n: 4 }); } }),
  };
  D.horse = horse(); D.elephant = elephant(); D.bison = beast({ seed: 9, L: 2.5, H: 1.35, W: 1.15, leg: 0.72, c: '#6b4a34', c2: '#5a3c2a', lr: 0.13, extra: k => { k.ball(0, 1.95, 0.55, 0.78, '#5a3c2a', { sy: 1.05 }).ball(0, 1.5, 1.4, 0.45, '#4a3022', { sy: 1.1 }).cone(0, 0.62, 1.5, 0.16, 0.5, '#3a2418', { rx: Math.PI }); for (const s of [-1, 1]) k.arc([[s * 0.32, 1.75, 1.3], [s * 0.6, 1.85, 1.35], [s * 0.6, 2.15, 1.38]], 0.07, 0.02, '#e9d8b4', { n: 4 }); } });
  D.hippo = beast({ seed: 6, L: 3.2, H: 1.5, W: 1.6, leg: 0.4, c: '#8a7480', c2: '#7a6570', lr: 0.24, extra: k => { k.ball(0, 1.35, 1.7, 0.62, '#8a7480', { sz: 1.1 }).ball(0, 1.15, 2.4, 0.55, '#a08893', { sz: 1.05, sy: 0.85 }); for (const s of [-1, 1]) k.ball(s * 0.32, 1.95, 1.5, 0.15, '#7a6570', { det: 0 }).ball(s * 0.34, 1.8, 1.95, 0.09, '#1c120a', { det: 0 }).ball(s * 0.22, 1.5, 2.8, 0.09, '#5a4650', { det: 0 }); } });
  const kc = new Kit(12); cart(kc, '#e0b04a'); const cartM = new T.Mesh(kc.build(0), mat); cartM.castShadow = true; scene.add(cartM); const kr = new Kit(13); carriage(kr); const carrM = new T.Mesh(kr.build(0), mat); carrM.castShadow = true; carrM.visible = false; scene.add(carrM);
  const autos = Array.from({ length: 6 }, (_, i) => { const k = new Kit(i * 7 + 3); car(k, 0, 0, 0, ['#c8352c', '#2f6fb0', '#f2f2ee', '#3a4048', '#e0a52a', '#4f8f5a'][i]); return k.build(0); }), fleet = []; let streets = [];
  const M = {}; for (const n in D) { M[n] = ['b', 'l1', 'l2'].map(p => { const m = new T.InstancedMesh(D[n][p], mat, 60); m.castShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; }); }
  const HERD = {
    pre: { mammoth: [[43, 21, 7], [43, 21, 7.5], [-22, 64, 9], [-32, 72, 7], [-14, 74, 8]], deer: [[24, 64, 8], [30, 70, 6], [22, 72, 7], [-54, 4, 6], [54, 6, 6]] },
    gaul: { sheep: [[56, 10, 6], [60, 14, 5], [53, 14, 6], [58, 6, 5], [62, 9, 4], [-54, 14, 5], [-57, 11, 4]], boar: [[-31, 13, 1.5], [-33, 11, 1.2], [6, 66, 3], [4.5, 70, 2.5], [-29, -9.5, 0.8]] },
    egypt: { sheep: [[-54, 14, 5], [-57, 11, 4], [-52, 9, 4], [8, 82, 4], [-8, 84, 4]], ox: [[-52, 22, 4], [12, 58, 2]], hippo: [[-26, riverZ(-26), 4], [-30, riverZ(-30), 3], [46, riverZ(46), 4], [-120, riverZ(-120), 5], [140, riverZ(140), 5]] },
    rome: { sheep: [[56, 10, 6], [60, 14, 5], [53, 14, 6], [58, 6, 5], [62, 9, 4], [-54, 14, 5], [-57, 11, 4], [50, 9, 5]], boar: [[4.5, 74, 2.5]], ox: [[-52, 20, 4]] },
  };
  HERD.greek = { ...HERD.rome, ox: [] }; HERD.persia = { sheep: HERD.egypt.sheep, ox: HERD.egypt.ox }; HERD.china = HERD.japan = HERD.greek; HERD.india = { ox: [[-52, 20, 4], [-55, 24, 4], [6, 74, 2.5]], elephant: [[57, 11, 5], [61, 7, 6], [-56, 12, 4]] }; HERD.viking = { sheep: HERD.rome.sheep, deer: [[-54, 22, 5], [-50, 18, 4], [5, 74, 2.5]] }; HERD.native = { bison: [[56, 10, 6], [61, 14, 5], [54, 15, 6], [59, 6, 5], [-55, 14, 5], [-58, 10, 4]], deer: [[6, 75, 3]] };
  const wild = []; { const rr = rng(77); for (let i = 0; i < 400 && wild.length < 48; i++) { const x = (rr() - 0.5) * 2800, z = (rr() - 0.5) * 2600; if (Math.hypot(x, z) < 190) continue; if ([[0, 0], [16, 0], [-16, 0], [0, 12], [0, -12]].some(o => { const h = height(x + o[0], z + o[1]); return h < 2 || h > 34; })) continue; for (let j = 0; j < 4; j++) wild.push([x + (rr() - 0.5) * 9, z + (rr() - 0.5) * 9, 4 + rr() * 6]); } }
  const way = [[-54, 4], [-39, 2], [-13, 2], [-8.4, 4], [-3, 9.6], [0, 15], [0, 28], [0, 53], [2.5, 55.5], [30, 55]], wl = []; let tot = 0; for (let i = 1; i < way.length; i++) { const l = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); wl.push(l); tot += l; }
  HERD.later = { sheep: [[56, 10, 6], [60, 14, 5], [53, 14, 6], [58, 6, 5], [62, 9, 4], [-54, 14, 5], [-57, 11, 4]], ox: [[-52, 22, 4]] };
  const at = s => { s = Math.max(0, Math.min(tot - 0.01, s)); let i = 0; while (s > wl[i]) s -= wl[i++]; const a = way[i], b = way[i + 1], k = s / wl[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  let herd = [], st = 'pre'; const root = new T.Matrix4(), loc = new T.Matrix4(), tmp = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  const draw = (n, i, x, y, z, ry, w, s) => { const g = D[n]; root.compose(v.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), new T.Vector3(s, s, s)); M[n][0].setMatrixAt(i, root); for (const [j, a] of [[1, w], [2, -w]]) { loc.compose(v.set(0, g.leg, 0), q.setFromEuler(e.set(a, 0, 0)), one); M[n][j].setMatrixAt(i, tmp.multiplyMatrices(root, loc)); } };
  // chaque voiture suit sa voie à droite, puis revient par l'autre côté
  function drive(t, scale) {
    let n = 0; const put = (x, y, z, ry, tilt, k) => { let m = fleet[n]; if (!m) { m = new T.Mesh(autos[n % autos.length], mat); m.castShadow = true; scene.add(m); fleet.push(m); } m.visible = k > 0.02; m.position.set(x, y, z); m.rotation.set(tilt, ry, 0, 'YXZ'); m.scale.setScalar(Math.max(0.01, k)); n++; };
    const run = (L, pos, phase, v, w) => { const u = ((t * v / L + phase) % 2 + 2) % 2, f = u < 1, s = (f ? u : 2 - u) * L, a = pos(s), b = pos(Math.min(L, s + 1)), c = pos(Math.max(0, s - 1)), l = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1, ux = (b[0] - c[0]) / l * (f ? 1 : -1), uz = (b[1] - c[1]) / l * (f ? 1 : -1), x = a[0] - uz * w, z = a[1] + ux * w, y = groundY(x, z), y2 = groundY(x + ux * 1.6, z + uz * 1.6); put(x, y + 0.04, z, Math.atan2(ux, uz), -Math.atan2(y2 - y, 1.6), Math.min(1, Math.min(s, L - s) / 3) * scale); };
    for (let i = 0; i < 4; i++) run(tot, at, i * 0.5, 5.2, 0.95); streets.forEach((r, i) => { const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), pos = s => [r.a[0] + (r.b[0] - r.a[0]) * s / L, r.a[1] + (r.b[1] - r.a[1]) * s / L]; run(L, pos, i * 0.63, 6.5, 0.85); if (L > 90) run(L, pos, i * 0.63 + 1, 6.5, 0.85); }); for (; n < fleet.length; n++) fleet[n].visible = false;
  }
  return {
    get herd() { return herd; },
    // voitures d'aujourd'hui : rues du village et routes du joueur
    traffic(roads) { streets = roads.filter(r => Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]) > 24).slice(0, 24); },
    populate(s) { st = s; const age = ageOf(s), H = HERD[s] || HERD.later, pull = age === 4 ? 'horse' : 'ox'; herd = []; for (const n in D) (H[n] || []).forEach((h, i) => herd.push({ n, cx: h[0], cz: h[1], R: h[2], ph: i * 2.1 + n.length, i })); wild.forEach((h, i) => { const c = civOf(s), n = s === 'pre' && i % 8 < 3 ? 'mammoth' : c === 'india' && i % 8 < 3 ? 'elephant' : c === 'native' && i % 8 < 5 ? 'bison' : 'deer'; herd.push({ n, cx: h[0], cz: h[1], R: h[2], ph: i * 1.7, i: herd.filter(q => q.n === n).length }); }); if (age && age < 5) herd.push({ n: pull, cart: 1, i: herd.filter(q => q.n === pull).length }); for (const n in D) for (const m of M[n]) m.count = herd.filter(h => h.n === n).length; cartM.visible = age > 0 && age < 4; carrM.visible = age === 4; for (const m of fleet) m.visible = false; },
    update(t, scale = 1) {
      for (const h of herd) {
        if (h.cart) { const T2 = (tot - 8) / 1.5, u = (t / T2) % 2, f = u < 1, s = 4 + (f ? u : 2 - u) * (tot - 8), [x, z] = at(s), [x2, z2] = at(s + (f ? 2 : -2)), [xb, zb] = at(s - (f ? 3.9 : -3.9)), ry = Math.atan2(x2 - x, z2 - z), rc = Math.atan2(x - xb, z - zb); draw(h.n, h.i, x, groundY(x, z), z, ry, Math.sin(t * 4) * 0.3, 1.1 * scale); const cy = groundY(xb, zb), V = h.n === 'horse' ? carrM : cartM; V.position.set(xb, cy, zb); V.rotation.set(-Math.atan2(groundY(x, z) - cy, 3.9), rc, 0, 'YXZ'); V.scale.setScalar(1.05 * scale); continue; }
        const sp = h.n === 'mammoth' || h.n === 'elephant' ? 0.075 : 0.1, a = t * sp + h.ph + Math.sin(t * 0.13 + h.ph) * 0.8, x = h.cx + Math.cos(a) * h.R, z = h.cz + Math.sin(a) * h.R * 0.6, a2 = a + 0.05; const x2 = h.cx + Math.cos(a2) * h.R, z2 = h.cz + Math.sin(a2) * h.R * 0.6;
        if (h.gone > t) { draw(h.n, h.i, 0, -90, 0, 0, 0, 0.001); continue; } h.x = x; h.z = z; draw(h.n, h.i, x, h.n === 'hippo' ? Math.max(height(x, z), -0.95) : height(x, z) - 0.03, z, Math.atan2(x2 - x, z2 - z), Math.sin(t * (h.n === 'mammoth' || h.n === 'elephant' ? 1.6 : 3.4) + h.ph) * 0.32, (h.n === 'mammoth' ? 1.15 : 1.25) * scale);
      }
      for (const n in D) for (const m of M[n]) m.instanceMatrix.needsUpdate = true; if (ageOf(st) === 5) drive(t, scale);
    },
  };
}
