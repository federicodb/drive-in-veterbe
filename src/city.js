// Quartiere di prova ispirato al centro medievale di Viterbo: peperino, profferli, archi, mura, fontana a fuso.
import * as THREE from 'three';
import {rng,wallMaterial,groundMaterial,noise} from './textures.js';
import {scura,conBalcone} from './epoche.js';

export const S=260,M=1040;                       // lato del mondo (m) e risoluzione della mappa
const R=rng(1257),V=(x,y,z)=>new THREE.Vector3(x,y,z);
const sst=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// Deformazione che toglie la griglia: tutte le strade diventano leggermente curve
let flat=false,customH=null;export const setFlat=f=>{flat=f};export const setHeightFn=fn=>{customH=fn};
export const W=(x,z)=>flat?[x,z]:[x+3*Math.sin(z/19+.6)+1.1*Math.sin(z/7.3),z+2.6*Math.sin(x/23+1.2)+.9*Math.sin(x/8.1+2)];
const JUMPS=[[-101,10,1.5,5],[-102,34,1.8,5.5],[-99,-24,1.4,4.5],[20,103,1.6,5],[-30,102,1.9,6],[60,101,1.4,5]];
export function H(x,z){
  if(customH)return customH(x,z);
  if(flat)return 0;
  const r=Math.hypot(x,z),q=Math.max(Math.abs(x),Math.abs(z));
  let h=5*Math.exp(-(r*r)/3300);
  const o=sst(88,96,q);
  if(o>0){h+=o*(noise(x/S+.5,z/S+.5,14,5)-.35)*3.2+sst(106,130,q)*11;
    for(const[a,b,k,w]of JUMPS){const d=((x-a)**2+(z-b)**2)/(w*w);if(d<6)h+=k*Math.exp(-d)}}
  return h}

