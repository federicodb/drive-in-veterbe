// Ponte del Duomo: spalle in pietra e volta a tutto sesto sopra via Sant'Antonio, al posto delle scarpate di terra. Pianta e quote dell'impalcato e della strada dal rilievo; luce, imposta e spessore dei conci STIMATI.
import * as THREE from 'three';
import { SUD, NORD, CORRIMANO } from './scaladuomo.js';
import { quotaSu } from './impalcati.js';
import { telaio, TR } from './archi.js';

const V_ = (x, y, z) => new THREE.Vector3(x, y, z), FERRO_P = [.05, .05, .055], TERRA_P = [.17, .125, .085];
/** Fioriere in peperino aderenti ai margini dell'Ex Ospedale Grande degli Infermi (lato sud) e agli imbocchi del Ponte del Duomo (fuori carreggiata). */
const FIORIERE_PONTE = [[-345.2, 308.8], [-341.8, 309.6], [-346.4, 302.2], [-386.4, 298.3], [-379.0, 294.7]];
export const VERDE_PONTE = FIORIERE_PONTE.map(([x, z], i) => [x, z, .48, .34 + (i % 3) * .05]);

export function arrediPonteDuomo(K, H, col, RAPIER) {
  // 1) Fioriere in peperino scolpito davanti all'Ospedale Vecchio e agli imbocchi del ponte (aderenti ai bordi)
  for (const [fx, fz] of FIORIERE_PONTE) {
    const y = H(fx, fz), T = telaio(K, { x: fx, z: fz }, V_(1, 0, 0), V_(0, 0, 1), y);
    T.box('stone', -.46, .46, -.04, .44, -.24, .24, TR(.78));
    T.box('stone', -.50, .50, .44, .50, -.28, .28, TR(.88));
    T.box('plaster', -.40, .40, .44, .47, -.18, .18, TERRA_P);
    col(RAPIER.ColliderDesc.cuboid(.48, .26, .26).setTranslation(fx, y + .26, fz));
  }
  // 2) Lanterne storiche in ferro battuto montate SULLA copertina dei due parapetti (SUD e NORD) e sui pilastri di testa
  const LANTERNE = [
    [-374.9, 301.72, .95], [-361.9, 304.92, .95], // parapetto SUD
    [-370.6, 296.28, .95], [-362.5, 298.48, .95], // parapetto NORD
    [-349.4, 308.55, 1.27], [-347.6, 301.85, 1.27], // pilastrini di testa lato Piazza della Morte
  ];
  for (const [lx, lz, baseH] of LANTERNE) {
    const y = H(lx, lz), T = telaio(K, { x: lx, z: lz }, V_(1, 0, 0), V_(0, 0, 1), y);
    T.tornio(0, 0, baseH, [[.10, 0], [.065, .14], [.042, .35], [.035, 1.55], [.085, 1.64]], FERRO_P, { n: 8, m: 'metal' });
    T.tornio(0, 0, baseH + 1.64, [[.13, 0], [.18, .22], [.20, .34], [.14, .44], [.028, .54]], FERRO_P, { n: 6, m: 'metal' });
    T.tornio(0, 0, baseH + 1.70, [[.11, 0], [.14, .25], [.11, .31]], [.95, .86, .62], { n: 6, m: 'glass' });
  }
  // 3) Paracarri in peperino aderenti al margine dell'Ospedale Vecchio
  for (const [px, pz] of [[-347.2, 308.6], [-343.5, 309.2], [-340.0, 310.0]]) {
    const y = H(px, pz), T = telaio(K, { x: px, z: pz }, V_(1, 0, 0), V_(0, 0, 1), y);
    T.tornio(0, 0, -.04, [[.14, 0], [.13, .56], [.10, .64], [0, .70]], TR(.76), { n: 10 });
    col(RAPIER.ColliderDesc.cylinder(.34, .15).setTranslation(px, y + .34, pz));
  }
}

const O = [-370.6, 300.6], u = [-.97, -.243], V0 = -2.36, V1 = 4.46, U0 = -6.4, U1 = 8.2, LU = 3.25, GIU = 1.4;
const asse = v => -.23 - .19 * v, mondo = (a, v) => [O[0] + u[0] * a - u[1] * v, O[1] + u[1] * a + u[0] * v];

