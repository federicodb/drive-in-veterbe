// Scia dei fanali posteriori di chi guida: una suggestione, non un tratto disegnato. Pochi filamenti morbidi per fanale, che si aprono, ondeggiano nell'aria smossa e si sfilacciano spegnendosi.
// Compaiono dopo i 70 km/h, pieni a 210; di giorno appena accennati. Nessun bagliore: il colore resta sotto la soglia del bloom di giorno.
import * as THREE from 'three';
const cl = (x, a, b) => x < a ? a : x > b ? b : x, dolce = (x, a, b) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mosso = (s, k) => Math.sin(s * .37 + k * 1.7) * .5 + Math.sin(s * .83 + k * 4.1) * .32 + Math.sin(s * 1.9 + k * 2.3) * .18;      // onda senza periodo che si riconosca
// [spostamento di traverso, in alto, larghezza, luce, ritardo]: un alone largo e tenue più due fili sottili
const FILI = [[0, 0, 5.5, .22, 0], [.5, .3, 1.5, .62, .05], [-.6, .7, 1.1, .42, .14]];
export function creaScie() {
  const N = 40, M = 2, F = FILI.length, R = M * F, pos = new Float32Array(N * 2 * R * 3), dat = new Float32Array(N * 2 * R * 2), ix = []; for (let m = 0; m < R; m++) for (let i = 0; i + 1 < N; i++) { const a = (m * N + i) * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix);
  const mat = new THREE.ShaderMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec2 dat;varying vec2 v;void main(){v=dat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;void main(){float t=1.-v.x*v.x;t*=t;float e=v.y*t;gl_FragColor=vec4(mix(vec3(1.05,.05,.025),vec3(1.2,.14,.05),t*t)*e,1.);}' });      // la sezione sfuma ai lati: nessun bordo
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 6; mesh.name = 'scie';
  const P = Array.from({ length: M }, () => []); let forza = 0, corsa = 0; const d = new THREE.Vector3(), l = new THREE.Vector3(), v = new THREE.Vector3(), t = new THREE.Vector3();
  return { mesh, get forza() { return forza; },
    /** luci: posizioni dei fanali nel mondo (vuoto = niente scia); kmh; buio 0-1 */
    update(luci, kmh, buio, cam, dt) {
      const meta = luci.length ? dolce(kmh, 70, 210) : 0; forza += (meta - forza) * (1 - Math.exp(-dt * (meta > forza ? 1.1 : 2.6))); if (forza < .004) { mesh.visible = false; for (const p of P) p.length = 0; return; }
      const durata = .09 + .34 * forza; mesh.visible = true; corsa += kmh / 3.6 * dt;
      for (let m = 0; m < M; m++) { const p = P[m], q = luci[Math.min(m, luci.length - 1)]; for (const o of p) o.t += dt; if (q && m < luci.length) { if (p[0] && p[0].distanceToSquared(q) > 64) p.length = 0; const n = p.length === N ? p.pop() : new THREE.Vector3(); n.copy(q); n.t = 0; n.s = corsa; p.unshift(n); }
        while (p.length && p.at(-1).t > durata) p.pop();
        for (let f = 0; f < F; f++) { const [fx, fy, fw, fe, rit] = FILI[f], K = m * 7 + f * 3; for (let i = 0; i < N; i++) { const j = (m * F + f) * N + i, k = j * 6, e2 = j * 4, o = p[Math.min(i, p.length - 1)]; dat[e2] = -1; dat[e2 + 2] = 1; if (!o) { pos.fill(-999, k, k + 6); dat[e2 + 1] = dat[e2 + 3] = 0; continue; }
          const a = p[Math.max(0, Math.min(i, p.length - 1) - 1)], b = p[Math.min(p.length - 1, i + 1)]; d.subVectors(a, b); v.subVectors(cam.position, o); const D = v.length(); l.crossVectors(d, v); const L = l.length(); l.multiplyScalar(L > 1e-6 ? 1 / L : 0); t.set(-d.z, 0, d.x); const T = t.length(); t.multiplyScalar(T > 1e-6 ? 1 / T : 0);
          const u = cl(o.t / durata, 0, 1), apre = Math.pow(u, 1.5) * (.16 + .38 * forza), sx = (fx + mosso(o.s, K) * 1.1) * apre, sy = (fy * .5 + mosso(o.s * 1.3, K + 9) * .55) * apre;      // l'aria smossa sposta la luce sempre di più
          const w = (.022 + .018 * forza) * fw * (1 + 2.4 * u) * (1 + .5 * mosso(o.s * .7, K + 5)), rotto = 1 - (.25 + .75 * u) * (.5 - .9 * mosso(o.s * 1.1, K + 13));      // e la spezza a tratti
          const e = i < p.length ? dolce(u, rit * .2 - .02, rit + .10) * (1 - u) ** 1.9 * cl(rotto, 0, 1) * fe * forza * dolce(D, 1.4, 5) * (.2 + .7 * buio) : 0;
          for (const s of [0, 1]) { const h = k + s * 3, z = s ? w : -w; pos[h] = o.x + t.x * sx + l.x * z; pos[h + 1] = o.y + sy + l.y * z; pos[h + 2] = o.z + t.z * sx + l.z * z; dat[e2 + s * 2 + 1] = e; } } } }
      g.attributes.position.needsUpdate = g.attributes.dat.needsUpdate = true;
    } };
}
