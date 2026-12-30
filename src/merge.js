// Unione di oggetti statici: da migliaia di mesh a poche per cella e materiale. I materiali semplici che differiscono
// solo per colore diventano uno solo con colore per vertice. Per ogni cella c'è anche una versione a scatole (fase 05, LOD lontano).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gemello } from './render/ombre.js';

/** Visibilità condivisa (vista.js): i lotti nascosti dietro le case non si disegnano. q = quanto lontano arriva il dettaglio (1 pieno; meno quando il dispositivo fatica). */
export const VISTA = { v: null, q: 1 };
const siVede = (b, d) => { const v = VISTA.v; if (!v || d < 30) return true; const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2; return v.alto(x, z) || v.alto(b.min.x, b.min.z) || v.alto(b.max.x, b.max.z) || v.alto(b.min.x, b.max.z) || v.alto(b.max.x, b.min.z); };

export function mergeStatic(root, { cell = 96, near = 150, far = 1e9, skip = () => false } = {}) {
  root.updateMatrixWorld(true);
  const cells = new Map(), plain = new Map(), inv = root.matrixWorld.clone().invert(), M = new THREE.Matrix4(), c = new THREE.Vector3(), via = [];
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || skip(o) || Array.isArray(o.material)) return;
    let g = o.geometry; g.computeBoundingBox(); M.multiplyMatrices(inv, o.matrixWorld); g.boundingBox.getCenter(c).applyMatrix4(M);
    const id = Math.floor(c.x / cell) + ',' + Math.floor(c.z / cell), m = o.material; let C = cells.get(id); if (!C) cells.set(id, C = { b: new Map(), lo: [] });
    const simple = m.type === 'MeshStandardMaterial' && !m.map && !m.bumpMap && !m.transparent && m.emissive.getHex() === 0 && !m.vertexColors; let mat = m;
    if (simple) { const k = [Math.round(m.roughness * 5), Math.round(m.metalness * 4), m.side].join(); mat = plain.get(k); if (!mat) { mat = m.clone(); mat.color.set(0xffffff); mat.vertexColors = true; plain.set(k, mat); } }
    const key = mat.uuid + (o.castShadow ? 1 : 0); let B = C.b.get(key); if (!B) C.b.set(key, B = { mat, cast: o.castShadow, rec: o.receiveShadow, g: [] });
    const paint = (q, col) => { const n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
    const q = g.index ? g.toNonIndexed() : g.clone(); for (const k in q.attributes) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    if (M.determinant() < 0) { const p = q.attributes; for (const k in p) { const a = p[k], s = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let e = 0; e < s; e++) { const t = a.array[(i + 1) * s + e]; a.array[(i + 1) * s + e] = a.array[(i + 2) * s + e]; a.array[(i + 2) * s + e] = t; } } }
    if (simple) paint(q, m.color); B.g.push(q.applyMatrix4(M));
    if (!m.transparent) { const s = g.boundingBox.getSize(new THREE.Vector3()), k = g.boundingBox.getCenter(new THREE.Vector3()); if (Math.max(s.x, s.y, s.z) > .5) C.lo.push(paint(new THREE.BoxGeometry(Math.max(.02, s.x), Math.max(.02, s.y), Math.max(.02, s.z)).toNonIndexed().translate(k.x, k.y, k.z).applyMatrix4(M), m.map ? new THREE.Color(.42, .39, .34) : m.color)); }
    via.push(o);
  });
  const list = [], loMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
  via.forEach(o => o.removeFromParent());
  for (const C of cells.values()) {
    const hi = new THREE.Group(), box = new THREE.Box3();
    for (const B of C.b.values()) { const g = mergeGeometries(B.g); B.g.forEach(x => x.dispose()); const o = new THREE.Mesh(g, B.mat); o.castShadow = B.cast; o.receiveShadow = B.rec; o.matrixAutoUpdate = false; g.computeBoundingBox(); box.union(g.boundingBox); hi.add(o); }
    let lo = null; if (C.lo.length) { lo = new THREE.Mesh(mergeGeometries(C.lo), loMat); lo.castShadow = lo.receiveShadow = true; lo.visible = false; root.add(lo); }
    root.add(hi); list.push({ hi, lo, box, S: lo ? gemello(lo, root) : null });
  }
  const p = new THREE.Vector3();
  return { root, celle: list.length, update(x, z, alta = true) { for (const c of list) { const d = Math.hypot(Math.max(c.box.min.x - x, 0, x - c.box.max.x), Math.max(c.box.min.z - z, 0, z - c.box.max.z)); const s = d < far && siVede(c.box, d); c.hi.visible = s && alta && d < near * VISTA.q; if (c.lo) { c.lo.visible = s && !c.hi.visible; c.S.S.visible = d < 200; c.S.nascosto(!s); } } } };
}
