// Piazza del Gesù: facciata di San Silvestro, fontana a tre conche e prugni a foglia rossa.
// Impronte: carta regionale. Forme e proporzioni: fotografie di Daderot (2019, pubblico dominio) su Wikimedia Commons; altezze STIMATE sulla gronda rilevata. Alberi: ortofoto 2023.
import * as THREE from 'three';
import { telaio, TR } from './archi.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), B = 'stone', FERRO = [.05, .05, .055];
export const FONTANA = { x: -260.7, z: 213.2 };
export const PRUGNI = [[-266.5, 197.5], [-260.5, 199.8], [-250.5, 203.5], [-243.5, 207], [-240, 217], [-243.5, 228.5]].map(p => [...p, 'prugno']);
/** Contorno del lastricato a grandi lastre di peperino. */
export const LASTRE = [[-290, 198], [-272, 189], [-236, 205], [-229, 214], [-236, 233], [-250, 238], [-262, 230], [-291, 222]];
export const inPiazzaGesu = (x, z) => Math.hypot(x - FONTANA.x, z - FONTANA.z) < 9.5;
export const suFontanaGesu = (x, z) => Math.hypot(x - FONTANA.x, z - FONTANA.z) < 3.4;

export function sanSilvestro(K, A, Q, n, H, top) {
  const c = A.clone().add(Q).multiplyScalar(.5), l = A.distanceTo(Q); if (n.x < .85 || l < 10 || Math.hypot(c.x + 288.4, c.z - 210.7) > 3) return false;
  const g = H(c.x + 1, c.z), F = telaio(K, c, V(n.z, 0, -n.x), n, g), L = l / 2, T = Math.max(8.2, top - g + .5), D = -.55, p = TR(1.1), p2 = TR(1.2), M = [1, .985, .95], sale = 1.75, M1 = 1.95;
  const porta = { c: 0, a: .95, b: -.1, h: 3.5, r: 0, fill: { m: 'door', t: [.14, .085, .055], dep: .4 } };
  F.muro(B, M, -L, L, -4, 4.55, D, 0, [porta]); F.muro(B, M, -L, L, 4.55, T, D, 0, [{ c: 0, a: .34, b: 5.7, h: 7.6, r: .34, fill: { m: 'glass', t: [.3, .4, 1], dep: .35 } }]);
  F.box(B, -1.35, 1.35, 3.5, 3.85, 0, .1, p2); F.ghiera({ c: 0, a: 1.0, h: 3.85, r: .95 }, .24, 0, .12, p, { conci: 11 });                      // architrave e lunetta dipinta
  F.sagoma(-.98, .98, 3.86, q => .92 * Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2)), 0, .03, [.42, .33, .27], 12, 'plaster'); F.ghiera({ c: 0, a: .34, h: 7.6 }, .16, 0, .05, p, { conci: 9 });
  for (const s of [-1, 1]) { const a = s < 0 ? -L : M1, b = s < 0 ? -M1 : L, f = q => sale * (s < 0 ? q : 1 - q) + .02; F.sagoma(a, b, T, f, D, 0, M, 4); F.sagoma(a, b, T - .02, q => f(q) + .16, D - .1, .14, p, 4); F.box(B, s * 3.5 - .3, s * 3.5 + .3, T + sale * .74, T + sale * .74 + .5, -.45, .02, p2); }   // spioventi e i due leoncini, solo in massa
  F.box(B, -M1, M1, T, T + 1.95, D, 0, M); F.muro(B, M, -M1, M1, T + 1.95, T + 4.4, D, 0, [{ c: 0, a: .92, b: T + 1.95, h: T + 2.95, r: .92 }]); F.ghiera({ c: 0, a: .92, h: T + 2.95 }, .2, 0, .06, p2, { conci: 11 });
  F.box(B, -M1 - .1, M1 + .1, T + 2.75, T + 2.93, D - .06, .08, p); F.sagoma(-M1 - .22, M1 + .22, T + 4.4, q => .85 * (1 - Math.abs(2 * q - 1)), D - .14, .16, p, 8);
  for (const [x, r] of [[-.45, .2], [.45, .2], [0, .26]]) { F.tornio(x, -.27, T + 2.55 + (x ? 0 : .35), [[r * 1.1, 0], [r * .8, r * .4], [r * .6, r * 1.3], [0, r * 1.6]], [.16, .12, .07], { n: 10, m: 'metal' }); F.box('metal', x - .015, x + .015, T + 2.85 + (x ? 0 : .4), T + 3.7, -.285, -.255, FERRO); }
  F.box('metal', -.025, .025, T + 5.2, T + 6, -.3, -.25, FERRO); F.box('metal', -.2, .2, T + 5.62, T + 5.67, -.3, -.25, FERRO); F.box(B, -4.3, -3.3, 2, 2.6, 0, .04, [2.9, 2.85, 2.75]); F.box(B, -1.5, 1.5, -.5, .14, 0, .5, p);
  return true; }

export function fontanaGesu(K, H, col, RAPIER) { const { x, z } = FONTANA, g = H(x, z), F = telaio(K, { x, z }, V(1, 0, 0), V(0, 0, 1), g), P = TR(1.02), G = TR(1.45, 1, 1, 1), S = TR(.66), n = 32;
  F.tornio(0, 0, 0, [[4.7, -.6], [4.7, .1], [3.95, .12], [3.95, .32], [3.35, .33], [3.35, .55], [2.85, .56]], P, { n });
  F.tornio(0, 0, .55, [[2.8, 0], [2.8, .14], [2.68, .2], [2.68, .98], [2.8, 1.04], [2.8, 1.2], [2.45, 1.2], [2.45, .5], [0, .5]], P, { n }); F.tornio(0, 0, 1.56, [[2.46, 0], [0, .002]], [.05, .075, .075], { n, m: 'metal' });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; F.colonna(.3 * Math.cos(a), .3 * Math.sin(a), 1.7, 3.35, .105, G); } F.tornio(0, 0, 1.4, [[.62, 0], [.62, .22], [.5, .3]], G, { n: 16 }); F.tornio(0, 0, 3.2, [[.34, 0], [.55, .2], [.6, .3], [.4, .34]], G, { n: 16 });
  F.tornio(0, 0, 3.5, [[.4, 0], [.85, .14], [1.3, .42], [1.42, .56], [1.42, .68], [1.28, .68], [1.1, .5], [0, .45]], G, { n: 32 }); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, G1 = telaio(K, { x, z }, V(Math.cos(a), 0, -Math.sin(a)), V(Math.sin(a), 0, Math.cos(a)), g + 3.5); G1.q(B, [-.05, .16, .9], [.05, .16, .9], [.06, .46, 1.36], [-.06, .46, 1.36], [0, -.4, 1], TR(1.62)); }
  F.tornio(0, 0, 3.95, [[.42, 0], [.34, .3], [.44, .5], [.42, .95], [.2, 1.1], [.16, 1.5], [.34, 1.62], [.68, 1.78], [.72, 1.9], [.6, 1.9], [0, 1.82]], S, { n: 20 }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; F.palla(.45 * Math.cos(a), .45 * Math.sin(a), 4.5, .13, S); }
  F.tornio(0, 0, 5.8, [[.12, 0], [.2, .12], [.22, .3], [.14, .48], [0, .6]], S, { n: 12 });
  col(RAPIER.ColliderDesc.cylinder(.9, 2.8).setTranslation(x, g + .9, z)); col(RAPIER.ColliderDesc.cylinder(.3, 3.7).setTranslation(x, g, z)); }