// Attrezzi condivisi dal quartiere di prova e dalla mappa reale
export function kit({R,bins,col,spots,RAPIER,intero}){
  // --- raccolta della geometria per materiale e settore
  const bin=(m,x,z)=>{const k=intero?m:m+'|'+Math.floor((x+130)/52)+'|'+Math.floor((z+130)/52);return bins[k]||(bins[k]={m,p:[],n:[],c:[],g:[],i:[]})};
  const e1=V(),e2=V(),cr=V();
  // e: il pannello cresce di e metri nel proprio piano. I vicini si sovrappongono (stesso colore) invece di lasciare fra loro fessure da un pixel, che brillavano muovendosi
  const G4=V(),dv=V();
  function quad(m,a,b,c,d,n,t,e=0){
    if(e){G4.copy(a).add(b).add(c).add(d).multiplyScalar(.25);const f=v=>{dv.copy(v).sub(G4);const l=dv.length()||1;return v.clone().addScaledVector(dv,e*1.6/l)};[a,b,c,d]=[f(a),f(b),f(c),f(d)]}
    const B=bin(m,a.x,a.z),k=B.p.length/3;
    for(const v of[a,b,c,d]){B.p.push(v.x,v.y,v.z);B.n.push(n.x,n.y,n.z);B.c.push(t[0],t[1],t[2]);B.g.push(H(v.x,v.z))}
    cr.crossVectors(e1.subVectors(b,a),e2.subVectors(c,a));if(cr.lengthSq()<1e-9)cr.crossVectors(e1.subVectors(c,a),e2.subVectors(d,a));
    cr.dot(n)>0?B.i.push(k,k+1,k+2,k,k+2,k+3):B.i.push(k,k+2,k+1,k,k+3,k+2)}
  function box(m,c,u,w,hx,hy,hz,t,solid){ // u asse x, w asse z
    const y=V(0,1,0),P=(a,b,d)=>c.clone().addScaledVector(u,a*hx).addScaledVector(y,b*hy).addScaledVector(w,d*hz),n=(v,s)=>v.clone().multiplyScalar(s);
    for(const s of[-1,1]){quad(m,P(s,-1,-1),P(s,1,-1),P(s,1,1),P(s,-1,1),n(u,s),t);quad(m,P(-1,s,-1),P(1,s,-1),P(1,s,1),P(-1,s,1),n(y,s),t);quad(m,P(-1,-1,s),P(1,-1,s),P(1,1,s),P(-1,1,s),n(w,s),t)}
    if(solid&&col){const q=new THREE.Quaternion().setFromAxisAngle(y,Math.atan2(-u.z,u.x));col(RAPIER.ColliderDesc.cuboid(hx,hy,hz).setTranslation(c.x,c.y,c.z).setRotation(q))}}

  // --- facciata con aperture incassate; at(s,y,d) = punto lungo il bordo.
  // o: moderno (fuori le mura), cornici (finestre incorniciate in peperino), zoccolo (tinta della fascia di base)
  const pep=(k=1)=>[2+k,2+k*.99,2+k*.97]; // colore > 2 = peperino liscio nello stesso materiale del muro
  function facade(A,B,n,y0,yg,floors,fh,wall,tint,o={}){
    const L=A.distanceTo(B),u=B.clone().sub(A).normalize(),up=V(0,1,0),at=(s,y,d=0)=>V(A.x+u.x*s+n.x*d,y,A.z+u.z*s+n.z*d),mod=o.moderno,intonaco=wall==='plaster';
    const nc=Math.max(1,Math.floor(L/(mod?3.1:2.9))),w=L/nc,EP=.002,Q=(m,s0,s1,a,b,d=0,t=tint)=>t===tint&&!d?quad(m,at(s0-EP,a-EP),at(s1+EP,a-EP),at(s1+EP,b+EP),at(s0-EP,b+EP),n,t):quad(m,at(s0,a,d),at(s1,a,d),at(s1,b,d),at(s0,b,d),n,t),gh=s=>{const p=at(s,0);return H(p.x,p.z)};
    const infissi=o.infissi||[.045,.09,.05],cor=o.cornici,portone=L>3.4||nc>1?Math.floor(R()*nc):-1,cieca=Array.from({length:nc},()=>R()<(intonaco?.07:.16)),jit=intonaco?.06:.34;
    const cornice=(x0,x1,a,b,d,k)=>{Q(wall,x0-d,x0,a,b,k,pep());Q(wall,x1,x1+d,a,b,k,pep());Q(wall,x0-d,x1+d,b,b+d,k,pep(1.06));quad(wall,at(x0-d,b+d),at(x1+d,b+d),at(x1+d,b+d,k),at(x0-d,b+d,k),up,pep(1.06))};
    for(let f=0;f<floors;f++)for(let c=0;c<nc;c++){
      const s0=c*w,s1=s0+w,a=f?yg+(f-1)*fh:y0,b=yg+f*fh,mid=s0+w/2+(R()-.5)*jit,gy=gh(mid);
      if(b<=a+.25)continue;
      if(o.basso!==undefined&&a<o.basso-.35){if(b>o.basso||!o.coperto)Q(wall,s0,s1,o.coperto?Math.max(a,o.basso):a,b);continue}      // dietro c'è una casa più bassa: le finestre cominciano sopra il suo tetto
      const zoc=(p,q)=>{if(f||!o.zoccolo||q-p<.05)return;const h=.75,p0=gh(p),q0=gh(q);if(p0+h>b||q0+h>b)return;quad(wall,at(p,p0-.5,.035),at(q,q0-.5,.035),at(q,q0+h,.035),at(p,p0+h,.035),n,o.zoccolo);quad(wall,at(p,p0+h),at(q,q0+h),at(q,q0+h,.035),at(p,p0+h,.035),up,o.zoccolo)};
      const r=R(),tipo=f?'finestra':c===portone?'portone':r<(mod?.24:.17)?'serranda':r<(mod?.62:.5)?'bassa':'';
      if(!tipo||(f&&!conBalcone(o.balconi,c,nc)&&(cieca[c]||R()<.04))||w<1.7||(!f&&gy+2.6>b)||(o.skip&&o.skip(mid,f))){Q(wall,s0,s1,a,b);zoc(s0,s1);continue}
      const ingresso=tipo==='portone',giu=ingresso||tipo==='serranda',grande=ingresso&&!mod&&L>9&&R()<.6;
      const arch=ingresso?!mod&&R()<(intonaco?.55:.8):(f===1&&!intonaco&&R()<.3),hw=Math.min(w/2-.25,ingresso?(grande?1.15:.62):tipo==='serranda'?1.05:f?(mod?.6:.5):.4);
      const balcone=f&&!arch&&w>2.1&&(o.balconi?conBalcone(o.balconi,c,nc):r<(mod?.34:.07)),hf=giu?Math.max(a,gy-.15):f?a+(mod?.95:.88):gy+1.35,maxTop=b-.3;
      const hs=Math.min(maxTop-(arch?hw:0),giu?gy+(arch?(grande?2.1:1.9):2.35):hf+(f?(arch?1.15:mod?1.4:fh>3.05&&f===1?1.72:1.5):.7));
      const h0=balcone?a+.21:hf; // sul balcone si esce da una portafinestra
      if(hs<=h0+.35||h0>=maxTop){Q(wall,s0,s1,a,b);zoc(s0,s1);continue}
      const x0=mid-hw,x1=mid+hw,dep=giu?.3:.2,rise=arch?hw:0,sg=arch?8:1,dark=scura(tint,.82),D=cor?.15:0;
      Q(wall,s0,x0,a,b);Q(wall,x1,s1,a,b);if(h0>a)Q(wall,x0,x1,a,h0);if(giu){zoc(s0,x0-D);zoc(x1+D,s1)}else zoc(s0,s1);
      const m=ingresso?'door':tipo==='serranda'?'wood':'glass',mt=ingresso?(mod?[.30,.30,.31]:o.porta||[.16,.10,.06]):tipo==='serranda'?[[.42,.43,.42],[.30,.33,.31],[.22,.15,.10],[.52,.50,.45]][Math.floor(R()*4)]:[R(),R(),1];
      let px=x0,py=hs;
      for(let i=1;i<=sg;i++){const an=Math.PI*(1-i/sg),nx=arch?mid+hw*Math.cos(an):x1,ny=arch?hs+rise*Math.sin(an):hs;
        quad(wall,at(px-EP,py-EP),at(nx+EP,ny-EP),at(nx+EP,b+EP),at(px-EP,b+EP),n,tint);
        quad(wall,at(px,py),at(nx,ny),at(nx,ny,-dep),at(px,py,-dep),at(mid,hs-.4,-dep/2).sub(at((px+nx)/2,(py+ny)/2,-dep/2)).normalize(),dark);
        quad(m,at(px,h0,-dep),at(nx,h0,-dep),at(nx,ny,-dep),at(px,py,-dep),n,mt);
        if(arch&&(ingresso||cor)){const l=ingresso?.27:.17,e=1+l/hw,g=.04,P=(x,y)=>[mid+(x-mid)*e,hs+(y-hs)*e],p=P(px,py),q=P(nx,ny),t=pep(i%2?1.05:.92);quad(wall,at(px,py,g),at(nx,ny,g),at(...q,g),at(...p,g),n,t);quad(wall,at(...p),at(...q),at(...q,g),at(...p,g),at((p[0]+q[0])/2,(p[1]+q[1])/2).sub(at(mid,hs)).normalize(),t)}
        px=nx;py=ny}
      quad(wall,at(x0,h0),at(x0,hs),at(x0,hs,-dep),at(x0,h0,-dep),u.clone(),dark);quad(wall,at(x1,h0),at(x1,hs),at(x1,hs,-dep),at(x1,h0,-dep),u.clone().negate(),dark);
      quad(wall,at(x0,h0),at(x1,h0),at(x1,h0,-dep),at(x0,h0,-dep),up,dark);
      if(arch&&ingresso)for(const s of[-1,1])Q(wall,s<0?x0-.27:x1,s<0?x0:x1+.27,h0,hs,.04,pep(.98));
      else if(cor||ingresso&&!mod)cornice(x0,x1,h0,hs,ingresso?.2:.14,.04);
      if(ingresso){Q('metal',mid-.012,mid+.012,h0,hs,-dep+.012,[.03,.02,.015]);continue}
      if(giu)continue;
      if(!f){ // inferriata
        for(let k=-2;k<=2;k++)Q('metal',mid+k*hw*.4-.011,mid+k*hw*.4+.011,h0,hs,-.05,[.05,.05,.055]);for(const k of[.33,.66])Q('metal',x0,x1,h0+(hs-h0)*k-.011,h0+(hs-h0)*k+.011,-.045,[.05,.05,.055]);
        box(wall,at(mid,h0-.05,.05),u,n,hw+.1,.05,.08,pep(1.04));continue}
      // davanzale, telaio, persiane o tapparella, balconi
      const chiusa=R()<.2;if(!arch&&w>2.1)R();
      if(balcone){
        const bl=o.balconi,lb=bl?.lungo?w/2+.01:hw+.55,cb=bl?.lungo?s0+w/2:mid,sol=mod?[.62,.6,.56]:pep(1.04);
        box(wall,at(cb,a+.12,.48),u,n,lb,.09,.48,sol);
        if(bl?.para){ // parapetto pieno, col bordo di cemento
          box(wall,at(cb,a+.66,.90),u,n,lb,.46,.05,bl.para);box(wall,at(cb,a+1.15,.90),u,n,lb,.035,.08,sol);
          for(const e of[-1,1])if(!bl.lungo||!conBalcone(bl,c+e,nc))box(wall,at(cb+e*(lb-.05),a+.66,.45),u,n,.05,.46,.42,bl.para)}
        else{
        if(!mod)for(const s of[-1,1])box(wall,at(mid+s*(hw+.32),a-.08,.32),u,n,.08,.18,.30,pep(.95));
        box('metal',at(cb,a+1.21,.92),u,n,lb,.025,.025,[.06,.065,.07]);
        for(const e of[-1,1])if(!bl?.lungo||!conBalcone(bl,c+e,nc))box('metal',at(cb+e*(lb-.02),a+1.21,.48),u,n,.025,.025,.46,[.06,.065,.07]);
        for(let bx=-(lb-.07);bx<=lb-.05;bx+=.11)Q('metal',cb+bx-.011,cb+bx+.011,a+.2,a+1.21,.92,[.06,.065,.07])}
        spots.push({p:at(mid,a+1.21,.88),n});
      }else{box(wall,at(mid,h0-.045,.06),u,n,hw+.17,.045,.1,pep(1.08));if(R()<.2)spots.push({p:at(mid,h0,.08),n})}
      for(const[p,q,g,h]of[[mid-.035,mid+.035,h0,hs],[x0,x0+.06,h0,hs],[x1-.06,x1,h0,hs],[x0,x1,h0,h0+.07],[x0,x1,hs-.07,hs]])Q('wood',p,q,g,h,-dep+.03,o.telaio||[.62,.58,.50]);
      if(mod){if(R()<.75){const k=[.18,.18,.35,.6,1][Math.floor(R()*5)];Q('wood',x0,x1,hs-(hs-h0)*k,hs,-dep+.06,infissi)}}
      else if(!arch&&w>hw*4.1&&!o.senzaPersiane){if(chiusa)Q('wood',x0,x1,h0,hs,-.05,infissi);else for(const s of[-1,1])if(R()>.04)box('wood',at(mid+s*(hw*1.5+(cor?.13:.03)),(h0+hs)/2,cor?.075:.045),u,n,hw/2,(hs-h0)/2+.02,.02,infissi)}}
    // marcapiano sopra il piano terra e cornicione sotto la gronda
    if(L>3.2&&floors>=2){const top=yg+(floors-1)*fh;
      if(o.marcapiano)box(wall,at(L/2,yg,.05),u,n,L/2+.02,.09,.06,pep(1.02));
      if(!mod){box(wall,at(L/2,top-.09,.09),u,n,L/2+.03,.09,.10,intonaco?tint:pep(1.04));box(wall,at(L/2,top-.24,.045),u,n,L/2+.02,.06,.05,intonaco?scura(tint,.9):pep(.96))}}
    // palazzi in cortina: le fasce di cemento dei solai restano a vista
    if(o.fasce&&L>3.2)for(let f=0;f<floors;f++)box(wall,at(L/2,yg+f*fh+.02,.012),u,n,L/2+.01,.13,.014,o.fasce);
    // pluviale di rame e cavi
    if(L>4&&R()<.6){const s=R()<.5?.2:L-.2;box('metal',at(s,(y0+yg+(floors-1)*fh)/2,.05),u,n,.035,(yg+(floors-1)*fh-y0)/2,.035,[.10,.055,.036])}
    if(L>4&&!mod&&R()<.6)box('metal',at(L/2,yg-.35-R()*.2,.02),u,n,L/2,.012,.014,[.02,.02,.02]);
    if(R()<.35)box('metal',at(L*(.2+R()*.6),H(A.x,A.z)+1.2,.03),u,n,.15,.21,.03,[.42,.43,.41])}

  return{quad,box,facade}}

