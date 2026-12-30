// Cadute: poche leggi, le stesse per tutti. Quantità di moto (chi pesa meno prende più velocità), rovesciamento attorno al baricentro, volo libero, strisciata con attrito costante.
// Vale per i passanti investiti, per chi viene sbalzato di sella e per i mezzi a due ruote che vanno giù. Niente sangue: ci si fa male quanto basta per restare un po' a terra.
import * as THREE from 'three';
import { creaRientro } from './rientro.js';

const g = 9.81, BAR = .95, RI2 = .23, cl = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const MASSA = 72;                                      // una persona adulta vestita, kg (STIMATO: media)
const MU = { corpo: .62, mezzo: .48 };                        // abiti sull'asfalto; plastica e metallo sull'asfalto

/** Urto anelastico: quanta velocità prende chi viene colpito e quanta ne perde chi colpisce. */
export const scambio = (v, massa, m = MASSA) => ({ preso: v * massa / (massa + m), perso: v * m / (massa + m) });

/** Corpo che cade. vx,vz: velocità dopo l'urto; alto: quota del colpo (sotto il baricentro spazza le gambe, sopra spinge avanti il busto). */
export function corpo({ x, z, y, vx, vz, vy = 0, alto = BAR, yaw, dv = Math.hypot(vx, vz) }) {
  const v = Math.hypot(vx, vz), f = v < .05 || Math.sin(yaw) * vx + Math.cos(yaw) * vz >= 0 ? 1 : -1, o = cl((alto - BAR) * dv / RI2, -5.2, 5.2);
  return { x, z, base: y, h: BAR, vx, vz, vy, f, yaw, meta: v < .05 ? yaw : Math.atan2(vx * f, vz * f), th: 0, om: Math.abs(o) < 1.1 ? (o < 0 ? -1.1 : 1.1) : o, dv, t: 0, terra: 0, resta: Math.min(13, 1.3 + .8 * dv), su: 0, lato: Math.random() < .5 ? -1 : 1, botta: 0 };
}
const sostegno = th => .13 + (BAR - .13) * Math.abs(Math.cos(th));
/** Un passo. suolo(x,z): quota; solido(x,z): muro. Torna true quando è di nuovo in piedi. */
export function passo(q, dt, suolo, solido, mu = MU.corpo) {
  q.t += dt; const X = q.x + q.vx * dt, Z = q.z + q.vz * dt; if (solido(X, Z)) { q.vx *= -.12; q.vz *= -.12; q.om *= .5; } else { q.x = X; q.z = Z; }
  q.yaw += wrap(q.meta - q.yaw) * (1 - Math.exp(-dt * 7));
  const b = suolo(q.x, q.z); q.h += q.base - b; q.base = b; q.botta = 0;
  if (q.su > 0) { q.su += dt; const k = Math.min(1, q.su / 1.9), e = k * k * (3 - 2 * k); q.th = q.th0 * (1 - e); q.h = sostegno(q.th); q.vx = q.vz = 0; return k >= 1; }
  q.vy -= g * dt; q.h += q.vy * dt; const s = sostegno(q.th), giu = Math.abs(Math.sin(q.th)) > .985;
  if (q.h <= s) {
    q.h = s; const v = Math.hypot(q.vx, q.vz), colpo = Math.max(0, -q.vy); if (colpo > 1.2) q.botta = colpo;
    const a = (giu ? mu : mu * .7) * (g * dt + (colpo > 1.2 ? colpo * 1.1 : 0)), k = v > a ? 1 - a / v : 0; q.vx *= k; q.vz *= k; q.vy = colpo > 1.6 ? colpo * .16 : 0;
    if (!giu) q.om = (q.om + 1.5 * g / 1.72 * Math.sin(q.th) * (Math.cos(q.th) < 0 ? -1 : 1) * dt) * Math.exp(-dt * 1.6); else { const m = (Math.round(q.th / Math.PI - .5) + .5) * Math.PI; q.th += (m - q.th) * (1 - Math.exp(-dt * 12)); q.om *= Math.exp(-dt * 14); if (Math.abs(q.om) < .2) q.om = 0; }
    if (giu && v < .15) { q.terra += dt; if (q.terra > q.resta) { q.th = wrap(q.th); q.th0 = q.th; q.su = 1e-3; } }
  }
  const p = q.th; q.th += q.om * dt; const m = (Math.floor(p / Math.PI) + .5) * Math.PI;                 // il suolo ferma il rovesciamento quando si è lunghi distesi
  if (q.h <= sostegno(p) + .12 && Math.abs(p) > .4 && (p - m) * (q.th - m) <= 0) { q.botta = Math.max(q.botta, Math.abs(q.om) * .6); q.th = m; q.om *= -.10; }
  return false;
}
const _a = new THREE.Vector3(), _q = new THREE.Quaternion(), _w = new THREE.Quaternion();
/** Mette in scena il corpo: ruota attorno al baricentro, non ai piedi. */
export function posa(q, G) {
  G.rotation.set(q.f * q.th, q.yaw, 0, 'YXZ'); _a.set(0, BAR, 0).applyEuler(G.rotation); G.position.set(q.x - _a.x, q.base + q.h - _a.y, q.z - _a.z);
}
/** Braccia e gambe non restano sull'attenti: in volo si aprono, a terra si piegano, rialzandosi tornano a posto. Da chiamare dopo animate. */
export function abbandona(M, q) {
  const k = (q.su > 0 ? 1 - Math.min(1, q.su / 1.7) : Math.min(1, q.t / .28)), v = Math.min(1, q.dv / 9), B = M.bones, l = q.lato, G = M.G; if (k < .02) return; G.updateMatrixWorld(true);
  const gira = (n, x, y, z, a) => { const o = B[n]; if (!o) return; _a.set(x, y, z).applyQuaternion(G.quaternion); o.parent.getWorldQuaternion(_q); _w.copy(_q).invert().multiply(new THREE.Quaternion().setFromAxisAngle(_a, a * k)).multiply(_q); o.quaternion.premultiply(_w); o.updateMatrixWorld(true); };
  const osc = q.terra ? 0 : Math.sin(q.t * 11) * .22 * v, A = l > 0 ? 'l' : 'r', C = l > 0 ? 'r' : 'l', s = l > 0 ? 1 : -1;
  gira('thigh_' + A, 1, 0, 0, -.75 - osc); gira('calf_' + A, 1, 0, 0, 1.15); gira('thigh_' + C, 1, 0, 0, -.16 + osc); gira('calf_' + C, 1, 0, 0, .35);
  const av = q.f > 0 ? 1.25 : .35;   // chi cade in avanti mette le mani, all'indietro le braccia si aprono
  gira('upperarm_' + A, 1, 0, 0, -av); gira('upperarm_' + A, 0, 0, 1, s * (.25 + .4 * v)); gira('lowerarm_' + A, 1, 0, 0, -.8); gira('upperarm_' + C, 1, 0, 0, -av * .55); gira('upperarm_' + C, 0, 0, 1, -s * (.12 + .3 * v)); gira('lowerarm_' + C, 1, 0, 0, -.5); gira('spine_02', 0, 1, 0, .28 * l); gira('neck_01', 0, 0, 1, .2 * l);
}

