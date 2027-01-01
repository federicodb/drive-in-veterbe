// Ora solare, sole e luna reali per Viterbo, luce emisferica di rimbalzo, lampioni e fari volumetrici.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { uLume } from './render/lume.js';
import * as K from './things.js';
import { night } from './city.js';
import { calendario } from './stagioni.js';

const D = Math.PI / 180;
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mx = (a, b, t) => a + (b - a) * t;
export const KEY = K.SUN.clone();

const memo = new Map();
const offset = d => {   // Intl è lento: un valore per ora basta
  const k = Math.floor(d.getTime() / 36e5); if (!memo.has(k)) { if (memo.size > 50) memo.clear(); memo.set(k, calcOffset(d)); } return memo.get(k);
};
const calcOffset = d => {
  const p = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Rome', hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric'
  }).formatToParts(d);
  const g = t => +p.find(x => x.type === t).value;
  return (Date.UTC(g('year'), g('month') - 1, g('day'), g('hour')) - Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours())) / 36e5;
};

export function romeHour(d = new Date()) {
  return (((d.getTime() / 36e5) + offset(d)) % 24 + 24) % 24;
}

function horiz(ra, dec, T, lat, lon) {
  const gm = 280.46061837 + 360.98564736629 * T;
  const ha = (gm + lon) * D - ra;
  const la = lat * D;
  const y = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha);
  const e = -Math.cos(dec) * Math.sin(ha);
  const n = Math.cos(la) * Math.sin(dec) - Math.sin(la) * Math.cos(dec) * Math.cos(ha);
  return new THREE.Vector3(e, y, -n);
}

const eq = (l, b) => {
  const e = 23.439 * D;
  return [
    Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)),
    Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l))
  ];
};

