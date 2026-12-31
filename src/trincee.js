// Gallerie ferroviarie percorribili (a piedi, in moto, in auto, col gatto) e trincea di Porta Romana con le pareti verticali.
// Il terreno ha un solo punto ogni due metri e una sola quota per punto: non sa fare né un muro né un tunnel. Qui la griglia si abbassa fino al piano del ferro
// e sopra si posa un coperchio con la superficie di prima, tagliato sul filo dei muri. Chi sta sotto si appoggia al fondo, chi sta sopra al coperchio.
// Rilevati: assi e quote (binari), fili dei muri (carta regionale e ortofoto 2023). STIMATI: sezione della volta, altezza dei parapetti.
import * as THREE from 'three';
import { GALLERIE } from './gallerie.dati.js';

const LARGA = 2.45, N = 2;
/** Trincea all'inizio di via San Biele: muro ovest lungo viale Diaz, muro est sotto la via, muro di testa a nord. */
const TESTA = 394.5, OVEST = [[264.5, TESTA], [264.9, 404], [265.5, 418]], EST = [[273.2, TESTA], [273.3, 403.3], [272.8, 406.2], [273.4, 410.3], [276, 416.8], [276.4, 418]], R = [260, 388, 280, 418];
const inR = (x, z) => x > R[0] && x < R[2] && z > R[1] && z < R[3], filo = (W, z) => { for (let i = 1; i < W.length; i++) if (z <= W[i][1] || i === W.length - 1) { const a = W[i - 1], b = W[i], t = (z - a[1]) / (b[1] - a[1]); return a[0] + (b[0] - a[0]) * t; } };
const aperta = (x, z) => inR(x, z) && z > TESTA && x > filo(OVEST, z) && x < filo(EST, z);
const MURI = [...OVEST.slice(1).map((b, i) => [OVEST[i], b, 3]), ...EST.slice(1).map((b, i) => [EST[i], b, 3]), [OVEST[0], EST[0], 5]];
function parete(x, z) { let m = null; for (const [a, b, o] of MURI) { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)), X = a[0] + dx * t, Z = a[1] + dz * t, d = Math.hypot(x - X, z - Z); if (!m || d < m.d) m = { d, X, Z, o }; } return m; }

/** Un palo caduto nella trincea torna sul bordo della via. */
export const fuoriTrincea = q => { if (aperta(q[0], q[1])) q[0] = filo(EST, q[1]) + .7; };
const ASSI = GALLERIE.map(p => { const S = [0]; for (let i = 1; i < p.length; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, S, L: S.at(-1), bb: [Math.min(...p.map(q => q[0])) - 9, Math.min(...p.map(q => q[1])) - 9, Math.max(...p.map(q => q[0])) + 9, Math.max(...p.map(q => q[1])) + 9] }; });
/** Punto della galleria più vicino: s lungo l'asse (negativo o oltre L fuori dagli imbocchi), t di traverso, y quota del ferro. */
function asse(A, x, z) { let m = null; for (let i = 1; i < A.p.length; i++) { const a = A.p[i - 1], b = A.p[i], l = A.S[i] - A.S[i - 1] || 1e-6, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; let u = (x - a[0]) * ux + (z - a[1]) * uz; const v = Math.max(i === 1 ? -99 : 0, Math.min(i === A.p.length - 1 ? l + 99 : l, u)), d = Math.hypot(x - a[0] - ux * v, z - a[1] - uz * v); if (!m || d < m.d) m = { d, s: A.S[i - 1] + v, y: a[2] + (b[2] - a[2]) * Math.max(0, Math.min(1, v / l)) }; } return m; }
/** In galleria (sotto il coperchio): l'asse più vicino e la distanza, o null. */
export function inGalleria(x, z, y) { for (const A of ASSI) { const b = A.bb; if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) continue; const q = asse(A, x, z); if (q.d < LARGA + .4 && q.s > 0 && q.s < A.L && y > q.y - 1.5 && y < q.y + 4.6) return q; } return null; }

