// Les constructions. Chaque fonction dessine dans un repère local : façade vers +z, sol à y = 0.

const WOOD = '#7a5230', WOOD2 = '#94683f', DARKW = '#54371f', STRAW = '#d3a850', STRAW2 = '#c09340', DAUB = '#ead6ac', DAUB2 = '#dcbd87';
const STONE = '#b9b0a0', STONE2 = '#d9cfba', MARBLE = '#efe5cf', TILE = '#cf5f38', TILE2 = '#d97548', PLASTER = '#efcf95', POMPEI = '#a8322a';
const BONE = '#efe5cd', HIDE = '#b98754', HIDE2 = '#9c6b41', HIDE3 = '#cda473', WIN = '#ffb347', GREEN = '#5f8f35', CYP = '#3d6e39';

/* ---------- petits objets ---------- */
function barrel(k, x, z, y = 0, s = 1) {
  k.cyl(x, y, z, 0.42 * s, 0.34 * s, 0.5 * s, WOOD2, { seg: 9 }).cyl(x, y + 0.5 * s, z, 0.34 * s, 0.42 * s, 0.5 * s, WOOD2, { seg: 9 });
  k.cyl(x, y + 0.2 * s, z, 0.42 * s, 0.4 * s, 0.09 * s, '#4c4a48', { seg: 9 }).cyl(x, y + 0.72 * s, z, 0.4 * s, 0.42 * s, 0.09 * s, '#4c4a48', { seg: 9 });
}
function amphora(k, x, z, y = 0, s = 1) {
  const c = '#c8703f';
  k.cyl(x, y, z, 0.3 * s, 0.1 * s, 0.45 * s, c).cyl(x, y + 0.45 * s, z, 0.1 * s, 0.3 * s, 0.35 * s, c).cyl(x, y + 0.8 * s, z, 0.14 * s, 0.1 * s, 0.2 * s, c);
}
function basket(k, x, z, y = 0, fill = '#d9a441', s = 1) {
  k.cyl(x, y, z, 0.4 * s, 0.28 * s, 0.4 * s, '#a97c43', { seg: 9 }).ball(x, y + 0.4 * s, z, 0.34 * s, fill, { det: 0, sy: 0.55 });
}
function crate(k, x, z, y = 0, s = 0.8) { k.box(x, y, z, s, s, s, WOOD2, { ry: k.rand(-0.3, 0.3) }).box(x, y + s * 0.4, z, s * 1.04, s * 0.12, s * 1.04, DARKW); }
function shield(k, x, y, z, col, ry = 0, boss = '#d8b04a') {
  k.push(x, y, z, ry).cyl(0, 0, 0, 0.42, 0.42, 0.09, col, { seg: 14, rx: Math.PI / 2, fz: 1.6 }).ball(0, 0, 0.1, 0.16, boss, { det: 0 });
  k.box(0, -0.62, 0.09, 0.07, 1.24, 0.03, boss).pop();
}
function woodpile(k, x, z, ry = 0) {
  k.push(x, 0, z, ry);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) k.beam([-0.8, 0.18 + r * 0.3, (i - (4 - r) / 2) * 0.34], [0.8, 0.18 + r * 0.3, (i - (4 - r) / 2) * 0.34], 0.17, k.pick([WOOD, WOOD2, '#a8794a']));
  k.pop();
}
function bush(k, x, z, r = 0.7, c = GREEN) {
  for (let i = 0; i < 4; i++) k.ball(x + k.rand(-r, r) * 0.6, r * k.rand(0.4, 0.75), z + k.rand(-r, r) * 0.6, r * k.rand(0.55, 0.8), c, { det: 0, jit: 0.14 });
}
export function cypress(k, x, z, h = 5) {
  k.cyl(x, 0, z, 0.14, 0.18, 0.7, DARKW);
  for (let i = 0; i < 4; i++) k.cyl(x, 0.5 + i * h * 0.22, z, 0.62 - i * 0.17, 0.4 + 0.3 * Math.sin((i + 1) * 0.9), h * 0.26, CYP, { seg: 8, jit: 0.1 });
  k.cone(x, 0.5 + h * 0.86, z, 0.2, h * 0.2, CYP);
}
function oak(k, x, z, s = 1, c = '#5c9a35') {
  k.cyl(x, 0, z, 0.3 * s, 0.5 * s, 2.4 * s, '#6b4a2e');
  for (const [a, b, d, r] of [[0, 3.9, 0, 1.7], [1.2, 3.2, 0.4, 1.2], [-1.1, 3.3, -0.3, 1.25], [0.2, 3.1, 1.2, 1.1], [-0.2, 3.2, -1.2, 1.1]]) k.rock(x + a * s, b * s, z + d * s, r * s, c, { soft: 1, jit: 0.13, sy: 0.85 });
}
function torch(k, x, z, h = 2.2) {
  k.beam([x, 0, z], [x, h, z], 0.07, DARKW).cyl(x, h - 0.1, z, 0.2, 0.1, 0.3, '#4c4a48').ball(x, h + 0.3, z, 0.15, '#ffa030', { det: 0, glow: 2.2 });
  k.emit('halo', x, h + 0.3, z, 1);
}
function campfire(k, x, z, s = 1) {
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.rock(x + Math.cos(a) * 1.05 * s, 0.12, z + Math.sin(a) * 1.05 * s, 0.32 * s, '#9a9186', { jit: 0.15 }); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; k.beam([x + Math.cos(a) * 0.75 * s, 0.1, z + Math.sin(a) * 0.75 * s], [x, 0.75 * s, z], 0.1 * s, DARKW); }
  k.ball(x, 0.16, z, 0.6 * s, '#ff6a1a', { sy: 0.3, glow: 1.6, det: 0 });
  k.emit('fire', x, 0.3, z, s).emit('smoke', x, 1.7 * s, z, s).emit('halo', x, 1, z, 3.2 * s);
}
function windowGlow(k, x, y, z, w = 0.6, h = 0.8, ry = 0, frame = DARKW) {
  k.push(x, y, z, ry).box(0, -0.08, 0, w + 0.2, h + 0.16, 0.08, frame).box(0, 0, 0.03, w, h, 0.08, '#5d4636', { glow: 0 });
  k.quad([-w / 2, 0, 0.085], [w / 2, 0, 0.085], [w / 2, h, 0.085], [-w / 2, h, 0.085], WIN, { glow: 1.3, jit: 0.02 });
  k.box(0, 0, 0.09, 0.06, h, 0.03, frame).pop();
}
function door(k, x, z, w = 1.2, h = 2.1, col = DARKW, ry = 0, y = 0) {
  k.push(x, y, z, ry).box(0, 0, 0, w + 0.35, h + 0.18, 0.14, WOOD2).box(0, 0, 0.05, w, h, 0.12, col);
  k.box(-w / 6, 0, 0.115, 0.04, h, 0.02, '#38240f').box(w / 6, 0, 0.115, 0.04, h, 0.02, '#38240f').ball(w * 0.32, h * 0.48, 0.14, 0.07, '#d8b04a', { det: 0 }).pop();
}
function banner(k, x, z, h, col, col2, ry = 0) {
  k.push(x, 0, z, ry).beam([0, 0, 0], [0, h, 0], 0.07, DARKW).beam([-0.55, h - 0.25, 0], [0.55, h - 0.25, 0], 0.05, DARKW);
  k.quad([-0.45, h - 2, 0.05], [0.45, h - 2, 0.05], [0.45, h - 0.25, 0.05], [-0.45, h - 0.25, 0.05], col).tri([-0.45, h - 2, 0.05], [0, h - 2.45, 0.05], [0.45, h - 2, 0.05], col);
  k.cyl(0, h - 1.1, 0.08, 0.22, 0.22, 0.03, col2, { rx: Math.PI / 2, seg: 10 }).ball(0, h + 0.1, 0, 0.14, '#e4b83e', { det: 0 }).pop();
}
function awning(k, x, z, w, d, h, c1, c2, ry = 0) {
  k.push(x, 0, z, ry);
  for (const s of [-1, 1]) k.beam([s * w / 2, 0, d / 2], [s * w / 2, h - 0.4, d / 2], 0.07, WOOD).beam([s * w / 2, 0, -d / 2], [s * w / 2, h, -d / 2], 0.07, WOOD);
  const n = Math.round(w / 0.45);
  for (let i = 0; i < n; i++) {
    const a = -w / 2 - 0.15 + i * (w + 0.3) / n, b = a + (w + 0.3) / n, c = i % 2 ? c1 : c2;
    k.quad([a, h - 0.45, d / 2 + 0.35], [b, h - 0.45, d / 2 + 0.35], [b, h, -d / 2 - 0.1], [a, h, -d / 2 - 0.1], c, { jit: 0.03 });
    k.quad([a, h - 0.75, d / 2 + 0.37], [b, h - 0.75, d / 2 + 0.37], [b, h - 0.45, d / 2 + 0.36], [a, h - 0.45, d / 2 + 0.36], c, { jit: 0.03 });
  }
  k.box(0, 0.75, 0, w * 0.92, 0.12, d * 0.7, WOOD2);
  for (const s of [-1, 1]) k.box(s * w * 0.4, 0, 0, 0.12, 0.75, d * 0.6, WOOD);
  for (let i = 0; i < 3; i++) basket(k, (i - 1) * w * 0.28, k.rand(-0.15, 0.15), 0.87, k.pick(['#c8402f', '#e0a83a', '#7f9f3a', '#d9c48a', '#8a4a7a']), 0.85);
  k.pop();
}

