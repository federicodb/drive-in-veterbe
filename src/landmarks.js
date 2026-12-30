// Allestimenti che OSM non contiene: Macchina di Santa Rosa (solo il 3 settembre) e luce notturna delle porte.
// Porte e mura: src/porte.js. Palazzo dei Priori, Papi, Loggia, cattedrale e torri: src/facciate.js, sulle impronte vere.
import { calendario } from './stagioni.js';
import * as THREE from 'three';
import { mergeStatic } from './merge.js';
import { H } from './city.js';

const std = (c, r = .8, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });

export function buildLandmarks(city, T, mobile) {
  const G = new THREE.Group();
  const nightEmissives = [];
  if (!city.real || !city.project) return { group: G, update() {}, cull() {} };

  const pep = new THREE.MeshStandardMaterial({
    color: 0xbcb6ab, map: T.stone.A, roughness: .86, bumpMap: T.noise, bumpScale: 1.8
  });
  const trav = new THREE.MeshStandardMaterial({
    color: 0xd9d1c2, map: T.plaster.A, roughness: .78, bumpMap: T.noise, bumpScale: 1.1
  });
  const gold = std(0xd8a846, .28, .92);
  const warmGlow = std(0xfff1d0, .2, 0, { emissive: 0xffb85c, emissiveIntensity: 0.4 });
  nightEmissives.push({ mat: warmGlow, day: 0.25, night: 7.5 });

  const add = (geo, mat, x, y, z, p) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    p.add(o);
    return o;
  };

  // MACCHINA DI SANTA ROSA in piazza del Plebiscito: c'è solo la sera del trasporto, il 3 settembre
  const oggi = calendario.data;
  if (oggi.getMonth() === 8 && oggi.getDate() === 3) {
    const [x, z] = city.project(42.41675, 12.10450);
    const y = H(x, z);
    const rosa = new THREE.Group();
    rosa.position.set(x, y, z);
    add(new THREE.BoxGeometry(3.8, 2.2, 3.8), trav, 0, 1.1, 0, rosa);
    const tiers = [
      { y: 4.5, r0: 1.75, r1: 1.45, h: 4.8 },
      { y: 9.5, r0: 1.40, r1: 1.12, h: 5.2 },
      { y: 14.8, r0: 1.08, r1: 0.82, h: 5.4 },
      { y: 20.0, r0: 0.78, r1: 0.52, h: 5.0 },
      { y: 24.5, r0: 0.48, r1: 0.16, h: 4.2 }
    ];
    for (const t of tiers) {
      add(new THREE.CylinderGeometry(t.r1, t.r0, t.h, 8), trav, 0, t.y, 0, rosa);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        add(new THREE.SphereGeometry(.14, 8, 6), warmGlow, Math.cos(a) * (t.r0 + .12), t.y - t.h * .35, Math.sin(a) * (t.r0 + .12), rosa);
      }
    }
    add(new THREE.CylinderGeometry(.16, .24, 1.8, 10), gold, 0, 27.4, 0, rosa);
    add(new THREE.SphereGeometry(.26, 10, 8), warmGlow, 0, 28.6, 0, rosa);
    const rosaLight = new THREE.PointLight(0xffb55a, 0, 48, 1.4);
    rosaLight.position.set(0, 14, 0);
    rosa.add(rosaLight);
    nightEmissives.push({ light: rosaLight, max: 32 });
    G.add(rosa);
  }


  const lotti = mergeStatic(G, { cell: 64, near: mobile ? 130 : 240, far: 900 });
  return {
    group: G,
    cull(x, z, alta) { lotti.update(x, z, alta); },
    update(darkAmt) {
      for (const item of nightEmissives) {
        if (item.mat) item.mat.emissiveIntensity = item.day + darkAmt * (item.night - item.day);
        if (item.light) item.light.intensity = darkAmt * item.max;
      }
    }
  };
}
