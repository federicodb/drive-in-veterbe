// Mappa reale: legge un'estrazione OpenStreetMap e costruisce la citta' a settori attorno al giocatore.
import{SELCIATO,inMorte,suMorte,piazzaMorte}from'./piazzamorte.js';
import{LASTRE,suFontanaGesu,fontanaGesu}from'./piazzagesu.js';
import{creaDante}from'./dante.js';
import{fontaneVere}from'./fontane.js';import{alberiVeri,suSacrario,costruisciSacrario}from'./sacrario.js';
import{costruisciVerdeCentro}from'./verdeCentro.js';
import{aspettoFuori,conBalcone}from'./epoche.js';
import{dopoguerra,tintaDopoguerra,facciataDopoguerra}from'./dopoguerra.js';
import { quotaSu } from './impalcati.js';
import { creaSegnaletica } from './segnaletica.js';
import{creaSottopasso}from'./sottopasso.js';import{creaPonteFerrovia}from'./ponteferrovia.js';import{creaPeriferia}from'./periferia.js';import{creaCimini}from'./cimini.js';
import{creaCrispi,suCrispi}from'./crispi.js';
import{sistemaPellegrino,suPellegrino,costruisciPellegrino,PIAZZA}from'./pellegrino.js';
import{creaTombini}from'./tombini.js';
import{pontedelDuomo,arrediPonteDuomo}from'./pontedelduomo.js';
import {creaLibera} from './libera.js';
import {creaInCorsia,sistemaPali,creaIncroci} from './incroci.js';
import * as THREE from 'three';
import {kit,materials,night,H} from './city.js';
import {groundMaterial,rng,noise} from './textures.js';
import {creaVista} from './vista.js';
import {mappaPosa,zonePosa,disegnaPosa} from './posa.js';
import {VISTA} from './merge.js';
const vuoto=(()=>{const g=new THREE.BufferGeometry();for(const[n,k]of[['position',3],['normal',3],['color',3],['g',1]])g.setAttribute(n,new THREE.Float32BufferAttribute(new Float32Array(9*k/3|0||3),k));return g})();
/** Copia di un materiale che si consuma a grana fine: u=0 pieno, u=1 sparito. */
const dissolvi=m=>{const k=m.clone(),u={value:0},prima=m.onBeforeCompile,chiave=m.customProgramCacheKey;k.userData={...m.userData,u};k.polygonOffset=true;k.polygonOffsetFactor=-1;k.polygonOffsetUnits=-4;k.onBeforeCompile=(s,r)=>{prima.call(m,s,r);s.uniforms.uSf=u;s.fragmentShader=s.fragmentShader.replace('void main() {','uniform float uSf;\nvoid main() {\nif(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<uSf)discard;')};k.customProgramCacheKey=()=>chiave.call(m)+'sf';return k};
import {creaPanorama,piantaSuolo} from './panorama.js';
import {buildPorte} from './porte.js';
import {creaSanBiele} from './sanbiele.js';
import {creaGallerie,inGalleria} from './trincee.js';
import {quotaOrizzonte,boschiAttorno} from './orizzonte.js';
import {creaSuolo,colliderSuolo,creaMaschera,creaRilievi} from './carta.js';
import {creaPalazzi,modellato} from './palazzi.js';
import {sostaLibera,PLEBISCITO,fronteDi,sistemaLandmark,suLandmark,creaLandmark} from './landmark.js';
import {scalePiazza,suScala,facciataPiazza,altezzaScala} from './piazzaduomo.js';
import {arrediGatti,lineaVia} from './palazzogatti.js';
import {NOTI,facciataPropria,campanile,torre,arcoAscenzi,suAscenzi,pilaAscenzi} from './facciate.js';
import { gemello } from './render/ombre.js';
import { creaSuoloCotto } from './suolocotto.js';import { mettiLuce, spegniLuce } from './luce.js';
import { creaFasce } from './fasce.js';
import { aperto, genere, leggero, tipoOsm } from './leggeri.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),num=s=>{const m=/-?\d+([.,]\d+)?/.exec(s||'');return m?parseFloat(m[0].replace(',','.')):NaN};

// ---- lettura: JSON Overpass (out geom oppure nodi separati), GeoJSON, XML .osm
export function parse(text){
  const ways=[],areas=[],nodes=[];let stamp='';const xml=typeof text==='string'&&text.trimStart()[0]==='<';
  const put=(tags,pts)=>{if(pts.length>1)ways.push({tags,pts})};
  const rel=(tags,mem)=>{ // ricuce gli anelli dei multipoligoni
    const ring=role=>{const S=mem.filter(m=>(m.role||'outer')===role&&m.pts.length>1).map(m=>m.pts.slice()),out=[],k=p=>p[0].toFixed(7)+','+p[1].toFixed(7);
      while(S.length){let r=S.shift();for(let g=1;g&&k(r[0])!==k(r[r.length-1]);){g=0;for(let i=0;i<S.length;i++){const s=S[i],e=k(r[r.length-1]);if(k(s[0])===e||k(s[s.length-1])===e){if(k(s[0])!==e)s.reverse();r=r.concat(s.slice(1));S.splice(i,1);g=1;break}}}if(r.length>3)out.push(r)}return out};
    const inn=ring('inner');for(const o of ring('outer'))areas.push({tags,pts:o,holes:inn.filter(h=>inside(h[0][1],h[0][0],o.map(p=>[p[1],p[0]])))})};
  if(xml){const d=new DOMParser().parseFromString(text,'text/xml');if(d.querySelector('parsererror'))throw Error('il file XML non è leggibile');const N=new Map(),W=new Map(),tg=e=>{const o={};for(const t of e.children)if(t.tagName==='tag')o[t.getAttribute('k')]=t.getAttribute('v');return o};
    stamp=d.querySelector('meta')?.getAttribute('osm_base')||d.documentElement.getAttribute('timestamp')||'';
    for(const e of d.querySelectorAll('node')){const p=[+e.getAttribute('lat'),+e.getAttribute('lon')];N.set(e.getAttribute('id'),p);const t=tg(e);if(Object.keys(t).length)nodes.push({tags:t,p})}
    for(const e of d.querySelectorAll('way')){const p=[...e.querySelectorAll('nd')].map(n=>N.get(n.getAttribute('ref'))).filter(Boolean);W.set(e.getAttribute('id'),p);put(tg(e),p)}
    for(const e of d.querySelectorAll('relation')){const t=tg(e);if(t.type==='multipolygon'||t.building)rel(t,[...e.querySelectorAll('member[type=way]')].map(m=>({role:m.getAttribute('role'),pts:W.get(m.getAttribute('ref'))||[]})))}
  }else{const j=typeof text==='string'?JSON.parse(text):text;
    if(j.features){stamp=j.timestamp||'';for(const f of j.features){const g=f.geometry,p=f.properties||{},t=p.tags||p,c=q=>q.map(a=>[a[1],a[0]]);if(!g)continue;if(g.type==='Point')nodes.push({tags:t,p:[g.coordinates[1],g.coordinates[0]]});else if(g.type==='LineString')put(t,c(g.coordinates));else if(g.type==='Polygon')areas.push({tags:t,pts:c(g.coordinates[0]),holes:g.coordinates.slice(1).map(c)});else if(g.type==='MultiPolygon')for(const q of g.coordinates)areas.push({tags:t,pts:c(q[0]),holes:q.slice(1).map(c)})}}
    else if(j.elements){stamp=j.osm3s?.timestamp_osm_base||'';const N=new Map(),W=new Map(),g=a=>(a||[]).filter(Boolean).map(p=>[p.lat,p.lon]);
      for(const e of j.elements)if(e.type==='node'){N.set(e.id,[e.lat,e.lon]);if(e.tags)nodes.push({tags:e.tags,p:[e.lat,e.lon]})}
      for(const e of j.elements)if(e.type==='way'){const p=e.geometry?g(e.geometry):(e.nodes||[]).map(i=>N.get(i)).filter(Boolean);W.set(e.id,p);if(e.tags)put(e.tags,p)}
      for(const e of j.elements)if(e.type==='relation'&&e.tags)rel(e.tags,(e.members||[]).filter(m=>m.type==='way').map(m=>({role:m.role,pts:m.geometry?g(m.geometry):W.get(m.ref)||[]})))}
    else throw Error('il file non contiene dati OpenStreetMap')}
  const B=[...ways.filter(w=>w.tags.building),...areas.filter(a=>a.tags.building)];
  return{ways,areas,nodes,stamp,count:B.length}}

export function inside(x,z,p){let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])r=!r}return r}
const RW={motorway:10.5,trunk:8.5,primary:7.8,secondary:7.0,tertiary:6.2,unclassified:5.0,residential:5.2,living_street:3.8,pedestrian:4.2,service:3.4,track:2.8,footway:1.8,path:1.4,cycleway:2.0,steps:2.2};
const CAR=/^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service)(_link)?$/;

