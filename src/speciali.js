// Mezzi speciali costruiti qui, ispirati a progetti a sorgente aperta (CREDITS.md): moto da cross, moto elettrica a piastre, enduro anni Ottanta, sportiva bicilindrica, quadricottero a cabina; carrozzerie elettriche da tools/blender/elettrici.py.
// Le due ruote hanno la forma di mezzi.js: { G, ruote, body, steer, wFront, wRear, rider, persona, posa, casco, lamp, tail, mats }.
import * as THREE from 'three';
import { Builder, CARR, STYLES, vehicleMaterial, lampOf, impugna } from './vehicles.js';
import { mettiCasco } from './casco.js';
import { siedi } from './people.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const maglia = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

/** Piastra piana nel piano z-y, spessa da x0 a x1: contorno [[z, y], ...], con fori facoltativi. */
function piastra(B, P, x0, x1, m, fori = []) {
  const sh = P.map(([z, y]) => new THREE.Vector2(z, y)), H = fori.map(([z, y, r]) => Array.from({ length: 16 }, (_, i) => new THREE.Vector2(z + Math.cos(-i / 8 * Math.PI) * r, y + Math.sin(-i / 8 * Math.PI) * r))); if (THREE.ShapeUtils.isClockWise(sh)) sh.reverse();
  const T = THREE.ShapeUtils.triangulateShape(sh, H), tutti = [...sh, ...H.flat()];
  for (const [x, s] of [[x0, Math.sign(x0 - x1)], [x1, Math.sign(x1 - x0)]]) { const id = tutti.map(p => B.vert({ x, y: p.y, z: p.x }, { x: s, y: 0, z: 0 }, m)); for (const [a, b, c] of T) s > 0 ? B.i.push(id[a], id[c], id[b]) : B.i.push(id[a], id[b], id[c]); }
  for (const L of [sh, ...H]) L.forEach((p, i) => { const q = L[(i + 1) % L.length], n = { x: 0, y: -(q.x - p.x), z: q.y - p.y }, l = Math.hypot(n.y, n.z) || 1; n.y /= l; n.z /= l; const a = Math.min(x0, x1), b = Math.max(x0, x1), k = [[a, p], [b, p], [b, q], [a, q]].map(([x, r]) => B.vert({ x, y: r.y, z: r.x }, n, m)); B.i.push(k[0], k[2], k[1], k[0], k[3], k[2]); });
  return B;
}

/** Ruota: tassellata a raggi (cross) oppure stradale con cerchio pieno a piastre. */
function ruota(R, w, c, tipo, disco) {
  const B = new Builder(), n = 40, cross = tipo === 'cross';
  B.lathe([[-w * .55, c], [-w * .95, c + (R - c) * .4], [-w, c + (R - c) * .68], [-w * .78, R - .014], [0, R - (cross ? .010 : 0)], [w * .78, R - .014], [w, c + (R - c) * .68], [w * .95, c + (R - c) * .4], [w * .55, c]], 'tyre', n);
  if (cross) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, riga = i % 2 ? [-.42, .42] : [-.86, 0, .86]; for (const k of riga) B.box(k * w, Math.cos(a) * (R - (Math.abs(k) > .6 ? .016 : .008)), Math.sin(a) * (R - (Math.abs(k) > .6 ? .016 : .008)), w * .20, .009, .014, 'tyre', a); }
  B.lathe([[-w * .58, c + .005], [-w * .64, c - .004], [-w * .4, c - .016], [w * .4, c - .016], [w * .64, c - .004], [w * .58, c + .005]], cross ? 'black' : 'alloyD', n);
  if (cross) { B.lathe([[-.052, .001], [-.052, .030], [-.044, .034], [.044, .034], [.052, .030], [.052, .001]], 'alloy', 16); for (let i = 0; i < 32; i++) { const a = i / 32 * 6.2832, s = i % 2 ? .040 : -.040, g = a + (i % 4 < 2 ? .20 : -.20); B.tube([V(s, Math.cos(a) * .030, Math.sin(a) * .030), V(0, Math.cos(g) * (c - .012), Math.sin(g) * (c - .012))], .0017, 'metal', 4); } }
  else { for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832; for (const s of [-1, 1]) B.tube([V(s * .024, Math.cos(a) * .03, Math.sin(a) * .03), V(s * .012, Math.cos(a + s * .16) * (c - .012), Math.sin(a + s * .16) * (c - .012))], [.016, .011], 'alloyD', 8); } B.lathe([[-.05, .001], [-.05, .046], [.05, .046], [.05, .001]], 'alloy', 20); }
  if (disco) B.lathe([[disco - .0022, c * .42], [disco - .0022, c * .66], [disco + .0022, c * .66], [disco + .0022, c * .42]], 'disc', 32).lathe([[disco - .003, .03], [disco, c * .44], [disco + .003, .03]], 'alloyD', 12);
  return B.geometry();
}

const DUE = {
  cross: { A: [.775, .352, .352], P: [-.715, .335, .335], asse: [.43, .99, .46], sella: V(0, 1.025, -.20), schiena: .30, mani: [.355, 1.20, .27], piedi: [.175, .485, -.10], capo: -.18, colore: 0x1c56b5 },
  motoev: { A: [.720, .300, .300], P: [-.700, .305, .305], asse: [.40, .90, .42], sella: V(0, .905, -.27), schiena: .40, mani: [.33, 1.02, .30], piedi: [.18, .42, -.24], capo: -.22, colore: 0xd9dcda },
  enduro: { A: [.735, .345, .345], P: [-.670, .318, .318], asse: [.40, .97, .48], sella: V(0, .925, -.17), schiena: .20, mani: [.365, 1.155, .22], piedi: [.175, .425, -.06], capo: -.10, colore: 0xa3201a },
  sportiva: { A: [.735, .300, .300], P: [-.705, .315, .315], asse: [.42, .90, .42], sella: V(0, .860, -.26), schiena: .46, mani: [.33, .985, .32], piedi: [.18, .40, -.27], capo: -.26, colore: 0xa80f12 }
};
const colla = (B, P, r, m) => { for (const [a, b] of P) B.tube([V(...a), V(...b)], r, m, 8); };
/** Anelli lungo un segmento: spire di una molla o pieghe di un soffietto. */
const spire = (B, a, b, n, r, l, m) => { const A = V(...a), D = V(...b).sub(A); for (let i = 0; i < n; i++) { const c = A.clone().addScaledVector(D, (i + .5) / n), h = D.clone().normalize().multiplyScalar(l / 2); B.tube([c.clone().sub(h), c.clone().add(h)], r, m, 12); } };
const RUOTE = {
  cross: [D => ruota(D.A[2], .040, .275, 'cross', .062), D => ruota(D.P[2], .052, .245, 'cross', .066)], motoev: [D => ruota(D.A[2], .058, .218, 'strada', .074), D => ruota(D.P[2], .078, .218, 'strada', .088)],
  enduro: [D => ruota(D.A[2], .040, .272, 'cross', .060), D => ruota(D.P[2], .054, .236, 'cross', 0)], sportiva: [D => ruota(D.A[2], .058, .218, 'strada', .078), D => ruota(D.P[2], .086, .218, 'strada', .094)]
};

