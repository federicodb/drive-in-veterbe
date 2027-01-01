// Quanto si blocca il gioco premendo «Comincia», e per colpa di chi. uso: node tools/sfida_avvio.mjs [url] [quante]
import { apri, sl } from './cdp.mjs'; const b = await apri({ url: process.argv[2] || 'http://localhost:5174/', gioco: true, w: 1000, h: 560 }), Q = +process.argv[3] || 4;
await b.ev(`document.getElementById('gioca')?.click();0`); await sl(1500); await b.s('Profiler.enable'); await b.s('Profiler.setSamplingInterval', { interval: 500 });
for (let k = 0; k < Q; k++) {
  await b.ev(`document.getElementById('btn-sfide').click();0`); await sl(k ? 2500 : 3500); await b.s('Profiler.start');
  console.log('\n' + await b.ev(`(async()=>{const C=[...document.querySelectorAll('#pl-lista .sfida')].filter(c=>c.querySelector('.sf-mappa')?.sfida?.classe==='auto'),c=C[0]||document.querySelector('#pl-lista .sfida'),T=c.innerText.replace(/\\n+/g,' | ').slice(0,80),t=performance.now();c.querySelector('button').click();const a=performance.now()-t;let l=[],u=performance.now();while(performance.now()-t<a+1500){await new Promise(r=>requestAnimationFrame(r));const q=performance.now();if(q-u>80)l.push(q-u|0);u=q}return 'clic '+(a|0)+' ms, poi blocchi '+l.join(' ')+' · '+T})()`));
  const { result: { profile: p } } = await b.s('Profiler.stop'), N = new Map(p.nodes.map(n => [n.id, n])), pa = new Map(), tot = {}; for (const n of p.nodes) for (const c of n.children || []) pa.set(c, n.id);
  p.samples.forEach((q, i) => { const v = new Set(); let su = false; for (let j = q; j; j = pa.get(j)) { const f = N.get(j).callFrame; if (/comincia/.test(f.functionName)) su = true; v.add(f.functionName + ' ' + f.url.split('/').pop().split('?')[0] + ':' + (f.lineNumber + 1)); } if (su) for (const m of v) tot[m] = (tot[m] || 0) + p.timeDeltas[i] / 1000; });
  console.log(Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 22).map(([k, v]) => String(v | 0).padStart(6) + ' ' + k).join('\n'));
}
b.chiudi();
