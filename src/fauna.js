// Fauna viva di Viterbo e della Tuscia — geometrie organiche morbide (capsule/ellissoidi lisci, zero cubi spigolosi):
// - In città (rari e naturali sui marciapiedi/vicoli fuori carreggiata): pochi cani e gatti.
// - In campagna (dietro recinti in legno, visti in lontananza lungo le strade rurali): cavalli, maiali e galline.
import * as THREE from 'three';
import { H } from './city.js';

const matCache = new Map();
const mat = (col, rough = .78, metal = 0) => {
  const k = `${col}:${rough}:${metal}`;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal }));
  return matCache.get(k);
};

// Primitive organiche morbide (shading liscio, proporzioni anatomiche)
const sfera = (r, col, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rough = .78) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat(col, rough));
  m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
};
const capsula = (r, l, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, rough = .78) => {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 12), mat(col, rough));
  m.rotation.set(rx, ry, rz); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
};
const cono = (r, h, col, x = 0, y = 0, z = 0, rx = 0, rz = 0) => {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat(col, .76));
  m.rotation.set(rx, 0, rz); m.position.set(x, y, z); m.castShadow = true; return m;
};
const cil = (r1, r2, h, col, x = 0, y = 0, z = 0, rx = 0, seg = 10) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat(col));
  if (rx) m.rotation.x = rx;
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
};

// ---------------- COSTRUTTORI ANIMALI 3D ORGANICI OMOGENEI AL GIOCO ----------------
function creaGatto(col) {
  const g = new THREE.Group();
  const scuro = new THREE.Color(col).multiplyScalar(.74).getHex();
  const chiaro = new THREE.Color(col).lerp(new THREE.Color(0xf2ece2), .32).getHex();

  // Corpo snello e arcuato (torace + schiena fluida + groppa)
  g.add(
    capsula(.074, .21, col, 0, .225, 0, Math.PI / 2),
    sfera(.076, col, 0, .22, .11, .92, .96, 1.05),        // petto
    sfera(.082, col, 0, .23, -.12, .96, 1.02, 1.15),       // groppa
    sfera(.052, chiaro, 0, .195, .14, .85, .8, .9),        // pettorina chiara
    capsula(.044, .06, col, 0, .275, .165, .52)            // collo morbido
  );

  // Testa tonda felina, musetto scolpito, orecchie triangolari morbide, occhi lucidi
  const testa = new THREE.Group(); testa.position.set(0, .315, .215);
  testa.add(
    sfera(.068, col, 0, 0, 0, 1.06, .95, 1.02),
    sfera(.036, chiaro, 0, -.018, .056, 1.05, .78, .95),   // muso
    sfera(.012, 0xd48e8e, 0, -.008, .086, 1, .75, .8, .4), // nasino
    cono(.024, .058, scuro, -.042, .066, -.005, .12, .22), // orecchio sx
    cono(.024, .058, scuro, .042, .066, -.005, .12, -.22), // orecchio dx
    sfera(.010, 0x26381c, -.028, .012, .056, 1, 1, 1, .15),
    sfera(.010, 0x26381c, .028, .012, .056, 1, 1, 1, .15)
  );
  g.add(testa);

  // Coda sinuosa a 3 segmenti curvi
  const coda = new THREE.Group(); coda.position.set(0, .25, -.20);
  coda.add(
    capsula(.016, .09, scuro, 0, .04, -.045, -.75),
    capsula(.014, .10, scuro, 0, .125, -.095, -.38),
    capsula(.011, .08, col, 0, .21, -.11, .15)
  );
  g.add(coda);

  // 4 zampe affusolate con zampette morbide
  const zampe = [[-.048, .125], [.048, .125], [-.050, -.135], [.050, -.135]].map(([x, z], idx) => {
    const p = new THREE.Group(); p.position.set(x, .195, z);
    p.add(
      sfera(.026, col, 0, -.01, 0, .85, 1.25, idx >= 2 ? 1.2 : 1),
      capsula(.015, .125, scuro, 0, -.095, 0),
      sfera(.019, chiaro, 0, -.175, .012, .95, .65, 1.25)
    );
    g.add(p); return p;
  });
  return { g, testa, coda, zampe };
}

