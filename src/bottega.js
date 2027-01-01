// Soldi e botteghe: si guadagna con le sfide, si spende dove si è davvero, davanti alla porta. Nessuna animazione: un foglio con voci e prezzi.
// Prezzi STIMATI su quelli correnti. L'officina Bannella elabora i mezzi a due ruote (conti in officina.js).
import { MEZZI, ABITI } from './catalogo.js';
import { CON_ADAS, ELABORABILI, ELABORABILI_AUTO, componenti, elaborato, numeri } from './officina.js';
const $ = i => document.getElementById(i), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export const euro = n => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')) + ' €';
export const PAGA = { oro: 1000, argento: 500, bronzo: 200 };
/** Quanto rende una sfida/missione vinta: fasce chiare da 100, 200, 500, 1000 e 2000 € in base a impegno, distanza e frazioni. */
export const compenso = (s, m) => {
  const L = s?.L || 0, t = s?.tipo || '';
  const grande = t === 'frazioni' || t === 'servizio' || t === 'traversata' || t === 'sorvolo' || L >= 2200 || (s?.grado || 0) >= 3;
  const media = !grande && (t === 'consegna' || t === 'taxi' || t === 'pulita' || t === 'mura' || t === 'porte' || t === 'linea' || L >= 900);
  if (grande) return m === 'oro' ? 2000 : m === 'argento' ? 1000 : 500;
  if (media) return m === 'oro' ? 1000 : m === 'argento' ? 500 : 200;
  return m === 'oro' ? 500 : m === 'argento' ? 200 : 100;
};

const cibo = (nome, prezzo, k, minuti) => ({ nome, prezzo, k, minuti, che: `Gambe più forti del ${Math.round((k - 1) * 100)}% per ${minuti} minuti` }), ricordo = (nome, prezzo) => ({ nome, prezzo, che: 'Un ricordo: non cambia la guida' });
const panino = cibo('Panino e acqua', 5, 1.12, 5), carta = { nome: 'Carta della zona', prezzo: 4, fa: 'carta', che: 'Scopre la mappa per 250 metri attorno a te' }, guida = { nome: 'Guida dei luoghi', prezzo: 16, fa: 'guida', che: 'Segna sulla mappa il luogo ancora ignoto più vicino' };
const VOCI = {
  bar: [cibo('Caffè', 1.2, 1.08, 3), cibo('Cappuccino e cornetto', 3, 1.12, 5)], pub: [cibo('Panino e bibita', 9, 1.16, 8)], ristorante: [cibo('Primo piatto', 11, 1.16, 8), cibo('Pranzo completo', 24, 1.22, 15)], pizzeria: [cibo('Pizza al taglio', 4, 1.12, 5), cibo('Pizza intera', 8, 1.16, 9)],
  gelateria: [cibo('Cono', 3, 1.1, 4)], forno: [cibo('Pizza bianca', 2.5, 1.1, 4)], alimentari: [panino], gastronomia: [panino], formaggi: [cibo('Pecorino e pane', 6, 1.14, 6)], macelleria: [panino], pescheria: [cibo('Fritto al cartoccio', 8, 1.14, 6)], fruttivendolo: [cibo('Frutta di stagione', 2, 1.1, 4)], supermercato: [cibo('Barretta e acqua', 3, 1.1, 4), cibo('Spesa per la giornata', 14, 1.18, 12)],
  meccanico: ['ripara'],
  farmacia: [cibo('Fasce e gel per le gambe', 12, 1.18, 10)], tabacchi: [carta], libreria: [carta, guida], moda: ['abiti'], centrocomm: [panino, 'abiti'], ottica: [ricordo('Occhiali da sole', 35)], casa: ['ripara'], fiori: [ricordo('Mazzo di fiori', 12)], teatro: [ricordo('Biglietto per la prossima serata', 18)], benzinaio: ['ripara', { nome: 'Ricarica della batteria', prezzo: 2, fa: 'ricarica', che: 'E-bike e monopattino di nuovo pieni' }]
};
const PILOTA = 100, PREZZO_ABITO = { gialloblu: 60, facchino: 150, notte: 80, peperino: 80, corriere: 55, terme: 70, olio: 70, vino: 90, estate: 75 };

