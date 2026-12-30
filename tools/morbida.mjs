// Morbidezza della telecamera accanto a muri, scarpate e dislivelli: un mezzo finto percorre vie strette e ripide, anche rasente ai bordi; si contano i cambi di velocità bruschi del braccio, dell'altezza e dell'inclinazione, e i metri in cui l'occhio finisce dietro un muro.
// uso: morbida.mjs [quante vie] [m/s]
import { apri } from './cdp.mjs'; const [n = 14, vel = 14] = process.argv.slice(2).map(Number); const b = await apri({ gioco: true, w: 480, h: 300 });
console.log(await b.ev(`(async()=>{const g=__g,c=g.city,T=g.THREE,R=g.RAPIER,V=(x,y,z)=>new T.Vector3(x,y,z),dt=1/60;self.__fermo=true;const wr=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const vie=c.roads.filter(r=>r.p.length>1&&r.kind!=='steps'&&r.car).map(r=>{let L=0,D=0;for(let i=1;i<r.p.length;i++){L+=Math.hypot(r.p[i][0]-r.p[i-1][0],r.p[i][1]-r.p[i-1][1]);D+=Math.abs(g.H(...r.p[i])-g.H(...r.p[i-1]))}return{r,L,k:D/L*(r.w<5.5?2:1)}}).filter(o=>o.L>60&&o.L<260).sort((a,b)=>b.k-a.k).slice(0,${n}*3).filter((_,i)=>i%3===0);
 const S={dist:[],alto:[],pitch:[]},forti={dist:0,alto:0,pitch:0},dove=[];let esclusi=0;let tot=0,muro=0;
 for(const{r}of vie){const P=r.p,D=[0];for(let i=1;i<P.length;i++)D.push(D[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const L=D.at(-1),at=(s,o)=>{let i=1;while(i<D.length-1&&D[i]<s)i++;const k=Math.min(1,(s-D[i-1])/(D[i]-D[i-1]||1)),A=P[i-1],B=P[i],l=D[i]-D[i-1]||1;return[A[0]+(B[0]-A[0])*k-(B[1]-A[1])/l*o,A[1]+(B[1]-A[1])*k+(B[0]-A[0])/l*o]};
  for(let s=0;s<=L;s+=60){const q=at(s,0);c.stream(q[0],q[1],0,true)}g.world.step();
  for(const o of[0,r.w*.5-.6]){g.camera.taglia();let yaw=null,y=null,F=[];for(let s=1;s<L-3;s+=${vel}*dt){const q=at(s,o),z=at(s+2.5,o),h=Math.atan2(z[0]-q[0],z[1]-q[1]);yaw=yaw===null?h:yaw+wr(h-yaw)*(1-Math.exp(-5*dt));const y0=c.quota(q[0],q[1]);y=y===null?y0:y+Math.max(-.12,Math.min(.12,y0-y));const by=y+.92;if(g.world.intersectionWithShape(V(q[0],by,q[1]),{x:0,y:0,z:0,w:1},new R.Ball(.34),undefined,undefined,undefined,undefined,k=>(!k.parent()||k.parent().isFixed())&&!c.velo?.has(k.handle))){esclusi++;F=[];giri(F);g.camera.taglia();yaw=null;y=null;continue}   // dentro un muro: nel gioco non può succedere
   // il mezzo vero sale un cordolo in più passi
    
    g.camera.esterna({id:'banco',base:V(q[0],by,q[1]),alto:.4,verso:yaw,svolta:0,rapido:6,giro:0,el:.22,lungo:3.9,corto:1.25,avanti:2.2,segue:24,r:.25,dt,scossa:null,interno:V(q[0],y+1.62,q[1])});
    const C=g.cam.position,f=g.cam.getWorldDirection(V());F.push([g.camera.dist,C.y,Math.asin(f.y),s,g.camera.stato&&{...g.camera.stato},q]);tot++;
    const a=V(q[0],by,q[1]),d=C.clone().sub(a),l=d.length();const h2=g.world.castRay(new R.Ray(a,d.divideScalar(l)),l,true,undefined,undefined,undefined,undefined,k=>(!k.parent()||k.parent().isFixed())&&!c.velo?.has(k.handle));if(h2)muro++}
   giri(F)}
  function giri(F){for(let i=12;i<F.length;i++)for(const[k,j,lim]of[['dist',0,.05],['alto',1,.03],['pitch',2,.012]]){const d2=Math.abs(F[i][j]-2*F[i-1][j]+F[i-2][j]);S[k].push(d2);if(d2>lim){forti[k]++;if(dove.length<400)dove.push([r.n+' '+F[i][5].map(v=>v.toFixed(0)),k,d2,['dist','su','alza','dentro'].map(n=>n+' '+[2,1,0].map(j=>F[i-j][4]?.[n]?.toFixed(2)).join('>')).join(' ')])}}}
  await new Promise(r=>setTimeout(r))}
 const q=(a,k)=>a.length?a[a.length*k|0].toFixed(4):0;for(const k in S)S[k].sort((a,b)=>a-b);
 return vie.length+' vie, '+tot+' fotogrammi, esclusi '+esclusi+'\\n'+Object.keys(S).map(k=>k+': p95 '+q(S[k],.95)+' p99 '+q(S[k],.99)+' max '+S[k].at(-1).toFixed(3)+', scatti '+forti[k]).join('\\n')+'\\nocchio con qualcosa davanti: '+muro+'\\n'+dove.sort((a,b)=>b[2]-a[2]).filter((d,i,a)=>a.findIndex(e=>e[0]===d[0])===i).slice(0,14).map(d=>d[0]+' '+d[1]+' '+d[2].toFixed(2)+' '+d[3]).join('\\n')})().catch(e=>'ERR '+e.stack)`)); b.chiudi();
