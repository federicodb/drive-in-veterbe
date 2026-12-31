// Incroci regolati e pali. Dove OpenStreetMap segna un semaforo ogni braccio dell'incrocio ha la sua linea d'arresto, il suo palo e la sua fase: chi ha il rosso è fermo quando un altro ha il verde.
// Veri: quali incroci hanno il semaforo. Veri dove OSM segna il punto di arresto e il verso: la linea sta lì. STIMATI: posizione dei pali (sul bordo della strada, a destra della linea), durata delle fasi e sfasamento, perché il Comune non pubblica i piani semaforici.
import { fuoriTrincea } from './trincee.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), GRANDE = { primary: 5, trunk: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 2, living_street: 1 };
export const GIALLO = 4, SGOMBERO = 2, ONDA = 12.5;            // secondi, secondi, m/s (45 km/h) fra un incrocio e il successivo

/** city.inCorsia(x, z, m): quel punto è sulla carreggiata di una via carrabile, a più di m metri dal ciglio? Guarda tutte le vie, non solo la più vicina. */
export function creaInCorsia(city) {
  const C = 24, G = new Map(); for (const r of city.roads) if (r.car && r.kind !== 'proposed') for (let i = 0; i + 1 < r.p.length; i++) { const a = r.p[i], b = r.p[i + 1], m = r.w / 2 + Math.abs(r.o || 0) + 1, s = [r, a, b]; for (let u = Math.floor((Math.min(a[0], b[0]) - m) / C); u <= Math.floor((Math.max(a[0], b[0]) + m) / C); u++) for (let v = Math.floor((Math.min(a[1], b[1]) - m) / C); v <= Math.floor((Math.max(a[1], b[1]) + m) / C); v++) { const k = u + ',' + v; (G.get(k) || G.set(k, []).get(k)).push(s); } }
  city.inCorsia = (x, z, m = .1) => { for (const [r, a, b] of G.get(Math.floor(x / C) + ',' + Math.floor(z / C)) || []) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, t = ((x - a[0]) * dx + (z - a[1]) * dz) / L; if (t < 0 || t > L) continue; if (Math.abs(-(x - a[0]) * dz / L + (z - a[1]) * dx / L - (r.o || 0)) < r.w / 2 - m) return r; } return null; };
}
/** Asfalto aperto: lontano da ogni via tracciata, ma nemmeno accanto a un bordo (imbocchi larghi, piazzali). Un palo lì starebbe in mezzo al niente. Con vuole = 1 dice invece se la strada è a portata di mano. */
function inMezzo(city, x, z, d = .55, vuole = 0) { if (!vuole && city.pub(x, z) !== 1) return false; for (let k = 0; k < 8; k++) { const X = x + Math.sin(k * .7854) * d, Z = z + Math.cos(k * .7854) * d, p = city.pub(X, Z); if (vuole ? p > 0 : p !== 1 || city.solidAt(X, Z)) return !!vuole; } return !vuole; }
/** Il punto fuori strada più vicino, meglio se su un marciapiede; null se non c'è. */
function fuori(city, x, z, max = 6) { let b = null, bd = 1e9; for (let d = 0; d <= max; d += .3) { if (d > bd) break; for (let k = 0; k < (d ? 24 : 1); k++) { const X = x + Math.sin(k * .2618) * d, Z = z + Math.cos(k * .2618) * d, p = city.pub(X, Z); if (!p || city.solidAt(X, Z) || city.inCorsia(X, Z, -.25) || inMezzo(city, X, Z)) continue; const c = d + (p === 2 ? 0 : 1.6); if (c < bd) { bd = c; b = [X, Z]; } } } return b; }

