// Niente nella città vecchia è dritto: rumore continuo nel mondo, così due pezzi che si toccano si deformano allo stesso modo e non si aprono fessure.
const h2 = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/** rumore di valore in −1..1; l = lunghezza d'onda in metri, k = canale */
export function onda(x, z, l = 1.7, k = 0) { x = x / l + k * 37.1; z = z / l - k * 19.7; const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return ((h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b) * 2 - 1; }
export const caso = (x, z, k = 0) => h2(Math.round(x * 50) + k * 7919, Math.round(z * 50) - k * 104729);
/** Consuma un modello: ogni vertice si sposta secondo la propria posizione (amp in metri). Gli spigoli smettono di essere perfetti, la maglia resta chiusa. */
export function consuma(g, amp = .008, l = .23) {
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = y * 1.7; p.setXYZ(i, x + onda(x + q, z, l, 1) * amp, y + onda(x + q, z, l, 2) * amp * .7, z + onda(x + q, z, l, 3) * amp); }
  g.computeVertexNormals(); return g;
}
