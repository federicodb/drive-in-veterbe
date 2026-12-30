// Fotografie del gatto che si arrampica e salta tra i tetti: tettifoto.mjs x z → tools/out/shots/tetto0..4.jpg
import { apri } from './cdp.mjs'; const [x, z] = process.argv.slice(2).map(Number), b = await apri({ gioco: true, w: 1280, h: 720 });
const corri = (n, su) => b.ev(`(()=>{const g=__g,K=g.key,G=g.P.gatto;let i=0;for(;i<${n};i++){(${su})(G,K,i,g);if(self.ALT){self.ALT=0;break}g.frame(1/60,false)}for(let k=0;k<3;k++)g.frame(1/60,true);const e=document.getElementById('azioni');return [G.stato,G.salto,i,...G.pos.toArray().map(v=>+v.toFixed(2)),e.hidden?'(nascosto)':e.innerText.replace(/\\s+/g,' ')].join(' ')})()`);
console.log(await b.ev(`(()=>{const g=__g,c=g.city,G=g.P.gatto;self.__fermo=true;g.day.speed=0;g.day.set(11);g.enter('gatto');c.stream(${x},${z},0,true);const y=c.quota(${x},${z});G.place(new g.THREE.Vector3(${x},y,${z}),0);g.frame(1/60,false);g.frame(1/60,false);let m=[99,0];for(let a=0;a<6.28;a+=.15){const h=g.world.castRayAndGetNormal(new g.RAPIER.Ray({x:${x},y:y+.4,z:${z}},{x:Math.sin(a),y:0,z:Math.cos(a)}),14,true,undefined,undefined,undefined,G.w.b);if(h&&Math.abs(h.normal.y)<.3&&h.timeOfImpact<m[0])m=[h.timeOfImpact,a]}G.place(new g.THREE.Vector3(${x},y,${z}),m[1]);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyV'}));return m.join(' ')})()`));
let n = 0; const f = async t => { console.log(n, t); await b.foto('tetto' + n++); };
await f(await corri(300, `(G,K)=>{K.up=1;if(G.stato==='muro'){K.up=0;self.ALT=1}}`));
await f(await corri(35, `(G,K,i)=>{K.act=i<3}`)); await f(await corri(35, `(G,K,i)=>{K.act=0}`)); await f(await corri(24, `(G,K,i)=>{}`));
await f(await corri(400, `(G,K,i)=>{K.act=0;if(G.stato==='tetto'&&i>5)self.ALT=1}`));
if (!process.env.SALE) await f(await corri(900, `(G,K,i)=>{K.up=1;K.lt=0;K.rt=i%300>250;if(G.salto==='tetto'){self.ALT=1}}`));
if (!process.env.SALE) await f(await corri(22, `(G,K,i)=>{K.act=i<3}`));
if (!process.env.SALE) await f(await corri(90, `(G,K,i)=>{K.act=0;K.up=0}`)); b.chiudi();
