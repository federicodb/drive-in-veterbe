// Piazza Dante Alighieri: la terrazza dei parcheggi è in piano e la regge un muro di peperino con la cima orizzontale; sotto passa la strada, di fianco si sale per una rampa a gradoni.
// Rilevati: piede del muro (carta regionale), posti auto e gradoni (ortofoto 2020 e 2023), quota della terrazza e della strada (terreno). STIMATI dalla foto dell'ottobre 2025: parapetto e misure dei blocchi.
// Il terreno a maglia di due metri non sa fare un gradino: saliva a scivolo da sotto il muro. Qui si abbassa sotto la terrazza, che si disegna a parte con lo stesso selciato.
import * as THREE from 'three';
import { CIPPO } from './veneto.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const NE = [184, -8.5], SO = [171.1, 3.1], S = [172.75, 12.1], SE = [181, 14.2], PIANO = 11.76, CIMA = 12.08;
// l'angolo verso la fontana è stondato
const ARCO = (() => { const u = [(NE[0] - SO[0]) / 17.35, (NE[1] - SO[1]) / 17.35], v = [(S[0] - SO[0]) / 9.15, (S[1] - SO[1]) / 9.15], r = 1.3, a = [SO[0] + u[0] * r, SO[1] + u[1] * r], b = [SO[0] + v[0] * r, SO[1] + v[1] * r]; return [0, .25, .5, .75, 1].map(t => [0, 1].map(i => a[i] * (1 - t) ** 2 + SO[i] * 2 * t * (1 - t) + b[i] * t * t)); })();
const MURO = [NE, ...ARCO, S, SE], OLTRE = [186.55, -10.8], VER = [.744, -.668], T = [OLTRE, ...MURO, [191, 14.2], [191, -10.8]];      // oltre la fine del muro la terrazza si fonde con la strada
const dentroT = (x, z) => { for (let i = 0; i < T.length; i++) { const a = T[i], b = T[(i + 1) % T.length]; if ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0) return false; } return true; };
/** Punto del muro più vicino: [distanza, x, z, verso l'esterno]. */
const vicino = (x, z) => { let m = [99]; for (let i = 1; i < MURO.length; i++) { const a = MURO[i - 1], b = MURO[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l / l)), X = a[0] + dx * t, Z = a[1] + dz * t, d = Math.hypot(x - X, z - Z); if (d < m[0]) m = [d, X, Z, -dz / l, dx / l, i === MURO.length - 1]; } return m; };
const liscio = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

/** Prima delle carreggiate: via i muri storti e i falsi gradini (era il muro letto come scala), i posti auto come nelle ortofoto, la rampa a gradoni. */
export function sistemaDante(c) {
  const qui = (x, z) => x > 170.8 && x < 173.55 && z > 2.9 && z < 12.4;
  c.muri = c.muri.filter(m => !(m.k === 'S' && m.p.every(p => qui(...p))));
  c.gradini = c.gradini.filter(r => !r.every(([x, z]) => x > 179.7 && x < 184.1 && z > -9.1 && z < -4.6));
  for (let i = 0; i < 8; i++) { const P = (s, t) => [173.4 + s * .969 - t * .247, 13.75 + s * .247 + t * .969], a = i * .97, b = a + .97; c.gradini.push([P(a, -1.15), P(b, -1.15), P(b, 1.15), P(a, 1.15)]); }
  c.sup.push({ k: 'a', r: [T.map(q => q.slice())], b: [170, -11, 191, 14.2] });      // terrazza tutta d'asfalto (ortofoto 2023)
  const l = Math.hypot(NE[0] - SO[0], NE[1] - SO[1]), u = [(NE[0] - SO[0]) / l, (NE[1] - SO[1]) / l], n = [-u[1], u[0]], a = Math.atan2(n[0], n[1]);
  c.soste = c.soste.filter(([x, z]) => !(dentroT(x, z) && x < 186) && !(x > 168 && x < 171.5 && z > 3 && z < 9));
  for (let i = 0; i < 6; i++) { const s = 2.3 + i * 2.2; c.soste.push([SO[0] + u[0] * s + n[0] * 2.75, SO[1] + u[1] * s + n[1] * 2.75, a, 1]); }
  c.soste.push([175.1, 9.7, -.1, 1], [177.5, 10.1, -.1, 1], [179.9, 10.7, -.1, 1], [182.3, 11.2, -.1, 1], [168.8, 6.8, 1.5, 1]);
}

