// Terrain, rivière, ciel, végétation et sols peints.
import * as T from 'three';
import { rng } from './kit.js';

export const WATER = 0.35, FLAT = 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 5, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 9) * 0.17;

export const riverZ = x => 38 + 5.5 * Math.sin(x * 0.03 + 0.5) + 14 * smooth(50, 170, Math.abs(x)) * Math.sin(x * 0.017);
export function height(x, z) {
  const d = Math.abs(z - riverZ(x)), r = Math.hypot(x * 0.85, z * (z > 0 ? 0.8 : 1));
  let hills = smooth(72, 190, r) * (4 + 26 * fbm(x * 0.013 + 3, z * 0.013 + 7));
  hills += smooth(150, 330, -z + Math.abs(x) * 0.25) * (18 + 70 * Math.abs(fbm(x * 0.009, z * 0.009 + 20)));
  if (z > 60) hills *= 0.45;
  hills *= smooth(9, 90, d);
  const h = FLAT + hills + smooth(55, 80, r) * (noise(x * 0.09, z * 0.09) - 0.5) * 1.6 * smooth(10, 20, d);
  const bank = 6.6 + (noise(x * 0.12, z > riverZ(x) ? 3 : 9) - 0.5) * 2.2;
  return -2.6 + (h + 2.6) * smooth(bank - 2.2, bank + 4, d);
}

export const uni = { night: { value: 0 }, time: { value: 0 }, wave: { value: 1e4 }, texA: { value: null }, texB: { value: null } };

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

// matériau commun à toutes les constructions : couleur par sommet, grain, lumière des fenêtres la nuit
export function buildingMaterial() {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uNight = uni.night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;varying float vGlow;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;vP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;varying float vGlow;varying vec3 vP;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gr=vn(vP.xz*1.7+vP.y*2.3)*.6+vn(vec2(vP.x+vP.z,vP.y)*6.)*.4;diffuseColor.rgb*=.9+.2*gr;if(vGlow>.8&&vGlow<1.5)diffuseColor.rgb*=mix(vec3(.3,.26,.27),vec3(1.),uNight);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vGlow*(.05+uNight*1.55);');
  };
  return m;
}

