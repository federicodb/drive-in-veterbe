// Provino del gatto: fermo, passo, trotto, galoppo, salto, seduto. → tools/out/shots/gatto_*.jpg
import { apri, URL_ } from './cdp.mjs';
const b = await apri({ url: URL_ + 'data/viterbo-shops.json' });
const o = await b.ev(`(async()=>{const {studio}=await import('/tools/studio.js?'+Date.now());const s=await studio(640,420);const {loadCat}=await import('/src/${process.argv[2]||'cat'}.js?'+Date.now());const c=await loadCat(false);s.S.add(c.G);s.scala(.15);
const out=[];const run=(o,t,k=.016)=>{for(let i=0;i<t/k;i++)c.animate({dt:k,time:i*k+3,...o})};
const lato=()=>out.push(s.scatto(1.57,1.35,.25,.2)),tq=()=>out.push(s.scatto(.7,1.15,.32,.2));
run({},1);tq();lato();
run({v:.8},2);for(let i=0;i<3;i++){run({v:.8},.15);lato()}
run({v:2},2);for(let i=0;i<4;i++){run({v:2},.085);lato()}
run({v:7},2);for(let i=0;i<4;i++){run({v:7},.065);lato()}
run({v:3,air:true,vy:2.5},.4);lato();run({v:3,air:true,vy:-2.5},.4);lato();
run({v:0},9);lato();tq();out.push(s.scatto(.25,.62,.33,.29));out.push(s.scatto(2.6,1.2,.45,.2));
run({v:0},1);out.push(s.scatto(0,.42,.33,.3));out.push(s.scatto(.6,.42,.33,.3));out.push(s.scatto(1.2,.42,.33,.3));return JSON.stringify(out)})().catch(e=>'ERR '+e.stack)`);
if (o[0] !== '[') console.log(o); else JSON.parse(o).forEach((d, i) => b.salva('gatto_' + String(i).padStart(2, 0), d));
b.chiudi();
