// Ferrovia di Viterbo: binari, galleria, ponti, linea aerea, banchine, passaggio a livello e treni che seguono l'orario vero.
// Rilevati: tracciati, gallerie, fermate, banchine e passaggio a livello (OpenStreetMap); orari (ViaggiaTreno e GTFS Cotral, tools/carta/orari.py).
// STIMATI: quota del binario (dal terreno, lisciata), sagoma del convoglio (elettrotreno regionale a cinque casse, 82 m), pali ogni 45 m, velocità.
import * as THREE from 'three';
import { H } from './city.js';

const lin = q => { const c = new THREE.Color(q); return [c.r, c.g, c.b]; }, cl = (x, a, b) => x < a ? a : x > b ? b : x;
const nuovo = () => ({ p: [], n: [], c: [], i: [] });
function geo(b) { const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', b.p], ['normal', b.n], ['color', b.c]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(b.i); g.computeBoundingSphere(); return g; }
/** quadrilatero con faccia rivolta verso n */
function quad(b, A, B, C, D, n, col) { const k = b.p.length / 3, e = [0, 1, 2].map(i => B[i] - A[i]), f = [0, 1, 2].map(i => C[i] - A[i]), d = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2]; for (const v of [A, B, C, D]) { b.p.push(...v); b.n.push(...n); b.c.push(...col); } b.i.push(...(d > 0 ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2])); }
function scatola(b, x0, x1, y0, y1, z0, z1, c) { quad(b, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], c); quad(b, [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], c); quad(b, [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], c); quad(b, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], c); quad(b, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], c); quad(b, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], c); }

const PIETRISCO = lin('#6b655d'), FERRO = lin('#5b4a40'), LUCIDO = lin('#a9a7a2'), TRAVERSA = lin('#8b867c'), PALO = lin('#8c9396'), CEMENTO = lin('#9a958a'), MURO = lin('#5f5a52'), BUIO = lin('#15130f');

