// Zona a traffico limitato del centro storico di Viterbo e andamento del traffico nella giornata. Solo regole, nessuna grafica.
// Vie: elenco pubblicato da accessibilitacentristorici.it (2020). Orari: i più ricorrenti nelle fonti non ufficiali consultate (vedi CREDITS.md).
// STIMATO: gli orari vanno confermati sull'ordinanza comunale in vigore; la curva del traffico è una stima (nessun conteggio pubblicato per Viterbo).
export const FONTE = { orari: 'stimato', curva: 'stimato' };
const VIE = ['via san lorenzo', 'piazza san lorenzo', 'via del ganfione', 'via chigi', 'via del gesu', 'piazza del gesu', 'vicolo dei pellegrini', 'via dei pellegrini', "via dell'ospedale", 'via del ginnasio', 'via del cimitero', 'via vallecupa',
  'piazza della morte', 'via pietra del pesce', 'via del macel maggiore', 'via macel maggiore', 'via san carluccio', 'piazza san carluccio', 'via cardinal pietro la fontaine', 'via cardinal la fontaine', 'piazza don mario gargiuli', 'via santa maria nuova', 'piazza santa maria nuova',
  'via fattungheri', 'via crochi', 'via baciadonne', 'via zazzera', 'via zelli pazzaglia', 'via zelli paglia', 'piazza padella', 'piazza della padella', 'via del fornaccio', 'via romanelli', 'ponte di paradosso'];
const PEDONALI = ['corso italia', 'via roma', 'via san pellegrino', 'piazza san pellegrino'];
const pulito = n => (n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").trim(), Z = new Set(VIE), P = new Set(PEDONALI);
/** 0 via libera · 1 dentro la ZTL · 2 area pedonale */
export const zona = r => { const n = pulito(r.n); return P.has(n) ? 2 : Z.has(n) ? 1 : 0; };

// Festività nazionali e Santa Rosa (4 settembre)
const FISSE = ['1-1', '1-6', '4-25', '5-1', '6-2', '8-15', '9-4', '11-1', '12-8', '12-25', '12-26'];
const pasquetta = y => { const a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, m = (a + 11 * h + 22 * l) / 451 | 0, k = h + l - 7 * m + 114; return new Date(Date.UTC(y, (k / 31 | 0) - 1, k % 31 + 2)); };
/** 'feriale' | 'sabato' | 'festivo' per una data (mezzanotte UTC del giorno di calendario). */
export function tipoGiorno(d) { const g = d.getUTCDay(), p = pasquetta(d.getUTCFullYear()); return g === 0 || FISSE.includes(d.getUTCMonth() + 1 + '-' + d.getUTCDate()) || +p === Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) ? 'festivo' : g === 6 ? 'sabato' : 'feriale'; }
export const oggiRoma = (d = new Date()) => { const [y, m, g] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).split('-').map(Number); return new Date(Date.UTC(y, m - 1, g)); };

/** Varchi accesi? Feriali 19–6, sabato e festivi dalle 10 alle 6 del giorno dopo. */
export const ztlAttiva = (h, tipo) => h < 6 || h >= (tipo === 'feriale' ? 19 : 10);
export const ztlOrario = tipo => tipo === 'feriale' ? '19–6' : '10–6';

// Quota del traffico massimo, ora per ora: ore di punta e attività intense (entrata scuole/uffici, pausa pranzo, pomeriggio e rientro), notte calma
const CURVA = {
  feriale: [[0, .09], [2, .05], [5, .07], [6.5, .38], [7.3, .88], [8.0, 1.0], [9.2, .94], [10.5, .76], [12.0, .86], [13.2, 1.0], [14.3, .84], [15.5, .74], [16.5, .88], [17.8, 1.0], [19.2, .95], [20.4, .56], [22, .30], [24, .09]],
  sabato: [[0, .18], [2, .09], [5, .05], [7, .26], [9, .66], [10.8, .92], [12.5, .90], [14, .58], [16, .74], [18, .96], [19.6, .88], [21, .62], [23, .42], [24, .18]],
  festivo: [[0, .20], [2, .09], [6, .05], [8.5, .24], [10.8, .58], [12.6, .66], [14, .34], [16, .52], [18.2, .72], [20, .50], [22, .28], [24, .12]]
};
export function traffico(h, tipo) { const c = CURVA[tipo]; let i = 1; while (i < c.length - 1 && h > c[i][0]) i++; const [a, A] = c[i - 1], [b, B] = c[i]; return A + (B - A) * Math.min(1, Math.max(0, (h - a) / (b - a))); }
