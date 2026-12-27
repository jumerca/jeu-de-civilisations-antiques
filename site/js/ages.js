import { LAND, NEW } from './lands.js';
// La chronologie : dix peuples, six époques. Un état = 'pre', puis 'gaul', 'gaul2'… 'gaul5'.
export const CIVS = ['gaul', 'rome', 'egypt', 'greek', 'persia', ...NEW], LAST = 5;
// peuple dont on reprend les formes communes (halles, usines, quais…) ; terres sèches
export const kin = c => ({ greek: 'rome', persia: 'egypt' }[c] || LAND[c]?.kin || c), arid = c => c === 'egypt' || c === 'persia';
export const civOf = s => (s === 'pre' ? null : s.replace(/\d/, '')), ageOf = s => (s === 'pre' ? 0 : +(s.match(/\d/)?.[0] || 1)), stateOf = (c, a) => (a ? c + (a > 1 ? a : '') : 'pre');
export const STATES = ['pre', ...CIVS.flatMap(c => [1, 2, 3, 4, 5].map(a => stateOf(c, a)))];
export const bitOf = s => (s === 'pre' ? 1 : ageOf(s) > 1 ? (arid(civOf(s)) ? 32 : 16) : arid(s) ? 8 : kin(s) === 'gaul' ? 2 : 4);
const EPOCH = ['Préhistoire', 'Antiquité', 'Moyen Âge', 'Renaissance', 'Ère industrielle', 'Aujourd’hui'], TO = ['à la Préhistoire', 'à l’Antiquité', 'au Moyen Âge', 'à la Renaissance', 'à l’Ère industrielle', 'au monde d’aujourd’hui'];
const THIRD = { egypt: 'Temps ottomans', greek: 'Temps ottomans', persia: 'Temps safavides' }; // pas de Renaissance partout
export const epoch = (c, a) => LAND[c]?.epochs[a]?.[0] || (a === 3 && THIRD[c]) || EPOCH[a], toEpoch = (c, a) => LAND[c]?.epochs[a]?.[1] || (a === 3 && THIRD[c] ? `aux ${THIRD[c]}` : TO[a]);
export const CIV = {
  gaul: { name: 'Les Gaulois', color: '#2c7a47', path: 'De Lutèce à Paris', text: 'Chaumières et bois sacré, puis cathédrale gothique, château de la Loire, tour Eiffel et Grande Arche.' },
  rome: { name: 'Les Romains', color: '#b3202a', path: 'De la Rome antique à l’Italie', text: 'Forum et amphithéâtre, puis tour penchée, dôme de Florence, galerie de verre et forêt verticale.' },
  egypt: { name: 'Les Égyptiens', color: '#1f6f9c', path: 'De Memphis au Caire', text: 'Pyramide et obélisques, puis citadelle, mosquées ottomanes, gare monumentale et grande bibliothèque.' },
  greek: { name: 'Les Grecs', color: '#2b7fc4', path: 'De l’Acropole à la Grèce', text: 'Acropole et théâtre, puis monastères des Météores, village des Cyclades, stade de marbre et grand parc blanc.' },
  persia: { name: 'Les Perses', color: '#7a2f7a', path: 'De Persépolis à l’Iran', text: 'Temple du feu et tours à vent, puis citadelle de terre, place d’Ispahan, palais aux cyprès et tour Azadi.' },
};
const WHEN = { // date, titre, habitants du premier village
  pre: ['vers 18 000 av. J.-C.', 'Le premier campement', 26], gaul: ['vers 80 av. J.-C.', 'Les Gaulois', 78], rome: ['vers 100 apr. J.-C.', 'Les Romains', 92], egypt: ['vers 1250 av. J.-C.', 'Les Égyptiens', 88],
  gaul2: ['vers 1250', 'Le royaume de France', 240], gaul3: ['vers 1540', 'La France de la Renaissance', 520], gaul4: ['vers 1890', 'La France de la Belle Époque', 1800], gaul5: ['XXIe siècle', 'La France', 6400],
  rome2: ['vers 1370', 'Les cités italiennes', 260], rome3: ['vers 1500', 'L’Italie de la Renaissance', 560], rome4: ['vers 1880', 'Le royaume d’Italie', 1800], rome5: ['XXIe siècle', 'L’Italie', 6200],
  egypt2: ['vers 1300', 'L’Égypte des sultans', 280], egypt3: ['vers 1600', 'L’Égypte ottomane', 540], egypt4: ['vers 1890', 'L’Égypte des khédives', 1900], egypt5: ['XXIe siècle', 'L’Égypte', 7000],
  greek: ['vers 440 av. J.-C.', 'Les Grecs', 90], greek2: ['vers 1300', 'La Grèce byzantine', 250], greek3: ['vers 1650', 'La Grèce ottomane', 500], greek4: ['vers 1896', 'Le royaume de Grèce', 1700], greek5: ['XXIe siècle', 'La Grèce', 6000],
  persia: ['vers 480 av. J.-C.', 'Les Perses', 90], persia2: ['vers 1150', 'La Perse des sultans', 270], persia3: ['vers 1620', 'La Perse des Safavides', 560], persia4: ['vers 1890', 'La Perse des Qadjars', 1800], persia5: ['XXIe siècle', 'L’Iran', 6800],
};
for (const c of NEW) { CIV[c] = LAND[c]; LAND[c].when.forEach((w, i) => { WHEN[stateOf(c, i + 1)] = w; }); }
export const info = s => ({ age: epoch(civOf(s), ageOf(s)), date: WHEN[s][0], who: WHEN[s][1], pop: WHEN[s][2] });
export const GROW = [1, 1, 3, 6, 18, 60]; // habitants comptés par logement
// villes : nom antique, puis nom d'aujourd'hui dès le Moyen Âge ; la première est la capitale
const WILD = ['Premier-Feu', 'Les Roseaux', 'La Source', 'Grand-Rocher', 'Les Trois-Chênes', 'La Clairière', 'Bec-du-Lac', 'La Ravine', 'Pierre-Levée', 'Le Gué', 'Haute-Herbe', 'Val-aux-Cerfs', 'Les Galets', 'La Combe'];
const TOWNS = {
  gaul: 'Lutèce/Paris,Lugdunum/Lyon,Burdigala/Bordeaux,Tolosa/Toulouse,Condate/Rennes,Rotomagus/Rouen,Nemausus/Nîmes,Cenabum/Orléans,Avaricum/Bourges,Vesontio/Besançon,Durocortorum/Reims,Divodurum/Metz,Arelate/Arles,Narbo/Narbonne,Samarobriva/Amiens,Bibracte/Autun,Gergovie/Clermont,Alésia/Alise,Vienna/Vienne',
  rome: 'Rome/Rome,Mediolanum/Milan,Neapolis/Naples,Florentia/Florence,Genua/Gênes,Bononia/Bologne,Ostie/Ostie,Capoue/Capoue,Ravenne/Ravenne,Aquilée/Aquilée,Tarente/Tarente,Brindes/Brindisi,Vérone/Vérone,Mantoue/Mantoue,Padoue/Padoue,Pise/Pise,Spolète/Spolète',
  egypt: 'Memphis/Le Caire,Thèbes/Louxor,Rhakotis/Alexandrie,Éléphantine/Assouan,Bubastis/Zagazig,Crocodilopolis/Fayoum,Héliopolis/Héliopolis,Edfou/Edfou,Dendérah/Dendérah,Abydos/Abydos,Hermopolis/Achmounein,Saïs/Saïs,Tanis/San el-Hagar',
  greek: 'Athènes/Athènes,Thèbes/Thèbes,Corinthe/Corinthe,Sparte/Sparte,Delphes/Delphes,Olympie/Olympie,Argos/Argos,Patras/Patras,Thessalonique/Thessalonique,Rhodes/Rhodes,Cnossos/Héraklion,Iolcos/Volos,Chalcis/Chalkida,Mégare/Mégare,Naxos/Naxos,Larissa/Larissa', // Thèbes au même rang qu'en Égypte : townKey lit un nom sans connaître le peuple
  persia: 'Persépolis/Téhéran,Suse/Chouch,Ecbatane/Hamadan,Pasargades/Chiraz,Gabae/Ispahan,Ragès/Rey,Issatis/Yazd,Tauris/Tabriz,Carmana/Kerman,Abarshahr/Nichapour,Gor/Firouzabad,Bam/Bam,Tous/Machhad,Sialk/Kachan',
}; for (const c of NEW) TOWNS[c] = LAND[c].towns; for (const c in TOWNS) TOWNS[c] = TOWNS[c].split(',').map(t => t.split('/'));
export const townName = (k, s) => (s === 'pre' ? WILD[k] : TOWNS[civOf(s)][k]?.[ageOf(s) > 1 ? 1 : 0]) || `Ville ${k + 1}`;
export const townKey = n => { const i = WILD.indexOf(n); if (i >= 0) return i; for (const c of CIVS) { const j = TOWNS[c].findIndex(t => t.includes(n)); if (j >= 0) return j; } return -1; };
