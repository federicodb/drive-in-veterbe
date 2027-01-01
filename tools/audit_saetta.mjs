// Audit stradale completo su Saetta: percorre in fisica reale 12 circuiti legali (rispettando sensi unici e carreggiate)
// coprendo centro storico, anello mura, periferie, collegamenti e frazioni (La Quercia, Bagnaia, Santa Barbara).
// Registra telemetria (velocità max, terreno, camera, ostacoli, draw calls), scatta screenshot e raccoglie riferimenti Panoramax.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { apri, sl } from './cdp.mjs';

const OUT = path.join(os.homedir(), '.cache/viterbo-lavoro/audit_saetta');
fs.mkdirSync(OUT, { recursive: true });
const URL_GIOCO = process.env.URL_GIOCO || 'http://localhost:5174/';

// 12 circuiti legali che coprono tutte le zone percorribili di Viterbo + periferie + frazioni
const ZONE = [
  { id: '01_san_pellegrino', nome: 'San Pellegrino & Pianoscarano', pts: [[-105, 420], [-200, 385], [-310, 360], [-395, 290], [-450, 150]] },
  { id: '02_corso_comune', nome: 'Porta Romana, Corso Italia, Piazza Comune & Via Saffi', pts: [[245, 340], [115, 240], [-125, 115], [-160, 80], [-85, -90], [65, 95]] },
  { id: '03_duomo_gesu', nome: 'Piazza del Gesù, Piazza della Morte, Ospedale Vecchio & Duomo', pts: [[-245, 195], [-310, 310], [-365, 318], [-440, 325], [-515, 305]] },
  { id: '04_rocca_sacrario', nome: 'San Faustino, Piazza della Rocca, Sacrario & Porta Fiorentina', pts: [[-185, -135], [-160, -355], [-145, -455], [-195, -515], [-45, -420]] },
  { id: '05_mura_verita', nome: 'Anello delle Mura, Porta della Verità, Sottopasso & Via Faul', pts: [[255, 260], [260, 45], [240, -290], [-360, -380], [-520, -40], [-390, 175]] },
  { id: '06_cassia_nord_san_lazzaro', nome: 'Via Garbini, Via Cassia Nord & Strada San Lazzaro', pts: [[-340, -680], [-690, -1080], [-900, -1325], [-1245, -1785], [-1340, -1855]] },
  { id: '07_pilastro_murialdo', nome: 'Pilastro, Murialdo & Villanova', pts: [[-210, -760], [-370, -1120], [-450, -1420], [-190, -1520], [-120, -1050]] },
  { id: '08_baracca_santa_barbara', nome: 'Via Baracca, Santa Barbara & Capretta', pts: [[75, -780], [210, -1240], [380, -1780], [450, -2180], [220, -1880]] },
  { id: '09_mazzetta_diaz', nome: 'Santa Maria in Gradi, Viale Diaz & Mazzetta', pts: [[340, 140], [640, 220], [980, -80], [1120, -260], [720, -360]] },
  { id: '10_trento_signorino', nome: 'Viale Trento, Cassia Sud, Strada Signorino & Freddano', pts: [[80, 520], [240, 860], [-320, 620], [-770, 248], [-920, 520]] },
  { id: '11_trieste_quercia', nome: 'Viale Trieste, Viale Fiume & La Quercia', pts: [[380, -640], [1050, -1030], [1620, -1250], [1840, -1330], [2135, -1015]] },
  { id: '12_bagnaia_villalante', nome: 'Collegamento Bagnaia, Villa Lante & Ritorno Alta Velocità', pts: [[2135, -1015], [3050, -1035], [3945, -1039], [3945, -905], [2400, -1040], [1235, -1103]] },
];