/** Niente pali sulla carreggiata: si spostano sul marciapiede vicino; se non ce n'è uno entro pochi metri il palo non si mette. */
export function sistemaPali(city) {
  const A = city.carta.arredi, conta = { spostati: 0, tolti: 0 };
  // stop e precedenza: il palo sta accanto alla sua linea, a destra di chi arriva e rivolto verso di lui; se a destra non c'è posto resta la sola linea
  { const P = { stop: [], give_way: [] }; for (const [x, z, a, , r, tipo] of A.arresto || []) { const dx = Math.sin(a), dz = Math.cos(a); let b = null, bd = 1e9; for (const av of [0, -.8, .8, -1.8, -3, -4.2, -5.5]) for (let k = r + .35; k < r + 7.5; k += .25) { const X = x - dz * k + dx * av, Z = z + dx * k + dz * av; if (city.solidAt(X, Z)) break; const p = city.pub(X, Z); if (city.inCorsia(X, Z, -.2)) continue; if (!p) { if (!inMezzo(city, X, Z, .7, 1)) break; } else if (inMezzo(city, X, Z)) continue; const c = k - r + Math.abs(av) * .6 + (p === 2 ? [0, 1, 2, 3].some(i => city.pub(X + [.45, -.45, 0, 0][i], Z + [0, 0, .45, -.45][i]) === 1) ? 1.5 : 0 : p ? 3.5 : 1.6); if (c < bd) { bd = c; b = [X, Z]; } } if (b) P[tipo ? 'stop' : 'give_way'].push([b[0], b[1], Math.atan2(-dx, -dz)]); else conta.senzaPalo = (conta.senzaPalo || 0) + 1; } Object.assign(A, P); }
  for (const k of ['senso_vietato', 'senso_unico', 'attraversamento', 'bus_stop', 'street_lamp', 'waste_basket', 'bench']) A[k] = (A[k] || []).map(q => { if (!city.inCorsia(q[0], q[1]) && !inMezzo(city, q[0], q[1])) return q; const f = fuori(city, q[0], q[1]); conta[f ? 'spostati' : 'tolti']++; return f && [f[0], f[1], ...q.slice(2)]; }).filter(Boolean);
  A.bollard = (A.bollard || []).filter(q => !city.inCorsia(q[0], q[1], .3)); return conta;
}

/** Il posto del palo: accanto alla linea d'arresto, sul bordo della strada. A destra di chi arriva; a sinistra solo se a destra non c'è posto. Mai in carreggiata né in mezzo a uno slargo: deve avere vicino un marciapiede, un muro o un'aiuola. */
function palo(city, { e, t }) {
  const o = (e.r.o || 0) * e.d, w = e.r.w / 2, X = e.a[0] + e.ux * t, Z = e.a[1] + e.uz * t; let b = null, bd = 1e9;
  const bordo = (x, z) => { if (city.pub(x, z) === 2) return 0; for (let k = 0; k < 12; k++) for (const r of [.6, 1.2]) { const i = x + Math.sin(k * .5236) * r, j = z + Math.cos(k * .5236) * r, p = city.pub(i, j); if (p !== 1 || city.solidAt(i, j)) return p === 2 ? .3 : .8; } return 9; };
  for (const lato of [1, -1]) for (let av = -3.5; av <= 3.5; av += .5) for (let d = w - 1.5; d < w + 3.4; d += .2) { const k = o + lato * d, x = X - e.uz * k + e.ux * av, z = Z + e.ux * k + e.uz * av; if (city.solidAt(x, z)) { if (d > w - .5) break; continue; } if (!city.pub(x, z) || city.inCorsia(x, z, -.2)) continue; const c = bordo(x, z) + Math.abs(av) * .35 + Math.abs(d - w - .4) * .7 + (lato > 0 ? 0 : 2.4); if (c < bd) { bd = c; b = [x, z]; } }
  return bd < 5 ? b : null;
}

