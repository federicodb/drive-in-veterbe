// Pisciacane: i cilindri di pietra che nel centro di Viterbo proteggono gli spigoli delle case dai mozzi e dalle ruote.
// Misurati: gli spigoli (Carta Tecnica Regionale) e le vie. STIMATO: quali spigoli ne hanno uno e le misure; nessuna fonte aperta li censisce. Chi li conosce può correggere TOLTI e AGGIUNTI.
import * as THREE from 'three';
const TOLTI = [], AGGIUNTI = [];      // [x, z] in metri di gioco
const caso = (x, z) => { const s = Math.sin(Math.round(x * 4) * 12.9898 + Math.round(z * 4) * 78.233) * 43758.5453; return s - Math.floor(s); };

/** edifici: anelli [[x,z],…]; strade; solido, pubblico, centro: funzioni di x,z → [[x, z, rotazione, raggio, altezza], …] */
export function trovaPisciacane({ edifici, strade, solido, pubblico, centro }) {
  const C = 12, celle = new Map(), kk = (x, z) => Math.floor(x / C) + ',' + Math.floor(z / C), o = [];
  strade.forEach((s, id) => { if (s.kind === 'steps' || s.ponte >= 0) return; for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i]; const q = [a[0], a[1], b[0], b[1], (s.w || 2) / 2, id, s.car, s.o || 0]; for (let x = Math.floor((Math.min(a[0], b[0]) - 8) / C); x <= (Math.max(a[0], b[0]) + 8) / C; x++) for (let z = Math.floor((Math.min(a[1], b[1]) - 8) / C); z <= (Math.max(a[1], b[1]) + 8) / C; z++) { const k = x + ',' + z; (celle.get(k) || celle.set(k, []).get(k)).push(q); } } });
  const vie = (x, z) => { const m = new Map(); for (const [ax, az, bx, bz, w, id, car] of celle.get(kk(x, z)) || []) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; if (L < .01) continue; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(ax + dx * t - x, az + dz * t - z), v = m.get(id); if (!v || d < v.d) m.set(id, { d, w, car, a: Math.atan2(dz, dx) }); } return [...m.values()]; };
  for (const r of edifici) {
    const n = r.length; if (n < 4 || !centro(r[0][0], r[0][1])) continue;
    let A = 0; for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const sg = Math.sign(A);
    for (let i = 0; i < n; i++) {
      const p = r[i], a = r[(i + n - 1) % n], b = r[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]); if (la < 2.5 || lb < 2.5) continue;
      const u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], c = u[0] * v[0] + u[1] * v[1], giro = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]);
      if (giro * sg <= 0 || c > .5 || c < -.5) continue;                                     // solo spigoli che sporgono, fra 60 e 120 gradi
      const l = Math.hypot(u[0] + v[0], u[1] + v[1]), e = [-(u[0] + v[0]) / l, -(u[1] + v[1]) / l], R = .15 + .05 * caso(p[0] + 7, p[1]), x = p[0] + e[0] * R * .75, z = p[1] + e[1] * R * .75;
      // le due facce devono essere libere: niente casa appoggiata, suolo pubblico davanti
      if ([.6, 1.6].some(t => [[u, v], [v, u]].some(([f, g]) => { const X = p[0] + f[0] * t - g[0] * .5, Z = p[1] + f[1] * t - g[1] * .5; return solido(X, Z) || !pubblico(X, Z); }))) continue;
      const V = vie(x, z), vicine = V.filter(q => q.d < q.w + 1.3); if (!V.some(q => q.car && q.d < q.w + 1.3) || vicine.length < 2) continue;      // all'incontro di due vie, dove si svolta stretti
      if (!vicine.some(q => vicine.some(k => Math.abs(Math.sin(q.a - k.a)) > .5)) || V.some(q => q.d < 1.35 + R)) continue;    // e mai a stringere il passaggio
      if (caso(p[0], p[1]) > .7 || TOLTI.some(t => Math.hypot(t[0] - x, t[1] - z) < 2) || o.some(q => Math.hypot(q[0] - x, q[1] - z) < 3)) continue;
      o.push([x, z, Math.atan2(e[0], e[1]), R, .55 + .35 * caso(p[0], p[1] + 5)]);
    }
  }
  return o.concat(AGGIUNTI.map(([x, z]) => [x, z, 0, .18, .75]));
}