function creaCane(col, taglia = 1) {
  const g = new THREE.Group();
  const scuro = new THREE.Color(col).multiplyScalar(.68).getHex();
  const chiaro = new THREE.Color(col).lerp(new THREE.Color(0xf0e4d2), .38).getHex();

  // Corpo anatomico: cassa toracica più ampia, vita più stretta, groppa arrotondata
  g.add(
    capsula(.112, .34, col, 0, .43, -.02, Math.PI / 2),
    sfera(.125, col, 0, .43, .14, .95, 1.05, 1.1),         // torace
    sfera(.108, col, 0, .43, -.20, .92, .96, 1.12),        // groppa
    sfera(.082, chiaro, 0, .38, .20, .88, .9, .95),        // petto chiaro
    capsula(.074, .11, col, 0, .51, .24, .58),             // collo
    cil(.082, .084, .036, 0x9e2420, 0, .52, .24, .58, 12)  // collare rosso in pelle
  );

  // Testa canina organica, muso affusolato, tartufo lucido, orecchie morbide cadenti
  const testa = new THREE.Group(); testa.position.set(0, .58, .31);
  testa.add(
    sfera(.094, col, 0, 0, 0, .98, .94, 1.08),
    capsula(.048, .09, chiaro, 0, -.026, .105, Math.PI / 2), // muso
    sfera(.022, 0x161414, 0, -.016, .168, 1.1, .82, .8, .22), // tartufo
    sfera(.034, scuro, -.092, -.025, -.015, .45, 1.65, .85),  // orecchio morbido sx
    sfera(.034, scuro, .092, -.025, -.015, .45, 1.65, .85),   // orecchio morbido dx
    sfera(.013, 0x1a1512, -.042, .020, .076, 1, 1, 1, .15),
    sfera(.013, 0x1a1512, .042, .020, .076, 1, 1, 1, .15)
  );
  g.add(testa);

  // Coda affusolata ricurva
  const coda = new THREE.Group(); coda.position.set(0, .48, -.30);
  coda.add(
    capsula(.022, .14, scuro, 0, .06, -.07, -.82),
    capsula(.016, .11, col, 0, .14, -.13, -.45)
  );
  g.add(coda);

  // 4 zampe anatomiche con spalla/coscia e zampette
  const zampe = [[-.082, .185], [.082, .185], [-.084, -.205], [.084, -.205]].map(([x, z], idx) => {
    const p = new THREE.Group(); p.position.set(x, .36, z);
    p.add(
      sfera(.044, col, 0, -.02, 0, .82, 1.35, idx >= 2 ? 1.25 : 1.05),
      capsula(.024, .23, scuro, 0, -.185, 0),
      sfera(.030, chiaro, 0, -.33, .018, .95, .62, 1.25)
    );
    g.add(p); return p;
  });
  g.scale.setScalar(taglia);
  return { g, testa, coda, zampe };
}

function creaCavallo(col, crin) {
  const g = new THREE.Group();
  g.add(
    capsula(.31, .92, col, 0, 1.24, 0, Math.PI / 2),
    sfera(.33, col, 0, 1.26, .46, .95, 1.05, 1.05),
    sfera(.34, col, 0, 1.27, -.48, .98, 1.02, 1.12)
  );
  const testa = new THREE.Group(); testa.position.set(0, 1.44, .66);
  testa.add(
    capsula(.145, .48, col, 0, .24, .14, .42),
    capsula(.055, .48, crin, 0, .28, .02, .42),
    capsula(.115, .34, col, 0, .52, .36, 1.12),
    cono(.038, .13, col, -.085, .67, .22, .12, .14),
    cono(.038, .13, col, .085, .67, .22, .12, -.14)
  );
  g.add(testa);
  const coda = new THREE.Group(); coda.position.set(0, 1.36, -.78);
  coda.add(capsula(.055, .58, crin, 0, -.32, -.07, .18));
  g.add(coda);
  const zampe = [[-.21, .52], [.21, .52], [-.21, -.52], [.21, -.52]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, .96, z);
    p.add(capsula(.056, .74, col, 0, -.44, 0), cil(.056, .062, .09, 0x1d1b19, 0, -.90, 0));
    g.add(p); return p;
  });
  return { g, testa, coda, zampe };
}

