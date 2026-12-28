// Terrain, rivière, ciel, végétation et sols peints.
import * as T from 'three';
import { NOISE, AIR, airU, tex } from './gfx.js';
import { ageOf, civOf, kin } from './ages.js';
import { rng } from './kit.js';
import { LAND } from './lands.js';

export const WATER = 0.35, FLAT = 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 5, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 9) * 0.17;

/* ---------- géographie : un carré de 4 km de côté, le village de départ au centre ---------- */
export let HALF = 2048; // demi-côté de la carte ; il suit la taille choisie
export const SIZES = { 1: ['Grande', 4], 2: ['Immense', 8], 3: ['Gigantesque', 12] };
// six territoires ; le premier, relief 0, est la carte d'origine. Autour du village (130 m), le sol est toujours le même.
export const LANDS = {
  pays: { name: 'Le Grand Pays', level: 'Accessible', text: 'Un peu de tout : forêts, collines, lacs, montagnes au nord et la mer à l’est.', good: ['Équilibré', 'Accès à la mer'], bad: [], reach: 1 },
  plaines: { name: 'Les Plaines', level: 'Accessible', text: 'De la place partout pour bâtir et de grands champs, mais peu de forêts et peu de pierre.', good: ['Terrain plat', 'Trajets faciles'], bad: ['Bois rare', 'Pierre rare'], reach: 1 },
  lacs: { name: 'Les Mille Lacs', level: 'Intermédiaire', text: 'Des lacs et des forêts épaisses. Il faut contourner l’eau ou lancer des ponts.', good: ['Bois abondant', 'Terres humides'], bad: ['Terrain morcelé'], reach: 1 },
  cote: { name: 'La Côte', level: 'Intermédiaire', text: 'La mer borde tout le sud. Les collines montent vers les montagnes du nord.', good: ['Longue côte', 'Pierre en hauteur'], bad: ['Peu de place au sud'], reach: 0.9 },
  ile: { name: 'La Grande Île', level: 'Exigeant', text: 'La mer de tous côtés, une montagne au milieu des terres et des rivaux tout proches.', good: ['Mer partout'], bad: ['Place limitée', 'Rivaux proches'], reach: 0.76 },
  montagnes: { name: 'Les Hautes Vallées', level: 'Exigeant', text: 'Des vallées étroites entre de hauts sommets. La pierre abonde, le terrain plat se mérite.', good: ['Pierre abondante'], bad: ['Peu de terrain plat', 'Rivaux proches'], reach: 0.72 },
};
export const geo = { id: 'pays', seed: 0, reach: 1, size: 1 }; let ph = [0, 0, 0, 0, 0, 0], ox = 0, oz = 0, plain = true;
export const riverZ = x => { const a = Math.abs(x), k = smooth(160, 620, a); return 38 + 5.5 * Math.sin(x * 0.03 + 0.5) + 14 * smooth(50, 170, a) * Math.sin(x * 0.017) + (k ? k * (170 * Math.sin(x * 0.0031 + 0.4 + ph[0]) + 55 * Math.sin(x * 0.0079 + 1 + ph[1])) : 0); };
const northX = z => 660 + 100 * Math.sin(z * 0.0056 + ph[2]) + 36 * Math.sin(z * 0.017), southX = z => -830 + 130 * Math.sin(z * 0.0047 + 2 + ph[3]) + 34 * Math.sin(z * 0.015);
const LAKES0 = [[-540, -640, 200, 125], [470, 800, 150, 105], [-1380, 420, 170, 230], [1010, -900, 120, 90]];
const PLACES0 = [['Montagnes du Nord', 60, -1690], ['Grand lac', -540, -640], ['Lac du Sud', 470, 800], ['Lac de l’Ouest', -1380, 420], ['La mer', 1800, 620], ['Monts du Couchant', -1810, -640], ['Grandes plaines', -250, 1330]];
const coast = z => 1490 + 190 * Math.sin(z * 0.0021 + 1 + ph[4]) + 70 * Math.sin(z * 0.0073 + ph[5]), south = x => 860 + 120 * Math.sin(x * 0.0026 + 2 + ph[4]) + 50 * Math.sin(x * 0.0083 + ph[5]);
const isle = (x, z) => { const a = Math.atan2(z, x); return 1450 + 130 * Math.sin(a * 2 + ph[4]) + 80 * Math.sin(a * 5 + 1 + ph[5]) + (noise((x + ox) * 0.0036 + 9, (z + oz) * 0.0036) - 0.5) * 420 - Math.hypot(x, z); }, peak = () => [-560 + 90 * Math.sin(ph[2]), -620 + 90 * Math.sin(ph[3])];
let LAKES = LAKES0, pools = null, streams = []; // pools : les lacs rangés par carrés, sur les grandes cartes ; streams : les rivières en plus
const POOL = 512, poolKey = (x, z) => Math.floor(x / POOL) * 512 + Math.floor(z / POOL), NONE = [];
const bend = (s, z) => s.x + 130 * Math.sin(z * 0.0042 + s.p) + 70 * Math.sin(z * 0.0013 + s.p * 2) + 34 * Math.sin(z * 0.015);
const LAKE_NAMES = ['Lac Clair', 'Lac aux Hérons', 'Lac Noir', 'Lac des Saules', 'Lac du Levant', 'Lac Profond', 'Lac des Brumes', 'Lac aux Loups']; export const PLACES = [...PLACES0];
export function setLand(id, seed = 0, size = 1) { // vrai si la carte a changé
  if (!Object.hasOwn(LANDS, id)) id = 'pays'; seed = Math.min(99, Math.max(0, Math.floor(+seed) || 0)); size = SIZES[+size] ? +size : 1; if (geo.id === id && geo.seed === seed && geo.size === size) return false; HALF = 2048 * size; uni.span.value = HALF * 2;
  const r = rng(4001 + seed * 131), j = v => (seed ? (r() - 0.5) * v : 0); Object.assign(geo, { id, seed, size, reach: LANDS[id].reach }); plain = id === 'pays' && !seed; ph = ph.map(() => j(12.5)); ox = seed ? 300 + r() * 4000 : 0; oz = seed ? 300 + r() * 4000 : 0;
  LAKES = LAKES0.map(([x, z, a, b]) => [x + j(260), z + j(260), a * (1 + j(0.5)), b * (1 + j(0.5))]); let P = PLACES0.map(p => [...p]); for (const i of [0, 1, 2]) { P[i + 1][1] = LAKES[i][0]; P[i + 1][2] = LAKES[i][1]; }
  if (id === 'plaines') { LAKES = LAKES.slice(1, 3); P = [P[2], P[3], ['Grandes plaines', -250, 1330], ['Plaine du Nord', 120, -1250], ['Plaine de l’Est', 1450, -300], ['Terres du Couchant', -1350, -700]]; }
  if (id === 'lacs') { LAKES = []; for (let q = 0; q < 900 && LAKES.length < 17; q++) { const a = r() * 6.283, d = 420 + r() * 1450, x = Math.cos(a) * d, z = Math.sin(a) * d, u = 75 + r() * 130, v = 60 + r() * 95; if (Math.max(Math.abs(x), Math.abs(z)) < 1880 && LAKES.every(l => Math.hypot(l[0] - x, l[1] - z) > Math.max(l[2], l[3]) + Math.max(u, v) + 90)) LAKES.push([x, z, u, v]); } const N = ['Grand lac', 'Lac des Brumes', 'Lac Noir', 'Lac aux Cygnes', 'Lac Long']; P = [P[0], ...[...LAKES].sort((a, b) => b[2] * b[3] - a[2] * a[3]).slice(0, 5).map((l, i) => [N[i], l[0], l[1]])]; }
  if (id === 'cote') { LAKES = LAKES.filter((l, i) => i !== 1 && l[1] < 300); P = [P[0], ['La mer', 200, 1450], ['Grand lac', LAKES[0][0], LAKES[0][1]], ['Collines de l’Est', 1350, -350], ['Monts du Couchant', -1810, -640]]; }
  if (id === 'ile') { LAKES = [[620 + j(120), 560 + j(120), 95, 70]]; const [x, z] = peak(); P = [['Le Pic', x, z], ['Mer du Nord', 200, -1750], ['Mer du Sud', -200, 1750], ['Petit lac', LAKES[0][0], LAKES[0][1]], ['Cap de l’Est', 1180, 60], ['Cap de l’Ouest', -1180, 160]]; }
  if (id === 'montagnes') { LAKES = [LAKES[0], LAKES[1]]; P = [['Montagnes du Nord', 60, -1500], ['Lac d’altitude', LAKES[0][0], LAKES[0][1]], ['Lac du Sud', LAKES[1][0], LAKES[1][1]], ['Monts du Couchant', -1600, -300], ['Monts du Levant', 1600, 300], ['Montagnes du Sud', -100, 1550]]; }
  pools = null; streams = []; if (size > 1) { // les mers et les montagnes reculent, et le pays gagné se remplit de lacs, de rivières et de collines
    const own = new Set(LAKES.map(l => l[0] + '/' + l[1])); P = P.map(([n, x, z]) => (own.has(x + '/' + z) ? [n, x, z] : [n, x * size, z * size])); const q = rng(9001 + seed * 57 + id.length), many = ({ lacs: 15, plaines: 3, montagnes: 3 }[id] || 5) * (size * size - 1), n0 = LAKES.length, inner = id === 'lacs' ? 1950 : 1800;
    LAKES = [...LAKES]; for (let i = 0; i < 6000 && LAKES.length < n0 + many; i++) { const x = (q() - 0.5) * 2 * (HALF - 220), z = (q() - 0.5) * 2 * (HALF - 220), u = 75 + q() * 170, v = 60 + q() * 130; if (Math.hypot(x, z) < inner || Math.abs(z - riverZ(x)) < v + 130 || sea(x, z) < 420 || !LAKES.every(l => Math.hypot(l[0] - x, l[1] - z) > Math.max(l[2], l[3]) + Math.max(u, v) + 150)) continue; LAKES.push([x, z, u, v]); if (P.length < 6 + size * 5) P.push([LAKE_NAMES[(LAKES.length - n0 - 1) % 8], x, z, 1]); }
    { const seen = new Set(); P = P.filter(p => !seen.has(p[0]) && seen.add(p[0])); } pools = new Map(); for (const l of LAKES) for (let x = Math.floor((l[0] - l[2] * 3.4) / POOL); x <= Math.floor((l[0] + l[2] * 3.4) / POOL); x++) for (let z = Math.floor((l[1] - l[3] * 3.4) / POOL); z <= Math.floor((l[1] + l[3] * 3.4) / POOL); z++) { const k = x * 512 + z; if (!pools.has(k)) pools.set(k, []); pools.get(k).push(l); }
    for (let i = 0; i < size * 2; i++) streams.push({ x: (i % 2 ? 1 : -1) * (2150 + (i >> 1) * 1650 + q() * 420), d: i % 4 < 2 ? 1 : -1, p: q() * 6.28 });
  }
  PLACES.splice(0, 99, ...P); return true;
}
// distance signée à la mer, propre à chaque territoire (sans limite s'il n'y en a pas)
const sea = (x, z) => geo.size > 1 ? sea1(x / geo.size, z / geo.size) * geo.size : sea1(x, z), sea1 = (x, z) => geo.id === 'pays' ? (x > 1080 ? coast(z) - x : 1e4) : geo.id === 'cote' ? south(x) - z : geo.id === 'ile' ? isle(x, z) : 1e4;
// distance signée à l'eau, en largeurs de berge : < 0 dans l'eau, > 0 à terre
let wide = 0; // de loin, le maillage est lâche : on élargit les cours d'eau pour qu'ils restent continus
function shore(x, z) {
  let m = 400, rz = riverZ(x), dz = Math.abs(z - rz); const w = 1 + smooth(170, 1350, x) * 2.6 + smooth(-300, -1500, x) * 0.3;
  if (dz < 420 * 1.6) { const s = (riverZ(x + 2) - riverZ(x - 2)) / 4; m = dz / Math.sqrt(1 + s * s) - (6.6 + (noise(x * 0.12, z > rz ? 3 : 9) - 0.5) * 2.2) * w; }
  const big = geo.size; if (z < rz && z > -1560 * big && Math.abs(x - 660) < 560) { const s = (northX(z + 2) - northX(z - 2)) / 4; m = Math.min(m, Math.abs(x - northX(z)) / Math.sqrt(1 + s * s) - 6.2 * smooth(-1600 * big, -900 * big, z) - 0.6); }
  if (z > rz && z < 1760 * big && Math.abs(x + 830) < 580) { const s = (southX(z + 2) - southX(z - 2)) / 4; m = Math.min(m, Math.abs(x - southX(z)) / Math.sqrt(1 + s * s) - 6 * smooth(1800 * big, 1100 * big, z) - 0.6); }
  for (const s of streams) if ((z - rz) * s.d > 0 && Math.abs(x - s.x) < 640) { const k = (bend(s, z + 2) - bend(s, z - 2)) / 4; m = Math.min(m, Math.abs(x - bend(s, z)) / Math.sqrt(1 + k * k) - 6.4 * smooth(HALF - 100, HALF * 0.55, Math.abs(z)) - 0.6); }
  m -= wide;
  for (const [cx, cz, rx, ry] of pools ? pools.get(poolKey(x, z)) || NONE : LAKES) { const e = Math.hypot((x - cx) / rx, (z - cz) / ry); if (e < 3.4) m = Math.min(m, (e - 1 - (noise(x * 0.012 + cx, z * 0.012) - 0.5) * 0.45) * Math.min(rx, ry)); }
  { let c = sea(x, z); if (c < 420) { c += (noise(x * 0.01, z * 0.01) - 0.5) * 60; if (c < -90) { const isl = fbm(x * 0.0055 + 70, z * 0.0055 + 30); c = Math.max(c, (isl - (geo.id === 'pays' ? 0.63 : 0.71) - (geo.size > 1 ? (geo.id === 'pays' ? 0.05 : 0.06) : 0)) * 420); } m = Math.min(m, c); } }
  return m;
}
const WOOD = { plaines: -0.07, lacs: 0.05, montagnes: 0.02 };
export const forest = (x, z) => fbm((x + ox) * 0.0052 + 90, (z + oz) * 0.0052 + 17) * 0.8 + noise((x + ox) * 0.021, (z + oz) * 0.021 + 60) * 0.2 + (WOOD[geo.id] || 0);
// le relief au-dessus de la plaine : collines puis montagnes. base : la carte d'origine, sinon celle du territoire
function rise(x, z, base) {
  const id = base ? 'pays' : geo.id; let X = base ? x : x + ox, Z = base ? z : z + oz; const hill = id === 'plaines' ? 0.1 : id === 'montagnes' ? 1.5 : id === 'cote' ? 0.6 + 0.8 * smooth(200, -900, z) : 1;
  const hm = smooth(0.54, 0.76, fbm(X * 0.0019 + 11, Z * 0.0019 + 4)) * hill; let up = (noise(X * 0.012, Z * 0.012) - 0.35) * 3 + (hm > 0 ? hm * (8 + 58 * fbm(X * 0.0065 + 3, Z * 0.0065 + 7)) : 0);
  const w = (noise(X * 0.0022 + 5, Z * 0.0022) - 0.5) * 420, far = Math.hypot(x, z), q0 = base ? 1 : geo.size; let mt; if (q0 > 1 && id !== 'montagnes') { x /= q0; z /= q0; }
  if (id === 'plaines') mt = Math.max(smooth(-1950, -2900, z + w), smooth(-1950, -2900, x + w)) * 0.55; else if (id === 'ile') { const [a, b] = peak(); mt = smooth(470, 120, Math.hypot(x - a, z - b) * (q0 > 1 ? 1.35 : 1) + w * 0.4) * 0.9; }
  else if (id === 'montagnes') mt = smooth(520, 1350, Math.hypot(x, z) + w * 1.1) * (0.12 + 0.95 * smooth(0.36, 0.62, fbm(X * 0.0013 + 30, Z * 0.0013 + 60))); else if (id === 'cote') mt = Math.max(smooth(-950, -1600, z + w), smooth(-1430, -1930, x + w * 0.8) * smooth(500, -200, z));
  else mt = Math.max(smooth(-1130, -1750, z + w), smooth(-1430, -1930, x + w * 0.8), smooth(1720, 2300, z + w * 0.5) * 0.4);
  if (q0 > 1 && (id === 'pays' || id === 'cote' || id === 'ile')) mt = Math.max(mt, smooth(0.58, 0.74, fbm(X * 0.0009 + 70, Z * 0.0009 + 20)) * smooth(1550, 2300, far) * 0.62); // des chaînes au milieu des terres
  if (mt > 0) { if (!base) { const a = noise(X * 0.0061 + 3, Z * 0.0061 + 9), b = noise(X * 0.0061 + 40, Z * 0.0061 + 70); X += (a - 0.5) * 260; Z += (b - 0.5) * 260; } const q = 1 - Math.abs(2 * noise(X * 0.0043, Z * 0.0043 + 20) - 1), q2 = 1 - Math.abs(2 * noise(X * 0.0105 + 8, Z * 0.0105) - 1); up += mt * (24 + 170 * q * q + 62 * q2 * q + 18 * noise(X * 0.034, Z * 0.034)); } return up;
}
function raw(x, z) {
  const d = shore(x, z), r = Math.hypot(x * 0.85, z * (z > 0 ? 0.8 : 1)), out = smooth(72, 190, r); let h = FLAT;
  if (out > 0) { const own = plain ? 0 : smooth(130, 300, Math.hypot(x, z)); let up = own < 1 ? rise(x, z, true) : 0; if (own > 0) up += (rise(x, z) - up) * own; h += Math.max(-0.6, up) * out * smooth(6, 95, d); }
  const t = smooth(-2.2, 4, d); return -2.6 - 9 * smooth(-14, -120, d) + (h + 2.6) * t;
}
// terrassements : chaque construction aplanit son sol
const CELL = 48, pads = new Map(), key = (i, j) => i * 4096 + j; let padCount = 0;
const each = (p, f) => { const R = Math.hypot(p.w, p.d) + 8; for (let i = Math.floor((p.x - R) / CELL); i <= Math.floor((p.x + R) / CELL); i++) for (let j = Math.floor((p.z - R) / CELL); j <= Math.floor((p.z + R) / CELL); j++) f(key(i, j)); };
export const moved = []; // terrains touchés depuis le dernier calcul des chemins
export function addPad(p) { padCount++; moved.push([p.x, p.z, Math.hypot(p.w, p.d) + 8]); p.c = Math.cos(p.a); p.s = Math.sin(p.a); each(p, k => { if (!pads.has(k)) pads.set(k, []); pads.get(k).push(p); }); }
export function removePad(p) { padCount--; moved.push([p.x, p.z, Math.hypot(p.w, p.d) + 8]); each(p, k => pads.set(k, pads.get(k).filter(q => q !== p))); }
const padsAt = (x, z) => padCount ? pads.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) : null;
const pdist = (p, x, z) => { const X = x - p.x, Z = z - p.z; return Math.hypot(Math.max(0, Math.abs(X * p.c - Z * p.s) - p.w), Math.max(0, Math.abs(X * p.s + Z * p.c) - p.d)); };
export const natural = raw;
export function height(x, z) {
  const h = raw(x, z), L = padsAt(x, z); if (!L || !L.length) return h; let S = 0, W = 0, m = 0;
  for (const p of L) { const d = pdist(p, x, z); if (d < 6) { const k = smooth(6, 0.6, d), w = k / (d + 0.12) ** 2; S += w * p.h; W += w; if (k > m) m = k; } }
  return W ? h + (S / W - h) * m : h;
}
export const padAt = (x, z, m = 0) => { const L = padsAt(x, z); return L ? L.some(p => pdist(p, x, z) < m) : false; };

