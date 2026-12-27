import * as T from 'three';
import { MapControls } from 'three/addons/MapControls.js';
import { Kit } from './kit.js';
import * as B from './buildings.js';
import { uni, height, riverZ, smooth, makeTerrain, makeWater, makeSky, paintGround, blankTexture, buildingMaterial, FLAT } from './world.js';
import { buildNature, AQ } from './nature.js';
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
  return h;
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
const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 1.5, 900), ctl = new MapControls(cam, $('vue')); scene.fog = new T.Fog(env.fog, env.fogR.x, env.fogR.y);
const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#fff', '#888', 1.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 3072); Object.assign(sun.shadow.camera, { left: -74, right: 74, top: 62, bottom: -62, near: 10, far: 330 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.09; scene.add(sun, sun.target, hemi); sun.target.position.set(2, 0, 12);
const lamps = [[0, 5, 8, 60], [-20, 5, 2, 40], [22, 5, 4, 45]].map(([x, y, z, i]) => { const l = new T.PointLight('#ff9a3c', 0, 32, 1.7); l.position.set(x, y + 2, z); l.userData.i = i; scene.add(l); return l; });
Object.assign(ctl, { enableDamping: true, dampingFactor: 0.08, minDistance: 16, maxDistance: 185, maxPolarAngle: 1.36, minPolarAngle: 0.25, zoomToCursor: true, screenSpacePanning: false, rotateSpeed: 0.6 });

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
const HMAX = 220, hg = new T.BufferGeometry(); hg.setAttribute('position', new T.BufferAttribute(new Float32Array(HMAX * 3), 3)); hg.setAttribute('s', new T.BufferAttribute(new Float32Array(HMAX), 1));
const hm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { h: { value: 1 }, n: uni.night, t: uni.time }, vertexShader: 'attribute float s;uniform float h,n,t;varying float v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec4 q=projectionMatrix*vec4(p.xy,min(p.z+1.2+s*4.,-2.),1.);v=n*(.85+.15*sin(t*9.+position.x*7.+position.z*3.));gl_Position=projectionMatrix*p;gl_Position.z=q.z/q.w*gl_Position.w;gl_PointSize=s*4.4*h/-p.z;}', fragmentShader: 'varying float v;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=pow(1.-r,2.4);gl_FragColor=vec4(vec3(1.,.55,.16)*a*v*.62,1.);\n#include <colorspace_fragment>\n}' });
const halo = new T.Points(hg, hm); halo.frustumCulled = false; halo.renderOrder = 2; scene.add(halo);