/** g: { memoria, partita(), plancia(), city, nota, danno(), ripara(), ricarica(), scopri(x,z,r), ignoto(), scegli(id), rimonta(id), inUso() } */
export function creaBottega(g) {
  let qui = null, energia = 1, fino = 0; const d = () => g.memoria.d; if (d().soldi == null) { const m = d().medaglie; d().soldi = 60 + m.oro * 90 + m.argento * 60 + m.bronzo * 40; }   // chi aveva già vinto trova il suo
  const tasto = $('entra'), corpo = $('bt-corpo'); let foglio = null;
  const saldo = () => { for (const i of ['borsa', 'bt-saldo', 'pl-soldi']) if ($(i)) $(i).textContent = euro(Math.round(d().soldi * 100) / 100); };
  function paga(p, dove) { if (d().soldi + 1e-6 < p) return false; d().soldi = Math.round((d().soldi - p) * 100) / 100; if (dove && !d().st.clienti.includes(dove)) d().st.clienti.push(dove); g.memoria.scrivi(); g.partita().distintivi(); saldo(); return true; }
  const esito = (t, no) => { const e = $('bt-esito'); e.textContent = t; e.className = no ? 'no' : ''; };
  const riga = (nome, che, prezzo, fatto, compra) => { const e = el('li', 'bt-riga'), t = el('div'), b = el('button', 'bt', fatto || euro(prezzo)); t.append(el('strong', '', nome), el('small', '', che)); b.disabled = !!fatto || d().soldi < prezzo; if (!fatto && b.disabled) b.title = 'Non hai abbastanza soldi'; b.onclick = compra; e.append(t, b); return e; };

  function negozio(a) {
    const l = el('ul', 'bt-lista'), fai = (v, f) => () => { if (!paga(v.prezzo, a.n)) return; f?.(); negozio(a); esito('Fatto: ' + v.nome.toLowerCase()); };
    for (const v of VOCI[a.g] || []) {
      if (v === 'abiti') { for (const id in ABITI) if (PREZZO_ABITO[id]) l.append(riga(ABITI[id].nome, ABITI[id].nota, PREZZO_ABITO[id], g.partita().ha(id) && 'Già tuo', fai({ nome: ABITI[id].nome, prezzo: PREZZO_ABITO[id] }, () => { d().sbloccati.push(id); g.scegli(id); }))); continue; }
      if (v === 'ripara') { const q = g.danno()?.totale || 0, p = Math.max(20, Math.round(q * 60) * 10); l.append(riga('Carrozzeria dell’auto', q > .005 ? 'Lamiera, vetri e fanali come nuovi' : 'L’auto non ha danni', p, q > .005 ? '' : 'Niente da fare', fai({ nome: 'Carrozzeria', prezzo: p }, g.ripara))); continue; }
      l.append(riga(v.nome, v.che, v.prezzo, '', fai(v, () => { if (v.k) { energia = v.k; fino = performance.now() + v.minuti * 6e4; } else if (v.fa === 'carta') g.scopri(qui.x, qui.z, 250); else if (v.fa === 'guida') { const q = g.ignoto(); if (q) { g.scopri(q.x, q.z, 110); g.nota('Sulla mappa: ' + q.n); } } else if (v.fa === 'ricarica') g.ricarica(); })));
    }
    corpo.replaceChildren(l);
  }

  /** mezzi della scuderia in vendita qui, finché non sono tuoi */
  function vendita(a, id) {
    const L = Object.keys(MEZZI).filter(q => MEZZI[q].prezzo && !g.partita().ha(q)), l = el('ul', 'bt-lista'), pil = d().modifiche.quadri?.pilota;
    l.append(riga('Guida automatica del quadricottero', 'Scegli una meta: decolla, passa sopra i tetti e atterra da solo. Se tocchi i comandi guidi tu', PILOTA, pil ? 'Montata' : '', () => { if (!paga(PILOTA, a.n)) return; (d().modifiche.quadri ||= {}).pilota = 1; g.memoria.scrivi(); officina(a, id); esito('Guida automatica montata: sali sul quadricottero (tasto 6) e scegli dove andare'); }));
    for (const q of CON_ADAS.filter(g.partita().ha)) { const f = d().modifiche[q]?.adas; l.append(riga('Guida assistita: ' + MEZZI[q].nome, 'Tiene la corsia, dosa la frenata, legge i cartelli e con una meta ti porta. Comandi sempre tu', PILOTA, f ? 'Montata' : '', () => { if (!paga(PILOTA, a.n)) return; (d().modifiche[q] ||= {}).adas = 1; g.memoria.scrivi(); officina(a, id); esito('Guida assistita montata: ' + MEZZI[q].nome + '. Ctrl la spegne e la riaccende'); })); }
    for (const q of L) l.append(riga(MEZZI[q].nome, MEZZI[q].nota, MEZZI[q].prezzo, '', () => { if (!paga(MEZZI[q].prezzo, a.n)) return; d().sbloccati.push(q); g.memoria.scrivi(); g.scegli(q); officina(a, id); esito(MEZZI[q].nome + ' è tua: la trovi fra ' + (MEZZI[q].classe === 'moto' ? 'le moto (tasto 2)' : 'le auto (tasto 4)')); })); return [l];
  }

  // ---- officina: Bannella (due ruote) o Mac O' Torso — Tuning & Detailing (auto)
  function officina(a, id, scelti = {}) {
    const isAuto = a.g === 'tuning';
    const miei = (isAuto ? ELABORABILI_AUTO : ELABORABILI).filter(g.partita().ha);
    id ||= miei.includes(g.inUso()) ? g.inUso() : miei[0];
    const fatti = d().modifiche[id] || {}, C = componenti(id), dopo = { ...fatti, ...scelti }, T0 = elaborato(id, fatti), T1 = elaborato(id, dopo);
    const mezzi = el('div', 'bt-mezzi'); for (const q of miei) { const b = el('button', 'fin', MEZZI[q].nome); b.setAttribute('aria-pressed', q === id); b.onclick = () => { esito(''); officina(a, q); }; mezzi.append(b); }
    // numeri veri, gli stessi della guida: si legge quanto cambia prima di pagare
    const base = MEZZI[id], km = numeri(base).meta, n0 = numeri(T0, km), n1 = numeri(T1, km), sec = v => v.toFixed(1).replace('.', ',') + ' s', m = v => v.toFixed(v < 9.95 ? 1 : 0).replace('.', ',') + ' m', dl = el('dl', 'bt-conto');
    const agil0 = isAuto ? Math.round(100 * (T0.presa || 1) / (base.presa || 1)) : Math.round(100 * T0.sterzo / base.sterzo);
    const agil1 = isAuto ? Math.round(100 * (T1.presa || 1) / (base.presa || 1)) : Math.round(100 * T1.sterzo / base.sterzo);
    for (const [n, x, y] of [['Velocità in piano', n0.punta + ' km/h', n1.punta + ' km/h'], ['Da 0 a ' + km + ' all’ora', sec(n0.scatto), sec(n1.scatto)], ['Frenata da ' + km, m(n0.freno), m(n1.freno)], [isAuto ? 'Tenuta & Assetto' : 'Agilità', agil0 + '%', agil1 + '%']]) { const r = el('div'), dd = el('dd', '', x); if (y !== x) dd.append(' → ', el('b', '', y)); r.append(el('dt', '', n), dd); dl.append(r); }
    const l = el('ul', 'bt-pezzi'); let tot = 0;
    for (const c of C) {
      const ora = fatti[c.id] || 0, e = el('li'), t = el('div'), w = el('div', 'bt-livelli'); t.append(el('strong', '', c.nome), el('small', '', c.serve[0].toUpperCase() + c.serve.slice(1))); if (scelti[c.id]) tot += c.livelli[scelti[c.id] - 1].prezzo;
      c.livelli.forEach((q, i) => { const n = i + 1, b = el('button', 'fin'); b.append(el('span', '', q.nome), el('small', '', n === ora ? 'Montato' : n < ora ? 'Superato' : euro(q.prezzo))); b.disabled = n <= ora; b.setAttribute('aria-pressed', scelti[c.id] === n || n === ora && !scelti[c.id]); b.onclick = () => { const s = { ...scelti }; if (s[c.id] === n) delete s[c.id]; else s[c.id] = n; esito(''); officina(a, id, s); }; w.append(b); }); e.append(t, w); l.append(e); }
    const p = el('div', 'bt-preventivo'), b = el('button', 'bt', 'Fai il lavoro'), manca = tot - d().soldi; p.append(el('span', '', !tot ? 'Scegli i pezzi da montare' : 'Preventivo ' + euro(tot) + (manca > 0 ? ': ti mancano ' + euro(Math.ceil(manca)) : '')), b); b.disabled = !tot || manca > 0;
    b.onclick = () => { if (!paga(tot, a.n)) return; d().modifiche[id] = dopo; g.memoria.scrivi(); g.rimonta(id); officina(a, id); esito('Lavoro finito: ' + MEZZI[id].nome.toLowerCase() + ', ora ' + n1.punta + ' km/h e ' + sec(n1.scatto) + ' da 0 a ' + km); };
    const topExtra = isAuto ? (() => {
      const ul = el('ul', 'bt-lista');
      const q = g.danno()?.totale || 0;
      ul.append(riga('Detailing & Lucidatura completa', 'Elimina bozzi, graffi e riporta la carrozzeria come nuova da salone', 25, q > .002 ? '' : 'Già perfetta', () => { if (!paga(25, a.n)) return; g.ripara(); officina(a, id); esito('Detailing completato: carrozzeria a specchio!'); }));
      if (CON_ADAS.includes(id)) {
        const f = d().modifiche[id]?.adas;
        ul.append(riga('Guida assistita ADAS: ' + MEZZI[id].nome, 'Tiene la corsia, dosa la frenata e ti guida a destinazione', 25, f ? 'Montata' : '', () => { if (!paga(25, a.n)) return; (d().modifiche[id] ||= {}).adas = 1; g.memoria.scrivi(); officina(a, id); esito('Guida assistita EV montata su ' + MEZZI[id].nome + '!'); }));
      }
      return [ul];
    })() : vendita(a, id);
    const su = corpo.scrollTop, gira = corpo.parentElement.scrollTop; corpo.replaceChildren(...topExtra, mezzi, dl, l, p); corpo.scrollTop = su; corpo.parentElement.scrollTop = gira;
  }
  function apri(a = qui) { if (!a) return false; foglio = a; $('bt-nome').textContent = a.n; g.suono?.(a); $('bt-via').textContent = [a.v, a.i].filter(Boolean).join(' '); esito(''); saldo(); a.g === 'officina' || a.g === 'tuning' ? officina(a) : negozio(a); g.plancia().apri('bottega'); return true; }
  tasto.onclick = () => apri(); saldo();
  return {
    apri, saldo, get qui() { return qui; },
    get officina() { return (g.city.attivita || []).find(a => a.g === 'officina'); },
    get tuning() { return (g.city.attivita || []).find(a => a.g === 'tuning'); },
    /** gambe di chi pedala, spinge o corre: 1 = normale */
    get gambe() { if (energia > 1 && performance.now() > fino) energia = 1; return energia; },
    incassa(n) { d().soldi += n; g.memoria.scrivi(); saldo(); },
    /** Davanti a quale porta ci si è fermati. attivo = si può entrare adesso */
    guarda(x, z, v, attivo) { let b = null, m = 7.5; if (attivo && v < 1.6) for (const a of g.city.attivita || []) { if (!VOCI[a.g] && a.g !== 'officina' && a.g !== 'tuning') continue; const q = a.posto, r = Math.hypot(q.x - x, q.z - z) - (a.g === 'benzinaio' ? 6 : a.g === 'officina' || a.g === 'tuning' ? 6 : 0); if (r < m) { m = r; b = a; } }
      if (b === qui) return; qui = b; if (b) Object.assign(b, { x: b.posto.x, z: b.posto.z }); tasto.hidden = !b; if (b) { tasto.querySelector('strong').textContent = b.n; tasto.querySelector('small').textContent = b.g === 'officina' ? 'Elabora le due ruote, vende la Saetta, la vespa elettrica da gara e la guida assistita' : b.g === 'tuning' ? 'Tuning & Detailing per tutte le auto: motore, turbo, freni, assetto, gomme e lucidatura' : 'Entra e compra'; } }
  };
}