/* ================= PRÉHISTOIRE ================= */
export function hideTent(k, s = 1) {
  const n = 9, c = k.pick([HIDE, HIDE2, HIDE3]);
  k.push(0, 0, 0, 0, s);
  k.thatch(0, 0, 0, 5.4, 5.4, 4.5, 0, c, { layers: 3, seg: 14, dark: '#6b4527', pow: 1 });
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.2; k.beam([Math.cos(a) * 2.6, 0.05, Math.sin(a) * 2.6], [-Math.cos(a) * 0.5, 5.3 + k.rand(-0.2, 0.4), -Math.sin(a) * 0.5], 0.075, WOOD2, { r2: 0.045 }); }
  k.tri([-0.85, 0, 2.86], [0.85, 0, 2.86], [0, 2.5, 1.42], '#3a2414').tri([0.85, 0, 2.9], [1.5, 0.1, 3.1], [0.05, 2.5, 1.48], HIDE3);
  k.tri([-0.45, 0.05, 2.9], [0.45, 0.05, 2.9], [0, 1.6, 1.98], WIN, { glow: 0.9, jit: 0 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; if (Math.abs(a - 1.57) > 0.4) k.rock(Math.cos(a) * 2.95, 0.12, Math.sin(a) * 2.95, 0.34, '#a29a8d', { jit: 0.14 }); }
  for (const a of [0.5, 2.5]) k.box(Math.cos(a) * 1.75, 1.5, Math.sin(a) * 1.75, 0.7, 0.6, 0.08, k.pick([HIDE3, '#8a5a34']), { ry: 1.57 - a, rx: -0.55 });
  k.pop();
}
export function boneHut(k) {
  for (let l = 0; l < 4; l++) { const y = l * 0.85, r = [3.5, 3.25, 2.6, 1.5][l], r2 = [3.25, 2.6, 1.5, 0.35][l]; k.cyl(0, y, 0, r2, r, 0.87, l % 2 ? HIDE2 : HIDE, { seg: 14, flat: 1, jit: 0.03 }); }
  for (let i = 0; i < 11; i++) {
    const a = 1.57 + (i + 1) / 12 * 6.283, c = Math.cos(a), s = Math.sin(a);
    k.arc([[c * 3.9, 0, s * 3.9], [c * 3.8, 1.7, s * 3.8], [c * 2.5, 3.1, s * 2.5], [c * 0.5, 3.7, s * 0.5]], 0.2, 0.07, BONE);
  }
  for (const s of [-1, 1]) k.arc([[s * 1.3, 0, 3.9], [s * 1.75, 1.4, 4.2], [s * 1.1, 2.7, 4.1], [s * 0.1, 3.05, 3.8]], 0.24, 0.08, BONE);
  k.box(0, 0, 3.25, 1.7, 2, 0.3, '#3a2414').box(0, 0, 3.42, 1, 1.5, 0.02, WIN, { glow: 0.9 });
  k.ball(0, 3.35, 3.5, 0.55, BONE, { sy: 1.1 }).ball(-0.2, 3.35, 3.98, 0.13, '#2a1c10', { det: 0 }).ball(0.2, 3.35, 3.98, 0.13, '#2a1c10', { det: 0 });
  for (let i = 0; i < 14; i++) { const a = 1.95 + i / 14 * 5.5; k.rock(Math.cos(a) * 3.95, 0.2, Math.sin(a) * 3.95, 0.42, i % 3 ? BONE : '#a29a8d', { jit: 0.1 }); }
  k.emit('smoke', 0, 3.6, 0, 0.7);
}
export function bigFire(k) {
  campfire(k, 0, 0, 1.5);
  for (const a of [0.4, 1.7, 3.5, 4.9]) k.push(Math.cos(a) * 4, 0, Math.sin(a) * 4, -a + 1.57).beam([-1.2, 0.28, 0], [1.2, 0.28, 0], 0.28, WOOD, { seg: 8 }).pop();
  for (const s of [-1, 1]) k.beam([s * 2.1, 0, 0], [s * 1.9, 2.1, 0], 0.08, WOOD);
  k.beam([-2.2, 2, 0], [2.2, 2, 0], 0.06, WOOD2).ball(0, 1.95, 0, 0.42, '#8a4526', { sx: 1.7 });
}
export function rack(k) {
  for (const z of [-1.6, 1.6]) {
    for (const s of [-1, 1]) k.beam([s * 2.4, 0, z - 0.6], [s * 2.4, 2.7, z + 0.05], 0.08, WOOD).beam([s * 2.4, 0, z + 0.6], [s * 2.4, 2.7, z - 0.05], 0.08, WOOD);
    k.beam([-2.8, 2.5, z], [2.8, 2.5, z], 0.07, WOOD2);
    for (let i = 0; i < 4; i++) { const x = -1.8 + i * 1.2, c = k.pick([HIDE, HIDE2, HIDE3, '#8b5b3a']); if (z < 0) k.box(x, 0.8, z, 0.95, 1.7, 0.05, c, { rz: k.rand(-0.05, 0.05) }); else for (let j = 0; j < 3; j++) k.ball(x + j * 0.3 - 0.3, 2.05, z, 0.3, '#c98a6a', { sx: 0.32, sy: 1.1, sz: 0.4, det: 0 }); }
  }
  k.rock(3.4, 0.3, 0.6, 0.6, '#a29a8d').rock(-3.3, 0.25, -0.6, 0.5, '#a29a8d');
}
export function knapping(k) {
  for (const s of [-1, 1]) k.beam([s * 2.4, 0, 1.2], [s * 2.4, 2.8, 1.2], 0.1, WOOD).beam([s * 2.4, 0, -1.8], [s * 2.4, 1.2, -1.8], 0.1, WOOD);
  for (let i = 0; i < 6; i++) k.quad([-2.8 + i * 0.95, 2.95, 1.5], [-1.9 + i * 0.95, 2.95, 1.5], [-1.9 + i * 0.95, 1, -2.2], [-2.8 + i * 0.95, 1, -2.2], i % 2 ? HIDE : HIDE3);
  k.rock(-0.6, 0.35, 0, 0.7, '#8c8a86').rock(1.1, 0.3, 0.4, 0.55, '#75736f');
  for (let i = 0; i < 26; i++) k.rock(k.rand(-2.4, 2.4), 0.06, k.rand(-0.8, 2.6), k.rand(0.08, 0.2), k.pick(['#6f6d6a', '#b9b3a6', '#55534f']), { jit: 0.2 });
  for (let i = 0; i < 4; i++) k.beam([2.9, 0, -1 + i * 0.5], [2.45, 3.1, -0.9 + i * 0.4], 0.05, WOOD2).cone(2.44, 3.05, -0.9 + i * 0.4, 0.12, 0.45, '#6f6d6a', { seg: 4 });
}
export function paintedRock(k) {
  k.rock(0, 2, -2.2, 5.2, '#c9b596', { sx: 1.25, sy: 1.1, sz: 0.75, ry: 0.4, jit: 0.02 }).rock(-5, 1, -2.4, 2.8, '#b7a384', { ry: 1, jit: 0.02 }).rock(5.2, 1.3, -2.8, 3.1, '#bfab8c', { ry: 2, jit: 0.02 });
  k.push(0, 0.4, 1.45).box(0, 0, 0, 7.6, 4.2, 0.6, '#cfbb9b', { rx: -0.1, jit: 0.01 }).pop();
  for (let i = 0; i < 11; i++) k.rock(-4 + i * 0.8, i % 2 ? 4.5 : 4.1, 0.6, 0.9, '#c4b090', { jit: 0.03 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.rock(s * 4, 0.6 + i * 1.1, 0.8, 0.85, '#c4b090', { jit: 0.03 });
  // bêtes et mains peintes à l'ocre, sur la face inclinée
  const f = (x, y) => [x, y, 1.86 - (y - 0.4) * 0.1];
  const poly = (ox, oy, s, pts, col) => { for (let i = 1; i < pts.length - 1; i++) k.tri(f(ox + pts[0][0] * s, oy + pts[0][1] * s), f(ox + pts[i][0] * s, oy + pts[i][1] * s), f(ox + pts[i + 1][0] * s, oy + pts[i + 1][1] * s), col, { jit: 0.03 }); };
  const beast = (ox, oy, s, col) => {
    poly(ox, oy, s, [[0, 0.5], [0.05, 0.95], [0.5, 1.3], [1, 1.15], [1.7, 1], [2, 0.8], [1.95, 0.45], [1, 0.35]], col);
    poly(ox, oy, s, [[0.1, 0.9], [-0.45, 0.85], [-0.6, 0.55], [-0.35, 0.4], [0.05, 0.5]], col);
    for (const q of [0.15, 0.45, 1.5, 1.78]) poly(ox, oy, s, [[q, 0.5], [q + 0.16, 0.5], [q + 0.1, -0.15], [q, -0.15]], col);
    poly(ox, oy, s, [[-0.35, 0.82], [-0.25, 0.86], [-0.5, 1.2]], '#3a2016');
  };
  beast(-2.9, 2.6, 0.95, '#a5381e'); beast(0.6, 2.9, 0.8, '#7c2a18'); beast(-1.2, 1.35, 0.9, '#c9702a'); beast(1.7, 1.2, 0.75, '#4a2418');
  for (const [x, y] of [[-3, 1.3], [-2.3, 1.7], [0.9, 2.2], [3.1, 2.4]]) { poly(x, y, 0.4, [[-0.3, 0], [0.3, 0], [0.35, 0.5], [-0.35, 0.5]], '#a5381e'); for (let i = 0; i < 4; i++) poly(x, y, 0.4, [[-0.35 + i * 0.19, 0.45], [-0.23 + i * 0.19, 0.45], [-0.24 + i * 0.2, 1.05], [-0.33 + i * 0.2, 1.05]], '#a5381e'); }
  torch(k, -4.6, 2.6, 1.8); torch(k, 4.6, 2.6, 1.8); bush(k, -6.6, 0.4, 1); bush(k, 7.3, -0.2, 1.1);
}
export function tuskGate(k) {
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.arc([[s * 2, 0, i * 1.8], [s * 2.7, 1.8, i * 1.8], [s * 1.9, 3.6, i * 1.8], [s * 0.2, 4.2, i * 1.8]], 0.26, 0.08, BONE);
  for (const s of [-1, 1]) { k.beam([s * 3.4, 0, 0], [s * 3.4, 2.6, 0], 0.12, WOOD).ball(s * 3.4, 2.8, 0, 0.4, BONE); for (const q of [-1, 1]) k.arc([[s * 3.4 + q * 0.2, 2.9, 0], [s * 3.4 + q * 0.75, 3.1, 0], [s * 3.4 + q * 0.8, 3.6, 0]], 0.09, 0.03, '#5b4632', { n: 4 }); }
}
export function raft(k) { // rive, pirogue tirée au sec
  k.push(-2, 0.1, 1.5, 0.5); dugout(k); k.pop();
  for (let i = 0; i < 5; i++) k.beam([1.5 + i * 0.5, 0.2, -1], [1.5 + i * 0.5, 0.2, 3], 0.24, k.pick([WOOD, WOOD2]));
  for (const z of [-0.3, 2.2]) k.beam([1.2, 0.45, z], [3.8, 0.45, z], 0.08, DARKW);
  basket(k, 5, 0.4, 0, '#b9c4cc'); basket(k, 5.6, 1.2, 0, '#b9c4cc');
}
export function dugout(k) {
  const n = 8; for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const w = t => 0.62 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))) ** 0.5, a = i / n, b = (i + 1) / n, x = t => (t - 0.5) * 5.4, e = t => 0.55 + (2 * t - 1) ** 4 * 0.3;
    k.quad([x(a), 0.02, 0], [x(b), 0.02, 0], [x(b), e(b), s * w(b)], [x(a), e(a), s * w(a)], WOOD).quad([x(a), 0.15, 0], [x(b), 0.15, 0], [x(b), e(b), s * w(b) * 0.82], [x(a), e(a), s * w(a) * 0.82], DARKW);
    k.quad([x(a), e(a), s * w(a)], [x(b), e(b), s * w(b)], [x(b), e(b), s * w(b) * 0.82], [x(a), e(a), s * w(a) * 0.82], WOOD2);
  }
}
export function logBridge(k) { // le long de z, de -11 à 11
  for (let i = 0; i < 4; i++) k.beam([-0.75 + i * 0.5, -0.12, -11.5], [-0.75 + i * 0.5 + k.rand(-0.1, 0.1), -0.12, 11.5], 0.27, k.pick([WOOD, WOOD2]), { r2: 0.22, seg: 8 });
  for (const z of [-5, 0, 5]) k.rock(0, -1.6, z, 1.9, '#8f887c', { sy: 0.75 });
  for (let i = 0; i < 6; i++) k.beam([-1.1, 0.1, -9 + i * 3.6], [1.1, 0.1, -9 + i * 3.6], 0.06, '#c9a469');
}
export function pit(k) { // fosse à provisions
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.rock(Math.cos(a) * 1.6, 0.15, Math.sin(a) * 1.6, 0.42, '#a29a8d', { jit: 0.14 }); }
  k.cyl(0, 0.02, 0, 1.4, 1.4, 0.06, '#3b2a1b', { seg: 14 });
  for (let i = 0; i < 4; i++) basket(k, 2.6 + (i % 2) * 0.9, -0.8 + Math.floor(i / 2) * 1, 0, k.pick(['#8a2f3a', '#6b4a8a', '#a97c43']));
  k.beam([-1.8, 0.35, -0.7], [1.5, 0.35, 0.8], 0.09, WOOD);
}

