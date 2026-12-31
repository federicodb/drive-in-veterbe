// Ultimo filtro sui posti di sosta, con la geometria vera del gioco (carreggiate, terreno, muri): nessuna auto ferma nelle corsie, sugli incroci o su una scarpata.
// uso: soste_controllo.mjs [scrivi]   poi: node tools/percorsi_cuoci.mjs. Senza «scrivi» conta soltanto: dopo la cottura deve dare 0.
import fs from 'fs'; import { gunzipSync, gzipSync } from 'zlib'; import { apri } from './cdp.mjs'; const b = await apri({ gioco: true, w: 320, h: 200 });
const r = JSON.parse(await b.ev(`(()=>{try{self.__fermo=true;const c=__g.city,P=c.carta.soste,C=10,G=new Map(),kk=(x,z)=>Math.floor(x/C)+','+Math.floor(z/C),via=new Map(),motivo=new Array(P.length).fill(null),LU=2.3,LA=.98;
P.forEach((q,i)=>{const k=kk(q[0],q[1]);(G.get(k)||G.set(k,[]).get(k)).push(i)});
const vicini=(x,z)=>{const o=[],a=Math.floor(x/C),b=Math.floor(z/C);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)o.push(...G.get((a+i)+','+(b+j))||[]);return o};
// 1. terreno: le quattro ruote su un piano, non troppo inclinato; niente muri addosso
P.forEach((q,i)=>{const s=Math.sin(q[2]),k=Math.cos(q[2]),h=(l,m)=>c.quota(q[0]+s*l+k*m,q[1]+k*l-s*m),A=h(1.25,.75),B=h(1.25,-.75),D=h(-1.25,.75),E=h(-1.25,-.75),O=h(0,0),p=(A+B-D-E)/5,ro=(A+D-B-E)/3,tw=Math.abs(A+E-B-D)/2,m=(A+B+D+E)/4;
 if(Math.abs(p)>.24||Math.abs(ro)>.2||tw>.16||Math.abs(O-m)>.12||Math.abs(h(2.1,0)-m-p*2.1)>.3||Math.abs(h(-2.1,0)-m+p*2.1)>.3)motivo[i]='scarpata';
 else for(const[l,w]of[[2,.8],[2,-.8],[-2,.8],[-2,-.8],[0,0]])if(c.solidAt(q[0]+s*l+k*w,q[1]+k*l-s*w)){motivo[i]='muro';break}});
// 2. incroci: 5 m liberi (art. 158)
const N=new Map(),nk=p=>Math.round(p[0]*4)+','+Math.round(p[1]*4);for(const r of c.roads)if(r.car&&r.kind!=='service')r.p.forEach((p,i)=>{const n=N.get(nk(p))||{p,k:0,w:0};n.k+=i&&i<r.p.length-1?2:1;n.w=Math.max(n.w,r.w);N.set(nk(p),n)});
for(const n of N.values())if(n.k>2)for(const i of vicini(...n.p))if(!motivo[i]&&Math.hypot(P[i][0]-n.p[0],P[i][1]-n.p[1])<n.w/2+2.6)motivo[i]='incrocio';
// 3. corsie: metro per metro, fra i due cigli deve restare il passaggio; se manca, via l'auto che sporge di più
const grande=/^(motorway|trunk|primary|secondary|tertiary)/;let corti=0;
for(const r of c.roads){if(!r.car||r.p.length<2)continue;const w=r.w,uni=!!r.oneway,L_=r.lanes||1,serv=r.kind==='service',G_=Math.min(w-.1,serv?2.8:uni?(L_>1?L_*2.9:3.1):grande.test(r.kind)&&w>=5.6?5.8:w>=5.6?3.8:3.1),lib=Math.min(w/2-.1,uni&&L_<2||serv?.35:grande.test(r.kind)&&w>=5.6?2.2:w>=5.6?1.2:.6),o=r.o||0;
 for(let i=0;i+1<r.p.length;i++){const a=r.p[i],b=r.p[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
  for(let s=0;s<=L;s+=Math.min(1,L)){const x=a[0]+ux*s-uz*o,z=a[1]+uz*s+ux*o,y=c.quota(x,z,r);let nn=null;
   for(let giro=0;giro<8;giro++){let da=-w/2,a_=w/2,ia=-1,ib=-1,buca=-1,bq=0;
    for(const j of nn||(nn=vicini(x,z))){if(motivo[j])continue;const q=P[j],dx=q[0]-x,dz=q[1]-z;if(dx*dx+dz*dz>81||Math.abs(c.quota(q[0],q[1])-y)>2)continue;const S=Math.sin(q[2]),K=Math.cos(q[2]);
     // taglio della trasversale (direzione n=(-uz,ux)) col rettangolo dell'auto
     let lo=-1e9,hi=1e9;const l0=-(dx*S+dz*K),m0=-(dx*K-dz*S),dl=-uz*S+ux*K,dm=-uz*K-ux*S;for(const[p,d,h]of[[l0,dl,LU],[m0,dm,LA]]){if(Math.abs(d)<1e-6){if(Math.abs(p)>h){lo=1;hi=0}}else{const t=(-h-p)/d,u=(h-p)/d;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u))}}
     if(lo>=hi||hi<-w/2||lo>w/2)continue;if(lo<lib&&hi>-lib){const v=Math.min(hi+lib,lib-lo);if(v>bq){bq=v;buca=j}continue}
     if(lo>=0){if(lo<a_){a_=lo;ib=j}}else if(hi>da){da=hi;ia=j}}
    if(buca>=0){motivo[buca]='in corsia';continue}
    if(a_-da>=G_||ia<0&&ib<0)break;motivo[ia<0?ib:ib<0?ia:-da<a_?ia:ib]='non resta il passo'}
  }}}
const n={};motivo.forEach((m,i)=>{if(m)n[m]=(n[m]||0)+1});return JSON.stringify({tot:P.length,n,via:motivo.map((m,i)=>m?P[i].slice(0,3).map(v=>+v.toFixed(2)).join():0).filter(Boolean)})}catch(e){return JSON.stringify({err:e.stack})}})()`));
if (r.err) { console.log(r.err); b.chiudi(); process.exit(1); } console.log('posti', r.tot, 'da togliere', r.via.length, JSON.stringify(r.n), 'restano', r.tot - r.via.length);
if (process.argv[2] === 'scrivi') { const f = new URL('../public/data/' + (process.env.CARTA || 'viterbo-carta.bin'), import.meta.url), d = JSON.parse(gunzipSync(fs.readFileSync(f))); const v = r.via.map(k => k.split(',').map(Number)), n = d.soste.length; d.soste = d.soste.filter(q => !v.some(k => Math.hypot(k[0] - q[0] / d.s, k[1] - q[1] / d.s) < .03)); if (Math.abs(n - d.soste.length - r.via.length) > 5) throw Error(`tolti ${n - d.soste.length} invece di ${r.via.length}`);      /* qualche posto nasce nel codice e non sta nella carta */ fs.writeFileSync(f, gzipSync(JSON.stringify(d), { level: 9 })); console.log('scritta', d.soste.length); }
b.chiudi();
