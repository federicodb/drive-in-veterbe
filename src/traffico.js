// Traffico: ogni auto ha un tragitto davanti a sé (almeno 60 m), lo segue in curva a velocità credibile, tiene la distanza, dà la precedenza,
// rispetta semafori, sensi unici, aree pedonali e ZTL. Le vie da cui non si potrebbe più uscire non fanno parte della rete: nessuna auto resta ferma in fondo a una strada.
import { H } from './city.js';
import { VISTA } from './merge.js';
import { STYLES, trafficoPick } from './vehicles.js';
import { zona, ztlAttiva, ztlOrario, traffico, tipoGiorno } from './ztl.js';
import { calendario } from './stagioni.js';
import { luceDi } from './incroci.js';
import { tocca } from './urti.js';

const cl = (x, a, b) => x < a ? a : x > b ? b : x, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const GRADO = { primary: 5, trunk: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 2, living_street: 1, service: 1 }, PESO = [0, .35, 1, 2.6, 4.2, 5], VEL = [0, 5.5, 9, 11, 12.6, 13.2];
const grado = r => GRADO[r.kind.replace('_link', '')] || 1;

export function creaTraffico(city, mobile, fleet, fisica = null) {
  // ---- rete: tratti orientati
  const ogni = (r, f) => r.p.slice(1).every((_, i) => f(i)), stretta = r => { let n = 0; r.p.slice(1).forEach((q, i) => { if (Math.abs(city.libera(r, i, .5, 1) - city.libera(r, i, .5, 2)) < 1.9) n += Math.hypot(q[0] - r.p[i][0], q[1] - r.p[i][1]); }); return n > 12; };
  const vie = city.roads.filter(r => r.car && zona(r) !== 2 && r.p.length >= 2 && r.w >= (r.oneway ? 3 : 4.8) && (!city.passa || ogni(r, i => !city.passa(r, i)) && (r.oneway || !stretta(r))));
  const chiave = p => Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4), E = [], da = new Map(), bracci = new Map();
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const r of city.roads) for (const p of r.p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  for (const r of vie) for (let i = 0; i + 1 < r.p.length; i++) for (const d of [1, -1]) {
    if (r.oneway && Math.sign(r.oneway) !== d) continue; const a = r.p[d > 0 ? i : i + 1], b = r.p[d > 0 ? i + 1 : i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .02) continue;
    const e = { n: E.length, r, i, d, L, a, b, ka: chiave(a), kb: chiave(b), ux: (b[0] - a[0]) / L, uz: (b[1] - a[1]) / L, g: grado(r), z: zona(r), out: [], sem: null, meta: null }; e.v = VEL[e.g] * (r.w < 3.6 ? .62 : r.w < 4.8 ? .8 : 1); e.ang = Math.atan2(e.ux, e.uz); E.push(e);
    (da.get(e.ka) || da.set(e.ka, []).get(e.ka)).push(e); for (const [k, o] of [[e.ka, e.kb], [e.kb, e.ka]]) (bracci.get(k) || bracci.set(k, new Set()).get(k)).add(o);
  }
  const prima = E.map(() => []); for (const e of E) for (const o of da.get(e.kb) || []) if (e.ux * o.ux + e.uz * o.uz > -.85) { e.out.push(o); prima[o.n].push(e); }
  const orlo = e => Math.min(e.b[0] - x0, x1 - e.b[0], e.b[1] - z0, z1 - e.b[1]) < 12 && (da.get(e.kb) || []).every(o => o.kb === e.ka);
  /** Tratti da cui si può proseguire per sempre (o, con uscite, fino al margine della carta). */
  function vivi(ztl, uscite) {
    const V = new Uint8Array(E.length), n = new Int32Array(E.length), Q = []; for (const e of E) V[e.n] = ztl && e.z === 1 ? 0 : 1;
    for (const e of E) { n[e.n] = e.out.reduce((s, o) => s + V[o.n], 0); if (V[e.n] && !n[e.n] && !(uscite && orlo(e))) { V[e.n] = 0; Q.push(e); } }
    while (Q.length) { const e = Q.pop(); for (const p of prima[e.n]) if (V[p.n] && !--n[p.n] && !(uscite && orlo(p))) { V[p.n] = 0; Q.push(p); } } return V;
  }
  const RETE = [0, 1].map(z => ({ dentro: vivi(z, false), tutto: vivi(z, true) }));
  { let F = E.filter(orlo); for (const e of F) e.meta = e; while (F.length) { const G = []; for (const e of F) for (const p of prima[e.n]) if (!p.meta) { p.meta = e.meta; G.push(p); } F = G; } }

  // ---- semafori della carta: a ogni palo la sua corsia, a ogni incrocio due fasi che si alternano
  const semafori = city.carta?.arredi?.traffic_signals || []; let orologio = 0, oraLuci = 12;
  { const per = new Map(); for (const e of E) { let m = per.get(e.r); if (!m) per.set(e.r, m = new Map()); m.set(e.i * 2 + (e.d > 0 ? 1 : 0), e); }
    for (const G of city.incroci || []) for (const b of G.bracci) { const e = per.get(b.e.r)?.get(b.e.i * 2 + (b.e.d > 0 ? 1 : 0)); if (e) e.sem = { t: b.t, G, f: b.fase }; }
    // stop e precedenza: la linea d'arresto è sul suo tratto; da lì all'incrocio si cede a tutti
    for (const [x, z, a, , , stop, mio] of city.carta?.arredi?.arresto || []) { if (mio) continue; const ux = Math.sin(a), uz = Math.cos(a); let m = null, md = 4; for (const e of E) { if (e.ux * ux + e.uz * uz < .9) continue; const t = cl((x - e.a[0]) * e.ux + (z - e.a[1]) * e.uz, 0, e.L), D = Math.hypot(x - e.a[0] - e.ux * t, z - e.a[1] - e.uz * t); if (D < md) { md = D; m = { e, t }; } }
      if (!m) continue; m.e.arr = { t: m.t, stop: !!stop }; let e = m.e, d = e.L - m.t; for (let k = 0; k < 8; k++) { e.cede = true; if (bracci.get(e.kb).size > 2 || d > 30) break; const o = e.out.filter(o => o.r === e.r || e.out.length === 1)[0]; if (!o) break; e = o; d += o.L; } } }
  city.fasi = semafori.map(q => ({ G: q[5], f: q[4].fase }));
  const luce = (G, f) => G.pl ? G.pl.chiuso || G.pl.k > .25 ? 2 : 0 : luceDi(G, f, orologio, oraLuci);
  city.luceSemaforo = i => { const s = city.fasi[i]; return luce(s.G, s.f); };

  // ---- chi guarda
  const st = { ox: 0, oz: 0, fx: 0, fz: 1, apre: -1, vista: null }, LONTANO = mobile ? 100 : 200;
  const inVista = (x, z) => { const a = x - st.ox, b = z - st.oz, d = Math.hypot(a, b); if (d > LONTANO) return false; if (d < 10) return true; if (a * st.fx + b * st.fz < st.apre * d - 5) return false; return !st.vista || st.vista.basso(x, z); };

  // ---- tragitto: spezzata a passo fine, con gli angoli raccordati
  const pt = (e, t) => { const f = t / e.L, tr = e.d > 0 ? f : 1 - f, o = (city.libera ? city.libera(e.r, e.i, tr, e.d > 0 ? 1 : 2) : 0) * e.d; return [e.a[0] + e.ux * t - e.uz * o, e.a[1] + e.uz * t + e.ux * o]; };
  function taglia(c, da_, a_) { // c: [[x,z,e]…] accorciata di da_ in testa e a_ in coda
    const via = (l, q) => { while (q > 0 && l.length > 1) { const d = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]); if (d <= q) { l.shift(); q -= d; } else { l[0] = [l[0][0] + (l[1][0] - l[0][0]) * q / d, l[0][1] + (l[1][1] - l[0][1]) * q / d, l[0][2]]; q = 0; } } };
    via(c, da_); c.reverse(); via(c, a_); c.reverse(); return c;
  }
  function traccia(c) {
    const cat = [], giunti = []; let cor = null;
    c.via.forEach((e, j) => {
      const p = c.via[j - 1], stacco = !p || Math.abs(wrap(e.ang - p.ang)) > .32 || p.r !== e.r; if (stacco) cat.push(cor = []); const n = Math.max(1, Math.ceil(e.L / 2));
      for (let q = stacco ? 0 : 1; q <= n; q++) { const [x, z] = pt(e, e.L * q / n); cor.push([x, z, j]); }
      if (p) giunti.push({ k: e.ka, e: p, o: e, j });
    });
    const lung = cat.map(l => { let s = 0; for (let i = 1; i < l.length; i++) s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; }), P = [];
    const stac = cat.map((l, i) => { if (!i) return 0; const A = cat[i - 1], a = c.via[A[A.length - 1][2]], b = c.via[l[0][2]], g = Math.abs(wrap(b.ang - a.ang)), salto = Math.hypot(l[0][0] - A[A.length - 1][0], l[0][1] - A[A.length - 1][1]); return cl(1.2 + salto * .8 + 3.2 * Math.sin(g / 2), 1.2, 7); });
    cat.forEach((l, i) => {
      const fine = taglia(l.slice(), Math.min(stac[i], lung[i] * .46), i + 1 < cat.length ? Math.min(stac[i + 1], lung[i] * .46) : 0);
      if (P.length) { // raccordo quadratico fra le due direzioni
        const a = P[P.length - 1], b = fine[0], ea = c.via[a[2]], eb = c.via[b[2]], cr = ea.ux * eb.uz - ea.uz * eb.ux; let qx = (a[0] + b[0]) / 2, qz = (a[1] + b[1]) / 2;
        if (Math.abs(cr) > .22) { const t = ((b[0] - a[0]) * eb.uz - (b[1] - a[1]) * eb.ux) / cr, X = a[0] + ea.ux * t, Z = a[1] + ea.uz * t; if (t > 0 && (b[0] - X) * eb.ux + (b[1] - Z) * eb.uz > 0) { qx = X; qz = Z; } }
        const D = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(D)); for (let k = 1; k < n; k++) { const t = k / n, u = 1 - t; P.push([a[0] * u * u + 2 * qx * u * t + b[0] * t * t, a[1] * u * u + 2 * qz * u * t + b[1] * t * t, t < .5 ? a[2] : b[2]]); }
      }
      for (const q of fine) { const u = P[P.length - 1]; if (!u || Math.hypot(q[0] - u[0], q[1] - u[1]) > .25) P.push(q); }
    });
    if (c.fine) { const e = c.via[c.via.length - 1], u = P[P.length - 1]; for (let k = 1; k <= 40; k++) P.push([u[0] + e.ux * k * 4, u[1] + e.uz * k * 4, u[2]]); }
    const n = P.length, S = new Float32Array(n), V = new Float32Array(n); for (let i = 1; i < n; i++) S[i] = S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    for (let i = 0; i < n; i++) { // velocità di curva: accelerazione laterale di chi guida in città
      let a = i, b = i; while (a > 0 && S[i] - S[a] < 3) a--; while (b < n - 1 && S[b] - S[i] < 3) b++; const p = P[a], q = P[i], r = P[b], g = Math.abs(wrap(Math.atan2(r[0] - q[0], r[1] - q[1]) - Math.atan2(q[0] - p[0], q[1] - p[1]))), R = (S[b] - S[a]) / 2 / Math.max(g, 1e-3);
      V[i] = Math.min(c.via[q[2]].v * c.fretta, Math.max(2.4, Math.sqrt(2.1 * R)));
    }
    for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 1.5 * (S[i + 1] - S[i])));
    c.P = P; c.S = S; c.V = V; c.q = 0;
    const vicino = (x, z, j0, j1) => { let b = 0, bd = 1e9; for (let i = 0; i < n; i++) { if (P[i][2] < j0 || P[i][2] > j1) continue; const d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (d < bd) { bd = d; b = i; } } return S[b]; };
    c.incroci = giunti.filter(g => bracci.get(g.k).size > 2).map(g => ({ k: g.k, e: g.e, o: g.o, s: vicino(g.o.a[0], g.o.a[1], g.j - 1, g.j), gira: wrap(g.o.ang - g.e.ang) }));
    c.rossi = []; c.via.forEach((e, j) => { if (e.sem) c.rossi.push({ s: vicino(e.a[0] + e.ux * e.sem.t, e.a[1] + e.uz * e.sem.t, j, j), n: e.n, ...e.sem }); });
    c.arresti = []; c.via.forEach((e, j) => { if (e.arr) c.arresti.push({ s: vicino(e.a[0] + e.ux * e.arr.t, e.a[1] + e.uz * e.arr.t, j, j), n: e.n, stop: e.arr.stop }); });
  }
  const O = [0, 0]; function in_(c, s, out = O) { const { P, S } = c, n = P.length; if (s <= 0 || s >= S[n - 1]) { const a = s <= 0 ? 0 : n - 2, t = (s - S[a]) / (S[a + 1] - S[a] || 1); out[0] = P[a][0] + (P[a + 1][0] - P[a][0]) * t; out[1] = P[a][1] + (P[a + 1][1] - P[a][1]) * t; c.q = a; return out; }
    let q = Math.min(c.q, n - 2); while (q > 0 && S[q] > s) q--; while (q < n - 2 && S[q + 1] < s) q++; c.q = q; const t = (s - S[q]) / (S[q + 1] - S[q] || 1); out[0] = P[q][0] + (P[q + 1][0] - P[q][0]) * t; out[1] = P[q][1] + (P[q + 1][1] - P[q][1]) * t; return out; }

  let px = 0, pz = 0, ztl = 0; const lontana = e => !e.meta || Math.hypot(e.meta.b[0] - px, e.meta.b[1] - pz) > LONTANO + 60;
  const buono = (o, e) => { const R = RETE[ztl]; if (R.dentro[o.n] || R.tutto[o.n] && lontana(o)) return true; return ztl && o.z === 1 && e?.z === 1 && RETE[0].tutto[o.n]; };   // chi è già dentro quando i varchi si accendono, esce
  /** Circa uno su dieci non rispetta un segnale: si decide una volta per ogni auto e ogni segnale (quota data da chi ci vive). Gli autobus lo rispettano sempre. */
  const indisciplinato = (c, n) => { if (c.serv) return false; let v = c.multe.get(n); if (v === undefined) { if (c.multe.size > 24) { c.multe.clear(); c.fatti.clear(); } c.multe.set(n, v = Math.random() < .1); } return v; };
  /** col rosso passa solo se non arriva nessuno, nemmeno chi gioca */
  const sgombro = (c, x, z) => !ost.some(o => o.c !== c && (o.vx * o.vx + o.vz * o.vz > 1 || o.io) && Math.hypot(o.x - x, o.z - z) < 30 && Math.abs(Math.sin(o.yaw) * Math.sin(c.v.yaw) + Math.cos(o.yaw) * Math.cos(c.v.yaw)) < .75);
  const lungo = c => c.S_.L > 7;   // gli autobus stanno sulle vie larghe finché ce n'è una
  function scegli(e, c) {
    let l = e.out.filter(o => buono(o, e)); if (!l.length) l = e.out.filter(o => RETE[ztl].tutto[o.n]); if (!l.length) return null; if (c && lungo(c)) { const h = l.filter(o => o.r.w >= 5.4 && o.g >= 2); if (h.length) l = h; } if (c && c.v.style === 'apecar') { const h = l.filter(o => !city.inCentro?.(...o.b)); if (h.length) l = h; }   /* le Apecar girano solo fuori dal centro */ 
    const w = l.map(o => PESO[o.g] * (.35 + (1 + e.ux * o.ux + e.uz * o.uz) / 2) * (o.r === e.r || o.r.n && o.r.n === e.r.n ? 1.8 : 1) * (ztl && e.z === 1 && o.z !== 1 ? 8 : 1)); let t = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((t -= w[i]) <= 0) return l[i]; return l[l.length - 1];
  }
  function allunga(c) {
    if (c.fine || c.P && c.S[c.S.length - 1] - c.s > 62) return; let L = 0; const qui = c.P ? (in_(c, c.s), [...O]) : null, j0 = c.P ? c.P[c.q][2] : 0; for (let j = j0; j < c.via.length; j++) L += c.via[j].L;
    while (L < 105) { const o = c.linea ? c.linea[c.li++] : scegli(c.via[c.via.length - 1], c); if (!o) { c.fine = true; break; } c.via.push(o); L += o.L; }
    if (c.P) { let j = j0, d = 0; while (j > 0 && d < 16) d += c.via[--j].L; c.via.splice(0, j); }
    traccia(c); if (qui) riaggancia(c, qui[0], qui[1]);
  }
  function riaggancia(c, x, z) { let b = 0, bd = 1e9; for (let i = 0; i + 1 < c.P.length; i++) { const p = c.P[i], q = c.P[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], l = dx * dx + dz * dz || 1, t = cl(((x - p[0]) * dx + (z - p[1]) * dz) / l, 0, 1), d = Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z); if (d < bd - 1e-3) { bd = d; b = c.S[i] + t * Math.sqrt(l); } } c.s = b; return bd; }

  // ---- incroci: chi si impegna, chi arriva da via più importante o dalla rotatoria passa prima
  const nodi = new Map(), scontro = (a, b) => { // a, b: { e: tratto d'arrivo, o: tratto d'uscita, gira }
    if (a.e.ka === b.e.ka) return false; if (a.o.kb === b.o.kb) return true; if (a.gira < -.6 || b.gira < -.6) return false;
    return !(a.gira < .6 && b.gira < .6 && Math.abs(wrap(a.e.ang - b.e.ang)) > 2.4); };
  const nodo = k => nodi.get(k) || nodi.set(k, new Map()).get(k), rango = e => e.r.roundabout ? 9 : e.cede ? 0 : e.g,
    daDestra = (io, tu) => tu.ux * io.uz - tu.uz * io.ux > .5;     // a parità di via passa chi viene da destra
  const lascia = c => { for (const k of c.presi) nodi.get(k)?.delete(c); c.presi.clear(); };

  const auto = [], N = mobile ? 30 : 88, R = mobile ? 145 : 250;
  for (let i = 0; i < N; i++) { const v = fleet.add({ ...trafficoPick(i), x: 0, y: -99, z: 0, yaw: 0, pitch: 0, rot: 0, hidden: true }); auto.push({ v, id: i, s: 0, sp: 0, via: null, fretta: .86 + Math.random() * .28, presi: new Set(), multe: new Map(), fatti: new Set(), S_: STYLES[v.style] }); }
  // autobus di linea: tre mezzi e tre pulmini fuori conto, che seguono un tragitto dato e si fermano alle paline (trasporti.js)
  if (STYLES.autobus) for (let i = 0; i < 6; i++) { const style = i < 3 || !STYLES.pulmino ? 'autobus' : 'pulmino', v = fleet.add({ style, color: 0xe8e8e2, x: 0, y: -99, z: 0, yaw: 0, pitch: 0, rot: 0, hidden: true }); auto.push({ v, id: 1000 + i, serv: true, corto: style === 'pulmino', s: 0, sp: 0, via: null, fretta: .92, presi: new Set(), multe: new Map(), fatti: new Set(), S_: STYLES[style] }); }
  const togli = c => { c.indietro = c.aspetta = c.stallo = 0; c.vecchio = false; c.sveglia = 0; c.linea = null; c.passeggero = c.aperte = false; lascia(c); c.via = c.P = null; c.v.hidden = true; c.fermo = 0; c.capo = null; c.rotta = 0; c.urto = null; };

  let bx = 1e9, bz = 1e9, bk = -1, vicini = [], cum = [];
  /** Due ruote in giro: d'inverno molte meno, e gli scooter soprattutto quando si va e si torna da scuola e ufficio (indicazione di chi vive a Viterbo; quote STIMATE). */
  let ora = 12; const DUE = /^(scooter|vespa|ciclomotore)/, dueRuote = () => { const m = new Date(calendario.giorno).getUTCMonth(), s = m < 2 || m === 11 ? .35 : m < 4 || m > 9 ? .7 : 1, h = ora; return s * (h > 7 && h < 9 || h > 12.7 && h < 14.3 || h > 16.8 && h < 19 ? 1 : h > 9 && h < 21 ? .5 : .2); };
  function nasce(c, minR) {
    if (Math.hypot(px - bx, pz - bz) > 30 || bk !== ztl) { bx = px; bz = pz; bk = ztl; vicini = E.filter(e => Math.hypot((e.a[0] + e.b[0]) / 2 - px, (e.a[1] + e.b[1]) / 2 - pz) < R + 25 && !(ztl && e.z === 1)); let s = 0; cum = vicini.map(e => s += e.L * PESO[e.g]); }
    if (!vicini.length || DUE.test(c.v.style) && Math.random() > dueRuote()) return;
    for (let k = 0; k < 5; k++) {
      const t = Math.random() * cum[cum.length - 1]; let a = 0, b = cum.length - 1; while (a < b) { const m = a + b >> 1; cum[m] < t ? a = m + 1 : b = m; } const e = vicini[a]; if (!buono(e) || lungo(c) && (e.r.w < 5.8 || e.g < 2) || c.v.style === 'apecar' && city.inCentro?.(...e.a)) continue;
      const f = Math.random() * e.L, x = e.a[0] + e.ux * f, z = e.a[1] + e.uz * f, d = Math.hypot(x - px, z - pz); if (d < minR || d > R * .95 || inVista(x, z) || T.vietato?.(x, z) || auto.some(o => o.via && Math.hypot(o.v.x - x, o.v.z - z) < 17)) continue;
      c.via = [e]; c.P = null; c.fine = false; c.s = f; c.scarto = c.meta = c.vlat = 0; c.cede = false; c.dyaw = 0; c.fermo = c.attesa = c.bloccata = 0; c.capo = null; c.attesa_ = false; c.rotta = 0; c.q = 0; allunga(c); riaggancia(c, ...pt(e, f)); c.sp = c.V[c.q] * .85; c.v.hidden = false; c.nuova = true; return;
    }
  }

  let giorno = calendario.giorno, tipo = tipoGiorno(new Date(giorno)), eventi = { clacson() {} }, scarico = 0;
  const ost = [], B = [0, 0];
  // ---- Controllo totale anti-compenetrazione veicoli: altre auto del traffico, auto in sosta e oggetti rigidi
  const sostaUrta = (x, y, z, yaw, hw, hl, m = .06) => {
    if (!fleet?.vicinoSosta) return false;
    const cand = { x, z, yaw, hw, hl }; let hit = false;
    fleet.vicinoSosta(x, z, s => {
      if (hit || s.hidden || Math.abs(s.y - y) > 2.2) return;
      const S = STYLES[s.style]; if (!S) return;
      if (Math.abs(s.x - x) > hl + S.L + 1 || Math.abs(s.z - z) > hl + S.L + 1) return;
      if (tocca(cand, { x: s.x, z: s.z, yaw: s.yaw, hw: S.W / 2, hl: S.L / 2 }, m)) hit = true;
    }, Math.max(9, hl + 4));
    return hit;
  };
  const autoUrta = (c, x, y, z, yaw, m = .05) => {
    const hw = c.S_.W / 2, hl = c.S_.L / 2, cand = { x, z, yaw, hw, hl };
    for (const o of auto) {
      if (o === c || !o.via || o.v.hidden) continue;
      if (Math.abs(o.v.y - y) > 2.2) continue;
      if (Math.abs(o.v.x - x) > hl + o.S_.L + 1 || Math.abs(o.v.z - z) > hl + o.S_.L + 1) continue;
      if (tocca(cand, { x: o.v.x, z: o.v.z, yaw: o.v.yaw, hw: o.S_.W / 2, hl: o.S_.L / 2 }, m)) return true;
    }
    for (const o of ost) {
      if (o.c || o.ped || o.io && !o.mezzo) continue;
      if (o.y !== undefined && Math.abs(o.y - y) > 2.2) continue;
      if (Math.abs(o.x - x) > hl + (o.hl || 2) + 1 || Math.abs(o.z - z) > hl + (o.hl || 2) + 1) continue;
      if (tocca(cand, o, m)) return true;
    }
    return sostaUrta(x, y, z, yaw, hw, hl, m);
  };
  const rigidoAuto = (c, x, y, z, yaw, vicino) => {
    const hw = c.S_.W / 2 - .05, hl = c.S_.L / 2 - .08, s = Math.sin(yaw), k = Math.cos(yaw);
    for (const [lx, lz] of [[hw, hl], [-hw, hl], [hw, -hl], [-hw, -hl]]) {
      if (city.solidAt(x + s * lz + k * lx, z + k * lz - s * lx)) return true;
    }
    return !!(vicino && fisica?.auto(x, y, z, yaw, c.v.style, c.S_.W / 2, c.S_.L / 2));
  };
  const via_ = { // consultazione per navigatore, HUD e prove
    get attiva() { return !!ztl; }, get tipo() { return tipo; }, get orario() { return ztlOrario(tipo); }, zona, meta: 0,
    aggiornaOra(h) { ora = oraLuci = h; if (giorno !== calendario.giorno) { giorno = calendario.giorno; tipo = tipoGiorno(new Date(giorno)); } const z = ztlAttiva(h, tipo) ? 1 : 0;
      if (z !== ztl) { ztl = z; if (z) for (const c of auto) if (c.P && !c.urto && !c.serv) { in_(c, c.s); const j = c.P[c.q][2]; if (c.via[j].z !== 1) { const k = c.via.findIndex((e, i) => i > j && e.z === 1); if (k > 0) { const qui = [...O]; c.via.length = k; c.P = null; c.via.splice(0, Math.max(0, j - 2)); traccia(c); riaggancia(c, ...qui); allunga(c); } } } }
      return z; }
  };

  /** Lo sblocca-ingorghi alla viterbese: quando suona chi gioca, tutta la fila ferma nei dintorni si sveglia. Al primo colpo riparte chi dormiva o aspettava; insistendo (tre colpi in pochi secondi) si passa anche nello stretto. Il rosso resta rosso. Restituisce quanti mezzi si sono mossi. */
  let colpi = 0, ultimoColpo = -9;
  /** Marcia indietro: l'auto e tutte quelle che ha in coda lasciano libero il passaggio, accostano e aspettano che si passi. */
  function arretra(c, m, visti = new Set()) { if (visti.has(c) || visti.size > 7 || c.serv) return; visti.add(c); c.indietro = Math.max(c.indietro || 0, m); c.aspetta = 0; for (const o of auto) if (o.via && o.P && !o.urto && !visti.has(o) && Math.hypot(o.v.x - c.v.x, o.v.z - c.v.z) < m + 9 && Math.cos(o.v.yaw - c.v.yaw) > .4 && (o.v.x - c.v.x) * Math.sin(c.v.yaw) + (o.v.z - c.v.z) * Math.cos(c.v.yaw) < 0) arretra(o, m + 1, visti); }
  /** Il massimo spazio a destra (fino a t metri) senza toccare i muri, per tutta la lunghezza dell'auto. */
  function accosto(c) { let t = 0; for (let k = .15; k <= 1.8; k += .15) { let ok = true; for (const d of [-c.S_.L / 2, 0, c.S_.L / 2]) { in_(c, c.s + d, B); const e = c.via[c.P[c.q][2]], K = k + c.S_.W / 2 + .12, X = B[0] - e.uz * K, Z = B[1] + e.ux * K; if (city.solidAt(X, Z) || city.pub?.(X, Z) === 0) ok = false; } if (ok) { in_(c, c.s, B); const e = c.via[c.P[c.q][2]], X = B[0] - e.uz * k, Z = B[1] + e.ux * k; if (sostaUrta(X, c.v.y, Z, c.v.yaw, c.S_.W / 2, c.S_.L / 2, .12) || (Math.hypot(X - px, Z - pz) < 85 && fisica?.auto(X, c.v.y, Z, c.v.yaw, c.v.style, c.S_.W / 2, c.S_.L / 2))) ok = false; } if (!ok) break; t = k; } in_(c, c.s); return t; }
  /** Nessuno resta incastrato per sempre: chi è fermo da dieci secondi senza un rosso, un pedone o chi gioca davanti si sveglia da solo, con tutta la catena che lo blocca. */
  function districa(c) { const l = [c]; for (let i = 0; i < 12; i++) { const o = l[i]?.capo; if (!o || l.includes(o)) break; l.push(o); } const h = l.at(-1); if (h.urto || h.rosso || h.serv || h.chi && !h.chi.c) return; for (const o of l) if (o.sp < .5 && !o.urto) { o.sveglia = 6; o.insiste = 3; o.spinta = 5; o.attesa = 9; o.attesa_ = false; if (o.rotta) { o.rotta = 0; T.riprendi(o); o.rotta = 0; } for (const i of o.incroci || []) { const N_ = nodi.get(i.k); if (N_) for (const [q] of [...N_]) if (q !== o && q.sp < .5) { N_.delete(q); q.presi.delete(i.k); } } } }
  function sblocca(x, z, yaw) {
    colpi = orologio - ultimoColpo < 4 ? colpi + 1 : 1; ultimoColpo = orologio; const s = Math.sin(yaw), k = Math.cos(yaw); let n = 0; const fila = [];
    for (const c of auto) { if (!c.via || !c.P || c.urto || c.v.hidden) continue; const a = c.v.x - x, b = c.v.z - z, av = a * s + b * k, la = Math.abs(a * k - b * s); if (av < -4 || av > 48 || la > 5 + av * .35) continue; fila.push(c); }
    for (let i = 0; i < fila.length && fila.length < 40; i++) { const o = fila[i].capo; if (o && o.via && o.P && !o.urto && !fila.includes(o)) fila.push(o); }      // anche chi blocca la fila da più lontano
    for (const c of fila) { const ferma = c.sp < .8 || c.rotta;
      if (c.rotta) { c.rotta = 0; T.riprendi(c); c.rotta = 0; c.dyaw = cl(c.dyaw, -1.2, 1.2); }
      if (c.chi?.io) { if (ferma && Math.cos(c.v.yaw - yaw) < .3) { arretra(c, 14); n++; } continue; }      // ce l'ha con noi, muso contro muso: fa marcia indietro lui, e con lui chi ha dietro
      c.sveglia = 10; c.stallo = 0; c.spinta = 9; c.attesa = 9; c.attesa_ = false; c.insiste = Math.min(3, colpi + 1); if (ferma) { c.bloccata = Math.max(c.bloccata || 0, 2.7); n++; for (const i of c.incroci || []) { const N_ = nodi.get(i.k); if (N_) for (const [o] of [...N_]) if (o !== c && o.sp < .5) { N_.delete(o); o.presi.delete(i.k); } } }
      if (!c.meta && !c.serv) { in_(c, c.s + 3, B); const e = c.via[c.P[c.q][2]], t = .75; if (!city.solidAt(B[0] - e.uz * (t + 1.1), B[1] + e.ux * (t + 1.1)) && city.pub?.(B[0] - e.uz * (t + 1), B[1] + e.ux * (t + 1)) !== 0) { c.meta = t; c.giro = c.s + 12; } } }
    if (n && Math.random() < .6) { const c = fila[Math.random() * fila.length | 0]; eventi.clacson(c.v.x, c.v.z, c.id); } return n;      // qualcuno risponde, ovvio
  }
  /** Ogni tanto un anziano sbaglia e imbocca un senso unico al contrario, piano, con la freccia dimenticata accesa. Uno alla volta; esce alla prima via buona. */
  let prossimoVecchio = 90 + Math.random() * 150;
  function sbaglia(c, minR) {
    const L = vicini.filter(e => e.r.oneway && !e.r.roundabout && e.r.w >= 4.2 && e.L > 12); for (let g = 0; g < 14 && L.length; g++) {
      let e = L[Math.random() * L.length | 0]; const x = (e.a[0] + e.b[0]) / 2, z = (e.a[1] + e.b[1]) / 2, d = Math.hypot(x - px, z - pz); if (d < minR || d > R * .8 || inVista(x, z) || auto.some(o => o.via && Math.hypot(o.v.x - x, o.v.z - z) < 25)) continue;
      const via = [], volta = o => ({ n: -1 - o.n, r: o.r, i: o.i, d: -o.d, L: o.L, a: o.b, b: o.a, ka: o.kb, kb: o.ka, ux: -o.ux, uz: -o.uz, g: 1, z: o.z, v: 5.2, ang: Math.atan2(-o.ux, -o.uz), out: [], sem: null, meta: null, arr: null, storta: true }); let ok = false, L_ = 0;
      for (let k = 0; k < 30; k++) { via.push(volta(e)); L_ += e.L; const fuori = (da.get(e.ka) || []).filter(o => o.r !== e.r && RETE[ztl].dentro[o.n] && o.ux * -e.ux + o.uz * -e.uz > -.5); if (fuori.length && L_ > 40) { via.at(-1).out = fuori; ok = true; break; } const p = prima[e.n].find(o => o.r === e.r) || prima[e.n].find(o => o.r.oneway && !o.r.roundabout); if (!p) break; e = p; }
      if (!ok || L_ > 420) continue; const t = via[0].L * .5; c.via = via; c.P = null; c.fine = false; c.s = t; c.scarto = c.meta = c.vlat = 0; c.cede = false; c.dyaw = 0; c.fermo = c.attesa = c.bloccata = 0; c.capo = null; c.attesa_ = false; c.rotta = 0; c.q = 0; c.vecchio = true; c.detto = false; allunga(c); riaggancia(c, ...pt(via[0], t)); c.sp = 4; c.v.hidden = false; c.nuova = true; return true; }
    return false;
  }

  const T = { get vecchio() { return auto.find(c => c.vecchio && c.via) || null; }, set vecchioFra(t) { prossimoVecchio = t; },
    /** Qualcuno suona da (x,z) verso yaw: chi è fermo davanti senza motivo riparte, chi va piano si tiene a destra. */
    clacson(x, z, yaw, io) { if (io) return sblocca(x, z, yaw); const s = Math.sin(yaw), k = Math.cos(yaw); for (const c of auto) { if (!c.via || !c.P || c.urto || c.rotta || c.v.hidden) continue; const a = c.v.x - x, b = c.v.z - z, av = a * s + b * k, la = Math.abs(a * k - b * s); if (av < 1 || av > 26 || la > 3.2 || Math.cos(c.v.yaw - yaw) < .5) continue;
      c.attesa = 9; c.spinta = 4; if (!c.meta) { in_(c, c.s + 3, B); const e = c.via[c.P[c.q][2]], t = .75; if (!city.solidAt(B[0] - e.uz * (t + 1.1), B[1] + e.ux * (t + 1.1)) && city.pub?.(B[0] - e.uz * (t + 1), B[1] + e.ux * (t + 1)) !== 0) { c.meta = t; c.giro = c.s + 12; } } } },
    /** Il tragitto di una linea (spezzata) come catene di tratti contigui della rete (più d'una se la rete ha un'interruzione); null se la copre per meno di metà. */
    tragitto(p) {
      const G = this.G_ ||= (() => { const g = new Map(); for (const e of E) for (let i = Math.floor(Math.min(e.a[0], e.b[0]) / 20); i <= Math.floor(Math.max(e.a[0], e.b[0]) / 20); i++) for (let j = Math.floor(Math.min(e.a[1], e.b[1]) / 20); j <= Math.floor(Math.max(e.a[1], e.b[1]) / 20); j++) { const k = i + ',' + j; (g.get(k) || g.set(k, []).get(k)).push(e); } return g; })();
      const l = []; let tot = 0, buone = 0; for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (let d = Math.min(3, L / 2); d < L; d += 6) { const x = a[0] + ux * d, z = a[1] + uz * d; tot++; let m = null, md = 9; const I = Math.floor(x / 20), J = Math.floor(z / 20); for (let u = I - 1; u <= I + 1; u++) for (let w = J - 1; w <= J + 1; w++) for (const e of G.get(u + ',' + w) || []) { if (e.ux * ux + e.uz * uz < .75) continue; const t = cl((x - e.a[0]) * e.ux + (z - e.a[1]) * e.uz, 0, e.L), D = Math.hypot(e.a[0] + e.ux * t - x, e.a[1] + e.uz * t - z) - (l.at(-1) === e ? 1 : 0); if (D < md) { md = D; m = e; } } if (m) { buone++; if (l.at(-1) !== m) l.push(m); } } }
      if (buone < tot * .5 || !l.length) return null; let o = [l[0]]; const catene = [o];
      for (let k = 1; k < l.length; k++) { const n = l[k], c = o.at(-1); if (n === c) continue; if (c.out.includes(n)) { o.push(n); continue; }
        const D = new Map([[c, 0]]), P = new Map(), Q = [c]; let ok = false; while (Q.length) { Q.sort((a, b) => D.get(a) - D.get(b)); const e = Q.shift(); if (e === n) { ok = true; break; } if (D.get(e) > 260) break; for (const u of e.out) { const d = D.get(e) + u.L; if (d < (D.get(u) ?? 1e9)) { D.set(u, d); P.set(u, e); Q.push(u); } } }
        if (ok) { const t = []; for (let e = n; e !== c; e = P.get(e)) t.push(e); o.push(...t.reverse()); } else catene.push(o = [n]); }
      const buona = catene.filter(o => o.reduce((s, e) => s + e.L, 0) > 180); return buona.length ? buona : null;
    },
    /** Mette in strada un autobus di linea sul tratto k del tragitto, a f metri dal suo inizio. */
    servizio(tratti, k, f, paline, colore, corto) { const c = auto.find(c => c.serv && !c.via && c.corto === !!corto); if (!c || k >= tratti.length) return null; const q0 = tratti[k], X = q0.a[0] + q0.ux * f, Z = q0.a[1] + q0.uz * f; for (const o of auto) if (o.via && Math.hypot(o.v.x - X, o.v.z - Z) < 13) { if (o.serv || o.capo && inVista(o.v.x, o.v.z)) return null; if (!inVista(o.v.x, o.v.z)) togli(o); else return null; } c.linea = tratti; c.li = k + 1; c.paline = paline; c.sosta = 0; c.trattieni = c.aperte = c.passeggero = false; c.via = [tratti[k]]; c.P = null; c.fine = false; c.s = f; c.scarto = c.meta = c.vlat = 0; c.cede = false; c.dyaw = 0; c.fermo = c.attesa = c.bloccata = 0; c.capo = null; c.attesa_ = false; c.rotta = 0; c.q = 0; allunga(c); riaggancia(c, ...pt(tratti[k], f)); c.sp = c.V[c.q] * .8; c.v.color = colore; c.v.hidden = false; c.nuova = true; return c; },
    /** veicoli in moto entro 60 m, per l'orecchio di chi gioca */
    vivi(x, z) { const o = []; for (const c of auto) if (c.via && !c.v.hidden && (c.v.x - x) ** 2 + (c.v.z - z) ** 2 < 3600) o.push({ id: c.id, x: c.v.x, z: c.v.z, v: c.sp, yaw: c.v.yaw, acc: c.v.freno ? 0 : c.sp > .5 ? .6 : 0, grande: c.S_.L > 4.8 }); return o; },
    /** il rumore della strada attorno a (x, z): auto che si muovono e auto ferme, pesate con la distanza, e da che parte stanno (dx, dz verso destra di chi ascolta) */
    flusso(x, z, dx, dz) { let m = 0, f = 0, pm = 0, pf = 0; for (const c of auto) { if (!c.via || c.v.hidden) continue; const X = c.v.x - x, Z = c.v.z - z, d = Math.hypot(X, Z); if (d > 200) continue; const w = (c.S_.L > 4.8 ? 1.5 : 1) / (1 + (d / 32) ** 2), lato = (X * dx + Z * dz) / Math.max(d, 6); if (c.sp > 1) { const q = w * Math.min(1, c.sp / 9); m += q; pm += q * lato; } else { f += w; pf += w * lato; } } return { mosse: m, ferme: f, pan: m ? pm / m * .7 : 0, panFerme: f ? pf / f * .7 : 0 }; },
    auto, E, RETE, luce, inVista, ztl: via_, ost, set eventi(e) { eventi = e; }, togli,
    /** Dopo un urto: se si può, l'auto riprende da dove si trova; se è di traverso o fuori strada resta ferma con le quattro frecce finché nessuno guarda. */
    riprendi(c) { const d = riaggancia(c, c.v.x, c.v.z); in_(c, c.s); const p = c.P[c.q], q = c.P[Math.min(c.P.length - 1, c.q + 1)], a = Math.atan2(q[0] - p[0], q[1] - p[1]); c.dyaw = wrap(c.v.yaw - a); c.scarto = (c.v.x - O[0]) * -Math.cos(a) + (c.v.z - O[1]) * Math.sin(a); c.sp = c.vlat = 0; c.urto = null; c.v.roll = 0; if (d > 4.5 || Math.abs(c.dyaw) > 1.25) c.rotta = 1; },
    /** oss: ostacoli in più { x, z, vx, vz, yaw, hw, hl, io } (giocatore, passanti, auto urtate) */
    update(dt, p, h, vista, sguardo, oss) {
      px = p.x; pz = p.z; Object.assign(st, sguardo); st.vista = vista; orologio += dt; via_.aggiornaOra(h);
      const voluti = Math.max(1, Math.round(N * traffico(h, tipo) * (.45 + .55 * VISTA.q))); via_.meta = voluti; let vive = 0; for (const c of auto) if (c.via && !c.serv) vive++;
      ost.length = 0; for (const c of auto) if (c.via) { const v = c.v; ost.push({ x: v.x, y: v.y, z: v.z, yaw: v.yaw, vx: Math.sin(v.yaw) * c.sp, vz: Math.cos(v.yaw) * c.sp, hw: c.S_.W / 2, hl: c.S_.L / 2, c, rotta: c.rotta || c.urto }); } for (const o of oss) ost.push(o);
      let nate = 0; if ((prossimoVecchio -= dt) < 0) { if (T.vecchio) prossimoVecchio = 60; else { const c = auto.find(c => !c.via && !c.serv && !DUE.test(c.v.style) && !lungo(c) && c.v.style !== 'apecar'); prossimoVecchio = c && sbaglia(c, 45) ? 240 + Math.random() * 300 : 6; } }
      for (const c of auto) {
        if (!c.via) { if (c.serv) continue; if (vive < voluti && nate < 5) { nasce(c, 28); if (c.via) { vive++; nate++; } } if (!c.via) continue; }
        const v = c.v; if (c.urto) { c.capo = null; continue; }     // la muove la fisica (urti.js)
        if (!c.nuova) {
          const d = Math.hypot(v.x - px, v.z - pz), visto = inVista(v.x, v.z); c.fermo = c.sp < .3 ? c.fermo + dt : 0;
          if (c.serv ? !c.passeggero && (c.fine && !visto || d > R + 90) : !visto && (d > R || vive > voluti + 2 || c.fermo > 8 || c.fine || c.rotta && c.fermo > 3) || !c.serv && d > R * 1.6) { togli(c); if (!c.serv) vive--; continue; }
          if (c.rotta) { v.freccia = 3; v.freno = 0; continue; }
          allunga(c); if (c.vecchio) { const e = c.via[c.P[Math.min(c.q, c.P.length - 1)][2]]; if (!e.storta) c.vecchio = false; else { if (!c.detto && d < 55 && visto) { c.detto = true; eventi.contromano?.(v.x, v.z); } } }
          c.sveglia = Math.max(0, (c.sveglia || 0) - dt); if (c.sveglia && c.sp < .4) { if ((c.stallo = (c.stallo || 0) + dt) > 1.6) c.insiste = 3; } if (c.fermo > 10 && !c.rosso && !c.sveglia && !c.serv) { c.fermo = 4; districa(c); }
          // ---- velocità: curva, distanza da chi precede (modello IDM), rossi, precedenze
          in_(c, c.s); const q0 = c.q, sp = c.sp, sm = c.S_.L / 2; let lib = 1e9, dv = 0, capo = null; const ALT = 7 + sp * 2.6; const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw);
          for (const o of ost) { if (o.c === c || o.ped && !o.ped.m.G.visible || o.y !== undefined && Math.abs(o.y - v.y) > 2.4) continue; const ax = o.x - v.x, az = o.z - v.z, dd = ax * ax + az * az; if (dd > (ALT + 5) ** 2 || ax * sn + az * cs < (o.c && !o.rotta ? c.id > o.c.id ? -1.3 : 1.3 : -.5)) continue;   // affiancati: va avanti chi è più avanti, alla pari uno solo dei due
            let bd = 1e9, bi = q0, bl = 0; for (let i = q0; i + 1 < c.P.length && c.S[i] < c.s + ALT + 3; i++) { const P0 = c.P[i], P1 = c.P[i + 1], l = c.S[i + 1] - c.S[i] || 1, ux = (P1[0] - P0[0]) / l, uz = (P1[1] - P0[1]) / l, rx = o.x - P0[0], rz = o.z - P0[1], t = cl(rx * ux + rz * uz, 0, l), d2 = (rx - ux * t) ** 2 + (rz - uz * t) ** 2; if (d2 < bd) { bd = d2; bi = c.S[i] + t; bl = -rx * uz + rz * ux; O[0] = ux; O[1] = uz; } }
            const ux = O[0], uz = O[1], k = Math.abs(Math.sin(o.yaw) * ux + Math.cos(o.yaw) * uz), j = Math.sqrt(1 - Math.min(1, k * k)), largo = o.hw * k + o.hl * j, lungo = o.hl * k + o.hw * j, verso = o.vx * ux + o.vz * uz;
            if (Math.abs(bl - c.scarto) > c.S_.W / 2 + largo + (o.c ? c.sveglia ? .02 : .14 : o.ped ? .14 : .25)) continue;
            if (o.c && !o.rotta && Math.sin(o.yaw) * ux + Math.cos(o.yaw) * uz < -.75) { // ci si incrocia nello stretto: ognuno si stringe sulla propria destra
              const t = bl + largo + c.S_.W / 2 + .16; if (!c.meta && t > 0 && t < 1.3) { in_(c, c.s + 2, B); const e = c.via[c.P[c.q][2]], X = B[0] - e.uz * t, Z = B[1] + e.ux * t; if (!city.solidAt(B[0] - e.uz * (t + .9), B[1] + e.ux * (t + .9)) && !sostaUrta(X, v.y, Z, v.yaw, c.S_.W / 2, c.S_.L / 2, .12)) { c.meta = t; c.giro = c.s - 6; } } }
            if (o.c && o.c.capo === c && c.id < o.c.id && !o.rotta && c.fermo > 1.5) { if (!c.serv && !inVista(v.x, v.z)) c.fine = true; else if (!c.indietro) arretra(c, 4.5); }             // deadlock testa-a-testa: arretra invece di attraversare l'altra auto
            const g = bi - c.s - sm - lungo; if (g < lib && (bi > c.s || o.c && !o.rotta && bi > c.s - 1.4)) { lib = g; dv = sp - verso; capo = o; c.lat = bl; c.largo = largo; } }
          // chi gioca arriva di fronte o sta sorpassando: ci si accosta con calma e in anticipo, e si resta accostati finché è passato
          { const g = ost.find(o => o.io); let serve = false; if (g && !(c.meta && !c.cede) && Math.abs(g.y - v.y) < 2.4) { const ax = g.x - v.x, az = g.z - v.z, av = ax * sn + az * cs, q = -ax * cs + az * sn, k = Math.sin(g.yaw) * sn + Math.cos(g.yaw) * cs, vg = Math.hypot(g.vx, g.vz);
              if (vg > 3 && Math.abs(q) < 3.4 && (k < -.8 ? av > -3 && av < Math.max(45, (vg + sp) * 2.4) : k > .8 && vg > sp - 1 && av < 7 && av > -Math.max(26, (vg - sp) * 2.6))) { const m = c.cede && Math.abs(c.meta) > .05 ? Math.sign(c.meta) : q < .35 ? 1 : -1, manca = c.S_.W / 2 + g.hw + 1 - Math.abs(q);
                let t = m * cl(m * c.scarto + manca, 0, m > 0 ? .75 : .3); if (c.cede && Math.abs(t) < Math.abs(c.meta)) t = c.meta;      // l'obiettivo può solo crescere: niente avanti e indietro
                if (Math.abs(t) > .05) { in_(c, c.s + 2, B); const e = c.via[c.P[c.q][2]], K = t + m * (c.S_.W / 2 + .15); let ok = true; for (const d of [0, 6]) if (city.solidAt(B[0] - e.uz * K + e.ux * d, B[1] + e.ux * K + e.uz * d)) ok = false; for (const o of ost) if (ok && o !== g && o.c !== c) { const X = o.x - v.x, Z = o.z - v.z, A = X * sn + Z * cs, Q = -X * cs + Z * sn; if (A > -3 && A < 14 && Q * m > 0 && Math.abs(Q) < c.S_.W / 2 + o.hw + 1.1) ok = false; }
                  if (!ok) t = m * Math.min(Math.abs(c.scarto), Math.abs(t)); if (Math.abs(t) > .02) { c.meta = t; c.giro = c.s - 8; c.cede = true; c.tieni = 1.2; serve = true; } } } }
            if (!serve && c.cede && (c.tieni = (c.tieni || 0) - dt) < 0) { c.cede = false; c.meta = 0; } }
          c.spinta = Math.max(0, (c.spinta || 0) - dt); let v0 = Math.max(1.2, c.V[q0] * (c.spinta ? 1.2 : 1)), stop = 1e9;
          for (const r of c.rossi) { const g = r.s - 1.2 - c.s - sm; if (g < -1.5 || g > 45) continue; const l = luce(r.G, r.f); if (l === 3) { if (g < 22 && g > 0) v0 = Math.min(v0, 6.5); continue; }
            if ((l === 2 || l === 1 && g > sp * sp / 5) && !(l === 2 && !r.G.pl && indisciplinato(c, r.n) && sgombro(c, r.G.x, r.G.z))) stop = Math.min(stop, g); }
          c.rosso = stop < 14; for (const r of c.arresti) { if (!r.stop || c.fatti.has(r.n)) continue; const g = r.s - .8 - c.s - sm; if (g < -2.5 || g > 45) continue; if (indisciplinato(c, r.n)) { if (g < 14) v0 = Math.min(v0, 3.2); continue; } stop = Math.min(stop, g); if (g < 2.6 && sp < .35 && (c.alloStop = (c.alloStop || 0) + dt) > 1.1) { c.fatti.add(r.n); c.alloStop = 0; } }
          if (c.serv) { const f = c.paline[0]; c.aperte = false; if (f) { let b = 0, bd = 1e9; for (let i = q0; i < c.P.length; i++) { const D = (c.P[i][0] - f.x) ** 2 + (c.P[i][1] - f.z) ** 2; if (D < bd) { bd = D; b = i; } } const g = c.S[b] - c.s; if (bd < 200 && (b < c.P.length - 2 || c.fine)) { if (g < -5) { c.paline.shift(); c.sosta = 0; } else { stop = Math.min(stop, g); if (g < 2.4 && sp < .3) { c.aperte = true; c.sosta += dt; if (c.sosta > 8 && !c.trattieni) { c.paline.shift(); c.sosta = 0; } } } } } else if (c.fine) stop = Math.min(stop, c.S[c.S.length - 1] - 165 - c.s); }
          v.freccia = c.vecchio ? 1 : 0;
          for (const n of c.incroci) { const g = n.s - c.s; if (g < -6) { if (c.presi.has(n.k)) { nodi.get(n.k).delete(c); c.presi.delete(n.k); } continue; } if (g > 32) break;
            if (Math.abs(n.gira) > .6 && !v.freccia) v.freccia = n.gira > 0 ? 1 : 2;
            if (c.presi.has(n.k) || g > Math.max(13, sp * sp / 3.4 + 8)) continue; const N_ = nodo(n.k); let no = false;
            for (const [o, m] of N_) if (scontro(n, m)) { if (o.fermo > 1.5 && m.s - o.s > o.S_.L / 2 + 1.5) { N_.delete(o); o.presi.delete(n.k); continue; } no = true; break; }
            if (!no && c.attesa < 6 && capo?.c && capo.c.sp < .5 && lib < g + 6 && lib > g - 9) no = true;             // non ci si ferma in mezzo all'incrocio
            if (!no && c.attesa < 3) for (const o of auto) { if (o === c || !o.via || o.urto || o.rotta || o.sp < 1) continue; const m = o.incroci?.find(k => k.k === n.k); if (!m || rango(m.e) < rango(n.e) || rango(m.e) === rango(n.e) && !(daDestra(n.e, m.e) && !n.e.sem) || !scontro(n, m)) continue; const t = (m.s - o.s) / o.sp; if (t > -.3 && t < 3.4) { no = true; break; } }
            if (!no || c.attesa > 6 || g < 4.6 + sm * .5) { N_.set(c, n); c.presi.add(n.k); c.attesa = 0; } else { stop = Math.min(stop, g - 5 - sm); if (sp < .6) c.attesa += dt; break; } }
          const T_ = 1.05, a0 = 1.9, b0 = 2.4, forza = (g, w) => { const s = 1.9 + Math.max(0, sp * T_ + sp * w / (2 * Math.sqrt(a0 * b0))); return (s / Math.max(.3, g)) ** 2; };
          let acc = 1 - (sp / v0) ** 4; if (capo) acc = Math.min(acc, 1 - forza(lib, dv)); if (stop < 1e8) acc = Math.min(acc, 1 - forza(stop + 1.7, sp)); acc = cl(acc * a0, capo && lib < 5 ? -9 : -4.5, a0);
          c.sp = Math.max(0, sp + acc * dt); if (!capo) c.attesa_ = false; if (capo && lib < 1 && c.sp < .5) c.sp = 0; v.freno = acc < -.6 || c.sp < .2; c.capo = capo?.c || null; c.chi = capo; c.lib = lib;
          // ---- davanti c'è qualcosa che non si muove (il giocatore, un'auto incidentata): si suona, poi si gira attorno se c'è posto
          const immobile = capo && lib < 6 && (Math.hypot(capo.vx, capo.vz) < .4 && (!capo.c || capo.rotta) || capo.ped && !capo.ped.cade);
          if (capo?.ped && lib < 7) capo.ped.lascia = { x: -cs * Math.sign((capo.x - v.x) * -cs + (capo.z - v.z) * sn || 1), z: sn * Math.sign((capo.x - v.x) * -cs + (capo.z - v.z) * sn || 1) };   // il passante si fa da parte
          if (immobile) { c.bloccata += dt; if (capo.ped && c.bloccata > .7 && !c.avvisa) { c.avvisa = 6; eventi.clacson(v.x, v.z, c.id); capo.ped.fretta = 2.5; capo.ped.occhio = 1.5; } if (capo.io && c.bloccata > (c.suona || 2.2)) { c.suona = c.bloccata + 4 + Math.random() * 6; eventi.clacson(v.x, v.z, c.id); }
            if (c.bloccata > (capo.ped ? 1.2 : 2.6) && !c.meta) { let m = 0; for (const lato of [-1, 1]) { const t = c.lat + lato * (c.largo + c.S_.W / 2 + .42); if (Math.abs(t) > 5.2) continue; let ok = true; for (let d = -1; d < 17 && ok; d += 2) { in_(c, c.s + d, B); const e = c.via[c.P[c.q][2]]; for (const k of [-.85, 0, .85]) { const X = B[0] - e.uz * (t + k), Z = B[1] + e.ux * (t + k); if (city.solidAt(X, Z) || city.pub && city.pub(X, Z) === 0) ok = false; } const X = B[0] - e.uz * t, Z = B[1] + e.ux * t; for (const o of ost) if (o.c !== c && o !== capo && Math.hypot(o.x - X, o.z - Z) < 2.6) ok = false; }
              if (ok && lato < 0) for (const o of ost) if (o.c && o.c !== c && (o.vx * sn + o.vz * cs) < -1 && Math.hypot(o.x - v.x, o.z - v.z) < 38) ok = false; if (ok && (!m || Math.abs(t) < Math.abs(m))) m = t; } c.meta = m; c.giro = c.s; } }
          else { if (capo?.c?.vecchio && lib < 14 && (c.suonaV = (c.suonaV || 0) - dt) < 0) { c.suonaV = 1.6 + Math.random() * 3; eventi.clacson(v.x, v.z, c.id); }
            c.avvisa = Math.max(0, (c.avvisa || 0) - dt); c.bloccata = Math.max(0, c.bloccata - dt * 2); if (!c.bloccata) c.suona = 0; if (c.meta && c.s > c.giro + 13) { c.meta = 0; c.cede = false; } }
          if (c.meta && c.sp < 1.6 && immobile && lib > .6) c.sp = Math.min(1.6, c.sp + 1.2 * dt);
        }
        if (c.indietro > 0) { const sn = Math.sin(c.v.yaw), cs = Math.cos(c.v.yaw), dietro = ost.some(o => { if (o.c === c) return false; const X = o.x - c.v.x, Z = o.z - c.v.z, a = X * sn + Z * cs, l = Math.abs(X * cs - Z * sn); return a < 0 && a > -c.S_.L / 2 - o.hl - (o.c?.indietro > 0 ? .5 : 1.2) && l < c.S_.W / 2 + o.hw + .1; }); c.sp = 0; c.v.freno = false;
          if (!dietro && c.s > c.S_.L * .3 + 1.2) { const w = Math.min(2.6, .6 + c.indietro * .5) * dt; c.s -= w; c.indietro -= w; c.scarto += cl(accosto(c) - c.scarto, -.25 * w, .25 * w); if (c.indietro <= 0) { c.indietro = 0; c.aspetta = 9; } } else if ((c.indietro -= dt * 2) <= 0) { c.indietro = 0; c.aspetta = 9; } c.meta = c.scarto; c.giro = c.s; c.vlat = 0; }
        else if (c.aspetta > 0) { c.aspetta -= dt; c.sp = 0; c.meta = c.scarto; c.giro = c.s; const g = ost.find(o => o.io); if (g) { const X = g.x - c.v.x, Z = g.z - c.v.z; if (X * Math.sin(c.v.yaw) + Z * Math.cos(c.v.yaw) < -c.S_.L / 2 || Math.hypot(X, Z) > 40) c.aspetta = 0; } }
        const s0 = c.s, scarto0 = c.scarto, vx0 = v.x, vz0 = v.z, vy0 = v.y, yaw0_ = v.yaw;
        const ds = c.sp * dt; c.s += ds; { // spostamento di lato come lo fa chi guida: parte piano, resta sotto un passo d'uomo, si ferma piano
          const k = (c.meta || 0) - c.scarto, A = c.cede ? .9 : 1.5, W = Math.min(c.cede ? .8 : 1.35, c.sp * .42), w = Math.sign(k) * Math.min(W, Math.sqrt(2 * A * .7 * Math.abs(k))); c.vlat = (c.vlat || 0) + cl(w - (c.vlat || 0), -A * dt, A * dt); c.vlat = cl(c.vlat, -c.sp * .42, c.sp * .42); if (Math.abs(k) < .01 && Math.abs(c.vlat) < .03) c.vlat = 0; c.scarto += c.vlat * dt; } c.dyaw *= Math.exp(-ds / 3.2);
        const ps = Math.max(1.25, c.S_.L * .3); in_(c, c.s - ps, B); in_(c, c.s + ps); const yaw = Math.atan2(O[0] - B[0], O[1] - B[1]), sn = Math.sin(yaw), cs = Math.cos(yaw); in_(c, c.s); const r = c.via[c.P[c.q][2]].r;
        let nx = O[0] - cs * c.scarto, nz = O[1] + sn * c.scarto, yw = yaw + c.dyaw; if (c.vlat) yw -= Math.atan2(c.vlat, Math.max(1.5, c.sp));   // il muso va dove va l'auto
        let nyaw = c.nuova ? yw : yaw0_ + wrap(yw - yaw0_) * (1 - Math.exp(-dt * 14));
        const Q = r.ponte >= 0 || r.testa >= 0 ? (X, Z) => city.quota(X, Z, r) : H, s2 = Math.sin(nyaw) * ps, c2 = Math.cos(nyaw) * ps, yf = Q(nx + s2, nz + c2), yr = Q(nx - s2, nz - c2), ny = (yf + yr) / 2;
        const vic = Math.hypot(nx - px, nz - pz) < 85;
        if (c.nuova) {
          if (autoUrta(c, nx, ny, nz, nyaw, .15) || rigidoAuto(c, nx, ny, nz, nyaw, vic)) { togli(c); if (!c.serv) vive--; continue; }
        } else if (autoUrta(c, nx, ny, nz, nyaw, .05) || (vic && rigidoAuto(c, nx, ny, nz, nyaw, true))) {
          // prima proviamo ad annullare lo scarto laterale; se collide ancora, fermiamo l'avanzamento (mai compenetrazione)
          const tx = O[0] - cs * scarto0, tz = O[1] + sn * scarto0;
          if (Math.abs(c.scarto - scarto0) > 1e-4 && !autoUrta(c, tx, ny, tz, yaw, .05) && !(vic && rigidoAuto(c, tx, ny, tz, yaw, true))) {
            c.scarto = scarto0; c.meta = scarto0; c.vlat = 0; nx = tx; nz = tz; nyaw = yaw;
          } else if (!autoUrta(c, vx0, vy0, vz0, yaw0_, .02)) {
            c.s = s0; c.scarto = scarto0; c.vlat = 0; c.sp = 0; v.freno = 1; nx = vx0; nz = vz0; nyaw = yaw0_;
          }
        }
        v.x = nx; v.z = nz; v.yaw = nyaw;
        v.y = ny; v.pitch = Math.atan2(yf - yr, 2 * ps); { const p = c.S_.fermo && dt > 0 && !c.nuova ? -Math.atan(cl(c.sp * wrap(v.yaw - yaw0_) / dt / 9.8, -.6, .6)) : 0; c.piega = (c.piega || 0) + (p - (c.piega || 0)) * (1 - Math.exp(-dt * 5)); v.roll = c.piega; }   /* i motorini piegano in curva */ v.rot = (v.rot + (c.s - s0) / c.S_.R) % 6.28318; c.nuova = false;
      }
    }
  };
  return T;
}
