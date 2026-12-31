// Ricerca di una meta per via e numero civico. L'elenco (tools/carta/civici.py) si scarica la prima volta che si apre «Dove?».
let E = null, attesa = null;
const base = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9/]+/g, ' ').trim(), VUOTE = new Set(['di', 'del', 'della', 'dei', 'degli', 'delle', 'da', 'dal', 'e', 'al', 'alla', 'n', 'numero', 'civico', 'viterbo']);
const SIGLE = { v: 'via', 'p': 'piazza', 'pza': 'piazza', 'pzza': 'piazza', 'vle': 'viale', 'lgo': 'largo', 'str': 'strada', 's': 'san' };
export const caricaIndirizzi = () => attesa ||= fetch((import.meta.env?.BASE_URL ?? '/') + 'data/viterbo-civici.json').then(r => r.json()).then(L => { E = L.map(q => ({ n: q[0], w: base(q[0]).split(' '), q })); return E; }).catch(() => { attesa = null; return null; });
/** «via cavour 12» → [{ n, x, z, num, esatto }], le migliori prima. Senza numero dà la via; se quel civico non è rilevato, il più vicino sullo stesso lato. */
export function cercaIndirizzo(testo, max = 6) {
  if (!E) return []; const m = base(testo.replace(/\bp\.? ?z?za\b\.?/i, 'piazza')).match(/^(.*?)(?:\s(\d+)\s?(?:\/?\s?([a-z]))?)?$/); if (!m) return []; let num = m[2] ? +m[2] : 0, let_ = m[3] || ''; const P = m[1].split(' ').map(w => SIGLE[w] || w).filter(w => w && !VUOTE.has(w)); if (!P.length || !P.some(w => w.length > 2 && !/^(via|viale|piazza|largo|strada|vicolo)$/.test(w))) return [];
  const out = []; for (const e of E) { let p = 0, ok = true; for (const w of P) { const i = e.w.findIndex(k => k === w), j = i >= 0 ? i : e.w.findIndex(k => k.startsWith(w)); if (j < 0) { ok = false; break; } p += i >= 0 ? 2 : 1; } if (ok) out.push({ e, p: p - e.w.filter(w => !VUOTE.has(w)).length * .3 }); }
  return out.sort((a, b) => b.p - a.p).slice(0, max).map(({ e }) => { const q = e.q; let b = 1e9, k = 1; if (!num) k = 1 + 3 * ((q.length - 1) / 3 >> 1); else for (let i = 1; i < q.length; i += 3) { const c = parseInt(q[i]), l = q[i].replace(/^\d+\/?/, '').toLowerCase(), d = Math.abs(c - num) + (c % 2 !== num % 2 ? 1.5 : 0) + (l === let_ ? 0 : .2); if (d < b) { b = d; k = i; } }
    const esatto = !!num && b < .1; return { n: e.n + (num ? ' ' + q[k] : ''), via: e.n, num: q[k], x: q[k + 1], z: q[k + 2], esatto, chiesto: num ? num + let_.toUpperCase() : '' }; });
}
