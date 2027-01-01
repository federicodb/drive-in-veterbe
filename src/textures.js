// Materiali di muri e suolo: proiettano sul mondo, in metri, le texture procedurali di procedurali.js.
import { uStagione } from './stagioni.js';
import * as THREE from 'three';
import { noise } from './rumore.js';
import { LUCE, GLSL_LUCE } from './luce.js';
export { noise };
import { cuoci, LATO, FILARI } from './procedurali.js';
import { GLSL as POSA } from './posa.js';

export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const fbm=(u,v,p,o=4,s=0)=>{let r=0,a=.5,t=0;for(let i=0;i<o;i++){r+=a*noise(u,v,p<<i,s+i);t+=a;a*=.5}return r/t};
const mix=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};

// I materiali nascono sulla scheda video (procedurali.js); qui resta il rumore multiuso, che serve anche alla CPU.
export function textures(renderer,mobile){
  const T=cuoci(renderer,{lato:mobile?512:1024,leggi:['basoli','asphalt','earth']});
  // rumore multiuso: r macro, g/b micro normale, a granulosita'
  T.noise=(()=>{const n=256,d=new Uint8Array(n*n*4),h=new Float32Array(n*n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=fbm(x/n,y/n,24,4,101);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x;
      d[k*4]=cl((fbm(x/n,y/n,4,5,103)-.5)*1.7+.5)*255;d[k*4+1]=cl((h[y*n+(x+n-1)%n]-h[y*n+(x+1)%n])*4+.5)*255;d[k*4+2]=cl((h[((y+n-1)%n)*n+x]-h[((y+1)%n)*n+x])*4+.5)*255;d[k*4+3]=h[k]*255}
    const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
  return T}

// Pesca: dal punto vero (q, metri) alla piastrella. Ogni filare e ogni tratto mostrano una carta a caso del mazzo; i tagli cadono sui giunti.
// giù = altezze dei filari leggermente diverse; id = numero casuale del tratto (tinta); le derivate restano quelle del mondo.
export const caso=`float caso(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float caso2(vec2 p){return caso(p.yx+vec2(17.3,71.9));}
vec2 pesca(vec2 q,float L,float R,float T,float libero,out float id){float y=q.y/L*R,f=floor(y);float x=q.x/L*T+(libero>.5?caso(vec2(f,3.))*T:floor(caso(vec2(f,3.))*libero*-10.)*T*.1);
 float k=floor(x);id=caso(vec2(k,f));vec2 c=vec2(floor(id*T*.9999),floor(caso2(vec2(k,f))*R*.9999));return vec2((c.x+x-k)/T,(c.y+y-f)/R);}
// rumore largo senza periodo visibile: somma di due letture ruotate e in scale non multiple
void macchie(vec2 q,out float mac,out float mac2){vec4 a=texture2D(tZ,q*.031),b=texture2D(tZ,mat2(.755,.656,-.656,.755)*q*.0117+.37),c=texture2D(tZ,mat2(.819,.574,-.574,.819)*q*.117);
 mac=clamp((a.r+b.g-1.)*.72+.5,0.,1.);mac2=clamp((c.r+a.b-1.)*.72+.5,0.,1.);}
// materiali continui (intonaco, asfalto, terra, prato): a macchie irregolari si guarda un punto diverso della piastrella; due letture solo sulla sfumatura
vec4 sparso(sampler2D t,vec2 u,vec2 gx,vec2 gy,float s){float i=floor(s),f=smoothstep(.25,.75,s-i);vec2 a=u+vec2(caso(vec2(i,5.)),caso(vec2(i,11.))),b=u+vec2(caso(vec2(i+1.,5.)),caso(vec2(i+1.,11.)));
 if(f<.01)return textureGrad(t,a,gx,gy);if(f>.99)return textureGrad(t,b,gx,gy);return mix(textureGrad(t,a,gx,gy),textureGrad(t,b,gx,gy),f);}
`;
const HEAD=`uniform sampler2D tM,tZ;uniform float uS,uWet,uLit,uLowPoly;uniform vec2 uO;varying vec3 vP,vNw;varying float vG;float gOcc,gPar=-1.,gParK=0.,gWin=0.;\n`+caso;
const AO=`#include <aomap_fragment>
 {float up=smoothstep(0.,11.,vP.y-vG);float oc=mix(gOcc,1.,up);if(gPar>=0.)oc=mix(oc,gPar,gParK);
  vec3 bounce=vec3(.62,.44,.25)*(1.-oc)*oc*1.7; // luce rimbalzata, calda
  reflectedLight.indirectDiffuse*=vec3(oc)+bounce;reflectedLight.indirectSpecular*=oc*oc;}`;
const VERT=s=>{s.vertexShader='varying vec3 vP,vNw;varying float vG;attribute float g;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vNw=normal;vG=g;')};

// Muri, tetti, legno: proiezione planare automatica dalla normale, nessuna UV
export function wallMaterial(T,name,shared,o){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,shared,LUCE,{tA:{value:T[name].A},tN:{value:T[name].N},tZ:{value:T.noise}});VERT(s);
    s.fragmentShader=HEAD+GLSL_LUCE+'uniform sampler2D tA,tN;\n'+s.fragmentShader
    .replace('#include <map_fragment>',`
     vec3 N0=normalize(vNw);vec3 Tg=abs(N0.y)>.93?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),N0));vec3 Bt=cross(N0,Tg);
     float cieco=step(31.5,vColor.r),rosso=vColor.r-32.*cieco,cort=step(15.9,rosso),grec=step(7.9,rosso)*(1.-cort),vern=step(3.9,rosso)*(1.-grec)*(1.-cort),liscio=step(1.9,rosso)*step(rosso,3.9);
     float hg=vP.y-vG,side=1.-smoothstep(.5,.9,abs(N0.y)),mac=.5,mac2=.5,near=0.;vec4 a=vec4(.82,.81,.79,.90),n=vec4(.5,.5,1.,.5);vec3 mic=vec3(.5);
     if(uLowPoly>.5){
       // Low poly 3D puro: niente texture proiettate, solo tinte pulite e volumi reali (terrazzi, cornici, tetti, archi)
       vec3 baseLp=${name==='stone'?'vec3(.30,.27,.23)':name==='coppi'?'vec3(.44,.19,.11)':name==='pep'?'vec3(.24,.22,.19)':name==='wood'||name==='door'?'vec3(.46,.34,.24)':'vec3(.84,.82,.79)'};
       if(liscio>.5)baseLp=vec3(.21,.19,.16);
       else if(grec+vern>.5)baseLp=vec3(.88,.88,.88);
       else if(cort>.5)baseLp=vec3(.78,.72,.66);
       diffuseColor.rgb*=baseLp;
       vec2 mq=(vP.xz+N0.xz*1.2-uO)/uS+.5;float inM=step(max(abs(mq.x-.5),abs(mq.y-.5)),.495);gOcc=mix(.8,texture2D(tM,mq).a,inM)*mix(.68,1.,smoothstep(0.,1.4,hg+(1.-side)*2.));
       gParK=dentroMu(vP.xz)*side;if(gParK>0.)gPar=luceParete(vP.xz+N0.xz*1.1,hg)*mix(.72,1.,smoothstep(0.,.9,hg));
     }else{
     vec2 q=vec2(dot(vP,Tg),dot(vP,Bt));${o.rot?'vec2 qr=q.yx;':'vec2 qr=q;'}vec2 gx=dFdx(qr)/${LATO[name].toFixed(2)},gy=dFdy(qr)/${LATO[name].toFixed(2)};float idT=.5;${name==='wood'?'qr.x*=.31;gx.x*=.31;gy.x*=.31;':''}
     ${FILARI[name]?`${name==='stone'?'qr.y+=.05*sin(qr.y*4.3+1.)+.012*sin(qr.x*.83)+.008*sin(qr.x*2.1+qr.y);':''}qr=pesca(qr,${LATO[name].toFixed(2)},${FILARI[name].r.toFixed(1)},${FILARI[name].t.toFixed(1)},${name==='coppi'?'-1.':'1.'},idT);`:`qr/=${LATO[name].toFixed(2)};`}
     macchie(q+N0.xz*37.,mac,mac2);float dist=length(vViewPosition);vec2 dqx=dFdx(q),dqy=dFdy(q);
     ${FILARI[name]?'a=textureGrad(tA,qr,gx,gy);n=vec4(.5);if(dist<90.)n=textureGrad(tN,qr,gx,gy);':'float sp=mac2*7.+mac*5.;a=sparso(tA,qr,gx,gy,sp);n=vec4(.5);if(dist<45.)n=sparso(tN,qr,gx,gy,sp);'}
     ${FILARI[name]?`{float vic=1.-smoothstep(.004,.030,max(length(gx),length(gy)));if(vic>0.){float t1=sin(6.283*(n.a*3.+idT*5.)),t2=sin(6.283*(n.a*7.+idT*11.));a.rgb*=1.+vic*(t1*${name==='coppi'?'.16':'.11'}+vec3(.05,0.,-.05)*t2);}}`:''}
     // colore > 2: peperino liscio lavorato (cornici, colonne, bugne), senza giunti e con gli inclusi della pietra
     if(liscio>.5){float gr=textureGrad(tZ,q*.83,dqx*.83,dqy*.83).a*.6+textureGrad(tZ,q.yx*.37+.4,dqx.yx*.37,dqy.yx*.37).a*.4;a=vec4(vec3(.150,.127,.100)*(.62+.76*gr),.86);n.xy=vec2(.5);}
     // colore > 4: pannello verniciato o telo; > 8: lamiera grecata (passo 9 cm)
     if(grec+vern>.5){a=vec4(vec3(.92),.62);n=vec4(.5,.5,.8,.5);if(grec>.5){float on=6.2832*q.x/.09,vv=1.-smoothstep(.012,.045,length(vec2(dqx.x,dqy.x)));n.x+=.42*vv*clamp(cos(on)*1.8,-1.,1.);a.rgb*=1.-.22*vv*smoothstep(.2,.9,-sin(on));}}
     // colore > 16: cortina di mattoni a vista, filari da 6,5 cm sfalsati, ogni mattone di un tono suo; da lontano resta il colore medio
     if(cort>.5){vec2 M=vec2(.26,.065),b=q/M;float fi=floor(b.y);b.x+=.5*mod(fi,2.);vec2 c=floor(b),f=fract(b)*M;float w=max(length(dqx),length(dqy)),vv=1.-smoothstep(.010,.035,w),h=fract(sin(dot(c,vec2(41.3,289.1)))*43758.5);
       vec2 g=min(f,M-f);float malta=(1.-smoothstep(.004,.007+w*.8,min(g.x,g.y)))*vv;a.rgb=mix(vec3(.90+.05*sin(fi*.7)),vec3((.72+.42*h)),vv);a.rgb=mix(a.rgb,vec3(1.18,1.32,1.48)*.86,malta);a.a=.88;n=vec4(.5,.5,.8,.5);}
     near=1.-smoothstep(1.,9.,dist);if(near>0.)mic=textureGrad(tZ,q*2.7,dqx*2.7,dqy*2.7).rgb;
     vec3 col=a.rgb*(.74+.52*mac)*(.88+.24*mac2)*mix(1.,.86+.28*mic.r,near*.5);
     float splash=side*(1.-smoothstep(0.,.55+mac2*1.1,hg))*${o.dirt.toFixed(2)};      // sporco alla base
     float streak=side*smoothstep(.55,.85,texture2D(tZ,vec2(q.x*.37+mac2*.05,q.y*.05)).r)*(.35+.65*mac)*${(o.cola??o.dirt*.4).toFixed(2)}; // colature, rade e sfumate
     col=mix(col,col*vec3(.44,.43,.36),splash*.85);col*=1.-streak*.38;
     col=mix(col,vec3(.17,.19,.09),side*(1.-smoothstep(0.,.35,hg))*smoothstep(.55,.72,mac2)*${o.dirt.toFixed(2)}*.7); // muschio
     col*=mix(1.,.72+.40*n.b,near*.6+.2);
     diffuseColor.rgb*=col;
     vec2 mq=(vP.xz+N0.xz*1.2-uO)/uS+.5;float inM=step(max(abs(mq.x-.5),abs(mq.y-.5)),.495);gOcc=mix(.8,texture2D(tM,mq).a,inM)*mix(.62,1.,smoothstep(0.,1.4,hg+(1.-side)*2.));
     gParK=dentroMu(vP.xz)*side;if(gParK>0.)gPar=luceParete(vP.xz+N0.xz*1.1,hg)*mix(.72,1.,smoothstep(0.,.9,hg));      // tetti e piani restano al calcolo di prima
     ${o.win?`vec2 wc=vec2(q.x/2.7,(hg-.4)/3.);vec2 wf=fract(wc),wi=floor(wc);float wn=side*step(abs(wf.x-.5),.18)*step(abs(wf.y-.52),.24)*step(1.,wi.y+.5);float wh=fract(sin(dot(wi+floor(N0.xz*7.),vec2(12.9898,78.233)))*43758.5453);wn*=step(.14,wh)*(1.-grec-vern)*(1.-cieco);diffuseColor.rgb*=mix(1.,.22,wn);gWin=wn*smoothstep(0.,.03,uLit-fract(wh*9.7));`:''}
     }`)
    .replace('#include <color_fragment>','vec3 tinta=vColor.rgb-2.*liscio-vec3(4.*vern+8.*grec+16.*cort+32.*cieco,0.,0.);diffuseColor.rgb*=tinta+liscio*2.*max(tinta-1.4,0.);')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=uLowPoly>.5?.90:clamp(a.a+(mac-.5)*.15,.05,1.);')
    .replace('#include <normal_fragment_maps>',`vec2 nt=uLowPoly>.5?vec2(0.):(n.xy*2.-1.)*${o.bump.toFixed(2)}${o.rot?'*vec2(0.,0.)+(n.yx*2.-1.)':''}+(mic.gb*2.-1.)*near*.12;
     normal=normalize((viewMatrix*vec4(normalize(N0+Tg*nt.x+Bt*nt.y),0.)).xyz);`)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gWin*vec3(1.,.55,.24)*.17;')
    .replace('#include <aomap_fragment>',AO)};
  m.customProgramCacheKey=()=>name+(o.rot||'')+(o.win?'w':'')+(o.sfalsa?'s':'');return m}

