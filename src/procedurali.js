// Texture procedurali calcolate dalla scheda video una volta sola, all'avvio: nessun file da scaricare, nel gioco costano quanto una texture qualsiasi.
// Ogni materiale è descritto IN METRI (scala 1:1): conci alti 30 cm, sampietrini da 12 cm, coppi al passo di 20 cm.
// A = colore (sRGB) + ruvidità nell'alfa · N = normale xy + altezza in B.
import * as THREE from 'three';

/** lato reale della piastrella, in metri: gli shader dividono le coordinate del mondo per questo valore */
export const LATO = { stone: 3, basoli: 2.4, asphalt: 3, earth: 2.5, erba: 1.5, plaster: 3, coppi: 2, wood: 1, pep: 1.2, lastre: 3.2 };
// Materiali a filari: la piastrella è un mazzo di carte. Gli shader pescano a caso, per ogni filare e ogni tratto, quale filare e quale tratto mostrare
// (textures.js → PESCA), quindi sulla parete vera la stessa sequenza non torna. r = filari per piastrella, t = tratti separabili lungo il filare.
export const FILARI = { stone: { r: 10, t: 2 }, basoli: { r: 20, t: 4 }, coppi: { r: 6, t: 2 }, lastre: { r: 8, t: 1 }, wood: { r: 8, t: 1 } };
const TIPI = Object.keys(LATO);
// rilievo in metri fra il punto più basso e il più alto: le normali hanno la pendenza vera
const ALTEZZA = { stone: .035, basoli: .016, asphalt: .005, earth: .03, erba: .05, plaster: .006, coppi: .075, wood: .012, pep: .008, lastre: .007 };

