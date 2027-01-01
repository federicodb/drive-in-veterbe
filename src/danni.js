// Danni alle auto: la lamiera cede dove arriva il colpo, in proporzione alla velocità persa. Vernice graffiata, vetri incrinati e fanali spenti seguono la deformazione.
// Vale per l'auto che si guida (maglia sua) e per quelle urtate in strada o in sosta, che lasciano il lotto comune e diventano una maglia a sé finché restano in zona.
import * as THREE from 'three';
import { CARR, STYLES, atlanteDi, vehicleMaterial } from './vehicles.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const caso = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
/** rumore morbido fra -1 e 1, lungo circa 12 cm: le pieghe della lamiera */
const pieghe = (x, y, z) => (Math.sin(x * 11 + Math.sin(z * 8) * .8) + Math.sin(y * 13 + x * 6) + Math.sin(z * 12 + Math.sin(y * 9) * .7)) / 3;
export const profondo = dv => cl((dv - 3.2) * .014, 0, .18), quota = dv => dv < 2.2 ? 0 : cl(Math.pow(dv / 28, 1.55), .004, 1);

/** Il colpo entra sempre dalla faccia toccata: si risale contro il verso dell'urto fino al bordo della carrozzeria. Un frontale non può segnare la coda, neanche se il punto di contatto arriva sbagliato dalla fisica. */
export function faccia(a, d, hx, hz) { a.x = cl(a.x, -hx, hx); a.z = cl(a.z, -hz, hz); let t = 1e9; if (Math.abs(d.x) > .05) t = Math.min(t, (Math.sign(-d.x) * hx - a.x) / -d.x); if (Math.abs(d.z) > .05) t = Math.min(t, (Math.sign(-d.z) * hz - a.z) / -d.z); if (t < 1e8 && t > 0) { a.x -= d.x * t; a.z -= d.z * t; } return a; }
/** Una geometria che si può ammaccare e rimettere a nuovo. */
function lamiera(g) {
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, K = g.attributes.k, n = P.count, p0 = P.array.slice(), n0 = N.array.slice(), c0 = C.array.slice(), k0 = K.array.slice(), ix = g.index.array; let sald = null, facce = null;
  // vertici nello stesso punto e, per ognuno, i triangoli attorno: serve a ricalcolare la luce sulle pieghe senza aprire le giunte
  function legami() { const m = new Map(), id = sald = new Int32Array(n); let q = 0; for (let i = 0; i < n; i++) { const k = Math.round(p0[i * 3] * 900) + ',' + Math.round(p0[i * 3 + 1] * 900) + ',' + Math.round(p0[i * 3 + 2] * 900); let j = m.get(k); if (j === undefined) m.set(k, j = q++); id[i] = j; } facce = q; }
  const medie = (a, tocca) => { const S = new Float32Array(facce * 3); for (let t = 0; t < ix.length; t += 3) { const A = ix[t], B = ix[t + 1], D = ix[t + 2]; if (!(tocca[A] || tocca[B] || tocca[D])) continue; const ax = a[A * 3], ay = a[A * 3 + 1], az = a[A * 3 + 2], bx = a[B * 3] - ax, by = a[B * 3 + 1] - ay, bz = a[B * 3 + 2] - az, dx = a[D * 3] - ax, dy = a[D * 3 + 1] - ay, dz = a[D * 3 + 2] - az, x = by * dz - bz * dy, y = bz * dx - bx * dz, z = bx * dy - by * dx; for (const v of [A, B, D]) { const s = sald[v] * 3; S[s] += x; S[s + 1] += y; S[s + 2] += z; } } for (let i = 0; i < S.length; i += 3) { const l = Math.hypot(S[i], S[i + 1], S[i + 2]) || 1; S[i] /= l; S[i + 1] /= l; S[i + 2] /= l; } return S; };
  // Pellicole incollate (scritte e retro): ogni loro punto è legato al triangolo di lamiera che ha sotto, e ne segue pieghe, inclinazione e graffi. Si lega solo quando serve (prepara o primo colpo), con griglia spaziale.
  const pelle = [], attesa = [];
  function lega(o) {
    const g = o.geometry, A = g.attributes.position, m = A.count, lega = new Int32Array(m * 3), peso = new Float32Array(m * 3);
    // il foglio del retro nasce dai vertici stessi della scocca: legame diretto O(m) senza nessuna ricerca geometrica
    if (o.userData.sorgente?.length === m) {
      const src = o.userData.sorgente; for (let i = 0; i < m; i++) { lega[i * 3] = src[i]; peso[i * 3] = 1; }
    } else {
      const T = new THREE.Triangle(), q = V(), c = V(), b = V(); g.computeBoundingBox(); const box = g.boundingBox.clone().expandByScalar(.05), tb = new THREE.Box3(), vicini = [], S = .05, cel = new Map(), K_ = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
      for (let t = 0; t < ix.length; t += 3) { T.a.fromArray(p0, ix[t] * 3); T.b.fromArray(p0, ix[t + 1] * 3); T.c.fromArray(p0, ix[t + 2] * 3); tb.makeEmpty().expandByPoint(T.a).expandByPoint(T.b).expandByPoint(T.c); if (!tb.intersectsBox(box) || T.getArea() <= 1e-9) continue; vicini.push(t);
        const x0 = Math.floor(tb.min.x / S), x1 = Math.floor(tb.max.x / S), y0 = Math.floor(tb.min.y / S), y1 = Math.floor(tb.max.y / S), z0 = Math.floor(tb.min.z / S), z1 = Math.floor(tb.max.z / S);
        for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const k = K_(x, y, z); let l = cel.get(k); if (!l) cel.set(k, l = []); l.push(t); } }
      if (!vicini.length) return;
      for (let i = 0; i < m; i++) {
        q.fromBufferAttribute(A, i); let best = 1e9, bt = -1; const gx = Math.floor(q.x / S), gy = Math.floor(q.y / S), gz = Math.floor(q.z / S);
        const prova = t => { T.a.fromArray(p0, ix[t] * 3); T.b.fromArray(p0, ix[t + 1] * 3); T.c.fromArray(p0, ix[t + 2] * 3); T.closestPointToPoint(q, c); const d = c.distanceToSquared(q); if (d < best) { best = d; bt = t; b.copy(c); } };
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const l = cel.get(K_(gx + dx, gy + dy, gz + dz)); if (l) for (let u = 0; u < l.length; u++) prova(l[u]); }
        if (bt < 0) for (const t of vicini) prova(t);
        T.a.fromArray(p0, ix[bt] * 3); T.b.fromArray(p0, ix[bt + 1] * 3); T.c.fromArray(p0, ix[bt + 2] * 3); if (!T.getBarycoord(b, c)) c.set(1, 0, 0); for (let k = 0; k < 3; k++) { lega[i * 3 + k] = ix[bt + k]; peso[i * 3 + k] = c.getComponent(k); } }
    }
    if (!g.attributes.color) { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(m * 4).fill(1), 4)); o.material.vertexColors = true; o.material.needsUpdate = true; } o.frustumCulled = false; pelle.push({ g, m, lega, peso, a0: A.array.slice(), n0: g.attributes.normal.array.slice() });
  }
  function incolla(o) { attesa.push(o); }
  function preparaPelle() { while (attesa.length) lega(attesa.pop()); }
  function stendi() {
    preparaPelle();
    for (const o of pelle) { const A = o.g.attributes.position.array, M = o.g.attributes.normal.array, D = o.g.attributes.color.array;
      for (let i = 0; i < o.m; i++) { let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0, u = 0; for (let k = 0; k < 3; k++) { const v = o.lega[i * 3 + k], w = o.peso[i * 3 + k], j = v * 3; x += (P.array[j] - p0[j]) * w; y += (P.array[j + 1] - p0[j + 1]) * w; z += (P.array[j + 2] - p0[j + 2]) * w; nx += (N.array[j] - n0[j]) * w; ny += (N.array[j + 1] - n0[j + 1]) * w; nz += (N.array[j + 2] - n0[j + 2]) * w; u += (1 - (C.array[j] + .001) / (c0[j] + .001)) * w; }
        const j = i * 3, sp = Math.min(.004, Math.hypot(x, y, z) * .15); nx += o.n0[j]; ny += o.n0[j + 1]; nz += o.n0[j + 2]; const l = Math.hypot(nx, ny, nz) || 1; M[j] = nx / l; M[j + 1] = ny / l; M[j + 2] = nz / l; A[j] = o.a0[j] + x + nx / l * sp; A[j + 1] = o.a0[j + 1] + y + ny / l * sp; A[j + 2] = o.a0[j + 2] + z + nz / l * sp; D[i * 4 + 3] = cl(1 - Math.max(0, u - .12) * 1.5, .08, 1); }
      for (const k of ['position', 'normal', 'color']) o.g.attributes[k].needsUpdate = true; }
  }
  return {
    prepara() { if (!sald) legami(); preparaPelle(); }, incolla,
    /** p: punto colpito sulla superficie; d: verso in cui entra il colpo (unitario); dv: velocità persa, m/s; largo: mezza larghezza del contatto (palo .1, muro .9). La fiancata cede più del muso, che ha i longheroni */
    colpo(p, d, dv, largo = .35) {
      if (!sald) legami(); const fianco = Math.abs(d.x), giu = profondo(dv) * (1 + .25 * fianco) * cl(1.15 - largo * .35, .8, 1.15); if (giu < .003) return 0;
      const R = cl(largo * .65 + .12 + dv * .012, .22, .72), portata = .12 + giu * 1.45, a = P.array, tocca = new Uint8Array(n); let presi = 0;
      for (let i = 0; i < n; i++) {
        const x = p0[i * 3], y = p0[i * 3 + 1], z = p0[i * 3 + 2];
        if (y > .65 && p.y < .45) continue; // un urto su paraurti/fiancata non deforma mai il tetto
        const X = x - p.x, Y = (y - p.y) * 1.15, Z = z - p.z, entra = X * d.x + Y * d.y + Z * d.z, fondo = Math.max(0, entra); if (fondo >= portata) continue; const r = Math.sqrt(Math.max(0, X * X + Y * Y + Z * Z - entra * entra)); if (r >= R) continue;
        const f = (1 - (r / R) ** (largo > .6 ? 3 : 2)) ** 2 * (1 - (fondo / portata) ** 1.5), w = pieghe(x, y, z), h = giu * f * (.90 + .16 * w), qx = a[i * 3] - x + d.x * h, qy = a[i * 3 + 1] - y + d.y * h + giu * .06 * f * w, qz = a[i * 3 + 2] - z + d.z * h, l = Math.hypot(qx, qy, qz), s = l > .20 ? .20 / l : 1;
        a[i * 3] = x + qx * s; a[i * 3 + 1] = y + qy * s; a[i * 3 + 2] = z + qz * s; tocca[i] = 1; presi++;
        const g_ = f * cl(dv / 11, .12, 1), vern = K.array[i * 4] > .5; if (vern) { const gr = caso(Math.round(x * 14), Math.round(y * 60), Math.round(z * 14)) < g_ * .6 ? 1 : 0; K.array[i * 4 + 1] = Math.min(.75, K.array[i * 4 + 1] + g_ * .25); for (let c = 0; c < 3; c++) C.array[i * 3 + c] *= 1 - g_ * (.12 + .28 * gr); }
        else if (k0[i * 4 + 3] > .2) { if (l * s > .035) { K.array[i * 4 + 3] = 0; for (let c = 0; c < 3; c++) C.array[i * 3 + c] = c0[i * 3 + c] * .35; } }
        else if (k0[i * 4 + 1] < .08 && l * s > .018) { K.array[i * 4 + 1] = .62; const b = .20 + .22 * caso(Math.round(x * 30), Math.round(y * 30), Math.round(z * 30)); C.array[i * 3] = b * .95; C.array[i * 3 + 1] = b; C.array[i * 3 + 2] = b * 1.02; }
      }
      if (!presi) return 0; const S0 = medie(p0, tocca), S1 = medie(a, tocca); for (let i = 0; i < n; i++) if (tocca[i]) { const s = sald[i] * 3, x = n0[i * 3] + (S1[s] - S0[s]) * .65, y = n0[i * 3 + 1] + (S1[s + 1] - S0[s + 1]) * .65, z = n0[i * 3 + 2] + (S1[s + 2] - S0[s + 2]) * .65, l = Math.hypot(x, y, z) || 1; N.array[i * 3] = x / l; N.array[i * 3 + 1] = y / l; N.array[i * 3 + 2] = z / l; }
      for (const q of [P, N, C, K]) q.needsUpdate = true; stendi(); return presi;
    },
    nuovo() { P.array.set(p0); N.array.set(n0); C.array.set(c0); K.array.set(k0); for (const q of [P, N, C, K]) q.needsUpdate = true; stendi(); }
  };
}

