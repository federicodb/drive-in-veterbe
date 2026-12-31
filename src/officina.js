// Elaborazioni dei mezzi a due ruote (e a rotelle): componenti, prezzi, effetti sui numeri di guida del catalogo. Solo dati e conti.
// Prezzi ed effetti sono STIMATI: ordini di grandezza da officina, tarati perché si senta la differenza e la fisica resti quella.
import { MEZZI, CLASSI } from './catalogo.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), L = (nome, prezzo, e, fissa) => ({ nome, prezzo, e, fissa });

const gomme = ['gomme', 'Gomme', 'tenuta in curva e in frenata', [L('Mescola media', 80, { sterzo: 1.05, freno: 1.06, presa: 1.06 }), L('Mescola morbida', 190, { sterzo: 1.1, freno: 1.12, presa: 1.13, spinta: 1.04 }), L('Sportive da strada', 360, { sterzo: 1.16, freno: 1.2, presa: 1.22, spinta: 1.07 })]];
const freni = ['freni', 'Freni', 'spazio di arresto', [L('Pastiglie nuove', 60, { freno: 1.08 }), L('Disco e pastiglie', 160, { freno: 1.18 }), L('Impianto maggiorato', 380, { freno: 1.3 })]];
const sosp = ['sospensioni', 'Sospensioni', 'prontezza nei cambi di direzione', [L('Olio e molle', 90, { sterzo: 1.03, pronto: 1.1 }), L('Ammortizzatore regolabile', 220, { sterzo: 1.07, pronto: 1.2 }), L('Assetto completo', 480, { sterzo: 1.11, pronto: 1.3 })]];
const motore = (a, b, c) => ['motore', 'Motore', 'potenza e allungo', [L(a, 160, { potenza: 1.24, spinta: 1.13, vmax: 1.09 }), L(b, 380, { potenza: 1.55, spinta: 1.27, vmax: 1.18 }), L(c, 900, { potenza: 2, spinta: 1.45, vmax: 1.3 })]];
const KIT = {
  termica: [motore('Testa lavorata', 'Gruppo termico maggiorato', 'Motore rifatto da gara'),
    ['scarico', 'Scarico', 'ripresa', [L('Terminale libero', 90, { potenza: 1.1, spinta: 1.06, vmax: 1.02 }), L('Scarico completo', 240, { potenza: 1.2, spinta: 1.12, vmax: 1.05 }), L('Scarico da gara', 520, { potenza: 1.32, spinta: 1.18, vmax: 1.09 })]],
    ['alimentazione', 'Alimentazione', 'risposta al gas', [L('Filtro e getti', 70, { potenza: 1.08, spinta: 1.04, vmax: 1.03 }), L('Carburazione rifatta', 180, { potenza: 1.17, spinta: 1.08, vmax: 1.06 }), L('Centralina su misura', 420, { potenza: 1.28, spinta: 1.13, vmax: 1.1 })]],
    ['rapporti', 'Rapporti', 'velocità di punta', [L('Rapporto lungo', 60, { vmax: 1.06 }), L('Trasmissione lunga', 150, { vmax: 1.12 }), L('Trasmissione sportiva', 340, { vmax: 1.2, spinta: 1.05 })]], gomme, freni, sosp],
  elettrica: [motore('Raffreddamento', 'Motore riavvolto', 'Motore maggiorato'), ['centralina', 'Centralina', 'coppia e punta', [L('Mappa pronta', 90, { spinta: 1.12, potenza: 1.12, vmax: 1.06 }), L('Mappa sportiva', 240, { spinta: 1.24, potenza: 1.25, vmax: 1.13 }), L('Centralina libera', 520, { spinta: 1.38, potenza: 1.45, vmax: 1.24 })]], gomme, freni, sosp],
  pedali: [['trasmissione', 'Trasmissione', 'spinta anche in velocità', [L('Catena e pignoni', 60, { gamba: 1.2 }), L('Corona grande', 150, { gamba: 1.45 }), L('Gruppo da corsa', 420, { gamba: 1.75, spinta: 1.06 })]], ['ruote', 'Ruote', 'scorrevolezza', [L('Mozzi revisionati', 40, { scorre: .8 }), L('Cerchi leggeri', 180, { scorre: .6, spinta: 1.05, cx: .95 }), L('Ruote ad alto profilo', 460, { scorre: .45, spinta: 1.08, cx: .86 })]], gomme, freni],
  assistita: [['centralina', 'Centralina', 'fin dove aiuta il motore', [L('Assistenza a 42 all’ora', 80, { potenza: 1 }, { limite: 11.7, potenza: 16 }), L('Assistenza a 58', 220, {}, { limite: 16.2, potenza: 26 }), L('Senza limite', 520, { assist: 1.15 }, { limite: 23.4, potenza: 44 })]]],
  monopattino: [['motore', 'Motore', 'spinta in salita e in velocità', [L('Motore da 1000 watt', 140, { potenza: 1.5, assist: 1.06 }), L('Doppio motore', 340, { potenza: 2.3, assist: 1.14 }), L('Doppio motore maggiorato', 780, { potenza: 3.3, assist: 1.22 })]], ['centralina', 'Centralina', 'limite di velocità', [L('Limite a 70', 70, { limite: 1.22 }), L('Limite a 90', 190, { limite: 1.56 }), L('Senza limite', 420, { limite: 1.95 })]], gomme, freni, sosp],
  rotelle: [['ruote', 'Ruote', 'scorrevolezza sui fondi rovinati', [L('Ruote più grandi', 40, { scorre: .8, ruvido: .8 }), L('Poliuretano morbido', 90, { scorre: .62, ruvido: .6 }), L('Ruote da discesa', 190, { scorre: .48, ruvido: .45, cx: .94 })]], ['cuscinetti', 'Cuscinetti', 'velocità a spinta', [L('Cuscinetti puliti', 25, { spingi: 1.08, gamba: 1.15 }), L('Cuscinetti di precisione', 70, { spingi: 1.18, gamba: 1.35 }), L('Cuscinetti ceramici', 170, { spingi: 1.3, gamba: 1.6 })]],
    ['assetto', 'Assetto', 'stabilità e prontezza', [L('Gommini nuovi', 25, { sterzo: 1.05, pronto: 1.1 }), L('Attacchi rigidi', 95, { sterzo: 1.1, pronto: 1.2 }), L('Assetto da discesa', 210, { sterzo: 1.15, pronto: 1.35, cx: .93 })]], ['freno', 'Freno', 'spazio di arresto', [L('Tampone nuovo', 20, { freno: 1.12 }), L('Tampone largo', 60, { freno: 1.28 }), L('Freno a disco', 180, { freno: 1.55 })]],
    ['elettrico', 'Spinta elettrica', 'un motore nelle ruote', [L('Motore singolo, 50 all’ora', 260, {}, { assist: 2, potenza: 17, limite: 14.3 }), L('Due motori, 70 all’ora', 480, {}, { assist: 2.6, potenza: 31, limite: 19.9 }), L('Due motori da gara, 90 all’ora', 920, {}, { assist: 3.2, potenza: 55, limite: 25.2 })]]]
};
/** Elettrici che possono montare la guida assistita (la Saetta l'ha di serie, il quadricottero ha il suo pilota). */
export const CON_ADAS = Object.keys(MEZZI).filter(id => (MEZZI[id].elettrica || MEZZI[id].batteria) && !MEZZI[id].assistita && MEZZI[id].classe !== 'drone');
const famiglia = id => { const m = MEZZI[id]; return m.classe === 'moto' ? m.elettrica ? 'elettrica' : 'termica' : id === 'monopattino' ? 'monopattino' : m.pedala ? 'pedali' : 'rotelle'; };
/** Quanto pesa il cartellino: una moto grossa costa più di un cinquantino, una bici meno. */
const listino = id => { const m = MEZZI[id]; return m.classe === 'moto' ? m.vmax > 58.5 ? 1.8 : m.vmax > 41.6 ? 1.35 : 1 : .8; };
export const ELABORABILI = [...CLASSI.moto, ...CLASSI.bici].filter(id => !MEZZI[id].scuderia);   // la Special esce già finita dall'officina
/** I componenti di un mezzo: [{ id, nome, serve, livelli: [{ nome, prezzo, e, fissa }] }] */
export const componenti = id => [...KIT[famiglia(id)], ...(MEZZI[id].pedala && MEZZI[id].assist ? KIT.assistita : [])].map(([c, nome, serve, l]) => ({ id: c, nome, serve, livelli: l.map(q => ({ ...q, prezzo: Math.round(q.prezzo * listino(id) / 5) * 5 })) }));

