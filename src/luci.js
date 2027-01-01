// Notte: lampioni di tutta la città e fari di chi circola.
// Fatti (stampa locale 2016-2026): illuminazione a LED; in centro lanterne a gabbia senza vetro, dalla luce giudicata «fredda»; più buie via Ascenzi, il Sacrario e la Trinità.
// STIMATI: passo, altezza e posizione dei punti luce, tranne quelli mappati in OpenStreetMap. Fuori dall'abitato non ci sono lampioni.
import { H } from './city.js';
import { uFari, NFARI } from './render/lume.js';

const BUIE = /ascenzi|sacrario|trinit/i, GROSSA = /^(trunk|primary|secondary|tertiary)/;
export function creaLampioni(city) {
  const out = [], C = 24, G = new Map(), solido = city.solidAt, pub = city.pub || (() => 1), chi = (x, z) => Math.floor(x / C) + ',' + Math.floor(z / C);
  const presso = (x, z, r) => { const i = Math.floor(x / C), j = Math.floor(z / C); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const o of G.get(a + ',' + b) || []) { const d = Math.hypot(o.x - x, o.z - z); if (d >= r) continue; let muro = false; for (let t = 1; t < d - 1.2 && !muro; t++) muro = solido(x + (o.x - x) * t / d, z + (o.z - z) * t / d); if (!muro) return true; } return false; };      // un lampione dietro una casa non conta
  const metti = o => { const k = chi(o.x, o.z); (G.get(k) || G.set(k, []).get(k)).push(o); out.push(o); };
  for (const p of city.lampNodes || []) if (!solido(p[0], p[1])) metti({ x: p[0], y: H(p[0], p[1]) + 3.85, z: p[1], h: 3.85, k: 'lanterna', f: 1.0 });
  // Punti luce reali sulle lanterne storiche del Ponte del Duomo e nelle piazze monumentali (tarati per atmosfera notturna reale, senza sovraesposizione)
  const PIAZZE_LUCI = [
    [-374.9, 301.72, 2.85, 1.15], [-361.9, 304.92, 2.85, 1.15], [-370.6, 296.28, 2.85, 1.15], [-362.5, 298.48, 2.85, 1.15],
    [-456, 266, 6.2, 1.75], [-462, 240, 6.4, 1.80], // Piazza San Lorenzo (Duomo e Palazzo dei Papi)
    [-312, 310, 5.4, 1.55], [-301, 304, 5.2, 1.45], // Piazza della Morte
    [-260, 214, 5.6, 1.60], [-268, 206, 5.4, 1.50], // Piazza del Gesù
    [-225, 348, 5.0, 1.50], [-115, 436, 5.2, 1.55], // Piazza San Carluccio e Piazza San Pellegrino
    [-162, 165, 6.4, 1.85], [-145, 178, 6.2, 1.75], // Piazza del Plebiscito
    [-85, 128, 5.8, 1.65], [85, 298, 5.8, 1.65],    // Piazza delle Erbe e Fontana Grande
    [-156, -455, 6.4, 1.80], [-220, -120, 6.2, 1.75], // Piazza della Rocca e Sacrario
  ];
  for (const [lx, lz, lh, lf] of PIAZZE_LUCI) if (!solido(lx, lz)) metti({ x: lx, y: H(lx, lz) + lh, z: lz, h: lh, k: 'luce', f: lf });
  const case_ = (x, z) => { let n = 0; for (let a = 0; a < 8; a++) for (const d of [13, 24, 38]) if (solido(x + Math.cos(a * .785) * d, z + Math.sin(a * .785) * d)) { n++; break; } return n; };
  const vie = city.roads.filter(r => r.p.length > 1 && !/path|track|motorway|proposed/.test(r.kind) && !(r.kind === 'service' && !r.n) && !(r.ponte >= 0)).sort((a, b) => GROSSA.test(b.kind) - GROSSA.test(a.kind));
  for (const r of vie) {
    const grossa = GROSSA.test(r.kind), buia = BUIE.test(r.n || ''); let acc = 7, lato = 1;
    for (let i = 0; i + 1 < r.p.length; i++) {
      const a = r.p[i], b = r.p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .1) continue;
      for (; acc < L; ) {
        const x = a[0] + dx * acc / L, z = a[1] + dz * acc / L, centro = city.inCentro(x, z); acc += (centro ? 14.5 : grossa ? 21 : 23); lato = -lato;
        if (solido(x, z) || presso(x, z, centro ? 9.5 : 15)) continue;
        if (centro) { // lanterna a muro su tutte le vie del centro, ben leggibile la sera e la notte
          for (const s of [lato, -lato]) { const nx = -dz / L * s, nz = dx / L * s; let d = .3; while (d < 14 && !solido(x + nx * d, z + nz * d)) d += .15; if (d >= 14 || !solido(x + nx * (d + .8), z + nz * (d + .8))) continue; const X = x + nx * (d - .62), Z = z + nz * (d - .62); metti({ x: X, y: H(X, Z) + 4.6, z: Z, h: 4.6, k: 'muro', n: { x: -nx, z: -nz }, f: buia ? 1.25 : 1.65 }); break; }
        } else { // palo stradale su tutte le strade urbane (escluse solo le strade di campagna senza case)
          if (case_(x, z) < 1) continue;
          const s0 = grossa ? lato : 1; for (const s of [s0, -s0]) { const nx = -dz / L * s, nz = dx / L * s, o = (r.o || 0) * s; let d = o + r.w / 2 - .4, ok = false; for (; d < o + r.w / 2 + 3.2; d += .2) { const X = x + nx * d, Z = z + nz * d; if (solido(X, Z)) break; if (pub(X, Z) !== 1) { ok = true; break; } } if (!ok) continue; d += .3; const X = x + nx * d, Z = z + nz * d; if (solido(X, Z) || city.nearRoad(X, Z)?.d < 1.6 || city.inCorsia?.(X, Z, -.15)) continue;
            const h = grossa ? 8.6 : 6.8, br = grossa ? 1.5 : .9; metti({ x: X - nx * br, y: H(X, Z) + h, z: Z - nz * br, h, br, k: 'palo', n: { x: -nx, z: -nz }, f: grossa ? 3.45 : 2.55 }); break; }
        }
      }
      acc -= L;
    }
  }
  return { tutti: out, attorno: (x, z, R) => out.filter(o => Math.abs(o.x - x) < R && Math.abs(o.z - z) < R) };
}