function telaioCross(B, D) {
  for (const s of [-1, 1]) {
    B.tube([V(s * .022, .97, .415), V(s * .085, .86, .20), V(s * .108, .74, -.06), V(s * .095, .50, -.17)], [.026, .024, .024, .028], 'alloy', 10, 1, 1.25);                                    // telaio perimetrale
    B.tube([V(s * .02, .90, .425), V(s * .055, .60, .265), V(s * .075, .355, .15), V(s * .08, .335, -.12), V(s * .09, .47, -.18)], .0165, 'alloy', 8);                                   // culla
    B.tube([V(s * .085, .80, -.10), V(s * .075, .955, -.48), V(s * .055, .975, -.66)], .0125, 'metal', 7).tube([V(s * .092, .56, -.17), V(s * .075, .93, -.50)], .0115, 'metal', 7);         // telaietto
    B.tube([V(s * .062, .475, -.18), V(s * .082, .43, -.42), V(s * .080, D.P[1], D.P[0])], [.034, .029, .022], 'alloy', 10, 1, .62);                                                    // forcellone
    B.lathe([[s * .078, .001], [s * .078, .020], [s * .106, .020], [s * .106, .001]], 'alloyD', 12, 0, D.P[1], D.P[0]).box(s * .165, .405, -.105, .048, .008, .024, 'metal').tube([V(s * .09, .43, -.14), V(s * .135, .405, -.11)], .011, 'metal', 6);
    // convogliatori, serbatoio, fianchetti
    piastra(B, [[.36, .93], [.30, .74], [.14, .66], [.02, .79], [-.02, .93], [.12, 1.0]], s * .128, s * .137, 'paint'); piastra(B, [[.27, .90], [.235, .78], [.14, .725], [.075, .815], [.14, .92]], s * .137, s * .1395, 'plate');
    piastra(B, [[-.14, .92], [-.20, .70], [-.44, .76], [-.62, .93]], s * .098, s * .106, 'plate'); B.box(s * .105, .775, .245, .012, .098, .055, 'alloyD', -.18);
  }
  B.loft([[-.03, .925, .085, .055, 2.6], [.08, .945, .118, .070, 2.8], [.20, .940, .115, .075, 2.8], [.31, .920, .080, .060, 2.6]], 'paint', { seg: 20 }).lathe([[-.02, .001], [-.02, .03], [.02, .03], [.02, .001]], 'black', 14, 0, 1.012, .17);
  B.loft([[-.76, 1.005, .060, .022, 3], [-.60, .992, .088, .034, 3], [-.30, .965, .092, .038, 3], [-.05, .972, .074, .034, 3], [.12, 1.005, .056, .022, 3]], 'seat', { seg: 18 });
  B.loft([[-1.08, 1.075, .050, .006, 4], [-.96, 1.055, .088, .009, 4], [-.78, 1.005, .100, .014, 4], [-.60, .955, .096, .015, 4]], 'paint', { seg: 16 }).box(0, 1.045, -1.045, .032, .012, .010, 'tail', .2);
  // motore monocilindrico: carter, cilindro alettato, coperchi, scarico
  B.loft([[-.19, .475, .060, .075, 3], [-.13, .465, .098, .105, 3.2], [.02, .455, .104, .112, 3.2], [.13, .455, .088, .088, 3], [.18, .46, .05, .055, 2.6]], 'alloyD', { seg: 20 }).lathe([[-.128, .001], [-.128, .068], [-.112, .082], [-.09, .082]], 'alloy', 24, 0, .455, -.045).lathe([[.09, .078], [.112, .078], [.126, .062], [.126, .001]], 'alloy', 24, 0, .455, .02);
  for (let i = 0; i < 7; i++) B.box(0, .575 + i * .021, .085 + i * .0045, .072, .0065, .078, 'alloyD', -.21); B.box(0, .745, .122, .066, .034, .078, 'metal', -.21);
  B.tube([V(.03, .715, .195), V(.055, .62, .285), V(.10, .47, .245), V(.13, .475, .04), V(.135, .60, -.20), V(.125, .74, -.36)], [.019, .020, .021, .022, .022, .024], 'metal', 10).loft([[-.86, .915, .036, .040, 2.4], [-.82, .900, .046, .052, 2.4], [-.46, .785, .048, .055, 2.4], [-.38, .755, .030, .032, 2.2]], 'alloy', { seg: 18, x: .128 }).tube([V(.128, .915, -.85), V(.128, .925, -.885)], .017, 'black', 10);
  B.tube([V(0, .80, -.185), V(0, .50, -.30)], .020, 'metal', 8); for (let i = 0; i < 8; i++) B.lathe([[-.006, .032], [0, .040], [.006, .032], [0, .026], [-.006, .032]], 'gold', 14, 0, .77 - i * .030, -.198 - i * .0115);
  B.tube([V(-.055, .485, -.17), V(-.060, .39, D.P[0])], .0065, 'metal', 6).tube([V(-.055, .415, -.17), V(-.060, .29, D.P[0])], .0065, 'metal', 6);
  for (let i = 0; i < 3; i++) B.box(0, .336 - .002 * i, .02 - .11 * i, .092, .004, .058, 'black');
}
function avantiCross(B, D) { const [z0, y0] = [D.asse[0], D.asse[1]], q = (x, y, z) => V(x, y - y0, z - z0), [zA, yA] = D.A;
  for (const s of [-1, 1]) {
    B.tube([q(s * .098, yA + .02, zA - .012), q(s * .098, .70, .615)], .0215, 'alloy', 12).tube([q(s * .098, .68, .625), q(s * .098, 1.115, .395)], .0275, 'gold', 12); piastra(B, [[zA - z0 - .055, yA - y0 - .03], [zA - z0 + .045, yA - y0 + .0], [.655 - z0, .60 - y0], [.605 - z0, .585 - y0]], s * .118, s * .126, 'black');
    B.tube([q(s * .035, 1.135, .385), q(s * .14, 1.155, .375), q(s * .235, 1.205, .325), q(s * .39, 1.21, .262)], .0135, 'metal', 9).tube([q(s * .285, 1.209, .305), q(s * .405, 1.21, .256)], .0185, 'black', 10); piastra(B, [[.36 - z0, 1.17 - y0], [.40 - z0, 1.255 - y0], [.335 - z0, 1.27 - y0], [.27 - z0, 1.24 - y0], [.29 - z0, 1.175 - y0]], s * .40, s * .412, 'paint'); B.tube([q(s * .405, 1.215, .27), q(s * .39, 1.225, .355), q(s * .30, 1.215, .375)], .007, 'black', 6).tube([q(s * .29, 1.205, .325), q(s * .39, 1.203, .315)], .0045, 'metal', 5);
  }
  B.box(0, 1.115 - y0, .395 - z0, .125, .016, .035, 'alloyD', .46).box(0, .925 - y0, .495 - z0, .125, .018, .036, 'alloyD', .46).tube([q(-.10, 1.175, .372), q(.10, 1.175, .372)], .022, 'paint', 10).tube([q(0, .90, .47), q(0, 1.12, .365)], .026, 'alloyD', 10);
  B.loft([[.40 - z0, .845 - y0, .062, .012, 4], [.56 - z0, .868 - y0, .088, .012, 4], [.80 - z0, .845 - y0, .080, .010, 4], [1.02 - z0, .775 - y0, .056, .006, 4]], 'paint', { seg: 16 });
  B.box(0, 1.045 - y0, .515 - z0, .105, .105, .008, 'plate', .30).box(0, .995 - y0, .5275 - z0, .058, .036, .010, 'head', .30).box(0, 1.165 - y0, .465 - z0, .085, .012, .010, 'paint', .30);
}

