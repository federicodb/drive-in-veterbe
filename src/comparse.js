// Chi si incontra per strada: età, abiti, cose che porta e modo di fare. Solo descrizioni e piccoli oggetti; il movimento sta in life.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Palette street-style italiano 2026/2027 (quiet luxury quotidiano, sartoriale rilassato, neutri eleganti e toni naturali)
const TESSUTI = {
  ragazzi: [0x1c1e22, 0xedeae2, 0x263448, 0x4b5648, 0x6b2f35, 0x9c8b76, 0x3b3f47, 0xc7bfb2],
  adulti: [0x1f2530, 0xd8d2c6, 0x8a7459, 0x36443a, 0x5c2c30, 0x454950, 0x2a394c, 0xb8a892, 0x52453b, 0x2f3136],
  anziani: [0x3d4652, 0x6b5f50, 0x2c3642, 0x7e786e, 0x593736, 0xa89e8c, 0x404c42]
};
const CALZONI = {
  ragazzi: [0x243146, 0x191b1f, 0x6e6658, 0x3d444e, 0x9a8f7d],
  adulti: [0x1c2028, 0x253042, 0x423b32, 0x524c42, 0x32373b, 0x8f8574],
  anziani: [0x333538, 0x4c4338, 0x272e3a, 0x5e574c]
};
const CHIOME = { ragazzi: [0x2a1d16, 0x4a3222, 0x8a6238, 0x17120f, 0x6a4630], adulti: [0x2c1f18, 0x3a2a1e, 0x6a4630, 0x9a7446, 0x17120f], anziani: [0xb9b4aa, 0xd2cec6, 0x8f8b84, 0xe4e1da] };
// eta: fascia; veste: 'fisso' = l'abito non accetta tinte sopra (giacche, tute fotografate)
const TIPI = {
  uomo1: { eta: 'adulti', fisso: true }, uomo2: { eta: 'adulti' }, uomo3: { eta: 'anziani', fisso: true }, uomo4: { eta: 'adulti', pelle: 0x5d3b2a }, uomo5: { eta: 'anziani', fisso: true }, uomo6: { eta: 'ragazzi' }, uomo7: { eta: 'adulti', fisso: true, lavora: true },
  donna1: { eta: 'adulti' }, donna2: { eta: 'adulti' }, donna3: { eta: 'anziani' }, donna4: { eta: 'ragazzi' }, donna5: { eta: 'adulti', pelle: 0x5d3b2a, sport: true }
};
// cappotti, trench e piumini invernali 2027: cammello, blu navy, antracite, nero, verde bosco, bordeaux, tortora
const PESANTI = [0x1c222d, 0x16171a, 0x8d7252, 0x2f3a31, 0x4f2328, 0x3d4147, 0x263445, 0x766c5e, 0x352a24, 0xa89b88];
const caso = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); }, uno = (T, r) => T[Math.min(T.length - 1, r * T.length | 0)];

