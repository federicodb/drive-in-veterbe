import { inMorte } from './piazzamorte.js';
import { inPiazzaGesu } from './piazzagesu.js';
import { suSacrario } from './sacrario.js';
import { trovaPisciacane, creaPisciacane } from './pisciacane.js';
import { materialeCartelli, geometriaCartello, CARTELLI } from './cartelli.js';
// Fontane e arredo urbano di Viterbo: soltanto elementi presenti nelle mappe.
import * as THREE from 'three';
import { conFontana } from './landmark.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './textures.js';
import { consuma, caso } from './irregolare.js';
import { H } from './city.js';
import { creaSoste } from './soste.js';

const R = rng(2027);
const std = (c, r = .75, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });

const tint = (g, c) => {
  g = g.index ? g.toNonIndexed() : g;
  const k = new THREE.Color(c);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};

const Bx = (w, h, d, x, y, z, c) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
const Cyl = (a, b, h, x, y, z, c, n = 12) => tint(new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z), c);

export function buildUrban(city, T, RAPIER, world, fleet, mobile = false) {
  const G = new THREE.Group();
  if (!city.real) return G;

  const fix = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const vMat = std(0xffffff, .72, .05, { vertexColors: true });

  // =========================================================================
  // 2. FONTANE VITERBESI REALI A FUSO IN PEPERINO
  // =========================================================================
  // Materiali autentici viterbesi: peperino vulcanico grigio-cenere, peperino scuro scolpito e tufo caldo della Tuscia
  const pepMat = new THREE.MeshStandardMaterial({
    color: 0x8d877d, map: T.pep.A, roughness: .88, bumpMap: T.noise, bumpScale: 3.2
  });
  const pepScuro = new THREE.MeshStandardMaterial({
    color: 0x716c64, map: T.pep.A, roughness: .90, bumpMap: T.noise, bumpScale: 3.6
  });
  const tufoMat = new THREE.MeshStandardMaterial({
    color: 0xa18b6e, map: T.pep.A, roughness: .92, bumpMap: T.noise, bumpScale: 3.4
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d3e3a, roughness: .05, metalness: .06, clearcoat: 1, bumpMap: T.noise, bumpScale: 1.4
  });

  city.fontaneSolide = [];
  const usedFountains = [];
  for (const [fx, fz, fnome = ''] of city.fountains || []) {
    if (city.carta && (inMorte(fx, fz) || inPiazzaGesu(fx, fz) || suSacrario(fx, fz) || conFontana(fx, fz))) continue;   // queste hanno il loro modello
    if (usedFountains.some(p => Math.hypot(p[0] - fx, p[1] - fz) < 10)) continue;
    usedFountains.push([fx, fz]);
    const gy = H(fx, fz);
    const F = new THREE.Group();
    F.position.set(fx, gy, fz);

    const lat = (pts, seg, mat_ = pepMat, ox = 0, oz = 0) => {
      const m = new THREE.Mesh(consuma(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg), seg < 10 ? .020 : .010, .42), mat_);
      m.position.set(ox, 0, oz);
      m.castShadow = m.receiveShadow = true;
      F.add(m);
    };
    const boxF = (w, h, d, x, y, z, mat_ = pepMat, ry = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat_);
      m.position.set(x, y, z); if (ry) m.rotation.y = ry;
      m.castShadow = m.receiveShadow = true; F.add(m);
    };

    const isGrande = /fontana grande/i.test(fnome) || Math.hypot(fx - 33, fz - 315.7) < 22;
    const isFaustino = /faustino/i.test(fnome) || Math.hypot(fx + 308.3, fz + 338.7) < 35;
    const isPiano = /pianoscarano|piano/i.test(fnome) || (fx < -440 && fz > 220);
    const isCrocetta = /crocetta/i.test(fnome) || Math.hypot(fx - 107.4, fz + 181.5) < 30;
    let rCol = 2.05, hFuso = 4.2;

    if (isGrande) {
      // FONTANA GRANDE (1212): unica in Italia — gradinata esagonale, vasca a CROCE GRECA (4 lobi), 4 teste di leone, guglia piramidale gotica con 4 pinnacoli in peperino scuro
      rCol = 3.6; hFuso = 6.5;
      lat([[4.2, -.8], [4.2, .18], [3.85, .18], [3.85, .36], [3.5, .36], [3.5, .54], [3.15, .54]], 6, pepScuro);
      // Vasca centrale ottagonale + 4 grandi lobi a croce greca in peperino
      lat([[2.55, .50], [2.62, .62], [2.52, 1.38], [2.68, 1.46], [2.68, 1.60], [2.32, 1.60], [2.32, .85], [0, .85]], 8, pepMat);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
        // Lobo a croce greca
        boxF(1.75, 1.08, 1.55, ca * 2.15, 1.04, sa * 2.15, pepMat, a);
        boxF(1.92, .14, 1.72, ca * 2.15, 1.55, sa * 2.15, pepScuro, a);
        const wl = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.28).rotateX(-Math.PI / 2), waterMat);
        wl.position.set(ca * 2.15, 1.40, sa * 2.15); wl.rotation.y = a; F.add(wl);
        // Pinnacolo gotico d'angolo sul fuso centrale + testa di leone
        boxF(.26, 2.35, .26, ca * .78, 3.05, sa * .78, pepScuro, a + .785);
        lat([[.20, 4.22], [.14, 4.65], [.03, 5.05]], 4, pepScuro, ca * .78, sa * .78);
        boxF(.34, .32, .38, ca * .82, 2.05, sa * .82, pepScuro, a);
      }
      // Guglia piramidale centrale gotica + vaschetta alta + pinnacolo sommitale
      lat([[.92, .85], [.86, 1.85], [1.18, 2.15], [1.26, 2.32], [.82, 2.32], [.68, 3.35], [.48, 4.55], [.26, 5.65], [.04, 6.45]], 4, pepScuro);
      const wa = new THREE.Mesh(new THREE.CircleGeometry(2.34, 24).rotateX(-Math.PI / 2), waterMat); wa.position.y = 1.40; F.add(wa);
    } else if (isPiano) {
      // FONTANA DI PIANOSCARANO (1367): fontana a fuso gotica in peperino scuro su 3 gradoni poligonali, 4 leoni in peperino e cuspide slanciata
      rCol = 2.65; hFuso = 5.4;
      lat([[3.1, -.8], [3.1, .16], [2.75, .16], [2.75, .32], [2.42, .32]], 10, pepScuro);
      lat([[2.32, .30], [2.40, .42], [2.28, 1.18], [2.44, 1.26], [2.44, 1.38], [2.10, 1.38], [2.10, .62], [0, .62]], 10, pepMat);
      lat([[.48, .62], [.44, 1.65], [1.05, 1.95], [1.12, 2.12], [.55, 2.12], [.40, 3.25], [.26, 4.35], [.18, 4.85], [.03, 5.35]], 8, pepScuro);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; boxF(.34, .44, .52, Math.cos(a) * .72, 2.28, Math.sin(a) * .72, pepScuro, a); }
      const wa = new THREE.Mesh(new THREE.CircleGeometry(2.12, 20).rotateX(-Math.PI / 2), waterMat); wa.position.y = 1.22; F.add(wa);
    } else if (isFaustino) {
      // FONTANA DI SAN FAUSTINO: vasca dodecagonale (12 lati) in peperino e tufo caldo, doppia tazza su balaustro robusto
      rCol = 2.55; hFuso = 4.7;
      lat([[2.95, -.8], [2.95, .16], [2.62, .16], [2.62, .32], [2.32, .32]], 12, tufoMat);
      lat([[2.24, .30], [2.30, .42], [2.22, 1.08], [2.36, 1.16], [2.36, 1.28], [2.04, 1.28], [2.04, .58], [0, .58]], 12, pepMat);
      lat([[.46, .58], [.36, 1.48], [1.12, 1.78], [1.18, 1.94], [.44, 1.94], [.30, 2.82], [.72, 3.05], [.76, 3.18], [.24, 3.18], [.14, 4.05], [.22, 4.25], [0, 4.65]], 16, pepScuro);
      const wa = new THREE.Mesh(new THREE.CircleGeometry(2.05, 24).rotateX(-Math.PI / 2), waterMat); wa.position.y = 1.12; F.add(wa);
    } else {
      // Altre fontane storiche del centro (Crocetta, Zoccoli, Trinità, ecc.): 3 varianti autentiche distinte in peperino & tufo (mai due uguali!)
      const varIdx = isCrocetta ? 0 : Math.abs(Math.round(fx * 7 + fz * 13)) % 3;
      const sides = varIdx === 0 ? 4 : varIdx === 1 ? 6 : 8;
      const matBase = varIdx === 2 ? tufoMat : pepMat;
      rCol = varIdx === 0 ? 2.15 : 2.05; hFuso = varIdx === 0 ? 3.9 : varIdx === 1 ? 4.4 : 4.1;
      lat([[2.55, -.8], [2.55, .15], [2.22, .15], [2.22, .30], [1.92, .30]], sides, pepScuro);
      lat([[1.86, .26], [1.92, .38], [1.84, .98], [1.98, 1.06], [1.98, 1.18], [1.68, 1.18], [1.68, .52], [0, .52]], sides, matBase);
      if (varIdx === 0) {
        // Variante quadrata con 4 pilastrini d'angolo in peperino e obelisco/pigna centrale
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; boxF(.28, 1.12, .28, Math.cos(a) * 1.48, .85, Math.sin(a) * 1.48, pepScuro); }
        lat([[.36, .52], [.32, 1.55], [.78, 1.82], [.82, 1.94], [.28, 1.94], [.20, 3.15], [.16, 3.45], [0, 3.85]], 8, pepScuro);
      } else if (varIdx === 1) {
        // Variante esagonale a fuso gotico slanciato
        lat([[.34, .52], [.28, 1.60], [.96, 1.90], [1.02, 2.04], [.34, 2.04], [.22, 3.10], [.14, 3.85], [.18, 4.05], [0, 4.40]], 12, pepScuro);
      } else {
        // Variante ottagonale a doppio bacino in tufo caldo e peperino
        lat([[.38, .52], [.32, 1.38], [.94, 1.64], [.98, 1.78], [.34, 1.78], [.24, 2.65], [.58, 2.86], [.62, 2.98], [.18, 2.98], [.10, 3.72], [0, 4.05]], 16, tufoMat);
      }
      const wa = new THREE.Mesh(new THREE.CircleGeometry(1.68, sides < 6 ? 4 : 22).rotateX(-Math.PI / 2), waterMat);
      if (sides === 4) wa.rotation.y = Math.PI / 4;
      wa.position.y = 1.02; F.add(wa);
    }

    G.add(F);
    // Doppia collisione fisica Rapier (vasca/gradinata + fuso/guglia alta) + solidAt per NPC/traffico: NON attraversabile da nessun corpo!
    world.createCollider(RAPIER.ColliderDesc.cylinder(.75, rCol).setTranslation(fx, gy + .75, fz), fix);
    world.createCollider(RAPIER.ColliderDesc.cylinder(hFuso * .5, Math.min(1.05, rCol * .38)).setTranslation(fx, gy + hFuso * .5, fz), fix);
    city.fontaneSolide.push([fx, fz, rCol + .32]);
  }
  if (!city.water) city.water = waterMat;

  // =========================================================================
  // ARREDI: solo quelli mappati in OpenStreetMap, nella loro posizione (tools/carta/uscite.py scarta ciò che cadrebbe in carreggiata)
  // =========================================================================
  const tinta = new THREE.Color(), D = new THREE.Object3D(), A = city.carta?.arredi || {}, qui = city.quota || H, tondo = (r, c, y, z) => tint(new THREE.CylinderGeometry(r, r, .025, 20).rotateX(Math.PI / 2).translate(0, y, z), c);
  const G3 = {
    bench: mergeGeometries([Bx(.14, .42, .46, -.78, .21, 0, 0x7d7a72), Bx(.14, .42, .46, .78, .21, 0, 0x7d7a72), ...[-.12, .05, .21].map(z => Bx(1.85, .055, .14, 0, .44, z, 0x8f5b35)), Bx(1.85, .055, .13, 0, .74, -.22, 0x82512f), Bx(1.85, .055, .13, 0, .90, -.24, 0x82512f), Bx(.05, .52, .05, -.74, .68, -.21, 0x26292d), Bx(.05, .52, .05, .74, .68, -.21, 0x26292d)]),
    waste_basket: mergeGeometries([Cyl(.20, .17, .74, 0, .40, 0, 0x2f3b36, 12), Cyl(.23, .23, .08, 0, .86, 0, 0x232b28, 12), Bx(.04, .92, .04, .21, .46, 0, 0x222528)]),
    bollard: mergeGeometries([Cyl(.075, .095, .78, 0, .39, 0, 0x282b30, 10), Cyl(.09, .09, .06, 0, .79, 0, 0x4b4e54, 10), Cyl(.11, .12, .12, 0, .06, 0, 0x78746c, 10)]),
    traffic_signals: mergeGeometries([Cyl(.06, .075, 3.3, 0, 1.65, 0, 0x454a52, 10), Bx(.30, .92, .2, 0, 2.85, .06, 0x16301f), Bx(.44, 1.06, .015, 0, 2.85, -.03, 0x101214), ...[2.57, 2.85, 3.13].map(y => tint(new THREE.CylinderGeometry(.125, .125, .16, 12, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(0, y, .24), 0x0e1f15)), ...[2.57, 2.85, 3.13].map(y => tint(new THREE.CylinderGeometry(.128, .128, .16, 12, 1, true, -Math.PI / 2, Math.PI).scale(-1, 1, 1).rotateX(-Math.PI / 2).translate(0, y, .24), 0x0e1f15))])
  };
  if (city.carta && city.pub) A.pisciacane = trovaPisciacane({ edifici: city.carta.edifici.map(e => e.r[0]), strade: city.carta.strade, solido: city.solidAt, pubblico: city.pub, centro: city.inCentro });
  const INGOMBRO = { pisciacane: [.14, .72, .14], bench: [.93, .85, .26], waste_basket: [.2, .9, .2], bollard: [.1, .8, .1], traffic_signals: [.08, 3.3, .08] };
  const istanze = (geo, mat, l, dy = 0, ds = 0, nome = '') => { if (!l.length) return; const im = new THREE.InstancedMesh(geo, mat, l.length); im.userData.nome = nome; l.forEach(([x, z, r], i) => { D.position.set(x + Math.sin(r) * ds, qui(x, z) + dy, z + Math.cos(r) * ds); const v = n => caso(x, z, n) - .5, luce = 1 + v(4) * .34; D.rotation.set(v(1) * .05, r + v(2) * .09, v(3) * .05); D.scale.set(1, 1 + v(5) * .06, 1); D.updateMatrix(); im.setMatrixAt(i, D.matrix); im.setColorAt(i, tinta.setRGB(luce * (1 + v(6) * .08), luce, luce * (1 - v(6) * .08))); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im); };
  // Ostacoli: una maglia di parallelepipedi per zona di 96 m (Rapier scorre l'elenco dei collider a ogni passo)
  const zone = new Map();
  const slab = ([x, z, y = 0], [a, h, d], dove = zone) => { const i = Math.floor(x / 96), j = Math.floor(z / 96), k = i + ',' + j; let Z = dove.get(k); if (!Z) dove.set(k, Z = { p: [], i: [], x: (i + .5) * 96, z: (j + .5) * 96 });
    const n = Z.p.length / 3, c = Math.cos(y), s = Math.sin(y), b = qui(x, z) - .1; for (const v of [b, b + h + .1]) for (const [u, w] of [[-a, -d], [a, -d], [a, d], [-a, d]]) Z.p.push(x + u * c + w * s, v, z - u * s + w * c);
    for (const [q, r, t, e] of [[4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]) Z.i.push(n + q, n + r, n + t, n + q, n + t, n + e); };
  if (A.pisciacane) { const P = creaPisciacane(A.pisciacane, qui, mobile); G.add(P.root); city.pisciacane = P; for (const q of A.pisciacane) slab(q, INGOMBRO.pisciacane); }
  // ferro battuto e legno all'aperto: spigoli mossi, mai due pezzi uguali
  consuma(G3.bench, .012, .4); consuma(G3.waste_basket, .010, .3); consuma(G3.bollard, .006, .15);
  { const mc = materialeCartelli(); for (const k of CARTELLI) { const l = A[k] || []; if (!l.length) continue; const g = geometriaCartello(k); istanze(g.sostegno, vMat, l, 0, 0, 'palo ' + k); istanze(g.faccia, mc, l, 0, 0, k); for (const q of l) slab(q, [.045, 2.5, .045]); } }
  { // a Porta Romana i pali dei semafori sono gialli (immagine di settembre 2025)
    const l = A.traffic_signals || [], g = q => Math.hypot(q[0] - 262, q[1] - 372) < 34; istanze(tint(new THREE.CylinderGeometry(.068, .083, 3.32, 10), 0xc99a2e).translate(0, 1.66, 0), vMat, l.filter(g), 0, 0, 'palo giallo'); }
  for (const k in G3) { const l = A[k] || []; istanze(G3[k], vMat, l, 0, 0, k); for (const q of l) slab(q, INGOMBRO[k]); }

  // Mezzi in sosta: nei posti che le foto aeree dal 2014 al 2023 mostrano di solito occupati (tools/carta/soste.py)
  if (city.carta?.soste) creaSoste({ city, world, RAPIER, fix, fleet });
  city.arredo = [...zone.values()].map(Z => ({ x: Z.x, z: Z.z, p: new Float32Array(Z.p), i: new Uint32Array(Z.i) }));
  for (const Z of city.arredo) world.createCollider(RAPIER.ColliderDesc.trimesh(Z.p, Z.i).setFriction(.5), fix);

  // Luci dei semafori mappati: lanterne raggruppate per incrocio e per fase, la stessa che rispettano le auto (traffico.js)
  const luce = (c, e) => std(c, .2, 0, { emissive: e, emissiveIntensity: 0 }), bulbo = new THREE.CylinderGeometry(.095, .095, .06, 10).rotateX(Math.PI / 2), lanterne = [], TS = A.traffic_signals || [];
  city.accendiSemafori = () => { const g = new Map(); city.fasi.forEach((s, i) => { const k = s.G.id + ',' + s.f; (g.get(k) || g.set(k, []).get(k)).push(i); });
    for (const l of g.values()) { const m = [luce(0x0a421c, 0x1ce864), luce(0x4a3408, 0xffb81c), luce(0x4a0a08, 0xff2214)]; m.forEach((q, k) => istanze(bulbo, q, l.map(i => TS[i]), [2.57, 2.85, 3.13][k], .18)); lanterne.push([l[0], m]); } };
  G.userData.update = (t, buio) => { const b = 2.8 + buio * 5; for (const [i, m] of lanterne) { const s = city.luceSemaforo(i); m.forEach((q, k) => { q.emissiveIntensity = k === s || s === 3 && k === 1 && t % 1 < .5 ? b : .05; }); } };
  return G;
}
