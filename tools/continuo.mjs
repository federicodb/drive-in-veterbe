// Continuità del suolo: attorno ai punti dati confronta la superficie che si vede (triangoli) con quella che si calpesta (collisioni) ogni PASSO metri.
// Segnala i buchi (niente sotto i piedi alla vista) e i dislivelli oltre 8 cm. uso: continuo.mjs [ponti | x,z,raggio …]  (PASSO, PROFILO, PARTE=i/n)
import { apri } from './cdp.mjs'; const PASSO = +(process.env.PASSO || .5), [parte, parti] = (process.env.PARTE || '0/1').split('/').map(Number);
const b = await apri({ gioco: true, w: 480, h: 300 }); await b.ev(`__g.day.speed=0;0`);
let L = process.argv.slice(2).filter(a => a !== 'ponti').map(a => a.split(',').map(Number)); if (!L.length) L = JSON.parse(await b.ev(`JSON.stringify(__g.city.carta.ponti.map(p=>{let a=1e9,c=1e9,d=-1e9,e=-1e9;for(const[x,z]of p.r){a=Math.min(a,x);d=Math.max(d,x);c=Math.min(c,z);e=Math.max(e,z)}return[(a+d)/2,(c+e)/2,Math.min(40,Math.hypot(d-a,e-c)/2+8)]}))`)); L = L.filter((_, i) => i % parti === parte);
let tot = 0, male = 0;
for (const [x, z, r = 25] of L) {
  const o = JSON.parse(await b.ev(`(()=>{const g=__g,c=g.city,T=g.THREE,x0=${x},z0=${z},r=${r};g.spawn(x0,z0);g.enter('piedi');for(let i=0;i<6;i++){c.stream(x0,z0,0,true)}g.frame(1/60,true);g.world.step?.();
    const M=[];c.root.traverseVisible(m=>{if(!m.isMesh||m.material.transparent&&m.material.opacity<.5||!m.geometry.attributes.position)return;if(!m.frustumCulled){M.push(m);return}const s=m.geometry.boundingSphere||(m.geometry.computeBoundingSphere(),m.geometry.boundingSphere),q=m.localToWorld(s.center.clone());if(Math.hypot(q.x-x0,q.z-z0)<s.radius+r)M.push(m)});
    // indice dei soli triangoli rivolti in su, a celle di un metro
    const G=new Map(),A=new T.Vector3(),B=A.clone(),C=A.clone(),k=(i,j)=>i*100003+j;
    for(const m of M){const p=m.geometry.attributes.position,I=m.geometry.index,n=I?I.count:p.count,dr=m.geometry.drawRange,fine=Math.min(n,dr.start+dr.count),due=m.material.side===2;for(let t=dr.start;t+2<fine;t+=3){const a=I?I.getX(t):t,b=I?I.getX(t+1):t+1,d=I?I.getX(t+2):t+2;A.fromBufferAttribute(p,a);B.fromBufferAttribute(p,b);C.fromBufferAttribute(p,d);m.localToWorld(A);m.localToWorld(B);m.localToWorld(C);
      const nx=(B.y-A.y)*(C.z-A.z)-(B.z-A.z)*(C.y-A.y),ny=(B.z-A.z)*(C.x-A.x)-(B.x-A.x)*(C.z-A.z),nz=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);if(!due&&ny<=1e-7||Math.abs(ny)<.15*Math.hypot(nx,ny,nz))continue;
      const X=[A.x,B.x,C.x],Z=[A.z,B.z,C.z],i0=Math.floor(Math.max(x0-r,Math.min(...X))),i1=Math.floor(Math.min(x0+r,Math.max(...X))),j0=Math.floor(Math.max(z0-r,Math.min(...Z))),j1=Math.floor(Math.min(z0+r,Math.max(...Z)));const q=[A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z];for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const h=k(i,j);let l=G.get(h);if(!l)G.set(h,l=[]);l.push(q)}}}
    const alt=(x,z)=>{const o=[];for(const q of G.get(k(Math.floor(x),Math.floor(z)))||[]){const d=(q[5]-q[8])*(q[0]-q[6])+(q[6]-q[3])*(q[2]-q[8]);if(Math.abs(d)<1e-9)continue;const u=((q[5]-q[8])*(x-q[6])+(q[6]-q[3])*(z-q[8]))/d,v=((q[8]-q[2])*(x-q[6])+(q[0]-q[6])*(z-q[8]))/d;if(u<-1e-4||v<-1e-4||u+v>1.0001)continue;o.push(u*q[1]+v*q[4]+(1-u-v)*q[7])}return o};
    const R=g.RAPIER,E=[];let n=0;for(let x=x0-r;x<=x0+r;x+=${PASSO})for(let z=z0-r;z<=z0+r;z+=${PASSO}){const X=x+.013,Z=z+.017;if(Math.hypot(X-x0,Z-z0)>r||!c.pub(X,Z)||c.vista.solido(X,Z))continue;
      let y=c.carta.maxH+30,livelli=[];for(let s=0;s<12;s++){const h=g.world.castRayAndGetNormal(new R.Ray({x:X,y,z:Z},{x:0,y:-1,z:0}),400,true,undefined,undefined,undefined,undefined,q=>!q.parent()||q.parent().isFixed());if(!h)break;const q=y-h.timeOfImpact;if(h.normal.y>.7&&!livelli.some(l=>l-q<.8))livelli.push(q);y=q-.02}
      if(!livelli.length)continue;n++;const v=alt(X,Z);for(const q of livelli){let m=9;for(const w of v)if(Math.abs(w-q)<Math.abs(m))m=w-q;if(Math.abs(m)>.08)E.push([+X.toFixed(1),+Z.toFixed(1),+(q+c.carta.base).toFixed(2),+m.toFixed(2)])}}
    return JSON.stringify({n,m:M.length,E})})()`));
  tot += o.n; male += o.E.length; const buchi = o.E.filter(e => Math.abs(e[3]) > 1.5); if (o.E.length || L.length < 4) console.log(`${x.toFixed(0)},${z.toFixed(0)} r${r.toFixed(0)}: ${o.n} punti, ${o.E.length} discordanti (${buchi.length} buchi)`, JSON.stringify(o.E.filter((_, i) => i % Math.ceil(o.E.length / 10) === 0)));
}
console.log(`totale ${tot} punti, ${male} discordanti`); b.chiudi();
