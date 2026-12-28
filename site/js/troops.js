// Les troupes : noms, tenues et silhouettes, plus les casernes et les camps des peuples rivaux.
import * as T from 'three';
import { Kit } from './kit.js';
import * as B from './buildings.js';
import * as E from './egypt.js';
import * as M from './later.js';
import * as G from './greek.js';
import * as P from './persia.js';
import { REALM } from './realms.js';
import { LAND, NEW } from './lands.js';
import { parts, LOOK, horse, elephant } from './people.js';
import { ageOf, civOf, kin, stateOf } from './ages.js';
import { GIFT } from './gifts.js';
import { Mass } from './mass.js';

export const KINDS = ['pied', 'tir', 'monte'], BEATS = { pied: 'monte', tir: 'pied', monte: 'tir' };
const NAMES = {
  pre: [['Chasseurs', 'Lanceurs de sagaies']],
  gaul: [, ['Guerriers', 'Archers', 'Cavaliers'], ['Hommes d’armes', 'Archers', 'Chevaliers'], ['Piquiers', 'Arquebusiers', 'Cavaliers'], ['Fantassins', 'Artilleurs', 'Cuirassiers'], ['Fantassins', 'Artilleurs', 'Blindés']],
  rome: [, ['Légionnaires', 'Archers', 'Cavaliers'], ['Hommes d’armes', 'Arbalétriers', 'Chevaliers'], ['Piquiers', 'Arquebusiers', 'Cavaliers'], ['Fantassins', 'Artilleurs', 'Lanciers'], ['Fantassins', 'Artilleurs', 'Blindés']],
  egypt: [, ['Lanciers', 'Archers', 'Chars'], ['Lanciers', 'Archers', 'Mamelouks'], ['Piquiers', 'Janissaires', 'Cavaliers'], ['Fantassins', 'Artilleurs', 'Lanciers'], ['Fantassins', 'Artilleurs', 'Blindés']],
  greek: [, ['Hoplites', 'Archers', 'Cavaliers'], ['Hommes d’armes', 'Archers', 'Cataphractaires'], ['Piquiers', 'Arquebusiers', 'Cavaliers'], ['Fantassins', 'Artilleurs', 'Lanciers'], ['Fantassins', 'Artilleurs', 'Blindés']],
  persia: [, ['Immortels', 'Archers', 'Cavaliers'], ['Lanciers', 'Archers', 'Cavaliers'], ['Piquiers', 'Mousquetaires', 'Cavaliers'], ['Fantassins', 'Artilleurs', 'Lanciers'], ['Fantassins', 'Artilleurs', 'Blindés']],
};
// engins de siège : béliers, catapultes, trébuchets, puis la grosse artillerie
const RAMS = new Set(['gaul', 'viking', 'native']); export const ramOf = (civ, a) => a > 0 && (a === 1 || (a === 2 && civ === 'native')) && RAMS.has(civ);
const SIEGE = [, 'Catapultes', 'Trébuchets', 'Bombardes', 'Mortiers', 'Obusiers lourds'];
export const kindsOf = s => (s === 'pre' ? KINDS.slice(0, 2) : KINDS), armsOf = s => (s === 'pre' ? KINDS.slice(0, 2) : [...KINDS, 'siege']);
export const troopName = (s, kind) => kind === 'siege' ? (ramOf(civOf(s), ageOf(s)) ? 'Béliers' : SIEGE[ageOf(s) || 1]) : (s === 'pre' ? NAMES.pre[0] : NAMES[civOf(s)][ageOf(s)])[KINDS.indexOf(kind)];
// effectif, points de vie, dégâts par seconde, portée, vitesse
export function stat(kind, a, civ, G = GIFT[civ]) { const s = base(kind, a, civ), g = a && G?.[kind]; if (g) for (const k in g) s[k] *= g[k]; return s; }
// n hommes, cols de front, gap entre voisins, deep entre rangs ; vol : tir en salves
function base(kind, a, civ) {
  if (kind === 'siege') return ramOf(civ, a) ? { n: 2, hp: 190, d: 7, r: 4.6, v: 6.5, gap: 6, deep: 7, cols: 2, siege: 1, ram: 1 } : { n: 3, hp: 90, d: 5.4, r: [0, 46, 50, 54, 60, 66][a], v: 6.2, gap: 6, deep: 6, cols: 3, siege: 1, gun: 1 };
  if (kind === 'pied') return a ? { n: 36, hp: 120, d: 5, r: a > 3 ? 17 : 3.4, v: 9, gap: 1.3, deep: 1.45, cols: 9, vol: a > 3 ? 1 : 0 } : { n: 12, hp: 120, d: 5, r: 3.4, v: 9, gap: 1.7, deep: 1.8, cols: 4 };
  if (kind === 'tir') return a > 3 ? { n: 4, hp: 85, d: 4.6, r: 46, v: 8.5, gap: 4.6, deep: 5, cols: 4, gun: 1 } : a ? { n: 30, hp: 85, d: 4.4, r: 31, v: 9, gap: 1.4, deep: 1.6, cols: 10, vol: a > 2 ? 1 : 0 } : { n: 10, hp: 85, d: 4.4, r: 31, v: 9, gap: 1.9, deep: 2, cols: 5 };
  return a > 4 ? { n: 4, hp: 115, d: 6, r: 27, v: 14, gap: 5, deep: 7, cols: 4, tank: 1 } : { n: MOUNT(civ) ? 6 : 15, hp: 105, d: 6, r: 4.6, v: 15, gap: MOUNT(civ) ? 4 : 2.1, deep: MOUNT(civ) ? 5.6 : 3.7, cols: MOUNT(civ) ? 3 : 5, horse: 1 };
}
for (const c of NEW) NAMES[c] = [, ...LAND[c].troops];
const MOUNT = civ => civ === 'india' || civ === 'egypt'; // éléphants et chars : moins nombreux, plus gros
export const TEAM = { gaul: '#2b4f9e', rome: '#a8262a', egypt: '#1f7d74', greek: '#3f9ad8', persia: '#7a2f7a' };
const FELT = { gaul: '#5f7048', rome: '#5a664f', egypt: '#b8a070', greek: '#76805a', persia: '#a8895a' };
for (const c of NEW) { TEAM[c] = LAND[c].team; FELT[c] = LAND[c].felt; }

