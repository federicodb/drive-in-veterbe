// Luce del cielo cotta lungo i muri (tools/cielo, T4): quanta volta si vede a 3, 7 e 13 metri da terra. La leggono facciate, persone e mezzi; dove manca tutti tornano al calcolo approssimato.
import * as THREE from 'three';
const N = 400, vuota = () => { const t = new THREE.DataTexture(new Uint8Array(N * N * 4), N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
export const LUCE = { tMu: { value: null }, uMu: { value: new THREE.Vector4(1e6, 0, 320, 0) } }; let davanti = LUCE.tMu.value = vuota(), dietro = vuota();
/** Entra una finestra nuova; restituisce la memoria di quella vecchia, da riusare. */
export function mettiLuce(dati, ox, oz) { const v = dietro.image.data; dietro.image.data = dati; dietro.needsUpdate = true; [davanti, dietro] = [dietro, davanti]; LUCE.tMu.value = davanti; LUCE.uMu.value.set(ox, oz, 320, globalThis.__senzaLuce ? 0 : 1); return v; }
export function spegniLuce() { LUCE.uMu.value.w = 0; }
// parete: metà volta è sempre coperta dal muro stesso, quindi il massimo è 1/2. Il rimbalzo fra le case (riflessione media 0,45) schiarisce i vicoli.
export const GLSL_LUCE = `uniform sampler2D tMu;uniform vec4 uMu;
float dentroMu(vec2 p){vec2 q=abs(p-uMu.xy)/uMu.z;return uMu.w*(1.-smoothstep(.45,.49,max(q.x,q.y)));}
float voltaMu(vec2 p,float h){vec3 m=textureLod(tMu,(p-uMu.xy)/uMu.z+.5,0.).rgb;float z=clamp(m.r-(m.g-m.r)*.6,m.r*.5,m.r);
 return h<3.?mix(z,m.r,max(h,0.)/3.):h<7.?mix(m.r,m.g,(h-3.)/4.):h<13.?mix(m.g,m.b,(h-7.)/6.):mix(m.b,max(m.b,.5),smoothstep(13.,22.,h));}
float luceParete(vec2 p,float h){float v=min(1.,voltaMu(p,h)*2.06);v=v/(1.-.45*(1.-v));return .12+.88*pow(v,.85);}
float luceCorpo(vec2 p,float h){float d=dentroMu(p);if(d<=0.)return 1.;float v=voltaMu(p,h);v=v/(1.-.45*(1.-v));return mix(1.,.45+.55*v,d);}
`;
