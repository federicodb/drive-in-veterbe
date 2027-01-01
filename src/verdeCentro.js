// Verde diffuso reale del Centro Storico di Viterbo (Via Tommaso Carletti, San Pellegrino, San Carluccio,
// Via Cardinal La Fontaine, Via San Lorenzo, Via Saffi, Via Roma, Via Garibaldi, Via delle Fabbriche e vicoli):
// vasi in terracotta torniti aderenti ai muri, rampicanti (edera/gelsomino) e alberi/cespugli dei giardini
// retrostanti che l'ortofoto non vedeva nei vicoli in ombra. Sempre 100% fuori carreggiata.
import * as THREE from 'three';
import { telaio } from './archi.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hash = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };

// Alberi e cespugli reali lungo Via Tommaso Carletti (curva sud muretto in pietra, cortili e giardini verso Piazza San Sisto / Liceo Buratti)
// Formato: [x, z, specie (0 latifoglia, 1 cipresso, 2 pino, 3 olivo, 4 cespuglio, 5 leccio), scala, slancio, yOff?]
export const VERDE_CARLETTI = [
  // Curva del muretto in pietra su Via Carletti (giardino sopraelevato / scarpata interna)
  [93.8, 418.0, 4, .85, 1.05], [96.5, 424.5, 3, 1.15, 1.05], [99.8, 431.2, 4, .92, 1.10],
  [103.5, 438.5, 5, 1.75, 1.02], [107.2, 446.0, 1, .95, 1.28], [110.8, 453.5, 4, .88, 1.05],
  [115.2, 461.2, 3, 1.25, 1.00], [120.5, 467.8, 5, 1.85, 1.04], [126.4, 472.5, 4, .90, 1.10],
  // Giardini interni / sporgenze verdi sopra i muri lungo il tratto nord di Via Carletti (lato est e ovest)
  [79.2, 336.0, 3, 1.30, 1.05], [78.5, 355.5, 5, 1.65, 1.08], [94.8, 344.0, 4, .82, 1.15],
  [95.2, 376.0, 1, 1.05, 1.30], [78.0, 388.0, 3, 1.20, 1.05], [94.5, 398.5, 4, .85, 1.12],
];

// Alberi reali di Piazza della Trinità / San Giovanni Decollato (oltre all'albero sull'aiuola centrale,
// il piazzale alberato davanti a Osteria Tanta Robba e alla Chiesa della Santissima Trinità)
export const VERDE_TRINITA = [
  [-431.5, -138.0, 5, 2.25, 1.04], [-425.0, -144.5, 5, 2.10, 1.02],
  [-448.0, -135.5, 0, 2.15, 1.02], [-436.0, -134.0, 5, 2.00, 1.05],
  [-429.5, -149.0, 0, 2.20, 1.00],
];

/**
 * Costruisce vasi in terracotta torniti aderenti alle facciate lungo Via Tommaso Carletti e i vicoli del centro storico,
 * e popola city.vasi + city.verdeCentro (rampicanti edera/gelsomino + arbusti in vaso) che giardini.js renderizza
 * con lo stesso shader fogliame/stagioni del resto del gioco.
 */