function telaioEv(B, D) {
  for (const s of [-1, 1]) { // due piastre imbullonate, con gli alleggerimenti passanti
    piastra(B, [[.44, .985], [.47, .86], [.30, .60], [.27, .335], [-.16, .30], [-.27, .42], [-.24, .60], [-.36, .78], [-.31, .84], [-.12, .80], [.12, .885], [.33, .985]], s * .118, s * .126, 'metal', [[.32, .86, .032], [.20, .80, .026], [-.20, .52, .030], [-.19, .40, .022], [.20, .40, .024]]);
    for (const [z, y] of [[.40, .94], [.41, .85], [.25, .60], [.235, .36], [-.13, .335], [-.235, .44], [-.205, .62], [-.31, .795], [.02, .815]]) B.lathe([[s * .126, .013], [s * .134, .013], [s * .137, .008], [s * .137, .001]], 'chrome', 6, 0, y, z);
    piastra(B, [[-.17, .485], [-.18, .37], [D.P[0] - .06, D.P[1] - .035], [D.P[0] - .07, D.P[1] + .035], [-.42, .44]], s * .092, s * .106, 'alloy', [[-.32, .405, .022], [-.44, .375, .018]]); B.lathe([[s * .088, .001], [s * .088, .026], [s * .118, .026], [s * .118, .001]], 'alloyD', 12, 0, D.P[1], D.P[0]);
    B.box(s * .165, .345, -.245, .045, .008, .022, 'metal').tube([V(s * .12, .37, -.24), V(s * .14, .345, -.245)], .010, 'metal', 6); piastra(B, [[-.30, .845], [-.36, .775], [-.62, .895], [-.80, .985], [-.78, 1.005], [-.52, .935]], s * .072, s * .080, 'paint');
    piastra(B, [[.36, .995], [.40, .90], [.14, .82], [-.05, .835], [.04, .955]], s * .112, s * .118, 'paint');
  }
  B.box(0, .56, .045, .108, .215, .165, 'black'); for (let i = 0; i < 8; i++) B.box(0, .38 + i * .051, .045, .1115, .0085, .171, 'gloss'); B.box(0, .56, .212, .055, .14, .006, 'paint').box(0, .66, .2195, .022, .010, .002, 'amber');   // batteria a vista
  B.lathe([[-.112, .001], [-.112, .070], [-.096, .088], [.096, .088], [.112, .070], [.112, .001]], 'alloy', 30, 0, .43, -.185).tube([V(-.110, .465, -.19), V(-.110, .345, D.P[0])], .006, 'black', 6).tube([V(-.110, .385, -.19), V(-.110, .255, D.P[0])], .006, 'black', 6);
  B.loft([[-.02, .868, .070, .040, 3], [.10, .925, .100, .055, 3], [.27, .965, .104, .050, 3], [.37, .965, .070, .035, 3]], 'paint', { seg: 20 }).loft([[-.72, .975, .058, .020, 3], [-.52, .945, .100, .030, 3], [-.22, .872, .108, .036, 3], [-.02, .895, .072, .028, 3]], 'seat', { seg: 18 });
  B.box(0, .985, -.795, .060, .008, .006, 'tail', .3).tube([V(0, .80, -.28), V(0, .47, -.36)], .017, 'metal', 8); for (let i = 0; i < 8; i++) B.lathe([[-.005, .029], [0, .036], [.005, .029], [0, .023], [-.005, .029]], 'paint', 14, 0, .765 - i * .033, -.289 - i * .008);
  B.tube([V(0, .92, -.72), V(0, .70, -.94)], .008, 'black', 6).box(0, .69, -.955, .085, .055, .004, 'plate', .25);
}
function avantiEv(B, D) { const [z0, y0] = [D.asse[0], D.asse[1]], q = (x, y, z) => V(x, y - y0, z - z0), [zA, yA] = D.A;
  for (const s of [-1, 1]) {
    B.tube([q(s * .092, yA + .01, zA - .008), q(s * .092, .62, .558)], .021, 'black', 12).tube([q(s * .092, .60, .567), q(s * .092, 1.0, .385)], .0265, 'alloyD', 12);
    B.tube([q(s * .05, 1.015, .385), q(s * .20, 1.035, .365), q(s * .36, 1.02, .290)], .0125, 'black', 9).tube([q(s * .265, 1.03, .336), q(s * .375, 1.018, .283)], .0175, 'black', 10).tube([q(s * .275, 1.028, .355), q(s * .36, 1.02, .325)], .0045, 'metal', 5).tube([q(s * .385, 1.017, .28), q(s * .425, 1.0, .262)], .008, 'black', 6).lathe([[s * .425 - .004, .001], [s * .425 - .004, .034], [s * .425 + .004, .034], [s * .425 + .004, .001]], 'gloss', 18, 0, .985 - y0, .258 - z0);
  }
  B.box(0, 1.0 - y0, .385 - z0, .115, .014, .034, 'alloyD', .42).box(0, .80 - y0, .475 - z0, .115, .016, .034, 'alloyD', .42).tube([q(0, .78, .455), q(0, 1.0, .355)], .026, 'alloyD', 10);
  piastra(B, [[.555 - z0, .885 - y0], [.50 - z0, 1.03 - y0], [.485 - z0, 1.03 - y0], [.505 - z0, .80 - y0], [.53 - z0, .78 - y0]], -.095, .095, 'paint'); B.box(0, .895 - y0, .5585 - z0, .080, .0075, .004, 'head', -.3).box(0, .845 - y0, .553 - z0, .045, .017, .004, 'head', .4).box(0, 1.045 - y0, .435 - z0, .055, .034, .006, 'gloss', -.7);
  B.loft([[.55 - z0, .61 - y0, .058, .008, 4], [.72 - z0, .635 - y0, .064, .008, 4], [.90 - z0, .565 - y0, .050, .005, 4]], 'paint', { seg: 14 }); for (const s of [-1, 1]) B.tube([q(s * .088, .52, .612), q(s * .06, .625, .66)], .008, 'black', 6);
}

