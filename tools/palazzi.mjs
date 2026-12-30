// Esporta i dati rilevati dei palazzi da modellare in Blender: impronta, quote, suolo lungo ogni lato, vicini. uso: palazzi.mjs <indice...>
import { apri } from './cdp.mjs'; import fs from 'fs'; const I = process.argv.slice(2).map(Number), b = await apri({ gioco: true, w: 500, h: 300 });
const j = JSON.parse(await b.ev(`(()=>{const g=__g,C=g.city,r=v=>+v.toFixed(3),I=${JSON.stringify(I)},base=q=>({i:C.B.indexOf(q),c:[r(q.cx),r(q.cz)],o:q.o.map(p=>p.map(r)),buchi:q.holes.map(h=>h.map(p=>p.map(r))),gMin:r(q.gMin),gMax:r(q.gMax),top:r(q.topY)});
const P=I.map(i=>{const q=C.B[i],d=base(q);d.suolo=q.o.map((p,k)=>{const e=q.o[(k+1)%q.o.length],n=Math.max(1,Math.ceil(Math.hypot(e[0]-p[0],e[1]-p[1])/1));return Array.from({length:n+1},(_,t)=>r(C.quota(p[0]+(e[0]-p[0])*t/n,p[1]+(e[1]-p[1])*t/n)))});return d});
const V=C.B.filter(q=>!I.includes(C.B.indexOf(q))&&P.some(p=>Math.hypot(p.o[0][0]-q.cx,p.o[0][1]-q.cz)<60)).map(base);
return JSON.stringify({palazzi:P,vicini:V,lampioni:(C.carta.arredi.street_lamp||[]).filter(l=>P.some(p=>Math.hypot(p.o[0][0]-l[0],p.o[0][1]-l[1])<50))})})()`));
fs.writeFileSync(new URL('./blender/palazzi_rilievo.json', import.meta.url), JSON.stringify(j));
fs.writeFileSync(new URL('../src/palazzi.dati.js', import.meta.url), '// Scritto da tools/palazzi.mjs: baricentro (m) degli edifici della carta che hanno un modello proprio.\nexport default ' + JSON.stringify(Object.fromEntries(j.palazzi.map(p => [p.i, p.c]))) + ';\n');
console.log(j.palazzi.length, 'palazzi', j.vicini.length, 'vicini', j.lampioni.length, 'lampioni');
b.chiudi();
