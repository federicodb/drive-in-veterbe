// Caschi: integrale per la moto, jet con visiera corta per Vespa, scooter e motorino. Misure vere di un casco taglia M (esterno 27 × 35 cm, alto 28), con mentoniera, visiera incassata, prese d'aria, spoiler e bordo imbottito.
import * as THREE from 'three';
import { Builder, vehicleMaterial } from './vehicles.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/** Punto della calotta. y: quota dal centro (m); t: giro attorno alla testa, 0 = davanti; fuori: spessore in più. */
function calotta(y, t, fuori, jet) {
  const su = .158, k = y > 0 ? Math.sqrt(Math.max(0, 1 - Math.pow(y / su, 2.15))) : 1 - .10 * Math.pow(cl(-y / .14, 0, 1), 1.7), c = Math.cos(t), s = Math.sin(t), av = Math.max(0, c);
  const giu = ss(-.015, -.075, y), mento = jet ? 0 : giu * Math.pow(av, 2.4) * (.036 - .018 * ss(-.095, -.14, y)), nuca = Math.max(0, -c) * (.012 * ss(-.02, .06, y) - .030 * ss(-.05, -.14, y)), guancia = giu * (1 - Math.abs(c)) * -.006;
  return V((.134 * k + fuori + guancia) * s, y, (c >= 0 ? .158 : .176) * k * c + fuori * c + mento * c - nuca);
}
export function formaCasco(tipo) {
  const B = new Builder(), jet = tipo === 'jet', S = 56, giro = j => j / S * Math.PI * 2, lato = j => Math.min(j + .5, S - j - .5) / S * 360;   // gradi dal davanti
  const FIN = jet ? [-.036, .066] : [-.043, .056], bordo = jet ? 88 : 80, Y = [.1579, .154, .146, .134, .118, .099, .082, .068, FIN[1], .046, .030, .012, -.008, -.026, FIN[0], -.054, -.070, -.088, -.106, -.122, -.134, -.141];
  // calotta: nel vano della visiera resta il nero della guarnizione; nel jet davanti, sotto, è aperta
  const righe = Y.map(y => Array.from({ length: S }, (_, j) => { const t = giro(j), a = Math.min(j, S - j) / S * 360, vano = a < bordo && y < FIN[1] + .001 && y > FIN[0] - .001; return calotta(y, t, vano ? -.007 : 0, jet); }));
  const apre = (i, j) => jet && lato(j) < 62 && i >= 12;
  B.grid(righe, (i, j) => { const y = (Y[i] + Y[i + 1]) / 2, a = lato(j); if (apre(i, j)) return null; if (y < FIN[1] && y > FIN[0] && a < bordo) return 'gap'; if (y < -.134) return 'black'; if (!jet && a < 26 && y < -.066 && y > -.104) return 'black'; if (!jet && y < -.106 && y > -.134 && a < 150) return 'gloss'; return a > 9 && a < 17 && y > FIN[1] ? 'gloss' : 'paint'; }, { wrapJ: true, out: V(0, 0, 0) });
  // bordo e imbottitura che rientrano verso il collo
  B.grid([[-.141, 0], [-.146, -.010], [-.140, -.026], [-.112, -.040], [-.06, -.044]].map(([y, f]) => Array.from({ length: S }, (_, j) => { const p = calotta(-.141, giro(j), f, jet); p.y = y; if (jet && lato(j) < 62) p.z = Math.min(p.z, .062); return p; })), (i, j) => jet && lato(j) < 62 ? null : i < 1 ? 'black' : 'under', { wrapJ: true, out: V(0, -.10, 0), flip: true });
  // visiera: un guscio liscio appena sporgente, con il labbro per alzarla e i perni ai lati
  const N = 30, A = (jet ? 92 : 86) / 57.2958, su = FIN[1] + .004, giu = FIN[0] - (jet ? .030 : .003), vis = Array.from({ length: 9 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => { const u = j / N * 2 - 1, v = i / 8, st = 1 - .42 * Math.pow(Math.abs(u), 6), m = (su + giu) / 2, y = m + (su - m) * (1 - 2 * v) * st, p = calotta(y, u * A, .0035, jet); if (jet) p.z += .012 * v * Math.max(0, Math.cos(u * A)); else p.z -= calotta(y, u * A, 0, jet).z > .158 ? (calotta(y, u * A, 0, jet).z - .160) * .5 : 0; return p; }));
  B.grid(vis, (i, j) => i === 0 || i === 7 || j < 1 || j > N - 2 ? 'gloss' : 'glass', { out: V(0, 0, -.02) }); B.box(0, giu + .005, .170 + (jet ? .010 : .004), .020, .004, .005, 'black');
  for (const s of [-1, 1]) { const p = calotta(.010, s * (jet ? 97 : 93) / 57.2958, 0, jet); B.lathe([[s * -.004, .030], [s * .005, .029], [s * .008, .023], [s * .009, .012], [s * .0095, .001]], 'gloss', 20, p.x, p.y, p.z).lathe([[s * .0095, .009], [s * .0115, .008], [s * .0118, .001]], 'alloyD', 12, p.x, p.y, p.z); }
  // prese d'aria in alto, estrattore dietro, presa sulla mentoniera
  const posa = (y, t) => calotta(y, t, 0, jet); for (const s of [-1, 1]) { const p = posa(.118, s * .42); B.box(p.x, p.y + .003, p.z + .002, .019, .0045, .013, 'black', .72, s * .30, 0).box(p.x, p.y + .008, p.z + .001, .021, .003, .014, 'gloss', .72, s * .30, 0); }
  if (!jet) { B.box(0, -.083, .1915, .034, .008, .004, 'under', -.12); for (const s of [-1, 1]) B.box(s * .052, -.086, .175, .012, .010, .003, 'under', -.1, s * .5); B.loft([[-.198, .062, .040, .004, 2.4], [-.180, .078, .058, .010, 2.4], [-.150, .096, .064, .012, 2.4], [-.110, .117, .058, .008, 2.4]], 'gloss', { seg: 18 }); }
  return B.geometry();
}
const pronti = {};
/** Le forme rifinite in Blender (tools/blender/rifinisci.py), da caricare all'avvio. */
export const usaCaschi = p => Object.assign(pronti, p);
export function casco(color, tipo = 'integrale') { const m = vehicleMaterial(color, true); if (!pronti[tipo]) m.side = THREE.DoubleSide; const o = new THREE.Mesh(pronti[tipo] || formaCasco(tipo), m); o.name = 'casco'; o.castShadow = true; return o; }
/** Lo mette in testa: centro della calotta appena sopra l'attaccatura del collo, orientato come il viso. */
export function mettiCasco(persona, corpo, color, tipo) {
  const h = casco(color, tipo), T = persona.bones.head; T.updateWorldMatrix(true, false); const q = T.getWorldPosition(V()); corpo.worldToLocal(q); h.position.set(q.x, q.y + .092, q.z + .020); h.rotation.x = tipo === 'jet' ? .04 : .08; h.scale.setScalar(1.06); corpo.add(h); T.attach(h); return h;
}
