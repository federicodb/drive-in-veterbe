// Cadute: distanza di proiezione contro la formula nota s = v²/(2μg), senza browser. uso: node tools/cadute.mjs
import { corpo, passo, scambio } from '../src/cadute.js'; let ko = 0;
for (const [chi, M, hw] of [['bici', 90, .3], ['moto', 260, .36], ['auto', 1100, .85], ['autobus', 7200, 1.2]]) for (const kmh of [10, 20, 30, 50, 70]) {
  const v = kmh / 3.6, r = scambio(v, M).preso * .85; if (r < 1.7) { console.log(chi, kmh, 'km/h: barcolla, prende', r.toFixed(1), 'm/s'); continue; }
  const q = corpo({ x: 0, z: 0, y: 0, vx: 0, vz: r, vy: hw > .6 ? Math.min(3.4, r * .16) : .3, alto: hw > .6 ? .68 : 1.02, yaw: 1.5, dv: r }); let t = 0, hm = 0, giri = 0, f = false; while (t < 30 && !(f = passo(q, 1 / 60, () => 0, () => false))) { t += 1 / 60; hm = Math.max(hm, q.h); giri = Math.max(giri, Math.abs(q.th)); }
  const s = r * r / (2 * .62 * 9.81), ok = f && q.z > s * .6 && q.z < s * 2 + 1.2 && hm < 2.4 && Math.abs(q.h - .95) < .02; if (!ok) ko++;
  console.log(ok ? 'ok ' : 'KO ', chi, kmh, 'km/h: prende', (r * 3.6).toFixed(0), 'km/h, vola per', q.z.toFixed(1), 'm (formula', s.toFixed(1) + '), quota max', hm.toFixed(2), 'giro', (giri * 57.3).toFixed(0) + '°, in piedi dopo', t.toFixed(1), 's');
}
console.log(ko ? ko + ' FUORI NORMA' : 'tutto verosimile'); process.exit(ko ? 1 : 0);
