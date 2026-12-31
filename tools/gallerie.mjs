// Attraversa le gallerie con ogni mezzo, da fuori a fuori: dentro si deve restare al piano del ferro e uscire dall'altra parte. Si manda al banco di prova.
// uso: node tools/gallerie.mjs [piedi|auto|moto|gatto|bici] …   (prima: node tools/banco.mjs &)
import { GALLERIE } from '../src/gallerie.dati.js';
const chi = process.argv.slice(2), t = `const out=[],G=${JSON.stringify(GALLERIE)},chi=${JSON.stringify(chi.length ? chi : ['piedi', 'auto', 'moto', 'gatto', 'bici'])};
await b.ev("(()=>{const g=__g;g.day.speed=0;g.day.set(12);g.aria.scegli('sereno');return 1})()");
for(const m of chi)for(const [n,P] of G.entries()){
  // le corte da parte a parte; la lunga (366 m) per i primi quaranta metri, entrando da Porta Romana
  const a=P[0],c=P[1],l=Math.hypot(c[0]-a[0],c[1]-a[1]),u=[(c[0]-a[0])/l,(c[1]-a[1])/l],D=5,x=a[0]-u[0]*D,z=a[1]-u[1]*D,L=n===1?40:P.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-P[i][0],q[1]-P[i][1]),0)+D+4;
  const e=P[Math.min(n===1?10:99,P.length-1)],h=Math.atan2(e[0]-x,e[1]-z);
  const r=await b.ev("(async()=>{const g=__g,m='"+m+"',x="+x+",z="+z+",y="+a[2]+";for(const q in g.key)g.key[q]=0;g.enter(m);const P=g.P[m],V=g.cam.position.clone();V.set(x,y+.4,z);P.place(V,"+h+");g.cam.position.set(x,y+2,z);await new Promise(r=>setTimeout(r,400));const t0=performance.now();g.key.up=1;g.key.run=1;let y0=99,y1=-99,d=0;while(performance.now()-t0<16000&&d<"+L+"){await new Promise(r=>setTimeout(r,60));const p=P.pos;y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);d=Math.hypot(p.x-x,p.z-z);const A="+JSON.stringify(P)+";let k=0,kd=1e9;A.forEach((q,i)=>{const e=Math.hypot(q[0]-p.x,q[1]-p.z);if(e<kd){kd=e;k=i}});const f=A[Math.min(A.length-1,k+2)],w=k+2>=A.length?null:Math.atan2(f[0]-p.x,f[1]-p.z)-(P.heading??0),e=w===null?0:Math.atan2(Math.sin(w),Math.cos(w));g.key.left=e>.05?1:0;g.key.right=e<-.05?1:0}g.key.left=g.key.right=0;g.key.up=0;g.key.run=0;const p=P.pos;return JSON.stringify({d,y0,y1,x:p.x,z:p.z,t:(performance.now()-t0)/1e3})})()");
  let q;try{q=JSON.parse(r)}catch{out.push('NO '+m+n+' '+r);continue}
  const ok=q.d>=L-.5&&q.y1<a[2]+2.4&&q.y0>a[2]-2.8;out.push((ok?'ok ':'NO ')+m+' galleria '+n+' '+Object.entries(q).map(([k,v])=>k+' '+v.toFixed(1)).join(' ')+' lunghezza '+L.toFixed(0)+' ferro '+a[2]);if(!ok)await b.foto('gal_'+m+n)}
return out.join('\\n')`;
const o = await (await fetch('http://127.0.0.1:7799', { method: 'POST', body: t })).text(); console.log(o); process.exitCode = /^NO|ERRORE/m.test(o) ? 1 : 0;