/* ================= GAULOIS ================= */
export function gaulHouse(k, w = 7, d = 5.4, v = 0) {
  const h = 2.3, wall = k.pick([DAUB, DAUB2, '#f0dcb4']);
  k.box(0, 0, 0, w + 0.3, 0.3, d + 0.3, '#a0978a').box(0, 0.2, 0, w, h, d, wall, { jit: 0.02 });
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 4; i++) k.box((i / 4 - 0.5) * w, 0.2, s * d / 2, 0.24, h, 0.24, WOOD);
    k.box(0, h - 0.05, s * d / 2, w + 0.3, 0.24, 0.26, WOOD).box(0, 1.15, s * d / 2, w, 0.15, 0.2, WOOD2);
    for (let i = 0; i < 3; i++) k.box(s * w / 2, 0.2, (i / 2 - 0.5) * d * 0.96, 0.24, h, 0.24, WOOD);
    k.beam([-w / 2, 1.2, s * (d / 2 + 0.05)], [-w / 4, h, s * (d / 2 + 0.05)], 0.08, WOOD).beam([w / 2, 1.2, s * (d / 2 + 0.05)], [w / 4, h, s * (d / 2 + 0.05)], 0.08, WOOD);
  }
  k.thatch(0, h + 0.05, 0, w + 1.8, d + 1.8, 3.7, w * 0.5, k.pick([STRAW, STRAW2, '#dcb45e']), { layers: 5 });
  k.beam([-w * 0.27, h + 3.72, 0], [w * 0.27, h + 3.72, 0], 0.17, DARKW);
  for (let i = 0; i < 4; i++) { const x = (i / 3 - 0.5) * w * 0.48; k.beam([x - 0.05, h + 3.3, 0.45], [x + 0.05, h + 4.3, -0.3], 0.055, WOOD).beam([x + 0.05, h + 3.3, -0.45], [x - 0.05, h + 4.3, 0.3], 0.055, WOOD); }
  door(k, v ? w * 0.18 : 0, d / 2 + 0.08, 1.25, 1.95, k.pick(['#6b3a1f', '#3f5a3a', '#7a2f22']));
  windowGlow(k, v ? -w * 0.22 : w * 0.31, 1.05, d / 2 + 0.05, 0.62, 0.62); if (!v) windowGlow(k, -w * 0.31, 1.05, d / 2 + 0.05, 0.62, 0.62);
  windowGlow(k, w / 2 + 0.05, 1.05, 0, 0.6, 0.6, Math.PI / 2); windowGlow(k, -w / 2 - 0.05, 1.05, 0, 0.6, 0.6, -Math.PI / 2);
  if (v) { woodpile(k, w / 2 + 1, -0.6, Math.PI / 2); shield(k, w * 0.38, 1.5, d / 2 + 0.2, k.pick(['#2f6f9f', '#b43a2a', '#3f7a3a'])); }
  else { barrel(k, w / 2 + 0.6, d / 2 - 0.4); barrel(k, w / 2 + 0.7, d / 2 - 1.5); }
  basket(k, -w / 2 - 0.1, d / 2 + 0.8);
  k.emit('smoke', 0, h + 4, 0, 0.8);
}
export function gaulHall(k) {
  const w = 14, d = 8, h = 3;
  k.box(0, 0, 0, w + 0.6, 0.45, d + 0.6, '#a0978a').box(0, 0.4, 0, w, h, d, '#efdcb2', { jit: 0.02 });
  for (const s of [-1, 1]) { for (let i = 0; i <= 8; i++) k.box((i / 8 - 0.5) * w, 0.4, s * d / 2, 0.3, h, 0.3, WOOD); k.box(0, h + 0.2, s * d / 2, w + 0.4, 0.3, 0.34, WOOD).box(0, 0.4, s * (d / 2 + 0.03), w, 0.75, 0.1, '#a5452e'); }
  k.thatch(0, h + 0.35, 0, w + 2.4, d + 2.6, 5.4, w * 0.62, STRAW, { layers: 7, seg: 40 });
  k.beam([-w * 0.34, h + 5.75, 0], [w * 0.34, h + 5.75, 0], 0.24, DARKW);
  for (const s of [-1, 1]) { k.arc([[s * w * 0.34, h + 5.75, 0], [s * (w * 0.34 + 0.8), h + 6.3, 0], [s * (w * 0.34 + 0.9), h + 7.1, 0], [s * (w * 0.34 + 0.4), h + 7.3, 0]], 0.2, 0.06, DARKW, { n: 5 }); }
  k.push(0, 0, d / 2 + 1.5); // porche
  for (const s of [-1, 1]) { k.cyl(s * 1.9, 0, 0, 0.24, 0.28, 3.3, '#8f3b25').cyl(s * 1.9, 1.4, 0, 0.3, 0.3, 0.25, '#e0a83a').cyl(s * 1.9, 2.6, 0, 0.3, 0.3, 0.25, '#e0a83a'); }
  k.thatch(0, 3.2, -0.6, 5.6, 4, 1.7, 2.4, STRAW2, { layers: 3 }); k.pop();
  door(k, 0, d / 2 + 0.1, 2, 2.4, '#5a2e18', 0, 0.35);
  for (const x of [-5.6, -4.2, 4.2, 5.6]) shield(k, x, 2.1, d / 2 + 0.24, k.pick(['#2f6f9f', '#b43a2a', '#3f7a3a', '#d08a2a']));
  for (const s of [-1, 1]) { windowGlow(k, s * 3, 1.4, d / 2 + 0.05, 0.7, 0.8); banner(k, s * 3.1, d / 2 + 2.6, 5, '#2f7a4a', '#e4b83e'); torch(k, s * 5.4, d / 2 + 2.2); }
  barrel(k, 7.8, 2.6); barrel(k, 7.9, 1.5); barrel(k, 7.85, 2, 1);
  k.emit('smoke', 1, h + 5.8, 0, 1.1);
}
export function fanum(k) { // sanctuaire gaulois : tour centrale et galerie
  k.box(0, 0, 0, 13, 0.5, 13, '#a0978a').box(0, 0.5, 0, 6, 6.2, 6, '#f0dcb4', { jit: 0.02 });
  for (const a of [0, 1, 2, 3]) {
    k.push(0, 0.5, 0, a * Math.PI / 2);
    for (let i = 0; i < 5; i++) { const x = -5.6 + i * 2.8; k.cyl(x, 0, 5.6, 0.2, 0.25, 2.8, '#a13c27').cyl(x, 2.1, 5.6, 0.27, 0.27, 0.2, '#e4b83e'); }
    k.box(0, 2.8, 5.6, 11.8, 0.3, 0.36, WOOD);
    k.quad([-6.4, 2.9, 6.4], [6.4, 2.9, 6.4], [3, 4.7, 3], [-3, 4.7, 3], '#8a6844', { jit: 0.02 });
    for (let r = 0; r < 4; r++) for (let i = 0; i < 16 - r * 2; i++) { const t = r / 4, L = 6.4 - t * 3.4, n = 16 - r * 2, y = 2.98 + t * 1.8, z = 6.42 - t * 3.4; k.box(-L + (i + 0.5) * 2 * L / n, y, z - 0.35, 2 * L / n * 0.93, 0.08, 1, '#93704a', { rx: 0.48, jit: 0.16 }); }
    for (const x of [-1.6, 1.6]) windowGlow(k, x, 4.6, 3.02, 0.6, 1);
    k.box(0, 5.9, 3, 6.3, 0.3, 0.3, WOOD).pop();
  }
  k.pyr(0, 6.9, 0, 7.6, 4.4, '#8a6640', { rows: 8 }).beam([0, 11, 0], [0, 12.6, 0], 0.08, DARKW);
  k.cyl(0, 11.9, 0, 0.55, 0.55, 0.1, '#e4b83e', { rx: Math.PI / 2, seg: 12 });
  door(k, 0, 3.08, 1.8, 2.6, '#5a2e18', 0, 0.5); k.box(0, 0, 6.9, 4, 0.25, 1, STONE);
  for (const s of [-1, 1]) { torch(k, s * 2.6, 7.6); k.cyl(s * 5, 0, 8, 0.3, 0.36, 2.8, '#7a5230').ball(s * 5, 3, 8, 0.44, '#8a6038').ball(s * 5 - 0.15, 3.08, 8.38, 0.08, '#20140a', { det: 0 }).ball(s * 5 + 0.15, 3.08, 8.38, 0.08, '#20140a', { det: 0 }); }
}
export function stilts(k) { // grenier sur pilotis
  for (const x of [-1.8, 0, 1.8]) for (const z of [-1.5, 1.5]) k.cyl(x, 0, z, 0.17, 0.2, 1.8, WOOD).cyl(x, 1.55, z, 0.42, 0.42, 0.12, '#a0978a', { seg: 10 });
  k.box(0, 1.75, 0, 4.8, 0.2, 4.2, WOOD2);
  for (let i = 0; i < 5; i++) k.box(0, 1.95 + i * 0.4, 0, 4.2, 0.36, 3.6, i % 2 ? WOOD2 : '#a47748');
  k.thatch(0, 3.9, 0, 5.8, 5.2, 2.7, 2.1, STRAW, { layers: 4 }).box(0, 2.1, 1.85, 1.1, 1.3, 0.1, DARKW);
  k.beam([-0.4, 0, 3.4], [-0.4, 2, 2], 0.06, WOOD).beam([0.4, 0, 3.4], [0.4, 2, 2], 0.06, WOOD);
  for (let i = 1; i < 6; i++) k.beam([-0.4, i * 0.34, 3.4 - i * 0.24], [0.4, i * 0.34, 3.4 - i * 0.24], 0.045, WOOD2);
  basket(k, 3, 1.4); basket(k, 3.2, 0.4); barrel(k, -3.2, 1);
}
export function gaulForge(k) {
  for (const x of [-3, 3]) for (const z of [-2.2, 2.2]) k.cyl(x, 0, z, 0.19, 0.22, 2.8, WOOD);
  k.box(0, 0.1, -2.2, 6, 2.6, 0.2, DAUB2).box(-3, 0.1, -1, 0.2, 2.6, 2.4, DAUB2).thatch(0, 2.75, 0, 7.8, 6.2, 3, 4, STRAW2, { layers: 5 });
  k.stones(-1.6, 0, -1.2, 1.9, 1, 1.5, '#8d857a', 10).box(-1.6, 1, -1.2, 1.3, 0.12, 1, '#ff7a1e', { glow: 1.8 }).stones(-1.6, 1, -1.9, 1.2, 4.6, 0.8, '#8d857a', 14);
  k.box(0.9, 0, 0.6, 0.6, 0.6, 0.6, DARKW).box(0.9, 0.6, 0.6, 0.95, 0.3, 0.42, '#54565c').cone(1.6, 0.75, 0.6, 0.15, 0.5, '#54565c', { rz: -1.57 });
  k.box(3, 1.3, 1, 0.12, 0.1, 2.2, WOOD2); for (let i = 0; i < 4; i++) k.box(3.1, 0.7, 0.2 + i * 0.5, 0.05, 1.3, 0.13, '#aab0b8').box(3.1, 1.9, 0.2 + i * 0.5, 0.07, 0.08, 0.34, '#d8b04a');
  for (const [i, c] of ['#2f6f9f', '#b43a2a', '#3f7a3a'].entries()) shield(k, 4 + i * 0.1, 0.75, 0.6 + i * 0.95, c, 1.1);
  barrel(k, 2, 2.6); woodpile(k, -4.4, 0.8, 1.57); k.emit('smoke', -1.6, 6, -1.9, 1.6).emit('halo', -1.6, 1.3, -0.6, 1.8);
}
export function gaulMarket(k) {
  const C = [['#b43a2a', '#f1e2bd'], ['#2f7a4a', '#e9c558'], ['#2f6f9f', '#f1e2bd'], ['#d08a2a', '#8a3a24']];
  awning(k, -4.4, -2, 3.4, 2.2, 2.8, ...C[0]); awning(k, 0.2, -2.3, 3.4, 2.2, 2.8, ...C[1]); awning(k, 4.8, -1.9, 3.4, 2.2, 2.8, ...C[2]); awning(k, -5, 3, 3.2, 2.2, 2.7, ...C[3], 0.5);
  for (let i = 0; i < 7; i++) amphora(k, 3 + (i % 4) * 0.7, 2.6 + Math.floor(i / 4) * 0.75);
  for (const [x, z] of [[-1.5, 2.6], [-0.4, 3.2], [-0.7, 2]]) barrel(k, x, z);
  k.push(6.8, 0, 3, -0.6); cart(k); k.pop();
}
export function cart(k, load = STRAW) {
  k.box(0, 0.75, 0, 1.7, 0.14, 2.8, WOOD2); for (const s of [-1, 1]) {
    k.box(s * 0.82, 0.85, 0, 0.1, 0.6, 2.8, WOOD);
    k.cyl(s * 1.03, 0.62, 0.1, 0.62, 0.62, 0.12, WOOD, { seg: 14, rz: 1.57 }).cyl(s * 1.08, 0.62, 0.1, 0.17, 0.17, 0.16, '#4c4a48', { rz: 1.57 }).beam([s * 0.35, 0.8, 1.3], [s * 0.3, 0.95, 3.6], 0.06, WOOD);
  }
  k.ball(0, 1.05, -0.2, 0.8, load, { sx: 0.9, sy: 0.75, sz: 1.45, jit: 0.02 });
}
export function gaulTavern(k) { // banquet
  k.push(0, 0, -2.4); gaulHouse(k, 9, 5, 0); k.pop();
  for (const x of [-3.6, 3.6]) { k.box(x, 0.85, 3.6, 1.2, 0.12, 3.6, WOOD2); for (const z of [2.2, 5]) k.box(x, 0, z, 0.9, 0.85, 0.16, WOOD); for (const s of [-1, 1]) k.box(x + s * 1.1, 0.42, 3.6, 0.42, 0.1, 3.6, WOOD); for (let i = 0; i < 4; i++) k.cyl(x + k.rand(-0.35, 0.35), 0.97, 2.3 + i * 0.8, 0.13, 0.1, 0.24, k.pick(['#c8703f', '#d8b04a', '#8a4526'])); }
  k.push(0, 0, 4); campfire(k, 0, 0, 0.9); for (const s of [-1, 1]) k.beam([s * 1.5, 0, -0.3], [s * 1.5, 1.7, 0.02], 0.07, DARKW).beam([s * 1.5, 0, 0.3], [s * 1.5, 1.7, -0.02], 0.07, DARKW);
  k.beam([-1.9, 1.5, 0], [1.9, 1.5, 0], 0.05, '#4c4a48').ball(0, 1.5, 0, 0.45, '#9c4a22', { sx: 1.8 }).ball(0.95, 1.5, 0, 0.26, '#9c4a22', { sx: 1.4 }).pop();
}
export function gaulPillar(k) { // pilier sculpté
  k.cyl(0, 0, 0, 2.3, 2.5, 0.35, '#a0978a', { seg: 12 }).cyl(0, 0.35, 0, 1.7, 1.8, 0.3, '#b5ab9b', { seg: 12 });
  k.cyl(0, 0.6, 0, 0.5, 0.62, 5.4, WOOD, { seg: 8 });
  for (let i = 0; i < 3; i++) { const y = 1.4 + i * 1.5; k.push(0, y, 0, i * 0.7).ball(0, 0.3, 0.3, 0.52, WOOD2, { sy: 1.2 }).ball(-0.17, 0.42, 0.77, 0.08, '#20140a', { det: 0 }).ball(0.17, 0.42, 0.77, 0.08, '#20140a', { det: 0 }).box(0, 0, 0.78, 0.5, 0.12, 0.12, '#e4b83e').box(0, 0.18, 0.8, 0.12, 0.2, 0.1, DARKW).pop(); }
  k.cyl(0, 5.9, 0, 0.9, 0.9, 0.16, '#e4b83e', { seg: 16, rx: 1.57 });
  for (let i = 0; i < 6; i++) k.beam([0, 5.9, 0.12], [Math.cos(i * 1.047) * 0.85, 5.9 + Math.sin(i * 1.047) * 0.85, 0.12], 0.06, '#a5452e');
  for (const a of [0.8, 2.35, 3.9, 5.5]) torch(k, Math.cos(a) * 3.1, Math.sin(a) * 3.1);
}
export function nemeton(k) { // bois sacré : chêne géant et pierres dressées
  k.cyl(0, 0, 0, 1.3, 2.3, 5.5, '#6b4a2e', { seg: 11 });
  for (let i = 0; i < 7; i++) { const a = i * 0.9; k.beam([Math.cos(a) * 1.4, 0.5, Math.sin(a) * 1.4], [Math.cos(a) * 3.8, -0.1, Math.sin(a) * 3.8], 0.55, '#6b4a2e', { r2: 0.12 }).beam([0, 4.3 + (i % 3) * 0.4, 0], [Math.cos(a) * 5, 8, Math.sin(a) * 5], 0.5, '#6b4a2e', { r2: 0.2 }); }
  for (let i = 0; i < 15; i++) { const a = i * 2.4, r = i < 9 ? 5.2 : 2.6; k.rock(Math.cos(a) * r, i < 9 ? k.rand(7.6, 9.2) : k.rand(10, 11.6), Math.sin(a) * r, k.rand(2.5, 3.2), k.pick(['#5c9a35', '#6aa83c', '#4f8a30']), { soft: 1, jit: 0.12, sy: 0.8 }); }
  for (let i = 0; i < 6; i++) k.ball(Math.cos(i) * 4.6, 6 + (i % 2) * 0.5, Math.sin(i) * 4.6, 0.55, '#c9d76a', { det: 0 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.13; k.push(Math.cos(a) * 11.5, -0.2, Math.sin(a) * 11.5, -a + 1.57).rock(0, 1.5, 0, 1.15, '#a7a79c', { sx: 0.85, sy: k.rand(1.7, 2.5), sz: 0.55, ry: 0.2 }).pop(); }
  for (const s of [-1, 1]) k.rock(-7.6, 1, s * 1.5, 1, '#a7a79c', { sy: 1.3, sz: 0.7, ry: 0 }); k.rock(-7.6, 2.7, 0, 2.5, '#b5b5a8', { sx: 0.65, sy: 0.25, ry: 0 });
  torch(k, -6, 4); torch(k, -6, -4); torch(k, 5, 6);
}
export function gaulDock(k) {
  k.box(0, 0.1, 5, 3, 0.18, 13, WOOD2, { jit: 0.02 }); for (let i = 0; i < 20; i++) k.box(0, 0.2, -1.2 + i * 0.65, 3.1, 0.1, 0.55, k.pick([WOOD2, '#a47748', WOOD]), { jit: 0.1 });
  k.box(0, 0.12, 10, 9, 0.24, 2.6, WOOD2); for (const x of [-4.2, -1.4, 1.4, 4.2]) for (const z of [2.5, 9, 11.2]) if (z > 3 || Math.abs(x) < 2) k.cyl(x, -4, z, 0.19, 0.19, 5, WOOD);
  for (const [x, z] of [[-3.6, 9.6], [-2.8, 10.2], [3.7, 10]]) barrel(k, x, z, 0.35); crate(k, 2.6, 9.5, 0.35); torch(k, 1.2, 8.6, 2.6);
  k.push(-3.6, -1.55, 5.6, 1.57); dugout(k); k.pop(); k.push(3.8, -1.55, 5.2, 1.5, 1.15); dugout(k); k.pop();
}
export function woodBridge(k) {
  for (let i = 0; i < 34; i++) { const z = -11.6 + i * 0.7; k.box(0, 0.35 * Math.sin((z + 11.6) / 23.2 * Math.PI) - 0.14, z, 4.4, 0.16, 0.62, k.pick([WOOD2, '#a47748', WOOD]), { jit: 0.1 }); }
  for (const s of [-1, 1]) {
    k.beam([s * 1.9, -0.25, -11.6], [s * 1.9, 0.1, 0], 0.2, DARKW).beam([s * 1.9, 0.1, 0], [s * 1.9, -0.25, 11.6], 0.2, DARKW);
    for (const z of [-9.5, -4, 4, 9.5]) { k.cyl(s * 1.95, -4.5, z, 0.2, 0.24, 5.9, WOOD).beam([s * 1.95, -1.2, z], [-s * 1.95, -2.4, z], 0.11, DARKW); }
    k.beam([s * 2.05, 1.05, -11], [s * 2.05, 1.35, 0], 0.09, WOOD).beam([s * 2.05, 1.35, 0], [s * 2.05, 1.05, 11], 0.09, WOOD);
    for (let i = 0; i < 9; i++) k.beam([s * 2.05, 0, -11 + i * 2.75], [s * 2.05, 1.25, -11 + i * 2.75], 0.08, WOOD);
    torch(k, s * 2.5, -12, 2.6); torch(k, s * 2.5, 12, 2.6);
  }
}
export function wheat(k, w = 22, d = 13, hedge = true) {
  const c = ['#e5b63f', '#eec459', '#d9a732', '#f2cf6b'];
  for (let z = -d / 2 + 0.5; z < d / 2 - 0.2; z += 0.72) for (let x = -w / 2 + 0.4; x < w / 2 - 0.2; x += 0.42) {
    const X = x + k.rand(-0.12, 0.12), Z = z + k.rand(-0.14, 0.14), h = k.rand(0.95, 1.4);
    k.cone(X, 0, Z, k.rand(0.17, 0.25), h, k.pick(c), { seg: 3, jit: 0.1, ry: k.rand(0, 3), rx: k.rand(-0.12, 0.2), rz: k.rand(-0.18, 0.12) });
  }
  if (hedge) for (let i = 0; i <= w / 1.9; i++) for (const s of [-1, 1]) { const x = -w / 2 + i * 1.9; k.beam([x, 0, s * (d / 2 + 0.9)], [x, 1, s * (d / 2 + 0.9)], 0.08, WOOD); if (i) k.beam([x - 1.9, 0.75, s * (d / 2 + 0.9)], [x, 0.75, s * (d / 2 + 0.9)], 0.05, WOOD2).beam([x - 1.9, 0.4, s * (d / 2 + 0.9)], [x, 0.4, s * (d / 2 + 0.9)], 0.05, WOOD2); }
}
export function gaulFarm(k) {
  gaulHouse(k, 8, 5.4, 1); k.push(-8, 0, 1); stilts(k); k.pop();
  k.cone(7.5, 0, 1.5, 1.7, 3, STRAW, { seg: 12 }).cone(9.6, 0, 3, 1.3, 2.3, STRAW2, { seg: 12 });
}

/* ================= ROMAINS ================= */
function walls(k, x, z, w, h, d, c = PLASTER) { k.box(x, 0, z, w + 0.12, 0.95, d + 0.12, POMPEI, { jit: 0.03 }).box(x, 0.3, z, w, h - 0.3, d, c, { jit: 0.02 }).box(x, 0.95, z, w + 0.16, 0.09, d + 0.16, MARBLE).box(x, h - 0.18, z, w + 0.22, 0.2, d + 0.22, MARBLE); }
export function romanHouse(k, v = 0) {
  const c = k.pick([PLASTER, '#f2dcae', '#e6b873', '#ecb98a']);
  if (v === 1) { // insula, trois niveaux
    const w = 7.4, d = 6;
    k.box(0, 0, 0, w + 0.2, 2.7, d + 0.2, '#e3cda3', { jit: 0.02 }).box(0, 2.7, 0, w, 5, d, c, { jit: 0.02 }).box(0, 2.6, 0, w + 0.5, 0.22, d + 0.5, MARBLE).box(0, 5.2, 0, w + 0.25, 0.16, d + 0.25, MARBLE);
    for (const y of [3.4, 5.9]) for (let i = 0; i < 4; i++) { windowGlow(k, -2.7 + i * 1.8, y, d / 2 + 0.05, 0.72, 1.05, 0, '#7a3a24'); if (i < 3) for (const s of [-1, 1]) windowGlow(k, s * (w / 2 + 0.05), y, -1.8 + i * 1.8, 0.7, 1, s * 1.571, '#7a3a24'); }
    k.box(0, 5.15, d / 2 + 0.6, 4.2, 0.14, 1.2, WOOD2); for (let i = 0; i < 9; i++) k.beam([-2 + i * 0.5, 5.25, d / 2 + 1.12], [-2 + i * 0.5, 6, d / 2 + 1.12], 0.04, WOOD); k.beam([-2.05, 6, d / 2 + 1.12], [2.05, 6, d / 2 + 1.12], 0.06, WOOD);
    for (const x of [-1.6, 0.2, 1.7]) k.ball(x, 5.5, d / 2 + 1.05, 0.27, k.pick(['#d9486a', '#e8a13a', GREEN]), { det: 0 });
    for (const x of [-2.2, 0, 2.2]) k.box(x, 0, d / 2 + 0.08, 1.6, 2, 0.12, '#5d3a22').box(x, 2, d / 2 + 0.1, 1.8, 0.2, 0.16, MARBLE);
    k.tiles(0, 7.7, 0, w, d, 1.7, TILE).gable(0, 7.7, 0, w, 1.6, d, c); awning(k, -2.1, d / 2 + 1.5, 2.6, 1.6, 2.5, '#b8322a', '#f4ead2'); amphora(k, 1.6, d / 2 + 0.7); amphora(k, 2.3, d / 2 + 0.8); return;
  }
  const w = 7.6, d = 5.6; walls(k, 0, 0, w, 3.3, d, c); k.gable(0, 3.3, 0, w, 1.6, d, c).tiles(0, 3.3, 0, w, d, 1.7, k.pick([TILE, TILE2, '#c4562f']));
  door(k, 0, d / 2 + 0.1, 1.4, 2.2, '#6e2a1c'); for (const s of [-1, 1]) { k.column(s * 1.25, 0, d / 2 + 1.1, 2.6, 0.17); windowGlow(k, s * 2.7, 1.45, d / 2 + 0.06, 0.8, 1, 0, '#7a3a24'); windowGlow(k, s * (w / 2 + 0.06), 1.45, 0, 0.8, 1, s * 1.571, '#7a3a24'); }
  k.push(0, 2.6, d / 2 + 0.75, 1.571).tiles(0, 0.1, 0, 1.6, 2.9, 0.75, TILE, { over: 0.2, end: 0.1 }).gable(0, 0.05, 0, 1.5, 0.7, 2.8, MARBLE).pop();
  if (v === 2) { // pergola
    for (const x of [4.6, 7]) for (const z of [-1.6, 1.6]) k.column(x, 0, z, 2.6, 0.15); for (let i = 0; i < 6; i++) k.beam([4.2, 2.65, -2 + i * 0.8], [7.4, 2.65, -2 + i * 0.8], 0.06, WOOD); for (let i = 0; i < 12; i++) k.ball(k.rand(4.4, 7.2), 2.8, k.rand(-1.8, 1.8), k.rand(0.35, 0.6), k.pick([GREEN, '#6f9c3c', '#8a4a9a']), { det: 0, sy: 0.5 });
    k.box(5.8, 0.7, 0, 1.3, 0.12, 1.3, MARBLE).box(5.8, 0, 0, 0.4, 0.7, 0.4, MARBLE);
  } else { cypress(k, -w / 2 - 1, d / 2 - 0.3, 5.4); amphora(k, w / 2 + 0.6, d / 2); amphora(k, w / 2 + 0.7, d / 2 - 0.8); }
}
export function domus(k) { // atrium devant, jardin à péristyle derrière
  const W = 16, h = 3.6;
  walls(k, 0, 4.3, W, h, 3.6); walls(k, 0, -6.2, W, h, 3.4); walls(k, -6.3, -1, 3.4, h, 7); walls(k, 6.3, -1, 3.4, h, 7);
  k.tiles(0, h, 4.3, W, 3.6, 1.4, TILE).gable(0, h, 4.3, W, 1.3, 3.6, PLASTER).tiles(0, h, -6.2, W, 3.4, 1.4, TILE).gable(0, h, -6.2, W, 1.3, 3.4, PLASTER);
  for (const s of [-1, 1]) k.push(s * 6.3, h, -1, 1.571).tiles(0, 0, 0, 7.4, 3.4, 1.2, TILE2, { end: 0 }).pop();
  k.box(0, 0.02, -1, 9, 0.08, 6.9, '#e8dcc0').box(0, 0.05, -1, 3.8, 0.3, 2.6, MARBLE).box(0, 0.3, -1, 3.2, 0.08, 2, '#3fb6c9', { glow: 0.05 });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.column(-3.6 + i * 2.4, 0, -1 + s * 2.8, 2.7, 0.17); for (const s of [-1, 1]) k.box(0, 2.7, -1 + s * 2.8, 8, 0.25, 0.5, MARBLE);
  for (const [x, z] of [[-3.4, -0.6], [3.4, -1.4], [-3.4, -2], [3.4, 0]]) bush(k, x, z, 0.55); cypress(k, -2.6, -1, 4.6); cypress(k, 2.6, -1, 4.6);
  door(k, 0, 6.2, 2, 2.6, '#6e2a1c'); for (const s of [-1, 1]) { k.column(s * 1.7, 0, 7.4, 3.2, 0.24); for (const x of [3.6, 6]) windowGlow(k, s * x, 1.5, 6.16, 0.9, 1.1, 0, '#7a3a24'); torch(k, s * 2.7, 7.6); bush(k, s * 5, 7.1, 0.6); }
  k.push(0, 3.2, 6.9, 1.571).box(0, 0, 0, 2.2, 0.3, 4.4, MARBLE).tiles(0, 0.35, 0, 2, 4.2, 1.1, TILE, { over: 0.2, end: 0.2 }).gable(0, 0.3, 0, 2, 1, 4, MARBLE).pop();
}
export function temple(k) { // temple sur podium
  const w = 10.4, d = 16;
  k.box(0, 0, -0.6, w + 1.4, 1.9, d + 0.6, MARBLE, { jit: 0.02 }).box(0, 0, -0.6, w + 1.8, 0.3, d + 1, STONE2).box(0, 1.75, -0.6, w + 1.8, 0.22, d + 1, MARBLE);
  for (let i = 0; i < 6; i++) k.box(0, i * 0.32, 7.7 + (5 - i) * 0.45, 7.4, 0.34, 0.5 + 0.02 * i, STONE2, { jit: 0.04 }); for (const s of [-1, 1]) k.box(s * 4.4, 0, 8.9, 1.4, 1.75, 2.8, MARBLE);
  k.push(0, 1.95, -0.6); k.box(0, 0, -2.2, w - 2.6, 6, d - 6, '#f0dcb0', { jit: 0.02 }).box(0, 0, -2.2, w - 2.5, 1.2, d - 5.9, POMPEI);
  const H = 6; for (let i = 0; i < 6; i++) { const x = -w / 2 + 0.5 + i * (w - 1) / 5; k.column(x, 0, d / 2 - 0.5, H, 0.4, '#fbf6ea'); if (i === 1 || i === 4) k.column(x, 0, d / 2 - 2.8, H, 0.4, '#fbf6ea'); k.column(x, 0, -d / 2 + 0.5, H, 0.4, '#fbf6ea'); }
  for (let i = 1; i < 7; i++) for (const s of [-1, 1]) k.column(s * (w / 2 - 0.5), 0, d / 2 - 0.5 - i * (d - 1) / 7, H, 0.4, '#fbf6ea');
  door(k, 0, d / 2 - 5.1, 2.2, 3.8, '#8a5a24');
  k.box(0, H, 0, w + 0.4, 0.5, d + 0.4, MARBLE).box(0, H + 0.5, 0, w + 0.45, 0.5, d + 0.45, '#b23a2e').box(0, H + 1, 0, w + 1.1, 0.28, d + 1.1, MARBLE);
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) k.box(-w / 2 + 0.6 + i * 1.03, H + 0.55, s * (d / 2 + 0.24), 0.36, 0.4, 0.06, '#e4b83e'); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) k.box(s * (w / 2 + 0.24), H + 0.55, -d / 2 + 0.8 + i * 1.03, 0.06, 0.4, 0.36, '#e4b83e');
  k.push(0, H + 1.25, 0, 1.571).tiles(0, 0, 0, d + 0.6, w + 0.2, 2.6, TILE, { over: 0.5 }).gable(0, 0, 0, d + 0.3, 2.4, w + 0.2, '#2f6f9f').pop();
  for (const s of [-1, 1]) { const z = s * (d / 2 + 0.35); for (const q of [-1, 1]) k.beam([q * (w / 2 + 0.5), H + 1.2, z], [0, H + 3.85, z], 0.2, MARBLE, { seg: 4 }); k.ball(0, H + 2.15, z, 0.6, '#e4b83e', { sz: 0.3 }).ball(-1.7, H + 1.75, z, 0.38, '#e4b83e', { sz: 0.3 }).ball(1.7, H + 1.75, z, 0.38, '#e4b83e', { sz: 0.3 }).cyl(0, H + 3.8, z, 0.12, 0.28, 0.9, '#e4b83e'); for (const q of [-1, 1]) k.cyl(q * (w / 2 + 0.4), H + 1.3, z, 0.1, 0.24, 0.8, '#e4b83e'); }
  k.pop(); for (const s of [-1, 1]) { k.push(s * 4.4, 1.75, 9.6).cyl(0, 0, 0, 0.5, 0.28, 0.6, '#c9973a').ball(0, 0.7, 0, 0.36, '#ff8a24', { glow: 2, sy: 0.7 }).emit('fire', 0, 0.7, 0, 0.6).emit('halo', 0, 1, 0, 1.8).pop(); }
}
export function basilica(k) { // halle du marché
  const w = 14, d = 8; k.box(0, 0, 0, w + 1.2, 0.45, d + 1.2, STONE2).box(0, 0.45, -2.2, w - 1, 3.6, 3, PLASTER, { jit: 0.02 }).box(0, 0.45, -2.2, w - 0.9, 1, 3.1, POMPEI);
  for (let i = 0; i < 8; i++) for (const z of [-d / 2 + 0.4, d / 2 - 0.4]) k.column(-w / 2 + 0.5 + i * (w - 1) / 7, 0.45, z, 3.6, 0.27);
  k.box(0, 4.05, 0, w + 0.3, 0.45, d + 0.3, MARBLE).tiles(0, 4.5, 0, w, d, 0.9, TILE, { over: 0.5 }).box(0, 4.6, 0, w - 2, 2.4, 3.4, '#f0d9ab'); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) windowGlow(k, -5 + i * 2, 5.7, s * 1.74, 0.8, 0.9, s > 0 ? 0 : Math.PI, '#7a3a24');
  k.tiles(0, 7, 0, w - 2, 3.4, 1.2, TILE2).gable(0, 7, 0, w - 2, 1.1, 3.4, '#f0d9ab');
  for (const [i, c] of [['#b8322a', '#f4ead2'], ['#d9a02e', '#f4ead2'], ['#7b3f8c', '#f4ead2']].entries()) awning(k, -4.6 + i * 4.6, d / 2 + 2.2, 3.2, 1.9, 2.6, ...c);
  for (let i = 0; i < 5; i++) amphora(k, 6.6 + (i % 2) * 0.6, d / 2 + 1.4 + i * 0.4); crate(k, -7.4, d / 2 + 1.6); crate(k, -7.2, d / 2 + 2.6);
}
export function horreum(k) {
  const w = 7.6, d = 5.2; k.box(0, 0, 0, w + 0.4, 0.7, d + 0.4, STONE).stones(0, 0.7, 0, w, 3.2, d, STONE2, 26); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box(-w / 2 + 0.4 + i * (w - 0.8) / 4, 0, s * d / 2, 0.55, 3.4, 0.9, STONE);
  k.gable(0, 3.9, 0, w, 1.5, d, STONE2).tiles(0, 3.9, 0, w, d, 1.6, TILE); door(k, 0, d / 2 + 0.12, 1.7, 2.2, '#6b4426', 0, 0.7); k.box(0, 0, d / 2 + 0.9, 2.4, 0.35, 1, STONE2); crate(k, 2.6, d / 2 + 1.1); crate(k, 3.3, d / 2 + 0.9, 0, 0.6); amphora(k, -2.6, d / 2 + 1); basket(k, -3.3, d / 2 + 1.1);
}
export function thermes(k) {
  k.box(0, 0, 0, 13, 0.4, 11, STONE2); walls(k, -2.6, -2, 7, 4.2, 6, '#f0d9ab');
  k.cyl(-2.6, 4.2, -2, 2.9, 3.1, 0.8, MARBLE, { seg: 20 }); for (let i = 0; i < 5; i++) { const a = i / 5 * 1.5, b = (i + 1) / 5 * 1.5; k.cyl(-2.6, 5 + Math.sin(a) * 2.6, -2, Math.max(0.35, Math.cos(b) * 2.9), Math.cos(a) * 2.9, (Math.sin(b) - Math.sin(a)) * 2.6, '#d98a5a', { seg: 20, jit: 0.02 }); }
  k.cyl(-2.6, 7.55, -2, 0.55, 0.6, 0.4, MARBLE, { seg: 12 }).emit('smoke', -2.6, 8, -2, 1.4);
  walls(k, 3.9, -3, 5, 3.4, 4, PLASTER); k.push(3.9, 3.4, -3).tiles(0, 0, 0, 5, 4, 1.3, TILE).gable(0, 0, 0, 5, 1.2, 4, PLASTER).pop();
  k.box(1, 0.35, 2.9, 8.4, 0.45, 4, MARBLE).box(1, 0.72, 2.9, 7.6, 0.1, 3.2, '#35b8d0', { glow: 0.08 }).emit('smoke', 0, 1, 3, 0.5).emit('smoke', 2.6, 1, 3, 0.5);
  for (let i = 0; i < 5; i++) k.column(-3.4 + i * 2.2, 0.4, 5.1, 2.8, 0.18); k.box(1, 3.2, 5.1, 9.6, 0.3, 0.55, MARBLE);
  for (let i = 0; i < 3; i++) windowGlow(k, -4.6 + i * 2, 1.7, 1.06, 0.9, 1.6, 0, MARBLE); torch(k, -5.4, 4.4); torch(k, 6, 4.4); cypress(k, -5.9, 2.6, 5); bush(k, 5.9, 1.2, 0.7);
}
export function romanForge(k) {
  walls(k, 0, -1.3, 7, 3, 3, '#eccb8f'); for (const x of [-3.2, 0, 3.2]) k.cyl(x, 0, 2.3, 0.2, 0.24, 2.6, WOOD);
  k.tiles(0, 3, 0, 7, 5.4, 1.5, TILE2).gable(0, 3, 0, 7, 1.4, 5.4, '#eccb8f').stones(-1.8, 0, 0.7, 1.7, 1, 1.4, '#a4553a', 8).box(-1.8, 1, 0.7, 1.2, 0.1, 0.9, '#ff7a1e', { glow: 1.8 }).stones(-1.8, 1, -0.2, 1.1, 5.2, 0.8, '#a4553a', 16);
  k.box(0.9, 0, 1.4, 0.6, 0.6, 0.6, DARKW).box(0.9, 0.6, 1.4, 0.95, 0.3, 0.42, '#54565c'); for (let i = 0; i < 4; i++) k.box(4.1, 0.05, -1.8 + i * 1, 0.12, 1.25, 0.8, '#b8262a', { rz: 0.16 }).ball(4.22, 0.7, -1.8 + i * 1, 0.14, '#e4b83e', { det: 0 });
  amphora(k, 2.6, 3); crate(k, -3.8, 2.4); k.emit('smoke', -1.8, 6.4, -0.2, 1.6).emit('halo', -1.8, 1.4, 1.4, 1.8);
}
export function fountain(k) { // colonne et bassin
  k.cyl(0, 0, 0, 3.5, 3.7, 0.3, STONE2, { seg: 24 }).cyl(0, 0.3, 0, 3.1, 3.1, 0.75, MARBLE, { seg: 24 }).cyl(0, 0.98, 0, 2.75, 2.75, 0.1, '#35b8d0', { seg: 24, glow: 0.08 });
  k.box(0, 0, 0, 2, 2.2, 2, MARBLE).box(0, 2.1, 0, 2.3, 0.3, 2.3, STONE2).column(0, 2.4, 0, 6.6, 0.55, '#fbf6ea'); for (let i = 0; i < 9; i++) k.cyl(0, 3.3 + i * 0.52, 0, 0.6, 0.6, 0.1, i % 2 ? '#e4b83e' : MARBLE, { seg: 10, rz: 0.12 });
  k.ball(0, 9.7, 0, 0.42, '#e8bd44', { sy: 1.4 }).ball(0, 10.4, 0.12, 0.24, '#e8bd44').cone(0, 10.35, 0.3, 0.1, 0.3, '#c98f24', { rx: 1.5, seg: 5 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(s * (0.5 + i * 0.32), 9.7 + i * 0.16, 0, 0.36, 0.95 - i * 0.12, 0.13, '#e8bd44', { rz: -s * 0.4 });
  for (const a of [0, 1.571, 3.142, 4.712]) k.ball(Math.cos(a) * 1.1, 1.5, Math.sin(a) * 1.1, 0.22, '#c9973a', { det: 0 }).arc([[Math.cos(a) * 1.2, 1.5, Math.sin(a) * 1.2], [Math.cos(a) * 1.7, 1.55, Math.sin(a) * 1.7], [Math.cos(a) * 2.1, 1.02, Math.sin(a) * 2.1]], 0.09, 0.11, '#a9e6f2', { n: 5 });
  for (const a of [0.785, 2.356, 3.927, 5.498]) torch(k, Math.cos(a) * 4.5, Math.sin(a) * 4.5, 2.4);
}
export function amphitheatre(k) {
  const n = 26, R = 13.2, q = Math.PI * 2 / n, fz = 0.84;
  for (let i = 0; i < n; i++) {
    const a = i * q, x = Math.cos(a) * R, z = Math.sin(a) * R * fz, nx = Math.cos(a) * fz, nz = Math.sin(a), ry = Math.atan2(nx, nz), w = Math.hypot(Math.sin(a) * R, Math.cos(a) * R * fz) * q * 1.03;
    k.push(x, 0, z, ry); for (let t = 0; t < 2; t++) { k.arch(0, t * 3.9, 0, w, 3.6, 1, w * 0.58, 1.9, t ? '#efe0bf' : '#e6d3ab', { ring: STONE2 }).box(0, t * 3.9 + 3.6, 0, w, 0.32, 1.25, MARBLE); k.cyl(w / 2, t * 3.9, 0.52, 0.17, 0.2, 3.6, MARBLE, { seg: 7 }); k.quad([-w * 0.29, t * 3.9, -0.45], [w * 0.29, t * 3.9, -0.45], [w * 0.29, t * 3.9 + 3, -0.45], [-w * 0.29, t * 3.9 + 3, -0.45], '#6b4a30', { glow: t ? 0.25 : 0.5 }); }
    if (i % 13 > 1) k.box(0, 7.8, 0, w, 1.3, 0.8, '#efe0bf').box(0, 9.1, 0, w, 0.25, 1, MARBLE); if (i % 2) k.beam([0, 7.8, 0.5], [0, 11, 0.5], 0.07, DARKW).quad([-w / 2, 9.8, 0.5], [w / 2, 9.8, 0.5], [w * 0.36, 9.5, -3.4], [-w * 0.36, 9.5, -3.4], k.pick(['#b8322a', '#f4ead2']), { jit: 0.02 }); k.pop();
  }
  const N = 40; for (let r = 0; r < 7; r++) { const R1 = 12.8 - r * 0.95, R0 = R1 - 0.95, y = 7.3 - r * 0.92; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, p = (A, r, y) => [Math.cos(A) * r, y, Math.sin(A) * r * fz], c = i % 10 === 5 ? STONE : '#e9d9b6'; k.quad(p(a, R1, y), p(b, R1, y), p(b, R0, y), p(a, R0, y), c, { jit: 0.04 }).quad(p(a, R0, y), p(b, R0, y), p(b, R0, y - 0.92), p(a, R0, y - 0.92), STONE2, { jit: 0.04 }); if (k.r() < 0.35) k.ball(...p((a + b) / 2, R0 + 0.5, y + 0.35), 0.3, k.pick(['#b8322a', '#f4ead2', '#d9a02e', '#7b3f8c', '#e0c8a0']), { det: 0, sy: 1.3 }).ball(...p((a + b) / 2, R0 + 0.5, y + 0.85), 0.19, k.pick(['#e0ab82', '#c98d63']), { det: 0 }); } }
  k.cyl(0, 0.05, 0, 6.2, 6.2, 0.1, '#ecd08a', { seg: 40, fz }); for (const s of [-1, 1]) torch(k, s * 3.6, 0, 2.6);
}
export function quay(k) {
  k.stones(0, -3.5, 2.6, 17, 3.8, 5.6, STONE2, 40, STONE); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) k.box(-7.5 + i * 1.88, 0.28, 0.8 + j * 1.8, 1.8, 0.08, 1.72, '#e0d6c0', { jit: 0.08 });
  for (const x of [-7.4, -2.5, 2.5, 7.4]) k.cyl(x, 0.3, 5, 0.17, 0.24, 0.6, DARKW); k.beam([-6, 0, 1], [-6, 5, 1], 0.18, WOOD).beam([-6, 4.8, 1], [-6, 3.8, 6.4], 0.12, WOOD).beam([-6, 3.8, 6.4], [-6, 1.6, 6.4], 0.03, '#d9c9a0'); crate(k, -6, 6.4, 1, 0.8);
  for (let i = 0; i < 8; i++) amphora(k, 3 + (i % 4) * 0.7, 1.6 + Math.floor(i / 4) * 0.7, 0.35); crate(k, -3.6, 1.6, 0.35); crate(k, -2.6, 1.9, 0.35); crate(k, -3.1, 1.7, 1.15, 0.7); torch(k, 0.4, 0.8, 2.8); torch(k, 8, 0.8, 2.8);
  k.push(1, -1.35, 8.6); ship(k); k.pop();
}
export function ship(k) {
  const n = 12, L = 12, w = t => 1.7 * Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, t))) ** 0.55, x = t => (t - 0.5) * L, e = t => 1.3 + (2 * t - 1) ** 4 * 1.6;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = i / n, b = (i + 1) / n; for (const [f, g, c] of [[0, 0.5, '#7a3a22'], [0.5, 0.85, WOOD2], [0.85, 1, '#e4b83e']]) { const p = (t, f) => [x(t), -0.5 + (e(t) + 0.5) * f, s * w(t) * (0.35 + 0.65 * f ** 0.6)]; k.quad(p(a, f), p(b, f), p(b, g), p(a, g), c, { jit: 0.05 }); } k.quad([x(a), 0.75, 0], [x(b), 0.75, 0], [x(b), 0.75, s * w(b) * 0.9], [x(a), 0.75, s * w(a) * 0.9], '#b98a56'); }
  k.arc([[5.7, 2.5, 0], [6.7, 3.4, 0], [6.6, 4.4, 0], [5.9, 4.6, 0]], 0.2, 0.07, '#e4b83e', { n: 5 }).beam([0, 0, 0], [0, 8.6, 0], 0.17, WOOD, { r2: 0.1 }).beam([0, 7.6, -3.3], [0, 7.6, 3.3], 0.1, WOOD);
  const S = 8; for (let i = 0; i < S; i++) for (let j = 0; j < 4; j++) { const z = i => -3.1 + i * 6.2 / S, X = (i, j) => 0.2 + 1.1 * Math.sin(Math.PI * i / S) * Math.sin(Math.PI * (0.15 + j / 4 * 0.75)), y = j => 7.5 - j * 1.35; k.quad([X(i, j + 1), y(j + 1), z(i)], [X(i + 1, j + 1), y(j + 1), z(i + 1)], [X(i + 1, j), y(j), z(i + 1)], [X(i, j), y(j), z(i)], i % 2 ? '#b8322a' : '#f4ead2', { jit: 0.02 }); }
  for (const q of [-1, 1]) k.beam([0, 8.4, 0], [q * 5.4, 2.2, 0], 0.03, '#d9c9a0'); for (const p of [-3, -2.3, 2.6]) amphora(k, p, 0.4, 0.75, 0.9); k.box(-4, 0.75, 0, 1.6, 1.1, 1.6, '#c9a469').box(-4, 1.85, 0, 1.9, 0.12, 1.9, '#7a3a22');
}
export function stoneBridge(k) {
  const bump = z => 1.3 * Math.max(0, Math.sin((z + 11.6) / 23.2 * Math.PI)), n = 3, sp = 7;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) k.push(s * 1.95, -4, (i - 1) * sp, 1.571).arch(0, 0, 0, sp, 3.75 + bump((i - 1) * sp) * 0.5, 0.7, sp * 0.72, 1.35, STONE2, { ring: MARBLE }).pop();
  for (let i = 0; i < n; i++) { const z = (i - 1) * sp; for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI, b = (j + 1) / 8 * Math.PI, R = sp * 0.36; k.quad([-1.7, -2.65 + Math.sin(a) * R, z + Math.cos(a) * R], [1.7, -2.65 + Math.sin(a) * R, z + Math.cos(a) * R], [1.7, -2.65 + Math.sin(b) * R, z + Math.cos(b) * R], [-1.7, -2.65 + Math.sin(b) * R, z + Math.cos(b) * R], STONE); } }
  for (const z of [-sp / 2, sp / 2]) for (const s of [-1, 1]) k.cyl(s * 2.3, -4.5, z, 0.5, 0.95, 3.6, STONE, { seg: 6 });
  const N = 24; for (let i = 0; i < N; i++) { const a = -11.9 + i * 23.8 / N, b = a + 23.8 / N, A = bump(a), B = bump(b); k.quad([-2.3, A, a], [2.3, A, a], [2.3, B, b], [-2.3, B, b], '#d8ccb4', { jit: 0.1 }); for (const s of [-1, 1]) { k.quad([s * 2.32, A - 0.9, a], [s * 2.32, B - 0.9, b], [s * 2.32, B + 0.95, b], [s * 2.32, A + 0.95, a], STONE2, { jit: 0.08 }).quad([s * 1.95, A, a], [s * 1.95, B, b], [s * 1.95, B + 0.95, b], [s * 1.95, A + 0.95, a], STONE2, { jit: 0.08 }).quad([s * 1.88, A + 0.97, a], [s * 1.88, B + 0.97, b], [s * 2.4, B + 0.97, b], [s * 2.4, A + 0.97, a], MARBLE, { jit: 0.08 }); } }
  for (const s of [-1, 1]) for (const z of [-11.8, 11.8]) { k.box(s * 2.5, -0.5, z, 1.1, 2.6, 1.1, MARBLE).pyr(s * 2.5, 2.1, z, 1.3, 0.6, STONE2, { rows: 1 }).ball(s * 2.5, 2.9, z, 0.28, '#ffa030', { glow: 2, det: 0 }).emit('halo', s * 2.5, 2.9, z, 1.1); }
}
export function aqueduct(k, len, groundAt, top) { // le long de x, sol relatif donné par groundAt
  const n = Math.round(len / 6.4), w = len / n;
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + (i + 0.5) * w, g = Math.min(groundAt(x - w / 2), groundAt(x + w / 2)), h1 = 0.62 * top, low = g - 1, spr = h1 - w * 0.36 - 0.9 - low;
    if (h1 - g > 3.4) k.arch(x, low, 0, w, h1 - low, 1.9, w * 0.72, spr, '#e2cfa6', { ring: STONE2 }); else if (h1 > g) k.box(x, low, 0, w, h1 - low, 1.9, '#e2cfa6');
    if (top > g) { k.box(x, h1, 0, w + 0.05, 0.35, 2.3, MARBLE); for (let j = 0; j < 2; j++) k.arch(x + (j - 0.5) * w / 2, h1 + 0.35, 0, w / 2, top - h1 - 0.35, 1.5, w * 0.34, (top - h1) * 0.36, '#ecdcb8', { ring: STONE2 }); k.box(x, top, 0, w + 0.05, 0.3, 2, MARBLE); for (const s of [-1, 1]) k.box(x, top + 0.3, s * 0.85, w + 0.05, 0.6, 0.3, '#ecdcb8'); k.box(x, top + 0.3, 0, w + 0.05, 0.35, 1.4, '#3fb6c9'); }
  }
}
export function vineyard(k, w = 22, d = 13) {
  for (let z = -d / 2 + 1; z < d / 2; z += 1.75) { for (let x = -w / 2 + 0.7; x < w / 2; x += 1.25) { k.beam([x, 0, z], [x, 1.35, z], 0.05, WOOD); for (let i = 0; i < 2; i++) k.ball(x + k.rand(-0.2, 0.2) + i * 0.55, k.rand(0.85, 1.25), z + k.rand(-0.1, 0.1), k.rand(0.38, 0.5), k.pick([GREEN, '#75a53d', '#6a9a38']), { det: 0, jit: 0.12 }); if (k.r() < 0.6) k.cone(x + 0.25, 0.95, z + 0.34, 0.13, 0.35, '#6d3a8c', { seg: 5, rx: Math.PI }); } }
}
export function villa(k) {
  k.push(0, 0, 0); romanHouse(k, 2); k.pop(); k.push(-8.5, 0, -0.5).stones(0, 0, 0, 4, 6, 4, STONE2, 26).pyr(0, 6, 0, 5, 1.8, TILE, { rows: 4 }); windowGlow(k, 0, 4.4, 2.03, 0.8, 1); k.pop();
  k.box(-4.8, 0, 0.5, 3.6, 1.6, 0.4, PLASTER).tiles(-4.8, 1.6, 0.5, 3.4, 0.7, 0.3, TILE, { over: 0.15, row: 0.5, end: 0 }); cypress(k, -11.6, 2.4, 6); cypress(k, 9, 2, 6); barrel(k, 4.6, 3.4); barrel(k, 5.5, 3.6);
  for (const [x, z] of [[12, 1], [12.6, -3.4], [-12.6, -3]]) { k.cyl(x, 0, z, 0.2, 0.32, 1.4, '#7d6a52'); for (let i = 0; i < 5; i++) k.ball(x + k.rand(-0.8, 0.8), k.rand(1.8, 2.6), z + k.rand(-0.8, 0.8), k.rand(0.7, 1), k.pick(['#94a86a', '#a3b57a', '#879c5e']), { det: 0 }); }
}
export function olives(k) { for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 3.4, z = (i < 3 ? -1 : 1) * 1.7; k.cyl(x, 0, z, 0.17, 0.27, 1.3, '#7d6a52'); for (let j = 0; j < 5; j++) k.ball(x + k.rand(-0.7, 0.7), k.rand(1.6, 2.4), z + k.rand(-0.7, 0.7), k.rand(0.6, 0.85), k.pick(['#94a86a', '#a3b57a', '#879c5e']), { det: 0 }); } }