export function buildReal(data,T,RAPIER,world,mobile){
  const carta=data.carta||null,root=new THREE.Group(),city={root,real:true,carta,climbs:[],landings:[],spots:[],stamp:data.stamp,trees:[],homes:[[0,0]],fountains:[],squares:[]};
  // proiezione locale in metri: x verso est, z verso sud
  let la=0,lo=0,n=0;for(const w of data.ways)if(w.tags.building){la+=w.pts[0][0];lo+=w.pts[0][1];n++}if(!n)for(const w of data.areas){la+=w.pts[0][0];lo+=w.pts[0][1];n++}la/=n;lo/=n;const DX=carta?.dx||0,DZ=carta?.dz||0;if(carta){la=carta.lat;lo=carta.lon}
  if(!carta){if(n<5)throw Error('nel file ci sono solo '+n+' edifici');if(!data.ways.some(w=>w.tags.highway))throw Error('nel file mancano le strade')}
  const kx=111320*Math.cos(la*Math.PI/180),pj=p=>[(p[1]-lo)*kx+DX,-(p[0]-la)*111132+DZ];city.lat=la;city.lon=lo;city.project=(a,b)=>pj([a,b]);city.unproject=(x,z)=>[la-z/111132,lo+x/kx];
  const clean=r=>{const o=[];for(const p of r.map(pj))if(!o.length||Math.hypot(p[0]-o[o.length-1][0],p[1]-o[o.length-1][1])>.12)o.push(p);if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<.12)o.pop();return o};
  const area=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
  // ---- edifici
  const C=64,cells=new Map(),key=(x,z)=>Math.floor(x/C)+','+Math.floor(z/C),cell=(x,z)=>{const k=key(x,z);let c=cells.get(k);if(!c)cells.set(k,c={k,x:(Math.floor(x/C)+.5)*C,z:(Math.floor(z/C)+.5)*C,b:[]});return c};
  const B=[];let known=0,ext=50;
  for(const w of[...data.ways,...data.areas]){const t=w.tags;if(carta&&!NOTI[t.name])continue;if(!t.building||t.building==='no'||t.location==='underground')continue;const o=clean(w.pts);if(o.length<3)continue;let A=area(o);if(Math.abs(A)<4)continue;if(A<0)o.reverse();A=Math.abs(A);
    const cx=o.reduce((s,p)=>s+p[0],0)/o.length,cz=o.reduce((s,p)=>s+p[1],0)/o.length,h=num(t.height),lv=num(t['building:levels']);let fl;const ty=t.building;
    if(h>0)fl=Math.max(1,Math.round(h/3.1));else if(lv>0)fl=Math.round(lv);else fl=/garage|shed|hut|roof|kiosk|greenhouse|carport|service/.test(ty)||A<28?1:/house|detached|bungalow/.test(ty)?2:/church|cathedral|chapel/.test(ty)?4:/tower/.test(ty)||t['tower:type']?6:/industrial|retail|warehouse|supermarket/.test(ty)?2:A>900?4:3;
    if(h>0||lv>0)known++;fl=Math.min(fl,30);const noto=NOTI[t.name];if(noto)fl=noto.fl;
    const b={o,holes:(w.holes||[]).map(clean).filter(q=>q.length>2),t,A,cx,cz,fl,noto,top:noto?noto.top:h>0?h:fl*3.1+.4,seed:Math.abs(Math.round(cx*13+cz*7919))};for(const q of b.holes)if(area(q)>0)q.reverse();
    let gMin=1e9,gMax=-1e9;for(const p of o){const gh=H(p[0],p[1]);if(gh<gMin)gMin=gh;if(gh>gMax)gMax=gh}b.gMin=gMin;b.gMax=gMax;b.topY=gMax+b.top;
    ext=Math.max(ext,Math.abs(cx)+30,Math.abs(cz)+30);B.push(b);cell(cx,cz).b.push(b)}
  // volumi rilevati: impronta, piede e gronda della carta regionale
  if(carta){for(const{r,z,q,f,e}of carta.edifici){const o=r[0].slice();let A=area(o);if(A<0)o.reverse();A=Math.abs(A);if(o.length<3||A<1)continue;const cx=o.reduce((s,p)=>s+p[0],0)/o.length,cz=o.reduce((s,p)=>s+p[1],0)/o.length,holes=r.slice(1);for(const h of holes)if(area(h)>0)h.reverse();
      let gMin=1e9,gMax=-1e9;for(const p of o){const gh=H(p[0],p[1]);if(gh<gMin)gMin=gh;if(gh>gMax)gMax=gh}gMin=Math.min(gMin,z+.3);const topY=Math.max(q,gMax+2.3),top=topY-gMax,arco=!!(f&8),k=f&3,lg=genere(f);
      const b={o,holes,t:k===1?{building:'church'}:k===2?{building:'yes','tower:type':'defensive'}:{building:lg?tipoOsm(lg):arco?'bridge':'yes'},A,cx,cz,fl:Math.max(1,Math.round(top/3.25)),top,topY,gMin,gMax,arco,leggero:lg,epoca:e,seed:Math.abs(Math.round(cx*13+cz*7919))};known++;B.push(b);cell(cx,cz).b.push(b)}ext=Math.max(...carta.area.map(Math.abs))}
  for(const b of B){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const p of b.o){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}b.bb=[x0,z0,x1,z1];if(data.palazzi)b.modello=modellato(b);b.proprio=!!carta&&suAscenzi(b)}if(carta){sistemaPellegrino(B);sistemaLandmark(B)}city.B=B;
  city.stats={edifici:B.length,altezze:known};city.ext=ext;city.polys=B.map(b=>b.o);
  // centro storico: dentro o vicino alle mura, altrimenti attorno al baricentro
  const wallsW=carta?carta.mura:data.ways.filter(w=>/^(city_wall)$/.test(w.tags.barrier)||w.tags.historic==='citywalls').map(w=>clean(w.pts));let core=null;{const P=wallsW.flat();if(P.length>8){core={x0:Math.min(...P.map(p=>p[0])),x1:Math.max(...P.map(p=>p[0])),z0:Math.min(...P.map(p=>p[1])),z1:Math.max(...P.map(p=>p[1]))}}}
  // le torri della cinta in OSM sono piccoli edifici senza nome addossati al tracciato: muratura cieca e merli, più alte delle mura
  if(!carta)for(const b of B)if(b.A>12&&b.A<75&&b.t.building==='yes'&&!b.t.name&&!b.t.height&&wallsW.some(w=>w.some((p,i)=>i&&Math.hypot(p[0]-w[i-1][0],p[1]-w[i-1][1])<11&&Math.hypot((p[0]+w[i-1][0])/2-b.cx,(p[1]+w[i-1][1])/2-b.cz)<4.5))){b.t={...b.t,'tower:type':'defensive'};b.fl=4;b.top=14+b.seed%3;b.topY=b.gMax+b.top;city.stats.torri=(city.stats.torri||0)+1}
  const old=(x,z)=>carta?inside(x,z,carta.interno):core?x>core.x0&&x<core.x1&&z>core.z0&&z<core.z1:Math.hypot(x,z)<450;city.inCentro=old;
  // piani: altezza da pavimento a pavimento 3,5 m circa dentro le mura e 3,1 fuori (STIMATO), mai sotto 2,85: porte e finestre restano a misura d'uomo
  for(const b of B)if(!b.noto&&!b.t['building:levels']&&b.t.building!=='church'&&!b.t['tower:type']){b.fl=Math.max(1,Math.round(b.top/(old(b.cx,b.cz)?3.5:3.1)));while(b.fl>1&&(b.top-.1)/b.fl<2.85)b.fl--;b.dopo=!!carta&&old(b.cx,b.cz)&&dopoguerra(b)}
  for(const b of B)b.vaso=b.leggero==='dehors'&&old(b.cx,b.cz);
  const conAscenzi=B.some(b=>b.proprio&&!b.pellegrino),solidAt=(x,z)=>{if(conAscenzi&&pilaAscenzi(x,z))return true;if(city.fontaneSolide?.some(([fx,fz,fr])=>Math.hypot(x-fx,z-fz)<fr))return true;if(carta&&(suScala(x,z)||suSacrario(x,z)||suFontanaGesu(x,z)||suMorte(x,z)||suCrispi(x,z)||suPellegrino(x,z)||suLandmark(x,z)))return true;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=cells.get(key(x+i*C,z+j*C));if(c)for(const b of c.b)if(!b.arco&&x>b.bb[0]&&x<b.bb[2]&&z>b.bb[1]&&z<b.bb[3]&&inside(x,z,b.o)&&!b.holes.some(h=>inside(x,z,h)))return true}return false};city.solidAt=solidAt;
  // ---- strade con larghezza reale dedotta (tag OSM + corsie + senso unico + luce libera tra gli edifici)
  const clearance=(a,b,maxD=9)=>{const mx=(a[0]+b[0])*.5,mz=(a[1]+b[1])*.5,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L;
    let dL=maxD,dR=maxD;
    for(let d=1.0;d<=maxD;d+=.6){if(dL===maxD&&solidAt(mx+nx*d,mz+nz*d))dL=d-.25;if(dR===maxD&&solidAt(mx-nx*d,mz-nz*d))dR=d-.25;if(dL<maxD&&dR<maxD)break}
    return{dL,dR,tot:dL+dR}};
  city.roads=[];const green=[],water=[];
  if(carta){city.roads=carta.strade;const l=creaLibera(carta.strade,carta.percorsi);city.libera=l.libera;city.passa=l.passa;delete carta.percorsi}
  for(const w of data.ways){const t=w.tags,p=()=>w.pts.map(pj);if(carta&&(t.highway||t.landuse||t.leisure&&!t.place))continue;if(t.highway&&t.area!=='yes'&&t.tunnel!=='yes'){const k=t.highway.replace('_link','');if(!RW[k])continue;
      const q=p(),isOld=old(...q[0]);
      const ow=t.oneway==='-1'?-1:(t.oneway==='yes'||t.oneway==='1'||t.oneway==='true'||t.junction==='roundabout')?1:0;
      const lanes=num(t.lanes)||(ow?1:(/primary|secondary|tertiary/.test(k)?2:(isOld?1:2)));
      let wd=num(t.width);
      if(!(wd>0)){
        if(num(t.lanes)>0)wd=num(t.lanes)*(ow&&isOld?2.85:3.1)+.4;
        else if(ow)wd=isOld?3.4:4.2;
        else wd=RW[k]*(isOld&&/residential|unclassified/.test(k)?.78:1);
      }
      // Misura reale tra le facciate degli edifici lungo la via per evitare strade sovradimensionate nei vicoli
      if(q.length>=2){const mid=Math.floor((q.length-1)/2),cl=clearance(q[mid],q[mid+1],Math.max(7,wd));if(cl.tot<wd)wd=Math.max(2.1,cl.tot-.25)}
      const s=t.surface||'';
      const stone=/sett|cobble|paving|stone|basalt/.test(s)||(!s&&/pedestrian|living_street|steps|footway/.test(k)&&isOld)||(!s&&/residential|unclassified/.test(k)&&isOld),dirt=/unpaved|ground|dirt|gravel|earth|grass|compacted|sand/.test(s)||(!s&&/track|path/.test(k));
      city.roads.push({n:t.name||'',w:Math.min(14,wd),p:q,car:CAR.test(t.highway)&&!/^(no|private)$/.test(t.motor_vehicle||t.vehicle||t.access||''),kind:k,s:stone?'b':dirt?'d':'a',oneway:ow,lanes,roundabout:t.junction==='roundabout'})}
    else if(t.highway||t.place==='square'){const q=p();green.push({p:q,f:/asphalt/.test(t.surface||'')?'#000':'#f00'});if(t.place==='square'||t.highway==='pedestrian'){const cx=q.reduce((s,v)=>s+v[0],0)/q.length,cz=q.reduce((s,v)=>s+v[1],0)/q.length;city.squares.push({x:cx,z:cz,n:t.name||'',p:q})}}
    else if(/park|garden|pitch|playground/.test(t.leisure||'')||/grass|meadow|forest|orchard|vineyard|farmland|village_green|cemetery/.test(t.landuse||'')||/wood|scrub|grassland/.test(t.natural||''))green.push({p:p(),f:'#0f0',tree:/park|garden|forest|orchard|wood/.test((t.leisure||'')+(t.landuse||'')+(t.natural||''))});
    else if(t.natural==='water'||t.amenity==='fountain'){const q=p();water.push(q);if(t.amenity==='fountain'){const cx=q.reduce((s,v)=>s+v[0],0)/q.length,cz=q.reduce((s,v)=>s+v[1],0)/q.length;city.fountains.push([cx,cz,t.name||''])}}}
  for(const w of data.nodes)if(w.tags.amenity==='fountain'){const q=pj(w.p);city.fountains.push([q[0],q[1],w.tags.name||''])}
  city.fountains=fontaneVere(city.fountains,carta);if(data.landmark)city.fountains=city.fountains.filter(f=>!/San Carluccio/i.test(f[2]||''));if(carta)for(const f of city.fountains)if(inMorte(f[0],f[1])){f[0]=-307;f[1]=313.8}   // in piazza della Morte vale il punto delle ortofoto 2014 e 2023, non quello di OSM; San Carluccio è modellata in landmark_sancarluccio.py
  for(const a of data.areas){const t=a.tags;if(/park|garden/.test(t.leisure||'')||/grass|meadow|forest|orchard|farmland|cemetery/.test(t.landuse||'')||/wood|scrub/.test(t.natural||''))green.push({p:a.pts.map(pj),f:'#0f0',tree:true});else if(t.highway||t.place==='square')green.push({p:a.pts.map(pj),f:'#f00'})}
  // grafo per percorsi raggiungibili
  const G=new Map(),gk=p=>p[0].toFixed(1)+','+p[1].toFixed(1);for(const r of city.roads)for(let i=0;i+1<r.p.length;i++)for(const[a,b]of[[r.p[i],r.p[i+1]],[r.p[i+1],r.p[i]]]){const k=gk(a);if(!G.has(k))G.set(k,{p:a,l:[]});G.get(k).l.push({k:gk(b),r})}
  // via più vicina: segmenti in una griglia, cercati ad anelli dal punto (la città intera ha decine di migliaia di segmenti)
  const RC=32,RG=new Map(),SG=[];let RX=0;city.roads.forEach(r=>{for(let i=0;i+1<r.p.length;i++){const a=r.p[i],b=r.p[i+1],n=SG.push([r,a,b])-1;for(let u=Math.floor(Math.min(a[0],b[0])/RC);u<=Math.floor(Math.max(a[0],b[0])/RC);u++)for(let v=Math.floor(Math.min(a[1],b[1])/RC);v<=Math.floor(Math.max(a[1],b[1])/RC);v++){const k=u*4096+v,l=RG.get(k);l?l.push(n):RG.set(k,[n]);RX=Math.max(RX,Math.abs(u),Math.abs(v))}}});
  city.nearRoad=(x,z,f=()=>true)=>{let bn=-1,bd=1e18;const cu=Math.floor(x/RC),cv=Math.floor(z/RC),fin=RX+Math.max(Math.abs(cu),Math.abs(cv))+1,prova=(u,v)=>{const l=RG.get(u*4096+v);if(l)for(const n of l){const[r,a,b]=SG[n];if(!f(r))continue;const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1,t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/L)),d=(a[0]+dx*t-x)**2+(a[1]+dz*t-z)**2;if(d<bd||d===bd&&n<bn){bd=d;bn=n}}};
    for(let q=0;q<=fin;q++){if(bn>=0&&q>1&&((q-1)*RC)**2>bd)break;if(!q)prova(cu,cv);else for(let i=-q;i<=q;i++){prova(cu+i,cv-q);prova(cu+i,cv+q);if(Math.abs(i)<q){prova(cu-q,cv+i);prova(cu+q,cv+i)}}}
    if(bn<0)return null;const[r,a,b]=SG[bn],dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1,t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/L));return{x:a[0]+dx*t,z:a[1]+dz*t,a:Math.atan2(dx,dz),r,d:Math.sqrt(bd),k:gk(t<.5?a:b)}};
  city.tour=(x,z,m,cnt,rnd)=>{const f=m==='auto'?r=>r.car:r=>r.kind!=='motorway',s=city.nearRoad(x,z,f),out=[];if(!s)return out;const leg=m==='auto'?260:m==='bici'?130:28;let k=s.k;const seen=new Set([k]);
    for(let i=0;i<cnt;i++){let d=0,name=s.r.n;for(let g=0;g<200&&d<leg;g++){const nd=G.get(k);if(!nd)break;let o=nd.l.filter(e=>f(e.r)&&!seen.has(e.k));if(!o.length)o=nd.l.filter(e=>f(e.r));if(!o.length)break;const e=o[Math.floor(rnd()*o.length)],q=G.get(e.k);if(!q)break;d+=Math.hypot(q.p[0]-nd.p[0],q.p[1]-nd.p[1]);k=e.k;seen.add(k);name=e.r.n||name}const q=G.get(k);if(q&&(!out.length||Math.hypot(q.p[0]-out[out.length-1].x,q.p[1]-out[out.length-1].z)>8))out.push({x:q.p[0],z:q.p[1],n:name})}return out};
  {const s=new Map();for(const r of city.roads)if(r.n&&!s.has(r.n)){const m=r.p[Math.floor(r.p.length/2)];s.set(r.n,[r.n,m[0],m[1]])}
   for(const w of[...data.ways,...data.areas])if(w.tags.name&&(w.tags.place==='square'||w.tags.historic||w.tags.tourism||w.tags.amenity==='place_of_worship'||w.tags.building)){const p=pj(w.pts[0]);s.set(w.tags.name,[w.tags.name,p[0],p[1]])}for(const w of data.nodes)if(w.tags.name&&(w.tags.place||w.tags.historic||w.tags.tourism||w.tags.railway)){const p=pj(w.p);s.set(w.tags.name,[w.tags.name,...p])}
   city.places=[...s.values()].filter(p=>Math.max(Math.abs(p[1]),Math.abs(p[2]))<ext).sort((a,b)=>a[0].localeCompare(b[0],'it'))}
  const RT=rng(5);if(carta){city.trees=carta.alberi.slice();if(!carta.chiome?.length)for(const[o]of carta.boschi){const xs=o.map(p=>p[0]),zs=o.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),c=Math.min(60,(x1-x0)*(z1-z0)/90);for(let i=0;i<c;i++){const x=x0+RT()*(x1-x0),z=z0+RT()*(z1-z0);if(inside(x,z,o)&&!solidAt(x,z))city.trees.push([x,z])}}} // boschi: rilevato il perimetro, non i singoli alberi
  else for(const w of data.nodes)if(w.tags.natural==='tree')city.trees.push(pj(w.p));for(const g of green)if(!carta&&g.tree&&city.trees.length<900){const xs=g.p.map(p=>p[0]),zs=g.p.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),c=Math.min(60,(x1-x0)*(z1-z0)/130);for(let i=0;i<c;i++){const x=x0+RT()*(x1-x0),z=z0+RT()*(z1-z0);if(inside(x,z,g.p)&&!solidAt(x,z)&&(city.nearRoad(x,z)?.d??9)>3)city.trees.push([x,z])}}
  if(carta)city.trees=alberiVeri(city.trees);city.trees=city.trees.filter(p=>!solidAt(p[0],p[1]));
  // mai pali, panchine o alberi nella fascia di marcia di una via, anche se la mappa li segna lì
  if(carta){city.pub=creaMaschera(carta);creaInCorsia(city);city.trees=city.trees.filter(p=>!city.inCorsia(p[0],p[1],.3));city.pali=sistemaPali(city);creaIncroci(city)}
  if(carta)carta.soste=carta.soste.filter(sostaLibera);
  city.lampNodes=carta?(carta.arredi.street_lamp||[]):data.nodes.filter(w=>w.tags.highway==='street_lamp').map(w=>pj(w.p));
  if(carta)city.porteNodi=carta.porte

  // ---- mappa delle superfici, a finestra mobile di 320 m
  const S=320,M=800,mk=()=>{const t=new THREE.DataTexture(new Uint8Array(M*M*4),M,M);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
  let front=mk(),back=mk();let pf=mappaPosa(),pb=mappaPosa();const zone=carta?zonePosa(city.roads,city.squares.filter(s=>s.p),H):[];city.shared={tP:{value:pf},tM:{value:front},uS:{value:S},uWet:{value:1},uLowPoly:{value:0},uO:{value:new THREE.Vector2(1e6,0)},...night};
  if(carta){const luci=[...city.lampNodes],G=new Set(luci.map(p=>(p[0]/40|0)+','+(p[1]/40|0)));for(const r of city.roads){if(/path|track|steps|motorway|proposed/.test(r.kind))continue;let a=14,s=1;for(let i=1;i<r.p.length;i++){const[p,q]=[r.p[i-1],r.p[i]],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;while(a<l){const x=p[0]+(q[0]-p[0])*a/l+(q[1]-p[1])/l*(r.w/2+.5)*s,z=p[1]+(q[1]-p[1])*a/l-(q[0]-p[0])/l*(r.w/2+.5)*s;if(!city.inCorsia(x,z)&&![-1,0,1].some(i=>[-1,0,1].some(j=>G.has(((x/40|0)+i)+','+((z/40|0)+j)))))luci.push([x,z]);a+=30;s=-s}a-=l}} /* STIMATO: dove la carta non ha lampioni, uno ogni 30 m come nelle vie vicine */
    const p=piantaSuolo(carta,mobile,luci);city.shared.tF={value:p.t};city.shared.uF={value:p.q}}else{const t=new THREE.DataTexture(new Uint8Array([0,115,0,255]),1,1);t.needsUpdate=true;city.shared.tF={value:t};city.shared.uF={value:new THREE.Vector4(0,0,0,0)}}
  const cv=document.createElement('canvas');cv.width=cv.height=M;const c=cv.getContext('2d',{willReadFrequently:true}),fasce=[0,1,2,3].map(()=>new Float32Array(M*M)),buffer=new Uint8ClampedArray(M*M*4);   // quattro piani riusati: niente memoria nuova a ogni passo
  const marcB=(carta?.marc||[]).map(p=>{let a=1e9,b=1e9,d=-1e9,e=-1e9;for(const[x,z]of p[0]){a=Math.min(a,x);b=Math.min(b,z);d=Math.max(d,x);e=Math.max(e,z)}return[p,a,b,d,e]});
  function*raster(ox,oz){const X=x=>((x-ox)/S+.5)*M,Z=z=>((z-oz)/S+.5)*M,hit=p=>p.some(q=>Math.abs(q[0]-ox)<S*.75&&Math.abs(q[1]-oz)<S*.75),poly=(p,f)=>{c.fillStyle=f;c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.closePath();c.fill('evenodd')};
    const versa=()=>c.getImageData(0,0,1,1);const near=[];for(const k of cells.values())if(Math.abs(k.x-ox)<S/2+C&&Math.abs(k.z-oz)<S/2+C)near.push(...k.b);
    c.fillStyle='#000';c.fillRect(0,0,M,M);{let n=0;for(const b of near){poly(b.o,'#fff');for(const h of b.holes)poly(h,'#000');if(++n%40===0){versa();yield}}}versa();yield;
    for(const w of wallsW)if(hit(w)){c.strokeStyle='#fff';c.lineWidth=1.6/S*M;c.beginPath();w.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.stroke()}
    const sol=fasce[0];for(let y=0;y<M;y+=40){const sd=c.getImageData(0,y,M,40).data;for(let i=0,k=y*M;i<M*40;i++)sol[k+i]=sd[i*4]/255;yield}
    const pass=function*(s,r,ax,o=new Float32Array(M*M)){const st=ax?M:1,ln=ax?1:M;for(let j=0;j<M;j++){if(j%40===39)yield;let t=0,b=j*ln;for(let i=-r;i<=r;i++)t+=s[b+Math.min(M-1,Math.max(0,i))*st];for(let i=0;i<M;i++){o[b+i*st]=t/(2*r+1);t+=s[b+Math.min(M-1,i+r+1)*st]-s[b+Math.max(0,i-r)*st]}}return o};
    let nr=sol,wd=sol,far=null;{const[,A,B,C2]=fasce;nr=yield*pass(sol,2,0,A);nr=yield*pass(nr,2,1,B);nr=yield*pass(nr,2,0,A);nr=yield*pass(nr,2,1,B);wd=yield*pass(sol,10,0,A);wd=yield*pass(wd,10,1,C2);wd=yield*pass(wd,10,0,A);wd=yield*pass(wd,10,1,C2)}yield;if(!carta){far=yield*pass(wd,60,0);far=yield*pass(far,60,1)}
    if(carta){const F={a:'#000',b:'#f00',c:'#050',d:'#070',v:'#0f0'};c.fillStyle=F.v;c.fillRect(0,0,M,M);c.lineWidth=1;
      // dentro le mura il verde è rilevato pezzo per pezzo: ciò che la carta lascia vuoto (sotto le fontane, a filo delle case) è pavimentato, non prato
      c.fillStyle=F.b;c.beginPath();carta.interno.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.fill();let n=0;
      for(const p of carta.sup){if(p.b[0]>ox+S/2||p.b[2]<ox-S/2||p.b[1]>oz+S/2||p.b[3]<oz-S/2)continue;c.fillStyle=c.strokeStyle=F[p.k];c.beginPath();for(const r of p.r){r.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.closePath()}c.fill('evenodd');c.stroke();if(++n%24===0){versa();yield}}c.fillStyle=F.b;c.beginPath();SELCIATO.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.closePath();c.fill();versa();yield;
      // via e piazza San Pellegrino: lastre di peperino (R=.63) dove la carta dice pavimentato
      c.fillStyle=c.strokeStyle='#a10000';c.beginPath();PIAZZA.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.closePath();c.fill();c.beginPath();PLEBISCITO.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.closePath();c.fill();c.globalCompositeOperation='darken';c.lineCap=c.lineJoin='round';c.strokeStyle='#a1ffff';for(const r of city.roads)if(/San Pellegrino$/.test(r.n||'')&&hit(r.p)){c.lineWidth=(Math.max(r.w,4)+5)/S*M;c.beginPath();r.p.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.stroke()}c.fillStyle='#a1ffff';c.beginPath();LASTRE.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.closePath();c.fill();c.globalCompositeOperation='source-over';versa();yield}
    else{c.fillStyle='#012';c.fillRect(0,0,M,M);}for(const g of carta?[]:green)if(hit(g.p)||inside(ox,oz,g.p))poly(g.p,g.f);
    c.lineCap=c.lineJoin='round';const L=(carta?[]:city.roads).filter(r=>hit(r.p)||r.p.some((q,i)=>i&&Math.hypot(q[0]-ox,q[1]-oz)<600)).sort((a,b)=>(a.s==='a')-(b.s==='a')||a.w-b.w);
    for(const r of L){c.strokeStyle=r.s==='b'?'#f00':r.s==='d'?'#070':'#001';c.lineWidth=(r.w+(r.s==='b'?1.5:0))/S*M;c.beginPath();r.p.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.stroke()}yield;
    // sotto i marciapiedi rilevati il suolo continua quello della via accanto: la pavimentazione arriva fino al cordolo, senza strisce né sfumature che lo shader leggerebbe come lastre
    if(carta){c.globalCompositeOperation='lighter';c.fillStyle=c.strokeStyle='#00f';c.lineWidth=2;let n=0;for(const[p,x0,z0,x1,z1]of marcB){if(x0>ox+S/2||x1<ox-S/2||z0>oz+S/2||z1<oz-S/2)continue;if(++n%30===0){versa();yield};c.beginPath();for(const l of p){l.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.closePath()}c.fill('evenodd');c.stroke()}c.globalCompositeOperation='source-over';versa();yield}
    const sf=buffer,D=back.image.data;for(let y=0;y<M;y+=80){sf.set(c.getImageData(0,y,M,80).data,y*M*4);yield}
    if(carta){let l=[];for(let y=1;y<M-1;y++){for(let x=1,i=y*M+1;x<M-1;x++,i++)if(sf[i*4+2]>60){sf[i*4+3]=0;l.push(i)}if(y%40===0)yield}yield;
      for(let g=0;g<7&&l.length;g++){const v=254-g,resto=[];for(const i of l){let s=-1;for(const k of[i-1,i+1,i-M,i+M])if(sf[k*4+3]>v){s=k;break}if(s<0)resto.push(i);else{sf[i*4]=sf[s*4];sf[i*4+1]=sf[s*4+1];sf[i*4+3]=v}}l=resto;yield}}
    for(let y=0,i=0;y<M;y++){for(let x=0;x<M;x++,i++){const wx=(x/M-.5)*S+ox,wz=(y/M-.5)*S+oz;let r=sf[i*4],g=sf[i*4+1];
        if(!carta&&sf[i*4+2]>25){if(far[i]<.035){r=0;g=255}else if(old(wx,wz)&&far[i]>.2){r=255;g=0}else{r=0;g=far[i]<.10?110:0}} // spazi non mappati: prato, cortili o lastricato
        const nn=g>60?0:noise(((wx/260)%1+1)%1,((wz/260)%1+1)%1,40,201)*.7+noise(((wx/260)%1+1)%1,((wz/260)%1+1)%1,100,202)*.3;
        D[i*4]=r;D[i*4+1]=g;D[i*4+2]=g>60?0:Math.min(255,Math.max(0,(nn-.635)*4.5)*255);D[i*4+3]=255*Math.max(.15,(1-.5*Math.min(1,nr[i]*1.6))*(1-.95*Math.min(1,wd[i])))}if(y%8===7)yield}
    yield*disegnaPosa(pb,zone,ox,oz,S);[pf,pb]=[pb,pf];city.shared.tP.value=pf;
    back.needsUpdate=true;[front,back]=[back,front];city.shared.tM.value=front;city.shared.uO.value.set(ox,oz)}
  city.cuociSuolo=(x,z)=>{for(const _ of raster(x,z));return front.image.data};city.zoneSuolo=zone;   // per gli strumenti: calcolo dal vivo di una finestra
  // suolo cotto: composto da un worker; qui resta solo lo scambio delle due mappe
  let cotto=null;if(carta&&!globalThis.__suoloVivo)creaSuoloCotto(zone,(import.meta.env?.BASE_URL??'/')+'data/suolo/').then(q=>{cotto=city.suoloCotto=q;if(q){ras=null;rx=1e9}});
  const scambia=m=>{const vD=back.image.data,vK=pb.image.data;back.image.data=m.D;pb.image.data=m.K;cotto.rendi(vD,vK,m.L?mettiLuce(m.L,m.ox,m.oz):null);pb.needsUpdate=back.needsUpdate=true;[pf,pb]=[pb,pf];[front,back]=[back,front];city.shared.tP.value=pf;city.shared.tM.value=front;city.shared.uO.value.set(m.ox,m.oz)};
  const at=(x,z,k)=>{const o=city.shared.uO.value,i=Math.floor(((x-o.x)/S+.5)*M),j=Math.floor(((z-o.y)/S+.5)*M);return i<0||j<0||i>=M||j>=M?(k===3?.8:0):front.image.data[(j*M+i)*4+k]/255};
  city.mapAt=(x,z)=>[at(x,z,0),at(x,z,1),at(x,z,2)];city.occ=(x,z)=>at(x,z,3);
  city.surface=(x,z,y)=>{const gh=H(x,z);if(y!==undefined&&y<gh-2&&inGalleria(x,z,y))return{k:'sterrato',grip:.72,rough:.45,drag:.3};if(y!==undefined&&y>gh+.55)return{k:'pietra',grip:.9,rough:.25,drag:0};const b=at(x,z,0),g=at(x,z,1),w=at(x,z,2)*city.shared.uWet.value;let s=g>.75?{k:'erba',grip:.55,rough:.6,drag:1}:g>.25?{k:'sterrato',grip:.66,rough:.5,drag:.45}:b>.5?{k:'basolato',grip:.84,rough:.42,drag:.06}:{k:'asfalto',grip:1,rough:.06,drag:0};if(b>.5&&b<.8&&s.k==='basolato')s.lastre=true;if(w>.3&&g<.25)s={...s,k:s.k+' bagnato',grip:s.grip*(b>.5?.52:.68),wet:true};return s};
  // ---- geometria: terreno reale DEM ad alta fedeltà (visivo denso + collider fisico leggero per avvio istantaneo)
  const mats=materials(T,city.shared),fix=world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  if(carta&&data.orizzonte){const b=boschiAttorno(data.orizzonte,carta);city.shared.tBo={value:b.t};city.shared.uBo={value:b.q};city.shared.uInvB={value:0}}
  const muroM=mats.stone,terraM=carta?groundMaterial(T,city.shared):null,suolo=carta?creaSuolo(carta,carta.scavo?.H||H,terraM,mobile,data.orizzonte?quotaOrizzonte(data.orizzonte):null):null,rilievi=carta?creaRilievi(carta,{H,T,RAPIER,world,fix,mobile,muro:muroM,suolo:terraM,marcia:carta?groundMaterial(T,city.shared,true):null,centro:city.inCentro,pep:mats.pep}):null;city.velo=rilievi?.velo||new Set();
  const segnaletica=carta?creaSegnaletica({carta,city,T,mobile}):null;if(carta){root.add(suolo.root,rilievi.root,segnaletica.root);city.segnaletica=segnaletica;{const t=creaTombini(city);root.add(t.root);city.tombini=t.quanti}root.add(creaFasce(carta.scavo?.H||H,mats.pep));colliderSuolo(carta,RAPIER,world,fix);const sotto=creaSottopasso({carta,RAPIER,world,fix,suolo:terraM});if(sotto)root.add(sotto.root);{const q=creaDante({carta,RAPIER,world,fix,suolo:terraM,pietra:muroM});if(q)root.add(q.root)}{const q=creaSanBiele({carta,RAPIER,world,fix,suolo:terraM});if(q)root.add(q.root)}{const q=creaGallerie({carta,RAPIER,world,fix,suolo:terraM});if(q)root.add(q.root)}{const q=creaPonteFerrovia({carta,RAPIER,world,fix,suolo:terraM,pietra:muroM});if(q)root.add(q.root)}{const q=creaCrispi({carta,RAPIER,world,fix,city,pietra:muroM});if(q)root.add(q.root)}{const arco=pontedelDuomo({carta,RAPIER,world,fix,pietra:muroM});if(arco)root.add(arco)}{const per=creaPeriferia({carta,city,RAPIER,world,fix});if(per)root.add(per.root)}{const cim=creaCimini({city,H,RAPIER,world,fix,mobile});if(cim)root.add(cim.root)}city.quota=(x,z,r)=>{const qc=city.quotaCimini?.(x,z);if(qc!=null)return qc;if(r&&(r.ponte>=0||r.testa>=0)){const p=carta.ponti[r.ponte>=0?r.ponte:r.testa];const y=p?quotaSu(p,x,z):null;if(y!==null&&(r.ponte>=0||Math.abs(y-H(x,z))<2.2))return y}return H(x,z)+(city.pub(x,z)===2?.12:0)}}
  else{city.quota=H;const seg=mobile?140:200,span=(ext+400)*2,g=new THREE.PlaneGeometry(span,span,seg,seg).rotateX(-Math.PI/2);
   const pos=g.attributes.position,nor=g.attributes.normal,gg=new Float32Array(pos.count),nv=V();
   for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),h=H(x,z);pos.setY(i,h);gg[i]=h;nv.set(H(x-2,z)-H(x+2,z),4,H(x,z-2)-H(x,z+2)).normalize();nor.setXYZ(i,nv.x,nv.y,nv.z)}
   g.setAttribute('g',new THREE.BufferAttribute(gg,1));const m=new THREE.Mesh(g,groundMaterial(T,city.shared));m.receiveShadow=true;root.add(m);
   const cSeg=mobile?70:96,cg=new THREE.PlaneGeometry(span,span,cSeg,cSeg).rotateX(-Math.PI/2),cp=cg.attributes.position;
   for(let i=0;i<cp.count;i++)cp.setY(i,H(cp.getX(i),cp.getZ(i)));
   world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(cp.array),new Uint32Array(cg.index.array)).setFriction(.85),fix);
   cg.dispose()}
  const toGroupPasso=function*(bins){const G=new THREE.Group();let nv=0;for(const k in bins){if(nv>9000){yield;nv=0}nv+=bins[k].p.length/3;const b=bins[k],g=new THREE.BufferGeometry();for(const[n,a,s]of[['position',b.p,3],['normal',b.n,3],['color',b.c,3],['g',b.g,1]])g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));g.setIndex(b.i);const m=new THREE.Mesh(g,mats[b.m]);m.castShadow=!/glass|metal|vetro/.test(b.m);m.receiveShadow=true;G.add(m)}root.add(G);return G},toGroup=bins=>{const g=toGroupPasso(bins);let r;while(!(r=g.next()).done);return r.value};
  // tinte vere degli intonaci (sRGB → lineare, perché il colore per vertice è lineare): dentro le mura ocra, crema e rosa mattone; fuori chiari e neutri
  const lin=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]},DENTRO=['#d9b272','#cf9c5c','#d69c7c','#e5d3a8','#e3bb8c','#cdb893','#c2866a','#e9ce8e','#dacdb2','#deb078','#c8a878'].map(lin),FUORI=['#eae0c8','#e0d0ae','#e8cf9f','#d9c6ab','#efe9dc','#deb48c','#cfc6b6','#e4d3bd','#d8bd96'].map(lin);
  const PERS=['#2f4a38','#3d5a46','#4b3526','#5c4a3a','#54606a','#39483c'].map(lin),TAPP=['#d9d2c0','#e6e3dc','#8a7b66','#b9b4aa','#6d7a6e'].map(lin),PORTE=['#5a3a24','#472d1d','#3a4a3c','#6b4a30','#403c38'].map(lin);
  const pq=(()=>{const[x,z]=pj([42.41425,12.10455]);return(X,Z)=>Math.hypot(X-x,Z-z)<170})(); // San Pellegrino: quasi tutto peperino a vista
  const look=b=>{const l=look0(b);if(b.tintaFronte){l.plaster=true;l.tint=b.tintaFronte}return l};   // casa con una facciata modellata: gli altri lati ne prendono la tinta
  const pilastro=b=>b.cx>-480&&b.cx<-215&&b.cz>-285&&b.cz<-60;   // Trinità, San Giovanni Decollato, Liberatrice, Sant'Agostino: quasi tutto intonaco (immagini di settembre 2025)
  const look0=b=>{const R=rng(b.seed),o=old(b.cx,b.cz),mt=b.t['building:material']||b.t.material||'',sacro=/church|cathedral|chapel|basilica|castle/.test(b.t.building+' '+(b.t.historic||'')),pick=a=>a[Math.floor(R()*a.length)];
    if(carta&&!o&&!b.noto&&!sacro&&!torre(b)&&!mt&&!b.leggero)return{R,...aspettoFuori(b,R)};
    let plaster=b.dopo||(b.noto?b.noto.muro==='plaster':(Math.hypot(b.cx+221,b.cz+480)<26||Math.hypot(b.cx+233,b.cz+439)<24||Math.hypot(b.cx+109,b.cz+510)<18||Math.hypot(b.cx+82.5,b.cz+505)<24)?true:/plaster/.test(mt)||(!/stone|tuff/.test(mt)&&!sacro&&!torre(b)&&!(b.arco&&o)&&R()<(o?pq(b.cx,b.cz)?0:pilastro(b)?.96:.74:.97)));const v=.78+R()*.22,k=.74+R()*.18;
    const roccaCol=Math.hypot(b.cx+221,b.cz+480)<26||Math.hypot(b.cx+233,b.cz+439)<24?[0.85,0.78,0.64]:Math.hypot(b.cx+109,b.cz+510)<18?[0.93,0.90,0.85]:Math.hypot(b.cx+82.5,b.cz+505)<24?[0.79,0.68,0.52]:null;
    // Porta della Verità (torri/mura medievali) e Chiesa di Santa Maria della Verità: peperino a faccia-vista
    const veritaPietra=(b.cx>245&&b.cx<268&&b.cz>82&&b.cz<176)||(b.cx>274&&b.cx<318&&b.cz>72&&b.cz<118);
    if(veritaPietra)plaster=false;
    let tint=plaster?pick(o?DENTRO:FUORI).map(x=>Math.min(1,x*k)):[v,v*(.97+R()*.03),v*(.92+R()*.08)];if(b.dopo)tint=tintaDopoguerra(b);const col=b.t['building:colour'];if(col&&plaster)try{const c=new THREE.Color(col);tint=[c.r,c.g,c.b].map(x=>.08+x*.85)}catch(e){}if(roccaCol)tint=roccaCol;
    const g=R(),st={moderno:!o&&plaster,cornici:plaster?R()<(o?.62:.12):R()<.3,marcapiano:o&&R()<.55,infissi:pick(o?PERS:TAPP),porta:pick(PORTE),telaio:R()<.6?[.24,.13,.07]:[.70,.68,.62],senzaPersiane:!plaster&&R()<.55||sacro,zoccolo:plaster?g<.45?tint.map(x=>x*.55):g<.75?[2.92,2.91,2.88]:null:null};
    return{R,plaster,tint,st}};
  const tris=b=>{const f=THREE.ShapeUtils.triangulateShape(b.o.map(p=>new THREE.Vector2(p[0],p[1])),b.holes.map(h=>h.map(p=>new THREE.Vector2(p[0],p[1])))),v=[...b.o,...b.holes.flat()];return f.map(t=>t.map(i=>v[i]))};
  function roof(b,K,R,m){const o=b.o,y=b.topY,rt=[.9+R()*.25,.9+R()*.12,.9+R()*.1],flat=b.noto?.piatto||torre(b)||/flat/.test(b.t['roof:shape']||'')||(b.fl>4&&!old(b.cx,b.cz))||b.A>1400&&!old(b.cx,b.cz),tri=(p,q,r,n,mm,t)=>K.quad(mm,p,q,r,r,n,t);
    const sees=!b.holes.length&&o.every((p,i)=>{const q=o[(i+1)%o.length];return(q[0]-p[0])*(b.cz-p[1])-(q[1]-p[1])*(b.cx-p[0])>.3});
    if(flat||!sees){for(const t of tris(b))tri(V(t[0][0],y,t[0][1]),V(t[1][0],y,t[1][1]),V(t[2][0],y,t[2][1]),V(0,1,0),flat?'plaster':m||'coppi',flat?[.30,.28,.25]:rt);return}
    // falde verso un colmo parallelo al lato piu' lungo, con gronda
    let L=0,ax=[1,0];o.forEach((p,i)=>{const q=o[(i+1)%o.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l>L){L=l;ax=[(q[0]-p[0])/l,(q[1]-p[1])/l]}});const u=o.map(p=>(p[0]-b.cx)*ax[0]+(p[1]-b.cz)*ax[1]),w=o.map(p=>Math.abs(-(p[0]-b.cx)*ax[1]+(p[1]-b.cz)*ax[0])),hl=Math.max(0,(Math.max(...u)-Math.min(...u))/2-Math.max(...w)*.9),rh=Math.min(3.2,Math.max(.7,Math.max(...w)*.36)),um=(Math.max(...u)+Math.min(...u))/2;
    const rp=k=>{const t=Math.max(-hl,Math.min(hl,u[k]-um))*.98+um;return V(b.cx+ax[0]*t,y+rh,b.cz+ax[1]*t)};
    o.forEach((p,i)=>{const j=(i+1)%o.length,q=o[j],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,nx=(q[1]-p[1])/l,nz=-(q[0]-p[0])/l,k=m?0:.4,P=V(p[0]+nx*k,y-(k?.07:.02),p[1]+nz*k),Q=V(q[0]+nx*k,y-(k?.07:.02),q[1]+nz*k),r0=rp(i),r1=rp(j),n=V().crossVectors(V().subVectors(Q,P),V().subVectors(r0,P)).normalize();if(n.y<0)n.negate();K.quad(m||'coppi',P,Q,r1,r0,n,rt,.004);if(!m){K.quad('wood',P.clone().setY(P.y-.1),Q.clone().setY(Q.y-.1),Q,P,V(nx,0,nz),[.4,.3,.22]);K.quad('wood',P,Q,V(q[0],y-.02,q[1]),V(p[0],y-.02,p[1]),V(0,-1,0),[.34,.25,.18])}});
    if(!m&&R()<.82){const x=b.cx+(R()-.5)*2.4,z=b.cz+(R()-.5)*2.4;K.box('plaster',V(x,y+rh+.35,z),V(ax[0],0,ax[1]),V(-ax[1],0,ax[0]),.28,.65,.24,[.82,.72,.62]);K.box('coppi',V(x,y+rh+.72,z),V(ax[0],0,ax[1]),V(-ax[1],0,ax[0]),.36,.08,.32,[.72,.38,.24]);
      if(R()<.45&&!old(b.cx,b.cz)){const tx=b.cx+(R()-.5)*3,tz=b.cz+(R()-.5)*3;K.box('metal',V(tx,y+rh+1.2,tz),V(1,0,0),V(0,0,1),.025,1.2,.025,[.4,.42,.45]);K.box('metal',V(tx,y+rh+2.1,tz),V(1,0,0),V(0,0,1),.45,.02,.02,[.4,.42,.45])}}}
  const rings=b=>[b.o,...b.holes];
  // vicino più alto (o quota da cui il muro spunta) lungo tutto il lato: le pareti sepolte tra due case non si disegnano
  const chi=(b,x,z)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=cells.get(key(x+i*C,z+j*C));if(c)for(const o of c.b)if(o!==b&&!aperto(o)&&x>o.bb[0]&&x<o.bb[2]&&z>o.bb[1]&&z<o.bb[3]&&inside(x,z,o.o)&&!o.holes.some(h=>inside(x,z,h)))return o}return null};
  function sepolto(b,p,q){const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,nx=(q[1]-p[1])/l*.25,nz=-(q[0]-p[0])/l*.25;let y=1e9;for(const t of l<1.5?[.5]:[.12,.5,.88]){const o=chi(b,p[0]+(q[0]-p[0])*t+nx,p[1]+(q[1]-p[1])*t+nz);if(!o||o.arco)return null;y=Math.min(y,o.topY)}return y-.4}
  function touching(b,A,Bp){const mx=(A[0]+Bp[0])/2,mz=(A[1]+Bp[1])/2,l=Math.hypot(Bp[0]-A[0],Bp[1]-A[1])||1,x=mx+(Bp[1]-A[1])/l*.5,z=mz-(Bp[0]-A[0])/l*.5;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=cells.get(key(x+i*C,z+j*C));if(c)for(const o of c.b)if(o!==b&&!aperto(o)&&inside(x,z,o.o)&&!o.holes.some(h=>inside(x,z,h)))return o}return null}
  const attorno=b=>({lato:(p,q)=>{if(aperto(b))return{};const sp=sepolto(b,p,q);return{via:sp!==null&&sp>=b.topY-.75,y0:sp,cieco:sp!==null||!!touching(b,p,q)}},libero:(x,z)=>city.pub(x,z)>0,dentro:(x,z)=>inside(x,z,b.o),tris:o=>THREE.ShapeUtils.triangulateShape(o.map(p=>new THREE.Vector2(p[0],p[1])),[]).map(t=>t.map(i=>o[i]))});
  function*detail(c){const bins={},K=kit({R:Math.random,bins,col:null,spots:[],intero:true});
    for(const b of c.b){if(b.modello||b.proprio)continue;if(b.leggero){leggero(b,{K:kit({R:Math.random,bins,col:null,spots:[],intero:true}),R:rng(b.seed),fine:true,...attorno(b)});yield;continue}const{R,plaster,tint,st}=look(b),k=kit({R,bins,col:null,spots:[],intero:true}),wall=plaster?'plaster':'stone',fh=(b.top-.1)/b.fl;
      for(const r of rings(b))for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<.1)continue;const A=V(p[0],0,p[1]),Q=V(q[0],0,q[1]),n=V((q[1]-p[1])/l,0,-(q[0]-p[0])/l),sp=sepolto(b,p,q);if(sp!==null&&sp>=b.topY-.75)continue;const tc=sp===null?touching(b,p,q):null,nb=sp!==null||tc,basso=sp??tc?.topY,sopra=nb&&!b.arco&&!torre(b)&&l>=2.4&&b.topY-basso>fh*.85&&b.t.building!=='roof',y0=sp??(b.arco?b.gMax+3.4:b.gMin-3.5);
        if(!nb&&b.t.name&&facciataPiazza(k,b,n,A,Q,H));else if(sopra&&!fronteDi(p[0],p[1],q[0],q[1])){k.facade(A,Q,n,b.gMin-3.5,b.gMax+fh,b.fl,fh,wall,tint,{...st,basso,coperto:sp!==null});yield}else if(nb||l<1.6||b.arco||b.t.building==='roof')k.quad(wall,V(p[0],y0,p[1]),V(q[0],y0,q[1]),V(q[0],b.topY,q[1]),V(p[0],b.topY,p[1]),n,tint,.003);else if(!(b.dopo&&facciataDopoguerra(k,b,A,Q,n,b.gMin-3.5,H,tint))&&!facciataPropria(k,b,A,Q,n,b.gMin-3.5,H)){if(b.noto?.sobrio)st.skip=(m,f)=>!f||R()<.5;const botteghe=b.vani?.filter(v=>Math.abs((v.x-A.x)*n.x+(v.z-A.z)*n.z)<.6);let o=st;if(botteghe?.length){const l_=A.distanceTo(Q),ux=(Q.x-A.x)/l_,uz=(Q.z-A.z)/l_,prima=st.skip;o={...st,skip:(m,f)=>!f&&botteghe.some(v=>Math.abs((v.x-A.x)*ux+(v.z-A.z)*uz-m)<v.w/2+1.2)||!!prima?.(m,f)}} /* dove c'è una bottega niente portoni né finestre al piano terra */
        k.facade(A,Q,n,b.gMin-3.5,b.gMax+fh,b.fl,fh,wall,tint,o);yield}}   // un lato per volta: i palazzi grandi non fermano il fotogramma
      if(b.arco)for(const t of tris(b)){const y=b.gMax+3.4;k.quad(wall,V(t[0][0],y,t[0][1]),V(t[1][0],y,t[1][1]),V(t[2][0],y,t[2][1]),V(t[2][0],y,t[2][1]),V(0,-1,0),tint)}
      roof(b,k,R);yield}
    yield;c.G=yield*toGroupPasso(bins);c.G.visible=false;c.full=true}
  function masse(c,bins,idx,pos,lontane){const K=kit({R:Math.random,bins,col:null,spots:[],intero:true}),nulla={quad(){},box(){}},tq=(a,b,d,e)=>{const k=pos.length/3;for(const v of[a,b,d,e])pos.push(v[0],v[1],v[2]);idx.push(k,k+1,k+2,k,k+2,k+3)};
    for(const b of c.b){if(b.proprio)continue;if(b.leggero){if(lontane)continue;leggero(b,{K,R:rng(b.seed),fine:false,solido:tq,...attorno(b)});continue}const F=b.modello&&!lontane?nulla:K,L0=look(b),R=L0.R,tint=L0.plaster?L0.tint:L0.tint.map((x,i)=>x*[.27,.235,.19][i]),pass=b.arco||/roof|bridge|carport|canopy/.test(b.t.building||'')||b.t.covered==='yes'||b.t.layer==='1';for(const r of rings(b))for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<.1)continue;const sp=sepolto(b,p,q);if(sp!==null&&sp>=b.topY-.75)continue;const y0=b.arco?b.gMax+3.4:sp??b.gMin-3.5;const bs=sp??touching(b,p,q)?.topY??-1e9;if(L0.st.balconi&&b.fl>2&&l>5&&!b.arco&&b.topY-bs>3&&!fronteDi(p[0],p[1],q[0],q[1])/* niente balconi a caso davanti a un fronte modellato */){const bl=L0.st.balconi,nc=Math.max(1,Math.floor(l/(L0.st.moderno?3.1:2.9))),w=l/nc,fh=(b.top-.1)/b.fl,ux=(q[0]-p[0])/l,uz=(q[1]-p[1])/l,nx=uz,nz=-ux,pt=(s,y,d)=>V(p[0]+ux*s+nx*d,y,p[1]+uz*s+nz*d),nn=V(nx,0,nz),cl=[4.62,.6,.56],pr=bl.para||[4.20,.20,.21];
        for(let c=0;c<nc;c++){if(!conBalcone(bl,c,nc))continue;let c1=c;if(bl.lungo)while(c1+1<nc&&conBalcone(bl,c1+1,nc))c1++;const s0=bl.lungo?c*w:c*w+w/2-1.15,s1=bl.lungo?(c1+1)*w:c*w+w/2+1.15;for(let f=1;f<b.fl;f++){const y=b.gMax+f*fh;if(y<bs-.35)continue;F.quad('far',pt(s0,y+(bl.para?.1:.2),.95),pt(s1,y+(bl.para?.1:.2),.95),pt(s1,y+1.18,.95),pt(s0,y+1.18,.95),nn,bl.para?pr:[4.30,.29,.28]);F.quad('far',pt(s0,y+.02,.96),pt(s1,y+.02,.96),pt(s1,y+.21,.96),pt(s0,y+.21,.96),nn,cl);F.quad('far',pt(s0,y+.02,0),pt(s1,y+.02,0),pt(s1,y+.02,.96),pt(s0,y+.02,.96),V(0,-1,0),cl)}c=c1}}const fr=fronteDi(p[0],p[1],q[0],q[1]),t0=b.tintaFronte&&fr?.muro||tint;if(!fr?.cotto){/* fronte modellato: da lontano c'è il suo prospetto cotto; chiese, torri e fronti senza cottura restano muri ciechi (+32), mai finestre a caso */F.quad('far',V(p[0],y0,p[1]),V(q[0],y0,q[1]),V(q[0],b.topY,q[1]),V(p[0],b.topY,p[1]),V((q[1]-p[1])/l,0,-(q[0]-p[0])/l),fr||torre(b)||b.t.building==='church'?[t0[0]+32,t0[1],t0[2]]:t0,.006);}if(!pass)tq([p[0],b.gMin-3.5,p[1]],[q[0],b.gMin-3.5,q[1]],[q[0],b.topY,q[1]],[p[0],b.topY,p[1]])}
      const n0=bins,rb={},kr=kit({R,bins:rb,col:null,spots:[],intero:true});roof(b,{quad:(m,a,e,d,f,n,t)=>{F.quad('far',a,e,d,f,n,m==='coppi'?[t[0]*.41,t[1]*.18,t[2]*.105]:t);if(!pass){const k=pos.length/3;for(const v of[a,e,d,f])pos.push(v.x,v.y,v.z);idx.push(k,k+1,k+2,k,k+2,k+3)}},box(){}},R,'coppi')}}
  function far(c){if(c.L)return;const bins={},idx=[],pos=[];masse(c,bins,idx,pos);
    c.L=toGroup(bins);c.pos=new Float32Array(pos);c.idx=new Uint32Array(idx)}
  const solid=c=>{if(c.col||!c.idx?.length)return;c.col=world.createCollider(RAPIER.ColliderDesc.trimesh(c.pos,c.idx).setFriction(.7),fix)};
  // mura urbane, porte e campanile: sempre pronti, a settori di 128 m accesi per distanza
  const sett=[];
  {const G=new Map(),MC=128,kitCella=(x,z)=>{const k=Math.floor(x/MC)+','+Math.floor(z/MC);let g=G.get(k);if(!g){const bins={};G.set(k,g={bins,x:(Math.floor(x/MC)+.5)*MC,z:(Math.floor(z/MC)+.5)*MC,K:kit({R:rng(9),bins,col:null,spots:[],intero:true})})}return g.K};
   const gates=carta?carta.porte.map(([n,x,z])=>({n,x,z})):data.nodes.filter(w=>w.tags.historic==='city_gate').map(w=>{const[x,z]=pj(w.p);return{n:w.tags.name||'',x,z}});
   city.porte=buildPorte({city,mura:wallsW,gates,ingressi:carta?.ingressi||[],core,H,solidAt,kitCella,col:d=>world.createCollider(d.setFriction(.8),fix),RAPIER});
   {const a=B.find(b=>b.proprio&&!b.pellegrino);if(a)arcoAscenzi(kitCella(a.cx,a.cz),H,a.topY,d=>world.createCollider(d.setFriction(.8),fix),RAPIER)}
   if(B.some(b=>b.t.name==='Cattedrale di San Lorenzo')){const[x,z]=pj([42.41513,12.101226]);campanile(kitCella(x,z),x,z,H(x,z));if(carta){piazzaMorte(kitCella(-307,313),H,d=>world.createCollider(d.setFriction(.8),fix),RAPIER);if(B.some(b=>b.t.name==='Palazzo Gatti')){lineaVia([[-16.2,374.9],[-31.5,364.6],[-42.5,357.6],[-62.8,348.4],[-102.3,331.4],[-129.2,320.9],[-148.4,313.9]]);arrediGatti(kitCella(-12,374),H,d=>world.createCollider(d.setFriction(.8),fix),RAPIER,solidAt)}costruisciPellegrino(kitCella(-115,436),H,city,d=>world.createCollider(d.setFriction(.8),fix),RAPIER);fontanaGesu(kitCella(-260,213),H,d=>world.createCollider(d.setFriction(.8),fix),RAPIER);arrediPonteDuomo(kitCella(-365,299),H,d=>world.createCollider(d.setFriction(.8),fix),RAPIER);costruisciSacrario(kitCella,H,city,d=>world.createCollider(d.setFriction(.8),fix),RAPIER);costruisciVerdeCentro(kitCella,H,city);scalePiazza(kitCella,H,d=>world.createCollider(d.setFriction(.8),fix),RAPIER);const q0=city.quota;city.quota=(x,z,r)=>altezzaScala(x,z)??q0(x,z,r)}}
   for(const g of G.values())if(Object.keys(g.bins).length)sett.push({G:toGroup(g.bins),x:g.x,z:g.z})}

  // ---- flusso attorno al giocatore: si costruisce e si disegna per vicinanza E visibilità (vista.js)
  if(carta)city.vista=creaVista(B,H,carta.area);const VI=city.vista,OMBRA=70; // entro OMBRA metri le case nascoste restano come sagome: la loro ombra può vedersi
  const vede=c=>!VI||VI.case(c.x,c.z);let ox_=1e9,oz_=0;
  const palazzi=data.palazzi?creaPalazzi(data.palazzi,{B,H,T,shared:city.shared,mobile}):null;if(palazzi)root.add(palazzi.root);city.palazzi=palazzi;
  const luoghi=data.landmark?creaLandmark(data.landmark,{H,T,shared:city.shared,mobile,celle:cell,col:d=>world.createCollider(d.setFriction(.8),fix),RAPIER}):null;if(luoghi)root.add(luoghi.root);city.luoghiModellati=luoghi;
  // da sagoma a casa definita: la sagoma si dissolve davanti alla facciata già pronta, invece di sparire di colpo
  const sfumature=[...Array(mobile?6:12)].map(()=>{const m=dissolvi(mats.far),q=new THREE.Mesh(new THREE.BufferGeometry().copy(vuoto),m);q.position.y=-900;q.receiveShadow=true;q.visible=false;root.add(q);return{m,c:null}});let ora_=0,sfuma_=0;
  const molla=c=>{if(!c.sf)return;c.L?.traverse(o=>{if(o.material===c.sf.m)o.material=mats.far});c.sf.c=null;c.sf=null};
  const passa=(c,f)=>{const eraL=c.L?.visible,eraG=c.G?.visible;if(c.fu===undefined)c.fu=f?1:0;
    if(!c.sf&&c.fu!==(f?1:0)){const s=(f?eraL:eraG)&&c.L&&c.d<220?sfumature.find(q=>!q.c):null;if(s){s.c=c;c.sf=s;c.L.traverse(o=>{if(o.material===mats.far)o.material=s.m})}else c.fu=f?1:0}
    if(c.sf){c.fu=Math.max(0,Math.min(1,c.fu+(f?1:-1)*passo_/.55));c.sf.m.userData.u.value=c.fu;sfuma_++;if(c.fu===(f?1:0))molla(c)}
    return c.fu};let passo_=0;
  city.lowPoly=false;
  city.mostra=()=>{const t_=performance.now();passo_=Math.min(.05,(t_-ora_)/1000);ora_=t_;sfuma_=0;for(const c of list){const v=c.d<view,s=vede(c),vuole=c.full&&c.d<(near+(c.fu?55:42))*VISTA.q,f0=vuole&&s;const k=s&&c.G&&c.L&&v?passa(c,vuole):(molla(c),c.fu=f0?1:0),f=c.G&&s&&k>0&&c.d<view;if(c.G){c.G.visible=f;c.G.renderOrder=Math.min(40,c.d/12|0)}if(c.L){c.L.visible=v&&(!f||k<1)&&(s||c.d<OMBRA);c.L.renderOrder=Math.min(41,1+(c.d/12|0));if(c.S){c.S.S.visible=c.d<OMB;c.S.nascosto(!f&&!c.L.visible)}}}
    if(VI)for(const g of sett){let s=false;for(const[i,j]of[[-32,-32],[32,-32],[-32,32],[32,32]])s=s||VI.alto(g.x+i,g.z+j);g.G.visible=g.v&&s;g.S??=gemello(g.G,root);g.S.S.visible=g.v;g.S.nascosto(!g.G.visible)}
    rilievi?.mostra(VI);palazzi?.mostra(ox_,oz_,VI?VI.case:()=>true,view);luoghi?.mostra(ox_,oz_,VI?VI.case:()=>true)};
  const OMB=mobile?150:230;let pronte=0;city.pronte=()=>pronte+(rilievi?.pronte||0); // gemelli d'ombra: contano i gruppi già costruiti
  const near=mobile?135:210,view=mobile?340:520,ORA=75,PRONTE=mobile?85:130;let job=null,ras=null,rx=1e9,rz=1e9;const list=[...cells.values()];
  let eraVivo=false;const tempi=city.tempi={},cr=(n,f)=>{const t=performance.now(),v=f();tempi[n]=(tempi[n]||0)+performance.now()-t;return v};   // quanto costa ogni parte dello scorrimento (tools/scatti.mjs)
  city.stream=(x,z,ms=4,all=false,vx=0,vz=0)=>{const rap=all==='rapido',pieno=all&&!rap;ox_=x;oz_=z;const px=x+vx*2.4,pz=z+vz*2.4,corre=Math.hypot(vx,vz)>3,urg=c=>{const b=city.buffer;if(b)for(const q of b)if(q[2]*.25<c.d&&Math.hypot(c.x-q[0],c.z-q[1])-C*.7<22)return q[2]*.25;return corre?Math.min(c.d,Math.hypot(c.x-px,c.z-pz)-C*.7)+(((c.x-x)*vx+(c.z-z)*vz)<-30*Math.hypot(vx,vz)?60:0):c.d};const t0=performance.now(),D=c=>Math.max(0,Math.hypot(c.x-x,c.z-z)-C*.7);let changed=false;
    cr('suolo',()=>suolo?.update(x,z,vx,vz));cr('segnaletica',()=>segnaletica?.update(x,z,pieno));cr('rilievi',()=>rilievi?.update(x,z,pieno?1e9:rap?4:Math.min(ms,2.5),pieno));
    if(cotto?.rotto){cotto=null;rx=1e9;spegniLuce()}      // un riquadro non è arrivato: subito il calcolo dal vivo, senza aspettare che ci si sposti
    // le frazioni non hanno ancora il suolo cotto: lì la mappa si disegna dal vivo, come quando un riquadro manca
    const vivo=!!cotto&&!!carta?.zone&&(x+Math.max(-40,Math.min(40,vx*1.2))>1395||z+Math.max(-40,Math.min(40,vz*1.2))<-1695);if(vivo!==eraVivo){eraVivo=vivo;rx=1e9;if(vivo){cotto.scarta();spegniLuce()}else ras=null}
    if(cotto&&!vivo){const m=cotto.prendi();if(m)cr('raster',()=>scambia(m));
      // la finestra si centra un po' avanti nel verso di marcia, e i riquadri di fra tre secondi si aprono già ora; su teletrasporto (all) si chiede subito al worker senza rifare il raster sul filo principale
      const av=(v,t,m)=>Math.max(-m,Math.min(m,v*t)),cx=Math.round((x+(all?0:av(vx,1.6,55)))/.8)*.8,cz=Math.round((z+(all?0:av(vz,1.6,55)))/.8)*.8;
      if(all){if(Math.hypot(cx-rx,cz-rz)>32){cotto.scarta();rx=cx;rz=cz;cotto.chiedi(cx,cz)}}
      else if(!cotto.attesa&&Math.hypot(cx-rx,cz-rz)>32){rx=cx;rz=cz;cotto.chiedi(cx,cz);if(corre){const b=city.buffer,q=b?.[Math.min(b.length-1,5)];q?cotto.scalda(q[0],q[1]):cotto.scalda(x+av(vx,4,220),z+av(vz,4,220))}}}
    else if(all||!ras&&Math.hypot(x-rx,z-rz)>45){if(!ras&&Math.hypot(x-rx,z-rz)>45||all){rx=x;rz=z;ras=raster(x,z)}}
    for(const g of sett)g.G.visible=g.v=Math.max(0,Math.hypot(g.x-x,g.z-z)-90)<view;
    const manca=[];
    for(const c of list){c.d=D(c);const v=c.d<view;if(v&&!c.L&&(rap?c.d<90:pieno?c.d<180:c.d<view*.98))manca.push(c);
      if(c.d<120)c.L&&!c.col&&cr('collisioni',()=>solid(c));else if(c.col&&c.d>200){world.removeCollider(c.col,false);c.col=null}
      if(c.full&&c.d>near+(mobile?130:380)){molla(c);c.fu=0;root.remove(c.G);c.G.traverse(o=>o.geometry?.dispose());c.G=null;c.full=false}
      if(c.L&&!c.col&&c.d>view+(mobile?120:500)){molla(c);c.S?.via();c.S=null;root.remove(c.L);c.L.traverse(o=>o.geometry?.dispose());c.L=c.pos=c.idx=null}} // la città è grande: ciò che resta lontano si libera e si rifà tornandoci
    if(manca.length){if(!pieno&&manca.length>1)manca.sort((a,b)=>urg(a)-urg(b));for(const c of manca){if(!all&&performance.now()-t0>ms)break;cr('sagome',()=>{far(c);c.S=gemello(c.L,root)});pronte++;if(c.d<120&&!c.col)cr('collisioni',()=>solid(c))}}
    if(ras){const t1=performance.now(),tetto=pieno?1e9:Math.min(rap?4:ms,corre&&Math.hypot(x-rx,z-rz)>70?4:1.6);do{if(cr('raster',()=>ras.next()).done){ras=null;changed=true;if(cotto&&!cotto.rotto&&!vivo)rx=1e9}}while(ras&&performance.now()-t1<tetto)}      // il suolo ha un tetto suo: non ferma le case e non allunga il fotogramma
    do{{if(!job){const n=list.filter(c=>!c.full&&c.L&&(pieno?c.d<ORA:urg(c)<(vede(c)?near*VISTA.q:PRONTE*VISTA.q))).reduce((a,b)=>!a||urg(b)<urg(a)?b:a,null);if(!n)break;job=detail(n)}if(cr('case',()=>job.next()).done)job=null}}while(pieno||performance.now()-t0<(rap?8:ms+1.5));
    city.mostra();return changed};
  city.panorama=carta?creaPanorama({celle:list,C,masse:(c,bins)=>masse(c,bins,[],[],true),mat:mats.far,scena:root,vicino:c=>!!c.L&&c.d<view}):null;
  // chi corre su un percorso noto (Zoro) dà i punti che toccherà: si costruisce lungo quelli, e si sa fin dove è pronto
  city.buffer=null;city.pronto=(x,z)=>{for(const c of list)if(!c.full&&Math.hypot(c.x-x,c.z-z)-C*.7<14)return false;return true};
  city.lavora=()=>!!(job||ras||sfuma_||suolo?.lavora?.());
  return city}
