// Luce dei lampioni cotta in una mappa a terra attorno al giocatore: tutti i lampioni accesi insieme, fermati dai muri, al prezzo di una sola lettura per pixel.
// Ogni punto conserva la somma delle intensità e la posizione media (pesata) delle lampade: basta per direzione, diffusione e riflesso sul bagnato.
import * as THREE from 'three';

const N = 320, LATO = 400, CUT = 38, DEC = 1.55, RAGGI = 64;
// oggetti semplici e texture che "si clona da sola": così tutti i materiali leggono gli stessi valori (UniformsUtils.clone copierebbe)
export const uLume = { x: 1e6, y: 0, z: LATO, w: 0 };                       // centro x,z · lato · intensità
export const tLume = new THREE.DataTexture(new Uint16Array(N * N * 4), N, N, THREE.RGBAFormat, THREE.HalfFloatType);
tLume.minFilter = tLume.magFilter = THREE.LinearFilter; tLume.clone = function () { return this; }; tLume.needsUpdate = true;

// fari di chi circola: per ognuno (x,y,z,intensità) (direzione x,z, dove si ferma, pendenza). Si sommano in una luce sola per pixel, come i lampioni.
export const NFARI = 6, uFari = new Float32Array(NFARI * 8);
// LED attorno ai 4000 K visti da un occhio già abituato alla sera (STIMATO: la stampa locale parla solo di luce «fredda»)
export const LED = [1, .84, .63];

export const LUME_GLSL = `
 if(uLume.w>0.){mat3 vm=transpose(mat3(viewMatrix));vec3 wp=cameraPosition-vm*vViewPosition,wn=vm*normal;
  if(uFari[0].w>0.){vec3 fd=vec3(0.);float fw=0.;
   for(int i=0;i<${NFARI};i++){vec4 a=uFari[i*2],b=uFari[i*2+1];if(a.w<=0.)break;vec3 q=wp-a.xyz;float av=dot(q.xz,b.xy);if(av<.15||av>b.z+1.)continue;
    float an=(q.x*b.y-q.z*b.x)/av,el=q.y/av-b.w;                                   // anabbagliante: ventaglio largo, taglio netto poco sotto l'orizzonte
    float E=a.w*(exp(-an*an*9.)+.18*exp(-an*an*1.6))*mix(.035,1.,smoothstep(.006,-.022,el))*mix(.10,1.,smoothstep(-.30,-.035,el))/(dot(q,q)+2.)*smoothstep(b.z+1.,b.z-.5,av)*smoothstep(46.,30.,av);
    fw+=E;fd-=normalize(q)*E;}
   if(fw>.0005){IncidentLight faro;faro.visible=true;faro.color=vec3(1.,.93,.80)*fw;faro.direction=normalize((viewMatrix*vec4(fd,0.)).xyz);RE_Direct(faro,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}
  vec2 mu=(wp.xz+wn.xz*.55-uLume.xy)/uLume.z+.5;
  if(max(abs(mu.x-.5),abs(mu.y-.5))<.5){vec4 lm=texture2D(tLume,mu);if(lm.x>.0004){vec3 dl=vec3(lm.y/lm.x+uLume.x,lm.z/lm.x,lm.w/lm.x+uLume.y)-wp;float r2=dot(dl.xz,dl.xz),h2=max(dl.y*dl.y,6.);
   IncidentLight luce;luce.visible=true;luce.color=vec3(${LED.map(v => v.toFixed(3))})*(uLume.w*mix(.10,1.,smoothstep(-1.2,.5,dl.y))*lm.x*pow((r2+9.)/(r2+h2),${(DEC / 2).toFixed(3)}));luce.direction=normalize((viewMatrix*vec4(dl,0.)).xyz);
   reflectedLight.indirectDiffuse+=material.diffuseColor*vec3(${LED.map(v => (v * .035).toFixed(4))})*uLume.w*lm.x;                 // rimbalzo fra selciato e facciate: il lato in ombra non è mai nero
   RE_Direct(luce,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}}
`;

/** Cottura a passi: yield frequenti, la si porta avanti pochi millesimi per fotogramma. solido(x,z) = c'è un muro. */
export function* cuociLume(lampade, cx, cz, solido) {
  const S = new Float32Array(N * N * 4), p = LATO / N, lim = new Float32Array(RAGGI + 1);
  for (const l of lampade) {
    const lx = l.x + (l.n ? l.n.x * .25 : 0), lz = l.z + (l.n ? l.n.z * .25 : 0); if (Math.abs(lx - cx) > LATO / 2 + CUT || Math.abs(lz - cz) > LATO / 2 + CUT) continue;
    for (let k = 0; k < RAGGI; k++) { const a = (k / RAGGI) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); let d = 1; while (d < CUT && !solido(lx + c * d, lz + s * d)) d += 1; lim[k] = d + 1.2; } lim[RAGGI] = lim[0];
    const i0 = Math.max(0, Math.floor((lx - CUT - cx) / p + N / 2)), i1 = Math.min(N - 1, Math.ceil((lx + CUT - cx) / p + N / 2)), j0 = Math.max(0, Math.floor((lz - CUT - cz) / p + N / 2)), j1 = Math.min(N - 1, Math.ceil((lz + CUT - cz) / p + N / 2));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = (i + .5 - N / 2) * p + cx - lx, dz = (j + .5 - N / 2) * p + cz - lz, r2 = dx * dx + dz * dz; if (r2 > CUT * CUT) continue;
      const r = Math.sqrt(r2), f = ((Math.atan2(dz, dx) / (Math.PI * 2) + 1) % 1) * RAGGI, k = f | 0, lm = lim[k] + (lim[k + 1] - lim[k]) * (f - k), o = Math.min(1, Math.max(0, (lm - r) / 1.4 + .5)); if (!o) continue;
      const d = Math.sqrt(r2 + 9), q = 1 - (d / CUT) ** 4; if (q <= 0) continue; const w = (l.f || 1) * o * d ** -DEC * q * q, n = (j * N + i) * 4;
      S[n] += w; S[n + 1] += w * (lx - cx); S[n + 2] += w * l.y; S[n + 3] += w * (lz - cz);
    }
    yield;
  }
  const D = tLume.image.data, h = THREE.DataUtils.toHalfFloat; for (let i = 0; i < S.length; i++) { D[i] = S[i] ? h(S[i]) : 0; if (i % 60000 === 59999) yield; }
  tLume.needsUpdate = true; uLume.x = cx; uLume.y = cz;
}