/* ================= ENCEINTES ================= */
export function palisade(k, pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.46), nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = 3.5 + k.rand(-0.2, 0.25); k.cyl(x, -0.6, z, 0.23, 0.25, h + 0.6, k.pick([WOOD, WOOD2, '#86603a']), { seg: 6, jit: 0.1 }).cone(x, h, z, 0.23, 0.55, '#c39a63', { seg: 6 }); }
    k.beam([ax + nx * 0.28, 2.5, az + nz * 0.28], [bx + nx * 0.28, 2.5, bz + nz * 0.28], 0.1, DARKW).beam([ax + nx * 0.28, 1.1, az + nz * 0.28], [bx + nx * 0.28, 1.1, bz + nz * 0.28], 0.1, DARKW);
  }
}
export function woodTower(k) {
  for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) k.cyl(x, 0, z, 0.2, 0.27, 7.2, WOOD);
  for (const s of [-1, 1]) k.beam([s * 1.5, 0.4, -1.5], [s * 1.5, 4.4, 1.5], 0.1, DARKW).beam([-1.5, 0.4, s * 1.5], [1.5, 4.4, s * 1.5], 0.1, DARKW);
  k.box(0, 4.6, 0, 4, 0.2, 4, WOOD2); for (const a of [0, 1, 2, 3]) { k.push(0, 4.8, 0, a * 1.571); for (let i = 0; i < 8; i++) k.box(-1.75 + i * 0.5, 0, 1.9, 0.42, 1.15, 0.12, k.pick([WOOD, WOOD2]), { jit: 0.1 }); k.pop(); }
  k.thatch(0, 7, 0, 5, 5, 2.6, 0, STRAW2, { layers: 4, seg: 20 }); shield(k, 0, 5.4, 2.05, k.pick(['#2f6f9f', '#b43a2a', '#3f7a3a'])); k.ball(0, 6.3, 0, 0.16, '#ffa030', { glow: 2, det: 0 }).emit('halo', 0, 6.3, 0, 1.4);
}
export function woodGate(k) { // passage le long de z
  for (const s of [-1, 1]) { k.push(s * 4, 0, 0, 0, 0.94); woodTower(k); k.pop(); k.push(s * 2.1, 0, 1.2, s * 0.9).box(-s * 0.9, 0, 0, 1.8, 3, 0.18, WOOD2).box(-s * 0.9, 0.6, 0.02, 1.8, 0.2, 0.24, '#4c4a48').box(-s * 0.9, 2.1, 0.02, 1.8, 0.2, 0.24, '#4c4a48').pop(); }
  k.box(0, 4.1, 0, 5, 0.35, 1.6, WOOD); for (let i = 0; i < 9; i++) k.cyl(-2.1 + i * 0.53, 4.4, 0.7, 0.18, 0.2, 1.2, WOOD2, { seg: 6 }).cone(-2.1 + i * 0.53, 5.6, 0.7, 0.18, 0.45, '#c39a63', { seg: 6 });
  k.ball(0, 5, 1, 0.5, BONE).arc([[-0.35, 5.2, 1], [-1, 5.4, 1.1], [-1.2, 6.1, 1.1]], 0.12, 0.03, BONE, { n: 4 }).arc([[0.35, 5.2, 1], [1, 5.4, 1.1], [1.2, 6.1, 1.1]], 0.12, 0.03, BONE, { n: 4 });
}
export function rampart(k, pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); k.push((ax + bx) / 2, 0, (az + bz) / 2, -Math.atan2(bz - az, bx - ax));
    k.box(0, -0.8, 0, L + 0.3, 1.5, 2.2, STONE).stones(0, 0.7, 0, L + 0.25, 3.7, 1.7, '#e0d0ac', Math.round(L * 2.6), '#d2c19b').box(0, 4.3, 0, L + 0.25, 0.22, 2.1, MARBLE).box(0, 2.2, 0, L + 0.25, 0.22, 1.78, '#c0634a');
    const n = Math.max(1, Math.round(L / 1.35)); for (let j = 0; j < n; j++) for (const s of [-1, 1]) k.box((j + 0.5) / n * L - L / 2, 4.5, s * 0.82, L / n * 0.56, 0.9, 0.36, '#e8d9b6', { jit: 0.05 }); k.pop();
  }
}
export function stoneTower(k, h = 7) {
  k.cyl(0, -0.8, 0, 2.35, 2.5, 1.6, STONE, { seg: 16 }).cyl(0, 0.8, 0, 2.15, 2.25, h - 0.8, '#e8d9b6', { seg: 16, jit: 0.02 }); for (let i = 0; i < 26; i++) { const a = k.rand(0, 6.28); k.box(Math.cos(a) * 2.17, k.rand(1, h - 0.7), Math.sin(a) * 2.17, 0.75, 0.35, 0.16, '#d2c19b', { ry: 1.571 - a, jit: 0.1 }); }
  k.cyl(0, 2.2, 0, 2.28, 2.28, 0.25, '#c0634a', { seg: 16 }).cyl(0, h, 0, 2.6, 2.3, 0.35, MARBLE, { seg: 16 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.box(Math.cos(a) * 2.25, h + 0.35, Math.sin(a) * 2.25, 0.85, 1, 0.36, '#e8d9b6', { ry: 1.571 - a }); }
  for (let i = 0; i < 4; i++) k.cyl(0, h + 1.6 + i * 0.5, 0, 2.5 * (1 - (i + 1) / 4) + 0.02, 2.55 * (1 - i / 4), 0.5, TILE, { seg: 14, flat: 1, jit: 0.1 }); k.cyl(0, h + 0.35, 0, 0.9, 0.9, 1.4, '#6b4a30', { glow: 0.6 });
  for (const a of [0.8, 2.4, 4, 5.5]) k.box(Math.cos(a) * 2.2, h - 2.4, Math.sin(a) * 2.2, 0.35, 1.1, 0.2, '#4a3524', { ry: 1.571 - a, glow: 0 }); k.emit('halo', 0, h + 1.1, 0, 1.4);
}
export function stoneGate(k) {
  for (const s of [-1, 1]) { k.push(s * 5, 0, 0); stoneTower(k, 7.4); k.pop(); banner(k, s * 2.9, 2, 5.4, '#b8262a', '#e4b83e'); }
  k.arch(0, 0, 0, 6.4, 6.2, 3, 3.6, 2.9, '#e8d9b6', { ring: MARBLE }).box(0, 6.2, 0, 6.6, 0.35, 3.4, MARBLE).box(0, 5.2, 1.55, 3.6, 0.7, 0.1, '#b23a2e'); for (let i = 0; i < 5; i++) k.box(-2.4 + i * 1.2, 6.5, 1.4, 0.7, 0.9, 0.4, '#e8d9b6').box(-2.4 + i * 1.2, 6.5, -1.4, 0.7, 0.9, 0.4, '#e8d9b6');
}
export function boat(k, kind) { if (kind === 'pre') { k.push(0, -0.15, 0); dugout(k); k.pop(); } else { k.push(0, -0.2, 0, 0, 1.25); dugout(k); k.pop(); if (kind === 'rome') awning2(k); else barrel(k, -1.4, 0, 0.1, 0.8); } }
function awning2(k) { for (const x of [-0.9, 0.9]) for (const s of [-1, 1]) k.beam([x, 0.4, s * 0.6], [x, 1.9, s * 0.6], 0.04, WOOD); for (let i = 0; i < 6; i++) k.box(-1 + i * 0.4, 1.9, 0, 0.4, 0.06, 1.5, i % 2 ? '#b8322a' : '#f4ead2'); }
export { barrel, amphora, basket, crate, shield, woodpile, bush, torch, campfire, windowGlow, door, banner, awning };
