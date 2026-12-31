// Cinta muraria e porte di Viterbo nelle posizioni vere (nodi OSM historic=city_gate), innestate nelle mura e passabili.
// Forme ricavate dalle fotografie: Romana (1653), Fiorentina (1768), Faul (1568), Verità (1728); le altre sono medievali, ad arco semplice.
import * as THREE from 'three';
import { telaio, TR } from './archi.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ROSA = [.62, .30, .19], CALCE = [.80, .74, .62], LAPIDE = [.86, .82, .72], MURO = [1, 1, 1];

// B semilarghezza del corpo, Ht altezza, D semispessore, ops fornici, mura = altezza della cinta accanto
export const PASSO_VERITA = [248.35, 75.8];
const SPEC = [
  [/romana/i, { tipo: 'romana', B: 6.6, D: 1.6, Ht: 14.7, mura: 12, ops: [{ c: 0, a: 2.15, h: 4.9 }] }],
  [/fiorentina/i, { tipo: 'fiorentina', B: 12.4, D: 1.5, Ht: 14, mura: 9.6, ops: [{ c: -8.7, a: 1.8, h: 3.4 }, { c: 0, a: 2.4, h: 5.8 }, { c: 8.7, a: 1.8, h: 3.4 }] }],
  [/verit/i, { tipo: 'verita', B: 3.7, D: 1.15, Ht: 11.6, mura: 11, ops: [{ c: 0, a: 1.75, h: 4.2 }] }],
  [/faul/i, { tipo: 'faul', B: 4.9, D: 1.4, Ht: 9.4, mura: 8.6, ops: [{ c: 0, a: 2.05, h: 4.3 }] }],
  [/pietro/i, { B: 4.2, D: 1.5, Ht: 11.5, mura: 10, ops: [{ c: 0, a: 1.75, h: 3.3 }] }],
  [/carmine|pianoscarano/i, { B: 4, D: 1.3, Ht: 9.6, mura: 8.4, ops: [{ c: 0, a: 1.7, h: 2.6 }] }],
  [/murata|bonaventura/i, { B: 4, D: 1.2, Ht: 9.4, mura: 8.6, ops: [{ c: 0, a: 1.9, h: 3 }] }],
  [/marco/i, { liscia: true, B: 3.4, D: 1.15, Ht: 8.6, mura: 8.6, ops: [{ c: 0, a: 1.5, h: 1.9 }] }],
  [/simeone/i, { B: 3.6, D: 1.15, Ht: 9, mura: 8.6, ops: [{ c: 0, a: 1.6, h: 2.8 }] }],
  [/valle\b/i, { B: 3.6, D: 1.2, Ht: 8.6, mura: 8, ops: [{ c: 0, a: 1.6, h: 2.7 }] }],
  [/leonardo|vallia/i, { B: 3, D: 1.1, Ht: 8.6, mura: 8.4, ops: [{ c: 0, a: 1.3, h: 2.4 }] }],
  [/fiorita/i, { B: 3, D: 1, Ht: 8.6, mura: 8.4, ops: [{ c: 0, a: 1.3, h: 2.2 }] }]
];

