// Segnaletica orizzontale precotta: tutti i nastri della città, già adagiati sul terreno, in public/data/viterbo-vernice.bin. In gioco si caricano e basta.
// Va rifatta dopo ogni modifica alla carta o alle carreggiate; se la firma non torna il gioco dipinge al momento. uso: PROFILO=n node tools/vernice_cuoci.mjs
import { apri } from './cdp.mjs'; import { writeFileSync, unlinkSync, existsSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
const F = new URL('../public/data/viterbo-vernice.bin', import.meta.url); if (existsSync(F)) unlinkSync(F);
const b = await apri({ gioco: true, q: '?tutto&seme=3', w: 400, h: 300 }), n = await b.ev(`(async()=>{self.__fermo=true;const t=performance.now();self.__v=new Uint8Array(await __g.city.segnaletica.cuoci().arrayBuffer());self.__ms=performance.now()-t;return __v.length})()`), P = [];
for (let i = 0; i < n; i += 3e6) P.push(Buffer.from(await b.ev(`(()=>{let s='';const v=__v.subarray(${i},${i + 3e6});for(let i=0;i<v.length;i+=8192)s+=String.fromCharCode(...v.subarray(i,i+8192));return btoa(s)})()`), 'base64'));
const B = Buffer.concat(P), z = gzipSync(B, { level: 9 }); writeFileSync(F, z); console.log('celle', B.readUInt32LE(4), 'byte', B.length, 'compressi', z.length, 'ms di cottura', Math.round(await b.ev('__ms'))); b.chiudi();