export function buildCity(T,RAPIER,world){
  const root=new THREE.Group(),bins={},solids=[];
  const city={root,climbs:[],landings:[],spots:[]};
  const fix=world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const col=d=>world.createCollider(d.setFriction(.8),fix);
  const K=kit({R,bins,col,spots:city.spots,RAPIER}),{quad,box,facade}=K,e1=V();
  // --- edificio su pianta quadrangolare
  const lots=[];
  function building(l){
    const c=[[l.x0,l.z0],[l.x1,l.z0],[l.x1,l.z1],[l.x0,l.z1]].map(p=>{const w=W(...p);return V(w[0],0,w[1])});
    const cx=c.reduce((s,p)=>s.add(p),V()).multiplyScalar(.25),hs=c.map(p=>H(p.x,p.z)),y0=Math.min(...hs)-.8,yg=hs.reduce((a,b)=>a+b)/4+3.3,fh=3,fl=l.floors,top=yg+(fl-1)*fh;
    const r=Math.hypot(cx.x,cx.z),plaster=!l.tower&&R()<(r>38?.5:.1),wall=plaster?'plaster':'stone';
    const v=.86+R()*.3,tint=plaster?[[.93,.74,.50],[.90,.66,.46],[.88,.80,.66],[.80,.58,.45]][Math.floor(R()*4)]:[v,v*(.985+R()*.02),v*(.95+R()*.05)];
    l.c=c;l.top=top;l.cx=cx;solids.push(c);
    for(let i=0;i<4;i++){const A=c[i],B=c[(i+1)%4],n=V(B.z-A.z,0,A.x-B.x).normalize();
      if(n.dot(e1.subVectors(cx,A))>0)n.negate();
      const pm=[[(l.x0+l.x1)/2,l.z0-1],[l.x1+1,(l.z0+l.z1)/2],[(l.x0+l.x1)/2,l.z1+1],[l.x0-1,(l.z0+l.z1)/2]][i];
      const nb=lots.find(k=>k!==l&&pm[0]>k.x0&&pm[0]<k.x1&&pm[1]>k.z0&&pm[1]<k.z1);
      const E={A,B,n,open:!nb};(l.e||(l.e=[])).push(E);
      if(nb&&nb.floors>=fl)continue;
      if(nb||l.tower&&fl>5&&i%2){quad(wall,V(A.x,y0,A.z),V(B.x,y0,B.z),V(B.x,top,B.z),V(A.x,top,A.z),n,tint)}
      else facade(A,B,n,y0,yg,fl,fh,wall,tint)}
    const pts=[];for(const p of c)pts.push(p.x,y0,p.z,p.x,top,p.z);
    if(l.tower){for(const e of l.e){const k=5,d=e.B.clone().sub(e.A),u=d.clone().normalize();for(let i=0;i<k;i+=2){const q=e.A.clone().addScaledVector(d,(i+.5)/k);box('stone',V(q.x,top+.55,q.z).addScaledVector(e.n,-.2),u,e.n,d.length()/k/2,.55,.22,tint,true)}}
      quad('stone',...c.map(p=>V(p.x,top,p.z)),V(0,1,0),tint)}
    else{ // tetto a due falde in coppi con gronda
      const long=c[0].distanceTo(c[1])>c[1].distanceTo(c[2])?0:1,q=i=>c[(i+long)%4],rh=1.1+R()*.7;
      const r0=q(1).clone().add(q(2)).multiplyScalar(.5),r1=q(3).clone().add(q(0)).multiplyScalar(.5);r0.y=r1.y=top+rh;pts.push(r0.x,r0.y,r0.z,r1.x,r1.y,r1.z);
      const ax=r0.clone().sub(r1).setY(0).normalize(),rt=[.9+R()*.25,.9+R()*.12,.9+R()*.1];
      for(const[a,b]of[[q(0),q(1)],[q(2),q(3)]]){
        const s=a===q(0)?1:-1,ra=s>0?r1:r0,rb=s>0?r0:r1,out=a.clone().add(b).multiplyScalar(.5).sub(ra.clone().add(rb).multiplyScalar(.5)).setY(0),ol=out.length();out.normalize();
        const k=.42,dy=rh/ol*k,Af=a.clone().addScaledVector(out,k).addScaledVector(ax,-s*.12).setY(top-dy+.09),Bf=b.clone().addScaledVector(out,k).addScaledVector(ax,s*.12).setY(top-dy+.09),Rb=rb.clone().addScaledVector(ax,s*.12);Rb.y+=.09;const Ra=ra.clone().addScaledVector(ax,-s*.12);Ra.y+=.09;
        const n=V().crossVectors(V().subVectors(Bf,Af),V().subVectors(Rb,Af)).normalize();if(n.y<0)n.negate();
        quad('coppi',Af,Bf,Rb,Ra,n,rt);const dn=V(0,-.1,0);
        quad('wood',Af.clone().add(dn),Bf.clone().add(dn),Bf,Af,out,[.4,.3,.22]);
        quad('wood',Af.clone().add(dn),Bf.clone().add(dn),Rb.clone().add(dn),Ra.clone().add(dn),n.clone().negate(),[.34,.25,.18])}
      for(const[a,b,r]of[[q(1),q(2),r0],[q(3),q(0),r1]]){const n=r.clone().sub(cx).setY(0).normalize();quad(wall,V(a.x,top,a.z),V(b.x,top,b.z),r,r,n,tint)}
      if(R()<.7){const p=r0.clone().lerp(r1,.25+R()*.4);box('plaster',V(p.x,p.y+.35,p.z),ax,V(-ax.z,0,ax.x),.28,.6,.22,[.8,.7,.6]);box('coppi',V(p.x,p.y+1,p.z),ax,V(-ax.z,0,ax.x),.36,.05,.3,rt)}}
    const h=RAPIER.ColliderDesc.convexHull(new Float32Array(pts));if(h)col(h)}

  // --- isolati e lotti
  const cut=[[4.2,31.3],[34.7,60]],inPiazza=l=>l.x1>-17&&l.x0<17&&l.z1>-15&&l.z0<15;
  const add=(x0,x1,z0,z1,o={})=>{const l={x0,x1,z0,z1,floors:2+Math.floor(R()*2.4),...o};if(!inPiazza(l))lots.push(l)};
  const xs=[...cut,...cut.map(([a,b])=>[-b,-a])],zs=[[3.4,31.3],[34.7,60],[-31.3,-3.4],[-60,-34.7]];
  let bi=0;
  for(const[x0,x1]of xs)for(const[z0,z1]of zs){
    const d=8+R()*1.2,split=(a,b,n)=>{const t=[a];for(let i=1;i<n;i++)t.push(a+(b-a)*(i+(R()-.5)*.3)/n);t.push(b);return t};
    for(const[a,b]of[[x0,x0+d],[x1-d,x1]]){const t=split(z0,z1,3);for(let i=0;i<3;i++)add(a,b,t[i],t[i+1])}
    const gap=bi++%2; // un lato aperto sul cortile
    if(gap)add(x0+d,x1-d,z0,z0+7);else add(x0+d,x1-d,z1-7,z1);
    if(R()<.6)add(x0+d,x0+d+4,gap?z1-9.5:z0+5,gap?z1-5:z0+9.5,{floors:1})}
  for(const[x,z]of[[20,20],[-24,-20],[40,-40]]){const l=lots.filter(l=>l.floors>1).sort((a,b)=>Math.hypot(a.x0-x,a.z0-z)-Math.hypot(b.x0-x,b.z0-z))[0];l.tower=true;l.floors=6;l.x1=Math.min(l.x1,l.x0+8)}
  lots.forEach(building);

  // --- mura con merli e porte ad arco
  const wt=[.92,.90,.85];
  for(let s=0;s<4;s++)for(let i=-66;i<66;i+=4){
    if(Math.abs(i+2)<6.1)continue;
    const f=t=>s<2?W(t,s?66:-66):W(s>2?66:-66,t),a=f(i),b=f(i+4),A=V(a[0],0,a[1]),B=V(b[0],0,b[1]),u=B.clone().sub(A),L=u.length();u.normalize();const w=V(-u.z,0,u.x),c=A.clone().add(B).multiplyScalar(.5),g=H(c.x,c.z);
    c.y=g+2.9;box('stone',c,u,w,L/2+.12,3.5,.75,wt,true);solids.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(k=>c.clone().addScaledVector(u,k[0]*L/2).addScaledVector(w,k[1]*.75)));
    for(const k of[-1,1])box('stone',V(c.x,g+6.95,c.z).addScaledVector(u,k*L/4),u,w,.55,.55,.35,wt,true)}
  function arch(c,u,half,y,hgt,dep,tint,floors){ // volta che scavalca la strada
    const w=V(-u.z,0,u.x),N=14,r=half,ry=Math.min(half,1.7);
    for(const s of[-1,1]){const n=w.clone().multiplyScalar(s),P=(x,yy)=>c.clone().addScaledVector(u,x).addScaledVector(w,s*dep).setY(yy);
      for(let i=0;i<N;i++){const a=Math.PI*i/N,b=Math.PI*(i+1)/N,x0=-r*Math.cos(a),x1=-r*Math.cos(b),h0=y+ry*Math.sin(a),h1=y+ry*Math.sin(b);
        quad('stone',P(x0,h0),P(x1,h1),P(x1,y+hgt),P(x0,y+hgt),n,tint);
        if(s>0){const Q=(x,yy)=>c.clone().addScaledVector(u,x).addScaledVector(w,-dep).setY(yy);quad('stone',P(x0,h0),P(x1,h1),Q(x1,h1),Q(x0,h0),c.clone().setY(y).sub(P((x0+x1)/2,(h0+h1)/2)).projectOnPlane(w).normalize(),tint.map(x=>x*.85))}}
      if(floors)for(const x of[-.35,.35]){const m=P(x*r*1.1,y+hgt-1.7).addScaledVector(n,.01);box('glass',m,u,w,.42,.6,.015,[R(),R(),1]);box('stone',m.clone().setY(m.y-.66),u,w,.52,.05,.08,[1.05,1.05,1.05])}}
    const cc=c.clone().setY(y+ry+(hgt-ry)/2);col(RAPIER.ColliderDesc.cuboid(half,(hgt-ry)/2,dep).setTranslation(cc.x,cc.y,cc.z).setRotation(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),Math.atan2(-u.z,u.x))));
    const t=y+hgt,P=(a,b,yy)=>c.clone().addScaledVector(u,a).addScaledVector(w,b).setY(yy);
    if(floors)for(const s of[-1,1])quad('coppi',P(-half-.1,s*(dep+.3),t),P(half+.1,s*(dep+.3),t),P(half+.1,0,t+.8),P(-half-.1,0,t+.8),V(w.x*s*.8,dep,w.z*s*.8).normalize(),[1,1,1]);
    else quad('stone',P(-half,-dep,t),P(half,-dep,t),P(half,dep,t),P(-half,dep,t),V(0,1,0),tint)}
  for(let s=0;s<4;s++){const p=s<2?W(0,s?66:-66):W(s>2?66:-66,0),q=s<2?W(1,s?66:-66):W(s>2?66:-66,1),c=V(p[0],0,p[1]),u=V(q[0]-p[0],0,q[1]-p[1]).normalize(),w=V(-u.z,0,u.x),g=H(c.x,c.z);
    arch(c,u,3.6,g+3.4,4.6,1.3,wt);
    for(const k of[-1,1]){const t=c.clone().addScaledVector(u,k*5.1).setY(g+4.2);box('stone',t,u,w,1.5,5.2,1.7,wt,true);solids.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(j=>t.clone().addScaledVector(u,j[0]*1.5).addScaledVector(w,j[1]*1.7)));
      for(const a of[-1,1])box('stone',V(t.x,g+9.9,t.z).addScaledVector(u,a*.95),u,w,.5,.5,1.7,wt)}}
  for(const[x,z,ax]of[[33,14,0],[-33,-17,0],[-33,44,0],[33,-48,0],[16,33,1],[-47,-33,1]]){const p=W(x,z),q=ax?W(x,z+1):W(x+1,z),u=V(q[0]-p[0],0,q[1]-p[1]).normalize(),c=V(p[0],0,p[1]);arch(c,u,2.05,H(c.x,c.z)+3.1,5.2,2.6,[.95,.94,.9],true)}

  // --- profferli: scala esterna in peperino, con percorso di mensole per il gatto fino al tetto
  const near=(x,z)=>Math.hypot(x,z);
  const cand=[];for(const l of lots)if(!l.tower)for(const e of l.e){const L=e.A.distanceTo(e.B);if(!e.open||L<6.4)continue;const m=e.A.clone().add(e.B).multiplyScalar(.5),o=m.clone().addScaledVector(e.n,3.5);const inside=lots.some(k=>k.cx.distanceTo(o)<4.4);if(!inside&&(near(m.x,m.z)<26||Math.abs(m.x)<9))cand.push({l,e,L,m,d:near(m.x,m.z)})}
  cand.sort((a,b)=>a.d-b.d);const used=[];
  for(const k of cand){if(used.length>6)break;if(used.some(p=>p.distanceTo(k.m)<11))continue;used.push(k.m);
    const{e,L,l}=k,u=e.B.clone().sub(e.A).normalize(),n=e.n,w=.62,st=12,at=(s,d)=>e.A.clone().addScaledVector(u,s).addScaledVector(n,d),g=H(at(1,w).x,at(1,w).z),t=[1.04,1.03,.99];
    for(let i=0;i<st;i++){const h=(i+1)*.2,c=at(.7+i*.3,w).setY(g+h/2-.3);box('stone',c,u,n,.15,h/2+.3,w,t,true)}
    const land=at(.55+st*.3+.75,w).setY(g+st*.2-.17);box('stone',land,u,n,.75,.17,w,t,true);
    box('stone',at(.55+st*.3+1.4,w).setY(g+1),u,n,.12,1.3,w,t,true);
    for(let i=0;i<=st;i+=1){const y=g+Math.min(i+1,st)*.2,p=at(.7+i*.3,w*2-.07);box('stone',p.setY(y+.4),u,n,.15,.42,.07,t)}
    box('stone',at(.55+st*.3+.75,w*2-.07).setY(g+st*.2+.42),u,n,.75,.42,.07,t);
    land.y+=.17;city.landings.push(land.clone());solids.push([at(.5,0),at(.55+st*.3+1.5,0),at(.55+st*.3+1.5,w*2),at(.5,w*2)]);
    let y=land.y,i=0,s0=.55+st*.3+.75;const path=[land.clone()],foot=at(.1,w).setY(g);foot.addScaledVector(u,-.25);
    while(y+1.65<l.top){y+=1.35;const s=s0-(i++%2?0:1.15),c=at(s,.25).setY(y-.06);box('stone',c,u,n,.34,.06,.25,[1.1,1.1,1.06],true);path.push(c.clone().setY(y))}
    city.climbs.push({path,foot,roof:l.cx.clone().setY(l.top+1),n})}

  // --- sagrato con gradinata
  {const p=W(-11.5,8.4),g=H(p[0],p[1]),u=V(1,0,0),w=V(0,0,1),t=[1.02,1.02,.99];box('stone',V(p[0],g+.1,p[1]),u,w,2.6,.9,5.6,t,true);
   for(let i=0;i<5;i++)box('stone',V(p[0]+2.6+.2+i*.4,g+.85-(i+1)*.165-.5,p[1]),u,w,.2,.5,5.6,t);
   const a=p[0]+2.6,b=a+2.3;col(RAPIER.ColliderDesc.convexHull(new Float32Array([a,g-.5,p[1]-5.6,a,g+1,p[1]-5.6,b,g-.1,p[1]-5.6,a,g-.5,p[1]+5.6,a,g+1,p[1]+5.6,b,g-.1,p[1]+5.6])));city.sagrato=V(p[0],g+1,p[1])}

  // --- fontana a fuso
  {const p=W(5,2),g=H(...p),F=new THREE.Group();F.position.set(p[0],g,p[1]);city.fountain=F.position.clone();
   const m=new THREE.MeshStandardMaterial({color:0xc2c0bb,map:(T.pep.A.repeat.set(14,3),T.pep.A),roughness:.85,bumpMap:T.noise,bumpScale:3});
   const lat=(pts,s)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(...q)),s),m);o.castShadow=o.receiveShadow=true;F.add(o);return o};
   lat([[2.7,-.6],[2.7,.12],[2.35,.12],[2.35,.26],[2.05,.26]],8);lat([[1.95,.2],[2,.32],[1.9,.4],[1.9,.95],[2,1],[2,1.12],[1.72,1.12],[1.72,.5],[0,.5]],8);
   lat([[.34,.5],[.3,1.4],[.42,1.5],[.95,1.75],[1.02,1.88],[.92,1.88],[.35,1.72],[.2,1.8],[.24,2.3],[.17,2.5],[.22,2.9],[.14,3.1],[.1,3.7],[.16,3.8],[0,4.05]],20);
   const wm=new THREE.MeshStandardMaterial({color:0x20302c,roughness:.06,normalMap:null,bumpMap:T.noise,bumpScale:1.5});const wa=new THREE.Mesh(new THREE.CircleGeometry(1.75,24),wm);wa.rotation.x=-Math.PI/2;wa.position.y=.98;F.add(wa);city.water=wm;
   root.add(F);col(RAPIER.ColliderDesc.cylinder(.85,2.02).setTranslation(p[0],g+.27,p[1]));col(RAPIER.ColliderDesc.cylinder(1.4,.5).setTranslation(p[0],g+2.4,p[1]))
   solids.push([[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,1.5]].map(k=>V(p[0]+k[0],0,p[1]+k[1])))}

  // --- mappa delle superfici: R basolato, G erba/terra, B acqua, A occlusione del cielo
  const cv=document.createElement('canvas');cv.width=cv.height=M;const c=cv.getContext('2d',{willReadFrequently:true}),px=v=>(v/S+.5)*M;
  const poly=(p,f)=>{c.fillStyle=f;c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo'](px(q[0]),px(q[1])));c.fill()};
  const rect=(x0,x1,z0,z1)=>{const p=[],n=30;for(let i=0;i<n;i++)p.push(W(x0+(x1-x0)*i/n,z0));for(let i=0;i<n;i++)p.push(W(x1,z0+(z1-z0)*i/n));for(let i=0;i<n;i++)p.push(W(x1-(x1-x0)*i/n,z1));for(let i=0;i<n;i++)p.push(W(x0,z1-(z1-z0)*i/n));return p};
  c.fillStyle='#0f0';c.fillRect(0,0,M,M);
  const ring=(d,w,f)=>{c.strokeStyle=f;c.lineWidth=w/S*M;c.beginPath();c.roundRect(px(-d),px(-d),2*d/S*M,2*d/S*M,18/S*M);c.stroke()};
  ring(80,13,'#080');ring(80,9.5,'#000');
  poly(rect(-66,66,-66,66),'#f00');poly(rect(-3.6,3.6,-80,80),'#f00');poly(rect(-80,80,-3,3),'#f00');
  for(const s of[-1,1]){poly(rect(-3.6,3.6,s*68,s*80),'#000');poly(rect(s*68,s*80,-3,3),'#000')}
  for(const l of lots)if(l.floors===1)poly(rect(l.x0-1,l.x1+5,l.z0-3,l.z1+3),'#080');
  c.strokeStyle='#070';c.lineWidth=2.6/S*M;c.lineJoin='round';c.beginPath();TRAIL.forEach((q,i)=>c[i?'lineTo':'moveTo'](px(q[0]),px(q[1])));c.closePath();c.stroke(); // sentiero
  const surf=c.getImageData(0,0,M,M).data;
  c.fillStyle='#000';c.fillRect(0,0,M,M);for(const s of solids)poly(s.map(p=>[p.x,p.z]),'#fff');
  const sd=c.getImageData(0,0,M,M).data,sol=new Float32Array(M*M);for(let i=0;i<M*M;i++)sol[i]=sd[i*4]/255;
  const blur=(a,r)=>{let s=a;for(let k=0;k<2;k++)for(const ax of[0,1]){const o=new Float32Array(M*M),st=ax?M:1,ln=ax?1:M;for(let j=0;j<M;j++){let t=0,b=j*ln;for(let i=-r;i<=r;i++)t+=s[b+Math.min(M-1,Math.max(0,i))*st];for(let i=0;i<M;i++){o[b+i*st]=t/(2*r+1);t+=s[b+Math.min(M-1,i+r+1)*st]-s[b+Math.max(0,i-r)*st]}}s=o}return s};
  const nr=blur(sol,3),wd=blur(sol,16),D=new Uint8Array(M*M*4);
  for(let i=0;i<M*M;i++){const x=i%M/M,y=Math.floor(i/M)/M,wx=(x-.5)*S,wz=(y-.5)*S;
    const n=noise(x,y,34,201)*.7+noise(x,y,90,202)*.3,cen=surf[i*4]>100?1:.7;
    D[i*4]=surf[i*4];D[i*4+1]=surf[i*4+1];D[i*4+2]=surf[i*4+1]>60?0:Math.min(255,Math.max(0,(n-.635)*4.5)*255*cen);
    const fd=Math.hypot(wx-city.fountain.x,wz-city.fountain.z);if(fd<4.2)D[i*4+2]=Math.max(D[i*4+2],220*(1-sst(2.6,4.2,fd)));
    D[i*4+3]=255*Math.max(.15,(1-.5*Math.min(1,nr[i]*1.6))*(1-.95*Math.min(1,wd[i])))}
  const tM=new THREE.DataTexture(D,M,M);tM.minFilter=tM.magFilter=THREE.LinearFilter;tM.needsUpdate=true;
  city.shared={tM:{value:tM},uS:{value:S},uWet:{value:1},uO:{value:new THREE.Vector2()},...night};
  const at=(x,z,k)=>D[(Math.min(M-1,Math.max(0,Math.floor(px(z))))*M+Math.min(M-1,Math.max(0,Math.floor(px(x)))))*4+k]/255;
  city.mapAt=(x,z)=>[at(x,z,0),at(x,z,1),at(x,z,2)];city.occ=(x,z)=>at(x,z,3);
  // La fisica legge la stessa mappa che si vede: aderenza, ruvidezza, resistenza, tipo di suono
  city.surface=(x,z,y)=>{if(y!==undefined&&y>H(x,z)+.5)return{k:'pietra',grip:.9,rough:.25,drag:0};
    const b=at(x,z,0),g=at(x,z,1),w=at(x,z,2)*city.shared.uWet.value;let s=g>.75?{k:'erba',grip:.55,rough:.6,drag:1}:g>.25?{k:'sterrato',grip:.66,rough:.5,drag:.45}:b>.5?{k:'basolato',grip:.84,rough:.42,drag:.06}:{k:'asfalto',grip:1,rough:.06,drag:0};
    if(w>.3&&g<.25)s={...s,k:s.k+' bagnato',grip:s.grip*(b>.5?.52:.68),wet:true};return s};

  // --- suolo
  {const n=matchMedia('(pointer:coarse)').matches?150:200,g=new THREE.PlaneGeometry(S,S,n,n);g.rotateX(-Math.PI/2);const p=g.attributes.position,nn=g.attributes.normal,gg=new Float32Array(p.count),v=V();
   for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);gg[i]=h;v.set(H(x-.4,z)-H(x+.4,z),.8,H(x,z-.4)-H(x,z+.4)).normalize();nn.setXYZ(i,v.x,v.y,v.z)}
   g.setAttribute('g',new THREE.BufferAttribute(gg,1));const m=new THREE.Mesh(g,groundMaterial(T,city.shared));m.receiveShadow=true;root.add(m);
   col(RAPIER.ColliderDesc.trimesh(p.array,new Uint32Array(g.index.array)));
   for(const[x,z,a,b]of[[S/2-4,0,1,S/2],[-S/2+4,0,1,S/2],[0,S/2-4,S/2,1],[0,-S/2+4,S/2,1]])col(RAPIER.ColliderDesc.cuboid(a,40,b).setTranslation(x,20,z))}

  // --- segnaletica consumata sull'anello
  {const P=[],I=[],line=(a,b,w)=>{const d=V(b[0]-a[0],0,b[1]-a[1]),L=d.length(),n=Math.ceil(L);d.normalize();const s=V(-d.z,0,d.x);for(let i=0;i<n;i++){const k=P.length/3;for(const t of[i/n,(i+1)/n])for(const q of[-w,w]){const x=a[0]+d.x*L*t+s.x*q,z=a[1]+d.z*L*t+s.z*q;P.push(x,H(x,z)+.035,z)}I.push(k,k+1,k+2,k+1,k+3,k+2)}};
   for(let s=0;s<4;s++)for(let i=-60;i<60;i+=7.5){if(Math.abs(i+2)<9)continue;const f=t=>[[t,80],[t,-80],[80,t],[-80,t]][s];line(f(i),f(i+4.5),.06);for(const o of[-4.4,4.4]){const q=t=>[[t,80+o],[t,-80+o],[80+o,t],[-80+o,t]][s];line(q(i),q(i+7.5),.06)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
   const m=new THREE.MeshStandardMaterial({color:0xc9c6ba,roughness:.8,transparent:true,polygonOffset:true,polygonOffsetFactor:-4,side:THREE.DoubleSide});
   m.onBeforeCompile=s=>{s.uniforms.tZ={value:T.noise};s.vertexShader='varying vec3 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position;');s.fragmentShader='varying vec3 vQ;uniform sampler2D tZ;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.a*=.85*smoothstep(.22,.55,texture2D(tZ,vQ.xz*.9).a+(texture2D(tZ,vQ.xz*.07).r-.5)*.5);')};
   const o=new THREE.Mesh(g,m);o.receiveShadow=true;root.add(o)}

  // --- materiali e fusione
  const mats=materials(T,city.shared);
  for(const k in bins){const b=bins[k],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));g.setAttribute('g',new THREE.Float32BufferAttribute(b.g,1));g.setIndex(b.i);
    const m=new THREE.Mesh(g,mats[b.m]);m.castShadow=b.m!=='glass'&&b.m!=='metal';m.receiveShadow=true;root.add(m)}
  city.lots=lots;const L=(x0,z0,x1,z1,n)=>Array.from({length:n+1},(_,i)=>W(x0+(x1-x0)*i/n,z0+(z1-z0)*i/n));
  city.roads=[{n:'Via della Fontana',w:7,p:L(0,-66,0,66,24)},{n:'Via delle Porte',w:6,p:L(-66,0,66,0,24)},...[-33,33].flatMap(k=>[{n:'Vicolo dei Panni',w:3.4,p:L(k,-62,k,62,24)},{n:'Vicolo degli Archi',w:3.4,p:L(-62,k,62,k,24)}]),{n:'Anello delle mura',w:9.5,car:1,p:[[-80,-66],[-66,-80],[66,-80],[80,-66],[80,66],[66,80],[-66,80],[-80,66],[-80,-66]]}];
  city.polys=solids.map(s=>s.map(p=>[p.x,p.z]));city.ext=125;city.places=[['Piazza della fontana',...W(0,8)],['Porta nord',0,-74],['Porta est',74,0],['Porta sud',0,74],['Porta ovest',-74,0],['Vicolo dei Panni',...W(33,22)],['Sentiero',-101,-4]];
  return city}

