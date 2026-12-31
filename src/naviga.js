// Navigatore: percorso sulle vie vere (sensi unici e scale compresi), manovre a parole, ricalcolo quando si esce dal tracciato.
// Solo calcolo: niente three.js e niente pagina, così si prova anche da solo.
const KMH = { motorway: 90, trunk: 60, primary: 45, secondary: 40, tertiary: 35, unclassified: 30, residential: 27, living_street: 12, service: 14, pedestrian: 10 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), key = p => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);
const PROFILO = { auto: 'auto', moto: 'auto', bici: 'bici', piedi: 'piedi', gatto: 'piedi' }, PASSO = { auto: 0, bici: 4.6, piedi: 1.5 };

/** ztl: { attiva, zona(via) } — in auto e in moto, a varchi accesi, si passa in ZTL solo se la meta è dentro. */
export function creaNavigatore(city, ztl = null) {
  const grafi = {}, CELLA = 40, soloPiedi = (city.porte || []).filter(p => /San Marco|Fiorita/.test(p.n));
  function grafo(pr) {
    if (grafi[pr]) return grafi[pr]; const id = new Map(), P = [], A = [], S = [], griglia = new Map();
    const nodo = p => { const k = key(p); let i = id.get(k); if (i === undefined) { id.set(k, i = P.length); P.push(p); A.push([]); } return i; };
    for (const r of city.roads) { const a = pr === 'auto'; if (a && !r.car || r.kind === 'proposed') continue;
      for (let i = 0; i + 1 < r.p.length; i++) { const p = r.p[i], q = r.p[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .01 || city.passa && city.passa(r, i) & (a ? 3 : 1)) continue; if (a && soloPiedi.some(g => Math.hypot((p[0] + q[0]) / 2 - g.x, (p[1] + q[1]) / 2 - g.z) < 7)) continue;
        const u = nodo(p), v = nodo(q), c = a ? L / (KMH[r.kind.replace('_link', '')] || 25) * (r.s === 'b' ? 1.25 : 1) * 3.6 : L / PASSO[pr] * (r.kind === 'steps' ? pr === 'bici' ? 7 : 1.25 : /primary|trunk/.test(r.kind) ? 1.25 : 1), ow = a ? r.oneway : 0   /* in bici e a piedi si va nei due versi */, s = S.length;
        const av = ow === -1 ? a ? null : c * 1.9 : c, in_ = ow === 1 ? a ? null : c * 1.9 : c; S.push({ u, v, r, i, L, av, in: in_ });
        if (av !== null) A[u].push({ n: v, c: av, s, d: 1 }); if (in_ !== null) A[v].push({ n: u, c: in_, s, d: -1 });
        for (let x = Math.floor(Math.min(p[0], q[0]) / CELLA); x <= Math.floor(Math.max(p[0], q[0]) / CELLA); x++) for (let z = Math.floor(Math.min(p[1], q[1]) / CELLA); z <= Math.floor(Math.max(p[1], q[1]) / CELLA); z++) { const k = x + ',' + z; (griglia.get(k) || griglia.set(k, []).get(k)).push(s); } } }
    // la parte più grande collegata: un vicolo isolato non deve diventare partenza o arrivo
    const comp = new Int32Array(P.length).fill(-1), nb = P.map(() => []); for (const s of S) { nb[s.u].push(s.v); nb[s.v].push(s.u); } let best = -1, bn = 0; for (let i = 0, c = 0; i < P.length; i++) if (comp[i] < 0) { const st = [i]; comp[i] = c; let n = 0; while (st.length) { const j = st.pop(); n++; for (const k of nb[j]) if (comp[k] < 0) { comp[k] = c; st.push(k); } } if (n > bn) { bn = n; best = c; } c++; }
    const gradi = new Uint8Array(P.length); nb.forEach((l, i) => { gradi[i] = Math.min(255, new Set(l).size); });
    return grafi[pr] = { P, A, S, griglia, comp, best, gradi };
  }
  function aggancia(G, x, z, R = 3, verso) {   // verso: fra due vie vicine vale quella lungo cui ci si sta muovendo, così appena si imbocca una traversa il percorso parte da lì
    let b = null; const cx = Math.floor(x / CELLA), cz = Math.floor(z / CELLA); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const s of G.griglia.get((cx + i) + ',' + (cz + j)) || []) { const e = G.S[s]; if (G.comp[e.u] !== G.best) continue; const p = G.P[e.u], q = G.P[e.v], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (e.L * e.L))), d = Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z); const pena = verso === undefined ? 0 : 7 * Math.abs(Math.sin(Math.atan2(dx, dz) - verso)), w = d + pena; if (!b || w < b.w) b = { s, t, d, w, x: p[0] + dx * t, z: p[1] + dz * t }; }
    return b;
  }
  /** Percorso da (x,z) a (X,Z). verso: direzione di marcia attuale, per non proporre subito un'inversione. */
  function calcola(modo, x, z, X, Z, verso) {
    const pr = PROFILO[modo], G = grafo(pr), a = aggancia(G, x, z, 3, pr === 'piedi' ? undefined : verso), b = aggancia(G, X, Z, 6); if (!a || !b) return null;
    const N = G.P.length, g = new Float64Array(N + 1).fill(1e18), da = new Int32Array(N + 1).fill(-1), via = new Int32Array(N + 1).fill(-1), chiuso = new Uint8Array(N + 1), ea = G.S[a.s], eb = G.S[b.s], vmax = pr === 'auto' ? 12.6 : PASSO[pr], chiusa = s => pr === 'auto' && ztl && (ztl.zona(G.S[s].r) === 2 || ztl.attiva && ztl.zona(G.S[s].r) === 1) ? 240 : 0;
    const heap = [], su = (n, f) => { heap.push([f, n]); let i = heap.length - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, giu = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
    // ogni svolta costa qualche secondo: fra due strade equivalenti vince quella più dritta, niente zigzag fra le traverse
    const PESO = pr === 'auto' ? [5, 45] : pr === 'bici' ? [3, 12] : [2.5, 5], svolta = (hx, hz, hl, ex, ez) => { const el = Math.hypot(ex, ez); if (hl < .5 || el < .5) return 0; const c = (hx * ex + hz * ez) / hl / el; return c > .87 ? 0 : c < -.8 ? PESO[1] : PESO[0] * Math.min(1, (.87 - c) / .8); };
    const eur = n => Math.hypot(G.P[n][0] - b.x, G.P[n][1] - b.z) / vmax, ap = Math.atan2(G.P[ea.v][0] - G.P[ea.u][0], G.P[ea.v][1] - G.P[ea.u][1]), contro = d => verso === undefined || pr === 'piedi' ? 0 : Math.cos(wrap(ap + (d < 0 ? Math.PI : 0) - verso)) < -.2 ? 25 : 0;
    if (ea.av !== null) { const c = ea.av * (1 - a.t) + contro(1); g[ea.v] = c; su(ea.v, c + eur(ea.v)); } if (ea.in !== null) { const c = ea.in * a.t + contro(-1); if (c < g[ea.u]) { g[ea.u] = c; su(ea.u, c + eur(ea.u)); } }
    let fine = 1e18, ult = -1; if (a.s === b.s) { const avanti = b.t >= a.t, c = avanti ? ea.av : ea.in; if (c !== null) { fine = c * Math.abs(b.t - a.t); ult = -2; } }
    while (heap.length) { const [f, n] = giu(); if (f >= fine) break; if (chiuso[n]) continue; chiuso[n] = 1;
      if (n === eb.u && eb.av !== null && g[n] + eb.av * b.t < fine) { fine = g[n] + eb.av * b.t; ult = n; } if (n === eb.v && eb.in !== null && g[n] + eb.in * (1 - b.t) < fine) { fine = g[n] + eb.in * (1 - b.t); ult = n; }
      const vi = via[n] >= 0 ? G.P[da[n]] : [a.x, a.z], hx = G.P[n][0] - vi[0], hz = G.P[n][1] - vi[1], hl = Math.hypot(hx, hz);
      for (const e of G.A[n]) { const c = g[n] + e.c + chiusa(e.s) + svolta(hx, hz, hl, G.P[e.n][0] - G.P[n][0], G.P[e.n][1] - G.P[n][1]); if (c < g[e.n]) { g[e.n] = c; da[e.n] = n; via[e.n] = e.s; su(e.n, c + eur(e.n)); } } }
    if (fine >= 1e18) return null;
    const nn = []; if (ult >= 0) for (let n = ult; n >= 0; n = da[n]) nn.push(n); nn.reverse();
    const pts = [[a.x, a.z]], vie = [], nodi = [-1], tr = [], t = [0];   // tr: di ogni passo il tratto di via e da che frazione a che frazione lo si percorre
    nn.forEach((n, i) => { pts.push(G.P[n]); nodi.push(n); t.push(g[n]); const e = i ? G.S[via[n]] : ea; vie.push(e.r); tr.push([e.i, i ? e.u === n ? 1 : 0 : a.t, e.v === n ? 1 : 0]); }); pts.push([b.x, b.z]); t.push(fine); nodi.push(-1); vie.push(eb.r); tr.push([eb.i, nn.length ? eb.u === ult ? 0 : 1 : a.t, b.t]);
    // tratti nulli via
    for (let i = pts.length - 1; i > 0; i--) if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) < .05) { if (nodi[i] < 0) { pts.splice(i, 1); nodi.splice(i, 1); t.splice(i, 1); } else { pts.splice(i - 1, 1); nodi.splice(i - 1, 1); t.splice(i - 1, 1); } vie.splice(i - 1, 1); tr.splice(i - 1, 1); }
    if (pts.length < 2) return { pts: [[a.x, a.z], [b.x, b.z]], vie: [ea.r], tr: [[ea.i, a.t, b.t]], s: [0, .01], t: [0, 0], L: .01, T: 0, manovre: [], modo };
    const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const R = { pts, vie, tr, s, t, L: s[s.length - 1], T: fine, modo }; R.manovre = manovre(G, R, nodi); return R;
  }
  const punto = (R, d) => { const { s, pts } = R; if (d <= 0) return [...pts[0], 0]; if (d >= R.L) return [...pts[pts.length - 1], pts.length - 2]; let a = 0, b = s.length - 1; while (b - a > 1) { const m = a + b >> 1; s[m] <= d ? a = m : b = m; } const t = (d - s[a]) / (s[b] - s[a] || 1); return [pts[a][0] + (pts[b][0] - pts[a][0]) * t, pts[a][1] + (pts[b][1] - pts[a][1]) * t, a]; };
  /** Punto del percorso scostato quanto serve per restare nella via, fuori da case, cordoli e auto in sosta; in auto sulla propria mano. */
  const grezzo = (R, d) => { const p = punto(R, d); if (!city.libera) return p; const k = p[2], a = R.pts[k], b = R.pts[k + 1], L = R.s[k + 1] - R.s[k] || 1, [i, t0, t1] = R.tr[k], v = t1 >= t0 ? 1 : -1, f = Math.max(0, Math.min(1, (d - R.s[k]) / L)), o = city.libera(R.vie[k], i, t0 + (t1 - t0) * f, PROFILO[R.modo] === 'auto' ? v > 0 ? 1 : 2 : 0) * v; return [p[0] - (b[1] - a[1]) / L * o, p[1] + (b[0] - a[0]) / L * o, k]; };
  /** La linea da seguire, a passi di un metro: parte dal tracciato delle vie, toglie cappi, punte e avanti-indietro, poi si distende come la percorre una persona. Non interseca mai se stessa nel giro di cento metri (prova: tools/test/percorso.mjs). */
  // In auto e in moto la linea è quella della corsia, non lo slalom fra le auto: lo scarto si media su trenta metri di strada, e resta quello di partenza solo dove finirebbe contro una casa
  function corsia(R, h, n) { const Q = [], O = new Float32Array(n + 1), D = []; for (let i = 0; i <= n; i++) { const q = grezzo(R, i * h), p = punto(R, i * h), k = p[2], a = R.pts[k], b = R.pts[k + 1], L = R.s[k + 1] - R.s[k] || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; Q.push(q); O[i] = (q[0] - p[0]) * nx + (q[1] - p[1]) * nz; D.push([p[0], p[1], nx, nz, k]); }
    if (PROFILO[R.modo] !== 'auto') return Q; const S = new Float64Array(n + 2); for (let i = 0; i <= n; i++) S[i + 1] = S[i] + O[i]; const m = Math.round(15 / h), giu = (x, z) => city.solidAt && (city.solidAt(x + 1.1, z) || city.solidAt(x - 1.1, z) || city.solidAt(x, z + 1.1) || city.solidAt(x, z - 1.1));
    return Q.map((q, i) => { const a = Math.max(0, i - m), b = Math.min(n, i + m), o = (S[b + 1] - S[a]) / (b - a + 1), [x, z, nx, nz, k] = D[i], X = x + nx * o, Z = z + nz * o; return Math.abs(o - O[i]) > .1 && giu(X, Z) ? q : [X, Z, k]; }); }
  const RAGGIO = { auto: [26, 1.9, .95], bici: [14, 1.5, .5], piedi: [10, 1.3, .35] }, GIRO = 100, lato = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  function traccia(R) {
    if (R.traccia) return R.traccia; const n = Math.max(2, Math.round(R.L)), h = R.L / n, [giri, gioco, ing] = RAGGIO[PROFILO[R.modo]]; let Q = corsia(R, h, n);
    const cerca = (A, da) => { for (let i = da; i + 2 < A.length; i++) { const a = A[i], b = A[i + 1]; for (let j = Math.min(A.length - 2, i + GIRO); j > i + 1; j--) { const p = A[j], q = A[j + 1], vx = p[0] - a[0], vz = p[1] - a[1], d2 = vx * vx + vz * vz; if (d2 > 16) continue; if (lato(a, b, p) * lato(a, b, q) < 0 && lato(p, q, a) * lato(p, q, b) < 0 || d2 < 1.2 && j - i > 5) { const u = lato(a, b, p), v = lato(a, b, q), t = u * v < 0 ? u / (u - v) : 0; return [i, j, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]]; } } } return null; };
    // il cappio si taglia nel punto d'incrocio e la linea si ridistribuisce, così a ogni metro di strada corrisponde ancora un punto
    const sciogli = A => { let da = 0; for (let g = 0; g < 400; g++) { const c = cerca(A, da); if (!c) return; const [i, j, X] = c, m = Math.max(4, j - i >> 1), a = Math.max(0, i - m), b = Math.min(A.length - 1, j + 1 + m), P = [...A.slice(a, i + 1), X, ...A.slice(j + 1, b + 1)], S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const T = S.at(-1) || 1; for (let k = a, u = 1; k <= b; k++) { const d = T * (k - a) / (b - a); while (u < P.length - 1 && S[u] < d) u++; const f = (d - S[u - 1]) / (S[u] - S[u - 1] || 1); A[k] = [P[u - 1][0] + (P[u][0] - P[u - 1][0]) * f, P[u - 1][1] + (P[u][1] - P[u - 1][1]) * f, A[k][2]]; } da = Math.max(0, a - GIRO); } };
    sciogli(Q); const muro = (x, z) => city.solidAt && (city.solidAt(x + ing, z) || city.solidAt(x - ing, z) || city.solidAt(x, z + ing) || city.solidAt(x, z - ing)), fermi = Q.map(q => q.slice()), largo = new Float32Array(n + 1).fill(gioco); let A = Q;
    // nelle svolte strette si taglia di più: la linea gira in tondo invece di fare uno spigolo
    for (let i = 4; i <= n - 4; i++) { const ax = Q[i][0] - Q[i - 4][0], az = Q[i][1] - Q[i - 4][1], bx = Q[i + 4][0] - Q[i][0], bz = Q[i + 4][1] - Q[i][1], c = (ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz) || 1); if (c < .5) { const m = gioco + (.5 - c) * 2.4; for (let e = -8; e <= 8; e++) if (largo[i + e] < m) largo[i + e] = m; } }
    for (let g = 0; g < giri; g++) { const B = A.map(q => q.slice()); for (let i = 1; i < n; i++) { const k = Math.min(i, n - i, 4); let x = 0, z = 0, w = 0; for (let e = -k; e <= k; e++) { const p = 5 - Math.abs(e); x += A[i + e][0] * p; z += A[i + e][1] * p; w += p; } x /= w; z /= w; const dx = x - fermi[i][0], dz = z - fermi[i][1], d = Math.hypot(dx, dz), f = d > largo[i] ? largo[i] / d : 1; B[i][0] = fermi[i][0] + dx * f; B[i][1] = fermi[i][1] + dz * f; } A = B; }
    // dove la distensione finirebbe contro un muro si torna verso il tracciato, sfumando sui metri vicini
    const K = new Float32Array(n + 1).fill(1); let tocca = false; for (let i = 0; i <= n; i++) if (Math.hypot(A[i][0] - fermi[i][0], A[i][1] - fermi[i][1]) > .15 && muro(A[i][0], A[i][1]) && !muro(fermi[i][0], fermi[i][1])) { tocca = true; for (let e = -5; e <= 5; e++) if (K[i + e] !== undefined) K[i + e] = Math.min(K[i + e], Math.abs(e) / 6); }
    if (tocca) for (let i = 0; i <= n; i++) for (const c of [0, 1]) A[i][c] = fermi[i][c] + (A[i][c] - fermi[i][c]) * K[i]; sciogli(A); return R.traccia = { A, h, n }; }
  /** Il punto della linea a d metri dalla partenza: [x, z, tratto]. */
  const libero = (R, d) => { const { A, h, n } = traccia(R), u = Math.max(0, Math.min(n, d / h)), i = Math.min(n - 1, u | 0), f = u - i; return [A[i][0] + (A[i + 1][0] - A[i][0]) * f, A[i][1] + (A[i + 1][1] - A[i][1]) * f, punto(R, d)[2]]; };
  const dir = (R, a, b) => { const p = punto(R, a), q = punto(R, b); return Math.atan2(q[0] - p[0], q[1] - p[1]); };
  function manovre(G, R, nodi) {
    const M = [], { s, vie } = R; for (let i = 1; i < R.pts.length - 1; i++) {
      const p = vie[i - 1], n = vie[i];
      if (n.roundabout && !p.roundabout) { let k = i, u = 0; while (k < vie.length && vie[k].roundabout) { k++; if (k < nodi.length - 1 && nodi[k] >= 0 && G.A[nodi[k]].some(e => !G.S[e.s].r.roundabout)) u++; } const e = vie[k]; M.push({ s: s[i], tipo: 'rotonda', ang: 0, testo: 'Alla rotonda prendi la ' + Math.max(1, u) + 'ª uscita', via: e?.n || '' }); i = k; continue; }
      if (nodi[i] < 0 || G.gradi[nodi[i]] < 3 && (n === p || n.kind !== 'steps')) { if (G.gradi[nodi[i]] < 3) continue; }
      // curva misurata su otto metri prima e dopo: le spezzettature del disegno non contano. In questo sistema (z a sud) svoltare a destra diminuisce l'angolo.
      const a = wrap(dir(R, s[i] + .3, s[i] + 8) - dir(R, s[i] - 8, s[i] - .3)), g = Math.abs(a), lato = a < 0 ? 'destra' : 'sinistra'; const scale = n.kind === 'steps' && p.kind !== 'steps';
      if (g < .42 && !scale) continue; if (M.length && s[i] - M[M.length - 1].s < 5 && M[M.length - 1].tipo !== 'rotonda') { M.pop(); }
      M.push({ s: s[i], tipo: g > 2.5 ? 'inversione' : g < .42 ? 'dritto' : lato, ang: a, testo: scale ? 'Prendi la scalinata' + (g > .42 ? ' a ' + lato : '') : g > 2.5 ? 'Torna indietro' : g < .8 ? 'Tieni la ' + lato : g > 2 ? 'Svolta stretta a ' + lato : 'Svolta a ' + lato, via: n.n || '' }); }
    return M;
  }

  const st = { R: null, d: 0, fuori: 0, tx: 1e9, tz: 1e9, modo: '', attesa: 0, scarto: 0, ricalcoli: 0, prova: 0 };
  const manca = (R, d) => { const k = punto(R, d)[2], f = (d - R.s[k]) / (R.s[k + 1] - R.s[k] || 1); return R.T - (R.t[k] + (R.t[k + 1] - R.t[k]) * Math.max(0, Math.min(1, f))); };   // secondi che restano da qui alla meta
  /** Da chiamare a ogni fotogramma. bersaglio: {x,z} o null. */
  function aggiorna(dt, modo, x, z, verso, bersaglio, vel) {
    if (!bersaglio) { st.R = null; return null; } st.attesa -= dt; const nuovo = st.modo !== modo || Math.hypot(bersaglio.x - st.tx, bersaglio.z - st.tz) > .5; let ric = false; st.prova -= dt; const adotta = q => { st.R = q; st.d = 0; st.fuori = 0; st.attesa = 1.2; st.scarto = 0; ric = true; st.ricalcoli++; };
    if (nuovo || st.fuori > .7 && st.attesa <= 0) { ric = !nuovo; st.modo = modo; st.tx = bersaglio.x; st.tz = bersaglio.z; st.R = calcola(modo, x, z, bersaglio.x, bersaglio.z, verso); st.d = 0; st.fuori = 0; st.attesa = 1.2; st.prova = .35; if (ric) st.ricalcoli++; }
    let R = st.R; if (!R) return null;
    // avanzamento: il punto del percorso più vicino, cercato solo poco prima e poco dopo l'ultimo
    let bd = 1e9, bs = st.d; for (let i = 0; i + 1 < R.pts.length; i++) { if (R.s[i + 1] < st.d - 12 || R.s[i] > st.d + 45) continue; const p = R.pts[i], q = R.pts[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L2)), d = Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z), w = d + Math.abs(R.s[i] + t * (R.s[i + 1] - R.s[i]) - st.d) * .02; if (w < bd) { bd = w; bs = R.s[i] + t * (R.s[i + 1] - R.s[i]); st.scarto = d; } }
    st.d = bs; const via = R.vie[punto(R, bs)[2]], tol = Math.max(8, (via?.w || 4) / 2 + 5), arrivo = R.L - bs < 14; const indietro = PROFILO[modo] === 'auto' && vel > 2 && !arrivo && Math.cos(wrap(dir(R, bs, bs + 6) - verso)) < -.5;
    // tre volte al secondo si cerca la strada migliore da dove si è, nel verso in cui si va: appena un'altra conviene, si segue quella, senza aspettare
    // chi si sposta di lato per schivare o sorpassare un'auto è ancora sulla sua strada: muso storto e qualche metro di scarto non cambiano il percorso, altrimenti la linea si richiude in tondo attorno all'isolato
    const inAuto = PROFILO[modo] === 'auto', bordo = inAuto ? Math.max(4.5, (via?.w || 4) / 2 + 2) : 5, schiva = inAuto && !indietro && st.scarto < bordo && Math.abs(wrap(dir(R, bs, bs + 6) - verso)) > .5; st.via = !arrivo && st.scarto > bordo ? (st.via || 0) + dt : 0;
    if (st.prova <= 0 && !arrivo && !ric && !schiva) { st.prova = .35; const q = calcola(modo, x, z, bersaglio.x, bersaglio.z, verso); if (q) {
      const sulla = R.vie.some((v, i) => v === q.vie[0] && R.s[i + 1] > bs - 25 && R.s[i] < bs + 25), guadagno = manca(R, bs) - q.T;
      if (indietro && st.fuori > .5 || guadagno > (inAuto ? 3 : 1) || !sulla && st.via > (inAuto ? .3 : 0) && vel > .8) { adotta(q); R = q; bs = 0; } } }
    st.fuori = st.scarto > tol && !arrivo || indietro ? st.fuori + dt : 0;
    const resta = Math.max(0, R.L - bs), m = R.manovre.find(k => k.s > bs + 1.5), poi = m && R.manovre[R.manovre.indexOf(m) + 1];
    return { R, d: bs, resta, tempo: manca(R, bs), manovra: m ? { ...m, fra: m.s - bs, poi: poi && poi.s - m.s < 45 ? poi : null } : null, ricalcolato: ric, scarto: st.scarto };
  }
  return { calcola, aggiorna, punto, libero, traccia, st, grafo };
}
