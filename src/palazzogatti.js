// Palazzo Gatti e via Cardinal La Fontaine.
// Impronta e altezza: carta regionale e OSM. Forme: fotografie aperte di Ben Skála/Benfoto (CC BY-SA 3.0) e Sailko (CC BY 3.0) su Wikimedia Commons, più le immagini fornite da chi conosce il posto, usate solo come riferimento a occhio.
// STIMATI: quote delle cornici, luci delle finestre, posizione degli arredi lungo la via.
import * as THREE from 'three';
import { telaio, TR } from './archi.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), B = 'stone', C1 = 6.3, C2 = 10.9, M = TR(.80, 1, .975, .92), SC = TR(.60), CH = TR(.98), FERRO = [.07, .065, .06];
const VETRO = [.42, .6, 1];
const SPIGOLI = { O: [-11.6, 376.9], E: [-2.1, 383.6], N: [-8.7, 371.4], S: [6, 372.6] };
const qui = (P, p) => Math.hypot(P.x - p[0], P.z - p[1]) < .5;

/** Corona rovinata: conci mancanti a gradoni, più alta agli spigoli. */
const corona = (F, L, T, D, seme) => { const f = q => { const i = Math.floor(q * 13) + seme; return .12 + .75 * Math.abs(Math.sin(i * 2.39)) * (.35 + .65 * Math.abs(2 * q - 1)); }, n = 13; for (let i = 0; i < n; i++) { const a = -L + 2 * L * i / n, b = -L + 2 * L * (i + 1) / n; F.box(B, a, b, T - .02, T + f((i + .5) / n), D, 0, i % 3 ? M : TR(.72)); } };
/** Marcapiano con la fila di dentelli sotto. */
const marcapiano = (F, L, y) => { F.box(B, -L - .1, L + .1, y, y + .2, 0, .2, SC); F.box(B, -L - .05, L + .05, y - .07, y, 0, .12, SC); const n = Math.round(2 * L / .36); for (let i = 0; i < n; i++) { const s = -L + 2 * L * (i + .5) / n; F.box(B, s - .075, s + .075, y - .25, y - .06, 0, .13, SC); } };
/** Bifora gotica: arco a tutto sesto molto modanato, due luci trilobate, traforo e colonnina. */
const bifora = o => ({ ...o, fill: { m: 'glass', t: VETRO, dep: .42 } });
function traforo(F, o) {
  const { c, a, b, h } = o; F.ghiera(o, .16, 0, .06, CH, { conci: 15 }); F.ghiera({ ...o, a: a + .16, r: a + .16 }, .17, 0, .15, TR(.88), { conci: 17 }); F.ghiera({ ...o, a: a + .33, r: a + .33 }, .09, 0, .21, SC, { conci: 17 });
  for (const s of [-1, 1]) { const x = c + s * (a + .02), A = Math.min(x, x + s * .95), Z = Math.max(x, x + s * .95); F.box(B, Math.min(x, x + s * .15), Math.max(x, x + s * .15), b, h, 0, .05, CH); F.box(B, A, Z, h - .14, h, 0, .15, SC); F.palla(x + s * .95, .1, h - .16, .1, SC, { kd: .8 }); F.palla(x - s * .02, .0, h - .12, .11, CH, { kd: .9 }); }
  F.box(B, c - a - .2, c + a + .2, b - .16, b, 0, .16, CH); F.colonna(c, -.2, b, h, .06, CH); F.box('wood', c - a, c + a, b + (h - b) * .62, b + (h - b) * .62 + .05, -.38, -.33, [.16, .10, .06]);
  const r = a / 2, d = -.18; for (const s of [-1, 1]) { F.anello(c + s * r, h, d - .05, r - .1, r, .1, CH, 1, 18); F.anello(c + s * r, h + .02, d - .04, r * .32, r * .44, .08, CH, 1, 12); }
  F.anello(c, h + a * .58, d - .05, a * .22, a * .33, .1, CH, 1, 14); for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2 + .785; F.anello(c + Math.cos(g) * a * .11, h + a * .58 + Math.sin(g) * a * .11, d - .03, a * .06, a * .115, .06, CH, 1, 8); }
}
/** Arco acuto: a = mezza luce, h = imposta. Fascia di conci chiari e cancello a maglia quadrata; il vano buio sta dietro. */
function ogiva(F, c, a, b, h, cancello = true) {
  const n = 9, p = (k, s, g = 0) => { const f = k / n, t = Math.acos(1 - f * .5), R = 2 * a; return [c + s * (a - R * (1 - Math.cos(t)) + g * Math.cos(t)), h + (R + g) * Math.sin(t) * .92]; };
  F.box('metal', c - a, c + a, b, h, .004, .012, [.02, .018, .016]); for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const A = p(k, s), C = p(k + 1, s), D = p(k + 1, s, .30), E = p(k, s, .30), t = TR(k % 2 ? .92 : 1.04); F.q('metal', [c, h, .012], [...A, .012], [...C, .012], [c, C[1], .012], [0, 0, 1], [.02, .018, .016]); F.q(B, [...A, .06], [...C, .06], [...D, .06], [...E, .06], [0, 0, 1], t); F.q(B, [...E, 0], [...D, 0], [...D, .06], [...E, .06], [s, .4, 0], t); F.q(B, [...A, 0], [...C, 0], [...C, .06], [...A, .06], [-s, -.4, 0], t); }
  for (let y = b, i = 0; y < h - .05; y += .42, i++) for (const s of [-1, 1]) { const w = i % 2 ? .34 : .24; F.box(B, Math.min(c + s * a, c + s * (a + w)), Math.max(c + s * a, c + s * (a + w)), y + .01, Math.min(h, y + .42) - .01, 0, .055, TR(i % 2 ? .95 : .86)); }
  if (cancello) grata(F, c - a, c + a, b + .05, h + .1); }
