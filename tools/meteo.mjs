// Prova del tempo: per ogni stato foto da un luogo, luminosità dell'immagine, errori degli shader. uso: meteo.mjs [x,z,verso] [ora] [stati separati da virgola]
import { apri, sl } from './cdp.mjs'; const [px, pz, pa] = (process.argv[2] || '-148,60,2.2').split(',').map(Number), ora = +(process.argv[3] || 11), st = (process.argv[4] || 'sereno,velato,coperto,pioggia,schiarita').split(',');
const b = await apri({ gioco: true, w: 1100, h: 620 }), js = x => b.ev(`(()=>{const g=__g;${x}})()`); await sl(1200);
await js(`g.day.speed=0;g.day.set(${ora});g.spawn(${px},${pz});g.enter('piedi');const q=g.P.piedi;q.place(q.pos.clone(),${pa || 0});g.look.x=0`);
for (const s of st) {
  await js(`g.aria.vai('${s}',true);g.aria.scegli('${s}');if('${s}'==='schiarita'){g.aria.bagnato=.8;g.aria.vai('pioggia',true);g.aria.vai('schiarita');for(let i=0;i<900;i++)g.aria.update(.1,g.P.piedi.pos,g.day.h,g.day.alt);g.aria.bagnato=.75}g.day.set(${ora});for(let i=0;i<50;i++)g.frame(1/30,i>40)`); await sl(700);
  const l = JSON.parse(await js(`g.frame(1/60,true);const c=g.renderer.domElement,o=document.createElement('canvas');o.width=220;o.height=124;const x=o.getContext('2d');x.drawImage(c,0,0,220,124);const d=x.getImageData(0,0,220,124).data,L=[];for(let i=0;i<d.length;i+=4)L.push((d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722)/255);L.sort((a,b)=>a-b);const m=L.reduce((a,b)=>a+b,0)/L.length;return JSON.stringify({media:+m.toFixed(3),p5:+L[L.length*.05|0].toFixed(3),p95:+L[L.length*.95|0].toFixed(3),bianco:+(L.filter(v=>v>.985).length/L.length*100).toFixed(1),nero:+(L.filter(v=>v<.01).length/L.length*100).toFixed(1),sole:+g.scene.children.find(q=>q.isDirectionalLight&&q.castShadow).intensity.toFixed(2),nube:+g.uNube.z.toFixed(2),fos:+g.aria.foschia.toFixed(2),bagn:+g.aria.bagnato.toFixed(2),arco:+g.aria.arco.toFixed(2)})`));
  console.log(s.padEnd(10), JSON.stringify(l)); await b.foto((process.env.NOME || 'met') + '_' + s);
}
b.chiudi();
