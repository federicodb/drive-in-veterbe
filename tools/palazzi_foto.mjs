// Inquadrature fisse dei palazzi modellati, per il confronto prima/dopo. uso: palazzi_foto.mjs <prefisso> [senza] [nome,nome]   → tools/out/shots
import { apri, sl } from './cdp.mjs';
const [, , pre = 'pal', senza, solo] = process.argv, b = await apri({ url: (process.env.URL_GIOCO || 'http://localhost:4174/') + (senza === 'senza' ? '?senzapalazzi' : ''), gioco: true, w: 1100, h: 730 });
const V = { foto: [197, 337, 1.7, 120, 327, 3.2, 11, 47], alto: [199, 338, 1.7, 180, 331, 9, 14.5, 60], sud: [186, 322, 1.7, 172, 338, 7, 14.5, 65], nord: [160, 338, 1.7, 184, 322, 8, 10, 62], lontano: [120, 325, 1.7, 197, 337, 5, 16, 40], sera: [197, 337, 1.7, 120, 327, 3.2, 20.6, 47], volo: [225, 372, 45, 185, 330, 5, 11, 50] };
for (const [n, [x, z, h, tx, tz, ty, ora, fov]] of Object.entries(V)) {
  if (solo && !solo.split(',').includes(n)) continue;
  await b.ev(`(()=>{const g=__g;g.day.speed=0;g.day.set(${ora});g.spawn(${x},${z});g.enter('piedi');g.P.piedi.M.G.scale.setScalar(.001);for(const i of['hud','segni']){const e=document.getElementById(i);if(e)e.style.display='none'}g.segnali.nastro.material.visible=false;g.auto.A.G.visible=false;g.occhio=m=>{m.position.set(${x},g.H(${x},${z})+${h},${z});m.fov=${fov};m.updateProjectionMatrix();m.lookAt(${tx},g.H(${x},${z})+${ty},${tz})};return 1})()`);
  await sl(n === 'sera' ? 4000 : 2500); await b.foto(pre + '-' + n); console.log(n, await b.conta());
}
b.chiudi();