/* ---------- tenues ---------- */
const kits = {};
export function outfit(civ, a, kind, foe) {
  const key = [civ, a, kind, foe ? 1 : 0].join(); if (kits[key]) return kits[key]; const L = LOOK[a ? stateOf(civ, a) : 'pre'], e = kin(civ) === 'egypt', o = { skin: L.skin, hair: L.hair, tunic: a ? TEAM[civ] : foe ? '#5b5f66' : '#9c6b41', leg: L.leg[0], sleeve: a !== 1 || civ === 'gaul' || civ === 'persia' || !!LAND[civ]?.look.sleeve, cape: '#8a5a38', items: [], a, kind, civ }, I = o.items, F = LAND[civ], own = F && a && (a === 1 || (a < 4 && (F.later23 || F.soft23)));
  if (!a) { o.cape = foe ? '#3c4550' : '#8a5a38'; I.push('cape', 'beard', kind === 'tir' ? 'spear' : 'club'); }
  else if (own) { o.cape = TEAM[civ]; o.mount = a === 3 && civ === 'native' ? '' : F.mount; I.push(...F.guard.all, ...(a === 3 && kind === 'pied' ? ['pike'] : F.guard[kind] || [])); if (kind === 'tir') I.push(a === 3 ? 'gun' : I.includes('xbow') ? '' : 'bow'); if (kind === 'monte' && o.mount === 'foot') { I.splice(I.indexOf('lance'), 1, 'spear'); } if (kind === 'tir' && civ === 'viking') I.splice(I.indexOf('helmV'), 1); if (kind === 'tir' && a === 1 && F.guard.tir) I.splice(I.indexOf('armor'), 1); o.items = I.filter(Boolean); }
  else if (a === 1) {
    o.cape = TEAM[civ]; if (civ === 'gaul') { o.leg = '#8a6038'; I.push('beard'); if (kind !== 'tir') I.push('helmG'); if (kind === 'pied') I.push('ovalShield', 'sword'); if (kind === 'monte') I.push('cape', 'lance'); }
    if (civ === 'rome') { if (kind !== 'tir') I.push('helmR', 'armor'); if (kind === 'pied') I.push('scutum', 'sword', 'cape'); if (kind === 'monte') I.push('cape', 'lance'); }
    if (civ === 'greek') { if (kind !== 'tir') I.push('helmC', 'cape'); if (kind === 'pied') I.push('aspis', 'spear'); if (kind === 'monte') I.push('lance'); } if (civ === 'persia') { I.push('tiara', 'beard'); if (kind !== 'monte') I.push('robe'); if (kind === 'pied') I.push('ovalShield', 'spear'); if (kind === 'monte') I.push('cape', 'lance'); }
    if (civ === 'egypt') { o.bare = 1; I.push('pagne', 'nemes'); if (kind === 'pied') I.push('ovalShield', 'spear'); } if (kind === 'tir' || (civ === 'egypt' && kind === 'monte')) I.push('bow');
  } else if (a === 2) { I.push(e && kind !== 'pied' ? 'turban' : 'helmS'); if (kind !== 'tir') I.push('armor'); if (kind === 'pied') I.push('ovalShield', e ? 'spear' : 'sword'); if (kind === 'tir') I.push(civ === 'rome' || civ === 'china' ? 'xbow' : 'bow'); o.mount = F?.mount; if (kind === 'monte') { o.cape = TEAM[civ]; I.push('cape', e ? 'sword' : 'lance'); } }
  else if (a === 3) { I.push(kind === 'tir' ? (e ? 'turban' : 'cap') : e && kind === 'monte' ? 'turban' : 'helmS'); if (kind !== 'tir') I.push('armor'); I.push(kind === 'pied' ? 'pike' : kind === 'tir' ? 'gun' : 'sword'); o.leg = '#e8dcc0'; o.mount = F?.mount; }
  else if (a === 4) { I.push('cap'); o.cap = civ === 'egypt' ? '#b3262a' : civ === 'persia' ? '#2a2c32' : F ? F.cap4 : TEAM[civ]; o.leg = civ === 'gaul' ? '#b03030' : kin(civ) === 'rome' ? '#5a6470' : '#e8dcc0'; I.push(kind === 'pied' ? 'gun' : kind === 'monte' ? (civ === 'gaul' ? 'sword' : 'lance') : 'rod'); if (kind === 'monte' && civ === 'gaul') I.push('armor'); }
  else { o.tunic = o.leg = FELT[civ]; o.helm = TEAM[civ]; I.push('helm5'); if (kind === 'pied') I.push('gun'); }
  o.engine = kind === 'siege' && a ? (ramOf(civ, a) ? 'ram' : ['', 'cata', 'treb', 'cannon', 'mort', 'howitz'][a]) : ''; o.heavy = kind === 'siege' || (kind === 'tir' && a > 3) || (kind === 'monte' && a > 4); if (o.engine) o.items = o.items.filter(n => !['scutum', 'ovalShield', 'aspis', 'rond', 'pike', 'spear', 'bow', 'sword', 'lance', 'gun', 'xbow'].includes(n)); // engins
  o.shield = foe && !a ? '#3c4550' : TEAM[civ] || '#8a5a38'; return (kits[key] = o);
}