export function heavens(h, lat = 42.4168, lon = 12.105, day = calendario.data) {
  const o = offset(day);
  const loc = new Date(day.getTime() + o * 36e5);
  const T = (Date.UTC(loc.getUTCFullYear(), loc.getUTCMonth(), loc.getUTCDate()) + (h - o) * 36e5) / 864e5 - 10957.5;
  const g = (357.529 + .98560028 * T) * D;
  const l = (280.459 + .98564736 * T + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * D;
  const sun = horiz(...eq(l, 0), T, lat, lon);
  const M = (134.963 + 13.064993 * T) * D;
  const F = (93.272 + 13.22935 * T) * D;
  const ml = (218.316 + 13.176396 * T + 6.289 * Math.sin(M)) * D;
  const mb = 5.128 * D * Math.sin(F);
  const moon = horiz(...eq(ml, mb), T, lat, lon);
  return { sun, moon, phase: (1 - Math.cos(ml - l)) / 2, spin: T * 6.300388 };
}

export function makeDay(renderer, scene, sky, hills, sun, mobile) {
  const pm = new THREE.PMREMGenerator(renderer);
  const es = new THREE.Scene();
  const dome = new THREE.Mesh(sky.geometry, sky.material);
  dome.frustumCulled = false;
  es.add(dome);
  let rt = null;
  const last = new THREE.Vector3(9, 9, 9);
  const u = sky.material.uniforms;

  // Luce emisferica di rimbalzo (rende i vicoli di peperino morbidi e atmosferici)
  const hemi = new THREE.HemisphereLight(0x9bb8d6, 0x5c4636, 0.55);
  scene.add(hemi);

  const S = { h: 17.3, speed: 45, alt: 0, night: 0, dark: 0, lat: 42.4168, lon: 12.105, adesso: false, /* vero: segue l'orologio di Roma */ set(h) { this.adesso = false; this.h = (h % 24 + 24) % 24; last.set(9, 9, 9); } };

  // Lampioni: luci puntiformi dinamiche sui più vicini + aloni HDR (che attivano il Bloom!)
  // Non sono luci di scena (ogni luce costa a ogni pixel): illumina la mappa di render/lume.js; qui restano le otto più vicine per gli aloni nella nebbia.
  const pool = Array.from({ length: mobile ? 4 : 8 }, () => ({ position: new THREE.Vector3(), intensity: 0 }));
  const spot = new THREE.SpotLight(0xfff6e8, 0, 155, 0.64, 0.58, 1.05);
  scene.add(spot, spot.target);

  // Cono volumetrico lungo e cinematografico per i fari di notte (auto & moto)
  const coneGeo = new THREE.ConeGeometry(5.2, 34, 24, 1, true);
  coneGeo.translate(0, -17, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uOp: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uOp; varying vec2 vUv; varying vec3 vN, vV; void main() { float edge = pow(abs(dot(vN, vV)), 1.6); float fade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.82, vUv.y); gl_FragColor = vec4(vec3(1.0, 0.94, 0.82) * edge * fade * uOp * 0.05, 1.0); }'
  });
  const beam = new THREE.Mesh(coneGeo, coneMat);
  beam.visible = false;
  beam.renderOrder = 5;
  scene.add(beam);

  let lamps = [], near = [], nt = 0;
  const lg = new THREE.Group();
  scene.add(lg);

  const gm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { n: { value: 0 }, h: { value: 800 }, v: { value: 0 } },
    vertexShader: 'uniform float h; varying float d; void main(){ vec4 q = modelViewMatrix * vec4(position, 1.); d = -q.z; gl_Position = projectionMatrix * q; gl_PointSize = clamp(1.7 * h / max(1.0, d), 2., 120.); }',
    fragmentShader: 'varying float d; uniform float n, v; void main(){ float r = length(gl_PointCoord - .5) * 2.; float f = exp(-d * mix(.0052, .0015, v)); gl_FragColor = vec4(vec3(1.06, .96, .84) * n * f * (pow(max(0., 1. - r), 3.4) * .055 + smoothstep(.11, .03, r) * .60), 1.); }'
  });
  const iron = new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: .55, metalness: .6 });
  const bulb = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: .28, emissive: 0xfff2de, emissiveIntensity: 0 }), zinco = new THREE.MeshStandardMaterial({ color: 0x8b9092, roughness: .5, metalness: .7 });

  S.setLamps = L => {
    lamps = L; nt = 0;
    for (const o of [...lg.children]) { lg.remove(o); o.geometry.dispose(); }
    if (!L.length) return;
    const O = new THREE.Object3D();
    const post = L.filter(l => l.k === 'lanterna' || !l.k && !l.n), arm = L.filter(l => l.k === 'muro' || !l.k && l.n), pali = L.filter(l => l.k === 'palo'), lant = [...post, ...arm], gira = (o, q) => { o.rotation.y = Math.atan2(-q.n.x, -q.n.z); };
    const inst = (g, m, l, f) => {
      if (!l.length) return;
      const i = new THREE.InstancedMesh(g, m, l.length);
      l.forEach((q, k) => {
        O.position.set(q.x, q.y, q.z); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1);
        f(O, q); O.updateMatrix(); i.setMatrixAt(k, O.matrix);
      });
      i.castShadow = m === iron;
      i.frustumCulled = false;
      lg.add(i);
    };
    inst(new THREE.CylinderGeometry(.045, .075, 3.7, 10).translate(0, -2, 0), iron, post, () => {});
    inst(new THREE.BoxGeometry(.04, .04, .75).translate(0, .28, .36), iron, arm, gira);
    // lanterna a gabbia senza vetri: quattro montanti, cappello, piastra LED rivolta in basso
    const gabbia = mergeGeometries([...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => new THREE.BoxGeometry(.016, .40, .016).applyMatrix4(new THREE.Matrix4().makeShear(0, a * .16, 0, 0, 0, b * .16)).translate(a * .125, .02, b * .125)), new THREE.BoxGeometry(.21, .02, .21).translate(0, -.19, 0), new THREE.ConeGeometry(.25, .17, 4).rotateY(Math.PI / 4).translate(0, .30, 0)].map(g => g.index ? g.toNonIndexed() : g));
    inst(gabbia, iron, lant, () => {}); inst(new THREE.BoxGeometry(.19, .025, .19).translate(0, .205, 0), bulb, lant, () => {});
    // palo stradale: fusto rastremato zincato, braccio e armatura piatta
    inst(new THREE.CylinderGeometry(.05, .085, 1, 10).translate(0, -.5, 0), zinco, pali, (o, q) => { o.position.set(q.x - q.n.x * q.br, q.y + .05, q.z - q.n.z * q.br); o.scale.set(1, q.h + .15, 1); });
    inst(new THREE.BoxGeometry(.05, .05, 1).translate(0, .04, .5), zinco, pali, (o, q) => { gira(o, q); o.scale.set(1, 1, q.br); });
    inst(new THREE.BoxGeometry(.24, .07, .56).translate(0, .06, -.12), zinco, pali, gira); inst(new THREE.BoxGeometry(.18, .012, .40).translate(0, .018, -.12), bulb, pali, gira);
    if (!punti) S.setPunti(L);
  };
  /** Le lampade di tutta la città sono un solo gruppo di punti, sempre presente: nessuna si accende arrivandoci. */
  let quotaV = 0; S.volo = v => { quotaV = v; }; let punti = null; S.setPunti = L => { if (punti) { scene.remove(punti); punti.geometry.dispose(); } punti = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(l => [l.x, l.y, l.z]), 3)), gm); punti.frustumCulled = false; scene.add(punti); };

  S.lampAt = (x, z) => {
    let s = 0;
    for (const l of near) s += Math.max(0, 1 - Math.hypot(l.x - x, l.z - z) / 14);
    return Math.min(1, s) * S.dark;
  };

  let nubi = -1; const grigio_ = new THREE.Color();
  /** a: atmosfera (src/atmosfera.js); senza, cielo sereno come prima */
  S.update = (dt, p, h, a_) => {
    S.h += dt * S.speed / 3600; if (S.h >= 24) { S.h %= 24; calendario.passa(); }
    const q = heavens(S.h, S.lat, S.lon);
    const a = Math.asin(q.sun.y) / D;
    S.alt = a;
    K.SUN.copy(q.sun);
    K.MOON.copy(q.moon);

    const day = sm(-9, 2, a), dusk = 1 - sm(3, 18, a), dark = 1 - sm(-5, 1.8, a);
    S.night = 1 - day; S.dark = dark;
    u.day.value = Math.pow(day, 1.55);
    u.dusk.value = dusk;
    u.spin.value = q.spin;
    u.glow.value = dark;

    const useSun = a > -1.5;
    const k = useSun ? q.sun : q.moon;
    if (KEY.distanceTo(k) > .0035) KEY.copy(k);
    if (KEY.y < .035) { KEY.y = .035; KEY.normalize(); }

    if (useSun) {
      sun.intensity = 4.9 * sm(-1.2, 9, a);
      sun.color.setRGB(1, mx(.42, .76, sm(-1, 14, a)), mx(.16, .52, sm(0, 18, a)));
    } else {
      sun.intensity = .18 * Math.max(0.25, q.phase) * sm(0, .25, q.moon.y);
      sun.color.setRGB(.55, .70, 1);
    }

    const ch = a_ ? a_.chiuso || 0 : 0; if (a_) { sun.intensity *= a_.luce; a_.sole.copy(KEY); u.cumuli.value = a_.cumuli; u.velo.value = a_.velo; u.arco.value = a_.arco; u.corsa.value.set(a_.cielo.x, a_.cielo.y).multiplyScalar(.00055); }

    // Luce emisferica dinamica: calda al tramonto, fresca di notte; con il cielo chiuso la luce arriva da tutta la volta
    hemi.intensity = mx(0.24, 0.58 + .34 * ch, day);
    hemi.color.setRGB(mx(.22, .69, day), mx(.28, .73, day), mx(.45, .80, day));
    if (ch > 0) hemi.color.lerp(grigio_.setRGB(.66, .69, .73).multiplyScalar(mx(.3, 1, day)), ch); hemi.groundColor.setRGB(mx(.08, .38, day), mx(.06, .28, day), mx(.05, .21, day));

    const h0 = S.h;
    const ev = h0 > 12 ? 1 - sm(22, 24.5, h0) * .72 : mx(.14, .38, sm(5, 7, h0));
    night.uLit.value = dark * .62 * ev;

    // Nebbia atmosferica calda al tramonto, azzurro-notte dopo il crepuscolo
    const f = scene.fog.color.setRGB(.42, .44, .45);
    f.lerp(new THREE.Color(.52, .28, .17), dusk * .82).multiplyScalar(Math.pow(day, 1.35));
    if (ch > 0) f.lerp(grigio_.setRGB(.40, .42, .45).multiplyScalar(Math.pow(day, 1.35) * mx(1, .6, dusk)), ch * .85); if (a_) scene.fog.density = .0026 * (1 + .55 * a_.velo + 1.5 * a_.piove) * (1 - .9 * Math.min(1, (scene.fog.volo || 0) / .82)) + (mobile ? .0075 * a_.foschia : .0009 * a_.foschia);
    f.r += .014 * dark; f.g += .012 * dark; f.b += .018 * dark;

    if (hills.monti) hills.monti.update(KEY, sun, hemi, f, dusk, a_);
    else hills.traverse(o => {
      if (o.isMesh) o.material.color.copy(o.material.userData.c).multiplyScalar(Math.max(.015, day * mx(1, .45, dusk)));
    });

    const nu_ = a_ ? a_.cumuli + a_.velo * .5 : 0;
    if (last.distanceTo(q.sun) > (a > -12 && a < 12 ? .02 : .05) || Math.abs(nu_ - nubi) > .06) {
      last.copy(q.sun); nubi = nu_;
      u.disc.value = 0;
      const n = pm.fromScene(es, 0, .1, 100);
      u.disc.value = 1;
      scene.environment = n.texture;
      rt?.dispose();
      rt = n;
    }

    // Interruttore crepuscolare reale: i lampioni si accendono già pieni al crepuscolo civile
    const acc = sm(.16, .40, dark);
    bulb.emissiveIntensity = acc * 4.2;
    gm.uniforms.n.value = acc;
    gm.uniforms.h.value = h;
    gm.uniforms.v.value = quotaV;

    if ((nt -= dt) < 0) {
      nt = .22;
      near = lamps
        .map(l => ({ l, d: (l.x - p.x) ** 2 + (l.z - p.z) ** 2 }))
        .sort((a, b) => a.d - b.d)
        .slice(0, pool.length)
        .map(o => o.l);
    }

    uLume.w = acc * 30;
    pool.forEach((o, i) => {
      const l = near[i];
      if (!l) { o.intensity = 0; return; }
      if (o.l !== l) {
        o.f = Math.max(0, (o.f ?? 0) - dt * 5);
        if (o.f === 0) {
          o.l = l;
          o.position.set(l.x + (l.n ? l.n.x * .25 : 0), l.y - .1, l.z + (l.n ? l.n.z * .25 : 0));
        }
      } else {
        o.f = Math.min(1, (o.f ?? 0) + dt * 4);
      }
      o.intensity = acc * o.f * 16;
    });
  };

  S.pool = pool;
  S.spot = spot;
  S.beam = beam;
  S.beamMat = coneMat;
  return S;
}
