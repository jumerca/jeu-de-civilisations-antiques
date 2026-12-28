// Économie : bois, nourriture, pierre, or, villageois et marché. Que des calculs, aucun affichage.
import { ageOf, civOf } from './ages.js';
import { gift, part } from './gifts.js';
import { rule } from './rules.js';
export const RES = ['bois', 'nourriture', 'pierre', 'or'];
export const JOBS = ['bois', 'champ', 'pierre', 'mine']; // le bâtiment où travaille chaque métier
export const word = (i, n) => RES[i] + (i === 2 && n > 1 ? 's' : '');
// coût [bois, nourriture, pierre, or] : préhistoire, puis Antiquité
export const COST = {
  maison: [[25, 0, 0], [30, 0, 15]], bois: [[15, 0, 0], [30, 0, 10]], champ: [[20, 0, 0], [30, 0, 5]], pierre: [[25, 0, 0], [40, 0, 0]], mine: [[40, 0, 10], [60, 0, 20]], savoir: [[40, 0, 20], [80, 30, 50]], grenier: [[35, 0, 10], [50, 0, 30]], chef: [[50, 30, 20], [80, 60, 80]], place: [[20, 10, 10], [30, 20, 50]],
  caserne: [[40, 20, 10], [70, 50, 60]], pied: [[20, 30, 0], [30, 50, 10]], tir: [[35, 20, 0], [50, 40, 0]], monte: [[40, 50, 0], [40, 75, 0, 25]], siege: [[90, 30, 40], [110, 40, 30, 40]],
  sacre: [[40, 30, 50], [70, 60, 120]], marche: [[30, 20, 0], [60, 40, 40]], atelier: [[30, 0, 20], [60, 20, 40]], fete: [[30, 40, 0], [50, 80, 50]], tour: [[30, 0, 15], [50, 0, 50]], grand: [[120, 100, 80], [250, 250, 350, 120]], villageois: [[0, 15, 0], [0, 25, 0]],
};
const GUNS = { pied: 10, tir: 20 }; // les armes à feu se paient aussi en or
export const EFFECT = {
  caserne: 'Forme et soigne 4 escouades', maison: 'Place pour 4 villageois', chef: 'Place pour 8 villageois', grenier: 'Agrandit les réserves', savoir: 'Ouvre les technologies de paix', place: 'Toutes les récoltes +5 %', sacre: 'Toutes les récoltes +10 %', marche: 'Échange les ressources et envoie des caravanes', atelier: 'Bois et pierre +15 %', fete: 'Nourriture +10 %', tour: 'Un peu plus de réserves', grand: 'Toutes les récoltes +30 %',
};
export const HAND = 3, WAGE = [16 / 3, 6, 4, 3.4]; const GLEAN = 0.25, PRICE = [1, 1, 1.5, 2.2, 3.2, 4.6], GAIN = [1, 1.5, 2.2, 3.2, 4.7, 6.8], CAP = [[200, 150], [350, 250], [500, 350], [700, 500], [1000, 750], [1500, 1100]];
export const gain = s => GAIN[ageOf(s)], room = s => Math.round(CAP[ageOf(s)][0] * (gift(s, civOf(s)).cap || 1));
// v : villageois · j : combien par métier · q : en formation · left : secondes avant le prochain · loop : former sans arrêt · m : cours du marché
export const START = () => ({ s: [90, 90, 50, 0], free: false, top: false, v: 6, j: [2, 3, 1, 0], q: 0, left: 0, loop: false, m: [1, 1, 1] });
export const cost = (id, s) => { const a = ageOf(s), f = part(gift(s), id), more = a > 2 && GUNS[id]; const c = a < 2 ? COST[id][a] : COST[id][1], full = [0, 1, 2, 3].map(i => (i === 3 && more) || c[i] || 0); return a < 2 && f === 1 ? full : full.map(v => Math.round(v * f * PRICE[a] / 5) * 5); };
export const effect = (id, s) => { const g = gift(s); return id === 'sacre' && g.sacre ? 'Toutes les récoltes +15 %' : id === 'fete' && g.fete ? 'Nourriture +20 %' : id === 'marche' && !ageOf(s) ? 'Rapporte un peu de tout' : id === 'tour' && g.tower ? 'Tire loin et fort, un peu plus de réserves' : EFFECT[id]; };
export const roadCost = (len, wet, s, f = gift(s).road || 1) => (ageOf(s) ? [Math.round(wet * 0.6 * PRICE[ageOf(s)] * f), 0, Math.round(len * 0.1 * PRICE[ageOf(s)] * f)] : [Math.round(len * 0.08 + wet * 0.6), 0, 0]);
const PASS = [[150, 150, 100, 0], [400, 350, 300, 100], [700, 550, 500, 220], [1100, 850, 800, 400], [1700, 1200, 1300, 650]]; // pour quitter chaque époque
export const pass = s => PASS[ageOf(s)]?.map(v => Math.round(v * (gift(s).pass || 1) * rule.pass / 5) * 5);
export const places = list => 8 + list.reduce((a, b) => a + b.home, 0); // combien de villageois la cité peut loger