/** Dopo tutto il resto del terreno: maglia abbassata sotto la terrazza, quota vera della terrazza in heightAt. */
export function terrazzaDante(c) {
  const g = c.griglia, h = g.h.slice(), base = c.heightAt, sotto = c.scavo?.H || base, tocchi = new Set();
  const quota = (x, z) => { const y = base(x, z), [d] = vicino(x, z), k = liscio(0, 2.2, (NE[0] - x) * VER[0] + (NE[1] - z) * VER[1]), w = 1 - liscio(3.2, 6, d); return y + Math.max(0, PIANO + Math.min(.12, d * .02) - y) * w * k; };
  for (let j = Math.floor((-13 - g.z) / g.p); g.z + j * g.p < 19; j++) for (let i = Math.floor((165 - g.x) / g.p); g.x + i * g.p < 190; i++) {
    const x = g.x + i * g.p, z = g.z + j * g.p, k = j * g.nx + i, [d, X, Z, nx, nz, rampa] = vicino(x, z), dt = dentroT(x, z); if (d > (dt ? 6.1 : rampa ? 0 : 2.2)) continue;
    const o = rampa ? 1.3 : 2.6, fuori = base(X + nx * o, Z + nz * o); if (dt) { if ((OLTRE[0] - x) * VER[0] + (OLTRE[1] - z) * VER[1] < 2.9 || x > 188 || x > 180 && z > 11.3) continue; h[k] = d < 3 ? Math.min(h[k], fuori - .02, quota(x, z) - .25) : Math.min(h[k], quota(x, z)) - .25; } else { if (fuori >= h[k]) continue; h[k] = fuori; } tocchi.add(k);
  }
  c.griglia = { ...g, h }; const celle = new Set(); for (const k of tocchi) for (const q of [k, k - 1, k - g.nx, k - g.nx - 1]) celle.add(q);
  const cella = (x, z) => celle.has(Math.floor((z - g.z) / g.p) * g.nx + Math.floor((x - g.x) / g.p)), alt = (x, z) => { const u = (x - g.x) / g.p, v = (z - g.z) / g.p, i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * g.nx + i; return a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + g.nx] - h[k]) * b : h[k + g.nx + 1] + (h[k + g.nx] - h[k + g.nx + 1]) * (1 - a) + (h[k + 1] - h[k + g.nx + 1]) * (1 - b); };
  const zona = (x, z) => x > 163 && x < 193 && z > -15 && z < 21;
  c.heightAt = (x, z) => !zona(x, z) ? base(x, z) : dentroT(x, z) ? quota(x, z) : cella(x, z) ? alt(x, z) : base(x, z);
  if (c.scavo) c.scavo.H = (x, z) => zona(x, z) && cella(x, z) ? alt(x, z) : sotto(x, z);
  c.dante = { g, celle, quota };
}

