// Sottopasso ferroviario di via della Ferrovia, vicino al Teatro dell'Unione.
// Il terreno ha un punto ogni due metri: davanti ai muri saliva a spicchi. Qui la strada è scavata netta fin dietro i muri, le pareti sono verticali
// e sopra si posa il terrapieno, a filo del coronamento. Rilevati: filo dei muri, delle spalle e dell'impalcato, quote della soletta (carta regionale), ortofoto 2020-2023.
// STIMATI: spessore della trave, coronamenti, ringhiera, pendenza dei muri d'ala.
import * as THREE from 'three';

const SU = 8.25, R = [176, -506, 236, -446];
// [x, z, quota del coronamento]
const MURI = [
  [[184, -469.9, 4.0], [195.45, -480.7, 5.0], [201.2, -481.9, SU], [204, -482.5, SU]],
  [[204, -482.5, 7.2], [210.35, -488.5, 7.2]],
  [[210.35, -488.5, SU], [211.65, -495.4, 8.4], [207.85, -499.05, 8.3]],
  [[200.3, -451.65, 3.8], [209.05, -460.5, 4.6], [212.95, -464.45, 5.2], [214.6, -468.7, SU], [213.6, -472.25, SU]],
  [[213.6, -472.25, 7.2], [222.1, -477.05, 7.2]],
  [[222.1, -477.05, SU], [228.15, -479.4, 4.0]],
];
const APERTO = [[184, -469.9], [195.45, -480.7], [204, -482.5], [210.35, -488.5], [211.65, -495.4], [207.85, -499.05], [214, -520], [250, -500], [228.15, -479.4], [222.1, -477.05], [213.6, -472.25], [214.6, -468.7], [212.95, -464.45], [209.05, -460.5], [200.3, -451.65], [190, -440], [170, -455]];
const inR = (x, z) => x > R[0] && x < R[2] && z > R[1] && z < R[3];
const aperto = (x, z) => { let s = false; for (let i = 0, j = APERTO.length - 1; i < APERTO.length; j = i++) { const a = APERTO[i], b = APERTO[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) s = !s; } return s; };
const SEG = MURI.flatMap((W, w) => W.slice(1).map((b, i) => { const a = W[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; if (!aperto((a[0] + b[0]) / 2 + n[0] * .3, (a[1] + b[1]) / 2 + n[1] * .3)) n = [-n[0], -n[1]]; return { a, b, l, n, w }; }));      // n guarda la strada
function parete(x, z) { let m = null; for (const s of SEG) { const t = Math.max(0, Math.min(1, ((x - s.a[0]) * (s.b[0] - s.a[0]) + (z - s.a[1]) * (s.b[1] - s.a[1])) / (s.l * s.l))), X = s.a[0] + (s.b[0] - s.a[0]) * t, Z = s.a[1] + (s.b[1] - s.a[1]) * t, d = Math.hypot(x - X, z - Z); if (!m || d < m.d - 1e-6) m = { d, X, Z, n: s.n, y: s.a[2] + (s.b[2] - s.a[2]) * t }; } return m; }

export function scavaPonteFerrovia(c) {
  const g = c.griglia, h = g.h.slice(), base = c.heightAt, sotto = c.scavo?.H || base, dentro0 = c.scavo?.dentro, tocchi = new Set();
  const strada = m => Math.min(base(m.X + m.n[0] * 3.2, m.Z + m.n[1] * 3.2), base(m.X + m.n[0] * 4.6, m.Z + m.n[1] * 4.6));
  for (let j = Math.ceil((R[1] - g.z) / g.p); g.z + j * g.p <= R[3]; j++) for (let i = Math.ceil((R[0] - g.x) / g.p); g.x + i * g.p <= R[2]; i++) { const x = g.x + i * g.p, z = g.z + j * g.p, m = parete(x, z); if (m.d > 2.9) continue; const k = j * g.nx + i, y = strada(m); if (h[k] > y) { h[k] = y; tocchi.add(k); } }
  c.griglia = { ...g, h }; const celle = new Set(); for (const k of tocchi) for (const q of [k, k - 1, k - g.nx, k - g.nx - 1]) celle.add(q);
  const cella = (x, z) => celle.has(Math.floor((z - g.z) / g.p) * g.nx + Math.floor((x - g.x) / g.p)), alt = (x, z) => { const u = (x - g.x) / g.p, v = (z - g.z) / g.p, i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * g.nx + i; return a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + g.nx] - h[k]) * b : h[k + g.nx + 1] + (h[k + g.nx] - h[k + g.nx + 1]) * (1 - a) + (h[k + 1] - h[k + g.nx + 1]) * (1 - b); };
  // dietro i muri: la quota buona si legge a tre metri e mezzo, e contro il muro resta sotto il coronamento
  const quota = (x, z) => { const m = parete(x, z); if (m.d > 2.9) return base(x, z); const t = Math.max(0, Math.min(1, (m.d - 1) / 1.9)), w = t * t * (3 - 2 * t), y = Math.min(base(m.X - m.n[0] * 3.4, m.Z - m.n[1] * 3.4), m.y - .18 + m.d * .55); return y + (base(x, z) - y) * w; };
  // nello spessore del muro (coperto dal coronamento) vale la quota della strada: i prati col bordo sul filo del muro non ci si arrampicano
  c.heightAt = (x, z) => inR(x, z) && cella(x, z) ? aperto(x, z) || parete(x, z).d < .7 ? alt(x, z) : quota(x, z) : base(x, z);
  if (c.scavo) { c.scavo.H = (x, z) => inR(x, z) && cella(x, z) ? alt(x, z) : sotto(x, z); c.scavo.dentro = (x, z) => dentro0(x, z) || inR(x, z) && cella(x, z); }
  const mio = p => inR(p[0], p[1]) && parete(p[0], p[1]).d < .9; c.muri = c.muri.filter(m => !(m.k === 'S' && m.p.every(mio)) && !(m.k === 'R' && m.p.every(p => Math.abs(p[0] - 209.5) < .4 && p[1] > -497.5 && p[1] < -490)));
  // aiuole, marciapiedi e prati rilevati finiscono sul filo del muro: i vertici a cavallo salirebbero in cima. Ognuno resta dalla parte dove sta la maggior parte della sua superficie
  for (const q of [...(c.sup || []), ...(c.marciapiedi || [])]) { const A = q.r || q; if (!Array.isArray(A) || !Array.isArray(A[0]?.[0])) continue; const P = A[0]; if (!P.some(p => inR(p[0], p[1]) && parete(p[0], p[1]).d < 1.2)) continue; let dentro = 0, tot = 0; const xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), nel = (x, z) => { let f = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const u = P[i], v = P[j]; if (u[1] > z !== v[1] > z && x < (v[0] - u[0]) * (z - u[1]) / (v[1] - u[1]) + u[0]) f = !f; } return f; };
    for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { const x = x0 + (x1 - x0) * (i + .5) / 24, z = z0 + (z1 - z0) * (j + .5) / 24; if (inR(x, z) && parete(x, z).d < 9 && nel(x, z)) { tot++; if (aperto(x, z)) dentro++; } } if (!tot) continue; const su = dentro > tot / 2 ? 1 : -1;
    for (const l of A) for (const p of l) { if (!inR(p[0], p[1])) continue; const m = parete(p[0], p[1]), lato = aperto(p[0], p[1]) ? 1 : -1, off = su > 0 ? .12 : .75; if (m.d < off || m.d < 3 && lato !== su) { p[0] = m.X + m.n[0] * off * su; p[1] = m.Z + m.n[1] * off * su; } } }
  c.ponteFerrovia = { g, celle, quota };
}