function creaMaiale(col) {
  const g = new THREE.Group(), grugno = new THREE.Color(col).multiplyScalar(.88).getHex();
  g.add(capsula(.24, .46, col, 0, .44, 0, Math.PI / 2));
  const testa = new THREE.Group(); testa.position.set(0, .47, .44);
  testa.add(
    sfera(.17, col, 0, 0, 0, 1.02, .94, 1.05),
    cil(.075, .085, .10, grugno, 0, -.03, .17, Math.PI / 2),
    sfera(.05, col, -.12, .10, .02, .45, 1.1, .8),
    sfera(.05, col, .12, .10, .02, .45, 1.1, .8)
  );
  g.add(testa);
  const zampe = [[-.14, .26], [.14, .26], [-.14, -.26], [.14, -.26]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, .24, z);
    p.add(capsula(.034, .16, grugno, 0, -.11, 0)); g.add(p); return p;
  });
  return { g, testa, coda: null, zampe };
}

function creaGallina(col) {
  const g = new THREE.Group();
  g.add(sfera(.11, col, 0, .21, 0, .82, .85, 1.25));
  const testa = new THREE.Group(); testa.position.set(0, .31, .11);
  testa.add(
    sfera(.052, col, 0, 0, 0),
    cono(.018, .055, 0xd89624, 0, -.005, .062, Math.PI / 2),
    sfera(.022, 0xb82420, 0, .052, .005, .5, 1.1, 1.3)
  );
  g.add(testa);
  const zampe = [[-.038, 0], [.038, 0]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, .13, z);
    p.add(cil(.009, .009, .13, 0xc88e28, 0, -.065, 0, 0, 6)); g.add(p); return p;
  });
  return { g, testa, coda: null, zampe };
}

// ---------------- RECINTO RURALE IN LEGNO ----------------
function creaRecinto(cx, cz, rx, rz, Hfn) {
  const grp = new THREE.Group(), legno = 0x5c4632, scuro = 0x483626;
  const angoli = [[-rx, -rz], [rx, -rz], [rx, rz], [-rx, rz]];
  for (let i = 0; i < 4; i++) {
    const a = angoli[i], b = angoli[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.max(3, Math.round(L / 3.2));
    const yaw = Math.atan2(dx, dz);
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, x0 = cx + a[0] + dx * t0, z0 = cz + a[1] + dz * t0, y0 = Hfn(x0, z0);
      grp.add(cil(.055, .065, 1.32, scuro, x0, y0 + .62, z0, 0, 7));
      const xm = cx + a[0] + dx * (t0 + t1) * .5, zm = cz + a[1] + dz * (t0 + t1) * .5, ym = Hfn(xm, zm);
      const segL = L / n;
      for (const hy of [.52, 1.05]) {
        const trav = new THREE.Mesh(new THREE.BoxGeometry(.05, .08, segL), mat(legno));
        trav.position.set(xm, ym + hy, zm); trav.rotation.y = yaw; trav.castShadow = true; grp.add(trav);
      }
    }
  }
  return grp;
}