function orna(F, g) {
  const { box, ghiera, cornice, sagoma, tornio, colonna, palla, guglia, stemma, disco, anello, merli, muro, q } = F, { B, D, Ht, ops, tipo } = g, o = ops[0];
  if (tipo === 'romana') {
    const p = TR(1.0, 1.05, 1, .92), p2 = TR(1.2, 1.05, 1, .92);
    muro('stone', p, -B, B, -2, 8.6, -D, D, ops); muro('stone', p, -4.4, 4.4, 9.9, 14.1, -1.1, 1.3);
    ghiera(o, .72, D, .16, p2, { bugne: .52, chiave: .5 }); ghiera(o, .5, -D, .08, p2, { k: -1, bugne: .52 });
    for (const s of [-1, 1]) {
      box('stone', Math.min(s * 3.05, s * 6.5), Math.max(s * 3.05, s * 6.5), -2, 1.7, D, D + .95, p); box('stone', Math.min(s * 2.95, s * 6.6), Math.max(s * 2.95, s * 6.6), 1.7, 1.92, D, D + 1.08, p2);
      for (const c of [3.6, 5.95]) colonna(s * c, D + .5, 1.92, 8.6, .38, p2);
      const a = Math.min(s * 4.15, s * 5.4), b = Math.max(s * 4.15, s * 5.4); q('plaster', [a, 2.5, D + .02], [b, 2.5, D + .02], [b, 7.9, D + .02], [a, 7.9, D + .02], [0, 0, 1], ROSA);
      sagoma(s * 4.4, s * 6.3, 9.9, t => 3.1 * (1 - t) ** 2 + .55, -.6, 1, p, 7); palla(s * 5.95, .9, 10.2, .42, p2, { kd: .6 });
      const e = Math.min(s * 2.25, s * 3.55), f = Math.max(s * 2.25, s * 3.55); q('plaster', [e, 10.5, 1.32], [f, 10.5, 1.32], [f, 13.6, 1.32], [e, 13.6, 1.32], [0, 0, 1], ROSA);
      box('stone', Math.min(s * 3.65, s * 4.35), Math.max(s * 3.65, s * 4.35), 9.9, 14.1, 1.3, 1.5, p2); guglia(s * 3.7, .1, 14.7, .36, 2.9, p2); stemma(s * 1.95, 14.75, .25, .85, p2);
    }
    cornice(-B, B, 8.6, 1.3, -D, D + .85, .42, p2); box('stone', -2.05, 2.05, 10.4, 13.7, 1.3, 1.42, p2); q('plaster', [-1.75, 10.7, 1.44], [1.75, 10.7, 1.44], [1.75, 13.4, 1.44], [-1.75, 13.4, 1.44], [0, 0, 1], LAPIDE);
    cornice(-4.4, 4.4, 14.1, .6, -1.1, 1.3, .35, p2);
    box('stone', -.62, .62, 14.7, 16, -.45, .75, p); // santa Rosa in marmo chiaro
    const m = TR(2.6, 1, 1.02, 1.1); tornio(0, .15, 16, [[.42, 0], [.46, .15], [.36, .8], [.29, 1.35], [.34, 1.65], [.12, 1.95], [.1, 2.02], [.17, 2.14], [.17, 2.32], [0, 2.46]], m, { n: 10, kd: .8 }); palla(.3, .42, 17.05, .14, m); box('stone', -.42, -.2, 17.1, 17.3, .1, .5, m);
  } else if (tipo === 'fiorentina') {
    const p = TR(.78, 1, .97, .94), p2 = TR(.9, 1, .97, .94);
    muro('stone', p, -B, B, -2, 10.4, -D, D, ops);
    for (const k of [1, -1]) {
      const z = k * D, bx = (a, b, y0, y1, sp, t) => box('stone', a, b, y0, y1, Math.min(z, z + k * sp), Math.max(z, z + k * sp), t);
      ghiera(o, .6, z, .14, p2, { k, chiave: .7 }); for (const i of [0, 2]) ghiera(ops[i], .45, z, .1, p2, { k, bugne: .5, chiave: .25 }); ghiera({ ...o, r: 0 }, .55, z, .14, p2, { k, bugne: .5 });
      for (const s of [-1, 1]) { for (const [a, b] of [[3.3, 4.2], [4.9, 5.9], [11.2, 12.35]]) { const e = Math.min(s * a, s * b), f = Math.max(s * a, s * b); bx(e - .08, f + .08, -2, 1.1, .42, p2); for (let y = 1.1, j = 0; y < 9.3; y += .56, j++) bx(e, f, y + .02, Math.min(9.3, y + .56) - .02, j % 2 ? .3 : .24, j % 2 ? p2 : p); bx(e - .12, f + .12, 9.3, 9.8, .4, p2); }
        bx(s * 8.7 - 1.6, s * 8.7 + 1.6, 6.8, 8.7, .1, p2); bx(s * 8.7 - 1.3, s * 8.7 + 1.3, 7.05, 8.45, .14, p); F.palla(s * 8.7, z + k * .16, 7.25, .5, p2, { ks: 1.6, kd: .35, ky: .9 }); F.palla(s * 8.7 + .75, z + k * .2, 7.7, .27, p2, { kd: .5 });
        guglia(s * 11.6, k * .6, 13, .3, 2, p2); }
      anello(0, 13.7, k * 1.25, 1.02, 1.28, .14, p2, k); disco('plaster', 0, 13.7, k * 1.3, 1.02, [.42, .52, .55], k);
      for (let h = 0; h < 12; h++) { const a = h / 6 * Math.PI, c = Math.cos(a), s = Math.sin(a); F.q('metal', [c * .74 - s * .04, 13.7 + s * .74 + c * .04, k * 1.32], [c * .94 - s * .04, 13.7 + s * .94 + c * .04, k * 1.32], [c * .94 + s * .04, 13.7 + s * .94 - c * .04, k * 1.32], [c * .74 + s * .04, 13.7 + s * .74 - c * .04, k * 1.32], [0, 0, k], [.04, .05, .06]); }
      for (const [a, l] of [[1.05, .82], [2.6, .55]]) { const c = Math.cos(a), s = Math.sin(a); F.q('metal', [-s * .035, 13.7 + c * .035, k * 1.34], [c * l, 13.7 + s * l, k * 1.34], [c * l, 13.7 + s * l, k * 1.34], [s * .035, 13.7 - c * .035, k * 1.34], [0, 0, k], [.03, .03, .04]); }
    }
    cornice(-B, B, 10.4, 1.5, -D, D, .5, p2); box('stone', -12.1, 12.1, 11.9, 12.9, -.9, .9, p); box('stone', -12.2, 12.2, 12.9, 13.05, -1, 1, p2);
    box('stone', -3.7, 3.7, 11.9, 15.2, -1.2, 1.2, p); cornice(-3.7, 3.7, 15.2, .45, -1.2, 1.2, .28, p2); sagoma(-3.9, 3.9, 15.65, t => 1.5 * Math.sin(Math.acos(Math.min(1, Math.abs(2 * t - 1)))) ** 1.2, -1.2, 1.2, p, 14);
    for (const s of [-1, 1]) { sagoma(s * 3.7, s * 5, 13.05, t => 1.7 * (1 - t) ** 2 + .1, -.6, .6, p, 6); palla(s * 4.75, 0, 13.3, .42, p2); }
    stemma(0, 16.3, .5, 1.05, p2); palla(0, .2, 18, .4, p2, { ky: .7 });
  } else if (tipo === 'verita') {
    const p = TR(.82), p2 = TR(.95), z = D;
    muro('plaster', CALCE, -B, B, -2, Ht, -D, D, ops); merli(-B, B, Ht, D - .55, D, MURO, { l: .95, h: 1.7, coda: true });
    ghiera(o, .95, z, .2, p2, { bugne: .55, chiave: .35 }); // dentro: arco liscio nell'intonaco, senza conci; lunetta di tavole verdi e i due battenti aperti contro gli stipiti (Commons, Sailko; foto indicate da chi ci vive)
    { const V = [.075, .13, .105], n = 14, r = o.a; for (let i = 0; i < n; i++) { const x0 = -r + 2 * r * i / n, x1 = -r + 2 * r * (i + 1) / n, h = x => o.h + Math.sqrt(Math.max(0, r * r - x * x)), t = V.map(v => v * (i % 2 ? .86 : 1)); for (const k of [-1, 1]) F.q('plaster', [x0, o.h - .12, k * .05 - .5], [x1, o.h - .12, k * .05 - .5], [x1, h(x1), k * .05 - .5], [x0, h(x0), k * .05 - .5], [0, 0, k], t); }
      box('plaster', -r, r, o.h - .3, o.h - .1, -.62, -.38, V.map(v => v * .8)); for (const s of [-1, 1]) { const L = r - .12, c = .26, q = (a, e) => [s * (r + .02 + a * c + e * .97), -z - a * .965]; for (let i = 0; i < 6; i++) { const a = L * i / 6, b = L * (i + 1) / 6, t = V.map(v => v * (i % 2 ? .86 : 1)), N = [-s * .965, 0, -c]; for (const [e, m] of [[0, 1], [.07, -1]]) { const A = q(a, e), B = q(b, e); F.q('plaster', [A[0], .04, A[1]], [B[0], .04, B[1]], [B[0], o.h - .2, B[1]], [A[0], o.h - .2, A[1]], N.map(v => v * m), t); } } const A = q(L, 0), B = q(L, .07); F.q('plaster', [A[0], .04, A[1]], [B[0], .04, B[1]], [B[0], o.h - .2, B[1]], [A[0], o.h - .2, A[1]], [0, 0, -1], V);
        const m = q(L / 2, 0); F.solido(Math.min(m[0], m[0] + s * .3), Math.max(m[0], m[0] + s * .3), 0, o.h, -z - L, -z); } }
    for (const s of [-1, 1]) { box('stone', Math.min(s * 2.7, s * 3), Math.max(s * 2.7, s * 3), 0, 7.4, z, z + .12, p); tornio(s * 2.15, z + .2, 9.75, [[.12, 0], [.2, .1], [.1, .3], [.3, .55], [.33, .8], [.14, 1], [.2, 1.12], [0, 1.3]], p2, { n: 8 }); }
    box('stone', -2.9, 2.9, 6.95, 7.4, z, z + .14, p); cornice(-2.95, 2.95, 7.4, .45, z, z, .32, p2); box('stone', -2.1, 2.1, 7.85, 9.45, z, z + .2, p); q('plaster', [-1.7, 8.1, z + .22], [1.7, 8.1, z + .22], [1.7, 9.2, z + .22], [-1.7, 9.2, z + .22], [0, 0, 1], LAPIDE); cornice(-2.2, 2.2, 9.45, .3, z, z + .1, .2, p2);
    // gli stemmi non ci sono più: tolti dopo il crollo del 26 luglio 2026
  } else if (tipo === 'faul') {
    const p = TR(.9), p2 = TR(1.04), z = D;
    muro('stone', p, -B, B, -2, 8, -D, D, ops); ghiera(o, 1, z, .2, p2, { bugne: .55, chiave: .55 }); ghiera(o, .55, -z, .08, p2, { k: -1, bugne: .5 });
    for (const s of [-1, 1]) for (let y = 0, j = 0; y < 7.6; y += .55, j++) { const a = s * 3.45, b = s * (j % 2 ? 4.95 : 4.75); box('stone', Math.min(a, b), Math.max(a, b), y + .02, Math.min(7.7, y + .55) - .02, z, z + (j % 2 ? .34 : .26), j % 2 ? p2 : p); }
    cornice(-B, B, 8, 1, -D, D, .42, p2); sagoma(-B - .3, B + .3, 9, t => 2.1 * (1 - Math.abs(2 * t - 1)), -D * .8, D + .2, p, 2); stemma(0, 9.25, z + .3, .75, p2);
    box('stone', -1.7, 1.7, 6.95, 7.85, z + .2, z + .3, p2); q('plaster', [-1.5, 7.08, z + .32], [1.5, 7.08, z + .32], [1.5, 7.72, z + .32], [-1.5, 7.72, z + .32], [0, 0, 1], LAPIDE);
  } else {
    const p = [1.02, 1.01, .98]; muro('stone', p, -g.Bl, g.Br, -2, Ht, -D, D, ops); for (const k of [1, -1]) if (k > 0 || !o.fill) ghiera(o, .55, k * D, .06, TR(1.08), { k });
    if (g.liscia) return;
    merli(-g.Bl, g.Br, Ht, D - .55, D, p); if (g.Bl > 2.4 && g.Br > 2.4 && !o.fill) stemma(0, o.h + o.a + 1.1, D + .1, .5, TR(1.05));
  }
}

