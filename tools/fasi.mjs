// Una foto per fase, accesa da sola in sequenza (01, poi 02→12 cumulative). → tools/out/shots/fase_*.jpg
import { apri, sl } from './cdp.mjs';
const [l = 'San Pellegrino', h = '17', prima = ''] = process.argv.slice(2); const b = await apri({ gioco: true, w: 960, h: 540 });
console.log(await b.vai(l, +h, 'auto')); await b.ev(`document.getElementById('hud').hidden=true;__g.sim.attiva=false;__g.sim.orbita=false;__g.sim.virtuale=14;${prima};0`); await sl(800);
const K = ['f02', 'f03', 'f04', 'f05', 'f06', 'f07', 'f08', 'f09', 'f10', 'f11', 'f12'];
await b.ev(`for(const k of ${JSON.stringify(K)})__g.postfx.o[k]=false;__g.postfx.o.f01=true;0`); await sl(500); await b.foto('fase_01');
await b.ev(`__g.postfx.o.f01=false;0`); for (const k of K) { await b.ev(`__g.postfx.o.${k}=true;0`); await sl(450); await b.foto('fase_' + k.slice(1)); }
for (const v of ['occlusione', 'velocità']) { await b.ev(`__g.postfx.o.vista='${v}';0`); await sl(400); await b.foto('fase_z' + v.slice(0, 3)); }
b.chiudi();
