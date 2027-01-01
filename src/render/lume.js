// Luce dei lampioni cotta in una mappa a terra: tutti i lampioni accesi insieme, fermati dai muri, al prezzo di una sola lettura per pixel.
// Due mappe nella stessa immagine: tutta la città a maglia larga, calcolata una volta (dall'alto si vede accesa per intero), e sotto un riquadro fine attorno a chi sta a terra, che nei bordi sfuma nella prima.
// Ogni punto conserva la somma delle intensità e la posizione media (pesata) delle lampade: basta per direzione, diffusione e riflesso sul bagnato.
import * as THREE from 'three';

const N = 320, LATO = 400, CUT = 38, DEC = 1.55, RAGGI = 64;
// oggetti semplici e texture che "si clona da sola": così tutti i materiali leggono gli stessi valori (UniformsUtils.clone copierebbe)
export const uLume = { x: 1e6, y: 0, z: LATO, w: 0 };                       // centro x,z del riquadro fine · lato · intensità
export const uLumeC = { x: 0, y: 0, z: 1e9, w: 0 }, uLumeA = { x: N, y: N, z: 0, w: 0 };   // città: angolo x,z · metri per punto · peso — immagine: larghezza, altezza, prima riga del riquadro fine · peso del riquadro
export const tLume = new THREE.DataTexture(new Uint16Array(N * N * 4), N, N, THREE.RGBAFormat, THREE.HalfFloatType);
tLume.minFilter = tLume.magFilter = THREE.LinearFilter; tLume.clone = function () { return this; }; tLume.needsUpdate = true;
/** area: x0,z0,x1,z1 di tutta la città · passo: metri per punto */
export function preparaLume(area, passo) {
  const w = Math.max(N, Math.ceil((area[2] - area[0]) / passo)), h = Math.ceil((area[3] - area[1]) / passo); tLume.dispose(); tLume.image = { data: new Uint16Array(w * (h + N) * 4), width: w, height: h + N }; tLume.needsUpdate = true;
  Object.assign(uLumeC, { x: area[0], y: area[1], z: passo, w: 0 }); Object.assign(uLumeA, { x: w, y: h + N, z: h, w: 0 });
}

// fari di chi circola: per ognuno (x,y,z,intensità) (direzione x,z, dove si ferma, pendenza). Si sommano in una luce sola per pixel, come i lampioni.
export const NFARI = 6, uFari = new Float32Array(NFARI * 8);
// LED pubblico reale di Viterbo (~3300K bianco-caldo/neutro): naturale su peperino e asfalto senza bruciare i bianchi
export const LED = [1, .89, .74];

export const LUME_GLSL = `
 if(uLume.w>0.){mat3 vm=transpose(mat3(viewMatrix));vec3 wp=cameraPosition-vm*vViewPosition,wn=vm*normal;
  if(uFari[0].w>0.){vec3 fd=vec3(0.);float fw=0.;
   for(int i=0;i<${NFARI};i++){vec4 a=uFari[i*2],b=uFari[i*2+1];if(a.w<=0.)break;vec3 q=wp-a.xyz;float av=dot(q.xz,b.xy);if(av<.15||av>b.z+1.)continue;
    float an=(q.x*b.y-q.z*b.x)/av,el=q.y/av-b.w;                                   // anabbagliante: ventaglio largo, taglio netto poco sotto l'orizzonte
    float E=a.w*(exp(-an*an*8.)+.22*exp(-an*an*1.4))*mix(.04,1.,smoothstep(.010,-.022,el))*mix(.12,1.,smoothstep(-.34,-.035,el))/pow(dot(q,q)+3.2,.88)*smoothstep(b.z+1.5,b.z-.5,av)*smoothstep(78.,52.,av);
    fw+=E;fd-=normalize(q)*E;}
   if(fw>.0005){IncidentLight faro;faro.visible=true;faro.color=vec3(1.,.93,.80)*fw;faro.direction=normalize((viewMatrix*vec4(fd,0.)).xyz);RE_Direct(faro,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}
  vec2 mq=wp.xz+wn.xz*.55,ml=(mq-uLume.xy)/uLume.z,mc=(mq-uLumeC.xy)/uLumeC.z;float mb=uLumeA.w*(1.-smoothstep(.38,.49,max(abs(ml.x),abs(ml.y))));vec4 lm=vec4(0.);
  if(mb>.002){lm=texture2D(tLume,(clamp(ml+.5,.002,.998)*${N}.+vec2(0.,uLumeA.z))/uLumeA.xy)*mb;lm.yw+=lm.x*(uLume.xy-wp.xz);}
  if(mb<.998&&uLumeC.w>.002&&min(mc.x,mc.y)>1.&&mc.x<uLumeA.x-1.&&mc.y<uLumeA.z-1.)lm+=texture2D(tLume,mc/uLumeA.xy)*(1.-mb)*uLumeC.w;
  if(lm.x>.0004){vec3 dl=vec3(lm.y/lm.x,lm.z/lm.x-wp.y,lm.w/lm.x);float r2=dot(dl.xz,dl.xz),h2=max(dl.y*dl.y,6.);
   float kL=uLume.w*lm.x*pow((r2+9.)/(r2+h2),${(DEC / 2).toFixed(3)});
   float filmL=kL/(1.+kL*.22);                                                                                                // luce pubblica viva e uniforme, zero bruciature sui muri
   IncidentLight luce;luce.visible=true;luce.color=vec3(${LED.map(v => v.toFixed(3))})*(filmL*mix(.14,1.,smoothstep(-1.2,.5,dl.y)));luce.direction=normalize((viewMatrix*vec4(dl,0.)).xyz);
   reflectedLight.indirectDiffuse+=material.diffuseColor*vec3(${LED.map(v => (v * .055).toFixed(4))})*filmL;                  // rimbalzo stradale realistico fra selciato e facciate
   RE_Direct(luce,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}
`;

