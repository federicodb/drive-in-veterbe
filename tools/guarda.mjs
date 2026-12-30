// Foto di cose da vicino: per ogni x,z cerca attorno un punto pubblico da cui si vede e lo fotografa. uso: guarda.mjs ora x,z[,distanza] … (NOME, PROFILO)
import { apri, sl } from './cdp.mjs'; const ora = +process.argv[2], L = process.argv.slice(3).map(s => s.split(',').map(Number));
const b = await apri({ gioco: true, w: 1000, h: 600 }), js = x => b.ev(`(()=>{const g=__g;${x}})()`); await sl(800); await b.ev(`(()=>{const s=document.createElement('style');s.textContent='body>*:not(canvas):not(:has(canvas)){opacity:0!important}';document.head.append(s)})()`); await js(`g.day.speed=0;g.day.set(${ora});g.aria.scegli('sereno');g.aria.vai('sereno',true)`);
for (const [x, z, d0 = 8] of L) {
  const r = await js(`const c=g.city,V=c.vista;let m=null;for(let d=${d0};d<${d0}+9&&!m;d+=1.5)for(let i=0;i<24;i++){const a=i*.2618,X=${x}+Math.cos(a)*d,Z=${z}+Math.sin(a)*d;if(!c.pub(X,Z)||V.solido(X,Z))continue;let s=0,k=0;for(let t=.05;t<.6;t+=.05)s+=V.solido(X+(${x}-X)*t,Z+(${z}-Z)*t)?1:0;for(let j=-2;j<3;j++)k+=c.pub(X+j,Z)+c.pub(X,Z+j)?1:0;k-=s*4;if(!m||k>m[0])m=[k,X,Z]}
    if(!m)return null;const[k,X,Z]=m,a=Math.atan2(${x}-X,${z}-Z);g.spawn(X,Z);g.enter('piedi');const q=g.P.piedi;q.place(q.pos.clone(),a);g.look.x=0;return[k,X,Z,a].map(v=>+v.toFixed(2)).join(' ')`);
  console.log(x, z, r); if (!r) continue; await sl(1500); await js('g.frame(1/60,true)'); await b.foto(`${process.env.NOME || 'gua'}_${x}_${z}`);
}
b.chiudi();
