// Piazza dei Caduti (il «Sacrario») e via Marconi: ciò che la carta regionale non riporta.
// Posizioni e larghezze misurate sull'ortofoto 2023; alzati STIMATI. Santa Maria della Peste: tempietto ottagonale dei primi del Cinquecento, oggi sacrario dei caduti.
import * as THREE from 'three';
import { telaio, TR } from './archi.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEMPIO = { x: -215.3, z: -145.6, r: 5.3 }, ALA = { x: -238, z: -94.5, r: 5.6 };
const ASSE = [[44.7, -301.9], [-6.15, -258.9], [-81.95, -195.25], [-122.8, -161.9], [-151.5, -138.1]];
/** I tronchi stanno sul ciglio a monte: almeno 2,6 m dall'asse rilevato (l'ortofoto sposta un poco le chiome). */
const scosta = ([x, z]) => { let m = [9e9]; for (let i = 1; i < ASSE.length; i++) { const [a, b] = ASSE[i - 1], u = ASSE[i][0] - a, w = ASSE[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * w) / (u * u + w * w))), dx = x - a - u * t, dz = z - b - w * t, d = Math.hypot(dx, dz); if (d < m[0]) m = [d, dx, dz]; } const k = Math.max(0, 2.6 - m[0]) / m[0]; return [x + m[1] * k, z + m[2] * k]; };
/** Alberi letti uno per uno sull'ortofoto: filare di via Marconi (latifoglie potate) e pini domestici del Sacrario. Terzo campo: specie. */
export const ALBERI = [...[[-106.8, -177.5], [-99.8, -183.7], [-92.7, -190], [-84.3, -196.2], [-75.2, -203.7], [-67.7, -209], [-60.5, -216.7], [-53.2, -223.3], [-46.8, -227.3], [-37.7, -235.3], [-20.5, -251.2], [-14.7, -257.3], [-2.2, -264.5]].map(p => [...scosta(p), 'viale']),
  ...[[-254, -86], [-246, -83], [-250, -77], [-238, -75], [-231, -68], [-224, -66], [-228, -60], [-236, -64]].map(p => [...p, 'pino'])];
const PINI = [-262, -100, -214, -52];
/** Zone dove gli alberi sono contati uno per uno: niente chiome generiche sopra. */
export const rilevato = (x, z) => inMorte(x, z) || ALBERI.some(a => Math.hypot(a[0] - x, a[1] - z) < 4.5);
/** Sostituisce gli alberi generici della zona con quelli rilevati. */
import { TIGLI, inMorte } from './piazzamorte.js';
import { PRUGNI } from './piazzagesu.js';
export const alberiVeri = l => [...l.filter(([x, z]) => !inMorte(x, z) && !(x > PINI[0] && x < PINI[2] && z > PINI[1] && z < PINI[3]) && !ALBERI.some(a => Math.hypot(a[0] - x, a[1] - z) < 4)), ...ALBERI, ...PRUGNI, ...TIGLI];
export const suSacrario = (x, z) => Math.hypot(x - TEMPIO.x, z - TEMPIO.z) < TEMPIO.r + .1 || Math.hypot(x - ALA.x, z - ALA.z) < 3.9;
/** Fasce bianche nel lastrico del largo: quadrato con le diagonali (centro e lati dall'ortofoto). */
export const FASCE_LARGO = (() => { const a = [-175, -104.8], b = [-166.2, -95.7], c = [-175.6, -86.6], d = [-184.3, -95.7], o = [-175.2, -95.7]; return [[a, b], [b, c], [c, d], [d, a], [a, o], [o, c], [d, o], [o, b]]; })();

