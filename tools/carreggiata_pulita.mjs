// Controllo del fondo stradale: lungo ogni via per auto cerca punti della corsia in cui il suolo non è asfalto né selciato (fessure, lembi di verde o di terra).
// uso: node tools/carreggiata_pulita.mjs [nome via]   → elenco dei tratti e, in tools/out/carreggiata.json, tutti i punti
import fs from 'fs'; const R = new URL('..', import.meta.url).pathname; globalThis.__senzaZone = true;
globalThis.fetch = async u => { const f = R + 'public/data' + String(u).replace(/^.*\/data/, ''); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response(null, { status: 404 }); };
const { loadCarta } = await import(R + 'src/carta.js'), c = await loadCarta(), filtro = process.argv[2] && new RegExp(process.argv[2], 'i');
const d = (x, z, r) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
const G = 40, M = new Map(), mette = (o, r) => { let a = 1e9, b = 1e9, e = -1e9, f = -1e9; for (const [x, z] of r[0]) { a = Math.min(a, x); b = Math.min(b, z); e = Math.max(e, x); f = Math.max(f, z); } o.bb = [a, b, e, f]; for (let i = Math.floor(a / G); i <= Math.floor(e / G); i++) for (let j = Math.floor(b / G); j <= Math.floor(f / G); j++) { const k = i * 1e4 + j, l = M.get(k); l ? l.push(o) : M.set(k, [o]); } };
c.sup.forEach((s, i) => mette({ k: s.k, r: s.r, i }, s.r)); c.marc.forEach((r, i) => mette({ k: 'm', r, i }, r));
const sotto = (x, z) => (M.get(Math.floor(x / G) * 1e4 + Math.floor(z / G)) || []).filter(o => x >= o.bb[0] && x <= o.bb[2] && z >= o.bb[1] && z <= o.bb[3] && d(x, z, o.r[0]) && !o.r.slice(1).some(h => d(x, z, h)));
const esito = new Map(), punti = []; let n = 0;
for (const s of c.strade) { if (/steps|foot|path|pedestrian|track|cycle/.test(s.kind) || filtro && !filtro.test(s.n || '')) continue; const w = Math.min(3, (s.w || 5) / 2 - .8);
  for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i], b = s.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    for (let q = 0; q < L; q += 1) for (let o = -w; o <= w; o += .5) { const x = a[0] + ux * q - uz * o, z = a[1] + uz * q + ux * o, S = sotto(x, z); n++;
      const u = S.filter(p => p.k !== 'm').at(-1)?.k; if (u === 'a' || u === 'b') continue; if (S.some(p => p.k === 'm')) continue;   // l'ultimo disegnato vince, come nel gioco
      const k = (s.n || '-') + ' ' + (u || 'vuoto'), e = esito.get(k) || { n: 0, x, z, terra: s.s }; e.n++; esito.set(k, e); punti.push([+x.toFixed(1), +z.toFixed(1), u || '-', s.n || '', s.s]); } } }
const l = [...esito].sort((a, b) => b[1].n - a[1].n); console.log(`punti ${n}, sporchi ${punti.length}`); for (const [k, e] of l.slice(0, 40)) console.log(k, e.n, e.terra, Math.round(e.x) + ',' + Math.round(e.z));
fs.mkdirSync(R + 'tools/out', { recursive: true }); fs.writeFileSync(R + 'tools/out/carreggiata.json', JSON.stringify(punti));
