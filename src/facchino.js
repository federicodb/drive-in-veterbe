// Il completo da facchino di Santa Rosa, dalle fotografie: camicia bianca con le maniche rimboccate, fazzoletto bianco annodato al collo, fascia rossa alta in vita con la borsetta di cuoio al fianco,
// calzoni bianchi stretti sotto il ginocchio, calze bianche, scarponcini neri. Camicia, calzoni, calze e scarpe si tingono nella pelle del modello (people.js, uZuava); qui si cuciono i pezzi con un volume loro, sul corpo di chi li porta.
// Lo stemma sul petto è uno scudetto generico: quello vero appartiene al Sodalizio.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), GIRO = 40;
const stoffa = (c, r = .88) => new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide }), ROSSO = stoffa(0xc4161b, .74), BIANCO = stoffa(0xf2f0ea), CUOIO = stoffa(0x4a2113, .48), CREMA = stoffa(0xd9c9a4, .6), FILO = stoffa(0x2a130b, .6), BLU = stoffa(0x27477f, .6), GIALLO = stoffa(0xd9a916, .6);

/** griglia i×j → maglia; f(u,v) dà il punto. chiusa: il giro si ricongiunge */
function telo(n, m, f, mat) {
  const P = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) P.push(...f(i / n, j / m).toArray());
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; return o;
}
/** raggio del vestito attorno a un asse, per angolo (0 = davanti) e quota */
function sagoma(punti) {
  const T = new Map(), Q = .03; for (const p of punti) { const k = Math.round(p.y / Q); (T.get(k) || T.set(k, []).get(k)).push(p); }
  return (cx, cz, a, y) => { let r = 0; const s = Math.sin(a), c = Math.cos(a), k = Math.round(y / Q); for (let q = k - 1; q <= k + 1; q++) for (const p of T.get(q) || []) { const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if ((dx * s + dz * c) / d > .955) r = Math.max(r, dx * s + dz * c); } return r; };
}
const liscia = (R, giri = 2) => { let A = R.map((v, i) => v || Math.max(R.at(i - 1), R[(i + 1) % R.length])); while (giri--) A = A.map((v, i) => (A.at(i - 1) + v * 2 + A[(i + 1) % A.length]) / 4); return A; };

