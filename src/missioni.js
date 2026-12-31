// Dodici missioni di servizio, tre per corpo in ordine fisso: mezzo lento, moto o speciale, velocissimo. A ogni vittoria il mezzo resta a chi gioca.
// Tappe, tempi, medaglie e vincoli sono quelli delle sfide; qui si sceglie solo dove. La sede della polizia locale non è confermata (docs/domande.md): si parte dalla strada.
// I vigili del fuoco stanno sulla Cassia Nord al km 84,5, novecento metri oltre il bordo della carta: si parte dall'ultimo tratto percorribile nei due sensi.
import { MEZZI } from './catalogo.js'; import { CORPI } from './servizio.js';
const SEDI = { cc: { x: -1450, z: -973 }, ps: { x: 285, z: 915 }, vf: { x: -926, z: -1740 } }, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const CIVILI = ['golf', 'panda', 'renegade', 'utilev', 'goccia'], TINTE = [0x2a2d31, 0x8f1d1a, 0x9aa0a4, 0x24405e, 0xb9b6ab];

/** fai(k, s, m): k = attrezzi delle sfide, s = partenza, m = mezzo. Torna { tappe, testo, … } o null se qui attorno non viene bene. */
export const MISSIONI = {
  cc: [
    ['ccfuori', 'Pattuglia nei quartieri', (k, s, m) => { const l = giro(k, s, m, 4, 320, 620); return l && { tappe: l.map(q => ({ ...q, fa: 'Controlla' })), vincoli: { urti: 0, limite: 75, contromano: false }, testo: 'Giro tranquillo: ' + k.dalle(l.map(q => q.n)) + '. Senza urti e sotto i 70: si pattuglia, non si corre.' }; }],
    ['ccmoto', 'Posti di controllo', (k, s, m) => { const l = giro(k, s, m, 3, 420, 800); return l && { tappe: l.map(q => ({ ...q, fa: 'Posto di controllo', sosta: 5, dice: 'Tutto regolare' })), testo: 'Tre soste: ' + k.dalle(l.map(q => q.n)) + '. A ognuna fermati e tieni la posizione.' }; }],
    ['ccberlina', 'Auto in fuga', (k, s, m) => ({ tappe: [preda(s)], scena: { tipo: 'fuga', mezzi: [civile(k)], avanti: 80, svelta: 27 }, L: 2600, urgente: true, testo: 'Un’auto non si è fermata all’alt e gira per la città. Raggiungila e stalle addosso tre secondi: si arrende da sola, senza speronarla.' })]
  ],
  ps: [
    ['psauto', 'Ronda in centro', (k, s, m, C) => { const l = k.inOrdine(s, k.mescola(k.vicini(C.luoghi.filter(q => C.city.inCentro?.(q.x, q.z)), s, 2600)).slice(0, 12).map(p => k.aggancio(p.x, p.z, m, 35, p.n)).filter(Boolean).filter((q, i, a) => a.findIndex(o => dist(o, q) < 120) === i).slice(0, 4)); return l.length < 3 ? null : { tappe: l.map(q => ({ ...q, fa: 'Fatti vedere', sosta: 2 })), vincoli: { urti: 0, limite: 55, contromano: false }, testo: 'Fatti vedere a ' + k.dalle(l.map(q => q.n)) + '. Sotto i 50 e senza urti: il centro è stretto.' }; }],
    ['psfurgone', 'Scorta senza un graffio', (k, s, m) => corteo(k, s, m, 900, 1700, [['goccia', 0x15181c]], 'Accompagna l’auto scura fino a ', { vincoli: { urti: 0, limite: 999, contromano: false } })],
    ['pscoupe', 'Prima che arrivi alla porta', (k, s, m, C) => { for (const p of k.mescola(k.porte)) { const d = dist(p, s); if (d < 700 || d > 2400) continue; const q = k.aggancio(p.x, p.z, m, 40, p.n); if (q) return { tappe: [preda(s)], fine: q, scena: { tipo: 'fuga', mezzi: [civile(k)], avanti: 70, svelta: 25, meta: { x: q.x, z: q.z }, verso: p.n }, urgente: true, testo: 'L’auto segnalata punta a ' + p.n + '. Raggiungila prima che ci passi e restale addosso tre secondi.' }; } return null; }]
  ],
  pl: [
    ['plauto', 'Giro dei varchi', (k, s, m) => { const l = k.inOrdine(s, k.mescola(k.vicini(k.porte, s, 2600)).map(p => k.aggancio(p.x, p.z, m, 30, p.n)).filter(Boolean).slice(0, 4)); return l.length < 3 ? null : { tappe: l.map(q => ({ ...q, fa: 'Controlla il varco', sosta: 3 })), vincoli: { urti: 0, limite: 55, contromano: true }, testo: 'Varchi della zona a traffico limitato: ' + k.dalle(l.map(q => q.n)) + '. Sosta a ognuno, senza contromano e sotto i 50: dai l’esempio.' }; }],
    ['plmoto', 'In testa al corteo', (k, s, m) => corteo(k, s, m, 900, 1700, [['renegade', 0xb9b6ab], ['golf', 0xe4e5e3]], 'Accompagna in moto due auto fino a ', {})],
    ['plsport', 'Trasporto urgente', (k, s, m) => { const a = k.attorno(s, 300, 600, m), b = a && k.attorno(a, 1500, 2600, m); return b && { tappe: [{ ...a, fa: 'Ritira', sosta: 2, dice: 'A bordo: ora conta ogni secondo' }, { ...b, fa: 'Consegna', sosta: 1.5 }], urgente: true, testo: 'Un contenitore di sangue da ' + a.n + ' a ' + b.n + '. Sirena accesa, la città si apre.' }; }]
  ],
  vf: [
    ['vfpompa', 'Autopompa sull’intervento', (k, s, m) => { const a = k.attorno(s, 700, 1500, m); return a && { tappe: [{ ...a, fa: 'Intervento', sosta: 3 }], urgente: true, testo: 'Dodici tonnellate fino a ' + a.n + ', per strade abbastanza larghe. Frena presto.' }; }],
    ['vffuori', 'Soccorso su strada bianca', (k, s, m, C) => { for (const r of k.mescola(C.city.roads.filter(r => r.s === 'd' && r.car))) { const p = r.p[r.p.length >> 1], q = { x: p[0], z: p[1], n: r.n || 'una strada bianca' }, d = dist(q, s); if (d < 500 || d > 3200) continue; const R = C.nav.calcola('auto', s.x, s.z, q.x, q.z); if (R && R.L < d * 2.6 && R.L < 5200) return { tappe: [{ ...q, fa: 'Soccorso', sosta: 3 }], urgente: true, testo: 'Qualcuno è bloccato in ' + q.n + ', dove finisce l’asfalto. Sul fondo bianco si frena in anticipo.' }; } return null; }],
    ['vflampo', 'Lampo in periferia', (k, s, m, C) => { for (let i = 0; i < 24; i++) { const a = k.attorno(s, 1400, 2700, m); if (a && !C.city.inCentro?.(a.x, a.z) && Math.hypot(a.x, a.z) > 1000) return { tappe: [{ ...a, fa: 'Intervento', sosta: 1.5 }], urgente: true, testo: 'Primi sul posto in ' + a.n + ': sirena accesa e piede giù.' }; } return null; }]
  ]
};
const preda = s => ({ x: s.x, z: s.z, n: 'auto in fuga', fa: 'Insegui', preda: true }), civile = k => { const i = k.int(0, CIVILI.length - 1); return [CIVILI[i], TINTE[k.int(0, TINTE.length - 1)]]; };
function giro(k, s, m, n, a, b) { const l = []; let c = s; for (let i = 0; i < n; i++) { let q = null; for (let e = 0; e < 5 && !q; e++) { q = k.attorno(c, a, b, m); if (q && (l.some(o => dist(o, q) < a * .7 || o.n === q.n))) q = null; } if (!q) return null; l.push(c = q); } return l; }
function corteo(k, s, m, a, b, mezzi, frase, altro) { const q = k.attorno(s, a, b, m); return q && { tappe: [{ ...q, fa: 'Arrivo', corteo: true }], scena: { tipo: 'corteo', mezzi, avanti: 16, meta: { x: q.x, z: q.z } }, lento: true, testo: frase + q.n + '. Resta entro sessanta metri' + (altro.vincoli ? ' e non toccare niente.' : '.'), ...altro }; }

