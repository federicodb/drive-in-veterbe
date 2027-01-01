// Avvia le frasi del caricamento (il disegno è in frasi.lavoro.js). Parte prima del gioco, per conto suo.
const tela = document.getElementById('frase'), base = import.meta.env.BASE_URL, KEY = 'viterbo-frasi-viste';
let viste = []; try { viste = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(viste)) viste = []; } catch { viste = []; }
if (tela?.transferControlToOffscreen && self.Worker) {
  const w = new Worker(new URL('./frasi.lavoro.js', import.meta.url), { type: 'module' }), o = tela.transferControlToOffscreen(), misura = () => { const h = tela.clientHeight; if (tela.clientWidth) w.postMessage({ w: tela.clientWidth, h, d: Math.min(2, devicePixelRatio || 1) }); };
  w.postMessage({ tela: o, calmo: matchMedia('(prefers-reduced-motion: reduce)').matches, carattere: base + 'fonts/londrina-solid-900.woff2', frasi: base + 'data/viterbo-frasi.json', viste }, [o]); misura(); new ResizeObserver(misura).observe(tela);
  addEventListener('gioco-pronto', () => w.postMessage({ fine: true }), { once: true });
  w.onmessage = e => {
    if (e.data === 'finita') tela.dataset.finita = '1';
    else if (e.data && typeof e.data.visto === 'number') {
      viste.push(e.data.visto); if (viste.length > 80) viste.splice(0, viste.length - 80);
      try { localStorage.setItem(KEY, JSON.stringify(viste)); } catch { /* quota */ }
    }
  };
} else if (tela) { const p = document.createElement('p'); p.id = 'frase'; p.textContent = tela.getAttribute('aria-label'); tela.replaceWith(p); }
