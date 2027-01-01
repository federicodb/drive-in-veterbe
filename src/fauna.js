// Fauna viva di Viterbo e della Tuscia:
// - In città (di tanto in tanto, sui marciapiedi/vicoli fuori carreggiata): cani e gatti animati.
// - In campagna (dietro recinti in legno, visti in lontananza lungo le strade rurali): cavalli, maiali e galline.
import * as THREE from 'three';
import { H } from './city.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const matCache = new Map();
const mat = (col, rough = .82) => {
  const k = col + ':' + rough;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: col, roughness: rough }));
  return matCache.get(k);
};
const box = (w, h, d, col, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(col));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
};
const cil = (r1, r2, h, col, x = 0, y = 0, z = 0, rx = 0) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 7), mat(col));
  if (rx) m.rotation.x = rx;
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
};

// ---------------- COSTRUTTORI ANIMALI 3D LEGGERI E PROPORZIONATI ----------------
function creaGatto(col) {
  const g = new THREE.Group(), scuro = new THREE.Color(col).multiplyScalar(.72).getHex();
  g.add(box(.16, .16, .42, col, 0, .24, 0));                      // corpo
  const testa = new THREE.Group(); testa.position.set(0, .33, .23);
  testa.add(box(.14, .13, .14, col, 0, 0, 0), box(.04, .06, .03, scuro, -.045, .08, .01), box(.04, .06, .03, scuro, .045, .08, .01));
  g.add(testa);
  const coda = new THREE.Group(); coda.position.set(0, .28, -.21);
  coda.add(cil(.016, .022, .26, scuro, 0, .10, -.06, -.65));
  g.add(coda);
  const zampe = [[-.055, .14], [.055, .14], [-.055, -.14], [.055, -.14]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, .18, z); p.add(cil(.018, .015, .18, scuro, 0, -.09, 0)); g.add(p); return p;
  });
  return { g, testa, coda, zampe };
}

function creaCane(col, taglia = 1) {
  const g = new THREE.Group(), scuro = new THREE.Color(col).multiplyScalar(.68).getHex();
  g.add(box(.24, .26, .62, col, 0, .44, 0));                      // tronco
  const testa = new THREE.Group(); testa.position.set(0, .57, .33);
  testa.add(box(.19, .18, .22, col, 0, 0, 0), box(.12, .10, .14, scuro, 0, -.03, .13),
    box(.05, .11, .06, scuro, -.095, -.01, -.02), box(.05, .11, .06, scuro, .095, -.01, -.02));
  g.add(testa);
  const coda = new THREE.Group(); coda.position.set(0, .52, -.31);
  coda.add(cil(.022, .032, .28, scuro, 0, .09, -.09, -.8));
  g.add(coda);
  const zampe = [[-.085, .21], [.085, .21], [-.085, -.21], [.085, -.21]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, .34, z); p.add(cil(.028, .022, .34, scuro, 0, -.17, 0)); g.add(p); return p;
  });
  g.scale.setScalar(taglia);
  return { g, testa, coda, zampe };
}

function creaCavallo(col, crin) {
  const g = new THREE.Group();
  g.add(box(.62, .64, 1.52, col, 0, 1.24, 0));                    // corpo
  const testa = new THREE.Group(); testa.position.set(0, 1.46, .68);
  const collo = box(.28, .66, .34, col, 0, .24, .14); collo.rotation.x = .38; testa.add(collo);
  const cr = box(.08, .62, .12, crin, 0, .28, .01); cr.rotation.x = .38; testa.add(cr);
  const muso = box(.24, .26, .52, col, 0, .52, .38); muso.rotation.x = .42; testa.add(muso);
  testa.add(box(.06, .14, .06, col, -.09, .68, .22), box(.06, .14, .06, col, .09, .68, .22));
  g.add(testa);
  const coda = new THREE.Group(); coda.position.set(0, 1.38, -.76);
  coda.add(cil(.045, .07, .68, crin, 0, -.32, -.08, .18));
  g.add(coda);
  const zampe = [[-.22, .54], [.22, .54], [-.22, -.54], [.22, -.54]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, .96, z);
    p.add(cil(.068, .052, .92, col, 0, -.46, 0), cil(.055, .06, .08, 0x1d1b19, 0, -.92, 0));
    g.add(p); return p;
  });
  return { g, testa, coda, zampe };
}

function creaMaiale(col) {
  const g = new THREE.Group(), grugno = new THREE.Color(col).multiplyScalar(.88).getHex();
  g.add(box(.46, .42, .88, col, 0, .44, 0));                      // corpo tondo
  const testa = new THREE.Group(); testa.position.set(0, .48, .46);
  testa.add(box(.32, .30, .28, col, 0, 0, 0), cil(.08, .09, .12, grugno, 0, -.04, .18, Math.PI / 2),
    box(.08, .10, .06, col, -.13, .12, .02), box(.08, .10, .06, col, .13, .12, .02));
  g.add(testa);
  const zampe = [[-.14, .28], [.14, .28], [-.14, -.28], [.14, -.28]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, .24, z); p.add(cil(.045, .035, .24, grugno, 0, -.12, 0)); g.add(p); return p;
  });
  return { g, testa, coda: null, zampe };
}

