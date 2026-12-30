// Gatto: mesh skinned (vedi CREDITS.md), andature procedurali con cinematica inversa e pelo a gusci corti.
// Origine a terra fra le zampe, muso verso +Z.
import * as THREE from 'three';
import { loadModel } from './assets.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp, mix = THREE.MathUtils.lerp;
const ss = THREE.MathUtils.smoothstep, TAU = Math.PI * 2;
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const curve = (v, xs, ys) => { let i = 1; while (i < xs.length - 1 && v > xs[i]) i++; return mix(ys[i - 1], ys[i], cl((v - xs[i - 1]) / (xs[i] - xs[i - 1]), 0, 1)); };

// velocità (m/s):      passo → trotto → galoppo
const SPEED = [0, .8, 2, 4, 10.5];
const CADENCE = [.9, 1.75, 2.9, 3.3, 4.9];      // cicli/s
const DUTY = [.70, .64, .48, .36, .27];          // quota di ciclo con la zampa a terra
const LEGS = [
  { k: 'h', s: 'L', ph: [0, 0, 0, 0, 0] },
  { k: 'h', s: 'R', ph: [.5, .5, .5, .3, .13] },
  { k: 'f', s: 'L', ph: [.25, .25, .5, .55, .52] },
  { k: 'f', s: 'R', ph: [.75, .75, 1, .85, .68] }
];

// Aspetto: la foto del mantello è la base; forma del muso, occhi, palpebre e pelo si calcolano nello shader sulla posa di riposo (metri, muso verso +Z).
// Si applicano una volta sola alla lettura, così pelo, ombra e pelle restano d'accordo; `riposo` conserva la posizione d'origine, che lo shader usa per dipingere.
const OCCHIO = V(.0195, .2812, .2885), testa = (y, z) => ss(y, .215, .25) * ss(z, .17, .215);
function forma(p) {                                   // muso più tondo e corto, guance piene; occhi e baffi seguono la stessa deformazione
  const k = testa(p.y, p.z), guancia = k * (1 - ss(Math.abs(p.y - .258), 0, .03)) * (1 - ss(p.z, .27, .315));
  p.x *= 1 + .05 * k + .13 * guancia; p.y -= k * (p.y - .27) * .03; p.z -= k * Math.max(0, p.z - .292) * .24; return p;
}
/** 0 pelle, 1 occhio, 2 baffo, 3 denti e unghie (un gatto tranquillo non li mostra) */
const pezzo = (u, v, p) => u > .76 && v > .835 && p.y > .26 && p.z > .265 ? 1 : u > .845 && u < .885 && v > .25 && v < .37 ? 2 : u > .725 && u < .80 && v > .24 && v < .335 ? 3 : 0;
function rimodella(g) {
  const p = g.attributes.position, uv = g.attributes.uv, t = new Float32Array(p.count), a = V(), c = V();
  g.setAttribute('riposo', p.clone());
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i); t[i] = pezzo(uv.getX(i), uv.getY(i), a);
    if (t[i] === 1) { c.copy(OCCHIO); c.x *= Math.sign(a.x); a.sub(c).multiplyScalar(1.1); a.z -= .0006; a.add(forma(c)); } else forma(a);
    p.setXYZ(i, a.x, a.y, a.z);
  }
  g.setAttribute('tipo', new THREE.BufferAttribute(t, 1));
}

