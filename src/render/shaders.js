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

// ---- Uscita: antialiasing FXAA, aberrazione ai bordi, vignettatura, resa dashcam e filtri globali (dopo il tone mapping)
export const finishMaterial = () => mk({ ...base(), tIn: { value: null }, uPx: { value: new THREE.Vector2() }, uTime: { value: 0 }, uAsp: { value: 1 }, uSpeed: { value: 0 }, uDash: { value: 0 }, uAA: { value: 1 }, uFiltro: { value: 0 } }, `
  uniform sampler2D tIn;uniform vec2 uPx;uniform float uTime,uAsp,uSpeed,uDash,uAA,uFiltro;
  float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
  // Kuwahara 4 quadranti compatto (2x2 per quadrante): trasforma le texture in campiture vettoriali lisce preservando gli spigoli (stile Rotoshop)
  vec3 kuwahara4(vec2 u,vec2 px){
    vec3 best=texture2D(tIn,u).rgb;float minV=1e9;
    for(int q=0;q<4;q++){
      vec2 o=vec2(q==1||q==3?1.:-1.,q>=2?1.:-1.);
      vec3 m=vec3(0.),m2=vec3(0.);
      for(int y=0;y<2;y++)for(int x=0;x<2;x++){
        vec3 s=texture2D(tIn,clamp(u+vec2(float(x)*o.x,float(y)*o.y)*px*1.35,vec2(.001),vec2(.999))).rgb;
        m+=s;m2+=s*s;
      }
      m*=.25;vec3 v=max(vec3(0.),m2*.25-m*m);float vv=v.r+v.g+v.b;
      if(vv<minV){minV=vv;best=m;}
    }
    return best;
  }
  vec3 fxaa(vec2 u){vec3 m=texture2D(tIn,u).rgb;if(uAA<.5)return m;
    float nw=L(texture2D(tIn,u+vec2(-1.,-1.)*uPx).rgb),ne=L(texture2D(tIn,u+vec2(1.,-1.)*uPx).rgb),sw=L(texture2D(tIn,u+vec2(-1.,1.)*uPx).rgb),se=L(texture2D(tIn,u+vec2(1.,1.)*uPx).rgb);
    float n=L(texture2D(tIn,u+vec2(0.,-1.)*uPx).rgb),s=L(texture2D(tIn,u+vec2(0.,1.)*uPx).rgb),w=L(texture2D(tIn,u+vec2(-1.,0.)*uPx).rgb),e_=L(texture2D(tIn,u+vec2(1.,0.)*uPx).rgb),e=L(m);
    float lo=min(e,min(min(n,s),min(w,e_))),hi=max(e,max(max(n,s),max(w,e_)));
    float rng=hi-lo;if(rng<max(.018,hi*.06))return m;
    // Subpixel anti-aliasing per dettagli sottili (ringhiere, cavi, insegne)
    float lAvg=(2.*(n+s+w+e_)+nw+ne+sw+se)/12.;
    float sub=smoothstep(0.,1.,clamp(abs(lAvg-e)/rng,0.,1.));sub=sub*sub*.65;
    vec2 g=vec2(-((nw+ne)-(sw+se))-(n-s)*2.,((nw+sw)-(ne+se))+(w-e_)*2.);
    float r=max((nw+ne+sw+se+n+s+w+e_)*.015625,.006);
    g=clamp(g/(min(abs(g.x),abs(g.y))+r),-8.,8.)*uPx;
    vec3 A=.5*(texture2D(tIn,u+g*(1./3.-.5)).rgb+texture2D(tIn,u+g*(2./3.-.5)).rgb);
    vec3 B=A*.5+.25*(texture2D(tIn,u-g*.5).rgb+texture2D(tIn,u+g*.5).rgb);
    float lo8=min(lo,min(min(nw,ne),min(sw,se))),hi8=max(hi,max(max(nw,ne),max(sw,se))),k=L(B);
    vec3 outC=(k<lo8||k>hi8)?A:B;
    vec3 blurC=.25*(texture2D(tIn,u+vec2(0.,-1.)*uPx).rgb+texture2D(tIn,u+vec2(0.,1.)*uPx).rgb+texture2D(tIn,u+vec2(-1.,0.)*uPx).rgb+texture2D(tIn,u+vec2(1.,0.)*uPx).rgb);
    return mix(outC,blurC,sub*.45);
  }
  void main(){
    vec2 u=vUv;
    bool isCine=(uFiltro>1.5&&uFiltro<2.5);
    if(uDash>.5){vec2 q=(u-.5)*vec2(uAsp,1.);float r=dot(q,q)/(.25*(uAsp*uAsp+1.));u=.5+(u-.5)*(.82+.18*r);}
    else if(isCine){
      // Curvatura ottica Panavision C-Series Anamorphic (sottile 1.8% ai bordi, centro 100% nitido)
      vec2 q=(u-.5)*vec2(uAsp,1.);float r2=dot(q,q)/(.25*(uAsp*uAsp+1.));
      u=.5+(u-.5)*(1.-.018*r2);
    }
    vec2 dir=u-.5;float ca=(uDash*.0012+(isCine?.0014:0.))*smoothstep(.28,.80,length(dir));vec3 c=fxaa(u);
    // Lens glare anamorfico controllato solo sui veri punti luce HDR
    {vec3 gl=vec3(0.);for(int i=-2;i<=2;i++){if(i==0)continue;float fi=float(i),w=1./(abs(fi)+.7);vec3 s=texture2D(tIn,clamp(u+vec2(fi*uPx.x*6.5,0.),vec2(.001),vec2(.999))).rgb;float hi=smoothstep(.91,1.0,L(s));gl+=s*hi*w;}c+=gl*vec3(.92,.96,1.06)*.024;}
    if(ca>.00005){c.r=texture2D(tIn,u+dir*ca).r;c.b=texture2D(tIn,u-dir*ca).b;}
    if(uSpeed>.01){                                                          // oltre i 200 all'ora: ai margini l'immagine si stira dal punto di fuga e i colori si separano appena; il centro, dove si guida, resta nitido
      float r=smoothstep(.22,.72,length(dir*vec2(1.,.82))),k=uSpeed*r;if(k>.003){float j=ign(gl_FragCoord.xy);vec3 s=vec3(0.),q=s;for(int i=0;i<7;i++){float t=(float(i)+j)/7.;vec3 h=vec3(.8+.4*t,1.,1.2-.4*t);s+=texture2D(tIn,u-dir*t*.085*k).rgb*h;q+=h;}c=mix(c,s/q,min(1.,k*3.));}}
    c*=1.-dot(dir,dir)*mix(.16+.34*uSpeed,.65,uDash);
    if(uFiltro>.5){                                                          // pellicole: 1 = Minecraft (voxel), 2 = Cinematic, 3 = B/N anni '50, 4 = Contrastato
      if(uFiltro<1.5){
        // Stile Minecraft: blocchetti fini e nitidi (zero puntini Bayer), palette vivace e soleggiata, spigoli leggermente scolpiti
        vec2 gr=vec2(560.,floor(560./max(uAsp,.5)));
        vec2 pu=(floor(u*gr)+.5)/gr;
        c=texture2D(tIn,pu).rgb;
        vec2 stepU=1./gr;
        float lx=L(texture2D(tIn,pu+vec2(stepU.x,0.)).rgb)-L(texture2D(tIn,pu-vec2(stepU.x,0.)).rgb);
        float ly=L(texture2D(tIn,pu+vec2(0.,stepU.y)).rgb)-L(texture2D(tIn,pu-vec2(0.,stepU.y)).rgb);
        float edge=smoothstep(.12,.30,length(vec2(lx,ly)));
        c=floor(c*20.+.5)/20.;
        float l=L(c);
        c=mix(vec3(l),c,1.22);
        c*=mix(vec3(.96,.99,1.05),vec3(1.04,1.02,.96),smoothstep(.2,.8,l));
        c*=1.-edge*.14;
      }else if(uFiltro<2.5){
        // Cinematic Panavision 2.39:1 (stile Tarantino / Kodak 5219 500T): streak anamorfico caldo, contrasto pellicola, vignettatura ovale, micro-grana 35mm e letterbox Scope 2.39:1
        vec3 anam=vec3(0.);
        for(int i=-4;i<=4;i++){if(i==0)continue;float fi=float(i),w=1./(abs(fi)*.85+.8);vec3 s=texture2D(tIn,clamp(u+vec2(fi*uPx.x*11.,0.),vec2(.001),vec2(.999))).rgb;float hi=smoothstep(.86,1.0,L(s));anam+=s*hi*w;}
        c+=anam*vec3(1.08,.96,.82)*.022;
        float l=L(c);
        c=smoothstep(-.025,1.02,c);
        c=mix(vec3(l),c,1.10);
        c*=mix(vec3(.90,.99,1.06),vec3(1.11,1.02,.88),smoothstep(.16,.84,l));
        // Vignettatura ovale anamorfica (più stretta in orizzontale come una lente 2x)
        c*=1.-dot(dir*vec2(1.08,.85),dir*vec2(1.08,.85))*.28;
        c+=(ign(gl_FragCoord.xy+fract(uTime)*53.)-.5)*.015;
        // Letterbox Panavision Anamorphic 2.39:1 (ridotto su smartphone portrait per mantenere giocabilità)
        float bar=uAsp>1.25?max(0.,(1.-uAsp/2.39)*.5):.055;
        float mask=smoothstep(bar-uPx.y,bar+uPx.y,vUv.y)*smoothstep(bar-uPx.y,bar+uPx.y,1.-vUv.y);
        c*=mask;
      }else if(uFiltro<3.5){
        // B/N Noir (Limbo + Sin City): neri d'inchiostro profondi ma leggibili di notte, contrasto cinematografico senza bruciature, foschia in profondità, grana fine 35mm
        float l=dot(c,vec3(.28,.58,.14));
        float noir=smoothstep(.02,.94,pow(max(l,0.),1.02));
        noir=clamp(noir+smoothstep(.74,1.0,l)*.12,0.,1.);
        float zc=zAt(u);
        float mist=smoothstep(18.,175.,zc)*step(zc,920.);
        float g=mix(noir,mix(.40,.86,smoothstep(.08,.75,l)),mist*.48);
        c=vec3(g)*mix(vec3(.95,.98,1.02),vec3(1.03,1.01,.98),smoothstep(.2,.85,g));
        c*=1.-smoothstep(.18,.95,length(dir*vec2(1.,1.12)))*.52;
        c+=(ign(gl_FragCoord.xy+fract(uTime)*71.)-.5)*.022;
      }else if(uFiltro<4.5){
        // Contrastato: curva S incisiva, colori vivi e ombre scolpite
        c=smoothstep(.05,.94,c);
        float l=L(c);
        c=mix(vec3(l),c,1.30);
      }else{
        // Rotoscopia / Anime drammatico (Ghost in the Shell 1995 — sfondi dipinti a mano + cel-shading drammatico, anti-aliased e 100% stabile)
        vec3 k=kuwahara4(u,uPx*.62);
        // Parte da c (già passato da FXAA) così insegne, ringhiere e spigoli sono lisci e puliti
        vec3 baseC=mix(c,k,.42);
        float lk=max(L(baseC),1e-4);
        // 1) Ombreggiature realistiche e drammatiche (curva S profonda + bande morbide da cel/fumetto senza scalettatura)
        float dr=smoothstep(.02,.96,pow(lk,1.06));
        float bN=7.,bF=dr*bN;
        float bQ=(floor(bF)+smoothstep(.15,.85,fract(bF)))/bN;
        float lFin=mix(dr,bQ,.40);
        vec3 col=baseC*(lFin/lk);
        // Palette cinematografica Ghost in the Shell '95: ombre verde-petrolio/blu-acciaio, alte luci calde ambra/oro
        col=mix(vec3(lFin),col,.93);
        vec3 shTint=vec3(.76,.87,.91);
        vec3 hiTint=vec3(1.10,1.02,.88);
        col*=mix(shTint,hiTint,smoothstep(.14,.82,lFin));
        col=pow(max(col,0.),vec3(1.04));
        // 2) Prospettiva atmosferica (stacca i primi piani scuri dagli edifici lontani)
        float zc=zAt(u);
        float fogD=smoothstep(28.,220.,zc)*step(zc,900.);
        col=mix(col,mix(vec3(.58,.67,.70),vec3(.78,.75,.66),smoothstep(.45,.85,lFin)),fogD*.24);
        // 3) Contorni a china anti-aliased con Sobel 3x3 su log(z): solo sagome vere, ZERO aliasing su ringhiere e insegne
        vec2 st=uPx*.95;
        float lTL=log(max(zAt(u+vec2(-st.x,-st.y)),.5)),lT=log(max(zAt(u+vec2(0.,-st.y)),.5)),lTR=log(max(zAt(u+vec2(st.x,-st.y)),.5));
        float lL =log(max(zAt(u+vec2(-st.x,0.)),.5)),                                         lR =log(max(zAt(u+vec2(st.x,0.)),.5));
        float lBL=log(max(zAt(u+vec2(-st.x, st.y)),.5)),lB=log(max(zAt(u+vec2(0., st.y)),.5)),lBR=log(max(zAt(u+vec2(st.x, st.y)),.5));
        float gx=(lTR+2.*lR+lBR)-(lTL+2.*lL+lBL),gy=(lBL+2.*lB+lBR)-(lTL+2.*lT+lTR);
        float gZ=length(vec2(gx,gy))*.25;
        float fadeD=1.-smoothstep(32.,145.,zc);
        float ink=smoothstep(.14,.42,gZ)*fadeD;
        c=mix(col,vec3(.05,.07,.09),ink*.52);
        // Vignettatura drammatica leggera da pellicola 35mm
        c*=1.-dot(dir,dir)*.22;
      }
    }
    if(uDash>.5)c+=(fract(sin(dot(floor(vUv*vec2(uAsp,1.)*640.)+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;
    c+=(ign(gl_FragCoord.xy)-.5)/255.;                                        // dithering: niente bande nel cielo
    gl_FragColor=vec4(clamp(c,0.,1.),1.);
  }`);
