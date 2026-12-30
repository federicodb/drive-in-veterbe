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
  const pepMat = new THREE.MeshStandardMaterial({
    color: 0xc2beb6, map: T.pep.A, roughness: .84, bumpMap: T.noise, bumpScale: 2.2
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x224440, roughness: .05, metalness: .05, clearcoat: 1, bumpMap: T.noise, bumpScale: 1.4
  });

  const usedFountains = [];
  for (const [fx, fz] of city.fountains || []) {
    if (city.carta && (inMorte(fx, fz) || inPiazzaGesu(fx, fz) || suSacrario(fx, fz) || conFontana(fx, fz))) continue;   // queste hanno il loro modello
    if (usedFountains.some(p => Math.hypot(p[0] - fx, p[1] - fz) < 10)) continue;
    usedFountains.push([fx, fz]);
    const gy = H(fx, fz);
    const F = new THREE.Group();
    F.position.set(fx, gy, fz);

    const lat = (pts, seg) => {
      const m = new THREE.Mesh(consuma(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg), seg < 10 ? .022 : .012, .45), pepMat);
      m.castShadow = m.receiveShadow = true;
      F.add(m);
    };
    lat([[2.5, -.8], [2.5, .14], [2.2, .14], [2.2, .28], [1.9, .28]], 8);
    lat([[1.85, .22], [1.9, .34], [1.82, .42], [1.82, .95], [1.92, 1.0], [1.92, 1.12], [1.65, 1.12], [1.65, .5], [0, .5]], 8);
    lat([[.32, .5], [.28, 1.4], [.40, 1.5], [.92, 1.75], [.98, 1.88], [.88, 1.88], [.34, 1.72], [.20, 1.8], [.23, 2.3], [.16, 2.5], [.20, 2.9], [.13, 3.1], [.09, 3.7], [.15, 3.8], [0, 4.05]], 18);

    const wa = new THREE.Mesh(new THREE.CircleGeometry(1.66, 22).rotateX(-Math.PI / 2), waterMat);
    wa.position.y = .98;
    F.add(wa);
    G.add(F);
    world.createCollider(RAPIER.ColliderDesc.cylinder(.75, 1.9).setTranslation(fx, gy + .4, fz), fix);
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
