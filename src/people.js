// Persone contemporanee con scheletro a 53 ossa (dita comprese). Modelli generati da tools/blender/persone.py.
// Una persona = una maglia skinned (tre livelli di dettaglio) e un materiale: una sola chiamata di disegno.
// Le clip sono in loco: la fase del passo arriva dalla distanza percorsa, quindi i piedi non pattinano.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { loadModel } from './assets.js';
import { LUCE, GLSL_LUCE } from './luce.js';
import { persone } from './contatto.js';

export const CAST = ['uomo1', 'uomo2', 'uomo3', 'uomo4', 'uomo5', 'uomo6', 'uomo7', 'donna1', 'donna2', 'donna3', 'donna4', 'donna5'];
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), SFERA = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.35);

// Tinta per gruppo (attributo color.r: .25 sopra, .5 sotto, .75 capelli, 1 pelle), ruvidità in color.g.
// La tinta conserva cuciture e pieghe: usa la luminanza della foto e cambia solo il colore.
// aspetto = { corte: maniche corte, corti: calzoni corti, motivo: 0 tinta unita · 1 righe · 2 quadri · 3 due toni, due: secondo colore, pelle }
function materiale(src, tinte = {}, aspetto = {}) {
  const pe = new THREE.Color(aspetto.pelle ?? 0xc08d72), du = new THREE.Color(aspetto.due ?? 0xe8e4da), u = {
    uAsp: { value: new THREE.Vector4(aspetto.corte ? 1 : 0, aspetto.corti ? 1 : 0, aspetto.motivo || 0, aspetto.coperto || 0) }, uPelle: { value: pe }, uDue: { value: du }, uZuava: { value: aspetto.zuava ? 1 : 0 },
    tSopra: { value: new THREE.Vector4(0, 0, 0, 0) }, tSotto: { value: new THREE.Vector4(0, 0, 0, 0) }, tCapelli: { value: new THREE.Vector4(0, 0, 0, 0) }
  };
  const set = (k, c, f = 1) => { if (c != null) { const q = new THREE.Color(c); u[k].value.set(q.r, q.g, q.b, f); } };
  set('tSopra', tinte.sopra); set('tSotto', tinte.sotto); set('tCapelli', tinte.capelli);
  const vesti_ = a => { u.uAsp.value.set(a.corte ? 1 : 0, a.corti ? 1 : 0, a.motivo || 0, a.coperto || 0); u.uZuava.value = a.zuava ? 1 : 0; if (a.due != null) du.set(a.due); if (a.pelle != null) pe.set(a.pelle); };
  const tinge = t => { for (const k of ['tSopra', 'tSotto', 'tCapelli']) u[k].value.set(0, 0, 0, 0); set('tSopra', t.sopra); set('tSotto', t.sotto); set('tCapelli', t.capelli); };
  const m = new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, normalScale: new THREE.Vector2(.9, .9), alphaTest: .42, side: THREE.DoubleSide, roughness: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, LUCE);
    s.vertexShader = GLSL_LUCE + 'varying float vLu;attribute vec4 color;attribute vec4 parte;\nvarying vec2 vTinta;varying vec4 vParte;uniform vec4 uAsp;uniform float uZuava;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvLu=luceCorpo((modelMatrix*vec4(transformed,1.)).xz,1.4);').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float g=color.r>.9?step(.5,uAsp.w)*parte.z*.020+step(1.5,uAsp.w)*max(parte.w,parte.x<.3&&parte.y>.93&&parte.y<1.36?.8:0.)*.011:0.;transformed+=objectNormal*g;if(uZuava>.5){float y=parte.y;if(color.r>.37&&color.r<.62)transformed+=objectNormal*(smoothstep(.49,.53,y)*(1.-smoothstep(.56,.80,y))*.024-(1.-smoothstep(.46,.50,y))*.016);if(color.r>.12&&color.r<.37)transformed+=objectNormal*(.014*smoothstep(.12,.40,parte.x)*(1.-smoothstep(.45,.55,parte.x))-.017*smoothstep(.5,.62,parte.x));}}').replace('#include <uv_vertex>', '#include <uv_vertex>\nvTinta=color.rg;vParte=parte;');
    s.fragmentShader = 'varying float vLu;uniform vec4 uAsp;float copre(vec2 t,vec4 p){return t.x>.9&&(uAsp.w>.5&&p.z>.45||uAsp.w>1.5&&(p.w>.45||p.x<.3&&p.y>.93&&p.y<1.36))?1.:0.;}\nvarying vec2 vTinta;varying vec4 vParte;uniform vec4 tSopra,tSotto,tCapelli;uniform vec3 uPelle,uDue;uniform float uZuava;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        {vec4 t=vTinta.x<.12?vec4(0.):vTinta.x<.37?tSopra:vTinta.x<.62?tSotto:vTinta.x<.87?tCapelli:vec4(0.);
         float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); if(vTinta.x<.9)diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.72);
         diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb*clamp(.35+l*(vTinta.x>.62?9.:3.2),.3,1.7),t.a);
         bool su=vTinta.x>.12&&vTinta.x<.37,giu=vTinta.x>.37&&vTinta.x<.62;
         if(su&&uAsp.z>.5){float y=vParte.y;float r=uAsp.z<1.5?step(.5,fract(y*13.)):uAsp.z<2.5?.5*step(.72,fract(y*11.))+.5*step(.72,fract(vMapUv.x*22.)):step(y,1.24);diffuseColor.rgb=mix(diffuseColor.rgb,uDue*clamp(.35+l*3.2,.3,1.5),r);}
         if(su&&uAsp.x*vParte.x>.5||giu&&uAsp.y*vParte.x>.5)diffuseColor.rgb=uPelle*(.82+.3*l);
         // stagione fredda: dove il modello ha braccia o gambe nude si mettono maniche e calzoni (uAsp.w: 1 gambe, 2 anche braccia)
         if(copre(vTinta,vParte)>.5){vec4 q=vParte.z>vParte.w&&vParte.y<.95?tSotto:tSopra;vec3 b=q.a>0.?q.rgb:vec3(.022,.026,.034);float pi=sin(vParte.y*61.+vMapUv.x*23.)*sin(vParte.y*37.-vMapUv.y*31.);diffuseColor.rgb=b*(.82+.16*pi+.2*l);}
         // completo da facchino: lino bianco, calze a coste sotto il ginocchio, scarponcini neri
         if(uZuava>.5){float y=vParte.y;if(su&&vParte.x<.5||giu)diffuseColor.rgb=(su?tSopra.rgb:tSotto.rgb)*(.84+.5*min(l,.32))*(giu&&y<.49?.93+.05*sin(vMapUv.x*420.):1.);if(su&&vParte.x>.5)diffuseColor.rgb=uPelle*(1.02+.25*l);if(vTinta.x<.12&&y<.22)diffuseColor.rgb=vec3(.012,.012,.013)*(1.+2.*l);if(vTinta.x>.9&&vParte.z>.5&&y<.5)diffuseColor.rgb=tSotto.rgb*.9;}}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(vTinta.y,.88,copre(vTinta,vParte));')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{float oc=mix(.55,1.,smoothstep(0.,1.05,vParte.y))*vLu;reflectedLight.indirectDiffuse*=oc;reflectedLight.indirectSpecular*=oc;}')
      // pelle: la luce filtra al terminatore (rosso prima del verde e del blu) senza passate dedicate
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if(vTinta.x>.9&&copre(vTinta,vParte)<.5){
          #if NUM_DIR_LIGHTS>0
          float nl=dot(normal,directionalLights[0].direction);
          vec3 w=clamp((vec3(nl)+vec3(.34,.12,.06))/vec3(1.34,1.12,1.06),0.,1.)-clamp(nl,0.,1.);
          reflectedLight.directDiffuse+=w*directionalLights[0].color*material.diffuseColor*RECIPROCAL_PI*.55;
          #endif
        }`);
  };
  m.userData.tinge = tinge; m.userData.vesti = vesti_; m.customProgramCacheKey = () => 'persona8';
  return m;
}

export async function loadPeople(names = CAST) { const g = await Promise.all(names.map(loadModel)); return Object.fromEntries(names.map((n, i) => [n, g[i]])); }

/** Una volta per maglia: x = avambraccio o polpaccio (dove l'abito può accorciarsi), y = altezza sul corpo in metri (per righe e quadri), z = gamba, w = braccio. */
function parti(o) {
  const g = o.geometry; if (g.attributes.parte) return; const n = g.attributes.position.count, d = new Float32Array(n * 4), I = g.attributes.skinIndex, W = g.attributes.skinWeight, v = new THREE.Vector3(), corto = o.skeleton.bones.map(b => /^(lowerarm|hand|calf|foot|thumb|index|middle|ring|pinky)/.test(b.name) ? 1 : 0), gamba = o.skeleton.bones.map(b => /^(pelvis|thigh|calf)/.test(b.name) ? 1 : 0), braccio = o.skeleton.bones.map(b => /^(upperarm|lowerarm|clavicle)/.test(b.name) ? 1 : 0);
  o.updateMatrixWorld(true); o.skeleton.update(); for (let i = 0; i < n; i++) { let s = 0, l = 0, a = 0; for (const k of ['X', 'Y', 'Z', 'W']) { const w = W['get' + k](i), j = I['get' + k](i); s += w * corto[j]; l += w * gamba[j]; a += w * braccio[j]; } d[i * 4] = s; d[i * 4 + 2] = l; d[i * 4 + 3] = a; d[i * 4 + 1] = o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).y; } g.setAttribute('parte', new THREE.BufferAttribute(d, 4));
}
/** Una volta per maglia: la pelle coperta dai vestiti si toglie, altrimenti quando il corpo si piega buca la stoffa. Coperto = c'è stoffa entro 6 cm lungo la normale della pelle.
 *  Al bordo di colletti, polsi e orli resta un giro di pelle sotto la stoffa; collo, testa, mani e piedi non si toccano. */
function vesti(o) {
  const g = o.geometry; if (g.userData.vestito || !g.attributes.color || !g.index) return; g.userData.vestito = true;
  const C = g.attributes.color, N = g.attributes.normal, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, I = g.index, n = P.count, v = new THREE.Vector3(), w = new THREE.Vector3(), nn = new THREE.Vector3(), pos = new Float32Array(n * 3), celle = new Map(), L = .05, key = (x, y, z) => (x + 64) * 16384 + (y + 64) * 128 + z + 64;
  const scoperte = o.skeleton.bones.map(b => /^(neck|head|hand|foot|ball|thumb|index|middle|ring|pinky)/.test(b.name)); o.updateMatrixWorld(true); o.skeleton.update();
  const stoffa = i => { const c = C.getX(i); return c > .12 && c < .62; }; for (let i = 0; i < n; i++) o.applyBoneTransform(i, v.fromBufferAttribute(P, i)).applyMatrix4(o.matrixWorld).toArray(pos, i * 3);
  for (let i = 0; i < I.count; i += 3) { const a = I.getX(i) * 3, b = I.getX(i + 1) * 3, c = I.getX(i + 2) * 3; if (!stoffa(a / 3) || !stoffa(b / 3) || !stoffa(c / 3)) continue; const d = (p, q) => Math.hypot(pos[p] - pos[q], pos[p + 1] - pos[q + 1], pos[p + 2] - pos[q + 2]), k = Math.min(12, Math.ceil(Math.max(d(a, b), d(b, c), d(a, c)) / .02));
    for (let e = 0; e <= k; e++) for (let f = 0; f <= k - e; f++) { const s = e / k, t = f / k, u = 1 - s - t, x = pos[a] * u + pos[b] * s + pos[c] * t, y = pos[a + 1] * u + pos[b + 1] * s + pos[c + 1] * t, z = pos[a + 2] * u + pos[b + 2] * s + pos[c + 2] * t, h = key(Math.floor(x / L), Math.floor(y / L), Math.floor(z / L)); let l = celle.get(h); if (!l) celle.set(h, l = []); l.push(x, y, z); } }
  if (!celle.size) return; let sotto = new Uint8Array(n);
  for (let i = 0; i < n; i++) { if (C.getX(i) < .9) continue; let sc = 0; for (const k of ['X', 'Y', 'Z', 'W']) sc += SW['get' + k](i) * scoperte[SI['get' + k](i)]; if (sc > .35) continue;
    v.fromArray(pos, i * 3); o.applyBoneTransform(i, w.fromBufferAttribute(P, i).addScaledVector(nn.fromBufferAttribute(N, i), .01)).applyMatrix4(o.matrixWorld).sub(v).normalize(); const X = Math.floor(v.x / L), Y = Math.floor(v.y / L), Z = Math.floor(v.z / L);
    cerca: for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const l = celle.get(key(X + a, Y + b, Z + c)); if (l) for (let j = 0; j < l.length; j += 3) { const x = l[j] - v.x, y = l[j + 1] - v.y, z = l[j + 2] - v.z, d = x * w.x + y * w.y + z * w.z; if (d > -.02 && d < .06 && x * x + y * y + z * z - d * d < .0003) { sotto[i] = 1; break cerca; } } } }
  // bordo: chi confina con pelle scoperta resta (i vertici doppi alle cuciture valgono come uno)
  const uno = new Map(), id = new Int32Array(n); for (let i = 0; i < n; i++) { const h = Math.round(pos[i * 3] * 2000) + '_' + Math.round(pos[i * 3 + 1] * 2000) + '_' + Math.round(pos[i * 3 + 2] * 2000) + (C.getX(i) >= .9 ? 'p' : 's'); if (!uno.has(h)) uno.set(h, i); id[i] = uno.get(h); }
  const giri = n > 6000 ? 2 : 1; for (let r = 0; r < giri; r++) { const t = sotto.slice(); for (let i = 0; i < I.count; i += 3) { const a = id[I.getX(i)], b = id[I.getX(i + 1)], c = id[I.getX(i + 2)]; if (!(sotto[a] && sotto[b] && sotto[c])) t[a] = t[b] = t[c] = 0; } sotto = t; }
  const t = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (!(sotto[id[a]] && sotto[id[b]] && sotto[id[c]])) t.push(a, b, c); } g.userData.tolti = (I.count - t.length) / 3; if (g.userData.tolti) g.setIndex(t);
}
/** Applica tratti distintivi 3D al personaggio (es. Franchino: corpulento, capelli bianchi lunghi, barba bianca, occhiali sottili dorati). */
function applicaTratti(G, B, tratti) {
  if (tratti !== 'franchino') return;
  // 1) Corporatura robusta / corpulenta preservando la testa naturale
  const sc = (nome, x, y, z) => { if (B[nome]) B[nome].scale.multiply(new THREE.Vector3(x, y, z)); };
  sc('pelvis', 1.22, 1.0, 1.30);
  sc('spine_01', 1.11, 1.0, 1.16);
  sc('spine_02', 1.06, 1.0, 1.08);
  sc('neck_01', 1 / 1.34, 1.0, 1 / 1.48); // compensa la scala del busto così collo e testa restano proporzionati
  sc('upperarm_l', 1.06, 1.0, 1.12); sc('upperarm_r', 1.06, 1.0, 1.12);
  // 2) Capelli bianchi/argento lunghi pettinati indietro + barba bianca aderente + occhiali sottili dorati
  const head = B.head;
  if (!head) return;
  G.updateMatrixWorld(true);
  const hp = head.getWorldPosition(new THREE.Vector3());
  const acc = new THREE.Group(); acc.name = 'tratti_franchino';
  acc.position.set(hp.x, hp.y, hp.z);
  const capMat = new THREE.MeshStandardMaterial({ color: 0xd4d6db, roughness: 0.86, metalness: 0.02 });
  const barMat = new THREE.MeshStandardMaterial({ color: 0xcfd1d6, roughness: 0.90, metalness: 0.01 });
  const oroMat = new THREE.MeshStandardMaterial({ color: 0xc6aa68, roughness: 0.24, metalness: 0.85 });
  const lenteMat = new THREE.MeshStandardMaterial({ color: 0xdce8f4, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.24 });

  // Capelli bianchi pettinati indietro (fronte scoperta!) e fluenti dietro le orecchie fino al colletto
  const calotta = new THREE.Mesh(new THREE.SphereGeometry(0.098, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat);
  calotta.position.set(0, 0.068, -0.036); calotta.scale.set(1.02, 0.88, 1.14); acc.add(calotta);
  const nuca = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.125, 8, 14), capMat);
  nuca.position.set(0, -0.012, -0.078); nuca.scale.set(1.22, 1.0, 0.64); nuca.rotation.x = 0.18; acc.add(nuca);
  // Ciuffi lunghi laterali dietro le orecchie (come nella foto reale)
  for (const s of [-1, 1]) {
    const ciuffo = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.115, 6, 10), capMat);
    ciuffo.position.set(s * 0.088, -0.004, -0.034); ciuffo.rotation.set(0.24, 0, s * -0.14); acc.add(ciuffo);
    const onda = new THREE.Mesh(new THREE.SphereGeometry(0.030, 10, 8), capMat);
    onda.position.set(s * 0.086, -0.056, -0.052); onda.scale.set(0.90, 1.15, 1.12); acc.add(onda);
  }
  // Barba bianca corta e curata, aderente al mento e alla mascella + baffi
  const barba = new THREE.Mesh(new THREE.SphereGeometry(0.063, 14, 10), barMat);
  barba.position.set(0, -0.042, 0.026); barba.scale.set(1.06, 0.86, 0.86); acc.add(barba);
  const baffi = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.046, 6, 8), barMat);
  baffi.position.set(0, -0.010, 0.086); baffi.rotation.z = Math.PI / 2; acc.add(baffi);
  // Occhiali sottili dorati con lenti rotondeggianti ben visibili
  const yOc = 0.032, zOc = 0.110;
  for (const s of [-1, 1]) {
    const cerchio = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0026, 8, 20), oroMat);
    cerchio.position.set(s * 0.031, yOc, zOc); cerchio.scale.set(1.08, 0.92, 1); acc.add(cerchio);
    const lente = new THREE.Mesh(new THREE.CircleGeometry(0.020, 18), lenteMat);
    lente.position.set(s * 0.031, yOc, zOc); lente.scale.set(1.08, 0.92, 1); acc.add(lente);
    const asta = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.12), oroMat);
    asta.position.set(s * 0.054, yOc + 0.002, zOc - 0.060); acc.add(asta);
  }
  const ponte = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.003, 0.003), oroMat);
  ponte.position.set(0, yOc + 0.004, zOc + 0.002); acc.add(ponte);
  acc.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  G.add(acc); head.attach(acc);
}

export function makePerson(gltf, { tinte, aspetto, ik = null, ombra = true, tratti = null } = {}) {
  const G = new THREE.Group(), R = clone(gltf.scene); G.add(R);
  const L = [], B = {}, mats_ = [];
  let mat = null, dati = null;
  R.traverse(o => {
    if (o.userData?.clip) dati = JSON.parse(o.userData.clip);
    if (o.isBone) B[o.name] = o;
    if (o.isSkinnedMesh) {
      mat ||= materiale(o.material, tinte, aspetto); mats_.push(o);
      o.material = mat; o.boundingSphere = SFERA; o.castShadow = ombra; o.receiveShadow = true; o.visible = false;
      L[+(o.name.match(/L(\d)/) || o.parent.name.match(/L(\d)/))[1]] = o;
    }
  });
  G.updateMatrixWorld(true); mats_.forEach(vesti); if (aspetto) mats_.forEach(parti);
  if (tratti) applicaTratti(G, B, tratti);
  let lod = -1;
  const setLod = n => { if (n !== lod) { lod = n; L.forEach((o, i) => o.visible = i === n); } };
  setLod(0);

  const mix = new THREE.AnimationMixer(R), A = {}, W = {};
  for (const c of gltf.animations) { const a = mix.clipAction(c); a.play(); a.setEffectiveWeight(0); A[c.name] = a; W[c.name] = 0; }
  const passo = dati.passo.vel * dati.passo.dur, corsa = dati.corsa.vel * dati.corsa.dur * .82;
  const mis = v => cl((v - dati.passo.vel * 1.05) / (4.6 - dati.passo.vel), 0, 1);
  // metri percorsi in un ciclo completo (due passi) a questa velocità
  const falcata = v => { const w = mis(v); return (passo * (.62 + .38 * Math.min(1, v / dati.passo.vel))) * (1 - w) + corsa * w; };

  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3();
  let vis = 0, incl = 0, sguardo = 0, appoggio = [0, 0], calo = 0, aria = 0, quotaB = null;
  // ruota un osso attorno a un asse espresso in spazio mondo
  const ruota = (o, asse, ang) => { o.parent.getWorldQuaternion(q).invert(); n.copy(asse).applyQuaternion(q); o.quaternion.premultiply(q2.setFromAxisAngle(n, ang)); };
  const ruotaQ = (o, Q) => { o.parent.getWorldQuaternion(q); o.quaternion.premultiply(q.clone().invert().multiply(Q).multiply(q)); o.updateMatrixWorld(true); };

  // IK a due ossa: porta la caviglia sul bersaglio tenendo il ginocchio nel suo piano
  function gamba(s, dy) {
    const T = B['thigh_' + s], K = B['calf_' + s], F = B['foot_' + s];
    F.getWorldQuaternion(q); const piede = q.clone();
    T.getWorldPosition(a); K.getWorldPosition(b); F.getWorldPosition(c); t.copy(c); t.y += dy;
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), d0 = a.distanceTo(c), d1 = cl(a.distanceTo(t), Math.abs(l1 - l2) + .02, (l1 + l2) * .9995);
    const ang = d => Math.acos(cl((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    const u = b.clone().sub(a), v = c.clone().sub(b); n.crossVectors(u, v);
    if (n.lengthSq() < 1e-7) n.copy(RX).applyQuaternion(G.quaternion); n.normalize();
    const dk = ang(d0) - ang(d1);   // il ginocchio si piega quando il piede sale
    ruotaQ(K, new THREE.Quaternion().setFromAxisAngle(n, dk));
    F.getWorldPosition(c); u.copy(c).sub(a).normalize(); v.copy(t).sub(a).normalize();
    ruotaQ(T, new THREE.Quaternion().setFromUnitVectors(u, v));
    F.parent.getWorldQuaternion(q); F.quaternion.copy(q.invert().multiply(piede)); F.updateMatrixWorld(true);
  }

  // Il mixer non riscrive le tracce rimaste uguali: senza ripristino le rotazioni procedurali si sommerebbero a ogni fotogramma
  const ossa = Object.values(B), puri = ossa.map(o => o.quaternion.clone());
  const clip = () => { ossa.forEach((o, i) => o.quaternion.copy(puri[i])); mix.update(0); ossa.forEach((o, i) => puri[i].copy(o.quaternion)); };

  // Quanto la suola sta sotto (o sopra) l'origine in ogni clip: misurato una volta sui vertici della scarpa, non corretto a occhio
  function suole() {
    const o = L[1] || L[0], P = o.geometry.attributes.position, v = new THREE.Vector3(), S = {}, bassi = []; G.updateMatrixWorld(true); o.skeleton.update(); const inv = G.matrixWorld.clone().invert();
    const y = i => o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).applyMatrix4(inv).y; let m = 1e9; const Y = Array.from({ length: P.count }, (_, i) => y(i)); for (const q of Y) if (q < m) m = q;
    Y.forEach((q, i) => { if (q < m + .03) bassi.push(i); }); const usa = bassi.filter((_, i) => i % Math.max(1, bassi.length / 60 | 0) === 0);
    for (const id of ['fermo', 'passo', 'corsa']) if (A[id]) { const D = A[id].getClip().duration, q = []; for (const k in A) { A[k].enabled = k === id; A[k].setEffectiveWeight(k === id ? 1 : 0); }
      for (let k = 0; k < 16; k++) { A[id].time = D * k / 16; clip(); G.updateMatrixWorld(true); o.skeleton.update(); let b = 1e9; for (const i of usa) b = Math.min(b, y(i)); q.push(b); }
      q.sort((a, b) => a - b); S[id] = id === 'corsa' ? q[2] : q[8]; }   // in corsa c'è la fase di volo: conta l'appoggio
    return S;
  }
  let SU = null;

  // Interfaccia storica del personaggio: phase in radianti, 2π per ciclo.
  function animate(speed, phase, air, dt, time, turn = 0, headYaw = 0, posa = null) {
    vis = damp(vis, speed, 9, dt); aria = damp(aria, air ? 1 : 0, air ? 14 : 10, dt);
    const mv = cl(vis / .9, 0, 1), w = mis(vis), k = 1 - aria;
    const peso = posa ? { [posa]: 1 } : { fermo: (1 - mv) * k, passo: mv * (1 - w) * k, corsa: mv * w * k, aria };
    const f = ((phase / 6.28318530718) % 1 + 1) % 1;
    for (const id in A) {
      const act = A[id], p = peso[id] || 0; W[id] = p; act.enabled = p > .002; if (!act.enabled) continue;
      act.setEffectiveWeight(p); const D = act.getClip().duration;
      act.time = id === 'passo' || id === 'corsa' ? ((f + dati[id].fase) % 1) * D : time % D;
    }
    clip();
    if (posa) return;
    incl = damp(incl, cl(-turn * vis * .0055, -.09, .09), 5, dt); sguardo = damp(sguardo, cl(headYaw, -1.05, 1.05), 7, dt);
    G.updateMatrixWorld(true);
    n.set(0, 0, 1).applyQuaternion(G.quaternion); const av = n.clone();
    if (Math.abs(incl) > .002) { ruota(B.spine_01, av, incl); B.spine_01.updateMatrixWorld(true); }
    // lo sguardo si distribuisce fra torace, collo e testa
    for (const [o, p] of [['spine_03', .18], ['neck_01', .34], ['head', .48]]) { ruota(B[o], UP, sguardo * p); B[o].updateMatrixWorld(true); }
    SU ||= gltf.scene.userData.suole ||= suole0;
    const su = (SU.fermo * (1 - mv) + SU.passo * mv * (1 - w) + (SU.corsa ?? SU.passo) * mv * w) * k;
    // la corsa è radente: il bacino sale metà di quanto farebbe nella clip
    let salto = 0; { const y = B.pelvis.getWorldPosition(c).y - G.position.y - R.position.y; quotaB = quotaB === null || dt > .2 ? y : damp(quotaB, y, 3, dt); salto = Math.max(0, y - quotaB) * .65 * mv * w * k; }
    if (ik && aria < .3) {
      // piede in appoggio: segue subito il suolo vero; piede in volo: ci arriva prima di toccare, guardando anche dove cadrà la punta
      const y0 = G.position.y, lim = vis > 3.5 ? .7 : 1; let min = 0;
      ['l', 'r'].forEach((s, i) => { const F = B['foot_' + s]; F.getWorldPosition(c); const alto = cl((c.y - y0 - ALT - su) / .10, 0, 1), g = ik(c.x, c.z, y0), pu = ik(c.x + av.x * .13, c.z + av.z * .13, y0), q = pu > g && pu - g < .24 ? pu : g;
        appoggio[i] = damp(appoggio[i], cl(q - y0, -.36, .36) * (alto > .3 ? lim : 1), alto > .5 ? 16 : 45, dt); min = Math.min(min, appoggio[i]); });
      calo = damp(calo, min, 22, dt); R.position.y = calo - su - salto; R.updateMatrixWorld(true);
      ['l', 'r'].forEach((s, i) => { if (Math.abs(appoggio[i] - calo) > .003) gamba(s, appoggio[i] - calo); });
    } else { calo = damp(calo, 0, 10, dt); R.position.y = calo - su - salto; }
  }
  const suole0 = gltf.scene.userData.suole || suole(), ALT = (() => { for (const k in A) { A[k].enabled = k === 'fermo'; A[k].setEffectiveWeight(k === 'fermo' ? 1 : 0); } clip(); G.updateMatrixWorld(true); return B.foot_l.getWorldPosition(new THREE.Vector3()).y - G.getWorldPosition(new THREE.Vector3()).y - suole0.fermo; })();
  const pf = gltf.animations.find(c => c.name === 'fermo')?.tracks.find(t => /pelvis\.position$/.test(t.name)), anca = pf ? new THREE.Vector3().fromArray(pf.values, 0) : B.pelvis.position.clone();   // dove sta il bacino di chi è in piedi
  const io = { G, root: R, anca, alt: ALT, mats: [mat], tinge: mat.userData.tinge, vesti: mat.userData.vesti, bones: B, L, dati, animate, falcata, setLod, get lod() { return lod; }, pesi: W }; if (persone.size > 300) for (const p of persone) if (!p.G.parent) persone.delete(p); persone.add(io); return io;
}

// ---- Posa a cavallo di un mezzo: bacino sul sellino, busto inclinato, mani e piedi portati sui bersagli (IK a due ossa).
// Bersagli nello spazio del mezzo (`spazio`, oppure il genitore della persona).
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _x = new THREE.Vector3(), _q = new THREE.Quaternion(), _w = new THREE.Quaternion(), _S = new THREE.Quaternion();
const giraMondo = (o, Q) => { o.parent.getWorldQuaternion(_q); _w.copy(_q).invert().multiply(Q).multiply(_q); o.quaternion.premultiply(_w); o.updateMatrixWorld(true); };
export function arto(T, K, F, meta, polo) { // polo: verso cui punta il gomito/ginocchio (mondo)
  T.getWorldPosition(_a); K.getWorldPosition(_b); F.getWorldPosition(_c);
  const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c), d = cl(_a.distanceTo(meta), Math.abs(l1 - l2) + .02, (l1 + l2) * .998);
  const dir = _t.copy(meta).sub(_a).normalize(), ca = cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  _n.copy(polo).addScaledVector(dir, -polo.dot(dir)).normalize();
  _p.copy(_a).addScaledVector(dir, l1 * ca).addScaledVector(_n, l1 * Math.sqrt(1 - ca * ca)); // posizione del gomito/ginocchio
  const fine = _x.copy(_a).addScaledVector(dir, d).clone(), gin = _p.clone();
  giraMondo(T, new THREE.Quaternion().setFromUnitVectors(_b.sub(_a).normalize(), gin.clone().sub(_a).normalize()));
  K.getWorldPosition(_b); F.getWorldPosition(_c);
  giraMondo(K, new THREE.Quaternion().setFromUnitVectors(_c.sub(_b).normalize(), fine.sub(_b).normalize()));
}
/** Gira la testa di chi sta di traverso (skateboard) verso dove si va; da chiamare dopo siedi. */
export function volta(M, a) { for (const [o, p] of [['spine_03', .22], ['neck_01', .36], ['head', .42]]) giraMondo(M.bones[o], new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a * p)); }
export function siedi(M, { bacino, schiena = .3, mani, piedi, capo = 0, spazio = null }) {
  const B = M.bones, S = spazio || M.G.parent; M.animate(0, 0, false, .016, 0, 0, 0, 'guida');
  S.updateWorldMatrix(true, true); S.getWorldQuaternion(_S); const SQ = _S.clone();
  // bacino
  B.pelvis.getWorldPosition(_a); S.worldToLocal(_a); M.root.position.x += bacino.x - _a.x; M.root.position.y += bacino.y - _a.y; M.root.position.z += bacino.z - _a.z; M.root.updateMatrixWorld(true);
  const X = new THREE.Vector3(1, 0, 0).applyQuaternion(SQ), piega = (o, a) => giraMondo(o, new THREE.Quaternion().setFromAxisAngle(X, a));
  piega(B.pelvis, schiena * .35); piega(B.spine_01, schiena * .3); piega(B.spine_02, schiena * .35); piega(B.neck_01, -schiena * .45); piega(B.head, -schiena * .4 - capo * .3);
  const W = v => S.localToWorld(v.clone()), dirW = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(SQ);
  ['l', 'r'].forEach((s, i) => {
    const k = i ? -1 : 1;
    B['foot_' + s].getWorldQuaternion(_q); const pie = _q.clone();
    arto(B['upperarm_' + s], B['lowerarm_' + s], B['hand_' + s], W(mani[i]), dirW(k * .75, -.6, -.35));
    arto(B['thigh_' + s], B['calf_' + s], B['foot_' + s], W(piedi[i]), dirW(k * .22, .35, 1));
    const F = B['foot_' + s]; F.parent.getWorldQuaternion(_q); F.quaternion.copy(_q.invert().multiply(pie)); F.updateMatrixWorld(true);
  });
}

// ---- gesti dei passanti, sommati alla clip del momento: bersagli della mano nello spazio della persona (metri, alta 1,75)
// tutti gli altri: mano destra, mano sinistra (null = resta com'è), verso dei gomiti, quanto si china il capo
const DUE = { tasche: [[-.205, .92, .07], [.205, .92, .07], [.7, -.25, -.75], .05], tasca: [[-.205, .92, .07], null, [.7, -.25, -.75], 0], schiena: [[-.03, 1.0, -.165], [.03, 1.03, -.155], [1, -.15, -.35], -.04], braccia: [[.13, 1.20, .215], [-.13, 1.16, .235], [.85, -.75, .15], 0], mento: [[-.02, 1.475, .135], null, [.5, -.85, .1], .10], orologio: [null, [.05, 1.17, .27], [.6, -.8, -.1], .45], fianchi: [[-.215, 1.05, .05], [.215, 1.05, .05], [1, .05, -.45], 0] };
const MANO = { telefono: [-.09, 1.21, .30], chiama: [-.115, 1.545, .055], bastone: [-.27, .93, .17] }, _g = new THREE.Vector3(), _h = new THREE.Vector3(), _polo = new THREE.Vector3();
/** nome: telefono · chiama · bastone · guarda; k = quanto (0..1); t = tempo o fase del passo */
export function gesto(M, nome, k, t, alt = 1) {
  if (k < .02) return; const B = M.bones, G = M.G; G.updateMatrixWorld(true);
  if (nome === 'curvo') { _g.set(1, 0, 0).applyQuaternion(G.quaternion); for (const [o, p] of [['spine_01', .5], ['spine_03', .7], ['head', -.8]]) giraMondo(B[o], new THREE.Quaternion().setFromAxisAngle(_g, t * p)); return; }
  // Micro-azioni sociali naturali: litigio espressivo, abbraccio, bere, mangiare al tavolo
  if (nome === 'litiga') {
    const a1 = Math.sin(t * 4.2), a2 = Math.cos(t * 3.1 + 1.1);
    for (const [s, sg, ph] of [['r', 1, a1], ['l', -1, a2]]) {
      const H = B['hand_' + s]; H.getWorldPosition(_h);
      _g.set(-sg * (.18 + .08 * ph), (1.18 + .14 * Math.abs(ph)) * alt, .34 + .12 * ph);
      G.localToWorld(_g); _g.lerpVectors(_h, _g, k);
      _polo.set(-sg * .6, -.75, .15).applyQuaternion(G.quaternion);
      arto(B['upperarm_' + s], B['lowerarm_' + s], H, _g.clone(), _polo.clone());
    }
    _g.set(0, 1, 0).applyQuaternion(G.quaternion);
    giraMondo(B.head, new THREE.Quaternion().setFromAxisAngle(_g, Math.sin(t * 5.2) * .16 * k));
    return;
  }
  if (nome === 'abbraccia') {
    for (const [s, sg] of [['r', 1], ['l', -1]]) {
      const H = B['hand_' + s]; H.getWorldPosition(_h);
      _g.set(sg * .06, (1.28 + sg * .05) * alt, .44);
      G.localToWorld(_g); _g.lerpVectors(_h, _g, k);
      _polo.set(-sg * .85, -.35, .25).applyQuaternion(G.quaternion);
      arto(B['upperarm_' + s], B['lowerarm_' + s], H, _g.clone(), _polo.clone());
    }
    _g.set(1, 0, 0).applyQuaternion(G.quaternion);
    giraMondo(B.spine_03, new THREE.Quaternion().setFromAxisAngle(_g, .12 * k));
    return;
  }
  if (nome === 'beve' || nome === 'mangia') {
    // Ciclo lento naturale: pausa rilassata -> alza bicchiere/forchetta verso la bocca -> riabbassa
    const c = Math.max(0, Math.sin(t * (nome === 'beve' ? .62 : .95)));
    const su = c * c;
    const H = B.hand_r; H.getWorldPosition(_h);
    _g.set(-.09 + .05 * su, (1.02 + .46 * su) * alt, .28 - .08 * su);
    G.localToWorld(_g); _g.lerpVectors(_h, _g, k);
    _polo.set(-.55, -.82, .12).applyQuaternion(G.quaternion);
    arto(B.upperarm_r, B.lowerarm_r, H, _g.clone(), _polo.clone());
    if (nome === 'mangia') {
      const Hl = B.hand_l; Hl.getWorldPosition(_h);
      _g.set(.15, 1.00 * alt, .26 + .04 * Math.sin(t * 1.4));
      G.localToWorld(_g); _g.lerpVectors(_h, _g, k);
      _polo.set(.55, -.82, .12).applyQuaternion(G.quaternion);
      arto(B.upperarm_l, B.lowerarm_l, Hl, _g.clone(), _polo.clone());
    }
    if (su > .35) { _g.set(1, 0, 0).applyQuaternion(G.quaternion); giraMondo(B.head, new THREE.Quaternion().setFromAxisAngle(_g, (nome === 'beve' ? -.14 : .12) * su * k)); }
    return;
  }
  const m = MANO[nome];
  if (m) { B.hand_r.getWorldPosition(_h); _g.set(m[0], m[1] * alt, m[2] + (nome === 'bastone' ? Math.sin(t) * .13 : 0)); G.localToWorld(_g); _g.lerpVectors(_h, _g, k); _polo.set(-.5, -.8, -.25).applyQuaternion(G.quaternion); arto(B.upperarm_r, B.lowerarm_r, B.hand_r, _g.clone(), _polo.clone()); }
  const D = DUE[nome]; if (D) { for (const [i, s] of [[0, 'r'], [1, 'l']]) { const h = D[i]; if (!h) continue; const H = B['hand_' + s], w = i ? -1 : 1; H.getWorldPosition(_h); _g.set(h[0], h[1] * alt, h[2]); G.localToWorld(_g); _g.lerpVectors(_h, _g, k); _polo.set(-D[2][0] * w, D[2][1], D[2][2]).applyQuaternion(G.quaternion); arto(B['upperarm_' + s], B['lowerarm_' + s], H, _g.clone(), _polo.clone()); }
    if (D[3]) { _g.set(1, 0, 0).applyQuaternion(G.quaternion); for (const [o, p] of [['neck_01', .45], ['head', .55]]) giraMondo(B[o], new THREE.Quaternion().setFromAxisAngle(_g, D[3] * p * k)); } return; }
  const giu = nome === 'telefono' ? .42 : nome === 'guarda' ? -.34 + Math.sin(t * .4) * .08 : 0, lato = nome === 'guarda' ? Math.sin(t * .23) * .5 : nome === 'chiama' ? -.12 : 0;
  if (giu || lato) { _g.set(1, 0, 0).applyQuaternion(G.quaternion); for (const [o, p] of [['neck_01', .45], ['head', .55]]) { giraMondo(B[o], new THREE.Quaternion().setFromAxisAngle(_g, giu * p * k)); if (lato) giraMondo(B[o], new THREE.Quaternion().setFromAxisAngle(UP, lato * p * k)); } }
}

// ---- ognuno a modo suo: portamento fisso per persona, più variazioni lente che non si ripetono (somme di onde senza periodo comune, bersagli a sorte)
export const indole = (r, vecchio) => ({ s: r() * 100, braccia: .55 + r() * .75, storto: (r() - .5) * .35, busto: (vecchio ? .06 : -.02) + r() * .06, capo: -.05 + r() * .13, anche: .012 + r() * .035, molle: .8 + r() * .45, nervi: .5 + r(), occhi: { t: 0, y: 0, p: 0, Y: 0, P: 0 }, peso: { t: 0, x: 0, X: 0 } });
const onda = (t, s) => .5 * Math.sin(t + s) + .3 * Math.sin(t * 1.618 + s * 2.1) + .2 * Math.sin(t * 2.7183 + s * 3.7), _io = new THREE.Vector3(), _av = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0), _Q = new THREE.Quaternion(), _pie = [new THREE.Vector3(), new THREE.Vector3()], _pq = [new THREE.Quaternion(), new THREE.Quaternion()];
/** Dopo animate: v velocità, fase del passo, t tempo, dt; guarda = lo sguardo è già impegnato; vicino = si spostano anche peso e gambe */
export function anima(M, I, v, fase, t, dt, guarda, vicino) {
  const B = M.bones, G = M.G, va = cl(v / .8, 0, 1), corre = v > 2.2 ? .4 : 1; G.updateMatrixWorld(true); _io.set(1, 0, 0).applyQuaternion(G.quaternion); _av.set(0, 0, 1).applyQuaternion(G.quaternion); const gira = (o, asse, a) => { if (Math.abs(a) > .001) giraMondo(B[o], _Q.setFromAxisAngle(asse, a)); };
  const o = I.occhi, p = I.peso;
  if ((o.t -= dt) < 0) { o.t = (.7 + Math.random() * 3.6) / I.nervi * (va > .5 ? 1.5 : 1); const c = Math.random() < .35; o.Y = c ? 0 : (Math.random() - .5) * (va > .5 ? .9 : 1.5); o.P = c ? 0 : (Math.random() - .45) * .28; } if (guarda) o.Y = o.P = 0;
  const kk = 1 - Math.exp(-dt * 6); o.y += (o.Y - o.y) * kk; o.p += (o.P - o.p) * kk;
  // da fermi il peso passa da una gamba all'altra: il bacino si sposta, i piedi restano dove sono
  if (vicino && va < .5) { if ((p.t -= dt) < 0) { p.t = 3 + Math.random() * 8; p.X = (Math.random() - .5) * .075; } p.x += (p.X * (1 - va * 2) - p.x) * (1 - Math.exp(-dt * 1.8)); if (Math.abs(p.x) > .002) {
    ['l', 'r'].forEach((s, i) => { B['foot_' + s].getWorldPosition(_pie[i]); B['foot_' + s].getWorldQuaternion(_pq[i]); }); B.pelvis.getWorldPosition(_g).addScaledVector(_io, p.x); _g.y -= Math.abs(p.x) * .12; B.pelvis.position.copy(B.pelvis.parent.worldToLocal(_g)); B.pelvis.updateMatrixWorld(true); gira('pelvis', _av, p.x * 1.1); gira('spine_01', _av, -p.x * 1.6);
    ['l', 'r'].forEach((s, i) => { const F = B['foot_' + s]; arto(B['thigh_' + s], B['calf_' + s], F, _pie[i].clone(), _polo.copy(_av).clone()); F.parent.getWorldQuaternion(_q); F.quaternion.copy(_q.invert().multiply(_pq[i])); F.updateMatrixWorld(true); }); } }
  gira('spine_01', _io, I.busto * corre + onda(t * .31, I.s) * .012); gira('spine_02', _av, Math.sin(fase) * I.anche * va); gira('spine_03', _Y, onda(t * .23, I.s + 9) * .07 * (1 - va) + o.y * .12); gira('spine_03', _io, onda(t * 1.35, I.s + 3) * .008);
  gira('neck_01', _io, I.capo * .5 + o.p * .4); gira('head', _io, I.capo * .5 + o.p * .6); gira('neck_01', _Y, o.y * .35); gira('head', _Y, o.y * .5); gira('head', _av, onda(t * .19, I.s + 5) * .05);
  if (va > .05) for (const [s, w] of [['l', 1 + I.storto], ['r', 1 - I.storto]]) { const U = B['upperarm_' + s], K = B['lowerarm_' + s]; U.getWorldPosition(_a); K.getWorldPosition(_b); _b.sub(_a); const a = Math.atan2(_b.dot(_av), -_b.y); gira('upperarm_' + s, _io, -a * (I.braccia * w * (1 + onda(t * .4, I.s + 11) * .18) - 1) * va * corre); }
}
