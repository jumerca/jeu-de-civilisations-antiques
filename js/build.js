// Ce que le joueur peut poser : catalogue des constructions et routes.
import * as T from 'three';
import { Kit } from './kit.js';
import * as B from './buildings.js';
import * as E from './egypt.js';
import * as G from './greek.js';
import * as P from './persia.js';
import { REALM } from './realms.js';
import { LAND, NEW } from './lands.js';
import { later } from './later.js';
import { barracksDef } from './troops.js';
import { CIVS, ageOf, civOf, kin, stateOf } from './ages.js';
import { mineDef } from './ore.js';
import { schoolDef } from './tech.js';
import { uni, height, WATER, NOISE, smooth, veil } from './world.js';

const camp = k => { k.push(-3.4, 0, -1); B.hideTent(k, 0.85); k.pop(); k.push(3.4, 0, -1.2); B.hideTent(k, 0.75); k.pop(); k.push(0, 0, 3.4, 0, 0.62); B.bigFire(k); k.pop(); };
const berries = k => { for (let i = 0; i < 26; i++) { const x = k.rand(-9, 9), z = k.rand(-5, 5), r = k.rand(0.6, 1.1); for (let j = 0; j < 4; j++) k.ball(x + k.rand(-r, r) * 0.6, r * 0.6, z + k.rand(-r, r) * 0.6, r * 0.7, '#6a9a38', { det: 0, jit: 0.14 }); for (let j = 0; j < 7; j++) k.ball(x + k.rand(-r, r) * 0.8, r * k.rand(0.7, 1.25), z + k.rand(-r, r) * 0.8, 0.13, '#b3263c', { det: 0 }); } };
const lookout = k => { for (let i = 0; i < 5; i++) k.rock(Math.cos(i * 1.25) * 1.6, 0.5, Math.sin(i * 1.25) * 1.6, 1.3, '#b7a88f'); k.rock(0, 1.4, 0, 1.9, '#c4b498'); for (const s of [-1, 1]) k.beam([s * 0.8, 2, 0], [s * 0.5, 5.6, 0], 0.11, '#7a5230'); k.box(0, 5.2, 0, 2.2, 0.16, 1.8, '#94683f').ball(0, 5.9, 0, 0.34, '#efe5cd').emit('halo', 0, 5.6, 0, 1.2); };
const ringT = k => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.arc([[Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5], [Math.cos(a) * 7.4, 2, Math.sin(a) * 7.4], [Math.cos(a) * 6.2, 4.4, Math.sin(a) * 6.2], [Math.cos(a) * 4, 5, Math.sin(a) * 4]], 0.32, 0.09, '#efe5cd'); } B.bigFire(k); };
const EG = {
  maison: [(k, v) => E.egHouse(k, v % 3), 'Maison de briques', 'Briques de terre crue, toit en terrasse pour les nuits chaudes.'], chef: [E.palace, 'Palais', 'Colonnes peintes et bassin aux lotus.'], place: [E.obelisk, 'Obélisque', 'Un seul bloc de granit, à la pointe dorée.'], sacre: [E.egTemple, 'Temple', 'Deux pylônes peints, des colosses et une salle à colonnes.'], marche: [E.egMarket, 'Marché', 'Papyrus, lin, dattes et poteries du fleuve.'], atelier: [E.sculptor, 'Atelier du sculpteur', 'Un colosse attend sa peinture.'], grenier: [E.silos, 'Silos à grain', 'Des greniers en dôme, remplis par le haut.'], champ: [(k, v) => E.nileField(k, v % 2), 'Champ irrigué', 'Un canal et une perche à balancier amènent l’eau.'], fete: [E.gardenPool, 'Jardin au bassin', 'Palmiers, lotus et ombre fraîche.'], tour: [k => E.egTower(k), 'Tour de guet', 'Briques crues et créneaux ronds.'], grand: [E.pyramid, 'Pyramide', 'Calcaire blanc et pointe d’or, gardée par deux sphinx.'],
};
// id, nom court, habitants, variantes, versions par époque : [dessin, nom, description]
export const TYPES = [
  ['maison', 'Maison', 4, 6, { pre: [(k, v) => B.hideTent(k, 0.9 + (v % 3) * 0.08), 'Tente de peaux', 'Des perches, des peaux cousues et des pierres pour tenir au vent.'], gaul: [(k, v) => B.gaulHouse(k, 7, 5.3, v % 2), 'Maison gauloise', 'Murs de torchis sur pans de bois, toit de chaume.'], rome: [(k, v) => B.romanHouse(k, v % 3), 'Maison romaine', 'Murs enduits, soubassement rouge et tuiles canal.'] }],
  ['chef', 'Grande demeure', 8, 1, { pre: [B.boneHut, 'Hutte en os de mammouth', 'Des défenses pour charpente, des peaux pour toiture.'], gaul: [B.gaulHall, 'Demeure du chef', 'Pour les conseils et les banquets.'], rome: [B.domus, 'Domus', 'Une riche maison autour de son jardin à colonnes.'] }],
  ['place', 'Place', 0, 1, { pre: [B.bigFire, 'Grand feu', 'Chaleur, repas et récits du soir.'], gaul: [B.gaulPillar, 'Pilier des ancêtres', 'Un tronc sculpté au milieu de la place.'], rome: [B.fountain, 'Colonne et fontaine', 'L’aigle doré domine la place.'] }],
  ['sacre', 'Lieu sacré', 0, 1, { pre: [B.paintedRock, 'Rocher aux peintures', 'Bisons et mains à l’ocre rouge.'], gaul: [B.fanum, 'Sanctuaire', 'Une tour carrée entourée d’une galerie.'], rome: [B.temple, 'Temple', 'Un haut podium et des colonnes de marbre.'] }],
  ['marche', 'Marché', 0, 1, { pre: [B.rack, 'Séchoir', 'Peaux tendues et viande séchée.'], gaul: [B.gaulMarket, 'Marché', 'Poteries, tonneaux, étoffes et sel.'], rome: [B.basilica, 'Halle du forum', 'On y vend, on y juge, on y négocie.'] }],
  ['atelier', 'Atelier', 2, 1, { pre: [B.knapping, 'Atelier de silex', 'Lames, grattoirs et pointes de sagaie.'], gaul: [B.gaulForge, 'Forge', 'Épées, outils et cerclages.'], rome: [B.romanForge, 'Atelier d’armes', 'On y assemble les boucliers de la garnison.'] }],
  ['grenier', 'Grenier', 0, 1, { pre: [B.pit, 'Fosse à provisions', 'Racines, baies et viande au frais.'], gaul: [B.stilts, 'Grenier sur pilotis', 'Le grain reste au sec.'], rome: [B.horreum, 'Entrepôt à grain', 'Des murs épais protègent la récolte.'] }],
  ['champ', 'Champ', 0, 2, { pre: [berries, 'Buissons à baies', 'La cueillette, avant les premières semailles.'], gaul: [k => B.wheat(k), 'Champ de blé', 'La moisson nourrit la ville.'], rome: [(k, v) => v % 2 ? B.vineyard(k) : B.wheat(k, 22, 13, false), 'Champ', 'Blé ou vigne, selon la parcelle.'] }],
  ['fete', 'Lieu de fête', 2, 1, { pre: [camp, 'Camp de chasse', 'Deux tentes autour d’un feu.'], gaul: [B.gaulTavern, 'Table du banquet', 'Sanglier à la broche et cervoise.'], rome: [B.thermes, 'Thermes', 'Bassin en plein air et salle chaude.'] }],
  ['tour', 'Tour de guet', 1, 1, { pre: [lookout, 'Poste de guet', 'Pour voir venir les troupeaux.'], gaul: [B.woodTower, 'Tour de bois', 'Un guetteur surveille la plaine.'], rome: [k => B.stoneTower(k), 'Tour de pierre', 'Épaisse, haute et crénelée.'] }],
  ['caserne', 'Caserne', 0, 1, { pre: barracksDef(null, 0), gaul: barracksDef('gaul', 1), rome: barracksDef('rome', 1), egypt: barracksDef('egypt', 1), greek: barracksDef('greek', 1), persia: barracksDef('persia', 1), ...Object.fromEntries(NEW.map(c => [c, barracksDef(c, 1)])) }],
  ['savoir', 'École', 2, 1, { pre: schoolDef('gaul', 0), ...Object.fromEntries(CIVS.map(c => [c, schoolDef(c, 1)])) }],
  ['mine', 'Mine d’or', 0, 1, { pre: mineDef('', 0), ...Object.fromEntries(CIVS.map(c => [c, mineDef(c, 1)])) }],
  ['grand', 'Merveille', 0, 1, { pre: [ringT, 'Cercle de défenses', 'Le clan entier s’y rassemble.'], gaul: [B.nemeton, 'Bois sacré', 'Un chêne géant et un cercle de pierres.'], rome: [B.amphitheatre, 'Amphithéâtre', 'Deux étages d’arches et des gradins pleins.'] }],
  ['bois', 'Bûcherons', 0, 1, { pre: [E.lumber.pre, 'Aire de coupe', 'Haches de pierre et troncs débités.'], gaul: [E.lumber.gaul, 'Camp de bûcherons', 'Les troncs s’empilent sous l’abri de chaume.'], rome: [E.lumber.rome, 'Scierie', 'Troncs et planches pour les chantiers.'], egypt: [E.lumber.egypt, 'Chantier de bois', 'Le bois est rare : chaque tronc compte.'], greek: [E.lumber.rome, 'Scierie', 'Du bois pour les trières et les charpentes.'], persia: [E.lumber.egypt, 'Chantier de bois', 'Le cèdre arrive de loin pour les plafonds du palais.'], ...Object.fromEntries(NEW.map(c => [c, [E.lumber[LAND[c].kin], ...LAND[c].bois]])) }],
  ['pierre', 'Carrière', 0, 1, { pre: [E.quarry.pre, 'Ramassage de pierres', 'Galets, silex et blocs roulés.'], gaul: [E.quarry.gaul, 'Carrière', 'Un treuil de bois pour lever les blocs.'], rome: [E.quarry.rome, 'Carrière', 'Des blocs taillés pour les temples.'], egypt: [E.quarry.egypt, 'Carrière de calcaire', 'Les blocs glissent sur des traîneaux.'], greek: [E.quarry.rome, 'Carrière de marbre', 'Un marbre blanc qui dore au soleil.'], persia: [E.quarry.egypt, 'Carrière de calcaire', 'Un calcaire gris qu’on polit comme un miroir.'], ...Object.fromEntries(NEW.map(c => [c, [E.quarry[LAND[c].kin], ...LAND[c].pierre]])) }],
].map(([id, label, home, vars, st]) => ({ id, label, home, vars, st: { ...st, ...(EG[id] ? { egypt: EG[id], greek: G.DEF[id], persia: P.DEF[id], ...Object.fromEntries(NEW.map(c => [c, REALM[c].DEF[id]])) } : {}) } }));
{ const o = ['maison', 'bois', 'champ', 'pierre', 'mine', 'grenier', 'caserne', 'marche', 'atelier', 'savoir']; TYPES.sort((a, b) => (o.indexOf(a.id) + 99) % 99 - (o.indexOf(b.id) + 99) % 99 || 0); }
for (const t of TYPES) for (const c of CIVS) for (let a = 2; a < 6; a++) t.st[stateOf(c, a)] = t.id === 'caserne' ? barracksDef(c, a) : t.id === 'mine' ? mineDef(c, a) : t.id === 'savoir' ? schoolDef(c, a) : later(c, a, t.id);
export const TYPE = Object.fromEntries(TYPES.map(t => [t.id, t]));
// emprise au sol [demi-largeur, demi-profondeur, décalage x, décalage z], la même à toutes les époques : une ville ne bouge jamais
const FP = {"maison":[[5.346,4.298,-0.346,0.302],[5.227,4.947,0.323,0.923],[6.257,4.319,1.343,0.281],[5.621,4.303,-0.071,0.298],[4.91,4.953,0.01,0.917],[6.403,4.31,1.431,0.29]],"bois":[[5.242,3.72,0.058,-0.024]],"champ":[[12.401,8.408,-0.901,0.728],[13.242,8.702,-0.968,1.022]],"pierre":[[6.162,4.829,-0.319,-1.265]],"mine":[[6.2,4.8,0,-0.1]],"savoir":[[7,5.4,0,0.1]],"grenier":[[4.775,3.793,0,0.543]],"chef":[[9.052,8.375,-0.014,-0.175]],"place":[[4.62,4.615,-0.01,-0.015]],"sacre":[[8.38,9.965,0.48,0.535]],"marche":[[9.417,6.26,1.378,1.46]],"atelier":[[5.244,3.575,-0.207,-0.025]],"fete":[[8.129,6.394,0.079,0.151]],"caserne":[[7.6,6.2,0,-0.1]],"tour":[[2.91,3.05,-0.011,-0.033]],"grand":[[14.12,14.044,0,-0.056]]};
export const footprint = (id, v = 0) => FP[id][v % FP[id].length];
const geos = {};
export function model(id, s, v = 0) {
  const t = TYPE[id], q = v % t.vars, k = `${id}/${s}/${q}`; if (geos[k]) return geos[k];
  const kit = new Kit(q * 37 + id.length * 11 + s.charCodeAt(0)); t.st[s][0](kit, q); const g = kit.build();
  if (ageOf(s) > 1 || LAND[civOf(s)]) { const [w, d, x, z] = FP[id][q % FP[id].length], b = g.boundingBox, f = Math.min(1, 2 * w / (b.max.x - b.min.x), 2 * d / (b.max.z - b.min.z)), mv = (lo, hi, c, r) => Math.max(c - r - lo * f, Math.min(c + r - hi * f, 0)), X = mv(b.min.x, b.max.x, x, w), Z = mv(b.min.z, b.max.z, z, d); if (f < 1 || X || Z) { g.scale(f, f, f).translate(X, 0, Z); g.computeBoundingBox(); g.computeBoundingSphere(); for (const e of kit.em) { e.x = e.x * f + X; e.y *= f; e.z = e.z * f + Z; } } }
  return (geos[k] = { g, em: kit.em, bb: g.boundingBox });
}

