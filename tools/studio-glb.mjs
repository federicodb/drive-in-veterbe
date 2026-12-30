// Provino di un GLB qualsiasi servito dal server di sviluppo. uso: node tools/studio-glb.mjs /assets-src/x.glb prefisso [distanza]
import { apri } from './cdp.mjs';
const [f, pre, k = 1.6] = process.argv.slice(2), b = await apri({ url: 'http://localhost:5173/data/viterbo-shops.json' });
const o = await b.ev(`(async()=>{const V='?'+Date.now();const {studio}=await import('/tools/studio.js'+V);const s=await studio(1000,620),T=s.T;const {loadModel}=await import('/src/assets.js');const g=(await loadModel('../../..${f}'.replace('.glb','')).catch(e=>{throw e})).scene;
const B=new T.Box3().setFromObject(g),c=B.getCenter(new T.Vector3()),z=B.getSize(new T.Vector3()),m=Math.max(z.x,z.y,z.z);g.position.sub(c).multiplyScalar(4/m);g.scale.multiplyScalar(4/m);g.position.y+=z.y*2/m;g.traverse(o=>{if(o.isMesh){o.castShadow=true}});s.S.add(g);
const y=z.y*2/m,d=${k}*4;return JSON.stringify([s.scatto(.7,d,y+1.6,y),s.scatto(1.57,d,y+.3,y),s.scatto(3.8,d,y+2.6,y),s.scatto(0,.1,d*1.2,y)])})().catch(e=>'ERR '+e.stack)`);
if (o?.[0] !== '[') console.log(o); else JSON.parse(o).forEach((d, i) => b.salva(pre + i, d)); b.chiudi();
