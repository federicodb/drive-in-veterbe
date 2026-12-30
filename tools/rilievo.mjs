// Controlli sul rilievo: terreno = fisica, varchi della cinta = passaggi mappati, aree private chiuse, niente in carreggiata.
import { apri } from './cdp.mjs';
const b = await apri({ telefono: process.argv[2] === 'mob', gioco: true });
const r = JSON.parse(await b.ev(`(()=>{const g=__g,c=g.city,K=c.carta,H=g.H,w=g.world,out={err:[]};
 const giu=(x,z)=>{const h=w.castRay({origin:{x,y:H(x,z)+300,z},dir:{x:0,y:-1,z:0}},700,true,undefined,undefined,undefined,undefined,q=>q.shapeType()===7);return h?H(x,z)+300-h.timeOfImpact:null};
 let mx=0,n=0,nul=0;for(let i=0;i<400;i++){const x=K.area[0]+Math.random()*(K.area[2]-K.area[0]),z=K.area[1]+Math.random()*(K.area[3]-K.area[1]),h=giu(x,z);if(h===null){nul++;continue}n++;mx=Math.max(mx,Math.abs(h-H(x,z)))}
 out.terreno={punti:n,senza:nul,scartoMax:+mx.toFixed(3)};
 // ---- cinta: raggio orizzontale ogni 0,4 m
 const varchi=[];const tocca=(x,z,nx,nz,q=1.3)=>{const y=H(x,z)+q;const h=w.castRay({origin:{x:x-nx*2.2,y,z:z-nz*2.2},dir:{x:nx,y:0,z:nz}},4.4,true,undefined,undefined,undefined,undefined,k=>!c.velo.has(k.handle)&&k.shapeType()!==7);return !!h||c.solidAt(x,z)};
 const pas=[...c.porte.map(p=>[p.x,p.z,p.n,Math.max(p.Bl,p.Br)]),...c.varchi.map(p=>[p[0],p[1],'passaggio',1.4])];let metri=0;
 for(const l of K.mura){for(let i=0;i+1<l.length;i++){const a=l[i],e=l[i+1],L=Math.hypot(e[0]-a[0],e[1]-a[1]);if(L<.2)continue;const ux=(e[0]-a[0])/L,uz=(e[1]-a[1])/L;for(let s=.1;s<L;s+=.4){const x=a[0]+ux*s,z=a[1]+uz*s;metri+=.4;if(!tocca(x,z,-uz,ux)&&!tocca(x,z,-uz,ux,2.2)){const p=pas.reduce((m,q)=>{const d=Math.hypot(q[0]-x,q[1]-z);return d<m[0]?[d,q]:m},[1e9]);varchi.push([+x.toFixed(1),+z.toFixed(1),+p[0].toFixed(1),p[1][2],pas.some(q=>Math.hypot(q[0]-x,q[1]-z)<=q[3])])}}}}
 out.cinta={metri:Math.round(metri),varchiAlleP:varchi.filter(v=>v[4]).length,abusivi:varchi.filter(v=>!v[4]),porte:[...new Set(varchi.filter(v=>v[4]).map(v=>v[3]))]};
 // ---- confine: attorno a dieci punti della città, dal lato pubblico non si passa
 let prove=0,buchi=[];for(const [cx,cz] of [[-195,95],[-220,330],[-480,260],[60,-300],[-300,560],[200,300],[400,0],[-400,-450],[-650,250],[450,500]]){c.stream(cx,cz,0,true);w.step();const q=K.confine.flatMap(l=>l.slice(1).map((p,i)=>[l[i],p])).filter(([a,e])=>Math.hypot(a[0]-cx,a[1]-cz)<90&&Math.hypot(a[0]-e[0],a[1]-e[1])>.6);
  for(let i=0;i<q.length;i+=2){const [a,e]=q[i],L=Math.hypot(e[0]-a[0],e[1]-a[1]),x=(a[0]+e[0])/2,z=(a[1]+e[1])/2,nx=-(e[1]-a[1])/L,nz=(e[0]-a[0])/L;prove++;const h=w.castRay({origin:{x:x-nx*.5,y:H(x,z)+.8,z:z-nz*.5},dir:{x:nx,y:0,z:nz}},1,true);if(!h)buchi.push([+x.toFixed(1),+z.toFixed(1)])}}
 out.confine={prove,buchi:buchi.length,es:buchi.slice(0,6)};
 // ---- oggetti in carreggiata
 const dentro=(x,z,p)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])r=!r}return r};
 const asf=(x,z)=>K.sup.some(p=>p.k==='a'&&x>p.b[0]&&x<p.b[2]&&z>p.b[1]&&z<p.b[3]&&dentro(x,z,p.r[0])&&!p.r.slice(1).some(h=>dentro(x,z,h)));
 const via=(x,z,m)=>{const r=c.nearRoad(x,z,r=>r.car);if(!r)return false;const nx=-Math.cos(r.a),nz=Math.sin(r.a),d=(x-r.x)*nx+(z-r.z)*nz-(r.r.o||0);return Math.abs(d)<r.r.w/2-m&&r.d<r.r.w/2+Math.abs(r.r.o||0)};
 out.inStrada={};for(const k in K.arredi)if(k!=='strisce'&&k!=='bollard')out.inStrada[k]=K.arredi[k].filter(p=>via(p[0],p[1],.3)).length+'/'+K.arredi[k].length;out.inStrada.alberi=c.trees.filter(p=>via(p[0],p[1],.3)).length+'/'+c.trees.length;out.soste={totale:K.soste.length,sullAsse:K.soste.filter(p=>{const r=c.nearRoad(p[0],p[1],r=>r.car&&r.kind!=='service');return r&&r.d<1}).length,negliEdifici:K.soste.filter(p=>c.solidAt(p[0],p[1])).length};
 out.negozi=null;out.edifici=c.stats;out.pubblico=c.pub(g.P.piedi.pos.x,g.P.piedi.pos.z);return JSON.stringify(out)})()`));
console.log(JSON.stringify(r, null, 1)); b.chiudi();
