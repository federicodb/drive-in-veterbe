// Cielo, vegetazione, veicoli, gatto, oggetti fisici, piccioni, polvere.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rng,noise} from './textures.js';
import {H,W,S,TRAIL} from './city.js';
const R=rng(77),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const SUN=V(-.62,.52,.58).normalize(),MOON=V(.4,.6,.3).normalize();
const std=(c,r=.7,m=0,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o});

// Texture con ritaglio: il colore riempie anche i pixel trasparenti, cosi' i mipmap non anneriscono i bordi
function cutout(cv,rgb){const n=cv.width,d=cv.getContext('2d').getImageData(0,0,n,n).data,o=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){const a=d[i*4+3]/255;for(let k=0;k<3;k++)o[i*4+k]=a>.3?d[i*4+k]:rgb[k];o[i*4+3]=d[i*4+3]}
  const f=new Uint8Array(o.length);for(let y=0;y<n;y++)f.set(o.subarray(y*n*4,(y+1)*n*4),(n-1-y)*n*4);const t=new THREE.DataTexture(f,n,n);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t}

export function makeSky(){ // Cielo con Rayleigh + Mie scattering fisico, nuvole FBM, luna e stelle per IBL
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{sun:{value:SUN},disc:{value:1},day:{value:1},dusk:{value:0},moon:{value:MOON},spin:{value:0},glow:{value:0},cumuli:{value:.3},velo:{value:0},arco:{value:0},corsa:{value:new THREE.Vector2()}},
   vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
   fragmentShader:`varying vec3 d;uniform vec3 sun,moon;uniform float disc,day,dusk,spin,glow,cumuli,velo,arco;uniform vec2 corsa;
    float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=p*2.03+7.1;a*=.5;}return r;}
    void main(){
     vec3 v=normalize(d); float y=max(v.y,0.), cosT=dot(v,sun), s=max(cosT,0.);
     // Rayleigh scattering: densità ottica inversamente proporzionale all'elevazione
     float airMass = 1.0 / (y + 0.14);
     float sunAir = 1.0 / (max(sun.y, 0.02) + 0.16);
     vec3 betaR = vec3(0.22, 0.48, 1.0); // lambda^-4 normalizzato (blu diffuso di più del rosso)
     vec3 extSun = exp(-betaR * sunAir * 0.42);
     vec3 rayleigh = betaR * (0.75 * (1.0 + cosT * cosT)) * (1.0 - exp(-betaR * airMass * 0.34));
     vec3 skyDay = mix(vec3(.65,.70,.76), vec3(.14,.30,.58), pow(smoothstep(0.,.8,y),.55));
     skyDay = mix(skyDay, rayleigh * (1.1 + extSun * 1.4), 0.58);
     // Mie scattering (Henyey-Greenstein g=0.78): alone caldo attorno al sole
     float gM = 0.78;
     float mieP = (1.0 - gM*gM) / (4.0 * 3.14159 * pow(max(0.05, 1.0 + gM*gM - 2.0*gM*cosT), 1.5));
     vec3 mieCol = mix(vec3(1.0,.86,.68), vec3(1.25,.48,.16), dusk);
     float tw = max(dot(normalize(v.xz+1e-4),normalize(sun.xz+1e-4)),-1.)*.5+.5;
     vec3 c = skyDay * day + mieCol * (mieP * 0.38 + pow(s, 8.) * .18 * tw) * day;
     c = mix(c, mix(vec3(.32,.28,.38), vec3(1.10,.44,.16), tw*tw) * day, dusk * pow(1. - y, 2.6) * .72);

     // Cielo notturno, stelle, luna e alone caldo della città
     vec3 nt=mix(vec3(.026,.033,.056),vec3(.009,.014,.034),smoothstep(0.,.6,y))+vec3(.048,.028,.013)*glow*exp(-y*5.);
     mat2 rs=mat2(cos(spin),-sin(spin),sin(spin),cos(spin));vec3 sv=v;sv.xz=rs*sv.xz;vec3 sc=sv*95.,si=floor(sc);
     float sh=fract(sin(dot(si,vec3(127.1,311.7,74.7)))*43758.5453);
     float st=step(.9935,sh)*smoothstep(.42,.0,length(fract(sc)-.5))*(.25+3.*pow(fract(sh*917.),6.));
     nt+=disc*(1.-.8*velo)*st*vec3(.55,.58,.68)*smoothstep(.02,.25,y);
     float md=dot(v,moon);nt+=vec3(.11,.13,.19)*pow(max(md,0.),240.)*.55;

     // Nuvole volumetriche leggere illuminate dal sole (Mie forward scatter)
     vec2 q=v.xz/(y+.16)-corsa;float ga=fb(q*1.7)*.6,nu=fb(q*.9+ga),so=mix(.72,.10,cumuli),cl=smoothstep(so,so+.26,nu);float li=fb(q*.9+sun.xz*.12+ga);
     float chiuso=smoothstep(.45,.95,cumuli),ca=cl*mix(smoothstep(.02,.22,y),1.,chiuso)*mix(.82,.97,chiuso);
     // velo alto: strato sottile e lattiginoso, più denso verso l'orizzonte, con il sole che ci traspare
     float vl=velo*(1.-chiuso)*(.45+.35*smoothstep(.25,.75,fb(q*vec2(.35,1.1)+31.)))*mix(1.,.7,y);c=mix(c,mix(vec3(.74,.77,.81),vec3(.86,.55,.38),dusk)*day*(1.+pow(s,24.)*.7),vl);
     vec3 clLit = mix(vec3(1.28,1.16,1.02), vec3(1.35,.56,.26), dusk) * (1.0 + pow(s, 6.) * .45);
     vec3 clShd = mix(vec3(.52,.56,.64), vec3(.28,.23,.30), dusk);
     vec3 grigio=mix(vec3(.50,.53,.57),vec3(.33,.30,.32),dusk)*(.72+.75*(li-.35))*mix(1.12,.86,y);   // cielo chiuso: nessun bordo dorato, solo toni di grigio
     c=mix(c, mix(mix(clLit, clShd, smoothstep(.45,.85,li)),grigio,chiuso)*day, ca);
     if(arco>.004){float an=acos(clamp(dot(v,-sun),-1.,1.))*57.2958;for(int i=0;i<2;i++){float u=i<1?(an-40.6)/1.9:(53.6-an)/3.;if(u>-.4&&u<1.4){vec3 r=clamp(vec3(1.-abs(u-1.)*2.2,1.-abs(u-.52)*2.6,1.-abs(u-.10)*2.4),0.,1.);c+=r*arco*day*(i<1?.17:.045)*smoothstep(0.,.06,y);}}
       c*=1.+arco*.10*smoothstep(41.,34.,an);}   // arcobaleno: 42° attorno al punto opposto al sole, appena più chiaro all'interno; il secondo arco è rovesciato e quasi invisibile
     nt+=disc*smoothstep(.99990,.99994,md)*vec3(1.6,1.52,1.38);nt=mix(nt,vec3(.010,.009,.009)*(1.+glow),ca*.9);c+=nt*(1.-day);
     c+=disc*day*(1.-ca)*(1.-vl*.8)*mix(vec3(1.,.88,.68)*55.,vec3(1.,.46,.16)*16.,dusk)*smoothstep(.99965,.9999,s);
     vec3 gr=vec3(.17,.155,.13)*max(day*mix(1.,.45,dusk),.012+glow*.02);c=mix(gr,c,smoothstep(-.02,.005,v.y));
     if(disc<.5)c=mix(c,vec3(dot(c,vec3(.25,.60,.15))),.55*day);   // come sorgente di luce il cielo è bilanciato sul bianco: l'occhio e le macchine foto vedono l'ombra quasi grigia, non blu
     gl_FragColor=vec4(c,1.);
    }`});
  const o=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),m);o.frustumCulled=false;o.renderOrder=-1;return o}