export function creaPonteFerrovia({ carta, RAPIER, world, fix, suolo, pietra }) {
  const S = carta.ponteFerrovia; if (!S) return null; const { g, celle, quota } = S, root = new THREE.Group(), H = carta.heightAt, N = 4, e = .4;
  const solido = (P, I) => world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(P), new Uint32Array(I)).setFriction(.85), fix), ombra = m => { m.castShadow = m.receiveShadow = true; root.add(m); return m; };
  // il terrapieno: triangoli fini, quelli a cavallo del muro si fermano sul suo filo
  { const o = { p: [], n: [], c: [], u: [], g: [], i: [] }, p = g.p / N; for (const k of celle) { const x0 = g.x + k % g.nx * g.p, z0 = g.z + (k / g.nx | 0) * g.p; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) for (const t of [[[0, 0], [0, 1], [1, 0]], [[1, 0], [0, 1], [1, 1]]]) {
      const T = t.map(([i, j]) => [x0 + (a + i) * p, z0 + (b + j) * p]), f = T.map(q => aperto(q[0], q[1])); if (f.every(Boolean)) continue; const m = o.p.length / 3;
      T.forEach(([x, z], i) => { if (f[i]) { const q = parete(x, z); x = q.X - q.n[0] * .05; z = q.Z - q.n[1] * .05; } const y = quota(x, z), nx = quota(x - e, z) - quota(x + e, z), nz = quota(x, z - e) - quota(x, z + e), l = Math.hypot(nx, 2 * e, nz); o.p.push(x, y, z); o.n.push(nx / l, 2 * e / l, nz / l); o.c.push(1, 1, 1); o.u.push(0, 0); o.g.push(y); }); o.i.push(m, m + 1, m + 2); } }
    const G = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', o.p, 3], ['normal', o.n, 3], ['color', o.c, 3], ['uv', o.u, 2], ['g', o.g, 1]]) G.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); G.setIndex(o.i); const m = new THREE.Mesh(G, suolo); m.receiveShadow = true; root.add(m); solido(o.p, o.i); }
  // quadrilateri con normale data; g = quota del piede, per la fascia umida in basso
  const nuovo = () => ({ p: [], n: [], c: [], g: [] }), quad = (b, A, B, C, D, n, col, gy) => { const u = [0, 1, 2].map(i => B[i] - A[i]), v = [0, 1, 2].map(i => C[i] - A[i]), s = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; for (const q of s > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C]) { b.p.push(...q); b.n.push(...n); b.c.push(...col); b.g.push(gy ?? q[1] - 3); } };
  const geo = b => { const G = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', b.p, 3], ['normal', b.n, 3], ['color', b.c, 3], ['g', b.g, 1]]) G.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); return G; };
  const M = nuovo(), F = nuovo(), CONCI = [.86, .83, .76], BORDO = [1.18, 1.16, 1.1], SP = .5;
  // giunti a spigolo: normale media fra i due tratti
  for (const W of MURI) { const G = W.slice(1).map((_, i) => SEG.find(s => s.a === W[i])), nn = W.map((_, i) => { const a = G[Math.max(0, i - 1)].n, b = G[Math.min(G.length - 1, i)].n, x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z), k = 1 / Math.max(.6, (x * a[0] + z * a[1]) / l); return [x / l * k, z / l * k]; }), sp = W[0][2] < SU && W.length === 2 && W[0][2] === 7.2;
    for (let i = 0; i + 1 < W.length; i++) { const s = G[i], m = Math.max(1, Math.ceil(s.l / 1.5)), P = (t, d) => [s.a[0] + (s.b[0] - s.a[0]) * t + (nn[i][0] + (nn[i + 1][0] - nn[i][0]) * t) * d, s.a[1] + (s.b[1] - s.a[1]) * t + (nn[i][1] + (nn[i + 1][1] - nn[i][1]) * t) * d], Y = t => s.a[2] + (s.b[2] - s.a[2]) * t, pend = Math.hypot(1, (s.b[2] - s.a[2]) / s.l), su = [-(s.b[0] - s.a[0]) / s.l * (s.b[2] - s.a[2]) / s.l / pend, 1 / pend, -(s.b[1] - s.a[1]) / s.l * (s.b[2] - s.a[2]) / s.l / pend], n = [s.n[0], 0, s.n[1]], o = [-n[0], 0, -n[2]];
      for (let k = 0; k < m; k++) { const t0 = k / m, t1 = (k + 1) / m, Q = (t, d, y) => { const q = P(t, d); return [q[0], y, q[1]]; }, piede = Math.min(H(...P(t0, .4)), H(...P(t1, .4))), giu = piede - .7, y0 = Y(t0), y1 = Y(t1), c = .12, r = .1;
        quad(M, Q(t0, 0, giu), Q(t1, 0, giu), Q(t1, 0, y1), Q(t0, 0, y0), n, CONCI, piede); if (sp) continue; quad(M, Q(t0, -SP, y0 - 2), Q(t1, -SP, y1 - 2), Q(t1, -SP, y1), Q(t0, -SP, y0), o, CONCI, y0 - 2);
        quad(M, Q(t0, r, y0 + c), Q(t1, r, y1 + c), Q(t1, -SP - r, y1 + c), Q(t0, -SP - r, y0 + c), su, BORDO); for (const [d, q] of [[r, n], [-SP - r, o]]) quad(M, Q(t0, d, y0 - .06), Q(t1, d, y1 - .06), Q(t1, d, y1 + c), Q(t0, d, y0 + c), q, BORDO); quad(M, Q(t0, 0, y0 - .06), Q(t1, 0, y1 - .06), Q(t1, r, y1 - .06), Q(t0, r, y0 - .06), [0, -1, 0], BORDO); }
      const a = P(0, 0), b = P(1, 0), A = P(0, -SP), B = P(1, -SP), g0 = H(...P(0, .5)) - 1, g1 = H(...P(1, .5)) - 1; solido([a[0], g0, a[1], b[0], g1, b[1], b[0], Y(1) + .12, b[1], a[0], Y(0) + .12, a[1], A[0], g0, A[1], B[0], g1, B[1], B[0], Y(1) + .12, B[1], A[0], Y(0) + .12, A[1]], [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 3, 2, 6, 3, 6, 7, 0, 3, 7, 0, 7, 4, 1, 5, 6, 1, 6, 2]);
      for (const [t, gira] of [[0, -1], [1, 1]]) if (t ? i === W.length - 2 : i === 0) { const q = P(t, 0), w = P(t, -SP), y = Y(t), u = [(s.b[0] - s.a[0]) / s.l * gira, 0, (s.b[1] - s.a[1]) / s.l * gira]; if (!sp) quad(M, [q[0], H(...P(t, .4)) - .7, q[1]], [w[0], H(...P(t, .4)) - .7, w[1]], [w[0], y + .1, w[1]], [q[0], y + .1, q[1]], u, CONCI, y - 3); } } }
  // trave: due fasce di cemento con cornice, intradosso, ringhiera
  const CEM = [.36, .345, .315], CEM2 = [.43, .415, .38], FERRO = [.12, .15, .13], T = [[[204, -482.5], [206.35, -480], [210.6, -475.4], [213.6, -472.25]], [[210.35, -488.5], [212.25, -486.5], [217, -481.55], [219.85, -478.75], [222.1, -477.05]]], cen = [213, -480.2], Y0 = 7.0, Y1 = SU + .3;
  for (const L of T) for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; if ((a[0] - cen[0]) * n[0] + (a[1] - cen[1]) * n[1] < 0) n = [-n[0], -n[1]]; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], Q = (q, d, y, s = 0) => [q[0] + n[0] * d + u[0] * s, y, q[1] + n[1] * d + u[1] * s], N3 = [n[0], 0, n[1]], O3 = [-n[0], 0, -n[1]];
    const s0 = i ? 0 : -.35, s1 = i + 2 < L.length ? 0 : .35, fa = (d, y0, y1, col, q = N3) => quad(F, Q(a, d, y0, s0), Q(b, d, y0, s1), Q(b, d, y1, s1), Q(a, d, y1, s0), q, col), pi = (d0, d1, y, col, v) => quad(F, Q(a, d0, y, s0), Q(b, d0, y, s1), Q(b, d1, y, s1), Q(a, d1, y, s0), [0, v, 0], col);
    fa(.12, Y0, Y1 - .3, CEM); pi(.12, -.5, Y0, CEM, -1); fa(-.5, Y0, 7.4, CEM, O3); fa(.26, Y1 - .3, Y1, CEM2); pi(.12, .26, Y1 - .3, CEM2, -1); pi(.26, -.2, Y1, CEM2, 1); fa(-.2, Y1 - .5, Y1, CEM2, O3);
    const m = Math.max(1, Math.round(l / 1.5)); for (let k = 0; k <= m; k++) { const q = [a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m], r = .025, B = (d, s, y) => Q(q, d + .03, y, s); for (const [A, C, nn] of [[[-r, -r], [r, -r], [-u[0], 0, -u[1]]], [[-r, r], [r, r], [u[0], 0, u[1]]], [[r, -r], [r, r], N3], [[-r, -r], [-r, r], O3]]) quad(F, B(A[0], A[1], Y1), B(C[0], C[1], Y1), B(C[0], C[1], Y1 + 1), B(A[0], A[1], Y1 + 1), nn, FERRO); }
    for (const y of [.35, .68, 1]) { const r = .022, d = .03; quad(F, Q(a, d + r, Y1 + y - r), Q(b, d + r, Y1 + y - r), Q(b, d + r, Y1 + y + r), Q(a, d + r, Y1 + y + r), N3, FERRO); quad(F, Q(a, d - r, Y1 + y - r), Q(b, d - r, Y1 + y - r), Q(b, d - r, Y1 + y + r), Q(a, d - r, Y1 + y + r), O3, FERRO); quad(F, Q(a, d - r, Y1 + y + r), Q(b, d - r, Y1 + y + r), Q(b, d + r, Y1 + y + r), Q(a, d + r, Y1 + y + r), [0, 1, 0], FERRO); } }
  // intradosso continuo fra le due travi
  { const P = [T[0][0], T[0][3], T[1][4], T[1][0]], y = 7.4; quad(F, ...P.map(q => [q[0], y, q[1]]), [0, -1, 0], CEM); }
  ombra(new THREE.Mesh(geo(M), pietra)); ombra(new THREE.Mesh(geo(F), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 })));
  return { root };
}