/** L'auto che si guida. geo: le sue geometrie (dettagliata e semplificata); mis: misure; dy: quanto stanno sotto l'origine del telaio. */
export function dannoMio(geo, mis, scritte = [], dy = .57) {
  const L = [...new Set(geo)].map(lamiera); for (const o of scritte) L[0].incolla(o); const d = {
    totale: 0, muso: 0, tira: 0, colpi: 0, zone: {}, prepara() { for (const l of L) l.prepara(); },
    /** p, verso: nello spazio dell'auto. Torna la quota di danno di questo colpo. */
    colpo(p, verso, dv, largo) {
      const q = quota(dv); if (!q) return 0; const a = p.clone(), hx = mis.W / 2, hz = mis.L / 2; a.y = cl(a.y, .30 - dy, mis.H * .62 - dy); faccia(a, verso, hx, hz); for (const l of L) l.colpo(a, verso, dv, largo);
      d.totale = Math.min(1, d.totale + q); if (a.z > hz * .6 && verso.z < -.3) d.muso = Math.min(1, d.muso + q * 1.3); if (a.z > mis.L * .2 && Math.abs(a.x) > hx * .35) d.tira = cl(d.tira - Math.sign(a.x) * q * .5 * Math.abs(a.x) / hx, -1, 1);     // si storce la ruota davanti dal lato colpito; un tamponamento non tira lo sterzo
      const u = cl(a.z / hz, -1, 1), l = a.x / hx, lat = Math.abs(l) > .4 ? l > 0 ? 's' : 'd' : '', add = (k, f) => d.zone[k] = Math.min(1, (d.zone[k] || 0) + cl(q * 3.2 + .12, 0, 1) * f), fronte = Math.abs(verso.z) >= Math.abs(verso.x);      // x positivo = sinistra
      if (fronte) { const p = verso.z < 0 ? 'a' : 'p'; add(p + (lat && largo < .8 ? lat : ''), 1); if (!lat || largo >= .8) { add(p + 's', .6); add(p + 'd', .6); } if (q > .1) add(p === 'a' ? 'cofano' : 'baule', .7); if (p === 'a' && q > .16) add('motore', .8); if (q > .22) add(p === 'a' ? 'vetroa' : 'vetrop', .6); }
      else { const k = l > 0 ? 's' : 'd'; if (u > .45) { add('a' + k, 1); add('ruota_a' + k, .7); } else if (u < -.45) { add('p' + k, 1); add('ruota_p' + k, .7); } else { add('porta_' + k, 1); if (q > .12) add('vetro_' + k, .7); } }
      d.colpi++; return q;
    },
    /** quanto rende ancora il motore */
    get spinta() { return 1 - .15 * d.totale - .55 * d.muso; }, ripara() { for (const l of L) l.nuovo(); d.totale = d.muso = d.tira = d.colpi = 0; d.zone = {}; }
  };
  return d;
}