/** Enduro degli anni Ottanta: monocilindrico ad aria, serbatoio a goccia, sella lunga e piatta, due ammortizzatori, marmitta alta. Proporzioni STIMATE, nessun marchio. */
function telaioEnduro(B, D) {
  for (const s of [-1, 1]) {
    B.tube([V(s * .020, .955, .385), V(s * .055, .845, .15), V(s * .100, .770, -.10), V(s * .105, .790, -.45), V(s * .090, .835, -.72)], .0145, 'black', 8);
    B.tube([V(s * .020, .860, .395), V(s * .060, .560, .285), V(s * .090, .300, .17), V(s * .100, .285, -.12), V(s * .100, .440, -.22), V(s * .100, .775, -.20)], .0145, 'black', 8);
    B.tube([V(s * .095, .430, -.20), V(s * .098, D.P[1], D.P[0])], [.021, .017], 'metal', 9); B.lathe([[s * .080, .001], [s * .080, .019], [s * .116, .019], [s * .116, .001]], 'alloy', 12, 0, D.P[1], D.P[0]);
    B.tube([V(s * .128, .355, -.625), V(s * .118, .745, -.475)], .0125, 'chrome', 9); spire(B, [s * .1265, .410, -.604], [s * .120, .690, -.496], 11, .026, .010, 'black');
    B.box(s * .170, .355, -.065, .048, .009, .024, 'black').tube([V(s * .10, .345, -.08), V(s * .145, .350, -.066)], .010, 'metal', 6);
    piastra(B, [[-.12, .775], [-.155, .565], [-.215, .525], [-.355, .575], [-.415, .765]], s * .118, s * .126, 'plate'); B.tube([V(s * .125, .800, -.70), V(s * .175, .800, -.70)], .007, 'black', 6).lathe([[s * .175, .001], [s * .175, .026], [s * .215, .030], [s * .222, .024], [s * .222, .001]], 'amber', 14, 0, .800, -.70);
  }
  /* serbatoio con le ginocchiere, tappo, sella piatta */
  B.loft([[-.085, .885, .070, .048, 2.4], [-.01, .905, .098, .080, 2.4], [.10, .925, .128, .108, 2.4], [.21, .938, .138, .112, 2.4], [.30, .940, .122, .092, 2.3], [.36, .938, .070, .050, 2.2]], 'paint', { seg: 26 }).tube([V(0, 1.030, .172), V(0, 1.056, .170)], .034, 'chrome', 18);
  for (const s of [-1, 1]) piastra(B, [[.00, .945], [.03, .870], [.17, .880], [.27, .930], [.20, .985], [.07, .985]], s * .130, s * .1405, 'plate');
  B.loft([[-.735, .895, .080, .030, 3.4], [-.66, .898, .116, .045, 3.6], [-.36, .882, .124, .046, 3.6], [-.12, .872, .112, .044, 3.4], [.01, .905, .082, .034, 3]], 'seat', { seg: 22 }).tube([V(-.110, .840, -.60), V(-.112, .870, -.84), V(.112, .870, -.84), V(.110, .840, -.60)], .0095, 'black', 8);
  B.loft([[-1.02, .770, .056, .007, 4], [-.90, .812, .082, .010, 4], [-.72, .826, .092, .012, 4], [-.52, .790, .090, .012, 4]], 'plate', { seg: 16 }).loft([[-.935, .845, .036, .026, 3], [-.905, .848, .046, .034, 3], [-.860, .850, .040, .030, 3]], 'black', { seg: 16 }).box(0, .846, -.938, .036, .024, .006, 'tail').box(0, .715, -1.005, .082, .058, .004, 'plate', .22);
  /* motore: carter tondi, cilindro e testa con alette larghe, collettore e marmitta alta */
  B.loft([[-.225, .435, .055, .070, 3], [-.16, .425, .095, .112, 3], [.00, .415, .104, .122, 3], [.13, .415, .090, .100, 3], [.185, .420, .050, .060, 2.6]], 'alloyD', { seg: 22 }).lathe([[-.136, .001], [-.136, .072], [-.120, .090], [-.095, .092]], 'alloy', 26, 0, .425, -.08).lathe([[.095, .098], [.120, .096], [.136, .078], [.136, .001]], 'alloy', 26, 0, .420, .025);
  for (let i = 0; i < 11; i++) B.box(0, .535 + i * .0205, .045 + i * .0035, i > 7 ? .100 : .088, .0055, i > 7 ? .108 : .096, 'alloy', -.17); B.box(0, .642, .064, .058, .118, .062, 'alloyD', -.17).box(0, .765, .083, .060, .018, .070, 'alloy', -.17);
  B.tube([V(.030, .705, .180), V(.045, .690, .262), V(.105, .600, .270), V(.142, .560, .150), V(.146, .575, -.08), V(.142, .650, -.26)], [.019, .020, .020, .021, .022, .024], 'black', 11).loft([[-.79, .795, .030, .030, 2], [-.755, .785, .046, .046, 2], [-.36, .682, .046, .046, 2], [-.27, .655, .026, .026, 2]], 'black', { seg: 20, x: .148 }).tube([V(.148, .797, -.79), V(.148, .808, -.835)], .015, 'metal', 10);
  piastra(B, [[-.36, .745], [-.35, .690], [-.60, .755], [-.61, .805]], .196, .200, 'chrome'); B.box(0, .700, -.045, .040, .040, .045, 'metal', -.17).tube([V(0, .70, -.08), V(0, .705, -.18)], .034, 'black', 12);
  B.tube([V(-.075, .480, -.19), V(-.080, .372, D.P[0])], .0065, 'metal', 6).tube([V(-.075, .395, -.19), V(-.080, .264, D.P[0])], .0065, 'metal', 6).lathe([[-.086, .030], [-.086, .058], [-.076, .058], [-.076, .030]], 'metal', 24, 0, D.P[1], D.P[0]).lathe([[-.060, .001], [-.060, .072], [.058, .076], [.062, .066], [.062, .001]], 'alloy', 24, 0, D.P[1], D.P[0]);
  B.box(0, .285, .09, .085, .005, .130, 'alloyD', -.10).tube([V(-.10, .330, -.10), V(-.150, .245, -.02), V(-.165, .230, .06)], .009, 'metal', 6);
}
function avantiEnduro(B, D) { const [z0, y0] = [D.asse[0], D.asse[1]], q = (x, y, z) => V(x, y - y0, z - z0), [zA, yA] = D.A;
  for (const s of [-1, 1]) {
    B.tube([q(s * .092, yA, zA), q(s * .092, .655, .575)], .0245, 'alloy', 12).tube([q(s * .092, .64, .583), q(s * .092, 1.075, .355)], .0180, 'chrome', 12); spire(B, [s * .092, .655 - y0, .575 - z0], [s * .092, .800 - y0, .500 - z0], 8, .030, .011, 'black');
    B.tube([q(s * .035, 1.100, .345), q(s * .13, 1.125, .335), q(s * .235, 1.165, .285), q(s * .395, 1.165, .215)], .0115, 'black', 9).tube([q(s * .290, 1.165, .260), q(s * .408, 1.165, .210)], .0175, 'black', 10).tube([q(s * .285, 1.168, .292), q(s * .390, 1.162, .270)], .0045, 'metal', 5);
    B.tube([q(s * .245, 1.170, .285), q(s * .285, 1.290, .295)], .0045, 'black', 6).loft([[-.006, .000, .055, .038, 2.4], [.010, .000, .050, .034, 2.4]].map(([z, y, a, b, e]) => [.297 - z0 + z, 1.325 - y0 + y, a, b, e]), 'black', { seg: 16, x: s * .295 });
    B.tube([q(s * .095, .890, .465), q(s * .170, .890, .468)], .006, 'black', 6).lathe([[s * .165, .001], [s * .165, .026], [s * .205, .030], [s * .212, .024], [s * .212, .001]], 'amber', 14, 0, .890 - y0, .470 - z0);
  }
  B.box(0, 1.055 - y0, .368 - z0, .120, .012, .036, 'alloyD', .48).box(0, .845 - y0, .478 - z0, .120, .016, .036, 'alloyD', .48).tube([q(0, .82, .44), q(0, 1.06, .335)], .026, 'black', 10);
  /* faro tondo con ghiera, due strumenti, parafango alto */
  const f = [[.455, .040], [.485, .076], [.530, .090], [.545, .092], [.548, .086]]; f.forEach(([z, a], i) => { if (i) { const [z1, a1] = f[i - 1]; B.loft([[z1 - z0, .965 - y0, a1, a1, 2], [z - z0, .965 - y0, a, a, 2]], i > 2 ? 'chrome' : 'black', { seg: 26 }); } }); B.loft([[.546 - z0, .965 - y0, .084, .084, 2], [.556 - z0, .965 - y0, .050, .050, 2]], 'head', { seg: 26 });
  for (const s of [-1, 1]) B.loft([[.395 - z0, 1.120 - y0, .036, .036, 2], [.435 - z0, 1.105 - y0, .038, .038, 2]], 'black', { seg: 18, x: s * .045 });
  B.loft([[.36 - z0, .755 - y0, .050, .008, 4], [.52 - z0, .800 - y0, .070, .011, 4], [.76 - z0, .805 - y0, .074, .010, 4], [1.00 - z0, .735 - y0, .058, .006, 4]], 'plate', { seg: 16 });
}

