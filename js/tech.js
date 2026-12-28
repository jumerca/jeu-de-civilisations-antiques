// Technologies : ce qu'on découvre à la forge et à l'école, l'effet de chaque niveau et les découvertes propres à chaque peuple.
import { ageOf, civOf } from './ages.js';
import { GIFT, setLore } from './gifts.js';
import { TEAM } from './troops.js';

// eff : ce que chaque niveau ajoute · c : coût à l'Antiquité [bois, nourriture, pierre, or] · lv : [époque, nom]
export const LINES = [
  { id: 'lame', at: 'atelier', t: 'Armes', eff: { 'pied.d': 0.07, 'monte.d': 0.07 }, c: [0, 60, 0, 30], lv: [[1, 'Fer aiguisé'], [2, 'Acier trempé'], [3, 'Lames de Renaissance'], [4, 'Acier d’usine'], [5, 'Alliages modernes']] },
  { id: 'trait', at: 'atelier', t: 'Tir', eff: { 'tir.d': 0.07, 'tir.r': 0.03 }, c: [50, 20, 0, 25], lv: [[1, 'Cordes tressées'], [2, 'Pointes d’acier'], [3, 'Poudre fine'], [4, 'Canons rayés'], [5, 'Optiques de visée']] },
  { id: 'cuir', at: 'atelier', t: 'Protections', eff: { 'pied.hp': 0.07, 'tir.hp': 0.07 }, c: [0, 70, 0, 20], lv: [[1, 'Boucliers renforcés'], [2, 'Mailles serrées'], [3, 'Plastrons d’acier'], [4, 'Tranchées et casques'], [5, 'Gilets pare-éclats']] },
  { id: 'selle', at: 'atelier', t: 'Montures', eff: { 'monte.hp': 0.07, 'monte.v': 0.02 }, c: [0, 80, 0, 30], lv: [[1, 'Mors et harnais'], [2, 'Étriers et bardes'], [3, 'Haras'], [4, 'Relais de remonte'], [5, 'Blindage composite']] },
  { id: 'engin', at: 'atelier', t: 'Siège', eff: { 'siege.d': 0.1, 'siege.hp': 0.08 }, c: [80, 0, 30, 30], lv: [[2, 'Contrepoids réglés'], [3, 'Bronze coulé'], [4, 'Affûts d’acier'], [5, 'Visée assistée']] },
  { id: 'bois', at: 'savoir', t: 'Bois', eff: { 'y.0': 0.08 }, c: [20, 50, 0, 10], lv: [[0, 'Haches polies'], [1, 'Scies de fer'], [2, 'Scieries à eau'], [3, 'Futaies gérées'], [4, 'Scies à vapeur'], [5, 'Abatteuses']] },
  { id: 'champ', at: 'savoir', t: 'Champs', eff: { 'y.1': 0.08 }, c: [60, 20, 0, 10], lv: [[0, 'Bâtons à fouir'], [1, 'Araires et bœufs'], [2, 'Rotation des cultures'], [3, 'Nouvelles semences'], [4, 'Moissonneuses'], [5, 'Arrosage de précision']] },
  { id: 'roche', at: 'savoir', t: 'Pierre et or', eff: { 'y.2': 0.08, 'y.3': 0.08 }, c: [60, 40, 0, 0], lv: [[0, 'Coins de bois mouillé'], [1, 'Pics de fer'], [2, 'Treuils et poulies'], [3, 'Pompes de mine'], [4, 'Foreuses à vapeur'], [5, 'Tunneliers']] },
  { id: 'monnaie', at: 'savoir', t: 'Commerce', eff: { trade: 0.12 }, c: [40, 40, 0, 0], lv: [[1, 'Monnaie frappée'], [2, 'Lettres de change'], [3, 'Compagnies marchandes'], [4, 'Banques'], [5, 'Commerce en ligne']] },
  { id: 'reserve', at: 'savoir', t: 'Réserves', eff: { cap: 0.08 }, c: [60, 0, 30, 0], lv: [[1, 'Jarres scellées'], [2, 'Caves voûtées'], [3, 'Livres de comptes'], [4, 'Silos'], [5, 'Chaîne du froid']] },
  { id: 'mur', at: 'savoir', t: 'Bâtiments', eff: { fort: 0.15 }, c: [40, 0, 70, 0], lv: [[1, 'Mortier de chaux'], [2, 'Contreforts'], [3, 'Murs en talus'], [4, 'Charpentes de fer'], [5, 'Béton armé']] },
  { id: 'soin', at: 'savoir', t: 'Médecine', eff: { heal: 0.25, mouth: -0.05 }, c: [0, 70, 0, 20], lv: [[1, 'Herbes et onguents'], [2, 'Hospices'], [3, 'Étude du corps'], [4, 'Vaccins'], [5, 'Services d’urgence']] },
];
// deux découvertes par peuple : [lieu, époque, nom, effet]
const OWN = {
  gaul: [['savoir', 1, 'Charrue à roues', { 'y.1': 0.15 }], ['atelier', 3, 'Levée en masse', { 'cost.pied': -0.2, train: -0.25 }]],
  rome: [['atelier', 1, 'Discipline des légions', { 'pied.d': 0.08, 'pied.hp': 0.08 }], ['atelier', 2, 'Corps des ingénieurs', { 'siege.d': 0.2, 'siege.hp': 0.15 }]],
  egypt: [['savoir', 1, 'Crue du Nil', { 'y.1': 0.18 }], ['savoir', 2, 'Tailleurs de granit', { 'y.2': 0.15, fort: 0.25 }]],
  greek: [['atelier', 1, 'Phalange serrée', { 'pied.hp': 0.15 }], ['savoir', 2, 'École des philosophes', { learn: -0.25 }]],
  persia: [['savoir', 1, 'Route royale', { trade: 0.35 }], ['atelier', 2, 'Tir en selle', { 'tir.v': 0.12, 'tir.d': 0.1 }]],
  india: [['atelier', 1, 'Acier de Damas', { 'pied.d': 0.15 }], ['atelier', 2, 'Cornacs aguerris', { 'monte.hp': 0.15, 'monte.d': 0.08 }]],
  china: [['savoir', 2, 'Papier et imprimerie', { learn: -0.25 }], ['savoir', 3, 'Grand canal', { 'y.1': 0.12, trade: 0.25 }]],
  japan: [['savoir', 1, 'Rizières en terrasses', { 'y.1': 0.15 }], ['atelier', 2, 'Voie du sabre', { 'pied.d': 0.1, 'pied.v': 0.08 }]],
  viking: [['atelier', 1, 'Longs navires', { loot: 0.4 }], ['atelier', 2, 'Peaux d’ours', { 'pied.hp': 0.15, heal: 0.4 }]],
  native: [['savoir', 1, 'Maïs, haricots et courges', { 'y.1': 0.18 }], ['atelier', 3, 'Cavaliers des plaines', { 'monte.v': 0.12, 'monte.d': 0.12 }]],
};
const UNIQ = Object.fromEntries(Object.entries(OWN).map(([c, L]) => [c, L.map(([at, age, name, eff], i) => ({ id: 'u' + i, own: true, at, t: 'Votre peuple', eff, c: [80, 90, 30, 70], lv: [[age, name]] }))]));
export const linesOf = c => [...(UNIQ[c] || []), ...LINES];
const WAIT = [20, 25, 30, 40, 50, 60], PRICE = [0.6, 1, 1.5, 2.2, 3.2, 4.6];

