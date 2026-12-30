// Verniciatura dal garage: apre l'officina, sceglie tinta e finitura con i pulsanti veri, controlla che restino dopo il salvataggio. uso: vernice.mjs [auto:pandino16 …] → tools/out/shots/vern_*.jpg
import { apri } from './cdp.mjs'; const b = await apri({ gioco: true, w: 1280, h: 800 });
await b.ev(`self.__fermo=true;__g.day.speed=0;__g.day.set(11);0`);
for (const a of process.argv.slice(2).length ? process.argv.slice(2) : ['auto:pandino16', 'moto:sportiva', 'bici:bmx']) { const [m, id] = a.split(':');
  console.log(id, await b.ev(`(async()=>{const g=__g;g.P['${m}'].monta?.('${id}');g.enter('${m}');for(let i=0;i<30;i++)g.frame(1/60,i>27);g.plancia.apri('garage');await new Promise(r=>setTimeout(r,1500));const T=[...document.querySelectorAll('.officina .tinta')],F=()=>[...document.querySelectorAll('.officina .fin')];if(!T.length)return 'niente officina';T[10].click();F()[2].click();await new Promise(r=>setTimeout(r,2500));g.memoria.scrivi();return JSON.stringify(JSON.parse(localStorage.getItem('viterbo-partita')).vernici)+' tasti '+F().map(x=>x.textContent)})()`));
  await b.foto('vern_' + id + '_garage');
  await b.ev(`(()=>{const g=__g;g.plancia.chiudi();for(let i=0;i<20;i++)g.frame(1/60,true)})()`); await b.foto('vern_' + id + '_gioco'); }
console.log('errori', JSON.stringify(b.errori || []).slice(0, 600)); b.chiudi();
