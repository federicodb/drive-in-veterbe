// Foto della scia dei fanali di notte: rettilineo e curva stretta, dalla telecamera di gioco. uso: scia_foto.mjs [mezzo]
import { apri } from './cdp.mjs'; const id = process.argv[2] || 'special', b = await apri({ gioco: true, w: 1280, h: 720 });
await b.ev(`(()=>{const g=__g;self.__fermo=true;g.day.speed=0;g.day.set(21.5);const M=g.P.moto;M.monta('${id}');g.enter('moto')})()`);
for (const [n, tasto, da, kmh] of [['dritto', '', 0, 190], ['curva', 'KeyA', 50, 120], ['stretta', 'KeyD', 40, 80]]) {
  console.log(n, await b.ev(`(async()=>{const g=__g,T=g.THREE,M=g.P.moto,x=250,z=440;M.place(new T.Vector3(x,g.city.quota(x,z),z),0);g.city.stream(x,z,0,true);const k=t=>'${tasto}'&&dispatchEvent(new KeyboardEvent(t,{code:'${tasto}',key:'${tasto}'.slice(3).toLowerCase(),bubbles:true}));let f=0;for(let i=0;i<75;i++){if(i===${da})k('keydown');M.velocita=${kmh}/3.6;g.frame(1/60,true)}const s=g.scene.getObjectByName('scie');k('keyup');return JSON.stringify({v:M.S.v*3.6|0,visibile:s.visible})})()`)); await b.foto('scia_' + n); }
b.chiudi();