// Riflesso planare (fase 08): uniform condivisi con render/reflection.js. Nero 1×1 finché la fase è spenta.
const nero=new THREE.DataTexture(new Uint8Array(4),1,1);nero.needsUpdate=true;
export const REFL={tRefl:{value:nero},uReflM:{value:new THREE.Matrix4()},uReflP:{value:new THREE.Vector4(0,1,0,0)},uReflK:{value:0},suolo:new Set()};
const AO_SUOLO=AO+`
 reflectedLight.directSpecular/=1.+reflectedLight.directSpecular*2.2; // le pietre si fanno ombra a vicenda: il sole radente luccica, non sbianca
 if(uReflK>0.){vec4 rc=uReflM*vec4(vP,1.);vec2 ru=rc.xy/rc.w+(normal.xy-nonPerturbedNormal.xy)*.05;
  float hz=abs(dot(vec4(vP,1.),uReflP)),bd=min(min(ru.x,1.-ru.x),min(ru.y,1.-ru.y));
  float m=max(wet,damp*.45)*uReflK*uFasi.y*(1.-smoothstep(.10,.55,hz))*smoothstep(0.,.06,bd)*step(0.,rc.w);
  vec4 rr=clamp(textureLod(tRefl,ru,sqrt(roughnessFactor)*5.),vec4(0.),vec4(40.,40.,40.,1.));float fr=.02+.98*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
  reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,reflectedLight.indirectSpecular*(1.-rr.a)+rr.rgb*fr,m);}
 reflectedLight.indirectSpecular/=1.+1.6*max(reflectedLight.indirectSpecular.r,max(reflectedLight.indirectSpecular.g,reflectedLight.indirectSpecular.b)); // acqua torbida su pietra scura: il cielo si specchia ma non brucia`;

