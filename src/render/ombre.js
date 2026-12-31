// Ombre che non dipendono dallo sguardo. La telecamera non disegna ciò che non vede, ma un palazzo alle spalle fa ombra lo stesso: ogni gruppo che proietta ha un gemello
// (stessa geometria, nessuna copia) che esiste solo per il sole. Oltre la mappa nitida attorno al giocatore ce n'è una larga con il solo costruito, rifatta quando ci si sposta o il sole gira.
import * as THREE from 'three';
export const VICINA = 4, LARGA = 5;   // strati: 4 = mappa nitida (solo se l'originale non è disegnato), 5 = mappa larga

/** Gemello d'ombra di un oggetto o di un gruppo già in coordinate di mondo. */
export function gemello(G, padre) {
  const S = new THREE.Group(), L = []; G.updateWorldMatrix(true, true);
  G.traverse(o => { if (!o.isMesh || !o.castShadow) return; const m = new THREE.Mesh(o.geometry, o.material); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.castShadow = true; m.layers.set(LARGA); if (o.customDepthMaterial) m.customDepthMaterial = o.customDepthMaterial; L.push(m); S.add(m); });
  padre.add(S); let acceso = null;
  return { S, /** nascosto: l'originale non è disegnato, quindi tocca al gemello anche nella mappa nitida */ nascosto(v) { if (v === acceso) return; acceso = v; for (const m of L) v ? m.layers.enable(VICINA) : m.layers.disable(VICINA); }, via() { S.removeFromParent(); } };
}

/** Sole unico, due mappe: la luce 1 porta soltanto la mappa larga. Va chiamata prima di compilare i materiali. */
export function patchOmbre() {
  const C = THREE.ShaderChunk, t = C.lights_fragment_begin, a = t.indexOf('#pragma unroll_loop_start', t.indexOf('DirectionalLight directionalLight;')), f = '#pragma unroll_loop_end', b = t.indexOf(f, a) + f.length;
  if (a < 0 || t.includes('sfumaOmbra')) return;
  // filtro fisso 5×5 in nove letture (tenda di Castaño): quello di three ruota i campioni con un rumore legato allo schermo, e su un corpo in moto l'ombra formicola.
  // Prima gli angoli e il centro: se concordano (tutto sole o tutta ombra, quasi ovunque) bastano quelli.
  { const K = 'shadowmap_pars_fragment', q = C[K], i = q.indexOf('float phi = interleavedGradientNoise', q.indexOf('float getShadow( sampler2DShadow')), da = q.lastIndexOf('vec2 radius = shadowRadius * texelSize;', i), fine = q.indexOf('* 0.2;', i) + 6;
    if (i > 0 && da > 0 && fine > i) C[K] = q.slice(0, da) + `
				vec2 uvO = shadowCoord.xy * shadowMapSize, baO = floor( uvO + .5 ), fO = uvO + .5 - baO; baO = ( baO - .5 ) * texelSize;
				vec2 w0 = 4. - 3. * fO, w2 = 1. + 3. * fO, d0 = ( ( 3. - 2. * fO ) / w0 - 2. ) * texelSize + baO, d1 = ( ( 3. + fO ) / 7. ) * texelSize + baO, d2 = ( fO / w2 + 2. ) * texelSize + baO;
				float a00 = texture( shadowMap, vec3( d0, shadowCoord.z ) ), a20 = texture( shadowMap, vec3( d2.x, d0.y, shadowCoord.z ) ), a02 = texture( shadowMap, vec3( d0.x, d2.y, shadowCoord.z ) ), a22 = texture( shadowMap, vec3( d2, shadowCoord.z ) ), a11 = texture( shadowMap, vec3( d1, shadowCoord.z ) ), somO = a00 + a20 + a02 + a22 + a11;
				if ( somO < .001 || somO > 4.999 ) shadow = somO * .2;
				else shadow = ( w0.x * w0.y * a00 + w2.x * w0.y * a20 + w0.x * w2.y * a02 + w2.x * w2.y * a22 + 49. * a11
					+ 7. * w0.y * texture( shadowMap, vec3( d1.x, d0.y, shadowCoord.z ) ) + 7. * w0.x * texture( shadowMap, vec3( d0.x, d1.y, shadowCoord.z ) )
					+ 7. * w2.x * texture( shadowMap, vec3( d2.x, d1.y, shadowCoord.z ) ) + 7. * w2.y * texture( shadowMap, vec3( d1.x, d2.y, shadowCoord.z ) ) ) / 144.;` + q.slice(fine); else console.warn('Ombre: filtro di three cambiato, resta quello suo'); }
  const s = i => `getShadow( directionalShadowMap[ ${i} ], directionalLightShadows[ ${i} ].shadowMapSize, directionalLightShadows[ ${i} ].shadowIntensity, directionalLightShadows[ ${i} ].shadowBias, directionalLightShadows[ ${i} ].shadowRadius, vDirectionalShadowCoord[ ${i} ] )`;
  C.lights_fragment_begin = t.slice(0, a) + `
	directionalLight = directionalLights[ 0 ];
	getDirectionalLightInfo( directionalLight, directLight );
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	if ( directLight.visible && receiveShadow ) {
		#if NUM_DIR_LIGHT_SHADOWS > 1
		vec2 bordoV = abs( vDirectionalShadowCoord[ 0 ].xy - .5 ) * 2., bordoL = abs( vDirectionalShadowCoord[ 1 ].xy - .5 ) * 2.;
		float sfumaOmbra = smoothstep( .84, .97, max( bordoV.x, bordoV.y ) ), luceSole = 1.;
		if ( sfumaOmbra < 1. ) luceSole = ${s(0)};
		if ( sfumaOmbra > 0. ) luceSole = mix( luceSole, mix( ${s(1)}, 1., smoothstep( .86, .98, max( bordoL.x, bordoL.y ) ) ), sfumaOmbra );
		directLight.color *= luceSole;
		#else
		directLight.color *= ${s(0)};
		#endif
	}
	#endif
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
` + t.slice(b);
}