export const uni = { top: { value: null }, span: { value: 4096 }, fow: { value: null }, fowK: { value: 0 }, mist: { value: new T.Color(0.5, 0.55, 0.62) }, night: { value: 0 }, time: { value: 0 }, wave: { value: 1e4 }, texA: { value: null }, texB: { value: null }, dry: { value: 0 }, cold: { value: 0 }, s1: { value: new T.Color(0.66, 0.41, 0.155) }, s2: { value: new T.Color(0.86, 0.62, 0.29) } };
// près de l'eau, la terre reste verte même au pays du désert
export const humid = (x, z) => smooth(120, 26, shore(x, z) + (noise(x * 0.02, z * 0.02) - 0.5) * 50);

export { NOISE } from './gfx.js';
const BUMP = `vec3 bump(vec3 p,vec3 n,float h){vec3 dx=dFdx(p),dy=dFdy(p),r1=cross(dy,n),r2=cross(n,dx);float e=dot(dx,r1);vec3 g=sign(e)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(e)*n-g);}`;
const U = o => Object.assign(o.uniforms, airU);
const SHADE = `gl_FragColor.rgb*=1.-.36*cloud(vA.xz)*aDay;`; // l'ombre des nuages glisse sur le pays

// brouillard de guerre : les objets d'une zone inconnue ne sont pas dessinés, ceux qu'on ne voit plus s'assombrissent
export function veil(m) {
  const before = m.onBeforeCompile, key = before.toString() + (m.userData.key || ''); m.customProgramCacheKey = () => 'v' + key; m.onBeforeCompile = s => {
    before(s); U(s); s.uniforms.uFow = uni.fow; s.uniforms.uFowK = uni.fowK; s.uniforms.uSpan = uni.span;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFow;uniform float uFowK,uSpan;varying float vFow;varying vec3 vA;').replace('#include <project_vertex>', `#include <project_vertex>
      vFow=1.;vec4 fo=vec4(0.,0.,0.,1.),fv=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        fo=instanceMatrix*fo;fv=instanceMatrix*fv;
      #endif
      fv=modelMatrix*fv;vA=fv.xyz;if(uFowK>.5){fo=modelMatrix*fo;vFow=textureLod(uFow,fv.xz/uSpan+.5,0.).g;if(textureLod(uFow,fo.xz/uSpan+.5,0.).r<.5)gl_Position=vec4(2.,2.,2.,1.);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFow;varying vec3 vA;').replace('void main() {', (s.fragmentShader.includes('float vn(') ? '' : NOISE) + AIR + '\nvoid main() {').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + SHADE + 'gl_FragColor.rgb=mix(mix(vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11))),gl_FragColor.rgb,.65)*.6,gl_FragColor.rgb,vFow);' + (m.fog === false ? '' : 'gl_FragColor.rgb=air(gl_FragColor.rgb,vA);')).replace('#include <fog_fragment>', '');
  }; return m;
}
// matériau commun à toutes les constructions : couleur par sommet, grain, lumière des fenêtres la nuit
// la matière se lit dans la couleur : gris clair = pierre, brun = bois, clair et chaud = enduit, pente = toit
const MATTER = `vec4 matter(vec3 k,float ny){float mx=max(k.r,max(k.g,k.b)),mn=min(k.r,min(k.g,k.b)),sa=(mx-mn)/max(mx,.002),lu=dot(k,vec3(.3,.59,.11)),gr=k.g/max(k.r,.002);
  float ro=smoothstep(.22,.36,ny)*smoothstep(.985,.93,ny),wo=smoothstep(.5,.62,sa)*smoothstep(.27,.34,gr)*step(gr,1.02)*smoothstep(.3,.17,lu),st=smoothstep(.4,.3,sa)*smoothstep(.05,.12,lu)*smoothstep(.78,.6,lu)*(1.-ro)*smoothstep(.6,.3,abs(ny));
  vec4 m=vec4(st,wo*(1.-ro*.4),0.,ro*(1.-wo));m.z=max(0.,1.-m.x-m.y-m.w);return m;}\n`; // pierre, bois, enduit, toit : deviné d'après la couleur
export function buildingMaterial(plain = false, sheet = null) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map: sheet }); m.userData.key = plain ? 'nu' : '';
  m.onBeforeCompile = s => {
    s.uniforms.uNight = uni.night; s.uniforms.uS = tex.wall; s.uniforms.aTop = uni.top;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;varying float vGlow;varying vec3 vP,vO;varying vec4 vM;\n' + MATTER).replace('#include <begin_vertex>', `#include <begin_vertex>
      vGlow=glow;vP=position;vO=normal;vM=matter(color,normal.y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;uniform sampler2D uS;uniform vec3 aTop;varying float vGlow;varying vec3 vP,vO;varying vec4 vM;\n' + MATTER + NOISE + BUMP)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gl=vGlow;vec4 mt=vM;
        #ifdef USE_MAP
          gl=sampledDiffuseColor.a;mt=matter(sampledDiffuseColor.rgb,vO.y);bool glass=gl>.45;
        #else
          bool glass=gl>.8&&gl<1.5;
        #endif
        float dv=length(vViewPosition),hh=.5;` + (plain ? `diffuseColor.rgb*=.94+.12*vn(vP.xz*3.+vP.y*4.);` : `
        vec3 ao3=abs(vO);vec2 tv=ao3.y>max(ao3.x,ao3.z)?vP.xz:ao3.x>ao3.z?vP.zy:vP.xy;vec4 sf=texture2D(uS,tv*.25);hh=dot(sf,mt);
        float mean=dot(mt,vec4(.5,.46,.5,.45)),kd=smoothstep(420.,60.,dv);diffuseColor.rgb*=1.+(hh-mean)*(mt.x*1.15+mt.y*1.5+mt.z*.75+mt.w*1.05)*(.35+.65*kd);
        float dirt=vn(vP.xz*.35+vP.y*.2);diffuseColor.rgb*=mix(vec3(.9,.86,.8),vec3(1.05),dirt*.75+.25*clamp(vP.y*.4,0.,1.));`) + `
        vec3 own=diffuseColor.rgb;if(glass)diffuseColor.rgb=mix(vec3(.035,.05,.07)+diffuseColor.rgb*.06,diffuseColor.rgb,uNight);`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + (plain ? '' : 'if(!glass&&dv<260.&&aLow<.5)normal=bump(-vViewPosition,normal,hh*(mt.x*.085+mt.y*.05+mt.z*.03+mt.w*.07)*smoothstep(260.,120.,dv));'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=own*gl*(glass?uNight*1.9:.05+uNight*1.9);')
      .replace('#include <opaque_fragment>', `vec3 V=normalize(vViewPosition),Rf=inverseTransformDirection(reflect(-V,normal),viewMatrix);float nv=clamp(dot(normal,V),0.,1.);
        if(glass){float fr=.1+.75*pow(1.-nv,3.);outgoingLight=mix(outgoingLight,mix(aFog,aTop,clamp(Rf.y*1.6,0.,1.))*(1.-uNight*.8),fr*(1.-uNight*.6))+aSunC*pow(max(dot(Rf,aSun),0.),70.)*1.6*aDay;}
        else outgoingLight+=diffuseColor.rgb*aSunC*pow(max(dot(Rf,aSun),0.),9.)*.5*aDay*(.35+mt.w);
        #include <opaque_fragment>`);
  };
  return veil(m);
}

