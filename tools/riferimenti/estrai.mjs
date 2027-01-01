// Estrae fotogrammi stradali reali (0 €, sole licenze aperte) lungo le vie prioritarie di Viterbo.
// Fonti: 1) Panoramax (api.panoramax.xyz)  2) Mapillary API v4 (se MAPILLARY_TOKEN)  3) Wikimedia Commons (fallback CC0/CC-BY/PD).
// Uso: node tools/riferimenti/estrai.mjs [--vie "Via San Pellegrino,Via Aurelio Saffi,..."] [--passo 28] [--out dir] [--forza]
import fs from 'fs';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CARTA_BIN = path.join(ROOT, 'public/data/viterbo-carta.bin');
const UA = 'DriveInVeterbe-Riferimenti/1.0 (https://github.com/federicodb/drive_in_veterbe; AGPL-3.0)';
const DEFAULT_VIE = ['Via San Pellegrino', 'Via Aurelio Saffi', 'Corso Italia', 'Via Cavour'];
const DEFAULT_OUT = path.join(os.homedir(), '.cache/viterbo-lavoro/riferimenti');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const VIE = opt('--vie', '').split(',').map(s => s.trim()).filter(Boolean);
const vieList = VIE.length ? VIE : DEFAULT_VIE;
const PASSO = Math.max(10, Number(opt('--passo', 28)) || 28);
const OUT = path.resolve(opt('--out', DEFAULT_OUT));
const FORZA = args.includes('--forza');
const MAPILLARY_TOKEN = process.env.MAPILLARY_TOKEN || '';

const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const angDiff = (a, b) => { const d = Math.abs(((a - b) % 360 + 540) % 360 - 180); return d; };
const azFromDir = (dx, dz) => ((Math.atan2(dx, -dz) * 180 / Math.PI) + 360) % 360; // 0=N (-z), 90=E (+x), 180=S (+z), 270=W (-x)
const stripHtml = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function anello(a, s) {
  const o = [];
  let x = 0, z = 0;
  for (let i = 0; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; o.push([x / s, z / s]); }
  return o;
}

/** Concatena segmenti stradali con estremità vicine (< 2 m) in catene ordinate. */
function concatena(segs) {
  const rem = segs.map(s => s.slice()).filter(s => s.length >= 2);
  const chains = [];
  while (rem.length) {
    const ch = rem.shift();
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < rem.length; i++) {
        const s = rem[i], a = ch[0], b = ch[ch.length - 1], s0 = s[0], s1 = s[s.length - 1];
        if (dist(b, s0) < 2) { ch.push(...s.slice(1)); rem.splice(i, 1); changed = true; break; }
        if (dist(b, s1) < 2) { ch.push(...s.slice(0, -1).reverse()); rem.splice(i, 1); changed = true; break; }
        if (dist(a, s1) < 2) { ch.unshift(...s.slice(0, -1)); rem.splice(i, 1); changed = true; break; }
        if (dist(a, s0) < 2) { ch.unshift(...s.slice(1).reverse()); rem.splice(i, 1); changed = true; break; }
      }
    }
    chains.push(ch);
  }
  return chains.sort((a, b) => lung(b) - lung(a));
}

function lung(pts) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i]);
  return L;
}

function campionaCatena(pts, passo) {
  const L = lung(pts);
  if (L < 4) return [];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  const at = d => {
    const clamped = Math.max(0, Math.min(L, d));
    let i = 1;
    while (i < cum.length - 1 && cum[i] < clamped) i++;
    const seg = Math.max(1e-6, cum[i] - cum[i - 1]), t = (clamped - cum[i - 1]) / seg;
    const p0 = pts[i - 1], p1 = pts[i];
    return { x: p0[0] + (p1[0] - p0[0]) * t, z: p0[1] + (p1[1] - p0[1]) * t, dx: p1[0] - p0[0], dz: p1[1] - p0[1] };
  };
  const marg = L > 24 ? 6 : L * 0.2;
  const n = Math.max(1, Math.round((L - marg * 2) / passo) + 1);
  const out = [];
  for (let k = 0; k < n; k++) {
    const d = n === 1 ? L / 2 : marg + (L - marg * 2) * (k / (n - 1));
    const q = at(d);
    const az = azFromDir(q.dx, q.dz);
    out.push({ x: q.x, z: q.z, prog: Math.round(d), azimuth: Math.round(az), verso: 'andata' });
    // sui tratti lunghi (> 60 m) aggiunge anche lo scorcio di ritorno ogni 2 passi sui punti interni
    if (L > 60 && k > 0 && k < n - 1 && k % 2 === 1) {
      out.push({ x: q.x, z: q.z, prog: Math.round(d), azimuth: Math.round((az + 180) % 360), verso: 'ritorno' });
    }
  }
  return out;
}

