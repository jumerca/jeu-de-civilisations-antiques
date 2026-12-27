// Boîte à outils : assemble des formes simples en un seul maillage coloré par sommet.
import * as T from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cache = {};
function unit(key, make) {
  if (!cache[key]) {
    let g = make();
    if (g.index) g = g.toNonIndexed();
    cache[key] = { p: g.attributes.position.array, n: g.attributes.normal.array };
  }
  return cache[key];
}
const colors = {};
const lin = hex => (colors[hex] ||= new T.Color(hex));
const V = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0);

export class Kit {
  constructor(seed = 1) {
    this.P = []; this.N = []; this.C = []; this.G = [];
    this.m = new T.Matrix4(); this.st = []; this.r = rng(seed); this.em = [];
  }
  push(x, y, z, ry = 0, s = 1) {
    this.st.push(this.m.clone());
    this.m.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s)));
    return this;
  }
  pop() { this.m = this.st.pop(); return this; }
  rand(a, b) { return a + (b - a) * this.r(); }
  pick(a) { return a[Math.floor(this.r() * a.length)]; }

  put(u, mat, col, o = {}) {
    const full = new T.Matrix4().multiplyMatrices(this.m, mat), nm = new T.Matrix3().getNormalMatrix(full);
    const c = lin(col), j = 1 + (this.r() - 0.5) * 2 * (o.jit ?? 0.06), g = o.glow || 0;
    for (let i = 0; i < u.p.length; i += 3) {
      V.set(u.p[i], u.p[i + 1], u.p[i + 2]).applyMatrix4(full); this.P.push(V.x, V.y, V.z);
      V.set(u.n[i], u.n[i + 1], u.n[i + 2]).applyMatrix3(nm).normalize(); this.N.push(V.x, V.y, V.z);
      this.C.push(c.r * j, c.g * j, c.b * j); this.G.push(g);
    }
    return this;
  }
  mat(x, y, z, sx, sy, sz, o) {
    return M.compose(V.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)), S.set(sx, sy, sz)).clone();
  }
  // y = base de la forme
  box(x, y, z, w, h, d, col, o = {}) {
    return this.put(unit('box', () => new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), this.mat(x, y, z, w, h, d, o), col, o);
  }
  cyl(x, y, z, rt, rb, h, col, o = {}) {
    const s = o.seg || 8, k = (rt / Math.max(rb, 1e-3)).toFixed(2);
    return this.put(unit(`c${s}_${k}_${o.flat ? 1 : 0}`, () => {
      const g = new T.CylinderGeometry(+k, 1, 1, s).translate(0, 0.5, 0);
      if (!o.flat) return g;
      const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
    }), this.mat(x, y, z, rb, h, rb * (o.fz || 1), o), col, o);
  }
  cone(x, y, z, r, h, col, o = {}) {
    const s = o.seg || 8;
    return this.put(unit('k' + s, () => new T.ConeGeometry(1, 1, s).translate(0, 0.5, 0)), this.mat(x, y, z, r, h, r, o), col, o);
  }
  // y = centre
  ball(x, y, z, r, col, o = {}) {
    const d = o.det ?? 1;
    return this.put(unit('b' + d, () => new T.SphereGeometry(1, 6 + d * 4, 4 + d * 3)), this.mat(x, y, z, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1), o), col, o);
  }
  rock(x, y, z, r, col, o = {}) {
    const n = Math.floor(this.r() * 5);
    return this.put(unit((o.soft ? 's' : 'r') + n, () => {
      const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position, rr = rng(n + 40), seen = {};
      for (let i = 0; i < p.count; i++) {
        const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join();
        const s = (seen[k] ||= 0.78 + rr() * 0.36);
        p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
      }
      if (o.soft) { const q = g.attributes.normal; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).normalize(); q.setXYZ(i, V.x, V.y, V.z); } } else g.computeVertexNormals();
      return g;
    }), this.mat(x, y, z, r * (o.sx || 1), r * (o.sy || 0.8), r * (o.sz || 1), { ry: this.r() * 6, ...o }), col, o);
  }
  beam(a, b, r, col, o = {}) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), s = o.seg || 6, k = ((o.r2 ?? r) / r).toFixed(2);
    const m = new T.Matrix4().compose(new T.Vector3(...a), new T.Quaternion().setFromUnitVectors(UP, d.normalize()), new T.Vector3(r, L, r));
    return this.put(unit(`c${s}_${k}_0`, () => new T.CylinderGeometry(+k, 1, 1, s).translate(0, 0.5, 0)), m, col, o);
  }
  // courbe tubulaire (défenses, cordes, arceaux)
  arc(pts, r0, r1, col, o = {}) {
    const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = o.n || 7;
    let a = c.getPoint(0);
    for (let i = 1; i <= n; i++) {
      const b = c.getPoint(i / n), ra = r0 + (r1 - r0) * (i - 1) / n, rb = r0 + (r1 - r0) * i / n;
      this.beam(a.toArray(), b.toArray(), ra, col, { ...o, r2: rb, jit: 0.02 }); a = b;
    }
    return this;
  }
  tri(a, b, c, col, o = {}) {
    const A = new T.Vector3(...a).applyMatrix4(this.m), B = new T.Vector3(...b).applyMatrix4(this.m), C = new T.Vector3(...c).applyMatrix4(this.m);
    const n = B.clone().sub(A).cross(C.clone().sub(A)).normalize();
    const k = lin(col), j = o.j ?? 1 + (this.r() - 0.5) * 2 * (o.jit ?? 0.06);
    for (const p of [A, B, C]) { this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.C.push(k.r * j, k.g * j, k.b * j); this.G.push(o.glow || 0); }
    return this;
  }
  quad(a, b, c, d, col, o = {}) {
    const j = 1 + (this.r() - 0.5) * 2 * (o.jit ?? 0.06);
    return this.tri(a, b, c, col, { ...o, j }).tri(a, c, d, col, { ...o, j });
  }
  // prisme triangulaire (pignon) : faîte le long de x
  gable(x, y, z, w, h, d, col, o = {}) {
    const X = w / 2, Z = d / 2;
    for (const s of [-1, 1]) this.tri([x + s * X, y, z - Z], [x + s * X, y, z + Z], [x + s * X, y + h, z], col, o);
    return this;
  }
  // toit de chaume : couches superposées aux bords irréguliers
  thatch(x, y, z, w, d, h, ridge, col, o = {}) {
    const L = o.layers || 5, n = o.seg || 30, e = o.e ?? (ridge > 0 ? 0.5 : 1), dark = o.dark || '#6b4c26', seam = o.seam || '#9c7436';
    const pr = (t, i, k = 1, dy = 0) => {
      const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const hw = ridge / 2 + (w / 2 - ridge / 2) * (1 - t), hd = 0.1 + (d / 2 - 0.1) * (1 - t);
      return [x + Math.sign(c) * Math.abs(c) ** e * hw * k, y + h * t ** (o.pow || 0.94) + dy, z + Math.sign(s) * Math.abs(s) ** e * hd * k];
    };
    for (let l = 0; l < L; l++) {
      const lo = [], hi = [];
      for (let i = 0; i < n; i++) {
        lo.push(pr(Math.max(0, l / L), i, 1.05 + this.r() * 0.035, -this.r() * 0.16));
        hi.push(pr(Math.min(1, (l + 1) / L + 0.03), i, 1));
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        this.quad(lo[j], lo[i], hi[i], hi[j], col, { jit: 0.13 });
        if (!l) this.quad(lo[i], lo[j], pr(0, j, 0.72, 0.15), pr(0, i, 0.72, 0.15), dark);
        else { const a = lo[i], b = lo[j]; this.quad(a, b, [b[0], b[1] + 0.09, b[2]], [a[0], a[1] + 0.09, a[2]], o.dark || seam, { jit: 0.16 }); }
      }
    }
    return this;
  }
  // toit de tuiles canal, faîte le long de x
  tiles(x, y, z, w, d, h, col, o = {}) {
    const ov = o.over ?? 0.45, side = o.sides || [-1, 1], hd = d / 2, ez = hd + ov, ey = y - ov * h / hd;
    const W = w + (o.end ?? 0.6), n = Math.max(3, Math.round(W / 0.62)), st = W / n, len = Math.hypot(ez, h), R = Math.max(2, Math.round(len / (o.row || 1.05)));
    for (const s of side) for (let r = 0; r < R; r++) {
      const v0 = r / R, v1 = (r + 1) / R;
      const at = (px, v, up) => [x - W / 2 + px, ey + (y + h - ey) * v + up, z + s * ez * (1 - v)];
      for (let i = 0; i < n; i++) {
        const a = i * st, q = 1 + (this.r() - 0.5) * 0.26, c = [[a, 0], [a + st * 0.42, 0], [a + st * 0.7, 0.15], [a + st, 0]];
        for (let k = 0; k < 3; k++) {
          const [p, u] = c[k], [p2, u2] = c[k + 1];
          const A = at(p, v0, u + 0.09), B = at(p2, v0, u2 + 0.09), C = at(p2, v1, u2), D = at(p, v1, u);
          this.tri(A, B, C, col, { j: q }).tri(A, C, D, col, { j: q });
          if (k < 2 || !r) { const a2 = at(p, v0, u - 0.05), b2 = at(p2, v0, u2 - 0.05); this.tri(a2, b2, B, col, { j: q * 0.72 }).tri(a2, B, A, col, { j: q * 0.72 }); }
        }
      }
    }
    if (side.length > 1) this.beam([x - W / 2, y + h + 0.05, z], [x + W / 2, y + h + 0.05, z], 0.17, col);
    return this;
  }
  // toit pyramidal
  pyr(x, y, z, w, h, col, o = {}) {
    const R = o.rows || 5;
    for (let r = 0; r < R; r++) {
      const a = w / 2 * (1 - r / R) * 1.03, b = w / 2 * (1 - (r + 1) / R);
      this.cyl(x, y + h * r / R, z, b * 1.414, a * 1.414, h / R, col, { seg: 4, flat: 1, ry: Math.PI / 4, jit: 0.09, fz: o.fz });
    }
    return this;
  }
  column(x, y, z, h, r, col = '#efe6d2') {
    this.box(x, y, z, r * 2.9, r * 0.6, r * 2.9, col).cyl(x, y + r * 0.6, z, r * 1.1, r * 1.3, r * 0.5, col, { seg: 10 });
    this.cyl(x, y + r, z, r * 0.84, r, h - r * 2.1, col, { seg: 10, jit: 0.03 });
    return this.cyl(x, y + h - r * 1.15, z, r * 1.4, r * 0.85, r * 0.6, col, { seg: 10 }).box(x, y + h - r * 0.55, z, r * 3, r * 0.55, r * 3, col);
  }
  // mur percé d'une arche, dans le plan xy
  arch(x, y, z, w, h, d, ow, spring, col, o = {}) {
    const R = ow / 2, n = 8, f = d / 2, side = (w - ow) / 2, ring = o.ring || col;
    for (const s of [-1, 1]) this.box(x + s * (R + side / 2), y, z, side, spring, d, col);
    const pt = (i, r = R) => { const a = Math.PI * (1 - i / n); return [x + Math.cos(a) * r, y + spring + Math.sin(a) * r]; };
    for (const s of [-1, 1]) {
      const zz = z + s * f;
      for (let i = 0; i < n; i++) {
        const [a, b] = pt(i), [c, e] = pt(i + 1);
        this.quad([a, b, zz], [c, e, zz], [c, y + h, zz], [a, y + h, zz], col, { jit: 0.03 });
        const [a2, b2] = pt(i, R + 0.32), [c2, e2] = pt(i + 1, R + 0.32), q = zz + s * 0.04;
        this.quad([a, b, q], [c, e, q], [c2, e2, q], [a2, b2, q], ring, { jit: 0.12 });
      }
      for (const q of [-1, 1]) this.quad([x + q * R, y + spring, zz], [x + q * w / 2, y + spring, zz], [x + q * w / 2, y + h, zz], [x + q * R, y + h, zz], col, { jit: 0.03 });
      this.quad([x + s * w / 2, y + spring, z - f], [x + s * w / 2, y + spring, z + f], [x + s * w / 2, y + h, z + f], [x + s * w / 2, y + h, z - f], col);
    }
    for (let i = 0; i < n; i++) { const [a, b] = pt(i), [c, e] = pt(i + 1); this.quad([a, b, z - f], [c, e, z - f], [c, e, z + f], [a, b, z + f], ring); }
    return this.quad([x - w / 2, y + h, z - f], [x + w / 2, y + h, z - f], [x + w / 2, y + h, z + f], [x - w / 2, y + h, z + f], col);
  }
  // mur appareillé : boîte + pierres en saillie
  stones(x, y, z, w, h, d, col, n = 10, alt = null) {
    this.box(x, y, z, w, h, d, col, { jit: 0.03 });
    for (let i = 0; i < n; i++) {
      const bw = this.rand(0.45, 0.95), bh = this.rand(0.25, 0.42);
      this.box(x + this.rand(-w / 2 + bw / 2, w / 2 - bw / 2), y + this.rand(0, Math.max(0.01, h - bh)), z, bw, bh, d + 0.08, alt || col, { jit: 0.13 });
    }
    return this;
  }
  emit(type, x, y, z, s = 1) {
    const p = new T.Vector3(x, y, z).applyMatrix4(this.m);
    this.em.push({ type, x: p.x, y: p.y, z: p.z, s }); return this;
  }
  build(ao = 0.62) {
    const g = new T.BufferGeometry(), c = this.C;
    if (ao) for (let i = 0; i < c.length; i += 3) {
      const t = Math.min(1, Math.max(0, this.P[i + 1] / 1.7)), k = ao + (1 - ao) * t * (2 - t);
      c[i] *= k; c[i + 1] *= k; c[i + 2] *= k;
    }
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.setAttribute('glow', new T.Float32BufferAttribute(this.G, 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
}
