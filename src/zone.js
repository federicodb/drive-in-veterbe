// Le frazioni unite alla città: una carta sola. Ogni zona è un foglio rilevato con la stessa catena (tools/carta) e comincia dove finisce la città, sulla stessa linea.
// Le quote si fondono in una fascia di sessanta metri a cavallo del confine; oltre l'area rilevata il terreno prosegue piatto, a perdita d'occhio.
export const BASE = 333.229;      // quota zero della città, m s.l.m.
/** qui(x, z): il punto appartiene a questa zona? bordo(x, z): metri oltre il confine con la città (negativi = in città) */
export const ZONE = [
  { nome: 'est', bordo: (x, z) => Math.min(x - 1600, -270 - z) },      // La Quercia e Bagnaia
  { nome: 'nord', bordo: (x, z) => Math.min(-1900 - z, x + 730, 1600 - x) },      // Santa Barbara
];
const PIANE = [['est', 3979.05, -929.8, 17, 125.4]];      // zona, centro, mezzo lato, quota (media del rilievo)
const cl = (x, a, b) => x < a ? a : x > b ? b : x, liscio = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, F = 30;

export function unisciZone(c, zone) {
  const Z = zone.map((z, i) => z && { z, nome: ZONE[i].nome, bordo: ZONE[i].bordo, g: z.griglia }).filter(Boolean); if (!Z.length) return;
  // il rilievo a punti radi inclina la terrazza della fontana del Quadrato (Villa Lante): dentro la vasca resta la quota media rilevata, con raccordo di sei metri
  for (const { nome, g } of Z) for (const [n, cx, cz, r, y] of PIANE) if (n === nome) for (let j = 0, k = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++, k++) { const d = Math.max(Math.abs(g.x + i * g.p - cx), Math.abs(g.z + j * g.p - cz)) - r; if (d < 6) g.h[k] += (y - g.h[k]) * (1 - liscio(d / 6)); }
  // quota di un foglio, prolungata oltre il suo margine
  const alt = (g, x, z) => { const u = cl((x - g.x) / g.p, 0, g.nx - 1.0001), v = cl((z - g.z) / g.p, 0, g.nz - 1.0001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * g.nx + i, h = g.h; return a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + g.nx] - h[k]) * b : h[k + g.nx + 1] + (h[k + g.nx] - h[k + g.nx + 1]) * (1 - a) + (h[k + 1] - h[k + g.nx + 1]) * (1 - b); };
  const citta = c.heightAt, unita = (x, z) => { let h = null; for (const q of Z) { const d = q.bordo(x, z); if (d > -F) { h ??= citta(x, z); h += (alt(q.g, x, z) - h) * liscio((d + F) / (2 * F)); } } return h ?? citta(x, z); };
  // le griglie dei tre fogli si toccano: nella fascia comune hanno gli stessi nodi, così vista e collisioni combaciano
  const nuove = [c.griglia, ...Z.map(q => q.g)].map(g => ({ ...g, h: g.h.slice() }));
  nuove.forEach((g, n) => { for (let j = 0, k = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++, k++) { const x = g.x + i * g.p, z = g.z + j * g.p; if (n ? Z[n - 1].bordo(x, z) < F || Z.some((q, m) => m !== n - 1 && q.bordo(x, z) > -F) : Z.some(q => q.bordo(x, z) > -F)) g.h[k] = unita(x, z); } });
  const G = nuove[0], fuori = (x, z) => Z.some(q => q.bordo(x, z) > -F), dentro = (g, x, z) => x >= g.x && z >= g.z && x < g.x + (g.nx - 1) * g.p && z < g.z + (g.nz - 1) * g.p;
  const quota = (x, z) => { for (let n = 0; n < Z.length; n++) if (Z[n].bordo(x, z) > 0 && dentro(nuove[n + 1], x, z)) return alt(nuove[n + 1], x, z); return dentro(G, x, z) ? alt(G, x, z) : unita(x, z); };
  c.heightAt = (x, z) => fuori(x, z) ? quota(x, z) : citta(x, z); if (c.scavo) { const H = c.scavo.H; c.scavo.H = (x, z) => fuori(x, z) ? quota(x, z) : H(x, z); }
  // i fogli si tagliano con 4 m di sovrapposizione sulla fascia già cucita (nodi identici): elimina ogni micro-fessura Rapier ad alta velocità verso Bagnaia e Santa Barbara
  const taglia = (g, x0, z0, x1, z1) => { const i0 = Math.max(0, Math.round((x0 - g.x) / g.p)), j0 = Math.max(0, Math.round((z0 - g.z) / g.p)), i1 = Math.min(g.nx - 1, Math.round((x1 - g.x) / g.p)), j1 = Math.min(g.nz - 1, Math.round((z1 - g.z) / g.p)), nx = i1 - i0 + 1, nz = j1 - j0 + 1, h = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) h.set(g.h.subarray((j0 + j) * g.nx + i0, (j0 + j) * g.nx + i0 + nx), j * nx); return { ...g, x: g.x + i0 * g.p, z: g.z + j0 * g.p, nx, nz, h }; };
  c.griglie = [taglia(G, -1e4, Z.some(q => q.nome === 'nord' || q.z.area[1] < -2500) ? -1904 : -1e4, 1604, 1e4), ...Z.map((q, n) => q.z.area[0] >= 1600 ? taglia(nuove[n + 1], 1596, -1e4, 1e4, 1e4) : taglia(nuove[n + 1], -1e4, -1e4, 1604, -1896))];
  for (const { z } of Z) {
    const np = c.ponti.length, ng = c.gradini.length; for (const r of z.strade) if (r.ponte >= 0) r.ponte += np;
    c.quoteGradini = [...(c.quoteGradini || new Array(ng).fill(undefined)), ...(z.quoteGradini || new Array(z.gradini.length).fill(undefined))];
    for (const k of ['sup', 'edifici', 'gradini', 'muri', 'confine', 'pub', 'marc', 'ponti', 'strade', 'alberi', 'boschi', 'chiome', 'soste', 'semafori']) if (z[k]?.length) c[k] = c[k].concat(z[k]);
    for (const k in z.arredi) if (Array.isArray(z.arredi[k])) c.arredi[k] = (c.arredi[k] || []).concat(z.arredi[k]);
    c.minH = Math.min(c.minH, z.minH); c.maxH = Math.max(c.maxH, z.maxH); c.area = [Math.min(c.area[0], z.area[0]), Math.min(c.area[1], z.area[1]), Math.max(c.area[2], z.area[2]), Math.max(c.area[3], z.area[3])];
  }
  c.zone = Z.map(q => q.z.area);
}
