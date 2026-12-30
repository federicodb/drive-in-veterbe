// Passanti e giocatore nel gioco vero: foto ravvicinata dei più vicini, camminata e corsa. uso: node tools/passanti.mjs [mob] luogo ora
import { apri, sl } from './cdp.mjs';
const a = process.argv.slice(2), mob = a[0] === 'mob' && a.shift(); const b = await apri({ telefono: !!mob, gioco: true }), pre = mob ? 'mob_' : '';
console.log(await b.vai(a[0] || 'Plebiscito', +(a[1] || 11)), await b.conta());
const tasto = (t, c) => b.ev(`__g.key.${c}=${t === 'keydown' ? 1 : 0}`);
await b.foto(pre + 'p0'); await tasto('keydown', 'up'); await sl(1500); await b.foto(pre + 'p1'); await tasto('keydown', 'run'); await sl(1300); await b.foto(pre + 'p2'); await tasto('keyup', 'run'); await tasto('keyup', 'up'); await sl(900);
console.log(await b.ev(`(()=>{const L=__g.life?.peds;if(!L)return 'niente life';const p=__g.scene;return JSON.stringify({n:L.length,visibili:L.filter(e=>e.m.G.visible).length,lod:L.map(e=>e.m.lod).join('')})})()`), await b.conta());
console.log('fps', await b.ev(`new Promise(r=>{let n=0;const t=performance.now();const f=()=>++n===60?r((60000/(performance.now()-t)).toFixed(1)+' pr '+__g.renderer.getPixelRatio()):requestAnimationFrame(f);f()})`));
// inquadratura forzata sul passante più vicino
console.log(await b.ev(`(()=>{const g=__g,L=g.life.peds.filter(e=>e.m.G.visible);const q=g.life.pp||null;const c=g.cam||g.camera;const e=L.sort((a,b)=>a.m.G.position.distanceTo(c.position)-b.m.G.position.distanceTo(c.position))[0];if(!e)return 'nessuno';e.sosta=9;const P=e.m.G.position;g.spawn(P.x+Math.sin(e.yaw)*3,P.z+Math.cos(e.yaw)*3);return 'vicino '+P.x.toFixed(0)+','+P.z.toFixed(0)})()`)); await sl(2500); await b.foto(pre + 'p3');
b.chiudi();