/* ---------- rectangles orientés ---------- */
const axes = r => [[Math.cos(r.a), -Math.sin(r.a)], [Math.sin(r.a), Math.cos(r.a)]];
export function hit(a, b) { const dx = b.x - a.x, dz = b.z - a.z; if (Math.hypot(dx, dz) > Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) return false; const A = axes(a), C = axes(b); for (const [ux, uz] of [...A, ...C]) { const p = (r, X) => Math.abs(X[0][0] * ux + X[0][1] * uz) * r.w + Math.abs(X[1][0] * ux + X[1][1] * uz) * r.d; if (Math.abs(dx * ux + dz * uz) >= p(a, A) + p(b, C)) return false; } return true; }
export const segRect = (a, b, w) => ({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, w: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, d: w / 2, a: -Math.atan2(b[1] - a[1], b[0] - a[0]) });

/* ---------- routes ---------- */
export const stoneBridge = s => s !== 'pre' && !(ageOf(s) === 1 && kin(s) === 'gaul');
export const kindOf = s => { const a = ageOf(s); return a === 5 ? 3 : a > 2 || (a && kin(civOf(s)) === 'rome') || s === 'gaul2' ? 2 : a ? 1 : 0; }; // terre, pavés, asphalte
export const forget = s => { for (const k in geos) if (k.split('/')[1] === s) { geos[k].g.dispose(); delete geos[k]; } };
export const roadKind = { value: 0 };
export function roadMaterial() {
  const m = new T.MeshLambertMaterial({ color: '#ffffff', transparent: true, depthWrite: false });
  m.onBeforeCompile = s => {
    s.uniforms.uK = roadKind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rd;varying vec2 vR;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rd;vP=position;').replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z-=.00016*gl_Position.w;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;varying vec3 vP;uniform float uK;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      float av=abs(vR.y),n1=vn(vP.xz*1.3),n2=vn(vP.xz*6.),dv=length(vViewPosition),kd=smoothstep(170.,40.,dv);
      vec3 dirt=mix(vec3(.42,.28,.13),vec3(.52,.37,.19),n1)*(.88+.24*n2);dirt*=1.-.22*smoothstep(.22,.05,abs(av-.8))*kd;
      vec2 q=vP.xz*1.25,ip=floor(q),fp=fract(q);float d1=9.,d2=9.;vec2 id;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),o=vec2(h21(ip+g),h21(ip+g+31.7))*.62+.19;float d=length(g+o-fp);if(d<d1){d2=d1;d1=d;id=ip+g;}else if(d<d2)d2=d;}
      vec3 st=mix(vec3(.36,.31,.24),vec3(.56,.5,.4),h21(id+7.));float jo=mix(1.,smoothstep(.02,.13,d2-d1),kd);vec3 pav=mix(vec3(.17,.145,.11),st,jo);pav=mix(pav,vec3(.62,.55,.43)*(.85+.3*h21(floor(vec2(vR.x*.8,1.)))),smoothstep(1.92,1.98,av));
      vec3 asp=vec3(.105,.112,.125)*(.88+.2*n2);asp=mix(asp,vec3(.85),step(av,.085)*step(fract(vR.x*.17),.5));asp=mix(asp,vec3(.56,.54,.49)*(.92+.12*h21(floor(vec2(vR.x*.7,3.)))),smoothstep(1.72,1.78,av));
      diffuseColor.rgb=uK>2.5?asp:uK>1.5?pav:dirt;float e=uK>1.5?2.32:uK>.5?1.95:1.15;diffuseColor.a=smoothstep(e+.12,e-.35-(uK>1.5?-.2:.5*n1),av)*(uK<.5?.8:1.)*vR2A();`.replace('*vR2A()', ''));
  };
  return veil(m);
}
export const DECK = WATER + 1.85;
export const roadY = (x, z) => Math.max(height(x, z), DECK);
const W = 2.4;
export function roadMesh(a, b, mat, bmat) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / 1.2)), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, P = [], N = [], R = [], I = [], V = [-W, -1, 1, W], g = new T.BufferGeometry(), wood = new Kit(3), stone = new Kit(4); let wet = 0;
  const ends = [-0.9, L + 0.9]; for (let i = 0; i <= n; i++) { const s = ends[0] + (ends[1] - ends[0]) * i / n, x = a[0] + ux * s, z = a[1] + uz * s; for (const v of V) { const X = x - uz * v, Z = z + ux * v; P.push(X, roadY(X, Z) + 0.13, Z); N.push(0, 1, 0); R.push(s, v); } if (i < n) for (let k = 0; k < 3; k++) { const q = i * 4 + k; I.push(q, q + 1, q + 4, q + 1, q + 5, q + 4); } }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('rd', new T.Float32BufferAttribute(R, 2)); g.setIndex(I);
  const ry = Math.atan2(ux, uz), y = DECK; // pont dès que le sol passe sous le tablier
  for (let s = 0; s < L; s += 2) { const x = a[0] + ux * (s + 1), z = a[1] + uz * (s + 1), h = height(x, z); if (h > DECK - 0.25) continue; wet += 2; wood.box(x, y - 0.22, z, 4.9, 0.24, 2.05, '#94683f', { ry, jit: 0.1 }); stone.box(x, y - 0.75, z, 5, 0.78, 2.05, '#d9cfba', { ry, jit: 0.05 });
    for (const q of [-1, 1]) { const X = x - uz * q * 2.4, Z = z + ux * q * 2.4; wood.box(X, y, Z, 0.16, 1, 0.16, '#7a5230', { ry }).box(X, y + 0.9, Z, 0.13, 0.14, 2.05, '#7a5230', { ry }); stone.box(X, y, Z, 0.4, 0.85, 2.05, '#e2d6bb', { ry, jit: 0.08 }); if (Math.round(s / 2) % 3 === 0) { wood.cyl(X, h - 1, Z, 0.17, 0.2, y - h + 0.9, '#7a5230', { seg: 6 }); stone.cyl(X, h - 1, Z, 0.6, 0.8, y - h + 0.6, '#b9b0a0', { seg: 6 }); } } }
  const m = new T.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 0.5; m.frustumCulled = true; const o = { m, wet, wood: null, stone: null }; if (wet) for (const [k, kit] of [['wood', wood], ['stone', stone]]) { const q = new T.Mesh(kit.build(0), bmat); q.castShadow = q.receiveShadow = true; o[k] = q; } return o;
}
