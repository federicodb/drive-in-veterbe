// Marciapiedi che ci sono ma che né la carta regionale né OpenStreetMap riportano, segnalati da chi ci abita. Corrono fra il muro e la carreggiata, che si restringe di altrettanto.
// [via, larghezza a sinistra, a destra (metri, STIMATI), fonte]
const VIE = [['Via Maria Santissima Liberatrice', 1.2, 1.2, 'segnalati il 30-12-2026'], ['Via San Giovanni Decollato', 1.2, 1.2, 'stesso rettifilo, foto di settembre 2025', (x, z) => x > -392 && z < -184]];
export function aggiungiMarciapiedi(carta) {
  let fatti = 0; for (const [nome, sx, dx, , dove] of VIE) for (const r of carta.strade) {
    if (r.n !== nome || !r.car || r.p.length < 2 || dove && !r.p.some(p => dove(...p))) continue; const altre = carta.strade.filter(q => q !== r && q.car && q.n !== nome && q.p.some(p => Math.hypot(p[0] - r.p[0][0], p[1] - r.p[0][1]) < 160)), w = r.w, o = r.o || 0;
    const occupato = (x, z) => altre.some(q => q.p.some((b, i) => { if (!i) return false; const a = q.p[i - 1], X = b[0] - a[0], Z = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z || 1))); return Math.hypot(a[0] + X * t - x, a[1] + Z * t - z) < q.w / 2 + .6; }));
    const P = []; r.p.forEach((p, i) => { const a = r.p[Math.max(0, i - 1)], b = r.p[Math.min(r.p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; if (i) { const q = P[P.length - 1], L = Math.hypot(p[0] - q.x, p[1] - q.z), k = Math.max(1, Math.round(L / 1.5)); for (let j = 1; j < k; j++) { const t = j / k, m = [q.n[0] + (n[0] - q.n[0]) * t, q.n[1] + (n[1] - q.n[1]) * t], h = Math.hypot(...m); P.push({ x: q.x + (p[0] - q.x) * t, z: q.z + (p[1] - q.z) * t, n: [m[0] / h, m[1] / h] }); } } P.push({ x: p[0], z: p[1], n }); });
    for (const [lato, largo] of [[-1, sx], [1, dx]]) { if (!largo) continue; const e = o + lato * (w / 2 + .45), c = o + lato * (w / 2 - largo); let corsa = [];
      const chiudi = () => { if (corsa.length > 2) { const f = d => corsa.map(q => [q.x + q.n[0] * d, q.z + q.n[1] * d]); carta.marc.push([[...f(e), ...f(c).reverse()]]); fatti++; } corsa = []; };
      for (const q of P) dove && !dove(q.x, q.z) || occupato(q.x + q.n[0] * c, q.z + q.n[1] * c) || occupato(q.x + q.n[0] * (c + e) / 2, q.z + q.n[1] * (c + e) / 2) ? chiudi() : corsa.push(q); chiudi(); }
    r.w = w - sx - dx; r.o = o + (sx - dx) / 2; r.mL = sx; r.mR = dx; }
  return fatti;
}
/** Via Cavour e via Garibaldi: un marciapiede regolare su tutti e due i lati (chi ci abita, 31-12-2026). Il rilievo dà le lastre a pezzi, con denti sulla carreggiata:
 *  qui il cordolo corre a distanza costante dalle facciate, si interrompe solo agli sbocchi delle vie laterali e finisce smussato. [via, larghezza = media del rilievo] */