/* ---------- construction de la scène ---------- */
const mat = buildingMaterial(), plots = []; let nature, people, animals, boats = {}, state = 'pre', civ = 'gaul', emitters = [], busy = false; const ground = {};
const step = async (p, t) => { $('barre').style.width = p + '%'; $('etape').textContent = t; await tick(); };
function make(def, i, s) {
  const [x, z, ry, st, y0] = def, d = st[s]; if (!d) return null; const k = new Kit(i * 31 + s.length * 7 + s.charCodeAt(0)); d[0](k);
  const g = k.build(), m = new T.Mesh(g, mat), y = y0 ?? height(x, z); m.position.set(x, Math.abs(x) < 30 && z > 28 && z < 45 ? FLAT : y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; m.visible = false; m.updateMatrixWorld(); scene.add(m);
  const em = k.em.map(e => { const v = new T.Vector3(e.x, e.y, e.z).applyMatrix4(m.matrixWorld); return { type: e.type, x: v.x, y: v.y, z: v.z, s: e.s, acc: Math.random() }; });
  return { m, em, name: d[1], text: d[2], box: new T.Box3().setFromObject(m) };
}
function collect() { emitters = plots.flatMap(p => p.on ? p.on.em : []); let i = 0; for (const e of emitters) if (e.type === 'halo' && i < HMAX) { hg.attributes.position.setXYZ(i, e.x, e.y, e.z); hg.attributes.s.setX(i++, e.s); } hg.setDrawRange(0, i); hg.attributes.position.needsUpdate = hg.attributes.s.needsUpdate = true; }

async function boot() {
  await step(6, 'La rivière creuse sa vallée'); scene.add(makeSky(env), makeTerrain()); scene.add(makeWater(env));
  await step(22, 'La forêt pousse'); nature = buildNature(scene, mat, phone);
  const N = PLOTS.length; for (const [s, a, t] of [['pre', 34, 'Le campement s’installe'], ['gaul', 44, 'Les Gaulois taillent leurs palissades'], ['rome', 60, 'Les Romains posent leurs tuiles']]) { await step(a, t); for (let i = 0; i < N; i++) { plots[i] ||= { d: Math.hypot(PLOTS[i][0], PLOTS[i][1] - 2) }; plots[i][s] = make(PLOTS[i], i, s); if (i % 8 === 7) await step(a + 14 * i / N, t); } }
  await step(80, 'Les chemins se tracent'); uni.texA.value = uni.texB.value = blankTexture(); for (const s of ['pre', 'gaul', 'rome']) { ground[s] = paintGround(s); renderer.initTexture(ground[s]); await tick(); }
  await step(94, 'Les habitants arrivent'); people = buildPeople(scene, mat, surface); animals = buildAnimals(scene, mat, people.groundY);
  for (const s of ['pre', 'gaul', 'rome']) { const k = new Kit(9); B.boat(k, s); const m = new T.Mesh(k.build(0), mat); m.visible = false; m.castShadow = true; scene.add(m); boats[s] = m; }
  const start = window.claude?.hot?.data || {}; civ = start.civ === 'rome' ? 'rome' : 'gaul'; hour = lightAt = [0, 1, 2].includes(start.hour) ? start.hour : 0; instant(BIT[start.state] ? start.state : 'pre'); ui(); window.claude?.hot?.snapshot?.(() => ({ civ, state, hour }));
  applyLight(1); sun.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; renderer.compile(scene, cam); renderer.render(scene, cam); await step(100, 'Bienvenue'); document.body.classList.add('pret'); last = performance.now(); requestAnimationFrame(frame);
}
function instant(s) {
  state = s; for (const p of plots) { for (const k in BIT) if (p[k]) { p[k].m.visible = k === s; p[k].m.scale.setScalar(1); } p.on = p[s]; } nature.set(BIT[s]); uni.texA.value = uni.texB.value = ground[s]; uni.wave.value = 1e4; people.populate(s); animals.populate(s); for (const k in boats) boats[k].visible = k === s; collect(); renderer.shadowMap.needsUpdate = true;
}

/* ---------- changement d'époque ---------- */
let tr = null;
function go(to) {
  if (busy || to === state) return; closeCard(); if (calm) { instant(to); ui(); announce(); return; }
  busy = true; tr = { from: state, to, t: 0, swap: false }; uni.texA.value = ground[state]; uni.texB.value = ground[to]; uni.wave.value = -4; for (const p of plots) p.k = 0; state = to; ui(); announce();
}
const back = t => { const c = 1.9, u = t - 1; return 1 + (c + 1) * u ** 3 + c * u * u; };
function transition(dt) {
  tr.t += dt; const R = Math.max(-4, tr.t - 0.25) ** 1.18 * 21; uni.wave.value = R; nature.wave(BIT[tr.from], BIT[tr.to], R); let done = R > 150, changed = false;
  plots.forEach((p, i) => {
    if (p.k >= 1.35 || R < p.d) { if (p.k < 1.35) done = false; return; } const a = p[tr.from], b = p[tr.to];
    if (!p.k) { p.k = 1e-3; const [x, z] = PLOTS[i], bb = (b || a)?.box; if (bb) { const w = Math.min(9, (bb.max.x - bb.min.x) / 2), d = Math.min(9, (bb.max.z - bb.min.z) / 2); for (let j = 0; j < 13; j++) { const an = j / 13 * 6.283, q = 0.7 + Math.random() * 0.3; smoke.add({ x: x + Math.cos(an) * w * q, y: height(x, z) + 0.6, z: z + Math.sin(an) * d * q, vx: Math.cos(an) * 3, vy: 1.5 + Math.random() * 2, vz: Math.sin(an) * 3, dr: 1.3, l: 1.1 + Math.random() * 0.8, s0: 2.2, s1: 6.5, a: 0.62, tone: 1 }); } } }
    p.k += dt; done = false; if (a) { const k = Math.min(1, p.k / 0.38); a.m.scale.set(1 + k * 0.08, Math.max(1e-3, 1 - k * k), 1 + k * 0.08); if (k >= 1 && a.m.visible) { a.m.visible = false; p.on = null; changed = true; } }
    if (b && p.k > 0.26) { const k = Math.min(1, (p.k - 0.26) / 0.85), e = back(k); b.m.visible = true; b.m.scale.set(0.86 + 0.14 * Math.min(1, k * 1.6), Math.max(1e-3, e), 0.86 + 0.14 * Math.min(1, k * 1.6)); if (k >= 1) { b.m.scale.setScalar(1); if (p.on !== b) { p.on = b; changed = true; } } }
  });
  if (!tr.swap && tr.t > 1.5) { tr.swap = true; people.populate(tr.to); animals.populate(tr.to); for (const k in boats) boats[k].visible = k === tr.to; } if (changed) collect();
  crowd = tr.swap ? Math.min(1, (tr.t - 1.5) / 0.8) : Math.max(0.001, 1 - tr.t / 1.4); if (done && tr.t > 2.5) { crowd = 1; for (const p of plots) p.on = p[tr.to]; nature.set(BIT[tr.to]); uni.wave.value = 1e4; uni.texA.value = ground[tr.to]; collect(); tr = null; busy = false; ui(); }
}

/* ---------- jour, soir, nuit ---------- */
let hour = 0, lightAt = 0, crowd = 1;
function applyLight(k) {
  lightAt += (hour - lightAt) * k; const i = Math.min(1, Math.floor(lightAt)), f = lightAt - i, a = LIGHT[i], b = LIGHT[i + 1], n = q => a[q] + (b[q] - a[q]) * f, col = (o, q) => o.copy(a[q]).lerp(b[q], f);
  const dip = i === 1 ? 1 - Math.sin(f * Math.PI) * 0.85 : 1; col(sun.color, 'sun'); sun.intensity = n('sI') * dip; const d = i === 1 && f > 0.5 ? b.dir : i === 1 ? a.dir : a.dir.map((v, j) => v + (b.dir[j] - v) * f); env.sunDir.set(...d).normalize(); sun.position.copy(sun.target.position).addScaledVector(env.sunDir, 165);
  col(hemi.color, 'sky'); col(hemi.groundColor, 'gnd'); hemi.intensity = n('hI'); col(env.top, 'top'); col(env.fog, 'hor'); scene.fog.color.copy(env.fog); env.sky.copy(env.top).lerp(env.fog, 0.5); env.sunCol.copy(sun.color).multiplyScalar(Math.min(1, sun.intensity / 3)); uni.night.value = n('night'); env.lit.value = n('lit'); renderer.toneMappingExposure = n('exp'); for (const l of lamps) l.intensity = l.userData.i * uni.night.value;
}

/* ---------- boucle ---------- */
let last = 0, frames = 0, slow = 0, every = phone ? 2 : 1; const ndc = new T.Vector2(), ray = new T.Raycaster();
function sim(dt) {
  uni.time.value += dt; const t = uni.time.value; if (Math.abs(hour - lightAt) > 1e-3) applyLight(1 - Math.exp(-dt * 2.4)); if (tr) transition(dt); people.update(t, dt, crowd); animals.update(t, crowd);
  for (const e of emitters) { if (e.type === 'halo') continue; e.acc += dt * (e.type === 'fire' ? 13 : 1.7 * Math.max(0.6, e.s)); while (e.acc > 1) { e.acc--; const q = () => Math.random() - 0.5; if (e.type === 'fire') flame.add({ x: e.x + q() * e.s * 0.8, y: e.y, z: e.z + q() * e.s * 0.8, vx: q() * 0.4, vy: 1.7 + Math.random() * 1.2, vz: q() * 0.4, l: 0.55 + Math.random() * 0.45, s0: 1.3 * e.s, s1: 0.25 * e.s, a: 0.75 }); else smoke.add({ x: e.x + q() * 0.3, y: e.y, z: e.z + q() * 0.3, vx: 0.5 + q() * 0.3, vy: 1.1 + Math.random() * 0.4, vz: -0.15 + q() * 0.3, l: 3.4 + Math.random() * 1.6, s0: 0.7 * e.s, s1: 3 * e.s, a: 0.34 }); } }
  smoke.step(dt); flame.step(dt); const bt = boats[state]; if (bt) { const u = Math.sin(t * 0.035 + 0.35), x = u * 78, f = Math.cos(t * 0.035 + 0.35) > 0 ? 0 : Math.PI, z = riverZ(x) + 3.1 * smooth(7, 14, x) * smooth(40, 32, x); bt.position.set(x, 0.32 + Math.sin(t * 1.6) * 0.05, z); bt.rotation.set(Math.sin(t * 1.2) * 0.04, f, 0); }
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; if (document.hidden) return; sim(dt);
  if (fly) { fly.k = Math.min(1, fly.k + dt / 1.1); const e = fly.k * fly.k * (3 - 2 * fly.k); cam.position.lerpVectors(fly.p0, fly.p, e); ctl.target.lerpVectors(fly.t0, fly.t, e); if (fly.k >= 1) fly = null; } else if (!touched && !calm) { const o = cam.position.clone().sub(ctl.target); o.applyAxisAngle(new T.Vector3(0, 1, 0), dt * 0.018 * Math.cos(uni.time.value * 0.06)); cam.position.copy(ctl.target).add(o); }
  ctl.update(); const t = ctl.target, cx = Math.min(70, Math.max(-75, t.x)), cz = Math.min(84, Math.max(-60, t.z)); cam.position.x += cx - t.x; cam.position.z += cz - t.z; t.x = cx; t.z = cz; const g = height(cam.position.x, cam.position.z) + 3; if (cam.position.y < g) cam.position.y = g;
  for (const p of plots) if (p.on) { const b = p.on.box, c = cam.position; if (b.max.x - b.min.x < 21 && b.max.z - b.min.z < 26 && c.y < b.max.y + 1.5 && c.x > b.min.x - 1 && c.x < b.max.x + 1 && c.z > b.min.z - 1 && c.z < b.max.z + 1) c.y += (b.max.y + 1.6 - c.y) * Math.min(1, dt * 7); } // ne jamais traverser un toit
  draw(); frames++; if (raw < 0.2 && frames > 30 && !tr) { slow += (raw * 1000 - (slow || 16)) * 0.05; if (frames % 90 === 0 && slow > 27) { if (ratio > 1.05) { ratio = Math.max(1, ratio - 0.25); renderer.setPixelRatio(ratio); resize(); } else if (every < 4) every++; slow = 0; } }
}
function draw() { const h = renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)); smoke.m.uniforms.h.value = flame.m.uniforms.h.value = hm.uniforms.h.value = h; if (frames % every === 0 || tr) renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); }

