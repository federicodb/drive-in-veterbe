// Dalle misure e dal peso di un mezzo ai parametri del solver: stessa auto di base, scalata per massa, ruote e passo.
// L'origine del telaio sta sempre a 0,574 m da terra con le sospensioni a riposo, così il resto del gioco non cambia.
import { UTILITARIA } from './vehicle.js';

/** Rapporto finale e coppia ricavati dalla velocità massima vera: la quinta tocca il limitatore a vmax e lì il motore vince almeno aria e rotolamento. */
function motore(P, vmax) {
  if (!vmax) return P; const giri = P.redline * .985, T = P.torque; let i = 1; while (i < T.length - 1 && giri > T[i][0]) i++; const [a, A] = T[i - 1], [b, B] = T[i], c = A + (B - A) * (giri - a) / (b - a);
  const F = .5 * P.rho * P.Cd * P.A * vmax * vmax + .014 * P.mass * 9.81, serve = F * vmax * 1.08 / P.eff / (giri / 9.549), k = Math.max(.72, serve / c);
  return { ...P, final: giri / 9.549 * P.R / (vmax * 1.012) / P.gears.at(-1), torque: T.map(([n, c]) => [n, c * k]) };
}
/** Motore elettrico: una marcia sola, coppia piena da fermo e poi potenza costante. a = spunto m/s², kW = potenza (STIMATI su mezzi equivalenti). */
function elettrico(P, m) {
  const giri = P.redline, final = giri / 9.549 * P.R / (m.vmax * 1.012), T0 = m.elettrica.a * P.mass * P.R / final / P.eff, Pw = m.elettrica.kW * 9549, T = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, .985].map(k => [k * giri, Math.min(T0, Pw / Math.max(1, k * giri))]);
  return { ...P, Cd: m.cd || P.Cd, gears: [1], rev: 1, final, idle: 1, Ie: .02, engBrake: 60, torque: [...T, [giri, T.at(-1)[1] * .6], [giri * 1.03, 0]] };
}
/** Assetto rigido: molle più dure di k volte e ammortizzatori quasi a fine corsa; l'altezza da terra non cambia. Il centro di rollio sale: in curva la scocca resta piatta. */
function rigido(P, k) { return k ? { ...P, L0: P.L0 - .123 * (1 - 1 / k), kF: P.kF * k, kR: P.kR * k, cBump: P.cBump * Math.sqrt(k) * 1.6, cReb: P.cReb * Math.sqrt(k) * 1.5, arbF: P.arbF * k * 1.6, arbR: P.arbR * k * 1.6, rollCenter: .46 } : P; }
export function parametri(m, S) {
  return rigido(grezzi(m, S), m.rigida);
}
function grezzi(m, S) {
  return m.elettrica ? elettrico(base(m, S), m) : motore(base(m, S), m.vmax);
}
function base(m, S) {
  if (!m.corpo) return UTILITARIA; const U = UTILITARIA, r = m.massa / U.mass, q = m.coppia || 1, y = S.com ?? (S.H > 1.6 ? .08 : -.05), t = S.uno ? .09 : S.track, passo = S.wf - S.wr, rR = S.R / U.R;
  return {
    ...U, rev: 3.1, dietro: !!m.dietro, integrale: !!m.integrale, cambio: m.cambio, guida: m.guida || 0, sterza4: m.sterza4 || 0, derapa: !!m.derapa, presa: m.presa || 1, freni: m.freni || 1, stabile: m.stabile || 0, mass: m.massa, com: { x: 0, y: m.guida && !S.uno ? y - .13 : y, z: (S.wf + S.wr) / 2 + (m.guida && S.uno ? -.02 : .04) * passo }, inertia: { x: m.massa / 12 * (S.L ** 2 + S.H ** 2) * .88, y: m.massa / 12 * (S.L ** 2 + S.W ** 2) * .92, z: m.massa / 12 * (S.W ** 2 + S.H ** 2) * .95 },
    R: S.R, Iw: U.Iw * rR * rR * Math.max(.35, r ** .7), wheels: [{ x: -t, z: S.wf, front: true }, { x: t, z: S.wf, front: true }, { x: -S.track, z: S.wr }, { x: S.track, z: S.wr }],
    hardY: +(U.L0 - .123 + S.R - .574).toFixed(4), kF: U.kF * r, kR: U.kR * r, cBump: U.cBump * r, cReb: U.cReb * r, arbF: S.uno ? 0 : U.arbF * r * (S.H > 2.5 ? 2.2 : 1), arbR: U.arbR * r * (S.uno ? 5 : S.H > 2.5 ? 3 : 1), stopK: U.stopK * r, Fmax: U.Fmax * r, rollCenter: S.H > 2.5 ? .42 : S.uno ? .16 : U.rollCenter,
    torque: U.torque.map(([n, c]) => [n, c * q * rR]), Ie: U.Ie * q, engBrake: U.engBrake * q, brakeF: U.brakeF * r * rR, brakeR: U.brakeR * r * rR, handbrake: U.handbrake * r * rR, A: S.W * S.H * .88, Cd: S.H > 2 ? .55 : .34,
    rif: 2650 * r, frena: 2600 * r, passo, lock: S.lock || (passo < 2 ? .68 : .60)
  };
}
/** Collisori: scocca bassa e abitacolo, in mezze misure attorno all'origine del telaio. */
export const scocca = S => { const hx = S.W / 2 - .125, hz = S.L / 2 - .22, alto = S.H - .57, bus = S.H > 2.5; return { sotto: [hx, .24, hz], sopra: bus ? { h: [hx + .02, (alto - .42) / 2, hz + .06], c: [0, .36 + (alto - .42) / 2, 0] } : { h: [Math.max(.3, hx - .15), Math.max(.18, (alto - .47) / 2 - .02), S.L * .19], c: [0, .47 + (alto - .47) / 2 - .02, S.uno ? .45 : -S.L * .1] } }; };
