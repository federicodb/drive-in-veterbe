// Fasce di pietra chiara nel lastrico di piazza San Lorenzo: riquadro tre per tre davanti al Duomo, misurato sull'ortofoto del 2023 (precisione circa 30 cm).
// Una sola maglia stesa sul terreno; larghezza delle fasce e tinta STIMATE dalla stessa immagine.
import * as THREE from 'three';
import { FASCE_LARGO } from './sacrario.js';
const X = [-462.0, -456.9, -449.6, -444.6], Z = [254.7, 260.4, 270.8, 276.6], LARGA = .92;

export function creaFasce(H, base) {
  const pos = [], nor = [], col = [], gg = [], I = [];
  const striscia = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / .5), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const x = a[0] + ux * L * i / n - uz * s * w / 2, z = a[1] + uz * L * i / n + ux * s * w / 2, h = H(x, z), k = .5; pos.push(x, h + .006, z); const nx = (H(x - k, z) - H(x + k, z)), nz = (H(x, z - k) - H(x, z + k)), l = Math.hypot(nx, 2 * k, nz); nor.push(nx / l, 2 * k / l, nz / l); { const lastra = Math.floor((x + z) / 1.1), c = .27 + .045 * Math.sin(lastra * 12.9 + s); col.push(4 + c * 1.05, c, c * .9); }; gg.push(h); }
    const v = pos.length / 3 - 2 * (n + 1); for (let i = 0; i < n; i++) { const p = v + i * 2; I.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); } };
  for (const x of X) striscia([x, Z[0] - LARGA / 2], [x, Z[3] + LARGA / 2], LARGA); for (const z of Z) for (let i = 0; i < 3; i++) striscia([X[i] + LARGA / 2, z], [X[i + 1] - LARGA / 2, z], LARGA);
  for (const [a, b] of FASCE_LARGO) striscia(a, b, .55);
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['g', gg, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I);
  const up = (I[1] !== undefined) && (() => { const a = new THREE.Vector3().fromArray(pos, I[0] * 3), b = new THREE.Vector3().fromArray(pos, I[1] * 3), c = new THREE.Vector3().fromArray(pos, I[2] * 3); return b.sub(a).cross(c.sub(a)).y > 0; })(); if (!up) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I);
  const mat = base.clone(); mat.onBeforeCompile = base.onBeforeCompile; mat.customProgramCacheKey = base.customProgramCacheKey; mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -4;
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
