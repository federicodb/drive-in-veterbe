// Che giorno è nel gioco, e che cosa cambia con la stagione. Il giorno scelto vale per sole, orari dei mezzi, ZTL e traffico; da qui escono anche foglie e prati.
// STIMATO: le date della vegetazione sono quelle tipiche della Tuscia a 300 m di quota (caducifoglie in foglia ad aprile, colori da fine ottobre, prati secchi da luglio a settembre), non osservazioni di un anno preciso.
import { oggiRoma } from './ztl.js';

const CHIAVE = 'viterbo-giorno', GIORNO = 864e5, su = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const PERIODI = { primavera: '04-20', estate: '07-15', autunno: '11-08', inverno: '01-20' };

/** Uniform condivisi: x foglie delle caducifoglie 0..1 · y prato secco 0..1 · z rigoglio 0..1 · w autunno 0..1 */
export const uStagione = { x: 1, y: 0, z: .5, w: 0 };
const ascolto = new Set();
export const calendario = {
  giorno: +oggiRoma(), scelta: 'oggi', giro: 0,
  /** Mezzogiorno del giorno, per i conti astronomici. */
  get data() { return new Date(this.giorno + GIORNO / 2); },
  /** 'oggi' oppure 'aaaa-mm-gg'. */
  scegli(s) { const t = s === 'oggi' ? NaN : Date.parse(s + 'T00:00:00Z'); this.scelta = Number.isFinite(t) ? s : 'oggi'; this.giorno = Number.isFinite(t) ? t : +oggiRoma(); try { this.scelta === 'oggi' ? localStorage.removeItem(CHIAVE) : localStorage.setItem(CHIAVE, s); } catch { /* si gioca lo stesso */ } aggiorna(); },
  /** Il giorno di un periodo dell'anno, nell'anno in corso. */
  periodo(k) { this.scegli(oggiRoma().getUTCFullYear() + '-' + PERIODI[k]); },
  passa(n = 1) { this.giorno += n * GIORNO; aggiorna(); },
  cambia(f) { ascolto.add(f); return () => ascolto.delete(f); },
  get iso() { return new Date(this.giorno).toISOString().slice(0, 10); },
  testo(lungo) { return new Date(this.giorno).toLocaleDateString('it-IT', { timeZone: 'UTC', weekday: lungo ? 'long' : 'short', day: 'numeric', month: lungo ? 'long' : 'short', year: 'numeric' }); }
};
/** Stato della vegetazione nel giorno n dell'anno (1..366). */
export function vegetazione(n) {
  return { foglie: su(82, 118, n) * (1 - su(308, 346, n)), secco: su(158, 200, n) * (1 - su(255, 292, n)), rigoglio: .30 + .70 * su(65, 110, n) * (1 - su(150, 195, n)) + .22 * su(275, 305, n) * (1 - su(325, 355, n)), autunno: su(278, 316, n), fresco: su(82, 100, n) * (1 - su(125, 160, n)) };
}
export const stagione = {};
function aggiorna() { const d = new Date(calendario.giorno), n = (calendario.giorno - Date.UTC(d.getUTCFullYear(), 0, 1)) / GIORNO + 1, v = Object.assign(stagione, vegetazione(n)); uStagione.x = v.foglie; uStagione.y = v.secco; uStagione.z = v.rigoglio; uStagione.w = v.autunno; calendario.giro++; for (const f of ascolto) f(v); }
{ let s = 'oggi'; try { s = localStorage.getItem(CHIAVE) || s; } catch { /* idem */ } calendario.scegli(s); }
