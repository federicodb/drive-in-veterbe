// Mezzi di trasporto di oggi: utilitaria, compatta, SUV, furgone e moto naked.
// Ogni carrozzeria e' un'unica mesh con un solo materiale: colore per vertice + attributo k
// (x = quota vernice, y = rugosita', z = metallo, w = luce: 1 anteriore, 2 posteriore).
// La flotta (traffico + parcheggiate) e' istanziata, con due livelli di dettaglio.
import { VISTA } from './merge.js';
import * as THREE from 'three';
import { siedi } from './people.js';
import { LUCE, GLSL_LUCE } from './luce.js';
import { mettiCasco } from './casco.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

// ---- materiali logici: [colore, vernice, rugosita', metallo, luce]
const MT = {
  cielo: [0x8b8a85, 0, .95, 0, 0], grigio: [0x2b2d30, 0, .78, 0, 0], specchio: [0xb8c4cc, 0, .04, 1, 0], giallo: [0xd9a514, 0, .4, 0, 0],
  paint: [0xffffff, 1, .30, .30, 0],
  glass: [0x0a0e11, 0, .05, 0, 0],
  gloss: [0x08090a, 0, .16, 0, 0],
  black: [0x131416, 0, .62, 0, 0],
  under: [0x050506, 0, .95, 0, 0],
  gap: [0x020202, 0, .9, 0, 0],
  tyre: [0x111214, 0, .93, 0, 0],
  alloy: [0xaeb3b8, 0, .30, .85, 0],
  alloyD: [0x33363a, 0, .42, .8, 0],
  disc: [0x74777a, 0, .38, .9, 0],
  chrome: [0xd3d7db, 0, .12, 1, 0],
  lens: [0x9aa4ab, 0, .06, .25, 0],
  head: [0xf4f7fa, 0, .10, 0, 1],
  tail: [0x5e0407, 0, .12, 0, 2],
  glyph: [0x3c3e41, 0, .5, 0, 0],
  amber: [0x9a4a0a, 0, .16, 0, 0],
  plate: [0xb9bbb9, 0, .42, 0, 0],
  plateB: [0x12308a, 0, .42, 0, 0],
  metal: [0x5b6066, 0, .36, .85, 0],
  frame: [0x8d1712, 0, .34, .35, 0],
  gold: [0xa9782a, 0, .28, .9, 0],
  seat: [0x18181a, 0, .74, 0, 0],
  jacket: [0x23282e, 0, .66, 0, 0],
  jacketB: [0x555d66, 0, .7, 0, 0],
  jeans: [0x1f2c40, 0, .88, 0, 0],
  boot: [0x191614, 0, .6, 0, 0],
  glove: [0x141416, 0, .7, 0, 0]
};
for (const k in MT) MT[k] = { c: rgb(MT[k][0]), k: MT[k].slice(1) };

// ---- costruttore: accumula superfici con normali lisce e materiale per faccia
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; }
  vert(p, n, m) {
    const M = MT[m];
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(...M.c); this.k.push(...M.k);
    return this.p.length / 3 - 1;
  }
  // griglia P[i][j]; mat(i,j) o nome; wrapJ chiude il giro; out(p) punto interno per orientare le facce
  grid(P, mat, { wrapJ = false, out = null, mirror = false, flat = false, flip = false } = {}) {
    const I = P.length, J = P[0].length, N = P.map(r => r.map(() => V()));
    const a = V(), b = V(), f = V(), ctr = V(), jn = wrapJ ? J : J - 1;
    const F = [];
    let vote = 0;
    for (let i = 0; i + 1 < I; i++) for (let j = 0; j < jn; j++) {
      const j2 = (j + 1) % J, A = P[i][j], B = P[i + 1][j], C = P[i + 1][j2], D = P[i][j2];
      f.crossVectors(a.subVectors(C, A), b.subVectors(D, B));
      F.push([i, j, j2, f.clone()]);
      N[i][j].add(f); N[i + 1][j].add(f); N[i + 1][j2].add(f); N[i][j2].add(f);
      if (out) { ctr.copy(A).add(B).add(C).add(D).multiplyScalar(.25); vote += f.dot(a.subVectors(ctr, typeof out === 'function' ? out(ctr) : out)); }
    }
    const s = (vote < 0) !== flip ? -1 : 1;
    for (const r of N) for (const v of r) { v.multiplyScalar(s); if (v.lengthSq() < 1e-14) v.set(0, 1, 0); v.normalize(); }
    const seen = new Map();
    const get = (i, j, m, fn, sx) => {
      const key = flat ? null : i + ',' + j + ',' + m + ',' + sx;
      if (key && seen.has(key)) return seen.get(key);
      const q = P[i][j], n = (flat ? fn : N[i][j]).clone();
      if (mirror && Math.abs(q.x) < 1e-5) { n.x = 0; n.normalize(); }
      const id = this.vert({ x: q.x * sx, y: q.y, z: q.z }, { x: n.x * sx, y: n.y, z: n.z }, m);
      if (key) seen.set(key, id);
      return id;
    };
    for (const [i, j, j2, fv] of F) {
      if (fv.lengthSq() < 1e-14) continue;
      const m = typeof mat === 'function' ? mat(i, j) : mat;
      if (!m) continue;
      const fn = fv.clone().multiplyScalar(s).normalize();
      for (const sx of mirror ? [1, -1] : [1]) {
        const A = get(i, j, m, fn, sx), B = get(i + 1, j, m, fn, sx), C = get(i + 1, j2, m, fn, sx), D = get(i, j2, m, fn, sx);
        (s * sx > 0) ? this.i.push(A, B, C, A, C, D) : this.i.push(A, C, B, A, D, C);
      }
    }
    return this;
  }
  // tubo/arto tra piu' punti con raggi diversi, estremita' arrotondate
  tube(pts, rs, m, seg = 10, sx = 1, sz = 1) {
    const L = pts.length, R = Array.isArray(rs) ? rs : pts.map(() => rs), rows = [];
    let u = V(1, 0, 0);
    const ring = (c, d, r) => {
      if (Math.abs(d.dot(u)) > .97) u = V(0, 0, 1);
      const w = V().crossVectors(d, u).normalize(), q = V().crossVectors(w, d).normalize();
      return Array.from({ length: seg }, (_, k) => { const t = k / seg * Math.PI * 2; return c.clone().addScaledVector(q, Math.cos(t) * r * sx).addScaledVector(w, Math.sin(t) * r * sz); });
    };
    const dir = i => V().subVectors(pts[Math.min(L - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    const d0 = dir(0), d1 = dir(L - 1), caps = seg > 6 ? [1.45, 1.0, .5] : [1.35, .6];
    for (const t of caps) rows.push(ring(pts[0].clone().addScaledVector(d0, -Math.sin(t) * R[0]), d0, Math.cos(t) * R[0]));
    for (let i = 0; i < L; i++) rows.push(ring(pts[i], dir(i), R[i]));
    for (const t of [...caps].reverse()) rows.push(ring(pts[L - 1].clone().addScaledVector(d1, Math.sin(t) * R[L - 1]), d1, Math.cos(t) * R[L - 1]));
    const nearest = p => { let b = pts[0], bd = 1e9; for (let i = 0; i + 1 < L; i++) for (let t = 0; t <= 1; t += .25) { const q = pts[i].clone().lerp(pts[i + 1], t), e = q.distanceToSquared(p); if (e < bd) { bd = e; b = q; } } return b; };
    return this.grid(rows, m, { wrapJ: true, out: nearest });
  }
  // corpo a sezioni superellittiche: S = [[z, y, semiLarghezza, semiAltezza, esponente?], ...]
  loft(S, m, { seg = 18, M = null, x = 0 } = {}) {
    const rows = [], first = S[0], last = S[S.length - 1];
    const ring = ([z, y, w, h, e = 2.6], k = 1) => Array.from({ length: seg }, (_, i) => {
      const t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const p = V(x + Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * w * k, y + Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * h * k, z);
      return M ? p.applyMatrix4(M) : p;
    });
    rows.push(ring(first, .02), ring(first, .7)); for (const q of S) rows.push(ring(q)); rows.push(ring(last, .7), ring(last, .02));
    const cs = S.map(q => { const p = V(x, q[1], q[0]); return M ? p.applyMatrix4(M) : p; });
    return this.grid(rows, typeof m === 'function' ? (i, j) => m(i - 2, j / seg) : m, { wrapJ: true, out: p => cs.reduce((b, q) => q.distanceToSquared(p) < b.distanceToSquared(p) ? q : b, cs[0]) });
  }
  box(cx, cy, cz, hx, hy, hz, m, rx = 0, ry = 0, rz = 0) {
    const M = new THREE.Matrix4().compose(V(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)), c = V(cx, cy, cz);
    const q = (a, b, d, e) => { const P = [[a, b], [e, d]].map(r => r.map(v => V(v[0] * hx, v[1] * hy, v[2] * hz).applyMatrix4(M))); this.grid(P, m, { flat: true, out: c }); };
    for (const s of [-1, 1]) {
      q([s, -1, -1], [s, 1, -1], [s, 1, 1], [s, -1, 1]); q([-1, s, -1], [1, s, -1], [1, s, 1], [-1, s, 1]); q([-1, -1, s], [1, -1, s], [1, 1, s], [-1, 1, s]);
    }
    return this;
  }
  // solido di rotazione attorno all'asse x: prof = [[x, r], ...]
  lathe(prof, m, seg = 28, cx = 0, cy = 0, cz = 0) {
    const rows = prof.map(([x, r]) => Array.from({ length: seg }, (_, k) => { const t = k / seg * Math.PI * 2; return V(cx + x, cy + Math.cos(t) * r, cz + Math.sin(t) * r); }));
    const mx = prof.reduce((s, q) => s + q[0], 0) / prof.length, mr = (Math.max(...prof.map(q => q[1])) + Math.min(...prof.map(q => q[1]))) / 2, o = V();
    const ring = Math.min(...prof.map(q => q[1])) > .02 && prof[0][0] !== prof[prof.length - 1][0] && prof.length > 4;
    return this.grid(rows, m, { wrapJ: true, out: p => { if (!ring) return o.set(cx + mx - .001, cy, cz); const d = Math.hypot(p.y - cy, p.z - cz) || 1; return o.set(cx + mx, cy + (p.y - cy) / d * mr, cz + (p.z - cz) / d * mr); } });
  }
  geometry(dx = 0, dy = 0, dz = 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('k', new THREE.Float32BufferAttribute(this.k, 4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(this.p.length / 3 * 2).map((_, i) => i % 2 ? .0009 : .9991), 2)); // texel bianco dell'atlante
    g.setIndex(this.i);
    if (dx || dy || dz) g.translate(dx, dy, dz);
    return g;
  }
}

// ---- libreria di carrozzerie (tools/blender/mezzi.py): geometrie + atlante con la maschera della vernice nell'alfa
const BIANCO = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); BIANCO.needsUpdate = true;
// scala vera: tetto senza antenna; Golf e SUV sono modellati con le sospensioni affondate e si rialzano di `su` metri
const TETTO = { punto: { H: 1.45 }, renegade: { H: 1.72 }, golf: { H: 1.41, su: .055 }, suv: { H: 1.59, su: .06 } };
// Nella libreria questi due sono modellati un po' di traverso: l'asse del corpo (coda, sella, scudo) è ruotato rispetto alle ruote. Misurato sulle mezzerie a fette: [pendenza, scarto a z = 0]
const STORTI = { vespa: [-.066, .017], scooter: [-.118, .031] };
let atlante = BIANCO; export const CARR = {}, atlanteDi = {};
/** parco: libreria con tinta fissa per vertice nel secondo colore (vetri, plastiche, fanali). */
export function useCarLibrary(gltf, parco = false) {
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => {
    if (o.userData?.stili) for (const [k, v] of Object.entries(JSON.parse(o.userData.stili))) STYLES[k] = { ...v, glb: true, parco, ...TETTO[k] };
    if (!o.isMesh) return;
    if (parco) { atlanteDi.parco ||= o.material.map; atlanteDi.parco.anisotropy = 16; } else if (atlante === BIANCO) { atlante = o.material.map; atlante.anisotropy = 16; }
    const G = o.geometry, g = new THREE.BufferGeometry(), n = G.attributes.position.count, f = (a, k) => { const q = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) q[i * k + j] = a.getComponent(i, j); return new THREE.BufferAttribute(q, k); };
    g.setAttribute('position', f(G.attributes.position, 3)); g.setAttribute('normal', f(G.attributes.normal, 3)); g.setAttribute('uv', f(G.attributes.uv, 2));
    // COLOR_0 = (vernice, ruvidità, luce/2: .5 anteriore, 1 posteriore)
    const c = f(G.attributes.color, 3).array, K = new Float32Array(n * 4), C = new Float32Array(n * 3).fill(1);
    for (let i = 0; i < n; i++) { const vetro = c[i * 3] < .5 && c[i * 3 + 1] < .075; K.set([c[i * 3], c[i * 3 + 1], 0, c[i * 3 + 2] * 2], i * 4); if (vetro) C.set([.018, .024, .028], i * 3); }
    if (parco) C.set(f(G.attributes.color_1, 3).array);
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('k', new THREE.BufferAttribute(K, 4)); g.setIndex(G.index.clone());
    g.applyMatrix4(o.matrixWorld); { const su = TETTO[(o.name || o.parent.name).slice(0, -2)]?.su; if (parco && su) g.translate(0, su, 0); } const st = STORTI[(o.name || o.parent.name).slice(0, -2)]; if (parco && st) { g.translate(-st[1], 0, 0); g.rotateY(-Math.atan(st[0])); } if (/^punto_/.test(o.name || o.parent.name)) { // sigle vere in rilievo sul portellone: via
      const I = g.index.array, P = g.attributes.position, T = [], v = [V(), V(), V()]; for (let i = 0; i < I.length; i += 3) { for (let q = 0; q < 3; q++) v[q].fromBufferAttribute(P, I[i + q]); const x = Math.abs(v[0].x + v[1].x + v[2].x) / 3, y = (v[0].y + v[1].y + v[2].y) / 3, z = (v[0].z + v[1].z + v[2].z) / 3, a = v[1].sub(v[0]).cross(v[2].sub(v[0])).length() / 2; if (z < -1.2 && x > .30 && x < .57 && y > .80 && y < .95 && a < 4e-4) continue; T.push(I[i], I[i + 1], I[i + 2]); } g.setIndex(T); }
    g.computeBoundingSphere(); CARR[o.name || o.parent.name] = g;

  }); delete CARR.pandanuova_c;      // la sua forma più leggera è spiegazzata: da lontano resta la media
}

