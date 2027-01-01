// Monti e colline veri attorno alla città (tools/carta/orizzonte.py: Copernicus DEM GLO-30 ed ESA WorldCover).
// Fino a 17 km è una rete con le quote vere, ferma al suo posto: girando per Viterbo la Palanzana si sposta davanti al Cimino come dal vero. Oltre, tre crinali per distanza (Soratte, Amiata, Terminillo…).
import * as THREE from 'three';
import { calendario } from './stagioni.js';

export async function caricaOrizzonte() {
  try {
    const r = await fetch((import.meta.env?.BASE_URL ?? '/') + 'data/viterbo-orizzonte.bin'); if (!r.ok) throw Error(r.status); const b = await r.arrayBuffer(), v = new DataView(b);
    if (v.getUint32(0, true) !== 0x315a524f) throw Error('formato'); const NA = v.getUint16(4, true), NR = v.getUint16(6, true), FA = v.getUint16(8, true), NF = v.getUint16(10, true); let o = 12; const prendi = (T, n) => { const a = new T(b.slice(o, o + n * T.BYTES_PER_ELEMENT)); o += a.byteLength; return a; };
    const raggi = prendi(Float32Array, NR), y = prendi(Int16Array, NA * NR), fasce = [...Array(NF)].map(() => ({ an: prendi(Int16Array, FA), d: prendi(Uint16Array, FA), h: prendi(Uint16Array, FA) })), suolo = prendi(Uint8Array, NA * NR);
    return { NA, NR, FA, raggi, y, fasce, suolo };
  } catch (e) { console.warn('orizzonte non disponibile:', e.message); return null; }
}
/** Quota vera della campagna (x est, z sud), NaN dentro il primo anello, dove comanda il rilievo della città. */
export const quotaOrizzonte = ({ NA, NR, raggi, y }) => (x, z) => { const r = Math.hypot(x, z); if (r < raggi[0]) return NaN; let i = 0; while (i < NR - 2 && raggi[i + 1] < r) i++; const f = Math.min(1, (r - raggi[i]) / (raggi[i + 1] - raggi[i])), a = ((Math.atan2(x, -z) / (Math.PI * 2) * NA) % NA + NA) % NA, j = Math.min(NA - 1, a | 0), t = a - j, q = i => (y[i * NA + j] * (1 - t) + y[i * NA + (j + 1) % NA] * t) / 10; return q(i) * (1 - f) + q(i + 1) * f; };
/** Boschi veri (WorldCover) appena fuori dai fogli rilevati: una pianta a 16 m per lo shader del suolo, sfumata sul confine. */
export function boschiAttorno({ NA, NR, raggi, suolo }, carta) {
  const [x0, z0, x1, z1] = carta.area, M = 800, P = 16, X = x0 - M, Z = z0 - M, w = Math.ceil((x1 - x0 + 2 * M) / P), h = Math.ceil((z1 - z0 + 2 * M) / P), D = new Uint8Array(w * h), F = (carta.griglie || [carta.griglia]).map(g => [g.x, g.z, g.x + (g.nx - 1) * g.p, g.z + (g.nz - 1) * g.p]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = X + (i + .5) * P, z = Z + (j + .5) * P, r = Math.hypot(x, z); if (r < raggi[0]) continue; let d = 1e9; for (const f of F) d = Math.min(d, Math.hypot(x - Math.max(f[0], Math.min(f[2], x)), z - Math.max(f[1], Math.min(f[3], z)))); if (d <= 0) continue; let n = 0; while (n < NR - 1 && raggi[n + 1] < r) n++; const a = Math.round((Math.atan2(x, -z) / (Math.PI * 2) * NA + NA)) % NA; if (suolo[n * NA + a] === 10) D[j * w + i] = 255 * Math.min(1, d / 90); }
  const t = new THREE.DataTexture(D, w, h, THREE.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return { t, q: new THREE.Vector4(X, Z, 1 / (w * P), 1 / (h * P)) };
}
// tinte del suolo [estate, inverno]: bosco (sui Cimini castagni, cerri e faggi: d'inverno spogli), arbusti, prato, seminativo, abitato, nudo, acqua
const TINTE = { 10: [[.055, .085, .035], [.105, .088, .068]], 20: [[.11, .12, .06], [.12, .11, .075]], 30: [[.20, .19, .09], [.10, .14, .055]], 40: [[.27, .23, .12], [.12, .14, .065]], 50: [[.25, .22, .19], [.24, .215, .19]], 60: [[.24, .22, .18], [.22, .2, .17]], 80: [[.06, .10, .13], [.07, .10, .13]], 90: [[.12, .15, .08], [.10, .12, .07]] };

export function creaOrizzonte(D, mobile, H, fogli = null) {
  const { NA, NR, FA, raggi, y, fasce, suolo } = D, root = new THREE.Group(), pa = mobile ? 2 : 1, na = NA / pa; root.name = 'orizzonte';
  const F = fogli?.length ? fogli.map(g => [g.x, g.z, g.x + (g.nx - 1) * g.p, g.z + (g.nz - 1) * g.p]) : null;
  const distFogli = (x, z) => { if (!F) return Math.hypot(x, z) - 2600; let d = 1e9; for (const f of F) d = Math.min(d, Math.hypot(x - Math.max(f[0], Math.min(f[2], x)), z - Math.max(f[1], Math.min(f[3], z)))); return d; };
  const P = new Float32Array(na * NR * 3), E = new Float32Array(na * NR * 3), I = new Float32Array(na * NR * 3), B = [], N = new Float32Array(na * NR * 3), idx = [], q = (i, j) => y[i * NA + ((j % NA) + NA) % NA] / 10, u = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < NR; i++) for (let j = 0; j < na; j++) {
    const a = j * pa / NA * Math.PI * 2, r = raggi[i], k = (i * na + j) * 3, s = Math.sin(a), c = Math.cos(a), x = s * r, z = -c * r, h = q(i, j * pa);
    // dentro i fogli rilevati (Viterbo, La Quercia, Bagnaia, Santa Barbara) la rete di sfondo sta sotto il suolo vero, risalendo dolcemente oltre il bordo: così non copre mai il panorama andando o tornando da Bagnaia
    const df = distFogli(x, z), tGi = Math.max(0, Math.min(1, df / 380)), giu = 18 * (1 - tGi * tGi * (3 - 2 * tGi));
    P.set([x, h - giu, z], k);
    const i0 = Math.max(0, i - 1), i1 = Math.min(NR - 1, i + 1), dr = (q(i1, j * pa) - q(i0, j * pa)) / (raggi[i1] - raggi[i0]), dt = (q(i, j * pa + pa) - q(i, j * pa - pa)) / (r * pa * 4 * Math.PI / NA); u.set(-dr * s - dt * c, 1, dr * c - dt * s).normalize(); N.set([u.x, u.y, u.z], k);
    B.push(suolo[i * NA + j * pa] === 10 ? 1 : 0); const t = TINTE[suolo[i * NA + j * pa]] || TINTE[30], v = .86 + .28 * (Math.sin(j * 12.9898 + i * 78.233) * 43758.5453 % 1 + 1) % 1; for (let e = 0; e < 3; e++) { E[k + e] = t[0][e] * v; I[k + e] = t[1][e] * v; }
    if (i) { const a0 = (i - 1) * na + j, a1 = (i - 1) * na + (j + 1) % na, b0 = i * na + j, b1 = i * na + (j + 1) % na; idx.push(a0, a1, b0, a1, b1, b0); }
  }
  // dentro il primo anello c'è la città: qui il suo terreno, quindici metri più basso, copre il vuoto fra dove finisce la vista della città e dove comincia la campagna
  const Pt = [...P], Nt = [...N], Et = [...E], It = [...I]; if (H) { const nc = na / 8, R = [0, 200, 400, 600, 800, 1000, raggi[0] * 1.06], base = Pt.length / 3;
    R.forEach((r, i) => { for (let j = 0; j < nc; j++) { const a = j * 8 * pa / NA * Math.PI * 2, x = Math.sin(a) * r, z = -Math.cos(a) * r; Pt.push(x, i === R.length - 1 ? q(0, j * 8 * pa) - 24 : H(x, z) - 15, z); Nt.push(0, 1, 0); B.push(0); const t = TINTE[50]; Et.push(...t[0]); It.push(...t[1]); if (i) { const a0 = base + (i - 1) * nc + j, a1 = base + (i - 1) * nc + (j + 1) % nc, b0 = a0 + nc, b1 = a1 + nc; idx.push(a0, a1, b0, a1, b1, b0); } } }); }
  const un = { uSole: { value: new THREE.Vector3(0, 1, 0) }, uLuce: { value: new THREE.Color() }, uCielo: { value: new THREE.Color() }, uAria: { value: new THREE.Color() }, uVis: { value: 16000 }, uInv: { value: 0 } };
  const VS = 'attribute vec3 cE,cI;attribute float bosco;varying float vB;varying vec2 vQ;varying vec3 vC,vN;varying float vD,vA;uniform float uInv;', FS = `varying vec3 vC,vN;varying float vD,vA,vB;varying vec2 vQ;uniform vec3 uSole,uLuce,uCielo,uAria;uniform float uVis,uInv;
    float ca(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
    float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ca(i),ca(i+vec2(1.,0.)),f.x),mix(ca(i+vec2(0.,1.)),ca(i+1.),f.x),f.y);}
    /* chiome, macchie di sempreverdi, campi: ferme sul terreno, e sfumano prima di diventare più piccole di un punto */
    vec3 veste(vec3 c){float px=max(length(dFdx(vQ)),length(dFdy(vQ))),a=1.-smoothstep(4.,14.,px),b=1.-smoothstep(25.,80.,px),g=ru(vQ/330.)*.6+ru(vQ/120.+7.)*.4;
      vec3 f=mix(c,vec3(.040,.068,.028),uInv*smoothstep(.38,.62,g)*.85);f*=1.+(ru(vQ/16.)-.5)*.9*a+(ru(vQ/60.+3.)-.5)*.45*b;
      vec2 k=floor((vQ*mat2(.88,.47,-.47,.88)+40.*(g-.5))/vec2(170.,110.));vec3 p=c*(1.+(ca(k)-.5)*.42*b)*mix(vec3(1.),vec3(1.12,1.,.84),ca(k+9.)*b)*(1.+(ru(vQ/22.)-.5)*.22*a);return mix(p,f,smoothstep(.35,.65,vB));}
    void main(){vec3 n=normalize(vN);vec3 c=(vB<-.5?vC:veste(vC))*(uLuce*max(0.,dot(n,uSole))+uCielo*(.6+.4*n.y));float t=exp(-vD/uVis)*mix(1.,mix(.12,1.,smoothstep(-.035,.030,vA)),smoothstep(5000.,13000.,vD));      /* la bruma ristagna in basso e sulla città: i crinali ne escono */gl_FragColor=vec4(mix(uAria,c,t),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`;
  const mat = o => new THREE.ShaderMaterial({ uniforms: un, vertexShader: VS + o, fragmentShader: FS, side: THREE.DoubleSide, fog: false });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pt, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nt, 3)); g.setAttribute('cE', new THREE.Float32BufferAttribute(Et, 3)); g.setAttribute('cI', new THREE.Float32BufferAttribute(It, 3)); g.setAttribute('bosco', new THREE.Float32BufferAttribute(B, 1)); g.setIndex(idx);
  // profondità propria (0..20 km), cancellata appena finito: la città si disegna sopra tutto, senza allungare il piano lontano della camera
  const rete = new THREE.Mesh(g, mat('void main(){vB=bosco;vQ=position.xz;vC=mix(cE,cI,uInv);vN=normal;vec4 v=viewMatrix*vec4(position,1.);vD=length(v.xyz);vA=(vD<1.?0.:dot(position-cameraPosition,vec3(0.,1.,0.))/vD);gl_Position=projectionMatrix*v;gl_Position.z=-1.000476*v.z-60.0143;}'));
  const pp = [], pe = [], pi = [], pn = [], ii = []; [...fasce].reverse().forEach(f => { const base = pp.length / 3;
    for (let j = 0; j <= FA; j++) { const k = j % FA, a = k / FA * Math.PI * 2, d = f.d[k] * 10, an = f.an[k] / 1e5, neve = Math.max(0, Math.min(1, (f.h[k] - 1350) / 450)); for (const h of [-.03, an]) { pp.push(Math.sin(a) * d, h * d, -Math.cos(a) * d); pn.push(-Math.sin(a) * .8, .6, Math.cos(a) * .8); pe.push(.09, .11, .07); const m = neve * (h === an ? 1 : 0); pi.push(.10 + .7 * m, .105 + .7 * m, .08 + .76 * m); } if (j < FA) { const k = base + j * 2; ii.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } });
  const g2 = new THREE.BufferGeometry(); for (const [n, a] of [['position', pp], ['normal', pn], ['cE', pe], ['cI', pi]]) g2.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g2.setIndex(ii);
  const lontani = new THREE.Mesh(g2, mat('void main(){vB=-1.;vQ=position.xz;vC=mix(cE,cI,uInv);vN=normal;vD=length(position);vA=position.y/vD;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.9999;}'));
  lontani.material.depthWrite = lontani.material.depthTest = false; lontani.renderOrder = -.6; rete.renderOrder = -.5; lontani.frustumCulled = rete.frustumCulled = false; rete.onAfterRender = r => r.clearDepth(); root.add(lontani, rete);
  const C = new THREE.Color(), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  return { root, un, /** Sole, volta e aria del momento: col sereno si vede fino al Terminillo, con la pioggia sparisce anche la Palanzana. */ update(sole, luce, cielo, nebbia, alba, a) {
    un.uSole.value.copy(sole); un.uLuce.value.copy(luce.color).multiplyScalar(luce.intensity / Math.PI); un.uCielo.value.copy(cielo.color).multiplyScalar(cielo.intensity * .9);
    un.uAria.value.copy(nebbia).multiply(C.setRGB(1.28 - .1 * alba, 1.40 - .25 * alba, 1.56 - .4 * alba)); un.uVis.value = 20000 / (1 + .8 * (a?.velo || 0) + 9 * (a?.piove || 0) + 16 * (a?.foschia || 0) + .6 * (a?.chiuso || 0));
    const g = calendario.data, n = (Date.UTC(g.getFullYear(), g.getMonth(), g.getDate()) - Date.UTC(g.getFullYear(), 0, 1)) / 864e5; un.uInv.value = 1 - sm(95, 130, n) * (1 - sm(295, 335, n));      // foglie sui Cimini: da metà aprile a novembre
  } };
}
