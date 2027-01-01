// Palazzi del dopoguerra lungo via Marconi e attorno al Sacrario: intonaco, piano terra rivestito in lastre di peperino con negozi, balconi, tapparelle.
// Impronte e altezze: carta regionale. Tipo di facciata STIMATO dall'altezza e dalla posizione; il ritmo delle aperture non è rilevato.
import * as THREE from 'three';
import { telaio, TR } from './archi.js';
import { cotto } from './epoche.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// Assi a grande percorrenza (Via Marconi/Sacrario + grandi viali di periferia e collegamento verso frazioni)
const ASSI = [
  [[103.5, -375.6], [44.7, -301.9], [-151.5, -138.1], [-203.4, -118], [-262, -105]],          // Via Marconi / Sacrario
  [[217.2, -393.8], [266.6, 143.2], [254.2, 369.4]],                                          // Viale Raniero Capocci
  [[250, -520], [650, -720], [1350, -960], [2100, -1030], [3100, -1040], [3800, -1050]],      // Viale Trieste → Viale Fiume (La Quercia → Bagnaia)
  [[-180, -540], [-480, -860], [-780, -1250], [-1080, -1720]],                                // Via Garbini / Via Cassia Nord
  [[-180, -780], [-360, -1060], [-520, -1420], [-220, -1680]],                                // Via del Pilastro / Murialdo / Villanova
  [[40, -740], [220, -1240], [420, -1820], [520, -2380]],                                     // Via Francesco Baracca / Santa Barbara / Teverina
  [[-540, -420], [-740, -180], [-820, 180], [-660, 580]],                                     // Circonvallazione Almirante / Strada San Lazzaro
  [[280, 120], [580, 260], [920, 420]],                                                       // Via Santa Maria in Gradi / Viale Diaz
  [[30, 460], [180, 740], [340, 1080]],                                                       // Viale Trento / Cassia Sud
];
const TINTE = ['#d9a25e', '#dcaa70', '#e2b88a', '#dcc3a0', '#d8a488', '#e3cfa6', '#edeae2', '#e6e2d8'].map(lin);
const CORTINA_D = ['#7c4e3f', '#895948', '#936752', '#a1735c', '#734739'].map(lin);
const LEGNI = ['#6b4a33', '#8d8577', '#5a4030', '#b9b2a2', '#7a6a52'].map(lin), FERRO = [.05, .052, .056], CLS = [.60, .57, .51], MATTONE = lin('#a8785c');
const dist = (x, z) => { let m = 1e9; for (const ASSE of ASSI) for (let i = 1; i < ASSE.length; i++) { const [a, b] = ASSE[i - 1], [c, d] = ASSE[i], u = c - a, w = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * w) / (u * u + w * w))); m = Math.min(m, Math.hypot(x - a - u * t, z - b - w * t)); } return m; };
const fuoriCentro = b => Math.hypot(b.cx, b.cz) > 540;
/** Palazzo alto e largo su Via Marconi o lungo le grandi arterie fuori le mura: negozi al piano terra, balconi 3D, tapparelle, cortina o intonaco moderno. */
export const dopoguerra = b => !b.noto && !b.arco && !b.leggero && !b.t['tower:type'] && b.t.building !== 'church' && b.top > 11.2 && b.A > 130 && dist(b.cx, b.cz) < (b.top > 15 ? 105 : 68);
export const tintaDopoguerra = b => fuoriCentro(b) && (b.seed % 5 === 0 || b.seed % 5 === 1) ? cotto(CORTINA_D[b.seed % CORTINA_D.length]) : TINTE[b.seed % TINTE.length];

