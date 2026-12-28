// Brouillard de guerre : ce que l'on a découvert, ce que l'on voit en ce moment, et l'éclaireur qui court devant.
import * as T from 'three';
import { HALF, WATER, height, uni, geo } from './world.js';
import { route } from './war.js';
import { outfit } from './troops.js';

let N = 128, NN = N * N; const C = 32, cell = v => Math.max(0, Math.min(N - 1, Math.floor((v + HALF) / C))), mid = i => (i + 0.5) * C - HALF;
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const SIGHT = { maison: 105, tour: 200, chef: 150, grand: 210, caserne: 130 }, BIRTH = 340, SCOUT = [[11, 100], [13, 105], [14, 105], [15, 115], [20, 140], [27, 190]]; // éclaireur : vitesse et vue selon l'époque

export class Fog {
  // o : { sources() -> [[x, z, rayon]], home() -> [x, z], age(), civ(), links(), found(), lost() }
  constructor(o) {
    Object.assign(this, o); this.on = false; this.cv = document.createElement('canvas'); this.fit(); this.at = 9; this.moving = false; this.man = { x: 0, z: 24, ry: 0, path: [], go: true, skip: new Set(), wait: 2 };
  }
  // une maille fait 32 mètres : le quadrillage suit la taille de la carte
  fit() { const n = HALF * 2 / C; if (this.ex && n === N) return; N = n; NN = n * n; this.tex?.dispose(); this.ex = new Uint8Array(NN); this.vis = new Uint8Array(NN); this.px = new Uint8Array(NN * 2).fill(255); this.tex = new T.DataTexture(this.px, N, N, T.RGFormat, T.UnsignedByteType); this.tex.magFilter = this.tex.minFilter = T.LinearFilter; this.tex.unpackAlignment = 1; this.tex.needsUpdate = true; uni.fow.value = this.tex; this.cv.width = this.cv.height = N; }
  knows(x, z) { return !this.on || !!this.ex[cell(z) * N + cell(x)]; }
  sees(x, z) { return !this.on || !!this.vis[cell(z) * N + cell(x)]; }
  share() { let n = 0; for (const v of this.ex) n += v; return n / NN; }
  stamp(x, z, r) { const a = r / C, X = (x + HALF) / C - 0.5, Z = (z + HALF) / C - 0.5; for (let j = Math.max(0, Math.ceil(Z - a)); j <= Math.min(N - 1, Math.floor(Z + a)); j++) for (let i = Math.max(0, Math.ceil(X - a)); i <= Math.min(N - 1, Math.floor(X + a)); i++) if ((i - X) ** 2 + (j - Z) ** 2 <= a * a) { const k = j * N + i; this.vis[k] = 1; if (!this.ex[k]) { this.ex[k] = 1; this.fresh = true; } } }
  look(first) { this.vis.fill(0); if (first) this.stamp(0, 2, BIRTH + 80 * (geo.size - 1)); this.vis.fill(0); for (const [x, z, r] of this.sources()) this.stamp(x, z, r); this.stamp(this.man.x, this.man.z, SCOUT[this.age()][1]); this.moving = true; }
  static sight(id) { return SIGHT[id] || 95; }
  set(on) { this.on = on; uni.fowK.value = on ? 1 : 0; if (on) { this.look(true); this.snap(); } }
  snap() { for (let i = 0; i < NN; i++) { this.px[i * 2] = this.ex[i] * 255; this.px[i * 2 + 1] = this.vis[i] * 255; } this.tex.needsUpdate = true; this.moving = false; this.draw(); }

  /* ----- le temps : la brume se lève en douceur ----- */
  step(dt) {
    if (!this.on) return; this.walk(dt); this.at += dt; if (this.at > 0.5) { this.at = 0; this.look(); if (this.fresh) { this.fresh = false; this.draw(); this.found(); } }
    if (!this.moving || (this.tick = (this.tick || 0) + dt) < 0.06) return; const k = Math.round(this.tick * 230); this.tick = 0; let busy = false; const P = this.px; const E = this.ex, V = this.vis; for (let q = 0; q < NN * 2; q++) { const to = (q & 1 ? V : E)[q >> 1] ? 255 : 0, c = P[q]; if (c !== to) { P[q] = c < to ? Math.min(to, c + k) : Math.max(to, c - k); busy = true; } } this.moving = busy; if (busy) this.tex.needsUpdate = true;
  }
  draw() { const x = this.cv.getContext('2d'), im = x.createImageData(N, N); for (let i = 0; i < NN; i++) { im.data[i * 4] = 44; im.data[i * 4 + 1] = 42; im.data[i * 4 + 2] = 50; im.data[i * 4 + 3] = this.ex[i] ? 0 : 255; } x.putImageData(im, 0, 0); }
  veil(ctx, n) { if (!this.on) return; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(this.cv, 0, 0, n, n); }

