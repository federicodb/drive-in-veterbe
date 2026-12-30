// Guardrail e staccionate stradali: SOLO dove risultano da un rilievo o da una fotografia aperta. Nessuno è dedotto dal pendio o dal tipo di strada.
// Verificato: dove stanno. STIMATO: capi esatti dei tratti presi dalle foto (±10 m) e misure del nastro (tipo a doppia onda, colmo a 75 cm, paletti ogni 2 m).
import * as THREE from 'three';
const TRATTI = [
  // Tangenziale Ovest, lato ovest. OpenStreetMap, barrier=guard_rail, vie 940677332 e 940677328
  { via: 'Via Tangenziale Ovest', p: [[-1111, -627], [-1113, -643], [-1116, -659]] }, { via: 'Via Tangenziale Ovest', p: [[-1115, -670], [-1115, -686], [-1114, -702], [-1111, -717]] },
  // Cassia Nord, ai piedi della scarpata dopo il semaforo. Panoramax, 11/4/2025, foto a (-887,-1480)
  { via: 'Via Cassia Nord', p: [[-868, -1467], [-862, -1443]] },
  // Cavalcavia della Circonvallazione sulla Cassia Nord, i due lati. Panoramax, 11/4/2025, foto a (-881,-1442)
  { ponte: [-960, -1333] },
  // Via El Alamain, lato valle: staccionata a croci. Panoramax, 11/4/2025, foto a (-434,4) e (-399,22)
  { via: /El Alamain/, croci: true, p: [[-434, 12], [-399, 30], [-374, 40]] }
];
const ONDA = [[0, .44], [.035, .455], [.075, .49], [.075, .53], [.02, .57], [.02, .62], [.075, .66], [.075, .70], [.035, .735], [0, .75]];   // sporgenza verso strada, altezza
export function creaGuardrail({ city, world, RAPIER, H }) {
  const root = new THREE.Group(), zinco = new THREE.MeshStandardMaterial({ color: 0x9ba1a3, metalness: .55, roughness: .48, side: THREE.DoubleSide }), legno = new THREE.MeshStandardMaterial({ color: 0x6f5b48, roughness: .9 }), fisso = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()), fatti = [], strade = city.roads;
  const q = (x, z, r) => city.quota ? city.quota(x, z, r) : H(x, z);
  /** Asse della via più vicina con quel nome: punto, versore, via. */
  const asse = (x, z, via) => { let b = null, bd = 30; for (const r of strade) { if (via && !(via instanceof RegExp ? via.test(r.n || '') : r.n === via)) continue; for (let i = 1; i < r.p.length; i++) { const [ax, az] = r.p[i - 1], [cx, cz] = r.p[i], L = Math.hypot(cx - ax, cz - az) || 1, ux = (cx - ax) / L, uz = (cz - az) / L, t = Math.max(0, Math.min(L, (x - ax) * ux + (z - az) * uz)), d = Math.hypot(x - ax - ux * t, z - az - uz * t); if (d < bd) { bd = d; b = { x: ax + ux * t, z: az + uz * t, ux, uz, r }; } } } return b; };
  const fitta = (P, passo) => { const o = []; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / passo)); for (let k = i > 1 ? 1 : 0; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
  /** Linea [x, y, z, verso strada x, z] sul ciglio, a filo della carreggiata: mai sopra una corsia. */
  function ciglio(T) {
    let lato = 0; const o = []; for (const [x, z] of fitta(T.p, 2)) { const a = asse(x, z, T.via); if (!a) continue; const nx = -a.uz, nz = a.ux, s = (x - a.x) * nx + (z - a.z) * nz - (a.r.o || 0) >= 0 ? 1 : -1; lato ||= s; const largo = Math.min(a.r.w / 2, 7) + (T.croci ? 1.1 : .55), px = a.x + nx * ((a.r.o || 0) + s * largo), pz = a.z + nz * ((a.r.o || 0) + s * largo);
      if (strade.some(r => r !== a.r && r.car !== false && r.n !== a.r.n && r.w > 3 && r.p.some((e, i) => { if (!i) return false; const c = r.p[i - 1], L = Math.hypot(e[0] - c[0], e[1] - c[1]) || 1, ux = (e[0] - c[0]) / L, uz = (e[1] - c[1]) / L, t = Math.max(0, Math.min(L, (px - c[0]) * ux + (pz - c[1]) * uz)); return Math.hypot(px - c[0] - ux * t, pz - c[1] - uz * t) < r.w / 2 - .3; }))) { o.push(null); continue; }   // uno sbocco: lì il nastro si interrompe
      o.push([px, q(px, pz, a.r), pz, -nx * s, -nz * s]); }
    const L = [[]]; for (const e of o) e ? L.at(-1).push(e) : L.at(-1).length && L.push([]); return L.filter(l => l.length > 2);
  }
  function impalcato(c) { // i due lati lunghi della soletta, mezzo metro dentro il parapetto
    const p = city.carta.ponti.find(p => { let d = false; for (let i = 0, j = p.r.length - 1; i < p.r.length; j = i++) { const a = p.r[i], b = p.r[j]; if (a[1] > c[1] !== b[1] > c[1] && c[0] < (b[0] - a[0]) * (c[1] - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }); if (!p) return []; const xs = p.r.map(e => e[0]), x0 = Math.min(...xs) + 4, x1 = Math.max(...xs) - 4, r = strade.find(r => r.ponte === city.carta.ponti.indexOf(p)), O = [];
    for (const su of [-1, 1]) { const l = []; for (let x = x0; x <= x1; x += 2) { let z = null; for (let i = 0, j = p.r.length - 1; i < p.r.length; j = i++) { const a = p.r[i], b = p.r[j]; if (a[0] > x !== b[0] > x) { const k = (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) + a[1]; if (z === null || (k - z) * su > 0) z = k; } } if (z !== null) l.push([x, z]); }
      O.push(l.map((e, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = (b[1] - a[1]) / L * su, nz = -(b[0] - a[0]) / L * su; const x = e[0] + nx * .5, z = e[1] + nz * .5; return [x, q(x, z, r), z, nx, nz]; })); } return O; }
  function nastro(l) {
    const P = [], I = [], n = ONDA.length, m = l.length; l.forEach((e, i) => { const capo = Math.min(1, Math.min(i, m - 1 - i) / 2), giu = (1 - capo) * .52; for (const [s, h] of ONDA) P.push(e[0] + e[3] * s, e[1] + h - giu, e[2] + e[4] * s); if (i) for (let k = 0; k + 1 < n; k++) { const a = (i - 1) * n + k, b = i * n + k; I.push(a, b, a + 1, b, b + 1, a + 1); } });   // ai capi il nastro scende a terra
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, zinco), pali = new THREE.InstancedMesh(new THREE.BoxGeometry(.055, .95, .10), zinco, Math.max(0, m - 2)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), U = new THREE.Vector3(1, 1, 1);
    for (let i = 1; i < m - 1; i++) { const e = l[i], giu = i === 1 || i === m - 2 ? .26 : 0; pali.setMatrixAt(i - 1, M.compose(new THREE.Vector3(e[0] - e[3] * .055, e[1] + .245 - giu, e[2] - e[4] * .055), Q.setFromAxisAngle(Y, Math.atan2(e[3], e[4])), U)); } pali.computeBoundingSphere(); for (const x of [o, pali]) { x.castShadow = x.receiveShadow = true; root.add(x); } }
  function croci(l) {
    const T = []; const asta = (a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); T.push(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, L, r))); };
    l.forEach((e, i) => { asta([e[0], e[1] - .2, e[2]], [e[0], e[1] + 1.12, e[2]], .055); if (!i) return; const p = l[i - 1]; asta([p[0], p[1] + 1.08, p[2]], [e[0], e[1] + 1.08, e[2]], .05); asta([p[0], p[1] + .12, p[2]], [e[0], e[1] + 1.0, e[2]], .04); asta([p[0], p[1] + 1.0, p[2]], [e[0], e[1] + .12, e[2]], .04); });
    const o = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), legno, T.length); T.forEach((m, i) => o.setMatrixAt(i, m)); o.computeBoundingSphere(); o.castShadow = o.receiveShadow = true; root.add(o); }
  for (const T of TRATTI) for (const l of T.ponte ? impalcato(T.ponte) : ciglio(T)) { if (l.length < 3) continue; T.croci ? croci(l) : nastro(l); let m = 0;
    for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]), y = Math.atan2(b[0] - a[0], b[2] - a[2]); m += L; world.createCollider(RAPIER.ColliderDesc.cuboid(.06, T.croci ? .55 : .40, L / 2).setTranslation((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (T.croci ? .55 : .40), (a[2] + b[2]) / 2).setRotation({ x: 0, y: Math.sin(y / 2), z: 0, w: Math.cos(y / 2) }).setFriction(.25), fisso); }
    fatti.push({ via: T.ponte ? 'cavalcavia' : String(T.via), m: Math.round(m), da: l[0].slice(0, 3).map(Math.round), a: l.at(-1).slice(0, 3).map(Math.round) }); }
  return { root, fatti };
}