// Suolo: asfalto, basolato, terra/erba e bagnato, miscelati da una sola mappa usata anche dalla fisica
// Asfalto vissuto: rappezzi e scavi richiusi allineati alla via, crepe a ragnatela dove la stesa è stanca, crepa lunga di giunto. I chiusini sono in tombini.js. Tutto calcolato dal punto, niente si ripete.
const USURA=`
float uv1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(caso(i),caso(i+vec2(1,0)),f.x),mix(caso(i+vec2(0,1)),caso(i+vec2(1,1)),f.x),f.y);}
void usuraAsfalto(vec2 q,vec4 P,float px,float dist,inout vec4 a,inout vec3 n){
 float zo=floor(P.a*255.+.5);vec2 u=versoVia(P)*q,mosso=vec2(uv1(q*2.1),uv1(q*2.1+40.))-.5;float vic=1.-smoothstep(.006,.030,px),orlo=px*.8+.004,cop=1.-smoothstep(45.,80.,dist);
 // scavo richiuso lungo la via (tubi, fibra): striscia larga 35-60 cm in una fascia su tre
 {float c=floor(u.x/6.5),h=caso(vec2(c,zo+3.));if(h>.66&&zo>0.){float x=u.x-(c+.2+.6*fract(h*37.))*6.5+mosso.x*.05,w=.17+.13*fract(h*91.),d=w-abs(x),t=uv1(vec2(u.y*.05,c+zo));if(t>.38){float k=smoothstep(-orlo,orlo,d);a.rgb*=mix(1.,.74+.16*fract(h*53.),k*cop);n=mix(n,vec3(.5),k*.35);a.rgb*=1.-.45*vic*(1.-smoothstep(.008,.022,abs(d)))*step(.35,uv1(q*3.3));}}}
 // rappezzi rettangolari, più scuri se recenti e più chiari se vecchi, col bordo di bitume
 {vec2 L=vec2(4.6,9.5),c=floor(u/L);float h=caso(c+zo*7.);if(h>.70){vec2 m=vec2(.28+.62*fract(h*17.),.4+1.6*fract(h*29.)),o=(c+.5+(vec2(fract(h*71.),fract(h*113.))-.5)*.45)*L,d2=m-abs(u-o+mosso*.09);float d=min(d2.x,d2.y),k=smoothstep(-orlo,orlo,d),t=fract(h*211.);
   a.rgb*=mix(1.,t>.4?.66+.14*t:1.20,k*cop);a.a=mix(a.a,.93,k);a.rgb*=1.-.55*vic*(1.-smoothstep(.010,.030,abs(d)))*(t>.4?1.:.4);}}
 if(vic<=0.)return;
 // crepe a pelle di coccodrillo, solo nelle chiazze stanche e solo da vicino
 float st=uv1(q*.13+5.)*.7+uv1(q*.41)*.3,ma=smoothstep(.56,.70,st);
 if(ma>.01){vec2 p=q*4.3+mosso*1.1,i=floor(p),f=fract(p);float d1=9.,d2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+vec2(caso(i+g),caso(i+g+61.))*.86-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
   float e=(sqrt(d2)-sqrt(d1))/4.3,k=(1.-smoothstep(.0015,.0055+px*.7,e))*ma*vic*smoothstep(.25,.6,uv1(q*1.7+9.)+ma*.3);a.rgb*=1.-.50*k;a.a=mix(a.a,.97,k);n.z*=1.-.5*k;}
 // crepa lunga: segue la giunzione fra le due stese, serpeggia e ogni tanto si interrompe
 {float c=floor(u.x/3.4),x=u.x-(c+.5)*3.4-(uv1(vec2(u.y*.35,c+zo))-.5)*.5-(uv1(vec2(u.y*2.7,c))-.5)*.09,p=step(.46,uv1(vec2(u.y*.08+17.,c*3.+zo)));float k=(1.-smoothstep(.002,.007+px*.7,abs(x)))*p*vic;a.rgb*=1.-.62*k;}
}`;
// come sparso, ma su uno strato: 0 asfalto, 1 terra, 2 erba, 3 lastre (SUOLO in procedurali.js)
const STRATI=`vec4 sparso(highp sampler2DArray t,float z,vec2 u,vec2 gx,vec2 gy,float s){float i=floor(s),f=smoothstep(.25,.75,s-i);vec2 a=u+vec2(caso(vec2(i,5.)),caso(vec2(i,11.))),b=u+vec2(caso(vec2(i+1.,5.)),caso(vec2(i+1.,11.)));
 if(f<.01)return textureGrad(t,vec3(a,z),gx,gy);if(f>.99)return textureGrad(t,vec3(b,z),gx,gy);return mix(textureGrad(t,vec3(a,z),gx,gy),textureGrad(t,vec3(b,z),gx,gy),f);}
`;
// marc: marciapiedi. Il materiale arriva dal vertice (color.r): 0 asfalto colato, 1 lastre di peperino, 2 masselli di cemento
export function groundMaterial(T,shared,marc=false){
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:0});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,shared,{tRefl:REFL.tRefl,uReflM:REFL.uReflM,uReflP:REFL.uReflP,uReflK:REFL.uReflK,tZ:{value:T.noise}});
    s.uniforms.sA={value:T.suolo.A};s.uniforms.sN={value:T.suolo.N};s.uniforms.uStag={value:uStagione};VERT(s);if(marc)s.vertexShader='attribute vec3 color;varying float vT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvT=color.r;');
    s.fragmentShader=HEAD+POSA+(marc?'varying float vT;':USURA)+'uniform sampler2D tBo;uniform vec4 uBo;uniform float uInvB;uniform sampler2D tF;uniform vec4 uF;uniform sampler2D tRefl;uniform mat4 uReflM;uniform vec4 uReflP;uniform float uReflK;uniform vec4 uStag;uniform highp sampler2DArray sA,sN;\n'+STRATI+s.fragmentShader
    .replace('#include <map_fragment>',`
     vec3 N0=normalize(vNw);vec2 q=vP.xz;vec2 mq=(q-uO)/uS+.5;float inM=1.-smoothstep(.47,.495,max(abs(mq.x-.5),abs(mq.y-.5)));vec4 kF=texture2D(tF,(q-uF.xy)*uF.zw),k=mix(vec4(kF.rg,0.,.85),texture2D(tM,mq),inM);gOcc=k.a;${marc?'k.g=0.;k.b*=.45;k.r=vT>.5&&vT<1.5?.63:0.;':''}
     float near=0.,lontano=1.,wb=0.,wet=0.,damp=0.;vec4 a=vec4(.16,.16,.17,.92);vec3 n=vec3(.5,.5,1.),mic=vec3(.5);
     if(uLowPoly>.5){
       // Suolo low poly: colori puliti + suggestione pavimentazione "sketch fatto a mano", filtrata analiticamente con fwidth per ZERO aliasing
       vec2 dqx=dFdx(q),dqy=dFdy(q);
       float px=max(length(dqx),length(dqy));
       float visL=1.-smoothstep(.045,.20,px),visS=1.-smoothstep(.040,.18,px);
       vec3 lp=${marc?'(vT>.5?vec3(.27,.26,.24):vec3(.30,.295,.28))':'vec3(.135,.140,.150)'};
       float pBas=smoothstep(.40,.60,k.r),pLas=smoothstep(.50,.56,k.r)*(1.-smoothstep(.70,.76,k.r)),pTer=smoothstep(.25,.55,k.g),pErb=smoothstep(.58,.88,k.g);
       // 1) Asfalto: leggerissimo tratteggio morbido a larga scala
       float skA=(sin(q.x*.9+sin(q.y*.45)*1.2)*sin(q.y*.85-sin(q.x*.4)))*.025*visL;
       lp*=(1.+skA);
       // 2) Basolato / lastre di peperino: trama architettonica sketch a mano (righe leggermente mosse, svaniscono prima del moiré)
       vec2 wob=vec2(sin(q.y*1.4)*.035,cos(q.x*1.3)*.035);
       vec2 ql=(q+wob)/vec2(1.15,.72);vec2 fl=abs(fract(ql)-.5)*vec2(1.15,.72);
       float edgeL=1.-smoothstep(.018+px*.7,.055+px*1.3,min(.575-fl.x,.36-fl.y));
       float toneL=(caso(floor(ql))-.5)*.11;
       vec3 colLas=vec3(.245,.235,.215)*(1.+toneL*visL)*(1.-edgeL*.22*visL);
       // Sampietrini ben visibili in stile sketch architettonico: archetti a ventaglio + blocchetti sfalsati con fughe anti-aliased
       vec2 qArc=q;qArc.y+=sin(q.x*1.65)*.14+sin(q.x*3.3)*.04;
       vec2 qs_=qArc/vec2(.38,.28);float rId=floor(qs_.y);qs_.x+=.5*mod(rId,2.);
       vec2 fS=abs(fract(qs_)-.5)*vec2(.38,.28);
       float dS=min(.19-fS.x,.14-fS.y);
       float fugaS=1.-smoothstep(.012+px*.55,.032+px*1.25,dS);
       float toneS=(caso(floor(qs_))-.5)*.20;
       vec3 colSam=vec3(.215,.210,.205)*(1.+toneS*visS)*(1.-fugaS*.34*visS);
       lp=mix(lp,mix(colSam,colLas,pLas),pBas);
       // 3) Terra ed erba: tratteggio organico largo stile acquerello/matita
       float skE=(sin((q.x+q.y)*.85)*.5+sin((q.x-q.y*.7)*1.3)*.5)*.045*visL;
       lp=mix(lp,vec3(.20,.16,.11)*(1.+skE),pTer);
       lp=mix(lp,vec3(.11,.18,.075)*(1.+skE*1.2),pErb);
       if(uBo.z>0.){float bo=texture2D(tBo,(q-uBo.xy)*uBo.zw).r;lp=mix(lp,vec3(.07,.115,.048),bo);}
       float slope=smoothstep(.16,.34,1.-N0.y);
       lp=mix(lp,vec3(.19,.15,.10),slope);
       diffuseColor.rgb*=lp;
     }else{
     float mac,mac2;macchie(q,mac,mac2);
     near=1.-smoothstep(.6,8.,length(vViewPosition));float sp=mac2*7.+mac*5.;
     // ogni strato si legge solo dove serve: di norma due letture per punto invece di otto. Gradienti espliciti, perché dentro i rami la GPU non li calcola
     const mat2 ro=mat2(.946,.324,-.324,.946);mat2 rt=ro;vec2 dx=dFdx(q),dy=dFdy(q);
     // scarpate: dall'alto la texture si stirerebbe lungo il pendio, quindi oltre i 45° si proietta di fianco (giacitura vera del triangolo)
     vec3 Nf=abs(cross(dFdx(vP),dFdy(vP)));vec2 qs=q,dxs=dx,dys=dy;if(Nf.y<max(Nf.x,Nf.z)){qs=Nf.x>Nf.z?vP.zy:vP.xy;vec3 px_=dFdx(vP),py_=dFdy(vP);dxs=Nf.x>Nf.z?px_.zy:px_.xy;dys=Nf.x>Nf.z?py_.zy:py_.xy;}
     if(near>0.)mic=textureGrad(tZ,q*3.1,dx*3.1,dy*3.1).rgb;const float LA=1./${LATO.asphalt.toFixed(2)},LE=1./${LATO.earth.toFixed(2)},LG=1./${LATO.erba.toFixed(2)},LL=1./${LATO.lastre.toFixed(2)};
     lontano=smoothstep(5.,55.,length(vViewPosition));
     a=vec4(0.);n=vec3(.5);vec4 bN=vec4(.5),eN=vec4(.5);
     // R: 1 = sampietrini, .63 = lastre di peperino (via San Pellegrino); in mezzo resta un filo di pietra di bordo
     float idB=.5,lastra=smoothstep(.50,.56,k.r)*(1.-smoothstep(.70,.76,k.r));vec2 uB=vec2(0.);bool eL=lastra>.5;
     float cuc=1.;vec4 Pz=vec4(0.);vec4 bA=vec4(0.);if(k.r>.02${marc?'||vT>1.5':''}){vec2 tr=vec2(mac2-.5,texture2D(tZ,q.yx*.13+.5).r-.5);Pz=posa(q,tr*.9,cuc);
       if(eL){rt=versoVia(Pz);uB=pesca(rt*q${marc?'*1.12':''},${LATO.lastre.toFixed(2)},${FILARI.lastre.r.toFixed(1)},${FILARI.lastre.t.toFixed(1)},1.,idB);bN=textureGrad(sN,vec3(uB,3.),rt*dx*LL,rt*dy*LL);bN.xy=(bN.xy*2.-1.)*rt*.5+.5;}
       else if(k.r>.02){vec2 c;float e;archi(q,Pz,vec2(tr.y*.10,tr.x*.16),e,idB,c);e=min(e,cuc*.8);
         float px=max(length(dx),length(dy)),vic=1.-smoothstep(.018,.075,px),grana=textureGrad(tZ,q*1.9,dx*1.9,dy*1.9).a-.5,g2=textureGrad(tZ,q.yx*7.3,dx.yx*7.3,dy.yx*7.3).a-.5;
         float fuga=.0052+.0035*fract(idB*17.3)+g2*.006,m=mix(.80,smoothstep(fuga-px*.6-.0012,fuga+px*.6+.0035,e),vic);                    // fughe larghe 1-2 cm, mai uguali
         float d=length(c),orlo=1.-smoothstep(fuga,fuga+.017,e);vec2 incl=(vec2(fract(idB*9.1),fract(idB*23.7))-.5)*.20,pend=c*(1.9+orlo*7.)*step(.001,d);
         vec2 nn=(pend+incl)*m*vic+(1.-m)*vec2(g2,grana)*.5*vic+vec2(grana,-g2)*.16*vic;
         float cima=clamp(1.-d*d/.0042,0.,1.),tono=.158+(idB-.5)*.085+step(.93,fract(idB*41.7))*.07+grana*.07+(mac2-.5)*.03;                  // qualche pietra più grigia, cambiata negli anni
         vec3 pie=tono*mix(vec3(.98,1.,1.045),vec3(1.05,1.,.945),fract(idB*3.7)),ter=vec3(.152,.138,.116)*(.85+g2*.9);
         bA=vec4(pow(mix(ter,pie,m),vec3(2.2)),mix(.95,.40-.13*cima+grana*.22+(fract(idB*5.9)-.5)*.10,m));bN=vec4(clamp(nn*.5+.5,0.,1.),mix(.12+g2*.2,.50+cima*.30+(fract(idB*5.3)-.5)*.16,m),idB);}}
     if(k.g>.02){eN=sparso(sN,1.,qs*LE,dxs*LE,dys*LE,sp);}
     wb=smoothstep(.40,.60,k.r+(bN.b-.5)*.3)*step(.02,k.r);float we=smoothstep(.3,.62,k.g+(eN.b-.5)*.35+(mac2-.5)*.3)*step(.02,k.g);
     float gr=we*smoothstep(.55,.95,k.g+(mac2-.5)*.5);
     float usu=wb<.99&&we<.99||wb>.01?texture2D(tZ,ro*q*.05).r:.5;
     if(wb<.99&&we<.99){a=sparso(sA,0.,qs*LA,dxs*LA,dys*LA,sp);n=sparso(sN,0.,qs*LA,dxs*LA,dys*LA,sp).xyz;
       a.rgb*=.90+.26*usu;${marc?'':'float dU=length(vViewPosition);if(dU<80.&&wb<.01&&Nf.y>max(Nf.x,Nf.z)){float cu;usuraAsfalto(q,k.r>.02?Pz:posa(q,vec2(0.),cu),max(length(dx),length(dy)),dU,a,n);}'}}                                  // usura e vecchie stese, sfumate
     ${marc?`if(vT<=.5){a.rgb=mix(a.rgb,vec3(dot(a.rgb,vec3(.333))),.4)*1.42;a.a=min(1.,a.a+.04);n=mix(vec3(.5),n,.55);}
     else if(vT>1.5){mat2 rm=versoVia(Pz);vec2 u=rm*q,z=vec2(.205,.105);float f=floor(u.y/z.y);u.x+=mod(f,2.)*z.x*.5;vec2 i=vec2(floor(u.x/z.x),f),w=(abs(fract(u/z)-.5))*z,g=z*.5-w;float px=max(length(dx),length(dy)),vic=1.-smoothstep(.02,.08,px),e=min(g.x,g.y),m=mix(.9,smoothstep(.0015-px*.5,.0045+px*.5,e),vic),ii=caso(i);
       a=vec4(pow(vec3(.47,.455,.43)*(.90+.20*ii+(mic.r-.5)*.12),vec3(2.2))*mix(.62,1.,m),mix(.95,.86,m));vec2 bo=sign(fract(u/z)-.5)*(1.-smoothstep(0.,.007,g))*.18*vic;n=vec3((bo+(vec2(ii,fract(ii*7.))-.5)*.05)*rm*.5+.5,m*.6);}`:''}
     if(wb>.01){if(eL){bA=textureGrad(sA,vec3(uB,3.),rt*dx*LL,rt*dy*LL);
       float vic=1.-smoothstep(.004,.030,max(length(dx),length(dy))*LL);bA.rgb*=1.+vic*(sin(6.283*(bN.a*3.+idB*5.))*.16+vec3(.04,0.,-.04)*sin(6.283*(bN.a*7.+idB*11.)));${marc?'bA.rgb*=1.18;bA.a=min(1.,bA.a+.16);':''}}
       float weed=(1.-bN.b)*smoothstep(.60,.78,mac2)*(1.-smoothstep(.0,.5,k.a-.35));
       bA.rgb=mix(bA.rgb,vec3(.050,.066,.020),weed*.8);                              // erba nelle fughe, solo a ridosso dei muri
       float lucido=smoothstep(.30,.70,usu)*smoothstep(.35,.8,k.a);bA.a=mix(bA.a+.07,bA.a-.08,lucido); // più lustri dove si passa
       bA.a=mix(bA.a,max(bA.a,.44),lontano);a=mix(a,bA,wb);n=mix(n,bN.xyz,wb);}
     if(we>.01){vec4 eA=sparso(sA,1.,qs*LE,dxs*LE,dys*LE,sp);vec3 en=eN.xyz;
       float shoulder=we*(1.-we)*4.;eA.rgb=mix(eA.rgb,vec3(.115,.10,.076)*(.7+.6*mic.r),shoulder*.5);
       if(gr>.01){vec4 gA=sparso(sA,2.,qs*LG,dxs*LG,dys*LG,sp);vec3 gN=sparso(sN,2.,qs*LG,dxs*LG,dys*LG,sp).xyz;
         float dry=smoothstep(.35,.78,texture2D(tZ,q*.008+.13).r);                  // prato della Tuscia: verde oliva con chiazze secche
         gA.rgb*=mix(mix(vec3(.80,1.,.70),vec3(1.12,1.10,.86),mac)*mix(vec3(1.12,.98,.95),vec3(.92,1.14,.80),uStag.z),vec3(1.62,1.22,.98),clamp(dry*(.30+.45*uStag.y)+uStag.y*.55,0.,.92))*1.35;eA=mix(eA,gA,gr);en=mix(en,gN,gr);}
       a=mix(a,eA,we);n=mix(n,en,we);}
     // boschi fuori dai fogli rilevati, con le stesse tinte dei monti lontani: d'inverno castagni spogli e macchie di sempreverdi
     if(uBo.z>0.){float bo=texture2D(tBo,(q-uBo.xy)*uBo.zw).r;if(bo>.01){vec3 bw=mix(vec3(.055,.085,.035),mix(vec3(.105,.088,.068),vec3(.040,.068,.028),smoothstep(.35,.65,texture2D(tZ,q*.0017).r)*.85),uInvB);a.rgb=mix(a.rgb,bw*(.55+.9*texture2D(tZ,q*.021).r),bo);a.a=mix(a.a,.95,bo);}}
     // Texture splatting basato su pendenza del terreno DEM: affioramento di peperino sulle scarpate ripide
     float slope=smoothstep(.08,.28,1.-N0.y);
     vec3 rockCol=mix(vec3(.13,.115,.095),vec3(.22,.19,.155),mac2)*(.75+.5*eN.b);
     a.rgb=mix(a.rgb,rockCol,slope*we*.85);
     a.a=mix(a.a,.94,slope*we*.85);
     // nessuna via è asfaltata oltre 35 gradi: le pareti delle tagliate e i salti lungo i muri sono tufo a vista, con strati, patina scura ed erba in cima
     // il bordo della roccia è frastagliato dal rumore: senza, si vedrebbe il disegno dei triangoli del terreno
     vec3 Ng=cross(dFdx(vP),dFdy(vP));float ripido=1.-min(N0.y,abs(Ng.y)/max(length(Ng),1e-9));if(ripido>.05){vec2 pt=vec2((q.x+q.y)*.7,vP.y);float gr2=texture2D(tZ,vec2(pt.x*.31,pt.y*.37)).a,gr3=texture2D(tZ,vec2(pt.x*1.3,pt.y*1.9)).a,gr4=texture2D(tZ,q.yx*.9+vP.y*.7).a;
       float parete=smoothstep(.15,.24,ripido+(mac2-.5)*.10+(gr2-.5)*.16+(gr4-.5)*.10);if(parete>.01){float st=texture2D(tZ,vec2(pt.x*.035,pt.y*.42+mac2*.12)).r,vic_=1.-smoothstep(18.,60.,length(vViewPosition)),fine=(gr3-.5)*vic_;
       vec3 tufo=mix(vec3(.105,.082,.056),vec3(.235,.180,.115),clamp(st*.75+gr2*.45-.1+fine*.55,0.,1.))*(1.+fine*.5);float mu=smoothstep(.46,.70,mac2+(gr4-.5)*.5);tufo=mix(tufo,vec3(.050,.062,.028)*(.8+gr3*.5),mu*.7);
       a=mix(a,vec4(tufo,.95),parete);n=mix(n,vec3(.5+(gr2-.5)*.9+fine*.7,.5+(st-.5)*.9+(gr4-.5)*.6*vic_,.5),parete);k.b*=1.-parete;}}
     wet=.8*smoothstep(.42,.92,k.b*uWet*1.5+(.5-n.b)*.7+(mac2-.5)*.5)*step(.02,k.b);
     damp=smoothstep(0.,.35,k.b*uWet);
     vec3 col=a.rgb*(.66+.68*mac)*(.84+.32*mac2)*mix(1.,.86+.28*mic.r,near*.5);
     col*=mix(1.,.55,damp);col*=mix(1.,.78,smoothstep(.75,.35,k.a));        // sporco nei punti riparati
     diffuseColor.rgb*=col;
     }`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=uLowPoly>.5?.92:clamp(mix(mix(a.a,a.a*mix(.62,.92,lontano),damp)+wb*lontano*.16,mix(.05,.24,lontano),wet),.04,1.);')
    
    .replace('#include <normal_fragment_maps>',`vec2 nt=uLowPoly>.5?vec2(0.):((n.xy*2.-1.)*(1.-lontano*.6)+(mic.gb*2.-1.)*near*.10)*(1.-wet*.96);
     normal=normalize((viewMatrix*vec4(normalize(N0+vec3(nt.x,0.,nt.y)),0.)).xyz);`)
    .replace('#include <aomap_fragment>',AO_SUOLO)};REFL.suolo.add(m);m.customProgramCacheKey=()=>'suolo'+(marc?'m':'');
  return m}
