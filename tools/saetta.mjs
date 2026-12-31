// Prova della Saetta sul banco: frenata da 100, retromarcia, e assistente che non sterza e non frena a gas premuto. uso: curl --data-binary @tools/saetta.mjs 127.0.0.1:7799
return await b.ev(`(async()=>{const g=window.__g,out={};const P=g.auto;g.enter('auto');
const via=g.city.carta.strade.filter(r=>r.car&&r.p.length>1).flatMap(r=>r.p.slice(1).map((q,i)=>({a:r.p[i],b:q,l:Math.hypot(q[0]-r.p[i][0],q[1]-r.p[i][1]),r}))).filter(s=>s.r.w>6&&s.l>120).sort((a,b)=>b.l-a.l)[0];
const metti=()=>{const h=Math.atan2(via.b[0]-via.a[0],via.b[1]-via.a[1]);const x=via.a[0]+Math.sin(h)*6,z=via.a[1]+Math.cos(h)*6;P.place({x,y:g.H(x,z)+.1,z},h);return h};
const tasti=o=>{for(const k of ['up','dn','lf','rt'])g.key[k]=!!o[k]};
const corri=(n,f)=>{for(let i=0;i<n;i++){g.frame(1/60,false);if(f&&f(i))return i}return n};
g.sim.attiva=true;
for(const id of ['saetta','utilitaria','utilev']){P.monta(id);metti();tasti({});corri(60);const q={};
 tasti({dn:1});corri(90);q.retro15=+(P.S.v*3.6).toFixed(1);corri(90);q.retro3=+(P.S.v*3.6).toFixed(1);tasti({up:1});q.fermaretro=corri(200,()=>P.S.v>0)/60;
 metti();tasti({});corri(40);tasti({up:1});const n=corri(900,()=>P.S.v*3.6>(id==='saetta'?100:60));q.t=+(n/60).toFixed(2);const v0=P.S.v,x0=P.pos.x,z0=P.pos.z;tasti({dn:1});const m=corri(600,()=>P.S.v<.5);q.da=Math.round(v0*3.6);q.metri=+Math.hypot(P.pos.x-x0,P.pos.z-z0).toFixed(1);q.tf=+(m/60).toFixed(2);tasti({});out[id]=q}
out.via=via.r.n;out.scheda=document.getElementById('adas-scheda').className+'|'+document.getElementById('adas-testo').textContent;return JSON.stringify(out)})()`)
