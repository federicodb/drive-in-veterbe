// Altimetria di ripiego per le aree fuori dalla carta regionale (src/carta.js), base SRTM a circa 30 m.
// Usa i tile open-data AWS Mapzen Terrarium (SRTM + Copernicus, zero API key, ~40 KB totali)
// con cache locale in IndexedDB e interpolazione bilineare fluida.
import { cacheGet, cachePut } from './osm.js';

const ZOOM = 14; // ~9.5 m/pixel (4x più dettagliato rispetto a z=13!) per massima fedeltà del terreno di Viterbo
const TILE_URL = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;

function latLonToTile(lat, lon, z) {
  const n = 1 << z;
  const x = Math.floor(((lon + 180) / 360) * n);
  const rad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n);
  return [x, y];
}

function latLonToPixel(lat, lon, z) {
  const n = 1 << z;
  const px = ((lon + 180) / 360) * n * 256;
  const rad = (lat * Math.PI) / 180;
  const py = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n * 256;
  return [px, py];
}

async function fetchTileData(z, x, y) {
  const key = `dem-${z}-${x}-${y}`;
  const cached = await cacheGet(key);
  if (cached && cached.length === 256 * 256) return new Float32Array(cached);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  const res = await fetch(TILE_URL(z, x, y), { mode: 'cors', signal: ctrl.signal });
  clearTimeout(timer);
  if (!res.ok) throw new Error(`DEM HTTP ${res.status}`);
  const blob = await res.blob();
  const bmp = await createImageBitmap(blob);

  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(bmp, 0, 0);
  bmp.close?.();

  const rgba = cx.getImageData(0, 0, 256, 256).data;
  const elev = new Float32Array(256 * 256);
  for (let i = 0; i < 256 * 256; i++) {
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    elev[i] = (r * 256 + g + b / 256) - 32768;
  }

  // Leggero smoothing 3x3 per eliminare i micro-gradini di quantizzazione SRTM
  const smooth = new Float32Array(256 * 256);
  for (let py = 0; py < 256; py++) {
    for (let px = 0; px < 256; px++) {
      let s = 0, w = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = Math.min(255, Math.max(0, py + dy));
        for (let dx = -1; dx <= 1; dx++) {
          const nx = Math.min(255, Math.max(0, px + dx));
          const k = (dx === 0 && dy === 0) ? 4 : (dx === 0 || dy === 0) ? 2 : 1;
          s += elev[ny * 256 + nx] * k;
          w += k;
        }
      }
      smooth[py * 256 + px] = s / w;
    }
  }

  await cachePut(key, smooth);
  return smooth;
}

export async function loadDEM(lat0, lon0, radiusMeters = 1800) {
  const dLat = radiusMeters / 111132;
  const dLon = radiusMeters / (111320 * Math.cos((lat0 * Math.PI) / 180));
  const [tx0, ty0] = latLonToTile(lat0 + dLat, lon0 - dLon, ZOOM);
  const [tx1, ty1] = latLonToTile(lat0 - dLat, lon0 + dLon, ZOOM);

  const tiles = new Map();
  const jobs = [];
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      jobs.push(
        fetchTileData(ZOOM, tx, ty).then(grid => tiles.set(`${tx},${ty}`, grid))
      );
    }
  }
  await Promise.all(jobs);

  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180);

  const rawAtLatLon = (lat, lon) => {
    const [gpx, gpy] = latLonToPixel(lat, lon, ZOOM);
    const ix = Math.floor(gpx), iy = Math.floor(gpy);
    const fx = gpx - ix, fy = gpy - iy;

    const sample = (px, py) => {
      const tx = Math.floor(px / 256), ty = Math.floor(py / 256);
      const grid = tiles.get(`${tx},${ty}`);
      if (!grid) return 326;
      const lx = ((px % 256) + 256) % 256;
      const ly = ((py % 256) + 256) % 256;
      return grid[ly * 256 + lx];
    };

    const h00 = sample(ix, iy);
    const h10 = sample(ix + 1, iy);
    const h01 = sample(ix, iy + 1);
    const h11 = sample(ix + 1, iy + 1);
    return (h00 * (1 - fx) + h10 * fx) * (1 - fy) + (h01 * (1 - fx) + h11 * fx) * fy;
  };

  // Quota di riferimento al centro di Viterbo (così il mondo parte vicino a y=0)
  const baseElev = rawAtLatLon(lat0, lon0);

  // Griglia locale ad alta risoluzione (~5 m/cella) per massima fedeltà topografica
  const SPAN = Math.max(2400, radiusMeters * 2.2);
  const RES = 420;
  const grid = new Float32Array(RES * RES);
  let minH = 1e9, maxH = -1e9;
  for (let j = 0; j < RES; j++) {
    const z = (j / (RES - 1) - 0.5) * SPAN;
    const lat = lat0 - z / 111132;
    for (let i = 0; i < RES; i++) {
      const x = (i / (RES - 1) - 0.5) * SPAN;
      const lon = lon0 + x / kx;
      const h = (rawAtLatLon(lat, lon) - baseElev);
      grid[j * RES + i] = h;
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }
  }


  function heightAt(x, z) {
    const u = (x / SPAN + 0.5) * (RES - 1);
    const v = (z / SPAN + 0.5) * (RES - 1);
    const i0 = Math.max(0, Math.min(RES - 2, Math.floor(u)));
    const j0 = Math.max(0, Math.min(RES - 2, Math.floor(v)));
    const fx = Math.max(0, Math.min(1, u - i0));
    const fy = Math.max(0, Math.min(1, v - j0));
    const h00 = grid[j0 * RES + i0];
    const h10 = grid[j0 * RES + i0 + 1];
    const h01 = grid[(j0 + 1) * RES + i0];
    const h11 = grid[(j0 + 1) * RES + i0 + 1];
    return (h00 * (1 - fx) + h10 * fx) * (1 - fy) + (h01 * (1 - fx) + h11 * fx) * fy;
  }

  return {
    baseElev,
    minH,
    maxH,
    span: SPAN,
    heightAt
  };
}
