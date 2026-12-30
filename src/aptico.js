// Vibrazione del telefono, dove il browser la concede (Android; Safari su iPhone e iPad non ha questa funzione).
// Ridotta al minimo (30/12/2026): un colpetto solo per gli urti forti e per una vittoria. Mai per il selciato, i tasti, il clacson.
export function creaAptico() {
  const c = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches; let attivo = true, libero = 0;
  try { attivo = localStorage.getItem('viterbo-aptico') !== '0'; } catch { /* memoria non disponibile */ }
  const via = ms => { const t = performance.now(); if (!c || !attivo || t < libero) return; libero = t + 1200; try { navigator.vibrate(ms); } catch { /* non concessa */ } };
  return {
    c, get attivo() { return attivo; }, set attivo(v) { attivo = v; try { localStorage.setItem('viterbo-aptico', v ? '1' : '0'); } catch { /* idem */ } if (!v && c) navigator.vibrate(0); },
    /** urto, forza 0..1: sotto 0,6 niente, sopra 10–18 ms */
    colpo(f) { if (f >= .6) via(Math.round(10 + (Math.min(1, f) - .6) * 20)); },
    evento(k) { if (k === 'si' || k === 'distintivo') via(12); }
  };
}