const FRAG = `precision highp float;precision highp int;
in vec2 vUv;out vec4 o;uniform int N;uniform float L;
uint hs(uint h){h^=h>>16;h*=0x45d9f3bu;h^=h>>16;h*=0x45d9f3bu;h^=h>>16;return h;}
float R(int x,int y,int s){return float(hs(uint(x)*73856093u^uint(y)*19349663u^uint(s)*83492791u)&0xffffffu)/16777215.;}
int md(int a,int n){a%=n;return a<0?a+n:a;}
float vn(vec2 u,int p,int s){vec2 x=u*float(p),f=fract(x);ivec2 i=ivec2(floor(x));f=f*f*f*(f*(f*6.-15.)+10.);
 int a=md(i.x,p),b=md(i.x+1,p),c=md(i.y,p),d=md(i.y+1,p);return mix(mix(R(a,c,s),R(b,c,s),f.x),mix(R(a,d,s),R(b,d,s),f.x),f.y);}
float fb(vec2 u,int p,int n,int s){float r=0.,a=.5,t=0.;for(int i=0;i<n;i++){r+=a*vn(u,p<<i,s+i);t+=a;a*=.5;}return r/t;}
// grani: distanza dal più vicino (in celle), dal secondo, identità
vec3 gr(vec2 u,int p,int s){vec2 x=u*float(p);ivec2 i=ivec2(floor(x));vec2 f=fract(x);float a=9.,b=9.,id=0.;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++){int q=md(i.x+j,p),w=md(i.y+k,p);vec2 g=vec2(float(j)+R(q,w,s),float(k)+R(q,w,s+1))-f;float d=dot(g,g);if(d<a){b=a;a=d;id=R(q,w,s+2);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
// filari di elementi irregolari: n per filare, r filari; x = distanza dal bordo in metri, y = identità, zw = posizione dal centro in metri
float tg(int k,int n,int i,int s,float j){return (float(k)+(R(md(k,n),i,s)-.5)*j)/float(n);}
vec4 filari(vec2 u,int n,int r,float jx,float jy,float tondo,int s){
 float y=fract(u.y);int i=int(floor(y*float(r)));if(y<tg(i,r,991,s,jy))i--;else if(y>=tg(i+1,r,991,s,jy))i++;float y0=tg(i,r,991,s,jy),y1=tg(i+1,r,991,s,jy);int ii=md(i,r);
 float x=fract(u.x+R(ii,77,s));int k=int(floor(x*float(n)));if(x<tg(k,n,ii,s,jx))k--;else if(x>=tg(k+1,n,ii,s,jx))k++;float x0=tg(k,n,ii,s,jx),x1=tg(k+1,n,ii,s,jx);
 vec2 c=vec2(x-(x0+x1)*.5,y-(y0+y1)*.5)*L,m=vec2(x1-x0,y1-y0)*.5*L,q=abs(c)-m+tondo;float e=-(length(max(q,0.))+min(max(q.x,q.y),0.)-tondo);return vec4(e,R(md(k,n),ii,s+5),c);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}

// come filari, ma con filari alti uguali e giunti fermi ogni n/t elementi: lì il tratto si può tagliare e accostare a un altro qualsiasi
vec4 filariT(vec2 u,int n,int r,int t,float jx,float tondo,int s){
 float y=fract(u.y)*float(r);int i=int(floor(y));float x=fract(u.x);int g=n/t,k=int(floor(x*float(n)));
 #define TG(q) ((float(q)+(md(q,g)==0?0.:(R(md(q,n),i,s)-.5)*jx))/float(n))
 if(x<TG(k))k--;else if(x>=TG(k+1))k++;float x0=TG(k),x1=TG(k+1);
 vec2 c=vec2(x-(x0+x1)*.5,(y-float(i)-.5)/float(r))*L,m=vec2(x1-x0,1./float(r))*.5*L,q=abs(c)-m+tondo;float e=-(length(max(q,0.))+min(max(q.x,q.y),0.)-tondo);return vec4(e,R(md(k,n),i,s+5),c);}
float bordo(vec2 u,float r,float t){vec2 f=abs(fract(u*vec2(t,r))-.5);return ss(.5,.42,max(f.x*1.,f.y));} // 0 sui tagli: lì niente ondulazioni

// h = altezza 0..1, c = colore sRGB, r = ruvidità
float ident;
void mat(vec2 u,out float h,out vec3 c,out float r){ident=.5;
#if M==0
 // muro in conci di peperino: corsi di circa 30 cm, conci di 40-65, facce sbozzate, malta di calce a filo
  vec2 w=(vec2(fb(u,14,3,1),fb(u,14,3,7))-.5)*bordo(u,10.,2.);vec4 b=filariT(u+w*.008,6,10,2,.62,.022,11);ident=b.y;
  float g=fb(u,18,5,21),gf=fb(u,112,3,31),e=b.x+(gf-.5)*.016+(g-.5)*.008,m=ss(.004,.017,e);
  vec3 cl=gr(u,188,41),cg=gr(u,65,47);float scuro=step(.80,cl.z)*ss(.42,.24,cl.x),chiaro=step(cl.z,.13)*ss(.40,.22,cl.x),foro=step(.86,cg.z)*ss(.36,.16,cg.x);
  float bom=ss(0.,.07,b.x);float sb=fb(u+b.y,26,3,51);
  h=mix(.30+gf*.10,.42+bom*.16+b.y*.10+(g-.5)*.34+(sb-.5)*.30+(gf-.5)*.12-foro*.26-scuro*.05,m);
  float v=.425+(b.y-.5)*.085+(g-.5)*.17+(gf-.5)*.12+(sb-.5)*.10-scuro*.13+chiaro*.12-foro*.16;
  vec3 pt=mix(vec3(1.045,1.,.92),vec3(1.01,1.,.965),fract(b.y*7.3));pt=mix(pt,vec3(1.09,.99,.85),step(.90,fract(b.y*13.7))*.55);
  float mv=.50+(gf-.5)*.22+(g-.5)*.10;float lic=0.;
  c=mix(vec3(mv*1.05,mv*.99,mv*.88),v*pt,m);c=mix(c,vec3(.50,.50,.41),lic*.30);r=mix(.97,.90-scuro*.05,m);
#elif M==1
 // sampietrini neri: cubetti di basalto da circa 12 cm, teste bombate e lucidate dal passaggio, fughe scure
  vec2 w=(vec2(fb(u,30,2,3),fb(u,30,2,9))-.5)*bordo(u,20.,4.);vec4 b=filariT(u+w*.006,20,20,4,.30,.030,17);ident=b.y;
  float g=fb(u,24,4,23),gf=fb(u,170,2,33),e=b.x+(gf-.5)*.006,m=ss(.004,.013,e),q=dot(b.zw,b.zw)/.0050;
  vec3 gn=gr(u,230,43);float cr=step(.90,gn.z)*ss(.45,.2,gn.x);
  float cima=clamp(1.-q*.55,0.,1.);float incl=dot(b.zw,vec2(fract(b.y*9.1)-.5,fract(b.y*23.7)-.5))*5.;
  h=mix(.10+gf*.10,.42+cima*.30+(fract(b.y*5.3)-.5)*.16+incl+(g-.5)*.10+(gf-.5)*.05,m);
  float v=.155+(b.y-.5)*.075+(g-.5)*.05+(gf-.5)*.05+cr*.05;vec3 tb=mix(vec3(.98,1.,1.05),vec3(1.05,1.,.95),fract(b.y*3.7));
  c=mix(vec3(.150,.138,.118)*(.8+.5*gf),v*tb,m);r=mix(.95,.40-.14*cima+(g-.5)*.22+(gf-.5)*.10,m);
#elif M==2
 // asfalto: graniglia da 6-12 mm affiorante nel bitume invecchiato
  vec3 a=gr(u,270,53),d=gr(u,430,57);float g=fb(u,30,4,59),gf=fb(u,120,3,63);float s=ss(.52,.22,a.x),s2=ss(.5,.25,d.x)*(1.-s),cr=0.;
  h=.35+s*(.25+.25*a.z)+s2*.16+(gf-.5)*.25-cr*.5;
  float v=.258+(g-.5)*.055+(gf-.5)*.05+s*(a.z-.42)*.20+s2*(d.z-.5)*.10-cr*.11;c=v*vec3(1.012,1.,.985);r=.90-s*.08+(g-.5)*.08;
#elif M==3
 // terra battuta con ghiaia minuta
  vec3 a=gr(u,64,73),d=gr(u,170,79);float g=fb(u,22,5,83),gf=fb(u,110,3,89);float s=step(.72,a.z)*ss(.44,.26,a.x),s2=step(.45,d.z)*ss(.46,.25,d.x);
  h=.30+(g-.5)*.5+s*.34+s2*.14+(gf-.5)*.16;float v=.385+(g-.5)*.14+(gf-.5)*.14;c=mix(v*vec3(1.13,.97,.76),vec3(.52,.49,.43)*(.72+.5*fract(a.z*9.)),s);c=mix(c,vec3(.47,.43,.36)*(.7+.6*d.z),s2*.55);r=.96;
#elif M==4
 // erba: ciuffi di fili orientati a caso, terra fra i ciuffi
  float t=0.,k=0.,sc=0.;for(int i=0;i<4;i++){vec3 a=gr(u+vec2(vn(u,9,97+i),vn(u,9,103+i))*.02,34+i*9,107+i*5);float an=a.z*6.283;vec2 p=u*L;vec2 dr=vec2(cos(an),sin(an));
   float fl=vn(vec2(dot(u,vec2(1.)),dot(u,vec2(1.,-1.))),170+i*30,131+i);float f=ss(.62,.05,a.x)*(.45+.55*fl);if(f>t){t=f;k=a.z;sc=fl;}}
  float g=fb(u,24,3,137),gf=fb(u,150,2,139);h=.12+t*.75+(gf-.5)*.2;float v=.24+t*.24+(gf-.5)*.14+(sc-.5)*.12;
  c=mix(vec3(.30,.27,.19),mix(vec3(.80,1.,.42),vec3(1.12,1.04,.60),ss(.55,.95,k)*.8)*v*1.12,ss(.10,.34,t));r=.93;
#elif M==5
 // intonaco a calce tirato a mano: ondulazioni larghe, sabbia fine, capillari
  float g=fb(u,24,4,149),f=fb(u,210,2,151),b=fb(vec2(u.x+vn(u,12,157)*.05,u.y*1.),40,3,163),cr=0.,cad=0.;h=.55+(g-.5)*.55+(b-.5)*.30+(f-.5)*.16-cr*.25-cad*.08;
  float v=.825+(g-.5)*.10+(b-.5)*.045+(f-.5)*.045-cr*.13-cad*.03;c=v*vec3(1.,.992,.975);r=.93-(b-.5)*.06;
#elif M==6
 // tetto in coppi: passo 20 cm, 33 cm a vista; coppo sopra, canale sotto
  vec2 x=vec2(u.x*10.,u.y*6.);float y0=fract(x.y);int j=int(floor(x.y)),i=int(floor(x.x));float fx=fract(x.x);float id=R(md(i,10),md(j,6),191),id2=R(md(i,10),md(j,6),193);ident=id;
  float mz=.33-.035*y0,t=(fx-.5+(id-.5)*.05)/mz;float cop=1.-ss(.97,1.02,abs(t)),up=sqrt(max(0.,1.-t*t));float cn=min(fx,1.-fx)/(.5-mz+.001);
  float g=fb(u,40,4,197),gf=fb(u,130,3,199),lic=0.,bo=ss(.0,.045,y0);
  h=mix(.10+(1.-ss(0.,1.,cn))*.02,.36+up*.46+(1.-y0)*.13+(id2-.5)*.05,cop)+(gf-.5)*.03;
  vec3 a=mix(vec3(.62,.37,.24),vec3(.70,.50,.35),id);a=mix(a,vec3(.47,.29,.21),step(.80,id2));a*=.78+(g-.5)*.42+(gf-.5)*.22+up*.16;a*=mix(.55,1.,bo);
  c=mix(vec3(.17,.115,.085)*(.8+gf*.5),a,cop);c=mix(c,vec3(.44,.42,.31)*(.7+.6*gf),lic*.55*cop);r=.90;
#elif M==7
 // legno: tavole da 12,5 cm con venatura
  float y=u.y*8.;int i=int(floor(y));float f=fract(y),id=R(i,1,223),e=min(f,1.-f)*.125,m=ss(.001,.004,e);vec2 v=vec2(u.x+id,u.y);
  float ve=fb(vec2(v.x,u.y*6.),5,3,227),li=vn(vec2(u.x*1.+id,u.y+ve*.05),4,229);float ln=.5+.5*sin((u.y*8.+ve*.42+id*7.)*46.);float gf=fb(vec2(u.x,u.y),200,2,233);
  h=mix(.05,.62+ln*.12+(gf-.5)*.14+(id-.5)*.12,m);float w=.62+(id-.5)*.12+(ln-.5)*.10+(gf-.5)*.13+(li-.5)*.10;c=vec3(w*mix(.40,1.,m));r=.72+(gf-.5)*.2;
#elif M==8
 // peperino bocciardato, senza giunti: cordoli, gradini, cornici
  vec3 a=gr(u,75,239),d=gr(u,150,241);float g=fb(u,20,4,251),gf=fb(u,130,3,257);float sc=step(.80,a.z)*ss(.42,.24,a.x),ch=step(d.z,.14)*ss(.42,.2,d.x);
  h=.5+(g-.5)*.35+(gf-.5)*.55-sc*.10;float v=.445+(g-.5)*.15+(gf-.5)*.14-sc*.12+ch*.10;c=v*vec3(1.02,1.,.95);r=.88;
#else
 // lastre di peperino da strada: filari da 40 cm, lastre lunghe 50-90, facce consumate e appena bombate, giunti stretti
  vec2 w=(vec2(fb(u,16,3,301),fb(u,16,3,307))-.5)*bordo(u,8.,1.);vec4 b=filariT(u+w*.005,5,8,1,.60,.018,311);ident=b.y;
  float g=fb(u,20,5,313),gf=fb(u,150,3,317),e=b.x+(gf-.5)*.007,m=ss(.002,.010,e);vec3 cl=gr(u,190,331),cg=gr(u,70,337);
  float scuro=step(.80,cl.z)*ss(.42,.24,cl.x),chiaro=step(cl.z,.14)*ss(.40,.22,cl.x),foro=step(.88,cg.z)*ss(.34,.16,cg.x),sc=ss(.60,.44,abs(fb(u,34,3,347)-.5)*8.)*.0;
  float bom=ss(0.,.09,b.x);h=mix(.12+gf*.12,.55+bom*.20+(b.y-.5)*.12+(g-.5)*.26+(gf-.5)*.10-foro*.22,m);
  float v=.325+(b.y-.5)*.08+(g-.5)*.13+(gf-.5)*.08-scuro*.09+chiaro*.09-foro*.10+bom*.02;vec3 pt=mix(vec3(1.03,1.,.94),vec3(.98,1.,1.02),fract(b.y*7.3));
  c=mix(vec3(.17,.155,.13)*(.8+.5*gf),v*pt,m);r=mix(.95,.60-.10*bom+(g-.5)*.25+(gf-.5)*.10,m);
#endif
}
vec3 lin(vec3 c){c=clamp(c,0.,1.);return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
void main(){float h,r;vec3 c;mat(vUv,h,c,r);if(N==0){o=vec4(lin(c),clamp(r,.04,1.));return;}h=clamp(h,0.,1.)*255.;o=vec4(floor(h)/255.,fract(h),ident,1.);}`;
// normali per differenza finita dell'altezza (16 bit in due canali)
const NORM = `precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tH;uniform float L,Z;
float h(ivec2 d){ivec2 n=textureSize(tH,0);vec2 t=texelFetch(tH,(ivec2(gl_FragCoord.xy)+d+n)%n,0).rg;return t.r+t.g/255.;}
void main(){float k=Z*float(textureSize(tH,0).x)/(2.*L);o=vec4(normalize(vec3((h(ivec2(-1,0))-h(ivec2(1,0)))*k,(h(ivec2(0,-1))-h(ivec2(0,1)))*k,1.)).xy*.5+.5,h(ivec2(0)),texelFetch(tH,ivec2(gl_FragCoord.xy),0).b);}`;
const VERTICE = 'in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';

