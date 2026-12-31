// Forze dell'ordine, solo logica (si prova senza browser: tools/test/legge.mjs). Da un fatto grave nasce una segnalazione; chi si ferma paga una multa, chi scappa sale di livello,
// chi arriva al terzo e viene preso esce a piedi dalla questura e ritrova il mezzo dopo un giorno di gioco. Valori iniziali, da tarare giocando.
export const SOGLIE = [3, 6, 10], NOMI = ['', 'Segnalato', 'Ricercato', 'Da arrestare'], GIORNO = 1440;
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), LIBERI = new Set(['ebike']);      // un mezzo resta sempre: non si rimane mai fermi
export function creaLegge(memoria) {
  const st = { punti: 0, livello: 0, fermo: 0, nascosto: 0, pulito: 0, fuga: 0, attiva: true, motivo: '' }; const seq = () => memoria.d.sequestri ||= {}; let ultimo = -9, ora = 0;
  const azzera = () => { st.punti = st.livello = st.fermo = st.nascosto = st.fuga = 0; };
  const sale = () => { let l = 0; for (const s of SOGLIE) if (st.punti >= s) l++; if (l > st.livello) { st.livello = l; st.nascosto = 0; return true; } return false; };
  return {
    st, azzera,
    /** tipo: 'urto' | 'passante'; v in m/s. Il primo fatto da solo non fa mai scattare la segnalazione. Torna true se il livello sale. */
    fatto(tipo, v) {
      if (!st.attiva || tipo === 'urto' && (v < 6 || ora - ultimo < 2)) return false; if (tipo === 'urto') ultimo = ora; const p = tipo === 'urto' ? 1 : v > 13.9 ? 4 : 2; st.pulito = 0; st.motivo = tipo === 'urto' && st.motivo ? st.motivo : tipo === 'urto' ? 'danni alle auto' : v > 13.9 ? 'investimento ad alta velocità' : 'investimento';
      st.punti = st.livello || st.punti > .4 ? st.punti + p : Math.min(p, SOGLIE[0] - .1); return sale();
    },
    /** q: { v, pattuglia: metri dalla più vicina, vista: qualcuno ti vede }. Torna null o { tipo: 'sale' | 'scende' | 'multa' | 'arresto', … } */
    passo(dt, q) {
      ora += dt; if (!st.attiva) { azzera(); return null; } st.pulito += dt;
      if (!st.livello) { if (st.pulito > 20) st.punti = Math.max(0, st.punti - dt * .06); if (!st.punti) st.motivo = ''; return null; }
      if (q.pattuglia < 60 && q.v > 5) { st.fuga += dt; if (st.fuga > 20) { st.fuga = 0; st.punti += 1; if (sale()) return { tipo: 'sale', livello: st.livello }; } }
      st.fermo = q.v < .7 && q.pattuglia < 13 ? st.fermo + dt : Math.max(0, st.fermo - dt * 2);
      if (st.fermo > 3) { const l = st.livello, importo = l === 2 ? 200 : /investimento/.test(st.motivo) ? 90 : 40, r = { tipo: l === 3 ? 'arresto' : 'multa', importo: l === 3 ? 0 : importo, motivo: st.motivo || 'guida pericolosa' }; azzera(); st.motivo = ''; return r; }
      st.nascosto = q.pattuglia > 200 && !q.vista ? st.nascosto + dt : Math.max(0, st.nascosto - dt * 3);
      if (st.nascosto > 45) { st.nascosto = 0; st.livello--; st.punti = st.livello ? SOGLIE[st.livello - 1] : 0; return { tipo: 'scende', livello: st.livello }; } return null;
    },
    /** Il mezzo resta sotto sequestro per un giorno di gioco. Torna false se non si può togliere (l'unico che resta). */
    sequestra(id, minuti = GIORNO) { if (!id || LIBERI.has(id)) return false; seq()[id] = minuti; return true; },
    chiuso: id => (seq()[id] || 0) > 0, manca: id => { const m = Math.ceil(seq()[id] || 0), h = Math.floor(m / 60); return h ? h + (h === 1 ? ' ora' : ' ore') : m + (m === 1 ? ' minuto' : ' minuti'); },
    /** Minuti di gioco passati: torna i mezzi appena restituiti. */
    trascorre(min) { const o = [], s = seq(); if (min > 0) for (const id in s) if ((s[id] -= min) <= 0) { delete s[id]; o.push(id); } return o; }
  };
}