/* ---------- ce que le joueur sait déjà ---------- */
// k : niveau atteint par ligne · j : recherches en cours [ligne, secondes restantes]
export const lore = { k: {}, j: [], ver: 0 };
export const sites = (l, lv = lore.k[l.id] || 0) => (l.lv[lv]?.[0] === 0 ? 'atelier' : l.at); // en Préhistoire, tout se découvre à l'atelier de silex
export const level = l => lore.k[l.id] || 0;
export const count = () => Object.values(lore.k).reduce((a, b) => a + b, 0);
export const upTo = (c, age) => Object.fromEntries(linesOf(c).map(l => [l.id, l.lv.filter(v => v[0] < age).length]).filter(q => q[1]));
export function recall(o, c, age) { // relit une partie ; une partie d'avant les technologies connaît celles des époques passées
  lore.ver++; const L = linesOf(c); if (!o || typeof o !== 'object') { lore.k = upTo(c, age); lore.j = []; return; }
  lore.k = Object.fromEntries(L.map(l => [l.id, Math.min(l.lv.filter(v => v[0] <= age).length, Math.max(0, Math.floor(+o.k?.[l.id]) || 0))]).filter(q => q[1])); lore.j = (Array.isArray(o.j) ? o.j : []).filter(q => { const l = L.find(l => l.id === q?.[0]); return l && l.lv[level(l)]?.[0] <= age; }).slice(0, 6).map(q => [q[0], Math.max(0, Math.min(99, +q[1] || 0))]);
}
export const keep = () => ({ k: { ...lore.k }, j: lore.j.map(q => [q[0], +q[1].toFixed(1)]) });
export const time = (l, s) => WAIT[l.lv[level(l)][0]] * (mine(s).learn || 1);
export const price = (l, s) => { const a = l.lv[level(l)][0], f = PRICE[a] * (mine(s).learn || 1); return l.c.map((v, i) => (i === 3 && !a ? 0 : Math.round(v * f / 5) * 5)); };
export const running = (at, c) => lore.j.filter(q => { const l = linesOf(c).find(x => x.id === q[0]); return l && sites(l) === at; }).length;
export function start(l, s) { lore.j.push([l.id, time(l, s)]); }
export function study(dt, c) { // renvoie les technologies qui viennent d'aboutir
  if (!lore.j.length) return []; const out = []; for (const q of lore.j) { q[1] -= dt; if (q[1] <= 0) { const l = linesOf(c).find(l => l.id === q[0]); if (l && l.lv[level(l)]) { out.push([l, l.lv[level(l)][1]]); lore.k[l.id] = level(l) + 1; } } } lore.j = lore.j.filter(q => q[1] > 0); if (out.length) lore.ver++; return out;
}

