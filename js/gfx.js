// Matières peintes au démarrage, air et nuages communs à tous les matériaux, effets d'image.
import * as T from 'three';
import { rng } from './kit.js';

/* ---------- matières : quatre images répétables, un dessin par couche de couleur ---------- */
const gray = (n, draw) => { // un calque gris, dessiné en débordant proprement d'un bord à l'autre
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true });
  const wrap = (px, py, r, f) => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const X = px + i * n, Y = py + j * n; if (X > -r && X < n + r && Y > -r && Y < n + r) { x.save(); x.translate(X, Y); f(x); x.restore(); } } };
  draw(x, wrap); return x.getImageData(0, 0, n, n).data;
};
const tint = v => { const g = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${g},${g},${g})`; };
const texture = (d, w, h, o = {}) => { const t = new T.DataTexture(d, w, h, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; Object.assign(t, o); t.needsUpdate = true; return t; };
const lattice = (cells, seed) => { const r = rng(seed), L = new Float32Array(cells * cells); for (let i = 0; i < L.length; i++) L[i] = r(); return (u, v) => { const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const g = (p, q) => L[((q % cells) + cells) % cells * cells + ((p % cells) + cells) % cells]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }; };
const layers = (cells, n, seed) => { const L = Array.from({ length: n }, (_, i) => lattice(cells << i, seed + i)); return (u, v) => { let s = 0, a = 0.5, t = 0; for (const f of L) { s += f(u, v) * a; t += a; a *= 0.52; } return s / t; }; };
const cells = (n, seed) => { const r = rng(seed), P = Array.from({ length: n * n }, () => [r(), r()]); return (u, v) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const o = P[((j + q + n) % n) * n + (i + p + n) % n], d = Math.hypot(i + p + o[0] - x, j + q + o[1] - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b - a]; }; };

// bruit : une case de 4 points par unité, sur 64 unités
function noiseTexture() {
  const n = 256, d = new Uint8Array(n * n * 4), a = lattice(64, 3), b = lattice(64, 19), c = layers(4, 5, 31), w = cells(12, 7);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, u = i / n, v = j / n; d[o] = a(u, v) * 255; d[o + 1] = b(u, v) * 255; d[o + 2] = c(u, v) * 255; d[o + 3] = Math.min(1, w(u, v)[1] * 1.6) * 255; }
  return texture(d, n, n);
}
// sol : herbe, terre et cailloux, roche, touffes
function groundTexture() {
  const n = 512, r = rng(5), out = new Uint8Array(n * n * 4);
  const grass = gray(n, (x, wrap) => { x.fillStyle = tint(84); x.fillRect(0, 0, n, n); x.lineCap = 'round'; const big = layers(5, 3, 77); for (let i = 0; i < 9000; i++) { const px = r() * n, py = r() * n, t = i / 9000, l = 9 + r() * 17, a = -Math.PI / 2 + (r() - 0.5) * 2.3 + (big(px / n, py / n) - 0.5) * 3, bend = (r() - 0.5) * 9, g = 60 + t * 105 + (r() - 0.5) * 62 + (big(py / n, px / n) - 0.5) * 60; wrap(px, py, 30, c => { c.strokeStyle = tint(g); c.lineWidth = 1 + r() * 1.5; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a) * l * 0.5 + bend, Math.sin(a) * l * 0.5, Math.cos(a) * l, Math.sin(a) * l); c.stroke(); }); } });
  const dirt = gray(n, (x, wrap) => { x.fillStyle = tint(128); x.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { const s = 1 + r() ** 5 * 9, g = 95 + r() * 90, a = r() * 3, f = 0.6 + r() * 0.35; wrap(r() * n, r() * n, 24, c => { c.rotate(a); c.fillStyle = 'rgba(40,40,40,.45)'; c.beginPath(); c.ellipse(1, 1.4, s, s * f, 0, 0, 7); c.fill(); c.fillStyle = tint(g); c.beginPath(); c.ellipse(0, 0, s, s * f, 0, 0, 7); c.fill(); if (s > 3) { c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-s * 0.25, -s * 0.25, s * 0.5, s * 0.35, 0, 0, 7); c.fill(); } }); } });
  const f = layers(6, 6, 51), k = cells(7, 9), k2 = cells(19, 13), m = layers(4, 3, 88), fine = layers(24, 3, 61);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, u = i / n, v = j / n, wob = (f(u, v) - 0.5) * 0.09, q = k(u + wob + 1, v - wob + 1), q2 = k2(u + wob + 1, v + wob + 1); out[o] = grass[o]; out[o + 1] = Math.min(255, dirt[o] * (0.72 + 0.56 * fine(u, v))); out[o + 2] = 255 * Math.min(1, Math.max(0, (0.18 + 0.75 * f(u, v)) * (0.55 + 0.45 * Math.min(1, q[1] * 7)) * (0.72 + 0.28 * Math.min(1, q2[1] * 5)) + q[0] * 0.22)); out[o + 3] = m(u, v) * 255; }
  return texture(out, n, n, { anisotropy: 4 });
}
// constructions : pierres appareillées, bois, enduit, tuiles usées ; quatre mètres de côté
function wallTexture() {
  const n = 512, r = rng(15), out = new Uint8Array(n * n * 4);
  const stone = gray(n, x => { x.fillStyle = tint(70); x.fillRect(0, 0, n, n); const H = [40, 34, 46, 38, 32, 44, 40, 36, 48, 34, 42, 38, 40]; let y = 0; for (let j = 0; y < n; j++) { const h = j === H.length - 1 ? n - y : Math.min(H[j] ?? 40, n - y); let px = -r() * 60; const x0 = px; while (px < x0 + n) { let w = 44 + r() * 62; if (x0 + n - px - w < 36) w = x0 + n - px; const g = 140 + (r() - 0.5) * 74; for (const s of [0, n]) { x.fillStyle = tint(g); x.beginPath(); x.roundRect(px + s + 1.6, y + 1.6, w - 3.2, h - 3.2, 4); x.fill(); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(px + s + 3, y + 2, w - 6, 2.2); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(px + s + 3, y + h - 4.4, w - 6, 2.4); } px += w; } y += h; } });
  const wood = gray(n, x => { x.fillStyle = tint(128); x.fillRect(0, 0, n, n); for (let q = 0; q < 16; q++) { const g = 120 + (r() - 0.5) * 60; x.fillStyle = tint(g); x.fillRect(q * 32, 0, 32, n); for (let i = 0; i < 26; i++) { const px = q * 32 + 2 + r() * 28, w = 0.6 + r() * 1.6; x.strokeStyle = `rgba(${r() < 0.6 ? '20,20,20' : '240,240,240'},${0.1 + r() * 0.24})`; x.lineWidth = w; const a = (r() - 0.5) * 3; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + a, n * 0.33, px - a, n * 0.66, px, n); x.stroke(); } if (r() < 0.6) { const ky = r() * n; x.fillStyle = 'rgba(20,20,20,.4)'; x.beginPath(); x.ellipse(q * 32 + 16, ky, 3.4, 6, 0, 0, 7); x.fill(); } x.fillStyle = 'rgba(10,10,10,.6)'; x.fillRect(q * 32, 0, 1.8, n); } });
  const f = layers(5, 5, 101), g = layers(32, 3, 121), a = lattice(48, 131), b = lattice(3, 141), k = cells(9, 23), l = layers(8, 4, 151);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, u = i / n, v = j / n, fi = g(u, v); out[o] = stone[o] * (0.8 + 0.4 * fi); out[o + 1] = wood[o]; const run = a(u, 0.3) * 0.5 + b(u, v) * 0.5, cr = k(u + f(u, v) * 0.05 + 1, v + f(v, u) * 0.05 + 1)[1]; out[o + 2] = 255 * Math.min(1, Math.max(0, 0.22 + 0.42 * f(u, v) + 0.14 * run + 0.2 * fi - 0.12 * Math.max(0, 1 - cr * 30))); out[o + 3] = 255 * Math.min(1, Math.max(0, 0.1 + 0.55 * l(u, v) + 0.35 * fi)); }
  return texture(out, n, n, { anisotropy: 4 });
}
// eau : pente des vagues (rouge, vert), hauteur (bleu), écume (alpha)
function waterTexture() {
  const n = 256, H = new Float32Array(n * n), a = layers(6, 5, 201), w = cells(9, 33), out = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = a(i / n, j / n); H[j * n + i] = 1 - Math.abs(v * 2 - 1) * 1.1; }
  const at = (i, j) => H[((j + n) % n) * n + (i + n) % n]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4; out[o] = 127.5 + Math.max(-1, Math.min(1, (at(i - 1, j) - at(i + 1, j)) * 5)) * 127; out[o + 1] = 127.5 + Math.max(-1, Math.min(1, (at(i, j - 1) - at(i, j + 1)) * 5)) * 127; out[o + 2] = at(i, j) * 255; const c = w(i / n + (at(i, j) - 0.5) * 0.04 + 1, j / n + 1); out[o + 3] = 255 * Math.max(0, 1 - c[1] * 3.2); }
  return texture(out, n, n, { anisotropy: 4 });
}
// feuillages : huit dessins à découper, 256 points chacun ; la case 6 est pleine (troncs, pierres)
export const LEAF = { broad: 0, small: 1, bough: 2, grass: 3, bloom: 4, reed: 5, solid: 6, flower: 7 };
function leafTexture() {
  const S = 256, W = S * 4, Hh = S * 2, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d', { willReadFrequently: true }), r = rng(71);
  const cell = (i, f) => { x.save(); x.beginPath(); x.rect((i % 4) * S + 5, (i >> 2) * S + 5, S - 10, S - 10); x.clip(); x.translate((i % 4) * S + S / 2, (i >> 2) * S + S / 2); f(); x.restore(); };
  const leaf = (px, py, l, w, a, g) => { x.save(); x.translate(px, py); x.rotate(a); const q = x.createLinearGradient(0, -w, 0, w); q.addColorStop(0, tint(g + 34)); q.addColorStop(0.5, tint(g)); q.addColorStop(1, tint(g - 34)); x.fillStyle = q; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.45, -w, l, 0); x.quadraticCurveTo(l * 0.45, w, 0, 0); x.fill(); x.strokeStyle = `rgba(255,255,255,.18)`; x.lineWidth = 1; x.beginPath(); x.moveTo(2, 0); x.lineTo(l * 0.85, 0); x.stroke(); x.restore(); };
  const clump = (N, l0, l1, k) => { for (let i = 0; i < N; i++) { const t = i / N, a = r() * 6.283, d = Math.sqrt(r()) * 92 * (1 - t * 0.35), l = l0 + r() * (l1 - l0); leaf(Math.cos(a) * d * 1.02, Math.sin(a) * d * 0.94, l, l * k, a + (r() - 0.5) * 2.4, 96 + t * 104 + (r() - 0.5) * 50); } };
  cell(0, () => clump(150, 26, 42, 0.36)); cell(1, () => clump(230, 14, 24, 0.42));
  cell(2, () => { x.strokeStyle = tint(70); x.lineWidth = 4; x.beginPath(); x.moveTo(0, 122); x.lineTo(0, -112); x.stroke(); for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 26; i++) { const t = i / 25, y = 116 - t * 222, L = (1 - t * 0.8) * 108 + 8; for (const s of [-1, 1]) { const a = -0.5 - t * 0.35; x.strokeStyle = tint(82 + pass * 36 + r() * 40); x.lineWidth = 3; x.beginPath(); x.moveTo(0, y); const X = s * Math.cos(a) * L, Y = y + Math.sin(a) * L; x.lineTo(X, Y); x.stroke(); for (let j = 1; j < 13; j++) { const q = j / 13, px = X * q, py = y + (Y - y) * q; x.strokeStyle = tint(96 + pass * 48 + r() * 60); x.lineWidth = 2.4; for (const u of [-1, 1]) { x.beginPath(); x.moveTo(px, py); x.lineTo(px + s * 9 + u * 4, py + u * 11 - 6); x.stroke(); } } } } });
  cell(3, () => { x.lineCap = 'round'; for (let i = 0; i < 150; i++) { const t = i / 150, b = (r() - 0.5) * 190, h = 70 + r() * 165 * (1 - Math.abs(b) / 150), l = b + (r() - 0.5) * 80 + b * 0.25, w = 3 + r() * 4, g = x.createLinearGradient(0, 122, 0, 122 - h), k = 70 + t * 80 + (r() - 0.5) * 40; g.addColorStop(0, tint(k * 0.62)); g.addColorStop(1, tint(k + 70)); x.fillStyle = g; x.beginPath(); x.moveTo(b - w, 124); x.quadraticCurveTo(b - w * 0.6, 124 - h * 0.55, l, 124 - h); x.quadraticCurveTo(b + w * 0.9, 124 - h * 0.5, b + w, 124); x.fill(); } });
  cell(4, () => { for (let i = 0; i < 170; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 104, s = 7 + r() * 7, X = Math.cos(a) * d, Y = Math.sin(a) * d, g = 170 + r() * 80; for (let p = 0; p < 5; p++) { x.fillStyle = tint(g - p * 6); x.beginPath(); x.ellipse(X + Math.cos(p * 1.257) * s * 0.62, Y + Math.sin(p * 1.257) * s * 0.62, s * 0.6, s * 0.46, p * 1.257, 0, 7); x.fill(); } } });
  cell(5, () => { for (let i = 0; i < 54; i++) { const y = 118 - r() * 220, s = r() < 0.5 ? -1 : 1; leaf(0, y, 46 + r() * 60, 7, s > 0 ? -0.5 - r() * 0.7 : Math.PI + 0.5 + r() * 0.7, 110 + r() * 90); } x.strokeStyle = tint(140); x.lineWidth = 6; x.beginPath(); x.moveTo(0, 122); x.lineTo(0, -110); x.stroke(); });
  cell(6, () => { x.fillStyle = '#fff'; x.fillRect(-S, -S, S * 2, S * 2); });
  cell(7, () => { x.strokeStyle = tint(90); x.lineWidth = 3; for (let i = 0; i < 11; i++) { const X = (r() - 0.5) * 190, Y = -90 + r() * 120, b = X * 0.5; x.strokeStyle = tint(70); x.beginPath(); x.moveTo(b, 124); x.quadraticCurveTo(b, Y + 40, X, Y); x.stroke(); for (let p = 0; p < 6; p++) { x.fillStyle = tint(255 - p * 8); x.beginPath(); x.ellipse(X + Math.cos(p * 1.047) * 10, Y + Math.sin(p * 1.047) * 8, 9, 6, p * 1.047, 0, 7); x.fill(); } x.fillStyle = tint(150); x.beginPath(); x.arc(X, Y, 5, 0, 7); x.fill(); } });
  const d = new Uint8Array(x.getImageData(0, 0, W, Hh).data.buffer); for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) d[i] = d[i + 1] = d[i + 2] = 128; else if (d[i + 3] < 255) { const v = Math.max(d[i], 90); d[i] = d[i + 1] = d[i + 2] = v; }
  return texture(d, W, Hh, { wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping, anisotropy: 2 });
}
export const tex = { noise: { value: null }, ground: { value: null }, wall: { value: null }, water: { value: null }, leaf: { value: null } };
export function* paintTextures() { for (const [k, f] of [['noise', noiseTexture], ['ground', groundTexture], ['wall', wallTexture], ['water', waterTexture], ['leaf', leafTexture]]) { if (!tex[k].value) tex[k].value = f(); yield; } }

/* ---------- air : ombre des nuages qui passent, brume dorée face au soleil ---------- */
export const airU = { uN: tex.noise, aFog: { value: null }, aFogR: { value: null }, aSun: { value: null }, aSunC: { value: null }, aDay: { value: 1 }, aT: { value: 0 }, aLow: { value: 0 } }; // aLow : 1 en image légère, sans les reliefs fins
export const NOISE = `
uniform sampler2D uN;
float h21(vec2 p){p=mod(p,509.);p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){return texture2D(uN,p*.015625).x;}`;
export const AIR = `
uniform vec3 aFog,aSun,aSunC;uniform vec2 aFogR;uniform float aDay,aT,aLow;
float cloud(vec2 p){return smoothstep(.47,.64,texture2D(uN,p*.00042+vec2(aT*.0011,aT*.0005)).z);}
vec3 air(vec3 c,vec3 p){vec3 d=p-cameraPosition;float l=length(d);float f=smoothstep(aFogR.x,aFogR.y,l);f=max(f,(1.-exp(-l*.00024))*.22);
  vec3 fc=aFog+aSunC*pow(max(dot(d/l,aSun),0.),7.)*.45*aDay;return mix(c,fc,f);}`;

/* ---------- effets d'image : creux ombrés, halo des lumières, reflets, étalonnage ---------- */
const QUAD = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; r.info.autoReset = false; this.ok = !!r.extensions.has('EXT_color_buffer_float') || !!r.extensions.has('EXT_color_buffer_half_float'); this.level = 3; this.w = 0; this.fresh = 0;
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.mesh = new T.Mesh(new T.PlaneGeometry(2, 2)); this.mesh.frustumCulled = false; this.scene = new T.Scene(); this.scene.add(this.mesh);
    const m = (f, u) => new T.ShaderMaterial({ vertexShader: QUAD, fragmentShader: 'varying vec2 u;' + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }), v = value => ({ value });
    const LIN = 'uniform sampler2D tD;uniform vec2 nf;float lin(vec2 p){float z=texture2D(tD,p).x;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}';
    this.nf = v(new T.Vector2()); this.tan = v(new T.Vector2()); this.px = v(new T.Vector2()); const D = this.tD = v(null);
    // demi-taille : couleur et distance, relues par l'eau à l'image suivante
    this.mh = m(LIN + 'uniform sampler2D tC;uniform vec2 px;void main(){vec3 c=min(texture2D(tC,u).rgb,vec3(12.));gl_FragColor=vec4(c,lin(u));}', { tC: v(null), tD: D, nf: this.nf, px: this.px });
    this.ma = m(LIN + `uniform vec2 tn,px;
      vec3 pos(vec2 p){float z=lin(p);return vec3((p*2.-1.)*tn*z,-z);}
      void main(){vec3 P=pos(u);float z=-P.z;if(z>1500.){gl_FragColor=vec4(1.);return;}
        vec3 a=pos(u+vec2(px.x,0.))-P,b=P-pos(u-vec2(px.x,0.)),c=pos(u+vec2(0.,px.y))-P,d=P-pos(u-vec2(0.,px.y));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float R=clamp(z*.026,.7,9.),pr=R/(z*tn.y*2.);pr=min(pr,.09);float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),o=0.;
        for(int i=0;i<10;i++){float t=(float(i)+.5+n*.5)/10.,an=(float(i)+n)*2.399963;vec2 q=u+vec2(cos(an)*tn.y/tn.x,sin(an))*pr*t;vec3 v=pos(q)-P;float l=dot(v,v);o+=max(0.,dot(v,N)-.012*z*.12-.02)/(l+.02*R)*max(0.,1.-l/(R*R*1.6))*R;}
        float k=clamp(1.-o*.2,0.,1.);gl_FragColor=vec4(mix(k,1.,smoothstep(500.,1500.,z)),clamp(z/2000.,0.,1.),0.,1.);}`, { tD: D, nf: this.nf, tn: this.tan, px: this.px });
    this.mb = m('uniform sampler2D tA;uniform vec2 px;void main(){vec2 c=texture2D(tA,u).xy;float s=c.x*1.,w=1.;for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){vec2 q=texture2D(tA,u+(vec2(float(i),float(j))-.5)*px).xy;float k=max(0.,1.-abs(q.y-c.y)/(c.y*.04+.0006));s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}', { tA: v(null), px: this.px });
    this.md = m('uniform sampler2D tC;uniform vec2 px;uniform float cut;void main(){vec3 c=texture2D(tC,u+px*vec2(-.5,-.5)).rgb+texture2D(tC,u+px*vec2(.5,-.5)).rgb+texture2D(tC,u+px*vec2(-.5,.5)).rgb+texture2D(tC,u+px*.5).rgb+texture2D(tC,u+px*vec2(-1.5,0.)).rgb+texture2D(tC,u+px*vec2(1.5,0.)).rgb+texture2D(tC,u+px*vec2(0.,-1.5)).rgb+texture2D(tC,u+px*vec2(0.,1.5)).rgb;c*=.125;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*(cut>0.?clamp((l-cut)/max(l,.001),0.,1.):1.),1.);}', { tC: v(null), px: v(new T.Vector2()), cut: v(0) });
    this.mu = m('uniform sampler2D tC,tB;uniform vec2 px;void main(){vec3 c=texture2D(tC,u+px*vec2(-1.,-1.)).rgb+texture2D(tC,u+px*vec2(1.,-1.)).rgb+texture2D(tC,u+px*vec2(-1.,1.)).rgb+texture2D(tC,u+px).rgb+texture2D(tC,u).rgb*2.;gl_FragColor=vec4(c/6.+texture2D(tB,u).rgb,1.);}', { tC: v(null), tB: v(null), px: v(new T.Vector2()) });
    this.mc = m(`uniform sampler2D tC,tA,tB;uniform float ex,ao,bl,night,asp;
      vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      void main(){vec3 c=texture2D(tC,u).rgb;float o=mix(1.,texture2D(tA,u).x,ao);c*=mix(vec3(o),vec3(1.),vec3(.0,.03,.09)*(1.-o)*2.);c+=texture2D(tB,u).rgb*bl;
        c=aces(c*ex/.6);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.06);c+=mix(vec3(-.004,.002,.014),vec3(.012,.005,-.012),smoothstep(.1,.75,l))*(1.-night*.6);c=mix(c,c*c*(3.-2.*c),.16);
        vec2 q=(u-.5)*vec2(min(asp,1.),1.);c*=1.-dot(q,q)*.42;c=clamp(c,0.,1.);
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));gl_FragColor=vec4(c+(n-.5)/255.,1.);}`, { tC: v(null), tA: v(null), tB: v(null), ex: v(1), ao: v(1), bl: v(0.09), night: v(0), asp: v(1) });
    this.white = new T.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1); this.white.needsUpdate = true;
  }
  size() {
    const s = this.r.getDrawingBufferSize(new T.Vector2()), w = s.x, h = s.y; if (w === this.w && h === this.h) return; this.drop(); this.w = w; this.h = h; const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false }, rt = (k, q = o) => new T.WebGLRenderTarget(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k)), q);
    this.main = rt(1, { ...o, depthBuffer: true, samples: 4, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) }); this.half = rt(2); this.a1 = rt(2, { ...o, type: T.UnsignedByteType }); this.a2 = rt(2, { ...o, type: T.UnsignedByteType }); this.B = [4, 8, 16, 32].map(k => rt(k)); this.U = [4, 8, 16].map(k => rt(k)); this.fresh = 0;
  }
  drop() { for (const t of [this.main, this.half, this.a1, this.a2, ...(this.B || []), ...(this.U || [])]) if (t) { t.depthTexture?.dispose(); t.dispose(); } this.main = null; this.w = 0; }
  pass(m, to) { this.mesh.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  // rend la scène puis compose l'image ; les reflets de l'eau relisent l'image précédente
  draw(scene, cam, water, night) {
    const r = this.r; r.info.reset(); airU.aLow.value = this.ok && this.level ? 0 : 1; if (!this.ok || !this.level) { water.kR.value = 0; if (this.w) this.drop(); r.setRenderTarget(null); r.render(scene, cam); return; }
    this.size(); const auto = r.autoClear; water.kR.value = this.level > 2 && this.fresh > 1 ? 1 : 0; water.tR.value = this.half.texture; r.setRenderTarget(this.main); r.render(scene, cam);
    const at = r.shadowMap.needsUpdate; this.nf.value.set(cam.near, cam.far); const t = Math.tan(cam.fov * Math.PI / 360); this.tan.value.set(t * cam.aspect, t); this.px.value.set(1 / this.half.width, 1 / this.half.height); this.tD.value = this.main.depthTexture;
    this.mh.uniforms.tC.value = this.main.texture; water.tR.value = null; this.pass(this.mh, this.half); water.mR.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fresh++;
    if (this.level > 1) { this.pass(this.ma, this.a1); this.mb.uniforms.tA.value = this.a1.texture; this.pass(this.mb, this.a2); }
    let src = this.half; for (const [i, b] of this.B.entries()) { const m = this.md.uniforms; m.tC.value = src.texture; m.px.value.set(1 / src.width, 1 / src.height); m.cut.value = i ? 0 : 0.95; this.pass(this.md, b); src = b; }
    for (let i = 2; i >= 0; i--) { const m = this.mu.uniforms; m.tC.value = src.texture; m.px.value.set(1 / src.width, 1 / src.height); m.tB.value = this.B[i].texture; this.pass(this.mu, this.U[i]); src = this.U[i]; }
    const u = this.mc.uniforms; u.tC.value = this.main.texture; u.tA.value = this.level > 1 ? this.a2.texture : this.white; u.tB.value = src.texture; u.ex.value = r.toneMappingExposure; u.night.value = night; u.asp.value = cam.aspect; u.bl.value = 0.16 + night * 0.16; this.pass(this.mc, null); r.autoClear = auto; r.shadowMap.needsUpdate = at;
  }
}
