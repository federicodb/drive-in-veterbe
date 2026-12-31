// Gomme che strisciano: segni a terra, fumo, polvere, sassolini e spruzzi. Ogni ruota ha la sua storia: presa che va e viene, calore che sale e si disperde.
import * as THREE from 'three';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); export const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }; const caso = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Rumore morbido a una dimensione, 0..1: la stessa ruota non ripete mai lo stesso disegno. */
export const onda = (x, seme = 0) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return caso(i + seme * 57.3) * (1 - k) + caso(i + 1 + seme * 57.3) * k; };

/** Nastri continui di gomma o di solco: larghi quanto la ruota striscia di traverso, sfumati ai capi, consumati dal tempo. */
export function segniGomme(n = 1800) {
  const p = new Float32Array(n * 12), d = new Float32Array(n * 16), g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < n; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('dati', new THREE.BufferAttribute(d, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
  const T = { value: 0 }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, uniforms: { T },
    vertexShader: 'attribute vec4 dati;varying vec4 k;void main(){k=dati;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',      // forza (negativa = terra), lato -1..1, metri percorsi, nascita
    fragmentShader: `varying vec4 k;uniform float T;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      void main(){
        float s=abs(k.y),terra=step(k.x,0.),fitto=1.-smoothstep(.25,.9,fwidth(k.z)*9.);
        float a=abs(k.x)*(1.-smoothstep(.72,1.,s+.22*(vn(vec2(k.z*5.,k.y*2.))-.5)))*(1.-smoothstep(70.,130.,T-k.w));
        a*=mix(.62+.38*smoothstep(.25,.75,s),1.,terra);                                                     // le spalle del battistrada segnano più del centro
        a*=.5+.8*vn(vec2(k.y*4.+7.,k.z*.9))*mix(1.,.55+.9*vn(vec2(k.y*7.,k.z*9.)),fitto);                      // strie lunghe e grana dell'asfalto
        if(a<.004)discard;gl_FragColor=vec4(mix(vec3(.02,.02,.022),vec3(.10,.075,.05),terra),min(a,.85));
      }` });
  const o = new THREE.Mesh(g, m), U = new Map(); o.frustumCulled = false; let i = 0, da = n, a = -1;
  const quad = (L, N) => { const k = i * 12, j = i * 16; p.set(L.b, k); p.set(N.b, k + 6); for (let q = 0; q < 4; q++) { const S = q < 2 ? L : N; d[j + q * 4] = S.s; d[j + q * 4 + 1] = q % 2 ? 1 : -1; d[j + q * 4 + 2] = S.m; d[j + q * 4 + 3] = T.value; } da = Math.min(da, i); a = Math.max(a, i); i = (i + 1) % n; };
  return { o, T,
    /** q punto a terra, muso {x,z}, s forza 0..1, largo metri, terra: solco invece di gomma */
    add(id, q, muso, s, largo = .16, terra = false) {
      const L = U.get(id); if (s < .02) { if (L) { if (L.s && L.dir) { const w = L.w, e = { b: [], s: 0, m: L.m + .25 }, x = L.x + L.dir.x * .25, z = L.z + L.dir.z * .25; e.b = [x - w.x, L.y, z - w.z, x + w.x, L.y, z + w.z]; quad(L, e); } U.delete(id); } return; }
      const y = q.y + .03; if (!L) { U.set(id, { x: q.x, y, z: q.z, m: 0, s: 0, b: null }); return; }
      const dx = q.x - L.x, dz = q.z - L.z, l = Math.hypot(dx, dz); if (l < .2) return; if (l > 3.5) { U.delete(id); return; }
      const dir = { x: dx / l, z: dz / l }, c = Math.abs(dir.x * muso.x + dir.z * muso.z), t = Math.sqrt(Math.max(0, 1 - c * c)), W = (largo * c + (largo * .4 + .16) * t) / 2, w = { x: -dir.z * W, z: dir.x * W };
      if (!L.b) L.b = [L.x - w.x, L.y, L.z - w.z, L.x + w.x, L.y, L.z + w.z];
      const N = { x: q.x, y, z: q.z, m: L.m + l, s: terra ? -s : s, b: [q.x - w.x, y, q.z - w.z, q.x + w.x, y, q.z + w.z], dir, w }; quad(L, N); U.set(id, N);
    },
    passo(dt) { T.value += dt; if (a < da) return; for (const [A, k] of [[g.attributes.position, 12], [g.attributes.dati, 16]]) { A.clearUpdateRanges(); A.addUpdateRange(da * k, (a - da + 1) * k); A.needsUpdate = true; } da = n; a = -1; } };
}

