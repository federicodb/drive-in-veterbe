// Attorno al ponte del Duomo: la soletta arriva fino alla piazza (la strada è tutta sostenuta), i muri rilevati a pezzi lasciano il posto ai parapetti continui di pontedelduomo.js, e a nord la scalinata scende a via Sant'Antonio.
// Misurati: filo dei parapetti (ortofoto 2017 e 2023), spigoli delle case e quote in alto e in basso (carta regionale). La scala c'è in OpenStreetMap e nelle foto di via San Lorenzo; numero e misura dei gradini STIMATI dal dislivello.
export const SUD = [[-388.3, 298.1], [-381.6, 300], [-374.9, 301.9], [-361.9, 305.1], [-349.4, 308.7]], NORD = [[-374.2, 295.1], [-370.6, 296.1], [-362.5, 298.3], [-354.5, 299.9], [-347.6, 301.7]];
const ALTO = [[-347.9, 301.5], [-347.6, 300.3]], BASSO = [[-362.2, 298.1], [-361.2, 292.9]], N = 40;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], vicino = (x, z, a, b) => Math.hypot(a - x, b - z);
const dentro = (r, x, z) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
const ponte = carta => carta.ponti.find(p => p.r.some(q => vicino(q[0], q[1], -373.9, 295.2) < .6));

/** Prima dei raccordi: contorno della soletta. */
export function solettaDuomo(carta) {
  const p = ponte(carta); if (!p) return; const H = carta.heightAt;
  p.r = [[-349.4, 308.7], [-361.9, 305.1], [-373.5, 302.3], [-376.1, 301.5], [-388.3, 298.1], [-385.3, 296.7], [-379.8, 294.3], [-373.9, 295.2], [-370.6, 296.1], [-362.5, 298.3], [-354.5, 299.9], [-347.2, 301.8]];
  p.z = [H(-348.2, 307.5), -4.61, -4.67, -4.71, -4.83, -4.81, -4.75, -4.69, -4.67, -4.61, -4.6, H(-346, 303)]; p.tri = null; p.parapettiPropri = true;
}
/** Dopo la posa delle carreggiate: gradini e terreno sotto la scala e sotto la soletta. */
export function scalaDuomo(carta) {
  const p = ponte(carta); if (!p) return; const g = carta.griglia, su = -4.6, giu = carta.heightAt(-365, 295.2), quota = t => su + (giu - su) * Math.max(0, Math.min(1, t)), q0 = Array.from(carta.quoteGradini || []); while (q0.length < carta.gradini.length) q0.push(NaN);
  const A = mix(...ALTO, .5), B = mix(...BASSO, .5), L = vicino(...A, ...B), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], contorno = [ALTO[0], BASSO[0], BASSO[1], ALTO[1]];
  for (let j = Math.floor((286 - g.z) / g.p); j <= (306 - g.z) / g.p; j++) for (let i = Math.floor((-368 - g.x) / g.p); i <= (-344 - g.x) / g.p; i++) { const x = g.x + i * g.p, z = g.z + j * g.p, k = j * g.nx + i, a = ((x - A[0]) * u[0] + (z - A[1]) * u[1]) / L, l = Math.abs((x - A[0]) * -u[1] + (z - A[1]) * u[0]), mezza = .6 + a * 2.1; if (a < .02 || a > 1.02 || l > mezza + 3) continue; const y = quota(a) - .28; if (g.h[k] > y || dentro(contorno, x, z)) g.h[k] = y; }
  for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; carta.gradini.push([mix(ALTO[0], BASSO[0], a), mix(ALTO[0], BASSO[0], b), mix(ALTO[1], BASSO[1], b), mix(ALTO[1], BASSO[1], a)]); q0.push(su - (su - giu) * (i + 1) / (N + 1)); }
  carta.gradini.push([BASSO[0], mix(ALTO[0], BASSO[0], 1.1), mix(ALTO[1], BASSO[1], 1.1), BASSO[1]]); q0.push(giu);   // pianerottolo: il terreno abbassato sotto la scala lasciava uno scalino doppio al piede
  carta.quoteGradini = q0; carta.pub.push([contorno]);
  // via i pezzi di muretto rilevati: li sostituiscono i parapetti, e quello in basso sbarrava il piede della scala. Qui, perché prima sgombra.js li ha già spezzati
  const via = q => vicino(...q, -388.3, 298.1) < .3 || vicino(...q, -381.6, 300) < .3 || vicino(...q, -374.8, 301.8) < .2 || vicino(...q, -349.4, 308.7) < .3 || vicino(...q, -362.4, 304.9) < .2 || vicino(...q, -364.2, 297.8) < .3;
  carta.muri = carta.muri.filter(m => !(m.k !== 'S' || m.p.length === 4) || !m.p.some(via));
}
export const CORRIMANO = { da: ALTO[1], a: BASSO[1], su: -4.6, n: N };