// par minute. Chaque bâtiment de récolte emploie trois villageois ; les autres glanent autour du village, bien moins vite.
export function rates(state, list, eco, war = { n: 0, posts: 0 }) {
  const A = ageOf(state), L = A > 0, G = gift(state), k = GAIN[A] / 1.5, mult = GAIN[A], count = {}; for (const b of list) count[b.id] = (count[b.id] || 0) + 1; const c = (id, m) => Math.min(m, count[id] || 0);
  const crew = list.map(() => 0), posts = [0, 0, 0, 0], work = JOBS.map((id, i) => { let left = eco.j[i], sum = 0; if (count[id]) for (const [b, n] of list.map((b, n) => [b, n]).filter(([b]) => b.id === id).sort((a, b) => b[0].y - a[0].y)) { const h = Math.min(HAND, left); posts[i] += HAND; crew[n] = h; left -= h; sum += h * b.y; } return (sum + (i < 3 ? left * GLEAN : 0)) * WAGE[i] * mult; });
  const all = 1 + 0.05 * c('place', 4) + 0.1 * (G.sacre || 1) * c('sacre', 3) + 0.3 * c('grand', 2) + 0.04 * war.posts, tool = 0.15 * c('atelier', 3), extra = [tool, 0.1 * (G.fete || 1) * c('fete', 3), tool, 0], base = L ? [9 * k, 14 * k, 7 * k, 0] : [9, 13, 5, 0], m = 4 * mult * (G.marche || 1) * (G.trade || 1) * (count.marche || 0); let hungry = false;
  const r = work.map((w, i) => (base[i] + w * (all + extra[i]) + (i < 3 ? m : L ? m * 0.4 : 0)) * (G.y?.[i] ?? 1) * rule.y); r[3] += (war.gold || 0) * mult * (G.marche ? 1.3 : 1) * (G.trade || 1) * rule.y; r[1] -= (eco.v * 0.3 * (G.mouth || 1) + war.n * 2.5) * (L ? k : 1);
  if (r[1] < 0 && eco.s[1] <= 0) { hungry = true; r[0] *= 0.5; r[2] *= 0.5; r[3] *= 0.5; }
  return { r, cap: Math.round((CAP[A][0] + c('grenier', 1e9) * CAP[A][1] + c('tour', 1e9) * Math.round(40 * (L ? k : 1))) * (G.cap || 1)), max: places(list), posts, crew, lazy: Math.max(0, eco.v - eco.j.reduce((a, b) => a + b, 0)), hungry };
}
export function grow(eco, R, min) { for (let i = 0; i < 4; i++) { const v = eco.s[i], g = R.r[i] * min; eco.s[i] = g > 0 ? Math.max(v, Math.min(R.cap, v + g)) : Math.max(0, v + g); } }
export const lack = (eco, c) => (eco.free ? '' : c.map((v, i) => (v > Math.floor(eco.s[i]) ? `${v - Math.floor(eco.s[i])} ${word(i, v - Math.floor(eco.s[i]))}` : '')).filter(Boolean).join(', '));
export const pay = (eco, c, k = 1) => { if (!eco.free) c.forEach((v, i) => { eco.s[i] = Math.max(0, eco.s[i] - v * k); }); };