  /* ----- l'éclaireur ----- */
  aim() { // la zone inconnue la plus proche, en préférant ne pas trop s'éloigner de la cité
    const m = this.man; let best = null, bd = 1e9; const [hx, hz] = this.home(); for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const k = j * N + i; if (this.ex[k] || m.skip.has(k) || !(this.ex[k - 1] || this.ex[k + 1] || this.ex[k - N] || this.ex[k + N])) continue; const x = mid(i), z = mid(j), d = Math.hypot(x - m.x, z - m.z) + Math.hypot(x - hx, z - hz) * 0.45; if (d < bd && height(x, z) > WATER + 0.6 && height(x, z) < 95) { bd = d; best = [k, x, z]; } } return best;
  }
  walk(dt) {
    const m = this.man, v = SCOUT[this.age()][0] * (0.5 + geo.size * 0.5); m.run = false; if (!m.go) return; if (!m.path.length) { if ((m.wait -= dt) > 0) return; m.wait = 1.2; const g = this.aim(); if (!g) { if (!m.done) { m.done = true; this.lost(); } return; } m.done = false; const P = route([m.x, m.z], [g[1], g[2]], this.links(), false, undefined); let len = 0, at = [m.x, m.z]; for (const p of P) { len += Math.hypot(p[0] - at[0], p[1] - at[1]); at = p; } m.skip.add(g[0]); m.path = len > 4200 * geo.size ? [] : P; if (!m.path.length) return; }
    const p = m.path[0], dx = p[0] - m.x, dz = p[1] - m.z, d = Math.hypot(dx, dz), w = height(m.x, m.z) < WATER ? 0.5 : 1, s = v * w * dt; m.run = true; if (d <= s + 0.2) { m.x = p[0]; m.z = p[1]; m.path.shift(); return; } m.x += dx / d * s; m.z += dz / d * s; const a = Math.atan2(dx, dz) - m.ry; m.ry += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 6);
  }
  figure(K, x, z, d, t, ground) { // dessiné avec les troupes, à pied puis à cheval
    const m = this.man; if (!this.on || d > 700 || Math.hypot(m.x - x, m.z - z) > 160 + d) return; const a = this.age(), key = this.civ() + a; if (m.key !== key) { m.key = key; m.look = outfit(this.civ(), a, a ? 'monte' : 'pied', ''); } K.unit(m.look, 3, m.x, ground(m.x, m.z), m.z, m.ry, m.run ? 1 : 0, t, 0, 0, false);
  }

  // les terres connues, sous une forme qui survit à un changement de taille
  cells() { const L = []; for (let i = 0; i < NN; i++) if (this.ex[i]) L.push([mid(i % N), mid(Math.floor(i / N))]); return L; }
  recall(L) { for (const [x, z] of L) this.ex[cell(z) * N + cell(x)] = 1; if (this.on) this.snap(); }

  /* ----- sauvegarde : longueurs de bandes, deux signes chacune ----- */
  save() { if (!this.on) return [0]; let s = '', v = 0, n = 0; const put = () => { s += A64[n >> 6] + A64[n & 63]; }; for (let i = 0; i < NN; i++) { if (this.ex[i] === v && n < 4095) { n++; continue; } put(); if (this.ex[i] === v) { n = 0; put(); n = 1; } else { v = this.ex[i]; n = 1; } } put(); return [1, s, Math.round(this.man.x), Math.round(this.man.z), this.man.go ? 1 : 0]; }
  load(o) {
    this.fit(); const m = this.man; Object.assign(m, { x: 6, z: 27, path: [], go: true, skip: new Set(), wait: 2, done: false, key: '' }); this.ex.fill(0); this.vis.fill(0); this.fresh = false; const on = Array.isArray(o) && !!o[0];
    if (on && typeof o[1] === 'string') { let i = 0, v = 0; for (let q = 0; q + 1 < o[1].length && i < NN; q += 2) { let n = A64.indexOf(o[1][q]) * 64 + A64.indexOf(o[1][q + 1]); if (!(n >= 0)) break; while (n-- && i < NN) this.ex[i++] = v; v ^= 1; } if (Number.isFinite(+o[2]) && Number.isFinite(+o[3])) { m.x = +o[2]; m.z = +o[3]; } m.go = o[4] !== 0; } this.set(on); this.fresh = false;
  }
}
