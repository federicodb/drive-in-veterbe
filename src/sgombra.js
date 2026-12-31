// Nessun confine invisibile, muretto o rete dentro una carreggiata: chi corre lungo la via si sposta sul ciglio, chi la attraversa si interrompe.
// Il confine nasce dalla pianta delle proprietà: sopra le gallerie, e dove la sede è più larga del rilevato, finiva di traverso alla strada. Il traffico non lo sentiva, chi gioca sì.
const Q = 24;
export function sgombra(carta) {
  const celle = new Map(); for (const r of carta.strade) if (r.car && r.ponte < 0 && r.kind !== 'steps' && r.kind !== 'proposed') for (let i = 1; i < r.p.length; i++) {
    const a = r.p[i - 1], b = r.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) continue; const w = r.w / 2, o = r.o || 0, R = w + Math.abs(o) + 1.5, s = { a, l, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, w, o };
    for (let u = Math.floor((Math.min(a[0], b[0]) - R) / Q); u <= (Math.max(a[0], b[0]) + R) / Q; u++) for (let v = Math.floor((Math.min(a[1], b[1]) - R) / Q); v <= (Math.max(a[1], b[1]) + R) / Q; v++) { const k = u * 4096 + v, c = celle.get(k); c ? c.push(s) : celle.set(k, [s]); } }
  const vicine = (x, z) => celle.get(Math.floor(x / Q) * 4096 + Math.floor(z / Q));
  /** Se x,z è dentro una carreggiata (più m): il segmento dove è più dentro, con di quanto e da che parte uscire. */
  const dentro = (x, z, m) => { let q = null; for (const s of vicine(x, z) || []) { const dx = x - s.a[0], dz = z - s.a[1], u = dx * s.ux + dz * s.uz; if (u < -.4 || u > s.l + .4) continue; const t = dz * s.ux - dx * s.uz - s.o, e = s.w + m - Math.abs(t); if (e > 0 && (!q || e > q.e)) q = { s, e, g: t < 0 ? -1 : 1 }; } return q; };
  const conto = { spostati: 0, tagliati: 0 };
  const passa = (p, z, m) => { // → tratti [punti, quote]
    let tocca = false; const P = [], O = [];
    for (let i = 0; i < p.length; i++) { if (i) { const a = p[i - 1], b = p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 1; k < n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; if (vicine(x, y)) { P.push([x, y]); O.push(z ? z[i - 1] + (z[i] - z[i - 1]) * t : 0); } } } P.push(p[i]); O.push(z ? z[i] : 0); }
    const N = P.map(([x, y]) => { let d; for (let g = 0; g < 4 && (d = dentro(x, y, m)); g++) { tocca = true; const f = (d.e + .02) * d.g; x -= d.s.uz * f; y += d.s.ux * f; } return d ? null : [x, y]; });
    if (!tocca) return [[p, z]]; conto.spostati++; const out = []; let a = [], b = [];
    const chiudi = () => { if (a.length > 1) out.push([a, z ? b : undefined]); a = []; b = []; };
    N.forEach((q, i) => { if (!q) { chiudi(); return; } const c = a.at(-1); if (c && [.2, .4, .6, .8].some(t => dentro(c[0] + (q[0] - c[0]) * t, c[1] + (q[1] - c[1]) * t, m - .25))) { conto.tagliati++; chiudi(); } if (!a.length || Math.hypot(q[0] - a.at(-1)[0], q[1] - a.at(-1)[1]) > .06) { a.push(q); b.push(O[i]); } }); chiudi(); return out; };
  carta.confine = carta.confine.flatMap(l => passa(l, null, .4).map(q => q[0]));
  carta.muri = carta.muri.flatMap(o => passa(o.p, o.z, .2).map(([p, z]) => ({ ...o, p, z }))); return conto;
}
/** Verde e carreggiate: dall'ortofoto si vede la chioma, non il piede. Un tronco dentro la carreggiata sta in realtà sul ciglio (si sposta al bordo se bastano due metri, altrimenti si toglie); un cespuglio si restringe perché non invada la corsia. */
export function sgombraVerde(carta) {
  const G = new Map(), C = 20, via = { spostati: 0, tolti: 0, ristretti: 0 };
  for (const r of carta.strade) if (r.car && r.kind !== 'steps' && r.kind !== 'proposed') for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < .05) continue; const q = [a[0], a[1], dx / l, dz / l, l, r.o || 0, r.w / 2]; for (let x = Math.floor((Math.min(a[0], b[0]) - 12) / C); x <= Math.floor((Math.max(a[0], b[0]) + 12) / C); x++) for (let z = Math.floor((Math.min(a[1], b[1]) - 12) / C); z <= Math.floor((Math.max(a[1], b[1]) + 12) / C); z++) { const k = x * 1e4 + z; (G.get(k) || G.set(k, []).get(k)).push(q); } }
  /** [distanza dal ciglio (negativa = in carreggiata), verso d'uscita] */
  const ciglio = (x, z) => { let m = [99, 0, 0]; for (const [ax, az, ux, uz, l, o, w] of G.get(Math.floor(x / C) * 1e4 + Math.floor(z / C)) || []) { const t = (x - ax) * ux + (z - az) * uz; if (t < -.5 || t > l + .5) continue; const s = (z - az) * ux - (x - ax) * uz - o, d = Math.abs(s) - w; if (d < m[0]) m = [d, -uz * Math.sign(s || 1), ux * Math.sign(s || 1)]; } return m; };
  // L'asse e la larghezza dicono dov'è la corsia; l'asfalto rilevato spesso è più largo. Un tronco sull'asfalto lungo una via va sul marciapiede o sul ciglio di terra più vicino, entro tre metri; se non c'è posto si toglie.
  const M = new Map(), metti = (r, k) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of r[0]) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } const o = { r, k, a, b, c, d }; for (let x = Math.floor(a / C); x <= Math.floor(c / C); x++) for (let z = Math.floor(b / C); z <= Math.floor(d / C); z++) { const n = x * 1e4 + z; (M.get(n) || M.set(n, []).get(n)).push(o); } };
  for (const p of carta.sup) metti(p.r, p.k === 'a' || p.k === 'b' ? 1 : 0); for (const r of carta.marc) metti(r, 0);      // nell'ordine in cui si dipingono: vale l'ultimo
  const dentro = (r, x, z) => { let s = false; for (const l of r) for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > z !== l[j][1] > z && x < (l[j][0] - l[i][0]) * (z - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) s = !s; return s; };
  const asfalto = (x, z) => { let v = false; for (const o of M.get(Math.floor(x / C) * 1e4 + Math.floor(z / C)) || []) if (x > o.a && x < o.c && z > o.b && z < o.d && !!o.k !== v && dentro(o.r, x, z)) v = !!o.k; return v; };
  // mai un tronco dentro una casa o su una scala
  const O = new Map(), occupa = r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of r[0]) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } const o = { r, a, b, c, d }; for (let x = Math.floor(a / C); x <= Math.floor(c / C); x++) for (let z = Math.floor(b / C); z <= Math.floor(d / C); z++) { const n = x * 1e4 + z; (O.get(n) || O.set(n, []).get(n)).push(o); } };
  for (const e of carta.edifici) if (e.r[0]?.length > 2) occupa(e.r); for (const g of carta.gradini) { const r = g.r || g; if (r[0]?.[0]?.length) occupa(r); else if (r.length > 2) occupa([r]); }
  const costruito = (x, z) => (O.get(Math.floor(x / C) * 1e4 + Math.floor(z / C)) || []).some(o => x > o.a && x < o.c && z > o.b && z < o.d && dentro(o.r, x, z)), FILO = .9;      // FILO: dal ciglio al centro del tronco
  const libero = (x, z) => ciglio(x, z)[0] >= FILO && !costruito(x, z) && !asfalto(x, z) && !asfalto(x + .3, z) && !asfalto(x - .3, z) && !asfalto(x, z + .3) && !asfalto(x, z - .3);
  via.asfalto = 0; via.via = 0;
  /** Il piede giusto di un albero: dov'è, spostato, o null. */
  const piede = (x, z) => { if (costruito(x, z)) { via.costruito = (via.costruito || 0) + 1; return null; } const [d, nx, nz] = ciglio(x, z); if (d >= FILO && (!asfalto(x, z) || d > 4.5)) return [x, z];
    if (d >= FILO && [3, 5, 7].every(q => asfalto(x + nx * q, z + nz * q))) { via.slargo = (via.slargo || 0) + 1; return [x, z]; }      // l'asfalto continua per metri oltre il tronco: è uno slargo alberato, non il bordo di una via
    for (let q = .3; q <= 3; q += .3) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (libero(X, Z)) { via.asfalto++; return [X, Z]; } } via.via++; return null; };
  carta.alberi = carta.alberi.flatMap(q => { if (q[2]) return [q]; const p = piede(q[0], q[1]); return p ? [[...p, ...q.slice(2)]] : []; });
  carta.chiome = carta.chiome.flatMap(([x, z, r, k]) => {
    let [d, nx, nz] = ciglio(x, z); if (d < .6 && k !== 3) { const q = .75 - d; if (q > 2.1) { via.tolti++; return []; } x += nx * q; z += nz * q; if (ciglio(x, z)[0] < .5) { via.tolti++; return []; } via.spostati++; return [[x, z, r, k]]; }
    if (k === 3 && d < r * 1.15 + .15) { r = (d - .15) / 1.15; if (r < .45) { via.tolti++; return []; } via.ristretti++; }
    return [[x, z, r, k]];
  }).flatMap(q => { if (q[3] === 3) return costruito(q[0], q[1]) ? [] : [q]; const p = piede(q[0], q[1]); return p ? [[...p, q[2], q[3]]] : []; }); return via;
}