export function scavaGallerie(c) {
  const g = c.griglia, h = g.h.slice(), base = c.heightAt, sotto = c.scavo?.H || base, dentro0 = c.scavo?.dentro, tocchi = new Set(), nodo = (x, z) => Math.round((z - g.z) / g.p) * g.nx + Math.round((x - g.x) / g.p), giu = (k, y) => { if (y < h[k] - .02) { h[k] = y; tocchi.add(k); } };
  const giro = (b, f) => { for (let j = Math.ceil((b[1] - g.z) / g.p); g.z + j * g.p <= b[3]; j++) for (let i = Math.ceil((b[0] - g.x) / g.p); g.x + i * g.p <= b[2]; i++) if (i >= 0 && j >= 0 && i < g.nx && j < g.nz) f(g.x + i * g.p, g.z + j * g.p, j * g.nx + i); };
  for (const A of ASSI) giro(A.bb, (x, z, k) => { const q = asse(A, x, z), fuori = q.s < 0 ? -q.s : q.s - A.L; if (q.d < (fuori > 0 ? 3.4 : LARGA + 2.9) && fuori < 2.9) giu(k, q.y - .75); });
  const fondo = z => Math.min(base(268, z), base(270, z)); giro([R[0] + 1, R[1] + 3, R[2] - 1, R[3] - 1], (x, z, k) => { if (aperta(x, z) || parete(x, z).d < 2.86) giu(k, Math.min(17.35, z > TESTA + 2 ? fondo(z) : 16.9)); });
  c.griglia = { ...g, h }; const celle = new Set(); for (const k of tocchi) for (const q of [k, k - 1, k - g.nx, k - g.nx - 1]) celle.add(q);
  const cella = (x, z) => celle.has(Math.floor((z - g.z) / g.p) * g.nx + Math.floor((x - g.x) / g.p)), alt = (x, z) => { const u = (x - g.x) / g.p, v = (z - g.z) / g.p, i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * g.nx + i; return a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + g.nx] - h[k]) * b : h[k + g.nx + 1] + (h[k + g.nx] - h[k + g.nx + 1]) * (1 - a) + (h[k + 1] - h[k + g.nx + 1]) * (1 - b); };
  // accanto ai muri la quota della strada si legge qualche metro più in fuori, dove il rilievo è buono
  const soglia = (x, z) => { for (const A of ASSI) { const b = A.bb; if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) continue; const q = asse(A, x, z), s = Math.max(0, Math.min(q.s, A.L - q.s)); if (q.s < -.25 || q.s > A.L + .25 || s > 3 || q.d > LARGA + 3) continue; const n = A.p.length, [a, c] = q.s < A.L / 2 ? [A.p[0], A.p[1]] : [A.p[n - 1], A.p[n - 2]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), w = Math.min(1, (LARGA + 3 - q.d) / 2), y = base(x, z); return y + Math.max(0, base(x + (c[0] - a[0]) / l * (3 - s), z + (c[1] - a[1]) / l * (3 - s)) - y) * w; } return base(x, z); };
  const quota = (x, z) => { if (!inR(x, z)) return soglia(x, z); const m = parete(x, z); if (m.d >= m.o || m.d < 1e-6) return base(x, z + (m.d < 1e-6 && z < TESTA + .1 ? -m.o : 0)); return base(m.X + (x - m.X) / m.d * m.o, m.Z + (z - m.Z) / m.d * m.o); };
  // aperto al cielo: la trincea, e fuori dagli altri imbocchi la striscia abbassata
  const cielo = (x, z) => { if (inR(x, z)) return aperta(x, z); for (const A of ASSI) { const b = A.bb; if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) continue; const q = asse(A, x, z); if (q.d < 9 && (q.s < 0 || q.s > A.L)) return true; } return false; };
  c.heightAt = (x, z) => inR(x, z) ? aperta(x, z) ? cella(x, z) ? alt(x, z) : base(x, z) : quota(x, z) : cella(x, z) ? cielo(x, z) ? alt(x, z) : quota(x, z) : base(x, z);
  if (c.scavo) { c.scavo.H = (x, z) => cella(x, z) ? alt(x, z) : sotto(x, z); c.scavo.dentro = (x, z) => dentro0(x, z) || cella(x, z); }
  // muri rilevati a pezzetti dentro il riquadro: li sostituiscono i due lati interi; sulla via resta la rete verde sul muretto
  c.muri = c.muri.filter(m => !m.p.every(([x, z]) => x > 261.5 && x < 276.5 && z > 392 && z < 417));
  // davanti agli imbocchi qualche muro rilevato cade sui binari: lì c'è il portale, e la linea resta libera
  const sbarra = (a, b) => ASSI.some(A => { const B = A.bb; if (Math.max(a[0], b[0]) < B[0] - 45 || Math.max(a[1], b[1]) < B[1] - 45 || Math.min(a[0], b[0]) > B[2] + 45 || Math.min(a[1], b[1]) > B[3] + 45) return false; for (let k = 0; k <= 8; k++) { const q = asse(A, a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8); if (q.d < 2.7 && (q.s > -4 && q.s < 5 || q.s > A.L - 5 && q.s < A.L + 4) || q.d < 2.2 && (q.s < 0 && q.s > -40 || q.s > A.L && q.s < A.L + 40)) return true; } return false; });
  c.muri = c.muri.flatMap(m => { if (!m.p.some((p, i) => i && sbarra(m.p[i - 1], p))) return [m]; const out = []; let q = null; m.p.forEach((p, i) => { if (i && sbarra(m.p[i - 1], p)) { if (q?.p.length > 1) out.push(q); q = null; } (q ||= { ...m, p: [], z: [] }).p.push(p); q.z.push(m.z[i]); }); if (q?.p.length > 1) out.push(q); return out; });
  const muro = (k, v, W, su) => c.muri.push({ k, v, p: W, z: W.map(q => quota(...q) + su - c.heightAt(...q)) }), o = OVEST.map(([x, z]) => [x - .06, z]), e = EST.map(([x, z]) => [x + .06, z]);
  muro('S', 1, o, 1.05); muro('S', 1, e, .5); muro('R', 0, e, 1.7);
  c.gallerie = { g, celle, quota, ASSI };
}

