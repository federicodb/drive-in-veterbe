// Segnaletica verticale: forme, colori e misure «normali» del Regolamento del Codice della Strada (artt. 77-136, figure II), disegnate qui, senza immagini esterne.
// Ogni segnale ha la faccia dipinta, il retro grigio con le due staffe e il palo zincato; il bordo inferiore sta a 2,20 m, come sui marciapiedi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const ROSSO = '#b3151b', BLU = '#0b4a9e', BIANCO = '#f1f2ef', N = 256;

const via = (c, p, f, chiudi = true) => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0] * N, q[1] * N)); if (chiudi) c.closePath(); c.fillStyle = f; c.fill(); };
const ottagono = r => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return [.5 + Math.cos(a) * r, .5 + Math.sin(a) * r]; });
const cerchio = (r, n = 32) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [.5 + Math.cos(a) * r, .5 + Math.sin(a) * r]; });
const quadro = r => [[.5 - r, .5 - r], [.5 + r, .5 - r], [.5 + r, .5 + r], [.5 - r, .5 + r]];
/** triangolo con la punta in basso, spigoli arrotondati */
const punta = (r, k = .1) => { const V = [[.5 - r, .5 - r * .577], [.5 + r, .5 - r * .577], [.5, .5 + r * 1.155]], o = []; V.forEach((v, i) => { const a = V[(i + 2) % 3], b = V[(i + 1) % 3], m = (p, t) => [v[0] + (p[0] - v[0]) * t, v[1] + (p[1] - v[1]) * t], A = m(a, k), B = m(b, k); for (let j = 0; j <= 4; j++) { const t = j / 4, u = 1 - t; o.push([u * u * A[0] + 2 * u * t * v[0] + t * t * B[0], u * u * A[1] + 2 * u * t * v[1] + t * t * B[1]]); } }); return o; };

