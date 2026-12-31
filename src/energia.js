// Energia dei mezzi elettrici: quanta ne esce dalla batteria e quanta ne torna rallentando, dalle forze vere del moto (inerzia, aria, rotolamento, salita) col peso vero del mezzo.
// Rendimenti STIMATI su mezzi equivalenti: .88 dalla batteria alla ruota, .78 dalla ruota alla batteria. Il recupero non supera la potenza del motore né l'aderenza, sfuma sotto i 10 km/h
// e a batteria piena; il resto lo fanno i freni a disco.
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), G = 9.81, ANDATA = .88, RITORNO = .78, SERVIZI = 350, ROTOLA = .011, GIRANTI = 1.05;      // GIRANTI: ruote e rotore da mettere in moto insieme al mezzo
/** Batterie, kWh utili (capacità decise da noi, in linea con mezzi di quella taglia). */
export const CAPACITA = { saetta: 52, cittaev: 24, goccia: 58, utilev: 50, furgoncino: 90, pick: 170, crossover: 62, multipla: 60, poligono: 52, furgoneev: 75, motoev: 14, vespaev: 4.2, specialev: 9, quadri: 32 };
/** Rallentamento a gas lasciato, m/s²: forte da permettere la guida a un pedale solo. */
export const PEDALE = 2.7;
/** Potenza alla batteria in W (positiva = consuma). v m/s, a m/s², pend rad (positiva in salita), kW: potenza di picco del motore. */
export function potenza(v, a, { m, cx, kW, pend = 0, carica = 1, tira = true }) {
  const F = m * GIRANTI * a + cx * v * Math.abs(v) + ROTOLA * m * G * Math.sign(v) * Math.min(1, Math.abs(v)) + m * G * Math.sin(pend), P = F * v;
  if (P > 0) return SERVIZI + (tira ? Math.min(P, kW * 1150) / ANDATA : 0);
  const sfuma = cl((Math.abs(v) - .8) / 2, 0, 1) * cl((1 - carica) * 50 + .15, 0, 1);
  return SERVIZI - Math.min(-P, kW * 700, .45 * m * G * Math.abs(v)) * RITORNO * sfuma;
}
export function creaEnergia() {
  const st = { usata: 0, resa: 0, kW: 0, carica: .82, cap: 45, mezzo: null }, C = {}; let v0 = null, A = 0;
  return { st,
    /** m: massa kg; cx: forza dell'aria / v²; kW: potenza del motore; tira: il motore sta spingendo */
    passo(dt, mezzo, v, { m, cx, kW, pend = 0, aria = false, tira }) {
      if (st.mezzo !== mezzo) { st.mezzo = mezzo; st.usata = st.resa = st.kW = A = 0; v0 = null; st.cap = CAPACITA[mezzo] || 45; st.carica = C[mezzo] ??= .82; }
      const a = v0 === null ? 0 : cl((v - v0) / dt, -14, 14); v0 = v; if (aria) { st.kW *= .9; return; }
      A += (a - A) * Math.min(1, dt * 20); const W = potenza(v, A, { m, cx, kW, pend, carica: st.carica, tira }), kWh = W * dt / 3.6e6;
      if (W > 0) st.usata += kWh; else st.resa -= kWh; st.carica = C[mezzo] = cl(st.carica - kWh / st.cap, 0, 1); st.kW += (W / 1000 - st.kW) * Math.min(1, dt * 14);
    },
    /** Volo a eliche: potenza per reggere il peso (disco attuatore), salire e bucare l'aria. acceso 0..1; spinta: quante volte il peso; area dei dischi in m². Scendendo cala, ma le eliche non ricaricano. */
    vola(dt, mezzo, acceso, { m, v, vy, spinta = 1, area, cx }) {
      if (st.mezzo !== mezzo) { st.mezzo = mezzo; st.usata = st.resa = st.kW = 0; st.cap = CAPACITA[mezzo] || 30; st.carica = C[mezzo] ??= .9; } v0 = null;
      const F = m * G * spinta, vi = Math.sqrt(F / (2 * 1.2 * area)), indotta = vi / Math.sqrt(1 + (v / (2 * vi)) ** 2), W = SERVIZI + acceso * Math.max(F * indotta * .35, F * indotta + m * G * vy + .5 * cx * v ** 3) / .72, kWh = W * dt / 3.6e6;
      st.usata += kWh; st.carica = C[mezzo] = cl(st.carica - kWh / st.cap, 0, 1); st.kW += (W / 1000 - st.kW) * Math.min(1, dt * 6);
    }, zitta() { v0 = null; st.kW = 0; } };
}
