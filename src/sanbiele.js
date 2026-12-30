// Muro di sostegno di via San Biele sopra lo scalo di Porta Romana: centosessanta metri, la via in alto e i binari fino a cinque metri sotto.
// Rilevati: filo e sommità del muro (carta regionale, cinque tratti contigui), quote della via e del piano del ferro (terreno). STIMATA: la banchina di terra al piede.
// Il terreno a maglia di due metri scendeva già prima del muro e lo seppelliva: ne spuntava solo qualche pezzo. Qui la maglia si abbassa fin sotto la via e il bordo della via si disegna a parte, tagliato sul filo del muro.
import * as THREE from 'three';

const N = 2, CAPO = 2.9;      // suddivisione delle celle; distanza dai due capi entro cui il terreno resta com'era

/** I tratti della carta uniti in una linea sola, da nord a sud (sgombra.js li ha già scostati dal marciapiede e spezzati). */
function unisci(c) {
  const presi = c.muri.filter(m => m.k === 'S' && m.p.every(([x, z]) => x > 323 && x < 330 && z > 576.4 && z < 736.4)).map(m => ({ m, p: m.p[0][1] < m.p.at(-1)[1] ? m.p : m.p.slice().reverse(), z: m.p[0][1] < m.p.at(-1)[1] ? m.z : m.z.slice().reverse() })).sort((a, b) => a.p[0][1] - b.p[0][1]);
  const linea = [], cima = []; for (const { p, z } of presi) p.forEach((q, i) => { if (linea.length && q[1] < linea.at(-1)[1] + .25) return; linea.push(q); cima.push(c.heightAt(...q) + z[i]); });
  return linea.length > 10 && { presi: presi.map(q => q.m), linea, cima };
}

/** Ultimo passo sul terreno: scalo in piano fino al muro, bordo della via in heightAt. */
export function muroSanBiele(c) {
  const U = unisci(c); if (!U) return; const { linea: W, cima } = U, g = c.griglia, h = g.h.slice(), base = c.heightAt, sotto = c.scavo?.H || base, tocchi = new Set(), n = W.length;
  // punto del filo più vicino: s = distanza con segno (positiva verso la via), normale verso la via, vero se il punto più vicino è uno dei due capi
  const vicino = (x, z) => { let m = null; for (let i = 1; i < n; i++) { const a = W[i - 1], b = W[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), t = ((x - a[0]) * dx + (z - a[1]) * dz) / l / l, k = Math.max(0, Math.min(1, t)), X = a[0] + dx * k, Z = a[1] + dz * k, d = Math.hypot(x - X, z - Z); if (!m || d < m.d) m = { d, X, Z, nx: dz / l, nz: -dx / l, capo: i === 1 && t < 0 || i === n - 1 && t > 1 }; } return m; };
  const E = [[341, W.at(-1)[1] + .4], [341, W[0][1]]], T = [...W, ...E], bb = [Math.min(...W.map(p => p[0])) - 9, W[0][1] - 3, 341, W.at(-1)[1] + 3];
  const dentro = (x, z) => { if (x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3]) return false; let d = false; for (let i = 0, j = T.length - 1; i < T.length; j = i++) { const a = T[i], b = T[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
  const zona = (x, z) => x > bb[0] && x < bb[2] && z > bb[1] && z < bb[3];
  // sul bordo la quota della via si legge due metri più in dentro, dove la carta la dà per buona
  const quota = (x, z) => { const v = vicino(x, z), o = 2.2; return v.d < o ? base(v.X + v.nx * o, v.Z + v.nz * o) : base(x, z); };
  const capo = z => z < W[0][1] + CAPO || z > W.at(-1)[1] - .4;
  for (let j = Math.floor((bb[1] - g.z) / g.p); g.z + j * g.p < bb[3]; j++) for (let i = Math.floor((bb[0] - g.x) / g.p); g.x + i * g.p < bb[2]; i++) {
    const x = g.x + i * g.p, z = g.z + j * g.p, k = j * g.nx + i, v = vicino(x, z), su = dentro(x, z); if (v.capo || v.d > (su ? CAPO : 6) || su && capo(z)) continue;
    const y = Math.min(h[k], base(v.X - v.nx * 7, v.Z - v.nz * 7) + (su ? .5 : .1 * (6 - v.d))); if (y < h[k] - .02) { h[k] = y; tocchi.add(k); } }
  c.griglia = { ...g, h }; const celle = new Set(); for (const k of tocchi) for (const q of [k, k - 1, k - g.nx, k - g.nx - 1]) celle.add(q);
  const cella = (x, z) => celle.has(Math.floor((z - g.z) / g.p) * g.nx + Math.floor((x - g.x) / g.p)), alt = (x, z) => { const u = (x - g.x) / g.p, v = (z - g.z) / g.p, i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * g.nx + i; return a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + g.nx] - h[k]) * b : h[k + g.nx + 1] + (h[k + g.nx] - h[k + g.nx + 1]) * (1 - a) + (h[k + 1] - h[k + g.nx + 1]) * (1 - b); };
  c.heightAt = (x, z) => !zona(x, z) || !cella(x, z) ? base(x, z) : dentro(x, z) ? quota(x, z) : alt(x, z);
  if (c.scavo) c.scavo.H = (x, z) => zona(x, z) && cella(x, z) ? alt(x, z) : sotto(x, z);
  // un muro solo, un dito verso la via così la sua base si legge dalla parte alta
  const p = W.map((q, i) => { const a = W[Math.max(0, i - 1)], b = W[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] + (b[1] - a[1]) / l * .05, q[1] - (b[0] - a[0]) / l * .05]; });
  c.muri = c.muri.filter(m => !U.presi.includes(m)); c.muri.push({ k: 'S', v: 1, p, z: p.map((q, i) => cima[i] - c.heightAt(...q)) });
  c.soste = c.soste.filter(([x, z]) => !(x > 298 && x < 324 && z > 600 && z < 760));      // fra i binari dello scalo non parcheggia nessuno: erano sagome scambiate per auto
  c.sanbiele = { g, celle, quota, dentro, T };
}

