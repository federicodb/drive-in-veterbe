// Guida automatica del quadricottero (si monta all'officina Bannella): con una meta scelta decolla, sale sopra i tetti della rotta, va dritto e atterra nello spiazzo libero più vicino.
// Chi vola ha sempre la precedenza: a comandi toccati il pilota aspetta, poi riprende da dove si è arrivati.
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), giro = a => Math.atan2(Math.sin(a), Math.cos(a)), LATO = 32, FRANCO = 11, PAUSA = 1.1;
export function creaPilota({ city, H, spiazzo, sotto, note, ce }) {
  let tetti = null, meta = null, posto = null, vicino = 0, pausa = 0, fase = '', D = 0, acceso = true;
  try { acceso = localStorage.getItem('viterbo-pilota') !== '0'; } catch { /* resta acceso */ }
  /** quota più alta di case e chiome per riquadro, dalle altezze rilevate; pronta una volta sola */
  function prepara() {
    tetti = new Map(); const metti = (x, z, y) => { const k = Math.floor(x / LATO) * 8192 + Math.floor(z / LATO); if (!(tetti.get(k) >= y)) tetti.set(k, y); };
    for (const b of city.B || []) for (let x = Math.floor(b.bb[0] / LATO); x <= Math.floor(b.bb[2] / LATO); x++) for (let z = Math.floor(b.bb[1] / LATO); z <= Math.floor(b.bb[3] / LATO); z++) metti((x + .5) * LATO, (z + .5) * LATO, b.topY + (b.t['tower:type'] || b.t.building === 'church' ? 14 : 4));   // colmi, campanili, comignoli
  }
  const cima = (x, z) => Math.max(H(x, z) + 24, tetti.get(Math.floor(x / LATO) * 8192 + Math.floor(z / LATO)) ?? -1e9) + FRANCO;
  /** quota da tenere fra qui e 'lungo' metri avanti, e quanto manca al primo punto più alto di noi */
  function rotta(s, ux, uz, lungo) { let y = -1e9, urto = 1e9; for (let d = 0; d <= lungo; d += 12) for (const l of [-14, 0, 14]) { const c = cima(s.x + ux * d - uz * l, s.z + uz * d + ux * l); if (c > y) y = c; if (c > s.y + FRANCO - 3 && d < urto) urto = d; } return { y, urto }; }
  const fuori = { gira: 0, vx: 0, vz: 0, vy: 0, su: true };
  return {
    ce, get acceso() { return acceso; }, get meta() { return meta; }, get posto() { return posto; },
    cambia() { acceso = !acceso; try { localStorage.setItem('viterbo-pilota', acceso ? '1' : '0'); } catch { /* idem */ } note(acceso ? 'Guida automatica accesa: scegli una meta e ti porta' : 'Guida automatica spenta: voli tu'); },
    get testo() { return !acceso ? 'Pilota spento' : !meta ? 'Pilota pronto: scegli una meta' : pausa > 0 ? 'Voli tu' : fase + (fase === 'In rotta' ? ' · ' + (D < 950 ? Math.round(D / 10) * 10 + ' m' : (D / 1000).toFixed(1).replace('.', ',') + ' km') : ''); },
    /** s: posizione, imbardata, velocità, mano (comandi toccati), meta scelta. Rende velocità da tenere e svolta -1..1 (positiva a sinistra), oppure null se vola la persona */
    passo(dt, s) {
      if (!ce() || !acceso) { meta = null; return null; }
      if (s.meta) { if (!meta || Math.hypot(meta.x - s.meta.x, meta.z - s.meta.z) > .5) { meta = { x: s.meta.x, z: s.meta.z }; posto = null; vicino = 0; pausa = 0; } }
      else if (meta && Math.hypot(meta.x - s.x, meta.z - s.z) > 30) meta = null;      // meta tolta in viaggio; vicino invece la tappa è già presa e resta da scendere
      if (!meta) return null; if (s.mano) { pausa = PAUSA; return null; } if ((pausa -= dt) > 0) return null;
      if (!tetti) prepara(); // lo spiazzo si riguarda da vicino: ringhiere e auto in sosta esistono solo attorno a chi gioca
      const dm = Math.hypot(meta.x - s.x, meta.z - s.z), passo = dm < 32 ? 2 : dm < 90 ? 1 : 0; if (!posto || passo > vicino) { vicino = passo; const [x, z] = spiazzo(meta.x, meta.z); posto = { x, z }; }
      const dx = posto.x - s.x, dz = posto.z - s.z; D = Math.hypot(dx, dz); if (D < 2.4 && s.posato) { meta = null; note('Atterrato'); return null; }
      const ux = D > .01 ? dx / D : 0, uz = D > .01 ? dz / D : 0, terra = H(s.x, s.z);
      if (D < 2.5 || D < 6 && s.y - terra < 9) {      // sopra lo spiazzo: si scende, sempre più piano
        fase = 'Atterra'; fuori.vx = dx * 1.4; fuori.vz = dz * 1.4; fuori.gira = 0; fuori.vy = s.v > 3 || s.y - terra < 5 && s.y - terra > 1 && sotto(s.x, s.z) ? 0 : -cl((s.y - terra) * .75, .7, 9); fuori.su = D > 2.4; return fuori;
      }
      const R = rotta(s, ux, uz, Math.min(D, 40 + s.v * 4.5)), err = giro(Math.atan2(dx, dz) - s.yaw), libero = R.urto - 26;
      // si parte appena il muso guarda la meta; si rallenta per girare, per arrivare e davanti a ciò che è ancora più alto
      const v = Math.min(s.vmax, Math.sqrt(2 * 9 * Math.max(0, D - 1)), Math.sqrt(2 * 9 * Math.max(0, libero)), D > 25 ? s.vmax * Math.max(0, Math.cos(err)) ** 3 : 9);
      fase = R.urto < 30 ? 'Sale sopra i tetti' : 'In rotta'; fuori.vx = ux * v; fuori.vz = uz * v; fuori.gira = D > 6 ? cl(err * 2.4, -1, 1) : 0; fuori.vy = cl((R.y - s.y) * 1.3, -7, 12); fuori.su = true; return fuori;
    }
  };
}
