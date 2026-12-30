// Profilo CPU: funzioni più costose in 4 s di gioco. uso: node tools/cpu.mjs [mob] [luogo] [ora] [mezzo]
import { apri, sl } from './cdp.mjs';
const a = process.argv.slice(2), mob = a[0] === 'mob' && a.shift(); const b = await apri({ telefono: !!mob, gioco: true });
console.log(await b.vai(a[0] || 'Plebiscito', +(a[1] || 10), a[2] || 'auto'), await b.conta()); await sl(3000);
await b.s('Profiler.enable'); await b.s('Profiler.setSamplingInterval', { interval: 400 }); await b.ev(`__f0=performance.now();__n=0;(function f(){__n++;requestAnimationFrame(f)})();0`); await b.s('Profiler.start'); await sl(4000); const r = await b.s('Profiler.stop'), n = await b.ev('__n');
const p = r.result.profile, T = new Map(), N = new Map(p.nodes.map(x => [x.id, x])), par = new Map(); p.nodes.forEach(x => (x.children || []).forEach(c => par.set(c, x.id)));
const nome = x => x.callFrame.functionName + ' ' + x.callFrame.url.split('/').pop().slice(0, 14) + ':' + x.callFrame.lineNumber + ':' + x.callFrame.columnNumber; const incl = new Map();
p.samples.forEach((id, i) => { const d = p.timeDeltas[i] / 1000, k = nome(N.get(id)); T.set(k, (T.get(k) || 0) + d); const seen = new Set(); for (let q = id; q; q = par.get(q)) { const m = nome(N.get(q)); if (!seen.has(m)) { seen.add(m); incl.set(m, (incl.get(m) || 0) + d); } } });
const top = (M, k) => [...M].sort((x, y) => y[1] - x[1]).slice(0, k).map(([q, v]) => '  ' + (v / n).toFixed(2) + ' ms  ' + q).join('\n');
console.log(n, 'fotogrammi in 4 s\nPROPRIO\n' + top(T, 16) + '\nTOTALE\n' + top(incl, 32)); b.chiudi();