export function creaFerrovia({ dati, world, RAPIER, fix, mobile }) {
  const root = new THREE.Group(), pezzi = [], M = { tutto: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), ferro: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .55 }), tubo: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, emissive: '#ffe2b8', emissiveIntensity: 0 }), lampade: new THREE.MeshBasicMaterial({ color: '#ffe9c4' }) };
  const L = {}; for (const k in dati.linee) { const { p, g } = dati.linee[k], S = [0]; for (let i = 1; i < p.length; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); L[k] = { p, g, S, tot: S.at(-1) }; }
  // la Viterbo–Attigliano parte dal terzo binario e si riunisce dopo la stazione
  { const v = L.VA, q3 = dati.stazioni['Porta Fiorentina'].find(q => q.n === '3').q, d = [q3[0] - v.p[0][0], q3[1] - v.p[0][1]]; v.p.forEach((p, i) => { const t = cl(1 - (v.S[i] - 105) / 90, 0, 1), k = t * t * (3 - 2 * t); p[0] += d[0] * k; p[1] += d[1] * k; }); }
  const versore = (p, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const mesh = (b, m, ombra = true) => { if (!b.p.length) return; const o = new THREE.Mesh(geo(b), m); o.receiveShadow = true; o.castShadow = ombra && !mobile; root.add(o); pezzi.push(o); };

  const binario = (p, gal, principale) => {
    for (let a = 0; a < p.length - 1; a += 36) {
      const T = nuovo(), F = nuovo(), U = nuovo(), Z = Math.min(p.length - 1, a + 36);
      for (let i = a; i < Z; i++) {
        const A = p[i], B = p[i + 1], u = versore(p, i), w = versore(p, i + 1), n = [-u[1], u[0]], m = [-w[1], w[0]], P = (t, y) => [A[0] + n[0] * t, A[2] + y, A[1] + n[1] * t], Q = (t, y) => [B[0] + m[0] * t, B[2] + y, B[1] + m[1] * t], l = Math.hypot(B[0] - A[0], B[1] - A[1]), N = [n[0], 0, n[1]], O = [-n[0], 0, -n[1]], mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, sotto = (A[2] + B[2]) / 2 - H(mx, mz), pl = dati.pl.some(q => Math.hypot(q[0] - mx, q[1] - mz) < 7), g = gal && (gal[i] || gal[i + 1]);
        for (const t of [-.7175, .7175]) for (const [x, y0, y1, c] of [[.036, -.17, 0, LUCIDO], [.07, -.17, -.145, FERRO]]) { quad(F, P(t - x, y1), Q(t - x, y1), Q(t + x, y1), P(t + x, y1), [0, 1, 0], c); if (!pl) { quad(F, P(t + x, y0), Q(t + x, y0), Q(t + x, y1), P(t + x, y1), N, FERRO); quad(F, P(t - x, y0), Q(t - x, y0), Q(t - x, y1), P(t - x, y1), O, FERRO); } }
        if (!pl) { const k = Math.max(1, Math.round(l / .62)); for (let j = 0; j < k; j++) { const f = (j + .5) / k, c = [A[0] + (B[0] - A[0]) * f, A[2] + (B[2] - A[2]) * f - .145, A[1] + (B[1] - A[1]) * f], R = (t, s, y) => [c[0] + n[0] * t + u[0] * s, c[1] + y, c[2] + n[1] * t + u[1] * s]; quad(T, R(-1.2, -.12, 0), R(1.2, -.12, 0), R(1.2, .12, 0), R(-1.2, .12, 0), [0, 1, 0], TRAVERSA.map(v => v * (.85 + (Math.sin((mx + j) * 12.9) * .5 + .5) * .3))); } }
        if (principale || sotto > .3) { // massicciata: corona piana e scarpa
          if (!pl) { const v = .9 + (Math.sin(mx * 3.1 + mz * 1.7) * .5 + .5) * .2, c = PIETRISCO.map(q => q * v); quad(T, P(-1.75, -.16), Q(-1.75, -.16), Q(1.75, -.16), P(1.75, -.16), [0, 1, 0], c); for (const d of [1, -1]) quad(T, P(d * 1.75, -.16), Q(d * 1.75, -.16), Q(d * 2.7, -.75), P(d * 2.7, -.75), [n[0] * d * .53, .85, n[1] * d * .53], c); }
          if (sotto > 1.3 && !g) { // sulle vie incassate il binario corre su un impalcato
            for (const d of [1, -1]) { quad(T, P(d * 2.7, -1.5), Q(d * 2.7, -1.5), Q(d * 2.7, .25), P(d * 2.7, .25), [n[0] * d, 0, n[1] * d], CEMENTO); quad(T, P(d * 2.45, -.7), Q(d * 2.45, -.7), Q(d * 2.45, .25), P(d * 2.45, .25), [-n[0] * d, 0, -n[1] * d], CEMENTO); quad(T, P(d * 2.45, .25), Q(d * 2.45, .25), Q(d * 2.7, .25), P(d * 2.7, .25), [0, 1, 0], CEMENTO); for (const y of [.75, 1.2]) quad(F, P(d * 2.6, y), Q(d * 2.6, y), Q(d * 2.6, y + .05), P(d * 2.6, y + .05), [n[0] * d, 0, n[1] * d], PALO); }
            quad(T, P(-2.7, -1.5), Q(-2.7, -1.5), Q(2.7, -1.5), P(2.7, -1.5), [0, -1, 0], CEMENTO); }
        }
        if (g) { // galleria: volta di pietra, con una lampada ogni venti metri
          const cima = q => cl(H(q[0], q[1]) - q[2] - .3, 4.05, 5), ya = cima(A), yb = cima(B), arco = [[2.45, -.7], [2.45, .6], [2.45, .72], [1.85, .9], [1, .985], [0, 1]]; for (const d of [1, -1]) for (let k = 0; k + 1 < arco.length; k++) { const [t0, h0] = arco[k], [t1, h1] = arco[k + 1], y = (h, s) => h < 0 ? h : h * s, nx = -(h1 - h0) * 4.5, ny = -(t0 - t1), r = Math.hypot(nx, ny) || 1, v = .75 + (Math.sin(i * 7.3 + k * 2.1) * .5 + .5) * .3; quad(U, P(d * t0, y(h0, ya)), Q(d * t0, y(h0, yb)), Q(d * t1, y(h1, yb)), P(d * t1, y(h1, ya)), [n[0] * d * nx / r, ny / r, n[1] * d * nx / r], MURO.map(q => q * v)); }
          if (i % 5 === 0) scatolaLampada(P(2.35, 2.9), n);
        }
        if (gal && principale && gal[i] !== gal[i + 1]) portale(gal[i + 1] ? A : B, gal[i + 1] ? n : m, gal[i + 1] ? u : [-w[0], -w[1]], T);
      }
      mesh(T, M.tutto); mesh(F, M.ferro, false); mesh(U, M.tubo, false);
    }
  };
  const lamp = nuovo(); function scatolaLampada(c, n) { const [x, y, z] = c; quad(lamp, [x, y, z], [x + n[1] * .5, y, z - n[0] * .5], [x + n[1] * .5, y + .14, z - n[0] * .5], [x, y + .14, z], [-n[0], 0, -n[1]], [1, 1, 1]); }
  // imbocco: muro frontale di pietra con l'apertura ad arco; u è il verso in cui si entra
  function portale(q, n, u, T) { const P = (t, y, s = 0) => [q[0] + n[0] * t + u[0] * s, q[2] + y, q[1] + n[1] * t + u[1] * s], F = [-u[0], 0, -u[1]], top = Math.max(5.6, H(q[0] + u[0] * 4, q[1] + u[1] * 4) - q[2] + .12), cima = 4.75, arco = [[2.45, -.8], [2.45, 3.4], [2.2, 4.05], [1.6, 4.5], [.8, 4.7], [0, cima]]; const c = [.15, .137, .115], K = [.21, .195, .165], W = Math.hypot(q[0] - 269.4, q[1] - 394.5) < 1 ? [[-1, 4.95], [1, 3.85]] : [[-1, 7], [1, 7]], L_ = W.map(([d, w]) => d * w);
    for (const [d, w] of W) { quad(T, P(d * 2.45, -.9), P(d * w, -.9), P(d * w, top), P(d * 2.45, top), F, c); for (let k = 1; k + 1 < arco.length; k++) quad(T, P(d * arco[k][0], arco[k][1]), P(d * arco[k + 1][0], arco[k + 1][1]), P(d * arco[k + 1][0], top), P(d * arco[k][0], top), F, c); for (let k = 0; k + 1 < arco.length; k++) { const a = arco[k], b = arco[k + 1], x = 1.13; quad(T, P(d * a[0], a[1], -.12), P(d * b[0], b[1], -.12), P(d * b[0] * x, b[1] * 1.08, -.12), P(d * a[0] * x, a[1] * (a[1] > 0 ? 1.08 : 1), -.12), F, K); } }
    // parapetto pieno con la copertina: si vede e si urta da sopra
    const su = top + .95, [l, r] = L_; for (const [f, g] of [[F, -.12], [[-F[0], 0, -F[2]], .22]]) quad(T, P(l, top - .3, g), P(r, top - .3, g), P(r, su, g), P(l, su, g), f, c); quad(T, P(l - .1, su, -.2), P(r + .1, su, -.2), P(r + .1, su + .12, -.2), P(l - .1, su + .12, -.2), F, K); quad(T, P(l - .1, su, .3), P(r + .1, su, .3), P(r + .1, su + .12, .3), P(l - .1, su + .12, .3), [-F[0], 0, -F[2]], K); quad(T, P(l - .1, su + .12, -.2), P(r + .1, su + .12, -.2), P(r + .1, su + .12, .3), P(l - .1, su + .12, .3), [0, 1, 0], K);
    const V = [], I = [], muro = (...z) => { const b = V.length / 3; for (const v of z) V.push(...v); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }; for (const [d, w] of W) muro(P(d * 2.45, -1), P(d * w, -1), P(d * w, su), P(d * 2.45, su)); muro(P(-2.45, 4.1), P(2.45, 4.1), P(2.45, su), P(-2.45, su)); muro(P(l, top - .5, .22), P(r, top - .5, .22), P(r, su, .22), P(l, su, .22)); world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(V), new Uint32Array(I)).setFriction(.5), fix); }
  for (const k in L) binario(L[k].p, L[k].g, true);
  for (const s of dati.secondari) { const p = []; for (let i = 0; i + 1 < s.length; i++) { const a = s[i], b = s[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; p.push([x, z, H(x, z) + .25]); } } const e = s.at(-1); p.push([...e, H(...e) + .25]); if (p.length > 1) binario(p, null, true); }
  mesh(lamp, M.lampade, false);

  // ---- linea aerea: pali e filo, mai in galleria
  for (const k in L) { const { p, g } = L[k], b = nuovo(); let prima = null, conta = 0;
    for (let i = 4; i < p.length; i++) { if (g[i]) { prima = null; conta = 0; continue; } if (conta++ % 11) continue; const u = versore(p, i), n = [-u[1], u[0]], q = p[i], d = i % 2 ? 1 : 1, c = [q[0] + n[0] * 3.1 * d, q[1] + n[1] * 3.1 * d], y = q[2]; const occupato = Object.values(L).some(o => o !== L[k] && o.p.some(e => Math.hypot(e[0] - c[0], e[1] - c[1]) < 2.2));
      if (!occupato) { scatola(b, c[0] - .1, c[0] + .1, Math.min(y, H(...c)) - .3, y + 7, c[1] - .1, c[1] + .1, PALO); const A = [c[0], y + 6.3, c[1]], B = [q[0], y + 5.75, q[1]]; quad(b, A, B, [B[0], B[1] + .06, B[2]], [A[0], A[1] + .06, A[2]], [u[0], 0, u[1]], PALO); quad(b, A, B, [B[0], B[1] + .06, B[2]], [A[0], A[1] + .06, A[2]], [-u[0], 0, -u[1]], PALO); }
      const F = [[q[0], y + 5.3, q[1]], [q[0], y + 6.1, q[1]]]; if (prima) F.forEach((f, j) => { const a = prima[j], m = [-(f[2] - a[2]), 0, f[0] - a[0]], l = Math.hypot(m[0], m[2]) || 1; for (const s of [1, -1]) quad(b, a, f, [f[0], f[1] + .022, f[2]], [a[0], a[1] + .022, a[2]], [m[0] / l * s, 0, m[2] / l * s], BUIO); }); prima = F; }
    const o = new THREE.Mesh(geo(b), M.tutto); o.castShadow = false; root.add(o); pezzi.push(o); }

  // ---- passaggio a livello: quattro semibarriere, croci, luci rosse, campana
  const passaggi = dati.pl.map(q => { let i = 0, bd = 1e9; const { p, S } = L.FL3; p.forEach((e, k) => { const d = Math.hypot(e[0] - q[0], e[1] - q[1]); if (d < bd) { bd = d; i = k; } }); const u = versore(p, i); return { x: q[0], z: q[1], s: S[i], u, chiuso: false, k: 0, G: null }; });
  const barriere = (P, strada) => { // strada: { u: versore, w: larghezza, o: scarto dell'asse }
    const { u, w, o } = strada, n = [-u[1], u[0]], y = H(P.x, P.z), G = P.G = new THREE.Group(), std = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), rosso = P.rosso = new THREE.MeshBasicMaterial({ color: 0x300505 }); P.aste = []; P.solidi = [];
    for (const v of [1, -1]) for (const d of [1, -1]) { const lar = w / 2 + .7, X = P.x + u[0] * v * 4.2 + n[0] * (o + d * lar), Z = P.z + u[1] * v * 4.2 + n[1] * (o + d * lar), yy = H(X, Z), b = nuovo(); scatola(b, -.16, .16, 0, 1.15, -.16, .16, lin('#c9c9c4')); if (d * v < 0) { scatola(b, -.05, .05, 0, 3.1, -.05, .05, PALO); }
      const colonna = new THREE.Mesh(geo(b), std); colonna.position.set(X, yy, Z); colonna.castShadow = true; G.add(colonna);
      if (d * v < 0) { const c = nuovo(); for (const a of [.62, -.62]) for (let k = -3; k < 3; k++) { const x0 = k * .2, x1 = x0 + .2, s = Math.sin(a), e = Math.cos(a), R = (x, t) => [x * e - t * s, x * s + t * e, 0]; for (const f of [1, -1]) quad(c, R(x0, -.07).map((q, i) => i === 2 ? f * .03 : q), R(x1, -.07).map((q, i) => i === 2 ? f * .03 : q), R(x1, .07).map((q, i) => i === 2 ? f * .03 : q), R(x0, .07).map((q, i) => i === 2 ? f * .03 : q), [0, 0, f], k % 2 ? lin('#b3201b') : lin('#f1efe8')); }
        const croce = new THREE.Mesh(geo(c), std), a = Math.atan2(u[0] * v, u[1] * v); croce.position.set(X, yy + 2.85, Z); croce.rotation.y = a; G.add(croce); for (const f of [-.22, .22]) { const l = new THREE.Mesh(new THREE.CircleGeometry(.11, 14), rosso); l.position.set(X + Math.cos(a) * f + Math.sin(a) * .07, yy + 2.15, Z - Math.sin(a) * f + Math.cos(a) * .07); l.rotation.y = a; G.add(l); } }
      const lung = w / 2 + .35, asta = new THREE.Group(), bb = nuovo(), N = 7; for (let k = 0; k < N; k++) scatola(bb, lung * k / N, lung * (k + 1) / N, -.045, .045, -.03, .03, k % 2 ? lin('#f1efe8') : lin('#b3201b')); const am = new THREE.Mesh(geo(bb), std); am.castShadow = true; asta.add(am); asta.position.set(X, yy + 1, Z); asta.rotation.order = 'YXZ'; asta.rotation.y = Math.atan2(n[1] * d, -n[0] * d); G.add(asta); P.aste.push(asta);
      const cx = X - n[0] * d * lung / 2, cz = Z - n[1] * d * lung / 2, k = world.createCollider(RAPIER.ColliderDesc.cuboid(lung / 2, .5, .08).setTranslation(cx, yy + .8, cz).setRotation({ x: 0, y: Math.sin(asta.rotation.y / 2), z: 0, w: Math.cos(asta.rotation.y / 2) }), fix); k.setEnabled(false); P.solidi.push(k); }
    root.add(G); };

  // ---- convogli
  const CASSE = 5, LC = 16.4, LAR = 1.46, tinte = { FL3: ['#e9ebe9', '#1c7a5c', '#26313a'], VA: ['#e9ebe9', '#1c7a5c', '#26313a'], RV: ['#dfe6ec', '#1f5fa8', '#20304a'] };
  const vetro = new THREE.MeshStandardMaterial({ color: 0x1a2126, roughness: .08, metalness: .2, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide }), interna = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, emissive: '#fff0d8', emissiveIntensity: .1, side: THREE.DoubleSide }), bianche = new THREE.MeshBasicMaterial({ color: 0xdfe6ea }), rosse = new THREE.MeshBasicMaterial({ color: 0x5a0c0a });
  function cassa(tinta, capo) { // z avanti; y 0 = piano del ferro. Pareti a fasce, così i finestrini sono aperture vere
    const [bi, fa, sc] = tinta.map(lin), E = nuovo(), I = nuovo(), V = nuovo(), W = nuovo(), l = LC / 2 - .12, naso = capo ? 1.9 : 0, z0 = -l, z1 = l - naso, FIN = [], porte = capo ? [-3.6, 2.4] : [-4.3, 4.3], T0 = 1.58, T1 = 2.86;
    for (let z = z0 + .7; z + 1.35 < z1 - .2;) { const p = porte.find(q => z + 1.35 > q - .85 && z < q + .85); if (p !== undefined) { z = p + .95; continue; } FIN.push([z, z + 1.35]); z += 1.62; }
    const buchi = [...FIN.map(f => [...f, T0, T1]), ...porte.map(p => [p - .28, p + .28, 1.45, 2.86])].sort((a, b) => a[0] - b[0]);
    for (const d of [1, -1]) for (const [b, x, n, w] of [[E, LAR * d, [d, 0, 0], 1], [I, (LAR - .07) * d, [-d, 0, 0], 0]]) { const f = (za, zb, ya, yb, c) => zb > za && quad(b, [x, ya, za], [x, ya, zb], [x, yb, zb], [x, yb, za], n, c), base = w ? bi : lin('#d8d6cd'); f(z0, z1, .55, 1.12, w ? sc : lin('#8d9291')); f(z0, z1, 1.12, 1.34, w ? fa : base); f(z0, z1, 1.34, 1.45, base); f(z0, z1, T1, 3.35, w ? fa : base); let z = z0; for (const [a, e, ya, yb] of buchi) { f(z, a, 1.45, T1, w ? sc : base); f(a, e, 1.45, ya, w ? sc : base); f(a, e, yb, T1, w ? sc : base); quad(V, [x * .99, ya, a], [x * .99, ya, e], [x * .99, yb, e], [x * .99, yb, a], n, [1, 1, 1]); z = e; } f(z, z1, 1.45, T1, w ? sc : base);
      if (w) for (const p of porte) for (const s of [-.68, .68]) quad(E, [x * 1.004, .6, p + s - .02], [x * 1.004, .6, p + s + .02], [x * 1.004, 3.02, p + s + .02], [x * 1.004, 3.02, p + s - .02], n, sc); }
    const tetto = [[LAR, 3.35], [LAR * .93, 3.62], [LAR * .6, 3.8], [0, 3.86]]; for (const d of [1, -1]) for (let k = 0; k < 3; k++) { const [a, ya] = tetto[k], [b, yb] = tetto[k + 1], n = [(yb - ya) * d, a - b, 0], r = Math.hypot(n[0], n[1]); quad(E, [a * d, ya, z0], [a * d, ya, z1], [b * d, yb, z1], [b * d, yb, z0], n.map(v => v / r), lin('#a9afb0')); }
    quad(I, [-LAR, 3.3, z0], [LAR, 3.3, z0], [LAR, 3.3, z1], [-LAR, 3.3, z1], [0, -1, 0], lin('#ecebe4')); quad(I, [-LAR, .62, z0], [LAR, .62, z0], [LAR, .62, z1], [-LAR, .62, z1], [0, 1, 0], lin('#5c6163')); quad(E, [-LAR, .55, z0], [LAR, .55, z0], [LAR, .55, z1], [-LAR, .55, z1], [0, -1, 0], BUIO);
    for (const [a, b] of FIN) for (const d of [1, -1]) for (const [x0, x1] of [[.42, .86], [.9, 1.34]]) { const z = (a + b) / 2, c = lin('#27506b'); scatola(I, Math.min(x0 * d, x1 * d), Math.max(x0 * d, x1 * d), .95, 1.08, z - .25, z + .2, c); scatola(I, Math.min(x0 * d, x1 * d), Math.max(x0 * d, x1 * d), 1.08, 1.78, z - .32, z - .24, c); }
    const testa = (z, s, m) => { if (m) { quad(E, [-LAR, .55, z], [LAR, .55, z], [LAR, 3.35, z], [-LAR, 3.35, z], [0, 0, s], BUIO); scatola(E, -.95, .95, .7, 3.1, Math.min(z, z + s * .13), Math.max(z, z + s * .13), BUIO); } }; testa(z0, -1, true);
    if (capo) { // muso inclinato
      const y = [[.35, 0], [1.25, .05], [1.9, .32], [2.95, 1.15], [3.55, 1.75], [3.86, 1.9]], zz = k => z1 + naso - y[k][1], x = k => [.78, .84, .84, .8, .66, .3][k] * LAR; for (let k = 0; k + 1 < y.length; k++) { const a = zz(k), b = zz(k + 1), n = [0, a - b, y[k + 1][0] - y[k][0]], r = Math.hypot(n[1], n[2]); quad(k === 2 ? W : E, [-x(k), y[k][0], a], [x(k), y[k][0], a], [x(k + 1), y[k + 1][0], b], [-x(k + 1), y[k + 1][0], b], [0, n[1] / r, n[2] / r], k === 0 ? sc : k === 1 ? fa : k === 2 ? BUIO : bi); for (const d of [1, -1]) { const q = Math.min(3.35, y[k][0]), t = Math.min(3.35, y[k + 1][0]); quad(E, [x(k) * d, y[k][0], a], [LAR * d, Math.max(.55, q), z1], [LAR * d, Math.max(.55, t), z1], [x(k + 1) * d, y[k + 1][0], b], [d * .92, .1, .38], k === 0 ? sc : k === 1 ? fa : k === 2 ? BUIO : bi); } }
      quad(E, [-LAR, 3.35, z1], [LAR, 3.35, z1], [LAR * .3, 3.86, z1], [-LAR * .3, 3.86, z1], [0, 0, 1], bi); }
    for (const z of [-l + 2.6, l - 2.6]) { scatola(E, -1.05, 1.05, .22, .62, z - 1.35, z + 1.35, BUIO); for (const w of [-.95, .95]) for (const d of [.7175, -.7175]) scatola(E, d - .07, d + .07, .02, .78, z + w - .36, z + w + .36, lin('#3b3836')); }
    return { E, I, V, W, l, naso };
  }
  const prefab = {}; for (const k in tinte) prefab[k] = [true, false].map(c => { const q = cassa(tinte[k], c); return { ...q, g: { E: geo(q.E), I: geo(q.I), V: geo(q.V), W: geo(q.W) } }; });
  const carrozzeria = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .1 }), parabrezza = new THREE.MeshStandardMaterial({ color: 0x0c1013, roughness: .06, metalness: .3 });
  { const g = prefab.FL3[0].g, c = new THREE.Group(); c.visible = false; for (const [k, m] of [['E', carrozzeria], ['I', interna], ['V', vetro], ['W', parabrezza], ['W', bianche]]) c.add(new THREE.Mesh(g[k], m)); root.add(c); }   // mai visibile: fa preparare gli shader del treno al caricamento (pipeline.scalda), non quando arriva
  const corpi = [], punto = (l, s, o) => { const { p, S, tot } = l; if (s <= 0 || s >= tot) { const a = s <= 0 ? 0 : p.length - 2, L_ = S[a + 1] - S[a], t = (s - S[a]) / L_; o.x = p[a][0] + (p[a + 1][0] - p[a][0]) * t; o.z = p[a][1] + (p[a + 1][1] - p[a][1]) * t; o.y = s <= 0 ? p[0][2] : p.at(-1)[2]; return o; } let a = Math.min(p.length - 2, s / 4 | 0); while (a > 0 && S[a] > s) a--; while (a < p.length - 2 && S[a + 1] < s) a++; const t = (s - S[a]) / (S[a + 1] - S[a]); o.x = p[a][0] + (p[a + 1][0] - p[a][0]) * t; o.z = p[a][1] + (p[a + 1][1] - p[a][1]) * t; o.y = p[a][2] + (p[a + 1][2] - p[a][2]) * t; return o; };
  const t1 = { x: 0, y: 0, z: 0 }, t2 = { x: 0, y: 0, z: 0 };
  function convoglio(k, riposo, dir0) {
    const l = L[k], G = new THREE.Group(), casse = []; for (let i = 0; i < CASSE; i++) { const capo = i === 0 || i === CASSE - 1, q = prefab[k][capo ? 0 : 1], g = new THREE.Group(); for (const [n, m] of [['E', carrozzeria], ['I', interna], ['V', vetro], ['W', parabrezza]]) { if (!q[n].p.length) continue; const o = new THREE.Mesh(q.g[n], m); o.castShadow = n === 'E'; o.receiveShadow = n !== 'V'; g.add(o); }
      if (capo) { g.userData.luci = [-.85, .85].map(x => { const m = new THREE.Mesh(new THREE.CircleGeometry(.13, 14), bianche); m.position.set(x, 1.12, q.l + .012); g.add(m); return m; }); } g.userData.giro = i === CASSE - 1; const b = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -200, 0)); world.createCollider(RAPIER.ColliderDesc.cuboid(LAR, 1.7, q.l).setTranslation(0, 2.1, 0).setFriction(.4), b); casse.push({ g, b }); G.add(g); }
    root.add(G); const c = { k, l, G, casse, s: riposo, dir: dir0, v: 0, riposo, fermate: [], sosta: 0, corsa: null, nome: '', LUNG: CASSE * LC, get lontana() { return this.d > 260; }, d: 1e9 }; corpi.push(c); return c;
  }
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
  function disegna(c, notte) { c.casse.forEach(({ g, b }, i) => { const s = c.s + c.dir * (CASSE - 1 - 2 * i) / 2 * LC, h = LC / 2 - 2.6; punto(c.l, s + c.dir * h, t1); punto(c.l, s - c.dir * h, t2); const a = Math.atan2(t1.x - t2.x, t1.z - t2.z), pit = -Math.atan2(t1.y - t2.y, Math.hypot(t1.x - t2.x, t1.z - t2.z)); const x = (t1.x + t2.x) / 2, y = (t1.y + t2.y) / 2, z = (t1.z + t2.z) / 2; g.position.set(x, y, z); _e.set(g.userData.giro ? -pit : pit, g.userData.giro ? a + Math.PI : a, 0); g.quaternion.setFromEuler(_e); b.setNextKinematicTranslation({ x, y, z }); b.setNextKinematicRotation(g.quaternion); if (g.userData.luci) for (const m of g.userData.luci) m.material = i === 0 ? bianche : rosse; }); }

  const api = { root, L, passaggi, barriere, convoglio, corpi, punto, LC, CASSE,
    /** il punto della cassa più vicino: serve per salire */
    vicino(c, x, z) { let b = 1e9; for (const { g } of c.casse) { const a = Math.atan2(Math.sin(g.rotation.y), Math.cos(g.rotation.y)), dx = x - g.position.x, dz = z - g.position.z, u = dx * Math.sin(a) + dz * Math.cos(a), w = dx * Math.cos(a) - dz * Math.sin(a); b = Math.min(b, Math.hypot(Math.max(0, Math.abs(u) - LC / 2), Math.max(0, Math.abs(w) - LAR))); } return b; },
    update(dt, px, pz, buio, suoni) {
      interna.emissiveIntensity = .06 + buio * .34; M.tubo.emissiveIntensity = .035; bianche.color.setScalar(.75 + buio * .6); rosse.color.setRGB(.35 + buio * .6, .03, .025);
      for (const o of pezzi) { const s = o.geometry.boundingSphere; o.visible = Math.hypot(s.center.x - px, s.center.z - pz) - s.radius < (mobile ? 200 : 420); }
      for (const c of corpi) {
        punto(c.l, c.s, t1); c.d = Math.hypot(t1.x - px, t1.z - pz); let vmax = c.corsa ? 18 : 0;
        const f = c.fermate[0]; c.aperte = false;
        if (c.corsa && f) { const g = (f.s - c.s) * c.dir; if (g < .15 && c.v < .4) { c.v = 0; c.aperte = true; c.sosta += dt; if (c.sosta >= f.dura && !c.trattieni) { c.fermate.shift(); c.sosta = 0; c.eventi?.(f, c); } vmax = 0; } else vmax = Math.min(vmax, Math.sqrt(2 * .75 * Math.max(0, g - .1)) + .12); }
        c.v += cl(vmax - c.v, -1.1 * dt, (vmax > c.v ? .65 : 1) * dt); if (vmax === 0 && c.v < .05) c.v = 0; if (!c.corsa) c.aperte = true; c.s += c.v * c.dir * dt;
        if (c.corsa && !c.fermate.length && (c.s < -c.LUNG || c.s > c.l.tot + c.LUNG)) { c.corsa = null; c.fuori = true; }
        c.G.visible = !c.fuori && c.d < 700; if (c.d < 900 || c.passeggero) disegna(c, buio); else if (c.casse[0].b.translation().y > -100) for (const { b } of c.casse) b.setTranslation({ x: 0, y: -200, z: 0 }, false);
      }
      for (const P of passaggi) { // si chiude quando il convoglio è a meno di 300 m in arrivo e finché non è passato
        const c = corpi.find(c => c.l === L.FL3 && c.corsa && c.v > .1 && (P.s - c.s) * c.dir > -c.LUNG / 2 - 12 && (P.s - c.s) * c.dir < 300 + c.LUNG / 2); P.chiuso = !!c; P.k = cl(P.k + (c ? dt : -dt) / 5, 0, 1); if (!P.G) continue; const k = P.k * P.k * (3 - 2 * P.k); for (const a of P.aste) a.rotation.z = (1 - k) * 1.42; for (const s of P.solidi) if (s.isEnabled() !== P.k > .9) s.setEnabled(P.k > .9);
        P.t = (P.t || 0) + dt; const su = P.chiuso || P.k > .02; P.rosso.color.setHex(su && P.t % 1 < .5 ? 0xff2a18 : 0x300505); if (su && P.t - (P.din || 0) > .55 && P.k < .999) { P.din = P.t; suoni?.campana(P.x, P.z); } P.G.visible = Math.hypot(P.x - px, P.z - pz) < 320; }
    } };
  return api;
}
