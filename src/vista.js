// Che cosa si vede davvero: raggi sulla pianta con le altezze di case e terreno. Dal punto di vista si va verso l'esterno tenendo l'angolo
// più alto già coperto; ciò che resta sotto quell'angolo è nascosto. Costa circa un millisecondo e non aspetta la scheda video.
const C = 64, RESTA = 24;   // lato delle celle; fotogrammi in cui una cella resta accesa dopo essere stata vista

export function creaVista(B, H, area) {
  const x0 = area[0] - 20, z0 = area[1] - 20, W = Math.ceil(area[2] + 20 - x0), D = Math.ceil(area[3] + 20 - z0);
  const PZ = W + 63 >> 6, alt = [], chi = [], ci = Math.floor(x0 / C), cj = Math.floor(z0 / C), nc = Math.floor((x0 + W) / C) - ci + 1, nr = Math.floor((z0 + D) / C) - cj + 1;
  const cella = (x, z) => { const i = Math.floor(x / C) - ci, j = Math.floor(z / C) - cj; return i < 0 || j < 0 || i >= nc || j >= nr ? -1 : j * nc + i; };
  const casa = new Int32Array(B.length + 1), passa = new Uint8Array(B.length + 1), cima = new Float32Array(B.length + 1), X = [];
  B.forEach((b, n) => { // riempimento a righe, 1 m
    casa[n + 1] = cella(b.cx, b.cz); cima[n + 1] = b.topY + 3.6; passa[n + 1] = b.arco || /roof|bridge|carport|canopy/.test(b.t.building || '') ? 1 : 0; const R = [b.o, ...b.holes];
    for (let j = Math.max(0, Math.floor(b.bb[1] - z0)); j <= Math.min(D - 1, b.bb[3] - z0); j++) { const z = z0 + j + .5; X.length = 0; for (const r of R) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const p = r[i], q = r[k]; if ((p[1] > z) !== (q[1] > z)) X.push(p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1])); }
      X.sort((a, c) => a - c); for (let i = 0; i + 1 < X.length; i += 2) for (let k = Math.max(0, Math.ceil(X[i] - x0 - .5)); k <= Math.min(W - 1, X[i + 1] - x0 - .5); k++) { const t = (j >> 6) * PZ + (k >> 6), m = (j & 63) << 6 | k & 63; if (!alt[t]) { alt[t] = new Float32Array(4096).fill(-1e9); chi[t] = new Uint16Array(4096); } if (b.topY > alt[t][m]) { alt[t][m] = b.topY; chi[t][m] = n + 1; } } }
  });
  const g4 = W + 3 >> 2, h4 = D + 3 >> 2, suolo = new Float32Array(g4 * h4); for (let j = 0; j < h4; j++) for (let i = 0; i < g4; i++) suolo[j * g4 + i] = H(x0 + i * 4 + 2, z0 + j * 4 + 2);
  const tC = new Int32Array(nc * nr).fill(-1e6), tG = tC.slice(), tA = tC.slice(); let t = 0, ux = 1e9, uy = 0, uz = 0, ua = 9, tu = -99, attiva = true, pari = 0;
  const V = {
    /** c'è una casa piena in quel punto (serve anche alla luce dei lampioni) */
    solido(x, z) { const i = Math.floor(x - x0), j = Math.floor(z - z0); if (i < 0 || j < 0 || i >= W || j >= D) return false; const n = chi[(j >> 6) * PZ + (i >> 6)]?.[(j & 63) << 6 | i & 63]; return n > 0 && !passa[n]; },
    get attiva() { return attiva; }, set attiva(v) { attiva = v; },
    aggiorna(cam) {
      t++; const e = cam.matrixWorld.elements, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, dx = -e[8], dz = -e[10], piatto = Math.hypot(dx, dz), az = Math.atan2(dz, dx);
      const da = Math.abs(Math.atan2(Math.sin(az - ua), Math.cos(az - ua))); const mosso = Math.hypot(cx - ux, cy - uy, cz - uz); if (mosso < 1.2 && da < .04 && t - tu < 8) return; const salto = mosso > 5 || da > .3; pari ^= 1; ux = cx; uy = cy; uz = cz; ua = az; tu = t;
      const hf = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + .16, mezzo = piatto < .75 ? Math.PI : Math.min(Math.PI, hf / Math.max(.4, piatto)), n = Math.ceil(mezzo * 2 / .0095);
      const c0 = cella(cx, cz); if (c0 >= 0) tC[c0] = tG[c0] = tA[c0] = t;
      // raggi alterni: una volta i pari, una i dispari (le celle restano accese 24 fotogrammi); tutti insieme solo se la camera salta
      for (let k = salto ? 0 : pari; k <= n; k += salto ? 1 : 2) {
        const a = az - mezzo + 2 * mezzo * k / n, s = Math.sin(a), c = Math.cos(a); let m = -1e9, prima = -1e9, dentro = true;
        for (let d = .7; d < 480; d += Math.max(1, d * .012)) {
          const x = cx + c * d - x0, z = cz + s * d - z0; if (x < 0 || z < 0 || x >= W || z >= D) break;
          const p = (z >> 6) * PZ + (x >> 6), e = (z & 63) << 6 | x & 63, b = chi[p] ? chi[p][e] : 0, g = suolo[(z >> 2) * g4 + (x >> 2)], q = cella(x + x0, z + z0);
          if ((g + 22 - cy) / d > m) { tA[q] = t; if ((g + 3.4 - cy) / d > m) tG[q] = t; }
          let h = -1e9; if (b) { if (casa[b] >= 0 && (cima[b] - cy) / d > m) tC[casa[b]] = t; if (!passa[b]) h = alt[p][e]; }
          if (dentro) { if (h > cy) continue; dentro = false; }                     // telecamera a filo o dentro un muro: si parte da fuori
          const o = Math.max(Math.min(h, prima), g - .5), sl = (o - cy) / d; prima = h; if (sl > m) m = sl;  // copre solo chi è spesso almeno due passi
          if (m > 1.6) break;
        }
      }
    },
    /** cella di case / punto con cose basse (persone, auto, insegne) / punto con cose alte (alberi, mura) */
    case(x, z) { const c = cella(x, z); return !attiva || c < 0 || t - tC[c] < RESTA; },
    basso(x, z) { const c = cella(x, z); return !attiva || c < 0 || t - tG[c] < RESTA; },
    alto(x, z) { const c = cella(x, z); return !attiva || c < 0 || t - tA[c] < RESTA; }
  };
  return V;
}
