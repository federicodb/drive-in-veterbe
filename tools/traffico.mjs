// Auto e pedoni compaiono o spariscono davanti agli occhi? Scattano? uso: node tools/traffico.mjs [secondi simulati per luogo]
import { apri } from './cdp.mjs';
const S = +process.argv[2] || 60, b = await apri({ gioco: true, w: 800, h: 450 });
const r = await b.ev(`(async()=>{const g=__g,c=g.city,out=[];for(const [n,x,z] of [["Porta Romana",181,333],['Crispi',268,60],['Fontana Grande',60,290],['Verdi',-120,-330],['Sacrario',-300,-90]]){
 g.spawn(x,z);g.enter('piedi');await new Promise(r=>setTimeout(r,300));const cam=g.cam,F=cam.position.clone();let app=0,spa=0,sc=0,vis=0,dentro=0,es=[],ferme=0;const pr=new Map();const t0=performance.now();
 const vede=(X,Z,d0,v)=>{cam.getWorldDirection(F);const a=X-cam.position.x,b=Z-cam.position.z,d=Math.hypot(a,b),l=Math.hypot(F.x,F.z)||1;return d<d0&&(a*F.x+b*F.z)/l>d*Math.cos(Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect))&&(!c.vista||c.vista.basso(X,Z))};
 for(let i=0;i<${S}*30&&performance.now()-t0<11000;i++){g.frame(1/30,false);const L=[...g.fleet.all.map(v=>['auto',v,!v.hidden,v.x,v.z]),...g.life.peds.map(p=>['pedone',p,!!p.road,p.m.G.position.x,p.m.G.position.z])];
  for(const [k,o,v,X,Z] of L){const q=pr.get(o);if(q){if(v&&!q.v&&vede(X,Z,180)){app++;es.push(['app',k,X|0,Z|0])}if(!v&&q.v&&vede(q.X,q.Z,180)){spa++;es.push(['spa',k,q.X|0,q.Z|0])}if(v&&q.v&&Math.hypot(X-q.X,Z-q.Z)>1.2){sc++;es.push(['scatto',k,X|0,Z|0,Math.hypot(X-q.X,Z-q.Z).toFixed(1)])}}pr.set(o,{v,X,Z});if(v&&i%30===0){vis++;if(c.solidAt(X,Z))dentro++}}}
 out.push([n,'attivi medi',(vis/(performance.now()-t0>0?Math.max(1,Math.ceil(Math.min(${S}*30,1e9)/30)):1)).toFixed(1),'apparsi in vista',app,'spariti in vista',spa,'scatti',sc,'dentro case',dentro,'s reali',((performance.now()-t0)/1000).toFixed(1),JSON.stringify(es.slice(0,5))].join(' '))}
 return out.join('\\n')})()`); console.log(r); b.chiudi();