export function creaOmbraLarga(scene, sun, mobile) {
  const R = mobile ? 150 : 210, l = new THREE.DirectionalLight(0x000000, 1), s = l.shadow, c = s.camera; l.castShadow = true; l.name = 'ombra larga';
  s.mapSize.setScalar(mobile ? 1024 : 2048); s.radius = 1.2; s.bias = -.0006; s.normalBias = .30; s.autoUpdate = false; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 620; c.layers.set(LARGA); sun.shadow.camera.layers.enable(VICINA); scene.add(l, l.target);
  const dove = new THREE.Vector3(1e9, 0, 0), verso = new THREE.Vector3(); let prima = -1e9, firma = -1;
  return { luce: l, R, rifatte: 0,
    /** quanti: quanto costruito è già pronto; quando cambia la mappa si rifà, ma con calma. Torna true se si rifà ora. */
    update(p, dir, t, quanti) {
      const lontano = Math.hypot(p.x - dove.x, p.z - dove.z), gira = verso.dot(dir) < .99998; if (!(lontano > 26 && t - prima > .4 || (gira || quanti !== firma) && t - prima > 1.5)) return false;
      dove.copy(p); verso.copy(dir); prima = t; firma = quanti; l.target.position.copy(p); l.position.copy(p).addScaledVector(dir, 300); s.needsUpdate = true; this.rifatte++; return true;
    } };
}

/** Mappa nitida in due tempi. La scena intera si ridisegna ogni due o tre fotogrammi; chi gioca, invece, a ogni fotogramma, dentro un riquadro che si ripristina da una copia senza di lui.
 *  Prima anche lui aspettava il suo turno: l'ombra restava indietro rispetto al corpo e al mezzo. Copiare tutta la mappa costava 1,3 ms sulla scheda integrata, il riquadro circa 0,1. */
