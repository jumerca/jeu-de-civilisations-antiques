import * as T from 'three';
import { MapControls } from 'three/addons/MapControls.js';
import { Kit } from './kit.js';
import * as B from './buildings.js';
import { uni, height, natural, addPad, removePad, padAt, riverZ, smooth, World, drawMap, PLACES, HALF, WATER, EDGES, makeSky, paintGround, blankTexture, buildingMaterial, FLAT } from './world.js';
import { buildNature, Wild, cleared, AQ } from './nature.js';
import { TYPES, TYPE, model, footprint, hit, segRect, roadKind, roadMaterial, roadMesh, roadY, DECK } from './build.js';
import { buildPeople, buildAnimals, COUNT } from './people.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 700, tick = () => new Promise(r => setTimeout(r, 16));
const BIT = { pre: 1, gaul: 2, rome: 4 };
const STATE = {
  pre: { age: 'Préhistoire', date: 'vers 18 000 av. J.-C.', who: 'Le premier campement', color: '#a2582a' },
  gaul: { age: 'Antiquité', date: 'vers 80 av. J.-C.', who: 'Les Gaulois', color: '#2c7a47' },
  rome: { age: 'Antiquité', date: 'vers 100 apr. J.-C.', who: 'Les Romains', color: '#b3202a' },
};

