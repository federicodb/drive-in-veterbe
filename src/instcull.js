// Istanze statiche: tiene in GPU solo quelle entro un raggio dal giocatore (ricompattate ogni ~10 m di spostamento).
import * as THREE from 'three';
export function cullInstances(list) { // [{ im, r }]
  const S = list.filter(e => e.im?.isInstancedMesh && e.im.count > 1).map(({ im, r }) => {
    const n = im.count, m = im.instanceMatrix.array.slice(0, n * 16), c = im.instanceColor?.array.slice(0, n * 3); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; return { im, r, n, m, c };
  });
  let px = 1e9, pz = 1e9;
  return { totale: S.length, update(x, z, forza) {
    if (!forza && Math.hypot(x - px, z - pz) < 10) return; px = x; pz = z;
    for (const s of S) { let k = 0; const A = s.im.instanceMatrix.array, C = s.im.instanceColor?.array, r2 = s.r * s.r;
      for (let i = 0; i < s.n; i++) { const dx = s.m[i * 16 + 12] - x, dz = s.m[i * 16 + 14] - z; if (dx * dx + dz * dz > r2) continue; A.set(s.m.subarray(i * 16, i * 16 + 16), k * 16); if (C) C.set(s.c.subarray(i * 3, i * 3 + 3), k * 3); k++; }
      s.im.count = k; s.im.visible = k > 0; s.im.instanceMatrix.needsUpdate = true; if (C) s.im.instanceColor.needsUpdate = true; }
  } };
}
