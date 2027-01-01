// Periferia, frazioni e strade di collegamento di Viterbo: dettagli verificati dal confronto fotografico Panoramax & Wikimedia (aprile 2025).
// 1) Portali stradali a cavalletto (gantry) con cartelli direzionali reali ad alta definizione (Via Cassia Nord / Tangenziale Ovest, Viale Trieste → La Quercia / Bagnaia, Viale Trento).
// 2) Lampioni stradali moderni a doppio braccio a T sullo spartitraffico di Strada San Lazzaro.
// 3) Cortina di cipressi del Cimitero di San Lazzaro + filari di cipressi e pini domestici lungo Cassia Nord e Viale Fiume (La Quercia → Bagnaia).
import * as THREE from 'three';

const PORTALI = [
  // Via Cassia Nord — raccordo Tangenziale Ovest (verificato da Panoramax via-cassia-nord/reale_012.jpg)
  {
    x: -917.2, z: -1329.1, az: 277, campata: 17.6, h: 6.1,
    cartelli: [
      { bg: '#f2f2ee', fg: '#1a2028', top: { bg: '#0c4fa3', fg: '#ffffff', txt: 'ROMA' }, righe: ['semianello', 'tangenziale ovest', '◉ centro', '✚ ospedale'] },
      { bg: '#f2f2ee', fg: '#1a2028', righe: ['università', 'uff. giudiziari', 'carabinieri'] },
      { bg: '#f2f2ee', fg: '#1a2028', top: { bg: '#0c4fa3', fg: '#ffffff', txt: 'TUSCANIA' }, righe: ['✈ aeroporto', 'terme'] },
    ],
  },
  // Viale Trieste — collegamento verso La Quercia, Bagnaia e Villa Lante
  {
    x: 1235.0, z: -1103.0, az: 69, campata: 14.8, h: 5.9,
    cartelli: [
      { bg: '#0c4fa3', fg: '#ffffff', righe: ['LA QUERCIA', 'BAGNAIA', 'Villa Lante'] },
      { bg: '#0c4fa3', fg: '#ffffff', righe: ['ORTE · A1', 'SORIANO', 'Monti Cimini'] },
    ],
  },
];

/** Genera una CanvasTexture nitida 512x512 per un cartello stradale a portale con freccia di corsia. */
function texCartello(c) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = c.bg; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = c.bg === '#0c4fa3' ? '#ffffff' : '#2b3038';
  g.lineWidth = 14; g.strokeRect(14, 14, 484, 484);
  let y = 52;
  if (c.top) {
    g.fillStyle = c.top.bg; g.fillRect(36, 36, 440, 84);
    g.fillStyle = c.top.fg; g.font = 'bold 52px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(c.top.txt, 256, 79);
    y = 165;
  } else {
    y = 105;
  }
  g.fillStyle = c.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const step = c.righe.length >= 4 ? 64 : 78;
  const fsz = c.righe.length >= 4 ? 40 : 46;
  g.font = `bold ${fsz}px sans-serif`;
  for (const r of c.righe) { g.fillText(r, 256, y); y += step; }
  // freccia verso il basso (corsia)
  g.fillStyle = c.fg;
  g.beginPath();
  g.moveTo(234, 405); g.lineTo(278, 405); g.lineTo(278, 442); g.lineTo(304, 442);
  g.lineTo(256, 486); g.lineTo(208, 442); g.lineTo(234, 442); g.closePath();
  g.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

/**
 * Verde reale di periferia e strade di collegamento [x, z, specie, scala, rapportoH]:
 * specie: 0 latifoglia, 1 cipresso, 2 pino domestico, 3 olivo, 4 cespuglio, 5 leccio.
 */
export const VERDE_PERIFERIA = (() => {
  const out = [];
  // 1) Cortina fitta di cipressi alti del Cimitero di San Lazzaro (da Panoramax strada-san-lazzaro/reale_004.jpg)
  // Lungo il lato sud-ovest di Strada San Lazzaro (-1365,-1875) -> (-1140,-1725), offset 22..38 m fuori carreggiata
  for (let i = 0; i < 36; i++) {
    const t = i / 35;
    const bx = -1362 + 224 * t, bz = -1874 + 148 * t;
    // normale verso sud-ovest (-0.55, 0.83)
    const fila = i % 2 === 0 ? 22 : 31;
    const jit = Math.sin(i * 17.3) * 3.2;
    const x = bx - 0.55 * (fila + jit), z = bz + 0.83 * (fila + jit);
    const sc = 1.65 + (Math.sin(i * 9.7) * 0.5 + 0.5) * 0.85;
    out.push([x, z, 1, sc, 1.32]);
  }
  // 2) Gruppo di cipressi e pini al raccordo Via Cassia Nord / Tangenziale Ovest (da Panoramax via-cassia-nord/reale_012.jpg)
  const cassia = [
    [-932, -1314, 1, 1.9, 1.35], [-936, -1312, 1, 2.2, 1.38], [-940, -1315, 1, 1.75, 1.30],
    [-954, -1322, 2, 3.6, 1.05], [-964, -1336, 2, 3.9, 1.08], [-924, -1344, 4, 1.1, 0.95],
    [-914, -1343, 4, 1.0, 0.92], [-904, -1342, 4, 1.15, 0.95],
  ];
  out.push(...cassia);
  // 3) Doppio filare monumentale di tigli/platani lungo Viale Trieste verso La Quercia (da Mapillary viale_trieste_1.jpg)
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const x = 975 + 520 * t, z = -1002 - 202 * t;
    // normale al viale (az=69° -> u=(0.934,-0.358), n=(0.358,0.934)) — 11.5 m fuori carreggiata
    for (const side of [-1, 1]) {
      const ox = x + 0.358 * 11.5 * side, oz = z + 0.934 * 11.5 * side;
      out.push([ox, oz, 0, 2.55 + (i % 3) * 0.25, 1.12]);
    }
  }
  return out;
})();

