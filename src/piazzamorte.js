// Piazza della Morte: tutta selciata, tigli in aiuole di terra orlate di pietra, fontana a fuso, tavolini e vela.
// Tronchi, fontana e vela letti sulle ortofoto 2014 e 2023; forma della fontana da «Piazza della Morte» su Wikimedia Commons; numero dei tavoli STIMATO.
import * as THREE from 'three';
import { telaio, TR } from './archi.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), FERRO = [.05, .05, .055], TERRA = [.17, .125, .085], COTTO = [.48, .24, .14];
export const FONTANA = { x: -307, z: 313.8 };
export const TIGLI = [[-322, 309.5], [-316.5, 307], [-309.5, 304.8], [-304, 301], [-298.6, 297.8], [-293.6, 297], [-299, 306], [-294.6, 302.6], [-295.5, 309.6], [-289.6, 306], [-306.5, 320.8], [-305.4, 324.8], [-307.4, 328.8]].map(p => [...p, 'tiglio']);
/** Area selciata senza prato. */
export const SELCIATO = [[-345, 308], [-336, 299], [-327, 301], [-296, 291], [-287, 294], [-284, 303], [-286, 316], [-301, 319], [-301, 336], [-317, 336], [-314, 322], [-319, 322], [-336, 314]];
/** Cassoni bianchi lungo via San Lorenzo e ciotole nere sul lato opposto, dalle foto Street View dell'utente: pezzi veri, posizioni STIMATE. [x, z] */
const CIGLIO = [[-290.2, 292.0], [-321.2, 307.0]], LATO = [[-324.6, 310.9], [-312, 316.6]], lungo = ([a, b], t, d = 0) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + u[0] * l * t - u[1] * d, a[1] + u[1] * l * t + u[0] * d]; };
const CASSONI = [.27, .315, .36, .53, .575, .62].map(t => lungo(CIGLIO, t, -.55)), CIOTOLE = [.7, .84].map(t => lungo(LATO, t, -.5));
const VASI_MORTE = [[-315.4, 317.8], [-318.2, 318.4], [-312.6, 316.8], [-322.0, 312.2], [-302.5, 313.5]];  // solo in area pedonale, mai in carreggiata su Via San Lorenzo
/** Arbusti da mettere nei vasi: x, z, quota sopra il suolo, misura. */
export const VERDE_MORTE = [...CASSONI.flatMap(([x, z], i) => [-.32, .3].map((e, j) => [x + e * .9, z - e * .435, .4, .32 + (i * 3 + j) % 4 * .05])), ...CIOTOLE.map(([x, z]) => [x, z, .42, .24]), ...VASI_MORTE.map(([x, z], i) => [x, z, .46, .29 + (i % 3) * .04])];
/** Larghezze vere delle due vie che costeggiano la piazza: i raggi della carta arrivavano fino alle case di fronte (8 e 14 m) e si prendevano i tigli. Dall'ortofoto 2023: via San Lorenzo corre lungo il palazzo, l'altra a levante del filare. */
export function stradeMorte(carta) { for (const s of carta.strade) { const c = (x, z) => s.p.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.5); if (s.n === 'Via San Lorenzo' && c(-290, 291) && c(-321, 306)) { s.w = 4.6; s.o = 1.6; } else if (s.n === 'Via del Cimitero' && c(-305, 316)) { s.w = 5; s.o = 2.4; } } }
export const inMorte = (x, z) => x > -326 && x < -286 && z > 294 && z < 334;
export const suMorte = (x, z) => Math.hypot(x - FONTANA.x, z - FONTANA.z) < 2.1;