/** Lato A→Q con normale n. H quota del suolo. */
export function facciataDopoguerra(K, b, A, Q, n, y0, H, tint) {
  const l = A.distanceTo(Q), c = A.clone().add(Q).multiplyScalar(.5), g = Math.max(H(A.x, A.z), H(Q.x, Q.z), H(c.x, c.z)), F = telaio(K, c, V(n.z, 0, -n.x), n, g), L = l / 2, T = b.topY - g, giu = y0 - g;
  if (T < 7) return false;
  let s = (b.seed ^ Math.round(l * 97)) >>> 0; const R = () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 1 >>> 0) / 4294967296);
  const PT = Math.min(4.2, T * .3), nf = Math.max(1, Math.round((T - PT - .5) / 3.15)), fh = (T - PT - .5) / nf, nc = Math.max(1, Math.round(l / 3.3)), w = l / nc, sb = b.seed, lastra = TR(.80 + sb % 3 * .08), inCortina = tint[0] > 15, chiaro = inCortina ? CLS : tint.map(x => Math.min(1, x * 1.12)), leg = LEGNI[sb % LEGNI.length], u = V(n.z, 0, -n.x);
  const suolo = x => H(c.x + u.x * x, c.z + u.z * x) - g, porta = Math.floor(nc / 2);
  // piano terra: vetrine, serrande e il portone del palazzo
  const terra = [...Array(nc)].map((_, i) => { const x = -L + w * (i + .5), y = suolo(x), v = R(); if (w < 1.9 || y + 3.1 > PT) return null; return i === porta ? { c: x, a: .75, b: y - .05, h: y + 2.55, r: 0, fill: { m: 'door', t: [.16, .11, .07], dep: .55 } }
    : { c: x, a: w / 2 - .42, b: y + (v < .62 ? .32 : -.05), h: Math.min(PT - .45, y + 3), r: 0, k: v < .62, fill: v < .62 ? { m: 'glass', t: [R(), .35, 1], dep: .3 } : { m: 'wood', t: [[.36, .37, .36], [.27, .30, .28], [.44, .42, .38]][Math.floor(R() * 3)], dep: .22 } }; }).filter(Boolean);
  F.muro('stone', lastra, -L, L, giu, PT, -.6, 0, terra);
  for (const o of terra) if (o.k) { F.box('metal', o.c - .03, o.c + .03, o.b, o.h, -.29, -.23, FERRO); F.box('metal', o.c - o.a, o.c + o.a, o.h - .5, o.h - .44, -.29, -.23, FERRO); F.box('stone', o.c - o.a - .06, o.c + o.a + .06, o.b - .07, o.b, -.3, .05, TR(1.15)); }
  F.box('plaster', -L, L, PT, PT + .32, 0, .1, chiaro);
  // piani alti: tre ordini possibili di balconi, uguali su tutto il palazzo
  const tipo = sb % 3, m0 = nc > 3 ? 1 : 0, m1 = nc > 3 ? nc - 1 : nc, xa = -L + w * m0, xb = -L + w * m1, corti = nc < 3;
  for (let f = 0; f < nf; f++) { const y = PT + f * fh, ops = [];
    for (let i = 0; i < nc; i++) { const x = -L + w * (i + .5), bal = f && !corti && (tipo === 1 ? i % 3 === 1 : i >= m0 && i < m1); if (w < 1.7) continue; ops.push({ c: x, a: bal && (i + f) % 2 ? .5 : .62, b: y + (bal ? .22 : 1), h: y + Math.min(2.55, fh - .4), r: 0, bal, fill: { m: 'glass', t: [R(), .4 + R() * .4, 1], dep: .22 } }); }
    F.muro('plaster', tint, -L, L, y, y + fh, -.5, 0, ops);
    for (const o of ops) { const t = R(), k = t < .25 ? 1 : t < .6 ? .45 : .16, h = o.h - (o.h - o.b) * k; F.box('wood', o.c - o.a, o.c + o.a, h, o.h, -.14, -.1, leg); if (k < 1) F.box('wood', o.c - .035, o.c + .035, o.b, h, -.2, -.15, [.68, .66, .60]); if (!o.bal) F.box('stone', o.c - o.a - .08, o.c + o.a + .08, o.b - .06, o.b, -.1, .09, TR(1.25));
      if (o.bal && tipo !== 1) F.q('plaster', [o.c + o.a + .04, y + .2, .012], [Math.min(o.c + w - o.a - .1, xb), y + .2, .012], [Math.min(o.c + w - o.a - .1, xb), y + fh - .15, .012], [o.c + o.a + .04, y + fh - .15, .012], [0, 0, 1], tipo ? tint : MATTONE); }
    const ring = (p, q) => { const D = 1.12; F.box('plaster', p, q, y, y + .2, 0, D, CLS);
      if (tipo === 0) { F.box('plaster', p, q, y + .2, y + .88, D - .1, D, tint); for (const e of [p, q - .1]) F.box('plaster', e, e + .1, y + .2, y + .88, 0, D - .1, tint); F.box('metal', p, q, y + 1.06, y + 1.1, D - .07, D - .03, FERRO); }
      else { F.box('metal', p, q, y + 1.14, y + 1.19, D - .05, D, FERRO); for (const e of [p, q - .04]) F.box('metal', e, e + .04, y + 1.14, y + 1.19, 0, D, FERRO); for (let x = p + .06; x < q; x += .14) F.q('metal', [x - .009, y + .2, D - .03], [x + .009, y + .2, D - .03], [x + .009, y + 1.14, D - .03], [x - .009, y + 1.14, D - .03], [0, 0, 1], FERRO); } };
    if (f && !corti) { if (tipo === 1) { for (const o of ops) if (o.bal) ring(o.c - 1.25, o.c + 1.25); } else ring(xa + .15, xb - .15); } }
  F.cornice(-L, L, T - .5, .5, 0, 0, .55, chiaro.map(x => x * .92)); return true;
}
