// Assistente di guida : di serie sulla Saetta, a 100 euro da Bannella su ogni altro elettrico (auto, moto, e-bike, monopattino). A volante fermo tiene il centro della corsia di destra (o il mezzo della via stretta) e gira attorno agli ostacoli; appena si tocca lo sterzo comanda chi gioca, e le svolte agli incroci sono sempre sue.
// Senza meta non accelera mai da solo: a gas lasciato dosa la frenata su auto, persone, semafori, stop e curve; a gas premuto avvisa, e frena solo se sta per colpire qualcosa che non si può evitare.
// Con una meta sulla mappa porta fino all'arrivo rispettando limiti, sensi unici, ZTL, semafori, stop e precedenze. Chi gioca comanda sempre: lo sterzo vince subito, il freno mette in pausa finché non si tocca il gas, il gas fa andare più forte.
// Contromano e divieti: frena anche a gas premuto, ma se si insiste per più di un secondo lascia passare. Vicino ai muri corregge sempre, anche mentre si sterza.
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), giro_ = a => Math.atan2(Math.sin(a), Math.cos(a));
let forte = 1;      // quanto tengono e frenano le gomme rispetto alla Saetta: 1 lei, di meno gli altri mezzi
const PORTATA = 90, PASSO = 2, LATO = 10;      // m davanti, m fra due punti della via, m/s² in curva: comodi per questa macchina, non il suo limite (STIMATI)

/** Limiti in m/s: 50 in città, 30 nelle strade di quartiere strette e nella ZTL, 10 dove si cammina, 70 sulle strade maggiori fuori dall'abitato (STIMATI dal tipo di via: in carta i limiti non ci sono). */
const limiteDi = (r, zona, centro) => (zona === 2 || r.kind === 'pedestrian' ? 10 : zona === 1 || r.kind === 'living_street' || r.kind === 'service' || r.w < 4.6 ? 30 : /trunk|motorway/.test(r.kind) && !centro ? 70 : 50) / 3.6;

