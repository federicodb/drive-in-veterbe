// Scalinate: ogni gradino rilevato (Carta Tecnica Regionale) ha una sola quota e il terreno sotto la segue.
// Prima, dove il rilievo a maglia di due metri non era regolare quanto la scala, il gradino si saltava e la scalinata restava a pezzi (Palazzo dei Papi).
// Misurati: contorno dei gradini e quota media del terreno. STIMATA: l'alzata, dalla differenza fra gradini vicini.
const dentro = (r, x, z) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
const mediana = l => l.sort((a, b) => a - b)[l.length >> 1];

/** carta.quoteGradini[i]: quota del piano del gradino i. Corregge i nodi della griglia sotto le scale irregolari. */
export function posaGradini(carta) {
  const G = carta.gradini, g = carta.griglia, H = carta.heightAt, n = G.length, L = new Float64Array(n), irr = new Uint8Array(n), basso = new Float64Array(n);
  const vertici = new Map(), vic = G.map(() => new Map());
  G.forEach((r, i) => {
    const bordo = []; r.forEach((a, k) => { const b = r[(k + 1) % r.length], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let t = 0; t < m; t++) bordo.push([a[0] + (b[0] - a[0]) * t / m, a[1] + (b[1] - a[1]) * t / m]);
      const q = a[0].toFixed(2) + ',' + a[1].toFixed(2); (vertici.get(q) || vertici.set(q, []).get(q)).push(i); });
    const h = bordo.map(p => H(...p)), M = Math.max(...h), m = Math.min(...h); irr[i] = M - m > .42 ? 1 : 0; basso[i] = m; L[i] = irr[i] ? mediana(h) : (M + m) / 2;
  });
  for (const l of vertici.values()) for (const a of l) for (const b of l) if (a !== b) vic[a].set(b, (vic[a].get(b) || 0) + 1);
  const V = vic.map(m => [...m].filter(q => q[1] > 1).map(q => q[0]));     // lato in comune, non solo uno spigolo
  // le quote di una scala salgono regolari: la media coi vicini toglie i salti del rilievo e lascia intatta una rampa costante
  for (let k = 0; k < 6; k++) { const P = L.slice(); for (let i = 0; i < n; i++) if (irr[i] && V[i].length > 1) { let s = 0; for (const j of V[i]) s += P[j]; L[i] = P[i] * .5 + s / V[i].length * .5; } }
  const y = new Float64Array(n), alzata = i => { let s = 0; for (const j of V[i]) s += Math.abs(L[j] - L[i]); return V[i].length ? Math.min(.24, s / V[i].length) : .12; };
  const mossi = new Map();
  for (let i = 0; i < n; i++) {
    const r = G[i]; if (!irr[i]) { y[i] = NaN; continue; }
    y[i] = L[i] + alzata(i) / 2 + .015;
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of r) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, z); d = Math.max(d, z); }
    for (let j = Math.max(0, Math.ceil((b - 1.1 - g.z) / g.p)); j <= Math.min(g.nz - 1, (d + 1.1 - g.z) / g.p); j++) for (let q = Math.max(0, Math.ceil((a - 1.1 - g.x) / g.p)); q <= Math.min(g.nx - 1, (c + 1.1 - g.x) / g.p); q++) {
      const x = g.x + q * g.p, z = g.z + j * g.p; let w = dentro(r, x, z) ? 1e4 : 0;
      if (!w) { let m = 1e9; r.forEach((p, k) => { const e = r[(k + 1) % r.length], dx = e[0] - p[0], dz = e[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z)); }); if (m > 1.1) continue; w = 1 / (.05 + m * m); }
      const k = j * g.nx + q, o = mossi.get(k) || [0, 0]; o[0] += w; o[1] += w * L[i]; mossi.set(k, o);
    }
  }
  const via = new Set();        // i nodi sotto una carreggiata restano quelli della strada
  for (const s of carta.strade) if (s.car) { const R = (s.w || 3) / 2 + .6; for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let t = 0; t <= m; t++) { const x = (a[0] + (b[0] - a[0]) * t / m - g.x) / g.p, z = (a[1] + (b[1] - a[1]) * t / m - g.z) / g.p, e = R / g.p; for (let j = Math.ceil(z - e); j <= z + e; j++) for (let q = Math.ceil(x - e); q <= x + e; q++) if (Math.hypot(q - x, j - z) <= e) via.add(j * g.nx + q); } } }
  let nodi = 0; for (const [k, [w, s]] of mossi) { const D = s / w - g.h[k]; if (Math.abs(D) < 1.5 && !via.has(k)) { g.h[k] += D; nodi++; } }
  carta.quoteGradini = y; carta.gradiniPosati = { irregolari: irr.reduce((a, b) => a + b, 0), nodi };
}

/** Sulle vie carrabili niente gradini: le scale rilevate che entrano nella sede si fermano al suo bordo. Va chiamata prima di posare le quote. */
export function liberaDaiGradini(carta) {
  const C = 16, celle = new Map(); for (const s of carta.strade) if (s.car && s.kind !== 'steps' && !(s.ponte >= 0)) for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], R = (s.w || 3) / 2; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .05) continue;
    for (let x = Math.floor((Math.min(a[0], b[0]) - R) / C); x <= (Math.max(a[0], b[0]) + R) / C; x++) for (let z = Math.floor((Math.min(a[1], b[1]) - R) / C); z <= (Math.max(a[1], b[1]) + R) / C; z++) { const k = x + ',' + z; (celle.get(k) || celle.set(k, []).get(k)).push([a, b, R]); } }
  const area = r => { let s = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(s / 2); }; let tagliati = 0, tolti = 0;
  carta.gradini = carta.gradini.flatMap(r => {
    const L = new Set(), prima = area(r); for (const p of r) for (const t of celle.get(Math.floor(p[0] / C) + ',' + Math.floor(p[1] / C)) || []) L.add(t); let q = r;
    for (const [a, b, R] of L) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, lungo = p => (p[0] - a[0]) * ux + (p[1] - a[1]) * uz, lato = p => (p[1] - a[1]) * ux - (p[0] - a[0]) * uz;
      if (q.length < 3 || !q.some(p => Math.abs(lato(p)) < R - .02) && Math.sign(Math.min(...q.map(lato))) === Math.sign(Math.max(...q.map(lato))) || Math.max(...q.map(lungo)) < 0 || Math.min(...q.map(lungo)) > l) continue;
      const s = q.reduce((m, p) => m + lato(p), 0) < 0 ? -1 : 1, e = p => lato(p) * s - R, o = []; q.forEach((p, i) => { const n = q[(i + 1) % q.length], u = e(p), v = e(n); if (u >= 0) o.push(p); if (u >= 0 !== v >= 0) { const t = u / (u - v); o.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]); } }); q = o; }
    if (q === r) return [r]; if (q.length < 3 || area(q) < Math.min(.12, prima * .9)) { tolti++; (carta.gradiniTolti ??= []).push([...r[0], prima]); return []; } if (area(q) < prima - .005) tagliati++; return [q]; });
  return carta.gradiniLiberati = { tagliati, tolti };
}
