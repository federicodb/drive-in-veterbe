// Attrezzi per architetture vere (porte, facciate monumentali): si lavora in un telaio locale s = lungo il muro, y = quota, d = verso fuori.
// Tutto finisce negli stessi lotti di geometria della città, quindi nessuna chiamata di disegno in più per pezzo.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Peperino liscio lavorato (cornici, colonne, bugne): il materiale dei muri lo riconosce dal colore > 2. */
// Il 2 dice allo shader «pietra liscia»; da 3,9 in su il rosso vorrebbe dire «vernice», quindi le tinte chiare (oltre 1,4) si comprimono di tre volte qui e si riaprono nello shader (textures.js)
const stringi = v => 2 + (v > 1.4 ? Math.min(1.88, 1.4 + (v - 1.4) / 3) : v);
export const TR = (k = 1, r = 1, g = 1, b = 1) => [stringi(k * r), stringi(k * g), stringi(k * b)];

export function telaio(K, c, u, w, y0, col, RAPIER) {
  const P = (s, y, d = 0) => V(c.x + u.x * s + w.x * d, y0 + y, c.z + u.z * s + w.z * d);
  const N = (s, y, d) => V(u.x * s + w.x * d, y, u.z * s + w.z * d).normalize();
  const q = (m, a, b, e, f, n, t) => K.quad(m, P(...a), P(...b), P(...e), P(...f), N(...n), t);
  const box = (m, s0, s1, a, b, d0, d1, t) => {
    q(m, [s0, a, d1], [s1, a, d1], [s1, b, d1], [s0, b, d1], [0, 0, 1], t); q(m, [s0, a, d0], [s1, a, d0], [s1, b, d0], [s0, b, d0], [0, 0, -1], t);
    q(m, [s0, a, d0], [s0, a, d1], [s0, b, d1], [s0, b, d0], [-1, 0, 0], t); q(m, [s1, a, d0], [s1, a, d1], [s1, b, d1], [s1, b, d0], [1, 0, 0], t);
    q(m, [s0, b, d0], [s1, b, d0], [s1, b, d1], [s0, b, d1], [0, 1, 0], t); if (a > .3) q(m, [s0, a, d0], [s1, a, d0], [s1, a, d1], [s0, a, d1], [0, -1, 0], t); };
  /** Muro con aperture {c centro, a semiluce, b base, h imposta, r freccia dell'arco, fill:{m,t,dep}} (con fill l'apertura è cieca). */
  const muro = (m, t, s0, s1, yb, yt, d0, d1, ops = []) => {
    ops = ops.slice().sort((a, b) => a.c - b.c); const scuro = t.map(x => x > 1.9 ? 2 + (x - 2) * .8 : x * .8);
    for (const [d, k] of [[d1, 1], [d0, -1]]) { let cur = s0; const R = (a, b, e, f) => b - a > .01 && f - e > .01 && q(m, [a, e, d], [b, e, d], [b, f, d], [a, f, d], [0, 0, k], t);
      for (const o of ops) { if (k < 0 && o.fill) continue; const b = o.b ?? yb, r = o.r ?? o.a, n = r ? 10 : 1; R(cur, o.c - o.a, yb, yt); R(o.c - o.a, o.c + o.a, yb, b);
        for (let i = 0; i < n; i++) { const [x0, h0, x1, h1] = arco(o, r, i / n, (i + 1) / n); q(m, [x0, h0, d], [x1, h1, d], [x1, yt, d], [x0, yt, d], [0, 0, k], t); } cur = o.c + o.a; }
      R(cur, s1, yb, yt); }
    for (const o of ops) { const b = o.b ?? yb, r = o.r ?? o.a, n = r ? 10 : 1, e = o.fill ? d1 - o.fill.dep : d0;
      for (const k of [-1, 1]) q(m, [o.c + k * o.a, b, d1], [o.c + k * o.a, o.h, d1], [o.c + k * o.a, o.h, e], [o.c + k * o.a, b, e], [-k, 0, 0], scuro);
      if (b > yb) q(m, [o.c - o.a, b, d1], [o.c + o.a, b, d1], [o.c + o.a, b, e], [o.c - o.a, b, e], [0, 1, 0], scuro);
      for (let i = 0; i < n; i++) { const [x0, h0, x1, h1] = arco(o, r, i / n, (i + 1) / n), an = Math.PI * (i + .5) / n; q(m, [x0, h0, d1], [x1, h1, d1], [x1, h1, e], [x0, h0, e], r ? [Math.cos(an), -Math.sin(an), 0] : [0, -1, 0], scuro);
        if (o.fill) q(o.fill.m, [x0, b, e], [x1, b, e], [x1, h1, e], [x0, h0, e], [0, 0, 1], o.fill.t); } }
    q(m, [s0, yt, d0], [s1, yt, d0], [s1, yt, d1], [s0, yt, d1], [0, 1, 0], t); for (const [s, k] of [[s0, -1], [s1, 1]]) q(m, [s, yb, d0], [s, yb, d1], [s, yt, d1], [s, yt, d0], [k, 0, 0], t); };
  const arco = (o, r, f, g) => r ? [o.c - o.a * Math.cos(Math.PI * f), o.h + r * Math.sin(Math.PI * f), o.c - o.a * Math.cos(Math.PI * g), o.h + r * Math.sin(Math.PI * g)] : [o.c - o.a, o.h, o.c + o.a, o.h];
  /** Ghiera a conci attorno a un'apertura, con piedritti bugnati se bugne > 0. k = ±1 lato del muro. */
  const ghiera = (o, larg, d, sp, t, { m = 'stone', k = 1, bugne = 0, conci = 13, chiave = 0 } = {}) => {
    const r = o.r ?? o.a, e = d + k * sp, tin = i => t.map(x => x > 1.9 ? 2 + (x - 2) * (i % 2 ? .9 : 1.06) : x * (i % 2 ? .9 : 1.06));
    if (r) for (let i = 0; i < conci; i++) { const a0 = Math.PI * i / conci, a1 = Math.PI * (i + 1) / conci, L = larg * (i % 2 ? 1 : .9), c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), p = (c, s, g) => [o.c - (o.a + g) * c, o.h + (r + g) * s], tt = tin(i);
      const A = p(c0, s0, 0), B = p(c1, s1, 0), C = p(c1, s1, L), D = p(c0, s0, L), am = (a0 + a1) / 2;
      q(m, [...A, e], [...B, e], [...C, e], [...D, e], [0, 0, k], tt); q(m, [...D, d], [...C, d], [...C, e], [...D, e], [-Math.cos(am), Math.sin(am), 0], tt); q(m, [...A, d], [...B, d], [...B, e], [...A, e], [Math.cos(am), -Math.sin(am), 0], tt); }
    if (chiave) box(m, o.c - larg * .32, o.c + larg * .32, o.h + r - .05, o.h + r + larg + chiave, Math.min(d, e + k * .12), Math.max(d, e + k * .12), t);
    if (bugne) { const y0b = o.b ?? 0; let j = 0; for (let y = y0b; y < o.h - .05; y += bugne, j++) for (const s of [-1, 1]) { const L = larg * (j % 2 ? 1.12 : .82), a = o.c + s * o.a, b = a + s * L; box(m, Math.min(a, b), Math.max(a, b), y + .015, Math.min(o.h, y + bugne) - .015, Math.min(d, e), Math.max(d, e), tin(j)); } } };
  /** Cornice modanata: tre fasce sempre più sporgenti, avvolte sui due lati se d0 < 0. */
  const cornice = (s0, s1, y, h, d0, d1, sp, t, m = 'stone') => { for (const [a, b, k] of [[0, .4, .35], [.4, .72, .7], [.72, 1, 1]]) box(m, s0 - sp * k, s1 + sp * k, y + h * a, y + h * b, d0 < 0 ? d0 - sp * k : d0, d1 + sp * k, t); };
  /** Profilo chiuso in alto da f(t), t 0..1 (timpani, volute). */
  const sagoma = (s0, s1, y, f, d0, d1, t, n = 10, m = 'stone') => { for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, ha = y + f(i / n), hb = y + f((i + 1) / n);
    for (const [d, k] of [[d1, 1], [d0, -1]]) if (ha - y > .001) q(m, [a, y, d], [b, y, d], [b, hb, d], [a, ha, d], [0, 0, k], t); else q(m, [b, y, d], [b, hb, d], [a, ha, d], [a, ha, d], [0, 0, k], t);
    q(m, [a, ha, d0], [b, hb, d0], [b, hb, d1], [a, ha, d1], [ha - hb, Math.abs(b - a), 0], t); } };
  /** Solido di rotazione: prof = [[raggio, quota], …]; ks/kd schiacciano lungo s e d. */
  const tornio = (s, d, y, prof, t, { m = 'stone', n = 10, ks = 1, kd = 1 } = {}) => { for (let j = 0; j + 1 < prof.length; j++) { const [r0, h0] = prof[j], [r1, h1] = prof[j + 1]; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, am = (a + b) / 2, p = (r, h, g) => [s + r * ks * Math.cos(g), y + h, d + r * kd * Math.sin(g)], nn = [Math.cos(am) * (h1 - h0 || .001), r0 - r1, Math.sin(am) * (h1 - h0 || .001)];
    if (r0 < .001) q(m, p(r1, h1, a), p(r1, h1, b), p(0, h0, a), p(0, h0, a), nn, t); else if (r1 < .001) q(m, p(r0, h0, a), p(r0, h0, b), p(0, h1, a), p(0, h1, a), nn, t); else q(m, p(r0, h0, a), p(r0, h0, b), p(r1, h1, b), p(r1, h1, a), nn, t); } } };
  const colonna = (s, d, y0c, y1, r, t, m = 'stone') => { const h = y1 - y0c; box(m, s - r * 1.35, s + r * 1.35, y0c, y0c + r * .5, d - r * 1.35, d + r * 1.35, t); tornio(s, d, y0c, [[r * 1.22, r * .5], [r * 1.22, r * .8], [r, r], [r * 1.02, h * .4], [r * .86, h - r * 1.3], [r * 1.12, h - r * .8], [r * 1.25, h - r * .5]], t, { m, n: 12 }); box(m, s - r * 1.35, s + r * 1.35, y1 - r * .5, y1, d - r * 1.35, d + r * 1.35, t); };
  const palla = (s, d, y, r, t, o = {}) => tornio(s, d, y, [0, 1, 2, 3, 4, 5].map(i => [r * Math.sin(Math.PI * i / 5) + (i % 5 ? 0 : 0), r * (o.ky || 1) * (1 - Math.cos(Math.PI * i / 5))]), t, { n: 8, ...o });
  const guglia = (s, d, y, b, h, t) => { box('stone', s - b * 1.25, s + b * 1.25, y, y + b * 1.6, d - b * 1.25, d + b * 1.25, t); const a = y + b * 1.6, g = b * .22; for (const [x0, z0, x1, z1, n] of [[-1, 1, 1, 1, [0, .1, 1]], [-1, -1, 1, -1, [0, .1, -1]], [1, -1, 1, 1, [1, .1, 0]], [-1, -1, -1, 1, [-1, .1, 0]]]) q('stone', [s + x0 * b, a, d + z0 * b], [s + x1 * b, a, d + z1 * b], [s + x1 * g, a + h, d + z1 * g], [s + x0 * g, a + h, d + z0 * g], n, t); palla(s, d, a + h - .05, g * 1.5, t); };
  /** Stemma: scudo bombato con cartiglio e corona. */
  const stemma = (s, y, d, k, t, sg = 1) => { palla(s, d + sg * .02, y, k * .62, t, { kd: .32, ky: 1.25 }); palla(s, d + sg * .16, y + k * .3, k * .4, t, { kd: .3, ky: 1.2 }); box('stone', s - k * .42, s + k * .42, y + k * 1.5, y + k * 1.72, d - .06, d + .2, t); for (const e of [-1, 1]) palla(s + e * k * .62, d, y + k * .9, k * .22, t, { kd: .5 }); };
  const disco = (m, s, y, d, r, t, k = 1, n = 20) => { for (let i = 0; i < n; i += 2) { const p = j => [s + r * Math.cos(j / n * 6.2832), y + r * Math.sin(j / n * 6.2832), d]; q(m, [s, y, d], p(i), p(i + 1), p(i + 2), [0, 0, k], t); } };
  const anello = (s, y, d, r0, r1, sp, t, k = 1, n = 20, m = 'stone') => { for (let i = 0; i < n; i++) { const p = (j, r, e) => [s + r * Math.cos(j / n * 6.2832), y + r * Math.sin(j / n * 6.2832), e], g = (i + .5) / n * 6.2832, e = d + k * sp; q(m, p(i, r0, e), p(i + 1, r0, e), p(i + 1, r1, e), p(i, r1, e), [0, 0, k], t); q(m, p(i, r1, d), p(i + 1, r1, d), p(i + 1, r1, e), p(i, r1, e), [Math.cos(g), Math.sin(g), 0], t); q(m, p(i, r0, d), p(i + 1, r0, d), p(i + 1, r0, e), p(i, r0, e), [-Math.cos(g), -Math.sin(g), 0], t); } };
  const merli = (s0, s1, y, d0, d1, t, { l = 1, h = 1.25, coda = false, m = 'stone' } = {}) => { const L = s1 - s0, n = Math.max(1, Math.round((L + .8) / (l + .85))), p = (L - l) / Math.max(1, n - 1); for (let i = 0; i < n; i++) { const a = s0 + (n > 1 ? i * p : (L - l) / 2); box(m, a, a + l, y, y + h * (coda ? .7 : 1), d0, d1, t); if (coda) for (const e of [0, 1]) sagoma(a + e * l / 2, a + (e + 1) * l / 2, y + h * .7, x => h * .42 * (e ? x : 1 - x), d0, d1, t, 1, m); } };
  const solido = (s0, s1, a, b, d0, d1) => { if (!col) return; const p = P((s0 + s1) / 2, (a + b) / 2, (d0 + d1) / 2); col(RAPIER.ColliderDesc.cuboid((s1 - s0) / 2, (b - a) / 2, (d1 - d0) / 2).setTranslation(p.x, p.y, p.z).setRotation(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(-u.z, u.x)))); };
  return { P, q, box, muro, ghiera, cornice, sagoma, tornio, colonna, palla, guglia, stemma, disco, anello, merli, solido };
}