/* ---------- villageois ---------- */
const WANT = [1, 1.4, 0.7, 0.6], busy = eco => eco.j.reduce((a, b) => a + b, 0);
export function steady(eco, posts) { // jamais plus de bras que de villageois, ni plus de mineurs que de places à la mine
  eco.v = Math.max(3, Math.floor(eco.v) || 3); eco.j = [0, 1, 2, 3].map(i => Math.max(0, Math.floor(eco.j[i]) || 0)); eco.j[3] = Math.min(eco.j[3], posts[3]); let n = busy(eco) - eco.v; while (n-- > 0) eco.j[eco.j.indexOf(Math.max(...eco.j))]--;
}
export function settle(eco, posts, need = false) { // place un villageois libre là où il manque des bras
  if (busy(eco) >= eco.v) return false; const J = eco.j, pick = L => L.reduce((a, b) => (J[b] / WANT[b] < J[a] / WANT[a] ? b : a)), open = [0, 1, 2, 3].filter(i => J[i] < posts[i]); J[need ? 1 : pick(open.length ? open : [0, 1, 2])]++; return true;
}
export function spread(state, list, eco, war) { // répartit tout le monde, en nourrissant d'abord la cité
  eco.j = [0, 0, 0, 0]; const { posts } = rates(state, list, eco, war); while (settle(eco, posts)); for (let i = 0; i < eco.v && rates(state, list, eco, war).r[1] < 0; i++) { const o = [0, 2, 3].reduce((a, b) => (eco.j[b] > eco.j[a] ? b : a)); if (!eco.j[o]) break; eco.j[o]--; eco.j[1]++; }
}
export function assign(eco, i, up, posts) { // un villageois de plus ou de moins à un métier ; à court de bras, on en prend au métier le plus fourni
  if (!up) { if (!eco.j[i]) return false; eco.j[i]--; return true; } if (i === 3 && eco.j[3] >= posts[3]) return false;
  if (busy(eco) >= eco.v) { const o = [0, 1, 2, 3].filter(k => k !== i).reduce((a, b) => (eco.j[b] > eco.j[a] ? b : a)); if (!eco.j[o]) return false; eco.j[o]--; } eco.j[i]++; return true;
}
export const TERM = towns => 10 / Math.min(5, Math.max(1, towns)); // secondes par villageois : chaque ville en forme
export function train(eco, dt, max, towns, price) { // renvoie combien de villageois viennent de naître
  if (eco.loop && !eco.q && eco.v < max && (eco.free || eco.s[1] >= price[1] * 2)) { pay(eco, price); eco.q = 1; } if (!eco.q) { eco.left = 0; return 0; } let n = 0; if (!eco.left) eco.left = TERM(towns);
  for (eco.left -= dt; eco.left <= 0 && eco.q; eco.left += TERM(towns)) { if (eco.v >= max) { eco.left = 0.5; break; } eco.q--; eco.v++; n++; } if (!eco.q) eco.left = 0; return n;
}

/* ---------- marché : tout s'échange contre de l'or, et les prix bougent ---------- */
const LOT = [50, 50, 100, 150, 200, 300], WORTH = [0.7, 0.7, 0.9]; export const lot = s => LOT[ageOf(s)];
export const quote = (eco, i, sell, s) => Math.max(1, Math.round(lot(s) * WORTH[i] * eco.m[i] * (gift(s).marche ? (sell ? 0.85 : 1.15) : sell ? 0.72 : 1.3)));
export function deal(eco, i, sell, s, cap) { const n = lot(s), g = quote(eco, i, sell, s); if (sell ? eco.s[i] < n || eco.s[3] >= cap : eco.s[3] < g || eco.s[i] >= cap) return false; eco.s[i] = sell ? eco.s[i] - n : Math.min(cap, eco.s[i] + n); eco.s[3] = sell ? Math.min(cap, eco.s[3] + g) : eco.s[3] - g; eco.m[i] = Math.min(2.5, Math.max(0.35, eco.m[i] * (sell ? 0.94 : 1.07))); return true; }
export const calm = (eco, dt) => { for (let i = 0; i < 3; i++) eco.m[i] += (1 - eco.m[i]) * (1 - Math.exp(-dt / 160)); };
