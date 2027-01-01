// Luoghi simbolo modellati lato per lato (tools/blender/landmark.py): piazza del Plebiscito, piazza delle Erbe, via Saffi; nelle frazioni la basilica della Quercia e Villa Lante.
// Ogni facciata prende il posto del lato generico della stessa casa; fisica, sagome lontane e visibilità restano quelle dell'impronta rilevata.
import * as THREE from 'three';
import { loadModel } from './assets.js';
import { opaco, ringhiera, decodifica } from './palazzi.js';
import { gemello } from './render/ombre.js';

const RECINTI = /^Rec/;                                                                  // lame vere solo da vicino: poi un velo con la copertura esatta, che non sfarfalla
const VOLUMI = new Set(['TeaP']);                                            // hanno anche un tetto: restano in tre dimensioni a ogni distanza
let FRONTI = [], TAV = null;                                                             // { nome, a, b, L, u, muro, sol, fronte }
export async function caricaLandmark() {
  try {
    const g = await loadModel('landmark'); g.scene.updateMatrixWorld(true); FRONTI = [];
    g.scene.traverse(o => { const t = o.userData.lm; if (!t) return; const d = JSON.parse(t), L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]); FRONTI.push({ ...d, nome: o.name.slice(1, -2), L, u: [(d.b[0] - d.a[0]) / L, (d.b[1] - d.a[1]) / L] }); });
    // prospetti lontani cotti dal modello (tools/landmark_cuoci.mjs): se mancano o sono vecchi, da lontano resta un muro cieco della tinta giusta
    try { const base = import.meta.env?.BASE_URL ?? '/', d = await (await fetch(base + 'data/landmark-lontani.json')).json(), t = await new THREE.TextureLoader().loadAsync(base + 'assets/models/landmark-lontani.webp'); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TAV = { t, lato: d.lato }; for (const f of FRONTI) { const q = d.t[f.nome]; if (q && !VOLUMI.has(f.nome) && Math.abs(q[8] - f.L) < .1) f.cotto = q; } } catch { TAV = null; }
    return g;
  } catch (e) { console.warn('luoghi modellati non disponibili:', e.message); FRONTI = []; return null; }
}
/** Il fronte modellato che copre il lato p→q di una casa, se c'è. */
export function fronteDi(px, pz, qx, qz) {
  for (const f of FRONTI) {
    if (!f.fronte) continue; let ok = true;
    if (f.arco) { const [cx, cz, r] = f.arco, m = [(f.a[0] + f.b[0]) / 2 - cx, (f.a[1] + f.b[1]) / 2 - cz], lim = Math.cos(Math.asin(Math.min(1, f.L / 2 / r)) + .06) * Math.hypot(...m); if ([[px, pz], [qx, qz]].every(([x, z]) => Math.abs(Math.hypot(x - cx, z - cz) - r) < .75 && ((x - cx) * m[0] + (z - cz) * m[1]) / r > lim)) return f; continue; }   // fronte curvo
    for (const [x, z] of [[px, pz], [qx, qz]]) { const X = x - f.a[0], Z = z - f.a[1], s = X * f.u[0] + Z * f.u[1], d = Math.abs(X * f.u[1] - Z * f.u[0]); if (d > .75 || s < -.6 || s > f.L + .6) { ok = false; break; } }
    if (ok && Math.abs((qx - px) * f.u[0] + (qz - pz) * f.u[1]) > .8 * Math.hypot(qx - px, qz - pz)) return f;
  }
  return null;
}
/** Piazza del Plebiscito: lastre di peperino al centro; lungo la corsia, dentro la fila delle fioriere, sampietrini ad archi (foto 34-36, ottobre 2025). */
export const PLEBISCITO = [[-172.2, 65.8], [-168.8, 57.6], [-147.5, 64.2], [-151.5, 74], [-153.8, 81.5], [-154, 90], [-154.4, 100], [-154.8, 112], [-163.5, 122.5], [-182.7, 114.2], [-193.2, 109.5], [-196.4, 108.2]];
/** Gronde misurate sulle foto dove il volume della carta arriva al colmo del tetto. */
const GRONDE = { LilS: 8.45, Bianco: 11.8, Barbiere: 14, Androne: 12.5, CremaN: 12.3, BonA: 5.35, BonP: 3.95, BonC: 3.95, CapF: 8.2, SalF: 11.2 };
/** Case accanto ai luoghi modellati con l'intonaco visto nelle immagini: convento e navate della Trinità. */
const INTONACI = [[-500.1, -161, '#d8cbb4'], [-476.9, -143.1, '#d8cbb4'], [-469.2, -122.6, '#d3bfa8'], [-485, -125.1, '#c9b39c'], [0, -423.6, '#cbab8f'], [-216.8, 382.2, '#e2d3b0'], [125, -342.2, '#d39a55'], [124.4, -338.6, '#cf8f4a'], [135.8, -345.2, '#d6a868']];
export function sistemaLandmark(B) {
  if (!FRONTI.length) return; const bb = FRONTI.map(f => [Math.min(f.a[0], f.b[0]) - 1, Math.min(f.a[1], f.b[1]) - 1, Math.max(f.a[0], f.b[0]) + 1, Math.max(f.a[1], f.b[1]) + 1]);
  if (FRONTI.some(f => f.nome === 'TorS')) for (const b of B) if (b.t.name === 'Torre dei Priori') b.proprio = b.pellegrino = true;      // doppione OSM della torre: vale il volume della carta regionale
  for (const b of B) if (b.o.some(p => Math.hypot(p[0] - 256.5, p[1] - 338) < .3) && b.topY > 45) { b.t = { ...b.t, building: 'tower' }; b.cella = true; }      // torre di San Sisto a Porta Romana: cieca, con poche feritoie (immagine di settembre 2025)
  if (FRONTI.some(f => f.nome === 'BieO')) for (const b of B) if (Math.hypot(b.cx - 376.4, b.cz - 756.8) < 6 && b.topY > 35) { b.t = { ...b.t, building: 'tower' }; b.cella = true; }      // torre di San Biele: tutta di pietra
  if (FRONTI.some(f => f.nome === 'TeaP')) for (const b of B) {              // Teatro dell'Unione: i volumi rilevati si fermano alla gronda, il tetto a due falde è modellato
    const h = (x, z) => b.o.some(p => Math.hypot(p[0] - x, p[1] - z) < .3); if (h(125.5, -373.2) || h(128.2, -375.8)) { b.top -= b.topY - 10.3; b.topY = 10.3; b.tintaFronte = [.84, .74, .55]; b.t = { ...b.t, building: 'theatre' }; }
  }
  for (const b of B) { const t = INTONACI.find(q => Math.hypot(b.cx - q[0], b.cz - q[1]) < 1); if (t) { const c = new THREE.Color(t[2]); b.tintaFronte = [c.r, c.g, c.b]; } }
  if (FRONTI.some(f => f.nome === 'QueF')) for (const b of B) {              // La Quercia: la facciata finisce allo spigolo della navata, a sinistra resta il muro basso col portale; il campanile ha il coronamento piatto
    const i = b.o.findIndex(p => Math.hypot(p[0] - 1833.5, p[1] + 1346.8) < .4); if (i >= 0 && b.topY > 80) for (const [x, z, X, Z] of [[1833.5, -1346.8, 1833.72, -1339.95], [1835.8, -1346.8, 1836.05, -1339.92]]) for (const p of b.o) if (Math.hypot(p[0] - x, p[1] - z) < .4) { p[0] = X; p[1] = Z; }
    if (b.topY > 95 && Math.hypot(b.cx - 1824, b.cz + 1315) < 3) b.t = { ...b.t, building: 'tower' };
  }
  for (const b of B) {
    if (b.modello || !bb.some(q => b.bb[2] > q[0] && b.bb[0] < q[2] && b.bb[3] > q[1] && b.bb[1] < q[3])) continue;
    b.o.forEach((p, i) => { const q = b.o[(i + 1) % b.o.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < .5) return; const f = fronteDi(p[0], p[1], q[0], q[1]); if (!f) return; (f.case ||= new Set()).add(b); b.tintaFronte ||= f.muro; const g = GRONDE[f.nome]; if (g && b.topY > g) { b.top -= b.topY - g; b.topY = g; } });
  }
}
/** Rampicanti, fioriere e olivi dei luoghi modellati: [x, y, z, misura, specie, altezza, tinta]. */
export const verdeLandmark = () => FRONTI.flatMap(f => f.verde || []);
/** Una sosta rilevata anni fa può cadere dove oggi ci sono sedute, tavolini o fioriere: comandano le foto. */
export const sostaLibera = ([x, z, a]) => { const u = Math.sin(a), v = Math.cos(a); for (const s of [-2.1, -1, 0, 1, 2.1]) for (const t of [-.9, 0, .9]) if (suLandmark(x + u * s - v * t, z + v * s + u * t)) return false; return true; };
/** Punti occupati da fontana, scale e fioriere. */
let griglia = null, perChi = null;                                                        // lo chiede ogni punto di strade, cordoli e pali, milioni di volte all'avvio: caselle da 8 m invece di scorrere tutti i solidi
const caselle = () => { perChi = FRONTI; griglia = new Map(); for (const f of FRONTI) for (const s of f.sol) { const c = Math.abs(Math.cos(s[6])), q = Math.abs(Math.sin(s[6])), a = s[3] + .1, b = s[5] + .1, X = a * c + b * q, Z = a * q + b * c; for (let i = Math.floor((s[0] - X) / 8); i <= Math.floor((s[0] + X) / 8); i++) for (let j = Math.floor((s[2] - Z) / 8); j <= Math.floor((s[2] + Z) / 8); j++) { const k = i * 8192 + j, l = griglia.get(k); l ? l.push(s) : griglia.set(k, [s]); } } };
export const suLandmark = (x, z) => { if (perChi !== FRONTI) caselle(); const l = griglia.get(Math.floor(x / 8) * 8192 + Math.floor(z / 8)); if (l) for (const [cx, , cz, hx, , hz, r] of l) { const X = x - cx, Z = z - cz, c = Math.cos(r), s = Math.sin(r); if (Math.abs(X * c - Z * s) < hx + .1 && Math.abs(X * s + Z * c) < hz + .1) return true; } return false; };
const RAGGIO = { Leoni: 12, Rocca: 10, Sfera: 10, LanQ: 23, LanP: 14 };
export const conFontana = (x, z) => FRONTI.some(f => RAGGIO[f.nome] && Math.hypot(x - f.a[0], z - f.a[1]) < RAGGIO[f.nome]);

