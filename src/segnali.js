// Segnali di gioco ancorati al mondo: nastro del percorso sull'asfalto, traguardo, etichette dei luoghi e della meta che seguono lo sguardo.
import * as THREE from 'three';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), V = (x, y, z) => new THREE.Vector3(x, y, z);
const LARGO = { auto: .85, moto: .7, bici: .5, piedi: .34, gatto: .12 }, LUNGO = { auto: 130, moto: 130, bici: 80, piedi: 48, gatto: 16 };
export const fmt = m => m < 20 ? Math.max(1, Math.round(m)) + ' m' : m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
// i luoghi che un viterbese userebbe per orientarsi; y = altezza dell'etichetta sul terreno
const LUOGHI = [['Palazzo dei Papi', 13], ['Cattedrale di San Lorenzo', 15], ['Palazzo dei Priori', 14], ['Torre dei Priori', 34], ['Fontana Grande', 5], ['Rocca Albornoz', 15], ['Basilica di San Francesco alla Rocca', 13], ['Chiesa e Casa di S. Rosa', 14], ["Teatro dell'Unione", 14], ['Museo Civico', 9], ['Piazza San Pellegrino', 6], ['Torre del Borgognone', 22], ['Torre della bella Galiana', 16], ['Torre di San Biele', 16], ['Chiesa di San Sisto', 12], ['Chiesa della Santissima Trinità', 13], ['Sacrario dei paracadutisti', 6]];