function tempietto(K, H, col, RAPIER) {
  const { x, z, r } = TEMPIO, g = H(x, z), T = 6.6, ap = r * Math.cos(Math.PI / 8), L = r * Math.sin(Math.PI / 8), p = TR(1.05), p2 = TR(1.18), M = [1, .98, .94];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, w = V(Math.sin(a), 0, Math.cos(a)), u = V(w.z, 0, -w.x), F = telaio(K, { x: x + w.x * ap, z: z + w.z * ap }, u, w, g), porta = i === 0 || i === 2, o = porta ? { c: 0, a: .72, b: -.1, h: 2.75, r: 0, fill: { m: 'door', t: [.13, .09, .06], dep: .32 } } : { c: 0, a: .42, b: 3.4, h: 4.7, r: .42, fill: { m: 'glass', t: [.4, .6, 1], dep: .3 } };
    F.muro('stone', M, -L, L, -1.5, T, -.5, 0, [o]); F.box('stone', -L - .02, L + .02, -1.5, .45, 0, .12, p); for (const s of [-1, 1]) F.box('stone', s < 0 ? -L : L - .34, s < 0 ? -L + .34 : L, .45, T - .6, 0, .09, p);
    if (porta) { for (const s of [-1, 1]) F.box('stone', s < 0 ? -1.0 : .72, s < 0 ? -.72 : 1.0, 0, 2.75, 0, .1, p2); F.cornice(-1.1, 1.1, 2.75, .42, 0, 0, .2, p2); F.sagoma(-1.15, 1.15, 3.17, q => .55 * (1 - Math.abs(2 * q - 1)), 0, .16, p2); F.box('stone', -1.1, 1.1, -.3, .02, .1, .5, p); } else F.ghiera(o, .16, 0, .05, p2, { conci: 9 });
    F.cornice(-L - .1, L + .1, T - .6, .6, 0, 0, .42, p);
    // falda di coppi e lanterna
    const R0 = r + .55, R1 = .95, c = (R, k) => [R * Math.sin(a + k * Math.PI / 8), R * Math.cos(a + k * Math.PI / 8)], [ax, az] = c(R0, -1), [bx, bz] = c(R0, 1), [cx, cz] = c(R1, 1), [dx, dz] = c(R1, -1), y0 = g + T, y1 = g + T + 2.5; K.quad('coppi', V(x + ax, y0, z + az), V(x + bx, y0, z + bz), V(x + cx, y1, z + cz), V(x + dx, y1, z + dz), V(w.x * .45, .9, w.z * .45).normalize(), [.98, .93, .88]);
    const G = telaio(K, { x: x + w.x * .8, z: z + w.z * .8 }, u, w, y1 - .1), l = .8 * Math.tan(Math.PI / 8); G.muro('stone', p, -l, l, 0, 1.25, -.15, 0, [{ c: 0, a: .15, b: .3, h: .9, r: .15, fill: { m: 'glass', t: [.5, .4, 1], dep: .08 } }]); G.box('stone', -l - .06, l + .06, 1.25, 1.38, -.1, .12, p2);
    const y2 = y1 + 1.28, q = R => [R * Math.sin(a - Math.PI / 8), R * Math.cos(a - Math.PI / 8), R * Math.sin(a + Math.PI / 8), R * Math.cos(a + Math.PI / 8)], e = q(1.02); K.quad('coppi', V(x + e[0], y2, z + e[1]), V(x + e[2], y2, z + e[3]), V(x, y2 + .75, z), V(x, y2 + .75, z), V(w.x * .6, .8, w.z * .6).normalize(), [.95, .9, .86]); }
  K.box('metal', V(x, g + T + 5.1, z), V(1, 0, 0), V(0, 0, 1), .03, .6, .03, [.06, .06, .065]); K.box('metal', V(x, g + T + 5.3, z), V(1, 0, 0), V(0, 0, 1), .25, .03, .03, [.06, .06, .065]);
  col(RAPIER.ColliderDesc.cylinder(4, r).setTranslation(x, g + 3, z)); }