export function ombreInDueTempi(renderer, scene, sun) {
  const sm = renderer.shadowMap, base = sm.render, s = sun.shadow, gl = renderer.getContext(), nessuno = { test: () => false }, insieme = () => ({ visible: true, layers: nessuno, children: [], traverse() {} }), T = insieme(), IO = insieme(), vuoto = () => {}, v = new THREE.Vector3(), AMPIO = 10;
  let copia = null, eta = 1e9, firma = '', B = null, chi = null; const vicini = new Set();
  const A = { ogni: 2, tutto: false, vecchia: true, attivo: true, dove: null, rifatte: 0, get scade() { return this.vecchia || eta + 1 >= this.ogni; } };      // scade: al prossimo fotogramma si ridisegna tutto; dove: posizione di chi gioca; ogni: fotogrammi fra due disegni della scena intera
  const riversa = (da, a) => { const n = r => renderer.properties.get(r).__webglFramebuffer; renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, n(da)); renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, n(a)); gl.blitFramebuffer(...B, ...B, gl.DEPTH_BUFFER_BIT, gl.NEAREST); renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null); };
  sm.render = function (luci, sc, cam) {
    if (!sm.enabled || !luci.length || !sm.autoUpdate && !sm.needsUpdate) return;
    if (!A.attivo || !A.dove || A.tutto || sc !== scene || !luci.includes(sun) || !s.map) { base.call(sm, luci, sc, cam); A.vecchia = true; return; }
    const altre = luci.filter(l => l !== sun && (l.shadow.autoUpdate || l.shadow.needsUpdate)), prima = renderer.getRenderTarget(), t = sun.target.position, q = [t.x, t.y, t.z, sun.position.x, sun.position.y, s.camera.right, s.mapSize.x].join();
    if (altre.length) base.call(sm, altre, sc, cam);
    if (chi !== A.dove) { chi = A.dove; A.vecchia = true; }
    const rifai = A.vecchia || q !== firma || ++eta >= A.ogni;
    // chi è vicino si decide solo quando si ridisegna tutto: chi uscisse dal cerchio a metà turno resterebbe un fotogramma senza ombra. Folla, città e verde hanno il gruppo nell'origine
    if (rifai) { vicini.clear(); for (const o of scene.children) if (o.visible && o.position.lengthSq() > 0 && o.position.distanceToSquared(A.dove) < 36) vicini.add(o); }
    T.children.length = IO.children.length = 0; for (const o of scene.children) (vicini.has(o) ? IO : T).children.push(o);
    if (rifai) {
      sm.needsUpdate = true; base.call(sm, [sun], T, cam); firma = q; eta = 0; A.vecchia = false; A.rifatte++;
      const w = s.mapSize.x, r = Math.ceil(AMPIO / (2 * s.camera.right) * w), n = x => Math.min(w, Math.max(0, x)); v.copy(A.dove).applyMatrix4(s.matrix); const X = Math.round(v.x * w), Y = Math.round(v.y * w); B = [n(X - r), n(Y - r), n(X + r), n(Y + r)];
      if (!copia || copia.width !== w) { copia?.dispose(); copia = new THREE.WebGLRenderTarget(w, w); const d = s.map.depthTexture; copia.depthTexture = new THREE.DepthTexture(w, w, d.type); copia.depthTexture.format = d.format; renderer.initRenderTarget(copia); }
      if (B[2] > B[0] && B[3] > B[1]) riversa(s.map, copia); else B = null;
    } else if (B) riversa(copia, s.map);
    // sopra, senza cancellare, solo chi gioca
    if (IO.children.length) { const pulisci = renderer.clear; renderer.clear = vuoto; sm.needsUpdate = true; try { base.call(sm, [sun], IO, cam); } finally { renderer.clear = pulisci; } }
    sm.needsUpdate = false; renderer.setRenderTarget(prima);
  };
  return A;
}
