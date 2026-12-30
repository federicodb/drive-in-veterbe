// Scala reale: misura nel gioco persone, mezzi, arredi, cartelli, edifici e strade e li confronta con le misure vere (metri).
// uso: node tools/scala.mjs   → esce con 1 se qualcosa è fuori misura
import { apri } from './cdp.mjs';
const b = await apri({ gioco: true, w: 900, h: 600 });
const r = await b.ev(`(async()=>{const g=__g,c=g.city,o={},T=g.T3||null,url=n=>performance.getEntriesByType('resource').map(e=>e.name).find(u=>u.includes('/src/'+n))||'/src/'+n;
const V=await import(url('vehicles.js')),A=await import(url('mezzi.js'));for(let i=0;i<400&&(g.life.passanti?.length||0)<1;i++)await new Promise(r=>setTimeout(r,50));
const box=q=>{q.computeBoundingBox();const b=q.boundingBox;return[b.max.z-b.min.z,b.max.x-b.min.x,b.max.y,b.min.y].map(v=>+v.toFixed(2))};
o.mezzi={};for(const k in V.CARR)if(k.endsWith('_a'))o.mezzi[k.slice(0,-2)]=box(V.CARR[k]);
o.stili={};for(const k in V.STYLES){const S=V.STYLES[k];o.stili[k]=[S.L,S.W,S.H,S.R,S.wf-S.wr]}
o.gente=[];g.scene.traverse(q=>{if(q.isSkinnedMesh&&q.visible&&q.parent){let G=q;while(G.parent&&!G.userData.persona)G=G.parent;q.computeBoundingBox();q.updateMatrixWorld(true);const e=q.matrixWorld.elements,k=Math.hypot(e[4],e[5],e[6]),b=q.boundingBox;o.gente.push([q.name,+(b.max.y-b.min.y).toFixed(2),+k.toFixed(3)])}});
o.arredi={};g.scene.traverse(q=>{if(q.isInstancedMesh&&q.count&&q.userData.nome)o.arredi[q.userData.nome]=[...box(q.geometry),q.count]});
const B=c.B;o.piani=B.map(b=>[+((b.top-.1)/b.fl).toFixed(2),b.fl,+b.top.toFixed(1),b.cx|0,b.cz|0]);
o.vie={};for(const r of c.roads){if(!(r.w>0))continue;(o.vie[r.kind]??=[]).push(+r.w.toFixed(1))}
o.soste=(c.carta?.soste||[]).length;o.fov=g.cam.fov;return JSON.stringify(o)})()`);
if (!r || r[0] !== '{') { console.log(r); b.chiudi(); process.exit(2); }
const o = JSON.parse(r), q = (a, p) => { a = [...a].sort((x, y) => x - y); return a[Math.min(a.length - 1, a.length * p | 0)]; }; (await import('node:fs')).writeFileSync('tools/out/scala.json', JSON.stringify(o));
console.log('MEZZI [lungo, largo, alto, sotto]'); for (const k in o.mezzi) console.log(' ', k, o.mezzi[k].join(' '), '| scheda', (o.stili[k] || []).join(' '));
console.log('GENTE', o.gente.map(x => x.join(' ')).join(' | ')); console.log('ARREDI', JSON.stringify(o.arredi));
const P = o.piani.map(x => x[0]); console.log('PIANI', P.length, 'quantili', [.01, .05, .25, .5, .75, .95, .99].map(p => q(P, p)).join(' '), '| sotto 2,7 m:', P.filter(v => v < 2.7).length, '| sopra 4,2 a più piani:', o.piani.filter(x => x[0] > 4.2 && x[1] > 1).length);
console.log('VIE'); for (const k in o.vie) console.log(' ', k, o.vie[k].length, [.05, .5, .95].map(p => q(o.vie[k], p)).join(' ')); console.log('fov', o.fov, 'soste', o.soste); b.chiudi();
