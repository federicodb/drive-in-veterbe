import { intonaScritte } from './bannella.js';
// Verniciatura dei mezzi del giocatore: tinta e finitura, ricordate nella partita (memoria.d.vernici[id] = { c, f }).
// Cambia solo ciò che è lamiera verniciata: la maschera sta nei vertici, quindi vetri, gomme e plastiche restano com'erano.
export const TINTE = [['Bianco', 0xe4e5e3], ['Argento', 0xa9adb0], ['Grigio peperino', 0x5c5a56], ['Nero', 0x121316], ['Rosso', 0xa3140f], ['Bordeaux', 0x4a0f1c], ['Arancio', 0xc4500f], ['Giallo', 0xd6a10c], ['Verde bosco', 0x1f3d2a], ['Verde oliva', 0x59633a], ['Azzurro', 0x5b93b5], ['Blu', 0x17397c], ['Turchese', 0x1d7d80], ['Sabbia', 0xb7a47f]];
/** [nome, rugosità imposta (0 = quella del modello), metallo, velo lucido] */
/** Finitura di serie, dal catalogo: vale finché non se ne sceglie un'altra. */
export const diSerie = (m, f) => { const F = FINITURE[f]; if (F) { m.userData.u.uFin.value.set(F[1], F[2]); m.userData.finitura = f; } };
export const FINITURE = { lucida: ['Lucida', 0, 0, 1], metallo: ['Metallizzata', .34, .62, 1], opaca: ['Opaca', .62, 0, .03] };

const lamiere = (G, f) => { const visti = new Set(); G.traverse(o => { const m = o.material; if (!o.isMesh || o.name === 'casco' || !m?.userData?.u?.uPaint || m.userData.livrea || visti.has(m)) return; visti.add(m); f(m); }); return visti.size; };
export const verniciabile = G => lamiere(G, () => {}) > 0;
/** Applica la scelta; senza scelta torna alla vernice di partenza. */
export function vernicia(G, s) {
  lamiere(G, m => {
    const u = m.userData.u, d = m.userData.diserie ||= { c: u.uPaint.value.getHex(), v: m.clearcoat }, f = FINITURE[s?.f || m.userData.finitura] || FINITURE.lucida;
    u.uPaint.value.setHex(s?.c ?? d.c); u.uFin.value.set(f[1], f[2]); if (d.v) m.clearcoat = d.v * f[3];
  });
  if (s?.c !== undefined || G.userData.intonate) { let base; lamiere(G, m => { base ??= m.userData.u.uPaint.value.getHex(); }); if (base !== undefined) intonaScritte(G, base); G.userData.intonate = true; }
  return G;
}
