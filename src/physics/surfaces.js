// Fondo stradale: attrito e micro-rilievo letti dalla STESSA mappa che colora il suolo (tM: R basolato, G terra/erba, B acqua).
// La quota d'acqua usa la formula dello shader del suolo (textures.js → wet), quindi dove si vede il riflesso (fase 08) il grip cala davvero.
import { LATO, FILARI } from '../procedurali.js';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

//                  asciutto  bagnato  rotolamento  slip di picco: long., lat.  ampiezza micro-rilievo (m)
export const FONDI = {
  asfalto:   { mu: .95, wet: .50, crr: .012, kp: .10, ap: .13, amp: .0025 },
  basolato:  { mu: .75, wet: .38, crr: .020, kp: .13, ap: .16, amp: .011 },
  pietra:    { mu: .80, wet: .45, crr: .016, kp: .12, ap: .15, amp: .004 },
  sterrato:  { mu: .58, wet: .42, crr: .050, kp: .20, ap: .22, amp: .020 },
  erba:      { mu: .48, wet: .30, crr: .085, kp: .22, ap: .24, amp: .026 }
};

/** surface(x,z,y) → { k, fondo, wet 0..1, mu, crr, kp, ap, amp } */
export function makeSurface(city) {
  return (x, z, y) => {
    const u = city.surface(x, z, y), k = u.k.replace(' bagnato', ''), F = FONDI[k] || FONDI.asfalto;
    const w = k === 'pietra' || !city.mapAt ? (u.wet ? 1 : 0) : ss(.25, .75, city.mapAt(x, z)[2] * city.shared.uWet.value * 1.5);
    return { ...F, k: u.lastre ? u.k.replace('basolato', 'lastre') : u.k, fondo: k, wet: w, mu: mix(F.mu, F.wet, w) };
  };
}

/** Micro-rilievo in metri dalla mappa di altezza delle texture (canale B): le fughe che si vedono sono quelle che si sentono. */
export function makeRelief(T) {
  const basoli = T.basoli.alt, asphalt = T.asphalt.alt, earth = T.earth.alt;   // altezze lette una volta dalla scheda video
  const at = (m, u, v) => { const i = Math.floor((u - Math.floor(u)) * m.n) % m.n, j = Math.floor((v - Math.floor(v)) * m.n) % m.n; return m.h[j * m.n + i] - .6; };
  const B = LATO.basoli, A = LATO.asphalt, E = LATO.earth;
  // stessa rotazione, scala e "pesca" dei filari dello shader (textures.js)
  const fr = x => x - Math.floor(x), caso = (x, y) => { let a = fr(x * .1031), b = fr(y * .1031), c = fr(x * .1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); };
  const { r: R, t: TR } = FILARI.basoli, pesca = (x, z) => { const y = z / B * R, f = Math.floor(y), u = x / B * TR + caso(f, 3) * TR, k = Math.floor(u); return at(basoli, (Math.floor(caso(k, f) * TR * .9999) + u - k) / TR, (Math.floor(caso(f + 17.3, k + 71.9) * R * .9999) + y - f) / R); };
  const one = (x, z, f) => f === 'basolato' ? pesca(.946 * x + .324 * -z, .324 * x + .946 * z)
    : f === 'sterrato' || f === 'erba' ? at(earth, x / E, z / E) : at(asphalt, x / A, z / A);
  // la gomma "inviluppa" il rilievo su ~14 cm d'impronta: media di tre campioni lungo il moto
  return (x, z, fx, fz, s) => s.amp * (one(x, z, s.fondo) + one(x + fx * .07, z + fz * .07, s.fondo) + one(x - fx * .07, z - fz * .07, s.fondo)) / 3;
}