/* ---------- terrain ---------- */
export const TEX = { x0: -80, z0: -58, w: 160, d: 160 };
const PAL = Object.fromEntries(Object.entries({ a: '#7ea34a', b: '#9db257', c: '#648f3f', dry: '#c2b063', sand: '#dcc592', bed: '#8f8560', rock: '#a0968a', snow: '#f5f8fb', wood: '#557f3a', dirt: '#a88a5a' }).map(([k, v]) => [k, new T.Color(v)]));
export const soil = { at: () => 0 }; // terre battue des faubourgs, de 0 à 1
export function groundColor(c, x, y, z, ny, map) {
  const f = fbm(x * 0.035, z * 0.035), q = noise(x * 0.4, z * 0.4), far = smooth(95, 150, Math.hypot(x, z));
  c.copy(PAL.a).lerp(PAL.b, smooth(0.42, 0.72, f)).lerp(PAL.c, smooth(0.5, 0.2, f)).lerp(PAL.dry, smooth(0.56, 0.8, fbm(x * 0.004 + 40, z * 0.004)) * 0.6);
  if (far) c.lerp(PAL.wood, far * 0.8 * smooth(0.47, 0.6, forest(x, z)) * smooth(78, 60, y));
  c.multiplyScalar(0.93 + q * 0.14); if (map) c.lerp(PAL.rock, smooth(0.84, 0.64, ny) * smooth(10, 30, y)).lerp(PAL.rock, smooth(74, 104, y + q * 14)).lerp(PAL.snow, smooth(142, 168, y + q * 16));
  c.lerp(PAL.sand, smooth(1.85, 1.2, y + q * 0.3)).lerp(PAL.bed, smooth(0.1, -1.2, y));
  const L = padsAt(x, z); if (L) for (const p of L) { const d = pdist(p, x, z) + (q - 0.5) * 1.6; if (d < 3) c.lerp(PAL.dirt, 0.78 * smooth(2.8, 0.4, d)); }
  if (!map) { const u = soil.at(x, z); if (u) c.lerp(PAL.dirt, 0.6 * u * (0.7 + q * 0.4)); }
}
const MIST = `
if(uFowK>.5){vec2 fw=texture2D(uFow,vP.xz/uSpan+.5).rg;float n1=vn(vP.xz*.021+uT*.012),n2=vn(vP.xz*.07-uT*.02),ex=smoothstep(.35,.7,fw.r+(n1-.5)*.35+(n2-.5)*.15);gl_FragColor.rgb=mix(mix(vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11))),gl_FragColor.rgb,.65)*.6,gl_FragColor.rgb,fw.g);gl_FragColor.rgb=mix(uMist*(.72+.36*n1+.16*n2),gl_FragColor.rgb,ex);}
`;
function terrainMaterial() {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tA: uni.texA, tB: uni.texB, uWave: uni.wave, uDry: uni.dry, uCold: uni.cold, uS1: uni.s1, uS2: uni.s2, uFow: uni.fow, uFowK: uni.fowK, uSpan: uni.span, uMist: uni.mist, uT: uni.time, uG: tex.ground }); U(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float hum;varying vec3 vP;varying float vNy,vHum;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNy=normal.y;vHum=hum;');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(rk>.01){vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(fn,normal)>.55)normal=normalize(mix(normal,fn,rk*.6));}if(aLow>.5){}else if(dv<300.&&rk<.5){vec2 gs=vec2(hs(pz+vec2(.05,0.),gz)-hs(pz-vec2(.05,0.),gz),hs(pz+vec2(0.,.05),gz)-hs(pz-vec2(0.,.05),gz))*mix(.8,1.5,gz)*smoothstep(300.,60.,dv)*(1.-pv*.75);normal=normalize(normal-(viewMatrix*vec4(gs.x,0.,gs.y,0.)).xyz);}else if(rk>=.5&&dv<900.)normal=bump(-vViewPosition,normal,hg*smoothstep(900.,200.,dv));').replace('#include <common>', '#include <common>\nvarying vec3 vP;varying float vNy,vHum;uniform sampler2D tA,tB;uniform float uWave,uDry,uCold;uniform vec3 uS1,uS2,uMist;uniform sampler2D uFow;uniform float uFowK,uT,uSpan;uniform sampler2D uG;float hs(vec2 p,float g){vec4 t=texture2D(uG,p*.19);return mix(t.y,t.x,g);}' + NOISE + AIR + BUMP)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb*=1.-.36*cloud(vP.xz)*aDay;' + MIST + 'gl_FragColor.rgb=air(gl_FragColor.rgb,vP);').replace('#include <fog_fragment>', '')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dv=length(vViewPosition),k1=smoothstep(420.,60.,dv),k2=smoothstep(130.,30.,dv);float g1=mix(.5,vn(vP.xz*2.6),k1),g2=mix(.5,vn(vP.xz*9.),k2),rk=0.,hg=0.,pv=0.;
        vec2 pz=vP.xz;vec4 t1=texture2D(uG,pz*.19),t2=texture2D(uG,mat2(.83,.56,-.56,.83)*pz*.047);float mac=texture2D(uN,pz*.0031).z,mic=texture2D(uN,pz*.017).z;
        float gz=clamp((diffuseColor.g-diffuseColor.r*1.02)/max(diffuseColor.g,.01)*4.5,0.,1.);
        vec3 gc=diffuseColor.rgb*mix(vec3(1.28,1.1,.78),vec3(.72,.9,.86),smoothstep(.34,.66,mac*.6+mic*.4));
        float worn=smoothstep(.6,.7,mic*.62+t2.a*.38+(t1.a-.5)*.2)*gz;gc=mix(gc,vec3(.3,.235,.12)*(.7+.6*t1.g),worn*.62);
        float gv=mix(t1.x,t2.x,.42)-.47;gc*=1.+gv*(1.-worn)*1.75;
        diffuseColor.rgb=mix(diffuseColor.rgb*(.62+.8*mix(t1.y,t2.y,.35)),gc,gz);hg=mix(t1.y*.09,t1.x*.15,gz);
        if(uDry>.001&&vP.y>.4){float dn=vn(vP.xz*.013+vn(vP.xz*.004)*3.),rp=vn(vec2(vP.x*.09+vP.z*.05,vP.z*.5+vn(vP.xz*.06)*5.));float ar=uDry*(1.-smoothstep(.25,.8,vHum+(g1-.5)*.35));diffuseColor.rgb=mix(diffuseColor.rgb,mix(uS1,uS2,dn*.65+rp*.35),ar*.96);diffuseColor.rgb*=mix(vec3(1.),vec3(.86,1.,.7),uDry*vHum*(1.-ar));}
        if(vP.y>9.){float b1=vn(vP.xz*.045),b2=vn(vP.xz*.21),b=b1*.6+b2*.4;rk=clamp(smoothstep(.05,-.03,vNy-.8-(b-.5)*.22)*smoothstep(9.,20.,vP.y)+smoothstep(-5.,5.,vP.y-92.+(b-.5)*46.),0.,1.);
          float sr=vn(vec2(vP.y*.32+b1*5.,(vP.x+vP.z)*.02));vec3 rc=mix(vec3(.25,.225,.2),vec3(.46,.42,.36),sr*.5+b2*.5);vec2 ru=vNy<.72?vec2((vP.x+vP.z)*.7,vP.y):pz;float r1=texture2D(uG,ru*.07).z,r2=texture2D(uG,ru*.019).z;rc*=.42+1.15*mix(r1,r2,.45);hg=mix(hg,r1*.5+r2*1.4,rk);
          rc*=mix(vec3(1.),mix(vec3(1.5,1.12,.72),vec3(.98,1.02,1.06),uCold),uDry);float sn=(1.-uDry*(1.-uCold))*smoothstep(-4.,4.,vP.y-150.+uCold*95.+(b-.5)*60.-smoothstep(.75,.5,vNy)*34.);diffuseColor.rgb=mix(diffuseColor.rgb,rc,rk);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.97),sn);}
        diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.5,.47),smoothstep(${(WATER + 0.75).toFixed(2)},${(WATER + 0.1).toFixed(2)},vP.y+(t1.a-.5)*.5)*(1.-gz*.5));
        vec2 uv=vec2((vP.x-(${TEX.x0}.))/${TEX.w}.,(vP.z-(${TEX.z0}.))/${TEX.d}.);
        if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){
          float w=length(vP.xz-vec2(0.,2.))+vn(vP.xz*.5)*4.;
          vec4 a=texture2D(tA,uv),b=texture2D(tB,uv);
          vec4 t=mix(b,a,smoothstep(uWave-3.,uWave+1.,w));
          float al=pv=clamp(t.a*(1.15+.0)-(1.-t.a)*(g1-.4)*.9,0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb*(.5+.98*mix(t1.y,.5,.25))*(.9+.2*mic),al);hg=mix(hg,t1.y*.05+dot(t.rgb,vec3(.12)),al);
        }`);
  };
  return m;
}

/* ---------- eau : une nappe par morceau de terrain ---------- */
export const mirror = { tR: { value: null }, mR: { value: new T.Matrix4() }, kR: { value: 0 } }; // l'image précédente, pour les reflets
function waterMaterial(env) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ...airU, ...mirror, uT: uni.time, uNight: uni.night, sky: { value: env.sky }, top: { value: env.top }, lit: env.lit, uFow: uni.fow, uFowK: uni.fowK, uSpan: uni.span, uMist: uni.mist, uW: tex.water },
    vertexShader: 'attribute float dep;varying float vD;varying vec3 vP;void main(){vD=dep;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: NOISE + AIR + `
      uniform float uT,uNight,lit,uFowK,uSpan,kR;uniform sampler2D uFow,uW,tR;uniform mat4 mR;uniform vec3 uMist;uniform vec3 sky,top;varying float vD;varying vec3 vP;
      void main(){
        vec2 p=vP.xz;vec3 to=cameraPosition-vP;float dv=length(to);vec3 v=to/dv;
        vec4 a=texture2D(uW,p*.034+uT*vec2(.011,.006)),b=texture2D(uW,mat2(.8,.6,-.6,.8)*p*.09-uT*vec2(.017,-.011)),c0=texture2D(uW,p*.27+uT*vec2(-.03,.043));
        vec2 sl=(a.xy-.5)*.5+(b.xy-.5)*.42+(c0.xy-.5)*.26*smoothstep(220.,30.,dv);float calm=smoothstep(.0,1.1,vD);vec3 n=normalize(vec3(sl.x*.62*(.4+.6*calm),1.,sl.y*.62*(.4+.6*calm)));
        float d=clamp(vD/2.6,0.,1.),h=a.z*.5+b.z*.5;
        vec3 c=mix(vec3(.12,.3,.25),vec3(.022,.115,.135),smoothstep(.05,1.,d));c=mix(c,vec3(.008,.05,.095),smoothstep(3.,10.,vD)*.85);c*=.72+.56*h;c*=lit;
        c+=vec3(.12,.2,.14)*pow(max(0.,1.-abs(a.w-b.w)),6.)*smoothstep(.9,.1,vD)*lit*.6*aDay;
        float nv=max(dot(n,v),0.),f=.045+.9*pow(1.-nv,3.6);vec3 r=reflect(-v,n);r.y=abs(r.y)+.02;vec3 r2=reflect(-v,normalize(vec3(n.x*.3,1.,n.z*.3)));
        vec2 cq=r.xz/(r.y+.2)*.05+uT*.0002;float cl=smoothstep(.5,.72,texture2D(uN,cq).z);vec3 rf=mix(aFog,top,pow(clamp(r.y,0.,1.),.6));rf=mix(rf,mix(aFog,vec3(1.),.5)*(1.-uNight*.85),cl*.6);
        if(kR>.5){vec3 q=vP+vec3(0.,.05,0.),rs=normalize(vec3(r2.x,max(r2.y,.03),r2.z)),s=rs*(.5+dv*.008);float hit=0.;vec2 hu=vec2(0.);
          for(int i=0;i<20;i++){q+=s;s*=1.2;vec4 e=mR*vec4(q,1.);if(e.w<.5)break;vec2 w=e.xy/e.w*.5+.5;if(w.x<0.||w.x>1.||w.y>1.||w.y<0.)break;if(e.w>textureLod(tR,w,0.).a){vec3 a=q-s/1.2,b=q;for(int j=0;j<5;j++){vec3 m=(a+b)*.5;vec4 g=mR*vec4(m,1.);if(g.w>textureLod(tR,g.xy/g.w*.5+.5,0.).a)b=m;else a=m;}e=mR*vec4(b,1.);w=e.xy/e.w*.5+.5;if(e.w-textureLod(tR,w,0.).a<.35+dv*.006){hit=1.;hu=w;break;}}}
          if(hit>.5){vec2 ed=smoothstep(vec2(0.),vec2(.08),hu)*smoothstep(vec2(1.),vec2(.92),hu);vec3 rc=min(textureLod(tR,hu,0.).rgb,vec3(3.));float k=ed.x*ed.y;rf=mix(rf,rc,k);f=mix(f,max(f,.42),k);}}
        c=mix(c,rf,clamp(f,0.,1.));
        vec3 hf=normalize(aSun+v);float sp=pow(max(dot(n,hf),0.),260.)*1.8+pow(max(dot(normalize(n+vec3((c0.x-.5)*.35,0.,(c0.y-.5)*.35)),hf),0.),900.)*9.*smoothstep(500.,60.,dv);c+=aSunC*sp*(.25+aDay*.75);
        float edge=vD+(texture2D(uW,p*.05+uT*.01).z-.5)*.35,wave=sin(edge*7.5+uT*1.1+a.z*5.)*.5+.5;
        float foam=smoothstep(.42,.08,edge)*smoothstep(-.12,.05,edge)*(.35+.65*b.w)+smoothstep(.95,.3,edge)*smoothstep(.2,.42,edge)*wave*b.w*.5;foam=clamp(foam,0.,1.)*smoothstep(700.,150.,dv);
        c=mix(c,vec3(.93,.97,1.)*(lit*.85+.05),foam*.85);
        float al=smoothstep(-.05,.22,vD)*mix(.5,.97,smoothstep(0.,.75,d));al=max(al,max(foam*.8,f*smoothstep(0.,.2,vD)));
        c*=1.-.25*cloud(p)*aDay;
        if(uFowK>.5){vec2 fw=texture2D(uFow,vP.xz/uSpan+.5).rg;float n1=vn(vP.xz*.021+uT*.012),n2=vn(vP.xz*.07-uT*.02),ex=smoothstep(.35,.7,fw.r+(n1-.5)*.35+(n2-.5)*.15);c=mix(c*.6,c,fw.g);c=mix(uMist*(.72+.36*n1+.16*n2),c,ex);al=mix(1.,al,ex);}
        gl_FragColor=vec4(air(c,vP),al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

const G = 32; let ROOT = 8192, MAXL = 8;
export class World {
  constructor(scene, env, light) { this.scene = scene; ROOT = geo.size > 1 ? 16384 : 8192; MAXL = geo.size > 1 ? 9 : 8; this.map = new Map(); this.mt = terrainMaterial(); this.mw = waterMaterial(env); this.f = light ? 2 : 2.7; this.t = 0; this.H = new Float32Array((G + 3) ** 2);
    const I = [], S = G + 1; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const a = j * S + i; I.push(a, a + S, a + 1, a + 1, a + S, a + S + 1); } this.iw = new T.BufferAttribute(new Uint16Array(I), 1);
    const B = S * S; for (let e = 0; e < 4; e++) for (let i = 0; i < G; i++) { const v = i => e === 0 ? i : e === 1 ? G * S + i : e === 2 ? i * S : i * S + G, a = v(i), b = v(i + 1), p = B + e * S + i, q = p + 1; I.push(a, b, p, b, q, p, a, p, b, b, p, q); } this.it = new T.BufferAttribute(new Uint16Array(I), 1); }
  fill(n) {
    const { x0, z0, s } = n, d = s / G, H = this.H, W = G + 3, S = G + 1, V = S * S + 4 * S, P = new Float32Array(V * 3), N = new Float32Array(V * 3), C = new Float32Array(V * 3), U = new Float32Array(V), c = new T.Color(); let lo = 1e9, hi = -1e9; wide = Math.max(0, d * 0.62 - 1.6);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) H[j * W + i] = height(x0 + (i - 1) * d, z0 + (j - 1) * d); wide = 0;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = (j + 1) * W + i + 1, o = (j * S + i) * 3, x = x0 + i * d, z = z0 + j * d, y = H[k]; let nx = (H[k - 1] - H[k + 1]) / (2 * d), nz = (H[k - W] - H[k + W]) / (2 * d); const l = 1 / Math.hypot(nx, 1, nz); P[o] = x; P[o + 1] = y; P[o + 2] = z; N[o] = nx * l; N[o + 1] = l; N[o + 2] = nz * l; groundColor(c, x, y, z, l); C[o] = c.r; C[o + 1] = c.g; C[o + 2] = c.b; U[j * S + i] = humid(x, z); if (y < lo) lo = y; if (y > hi) hi = y; }
    for (let e = 0; e < 4; e++) for (let i = 0; i < S; i++) { const a = (e === 0 ? i : e === 1 ? G * S + i : e === 2 ? i * S : i * S + G) * 3, o = (S * S + e * S + i) * 3; for (let k = 0; k < 3; k++) { P[o + k] = P[a + k]; N[o + k] = N[a + k]; C[o + k] = C[a + k]; } P[o + 1] -= d * 1.6 + 0.3; U[o / 3] = U[a / 3]; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('hum', new T.BufferAttribute(U, 1)); g.setIndex(this.it); g.boundingSphere = new T.Sphere(new T.Vector3(x0 + s / 2, (lo + hi) / 2, z0 + s / 2), Math.hypot(s * 0.708, (hi - lo) / 2 + 2));
    if (n.mesh) { n.mesh.geometry.dispose(); n.mesh.geometry = g; } else { n.mesh = new T.Mesh(g, this.mt); n.mesh.receiveShadow = true; n.mesh.visible = false; n.mesh.matrixAutoUpdate = false; this.scene.add(n.mesh); }
    n.lo = lo; n.hi = hi; if (n.water) { this.scene.remove(n.water); n.water.geometry.dispose(); n.water = null; }
    if (lo < WATER + 0.05) { const Q = new Float32Array(S * S * 3), D = new Float32Array(S * S); for (let i = 0; i < S * S; i++) { Q[i * 3] = P[i * 3]; Q[i * 3 + 1] = WATER; Q[i * 3 + 2] = P[i * 3 + 2]; D[i] = WATER - P[i * 3 + 1]; } const w = new T.BufferGeometry(); w.setAttribute('position', new T.BufferAttribute(Q, 3)); w.setAttribute('dep', new T.BufferAttribute(D, 1)); w.setIndex(this.iw); w.boundingSphere = g.boundingSphere; n.water = new T.Mesh(w, this.mw); n.water.renderOrder = 1; n.water.visible = false; n.water.matrixAutoUpdate = false; this.scene.add(n.water); }
    n.dirty = false; return n;
  }
  node(l, i, j) { const k = l * 1e6 + i * 1000 + j; let n = this.map.get(k); if (!n) { const s = ROOT / 2 ** l; n = { l, i, j, s, x0: -ROOT / 2 + i * s, z0: -ROOT / 2 + j * s, mesh: null }; this.map.set(k, n); } n.t = this.t; return n; }
  update(cam, far, budget) {
    this.t++; const t0 = performance.now(), c = cam.position, show = new Set(); let built = 0; const can = () => performance.now() - t0 < budget;
    const ok = n => { if (n.mesh && !n.dirty) return true; if (can()) { this.fill(n); built++; return true; } this.late = true; return !!n.mesh; }; this.late = false;
    const go = n => {
      const dx = Math.max(0, n.x0 - c.x, c.x - n.x0 - n.s), dz = Math.max(0, n.z0 - c.z, c.z - n.z0 - n.s), d = Math.hypot(dx, dz, Math.max(0, c.y - (n.hi ?? 200))); if (d > far) return;
      if (n.l < MAXL && d < n.s * this.f) { const k = [0, 1, 2, 3].map(q => this.node(n.l + 1, n.i * 2 + (q & 1), n.j * 2 + (q >> 1))); let all = true; for (const q of k) if (!ok(q)) all = false; if (all) return k.forEach(go); }
      show.add(n);
    };
    const r = this.node(0, 0, 0); if (!r.mesh) this.fill(r); go(r);
    for (const n of this.map.values()) if (n.mesh) { const v = show.has(n); n.mesh.visible = v; if (n.water) n.water.visible = v; }
    if (this.map.size > 1100) for (const [k, n] of [...this.map].sort((a, b) => a[1].t - b[1].t).slice(0, 260)) if (this.t - n.t > 60 && n.l > 1) { if (n.mesh) { this.scene.remove(n.mesh); n.mesh.geometry.dispose(); } if (n.water) { this.scene.remove(n.water); n.water.geometry.dispose(); } this.map.delete(k); }
    return built;
  }
  reset() { ROOT = geo.size > 1 ? 16384 : 8192; MAXL = geo.size > 1 ? 9 : 8; for (const n of this.map.values()) for (const m of [n.mesh, n.water]) if (m) { this.scene.remove(m); m.geometry.dispose(); } this.map.clear(); }
  dirty(x, z, r) { for (const n of this.map.values()) if (n.mesh && n.l > 2 && x + r > n.x0 && x - r < n.x0 + n.s && z + r > n.z0 && z - r < n.z0 + n.s) n.dirty = true; }
}