// nome: [contorno, lato in metri del riquadro, disegno]
const SEGNI = {
  stop: [ottagono(.49), .92, c => { via(c, ottagono(.49), BIANCO); via(c, ottagono(.455), ROSSO); c.fillStyle = BIANCO; c.font = `bold ${N * .33}px "Arial Narrow",Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOP', N / 2, N * .515, N * .78); }],
  give_way: [punta(.49), .92, c => { via(c, punta(.49), ROSSO); via(c, punta(.35, .08), BIANCO); }],
  senso_vietato: [cerchio(.49), .61, c => { via(c, cerchio(.49), BIANCO); via(c, cerchio(.465), ROSSO); via(c, [[.14, .41], [.86, .41], [.86, .59], [.14, .59]], BIANCO); }],
  senso_unico: [quadro(.49), .61, c => { via(c, quadro(.49), BIANCO); via(c, quadro(.465), BLU); via(c, [[.5, .1], [.76, .42], [.59, .42], [.59, .9], [.41, .9], [.41, .42], [.24, .42]], BIANCO); }],
  attraversamento: [quadro(.49), .61, c => { via(c, quadro(.49), BIANCO); via(c, quadro(.465), BLU); via(c, [[.5, .09], [.92, .86], [.08, .86]], BIANCO); const n = '#111'; c.strokeStyle = n; c.lineCap = c.lineJoin = 'round';
    const l = (w, ...p) => { c.lineWidth = w * N; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0] * N, q[1] * N)); c.stroke(); }; c.fillStyle = n; c.beginPath(); c.arc(.51 * N, .315 * N, .036 * N, 0, 7); c.fill();
    l(.075, [.505, .41], [.49, .55]); l(.042, [.49, .56], [.56, .65], [.59, .765]); l(.042, [.485, .56], [.45, .67], [.39, .76]); l(.03, [.51, .40], [.58, .47], [.625, .52]); l(.03, [.50, .40], [.43, .47], [.40, .53]);
    for (let i = 0; i < 6; i++) via(c, [[.17 + i * .118, .785], [.235 + i * .118, .785], [.225 + i * .122, .84], [.15 + i * .122, .84]], n); }],
  bus_stop: [quadro(.49), .61, c => { via(c, quadro(.49), BIANCO); via(c, quadro(.465), BLU); via(c, [[.18, .22], [.82, .22], [.82, .72], [.18, .72]], BIANCO); via(c, [[.23, .28], [.77, .28], [.77, .5], [.23, .5]], BLU); c.fillStyle = BIANCO; for (const x of [.3, .7]) { c.beginPath(); c.arc(x * N, .74 * N, .06 * N, 0, 7); c.fill(); } c.fillStyle = BLU; for (const x of [.3, .7]) { c.beginPath(); c.arc(x * N, .6 * N, .035 * N, 0, 7); c.fill(); } c.fillStyle = BIANCO; c.font = `bold ${N * .1}px Arial,sans-serif`; c.textAlign = 'center'; c.fillText('FERMATA', N / 2, N * .915); }]
};
const NOMI = Object.keys(SEGNI), COL = 3, RIG = Math.ceil(NOMI.length / COL);

export function materialeCartelli(anis = 4) {
  const cv = document.createElement('canvas'); cv.width = COL * N; cv.height = RIG * N; const c = cv.getContext('2d'); c.fillStyle = '#8b9095'; c.fillRect(0, 0, cv.width, cv.height);
  NOMI.forEach((n, i) => { c.save(); c.translate(i % COL * N, (i / COL | 0) * N); SEGNI[n][2](c); c.restore(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anis;
  // pellicola rifrangente: rende un po' della luce che riceve verso chi guarda, quindi resta leggibile in controluce
  return new THREE.MeshStandardMaterial({ map: t, roughness: .42, metalness: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .06 });
}
const colore = (g, h) => { const k = new THREE.Color(h), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };

/** { faccia, sostegno }: la faccia guarda verso +z e usa materialeCartelli; il sostegno (palo, retro, spessore, staffe) ha i colori nei vertici. */
export function geometriaCartello(nome) {
  const [P, L] = SEGNI[nome], i = NOMI.indexOf(nome), ys = P.map(p => (.5 - p[1]) * L), base = 2.2 - Math.min(...ys), z = .045, s = .012, V = P.map(([x, y]) => new THREE.Vector2((x - .5) * L, (.5 - y) * L)), sh = new THREE.Shape(V);
  const f = new THREE.ShapeGeometry(sh), p = f.attributes.position, u = f.attributes.uv; for (let k = 0; k < p.count; k++) { u.setXY(k, (i % COL + p.getX(k) / L + .5) / COL, 1 - ((i / COL | 0) + .5 - p.getY(k) / L) / RIG); } f.translate(0, base, z + s);
  const g = '#7d8287', dietro = new THREE.ShapeGeometry(sh).rotateY(Math.PI).translate(0, base, z), bordo = new THREE.BufferGeometry(), B = [], NB = [];
  for (let k = 0; k < V.length; k++) { const a = V[k], b = V[(k + 1) % V.length], q = [[a.x, a.y, 0], [b.x, b.y, 0], [b.x, b.y, s], [a.x, a.y, s]], n = new THREE.Vector2(a.x + b.x, a.y + b.y).normalize(), o = (b.x - a.x) * -n.y + (b.y - a.y) * n.x > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const e of o) { B.push(q[e][0], q[e][1] + base, q[e][2] + z); NB.push(n.x, n.y, 0); } }
  bordo.setAttribute('position', new THREE.Float32BufferAttribute(B, 3)); bordo.setAttribute('normal', new THREE.Float32BufferAttribute(NB, 3));
  const h = 2.2 + (Math.max(...ys) - Math.min(...ys)) - .04, palo = new THREE.CylinderGeometry(.03, .03, h, 10).translate(0, h / 2, 0), tappo = new THREE.CylinderGeometry(.033, .033, .02, 10).translate(0, h, 0), staffa = y => new THREE.BoxGeometry(.13, .035, .05).translate(0, y, .02);
  return { faccia: f, sostegno: mergeGeometries([colore(palo, '#9aa0a5'), colore(tappo, '#2b2d30'), colore(dietro, g), colore(bordo, g), colore(staffa(base + .14), '#83898e'), colore(staffa(base - .14), '#83898e')]) };
}
export const CARTELLI = NOMI;
