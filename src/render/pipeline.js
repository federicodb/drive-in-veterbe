// Pipeline modulare. Non conosce la fisica: riceve ogni fotogramma un contesto { dt, time, veicolo?, … }, perciò
// funziona identica con la simulazione ferma (modalità demo: velocità virtuale scelta dal pannello).
//
//   [08 riflesso ½×, 1 fotogramma su 2] → scena HDR + profondità → [06 GTAO ½×] → [09 nebbia ½×] → composizione
//   → [10 velocità ½× + motion blur] → [11 bloom] → [12 ACES] → FXAA e finitura
//
// Colli di bottiglia, in ordine: 1) scena (chiamate di disegno), 2) riflesso (geometria ripetuta), 3) bloom e motion blur
// (piena risoluzione), 4) nebbia e GTAO (ridotti). Tutto il resto è una lettura per pixel.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as S from './shaders.js';
import { PlanarReflection } from './reflection.js';
import { VISTA } from '../merge.js';
import { uFasi, salta } from './phases.js';

export function defaults(mobile) {
  return {
    f01: false, f02: true, f03: true, f04: true, f05: true, f06: !mobile, f07: true, f08: true, f09: !mobile, f10: true, f11: true, f12: true,
    ao: { raggio: 1, forza: 1.35, fette: 2, passi: 4, scala: .5 },
    refl: { forza: 1, scala: mobile ? .3 : .5, ogni: mobile ? 3 : 2 },
    fog: { densita: 1, passi: 12, scala: .5 },
    mb: { otturatore: .55, max: .034, campioni: 16 },
    bloom: { soglia: 1.9, forza: mobile ? .16 : .24, raggio: .5 },
    esposizione: 1.12, fxaa: true, campioni: mobile ? 2 : 4,   // campioni per pixel della scena: profili, fessure e ringhiere sotto il pixel. FXAA resta per i bordi interni alle superfici
    vista: 'finale'
  };
}

