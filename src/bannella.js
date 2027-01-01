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
  if (tipo === 'fascia') { c.width = 2048; c.height = 152; g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, 2048, 124); g.fillStyle = '#c3161d'; g.fillRect(0, 138, 2048, 14); g.font = 'italic 900 84px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '6px'; g.fillText('BANNELLA RACING', 1996, 66); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return fogli[tipo] = t; }      // fascia nera con la scritta in rosso
  if (tondo) { g.font = 'italic 900 330px "Arial Narrow",Arial,sans-serif'; g.fillText({ numero16: '16', numeroE: 'E' }[tipo] || '150', 250, 270, 470); }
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
  const su = V().crossVectors(u, dir).normalize(); if (su.y < -1e-6) su.negate(); const n = 24, m = 9, P = [], U = [], ix = []; let riga = null; scocca.updateMatrixWorld(true);
  // filtra una volta sola i triangoli nel prisma dell'adesivo (coordinate locali u, su, dir), evitando 250 raycast su tutta la scocca
  const G = scocca.geometry, pos = G.attributes.position, ind = G.index, nt = ind ? ind.count : pos.count, at = k => ind ? ind.getX(k) : k, mw = scocca.matrixWorld, hw = w * .5 + 1e-4, hh = h * .5 + 1e-4, a = V(), b = V(), e = V(), tri = [];
  for (let t = 0; t < nt; t += 3) {
    a.fromBufferAttribute(pos, at(t)).applyMatrix4(mw).sub(c); b.fromBufferAttribute(pos, at(t + 1)).applyMatrix4(mw).sub(c); e.fromBufferAttribute(pos, at(t + 2)).applyMatrix4(mw).sub(c);
    const au = a.dot(u), bu = b.dot(u), cu = e.dot(u); if (Math.max(au, bu, cu) < -hw || Math.min(au, bu, cu) > hw) continue;
    const av = a.dot(su), bv = b.dot(su), cv = e.dot(su); if (Math.max(av, bv, cv) < -hh || Math.min(av, bv, cv) > hh) continue;
    const ad = a.dot(dir), bd = b.dot(dir), cd = e.dot(dir); if (Math.max(ad, bd, cd) < 0 || Math.min(ad, bd, cd) > .7) continue;
    const e1u = bu - au, e1v = bv - av, e2u = cu - au, e2v = cv - av, det = e1u * e2v - e1v * e2u; if (Math.abs(det) < 1e-10) continue;
    tri.push(au, av, ad, e1u, e1v, bd - ad, e2u, e2v, cd - ad, 1 / det);
  }
  for (let j = 0; j <= m; j++) { let prima = riga; for (let i = 0; i <= n; i++) { const pu = (i / n - .5) * w, pv = (j / m - .5) * h; let best = 1e9;
    for (let k = 0; k < tri.length; k += 10) { const du = pu - tri[k], dv = pv - tri[k + 1], id = tri[k + 9], s = (du * tri[k + 7] - dv * tri[k + 6]) * id; if (s < -1e-6 || s > 1 + 1e-6) continue; const q = (tri[k + 3] * dv - tri[k + 4] * du) * id; if (q < -1e-6 || s + q > 1 + 1e-6) continue; const dd = tri[k + 2] + s * tri[k + 5] + q * tri[k + 8]; if (dd >= 0 && dd <= .7 && dd < best) best = dd; }
    let d = best < 1e8 ? best : prima ?? .1; if (prima !== null && Math.abs(d - prima) > .04) d = prima; prima = d; if (!i) riga = d; const o = c.clone().addScaledVector(u, pu).addScaledVector(su, pv).addScaledVector(dir, d - dorso); P.push(o.x, o.y, o.z); U.push(i / n, j / m); } }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; ix.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: foglio(tipo), color: tipo === 'fascia' ? 0xffffff : contrasto(GIALLO), transparent: true, opacity: tipo === 'fascia' ? 1 : .78, alphaTest: .12, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide })); o.userData.adesivo = tipo !== 'fascia'; return o;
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