const CHIOME_SCURE = [0x120f0d, 0x1a1512, 0x241c17];
// Carnagioni autentiche per la zona multiculturale San Faustino – Piazza della Rocca – Sacrario – Porta Fiorentina – Chalet
// (comunità africana sub-sahariana, sud-asiatica/Bangladesh, nordafricana)
const PELLI_MULTI = {
  africa: [0x3d2417, 0x4b2d1d, 0x593623],
  bangla: [0x764f37, 0x865c42, 0x69452f],
  nordafrica: [0xa37557, 0x95684b, 0xb08264],
};
const statura = (donna, eta, a, b) => (donna ? { ragazzi: 1.63, adulti: 1.62, anziani: 1.56 } : { ragazzi: 1.76, adulti: 1.75, anziani: 1.69 })[eta] + .02 + Math.max(-.13, Math.min(.13, .06 * Math.sqrt(-2 * Math.log(a + 1e-6)) * Math.cos(6.2832 * b)));
/** alt: altezza del modello in metri. Descrizione dell'i-esimo passante con il corpo `n`: tinte, aspetto, statura, andatura, oggetti, abitudini. Stesso indice, stessa persona. */
export function comparsa(n, i, alt = 0, gradi = 20, zona = null) {
  const T = TIPI[n] || { eta: 'adulti' }, r = k => caso(i + 1, k), vecchio = T.eta === 'anziani', giovane = T.eta === 'ragazzi', corre = T.sport ? r(1) < .7 : !vecchio && !T.lavora && r(1) < .07;
  // Nella fascia San Faustino / Piazza della Rocca / Sacrario / Porta Fiorentina / Chalet: forte presenza africana, bengalese e nordafricana (~60%) accanto ai residenti
  let pelle = T.pelle, chioma = uno(CHIOME[T.eta], r(5)), etnia = null;
  if (zona === 'multi' && !vecchio && r(19) < .62) {
    const qm = r(20);
    etnia = qm < .38 ? 'africa' : qm < .72 ? 'bangla' : 'nordafrica';
    pelle = uno(PELLI_MULTI[etnia], r(21));
    chioma = uno(CHIOME_SCURE, r(22));
  } else if (zona === 'africa' || zona === 'bangla' || zona === 'nordafrica') {
    etnia = zona; pelle = uno(PELLI_MULTI[etnia], r(21)); chioma = uno(CHIOME_SCURE, r(22));
  }
  const motivo = T.fisso || corre ? 0 : r(2) < .86 ? 0 : 3;   // stile 2027: tinta unita pulita o raro spezzato tono-su-tono (niente righe o scacchi procedurali)
  const c = { etnia, tinte: { sopra: T.fisso ? null : gradi < 15 && r(16) < .85 ? uno(PESANTI, r(3)) : uno(TESSUTI[T.eta], r(3)), sotto: T.lavora || T.sport ? null : uno(CALZONI[T.eta], r(4)), capelli: chioma }, aspetto: { corte: !T.fisso && !vecchio && r(6) < (gradi > 24 ? .85 : gradi > 18 ? .4 : 0) + (corre && gradi > 9 ? .5 : 0), corti: !vecchio && !T.fisso && (corre ? gradi > 12 : gradi > 21 && r(7) < (giovane ? .45 : .15)), coperto: gradi < 15 ? corre && gradi > 9 ? 1 : 2 : gradi < 22 && !corre ? 1 : 0, motivo, due: gradi < 15 ? uno(PESANTI, r(8)) : uno(TESSUTI[T.eta], r(8)), pelle },
    // statura vera: medie italiane per sesso ed età (STIMATE da dati ISTAT: adulti 1,75 e 1,62), scarto 6 cm, scarpe comprese; il corpo si porta a quella misura con una sola scala
    scala: alt ? statura(n[0] === 'd', T.eta, r(9), r(15)) / alt : 1, v: corre ? 2.7 + r(10) * .6 : vecchio ? .7 + r(10) * .25 : giovane ? 1.25 + r(10) * .4 : 1.05 + r(10) * .5, corre, curvo: vecchio ? .06 + r(11) * .10 : 0, cose: [], fermo: vecchio ? 'guarda' : 'telefono', cammina: null, pausa: vecchio ? 1.8 : corre ? 0 : 1 };
  // Niente cappelli/oggetti strani in testa: solo accessori urbani contemporanei 2027 (zaino minimal, tracolla, spesa, cellulare, bastone per anziani)
  const q = r(12); if (vecchio) { if (q < .38) { c.cose.push('bastone'); c.cammina = 'bastone'; } else if (q < .65) c.cose.push('spesa'); }
  else if (corre) { /* runner leggero, nulla in testa */ }
  else if (giovane) { if (q < .52) c.cose.push('zaino'); else if (q < .70) c.cose.push('tracolla'); if (r(14) < .3) c.cammina = 'telefono'; }
  else if (T.lavora) { c.fermo = 'chiama'; }
  else { if (q < .22) { c.cose.push('zaino'); c.fermo = 'guarda'; } else if (q < .48) c.cose.push('spesa'); else if (q < .76) c.cose.push('tracolla'); if (r(14) < .2) { c.cammina = 'chiama'; c.fermo = 'chiama'; } }
  if (c.fermo === 'telefono' || c.fermo === 'chiama' || c.cammina === 'telefono') c.cose.push('cellulare');
  return c;
}