/** Anabbaglianti di chi circola: i più vicini illuminano davvero strada, muri e persone; il fascio si ferma alla prima casa. */
export function creaFari({ city, traffico, mobile }) {
  const N = mobile ? 3 : NFARI, scelti = []; let giro = 0;
  const arriva = (x, z, s, c) => { let d = 1; while (d < 78 && !city.solidAt(x + s * d, z + c * d)) d += 1; return d + .8; };
  return (px, pz, cam, buio) => {
    if (buio < .02) { uFari[3] = 0; return; }
    if (giro++ % 5 === 0) { const e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10]; scelti.length = 0; for (const c of traffico.auto) { if (!c.via || c.v.hidden) continue; const v = c.v, s = Math.sin(v.yaw), k = Math.cos(v.yaw), a = v.x + s * 18 - px, b = v.z + k * 18 - pz, d = Math.hypot(a, b); if (d < 105) scelti.push([d + (a * fx + b * fz < -8 ? 40 : 0), c]); } scelti.sort((a, b) => a[0] - b[0]); scelti.length = Math.min(scelti.length, N);
      for (const q of scelti) { const c = q[1], v = c.v; c.luce = arriva(v.x + Math.sin(v.yaw) * c.S_.L / 2, v.z + Math.cos(v.yaw) * c.S_.L / 2, Math.sin(v.yaw), Math.cos(v.yaw)); } }
    let i = 0; for (const [, c] of scelti) { if (!c.via) continue; const v = c.v, s = Math.sin(v.yaw), k = Math.cos(v.yaw), l = c.S_.L / 2 - .1, o = i * 8; uFari[o] = v.x + s * l; uFari[o + 1] = v.y + (c.S_.H > 2 ? .85 : .66); uFari[o + 2] = v.z + k * l; c.acceso = Math.min(1, (c.acceso || 0) + .06); uFari[o + 3] = buio * (c.S_.uno || c.S_.fermo ? 95 : 185) * c.acceso; uFari[o + 4] = s; uFari[o + 5] = k; c.lung = (c.lung || c.luce) + (c.luce - (c.lung || c.luce)) * .2; uFari[o + 6] = c.lung; uFari[o + 7] = Math.tan(v.pitch || 0); i++; }
    for (const c of traffico.auto) if (c.acceso && !scelti.some(q => q[1] === c)) c.acceso = 0;
    if (i < NFARI) uFari[i * 8 + 3] = 0;
  };
}
