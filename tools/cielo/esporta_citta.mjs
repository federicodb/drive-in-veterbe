// Dal gioco vero: volumi di tutta la città per la luce del cielo (Colab) e riquadri R,G del suolo. uso: URL_GIOCO=… node tools/cielo/esporta_citta.mjs cartella [volumi|suolo] [k/n: solo una parte dei riquadri]
import fs from 'fs'; import path from 'path'; import { apri } from '../cdp.mjs';
const [out, cosa, parte = '1/1'] = process.argv.slice(2), [K, N] = parte.split('/').map(Number), b = await apri({ gioco: true, w: 480, h: 300 }); fs.mkdirSync(out, { recursive: true });
if (cosa === 'volumi') {
  const r = await b.ev(`(()=>{const g=__g,c=g.city,x=-1800,z=-2000,p=2,nx=1801,nz=1801,T=new Int16Array(nx*nz);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)T[j*nx+i]=Math.round(g.H(x+i*p,z+j*p)*50);let s='';const u=new Uint8Array(T.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));const f=v=>+v.toFixed(2);
   return JSON.stringify({x,z,p,nx,nz,t:btoa(s),muri:c.carta.muri.filter(m=>m.k==='M'||m.k==='H').map(m=>[m.k,m.p.map(q=>q.map(f)),m.z]),b:c.B.map(b=>({o:b.o.map(q=>q.map(f)),h:b.holes.map(o=>o.map(q=>q.map(f))),y:f(b.topY),g:f(b.gMin),a:!!b.arco,l:b.leggero||0}))})})()`);
  if (!r?.startsWith('{')) { console.log(r); b.chiudi(); } fs.writeFileSync(path.join(out, 'citta.json'), r); console.log('volumi', r.length);
} else {
  await b.ev(`__g.day.speed=0;self.__cv=document.createElement('canvas');__cv.width=__cv.height=750;0`);
  for (let j = -7; j <= 5; j++) for (let i = -6; i <= 5; i++) { if (((j + 7) * 12 + i + 6) % N !== K - 1) continue;     // riquadri di 300 m: x -1800…1800, z -2100…1800
    const r = await b.ev(`(()=>{const D=__g.city.cuociSuolo(${i * 300 + 150},${j * 300 + 150}),c=__cv.getContext('2d'),I=c.createImageData(750,750),q=I.data;let v=0;for(let y=0,o=0;y<750;y++)for(let x=0;x<750;x++,o+=4){const k=((y+25)*800+x+25)*4;q[o]=D[k];q[o+1]=D[k+1];q[o+3]=255;if(D[k]||D[k+1]!==255)v++}if(!v)return '';c.putImageData(I,0,0);return __cv.toDataURL('image/png').split(',')[1]})()`);
    if (r?.startsWith('ERR')) { console.log(r); break; } if (r) fs.writeFileSync(path.join(out, `s${i}_${j}.png`), Buffer.from(r, 'base64'));
  }
  console.log('riquadri', fs.readdirSync(out).filter(f => f[0] === 's').length);
}
b.chiudi();
