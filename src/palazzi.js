// Palazzi modellati uno per uno (tools/blender/palazzi.py): tre livelli di dettaglio, ombra ambiente cotta, materiali disegnati nello shader dai dati di vertice.
// La fisica e la visibilità restano quelle dell'impronta rilevata in real.js: qui cambia solo ciò che si vede.
import * as THREE from 'three';
import { loadModel } from './assets.js';
import { caso } from './textures.js';
import { LUCE, GLSL_LUCE } from './luce.js';
import { LATO } from './procedurali.js';
import DOVE from './palazzi.dati.js';                                     // baricentri, scritti da tools/palazzi.mjs
import { gemello } from './render/ombre.js';

const OX = 185, OZ = 330;                                                    // origine del modello, in metri di gioco

/** Modello e mappa; null se mancano: allora real.js disegna quei palazzi come tutti gli altri. */
export async function caricaPalazzi() {
  try {
    const base = (import.meta.env?.BASE_URL ?? '/') + 'assets/models/';
    const [gltf, mappa] = await Promise.all([loadModel('palazzi'), new THREE.TextureLoader().loadAsync(base + 'palazzi.webp')]);
    mappa.flipY = false; mappa.colorSpace = THREE.NoColorSpace; mappa.anisotropy = 4; return { gltf, mappa };
  } catch (e) { console.warn('palazzi modellati non disponibili:', e.message); return null; }
}
/** Indice del modello per un edificio della carta, riconosciuto dal baricentro e non dal numero d'ordine. */
export const modellato = b => { for (const k in DOVE) if (Math.hypot(b.cx - DOVE[k][0], b.cz - DOVE[k][1]) < .6) return k; return null; };

const VS = `attribute vec4 aQ,aT;attribute vec2 aM;attribute vec3 color;attribute float g;varying vec4 vQ,vT;varying vec2 vM;varying vec3 vP,vNw,vTin;varying float vG;\n`;
const TESTA = `uniform sampler2D tM,tZ,tB,tA,tN;uniform float uS,uWet,uLit,uLowPoly;uniform vec2 uO;varying vec4 vQ,vT;varying vec2 vM;varying vec3 vP,vNw,vTin;varying float vG;float gOcc,gAO,gR,gS=1.;vec3 gN,gE;\n` + GLSL_LUCE + caso + `
// frazione di pixel coperta da righe larghe w ogni p (metri), f = passo del pixel: niente sfarfallio a nessuna distanza
float righe(float x,float f,float p,float w){x/=p;w/=p;f=max(f/p,1e-4);vec2 e=vec2(x-f*.5,x+f*.5),k=floor(e)*w+min(fract(e),vec2(w));return clamp((k.y-k.x)/f,0.,1.);}
float bordo(vec2 q,vec2 wh,vec2 f,float w){vec2 d=min(q,wh-q);vec2 c=clamp((w-d)/max(f,vec2(1e-4))+.5,0.,1.);return max(c.x,c.y);}
float asta(float x,float f,float c,float w){return clamp((w*.5-abs(x-c))/max(f,1e-4)+.5,0.,1.)*min(1.,w/max(f,1e-4));}\n`;