function creaGallina(col) {
  const g = new THREE.Group();
  g.add(box(.16, .16, .24, col, 0, .22, 0));
  const testa = new THREE.Group(); testa.position.set(0, .32, .12);
  testa.add(box(.09, .09, .10, col, 0, 0, 0), box(.04, .03, .06, 0xd89624, 0, -.01, .07), box(.025, .05, .06, 0xb82420, 0, .06, .01));
  g.add(testa);
  const zampe = [[-.04, 0], [.04, 0]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, .14, z); p.add(cil(.01, .01, .14, 0xc88e28, 0, -.07, 0)); g.add(p); return p;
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
      grp.add(cil(.055, .065, 1.32, scuro, x0, y0 + .62, z0));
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

  // ---- 1. CANI E GATTI URBANI (compaiono di tanto in tanto sui marciapiedi/vicoli, mai in carreggiata)
  const COL_GATTI = [0x2a2726, 0xc87d3c, 0x8b867e, 0xdcd7cc, 0x5c4636];
  const COL_CANI = [0x9e7144, 0x3b2c22, 0xd6c3a0, 0x5e5348, 0xb87e42];
  const urbani = [];
  const nGatti = mobile ? 3 : 5, nCani = mobile ? 2 : 4;
  for (let i = 0; i < nGatti; i++) {
    const m = creaGatto(COL_GATTI[i % COL_GATTI.length]); m.g.visible = false; root.add(m.g);
    urbani.push({ tipo: 'gatto', m, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, v: 1.05, ph: i * 1.7, sosta: 0, attivo: false });
  }
  for (let i = 0; i < nCani; i++) {
    const m = creaCane(COL_CANI[i % COL_CANI.length], .82 + (i % 3) * .16); m.g.visible = false; root.add(m.g);
    urbani.push({ tipo: 'cane', m, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, v: 1.45, ph: i * 2.1, sosta: 0, attivo: false });
  }

  function spawnaUrbano(u, px, pz) {
    // Cerca un marciapiede o area pedonale libera tra 18 m e 75 m dal giocatore
    for (let t = 0; t < 16; t++) {
      const a = Math.random() * 6.283, d = 18 + Math.random() * 52;
      const x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
      if (city.solidAt?.(x, z)) continue;
      if (city.pub && city.pub(x, z) !== 2) continue; // rigorosamente su marciapiede/area pedonale!
      u.x = x; u.z = z; u.yaw = Math.random() * 6.283; u.sosta = 1 + Math.random() * 4;
      u.tx = x + Math.sin(u.yaw) * 6; u.tz = z + Math.cos(u.yaw) * 6;
      u.attivo = true; u.m.g.visible = true; return;
    }
  }

  // ---- 2. RECINTI DI CAMPAGNA (cavalli, maiali, galline — dietro i recinti, visti in lontananza fuori città!)
  // Zone rurali reali attorno a Viterbo (lungo Bagnaia, Quercia, Teverina, Cassia, Sammartinese): verificati su terreno erboso e lontani da strade/edifici!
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
    // Verifica che il centro del recinto sia libero da edifici e lontano da carreggiate (> 11 m)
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
    a.ph += dt * passo * (a.tipo === 'galline' ? 9 : a.tipo === 'cavalli' ? 3.8 : 6.2);
    const amp = passo > .05 ? (a.tipo === 'cavalli' ? .36 : .48) : 0;
    a.m.zampe.forEach((z, i) => { z.rotation.x = Math.sin(a.ph + (i % 2 ? Math.PI : 0) + (i >= 2 ? 1.2 : 0)) * amp; });
    if (a.m.coda) a.m.coda.rotation.y = Math.sin(t * (a.tipo === 'cane' ? 9.5 : 2.6) + a.ph) * (a.tipo === 'cane' ? .45 : .18);
    if (a.m.testa) {
      // Da fermi brucano / beccano / fiutano terra in modo naturale
      const bruca = passo < .05 ? (a.tipo === 'cavalli' ? .55 : a.tipo === 'galline' ? .45 * Math.max(0, Math.sin(t * 5.2 + a.ph)) : .22) : 0;
      a.m.testa.rotation.x = bruca;
      a.m.testa.rotation.y = Math.sin(t * .9 + a.ph) * .22;
    }
  }

  return {
    root,
    update(dt, playerPos) {
      if (!playerPos) return;
      t += dt;
      const px = playerPos.x, pz = playerPos.z;

      // 1) Cani e gatti urbani
      for (const u of urbani) {
        const d = Math.hypot(u.x - px, u.z - pz);
        if (!u.attivo || d > 95) { u.attivo = false; u.m.g.visible = false; spawnaUrbano(u, px, pz); continue; }
        if (u.sosta > 0) {
          u.sosta -= dt;
          animaAnimale(u, dt, 0);
        } else {
          const dx = u.tx - u.x, dz = u.tz - u.z, dist = Math.hypot(dx, dz);
          if (dist < .45) {
            u.sosta = 2 + Math.random() * 5;
            const ang = u.yaw + (Math.random() - .5) * 2.4;
            u.tx = u.x + Math.sin(ang) * (4 + Math.random() * 7);
            u.tz = u.z + Math.cos(ang) * (4 + Math.random() * 7);
          } else {
            const nx = u.x + dx / dist * u.v * dt, nz = u.z + dz / dist * u.v * dt;
            if (city.solidAt?.(nx, nz) || (city.pub && city.pub(nx, nz) !== 2)) {
              u.sosta = 1.5; u.yaw += 1.8;
              u.tx = u.x + Math.sin(u.yaw) * 4; u.tz = u.z + Math.cos(u.yaw) * 4;
            } else {
              u.x = nx; u.z = nz;
              const ang = Math.atan2(dx, dz);
              u.yaw += Math.atan2(Math.sin(ang - u.yaw), Math.cos(ang - u.yaw)) * Math.min(1, dt * 6);
              animaAnimale(u, dt, u.v);
            }
          }
        }
        u.m.g.position.set(u.x, quota(u.x, u.z), u.z);
        u.m.g.rotation.y = u.yaw;
      }

      // 2) Recinti rurali (visibili fino a 240 m così si scorgono davvero in lontananza lungo le strade di campagna!)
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
