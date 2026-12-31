// Questura di via Mariano Romiti: auto di servizio nel cortile chiuso.
// Riferimento: immagini di ottobre 2025 e ortofoto. STIMATI: numero e verso delle auto. Il cortile non è accessibile.
import * as THREE from 'three';
import { corpoAuto, misure } from './mezzi.js'; import { MEZZI } from './catalogo.js';

/** Le auto si preparano la prima volta che ci si avvicina: due modelli, una manciata di disegni in tutto. */
export function autoDellaQuestura({ scene, H, world, RAPIER }) {
  let fatto = null; const posti = [];
  const fila = (a, b, n, salta) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [-u[1], u[0]]; for (let i = 0; i < n; i++) { if (salta.includes(i)) continue; const t = (i + .5) / n * l, k = Math.sin(i * 7.3); posti.push([a[0] + u[0] * t + v[0] * (2.75 + k * .15), a[1] + u[1] * t + v[1] * (2.75 + k * .15), Math.atan2(v[0], v[1]) + (i % 3 === 1 ? Math.PI : 0) + k * .03]); } };
  fila([284.3, 928.5], [271.6, 940.9], 6, [3]); fila([264.2, 940.3], [257, 932.4], 4, [2]); posti.push([270.25, 923.75, 2.44], [271.75, 927.25, 2.27]);
  const metti = (id, l) => {
    const mz = MEZZI[id], S = misure(mz.corpo), m = corpoAuto(id, mz), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), N = []; m.setDetail(false);
    m.wheels.forEach((w, i) => { w.position.set((i % 2 ? 1 : -1) * S.track, S.R - .57, i < 2 ? S.wf : S.wr); m.G.add(w); }); m.G.updateMatrixWorld(true);
    const A = l.map(([x, z, a]) => { const s = Math.sin(a), c = Math.cos(a), f = H(x + s * S.wf, z + c * S.wf), r = H(x + s * S.wr, z + c * S.wr), y = (f + r) / 2; e.set(-Math.atan2(f - r, S.wf - S.wr), a, 0); q.setFromEuler(e);
      world.createCollider(RAPIER.ColliderDesc.cuboid(S.W / 2, S.H / 2 - .05, S.L / 2).setTranslation(x, y + S.H / 2, z).setRotation(q)); return new THREE.Matrix4().compose(new THREE.Vector3(x, y + .57, z), q, new THREE.Vector3(1, 1, 1)); });
    m.G.traverse(o => { if (!o.isMesh || !o.visible) return; const I = new THREE.InstancedMesh(o.geometry, o.material, l.length); A.forEach((a, i) => I.setMatrixAt(i, M.multiplyMatrices(a, o.matrixWorld))); I.castShadow = I.receiveShadow = true; I.computeBoundingSphere(); N.push(I); }); fatto.add(...N);
  };
  return (x, z) => { const d = Math.hypot(x - 270, z - 928); if (!fatto) { if (d > 170) return; fatto = new THREE.Group(); fatto.name = 'auto della questura'; metti('psauto', posti.filter((_, i) => i !== 5)); metti('psfurgone', [posti[5]]); scene.add(fatto); } fatto.visible = d < 200; };
}