/** raggio(x, y, z, dx, dz, L): distanza dalla prima parete, L se non c'è nulla. nav: navigatore, per la linea fino alla meta. */
export function creaAdas({ traffico, fleet, city, stili, navigatore, raggio }) {
  let nav = null;
  // semafori e linee di stop, ognuno sulla sua corsia
  const segni = []; for (const e of traffico.E) for (const [q, tipo] of [[e.sem, 'semaforo'], [e.arr && !e.sem && e.arr, e.arr?.stop ? 'stop' : 'precedenza']]) if (q) segni.push({ tipo, x: e.a[0] + e.ux * q.t, z: e.a[1] + e.uz * q.t, ux: e.ux, uz: e.uz, G: q.G, f: q.f, w: e.r.w });
  const via = [], cose = [], st = { via, cose, frena: 0, avviso: '', grave: false, luce: null, davanti: null, limite: 99, acceso: true, segue: false, mira: 0, tiene: false, scarto: 0, porta: false, pausa: false, gas: 0, vmax: 0, segnale: '', contro: false, muro: 0, filtro: 1, resta: 0 }; let forzato = 0, rifiuto = 0, sosta = 0, piantato = 0, sorp = null, guidava = false, metaT = null, detto = 0, n = 0, fatto = null, curva = null, mani = 0, forza = 0, vuole = 0;
  /** Punto di una via più vicino a x,z: tratto, frazione e verso di marcia di chi guarda verso a. */
  function aggancio(x, z, a, senza) {
    const n = city.nearRoad(x, z, r => r.car && r !== senza); if (!n || n.d > n.r.w / 2 + 2.5) return null; const P = n.r.p; let b = 1e9, m = null; for (let i = 0; i + 1 < P.length; i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], L = Math.hypot(dx, dz) || 1e-6, t = cl(((x - P[i][0]) * dx + (z - P[i][1]) * dz) / (L * L), 0, 1), d = Math.hypot(P[i][0] + dx * t - x, P[i][1] + dz * t - z); if (d < b) { b = d; m = { r: n.r, i, t, L, a: Math.atan2(dx, dz) }; } }
    const k = giro_(m.a - a); m.v = Math.abs(k) > 1.5708 ? -1 : 1; if (Math.abs(giro_(m.a + (m.v < 0 ? Math.PI : 0) - a)) > .85) return null; return m;
  }
  const zona = r => traffico.ztl.zona(r), contro = m => !!m && !!m.r.oneway && !m.r.roundabout && Math.sign(m.r.oneway) !== m.v, chiusa = r => zona(r) === 2 ? 'Area pedonale' : zona(r) === 1 && traffico.ztl.attiva ? 'ZTL attiva' : '';
  /** La linea del navigatore, già sulla propria mano, dal punto in cui si è: attraversa anche gli incroci. */
  function rotta(g) {
    const { R, d } = g.guida, T = nav.traccia(R); let b = 1e9, bd = d; for (let e = Math.max(0, d - 8); e <= d + 12; e += 1) { const q = nav.libero(R, e), k = (q[0] - g.x) ** 2 + (q[1] - g.z) ** 2; if (k < b) { b = k; bd = e; } } if (b > 30 || !T.n) return false;
    const h = nav.libero(R, Math.min(R.L, bd + 3)), h0 = nav.libero(R, bd); if (R.L - bd > 6 && Math.cos(Math.atan2(h[0] - h0[0], h[1] - h0[1]) - g.yaw) < .1) return false;
    for (let e = Math.max(0, bd - PASSO); e <= Math.min(R.L, bd + PORTATA); e += PASSO) { const q = nav.libero(R, e), r = R.vie[q[2]]; via.push([q[0], q[1], 0, 0, r.w, r]); } return via.length > 1;
  }
  /** La corsia davanti, a passi: la destra della carreggiata, o il mezzo se la via è stretta o a senso unico. Lo scarto già libero da auto in sosta e case viene da libera.js. Dove la via finisce o svolta secca, si ferma: la svolta la fa chi guida. */
  function strada(g) {
    via.length = 0; curva = null; st.divieto = null; st.porta = false; if (g.guida && nav && rotta(g)) { st.porta = true; distendi(g, 9, .9); return; } let m = aggancio(g.x, g.z, g.yaw), giri = 0; if (!m) return; const giaContro = contro(m); let d = 0, resta = m.v > 0 ? (1 - m.t) * m.L : m.t * m.L;
    while (d <= PORTATA && giri++ < 160) {
      const P = m.r.p, A = P[m.i], B = P[m.i + 1], ux = (B[0] - A[0]) / m.L, uz = (B[1] - A[1]) / m.L, o = city.libera ? city.libera(m.r, m.i, m.t, m.v > 0 ? 1 : 2) : m.r.o || 0; let a = m.a + (m.v < 0 ? Math.PI : 0); via.push([A[0] + ux * m.L * m.t - uz * o, A[1] + uz * m.L * m.t + ux * o, giro_(a), d, m.r.w, m.r]);
      let passo = PASSO; while (passo > resta) { passo -= resta; const j = m.i + m.v; if (j < 0 || j + 1 >= P.length) { const F = m.v > 0 ? P.at(-1) : P[0], q = aggancio(F[0] + Math.sin(a) * 2.5, F[1] + Math.cos(a) * 2.5, a, m.r); if (!q || Math.abs(giro_(q.a + (q.v < 0 ? Math.PI : 0) - a)) > .6) { m = null; break; } if (!giaContro && contro(q)) { st.divieto = { d, che: 'Senso vietato' }; m = null; break; } { const c = chiusa(q.r); if (c && !chiusa(m.r)) { st.divieto = { d, che: c }; m = null; break; } } m = q; resta = q.v > 0 ? (1 - q.t) * q.L : q.t * q.L; passo = Math.min(passo, resta); break; }
        const C = P[j], D = P[j + 1], L = Math.hypot(D[0] - C[0], D[1] - C[1]) || 1e-6, na = Math.atan2(D[0] - C[0], D[1] - C[1]); if (Math.abs(giro_(na - m.a)) > 1.1) { m = null; break; } m = { r: m.r, i: j, t: m.v > 0 ? 0 : 1, L, a: na, v: m.v }; resta = L; }
      if (!m) break; m.t = cl(m.t + m.v * passo / m.L, 0, 1); resta -= passo; d += PASSO;
    }
    distendi(g, 8, 1.2);
  }
  /** linea distesa e direzioni ricavate dai punti; curva che chiede più frenata */
  function distendi(g, giri, max) {
    // la linea si tende come un filo, ma non si stacca più di max dalla corsia e non sfiora i muri: ne escono curve tonde
    let pr = 0; const O = via.map(p => [p[0], p[1]]); for (let k = 0; k < giri; k++) for (let i = 1; i + 1 < via.length; i++) { const a = via[i - 1], b = via[i], c = via[i + 1], x = (a[0] + b[0] * 2 + c[0]) / 4, z = (a[1] + b[1] * 2 + c[1]) / 4, d = Math.hypot(x - O[i][0], z - O[i][1]); if (d > max) continue; if (d > .2 && k === giri - 1) { const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (c[1] - a[1]) / L * (g.hw + .5), nz = -(c[0] - a[0]) / L * (g.hw + .5); if (city.solidAt(x + nx, z + nz) || city.solidAt(x - nx, z - nz)) { b[0] = O[i][0]; b[1] = O[i][1]; continue; } } b[0] = x; b[1] = z; }
    let S = 0; for (let i = 0; i < via.length; i++) { const p = via[Math.max(0, i - 1)], q = via[Math.min(via.length - 1, i + 1)]; if (via.length > 1) via[i][2] = Math.atan2(q[0] - p[0], q[1] - p[1]); if (i) S += Math.hypot(via[i][0] - via[i - 1][0], via[i][1] - via[i - 1][1]); via[i][3] = S; if (i) { const k = giro_(via[i][2] - via[i - 1][2]), c = Math.abs(k + pr) / (2 * PASSO); pr = k; if (c > .012) { const v = Math.max(3.8, Math.sqrt(LATO * forte / c)); if (!curva || (g.v * g.v - v * v) / S > (g.v * g.v - curva.v * curva.v) / curva.d) curva = { d: Math.max(1, S), v }; } } }
  }
  /** scarto laterale (destra positiva) e distanza lungo la via di un punto */
  function posto(x, z) { let m = null; for (let i = 0; i < via.length; i++) { const p = via[i], dx = x - p[0], dz = z - p[1], s = Math.sin(p[2]), c = Math.cos(p[2]), av = dx * s + dz * c; if (av < -PASSO || av > (i === via.length - 1 ? 12 : PASSO + 1)) continue; const q = -dx * c + dz * s; if (!m || Math.abs(q) < Math.abs(m.q)) m = { q, d: p[3] + av }; } return m; }
  /** punto della corsia a d metri, spostato di c a destra */
  function lungo(d, c) { if (via.length < 2 || d > via.at(-1)[3] + 3) return null; let i = 1; while (i < via.length - 1 && via[i][3] < d) i++; const a = via[i - 1], b = via[i], f = (d - a[3]) / (b[3] - a[3] || 1), y = Math.atan2(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * f - Math.cos(y) * c, a[1] + (b[1] - a[1]) * f + Math.sin(y) * c, y]; }
  function guarda(g) {
    strada(g); cose.length = 0; const metti = (o, che, W, L, sp, chi) => { if (Math.abs((o.y ?? g.y) - g.y) > 2.4 || Math.hypot(o.x - g.x, o.z - g.z) > PORTATA) return; const m = posto(o.x, o.z); if (!m || m.d < -6 || Math.abs(m.q) > 9) return; const k = Math.cos(o.yaw - g.yaw); cose.push({ che, chi, q: m.q, d: m.d, k, W, L, v: sp * k, a: giro_(o.yaw - g.yaw) }); };
    for (const o of traffico.ost) { if (o.io || o.ped && !o.ped.m.G.visible) continue; metti(o, o.ped ? 'persona' : 'auto', o.hw * 2, o.hl * 2, Math.hypot(o.vx, o.vz), o.c || o); }
    fleet.vicinoSosta(g.x, g.z, v => { if (v.col) { const S = stili[v.style]; metti(v, 'sosta', S.W, S.L, 0); } }, 48);
    st.luce = null; for (const s of segni) { if (s.fatto && ora_ - s.fatto < 12) continue; if (Math.abs(s.x - g.x) > PORTATA || Math.abs(s.z - g.z) > PORTATA) continue; const m = posto(s.x, s.z); if (!m || m.d < 0 || Math.abs(m.q) > s.w * .8) continue; let p = via[0]; for (const q of via) if (q[3] <= m.d) p = q; if (Math.sin(p[2]) * s.ux + Math.cos(p[2]) * s.uz < .75) continue; if (!st.luce || m.d < st.luce.d) st.luce = { d: m.d, tipo: s.tipo, s, stato: 0, x: s.x, z: s.z }; }
    fatto = { x: g.x, z: g.z };
    // cosa dicono i cartelli qui: limite, sensi, zone
    { const m = aggancio(g.x, g.z, g.yaw), r = m?.r || via[0]?.[5]; st.contro = !st.porta && contro(m); if (r) { st.vmax = limiteDi(r, zona(r), city.inCentro?.(g.x, g.z)); st.segnale = st.contro ? 'Contromano' : chiusa(r); let v = st.vmax; if (st.porta) for (const p of via) if (p[3] < 6 + g.v * 1.2 && p[5]) v = Math.min(v, limiteDi(p[5], zona(p[5]), city.inCentro?.(p[0], p[1]))); st.andatura = v; }
      if (!st.contro && !st.porta) { const q = aggancio(g.x + Math.sin(g.yaw) * (g.hl + 5), g.z + Math.cos(g.yaw) * (g.hl + 5), g.yaw); if (contro(q) && q.r !== m?.r) st.divieto = { d: 5, che: 'Senso vietato' }; } }
  }
  /** All'incrocio passa qualcuno? Si confronta dove saranno gli altri e dove sarà la Saetta nei prossimi secondi, sulla propria linea. Restituisce la distanza a cui fermarsi. */
  function incrocia(g, av) {
    let b = 0; const v = Math.max(g.v, 3.5); for (const o of traffico.ost) { if (o.io || o.ped || Math.abs((o.y ?? g.y) - g.y) > 2.4) continue; const w = Math.hypot(o.vx, o.vz); if (w < 1 || Math.hypot(o.x - g.x, o.z - g.z) > 45) continue; const m = posto(o.x, o.z); if (m && Math.abs(m.q) < 3.4 && Math.cos(o.yaw - g.yaw) > .7) continue; if (m && Math.cos(o.yaw - g.yaw) < -.8 && m.q < -1.2) continue;
      for (let t = .3; t < 3.4; t += .3) { const p = lungo(av + v * t + g.hl, 0); if (!p) break; if (Math.hypot(o.x + o.vx * t - p[0], o.z + o.vz * t - p[1]) < 2.7) { const d = Math.max(0, v * t - 4); if (!b || d < b) b = Math.max(.1, d); break; } } } return b; }
  /** Pareti ai lati e davanti: distanza libera a destra e a sinistra, quanto correggere e quanto rallentare. */
  function pareti(g) {
    st.muro = 0; st.filtro = 1; st.fronte = 99; if (!raggio) return; const s = Math.sin(g.yaw), c = Math.cos(g.yaw), y = g.y + .75, av = Math.max(0, g.v), lato = l => { let m = 9; for (const [a, dir, L] of [[g.hl * .85, 1.5708, g.hw + 1], [-g.hl * .6, 1.5708, g.hw + 1], [g.hl * .85, .42, 2.2 + av * .5]]) { const w = g.yaw - l * dir, d = raggio(g.x + s * a, y, g.z + c * a, Math.sin(w), Math.cos(w), L); if (d < L) m = Math.min(m, dir > 1 ? d - g.hw : d * Math.sin(dir) - g.hw + .12); } return m; };
    if (g.v < .4) return; const D = lato(1), S = lato(-1), VUOLE = .5, nD = cl((VUOLE - D) / VUOLE, 0, 1), nS = cl((VUOLE - S) / VUOLE, 0, 1); st.luceLati = [S, D]; if (nD || nS) { const k = nD > nS ? nD : -nS, stretto = Math.min(nD, nS); st.muro = (nD - nS) * .3 / (1 + av / 14); if ((g.sterzo || 0) * k > 0) st.filtro = Math.max(0, 1 - Math.abs(k) * 1.15); if (stretto > .3) st.vicolo = true; } if (Math.max(D, S) < 9 && Math.min(D, S) < .2) st.vicolo = true;
    const L = 3 + av * av / 14 + av * .4, f = raggio(g.x, y, g.z, s, c, L + g.hl); if (f < L + g.hl) { st.fronte = f - g.hl; const io = posto(g.x, g.z), p = io && lungo(Math.max(0, io.d) + Math.min(st.fronte + g.hl, 9), 0); if (p && Math.abs(giro_(p[2] - g.yaw)) > .22 && (st.porta || st.tiene)) { if (st.fronte < 6) st.vicolo = true; st.fronte = 99; } }
  }
  /** Il corridoio fra i muri per i prossimi metri: [sinistra, destra] in scarto dalla linea. Nessuna manovra può uscirne, nemmeno per scansare qualcosa. */
  const corr = { a: -9, b: 9, stretto: 0 };
  function corridoio(g, v) {
    const io = posto(g.x, g.z), av = io ? io.d : 0; let a = -9, b = 9, dA = 0, dB = 0; const fin = av + 7 + v * 1.3;
    for (let d = av - g.hl; d < fin; d += 1.5) { const p = lungo(d, 0); if (!p) break; const c = Math.cos(p[2]), s = Math.sin(p[2]), muro = q => city.solidAt(p[0] - c * q, p[1] + s * q); let q0 = 0; if (muro(0)) { q0 = [.6, -.6, 1.2, -1.2, 1.8, -1.8].find(q => !muro(q)); if (q0 === undefined) continue; }
      let l = q0, k = q0; while (l > -5 && !muro(l - .2)) l -= .2; while (k < 5 && !muro(k + .2)) k += .2; if (l > a) { a = l; dA = d; } if (k < b) { b = k; dB = d; } }
    const m = g.hw + .45, largo = b - a; corr.stretto = largo < 2 * g.hw + .8 ? Math.max(.5, Math.max(dA, dB) - av - g.hl) : 0; if (largo < 2 * m) corr.a = corr.b = (a + b) / 2; else { corr.a = a + m; corr.b = b - m; }
  }
  /** Sorpasso: appena chi è davanti va più piano, e per tutto il tempo che serve la corsia opposta è libera, senza curve, incroci o semafori in mezzo. Se arriva qualcuno prima dell'affiancamento si rientra. */
  function sorpassa(g, v, av) {
    const vt = Math.max(st.andatura || 0, st.vmax || 0, 8) * 1.55, w = via[0]?.[4] || 0; const cerca = r => cose.find(o => o.chi === r);
    const libero = (o, c, d) => { const T = (Math.max(0, d) + o.L + 9) / Math.max(2.5, Math.min(vt, v + 5) - o.v) + 1.1, tratto = T * Math.max(v, 8) + 6; if (st.luce && st.luce.d - av < tratto || curva && curva.d < tratto && curva.v < Math.max(v, 9) || st.divieto || via.at(-1)[3] - av < Math.min(tratto, PORTATA * .75)) return false;
      for (const z of cose) if (z !== o && Math.abs(z.q - c) < z.W / 2 + g.hw + .5 && z.d - av > -g.hl - 2 && (z.v < -.5 ? z.d - av < T * (v - z.v) + 18 : z.d - av < d + o.L + 14)) return false;
      for (let e = 0; e < tratto; e += 5) { const p = lungo(av + e, c); if (!p) break; if (city.solidAt(p[0], p[1]) || city.solidAt(p[0] + Math.cos(p[2]) * (g.hw + .25), p[1] - Math.sin(p[2]) * (g.hw + .25)) || city.pub && city.pub(p[0], p[1]) !== 1) return false; } return true; };
    if (sorp) { const o = cerca(sorp.chi), d = o ? o.d - av - o.L / 2 - g.hl : -99; if (!o || d < -o.L - g.hl * 2 - 2.5 || mani) { sorp = null; return; } sorp.c = o.q - (o.W / 2 + g.hw + .6); if (d > 1 && !libero(o, sorp.c, d)) { sorp = null; return; } vuole = sorp.c; return; }
    if (w < 4.6 || v < .5 || mani) return; let m = null; for (const o of cose) if (o.che === 'auto' && o.k > .8 && o.v > 1 && Math.abs(o.q) < 1.8 && o.d > av && (!m || o.d < m.d)) m = o; if (!m || m.v > vt - 1.2) return; const d = m.d - av - m.L / 2 - g.hl; if (d > 12 + v * 2) return; const c = m.q - (m.W / 2 + g.hw + .6); if (libero(m, c, d)) { sorp = { chi: m.chi, c }; vuole = c; st.sorpassi = (st.sorpassi || 0) + 1; }
  }
  let lento = 0, ora_ = 0, retro = null, provate = 0;
  /** L'ultima parola prima di un urto: dove finisce davvero l'auto nel prossimo mezzo secondo, con la rotazione che ha adesso. Se lì c'è un muro, un'auto o una persona, frena quanto serve per fermarsi prima. */
  function guardia(g, v, prova) {
    if (v < 1.2) return; const w = g.giro || 0, fin = v * .5 + .6 + v * v / (44 * forte), dd = .5; let x = g.x, z = g.z, a = g.yaw;
    for (let d = dd; d < fin; d += dd) { const t = d / v; a += w * dd / v * Math.max(0, 1 - t / 1.1); x += Math.sin(a) * dd; z += Math.cos(a) * dd; const s = Math.sin(a), c = Math.cos(a), X = x + s * g.hl, Z = z + c * g.hl, m = g.hw + .04;
      if (city.solidAt(X, Z) || city.solidAt(X - c * m, Z + s * m) || city.solidAt(X + c * m, Z - s * m)) { prova(Math.max(.2, d - .35), 0, 'Muro davanti'); return; }
      for (const o of traffico.ost) { if (o.io || Math.abs(o.x - x) > 9 || Math.abs(o.z - z) > 9 || Math.abs((o.y ?? g.y) - g.y) > 2.4 || o.ped && !o.ped.m.G.visible) continue; const ox = o.x + o.vx * t - x, oz = o.z + o.vz * t - z, k = Math.abs(Math.cos(o.yaw - a)), j = Math.sqrt(1 - k * k), al = ox * s + oz * c, la = Math.abs(ox * c - oz * s), A = o.hl * k + o.hw * j + g.hl, Q = o.hw * k + o.hl * j + g.hw + (o.ped ? .3 : .06); if (al > 0 && al < A && la < Q) { prova(Math.max(.2, d - .4), Math.max(0, (o.vx * s + o.vz * c)) * .9, o.ped ? 'Persona davanti' : 'Auto davanti'); return; } } }
  }
  /** dietro c'è posto per tornare indietro di m metri: niente muri, auto o persone */
  function dietroLibero(g, m) { const s = Math.sin(g.yaw), c = Math.cos(g.yaw); if (raggio) for (const l of [-.8, 0, .8]) if (raggio(g.x - c * l * g.hw, g.y + .75, g.z + s * l * g.hw, -s, -c, g.hl + m) < g.hl + m) return false;
    for (const o of traffico.ost) { if (o.io || Math.abs((o.y ?? g.y) - g.y) > 2.4) continue; const dx = o.x - g.x, dz = o.z - g.z, a = -(dx * s + dz * c), q = Math.abs(dx * c - dz * s); if (a > 0 && a < g.hl + m + (o.hl || .4) + 1 && q < g.hw + (o.hl || .4) * .6 + .5) return false; } return true; }
  /** g: { x, y, z, yaw, v, hw, hl, gas, freno, mano, sterzo, passo, guida }. frena in m/s²; gas (0..1) solo con una meta; mira = volante; muro e filtro = correzione vicino alle pareti. */
  function passo(g) {
    forte = g.forte || 1;
    st.frena = st.mira = st.gas = st.muro = 0; st.filtro = 1; st.vicolo = st.tiene = false; ora_ += 1 / 60; nav ||= navigatore?.(); if (!st.acceso) { st.porta = st.pausa = false; st.avviso = ''; return st; } const M = g.guida ? g.meta : null; if (M && (!metaT || Math.hypot(M.x - metaT.x, M.z - metaT.z) > 1)) { st.pausa = false; metaT = { x: M.x, z: M.z }; } else if (!M) metaT = null; if (g.freno || g.mano) st.pausa = true; else if (g.gas) st.pausa = false; st.resta = g.guida?.resta || 0; if (n++ % 5 === 0) guarda(g); else if (fatto) { const d = Math.hypot(g.x - fatto.x, g.z - fatto.z); if (st.luce) st.luce.dd = st.luce.d - d; }
    const v = g.v; let serve = 0, chi = '', dove = 0; const prova = (d, w, nome) => { if (v <= w) return; const a = (v * v - w * w) / (2 * Math.max(.6, d)); if (a > serve) { serve = a; chi = nome; dove = d; } };
    const io = posto(g.x, g.z), mio = io ? io.q : 0, av = io ? io.d : 0;
    // ostacoli fermi o quasi sulla corsia: di quanto spostarsi, dal lato più vicino che è libero
    vuole = 0; for (const o of cose) { const largo = o.W / 2 * Math.abs(o.k) + o.L / 2 * Math.sqrt(Math.max(0, 1 - o.k * o.k)), d = o.d - av - g.hl - 1; if (o.v > 4 || o.v < -1 || d < -g.hl * 2 - 2 || d > Math.max(24, v * 2.6)) continue; const giu = largo + g.hw + (o.che === 'persona' ? .9 : .4 - .28 * Math.min(1, piantato / 4)); if (Math.abs(o.q - vuole) >= giu) continue;
      const prova_ = c => { for (const e of [0, 6]) { const p = lungo(o.d + e, c); if (!p || city.solidAt(p[0], p[1]) || city.solidAt(p[0] + Math.cos(p[2]) * g.hw, p[1] - Math.sin(p[2]) * g.hw) || city.solidAt(p[0] - Math.cos(p[2]) * g.hw, p[1] + Math.sin(p[2]) * g.hw) || city.pub && city.pub(p[0], p[1]) !== 1) return false; } return !cose.some(z => z !== o && (Math.abs(z.q - c) < z.W / 2 + g.hw + (piantato > 2 ? .1 : .3) && (z.v < -1 && z.d - o.d < 14 + (v - z.v) * 2.2 || Math.abs(z.d - o.d) < 5))); };
      const L = [o.q + giu, o.q - giu].sort((a, b) => Math.abs(a) - Math.abs(b)), c = L.find(c => c > corr.a - .05 && c < corr.b + .05 && prova_(c)); if (c !== undefined) vuole = c; }
    sorpassa(g, v, av); if (n % 5 === 1) corridoio(g, v); vuole = cl(vuole, corr.a, corr.b); st.vuole = vuole; st.corr = corr;
    st.scarto += cl(vuole - st.scarto, -3.6 / 60, 3.6 / 60);
    // volante: solo a mani ferme, e mai oltre una svolta
    mani = Math.abs(g.sterzo || 0) > .05 || g.mano ? .45 : Math.max(0, mani - 1 / 60); const puo = io && !mani && (retro || v > (st.porta ? .2 : 2.5)) && Math.abs(mio) < 4.5 && via.length > 2; forza += ((puo ? 1 : 0) - forza) * (puo ? .06 : .4);
    if (puo) { const Ld = st.porta ? cl(v * .5 + 3, 5, 26) : cl(v * .55 + 4, 7, 34), p = lungo(av + Ld, st.scarto); if (p) { const dx = p[0] - g.x, dz = p[1] - g.z, s = Math.sin(g.yaw), c = Math.cos(g.yaw), a = dx * s + dz * c, q = -dx * c + dz * s; if (a > 2) { st.mira = -Math.atan(2 * (g.passo || 2.5) * q / (a * a + q * q)) * forza; st.tiene = true; } } }
    st.davanti = null; for (const o of cose) { const lungo_ = o.L / 2 * Math.abs(o.k) + o.W / 2 * Math.sqrt(Math.max(0, 1 - o.k * o.k)), largo = o.W / 2 * Math.abs(o.k) + o.L / 2 * Math.sqrt(Math.max(0, 1 - o.k * o.k)), d = o.d - av - lungo_ - g.hl; o.capo = false; o.gap = d; o.largo = largo; const manca = st.scarto - mio, via_ = mio + Math.sign(manca) * Math.min(Math.abs(manca), (Math.max(0, d) + 1) ** 2 / (3 * Math.max(5.5, v * v / 5)));   /* quanto ci si può davvero spostare prima di arrivarci */ if (d < -.5 || Math.abs(o.q - via_) > largo + g.hw + (o.che === 'persona' ? .5 : .1)) continue; if (sorp && o.chi === sorp.chi && d > .8 && Math.abs(st.scarto - sorp.c) > .3) { if (d > 2.5) continue; } if (!st.davanti || d < st.davanti.d) st.davanti = { d, o }; } st.sorpassa = !!sorp;
    if (st.davanti) { const { d, o } = st.davanti; o.capo = true; prova(d - (o.v < .4 && Math.abs(vuole - mio) > .25 ? 3.6 : 2) - Math.max(0, o.v) * .5, Math.max(0, o.v), o.che === 'persona' ? 'Persona davanti' : o.che === 'sosta' ? 'Ostacolo davanti' : 'Auto davanti'); }
    const L = st.luce, passa = st.porta || v < 9 ? incrocia(g, av) : 0; if (L) { L.stato = L.tipo === 'stop' ? 2 : L.tipo === 'precedenza' ? (passa ? 2 : 0) : traffico.luce(L.s.G, L.s.f);
      if (L.tipo === 'stop') { const d = (L.dd ?? L.d) - g.hl - .6; sosta = v < .35 && d < 3.5 ? sosta + 1 / 60 : 0; if (sosta > 1 && !passa || d < -.5 && d > -3) { L.s.fatto = ora_; st.luce = null; sosta = 0; } } const d = (L.dd ?? L.d) - g.hl - .6; if (d > -.5 && (L.stato === 2 || L.stato === 1 && v * v / (2 * Math.max(.5, d)) < 7)) prova(d, 0, L.tipo === 'stop' ? 'Stop' : L.tipo === 'precedenza' ? 'Dai la precedenza' : 'Semaforo rosso'); }
    if (st.porta && passa && !(st.luce && st.luce.tipo !== 'precedenza')) prova(passa, 0, 'Dai la precedenza');
    guardia(g, v, prova); pareti(g); if (corr.stretto) prova(corr.stretto, 3.5, 'Passaggio stretto'); if (st.vicolo) prova(4, 4.5, 'Passaggio stretto'); if (st.fronte < 90 && !(curva && st.porta && curva.d < st.fronte)) prova(st.fronte - 1, 0, 'Muro davanti');
    if (st.porta) { const fine = st.resta - 4; if (fine < 60) prova(Math.max(.3, fine), 0, 'Arrivo'); }
    if (curva) prova(curva.d, curva.v, 'Curva');
    st.limite = curva ? curva.v : 99; st.grave = serve > 9 * forte && v > 4; st.avviso = serve > 2.6 && v > 3 ? chi : ''; st.dove = dove;
    // carattere: chi va piano e non si lascia passare si prende un colpetto di clacson
    { const o = st.davanti?.o; lento = st.va && o?.che === 'auto' && !sorp && st.davanti.d < 6 + v * .8 && o.v < (st.andatura || 9) * .8 && !(st.luce && st.luce.d < 14 && st.luce.stato) ? lento + 1 / 60 : 0; if (lento > 2.2) { lento = -7; st.suona = true; } }
    // contromano e divieti: il primo secondo si oppone, poi se si insiste è una scelta di chi guida
    const vieta = st.contro ? 'Contromano' : st.divieto && st.divieto.d < 4 + v * v / 12 ? st.divieto.che : ''; if (vieta) { rifiuto = 1; if (g.gas && v < 9) forzato += 1 / 60; if (forzato < 1.1) { prova(Math.max(1, st.contro ? 3 : st.divieto.d - g.hl), 0, vieta); if (!st.avviso) st.avviso = vieta; } } else if ((rifiuto -= 1 / 60) < 0) forzato = 0; const no = vieta && forzato < 1.1;
    st.segue = false; const urta = no && v > .5 || st.davanti && serve > 9 * forte && chi !== 'Curva' && chi !== 'Stop' && chi !== 'Semaforo rosso' && Math.abs(vuole - st.scarto) < .2 && Math.abs(g.sterzo || 0) < .05; if ((!g.gas || urta) && !g.mano && v > .6 && serve > 1.2) { st.frena = Math.min(20, serve * 1.08); st.segue = true; }
    // con una meta porta lui: accelera con calma fino al limite, si ferma dove deve, riparte da solo
    st.va = st.porta && !st.pausa && !g.freno && !g.mano; if (st.va) { guidava = true; const vt = Math.min((st.andatura || st.vmax) * (sorp ? 1.55 : 1.28), curva ? Math.max(curva.v, Math.sqrt(curva.v ** 2 + 2 * 4.2 * curva.d)) : 99), segui_ = st.davanti && st.davanti.d < 2.5 + v * .75 ? Math.max(0, st.davanti.o.v) : 99; if (!g.gas) { if (serve < .9 && v < Math.min(vt, segui_ + .3) && !(st.davanti && st.davanti.d < 3)) st.gas = cl((Math.min(vt, segui_) - v) * .6, .1, 1); else if (v > vt + 1.2) st.frena = Math.max(st.frena, Math.min(3.5, (v - vt) * .9)); if (v < 1 && serve > .4) st.frena = Math.max(st.frena, 4); } }
    // s'è infilato troppo stretto: con una meta torna indietro di tre metri, girando il muso verso lo spazio libero, e riprova. Tre tentativi, poi chiede a chi guida
    if (retro) { retro.t += 1 / 60; const fatti = Math.hypot(g.x - retro.x, g.z - retro.z); if (!st.va || g.gas || Math.abs(g.sterzo || 0) > .05 || fatti > 3.2 || retro.t > 4 || !dietroLibero(g, .7)) retro = null; else { st.gas = -1; st.frena = 0; st.mira = -st.mira; st.tiene = true; st.avviso = 'Torno indietro e riprovo'; st.grave = false; return st; } }
    if (st.resta > 0 && Math.abs(st.resta - (st.resta0 ?? 0)) > 15) { st.resta0 = st.resta; provate = 0; }
    const attende = st.luce && st.luce.d < 12 && st.luce.stato || passa; if (st.va && Math.abs(v) < .4 && !attende && piantato > 2.4 && piantato % 2.4 < 1 / 50 && provate < 3 && dietroLibero(g, 3)) { provate++; retro = { x: g.x, z: g.z, t: 0 }; }
    if (st.va && v < .4 && !attende && (st.davanti && st.davanti.o.v < .5 || st.gas > .05)) { piantato += 1 / 60; if (piantato > 7) st.avviso = 'Strada occupata: suona o guida tu'; } else if (v > 1.5) piantato = Math.max(0, piantato - 1 / 90);
    if (st.va) { /* porta lui */ } else if (guidava && !g.guida) { if (g.gas || g.freno || v < .4) guidava = false; else { st.frena = Math.max(st.frena, 3.5); st.avviso ||= 'Arrivo'; } } else if (!st.porta && !st.pausa && g.guida && v < .4 && !g.gas) st.avviso = 'Mettiti sulla via: poi ti porto io';
    return st;
  }
  return { st, passo, segni };
}

