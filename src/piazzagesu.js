// Piazza del Gesù: facciata di San Silvestro, fontana a tre conche e prugni a foglia rossa.
// Impronte: carta regionale. Forme e proporzioni: fotografie di Daderot (2019, pubblico dominio) su Wikimedia Commons; altezze STIMATE sulla gronda rilevata. Alberi: ortofoto 2023.
import * as THREE from 'three';
import { telaio, TR } from './archi.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), B = 'stone', FERRO = [.05, .05, .055], TERRA = [.17, .125, .085], COTTO = [.48, .24, .14];
export const FONTANA = { x: -260.7, z: 213.2 };
export const PRUGNI = [[-266.5, 197.5], [-260.5, 199.8], [-250.5, 203.5], [-243.5, 207], [-240, 217], [-243.5, 228.5]].map(p => [...p, 'prugno']);
/** Vasi in terracotta aderenti ai muri/locali sul lato pedonale dietro i prugni (mai su sede stradale). */
const VASI_GESU = [
  [-261.2, 196.2], [-255.8, 197.2], [-252.8, 198.4], [-263.5, 198.6],  // TrediciGradi slow bar (lato pedonale nord)
  [-274.8, 219.8]                                                       // lato chiesa di San Silvestro (fuori carreggiata)
];
export const VERDE_GESU = VASI_GESU.map(([x, z], i) => [x, z, .46, .28 + (i % 3) * .05]);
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
  col(RAPIER.ColliderDesc.cylinder(.9, 2.8).setTranslation(x, g + .9, z)); col(RAPIER.ColliderDesc.cylinder(.3, 3.7).setTranslation(x, g, z));

  // ---- Arredo urbano e locali reali di Piazza del Gesù (Digital Twin: aiuole in peperino, panchine, dissuasori, dehors, vasi in terracotta)
  // 1) Aiuole in blocchi di peperino attorno ai 6 prugni a foglia rossa
  for (const [tx, tz] of PRUGNI) {
    const y = H(tx, tz), T = telaio(K, { x: tx, z: tz }, V(1, 0, 0), V(0, 0, 1), y), n_ = 10;
    T.tornio(0, 0, 0, [[.78, .05], [0, .07]], TERRA, { n: 12, m: 'plaster' });
    for (let i = 0; i < n_; i++) { const a = i / n_ * 6.2832 + tx, w = V(Math.cos(a), 0, Math.sin(a)); K.box(B, V(tx + w.x * .86, y + .03, tz + w.z * .86), w, V(-w.z, 0, w.x), .12, .075, .26, TR(.72 + (i * 5 % 4) * .06)); }
  }
  // 2) Panchine massicce in peperino lungo il lato dei prugni
  for (const [px, pz, an] of [[-255.4, 201.8, .35], [-246.8, 205.6, .42], [-241.8, 222.8, 1.82]]) {
    const y = H(px, pz), w = V(Math.cos(an), 0, Math.sin(an)), n_ = V(-w.z, 0, w.x), t = TR(.78);
    K.box(B, V(px, y + .44, pz), w, n_, .92, .065, .25, t);
    for (const e of [-.62, .62]) K.box(B, V(px + w.x * e, y + .19, pz + w.z * e), w, n_, .13, .20, .20, TR(.68));
    col(RAPIER.ColliderDesc.cuboid(.92, .25, .25).setTranslation(px, y + .25, pz).setRotation(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -an)));
  }
  // 3) Vasi in terracotta torniti con leggere variazioni organiche (mai su sede stradale; piante 3D in VERDE_GESU)
  VASI_GESU.forEach(([vx, vz], idx) => {
    const y = H(vx, vz), T = telaio(K, { x: vx, z: vz }, V(1, 0, 0), V(0, 0, 1), y), sc = .90 + ((idx * 37) % 10) * .028;
    T.tornio(0, 0, -.02, [[.18 * sc, 0], [.22 * sc, .12 * sc], [.29 * sc, .34 * sc], [.32 * sc, .45 * sc], [.28 * sc, .48 * sc], [.25 * sc, .44 * sc]], COTTO, { n: 14, m: 'plaster' });
    T.tornio(0, 0, .43 * sc, [[.26 * sc, 0], [0, .02]], TERRA, { n: 10, m: 'plaster' });
    col(RAPIER.ColliderDesc.cylinder(.24, .30).setTranslation(vx, y + .24, vz));
  });
  // 4) Gelsomino rampicante organico (Trachelospermum jasminoides) sul muro in peperino a sinistra e sull'arco/facciata nord di TrediciGradi
  const gelsomino = (x0, z0, x1, z1, hMin, hMax, nCiuffi, seme) => {
    let s = seme; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
    const VERDI = [[.11, .26, .10], [.14, .31, .12], [.08, .21, .08], [.17, .34, .14]];
    const BIANCO_F = [.95, .94, .88], TRALCIO = [.26, .19, .13];
    for (let i = 0; i < nCiuffi; i++) {
      const t = i / Math.max(1, nCiuffi - 1) + (rnd() - .5) * .08;
      const px = x0 + dx * t + nx * (.08 + rnd() * .18), pz = z0 + dz * t + nz * (.08 + rnd() * .18);
      const yBase = H(px, pz);
      // Altezza organica ondulata (tralci che salgono e ricadono in modo irregolare)
      const h = hMin + (hMax - hMin) * (.35 + .65 * Math.sin(t * 9.5 + seme) * .5 + .32 * rnd());
      const r = .24 + rnd() * .24, w = V(Math.cos(rnd() * 6.28), 0, Math.sin(rnd() * 6.28)), n_ = V(-w.z, 0, w.x);
      // Fogliame denso irregolare (2-3 volumi sfalsati per rompere ogni regolarità geometrica)
      for (let k = 0; k < 3; k++) {
        const ox = (rnd() - .5) * .36, oy = (rnd() - .5) * .42, oz = (rnd() - .5) * .32;
        const rk = r * (.68 + rnd() * .52);
        K.box('plaster', V(px + ox, yBase + h + oy, pz + oz), w, n_, rk, rk * (.7 + rnd() * .55), rk * .65, VERDI[Math.floor(rnd() * VERDI.length)]);
      }
      // Tralcio legnoso di risalita dal piede del muro
      if (i % 3 === 0) K.box('wood', V(px - nx * .06, yBase + h * .5, pz - nz * .06), V(1, 0, 0), V(0, 0, 1), .035, h * .5, .035, TRALCIO);
      // Piccoli fiorellini bianchi sparsi del gelsomino
      for (let f = 0; f < 3; f++) {
        if (rnd() < .68) K.box('plaster', V(px + (rnd() - .5) * .44 + nx * .14, yBase + h + (rnd() - .5) * .46, pz + (rnd() - .5) * .44 + nz * .14), w, n_, .042, .036, .042, BIANCO_F);
      }
    }
  };
  // Muro in peperino a sinistra della piazza (verso la terrazza) + facciata/arco TrediciGradi a destra
  gelsomino(-272.2, 196.4, -264.6, 197.8, .6, 2.55, 22, 101);
  gelsomino(-261.8, 195.2, -252.2, 197.6, .8, 3.45, 26, 207);
  // 5) Dehors dei locali reali: TrediciGradi slow bar e Il Bar delle Meraviglie (disposizione organica, non a griglia rigida)
  const sedia = (a, b, w, c) => { const y = H(a, b), s = V(-w.z, 0, w.x); K.box('metal', V(a, y + .45, b), s, w, .19, .016, .19, c); K.box('metal', V(a + w.x * .19, y + .68, b + w.z * .19), s, w, .19, .12, .015, c); for (const i of [-1, 1]) for (const j of [-1, 1]) K.box('metal', V(a + s.x * i * .17 + w.x * j * .17, y + .22, b + s.z * i * .17 + w.z * j * .17), s, w, .012, .23, .012, FERRO); };
  const tav = (a, b, an, cSedia) => { const y = H(a, b), w = V(Math.sin(an), 0, Math.cos(an)), s = V(w.z, 0, -w.x); K.box('wood', V(a, y + .73, b), s, w, .36, .022, .36, [.46, .31, .19]); K.box('metal', V(a, y + .36, b), s, w, .024, .36, .024, FERRO); K.box('metal', V(a, y + .02, b), s, w, .22, .016, .22, FERRO); for (const j of [-1, 1]) sedia(a + w.x * j * .62, b + w.z * j * .62, w.clone().multiplyScalar(j), cSedia); col(RAPIER.ColliderDesc.cuboid(.36, .38, .36).setTranslation(a, y + .38, b)); };
  const ombr = (a, b, tinta) => { const y = H(a, b), T = telaio(K, { x: a, z: b }, V(1, 0, 0), V(0, 0, 1), y); T.tornio(0, 0, 0, [[.24, 0], [.24, .08], [.03, .10], [.026, 2.35]], FERRO, { n: 8, m: 'metal' }); T.tornio(0, 0, 2.02, [[1.45, 0], [1.35, .14], [.75, .34], [.02, .48]], tinta, { n: 8, m: 'plaster' }); };
  const lavagna = (a, b, an) => { const y = H(a, b), w = V(Math.sin(an), 0, Math.cos(an)), s = V(w.z, 0, -w.x); K.box('wood', V(a, y + .56, b), s, w, .28, .42, .03, [.18, .12, .08]); K.box('plaster', V(a + w.x * .02, y + .58, b + w.z * .02), s, w, .22, .32, .008, [.10, .11, .12]); };
  for (const [a, b, r] of [[-260.2, 197.7, .24], [-257.5, 198.8, .48], [-255.0, 199.3, .29], [-258.4, 200.7, .55]]) tav(a, b, r, [.20, .24, .22]);
  ombr(-258.9, 198.3, [.82, .78, .68]); ombr(-255.5, 199.7, [.82, .78, .68]); lavagna(-262.1, 197.1, .28);
}
