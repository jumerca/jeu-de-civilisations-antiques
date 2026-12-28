// Difficulté de la partie : mêmes chiffres pour les règles et pour les textes de l'accueil.
import { ageOf } from './ages.js';
// peace : trêve en minutes · war : minutes entre deux attaques · pace : vitesse des empires · host : taille de leurs armées · levy : secondes par escouade
// wall : époque où les empires se murent · y : récoltes · pass : prix d'un changement d'époque · foe : force des rivaux · first, gap : attente avant les raids · loot : part volée
export const LEVELS = {
  facile: { name: 'Facile', s: [160, 160, 100], fill: 0.9, y: 1.25, pass: 0.8, foe: 0.8, first: 480, gap: [420, 240], loot: 0.05, peace: 22, war: 9, pace: 0.75, host: 0.75, levy: 120, wall: 3 },
  normal: { name: 'Normale', s: [90, 90, 50], fill: 0.6, y: 1, pass: 1, foe: 1, first: 300, gap: [300, 180], loot: 0.1, peace: 15, war: 6.5, pace: 1, host: 1, levy: 80, wall: 2 },
  difficile: { name: 'Difficile', s: [70, 70, 40], fill: 0.4, y: 0.9, pass: 1.15, foe: 1.25, first: 200, gap: [180, 120], loot: 0.2, peace: 10, war: 4.5, pace: 1.2, host: 1.35, levy: 55, wall: 1 },
};
export const rule = { id: 'normal', ...LEVELS.normal };
export const setRule = id => Object.assign(rule, { id: Object.hasOwn(LEVELS, id) ? id : 'normal' }, LEVELS[Object.hasOwn(LEVELS, id) ? id : 'normal']);
const pct = f => `${f > 1 ? '+' : '−'}${Math.abs(Math.round((f - 1) * 100))} %`;
export const about = id => { const L = LEVELS[id]; return id === 'normal' ? 'L’équilibre prévu : récoltes, rivaux et raids au rythme normal. Première attaque d’un empire après un quart d’heure environ.' : `Récoltes ${pct(L.y)}, changements d’époque ${pct(L.pass)}, rivaux ${pct(L.foe)}. Les raids sont ${L.first > 300 ? 'plus rares' : 'plus fréquents'} et volent ${Math.round(L.loot * 100)} % des réserves. Première attaque d’un empire après ${L.peace} minutes environ.`; };
// réserves de départ selon l'époque ; cap : ce que les greniers contiennent sans rien bâtir
export const stockAt = (id, s, cap) => (ageOf(s) ? [1, 1, 0.8, 0.5].map(k => Math.round(cap * LEVELS[id].fill * k / 10) * 10) : [...LEVELS[id].s]);