const grata = (F, s0, s1, y0, y1) => { const nx = Math.max(3, Math.round((s1 - s0) / .14)), ny = Math.round((y1 - y0) / .14); for (let i = 0; i <= nx; i++) { const s = s0 + (s1 - s0) * i / nx; F.box('metal', s - .018, s + .018, y0, y1, .03, .045, FERRO); } for (let i = 0; i <= ny; i++) { const y = y0 + (y1 - y0) * i / ny; F.box('metal', s0, s1, y - .018, y + .018, .045, .058, FERRO); } };

/** I tre lati liberi del palazzo. Rende true se il lato è suo. */
export function latoGatti(K, b, A, Q, n, y0, H) {
  if (b.t.name !== 'Palazzo Gatti') return false; const l = A.distanceTo(Q), via = qui(A, SPIGOLI.O) || qui(Q, SPIGOLI.O), est = qui(A, SPIGOLI.E) || qui(Q, SPIGOLI.E), nord = qui(A, SPIGOLI.N) || qui(Q, SPIGOLI.N); if (l < 5) return false;
  const c = A.clone().add(Q).multiplyScalar(.5), g = Math.max(H(A.x, A.z), H(Q.x, Q.z), H(c.x, c.z)) - .05, F = telaio(K, c, V(n.z, 0, -n.x), n, g), L = l / 2, T = b.topY - g, giu = y0 - g, D = -.5;
  if (via && est) { // sulla via: due bifore per piano, stemmi, due portali
    const w = [-2.35, 1.35], O = [...w.map(c => bifora({ c, a: .84, b: C1 + .95, h: C1 + 2.35 })), ...w.map(c => bifora({ c, a: .80, b: C2 + .75, h: C2 + 2.1 }))];
    F.muro(B, M, -L, L, giu, C1, D, 0, [{ c: -.9, a: .2, b: 3.9, h: 4.8, r: 0, fill: { m: 'glass', t: VETRO, dep: .4 } }]); F.muro(B, M, -L, L, C1, C2, D, 0, O.slice(0, 2)); F.muro(B, M, -L, L, C2, T, D, 0, O.slice(2)); O.forEach(o => traforo(F, o));
    ogiva(F, -3.6, .62, giu, 2.35); ogiva(F, 1.0, .78, giu, 2.5); for (const x of w) for (const s of [-.24, .24]) { F.box(B, x + s - .22, x + s + .22, C2 - 1.0, C2 - .42, 0, .05, CH); F.box(B, x + s - .15, x + s + .15, C2 - .92, C2 - .5, .05, .09, TR(.8)); }
  } else if (via && nord) { // nel rientro, verso la fontanella: una bifora per piano
    const O = [bifora({ c: .1, a: .80, b: C1 + .95, h: C1 + 2.3 }), bifora({ c: .1, a: .76, b: C2 + .75, h: C2 + 2.05 })]; F.muro(B, M, -L, L, giu, C1, D, 0, [{ c: .15, a: .36, b: 3.35, h: 5.0, r: 0, fill: { m: 'glass', t: [.5, .55, .55], dep: .12 } }]); F.muro(B, M, -L, L, C1, C2, D, 0, [O[0]]); F.muro(B, M, -L, L, C2, T, D, 0, [O[1]]); O.forEach(o => traforo(F, o));
    F.box(B, -.36, .66, 5.0, 5.28, 0, .06, SC); ogiva(F, -1.75, .60, giu, 2.05);
  } else if (est) { // verso la piazzetta: finestre ad arco ribassato, porta in cima alla scala
    const V1 = (c, b, h) => ({ c, a: .62, b, h, r: .22, fill: { m: 'glass', t: VETRO, dep: .3 } }), O1 = [V1(-3.1, C1 + .5, C1 + 1.9), V1(3.9, C1 - .3, C1 + 1.0)], O2 = [V1(-2.9, C2 + .6, C2 + 1.9), V1(4.4, C2 + .2, C2 + 1.5)];
    F.muro(B, M, -L, L, giu, C1 - .5, D, 0); F.muro(B, M, -L, L, C1 - .5, C2, D, 0, [{ c: 1.9, a: .48, b: C1 - .5, h: C1 + 1.4, r: 0, fill: { m: 'door', t: [.13, .09, .06], dep: .3 } }, ...O1]); F.muro(B, M, -L, L, C2, T, D, 0, O2); for (const o of [...O1, ...O2]) F.ghiera(o, .2, 0, .035, CH, { conci: 9 });
  } else return false;
  if (!est || via) marcapiano(F, L, C1); else { F.box(B, -L - .1, 1.2, C1, C1 + .2, 0, .2, SC); F.box(B, 2.6, L + .1, C1, C1 + .2, 0, .2, SC); } marcapiano(F, L, C2); corona(F, L, T, D, via ? est ? 2 : 6 : 9);
  for (const s of [-1, 1]) for (let y = 0, i = 0; y < T - .4; y += .46, i++) F.box(B, s < 0 ? -L - .012 : L - (i % 2 ? .62 : .40), s < 0 ? -L + (i % 2 ? .62 : .40) : L + .012, y, y + .44, 0, .022, TR(i % 3 ? .88 : .98)); return true; }

