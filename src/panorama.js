// La città vista dall'alto: oltre il raggio in cui si disegnano le case vere (celle da 64 m) restano le stesse masse, con gli stessi colori, unite a riquadri di 512 m.
// Ogni vertice sa a quale cella appartiene: dove la cella vera è già in piedi quella lontana sparisce, quindi le due non si sovrappongono mai. Si prepara a pezzi la prima volta che si vola.
import * as THREE from 'three';

const LATO = 512;
/** celle: elenco { x, z, b, L, d } · masse(cella, bins): riempie bins.far · mat: materiale delle sagome */
export function creaPanorama({ celle, C, masse, mat, scena, vicino }) {
  const ci = Math.min(...celle.map(c => Math.floor(c.x / C))), cj = Math.min(...celle.map(c => Math.floor(c.z / C))), nc = Math.max(...celle.map(c => Math.floor(c.x / C))) - ci + 1, nr = Math.max(...celle.map(c => Math.floor(c.z / C))) - cj + 1;
  const dati = new Uint8Array(nc * nr), tex = new THREE.DataTexture(dati, nc, nr, THREE.RedFormat); tex.needsUpdate = true;
  const root = new THREE.Group(); root.visible = false; root.name = 'panorama'; scena.add(root);
  const nasce = { value: 0 };   // tutte le masse insieme, in dissolvenza: mai un quartiere per volta
  const m = mat.clone(); m.onBeforeCompile = (s, r) => { mat.onBeforeCompile(s, r); s.uniforms.tCelle = { value: tex }; s.uniforms.uNasce = nasce; s.fragmentShader = 'uniform float uNasce;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(uNasce<1.&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>uNasce)discard;'); s.vertexShader = 'uniform sampler2D tCelle;attribute vec2 cella;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nif(texelFetch(tCelle,ivec2(cella),0).r>.5)gl_Position=vec4(2.,2.,2.,1.);'); }; m.customProgramCacheKey = () => mat.customProgramCacheKey() + 'panorama';
  function* costruisci() {
    const T = new Map(); for (const c of celle) { const k = Math.floor(c.x / LATO) + ',' + Math.floor(c.z / LATO); (T.get(k) || T.set(k, []).get(k)).push(c); }
    for (const l of T.values()) { const bins = {}, cel = [];
      for (const c of l) { masse(c, bins); const n = (bins.far?.p.length || 0) / 3, a = Math.floor(c.x / C) - ci, b = Math.floor(c.z / C) - cj; while (cel.length < n * 2) cel.push(a, b); yield; }
      const b = bins.far; if (!b) continue; const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', b.p, 3], ['normal', b.n, 3], ['color', b.c, 3], ['g', b.g, 1], ['cella', cel, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(b.i); const o = new THREE.Mesh(g, m); g.computeBoundingSphere(); o.renderOrder = 42; root.add(o); yield; }
  }
  let lavoro = null, pronto = false;
  return { root, get pronto() { return pronto; },
    /** acceso: si sta volando. ms: tempo concesso alla preparazione in questo fotogramma */
    update(acceso, ms = 4, x = 0, z = 0, R = 1e9) {
      root.visible = acceso && pronto; if (!acceso) return; if (pronto) nasce.value = Math.min(1, nasce.value + .014); else { lavoro ||= costruisci(); const t = performance.now(); do if (lavoro.next().done) { pronto = true; lavoro = null; break; } while (performance.now() - t < ms); }
      let cambia = false; for (const c of celle) { const i = (Math.floor(c.z / C) - cj) * nc + Math.floor(c.x / C) - ci, v = vicino(c) ? 255 : 0; if (dati[i] !== v) { dati[i] = v; cambia = true; } } if (cambia) tex.needsUpdate = true;
      for (const o of root.children) { const s = o.geometry.boundingSphere; if (s) o.visible = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < R; }
    } };
}