/* ---------- terrain ---------- */
export const TEX = { x0: -80, z0: -58, w: 160, d: 160 };
export function makeTerrain() {
  const N = 230, w = u => 78 * u + 262 * Math.sign(u) * Math.abs(u) ** 4.5, P = [], C = [], I = [], c = new T.Color();
  const col = { a: new T.Color('#7fb23f'), b: new T.Color('#a5c850'), c: new T.Color('#5f9a38'), dry: new T.Color('#d3c469'), sand: new T.Color('#ead399'), bed: new T.Color('#a89a6a'), rock: new T.Color('#a89e90'), snow: new T.Color('#f5f8fb') };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = w(i / N * 2 - 1), z = w(j / N * 2 - 1) + 8, y = height(x, z); P.push(x, y, z); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2], f = fbm(x * 0.035, z * 0.035), q = noise(x * 0.4, z * 0.4), ny = n.getY(i / 3);
    c.copy(col.a).lerp(col.b, smooth(0.42, 0.72, f)).lerp(col.c, smooth(0.5, 0.2, f)).lerp(col.dry, smooth(0.62, 0.85, fbm(x * 0.02 + 40, z * 0.02)) * 0.55);
    c.multiplyScalar(0.93 + q * 0.14);
    c.lerp(col.rock, smooth(0.86, 0.68, ny) * smooth(8, 26, y)).lerp(col.rock, smooth(45, 62, y)).lerp(col.snow, smooth(58, 72, y + q * 8));
    c.lerp(col.sand, smooth(1.85, 1.2, y + q * 0.3)).lerp(col.bed, smooth(0.1, -1.2, y));
    C.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tA: uni.texA, tB: uni.texB, uWave: uni.wave });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform sampler2D tA,tB;uniform float uWave;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float g1=vn(vP.xz*2.6),g2=vn(vP.xz*9.);
        diffuseColor.rgb*=.88+.16*g1+.12*g2;
        vec2 uv=vec2((vP.x-(${TEX.x0}.))/${TEX.w}.,(vP.z-(${TEX.z0}.))/${TEX.d}.);
        if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){
          float w=length(vP.xz-vec2(0.,2.))+vn(vP.xz*.5)*4.;
          vec4 a=texture2D(tA,uv),b=texture2D(tB,uv);
          vec4 t=mix(b,a,smoothstep(uWave-3.,uWave+1.,w));
          float al=clamp(t.a*(1.15+.0)-(1.-t.a)*(g1-.4)*.9,0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb*(.9+.12*g1+.08*g2),al);
        }`);
  };
  const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; return mesh;
}

/* ---------- rivière ---------- */
export function makeWater(env) {
  const P = [], D = [], I = [], nx = 260, nz = 16;
  for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, x = 90 * u + 250 * u ** 5; for (let j = 0; j <= nz; j++) { const z = riverZ(x) + (j / nz * 2 - 1) * 13; P.push(x, WATER, z); D.push(WATER - height(x, z)); } }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j; I.push(a, a + 1, a + nz + 1, a + 1, a + nz + 2, a + nz + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('dep', new T.Float32BufferAttribute(D, 1)); g.setIndex(I);
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: uni.time, uNight: uni.night, sky: { value: env.sky }, sun: { value: env.sunDir }, sunC: { value: env.sunCol }, fogC: { value: env.fog }, fogR: { value: env.fogR }, lit: env.lit },
    vertexShader: 'attribute float dep;varying float vD;varying vec3 vP;void main(){vD=dep;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: NOISE + `
      uniform float uT,uNight,lit;uniform vec3 sky,sun,sunC,fogC;uniform vec2 fogR;varying float vD;varying vec3 vP;
      float wv(vec2 p){return vn(p*vec2(.45,1.1)+vec2(uT*.7,0.))*.6+vn(p*vec2(1.3,2.4)+vec2(uT*1.1,uT*.25))*.3+vn(p*3.7-vec2(uT*.6,uT*.4))*.14;}
      void main(){
        vec2 p=vP.xz;float e=.25,h=wv(p);vec3 n=normalize(vec3((h-wv(p+vec2(e,0.)))*.55,1.*e*2.4,(h-wv(p+vec2(0.,e)))*.55));
        vec3 v=normalize(cameraPosition-vP);float d=clamp(vD/2.4,0.,1.);
        vec3 c=mix(vec3(.13,.56,.55),vec3(.015,.17,.34),smoothstep(.05,1.,d));c*=.8+.5*h;
        float f=pow(1.-max(dot(n,v),0.),3.);c=mix(c*lit,sky,clamp(.08+f*.75,0.,1.));
        float sp=pow(max(dot(reflect(-sun,n),v),0.),90.);c+=sunC*sp*.9;
        float edge=vD+(vn(p*1.6+vec2(uT*.35,0.))-.5)*.5;
        float foam=smoothstep(.34,.12,edge)*smoothstep(-.12,.06,edge)*.75;
        c=mix(c,vec3(.95,.98,1.)*(lit*.9+.05),foam);
        float a=smoothstep(-.05,.25,vD)*mix(.72,.96,d);a=max(a,foam*.8);
        float fg=smoothstep(fogR.x,fogR.y,length(cameraPosition-vP));c=mix(c,fogC,fg);
        gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const w = new T.Mesh(g, m); w.renderOrder = 1; return w;
}

