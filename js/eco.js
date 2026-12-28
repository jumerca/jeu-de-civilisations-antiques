// Économie : bois, nourriture, pierre. Que des calculs, aucun affichage.
import { ageOf } from './ages.js';
import { gift, part } from './gifts.js';
import { rule } from './rules.js';
export const RES = ['bois', 'nourriture', 'pierre'];
export const word = (i, n) => RES[i] + (i === 2 && n > 1 ? 's' : '');
// coût [bois, nourriture, pierre] : préhistoire, puis Antiquité
export const COST = {
  maison: [[25, 0, 0], [30, 0, 15]], bois: [[15, 0, 0], [30, 0, 10]], champ: [[20, 0, 0], [30, 0, 5]], pierre: [[25, 0, 0], [40, 0, 0]], grenier: [[35, 0, 10], [50, 0, 30]], chef: [[50, 30, 20], [80, 60, 80]], place: [[20, 10, 10], [30, 20, 50]],
  caserne: [[40, 20, 10], [70, 50, 60]], pied: [[20, 30, 0], [30, 50, 10]], tir: [[35, 20, 0], [50, 40, 0]], monte: [[40, 50, 0], [40, 90, 20]], siege: [[90, 30, 40], [110, 40, 50]],
  sacre: [[40, 30, 50], [70, 60, 120]], marche: [[30, 20, 0], [60, 40, 40]], atelier: [[30, 0, 20], [60, 20, 40]], fete: [[30, 40, 0], [50, 80, 50]], tour: [[30, 0, 15], [50, 0, 50]], grand: [[120, 100, 80], [250, 250, 350]],
};
export const EFFECT = {
  caserne: 'Forme et soigne 4 escouades', maison: 'Loge 4 travailleurs', chef: 'Loge 8 travailleurs', grenier: 'Agrandit les réserves', place: 'Toutes les récoltes +5 %', sacre: 'Toutes les récoltes +10 %', marche: 'Rapporte un peu de tout', atelier: 'Bois et pierre +15 %', fete: 'Nourriture +10 %', tour: 'Un peu plus de réserves', grand: 'Toutes les récoltes +30 %',
};
const HAND = 3, PRICE = [1, 1, 1.5, 2.2, 3.2, 4.6], GAIN = [1, 1.5, 2.2, 3.2, 4.7, 6.8], CAP = [[200, 150], [350, 250], [500, 350], [700, 500], [1000, 750], [1500, 1100]];
export const gain = s => GAIN[ageOf(s)], room = s => Math.round(CAP[ageOf(s)][0] * (gift(s).cap || 1));
export const START = () => ({ s: [90, 90, 50], free: false, top: false });
export const cost = (id, s) => { const a = ageOf(s), f = part(gift(s), id); return a < 2 && f === 1 ? COST[id][a] : COST[id][1].map(v => Math.round(v * f * PRICE[a] / 5) * 5); };
export const effect = (id, s) => { const g = gift(s); return id === 'sacre' && g.sacre ? 'Toutes les récoltes +15 %' : id === 'fete' && g.fete ? 'Nourriture +20 %' : id === 'marche' && g.marche ? 'Rapporte beaucoup de tout' : id === 'tour' && g.tower ? 'Tire loin et fort, un peu plus de réserves' : EFFECT[id]; };
export const roadCost = (len, wet, s, f = gift(s).road || 1) => (ageOf(s) ? [Math.round(wet * 0.6 * PRICE[ageOf(s)] * f), 0, Math.round(len * 0.1 * PRICE[ageOf(s)] * f)] : [Math.round(len * 0.08 + wet * 0.6), 0, 0]);
const PASS = [[150, 150, 100], [400, 350, 300], [700, 550, 500], [1100, 850, 800], [1700, 1200, 1300]]; // pour quitter chaque époque
export const pass = s => PASS[ageOf(s)]?.map(v => Math.round(v * (gift(s).pass || 1) * rule.pass / 5) * 5);
export function rates(state, list, eco, war = { n: 0, posts: 0 }) { // par minute
  const A = ageOf(state), L = A > 0, G = gift(state), Y = G.y || [1, 1, 1], k = GAIN[A] / 1.5, n = id => list.filter(b => b.id === id), c = (id, m) => Math.min(m, n(id).length), mult = GAIN[A], people = list.reduce((a, b) => a + b.home, 0), work = [...n('bois'), ...n('champ'), ...n('pierre')], hands = 8 + people, need = work.length * HAND, eff = Math.min(1, hands / Math.max(1, need));
  const all = 1 + 0.05 * c('place', 4) + 0.1 * (G.sacre || 1) * c('sacre', 3) + 0.3 * c('grand', 2) + 0.04 * war.posts, tool = 0.15 * c('atelier', 3), sum = id => n(id).reduce((a, b) => a + b.y, 0) * mult * eff, m = 4 * mult * (G.marche || 1) * n('marche').length; let hungry = false;
  const r = [(L ? 12 * k : 6) + sum('bois') * 16 * (all + tool) + m, (L ? 16 * k : 8) + sum('champ') * 18 * (all + 0.1 * (G.fete || 1) * c('fete', 3)) + m, (L ? 10 * k : 4) + sum('pierre') * 12 * (all + tool) + m].map((v, i) => v * Y[i] * rule.y); r[1] -= (people * 0.4 + war.n * 2.5) * (L ? k : 1);
  if (r[1] < 0 && eco.s[1] <= 0) { hungry = true; r[0] *= 0.5; r[2] *= 0.5; }
  return { r, cap: Math.round((CAP[A][0] + n('grenier').length * CAP[A][1] + n('tour').length * Math.round(40 * (L ? k : 1))) * (G.cap || 1)), hands, need, eff, hungry };
}
export function grow(eco, R, min) { for (let i = 0; i < 3; i++) { const v = eco.s[i], g = R.r[i] * min; eco.s[i] = g > 0 ? Math.max(v, Math.min(R.cap, v + g)) : Math.max(0, v + g); } }
export const lack = (eco, c) => (eco.free ? '' : c.map((v, i) => (v > Math.floor(eco.s[i]) ? `${v - Math.floor(eco.s[i])} ${word(i, v - Math.floor(eco.s[i]))}` : '')).filter(Boolean).join(', '));
export const pay = (eco, c, k = 1) => { if (!eco.free) c.forEach((v, i) => { eco.s[i] = Math.max(0, eco.s[i] - v * k); }); };
