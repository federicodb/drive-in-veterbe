// Vie carrabili che il rilievo regionale non vede (gallerie, sotto i ponti, strade costruite dopo): in OpenStreetMap sono aperte alle auto, nella carta erano finite chiuse.
// Le riapre solo se nel gioco sono davvero libere (niente muri a 1,3 m dall'asse, suolo pubblico, niente salti) e con la larghezza misurata. In più: sensi unici più recenti di OpenStreetMap, da ordinanze.
// uso: node tools/riapri.mjs [scrivi]   → poi: carreggiate_cuoci, soste_controllo scrivi, percorsi_cuoci
import fs from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib'; import { apri } from './cdp.mjs';
const CHIUSE = /Fontanella di Sant'Angelo/;     // OSM: access=no
// [nome, verso (dx, dz) di marcia, riquadro x0 z0 x1 z1, fonte]
const SENSI = [
  ['Via della Pila', 1, 0, [620, 320, 750, 370], 'ordinanza 316 del 20-5-2026: da via Sabotino verso via Monte Bianco'],
  ['Via Castel di Fano', 1, .6, [-710, 760, -565, 860], 'ordinanza di maggio 2026: da via di Vico Squarano verso piazza dei Castelli'],
  ['Via dei Monti Cimini', -1, -.7, [1386, 401, 1499, 485], 'segnalato da chi ci abita (30-12-2026): si scende soltanto, verso via Ippolito Nievo'],
  ['Via dei Monti Cimini', 1, -.6, [1270, 540, 1506, 700], 'segnalato da chi ci abita (30-12-2026): da via della Pila si sale soltanto, verso nord-est'],
];
const b = await apri({ gioco: true, w: 400, h: 300 });
const M = JSON.parse(await b.ev(`(()=>{self.__fermo=true;const c=__g.city,o={};c.roads.forEach((r,i)=>{if(r.car||!/^(trunk|primary|secondary|tertiary|unclassified|residential|living_street)$/.test(r.kind))return;let n=0,sol=0,salto=0,fuori=0;const W=[];for(let k=0;k+1<r.p.length;k++){const a=r.p[k],q=r.p[k+1],l=Math.hypot(q[0]-a[0],q[1]-a[1]);if(l<.5)continue;const nx=-(q[1]-a[1])/l,nz=(q[0]-a[0])/l;let hp=null;for(let s=0;s<=l;s++){const x=a[0]+(q[0]-a[0])*s/l,z=a[1]+(q[1]-a[1])*s/l;n++;if([0,-1.3,1.3].some(d=>c.solidAt(x+nx*d,z+nz*d)))sol++;if(c.pub(x,z)!==1)fuori++;const h=c.quota(x,z);if(hp!==null)salto=Math.max(salto,Math.abs(h-hp));hp=h;let u=0,v=0;while(u<8&&c.pub(x+nx*u,z+nz*u)===1&&!c.solidAt(x+nx*u,z+nz*u))u+=.25;while(v<8&&c.pub(x-nx*v,z-nz*v)===1&&!c.solidAt(x-nx*v,z-nz*v))v+=.25;W.push(u+v)}}W.sort((a,b)=>a-b);o[i]={n,sol,salto,fuori,w:W[Math.floor(W.length*.3)]||0,n0:r.n,p:r.p[0]}});return JSON.stringify(o)})()`));
const f = new URL('../public/data/viterbo-carta.bin', import.meta.url), d = JSON.parse(gunzipSync(fs.readFileSync(f))), S = d.s; let ap = 0; const no = [];
for (const [i, m] of Object.entries(M)) { const r = d.strade[i], x = r[12][0] / S; if (Math.abs(x - m.p[0]) > .1) throw Error('indici diversi a ' + i);
  if (CHIUSE.test(r[0]) || m.sol > m.n * .02 || m.fuori > 2 || m.salto > .6 || m.w < 3.2) { no.push(`${i} ${r[0] || r[1]} muri ${m.sol}/${m.n} salto ${m.salto.toFixed(2)} larga ${m.w}`); continue; }
  r[3] = 1; ap++; if (r[1] !== 'trunk' || r[6] / S > 9) { r[6] = Math.round(Math.min(7.6, m.w) * S); r[7] = 0; } }
console.log('riaperte', ap, '\nlasciate chiuse', no.length + '\n ' + no.join('\n '));
for (const [nome, dx, dz, q, perche] of SENSI) { let n = 0; for (const r of d.strade) { if (r[0] !== nome) continue; let x = 0, z = 0; const P = []; for (let i = 0; i < r[12].length; i += 2) { x += r[12][i]; z += r[12][i + 1]; P.push([x / S, z / S]); } const m = [(P[0][0] + P.at(-1)[0]) / 2, (P[0][1] + P.at(-1)[1]) / 2]; if (m[0] < q[0] || m[0] > q[2] || m[1] < q[1] || m[1] > q[3]) continue; r[4] = Math.sign((P.at(-1)[0] - P[0][0]) * dx + (P.at(-1)[1] - P[0][1]) * dz); n++; } console.log(nome, 'tratti', n, perche); if (!n) throw Error('senso unico senza via: ' + nome); }
if (process.argv[2] === 'scrivi') { fs.writeFileSync(f, gzipSync(JSON.stringify(d), { level: 9 })); console.log('scritta'); }
b.chiudi();