export function creaFauna(city, mobile) {
  const root = new THREE.Group();
  const quota = (x, z) => (city.quota || H)(x, z);

  // ---- 1. CANI E GATTI URBANI: pochi, rari e naturali (2 gatti + 1 cane su PC; 1 + 1 su mobile)
  const COL_GATTI = [0x302b28, 0xb8743c, 0x8b867e];
  const COL_CANI = [0x9e7144, 0x453528, 0xd0bc98];
  const urbani = [];
  const nGatti = mobile ? 1 : 2, nCani = 1;
  for (let i = 0; i < nGatti; i++) {
    const m = creaGatto(COL_GATTI[i % COL_GATTI.length]); m.g.visible = false; root.add(m.g);
    urbani.push({ tipo: 'gatto', m, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, v: .88, ph: i * 1.7, sosta: 0, attivo: false });
  }
  for (let i = 0; i < nCani; i++) {
    const m = creaCane(COL_CANI[i % COL_CANI.length], .86); m.g.visible = false; root.add(m.g);
    urbani.push({ tipo: 'cane', m, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, v: 1.25, ph: i * 2.1, sosta: 0, attivo: false });
  }

  function spawnaUrbano(u, px, pz) {
    // Cerca un marciapiede o area pedonale libera tra 28 m e 95 m dal giocatore (incontri discreti, mai affollati)
    for (let t = 0; t < 16; t++) {
      const a = Math.random() * 6.283, d = 28 + Math.random() * 67;
      const x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
      if (city.solidAt?.(x, z)) continue;
      if (city.pub && city.pub(x, z) !== 2) continue;
      u.x = x; u.z = z; u.yaw = Math.random() * 6.283; u.sosta = 4 + Math.random() * 7;
      u.tx = x + Math.sin(u.yaw) * 6; u.tz = z + Math.cos(u.yaw) * 6;
      u.attivo = true; u.m.g.visible = true; return;
    }
  }

  // ---- 2. RECINTI DI CAMPAGNA (cavalli, maiali, galline — dietro i recinti, visti in lontananza fuori città!)
  const CANDIDATI_RECINTI = [
    { x: 1120, z: -640, rx: 11, rz: 8, tipo: 'cavalli' },
    { x: 1580, z: -520, rx: 12, rz: 9, tipo: 'cavalli' },
    { x: -960, z: -1120, rx: 10, rz: 8, tipo: 'cavalli' },
    { x: 860, z: 760, rx: 8, rz: 6.5, tipo: 'maiali' },
    { x: -880, z: 680, rx: 8.5, rz: 6.5, tipo: 'maiali' },
    { x: 1340, z: 220, rx: 6.5, rz: 5.5, tipo: 'galline' },
    { x: -1140, z: -380, rx: 7, rz: 5.5, tipo: 'galline' },
    { x: 520, z: -1240, rx: 11, rz: 8, tipo: 'cavalli' },
    { x: -580, z: 1180, rx: 8, rz: 6, tipo: 'maiali' },
    { x: 1850, z: -880, rx: 12, rz: 9, tipo: 'cavalli' },
  ];
  const recinti = [];
  const COL_CAV = [[0x6b3e24, 0x1b1512], [0x9c6236, 0x2b1d14], [0xd4cfc7, 0x9c968c], [0x3d281c, 0x14100e]];
  const COL_MAI = [0xdba296, 0xd49689, 0x3b3532];
  const COL_GAL = [0xf0ece0, 0x9c4624, 0x262322, 0xc89a56];

  for (const cfg of CANDIDATI_RECINTI) {
    if (city.solidAt?.(cfg.x, cfg.z)) continue;
    const nr = city.nearRoad?.(cfg.x, cfg.z, r => r.car);
    if (nr && nr.d < 11.5) continue;
    const grp = creaRecinto(cfg.x, cfg.z, cfg.rx, cfg.rz, quota);
    grp.visible = false;
    root.add(grp);
    const animali = [];
    const cnt = cfg.tipo === 'galline' ? (mobile ? 4 : 6) : cfg.tipo === 'maiali' ? 3 : 3;
    for (let i = 0; i < cnt; i++) {
      const m = cfg.tipo === 'cavalli' ? creaCavallo(...COL_CAV[i % COL_CAV.length])
        : cfg.tipo === 'maiali' ? creaMaiale(COL_MAI[i % COL_MAI.length])
          : creaGallina(COL_GAL[i % COL_GAL.length]);
      const ax = cfg.x + (Math.random() - .5) * (cfg.rx * 1.4), az = cfg.z + (Math.random() - .5) * (cfg.rz * 1.4);
      m.g.position.set(ax, quota(ax, az), az);
      grp.add(m.g);
      animali.push({ tipo: cfg.tipo, m, x: ax, z: az, yaw: Math.random() * 6.283, tx: ax, tz: az, ph: i * 1.9, sosta: 2 + Math.random() * 6, v: cfg.tipo === 'cavalli' ? 1.15 : cfg.tipo === 'maiali' ? .62 : .55 });
    }
    recinti.push({ ...cfg, grp, animali });
  }

  let t = 0;
  function animaAnimale(a, dt, passo) {
    a.ph += dt * passo * (a.tipo === 'galline' ? 9 : a.tipo === 'cavalli' ? 3.8 : 6.0);
    const amp = passo > .05 ? (a.tipo === 'cavalli' ? .34 : .40) : 0;
    a.m.zampe.forEach((z, i) => { z.rotation.x = Math.sin(a.ph + (i % 2 ? Math.PI : 0) + (i >= 2 ? 1.2 : 0)) * amp; });
    if (a.m.coda) a.m.coda.rotation.y = Math.sin(t * (a.tipo === 'cane' ? 7.5 : 2.2) + a.ph) * (a.tipo === 'cane' ? .38 : .16);
    if (a.m.testa) {
      const bruca = passo < .05 ? (a.tipo === 'cavalli' ? .55 : a.tipo === 'galline' ? .45 * Math.max(0, Math.sin(t * 5.2 + a.ph)) : .18) : 0;
      a.m.testa.rotation.x = bruca;
      a.m.testa.rotation.y = Math.sin(t * .8 + a.ph) * .20;
    }
  }

  return {
    root,
    update(dt, playerPos) {
      if (!playerPos) return;
      t += dt;
      const px = playerPos.x, pz = playerPos.z;

      for (const u of urbani) {
        const d = Math.hypot(u.x - px, u.z - pz);
        if (!u.attivo || d > 125) { u.attivo = false; u.m.g.visible = false; spawnaUrbano(u, px, pz); continue; }
        if (u.sosta > 0) {
          u.sosta -= dt;
          animaAnimale(u, dt, 0);
        } else {
          const dx = u.tx - u.x, dz = u.tz - u.z, dist = Math.hypot(dx, dz);
          if (dist < .45) {
            u.sosta = 4 + Math.random() * 8;
            const ang = u.yaw + (Math.random() - .5) * 2.2;
            u.tx = u.x + Math.sin(ang) * (4 + Math.random() * 7);
            u.tz = u.z + Math.cos(ang) * (4 + Math.random() * 7);
          } else {
            const nx = u.x + dx / dist * u.v * dt, nz = u.z + dz / dist * u.v * dt;
            if (city.solidAt?.(nx, nz) || (city.pub && city.pub(nx, nz) !== 2)) {
              u.sosta = 2.5; u.yaw += 1.8;
              u.tx = u.x + Math.sin(u.yaw) * 4; u.tz = u.z + Math.cos(u.yaw) * 4;
            } else {
              u.x = nx; u.z = nz;
              const ang = Math.atan2(dx, dz);
              u.yaw += Math.atan2(Math.sin(ang - u.yaw), Math.cos(ang - u.yaw)) * Math.min(1, dt * 5);
              animaAnimale(u, dt, u.v);
            }
          }
        }
        u.m.g.position.set(u.x, quota(u.x, u.z), u.z);
        u.m.g.rotation.y = u.yaw;
      }

      for (const r of recinti) {
        const d = Math.hypot(r.x - px, r.z - pz);
        r.grp.visible = d < 240;
        if (!r.grp.visible) continue;
        for (const a of r.animali) {
          if (a.sosta > 0) {
            a.sosta -= dt; animaAnimale(a, dt, 0);
          } else {
            const dx = a.tx - a.x, dz = a.tz - a.z, dist = Math.hypot(dx, dz);
            if (dist < .4) {
              a.sosta = 2.5 + Math.random() * 7;
              a.tx = r.x + (Math.random() - .5) * (r.rx * 1.55);
              a.tz = r.z + (Math.random() - .5) * (r.rz * 1.55);
            } else {
              a.x += dx / dist * a.v * dt; a.z += dz / dist * a.v * dt;
              const ang = Math.atan2(dx, dz);
              a.yaw += Math.atan2(Math.sin(ang - a.yaw), Math.cos(ang - a.yaw)) * Math.min(1, dt * 4);
              animaAnimale(a, dt, a.v);
            }
          }
          a.m.g.position.set(a.x, quota(a.x, a.z), a.z);
          a.m.g.rotation.y = a.yaw;
        }
      }
    }
  };
}