/** Forme rifinite in Blender (tools/blender/rifinisci.py): { nome: geometria } con gli attributi dei veicoli. COLOR_0 = (vernice, ruvidità, metallo, luce/2), COLOR_1 = tinta per ombra. */
export function daBlender(gltf) {
  const R = {}; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (!o.isMesh) return; const G = o.geometry, n = G.attributes.position.count, f = (a, k, m = 1) => { const q = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) q[i * k + j] = a.getComponent(i, j) * (j === 3 ? m : 1); return new THREE.BufferAttribute(q, k); }, g = new THREE.BufferGeometry();
    g.setAttribute('position', f(G.attributes.position, 3)); g.setAttribute('normal', f(G.attributes.normal, 3)); g.setAttribute('k', f(G.attributes.color, 4, 2)); g.setAttribute('color', f(G.attributes.color_1, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => i % 2 ? .0009 : .9991), 2)); g.setIndex(G.index.clone()); g.applyMatrix4(o.matrixWorld); g.computeBoundingSphere(); R[o.name in { fisso: 1, sterzo: 1, colonna: 1, integrale: 1, jet: 1 } ? o.name : o.parent.name] = g; }); return R;
}
// ---- materiale unico dei veicoli
export function vehicleMaterial(color = 0xffffff, rich = false, map = atlante) {
  const u = { uPaint: { value: new THREE.Color(color) }, uHead: { value: .5 }, uTail: { value: .06 }, uFin: { value: new THREE.Vector2() } };
  const P = { vertexColors: true, roughness: 1, metalness: 1, map };
  const m = rich ? new THREE.MeshPhysicalMaterial({ ...P, clearcoat: 1, clearcoatRoughness: .09 }) : new THREE.MeshStandardMaterial(P);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, LUCE);
    s.vertexShader = GLSL_LUCE + 'varying float vLu;attribute vec4 k;varying vec4 vK;varying vec3 vTin;varying float vSpe,vFre,vFrc,vAlt;uniform vec3 uPaint;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      {vec4 w=vec4(transformed,1.);
      #ifdef USE_BATCHING
      w=batchingMatrix*w;
      #endif
      #ifdef USE_INSTANCING
      w=instanceMatrix*w;
      #endif
      w=modelMatrix*w;vLu=luceCorpo(w.xz,1.2);}`).replace('#include <color_vertex>', `
      vAlt=position.y;vK=k;vTin=uPaint;vSpe=0.;vFre=0.;vFrc=0.;
      #ifdef USE_BATCHING_COLOR
      vec3 tb=getBatchingColor(getIndirectIndex(gl_DrawID)).rgb;vSpe=step(1.5,tb.r);tb.r-=2.*vSpe;vFre=step(1.5,tb.g);tb.g-=2.*vFre;float fr=floor(tb.b*.5+.001);tb.b-=2.*fr;vFrc=fr>2.5?1.:fr>1.5?step(position.x,-.35):fr>.5?step(.35,position.x):0.;vTin*=tb; // rosso + 2 = fari spenti (auto in sosta); verde + 2 = freni; blu + 2/4/6 = freccia sinistra/destra/quattro frecce
      #endif
      #ifdef USE_INSTANCING_COLOR
      vec3 ti=instanceColor.rgb;vSpe=step(1.5,ti.r);ti.r-=2.*vSpe;vTin*=ti; 
      #endif
      vTin=min(vTin,vec3(.70)); /* nessuna vernice bianca riflette più del 70% o poco oltre */
      vColor=vec4(color,1.);`);
    s.fragmentShader = 'varying float vLu;varying vec4 vK;varying vec3 vTin;varying float vSpe,vFre,vFrc,vAlt;uniform float uHead,uTail;uniform vec2 uFin;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `
        float lucA=dot(diffuseColor.rgb,vec3(.33)),vern=vK.x*clamp((diffuseColor.a-.12)/.86,0.,1.);
        diffuseColor.a=1.;diffuseColor.rgb*=vColor.rgb*mix(vec3(1.),vTin,vern);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vK.x>.5?mix(.55,uFin.x>0.?uFin.x:vK.y,vern):vK.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vK.x>.5?max(vK.z,uFin.y)*vern:vK.z;')
      .replace('#include <emissivemap_fragment>', `
        totalEmissiveRadiance+=(1.-vSpe)*((1.-smoothstep(.05,.3,abs(vK.w-1.)))*vec3(1.,.95,.86)*uHead*min(1.,lucA*1.6)
          +smoothstep(1.7,1.95,vK.w)*vec3(1.,.045,.02)*(uTail+vFre*2.5)*min(1.,.32+lucA*2.));
        totalEmissiveRadiance+=vFrc*max(1.-smoothstep(.05,.3,abs(vK.w-1.)),smoothstep(1.7,1.95,vK.w))*vec3(1.6,.62,.03);`)
      // il sole sulla vernice è un riflesso, non una lampada: oltre poco più della luce che batte sulla lamiera si comprime, così un cofano bianco non abbaglia
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {vec3 ir=reflectedLight.directDiffuse/max(diffuseColor.rgb*(1.-metalnessFactor),vec3(.03));float tetto=max(ir.r,max(ir.g,ir.b))*.42+.02,s0=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));
        if(s0>tetto)reflectedLight.directSpecular*=(tetto+(s0-tetto)*.06)/s0;
        #ifdef USE_CLEARCOAT
        float s1=max(clearcoatSpecularDirect.r,max(clearcoatSpecularDirect.g,clearcoatSpecularDirect.b));if(s1>tetto*2.)clearcoatSpecularDirect*=(tetto*2.+(s1-tetto*2.)*.06)/s1;
        #endif
        }`)
      // in basso, vicino alla strada e nei passaruota, arriva meno cielo
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{float oc=mix(.46,1.,smoothstep(-.2,.85,vAlt))*vLu;reflectedLight.indirectDiffuse*=oc;reflectedLight.indirectSpecular*=mix(oc,1.,.35);}')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=vern;\n#endif');
  };
  m.customProgramCacheKey = () => 'veicolo7' + (rich ? 'R' : 'S');
  m.userData.u = u;
  return m;
}
export const lampOf = u => ({ get emissiveIntensity() { return u.value; }, set emissiveIntensity(v) { u.value = v; } });

// ---- profili delle carrozzerie (metri, z avanti, terreno a y=0)
// top: [z, y] linea di mezzeria dal muso alla coda
export const STYLES = {
  city: {
    L: 3.66, W: 1.64, R: .30, wf: 1.18, wr: -1.18, track: .70, sill: .20, belt: [.93, 1.00], tumble: .30, crown: .05,
    top: [[1.83, .82], [1.72, .89], [1.35, .965], [1.02, 1.03], [.42, 1.47], [.05, 1.535], [-.9, 1.535], [-1.45, 1.49], [-1.74, 1.09], [-1.83, 1.03]],
    cowl: 1.02, roofF: .36, roofR: -1.47, tailG: -1.74, pillars: [[-.22, .05]], glass: [.93, -1.18], clad: 0, doors: [.86, -.24, -1.0], tail: 'vert'
  },
  hatch: {
    L: 4.06, W: 1.76, R: .315, wf: 1.28, wr: -1.27, track: .76, sill: .19, belt: [.88, .98], tumble: .32, crown: .055,
    top: [[2.03, .68], [1.88, .78], [1.45, .885], [1.02, .975], [.18, 1.40], [-.25, 1.46], [-.95, 1.445], [-1.55, 1.36], [-1.90, 1.05], [-2.03, .97]],
    cowl: 1.02, roofF: .10, roofR: -1.57, tailG: -1.90, pillars: [[-.32, .05]], glass: [.80, -1.36], clad: 0, doors: [.84, -.34, -1.18], tail: 'wide'
  },
  suv: {
    L: 4.28, W: 1.82, R: .345, wf: 1.32, wr: -1.31, track: .78, sill: .27, belt: [1.02, 1.09], tumble: .30, crown: .055,
    top: [[2.14, .86], [2.02, .96], [1.55, 1.045], [1.12, 1.11], [.36, 1.55], [-.05, 1.615], [-1.05, 1.60], [-1.68, 1.52], [-2.02, 1.17], [-2.14, 1.10]],
    cowl: 1.12, roofF: .30, roofR: -1.70, tailG: -2.02, pillars: [[-.30, .055], [-1.22, .06]], glass: [.98, -1.62], clad: .055, doors: [.88, -.32, -1.18], tail: 'wide'
  },
  van: {
    L: 4.95, W: 1.92, R: .335, wf: 1.62, wr: -1.50, track: .82, sill: .24, belt: [1.10, 1.16], tumble: .16, crown: .06,
    top: [[2.475, .94], [2.36, 1.05], [2.1, 1.17], [1.86, 1.27], [1.16, 1.86], [.75, 1.95], [-1.0, 1.97], [-2.25, 1.96], [-2.42, 1.92], [-2.475, 1.86]],
    cowl: 1.86, roofF: 1.10, roofR: -9, tailG: -9, pillars: [], glass: [1.72, .62], clad: 0, doors: [1.50, .52, -.85], tail: 'vert', cargo: true
  }
};

function curve(P) { // Hermite monotona, z decrescente
  const n = P.length, d = [], t = [];
  for (let i = 0; i + 1 < n; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) t.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return z => {
    if (z >= P[0][0]) return P[0][1]; if (z <= P[n - 1][0]) return P[n - 1][1];
    let i = 0; while (z < P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], s = (z - P[i][0]) / h, a = s * s, b = a * s;
    return (2 * b - 3 * a + 1) * P[i][1] + (b - 2 * a + s) * h * t[i] + (3 * a - 2 * b) * P[i + 1][1] + (b - a) * h * t[i + 1];
  };
}

export function carGeometry(name, hi = true) {
  const S = STYLES[name], B = new Builder(), Lh = S.L / 2, hw0 = S.W / 2, R = S.R, ra = R + .055;
  const top = curve(S.top), rz = .30, rc = .17;
  const beltL = z => { const t = (Lh - z) / S.L; return S.belt[0] + (S.belt[1] - S.belt[0]) * t; };
  const hw = z => { const q = cl((Math.abs(z) - (Lh - rz)) / rz, 0, 1); return hw0 * (1 - .035 * Math.pow(Math.abs(z) / Lh, 3)) * (1 - rc * (1 - Math.sqrt(Math.max(0, 1 - q * q * .985)))); };
  const crown = z => S.crown * (.55 + .45 * ss(Lh, Lh - .4, Math.abs(z)));
  const T = z => top(z);
  const rail = z => T(z) - crown(z);
  const belt = z => Math.min(beltL(z), rail(z) - .045);
  // fianco: rientra in basso, spalla piena, nervatura sotto la cintura
  const prof = (y, z) => { const t = cl((y - S.sill) / (beltL(z) - S.sill), 0, 1.1); return .945 + .055 * Math.sin(Math.min(1, t / .62) * Math.PI / 2) - .030 * Math.pow(Math.max(0, (t - .62) / .38), 1.7) + .006 * Math.exp(-Math.pow((t - .80) / .05, 2)); };
  const sideX = (z, y) => hw(z) * prof(y, z);
  const warp = p => { // muso e coda bombati in pianta e inclinati di profilo
    const s = Math.sign(p.z) || 1, e = ss(Lh - .55, Lh, Math.abs(p.z)); if (!e) return p;
    const x = Math.abs(p.x) / hw0, up = Math.max(0, p.y - .5), dn = Math.max(0, .42 - p.y);
    const lean = s > 0 ? up * up * .55 : (S.cargo ? up * .03 : up * up * .28);
    p.z -= s * e * (.13 * Math.pow(x, 2.3) * (s > 0 ? 1.15 : .8) + lean + dn * dn * 1.1);
    return p;
  };
  const arch = z => { let y = S.sill; for (const w of [S.wf, S.wr]) { const d = Math.abs(z - w); if (d < ra) y = Math.max(y, R + Math.sqrt(ra * ra - d * d)); } return y; };

  // stazioni lungo z
  const zs = new Set(), add = z => zs.add(+cl(z, -Lh, Lh).toFixed(4));
  const st = hi ? .13 : .42; for (let z = -Lh; z <= Lh; z += st) add(z);
  for (const s of [-1, 1]) for (const d of hi ? [0, .012, .045, .10, .18, rz] : [0, .06, rz]) add(s * (Lh - d));
  for (const w of [S.wf, S.wr]) { const n = hi ? 14 : 6; for (let i = 0; i <= n; i++) add(w + Math.cos(i / n * Math.PI) * ra * .9999); }
  const need = [S.cowl, S.roofF, S.roofR, S.tailG, ...S.glass, ...S.pillars.flatMap(([z, w]) => [z + w, z - w])].filter(z => z > -Lh);
  need.forEach(add);
  if (hi) for (const [a, b] of [[S.cowl, S.roofF], [S.roofR, S.tailG]]) if (b > -Lh) for (let i = 1; i < 5; i++) add(a + (b - a) * i / 5);
  // elimina stazioni quasi doppie, salvando quelle obbligate
  const keep = new Set([...need, Lh, -Lh].map(z => +z.toFixed(4)));
  let Z = [...zs].sort((a, b) => b - a); Z = Z.filter((z, i) => keep.has(z) || !Z.some((q, j) => j !== i && Math.abs(q - z) < (hi ? .012 : .03) && (keep.has(q) || j < i)));

  const low = hi ? [0, .10, .25, .45, .65, .80, .90, 1] : [0, .3, .7, 1], win = [.05, .5, .955, 1], arc = hi ? [1, .82, .6, .3, 0] : [1, .5, 0];
  const section = z => {
    const yb = arch(z), bl = belt(z), r = [], P = (x, y) => r.push(V(x, y, z));
    for (const t of low) P(sideX(z, yb + (bl - yb) * t), yb + (bl - yb) * t);
    const xb = sideX(z, bl), yr = rail(z), fr = .045, h = Math.max(0, yr - fr - bl), xr = xb - S.tumble * h - .012 * Math.min(1, h * 20);
    for (const t of win) P(xb + (xr - xb) * t, bl + h * t);
    P(xr - .012, yr - .018);
    const xe = xr - .05, c = crown(z);
    for (const s of arc) P(xe * s, yr + c * (1 - Math.pow(s, 2.5)));
    return r;
  };
  const rows = Z.map(section), nl = low.length, nw = win.length;
  const J = { win0: nl - 1, winE: nl - 1 + nw, top0: nl + nw + 1 }; // top0 = primo punto (xe) del tetto
  const inG = z => z < S.glass[0] && z > S.glass[1], pil = z => S.pillars.some(([p, w]) => Math.abs(z - p) < w);
  const mat = (i, j) => {
    const z = (Z[i] + Z[i + 1]) / 2;
    if (j < nl - 1) { const y = (rows[i][j].y + rows[i][j + 1].y) / 2; return S.clad && y < S.sill + .13 ? 'black' : 'paint'; }
    if (j < J.winE) {
      const k = j - (nl - 1); // 0 guarnizione, 1-2 vetro, 3 cornice
      if (!inG(z)) return (z >= S.glass[0] && z < S.cowl) ? 'gloss' : 'paint';
      if (k === 0) return 'black'; if (k >= 3) return 'gloss';
      return pil(z) ? 'gloss' : 'glass';
    }
    const jt = j - J.top0;
    if (jt >= 0 && ((z < S.cowl && z > S.roofF) || (z < S.roofR && z > S.tailG))) return jt === 0 && hi ? 'gloss' : 'glass';
    return 'paint';
  };
  const W = rows.map(r => r.map(p => warp(p.clone())));
  B.grid(W, mat, { mirror: true, out: p => V(0, Math.min(p.y, .8), cl(p.z, -Lh + .5, Lh - .5)) });

  // chiusure di muso e coda
  for (const e of [0, Z.length - 1]) {
    const r = rows[e], z = Z[e], cols = hi ? [1, .86, .7, .5, .25, 0] : [1, .6, 0], P = [];
    for (let j = 0; j <= J.top0; j++) P.push(cols.map(c => warp(V(r[j].x * c, r[j].y, z))));
    P.push(cols.map(c => warp(V(r[J.top0].x * c, rail(z) + crown(z) * (1 - Math.pow(c, 2.5)), z))));
    B.grid(P, (i) => S.clad && P[i][0].y < S.sill + .2 ? 'black' : 'paint', { mirror: true, out: V(0, .6, 0) });
  }
  // sottoscocca e passaruota
  B.grid(rows.map((r, i) => [W[i][0].clone(), V(r[0].x * .72, r[0].y, W[i][0].z), V(0, r[0].y, W[i][0].z)]), 'under', { mirror: true, out: V(0, 5, 0) });

  for (const w of [S.wf, S.wr]) for (const s of [-1, 1]) B.lathe([[s * (S.track - .16), ra * 1.02], [s * (S.track - .16), .001]], 'under', hi ? 20 : 10, 0, R, w); // parete interna del passaruota

  // ---- dettagli appoggiati sulla superficie vera
  const EPS = hi ? .009 : .022, E2 = hi ? .014 : .03, E3 = hi ? .019 : .034;
  const patch = (fn, nu, nv, m, off = EPS, mirror = true) => {
    const e = 1e-3, P = [];
    for (let i = 0; i <= nu; i++) { const r = []; for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, p = fn(u, v), a = fn(Math.min(1, u + e), v).sub(fn(Math.max(0, u - e), v)), b = fn(u, Math.min(1, v + e)).sub(fn(u, Math.max(0, v - e)));
      const n = a.cross(b).normalize(), o = p.clone().sub(V(0, .7, cl(p.z, -Lh + .7, Lh - .7))); if (n.dot(o) < 0) n.negate(); r.push(p.addScaledVector(n, off)); } P.push(r); }
    B.grid(P, m, { mirror, out: p => V(0, .7, cl(p.z, -Lh + .7, Lh - .7)) });
  };
  const endP = (x, y, s) => { // punto del muso (s=1) o della coda (s=-1), avvolto sull'angolo
    let z = s * Lh; const xe = sideX(z, y);
    if (Math.abs(x) > xe) { let a = Lh, b = Lh - rz; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; sideX(s * m, y) < Math.abs(x) ? a = m : b = m; } z = s * (a + b) / 2; }
    return warp(V(x, y, z));
  };
  const lerpQ = q => (u, v) => { const [a, b, c, d] = q, k = i => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v; return [k(0), k(1)]; };
  const endQ = (q, s, m, nu = 6, nv = 2, off, mir = true) => { const f = lerpQ(q); patch((u, v) => { const [x, y] = f(u, v); return endP(x, y, s); }, hi ? nu : Math.ceil(nu / 3), hi ? nv : 1, m, off, mir); };
  const sideQ = (q, m, nu = 4, nv = 4, off) => { const f = lerpQ(q); patch((u, v) => { const [z, y] = f(u, v); return warp(V(sideX(z, y), y, z)); }, hi ? nu : 1, hi ? nv : 2, m, off); };

  const nT = rail(Lh), xF = hw(Lh - .16) * .995, yL = nT - .055;   // quota fari
  const hh = name === 'hatch' ? .105 : .13;
  // fari a LED: vetro scuro, proiettore, firma luminosa
  endQ([[xF * .50, yL - hh * .82], [xF * .985, yL - hh * .55], [xF * .985, yL + .015], [xF * .52, yL - .008]], 1, 'gloss', 9, 3);
  endQ([[xF * .53, yL - hh * .74], [xF * .97, yL - hh * .48], [xF * .97, yL - hh * .34], [xF * .53, yL - hh * .56]], 1, 'head', 9, 1, E2);
  if (hi) for (const c of [.64, .80]) endQ([[xF * (c - .05), yL - .048], [xF * (c + .05), yL - .045], [xF * (c + .05), yL - .006], [xF * (c - .05), yL - .009]], 1, 'lens', 2, 1, E2);
  // calandra, presa d'aria, targa, stemma
  endQ([[0, yL - hh * .72], [xF * .50, yL - hh * .72], [xF * .52, yL - .018], [0, yL - .022]], 1, 'gloss', 5, 2);
  endQ([[0, .27], [xF * .62, .27], [xF * .55, .43], [0, .43]], 1, 'black', 6, 2);
  if (hi) {
    for (const y of [.31, .35, .39]) endQ([[0, y], [xF * .57, y], [xF * .57, y + .008], [0, y + .008]], 1, 'gap', 5, 1, E2);
    endQ([[xF * .72, .29], [xF * .93, .31], [xF * .92, .40], [xF * .74, .40]], 1, 'black', 4, 2);
    endQ([[xF * .77, .33], [xF * .86, .335], [xF * .86, .37], [xF * .77, .37]], 1, 'lens', 2, 1, E2);
    endQ([[0, yL - .065], [.045, yL - .065], [.045, yL - .025], [0, yL - .025]], 1, 'chrome', 1, 1, E3);
  }
  const plate = (y, s) => { // targa italiana 520x110 con bande blu
    endQ([[0, y - .055], [.225, y - .055], [.225, y + .055], [0, y + .055]], s, 'plate', 1, 1, E2);
    endQ([[.225, y - .055], [.26, y - .055], [.26, y + .055], [.225, y + .055]], s, 'plateB', 1, 1, E2);
    if (hi) for (const x of [0, .044, .108, .152]) endQ([[x - .015, y - .032], [x + .015, y - .032], [x + .015, y + .032], [x - .015, y + .032]], s, 'glyph', 1, 1, E3);
  };
  plate(.49, 1);
  // coda
  const yT = Math.min(rail(-Lh), S.cargo ? 1.25 : 9), xR = hw(-Lh + .16) * .995;
  if (S.tail === 'vert') {
    const a = S.cargo ? .72 : .66, b = S.cargo ? 1.28 : yT - .01;
    endQ([[xR * .80, a], [xR * .985, a], [xR * .985, b], [xR * .82, b]], -1, 'tail', 4, 5);
    endQ([[xR * .82, a + (b - a) * .40], [xR * .98, a + (b - a) * .40], [xR * .98, a + (b - a) * .56], [xR * .82, a + (b - a) * .56]], -1, 'lens', 3, 1, E2);
  } else {
    endQ([[xR * .48, yT - .135], [xR * .985, yT - .165], [xR * .985, yT - .03], [xR * .48, yT - .055]], -1, 'tail', 8, 3);
    endQ([[xR * .60, yT - .115], [xR * .80, yT - .125], [xR * .80, yT - .095], [xR * .60, yT - .085]], -1, 'lens', 3, 1, E2);
    endQ([[0, yT - .10], [xR * .48, yT - .10], [xR * .48, yT - .085], [0, yT - .085]], -1, 'tail', 4, 1);
  }
  endQ([[0, .25], [xR * .84, .27], [xR * .80, .38], [0, .40]], -1, 'black', 8, 2);
  plate(S.cargo ? .52 : name === 'city' ? .74 : .70, -1);
  if (hi) {
    endQ([[xR * .70, .42], [xR * .90, .42], [xR * .90, .455], [xR * .70, .455]], -1, 'tail', 3, 1);
    if (!S.cargo) { endQ([[0, .575], [xR * .76, .575], [xR * .76, .582], [0, .582]], -1, 'gap', 6, 1); endQ([[0, yT - .18], [.05, yT - .18], [.05, yT - .145], [0, yT - .145]], -1, 'chrome', 1, 1, E2); }
    else {
      endQ([[0, .45], [.006, .45], [.006, 1.84], [0, 1.84]], -1, 'gap', 1, 10);
      endQ([[.10, 1.28], [xR * .72, 1.28], [xR * .69, 1.68], [.10, 1.68]], -1, 'glass', 4, 4);
      endQ([[.05, .95], [.17, .95], [.17, .99], [.05, .99]], -1, 'black', 2, 1, E3);
    }
  }
  // fiancata: giunti porta, maniglie, sottoporta, codolini
  const gapV = (z, a, b, w = .0045) => sideQ([[z + w, a], [z - w, a], [z - w, b], [z + w, b]], 'gap', 1, 7);
  const gapH = (y, a, b) => sideQ([[a, y], [b, y], [b, y + .007], [a, y + .007]], 'gap', 8, 1);
  if (hi) {
    const yb = S.sill + .10, [d0, d1, d2] = S.doors, bl = z => belt(z) - .004;
    gapV(d0, yb, bl(d0)); gapV(d1, yb, bl(d1)); if (d2 !== undefined) gapV(d2, Math.max(yb, arch(d2) + .02), bl(d2));
    gapH(yb, d0, d1); if (d2 !== undefined) gapH(yb, d1, Math.max(d2, S.wr + ra + .02));
    for (const z of S.cargo ? [d1 + .16, d2 + 1.2] : [d1 + .15, d2 + .15]) { const y = beltL(z) - .115; B.tube([V(sideX(z, y) + .018, y, z - .075), V(sideX(z, y) + .018, y, z + .075)], .0105, S.cargo ? 'black' : 'paint', 6); B.tube([V(-sideX(z, y) - .018, y, z - .075), V(-sideX(z, y) - .018, y, z + .075)], .0105, S.cargo ? 'black' : 'paint', 6); }
    sideQ([[S.wf - ra - .03, S.sill + .002], [S.wr + ra + .03, S.sill + .002], [S.wr + ra + .03, S.sill + .055], [S.wf - ra - .03, S.sill + .055]], 'black', 10, 1);
    if (S.cargo) for (const [a, b] of [[.30, -.70], [-1.0, -2.1]]) gapH(1.02, a, b); // nervature del vano di carico
  }
  { const w = S.clad || .014, n = hi ? 20 : 8, a0 = Math.asin(cl((S.sill - R) / ra, -1, 1));
    for (const z0 of [S.wf, S.wr]) patch((u, v) => { const t = a0 + (Math.PI - 2 * a0) * u, r = ra + w * v, y = Math.max(S.sill, R + Math.sin(t) * r), z = z0 + Math.cos(t) * r; return warp(V(sideX(z, y), y, z)); }, n, 1, 'black', EPS); }
  // specchietti
  for (const s of [-1, 1]) {
    const z = S.glass[0] - .10, y = beltL(z) + .075, x = sideX(z, beltL(z)) + .085;
    B.loft([[z + .055, y, .055, .045], [z + .03, y, .088, .066], [z - .03, y, .092, .070], [z - .045, y, .088, .066]], i => i > 2 ? 'glass' : 'paint', { seg: hi ? 12 : 6, x: s * x });
    if (hi) B.box(s * (x - .095), y - .055, z, .045, .014, .025, 'black');
  }
  if (hi) {
    if (name === 'suv') for (const s of [-1, 1]) B.tube([V(s * .60, 1.535, .08), V(s * .605, 1.585, -.08), V(s * .605, 1.572, -1.30), V(s * .59, 1.50, -1.52)], .014, 'black', 6);
    if (!S.cargo) B.tube([V(0, top(-1.2) - .01, -1.2), V(0, top(-1.2) + .045, -1.30)], [.022, .006], 'black', 6);
    // tergicristalli
    for (const x of [-.42, .12]) { const p = (z, dx) => V(x + dx, top(z) + .012 - crown(z) * Math.pow(Math.abs(x + dx) / .62, 2.5), z); B.tube([p(S.cowl - .03, 0), p(S.cowl - .07, .25), p(S.cowl - .11, .46)], .006, 'gap', 4); }
  }
  return B.geometry();
}

// ruota destra (faccia esterna verso +x)
export function wheelGeometry(R = .30, hi = true) {
  const B = new Builder(), w = .098, r0 = R * .655, n = hi ? 36 : 14;
  B.lathe([[-w, r0], [-w * 1.04, R * .80], [-w * .94, R * .955], [-w * .55, R], [w * .55, R], [w * .94, R * .955], [w * 1.04, R * .80], [w, r0], [-w, r0]], 'tyre', n);
  B.lathe([[w * .93, r0 * 1.01], [w * 1.03, r0 * .99], [w * .98, r0 * .93], [w * .55, r0 * .90], [-w * .8, r0 * .88]], 'alloyD', n);
  B.lathe([[w * .10, r0 * .9], [w * .10, .001]], 'under', hi ? 20 : 10);
  if (hi) B.lathe([[w * .16, r0 * .68], [w * .24, r0 * .68], [w * .24, r0 * .30]], 'disc', 24);
  // cinque razze doppie
  const ns = 5, P = (a, r, t, x) => V(x, Math.cos(a) * r - Math.sin(a) * t, Math.sin(a) * r + Math.cos(a) * t);
  for (let i = 0; i < ns; i++) for (const o of hi ? [-1, 1] : [0]) {
    const a = i / ns * Math.PI * 2 + o * .16, wd = hi ? .0135 : .03, rows = [];
    for (const [r, x, k] of [[r0 * .16, w * .80, 1.15], [r0 * .55, w * .90, 1], [r0 * .95, w * .99, .95]]) rows.push([P(a, r, -wd * k * 1.25, w * .45), P(a, r, -wd * k, x), P(a, r, wd * k, x), P(a, r, wd * k * 1.25, w * .45)]);
    B.grid(rows, (_, j) => j === 1 ? 'alloy' : 'alloyD', { flat: true, out: p => V(w * .3, p.y, p.z) });
  }
  B.lathe([[w * .5, r0 * .27], [w * .92, r0 * .25], [w * .97, r0 * .15], [w * .97, .001]], 'alloy', hi ? 20 : 8);
  return B.geometry();
}

// Auto del giocatore: assale e carreggiata coincidono con il telaio fisico (terreno a -0.57)
export function playerCar(color) {
  const m = vehicleMaterial(color, true), G = new THREE.Group(), g = CARR.util_a ? CARR.util_a.clone() : carGeometry('city', true), wg = wheelGeometry(.30, true);
  const mk = (geo, dy) => { const o = new THREE.Mesh(dy ? geo.clone().translate(0, dy, 0) : geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const body = new THREE.Group(); body.add(mk(g, -.57)); G.add(body);
  const wheels = [0, 1, 2, 3].map(i => { const w = new THREE.Group(), o = mk(wg); if (i % 2 === 0) o.rotation.y = Math.PI; w.add(o); return w; });
  const lod = { b: [body.children[0].geometry, null], w: [wg, null] };
  const setDetail = hi => { // fase 05: mesh ad alta densità ↔ versione semplificata
    if (!hi && !lod.b[1]) { lod.b[1] = (CARR.util_b ? CARR.util_b.clone() : carGeometry('city', false)).translate(0, -.57, 0); lod.w[1] = wheelGeometry(.30, false); }
    const i = hi ? 0 : 1; body.children[0].geometry = lod.b[i]; for (const w of wheels) w.children[0].geometry = lod.w[i];
  };
  return { G, body, wheels, setDetail, geometrie() { setDetail(false); const b = lod.b[1]; setDetail(true); return [lod.b[0], b]; }, tail: lampOf(m.userData.u.uTail), lamp: lampOf(m.userData.u.uHead), mats: [m] };
}

// Ombra di contatto morbida sotto i veicoli
let blobTex = null;
export function contactShadow(w, l, opacity = 1) {
  if (!blobTex) {
    // buio pieno sotto la scocca; fuori sfuma in mezzo metro, quanto la carrozzeria copre il cielo a chi sta lì accanto (misure in metri su un'auto di 1,9 x 4,15)
    const n = 128, d = new Uint8Array(n * n * 4);
    for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) { const a = Math.abs(x / (n - 1) * 2 - 1) * 1.45 - .60, b = Math.abs(y / (n - 1) * 2 - 1) * 2.575 - 1.70, q = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - .32, f = 1 - ss(-.12, .52, q); d[k + 3] = 242 * f * (.35 + .65 * f); }
    blobTex = new THREE.DataTexture(d, n, n); blobTex.magFilter = blobTex.minFilter = THREE.LinearFilter; blobTex.needsUpdate = true;
  }
  return { geo: new THREE.PlaneGeometry(w * 2.9 / 1.9, l * 5.15 / 4.15).rotateX(-Math.PI / 2), mat: new THREE.MeshBasicMaterial({ map: blobTex, opacity, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) };
}

/** Ombra a terra di un due ruote: ovale e sfumata fino a zero, senza spigoli. Sta nel gruppo del mezzo ma resta stesa sul suolo anche in piega, in impennata e in salto. */
let ovale = null;
// Alone largo, più il buio stretto fra le due gomme
const trameOvali = () => {
  if (!ovale) { const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) { const a = x / (n - 1) * 2 - 1, b = y / (n - 1) * 2 - 1, t = Math.max(0, 1 - Math.hypot(a, b) * 1.04), g = Math.max(0, 1 - Math.hypot(a * 2.6, Math.max(0, Math.abs(b) - .52) * 3.4)); d[k + 3] = 255 * (1 - (1 - .72 * t * t * (3 - 2 * t)) * (1 - .8 * g * g * (3 - 2 * g))); } ovale = new THREE.DataTexture(d, n, n); ovale.magFilter = ovale.minFilter = THREE.LinearFilter; ovale.needsUpdate = true; } return ovale; };
export function ombraDueRuote(w, l, forza = .8) {
  trameOvali();
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.9, l * 1.28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ovale, opacity: forza, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), inv = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'); o.renderOrder = 1;
  /** G già in posizione; y verso; pend pendenza del suolo; suolo quota sotto il mezzo; su quanto è impennato (rad) */
  o.userData.stendi = (G, y, pend, suolo, su = 0) => { const alto = Math.max(0, G.position.y - suolo); inv.copy(G.quaternion).invert(); o.quaternion.setFromEuler(e.set(-pend, y, 0)).premultiply(inv); const z = -.5 * Math.min(1, Math.max(0, su) * 1.6), k = 1 - .45 * Math.min(1, Math.abs(su)); o.position.set(Math.sin(y) * z, suolo - G.position.y + .014 + z * Math.sin(pend), Math.cos(y) * z).applyQuaternion(inv); o.scale.set(1 + alto * .3, 1, k + alto * .2); o.material.opacity = forza / (1 + alto * 1.8) * (.75 + .25 * k); };
  return o;
}

// ---- flotta: un disegno solo per tutte le carrozzerie di uno stesso atlante (BatchedMesh), uno per le ruote, uno per le ombre a terra.
// auto = {style, color, x, y, z, yaw, pitch, rot}. L'ombra proiettata viene da una sagoma di 20 triangoli, non dalla carrozzeria.
// Le auto in sosta (migliaia) stanno in una griglia ripescata solo quando ci si è spostati di qualche metro.
function sagoma() { // due tronchi: scocca e abitacolo, in proporzioni di un'auto 1 x 1 x 1 (z avanti)
  const p = [], ix = [], tronco = (y0, y1, a0, b0, c0, a1, b1, c1) => { const n = p.length / 3; for (const [y, w, zA, zP] of [[y0, a0, b0, c0], [y1, a1, b1, c1]]) p.push(-w, y, zP, w, y, zP, w, y, zA, -w, y, zA); for (const [a, b, c, d] of [[4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]) ix.push(n + a, n + b, n + c, n + a, n + c, n + d); };
  tronco(.14, .60, .44, .49, -.49, .44, .47, -.48); tronco(.60, .97, .42, .24, -.45, .34, .02, -.36);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
/** Sagoma d'ombra dei due ruote, a misura vera (metri): ruote tonde, corpo stretto, sella, manubrio; con chi guida anche gambe, busto e testa. */
function sagomaMoto(guida) {
  const p = [], ix = [], prisma = (P, w) => { const n = p.length / 3, k = P.length; for (const x of [-w, w]) for (const [z, y] of P) p.push(x, y, z); for (let i = 1; i < k - 1; i++) ix.push(n, n + i, n + i + 1, n + k, n + k + i + 1, n + k + i); for (let i = 0; i < k; i++) { const j = (i + 1) % k; ix.push(n + i, n + k + i, n + k + j, n + i, n + k + j, n + j); } };
  const tondo = (z, y, r, w, n = 10) => prisma(Array.from({ length: n }, (_, i) => [z + r * Math.cos(i / n * 6.283), y + r * Math.sin(i / n * 6.283)]), w);
  tondo(.64, .24, .24, .05); tondo(-.62, .24, .24, .06); prisma([[-.85, .45], [-.5, .22], [.25, .2], [.32, .32], [-.05, .36], [-.12, .76], [-.82, .78]], .15); prisma([[.62, .3], [.36, 1], [.27, 1], [.42, .3]], .12); prisma([[.36, .94], [.36, 1.02], [.27, 1.02], [.27, .94]], .33);
  if (guida) { prisma([[-.38, .72], [-.38, .9], [.16, .74], [.22, .3], [.08, .3], [.02, .62]], .19); prisma([[-.42, .76], [-.14, .76], [-.06, 1.32], [-.28, 1.34]], .2); tondo(-.1, 1.52, .15, .12, 8); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
const SU_DUE = /^(scooter|scooterino|vespa|ciclomotore|(cross|enduro|motoev|sportiva)F$)/;
export function buildFleet(mobile) {
  const root = new THREE.Group(), mat = vehicleMaterial(0xffffff, false), matP = vehicleMaterial(0xffffff, false, atlanteDi.parco), names = [...new Set([...FLEET_STYLES, ...DUE_RUOTE, 'autobus', 'pulmino', 'apecar', 'scooterG', 'scooterinoG', 'vespaG', 'ciclomotoreG'].filter(k => STYLES[k] && (CARR[k + '_b'] || CARR[k + '_a'])))], MAX = mobile ? 130 : 420;
  const matI = vehicleMaterial(0xffffff, false);   // le ruote sono istanze, le scocche un lotto: con lo stesso materiale three rifaceva il programma a ogni disegno
  mat.side = matP.side = THREE.DoubleSide;                    // se fra due pannelli resta una fessura si vede l'interno dell'auto, mai lo sfondo
  for (const q of [matP, matI]) { q.userData.u.uHead = mat.userData.u.uHead; q.userData.u.uTail = mat.userData.u.uTail; }
  const far = mobile ? 110 : 230, nearD = mobile ? 9 : 16, medio = mobile ? 24 : 42, col = new THREE.Color(), ID = new THREE.Matrix4();
  const lotto = (m, geo) => { // geo: {nome: geometria}
    const V_ = Object.values(geo), o = new THREE.BatchedMesh(MAX, V_.reduce((a, g) => a + g.attributes.position.count, 0), V_.reduce((a, g) => a + g.index.count, 0), m), id = {};
    for (const k in geo) id[k] = o.addGeometry(geo[k]); const primo = id[Object.keys(geo)[0]];
    for (let i = 0; i < MAX; i++) { o.addInstance(primo); o.setVisibleAt(i, false); o.setColorAt(i, col.setHex(0xffffff)); }
    o.sortObjects = o.perObjectFrustumCulled = o.frustumCulled = false; o.receiveShadow = true; root.add(o); let prima = 0;
    return { o, id, n: 0, metti(k, M, c, spenta, freno, freccia) { if (this.n >= MAX) return false; const i = this.n++; o.setGeometryIdAt(i, id[k]); o.setMatrixAt(i, M); col.setHex(c); if (spenta) col.r += 2; if (freno) col.g += 2; if (freccia) col.b += 2 * freccia; o.setColorAt(i, col); if (i >= prima) o.setVisibleAt(i, true); return true; },
      fine() { for (let i = this.n; i < prima; i++) o.setVisibleAt(i, false); prima = this.n; o.visible = this.n > 0; } };
  };
  const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; root.add(o); return o; };
  const gruppo = parco => { const g = {}; for (const k of names) if (!!STYLES[k].parco === parco) for (const l of 'abc') { const n = CARR[k + '_' + l], q = l === 'a' && n?.attributes.position.count > 2e4 && CARR[k + '_b'] || n; if (q) g[k + l] = q; } return g; };
  const LO = lotto(mat, gruppo(false)), LP = lotto(matP, gruppo(true)), R0 = .30, wh = inst(wheelGeometry(R0, true), matI, 16), wl = inst(wheelGeometry(R0, false), matI, MAX * 2); wh.receiveShadow = wl.receiveShadow = true;
  // la sagoma si vede solo nella mappa delle ombre: nel passo normale finisce fuori campo
  const omb = inst(sagoma(), new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'void main(){discard;}', colorWrite: false, depthWrite: false }), MAX); omb.castShadow = true;
  const sh = contactShadow(1.9, 4.15), blob = inst(sh.geo, sh.mat, MAX);
  // due ruote: ombra di contatto ovale e sagoma da motorino, non quelle di un'auto rimpicciolita
  const NM = mobile ? 40 : 120, ov = inst(new THREE.PlaneGeometry(1.35, 2.35).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: trameOvali(), opacity: .8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), NM), ombM = [false, true].map(g => { const o = inst(sagomaMoto(g), omb.material, NM); o.castShadow = true; return o; }), tutte = [wh, wl, blob, omb, ov, ...ombM];
  const all = [], M = new THREE.Matrix4(), W = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = V(), ONE = V(1, 1, 1), SC = V(), HALF = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI), X = V(1, 0, 0), QX = new THREE.Quaternion(), WQ = new THREE.Quaternion();
  const put = (o, m) => { if (o.count >= o.instanceMatrix.count) return false; o.setMatrixAt(o.count++, m); return true; };
  const CELLA = 48, griglia = new Map(), vicine = []; let gx = 1e9, gz = 1e9, spente = false; const fw = V();
  return {
    root, mat, all, alta: true, add(c) { all.push(c); return c; },
    /** Auto in sosta: non si muovono, stanno in griglia. */
    fissa(c) { c.sosta = true; const k = Math.floor(c.x / CELLA) + ',' + Math.floor(c.z / CELLA); (griglia.get(k) || griglia.set(k, []).get(k)).push(c); gx = 1e9; return c; },
    /** Un'auto in sosta che viene smossa lascia la griglia; quando si riferma ci torna con fissa(). */
    libera(c) { const l = griglia.get(Math.floor(c.x / CELLA) + ',' + Math.floor(c.z / CELLA)), i = l ? l.indexOf(c) : -1; if (i >= 0) l.splice(i, 1); gx = 1e9; },
    vicinoSosta(x, z, f, R = 14) { const i = Math.floor(x / CELLA), j = Math.floor(z / CELLA); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const c of griglia.get(a + ',' + b) || []) if (Math.abs(c.x - x) < R && Math.abs(c.z - z) < R && !(spente && c.centro)) f(c); },
    centro(visibile) { spente = !visibile; gx = 1e9; },
    vede: null, danni: null, update(px, pz, dark, cam) {
      this.danni?.prima(px, pz);
      mat.userData.u.uHead.value = .35 + dark * 2.6; mat.userData.u.uTail.value = .08 + dark * 1.15;
      for (const o of tutte) o.count = 0; LO.n = LP.n = 0; let nh = 0;
      if (Math.hypot(px - gx, pz - gz) > 6) {
        gx = px; gz = pz; vicine.length = 0; const r = far + 6;
        for (let i = Math.floor((px - r) / CELLA); i <= (px + r) / CELLA; i++) for (let j = Math.floor((pz - r) / CELLA); j <= (pz + r) / CELLA; j++) for (const c of griglia.get(i + ',' + j) || []) if (!(spente && c.centro)) vicine.push(c);
      }
      // semipiano davanti alla telecamera; chi è vicino resta sempre, per la sua ombra
      let cx = 0, cz = 0, ct = -2; if (cam) { cam.getWorldDirection(fw); cx = cam.position.x; cz = cam.position.z; const l = Math.hypot(fw.x, fw.z); if (l > .35) { fw.x /= l; fw.z /= l; const h = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + .12; ct = Math.cos(Math.min(3, h)); } }
      const vis = [];
      for (const L of [all, vicine]) for (const c of L) {
        if (c.hidden) continue; const d = Math.hypot(c.x - px, c.z - pz); if (d > far) continue;
        if (d > 14 && ct > -1) { const a = c.x - cx, b = c.z - cz, l = Math.hypot(a, b); if (l > 6 && a * fw.x + b * fw.z < ct * l - 5) continue; }
        if (d > 30 && this.vede && !this.vede(c.x, c.z)) continue;
        vis.push([d, c]);
      }
      vis.sort((a, b) => a[0] - b[0]); const lampo = performance.now() % 760 < 400;
      for (const [d, c] of vis) {
        const S = STYLES[c.style], L = S.parco ? LP : LO;
        E.set(-(c.pitch || 0), c.yaw, c.roll || 0); Q.setFromEuler(E); M.compose(P.set(c.x, c.y, c.z), Q, ONE);
        const hi = d < (this.alta ? nearD * 1.35 : 10) && nh < (mobile || !this.alta ? 4 : 16), liv = hi ? 'a' : d < medio * (S.parco ? 2.4 : 1.5) * Math.max(.85, VISTA.q) || !L.id[c.style + 'c'] ? 'b' : 'c'; if (c.danno) this.danni.metti(c.danno, M, c.sosta, c.freno); else if (!L.metti(c.style + liv, M, c.color, c.sosta, c.freno, lampo ? c.freccia : 0)) continue; if (hi) nh++;
        if (!S.fermo && d < medio * 3) { SC.setScalar(S.R / R0); for (let i = S.uno ? 1 : 0; i < 4; i++) {
          const right = i % 2, fr = i < 2;
          WQ.copy(right ? QX.setFromAxisAngle(X, c.rot || 0) : QX.setFromAxisAngle(X, -(c.rot || 0))); if (!right) WQ.premultiply(HALF);
          W.compose(P.set(S.uno && fr ? 0 : (right ? 1 : -1) * S.track, S.R, fr ? S.wf : S.wr), WQ, SC).premultiply(M);
          if (!(hi && put(wh, W))) put(wl, W);
        } }
        if (SU_DUE.test(c.style)) { if (d < 75) put(ombM[c.style.endsWith('G') ? 1 : 0], M); P.set(c.x, c.y + .012, c.z); M.compose(P, Q, ONE); put(ov, M); continue; }
        if (d < 75) { W.copy(M).scale(P.set(S.fermo ? S.W * .55 : S.W * .94, S.H, S.L)); put(omb, W); }
        P.set(c.x, c.y + (S.fermo ? .012 : .025), c.z); M.compose(P, Q, ONE); M.scale(P.set(S.W / 1.9, 1, S.L / 4.15)); put(blob, M);
      }
      LO.fine(); LP.fine(); for (const o of tutte) if (o.visible = o.count > 0) o.instanceMatrix.needsUpdate = true;
    }
  };
}
// Parco circolante di una città italiana di provincia, su forme nostre (tools/blender/parco.py e nuove.py): quante su 103, STIMATE sulle quote nazionali. Molte utilitarie, poi compatte e SUV, qualche furgone, poche elaborate
// Quote riviste sulla lista delle auto e dei furgoni più probabili a Viterbo data da chi ci vive (30/12/2026): Panda e Punto davanti a tutte, poi 500, Ypsilon, Fiesta, Polo, Clio, Corsa, Yaris, C3, Sandero; SUV compatti; Ducato, Daily, Doblò, Transit, Fiorino.
// Dal 31/12/2026 circolano solo carrozzerie dalle linee vere (parco.glb e nuove.glb: tools/blender/parco.py e nuove.py), senza stemmi né nomi
const QUANTE = { pandanuova: 9, panda: 6, pandatre: 3, punto: 8, uno: 4, cinquecento: 7, p206: 5, golf: 5, micra: 4, k11: 3, smart: 4, renegade: 5, duster: 5, suv: 4, astra: 3, e90: 3, a4: 3, familiare: 2, furgone: 7, cin5e: 4, pandacross: 5, crossover: 4, multipla: 3, goccia: 2, furgoneev: 2, monovolume: 1, poligono: 1, granturismo: 1, coupe128: 1, bicilindrica: 1, a112: 2, alfa145: 2, barchetta: 1, defender: 2, giulia: 3, gtjunior: 1, iperviola: 1, lanciay: 4, microgialla: 2, mini: 3, multipla1: 2, niva: 2 }, PROPRIE = {
  goccia: [0xd6481a, 0xe9eaea, 0x5c7a8c, 0xd8a822, 0x3b6e5c, 0x8f2836],
  multipla: [0x1d5a35, 0xe9eaea, 0x74797e, 0x26486e, 0x8c2224, 0xb89c6a, 0x3d4247],
  crossover: [0x47457a, 0xb9bcbc, 0x8a5a24, 0x20242a, 0x1d5466, 0x9c2026, 0xe9eaea, 0x4c6248],
  coupe128: [0x9c1410, 0xd8b65a, 0xe6e2d6, 0x1d3f7a, 0x2a543c, 0xc45a1e],
  granturismo: [0xb0aebd, 0x16181b, 0x8c161e, 0x1c3a5e, 0xe9eaea, 0x4a5e56],
  monovolume: [0x3a322d, 0x16181b, 0xc3c7ca, 0x1f3350, 0xe9eaea, 0x5c4a3e],
  poligono: [0xa7b6c6, 0x23272c, 0xe4e5e3, 0x46687a, 0xc48a2a, 0x5e466e],
  furgoneev: [0xb9bec2, 0xe9eaea, 0x3d4247, 0x2b4a6c, 0xd8c6a2],
  a112: [0xa41c18, 0x9b8e78, 0xe6e2d6, 0x244c7a, 0xd4a632, 0x3c5e42, 0x7a3428],
  alfa145: [0xb8161a, 0x23272c, 0xc3c7ca, 0x1e3858, 0x234c38, 0x6e1f2c, 0xdcdad2],
  barchetta: [0xc2c8ce, 0xb8161a, 0x1c4484, 0xd8a61e, 0x16181b],
  defender: [0x5c6e50, 0x8b7659, 0x1d2024, 0xe6e4dc, 0x283e54, 0x7c3624, 0x9a9c94],
  giulia: [0x9c1218, 0x1a2638, 0xe9eaea, 0x20242a, 0x24528c, 0x74797e, 0x224c38],
  gtjunior: [0x9e1515, 0xd8b65a, 0xe6e2d6, 0x1f3c68, 0x284e36],
  iperviola: [0x6b48a8, 0x1b4c8c, 0xb81c24, 0xd8961c, 0x16181b, 0x286e5c],
  lanciay: [0x1e4a32, 0xe9eaea, 0x324868, 0x7a2434, 0xb4a488, 0x5c4a6e, 0x9fb4c0, 0x23272c],
  microgialla: [0xe6a818, 0x6ea8c2, 0xd45224, 0x5c8c64, 0xe9eaea, 0x9c3248],
  mini: [0x9c161e, 0x234438, 0xe9eaea, 0x245694, 0xd8a41e, 0x545860, 0xc45824, 0x16181b],
  multipla1: [0x1a5638, 0x5c7a8c, 0xc3c7ca, 0x8c2428, 0x264468, 0xd4b878, 0xe4e5e3],
  niva: [0x6c7c3e, 0xe6e2d6, 0x8c221e, 0x2c4868, 0x9c8a6a, 0x3c4438]
};
export const FLEET_STYLES = Object.entries(QUANTE).flatMap(([s, n]) => Array(n).fill(s)), ELABORATE = /tun$|^bicilindrica$/;
export const DUE_RUOTE = ['scooter', 'vespa', 'sportivaF', 'scooterino', 'ciclomotore', 'enduroF', 'vespa', 'scooterino', 'motoevF', 'scooter', 'crossF', 'vespa', 'sportivaF'];
const TINTE_DUE = {
  vespa: [0xe6e2d6, 0x8fb8a8, 0xb82424, 0x2c5a44, 0xe0b432, 0x5a88a8, 0x181a1e, 0xd65e2a, 0x7c2238, 0x223c68, 0xc8b48c, 0x9eb8c8],
  scooter: [0x23272c, 0xe9eaea, 0x74797e, 0x1f3c64, 0x8a1c1e, 0xc3c7ca, 0x3d4247, 0x285442, 0xb86824, 0x4c5e74, 0x6e2438, 0xd4c6a8],
  scooterino: [0x8c1c18, 0x1d4888, 0x2c5a42, 0xe6e2d6, 0x5c84a2, 0xd49a24, 0x242830, 0x9c3844, 0x788e74, 0xc46028],
  ciclomotore: [0x1f3860, 0x9c1c1a, 0xe6e2d6, 0x345a40, 0xd8a224, 0x5c7a8c, 0x22262a, 0xb44820],
  crossF: [0x1c56b5, 0xd45818, 0x489a34, 0xe8c418, 0xc41c1c, 0xe9eaea, 0x1e2228],
  enduroF: [0xb4221c, 0xe9eaea, 0x24589c, 0xd48e1c, 0x386a3c, 0x22262c],
  motoevF: [0xd9dcda, 0x23272c, 0x2a6c8e, 0xc4481c, 0x5c8c64, 0x8a2434],
  sportivaF: [0xb81216, 0x16181b, 0x1d62c0, 0xe9eaea, 0x449830, 0xe6a816, 0xd44c18, 0x74797e, 0x6a1c38]
};
// tinte auto reali sulle strade italiane: ~42% neutri (bianchi, argenti, grigi, neri) e ~58% colori autentici di carrozzeria; 67 voci (numero primo)
export const FLEET_COLORS = [
  0xe9eaea, 0x8a1716, 0x74797e, 0x1f385c, 0xf0efe9, 0x2c5240, 0x16181b, 0xb85220, 0xc3c7ca, 0x2f62a4,
  0xe4e5e3, 0x6e1f2c, 0x3d4247, 0xc9a868, 0x5c7e94, 0x20242a, 0xa81c22, 0xb9bcbc, 0x3e6248, 0xf0efe9,
  0x243454, 0x8c6848, 0x74797e, 0xd49c24, 0xe9eaea, 0x4e5c44, 0x16181b, 0x7a2a3e, 0xa9adb0, 0x366c88,
  0xddd8cb, 0xc44e1e, 0x54504a, 0x1e4c3a, 0xe4e5e3, 0x2b5088, 0x20242a, 0x983024, 0xc3c7ca, 0x6c826e,
  0xf0efe9, 0x4a3c58, 0x3d4247, 0xb48a54, 0x1f3350, 0x8a1716, 0xe9eaea, 0x5c6e7c, 0x16181b, 0x2c5a6c,
  0xb9bcbc, 0xc87428, 0x74797e, 0x344c34, 0xe4e5e3, 0x7e2028, 0x20242a, 0x8ca4b4, 0xa9adb0, 0x5a483c,
  0xf0efe9, 0x264c7c, 0x54504a, 0xb89c44, 0xc3c7ca, 0x3c5c4c, 0x16181b
];
const VIVE = [0xd4a418, 0xb8161c, 0x1d62b8, 0xf0efe9, 0xd4561a, 0x16181b, 0x3c8a38, 0x6c3c94, 0x248494, 0x9c1c3c], LAVORO = [0xeceded, 0xeceded, 0xf0efe9, 0xc3c7ca, 0xeceded, 0x5c7a8c, 0x2b4868, 0xd8a828, 0x8c2420, 0x3d4247];
export const fleetPick = i => { const n = FLEET_STYLES.length; let style = FLEET_STYLES[i * 29 % n]; if (!CARR[style + '_a']) { const C = FLEET_STYLES.filter(s => CARR[s + '_a']); style = C[i * 29 % C.length]; } const T = PROPRIE[style] || (ELABORATE.test(style) ? VIVE : /^(furg|fino)/.test(style) ? LAVORO : FLEET_COLORS); return { style, color: T[(i * 8 + (i / n | 0)) % T.length] }; };
// In marcia: più furgoni la mattina non serve inventarli, ma un mezzo su cinque è un motorino con chi lo guida e ogni tanto passa un'apecar; gli autobus sono solo quelli di linea, con orari e percorsi veri (trasporti.js)
const APE = [0x6f8f9a, 0x8fa39a, 0xdfe2df, 0x4d6b52, 0xb83024, 0x2c4e74, 0xd4a228, 0x5c4a3c], GUIDATI = ['scooterG', 'vespaG', 'scooterinoG', 'ciclomotoreG'];
export const trafficoPick = i => { const c = (s, L, k = i) => ({ style: s, color: L[k % L.length] }); if (i % 38 === 7 && STYLES.apecar) return c('apecar', APE, i / 38 | 0); if (i % 5 === 2) { const s = GUIDATI[(i / 5 | 0) % 4]; if (STYLES[s]) return c(s, [0x9c2424, 0xe6e2d6, 0x24426e, 0x2e5842, 0x23272c, 0xd89624, 0x6c8ea4, 0x7c2238, 0xc45824, 0x88a898, 0x4a5058, 0xc8b48c], i / 5 | 0); } return fleetPick(i * 5 + 3); };
export const duePick = i => { let style = DUE_RUOTE[i % DUE_RUOTE.length]; if (!STYLES[style]) style = 'scooter'; const T = TINTE_DUE[style]; return { style, color: T[(i / DUE_RUOTE.length | 0) % T.length] }; };

// ---- Due ruote dalla libreria: telaio, sterzo (asse inclinato), ruote, pedivella
function dueRuote(gltf) {
  const G = new THREE.Group(), body = new THREE.Group(), P = {}; G.add(body); let mat, rake = .4;
  const src = gltf.scene.clone(true); src.updateMatrixWorld(true);
  src.traverse(o => {
    if (o.userData?.rake) rake = o.userData.rake;
    if (!o.isMesh) return;
    const nome = ['telaio', 'sterzo', 'ruotaA', 'ruotaP', 'pedivella'].find(n => n === o.name || n === o.parent.name); mat ||= o.material;
    P[nome] = o; o.castShadow = o.receiveShadow = true;
  });
  // ogni parte: gruppo sul perno (coordinate del perno esportate), maglia decompressa dentro
  const PIV = {}; for (const n in P) { const o = P[n], nodo = o.name === n && o.parent.name !== n ? o : o.parent; PIV[n] = nodo.userData.perno ? V(...nodo.userData.perno) : V(); }
  const base = (n, padre, rel = V()) => { const g = new THREE.Group(); g.position.copy(PIV[n]).sub(rel); const o = P[n], M = o.matrixWorld.clone(); o.removeFromParent(); M.premultiply(new THREE.Matrix4().makeTranslation(-PIV[n].x, -PIV[n].y, -PIV[n].z)); M.decompose(o.position, o.quaternion, o.scale); g.add(o); padre.add(g); return g; };
  base('telaio', body);
  const asse = new THREE.Group(), steer = new THREE.Group(), dritto = new THREE.Group(); asse.position.copy(PIV.sterzo); asse.rotation.x = -rake; dritto.rotation.x = rake; body.add(asse); asse.add(steer); steer.add(dritto);
  const st = base('sterzo', dritto, PIV.sterzo); const wFront = base('ruotaA', dritto, PIV.sterzo), wRear = base('ruotaP', body);
  const crank = P.pedivella ? base('pedivella', body) : null;
  // raggio vero delle ruote, misurato sul modello: serve all'appoggio sul suolo
  G.updateMatrixWorld(true); const raggio = (o, n) => PIV[n].y - new THREE.Box3().setFromObject(o, true).min.y, ruote = { yA: PIV.ruotaA.y, yP: PIV.ruotaP.y, zA: PIV.ruotaA.z, RA: raggio(wFront, 'ruotaA'), zP: PIV.ruotaP.z, RP: raggio(wRear, 'ruotaP') };
  return { G, ruote, body, steer, sterzo: dritto, wFront, wRear, crank, mat, PIV, st };
}
const lampada = (r, c, e) => { const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: e, roughness: .2 }); return new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), m); };

/** Le manopole si muovono con lo sterzo: dove stanno, nello spazio di chi è in sella, a ogni angolo del manubrio. */
export function impugna(rider, sterzo, [x, y, z]) { rider.updateWorldMatrix(true, false); sterzo.updateWorldMatrix(true, false); const P = [1, -1].map(k => sterzo.worldToLocal(rider.localToWorld(V(k * x, y, z)))); return () => { rider.updateWorldMatrix(true, false); sterzo.updateWorldMatrix(true, false); return P.map(p => rider.worldToLocal(sterzo.localToWorld(p.clone()))); }; }
// Moto naked con pilota: la persona del cast è seduta con cinematica inversa su manopole e pedane
export function motoModel(gltf, persona, color = 0x1b2129) {
  const D = dueRuote(gltf), rider = new THREE.Group(); D.body.add(rider);
  const fa = lampada(.034, 0xfff2dc, .5), po = lampada(.022, 0xff1a08, .1); fa.scale.set(1.9, .8, .5); po.scale.set(2.6, .7, .6);
  fa.position.set(0, -.12, .235); D.sterzo.add(fa); po.position.set(0, .845, -.86); D.body.add(po);
  rider.add(persona.G);
  D.G.updateMatrixWorld(true);
  const mani = impugna(rider, D.sterzo, [.315, 1.03, .33]); let curvo = .42; const posa = schiena => siedi(persona, { bacino: V(0, .90, -.235), schiena: curvo = schiena === undefined ? curvo : schiena ?? .42, mani: mani(), piedi: [V(.185, .43, -.21), V(-.185, .43, -.21)], capo: -.2 }); posa();
  const h = mettiCasco(persona, D.body, color);
  return { G: D.G, ruote: D.ruote, body: D.body, steer: D.steer, wFront: D.wFront, wRear: D.wRear, rider, persona, posa, casco: h, lamp: fa.material, tail: po.material, mats: [D.mat, h.material, ...persona.mats] };
}

// Mountain bike vista da fuori: il ciclista segue pedali e manubrio
export function biciModel(gltf, persona) {
  const D = dueRuote(gltf), rider = new THREE.Group(); D.body.add(rider); rider.add(persona.G); D.G.updateMatrixWorld(true);
  const c = D.PIV.pedivella, A = .17, sella = V(0, .985, -.225), L = D.body, tmp = [V(), V(), V(), V()];
  const posa = (a, sterzo) => {
    const cs = Math.cos(sterzo), sn = Math.sin(sterzo), ax = D.PIV.sterzo;
    [1, -1].forEach((s, i) => {
      // pedale: il piede sinistro (x+) e il destro sono opposti di mezzo giro
      const t = a + (s > 0 ? 0 : Math.PI); tmp[i + 2].set(s * .125, c.y - Math.sin(t) * A + .125, c.z + Math.cos(t) * A - .10);
      const mx = s * .295, mz = -.03; tmp[i].set(ax.x + mx * cs + mz * sn, ax.y + .15, ax.z + mz * cs - mx * sn);
    });
    siedi(persona, { bacino: sella, schiena: .50, mani: [tmp[0], tmp[1]], piedi: [tmp[2], tmp[3]], capo: -.38, spazio: L });
  };
  posa(0, 0);
  // faro a LED sul manubrio: segue lo sterzo
  const faro = lampada(.030, 0xfff2dc, .3); faro.position.set(0, .07, .13); faro.scale.z = .7; D.sterzo.add(faro);
  return { ...D, rider, persona, posa, faro, mats: [D.mat, ...persona.mats] };
}