/* ---------- effets : les dons du peuple, multipliés par ses technologies ---------- */
export function blend(c, age, k) {
  const G = structuredClone(age ? GIFT[c] || {} : {}), sum = {}; G.y ||= [1, 1, 1, 1]; G.y[3] ??= 1;
  for (const l of linesOf(c)) if (k[l.id]) for (const p in l.eff) sum[p] = (sum[p] || 0) + l.eff[p] * k[l.id];
  for (const p in sum) { const [a, b] = p.split('.'); if (b) { G[a] ||= {}; G[a][b] = (G[a][b] ?? 1) * (1 + sum[p]); } else G[a] = (G[a] ?? 1) * (1 + sum[p]); } return G;
}
let last = '', now = {}; const cache = {};
export function mine(s) { const key = `${s}/${lore.ver}`; if (key !== last) { last = key; now = blend(civOf(s), ageOf(s), lore.k); } return now; }
setLore(mine);
export const rival = (c, age) => (cache[`${c}/${age}`] ||= blend(c, age, upTo(c, age))); // un empire connaît ce qui se découvre aux époques passées

/* ---------- textes ---------- */
const STAT = { d: 'Attaque', hp: 'Résistance', v: 'Vitesse', r: 'Portée' }, Y = ['Bois', 'Nourriture', 'Pierre', 'Or'], pct = f => `${f > 0 ? '+' : '−'}${Math.round(Math.abs(f) * 100)} %`;
const WORD = { trade: 'Marchés et caravanes', cap: 'Réserves', fort: 'Solidité des bâtiments et force des tours', heal: 'Soins des escouades', mouth: 'Repas des villageois', learn: 'Prix et durée des recherches', train: 'Durée d’entraînement', loot: 'Butin' };
export function says(l, name) { // name(genre) : nom de la troupe à cette époque
  const G = new Map(); for (const [p, f] of Object.entries(l.eff)) { const [a, b] = p.split('.'), k = a === 'y' ? Y[b] : a === 'cost' ? `Prix : ${name(b).toLowerCase()}` : b ? STAT[b] : WORD[a], key = b && a !== 'y' && a !== 'cost' ? `${k} ${pct(f)}` : ''; if (key) { if (!G.has(key)) G.set(key, []); G.get(key).push(name(a).toLowerCase()); } else G.set(`${k} ${pct(f)}`, null); }
  const who = [...new Set([...G.values()].filter(Boolean).map(v => v.join(' et ')))]; if (who.length === 1 && [...G.values()].every(Boolean)) return `${[...G.entries()].map(([k, v], i) => (i && v ? k.toLowerCase() : k)).join(', ')} (${who[0]})`; return [...G.entries()].map(([k, v], i) => { const t = i ? k[0].toLowerCase() + k.slice(1) : k; return v ? `${t} (${v.join(' et ')})` : t; }).join(', ');
}