export function creaMissioni({ city, H, nav, luoghi, sfide, memoria }) {
  const pronte = {}, k = sfide.kit, corpi = Object.keys(MISSIONI), ho = c => (memoria.d.servizio ||= {})[c] || 0;
  function genera(c, i, pos) {
    const [mezzo, titolo, fai] = MISSIONI[c][i], base = SEDI[c] || pos, classe = MEZZI[mezzo].classe, C = { city, nav, luoghi };
    for (let giro = 0; giro < 14; giro++) {
      const s = k.attorno(giro < 9 ? base : pos, 25, 160 + giro * 45, mezzo); if (!s) continue; const f = fai(k, s, mezzo, C); if (!f) continue; const fuga = f.scena?.tipo === 'fuga', q = fuga && !f.fine ? { L: f.L, curve: 24, su: 0, giu: 0, nuove: 0, luoghi: new Set() } : k.misura(mezzo, [s, ...(f.fine ? [f.fine] : f.tappe)]); if (!q || q.L > 8000 || q.L < 200) continue;
      if (f.scena && !fuga && classe === 'moto') { const R = nav.calcola('auto', s.x, s.z, f.tappe[0].x, f.tappe[0].z); if (!R || R.L > q.L * 1.7) continue; }
      const t = f.lento ? (b => ({ oro: b * 1.25, argento: b * 1.6, bronzo: b * 2.2, limite: b * 3.4 }))(q.L / 8.5 + 20) : fuga ? (b => ({ oro: b, argento: b * 1.8, bronzo: b * 3, limite: b * 4 }))(60) : k.tempi(mezzo, q, f.tappe, ''); for (const e in t) t[e] = Math.ceil(t[e] / 5) * 5;
      const tappe = f.tappe.map((p, j) => { const { r: _, ...puro } = p; if (p.preda) return puro; const e = q.tratti && !f.fine ? nav.libero(q.tratti[j], q.tratti[j].L) : [p.x, p.z]; return { ...puro, x: +e[0].toFixed(2), z: +e[1].toFixed(2) }; });
      return { id: 'srv-' + c + i + '-' + Math.round(s.x) + ':' + Math.round(s.z), tipo: 'servizio', servizio: c, corpo: CORPI[c].nome, grado: i + 1, mezzo, classe, mod: '', titolo, testo: f.testo, parte: { x: s.x, z: s.z, n: s.n }, tappe, L: Math.round(q.L), su: Math.round(q.su), giu: Math.round(q.giu), nuove: Math.round(q.nuove * 100), luoghi: [...q.luoghi].slice(0, 4), tempi: t, vincoli: f.vincoli || null, salti: 0, nascosta: false, scena: f.scena || null, urgente: !!f.urgente, prestito: !memoria.d.sbloccati.includes(mezzo) };
    }
    return null;
  }
  return {
    corpi, genera, scorda(c) { delete pronte[c]; },
    /** La prossima missione di un corpo; finite tutte e tre, una a caso da rifare. */
    async prossima(c, pos) { if (pronte[c]) return pronte[c]; const n = ho(c); return pronte[c] = genera(c, n < 3 ? n : k.int(0, 2), pos); }
  };
}