/** Coperchi, pavimenti, piedritti e volte: tutto si calpesta e si urta. */
export function creaGallerie({ carta, RAPIER, world, fix, suolo, pietra }) {
  const S = carta.gallerie; if (!S) return null; const { g, celle, quota } = S, o = { p: [], n: [], c: [], u: [], g: [], i: [] }, p = g.p / N, e = .4;
  const taglia = (P, f) => { const r = []; P.forEach((q, i) => { const w = P[(i + 1) % P.length], s = f(q), v = f(w); if (s >= 0) r.push(q); if (s >= 0 !== v >= 0) { const m = s / (s - v); r.push([q[0] + (w[0] - q[0]) * m, q[1] + (w[1] - q[1]) * m]); } }); return r; };
  const lato = (A, B, d) => q => ((q[0] - A[0]) * (B[1] - A[1]) - (q[1] - A[1]) * (B[0] - A[0])) * d;      // positivo a est (d = 1) di un filo che scende verso sud
  const posa = P => { if (P.length < 3) return; const m = o.p.length / 3; for (const [x, z] of P) { const y = quota(x, z), nx = quota(x - e, z) - quota(x + e, z), nz = quota(x, z - e) - quota(x, z + e), l = Math.hypot(nx, 2 * e, nz); o.p.push(x, y, z); o.n.push(nx / l, 2 * e / l, nz / l); o.c.push(1, 1, 1); o.u.push(0, 0); o.g.push(y); }
    for (let i = 1; i + 1 < P.length; i++) { const [q, r, s] = [P[0], P[i], P[i + 1]], su = (r[1] - q[1]) * (s[0] - q[0]) - (r[0] - q[0]) * (s[1] - q[1]) > 0; o.i.push(m, su ? m + i : m + i + 1, su ? m + i + 1 : m + i); } };
  for (const k of celle) { const x0 = g.x + k % g.nx * g.p, z0 = g.z + (k / g.nx | 0) * g.p;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) for (const t of [[[0, 0], [0, 1], [1, 0]], [[1, 0], [0, 1], [1, 1]]]) {
      const tri = t.map(([i, j]) => [x0 + (a + i) * p, z0 + (b + j) * p]), cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cz = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
      if (inR(cx, cz)) { posa(taglia(tri, q => TESTA - q[1])); const giu = taglia(tri, q => q[1] - TESTA); if (giu.length > 2) for (const [W, d] of [[OVEST, -1], [EST, 1]]) for (let i = 1; i < W.length; i++) { let P = taglia(taglia(giu, q => q[1] - W[i - 1][1]), q => W[i][1] - q[1]); if (P.length > 2) posa(taglia(P, lato(W[i - 1], W[i], d))); } continue; }
      let P = tri; for (const A of S.ASSI) { const n = A.p.length, q = asse(A, cx, cz); if (q.d > 9) continue; for (const [a_, b_] of [[A.p[0], A.p[1]], [A.p[n - 1], A.p[n - 2]]]) if (Math.hypot(cx - a_[0], cz - a_[1]) < 12) P = taglia(P, v => (v[0] - a_[0]) * (b_[0] - a_[0]) + (v[1] - a_[1]) * (b_[1] - a_[1])); } posa(P); } }
  const geo = o => { const G = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', o.p, 3], ['normal', o.n, 3], ['color', o.c, 3], ['uv', o.u, 2], ['g', o.g, 1]]) G.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); G.setIndex(o.i); return G; };
  const root = new THREE.Group(), m = new THREE.Mesh(geo(o), suolo); m.receiveShadow = true; root.add(m); const solido = (P, I) => world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(P), new Uint32Array(I)).setFriction(.85), fix); solido(o.p, o.i);
  // pavimento, piedritti e volta: solo fisica, il disegno è in ferrovia.js
  for (const A of S.ASSI) { const P = [], I = [], sez = [[-LARGA, 2.9], [-LARGA, -.16], [LARGA, -.16], [LARGA, 2.9], [1.85, 3.75], [0, 4.05], [-1.85, 3.75]], q = A.p.map((a, i) => { const b = A.p[Math.min(i + 1, A.p.length - 1)], c = A.p[Math.max(0, i - 1)], l = Math.hypot(b[0] - c[0], b[1] - c[1]); return [a, (b[0] - c[0]) / l, (b[1] - c[1]) / l]; });
    q.forEach(([a, ux, uz], i) => { const basso = Math.max(.8, Math.min(1, (quota(a[0], a[1]) - a[2] - .3) / 4.05)); for (const [t, y] of sez) P.push(a[0] - uz * t, a[2] + (y > 0 ? y * basso : y), a[1] + ux * t); if (i) for (let k = 0; k < 7; k++) { const u = (i - 1) * 7, w = i * 7, j = (k + 1) % 7; I.push(u + k, w + k, w + j, u + k, w + j, u + j); } });
    // fuori dagli imbocchi il fondo scende dolcemente dal pietrisco al terreno
    for (const [[a, ux, uz], d] of [[q[0], -1], [q.at(-1), 1]]) { const b = P.length / 3; for (const [s, t] of [[0, -2.2], [0, 2.2], [3.5, 2.2], [3.5, -2.2]]) { const x = a[0] + ux * d * s - uz * t, z = a[1] + uz * d * s + ux * t; P.push(x, s ? Math.min(a[2] - .16, carta.heightAt(x, z)) - .02 : a[2] - .16, z); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    solido(P, I); }
  return { root };
}