/** Sportiva scoperta con motore bicilindrico a L e telaio a traliccio. Proporzioni STIMATE, nessun marchio. */
function telaioSportiva(B, D) {
  for (const s of [-1, 1]) {
    const a = [s * .045, .935, .375], b = [s * .060, .800, .425], c = [s * .150, .845, .130], d = [s * .150, .690, .175], e = [s * .135, .765, -.120], f = [s * .125, .580, -.090], g = [s * .110, .430, -.215];
    colla(B, [[a, c], [b, d], [a, d], [b, c], [c, e], [d, f], [c, f], [d, e], [e, f], [e, g], [f, g]], .0135, 'paint');
    B.tube([V(...e), V(s * .100, .855, -.45), V(s * .070, .925, -.72)], .0115, 'black', 7).tube([V(s * .115, .620, -.15), V(s * .080, .890, -.60)], .0100, 'black', 7);
    piastra(B, [[-.17, .485], [-.19, .365], [-.42, .300], [D.P[0] - .055, D.P[1] - .035], [D.P[0] - .060, D.P[1] + .035], [-.46, .420]], s * .100, s * .122, 'alloyD', [[-.33, .385, .028], [-.46, .352, .020]]); B.lathe([[s * .098, .001], [s * .098, .030], [s * .132, .030], [s * .132, .001]], 'alloy', 14, 0, D.P[1], D.P[0]);
    piastra(B, [[-.185, .455], [-.20, .330], [-.265, .360], [-.300, .430]], s * .126, s * .134, 'alloyD'); B.box(s * .168, .345, -.275, .042, .008, .020, 'metal').tube([V(s * .13, .375, -.25), V(s * .145, .345, -.272)], .009, 'metal', 6);
    B.loft([[-.905, .915, .036, .036, 2], [-.885, .910, .050, .050, 2], [-.50, .792, .052, .052, 2], [-.44, .770, .030, .030, 2]], 'metal', { seg: 20, x: s * .085 }).loft([[-.915, .918, .022, .022, 2], [-.900, .914, .034, .034, 2]], 'black', { seg: 16, x: s * .085 });
    B.tube([V(s * .085, .775, -.46), V(s * .110, .640, -.335), V(s * .085, .500, -.300)], .019, 'metal', 10);
  }
  /* serbatoio scolpito, sella e codino raccolto */
  B.loft([[-.165, .840, .072, .036, 2.6], [-.08, .872, .100, .068, 2.6], [.05, .920, .142, .100, 2.7], [.18, .945, .158, .108, 2.8], [.29, .940, .138, .086, 2.7], [.36, .925, .076, .044, 2.4]], 'paint', { seg: 28 }).tube([V(0, 1.020, .142), V(0, 1.054, .138)], .031, 'alloyD', 18);
  B.loft([[-.50, .885, .100, .026, 3], [-.38, .848, .120, .030, 3.2], [-.22, .820, .108, .032, 3.2], [-.10, .850, .074, .026, 3]], 'seat', { seg: 20 }).loft([[-.86, .985, .030, .014, 2.6], [-.76, .972, .070, .034, 2.8], [-.60, .930, .104, .052, 3], [-.46, .888, .108, .046, 3], [-.38, .855, .080, .024, 3]], 'paint', { seg: 22 }).box(0, .984, -.864, .026, .010, .004, 'tail', .3);
  /* motore a L: carter, cilindro avanti quasi orizzontale e cilindro dietro quasi verticale, coperchi cinghie */
  B.loft([[-.27, .445, .060, .085, 3], [-.20, .430, .105, .125, 3], [-.02, .405, .115, .130, 3], [.10, .400, .095, .110, 3], [.15, .405, .060, .070, 2.6]], 'alloyD', { seg: 22 }).lathe([[-.146, .001], [-.146, .066], [-.130, .084], [-.100, .086]], 'alloy', 26, 0, .420, -.13).lathe([[.100, .100], [.130, .098], [.146, .080], [.146, .001]], 'alloy', 28, 0, .415, -.10);
  for (let i = 0; i < 8; i++) { B.box(0, .425 + i * .003, .150 + i * .021, .086, .082, .0055, 'alloyD', -.12); B.box(0, .545 + i * .021, -.055 - i * .003, .086, .0055, .080, 'alloyD', .14); }
  B.box(0, .452, .345, .078, .076, .040, 'alloy', -.12).box(0, .735, -.080, .078, .040, .074, 'alloy', .14); piastra(B, [[.375, .505], [.375, .420], [.10, .350], [-.02, .390], [-.01, .480], [.12, .470]], .098, .110, 'black'); piastra(B, [[-.005, .480], [-.110, .470], [-.145, .760], [-.030, .765]], .098, .110, 'black');
  B.tube([V(.030, .385, .345), V(.045, .300, .330), V(.055, .235, .180), V(.060, .230, -.12), V(.085, .330, -.31), V(.085, .510, -.300)], .0205, 'metal', 11).tube([V(0, .740, -.150), V(-.045, .700, -.235), V(-.085, .510, -.300)], .0205, 'metal', 11).box(0, .610, .385, .118, .070, .012, 'gloss', -.20);
  B.loft([[-.02, .235, .070, .020, 3], [.14, .262, .105, .050, 3], [.29, .315, .110, .070, 3], [.37, .350, .080, .040, 3]], 'paint', { seg: 20 });
  B.tube([V(0, .770, -.235), V(0, .470, -.33)], .018, 'gold', 8); spire(B, [0, .745, -.243], [0, .505, -.319], 8, .034, .012, 'gloss');
  B.tube([V(-.112, .480, -.20), V(-.112, .392, D.P[0])], .0065, 'metal', 6).tube([V(-.112, .390, -.20), V(-.112, .240, D.P[0])], .0065, 'metal', 6).tube([V(0, .905, -.76), V(0, .705, -.925)], .008, 'black', 6).box(0, .690, -.940, .085, .055, .004, 'plate', .25);
}
function avantiSportiva(B, D) { const [z0, y0] = [D.asse[0], D.asse[1]], q = (x, y, z) => V(x, y - y0, z - z0), [zA, yA] = D.A;
  for (const s of [-1, 1]) {
    B.tube([q(s * .100, yA + .01, zA - .010), q(s * .100, .60, .578)], .0215, 'alloy', 12).tube([q(s * .100, .58, .588), q(s * .100, 1.0, .395)], .0275, 'gold', 14); piastra(B, [[zA - z0 - .085, yA - y0 + .075], [zA - z0 - .025, yA - y0 + .115], [zA - z0 + .000, yA - y0 + .065], [zA - z0 - .050, yA - y0 + .030]], s * .070, s * .108, 'gold');
    B.tube([q(s * .05, 1.010, .395), q(s * .19, 1.025, .378), q(s * .36, .990, .305)], .0130, 'black', 9).tube([q(s * .260, 1.010, .350), q(s * .378, .986, .297)], .0175, 'black', 10).tube([q(s * .270, 1.008, .372), q(s * .365, .990, .342)], .0045, 'metal', 5);
    B.tube([q(s * .230, 1.030, .368), q(s * .300, 1.130, .392)], .0055, 'black', 6).loft([[.385 - z0, 1.155 - y0, .054, .030, 2.6], [.400 - z0, 1.155 - y0, .046, .024, 2.6]], 'black', { seg: 16, x: s * .325 });
  }
  B.box(0, 1.0 - y0, .392 - z0, .125, .014, .036, 'alloyD', .42).box(0, .80 - y0, .485 - z0, .125, .018, .036, 'alloyD', .42).tube([q(0, .78, .46), q(0, 1.0, .36)], .026, 'alloyD', 10);
  const f = [[.470, .045], [.505, .080], [.555, .094], [.570, .095], [.573, .089]]; f.forEach(([z, a], i) => { if (i) { const [z1, a1] = f[i - 1]; B.loft([[z1 - z0, .915 - y0, a1, a1, 2], [z - z0, .915 - y0, a, a, 2]], i > 2 ? 'alloyD' : 'gloss', { seg: 26 }); } }); B.loft([[.571 - z0, .915 - y0, .087, .087, 2], [.580 - z0, .915 - y0, .050, .050, 2]], 'head', { seg: 26 }).box(0, 1.050 - y0, .455 - z0, .062, .034, .008, 'gloss', -.6);
  B.loft([[.50 - z0, .590 - y0, .062, .010, 3.4], [.62 - z0, .628 - y0, .074, .012, 3.4], [.80 - z0, .618 - y0, .072, .010, 3.4], [.93 - z0, .540 - y0, .052, .006, 3.4]], 'paint', { seg: 16 });
}
const FORME = { cross: [telaioCross, avantiCross, 0x1c56b5], motoev: [telaioEv, avantiEv, 0x23262a], enduro: [telaioEnduro, avantiEnduro, 0xe6e2d6], sportiva: [telaioSportiva, avantiSportiva, 0x17181a] };