/* ---------- silhouettes : des pièces répétées, recomposées à chaque image ---------- */
function gear() {
  const P = {}, one = (n, f) => { const k = new Kit(n.length + 3); f(k); P[n] = k.build(0); }, W = '#8a6038', S = '#cfd4da', D = '#33383f';
  one('sword', k => k.beam([0, -0.64, -0.14], [0, -0.64, 0.12], 0.045, '#5a3a20').box(0, -0.66, 0.14, 0.34, 0.06, 0.06, '#d9a93c').box(0, -0.67, 0.6, 0.05, 0.09, 0.9, S));
  one('club', k => k.beam([0, -0.64, -0.2], [0, -0.64, 1], 0.05, W, { r2: 0.15 }).ball(0, -0.64, 1.02, 0.17, '#a39c92', { det: 0 }));
  one('bow', k => k.arc([[0, -0.52, -0.85], [0, -0.8, -0.4], [0, -0.84, 0], [0, -0.8, 0.4], [0, -0.52, 0.85]], 0.045, 0.03, W, { n: 8 }).beam([0, -0.52, -0.85], [0, -0.52, 0.85], 0.012, '#f2ead8', { seg: 3 }));
  one('xbow', k => k.beam([0, 0, -0.35], [0, 0, 0.75], 0.055, W).arc([[-0.55, 0.02, 0.45], [0, 0.02, 0.78], [0.55, 0.02, 0.45]], 0.04, 0.04, D, { n: 6 }).beam([-0.55, 0.02, 0.45], [0.55, 0.02, 0.45], 0.012, '#f2ead8', { seg: 3 }));
  one('gun', k => k.beam([0, 0, 0], [0, 0.02, 1.25], 0.035, D).beam([0, -0.03, -0.05], [0, 0, 0.8], 0.055, W).box(0, -0.16, -0.32, 0.08, 0.2, 0.42, W));
  one('pike', k => k.beam([0, -1.3, 0.08], [0, 3.3, 0.08], 0.035, W).cone(0, 3.28, 0.08, 0.08, 0.42, S, { seg: 4 }));
  one('lance', k => k.beam([0, -0.8, 0.08], [0, 2.3, 0.08], 0.04, W).cone(0, 2.28, 0.08, 0.08, 0.4, S, { seg: 4 }).quad([0, 1.6, 0.1], [0, 2.1, 0.1], [0, 2.05, 0.65], [0, 1.75, 0.6], '#ffffff', { jit: 0 }).quad([0, 1.75, 0.6], [0, 2.05, 0.65], [0, 2.1, 0.1], [0, 1.6, 0.1], '#ffffff', { jit: 0 }));
  one('rod', k => k.beam([0, -1.2, 0.05], [0, 0.9, 0.05], 0.035, W).cyl(0, 0.85, 0.05, 0.1, 0.1, 0.3, '#f2ead8', { seg: 7 }));
  one('helm5', k => k.ball(0, 1.02, -0.02, 0.27, '#ffffff', { sy: 0.85, jit: 0 }).cyl(0, 0.95, -0.02, 0.28, 0.31, 0.06, '#e2e2e2', { seg: 12, jit: 0 }));
  one('char', k => { k.box(0, 0.75, -2.5, 1.3, 0.12, 1.3, W).box(0, 0.85, -1.85, 1.35, 0.95, 0.1, '#e9b93c'); for (const s of [-1, 1]) { k.box(s * 0.66, 0.85, -2.35, 0.08, 0.7, 1, '#c8412f').cyl(s * 0.86, 0.78, -2.6, 0.76, 0.76, 0.12, '#7a5230', { rz: -s * 1.571, seg: 14 }).cyl(s * 0.93, 0.78, -2.6, 0.22, 0.22, 0.1, '#e9b93c', { rz: -s * 1.571, seg: 8 }); } k.beam([0, 0.85, -1.9], [0, 1.35, 0.2], 0.06, W); });
  one('cannon', k => { for (const s of [-1, 1]) { k.cyl(s * 0.72, 0.72, 0, 0.72, 0.72, 0.12, '#7a5230', { rz: -s * 1.571, seg: 14 }).cyl(s * 0.82, 0.72, 0, 0.16, 0.16, 0.1, D, { rz: -s * 1.571, seg: 8 }); } k.beam([0, 0.75, 0.1], [0, 0.12, -2], 0.13, '#5f7a4f').beam([0, 0.85, -0.7], [0, 1.2, 1.7], 0.21, '#b98a3a', { r2: 0.15, seg: 10 }).ball(0, 0.84, -0.78, 0.22, '#b98a3a', { det: 0 }); });
  one('howitz', k => { for (const s of [-1, 1]) k.cyl(s * 0.8, 0.6, 0, 0.6, 0.6, 0.3, '#24282c', { rz: -s * 1.571, seg: 14 }).beam([s * 0.2, 0.6, 0], [s * 1, 0.1, -2.6], 0.12, '#ffffff'); k.box(0, 0.6, 0.35, 1.8, 1.1, 0.1, '#ffffff').box(0, 0.6, -0.4, 0.7, 0.6, 1.4, '#e6e6e6').beam([0, 1.1, -0.6], [0, 2.1, 3.2], 0.14, '#dddddd', { seg: 10 }).cyl(0, 1.98, 3.1, 0.2, 0.2, 0.34, '#c4c4c4', { rx: 1.3, seg: 8 }); });
  one('tank', k => { for (const s of [-1, 1]) { k.box(s * 1.25, 0.1, 0, 0.62, 0.85, 5, '#3a3e40'); for (let i = 0; i < 6; i++) k.cyl(s * 1.57, 0.5, -1.95 + i * 0.78, 0.33, 0.33, 0.06, '#8c9094', { rz: -s * 1.571, seg: 10 }); k.box(s * 1.25, 0.95, 0, 0.75, 0.1, 5.1, '#ffffff', { jit: 0 }); } k.box(0, 0.45, 0, 2, 0.75, 4.9, '#ffffff', { jit: 0 }); E.bat(k, 0, 1.2, -0.2, 2.2, 0.35, 4, 0.3, '#f2f2f2', { iz: 0.6 }); E.bat(k, 0, 1.5, -0.5, 2, 0.75, 2.6, 0.35, '#ffffff', { iz: 0.5 }); k.beam([0, 1.85, 0.6], [0, 1.95, 3.9], 0.1, '#dcdcdc', { seg: 8 }).cyl(0, 1.95, 3.8, 0.15, 0.15, 0.3, '#c4c4c4', { rx: 1.571, seg: 8 }).cyl(-0.4, 2.25, -0.7, 0.3, 0.32, 0.16, '#e6e6e6', { seg: 10 }).beam([0.7, 2.2, -1.4], [0.7, 3.6, -1.5], 0.02, D, { seg: 3 }); });
  one('mast', k => k.beam([0, 0, 0], [0, 4.6, 0], 0.05, W, { seg: 4 }).ball(0, 4.66, 0, 0.12, '#e4b83e', { det: 0 }));
  one('flag', k => { const X = [0, 0.5, 1, 1.5], Z = [0, 0.1, -0.06, 0.08]; for (let i = 0; i < 3; i++) k.quad([X[i], 3.35, Z[i]], [X[i + 1], 3.35, Z[i + 1]], [X[i + 1], 4.5, Z[i + 1]], [X[i], 4.5, Z[i]], i % 2 ? '#ededed' : '#ffffff', { jit: 0 }); });
  one('ram', k => { for (const s of [-1, 1]) { for (const z of [-1.6, 1.6]) k.cyl(s * 1.05, 0.55, z, 0.55, 0.55, 0.16, '#7a5230', { rz: -s * 1.571, seg: 10 }).beam([s * 0.95, 0.5, z], [s * 0.95, 2.1, z], 0.1, W, { seg: 5 }); k.quad([s * 1.35, 1.75, -2.4], [s * 1.35, 1.75, 2.4], [0, 2.95, 2.4], [0, 2.95, -2.4], '#8a5a38'); } k.beam([0, 1.15, -2.2], [0, 1.15, 3.1], 0.24, '#6e4a2c', { seg: 8 }).cone(0, 1.15, 3.05, 0.3, 0.6, S, { seg: 8, rx: 1.571 }).box(0, 0.5, 0, 1.9, 0.14, 3.8, W); });
  one('cata', k => { for (const s of [-1, 1]) { k.box(s * 0.8, 0.5, 0, 0.2, 0.26, 3.6, W); for (const z of [-1.2, 1.2]) k.cyl(s * 1, 0.5, z, 0.5, 0.5, 0.14, '#7a5230', { rz: -s * 1.571, seg: 10 }); k.beam([s * 0.75, 0.7, 0.3], [s * 0.6, 2.2, 0.5], 0.1, W, { seg: 5 }); } k.beam([-0.7, 2.2, 0.5], [0.7, 2.2, 0.5], 0.12, W, { seg: 5 }).beam([-0.8, 0.75, -0.2], [0.8, 0.75, -0.2], 0.2, '#e6cf96', { seg: 7 }).beam([0, 0.75, -0.2], [0, 1.9, -2.3], 0.1, '#6e4a2c', { seg: 5 }).cyl(0, 1.85, -2.35, 0.34, 0.2, 0.2, '#6e4a2c', { seg: 8 }).ball(0, 2.1, -2.35, 0.24, '#a39c92', { det: 0 }); });
  one('treb', k => { for (const s of [-1, 1]) { k.box(s * 1, 0.15, 0, 0.24, 0.26, 4.4, W).beam([s * 1, 0.3, -1.5], [s * 0.45, 4, 0], 0.13, W, { seg: 5 }).beam([s * 1, 0.3, 1.5], [s * 0.45, 4, 0], 0.13, W, { seg: 5 }); } for (const z of [-1.8, 1.8]) k.box(0, 0.12, z, 2.4, 0.2, 0.22, W); k.beam([0, 5.4, 1.5], [0, 0.9, -3.4], 0.14, '#6e4a2c', { seg: 6 }).box(0, 3.4, 1.7, 1.1, 1.3, 0.9, '#7a6a5a').beam([0, 0.9, -3.4], [0, 0.45, -1.6], 0.03, '#f2ead8', { seg: 3 }).ball(0, 0.45, -1.5, 0.3, '#a39c92', { det: 0 }); });
  one('mort', k => { k.box(0, 0.05, -0.1, 1.7, 0.35, 2.4, '#5a4632'); for (const s of [-1, 1]) k.box(s * 0.62, 0.4, 0, 0.18, 0.7, 1.1, '#4a5a44'); k.beam([0, 0.55, -0.45], [0, 1.9, 0.85], 0.42, '#3a3f46', { r2: 0.46, seg: 10 }).cyl(0, 0.95, -0.05, 0.5, 0.5, 0.16, '#b98a3a', { rx: 0.77, seg: 10 }); });
  one('arrow', k => k.beam([0, 0, -0.5], [0, 0, 0.5], 0.03, '#d9b98a', { seg: 4 }).cone(0, 0, 0.5, 0.07, 0.2, S, { seg: 4, rx: 1.571 }).box(0, -0.05, -0.45, 0.02, 0.12, 0.2, '#f4ead2'));
  one('ball', k => k.ball(0, 0, 0, 0.2, '#2c3036', { det: 0 })); const h = horse(); P.hb = h.b; P.h1 = h.l1; P.h2 = h.l2; const el = elephant(); P.eb = el.b; P.e1 = el.l1; P.e2 = el.l2; return P;
}
let PARTS = null; const col = {}, tint = h => (col[h] ||= new T.Color(h)), TWO = new Set(['leg', 'arm', 'hand']), COAT = ['#ffffff', '#b98a68', '#6a5a52', '#e9ddcc'];
export class Crowd {
  constructor(scene, mat, max) {
    PARTS ||= { ...parts(), ...gear() }; this.I = {}; this.c = {}; this.cap = {}; this.root = new T.Matrix4(); this.loc = new T.Matrix4(); this.tmp = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.v = new T.Vector3(); this.s = new T.Vector3(); this.one = new T.Vector3(1, 1, 1);
    for (const n in PARTS) { const N = TWO.has(n) ? max * 2 : max, m = new T.InstancedMesh(PARTS[n], mat, N); m.castShadow = !['hand', 'hair', 'beard', 'arrow', 'ball', 'nemes', 'cap', 'bun', 'bandeau'].includes(n); m.frustumCulled = false; m.count = 0; m.visible = false; m.setColorAt(0, tint('#ffffff')); scene.add(m); this.I[n] = m; this.cap[n] = N; } this.mass = new Mass(scene);
  }
  begin() { this.mass.begin(); for (const n in this.I) this.c[n] = 0; }
  put(n, c, x = 0, y = 0, z = 0, rx = 0, rz = 0) { const i = this.c[n]; if (i >= this.cap[n]) return; this.c[n]++; this.loc.compose(this.v.set(x, y, z), this.q.setFromEuler(this.e.set(rx, 0, rz, 'XYZ')), this.one); this.I[n].setMatrixAt(i, this.tmp.multiplyMatrices(this.root, this.loc)); this.I[n].setColorAt(i, tint(c)); }
  at(x, y, z, ry, rx, rz, S) { this.root.compose(this.v.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz, 'YXZ')), this.s.set(S, S, S)); }
  end() { this.mass.end(); for (const n in this.I) { const m = this.I[n], k = this.c[n]; m.count = k; m.visible = k > 0; if (k) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } }
  shot(n, x, y, z, ry, rx) { this.at(x, y, z, ry, rx, 0, 1); this.put(n, '#ffffff'); }
  // pose : 0 attente, 1 marche, 2 corps à corps, 3 tir ; fall de 0 à 1
  man(O, i, x, y, z, ry, pose, t, fall = 0, ride = 0) {
    const S = 1.32 * (0.95 + (i * 37 % 10) * 0.01), w = t * 9 + i * 1.7, sk = O.skin[i % O.skin.length], ha = O.hair[(i * 3) % O.hair.length], I = O.items; let la = 0, lb = 0, aa = -0.12, ab = -0.12, bob = 0, lean = 0;
    const heavy = I.includes('pike') || I.includes('spear') || I.includes('lance'), shoot = I.includes('gun') || I.includes('xbow'); let tilt = 0.06, push = 0;
    if (ride) { la = lb = -1.15; aa = ab = -0.75; if (pose === 1) bob = Math.abs(Math.sin(w * 0.7)) * 0.08; } else if (pose === 1) { la = Math.sin(w) * 0.75; lb = -la; aa = -la * 0.7; ab = la * 0.7; bob = Math.abs(Math.cos(w)) * 0.07; lean = 0.12; } else bob = Math.sin(t * 1.8 + i) * 0.012;
    if (heavy) { aa = -0.8; tilt = pose === 1 ? 0.25 : 0.05; } if (I.includes('ovalShield') || I.includes('scutum') || I.includes('aspis') || I.includes('rond')) ab = -0.85;
    if (pose === 2) { const s = Math.sin(t * 6.5 + i * 2.1); if (!ride) { la = 0.35; lb = -0.4; lean = 0.12 + s * 0.08; } if (heavy) { tilt = 1.36; push = 0.25 + s * 0.35; aa = -1 - s * 0.3; } else aa = -1.55 - s * 1.05; }
    if (pose === 3) { if (I.includes('bow')) { ab = -1.5; aa = -1.35 - Math.max(0, Math.sin(t * 2.8 + i)) * 0.25; } else if (I.includes('spear')) { aa = -2.5 + Math.max(0, Math.sin(t * 2.8 + i)) * 1.5; tilt = 1.2; } else aa = ab = -1.35; if (!ride) { la = 0.2; lb = -0.25; } } else if (shoot && !ride) { aa = ab = -1.05; }
    const d = Math.min(1, fall * 1.7); this.at(x, y + (0.9 + bob) * S * (1 - d) + 0.3 * d, z, ry, lean - d * 1.45, 0, S); const P = (n, c, ...a) => this.put(n, c, ...a), tu = O.bare ? sk : O.tunic;
    P('leg', O.bare ? sk : O.leg, -0.12, 0, 0, la, ride ? -0.45 : 0); P('leg', O.bare ? sk : O.leg, 0.12, 0, 0, lb, ride ? 0.45 : 0); P('body', tu); P('head', sk); P('hair', ha); P('arm', O.sleeve && !O.bare ? tu : sk, -0.31, 0.62, 0, ab, -0.1); P('arm', O.sleeve && !O.bare ? tu : sk, 0.31, 0.62, 0, aa, 0.1); P('hand', sk, -0.31, 0.62, 0, ab, -0.1); P('hand', sk, 0.31, 0.62, 0, aa, 0.1);
    for (const n of I) { switch (n) { case 'cape': P(n, O.cape, 0, 0, 0, pose === 1 ? 0.3 + Math.sin(w * 2) * 0.08 : 0.05); break; case 'ovalShield': P(n, O.shield, -0.36, 0.68, 0.24); break; case 'aspis': P(n, '#ffffff', -0.36, 0.68, 0.24); break; case 'robe': P(n, O.tunic); break; case 'scutum': P(n, '#ffffff', -0.36, 0.62, 0.28); break; case 'sword': case 'club': P(n, '#ffffff', 0.31, 0.62, 0, aa, 0.1); break; case 'bow': P(n, '#ffffff', -0.31, 0.62, 0, ab, -0.1); break; case 'gun': case 'xbow': P(n, '#ffffff', 0.1, 0.52, 0.3, pose === 3 ? 0 : -0.7); break; case 'spear': case 'pike': case 'lance': case 'rod': P(n, n === 'lance' ? O.tunic : '#ffffff', 0.4, 0.42, 0.28 + push, tilt); break; case 'beard': P(n, ha); break; case 'cap': P(n, O.cap || O.tunic); break; case 'helm5': P(n, O.helm); break; case 'turban': P(n, LAND[O.civ] ? O.shield : '#fbf4e2'); break; case 'rond': P(n, O.shield, -0.36, 0.68, 0.24); break; case 'armorJ': P(n, O.shield); break; case 'pagne': P(n, '#fbf4e2'); break; default: P(n, '#ffffff'); } }
  }
  // un membre d'escouade, monture ou engin compris
  // l'étendard du régiment
  banner(c, x, y, z, ry, t) { this.at(x, y, z, ry + Math.PI / 2 + Math.sin(t * 1.7 + x) * 0.18, 0, 0, 1); this.put('mast', '#ffffff'); this.put('flag', c); }
  unit(O, i, x, y, z, ry, pose, t, fall, pitch = 0, low = false) {
    if (low && !O.heavy) return this.mass.put(O, i, x, y, z, ry, pose, t, fall, pitch); const crew = (q, X, Z, p) => { const c = Math.cos(ry), s = Math.sin(ry), A = [O, i * 2 + q, x + X * c + Z * s, y, z - X * s + Z * c, ry, p, t, fall]; if (low) this.mass.put(...A); else this.man(...A); };
    if (O.kind === 'siege') { const e = O.engine, k = { ram: 1.05, cata: 1.15, treb: 1.15, cannon: 1.6, mort: 1.25, howitz: 1.55 }[e], kick = pose === 3 ? Math.max(0, Math.sin(t * 1.9 + i * 2)) ** 8 : 0; this.at(x, y - fall * 0.8, z, ry, pitch - kick * 0.08, fall * 0.35, k); this.put(e, e === 'howitz' ? O.tunic : '#ffffff', 0, 0, pose === 2 ? Math.sin(t * 3 + i) * 0.45 : -kick * 0.5); for (const [q, X, Z] of e === 'ram' ? [[0, 1.75, 0.6], [1, -1.75, -0.4], [2, 1.75, -1.9], [3, -1.75, -2.3]] : [[0, 2.3, -1.2], [1, -2.3, -1.6], [2, 0.9, -3.6]]) crew(q, X, Z, pose === 1 ? 1 : 0); return; }
    const a = O.a, car = O.kind === 'monte' && O.civ === 'egypt' && a === 1;
    if (O.kind === 'monte' && a > 4) { this.at(x, y - fall * 0.8, z, ry, pitch, fall * 0.3, 1.02); this.put('tank', O.tunic); return; }
    if (O.kind === 'tir' && a > 3) { this.at(x, y - fall * 0.6, z, ry, pitch, 0, 1.15); this.put(a === 4 ? 'cannon' : 'howitz', a === 4 ? '#ffffff' : O.tunic); for (const [q, X, Z] of [[0, 1.6, -0.9], [1, -1.6, -1.3]]) crew(q, X, Z, pose === 1 ? 1 : 0); return; }
    if (O.kind !== 'monte' || O.mount === 'foot') return this.man(O, i, x, y, z, ry, pose, t, fall);
    if (O.mount === 'elephant') { const g = Math.sin(t * 6 + i) * (pose === 1 ? 0.42 : pose === 2 ? 0.16 : 0.02), S = 1.12, bob = pose === 1 ? Math.abs(Math.sin(t * 3 + i)) * 0.1 : 0; this.at(x, y + bob - fall * 1.6, z, ry, pitch - (pose === 2 ? Math.max(0, Math.sin(t * 2.4 + i * 1.9)) * 0.12 : 0), fall * 1.1, S); this.put('eb', '#ffffff'); this.put('e1', '#ffffff', 0, 1.15, 0, g); this.put('e2', '#ffffff', 0, 1.15, 0, -g); this.man(O, i, x + Math.sin(ry) * 0.3, y + 2.75 + bob, z + Math.cos(ry) * 0.3, ry, pose, t, fall, 1); return; }
    const g = Math.sin(t * 11 + i) * (pose === 1 ? 0.55 : pose === 2 ? 0.2 : 0.03), up = pose === 1 ? Math.abs(Math.sin(t * 5.5 + i)) * 0.14 : 0, S = 1.15, rear = pose === 2 ? Math.max(0, Math.sin(t * 3.1 + i * 1.9)) * 0.16 : 0, h = COAT[(i * 5 + O.civ.length) % 4];
    this.at(x, y + up - fall * 1.4, z, ry, pitch - rear, fall * 1.2, S); this.put('hb', h); this.put('h1', h, 0, 1, 0, g); this.put('h2', h, 0, 1, 0, -g);
    if (car) { this.at(x, y - fall * 0.8, z, ry, pitch, 0, S); this.put('char', '#ffffff'); this.man(O, i, x - Math.sin(ry) * 2.85, y + 0.95, z - Math.cos(ry) * 2.85, ry, pose === 1 ? 0 : 3, t, fall); }
    else this.man(O, i, x - Math.sin(ry) * 0.1, y + 1.42 + up, z - Math.cos(ry) * 0.1, ry, pose, t, fall, 1);
  }
}

