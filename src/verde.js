// Fogliame procedurale per chiome e siepi: niente texture. Ogni foglia è un ellissoide orientato a caso in una griglia di celle nello spazio,
// tagliato dalla superficie: da vicino si leggono lamina, nervatura e vuoti, da lontano restano le masse (niente sfarfallio sotto i due pixel).
// Attorno al volume pieno c'è un guscio rado di sole foglie che rompe il profilo. dati = (luce ambiente, 0 tronco · 1 chioma · 2 guscio, tinta).
import * as THREE from 'three';
import { uBrezza } from './atmosfera.js';
import { uStagione } from './stagioni.js';

export const FOGLIE = `
  float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
  float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
  // La foglia sta in un raggio di 0,64: le celle più lontane (sette su otto) si saltano prima dei conti pesanti, il disegno non cambia.
  // p in lunghezze di foglia, l = allungamento; x = copertura 0..1, y = identità, z = nervatura; no = giacitura della foglia
  vec3 foglia(vec3 p,float l,out vec3 no){
    vec3 b=floor(p-.5),r=vec3(0.);float alto=-1.;no=vec3(0.,1.,0.);
    for(int k=0;k<8;k++){vec3 c=b+vec3(k&1,(k>>1)&1,(k>>2)&1),h=h33(c),d=p-c-.5-(h-.5)*.75;if(dot(d,d)>.41)continue;vec3 a=normalize(h33(c+17.)-.5),u=normalize(cross(a,h.yzx-.5+1e-3)),w=cross(a,u);
      float x=dot(d,a),y=dot(d,u)*l,z=dot(d,w)*3.4,q=x*x+y*y*(1.+.9*x)+z*z*.5,m=smoothstep(.40,.31,q);if(m>.02&&h.z>alto){alto=h.z;r=vec3(m,h.x,smoothstep(.05,.0,abs(y))*m);no=w;}}
    return r;}
`;
/** Nucleo comune: chiede vP (posizione in metri), vD (dati), l'elongazione l e la grandezza g della foglia in metri. */
const CORPO = (l, g, gusci) => `
  // da lontano la foglia singola è sotto il pixel: si passa a ciuffi due e quattro volte più grandi, così la chioma non diventa una palla liscia
  float px=length(fwidth(vP)),gr=${g.toFixed(4)}*exp2(clamp(floor(log2(max(px,1e-5)/${(g * .3).toFixed(5)})),0.,2.)),det=1.-smoothstep(gr*.28,gr*.75,px);
  float ma=n3(vP*3.1+11.),mb=n3(vP*8.3);vec3 no=vec3(0.),fg=vec3(0.);bool ver=vD.y>.5;
  if(ver){ if(det>.02)fg=foglia(vP/gr+vec3(ma,mb,-ma)*.5,${l.toFixed(2)},no);
    ${gusci ? 'if(vD.y>1.5){float c=mb*.62+ma*.38;if(mix(c*1.02,fg.x*step(.30,c),det)<.5)discard;}' : ''}
  }`;
// chioma che si dirada: prima cadono le foglie più deboli, poi restano i rami (la geometria nuda sta sotto)
const DIRADA = `if(ver&&vF<.99){float r=mix(mb*.7+ma*.3,fg.y,det*.75);if(r>vF||(vF<.8&&det>.3&&fg.x<.35))discard;}`;
const COLORE = `
  if(ver){ float cop=mix(.55+.5*mb,fg.x,det),id=mix(mb,fg.y,det),lum=mix(.38,1.,cop)*(.62+.62*ma)*(.78+.44*id);
    diffuseColor.rgb*=lum*mix(vec3(.84,.93,.80),vec3(1.20,1.08,.78),clamp(vD.z*.55+id*.5-.05,0.,1.))*(1.+.30*fg.z*det);
    if(vD.y>1.5)diffuseColor.rgb*=1.16; }
  else { // corteccia: solchi lungo il fusto, placche, licheni
    float so=n3(vP*vec3(17.,2.6,17.)),pl=n3(vP*vec3(7.,5.,7.)),fi=n3(vP*48.);diffuseColor.rgb=mix(vec3(.040,.031,.024),vec3(.165,.132,.100),smoothstep(.28,.72,so*.7+fi*.3))*(.75+.5*pl);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.18,.12),smoothstep(.66,.8,pl)*.5);no=vec3(so-.5,0.,fi-.5);}
  diffuseColor.rgb*=mix(.30,1.,vD.x);`;
const NORMALE = `#include <normal_fragment_maps>
  {vec3 nv=(viewMatrix*vec4(no,0.)).xyz;if(ver)normal=normalize(normal+(nv*sign(dot(nv,normal)+1e-4)*.62*det+vec3(ma-.5,mb-.5,ma-mb)*.7));else normal=normalize(normal+nv*.9);}`;
const LUCE = '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=vD.x;reflectedLight.directDiffuse*=.5+.5*vD.x;{float sc=ver?.45*vD.x*mix(mb,fg.x,det):.4;reflectedLight.indirectSpecular*=sc;reflectedLight.directSpecular*=sc;}';