export const specialeDueRuote = id => id in DUE;
/** Le stesse moto lasciate in sosta: una maglia sola con lo sterzo girato, nel formato della flotta. Da lontano i vertici vicini si fondono, così pesano poco. */
export function mettiMotoInSosta() {
  const NOMI = ['position', 'normal', 'uv', 'color', 'k'], PASSI = { position: 3, normal: 3, uv: 2, color: 3, k: 4 };
  const unisci = P => { let n = 0, m = 0; for (const [g] of P) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; } const o = new THREE.BufferGeometry(), B = {}, ix = new Uint32Array(m); for (const a of NOMI) B[a] = new Float32Array(n * PASSI[a]); let v = 0, i = 0;
    for (const [g, M] of P) { const q = g.clone().applyMatrix4(M), c = q.attributes.position.count; for (const a of NOMI) { const A = q.attributes[a]; for (let j = 0; j < c; j++) for (let e = 0; e < PASSI[a]; e++) B[a][(v + j) * PASSI[a] + e] = A ? A.getComponent(j, e) : a === 'uv' ? e ? .0009 : .9991 : a === 'color' ? 1 : 0; } const L = q.index ? q.index.count : c; for (let j = 0; j < L; j++) ix[i + j] = v + (q.index ? q.index.getX(j) : j); v += c; i += L; }
    for (const a of NOMI) o.setAttribute(a, new THREE.BufferAttribute(B[a], PASSI[a])); o.setIndex(new THREE.BufferAttribute(ix, 1)); o.computeBoundingSphere(); return o; };
  const fondi = (g, s) => { const p = g.attributes.position, k = g.attributes.k, c = g.attributes.color, m = new Map(), su = new Uint32Array(p.count), t = []; for (let i = 0; i < p.count; i++) { const h = [Math.round(p.getX(i) / s), Math.round(p.getY(i) / s), Math.round(p.getZ(i) / s), Math.round(k.getX(i)), Math.round(c.getX(i) * 6)].join(); let j = m.get(h); if (j === undefined) m.set(h, j = i); su[i] = j; }
    for (let i = 0; i < g.index.count; i += 3) { const a = su[g.index.getX(i)], b = su[g.index.getX(i + 1)], d = su[g.index.getX(i + 2)]; if (a !== b && b !== d && a !== d) t.push(a, b, d); } const usati = new Map(), ix = t.map(i => { let j = usati.get(i); if (j === undefined) usati.set(i, j = usati.size); return j; }), o = new THREE.BufferGeometry(), V_ = [...usati.keys()]; for (const a of NOMI) { const A = g.attributes[a], e = PASSI[a], q = new Float32Array(V_.length * e); V_.forEach((i, j) => { for (let x = 0; x < e; x++) q[j * e + x] = A.getComponent(i, x); }); o.setAttribute(a, new THREE.BufferAttribute(q, e)); } o.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); o.computeVertexNormals(); o.computeBoundingSphere(); return o; };
  for (const id in DUE) { const nome = id + 'F'; if (CARR[nome + '_a']) continue; const D = DUE[id], [telaio, avanti] = FORME[id], B = new Builder(), F = new Builder(); telaio(B, D); avanti(F, D);
    const asse = new THREE.Group(), steer = new THREE.Group(), dritto = new THREE.Group(), ant = new THREE.Group(), post = new THREE.Group(); asse.position.set(0, D.asse[1], D.asse[0]); asse.rotation.x = -D.asse[2]; steer.rotation.y = .42; dritto.rotation.x = D.asse[2]; asse.add(steer); steer.add(dritto); dritto.add(ant); ant.position.set(0, D.A[1] - D.asse[1], D.A[0] - D.asse[0]); post.position.set(0, D.P[1], D.P[0]); asse.updateMatrixWorld(true); post.updateMatrixWorld(true);
    const g = unisci([[B.geometry(), new THREE.Matrix4()], [F.geometry(), dritto.matrixWorld], [RUOTE[id][0](D), ant.matrixWorld], [RUOTE[id][1](D), post.matrixWorld]]); CARR[nome + '_a'] = g; CARR[nome + '_b'] = fondi(g, .016); CARR[nome + '_c'] = fondi(g, .045);
    g.computeBoundingBox(); const b = g.boundingBox; STYLES[nome] = { L: b.max.z - b.min.z, W: .62, H: b.max.y, R: D.P[2], wf: D.A[0], wr: D.P[0], track: 0, fermo: true, stampella: true, nostra: true }; }
}
export function motoSpeciale(id, persona) {
  const D = DUE[id], m = vehicleMaterial(D.colore, true), G = new THREE.Group(), body = new THREE.Group(), asse = new THREE.Group(), steer = new THREE.Group(), dritto = new THREE.Group(), rider = new THREE.Group(), B = new Builder(), F = new Builder(), [telaio, avanti, tinta] = FORME[id];
  G.add(body); asse.position.set(0, D.asse[1], D.asse[0]); asse.rotation.x = -D.asse[2]; dritto.rotation.x = D.asse[2]; asse.add(steer); steer.add(dritto); telaio(B, D); avanti(F, D); body.add(maglia(B.geometry(), m), rider, asse); dritto.add(maglia(F.geometry(), m));
  const gira = (g, x, y, z, padre) => { const w = new THREE.Group(); w.add(maglia(g, m)); w.position.set(x, y, z); padre.add(w); return w; };
  const wFront = gira(RUOTE[id][0](D), 0, D.A[1] - D.asse[1], D.A[0] - D.asse[0], dritto), wRear = gira(RUOTE[id][1](D), 0, D.P[1], D.P[0], body);
  rider.add(persona.G); G.updateMatrixWorld(true); const [px, py, pz] = D.piedi, mani = impugna(rider, dritto, D.mani); let curvo = D.schiena; const posa = schiena => siedi(persona, { bacino: D.sella, schiena: curvo = schiena === undefined ? curvo : schiena ?? D.schiena, mani: mani(), piedi: [V(px, py, pz), V(-px, py, pz)], capo: D.capo }); posa();
  const h = mettiCasco(persona, body, tinta);
  return { G, body, steer, wFront, wRear, rider, persona, posa, casco: h, lamp: lampOf(m.userData.u.uHead), tail: lampOf(m.userData.u.uTail), mats: [m, h.material, ...persona.mats], ruote: { yA: D.A[1], zA: D.A[0], RA: D.A[2], yP: D.P[1], zP: D.P[0], RP: D.P[2] } };
}

