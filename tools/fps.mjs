// Fotogrammi al secondo a regime (dopo l'adattamento). uso: node tools/fps.mjs [mob]
import { apri, sl } from './cdp.mjs';
const mob = process.argv[2] === 'mob'; const b = await apri({ telefono: mob, gioco: true });
for (const [l, h, m] of [['Porta Romana', 12.5, 'auto'], ['Plebiscito', 10, 'auto'], ['San Pellegrino', 21, 'gatto']]) { const n = await b.vai(l, h, m); await sl(6500);
  console.log(n, m, await b.ev(`new Promise(r=>{let n=0;const t=performance.now();const f=()=>++n===90?r((90000/(performance.now()-t)).toFixed(1)):requestAnimationFrame(f);f()})`), 'fps · pr', await b.ev('__g.renderer.getPixelRatio().toFixed(2)+" · nebbia passi "+__g.postfx.o.fog.passi'), await b.conta()); await b.foto((mob ? 'fpsm_' : 'fps_') + l.slice(0, 5)); }
b.chiudi();
