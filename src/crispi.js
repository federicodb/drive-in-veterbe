// Piazza Francesco Crispi com'è oggi: la pedana al centro con le fioriere, le corsie che le girano attorno, il marciapiede sul muro in testa alla trincea del treno.
// Rilevati: assi delle corsie, attraversamenti e marciapiede (OpenStreetMap, dicembre 2026), muro della trincea e isola (ortofoto 2023), quote del viale e della piazza (terreno).
// STIMATI, dalle foto indicate da chi ci vive: bordo della pedana verso la chiesa, misure e posto delle fioriere e dei paletti.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const PEDANA = [[271.6, 45.7], [276.6, 45.4], [288.6, 45.1], [290.8, 45.6], [292.1, 46.9], [292.5, 48.8], [292.1, 51], [290.7, 52.8], [288.4, 53.7], [284, 53.9], [277.2, 52.6], [272.4, 52.3], [271.9, 52], [271.5, 47.9]];
// fioriere: centro, mezza lunghezza, mezza larghezza, giro, altezza
const VASCHE = [[288.6, 50.4, 1.9, 1.15, .12, .55], [286.4, 47.1, 1.25, .8, 0, .7]];
const FILARE = [[292.7, 25], [292.7, 18], [292.8, 11], [292.8, 4], [292.7, -3.5], [292.6, -11]];      // prugni rossi sul marciapiede della trincea (ortofoto 2023)
const VERITA = [[238.6, 66.4], [233.4, 69], [246.2, 74.6], [241.2, 77.2]];      // via della Verità: i quattro prugni davanti alla porta (foto indicate da chi ci vive, 2026)
const PALETTI = [[291.6, 46.2], [292.2, 47.9], [292.1, 50.6], [291.2, 52.3], [289, 53.4], [286.2, 45.5], [288.9, 45.5]];

/** Prima della segnaletica: larghezze delle corsie, pedana, attraversamenti, alberi. */
export function sistemaCrispi(c) {
  const qui = r => r.n === 'Piazza Francesco Crispi' && r.car, lungo = c.strade.find(r => qui(r) && r.p.length === 3 && Math.abs(r.p[0][0] - 296.8) < .3 && Math.abs(r.p[2][0] - 298.2) < .3);
  if (lungo) { lungo.w = 10.4; lungo.o = .5; }
  const nella = p => p.every(([x, z]) => x > 271 && x < 282.6 && z > 45 && z < 52.6); c.marc = c.marc.filter(p => !nella(p[0])); c.marc.push([PEDANA.map(q => q.slice())]);
  const A = c.arredi; A.strisce ||= []; for (const s of [[283.25, 37.55, -Math.PI / 2, -6, 6, 2], [283.25, 60.15, -Math.PI / 2, -6, 6, 2], [297.6, 47.4, Math.PI, -5, 5, 1.8]]) if (!A.strisce.some(q => Math.hypot(q[0] - s[0], q[1] - s[1]) < 5)) A.strisce.push(s);
  c.alberi = c.alberi.filter(q => !VERITA.some(v => Math.hypot(v[0] - q[0], v[1] - q[1]) < 4)); c.alberi.push(...VERITA.map(q => [...q, 'prugno']), ...FILARE.map(q => [...q, 'prugno'])); (A.bollard ||= []).push(...PALETTI.map(q => [...q, 0]));
  c.chiome = c.chiome.filter(([x, z]) => !(x > 286 && x < 290 && z > 23 && z < 27.5));      // all'angolo della trincea c'è un cespuglio in basso, non un albero
  c.soste = c.soste.filter(([x, z]) => !(x > 270 && x < 294 && z > 28 && z < 64));
  // passaggio pedonale nelle mura, a sinistra della porta per chi guarda dalla piazza (arco in porte.js): dalla via interna alle strisce, senza confine in mezzo
  c.pub.push([[[245.9, 75.2], [251.6, 73.6], [255, 73.2], [255.3, 75.4], [252.2, 75.8], [246.4, 77.4]]]);
  c.confine = c.confine.flatMap(l => { const out = []; let q = [l[0]]; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .4)); let taglio = false; for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; if (x > 245 && x < 256 && Math.abs(z - (75.8 - (x - 248.35) * .27)) < 1.15) taglio = true; } if (taglio) { if (q.length > 1) out.push(q); q = [b]; } else q.push(b); } if (q.length > 1) out.push(q); return out; });
  c.crispi = true;
}

