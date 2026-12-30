// Chi gioca non resta incastrato: si mette ogni mezzo in un vicolo cieco murato, si tiene premuto il gas e si misura dopo quanto torna libero. uso: PROFILO=n node tools/incastro.mjs [mezzi]
import { apri } from './cdp.mjs';
const b = await apri({ gioco: true, w: 640, h: 360 });
console.log(await b.ev(`(async()=>{const g=__g,out=[];g.day.speed=0;for(const [x,z] of [[-420,130],[-300,-90]])for(const m of ${JSON.stringify((process.argv[2] || 'auto,moto,bici,piedi').split(','))}){g.spawn(x,z);g.enter(m);const P=g.P[m];for(let i=0;i<30;i++)g.frame(1/30,false);
  let q=null;for(let r=2;r<60&&!q;r+=.5)for(let k=0;k<40&&!q;k++){const X=x+Math.sin(k*.157)*r,Z=z+Math.cos(k*.157)*r;if(g.city.solidAt(X,Z)&&!g.city.solidAt(x+Math.sin(k*.157)*(r-1.2),z+Math.cos(k*.157)*(r-1.2)))q=[x+Math.sin(k*.157)*(r-1.2),z+Math.cos(k*.157)*(r-1.2),k*.157]}
  if(!q){out.push(m+' nessun muro');continue}P.place(new g.THREE.Vector3(q[0],g.city.quota(q[0],q[1]),q[1]),q[2]);const p0=[P.pos.x,P.pos.z];let t=0,lib=null;
  g.key.up=1;for(;t<20&&lib===null;t+=1/30){g.frame(1/30,false);if(Math.hypot(P.pos.x-p0[0],P.pos.z-p0[1])>2.5)lib=t;if((t*30|0)%150===149)await new Promise(r=>setTimeout(r))}g.key.up=0;
  const x1=P.pos.x,z1=P.pos.z;g.key.up=1;for(let i=0;i<60;i++)g.frame(1/30,false);g.key.up=0;out.push(m+' '+x+','+z+': libero dopo '+(lib===null?'MAI':lib.toFixed(1)+' s')+', poi in 2 s fa '+Math.hypot(P.pos.x-x1,P.pos.z-z1).toFixed(1)+' m, dentro muro '+!!g.city.solidAt(P.pos.x,P.pos.z))}return out.join('\\n')})()`));
console.log(b.errori || ''); b.chiudi();