const COL = { auto: '#c9d2da', sosta: '#77818b', persona: '#f2c14e', capo: '#ff9b45', grave: '#ff5a4d' };
/** Il quadro: la strada vista da dietro, come sullo schermo di un'elettrica. Disegno piatto, niente bagliori. */
export function quadroAdas(canvas) {
  const c = canvas.getContext('2d'); let ultimo = 0;
  return function disegna(st, g, ora) {
    if (ora - ultimo < .066) return; ultimo = ora; const dpr = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight; if (!W) return; if (canvas.width !== W * dpr | 0) { canvas.width = W * dpr | 0; canvas.height = H * dpr | 0; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    // prospettiva semplice: d metri avanti, q metri a destra
    const E = W / 176, oriz = H * .2, base = H * .86, F = 9, pt = (d, q) => { const k = F / (F + Math.max(-F * .55, d)); return [W / 2 + q * k * W * .105, oriz + (base - oriz) * k, k]; };
    const s = Math.sin(g.yaw), co = Math.cos(g.yaw), loc = (x, z) => { const dx = x - g.x, dz = z - g.z; return [dx * s + dz * co, -dx * co + dz * s]; };
    // la via
    const V = st.via.map(p => [...loc(p[0], p[1]), p[2]]).filter(p => p[0] > -4); if (V.length > 1) { const bordo = m => V.map(([d, q]) => pt(d, q + m)); const A = bordo(-2.1), B = bordo(2.1); c.beginPath(); A.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); B.reverse().forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fillStyle = st.segue ? 'rgba(90,150,235,.42)' : 'rgba(160,175,190,.2)'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(235,240,245,.7)'; for (const L of [A, B]) { c.beginPath(); L.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } }
    // corsia: tratteggio a sinistra e, con una meta, la linea che si sta seguendo
    if (V.length > 1) { c.save(); c.setLineDash([7 * E, 6 * E]); c.lineWidth = 1.4 * E; c.strokeStyle = 'rgba(235,240,245,.45)'; c.beginPath(); V.forEach(([d, q], i) => { const p = pt(d, q); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); if (!st.porta) c.stroke(); c.restore(); if (st.porta) { c.lineWidth = 3.4 * E; c.lineCap = 'round'; c.strokeStyle = st.va ? '#5fa0ff' : '#8d99a6'; c.stroke(); } }
    // veicoli e persone, dal più lontano
    const via0 = st.via, dritto = o => { let p = via0[0]; for (const q of via0) if (q[3] <= o.d) p = q; if (!p) return [o.d, o.q]; const e = o.d - p[3], x = p[0] + Math.sin(p[2]) * e - Math.cos(p[2]) * o.q, z = p[1] + Math.cos(p[2]) * e + Math.sin(p[2]) * o.q; return loc(x, z); };
    for (const o of [...st.cose].sort((a, b) => b.d - a.d)) { const [d, q] = dritto(o); if (d < -5 || d > 70) continue; const [x, y, k] = pt(d, q); if (x < -20 || x > W + 20) continue; c.fillStyle = o.capo ? st.grave ? COL.grave : COL.capo : COL[o.che]; c.globalAlpha = cl(1.25 - d / 70, .3, 1);
      if (o.che === 'persona') { const h = 1.7 * k * W * .105; c.beginPath(); c.arc(x, y - h * .85, h * .16, 0, 7); c.fill(); c.fillRect(x - h * .14, y - h * .68, h * .28, h * .68); }
      else { const w = (Math.abs(Math.cos(o.a)) * o.W + Math.abs(Math.sin(o.a)) * o.L) * k * W * .105, h = 1.4 * k * W * .105; c.beginPath(); c.roundRect(x - w / 2, y - h * .62, w, h * .62, h * .12); c.fill(); c.beginPath(); c.moveTo(x - w * .42, y - h * .6); c.lineTo(x - w * .3, y - h); c.lineTo(x + w * .3, y - h); c.lineTo(x + w * .42, y - h * .6); c.fill(); } c.globalAlpha = 1; }
    // semaforo o stop
    const L = st.luce; if (L && L.d < 70) { c.save(); c.translate(W, 0); c.scale(E, E); const x = -17, y = 8; if (L.tipo === 'precedenza') { c.beginPath(); c.moveTo(x - 11, y + 3); c.lineTo(x + 11, y + 3); c.lineTo(x, y + 22); c.closePath(); c.fillStyle = '#f4f4f0'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = '#c8322b'; c.stroke(); } else if (L.tipo === 'stop') { c.fillStyle = '#c8322b'; c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(x + 11 * Math.cos((i + .5) * Math.PI / 4), y + 13 + 11 * Math.sin((i + .5) * Math.PI / 4)); c.fill(); } else { c.fillStyle = 'rgba(10,12,15,.85)'; c.beginPath(); c.roundRect(x - 8, y - 2, 16, 42, 5); c.fill(); ['#3a1513', '#3b2f10', '#12331c'].forEach((spento, i) => { const on = [2, 1, 0][i] === L.stato || L.stato === 3 && i === 1; c.fillStyle = on ? ['#ff5a4d', '#ffc23c', '#4fd07a'][i] : spento; c.beginPath(); c.arc(x, y + 6 + i * 13, 5, 0, 7); c.fill(); }); } c.fillStyle = 'rgba(245,241,234,.9)'; c.font = '600 10px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(Math.max(0, Math.round(L.dd ?? L.d)) + ' m', x - 1, y + (L.tipo === 'semaforo' ? 43 : 28)); c.restore(); }
    // cartelli: limite, senso vietato
    c.save(); c.scale(E, E); { const x = 17, y = 19; if (st.contro || st.divieto) { c.fillStyle = '#c8322b'; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); c.fillStyle = '#f4f4f0'; c.fillRect(x - 8, y - 2.4, 16, 4.8); } else if (st.vmax) { c.fillStyle = '#f4f4f0'; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = '#c8322b'; c.stroke(); c.fillStyle = '#16181b'; c.font = '600 11px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(Math.round(st.vmax * 3.6), x, y + .5); }
      if (st.davanti && st.davanti.d < 60) { c.fillStyle = 'rgba(245,241,234,.9)'; c.font = '600 10px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(Math.max(0, Math.round(st.davanti.d)) + ' m', 7, 35); } } c.restore();
    // pareti vicine
    if (st.luceLati) for (const l of [0, 1]) { const d = st.luceLati[l]; if (d > .5) continue; const x = W / 2 + (l ? 1 : -1) * W * .15; c.strokeStyle = d < .2 ? COL.grave : COL.capo; c.lineWidth = 3; c.beginPath(); c.moveTo(x, base + 6); c.lineTo(x, base - H * .16); c.stroke(); }
    // la Saetta
    { const [x, y] = pt(0, 0), w = W * .2, h = w * .62; c.fillStyle = '#e6a91a'; if (g.due) { c.beginPath(); c.roundRect(x - w * .09, y - h * .5, w * .18, h * .62, 4); c.fill(); c.fillStyle = '#23282e'; c.beginPath(); c.roundRect(x - w * .2, y - h * .86, w * .4, h * .5, 6); c.fill(); c.beginPath(); c.arc(x, y - h * 1.02, w * .1, 0, 7); c.fill(); c.fillStyle = st.segue || g.freno ? '#ff4538' : '#7a1e18'; c.fillRect(x - w * .07, y - h * .34, w * .14, h * .12); return; } c.beginPath(); c.roundRect(x - w / 2, y - h * .5, w, h * .62, 5); c.fill(); c.fillStyle = '#23282e'; c.beginPath(); c.moveTo(x - w * .36, y - h * .48); c.lineTo(x - w * .24, y - h * .82); c.lineTo(x + w * .24, y - h * .82); c.lineTo(x + w * .36, y - h * .48); c.fill(); c.fillStyle = st.segue || g.freno ? '#ff4538' : '#7a1e18'; c.fillRect(x - w * .44, y - h * .3, w * .22, h * .13); c.fillRect(x + w * .22, y - h * .3, w * .22, h * .13); }
  };
}
