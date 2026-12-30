// Guida tollerante: guarda i veicoli davanti a chi gioca e, se la traiettoria ne sfiora uno, sposta di poco il mezzo verso il varco più vicino.
// Con le due ruote ci si infila fra le auto; con l'auto il sorpasso stretto riesce. Non guida al posto di chi gioca: agisce solo su ciò che si sta per toccare e cede a chi sterza dall'altra parte.
import { STYLES } from './vehicles.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x));

export function creaVarchi({ traffico, fleet, city }) {
  const L = [], E = { lato: 0, t: 9, frena: 0, x: 0, d: 0 }, zitto = () => { E.lato = E.x = 0; E.t = 9; E.d = E.frena = 0; return E; };
  /** g: { x, y, z, yaw, v, giro (rad/s), hw, hl, due, sterzo (-1..1, destra positiva) }. lato: velocità laterale consigliata in m/s, destra positiva; x, d: scarto e distanza del varco; frena: decelerazione (m/s²) che serve se il varco non c'è o non si fa in tempo a raggiungerlo. */
  return function cerca(g) {
    if (g.v < 3.5) return zitto();
    const s = Math.sin(g.yaw), c = Math.cos(g.yaw), MX = g.due ? 2.6 : 2.3, T = g.due ? 2.2 : 2, D = Math.max(9, g.v * T), marg = g.due ? .24 : .2, curva = -g.giro / Math.max(4, g.v) * .5; L.length = 0;
    const guarda = (v, S, sp) => {
      if (Math.abs(v.y - g.y) > 2.4) return; const dx = v.x - g.x, dz = v.z - g.z, av = dx * s + dz * c, k = Math.cos(v.yaw - g.yaw), j = Math.sqrt(Math.max(0, 1 - k * k)), lungo = S.L / 2 * Math.abs(k) + S.W / 2 * j, largo = S.W / 2 * Math.abs(k) + S.L / 2 * j, gap = av - lungo - g.hl;
      if (av < -lungo - g.hl || gap > D * 2) return; const avv = g.v - sp * k, t = gap <= 0 ? 0 : avv > .4 ? gap / avv : 9; if (t > T) return;
      const q = -dx * c + dz * s - curva * av * av + sp * Math.sin(g.yaw - v.yaw) * t; if (Math.abs(q) > MX + largo + g.hw + .5) return; L.push([q - largo - g.hw - marg, q + largo + g.hw + marg, t, Math.max(0, gap), Math.max(0, avv)]);
    };
    for (const o of traffico.auto) if (o.via && !o.urto && Math.abs(o.v.x - g.x) < 90 && Math.abs(o.v.z - g.z) < 90) guarda(o.v, o.S_, o.sp);
    fleet.vicinoSosta(g.x, g.z, v => { if (v.col && !v.smossa) guarda(v, STYLES[v.style], 0); }, Math.min(48, D + 5));
    let t = 9, d = 0, w0 = 0; for (const o of L) if (o[0] < 0 && o[1] > 0 && o[2] < t) { t = o[2]; d = o[3]; w0 = o[4]; } if (t > 8) return zitto();
    // i bordi degli ingombri sono i soli punti in cui può cominciare un varco
    let m = null; for (const o of L) for (const x of [o[0] - .01, o[1] + .01]) { if (Math.abs(x) > MX || m !== null && Math.abs(x) >= Math.abs(m)) continue; let ok = true; for (const q of L) if (x > q[0] && x < q[1] && q[2] < t + 1) { ok = false; break; } if (ok) for (const a of [.4, 1]) { const w = x + Math.sign(x) * g.hw, X = g.x + s * d * a - c * w, Z = g.z + c * d * a + s * w; if (city.solidAt(X, Z)) ok = false; } if (ok) m = x; }
    const M = g.due ? 3.2 : 1.6, serve = d > .3 ? w0 * w0 / (2 * d) : 0; E.t = t; E.d = d; E.frena = serve > 3.5 && (m === null || Math.abs(m) / M > t * .85) ? Math.min(11, serve * 1.2) : 0; if (m === null) { E.lato = E.x = 0; return E; }
    const contro = g.sterzo * m < -.02 ? .15 : 1; E.x = m * contro; E.lato = cl(m / Math.max(.3, t * .75), -M, M) * contro * cl(g.v / 8, .4, 1); return E;
  };
}
