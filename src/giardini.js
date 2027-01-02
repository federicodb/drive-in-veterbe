// Alberi di viali, boschi e giardini privati. Posizione e larghezza delle chiome dei giardini vengono dall'ortofoto 2023 (tools/carta/chiome.py, misura_alberi.py): il numero è già la scala del modello;
// specie e altezza sono stimate. Modelli leggeri da tools/blender/verde.py, un disegno per specie, e solo nelle celle che si vedono.
import { verdeLandmark } from './landmark.js';
import * as THREE from 'three';
import { materialeChioma, conGuscio, ombraVerde, alberoNudo, rada } from './verde.js';
import { stagione, calendario } from './stagioni.js';
import { VICINA, LARGA } from './render/ombre.js';

import { rilevato } from './sacrario.js';
import { creaChiome } from './panorama.js';
import { piante } from './palazzogatti.js';
import { VERDE_MORTE } from './piazzamorte.js';
import { VERDE_GESU } from './piazzagesu.js';
import { VERDE_PONTE, CIPRESSI_PONTE } from './pontedelduomo.js';
import { VERDE_DUOMO } from './piazzaduomo.js';
import { VERDE_PERIFERIA } from './periferia.js';
import { VERDE_CARLETTI, VERDE_TRINITA } from './verdeCentro.js';

const SPECIE = ['latifoglia', 'cipresso', 'pino', 'olivo', 'cespuglio', 'leccio'], SEMPRE = 5;   // il leccio usa il modello della latifoglia ma non perde le foglie
// colori d'autunno: tigli e noci gialli, platani e querce bruni, rossi rari
const AUTUNNO = [0x94782c, 0x9c8034, 0x86602f, 0x6f4d2c, 0x7d6630, 0x75582c, 0x8a7a34, 0x784630].map(c => new THREE.Color(c)), FRESCO = new THREE.Color(0x6f8f33);
const TINTE = [[0x4f6330, 0x5f7238, 0x435a2c, 0x6b7a3e], [0x2f4226, 0x374b2a], [0x46602f, 0x527038], [0x77836a, 0x6c7a5c], [0x50672f, 0x64763a, 0x3f5729, 0x74653a], [0x3c4d2b, 0x465631, 0x34452a]];
const caso = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };

// foglia vera di ogni specie: allungamento e misura in metri (il pino ha ciuffi d'aghi, il cipresso scaglie minute)
const FOGLIA = [[1.8, .076], [2.6, .040], [3.2, .056], [3.1, .052], [1.9, .062], [1.8, .062]];