/* ---------- parcelles : ce qui se dresse au même endroit selon l'époque ---------- */
const H = Math.PI / 2;
const tent = s => [k => B.hideTent(k, s), 'Tente de peaux', 'Des perches, des peaux cousues et des pierres pour tenir au vent.'];
const gh = (w, d, v) => [k => B.gaulHouse(k, w, d, v), 'Maison gauloise', 'Murs de torchis sur pans de bois, toit de chaume : chaud l’hiver, frais l’été.'];
const rh = v => [k => B.romanHouse(k, v), ['Maison de ville', 'Insula', 'Maison à pergola'][v], ['Murs enduits, soubassement rouge et tuiles canal.', 'Un immeuble de trois niveaux, avec une boutique au rez-de-chaussée.', 'Une maison aisée et sa treille, pour dîner à l’ombre.'][v]];
const PLOTS = [
  [0, 2, 0, { pre: [B.bigFire, 'Le grand feu', 'Tout commence ici : chaleur, repas et récits du soir.'], gaul: [B.gaulPillar, 'Pilier des ancêtres', 'Un tronc sculpté au milieu de la place du village.'], rome: [B.fountain, 'Colonne du forum', 'L’aigle doré domine la fontaine et la place dallée.'] }],
  [0, -17.5, 0, { pre: [B.paintedRock, 'Rocher aux peintures', 'Bisons et mains à l’ocre rouge, peints par tout le clan.'], gaul: [B.fanum, 'Sanctuaire', 'Une tour carrée entourée d’une galerie, gardée par deux statues de bois.'], rome: [B.temple, 'Temple', 'Un haut podium, des colonnes de marbre et un fronton doré.'] }],
  [-24.5, -17, 0, { pre: [B.boneHut, 'Hutte en os de mammouth', 'Des défenses pour charpente, des peaux pour toiture.'], gaul: [B.gaulHall, 'Demeure du chef', 'La plus grande maison du village, pour les conseils et les banquets.'], rome: [B.domus, 'Domus', 'Une riche maison autour de son jardin à colonnes.'] }],
  [-20, -4.4, 0, { pre: tent(1), gaul: gh(7, 5.4, 0), rome: rh(0) }],
  [-29.5, -4.4, 0, { gaul: gh(7.4, 5.4, 1), rome: rh(1) }],
  [-24, -29.6, 0, { gaul: gh(7, 5.2, 0), rome: rh(0) }],
  [-20, 9.8, 0, { pre: [B.knapping, 'Atelier du tailleur de silex', 'Lames, grattoirs et pointes de sagaie.'], gaul: [B.gaulForge, 'Forge', 'Épées, outils et cerclages : les Gaulois sont d’excellents forgerons.'], rome: [B.romanForge, 'Atelier d’armes', 'On y assemble les boucliers de la garnison.'] }],
  [-29.8, 9.6, 0, { gaul: gh(6.6, 5.2, 1), rome: rh(2) }],
  [-20, 18.4, 0, { pre: tent(0.9), gaul: gh(7, 5, 0), rome: rh(1) }],
  [-29, 18.2, 0, { gaul: [B.stilts, 'Grenier sur pilotis', 'Le grain reste au sec, hors de portée des rongeurs.'], rome: rh(0) }],
  [-6.9, 13, 0, { pre: tent(1.05), gaul: gh(7, 5.2, 1), rome: rh(1) }],
  [6.9, 13, 0, { pre: tent(0.95), gaul: gh(7, 5.2, 0), rome: rh(0) }],
  [23, -7.4, 0, { pre: [B.rack, 'Séchoir', 'Peaux tendues et viande mise à sécher pour l’hiver.'], gaul: [B.gaulMarket, 'Marché', 'Poteries, tonneaux, étoffes à carreaux et sel.'], rome: [B.basilica, 'Halle du forum', 'On y vend, on y juge, on y négocie, à l’abri des colonnes.'] }],
  [34.6, -6, -H, { gaul: gh(6.6, 5, 0), rome: rh(1) }],
  [20, -18, 0, { pre: [B.pit, 'Fosse à provisions', 'Racines, baies et viande gardées au frais.'], gaul: [B.stilts, 'Grenier sur pilotis', 'Le grain reste au sec, hors de portée des rongeurs.'], rome: [B.horreum, 'Entrepôt à grain', 'Un plancher surélevé et des murs épais protègent la récolte.'] }],
  [30, -17.4, 0, { pre: tent(0.9), gaul: gh(7.2, 5.2, 1), rome: rh(0) }],
  [20.2, -26.6, 0, { gaul: gh(7, 5, 1), rome: rh(1) }],
  [29.4, -26, 0, { gaul: gh(6.4, 5, 0), rome: rh(2) }],
  [22.4, 11.2, 0, { pre: tent(1.1), gaul: [B.gaulTavern, 'Table du banquet', 'Un sanglier à la broche et de la cervoise pour tout le monde.'], rome: [B.thermes, 'Thermes', 'Bassin en plein air et salle chaude sous la coupole.'] }],
  [34.4, 12, 0, { gaul: gh(6.6, 5.2, 1), rome: rh(0) }],
  [24.8, 21, 0, { gaul: gh(6.8, 5, 0), rome: [B.horreum, 'Entrepôt du port', 'Huile, vin et blé attendent le prochain navire.'] }],
  [22, 32.4, 0, { pre: [B.raft, 'La berge aux pirogues', 'Un tronc creusé au feu suffit pour pêcher.'], gaul: [B.gaulDock, 'Ponton', 'Pirogues et tonneaux partent vers l’aval.'], rome: [B.quay, 'Quai et navire marchand', 'La pierre remplace le bois, les amphores s’empilent.'] }],
  [0, 40.6, 0, { pre: [B.logBridge, 'Troncs en travers', 'Quatre arbres abattus : le premier pont.'], gaul: [B.woodBridge, 'Pont de bois', 'Assez large pour un char à bœufs.'], rome: [B.stoneBridge, 'Pont de pierre', 'Trois arches qui tiennent encore deux mille ans plus tard.'] }],
  [58, -20, -0.5, { gaul: [B.nemeton, 'Bois sacré', 'Un chêne géant et un cercle de pierres, hors du village.'], rome: [B.amphitheatre, 'Amphithéâtre', 'Deux étages d’arches et des gradins pleins à craquer.'] }],
  [-25, 64, 0, { gaul: [k => B.wheat(k), 'Champ de blé', 'La moisson nourrit le village.'], rome: [k => B.vineyard(k), 'Vigne', 'Le vin local, vendu jusqu’au port.'] }],
  [25, 64, 0, { gaul: [k => B.wheat(k), 'Champ de blé', 'La moisson nourrit le village.'], rome: [k => B.wheat(k, 22, 13, false), 'Champ de blé', 'De quoi remplir les entrepôts.'] }],
  [-25, 79, 0, { gaul: [k => B.wheat(k), 'Champ de blé', 'La moisson nourrit le village.'], rome: [k => B.wheat(k, 22, 13, false), 'Champ de blé', 'De quoi remplir les entrepôts.'] }],
  [25, 79, 0, { gaul: [k => B.wheat(k), 'Champ de blé', 'La moisson nourrit le village.'], rome: [k => B.vineyard(k), 'Vigne', 'Le vin local, vendu jusqu’au port.'] }],
  [0, 68, 0, { gaul: [B.gaulFarm, 'Ferme', 'Une maison, un grenier et des meules de paille.'], rome: [B.villa, 'Villa rustique', 'Le domaine agricole et sa tour, de l’autre côté du pont.'] }],
  [-34, 3, H, { pre: [B.tuskGate, 'Porte de défenses', 'Des défenses de mammouth marquent l’entrée du campement.'] }],
  [-40.6, 2, H, { gaul: [B.woodGate, 'Porte de l’ouest', 'Deux tours de bois et un crâne d’aurochs.'], rome: [B.stoneGate, 'Porte de l’ouest', 'La grande arche par où entre la légion.'] }],
  [40.6, 2, H, { gaul: [B.woodGate, 'Porte de l’est', 'Le chemin du bois sacré.'], rome: [B.stoneGate, 'Porte de l’est', 'La voie dallée de l’amphithéâtre.'] }],
];
// enceinte : superellipse découpée en tronçons
{
  const pts = []; for (let i = 0; i <= 700; i++) { const a = 0.98 - (i / 700) * (Math.PI + 1.96), c = Math.cos(a), s = Math.sin(a); pts.push([Math.sign(c) * Math.abs(c) ** 0.69 * 40.6, -4 + Math.sign(s) * Math.abs(s) ** 0.69 * 34.6]); }
  const run = [pts[0]]; for (const p of pts) if (Math.hypot(p[0] - run.at(-1)[0], p[1] - run.at(-1)[1]) > 2.7) run.push(p);
  const inland = run.filter(p => p[1] < 26), side = p => (Math.abs(p[1] - 2) < 7.4 && Math.abs(p[0]) > 34 ? 0 : 1), chunks = []; let cur = [];
  for (const p of inland) { if (!side(p)) { if (cur.length > 1) chunks.push(cur); cur = []; continue; } cur.push(p); if (cur.length === 7) { chunks.push(cur); cur = [p]; } } if (cur.length > 1) chunks.push(cur);
  for (const ch of chunks) {
    const m = ch[Math.floor(ch.length / 2)], rel = ch.map(p => [p[0] - m[0], p[1] - m[1]]), e = rel.at(-1);
    PLOTS.push([m[0], m[1], 0, { gaul: [k => { B.palisade(k, rel); if (ch.length === 7) { k.push(e[0], 0, e[1]); B.woodTower(k); k.pop(); } }, 'Palissade', 'Des troncs taillés en pointe et des tours de guet.'], rome: [k => { B.rampart(k, rel); if (ch.length === 7) { k.push(e[0], 0, e[1]); B.stoneTower(k); k.pop(); } }, 'Rempart', 'Pierre, briques et créneaux : la cité se défend.'] }]);
  }
}
{ // aqueduc
  const [ax, az] = AQ.a, [bx, bz] = AQ.b, L = Math.hypot(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2, ux = (bx - ax) / L, uz = (bz - az) / L;
  PLOTS.push([cx, cz, -Math.atan2(uz, ux), { rome: [k => B.aqueduct(k, L, x => height(cx + ux * x, cz + uz * x) - FLAT, 12.5), 'Aqueduc', 'L’eau des collines descend jusqu’aux thermes et aux fontaines.'] }, FLAT]);
}
export function surface(x, z, s) {
  const h = height(x, z);
  if (Math.abs(x) < 2.6 && z > 28.6 && z < 52.6) { const b = Math.sin((z - 29) / 23.2 * Math.PI); return Math.max(h, FLAT + (s === 'rome' ? 1.3 * Math.max(0, b) : s === 'gaul' ? 0.05 + 0.35 * b : 0.12)); }
  if (s === 'gaul' && Math.abs(x - 22) < 4.6 && z > 31 && z < 44) return Math.max(h, 2.3); if (s === 'rome' && Math.abs(x - 22) < 8.6 && z > 32 && z < 38) return 2.36;
  if (Math.abs(x) > 27 || z > 57 || z < -60) return Math.max(h, DECK + 0.1); return h;
}

/* ---------- lumière ---------- */
const c3 = h => new T.Color(h);
const LIGHT = [
  { sun: c3('#fff0d2'), sI: 2.95, dir: [-0.55, 0.72, 0.5], sky: c3('#cfe6ff'), gnd: c3('#a69a62'), hI: 1.75, top: c3('#2f86dc'), hor: c3('#c4e2f2'), night: 0, lit: 1, exp: 1.02 },
  { sun: c3('#ffbf82'), sI: 3.1, dir: [-0.82, 0.32, 0.34], sky: c3('#d7b8c8'), gnd: c3('#8a7a4c'), hI: 1.7, top: c3('#4a72b8'), hor: c3('#ffcfa0'), night: 0.45, lit: 0.85, exp: 1.18 },
  { sun: c3('#9dbcff'), sI: 1.25, dir: [0.45, 0.72, 0.42], sky: c3('#4e6cab'), gnd: c3('#3a4260'), hI: 1.35, top: c3('#0a1636'), hor: c3('#29406e'), night: 1, lit: 0.26, exp: 1.12 },
];
const env = { sky: c3('#8cc4ee'), sunDir: new T.Vector3(-0.55, 0.72, 0.5).normalize(), sunCol: c3('#fff'), fog: c3('#c4e2f2'), top: c3('#2f86dc'), fogR: new T.Vector2(150, 430), lit: { value: 1 } };

/* ---------- moteur ---------- */
let renderer; try { renderer = new T.WebGLRenderer({ canvas: $('vue'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('etape').textContent = 'Cet appareil ne peut pas afficher la scène 3D (WebGL est indisponible).'; $('jauge').hidden = true; throw e; }
let ratio = Math.min(devicePixelRatio || 1, phone ? 1.8 : 2); renderer.setPixelRatio(ratio); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 1.5, 9000), ctl = new MapControls(cam, $('vue')); scene.fog = new T.Fog(env.fog, env.fogR.x, env.fogR.y);
const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#fff', '#888', 1.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 3072); Object.assign(sun.shadow.camera, { left: -74, right: 74, top: 62, bottom: -62, near: 10, far: 330 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.09; scene.add(sun, sun.target, hemi); sun.target.position.set(2, 0, 12);
const lamps = [[0, 5, 8, 60], [-20, 5, 2, 40], [22, 5, 4, 45]].map(([x, y, z, i]) => { const l = new T.PointLight('#ff9a3c', 0, 32, 1.7); l.position.set(x, y + 2, z); l.userData.i = i; scene.add(l); return l; });
Object.assign(ctl, { enableDamping: true, dampingFactor: 0.08, minDistance: 17, maxDistance: 1700, maxPolarAngle: 1.36, minPolarAngle: 0.25, zoomToCursor: true, screenSpacePanning: false, rotateSpeed: 0.6 });

let touched = false, fly = null; const home = () => { const p = innerWidth / innerHeight, d = p < 0.7 ? 128 : p < 1.1 ? 114 : 98, az = 0.36, el = 0.53; const t = new T.Vector3(p < 0.7 ? 1 : 2, 2, p < 0.7 ? 12 : 13); return { t, p: new T.Vector3(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d).add(t) }; };
const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); if (!touched) { const h = home(); cam.position.copy(h.p); ctl.target.copy(h.t); } }; addEventListener('resize', resize); resize();

/* ---------- particules ---------- */
function particles(max, blend, frag) {
  const g = new T.BufferGeometry(), P = new Float32Array(max * 3), A = new Float32Array(max * 4), L = Array.from({ length: max }, () => ({ l: 0 })); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('a', new T.BufferAttribute(A, 4)); let i = 0;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { h: { value: 1 }, lit: env.lit }, vertexShader: 'attribute vec4 a;varying vec4 vA;uniform float h;void main(){vA=a;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=a.x*h/-p.z;}', fragmentShader: `varying vec4 vA;uniform float lit;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;if(r>1.)discard;${frag}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 3; scene.add(pts);
  return { m, add(o) { L[i] = { ...o, T: o.l }; i = (i + 1) % max; }, step(dt) { for (let j = 0; j < max; j++) { const p = L[j]; if (p.l > 0) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - (p.dr || 0) * dt; p.vz *= 1 - (p.dr || 0) * dt; p.vy *= 1 - (p.dr || 0) * dt; const k = Math.max(0, 1 - p.l / p.T); P[j * 3] = p.x; P[j * 3 + 1] = p.y; P[j * 3 + 2] = p.z; A[j * 4] = p.s0 + (p.s1 - p.s0) * k; A[j * 4 + 1] = k; A[j * 4 + 2] = p.a; A[j * 4 + 3] = p.tone || 0; } else A[j * 4] = 0; } g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true; } };
}
const smoke = particles(620, T.NormalBlending, 'float k=vA.y;vec3 c=mix(vec3(.72,.7,.68),vec3(.72,.55,.34),vA.w)*(lit*.95+.05);gl_FragColor=vec4(c,vA.z*smoothstep(1.,.2,r)*smoothstep(0.,.12,k)*(1.-k));');
const flame = particles(260, T.NormalBlending, 'float k=vA.y;gl_FragColor=vec4(mix(vec3(1.5,.62,.09),vec3(1.,.1,.01),smoothstep(0.,.8,k)),vA.z*smoothstep(1.,.35,r)*(1.-k*k));');
const HMAX = 1200, hg = new T.BufferGeometry(); hg.setAttribute('position', new T.BufferAttribute(new Float32Array(HMAX * 3), 3)); hg.setAttribute('s', new T.BufferAttribute(new Float32Array(HMAX), 1));
const hm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { h: { value: 1 }, n: uni.night, t: uni.time }, vertexShader: 'attribute float s;uniform float h,n,t;varying float v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec4 q=projectionMatrix*vec4(p.xy,min(p.z+1.2+s*4.,-2.),1.);v=n*(.85+.15*sin(t*9.+position.x*7.+position.z*3.));gl_Position=projectionMatrix*p;gl_Position.z=q.z/q.w*gl_Position.w;gl_PointSize=s*4.4*h/-p.z;}', fragmentShader: 'varying float v;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=pow(1.-r,2.4);gl_FragColor=vec4(vec3(1.,.55,.16)*a*v*.62,1.);\n#include <colorspace_fragment>\n}' });
const halo = new T.Points(hg, hm); halo.frustumCulled = false; halo.renderOrder = 2; scene.add(halo);

/* ---------- construction de la scène ---------- */
const mat = buildingMaterial(), plots = []; let nature, wild, world, sky, people, animals, boats = {}, state = 'pre', civ = 'gaul', emitters = [], busy = false; const ground = {};
const step = async (p, t) => { $('barre').style.width = p + '%'; $('etape').textContent = t; await tick(); };
function make(def, i, s) {
  const [x, z, ry, st, y0] = def, d = st[s]; if (!d) return null; const k = new Kit(i * 31 + s.length * 7 + s.charCodeAt(0)); d[0](k);
  const g = k.build(), m = new T.Mesh(g, mat), y = y0 ?? height(x, z); m.position.set(x, Math.abs(x) < 30 && z > 28 && z < 45 ? FLAT : y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; m.visible = false; m.updateMatrixWorld(); scene.add(m);
  const em = k.em.map(e => { const v = new T.Vector3(e.x, e.y, e.z).applyMatrix4(m.matrixWorld); return { type: e.type, x: v.x, y: v.y, z: v.z, s: e.s, acc: Math.random() }; });
  return { m, em, name: d[1], text: d[2], box: new T.Box3().setFromObject(m) };
}
function collect() { emitters = plots.flatMap(p => p.on ? p.on.em : []); let i = 0; for (const e of emitters) if (e.type === 'halo' && i < HMAX) { hg.attributes.position.setXYZ(i, e.x, e.y, e.z); hg.attributes.s.setX(i++, e.s); } hg.setDrawRange(0, i); hg.attributes.position.needsUpdate = hg.attributes.s.needsUpdate = true; }

async function boot() {
  await step(6, 'La rivière creuse sa vallée'); sky = makeSky(env); scene.add(sky); world = new World(scene, env, phone); view(); do { world.update(cam, scene.fog.far, 60); await tick(); } while (world.late);
  await step(22, 'La forêt pousse'); nature = buildNature(scene, mat, phone); wild = new Wild(scene, mat, phone); wild.update(ctl.target.x, ctl.target.z, 100);
  const N = PLOTS.length; for (const [s, a, t] of [['pre', 34, 'Le campement s’installe'], ['gaul', 44, 'Les Gaulois taillent leurs palissades'], ['rome', 60, 'Les Romains posent leurs tuiles']]) { await step(a, t); for (let i = 0; i < N; i++) { plots[i] ||= { x: PLOTS[i][0], z: PLOTS[i][1], d: Math.hypot(PLOTS[i][0], PLOTS[i][1] - 2) }; plots[i][s] = make(PLOTS[i], i, s); if (i % 8 === 7) await step(a + 14 * i / N, t); } }
  await step(80, 'Les chemins se tracent'); uni.texA.value = uni.texB.value = blankTexture(); for (const s of ['pre', 'gaul', 'rome']) { ground[s] = paintGround(s); renderer.initTexture(ground[s]); await tick(); }
  await step(89, 'La carte se dessine'); { const n = phone ? 384 : 512, c = $('plan'); c.width = c.height = n; for (const f of drawMap(c.getContext('2d'), n)) await tick(); }
  await step(94, 'Les habitants arrivent'); people = buildPeople(scene, mat, surface); animals = buildAnimals(scene, mat, people.groundY);
  for (const s of ['pre', 'gaul', 'rome']) { const k = new Kit(9); B.boat(k, s); const m = new T.Mesh(k.build(0), mat); m.visible = false; m.castShadow = true; scene.add(m); boats[s] = m; }
  villageRects(); instant('pre'); const hot = window.claude?.hot?.data?.save, mine = hot || local(); if (mine) restore(mine); ui(); window.claude?.hot?.snapshot?.(() => ({ save: pack() })); cloud();
  applyLight(1); sun.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; renderer.compile(scene, cam); renderer.render(scene, cam); await step(100, 'Bienvenue'); document.body.classList.add('pret'); last = performance.now(); requestAnimationFrame(frame);
}
function instant(s) {
  state = s; for (const p of plots) { for (const k in BIT) if (p[k]) { p[k].m.visible = k === s; p[k].m.scale.setScalar(1); } p.on = p[s]; } nature.set(BIT[s]); uni.texA.value = uni.texB.value = ground[s]; uni.wave.value = 1e4; people.populate(s); animals.populate(s); for (const k in boats) boats[k].visible = k === s; roads3d(); collect(); renderer.shadowMap.needsUpdate = true;
}

/* ---------- changement d'époque ---------- */
let tr = null;
function go(to) {
  if (busy || to === state) return; closeCard(); if (calm) { instant(to); ui(); announce(); save(); return; }
  if (mode) endBuild(); for (const p of plots) if (p.placed) p.d = Math.min(Math.hypot(p.x, p.z), 20 + Math.random() * 110); busy = true; tr = { from: state, to, t: 0, swap: false }; uni.texA.value = ground[state]; uni.texB.value = ground[to]; uni.wave.value = -4; for (const p of plots) p.k = 0; state = to; ui(); announce();
}
const back = t => { const c = 1.9, u = t - 1; return 1 + (c + 1) * u ** 3 + c * u * u; };
function transition(dt) {
  tr.t += dt; const R = Math.max(-4, tr.t - 0.25) ** 1.18 * 21; uni.wave.value = R; nature.wave(BIT[tr.from], BIT[tr.to], R); let done = R > 150, changed = false;
  plots.forEach((p, i) => {
    if (p.k >= 1.35 || R < p.d) { if (p.k < 1.35) done = false; return; } const a = p[tr.from], b = p[tr.to];
    if (!p.k) { p.k = 1e-3; const x = p.x, z = p.z, bb = (b || a)?.box; if (bb && Math.hypot(x - ctl.target.x, z - ctl.target.z) < 320) { const w = Math.min(9, (bb.max.x - bb.min.x) / 2), d = Math.min(9, (bb.max.z - bb.min.z) / 2); for (let j = 0; j < 13; j++) { const an = j / 13 * 6.283, q = 0.7 + Math.random() * 0.3; smoke.add({ x: x + Math.cos(an) * w * q, y: height(x, z) + 0.6, z: z + Math.sin(an) * d * q, vx: Math.cos(an) * 3, vy: 1.5 + Math.random() * 2, vz: Math.sin(an) * 3, dr: 1.3, l: 1.1 + Math.random() * 0.8, s0: 2.2, s1: 6.5, a: 0.62, tone: 1 }); } } }
    p.k += dt; done = false; if (a) { const k = Math.min(1, p.k / 0.38); a.m.scale.set(1 + k * 0.08, Math.max(1e-3, 1 - k * k), 1 + k * 0.08); if (k >= 1 && a.m.visible) { a.m.visible = false; p.on = null; changed = true; } }
    if (b && p.k > 0.26) { const k = Math.min(1, (p.k - 0.26) / 0.85), e = back(k); b.m.visible = true; b.m.scale.set(0.86 + 0.14 * Math.min(1, k * 1.6), Math.max(1e-3, e), 0.86 + 0.14 * Math.min(1, k * 1.6)); if (k >= 1) { b.m.scale.setScalar(1); if (p.on !== b) { p.on = b; changed = true; } } }
  });
  if (!tr.swap && tr.t > 1.5) { tr.swap = true; roads3d(); people.populate(tr.to); animals.populate(tr.to); for (const k in boats) boats[k].visible = k === tr.to; } if (changed) collect();
  crowd = tr.swap ? Math.min(1, (tr.t - 1.5) / 0.8) : Math.max(0.001, 1 - tr.t / 1.4); if (done && tr.t > 2.5) { crowd = 1; for (const p of plots) p.on = p[tr.to]; nature.set(BIT[tr.to]); uni.wave.value = 1e4; uni.texA.value = ground[tr.to]; collect(); tr = null; busy = false; ui(); save(); }
}

/* ---------- jour, soir, nuit ---------- */
let hour = 0, lightAt = 0, crowd = 1;
function applyLight(k) {
  lightAt += (hour - lightAt) * k; const i = Math.min(1, Math.floor(lightAt)), f = lightAt - i, a = LIGHT[i], b = LIGHT[i + 1], n = q => a[q] + (b[q] - a[q]) * f, col = (o, q) => o.copy(a[q]).lerp(b[q], f);
  const dip = i === 1 ? 1 - Math.sin(f * Math.PI) * 0.85 : 1; col(sun.color, 'sun'); sun.intensity = n('sI') * dip; const d = i === 1 && f > 0.5 ? b.dir : i === 1 ? a.dir : a.dir.map((v, j) => v + (b.dir[j] - v) * f); env.sunDir.set(...d).normalize();
  col(hemi.color, 'sky'); col(hemi.groundColor, 'gnd'); hemi.intensity = n('hI'); col(env.top, 'top'); col(env.fog, 'hor'); scene.fog.color.copy(env.fog); env.sky.copy(env.top).lerp(env.fog, 0.5); env.sunCol.copy(sun.color).multiplyScalar(Math.min(1, sun.intensity / 3)); uni.night.value = n('night'); env.lit.value = n('lit'); renderer.toneMappingExposure = n('exp'); for (const l of lamps) l.intensity = (l.userData.i || 0) * uni.night.value;
}

/* ---------- boucle ---------- */
let last = 0, frames = 0, slow = 0, every = phone ? 2 : 1; const ndc = new T.Vector2(), ray = new T.Raycaster();
function sim(dt) {
  uni.time.value += dt; const t = uni.time.value; if (Math.abs(hour - lightAt) > 1e-3) applyLight(1 - Math.exp(-dt * 2.4)); if (tr) transition(dt); const D = cam.position.distanceTo(ctl.target); people.update(t, dt, D < 520 ? crowd : 0); animals.update(t, crowd);
  for (const e of emitters) { if (e.type === 'halo' || D > 480 || Math.abs(e.x - ctl.target.x) > 240 || Math.abs(e.z - ctl.target.z) > 240) continue; e.acc += dt * (e.type === 'fire' ? 13 : 1.7 * Math.max(0.6, e.s)); while (e.acc > 1) { e.acc--; const q = () => Math.random() - 0.5; if (e.type === 'fire') flame.add({ x: e.x + q() * e.s * 0.8, y: e.y, z: e.z + q() * e.s * 0.8, vx: q() * 0.4, vy: 1.7 + Math.random() * 1.2, vz: q() * 0.4, l: 0.55 + Math.random() * 0.45, s0: 1.3 * e.s, s1: 0.25 * e.s, a: 0.75 }); else smoke.add({ x: e.x + q() * 0.3, y: e.y, z: e.z + q() * 0.3, vx: 0.5 + q() * 0.3, vy: 1.1 + Math.random() * 0.4, vz: -0.15 + q() * 0.3, l: 3.4 + Math.random() * 1.6, s0: 0.7 * e.s, s1: 3 * e.s, a: 0.34 }); } }
  smoke.step(dt); flame.step(dt); const bt = boats[state]; if (bt) { const u = Math.sin(t * 0.035 + 0.35), x = u * 78, f = Math.cos(t * 0.035 + 0.35) > 0 ? 0 : Math.PI, z = riverZ(x) + 3.1 * smooth(7, 14, x) * smooth(40, 32, x); bt.position.set(x, 0.32 + Math.sin(t * 1.6) * 0.05, z); bt.rotation.set(Math.sin(t * 1.2) * 0.04, f, 0); }
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.max(0, Math.min(0.05, raw)); last = now; if (document.hidden) return; sim(dt);
  if (fly) { fly.k = Math.min(1, fly.k + dt / fly.T); const e = fly.k * fly.k * (3 - 2 * fly.k); cam.position.lerpVectors(fly.p0, fly.p, e); ctl.target.lerpVectors(fly.t0, fly.t, e); cam.position.y += Math.sin(Math.PI * e) * fly.up; if (fly.k >= 1) fly = null; } else if (!touched && !calm) { const o = cam.position.clone().sub(ctl.target); o.applyAxisAngle(new T.Vector3(0, 1, 0), dt * 0.018 * Math.cos(uni.time.value * 0.06)); cam.position.copy(ctl.target).add(o); }
  ctl.update(); const t = ctl.target, L = HALF - 60, cx = Math.min(L, Math.max(-L, t.x)), cz = Math.min(L, Math.max(-L, t.z)), ty = Math.max(2, height(cx, cz)), up = (ty - t.y) * Math.min(1, dt * 5); cam.position.x += cx - t.x; cam.position.z += cz - t.z; cam.position.y += up; t.set(cx, t.y + up, cz);
  const g = height(cam.position.x, cam.position.z) + 3; if (cam.position.y < g) cam.position.y = g; const c = cam.position;
  for (const p of plots) if (p.on && Math.abs(p.x - c.x) < 24 && Math.abs(p.z - c.z) < 24) { const b = p.on.box; if (b.max.x - b.min.x < 24 && b.max.z - b.min.z < 26 && c.y < b.max.y + 1.5 && c.x > b.min.x - 1 && c.x < b.max.x + 1 && c.z > b.min.z - 1 && c.z < b.max.z + 1) c.y += (b.max.y + 1.6 - c.y) * Math.min(1, dt * 7); } // ne jamais traverser un toit
  view(); world.update(cam, scene.fog.far, frames < 5 ? 40 : 6); wild.update(t.x, t.z, c.distanceTo(t)); if (frames % 6 === 0) { hud(); nearLamps(); }
  draw(); frames++; if (raw < 0.2 && frames > 30 && !tr) { slow += (raw * 1000 - (slow || 16)) * 0.05; if (frames % 90 === 0 && slow > 27) { if (ratio > 1.05) { ratio = Math.max(1, ratio - 0.25); renderer.setPixelRatio(ratio); resize(); } else if (every < 4) every++; slow = 0; } }
}
function draw() { const h = renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)); smoke.m.uniforms.h.value = flame.m.uniforms.h.value = hm.uniforms.h.value = h; if (frames % every === 0 || tr || !frames) { placeSun(); renderer.shadowMap.needsUpdate = true; } renderer.render(scene, cam); }

// brume, plans de coupe et ombres s'adaptent à l'altitude : du ras du sol à la vue d'ensemble
function view() { const d = cam.position.distanceTo(ctl.target), n = Math.min(30, Math.max(1.2, d * 0.025)); if (Math.abs(n - cam.near) > 0.02) { cam.near = n; cam.updateProjectionMatrix(); } env.fogR.set(240 + d * 2, 1350 + d * 3.6); scene.fog.near = env.fogR.x; scene.fog.far = env.fogR.y; ctl.maxPolarAngle = 1.36 - 0.5 * smooth(250, 1500, d); sky?.position.copy(cam.position); nature?.show(Math.hypot(ctl.target.x, ctl.target.z) * 0.6 + d); }
function placeSun() { const d = cam.position.distanceTo(ctl.target), k = Math.min(430, Math.max(62, d * 0.66)), h = 2 ** (Math.round(Math.log2(k) * 4) / 4), s = sun.shadow, c = s.camera, q = h * 2 / s.mapSize.x * 8; if (c.right !== h) { c.left = c.bottom = -h; c.right = c.top = h; c.far = h * 5 + 500; c.updateProjectionMatrix(); s.normalBias = 0.0012 * h + 0.01; } sun.target.position.set(Math.round(ctl.target.x / q) * q, 2, Math.round(ctl.target.z / q) * q); sun.target.updateMatrixWorld(); sun.position.copy(sun.target.position).addScaledVector(env.sunDir, h * 2.2 + 220); }
function nearLamps() { if (uni.night.value < 0.05) return; const t = ctl.target, L = emitters.filter(e => e.s > 1.35 && Math.abs(e.x - t.x) < 160 && Math.abs(e.z - t.z) < 160).sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z)); lamps.forEach((l, i) => { const e = L[i * 2]; l.userData.i = e ? 32 + e.s * 9 : 0; if (e) l.position.set(e.x, e.y + 5, e.z); l.intensity = l.userData.i * uni.night.value; }); }

/* ---------- interface ---------- */
function ui() {
  const s = STATE[state], next = state === 'pre' ? civ : 'pre'; document.documentElement.style.setProperty('--acc', STATE[civ].color); $('age').textContent = s.age; $('date').textContent = s.date; $('pop').textContent = `${(COUNT[state] + placed.reduce((n, b) => n + TYPE[b.id].home, 0)).toLocaleString('fr')} habitants`; for (const c of ['gaul', 'rome']) $(c).setAttribute('aria-pressed', c === civ);
  $('passer').textContent = state === 'pre' ? `Passer à l’Antiquité` : 'Revenir à la Préhistoire'; $('passer').classList.toggle('doux', state !== 'pre'); for (const b of ['passer', 'gaul', 'rome', 'batir']) $(b).disabled = busy; const L = ['Jour', 'Soir', 'Nuit']; $('heure').lastElementChild.textContent = L[hour]; $('heure').dataset.h = hour; $('heure').setAttribute('aria-label', `Moment : ${L[hour]}. Changer`);
}
function announce() { const s = STATE[state], a = $('annonce'); a.querySelector('b').textContent = s.who; a.querySelector('span').textContent = `${s.age}, ${s.date}`; a.classList.remove('vu'); void a.offsetWidth; a.classList.add('vu'); }
const closeCard = () => { $('fiche').hidden = true; ring.visible = false; };
$('passer').onclick = () => go(state === 'pre' ? civ : 'pre'); for (const c of ['gaul', 'rome']) $(c).onclick = () => { if (busy) return; civ = c; if (state !== 'pre' && state !== c) go(c); else { ui(); save(); } };
$('heure').onclick = () => { hour = (hour + 1) % 3; ui(); save(); }; $('centre').onclick = () => { const h = home(); flyTo(h.t.x, h.t.z, h); closeCard(); }; $('fermer').onclick = closeCard;
const ring = new T.Mesh(new T.RingGeometry(0.93, 1, 64).rotateX(-H), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.9, depthTest: false, side: T.DoubleSide, fog: false })); ring.visible = false; ring.renderOrder = 4; scene.add(ring);
let down = null; const cv = $('vue'); cv.addEventListener('pointerdown', e => { down = e.isPrimary ? [e.clientX, e.clientY, performance.now()] : null; touched = true; fly = null; $('aide').classList.add('parti'); }); cv.addEventListener('wheel', () => { touched = true; fly = null; $('aide').classList.add('parti'); }, { passive: true });
cv.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8 || performance.now() - down[2] > 450) { if (mode?.ghost) keepGhost(); return; } if (mode) tapBuild(e); else pick(e.clientX, e.clientY); });
cv.addEventListener('pointermove', e => { if (mode?.ghost && e.pointerType === 'mouse' && !e.buttons) { const g = groundAt(e.clientX, e.clientY); if (g) setGhost(g[0], g[1]); } });
function pick(x, y) {
  if (tr) return; ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, cam); const hits = plots.filter(p => p.on && ray.ray.intersectsBox(p.on.box)).map(p => p.on), r = ray.intersectObjects(hits.map(h => h.m))[0]; if (!r) return closeCard();
  const pl = plots.find(p => p.on?.m === r.object), b = pl.on; chosen = pl.placed || null; $('demolir').hidden = !chosen; const c = b.box.getCenter(new T.Vector3()), s = b.box.getSize(new T.Vector3()); $('nom').textContent = b.name; $('texte').textContent = b.text; $('fiche').hidden = false; ring.position.set(c.x, Math.max(2.15, height(pl.x, pl.z) + 0.15), c.z); ring.scale.setScalar(Math.min(17, Math.max(s.x, s.z) * 0.58)); ring.visible = true;
}
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('carte').hidden) $('carte').hidden = true; else if (mode) endBuild(); else closeCard(); } else if (e.key === 'r' && mode?.ghost) turn(); });

/* ---------- voyager : petite carte, grande carte, noms ---------- */
let chosen = null; const mapPos = v => (v + HALF) / (2 * HALF) * 100;
function flyTo(x, z, to) { const o = cam.position.clone().sub(ctl.target), len = Math.hypot(x - ctl.target.x, z - ctl.target.z), D = Math.min(170, Math.max(90, o.length())); o.setLength(D); const t = to?.t || new T.Vector3(x, Math.max(2, height(x, z)), z), p = to?.p || t.clone().add(o); touched = true; $('aide').classList.add('parti'); if (calm) { cam.position.copy(p); ctl.target.copy(t); return; } fly = { k: 0, T: Math.min(3, 1 + len / 900), up: Math.min(700, len * 0.32), p0: cam.position.clone(), t0: ctl.target.clone(), t, p }; }
const names = $('noms'), tags = []; function hud() {
  const t = ctl.target, d = cam.position.distanceTo(t), v = $('vise').style; v.left = mapPos(t.x) + '%'; v.top = mapPos(t.z) + '%'; const w = Math.max(5, d * cam.aspect * 0.65 / HALF * 50); v.width = Math.min(90, w) + '%';
  const list = d > 260 ? [...towns.map(o => [o.n, o.x, o.z, 1]), ...(d > 420 ? PLACES : [])] : []; while (tags.length < list.length) { const e = document.createElement('b'); names.append(e); tags.push(e); } const q = new T.Vector3(); cam.updateMatrixWorld();
  tags.forEach((e, i) => { const o = list[i]; if (!o) { e.hidden = true; return; } q.set(o[1], height(o[1], o[2]) + (o[3] ? 22 : 5), o[2]).project(cam); e.hidden = q.z > 1 || Math.abs(q.x) > 0.95 || Math.abs(q.y) > 0.95; if (e.textContent !== o[0]) e.textContent = o[0]; e.className = o[3] ? 'ville' : ''; e.style.transform = `translate(${(q.x * 0.5 + 0.5) * innerWidth}px,${(0.5 - q.y * 0.5) * innerHeight}px) translate(-50%,-50%)`; });
}
function miniature() { const c = $('mini'), x = c.getContext('2d'), n = c.width = c.height = 300; x.drawImage($('plan'), 0, 0, n, n); dots(x, n, 5, 8); }
function dots(x, n, a, b) { const f = v => (v + HALF) / (2 * HALF) * n; x.strokeStyle = '#6b4a2a'; x.lineWidth = Math.max(1, n / 300); for (const r of roads) { x.beginPath(); x.moveTo(f(r.a[0]), f(r.a[1])); x.lineTo(f(r.b[0]), f(r.b[1])); x.stroke(); } for (const t of towns) { x.beginPath(); x.arc(f(t.x), f(t.z), t.x || t.z ? a : b, 0, 7); x.fillStyle = '#c8281e'; x.fill(); x.lineWidth = n / 170; x.strokeStyle = '#fff'; x.stroke(); } }
$('ouvrir').onclick = () => { if (mode) endBuild(); closeCard(); const c = $('grand'), n = c.width = c.height = $('plan').width; const x = c.getContext('2d'); x.drawImage($('plan'), 0, 0); dots(x, n, 4, 6); const E = $('legendes'); E.replaceChildren(...[...PLACES.map(p => [...p, 0]), ...towns.map(t => [t.n, t.x, t.z, 1])].map(([n, X, Z, v]) => { const e = document.createElement('span'); e.textContent = n; e.className = v ? 'ville' : ''; e.style.left = `clamp(2.6em, ${mapPos(X)}%, 100% - 2.6em)`; e.style.top = mapPos(Z) + '%'; return e; })); $('carte').hidden = false; $('fermerCarte').focus(); };
$('fermerCarte').onclick = () => { $('carte').hidden = true; }; $('grand').onclick = e => { const b = $('grand').getBoundingClientRect(); $('carte').hidden = true; flyTo((e.clientX - b.left) / b.width * 2 * HALF - HALF, (e.clientY - b.top) / b.height * 2 * HALF - HALF); };

/* ---------- construire ---------- */
const placed = [], roads = [], NAMES = ['Bibracte', 'Gergovie', 'Lutèce', 'Alésia', 'Avaricum', 'Cenabum', 'Tolosa', 'Burdigala', 'Vesontio', 'Condate', 'Lugdunum', 'Nemausus', 'Arelate', 'Durocortorum', 'Rotomagus', 'Divodurum', 'Vienna', 'Narbo', 'Samarobriva', 'Augustodunum'];
let towns = [{ n: 'Premier-Feu', x: 0, z: 0 }], mode = null, fixed = [], log = []; const roadMat = roadMaterial(), TOWN = 240;
const nearRoad = (x, z, m) => roads.some(r => { const { a, b } = r; if (x < Math.min(a[0], b[0]) - m || x > Math.max(a[0], b[0]) + m || z < Math.min(a[1], b[1]) - m || z > Math.max(a[1], b[1]) + m) return false; const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < m; });
cleared.at = (x, z) => padAt(x, z, 5.5) || nearRoad(x, z, 5);
function villageRects() { fixed = plots.map(p => { const b = new T.Box3(); for (const s in BIT) if (p[s]) b.union(p[s].box); return { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, w: (b.max.x - b.min.x) / 2, d: (b.max.z - b.min.z) / 2, a: 0 }; }).filter(r => r.w < 40).concat(EDGES.L.map(([a, b]) => ({ ...segRect(EDGES.N[a], EDGES.N[b], 4), road: 1 }))); const [a, b] = [AQ.a, AQ.b]; fixed.push(segRect(a, b, 5)); }
const corners = r => { const c = Math.cos(r.a), s = Math.sin(r.a), o = []; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) o.push([r.x + i * r.w * c + j * r.d * s, r.z - i * r.w * s + j * r.d * c]); return o; };
function check(r) { if (Math.max(Math.abs(r.x), Math.abs(r.z)) > HALF - 40) return 'Hors de la carte'; const h = corners(r).map(p => height(...p)), lo = Math.min(...h), hi = Math.max(...h); r.h = h.reduce((a, b) => a + b) / 9; if (lo < 1.55) return 'Trop près de l’eau'; if (hi - lo > Math.max(3, Math.min(5.5, Math.hypot(r.w, r.d) * 0.32))) return 'Terrain trop en pente'; if (fixed.some(q => hit(r, q)) || placed.some(b => hit(r, b.r)) || roads.some(q => hit(r, segRect(q.a, q.b, 4)))) return 'Place déjà prise'; return ''; }
const rectOf = (id, x, z, a, v) => { const [w, d, i, j] = footprint(id, v), c = Math.cos(a), s = Math.sin(a); return { x: x + i * c + j * s, z: z - i * s + j * c, w, d, a }; };
function add(id, x, z, a, v, h, quiet) {
  const r = rectOf(id, x, z, a, v); if (h === undefined) check(r); else r.h = h; const pad = { ...r }; addPad(pad); const b = { id, x, z, a, v, r, pad }, p = { x: r.x, z: r.z, d: 100, placed: b };
  for (const s in BIT) { const g = model(id, s, v), m = new T.Mesh(g.g, mat); m.position.set(x, r.h, z); m.rotation.y = a; m.castShadow = m.receiveShadow = true; m.updateMatrixWorld(); m.visible = s === state; scene.add(m); const [, name, text] = TYPE[id].st[s]; p[s] = { m, name, text, box: new T.Box3().setFromObject(m), em: g.em.map(e => { const q = new T.Vector3(e.x, e.y, e.z).applyMatrix4(m.matrixWorld); return { type: e.type, x: q.x, y: q.y, z: q.z, s: e.s, acc: Math.random() }; }) }; }
  p.on = p[state]; b.p = p; placed.push(b); plots.push(p); if (quiet) return b; const R = Math.hypot(r.w, r.d) + 12; world.dirty(x, z, R); wild.clear(x, z, R); nature.set(BIT[state]); fixRoads(x, z, R);
  if (!towns.some(t => Math.hypot(t.x - x, t.z - z) < TOWN)) { const n = NAMES.find(n => !towns.some(t => t.n === n)) || `Ville ${towns.length + 1}`; towns.push({ n, x: Math.round(x), z: Math.round(z) }); toast(`Nouvelle ville : ${n}`); }
  after(); return b;
}
function drop(b) { placed.splice(placed.indexOf(b), 1); plots.splice(plots.indexOf(b.p), 1); for (const s in BIT) scene.remove(b.p[s].m); removePad(b.pad); const R = Math.hypot(b.r.w, b.r.d) + 12; world.dirty(b.x, b.z, R); wild.clear(b.x, b.z, R); nature.set(BIT[state]); fixRoads(b.x, b.z, R); towns = towns.filter((t, i) => !i || placed.some(q => Math.hypot(t.x - q.x, t.z - q.z) < TOWN)); after(); }
function addRoad(a, b, quiet) { const r = { a, b }; road3d(r); roads.push(r); if (quiet) return r; sweep(r); after(); return r; }
function dropRoad(r) { roads.splice(roads.indexOf(r), 1); unroad(r); sweep(r); after(); }
const sweep = r => { const l = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]); wild.clear((r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2, l / 2 + 7); nature.set(BIT[state]); };
const unroad = r => { for (const k of ['m', 'wood', 'stone']) if (r.g?.[k]) { scene.remove(r.g[k]); r.g[k].geometry.dispose(); } };
function road3d(r) { unroad(r); r.g = roadMesh(r.a, r.b, roadMat, mat); scene.add(r.g.m); for (const k of ['wood', 'stone']) if (r.g[k]) { r.g[k].visible = (state === 'rome') === (k === 'stone'); scene.add(r.g[k]); } }
function roads3d() { roadKind.value = { pre: 0, gaul: 1, rome: 2 }[state]; for (const r of roads) for (const k of ['wood', 'stone']) if (r.g[k]) r.g[k].visible = (state === 'rome') === (k === 'stone'); }
const fixRoads = (x, z, R) => { for (const r of roads) if (x + R > Math.min(r.a[0], r.b[0]) && x - R < Math.max(r.a[0], r.b[0]) && z + R > Math.min(r.a[1], r.b[1]) && z - R < Math.max(r.a[1], r.b[1])) road3d(r); };
function after() { network(); people.populate(state); collect(); miniature(); ui(); save(); renderer.shadowMap.needsUpdate = true; }

// réseau de marche : routes, croisements et seuils des maisons
const onSeg = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz))), q = [a[0] + dx * t, a[1] + dz * t]; return { q, t, d: Math.hypot(p[0] - q[0], p[1] - q[1]) }; };
function nearest(p, max) { let best = null; const tryP = (q, d) => { if (d < max && (!best || d < best.d)) best = { q, d }; }; for (const k in EDGES.N) tryP(EDGES.N[k], Math.hypot(p[0] - EDGES.N[k][0], p[1] - EDGES.N[k][1])); for (const r of roads) { const o = onSeg(p, r.a, r.b); tryP(o.q, o.d); } return best; }
function network() {
  const N = {}, L = [], keys = Object.fromEntries(Object.entries(EDGES.N).map(([k, p]) => [p.map(v => v.toFixed(1)).join(), k])), node = p => { const k = p.map(v => v.toFixed(1)).join(); if (!keys[k]) { keys[k] = 'r' + k; N['r' + k] = p; } return keys[k]; };
  for (const r of roads) { node(r.a); node(r.b); } const homes = [], doors = placed.map((b, i) => { const s = b.r.d + footprint(b.id, b.v)[3] + 0.8, p = [b.x + Math.sin(b.a) * s, b.z + Math.cos(b.a) * s], k = 'b' + i; N[k] = p; const q = nearest(p, 42); if (q) L.push([k, node(q.q)]); if (TYPE[b.id].home) homes.push(k); return { k, p, q }; });
  for (const d of doors) if (!d.q) { let m = null; for (const e of doors) if (e !== d) { const l = Math.hypot(e.p[0] - d.p[0], e.p[1] - d.p[1]); if (l < 60 && (!m || l < m.l)) m = { l, e }; } if (m) L.push([d.k, m.e.k]); }
  const all = Object.entries({ ...EDGES.N, ...N }).filter(([k]) => k[0] !== 'b'); for (const r of roads) { const c = all.map(([k, p]) => ({ k, ...onSeg(p, r.a, r.b) })).filter(o => o.d < 0.5).sort((a, b) => a.t - b.t); for (let i = 1; i < c.length; i++) L.push([c[i - 1].k, c[i].k]); }
  people.network(N, L, homes);
}

// viser le sol
function groundAt(px, py) { ndc.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2); ray.setFromCamera(ndc, cam); const o = ray.ray.origin, d = ray.ray.direction, y = (x, z) => Math.max(WATER, height(x, z)); let a = 0, st = Math.max(1.5, cam.position.distanceTo(ctl.target) * 0.02); for (let i = 0; i < 400; i++) { const b = a + st; if (o.y + d.y * b < y(o.x + d.x * b, o.z + d.z * b)) { let lo = a, hi = b; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (o.y + d.y * m < y(o.x + d.x * m, o.z + d.z * m)) hi = m; else lo = m; } return [o.x + d.x * hi, o.z + d.z * hi]; } a = b; st *= 1.015; } return null; }
const gm = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.82, side: T.DoubleSide }), gx = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthTest: false, depthWrite: false, fog: false }), ghostOf = v => { const g = model(mode.id, state, v).g, m = new T.Mesh(g, gm), x = new T.Mesh(g, gx); m.renderOrder = 4; x.renderOrder = 3; m.add(x); scene.add(m); return m; }, sole = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-H), new T.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthTest: false, fog: false })); sole.visible = false; sole.renderOrder = 2; scene.add(sole);
const flag = new T.Group(); flag.add(new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 3.4, 6).translate(0, 1.7, 0), new T.MeshLambertMaterial({ color: '#6b4a2a' })), new T.Mesh(new T.ConeGeometry(0.75, 1.6, 4).rotateZ(-H).translate(0.8, 2.9, 0), new T.MeshLambertMaterial({ color: '#e0402c' }))); flag.visible = false; scene.add(flag);
let toastT; function toast(t) { const e = $('avis'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 3200); }
const why = t => { $('etat').textContent = t; };
function setGhost(x, z) { const m = mode; m.x = x; m.z = z; const r = m.r = rectOf(m.id, x, z, m.a, m.v), e = check(r); m.err = e; m.ghost.position.set(x, r.h + 0.05, z); m.ghost.rotation.y = m.a; gm.color.set(e ? '#ff8d7a' : '#ffffff'); gx.color.set(e ? '#ff6a55' : '#ffffff'); gm.emissive.set(e ? '#5a0d00' : '#1c3a10'); sole.visible = true; sole.position.set(r.x, r.h + 0.2, r.z); sole.rotation.y = m.a; sole.scale.set(r.w, 1, r.d); sole.material.color.set(e ? '#e8402a' : '#6fdc4a'); $('poser').disabled = !!e; why(e || TYPE[m.id].st[state][1]); }
function seek(x, z) { const m = mode; for (let i = 0; i < 260; i++) { const a = i * 2.4, R = 2.6 * Math.sqrt(i), X = x + Math.cos(a) * R, Z = z + Math.sin(a) * R; if (!check(rectOf(m.id, X, Z, m.a, m.v))) return setGhost(X, Z); } setGhost(x, z); }
const middle = () => groundAt(innerWidth / 2, innerHeight * 0.42) || [ctl.target.x, ctl.target.z];
function keepGhost() { const q = new T.Vector3(mode.x, mode.r.h, mode.z).project(cam); if (Math.abs(q.x) > 0.9 || q.y > 0.85 || q.y < -0.5) seek(...middle()); }
function choose(id) {
  clearGhost(); for (const e of $('choix').children) e.setAttribute('aria-pressed', e.dataset.id === id); const road = id === 'route'; $('tourner').hidden = $('poser').hidden = road; $('finir').hidden = !road; if (cam.position.distanceTo(ctl.target) > 330) { const t = ctl.target; flyTo(t.x, t.z); }
  if (road) { mode = { id, last: null }; $('finir').disabled = true; why('Touchez le départ de la route, puis l’arrivée'); return; }
  mode = { id, a: mode?.a || 0, v: Math.floor(Math.random() * 12) }; mode.ghost = ghostOf(mode.v); seek(...middle());
}
function clearGhost() { if (mode?.ghost) scene.remove(mode.ghost); sole.visible = flag.visible = false; }
function turn() { mode.a = (mode.a + Math.PI / 4) % (Math.PI * 2); setGhost(mode.x, mode.z); }
function place() { const m = mode; if (!m?.ghost || m.err) return; const b = add(m.id, +m.x.toFixed(1), +m.z.toFixed(1), m.a, m.v); log.push(() => { let q = b; while (q.next) q = q.next; if (placed.includes(q)) drop(q); }); $('annuler').disabled = false; for (let j = 0; j < 9; j++) { const an = j / 9 * 6.283; smoke.add({ x: m.x + Math.cos(an) * m.r.w, y: m.r.h + 0.6, z: m.z + Math.sin(an) * m.r.d, vx: Math.cos(an) * 3, vy: 2, vz: Math.sin(an) * 3, dr: 1.3, l: 1.2, s0: 2, s1: 6, a: 0.55, tone: 1 }); } scene.remove(m.ghost); m.v = Math.floor(Math.random() * 12); m.ghost = ghostOf(m.v); const w = m.r.w + footprint(m.id, m.v)[0] + 1.2, f = footprint(m.id, m.v)[2]; seek(m.r.x + Math.cos(m.a) * (w - f), m.r.z - Math.sin(m.a) * (w - f)); }
function badRoad(a, b) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 5) return 'Trop court'; if (l > 260) return 'Trop long d’un coup : posez une étape'; if (Math.max(...a.map(Math.abs), ...b.map(Math.abs)) > HALF - 40) return 'Hors de la carte'; let wet = 0, prev = null; for (let s = 0; s <= l; s += 3) { const x = a[0] + (b[0] - a[0]) * s / l, z = a[1] + (b[1] - a[1]) * s / l, h = height(x, z); if (h < 1.5) wet += 3; const y = Math.max(h, DECK); if (prev !== null && Math.abs(y - prev) > 1.7) return 'Pente trop raide'; prev = y; } if (wet > 85) return 'Trop d’eau pour un pont'; const r = segRect(a, b, 3.4); r.w = Math.max(1, r.w - 1.2); if (fixed.some(q => !q.road && hit(r, q)) || placed.some(p => hit(r, p.r))) return 'Un bâtiment gêne'; return ''; }
function tapBuild(e) {
  const g = groundAt(e.clientX, e.clientY); if (!g) return; if (mode.ghost) { setGhost(...g); if (e.pointerType === 'mouse') place(); return; }
  const s = nearest(g, Math.max(6, cam.position.distanceTo(ctl.target) * 0.045)), p = (s ? s.q : g).map(v => +v.toFixed(1)); if (!mode.last) { if (height(...p) < 1.5) return why('Partez de la terre ferme'); mode.last = p; $('finir').disabled = false; why('Touchez l’arrivée'); } else { if (height(...p) < 1.5) return why('Terminez sur la terre ferme'); const err = badRoad(mode.last, p); if (err) return why(err); const r = addRoad(mode.last, p); log.push(() => { if (roads.includes(r)) dropRoad(r); if (mode?.id === 'route' && mode.last) { mode.last = r.a; flag.position.set(r.a[0], roadY(...r.a), r.a[1]); } }); $('annuler').disabled = false; mode.last = p; why(r.g.wet ? 'Pont construit. Continuez ou finissez' : 'Continuez ou finissez le tracé'); } flag.visible = true; flag.position.set(mode.last[0], roadY(...mode.last), mode.last[1]);
}
function thumbs() { // vignettes tirées des vrais modèles
  const N = 168, sc = new T.Scene(), c = new T.PerspectiveCamera(28, 1, 1, 200), l = new T.DirectionalLight('#fff2d8', 3.1), n = uni.night.value, ex = renderer.toneMappingExposure, bg = new T.Color('#d6e8bd'); l.position.set(-5, 8, 6); sc.background = bg; sc.add(l, new T.HemisphereLight('#dcecff', '#a69a62', 1.9)); uni.night.value = 0; renderer.toneMappingExposure = 1; const pr = renderer.getPixelRatio(), at = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; const out = {};
  for (const t of TYPES) { const g = model(t.id, state, 1), b = g.g.boundingSphere, m = new T.Mesh(g.g, mat); sc.add(m); const d = b.radius / Math.sin(0.245) * 0.86; c.position.set(b.center.x + d * 0.45, b.center.y + d * 0.5, b.center.z + d * 0.74); c.lookAt(b.center); renderer.setViewport(0, 0, N / pr, N / pr); renderer.setScissor(0, 0, N / pr, N / pr); renderer.setScissorTest(true); renderer.render(sc, c); const o = document.createElement('canvas'); o.width = o.height = N; o.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - N, N, N, 0, 0, N, N); out[t.id] = o; sc.remove(m); }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); uni.night.value = n; renderer.toneMappingExposure = ex; renderer.shadowMap.needsUpdate = at; draw(); return out;
}
let vign = {}; function openBuild() {
  if (busy) return; closeCard(); vign[state] ||= thumbs(); touched = true; fly = null; $('aide').classList.add('parti'); const mk = (id, name, pic) => { const b = document.createElement('button'), s = document.createElement('span'); b.dataset.id = id; b.type = 'button'; s.textContent = name; b.append(pic, s); b.onclick = () => choose(id); return b; }; const rc = document.createElement('canvas'); rc.width = rc.height = 168; const x = rc.getContext('2d'); x.fillStyle = '#a9cc6c'; x.fillRect(0, 0, 168, 168); x.lineCap = 'round'; x.strokeStyle = state === 'rome' ? '#8f8778' : '#a57f4c'; x.lineWidth = 46; const path = () => { x.beginPath(); x.moveTo(20, 176); x.bezierCurveTo(40, 90, 130, 110, 140, -8); x.stroke(); }; path(); x.strokeStyle = state === 'rome' ? '#d8cfbb' : '#c49f68'; x.lineWidth = 34; path(); x.strokeStyle = '#ffffffb0'; x.lineWidth = 3; x.setLineDash([9, 12]); path();
  $('choix').replaceChildren(mk('route', 'Route', rc), ...TYPES.map(t => mk(t.id, t.st[state][1], vign[state][t.id]))); document.body.classList.add('chantier'); $('atelier').hidden = false; $('annuler').disabled = !log.length; choose('maison'); $('choix').scrollLeft = 0;
}
function endBuild() { clearGhost(); mode = null; $('atelier').hidden = true; document.body.classList.remove('chantier'); }
$('batir').onclick = openBuild; $('termine').onclick = endBuild; $('tourner').onclick = turn; $('poser').onclick = place; $('finir').onclick = () => { mode.last = null; flag.visible = false; $('finir').disabled = true; why('Touchez le départ de la route, puis l’arrivée'); }; $('annuler').onclick = () => { log.pop()?.(); $('annuler').disabled = !log.length; if (mode?.ghost) setGhost(mode.x, mode.z); }; $('demolir').onclick = () => { const b = chosen; closeCard(); if (b && placed.includes(b)) { drop(b); log.push(() => { b.next = add(b.id, b.x, b.z, b.a, b.v, b.r.h); }); } };

/* ---------- sauvegarde : sur l'appareil, et dans la page quand c'est possible ---------- */
const KEY = 'premiers-feux-1'; let at = 0, col = null, ready = false, timer = 0, sending = false, again = false;
const pack = () => JSON.stringify({ v: 1, at, civ, state: tr ? tr.to : state, hour, b: placed.map(b => [b.id, b.x, b.z, +b.a.toFixed(3), b.v, +b.r.h.toFixed(2)]), r: roads.map(r => [...r.a, ...r.b]), t: towns.slice(1).map(t => [t.n, t.x, t.z]) });
const local = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
function save() { if (!ready) return; at = Date.now(); try { localStorage.setItem(KEY, pack()); } catch { /* stockage indisponible */ } clearTimeout(timer); timer = setTimeout(send, 1500); }
async function send() { if (!col) return; if (sending) { again = true; return; } sending = true; try { await col.set({ json: pack(), at }); } catch (e) { console.warn('Sauvegarde en ligne impossible', e); } sending = false; if (again) { again = false; send(); } }
function restore(txt) {
  let o; try { o = JSON.parse(txt); } catch { return; } if (o?.v !== 1) return; ready = false; if (mode) endBuild(); while (placed.length) { const b = placed.pop(); plots.splice(plots.indexOf(b.p), 1); for (const s in BIT) scene.remove(b.p[s].m); removePad(b.pad); } for (const r of roads.splice(0)) unroad(r);
  civ = o.civ === 'rome' ? 'rome' : 'gaul'; hour = [0, 1, 2].includes(o.hour) ? o.hour : 0; state = BIT[o.state] ? o.state : 'pre'; towns = [towns[0], ...(o.t || []).map(([n, x, z]) => ({ n: String(n), x: +x, z: +z }))]; for (const [id, x, z, a, v, h] of o.b || []) if (TYPE[id]) add(id, +x, +z, +a, +v, +h, true); for (const [a, b, c, d] of o.r || []) addRoad([+a, +b], [+c, +d], true);
  at = o.at || 0; world.dirty(0, 0, HALF); wild.cells.clear(); wild.last = null; network(); instant(state); miniature(); ui(); ready = true;
}
async function cloud() { ready = true; miniature(); let db = null; try { db = await window.claude?.use?.('db'); } catch { /* sans base */ } if (!db) return; const doc = db.doc('parties/monde'); try { const s = await doc.get(); if (s.metadata?.fromCache && !s.exists) return; const d = s.exists ? s.data() : null; if (d?.json && d.at > at && !tr) restore(d.json); col = doc; if (at && (!d || at > d.at)) send(); } catch (e) { console.warn('Lecture en ligne impossible', e); } }

window.scene3d = { h: height, go: s => { if (s !== 'pre') civ = s; go(s); }, scene, instant: s => { if (s !== 'pre') civ = s; instant(s); ui(); }, hour: h => { hour = lightAt = h; applyLight(1); ui(); }, look: (p, t) => { touched = true; cam.position.set(...p); ctl.target.set(...t); ctl.update(); }, sim, draw, info: renderer.info, get busy() { return busy; }, pick, add, addRoad, badRoad, check, rectOf, world, wild, flyTo, cam, ctl, settle: () => { view(); placeSun(); let n = 0; do world.update(cam, scene.fog.far, 200); while (world.late && n++ < 60); wild.last = null; wild.update(ctl.target.x, ctl.target.z, cam.position.distanceTo(ctl.target)); hud(); nearLamps(); renderer.shadowMap.needsUpdate = true; }, get placed() { return placed; }, get roads() { return roads; }, get towns() { return towns; }, get mode() { return mode; }, get flying() { return !!fly; }, tris: () => renderer.info.render.triangles, get ghostAt() { return mode && [mode.x, mode.z, mode.err]; } };
boot().catch(e => { console.error(e); $('etape').textContent = 'La scène n’a pas pu démarrer sur cet appareil.'; });
