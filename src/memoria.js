// La partita vive nel browser (localStorage): zone scoperte, mezzi e abiti ottenuti, sfide già viste, distintivi, statistiche.
// Se la memoria non è disponibile (navigazione privata, spazio finito) si gioca lo stesso, senza salvare.
const CHIAVE = 'viterbo-partita', VERSIONE = 1;
const nuova = () => ({
  v: VERSIONE, nebbia: '', sbloccati: [], scelte: { moto: 'naked', bici: 'ebike', auto: 'utilitaria', abito: 'quotidiano', persona: 'uomo1' },
  viste: [], proposte: [], premio: null, distintivi: {}, medaglie: { oro: 0, argento: 0, bronzo: 0 }, tipi: {}, vernici: {}, soldi: null, modifiche: {}, st: { km: {}, notte: 0, pioggia: 0, puliti: 0, salti: 0, saltoMax: 0, vmax: 0, fontane: [], soste: 0, clienti: [] }
});
const unisci = (a, b) => { for (const k in a) if (b && k in b && b[k] != null) a[k] = a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? unisci({ ...a[k] }, b[k]) : b[k]; if (b) for (const k in b) if (!(k in a)) a[k] = b[k]; return a; };

export function creaMemoria(chiave = CHIAVE) {
  let d = nuova(), attesa = 0, salvabile = true; const prima = [];
  try { const t = localStorage.getItem(chiave); if (t) d = unisci(d, JSON.parse(t)); } catch { /* memoria assente o rovinata: si parte da capo */ }
  const scrivi = () => { clearTimeout(attesa); attesa = 0; for (const f of prima) f(d); try { localStorage.setItem(chiave, JSON.stringify(d)); salvabile = true; } catch { salvabile = false; } };
  addEventListener('pagehide', () => { if (attesa) scrivi(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && attesa) scrivi(); });
  return {
    get d() { return d; }, get salvabile() { return salvabile; },
    /** Prenota il salvataggio: tante modifiche ravvicinate, una scrittura sola. */
    tocca(ms = 2500) { attesa ||= setTimeout(scrivi, ms); }, scrivi,
    primaDiSalvare(f) { prima.push(f); return () => prima.splice(prima.indexOf(f), 1); },
    azzera() { clearTimeout(attesa); attesa = 0; d = nuova(); try { localStorage.removeItem(chiave); localStorage.removeItem('viterbo-luoghi'); } catch { /* idem */ } }
  };
}
/** Impronta breve e stabile di un testo (53 bit), per ricordare migliaia di sfide in poco spazio. */
export function impronta(t) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