export function costruisciVerdeCentro(kitCella, H, city) {
  city.vasi ||= [];
  city.verdeCentro ||= [];
  const nearCar = (x, z) => city.nearRoad?.(x, z, r => r.car);

  // Helper: posiziona un vaso in terracotta tornito aderente a un muro solo se 100% fuori carreggiata e fuori edifici
  const mettiVaso = (x, z, r = .24, h = .38, kPianta = .46, tinta = 0) => {
    if (city.solidAt?.(x, z)) return false;
    const nr = nearCar(x, z);
    // Franco di sicurezza: fuori dalla sede carrabile (nei vicoli stretti w<=4.8 sta rasente al muro)
    if (nr && nr.d < nr.r.w * .5 + (nr.r.w <= 4.8 ? .12 : .42)) return false;
    const K = kitCella(x, z);
    const y = H(x, z);
    const F = telaio(K, { x, z }, V(1, 0, 0), V(0, 0, 1), y - .02);
    const col = [.48 + (hash(x, z, 1) - .5) * .06, .25 + (hash(x, z, 2) - .5) * .04, .16];
    F.tornio(0, 0, 0, [
      [r * .66, 0], [r, h * .85], [r * 1.12, h * .87],
      [r * 1.12, h], [r * .92, h], [r * .88, h * .90], [0, h * .88]
    ], col, { m: 'plaster', n: 10 });
    city.verdeCentro.push([x, y + h - .05, z, kPianta, 4, 1.05 + hash(x, z, 3) * .25, tinta]);
    return true;
  };

  // Helper: rampicante (edera / gelsomino) aderente a una facciata tra yMin e yMax
  const mettiRampicante = (ax, az, bx, bz, nx, nz, yMin, yMax, nCiuffi, tinta = 0x3f5a2a) => {
    for (let i = 0; i < nCiuffi; i++) {
      const t = (i + .25 + hash(ax + i, az, 4) * .5) / nCiuffi;
      const x = ax + (bx - ax) * t + nx * .14;
      const z = az + (bz - az) * t + nz * .14;
      const y = H(x, z) + yMin + hash(x, z, 5 + i) * (yMax - yMin);
      const r = .36 + hash(x, z, 9 + i) * .28;
      city.verdeCentro.push([x, y, z, r, 4, .88 + hash(x, z, 11) * .3, tinta]);
    }
  };

  // 1) VIA TOMMASO CARLETTI — arredo verde mirato su entrambi i lati (vasi in terracotta + rampicanti sui muri in peperino)
  const CARLETTI = [[87.7, 321.3], [86.5, 362.8], [86.2, 405.7], [87.8, 410.5], [113.9, 470.2], [132.8, 478.6]];
  for (let s = 0; s < CARLETTI.length - 1; s++) {
    const [ax, az] = CARLETTI[s], [bx, bz] = CARLETTI[s + 1];
    const L = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
    for (let d = 4; d < L - 3; d += 7.5) {
      for (const lato of [-1, 1]) {
        // Cerca il bordo muro a 2.55..3.15 m dall'asse di Via Carletti (w = 4.5 m -> semilarghezza 2.25 m)
        const off = 2.68 + hash(d, lato, s) * .25;
        const x = ax + ux * d + nx * lato * off;
        const z = az + uz * d + nz * lato * off;
        if (hash(x, z, 7) < .68) {
          const r = .22 + hash(x, z, 8) * .08;
          mettiVaso(x, z, r, .34 + r * .3, .36 + hash(x, z, 9) * .18, hash(x, z, 10) < .25 ? 0x627c3a : 0);
        }
        // Rampicante (edera / gelsomino) in alto sul muro in corrispondenza dei palazzi di Via Carletti
        if (hash(x, z, 12) < .38 && city.solidAt?.(ax + ux * d + nx * lato * 3.8, az + uz * d + nz * lato * 3.8)) {
          const px0 = ax + ux * (d - 1.4) + nx * lato * 2.55, pz0 = az + uz * (d - 1.4) + nz * lato * 2.55;
          const px1 = ax + ux * (d + 1.4) + nx * lato * 2.55, pz1 = az + uz * (d + 1.4) + nz * lato * 2.55;
          mettiRampicante(px0, pz0, px1, pz1, -nx * lato, -nz * lato, 1.3, 3.6, 5, hash(x, z, 13) < .4 ? 0x4b6a32 : 0x3b5426);
        }
      }
    }
  }

  // 2) VERDE DIFFUSO SU TUTTO IL CENTRO STORICO: vasi davanti ai palazzi e rampicanti sui vicoli
  // Scansiona in modo leggero e deterministico i fronti degli edifici nel centro storico
  let vasiCentro = 0, rampCentro = 0;
  for (const b of city.B || []) {
    if (b.leggero || b.arco || !city.inCentro?.(b.cx, b.cz)) continue;
    const poly = b.o;
    if (!poly || poly.length < 3) continue;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], c = poly[(i + 1) % poly.length];
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 4.5 || L > 28) continue;
      const mx = (a[0] + c[0]) * .5, mz = (a[1] + c[1]) * .5;
      // Normale esterna al poligono
      let nx = -dz / L, nz = dx / L;
      if (city.solidAt?.(mx + nx * .45, mz + nz * .45)) { nx = -nx; nz = -nz; }
      if (city.solidAt?.(mx + nx * .45, mz + nz * .45)) continue; // cortile chiuso/muro interno
      // Solo fronti affacciati a una strada o piazza (entro 9 m)
      const nr = city.nearRoad?.(mx + nx * .35, mz + nz * .35);
      if (!nr || nr.d > 9.5) continue;

      const h0 = hash(mx, mz, 21);
      // ~38% dei fronti del centro storico ha 1 o 2 vasi in terracotta davanti al portone/muro
      if (h0 < .38 && vasiCentro < 220) {
        const t = .25 + hash(mx, mz, 22) * .5;
        const vx = a[0] + dx * t + nx * .30, vz = a[1] + dz * t + nz * .30;
        if (mettiVaso(vx, vz, .23 + hash(mx, mz, 23) * .07, .35 + hash(mx, mz, 24) * .12, .34 + hash(mx, mz, 25) * .18)) {
          vasiCentro++;
          if (L > 8 && hash(mx, mz, 26) < .45) {
            const vx2 = a[0] + dx * Math.min(.85, t + .22) + nx * .30, vz2 = a[1] + dz * Math.min(.85, t + .22) + nz * .30;
            if (mettiVaso(vx2, vz2, .21, .33, .32)) vasiCentro++;
          }
        }
      }
      // ~14% dei fronti nei vicoli ha un rampicante (edera o gelsomino) sopra il piano terra
      if (h0 >= .38 && h0 < .52 && rampCentro < 90 && b.topY - b.gMin > 5.5) {
        const t0 = .20, t1 = Math.min(.80, t0 + 3.2 / L);
        mettiRampicante(
          a[0] + dx * t0, a[1] + dz * t0,
          a[0] + dx * t1, a[1] + dz * t1,
          nx, nz, 1.4, Math.min(4.2, b.topY - b.gMin - 1.2), 4,
          hash(mx, mz, 29) < .45 ? 0x4b6a32 : 0x3b5426
        );
        rampCentro++;
      }
    }
  }
}