/** Lo scheletro di un albero spoglio: fusto, branche, rami e rametti dentro la stessa sfera della chioma (raggio 1, centro a quota 1.75). STIMATO: forma generica, non rilievo del singolo albero. */
export function alberoNudo(fitto) {
  const p = [], n = [], d = [], ix = [], c = k => { const s = Math.sin(k * 91.17 + 3.1) * 43758.5453; return s - Math.floor(s); }, Y = new THREE.Vector3(0, 1, 0); let seme = 1;
  const pezzo = (a, b, ra, rb, lati) => { const t = b.clone().sub(a).normalize(), u = new THREE.Vector3(1, 0, .3).cross(t).normalize(), v = t.clone().cross(u), o = p.length / 3; for (const [q, r] of [[a, ra], [b, rb]]) for (let i = 0; i < lati; i++) { const w = i / lati * 6.2832, m = u.clone().multiplyScalar(Math.cos(w)).addScaledVector(v, Math.sin(w)); p.push(q.x + m.x * r, q.y + m.y * r, q.z + m.z * r); n.push(m.x, m.y, m.z); d.push(.95, 0, .5); } for (let i = 0; i < lati; i++) { const j = (i + 1) % lati; ix.push(o + i, o + j, o + lati + i, o + j, o + lati + j, o + lati + i); } };
  const ramo = (a, dir, L, r, g) => { const pz = g < 2 ? 2 : 1; let q = a, w = dir.clone(), R = r; for (let i = 0; i < pz; i++) { w.add(new THREE.Vector3(c(seme++) - .5, .10 + (c(seme++) - .5) * .5, c(seme++) - .5).multiplyScalar(.42)).normalize(); const b = q.clone().addScaledVector(w, L / pz), f = b.clone().sub(new THREE.Vector3(0, 1.78, 0)); if (f.length() > .98) b.sub(f).addScaledVector(f.normalize(), .98).add(new THREE.Vector3(0, 0, 0)); const S = R * (pz === 2 ? .74 : .4); pezzo(q, b, R, S, g ? 3 : 4); figli(b, w, L, S, g, i); q = b; R = S; } };
  const figli = (b, w, L, r, g, i) => { if (g >= (fitto ? 3 : 2)) return; const k = g === 0 ? 3 : fitto ? 3 : 2; for (let j = 0; j < k; j++) { const a = (j + c(seme++) * .7) / k * 6.2832 + i * 1.3, u = new THREE.Vector3(Math.cos(a), .15, Math.sin(a)); u.addScaledVector(w, -u.dot(w)).normalize(); ramo(b, w.clone().multiplyScalar(.75).addScaledVector(u, .75).normalize(), L * (.58 + .22 * c(seme++)), r * .72, g + 1); } };
  const f0 = new THREE.Vector3(), f1 = new THREE.Vector3(.02, .85, .015); pezzo(f0, f1, .085, .062, 6);
  for (let j = 0; j < 5; j++) { const a = j * 2.4, y = .35 + .55 * c(j + 40); ramo(f1, new THREE.Vector3(Math.cos(a), y + (j === 4 ? 2.5 : .2), Math.sin(a)).normalize(), .74, .042, 0); }
  const o = new THREE.BufferGeometry(); for (const [k, a] of [['position', p], ['normal', n], ['dati', d]]) o.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); o.setIndex(ix); return o;
}
/** Rami e fogliame insieme, per le settimane in cui la chioma è rada: del modello pieno si tiene solo la chioma. */
export function rada(nuda, piena) {
  const o = new THREE.BufferGeometry(), a = nuda.attributes.position.count, D = piena.attributes.dati, I = piena.index, ix = [...nuda.index.array]; for (let t = 0; t < I.count; t += 3) if (D.getY(I.getX(t)) > .5) ix.push(a + I.getX(t), a + I.getX(t + 1), a + I.getX(t + 2));
  for (const k of ['position', 'normal', 'dati']) { const A = nuda.attributes[k].array, B = piena.attributes[k], u = new Float32Array(A.length + B.count * 3); u.set(A); for (let i = 0; i < B.count; i++) { u[A.length + i * 3] = B.getX(i); u[A.length + i * 3 + 1] = B.getY(i); u[A.length + i * 3 + 2] = B.getZ(i); } o.setAttribute(k, new THREE.BufferAttribute(u, 3)); } o.setIndex(ix); return o;
}
/** Il guscio non proietta ombra (oscurerebbe il volume che ha sotto): nella mappa delle ombre i suoi triangoli spariscono. */
export function ombraVerde() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => { s.vertexShader = 'attribute vec3 dati;\n' + s.vertexShader.replace(/}\s*$/, 'if(dati.y>1.5)gl_Position=vec4(2.,2.,2.,1.);}'); }; m.customProgramCacheKey = () => 'ombra-verde'; return m;
}
/** Chiome degli alberi (istanze). l, g: allungamento e misura della foglia. */
export function materialeChioma(time, { l = 1.9, g = .085, gusci = true, cade = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .82, metalness: 0, side: THREE.FrontSide });
  m.onBeforeCompile = s => {
    s.uniforms.uBrezza = { value: uBrezza }; s.uniforms.uStag = { value: uStagione };
    s.vertexShader = 'uniform vec4 uBrezza,uStag;attribute vec3 dati;varying vec3 vD;varying vec3 vP;varying float vF;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vF=uStag.x*1.35-.35*fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);   // non tutti gli alberi si spogliano lo stesso giorno
      vD=dati;vP=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))+instanceMatrix[3].xyz*.37;
      // brezza: il tronco cede poco e tutto insieme, i rami di più verso la cima e l'esterno, le foglie del guscio tremano. Le raffiche attraversano la città
      {vec2 o=instanceMatrix[3].xz;float alto=max(0.,position.y),f=uBrezza.x,g=.62+.38*sin(dot(o,uBrezza.zw)*.045-f*.9),k=uBrezza.y*g,ph=o.x*.4+o.y*.27;
       float piega=.010*alto*alto/(alto+4.);vec2 v=uBrezza.zw*(piega*(1.4+.8*sin(f*1.1+ph)))+vec2(-uBrezza.w,uBrezza.z)*piega*.6*sin(f*1.7+ph*1.3);
       v+=vec2(sin(f*1.9+ph+position.y*.9+position.x*1.3),cos(f*2.2+ph+position.y*1.1+position.z*1.3))*.009*alto;
       vec3 W=vec3(v.x,0.,v.y)*k*1.9,ax=instanceMatrix[0].xyz,az=instanceMatrix[2].xyz;transformed.x+=dot(W,ax)/dot(ax,ax);transformed.z+=dot(W,az)/dot(az,az);   // la chioma è girata a caso, il vento no
       if(dati.y>1.5)transformed+=vec3(sin(f*7.+position.y*9.+ph),cos(f*6.1+position.x*11.),sin(f*8.3+position.z*10.))*.016*k;}`);
    s.fragmentShader = 'varying vec3 vD;varying vec3 vP;varying float vF;' + FOGLIE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + CORPO(l, g, gusci) + (cade ? DIRADA : '') + COLORE).replace('#include <normal_fragment_maps>', NORMALE).replace('#include <aomap_fragment>', LUCE);
  };
  m.customProgramCacheKey = () => 'chioma2' + l + g + gusci + cade; return m;
}
/** Siepi: foglia piccola e fitta (alloro, ligustro, bosso), più scura e spoglia al piede. */
export function materialeSiepe() {
  const m = new THREE.MeshStandardMaterial({ roughness: .78, metalness: 0, color: 0x50692d });
  m.onBeforeCompile = s => {
    s.uniforms.uBrezza = { value: uBrezza };
    s.vertexShader = 'uniform vec4 uBrezza;attribute vec3 dati;varying vec3 vD;varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=dati;vP=(modelMatrix*vec4(position,1.)).xyz;if(dati.y>1.5){float f=uBrezza.x;transformed+=vec3(sin(f*5.+vP.x*7.+vP.y*5.),sin(f*6.3+vP.z*8.)*.6,cos(f*5.6+vP.z*7.+vP.y*4.))*.011*uBrezza.y;}');
    s.fragmentShader = 'varying vec3 vD;varying vec3 vP;' + FOGLIE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + CORPO(1.75, .046, true)
      + 'float zo=n3(vP*.23),zp=n3(vP*.9+40.);diffuseColor.rgb*=mix(vec3(.78,.92,.9),vec3(1.22,1.08,.72),zo)*(.8+.4*zp);if(vD.x<.62&&zp>.6)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.066,.045),.6);' + COLORE).replace('#include <normal_fragment_maps>', NORMALE).replace('#include <aomap_fragment>', LUCE);
  };
  m.customProgramCacheKey = () => 'siepe2'; return m;
}
/** Aggiunge a una chioma n gusci di foglie spostati verso l'esterno. */
export function conGuscio(g, passi) {
  const n = g.attributes.position.count, P = g.attributes.position, N = g.attributes.normal, D = g.attributes.dati, I = g.index, k = passi.length + 1, p = new Float32Array(n * 3 * k), q = new Float32Array(n * 3 * k), d = new Float32Array(n * 3 * k), ix = [];
  for (let s = 0; s < k; s++) { const o = s ? passi[s - 1] : 0; for (let i = 0; i < n; i++) { const j = (s * n + i) * 3; p[j] = P.getX(i) + N.getX(i) * o; p[j + 1] = P.getY(i) + N.getY(i) * o; p[j + 2] = P.getZ(i) + N.getZ(i) * o; q[j] = N.getX(i); q[j + 1] = N.getY(i); q[j + 2] = N.getZ(i); d[j] = s ? Math.min(1, D.getX(i) + .18) : D.getX(i); d[j + 1] = s ? 2 : D.getY(i); d[j + 2] = D.getZ(i); }
    for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (s && D.getY(a) < .5) continue; ix.push(s * n + a, s * n + b, s * n + c); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(q, 3)); o.setAttribute('dati', new THREE.BufferAttribute(d, 3)); o.setIndex(ix); return o;
}