function furMaterial(map, uni, shell) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .78, metalness: 0, side: shell ? THREE.FrontSide : THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = `attribute vec4 color;${shell ? 'attribute float sh;' : ''}uniform float uBreath,uLen;varying vec2 vFur;varying float vSh,vTipo;varying vec3 vPos;attribute vec3 riposo;attribute float tipo;\n`
      + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vTipo=tipo;vPos=riposo;
        vFur=color.rg;vSh=${shell ? 'sh' : '0.'};
        transformed+=normal*uBreath*smoothstep(-.12,.02,position.z)*smoothstep(.20,.06,position.z)*step(.1,position.y);
        ${shell ? `vec3 comb=vec3(0.,-.30,-1.);comb-=normal*dot(comb,normal);
        float viso=smoothstep(.215,.25,riposo.y)*smoothstep(.17,.215,riposo.z);vec3 fuori=vec3(position.x-sign(position.x)*.006,position.y-.268,-.02);fuori-=normal*dot(fuori,normal);   // sul muso il pelo va dal naso verso le guance
        comb=mix(comb,normalize(fuori+1e-5),viso);
        transformed+=(normal*(sh-.42*sh*sh)+comb*sh*sh*.9)*uLen*color.r*mix(1.,.62,viso);` : ''}`);
    s.fragmentShader = `uniform float uPup,uPalp;varying vec2 vFur;varying float vSh,vTipo;varying vec3 vPos;const vec3 OCCHIO=vec3(.0195,.2812,.2885);
      float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
      float cell(vec2 p){vec2 i=floor(p),f=fract(p);float r=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),c=i+o;vec2 q=o+vec2(h21(c),h21(c+17.3))-f;r=max(r,(.45+.55*h21(c+5.1))*smoothstep(.85,.0,length(q)));}return r;}
      float lucidoOcchio=0.;\n`
      + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        if(vTipo>2.5)discard;                                             // denti e unghie: un gatto tranquillo non li mostra
        ${shell ? 'if(vTipo>.5||vFur.r<.04)discard;' : ''}
        vec3 dO=vec3(abs(vPos.x),vPos.yz)-OCCHIO;
        if(vTipo>1.5)diffuseColor.rgb=vec3(.86,.83,.78);
        else if(vTipo>.5){                                                 // occhio: iride piena, bordo scuro, pupilla ovale, palpebre morbide
          vec3 e=dO/.0160;float r=length(e.xy-vec2(.10,.0));
          float a=atan(e.y,e.x),fib=n2(vec2(a*9.,r*3.))*.6+n2(vec2(a*23.,r*5.))*.4;
          vec3 ir=mix(vec3(.62,.50,.12),vec3(.34,.42,.13),smoothstep(.30,.72,r))*(.72+.5*fib);
          ir*=mix(1.25,.72,smoothstep(-.5,.6,e.y));                         // l'ombra della palpebra in alto
          vec2 q=(e.xy-vec2(.10,.0))/vec2(mix(.13,.46,uPup),.50);float pu=smoothstep(1.06,.94,length(q));
          diffuseColor.rgb=mix(ir,vec3(.006,.006,.008),pu);
          diffuseColor.rgb*=smoothstep(.98,.76,r);
          float su=mix(.50,-.62,uPalp)-e.x*e.x*.42-e.x*.10,giu=mix(-.66,-.60,uPalp)+e.x*e.x*.30;
          float palp=max(smoothstep(su-.05,su+.05,e.y),smoothstep(giu+.05,giu-.05,e.y)),orlo=max(smoothstep(su-.16,su-.02,e.y)*smoothstep(su+.24,su+.06,e.y),smoothstep(giu+.14,giu+.02,e.y)*smoothstep(giu-.2,giu-.04,e.y));
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.27,.15,.075),vec3(.045,.028,.022),orlo),max(palp,orlo*.9));
          float vivo=1.-max(palp,orlo);lucidoOcchio=vivo;
          diffuseColor.rgb+=vivo*.95*smoothstep(.17,.09,length(e.xy-vec2(vPos.x>0.?-.14:.34,.26)));   // riflesso del cielo, dallo stesso lato nei due occhi
        }else{
          vec3 c=diffuseColor.rgb;                                          // mantello rosso tigrato: più chiaro e caldo della foto, bianchi puliti
          float l=dot(c,vec3(.33)),sat=(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/max(.02,max(c.r,max(c.g,c.b)));
          vec3 rosso=pow(c,vec3(.90))*vec3(1.30,.98,.66),bianco=mix(vec3(l),c,.7)/max(l,.05)*pow(l,.62)*vec3(1.12,1.03,.93);
          c=mix(bianco,rosso,smoothstep(.16,.42,sat));
          float dist=length(dO.xy*vec2(.92,1.05)-vec2(.0008,0.)),davanti=step(.262,vPos.z)*step(.255,vPos.y);
          c=mix(c,mix(vec3(.62,.36,.17),vec3(.78,.62,.46),smoothstep(.006,-.012,dO.y))*(.9+.5*l),davanti*(1.-smoothstep(.0165,.0275,dist))*.85);           // alone chiaro attorno agli occhi
          c=mix(c,vec3(.05,.03,.024),davanti*(1.-smoothstep(.0106,.0128,dist))*.8);                      // contorno scuro
          vec2 fu=vMapUv*vec2(560.,820.),dx=fwidth(fu),fp=vec2(vPos.x*1150.,vPos.y*620.),dp=fwidth(fp);if(length(dx)>length(dp)*2.2){fu=fp;dx=dp;}   // dove la foto è stirata (sterno, ventre) le ciocche si contano sulla posizione
          float lv=max(0.,log2(max(dx.x,dx.y)*2.6)),li=floor(lv);   // ciocche sempre larghe almeno un paio di pixel: da lontano si fondono, non sfarfallano
          float lod=smoothstep(2.2,3.4,lv),hair=mix(cell(fu*exp2(-li)),cell(fu*exp2(-li-1.)+.37),fract(lv));hair=mix(hair,.62,lod);float ciuffo=n2(vMapUv*vec2(46.,58.))*.6+n2(vMapUv*vec2(120.,90.))*.4;
          float pelo=smoothstep(.02,.25,vFur.r);
          c*=mix(1.,mix(.74,1.08,vSh)*(.90+.18*ciuffo)*(.92+.14*hair),pelo);
          diffuseColor.rgb=c;
          ${shell ? `float so=vSh*vSh*.62+vSh*.14+.05;if(hair<so||davanti>.5&&dist<.0132)discard;` : ''}
        }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.42,vFur.g),.12,lucidoOcchio);`)
