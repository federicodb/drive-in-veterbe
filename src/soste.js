// Mezzi in sosta che vanno e vengono. I posti sono quelli che le foto aeree dal 2014 al 2023 mostrano occupati (tools/carta/soste.py, sostebuone.py):
// a cui si aggiungono le auto viste in una sola annata, le vie e i parcheggi descritti da OpenStreetMap (soste_viste.py, soste_fila.py); posizione e orientamento non cambiano mai, cambia chi ci sta. Ogni posto ha i suoi turni di qualche ora (STIMATI); il ricambio avviene solo dove nessuno guarda.
import * as THREE from 'three';
import { H } from './city.js';
import { inPiazzaGesu } from './piazzagesu.js';
import { STYLES, CARR, fleetPick, duePick } from './vehicles.js';

// nei vicoli del centro stanno le auto piccole
const PICCOLE = ['pandanuova', 'uno', 'cinquecento', 'pandatre', 'p206', 'k11', 'punto', 'panda', 'cinquecento', 'smart'];
const QE = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ');

export function creaSoste({ city, world, RAPIER, fix, fleet }) {
  const chiesto = new URLSearchParams(self.location?.search || '').get('seme'), seme = chiesto ? +chiesto >>> 0 : Math.random() * 4294967296 >>> 0;
  const caso = (i, n) => { let h = seme ^ Math.imul(i + 1, 0x9E3779B1) ^ Math.imul(n + 7, 0x85EBCA6B); h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h = Math.imul(h ^ h >>> 12, 0x297A2D39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
  const suTerrenoBuono = s => {
    const [x, z, a] = s;
    if (inPiazzaGesu(x, z)) return false;
    if (city.pub && city.pub(x, z) === 0) return false; // mai parcheggiare su aiuole o prati verdi
    const sn = Math.sin(a), cs = Math.cos(a);
    const dyLat = Math.abs(H(x + cs * .85, z - sn * .85) - H(x - cs * .85, z + sn * .85));
    const dyLon = Math.abs(H(x + sn * 1.4, z + cs * 1.4) - H(x - sn * 1.4, z - cs * 1.4));
    if (dyLat > .24 || dyLon > .42) return false; // mai su scarpate o pendii ripidi
    return true;
  };
  // Stalli reali extra su Piazza della Trinità / Via San Giovanni Decollato (parcheggio del centro sempre attivo giorno e notte)
  const SOSTE_TRINITA = [
    // Fila nord-est davanti ai palazzi (a pettine verso il centro piazza)
    [-438.5, -135.2, 2.35, 1], [-435.7, -137.4, 2.35, 1], [-432.9, -139.6, 2.35, 1], [-430.1, -141.8, 2.35, 1],
    [-427.3, -144.0, 2.35, 1], [-424.6, -146.3, 2.35, 1], [-422.2, -149.0, 2.45, 1],
    // Fila centrale sul lato dell'aiuola alberata (fuori corsia di transito)
    [-445.2, -139.5, 2.30, 1], [-442.4, -141.8, 2.30, 1], [-437.2, -144.5, 2.30, 1], [-434.4, -146.8, 2.30, 1],
    [-431.8, -149.8, 2.35, 1], [-428.8, -152.2, 2.35, 1],
    // Lato chiesa / ingresso nord-ovest
    [-449.5, -138.2, 2.25, 1], [-446.8, -134.8, 2.25, 1], [-443.8, -131.8, 2.25, 1],
  ].filter(s => !city.solidAt?.(s[0], s[1]) && suTerrenoBuono(s));
  const baseSoste = (city.carta?.soste || []).filter(suTerrenoBuono);
  const righe = [...baseSoste, ...SOSTE_TRINITA.filter(s => !baseSoste.some(b => Math.hypot(b[0] - s[0], b[1] - s[1]) < 2.2))], C = 12, G = new Map(), k_ = (x, z) => Math.floor(x / C) + ',' + Math.floor(z / C);
  righe.forEach((s, i) => { const k = k_(s[0], s[1]); (G.get(k) || G.set(k, []).get(k)).push(i); });
  const vicini = (x, z) => { const o = [], a = Math.floor(x / C), b = Math.floor(z / C); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) o.push(...G.get(i + ',' + j) || []); return o; };
  const posti = righe.map((s, i) => { const [x, z, a] = s, tipo = s[3] & 3, giallo = s[3] & 8; let L = 5.4, W = 2.6; const sn = Math.sin(a), cs = Math.cos(a);
    for (const j of vicini(x, z)) if (j !== i) { const dx = righe[j][0] - x, dz = righe[j][1] - z, l = Math.abs(dx * sn + dz * cs), m = Math.abs(dx * cs - dz * sn); if (m < 1.2 && l > 2) L = Math.min(L, l - .3); else if (l < 2.5 && m > 1) W = Math.min(W, m - .35); }
    const r = city.nearRoad?.(x, z, r => r.car) || city.nearRoad?.(x, z), via = r && r.d < 9 ? r.r : null, dir = r ? r.a : a, par = Math.abs(Math.cos(dir - a)) > .8; let v = 0;   // in fila si guarda nel verso di marcia; a pettine si entra quasi sempre di muso
    if (par && via) { const destra = -(x - r.x) * Math.cos(dir) + (z - r.z) * Math.sin(dir) > 0, avanti = via.oneway ? via.oneway > 0 : destra; v = Math.cos(dir - a) > 0 === avanti ? 0 : Math.PI; }
    let bordo = null; if (par && r) { const l = Math.hypot(x - r.x, z - r.z) || 1, u = [(x - r.x) / l, (z - r.z) / l], ok = d => city.pub?.(x + u[0] * d, z + u[1] * d) === 2 && !city.solidAt(x + u[0] * d, z + u[1] * d) && !city.solidAt(x + u[0] * d + sn * 2, z + u[1] * d + cs * 2) && !city.solidAt(x + u[0] * d - sn * 2, z + u[1] * d - cs * 2); if (r.d > 1.5 && ok(1.5) && ok(2.4)) bordo = u; }
    return { i, s, x, z, a, bordo, tipo, giallo, L, W, par, v, stretta: !!tipo && (via?.w || 9) < 5.5, durata: 1.5 + 9 * (caso(i, 1) ** 1.6), fase: caso(i, 2) * 12, due: tipo && i % 13 === 7, m: [], turno: null, c: null }; });

  /** Quanti posti sono presi: di notte chi abita, di giorno il ricambio di negozi e uffici (sempre vivi giorno e notte; Piazza della Trinità quasi sempre piena). */
  const inTrinita = q => q.x > -465 && q.x < -415 && q.z > -172 && q.z < -125;
  const pieno = (h, q) => {
    if (inTrinita(q)) return .93; // Piazza della Trinità / San Giovanni Decollato: sempre piena di auto parcheggiate giorno e notte
    const notte = h >= 20.5 || h < 7, punta = h > 9 && h < 12.8 || h > 16.3 && h < 19.5;
    if (q.giallo) return .3;
    return Math.max(.68, Math.min(.94, (q.tipo ? notte ? .92 : punta ? .94 : .88 : notte ? .90 : punta ? .90 : .82) + (caso(q.i, 3) - .5) * .14));
  };
  const colliders = [], liberi = [];
  function solido(c, fermo) { // ingombro solo per i mezzi vicini a chi gioca
    const n = STYLES[c.style], h = (n.H - .1) / 2; let k = liberi.pop(); if (!k) { k = world.createCollider(RAPIER.ColliderDesc.cuboid(1, 1, 1).setFriction(.5), fix); colliders.push(k); }
    k.setHalfExtents({ x: n.W / 2 - .08, y: h, z: n.L / 2 - .05 }); k.setTranslation({ x: c.x, y: c.y + h + .05, z: c.z }); EU.set(-(c.pitch || 0), c.yaw, c.roll || 0); QE.setFromEuler(EU); k.setRotation({ x: QE.x, y: QE.y, z: QE.z, w: QE.w }); k.setEnabled(!(spente && c.centro)); if (fermo) c.palo = k; else c.col = k;
  }
  const molle = c => { const k = c.col || c.palo; if (k) { k.setEnabled(false); liberi.push(k); } c.col = c.palo = null; };
  city.ingombra = c => { molle(c); solido(c); };      // un'auto spostata da un urto si ferma dove è finita (urti.js)
  let spente = false, ore = 0, h0 = -1, giro = 0; const vaganti = [];

  const metti = (q, m, x, z, yaw, piega = 0) => { const n = STYLES[m.style]; if (!n) return; const s = Math.sin(yaw), c = Math.cos(yaw), b = n.fermo ? .6 : 1.25, t = n.fermo ? .1 : .75, yf = H(x + s * b, z + c * b), yr = H(x - s * b, z - c * b), yd = H(x + c * t, z - s * t), yl = H(x - c * t, z + s * t);
    q.m.push(fleet.fissa({ ...m, x, z, y: Math.max((yf + yr) / 2, n.fermo ? H(x, z) : -1e9), yaw, pitch: Math.atan2(yf - yr, 2 * b), roll: n.fermo ? piega : Math.atan2(yd - yl, 2 * t), rot: q.i, centro: !!q.tipo })); };
  const togli = q => { for (const c of q.m) if (c.smossa || Math.hypot(c.x - q.x, c.z - q.z) > 3) vaganti.push(c); else { fleet.libera(c); molle(c); } q.m.length = 0; };
  function occupa(q) {
    const n = q.turno;
    if (q.due) { // motorini e moto come li lascia la gente: distanze diverse, chi più avanti e chi storto, chi sul cavalletto di lato, ogni tanto uno messo per il lungo
      let k = -2.1 + caso(q.i, n * 9) * .5, j = 0; const sa = Math.sin(q.a), ca = Math.cos(q.a);
      while (k < 2.1 && j < 6) { const c = e => caso(q.i, n * 17 + j * 5 + e); if (c(1) > .16) { const m = duePick(c(2) * 9973 | 0), S = STYLES[m.style], storto = c(3) < .22 ? (c(4) - .5) * .95 : (c(4) - .5) * .24, d = (c(5) - .5) * .42, lungo = c(6) < .05, a = q.a + q.v + (lungo ? 0 : Math.PI / 2) + storto + (c(7) < .1 ? Math.PI : 0); if (lungo) k += .55;
          metti(q, m, q.x + sa * k - ca * d, q.z + ca * k + sa * d, a, S?.stampella || c(8) < .4 ? -(.09 + .07 * c(9)) : 0); if (lungo) k += .5; } k += .66 + c(10) * .42; j++; } return; }
    let m = fleetPick(caso(q.i, n * 3 + 11) * 9973 | 0); for (let k = 0; k < 6 && (STYLES[m.style].L > q.L || STYLES[m.style].W > q.W); k++) m = fleetPick(caso(q.i, n * 3 + 60 + k) * 9973 | 0);
    if (q.stretta || STYLES[m.style].L > q.L) m = { ...m, style: PICCOLE.map(s => CARR[s + '_a'] ? s : 'pandatre')[caso(q.i, n + 21) * 10 | 0] || m.style }; if (STYLES[m.style].L > q.L) m = { ...m, style: 'smart' };
    const contro = caso(q.i, n + 31) < (q.par ? 0 : .3) ? Math.PI : 0; const via = q.par && q.bordo && caso(q.i, n + 77) < .1 ? .62 : 0;     // divieto: uno su dieci sale con due ruote sul marciapiede, senza togliere spazio alla corsia
    metti(q, m, q.x + (via && q.bordo[0] * via), q.z + (via && q.bordo[1] * via), q.a + q.v + contro + (caso(q.i, n + 5) - .5) * .05);     // fra un'auto e l'altra balla un grado, non la posizione
  }
  /** Nuovo turno? Il posto resta com'è finché chi c'è non ha finito. */
  function rivedi(q, h) { const n = Math.floor((ore + q.fase) / q.durata); if (n === q.turno) return false; const prima = q.turno; q.turno = n; const vuole = caso(q.i, n * 2 + 1000) < pieno(h, q); if (prima !== null) togli(q); if (vuole && !occupato(q)) occupa(q); return true; }
  let miei = () => []; const occupato = q => { for (const c of miei()) if (Math.hypot(c.x - q.x, c.z - q.z) < 4) return true; for (const c of vaganti) if (Math.hypot(c.x - q.x, c.z - q.z) < 4) return true; return false; };

  const S = {
    posti, vaganti, seme, colliders, set miei(f) { miei = f; }, get presi() { return posti.reduce((s, q) => s + (q.m.length ? 1 : 0), 0); },
    /** h: ora del giorno; visto(x,z): quel punto è inquadrato? */
    update(h, px, pz, visto) {
      if (h0 >= 0) ore += (h - h0 + 24) % 24 > 12 ? 0 : (h - h0 + 24) % 24; h0 = h; giro++;
      const N = posti.length, b = Math.ceil(N / 120); for (let k = 0; k < b; k++) { const q = posti[(giro * b + k) % N], d = Math.hypot(q.x - px, q.z - pz);
        if (d > 26 && (d > 240 || !visto(q.x, q.z))) rivedi(q, h); }
      if (giro % 20 === 0) for (let i = vaganti.length - 1; i >= 0; i--) { const c = vaganti[i]; if (c.smossa || Math.hypot(c.x - px, c.z - pz) < 40 || visto(c.x, c.z)) continue; fleet.libera(c); molle(c); vaganti.splice(i, 1); }   // chi è stato urtato non resta per sempre di traverso
      if (giro % 12 === 1) for (const q of posti) { const vicino = Math.abs(q.x - px) < 90 && Math.abs(q.z - pz) < 90, lontano = !vicino && (Math.abs(q.x - px) > 115 || Math.abs(q.z - pz) > 115); for (const c of q.m) if (vicino && !c.col && !c.palo && !c.smossa) solido(c, STYLES[c.style].fermo); else if (lontano && (c.col || c.palo) && !c.smossa) molle(c); }
    },
    avvia(h) { h0 = h; ore = caso(1, 1) * 400; for (const q of posti) rivedi(q, h); }
  };
  Object.defineProperty(city, 'stalli', { configurable: true, get: () => posti.filter(q => !q.m.length).map(q => q.s) });
  /** Interruttore del menu: con false il centro storico resta senza mezzi in sosta (e senza i loro ingombri). */
  city.sosteCentro = v => { city.centroLibero = !v; spente = !v; fleet.centro(v); for (const q of posti) if (q.tipo) for (const c of q.m) (c.col || c.palo)?.setEnabled(v && !c.smossa); };
  S.avvia(12); return city.soste = S;
}
