// Luoghi simbolo modellati lato per lato (tools/blender/landmark.py): piazza del Plebiscito, piazza delle Erbe, via Saffi; nelle frazioni la basilica della Quercia e Villa Lante.
// Ogni facciata prende il posto del lato generico della stessa casa; fisica, sagome lontane e visibilità restano quelle dell'impronta rilevata.
import * as THREE from 'three';
import { loadModel } from './assets.js';
import { opaco, ringhiera, decodifica } from './palazzi.js';
import { gemello } from './render/ombre.js';

let FRONTI = [];                                                             // { nome, a, b, L, u, muro, sol, fronte }
export async function caricaLandmark() {
  try {
    const g = await loadModel('landmark'); g.scene.updateMatrixWorld(true); FRONTI = [];
    g.scene.traverse(o => { const t = o.userData.lm; if (!t) return; const d = JSON.parse(t), L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]); FRONTI.push({ ...d, nome: o.name.slice(1, -2), L, u: [(d.b[0] - d.a[0]) / L, (d.b[1] - d.a[1]) / L] }); });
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
const GRONDE = { LilS: 8.45, Bianco: 11.8, Barbiere: 14, Androne: 12.5, CremaN: 12.3, BonA: 5.35, BonP: 3.95, BonC: 3.95 };
/** Case accanto ai luoghi modellati con l'intonaco visto nelle immagini: convento e navate della Trinità. */
const INTONACI = [[-500.1, -161, '#d8cbb4'], [-476.9, -143.1, '#d8cbb4'], [-469.2, -122.6, '#d3bfa8'], [-485, -125.1, '#c9b39c'], [0, -423.6, '#cbab8f']];
export function sistemaLandmark(B) {
  if (!FRONTI.length) return; const bb = FRONTI.map(f => [Math.min(f.a[0], f.b[0]) - 1, Math.min(f.a[1], f.b[1]) - 1, Math.max(f.a[0], f.b[0]) + 1, Math.max(f.a[1], f.b[1]) + 1]);
  if (FRONTI.some(f => f.nome === 'TorS')) for (const b of B) if (b.t.name === 'Torre dei Priori') b.proprio = b.pellegrino = true;      // doppione OSM della torre: vale il volume della carta regionale
  for (const b of B) if (b.o.some(p => Math.hypot(p[0] - 256.5, p[1] - 338) < .3) && b.topY > 45) { b.t = { ...b.t, building: 'tower' }; b.cella = true; }      // torre di San Sisto a Porta Romana: cieca, con poche feritoie (immagine di settembre 2025)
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
/** Punti occupati da fontana, scale e fioriere. */
export const suLandmark = (x, z) => { for (const f of FRONTI) for (const [cx, , cz, hx, , hz, r] of f.sol) { const X = x - cx, Z = z - cz; if (X * X + Z * Z > Math.max(40, (hx + hz + .2) ** 2)) continue; const c = Math.cos(r), s = Math.sin(r); if (Math.abs(X * c - Z * s) < hx + .1 && Math.abs(X * s + Z * c) < hz + .1) return true; } return false; };
const RAGGIO = { Leoni: 12, Sfera: 10, LanQ: 23, LanP: 14 };
export const conFontana = (x, z) => FRONTI.some(f => RAGGIO[f.nome] && Math.hypot(x - f.a[0], z - f.a[1]) < RAGGIO[f.nome]);

export function creaLandmark(gltf, { H, T, shared, mobile, celle, col, RAPIER }) {
  const root = new THREE.Group(), vuota = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1), muro = opaco(T, shared, vuota), ferro = ringhiera(shared), P = [], nodi = {}; vuota.needsUpdate = true;
  muro.polygonOffset = true; muro.polygonOffsetFactor = -1; muro.polygonOffsetUnits = -2; gltf.scene.traverse(o => { if (o.isMesh) nodi[o.name || o.parent.name] = o; });
  for (const f of FRONTI) {
    const L = [0, 1].map(l => { const G = new THREE.Group(); for (const [p, m] of [['p', muro], ['r', ferro]]) { const o = nodi[p + f.nome + '_' + l]; if (!o) continue; const e = new THREE.Mesh(decodifica(o, H), m); e.castShadow = p === 'p'; e.receiveShadow = true; e.renderOrder = p === 'r' ? 60 : 1; G.add(e); } G.visible = false; root.add(G); return G; });
    const q = new THREE.Quaternion(); for (const [x, y, z, a, b, c, r] of f.sol) col(RAPIER.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z).setRotation(q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r)));
    P.push({ f, L, liv: 1, cc: [...(f.case || [])].map(b => celle(b.cx, b.cz)), S: gemello(L[1], root), c: [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2] });
  }
  const R0 = mobile ? 26 : 48, VIA = mobile ? 90 : 150;
  return { root, P, mostra(x, z, vede) {
    for (const p of P) {
      const { a, u, L: l } = p.f, s = Math.max(0, Math.min(l, (x - a[0]) * u[0] + (z - a[1]) * u[1])), d = Math.hypot(x - a[0] - u[0] * s, z - a[1] - u[1] * s); p.liv = d < R0 * (p.liv ? 1 : 1.08) ? 0 : 1;
      const v = p.f.fronte ? p.cc.some(c => c.G?.visible) : d < VIA && (vede(...p.c) || d < 40); p.L.forEach((G, i) => { G.visible = v && i === p.liv; }); p.S.S.visible = d < 130; p.S.nascosto(!v);
    }
  } };
}
