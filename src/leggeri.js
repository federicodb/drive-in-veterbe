// Manufatti leggeri: chioschi, edicole, dehors dei bar, tettoie e baracche. Pianta, posizione e altezza sono della carta regionale, che li dichiara precari (tools/carta/leggeri.py);
// il genere e l'aspetto (tinte, teli, tavolini) sono STIMATI. Niente marchi né nomi: quelli veri li mette storefronts.js quando OpenStreetMap li conosce.
import * as THREE from 'three';
import { H } from './city.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SU = V(0, 1, 0), GIU = V(0, -1, 0);
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// Tinta + 4: pannello verniciato o telo, liscio. Tinta + 8: lamiera grecata. Li legge wallMaterial, così non servono altri materiali né altre chiamate di disegno.
const liscia = t => [t[0] + 4, t[1], t[2]], grecata = t => [t[0] + 8, t[1], t[2]];
const CHIOSCO = ['#2f4a3a', '#3b4a45', '#54595b', '#6b2f2a', '#8a8d88', '#33424f'].map(lin), TELO = ['#e9e4d6', '#efece4', '#ded3bb', '#d9d6cd'].map(lin), TENDA = ['#e4dcc6', '#3f5a45', '#7a3a32', '#d8d4c8'].map(lin);
const LAMIERA = ['#8f9492', '#7d8583', '#5f7060', '#a39b86', '#8a6f5a', '#9aa0a0'].map(lin), PANNELLO = ['#cfcabd', '#b9b8b0', '#d6d0c0', '#a9a698'].map(lin), LEGNO = ['#6f5138', '#7f6449', '#5b4636'].map(lin);
const ALLU = [.42, .43, .43], FERRO = [.07, .075, .08], RIVISTE = ['#c8352f', '#e6e2d8', '#2f6aa8', '#e2b53a', '#1f2a33', '#d9738c', '#4f8f5a', '#f0efe9', '#b5532c'].map(lin);

/** Che cos'è un volume secondo i bit alti della carta: null se è una casa vera. */
export const genere = f => f & 16 ? (f & 128 ? 'tettoia' : ['baracca', 'edicola', 'dehors', 'chiosco'][f >> 5 & 3]) : null;
/** Sotto si passa e ci si vede attraverso. */
export const aperto = b => b.leggero === 'dehors' || b.leggero === 'tettoia';
/** Valore per il campo building: la vista (vista.js) non deve nascondere ciò che sta dietro un dehors. */
export const tipoOsm = g => ({ dehors: 'canopy', tettoia: 'roof', baracca: 'shed' })[g] || 'kiosk';

/**
 * Costruisce il manufatto. K attrezzi di city.js; fine: versione da vicino; solido(a,b,c,d): faccia che ferma chi ci va contro (solo versione lontana, che porta le collisioni);
 * lato(p,q) → {via, y0, cieco} dice se il lato è sepolto o attaccato a una casa; libero(x,z): lì davanti c'è suolo pubblico; tris: triangoli della pianta.
 */
