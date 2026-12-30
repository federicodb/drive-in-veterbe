// Scuderia Bannella Racing: i due mezzi da corsa dell'officina, il «150 Special» e l'Ape Cross ribassata. Qui stanno livrea, scritte e pezzi in più; la guida è in catalogo.js, play.js e physics/varianti.js.
// Forme nostre: nessun marchio del costruttore, solo il nome della scuderia (inventata per il gioco attorno all'officina di via San Biele).
import * as THREE from 'three';
import { Builder } from './vehicles.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const GIALLO = 0xe6a91a, BLU = '#14306a';

const fogli = {};
/** Sola scritta, senza fondo: lettere ritagliate, nel tono che stacca appena dalla carrozzeria. La tela è bianca, il colore lo dà il materiale (cambia con la vernice). */
function foglio(tipo) {
  if (fogli[tipo]) return fogli[tipo]; const c = document.createElement('canvas'), g = c.getContext('2d'), tondo = tipo.startsWith('numero'); c.width = 512; c.height = tondo ? 512 : 160; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  if (tondo) { g.font = 'italic 900 330px "Arial Narrow",Arial,sans-serif'; g.fillText(tipo === 'numero16' ? '16' : '150', 250, 270, 470); }
  else { g.font = 'italic 900 100px "Arial Narrow",Arial,sans-serif'; g.fillText('BANNELLA', 256, 60, 490); g.font = 'italic 800 38px Arial,sans-serif'; if ('letterSpacing' in g) g.letterSpacing = '22px'; g.fillText('RACING', 262, 128, 420); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return fogli[tipo] = t;
}
/** Tono della scritta: scuro sulle tinte chiare, chiaro su quelle scure. */
export const contrasto = hex => { const c = new THREE.Color(hex); return .3 * c.r + .59 * c.g + .11 * c.b > .16 ? 0x2a2f3d : 0xc9c6bb; };
/** Dopo una riverniciatura le scritte si adeguano. */
export function intonaScritte(G, hex) { G.traverse(o => { if (o.userData.adesivo) o.material.color.setHex(contrasto(hex)); }); }
/** Adesivo steso sulla lamiera: una griglia di punti proiettata sulla scocca lungo dir, così segue la curva senza affondare né galleggiare.
 *  c = centro davanti alla lamiera, u = verso di lettura, w e h in metri */
function adesivo(scocca, tipo, c, dir, u, w, h, dorso = .004) {
  const su = V().crossVectors(u, dir).normalize(), rc = new THREE.Raycaster(); if (su.y < -1e-6) su.negate(); const n = 24, m = 9, P = [], U = [], ix = []; let riga = null; scocca.updateMatrixWorld(true);
  for (let j = 0; j <= m; j++) { let prima = riga; for (let i = 0; i <= n; i++) { const o = c.clone().addScaledVector(u, (i / n - .5) * w).addScaledVector(su, (j / m - .5) * h); rc.set(o, dir); rc.near = 0; rc.far = .7; const q = rc.intersectObject(scocca, false)[0]; let d = q ? q.distance : prima ?? .1; if (prima !== null && Math.abs(d - prima) > .04) d = prima; prima = d; if (!i) riga = d; o.addScaledVector(dir, d - dorso); P.push(o.x, o.y, o.z); U.push(i / n, j / m); } }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: foglio(tipo), color: contrasto(GIALLO), transparent: true, opacity: .78, alphaTest: .12, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide })); o.userData.adesivo = true; return o;
}

/** Pezzi della Special: espansione, due aspirazioni con cornetti, cupolino basso, faro squadrato, tabella. Spazio della scocca, y = 0 a terra. */
export function vestiSpecial(telaio, avanti, G, mat) {
  const B = new Builder();
  // espansione: esce da sotto la pedana, si gonfia e finisce in un silenziatore puntato in su
  B.tube([V(.06, .20, -.20), V(.14, .17, -.34), V(.20, .19, -.50)], [.020, .026, .040], 'alloyD', 12).tube([V(.20, .19, -.50), V(.225, .24, -.68), V(.235, .31, -.84)], [.040, .062, .044], 'alloyD', 16).tube([V(.235, .31, -.84), V(.24, .40, -1.02)], [.034, .032], 'alloy', 14).tube([V(.24, .40, -1.02), V(.242, .415, -1.05)], [.020, .018], 'black', 12);
  // doppia aspirazione: due carburatori che spuntano dalla sacca sinistra
  for (const z of [-.40, -.54]) B.tube([V(-.19, .52, z), V(-.265, .53, z)], .026, 'alloyD', 12).lathe([[-.030, .026], [0, .030], [.030, .044], [.036, .046], [.030, .040], [0, .024]], 'chrome', 20, -.292, .53, z).lathe([[-.036, .002], [-.034, .024]], 'black', 14, -.292, .53, z);
  const o = new THREE.Mesh(B.geometry(), mat); o.castShadow = true; G.add(o); const lato = V(0, 0, 1);
  G.add(adesivo(telaio, 'scritta', V(.50, .56, -.50), V(-1, 0, 0), V(0, 0, -1), .27, .084), adesivo(telaio, 'scritta', V(-.50, .66, -.47), V(1, 0, 0), lato, .23, .072));
  G.add(adesivo(avanti, 'numero', V(0, .58, .95), V(0, 0, -1), V(1, 0, 0), .13, .13));
}