async function fetchJson(url, headers = {}) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
  return r.json();
}

async function queryPanoramax(bbox) {
  const url = `https://api.panoramax.xyz/api/search?bbox=${bbox.join(',')}&limit=250`;
  try {
    const j = await fetchJson(url);
    return (j.features || []).map(f => {
      const [lon, lat] = f.geometry?.coordinates || [];
      const p = f.properties || {};
      const fov = Number(p['pers:interior_orientation']?.field_of_view || p['exif']?.['Xmp.GPano.ProjectionType'] ? 360 : 90);
      const is360 = fov >= 300 || p['geovisio:type'] === 'equirectangular' || p['exif']?.['Xmp.GPano.UsePanoramaViewer'] === 'True';
      const img = f.assets?.sd?.href || f.assets?.hd?.href || f.assets?.thumb?.href || null;
      const lic = p['geovisio:license'] || p.license || 'CC-BY-SA-4.0 / Etalab-2.0';
      const autore = p['geovisio:producer'] || (p.providers?.[0]?.name) || 'Contributore Panoramax';
      const data = (p.datetime || '').slice(0, 10);
      const az = p['view:azimuth'] != null ? Number(p['view:azimuth']) : null;
      return {
        id: 'px_' + f.id,
        fonte: 'panoramax',
        lat, lon,
        azimuthFoto: az,
        is360,
        imgUrl: img,
        autore,
        licenza: lic,
        data,
        urlPagina: `https://api.panoramax.xyz/#focus=pic&pic=${f.id}`
      };
    }).filter(x => Number.isFinite(x.lat) && Number.isFinite(x.lon) && x.imgUrl);
  } catch (e) {
    console.warn('  [Panoramax] avviso:', e.message);
    return [];
  }
}

async function queryMapillary(bbox) {
  if (!MAPILLARY_TOKEN) return [];
  const [x0, y0, x1, y1] = bbox;
  const step = 0.008; // limite Mapillary API v4: bbox <= 0.01 deg^2
  const seen = new Set(), out = [];
  for (let x = x0; x < x1; x += step) {
    for (let y = y0; y < y1; y += step) {
      const tb = [x.toFixed(6), y.toFixed(6), Math.min(x1, x + step).toFixed(6), Math.min(y1, y + step).toFixed(6)];
      const url = `https://graph.mapillary.com/images?bbox=${tb.join(',')}&fields=id,geometry,compass_angle,captured_at,thumb_1024_url,creator,is_pano&limit=200`;
      try {
        const j = await fetchJson(url, { Authorization: `OAuth ${MAPILLARY_TOKEN}` });
        for (const f of j.data || []) {
          if (seen.has(f.id)) continue; seen.add(f.id);
          const [lon, lat] = f.geometry?.coordinates || [];
          if (!Number.isFinite(lat) || !Number.isFinite(lon) || !f.thumb_1024_url) continue;
          out.push({
            id: 'mp_' + f.id,
            fonte: 'mapillary',
            lat, lon,
            azimuthFoto: f.compass_angle != null ? Number(f.compass_angle) : null,
            is360: Boolean(f.is_pano),
            imgUrl: f.thumb_1024_url,
            autore: f.creator?.username || 'Contributore Mapillary',
            licenza: 'CC-BY-SA-4.0',
            data: f.captured_at ? new Date(f.captured_at).toISOString().slice(0, 10) : '',
            urlPagina: `https://www.mapillary.com/app/?pKey=${f.id}`
          });
        }
      } catch (e) {
        console.warn('  [Mapillary] avviso:', e.message);
      }
    }
  }
  return out;
}

const LICENZA_OK = /^(cc0|cc[- ]by(?!.*(nc|nd))|public domain|pd\b)/i;