export function creaDante({ carta, RAPIER, world, fix, suolo, pietra }) {
  const D = carta.dante; if (!D) return null; const root = new THREE.Group(), { g, celle, quota } = D, o = { p: [], n: [], c: [], u: [], g: [], i: [] }, N = 4;
  for (const k of celle) { const x0 = g.x + k % g.nx * g.p, z0 = g.z + (k / g.nx | 0) * g.p, p = g.p / N;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) for (const t of [[[0, 0], [0, 1], [1, 0]], [[1, 0], [0, 1], [1, 1]]]) {
      let P = t.map(([i, j]) => [x0 + (a + i) * p, z0 + (b + j) * p]);
      for (let e = 0; e < T.length && P.length > 2; e++) { const A = T[e], B = T[(e + 1) % T.length], f = q => -((B[0] - A[0]) * (q[1] - A[1]) - (B[1] - A[1]) * (q[0] - A[0])), r = []; P.forEach((q, i) => { const w = P[(i + 1) % P.length], s = f(q), v = f(w); if (s >= 0) r.push(q); if (s >= 0 !== v >= 0) { const m = s / (s - v); r.push([q[0] + (w[0] - q[0]) * m, q[1] + (w[1] - q[1]) * m]); } }); P = r; }
      if (P.length < 3) continue; const m = o.p.length / 3; for (const [x, z] of P) { const y = quota(x, z); o.p.push(x, y, z); const e = .4, nx = quota(x - e, z) - quota(x + e, z), nz = quota(x, z - e) - quota(x, z + e), l = Math.hypot(nx, 2 * e, nz); o.n.push(nx / l, 2 * e / l, nz / l); o.c.push(1, 1, 1); o.u.push(0, 0); o.g.push(y); } for (let i = 1; i + 1 < P.length; i++) o.i.push(m, m + i, m + i + 1); } }
  const G = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', o.p, 3], ['normal', o.n, 3], ['color', o.c, 3], ['uv', o.u, 2], ['g', o.g, 1]]) G.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); G.setIndex(o.i);
  const m = new THREE.Mesh(G, suolo); m.receiveShadow = true; root.add(m); world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(o.p), new Uint32Array(o.i)).setFriction(.85), fix);
  // muro: blocchi fino alla coperta, che sporge appena; la cima non segue la strada, resta in piano
  const Q = [], H = carta.heightAt, box = (x, z, a, l, w, y0, y1, tinta) => { const b = new THREE.BoxGeometry(l, y1 - y0, w).toNonIndexed().rotateY(a).translate(x, (y0 + y1) / 2, z), n = b.attributes.position.count; b.deleteAttribute('uv'); b.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(tinta), 3)); b.setAttribute('g', new THREE.BufferAttribute(new Float32Array(n).fill(y0 + .4), 1)); Q.push(b); };
  for (let i = 1; i < MURO.length; i++) { const a = MURO[i - 1], b = MURO[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / 1.6)), an = Math.atan2(-uz, ux), rampa = i === MURO.length - 1;
    for (let k = 0; k < n; k++) { const s = (k + .5) * L / n, x = a[0] + ux * s, z = a[1] + uz * s, terra = Math.min(...[-1, 1].map(e => H(x - uz * .9 + ux * e * L / n / 2, z + ux * .9 + uz * e * L / n / 2))), su = Math.max(CIMA, quota(x + uz * .5, z - ux * .5) + (rampa ? .22 : .3)), l = L / n; box(x, z, an, l + .01, .42, terra - .5, su - .14, .92); box(x, z, an, l + .01, .54, su - .14, su, 1.12);
      world.createCollider(RAPIER.ColliderDesc.cuboid(l / 2, (su - terra + .5) / 2, .22).setTranslation(x, (su + terra - .5) / 2, z).setRotation({ x: 0, y: Math.sin(an / 2), z: 0, w: Math.cos(an / 2) }), fix); } }
  { const [x, z] = CIPPO, y = H(x, z), a = .75; box(x, z, a, 1.7, 1.7, y - .3, y + .14, 1.05); box(x, z, a, .72, .72, y + .14, y + .34, .95); box(x, z, a, .46, .46, y + .34, y + 1.02, .98); box(x, z, a, .64, .64, y + 1.02, y + 1.14, 1.1); world.createCollider(RAPIER.ColliderDesc.cuboid(.36, .6, .36).setTranslation(x, y + .55, z), fix); }
  const w = new THREE.Mesh(mergeGeometries(Q), pietra); w.castShadow = w.receiveShadow = true; root.add(w); return { root };
}
