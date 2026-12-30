// Facciate dei monumenti, applicate ai lati veri delle impronte OSM (niente fotografie incollate).
import * as THREE from 'three';
import { telaio, TR } from './archi.js';
import { facciataPiazza } from './piazzaduomo.js';
import { sanSilvestro } from './piazzagesu.js';
import { latoGatti } from './palazzogatti.js';
import { latoPellegrino } from './pellegrino.js';
import { fronteDi } from './landmark.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const VETRO = (a = .5) => [.35 + a * .6, .6, 1], CREMA = [.74, .63, .45];

/** Altezze e aspetto noti, dove OSM non li riporta. */
export const NOTI = {
  'Palazzo Gatti': { top: 15.8, fl: 3, muro: 'stone', piatto: true, sobrio: true },
  'Palazzo dei Priori': { top: 15.6, fl: 3, muro: 'plaster' }, 'Rocca Albornoz': { top: 17, fl: 4, muro: 'stone' }, 'Loggia': { top: 6.2, fl: 1, muro: 'stone', piatto: true, sobrio: true },
  'Palazzo dei Papi': { top: 11.4, fl: 3, muro: 'stone', sobrio: true }, 'Cattedrale di San Lorenzo': { top: 12.4, fl: 2, muro: 'stone', sobrio: true }, 'Torre dei Priori': { top: 42.7, fl: 10, muro: 'stone' }
};
export const torre = b => b.t.building === 'tower' || b.t.man_made === 'tower' || !!b.t['tower:type'];