;
  };
  m.customProgramCacheKey = () => 'gatto3' + shell;
  return m;
}

export async function loadCat(mobile) {
  const src = (await loadModel('gatto')).scene;
  const G = new THREE.Group(), body = new THREE.Group();
  G.add(body); body.add(src);
  let skin; src.traverse(o => { if (o.isSkinnedMesh) skin = o; });
  const map = skin.material.map; map.anisotropy = 4;
  rimodella(skin.geometry);
  const uni = { uBreath: { value: 0 }, uLen: { value: .0082 }, uPup: { value: .45 }, uPalp: { value: 0 } };
  const base = skin.material = furMaterial(map, uni, false), fur = furMaterial(map, uni, true);
  skin.castShadow = skin.receiveShadow = true; skin.frustumCulled = false;

  const N = mobile ? 7 : 12, ig = new THREE.InstancedBufferGeometry().copy(skin.geometry);
  ig.instanceCount = N;
  ig.setAttribute('sh', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N }, (_, i) => (i + 1) / N), 1));
  const shell = new THREE.SkinnedMesh(ig, fur);
  shell.bind(skin.skeleton, skin.bindMatrix); shell.frustumCulled = false; shell.receiveShadow = true;
  skin.parent.add(shell);

  // coda più lunga e affusolata del modello d'origine: le vertebre si distanziano, la pelle le segue
  src.traverse(o => { if (/^tail[1-4]$/.test(o.name)) o.position.multiplyScalar(1.28); });

  // ---- scheletro: per ogni osso rotazione totale D rispetto al riposo, in assi del modello
  body.updateMatrixWorld(true);
  const B = {}, list = [];
  src.traverse(o => {
    if (!o.isBone) return;
    const q = new THREE.Quaternion(), r = V(); o.matrixWorld.decompose(r, q, V());
    const b = { o, r, q, up: B[o.parent.name], D: new THREE.Quaternion(), own: new THREE.Quaternion(), p: r.clone(), abs: false };
    if (!b.up) { const pq = o.parent.getWorldQuaternion(new THREE.Quaternion()); b.pq = pq; }
    B[o.name] = b; list.push(b);
  });
  const t1 = new THREE.Quaternion(), tv = V();
  const solve = b => {
    if (b.up) {
      if (!b.abs) b.D.copy(b.up.D).multiply(b.own);
      b.p.copy(b.r).sub(b.up.r).applyQuaternion(b.up.D).add(b.up.p);
      t1.copy(b.up.D).multiply(b.up.q).invert();
    } else { b.D.copy(b.own); t1.copy(b.pq).invert(); }
    b.o.quaternion.copy(t1).multiply(b.D).multiply(b.q);
  };
  const eu = new THREE.Euler(), rot = (n, x = 0, y = 0, z = 0) => B[n].own.setFromEuler(eu.set(x, y, z, 'YXZ'));
  const ang = v => Math.atan2(-v.y, v.z);
  for (const l of LEGS) {
    const b = l.b = [0, 1, 2, 3].map(i => B[l.k + i + l.s]);
    b.forEach(q => { q.abs = true; });
    l.seg = [0, 1, 2].map(i => b[i + 1].r.clone().sub(b[i].r));
    l.a = l.seg.map(ang); l.len = l.seg.map(v => Math.hypot(v.y, v.z));
    l.foot = b[3].r.clone(); l.bend = l.k === 'f' ? 1 : -1; l.side = l.s === 'L' ? 1 : -1;
    l.root = B[(l.k === 'f' ? 'scap' : 'pelv') + l.s];
  }
  const legSet = new Set(LEGS.flatMap(l => l.b)), late = list.filter(b => !legSet.has(b));

  const st = { ph: 0, v: 0, air: 0, sit: 0, still: 0, turn: 0, tail: 0, alert: 0, hy: 0, hp: 0, crouch: 0, land: 0, wasAir: false, blink: 0 };
  const T = V(), inv = new THREE.Quaternion(), pelvis = B.pelvL.r.clone(), hipP = V();

  function leg(l, i, amp, duty, lift, am, airK, vy) {
    const p = (st.ph + curve(st.va, SPEED, l.ph)) % 1, front = l.k === 'f';
    let z, y = 0, mu, toe;
    if (p < duty) {                                   // appoggio: la zampa scorre all'indietro alla velocità del suolo
      const t = p / duty; z = 1 - 2 * t;
      mu = ss(t, .55, 1) * (front ? .55 : .45); toe = -mu * .35 + ss(t, .75, 1) * .25;
    } else {                                          // volo: richiama, piega il polso, distende
      const t = (p - duty) / (1 - duty), e = t * t * (3 - 2 * t); z = -1 + 2 * e;
      y = Math.sin(Math.PI * Math.pow(t, .85)); mu = mix(front ? .55 : .45, -.12, ss(t, .35, 1)) + Math.sin(Math.PI * t) * (front ? 1.05 : .5);
      toe = mu + Math.sin(Math.PI * t) * .5;
    }
    const bias = front ? .012 : .01;
    T.copy(l.foot); T.z += (z * amp + bias) * am * st.dir; T.y += y * lift * am;
    mu *= am; toe *= am;
    if (airK > .001) {                                // salto: slancio dietro, presa davanti
      const up = cl(vy * .4 + .5, 0, 1);
      const az = front ? mix(.10, .05, up) : mix(.02, -.13, up), ay = front ? mix(.03, .10, up) : mix(.10, .015, up);
      T.z = mix(T.z, l.foot.z + az, airK); T.y = mix(T.y, l.foot.y + ay, airK);
      mu = mix(mu, front ? mix(-.2, .9, up) : mix(.1, .9, up), airK); toe = mix(toe, front ? mix(-.2, 1, up) : 1, airK);
    }
    if (st.sit > .001) {
      T.z = mix(T.z, l.foot.z + (front ? -.045 : .105), st.sit); T.y = mix(T.y, l.foot.y, st.sit);
      mu = mix(mu, front ? .02 : -.92, st.sit); toe = mix(toe, 0, st.sit);
    }
    // dal riferimento a terra a quello del corpo
    T.sub(body.position).applyQuaternion(inv);
    mu -= st.pitch; toe -= st.pitch;
    const [b0, b1, b2, b3] = l.b;
    solveRoot(b0);
    const m = l.seg[2], c = Math.cos(mu), s = Math.sin(mu);
    let wy = T.y - (m.y * c - m.z * s) - b0.p.y, wz = T.z - (m.y * s + m.z * c) - b0.p.z;
    const L = l.len, d = cl(Math.hypot(wy, wz), Math.abs(L[0] - L[1]) + .008, (L[0] + L[1]) * .998);
    const a = Math.atan2(-wy, wz), k = Math.acos(cl((L[0] * L[0] + d * d - L[1] * L[1]) / (2 * L[0] * d), -1, 1));
    const a0 = a + l.bend * k, ky = -Math.sin(a0) * L[0], kz = Math.cos(a0) * L[0];
    const wy2 = -Math.sin(a) * d, wz2 = Math.cos(a) * d, a1 = Math.atan2(-(wy2 - ky), wz2 - kz);
    b0.D.setFromAxisAngle(X, a0 - l.a[0]); b1.D.setFromAxisAngle(X, a1 - l.a[1]);
    b2.D.setFromAxisAngle(X, mu); b3.D.setFromAxisAngle(X, toe);
    l.b.forEach(solve);
  }
  const solveRoot = b => b.p.copy(b.r).sub(b.up.r).applyQuaternion(b.up.D).add(b.up.p);

  /** v velocità con segno, yr velocità di svolta, air in volo, vy velocità verticale, hy/hp sguardo, alert 0..1, look: verso cui punta la testa */
  function animate({ v = 0, yr = 0, air = false, vy = 0, hy = 0, hp = 0, alert = 0, basso = false, dt = .016, time = 0 }) {
    const va = Math.abs(v); st.va = damp(st.va ?? 0, va, 12, dt); st.dir = v < -.05 ? -1 : 1;
    const am = ss(st.va, .03, .45), ga = ss(st.va, 2.8, 5), cad = curve(st.va, SPEED, CADENCE), duty = curve(st.va, SPEED, DUTY);
    if (!air) st.ph = (st.ph + dt * cad * am) % 1;
    st.air = damp(st.air, air ? 1 : 0, air ? 16 : 11, dt);
    if (st.wasAir && !air) st.land = 1; st.wasAir = air; st.land = damp(st.land, 0, 7, dt);
    st.still = va < .05 && Math.abs(yr) < .1 && !air ? st.still + dt : 0;
    st.sit = damp(st.sit, st.still > 6 && !basso ? 1 : 0, st.still > 6 ? 2.6 : 7, dt);
    st.turn = damp(st.turn, cl(yr, -3, 3), 6, dt); st.tail = damp(st.tail, st.turn, 2.5, dt);
    st.alert = damp(st.alert, alert, 5, dt); st.hy = damp(st.hy, hy, 7, dt); st.hp = damp(st.hp, hp, 7, dt);
    const sit = ss(st.sit, 0, 1), g = st.ph * TAU, calm = 1 - am, a1 = st.air;
    const breath = Math.sin(time * mix(2.6, 7, am));
    uni.uBreath.value = (breath * .5 + .5) * .0035;

    // palpebre: battito ogni quattro o cinque secondi, socchiuse quando riposa seduto; pupilla larga quando è attento
    st.bat = (st.bat ?? 2) - dt; if (st.bat < 0) st.bat = 3.2 + 2.6 * (Math.sin(time * 7.3) * .5 + .5);
    const riposo = ss(st.still, 9, 14) * (1 - st.alert) * .42, bat = st.bat < .26 ? Math.sin(st.bat / .26 * Math.PI) : 0;
    uni.uPalp.value = Math.max(.10 + riposo, bat); uni.uPup.value = damp(uni.uPup.value, .42 + st.alert * .45, 3, dt);

    // ---- colonna: ondeggia di lato al passo, si flette nel galoppo
    const flex = (Math.cos(g - .5) * .30 * ga) * (1 - a1) + a1 * mix(.22, -.16, cl(vy * .4 + .5, 0, 1));
    const swayW = Math.sin(g) * am * (1 - ga), lat = st.turn * .11;
    const bob = Math.sin(g * 2 + .6) * .0035 * am * (1 - ga) + Math.sin(g + 1.3) * .020 * ga * (1 - a1);
    st.pitch = Math.sin(g + .2) * .085 * ga * (1 - a1) - sit * .50 - st.land * .06;
    body.quaternion.setFromEuler(eu.set(st.pitch, 0, -st.turn * .035 * am + swayW * .02, 'YXZ'));
    const low = -.013 * am - .008 * ga - .006 * calm - st.land * .035 - st.alert * .014 * am;
    hipP.copy(pelvis).setX(0).applyQuaternion(body.quaternion);
    body.position.set(swayW * .006, mix(bob + low, .098 - hipP.y, sit), mix(0, -.131 - hipP.z + .012, sit));
    inv.copy(body.quaternion).invert();
    rot('hips');
    rot('chest', flex * .8 - sit * .22, lat + swayW * .05, swayW * .045);
    rot('loin', -flex - .02 * sit, -lat * 1.1 + swayW * .07, -swayW * .06);
    st.giu = damp(st.giu ?? 0, basso ? 1 : 0, 5, dt);
    const neckUp = (mix(.16, .02, ga) + .16 * calm + st.alert * .2 - sit * .02) * (1 - st.giu * .9) - st.giu * .06;  // con la dashcam tiene la testa bassa
    rot('neck', -flex * .4 - neckUp, st.hy * .45 + lat * .6, -swayW * .03);
    // testa stabile nello spazio: compensa beccheggio e flessione
    const hx = -st.pitch - flex * .4 + neckUp + sit * .22 + st.hp + Math.sin(g * 2) * .012 * am;
    rot('head', hx, st.hy * .55 + lat * .5 - swayW * .05, st.hy * -.12);
    B.ears.own.copy(B.head.own);   // nello scheletro originale le orecchie sono figlie del collo: stesso perno, stessa rotazione della testa
    rot('jaw', am * ga * .10 + Math.max(0, Math.sin(time * 9)) * .05 * ga);
    for (const [n, s, k] of [['earTipL', 1, 0], ['earTipR', -1, 1]]) {
      const flick = Math.sin(time * .83 + k * 4) > .94 ? Math.sin(time * 34) * .35 : 0;
      rot(n, -ga * .55 - a1 * .3 + st.alert * .12, s * (Math.sin(time * (.6 + k * .37) + k * 2) * .28 * (1 - st.alert) - ga * .5 + flick), s * -.05);
    }
    // scapole che rullano sotto il pelo
    LEGS.forEach(l => {
      const p = ((st.ph + curve(st.va, SPEED, l.ph)) % 1) * TAU, w = am * (1 - ga * .5);
      if (l.k === 'f') rot('scap' + l.s, 0, -l.side * Math.cos(p) * .24 * w, l.side * (Math.sin(p) * .26 * w + .05));
      else rot('pelv' + l.s, 0, -l.side * Math.cos(p) * .12 * w, l.side * Math.sin(p) * .14 * w);
    });
    // coda: catena con ritardo
    const lift = mix(mix(-.75, -.22, am), -.95, ga) - st.alert * .25;
    for (let i = 0; i < 5; i++) {
      const w = Math.sin(time * mix(1.1, 2.1, am) - i * .75) * (.10 + i * .035) * (1 - ga * .4) + (i > 2 ? Math.sin(time * 7 - i) * .10 * st.alert : 0);
      const pitch = i === 0 ? lift : mix(.13, -.05, am) + Math.sin(time * 1.3 - i * .8) * .05 + ga * .10 + Math.sin(g - i * .6) * .10 * ga;
      rot('tail' + i, mix(pitch, i === 0 ? -.72 + .5 : i === 1 ? -.42 : -.12, sit), mix(w - st.tail * .16, i ? .46 + w * .3 : .25, sit), 0);
    }
    late.forEach(solve);
    const amp = Math.min(.185, st.va * duty / cad / 2), lh = mix(.03, .062, ss(st.va, .5, 4));
    LEGS.forEach((l, i) => leg(l, i, amp, duty, lh, am * (1 - a1), a1, vy));
  }
  animate({});
  return { G, body, mats: [base, fur], animate, state: st, tris: ig.index.count / 3 * (N + 1) };
}