/** Costruisce mura e porte; ritorna l'elenco delle porte e i lotti da accendere per distanza. */
export function buildPorte({ city, mura, ingressi = [], gates, core, H, solidAt, kitCella, col, RAPIER }) {
  const cx = core ? (core.x0 + core.x1) / 2 : 0, cz = core ? (core.z0 + core.z1) / 2 : 0, porte = [];
  for (const { n, x, z } of gates) {
    const s = SPEC.find(q => q[0].test(n))?.[1]; if (!s || porte.some(p => Math.hypot(p.x - x, p.z - z) < 8)) continue;
    // direzione della cinta attorno al nodo, pesata sulla lunghezza dei tratti entro 9 m; il passaggio segue però soprattutto la strada
    let C2 = 0, S2 = 0; for (const w of mura) for (let i = 0; i + 1 < w.length; i++) { const [ax, az] = w[i], dx = w[i + 1][0] - ax, dz = w[i + 1][1] - az, L = Math.hypot(dx, dz); if (L < .3) continue; for (let t = .5; t < L; t++) { const px = ax + dx * t / L, pz = az + dz * t / L, d = Math.hypot(px - x, pz - z); if (d < 9) { const a = 2 * Math.atan2(dz, dx), k = 1 / (3 + d); C2 += Math.cos(a) * k; S2 += Math.sin(a) * k; } } }
    const r = city.nearRoad(x, z, q => q.w > 1.2); let w;
    if (Math.hypot(C2, S2) > .3) { const a = Math.atan2(S2, C2) / 2; w = V(-Math.sin(a), 0, Math.cos(a)); if (r && r.d < 1.5) { const q = V(Math.sin(r.a), 0, Math.cos(r.a)); if (q.dot(w) < 0) q.negate(); if (q.dot(w) > .45) w.lerp(q, .75).normalize(); } } else w = V(Math.sin(r?.a || 0), 0, Math.cos(r?.a || 0));
    if (w.x * (x - cx) + w.z * (z - cz) < 0) w.negate(); const u = V(w.z, 0, -w.x);
    const g = { ...s, n, x, z, w, u, y: H(x, z), Bl: s.B, Br: s.B }, o = s.ops[0];
    if (!s.tipo) for (const [k, sg] of [['Bl', -1], ['Br', 1]]) for (let d = o.a + .4; d < s.B; d += .25) if (solidAt(x + u.x * sg * d, z + u.z * sg * d)) { g[k] = Math.max(o.a + .5, d + .3); break; }
    porte.push(g); }
  // Porta Romana: accanto alla porta le mura non si interrompono, i pedoni passano sotto un arco ribassato (immagine di settembre 2025; luce e altezza ricavate dalla larghezza della porta)
  // Porta della Verità: guardandola da piazza Crispi il passaggio pedonale è alla sua sinistra (chi ci vive, 31-12-2026); il punto è dove la scaletta di OpenStreetMap attraversa le mura. Luce e altezza dell'arco STIMATE
  const archi = [], arco = (tx, tz, g, m) => { let b = null, bd = 4; for (const w of mura) for (let i = 0; i + 1 < w.length; i++) { const [ax, az] = w[i], dx = w[i + 1][0] - ax, dz = w[i + 1][1] - az, L2 = dx * dx + dz * dz; if (L2 < .1) continue; const t = Math.max(0, Math.min(1, ((tx - ax) * dx + (tz - az) * dz) / L2)), x = ax + dx * t, z = az + dz * t, d = Math.hypot(x - tx, z - tz); if (d < bd) { bd = d; const l = Math.sqrt(L2); b = { x, z, u: V(dx / l, 0, dz / l) }; } }
    if (b) { if (b.u.dot(g.u) < 0) b.u.negate(); archi.push({ ...b, w: V(-b.u.z, 0, b.u.x), ...m, g }); } };
  for (const g of porte) if (g.tipo === 'romana') arco(g.x + g.u.x * 9.1, g.z + g.u.z * 9.1, g, { a: 1.5, h: 1.7, r: .6 }); else if (g.tipo === 'verita') arco(...PASSO_VERITA, g, { a: 1.1, h: 1.95, r: .75 });
  // passaggi pedonali senza architettura propria: nodi senza nome fuori dal corpo delle porte e ingressi mappati
  const varchi = [...ingressi, ...gates.filter(g => !g.n && !porte.some(p => Math.hypot(p.x - g.x, p.z - g.z) < p.B)).map(g => [g.x, g.z])].filter(q => !archi.some(a => Math.hypot(a.x - q[0], a.z - q[1]) < 6)); city.varchi = [...varchi, ...archi.map(a => [a.x, a.z])];
  for (const g of porte) { const F = telaio(kitCella(g.x, g.z), g, g.u, g.w, g.y, col, RAPIER); orna(F, g);
    // collisioni: piedritti e architrave
    let cur = -g.Bl; const top = Math.min(g.Ht, 9); for (const o of g.ops) if (!o.fill) { F.solido(cur, o.c - o.a, -2, top, -g.D, g.D); cur = o.c + o.a; F.solido(o.c - o.a, cur, o.h + o.a * .75, top, -g.D, g.D); } F.solido(cur, g.Br, -2, top, -g.D, g.D); }

  // ---- cinta: tratti a quota continua sul terreno, interrotti SOLO dalle porte e dai passaggi mappati
  const alt = (x, z) => { let h = 8.2 + 1.1 * Math.sin(x * .013 + 1) * Math.cos(z * .017); for (const g of porte) { const k = Math.max(0, 1 - Math.hypot(x - g.x, z - g.z) / 34); if (k > 0) h += (g.mura - h) * Math.min(1, k * 1.6); } return h; };
  const taglia = (a, u, L) => { const cut = []; const add = (px, pz, r) => { const t = (px - a[0]) * u.x + (pz - a[1]) * u.z, d = Math.abs((px - a[0]) * -u.z + (pz - a[1]) * u.x); if (d < r && t > -r && t < L + r) { const h = Math.sqrt(r * r - d * d); cut.push([t - h, t + h]); } };
    for (const g of porte) { const b = Math.min(g.Bl, g.Br) - .25; add(g.x, g.z, b); if (g.Bl !== g.Br) { const e = (g.Br - g.Bl) / 2, R = (g.Bl + g.Br) / 2 - .2; add(g.x + g.u.x * e, g.z + g.u.z * e, R); } }
    for (const [x, z] of varchi) add(x, z, 1.2); for (const a of archi) add(a.x, a.z, a.a + .5);
    cut.sort((p, q) => p[0] - q[0]); const out = []; let c = 0; for (const [p, q] of cut) { if (p > c) out.push([c, Math.min(L, p)]); c = Math.max(c, q); } if (c < L) out.push([c, L]); return out.filter(([p, q]) => q - p > .4); };
  const HW = .8, UP = V(0, 1, 0);
  for (const a of archi) { const y = H(a.x, a.z), top = alt(a.x, a.z), v = .94 + .1 * Math.sin(a.x * .05) * Math.cos(a.z * .06), t = [v * 1.13, v * 1.04, v * .89], F = telaio(kitCella(a.x, a.z), a, a.u, a.w, y, col, RAPIER), o = { c: 0, a: a.a, h: a.h, r: a.r }, m = a.a + .62;
    F.muro('stone', t, -m, m, -2, top, -HW, HW, [o]); for (const k of [1, -1]) F.ghiera(o, .5, k * HW, .03, [t[0] * 1.06, t[1] * 1.05, t[2] * 1.04], { k, conci: 15 });
    F.merli(-m, m, top, HW - .55, HW, t, { l: .95, h: 1.5, coda: true });
    F.solido(-m, -a.a, -2, 9, -HW, HW); F.solido(a.a, m, -2, 9, -HW, HW); F.solido(-a.a, a.a, a.h + a.r * .8, 9, -HW, HW); }
  const romana = porte.find(p => p.tipo === 'romana');
  for (const w of mura) for (let i = 0; i + 1 < w.length; i++) { const a = w[i], b = w[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) continue; const u = V((b[0] - a[0]) / L, 0, (b[1] - a[1]) / L), n = V(-u.z, 0, u.x);
    for (const [p, q] of taglia(a, u, L)) { const k = Math.max(1, Math.ceil((q - p) / 6)); for (let j = 0; j < k; j++) { const s0 = p + (q - p) * j / k, s1 = p + (q - p) * (j + 1) / k, l = s1 - s0, X = s => a[0] + u.x * s, Z = s => a[1] + u.z * s, mx = X((s0 + s1) / 2), mz = Z((s0 + s1) / 2);

        const e0 = s0 - (j ? 0 : .1), e1 = s1 + (j < k - 1 ? 0 : .1), g0 = H(X(s0), Z(s0)), g1 = H(X(s1), Z(s1)), t0 = g0 + alt(X(s0), Z(s0)), t1 = g1 + alt(X(s1), Z(s1)), K = kitCella(mx, mz), Pt = (s, y, d) => V(X(s) + n.x * d, y, Z(s) + n.z * d), v = .94 + .1 * Math.sin(mx * .05) * Math.cos(mz * .06), t = [v * 1.13, v * 1.04, v * .89];   // tufo e peperino bruno-miele (Porta Romana, immagine di settembre 2025)
        for (const d of [-1, 1]) K.quad('stone', Pt(e0, g0 - 2, d * HW), Pt(e1, g1 - 2, d * HW), Pt(e1, t1, d * HW), Pt(e0, t0, d * HW), n.clone().multiplyScalar(d), t);
        K.quad('stone', Pt(e0, t0, -HW), Pt(e1, t1, -HW), Pt(e1, t1, HW), Pt(e0, t0, HW), UP, t);
        for (const [s, g, y, sg] of [[e0, g0, t0, -1], [e1, g1, t1, 1]]) if ((sg < 0 && !j) || (sg > 0 && j === k - 1)) K.quad('stone', Pt(s, g - 2, -HW), Pt(s, y, -HW), Pt(s, y, HW), Pt(s, g - 2, HW), u.clone().multiplyScalar(sg), t);
        const out = (n.x * (mx - cx) + n.z * (mz - cz)) > 0 ? 1 : -1, nm = Math.round(l / 1.95); for (let m = 0; m < nm; m++) { const s = s0 + (m + .5) * l / nm, f = (s - s0) / l; const yy = t0 + (t1 - t0) * f, dr = romana ? Math.hypot(X(s) - romana.x, Z(s) - romana.z) : 99;
          if (dr < 42) { if (dr < 13.5) { K.box('stone', Pt(s, yy + .35, out * (HW - .28)), u, n, .5, .48, .28, t); for (const e of [-.34, .34]) K.box('stone', Pt(s + e, yy + 1.0, out * (HW - .28)), u, n, .16, .22, .28, t); } continue; }   // a Porta Romana i merli, a coda di rondine, restano solo accanto alla porta
          K.box('stone', Pt(s, yy + .55, out * (HW - .28)), u, n, .5, .68, .28, t); }
        const c = Pt((s0 + s1) / 2, (g0 + g1) / 2 + 2.6, 0); col(RAPIER.ColliderDesc.cuboid(l / 2, 4.6, HW).setTranslation(c.x, c.y, c.z).setRotation(new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(-u.z, u.x)))); } } }
  return porte;
}
