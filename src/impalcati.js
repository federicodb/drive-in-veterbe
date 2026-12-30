// Impalcati di ponti e coperture di gallerie: un solo insieme di triangoli per vista, collisioni e quota di chi ci passa.
// I contorni lunghi non sono piani (seguono la strada rilevata): si triangolano unendo i due bordi per la via più corta (Delaunay), senza schegge da un capo all'altro.
import * as THREE from 'three';

/** Toglie il vertice di chiusura ripetuto e completa le quote mancanti. */
export function pulisci({ r, z, m }) {
  const n = r.length, a = r[0], b = r[n - 1];
  if (n > 3 && Math.hypot(a[0] - b[0], a[1] - b[1]) < .02) r = r.slice(0, -1);
  return { r, z: r.map((_, i) => z[i] ?? m), m };
}

const verso = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** d sta dentro il cerchio per a, b, c (in senso antiorario) */
const nelCerchio = (a, b, c, d) => {
  const [ax, ay, bx, by, cx, cy] = [a[0] - d[0], a[1] - d[1], b[0] - d[0], b[1] - d[1], c[0] - d[0], c[1] - d[1]];
  return (ax * ax + ay * ay) * (bx * cy - cx * by) - (bx * bx + by * by) * (ax * cy - cx * ay) + (cx * cx + cy * cy) * (ax * by - bx * ay) > 1e-7;
};

/** Triangoli (indici in p.r), con la faccia verso l'alto. */
export function triangoli(p) {
  if (p.tri) return p.tri;
  const r = p.r, T = THREE.ShapeUtils.triangulateShape(r.map(q => new THREE.Vector2(...q)), []).map(t => verso(r[t[0]], r[t[1]], r[t[2]]) < 0 ? [t[0], t[2], t[1]] : [...t]);
  for (let giro = 0, mossi = 1; mossi && giro < 40; giro++) {
    mossi = 0; const lati = new Map(); T.forEach((t, i) => t.forEach((a, k) => lati.set(a + ',' + t[(k + 1) % 3], [i, k]))); const toccati = new Set();
    for (const [e, [i, k]] of lati) {
      const [a, b] = e.split(',').map(Number), o = lati.get(b + ',' + a); if (!o || toccati.has(i) || toccati.has(o[0])) continue;
      const c = T[i][(k + 2) % 3], d = T[o[0]][(o[1] + 2) % 3];
      if (!nelCerchio(r[a], r[b], r[c], r[d]) || verso(r[c], r[a], r[d]) <= 1e-6 || verso(r[c], r[d], r[b]) <= 1e-6) continue;
      T[i] = [c, a, d]; T[o[0]] = [c, d, b]; toccati.add(i).add(o[0]); mossi++;
    }
  }
  return p.tri = T.map(t => [t[0], t[2], t[1]]);
}

/** Quota dell'impalcato in x,z, oppure null se il punto ne sta fuori. */
export function quotaSu(p, x, z) {
  for (const t of triangoli(p)) {
    const [a, b, c] = t.map(i => p.r[i]), D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(D) < 1e-9) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (z - c[1])) / D, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (z - c[1])) / D;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return u * p.z[t[0]] + v * p.z[t[1]] + (1 - u - v) * p.z[t[2]];
  }
  return null;
}
