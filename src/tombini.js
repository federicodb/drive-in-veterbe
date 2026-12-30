// Chiusini e caditoie: fanno parte della strada. Si posano una volta sola, al caricamento, su tutte le vie carrabili: non compaiono mai avvicinandosi.
// Posizioni STIMATE (nessun rilievo aperto): un chiusino ogni 45-90 m nella corsia, una caditoia ogni 35-60 m contro il cordolo.
import * as THREE from 'three';
const caso = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

function disegno() {
  const N = 256, c = document.createElement('canvas'); c.width = N * 2; c.height = N; const g = c.getContext('2d');
  // chiusino tondo: collare di cemento, telaio, coperchio a losanghe. Ghisa consumata, quasi del colore dell'asfalto
  const o = N / 2, tondo = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(o, o, r, 0, 7); g.fill(); };
  const col = g.createRadialGradient(o, o, 84, o, o, 124); col.addColorStop(0, 'rgba(92,90,85,.85)'); col.addColorStop(.7, 'rgba(88,86,82,.6)'); col.addColorStop(1, 'rgba(80,79,76,0)'); tondo(125, col); tondo(86, '#23221f'); tondo(82, '#4a4742'); tondo(76, '#252422'); tondo(73, '#403e39');
  g.save(); g.beginPath(); g.arc(o, o, 70, 0, 7); g.clip(); g.translate(o, o); g.rotate(.785); for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) { g.fillStyle = (i + j) & 1 ? '#54514a' : '#35332f'; g.fillRect(i * 14 + 2, j * 14 + 2, 10, 10); } g.restore();
  // caditoia quadrata a feritoie
  g.save(); g.translate(N, 0); g.fillStyle = 'rgba(88,86,82,.6)'; g.fillRect(28, 28, 200, 200); g.fillStyle = '#45423d'; g.fillRect(42, 42, 172, 172); g.fillStyle = '#121110'; for (let i = 0; i < 7; i++) for (const x of [56, 134]) g.fillRect(x, 56 + i * 21, 66, 11); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
export function creaTombini(city) {
  const H = city.carta.heightAt, C = 400, celle = new Map(), visti = new Map(), root = new THREE.Group(); let n = 0;
  const lontano = (x, z, d) => { const i = Math.floor(x / 12), j = Math.floor(z / 12); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of visti.get((i + a) + ',' + (j + b)) || []) if (Math.hypot(p[0] - x, p[1] - z) < d) return false; const k = i + ',' + j; (visti.get(k) || visti.set(k, []).get(k)).push([x, z]); return true; };
  const posa = (x, z, ux, uz, m, tipo) => {
    if (!lontano(x, z, 9)) return; const k = Math.floor(x / C) + ',' + Math.floor(z / C), c = celle.get(k) || celle.set(k, { p: [], n: [], u: [], i: [] }).get(k), a = c.p.length / 3, e = .5, nx = H(x - e, z) - H(x + e, z), nz = H(x, z - e) - H(x, z + e), l = Math.hypot(nx, 2 * e, nz); n++;
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + (ux * s - uz * t) * m, Z = z + (uz * s + ux * t) * m; c.p.push(X, H(X, Z) + .02, Z); c.n.push(nx / l, 2 * e / l, nz / l); c.u.push((tipo + .5 + s * .49) / 2, .5 + t * .49); } c.i.push(a, a + 3, a + 2, a, a + 2, a + 1); };
  city.roads.forEach((r, q) => {
    if (!r.car || r.kind === 'proposed' || r.kind === 'service' || r.w < 3 || r.ponte >= 0 || r.testa >= 0) return; let s = 0, a = 12 + 50 * caso(q, 1), b = 8 + 35 * caso(q, 2);
    for (let i = 0; i + 1 < r.p.length; i++) { const A = r.p[i], B = r.p[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < .05) continue; const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, su = (t, off) => [A[0] + ux * t - uz * off, A[1] + uz * t + ux * off];
      for (; a < s + L; a += 45 + 45 * caso(q, a)) { const [x, z] = su(a - s, (r.o || 0) + (caso(a, q) - .5) * r.w * .45); if (city.inCorsia(x, z, .5) && !city.solidAt(x, z)) posa(x, z, ux, uz, .46, 0); }
      for (; b < s + L; b += 35 + 25 * caso(q, b)) { const [x, z] = su(b - s, (r.o || 0) + (caso(b, q) < .5 ? -1 : 1) * (r.w / 2 - .42)); if (city.inCorsia(x, z, .25) && !city.inCorsia(x, z, r.w / 2 - .1) && !city.solidAt(x, z)) posa(x, z, ux, uz, .30, 1); } s += L; } });
  const mat = new THREE.MeshStandardMaterial({ map: disegno(), roughness: .62, metalness: .1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  for (const c of celle.values()) { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', c.p, 3], ['normal', c.n, 3], ['uv', c.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(c.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 1; m.matrixAutoUpdate = false; root.add(m); }
  return { root, quanti: n };
}
