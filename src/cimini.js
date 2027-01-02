// Il Poggino (zona industriale) + Strada Sammartinese + San Martino al Cimino + Strada Cimina (Faggeta) + Soriano nel Cimino.
// Tracciati reali estratti da OpenStreetMap + quote DEM reali Copernicus (public/data/cimini.json).
// Include vegetazione foltissima instanziata (faggi, castagni, lecci, sottobosco) e monumenti 3D reali:
// - Il Poggino: capannoni industriali, insegne e portale blu di svincolo (da foto Mapillary)
// - San Martino al Cimino: Abbazia Cistercense (2 campanili), Palazzo Doria Pamphilj, Porta Viterbese, case a schiera barocche
// - Soriano nel Cimino: Castello Orsini, Piazza Vittorio Emanuele II, borgo in peperino
import * as THREE from 'three';

const hash = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };

function texAsfaltoCimini() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#363a40'; g.fillRect(0, 0, 256, 512);
  // Grana asfalto realistica
  for (let i = 0; i < 6500; i++) {
    const x = (hash(i, 1, 2) * 256) | 0, y = (hash(i, 3, 4) * 512) | 0;
    const v = 42 + ((hash(i, 5, 6) * 34) | 0);
    g.fillStyle = `rgb(${v},${v + 2},${v + 4})`; g.fillRect(x, y, 2, 2);
  }
  // Linee di margine sottili
  g.fillStyle = 'rgba(225,228,230,0.72)';
  g.fillRect(14, 0, 5, 512); g.fillRect(237, 0, 5, 512);
  // Striscia di mezzeria tratteggiata
  g.fillStyle = 'rgba(232,235,238,0.78)';
  g.fillRect(125, 24, 6, 210);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

function texBoscoCimini() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#3a4628'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const x = (hash(i, 7, 8) * 256) | 0, y = (hash(i, 9, 10) * 256) | 0;
    const r = 46 + ((hash(i, 11, 12) * 36) | 0), gr = 58 + ((hash(i, 13, 14) * 42) | 0), b = 30 + ((hash(i, 15, 16) * 22) | 0);
    g.fillStyle = `rgb(${r},${gr},${b})`; g.fillRect(x, y, 3, 3);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