// si tocca la pagina solo quando il valore cambia davvero: ogni scrittura, anche identica, costringe il browser a ricomporre
const testo = (e, t) => { if (e._t !== t) e.textContent = e._t = t; }, posa = (e, x, y) => { const t = `translate3d(${Math.round(x * 2) / 2}px,${Math.round(y * 2) / 2}px,0) translate(-50%,-100%)`; if (e._p !== t) e.style.transform = e._p = t; };
const vela = (e, o) => { o = Math.round(o * 20) / 20; if (e._o === o) return; e._o = o; e.style.opacity = o; e.style.visibility = o ? 'visible' : 'hidden'; };
export function creaSegnali({ scene, city, quota, H, world, RAPIER, overlay, mobile }) {
  const uT = { value: 0 };
  // ---- nastro
  const NMAX = 96, g = new THREE.BufferGeometry(), pos = new Float32Array(NMAX * 6), dat = new Float32Array(NMAX * 6), I = []; for (let i = 0; i + 1 < NMAX; i++) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('a', new THREE.BufferAttribute(dat, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, uniforms: { uT, uL: { value: 100 }, uW: { value: 1 }, uK: { value: 1 }, uD: { value: 0 }, uB: { value: 0 }, uV: { value: 0 }, uP: { value: new THREE.Vector3(0, 0, 10) } },
    // uP: di quanto chi guida è fuori dalla linea (x, z) e in quanti metri ci rientra: il nastro parte da lui e si raccorda, non salta
    vertexShader: 'attribute vec3 a;varying vec3 v;uniform vec3 uP;uniform float uD;void main(){v=a;float k=1.-smoothstep(0.,1.,clamp((a.y-uD)/uP.z,0.,1.));vec3 p=position;p.xz+=uP.xy*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    // frecce che scorrono nel verso di marcia; bordo morbido, sfuma vicino ai piedi e in fondo. uB: quanto è buio (di notte non deve abbagliare)
    fragmentShader: `varying vec3 v;uniform float uT,uL,uW,uK,uD,uB,uV;
      // verde: si può andare; ambra: curva da prendere piano; rosso: quasi fermi, o ci si arriva troppo forte per frenare
      vec3 tinta(float q){vec3 r=vec3(1.,.13,.06),g=vec3(1.,.55,.08),b=vec3(.16,.82,.38);return q<.5?mix(r,g,smoothstep(.12,.5,q)):mix(g,b,smoothstep(.5,.95,q));}
      void main(){float x=abs(v.x),d=v.y-uD;float bo=smoothstep(1.,.80,x),p=fract((v.y-uT*uW*2.4)/(uW*3.2)+x*.42),f=smoothstep(.0,.06,p)*smoothstep(.40,.34,p);
      float vis=smoothstep(uW*1.2,uW*4.,d)*smoothstep(uL,uL*.55,d);vec3 t=v.z<0.?vec3(1.,.50,.10):mix(tinta(v.z/22.),vec3(1.,.10,.05),smoothstep(1.02,1.25,uV/max(v.z,1.)));vec3 c=mix(t,t*.45+vec3(.55),f*.55);gl_FragColor=vec4(c*mix(1.5,.75,uB),bo*vis*uK*(.30+.55*f));}` });
  const nastro = new THREE.Mesh(g, mat); nastro.frustumCulled = false; nastro.visible = false; nastro.renderOrder = 60; scene.add(nastro);
  // La linea da seguire: il tracciato delle vie, levigato come la percorrerebbe chi guida bene, e per ogni punto la velocità che curva, fondo e frenata consentono. A blocchi, calcolati una volta sola.
  const PASSO = 1.5, BLOCCO = 160, BORDO = 90, LATO = { auto: 4.2, moto: 5, bici: 3 }, FRENA = { auto: 4.5, moto: 5, bici: 2.6 }, GIOCO = { auto: 1.5, moto: 1.9, bici: 1.3, piedi: .7, gatto: .3 }, INGOMBRO = { auto: 1.15, moto: .6, bici: .5, piedi: .35, gatto: .15 };
  function blocco(nav, R, b, modo) {
    const N = BLOCCO + 2 * BORDO, da = b * BLOCCO - BORDO, Q = [], X = new Float64Array(N), Z = new Float64Array(N), gio = GIOCO[modo], ing = INGOMBRO[modo]; for (let i = 0; i < N; i++) { const q = nav.libero(R, cl((da + i) * PASSO, 0, R.L)); Q.push(q); X[i] = q[0]; Z[i] = q[1]; }
    const chiuso = (x, z) => city.solidAt(x + ing, z) || city.solidAt(x - ing, z) || city.solidAt(x, z + ing) || city.solidAt(x, z - ing);
    for (let g = 0; g < 70; g++) for (let i = 2; i < N - 2; i++) { const s = (da + i) * PASSO; if (s <= PASSO * 2 || s >= R.L - PASSO * 2) continue; // molla sulla curvatura: la linea si distende, ma mai più di `gio` metri dal tracciato
      let x = X[i] + ((X[i - 1] + X[i + 1]) * 4 - X[i - 2] - X[i + 2] - 6 * X[i]) * .085 + ((X[i - 1] + X[i + 1]) / 2 - X[i]) * .30, z = Z[i] + ((Z[i - 1] + Z[i + 1]) * 4 - Z[i - 2] - Z[i + 2] - 6 * Z[i]) * .085 + ((Z[i - 1] + Z[i + 1]) / 2 - Z[i]) * .30; const dx = x - Q[i][0], dz = z - Q[i][1], d = Math.hypot(dx, dz); if (d > gio) { x = Q[i][0] + dx * gio / d; z = Q[i][1] + dz * gio / d; } X[i] = x; Z[i] = z; }
    for (let i = 0; i < N; i++) { const dx = X[i] - Q[i][0], dz = Z[i] - Q[i][1]; if (dx * dx + dz * dz > .04 && chiuso(X[i], Z[i]) && !chiuso(Q[i][0], Q[i][1])) { X[i] = Q[i][0] + dx * .25; Z[i] = Q[i][1] + dz * .25; } }
    const S = new Float32Array(N).fill(-1); if (LATO[modo]) { const max = modo === 'bici' ? 11 : 36; for (let i = 3; i < N - 3; i++) { const ax = X[i] - X[i - 3], az = Z[i] - Z[i - 3], bx = X[i + 3] - X[i], bz = Z[i + 3] - Z[i], a = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)), r = PASSO * 3 / Math.max(.004, a), gr = city.surface(X[i], Z[i]).grip; S[i] = Math.min(max, Math.max(2.8, Math.sqrt(LATO[modo] * gr * r))); } S[0] = S[1] = S[2] = S[3]; for (let i = N - 3; i < N; i++) S[i] = S[N - 4];
      for (let i = 0; i < N; i++) if ((da + i) * PASSO > R.L - 6) S[i] = Math.min(S[i], 4); for (let i = N - 2; i >= 0; i--) S[i] = Math.min(S[i], Math.sqrt(S[i + 1] ** 2 + 2 * FRENA[modo] * PASSO)); }
    return { X, Z, S, Q, da };
  }
  function linea(nav, R, s, modo) { const L = R.linee ||= new Map(), u = cl(s, 0, R.L) / PASSO, b = Math.floor(u / BLOCCO); let B = L.get(b); if (!B) L.set(b, B = blocco(nav, R, b, modo)); const k = u - B.da, i = Math.floor(k), f = k - i; return [B.X[i] + (B.X[i + 1] - B.X[i]) * f, B.Z[i] + (B.Z[i + 1] - B.Z[i]) * f, B.Q[i][2], B.S[i] + (B.S[i + 1] - B.S[i]) * f]; }
  let ultimo = 0, chiave = null, s0 = -1, ox = 0, oz = 0;
  function disegna(nav, R, d, modo) {
    const passo = LUNGO[modo] / (NMAX - 1), da = Math.floor(d / passo) * passo, n = Math.min(NMAX, Math.max(0, Math.ceil((R.L - da) / passo) + 1)); if (n < 2) { nastro.visible = false; return; }
    const P = []; for (let i = 0; i < n; i++) { const s = Math.min(R.L, da + i * passo), p = linea(nav, R, s, modo); P.push([p[0], p[1], R.vie[p[2]], s, p[3]]); }
    const w = LARGO[modo] / 2, liv = (x, z, r) => { const y = city.quota ? city.quota(x, z, r) : H(x, z); return Math.max(y, quota(x, z, y + .45, 1.2)); };
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w, nz = (b[0] - a[0]) / L * w; for (const e of [0, 1]) { const x = P[i][0] + (e ? nx : -nx), z = P[i][1] + (e ? nz : -nz), k = (i * 2 + e) * 3; pos[k] = x; pos[k + 1] = liv(x, z, P[i][2]) + .05; pos[k + 2] = z; dat[k] = e ? 1 : -1; dat[k + 1] = P[i][3]; dat[k + 2] = P[i][4]; } }
    g.setDrawRange(0, (n - 1) * 6); g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true; nastro.visible = true; mat.uniforms.uL.value = LUNGO[modo]; mat.uniforms.uW.value = LARGO[modo];
  }
  // ---- traguardo: cerchio a terra, colonna di luce sottile, rombo sospeso
  const meta = new THREE.Group(), mm = (tipo) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, uniforms: { uT, uB: mat.uniforms.uB, f: { value: 1 } }, vertexShader: 'varying vec2 u;varying vec3 p;void main(){u=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: tipo ? 'varying vec2 u;varying vec3 p;uniform float uT,uB,f;void main(){gl_FragColor=vec4(vec3(1.,.66,.28)*pow(1.-u.y,2.2)*mix(.55,.30,uB)*f,1.);}' : 'varying vec2 u;varying vec3 p;uniform float uT,uB,f;void main(){float r=length(p.xz),o=fract(uT*.55),a=smoothstep(.86,.90,r)*smoothstep(1.,.96,r)*.9+smoothstep(o-.10,o,r)*smoothstep(o+.03,o,r)*(1.-o)*.55+.05*step(r,1.);gl_FragColor=vec4(vec3(1.,.62,.22)*a*mix(1.3,.7,uB),1.);}' }), disco = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), mm(0)), col = new THREE.Mesh(new THREE.CylinderGeometry(.96, .96, 1, 32, 1, true).translate(0, .5, 0), mm(1)), rombo = new THREE.Mesh(new THREE.OctahedronGeometry(.20).scale(1, 1.5, 1), new THREE.MeshStandardMaterial({ color: 0xffa63d, emissive: 0xff8a1e, emissiveIntensity: .7, roughness: .3, flatShading: true }));
  meta.add(disco, col, rombo); meta.visible = false; scene.add(meta); let scoppio = 0;
  // ---- etichette nella pagina, agganciate a punti del mondo
  const el = (c, h = '') => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; overlay.appendChild(e); return e; };
  const pin = el('segno meta', '<i></i><b></b><span></span>'), pinB = pin.querySelector('b'), pinS = pin.querySelector('span'), pinI = pin.querySelector('i');
  const luoghi = []; for (const [n, y] of LUOGHI) { const p = city.places?.find(q => q[0] === n); if (p) luoghi.push({ n, x: p[1], z: p[2], y }); } for (const p of city.porte || []) if (p.n && !luoghi.some(l => l.n === p.n)) luoghi.push({ n: p.n, x: p.x, z: p.z, y: 9 });
  for (const l of luoghi) { l.p = V(l.x, H(l.x, l.z) + l.y, l.z); l.vede = 0; l.e = null; }
  let visti = new Set(); try { visti = new Set(JSON.parse(localStorage.getItem('viterbo-luoghi') || '[]')); } catch { /* memoria non disponibile */ }
  const v = V(0, 0, 0), ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }); let giro = 0;
  const schermo = (p, cam, W, HH) => { v.copy(p).applyMatrix4(cam.matrixWorldInverse); const dietro = v.z > -.1; v.applyMatrix4(cam.projectionMatrix); let x = v.x, y = v.y; if (dietro) { x = -x; y = -1; } return [(x * .5 + .5) * W, (.5 - y * .5) * HH, dietro]; };
  const coperto = (p, cam) => { const c = cam.position, dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, L = Math.hypot(dx, dy, dz); ray.origin = { x: c.x, y: c.y, z: c.z }; ray.dir = { x: dx / L, y: dy / L, z: dz / L }; const h = world.castRay(ray, Math.min(150, L - 7), true, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, undefined, undefined, k => !city.velo?.has(k.handle)); return !!h; };

  return {
    linea, luoghi, get scoperti() { return luoghi.filter(l => visti.has(l.n)).length; }, visto: n => visti.has(n), nastro,
    preso() { scoppio = 1; },
    nascondi() { nastro.visible = meta.visible = false; overlay.hidden = true; },
    /** b: bersaglio con .n, raggio e altezza utili; torna il nome di un luogo appena raggiunto */
    update({ dt, t, cam, p, modo, buio, nav, stato, b, raggio, W, HH, opz, vel }) {
      uT.value = t; mat.uniforms.uB.value = buio; overlay.hidden = false; let trovato = null;
      if (stato && opz.percorso) { mat.uniforms.uD.value = stato.d; ultimo -= dt;
        { const q = linea(nav, stato.R, stato.d, modo), nuova = chiave !== stato.R; let dx = p.x - q[0], dz = p.z - q[1]; const d = Math.hypot(dx, dz), m = 5; if (d > m) { dx *= m / d; dz *= m / d; } const k = nuova ? 1 : 1 - Math.exp(-dt * 7); ox += (dx - ox) * k; oz += (dz - oz) * k; mat.uniforms.uP.value.set(ox, oz, 9 + Math.hypot(ox, oz) * 2.5 + (vel || 0) * 1.1); mat.uniforms.uV.value = vel || 0; }
         if (chiave !== stato.R || Math.abs(stato.d - s0) > LARGO[modo] * 2 && ultimo <= 0) { chiave = stato.R; s0 = stato.d; ultimo = .12; disegna(nav, stato.R, stato.d, modo); } } else { nastro.visible = false; chiave = null; }
      meta.visible = !!b; scoppio = Math.max(0, scoppio - dt * 1.6);
      if (b) { const d = Math.hypot(b.x - p.x, b.z - p.z), k = raggio * (1 + scoppio * .8), alto = modo === 'gatto' ? .6 : modo === 'drone' ? 9 : 2.6; meta.position.set(b.x, b.y + .04, b.z); disco.scale.set(k, 1, k); col.scale.set(k, modo === 'gatto' ? 1.4 : modo === 'drone' ? 16 : 5, k); col.material.uniforms.f.value = cl(d / raggio - 1, 0, 1) + scoppio; const s = modo === 'gatto' ? .3 : cl(d / 22, .8, 3); rombo.position.y = alto + s * .4 + Math.sin(t * 2.2) * .07; rombo.rotation.y = t * 1.3; rombo.scale.setScalar(s);
        // la meta resta sempre sullo schermo: fuori campo scivola sul bordo e la freccia dice da che parte girarsi
        const q = V(b.x, b.y + alto + s * .95, b.z); let [x, y, die] = schermo(q, cam, W, HH); const mx = 74, su = 118, giuM = HH - 150, fuori = die || x < mx || x > W - mx || y < su || y > giuM, ang = Math.atan2(y - HH / 2, x - W / 2);
        if (fuori) { const cx = W / 2, cy = (su + giuM) / 2, dx = x - cx, dy = y - cy, f = Math.min((W / 2 - mx) / Math.max(1, Math.abs(dx)), (giuM - su) / 2 / Math.max(1, Math.abs(dy))); x = cx + dx * f; y = cy + dy * f; }
        pin.classList.toggle('bordo', fuori); pinI.style.transform = fuori ? `rotate(${ang + Math.PI / 2}rad)` : ''; testo(pinB, fmt(stato ? Math.max(d, stato.resta) : d)); testo(pinS, b.n || ''); posa(pin, x, y); pin.hidden = d < raggio * 1.2; pin._x = x; pin._y = y;
      } else pin.hidden = true;
      // luoghi: al massimo quattro, solo se si vedono davvero (un raggio per fotogramma), senza sovrapporsi
      const D = mobile ? 260 : 420, L = luoghi[giro++ % luoghi.length]; if (L) { const d = Math.hypot(L.x - p.x, L.z - p.z); L.vede = d < D && (d < 40 || !coperto(L.p, cam)) ? 1 : 0; if (d < 24 && modo !== null && !visti.has(L.n)) { visti.add(L.n); trovato = L.n; try { localStorage.setItem('viterbo-luoghi', JSON.stringify([...visti])); } catch { /* idem */ } } }
      const messi = pin.hidden ? [] : [[pin._x, pin._y]]; let n = 0; for (const l of luoghi) { l.d = Math.hypot(l.x - p.x, l.z - p.z); }
      for (const l of [...luoghi].sort((a, b) => a.d - b.d)) { let ok = opz.luoghi && l.vede && n < 4 && l.d < D && (!b || Math.hypot(l.x - b.x, l.z - b.z) > 18), x, y, die; if (ok) { [x, y, die] = schermo(l.p, cam, W, HH); ok = !die && x > 90 && x < W - 90 && y > 100 && y < HH - 170 && !messi.some(m => Math.abs(m[0] - x) < 150 && Math.abs(m[1] - y) < 44); }
        if (ok) { n++; messi.push([x, y]); if (!l.e) { l.e = el('segno luogo', '<b></b><span></span>'); l.e.firstChild.textContent = l.n; } testo(l.e.lastChild, fmt(l.d)); l.e.classList.toggle('visto', visti.has(l.n)); posa(l.e, x, y); vela(l.e, cl(1.25 - l.d / D, .35, 1)); } else if (l.e) vela(l.e, 0); }
      return trovato;
    }
  };
}