/** Carrozzerie elettriche (Blender): COLOR_0 = (vernice, ruvidità, metallo, luce/2), COLOR_1 = tinta per ombra. */
export function usaElettrici(gltf) {
  const S = gltf.scene; S.updateMatrixWorld(true); S.traverse(o => { if (o.userData?.stili) for (const [k, v] of Object.entries(JSON.parse(o.userData.stili))) STYLES[k] = { ...v, nostra: true }; });
  S.traverse(o => { if (!o.isMesh) return; const nome = [o.name, o.parent?.name].find(n => /_[abc]$/.test(n || '')); if (!nome) return; const A = o.geometry.attributes, n = A.position.count, f = (a, k, m = 1) => { const q = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) q[i * k + j] = a.getComponent(i, j) * (j === 3 ? m : 1); return new THREE.BufferAttribute(q, k); }, g = new THREE.BufferGeometry();
    g.setAttribute('position', f(A.position, 3)); g.setAttribute('normal', f(A.normal, 3)); g.setAttribute('k', f(A.color, 4, 2)); g.setAttribute('color', f(A.color_1, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => i % 2 ? .0009 : .9991), 2)); g.setIndex(o.geometry.index.clone()); g.applyMatrix4(o.matrixWorld); g.computeBoundingSphere(); CARR[nome] = g; });
}

