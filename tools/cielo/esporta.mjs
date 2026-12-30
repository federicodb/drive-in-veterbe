// Esporta dal gioco i volumi di un quartiere (terreno, edifici, archi) per cuocere la luce del cielo. uso: URL_GIOCO=… node tools/cielo/esporta.mjs x z uscita.json
import fs from 'fs'; import { apri, sl } from '../cdp.mjs';
const [x, z] = process.argv.slice(2, 4).map(Number), out = process.argv[4], b = await apri({ gioco: true, w: 900, h: 500 });
await b.ev(`__g.spawn(${x},${z});__g.enter('piedi')`); await sl(9000);   // gli archi vicini si costruiscono solo attorno a chi gioca
const r = await b.ev(`(()=>{const g=__g,c=g.city,R=350,X=${x},Z=${z},T=[];for(let j=0;j<=2*R;j++)for(let i=0;i<=2*R;i++)T.push(Math.round(g.H(X-R+i,Z-R+j)*50));
const B=c.B.filter(b=>b.bb[2]>X-R&&b.bb[0]<X+R&&b.bb[3]>Z-R&&b.bb[1]<Z+R);
const sotto=b=>{const rc=new g.THREE.Raycaster(),L=[];for(const[u,v]of[[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8]]){const h=g.H(b.cx+u,b.cz+v);rc.set(new g.THREE.Vector3(b.cx+u,h+1.2,b.cz+v),new g.THREE.Vector3(0,1,0));rc.far=25;let m=1e9;c.root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.position){const s=[].concat(o.material)[0],v0=s?.side;if(s)s.side=2;try{for(const q of rc.intersectObject(o,false))m=Math.min(m,q.point.y-h)}catch{}if(s)s.side=v0}});if(m<1e8)L.push(+m.toFixed(2))}return L};
return JSON.stringify({x:X,z:Z,r:R,t:T,mura:(c.carta.mura||[]).filter(l=>l.some(p=>Math.abs(p[0]-X)<R&&Math.abs(p[1]-Z)<R)),muri:c.carta.muri.filter(m=>m.p.some(p=>Math.abs(p[0]-X)<R&&Math.abs(p[1]-Z)<R)),
b:B.map(b=>({o:b.o,h:b.holes,y:b.topY,g:b.gMin,m:b.gMax,a:!!b.arco,l:b.leggero||0,s:b.arco&&Math.hypot(b.cx-X,b.cz-Z)<210?sotto(b):0}))})})()`);
if (!r?.startsWith('{')) { console.log(r); b.chiudi(); } fs.writeFileSync(out, r); const j = JSON.parse(r);
console.log('edifici', j.b.length, 'archi', JSON.stringify(j.b.filter(q => q.s).map(q => [+(q.y - q.g).toFixed(1), Math.round(q.o[0][0]), Math.round(q.o[0][1]), q.s])), 'leggeri', j.b.filter(q => q.l).length, 'mura', j.mura.length, 'muri', j.muri.length, JSON.stringify(j.muri.slice(0, 3)));
b.chiudi();