export function vestiFacchino(M) {
  M.G.updateMatrixWorld(true); const o = M.L[0], g = o.geometry, C = g.attributes.color, W = g.attributes.parte, su = [], giu = [], inv = M.G.matrixWorld.clone().invert(), v = V(0, 0, 0);
  o.skeleton.update(); for (let i = 0; i < C.count; i++) { const c = C.getX(i); if (c < .12 || c > .62) continue; const p = o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (c > .37) giu.push(p.clone()); else if (W.getX(i) < .05 && W.getW(i) < .75 && Math.abs(p.x) < .245) su.push(p.clone()); }
  const metti = (m, osso) => { M.G.add(m); M.bones[osso].attach(m); }, media = (L, k) => L.reduce((a, p) => a + p[k], 0) / (L.length || 1), S = sagoma([...su, ...giu.filter(p => p.y > .8)]);
  const vita = su.filter(p => p.y > .98 && p.y < 1.16), zv = (Math.min(...vita.map(p => p.z)) + Math.max(...vita.map(p => p.z))) / 2, ang = i => i / GIRO * Math.PI * 2;
  // fascia: alta una spanna, a pieghe orizzontali
  const y0 = .965, y1 = 1.15, RV = [0, 1, 2, 3, 4].map(j => liscia(Array.from({ length: GIRO }, (_, i) => S(0, zv, ang(i), y0 + (y1 - y0) * j / 4)))), raggio = (i, t) => { const j = Math.min(3, t * 4 | 0), f = t * 4 - j; return RV[j][i] * (1 - f) + RV[j + 1][i] * f; };
  metti(telo(GIRO, 24, (u, t) => { const i = Math.round(u * GIRO) % GIRO, a = ang(i), orlo = Math.min(1, Math.min(t, 1 - t) * 14), r = raggio(i, t) + .004 + orlo * .012 + .0035 * Math.sin(t * 34 + Math.sin(a * 3) * 1.4); return V(Math.sin(a) * r, y0 + (y1 - y0) * t + .010 * Math.sin(a * 2 + 1), zv + Math.cos(a) * r); }, ROSSO), 'pelvis');
  { // borsetta di cuoio, sul fianco destro in avanti
    const a = -.62, i = Math.round((a / (Math.PI * 2) + 1) * GIRO) % GIRO, r = raggio(i, .35) + .034, B = new THREE.Group(), f = new THREE.Shape(); f.moveTo(-.062, .075); f.lineTo(.062, .075); f.lineTo(.068, -.045); f.quadraticCurveTo(.060, -.085, 0, -.088); f.quadraticCurveTo(-.060, -.085, -.068, -.045); f.closePath();
    const corpo = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: .022, bevelEnabled: true, bevelSize: .005, bevelThickness: .005, bevelSegments: 2, curveSegments: 10 }), CUOIO), orlo = new THREE.Mesh(new THREE.TorusGeometry(.036, .0035, 6, 28), FILO), tondo = new THREE.Mesh(new THREE.CircleGeometry(.034, 28), CREMA); orlo.position.set(0, -.012, .0285); tondo.position.set(0, -.012, .0280);
    const croce = [new THREE.Mesh(new THREE.BoxGeometry(.008, .040, .002), FILO), new THREE.Mesh(new THREE.BoxGeometry(.026, .008, .002), FILO)]; croce.forEach((q, k) => q.position.set(0, -.010 + k * .006, .0288)); const passante = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, .012), CUOIO); passante.position.set(0, .092, .006);
    B.add(corpo, orlo, tondo, passante, ...croce); B.traverse(q => { q.castShadow = q.receiveShadow = true; }); B.position.set(Math.sin(a) * r, .985, zv + Math.cos(a) * r - .01); B.rotation.set(-.05, a, .16); metti(B, 'pelvis');
  }
  // fazzoletto: gira sulle spalle, scende a punta dietro e si annoda sul petto
  const petto = su.filter(p => p.y > 1.38 && p.y < 1.50 && Math.abs(p.x) < .12), zp = (Math.min(...petto.map(p => p.z)) + Math.max(...petto.map(p => p.z))) / 2, basso = a => 1.40 - .10 * Math.pow(Math.max(0, -Math.cos(a)), 3) - .055 * Math.pow(Math.max(0, Math.cos(a)), 3) + .045 * Math.abs(Math.sin(a)), alto = a => 1.535 - .055 * Math.max(0, Math.cos(a)), RF = Array.from({ length: 9 }, (_, j) => liscia(Array.from({ length: GIRO }, (_, i) => { const a = ang(i), y = basso(a) + (alto(a) - basso(a)) * j / 8; return S(0, zp, a, y) || .09; }), 3));
  metti(telo(GIRO, 8, (u, t) => { const i = Math.round(u * GIRO) % GIRO, a = ang(i), r = Math.min(RF[Math.round(t * 8)][i], .215) + .014 + .006 * Math.sin(t * 15 + a * 2); return V(Math.sin(a) * r, basso(a) + (alto(a) - basso(a)) * t + .010, zp + Math.cos(a) * r); }, BIANCO), 'spine_03');
  { const y = 1.335, z = zp + S(0, zp, 0, y) + .022, N = new THREE.Mesh(new THREE.SphereGeometry(.026, 14, 10), BIANCO); N.scale.set(1.15, .9, .75); N.position.set(0, y, z); N.castShadow = true; metti(N, 'spine_03');
    for (const [s, l] of [[-1, .15], [1, .12]]) metti(telo(6, 10, (u, t) => { const q = y - .012 - l * t, w = (.012 + .040 * Math.sqrt(t)) * (t > .8 ? 1 - (t - .8) * 2.2 : 1); return V(s * (.012 + .050 * t) + (u - .5) * 2 * w, q + (u - .5) * s * .03 * t, zp + S(0, zp, s * .2, q) + .020 + .008 * Math.sin(u * 7 + t * 3)); }, BIANCO), 'spine_03'); }
  { const f = new THREE.Shape(); f.moveTo(-.022, .024); f.lineTo(.022, .024); f.lineTo(.022, -.004); f.quadraticCurveTo(.018, -.022, 0, -.030); f.quadraticCurveTo(-.018, -.022, -.022, -.004); f.closePath(); const G = new THREE.Group(), A = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: .002, bevelEnabled: false }), BLU), B = new THREE.Mesh(new THREE.BoxGeometry(.044, .009, .0012), GIALLO); B.position.set(0, .006, .0026); G.add(A, B); const a = .62, r = S(0, zp, a, 1.33) + .012; G.position.set(Math.sin(a) * r, 1.33, zp + Math.cos(a) * r); G.rotation.set(-.08, a * .8, 0); metti(G, 'spine_03'); }
  // legacci dei calzoni, appena sotto il ginocchio
  for (const s of [-1, 1]) { const L = giu.filter(p => p.x * s > .02 && p.y > .455 && p.y < .535); if (L.length < 8) continue; const cx = (Math.min(...L.map(p => p.x)) + Math.max(...L.map(p => p.x))) / 2, cz = media(L, 'z'), T = sagoma(L), R = liscia(Array.from({ length: GIRO }, (_, i) => T(cx, cz, ang(i), .495) || .06));
    metti(telo(GIRO, 6, (u, t) => { const i = Math.round(u * GIRO) % GIRO, a = ang(i), r = R[i] + .004 + .008 * Math.sin(t * Math.PI); return V(cx + Math.sin(a) * r, .482 + .030 * t, cz + Math.cos(a) * r); }, BIANCO), s > 0 ? 'calf_l' : 'calf_r');
    const a = s * 1.1, r = R[Math.round((a / (Math.PI * 2) + 1) * GIRO) % GIRO] + .012; for (const q of [-1, 1]) metti(telo(4, 6, (u, t) => V(cx + Math.sin(a) * (r + .010 * Math.sin(t * 3.1)) + Math.cos(a) * (q * .040 * t), .497 - q * 0 - .035 * t * t + (u - .5) * (.008 + .018 * t), cz + Math.cos(a) * (r + .010 * Math.sin(t * 3.1)) - Math.sin(a) * (q * .040 * t)), BIANCO), s > 0 ? 'calf_l' : 'calf_r'); }
  return M;
}