/* ---------- interface ---------- */
function ui() {
  const s = STATE[state], next = state === 'pre' ? civ : 'pre'; document.documentElement.style.setProperty('--acc', STATE[civ].color); $('age').textContent = s.age; $('date').textContent = s.date; $('pop').textContent = `${COUNT[state]} habitants`; for (const c of ['gaul', 'rome']) $(c).setAttribute('aria-pressed', c === civ);
  $('passer').textContent = state === 'pre' ? `Passer à l’Antiquité` : 'Revenir à la Préhistoire'; $('passer').classList.toggle('doux', state !== 'pre'); for (const b of ['passer', 'gaul', 'rome']) $(b).disabled = busy; const L = ['Jour', 'Soir', 'Nuit']; $('heure').lastElementChild.textContent = L[hour]; $('heure').dataset.h = hour; $('heure').setAttribute('aria-label', `Moment : ${L[hour]}. Changer`);
}
function announce() { const s = STATE[state], a = $('annonce'); a.querySelector('b').textContent = s.who; a.querySelector('span').textContent = `${s.age}, ${s.date}`; a.classList.remove('vu'); void a.offsetWidth; a.classList.add('vu'); }
const closeCard = () => { $('fiche').hidden = true; ring.visible = false; };
$('passer').onclick = () => go(state === 'pre' ? civ : 'pre'); for (const c of ['gaul', 'rome']) $(c).onclick = () => { if (busy) return; civ = c; if (state !== 'pre' && state !== c) go(c); else ui(); };
$('heure').onclick = () => { hour = (hour + 1) % 3; ui(); }; $('centre').onclick = () => { const h = home(); fly = { k: 0, p0: cam.position.clone(), t0: ctl.target.clone(), ...h }; closeCard(); }; $('fermer').onclick = closeCard;
const ring = new T.Mesh(new T.RingGeometry(0.93, 1, 64).rotateX(-H), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.9, depthTest: false, side: T.DoubleSide, fog: false })); ring.visible = false; ring.renderOrder = 4; scene.add(ring);
let down = null; const cv = $('vue'); cv.addEventListener('pointerdown', e => { down = e.isPrimary ? [e.clientX, e.clientY, performance.now()] : null; touched = true; fly = null; $('aide').classList.add('parti'); }); cv.addEventListener('wheel', () => { touched = true; fly = null; $('aide').classList.add('parti'); }, { passive: true });
cv.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8 || performance.now() - down[2] > 450) return; pick(e.clientX, e.clientY); });
function pick(x, y) {
  if (tr) return; ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, cam); const hit = plots.filter(p => p.on && ray.ray.intersectsBox(p.on.box)).map(p => p.on), r = ray.intersectObjects(hit.map(h => h.m))[0]; if (!r) return closeCard();
  const b = hit.find(h => h.m === r.object), c = b.box.getCenter(new T.Vector3()), s = b.box.getSize(new T.Vector3()); $('nom').textContent = b.name; $('texte').textContent = b.text; $('fiche').hidden = false; ring.position.set(c.x, Math.max(2.15, height(c.x, c.z) + 0.15), c.z); ring.scale.setScalar(Math.min(17, Math.max(s.x, s.z) * 0.58)); ring.visible = true;
}
addEventListener('keydown', e => { if (e.key === 'Escape') closeCard(); });
window.scene3d = { go: s => { if (s !== 'pre') civ = s; go(s); }, scene, instant: s => { if (s !== 'pre') civ = s; instant(s); ui(); }, hour: h => { hour = lightAt = h; applyLight(1); ui(); }, look: (p, t) => { touched = true; cam.position.set(...p); ctl.target.set(...t); ctl.update(); }, sim, draw, info: renderer.info, get busy() { return busy; }, pick };
boot().catch(e => { console.error(e); $('etape').textContent = 'La scène n’a pas pu démarrer sur cet appareil.'; });