function texInsegna(titolo, sub, bg, fg, bordo) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192;
  const g = cv.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 192);
  g.strokeStyle = bordo || fg; g.lineWidth = 10; g.strokeRect(8, 8, 496, 176);
  g.fillStyle = fg; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(titolo, 256, 74);
  if (sub) { g.font = '600 24px sans-serif'; g.fillText(sub, 256, 134); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function costruisciPoggino(root, H, city, RAPIER, world, fix) {
  const grp = new THREE.Group(); grp.name = 'zona_poggino';
  const clsMat = new THREE.MeshStandardMaterial({ color: 0xc2c4c0, roughness: .82 });
  const tettoMat = new THREE.MeshStandardMaterial({ color: 0x6c7278, roughness: .72, metalness: .25 });
  const portaMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: .55, metalness: .4 });
  const accMat = new THREE.MeshStandardMaterial({ color: 0x7a8088, roughness: .5, metalness: .5 });

  // 1) Portale blu svincolo Il Poggino (da Mapillary poggino_0.jpg: ORTE / MONTEFIASCONE / ZONA INDUSTRIALE POGGINO)
  const px = -1140, pz = -1590;
  const nrP = city?.nearRoad?.(px, pz, r => r.car);
  if (nrP && nrP.d < 45) {
    const ux = Math.sin(nrP.a), uz = Math.cos(nrP.a), nx = uz, nz = -ux;
    let mezzo = 7.6;
    for (let t = 0; t < 8; t++) {
      const nL = city.nearRoad(nrP.x - nx * mezzo, nrP.z - nz * mezzo, r => r.car);
      const nR = city.nearRoad(nrP.x + nx * mezzo, nrP.z + nz * mezzo, r => r.car);
      if ((!nL || nL.d >= nL.r.w * .5 + .7) && (!nR || nR.d >= nR.r.w * .5 + .7)) break;
      mezzo += 1.0;
    }
    const y0 = H(nrP.x, nrP.z);
    const pg = new THREE.Group(); pg.position.set(nrP.x, y0, nrP.z); pg.rotation.y = nrP.a;
    for (const sx of [-mezzo, mezzo]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(.32, 6.4, .32), accMat); pil.position.set(sx, 3.0, 0); pg.add(pil);
    }
    const tr = new THREE.Mesh(new THREE.BoxGeometry(mezzo * 2 + .4, .32, .30), accMat); tr.position.set(0, 6.0, 0); pg.add(tr);
    const tL = new THREE.MeshStandardMaterial({ map: texInsegna('ORTE · A1', 'MONTEFIASCONE · SIENA', '#0c4fa3', '#ffffff', '#ffffff'), roughness: .45 });
    const tR = new THREE.MeshStandardMaterial({ map: texInsegna('IL POGGINO', 'ZONA INDUSTRIALE · VITERBO NORD', '#0c4fa3', '#ffffff', '#f0b820'), roughness: .45 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, .10), [accMat, accMat, accMat, accMat, tL, accMat]); b1.position.set(-2.2, 6.1, .20); pg.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.5, .10), [accMat, accMat, accMat, accMat, tR, accMat]); b2.position.set(2.2, 6.1, .20); pg.add(b2);
    grp.add(pg);
  }

  // 2) Capannoni industriali & commerciali realistici lungo Il Poggino (prefabbricati cemento + fasce colorate + insegne)
  const CAPANNONI = [
    [-1240, -1540, 26, 16, 7.2, 0.35, 'LOGISTICA TUSCIA', 'TRASPORTI & DEPOSITI', '#1a4c8a'],
    [-1310, -1610, 30, 18, 7.8, 0.35, 'BRICO POGGINO', 'FERRAMENTA · EDILIZIA', '#c82820'],
    [-1385, -1660, 24, 15, 6.8, 0.35, 'OFFICINE CIMINE', 'CARPENTERIA METALLICA', '#266844'],
    [-1455, -1720, 28, 17, 7.4, 0.35, 'VITERBO MOTORI', 'CONCESSIONARIA · RICAMBI', '#d48a18'],
    [-1185, -1680, 24, 16, 7.0, 0.35, 'CERAMICHE TUSCIA', 'SHOWROOM · PAVIMENTI', '#243a5c'],
    [-1280, -1745, 28, 16, 7.2, 0.35, 'INGROSSO ALIMENTARI', 'PRODOTTI LOCALI', '#8a2430'],
    [-1375, -1800, 26, 15, 6.8, 0.35, 'ENERGIA SOLARE VT', 'IMPIANTI · FOTOVOLTAICO', '#1d6a54'],
    [-1490, -1580, 24, 16, 7.0, 0.35, 'ARREDO POGGINO', 'MOBILI & DESIGN', '#5a4638'],
    [-1560, -1665, 28, 16, 7.4, 0.35, 'AUTOGRU & MEZZI', 'NOLEGGIO INDUSTRIALE', '#c4541c'],
    [-1610, -1760, 24, 15, 6.8, 0.35, 'CENTRO REVISIONI', 'GOMMISTA · OFFICINA', '#284a7c'],
  ];
  for (const [cx, cz, w, d, h, ang, tit, sub, fasciaCol] of CAPANNONI) {
    if (city?.solidAt?.(cx, cz)) continue;
    const nr = city?.nearRoad?.(cx, cz, r => r.car);
    if (nr && nr.d < Math.max(w, d) * .5 + nr.r.w * .5 + 2.5) continue;
    const y = H(cx, cz);
    const g = new THREE.Group(); g.position.set(cx, y, cz); g.rotation.y = ang;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), clsMat); body.position.y = h * .5; body.castShadow = body.receiveShadow = true; g.add(body);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + .16, 1.15, d + .16), new THREE.MeshStandardMaterial({ color: fasciaCol, roughness: .55 })); fascia.position.y = h - .65; g.add(fascia);
    const tetto = new THREE.Mesh(new THREE.BoxGeometry(w + .3, .35, d + .3), tettoMat); tetto.position.y = h + .15; g.add(tetto);
    // Portoni sezionali industriali
    for (const sx of [-w * .24, w * .24]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.0, .14), portaMat); p.position.set(sx, 2.0, d * .5 + .04); g.add(p);
    }
    const insM = new THREE.MeshStandardMaterial({ map: texInsegna(tit, sub, '#181c22', '#ffffff', fasciaCol), roughness: .4 });
    const ins = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.1, .16), [clsMat, clsMat, clsMat, clsMat, insM, clsMat]);
    ins.position.set(0, h - 1.2, d * .5 + .14); g.add(ins);
    grp.add(g);
    if (world && fix && RAPIER) {
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang);
      world.createCollider(RAPIER.ColliderDesc.cuboid(w * .5, h * .5, d * .5).setTranslation(cx, y + h * .5, cz).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }), fix);
    }
  }
  root.add(grp);
}

