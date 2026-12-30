// Posa dei sampietrini: archi contrastanti, come li fa il selciatore. Ogni via ha i suoi archi: simmetrici sulla mezzeria vera,
// larghi quanto serve per riempire la carreggiata, con il colmo verso monte. Misure stimate (nessun rilievo aperto): corda 1,2-1,8 m, cubetti da ~12 cm.
// Qui si prepara la pianta delle zone di posa (angolo, mezzeria, corda, numero); gli archi li calcola lo shader punto per punto, quindi non c'è nulla che si ripeta.
import * as THREE from 'three';
export const LP = 400;                    // caselle per lato sulla finestra mobile (320 m → 0,8 m)
const TAU = Math.PI * 2;
export const mappaPosa = () => { const t = new THREE.DataTexture(new Uint8Array(LP * LP * 4), LP, LP); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };

/** Zone di posa: tratti di via quasi dritti, e piazze intere. */
export function zonePosa(strade, piazze, H) {
  const Z = []; let id = 0;
  const zona = (seg, a, mezz, w, h) => {      // a: verso di marcia della posa (verso monte); mezz: punto sulla mezzeria
    const s = seg[0], e = seg[seg.length - 1]; if (H(e[0], e[1]) < H(s[0], s[1])) a += Math.PI; a = ((Math.round(a / TAU * 256) % 256) + 256) % 256; const A = a / 256 * TAU, tr = [Math.cos(A), -Math.sin(A)];
    const n = Math.max(1, Math.round(w / 1.5)), W = Math.max(1.15, Math.min(1.85, w / n)), B = Math.round((W - 1) * 255), Wq = 1 + B / 255, x = mezz[0] * tr[0] + mezz[1] * tr[1] + (n % 2 ? Wq / 2 : 0);
    return { c: [a, Math.round(((x / Wq) % 1 + 1) % 1 * 255), B, 1 + (id++ * 97) % 255], ...h }; };
  for (const r of strade) { if (r.kind === 'steps' || r.p.length < 2) continue; let i = 0; const o = r.o || 0;
    while (i + 1 < r.p.length) { const ang = k => Math.atan2(r.p[k + 1][0] - r.p[k][0], r.p[k + 1][1] - r.p[k][1]); let a = ang(i), j = i + 1; while (j + 1 < r.p.length && Math.abs(Math.atan2(Math.sin(ang(j) - a), Math.cos(ang(j) - a))) < .22) j++;
      const s = r.p.slice(i, j + 1), A = s[0], B = s[s.length - 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); i = j; if (L < .3) continue; a = Math.atan2(B[0] - A[0], B[1] - A[1]); const nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L, q = s.map(p => [p[0] + nx * o, p[1] + nz * o]);
      Z.push(zona(s, a, [(q[0][0] + q[q.length - 1][0]) / 2, (q[0][1] + q[q.length - 1][1]) / 2], Math.max(1.2, r.w), { p: q, w: r.w / 2 })); } }
  for (const s of piazze) { const p = s.p; if (p.length < 4) continue; let m = 0, a = 0, k0 = 0; p.forEach((q, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - q[0], b[1] - q[1]); if (l > m) { m = l; a = Math.atan2(b[0] - q[0], b[1] - q[1]); k0 = i; } }); Z.push(zona([p[k0], p[(k0 + 1) % p.length]], a, p[k0], 1.62, { poli: p })); }
  for (const z of Z) { const l = z.poli || z.p, e = z.poli ? 0 : z.w + 4; z.b = [Math.min(...l.map(p => p[0])) - e, Math.min(...l.map(p => p[1])) - e, Math.max(...l.map(p => p[0])) + e, Math.max(...l.map(p => p[1])) + e]; }
  return Z;
}
const dentro = (x, z, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
export function* disegnaPosa(t, Z, ox, oz, S) {
  const D = t.image.data, K = new Float32Array(LP * LP).fill(1e9), p = S / LP, x0 = ox - S / 2 + p / 2, z0 = oz - S / 2 + p / 2; D.fill(0); let n = 0;
  for (const z of Z) { const i0 = Math.max(0, Math.ceil((z.b[0] - x0) / p)), i1 = Math.min(LP - 1, Math.floor((z.b[2] - x0) / p)), j0 = Math.max(0, Math.ceil((z.b[1] - z0) / p)), j1 = Math.min(LP - 1, Math.floor((z.b[3] - z0) / p)); if (i0 > i1 || j0 > j1) continue;
    const metti = (m, k) => { if (k < K[m]) { K[m] = k; D[m * 4] = z.c[0]; D[m * 4 + 1] = z.c[1]; D[m * 4 + 2] = z.c[2]; D[m * 4 + 3] = z.c[3]; } };
    if (z.poli) { for (let j = j0; j <= j1; j++) { if (j % 24 === 23) yield; for (let i = i0; i <= i1; i++) if (dentro(x0 + i * p, z0 + j * p, z.poli)) metti(j * LP + i, -.6); } }
    else for (let s = 0; s + 1 < z.p.length; s++) { const a = z.p[s], b = z.p[s + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, e = z.w + 4, I0 = Math.max(0, Math.ceil((Math.min(a[0], b[0]) - e - x0) / p)), I1 = Math.min(LP - 1, Math.floor((Math.max(a[0], b[0]) + e - x0) / p)), J0 = Math.max(0, Math.ceil((Math.min(a[1], b[1]) - e - z0) / p)), J1 = Math.min(LP - 1, Math.floor((Math.max(a[1], b[1]) + e - z0) / p));
      for (let j = J0; j <= J1; j++) for (let i = I0; i <= I1; i++) { const x = x0 + i * p - a[0], y = z0 + j * p - a[1], u = Math.max(0, Math.min(1, (x * dx + y * dz) / L2)), d = Math.hypot(x - dx * u, y - dz * u); if (d < e) metti(j * LP + i, d / z.w - 1); } }
    if (++n % 12 === 0) yield; }
  t.needsUpdate = true;
}

/** GLSL. `posa`: zona di quel punto, a maggioranza fra quattro caselle (confini morbidi, non a gradini). `archi`: la pietra sotto il punto. */
export const GLSL = `uniform sampler2D tP;
float ca(float a,float b,float c){vec3 v=fract(vec3(a,b,c)*vec3(.1031,.1130,.0973)+.17);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
vec4 posa(vec2 q,vec2 tremo,out float cucitura){vec2 t=((q+tremo-uO)/uS+.5)*${LP}.-.5,f=fract(t);ivec2 i=ivec2(floor(t)),M=ivec2(${LP - 1});cucitura=1.;
 vec4 a=texelFetch(tP,clamp(i,ivec2(0),M),0),b=texelFetch(tP,clamp(i+ivec2(1,0),ivec2(0),M),0),c=texelFetch(tP,clamp(i+ivec2(0,1),ivec2(0),M),0),d=texelFetch(tP,clamp(i+ivec2(1,1),ivec2(0),M),0);
 if(a==b&&a==c&&a==d)return a;vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);
 vec4 s=vec4(w.x+(a==b?w.y:0.)+(a==c?w.z:0.)+(a==d?w.w:0.),w.y+(b==a?w.x:0.)+(b==c?w.z:0.)+(b==d?w.w:0.),w.z+(c==a?w.x:0.)+(c==b?w.y:0.)+(c==d?w.w:0.),w.w+(d==a?w.x:0.)+(d==b?w.y:0.)+(d==c?w.z:0.));
 float m=max(max(s.x,s.y),max(s.z,s.w)),alt=0.;vec4 o=s.x==m?a:s.y==m?b:s.z==m?c:d;if(a!=o)alt=max(alt,s.x);if(b!=o)alt=max(alt,s.y);if(c!=o)alt=max(alt,s.z);if(d!=o)alt=max(alt,s.w);cucitura=(m-alt)*.4;return o;}
mat2 versoVia(vec4 P){float a=P.r*(255./256.)*6.2831853;return mat2(cos(a),sin(a),-sin(a),cos(a));} // mondo → (di traverso, lungo la via)
// e = metri dal giunto più vicino; id = numero della pietra; c = posizione nella pietra (m), già nel mondo; n0 = verso della pietra
void archi(vec2 q,vec4 P,vec2 onda,out float e,out float id,out vec2 c){
 bool dritto=q.x>-500.&&q.x<-436.&&q.y>226.&&q.y<286.;   // piazza San Lorenzo: selciato a corsi diritti, non ad archi (fotografie 2017-2022)
 mat2 R=dritto?mat2(0.,1.,-1.,0.):versoVia(P);float W=dritto?30.:1.+P.b,z=floor(P.a*255.+.5);vec2 u=R*q;float x=u.x-P.g*W+onda.x,y=u.y+onda.y;
 float k=floor(x/W);
 #define LX(i) ((i)+(ca(i,z,3.)-.5)*.17)*W
 if(x<LX(k))k-=1.;else if(x>=LX(k+1.))k+=1.;float x0=LX(k),x1=LX(k+1.),h=(x1-x0)*.5,l=clamp((x-x0)/h-1.,-1.,1.);
 float A=h*(.40+.14*ca(k,z,7.)+.06*sin(y*.7+k*2.1))*(dritto?0.:1.),s0=2.*A/h,co=1./sqrt(1.+s0*s0*l*l); // freccia diversa per ogni fila d'archi, e lentamente variabile
 const float PY=.118;float v=(y-A*(1.-l*l))/PY,r=floor(v);
 #define RY(i) ((i)+(ca(i,z,11.)-.5)*.26)
 if(v<RY(r))r-=1.;else if(v>=RY(r+1.))r+=1.;float v0=RY(r),v1=RY(r+1.);
 float L1=1.+s0*s0/6.,n=max(4.,floor(h*2.*L1/.121+.5)),disp=mod(r,2.),t=(l*(1.+s0*s0*l*l/6.)/L1+1.)*.5*n+disp*.5,j=floor(t),pas=h*2.*L1/n;
 #define TX(i) ((i)+(((i)<.5||(i)>n-.5)&&disp<.5?0.:(ca((i)+r*31.,k*7.+z,r)-.5)*.42))
 if(t<TX(j))j-=1.;else if(t>=TX(j+1.))j+=1.;float t0=TX(j),t1=TX(j+1.),sx=(t-t0)*pas,dx=(t1-t)*pas,mx=t-(t0+t1)*.5;
 id=ca(j+k*57.,r,z);
 if(disp>.5){if(t<=t1&&t0<.5){sx=9.;mx=t-.5;id=ca(k,r,z+5.);}else if(t1>n+.5){dx=9.;mx=t-n-.5;id=ca(k+1.,r,z+5.);}} // sullo spigolo fra due archi una pietra sola fa da chiave
 float sy=min(v-v0,v1-v)*PY*co,ex=min(sx,dx);const float T=.022;e=ex<T&&sy<T?T-length(vec2(T-ex,T-sy)):min(ex,sy);
 float sl=-s0*l*co;c=vec2(mx*pas*co-(v-(v0+v1)*.5)*PY*co*sl,mx*pas*sl+(v-(v0+v1)*.5)*PY*co*co)*R;}
`;