/** Un mezzo a due ruote che va giù: si corica dal lato in cui pendeva e striscia; chi guidava lascia la sella con la velocità che aveva e diventa un corpo articolato (bambola.js).
 *  o: { soglia, persona(): M, lancia(M, dati): bambola, rimetti(R), suolo, suono(forza) } */
export function cadutaMezzo(o) {
  let c = null;
  const S = {
    get attiva() { return !!c; }, get sbalzato() { return !!c?.R; }, get stato() { return c; }, get guida() { return !c?.R; },
    /** dv: velocità persa di colpo; v: velocità prima; pende: piega del momento. */
    prova(dv, v, pende, yaw) {
      if (c || dv < o.soglia) return false; const l = Math.abs(pende) > .06 ? Math.sign(pende) : Math.random() < .5 ? -1 : 1, s = Math.sin(yaw), k = Math.cos(yaw);
      c = { l, th: Math.abs(pende), om: .5 + .16 * dv, gir: 0, vg: l * cl(.10 * v, 0, 2.2), t: 0, su: 0, terra: 0, resta: .35, R: null, cam: 0 };
      // il mezzo si ferma, il corpo no: prosegue quasi alla velocità di prima; il manubrio lo trattiene in basso e lo fa ruotare in avanti
      const u = Math.min(v, 22) * .85, lat = l * (.5 + .05 * v), M = o.persona(); if (M) { c.R = o.lancia(M, { vel: { x: s * u + k * lat, y: .5 + .07 * v, z: k * u - s * lat }, om: cl(.35 * dv, 0, 4), dv: u, resta: cl(.3 + .045 * u, .35, 1.2), yaw }); if (c.R) { c.R.sella = true; } } return true;
    },
    /** Un passo fisico; v è la velocità del mezzo, torna quella nuova. */
    passo(dt, v, umido) {
      if (!c) return v; c.t += dt; const giu = c.th > 1.2;
      if (!c.su) { c.om += g / .62 * Math.sin(c.th + .03) * dt; c.th += c.om * dt; if (c.th > 1.38) { if (c.om > 1.5) o.suono(Math.min(.9, .25 + c.om * .09)); c.th = 1.38; c.om *= -.16; } c.gir += c.vg * dt; c.vg *= Math.exp(-dt * (Math.abs(v) < .4 ? 6 : 1.1)); }
      const a = (giu ? MU.mezzo * (umido ? .7 : 1) : .16) * g * dt; v = Math.abs(v) > a ? v - Math.sign(v) * a : 0; if (giu && !v) c.terra += dt;
      if (!c.su && c.terra > c.resta && (!c.R || c.rientro?.tiene)) { c.su = 1e-3; c.gir0 = wrap(c.gir); } if (c.su) { c.su += dt / (c.R ? .95 : .8); const k = 1 - Math.min(1, c.su), e = k * k * (3 - 2 * k); c.th = 1.38 * e; c.gir = c.gir0 * e; }   // il mezzo si rialza solo quando qualcuno lo tira su
      if (c.su >= 1 && !c.R) c = null; return v;
    },
    /** Mette in scena: G è il mezzo già in posizione e rotazione da fermo; piega e quota si sommano. */
    scena(G, pi, y, le, dt) { if (!c) return; const k = cl(c.t / .15, 0, 1), R = c.R; G.rotation.set(-pi, y + c.gir, -le * (1 - k) - c.l * c.th * k, 'YXZ'); G.position.y += .17 * Math.sin(Math.min(1.571, c.th)); if (!R?.finita) return;
      // di nuovo in piedi: torna al suo mezzo, lo rialza e risale
      c.rientro ||= creaRientro(R, { suolo: o.suolo, modo: o.modo?.() || 'cavallo', lato: c.l, corsa: o.corsa }); if (c.rientro.passo(G, y + c.gir, c.su >= 1, dt)) { o.rimetti(R); c.R = null; } },
    chiudi() { if (c?.R) o.rimetti(c.R); c = null; }
  };
  return S;
}