/** Una ruota che tocca terra. k: quanto striscia 0..1; il resto — presa a strappi, calore, fumo, solchi — nasce qui. */
export function creaGomme({ polveri, segni, mobile }) {
  const R = new Map(), folto = mobile ? .5 : 1; let semi = 1; const v3 = new THREE.Vector3(), q3 = new THREE.Vector3();
  const getta = (E, id, quanti, dt, f) => { E[id] = (E[id] || 0) + quanti * folto * dt * (.4 + 1.2 * Math.random()); while (E[id] >= 1) { E[id]--; f(); } };
  return {
    /** { p, muso, v m/s, vx, vz velocità del mezzo, k, fondo, wet, largo, dt, gira: la ruota slitta sotto potenza, ardore: quanto in fretta si scalda (1), fumo: quanto ne fa (1) } */
    ruota(id, r) {
      let E = R.get(id); if (!E) R.set(id, E = { seme: semi++, m: 0, k: 0, caldo: 0 });
      const { p, v, dt } = r, terra = /erba|sterrato/.test(r.fondo), pietra = /basol|lastr|pietra/.test(r.fondo), bagnato = r.wet > .5, corre = Math.max(v, r.gira ? 5 * r.k : 0); E.m += corre * dt;
      const presa = .62 * onda(E.m * .45, E.seme) + .38 * onda(E.m * 2.1, E.seme + 9), vuole = cl(r.k * (.55 + .9 * presa)); E.k += (vuole - E.k) * (1 - Math.exp(-dt * (vuole > E.k ? 16 : 8))); const k = E.k;
      E.caldo = cl(E.caldo + (terra || bagnato ? 0 : k ** 1.5 * Math.min(1, corre / 9) * 3 * (r.ardore || 1) * dt) - (.2 + .3 * (1 - k)) * dt, 0, 1.25);
      // a terra
      const salta = k < .5 && presa < .3, s = terra ? ss(.12, .7, k) * .5 : bagnato || salta ? 0 : ss(.1, .85, k) * (.22 + .5 * presa) * (pietra ? .6 : 1); segni.add(id, p, r.muso, v > .4 ? s : 0, r.largo, terra);
      const dietro = (a, lato, su) => v3.set(r.vx * a + (Math.random() - .5) * lato, su, r.vz * a + (Math.random() - .5) * lato), punto = () => q3.set(p.x - r.vx * dt * Math.random(), p.y, p.z - r.vz * dt * Math.random());
      if (bagnato) {
        if (v > 3) getta(E, 'acqua', (v - 3) * 2.2 + k * v * 3, dt, () => polveri.emit(punto(), dietro(.35 * Math.random(), .8 + v * .05, .5 + Math.random() * (.6 + v * .07)), 'acqua', 1, null, { grande: .5 + Math.random() * .9 }));
      } else if (terra) {
        if (v > 2.2 || k > .2) getta(E, 'terra', (Math.max(0, v - 2) * .9 + k * corre * 3.4) * (.35 + 1.3 * onda(E.m * .3, E.seme + 21)), dt, () => polveri.emit(punto(), dietro(.12 + .25 * Math.random(), .9, .15 + Math.random() * (.35 + k * .8)), r.fondo === 'erba' ? 'zolla' : 'polvere', 1, null, { grande: .55 + Math.random() * (.7 + k * .8), denso: .35 + .45 * Math.random() + k * .4 }));
        if (k > .25) getta(E, 'sassi', k * corre * 1.6, dt, () => polveri.emit(punto(), dietro(r.gira ? -.35 - Math.random() * .3 : .5 + Math.random() * .5, 1.8, .8 + Math.random() * 2.2), 'sasso', 1, null, { grande: .5 + Math.random() }));
      } else {
        const f = ss(.10, .75, E.caldo);      // prima un velo, poi la nuvola; quando la gomma molla ne resta un filo
        if (f > .02) getta(E, 'fumo', f * (4 + 95 * k * (.35 + 1.1 * presa)) * Math.sqrt(r.fumo || 1), dt, () => { const g = Math.random(); polveri.emit(punto(), dietro(r.gira ? -.1 - .1 * g : .08 + .3 * g, .5 + 1.1 * k, .08 + .5 * Math.random() * f), 'fumo', 1, null, { grande: (.4 + 1.1 * g * g) * (.55 + .75 * f), denso: (.25 + .5 * Math.random()) * (.35 + .6 * f) * (r.fumo || 1), dura: .55 + 1.1 * Math.random() + .5 * f }); });
        if (pietra && v > 9 && r.asciutto !== false) getta(E, 'velo', (v - 9) * .10, dt, () => polveri.emit(punto(), dietro(.2, .6, .12), 'polvere', 1, null, { grande: .7, denso: .22 }));
      }
      return k;
    }
  };
}
