// Stesse inquadrature in due versioni del gioco, per confrontarle affiancate. uso: URL_GIOCO=… node tools/cielo/confronta.mjs nome
import { apri, sl } from '../cdp.mjs'; const b = await apri({ gioco: true, w: 1100, h: 620 });
await b.ev(`__g.day.speed=0;__g.aria.scegli('sereno');__g.aria.vai('sereno',true);{const s=document.createElement('style');s.textContent='body>*:not(canvas):not(:has(canvas)){opacity:0!important}';document.head.append(s)}`);
for (const [n, x, z, dx, dz, ora] of [['1piazza', -113, 437, -.6, -1, 12.5], ['2portico', -121, 433, 1, .9, 12.5], ['3via', -80, 432, -1, .1, 17], ['4plebiscito', -5, 12, -1, -.3, 12.5], ['5garibaldi', 197, 337, -1, -.13, 12.5], ['6cairoli', -238, -290, .3, -1, 9.5]]) {
  await b.ev(`__g.day.set(${ora});__g.spawn(${x},${z});__g.enter('piedi');{const m=new __g.THREE.Vector3(),q=__g.H(${x},${z})+2.2;__g.occhio=c=>{c.position.set(${x},q,${z});c.lookAt(${x + dx * 10},q-.3,${z + dz * 10})}}`); await sl(4500); await b.foto(`cc_${n}_${process.argv[2]}`);
}
console.log('fatto'); b.chiudi();