/** Cottura a passi: yield frequenti, la si porta avanti pochi millesimi per fotogramma. solido(x,z) = c'è un muro. Senza centro cuoce tutta la città: lì la posizione delle lampade è relativa al punto, così non perde precisione lontano dal centro. */
export function* cuociLume(lampade, solido, cx, cz) {
  const tutta = cx === undefined, W = tutta ? uLumeA.x : N, Hh = tutta ? uLumeA.z : N, p = tutta ? uLumeC.z : LATO / N, ox = tutta ? uLumeC.x : cx - LATO / 2, oz = tutta ? uLumeC.y : cz - LATO / 2, S = new Float32Array(W * Hh * 4), lim = new Float32Array(RAGGI + 1);
  for (const l of lampade) {
    const lx = l.x + (l.n ? l.n.x * .25 : 0), lz = l.z + (l.n ? l.n.z * .25 : 0), i0 = Math.max(0, Math.floor((lx - CUT - ox) / p)), i1 = Math.min(W - 1, Math.ceil((lx + CUT - ox) / p)), j0 = Math.max(0, Math.floor((lz - CUT - oz) / p)), j1 = Math.min(Hh - 1, Math.ceil((lz + CUT - oz) / p)); if (i0 > i1 || j0 > j1) continue;
    for (let k = 0; k < RAGGI; k++) { const a = (k / RAGGI) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); let d = 1; while (d < CUT && !solido(lx + c * d, lz + s * d)) d += 1; lim[k] = d + 1.2; } lim[RAGGI] = lim[0];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = (i + .5) * p + ox - lx, dz = (j + .5) * p + oz - lz, r2 = dx * dx + dz * dz; if (r2 > CUT * CUT) continue;
      const r = Math.sqrt(r2), f = ((Math.atan2(dz, dx) / (Math.PI * 2) + 1) % 1) * RAGGI, k = f | 0, lm = lim[k] + (lim[k + 1] - lim[k]) * (f - k), o = Math.min(1, Math.max(0, (lm - r) / Math.max(1.4, p) + .5)); if (!o) continue;
      const d = Math.sqrt(r2 + 9), q = 1 - (d / CUT) ** 4; if (q <= 0) continue; const w = (l.f || 1) * o * d ** -DEC * q * q, n = (j * W + i) * 4;
      S[n] += w; S[n + 1] += w * (tutta ? -dx : lx - cx); S[n + 2] += w * l.y; S[n + 3] += w * (tutta ? -dz : lz - cz);
    }
    yield;
  }
  const D = tLume.image.data, h = THREE.DataUtils.toHalfFloat, Q = uLumeA.x * 4, r0 = tutta ? 0 : uLumeA.z;
  for (let j = 0; j < Hh; j++) { const a = (r0 + j) * Q; for (let i = 0, b = j * W * 4; i < W * 4; i++) { const v = S[b + i]; D[a + i] = v ? h(v) : 0; } if (!tutta) tLume.addUpdateRange(a, W * 4); if (j % 40 === 39) yield; }
  if (tutta) tLume.clearUpdateRanges(); else { uLume.x = cx; uLume.y = cz; }
  tLume.needsUpdate = true;
}