function ala(K, H, col, RAPIER) { // fontana ai paracadutisti: gradoni, vasca, basamento e ala di bronzo
  const { x, z } = ALA, g = Math.min(...[0, 1, 2, 3].map(i => H(x + 5 * Math.cos(i * 1.57), z + 5 * Math.sin(i * 1.57)))), gx = Math.max(...[0, 1, 2, 3].map(i => H(x + 5 * Math.cos(i * 1.57), z + 5 * Math.sin(i * 1.57)))), F = telaio(K, { x, z }, V(.89, 0, -.46), V(.46, 0, .89), gx), P = TR(.92), S = TR(.72), n = 28;
  const giu = g - gx - .5; F.tornio(0, 0, 0, [[5.6, giu], [5.6, .1], [5.0, .1], [5.0, .26], [4.4, .26], [4.4, .42], [3.8, .42], [3.8, 1.05], [3.4, 1.05], [3.4, .72], [0, .72]], P, { n }); F.disco('metal', 0, .8, 0, 0, [.05, .07, .07]);
  F.tornio(0, 0, .8, [[3.4, 0], [0, .001]], [.045, .06, .06], { n, m: 'metal' });
  F.box('stone', -1.5, 1.1, .4, 2.5, -.75, .75, S); F.box('stone', -1.65, 1.25, 2.5, 2.68, -.9, .9, P);
  const B = [.20, .27, .24]; for (let i = 0; i < 9; i++) { const f = i / 8, s0 = -1.05 + f * 1.55, h = 5.2 - Math.abs(f - .3) * 3.6, inc = -.35 + f * .5, la = .2, d = .04 * (i % 2 ? 1 : -1); let y = 2.65, s = s0; for (let k = 0; k < 5; k++) { const y1 = 2.65 + h * (k + 1) / 5, s1 = s0 + inc * ((k + 1) / 5) ** 2 * 1.6, w0 = la * (1 - k * .13), w1 = la * (1 - (k + 1) * .17), t = B.map(c => c * (.8 + .4 * ((i * 7 + k) % 5) / 5)); F.q('metal', [s - w0, y, d + .07], [s + w0, y, d + .07], [s1 + w1, y1, d + .07], [s1 - w1, y1, d + .07], [0, .1, 1], t); F.q('metal', [s - w0, y, d - .07], [s + w0, y, d - .07], [s1 + w1, y1, d - .07], [s1 - w1, y1, d - .07], [0, .1, -1], t); for (const e of [-1, 1]) F.q('metal', [s + e * w0, y, d - .07], [s + e * w0, y, d + .07], [s1 + e * w1, y1, d + .07], [s1 + e * w1, y1, d - .07], [e, .1, 0], t); y = y1; s = s1; } }
  col(RAPIER.ColliderDesc.cylinder(1, 3.8).setTranslation(x, gx + .05, z)); col(RAPIER.ColliderDesc.cylinder(.25, 5.0).setTranslation(x, gx + .01, z)); col(RAPIER.ColliderDesc.cylinder(1.5, 1.4).setTranslation(x, gx + 1.5, z)); }

function fioriere(K, H, city, col, RAPIER) { // vasi squadrati di ferro scuro con arbusti ad alberello, sul marciapiede a monte di via Marconi: passo STIMATO
  const a = [-41.8, -222.8], b = [-102.7, -172], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux, fuori = [], u = V(ux, 0, uz), w = V(nx, 0, nz), FE = [.02, .021, .023];
  for (let s = 3; s < L - 2; s += 6.6) for (const lato of [.75, -.75]) { const x = a[0] + ux * s + nx * lato, z = a[1] + uz * s + nz * lato; const r = city.nearRoad(x, z, q => q.car); if (city.solidAt(x, z) || !r || r.d < r.r.w / 2 + .55 + Math.abs(r.r.o || 0)) continue; const y = H(x, z) + .12;
    K.box('metal', V(x, y + .42, z), u, w, .4, .36, .4, FE); K.box('metal', V(x, y + .79, z), u, w, .43, .025, .43, FE.map(c => c * 1.4)); for (const i of [-1, 1]) for (const j of [-1, 1]) K.box('metal', V(x, y + .03, z).addScaledVector(u, i * .33).addScaledVector(w, j * .33), u, w, .04, .05, .04, FE);
    col(RAPIER.ColliderDesc.cuboid(.42, .5, .42).setTranslation(x, y + .4, z).setRotation(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(-uz, ux)))); fuori.push([x, z, y + .78]); break; }
  return fuori; }

export function costruisciSacrario(kitCella, H, city, col, RAPIER) { tempietto(kitCella(TEMPIO.x, TEMPIO.z), H, col, RAPIER); ala(kitCella(ALA.x, ALA.z), H, col, RAPIER); city.vasi = [...(city.vasi || []), ...fioriere(kitCella(-70, -200), H, city, col, RAPIER)]; }