export function creaGiardini(gltf, city, H, time, mobile) {
  const root = new THREE.Group(), geo = {};
  gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => {
    if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld), c = g.attributes.color, d = new Float32Array(c.count * 3);
    for (let i = 0; i < c.count; i++) { d[i * 3] = c.getX(i); d[i * 3 + 1] = c.getY(i); d[i * 3 + 2] = c.getZ(i); } g.deleteAttribute('color'); g.setAttribute('dati', new THREE.BufferAttribute(d, 3)); geo[o.name] = g;
  });
  for (const l of 'ab') geo['leccio_' + l] = geo['latifoglia_' + l];
  const C = 32, celle = new Map(), O = new THREE.Object3D(), col = new THREE.Color();
  const metti = (x, z, k, s, alto = 1, rosso = false) => { if (k === 0 && !rosso && caso(x, z, 9) < .3) k = SEMPRE;
    const i = Math.floor(x / C), j = Math.floor(z / C), n = i + ',' + j; let c = celle.get(n); if (!c) celle.set(n, c = { x: (i + .5) * C, z: (j + .5) * C, a: [] });
    c.a.push({ k, x, z, s, h: alto, rosso, m: null, c: null });
  };
  // giacitura e tinta si calcolano quando la cella si vede la prima volta: in tutta la città le chiome sono decine di migliaia
  const prepara = t => { const { x, z, s } = t, T = TINTE[t.k]; O.position.set(x, t.y ?? H(x, z) - .05, z); O.rotation.y = caso(x, z, 3) * 6.283; O.scale.set(s, s * t.h, s); O.updateMatrix(); t.m = new Float32Array(O.matrix.elements);
    col.setHex(T[caso(x, z, 5) * T.length | 0]).multiplyScalar(.85 + caso(x, z, 6) * .3); if (t.k === 0) { const v = caso(x, z, 7); col.lerp(FRESCO, stagione.fresco * .55).lerp(AUTUNNO[caso(x, z, 8) * AUTUNNO.length | 0], Math.min(1, Math.max(0, stagione.autunno * 1.6 - v * .6)) * .92); } if (t.rosso === true) col.setHex(0x4a2830).multiplyScalar(.8 + caso(x, z, 6) * .4); if (t.tinta) col.setHex(t.tinta).multiplyScalar(.88 + caso(x + t.y, z, 6) * .24); t.c = [col.r, col.g, col.b]; };
  for (const [x, z, sp, r] of city.trees) { if (sp) { if (sp === 'tiglio') { metti(x, z, 0, 2.3 + caso(x, z, 2) * .45, 1.05, 2); continue; } if (sp === 'prugno') { metti(x, z, 0, 1.55 + caso(x, z, 2) * .30, .88, true); continue; } sp === 'pino' ? metti(x, z, 2, 4.0 + caso(x, z, 2) * .9, 1.12) : metti(x, z, 0, 1.65 + caso(x, z, 2) * .35, 1.35); continue; } const q = caso(x, z, 1), s = r ?? 1.2 + caso(x, z, 2) * 1.1;      // raggio misurato (misura_alberi.py); un pino ha la chioma larga, un cipresso stretta
    s > 2.4 && q > .55 && q < .8 ? metti(x, z, 2, s, s > 3.5 ? 3.5 / s * .85 + .18 : 1) : s < 1.5 && q > .8 ? metti(x, z, 1, .8 + s * .7) : metti(x, z, 0, s, s > 3.0 ? 3.0 / s * .82 + .20 : s < 1.4 ? 1.05 : .96); }
  for (const [x, z, r, t] of city.carta?.chiome || []) {
    if (city.solidAt(x, z) || rilevato(x, z)) continue;
    // Franco di sicurezza: nessun tronco d'albero da ortofoto nasce sul bordo asfalto delle strade carrabili (es. Viale Trieste/Fiume)
    if (t !== 3 && city.nearRoad) { const nr = city.nearRoad(x, z, q => q.car && q.w >= 5); if (nr && nr.d < nr.r.w * .5 + .95) continue; }
    const q = caso(x, z, 1);
    const inRocca = x > -195 && x < -118 && z > -485 && z < -405;
    if (inRocca && t === 3) continue; // Piazza della Rocca: rimossi cespugli fantasma sui marciapiedi (verificato da foto Panoramax)
    if (inRocca && r >= 1.8) { metti(x, z, SEMPRE, Math.min(3.6, r), r > 3.0 ? 3.0 / r * .85 + .18 : 1.02); continue; } // grandi lecci sempreverdi secolari di Piazza della Rocca
    if (t === 9) metti(x, z, 1, r, 1.2); else if (t === 3) metti(x, z, 4, r, Math.min(1.25, 1.05 / Math.max(.75, r)) + q * .18); else if (t === 2) metti(x, z, 3, r * 1.0); else if (r < 1.5 && q < .16) metti(x, z, 1, .8 + r * .65); else if (r > 2.5 && q < .16) metti(x, z, 2, r, r > 3.5 ? 3.5 / r * .82 + .18 : .95); else metti(x, z, 0, r, r > 3.0 ? 3.0 / r * .80 + .22 : r < 1.6 ? 1.05 : .92 + q * .14);
  }
  for (const [x, z, y, k = .62] of city.vasi || []) { metti(x, z, 4, k * .58, 1.08); const c = celle.get(Math.floor(x / C) + ',' + Math.floor(z / C)); c.a[c.a.length - 1].y = y; }   // arbusti proporzionati dentro i vasi e fioriere
  if (city.carta) for (const [x, z, y, k] of [...VERDE_MORTE, ...VERDE_GESU, ...VERDE_PONTE]) { metti(x, z, 4, k * .82, 1.02); const c = celle.get(Math.floor(x / C) + ',' + Math.floor(z / C)); c.a[c.a.length - 1].y = H(x, z) + y; }   // fioriere di piazza della Morte, piazza del Gesù e ponte del Duomo
  if (city.carta) for (const [x, z, k, r, h] of [...VERDE_DUOMO, ...CIPRESSI_PONTE, ...VERDE_PERIFERIA]) metti(x, z, k, r, h);   // cipresso della Loggia dei Papi + cipressi Ponte del Duomo + cipressi/pini San Lazzaro, Cassia Nord e Viale Trieste
  if (city.carta) for (const [x, z, k, r, h] of [...VERDE_CARLETTI, ...VERDE_TRINITA]) if (!city.solidAt?.(x, z)) metti(x, z, k, r, h);   // verde reale lungo Via Tommaso Carletti e Piazza della Trinità / San Giovanni Decollato
  if (city.carta) for (const [x, y, z, r, k, h, tinta] of city.verdeCentro || []) { metti(x, z, k, r, h); const c = celle.get(Math.floor(x / C) + ',' + Math.floor(z / C)), t = c.a[c.a.length - 1]; t.y = y; if (tinta) t.tinta = tinta; }   // vasi in terracotta e rampicanti (edera/gelsomino) di Via Carletti e del centro storico
  if (city.carta) for (const [x, z, y, k, s, h] of piante(H)) { metti(x, z, k, s, h); const c = celle.get(Math.floor(x / C) + ',' + Math.floor(z / C)); c.a[c.a.length - 1].y = y; }   // palazzo Gatti: le piante nate sulla sommità e i vasi del rientro
  if (city.carta) for (const [x, y, z, r, k, h, tinta] of verdeLandmark()) { metti(x, z, k, r, h); const c = celle.get(Math.floor(x / C) + ',' + Math.floor(z / C)), t = c.a[c.a.length - 1]; t.y = y; t.tinta = tinta; }   // edera, olivi e fioriere viste nelle foto
  // dehors del centro: cespugli nelle fioriere del bordo (il cassone lo disegna leggeri.js)
  for (const b of city.B || []) if (b.leggero === 'dehors' && city.inCentro?.(b.cx, b.cz)) b.o.forEach((p, i) => { const q = b.o[(i + 1) % b.o.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.round(l / 1.5); if (l > 1.2) for (let j = 0; j < m; j++) if (caso(p[0] + j, p[1], 4) < .6) { const t = (j + .5) / m, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; metti(x, z, 4, .34, 1.1); const c = celle.get(Math.floor(x / C) + ',' + Math.floor(z / C)); c.a[c.a.length - 1].y = H(x, z) + .42; } });
  const lista = [...celle.values()], MA = mobile ? 130 : 440, MB = mobile ? 560 : 2400, I = {}, omb = ombraVerde();
  for (const n of SPECIE) for (const [l, M] of [['a', MA], ['b', MB]]) {
    const [al, gr] = FOGLIA[SPECIE.indexOf(n)], mt = materialeChioma(time, { l: al, g: gr, cade: n === 'latifoglia' }), g = conGuscio(geo[n + '_' + l], l === 'a' ? mobile ? [.05] : [.032, .072] : [.06]);
    const o = new THREE.InstancedMesh(g, mt, M); o.customDepthMaterial = omb; o.count = 0; o.visible = false; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.setColorAt(0, col); o.instanceColor.setUsage(THREE.DynamicDrawUsage);
    o.castShadow = l === 'a'; o.receiveShadow = true; o.renderOrder = l === 'a' ? 20 : 43; root.add(o); I[n + l] = o;
  }
  // solo per il sole: 'n' gli alberi vicini che la telecamera non vede (o vede da lontano, senza ombra propria), 'l' tutti quelli della mappa larga
  const OM = mobile ? 900 : 3500, Q = {}; for (const n of SPECIE) for (const k of ['n', 'l']) { const o = new THREE.InstancedMesh(geo[n + '_b'], I[n + 'b'].material, OM); o.customDepthMaterial = omb; o.count = 0; o.frustumCulled = false; o.castShadow = true; o.layers.set(k === 'n' ? VICINA : LARGA); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(o); Q[n + k] = o; }
  // la latifoglia ha tre forme: piena, rada (rami e poche foglie), nuda. Si prepara solo quella che serve
  const forme = {}, forma = l => { const f = stagione.foglie, k = f > .995 ? 'piena' : f < .005 ? 'nuda' : 'rada', i = l + k; if (!forme[i]) { const nuda = alberoNudo(l === 'a' && !mobile); forme[i] = k === 'nuda' ? nuda : rada(nuda, forme[l + 'piena']); } return forme[i]; }; for (const l of 'ab') { forme[l + 'piena'] = I['latifoglia' + l].geometry; } forme.o = Q.latifoglian.geometry;
  const vesti = () => { for (const l of 'ab') I['latifoglia' + l].geometry = forma(l); const om = stagione.foglie > .4 ? forme.o : forma('b'); Q.latifoglian.geometry = Q.latifoglial.geometry = om; for (const c of lista) for (const t of c.a) if (t.k === 0) t.m = null; firma = -1; };
  const riempi = (k, l) => { for (const n of SPECIE) Q[n + k].count = 0; for (const t of l) { const o = Q[SPECIE[t.k] + k]; if (o.count >= OM) continue; if (!t.m) prepara(t); o.instanceMatrix.array.set(t.m, o.count++ * 16); } for (const n of SPECIE) { const o = Q[n + k]; o.visible = o.count > 0; if (o.count) { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, o.count * 16); o.instanceMatrix.needsUpdate = true; } } };
  const VICINO = mobile ? 20 : 38, FAR = mobile ? 120 : 260; let px = 1e9, pz = 1e9, firma = -1, giro = 0; vesti(); calendario.cambia(vesti);
  const forme_ = SPECIE.map((n, i) => { const g = geo[n + '_b']; g.computeBoundingBox(); const b = g.boundingBox, H_ = b.max.y, r = (b.max.x - b.min.x + b.max.z - b.min.z) / 4, basso = [.26, .06, .55, .22, .02, .24][i] * H_; return { r: r * .92, h: (H_ - basso) / 2, y: (H_ + basso) / 2 }; }), lontane = creaChiome({ celle: lista, C, FAR, prepara, forme: forme_, scena: root }); calendario.cambia(() => lontane.rifai());
  const aggiungi = items => {
    let n = 0;
    for (const [x, z, k, s, alto = 1, y] of items) {
      const i = Math.floor(x / C), j = Math.floor(z / C), key = i + ',' + j;
      let c = celle.get(key);
      if (!c) { c = { x: (i + .5) * C, z: (j + .5) * C, a: [] }; celle.set(key, c); lista.push(c); }
      c.a.push({ k, x, z, s, h: alto, rosso: false, y, m: null, c: null }); n++;
    }
    if (n) { firma = -1; lontane.rifai(); }
  };
  if (city._codaAlberi?.length) { aggiungi(city._codaAlberi); city._codaAlberi.length = 0; }
  city.aggiungiAlberi = aggiungi;
  return { root, aggiungi, piante: () => lista.flatMap(c => c.a), lontane, larga(x, z, R) { const l = []; for (const c of lista) if (Math.hypot(c.x - x, c.z - z) < R + C) l.push(...c.a.filter(t => t.s > 1.2)); riempi('l', l); }, totale: lista.reduce((a, c) => a + c.a.length, 0), update(x, z, vista, q = 1) {
    if (giro++ % 5) return; const near = VICINO * Math.max(.6, q); let f = 0, n = 0; const V = [];
    for (const c of lista) { const d = Math.hypot(Math.max(0, Math.abs(c.x - x) - C / 2), Math.max(0, Math.abs(c.z - z) - C / 2)); c.v = d < FAR && (d < 30 || !vista || vista.alto(c.x, c.z)); if (c.v) { c.d = d; V.push(c); f = (f * 31 + n) | 0; } n++; }
    if (f === firma && Math.hypot(x - px, z - pz) < 4) return; firma = f; px = x; pz = z; V.sort((a, b) => a.d - b.d); for (const k in I) I[k].count = 0;
    for (const c of V) for (const t of c.a) { const d = Math.hypot(t.x - x, t.z - z); let o = I[SPECIE[t.k] + (d < near ? 'a' : 'b')]; if (o.count >= o.instanceMatrix.count) continue; const i = o.count++; if (!t.m) prepara(t); o.instanceMatrix.array.set(t.m, i * 16); o.instanceColor.array.set(t.c, i * 3); }
    { const l = []; for (const c of lista) { const d = Math.hypot(Math.max(0, Math.abs(c.x - x) - C / 2), Math.max(0, Math.abs(c.z - z) - C / 2)); if (d < 75) for (const t of c.a) { const e = Math.hypot(t.x - x, t.z - z); if (e < 85 && !(c.v && e < near)) l.push(t); } } riempi('n', l); }
    for (const k in I) { const o = I[k]; o.visible = o.count > 0; if (!o.visible) continue; for (const a of [o.instanceMatrix, o.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, o.count * a.itemSize); a.needsUpdate = true; } }
  } };
}