/* ---------- carte dessinée ---------- */
const SAND = new T.Color('#e8c98d');
const CREST = new T.Color('#a3957c'); // sur la carte, les montagnes en ocre plutôt qu'en neige
export function* drawMap(ctx, n, dry) {
  const im = ctx.createImageData(n, n), c = new T.Color(), s = HALF * 2 / n; let prev = new Float32Array(n);
  const w0 = wide || (geo.size > 1 ? Math.max(0, s * 0.42 - 2) : 0); for (let j = 0; j < n; j++) { const w1 = wide; wide = w0; let left = 0; for (let i = 0; i < n; i++) { const x = -HALF + (i + 0.5) * s, z = -HALF + (j + 0.5) * s, y = raw(x, z), o = (j * n + i) * 4; if (y < WATER) { const k = smooth(0, 9, WATER - y); c.setRGB(0.2 - 0.12 * k, 0.52 - 0.22 * k, 0.74 - 0.2 * k, T.SRGBColorSpace); } else { groundColor(c, x, y, z, 1, 1); if (y > 45) c.lerp(CREST, 0.62 * smooth(45, 80, y)); if (dry) c.lerp(SAND, 0.95 * smooth(0.75, 0.3, humid(x, z))); const sh = 1 + Math.max(-0.42, Math.min(0.3, ((y - left) + (y - prev[i])) / s * 0.6)); c.multiplyScalar(sh); } left = y; prev[i] = y; c.convertLinearToSRGB(); im.data[o] = c.r * 255; im.data[o + 1] = c.g * 255; im.data[o + 2] = c.b * 255; im.data[o + 3] = 255; } wide = w1; if (j % 24 === 23) yield j / n; }
  ctx.putImageData(im, 0, 0);
}
// la carte d'un autre territoire, en petit, sans toucher à la partie en cours
export function preview(cv, id, seed, size) {
  const n = cv.width = cv.height = cv.width, old = { ...geo }, pc = padCount; setLand(id, seed, size); padCount = 0; wide = Math.max(0, HALF * 2 / n * 0.42 - 4); try { for (const _ of drawMap(cv.getContext('2d'), n)); } finally { wide = 0; padCount = pc; setLand(old.id, old.seed, old.size); }
}