// Costruisce i monumenti 3D reali di San Martino al Cimino e Soriano nel Cimino
function costruisciMonumentiCimini(root) {
  const pep = new THREE.MeshStandardMaterial({ color: 0x7e786e, roughness: .88 });
  const pepSc = new THREE.MeshStandardMaterial({ color: 0x5c574f, roughness: .9 });
  const intCaldo = new THREE.MeshStandardMaterial({ color: 0xd8c49e, roughness: .86 });
  const coppi = new THREE.MeshStandardMaterial({ color: 0x8e4a32, roughness: .84 });
  const vetro = new THREE.MeshStandardMaterial({ color: 0x1c2630, roughness: .25, metalness: .3 });

  // 1) ABBAZIA CISTERCENSE DI SAN MARTINO AL CIMINO (facciata gotico-cistercense + rosone + 2 campanili gemelli a torre)
  {
    const g = new THREE.Group(); g.position.set(1752.2, 232.2, 5569.6); g.rotation.y = -0.65;
    const nav = new THREE.Mesh(new THREE.BoxGeometry(22, 16.5, 42), pep); nav.position.y = 8.25; nav.castShadow = nav.receiveShadow = true; g.add(nav);
    const timp = new THREE.Mesh(new THREE.ConeGeometry(16, 6.5, 4), coppi); timp.rotation.y = Math.PI / 4; timp.scale.set(1.0, 1, 1.9); timp.position.set(0, 19.2, 0); g.add(timp);
    // I 2 celebri campanili gemelli ai lati della facciata (aggiunti da Donna Olimpia)
    for (const sx of [-11.5, 11.5]) {
      const tor = new THREE.Mesh(new THREE.BoxGeometry(5.2, 25.5, 5.2), pepSc); tor.position.set(sx, 12.75, 19.5); tor.castShadow = true; g.add(tor);
      const cus = new THREE.Mesh(new THREE.ConeGeometry(3.8, 4.2, 4), coppi); cus.rotation.y = Math.PI / 4; cus.position.set(sx, 27.6, 19.5); g.add(cus);
    }
    const ros = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, .4, 18), vetro); ros.rotation.x = Math.PI / 2; ros.position.set(0, 11.5, 21.1); g.add(ros);
    const port = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.6, .5), pepSc); port.position.set(0, 2.8, 21.05); g.add(port);
    root.add(g);
  }

  // 2) PALAZZO DORIA PAMPHILJ (San Martino al Cimino — residenza principesca seicentesca accanto all'Abbazia)
  {
    const g = new THREE.Group(); g.position.set(1721.0, 226.4, 5519.5); g.rotation.y = -0.65;
    const pal = new THREE.Mesh(new THREE.BoxGeometry(36, 17.5, 24), intCaldo); pal.position.y = 8.75; pal.castShadow = pal.receiveShadow = true; g.add(pal);
    const zoc = new THREE.Mesh(new THREE.BoxGeometry(36.3, 4.2, 24.3), pep); zoc.position.y = 2.1; g.add(zoc);
    for (const fy of [6.5, 11.5, 17.2]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(36.5, .45, 24.5), pepSc); m.position.y = fy; g.add(m);
    }
    const tet = new THREE.Mesh(new THREE.BoxGeometry(37.2, 1.4, 25.2), coppi); tet.position.y = 18.2; g.add(tet);
    root.add(g);
  }

  // 3) CASTELLO ORSINI DI SORIANO NEL CIMINO (maestosa rocca medievale/rinascimentale in peperino scuro sul colle)
  {
    const g = new THREE.Group(); g.position.set(10458, 152.0, -172); g.rotation.y = 0.4;
    const cinta = new THREE.Mesh(new THREE.BoxGeometry(44, 15, 36), pepSc); cinta.position.y = 7.5; cinta.castShadow = cinta.receiveShadow = true; g.add(cinta);
    const mastio = new THREE.Mesh(new THREE.BoxGeometry(16, 30, 14), pep); mastio.position.set(-4, 15, -2); mastio.castShadow = true; g.add(mastio);
    for (const [tx, tz] of [[-21, -17], [21, -17], [-21, 17], [21, 17]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 18, 10), pepSc); b.position.set(tx, 9, tz); b.castShadow = true; g.add(b);
    }
    root.add(g);
  }

  // 4) Archi trionfali di arrivo per le 2 Cronoscalate (San Martino + Soriano)
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xf0561d, emissive: 0xf0561d, emissiveIntensity: .35, roughness: .4 });
  for (const [ax, ay, az, tit, ang] of [
    [1709.1, 222.9, 5496.1, 'ARRIVO · SAN MARTINO AL CIMINO', 0.55],
    [10406.1, 115.9, -140.0, 'ARRIVO · SORIANO NEL CIMINO', 1.15],
  ]) {
    const ag = new THREE.Group(); ag.position.set(ax, ay, az); ag.rotation.y = ang;
    for (const sx of [-5.2, 5.2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(.45, 5.8, .45), bandMat); p.position.set(sx, 2.9, 0); ag.add(p);
    }
    const insM = new THREE.MeshStandardMaterial({ map: texInsegna(tit, 'CRONOSCALATA SPECIALE', '#14171d', '#ffffff', '#f0561d'), emissive: 0xffffff, emissiveMap: texInsegna(tit, 'CRONOSCALATA SPECIALE', '#14171d', '#ffffff', '#f0561d'), emissiveIntensity: .35 });
    const tr = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.35, .28), [bandMat, bandMat, bandMat, bandMat, insM, insM]);
    tr.position.set(0, 5.6, 0); ag.add(tr);
    root.add(ag);
  }
}