/* ---------- l'école, à chaque époque ---------- */
const LOOK = { gaul: ['#e9dcc0', '#c9a55a', 'pente'], rome: ['#efe4cc', '#b9502f', 'colonnes'], egypt: ['#e3c792', '#1f7d74', 'plat'], greek: ['#f3efe4', '#3f7fc0', 'colonnes'], persia: ['#e0bf86', '#2f8f9a', 'dome'], india: ['#e8b98a', '#c8573a', 'dome'], china: ['#e6d8c0', '#3d6b52', 'courbe'], japan: ['#efe9dc', '#3c4654', 'courbe'], viking: ['#8a5f3a', '#5f4a34', 'pente'], native: ['#c99a68', '#9a5a38', 'plat'] };
const roofOn = (k, kind, x, y, z, w, d, c, h = 2) => {
  if (kind === 'plat') { k.box(x, y, z, w + 0.5, 0.35, d + 0.5, c); for (let i = -2; i < 3; i++) k.box(x + i * w / 5, y + 0.35, z + d / 2, w / 11, 0.35, 0.3, '#f0dfb8'); }
  else if (kind === 'dome') k.box(x, y, z, w + 0.4, 0.3, d + 0.4, '#f0e2c4').cyl(x, y + 0.3, z, Math.min(w, d) * 0.4, Math.min(w, d) * 0.42, 0.75, '#f0e2c4', { seg: 16 }).ball(x, y + 0.95, z, Math.min(w, d) * 0.36, c, { det: 2, sy: 1.05 }).cone(x, y + 0.85 + Math.min(w, d) * 0.36, z, 0.12, 0.8, '#e8c050', { seg: 6 });
  else if (kind === 'courbe') { for (const [s, t] of [[1.22, 0], [0.86, 0.75], [0.5, 1.35]]) k.box(x, y + t * h / 2, z, w * s, 0.32, d * s, c).box(x, y + t * h / 2 + 0.3, z, w * s * 0.8, 0.45 * h / 2, d * s * 0.8, c); k.box(x, y + h, z, w * 0.5, 0.25, 0.3, '#d9b24a'); for (const a of [-1, 1]) for (const b of [-1, 1]) k.beam([x + a * w * 0.58, y + 0.2, z + b * d * 0.58], [x + a * w * 0.68, y + 0.75, z + b * d * 0.68], 0.13, c, { r2: 0.05 }); }
  else k.quad([x - w / 2 - 0.4, y - 0.1, z + d / 2 + 0.5], [x + w / 2 + 0.4, y - 0.1, z + d / 2 + 0.5], [x + w / 2 + 0.4, y + h, z], [x - w / 2 - 0.4, y + h, z], c).quad([x + w / 2 + 0.4, y - 0.1, z - d / 2 - 0.5], [x - w / 2 - 0.4, y - 0.1, z - d / 2 - 0.5], [x - w / 2 - 0.4, y + h, z], [x + w / 2 + 0.4, y + h, z], c).tri([x - w / 2, y, z + d / 2], [x - w / 2, y + h - 0.2, z], [x - w / 2, y, z - d / 2], '#efe4cc').tri([x + w / 2, y, z - d / 2], [x + w / 2, y + h - 0.2, z], [x + w / 2, y, z + d / 2], '#efe4cc').beam([x - w / 2 - 0.4, y + h, z], [x + w / 2 + 0.4, y + h, z], 0.15, c);
};
const sphere = (k, x, y, z, r, c = '#d9a93a') => { for (const [rx, rz] of [[0, 0], [1.571, 0], [0.8, 0.6]]) { const P = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.283, p = [Math.cos(a) * r, Math.sin(a) * r, 0], q = [p[0] * Math.cos(rz) - p[1] * Math.sin(rz), p[0] * Math.sin(rz) + p[1] * Math.cos(rz), 0]; P.push([x + q[0], y + q[1] * Math.cos(rx), z + q[1] * Math.sin(rx)]); } for (let i = 0; i < 12; i++) k.beam(P[i], P[i + 1], 0.05, c); } k.ball(x, y, z, r * 0.3, '#3f7fc0', { det: 1 }).cyl(x, y - r - 1, z, 0.12, 0.3, 1, '#8a7a60'); };
const windows = (k, x, y, z, w, n, c = '#f2d79a', h = 1.1) => { for (let i = 0; i < n; i++) k.box(x - w / 2 + (i + 0.5) * w / n, y, z, w / n * 0.5, h, 0.1, c, { glow: 1 }); };
const bench = (k, x, z, c = '#94683f') => k.box(x, 0, z, 1.7, 0.42, 0.45, c);
function draw(k, civ, a) {
  const [wall, roof, kind] = LOOK[civ] || LOOK.rome, team = TEAM[civ] || roof, posts = kind === 'colonnes' ? '#f6f1e4' : kind === 'plat' || kind === 'dome' ? wall : '#7a4a2e'; k.box(0, 0, -0.4, 13.2, 0.3, 9.4, a > 3 ? '#b9b4aa' : '#d3c6a8');
  if (a < 2) { // salle, portique et cour où l'on enseigne
    k.box(0, 0.3, -2.2, 11, 3, 4.6, wall).box(0, 0.3, 0.12, 1.6, 2.2, 0.1, '#4a3222'); windows(k, -3.4, 1.4, 0.12, 3.6, 2); windows(k, 3.4, 1.4, 0.12, 3.6, 2); for (let i = 0; i < 6; i++) k.cyl(-5 + i * 2, 0.3, 1.7, 0.22, 0.27, 2.75, posts, { seg: 8 }).box(-5 + i * 2, 3.05, 1.7, 0.6, 0.2, 0.6, posts); k.box(0, 3.2, 1.7, 11.4, 0.3, 0.7, kind === 'colonnes' ? '#f6f1e4' : roof); roofOn(k, kind === 'colonnes' ? 'pente' : kind, 0, 3.45, -0.6, 11, 5.4, roof, 2.1);
  } else if (a < 4) { // cour, galeries et tour d'observation
    k.box(0.8, 0.3, -2.7, 8.6, a > 2 ? 4.6 : 3.8, 3.6, wall).box(4.4, 0.3, 1, 2.8, 3, 4.2, wall); const h = a > 2 ? 4.9 : 4.1; roofOn(k, kind === 'colonnes' ? 'pente' : kind, 0.8, h, -2.7, 8.6, 3.6, roof, 2); roofOn(k, 'pente', 4.4, 3.3, 1, 2.9, 4.2, roof, 1.1); windows(k, 0, 1.3, -0.85, 5.6, 4); if (a > 2) windows(k, 0, 3.2, -0.85, 5.6, 4);
    k.box(-4.9, 0.3, -2.6, 2.8, 7.2, 2.8, wall).box(-4.9, 7.5, -2.6, 3.2, 0.3, 3.2, kind === 'colonnes' ? '#f6f1e4' : roof); windows(k, -4.9, 5.3, -1.15, 2.4, 2, '#f2d79a', 1.3); windows(k, -4.9, 2.4, -1.15, 2.4, 1); if (a > 2) k.box(-4.9, 7.8, -2.6, 1.6, 0.5, 1.6, wall), sphere(k, -4.9, 10.1, -2.6, 0.95); else roofOn(k, kind === 'pente' || kind === 'colonnes' ? 'courbe' : kind, -4.9, 7.8, -2.6, 2.5, 2.5, roof, 1.7);
    for (let i = 0; i < 5; i++) k.cyl(-2.7 + i * 1.35, 0.3, 0.6, 0.14, 0.17, 2.1, posts, { seg: 7 }); k.box(0, 2.4, 0.2, 6, 0.25, 1.5, roof);
  } else if (a === 4) { // grande façade, horloge et coupole
    k.box(0, 0.3, -2, 12, 5.4, 5, '#c9a183').box(0, 5.7, -2, 12.4, 0.3, 5.4, '#efe6d2').box(0, 0.3, 0.8, 4, 6.4, 1.2, '#efe6d2'); for (const y of [1.2, 3.7]) { windows(k, -4, y, 0.55, 3.8, 3, '#f2d79a', 1.5); windows(k, 4, y, 0.55, 3.8, 3, '#f2d79a', 1.5); } for (const x of [-1.6, -0.6, 0.6, 1.6]) k.cyl(x, 0.6, 1.7, 0.2, 0.24, 4.4, '#f6f1e4', { seg: 9 }); k.box(0, 5, 1.6, 4.2, 0.4, 1, '#f6f1e4').tri([-2.1, 5.4, 2.1], [2.1, 5.4, 2.1], [0, 6.7, 2.1], '#efe6d2').box(0, 6, -2, 3.2, 1.6, 3.2, '#efe6d2').ball(0, 7.6, -2, 1.7, roof, { det: 2 }).cyl(0, 9.1, -2, 0.3, 0.4, 0.9, '#efe6d2').cone(0, 10, -2, 0.4, 0.8, roof).cyl(0, 6.8, -0.36, 0.55, 0.55, 0.1, '#fdf8ea', { rx: 1.571, seg: 16, glow: 1 }); for (const s of [-1, 1]) k.box(s * 5, 6, -2, 1.4, 0.7, 4.4, roof);
  } else { // campus de verre et observatoire
    k.box(-1.4, 0.3, -2.2, 8.6, 5.6, 4.4, '#cfe3ea').box(-1.4, 5.9, -2.2, 9, 0.35, 4.8, '#f4f5f5'); for (let y = 0; y < 3; y++) { k.box(-1.4, 0.5 + y * 1.85, 0.05, 8.4, 1.3, 0.12, '#8fc4d8', { glow: 0.7 }).box(-1.4, 1.95 + y * 1.85, 0.12, 8.8, 0.22, 0.3, '#f4f5f5'); } k.box(-1.4, 6.25, -2.2, 3.4, 0.3, 2.4, '#33465a'); for (const x of [-4.4, 1.4]) k.box(x, 6.3, -2.2, 1.8, 0.1, 2.6, '#2a4a78', { rx: 0.3 });
    k.cyl(4.7, 0.3, -1.8, 1.9, 1.9, 3.4, '#f4f5f5', { seg: 18 }).ball(4.7, 3.7, -1.8, 1.9, '#e6eaec', { det: 2 }).box(4.7, 4, -0.6, 0.6, 1.9, 1.5, '#2c3540', { rx: -0.6 }).box(4.7, 0.3, 0.1, 1, 2, 0.3, '#8fc4d8', { glow: 1 }).box(-1.4, 0.3, 0.5, 2, 2.2, 0.9, team);
  }
  if (a < 4) { bench(k, -3, 3.2); bench(k, -0.8, 3.2); bench(k, -3, 4); k.cyl(2.4, 0.3, 3.4, 0.5, 0.6, 0.8, '#d8ccb4', { seg: 10 }).cyl(2.4, 1.1, 3.4, 0.62, 0.62, 0.1, '#efe6d2', { seg: 14 }).tri([2.4, 1.2, 3.1], [2.4, 1.2, 3.8], [2.4, 1.75, 3.1], '#b58a3a').tri([2.4, 1.2, 3.8], [2.4, 1.2, 3.1], [2.4, 1.75, 3.1], '#b58a3a'); } else for (const [x, z] of [[-4.6, 3.2], [3.4, 3.2]]) k.box(x, 0.3, z, 2.4, 0.4, 1, '#d8d2c6').ball(x - 0.5, 0.95, z, 0.55, '#5f9a45', { det: 1 }).ball(x + 0.5, 0.9, z, 0.5, '#6fae4e', { det: 1 });
  k.beam([-6, 0.3, 3.4], [-6, 4.4, 3.4], 0.07, '#5a3f2a').quad([-6, 3.2, 3.4], [-4.8, 3.2, 3.4], [-4.8, 4.2, 3.4], [-6, 4.2, 3.4], team).quad([-4.8, 3.2, 3.4], [-6, 3.2, 3.4], [-6, 4.2, 3.4], [-4.8, 4.2, 3.4], team);
}
const NAME = ['École', 'École', 'Université', 'Académie', 'Faculté des sciences', 'Centre de recherche'], TEXT = 'On y étudie les récoltes, le commerce, les bâtiments et la médecine';
export const schoolDef = (civ, a) => [k => draw(k, civ, a), NAME[a], `${TEXT}.`];
