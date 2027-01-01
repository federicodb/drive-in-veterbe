// Ponte del Duomo: spalle in pietra e volta a tutto sesto sopra via Sant'Antonio, al posto delle scarpate di terra. Pianta e quote dell'impalcato e della strada dal rilievo; luce, imposta e spessore dei conci STIMATI.
import * as THREE from 'three';
import { SUD, NORD, CORRIMANO } from './scaladuomo.js';
import { quotaSu } from './impalcati.js';
import { telaio, TR } from './archi.js';

const V_ = (x, y, z) => new THREE.Vector3(x, y, z), FERRO_P = [.05, .05, .055];
/** Nessuna fioriera fantasma sul Ponte del Duomo (verificato da Street View 2025): il verde del ponte sono i 2 grandi cipressi dietro il muretto sud! */
export const VERDE_PONTE = [];
export const CIPRESSI_PONTE = [
  [-373.8, 305.5, 1, 1.45, 2.25], // grande cipresso colonnare alto subito dietro il muretto sud del Ponte del Duomo
  [-370.4, 306.8, 1, 1.35, 2.10], // secondo cipresso gemello accanto al giardino di Palazzo Farnese
];

export function arrediPonteDuomo(K, H, col, RAPIER) {
  // 1) Unico lampione storico esile in ghisa con globo chiaro lato Duomo (come in Street View 2025; rimosse le 6 lanterne spesse dal muretto!)
  {
    const lx = -377.4, lz = 301.1, y = H(lx, lz) + .92, T = telaio(K, { x: lx, z: lz }, V_(1, 0, 0), V_(0, 0, 1), y);
    T.tornio(0, 0, 0, [[.06, 0], [.045, .25], [.032, 1.85], [.055, 1.92]], FERRO_P, { n: 8, m: 'metal' });
    T.tornio(0, 0, 1.92, [[.07, 0], [.14, .14], [.14, .28], [.08, .38], [.02, .44]], [.94, .92, .86], { n: 8, m: 'glass' });
  }
  // 2) Cartello stradale divieto di sosta 0-24 sul lato sud-est all'imbocco del ponte (fuori carreggiata, aderente al muretto)
  {
    const sx = -364.8, sz = 304.2, y = H(sx, sz), T = telaio(K, { x: sx, z: sz }, V_(.97, 0, .24), V_(-.24, 0, .97), y);
    T.tornio(0, 0, 0, [[.024, 0], [.024, 2.25]], [.62, .64, .66], { n: 6, m: 'metal' });
    T.box('plaster', -.20, .20, 1.85, 2.32, -.018, .018, [.92, .92, .90]);
    T.box('plaster', -.14, .14, 2.02, 2.26, .018, .024, [.16, .28, .62]); // disco blu divieto
    T.box('plaster', -.15, .15, 2.12, 2.16, .024, .028, [.78, .14, .14]); // barra rossa
  }
  // 3) Ospedale Vecchio (lato nord del Ponte del Duomo — da Street View 2025):
  //    a) Colonna scanalata in peperino della loggia/profferlo all'angolo nord-est + anello in ferro battuto sul pilastro d'angolo
  {
    const cx = -356.2, cz = 299.6, y = H(cx, cz), T = telaio(K, { x: cx, z: cz }, V_(.97, 0, .24), V_(-.24, 0, .97), y);
    // Pilastro d'angolo in peperino + anello in ferro per cavalli (visibile in primo piano nella foto!)
    T.box('stone', -.32, .32, -.1, 3.85, -.32, .32, TR(.86));
    T.tornio(.34, 0, 1.55, [[.09, 0], [.09, .025], [.06, .025], [.06, 0]], FERRO_P, { n: 10, m: 'metal' });
    // Colonna in peperino con base e capitello che regge la loggia sopraelevata
    T.tornio(-2.4, 0, 0, [[.28, 0], [.28, .22], [.20, .32], [.18, 3.15], [.26, 3.35], [.32, 3.55]], TR(.88), { n: 10, m: 'stone' });
    // Architrave e parapetto traforato della loggia superiore in peperino
    T.box('stone', -3.4, .4, 3.55, 4.02, -.34, .34, TR(.84));
    T.box('stone', -3.3, .3, 4.02, 4.88, .16, .30, TR(.80));
    for (let k = -2.8; k <= -.2; k += .45) T.box('stone', k - .06, k + .06, 4.02, 4.88, .14, .32, TR(.92));
    col(RAPIER.ColliderDesc.cuboid(.34, 1.9, .34).setTranslation(cx, y + 1.9, cz));
  }
  //    b) 4 grandi trifore gotiche ogivali in rilievo di peperino sulla facciata chiara dell'Ospedale Vecchio (lato nord del ponte)
  for (let i = 0; i < 4; i++) {
    const tx = -363.2 - i * 4.4, tz = 295.4 - i * 1.1, y = H(tx, tz) + 4.3;
    const T = telaio(K, { x: tx, z: tz }, V_(.97, 0, .24), V_(-.24, 0, .97), y);
    // Arco ogivale sporgente in peperino + 3 archetti interni con 2 colonnine sottili
    T.box('stone', -.96, .96, -.12, .06, -.08, .14, TR(.90));          // davanzale
    T.box('stone', -.92, -.76, .06, 2.05, -.06, .10, TR(.86));          // stipite sx
    T.box('stone', .76, .92, .06, 2.05, -.06, .10, TR(.86));            // stipite dx
    T.box('stone', -.96, .96, 2.05, 2.32, -.06, .12, TR(.88));          // arco superiore
    T.box('plaster', -.76, .76, .06, 2.05, -.10, -.04, [.14, .16, .18]); // vano scuro trifora
    for (const c of [-.28, .28]) T.tornio(c, 0, .06, [[.055, 0], [.045, 1.45], [.075, 1.62]], TR(.94), { n: 8, m: 'stone' });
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