/** Maxi scooter della scuderia: scritte sui fianchi. */
export function vestiMaxi(telaio, G) { for (const s of [-1, 1]) G.add(adesivo(telaio, 'scritta', V(s * .60, .60, -.06), V(-s, 0, 0), V(0, 0, -s), .34, .107), adesivo(telaio, 'scritta', V(s * .60, .87, .57), V(-s, 0, 0), V(0, 0, -s), .20, .062)); }
/** Le due elettriche: niente scarico, motore nel mozzo dietro, profili azzurri sui cerchi e presa di ricarica. La Racing ha in più disco davanti e scritte. */
export function vestiElettrica(telaio, avanti, G, wA, wP, mat, D, gara) {
  const blu = new THREE.MeshStandardMaterial({ color: gara ? 0x16181b : 0x2f8fd0, roughness: .35, metalness: .2 }), w = D.gomma[0], c = D.gomma[1], anello = (g, r, t, x) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 40).rotateY(Math.PI / 2), blu); o.position.x = x; g.add(o); };
  for (const g of [wA, wP]) for (const s of [-1, 1]) anello(g, c + .002, .0055, s * w * .8);
  const M = new Builder(); for (const s of [-1, 1]) { M.lathe([[s * w * .3, c * .86], [s * w * .98, c * .80], [s * w * 1.12, c * .52], [s * w * 1.14, .001]], 'alloyD', 32); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; M.tube([V(s * w * 1.08, Math.cos(a) * c * .34, Math.sin(a) * c * .34), V(s * w * 1.0, Math.cos(a) * c * .74, Math.sin(a) * c * .74)], .006, 'black', 6); } }
  const m = new THREE.Mesh(M.geometry(), mat); m.castShadow = true; wP.add(m);
  const lato = V(0, 0, 1); if (!gara) return;
  const B = new Builder(); for (const s of [-1, 1]) B.lathe([[s * w * 1.02, c * .92], [s * w * 1.10, c * .92], [s * w * 1.10, c * .55], [s * w * 1.02, c * .55], [s * w * 1.02, c * .92]], 'chrome', 36); const d = new THREE.Mesh(B.geometry(), mat); wA.add(d);
  G.add(adesivo(telaio, 'scritta', V(.50, .56, -.50), V(-1, 0, 0), V(0, 0, -1), .27, .084), adesivo(telaio, 'scritta', V(-.50, .56, -.50), V(1, 0, 0), lato, .27, .084), adesivo(avanti, 'numeroE', V(0, .58, .95), V(0, 0, -1), V(1, 0, 0), .13, .13));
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