export function pontedelDuomo({ carta, RAPIER, world, fix, pietra }) {
  const ip = carta.ponti.findIndex(p => p.r.some(q => Math.hypot(q[0] - O[0], q[1] - O[1]) < 9)); if (ip < 0) return null; const H = carta.heightAt, p = carta.ponti[ip];
  const strada = v => H(...mondo(asse(v), v)), sotto = p.m - .72, B = { p: [], n: [], c: [], u: [], g: [], i: [] };
  /** Quadrilatero in coordinate del ponte [a lungo l'impalcato, quota, v di traverso], rivolto verso n. */
  const q = (P, n, t = .84) => { const k = B.p.length / 3, W = P.map(([a, y, v]) => { const [x, z] = mondo(a, v); return [x, y, z]; }), N = [u[0] * n[0] - u[1] * n[2], n[1], u[1] * n[0] + u[0] * n[2]], e = W[1].map((c, i) => c - W[0][i]), f = W[2].map((c, i) => c - W[0][i]), d = (e[1] * f[2] - e[2] * f[1]) * N[0] + (e[2] * f[0] - e[0] * f[2]) * N[1] + (e[0] * f[1] - e[1] * f[0]) * N[2];
    W.forEach((w, i) => { B.p.push(...w); B.n.push(...N); B.c.push(t, t * .965, t * .90); B.u.push(Math.abs(n[2]) > .5 ? P[i][0] : P[i][2], w[1]); B.g.push(w[1]); }); B.i.push(...(d > 0 ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2])); };
  const y0 = Math.max(strada(V0), strada(V1)), imposta = y0 + 2.3, f = Math.min(LU, sotto - .35 - imposta), M = 14, arco = k => { const a = Math.PI * k / M; return [-Math.cos(a) * LU, imposta + Math.sin(a) * f, -Math.cos(a), Math.sin(a)]; };
  for (const [v, d] of [[V0, -1], [V1, 1]]) { const c = asse(v), piede = strada(v) - GIU, n = [0, 0, d]; q([[U0, piede, v], [c - LU, piede, v], [c - LU, sotto, v], [U0, sotto, v]], n); q([[c + LU, piede, v], [U1, piede, v], [U1, sotto, v], [c + LU, sotto, v]], n);
    for (let k = 0; k < M; k++) { const [a, ya, ca, sa] = arco(k), [b, yb, cb, sb] = arco(k + 1), w = v + d * .05, S = .52, t = .90 + (k * 7 % 5) * .035; q([[c + a, ya, v], [c + b, yb, v], [c + b, sotto, v], [c + a, sotto, v]], n);
      const P = [[c + a, ya, w], [c + b, yb, w], [c + b + cb * S, Math.min(sotto, yb + sb * S), w], [c + a + ca * S, Math.min(sotto, ya + sa * S), w]]; q(P, n, t); q([P[3], P[2], [P[2][0], P[2][1], v], [P[3][0], P[3][1], v]], [(ca + cb) / 2, (sa + sb) / 2, 0], t * .9); } }
  const NV = 4; for (let j = 0; j < NV; j++) { const v0 = V0 + (V1 - V0) * j / NV - (j ? 0 : .05), v1 = V0 + (V1 - V0) * (j + 1) / NV + (j === NV - 1 ? .05 : 0), c0 = asse(v0), c1 = asse(v1); for (const s of [-1, 1]) q([[c0 + s * LU, strada(v0) - GIU, v0], [c1 + s * LU, strada(v1) - GIU, v1], [c1 + s * LU, imposta, v1], [c0 + s * LU, imposta, v0]], [-s, 0, 0], .74);
    for (let k = 0; k < M; k++) { const [a, ya, ca, sa] = arco(k), [b, yb, cb, sb] = arco(k + 1); q([[c0 + a, ya, v0], [c0 + b, yb, v0], [c1 + b, yb, v1], [c1 + a, ya, v1]], [-(ca + cb) / 2, -(sa + sb) / 2, 0], .66 + (k * 5 % 4) * .02); } }
  // parapetti continui in pietra con copertina, da un capo all'altro; fuori dalla volta la faccia esterna scende fino a terra e regge la strada. Altezza e spessore STIMATI dalle foto di via San Lorenzo
  const Q = (P, n, t) => { const k = B.p.length / 3, e = P[1].map((c, i) => c - P[0][i]), h = P[2].map((c, i) => c - P[0][i]), d = (e[1] * h[2] - e[2] * h[1]) * n[0] + (e[2] * h[0] - e[0] * h[2]) * n[1] + (e[0] * h[1] - e[1] * h[0]) * n[2]; for (const w of P) { B.p.push(...w); B.n.push(...n); B.c.push(t, t * .965, t * .9); B.u.push(Math.abs(n[0]) > .7 ? w[2] : w[0], n[1] ? w[2] : w[1]); B.g.push(w[1]); } B.i.push(...(d > 0 ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2])); };
  const cassa = (x, z, r, a, b, t) => { const c = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]; c.forEach((q, i) => { const w = c[(i + 1) % 4]; Q([[q[0], a, q[1]], [w[0], a, w[1]], [w[0], b, w[1]], [q[0], b, q[1]]], [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][i], t); }); Q(c.map(q => [q[0], b, q[1]]), [0, 1, 0], t * 1.08); };
  const AL = .82, SP = .4; for (const [L, fuori] of [[SUD, 1], [NORD, -1]]) {
    const nor = L.map((_, i) => { let x = 0, z = 0; for (const k of [i - 1, i]) if (k >= 0 && k + 1 < L.length) { const [a, b] = [L[k], L[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); x += -(b[1] - a[1]) / l; z += (b[0] - a[0]) / l; } const l = Math.hypot(x, z); return [x / l * fuori, z / l * fuori]; });
    for (let s = 0; s + 1 < L.length; s++) { const [a, b] = [L[s], L[s + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(l / 1.6); for (let e = 0; e < m; e++) { const pt = t => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, nx = nor[s][0] + (nor[s + 1][0] - nor[s][0]) * t, nz = nor[s][1] + (nor[s + 1][1] - nor[s][1]) * t, y = quotaSu(p, x - nx * .3, z - nz * .3) ?? p.m, volta = x > -378.4 && x < -364.3; return { x, z, nx, nz, y, giu: volta ? y - .74 : Math.min(y - .74, H(x + nx * .9, z + nz * .9) - .6) }; }, A = pt(e / m), C = pt((e + 1) / m), n = [A.nx, 0, A.nz], me = n.map(v => -v), T = .86 + ((e * 5 + s * 3) % 5) * .02, P = (q, d, y) => [q.x + q.nx * d, y, q.z + q.nz * d], o = .05, i = o - SP;
        Q([P(A, o, A.giu), P(C, o, C.giu), P(C, o, C.y + AL), P(A, o, A.y + AL)], n, T * .92); Q([P(A, i, A.y - .1), P(C, i, C.y - .1), P(C, i, C.y + AL), P(A, i, A.y + AL)], me, T);
        const c0 = o + .05, c1 = i - .05, h = AL + .13; Q([P(A, c0, A.y + AL), P(C, c0, C.y + AL), P(C, c0, C.y + h), P(A, c0, A.y + h)], n, T * 1.12); Q([P(A, c1, A.y + AL), P(C, c1, C.y + AL), P(C, c1, C.y + h), P(A, c1, A.y + h)], me, T * 1.12); Q([P(A, c0, A.y + h), P(C, c0, C.y + h), P(C, c1, C.y + h), P(A, c1, A.y + h)], [0, 1, 0], T * 1.16); Q([P(A, c1, A.y + AL), P(C, c1, C.y + AL), P(C, i, C.y + AL), P(A, i, A.y + AL)], [0, -1, 0], T * .8); } }
    const f = L.at(-1), n = nor.at(-1), y = quotaSu(p, f[0] - n[0] * .5 - .6, f[1] - n[1] * .5) ?? p.m; cassa(f[0] - n[0] * .15, f[1] - n[1] * .15, .31, Math.min(y, H(...f)) - .8, y + 1.12, .9); cassa(f[0] - n[0] * .15, f[1] - n[1] * .15, .37, y + 1.12, y + 1.27, 1); }
  // corrimano in ferro lungo la casa, come nella foto
  { const { da, a, su, n } = CORRIMANO, y1 = H(-363, 296.2), l = Math.hypot(a[0] - da[0], a[1] - da[1]), ux = (a[0] - da[0]) / l, uz = (a[1] - da[1]) / l, nx = uz, nz = -ux, s = nz > 0 ? 1 : -1, pt = t => [da[0] + (a[0] - da[0]) * t + nx * s * .14, su + (y1 - su) * t + .9, da[1] + (a[1] - da[1]) * t + nz * s * .14], A = pt(.02), C = pt(.97), r = .022; for (const [dx, dy, N] of [[r, 0, [nx * s, 0, nz * s]], [-r, 0, [-nx * s, 0, -nz * s]], [0, r, [0, 1, 0]], [0, -r, [0, -1, 0]]]) { const g = dy ? [[-r, dy], [r, dy]] : [[dx, -r], [dx, r]], w = (q, [a, b]) => [q[0] + nx * s * a, q[1] + b, q[2] + nz * s * a]; Q([w(A, g[0]), w(C, g[0]), w(C, g[1]), w(A, g[1])], N, .16); } for (let i = 0; i <= 8; i++) { const c = pt(.02 + .95 * i / 8); cassa(c[0], c[2], .016, c[1] - 1.05, c[1], .16); } }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', B.p, 3], ['normal', B.n, 3], ['color', B.c, 3], ['uv', B.u, 2], ['g', B.g, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(B.i); const m = new THREE.Mesh(g, pietra); m.castShadow = m.receiveShadow = true;
  world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(B.p), new Uint32Array(B.i)).setFriction(.8), fix); return m;
}