/** Il bordo della via fra il muro e la maglia buona: stesso materiale del terreno, si vede e si calpesta. */
export function creaSanBiele({ carta, RAPIER, world, fix, suolo }) {
  const S = carta.sanbiele; if (!S) return null; const { g, celle, quota, T } = S, W = T.slice(0, -2), o = { p: [], n: [], c: [], u: [], g: [], i: [] }, p = g.p / N, e = .4;
  // il filo non è convesso: ogni triangolo si taglia con i soli tratti di muro che gli passano accanto
  const taglia = (P, A, B) => { const f = q => (B[1] - A[1]) * (q[0] - A[0]) - (B[0] - A[0]) * (q[1] - A[1]), r = []; P.forEach((q, i) => { const w = P[(i + 1) % P.length], s = f(q), v = f(w); if (s >= 0) r.push(q); if (s >= 0 !== v >= 0) { const m = s / (s - v); r.push([q[0] + (w[0] - q[0]) * m, q[1] + (w[1] - q[1]) * m]); } }); return r; };
  for (const k of celle) { const x0 = g.x + k % g.nx * g.p, z0 = g.z + (k / g.nx | 0) * g.p;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) for (const t of [[[0, 0], [0, 1], [1, 0]], [[1, 0], [0, 1], [1, 1]]]) {
      const tri = t.map(([i, j]) => [x0 + (a + i) * p, z0 + (b + j) * p]), za = Math.min(...tri.map(q => q[1])), zb = Math.max(...tri.map(q => q[1]));
      for (let i = 1; i < W.length; i++) { const A = W[i - 1], B = W[i]; if (B[1] <= za || A[1] >= zb) continue;      // il muro scende sempre verso sud: una fetta per tratto
        let P = tri; for (const [y, d] of [[A[1], 1], [B[1], -1]]) P = taglia(P, d > 0 ? [0, y] : [1, y], d > 0 ? [-1, y] : [2, y]); if (P.length > 2) P = taglia(P, A, B); if (P.length < 3) continue;
        const m = o.p.length / 3; for (const [x, z] of P) { const y = quota(x, z), nx = quota(x - e, z) - quota(x + e, z), nz = quota(x, z - e) - quota(x, z + e), l = Math.hypot(nx, 2 * e, nz); o.p.push(x, y, z); o.n.push(nx / l, 2 * e / l, nz / l); o.c.push(1, 1, 1); o.u.push(0, 0); o.g.push(y); } for (let i = 1; i + 1 < P.length; i++) { const [q, r, s] = [P[0], P[i], P[i + 1]], su = (r[1] - q[1]) * (s[0] - q[0]) - (r[0] - q[0]) * (s[1] - q[1]) > 0; o.i.push(m, su ? m + i : m + i + 1, su ? m + i + 1 : m + i); } } } }
  const G = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', o.p, 3], ['normal', o.n, 3], ['color', o.c, 3], ['uv', o.u, 2], ['g', o.g, 1]]) G.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); G.setIndex(o.i);
  const root = new THREE.Mesh(G, suolo); root.receiveShadow = true; world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(o.p), new Uint32Array(o.i)).setFriction(.85), fix); return { root };
}