/* ---------- casernes ---------- */
const WD = '#6e4a2c', IR = '#30383f';
const target = (k, x, z, ry = 0) => { k.push(x, 0, z, ry); for (const s of [-1, 1]) k.beam([s * 0.5, 0, 0.1], [0, 1.9, -0.1], 0.06, WD); k.beam([0, 0, -0.9], [0, 1.8, -0.1], 0.06, WD); for (const [r, c, q] of [[0.75, '#e6cf96', 0], [0.55, '#c8352c', 0.03], [0.34, '#f4ead2', 0.06], [0.15, '#c8352c', 0.09]]) k.cyl(0, 1.35, q, r, r, 0.14, c, { rx: 1.45, seg: 14 }); k.pop(); };
const dummy = (k, x, z, c) => k.beam([x, 0, z], [x, 1.5, z], 0.09, WD).beam([x - 0.65, 1.35, z], [x + 0.65, 1.35, z], 0.07, WD).cyl(x, 0.75, z, 0.32, 0.27, 0.8, c, { seg: 8 }).ball(x, 1.85, z, 0.26, '#e6cf96', { det: 1 });
const rack = (k, x, z, n = 6) => { k.beam([x - 1.3, 0, z], [x - 1.3, 1.3, z], 0.07, WD).beam([x + 1.3, 0, z], [x + 1.3, 1.3, z], 0.07, WD).beam([x - 1.4, 1.2, z], [x + 1.4, 1.2, z], 0.06, WD); for (let i = 0; i < n; i++) { const X = x - 1.1 + i * 2.2 / (n - 1); k.beam([X, 0, z + 0.4], [X, 2.4, z - 0.15], 0.035, '#8a6038').cone(X, 2.35, z - 0.14, 0.07, 0.34, '#c4c9d0', { seg: 4 }); } };
export function barracks(k, civ, a) {
  const c = civ && M.C[civ], t = TEAM[civ], b = civ && kin(civ);
  if (!a) { k.push(-3.6, 0, -2.2); B.hideTent(k, 0.95); k.pop(); k.push(3.4, 0, -2.4); B.hideTent(k, 0.85); k.pop(); rack(k, 0, -3.4, 6); dummy(k, 3.6, 2.8, '#b98754'); k.push(-0.6, 0, 1.6); B.campfire(k, 0, 0, 0.8); k.pop(); target(k, -4.4, 2.8, 0.6); return; }
  const ban = (x, z, h = 5.4) => B.banner(k, x, z, h, t, '#e4b83e');
  if (a === 1) {
    if (civ === 'gaul') { k.push(0, 0, -2.6); B.gaulHouse(k, 11.4, 5.4, 0); k.pop(); for (const s of [-1, 1]) B.shield(k, s * 2.6, 1.5, 0.35, s > 0 ? '#b43a2a' : '#2f6f9f'); }
    else if (civ === 'greek') G.barrack(k); else if (civ === 'persia') P.barrack(k); else if (REALM[civ]) REALM[civ].barrack(k);
    else if (civ === 'rome') M.bld(k, { z: -2.8, w: 12.6, d: 5, h: 2.9, fl: 1, fh: 2.3, wall: '#f3e2bd', base: '#b8452f', trim: '#f4ead2', roof: 'tiles', rh: 1.5, n: 6, nd: 2, win: { w: 0.6, h: 0.9, arch: 1, frame: '#f4ead2' }, dw: 1.7, dh: 2.1 });
    else { E.bat(k, 0, -0.3, -2.8, 13, 4.6, 5.4, 0.35, '#c99a68'); k.box(0, 4.2, -2.8, 12.4, 0.35, 4.8, '#f0dcae').box(0, 3.5, -2.8, 12.5, 0.2, 4.95, '#b8442e').box(0, 0, -0.2, 2.6, 3.1, 0.6, '#f0dcae').box(0, 0, 0.14, 1.5, 2.4, 0.1, '#5a3a24'); for (const s of [-1, 1]) for (const x of [2.8, 4.7]) k.box(s * x, 1.8, -0.24, 0.6, 0.9, 0.14, '#5a3a24'); }
    ban(-2, 0.5); ban(2, 0.5);
  } else if (REALM[civ] && a < (civ === 'viking' ? 3 : 4)) { REALM[civ].barrack(k, a); ban(-2, 0.5); ban(2, 0.5);
  } else if (a < 4) {
    const st = civ === 'rome' ? '#c99a68' : c.stone,  top = M.bld(k, { z: -2.8, w: 12, d: 5, h: 3.2, fl: a - 1, fh: 2.6, wall: a === 2 ? st : c.wall[0], base: st, trim: a === 2 ? c.stone2 : '#f4ead2', roof: 'flat', n: 5, nd: 2, win: { w: 0.55, h: 1.2, arch: civ !== 'gaul', frame: '#f4ead2' }, dw: 1.9, dh: 2.3 });
    if (a === 2) { k.push(0, 0, -2.8); M.merlons(k, top + 0.1, 12.4, 5.4, st, civ === 'rome'); k.pop(); } else if (b === 'egypt') M.dome(k, 0, top + 0.2, -2.8, 1.7, civ === 'persia' ? '#1f9fa8' : '#a9b6bd', { drum: 0.6, wall: '#fbf0d6' }); else { k.push(0, top, -2.8).tiles(0, 0.1, 0, 12, 5, 1.7, REALM[civ] ? c.roof : civ === 'gaul' ? '#5b7089' : '#cf5f38', { over: 0.4, end: 0.5 }).gable(0, 0.1, 0, 12, 1.65, 5, c.wall[0]).pop(); }
    for (const x of [-3.6, 3.6]) k.quad([x - 0.6, 3, -0.22], [x + 0.6, 3, -0.22], [x + 0.6, 5.2, -0.22], [x - 0.6, 5.2, -0.22], t).ball(x, 4.2, -0.2, 0.24, '#e4b83e', { sz: 0.3 }); ban(-1.8, 0.4); ban(1.8, 0.4);
  } else if (a === 4) {
    M.bld(k, { z: -2.8, w: 13, d: 5, h: 3.2, fl: 2, fh: 2.6, wall: civ === 'gaul' ? '#e9d3b0' : c.wall[0], base: '#d9cbb0', trim: '#fffaf0', roof: b === 'egypt' ? 'flat' : b === 'rome' || REALM[civ] ? 'hip' : 'mansard', rh: 1.7, rc: REALM[civ] ? c.roof : b === 'rome' ? '#cf5f38' : '#8494a5', n: 7, nd: 2, win: { w: 0.7, h: 1.4, frame: '#fffaf0', arch: b === 'egypt' }, dw: 2.2, dh: 2.6 }); k.beam([5.4, 0, 1.6], [5.4, 9, 1.6], 0.07, '#e8e0cc'); M.flag(k, 5.4, 8.9, 1.6, civ, 4);
    k.push(0, 0, 2.6, 0.5, 1).cyl(0.72, 0.72, 0, 0.72, 0.72, 0.12, '#7a5230', { rz: -1.571, seg: 14 }).cyl(-0.72, 0.72, 0, 0.72, 0.72, 0.12, '#7a5230', { rz: 1.571, seg: 14 }).beam([0, 0.75, 0.1], [0, 0.12, -2], 0.13, '#5f7a4f').beam([0, 0.85, -0.7], [0, 1.2, 1.7], 0.21, '#b98a3a', { r2: 0.15, seg: 10 }).pop();
  } else {
    const f = FELT[civ]; k.box(0, -0.3, 0, 14.6, 0.4, 12, '#6b7076').box(-2.4, 0, -3, 8.4, 4.6, 4.6, '#dedad2').box(-2.4, 4.6, -3, 8.8, 0.3, 5, f); for (let i = 0; i < 5; i++) for (const y of [1, 3]) k.box(-5.6 + i * 1.6, y, -0.68, 1, 1, 0.1, '#5f8296').box(-5.6 + i * 1.6, y, -5.32, 1, 1, 0.1, '#5f8296'); k.box(4.4, 0, -3, 4.8, 3.8, 5, f).box(4.4, 0, -0.46, 3.8, 3, 0.14, '#3a4048'); for (let i = 0; i < 5; i++) k.box(4.4, 0.4 + i * 0.55, -0.4, 3.7, 0.07, 0.1, '#8c9094'); k.beam([-5.4, 4.8, -4.2], [-5.4, 9.6, -4.2], 0.08, '#c4c9d0').ball(-5.4, 9.7, -4.2, 0.16, '#e8402a', { glow: 1.6, det: 0 }).beam([-6.6, 0, 1.8], [-6.6, 7.4, 1.8], 0.07, '#e8ecee'); M.flag(k, -6.6, 7.3, 1.8, civ);
    k.push(3.4, 0, 2.6, 1.571).box(0, 0.45, -0.9, 1.9, 1.7, 3.4, f).box(0, 0.45, 1.5, 1.8, 1.3, 1.2, f).box(0, 1.2, 1.7, 1.6, 0.55, 0.9, '#5f8296'); for (const s of [-1, 1]) for (const z of [-1.9, -0.8, 1.5]) k.cyl(s * 0.95, 0.45, z, 0.45, 0.45, 0.24, '#24282c', { rz: -s * 1.571, seg: 12 }); k.pop(); target(k, -4.4, 3.4, 0.3); return;
  }
  rack(k, -4.4, 1.4); dummy(k, 4.2, 3.4, c.wall[0]); target(k, -4.4, 3.8, 0.4); if (a < 4) B.torch(k, 1.2, 1.4, 2.6);
}
const DEF = ['Camp des chasseurs', 'Caserne', 'Salle d’armes', 'Caserne', 'Caserne', 'Base militaire'];
export const barracksDef = (civ, a) => [k => barracks(k, civ, a), DEF[a], 'On y forme les escouades et on y soigne les blessés.'];