const REGOLARI = [['Via Cavour', 1.1], ['Via Giuseppe Garibaldi', 1.3]], PASSO = .5, OLTRE = 7;
export function marciapiediRegolari(carta) {
  let fatti = 0; const lati = [], vicino = (x, z, a, b) => Math.min(a[0], b[0]) - 9 < x && Math.max(a[0], b[0]) + 9 > x && Math.min(a[1], b[1]) - 9 < z && Math.max(a[1], b[1]) + 9 > z;
  for (const [nome, largo] of REGOLARI) for (const r of carta.strade) { if (r.n !== nome || !r.car || r.w > 9 || r.p.length < 3) continue;
    const muri = []; for (const e of carta.edifici) for (const l of e.r) for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; if (r.p.some((p, k) => k && vicino((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, r.p[k - 1], p))) muri.push([a, b]); }
    // asse a passi regolari, con la direzione addolcita sulle pieghe
    const A = []; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / PASSO)); for (let k = i > 1 ? 1 : 0; k <= n; k++) A.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    const N = A.map((_, i) => { const a = A[Math.max(0, i - 8)], b = A[Math.min(A.length - 1, i + 8)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    for (const g of [-1, 1]) {
      const D = A.map(([x, z], i) => { const u = N[i][0] * g, v = N[i][1] * g; let m = 1e9; for (const [a, b] of muri) { const X = b[0] - a[0], Z = b[1] - a[1], k = u * Z - v * X; if (Math.abs(k) < 1e-6) continue; const t = ((a[0] - x) * Z - (a[1] - z) * X) / k, s = ((a[0] - x) * v - (a[1] - z) * u) / k; if (t > 1 && s >= 0 && s <= 1 && t < m) m = t; } return m; });
      let run = []; const chiudi = () => { const R = run; run = []; while (R.length > 6 && Math.abs(D[R[0]] - D[R[3]]) > .6) R.shift(); while (R.length > 6 && Math.abs(D[R[R.length - 1]] - D[R[R.length - 4]]) > .6) R.pop(); if (R.length * PASSO < 3) return;   /* agli sbocchi la facciata gira: il marciapiede finisce prima */
        const K = R.map((_, j) => { const f = R.slice(Math.max(0, j - 8), j + 9).map(i => D[i]).sort((a, b) => a - b); const l = R.slice(Math.max(0, j - 20), j + 21).map(i => D[i]).sort((a, b) => a - b), b = l[l.length * .3 | 0], m = f[f.length >> 1]; return m - b > .45 ? b : m; /* davanti a una rientranza il cordolo tira dritto */ }), C = R.map((i, j) => { let s = 0, q = 0; for (let k = Math.max(0, j - 10); k <= Math.min(R.length - 1, j + 10); k++) { const w = Math.exp(-((k - j) ** 2) / 40); s += K[k] * w; q += w; } return s / q - largo; }).map((c, j) => Math.min(c, D[R[j]] - .3)), P = (i, d) => [A[i][0] + N[i][0] * g * d, A[i][1] + N[i][1] * g * d];
        const fuori = R.map((i, j) => P(i, C[j])), dentro = R.map(i => P(i, D[i] + .15)), U = R.length - 1, smusso = (j, k) => { const p = fuori[j], q = fuori[k], d = dentro[j]; fuori[j] = [p[0] + (d[0] - p[0]) * .32, p[1] + (d[1] - p[1]) * .32]; }; smusso(0, 1); smusso(U, U - 1);
        const sfoltisci = l => l.filter((p, j) => !j || j === l.length - 1 || j === 1 || j === l.length - 2 || j % 3 === 0); lati.push([[...sfoltisci(fuori), ...dentro.reverse()]]); fatti++; };
      let prima = null; for (let i = 0; i < A.length; i++) { const ok = !(nome === 'Via Cavour' && A[i][0] > 14) && D[i] < OLTRE && D[i] > 1.9 + largo * .5; if (!ok) { chiudi(); prima = null; continue; }
        if (prima !== null && Math.abs(D[i] - prima) > 1.6) chiudi(); prima = D[i]; run.push(i); } chiudi();
      // via dal rilievo i pezzi che questi sostituiscono (tutti dentro la via); quelli delle strade laterali restano
      const entro = p => A.some((a, i) => { const x = p[0] - a[0], z = p[1] - a[1], d = Math.abs(x * N[i][0] + z * N[i][1]), s = Math.abs(x * N[i][1] - z * N[i][0]); return s < .6 && d < 6.6; }); carta.marc = carta.marc.filter(m => !m[0].every(entro)); } }
  // il marciapiede della via laterale di (94,340) girava l'angolo per 20 m lungo via Garibaldi: si ferma all'angolo, dove comincia quello regolare
  for (const m of carta.marc) if (m[0].some(p => Math.hypot(p[0] - 95.85, p[1] - 326.8) < .1)) m[0] = m[0].filter(p => p[0] < 100);
  carta.marc.push(...lati); return fatti;
}