/** Disegna la facciata A→Q (normale n) se l'edificio ne ha una propria. */
export function facciataPropria(K, b, A, Q, n, y0, H) {
  if (fronteDi(A.x, A.z, Q.x, Q.z)) return true;                            // il lato è modellato in landmark.js
  if (facciataPiazza(K, b, n, A, Q, H) || sanSilvestro(K, A, Q, n, H, b.topY) || latoGatti(K, b, A, Q, n, y0, H) || latoPellegrino(K, b, A, Q, n, y0, H)) return true;
  const l = A.distanceTo(Q), N = b.t.name, c = A.clone().add(Q).multiplyScalar(.5), g = Math.max(H(A.x, A.z), H(Q.x, Q.z), H(c.x, c.z)) - .1, u = V(n.z, 0, -n.x), F = telaio(K, c, u, n, g), L = l / 2, T = b.topY - g, giu = y0 - g, B = 'stone', p = TR(1), p2 = TR(1.12);
  if (torre(b)) { // torri: muro cieco con feritoie, merli o cella
    if (l < 2.6) return false; const ops = T > 9 ? [{ c: 0, a: .16, b: T * .62, h: T * .62 + 1.3, r: 0, fill: { m: 'glass', t: [1, .5, 1], dep: .4 } }] : [];
    F.muro(B, [1, .99, .96], -L, L, giu, T, -.5, 0, ops);
    if (N === 'Torre dei Priori') { F.cornice(-L, L, T - .5, .5, -.3, 0, .3, p); F.merli(-L, L, T, -.45, 0, [1, .99, .96], { l: .8, h: 1.3 }); if (T > 25) { F.anello(0, T - 7, 0, 1.25, 1.5, .12, p2); F.disco('plaster', 0, T - 7, .06, 1.25, [.9, .86, .74]); for (const [a, k] of [[1.05, 1], [2.6, .65]]) { const e = Math.cos(a), s = Math.sin(a), y = T - 7; F.q('metal', [-s * .05, y + e * .05, .1], [e * k, y + s * k, .1], [e * k, y + s * k, .1], [s * .05, y - e * .05, .1], [0, 0, 1], [.03, .03, .04]); } } }
    else if (!b.cella && Math.hypot(b.cx + 231, b.cz - 225) > 12) F.merli(-L, L, T, -.45, 0, [1, .99, .96], { l: .8, h: 1 }); else F.cornice(-L, L, T - .3, .3, 0, 0, .12, p); return true; }   // la torre del Borgognone non ha merli (fotografie 2019-2024)
  if (N === 'Palazzo dei Priori' && l > 40 && n.x > .8) { // portico su piazza del Plebiscito
    const k = 9, w = l / k, a = w / 2 - .38, piano = 6.1, sec = 11.3, ops = [...Array(k)].map((_, i) => ({ c: -L + w * (i + .5), a, h: 3.1, r: a * .92 }));
    F.muro('plaster', CREMA, -L, L, giu, piano, -.62, 0, ops); F.q('plaster', [-L, piano, -4], [L, piano, -4], [L, piano, 0], [-L, piano, 0], [0, -1, 0], [.62, .55, .44]);
    F.muro('plaster', CREMA, -L, L, giu, piano, -4.4, -4, ops.map((o, i) => ({ c: o.c, a: i % 3 === 1 ? 1.05 : .55, b: i % 3 === 1 ? giu : 1.5, h: i % 3 === 1 ? 2.6 : 2.5, r: i % 3 === 1 ? 1.05 : 0, fill: { m: i % 3 === 1 ? 'door' : 'glass', t: i % 3 === 1 ? [.20, .29, .21] : VETRO(i / k), dep: .3 } })));
    for (const o of ops) { F.ghiera(o, .34, 0, .07, p, { conci: 11 }); F.box(B, o.c - w / 2 - .42, o.c - w / 2 + .42, giu, 3.1, -.66, .1, p); F.box(B, o.c - w / 2 - .52, o.c - w / 2 + .52, 2.8, 3.12, -.7, .18, p2); }
    F.muro('plaster', CREMA, -L, L, piano, sec, -.6, 0, ops.map((o, i) => ({ c: o.c, a: .72, b: 7.2, h: 9.5, r: 0, fill: { m: 'glass', t: VETRO((i * .37) % 1), dep: .28 } })));
    F.muro('plaster', CREMA, -L, L, sec, T, -.6, 0, ops.map((o, i) => ({ c: o.c, a: .6, b: 12, h: 13.2, r: .6, fill: { m: 'glass', t: VETRO((i * .61) % 1), dep: .28 } })));
    for (const o of ops) { for (const s of [-1, 1]) F.box(B, Math.min(o.c + s * .72, o.c + s * .98), Math.max(o.c + s * .72, o.c + s * .98), 7, 9.5, 0, .1, p); F.cornice(o.c - 1, o.c + 1, 9.5, .32, 0, 0, .16, p); F.box(B, o.c - .07, o.c + .07, 7.2, 9.5, -.26, -.1, p); F.box(B, o.c - .72, o.c + .72, 8.6, 8.74, -.26, -.1, p); F.ghiera({ c: o.c, a: .6, h: 13.2 }, .2, 0, .07, p, { conci: 9 }); F.box(B, o.c - .8, o.c - .6, 12, 13.2, 0, .07, p); F.box(B, o.c + .6, o.c + .8, 12, 13.2, 0, .07, p); }
    F.cornice(-L, L, piano, .45, 0, 0, .22, p); F.box(B, -L, L, 11.75, 11.98, 0, .14, p); F.cornice(-L, L, T - .5, .5, 0, 0, .4, p); F.box(B, -.8, .8, 9.9, 11.6, 0, .12, p); F.stemma(0, 10, .15, .7, p2); return true; }
  return false; }

