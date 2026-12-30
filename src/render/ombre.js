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
