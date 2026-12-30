// Il gatto sui tetti: da molti punti del centro si salta contro il muro più vicino, si sale e si prova a passare di tetto in tetto. uso: tetti.mjs [quanti] [foto]
import { apri } from './cdp.mjs'; const N = +(process.argv[2] || 24), b = await apri({ gioco: true, w: 1280, h: 720 });
const r = await b.ev(`(async()=>{const g=__g,c=g.city,G=g.P.gatto,out=[];self.__fermo=true;g.day.speed=0;g.day.set(11);const f=(n,q)=>{for(let i=0;i<n;i++){q?.(i);g.frame(1/60,false)}};
 const K=g.key;self.K_=K;let s=5;const R=()=>(s=(s*16807)%2147483647)/2147483647;const strade=[];for(let i=0;i<4000&&strade.length<${N};i++){const x=-520+R()*560,z=-420+R()*780;if(c.pub?.(x,z)>0)strade.push([x,z])}
 g.enter('gatto');
 for(const[x,z]of strade){c.stream(x,z,0,true);const y=c.quota?c.quota(x,z):c.H?.(x,z);G.place(new g.THREE.Vector3(x,y,z),0);f(3);
  let best=null;for(let a=0;a<6.28;a+=.3){const h_=g.world.castRayAndGetNormal(new g.RAPIER.Ray({x,y:G.pos.y+.4,z},{x:Math.sin(a),y:0,z:Math.cos(a)}),12,true,undefined,undefined,undefined,G.w.b),r=h_&&Math.abs(h_.normal.y)<.3?h_.timeOfImpact:0;if(r&&(!best||r<best[0]))best=[r,a]}
  if(!best){out.push([x|0,z|0,'nessun muro']);continue}
  G.place(new g.THREE.Vector3(x,y,z),best[1]);K.up=1;let sali=0,t0=0;f(300,i=>{const st=G.stato;K.act=(st==='muro'&&i%20<3)?1:0;if(st==='sale')sali++;if(st==='tetto'){K.up=0}});K.up=K.act=0;f(20);
  const q=G.pos.clone(),alt=q.y-c.quota(q.x,q.z,-50),su=G.stato==='tetto';let salti=0,giu=0,prima='';
  if(su){K.up=1;f(420,i=>{const st=G.stato,sa=G.salto;K.lt=(i%240)>200?1:0;K.act=sa==='tetto'&&i%14<3?1:0;if(K.act&&prima!=='x'){salti++;prima='x'}else if(!K.act)prima=''});K.up=K.act=K.lt=0;K.up=1;let ok='';f(700,i=>{const sa=G.salto;K.rt=i%200>150?1:0;if(!giu&&G.giu&&i>60)giu=G.scendi()?1:0;if(giu&&!ok&&G.stato===''&&!G.S.air){ok='in strada';K.up=0}});K.up=K.rt=K.act=0;giu=giu?ok||'sceso?':'nessun bordo'}
  out.push([x|0,z|0,su?'su':'GIU',+(best[0]).toFixed(1),+(sali/60).toFixed(1)+'s',+(q.y-y).toFixed(1)+'m','salti '+salti,giu,G.stato])}
 return JSON.stringify(out)})()`);
for (const x of JSON.parse(r)) console.log(x.join('  ')); b.chiudi();