export function createPipeline(renderer, scene, camera, mobile) {
  const o = defaults(mobile), half = { type: THREE.HalfFloatType };
  const depth = new THREE.DepthTexture(4, 4); depth.type = THREE.UnsignedIntType;
  const sceneRT = new THREE.WebGLRenderTarget(4, 4, { ...half, depthTexture: depth, samples: o.campioni });
  const A = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: false }), B = A.clone(), ldr = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const small = { ...half, depthBuffer: false }, aoRT = new THREE.WebGLRenderTarget(4, 4, small), aoRT2 = aoRT.clone(), fogRT = aoRT.clone();
  const velRT = new THREE.WebGLRenderTarget(4, 4, { ...half, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
  const m = { ao: S.aoMaterial(), blur: S.aoBlurMaterial(), fog: S.fogMaterial(), comp: S.compositeMaterial(), mb: S.motionMaterial(), fin: S.finishMaterial() };
  for (const k in m) m[k].uniforms.tDepth.value = depth;
  const quad = new FullScreenQuad(), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .24, .5, 1), out = new OutputPass(); out.renderToScreen = bloom.renderToScreen = false;
  const refl = new PlanarReflection(renderer, scene);
  const pass = (mat, rt) => { quad.material = mat; renderer.setRenderTarget(rt); quad.render(renderer); };
  let W = 4, Hh = 4, on = true, nf = 0, lieve = 0, ombre = 2;   // ogni quanti fotogrammi si rifà l'ombra di tutta la scena

  // ---- 01 greybox: un solo materiale neutro per tutta la scena
  const grigio = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: .9, flatShading: true }), sfondo = new THREE.Color(0xb9bdc2);
  const greybox = f => {
    const spenti = []; scene.traverse(q => { if (q.visible && (q.isPoints || q.isLine || q.isSprite || (q.isMesh && (q.material.isShaderMaterial || q.material.transparent)))) { q.visible = false; spenti.push(q); } });
    const bg = scene.background; scene.background = sfondo; scene.overrideMaterial = grigio; f(); scene.overrideMaterial = null; scene.background = bg; spenti.forEach(q => { q.visible = true; });
  };

  // ---- 10 velocità
  const velScene = new THREE.Scene(), velMat = S.velocityMaterial(); velMat.uniforms.tDepth.value = depth; velScene.matrixWorldAutoUpdate = false;
  let proxies = [], veh = null; const prevVP = new THREE.Matrix4(), VP = new THREE.Matrix4(), prevCam = new THREE.Vector3(1e9, 0, 0), t1 = new THREE.Matrix4(), t2 = new THREE.Matrix4(), X_ = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  function setVehicle(v) { // v: { body, wheels:[mozzi] }
    if (v === veh) return; veh = v; velScene.clear(); proxies = []; if (!v) return;
    const take = (root, hub) => root.traverse(q => { if (!q.isMesh || q.material.transparent) return; const p = new THREE.Mesh(q.geometry, velMat.clone()); p.material.uniforms = { ...velMat.uniforms, uPrev: { value: new THREE.Matrix4() } }; p.matrixAutoUpdate = p.matrixWorldAutoUpdate = false; p.frustumCulled = false; velScene.add(p); proxies.push({ p, q, hub, prev: null, prevHub: null }); });
    take(v.body, null); v.wheels.forEach((w, i) => take(w, i));
  }
  function velocity(ctx, dt) {
    VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const cut = prevCam.distanceTo(camera.position) > 6 || !dt; if (cut) prevVP.copy(VP);       // cambio di scena: nessuna scia
    const virt = ctx.virtuale;                                                                  // demo: auto ferma, è il mondo a scorrere
    t2.copy(virt ? VP : prevVP); if (virt) t2.multiply(t1.makeTranslation(virt.dir.x * virt.v * dt, virt.dir.y * virt.v * dt, virt.dir.z * virt.v * dt));
    m.mb.uniforms.uRe.value.copy(t2).multiply(t1.copy(VP).invert());
    renderer.setRenderTarget(velRT); renderer.setClearColor(0, 0); renderer.clear();
    const omega = ctx.veicolo?.omega;
    for (const q of proxies) {
      const M = q.q.matrixWorld; q.p.geometry = q.q.geometry; q.p.matrixWorld.copy(M); q.p.visible = !!omega;
      const P = q.p.material.uniforms.uPrev.value;
      if (q.hub === null) P.copy(cut || virt || !q.prev ? M : q.prev);
      else { // ruota: posizione precedente del mozzo × rotazione inversa di ω·dt (limitata: oltre 0,45 rad il mosso lineare non regge)
        const H = veh.wheels[q.hub].matrixWorld, Hp = cut || virt || !q.prevHub ? H : q.prevHub;
        P.copy(H).invert().multiply(M).premultiply(t1.makeRotationAxis(X, -THREE.MathUtils.clamp((omega?.[q.hub] || 0) * dt, -.45, .45))).premultiply(Hp);
        (q.prevHub ??= new THREE.Matrix4()).copy(H);
      }
      P.premultiply(virt ? VP : prevVP); (q.prev ??= new THREE.Matrix4()).copy(M);
    }
    if (omega) renderer.render(velScene, camera);
    prevVP.copy(VP); prevCam.copy(camera.position);
  }

  const api = {
    o, refl, bloom, sceneRT, info: { refl: 0 }, setVehicle,
    setEnabled(v) { on = !!v; }, get enabled() { return on; }, get occlusione() { return o.f06 && lieve < 2; },
    setSize(w, h, pr) {
      W = Math.max(4, Math.round(w * pr)); Hh = Math.max(4, Math.round(h * pr)); const f = (rt, s) => rt.setSize(Math.max(4, W * s | 0), Math.max(4, Hh * s | 0));
      for (const rt of [sceneRT, A, B, ldr]) f(rt, 1); f(aoRT, o.ao.scala); f(aoRT2, o.ao.scala); f(fogRT, o.fog.scala); f(velRT, .5); bloom.setSize(W, Hh); out.setSize(W, Hh);
      refl.scala = o.refl.scala; refl.setSize(W, Hh);
      m.ao.uniforms.uRes.value.set(aoRT.width, aoRT.height); m.blur.uniforms.uPx.value.set(1 / aoRT.width, 1 / aoRT.height); m.comp.uniforms.uPxA.value.copy(m.blur.uniforms.uPx.value); m.comp.uniforms.uPxF.value.set(1 / fogRT.width, 1 / fogRT.height);
      m.fin.uniforms.uPx.value.set(1 / W, 1 / Hh); m.fin.uniforms.uAsp.value = m.mb.uniforms.uAsp.value = w / Math.max(1, h); velMat.uniforms.uRes.value.set(velRT.width, velRT.height);
    },
    applica() { // campioni per punto e dimensioni dei passaggi ridotti (chiamata dal pannello)
      m.ao.uniforms.uPassi.value.set(o.ao.fette, o.ao.passi); m.fog.uniforms.uPassi.value.y = o.fog.passi; m.mb.uniforms.uPassi.value.x = o.mb.campioni;
      const pr = renderer.getPixelRatio(), s = renderer.getSize(new THREE.Vector2()); this.setSize(s.x, s.y, pr);
    },
    /** campioni per pixel della scena (0 = spento): il bersaglio si ricrea solo quando cambia */
    campioni(n) { if (sceneRT.samples === n) return; sceneRT.dispose(); sceneRT.samples = n; },
    /** Qualità adattiva: 0 piena → 5 essenziale. Prima i costi invisibili (passi, scale ridotte), poi la distanza del dettaglio e infine mosso, nebbia e occlusione. */
    /** Prepara tutti gli shader della scena per il bersaglio su cui si disegna davvero (senza, chi è nascosto all'avvio si compila in corsa: mezzo secondo di blocco)
     *  e ne disegna uno per tipo su un livello a parte: molti driver finiscono il lavoro solo al primo uso. */
    async scalda() {
      const prima = renderer.getRenderTarget(); if (on) renderer.setRenderTarget(sceneRT); const M = renderer.compile(scene, camera); renderer.setRenderTarget(prima);
      const P = m => renderer.properties.get(m).currentProgram, t0 = performance.now(); while (performance.now() - t0 < 20000 && [...M].some(m => P(m) && !P(m).isReady())) await new Promise(r => setTimeout(r, 15));
      const visti = new Set(), torna = [], L = 1 << 31, maschera = camera.layers.mask, ombre = renderer.shadowMap.autoUpdate;
      const metti = (o, k, v) => { if (o[k] !== v) { const q = o[k]; torna.push(() => { o[k] = q; }); o[k] = v; } }, scelti = [];
      scene.traverse(o => { if (o.isLight) return void metti(o.layers, 'mask', o.layers.mask | L); if (!o.material || !o.geometry) return; for (const m of [o.material].flat()) { const k = P(m) && P(m).id + '|' + !!o.isInstancedMesh + !!o.isSkinnedMesh; if (!k || visti.has(k)) continue; visti.add(k); scelti.push(o); break; } });
      // chi fa ombra ha un suo shader di profondità, che compile() non vede: uno per tipo anche per quelli
      const chiavi = new Set(); scene.traverse(o => { if (!o.castShadow || !o.material || !o.geometry) return; for (const m of [o.material].flat()) { const k = [o.customDepthMaterial?.uuid, !!o.isInstancedMesh, !!o.isSkinnedMesh, !!o.isBatchedMesh, m.alphaTest > 0 && (m.map || m.alphaMap)?.uuid, m.shadowSide ?? m.side, !!m.onBeforeCompile && !!o.customDepthMaterial].join(); if (chiavi.has(k)) continue; chiavi.add(k); scelti.push(o); break; } });
      for (const o of scelti) { if (o.isInstancedMesh && !o.count) metti(o, 'count', 1); metti(o.layers, 'mask', o.layers.mask | L); metti(o, 'frustumCulled', false); for (let q = o; q; q = q.parent) metti(q, 'visible', true); }
      if (this.ombre) this.ombre.tutto = true; camera.layers.mask = L; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; if (on) renderer.setRenderTarget(sceneRT);
      try { renderer.render(scene, camera); const px = new Uint8Array(4), gl = renderer.getContext(); gl.finish(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      finally { if (this.ombre) this.ombre.tutto = false; camera.layers.mask = maschera; renderer.shadowMap.autoUpdate = ombre; renderer.setRenderTarget(prima); torna.reverse().forEach(f => f()); }
      return scelti.length;
    },
    livello(n) {
      const t = mobile ? [[.3, 3, 8, .33, 6, 1, 3], [.25, 4, 6, .25, 5, 1, 2], [.25, 4, 6, .25, 5, 1, 2], [.25, 6, 6, .25, 4, 1, 2]] : [[.5, 2, 12, .5, 9, 2, 4], [.4, 2, 8, .4, 7, 2, 3], [.33, 3, 8, .33, 6, 1, 4], [.25, 4, 6, .25, 5, 1, 3]], q = t[Math.min(3, n)]; lieve = Math.max(0, n - 3); VISTA.q = [1, .85, .7, .6, .5, .42][n]; ombre = n < 2 ? 2 : 3; if (!mobile) this.campioni(n < 2 ? 4 : 2);   // prima la geometria (è lei che pesa), poi gli effetti
      [o.refl.scala, o.refl.ogni, o.fog.passi, o.fog.scala, o.mb.campioni, o.ao.fette, o.ao.passi] = q; this.applica();
    },
    /** ctx: { time, dt, speed 0..1, dashcam, notte, sole{dir,luce,quota}, lampioni[], quota, veicolo{omega[]}, virtuale{dir,v}, bagnato } */
    render(ctx) {
      uFasi.x = o.f02 ? 1 : 0; uFasi.y = o.f03 ? 1 : 0; uFasi.z = o.f07 ? 1 : 0;
      renderer.toneMapping = o.f12 ? THREE.ACESFilmicToneMapping : THREE.LinearToneMapping;
      const espo = renderer.toneMappingExposure * o.esposizione, ex0 = renderer.toneMappingExposure; renderer.toneMappingExposure = espo;
      camera.updateMatrixWorld(); const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
      salta.v = true; scene.updateMatrixWorld(); salta.v = false; scene.matrixWorldAutoUpdate = false;                       // una volta per fotogramma, non una per passaggio
      if (o.f08 && on && !o.f01 && ctx.bagnato > .01) refl.render(camera, o.refl.forza); else refl.spento(); refl.ogni = o.refl.ogni;
      const sm = renderer.shadowMap; sm.autoUpdate = false; sm.needsUpdate = true; if (this.ombre) this.ombre.ogni = ombre; nf++;    // chi gioca ha l'ombra di adesso, il resto a turno (ombre.js)
      const draw = () => renderer.render(scene, camera);
      if (!on) { renderer.setRenderTarget(null); o.f01 ? greybox(draw) : draw(); renderer.toneMappingExposure = ex0; scene.matrixWorldAutoUpdate = true; return; }
      renderer.setRenderTarget(sceneRT); renderer.setClearColor(cc, ca); renderer.clear(); o.f01 ? greybox(draw) : draw();
      const ac = renderer.autoClear; renderer.autoClear = false;
      const near = camera.near, far = camera.far, ip = camera.projectionMatrixInverse, fy = 1 / camera.projectionMatrix.elements[5];
      for (const k in m) { m[k].uniforms.uNF.value.set(near, far); m[k].uniforms.uInvP.value = ip; } velMat.uniforms.uNF.value.set(near, far);
      const f06 = o.f06 && lieve < 2, f09 = o.f09 && !lieve, mosso = ctx.mosso ?? 1, f10 = o.f10 && mosso > .01 && (!(lieve || mobile) || ctx.speed > .03);   // a qualità ridotta il mosso si paga solo quando serve: in velocità
      if (f06) { const u = m.ao.uniforms; u.uFoc.value.set(fy * camera.aspect, fy); u.uRaggio.value = o.ao.raggio; u.uForza.value = o.ao.forza; pass(m.ao, aoRT); m.blur.uniforms.tIn.value = aoRT.texture; pass(m.blur, aoRT2); }
      if (f09) {
        const u = m.fog.uniforms, s = ctx.sole, dt = s.luce.shadow.map?.depthTexture; u.uCamW.value = camera.matrixWorld; u.uCam.value.copy(camera.position);
        u.uSh.value = dt && o.f04 ? 1 : 0; if (dt) u.tShadow.value = dt; u.uShM.value.copy(s.luce.shadow.matrix);
        u.uSun.value.copy(s.dir); u.uSunC.value.copy(s.luce.color).multiplyScalar(s.luce.intensity * .95); u.uAmb.value.copy(scene.fog.color).multiplyScalar(.9);
        u.uDens.value = o.fog.densita * (.0022 + .0018 * ctx.bagnato + .0035 * THREE.MathUtils.smoothstep(22 - s.quota, 0, 22) * (1 - ctx.notte) + .0012 * ctx.notte); u.uY0.value = ctx.quota; u.uT.value = ctx.time; { const a = ctx.aria; if (a) { u.uFos.value.set(a.foschia > .01 ? .021 * a.foschia : 0, a.valle, 6.5); u.uDens.value += .0030 * a.piove; } u.uMax.value = a?.foschia > .05 ? 90 + 90 * a.foschia : 90; }
        u.uLamp.value.forEach((v, i) => { const l = ctx.lampioni[i]; l && l.intensity > .05 ? v.set(l.position.x, l.position.y, l.position.z, l.intensity) : v.setW(0); });
        if (dt) pass(m.fog, fogRT);
      }
      { const u = m.comp.uniforms; u.tScene.value = sceneRT.texture; u.tAO.value = aoRT2.texture; u.tFog.value = fogRT.texture; u.uAO.value = f06 ? 1 : 0; u.uFog.value = f09 && m.fog.uniforms.tShadow.value ? 1 : 0; u.uVista.value = o.vista === 'occlusione' ? 1 : 0; pass(m.comp, A); }
      let cur = A, alt = B;
      const dt = Math.max(.001, ctx.dt);
      if (f10) {
        velocity(ctx, dt); const u = m.mb.uniforms; u.tIn.value = cur.texture; u.tVel.value = velRT.texture; { const k = mosso; u.uOtt.value = o.mb.otturatore * k * Math.min(2, (1 / 60) / dt); u.uMaxPx.value = Math.max(1e-5, o.mb.max * Math.min(1.5, mosso)); u.uPassi.value.x = o.mb.fitti || (lieve || mobile ? 8 : o.mb.campioni); }
        u.uVista.value = o.vista === 'velocità' ? 1 : 0;
        pass(m.mb, alt); [cur, alt] = [alt, cur];
      } else prevCam.set(1e9, 0, 0);
      if (o.f11 && o.vista === 'finale') { bloom.strength = o.bloom.forza * (1 - ctx.notte * .35); bloom.radius = o.bloom.raggio; bloom.threshold = o.bloom.soglia / espo; bloom.render(renderer, alt, cur, dt, false); }
      if (o.vista !== 'finale') { renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = 1; }
      out.render(renderer, ldr, cur);
      { const u = m.fin.uniforms; u.tIn.value = ldr.texture; u.uTime.value = ctx.time; u.uSpeed.value = ctx.folle || 0; u.uDash.value = ctx.dashcam ? 1 : 0; u.uAA.value = o.fxaa ? 1 : 0; pass(m.fin, null); }
      renderer.autoClear = ac; renderer.setClearColor(cc, ca); renderer.toneMappingExposure = ex0; scene.matrixWorldAutoUpdate = true;
    },
    dispose() { for (const rt of [sceneRT, A, B, ldr, aoRT, aoRT2, fogRT, velRT]) rt.dispose(); depth.dispose(); bloom.dispose(); out.dispose(); refl.dispose(); quad.dispose(); for (const k in m) m[k].dispose(); }
  };
  return api;
}