/** Le auto degli altri. */
export function creaDanni({ scene, mobile }) {
  const MAX = mobile ? 4 : 10, vive = [], root = new THREE.Group(); scene.add(root);
  const materia = (S, c) => { const m = vehicleMaterial(c, false, S.parco ? atlanteDi.parco : undefined); m.side = THREE.DoubleSide; return m; };
  { const k = Object.keys(CARR)[0]; if (k) { const o = new THREE.Mesh(CARR[k], materia({ parco: true }, 0xffffff)); o.visible = false; o.castShadow = o.receiveShadow = true; root.add(o); } }   // mai visibile: lo shader è pronto prima del primo urto
  function via(o) { o.v.danno = null; root.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); vive.splice(vive.indexOf(o), 1); }
  return {
    vive,
    /** v: scheda dell'auto; p (mondo): punto; dir (mondo): verso del colpo; dv: velocità presa */
    colpo(v, p, dir, dv) {
      const S = STYLES[v.style], src = [CARR[v.style + '_a'], CARR[v.style + '_b']].find(g => g?.attributes.position.count < 2e4) || CARR[v.style + '_b'] || CARR[v.style + '_a']; if (!src || S.fermo || dv < 1.6) return; let o = v.danno;
      if (!o) { if (vive.length >= MAX) via(vive.reduce((a, b) => a.d > b.d ? a : b)); const g = src.clone(); o = v.danno = { v, m: new THREE.Mesh(g, materia(S, v.color)), L: lamiera(g), d: 0, tot: 0, vista: false }; o.m.castShadow = false; o.m.receiveShadow = true; o.m.matrixAutoUpdate = false; o.m.visible = false; root.add(o.m); vive.push(o); }
      const c = Math.cos(v.yaw), s = Math.sin(v.yaw), loc = (x, y, z) => V(x * c - z * s, y, x * s + z * c), a = loc(p.x - v.x, p.y - v.y, p.z - v.z), e = loc(dir.x, 0, dir.z).normalize(); faccia(a, e, S.W / 2, S.L / 2); a.y = cl(a.y, .3, S.H * .62); o.L.colpo(a, e, dv, .55); o.tot = Math.min(1, o.tot + quota(dv));
    },
    /** Prima della flotta: chi non viene richiamato non si vede. */
    prima(x, z) { for (const o of [...vive]) { o.m.visible = false; o.d = Math.hypot(o.v.x - x, o.v.z - z); if (o.d > 260) via(o); } },
    metti(o, M, spenta, freno) { o.m.visible = true; o.m.matrix.copy(M); o.m.matrixWorld.copy(M); const u = o.m.material.userData.u; u.uHead.value = spenta ? 0 : this.fari?.uHead.value ?? .5; u.uTail.value = spenta ? .02 : (this.fari?.uTail.value ?? .06) + (freno ? 1.5 : 0); }
  };
}