/** Dopo le carreggiate: il terreno sopra la galleria arriva fino al muro, la trincea finisce lì. */
export function chiudiTrincea(c) {
  const g = c.griglia, h = g.h, alt = (x, z) => h[Math.round((z - g.z) / g.p) * g.nx + Math.round((x - g.x) / g.p)], x0 = 270, x1 = 288;
  for (let j = Math.ceil((27.2 - g.z) / g.p); g.z + j * g.p < 32.5; j++) { const z = g.z + j * g.p, a = alt(x0, z), b = alt(x1 + 2, z); for (let i = Math.ceil((x0 - g.x) / g.p); g.x + i * g.p <= x1 + 1; i++) { const x = g.x + i * g.p, k = j * g.nx + i; h[k] = Math.max(h[k], a + (b - a) * (x - x0) / (x1 + 2 - x0)); } }
}

export const suCrispi = (x, z) => x > 284 && x < 291.5 && z > 45 && z < 53 && VASCHE.some(([a, b, l, w]) => Math.abs(x - a) < l + .1 && Math.abs(z - b) < w + .1);

export function creaCrispi({ carta, RAPIER, world, fix, city, pietra }) {
  if (!carta?.crispi) return null; const root = new THREE.Group(), H = carta.heightAt, C = new THREE.Color(), G = [];
  const pezzo = (g, col, x, y, z, a = 0) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); C.set(col); const n = g.attributes.position.count, k = new Float32Array(n * 3), p = g.attributes.position; for (let i = 0; i < n; i++) { const s = 1 - .28 * Math.max(0, Math.min(1, .5 - p.getY(i))) - .1 * Math.abs(Math.sin(p.getX(i) * 7 + p.getZ(i) * 5)); k[i * 3] = C.r * s; k[i * 3 + 1] = C.g * s; k[i * 3 + 2] = C.b * s; } g.setAttribute('color', new THREE.BufferAttribute(k, 3)); g.rotateY(a).translate(x, y, z); G.push(g); };
  const box = (l, h, w, col, x, y, z, a) => pezzo(new THREE.BoxGeometry(l, h, w), col, x, y, z, a); city.vasi ||= [];
  for (const [x, z, l, w, a, h] of VASCHE) { const y = H(x, z) + .1, ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + u * ca + v * sa, z - u * sa + v * ca], t = .035;      // lamiera ossidata, bordo sottile, terra dentro
    for (const s of [-1, 1]) { const [p, q] = P(0, s * w), [m, n] = P(s * l, 0); box(l * 2, h, t, '#6e3a22', p, y + h / 2, q, a); box(t, h, w * 2, '#6e3a22', m, y + h / 2, n, a); }
    box(l * 2 - t, .04, w * 2 - t, '#3b2d22', x, y + h - .1, z, a); const n = Math.max(1, Math.round(l * 2 / 1.25)); for (let i = 0; i < n; i++) { const [p, q] = P(-l + (i + .5) * l * 2 / n, ((i % 2) - .5) * w * .5); city.vasi.push([p, q, y + h - .14]); }
    world.createCollider(RAPIER.ColliderDesc.cuboid(l, h / 2 + .1, w).setTranslation(x, y + h / 2 - .1, z).setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }), fix); }
  // sopra l'imbocco della galleria il piano di pietra unisce il muro frontale al muretto
  { const y = H(280, 28.4) + .02, z0 = 25.5, z1 = 28.1; box(17, .5, z1 - z0, '#8d877a', 280.6, y - .25, (z0 + z1) / 2); world.createCollider(RAPIER.ColliderDesc.cuboid(8.5, .25, (z1 - z0) / 2).setTranslation(280.6, y - .25, (z0 + z1) / 2), fix); }
  // muretto in testa alla trincea (ortofoto 2023), dello stesso peperino degli altri; altezza STIMATA
  { const L = [[272.1, 27.1], [280.4, 27.3], [289.6, 27.4]], P = []; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], n = Math.ceil((b[0] - a[0]) / 2); for (let k = 0; k < n; k++) { const x0 = a[0] + (b[0] - a[0]) * k / n, x1 = a[0] + (b[0] - a[0]) * (k + 1) / n, z = a[1] + (b[1] - a[1]) * (k + .5) / n, y = H((x0 + x1) / 2, 28.4), g = new THREE.BoxGeometry(x1 - x0 + .01, 1.5, .4).toNonIndexed().translate((x0 + x1) / 2, y + .25, z), q = g.attributes.position.count; g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q * 3).fill(.92), 3)); g.setAttribute('g', new THREE.BufferAttribute(new Float32Array(q).fill(y), 1)); P.push(g); world.createCollider(RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, .75, .2).setTranslation((x0 + x1) / 2, y + .25, z), fix); } }
    const w = new THREE.Mesh(mergeGeometries(P), pietra); w.castShadow = w.receiveShadow = true; root.add(w); }
  const m = new THREE.Mesh(mergeGeometries(G), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 })); m.castShadow = m.receiveShadow = true; root.add(m); return { root };
}
