// L'occlusione non deve togliere nulla di visibile: stessa inquadratura con e senza, si contano i pixel diversi. uso: node tools/occlusione.mjs [quanti] [seme]
import { apri, sl } from './cdp.mjs'; import fs from 'fs'; const N = +(process.argv[2] || 60), seme = +(process.argv[3] || 1);
const b = await apri({ gioco: true, w: 960, h: 540 });
console.log(await b.ev(`(async()=>{const g=__g,R=g.renderer,S=g.scene,V=g.city.vista,W=320,H=180;g.day.speed=0;g.day.set(12);g.enter('piedi');let s=${seme}*9301;const r=()=>(s=(s*16807)%2147483647)/2147483647;const E=[];let peggio=0,somma=0,risparmio=0;
 const RT=g.postfx.sceneRT.constructor,rt=new RT(W,H),A=new Uint8Array(W*H*4),B=A.slice();const rd=g.city.roads.filter(q=>q.p.length>1);
 for(let k=0;k<${N};k++){const q=rd[r()*rd.length|0],i=r()*(q.p.length-1)|0,[x,z]=q.p[i],[x2,z2]=q.p[i+1];if(k%6===0||!self.__c){self.__c=[x,z];g.spawn(x,z)}
  const rr=k%6===0?[x,z]:(()=>{const v=rd.filter(q=>Math.hypot(q.p[0][0]-self.__c[0],q.p[0][1]-self.__c[1])<70);const w=v[r()*v.length|0];return w?w.p[0]:[x,z]})();
  if(V.solido(rr[0],rr[1]))continue;const h=g.H(rr[0],rr[1]),y=h+(k%5===4?12+r()*18:1.7),a=r()*6.283,inc=k%5===4?-.35:.05;
  g.occhio=m=>{m.position.set(rr[0],y,rr[1]);m.lookAt(rr[0]+Math.cos(a),y+inc,rr[1]+Math.sin(a))};
  for(let i=0;i<26;i++)g.frame(1/60);const mostra=()=>{R.shadowMap.needsUpdate=true;R.shadowMap.autoUpdate=false};
  const scatta=buf=>{R.setRenderTarget(rt);R.clear();R.info.autoReset=false;R.info.reset();R.render(S,g.cam);const c=R.info.render.triangles;R.readRenderTargetPixels(rt,0,0,W,H,buf);R.setRenderTarget(null);R.info.autoReset=true;return c};
  const c1=scatta(A);V.attiva=false;g.city.mostra();const c0=scatta(B);V.attiva=true;g.city.mostra();let n=0;for(let i=0;i<A.length;i+=4)if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])>40)n++;
  const p=n/(W*H)*100;somma+=p;risparmio+=1-c1/c0;if(p>.15)E.push(p.toFixed(2)+'% @'+rr.map(v=>v.toFixed(0))+' y+'+(y-h).toFixed(0)+' a'+a.toFixed(2));peggio=Math.max(peggio,p)}
 return 'inquadrature '+${N}+' · diversi in media '+(somma/${N}).toFixed(3)+'% · peggiore '+peggio.toFixed(2)+'% · triangoli risparmiati '+(100*risparmio/${N}).toFixed(0)+'%\\n'+E.join('\\n')})()`)); b.chiudi();
