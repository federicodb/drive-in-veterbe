// Scia dei fanali posteriori di chi guida: una suggestione, non un tratto disegnato. Un nastro morbido per fanale, con due fili più chiari dentro l'alone, che ondeggia nell'aria smossa e si sfilaccia spegnendosi.
// Compare dopo i 70 km/h, piena a 210; di giorno appena accennata. Nessun bagliore: il colore resta sotto la soglia del bloom di giorno.
// La scia non interseca mai se stessa (prova: tools/test/scia.mjs): i fili stanno dentro lo stesso nastro, i due fanali ondeggiano insieme, il nastro si stringe dove la curva è stretta o l'altro fanale è vicino,
// e finisce appena la direzione è girata di 150 gradi: una linea le cui tangenti stanno in meno di mezzo giro non può richiudersi su di sé.
import * as THREE from 'three';
const cl = (x, a, b) => x < a ? a : x > b ? b : x, dolce = (x, a, b) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mosso = (s, k) => Math.sin(s * .37 + k * 1.7) * .5 + Math.sin(s * .83 + k * 4.1) * .32 + Math.sin(s * 1.9 + k * 2.3) * .18;      // onda senza periodo che si riconosca
const GIRO = 2.6, FILI = [[.62, .05], [.42, .14]];      // giro massimo in radianti; [luce, ritardo] dei due fili
/** distanza in pianta fra p e il tratto ab */
const dist = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz, t = q > 1e-9 ? cl(((p.x - a.x) * dx + (p.z - a.z) * dz) / q, 0, 1) : 0; return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z); };
const lato = (a, b, p) => (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x), taglia = (a, b, p, q) => lato(a, b, p) * lato(a, b, q) < 0 && lato(p, q, a) * lato(p, q, b) < 0;
export function creaScie() {
  const N = 64, M = 2, pos = new Float32Array(N * 2 * M * 3), dat = new Float32Array(N * 2 * M * 4), ix = []; for (let m = 0; m < M; m++) for (let i = 0; i + 1 < N; i++) { const a = (m * N + i) * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix);
  const mat = new THREE.ShaderMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { nitro: { value: 0 } },
    vertexShader: 'attribute vec4 dat;varying vec4 v;void main(){v=dat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec4 v;uniform float nitro;float s(float x){x=max(0.,1.-x*x);return x*x;}
      void main(){float a=s(v.x),b=s((v.x-.42)/.27),c=s((v.x+.40)/.21);vec3 r=mix(vec3(1.05,.05,.025),vec3(1.2,.14,.05),a*a)*a*v.y+mix(vec3(1.05,.05,.025),vec3(1.2,.14,.05),b*b)*b*v.z+mix(vec3(1.05,.05,.025),vec3(1.2,.14,.05),c*c)*c*v.w;r=mix(r,vec3(r.r*.10+r.g*.6,r.r*.42+r.g,r.r*1.05),nitro);gl_FragColor=vec4(r,1.);}` });      // la sezione sfuma ai lati: nessun bordo
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 6; mesh.name = 'scie';
  const P = Array.from({ length: M }, () => []), C = P.map(() => Array.from({ length: N }, () => new THREE.Vector3())), W = P.map(() => new Float32Array(N)), A = P.map(() => new Float32Array(N)), qui = P.map(() => 0); let nitro = 0, forza = 0, corsa = 0, vita = .4; const d = new THREE.Vector3(), l = new THREE.Vector3(), l0 = new THREE.Vector3();
  return { mesh, get forza() { return forza; },
    /** luci: posizioni dei fanali nel mondo (vuoto = niente scia); kmh; buio 0-1 */
    update(luci, kmh, buio, cam, dt, zoro = 0) {
      nitro += (zoro - nitro) * (1 - Math.exp(-dt * 2.5)); mat.uniforms.nitro.value = nitro; buio = Math.max(buio, nitro * .75);      // Zoro: scia a LED azzurra, più lunga e larga quanto più si corre
      const meta = luci.length ? nitro > .01 ? Math.max(dolce(kmh, 70, 210), nitro * cl(kmh / 300, 0, 1)) : dolce(kmh, 70, 210) : 0; forza += (meta - forza) * (1 - Math.exp(-dt * (meta > forza ? 1.1 : 2.6))); if (forza < .004) { mesh.visible = false; for (const p of P) p.length = 0; return; }
      const durata = .09 + .34 * forza + nitro * .42 * cl(kmh / 300, 0, 1); mesh.visible = true; corsa += kmh / 3.6 * dt; let fine = durata;
      for (let m = 0; m < M; m++) { const p = P[m], q = luci[m]; for (const o of p) o.t += dt; if (q) { if (p[0] && p[0].distanceToSquared(q) > 64) p.length = 0; const n = p.length === N ? p.pop() : new THREE.Vector3(); n.copy(q); n.t = 0; n.s = corsa; p.unshift(n); }
        while (p.length && p.at(-1).t > durata) p.pop(); }
      // filo del nastro: l'aria smossa lo sposta sempre di più, con la stessa onda per i due fanali
      for (let m = 0; m < M; m++) { const p = P[m], n = p.length; qui[m] = n; for (let i = 0; i < n; i++) { const o = p[i], a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], u = cl(o.t / durata, 0, 1), apre = Math.pow(u, 1.5) * (.16 + .38 * forza), T = Math.hypot(a.x - b.x, a.z - b.z), k = T > 1e-6 ? mosso(o.s, 0) * .8 * apre / T : 0; C[m][i].set(o.x - (a.z - b.z) * k, o.y + (.15 + mosso(o.s * 1.3, 9) * .4) * apre, o.z + (a.x - b.x) * k); W[m][i] = (.07 + .08 * forza + .07 * nitro * forza) * (1 + 2.6 * u) * (1 + .3 * mosso(o.s * .7, 5)); } }
      // dove smette e quanto può essere larga
      for (let m = 0; m < M; m++) { const c = C[m], w = W[m], n = qui[m]; A[m].fill(0); let giro = 0, su = 0, giu = 0, ang = null, passo = 0, da = 0;
        for (let i = 1; i < n; i++) { const dx = c[i].x - c[da].x, dz = c[i].z - c[da].z, L = Math.hypot(dx, dz); A[m][i] = giro; if (L < .03) continue; const a = Math.atan2(dz, dx); if (ang !== null) { const s = Math.atan2(Math.sin(a - ang), Math.cos(a - ang)), R = Math.min(L, passo) / Math.max(1e-4, Math.abs(s)); giro += s; su = Math.max(su, giro); giu = Math.min(giu, giro); for (let j = da; j <= i; j++) w[j] = Math.min(w[j], R * .3); if (da) w[da - 1] = Math.min(w[da - 1], R * .3); if (su - giu > GIRO) { fine = Math.min(fine, P[m][da].t); break; } } ang = a; passo = L; da = i; A[m][i] = giro; }
        for (let i = 0; i + 1 < n; i++) for (let j = i + 2; j < n; j++) if (Math.abs(A[m][j] - A[m][i]) > 1.4) { const D = dist(c[j], c[i], c[i + 1]) * .42; w[i] = Math.min(w[i], D); w[i + 1] = Math.min(w[i + 1], D); w[j] = Math.min(w[j], D); }
      }
      // i due nastri: ogni tratto dista dall'altro almeno la somma delle due mezze larghezze, oppure la scia finisce prima
      for (let m = 0; m < M; m++) { const c = C[m], e = C[1 - m], n = qui[m], k = qui[1 - m]; for (let i = 0; i + 1 < n; i++) for (let j = 0; j < k; j++) { const D = dist(e[j], c[i], c[i + 1]), w = D * .42; W[m][i] = Math.min(W[m][i], w); W[m][i + 1] = Math.min(W[m][i + 1], w); W[1 - m][j] = Math.min(W[1 - m][j], w);
        if (D < .12 || j + 1 < k && taglia(c[i], c[i + 1], e[j], e[j + 1])) fine = Math.min(fine, Math.max(P[m][i + 1].t, P[1 - m][D < .12 ? j : j + 1].t)); } }
      vita = Math.min(fine, vita + dt * 1.2);      // si accorcia subito, si riallunga piano
      for (let m = 0; m < M; m++) { const c = C[m], n = qui[m]; let ferma = 0; while (ferma < n && P[m][ferma].t < vita) ferma++; l0.set(0, 0, 0);      // ultimo punto buono
        for (let i = 0; i < N; i++) { const j = m * N + i, k = j * 6, e2 = j * 8, x = Math.min(i, ferma - 1), o = c[Math.max(0, x)]; dat[e2] = -1; dat[e2 + 4] = 1; if (ferma < 2) { pos.fill(-999, k, k + 6); dat.fill(0, e2 + 1, e2 + 4); dat.fill(0, e2 + 5, e2 + 8); continue; }
          d.subVectors(c[Math.max(0, x - 1)], c[Math.min(ferma - 1, x + 1)]); const D = o.distanceTo(cam.position), L = Math.hypot(d.x, d.z); if (L > 1e-3) l.set(-d.z / L, 0, d.x / L); else l.copy(l0); l0.copy(l);      // nastro steso in piano: una figura piana che non si incrocia resta tale da qualunque punto la si guardi
          const h0 = P[m][x], u = cl(h0.t / Math.max(.02, vita), 0, 1), w = W[m][x], base = i < ferma - 1 ? (1 - u) ** 1.9 * forza * dolce(D, 1.4, 5) * (.2 + .7 * buio) : 0;
          const luce = (rit, K) => dolce(u, rit * .2 - .02, rit + .10) * cl(1 - (.25 + .75 * u) * (.5 - .9 * mosso(h0.s * 1.1, K + 13)), 0, 1) * base;      // e la spezza a tratti
          const e = [luce(0, m * 7) * .22, luce(FILI[0][1], m * 7 + 3) * FILI[0][0], luce(FILI[1][1], m * 7 + 6) * FILI[1][0]];
          for (const s of [0, 1]) { const h = k + s * 3, z = s ? w : -w; pos[h] = o.x + l.x * z; pos[h + 1] = o.y + l.y * z; pos[h + 2] = o.z + l.z * z; for (let q = 0; q < 3; q++) dat[e2 + s * 4 + 1 + q] = e[q]; } } }
      g.attributes.position.needsUpdate = g.attributes.dat.needsUpdate = true;
    } };
}
