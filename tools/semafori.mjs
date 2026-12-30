// Semafori, stop e pali: due bracci in conflitto mai verdi insieme, di notte solo giallo lampeggiante, nessun palo in carreggiata, quante auto passano col rosso (attese ~10%). uso: PROFILO=n node tools/semafori.mjs [secondi per incrocio] [incroci: 0,1,2]
import { apri } from './cdp.mjs';
const S = +process.argv[2] || 90, b = await apri({ gioco: true, w: 640, h: 360 });
console.log(await b.ev(`(()=>{const g=__g,c=g.city,A=c.carta.arredi,T=g.life.traffico,w=a=>Math.atan2(Math.sin(a),Math.cos(a));let r='';
  const dentro={};for(const k in A){if(k==='arresto'||k==='strisce'||!Array.isArray(A[k]))continue;const n=A[k].filter(q=>Array.isArray(q)&&c.inCorsia(q[0],q[1],k==='bollard'?.3:.1)).length;if(n)dentro[k]=n+'/'+A[k].length}
  let lamp=0;for(const q of c.lampNodes||[])if(Array.isArray(q)&&c.inCorsia(q[0],q[1],.1))lamp++;
  r+='pali in carreggiata '+JSON.stringify(dentro)+' lampioni '+lamp+'/'+(c.lampNodes||[]).length+' · spostati '+JSON.stringify(c.pali)+'\\n';
  g.day.speed=0;let conf=0;g.day.set(11);
  for(const G of c.incroci){r+=G.id+' ['+(G.x|0)+','+(G.z|0)+']'+(G.pedonale?' pedonale':'')+' bracci '+G.bracci.map(b=>(b.e.r.n||b.e.r.kind)+' '+Math.round(b.ang*57.3)+'° f'+b.fase+(b.palo?'':' SENZA PALO')).join(' | ')+' ciclo '+G.ciclo+'\\n';
    for(const a of G.bracci)for(const d of G.bracci){const k=Math.abs(w(a.ang-d.ang));if(!G.pedonale&&a.fase===d.fase&&k>.62&&k<2.5)conf++}}
  r+='fasi in conflitto '+conf;return r})()`));
const N = await b.ev('__g.city.incroci.length'), lista = process.argv[3] ? process.argv[3].split(',').map(Number) : [...Array(N).keys()];
let P = 0, R = 0, ST = 0, SN = 0;
for (const i of lista) { const q = JSON.parse(await b.ev(`(async()=>{const g=__g,T=g.life.traffico,G=g.city.incroci[${i}];g.day.set(18);g.spawn(G.x+25,G.z+25);g.enter('piedi');const prima=new Map();let pas=0,rosso=0,st=0,sn=0,vis=0,fermi=0;const vMin=new Map();
  for(let k=0;k<${S}*30;k++){g.frame(1/30,false);if(k%300===299)await new Promise(r=>setTimeout(r));for(const c of T.auto){if(!c.via)continue;const sm=c.S_.L/2;for(const r of c.rossi){const d=r.s-c.s-sm,id=c.id+'/'+r.n,v=prima.get(id);if(v>0&&d<=0&&c.sp>.3){const l=T.luce(r.G,r.f);if(!r.G.pl){pas++;if(l===2)rosso++}}prima.set(id,d);if(d>0&&d<4&&c.sp<.1)fermi++}
    for(const r of c.arresti){if(!r.stop)continue;const d=r.s-c.s-sm,id='s'+c.id+'/'+r.n,v=prima.get(id);if(d>0&&d<5)vMin.set(id,Math.min(vMin.get(id)??9,c.sp));if(v>0&&d<=0){st++;if((vMin.get(id)??9)>.5)sn++;vMin.delete(id)}prima.set(id,d)}}}
  return JSON.stringify({pas,rosso,st,sn,fermi:Math.round(fermi/30)})})()`)); P += q.pas; R += q.rosso; ST += q.st; SN += q.sn; console.log(i, JSON.stringify(q)); }
console.log(`passati ${P}, col rosso ${R} (${(100 * R / (P || 1)).toFixed(1)}%) · stop ${ST}, non rispettati ${SN} (${(100 * SN / (ST || 1)).toFixed(1)}%)`);
console.log(await b.ev(`(()=>{const g=__g,c=g.city,o={};for(const h of [23.9,0.1,3,6.4,6.6]){g.day.set(h);g.frame(1/30,false);o[h]=[...new Set(c.fasi.filter(s=>!s.G.pl).map((s,i)=>c.luceSemaforo(i)))].join('')}return 'luci per ora '+JSON.stringify(o)})()`));
console.log(b.errori || ''); b.chiudi();
