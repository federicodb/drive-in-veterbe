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