/**
 * Inizializza Il Poggino (subito) e carica in sottofondo public/data/cimini.json per:
 * - Strada Sammartinese + San Martino al Cimino (7.33 km)
 * - Strada Cimina (Faggeta) + Soriano nel Cimino (13.51 km)
 * - Vegetazione foltissima instanziata (faggi, castagni, lecci, sottobosco)
 * - Collider Rapier reali + estensione di city.quota fuori dal foglio base.
 */
export function creaCimini({ city, H, RAPIER, world, fix, mobile }) {
  const root = new THREE.Group(); root.name = 'monti_cimini';
  costruisciPoggino(root, H, city, RAPIER, world, fix);
  costruisciMonumentiCimini(root);

  // Confine reale della carta di Viterbo: mai sovrapporre strade, guardrail o alberi sopra la città già rilevata!
  const area = city.carta?.area || [-1750, -1950, 1750, 1850];
  const inCarta = (x, z, pad = 0) => x >= area[0] - pad && x <= area[2] + pad && z >= area[1] - pad && z <= area[3] + pad;
  // Distanza firmata fuori dal rettangolo carta (>0 fuori, <=0 dentro)
  const fuoriCarta = (x, z) => Math.max(area[0] - x, x - area[2], area[1] - z, z - area[3]);

  // Griglia spaziale leggera per city.quota fuori dal foglio di Viterbo (copertura 95 m attorno ai tracciati)
  const segs = []; // { ax, ay, az, bx, by, bz, mx, mz }
  const quotaCimini = (x, z) => {
    if (!segs.length || fuoriCarta(x, z) < -8) return null;
    let bd = 95 * 95, by = null;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (Math.abs(x - s.mx) > 110 || Math.abs(z - s.mz) > 110) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2));
      const px = s.ax + dx * t, pz = s.az + dz * t;
      const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (d2 < bd) { bd = d2; by = s.ay + (s.by - s.ay) * t; }
    }
    return by;
  };
  city.quotaCimini = quotaCimini;
  city.ciminiPronto = fetch(import.meta.env.BASE_URL + 'data/cimini.json').then(r => r.ok ? r.json() : null).then(dati => {
    if (!dati) return null;
    city.ciminiDati = dati;

    // 1) Strisce continue (vertici condivisi tra segmenti adiacenti -> ZERO fessure in curva!)
    // Ogni sezione trasversale è continua: asfalto (-4.3..+4.3) + banchina (-10..+10) + scarpata (-55..+55)
    const posA = [], uvA = [], idxA = [];
    const posS = [], uvS = [], idxS = [];
    const posG = [], idxG = [];
    const colP = [], colI = []; // collider unico continuo (asfalto + banchine + scarpate 110 m + muretti bordo)
    const W_ROAD = 4.3, W_BANC = 10.5, W_SCARP = 55.0;

    const aggiungiStriscia = (rawPts, conScarpata = true) => {
      if (!rawPts || rawPts.length < 2) return;
      // Spezza la polilinea in sotto-tratti solo dove è effettivamente fuori (o sul raccordo di 35 m del bordo carta)
      const tratti = [];
      let cur = [];
      for (let i = 0; i < rawPts.length; i++) {
        const [x, yDem, z] = rawPts[i];
        const fc = fuoriCarta(x, z);
        const nr = fc < 15 ? city.nearRoad?.(x, z, r => r.car) : null;
        // Salta SOLO se c'è già una strada carrabile reale di Viterbo entro 16 m (così niente buchi tra fine strada e bordo carta!)
        const salta = nr && nr.d < 16;
        if (salta) {
          if (cur.length >= 2) tratti.push(cur);
          cur = [];
        } else {
          // Blend lineare morbido della quota tra H(x,z) (Viterbo) e yDem (Copernicus) nei primi 90 m dal raccordo
          const k = Math.max(0, Math.min(1, (fc + 90) / 140));
          const yV = H(x, z);
          const y = (fc < 60 && Number.isFinite(yV)) ? yV * (1 - k) + yDem * k : yDem;
          cur.push([x, y, z, fc]);
        }
      }
      if (cur.length >= 2) tratti.push(cur);

      for (const pts of tratti) {
        const n = pts.length;
        // Calcola normali bisettrici continue ad ogni nodo (niente buchi in curva!)
        const norms = new Array(n);
        const dists = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          if (i > 0) dists[i] = dists[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]);
          let nx = 0, nz = 0;
          if (i > 0) {
            const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][2] - pts[i - 1][2], L = Math.hypot(dx, dz) || 1;
            nx += -dz / L; nz += dx / L;
          }
          if (i < n - 1) {
            const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][2] - pts[i][2], L = Math.hypot(dx, dz) || 1;
            nx += -dz / L; nz += dx / L;
          }
          const nl = Math.hypot(nx, nz) || 1;
          norms[i] = [nx / nl, nz / nl];
        }

        // Registra segmenti per quotaCimini
        for (let i = 0; i < n - 1; i++) {
          const [ax, ay, az] = pts[i], [bx, by, bz] = pts[i + 1];
          segs.push({ ax, ay, az, bx, by, bz, mx: (ax + bx) * .5, mz: (az + bz) * .5 });
        }

        // Asfalto continuo (2 vertici per nodo)
        const baseA = posA.length / 3;
        for (let i = 0; i < n; i++) {
          const [x, y, z] = pts[i], [nx, nz] = norms[i], v = dists[i] / 12;
          posA.push(x - nx * W_ROAD, y + .03, z - nz * W_ROAD);
          posA.push(x + nx * W_ROAD, y + .03, z + nz * W_ROAD);
          uvA.push(0, v, 1, v);
        }
        for (let i = 0; i < n - 1; i++) {
          const a = baseA + i * 2, b = a + 2;
          idxA.push(a, a + 1, b + 1, a, b + 1, b);
        }

        // Banchine + scarpate continue da 110 m (saldate al bordo asfalto: 0 buchi!)
        if (conScarpata) {
          for (const sg of [-1, 1]) {
            const baseS = posS.length / 3;
            for (let i = 0; i < n; i++) {
              const [x, y, z] = pts[i], [nx, nz] = norms[i], v = dists[i] / 14;
              // 3 vertici per lato: bordo asfalto -> banchina praticabile (10.5m) -> scarpata bosco (55m)
              posS.push(
                x + nx * sg * W_ROAD, y + .01, z + nz * sg * W_ROAD,
                x + nx * sg * W_BANC, y - .28, z + nz * sg * W_BANC,
                x + nx * sg * W_SCARP, y - 5.5, z + nz * sg * W_SCARP
              );
              uvS.push(0, v, 1.2, v, 5.5, v);
            }
            for (let i = 0; i < n - 1; i++) {
              const a = baseS + i * 3, b = a + 3;
              if (sg > 0) {
                idxS.push(a, a + 1, b + 1, a, b + 1, b);
                idxS.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
              } else {
                idxS.push(a, b + 1, a + 1, a, b, b + 1);
                idxS.push(a + 1, b + 2, a + 2, a + 1, b + 1, b + 2);
              }
            }
          }

          // Collider continuo stradale + banchine + scarpata + barriera morbida esterna a ±16m (impedisce di cadere nel vuoto!)
          const baseC = colP.length / 3;
          for (let i = 0; i < n; i++) {
            const [x, y, z] = pts[i], [nx, nz] = norms[i];
            colP.push(
              x - nx * 18, y + 3.2, z - nz * 18,  // muro morbido contenimento sx
              x - nx * W_BANC, y - .25, z - nz * W_BANC,
              x - nx * W_ROAD, y + .03, z - nz * W_ROAD,
              x + nx * W_ROAD, y + .03, z + nz * W_ROAD,
              x + nx * W_BANC, y - .25, z + nz * W_BANC,
              x + nx * 18, y + 3.2, z + nz * 18   // muro morbido contenimento dx
            );
          }
          for (let i = 0; i < n - 1; i++) {
            const a = baseC + i * 6, b = a + 6;
            for (let k = 0; k < 5; k++) {
              colI.push(a + k, a + k + 1, b + k + 1, a + k, b + k + 1, b + k);
            }
          }

          // Guardrail metallici visivi con paletti solo fuori città (fc > 45 m) e sui tratti ripidi
          for (let i = 0; i < n - 1; i++) {
            const [ax, ay, az, afc] = pts[i], [bx, by, bz] = pts[i + 1];
            const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
            if (L < 1 || afc < 45 || Math.abs(by - ay) / L <= 0.042) continue;
            const [anx, anz] = norms[i], [bnx, bnz] = norms[i + 1];
            const off = W_ROAD + .65;
            for (const sg of [-1, 1]) {
              const kg = posG.length / 3;
              posG.push(
                ax + anx * sg * off, ay + .48, az + anz * sg * off,
                ax + anx * sg * off, ay + .76, az + anz * sg * off,
                bx + bnx * sg * off, by + .76, bz + bnz * sg * off,
                bx + bnx * sg * off, by + .48, bz + bnz * sg * off
              );
              idxG.push(kg, kg + 1, kg + 2, kg, kg + 2, kg + 3);
              const np = Math.max(1, Math.round(L / 4));
              for (let p = 0; p < np; p++) {
                const f = p / np, px = ax + dx * f + (anx + (bnx - anx) * f) * sg * off;
                const py = ay + (by - ay) * f, pz = az + dz * f + (anz + (bnz - anz) * f) * sg * off;
                const kp = posG.length / 3;
                posG.push(
                  px - dx / L * .04, py - .08, pz - dz / L * .04,
                  px - dx / L * .04, py + .74, pz - dz / L * .04,
                  px + dx / L * .04, py + .74, pz + dz / L * .04,
                  px + dx / L * .04, py - .08, pz + dz / L * .04
                );
                idxG.push(kp, kp + 1, kp + 2, kp, kp + 2, kp + 3);
              }
            }
          }
        } else {
          // Per le strade interne ai borghi aggiungi comunque il collider stradale
          const baseC = colP.length / 3;
          for (let i = 0; i < n; i++) {
            const [x, y, z] = pts[i], [nx, nz] = norms[i];
            colP.push(
              x - nx * (W_ROAD + 2.5), y + .02, z - nz * (W_ROAD + 2.5),
              x + nx * (W_ROAD + 2.5), y + .02, z + nz * (W_ROAD + 2.5)
            );
          }
          for (let i = 0; i < n - 1; i++) {
            const a = baseC + i * 2, b = a + 2;
            colI.push(a, a + 1, b + 1, a, b + 1, b);
          }
        }
      }
    };

    aggiungiStriscia(dati.gare?.sanmartino, true);
    aggiungiStriscia(dati.gare?.soriano, true);
    for (const st of dati.strade || []) {
      if (st.h === 'residential' || st.h === 'tertiary' || st.h === 'secondary') aggiungiStriscia(st.p, false);
    }

    if (posA.length) {
      const geoA = new THREE.BufferGeometry();
      geoA.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3));
      geoA.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2));
      geoA.setIndex(idxA); geoA.computeVertexNormals();
      const matA = new THREE.MeshStandardMaterial({ map: texAsfaltoCimini(), roughness: .88, side: THREE.DoubleSide });
      const meshA = new THREE.Mesh(geoA, matA); meshA.receiveShadow = true; root.add(meshA);
    }
    if (posS.length) {
      const geoS = new THREE.BufferGeometry();
      geoS.setAttribute('position', new THREE.Float32BufferAttribute(posS, 3));
      geoS.setAttribute('uv', new THREE.Float32BufferAttribute(uvS, 2));
      geoS.setIndex(idxS); geoS.computeVertexNormals();
      const matS = new THREE.MeshStandardMaterial({ map: texBoscoCimini(), roughness: .96, side: THREE.DoubleSide });
      const meshS = new THREE.Mesh(geoS, matS); meshS.receiveShadow = true; root.add(meshS);
    }
    if (colP.length && world && fix && RAPIER) {
      world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(colP), new Uint32Array(colI)).setFriction(.88), fix);
    }
    if (posG.length) {
      const geoG = new THREE.BufferGeometry();
      geoG.setAttribute('position', new THREE.Float32BufferAttribute(posG, 3));
      geoG.setIndex(idxG); geoG.computeVertexNormals();
      root.add(new THREE.Mesh(geoG, new THREE.MeshStandardMaterial({ color: 0x7b8288, roughness: .55, metalness: .60, side: THREE.DoubleSide })));
    }

    // 2) Edifici reali di San Martino al Cimino (329) e Soriano nel Cimino (514) — instanziati (2 draw call!)
    const eds = dati.edifici || [];
    if (eds.length) {
      const boxG = new THREE.BoxGeometry(1, 1, 1);
      const tetG = new THREE.ConeGeometry(.75, 1, 4); tetG.rotateY(Math.PI / 4);
      const imCorpi = new THREE.InstancedMesh(boxG, new THREE.MeshStandardMaterial({ roughness: .88 }), eds.length);
      const imTetti = new THREE.InstancedMesh(tetG, new THREE.MeshStandardMaterial({ color: 0x8b4a34, roughness: .85 }), eds.length);
      const O = new THREE.Object3D(), col = new THREE.Color();
      const PAL_SM = [0xdcc8a4, 0xd4b68c, 0xc9b492, 0xe0d2b8, 0xb89c78];
      const PAL_SO = [0x8c8478, 0x9e9486, 0xc8b290, 0x7a746b, 0xb89e7c];
      eds.forEach((e, i) => {
        O.position.set(e.x, e.y + e.h * .5 - .8, e.z);
        O.rotation.set(0, hash(e.x, e.z, 1) * .5, 0);
        O.scale.set(e.w, e.h + 1.6, e.d); O.updateMatrix();
        imCorpi.setMatrixAt(i, O.matrix);
        const pal = e.b === 'sm' ? PAL_SM : PAL_SO;
        col.setHex(pal[Math.floor(hash(e.x, e.z, 2) * pal.length)]).multiplyScalar(.9 + hash(e.x, e.z, 3) * .2);
        imCorpi.setColorAt(i, col);
        O.position.set(e.x, e.y + e.h + 1.1, e.z);
        O.scale.set(e.w * 1.04, 2.3, e.d * 1.04); O.updateMatrix();
        imTetti.setMatrixAt(i, O.matrix);
      });
      imCorpi.instanceMatrix.needsUpdate = true; imCorpi.instanceColor.needsUpdate = true;
      imTetti.instanceMatrix.needsUpdate = true;
      imCorpi.castShadow = imCorpi.receiveShadow = true;
      root.add(imCorpi, imTetti);
    }

    // 3) VEGETAZIONE FOLTISSIMA DEI MONTI CIMINI con gli STESSI modelli 3D reali di giardini.js (verde.glb)!
    // Zero palloni/sfere di plastica, solo alberi veri (faggi/castagni/lecci/pini/sottobosco) FUORI dalla carta base di Viterbo.
    const alberi = [];
    const maxAlb = mobile ? 1400 : 3200;
    const tracciaBosco = [...(dati.gare?.sanmartino || []), ...(dati.gare?.soriano || [])];
    for (let i = 0; i < tracciaBosco.length - 1 && alberi.length < maxAlb; i++) {
      const [ax, ay, az] = tracciaBosco[i], [bx, by, bz] = tracciaBosco[i + 1];
      if (inCarta(ax, az, 10) && inCarta(bx, bz, 10)) continue;
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
      if (L < 4) continue;
      const nx = -dz / L, nz = dx / L;
      const nPassi = Math.max(1, Math.round(L / (mobile ? 12 : 7)));
      for (let k = 0; k < nPassi && alberi.length < maxAlb; k++) {
        const f = (k + hash(ax + k, az, 4)) / nPassi;
        const px = ax + dx * f, py = ay + (by - ay) * f, pz = az + dz * f;
        if (inCarta(px, pz, 8)) continue;
        for (const sg of [-1, 1]) {
          for (const fascia of [0, 1]) {
            if (alberi.length >= maxAlb) break;
            const dist = fascia === 0 ? (6.8 + hash(px, pz, 7 + sg) * 7.5) : (14.5 + hash(px, pz, 11 + sg) * 16.0);
            const tx = px + nx * sg * dist, tz = pz + nz * sg * dist;
            if (inCarta(tx, tz, 4)) continue;
            const ty = py - Math.max(0, (dist - 5) * .09);
            const hSp = hash(tx, tz, 17);
            // Specie di giardini.js: 0 latifoglia (faggio/castagno), 5 leccio sempreverde, 2 pino, 4 cespuglio sottobosco
            const specie = hSp < .45 ? 0 : hSp < .75 ? 5 : hSp < .88 ? 2 : 4;
            const sc = specie === 4 ? (0.9 + hash(tx, tz, 15) * 0.7) : (1.55 + hash(tx, tz, 15) * 1.25);
            const slancio = specie === 2 ? 1.05 : (0.95 + hash(tx, tz, 16) * 0.25);
            alberi.push([tx, tz, specie, sc, slancio, ty - .15]);
          }
        }
      }
    }
    if (alberi.length) {
      if (city.aggiungiAlberi) city.aggiungiAlberi(alberi);
      else (city._codaAlberi ||= []).push(...alberi);
    }
    return dati;
  }).catch(() => null);

  return { root, quotaCimini };
}