/** Campanile bicolore della cattedrale, a sinistra della facciata. */
export function campanile(K, x, z, y) {
  const F = telaio(K, { x, z }, V(1, 0, 0), V(0, 0, 1), y), B = 'stone', h = 2.95, ch = TR(2.5, 1, .98, .92), sc = TR(.55), p = TR(1.1); F.box(B, -h, h, -3, 17, -h, h, [1, .99, .97]);
  let Y = 17; for (let f = 0; f < 4; f++) { F.cornice(-h, h, Y, .28, -h, h, .14, p); Y += .28; const e = h - .08; for (let i = 0; i < 9; i++) F.box(B, -e, e, Y + i * .4, Y + (i + 1) * .4, -e, e, i % 2 ? sc : ch);
    for (const [u, w] of [[V(1, 0, 0), V(0, 0, 1)], [V(-1, 0, 0), V(0, 0, -1)], [V(0, 0, -1), V(1, 0, 0)], [V(0, 0, 1), V(-1, 0, 0)]]) { const G = telaio(K, { x: x + w.x * (e + .02), z: z + w.z * (e + .02) }, u, w, y); for (const s of [-1.05, 1.05]) { const o = { c: s, a: .68, b: Y + .5, h: Y + 2.1 }; G.q('metal', [s - .68, o.b, 0], [s + .68, o.b, 0], [s + .68, o.h, 0], [s - .68, o.h, 0], [0, 0, 1], [.012, .013, .016]); G.disco('metal', s, o.h, .004, .68, [.012, .013, .016]); G.ghiera(o, .16, 0, .08, ch, { conci: 9 }); G.box(B, s - .06, s + .06, o.b, o.h + .1, 0, .08, ch); G.anello(s, o.h + .32, 0, .14, .26, .07, ch, 1, 10); } } Y += 3.6; }
  F.cornice(-h, h, Y, .4, -h, h, .22, p); Y += .4; for (let i = 0; i < 12; i++) { const a = 2.3 * (1 - i / 12), b = 2.3 * (1 - (i + 1) / 12), q = (r, k) => [r * Math.cos(k * Math.PI / 4), r * Math.sin(k * Math.PI / 4)]; for (let k = 0; k < 8; k++) { const [x0, z0] = q(a, k), [x1, z1] = q(a, k + 1), [x2, z2] = q(b, k + 1), [x3, z3] = q(b, k), y0 = Y + i * .58, y1 = y0 + .58; F.q(B, [x0, y0, z0], [x1, y0, z1], [x2, y1, z2], [x3, y1, z3], [x0 + x1, 1.2, z0 + z1], i % 2 ? sc : ch); } } F.palla(0, 0, Y + 6.9, .25, p); F.box('metal', -.04, .04, Y + 7.3, Y + 8.9, -.04, .04, [.07, .07, .08]); F.box('metal', -.4, .4, Y + 8.2, Y + 8.28, -.04, .04, [.07, .07, .08]); }

/** Via Ascenzi: il corpo rosa che unisce il palazzo dei Priori (a sinistra, visto dalla piazza) a quello del Podestà, con l'arco sulla strada e un passaggio pedonale per lato.
 *  Estremi del fronte dalla carta regionale; aperture e cornici in proporzione dalla foto Commons «Viterbo rathaus» (Hpschaefer, CC BY-SA 3.0), altezze STIMATE sulla gronda rilevata. */
export const ASCENZI = { a: [-173.8, 65.34], b: [-169.28, 55.92], prof: 4.4, ops: [{ c: -3.65, a: .89, h: 3.3, r: 0 }, { c: .64, a: 2.69, h: 4, r: 2 }, { c: 4.23, a: .485, h: 3.2, r: 0 }] };
{ const { a, b } = ASCENZI, l = Math.hypot(b[0] - a[0], b[1] - a[1]); Object.assign(ASCENZI, { L: l / 2, u: { x: (b[0] - a[0]) / l, z: (b[1] - a[1]) / l }, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 }); ASCENZI.n = { x: -ASCENZI.u.z, z: ASCENZI.u.x };
  const e = [-ASCENZI.L, ...ASCENZI.ops.flatMap(o => [o.c - o.a, o.c + o.a]), ASCENZI.L]; ASCENZI.pile = [0, 2, 4, 6].map(i => [e[i], e[i + 1]]); }
