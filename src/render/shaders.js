// Shader di post-processing. Tutti leggono la profondità della scena già resa: nessun secondo passaggio di geometria.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COMUNE = `
  varying vec2 vUv;
  uniform sampler2D tDepth;uniform vec2 uNF,uPassi;uniform mat4 uInvP;   // uPassi: quanti campioni prendere; uniform e non define, così cambiare qualità non ricompila nulla
  float linZ(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}            // distanza lungo l'asse ottico, metri
  float zAt(vec2 u){return linZ(textureLod(tDepth,u,0.).x);}
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}  // rumore a gradiente interlacciato
`;
const mk = (u, fs, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: COMUNE + fs, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const base = () => ({ tDepth: { value: null }, uNF: { value: new THREE.Vector2(.1, 950) }, uInvP: { value: new THREE.Matrix4() }, uPassi: { value: new THREE.Vector2(2, 4) } });

// ---- 06. GTAO. Costo ∝ fette × passi × 2 letture: a 0,5× con 2×4 sono 16 letture su 1/4 dei pixel.
export const aoMaterial = () => mk({ ...base(), uRes: { value: new THREE.Vector2() }, uFoc: { value: new THREE.Vector2() }, uRaggio: { value: .9 }, uForza: { value: 1.1 }, uT: { value: 0 } }, `
  uniform vec2 uRes,uFoc;uniform float uRaggio,uForza,uT;
  vec3 pos(vec2 u,float z){return vec3((u*2.-1.)*uFoc*z,-z);}
  vec3 P(vec2 u){return pos(u,zAt(u));}
  void main(){
    float d=textureLod(tDepth,vUv,0.).x,z=linZ(d);
    if(d>.99999||z>70.){gl_FragColor=vec4(1.,z,0.,1.);return;}
    vec2 px=1./uRes;vec3 c=pos(vUv,z);
    // normale dalla profondità, scegliendo per ogni asse il lato senza salto
    vec3 l=c-P(vUv-vec2(px.x,0.)),r=P(vUv+vec2(px.x,0.))-c,b=c-P(vUv-vec2(0.,px.y)),t=P(vUv+vec2(0.,px.y))-c;
    // sul profilo di un oggetto sottile entrambi i lati saltano: la normale non esiste e verrebbe una riga nera
    float sa=min(abs(l.z),abs(r.z)),sb=min(abs(b.z),abs(t.z)),fido=1.-smoothstep(.06,.14,max(sa,sb)/z);
    vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t)),v=normalize(-c);
    float rad=min(uRaggio/(z*uFoc.y*2.),.16),aspect=uRes.y/uRes.x,rot=ign(gl_FragCoord.xy),jit=ign(gl_FragCoord.yx+7.);
    float vis=0.;
    for(int s=0;s<int(uPassi.x);s++){
      float a=(float(s)+rot)*3.14159/uPassi.x;vec2 dir=vec2(cos(a),sin(a));vec3 D=vec3(dir,0.);
      vec3 ax=normalize(cross(D,v)),pn=n-ax*dot(n,ax);float pl=length(pn);vec3 T=normalize(D-v*dot(D,v));
      float g=sign(dot(pn,T))*acos(clamp(dot(pn,v)/max(pl,1e-4),-1.,1.));
      vec2 h=vec2(cos(g-1.5708),cos(g+1.5708));
      for(int k=0;k<int(uPassi.y);k++){
        float e=(float(k)+jit)/uPassi.y;vec2 o=dir*vec2(aspect,1.)*(e*e*rad+px.y*1.5);
        vec3 p=P(vUv-o)-c,q=P(vUv+o)-c;float lp=length(p),lq=length(q);
        h.x=max(h.x,mix(cos(g-1.5708),dot(p/lp,v),clamp(1.-lp*lp/(uRaggio*uRaggio),0.,1.)));
        h.y=max(h.y,mix(cos(g+1.5708),dot(q/lq,v),clamp(1.-lq*lq/(uRaggio*uRaggio),0.,1.)));
      }
      float h0=g+max(-acos(clamp(h.x,-1.,1.))-g,-1.5708),h1=g+min(acos(clamp(h.y,-1.,1.))-g,1.5708);
      vis+=pl*.25*(-cos(2.*h0-g)+cos(g)+2.*h0*sin(g)-cos(2.*h1-g)+cos(g)+2.*h1*sin(g));
    }
    vis=mix(1.,pow(clamp(vis/uPassi.x,0.,1.),uForza),fido);
    gl_FragColor=vec4(mix(vis,1.,smoothstep(45.,70.,z)),z,0.,1.);
  }`);

// Sfocatura 4×4 che rispetta i salti di profondità: cancella il rumore a periodo 4 del campionamento
export const aoBlurMaterial = () => mk({ ...base(), tIn: { value: null }, uPx: { value: new THREE.Vector2() } }, `
  uniform sampler2D tIn;uniform vec2 uPx;
  void main(){vec4 c=texture2D(tIn,vUv);float s=0.,w=0.;
    for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec4 q=texture2D(tIn,vUv+(vec2(x,y)-1.5)*uPx);float k=max(0.,1.-abs(q.y-c.y)/(.04*c.y+.05));s+=q.x*k;w+=k;}
    gl_FragColor=vec4(w>.01?s/w:c.x,c.y,0.,1.);}`);

// ---- 09. Nebbia volumetrica: 12 passi jitterati con la shadow map del sole; lampioni integrati in forma chiusa (nessun passo).
export const fogMaterial = () => mk({
  ...base(), uCamW: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, tShadow: { value: null }, uShM: { value: new THREE.Matrix4() }, uSh: { value: 0 },
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uDens: { value: .006 }, uY0: { value: 0 }, uH: { value: 9 }, uFos: { value: new THREE.Vector3() }, uMax: { value: 90 },
  uLamp: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uLampC: { value: new THREE.Color(1, .88, .72) }, uT: { value: 0 }
}, `
  uniform mat4 uCamW,uShM;uniform vec3 uCam,uSun,uSunC,uAmb,uLampC;uniform highp sampler2DShadow tShadow;
  uniform float uSh,uDens,uY0,uH,uMax,uT;uniform vec4 uLamp[8];uniform vec3 uFos;   // foschia di fondovalle: densità, quota del fondo, spessore
  float dens(vec3 p){float s=uDens*exp(-max(0.,p.y-uY0)/uH);if(uFos.x>0.){float b=sin(p.x*.021+uT*.05)*sin(p.z*.017-uT*.04)*.5+sin(p.x*.057-p.z*.049+uT*.07)*.25;s+=uFos.x*(1.+.75*b)*exp(-max(0.,p.y-uFos.y-b*3.)/uFos.z);}return s;}
  float lit(vec3 p){if(uSh<.5)return 1.;vec4 s=uShM*vec4(p,1.);vec3 c=s.xyz/s.w;if(any(lessThan(c,vec3(.01)))||any(greaterThan(c,vec3(.99))))return 1.;return texture(tShadow,vec3(c.xy,c.z-.0006));}
  void main(){
    float d=textureLod(tDepth,vUv,0.).x;
    vec4 vp=uInvP*vec4(vUv*2.-1.,d*2.-1.,1.);vec3 vw=vp.xyz/vp.w;float L=length(vw);vec3 rd=mat3(uCamW)*(vw/L);
    float far=d>.99999?uMax:min(L,uMax),ds=far/uPassi.y,j=ign(gl_FragCoord.xy+mod(uT*60.,8.)*5.588);
    float mu=dot(rd,uSun),g=.62,ph=(1.-g*g)/(12.566*pow(1.+g*g-2.*g*mu,1.5));   // Henyey-Greenstein: fasci visibili controluce
    vec3 S=vec3(0.);float T=1.;
    for(int i=0;i<int(uPassi.y);i++){vec3 p=uCam+rd*(float(i)+j)*ds;float s=dens(p),e=exp(-s*ds);S+=T*(1.-e)*(uSunC*ph*lit(p)+uAmb);T*=e;}
    for(int i=0;i<8;i++){vec4 l=uLamp[i];if(l.w<=0.)continue;vec3 q=l.xyz-uCam;float b=dot(q,rd),h=sqrt(max(dot(q,q)-b*b,.02));
      S+=uLampC*l.w*dens(l.xyz)*(atan((far-b)/h)+atan(b/h))/h*.08*exp(-max(b,0.)*uDens);}
    gl_FragColor=vec4(S,T);
  }`);

// ---- Composizione: scena × AO, poi nebbia. L'ingrandimento delle mappe ridotte pesa i 4 vicini per profondità.
export const compositeMaterial = () => mk({ ...base(), tScene: { value: null }, tAO: { value: null }, tFog: { value: null }, uAO: { value: 0 }, uFog: { value: 0 }, uPxA: { value: new THREE.Vector2() }, uPxF: { value: new THREE.Vector2() }, uVista: { value: 0 } }, `
  uniform sampler2D tScene,tAO,tFog;uniform float uAO,uFog,uVista;uniform vec2 uPxA,uPxF;
  void main(){
    vec3 c=texture2D(tScene,vUv).rgb;
    // rete di sicurezza: un solo NaN nel buffer HDR diventerebbe uno schermo nero dopo il bloom
    if(!(c.r>=0.&&c.g>=0.&&c.b>=0.))c=vec3(0.);c=min(c,vec3(120.));
    float z=zAt(vUv);
    if(uAO>0.){float s=0.,w=0.;for(int i=0;i<4;i++){vec4 q=texture2D(tAO,vUv+(vec2(i&1,i>>1)-.5)*uPxA);float k=1./(.02+abs(q.y-z)/z);s+=q.x*k;w+=k;}
      float ao=s/w,lum=dot(c,vec3(.21,.72,.07));ao=mix(ao,1.,smoothstep(.9,2.6,lum)*.7);   // la luce diretta e le sorgenti non vanno annerite
      if(uVista>.5){gl_FragColor=vec4(vec3(ao),1.);return;}
      c*=mix(vec3(1.),ao+(1.-ao)*ao*vec3(.22,.15,.08),uAO);}
    if(uFog>0.){vec4 s=vec4(0.);for(int i=0;i<4;i++)s+=texture2D(tFog,vUv+(vec2(i&1,i>>1)-.5)*uPxF*1.6);s*=.25;c=mix(c,c*s.a+s.rgb,uFog);}
    gl_FragColor=vec4(c,1.);
  }`);

// ---- 10. Velocità degli oggetti (solo mezzo del giocatore: 5-6 draw call). xy = spostamento in uv, z = marcatore, w = distanza
export const velocityMaterial = () => new THREE.ShaderMaterial({
  uniforms: { tDepth: { value: null }, uNF: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2() }, uPrev: { value: new THREE.Matrix4() } },
  vertexShader: 'uniform mat4 uPrev;varying vec4 vA,vB;varying float vZ;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vZ=-m.z;vA=projectionMatrix*m;vB=uPrev*vec4(position,1.);gl_Position=vA;}',
  fragmentShader: `varying vec4 vA,vB;varying float vZ;uniform sampler2D tDepth;uniform vec2 uNF,uRes;
    void main(){float d=textureLod(tDepth,gl_FragCoord.xy/uRes,0.).x,z=uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));if(vZ>z*1.02+.04)discard;
    gl_FragColor=vec4((vA.xy/vA.w-vB.xy/vB.w)*.5,1.,vZ);}`,
  side: THREE.DoubleSide, toneMapped: false, blending: THREE.NoBlending
});
export const motionMaterial = () => mk({ ...base(), tIn: { value: null }, tVel: { value: null }, uRe: { value: new THREE.Matrix4() }, uOtt: { value: .5 }, uMaxPx: { value: .035 }, uVista: { value: 0 }, uAsp: { value: 1.7 } }, `
  uniform sampler2D tIn,tVel;uniform float uOtt,uMaxPx,uVista,uAsp;uniform mat4 uRe;
  float ogg(vec2 u){return textureLod(tVel,u,0.).z;}
  float bordo(vec2 u){vec2 e=(u-.5)*2.;float r=min(1.,dot(e,e)/1.7);return r*(.35+.65*r);}   // cresce dal punto di fuga ai margini con una curva sola, senza soglie: non c'è un confine da vedere
  vec2 vel(vec2 u,out float obj){vec4 q=textureLod(tVel,u,0.);obj=q.z;if(q.z>.5)return q.xy;float w=bordo(u);
    float d=textureLod(tDepth,u,0.).x;vec4 p=uRe*vec4(u*2.-1.,d*2.-1.,1.);return (u-(p.xy/p.w*.5+.5))*w;}      // fondo statico: riproiezione della camera
  void main(){
    float o;vec2 v=vel(vUv,o)*uOtt;float l=length(v*vec2(uAsp,1.));v/=1.+l/max(uMaxPx,1e-6);l/=1.+l/max(uMaxPx,1e-6);
    if(uVista>.5){gl_FragColor=vec4(v*20.+.5,o,1.);return;}
    vec3 c=texture2D(tIn,vUv).rgb;if(l<.0004){gl_FragColor=vec4(c,1.);return;}
    float j=ign(gl_FragCoord.xy)-.5,w=1.;
    for(int i=0;i<int(uPassi.x);i++){float t=(float(i)+.5+j)/uPassi.x-.5;vec2 u=clamp(vUv+v*t,.001,.999);
      float k=1.-smoothstep(.2,.9,abs(ogg(u)-o));                       // la carrozzeria nitida non sbava sul fondo e viceversa
      c+=min(texture2D(tIn,u).rgb,vec3(24.))*k;w+=k;}
    gl_FragColor=vec4(c/w,1.);
  }`);

// ---- Uscita: antialiasing FXAA, aberrazione ai bordi, vignettatura, resa dashcam (dopo il tone mapping)
export const finishMaterial = () => mk({ ...base(), tIn: { value: null }, uPx: { value: new THREE.Vector2() }, uTime: { value: 0 }, uAsp: { value: 1 }, uSpeed: { value: 0 }, uDash: { value: 0 }, uAA: { value: 1 } }, `
  uniform sampler2D tIn;uniform vec2 uPx;uniform float uTime,uAsp,uSpeed,uDash,uAA;
  float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
  vec3 fxaa(vec2 u){vec3 m=texture2D(tIn,u).rgb;if(uAA<.5)return m;
    float a=L(texture2D(tIn,u+vec2(-1.,-1.)*uPx).rgb),b=L(texture2D(tIn,u+vec2(1.,-1.)*uPx).rgb),c=L(texture2D(tIn,u+vec2(-1.,1.)*uPx).rgb),d=L(texture2D(tIn,u+vec2(1.,1.)*uPx).rgb),e=L(m);
    float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.03,hi*.09))return m;
    vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03125,.0078);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-8.,8.)*uPx;
    vec3 A=.5*(texture2D(tIn,u+g*(1./3.-.5)).rgb+texture2D(tIn,u+g*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(tIn,u-g*.5).rgb+texture2D(tIn,u+g*.5).rgb);float k=L(B);return k<lo||k>hi?A:B;}
  void main(){
    vec2 u=vUv;if(uDash>.5){vec2 q=(u-.5)*vec2(uAsp,1.);float r=dot(q,q)/(.25*(uAsp*uAsp+1.));u=.5+(u-.5)*(.82+.18*r);}
    vec2 dir=u-.5;float ca=(uDash*.0012)*smoothstep(.25,.78,length(dir));vec3 c=fxaa(u);
    if(ca>.00005){c.r=texture2D(tIn,u+dir*ca).r;c.b=texture2D(tIn,u-dir*ca).b;}
    if(uSpeed>.01){                                                          // oltre i 200 all'ora: ai margini l'immagine si stira dal punto di fuga e i colori si separano appena; il centro, dove si guida, resta nitido
      float r=smoothstep(.22,.72,length(dir*vec2(1.,.82))),k=uSpeed*r;if(k>.003){float j=ign(gl_FragCoord.xy);vec3 s=vec3(0.),q=s;for(int i=0;i<7;i++){float t=(float(i)+j)/7.;vec3 h=vec3(.8+.4*t,1.,1.2-.4*t);s+=texture2D(tIn,u-dir*t*.085*k).rgb*h;q+=h;}c=mix(c,s/q,min(1.,k*3.));}}
    c*=1.-dot(dir,dir)*mix(.16+.34*uSpeed,.65,uDash);
    if(uDash>.5)c+=(fract(sin(dot(floor(vUv*vec2(uAsp,1.)*640.)+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;
    c+=(ign(gl_FragCoord.xy)-.5)/255.;                                        // dithering: niente bande nel cielo
    gl_FragColor=vec4(clamp(c,0.,1.),1.);
  }`);