// ---- oggetti: pochi triangoli, un disegno a persona e solo da vicino
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
const tinta = (g, h, k = 1) => { const c = new THREE.Color(h).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const tondo = (w, h, d, x, y, z, c, k) => { const g = new THREE.SphereGeometry(1, 12, 8), p = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** .45; for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * w / 2 + x, f(p.getY(i)) * h / 2 + y, f(p.getZ(i)) * d / 2 + z); g.computeVertexNormals(); return tinta(g, c, k); };
const cil = (a, b, h, x, y, z, c, rx = 0) => tinta(new THREE.CylinderGeometry(a, b, h, 8).rotateX(rx).translate(x, y, z), c);
const TINTE = [0x1c1e22, 0x2b3442, 0x4b3f35, 0x353d34, 0x6b5c4c, 0xc7bfb2];
const COSE = {
  zaino: ['spine_03', c => mergeGeometries([tondo(.29, .42, .17, 0, 1.20, -.20, c), tondo(.22, .18, .07, 0, 1.11, -.295, c, .8), cil(.012, .012, .34, -.11, 1.26, .115, 0x1a1b1e), cil(.012, .012, .34, .11, 1.26, .115, 0x1a1b1e)])],
  tracolla: ['pelvis', c => mergeGeometries([tondo(.10, .22, .28, -.235, .95, .02, c), tinta(new THREE.TorusGeometry(.33, .009, 5, 18).scale(.72, 1.05, 1).rotateY(.1).rotateZ(-.5).translate(0, 1.18, 0), c, .7)])],
  spesa: ['hand_l', c => mergeGeometries([tondo(.13, .31, .27, 0, -.30, 0, c), cil(.005, .005, .13, 0, -.10, .055, 0x3a3a3a, -.35), cil(.005, .005, .13, 0, -.10, -.055, 0x3a3a3a, .35)])],
  bastone: ['hand_r', () => mergeGeometries([cil(.0105, .009, .88, 0, -.43, .01, 0x4a2f1c), cil(.013, .013, .13, 0, .012, .02, 0x3a2415, Math.PI / 2)])],
  cellulare: ['hand_r', () => tinta(new THREE.BoxGeometry(.072, .148, .009).rotateX(-.6).translate(.01, .03, .055), 0x0b0c0f)],
  bicchiere: ['hand_r', () => mergeGeometries([cil(.036, .028, .12, .01, .03, .05, 0xd8c8a8), cil(.033, .027, .075, .01, .015, .05, 0xc27b2b)])],
  berretto: ['head', c => mergeGeometries([tinta(new THREE.SphereGeometry(.118, 14, 7, 0, 6.2832, 0, 1.5).scale(.93, .92, 1.1).translate(0, .105, .012), c), tinta(new THREE.CylinderGeometry(.09, .09, .008, 14, 1, false, -1.45, 2.9).scale(1, 1, 1.35).translate(0, .112, .085), c, .85)])],
  coppola: ['head', c => mergeGeometries([tondo(.235, .085, .30, 0, .155, .02, 0x4c463c), tinta(new THREE.CylinderGeometry(.085, .085, .009, 14, 1, false, -1.4, 2.8).scale(1, 1, 1.2).translate(0, .128, .085), 0x3d382f)])]
};
/** Attacca gli oggetti alle ossa nella posa ferma. Torna la lista delle maglie. */
export function vesti(M, C, i) {
  M.animate(0, 0, false, .016, 0); M.G.updateMatrixWorld(true); const o = [], p = new THREE.Vector3();
  for (const [j, n] of C.cose.entries()) { const [osso, fai] = COSE[n], m = new THREE.Mesh(fai(TINTE[(i * 3 + j) % TINTE.length]), mat), B = M.bones[osso], k = M.bones.head.getWorldPosition(p).y / 1.6; m.name = n; M.G.add(m);
    if (/hand|head/.test(osso)) { B.getWorldPosition(p); M.G.worldToLocal(p); m.position.copy(p); } else m.scale.set(1, k, 1); m.castShadow = n === 'zaino' || n === 'spesa'; m.updateMatrixWorld(true); B.attach(m); if (n === 'cellulare') m.visible = false; o.push(m); }
  return o;
}
