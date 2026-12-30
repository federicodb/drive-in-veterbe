// Foto da punti dati: x,z,verso in gradi (0 = nord, 90 = est),altezza,campo:nome … (un solo caricamento)
import { apri } from './cdp.mjs'; const b = await apri({ gioco: true, w: 1408, h: 791 });
await b.ev(`(()=>{const s=document.createElement('style');s.textContent='#hud,#hud *{opacity:0!important}';document.head.append(s);const g=__g;g.day.speed=0;g.day.set(${process.env.ORA || 10.5});g.aria.scegli('sereno');g.aria.vai('sereno',true);g.enter('piedi');self.__fermo=true})()`);
for (const a of process.argv.slice(2)) { const [q, n] = a.split(':'), [x, z, v = 0, h = 1.7, f = 65, su = 0] = q.split(',').map(Number);
  await b.ev(`(async()=>{const g=__g,y=g.city.quota(${x},${z});g.P.piedi.place(new g.THREE.Vector3(${x - Math.sin(v / 57.3) * 3},y,${z + Math.cos(v / 57.3) * 3}),0);g.occhio=c=>{c.position.set(${x},y+${h},${z});c.fov=${f};c.updateProjectionMatrix();c.lookAt(${x}+Math.sin(${v / 57.3})*10,y+${h}+${su / 5.7},${z}-Math.cos(${v / 57.3})*10)};g.city.stream?.(${x},${z},0,true);for(let i=0;i<12;i++){g.frame(1/30,false);await new Promise(r=>setTimeout(r,10))}g.frame(1/30,true);g.frame(1/30,true)})()`); await b.foto(n); console.log(n); }
b.chiudi();
