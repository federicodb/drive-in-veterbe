// Tutto ciò che sta fermo in strada e non è una casa: tronchi, cespugli, pali, cartelli, lampioni, paletti, panchine, vasi, muri e ringhiere.
// Per ogni punto dice se lì può stare il centro di un'auto larga 1,6 m: 0 libero, 1 si sfiora, 2 si tocca. La mappa si prepara a riquadri di 32 m, solo dove serve.
const C = 32, N = 80, P = C / N, AUTO = .92, ARIA = .55;
export function creaIngombri(city, { giardini, lampioni, H }) {
  const G = new Map(), T = new Map(), A = city.carta?.arredi || {}, chi = (i, j) => (i + 512) * 1024 + j + 512;
  const punto = (x, z, r, tipo = 0) => { const k = chi(Math.floor(x / C), Math.floor(z / C)); let l = G.get(k); if (!l) G.set(k, l = []); l.push(x, z, r, tipo); };
  const tratto = (a, b, r, tipo) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / .6)); for (let i = 0; i <= n; i++) punto(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, r, tipo); };
  for (const t of giardini?.piante?.() || []) punto(t.x, t.z, t.k === 4 ? Math.min(1.1, t.s * .55) : .3);
  for (const k of ['traffic_signals', 'bollard', 'give_way', 'stop', 'bus_stop', 'bench', 'waste_basket', 'street_lamp', 'attraversamento', 'senso_unico', 'senso_vietato']) for (const q of A[k] || []) punto(q[0], q[1], k === 'bench' ? .7 : .2);
  for (const o of lampioni || []) if (!city.solidAt(o.x, o.z) && city.pub?.(o.x, o.z) !== 1) punto(o.x, o.z, .15);      // quelli appesi sopra la strada non ingombrano
  for (const q of city.vasi || []) punto(q[0], q[1], .55);
  for (const m of city.carta?.muri || []) for (let i = 0; i + 1 < m.p.length; i++) tratto(m.p[i], m.p[i + 1], .12, 1);
  // arredi modellati (fermate, pensiline, cassonetti): i lati dei triangoli fra il ginocchio e il tetto dell'auto
  for (const Z of city.arredo || []) for (let i = 0; i < Z.i.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const u = Z.i[i + a] * 3, v = Z.i[i + b] * 3, g = H(Z.p[u], Z.p[u + 2]); if (Math.max(Z.p[u + 1], Z.p[v + 1]) < g + .3 || Math.min(Z.p[u + 1], Z.p[v + 1]) > g + 1.7) continue; tratto([Z.p[u], Z.p[u + 2]], [Z.p[v], Z.p[v + 2]], .05, 0); }
  function riquadro(i, j) {
    const D = new Uint8Array(N * N), x0 = i * C, z0 = j * C;
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const l = G.get(chi(a, b)); if (!l) continue;
      for (let q = 0; q < l.length; q += 4) { const x = l[q] - x0, z = l[q + 1] - z0, R = l[q + 2] + AUTO, S = R + ARIA, muro = l[q + 3] ? 4 : 0; if (x < -S || z < -S || x > C + S || z > C + S) continue;
        for (let v = Math.max(0, Math.ceil((z - S) / P - .5)); v < N && (v + .5) * P <= z + S; v++) for (let u = Math.max(0, Math.ceil((x - S) / P - .5)); u < N && (u + .5) * P <= x + S; u++) { const d = Math.hypot((u + .5) * P - x, (v + .5) * P - z), k = v * N + u; if (d < l[q + 2] + .32) D[k] |= muro ? 32 : 16; if (d < R) D[k] |= 2 << (muro ? 2 : 0); else if (d < S) D[k] |= 1 << (muro ? 2 : 0); } } }
    return D;
  }
  /** muri: false dove si passa sopra o sotto (ponti, gallerie), e il muro è di un altro livello */
  const leggi = (x, z) => { const i = Math.floor(x / C), j = Math.floor(z / C), k = chi(i, j); let D = T.get(k); if (!D) { if (T.size > 400) T.clear(); T.set(k, D = riquadro(i, j)); } return D[(Math.min(N - 1, (z - j * C) / P | 0)) * N + Math.min(N - 1, (x - i * C) / P | 0)]; };
  const f = (x, z, muri = true) => { const v = leggi(x, z), n = v & 3, m = muri ? v >> 2 & 3 : 0; return Math.max(n > 1 ? 2 : n, m > 1 ? 2 : m); };
  /** uno spigolo dell'auto in questo punto tocca qualcosa? */
  f.punta = (x, z, muri = true) => !!(leggi(x, z) & (muri ? 48 : 16));
  /** ingombri grezzi attorno a un punto [x, z, raggio, muro], per le prove */
  f.vicini = (x, z, R = 4) => { const o = [], i = Math.floor(x / C), j = Math.floor(z / C); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const l = G.get(chi(a, b)) || []; for (let q = 0; q < l.length; q += 4) if (Math.abs(l[q] - x) < R && Math.abs(l[q + 1] - z) < R) o.push(l.slice(q, q + 4)); } return o; };
  return f;
}
