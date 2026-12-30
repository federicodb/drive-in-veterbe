// Costo di un fotogramma a qualità FISSA e strada fissa, per confronti onesti (niente adattamento). uso: [URL_GIOCO=…] node tools/costo.mjs [mob]
import { apri, sl } from './cdp.mjs';
const mob = process.argv[2] === 'mob'; const b = await apri({ telefono: mob, gioco: true });
await b.ev(`(()=>{const p=__g.renderer.setPixelRatio;__g.renderer.setPixelRatio(${mob ? 1.25 : 1});__g.renderer.setPixelRatio=()=>{};const o=__g.postfx.o.fog;Object.defineProperty(o,'passi',{get:()=>8,set(){}})})()`);
await b.ev(`{const s=document.getElementById('soste');if(s&&s.checked===${process.argv.includes('senza')})s.click()}`);
for (const [n, x, z, dx, dz] of [['Garibaldi', 197, 337, -1, -.13], ['San Sisto', 205, 325, 0, 1], ['Plebiscito', -5, 12, -1, -.3], ['Cairoli', -238, -290, .3, -1], ['Porta Romana', 335, 325, -1, 0], ['Parcheggio', -318, -780, .2, -1]].filter(q => !process.env.PUNTI || process.env.PUNTI.split(',').includes(q[0]))) {
  await b.ev(`__g.day.speed=0;__g.day.set(12.5);__g.spawn(${x},${z});__g.enter('piedi');__g.occhio=m=>{const q=__g.H(${x},${z})+1.8;m.position.set(${x},q,${z});m.lookAt(${x + dx * 10},q-.4,${z + dz * 10})}`); await sl(2500);
  console.log(n, await b.ev(`(()=>{const g=__g,gl=g.renderer.getContext(),px=new Uint8Array(4),T=[];for(let i=0;i<40;i++){const t=performance.now();g.frame(1/60);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);T.push(performance.now()-t)}T.sort((a,b)=>a-b);let c=0;const N=20,t=performance.now();for(let i=0;i<N;i++)g.fleet.update(${x},${z},0,g.cam);c=(performance.now()-t)/N;return T[20].toFixed(1)+' ms (flotta js '+c.toFixed(2)+')'})()`), await b.conta());
}
b.chiudi();
