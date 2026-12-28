// Ce qui distingue chaque peuple. Les règles et les textes affichés lisent les mêmes chiffres. Rien ne joue avant l'Antiquité.
import { ageOf, civOf } from './ages.js';
// y : bois, nourriture, pierre · cost : prix par construction ou troupe · pied, tir, monte : pv, dégâts, vitesse, portée
export const GIFT = {
  gaul: { sum: 'Forestiers, forgerons et bons vivants', y: [1.2, 1, 1], pied: { d: 1.2 }, fete: 2, tir: { d: 0.9 } },
  rome: { sum: 'Légions endurantes et grands routiers', pied: { hp: 1.25 }, train: 0.6, road: 0.5, monte: { d: 0.9 } },
  egypt: { sum: 'Maîtres de la pierre et des chars', y: [1, 1, 1.25], cost: { grand: 0.7 }, monte: { v: 1.15, d: 1.1 }, pied: { hp: 0.9 } },
  greek: { sum: 'Savants, bâtisseurs de temples', pass: 0.85, sacre: 1.5, pied: { hp: 1.1 }, y: [1, 1, 0.9] },
  persia: { sum: 'Marchands et archers redoutés', marche: 2, tir: { r: 1.15, d: 1.05 }, cap: 1.1, pied: { d: 0.9 } },
  india: { sum: 'Éléphants de guerre et terres fertiles', y: [1, 1.15, 1], monte: { hp: 1.15, v: 0.8 } },
  china: { sum: 'Tours puissantes, grands murs et réserves', tower: 2, wall: 0.6, cap: 1.25, y: [1, 1.1, 1], cost: { pied: 1.1, tir: 1.1, monte: 1.1, siege: 1.1 } },
  japan: { sum: 'Guerriers d’élite, lieux sacrés', pied: { d: 1.25 }, xp: 2, cost: { place: 0.7, sacre: 0.7 }, y: [1, 1, 0.85] },
  viking: { sum: 'Pillards rapides que l’eau n’arrête pas', loot: 1.5, ford: 1, pied: { v: 1.25, d: 1.1 }, y: [1, 0.9, 1] },
  native: { sum: 'Cueilleurs, chasseurs et archers agiles', hand: 2, tir: { r: 1.2, v: 1.15 }, y: [1.1, 1, 0.85] },
};
const NONE = {}, YES = ['Bois', 'Nourriture', 'Pierre', 'Or'], STAT = { hp: 'résistance', d: 'attaque', v: 'vitesse', r: 'portée' };
let own = null; export const setLore = f => { own = f; }; // sans peuple précisé : le joueur, avec ses technologies
export const gift = (s, c) => (c === undefined && own ? own(s) : (ageOf(s) && GIFT[c ?? civOf(s)]) || NONE);
export const part = (g, id) => g.cost?.[id] ?? 1;
const pct = f => `${f > 1 ? '+' : '−'}${Math.abs(Math.round((f - 1) * 100))} %`;
// force d'une troupe en quelques mots : « résistance +20 %, vitesse −10 % »
export const skill = (c, kind, g = GIFT[c]) => Object.entries(g?.[kind] || {}).filter(([, f]) => Math.abs(f - 1) > 0.004).map(([k, f]) => `${STAT[k]} ${pct(f)}`).join(', ');
// toutes les forces d'un peuple, les points faibles à la fin : [texte, favorable]
export function traits(c, name) {
  const g = GIFT[c], L = [], add = (t, ok = true) => L.push([t, ok]);
  g.y?.forEach((f, i) => { if (f !== 1) add(`${YES[i]} ${pct(f)}`, f > 1); });
  for (const k of ['pied', 'tir', 'monte']) for (const up of [true, false]) { const t = Object.entries(g[k] || {}).filter(([, f]) => f > 1 === up).map(([q, f]) => `${STAT[q]} ${pct(f)}`).join(', '); if (t) add(`${name(k)} : ${t}`, up); }
  if (g.cost?.pied) add(`Troupes ${pct(g.cost.pied).slice(1)} plus chères`, false); if (g.cost?.grand) add(`Merveille ${pct(g.cost.grand).slice(1)} moins chère`); if (g.cost?.sacre) add(`Places et lieux sacrés ${pct(g.cost.sacre).slice(1)} moins chers`);
  if (g.road) add('Routes et ponts à moitié prix'); if (g.train) add(`Entraînement ${pct(g.train).slice(1)} plus court`); if (g.pass) add(`Changer d’époque coûte ${pct(g.pass).slice(1)} moins cher`); if (g.sacre) add('Lieux sacrés plus rentables : récoltes +15 % au lieu de +10 %');
  if (g.marche) add('Les marchés rapportent le double, avec de meilleurs prix et des caravanes +30 %'); if (g.fete) add('Les fêtes donnent nourriture +20 % au lieu de +10 %'); if (g.cap) add(`Réserves ${pct(g.cap)}`); if (g.tower) add('Tours deux fois plus fortes, et qui tirent plus loin'); if (g.wall) add(`Remparts ${pct(g.wall).slice(1)} moins chers`);
  if (g.xp) add('Les escouades gagnent leurs étoiles deux fois plus vite'); if (g.loot) add(`Butin des camps ${pct(g.loot)}`); if (g.ford) add('Les troupes traversent l’eau sans ralentir'); if (g.hand) add('Récolte à la main doublée');
  return [...L.filter(t => t[1]), ...L.filter(t => !t[1])];
}
