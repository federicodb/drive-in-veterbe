// Erbacce al piede dei cordoli: ciuffi radi solo sul bordo dei marciapiedi rilevati, dal lato della strada. Una sola chiamata di disegno, rifatta quando ci si sposta.
// Dove crescano davvero non lo dice nessun rilievo: la posizione lungo il cordolo è STIMATA (fissa, dal punto stesso) e non ha effetto sul gioco.
import * as THREE from 'three';
import { stagione, calendario } from './stagioni.js';
const caso = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

const PAGLIA = new THREE.Color(.36, .28, .13);
export function creaErbacce(carta, { H, pub, centro, mobile }) {
  const C = 32, celle = new Map(), RAGGIO = mobile ? 26 : 42, MAX = mobile ? 260 : 700;
  for (const p of carta.marc) for (const l of p) { let A = 0; l.forEach((a, i) => { const b = l[(i + 1) % l.length]; A += a[0] * b[1] - b[0] * a[1]; });
    l.forEach((a, i) => { const b = l[(i + 1) % l.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) return; const s = (l === p[0] ? 1 : -1) * Math.sign(A), nx = (b[1] - a[1]) / L * s, nz = -(b[0] - a[0]) / L * s;
      for (let d = .15; d < L; d += .34) { const x = a[0] + (b[0] - a[0]) * d / L, z = a[1] + (b[1] - a[1]) * d / L, macchia = .5 + .5 * Math.sin(x * .23 + 3 * Math.sin(z * .11)) * Math.cos(z * .19 + 2); if (caso(x, z) > macchia * macchia * (centro(x, z) ? .16 : .42)) continue; // a chiazze, più rade in centro dove si spazza
        const X = x + nx * .035, Z = z + nz * .035; if (pub(x + nx * .8, z + nz * .8) !== 1 || carta.scavo?.dentro(X, Z)) continue; const k = Math.floor(X / C) + ',' + Math.floor(Z / C); let c = celle.get(k); if (!c) celle.set(k, c = []); c.push([X, Z]); } }); }
  // ciuffo: otto fili piegati, due triangoli l'uno
  const pos = [], col = [], nor = []; for (let i = 0; i < 8; i++) { const a = i * 2.4, r = .25 + .75 * caso(i, 3), h = .55 + .45 * caso(i, 7), u = [Math.cos(a), Math.sin(a)], w = .17, P = (t, s) => [u[0] * r * .75 * t * t + u[1] * w * s, h * t * (1.25 - .25 * t), u[1] * r * .75 * t * t - u[0] * w * s], A = P(0, -1), B = P(0, 1), D = P(.6, .7), E = P(.6, -.7), F = P(1, 0);
    for (const [v, k] of [[A, .35], [B, .35], [D, .8], [A, .35], [D, .8], [E, .8], [E, .8], [D, .8], [F, 1.1]]) { pos.push(...v); col.push(k, k, k); nor.push(u[0] * .4, .9, u[1] * .4); } }
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', pos], ['color', col], ['normal', nor]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), MAX); mesh.count = 0; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), su = new THREE.Vector3(0, 1, 0), t = new THREE.Color(); mesh.setColorAt(0, t.setRGB(1, 1, 1));   // il colore per istanza c'è da subito: se arrivasse col primo ciuffo lo shader si rifarebbe durante la guida
  let ox = 1e9, oz = 1e9; calendario.cambia(() => ox = 1e9);
  return { mesh, get ciuffi() { let n = 0; for (const c of celle.values()) n += c.length; return n; }, update(x, z) {
    if (Math.hypot(x - ox, z - oz) < 6) return; ox = x; oz = z; const L = [];
    for (let i = Math.floor((x - RAGGIO) / C); i <= Math.floor((x + RAGGIO) / C); i++) for (let j = Math.floor((z - RAGGIO) / C); j <= Math.floor((z + RAGGIO) / C); j++) for (const p of celle.get(i + ',' + j) || []) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < RAGGIO) L.push([d, p]); }
    L.sort((a, b) => a[0] - b[0]); const n = Math.min(MAX, L.length);
    for (let i = 0; i < n; i++) { const [d, [X, Z]] = L[i], c = caso(X + 5, Z), k = (.65 + .55 * stagione.rigoglio) * (.09 + .15 * c * c) * Math.min(1, (RAGGIO - d) / 6 + .05); m.compose(new THREE.Vector3(X, H(X, Z) - .01, Z), q.setFromAxisAngle(su, c * 40), new THREE.Vector3(k * 1.2, k * (.8 + .7 * caso(Z, X)), k * 1.2)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, t.setRGB(.13 + .13 * caso(X, Z + 9), .17 + .05 * c, .055).lerp(PAGLIA, stagione.secco * (.35 + .5 * caso(Z, X + 3)))); }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; } };
}