async function queryPanoramaxCount(lat, lon) {
  const dLat = 160 / 111132, dLon = 160 / (111320 * Math.cos(lat * Math.PI / 180));
  const bbox = [(lon - dLon).toFixed(5), (lat - dLat).toFixed(5), (lon + dLon).toFixed(5), (lat + dLat).toFixed(5)];
  try {
    const r = await fetch(`https://api.panoramax.xyz/api/search?bbox=${bbox.join(',')}&limit=25`, {
      headers: { 'User-Agent': 'DriveInVeterbe-Audit/1.0' }, signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) return { px: 0, sample: null };
    const j = await r.json();
    const feats = j.features || [];
    const f0 = feats[0];
    return {
      px: feats.length,
      sample: f0 ? (f0.assets?.sd?.href || f0.assets?.thumb?.href || null) : null
    };
  } catch { return { px: 0, sample: null }; }
}

const s = await apri({ url: URL_GIOCO, gioco: true, w: 1280, h: 720 });

// Monta Saetta e prepara ambiente di test (giorno limpido ore 14:30)
const initRes = await s.ev(`(async () => {
  await __g.scegli('saetta', true);
  __g.day.speed = 0;
  __g.day.set(14.5);
  __g.applicaPellicola?.('naturale');
  return JSON.stringify({ tipo: __g.P.auto.tipo, mode: __g.mode, la: 42.41770588479495, lo: 12.10694867873817, dx: -0.6, dz: -0.1 });
})()`);
const meta = JSON.parse(initRes);
console.log('Saetta pronta:', meta);

const kx = 111320 * Math.cos(meta.la * Math.PI / 180);
const unproject = (x, z) => [meta.la - (z - meta.dz) / 111132, meta.lo + (x - meta.dx) / kx];

const report = [];

for (let zi = 0; zi < ZONE.length; zi++) {
  const z = ZONE[zi];
  console.log(`\n[${zi + 1}/${ZONE.length}] Circuito Saetta: ${z.nome}`);

  // Esegue la simulazione fisica reale di Saetta lungo il percorso legale calcolato da nav.calcola('auto', ...)
  const runStr = await s.ev(`(async () => {
    const pts = ${JSON.stringify(z.pts)};
    const nav = __g.nav, city = __g.city, H = __g.H, auto = __g.P.auto;
    // Aggancia i waypoint alle strade carrabili reali
    const agg = pts.map(([x, z]) => {
      const q = city.nearRoad(x, z, r => r.car && r.kind !== 'steps');
      return q ? [q.x, q.z, q.r.n || ''] : null;
    }).filter(Boolean);

    // Calcola il percorso legale che rispetta sensi unici e segnaletica
    const tratti = [];
    for (let i = 0; i + 1 < agg.length; i++) {
      const R = nav.calcola('auto', agg[i][0], agg[i][1], agg[i + 1][0], agg[i + 1][1]);
      if (R && R.L > 15) tratti.push(R);
    }
    if (!tratti.length) return JSON.stringify({ ok: false, motivo: 'nessun percorso legale' });

    // Campiona i punti lungo i tratti legali (ogni ~10 m)
    const track = [];
    let totL = 0;
    for (const R of tratti) {
      totL += R.L;
      for (let d = 0; d < R.L; d += 12) {
        const p = nav.punto(R, d);
        const p2 = nav.punto(R, Math.min(R.L, d + 6));
        track.push([p[0], p[1], Math.atan2(p2[0] - p[0], p2[1] - p[1])]);
      }
    }

    // Posiziona Saetta all'inizio del circuito
    const p0 = track[0];
    city.stream(p0[0], p0[1], 0, 'rapido');
    const y0 = (city.quota || H)(p0[0], p0[1], city.nearRoad(p0[0], p0[1])?.r) + 0.55;
    auto.place(new __g.THREE.Vector3(p0[0], y0, p0[1]), p0[2]);
    __g.enter('auto');
    if (__g.adas) __g.adas.acceso = false; // guidiamo con controller puro sul percorso legale ad alta velocità

    let maxKmh = 0, sumKmh = 0, nCamp = 0;
    let sottoTerreno = 0, decolli = 0, camSotto = 0, urtiBruschi = 0;
    const anomalie = [];
    let curIdx = 1;
    let prevSpd = 0;
    const shotsPos = [];
    const midIdx = Math.floor(track.length * 0.45);
    const lateIdx = Math.floor(track.length * 0.80);

    // Simula fino a 260 step fisici (a dt=1/30s ~ 8.6s di corsa ad alta velocità + teletrasporti fluidi sui macro-segmenti se circuito > 2 km)
    const dt = 1 / 30;
    const stepsPerRun = 150;
    for (let seg = 0; seg < 2; seg++) {
      // Segmento 0: prima metà del circuito; Segmento 1: seconda metà (per coprire circuiti lunghi 3-5 km in tempi rapidi)
      const startI = seg === 0 ? 0 : Math.min(track.length - 3, midIdx);
      if (seg === 1) {
        const ps = track[startI];
        city.stream(ps[0], ps[1], 0, 'rapido');
        const ys = (city.quota || H)(ps[0], ps[1], city.nearRoad(ps[0], ps[1])?.r) + 0.55;
        auto.place(new __g.THREE.Vector3(ps[0], ys, ps[1]), ps[2]);
        curIdx = startI + 1;
        prevSpd = 0;
      }

      for (let st = 0; st < stepsPerRun && curIdx < track.length; st++) {
        const pos = auto.pos;
        const yaw = auto.heading ?? 0;
        // Avanza target lookahead (~22 m davanti)
        while (curIdx < track.length - 1 && Math.hypot(track[curIdx][0] - pos.x, track[curIdx][1] - pos.z) < 22) curIdx++;
        const tgt = track[Math.min(track.length - 1, curIdx)];
        const angTgt = Math.atan2(tgt[0] - pos.x, tgt[1] - pos.z);
        let diff = Math.atan2(Math.sin(angTgt - yaw), Math.cos(angTgt - yaw));

        // Controllo guida sportiva su Saetta
        __g.key.KeyW = Math.abs(diff) > 0.55 ? 0 : 1;
        __g.key.KeyS = Math.abs(diff) > 0.85 && prevSpd > 14 ? 1 : 0;
        __g.key.KeyA = diff > 0.06 ? 1 : 0;
        __g.key.KeyD = diff < -0.06 ? 1 : 0;

        __g.frame(dt);

        const p = auto.pos;
        const b = auto.A?.b;
        const lv = b ? b.linvel() : { x: 0, y: 0, z: 0 };
        const spd = Math.hypot(lv.x, lv.z);
        const kmh = spd * 3.6;
        if (kmh > maxKmh) maxKmh = kmh;
        sumKmh += kmh; nCamp++;

        const nr = city.nearRoad(p.x, p.z);
        const ySuolo = (city.quota || H)(p.x, p.z, nr?.r);
        if (p.y < ySuolo - 0.55) {
          sottoTerreno++;
          if (anomalie.length < 5) anomalie.push('SOTTO_TERRENO a (' + p.x.toFixed(0) + ',' + p.z.toFixed(0) + ') y=' + p.y.toFixed(2) + ' suolo=' + ySuolo.toFixed(2) + ' via=' + (nr?.r?.n || '?'));
        }
        if (p.y > ySuolo + 2.2) {
          decolli++;
          if (anomalie.length < 5) anomalie.push('DECOLLO a (' + p.x.toFixed(0) + ',' + p.z.toFixed(0) + ') dy=' + (p.y - ySuolo).toFixed(2));
        }
        const cp = __g.cam.position;
        const yCamSuolo = H(cp.x, cp.z);
        if (cp.y < yCamSuolo + 0.05) {
          camSotto++;
          if (anomalie.length < 5) anomalie.push('CAM_SOTTO_TERRENO a (' + cp.x.toFixed(0) + ',' + cp.z.toFixed(0) + ')');
        }
        if (prevSpd > 10 && spd < prevSpd * 0.45 && Math.abs(diff) < 0.35) {
          urtiBruschi++;
          if (anomalie.length < 5) anomalie.push('URTO_BRUSCO a (' + p.x.toFixed(0) + ',' + p.z.toFixed(0) + ') da ' + (prevSpd * 3.6).toFixed(0) + ' a ' + kmh.toFixed(0) + ' km/h via=' + (nr?.r?.n || '?'));
        }
        prevSpd = spd;

        if (st === 95) {
          shotsPos.push({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), kmh: Math.round(kmh), via: nr?.r?.n || '' });
        }
      }
    }

    __g.key.KeyW = __g.key.KeyS = __g.key.KeyA = __g.key.KeyD = 0;
    __g.frame(0.016);
    const info = __g.renderer.info.render;
    return JSON.stringify({
      ok: true,
      totL: Math.round(totL),
      maxKmh: Math.round(maxKmh),
      avgKmh: Math.round(sumKmh / Math.max(1, nCamp)),
      sottoTerreno, decolli, camSotto, urtiBruschi,
      calls: info.calls, tri: info.triangles,
      anomalie, shotsPos,
      vie: [...new Set(agg.map(a => a[2]).filter(Boolean))]
    });
  })()`);

  if (!runStr || String(runStr).startsWith('ERR')) { console.error('  Errore circuito:', runStr); continue; }
  const res = JSON.parse(runStr);
  // Scatta screenshot live dallo stato finale della corsa in questa zona
  const shotFile = path.join(OUT, `${z.id}.jpg`);
  const raw = await s.s('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  fs.writeFileSync(shotFile, Buffer.from(raw.result.data, 'base64'));

  // Verifica copertura foto reali via API Panoramax sul centro della zona
  const midPt = z.pts[Math.floor(z.pts.length / 2)];
  const [lat, lon] = unproject(midPt[0], midPt[1]);
  const api = await queryPanoramaxCount(lat, lon);

  console.log(`  L=${res.totL}m | Vmax=${res.maxKmh} km/h (avg ${res.avgKmh}) | sottoTer=${res.sottoTerreno} camSotto=${res.camSotto} urti=${res.urtiBruschi} | calls=${res.calls} | PanoramaxAPI=${api.px}`);
  if (res.anomalie?.length) console.log('  Anomalie:', res.anomalie.join(' ; '));

  report.push({ ...z, ...res, lat: +lat.toFixed(5), lon: +lon.toFixed(5), panoramaxAPI: api.px, shotFile });
}

fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
console.log('\nAudit completato ->', path.join(OUT, 'report.json'));
s.chiudi();