/** Costruisce portali stradali a cavalletto, lampioni moderni a doppio braccio, panchine e l'officina auto Mac O' Torso. */
export function creaPeriferia({ carta, city, RAPIER, world, fix }) {
  const H = carta.heightAt;
  const root = new THREE.Group();
  root.name = 'periferia_strade';

  const acciaio = new THREE.MeshStandardMaterial({ color: 0x7b8188, roughness: 0.55, metalness: 0.45 });
  const retroCartello = new THREE.MeshStandardMaterial({ color: 0x8d9298, roughness: 0.65, metalness: 0.25 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.45, metalness: 0.55 });
  const luceMat = new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffd28a, emissiveIntensity: 0.6, roughness: 0.3 });

  // 1) Portali a cavalletto (gantry) con piloni rigorosamente fuori carreggiata (guardia anti-pilone-su-asfalto)
  for (const p of PORTALI) {
    const rad = (p.az * Math.PI) / 180;
    // direzione marcia: ux = sin(az), uz = -cos(az); normale a destra: nx = cos(az), nz = sin(az)
    const nx = Math.cos(rad), nz = Math.sin(rad);
    let mezzo = p.campata / 2;
    if (city?.nearRoad) {
      for (let t = 0; t < 12; t++) {
        const nL = city.nearRoad(p.x - nx * mezzo, p.z - nz * mezzo, r => r.car);
        const nR = city.nearRoad(p.x + nx * mezzo, p.z + nz * mezzo, r => r.car);
        const okL = !nL || nL.d >= nL.r.w * .5 + .65;
        const okR = !nR || nR.d >= nR.r.w * .5 + .65;
        if (okL && okR) break;
        mezzo += 1.0;
      }
    }
    const campata = mezzo * 2;
    const xL = p.x - nx * mezzo, zL = p.z - nz * mezzo;
    const xR = p.x + nx * mezzo, zR = p.z + nz * mezzo;
    const yL = H(xL, zL), yR = H(xR, zR);
    const yBase = Math.max(yL, yR, H(p.x, p.z));
    const yTrave = yBase + p.h;

    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    // rotazione attorno a Y: asse locale +X lungo la campata (nx, 0, nz), asse locale +Z verso chi arriva (-ux, 0, -uz)
    g.rotation.y = Math.atan2(-nz, nx);

    // Piloni laterali (spessi 0.34 m, ben fuori dall'asfalto)
    for (const [sx, y0] of [[-mezzo, yL], [mezzo, yR]]) {
      const hPil = (yTrave + 0.35) - (y0 - 0.6);
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.34, hPil, 0.34), acciaio);
      pil.position.set(sx, (y0 - 0.6) + hPil / 2, 0);
      pil.castShadow = true; pil.receiveShadow = true;
      g.add(pil);
      // Plinto base
      const plinto = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.6, 0.68), retroCartello);
      plinto.position.set(sx, y0 + 0.1, 0);
      g.add(plinto);
      // Collider sul solo pilone laterale (fuori carreggiata)
      if (world && fix && RAPIER) {
        const wx = p.x + nx * sx, wz = p.z + nz * sx;
        world.createCollider(RAPIER.ColliderDesc.cuboid(0.34, hPil / 2, 0.34).setTranslation(wx, (y0 - 0.6) + hPil / 2, wz), fix);
      }
    }

    // Trave orizzontale superiore
    const trave = new THREE.Mesh(new THREE.BoxGeometry(campata + 0.4, 0.36, 0.32), acciaio);
    trave.position.set(0, yTrave, 0);
    trave.castShadow = true;
    g.add(trave);

    // Cartelli direzionali appesi alla trave (fronte con CanvasTexture nitida, retro grigio)
    const nC = p.cartelli.length;
    const wCart = nC === 3 ? 2.55 : 2.95, hCart = 2.45;
    const span = p.campata * (nC === 3 ? 0.64 : 0.46);
    p.cartelli.forEach((c, i) => {
      const cx = nC === 1 ? 0 : -span / 2 + (span * i) / (nC - 1);
      const tex = texCartello(c);
      const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.05 });
      const mats = [retroCartello, retroCartello, retroCartello, retroCartello, frontMat, retroCartello];
      const board = new THREE.Mesh(new THREE.BoxGeometry(wCart, hCart, 0.08), mats);
      board.position.set(cx, yTrave + 0.15, 0.22);
      board.castShadow = true;
      g.add(board);
    });

    root.add(g);
  }

  // 2) Lampioni moderni a doppio braccio a T lungo Strada San Lazzaro (da Panoramax strada-san-lazzaro/reale_004.jpg)
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const x = -1345 + 205 * t, z = -1858 + 122 * t;
    // offset 6.8 m a nord-est sul bordo/spartitraffico (fuori dalla corsia di marcia)
    const lx = x + 3.8, lz = z - 5.6;
    const y0 = H(lx, lz);
    const pole = new THREE.Group();
    pole.position.set(lx, y0, lz);
    pole.rotation.y = (122 * Math.PI) / 180;

    const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, 8.6, 8), lampMat);
    palo.position.y = 4.3;
    pole.add(palo);
    const braccio = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.08), lampMat);
    braccio.position.y = 8.55;
    pole.add(braccio);
    for (const sx of [-1.5, 1.5]) {
      const testa = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 0.22), lampMat);
      testa.position.set(sx, 8.58, 0);
      pole.add(testa);
      const ottica = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.16), luceMat);
      ottica.position.set(sx, 8.52, 0);
      pole.add(ottica);
    }
    root.add(pole);
  }

  // 3) Panchine storiche in peperino lungo i marciapiedi di Viale Trieste (da Mapillary viale_trieste_1.jpg)
  const pepMat = new THREE.MeshStandardMaterial({ color: 0x7e7a72, roughness: 0.88, metalness: 0.04 });
  for (let i = 0; i < 10; i++) {
    const t = (i + 0.5) / 10;
    const bx = 990 + 490 * t, bz = -1008 - 190 * t;
    const side = i % 2 === 0 ? 1 : -1;
    const px = bx + 0.358 * 9.8 * side, pz = bz + 0.934 * 9.8 * side;
    const py = H(px, pz);
    const panca = new THREE.Group();
    panca.position.set(px, py, pz);
    panca.rotation.y = (69 * Math.PI) / 180;
    const sed = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.54), pepMat);
    sed.position.y = 0.48; sed.castShadow = true; sed.receiveShadow = true; panca.add(sed);
    for (const sx of [-0.68, 0.68]) {
      const gamba = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.46), pepMat);
      gamba.position.set(sx, 0.22, 0); gamba.castShadow = true; panca.add(gamba);
    }
    root.add(panca);
  }

  // 4) Officina Auto "Mac O' Torso — Tuning & Detailing" su Via Igino Garbini (accessibile in auto, fuori ZTL, con totem luminoso 3D)
  {
    const mx = -445, mz = -775;
    const nr = city?.nearRoad?.(mx, mz, r => r.car);
    const sx = nr ? nr.x + Math.cos(nr.a) * (nr.r.w * .5 + 3.2) : mx;
    const sz = nr ? nr.z + Math.sin(nr.a) * (nr.r.w * .5 + 3.2) : mz;
    const sy = H(sx, sz);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const g2 = cv.getContext('2d');
    g2.fillStyle = '#14171d'; g2.fillRect(0, 0, 512, 256);
    g2.strokeStyle = '#f06424'; g2.lineWidth = 12; g2.strokeRect(10, 10, 492, 236);
    g2.fillStyle = '#f06424'; g2.font = 'bold 58px sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.fillText("MAC O' TORSO", 256, 98);
    g2.fillStyle = '#f4f1e8'; g2.font = 'bold 30px sans-serif';
    g2.fillText('TUNING & DETAILING', 256, 174);
    const texM = new THREE.CanvasTexture(cv); texM.colorSpace = THREE.SRGBColorSpace; texM.anisotropy = 8;
    const totG = new THREE.Group();
    totG.position.set(sx, sy, sz);
    totG.rotation.y = nr ? nr.a + Math.PI / 2 : 0;
    const paloM = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.2, 0.28), acciaio);
    paloM.position.y = 2.1; paloM.castShadow = true; totG.add(paloM);
    const insM = new THREE.MeshStandardMaterial({ map: texM, emissive: 0xffffff, emissiveMap: texM, emissiveIntensity: 0.55, roughness: 0.35 });
    const boxM = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.9, 0.26), [acciaio, acciaio, acciaio, acciaio, insM, insM]);
    boxM.position.y = 4.6; boxM.castShadow = true; totG.add(boxM);
    root.add(totG);
    if (city) {
      const tun = { n: "Mac O' Torso — Tuning & Detailing", g: 'tuning', v: 'Via Igino Garbini', i: '· Viterbo', posto: { x: sx, z: sz } };
      city.tuningPosto = tun;
      city.attivita ||= [];
      if (!city.attivita.some(a => a.g === 'tuning')) city.attivita.push(tun);
    }
  }

  return { root };
}