export function creaLandmark(gltf, { H, T, shared, mobile, celle, col, RAPIER }) {
  const root = new THREE.Group(), vuota = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1), muro = opaco(T, shared, vuota), ferro = ringhiera(shared), P = [], nodi = {}; vuota.needsUpdate = true;
  muro.polygonOffset = true; muro.polygonOffsetFactor = -1; muro.polygonOffsetUnits = -2; gltf.scene.traverse(o => { if (o.isMesh) nodi[o.name || o.parent.name] = o; });
  for (const f of FRONTI) {
    const L = [0, 1].map(l => { const G = new THREE.Group(); for (const [p, m] of [['p', muro], ['r', ferro]]) { const o = nodi[p + f.nome + '_' + l]; if (!o) continue; const e = new THREE.Mesh(decodifica(o, H), m); e.castShadow = p === 'p'; e.receiveShadow = true; e.renderOrder = p === 'r' ? 60 : 1; G.add(e); } G.visible = false; root.add(G); return G; });
    const q = new THREE.Quaternion(); for (const [x, y, z, a, b, c, r] of f.sol) col(RAPIER.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z).setRotation(q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r)));
    P.push({ f, L, liv: 1, cc: [...(f.case || [])].map(b => celle(b.cx, b.cz)), S: gemello(L[1], root), c: [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2] });
  }
  const R0 = mobile ? 45 : 85, VIA = mobile ? 140 : 240, R1 = mobile ? 105 : 175;
  // tutti i prospetti lontani in un disegno solo: cambia l'elenco dei triangoli, non i vertici
  const lon = P.filter(p => p.f.cotto); let tav = null, firma = '';
  if (lon.length) {
    const po = [], uv = [], no = []; for (const { f } of lon) { const [x, y, w, h, m0, m1, y0, y1] = f.cotto, s = 1 / TAV.lato; for (const [m, q, u, v] of [[m0, y0, x, y + h], [m1, y0, x + w, y + h], [m1, y1, x + w, y], [m0, y1, x, y]]) { po.push(f.a[0] + f.u[0] * m - f.u[1] * .05, q, f.a[1] + f.u[1] * m + f.u[0] * .05); uv.push(u * s, v * s); no.push(-f.u[1], 0, f.u[0]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(po, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(lon.length * 6), 1)); g.setDrawRange(0, 0);
    tav = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: TAV.t, alphaTest: .5, roughness: .92 })); tav.frustumCulled = false; tav.receiveShadow = true; tav.name = 'prospetti lontani'; root.add(tav);
  }
  return { root, P, mostra(x, z, vede) {
    for (const p of P) {
      const { a, u, L: l } = p.f, s = Math.max(0, Math.min(l, (x - a[0]) * u[0] + (z - a[1]) * u[1])), d = Math.hypot(x - a[0] - u[0] * s, z - a[1] - u[1] * s); p.liv = d < (RECINTI.test(p.f.nome) ? R0 * .3 : R0) * (p.liv ? 1 : 1.08) ? 0 : 1;
      const v = VOLUMI.has(p.f.nome) ? d < 900 : (p.f.fronte ? p.cc.some(c => c.G?.visible) : d < VIA && (vede(...p.c) || d < 40)) && (!p.f.cotto || d < R1 * (p.via ? 1 : 1.06)); p.via = !v; p.L.forEach((G, i) => { G.visible = v && i === p.liv; }); p.S.S.visible = d < 130; p.S.nascosto(!v);
    }
    if (tav) { let k = ''; for (const p of lon) k += p.via ? 1 : 0; if (k !== firma) { firma = k; const I = tav.geometry.index; let n = 0; lon.forEach((p, i) => { if (p.via) for (const a of [0, 1, 2, 0, 2, 3]) I.array[n++] = i * 4 + a; }); I.needsUpdate = true; tav.geometry.setDrawRange(0, n); } }
  } };
}