async function queryWikimediaPoint(lat, lon, usati) {
  const gsUrl = `https://commons.wikimedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat.toFixed(6)}|${lon.toFixed(6)}&gsradius=75&gsnamespace=6&gslimit=10&format=json`;
  try {
    const g = await fetchJson(gsUrl);
    const items = (g.query?.geosearch || []).filter(it => !usati.has('wm_' + it.pageid));
    if (!items.length) return null;
    const ids = items.map(it => it.pageid).join('|');
    const infoUrl = `https://commons.wikimedia.org/w/api.php?action=query&pageids=${ids}&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=1024&format=json`;
    const info = await fetchJson(infoUrl);
    const pages = Object.values(info.query?.pages || {});
    for (const it of items) {
      const p = pages.find(pg => pg.pageid === it.pageid);
      const ii = p?.imageinfo?.[0];
      if (!ii || !/^image\/(jpeg|png|webp)/.test(ii.mime || '')) continue;
      const em = ii.extmetadata || {};
      const lic = stripHtml(em.LicenseShortName?.value || '');
      if (!LICENZA_OK.test(lic)) continue;
      const imgUrl = ii.thumburl || ii.url;
      if (!imgUrl) continue;
      return {
        id: 'wm_' + it.pageid,
        fonte: 'wikimedia',
        lat: it.lat,
        lon: it.lon,
        azimuthFoto: null,
        is360: false,
        imgUrl,
        autore: stripHtml(em.Artist?.value || 'Wikimedia Commons'),
        licenza: lic,
        data: stripHtml(em.DateTimeOriginal?.value || '').slice(0, 10),
        urlPagina: ii.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title)}`,
        distanzaM: Math.round(it.dist * 10) / 10
      };
    }
  } catch (e) {
    console.warn('  [Wikimedia] avviso:', e.message);
  }
  return null;
}

function scegliMigliore(pt, cand, project, usati) {
  let best = null, bestScore = Infinity;
  for (const c of cand) {
    const [cx, cz] = project(c.lat, c.lon);
    const d = Math.hypot(cx - pt.x, cz - pt.z);
    if (d > 38) continue;
    const da = c.azimuthFoto != null ? angDiff(c.azimuthFoto, pt.azimuth) : 90;
    const penUsato = usati.has(c.id) ? 60 : 0;
    const pen360 = c.is360 ? 4 : 0;
    const penAz = c.is360 ? 0 : da * 0.12;
    const score = d + penAz + pen360 + penUsato;
    if (score < bestScore) {
      bestScore = score;
      best = { ...c, distanzaM: Math.round(d * 10) / 10, scartoAz: c.azimuthFoto != null ? Math.round(da) : null, cx, cz };
    }
  }
  return best;
}

async function scarica(url, dest) {
  if (!FORZA && fs.existsSync(dest) && fs.statSync(dest).size > 2000) return true;
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  return true;
}

// ---- Main
const CARTE_BIN = ['viterbo-carta.bin', 'viterbo-est-carta.bin', 'viterbo-nord-carta.bin']
  .map(f => path.join(ROOT, 'public/data', f))
  .filter(f => fs.existsSync(f));
const carte = CARTE_BIN.map(f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()));
const carta = carte[0];
const tutteStrade = carte.flatMap(c => c.strade.map(st => ({ st, s: c.s })));
const la = carta.la, lo = carta.lo, dx = carta.dx || 0, dz = carta.dz || 0, s = carta.s;
const kx = 111320 * Math.cos(la * Math.PI / 180);
const project = (lat, lon) => [(lon - lo) * kx + dx, -(lat - la) * 111132 + dz];
const unproject = (x, z) => [la - (z - dz) / 111132, lo + (x - dx) / kx];

fs.mkdirSync(OUT, { recursive: true });
const manifest = {
  generato: new Date().toISOString(),
  passoM: PASSO,
  proiezione: { lat: la, lon: lo, dx, dz },
  vie: vieList,
  fontiAttive: ['panoramax', ...(MAPILLARY_TOKEN ? ['mapillary'] : []), 'wikimedia'],
  scorci: []
};

console.log(`Estrazione riferimenti open → ${OUT}`);
console.log(`Fonti attive: ${manifest.fontiAttive.join(', ')} | Passo: ${PASSO} m`);

const usatiGlobal = new Set();

for (let vi = 0; vi < vieList.length; vi++) {
  const nomeVia = vieList[vi];
  const viaSlug = slug(nomeVia);
  const priorita = vi + 1;
  const segs = tutteStrade
    .filter(({ st }) => (st[0] || '').toLowerCase() === nomeVia.toLowerCase())
    .map(({ st, s: sc }) => anello(st[12], sc));
  if (!segs.length) {
    console.warn(`[P${priorita}] ${nomeVia}: nessuna geometria trovata nelle carte`);
    continue;
  }
  const catene = concatena(segs);
  const punti = catene.flatMap(c => campionaCatena(c, PASSO));
  if (!punti.length) continue;

  // Bbox WGS84 della via con margine ~35 m
  const lats = [], lons = [];
  for (const p of punti) { const [lt, ln] = unproject(p.x, p.z); lats.push(lt); lons.push(ln); }
  const dLat = 35 / 111132, dLon = 35 / kx;
  const bbox = [
    +(Math.min(...lons) - dLon).toFixed(6),
    +(Math.min(...lats) - dLat).toFixed(6),
    +(Math.max(...lons) + dLon).toFixed(6),
    +(Math.max(...lats) + dLat).toFixed(6)
  ];

  const [pxCand, mpCand] = await Promise.all([queryPanoramax(bbox), queryMapillary(bbox)]);
  console.log(`[P${priorita}] ${nomeVia}: ${punti.length} pose campionate | candidati Panoramax=${pxCand.length}, Mapillary=${mpCand.length}`);

  let nPx = 0, nMp = 0, nWm = 0, nMiss = 0;
  for (let i = 0; i < punti.length; i++) {
    const pt = punti[i];
    const [lat, lon] = unproject(pt.x, pt.z);
    const num = String(i + 1).padStart(3, '0');
    const id = `${viaSlug}_${num}`;
    let hit = scegliMigliore(pt, pxCand, project, usatiGlobal);
    if (!hit && mpCand.length) hit = scegliMigliore(pt, mpCand, project, usatiGlobal);
    if (!hit) hit = await queryWikimediaPoint(lat, lon, usatiGlobal);

    let fileReale = null;
    if (hit) {
      usatiGlobal.add(hit.id);
      const rel = path.join(viaSlug, `reale_${num}.jpg`);
      const abs = path.join(OUT, rel);
      try {
        await scarica(hit.imgUrl, abs);
        fileReale = rel;
        if (hit.fonte === 'panoramax') nPx++;
        else if (hit.fonte === 'mapillary') nMp++;
        else if (hit.fonte === 'wikimedia') nWm++;
      } catch (e) {
        console.warn(`  ! download fallito ${id} (${hit.fonte}): ${e.message}`);
        hit = null;
        nMiss++;
      }
    } else {
      nMiss++;
    }

    // Se la foto ha coordinate reali e azimuth propri, li usiamo per allineare al meglio lo scatto del gioco!
    const useFotoPose = hit && (hit.fonte === 'panoramax' || hit.fonte === 'mapillary') && hit.cx != null;
    const xScatto = useFotoPose ? +hit.cx.toFixed(2) : +pt.x.toFixed(2);
    const zScatto = useFotoPose ? +hit.cz.toFixed(2) : +pt.z.toFixed(2);
    const azScatto = useFotoPose && !hit.is360 && hit.azimuthFoto != null ? Math.round(hit.azimuthFoto) : pt.azimuth;

    manifest.scorci.push({
      id,
      priorita,
      via: nomeVia,
      slugVia: viaSlug,
      indice: i + 1,
      progM: pt.prog,
      verso: pt.verso,
      lat: +(useFotoPose ? hit.lat : lat).toFixed(6),
      lon: +(useFotoPose ? hit.lon : lon).toFixed(6),
      x: xScatto,
      y: null, // compilato da scatta.mjs con __g.H(x, z)
      z: zScatto,
      azimuth: azScatto,
      azimuthVia: pt.azimuth,
      fonte: hit?.fonte || null,
      is360: Boolean(hit?.is360),
      distanzaM: hit?.distanzaM ?? null,
      scartoAz: hit?.scartoAz ?? null,
      autore: hit?.autore || null,
      licenza: hit?.licenza || null,
      data: hit?.data || null,
      urlPagina: hit?.urlPagina || null,
      fileReale,
      fileGioco: null
    });
  }
  console.log(`    → coperti: Panoramax=${nPx}, Mapillary=${nMp}, Wikimedia=${nWm}, scoperti=${nMiss}`);
}

const manifestPath = path.join(OUT, 'manifest.json');
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
console.log(`\nManifest salvato in ${manifestPath} (${manifest.scorci.length} scorci totali).`);
