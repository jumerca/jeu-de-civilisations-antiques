// Emporter sa partie : tout tient dans un lien, sans compte ni serveur.
export const HOME = 'https://jumerca.github.io/jeu-de-civilisations-antiques/';
const pipe = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
export async function wrap(json) { const b = await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw')); let t = ''; for (const v of b) t += String.fromCharCode(v); return `${HOME}#partie=${btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`; }
export async function unwrap(hash) { // la partie contenue dans un lien, ou null
  const m = /^#partie=([\w-]{20,60000})$/.exec(hash); if (!m) return null; const b = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), json = new TextDecoder().decode(await pipe(b, new DecompressionStream('deflate-raw'))), o = JSON.parse(json);
  return o?.v === 1 && Array.isArray(o.b) && o.b.length < 3000 ? { json, at: +o.at || 0 } : null;
}