/** Riempie arredi.traffic_signals con [x, z, sguardo, 0, braccio, gruppo] e aggiunge le linee d'arresto. city.incroci: gruppi con le loro fasi. */
export function creaIncroci(city) {
  const carta = city.carta, A = carta.arredi, S = carta.semafori || []; if (!S.length) return;
  const chiave = p => Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4), N = new Map(), E = [];
  for (const r of city.roads) { if (!r.car || r.kind === 'proposed' || r.ponte >= 0) continue; for (let i = 0; i + 1 < r.p.length; i++) for (const d of [1, -1]) { if (r.oneway && Math.sign(r.oneway) !== d) continue; const a = r.p[d > 0 ? i : i + 1], b = r.p[d > 0 ? i + 1 : i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) continue; E.push({ r, i, d, a, b, L, ux: (b[0] - a[0]) / L, uz: (b[1] - a[1]) / L }); }
    r.p.forEach((p, i) => { const k = chiave(p), n = N.get(k) || { p, k: 0, w: 0 }; if (r.kind !== 'service') { n.k += i && i < r.p.length - 1 ? 2 : 1; n.w = Math.max(n.w, r.w); } N.set(k, n); }); }
  const nodi = [...N.values()].filter(n => n.k > 2), gruppi = []; A.traffic_signals = [];
  for (const s of S) { const v = gruppi.filter(g => g.some(q => Math.hypot(q[0] - s[0], q[1] - s[1]) < 42)); if (!v.length) gruppi.push([s]); else { v[0].push(s); for (const g of v.slice(1)) { v[0].push(...g); gruppi.splice(gruppi.indexOf(g), 1); } } }
  // il tratto su cui sta un nodo: verso = angolo di chi si ferma
  const sotto = (s, a) => { const ux = Math.sin(a), uz = Math.cos(a); let m = null; for (const e of E) { if (e.r.kind === 'service' || e.ux * ux + e.uz * uz < .75) continue; const t = Math.max(0, Math.min(e.L, (s[0] - e.a[0]) * e.ux + (s[1] - e.a[1]) * e.uz)), d = Math.hypot(s[0] - e.a[0] - e.ux * t, s[1] - e.a[1] - e.uz * t); if (d < 2.5 && (!m || d < m.d - .05)) m = { e, t, d }; } return m; };
  const prima = e => E.find(p => p.r.kind !== 'service' && Math.hypot(p.b[0] - e.a[0], p.b[1] - e.a[1]) < .2 && p.ux * e.ux + p.uz * e.uz > .7), segnati = new Map();
  // le strisce davanti alla linea: ci si ferma prima. Se stanno a cavallo di un vertice la linea va sul tratto di prima
  const dietro = (e, t) => { for (const q of A.strisce || []) { const x = q[0] - e.a[0], z = q[1] - e.a[1], s = x * e.ux + z * e.uz; if (Math.abs(-x * e.uz + z * e.ux) < 5 && s > t - 5 && s < t + 4) t = Math.min(t, s - (q[5] || 1.5) - 1.2); } for (let k = 0; k < 3 && t < 0; k++) { const v = prima(e); if (!v) break; t += v.L; e = v; } return [e, Math.max(.2, Math.min(e.L, t))]; };
  city.incroci = gruppi.map((g, id) => {
    const J = nodi.filter(n => g.some(s => s[3] == null && Math.hypot(s[0] - n.p[0], s[1] - n.p[1]) < (s[2] ? 20 : 26))), versi = g.filter(s => s[3] != null && s[3] !== 9), D = J.map(n => [n.p[0], n.p[1], Math.min(15, Math.max(9, n.w / 2 + 4))]), solo = !J.length && !versi.length && !g.some(s => s[3] === 9);
    if (solo) D.push(...g.map(s => [s[0], s[1], 3])); const Q = [...D, ...g]; const dentro = (x, z) => D.some(q => Math.hypot(x - q[0], z - q[1]) < q[2]), G = { id, x: Q.reduce((a, q) => a + q[0], 0) / Q.length, z: Q.reduce((a, q) => a + q[1], 0) / Q.length, pedonale: solo, bracci: [], fasi: [] };
    const braccio = (e, t, certo) => { if (G.bracci.some(b => b.e === e || Math.hypot(b.e.a[0] + b.e.ux * b.t - e.a[0] - e.ux * t, b.e.a[1] + b.e.uz * b.t - e.a[1] - e.uz * t) < 14 && b.e.ux * e.ux + b.e.uz * e.uz > .8)) return; [e, t] = dietro(e, t); const b = { e, t, certo, ang: Math.atan2(e.ux, e.uz), palo: null, fase: -1, peso: GRANDE[e.r.kind.replace('_link', '')] || 1 }; b.palo = palo(city, b); G.bracci.push(b); };
    // dove la mappa segna il punto in cui ci si ferma, la linea è quella
    for (const s of g) for (const a of s[3] === 9 ? E.filter(e => e.r.kind !== 'service' && Math.hypot(e.b[0] - s[0], e.b[1] - s[1]) < 1.5).map(e => Math.atan2(e.ux, e.uz)) : s[3] == null ? [] : [s[3]]) { const m = sotto(s, a); if (m) braccio(m.e, s[2] ? m.t - 2.6 : m.t, true); }
    // altrimenti si arriva fino al ciglio della via che si incrocia
    if (versi.length < 2) for (const e of E) { if (e.r.kind === 'service' && !solo || Math.abs((e.a[0] + e.b[0]) / 2 - G.x) > 160 + e.L || Math.abs((e.a[1] + e.b[1]) / 2 - G.z) > 160 + e.L || dentro(...e.a)) continue; let t = -1; for (let s = 0; s <= e.L; s += .5) if (dentro(e.a[0] + e.ux * s, e.a[1] + e.uz * s)) { t = s; break; } if (t < 0 && dentro(...e.b)) t = e.L; if (t < 0) continue;
      if (solo && g.every(s => Math.abs(-(s[0] - e.a[0]) * e.uz + (s[1] - e.a[1]) * e.ux) > e.r.w / 2)) continue;
      if (!solo) { // si avanza finché due metri più in là non comincia la carreggiata dell'altra via
        const traversa = s => { const x = e.a[0] + e.ux * s, z = e.a[1] + e.uz * s; return E.some(o => { if (o.r === e.r || o.r.kind === 'service' || Math.abs(o.ux * e.ux + o.uz * e.uz) > .82) return false; const dx = x - o.a[0], dz = z - o.a[1], u = dx * o.ux + dz * o.uz; return u > -1 && u < o.L + 1 && Math.abs(dz * o.ux - dx * o.uz - (o.r.o || 0) * o.d) < o.r.w / 2; }); };
        while (t < e.L - .5 && !traversa(t + 2)) t += .5; while (t > .5 && traversa(t + 1.4)) t -= .5; }
      braccio(e, t, false); }
    // fasi: i bracci opposti insieme, gli altri uno alla volta
    const B = [...G.bracci].sort((a, b) => b.peso - a.peso || b.e.r.w - a.e.r.w); if (solo) { B.forEach(b => b.fase = 0); G.fasi = [{ verde: 40 }]; G.pausa = 14; }
    else for (const b of B) { if (b.fase >= 0) continue; const f = G.fasi.push({ verde: b.peso > 3 ? 28 : b.peso > 2 ? 22 : 16 }) - 1; for (const c of B) { const g = Math.abs(wrap(c.ang - b.ang)); if (c.fase < 0 && (g < .6 || g > 2.55)) c.fase = f; } }
    let t = 0; for (const f of G.fasi) { f.da = t; t += f.verde + GIALLO + SGOMBERO; } if (G.fasi.length === 1) G.pausa = 14; G.ciclo = t + (G.pausa || 0); G.sfasa = -Math.hypot(G.x, G.z) / ONDA;
    for (const b of G.bracci) { if (b.palo && Math.hypot(b.palo[0] - 252.9, b.palo[1] - 353.2) < .6) b.palo = [251.9, 352.35];   // Porta Romana: sul marciapiede, accanto all'arco dei pedoni (immagine di settembre 2025)
      if (b.palo) fuoriTrincea(b.palo);
      if (b.palo) A.traffic_signals.push([b.palo[0], b.palo[1], Math.atan2(-b.e.ux, -b.e.uz), 0, b, G]); const o = (b.e.r.o || 0) * (b.e.d || 1), w = b.e.r.w / 2, i = b.e.r.oneway ? o - w : o; if (b.palo) A.arresto?.push([b.e.a[0] + b.e.ux * b.t, b.e.a[1] + b.e.uz * b.t, b.ang, i, o + w, 1, 1]); }
    return G;
  });
}
/** 0 verde, 1 giallo, 2 rosso, 3 giallo lampeggiante (di notte, da mezzanotte alle sei e mezza). */
export function luceDi(G, f, t, ora) { if (ora < 6.5) return 3; const k = (((t + G.sfasa) % G.ciclo) + G.ciclo) % G.ciclo - G.fasi[f].da, v = G.fasi[f].verde; return k >= 0 && k < v ? 0 : k >= v && k < v + GIALLO ? 1 : 2; }
