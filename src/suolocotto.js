// Richiede al worker la finestra del suolo già pronta e la scambia fra un fotogramma e l'altro. Se qualcosa manca (file, browser vecchio) il gioco torna al calcolo dal vivo.
export async function creaSuoloCotto(zone, base) {
  if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return null;
  const r = await fetch(base + 'indice.json').catch(() => null); if (!r?.ok) return null; const j = await r.json().catch(() => null); if (!j) return null;
  const w = new Worker(new URL('./suolo.worker.js', import.meta.url), { type: 'module' }); let id = 0, attesa = false, arrivo = null, rotto = false, usati = [], da = 0;
  const pronto = new Promise(ok => { const t = setTimeout(() => { rotto = true; ok(false); }, 8000);
    w.onerror = () => { rotto = true; attesa = false; ok(false); };
    w.onmessage = ({ data: m }) => { if (m.pronto) { clearTimeout(t); return ok(true); } if (m.id !== id) { if (m.D) usati = [m.D, m.K, m.L]; return; } attesa = false; if (m.errore) { console.warn('Suolo cotto:', m.errore); rotto = true; return; } api.ms = performance.now() - da; arrivo = m; }; });
  w.postMessage({ avvia: true, base: new URL(base, location.href).href, zone, elenco: j.riquadri, curva: j.curva, muri: j.muri });
  const api = { ms: 0, get rotto() { return rotto ||= attesa && performance.now() - da > 6000; }, get attesa() { return attesa; },
    chiedi(ox, oz) { const [D, K, L] = usati; usati = []; attesa = true; da = performance.now(); w.postMessage({ id: ++id, ox, oz, D, K, L }, [D, K, L].filter(Boolean).map(a => a.buffer)); },
    scalda(x, z) { w.postMessage({ scalda: [x, z] }); },
    prendi() { const a = arrivo; arrivo = null; return a; }, rendi(D, K, L) { usati = [D, K, L]; }, scarta() { id++; attesa = false; arrivo = null; }, chiudi() { rotto = true; w.terminate(); } };
  return await pronto && !rotto ? api : null;
}