export function leggero(b, { K, R, fine, solido = () => {}, lato, libero, tris, dentro }) {
  const M = fine ? 'plaster' : 'far', pick = a => a[Math.floor(R() * a.length)], o = b.o, n = o.length, t0 = b.topY;
  const S = o.map((p, i) => { const q = o[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-6; return { p, q, l, u: V((q[0] - p[0]) / l, 0, (q[1] - p[1]) / l), n: V((q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l) }; });
  // pianta allargata di d: gronde e fasce
  const largo = d => o.map((p, i) => { const a = S[(i + n - 1) % n].n, c = S[i].n, k = d / Math.max(.5, 1 + a.dot(c)); return [p[0] + (a.x + c.x) * k, p[1] + (a.z + c.z) * k]; });
  const at = (s, d, y, f = 0) => V(s.p[0] + s.u.x * d + s.n.x * f, y, s.p[1] + s.u.z * d + s.n.z * f), gh = (s, d, f = 0) => H(s.p[0] + s.u.x * d + s.n.x * f, s.p[1] + s.u.z * d + s.n.z * f);
  const Q = (s, d0, d1, a, c, f, t, m = M) => K.quad(m, at(s, d0, a, f), at(s, d1, a, f), at(s, d1, c, f), at(s, d0, c, f), s.n, t);
  const due = (a, c, d, e, nn, t, t2 = t) => { K.quad(M, a, c, d, e, nn, t); K.quad(M, a, c, d, e, nn.clone().negate(), t2); };
  const asta = (x, y0, y1, z, r, t = ALLU) => fine ? K.box('metal', V(x, (y0 + y1) / 2, z), V(1, 0, 0), V(0, 0, 1), r, (y1 - y0) / 2, r, t) : K.box(M, V(x, (y0 + y1) / 2, z), V(1, 0, 0), V(0, 0, 1), r, (y1 - y0) / 2, r, liscia(t));
  const ferma = (x, z, r, y0, y1) => { const c = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([i, j]) => [x + i, z + j]); c.forEach((p, i) => { const q = c[(i + 1) % 4]; solido([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]); }); solido(...c.map(p => [p[0], y1, p[1]])); };
  const fronteDi = () => S.filter(s => !lato(s.p, s.q).cieco).map(s => [s.l * (libero(s.p[0] + s.u.x * s.l / 2 + s.n.x * 1.8, s.p[1] + s.u.z * s.l / 2 + s.n.z * 1.8) ? 2 : 1), s]).sort((a, c) => c[0] - a[0])[0]?.[1];
  const piastra = (d, y, h, t, sotto) => { // tetto piano sporgente con la sua fascia
    const L = largo(d), T = tris(L); for (const [a, c, e] of T) { K.quad(M, V(a[0], y, a[1]), V(c[0], y, c[1]), V(e[0], y, e[1]), V(e[0], y, e[1]), SU, liscia([.20, .20, .19])); K.quad(M, V(a[0], y - h, a[1]), V(c[0], y - h, c[1]), V(e[0], y - h, e[1]), V(e[0], y - h, e[1]), GIU, sotto || t); solido([a[0], y, a[1]], [c[0], y, c[1]], [e[0], y, e[1]], [e[0], y, e[1]]); }
    L.forEach((p, i) => { const q = L[(i + 1) % n]; if (S[i].l > .05) K.quad(M, V(p[0], y - h, p[1]), V(q[0], y - h, q[1]), V(q[0], y, q[1]), V(p[0], y, p[1]), S[i].n, t); }); };
  const muri = y1 => { for (const s of S) { const { via } = lato(s.p, s.q); if (via) continue; const a = b.gMin - 1; solido([s.p[0], a, s.p[1]], [s.q[0], a, s.q[1]], [s.q[0], y1, s.q[1]], [s.p[0], y1, s.p[1]]); } };

  if (b.leggero === 'tettoia') {
    piastra(.1, t0, .4, liscia([.62, .62, .60]), liscia([.42, .42, .41]));
    for (const s of S) { const k = Math.max(1, Math.round(s.l / 6)); if (s.l > 1.5) for (let i = 0; i < k; i++) { const p = at(s, s.l * i / k + .2, 0, -.3), g = H(p.x, p.z); asta(p.x, g - .3, t0 - .4, p.z, .08); ferma(p.x, p.z, .1, g - .3, t0 - .4); } }
    return;
  }

  if (b.leggero === 'dehors') {
    const telo = pick(TELO), chiaro = liscia(telo), ombra = liscia(telo.map(x => x * .62)), fr = fronteDi(), passo = 1.3, legno = pick(LEGNO), grande = b.A >= 22, alto = 1.25;
    // paravento a vetri su telaio, con un varco sul lato libero: ci si entra davvero
    for (const s of S) { if (s.l < .5) continue; const buco = s === fr && s.l > 2.2 ? [s.l / 2 - passo / 2, s.l / 2 + passo / 2] : null, k = Math.max(1, Math.round(s.l / 1.5));
      for (const [d0, d1] of buco ? [[0, buco[0]], [buco[1], s.l]] : [[0, s.l]]) { if (d1 - d0 < .15) continue; const m = Math.max(1, Math.round((d1 - d0) / 1.5)), w = (d1 - d0) / m;
        for (let i = 0; i < m; i++) { const a = d0 + i * w, c = a + w, ga = gh(s, a), gc = gh(s, c), pn = (y0, y1, t, mat = M, f = 0) => { for (const v of [1, -1]) K.quad(mat, at(s, a, ga + y0, f), at(s, c, gc + y0, f), at(s, c, gc + y1, f), at(s, a, ga + y1, f), s.n.clone().multiplyScalar(v), t); };
          pn(.04, b.vaso ? .5 : .42, liscia(b.vaso ? [.24, .11, .06] : legno)); if (b.vaso) continue; if (fine) { K.quad('vetro', at(s, a, ga + .42), at(s, c, gc + .42), at(s, c, gc + alto - .03), at(s, a, ga + alto - .03), s.n, [1, 1, 1]); } pn(alto - .05, alto, liscia(ALLU));
          for (const [d, g] of i === m - 1 ? [[a, ga], [c, gc]] : [[a, ga]]) { const p = at(s, d, 0); asta(p.x, g - .1, g + alto, p.z, .022); }
          const P = at(s, a, 0), E = at(s, c, 0); solido([P.x, ga - .3, P.z], [E.x, gc - .3, E.z], [E.x, gc + alto, E.z], [P.x, ga + alto, P.z]); } } }
    const tavolo = (x, z) => { const g = H(x, z); if (!fine) { ferma(x, z, .34, g, g + .74); return; }
      K.box('metal', V(x, g + .73, z), V(1, 0, 0), V(0, 0, 1), .34, .014, .34, [.55, .54, .50]); K.box('metal', V(x, g + .37, z), V(1, 0, 0), V(0, 0, 1), .025, .36, .025, FERRO); K.box('metal', V(x, g + .02, z), V(1, 0, 0), V(0, 0, 1), .2, .015, .2, FERRO);
      const an = R() * 6.28, k = 2 + Math.floor(R() * 2); for (let i = 0; i < k; i++) { const a = an + i * 6.283 / k, ux = Math.cos(a), uz = Math.sin(a), r = .52 + R() * .16, cx = x + ux * r, cz = z + uz * r, u = V(-uz, 0, ux), w = V(ux, 0, uz); if (!dentro(cx, cz)) continue;
        K.box('metal', V(cx, g + .45, cz), u, w, .2, .014, .19, legno); K.box('metal', V(cx + ux * .19, g + .68, cz + uz * .19), u, w, .2, .12, .012, legno); for (const i of [-1, 1]) for (const j of [-1, 1]) K.box('metal', V(cx + u.x * i * .18 + w.x * j * .17, g + (j > 0 ? .4 : .22), cz + u.z * i * .18 + w.z * j * .17), u, w, .011, j > 0 ? .4 : .22, .011, FERRO); } };
    const ax = S.reduce((a, s) => s.l > a.l ? s : a, S[0]), sul = (i, j) => [b.cx + ax.u.x * i + ax.n.x * j, b.cz + ax.u.z * i + ax.n.z * j], U = o.map(p => (p[0] - b.cx) * ax.u.x + (p[1] - b.cz) * ax.u.z), W = o.map(p => (p[0] - b.cx) * ax.n.x + (p[1] - b.cz) * ax.n.z);
    const griglia = (g, bordo) => { const r = [], [u0, u1, w0, w1] = [Math.min(...U), Math.max(...U), Math.min(...W), Math.max(...W)], a = Math.max(1, Math.round((u1 - u0) / g)), c = Math.max(1, Math.round((w1 - w0) / g)); for (let i = 0; i < a; i++) for (let j = 0; j < c; j++) { const p = sul(u0 + (i + .5) * (u1 - u0) / a, w0 + (j + .5) * (w1 - w0) / c); if (dentro(...p) && S.every(s => { const t = Math.max(0, Math.min(s.l, (p[0] - s.p[0]) * s.u.x + (p[1] - s.p[1]) * s.u.z)); return Math.hypot(p[0] - s.p[0] - s.u.x * t, p[1] - s.p[1] - s.u.z * t) > bordo; })) r.push(p); } return r; };
    if (grande) { // ombrelloni quadrati accostati, come si vedono dall'alto nelle ortofoto
      for (const [x, z] of griglia(3.1, .7)) { const g = H(x, z) + (R() - .5) * .08, y = g + 2.3, r = 1.46, c = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([i, j]) => V(x + ax.u.x * i + ax.n.x * j, y, z + ax.u.z * i + ax.n.z * j)), cima = V(x, y + .62, z);
        c.forEach((p, i) => { const q = c[(i + 1) % 4], nn = V().crossVectors(V().subVectors(q, p), V().subVectors(cima, p)).normalize(); if (nn.y < 0) nn.negate(); due(p, q, cima, cima, nn, chiaro, ombra); const l = V((p.x + q.x) / 2 - x, 0, (p.z + q.z) / 2 - z).normalize(), d = v => v.clone().setY(y - .16); due(d(p), d(q), q, p, l, chiaro, ombra); });
        asta(x, g - .1, y + .6, z, .028, [.30, .30, .30]); if (fine) K.box('metal', V(x, g + .05, z), V(1, 0, 0), V(0, 0, 1), .3, .06, .3, [.16, .16, .16]); }
      for (const p of griglia(1.75, .75)) tavolo(...p);
    } else { // gazebo: telo a padiglione su montanti
      const y = Math.min(t0 - .5, b.gMax + 2.75), L = largo(.12), cima = V(b.cx, y + .55, b.cz);
      L.forEach((p, i) => { const q = L[(i + 1) % n], P = V(p[0], y, p[1]), E = V(q[0], y, q[1]); if (S[i].l < .05) return; const nn = V().crossVectors(V().subVectors(E, P), V().subVectors(cima, P)).normalize(); if (nn.y < 0) nn.negate(); due(P, E, cima, cima, nn, chiaro, ombra); due(P.clone().setY(y - .22), E.clone().setY(y - .22), E, P, S[i].n, chiaro, ombra); });
      for (const s of S) if (s.l > .8) { const k = Math.max(1, Math.round(s.l / 2.6)); for (let i = 0; i < k; i++) { const p = at(s, s.l * i / k + .04, 0, -.04); asta(p.x, H(p.x, p.z) - .1, y, p.z, .035); } }
      for (const p of griglia(1.6, .6)) tavolo(...p);
    }
    return;
  }

  if (b.leggero === 'baracca') {
    const c = R(), greca = c < .55, tinta = greca ? pick(LAMIERA) : c < .8 ? pick(PANNELLO) : pick(LEGNO), t = greca ? grecata(tinta) : liscia(tinta), tetto = grecata(pick(LAMIERA)), asse = S.reduce((a, s) => s.l > a.l ? s : a, S[0]), W = o.map(p => (p[0] - b.cx) * asse.n.x + (p[1] - b.cz) * asse.n.z), w0 = Math.min(...W), w1 = Math.max(...W), cala = Math.min(.5, (w1 - w0) * .08);
    const y = p => t0 - cala * ((p[0] - b.cx) * asse.n.x + (p[1] - b.cz) * asse.n.z - w0) / Math.max(.1, w1 - w0), L = largo(b.A < 400 ? .14 : .05), fr = fine ? fronteDi() : null;
    for (const s of S) { const { via, y0 } = lato(s.p, s.q); if (via || s.l < .05) continue; const a = y0 ?? b.gMin - 1; K.quad(!fine || c < .8 ? M : 'wood', V(s.p[0], a, s.p[1]), V(s.q[0], a, s.q[1]), V(s.q[0], y(s.q), s.q[1]), V(s.p[0], y(s.p), s.p[1]), s.n, !fine || c < .8 ? t : [1, .9, .8]);
      if (s === fr && s.l > 1.4) { const w = s.l > 3.4 ? 1.15 : .42, m = s.l / 2, g = gh(s, m), h = Math.min(w > 1 ? 2.2 : 2.02, Math.min(y(s.p), y(s.q)) - g - .15); if (h > 1.6) { Q(s, m - w, m + w, g - .1, g + h, .025, w > 1 ? grecata([.36, .37, .36]) : liscia(tinta.map(x => x * .6))); Q(s, m - w - .06, m + w + .06, g + h, g + h + .06, .03, liscia(FERRO)); for (const k of [-1, 1]) Q(s, m + k * (w + .03) - .03, m + k * (w + .03) + .03, g - .1, g + h, .03, liscia(FERRO)); } } }
    for (const [a, d, e] of tris(L)) { const P = [a, d, e].map(p => V(p[0], y(p) + .03, p[1])), nn = V().crossVectors(V().subVectors(P[1], P[0]), V().subVectors(P[2], P[0])).normalize(); if (nn.y < 0) nn.negate(); K.quad(M, P[0], P[1], P[2], P[2], nn, tetto); solido(...[P[0], P[1], P[2], P[2]].map(v => [v.x, v.y, v.z])); }
    L.forEach((p, i) => { const q = L[(i + 1) % n]; if (S[i].l > .05 && !lato(S[i].p, S[i].q).via) K.quad(M, V(p[0], y(p) - .07, p[1]), V(q[0], y(q) - .07, q[1]), V(q[0], y(q) + .03, q[1]), V(p[0], y(p) + .03, p[1]), S[i].n, liscia(tetto.map((x, j) => (x - (j ? 0 : 8)) * .8))); });
    muri(t0); return;
  }

  // edicola e chiosco: struttura metallica a pannelli, banco sul lato libero, tettoia piana
  const edicola = b.leggero === 'edicola', base = edicola ? CHIOSCO[0] : pick(CHIOSCO), t = liscia(base), fascia = liscia(edicola ? base.map(x => x * 1.25) : R() < .5 ? base.map(x => x * .7) : [.60, .59, .55]), y1 = Math.min(t0, b.gMax + 3.1), fr = fronteDi(), tenda = pick(TENDA);
  piastra(.32, y1, .3, fascia, liscia([.50, .49, .46]));
  for (const s of S) { const { via, y0, cieco } = lato(s.p, s.q); if (via || s.l < .05) continue; const a = y0 ?? b.gMin - 1;
    K.quad(M, V(s.p[0], a, s.p[1]), V(s.q[0], a, s.q[1]), V(s.q[0], y1 - .3, s.q[1]), V(s.p[0], y1 - .3, s.p[1]), s.n, t);
    if (cieco || s.l < .9) continue;
    const g0 = gh(s, 0), g1 = gh(s, s.l), g = Math.min(gh(s, s.l / 2), y1 - 2.65), banco = s === fr && s.l > 1.5;
    if (banco) { const d0 = .22, d1 = s.l - .22, h0 = g + 1, h1 = g + 2.2;
      Q(s, d0, d1, h0, h1, .02, [R() * .4, R(), 1], fine ? 'glass' : M);
      const TA = at(s, d0 - .1, h1 + .28, .05), TB = at(s, d1 + .1, h1 + .28, .05), TC = at(s, d1 + .1, h1 - .02, 1.05), TD = at(s, d0 - .1, h1 - .02, 1.05), nn = V(s.n.x * .3, 1, s.n.z * .3).normalize(); due(TA, TB, TC, TD, nn, liscia(tenda), liscia(tenda.map(x => x * .6))); due(TD.clone().setY(h1 - .18), TC.clone().setY(h1 - .18), TC, TD, s.n, liscia(tenda), liscia(tenda.map(x => x * .6)));
      if (fine) { K.box('metal', at(s, s.l / 2, h0 - .03, .16), s.u, s.n, (d1 - d0) / 2 + .05, .025, .17, ALLU); const m = Math.max(1, Math.round((d1 - d0) / 1.1)); for (let i = 0; i <= m; i++) { const d = d0 + (d1 - d0) * i / m; Q(s, d - .025, d + .025, h0, h1, .035, ALLU, 'metal'); }
        if (edicola) espone(s, d0 + .05, Math.min(d0 + 1.4, d1), g + .35, g + 1.9, .08); }
    } else if (fine) {
      if (edicola && s.l > 1.6) espone(s, .25, s.l - .25, g + .5, g + 2, .04);
      else if (s.l > 1.7 && R() < .5) { const m = s.l / 2, w = .42; Q(s, m - w, m + w, g - .02, g + 2.02, .02, liscia(base.map(x => x * .72))); Q(s, m + w - .12, m + w - .08, g + .95, g + 1.1, .04, ALLU, 'metal'); }
    }
    if (fine) { const m = Math.max(1, Math.round(s.l / 1.05)); for (let i = 0; i <= m; i++) { const d = Math.max(.02, Math.min(s.l - .02, s.l * i / m)); if (banco && d > .25 && d < s.l - .25) { Q(s, d - .018, d + .018, a, g + .95, .012, liscia(base.map(x => x * .6))); continue; } Q(s, d - .018, d + .018, a, y1 - .3, .012, liscia(base.map(x => x * .6))); }
      K.quad(M, at(s, 0, g0 - .5, .03), at(s, s.l, g1 - .5, .03), at(s, s.l, g1 + .16, .03), at(s, 0, g0 + .16, .03), s.n, liscia([.13, .13, .13])); } }
  muri(y1);
  // riviste esposte: copertine senza testo, tinte e formati diversi
  function espone(s, d0, d1, y0, y1, f) { Q(s, d0 - .04, d1 + .04, y0 - .05, y1 + .05, f - .012, liscia([.10, .11, .10])); for (let y = y0; y + .3 < y1; y += .37) for (let d = d0; d + .2 < d1; d += .235) { if (R() < .1) continue; const c = pick(RIVISTE), c2 = pick(RIVISTE), h = .25 + R() * .05; Q(s, d, d + .205, y, y + h, f, liscia(c)); Q(s, d + .015, d + .19, y + h - .075, y + h - .02, f + .006, liscia(c2)); if (R() < .6) Q(s, d + .04, d + .165, y + .04, y + h * .6, f + .006, liscia(pick(RIVISTE).map(x => x * .7))); } }
}
