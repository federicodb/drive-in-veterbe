// Generatore di sfide: percorsi sorteggiati sulle vie vere, confrontati fra loro e scelti per interesse, mai proposti due volte.
// Solo calcolo: riceve città, navigatore e ciò che è già scoperto; non tocca né scena né pagina.
import { MEZZI, CLASSI } from './catalogo.js';
import { impronta } from './memoria.js';

const cl = (x, a, b) => Math.min(b, Math.max(a, x)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// velocità media di chi va svelto senza essere un pilota (m/s): serve ai tempi delle medaglie. STIMATO, tarato in gioco
const VELOCE = { piedi: 5.2, gatto: 6.5, naked: 12.5, vespa: 10.5, scooter: 13, scooterbr: 15, scooterino: 9.3, ciclomotore: 9, ebike: 6.2, muscolare: 5.4, bmx: 5, monopattino: 5.8, skate: 5.4, pattini: 6, apecar: 8, apecross: 13, special: 15, vespaev: 10.5, specialev: 15, autobus: 7.5, furgone: 9.5, vfpompa: 9, psfurgone: 10, ccmoto: 13.5, plmoto: 13, ccberlina: 14, pscoupe: 14, unoturbo: 14.5, cinquina: 14, assettata: 13.5, plsport: 13.5, vflampo: 14 };
const SENZA_SCALE = new Set(['monopattino', 'skate', 'pattini', 'ebike', 'muscolare']), RUOTINE = new Set(['skate', 'pattini', 'monopattino']);
export const classeDi = m => MEZZI[m]?.classe || m;

/** I taxi di Viterbo aspettano a Porta Fiorentina, vicino allo Chalet (indicazione di chi ci vive); in carta la piazzola non c'è, il punto è la via più vicina allo Chalet. */
const PIAZZOLA = { x: -196.3, z: -515.7 }, TAXI = new Set(['utilitaria', 'golf', 'panda', 'renegade', 'goccia', 'utilev', 'furgone', 'furgoneev', 'smart', 'furgoncino', 'multipla', 'pandacross']);
// [chi sale, cosa dice salendo, cosa pretende]. «Annamo piano, che cc'hò pprèscia» è nel lessico di F. Petroselli; il resto è nostro
const CLIENTI = [
  ['una signora col gatto nel trasportino', 'Piano sulle buche, che lui soffre', 'calmo'], ['un notaio in ritardo', 'Annamo piano, che cc’hò pprèscia', ''], ['due sposi', 'Il prete ci aspetta da mezz’ora!', ''], ['un turista con tre valigie', 'Mi fa vedere qualcosa di bello, strada facendo?', ''], ['un violinista', 'Il violino è del Settecento: niente scossoni', 'calmo'],
  ['una nonna con una teglia di fettuccine', 'Se il sugo tocca il sedile, pago io', 'calmo'], ['uno studente', 'L’interrogazione è alla prima ora!', ''], ['un signore che non parla', '…', ''], ['una guida con quattro pellegrini', 'Fino a Roma no, ma ci avvicini', ''], ['un collaudatore di materassi', 'Io mi metto comodo, lei guidi pulito', 'calmo']];
const TIPI = {
  consegna: { nome: 'Consegna', peso: 1.2, per: m => m !== 'gatto' && m !== 'autobus' },
  porte: { nome: 'Giro delle porte', peso: 1, per: m => m !== 'autobus' && m !== 'skate' },
  fontane: { nome: 'Fontane', peso: 1, per: m => /piedi|gatto|bike|muscolare|bmx|vespa|monopattino/.test(m) },
  chiese: { nome: 'Campanili', peso: .7, per: m => /piedi|bike|muscolare|vespa|cinquecento/.test(m) },
  linea: { nome: 'Linea urbana', peso: 6, per: m => m === 'autobus' },
  picchiata: { nome: 'Picchiata', peso: 1.2, per: m => classeDi(m) === 'bici' || m === 'ciclomotore' },
  scalata: { nome: 'Scalata', peso: .9, per: m => /piedi|bike|muscolare|bmx|apecar/.test(m) },
  vicoli: { nome: 'Per vicoli', peso: 1.4, per: m => /piedi|gatto|bmx|vespa|ebike/.test(m) },
  foto: { nome: 'Cartoline', peso: 1, per: m => /piedi|bike|vespa|muscolare/.test(m) },
  salti: { nome: 'Acrobazie', peso: 1.6, per: m => /bmx|skate|pattini|muscolare|ebike/.test(m) },
  pulita: { nome: 'Patente alla mano', peso: 1.1, per: m => classeDi(m) === 'auto' || /vespa|scooter|naked/.test(m) },
  traversata: { nome: 'Traversata', peso: 1.1, per: m => m !== 'gatto' && m !== 'piedi' },
  frazioni: { nome: 'Frazioni', peso: .65, per: m => m !== 'gatto' && m !== 'piedi' },
  speciale: { nome: 'Gara speciale', peso: 0, per: () => false },
  tesoro: { nome: 'Acqua e fuoco', peso: 1, per: m => /piedi|gatto|bike|bmx/.test(m) },
  sorvolo: { nome: 'Sorvolo', peso: 1, per: m => m === 'quadri' },
  taxi: { nome: 'Tassista', peso: 2.4, per: m => TAXI.has(m) },
  mura: { nome: 'Attorno alle mura', peso: 1, per: m => /naked|vespa|scooter|ebike|muscolare/.test(m) || classeDi(m) === 'auto' && m !== 'autobus' }
};
export const NOMI_TIPO = { ...Object.fromEntries(Object.entries(TIPI).map(([k, t]) => [k, t.nome])), servizio: 'Servizio' };
const MERCI = ['il pane appena sfornato', 'una torta che non deve arrivare storta', 'i fiori per un matrimonio', 'una cassa d’olio nuovo', 'i libri dimenticati a scuola', 'la spesa per i nonni', 'un pacco che scotta', 'le chiavi di casa', 'due pizze', 'un violino'];

export function creaSfide({ city, nav, H, luoghi, visto, memoria, caso = Math.random }) {
  const R = caso, tra = (a, b) => a + (b - a) * R(), int = (a, b) => Math.floor(tra(a, b + 1)), pesca = l => l[Math.floor(R() * l.length)], mescola = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1));[l[i], l[j]] = [l[j], l[i]]; } return l; };
  const dentro = p => p.x > -1750 && p.x < 4350 && p.z > -2700 && p.z < 1650;
  const METE_FRAZIONI = [
    { x: 2135, z: -1015, n: 'La Quercia (Basilica)' },
    { x: 3945, z: -1039, n: 'Bagnaia (Piazza XX Settembre)' },
    { x: 3945, z: -905, n: 'Villa Lante (Bagnaia)' },
    { x: 430, z: -2060, n: 'Santa Barbara' },
    { x: -380, z: -1280, n: 'Pilastro · Murialdo' },
    { x: -1245, z: -1785, n: 'San Lazzaro · Cassia Nord' }
  ];
  const porte = (city.porte || []).filter(p => p.n).map(p => ({ x: p.x, z: p.z, n: p.n })), fermate = (city.carta?.arredi?.bus_stop || []).map(q => ({ x: q[0], z: q[1] }));
  const viaPresso = (x, z) => city.nearRoad(x, z, r => r.n)?.r.n || '', fontane = (city.fountains || []).map(f => ({ x: f[0], z: f[1], n: f[2] || 'Fontana di ' + viaPresso(f[0], f[1]) }));
  const chiese = city.places.filter(p => /^(ex )?chiesa|basilica|cattedrale|santuario/i.test(p[0]) && !/piazza|museo|mura/i.test(p[0])).map(p => ({ n: p[0], x: p[1], z: p[2] }));
  const strette = city.roads.filter(r => /steps|pedestrian|footway|living/.test(r.kind) && r.n && city.inCentro?.(r.p[0][0], r.p[0][1]));

  const adatta = m => { const c = classeDi(m), w = MEZZI[m]?.largo || (c === 'auto' ? 3.4 : 0); return r => r.kind !== 'steps' && r.kind !== 'proposed' && (c !== 'auto' && c !== 'moto' || r.car && r.w >= w && r.kind !== 'service'); };
  /** punto di via adatto al mezzo, vicino a (x,z) */
  function aggancio(x, z, m, max = 60, n = '') { const q = city.nearRoad(x, z, adatta(m)); return q && q.d < max && dentro(q) ? { x: q.x, z: q.z, n: n || q.r.n || '', r: q.r } : null; }
  function attorno(p, a, b, m, prove = 14) { for (let i = 0; i < prove; i++) { const g = tra(0, 6.283), d = tra(a, b), q = aggancio(p.x + Math.sin(g) * d, p.z + Math.cos(g) * d, m, 70); if (q && q.n && dist(q, p) > a * .8) return q; } return null; }
  const vicini = (l, p, max) => l.filter(q => dist(q, p) < max).sort((a, b) => dist(a, p) - dist(b, p));
  /** ordina le tappe andando sempre alla più vicina, per non fare avanti e indietro */
  const inOrdine = (s, l) => { const out = []; let c = s; l = [...l]; while (l.length) { l.sort((a, b) => dist(a, c) - dist(b, c)); out.push(c = l.shift()); } return out; };

  /** Percorso intero passando per le tappe, con ciò che lo rende bello o brutto. */
  function misura(m, giro) {
    const c = classeDi(m), tratti = []; let L = 0, T = 0, curve = 0, cl0 = 0; const pts = [], vie = new Map();
    for (let i = 0; i + 1 < giro.length; i++) { const r = nav.calcola(c, giro[i].x, giro[i].z, giro[i + 1].x, giro[i + 1].z); if (!r || r.L < 8) return null; tratti.push(r); L += r.L; T += r.T; curve += r.manovre.length; r.pts.forEach((p, k) => { if (k) { const w = r.vie[k - 1], l = r.s[k] - r.s[k - 1]; vie.set(w, (vie.get(w) || 0) + l); } }); for (let d = 0; d < r.L; d += 14) pts.push(nav.punto(r, d)); }
    let su = 0, giu = 0, nuove = 0, rip = 0, centro = 0; const celle = new Set(), tocca = new Set(), h = pts.map(p => H(p[0], p[1])); for (let i = 1; i < h.length; i++) { const d = h[i] - h[i - 1]; d > 0 ? su += d : giu -= d; }
    pts.forEach((p, i) => { const k = (p[0] / 30 | 0) + ',' + (p[1] / 30 | 0); if (celle.has(k) && pts[i - 5] && (pts[i - 1][0] / 30 | 0) + ',' + (pts[i - 1][1] / 30 | 0) !== k) rip++; celle.add(k); if (!visto(p[0], p[1])) nuove++; if (city.inCentro?.(p[0], p[1])) centro++; for (const l of luoghi) if (Math.abs(l.x - p[0]) < 45 && Math.abs(l.z - p[1]) < 45) tocca.add(l.n); });
    let scale = 0, stretto = 0, grandi = 0, pietra = 0; const nomi = new Set(); for (const [w, l] of vie) { if (w.kind === 'steps') scale += l; if (w.w < (MEZZI[m]?.largo || 0)) stretto += l; if (/trunk|primary/.test(w.kind)) grandi += l; if (w.s === 'b') pietra += l; if (w.n && l > 15) nomi.add(w.n); }
    return { tratti, L, T, curve, su, giu, nuove: nuove / pts.length, centro: centro / pts.length, ripete: rip / pts.length, luoghi: tocca, nomi, scale, stretto, grandi: grandi / L, pietra: pietra / L };
  }
  function voto(m, t, q) {
    if (SENZA_SCALE.has(m) && q.scale > 3 || classeDi(m) === 'auto' && q.scale > 0 || q.stretto > q.L * .04) return -1;
    let v = q.nuove * 3 + Math.min(4, q.luoghi.size) * .5 + Math.min(1.6, q.nomi.size / (q.L / 260) * .5) + cl(q.curve / (q.L / 130), 0, 1.4) * .8 + Math.min(1.2, (q.su + q.giu) / q.L * 14) - q.ripete * 5 - q.grandi * (m === 'autobus' ? .3 : 1.4) + (/piedi|gatto|vespa|bmx/.test(m) ? q.centro * .8 : 0);
    if (RUOTINE.has(m)) v -= q.pietra * 2.5; if (t === 'picchiata') v += (q.giu - q.su) / q.L * 40; if (t === 'scalata') v += (q.su - q.giu * .5) / q.L * 35; if (t === 'vicoli') v += q.scale / q.L * 3 - q.grandi * 2;
    return v + R() * .8;
  }

  // ---- le tappe di ogni tipo: s = partenza. Tornano { tappe, titolo, testo, ... } o null
  const passo = m => ({ piedi: 1, gatto: .55, autobus: 3 }[m] || (classeDi(m) === 'bici' ? 1.8 : 3.2)), dalle = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || '';
  const FAI = {
    consegna(s, m) { const k = passo(m), n = int(1, 3), l = []; let c = s; for (let i = 0; i < n; i++) { c = attorno(c, 140 * k, 330 * k, m); if (!c) return null; l.push({ ...c, fa: 'Consegna' }); } return { tappe: l, titolo: n > 1 ? n + ' consegne' : 'Consegna in ' + l[0].n, testo: '«Strada facènno, s’accòmeda la sòma» — porta ' + pesca(MERCI) + ': ' + dalle(l.map(q => q.n)) + '.' }; },
    taxi(_, m) { const pz = aggancio(PIAZZOLA.x, PIAZZOLA.z, m, 70), s = pz && attorno(pz, 70, 190, m); if (!s) return null; const [chi, dice, vuole] = pesca(CLIENTI), mete = mescola(vicini(luoghi, pz, 2600)).filter(l => dist(l, pz) > 550), l = []; for (const p of mete) { const q = aggancio(p.x, p.z, m, 45, p.n); if (q && !l.some(k => dist(k, q) < 300)) l.push(q); if (l.length === (R() < .25 ? 2 : 1)) break; } if (!l.length) return null; const giri = l.length > 1;
      return { parte: s, tappe: [{ ...pz, n: 'Porta Fiorentina, davanti allo Chalet', fa: 'Fai salire', sosta: 2, dice: '«' + dice + '»' }, ...l.map((q, i) => ({ ...q, fa: giri && !i ? 'Aspetta' : 'Fai scendere', sosta: giri && !i ? 5 : 2 }))], vincoli: vuole ? { urti: 0, limite: 55 } : null, titolo: 'Taxi: ' + chi, testo: 'Alla piazzola di Porta Fiorentina sale ' + chi + '. Destinazione: ' + dalle(l.map(q => q.n)) + '.' + (vuole ? ' «Chi ha pprèscia, vada piano»: niente urti né oltre i 50.' : ' Ha fretta: conta il tempo.') }; },
    porte(s, m) { const l = mescola(vicini(porte, s, 500 + 260 * passo(m))).slice(0, int(3, 5)).map(p => { const q = aggancio(p.x, p.z, m, 24, p.n); return q; }).filter(Boolean); return l.length < 2 ? null : { tappe: inOrdine(s, l), titolo: l.length + ' porte', testo: '«Se chjude na pòrta, s’apre m portóne» — tocca ' + dalle(inOrdine(s, l).map(q => q.n)) + '.' }; },
    fontane(s, m) { const l = mescola(vicini(fontane, s, 420 + 150 * passo(m))).slice(0, int(3, m === 'gatto' ? 3 : 6)).map(p => aggancio(p.x, p.z, m, 30, p.n)).filter(Boolean), o = inOrdine(s, l).filter((q, i, a) => !i || dist(q, a[i - 1]) > 30); return o.length < 2 ? null : { tappe: o, titolo: o.length + ' fontane', testo: '«Chi ssi contènta, gòde» — una sorsata a ' + dalle(o.map(q => q.n)) + '.' }; },
    chiese(s, m) { const l = mescola(vicini(chiese, s, 900)).slice(0, int(3, 5)).map(p => aggancio(p.x, p.z, m, 40, p.n)).filter(Boolean), o = inOrdine(s, l).filter((q, i, a) => !i || dist(q, a[i - 1]) > 40); return o.length < 2 ? null : { tappe: o, titolo: o.length + ' chiese', testo: '«Na campana bbasta pe ccènto frate» — passa da ' + dalle(o.map(q => q.n)) + '.' }; },
    linea(s, m) { const l = []; let c = s; const n = int(4, 6), li = mescola(fermate); for (let i = 0; i < n; i++) { const q = li.filter(f => !l.some(k => dist(k, f) < 180) && dist(f, c) > 160 && dist(f, c) < 900)[0]; if (!q) break; const a = aggancio(q.x, q.z, m, 30); if (!a) { li.splice(li.indexOf(q), 1); i--; continue; } l.push({ ...a, fa: 'Fermata', sosta: 2, n: 'Fermata ' + (a.n || viaPresso(q.x, q.z)) }); c = a; } return l.length < 3 ? null : { tappe: inOrdine(s, l), titolo: l.length + ' fermate', testo: 'Fai servizio: a ogni fermata accosta e aspetta che salgano.', soste: true }; },
    picchiata(s, m) { const k = m === 'ciclomotore' ? 2 : 1.4, b = attorno(s, 260 * k, 620 * k, m); if (!b) return null; const [a, z] = H(s.x, s.z) > H(b.x, b.z) ? [s, b] : [b, s], d = H(a.x, a.z) - H(z.x, z.z); return d < 14 ? null : { parte: a, tappe: [{ ...z, fa: 'Arrivo' }], titolo: 'Giù fino a ' + z.n, testo: Math.round(d) + ' metri di dislivello, tutti in discesa. Occhio alle curve.' }; },
    scalata(s, m) { const k = m === 'apecar' ? 2 : 1.2, b = attorno(s, 240 * k, 560 * k, m); if (!b) return null; const [a, z] = H(s.x, s.z) < H(b.x, b.z) ? [s, b] : [b, s], d = H(z.x, z.z) - H(a.x, a.z); return d < 14 ? null : { parte: a, tappe: [{ ...z, fa: 'Cima' }], titolo: 'Su fino a ' + z.n, testo: Math.round(d) + ' metri da salire.' }; },
    vicoli(s, m) { const v = mescola(strette).filter(r => { const d = Math.hypot(r.p[0][0] - s.x, r.p[0][1] - s.z); return d > 60 && d < 480; }).slice(0, m === 'gatto' ? 3 : int(3, 5)), l = v.map(r => { const p = r.p[r.p.length >> 1], q = r.kind === 'steps' ? r.p[0] : p; return dentro({ x: q[0], z: q[1] }) ? { x: q[0], z: q[1], n: r.n } : null; }).filter(Boolean); return l.length < 3 ? null : { tappe: inOrdine(s, l), titolo: 'Vicoli: ' + l.length + ' svolte', testo: 'Passa da ' + dalle(inOrdine(s, l).map(q => q.n)) + ', senza farti tentare dalle strade grandi.' }; },
    foto(s, m) { const l = mescola(vicini(luoghi, s, 420 + 200 * passo(m))).slice(0, int(2, 4)).map(p => { const q = attorno(p, 14, 34, m) || aggancio(p.x, p.z, m, 40); return q && dist(q, p) > 8 ? { ...q, n: p.n, fa: 'Scatto', guarda: [p.x, p.z], alto: p.y || 8 } : null; }).filter(Boolean); return l.length < 2 ? null : { tappe: inOrdine(s, l), titolo: l.length + ' cartoline', testo: 'Raggiungi il punto e tieni l’inquadratura su ' + dalle(inOrdine(s, l).map(q => q.n)) + '.' }; },
    salti(s, m) { const b = attorno(s, 220, 520, m); if (!b) return null; const n = int(5, 12); return { tappe: [{ ...b, fa: 'Arrivo' }], salti: n, titolo: n + ' salti', testo: 'Stacca ' + n + ' salti (Spazio) prima di arrivare in ' + b.n + '. Il cronometro conta tutto.' }; },
    pulita(s, m) { const k = passo(m), a = attorno(s, 260 * k, 420 * k, m), b = a && attorno(a, 200 * k, 380 * k, m); return b ? { tappe: [a, { ...b, fa: 'Arrivo' }], vincoli: { urti: 0, limite: m === 'autobus' ? 50 : 55, ztl: true, contromano: true }, titolo: 'Senza un graffio', testo: '«La gatta presciolósa fa l fijje cèche» — fino a ' + b.n + ' senza urti, contromano, ZTL accesa o oltre i 50.' } : null; },
    traversata(s, m) { const k = classeDi(m) === 'bici' ? .62 : 1; for (let i = 0; i < 10; i++) { const g = tra(0, 6.283), b = aggancio(s.x + Math.sin(g) * tra(1500, 2600) * k, s.z + Math.cos(g) * tra(1500, 2600) * k, m, 90); if (!b || !b.n || dist(b, s) < 1300 * k) continue; const mezzo = pesca(vicini(luoghi, { x: (s.x + b.x) / 2, z: (s.z + b.z) / 2 }, 600)), c = mezzo && aggancio(mezzo.x, mezzo.z, m, 40, mezzo.n); return { tappe: c && dist(c, s) > 150 && dist(c, b) > 150 ? [c, { ...b, fa: 'Arrivo' }] : [{ ...b, fa: 'Arrivo' }], titolo: 'Da ' + s.n + ' a ' + b.n, testo: '«Tutte le strade pòrton’a Rróma» — traversata di Viterbo' + (c ? ', passando da ' + c.n : '') + '.' }; } return null; },
    frazioni(s, m) { const cand = mescola(METE_FRAZIONI).filter(f => dist(f, s) > 950 && dist(f, s) < 5200); for (const f of cand) { const b = aggancio(f.x, f.z, m, 110, f.n); if (!b) continue; const ritorno = R() < .35 ? [b, { x: s.x, z: s.z, n: s.n, fa: 'Ritorno' }] : [{ ...b, fa: 'Arrivo' }]; return { tappe: ritorno, titolo: 'Frazioni: ' + f.n, testo: '«Tutto l mónno è ppaése» — ' + (ritorno.length > 1 ? 'andata e ritorno verso ' : 'collegamento fino a ') + f.n + '.' }; } return null; },
    tesoro(s, m) { const b = attorno(s, m === 'gatto' ? 70 : 160, m === 'gatto' ? 160 : 380 * Math.min(1.4, passo(m)), m); return b ? { tappe: [{ ...b, n: 'Tesoro nascosto', fa: 'Cerca' }], nascosta: true, titolo: 'Tesoro nascosto', testo: '«Chi ccérca, tròva; e cchi ccammina, nciàmpica» — nessuna freccia, solo acqua, fuochino e fuoco.' } : null; },
    mura(s, m) { const cx = porte.reduce((a, p) => a + p.x, 0) / porte.length, cz = porte.reduce((a, p) => a + p.z, 0) / porte.length, verso = R() < .5 ? 1 : -1, a0 = Math.atan2(s.x - cx, s.z - cz), l = porte.map(p => ({ p, a: ((Math.atan2(p.x - cx, p.z - cz) - a0) * verso + 12.566) % 6.283 })).sort((a, b) => a.a - b.a), k = int(3, 6), sel = l.filter((_, i) => i % Math.max(1, Math.round(l.length / k)) === 0).map(q => { const d = Math.hypot(q.p.x - cx, q.p.z - cz); return aggancio(q.p.x + (q.p.x - cx) / d * 26, q.p.z + (q.p.z - cz) / d * 26, m, 45, q.p.n); }).filter(Boolean); return sel.length < 3 ? null : { tappe: [...sel, { x: s.x, z: s.z, n: s.n, fa: 'Arrivo' }], titolo: 'Giro delle mura', testo: (verso > 0 ? 'In senso antiorario' : 'In senso orario') + ' da ' + dalle(sel.map(q => q.n)) + ', e ritorno.' }; }
  };

  const firma = (t, m, tappe, mod) => impronta([t, m, ...tappe.map(p => Math.round(p.x / 40) + ':' + Math.round(p.z / 40)), mod || ''].join('|'));
  function tempi(m, q, tappe, t) { const auto = classeDi(m) === 'auto' && !VELOCE[m], v = VELOCE[m] || 10.5, salita = classeDi(m) === 'bici' && m !== 'ebike' ? q.su * 1.1 : m === 'piedi' ? q.su * .5 : 0; let b = q.L / v + q.curve * (classeDi(m) === 'auto' || classeDi(m) === 'moto' ? 1.5 : .5) + salita + tappe.reduce((a, p) => a + (p.sosta ? 6 : p.guarda ? 3 : 0), 0) + 4; if (auto) b *= 1; if (t === 'pulita') b *= 1.35; if (t === 'taxi') b *= 1.12; if (t === 'salti') b *= 1.45; if (t === 'tesoro') b *= 2.2; const a5 = x => Math.ceil(x / 5) * 5; return { oro: a5(b * 1.08), argento: a5(b * 1.4), bronzo: a5(b * 1.95), limite: a5(b * 3) }; }

  /** In volo non servono strade: si passa in quota sopra luoghi veri, in linea d'aria. */
  function sorvolo(m, pos) {
    const viste = new Set(memoria.d.viste), alti = luoghi.filter(l => dentro(l));
    for (let giro = 0; giro < 30; giro++) {
      const s = attorno(pos, 10, 500, 'naked') || aggancio(pos.x, pos.z, 'naked', 400); if (!s) continue; const attornoMura = porte.length > 5 && R() < .3; let l;
      if (attornoMura) { const cx = porte.reduce((a, p) => a + p.x, 0) / porte.length, cz = porte.reduce((a, p) => a + p.z, 0) / porte.length; l = porte.map(p => ({ p, a: Math.atan2(p.x - cx, p.z - cz) })).sort((a, b) => a.a - b.a).map(q => q.p); const da = l.indexOf(vicini(l, s, 1e9)[0]); l = [...l.slice(da), ...l.slice(0, da)].filter((q, i, a) => !i || dist(q, a[i - 1]) > 90); }
      else l = inOrdine(s, mescola(alti).slice(0, int(4, 7))).filter((q, i, a) => !i || dist(q, a[i - 1]) > 90);
      if (l.length < 3) continue; const tappe = [...l.map(p => ({ x: p.x, z: p.z, n: p.n, quota: int(4, 9) * 5 })), { x: s.x, z: s.z, n: s.n, fa: 'Atterra', quota: 0 }]; let L = 0, c = s; for (const t of tappe) { L += dist(c, t); c = t; } if (L < 600 || L > 7000) continue;
      const id = firma('sorvolo', m, tappe, ''); if (viste.has(id)) continue; const b = L / 24 + tappe.length * 5 + 12, a5 = x => Math.ceil(x / 5) * 5, nuovi = l.filter(p => !visto(p.x, p.z)).length;
      return { id, tipo: 'sorvolo', mezzo: m, classe: 'drone', mod: R() < .2 ? 'alba' : '', titolo: attornoMura ? 'Le mura dall’alto' : l.length + ' luoghi dall’alto', testo: 'Sorvola ' + dalle(l.slice(0, 5).map(q => q.n)) + (l.length > 5 ? ' e gli altri' : '') + ', poi atterra in ' + s.n + '.', parte: { x: s.x, z: s.z, n: s.n }, tappe, L: Math.round(L), su: 0, giu: 0, nuove: Math.round(nuovi / l.length * 100), luoghi: l.slice(0, 4).map(q => q.n), tempi: { oro: a5(b * 1.08), argento: a5(b * 1.45), bronzo: a5(b * 2), limite: a5(b * 3.2) }, vincoli: null, salti: 0, nascosta: false, voto: 3 };
    }
    return null;
  }
  /** Una sfida nuova per il mezzo m, partendo nei dintorni di pos. evita: tipi da non ripetere. */
  function proponi(m, pos, evita = []) {
    if (classeDi(m) === 'drone') return sorvolo(m, pos);
    const possibili = Object.entries(TIPI).filter(([k, t]) => t.per(m) && (!evita.includes(k) || k === 'linea')).map(([k, t]) => [k, t.peso / (1 + .35 * (memoria.d.tipi[k] || 0))]); if (!possibili.length) return null;
    const viste = new Set(memoria.d.viste), c = classeDi(m), raggio = c === 'auto' || c === 'moto' ? 900 : c === 'bici' ? 550 : 320;
    for (let giro = 0; giro < 5; giro++) {
      let x = R() * possibili.reduce((a, p) => a + p[1], 0), tipo = possibili[0][0]; for (const [k, w] of possibili) if ((x -= w) <= 0) { tipo = k; break; }
      const buone = [];
      for (let i = 0; i < 8 && buone.length < 3; i++) {
        const s = attorno(pos, 20, raggio * (giro > 2 ? 2 : 1), m); if (!s) continue; const f = FAI[tipo](s, m); if (!f) continue; const parte = f.parte || s, q = misura(m, [parte, ...f.tappe]); const maxL = tipo === 'frazioni' ? 11500 : c === 'auto' || c === 'moto' ? 6500 : c === 'bici' ? 3200 : m === 'gatto' ? 700 : 1900; if (!q || q.L > maxL || q.L < (m === 'gatto' ? 60 : 150)) continue;
        const v = voto(m, tipo, q); if (v < 0) continue; buone.push({ v, f, q, parte });
      }
      buone.sort((a, b) => b.v - a.v);
      for (const { f, q, parte, v } of buone.slice(0, 4)) {
        // Fasce orarie perfettamente bilanciate (20% ciascuna: alba, mattina, pomeriggio, sera, notte) abbinate allo storytelling
        const FASCE = ['alba', 'mattina', 'pomeriggio', 'sera', 'notte'];
        const fascia = FASCE[Math.floor(R() * FASCE.length)];
        const mod = tipo === 'tesoro' ? fascia : R() < .12 ? 'pioggia' : fascia;
        const id = firma(tipo, m, f.tappe, mod); if (viste.has(id)) continue;
        const notaOra = { alba: 'All’alba, quando Viterbo si sveglia', mattina: 'Di mattina, con le botteghe aperte', pomeriggio: 'Nel pomeriggio, col sole sui tetti', sera: 'Di sera, «la sera leóni»', notte: 'Di notte, «la nòtte pòrta cunzijjo»' }[fascia];
        const testo = f.testo + (notaOra ? ' ' + notaOra + '.' : '');
        // le tappe si posano sul punto esatto del percorso, scostato da case e auto in sosta
        const tappe = f.tappe.map((p, i) => { const r = q.tratti[i], e = p.guarda ? [p.x, p.z] : nav.libero(r, r.L); const { r: _, ...puro } = p; return { ...puro, x: +e[0].toFixed(2), z: +e[1].toFixed(2) }; });
        return { id, tipo, mezzo: m, classe: c, mod, titolo: f.titolo, testo, parte: { x: parte.x, z: parte.z, n: parte.n }, tappe, L: Math.round(q.L), su: Math.round(q.su), giu: Math.round(q.giu), nuove: Math.round(q.nuove * 100), luoghi: [...q.luoghi].slice(0, 4), tempi: tempi(m, q, tappe, tipo), vincoli: f.vincoli || null, salti: f.salti || 0, nascosta: !!f.nascosta, voto: +v.toFixed(2) };
      }
    }
    return null;
  }
  return {
    proponi, misura, TIPI, kit: { aggancio, attorno, misura, tempi, mescola, vicini, inOrdine, porte, dist, int, pesca, dalle },
    /** Da 8 a 12 proposte per volta, ognuna con un mezzo diverso e a sorte: due su tre con quelli che si hanno, le altre in prestito; pronta(s) a ogni sfida trovata, così la schermata si riempie subito. Le proposte viste non tornano più. */
    async tutte(pos, ho, pronta = () => {}, viva = () => true) {   // sotto le 8 completa memoria.d.proposte: chi c'è già resta
      const d = memoria.d;
      // Garantisce sempre le 2 Gare a Tempo Speciali dei Monti Cimini (Viterbo–San Martino al Cimino e Viterbo–Soriano nel Cimino)
      const datiCim = city.ciminiDati || await city.ciminiPronto;
      if (datiCim?.gare) {
        const campiona = (arr, n, nomeFine) => {
          if (!arr?.length) return [];
          const out = [];
          for (let i = 1; i <= n; i++) {
            const p = arr[Math.min(arr.length - 1, Math.round((arr.length - 1) * i / n))];
            out.push({ x: p[0], z: p[2], n: i === n ? nomeFine : `Tappa ${i}/${n} · Strada Cimina` });
          }
          return out;
        };
        const SPECIALI = [
          {
            id: 'crono_sanmartino', tipo: 'speciale', mezzo: 'giulia', classe: 'auto', mod: 'mattina',
            titolo: 'Cronoscalata Speciale: Viterbo → San Martino al Cimino',
            testo: 'Salita cronometrata di 7,3 km tra i boschi di castagni e faggi fino a Porta Viterbese, Palazzo Doria Pamphilj e l’Abbazia Cistercense. «Chi va piano va sano», ma qui conta il cronometro!',
            parte: { x: 1562.3, z: 1230.1, n: 'Viterbo · Strada Cimina' },
            tappe: campiona(datiCim.gare.sanmartino, 6, 'San Martino al Cimino · Abbazia & Palazzo Doria Pamphilj'),
            L: 7330, su: 145, giu: 38, nuove: 100, luoghi: ['Strada Cimina', 'San Martino al Cimino'],
            tempi: { oro: 265, argento: 325, bronzo: 410 }, vincoli: null, salti: 0, nascosta: false, voto: 10
          },
          {
            id: 'crono_soriano', tipo: 'speciale', mezzo: 'saetta', classe: 'auto', mod: 'pomeriggio',
            titolo: 'Cronoscalata Speciale: Viterbo → Soriano nel Cimino',
            testo: 'La gara regina dei Monti Cimini: 13,5 km di tornanti nella Faggeta vetusta lungo tutta la Strada Cimina fino a Piazza Vittorio Emanuele II sotto il Castello Orsini.',
            parte: { x: 1562.3, z: 1230.1, n: 'Viterbo · Strada Cimina' },
            tappe: campiona(datiCim.gare.soriano, 10, 'Soriano nel Cimino · Castello Orsini'),
            L: 13510, su: 360, giu: 360, nuove: 100, luoghi: ['Strada Cimina', 'Faggeta', 'Soriano nel Cimino'],
            tempi: { oro: 460, argento: 560, bronzo: 700 }, vincoli: null, salti: 0, nascosta: false, voto: 10
          }
        ];
        for (const sp of SPECIALI) {
          if (sp.tappe.length && !d.proposte.some(q => q.id === sp.id)) {
            d.proposte.unshift(sp); pronta(sp);
          }
        }
      }
      const fatti = new Set(d.proposte.map(s => s.mezzo)), out = [], evita = [], resto = [...CLASSI.moto, ...CLASSI.bici, ...CLASSI.auto, 'quadri'].filter(m => !ho.includes(m) && !MEZZI[m].servizio), mescola = l => l.map(m => [R(), m]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
      if (d.proposte.length > 14) d.proposte = d.proposte.slice(0, 14);   // partite salvate quando erano una per mezzo
      const quante = d.proposte.length < 8 ? int(8, 12) : 0, miei = mescola(['piedi', 'gatto', ...ho]), altri = mescola(resto), giro = []; while (miei.length || altri.length) giro.push(...miei.splice(0, 2), ...altri.splice(0, 1));
      for (const m of giro) { if (d.proposte.length >= quante || !viva()) break; if (fatti.has(m)) continue; let s = null; for (let k = 0; k < 3 && !s; k++) { s = proponi(m, pos, k ? [] : evita.slice(-3)); await new Promise(r => setTimeout(r, 20)); } if (!s) continue; s.prestito = s.classe !== 'piedi' && s.classe !== 'gatto' && !ho.includes(s.mezzo); out.push(s); evita.push(s.tipo); d.viste.push(s.id); d.proposte.push(s); pronta(s); }
      memoria.tocca(); return out;
    }
  };
}
