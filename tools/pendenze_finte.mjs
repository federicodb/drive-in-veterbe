// Controllo in tutta la carta: vertici del suolo su strade e piazze che lo shader dipingerebbe come scarpata di tufo senza che la superficie sia ripida (la causa della striscia di viale Capocci).
// uso: node tools/pendenze_finte.mjs   → esce con errore se ne trova
import fs from 'fs'; const R = new URL('..', import.meta.url).pathname; globalThis.__senzaZone = true;
globalThis.fetch = async u => { const f = R + 'public/data' + String(u).replace(/^.*\/data/, ''); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response(null, { status: 404 }); };
const { loadCarta, creaSuolo } = await import(R + 'src/carta.js'), c = await loadCarta(), H = c.scavo?.H || c.heightAt, S = c.heightAt;
const suolo = creaSuolo(c, H, null, false), visti = new Set(), brutti = [], strade = c.strade.filter(s => !/steps|path|track/.test(s.kind)); let n = 0;
for (const s of strade) for (const [X, Z] of s.p) { const k = Math.round(X / 32) + ',' + Math.round(Z / 32); if (visti.has(k)) continue; visti.add(k); }
const vicinoStrada = new Set(); for (const s of strade) for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i], b = s.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let q = 0; q <= L; q += 1) for (let o = -3; o <= 3; o += 1) vicinoStrada.add(Math.round((a[0] + (b[0] - a[0]) * q / L - (b[1] - a[1]) / L * o) / 2) + ',' + Math.round((a[1] + (b[1] - a[1]) * q / L + (b[0] - a[0]) / L * o) / 2)); }
for (const k of vicinoStrada) { const [i, j] = k.split(',').map(Number), x = i * 2, z = j * 2; if (Math.abs(H(x, z) - S(x, z)) > .1) continue; n++; const v = f => Math.hypot(f(x - 2, z) - f(x + 2, z), f(x, z - 2) - f(x, z + 2)) / 4; if (v(H) > .62 && v(S) < .45) brutti.push([x, z]); }
// gli stessi punti letti dalla maglia vera, com'è disegnata
let mali = 0; for (const [x, z] of brutti) { suolo.update(1e6, 1e6); suolo.update(x, z); const g = suolo.root.children[0].geometry, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < 97 * 97; i++) if (P.getX(i) === x && P.getZ(i) === z) { if (N.getY(i) < .85) { mali++; console.log('striscia a', x, z, N.getY(i).toFixed(2)); } break; } }
console.log(`vertici di strada ${n}, accanto a uno scavo ${brutti.length}, ancora dipinti come scarpata ${mali}`); process.exitCode = mali ? 1 : 0;