/** Pianta intera del suolo negli stessi codici della finestra ravvicinata (R selciato, G verde): fuori da quella, dall'alto si leggono comunque strade, piazze e prati. */
export function piantaSuolo(carta, mobile, luci = []) {
  const [x0, z0, x1, z1] = carta.area, W = mobile ? 1024 : 2048, cv = document.createElement('canvas'); cv.width = cv.height = W; const c = cv.getContext('2d'), X = x => (x - x0) / (x1 - x0) * W, Z = z => (z - z0) / (z1 - z0) * W, F = { a: '#000', b: '#f00', c: '#050', d: '#070', v: '#0f0' };
  const traccia = r => { r.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q[0]), Z(q[1]))); c.closePath(); };
  c.fillStyle = F.v; c.fillRect(0, 0, W, W); c.fillStyle = F.b; c.beginPath(); traccia(carta.interno); c.fill(); for (const p of carta.sup) { c.fillStyle = F[p.k]; c.beginPath(); for (const r of p.r) traccia(r); c.fill('evenodd'); }
  // B: chiazze di luce dei lampioni, per vedere di notte le vie dall'alto anche dove i lampioni veri non sono accesi
  c.globalCompositeOperation = 'lighter'; const R = 15 / (x1 - x0) * W; for (const [x, z] of luci) { const g = c.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), R); g.addColorStop(0, '#0000b0'); g.addColorStop(.35, '#000050'); g.addColorStop(1, '#000000'); c.fillStyle = g; c.fillRect(X(x) - R, Z(z) - R, 2 * R, 2 * R); } c.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return { t, q: new THREE.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) };
}

/** Chiome lontane: una sfera schiacciata per albero, a riquadri. lista: celle da 32 m con gli alberi · FAR: oltre questa distanza le chiome vere non si disegnano più */
export function creaChiome({ celle, C, FAR, prepara, forme, scena }) {
  const root = new THREE.Group(), uP = { value: new THREE.Vector2(1e9, 0) }, livelli = [[60, new THREE.IcosahedronGeometry(1, 1)], [420, new THREE.IcosahedronGeometry(1.05, 0)], [1e9, new THREE.OctahedronGeometry(1.12, 0)]], geo = livelli[2][1], mat = new THREE.MeshLambertMaterial({ flatShading: true }); root.visible = false; scena.add(root);
  mat.onBeforeCompile = s => { s.uniforms.uVicino = uP; s.vertexShader = 'uniform vec2 uVicino;varying float vAlto;\n' + s.vertexShader.replace('#include <project_vertex>', `vAlto=position.y;
    #include <project_vertex>
    vec2 ce=(floor(instanceMatrix[3].xz/${C}.)+.5)*${C}.,dd=max(vec2(0.),abs(ce-uVicino)-${C / 2}.);if(length(dd)<${FAR}.)gl_Position=vec4(2.,2.,2.,1.);`); s.fragmentShader = 'varying float vAlto;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.42,1.05,smoothstep(-.8,.7,vAlto));'); };
  function* costruisci() {
    const T = new Map(); for (const c of celle) { const k = Math.floor(c.x / LATO) + ',' + Math.floor(c.z / LATO); (T.get(k) || T.set(k, []).get(k)).push(c); } const M = new THREE.Matrix4(), D = new THREE.Matrix4(), P = new THREE.Vector3(), col = new THREE.Color();
    for (const l of T.values()) { const a = l.flatMap(c => c.a).filter(t => t.s > .9); if (!a.length) continue; const o = new THREE.InstancedMesh(geo, mat, a.length); let k = 0; for (const t of a) { if (!t.m) prepara(t); M.fromArray(t.m); const f = forme[t.k]; D.makeScale(f.r, f.h, f.r).setPosition(0, f.y, 0); M.multiply(D); o.setMatrixAt(k, M); o.setColorAt(k++, col.setRGB(...t.c)); if (k % 400 === 0) yield; } o.renderOrder = 44; o.computeBoundingSphere(); root.add(o); yield; }
  }
  let lavoro = null, pronto = false;
  return { root, rifai() { for (const o of [...root.children]) { root.remove(o); o.dispose(); } lavoro = null; pronto = false; }, update(acceso, x, z, ms = 2, R = 1e9) { root.visible = acceso && pronto; if (!acceso) return; uP.value.set(x, z); for (const o of root.children) { const d = Math.hypot(o.boundingSphere.center.x - x, o.boundingSphere.center.z - z) - o.boundingSphere.radius; o.visible = d < R; if (o.visible) o.geometry = livelli.find(l => d < l[0])[1]; }   /* 80, 20 o 8 triangoli a chioma: da lontano sono pochi pixel e costavano metà del fotogramma */ if (pronto) return; lavoro ||= costruisci(); const t = performance.now(); do if (lavoro.next().done) { pronto = true; lavoro = null; break; } while (performance.now() - t < ms); } };
}