/** Il mezzo com'è dopo i lavori: gli stessi numeri del catalogo, moltiplicati. lavori: { componente: livello 1..3 } */
export function elaborato(id, lavori) {
  const m = MEZZI[id]; if (!lavori || !ELABORABILI.includes(id)) return m; const T = { ...m }, su = {};
  for (const c of componenti(id)) { const l = c.livelli[(lavori[c.id] || 0) - 1]; if (!l) continue; for (const k in l.e) su[k] = (su[k] || 1) * l.e[k]; Object.assign(T, l.fissa); }
  // chi è già al limite guadagna poco in punta; un motore piccolo ha molto più margine
  const v = m.vmax || 0, kv = v > 58.5 ? .4 : v > 41.6 ? .65 : 1, kp = v > 58.5 ? .8 : v > 41.6 ? 1 : 1.4;
  for (const k in su) if (T[k] !== undefined || k === 'pronto' || k === 'gamba' || k === 'scorre' || k === 'presa') T[k] = (T[k] ?? (k === 'pronto' ? 4.6 : k === 'gamba' ? 1.6 : 1)) * (k === 'vmax' ? su[k] ** kv : k === 'potenza' && m.classe === 'moto' ? su[k] ** kp : su[k]);
  return T;
}
/** I numeri che si sentono, in piano e su asfalto: punta km/h, secondi per arrivare a 60 (o a 25 per chi non ci arriva), metri per fermarsi da lì. Stessi conti della guida. */
export function numeri(T, km = massima(T) > 85 ? 60 : 25) {
  const p = massima(T), meta = km / 3.6, presa = T.presa || 1; let v = 0, t = 0, d = 0; for (; v < meta && t < 60; t += 1 / 60) v += ((T.classe === 'moto' ? Math.min(T.spinta, 10.5 * presa, T.potenza / Math.max(1, v)) - .12 : tira(T, v, false)[0] - .07 * (T.scorre || 1)) - T.cx * v * v) / 60;
  for (let u = meta; u > 0; u -= (T.freno + T.cx * u * u) / 60) d += u / 60; return { punta: p, meta: Math.round(meta * 3.6), scatto: t, freno: d };
}
/** Spinta (m/s²) di gambe e motore elettrico alla velocità v, per bici, tavole, pattini e monopattino. Rende [totale, quanto aiuta il motore 0..1] */
export function tira(T, v, corsa, carica = 1, gambe = 1) {
  const aiuto = T.assist && carica > 0 ? 1 - cl((v * 3.6 - (T.limite ? T.limite * (corsa ? 1.3 : 1) * 3.6 - 2 : 28.6)) / 3, 0, 1) : 0, mot = Math.min(T.assist || 0, (T.potenza || 1e9) * (corsa ? 1.9 : 1) / Math.max(1, v)) * aiuto;
  let g = T.spinta * gambe * Math.min(1, (T.gamba || 1.6) / Math.max(.1, v)); if (T.spingi) g *= cl((T.spingi * (corsa ? 1.35 : 1) + 1.5 - v) / 1.5, 0, 1);   // la potenza delle gambe è quella: più si va, meno si spinge; oltre un certo passo il piede non fa più presa
  return [g * (corsa ? 1.7 : 1) + mot * (corsa ? 1.25 : 1), aiuto];   // di corsa: spinte più fitte e più in alto con la velocità
}
/** Velocità in piano, km/h: dove la spinta pareggia aria e attrito. */
export function massima(T) { let v = 1; for (; v < 110; v += .25) { const f = T.classe === 'moto' ? (v < T.vmax ? T.potenza / v : 0) : tira(T, v, true)[0]; if (f < (T.classe === 'moto' ? .12 : .07 * (T.scorre || 1) + (T.ruvido || 0) * .05) + T.cx * v * v) break; } return Math.round(v * 3.6); }