export function opaco(T, shared, mappa) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: THREE.FrontSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, LUCE, { tZ: { value: T.noise }, tB: { value: mappa }, tA: { value: T.plaster.A }, tN: { value: T.plaster.N } });
    s.vertexShader = VS + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNw=normal;vG=g;vQ=aQ;vT=aT;vM=aM;vTin=color;');
    s.fragmentShader = TESTA + s.fragmentShader.replace('#include <map_fragment>', `
     int tipo=int(vT.x+.5);vec2 q=vQ.xy,wh=vQ.zw,f=fwidth(q);vec3 N0=normalize(vNw),Tg=abs(N0.y)>.93?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),N0)),Bt=cross(N0,Tg);
     vec2 w=vec2(dot(vP,Tg),dot(vP,Bt)),wx=dFdx(w),wy=dFdy(w);float dist=length(vViewPosition),k=vT.w,hg=vP.y-vG,lato=1.-smoothstep(.5,.9,abs(N0.y)),mac,mac2;macchie(w+N0.xz*37.,mac,mac2);
     vec2 cotto=texture2D(tB,vM).rg;gAO=mix(vT.y,cotto.r,vT.z);gN=vec3(0.,0.,1.);gR=.9;gE=vec3(0.);vec3 c=vTin;
     if(uLowPoly>.5){
       if(tipo==2)c=vec3(.06,.09,.12);
       else if(tipo==7)c=vec3(.05,.07,.09);
       else if(tipo==16)c=vec3(.14,.20,.26);
       else if(tipo==10)c*=.85;
       gR=(tipo==2||tipo==7||tipo==16)?.18:.88;
     }else{
     float vicino=1.-smoothstep(1.,10.,dist);vec4 mic=textureGrad(tZ,w*2.7,wx*2.7,wy*2.7);
     if(tipo==0||tipo==5){                                   // intonaco e cemento tinteggiato
       float L=${LATO.plaster.toFixed(1)};vec4 a=vec4(.8,.8,.8,.9);vec3 n=vec3(.5,.5,1.);
       if(tipo==0){float sp=mac2*7.+mac*5.;a=sparso(tA,w/L,wx/L,wy/L,sp);if(dist<45.)n=sparso(tN,w/L,wx/L,wy/L,sp).rgb;}
       c*=mix(vec3(1.),a.rgb*1.18,.8)*(.80+.40*mac)*(.92+.16*mac2)*mix(1.,.86+.28*mic.r,vicino*.5);gN.xy=(n.xy*2.-1.)*.9+(mic.gb*2.-1.)*vicino*.10;gR=clamp(a.a,.6,1.);
       if(tipo==0){float col=smoothstep(.60,.88,texture2D(tZ,vec2(w.x*.37+mac2*.05,w.y*.04)).r)*(.3+.7*mac);c*=1.-col*.26*lato;                          // colature rade
         float rat=smoothstep(.80,.86,textureGrad(tZ,w*.043+k,wx*.043,wy*.043).r);c=mix(c,c*vec3(1.10,1.09,1.07),rat*.6);}                               // rappezzi appena più chiari
     }else if(tipo==1){                                      // peperino: lastre lisce sul muro, pezzo unico nelle cornici
       float gr=textureGrad(tZ,w*.83,wx*.83,wy*.83).a*.6+textureGrad(tZ,w.yx*.37+.4,wx.yx*.37,wy.yx*.37).a*.4;c*=(.66+.68*gr)*(.86+.28*mac);gR=.82;gN.xy=(mic.gb*2.-1.)*vicino*.16;
       if(vT.z>.5&&lato>.5){float h=.94,r=floor(q.y/h),lx=1.55+.5*caso(vec2(r,7.));vec2 o=vec2(q.x+caso(vec2(r,k*31.))*lx,q.y);float gi=max(righe(o.x,f.x,lx,.012),righe(o.y,f.y,h,.012)),id=caso(floor(o/vec2(lx,h))+k*13.);c*=(.86+.28*id)*(1.-.55*gi);}
     }else if(tipo==2){                                      // finestra: telaio a due ante, vetro, tenda dietro
       float b=bordo(q,wh,f,.065),mz=wh.x>.6?asta(q.x,f.x,wh.x*.5,.10):0.,tel=max(b,mz);vec3 v=normalize(vP-cameraPosition);vec2 pr=vec2(dot(v,Tg),dot(v,Bt))/max(.25,-dot(v,N0));
       vec2 i=q+pr*.10;float met=wh.x*(.18+.32*fract(k*7.7)),ten=step(.35,fract(k*13.3))*(1.-smoothstep(met-.02,met+.02,min(i.x,wh.x-i.x)));float pie=.78+.22*sin(i.x*46.+k*30.+sin(i.y*2.)*.6);
       vec3 st=mix(vec3(.018,.020,.022),vec3(.30,.28,.24)*mix(pie,.8,smoothstep(.02,.08,f.x)),ten*.75);float on=smoothstep(0.,.035,uLit-fract(k*9.7));
       gE=on*(1.-tel)*mix(vec3(1.,.55,.22),vec3(1.,.80,.52),fract(k*5.1))*(.10+.13*ten+.10*smoothstep(0.,wh.y,q.y));
       c=mix(st,c*(.86+.2*mac),tel);gR=mix(.07,.55,tel);gS=mix(.55,1.,tel);gN.xy=(1.-tel)*vec2(sin(k*91.+step(wh.x*.5,q.x)*2.),cos(k*57.))*.012;
     }else if(tipo==16){                                     // nastro di vetro a specchio: lastre da un metro e mezzo, ognuna appena storta, che riflettono il cielo
       float lx=wh.x/max(1.,floor(wh.x/1.5+.5)),id=caso(vec2(floor(q.x/lx),k*37.)),tel=max(bordo(q,wh,f,.05),righe(q.x+.025,f.x,lx,.05));vec3 v=normalize(vP-cameraPosition),r=reflect(v,N0);
       float nube=texture2D(tZ,vec2(r.x+r.z,r.y)*.35+id*.13+q*.05).r,giorno=1.-uLit;c*=mix(.42,1.25,smoothstep(-.05,.75,r.y+(nube-.5)*.5))*(.86+.26*id);c=mix(c,vec3(.62,.66,.70),smoothstep(.62,.8,nube)*.35)*(.25+.75*giorno);
       gE=smoothstep(0.,.035,uLit-.45-fract(id*9.7))*(1.-tel)*vec3(1.,.86,.62)*.07;c=mix(c,vec3(.16,.17,.18),tel);gR=mix(.08,.5,tel);gS=mix(.6,1.,tel);gN.xy=(1.-tel)*vec2(sin(id*91.),cos(id*57.))*.010;
     }else if(tipo==3){                                      // persiana: telaio e stecche inclinate
       float an=min(wh.x,wh.x>.8?wh.x*.5:wh.x),x=mod(q.x,an);vec2 e=vec2(an,wh.y);float t=max(bordo(vec2(x,q.y),e,f,.055),asta(q.y,f.y,wh.y*.48,.07)),st=righe(q.y,f.y,.048,.013),v=1.-smoothstep(.012,.05,f.y);
       c*=(.84+.3*mac)*(.92+.16*fract(k*17.));c*=1.-(1.-t)*st*.72;gR=.62;gN.y=(1.-t)*v*.55;
     }else if(tipo==4){                                      // avvolgibile
       float st=righe(q.y,f.y,.052,.007),v=1.-smoothstep(.012,.05,f.y);c*=(.88+.2*mac)*(.9+.2*fract(k*17.))*(1.-st*.6);gR=.5;gN.y=(fract(q.y/.052)-.5)*v*.5;
     }else if(tipo==6){gR=.45;c*=.85+.3*mac;
     }else if(tipo==7){                                      // vetrina: montanti scuri, dietro una stanza vera in prospettiva; nessuna insegna inventata
       float n=max(1.,floor(wh.x/1.25+.5)),p=wh.x/n,tel=max(bordo(q,wh,f,.06),max(righe(q.x+.025,f.x,p,.05),asta(q.y,f.y,wh.y-.55,.05)));vec3 v=normalize(vP-cameraPosition);vec3 rd=vec3(dot(v,Tg),dot(v,Bt),max(.05,-dot(v,N0)));
       vec3 lim=vec3(rd.x>0.?wh.x-q.x:-q.x,rd.y>0.?wh.y-q.y:-q.y,3.2)/(vec3(rd.x>0.?1.:-1.,rd.y>0.?1.:-1.,1.)*max(abs(rd),vec3(1e-4)));float t=min(min(lim.x,lim.y),lim.z);vec3 h=vec3(q,0.)+rd*t;float fo=1.-.72*h.z/3.2;
       vec3 st=t==lim.z?vec3(.42,.39,.35)*(.72+.28*step(.5,fract(h.y*1.6))*step(.12,fract(h.x*.7+k))):t==lim.y?(rd.y>0.?vec3(.62,.61,.58):vec3(.24,.21,.18)):vec3(.46,.43,.39);st*=mix(vec3(1.),vec3(.8,.95,1.05),fract(k*3.7));
       float on=smoothstep(.12,.45,uLit)*step(.22,fract(k*23.1));gE=(1.-tel)*st*fo*(.10+on*(.35+.65*smoothstep(0.,wh.y,h.y))*(.7+.6*fract(k*6.1))*mix(vec3(.34,.22,.11),vec3(.25,.24,.21),step(.6,fract(k*11.))));
       c=mix(vec3(.02),c,tel);gR=mix(.06,.4,tel);gS=mix(.38,1.,tel);
     }else if(tipo==8){                                      // mattoni a cortina, giunto chiaro
       float r=floor(q.y/.068);vec2 o=vec2(q.x+mod(r,2.)*.13,q.y);float gi=max(righe(o.x,f.x,.26,.010),righe(o.y,f.y,.068,.010)),id=caso(floor(o/vec2(.26,.068))+3.),v=1.-smoothstep(.03,.12,f.y);
       c*=mix(1.,.72+.56*id,v)*(.82+.36*mac);c=mix(c,vec3(.40,.35,.29),gi*.55);gR=.88;gN.xy=(mic.gb*2.-1.)*vicino*.15;
     }else if(tipo==9){c*=.5*(.62+.6*mac)*(.86+.28*mac2)*(1.-.35*righe(q.x+q.y*.02,f.x+f.y,1.02,.03));gR=.9;                                                // guaina a teli
     }else if(tipo==10){float v=1.-smoothstep(.05,.2,f.x),s=sin(q.x*31.4);c*=(.75+.5*mac)*mix(1.,.8+.2*s,v)*(1.-.35*righe(q.y,f.y,.34,.03));gN.x=cos(q.x*31.4)*.6*v;
     }else if(tipo==11){                                     // portone a due battenti con specchiature
       float me=wh.x*.5;vec2 a=vec2(mod(q.x,me),mod(q.y,wh.y/3.)),e=vec2(me,wh.y/3.);float t=bordo(a,e,f,.11),ln=asta(q.x,f.x,me,.02);c*=(.72+.5*textureGrad(tZ,w.yx*vec2(.12,2.1),wx.yx*vec2(.12,2.1),wy.yx*vec2(.12,2.1)).a)*mix(.78,1.,t)*(1.-.7*ln);gR=.5;}
     else if(tipo==13||tipo==14){                            // bugnato a fasce lisce; conci squadrati di peperino, uno diverso dall'altro
       float gr=textureGrad(tZ,w*.83,wx*.83,wy*.83).a*.6+textureGrad(tZ,w.yx*.37+.4,wx.yx*.37,wy.yx*.37).a*.4,h=tipo==13?.52:.36,r=floor(q.y/h),lx=tipo==13?2.3:.62+.34*caso(vec2(r,7.)),v=1.-smoothstep(.04,.16,f.y);
       vec2 o=vec2(q.x+caso(vec2(r,31.))*lx,q.y);float gv=righe(o.x,f.x,lx,.014),go=righe(o.y,f.y,h,tipo==13?.045:.014),id=caso(floor(o/vec2(lx,h))+3.);
       c*=(.66+.68*gr)*(.84+.32*mac);if(tipo==13)c*=(.95+.1*id)*(1.-.50*go)*(1.-.22*gv*v);else{c*=mix(1.,.70+.60*id,v);c=mix(c,c*vec3(1.08,1.02,.90),step(.7,fract(id*7.3))*v);c*=1.-.42*max(gv,go)*v;}
       gR=.86;gN.xy=(mic.gb*2.-1.)*vicino*(tipo==13?.12:.24);if(tipo==13)gN.y+=(smoothstep(.0,.10,fract(q.y/h))-smoothstep(.93,1.,fract(q.y/h))-1.)*.35*v;
     }else if(tipo==15){                                     // bosso ed edera: foglie minute, chiare in punta
       vec2 g=w/.06;float ve=1.-smoothstep(.6,2.4,fwidth(g.x)+fwidth(g.y));vec2 id=floor(g+.35*sin(g.yx*1.7)),fr=fract(g+.35*sin(g.yx*1.7))-.5;float a=caso(id),fo=textureGrad(tZ,w*1.3,wx*1.3,wy*1.3).r;
       c*=(.35+1.1*fo)*mix(1.,(.45+1.05*a)*(1.-.9*dot(fr,fr)*2.),ve)*(.8+.4*mac);c=mix(c,c*vec3(1.35,1.25,.7),step(.8,a)*ve);gR=.72;gN.xy=(vec2(a,caso(id+7.))*2.-1.)*1.1*ve;}
     if(tipo<=1||tipo==8||tipo==5||tipo==13||tipo==14){                          // base sporca e muschio, come sugli altri muri
       float sp=lato*(1.-smoothstep(0.,.55+mac2*1.1,hg));c=mix(c,c*vec3(.46,.45,.38),sp*.6);c=mix(c,vec3(.17,.19,.09),lato*(1.-smoothstep(0.,.3,hg))*smoothstep(.58,.74,mac2)*.35);}
     gE+=vec3(1.,.72,.42)*c*cotto.g*cotto.g*vT.z*smoothstep(.12,.45,uLit);
     }
     diffuseColor.rgb=c;vec2 mq=(vP.xz+N0.xz*1.2-uO)/uS+.5;gOcc=mix(.8,texture2D(tM,mq).a,step(max(abs(mq.x-.5),abs(mq.y-.5)),.495));`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(normalize(N0+Tg*gN.x+Bt*gN.y),0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
     {float oc=mix(gOcc,1.,smoothstep(0.,11.,vP.y-vG)),lk=dentroMu(vP.xz)*(1.-smoothstep(.5,.9,abs(N0.y)));if(lk>0.)oc=mix(oc,luceParete(vP.xz+N0.xz*1.1,vP.y-vG),lk);vec3 rim=vec3(.62,.44,.25)*(1.-oc)*oc*1.7;float a=gAO;reflectedLight.indirectDiffuse*=(vec3(oc)+rim)*a;reflectedLight.indirectSpecular*=oc*oc*a*gS;reflectedLight.directDiffuse*=mix(1.,a,.35);}`);
  };
  m.customProgramCacheKey = () => 'palazzi'; return m;
}
/** Ringhiera: bacchette ogni 11 cm con la copertura esatta del pixel come trasparenza. */
export function ringhiera(shared) {
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: .2, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = VS + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNw=normal;vG=g;vQ=aQ;vT=aT;vM=aM;vTin=color;');
    s.fragmentShader = 'varying vec4 vQ,vT;varying vec3 vTin,vP,vNw;\n' + TESTA.slice(TESTA.indexOf('// frazione')) + '\n' + s.fragmentShader.replace('#include <map_fragment>', `
     {vec2 q=vQ.xy,f=fwidth(q);float a=righe(q.x,f.x,.11,.016);a=max(a,asta(q.y,f.y,.05,.03));a=max(a,asta(q.y,f.y,vQ.w-.02,.04));a=max(a,asta(q.y,f.y,vQ.w*.86,.018));if(vT.x>14.){vec3 v=normalize(vP-cameraPosition),n=normalize(vNw);float co=max(.05,abs(dot(v,n))),larga=min(.25,.11+.05*sqrt(1.-co*co)/co);a=righe(q.x,f.x,.25,larga);a=max(a,asta(q.y,f.y,.55,.07));a=max(a,asta(q.y,f.y,2.35,.07));}   /* lame della questura: di sbieco si chiudono, come quelle vere */
     diffuseColor=vec4(vTin,a);if(vT.x>14.)diffuseColor.rgb*=1.-.5*smoothstep(.2,.9,1.-abs(dot(normalize(vP-cameraPosition),normalize(vNw))));}`);
  };
  m.customProgramCacheKey = () => 'ringhiera'; return m;
}

/** Decodifica un nodo: metri di gioco, misure in metri, quota del terreno ai piedi. */
export function decodifica(o, H, ox = OX, oz = OZ) {
    const v = new THREE.Vector3(), n = new THREE.Vector3();                                        // decodifica: metri di gioco, misure in metri, quota del terreno ai piedi
    const a = o.geometry.attributes, N = a.position.count, g = new THREE.BufferGeometry(), F = k => new Float32Array(N * k), po = F(3), no = F(3), q = F(4), t = F(4), m = F(2), c = F(3), s = F(1), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < N; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); const x = v.x + ox, z = v.z + oz; po.set([x, v.y, z], i * 3); no.set([n.x, n.y, n.z], i * 3);
      const ti = Math.round(a._dati.getX(i) * 16), mp = a._aux.getY(i) > .5, sp = ti === 9 || mp && (ti < 2 || ti === 8) ? 32 : 0;
      q.set([a.uv.getX(i) * 64 - sp, (1 - a.uv.getY(i)) * 64 - sp, a._dati.getY(i) * 64, a._dati.getZ(i) * 64], i * 4); t.set([ti, a._aux.getX(i), mp ? 1 : 0, a._aux.getZ(i)], i * 4);
      if (a.uv1) m.set([a.uv1.getX(i), a.uv1.getY(i)], i * 2); c.set([a._tinta.getX(i), a._tinta.getY(i), a._tinta.getZ(i)], i * 3); s[i] = H(x + n.x * .5, z + n.z * .5);
    }
    for (const [k, d, w] of [['position', po, 3], ['normal', no, 3], ['aQ', q, 4], ['aT', t, 4], ['aM', m, 2], ['color', c, 3], ['g', s, 1]]) g.setAttribute(k, new THREE.BufferAttribute(d, w));
    g.setIndex(o.geometry.index); g.computeBoundingSphere(); return g;
  }

export function creaPalazzi({ gltf, mappa }, { B, H, T, shared, mobile }) {
  const root = new THREE.Group(), muro = opaco(T, shared, mappa), ferro = ringhiera(shared), P = [];
  gltf.scene.updateMatrixWorld(true); const nodi = {}; gltf.scene.traverse(o => { if (o.isMesh) nodi[o.name || o.parent.name] = o; });
  const geo = o => decodifica(o, H);
  for (const b of B) {
    const k = b.modello; if (!k) continue; const L = [0, 1, 2].map(l => { const G = new THREE.Group(); for (const [p, mt] of [['p', muro], ['r', ferro]]) { const o = nodi[p + k + '_' + l]; if (!o) continue; const e = new THREE.Mesh(geo(o), mt); e.castShadow = p === 'p'; e.receiveShadow = true; e.renderOrder = p === 'r' ? 60 : 2; G.add(e); } G.visible = false; root.add(G); return G; });
    P.push({ b, L, liv: 2, S: gemello(L[2], root) });
  }
  const S = mobile ? [48, 125] : [80, 195];
  return { root, P, muro, mostra(x, z, vede, view) {
    for (const p of P) {
      const [x0, z0, x1, z1] = p.b.bb, d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), i = (l, s) => s * (p.liv <= l ? 1.08 : 1);   // isteresi: niente avanti e indietro sul confine
      p.liv = d < i(0, S[0]) ? 0 : d < i(1, S[1]) ? 1 : 2; const s = d < view && (vede(p.b.cx, p.b.cz) || d < 70); p.L.forEach((G, l) => { G.visible = s && l === p.liv; }); p.S.S.visible = d < 230; p.S.nascosto(!s);
    }
  } };
}