export const night={uLit:{value:0},uT:{value:0}};
export function materials(T,sh){
  const m={};for(const[k,t,o]of[['stone','stone',{bump:1,dirt:.7,cola:.3,sfalsa:1}],['plaster','plaster',{bump:1,dirt:.6,cola:.22}],['coppi','coppi',{bump:1,dirt:0}],['pep','pep',{bump:1,dirt:.25,cola:0}],['wood','wood',{bump:1,dirt:.3}],['door','wood',{bump:1,dirt:.8,rot:1}],['far','plaster',{bump:.8,dirt:.5,cola:.2,win:1}]])m[k]=wallMaterial(T,t,sh,o);
  // Vetri con Interior Mapping 3D (stanze virtuali in parallasse reale dietro ogni finestra!)
  m.glass=new THREE.MeshStandardMaterial({color:0x0f141a,roughness:.06,metalness:.1,envMapIntensity:1.6});
  m.glass.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uLit:night.uLit,tZ:{value:T.noise}});
    s.vertexShader='attribute vec3 color;varying vec3 vK,vQ,vWN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvK=color;vQ=(modelMatrix*vec4(position,1.)).xyz;vWN=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader='varying vec3 vK,vQ,vWN;uniform float uLit;uniform sampler2D tZ;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      // Interior Mapping: raycast dentro una stanza 3D dietro la finestra
      vec3 wn = normalize(vWN);
      vec3 tg = abs(wn.y) > .9 ? vec3(1.,0.,0.) : normalize(cross(vec3(0.,1.,0.), wn));
      vec3 bt = cross(wn, tg);
      vec3 rdW = normalize(vQ - cameraPosition);
      vec3 rd = vec3(dot(rdW, tg), dot(rdW, bt), -dot(rdW, wn));
      vec2 winUV = fract(vec2(dot(vQ, tg) * .65, vQ.y * .45)) * 2. - 1.;
      vec3 ro = vec3(winUV, -1.0);
      vec3 inv = 1.0 / (abs(rd) + 1e-4) * sign(rd + 1e-6);
      vec3 tMax = (sign(rd) - ro) * inv;
      float tHit = min(min(tMax.x, tMax.y), tMax.z);
      vec3 hit = ro + rd * tHit;
      // Colori stanza interna (pavimento caldo, soffitto chiaro, pareti laterali, parete di fondo)
      vec3 roomCol = vec3(.58, .48, .38);
      if (abs(hit.y + 1.0) < .02) roomCol = vec3(.32, .22, .14); // pavimento legno/cotto
      else if (abs(hit.y - 1.0) < .02) {
        float lamp = smoothstep(.65, .08, length(hit.xz));
        roomCol = vec3(.75, .68, .58) + vec3(1.6, 1.15, .65) * lamp; // plafoniera sul soffitto
      } else if (abs(hit.z - 1.0) < .02) {
        // Parete di fondo con leggera ombra d'angolo e fascia libreria/quadro
        float band = smoothstep(.2, .25, abs(hit.y - .15));
        roomCol = mix(vec3(.34, .25, .18), vec3(.62, .54, .44), band);
      } else {
        roomCol = vec3(.48, .41, .34);
      }
      // AO agli spigoli interni della stanza
      float roomAO = smoothstep(1.65, .65, length(hit));
      roomCol *= (.55 + .55 * roomAO);
      float on = smoothstep(.0, .035, uLit - vK.x);
      float warm = .22 + .78 * on;
      vec3 tint = mix(vec3(1.0, .52, .18), vec3(1.0, .82, .56), vK.y);
      // Di giorno si intravede comunque la profondità della stanza dietro il vetro; di notte si illumina!
      float dayDepth = .045 * (1. - on);
      float nightGlow = on * (.26 + .32 * fract(vK.y * 7.3));
      totalEmissiveRadiance += roomCol * tint * (dayDepth + nightGlow) * warm;
    `);
  };
  m.metal=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.3});m.vetro=new THREE.MeshStandardMaterial({color:0xb8c8c4,roughness:.05,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide});return m}

export const TRAIL=[];for(let i=0;i<72;i++){const a=i/72*Math.PI*2,k=1/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),d=101+3.5*Math.sin(i*.9)+2*Math.sin(i*2.1);TRAIL.push([Math.cos(a)*d*Math.min(k,1.26),Math.sin(a)*d*Math.min(k,1.26)])}