export const GOMMA = .313;
/** La Uno Turbo della scuderia, come nella foto di riferimento: paraurti e passaruota neri, fanali ambra e rosso, spoiler in tinta attorno al lunotto, tergilunotto. Scocca vera sotto; y = 0 a terra. */
export function pezziUno(B) {
  for (const z of [1.108, -1.289]) for (const s of [-1, 1]) { const P = [], r = .335; for (let i = 0; i <= 18; i++) { const a = (-2 + i / 18 * 184) * Math.PI / 180, c = Math.cos(a), q = Math.sin(a); P.push([V(s * .755, .304 + q * (r + .052), z + c * (r + .052)), V(s * .800, .304 + q * (r + .036), z + c * (r + .036)), V(s * .812, .304 + q * r, z + c * r), V(s * .755, .304 + q * (r - .006), z + c * (r - .006))]); } B.grid(P, 'black', { out: V(s * .70, .304, z) }); }
  for (const s of [-1, 1]) {
    B.box(s * .768, .262, -.09, .024, .030, .80, 'black').box(s * .565, .605, 1.757, .118, .062, .016, 'head').box(s * .565, .34, 1.768, .075, .030, .010, 'head');
    // fanale di coda: ambra sopra, rosso sotto, retromarcia verso il centro, righe orizzontali
    B.box(s * .632, .772, -1.806, .094, .048, .010, 'amber').box(s * .665, .655, -1.802, .062, .062, .010, 'tail').box(s * .570, .655, -1.800, .030, .062, .011, 'plate'); for (let i = 0; i < 5; i++) B.box(s * .632, .610 + i * .048, -1.813, .094, .0022, .002, 'black');
  }
  B.box(0, .640, -1.792, .250, .046, .006, 'black').box(0, .642, -1.799, .235, .038, .003, 'plate').box(-.36, .655, -1.790, .060, .022, .006, 'black');                 // targa bianca, senza scritte, e modanatura
  B.box(.42, .775, -1.796, .075, .013, .003, 'chrome');
  B.tube([V(.24, .950, -1.772), V(.235, .985, -1.746), V(.02, 1.045, -1.712)], [.012, .008, .005], 'black', 7).tube([V(.06, 1.030, -1.722), V(-.40, 1.115, -1.667)], .0065, 'black', 6);
  B.tube([V(.44, .245, -1.60), V(.45, .240, -1.80)], .028, 'alloy', 14);
  // spoiler: labbro sopra il lunotto e due pinne ai lati, in tinta
  B.loft([[-1.625, 1.372, .535, .009, 5], [-1.585, 1.388, .545, .018, 5], [-1.50, 1.402, .550, .020, 5], [-1.42, 1.420, .545, .010, 5]], 'paint', { seg: 18 });
  for (const s of [-1, 1]) B.tube([V(s * .555, 1.375, -1.475), V(s * .585, 1.24, -1.552), V(s * .622, 1.08, -1.640), V(s * .650, .990, -1.705)], [.026, .024, .022, .010], 'paint', 10);
  B.loft([[1.56, .258, .72, .046, 4], [1.70, .252, .69, .044, 4], [1.790, .240, .60, .024, 4], [1.815, .232, .52, .012, 4]], 'black', { seg: 14 });
}
/** Cerchio forato della Uno: bordo lucido, corona di asole, mozzo scuro. Fuori = +x, come wheelGeometry. */
export function cerchioUno(R) {
  const B = new Builder(), w = .098, r0 = R * .70, n = 36, p = (a, r, x) => V(x, Math.cos(a) * r, Math.sin(a) * r);
  B.lathe([[-w, r0], [-w * 1.04, R * .82], [-w * .94, R * .955], [-w * .55, R], [w * .55, R], [w * .94, R * .955], [w * 1.04, R * .82], [w, r0], [-w, r0]], 'tyre', n);
  B.lathe([[w * .96, r0 * 1.02], [w * 1.05, r0 * .99], [w * 1.00, r0 * .93], [w * .72, r0 * .90]], 'alloy', n).lathe([[w * .72, r0 * .92], [w * .78, r0 * .84], [w * .92, r0 * .52], [w * .96, r0 * .34], [w * .96, r0 * .20]], 'alloy', n);
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832; B.tube([p(a, r0 * .83, w * .80), p(a, r0 * .58, w * .905)], .0085, 'black', 6); }
  B.lathe([[w * .94, r0 * .24], [w * 1.04, r0 * .22], [w * 1.08, r0 * .12], [w * 1.08, .001]], 'black', 20); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832 + .4; B.lathe([[w * .95, .012], [w * .99, .010], [w * .99, .001]], 'alloyD', 8, 0, Math.cos(a) * r0 * .38, Math.sin(a) * r0 * .38); }
  B.lathe([[-w * .7, r0 * .9], [-w * .7, .001]], 'under', 16); return B.geometry();
}
/** Paraurti neri: sulla scocca vera sono grigi. Si anneriscono i vertici sotto i fanali, davanti e dietro. */
export function anneraUno(g) {
  const I = Array.from(g.index.array), P = g.attributes.position, zona = [], nuovi = new Map(); for (let t = 0; t < I.length; t += 3) { let y = 0, z = 0; for (let k = 0; k < 3; k++) { y += P.getY(I[t + k]) / 3; z += P.getZ(I[t + k]) / 3; } if (z > 1.40 && y < .50 || z < -1.60 && y < .565) zona.push(t); }
  let n = P.count; for (const t of zona) for (let k = 0; k < 3; k++) { const v = I[t + k]; if (!nuovi.has(v)) nuovi.set(v, n++); I[t + k] = nuovi.get(v); }      // vertici propri: la trama non sbava sulla lamiera accanto
  for (const nome in g.attributes) { const A = g.attributes[nome], d = new Float32Array(n * A.itemSize); for (let i = 0; i < A.count; i++) for (let j = 0; j < A.itemSize; j++) d[i * A.itemSize + j] = A.getComponent(i, j); for (const [v, w] of nuovi) for (let j = 0; j < A.itemSize; j++) d[w * A.itemSize + j] = nome === 'color' ? .013 : nome === 'uv' ? .001 : nome === 'k' ? [0, .55, 0, 0][j] : A.getComponent(v, j); g.setAttribute(nome, new THREE.BufferAttribute(d, A.itemSize)); }
  g.setIndex(I); return g;
}
export function scritteUno(corpo, giu) { const y = v => v + giu, L = []; for (const s of [-1, 1]) L.push(adesivo(corpo, 'fascia', V(s * 1.10, y(.415), -.075), V(-s, 0, 0), V(0, 0, -s), 1.58, .118)); return L; }
/** Firma della scuderia sulle porte. */
export const scritteScuderia = (corpo, giu, y, z, w) => [-1, 1].map(s => adesivo(corpo, 'scritta', V(s * 1.10, y + giu, z), V(-s, 0, 0), V(0, 0, -s), w, w * .315));
/** Scritte della Saetta: porte e cofano. */
export function scritteSaetta(corpo, giu) { const y = v => v + giu, L = []; for (const s of [-1, 1]) L.push(adesivo(corpo, 'scritta', V(s * 1.10, y(.50), -.02), V(-s, 0, 0), V(0, 0, -s), .56, .176)); L.push(adesivo(corpo, 'scritta', V(0, y(1.25), .98), V(0, -1, 0), V(1, 0, 0), .34, .106)); return L; }
/** Scritte del Pandino. giu = quota del telaio rispetto a terra. */
export function scrittePandino(corpo, giu) { const y = v => v + giu, L = []; for (const s of [-1, 1]) L.push(adesivo(corpo, 'scritta', V(s * 1.10, y(.62), -.10), V(-s, 0, 0), V(0, 0, -s), .62, .195)); L.push(adesivo(corpo, 'numero16', V(.44, y(1.25), 1.24), V(0, -1, 0), V(1, 0, 0), .20, .20)); return L; }