/** Materiali del suolo, nell'ordine degli strati di T.suolo. */
export const SUOLO = ['asphalt', 'earth', 'erba', 'lastre'];
/** Ritorna { nome: { A, N, alt } }: alt = altezze lette dalla scheda (solo per i materiali che servono alla fisica). */
export function cuoci(renderer, { lato = 1024, leggi = [] } = {}) {
  const base = { glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: VERTICE }, u = { N: { value: 0 }, L: { value: 1 }, Z: { value: 1 }, tH: { value: null } };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const M = TIPI.map((k, i) => new THREE.RawShaderMaterial({ ...base, uniforms: u, fragmentShader: `#define M ${i}\n` + FRAG })), norm = new THREE.RawShaderMaterial({ ...base, uniforms: u, fragmentShader: NORM });
  const m = new THREE.Mesh(g, norm); m.frustumCulled = false; const sc = new THREE.Scene(); sc.add(m); const cam = new THREE.Camera();
  const T = {}, rt0 = renderer.getRenderTarget(), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tela = (n, srgb, mip = true) => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter, magFilter: mip ? THREE.LinearFilter : THREE.NearestFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: mip ? aniso : 1, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace });
  // i materiali del suolo stanno a strati in due sole texture: molte schede (quasi tutti i PC Windows, molti telefoni) ne leggono al massimo 16 per materiale, e oltre la strada non si vede
  const strati = srgb => { const r = new THREE.WebGLArrayRenderTarget(lato, lato, SUOLO.length, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: aniso, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace }); return r; }, sA = strati(true), sN = strati(false); T.suolo = { A: sA.texture, N: sN.texture };
  const passa = (rt, mat, strato = 0) => { m.material = mat; mat.uniformsNeedUpdate = true; renderer.setRenderTarget(rt, strato); renderer.render(sc, cam); };
  for (const [i, k] of TIPI.entries()) {
    const n = k === 'wood' || k === 'pep' ? lato / 2 : lato, z = SUOLO.indexOf(k), a = z < 0 ? tela(n, true) : sA, b = z < 0 ? tela(n, false) : sN, h = tela(n, false, false); u.L.value = LATO[k]; u.Z.value = ALTEZZA[k];
    u.N.value = 0; passa(a, M[i], Math.max(0, z)); u.N.value = 1; passa(h, M[i]); u.tH.value = h.texture; passa(b, norm, Math.max(0, z)); u.tH.value = null; T[k] = z < 0 ? { A: a.texture, N: b.texture } : {};
    if (leggi.includes(k)) { const d = new Uint8Array(n * n * 4); renderer.readRenderTargetPixels(h, 0, 0, n, n, d); T[k].alt = { n, h: Float32Array.from({ length: n * n }, (_, q) => d[q * 4] / 255) }; }
    h.dispose(); M[i].dispose();
  }
  renderer.setRenderTarget(rt0); g.dispose(); norm.dispose(); return T;
}