export const suAscenzi = b => b.arco && Math.hypot(b.cx - ASCENZI.x + 1.7, b.cz - ASCENZI.z + 1) < 3;
/** Vero se il punto cade in uno dei quattro piedritti. */
export const pilaAscenzi = (x, z) => { const q = ASCENZI, X = x - q.x, Z = z - q.z; if (X * X + Z * Z > 60) return false; const s = X * q.u.x + Z * q.u.z, d = X * q.n.x + Z * q.n.z; return d < 0 && d > -q.prof && q.pile.some(p => s > p[0] && s < p[1]); };
export function arcoAscenzi(K, H, topY, col, RAPIER) {
  const { L, u, n, ops, prof: D, pile } = ASCENZI, W = V(n.x, 0, n.z), Uu = V(u.x, 0, u.z), P0 = (s, d) => H(ASCENZI.x + u.x * s + n.x * d, ASCENZI.z + u.z * s + n.z * d), g = P0(.64, 0), giu = Math.min(P0(-L, 0), P0(L, 0), P0(-L, -D), P0(L, -D)) - g - .6, F = telaio(K, ASCENZI, Uu, W, g), T = topY - g;
  const B = 'stone', p = TR(1), p2 = TR(1.12), scura = TR(.86), rosa = [.80, .64, .48], attico = [.80, .68, .54];
  F.muro(B, scura, -L, L, giu, 7.6, -D, 0, ops); F.muro('plaster', rosa, -L, L, 7.6, 13.3, -D, 0, [{ c: .87, a: .52, b: 7.95, h: 10.7, r: 0, fill: { m: 'glass', t: VETRO(.5), dep: .3 } }]);
  F.muro('plaster', attico, -L, L, 14.8, T, -D, 0); F.box(B, -L, L, 13.3, 14.8, -D, .1, p);
  for (const [s0, s1] of pile) { F.box(B, s0, s1, 3.75, 4.05, 0, .09, p); F.box(B, s0, s1, 3.75, 4.05, -D - .09, -D, p); }                     // imposta dell'arco
  F.ghiera(ops[1], .55, 0, .05, p, { conci: 15 }); F.box(B, -L, L, 7.42, 7.72, 0, .2, p2); F.box(B, -L, L, 7.42, 7.72, -D - .2, -D, p2); F.cornice(-L, L, 14.45, .4, 0, 0, .32, p2);
  for (const [a, b] of [[-L, -L + .5], [-2.95, -2.2], [3.24, 3.76], [L - .57, L]]) F.box(B, a, b, 7.72, 13.3, 0, .1, p);                    // lesene
  for (const s of [-1, 1]) F.box(B, Math.min(.87 + s * .52, .87 + s * .78), Math.max(.87 + s * .52, .87 + s * .78), 7.72, 10.7, 0, .12, p2); F.cornice(.05, 1.69, 10.7, .3, 0, 0, .18, p2); F.sagoma(-.05, 1.79, 11, q => .5 * Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2)), 0, .22, p2);
  F.box(B, .84, .9, 7.95, 10.7, -.28, -.2, p); F.cornice(-L, L, T - .1, .3, 0, 0, .3, p); F.q('coppi', [-L, T + .2, .35], [L, T + .2, .35], [L, T + .75, -D], [-L, T + .75, -D], [0, 1, .15], [1, .95, .92]);
  if (!col) return; const rot = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(-u.z, u.x)), C = (s0, s1, y0, y1) => { const s = (s0 + s1) / 2; col(RAPIER.ColliderDesc.cuboid((s1 - s0) / 2, (y1 - y0) / 2, D / 2).setTranslation(ASCENZI.x + u.x * s - n.x * D / 2, g + (y0 + y1) / 2, ASCENZI.z + u.z * s - n.z * D / 2).setRotation(rot)); };
  for (const [a, b] of pile) C(a, b, giu, 6); C(-L, L, 6, T);
}
