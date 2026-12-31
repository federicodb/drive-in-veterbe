// Questura di via Mariano Romiti, parte di carta: il marciapiede lungo la cancellata e il cortile chiuso. La recinzione è modellata (tools/blender/landmark_questura.py).
// Riferimento: immagini di ottobre 2025 e ortofoto. STIMATA la larghezza del marciapiede.
const BORDO = [[269, 863.7], [273.6, 860.8], [276.7, 858.8], [278.4, 857.3], [279.05, 858.2], [279.35, 859.45], [280.25, 868.8], [281.65, 882.8], [282.7, 892.5], [283.95, 903.4], [285.15, 917.55], [285.65, 922.3], [285.95, 925.5], [285.6, 927.1], [284.6, 928.2], [277, 935.7], [271.6, 940.9], [269.9, 941.6], [267.7, 941.7]], LARGO = 1.7;
const CORTILE = [[285.2, 917.5], [285.95, 925.5], [284.6, 928.2], [271.6, 940.9], [267.7, 941.7], [264, 940.1], [253.1, 928], [259.8, 922.6], [256.1, 917.9], [261.1, 913], [272.4, 918.8], [280.9, 911]];
const dentro = (x, z, r) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
/** Prima di costruire la città: via la ringhiera generica e le soste del cortile, dentro il marciapiede a lastre che gira con la cancellata. */
export function sistemaQuestura(carta) {
  carta.muri = carta.muri.filter(m => !((m.k === 'R' || m.k === 'C') && m.v && m.p.every(([x, z]) => x > 253 && x < 286.5 && z > 857 && z < 942)));
  carta.soste = carta.soste.filter(s => !dentro(s[0], s[1], CORTILE));
  const P = []; BORDO.forEach((b, i) => { if (!i) return P.push(b); const a = BORDO[i - 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .8)); for (let k = 1; k <= n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
  const fuori = P.map(([x, z], i) => { const a = P[Math.max(0, i - 3)], b = P[Math.min(P.length - 1, i + 3)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x + (b[1] - a[1]) / l * LARGO, z - (b[0] - a[0]) / l * LARGO]; });
  carta.marc.push([[...fuori, ...P.slice().reverse()]]);
}
