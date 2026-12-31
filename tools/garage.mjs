// Garage come lo apre chi gioca: tempo perché ci siano tutte le miniature, sezioni in ordine, foto. uso: node tools/garage.mjs
import { apri, sl } from './cdp.mjs'; const b = await apri({ gioco: true, w: 1400, h: 800 });
await b.vai('San Pellegrino', 15, 'auto'); await b.ev(`dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB'}));dispatchEvent(new KeyboardEvent('keyup',{code:'KeyB'}));0`);
console.log(await b.ev(`(async()=>{const t=performance.now();const P=()=>[...document.querySelectorAll('#pl-garage .ritratto')];let n=0,k=0;while(performance.now()-t<12000){k=P().length;n=P().filter(e=>e.tagName==='IMG'?e.complete&&e.naturalWidth:e.width>1).length;if(k&&n===k)break;await new Promise(r=>setTimeout(r,20))}
return JSON.stringify({ms:Math.round(performance.now()-t),pronte:n,schede:k,sezioni:[...document.querySelectorAll('#pl-garage .gruppo')].map(e=>e.querySelector('h3').textContent+': '+[...e.querySelectorAll('.voce strong')].slice(0,4).map(q=>q.textContent).join(', '))})})()`));
await sl(300); await b.foto('garage'); b.chiudi();