/* ---------- camps rivaux : l'entrée regarde vers +z ---------- */
const ADJ = { gaul: ['gaulois', 'français'], rome: ['romain', 'italien'], egypt: ['égyptien', 'égyptien'], greek: ['grec', 'grec'], persia: ['perse', 'perse'] }; for (const c of NEW) ADJ[c] = LAND[c].adj;
const FORT = { gaul: [B.palisade, B.woodTower], rome: [B.rampart, B.stoneTower], egypt: [E.egWall, E.egTower], greek: [G.wall, G.tower], persia: [P.wall, P.tower] }; for (const c of NEW) FORT[c] = [REALM[c].wall, REALM[c].tower];
export const campName = (civ, a, i) => (a ? `${['', 'Camp', 'Fort', 'Fort', 'Fort', 'Camp'][a]} ${ADJ[civ][a > 1 ? 1 : 0]}` : ['Clan du Loup', 'Clan de l’Ours'][i % 2]);
const canvas = (k, x, z, ry, c, s = 1) => { k.push(x, 0, z, ry, s); for (const q of [-1, 1]) k.quad([-1.9, 0, q * 1.5], [1.9, 0, q * 1.5], [1.9, 2.3, 0], [-1.9, 2.3, 0], c, { jit: 0.04 }).quad([1.9, 0, q * 1.5], [-1.9, 0, q * 1.5], [-1.9, 2.3, 0], [1.9, 2.3, 0], c, { jit: 0.04 }); k.tri([1.9, 0, -1.5], [1.9, 0, 1.5], [1.9, 2.3, 0], c).tri([-1.9, 0, 1.5], [-1.9, 0, -1.5], [-1.9, 2.3, 0], c).tri([1.92, 0, -0.5], [1.92, 0, 0.5], [1.92, 1.6, 0], '#4a3a2a').beam([-2.2, 2.3, 0], [2.2, 2.3, 0], 0.07, WD); k.pop(); };
export const CAMP = { R: 16.5, pad: 18.5 };
export function camp(k, civ, a, lvl, mine) {
  const R = CAMP.R, n = 20, t = a ? TEAM[civ] : mine ? '#b5703a' : '#3c4550', P = i => { const q = Math.PI / 2 + 0.3 + i / n * (Math.PI * 2 - 0.6); return [Math.cos(q) * R, Math.sin(q) * R]; };
  if (!a) for (let i = 0; i <= 52; i++) { const q = Math.PI / 2 + 0.28 + i / 52 * (Math.PI * 2 - 0.56), x = Math.cos(q), z = Math.sin(q); k.beam([x * R, -0.3, z * R], [x * (R + 1.1), 2.5 + k.rand(-0.3, 0.4), z * (R + 1.1)], 0.16, k.pick(['#8a5a34', '#7a5230', '#94683f']), { r2: 0.03 }); if (i % 4 === 0) k.rock(x * (R - 0.7), 0.2, z * (R - 0.7), 0.7, '#a39c92'); }
  else if (a === 5) { for (let i = 0; i < n; i++) { const [x, z] = P(i), [u, v] = P(i + 1), L = Math.hypot(u - x, v - z); k.push((x + u) / 2, 0, (z + v) / 2, -Math.atan2(v - z, u - x)).box(0, -0.4, 0, L - 0.1, 2.7, 0.35, '#cfcabd', { jit: 0.04 }).box(0, -0.4, 0, L - 0.1, 0.8, 0.9, '#bdb7a8').pop(); if (i % 5 === 0) M.lamp(k, x * 0.95, z * 0.95, 4.2, 1); } for (const s of [-1, 1]) { k.push(s * 6.4, 0, 15.4); for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j; i++) k.ball(-1.6 + i * 0.62 + j * 0.3, 0.2 + j * 0.34, 0, 0.36, '#c9b48a', { det: 0, sy: 0.6 }); k.pop(); } }
  else { const step = 5; for (let i = 0; i < n; i += step) { const pts = []; for (let j = 0; j <= step; j++) pts.push(P(i + j)); if (a === 1) { FORT[civ][0](k, pts); const e = pts[0]; k.push(e[0], 0, e[1], 0, 0.85); FORT[civ][1](k); k.pop(); } else { k.st.push(k.m.clone()); k.m.multiply(new T.Matrix4().makeScale(1, 0.72, 1)); M.wall(k, civ, Math.min(3, a), pts, [0, 0], true); k.pop(); } } }
  // au fond, le quartier du chef ; devant, les tentes
  k.push(0, 0, -6.4, 0, 0.92); if (a) barracks(k, civ, a); else B.boneHut(k); k.pop();
  const cv = a === 5 ? FELT[civ] : a === 4 ? '#f2ead8' : t, spots = [[-9, 2.6, 0], [9, 2.6, Math.PI], [-9.4, 7, 0.2], [9.4, 7, Math.PI - 0.2]]; spots.slice(0, 2 + Math.min(2, lvl)).forEach(([x, z, r]) => { if (a) canvas(k, x, z, r, cv, 1.1); else { k.push(x, 0, z, r); B.hideTent(k, 0.8); k.pop(); } });
  if (a < 5) B.campfire(k, 0, 4.6, 0.9); else k.box(-1, 0, 5, 2.4, 1.5, 1.4, FELT[civ]).box(1.6, 0, 5.6, 1.4, 1, 1.4, '#8a6038');
  k.beam([3.4, 0, 1.6], [3.4, 11.5, 1.6], 0.11, a ? WD : '#efe5cd'); for (let i = 0; i < 6; i++) { const f = (u, v) => [3.4 + u * 0.62, 11.2 - v - u * 0.05, 1.6 + Math.sin(u * 1.3) * 0.22]; k.quad(f(i, 2.1), f(i + 1, 2.1), f(i + 1, 0), f(i, 0), t, { jit: 0 }).quad(f(i + 1, 2.1), f(i, 2.1), f(i, 0), f(i + 1, 0), t, { jit: 0 }); }
  for (const s of [-1, 1]) B.torch(k, s * 4.4, 15.2, 2.8);
}
