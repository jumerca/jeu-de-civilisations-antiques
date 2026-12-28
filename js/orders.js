// Formations, ordre de bataille et moral. Que des calculs.
// v : vitesse · d : dégâts donnés · take : dégâts reçus · monte, gun : dégâts reçus de la cavalerie, des canons · mo : perte de moral
export const FORMS = {
  ligne: { name: 'Ligne', v: 1, d: 1, take: 1, monte: 1, gun: 1, mo: 1, text: 'tout le front combat' },
  colonne: { name: 'Colonne', v: 1.35, d: 0.7, take: 1.2, monte: 1.1, gun: 1.15, mo: 1.15, text: 'plus rapide, mais fragile' },
  carre: { name: 'Carré', v: 0.55, d: 0.85, take: 0.92, monte: 0.45, gun: 1.5, mo: 0.6, text: 'arrête la cavalerie, craint les canons' },
};
export const canSquare = (kind, st) => (kind === 'pied' || kind === 'tir') && !st.gun; // ni cavaliers ni engins
export const formOf = s => FORMS[s.form] || FORMS.ligne;

// places dans la formation : [côté, profondeur, regard]
const shapes = {};
export function shape(st, form, n) {
  const key = `${form}/${n}/${st.cols}/${st.gap}/${st.deep}`; if (shapes[key]) return shapes[key]; const L = [];
  if (form === 'carre') { const g = Math.max(1.3, st.gap); let left = n, side = 3; while ((side * side - Math.max(0, side - 4) ** 2) < n) side++; for (let r = side; left > 0 && r > 0; r -= 2) { const N = Math.max(1, 4 * (r - 1)), h = (r - 1) / 2 * g, m = Math.min(left, N); for (let i = 0; i < m; i++) { const u = i / m * 4, e = Math.floor(u), f = (u - e) * 2 * h - h, p = [[f, h, 0], [h, -f, Math.PI / 2], [-f, -h, Math.PI], [-h, f, -Math.PI / 2]][e]; L.push(p); } left -= m; } }
  else { const cols = form === 'colonne' ? Math.min(st.cols, st.horse ? 2 : st.siege || st.gun || st.tank ? 1 : 4) : st.cols, R = Math.ceil(n / cols); for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), c = Math.min(cols, n - r * cols); L.push([((i % cols) - (c - 1) / 2) * st.gap, -(r - (R - 1) / 2) * st.deep, 0]); } }
  return (shapes[key] = L);
}
export const spin = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, -x * s + z * c]; };

// ordre de bataille : fantassins devant, cavaliers sur les ailes, tireurs derrière, engins au fond
export function array(kinds) {
  const at = k => kinds.map((q, i) => (q === k ? i : -1)).filter(i => i >= 0), out = [], W = 15, D = 13, row = (L, z) => L.forEach((i, c) => { out[i] = [(c - (L.length - 1) / 2) * W, z]; }), cut = (L, n) => { const o = []; for (let i = 0; i < L.length; i += n) o.push(L.slice(i, i + n)); return o; };
  const P = at('pied'), T = at('tir'), M = at('monte'), S = at('siege'); let z = 0; const front = cut(P, 6), first = front.shift() || [], h = Math.ceil(M.length / 2), wing = first.length ? 2 : 3, left = M.slice(0, h), right = M.slice(h);
  if (first.length) row(first, z); const edge = first.length ? (first.length - 1) / 2 * W + W : W / 2; [left, right].forEach((L, s) => L.forEach((i, c) => { out[i] = [(s ? 1 : -1) * (edge + (c % wing) * W), z - Math.floor(c / wing) * D]; }));
  if (first.length || M.length) z -= D; for (const L of [...front, ...cut(T, 6), ...cut(S, 5)]) { row(L, z); z -= D; } if (!first.length && M.length === 1) out[M[0]][0] = 0; const mid = z < 0 ? (z + D) / 2 : 0; for (const p of out) p[1] -= mid; return out;
}
