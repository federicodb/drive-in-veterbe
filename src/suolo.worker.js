// Mappa del suolo fuori dal filo principale: legge i riquadri cotti (tools/cielo), li tiene in memoria e compone la finestra di 320 m attorno a chi gioca.
import { disegnaPosa } from './posa.js';
import { noise } from './rumore.js';
const L = 300, N = 750, M = 800, S = 320, P = .4, NC = 375, TIENI = 24, NC_ = 400;     // riquadro 300 m a 0,4 m; luce del cielo a 0,8 m
let base = '', elenco = null, zone = [], acqua = null; const memo = new Map();
let muri = false, curva = null;     // luce del cielo → occlusione, tarata da tools/cielo/impacchetta.py sulla luminosità e sui contrasti del gioco
async function leggi(nome, n, h = n) { const r = await fetch(base + nome); if (!r.ok) throw new Error(nome + ' ' + r.status); const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(n, h).getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0); im.close(); return c.getImageData(0, 0, n, h).data; }
function riquadro(i, j) {
  const k = i + '_' + j; let q = memo.get(k); if (q) { memo.delete(k); memo.set(k, q); return q; } if (!elenco.has(k)) return null;
  q = Promise.all([leggi(`s${k}.webp`, N), leggi(`c${k}.webp`, NC), muri ? leggi(`m${k}.webp`, NC, NC * 3).catch(() => null) : null]).then(([s, c, m]) => { const W = m && new Uint8Array(NC * NC * 3); if (m) for (let a = 0; a < NC * NC; a++) for (let l = 0; l < 3; l++) W[a * 3 + l] = m[(l * NC * NC + a) * 4]; const RG = new Uint8Array(N * N * 2), A = new Uint8Array(NC * NC); for (let a = 0; a < N * N; a++) { RG[a * 2] = s[a * 4]; RG[a * 2 + 1] = s[a * 4 + 1]; } for (let a = 0; a < NC * NC; a++) A[a] = c[a * 4]; return { RG, A, W }; });
  q.catch(() => memo.delete(k)); memo.set(k, q); while (memo.size > TIENI) memo.delete(memo.keys().next().value); return q;
}
const intorno = (ox, oz) => { const o = []; for (let j = Math.floor((oz - S / 2 - 1) / L); j <= Math.floor((oz + S / 2 + 1) / L); j++) for (let i = Math.floor((ox - S / 2 - 1) / L); i <= Math.floor((ox + S / 2 + 1) / L); i++) o.push([i, j]); return o; };
async function componi({ ox, oz, D, K, L: Z_ }) {
  const R = new Map(); await Promise.all(intorno(ox, oz).map(async ([i, j]) => R.set(i * 1000 + j, await riquadro(i, j))));
  D = D?.byteLength ? D : new Uint8Array(M * M * 4); K = K?.byteLength ? K : new Uint8Array(400 * 400 * 4);
  const gx = Math.round((ox - S / 2) / P), gz = Math.round((oz - S / 2) / P), mod = (a, n) => ((a % n) + n) % n;
  const cielo = (u, v) => { const i = Math.floor(u / NC), j = Math.floor(v / NC), q = R.get(i * 1000 + j); return q ? q.A[(v - j * NC) * NC + u - i * NC] : 230; };
  // luce del cielo: griglia di 402 punti, poi interpolata al doppio della finezza
  const u0 = Math.floor((gx - 1) / 2), v0 = Math.floor((gz - 1) / 2), n = M / 2 + 2, C = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) C[y * n + x] = curva[cielo(u0 + x, v0 + y)];
  for (let y = 0, o = 0; y < M; y++) {
    const Z = gz + y, j = Math.floor(Z / N), zq = Z - j * N, ay = mod(Z, 650) * 650, cv = (Z - .5) / 2 - v0, vy = Math.floor(cv), fy = cv - vy;
    for (let x = 0; x < M; x++, o += 4) {
      const X = gx + x, i = Math.floor(X / N), q = R.get(i * 1000 + j); let r = 0, g = 255; if (q) { const k = (zq * N + X - i * N) * 2; r = q.RG[k]; g = q.RG[k + 1]; }
      const cu = (X - .5) / 2 - u0, ux = Math.floor(cu), fx = cu - ux, k = vy * n + ux;
      D[o] = r; D[o + 1] = g; D[o + 2] = g > 60 ? 0 : acqua[ay + mod(X, 650)]; D[o + 3] = (C[k] * (1 - fx) + C[k + 1] * fx) * (1 - fy) + (C[k + n] * (1 - fx) + C[k + n + 1] * fx) * fy;
    }
  }
  // facciate: tre altezze, stessa griglia della luce a terra. Un punto della texture sta al centro della sua cella
  if (muri) { Z_ = Z_?.byteLength ? Z_ : new Uint8Array(NC_ * NC_ * 4); const a0 = Math.round((ox - S / 2) / .8), b0 = Math.round((oz - S / 2) / .8);
    for (let y = 0, o = 0; y < NC_; y++) { const Y = b0 + y, j = Math.floor(Y / NC); for (let x = 0; x < NC_; x++, o += 4) { const X = a0 + x, i = Math.floor(X / NC), w = R.get(i * 1000 + j)?.W; if (!w) { Z_[o] = Z_[o + 1] = Z_[o + 2] = 128; continue; } const k = ((Y - j * NC) * NC + X - i * NC) * 3; Z_[o] = w[k]; Z_[o + 1] = w[k + 1]; Z_[o + 2] = w[k + 2]; } } }
  for (const _ of disegnaPosa({ image: { data: K } }, zone, ox, oz, S)); return { ox, oz, D, K, L: Z_ };
}
let coda = Promise.resolve();
onmessage = ({ data: m }) => {
  if (m.avvia) { base = m.base; zone = m.zone; elenco = new Set(m.elenco); curva = m.curva; muri = !!m.muri; acqua = new Uint8Array(650 * 650); for (let z = 0; z < 650; z++) for (let x = 0; x < 650; x++) { const n = noise(x / 650, z / 650, 40, 201) * .7 + noise(x / 650, z / 650, 100, 202) * .3; acqua[z * 650 + x] = Math.min(255, Math.max(0, (n - .635) * 4.5) * 255); } postMessage({ pronto: true }); return; }
  if (m.scalda) { for (const [i, j] of intorno(m.scalda[0], m.scalda[1])) riquadro(i, j)?.catch?.(() => {}); return; }     // solo scaricare e aprire in anticipo
  coda = coda.then(() => componi(m)).then(r => postMessage({ ...r, id: m.id }, [r.D, r.K, r.L].filter(Boolean).map(a => a.buffer))).catch(e => postMessage({ errore: String(e), id: m.id }));
};
