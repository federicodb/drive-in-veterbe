// Testate dei ponti: il terreno ha una maglia di due metri e comincia a scendere verso la valle prima che l'impalcato finisca, lasciando un vuoto fra i due in cui si vedeva attraverso.
// Qui, una volta sola alla lettura della carta, il terreno sotto le vie che escono dal ponte si raccorda alla quota rilevata dell'impalcato. Le vie che passano sotto non si toccano.
// Vista, collisioni, navigazione e traffico leggono la stessa griglia, quindi restano d'accordo. Prova: tools/salti.mjs.
const LUNGO = 10, SPALLA = 2.9;
const ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dentro = (r, x, z) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
/** punto più vicino di una spezzata: [distanza, segmento, frazione] */
const vicino = (p, x, z, chiusa) => { let m = [1e9, 0, 0]; for (let i = 0; i + (chiusa ? 0 : 1) < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (d < m[0]) m = [d, i, t]; } return m; };

export function raccordaPonti(carta) {
  const g = carta.griglia, H = carta.heightAt, nuovo = new Map(), storto = []; let testate = 0;
  carta.ponti.forEach((p, ip) => {
    const r = p.r, n = r.length, zo = i => p.z[i] ?? p.m, sopra = carta.strade.filter(s => s.ponte === ip); if (!sopra.length) return;
    const capi = sopra.flatMap(s => [s.p[0], s.p.at(-1)]), segue = carta.strade.filter(s => s.ponte !== ip && [s.p[0], s.p.at(-1)].some(e => capi.some(c => dist(c, e) < .6) && zBordo(e) - H(...e) < 5)), vie = [...sopra, ...segue];
    function zBordo(e) { const [, i, t] = vicino(r, e[0], e[1], true); return zo(i) + (zo((i + 1) % n) - zo(i)) * t; }
    const x0 = Math.min(...r.map(q => q[0])) - LUNGO - 4, x1 = Math.max(...r.map(q => q[0])) + LUNGO + 4, z0 = Math.min(...r.map(q => q[1])) - LUNGO - 4, z1 = Math.max(...r.map(q => q[1])) + LUNGO + 4;
    const sotto = carta.strade.filter(s => !vie.includes(s) && s.p.some((q, i) => { const a = s.p[Math.max(0, i - 1)]; return dentro(r, ...q) || dentro(r, (a[0] + q[0]) / 2, (a[1] + q[1]) / 2) || vicino(r, q[0], q[1], true)[0] < 6; }) );
    // dove le vie in quota escono dal bordo, e la quota del terreno rilevato una decina di metri più in là
    const campioni = [], uscite = []; for (const s of vie) { let prima = null; for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], L = dist(a, b); for (let d = 0; d <= L; d += .4) { const q = [a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]; if (!L || q[0] < x0 || q[0] > x1 || q[1] < z0 || q[1] > z1) { prima = null; continue; } const in_ = dentro(r, ...q), lon = vicino(r, q[0], q[1], true)[0]; if (prima !== null && in_ !== prima) uscite.push({ q, w: s.w || 2 }); prima = in_; if (!in_ && lon > LUNGO - 2 && lon < LUNGO + 3) campioni.push(q); } } }
    for (const u of uscite) { u.z = zBordo(u.q); const c = campioni.sort((a, b) => dist(a, u.q) - dist(b, u.q))[0]; u.h = c && dist(c, u.q) < LUNGO + 6 ? H(...c) : u.z; if (Math.abs(u.h - u.z) > 1.2) storto.push([ip, u.q.map(Math.round), +(u.h - u.z).toFixed(2)]); if (Math.abs(u.h - u.z) > 3) u.h = u.z; }
    if (!uscite.length) return; testate += uscite.length;
    for (let j = Math.max(0, Math.ceil((z0 - g.z) / g.p)); j <= Math.min(g.nz - 1, (z1 - g.z) / g.p); j++) for (let c = Math.max(0, Math.ceil((x0 - g.x) / g.p)); c <= Math.min(g.nx - 1, (x1 - g.x) / g.p); c++) {
      const x = g.x + c * g.p, z = g.z + j * g.p, k = j * g.nx + c, h = g.h[k], in_ = dentro(r, x, z), [d, i, t] = vicino(r, x, z, true); if (d > (in_ ? SPALLA : LUNGO)) continue;
      const u = uscite.reduce((m, u) => dist(u.q, [x, z]) < dist(m.q, [x, z]) ? u : m); if (dist(u.q, [x, z]) > u.w / 2 + (in_ ? 3 : LUNGO)) continue;
      let lato = 1e9; for (const s of vie) lato = Math.min(lato, vicino(s.p, x, z)[0] - (s.w || 2) / 2); if (in_) lato = Math.min(lato, 0); const w = 1 - ss((lato - .6) / 2.2); if (w <= 0) continue;
      const zb = zo(i) + (zo((i + 1) % n) - zo(i)) * t, v = in_ ? zb - .02 : zb + (u.h - zb) * ss(d / LUNGO), D = v - h; if (Math.abs(D) < .01 || D < -.8 || !in_ && D < 0 && d > 4) continue;
      if (sotto.some(s => { const q = vicino(s.p, x, z); return q[0] < Math.max(1.2, (s.w || 2) * .5 - .4) && D > .6; })) continue;     // la via di sotto resta com'è
      const q = nuovo.get(k); if (q === undefined || Math.abs(D * w) > Math.abs(q)) nuovo.set(k, D * w); }
  });
  for (const [k, d] of nuovo) g.h[k] += d; carta.testate = { nodi: nuovo.size, testate, storto };
}