/** Quadricottero a cabina, sul disegno aperto di un drone passeggeri (Apache 2.0): quattro bracci a X, due rotori sovrapposti per braccio, cabina a uovo, tetto solare, pattini. Origine a terra. */
export const DRONE = { L: 2.5, H: 2.05, braccio: 1.62, rotore: 1.18, alto: 1.83 };
export function droneModel(colore = 0xeef0ee) {
  const m = vehicleMaterial(colore, true), G = new THREE.Group(), body = new THREE.Group(), B = new Builder(), D = DRONE, eliche = []; G.add(body); body.position.y = 1;   /* perno a mezza altezza: l'assetto gira attorno al baricentro */
  // cabina: uovo allungato, vetro davanti e di lato, cornice nera, fascia arancio
  const S = [[-1.18, 1.02, .16, .14, 2], [-1.08, 1.02, .34, .32, 2.1], [-.85, 1.03, .54, .52, 2.2], [-.50, 1.05, .665, .665, 2.3], [-.05, 1.07, .70, .72, 2.35], [.40, 1.05, .665, .685, 2.3], [.78, 1.00, .55, .56, 2.2], [1.06, .94, .37, .37, 2.1], [1.20, .90, .17, .16, 2]];
  B.loft(S, (i, j) => { const su = j > .015 && j < .485, fascia = j > .015 && j < .06 || j > .44 && j < .485; if (su && i >= 4) return i > 7 ? 'black' : 'glass'; if (su && !fascia && i >= 2) return 'glass'; return su && i >= 2 || i >= 1 && (j > .94 || j < .015 || j > .485 && j < .56) ? 'black' : 'paint'; }, { seg: 48 });
  for (const s of [-1, 1]) { B.tube([V(s * .02, 1.70, .72), V(s * .30, 1.70, .34), V(s * .50, 1.55, -.05), V(s * .685, 1.10, -.10), V(s * .60, .62, -.08)], .022, 'paint', 8).tube([V(s * .56, 1.50, -.48), V(s * .665, 1.08, -.52), V(s * .56, .62, -.50)], .016, 'black', 6).box(s * .702, 1.0, -.22, .008, .013, .07, 'chrome'); }
  // tetto solare e castello dei bracci
  B.box(0, 1.775, -.12, .34, .018, .42, 'gloss'); for (let i = -2; i <= 2; i++) B.box(i * .13, 1.7945, -.12, .003, .001, .41, 'metal'); for (let i = -3; i <= 3; i++) B.box(0, 1.7945, -.12 + i * .115, .335, .001, .003, 'metal'); B.box(0, 1.735, -.12, .30, .03, .36, 'black');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * D.braccio, z = sz * D.braccio; B.tube([V(sx * .16, 1.70, sz * .20 - .10), V(sx * .62, 1.72, sz * .66 - .03), V(x, 1.70, z)], [.068, .054, .040], 'paint', 12, 1, .72).tube([V(x - sx * .24, 1.702, z - sz * .24), V(x, 1.70, z)], [.050, .046], 'amber', 12);
    for (const k of [-1, 1]) B.tube([V(x, 1.70, z), V(x, 1.70 + k * .10, z)], [.062, .055], 'alloyD', 16).tube([V(x, 1.70 + k * .10, z), V(x, 1.70 + k * .155, z)], .016, 'chrome', 8); B.box(x + sx * .045, 1.70, z + sz * .045, .012, .012, .012, sz > 0 ? 'head' : 'tail');
  }
  // pattini, luci
  for (const s of [-1, 1]) { B.tube([V(s * .66, .10, 1.02), V(s * .70, .045, .84), V(s * .70, .045, -.84), V(s * .66, .10, -1.0)], .032, 'black', 9); for (const z of [-.52, .52]) B.tube([V(s * .36, .50, z * .92), V(s * .56, .34, z), V(s * .70, .05, z)], [.034, .028, .026], 'paint', 9); }
  B.box(0, .66, 1.135, .13, .022, .012, 'head', -.5).box(0, .95, -1.19, .10, .018, .008, 'tail');
  body.add(maglia(B.geometry(0, -1, 0), m));
  // eliche: tre pale rastremate con svergolamento; in volo diventano un disco velato
  const E = new Builder(); E.lathe([[-.018, .001], [-.018, .050], [.018, .050], [.026, .020], [.026, .001]], 'alloyD', 16); const q = E.p.length; for (let i = 0; i < q; i += 3) { const x = E.p[i]; E.p[i] = -E.p[i + 1]; E.p[i + 1] = x; const n = E.n[i]; E.n[i] = -E.n[i + 1]; E.n[i + 1] = n; }
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832, M = new THREE.Matrix4().makeRotationY(a), R = D.rotore; E.loft([[.03, 0, .028, .014, 2], [.16, .004, .055, .010, 2.4], [.42, .006, .070, .007, 2.4], [.80, .008, .050, .005, 2.4], [R - .14, .010, .036, .004, 2.4]], 'black', { seg: 12, M }).loft([[R - .14, .010, .036, .0042, 2.4], [R - .02, .012, .024, .0035, 2.4], [R, .012, .008, .002, 2.2]], 'amber', { seg: 12, M }); }
  const pala = E.geometry(), velo = new THREE.MeshBasicMaterial({ color: 0x20262a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), anello = new THREE.RingGeometry(.10, D.rotore, 48, 1).rotateX(-Math.PI / 2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const k of [-1, 1]) { const g = new THREE.Group(); g.position.set(sx * D.braccio,   .70 + k * .162, sz * D.braccio); const e = maglia(pala, m), v = new THREE.Mesh(anello, velo); e.rotation.y = sx * .7 + sz + k * .5; v.renderOrder = 60; g.add(e, v); body.add(g); eliche.push({ e, v, d: sx * sz }); }
  return { G, body, mats: [m], lamp: lampOf(m.userData.u.uHead), tail: lampOf(m.userData.u.uTail),
    /** giri 0..1 */
    gira(giri, dt) { for (const { e, v, d } of eliche) { e.rotation.y += d * giri * 46 * dt; v.visible = giri > .12; } velo.opacity = .20 * Math.min(1, Math.max(0, giri - .1) * 1.4); } };
}