export function hills(){ // profilo dei monti all'orizzonte
  const g=new THREE.Group();[[420,30,0x5f7480,3],[330,17,0x56665f,9]].forEach(([r,h,c,s])=>{const P=[],I=[],n=180;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,y=h*(.35+1.2*Math.pow(noise(i/n,.3,9,s),1.6))+noise(i/n,.7,60,s)*2;P.push(Math.cos(a)*r,-20,Math.sin(a)*r,Math.cos(a)*r,y,Math.sin(a)*r);if(i<n){const k=i*2;I.push(k,k+1,k+2,k+1,k+3,k+2)}}
    const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(P,3));b.setIndex(I);g.add(new THREE.Mesh(b,new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,fog:false,userData:{c:new THREE.Color(c)}})))});return g}

export function vegetation(time,city){
  const G=new THREE.Group(),cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');
  for(let i=0;i<190;i++){const a=R()*6.28,r=Math.sqrt(R())*98,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r,l=9+R()*13;c.save();c.translate(x,y);c.rotate(R()*6.28);const v=70+R()*120;c.fillStyle=`rgb(${v*.82|0},${v|0},${v*.45|0})`;c.beginPath();c.ellipse(0,0,l,l*.36,0,0,7);c.fill();c.restore()}
  const lt=cutout(cv,[106,130,58]);
  const sway=(m,k)=>{m.onBeforeCompile=s=>{s.uniforms.uT=time;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 ip=instanceMatrix[3].xyz;float sw=sin(uT*1.3+ip.x*.4+position.y*.8)+.5*sin(uT*3.1+ip.z+position.x*2.);transformed.x+=sw*${k}*max(0.,position.y);transformed.z+=sw*${k}*.6*max(0.,position.y);`)};return m};
  const crown=(n,fx)=>{const L=[];for(let i=0;i<n;i++){const p=new THREE.PlaneGeometry(1,1),[q,s]=fx(i/n);p.scale(s,s,s);p.rotateY(R()*6.28);p.rotateX(R()*3);p.translate(q.x,q.y,q.z);const N=p.attributes.normal,o=V(q.x,q.y*.5-1,q.z).normalize();for(let j=0;j<4;j++)N.setXYZ(j,o.x,o.y,o.z);L.push(p)}return mergeGeometries(L)};
  const kinds=[ // cipresso, leccio, pino domestico
   {n:95,h:[0,0],col:0x47592f,f:t=>{const y=.6+t*7.5,r=.85*Math.pow(1-t,.6)*Math.min(1,t*6+.3),a=R()*6.28;return[V(Math.cos(a)*r*.8,y,Math.sin(a)*r*.8),1.15-t*.5]},trunk:1.5},
   {n:85,col:0x5d6b38,f:()=>{const a=R()*6.28,b=Math.acos(2*R()-1),r=2*(.75+R()*.3);return[V(Math.sin(b)*Math.cos(a)*r,4+Math.cos(b)*r*.8,Math.sin(b)*Math.sin(a)*r),1.5]},trunk:3},
   {n:90,col:0x55703a,f:()=>{const a=R()*6.28,r=Math.sqrt(R())*3.4;return[V(Math.cos(a)*r,7.6+(1-r/3.6)*1.5+R()*.4,Math.sin(a)*r),1.6]},trunk:7.6}];
  const D=new THREE.Object3D(),bark=std(0x4d3f33,.95);
  const pos=[[],[],[]];if(city.real)city.trees.slice(0,2200).forEach(p=>pos[Math.floor(R()*3)].push(p));else for(let t=0;pos.flat().length<118&&t<3000;t++){const x=(R()-.5)*246,z=(R()-.5)*246,q=Math.max(Math.abs(x),Math.abs(z));if(q<89||TRAIL.some(p=>Math.hypot(p[0]-x,p[1]-z)<3.4)||pos.flat().some(p=>Math.hypot(p[0]-x,p[1]-z)<3.2))continue;pos[Math.floor(R()*3)].push([x,z])}
  kinds.forEach((k,i)=>{const m=sway(std(k.col,.85,0,{map:lt,alphaTest:.45,side:THREE.DoubleSide}),.006);m.color.multiplyScalar(2.6);const a=new THREE.InstancedMesh(crown(k.n,k.f),m,pos[i].length),b=new THREE.InstancedMesh(new THREE.CylinderGeometry(.1,.2,k.trunk+1,7).translate(0,k.trunk/2,0),bark,pos[i].length);
    pos[i].forEach(([x,z],j)=>{D.position.set(x,H(x,z)-.1,z);D.rotation.y=R()*6;D.scale.setScalar(.8+R()*.5);D.updateMatrix();a.setMatrixAt(j,D.matrix);b.setMatrixAt(j,D.matrix)});a.castShadow=b.castShadow=a.receiveShadow=true;a.frustumCulled=b.frustumCulled=false;G.add(a,b)});
  // ciuffi d'erba lungo l'anello e il sentiero
  if(!city.real){const gc=document.createElement('canvas');gc.width=gc.height=128;const x=gc.getContext('2d');for(let i=0;i<34;i++){const a=14+R()*100,b=a+(R()-.5)*50,h=40+R()*80,v=90+R()*110;x.strokeStyle=`rgb(${v*.95|0},${v|0},${v*.45|0})`;x.lineWidth=2+R()*2.5;x.beginPath();x.moveTo(a,128);x.quadraticCurveTo(a,128-h*.6,b,128-h);x.stroke()}
   const t=cutout(gc,[138,145,65]);const p=new THREE.PlaneGeometry(.7,.45).translate(0,.2,0),q=p.clone().rotateY(1.57),g=mergeGeometries([p,q]);for(let i=0;i<g.attributes.normal.count;i++)g.attributes.normal.setXYZ(i,0,1,0);
   const n=5200,o=new THREE.InstancedMesh(g,sway(std(0xcfcf9a,.9,0,{map:t,alphaTest:.4,side:THREE.DoubleSide}),.12),n);let j=0;for(let tr=0;j<n&&tr<60000;tr++){const x=(R()-.5)*244,z=(R()-.5)*244,q=Math.max(Math.abs(x),Math.abs(z));if(q<87.5||TRAIL.some(p=>Math.hypot(p[0]-x,p[1]-z)<2.6&&R()<.96))continue;D.position.set(x,H(x,z)-.03,z);D.rotation.y=R()*6;D.scale.setScalar(.6+R()*1.1);D.updateMatrix();o.setMatrixAt(j++,D.matrix)}o.count=j;o.frustumCulled=false;G.add(o)}
  return G}

// Fiori ai davanzali e panni stesi: vento condiviso
export function dressing(city,time){
  const G=new THREE.Group(),D=new THREE.Object3D(),n=city.spots.length,pot=new THREE.InstancedMesh(new THREE.BoxGeometry(.7,.17,.17),std(0x9a5534,.9),n),parts=[];
  for(let i=0;i<26;i++){const s=new THREE.IcosahedronGeometry(.045+R()*.05,0).translate((R()-.5)*.66,.1+R()*.2,(R()-.4)*.24),c=i%3?[.10+R()*.06,.2+R()*.1,.05]:[.72,.05+R()*.05,.08+R()*.1],a=new Float32Array(s.attributes.position.count*3);for(let k=0;k<a.length;k++)a[k]=c[k%3];s.setAttribute('color',new THREE.BufferAttribute(a,3));parts.push(s)}
  const fl=new THREE.InstancedMesh(mergeGeometries(parts),std(0xffffff,.8,0,{vertexColors:true}),n);
  city.spots.forEach((s,i)=>{D.position.copy(s.p).addScaledVector(s.n,.06).y+=.08;D.rotation.y=Math.atan2(s.n.x,s.n.z);D.updateMatrix();pot.setMatrixAt(i,D.matrix);fl.setMatrixAt(i,D.matrix)});pot.frustumCulled=fl.frustumCulled=false;pot.castShadow=fl.castShadow=true;G.add(pot,fl);
  if(city.real)return G;const P=[],U=[],C=[],I=[],cols=[[.85,.84,.8],[.35,.45,.6],[.75,.32,.25],[.9,.87,.75],[.45,.5,.42]],wire=[];
  for(const[x,z]of[[33,24],[-33,8],[33,-10],[-33,-46],[33,52],[-33,26]]){const a=W(x-1.75,z),b=W(x+1.75,z),y=H(...W(x,z))+5.1;wire.push(a[0],y,a[1],b[0],y,b[1]);
    for(let k=0;k<4;k++){const t0=.08+k*.23,t1=t0+.13+R()*.06,h=.5+R()*.6,c=cols[Math.floor(R()*5)],b0=P.length/3;for(let j=0;j<=5;j++)for(let i=0;i<=4;i++){const t=t0+(t1-t0)*i/4;P.push(a[0]+(b[0]-a[0])*t,y-h*j/5,a[1]+(b[1]-a[1])*t);U.push(i/4,j/5);C.push(...c)}for(let j=0;j<5;j++)for(let i=0;i<4;i++){const q=b0+j*5+i;I.push(q,q+1,q+5,q+1,q+6,q+5)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
  const m=std(0xffffff,.95,0,{vertexColors:true,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.uT=time;s.vertexShader='uniform float uT;\n#define USE_UV\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z+=uv.y*uv.y*(.16*sin(uT*1.7+position.x*2.+uv.x*2.)+.07*sin(uT*4.3+uv.x*5.+position.z)+.1);')};
  const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;G.add(o);const w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute(wire,3));G.add(new THREE.LineSegments(w,new THREE.LineBasicMaterial({color:0x222222})));return G}

const tint=(g,c)=>{g=g.index?g.toNonIndexed():g;const k=new THREE.Color(c),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=k.r;a[i+1]=k.g;a[i+2]=k.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
const Bx=(w,h,d,x,y,z,c)=>tint(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c);

// Gatto visto dalla camera sul dorso: pelo a gusci sovrapposti
export function props(RAPIER,world,city){
  const all=[],root=new THREE.Group(),mat=std(0xffffff,.75,0,{vertexColors:true}),D=new THREE.Object3D();
  const cyl=(a,b,h,x,y,z,c,n=14)=>tint(new THREE.CylinderGeometry(a,b,h,n).translate(x,y,z),c);
  const kinds={
   sedia:{m:3.5,h:[.22,.43,.22],g:[Bx(.42,.03,.42,0,.02,0,0xb98a55),...[[-1,-1],[1,-1],[-1,1],[1,1]].map(p=>Bx(.028,.44,.028,p[0]*.19,-.2,p[1]*.19,0x2b2f31)),Bx(.028,.46,.028,-.19,.24,-.19,0x2b2f31),Bx(.028,.46,.028,.19,.24,-.19,0x2b2f31),Bx(.38,.06,.018,0,.4,-.19,0xb98a55),Bx(.38,.06,.018,0,.27,-.19,0xb98a55)]},
   tavolo:{m:9,h:[.33,.37,.33],g:[cyl(.34,.34,.025,0,.36,0,0xb9b4a8,28),cyl(.025,.025,.7,0,0,0,0x2b2f31),cyl(.2,.23,.03,0,-.355,0,0x2b2f31,20)]},
   vaso:{m:14,h:[.22,.24,.22],g:[cyl(.24,.17,.42,0,-.03,0,0xa65f3c,20),cyl(.26,.26,.05,0,.19,0,0xb06a45,20),...Array.from({length:22},()=>tint(new THREE.IcosahedronGeometry(.06+R()*.08,1).translate((R()-.5)*.4,.28+R()*.36,(R()-.5)*.4),new THREE.Color(.09+R()*.05,.17+R()*.1,.05)))]},
   cassetta:{m:2.5,h:[.25,.15,.17],g:[...[-1,1].flatMap(s=>[-.09,0,.09].flatMap(y=>[Bx(.5,.06,.012,0,y,s*.165,0xc39a62),Bx(.012,.06,.33,s*.245,y,0,0xb58c55)])),Bx(.5,.012,.33,0,-.14,0,0xa98250),...[[-1,-1],[1,-1],[-1,1],[1,1]].map(p=>Bx(.03,.29,.03,p[0]*.23,0,p[1]*.15,0x9c7747))]},
   bidone:{m:11,h:[.27,.5,.3],g:[Bx(.5,.86,.54,0,-.03,0,0x3e5a3c),Bx(.56,.07,.62,0,.44,.01,0x344c33),Bx(.52,.03,.03,0,.44,-.32,0x2a2a2a),cyl(.09,.09,.05,-.24,-.4,-.25,0x111111),cyl(.09,.09,.05,.24,-.4,-.25,0x111111)]},
   cono:{m:1.8,h:[.17,.27,.17],g:[Bx(.36,.035,.36,0,-.25,0,0x222222),cyl(.022,.13,.5,0,.01,0,0xd9481c,20),cyl(.062,.088,.12,0,.05,0,0xe8e6e0,20)]}};
  for(const k in kinds){const t=kinds[k];t.geo=mergeGeometries(t.g.map(g=>g.index?g.toNonIndexed():g));t.pos=[]}
  const put=(k,x,z,y,r=R()*6.28)=>kinds[k].pos.push([x,(y??H(x,z))+kinds[k].h[1]+.03,z,r]);
  const cafe=(x,z)=>{for(let i=0;i<3;i++){const a=x+i*2.1,b=z+(i%2)*.8;put('tavolo',a,b);put('sedia',a-.62,b,undefined,1.57);put('sedia',a+.62,b,undefined,-1.57);put('sedia',a,b+.65,undefined,3.14)}};
  {const p=W(8,-9),q=W(8,9.5);cafe(...p);cafe(...q)}
  for(const[x,z]of[[-4,-14],[4.8,-13.5],[-14,-9],[15,-3.9],[15,3.9],[34.2,10],[-32.2,-12],[31.8,40],[-34,-40]])put('vaso',...W(x,z));
  for(const[x,z]of[[34,22],[34.1,22.7],[-34,16],[-32,30],[32,-20],[33.8,-28],[13,12.5],[13.6,12.4],[-5,13.8]])put('cassetta',...W(x,z));{const p=W(13.3,12.4);put('cassetta',p[0],p[1],H(...p)+.32)}
  for(const[x,z]of[[-2.9,52],[3.1,-50],[34,48],[-34,-52],[52,2.4],[-54,-2.3]])put('bidone',...W(x,z));
  for(let i=0;i<8;i++)put('cono',79+Math.sin(i)*.6,-34+i*4);for(let i=0;i<6;i++)put('cono',-34+i*5,81+(i%2?1.6:-1.6));
  for(const k in kinds){const t=kinds[k],im=new THREE.InstancedMesh(t.geo,mat,t.pos.length);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;root.add(im);
    t.pos.forEach(([x,y,z,r],i)=>{const b=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation({x:0,y:Math.sin(r/2),z:0,w:Math.cos(r/2)}).setLinearDamping(.15).setAngularDamping(.4).setCanSleep(true));
      world.createCollider((k==='cono'||k==='vaso'||k==='tavolo'?RAPIER.ColliderDesc.cylinder(t.h[1],t.h[0]):RAPIER.ColliderDesc.cuboid(...t.h)).setMass(t.m).setFriction(.7).setRestitution(.12).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(t.m*60),b);
      all.push({b,im,i,k,home:[x,y,z],hy:H(x,z)})})}
  const sync=f=>{const seen=new Set();for(const p of all){if(!f&&p.b.isSleeping())continue;const t=p.b.translation(),q=p.b.rotation();D.position.set(t.x,t.y,t.z);D.quaternion.set(q.x,q.y,q.z,q.w);D.scale.setScalar(1);D.updateMatrix();p.im.setMatrixAt(p.i,D.matrix);seen.add(p.im)}for(const i of seen)i.instanceMatrix.needsUpdate=true};sync(true);
  return{all,root,sync}}

export function pigeons(city){ // becchettano, si allarmano in base a velocita' e distanza, tornano altrove
  const n=36,root=new THREE.Group(),m=std(0xffffff,.75,0,{vertexColors:true}),D=new THREE.Object3D(),E=new THREE.Object3D();
  const bg=mergeGeometries([tint(new THREE.SphereGeometry(1,14,10).scale(.062,.058,.12).rotateX(-.25).translate(0,.13,0),0x7d848c),tint(new THREE.SphereGeometry(1,10,8).scale(.033,.05,.035).rotateX(.4).translate(0,.2,.09),0x3e5a55),tint(new THREE.SphereGeometry(.029,10,8).translate(0,.245,.11),0x59616b),tint(new THREE.ConeGeometry(.008,.03,6).rotateX(1.7).translate(0,.24,.145),0x2b2622),tint(new THREE.BoxGeometry(.07,.012,.12).rotateX(-.2).translate(0,.15,-.14),0x3c4148),tint(new THREE.CylinderGeometry(.005,.005,.09,5).translate(.02,.045,0),0xa34a3a),tint(new THREE.CylinderGeometry(.005,.005,.09,5).translate(-.02,.045,0),0xa34a3a)]);
  const wg=mergeGeometries([tint(new THREE.BoxGeometry(.14,.008,.12).translate(.07,0,0),0x8d949b),tint(new THREE.BoxGeometry(.14,.006,.085).translate(.2,0,-.02),0x4a4f57)]);
  const B=new THREE.InstancedMesh(bg,m,n),Wg=new THREE.InstancedMesh(wg,m,n*2);B.castShadow=true;B.frustumCulled=Wg.frustumCulled=false;root.add(B,Wg);
  const homes=city.homes||[W(0,-6),W(-2,9),W(10,3),W(1,28),W(-24,0),W(33,-1)],spot=()=>{const h=homes[Math.floor(R()*homes.length)],a=R()*6.28,r=Math.sqrt(R())*3.4;const x=h[0]+Math.cos(a)*r,z=h[1]+Math.sin(a)*r;return V(x,H(x,z),z)};
  const P=Array.from({length:n},(_,i)=>{const h=homes[i%homes.length];const p=spot().set(h[0]+(R()-.5)*6,0,h[1]+(R()-.5)*6);p.y=H(p.x,p.z);return{p,a:R()*6.28,t:0,fly:0,ph:R()*9,alarm:0}});
  return{root,move(c){homes.splice(0,homes.length,...c);for(const b of P){b.fly=0;b.alarm=0;b.p.copy(spot())}},update(dt,who,speed,time){let burst=0;P.forEach((b,i)=>{let flap=0,pitch=0;
     if(!b.fly){const d=b.p.distanceTo(who);if(!b.alarm&&d<2.2+Math.min(9,speed*.75))b.alarm=.05+R()*.35;
       if(b.alarm&&(b.alarm-=dt)<=0){b.alarm=0;b.fly=1;b.t=0;b.a0=b.p.clone();b.a1=spot();for(let k=0;k<6&&b.a1.distanceTo(who)<16;k++)b.a1=spot();b.T=2.2+b.a0.distanceTo(b.a1)/8;b.h=7+R()*6;burst++}
       pitch=Math.max(0,Math.sin(time*2.2+b.ph))>.75?Math.abs(Math.sin(time*9+b.ph))*.9:0;if(Math.sin(time*.7+b.ph)>.6){b.a+=Math.sin(time+b.ph*3)*dt;b.p.x+=Math.sin(b.a)*dt*.22;b.p.z+=Math.cos(b.a)*dt*.22;b.p.y=H(b.p.x,b.p.z)}}
     else{b.t+=dt/b.T;const t=Math.min(1,b.t),e=t*t*(3-2*t),q=b.p.clone();b.p.lerpVectors(b.a0,b.a1,e);b.p.y+=Math.sin(Math.PI*Math.pow(t,.6))*b.h;const dx=b.p.x-q.x,dz=b.p.z-q.z;if(dx*dx+dz*dz>1e-7)b.a=Math.atan2(dx,dz);pitch=-(b.p.y-q.y)/dt*.07;flap=1;if(t>=1){b.fly=0;b.p.copy(b.a1)}}
     D.position.copy(b.p);D.rotation.set(pitch,b.a,0,'YXZ');D.updateMatrix();B.setMatrixAt(i,D.matrix);
     for(const s of[0,1]){const an=flap?Math.sin(time*34+b.ph)*.95+.2:-1.25;E.position.set(s?.04:-.04,.155,.0);E.rotation.set(0,0,s?an:-an,'YXZ');E.scale.set(s?1:-1,1,1);if(!flap){E.rotation.set(0,s?1.45:-1.45,s?-.25:.25);E.scale.multiplyScalar(.62)}E.updateMatrix();Wg.setMatrixAt(i*2+s,E.matrix.premultiply(D.matrix))}});
     B.instanceMatrix.needsUpdate=Wg.instanceMatrix.needsUpdate=true;return burst}}}

export function particles(){ // fumo volumetrico FBM, polvere, spruzzi d'acqua con rotazione e interpolazione continua
  const n=900,p=new Float32Array(n*3),c=new Float32Array(n*4),z=new Float32Array(n),rot=new Float32Array(n);
  const v=Array.from({length:n},()=>({l:0,L:1,v:V(),ty:'polvere',a:0,vr:0,s0:.2,s1:.9}));
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(p,3));
  g.setAttribute('col',new THREE.BufferAttribute(c,4));
  g.setAttribute('sz',new THREE.BufferAttribute(z,1));
  g.setAttribute('rot',new THREE.BufferAttribute(rot,1));

  const m=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{h:{value:800},uLight:{value:new THREE.Color(0.85,0.82,0.78)}},
    vertexShader:`
      attribute vec4 col; attribute float sz, rot;
      varying vec4 k; varying float vRot;
      uniform float h;
      void main(){
        k = col; vRot = rot;
        vec4 q = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * q;
        gl_PointSize = clamp(sz * h / max(.35, -q.z), 0., h * .28);
      }`,
    fragmentShader:`
      varying vec4 k; varying float vRot;
      uniform vec3 uLight;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y);
      }
      float fbm(vec2 p){
        float r=0., a=.5;
        for(int i=0;i<4;i++){ r+=a*vn(p); p=p*2.04+vec2(1.7,9.2); a*=.5; }
        return r;
      }
      void main(){
        if(k.a <= 0.002) discard;
        vec2 uv = gl_PointCoord - .5;
        float ca = cos(vRot), sa = sin(vRot);
        vec2 ruv = mat2(ca, -sa, sa, ca) * uv;
        float d = length(uv) * 2.;
        if(d > 1.) discard;
        float n = fbm(ruv * 4.2 + vec2(3.1, 1.7));
        // Bordi sfilacciati e soffici come vero fumo/polvere (zero pallini netti)
        float edge = smoothstep(1.0, 0.15, d + (n - .5) * .55);
        float alpha = k.a * edge * edge * (.55 + .45 * n);
        // Leggero shading dall'alto verso il basso sulla nuvoletta
        float shade = mix(.72, 1.12, clamp(.5 - uv.y + (n - .5) * .35, 0., 1.));
        gl_FragColor = vec4(k.rgb * uLight * shade, alpha);
      }`
  });

  const o=new THREE.Points(g,m);o.frustumCulled=false;let i=0;
  function spawnOne(q,vel,type){
    const e=v[i],k=i*3;
    p[k]=q.x+(Math.random()-.5)*.18; p[k+1]=q.y+.06+Math.random()*.08; p[k+2]=q.z+(Math.random()-.5)*.18;
    e.v.copy(vel); e.ty=type;
    e.L=type==='acqua'?(.38+Math.random()*.22):type==='fumo'?(.85+Math.random()*.65):(.95+Math.random()*.75);
    e.l=e.L;
    const w=type==='acqua'?[.65,.72,.78,.28]:type==='fumo'?[.58,.57,.55,.22]:[.44,.39,.31,.24];
    c.set(w,i*4); e.a=w[3];
    e.s0=type==='acqua'?.14:type==='fumo'?.32:.36;
    e.s1=type==='acqua'?.42:type==='fumo'?1.45:1.65;
    z[i]=e.s0;
    rot[i]=Math.random()*6.283;
    e.vr=(Math.random()-.5)*(type==='acqua'?3.0:1.6);
    i=(i+1)%n;
  }
  return{o,m,
    emit(q,vel,type,count=1,spreadVec=null){
      for(let s=0;s<count;s++){
        const pt=spreadVec?q.clone().addScaledVector(spreadVec,s/Math.max(1,count)):q;
        spawnOne(pt,vel,type);
      }
    },
    setLight(col){ m.uniforms.uLight.value.copy(col); },
    update(dt){
      for(let j=0;j<n;j++){
        const e=v[j];
        if(e.l<=0){ c[j*4+3]=0; continue; }
        e.l-=dt;
        const t=1-Math.max(0,e.l/e.L);
        const k=j*3;
        if(e.ty==='acqua'){
          e.v.y-=9.2*dt;
          e.v.multiplyScalar(Math.exp(-1.2*dt));
        }else{
          e.v.multiplyScalar(Math.exp(-2.6*dt));
          e.v.y+=.38*dt;
        }
        p[k]+=e.v.x*dt; p[k+1]+=e.v.y*dt; p[k+2]+=e.v.z*dt;
        rot[j]+=e.vr*dt;
        z[j]=e.s0+(e.s1-e.s0)*Math.pow(t,.7);
        // Fade-in morbido alla nascita + fade-out lungo alla dissolvenza
        const fadeIn=Math.min(1,t*5.5);
        const fadeOut=Math.pow(Math.max(0,1-t),1.6);
        c[j*4+3]=e.a*fadeIn*fadeOut;
      }
      for(const a of['position','col','sz','rot'])g.attributes[a].needsUpdate=true;
    }
  }
}

export function skids(){ // tracce di frenata persistenti
  const n=1400,p=new Float32Array(n*12),a=new Float32Array(n*4),g=new THREE.BufferGeometry(),I=[];for(let i=0;i<n;i++)I.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('al',new THREE.BufferAttribute(a,1));g.setIndex(I);
  const o=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-5,vertexShader:'attribute float al;varying float k;void main(){k=al;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float k;void main(){gl_FragColor=vec4(.02,.02,.022,k);}'}));o.frustumCulled=false;let i=0;const last={};
  return{o,add(id,q,dir,s){const w=V(-dir.z,0,dir.x).multiplyScalar(.075),L=last[id];if(!s){last[id]=null;return}const y=q.y+.03;if(!L){last[id]={q:q.clone(),s};return}if(L.q.distanceTo(q)<.18)return;const k=i*12;p.set([L.q.x-w.x,L.q.y+.03,L.q.z-w.z,L.q.x+w.x,L.q.y+.03,L.q.z+w.z,q.x-w.x,y,q.z-w.z,q.x+w.x,y,q.z+w.z],k);a.set([L.s,L.s,s,s],i*4);last[id]={q:q.clone(),s};i=(i+1)%n;g.attributes.position.needsUpdate=g.attributes.al.needsUpdate=true}}}
