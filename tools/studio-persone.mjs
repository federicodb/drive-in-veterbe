// Provino delle persone. uso: node tools/studio-persone.mjs [cast|moto]  (serve il server di sviluppo su 5173) → tools/out/shots/pers_*.jpg
import { apri, URL_ } from './cdp.mjs';
const U = process.env.URL_GIOCO || 'http://localhost:5173/', che = process.argv[2] || 'cast';
const b = await apri({ url: U + 'data/viterbo-shops.json' });
const o = await b.ev(`(async()=>{const V='?'+Date.now();const {studio}=await import('/tools/studio.js'+V);const P=await import('/src/people.js'+V);const s=await studio(${che === 'cast' ? '1500,800' : '420,560'});s.scala(.7);const g=await P.loadPeople(${che === 'cast' ? '' : "['uomo1']"});const out=[];
if('${che}'==='cast'){const T=[{},{sopra:0x2f5a46},{capelli:0xb9b4aa},{sopra:0x2b3a55},{sopra:0xd8cdb8,sotto:0x20242c},{sotto:0x5a2a36,capelli:0x6a4630}];
 P.CAST.forEach((n,i)=>{const m=P.makePerson(g[n],{tinte:T[i]});m.G.position.x=(i-2.5)*.85;s.S.add(m.G);for(let k=0;k<40;k++)m.animate(i%2?1.4:0,i*1.1+k*.02,false,.03,k*.03+i)});
 out.push(s.scatto(0,6.2,1.3,.92,26));out.push(s.scatto(3.14,6.2,1.3,.92,26));
 for(let i=0;i<6;i++)out.push(s.scatto(.35,1.15,1.62,1.58,24,(i-2.5)*.85,0));
}else{const m=P.makePerson(g.uomo1);s.S.add(m.G);const D=m.dati;let ph=0,t=0;const run=(v,T,o={})=>{for(let i=0;i<T/.016;i++){ph+=v/m.falcata(v)*6.2832*.016;t+=.016;m.animate(v,ph,!!o.air,.016,t,o.turn||0,o.look||0,o.posa)}};
 run(0,1,{look:.8});out.push(s.scatto(.5,3.6,1.3,.92));
 for(const v of [1.4,2.2,6]){run(v,1.5);for(let i=0;i<4;i++){run(v,m.falcata(v)/v/4);out.push(s.scatto(1.57,3.8,1,.92))}}
 run(3,.5,{air:true});out.push(s.scatto(1.1,3.8,1,.92));run(0,.1,{posa:'seduto'});out.push(s.scatto(1.1,3.8,1,.92));run(0,.1,{posa:'guida'});out.push(s.scatto(1.1,3.8,1,.92));}
return JSON.stringify(out)})().catch(e=>'ERR '+e.stack)`);
if (o?.[0] !== '[') console.log(o); else JSON.parse(o).forEach((d, i) => b.salva('pers_' + che + '_' + String(i).padStart(2, 0), d));
b.chiudi();