/** Ape da corsa: la forma viene passata da mezzi.js, qui si aggiungono parafanghi larghi, spoiler, rollbar, alettone e scarico. y = 0 a terra. */
export function pezziApe(B) {
  for (const s of [-1, 1]) {
    B.loft([[-1.12, .40, .05, .02, 3], [-1.02, .50, .115, .035, 3], [-.72, .555, .135, .035, 3], [-.42, .50, .115, .035, 3], [-.32, .40, .05, .02, 3]], 'paint', { seg: 14, x: s * .655 });                  // parafanghi allargati
    B.box(s * .60, .485, -.10, .022, .060, .34, 'black').tube([V(s * .46, .78, -.10), V(s * .46, 1.42, -.16), V(s * .40, 1.47, -.17), V(0, 1.47, -.17)], .022, 'alloyD', 10).tube([V(s * .46, 1.36, -.17), V(s * .48, .80, -1.05)], .018, 'alloyD', 9);   // minigonne e rollbar
    B.box(s * .42, 1.02, -1.18, .014, .20, .05, 'black').box(s * .60, 1.21, -1.20, .010, .075, .15, 'black').tube([V(s * .30, .50, -1.16), V(s * .30, .505, -1.34)], .036, 'chrome', 14).tube([V(s * .30, .505, -1.33), V(s * .30, .505, -1.345)], .026, 'black', 12);
    B.lathe([[-.004, .001], [.0, .052], [.022, .050], [.03, .001]], 'black', 16, s * .33, .42, 1.13).box(s * .27, .50, 1.165, .052, .040, .02, 'black').box(s * .27, .50, 1.188, .044, .032, .004, 'head');
  }
  B.loft([[-1.32, 1.245, .60, .010, 4], [-1.26, 1.228, .60, .016, 4], [-1.16, 1.215, .60, .016, 4], [-1.08, 1.212, .60, .006, 4]], 'black', { seg: 14 });                                                         // alettone
  B.tube([V(-.36, .40, 1.17), V(-.34, .56, 1.24), V(.34, .56, 1.24), V(.36, .40, 1.17)], .018, 'alloyD', 9);          // labbro e barra
}
export function scritteApe(corpo, giu) { const y = v => v + giu, L = []; for (const s of [-1, 1]) L.push(adesivo(corpo, 'scritta', V(s * .95, y(.70), -.72), V(-s, 0, 0), V(0, 0, -s), .54, .17), adesivo(corpo, 'numero', V(s * .95, y(.80), .42), V(-s, 0, 0), V(0, 0, -s), .18, .18)); L.push(adesivo(corpo, 'scritta', V(0, y(.72), -1.6), V(0, 0, 1), V(-1, 0, 0), .44, .137)); return L; }
/** Pandino della scuderia: la bicilindrica elaborata di fabbrica nostra, bassa com'è, con ruote stradali più larghe, passaruota appena bombati, labbro e sfogo sul cofano. y = 0 a terra. */
export const GOMMA = .313;
export function pezziPandino(B) {
  for (const z of [1.075, -1.225]) for (const s of [-1, 1]) { const P = [], r = .350; for (let i = 0; i <= 18; i++) { const a = (-6 + i / 18 * 192) * Math.PI / 180, c = Math.cos(a), q = Math.sin(a); P.push([V(s * .795, .292 + q * (r + .034), z + c * (r + .034)), V(s * .842, .292 + q * (r + .020), z + c * (r + .020)), V(s * .858, .292 + q * r, z + c * r), V(s * .80, .292 + q * (r - .004), z + c * (r - .004))]); } B.grid(P, 'gloss', { out: V(s * .70, .292, z) }); }
  B.box(0, .955, 1.20, .17, .010, .055, 'black', .10).box(0, .955, 1.10, .17, .010, .020, 'black', .10);
}
/** Scritte della Saetta: porte e cofano. */
export function scritteSaetta(corpo, giu) { const y = v => v + giu, L = []; for (const s of [-1, 1]) L.push(adesivo(corpo, 'scritta', V(s * 1.10, y(.50), -.02), V(-s, 0, 0), V(0, 0, -s), .56, .176)); L.push(adesivo(corpo, 'scritta', V(0, y(1.25), .98), V(0, -1, 0), V(1, 0, 0), .34, .106)); return L; }
/** Scritte del Pandino. giu = quota del telaio rispetto a terra. */
export function scrittePandino(corpo, giu) { const y = v => v + giu, L = []; for (const s of [-1, 1]) L.push(adesivo(corpo, 'scritta', V(s * 1.10, y(.62), -.10), V(-s, 0, 0), V(0, 0, -s), .62, .195)); L.push(adesivo(corpo, 'numero16', V(.44, y(1.25), 1.24), V(0, -1, 0), V(1, 0, 0), .20, .20)); return L; }
