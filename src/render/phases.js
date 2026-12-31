// Stato condiviso delle dodici fasi e innesto negli shader PBR di Three.js.
// Le fasi 02/03/07 passano da un solo uniform globale (uFasi), quindi si accendono e spengono senza ricompilare i materiali.
import * as THREE from 'three';
import { patchOmbre } from './ombre.js';
import { uNube, NUBE_GLSL } from '../atmosfera.js';
import { uLume, uLumeC, uLumeA, uFari, NFARI, tLume, LUME_GLSL } from './lume.js';

export const FASI = [
  ['f01', '01 · Greybox (volumi)'], ['f02', '02 · Albedo'], ['f03', '03 · Normal / Roughness / Metallic'],
  ['f04', '04 · Sole e ombre'], ['f05', '05 · High poly / LOD'], ['f06', '06 · GTAO + ombra di contatto'],
  ['f07', '07 · Clear coat'], ['f08', '08 · Riflesso planare'], ['f09', '09 · Nebbia volumetrica'],
  ['f10', '10 · Motion blur'], ['f11', '11 · Bloom'], ['f12', '12 · ACES']
];

// Oggetto semplice di proposito: UniformsUtils.clone copia per riferimento ciò che non è un tipo three, quindi resta condiviso.
export const uFasi = { x: 1, y: 1, z: 1, w: 1 };  // x albedo · y micro-superficie · z clear coat

// I rami nascosti non ricalcolano le matrici (scheletri dei passanti dietro le case, mezzi spenti): si rimettono in pari appena tornano visibili.
export const salta = { v: false };   // vale solo per la passata di disegno, non per i calcoli fatti altrove su oggetti spenti
const aggiorna = THREE.Object3D.prototype.updateMatrixWorld;
THREE.Object3D.prototype.updateMatrixWorld = function (f) { if (salta.v && !this.visible && this.parent) { if (f) this.matrixWorldNeedsUpdate = true; return; } aggiorna.call(this, f); };

let fatto = false;
export function patchPBR() {
  if (fatto) return; fatto = true;
  patchOmbre(); const L = THREE.ShaderLib;
  for (const k of ['standard', 'physical']) Object.assign(L[k].uniforms, { uFasi: { value: uFasi }, uLume: { value: uLume }, uLumeC: { value: uLumeC }, uLumeA: { value: uLumeA }, uFari: { value: uFari }, tLume: { value: tLume }, uNube: { value: uNube } });
  // niente letture d'ombra in controluce e niente BRDF dove la luce non arriva (ombra, fari spenti, sole tramontato): di giorno è metà dei pixel
  const luci = THREE.ShaderChunk.lights_fragment_begin.replaceAll('( directLight.visible && receiveShadow )', '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. )')
    .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\nif(uNube.z>.01&&directLight.color.r>0.)directLight.color*=ombraNube(-vViewPosition);')   // ombra delle nuvole, solo sul sole
    .replaceAll('RE_Direct( directLight', 'if ( directLight.color.r > 0. ) RE_Direct( directLight');
  const f = L.physical.fragmentShader
    .replace('uniform float opacity;', 'uniform float opacity;\nuniform vec4 uFasi,uLume,uLumeC,uLumeA,uFari[' + NFARI * 2 + '];uniform sampler2D tLume;uniform vec4 uNube;' + NUBE_GLSL)
    .replace('#include <lights_fragment_begin>', luci + LUME_GLSL)
    .replace('#include <lights_physical_fragment>', `
      diffuseColor.rgb=mix(vec3(.42),diffuseColor.rgb,uFasi.x);
      if(uFasi.y<.5){roughnessFactor=.85;metalnessFactor=0.;normal=nonPerturbedNormal;}
      #include <lights_physical_fragment>
      #ifdef USE_CLEARCOAT
      material.clearcoat*=uFasi.z;
      #endif`);
  L.physical.fragmentShader = L.standard.fragmentShader = f;
}
