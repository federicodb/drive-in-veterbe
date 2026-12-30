// Foto e misure nel gioco vero. uso: node tools/foto.mjs [mob] nome:luogo:ora:mezzo[:js] …
import { apri, sl } from './cdp.mjs';
const a = process.argv.slice(2), mob = a[0] === 'mob' && a.shift(); const b = await apri({ telefono: !!mob, gioco: true });
for (const x of a) { const [n, l, h, m, ...js] = x.split(':'); console.log(n, await b.vai(l, +h, m)); if (js.length) { console.log('  →', await b.ev(js.join(':'))); await sl(1200); }
  await b.foto((mob ? 'mob_' : '') + n); console.log('  ', await b.conta(), 'fps', await b.ev(`new Promise(r=>{let n=0;const t=performance.now();const f=()=>++n===50?r((50000/(performance.now()-t)).toFixed(1)+' pr '+__g.renderer.getPixelRatio()):requestAnimationFrame(f);f()})`)); }
b.chiudi();