/** Scala esterna in pietra, fontanella, tabella, cancello, targa: una volta sola, con i loro solidi. */
export function arrediGatti(K, H, col, RAPIER, solido) {
  const lato = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = V((b[0] - a[0]) / l, 0, (b[1] - a[1]) / l), n = V(-u.z, 0, u.x), c = { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 }, g = Math.max(H(...a), H(...b), H(c.x, c.z)) - .05; return [telaio(K, c, u, n, g, col, RAPIER), l / 2, c, u, n, g]; };
  { const [F, L, c, u, n, g] = lato(SPIGOLI.E, SPIGOLI.S), s0 = -L + .35, s1 = 1.25, Z = C1 - .55, N = 32, w = 1.25, yb = H(c.x + u.x * s0 + n.x * .6, c.z + u.z * s0 + n.z * .6) - g; // scala: 32 alzate, reale e solo pedonale
    for (let i = 0; i < N; i++) { const a = s0 + (s1 - s0) * i / N, b = s0 + (s1 - s0) * (i + 1) / N, y = yb + (Z - yb) * (i + 1) / N; F.box(B, a, b + .03, yb - 1, y, .02, w, i % 2 ? TR(.92) : TR(.86)); } F.box(B, s1, 2.7, yb - 1, Z + .01, .02, w, TR(.9));
    const a = V(c.x + u.x * s0 + n.x * w / 2, 0, c.z + u.z * s0 + n.z * w / 2), R = s1 - s0, h = Z - yb, q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u.clone().multiplyScalar(R).setY(h).normalize(), V(0, 0, 0).crossVectors(n, u.clone().multiplyScalar(R).setY(h).normalize()), n)), le = Math.hypot(R, h);
    const up = V(0, 0, 0).crossVectors(n, u.clone().multiplyScalar(R).setY(h).normalize()), sg = up.y < 0 ? -1 : 1, m = V(a.x + u.x * R / 2, g + yb + h / 2, a.z + u.z * R / 2).addScaledVector(up, -.15 * sg); if (col) { if (sg < 0) q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u.clone().multiplyScalar(R).setY(h).normalize(), up.clone().negate(), n.clone().negate())); col(RAPIER.ColliderDesc.cuboid(le / 2, .15, w / 2).setTranslation(m.x, m.y, m.z).setRotation(q)); F.solido(s1, 2.7, yb - 1, Z, .02, w); }
    for (let i = 0; i <= 8; i++) { const f = i / 8, s = s0 + (s1 - s0) * f; F.box('metal', s - .015, s + .015, yb + h * f, yb + h * f + .95, w - .08, w - .05, [.45, .46, .47]); } for (let i = 0; i < 16; i++) { const f = i / 16, f1 = (i + 1) / 16; F.q('metal', [s0 + R * f, yb + h * f + .92, w - .05], [s0 + R * f1, yb + h * f1 + .92, w - .05], [s0 + R * f1, yb + h * f1 + .97, w - .05], [s0 + R * f, yb + h * f + .97, w - .05], [0, 0, 1], [.5, .51, .52]); } F.box('metal', s1, 2.7, Z + .92, Z + .97, w - .08, w - .04, [.5, .51, .52]); }
  { const [F, L] = lato(SPIGOLI.N, SPIGOLI.O), P = TR(.95), y0 = .05; // fontanella in nicchia con mascherone e vasca
    const c = .72, a = .62; F.box('metal', c - a, c + a, .0, 1.5, .004, .010, [.09, .085, .075]); F.disco('metal', c, 1.5, .01, a, [.09, .085, .075]); F.ghiera({ c, a, h: 1.5, r: a }, .24, 0, .08, TR(.82), { conci: 9 }); for (const s of [-1, 1]) F.box(B, Math.min(c + s * a, c + s * (a + .2)), Math.max(c + s * a, c + s * (a + .2)), 0, 1.5, 0, .07, TR(.84));
    F.box(B, c - .32, c + .32, .5, 1.25, .01, .10, TR(1.35)); F.box(B, c - .38, c + .38, 1.22, 1.32, .01, .16, TR(1.4)); F.palla(c, .12, 1.0, .11, TR(1.35), { kd: .7 }); F.box('metal', c - .012, c + .012, 1.05, 1.07, .16, .26, [.3, .26, .2]); F.box(B, c - .19, c + .19, 1.52, 1.80, .01, .035, TR(1.25));
    F.tornio(c, .34, y0 - .1, [[.50, 0], [.52, .62], [.58, .66], [.58, .78], [.46, .78], [.44, .60], [0, .60]], P, { n: 22, ks: 1.1, kd: .82 }); F.tornio(c, .34, y0 + .53, [[.44, 0], [0, .002]], [.05, .10, .06], { n: 18, m: 'metal', ks: 1.1, kd: .8 }); F.solido(c - .6, c + .6, 0, .75, 0, .78);
    const t = L - .75; F.box('metal', t - .035, t + .035, 0, .85, .32, .38, [.22, .22, .23]); F.box('metal', t - .42, t + .42, .80, 2.05, .32, .38, [.16, .17, .18]); F.box('plaster', t - .37, t + .37, 1.16, 2.0, .38, .385, [.80, .77, .66]); F.box('plaster', t - .37, t + .37, .85, 1.08, .38, .385, [.80, .77, .66]); for (let i = 0; i < 9; i++) F.box('plaster', t - .30, t + (i % 3 === 2 ? .05 : .30), 1.24 + i * .062, 1.262 + i * .062, .385, .387, [.38, .36, .32]); F.box('plaster', t - .2, t + .2, 1.86, 1.91, .385, .388, [.25, .24, .22]); F.box(B, t - .25, t + .15, .45, .8, 0, .02, TR(.7, 1.1, .85, .75)); F.solido(t - .1, t + .1, 0, 1, .3, .4); }
  const vaso = (x, z, r, h) => { const F = telaio(K, { x, z }, V(1, 0, 0), V(0, 0, 1), H(x, z) - .02); F.tornio(0, 0, 0, [[r * .68, 0], [r, h * .86], [r * 1.12, h * .87], [r * 1.12, h], [r * .92, h], [r * .88, h * .9], [0, h * .88]], [.46, .24, .15], { m: 'plaster', n: 14 }); }; for (const [x, z, r, h] of VASI) vaso(x, z, r, h);
  // lungo la via, a distanza dal palazzo e sul lato letti dalle immagini: edicola votiva, lanterna, cestino
  for (const { d, k, che } of LUNGO) { const p = parete(d, k, solido); if (!p) continue; const F = telaio(K, p, V(p.nz, 0, -p.nx), V(p.nx, 0, p.nz), H(p.x + p.nx * .3, p.z + p.nz * .3), col, RAPIER);
    if (che === 'edicola') { const G = [.80, .77, .70]; F.box('plaster', -.34, .34, 2.45, 2.55, 0, .22, G); F.box('plaster', -.30, .30, 2.55, 3.45, 0, .05, G); for (const s of [-1, 1]) F.box('plaster', Math.min(s * .30, s * .22), Math.max(s * .30, s * .22), 2.55, 3.3, .05, .16, G); F.ghiera({ c: 0, a: .22, h: 3.12, r: .22 }, .09, .05, .11, G, { m: 'plaster', conci: 9 }); F.sagoma(-.38, .38, 3.44, q => .22 * (1 - Math.abs(2 * q - 1)) + .03, 0, .2, G, 8, 'plaster'); F.box('plaster', -.10, .10, 2.62, 3.05, .05, .09, [.32, .40, .55]); F.palla(0, .09, 3.03, .06, [.72, .55, .42], { m: 'plaster' }); F.box('coppi', -.42, .42, 3.68, 3.72, 0, .26, [.9, .8, .75]); }
    else if (che === 'lanterna') { F.box('metal', -.015, .015, 3.9, 3.93, 0, .62, FERRO); F.box('metal', -.015, .015, 3.55, 3.93, 0, .02, FERRO); F.box('metal', -.03, .03, 3.72, 3.9, .57, .63, FERRO); for (const [a, b, r] of [[3.28, 3.32, .10], [3.62, 3.70, .17], [3.70, 3.74, .08]]) F.box('metal', -r, r, a, b, .6 - r, .6 + r, FERRO); F.box('glass', -.12, .12, 3.32, 3.62, .48, .72, [.9, .8, .5]); }
    else if (che === 'cestino') { F.box('metal', -.03, .03, 0, 2.9, .17, .23, [.30, .31, .32]); F.tornio(0, .42, .55, [[.13, 0], [.17, .62], [.18, .66], [.15, .66], [.13, .5], [0, .5]], [.05, .055, .06], { m: 'metal', n: 14 }); F.solido(-.18, .18, 0, 1.2, .1, .6); } }
}
/** Vasi nel rientro accanto alla fontanella: x, z, raggio, altezza. */
const VASI = [[-9.75, 369.95, .27, .42], [-11.05, 372.4, .25, .38], [-11.95, 374.0, .30, .30]];
/** Piante: x, z, altezza da terra, specie (giardini.js), misura, slancio. In cima al palazzo olivi, cipressi e cespugli nati fra i conci; giù i vasi. */
export const piante = H => { const T = 21.2, o = VASI.map(([x, z, r, h], i) => [x, z, H(x, z) + h - .05, 4, i === 2 ? .52 : .46, i === 2 ? 1 : 1.35]); for (const [x, z, k, s, h] of [[-2.7, 382.4, 3, 1.15, 1.1], [-1.7, 381.6, 4, .75, .9], [-.6, 380.0, 4, .5, 1.1], [-4.4, 381.2, 4, .6, .8], [-6.1, 380.0, 1, .62, .7], [-8.6, 378.4, 3, .8, .9], [-10.6, 376.6, 4, .55, .9], [2.6, 376.4, 3, .7, 1], [4.6, 373.8, 3, .85, 1]]) o.push([x, z, T - .1, k, s, h]); return o; };
/** Via Cardinal La Fontaine andando via dal palazzo verso ovest: d metri dal palazzo, k = -1 lato sinistro guardando il palazzo, 1 destro. Distanze lette in prospettiva: STIMATE a ±3 m. */
const LUNGO = [{ d: 82, k: -1, che: 'edicola' }, { d: 76, k: 1, che: 'cestino' }, { d: 58, k: 1, che: 'lanterna' }], LINEA = { p: null };
export const lineaVia = p => { LINEA.p = p; };
function parete(d, k, solido) { const P = LINEA.p; if (!P) return null; let r = d; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (r > l) { r -= l; continue; } const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], x = a[0] + u[0] * r, z = a[1] + u[1] * r, n = [u[1] * k, -u[0] * k]; for (let q = 1.2; q < 7; q += .05) if (solido(x + n[0] * q, z + n[1] * q)) return { x: x + n[0] * (q - .03), z: z + n[1] * (q - .03), nx: -n[0], nz: -n[1] }; return null; } return null; }