export function piazzaMorte(K, H, col, RAPIER) {
  const { x, z } = FONTANA, g = H(x, z), F = telaio(K, { x, z }, V(1, 0, 0), V(0, 0, 1), g), P = TR(.88, 1, .97, .92), S = TR(.7, 1, .95, .86);
  F.tornio(0, 0, 0, [[2.95, -.5], [2.95, .2], [2.3, .22], [2.3, .42], [1.7, .43]], P, { n: 28 });
  F.tornio(0, 0, .4, [[1.72, 0], [1.72, .12], [1.6, .18], [1.6, .84], [1.76, .92], [1.76, 1.06], [1.45, 1.06], [1.45, .4], [0, .4]], P, { n: 12 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; F.box('stone', 1.64 * Math.cos(a) - .09, 1.64 * Math.cos(a) + .09, .55, 1.26, 1.64 * Math.sin(a) - .09, 1.64 * Math.sin(a) + .09, P); }
  F.tornio(0, 0, 1.28, [[1.46, 0], [0, .002]], [.05, .07, .065], { n: 16, m: 'metal' });
  F.tornio(0, 0, 1.2, [[.34, 0], [.34, .55], [.42, .62], [.5, .95], [.44, 1.3], [.34, 1.75], [.22, 2.15], [.27, 2.25], [.2, 2.5], [.24, 2.75], [.1, 3.0], [0, 3.02]], S, { n: 12 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; F.palla(.48 * Math.cos(a), .48 * Math.sin(a), 1.95, .15, S); }
  col(RAPIER.ColliderDesc.cylinder(.75, 1.75).setTranslation(x, g + .7, z)); col(RAPIER.ColliderDesc.cylinder(.2, 2.3).setTranslation(x, g + .05, z));
  for (const [tx, tz] of TIGLI) { const y = H(tx, tz), T = telaio(K, { x: tx, z: tz }, V(1, 0, 0), V(0, 0, 1), y), n = 9; T.tornio(0, 0, 0, [[.8, .05], [0, .07]], TERRA, { n: 12, m: 'plaster' }); for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + tx, w = V(Math.cos(a), 0, Math.sin(a)); K.box('stone', V(tx + w.x * .9, y + .02, tz + w.z * .9), w, V(-w.z, 0, w.x), .13, .07, .29, TR(.7 + (i * 7 % 5) * .06)); } }
  // cordoli in peperino che staccano la piazza dalle due vie
  const cordolo = (L, da, a) => { const m = Math.ceil(Math.hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]) * (a - da) / 1.1), w = V(L[1][0] - L[0][0], 0, L[1][1] - L[0][1]).normalize(), n = V(-w.z, 0, w.x); for (let i = 0; i < m; i++) { const [a0, b0] = lungo(L, da + (a - da) * (i + .5) / m); K.box('stone', V(a0, H(a0, b0) - .02, b0), w, n, .53, .07, .15, TR(.72 + (i * 7 % 5) * .05)); } };
  cordolo(CIGLIO, .1, .97); cordolo(LATO, 0, 1);
  const gira = L => { const w = V(L[1][0] - L[0][0], 0, L[1][1] - L[0][1]).normalize(); return [w, V(-w.z, 0, w.x), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(-w.z, w.x))]; }, [cw, cn, cq] = gira(CIGLIO), [lw, ln, lq] = gira(LATO);
  for (const [a, b] of CASSONI) { const y = H(a, b); K.box('plaster', V(a, y + .21, b), cw, cn, .56, .21, .2, [.80, .77, .70]); K.box('plaster', V(a, y + .425, b), cw, cn, .5, .006, .15, TERRA); col(RAPIER.ColliderDesc.cuboid(.56, .3, .2).setTranslation(a, y + .28, b).setRotation(cq)); }
  for (const [a, b] of CIOTOLE) { const y = H(a, b), T = telaio(K, { x: a, z: b }, V(1, 0, 0), V(0, 0, 1), y), N = [.075, .075, .08]; T.tornio(0, 0, 0, [[.2, 0], [.16, .1], [.3, .2], [.44, .4], [.47, .44], [.4, .44], [.38, .4]], N, { n: 14, m: 'metal' }); T.tornio(0, 0, .4, [[.39, 0], [0, .02]], TERRA, { n: 12, m: 'plaster' }); col(RAPIER.ColliderDesc.cylinder(.24, .42).setTranslation(a, y + .24, b)); }
  { const [a, b] = lungo(LATO, .52, -.55), y = H(a, b), t = TR(.52); K.box('stone', V(a, y + .42, b), lw, ln, .95, .06, .24, t); for (const e of [-.65, .65]) K.box('stone', V(a + lw.x * e, y + .18, b + lw.z * e), lw, ln, .12, .19, .19, t); col(RAPIER.ColliderDesc.cuboid(.95, .24, .24).setTranslation(a, y + .24, b).setRotation(lq)); }   // panca in pietra
  { const [a, b] = lungo(LATO, .965, -.5), y = H(a, b), T = telaio(K, { x: a, z: b }, lw, ln, y), t = TR(.8, 1, .95, .86); T.box('stone', -.19, .19, 0, .16, -.19, .19, t); T.box('stone', -.15, .15, .16, .92, -.15, .15, t); T.box('stone', -.19, .19, .92, 1.0, -.19, .19, t); T.box('stone', -.13, .13, 1.0, 1.08, -.13, .13, t); T.box('metal', -.015, .015, .66, .69, .15, .27, FERRO); T.tornio(0, .36, 0, [[.24, 0], [.24, .2], [.19, .2], [.17, .07], [0, .07]], TR(.6), { n: 12 }); col(RAPIER.ColliderDesc.cylinder(.55, .24).setTranslation(a, y + .55, b)); }   // fontanella a colonnina
  // vela su tre pali e tavoli di legno con sedie rosse; verso ponente tavolini tondi e sedie arancio
  const pali = [[-314.6, 313, 2.7], [-309.6, 308.2, 3.3], [-314.8, 307.6, 2.9]].map(([a, b, h]) => V(a, H(a, b) + h, b)), nn = V().crossVectors(V().subVectors(pali[1], pali[0]), V().subVectors(pali[2], pali[0])).normalize(); if (nn.y < 0) nn.negate(); const u = [.72, .67, .55];
  K.quad('plaster', pali[0], pali[1], pali[2], pali[2], nn, u); const giu = pali.map(p => p.clone().setY(p.y - .02)); K.quad('plaster', giu[0], giu[1], giu[2], giu[2], nn.clone().negate(), u.map(c => c * .7));
  for (const p of pali) { const y = H(p.x, p.z); K.box('metal', V(p.x, (y + p.y) / 2, p.z), V(1, 0, 0), V(0, 0, 1), .05, (p.y - y) / 2 + .1, .05, FERRO); K.box('metal', V(p.x, y + .3, p.z), V(1, 0, 0), V(0, 0, 1), .26, .32, .26, [.16, .16, .165]); col(RAPIER.ColliderDesc.cuboid(.28, .8, .28).setTranslation(p.x, y + .6, p.z)); }
  const sedia = (a, b, w, t) => { const y = H(a, b), s = V(-w.z, 0, w.x); K.box('metal', V(a, y + .45, b), s, w, .2, .015, .2, t); K.box('metal', V(a + w.x * .2, y + .68, b + w.z * .2), s, w, .2, .12, .014, t); for (const i of [-1, 1]) for (const j of [-1, 1]) K.box('metal', V(a + s.x * i * .18 + w.x * j * .18, y + .22, b + s.z * i * .18 + w.z * j * .18), s, w, .012, .23, .012, t); };
  const tavolo = (a, b, an, legno) => { const y = H(a, b), w = V(Math.sin(an), 0, Math.cos(an)), s = V(w.z, 0, -w.x), c = legno ? [.34, .06, .055] : [.62, .20, .07]; if (legno) { K.box('wood', V(a, y + .74, b), s, w, .62, .03, .38, [.85, .72, .55]); for (const i of [-1, 1]) for (const j of [-1, 1]) K.box('wood', V(a + s.x * i * .54 + w.x * j * .3, y + .36, b + s.z * i * .54 + w.z * j * .3), s, w, .04, .36, .04, [.75, .62, .46]); } else { K.box('metal', V(a, y + .73, b), s, w, .3, .014, .3, [.30, .26, .23]); K.box('metal', V(a, y + .36, b), s, w, .022, .36, .022, FERRO); }
    for (const j of [-1, 1]) for (const i of legno ? [-.3, .3] : [0]) sedia(a + w.x * j * .68 + s.x * i, b + w.z * j * .68 + s.z * i, w.clone().multiplyScalar(j), c); col(RAPIER.ColliderDesc.cuboid(legno ? .6 : .32, .38, legno ? .4 : .32).setTranslation(a, y + .38, b).setRotation(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), an))); };
  for (const [a, b, r] of [[-311.6, 311.6, .5], [-313.4, 309.3, .4], [-311.4, 308.6, .6], [-316.2, 311, .45], [-302.4, 306.2, .5], [-301.6, 309, .55]]) tavolo(a, b, r, true); for (const [a, b, r] of [[-319.3, 310.6, .2], [-318.2, 308.7, 1.1], [-320.8, 308.6, .7], [-319.8, 307, .3]]) tavolo(a, b, r, false);
  // ---- Arredo locali reali di Piazza della Morte: vasi in terracotta, botti da osteria, lavagne-menu, ombrelloni e lanterne storiche
  for (const [vx, vz] of VASI_MORTE) {
    const y = H(vx, vz), T = telaio(K, { x: vx, z: vz }, V(1, 0, 0), V(0, 0, 1), y);
    T.tornio(0, 0, -.02, [[.18, 0], [.22, .12], [.29, .34], [.32, .45], [.28, .48], [.25, .44]], COTTO, { n: 14, m: 'plaster' });
    T.tornio(0, 0, .43, [[.26, 0], [0, .02]], TERRA, { n: 10, m: 'plaster' });
    col(RAPIER.ColliderDesc.cylinder(.24, .30).setTranslation(vx, y + .24, vz));
  }
  // Botti in rovere con cerchi di ferro davanti a Il Gargolo e ai tavolini in area pedonale
  for (const [bx, bz] of [[-316.8, 318.6], [-321.2, 312.8]]) {
    const y = H(bx, bz), T = telaio(K, { x: bx, z: bz }, V(1, 0, 0), V(0, 0, 1), y);
    T.tornio(0, 0, 0, [[.24, 0], [.30, .24], [.32, .46], [.30, .68], [.24, .88], [0, .89]], [.42, .27, .15], { n: 14, m: 'wood' });
    for (const h_ of [.18, .70]) T.tornio(0, 0, h_, [[.315, 0], [.315, .045]], FERRO, { n: 14, m: 'metal' });
    col(RAPIER.ColliderDesc.cylinder(.44, .32).setTranslation(bx, y + .44, bz));
  }
  // Ombrelloni aperti sui tavoli a ponente + lavagne-menu a cavalletto
  for (const [ox, oz, tc] of [[-319.6, 309.4, [.78, .73, .62]], [-302.0, 307.6, [.46, .14, .14]]]) {
    const y = H(ox, oz), T = telaio(K, { x: ox, z: oz }, V(1, 0, 0), V(0, 0, 1), y);
    T.tornio(0, 0, 0, [[.24, 0], [.24, .08], [.03, .10], [.026, 2.38]], FERRO, { n: 8, m: 'metal' });
    T.tornio(0, 0, 2.04, [[1.48, 0], [1.38, .14], [.76, .34], [.02, .48]], tc, { n: 8, m: 'plaster' });
  }
  for (const [lx, lz, an] of [[-315.8, 316.8, .3], [-327.0, 304.2, -.4], [-337.5, 309.4, .2]]) {
    const y = H(lx, lz), w = V(Math.sin(an), 0, Math.cos(an)), s = V(w.z, 0, -w.x);
    K.box('wood', V(lx, y + .56, lz), s, w, .28, .42, .03, [.18, .12, .08]);
    K.box('plaster', V(lx + w.x * .02, y + .58, lz + w.z * .02), s, w, .22, .32, .008, [.10, .11, .12]);
  }
}
