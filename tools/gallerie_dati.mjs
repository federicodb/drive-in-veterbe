// Assi delle gallerie ferroviarie, dai binari rilevati: public/data/viterbo-trasporti.json → src/gallerie.dati.js. uso: node tools/gallerie_dati.mjs
import fs from 'fs';
const F = 'public/data/viterbo-trasporti.json', t = JSON.parse(fs.readFileSync(F, 'utf8')), TESTA = [269.4, 394.5], out = []; let tocca = false;
// muro di testa vero a Porta Romana (ortofoto 2023, carta regionale): la volta comincia lì e non tre metri prima
{ const { p, g } = t.linee.FL3, i = g.findIndex((v, k) => v && !g[k - 1] && Math.hypot(p[k][0] - 269.3, p[k][1] - 393) < 3); if (i > 0 && Math.abs(p[i - 1][1] - TESTA[1]) > .2) { const a = p[i - 1], b = p[i], f = (TESTA[1] - a[1]) / (b[1] - a[1]); p.splice(i, 0, a.map((v, k) => +(v + (b[k] - v) * f).toFixed(2))); g.splice(i, 0, 0); tocca = true; } }
// gli altri imbocchi: OpenStreetMap li segna fino a nove metri troppo in fuori, dove la trincea è ancora aperta. Il rilievo sale sopra la volta a questa distanza dal primo o dall'ultimo punto in galleria
const IMBOCCHI = [['FL3', [337.92, 1077.57], 9], ['FL3', [332.42, 1025.86], 7], ['FL3', [280.46, 25.21], 1.2], ['RV', [160.38, -1065.92], 5.2]];
for (const [k, q, d] of IMBOCCHI) { const L = t.linee[k]; if (!L) throw Error('linea ' + k); const { p, g } = L, D = i => Math.hypot(p[i][0] - q[0], p[i][1] - q[1]); let i = p.findIndex((_, j) => D(j) < .3); if (i < 0) continue; const w = !g[i] && g[i + 1] ? 1 : !g[i] && g[i - 1] ? -1 : 0; if (!w) continue;      // già spostato
  let r = d; for (;;) { const a = p[i], b = p[i + w], l = Math.hypot(b[0] - a[0], b[1] - a[1]), seg = w > 0 ? i + 1 : i; if (l <= r) { g[i + w] = 0; r -= l; i += w; if (r < .05) break; continue; }
    const m = a.map((v, j) => +(v + (b[j] - v) * r / l).toFixed(2)); p.splice(seg, 0, m); g.splice(seg, 0, 0); break; } tocca = true; }
for (const k in t.linee) { const { p, g } = t.linee[k]; let a = -1; for (let i = 0; i <= p.length; i++) { if (g?.[i] && a < 0) a = i - 1; if (!g?.[i] && a >= 0) { out.push(p.slice(a, i + 1).map(q => q.map(v => +v.toFixed(2)))); a = -1; } } }
if (tocca) fs.writeFileSync(F, JSON.stringify(t)); fs.writeFileSync('src/gallerie.dati.js', '// Fatto da tools/gallerie_dati.mjs: assi delle gallerie ferroviarie, da imbocco a imbocco. [x, z, quota del ferro]\nexport const GALLERIE = ' + JSON.stringify(out) + ';\n'); console.log(out.map(q => q.length), tocca);