/* ---------- ciel ---------- */
export function makeSky(env) {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: env.top }, hor: { value: env.fog }, sun: { value: env.sunDir }, sunC: { value: env.sunCol }, uT: uni.time, uNight: uni.night, uN: tex.noise },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.9999;}',
    fragmentShader: NOISE + `varying vec3 d;uniform vec3 top,hor,sun,sunC;uniform float uT,uNight;
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,top,pow(y,.55));
        float s=max(dot(n,sun),0.);c+=sunC*(pow(s,900.)*9.+pow(s,60.)*.25+pow(s,7.)*.2);
        vec2 q=n.xz/(n.y+.16);float k=texture2D(uN,q*.055+uT*.0005).z*.62+texture2D(uN,q*.19+uT*.0009).z*.28+texture2D(uN,q*.6).z*.1,k2=texture2D(uN,(q+sun.xz*.35)*.055+uT*.0005).z,cv=smoothstep(.5,.68,k)*smoothstep(.03,.24,n.y);
        vec3 cc=mix(mix(hor,top,.35)*.8,vec3(1.02,1.,.97)*(.55+.45*length(sunC)),smoothstep(-.1,.14,k-k2+.05));cc=mix(cc,hor,.25)*(1.-uNight*.86);c=mix(c,cc,cv*.86);
        vec2 g=floor(n.xz/(n.y+.3)*90.);c+=step(.992,h21(g))*uNight*smoothstep(.05,.3,n.y)*.8;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const s = new T.Mesh(new T.SphereGeometry(50, 24, 16), m); s.frustumCulled = false; s.renderOrder = -1; return s;
}

/* ---------- sols peints ---------- */
export const EDGES = { // rues : utilisées par la peinture et par les habitants
  N: { W0: [-39, 2], W: [-26, 2], A: [-13, 2], CW: [-7, 2], CE: [7, 2], CN: [0, -5.7], CS: [0, 9.4], B: [13, 2], E: [26, 2], E0: [39, 2], S: [0, 19], A3: [-13, 19], B3: [13, 19], A2: [-13, -29], N0: [0, -31], B2: [13, -29], A1: [-13, -10], B1: [13, -10], K: [0, 28], Q: [0, 53], Q1: [0, 55.5], F1: [-34, 55], F2: [34, 55], X1: [52, -6], W1: [-54, 4], D: [22, 32] },
  L: [['W1', 'W0'], ['W0', 'W'], ['W', 'A'], ['A', 'CW'], ['CW', 'CN'], ['CW', 'CS'], ['CN', 'CE'], ['CS', 'CE'], ['CE', 'B'], ['B', 'E'], ['E', 'E0'], ['CS', 'S'], ['S', 'A3'], ['S', 'B3'], ['A3', 'A'], ['B3', 'B'], ['A', 'A1'], ['A1', 'A2'], ['B', 'B1'], ['B1', 'B2'], ['A2', 'N0'], ['N0', 'B2'], ['S', 'K'], ['K', 'Q'], ['Q', 'Q1'], ['Q1', 'F1'], ['Q1', 'F2'], ['E0', 'X1'], ['B3', 'D']],
};
const RES = 2048;
export function paintGround(full) {
  const age = ageOf(full), own = civOf(full), folk = own && kin(own), state = age > 1 ? 'later' : full === 'pre' ? full : folk;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = RES; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(RES / TEX.w, RES / TEX.d); x.translate(-TEX.x0, -TEX.z0); x.lineCap = x.lineJoin = 'round'; return x; };
  const c = mk(), m = mk(), r = rng(full.length * 77 + full.charCodeAt(0));
  const under = { pre: '#a98d58', gaul: '#b3935d', rome: '#b9a47c', egypt: '#d3ab68', later: { gaul: '#b3a689', rome: '#c8ad7e', egypt: '#d6b177' }[folk] }[state];
  c.fillStyle = { greek: '#cdbb93', persia: '#d8b57c' }[own] || LAND[own]?.ground[0] || under; c.fillRect(TEX.x0, TEX.z0, TEX.w, TEX.d);
  const { N, L } = EDGES, wob = (a, b) => [(a[0] + b[0]) / 2 + (r() - 0.5) * 2.4, (a[1] + b[1]) / 2 + (r() - 0.5) * 2.4];
  const road = (a, b, w, col, al = 1, straight = false) => { const q = straight ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : wob(a, b); for (const [x, s, ww] of [[m, `rgba(255,255,255,${al * 0.45})`, w * 1.35], [m, `rgba(255,255,255,${al})`, w], [c, col, w]]) { x.strokeStyle = s; x.lineWidth = ww; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...q, ...b); x.stroke(); } return q; };
  const blob = (x, z, rr, col, al = 1) => { for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rr * 0.6, s = rr * (0.35 + r() * 0.3); m.fillStyle = `rgba(255,255,255,${al * 0.5})`; m.beginPath(); m.arc(x + Math.cos(a) * d, z + Math.sin(a) * d, s, 0, 7); m.fill(); if (col) { c.fillStyle = col; c.globalAlpha = 0.4; c.beginPath(); c.arc(x + Math.cos(a) * d, z + Math.sin(a) * d, s, 0, 7); c.fill(); c.globalAlpha = 1; } } };
  const rect = (x, z, w, d, col, al = 1, ry = 0) => { for (const [g, f] of [[c, col], [m, `rgba(255,255,255,${al})`]]) { g.save(); g.translate(x, z); g.rotate(-ry); g.fillStyle = f; g.fillRect(-w / 2, -d / 2, w, d); g.restore(); } };
  const specks = (n, cols, s) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[Math.floor(r() * cols.length)]; c.globalAlpha = 0.5; const x = TEX.x0 + r() * TEX.w, z = TEX.z0 + r() * TEX.d; c.beginPath(); c.ellipse(x, z, s * (0.5 + r()), s * (0.3 + r() * 0.5), r() * 3, 0, 7); c.fill(); } c.globalAlpha = 1; };
  if (state === 'pre') {
    specks(9000, ['#8f7443', '#c0a46c', '#9b8a55'], 0.3);
    blob(0, 2, 13, '#b09257', 0.85); for (const [x, z] of [[-14, -6], [14, -5], [-13, 13], [13, 13], [0, -15], [-23, 2], [24, 4]]) { blob(x, z, 5.5, null, 0.55); road([0, 2], [x, z], 1.7, '#ab8d55', 0.6); }
    road([0, 8], [0, 30], 2, '#ab8d55', 0.75); road([0, 52], [6, 72], 1.6, '#ab8d55', 0.5); road([-23, 2], [-60, 6], 1.5, '#ab8d55', 0.45);
  } else if (state === 'gaul') {
    specks(14000, ['#94774a', '#c7a873', '#a3895a', '#d2b886'], 0.28);
    blob(0, 2, 14, '#bd9c66', 1); for (const [a, b] of L) { const A = N[a], B = N[b], q = road(A, B, 3.7, '#b8965f', 1); c.strokeStyle = '#96774a'; c.globalAlpha = 0.45; c.lineWidth = 0.3; for (const s of [-0.75, 0.75]) { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / l * s, nz = (B[0] - A[0]) / l * s; c.beginPath(); c.moveTo(A[0] + nx, A[1] + nz); c.quadraticCurveTo(q[0] + nx, q[1] + nz, B[0] + nx, B[1] + nz); c.stroke(); } c.globalAlpha = 1; }
    for (const [x, z] of [[-24, -14], [24, -6], [-21, 10], [23, 10], [58, -20], [-24, -4], [22, 26], [22, -18], [0, 68]]) blob(x, z, 7.5, null, 0.5);
  } else if (state === 'egypt') {
    specks(15000, ['#c09a5c', '#e6c98d', '#b88f52', '#eed6a0'], 0.28); blob(0, 2, 24, '#dcb673', 1); for (const [x, z] of [[-24, -14], [24, -12], [-23, 10], [23, 12], [0, -18], [0, 20]]) blob(x, z, 15, null, 0.9);
    for (const [a, b] of L) road(N[a], N[b], 4.2, '#e3c286', 1);
    const slabs = (x, z, w, d, s) => { rect(x, z, w + 0.8, d + 0.8, '#b98f55', 1); for (let i = 0; i < Math.round(w / s); i++) for (let j = 0; j < Math.round(d / s); j++) { c.fillStyle = ['#f3e2ba', '#ead4a2', '#f7ebcd', '#e2c78f'][Math.floor(r() * 4)]; c.fillRect(x - w / 2 + i * s + 0.05, z - d / 2 + j * s + 0.05, s - 0.1, s - 0.1); } };
    slabs(0, 1, 19, 15, 1.5); slabs(0, -9.5, 6, 7, 1.5); slabs(0, 23, 4.5, 11, 1.5); slabs(58, -20, 27, 27, 1.8); for (const [x, z] of [[-24, -17], [22, 11]]) slabs(x, z, 15, 14, 1.4); blob(58, -20, 21, null, 0.7); blob(0, 68, 10, null, 0.8);
  } else if (state === 'later') {
    const K = { gaul: ['#cbc3b2', '#bcb3a0', '#d8d0c0', '#aea593'], rome: ['#dcc49a', '#cfae7f', '#e6d3ae', '#c69c70'], egypt: ['#ecd6a4', '#dfc286', '#f3e2ba', '#d2b173'], greek: ['#ece4d2', '#ddd2ba', '#f6f0e2', '#cbbfa4'], persia: ['#ecd2a0', '#d9b47c', '#f3e4c2', '#c99f68'] }[own] || LAND[own].ground[1], big = (a, b) => ['W1', 'X1', 'F1', 'F2', 'D'].includes(b) || a === 'W1'; specks(9000, K, 0.26);
    blob(0, 2, 20, K[1], 0.9); for (const [x, z] of [[-24, -14], [24, -12], [-23, 10], [23, 12], [0, 20]]) blob(x, z, 13, null, 0.75); blob(0, 68, 11, null, 0.8); blob(58, -20, 17, null, 0.7); if (age > 3) for (let q = 0; q < 34; q++) { const t = -0.6 + q / 33 * (Math.PI + 1.2); blob(Math.cos(t) * 40, -4 - Math.sin(t) * 33, 6, null, 0.5); }
    const lane = (A, B, w) => { road(A, B, w, age === 5 ? '#d8d3c8' : K[3], 1, true); if (age === 5) { c.lineCap = 'butt'; c.strokeStyle = '#5a5e65'; c.lineWidth = w * 0.66; c.lineCap = 'round'; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke(); return; } const l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l, g = age === 2 ? 0.82 : 0.6; for (let s = 0; s < l; s += g) for (let t = -w / 2 + g / 2; t < w / 2; t += g) { const o = age > 2 && Math.round(s / g) % 2 ? g / 2 : 0, j = age === 2 ? 0.25 : 0.06, x = A[0] + ux * s - uz * (t + o) + (r() - 0.5) * j, z = A[1] + uz * s + ux * (t + o) + (r() - 0.5) * j; c.fillStyle = K[Math.floor(r() * 4)]; c.beginPath(); c.arc(x, z, g * 0.46, 0, 7); c.fill(); } };
    for (const [a, b] of L) lane(N[a], N[b], big(a, b) ? 4.4 : 5.4); lane(N.W1, [-57, -11], 4.4);
    if (age === 5) { c.strokeStyle = '#f4f2ea'; c.lineWidth = 0.2; c.setLineDash([1.3, 1.5]); for (const [a, b] of L) { c.beginPath(); c.moveTo(...N[a]); c.lineTo(...N[b]); c.stroke(); } c.setLineDash([]); for (const [x, z, h] of [[-10, 2, 0], [10, 2, 0], [0, 15, 1], [0, 24.5, 1]]) for (let q = -3; q <= 3; q++) { c.fillStyle = '#f4f2ea'; h ? c.fillRect(x + q * 0.52 - 0.16, z - 0.9, 0.32, 1.8) : c.fillRect(x - 0.9, z + q * 0.52 - 0.16, 1.8, 0.32); } }
    const slab = (x, z, w, d, s, ry = 0) => { rect(x, z, w + 0.5, d + 0.5, K[3], 1, ry); c.save(); c.translate(x, z); c.rotate(-ry); for (let i = 0; i < Math.round(w / s); i++) for (let j = 0; j < Math.round(d / s); j++) { c.fillStyle = (i + j) % 2 ? K[0] : K[2]; c.fillRect(-w / 2 + i * s + 0.05, -d / 2 + j * s + 0.05, s - 0.1, s - 0.1); } c.restore(); };
    slab(0, 1.4, 18, 14, age === 2 ? 1.2 : 2); slab(0, -7.4, 13, 6, 1.6); slab(-64, -24, 27, 27, 1.8, 0.5); if (own === 'rome') blob(58, -20, 19, '#d6c08e', 0.95); if (own !== 'rome' && own !== 'gaul') slab(58, -20, 26, 26, 1.8);
  } else {
    // dalles irrégulières des voies romaines, grandes dalles du forum
    for (const [a, b] of L) { const out = ['W1', 'X1', 'F1', 'F2'].includes(b) || a === 'W1'; road(N[a], N[b], out ? 3.8 : 5, '#8f8878', 1, true); }
    const pave = (A, B, w) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l; for (let s = 0; s < l; s += 0.78) for (let t = -w / 2 + 0.4; t < w / 2; t += 0.8) { const x = A[0] + ux * s - uz * t + (r() - 0.5) * 0.2, z = A[1] + uz * s + ux * t + (r() - 0.5) * 0.2, edge = Math.abs(t) > w / 2 - 0.65; c.fillStyle = edge ? '#e6dcc6' : ['#cfc6b4', '#c2b8a4', '#d9d0bd', '#b9ae9a'][Math.floor(r() * 4)]; c.beginPath(); const R = 0.41, k = 6; for (let i = 0; i < k; i++) { const an = i / k * 6.283 + r() * 0.35; c.lineTo(x + Math.cos(an) * R * (0.88 + r() * 0.2), z + Math.sin(an) * R * (0.88 + r() * 0.2)); } c.fill(); } };
    for (const [a, b] of L) { const out = ['W1', 'X1', 'F1', 'F2'].includes(b) || a === 'W1'; pave(N[a], N[b], out ? 3.6 : 4.8); }
    const slab = (x, z, w, d, s, cols) => { rect(x, z, w + 0.5, d + 0.5, '#a89f8c', 1); for (let i = 0; i < Math.round(w / s); i++) for (let j = 0; j < Math.round(d / s); j++) { c.fillStyle = cols[(i + j) % 2 ? 0 : 1 + Math.floor(r() * 2)]; c.fillRect(x - w / 2 + i * s + 0.06, z - d / 2 + j * s + 0.06, s - 0.12, s - 0.12); } };
    slab(0, 0.6, 22, 15.2, 1.52, ['#f1e6cf', '#dccfb4', '#d3a184']); slab(0, -17, 15, 20, 1.6, ['#e8dcc2', '#ddd0b4', '#e2d5ba']); slab(23, -5.6, 17, 13, 1.4, ['#e8dcc2', '#ddd0b4', '#d8c7a6']); slab(22.5, 11.4, 15, 14, 1.4, ['#e8dcc2', '#cfe0dc', '#ddd0b4']);
    for (const [x, z, w, d] of [[-24, -17, 18, 17], [-22, 11, 16, 9]]) rect(x, z, w, d, '#cdb98c', 0.7); blob(58, -20, 19, '#d6c08e', 0.95); blob(0, 68, 9, null, 0.5);
  }
  if (state !== 'pre') for (const s of [-1, 1]) for (const z of [64, 79]) if (z < 101) { rect(s * 25, z, 23, 13.6, folk === 'gaul' ? '#a8864f' : folk === 'egypt' ? '#7d5a33' : '#a77a4c', 0.95); c.strokeStyle = '#8a6a3c'; c.lineWidth = 0.35; c.globalAlpha = 0.6; for (let q = -6.4; q < 6.6; q += 0.85) { c.beginPath(); c.moveTo(s * 25 - 11.3, z + q); c.lineTo(s * 25 + 11.3, z + q); c.stroke(); } c.globalAlpha = 1; }
  const a = c.getImageData(0, 0, RES, RES), b = m.getImageData(0, 0, RES, RES).data, d = a.data; for (let i = 3; i < d.length; i += 4) d[i] = b[i];
  const t = new T.DataTexture(new Uint8Array(d.buffer), RES, RES, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export function blankTexture() { const t = new T.DataTexture(new Uint8Array([160, 140, 90, 0]), 1, 1); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; }
