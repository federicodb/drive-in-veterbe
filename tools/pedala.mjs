// Bici, moto e persona in movimento: controlla che le pose non derivino. → shots/mv_*.jpg
import { apri, sl } from './cdp.mjs';
const m = process.argv[2] || 'bici', b = await apri({ gioco: true, w: 1200, h: 700 });
await b.vai('Porta Romana', 11, m); await b.ev('__g.key.up=1');
for (let i = 0; i < 3; i++) { await sl(1300); await b.foto('mv_' + m + i); }
await b.ev('__g.key.up=0'); await sl(2500);
if (m === 'piedi') { await sl(4000); console.log('capo rispetto al corpo (rad)', await b.ev(`(()=>{const M=__g.P.piedi.M,q=M.bones.head.getWorldQuaternion(new M.G.quaternion.constructor());return 2*Math.acos(Math.min(1,Math.abs(q.normalize().dot(M.G.quaternion))))})()`)); }
await b.foto('mv_' + m + '3'); b.chiudi();