/* ---------- ciel ---------- */
export function makeSky(env) {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: env.top }, hor: { value: env.fog }, sun: { value: env.sunDir }, sunC: { value: env.sunCol }, uT: uni.time, uNight: uni.night },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.9999;}',
    fragmentShader: NOISE + `varying vec3 d;uniform vec3 top,hor,sun,sunC;uniform float uT,uNight;
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,top,pow(y,.55));
        float s=max(dot(n,sun),0.);c+=sunC*(pow(s,600.)*4.+pow(s,14.)*.18);
        vec2 q=n.xz/(n.y+.18)*1.6+uT*.006;float k=vn(q)*.5+vn(q*2.1)*.27+vn(q*4.3)*.15+vn(q*9.)*.08;
        c=mix(c,mix(hor,vec3(1.),.6)*(1.-uNight*.85),smoothstep(.52,.78,k)*smoothstep(.02,.2,n.y)*.8);
        vec2 g=floor(n.xz/(n.y+.3)*90.);c+=step(.992,h21(g))*uNight*smoothstep(.05,.3,n.y)*.8;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const s = new T.Mesh(new T.SphereGeometry(600, 24, 16), m); s.frustumCulled = false; s.renderOrder = -1; return s;
}

/* ---------- sols peints ---------- */
export const EDGES = { // rues : utilisées par la peinture et par les habitants
  N: { W0: [-39, 2], W: [-26, 2], A: [-13, 2], CW: [-7, 2], CE: [7, 2], CN: [0, -5.7], CS: [0, 9.4], B: [13, 2], E: [26, 2], E0: [39, 2], S: [0, 19], A3: [-13, 19], B3: [13, 19], A2: [-13, -29], N0: [0, -31], B2: [13, -29], A1: [-13, -10], B1: [13, -10], K: [0, 28], Q: [0, 53], Q1: [0, 55.5], F1: [-34, 55], F2: [34, 55], X1: [52, -6], W1: [-54, 4], D: [22, 32] },
  L: [['W1', 'W0'], ['W0', 'W'], ['W', 'A'], ['A', 'CW'], ['CW', 'CN'], ['CW', 'CS'], ['CN', 'CE'], ['CS', 'CE'], ['CE', 'B'], ['B', 'E'], ['E', 'E0'], ['CS', 'S'], ['S', 'A3'], ['S', 'B3'], ['A3', 'A'], ['B3', 'B'], ['A', 'A1'], ['A1', 'A2'], ['B', 'B1'], ['B1', 'B2'], ['A2', 'N0'], ['N0', 'B2'], ['S', 'K'], ['K', 'Q'], ['Q', 'Q1'], ['Q1', 'F1'], ['Q1', 'F2'], ['E0', 'X1'], ['B3', 'D']],
};
const RES = 2048;
export function paintGround(state) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = RES; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(RES / TEX.w, RES / TEX.d); x.translate(-TEX.x0, -TEX.z0); x.lineCap = x.lineJoin = 'round'; return x; };
  const c = mk(), m = mk(), r = rng(state.length * 77 + state.charCodeAt(0));
  const under = { pre: '#a98d58', gaul: '#b3935d', rome: '#b9a47c' }[state];
  c.fillStyle = under; c.fillRect(TEX.x0, TEX.z0, TEX.w, TEX.d);
  const { N, L } = EDGES, wob = (a, b) => [(a[0] + b[0]) / 2 + (r() - 0.5) * 2.4, (a[1] + b[1]) / 2 + (r() - 0.5) * 2.4];
  const road = (a, b, w, col, al = 1, straight = false) => { const q = straight ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : wob(a, b); for (const [x, s, ww] of [[m, `rgba(255,255,255,${al * 0.45})`, w * 1.35], [m, `rgba(255,255,255,${al})`, w], [c, col, w]]) { x.strokeStyle = s; x.lineWidth = ww; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...q, ...b); x.stroke(); } return q; };
  const blob = (x, z, rr, col, al = 1) => { for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rr * 0.6, s = rr * (0.35 + r() * 0.3); m.fillStyle = `rgba(255,255,255,${al * 0.5})`; m.beginPath(); m.arc(x + Math.cos(a) * d, z + Math.sin(a) * d, s, 0, 7); m.fill(); if (col) { c.fillStyle = col; c.globalAlpha = 0.4; c.beginPath(); c.arc(x + Math.cos(a) * d, z + Math.sin(a) * d, s, 0, 7); c.fill(); c.globalAlpha = 1; } } };
  const rect = (x, z, w, d, col, al = 1, ry = 0) => { for (const [g, f] of [[c, col], [m, `rgba(255,255,255,${al})`]]) { g.save(); g.translate(x, z); g.rotate(-ry); g.fillStyle = f; g.fillRect(-w / 2, -d / 2, w, d); g.restore(); } };
  const specks = (n, cols, s) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[Math.floor(r() * cols.length)]; c.globalAlpha = 0.5; const x = TEX.x0 + r() * TEX.w, z = TEX.z0 + r() * TEX.d; c.beginPath(); c.ellipse(x, z, s * (0.5 + r()), s * (0.3 + r() * 0.5), r() * 3, 0, 7); c.fill(); } c.globalAlpha = 1; };
  if (state === 'pre') {
    specks(9000, ['#8f7443', '#c0a46c', '#9b8a55'], 0.3);
    blob(0, 2, 13, '#b09257', 0.85); for (const [x, z] of [[-14, -6], [14, -5], [-13, 13], [13, 13], [0, -15], [-23, 2], [24, 4]]) { blob(x, z, 5.5, null, 0.55); road([0, 2], [x, z], 1.7, '#ab8d55', 0.6); }
    road([0, 8], [0, 30], 2, '#ab8d55', 0.75); road([0, 52], [6, 72], 1.6, '#ab8d55', 0.5); road([-23, 2], [-60, 6], 1.5, '#ab8d55', 0.45);
  } else if (state === 'gaul') {
    specks(14000, ['#94774a', '#c7a873', '#a3895a', '#d2b886'], 0.28);
    blob(0, 2, 14, '#bd9c66', 1); for (const [a, b] of L) { const A = N[a], B = N[b], q = road(A, B, 3.7, '#b8965f', 1); c.strokeStyle = '#96774a'; c.globalAlpha = 0.45; c.lineWidth = 0.3; for (const s of [-0.75, 0.75]) { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / l * s, nz = (B[0] - A[0]) / l * s; c.beginPath(); c.moveTo(A[0] + nx, A[1] + nz); c.quadraticCurveTo(q[0] + nx, q[1] + nz, B[0] + nx, B[1] + nz); c.stroke(); } c.globalAlpha = 1; }
    for (const [x, z] of [[-24, -14], [24, -6], [-21, 10], [23, 10], [58, -20], [-24, -4], [22, 26], [22, -18], [0, 68]]) blob(x, z, 7.5, null, 0.5);
  } else {
    // dalles irrégulières des voies romaines, grandes dalles du forum
    for (const [a, b] of L) { const out = ['W1', 'X1', 'F1', 'F2'].includes(b) || a === 'W1'; road(N[a], N[b], out ? 3.8 : 5, '#8f8878', 1, true); }
    const pave = (A, B, w) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l; for (let s = 0; s < l; s += 0.78) for (let t = -w / 2 + 0.4; t < w / 2; t += 0.8) { const x = A[0] + ux * s - uz * t + (r() - 0.5) * 0.2, z = A[1] + uz * s + ux * t + (r() - 0.5) * 0.2, edge = Math.abs(t) > w / 2 - 0.65; c.fillStyle = edge ? '#e6dcc6' : ['#cfc6b4', '#c2b8a4', '#d9d0bd', '#b9ae9a'][Math.floor(r() * 4)]; c.beginPath(); const R = 0.41, k = 6; for (let i = 0; i < k; i++) { const an = i / k * 6.283 + r() * 0.35; c.lineTo(x + Math.cos(an) * R * (0.88 + r() * 0.2), z + Math.sin(an) * R * (0.88 + r() * 0.2)); } c.fill(); } };
    for (const [a, b] of L) { const out = ['W1', 'X1', 'F1', 'F2'].includes(b) || a === 'W1'; pave(N[a], N[b], out ? 3.6 : 4.8); }
    const slab = (x, z, w, d, s, cols) => { rect(x, z, w + 0.5, d + 0.5, '#a89f8c', 1); for (let i = 0; i < Math.round(w / s); i++) for (let j = 0; j < Math.round(d / s); j++) { c.fillStyle = cols[(i + j) % 2 ? 0 : 1 + Math.floor(r() * 2)]; c.fillRect(x - w / 2 + i * s + 0.06, z - d / 2 + j * s + 0.06, s - 0.12, s - 0.12); } };
    slab(0, 0.6, 22, 15.2, 1.52, ['#f1e6cf', '#dccfb4', '#d3a184']); slab(0, -17, 15, 20, 1.6, ['#e8dcc2', '#ddd0b4', '#e2d5ba']); slab(23, -5.6, 17, 13, 1.4, ['#e8dcc2', '#ddd0b4', '#d8c7a6']); slab(22.5, 11.4, 15, 14, 1.4, ['#e8dcc2', '#cfe0dc', '#ddd0b4']);
    for (const [x, z, w, d] of [[-24, -17, 18, 17], [-22, 11, 16, 9]]) rect(x, z, w, d, '#cdb98c', 0.7); blob(58, -20, 19, '#d6c08e', 0.95); blob(0, 68, 9, null, 0.5);
  }
  if (state !== 'pre') for (const s of [-1, 1]) for (const z of [64, 79]) if (z < 101) { rect(s * 25, z, 23, 13.6, state === 'gaul' ? '#a8864f' : '#a77a4c', 0.95); c.strokeStyle = '#8a6a3c'; c.lineWidth = 0.35; c.globalAlpha = 0.6; for (let q = -6.4; q < 6.6; q += 0.85) { c.beginPath(); c.moveTo(s * 25 - 11.3, z + q); c.lineTo(s * 25 + 11.3, z + q); c.stroke(); } c.globalAlpha = 1; }
  const a = c.getImageData(0, 0, RES, RES), b = m.getImageData(0, 0, RES, RES).data, d = a.data; for (let i = 3; i < d.length; i += 4) d[i] = b[i];
  const t = new T.DataTexture(new Uint8Array(d.buffer), RES, RES, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export function blankTexture() { const t = new T.DataTexture(new Uint8Array([160, 140, 90, 0]), 1, 1); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; }
