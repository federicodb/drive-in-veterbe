// Prepara public/data/viterbo-percorsi.bin: scarto libero di ogni via, metro per metro (src/libera.js). Da rilanciare quando cambia la carta.
import fs from 'fs'; import { gzipSync } from 'zlib'; import { apri } from './cdp.mjs'; const b = await apri({ gioco: true, w: 400, h: 260 });
const r = JSON.parse(await b.ev(`(async()=>{const m=await import('/src/libera.js'),c=__g.city,G=new Map(),kk=(x,z)=>Math.floor(x/8)+','+Math.floor(z/8);for(const s of c.carta.soste){const k=kk(s[0],s[1]);(G.get(k)||G.set(k,[]).get(k)).push(s)}
const sosta=(x,z)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of G.get(kk(x+i*8,z+j*8))||[]){const dx=x-s[0],dz=z-s[1],n=Math.sin(s[2]),k=Math.cos(s[2]);if(Math.abs(dx*n+dz*k)<2.15&&Math.abs(dx*k-dz*n)<.92)return true}return false};
const t0=performance.now(),V=c.roads.map(r=>m.calcolaVia(c,r,sosta)),o=m.codifica(V);let s='';for(let i=0;i<o.length;i+=8192)s+=String.fromCharCode(...new Uint8Array(o.buffer.slice(i,i+8192)));
const L=[];c.roads.forEach((r,a)=>{for(const f of[1,2]){let q=0,p=null;V[a].F.forEach((v,i)=>{if(v&f){q+=Math.hypot(r.p[i+1][0]-r.p[i][0],r.p[i+1][1]-r.p[i][1]);p??=[Math.round((r.p[i][0]+r.p[i+1][0])/2),Math.round((r.p[i][1]+r.p[i+1][1])/2)]}});if(q)L.push([f,r.n||r.kind,r.kind,Math.round(q),p,a])}});
return JSON.stringify({d:btoa(s),L,ms:performance.now()-t0})})()`));
const g = gzipSync(Buffer.from(r.d, 'base64'), { level: 9 }); fs.writeFileSync(process.env.DATI ? process.env.DATI + '/viterbo-percorsi.bin' : new URL('../public/data/viterbo-percorsi.bin', import.meta.url), g); console.log('byte', g.length, 'ms', Math.round(r.ms));
for (const f of [1, 2]) { const l = r.L.filter(q => q[0] === f); console.log(f === 1 ? 'chiuse a tutti' : 'chiuse alle auto', l.length); if (process.argv[2]) for (const q of l) console.log('  ', q.slice(1).join(' ')); }
b.chiudi();
