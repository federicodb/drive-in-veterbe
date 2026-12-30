// Foto da un punto di vista scritto a mano. uso: fotop.mjs ora nome:x,z,su,verso_x,verso_z[,su_verso] …   (quote: sopra il punto più alto calpestabile in quel posto) PROFILO
import { apri, sl } from './cdp.mjs'; const b = await apri({ gioco: true, w: 1000, h: 640 }), js = x => b.ev(`(()=>{const g=__g;${x}})()`); await sl(300);
await js(`g.day.speed=0;g.day.set(${+process.argv[2]});g.aria.scegli('sereno');g.aria.vai('sereno',true);const n=document.getElementById('note');if(n)n.hidden=true`);
for (const a of process.argv.slice(3)) { const [n, c] = a.split(':'), v = c.split(',').map(Number);
  await js(`const v=${JSON.stringify(v)},su=(x,z)=>{let y=g.H(x,z);for(const p of g.city.carta.ponti){let d=false;for(let i=0,j=p.r.length-1;i<p.r.length;j=i++){const a=p.r[i],b=p.r[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])d=!d}if(d)y=Math.max(y,p.m)}return y};g.spawn(v[3],v[4]);g.enter('piedi');g.city.stream(v[0],v[1],0,true);const Y=su(v[0],v[1])+v[2],T=su(v[3],v[4])+(v[5]||0);g.occhio=c=>{c.position.set(v[0],Y,v[1]);c.lookAt(v[3],T,v[4])}`); await sl(1100); await b.foto(n); }
b.chiudi();
