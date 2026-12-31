// Tracciati liberi: per ogni via, metro per metro, di quanto scostarsi dall'asse OpenStreetMap perché il corpo di chi passa
// non finisca in una casa, sul marciapiede o in un'auto in sosta. Si calcola una volta sola (tools/percorsi_cuoci.mjs) e si legge da file.
export const TRACCE = ['nav', 'auto+', 'auto-', 'piedi+', 'piedi-'], CHIUSO = 1, NOAUTO = 2;
const PASSO = .2, MEZZO = 35, N = MEZZO * 2 + 1;               // scarti da -7 a +7 m, ogni 20 cm
export const tratti = r => r.p.slice(1).map((q, i) => Math.max(1, Math.ceil(Math.hypot(q[0] - r.p[i][0], q[1] - r.p[i][1]))));
const destra = r => (r.oneway && (r.lanes || 1) < 2 || r.w < 4.6) ? 0 : Math.max(1.15, r.w * .24);
/** Scarto desiderato, prima di guardare gli ostacoli. */
export const voluto = (r, k) => { const o = r.o || 0, m = Math.max(.4, Math.min(r.w, 9) * .5 - .7); return k === 0 ? o : k === 1 ? o + destra(r) : k === 2 ? o - destra(r) : k === 3 ? r.mR || o + m : r.mL || o - m; };

// corpo (mezza larghezza in celle), peso di: casa, auto in sosta, marciapiede, area privata, carreggiata; richiamo verso lo scarto voluto
const CORPI = [[2, 30, 6, 4, 2, 0, .3], [5, 30, 12, 9, 2, 0, .5], [5, 30, 12, 9, 2, 0, .5], [2, 30, 12, 0, 3, .15, .3], [2, 30, 12, 0, 3, .15, .3]];

/** Solo in preparazione: programmazione dinamica lungo la via, così lo scarto cambia con dolcezza. sosta(x,z) dice se lì c'è un'auto ferma. */
export function calcolaVia(city, r, sosta) {
  const n = tratti(r), C = [], seg = []; const { solidAt, pub } = city;
  n.forEach((k, i) => { const a = r.p[i], b = r.p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
    for (let j = 0; j <= k; j++) { const c = new Uint8Array(N), x = a[0] + dx * j / k, z = a[1] + dz * j / k; for (let e = 0; e < N; e++) { const d = (e - MEZZO) * PASSO, X = x + nx * d, Z = z + nz * d, p = pub(X, Z); c[e] = solidAt(X, Z) ? 1 : sosta(X, Z) ? 2 : p === 2 ? 3 : p ? 5 : 4; } C.push(c); seg.push(i); } });
  const M = C.length, F = new Uint8Array(n.length), T = CORPI.map((q, k) => {
    const w = Math.max(-6.8, Math.min(6.8, voluto(r, k))) / PASSO + MEZZO, h = q[0], costo = new Float32Array(M * N), da = new Int8Array(M * N), hc = k ? h : 1, casa = (m, e) => { for (let u = -hc; u <= hc; u++) if (C[m][e + u] === 1 || C[m][e + u] === undefined) return true; return false; };
    for (let m = 0; m < M; m++) for (let e = 0; e < N; e++) {
      let v = Math.abs(e - w) * PASSO * q[6]; for (let u = -h; u <= h; u++) v += q[C[m][e + u] ?? 1]; let b = m ? 1e9 : 0, bd = 0;
      if (m) for (let d = -2; d <= 2; d++) { const f = e + d; if (f < 0 || f >= N) continue; const s = costo[(m - 1) * N + f] + Math.abs(d) * (Math.abs(d) > 1 ? .8 : .35); if (s < b) { b = s; bd = d; } }
      costo[m * N + e] = v + b; da[m * N + e] = bd; }
    let e = 0; for (let f = 1; f < N; f++) if (costo[(M - 1) * N + f] < costo[(M - 1) * N + e]) e = f;
    const o = new Int8Array(M); for (let m = M - 1; m >= 0; m--) { o[m] = e - MEZZO; if (casa(m, e)) { if (!k) F[seg[m]] |= CHIUSO; else if (k < 3 && r.car) F[seg[m]] |= NOAUTO; } e += da[m * N + e]; }
    return o; });
  return { n, T, F };
}

/** Lettura: city.libera(via, tratto, frazione, traccia) → scarto in metri; city.passa(via, tratto) → bandierine. Se il file non corrisponde alla carta si torna allo scarto fisso. */
export function creaLibera(strade, buf) {
  const via = new Map(); let ok = false;
  if (buf) { const b = new Int8Array(buf); let p = 0, tot = 0, fino = 0; for (const r of strade) { if (tot >= b.length) break; fino++; const n = tratti(r), M = n.reduce((s, k) => s + k + 1, 0); tot += n.length + M * 5; } ok = tot === b.length;
    if (ok) for (const r of strade.slice(0, fino)) { const n = tratti(r), i0 = []; let M = 0; for (const k of n) { i0.push(M); M += k + 1; } const F = b.subarray(p, p += n.length), T = []; for (let k = 0; k < 5; k++) { const t = b.slice(p, p += M); for (let i = 1; i < M; i++) t[i] += t[i - 1]; T.push(t); } via.set(r, { n, i0, F, T }); }
    else console.warn('Percorsi non aggiornati: rilanciare tools/percorsi_cuoci.mjs'); }
  return { ok, passa: (r, i) => via.get(r)?.F[i] || 0,
    libera(r, i, t, k = 0) { const v = via.get(r); if (!v) return voluto(r, k); const u = Math.max(0, Math.min(1, t)) * v.n[i], j = Math.min(v.n[i] - 1, Math.floor(u)), T = v.T[k], a = T[v.i0[i] + j], b = T[v.i0[i] + j + 1]; return (a + (b - a) * (u - j)) * PASSO; } };
}
/** Scrittura (per la preparazione): differenze fra un metro e l'altro, così il file compresso resta piccolo. */
export function codifica(vie) { const o = []; for (const v of vie) { o.push(...v.F); for (const t of v.T) for (let i = 0; i < t.length; i++) o.push(i ? t[i] - t[i - 1] : t[i]); } return Int8Array.from(o); }