// ---- la pietra: colonnina di peperino antico, scheggiata a piani di frattura, segnata dai mozzi e scurita al piede
const h3 = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const rumore = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), m = (a, b, t) => a + (b - a) * t, q = (b, c) => m(h3(i, j + b, k + c), h3(i + 1, j + b, k + c), u); return m(m(q(0, 0), q(1, 0), v), m(q(0, 1), q(1, 1), v), w) * 2 - 1; };
const PROFILO = [[-.15, .182], [.02, .180], [.10, .172], [.25, .167], [.45, .163], [.58, .160], [.645, .153], [.69, .136], [.722, .104], [.738, .058], [.742, .0005]];
/** giri × piani vertici; seme: quale colonnina. Attributo `rotto`: 1 dove la pietra è saltata via. */
function colonnina(giri, piani, seme) {
  const pos = [], rotto = [], I = [], raggio = y => { let i = 1; while (i < PROFILO.length - 1 && PROFILO[i][0] < y) i++; const [a, ra] = PROFILO[i - 1], [b, rb] = PROFILO[i]; return ra + (rb - ra) * Math.max(0, Math.min(1, (y - a) / (b - a))); }, c = n => h3(seme, n, 7);
  // piani di frattura: due grandi sul labbro, gli altri piccoli e sparsi
  const T = Array.from({ length: 9 }, (_, i) => { const a = c(i) * 6.283, alto = i < 4, e = alto ? .5 + c(i + 20) * .55 : (c(i + 20) - .5) * .5, y = alto ? .66 : .12 + c(i + 40) * .42, n = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], r = raggio(y), p = [Math.cos(a) * r, y, Math.sin(a) * r]; return { n, d: n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - (i < 2 ? .026 : .006 + c(i + 60) * .010) }; });
  const Y = Array.from({ length: piani }, (_, j) => { const t = j / (piani - 1); return t < .62 ? -.15 + t / .62 * .75 : .60 + Math.sin((t - .62) / .38 * Math.PI / 2) * .142; });
  for (const y of Y) for (let i = 0; i < giri; i++) {
    const a = i / giri * Math.PI * 2, r = raggio(y); let p = [Math.cos(a) * r, y, Math.sin(a) * r], k = 0; const s = seme * 13.7, [x0, y0, z0] = p;
    const n1 = rumore(x0 * 7 + s, y0 * 5, z0 * 7), n2 = rumore(x0 * 23 + s, y0 * 21, z0 * 23), n3 = rumore(x0 * 62, y0 * 60 + s, z0 * 62), su = r / .17;
    const solco = Math.exp(-(((y - .37 - n1 * .03) / .05) ** 2)) * .007 * (.4 + .6 * Math.max(0, Math.sin(a * 2 + s)));       // dove hanno strusciato i mozzi dei carri
    const d = n1 * .008 + n2 * .0045 + n3 * .0022 - Math.max(0, n2 - .45) * .016 - solco; p[0] += Math.cos(a) * d * su; p[2] += Math.sin(a) * d * su; p[1] += n1 * .006 * (1 - su) + n2 * .003 * (1 - su);
    for (const f of T) { const o = f.n[0] * p[0] + f.n[1] * p[1] + f.n[2] * p[2] - f.d; if (o > 0) { const g = o - rumore(x0 * 48, y0 * 48, z0 * 48 + s) * .0028; p = p.map((v, q) => v - f.n[q] * g); k = Math.max(k, Math.min(1, o / .004)); } }
    pos.push(...p); rotto.push(k);
  }
  for (let j = 0; j + 1 < piani; j++) for (let i = 0; i < giri; i++) { const a = j * giri + i, b = j * giri + (i + 1) % giri; I.push(a, a + giri, b, b, a + giri, b + giri); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('rotto', new THREE.Float32BufferAttribute(rotto, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Peperino vecchio, tutto calcolato nello spazio della pietra: pasta grigio-bruna, scorie scure e chiare, bolle, licheni in testa, umido e muschio al piede. */
function pietra() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .93 });
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute float rotto;varying float vRo;varying vec3 vQ;varying vec3 vNq;varying float vSe;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRo=rotto;vQ=position;vNq=normal;vSe=fract(instanceMatrix[3].x*.371+instanceMatrix[3].z*.173)*19.;');
    s.fragmentShader = `varying float vRo;varying vec3 vQ;varying vec3 vNq;varying float vSe;float gAlt,gRuv;
      float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
      float ru(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
      vec2 semi(vec3 p,float r){vec3 i=floor(p-.5);float d=9.,k=0.;for(int a=0;a<8;a++){vec3 c=i+vec3(a&1,(a>>1)&1,(a>>2)&1);float h=h31(c+7.3);vec3 q=c+.5+(vec3(h31(c),h31(c+3.1),h31(c+5.7))-.5)*.7-p;q.y*=1.25;float l=length(q)-r*(.35+.9*h);if(l<d){d=l;k=h31(c+11.);}}return vec2(d,k);}\n` + s.fragmentShader
      .replace('#include <map_fragment>', `{
        vec3 p=vQ+vSe;float dist=length(vViewPosition),fine=1.-smoothstep(5.,14.,dist),y=vQ.y,su=smoothstep(.35,.9,vNq.y);
        float g1=ru(p*6.),g2=ru(p*19.),g3=ru(p*70.),g4=ru(p*210.);
        vec3 c=mix(vec3(.150,.138,.118),vec3(.235,.216,.186),g1*.55+g2*.45);c*=.80+.28*g3+.16*g4*fine;
        vec2 sc=semi(p*21.,.34),sp=semi(p*52.+3.,.30),bo=semi(p*38.+9.,.22);
        float A=1.-smoothstep(-.05,.05,sc.x),B=1.-smoothstep(-.06,.06,sp.x),C=1.-smoothstep(-.05,.07,bo.x);
        c=mix(c,mix(vec3(.060,.052,.046),vec3(.36,.335,.29),step(.55,sc.y)),A*.78);c=mix(c,mix(vec3(.05),vec3(.42,.40,.36),step(.5,sp.y)),B*.55*fine);c*=1.-.62*C*fine;
        c=mix(c,c*1.42+vec3(.018,.014,.008),vRo*.62);                                                     // frattura più recente: pietra viva
        float pat=smoothstep(.40,.72,ru(p*9.+4.)+.25*g3)*(1.-vRo*.7);c=mix(c,c*vec3(.55,.53,.50),pat*.75);                 // patina nera
        float li=smoothstep(.60,.70,ru(p*13.+21.)*.75+g3*.3)*(.25+.75*su)*smoothstep(.30,.62,y);c=mix(c,mix(vec3(.40,.41,.34),vec3(.42,.36,.16),step(.62,ru(p*5.+2.))),li*.62);   // licheni
        float um=1.-smoothstep(.02,.20+.10*g1,y);c=mix(c,c*vec3(.46,.45,.42),um);c=mix(c,vec3(.060,.080,.028),um*smoothstep(.46,.66,ru(p*24.))*.65);
        float st=smoothstep(.72,.80,ru(vec3(p.x*8.,p.y*150.,p.z*8.)))*smoothstep(.22,.30,y)*(1.-smoothstep(.46,.56,y))*fine;c=mix(c,vec3(.34,.32,.29),st*.38);      // graffi orizzontali
        float cre=abs(ru(vec3(p.x*7.,p.y*2.6,p.z*7.)+31.)-.5);float cr=(1.-smoothstep(.004,.016,cre))*smoothstep(.45,.6,g1)*fine;c*=1.-.7*cr;
        gAlt=(g2*.0022+g3*.0016+g4*.0007+A*(step(.55,sc.y)*2.-1.)*.0011-C*.0030-cr*.004)*(1.-smoothstep(6.,16.,dist));gRuv=.93-.16*su*(1.-li)+.04*g3-um*.10;
        diffuseColor.rgb*=c*.84*(.62+.38*smoothstep(-.02,.16,y));}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRuv,.5,1.);')
      .replace('#include <normal_fragment_maps>', `{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 gr=sign(dt)*(dFdx(gAlt)*r1+dFdy(gAlt)*r2);normal=normalize(abs(dt)*normal-gr);}`);
  };
  m.customProgramCacheKey = () => 'pisciacane'; return m;
}
/** Tre pietre dettagliate per chi è vicino, una semplice per chi è lontano. */
export function creaPisciacane(lista, quota, mobile) {
  const root = new THREE.Group(), mat = pietra(), VICINI = mobile ? 4 : 8, RAGGIO = mobile ? 16 : 28, VISTA = 150, D = new THREE.Object3D(), tinta = new THREE.Color();
  const nuova = (g, n) => { const m = new THREE.InstancedMesh(g, mat, Math.max(1, n)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, tinta.setRGB(1, 1, 1)); root.add(m); return m; };
  const alte = [3, 11, 29].map(s => nuova(mobile ? colonnina(36, 26, s) : colonnina(60, 44, s), VICINI)), basse = [3, 11, 29].map(s => nuova(colonnina(14, 11, s), lista.length)); let ox = 1e9, oz = 1e9;
  const metti = (m, [x, z, , R, h], i) => { const v = n => h3(i, n, 91) - .5; D.position.set(x, quota(x, z), z); D.rotation.set(v(1) * .09, v(2) * 6.28, v(3) * .09); D.scale.set(R / .168, h / .74, R / .168); D.updateMatrix(); m.setMatrixAt(m.count, D.matrix); const l = 1 + v(4) * .3; m.setColorAt(m.count, tinta.setRGB(l * (1 + v(5) * .07), l, l * (1 - v(5) * .07))); m.count++; };
  return { root, update(x, z) {
    if (Math.hypot(x - ox, z - oz) < 3) return; ox = x; oz = z; for (const m of [...alte, ...basse]) m.count = 0;
    lista.map((p, i) => [Math.hypot(p[0] - x, p[1] - z), p, i]).filter(q => q[0] < VISTA).sort((a, b) => a[0] - b[0]).forEach(([d, p, i]) => { const s = i % 3, vicino = d < RAGGIO && alte[s].count < VICINI; metti((vicino ? alte : basse)[s], p, i); });
    for (const m of [...alte, ...basse]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } };
}
