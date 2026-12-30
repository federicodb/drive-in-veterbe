// La partita: sfida in corso, medaglie e premi, distintivi, statistiche. Il gioco le passa ogni fotogramma cosa succede; qui si decide se è valso.
import { MEZZI, CLASSI, ABITI, PERSONE, PREMI, NOME_CLASSE } from './catalogo.js';
import { creaSfide } from './sfide.js';
import { compenso } from './bottega.js';

const cl = (x, a, b) => Math.min(b, Math.max(a, x)), somma = o => Object.values(o).reduce((a, b) => a + b, 0);
export const cronometro = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
export const MEDAGLIE = { oro: { nome: 'Oro', premi: 4 }, argento: { nome: 'Argento', premi: 3 }, bronzo: { nome: 'Bronzo', premi: 2 } };

/** Distintivi: q(d, x) torna [quanto, quanto serve]. sigla = ciò che sta inciso sulla medaglia. */
const km = (d, c) => (c === 'piedi' || c === 'gatto' ? d.st.km[c] || 0 : CLASSI[c].reduce((a, m) => a + (d.st.km[m] || 0), 0)) / 1000;
export const DISTINTIVI = [
  ['passi', 'Primi passi', 'Scopri il 3% di Viterbo', '3%', (d, x) => [x.scoperta * 100, 3]], ['quartiere', 'Di quartiere', 'Scopri il 10% di Viterbo', '10%', (d, x) => [x.scoperta * 100, 10]], ['cittadino', 'Cittadino', 'Scopri il 30% di Viterbo', '30%', (d, x) => [x.scoperta * 100, 30]], ['viterbese', 'Viterbese doc', 'Scopri il 60% di Viterbo', '60%', (d, x) => [x.scoperta * 100, 60]], ['tutta', 'Tutta la città', 'Scopri il 95% di Viterbo', '95%', (d, x) => [x.scoperta * 100, 95]],
  ['luoghi5', 'Con la guida in mano', 'Trova 5 luoghi', '5', (d, x) => [x.luoghi, 5]], ['luoghi', 'Memoria di pietra', 'Trova tutti i luoghi', 'tutti', (d, x) => [x.luoghi, x.luoghiTot]], ['porte', 'Chiavi della città', 'Raggiungi tutte le porte', 'porte', (d, x) => [x.porte, x.porteTot]], ['fontane', 'Mai a secco', 'Passa da 10 fontane', 'acqua', d => [d.st.fontane.length, 10]],
  ['prima', 'Si comincia', 'Completa una sfida', '1', d => [somma(d.medaglie), 1]], ['dieci', 'Ci hai preso gusto', 'Completa 10 sfide', '10', d => [somma(d.medaglie), 10]], ['trenta', 'Instancabile', 'Completa 30 sfide', '30', d => [somma(d.medaglie), 30]], ['oro', 'Cuore d’oro', 'Vinci una medaglia d’oro', 'oro', d => [d.medaglie.oro, 1]], ['oro10', 'Forziere', 'Vinci 10 medaglie d’oro', '10 ori', d => [d.medaglie.oro, 10]], ['tipi', 'Eclettico', 'Completa 8 tipi diversi di sfida', '8 tipi', d => [Object.keys(d.tipi).length, 8]],
  ['suole', 'Suole consumate', 'Cammina per 5 km', '5 km', d => [km(d, 'piedi'), 5]], ['pedali', 'Gambe buone', '20 km su bici, tavola o pattini', '20 km', d => [km(d, 'bici'), 20]], ['asfalto', 'Asfalto e basalto', '40 km al volante', '40 km', d => [km(d, 'auto'), 40]], ['vento', 'Vento in faccia', '20 km in sella a una moto', '20 km', d => [km(d, 'moto'), 20]], ['micio', 'Gatto di vicolo', '1 km da gatto', 'miao', d => [km(d, 'gatto'), 1]],
  ['cliente', 'Cliente fisso', 'Spendi in 10 botteghe diverse', '10', d => [d.st.clienti.length, 10]], ['mani', 'Mani in pasta', 'Monta 5 pezzi all’officina Bannella', '5', d => [Object.values(d.modifiche).reduce((a, m) => a + Object.keys(m).length, 0), 5]], ['mezzi', 'Parco mezzi', 'Usa 6 mezzi diversi', '6', d => [Object.keys(d.st.km).filter(k => MEZZI[k] && d.st.km[k] > 200).length, 6]], ['notte', 'Nottambulo', '5 km dopo il tramonto', 'luna', d => [d.st.notte / 1000, 5]], ['pioggia', 'Senza ombrello', '3 km sotto la pioggia', 'gocce', d => [d.st.pioggia / 1000, 3]], ['guanto', 'Guanti bianchi', '3 sfide «Patente alla mano»', '0 urti', d => [d.st.puliti, 3]], ['volo', 'Un secondo in aria', 'Resta in volo per un secondo', '1 s', d => [d.st.saltoMax, 1]], ['fermate', 'Prossima fermata', 'Servi 20 fermate d’autobus', 'bus', d => [d.st.soste, 20]], ['garage', 'Armadio pieno', 'Sblocca tutto', 'tutto', d => [d.sbloccati.length, PREMI.length]]
].map(([id, nome, come, sigla, q]) => ({ id, nome, come, sigla, q }));

export function creaPartita(g) { // g: ciò che offre il gioco (vedi play.js)
  const { memoria, nebbia, city, nav, H, segnali } = g, sfide = creaSfide({ city, nav, H, luoghi: segnali.luoghi, visto: nebbia.visto, memoria }), libero = new URLSearchParams(location.search).has('tutto');
  let corso = null, giro = 0, vicinoF = -1, daMostrare = [];
  const d = () => memoria.d, ha = id => libero || id === 'ebike' || id === 'quotidiano' || id === 'uomo1' || d().sbloccati.includes(id), miei = () => Object.keys(MEZZI).filter(ha), chiusi = () => PREMI.filter(p => !ha(p.id));
  const x = () => ({ scoperta: nebbia.frazione, luoghi: segnali.scoperti, luoghiTot: segnali.luoghi.length, porte: segnali.luoghi.filter(l => /^Porta /.test(l.n) && segnali.visto(l.n)).length, porteTot: segnali.luoghi.filter(l => /^Porta /.test(l.n)).length });
  function distintivi() { const e = x(); for (const b of DISTINTIVI) { if (d().distintivi[b.id]) continue; const [a, m] = b.q(d(), e); if (m > 0 && a >= m) { d().distintivi[b.id] = Date.now(); daMostrare.push(b); memoria.tocca(); } } if (daMostrare.length && g.avviso(daMostrare[0])) daMostrare.shift(); }

  /** Entra nella sfida: si parte dal suo punto di partenza, con il suo mezzo. */
  function comincia(s) {
    if (corso) lascia(true); corso = { s, t: 0, via: false, fermo: 0, mira: 0, urti: 0, salti: 0, oltre: 0, esito: null, x0: s.parte.x, z0: s.parte.z, pausa: false };
    if (s.classe !== 'piedi' && s.classe !== 'gatto') g.monta(s.classe, s.mezzo, !ha(s.mezzo)); if (s.mod === 'notte') g.ora(22.4); else if (s.mod === 'alba') g.ora(6.9); g.pioggia(s.mod === 'pioggia');
    g.porta(s.classe, s.parte, s.tappe[0]); g.tappe(s.classe, s.tappe); d().proposte = d().proposte.filter(q => q.id !== s.id); memoria.tocca(); g.nota(s.titolo + (s.nascosta ? ': cerca, il tempo parte quando ti muovi' : ': il tempo parte quando ti muovi'));
  }
  function lascia(zitto) { if (!corso) return; const c = corso; corso = null; g.tappe(c.s.classe, []); g.restituisci(); if (!zitto) g.nota('Sfida abbandonata'); }
  function fallisci(perche) { const c = corso; c.esito = { ok: false, perche, t: c.t }; g.tappe(c.s.classe, []); g.suono('no'); g.fine(c.s, c.esito); }
  function vinci() {
    const c = corso, s = c.s, T = s.tempi, m = c.t <= T.oro ? 'oro' : c.t <= T.argento ? 'argento' : 'bronzo'; d().medaglie[m]++; d().tipi[s.tipo] = (d().tipi[s.tipo] || 0) + 1; if (s.tipo === 'pulita') d().st.puliti++;
    const l = chiusi(), scelte = []; if (s.prestito && !ha(s.mezzo)) scelte.push(s.mezzo); const fam = ['mezzo', 'abito', 'mezzo', 'persona']; { const sc = m === 'oro' ? l.filter(p => p.scuderia && !scelte.includes(p.id)) : []; if (sc.length) scelte.push(sc[Math.floor(Math.random() * sc.length)].id); }   // i mezzi della Bannella Racing si vincono solo con l'oro, e con l'oro ce n'è sempre uno
    for (let i = 0; scelte.length < Math.min(MEDAGLIE[m].premi, l.length) && i < 60; i++) { const q = l.filter(p => !scelte.includes(p.id) && !p.scuderia && (i > 12 || p.fam === fam[(i + scelte.length) % 4])); if (q.length) scelte.push(q[Math.floor(Math.random() * q.length)].id); }
    d().premio = scelte.length ? { scelte, medaglia: m, titolo: s.titolo } : null; const soldi = compenso(s, m); c.esito = { ok: true, medaglia: m, t: c.t, soldi }; g.incassa(soldi); memoria.scrivi(); g.tappe(s.classe, []); g.suono('si'); distintivi(); g.fine(s, c.esito);
  }
  const attiva = () => corso && !corso.esito && g.modo() === corso.s.classe && (g.variante(corso.s.classe) === corso.s.mezzo || corso.s.classe === corso.s.mezzo);

  return {
    sfide, ha, miei, chiusi, comincia, lascia, distintivi, dati: x, get corso() { return corso; }, get libero() { return libero; },
    /** Chiude la schermata del risultato: la sfida finita non c'è più, il mezzo in prestito torna indietro se non l'hai scelto. */
    archivia() { corso = null; g.restituisci(); }, riprova() { const s = corso?.s; corso = null; if (s) comincia(s); },
    riscatta(id) { const p = d().premio; if (!p || !p.scelte.includes(id)) return null; d().sbloccati.push(id); d().premio = null; const q = PREMI.find(k => k.id === id); memoria.scrivi(); distintivi(); return q; },
    /** Il giocatore è sulla tappa: è davvero fatta? Torna true quando si può passare alla prossima. */
    tappa(t, dd, dt, v) {
      if (!corso || corso.esito) return true; if (!attiva()) return false; const c = corso;
      if (t.sosta) { if (Math.abs(v) < .7) { if ((c.fermo += dt) > t.sosta) { c.fermo = 0; d().st.soste++; return true; } } else c.fermo = 0; return false; }
      if (t.guarda) { const { p, f } = g.sguardo(), a = Math.atan2(t.guarda[0] - p.x, t.guarda[1] - p.z) - Math.atan2(f.x, f.z); if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .3) { if ((c.mira += dt) > 1.1) { c.mira = 0; g.suono('scatto'); return true; } } else c.mira = 0; return false; }
      return true;
    },
    raggio(t, base) { return t?.sosta ? 8 : t?.guarda ? 9 : corso?.s.nascosta ? Math.max(base, corso.s.classe === 'gatto' ? 2.5 : 5) : corso && corso.s.mezzo === 'autobus' ? 6 : corso ? base * 1.35 : base; },
    arrivo(fatte, tot) { const c = corso; if (!c || c.esito) return false; if (fatte < tot) return true; if (c.s.salti && c.salti < c.s.salti) { fallisci('Salti riusciti: ' + c.salti + ' di ' + c.s.salti); return true; } vinci(); return true; },
    urto(forte = true) { if (!corso || corso.esito || !attiva()) return; corso.urti++; if (corso.s.vincoli && corso.via && forte) fallisci('Un urto: qui non se ne perdonano'); },
    salto(t) { const s = d().st; if (t > .45) { s.salti++; memoria.tocca(); } if (t > s.saltoMax) s.saltoMax = +t.toFixed(2); if (corso && !corso.esito && corso.s.salti && t > .45) { corso.salti++; g.nota('Salto ' + corso.salti + ' di ' + corso.s.salti); } },
    get nascosta() { return !!corso && !corso.esito && corso.s.nascosta; },
    /** e: { p, v, modo, mezzo, notte, pioggia, contromano, ztl } */
    aggiorna(dt, e) {
      const s = d().st, passo = e.v < 80 ? e.v * dt : 0, k = e.mezzo || e.modo; if (e.v > .3) { s.km[k] = (s.km[k] || 0) + passo; if (e.notte) s.notte += passo; if (e.pioggia) s.pioggia += passo; if (e.v * 3.6 > s.vmax) s.vmax = Math.round(e.v * 3.6); }
      if (++giro % 20 === 0) { nebbia.scopri(e.p.x, e.p.z); if (e.v > .3) memoria.tocca(6000); vicinoF = city.fountains.findIndex(f => Math.hypot(f[0] - e.p.x, f[1] - e.p.z) < 9); if (vicinoF >= 0 && !s.fontane.includes(vicinoF)) { s.fontane.push(vicinoF); memoria.tocca(); } } if (giro % 90 === 0) distintivi();
      const c = corso; if (!c || c.esito) return; if (!attiva()) { if (!c.pausa) { c.pausa = true; g.nota('Sfida sospesa: torna su «' + (MEZZI[c.s.mezzo]?.nome || NOME_CLASSE[c.s.mezzo]) + '»'); } return; } c.pausa = false;
      if (!c.via) { if (Math.hypot(e.p.x - c.x0, e.p.z - c.z0) > 2.2 || e.v > 1.2) c.via = true; else { c.x0 = e.p.x; c.z0 = e.p.z; } return; } c.t += dt;
      if (c.t > c.s.tempi.limite) return fallisci('Tempo scaduto'); const w = c.s.vincoli; if (w) { if (e.v * 3.6 > w.limite + 4) { if ((c.oltre += dt) > 1.2) return fallisci('Troppo veloce: il limite era ' + (w.limite - 5)); } else c.oltre = Math.max(0, c.oltre - dt); if (e.contromano && (c.contro = (c.contro || 0) + dt) > 2.5) return fallisci('Contromano'); if (!e.contromano) c.contro = 0; if (e.ztl) return fallisci('Sei entrato in ZTL accesa'); }
    },
    /** Riga di stato per il riquadro in alto: cosa fare, quanto manca. */
    stato(t, dd) {
      const c = corso; if (!c || c.esito) return null; const T = c.s.tempi, m = c.t <= T.oro ? ['oro', T.oro] : c.t <= T.argento ? ['argento', T.argento] : c.t <= T.bronzo ? ['bronzo', T.bronzo] : ['bronzo', T.limite];
      const cosa = !t ? '' : t.sosta && dd < 12 ? 'Accosta e aspetta' : t.guarda && dd < 9 ? 'Inquadra ' + t.n : (t.fa ? t.fa + ' · ' : '') + (c.s.nascosta ? '' : t.n || ''); return { cosa: cosa + (c.s.salti ? ' · salti ' + c.salti + '/' + c.s.salti : ''), tempo: cronometro(c.t), medaglia: m[0], entro: cronometro(m[1]), calore: c.s.nascosta ? dd < 14 ? 'Fuoco!' : dd < 45 ? 'Fuochino' : dd < 110 ? 'Tiepido' : dd < 220 ? 'Acqua' : 'Acqua gelida' : '' };
    }
  };
}
