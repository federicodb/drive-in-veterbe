// Forze dell'ordine e soccorso: colori, fasce, lampeggianti, autopompa. Colori riconoscibili e scritte generiche (112, 115, LOCALE):
// nessuno stemma e nessuna denominazione ufficiale, riservati per legge. La livrea è proiettata sulla scocca dal materiale: stessa geometria, nessun disegno in più.
import * as THREE from 'three';
import { Builder } from './vehicles.js';

/** base: lamiera · tetto · fascia: [colore, da, a] in frazione dell'altezza · scritta: [testo, colore] */
export const CORPI = {
  cc: { nome: 'Carabinieri', base: 0x0c1a3a, tetto: 0xe4e5e3, fasce: [[0xb3141a, .43, .50]], scritta: ['112', 0xf1f2f0], divisa: { sopra: 0x10182c, sotto: 0x10182c } },
  ps: { nome: 'Polizia', base: 0x2f86c4, tetto: 0xe4e5e3, fasce: [[0xe9ebea, .26, .47]], scritta: ['112', 0x1c5f96], divisa: { sopra: 0x24344f, sotto: 0x6d7f97 } },
  pl: { nome: 'Polizia locale', base: 0xe4e5e3, tetto: 0xe4e5e3, fasce: [[0x14713d, .30, .47]], scritta: ['LOCALE', 0xf1f2f0], divisa: { sopra: 0x1b2430, sotto: 0x1b2430 } },
  vf: { nome: 'Vigili del fuoco', base: 0xa81010, tetto: 0xa81010, fasce: [[0xe9ebea, .40, .46]], scritta: ['115', 0xf1f2f0], divisa: { sopra: 0x2a2c26, sotto: 0x2a2c26 } }
};
const esa = c => '#' + c.toString(16).padStart(6, '0'), tele = {};
function tela(k, S) {
  const chiave = k + S.L.toFixed(1) + S.H.toFixed(1); if (tele[chiave]) return tele[chiave]; const C = CORPI[k], c = document.createElement('canvas'), w = c.width = 1024, h = c.height = 512, g = c.getContext('2d'); g.fillStyle = esa(C.base); g.fillRect(0, 0, w, h);
  for (const [col, a, b] of C.fasce) { g.fillStyle = esa(col); g.fillRect(0, h * (1 - b), w, h * (b - a)); }
  const [t, col] = C.scritta, grande = S.H > 2.4, y = k === 'cc' || k === 'vf' ? .33 : (C.fasce[0][1] + C.fasce[0][2]) / 2, px = h * (grande ? .11 : k === 'cc' || k === 'vf' ? .15 : .145); g.fillStyle = esa(col); g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w * .5, h * (1 - y)); g.scale((w / S.L) / (h / S.H), 1); g.font = '700 ' + px + 'px "Barlow Condensed", Arial, sans-serif'; g.fillText(t, 0, 0); g.restore();
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return tele[chiave] = x;
}
/** Livrea su un materiale dei veicoli: ciò che è verniciato prende il disegno, vetri e gomme restano com'erano. dy: quota del suolo nello spazio della maglia */
export function livrea(m, k, S, dy = -.57) {
  const C = CORPI[k], prima = m.onBeforeCompile, chiave = m.customProgramCacheKey(), t = tela(k, S); m.userData.u.uPaint.value.setHex(0xffffff); m.userData.livrea = k;
  m.onBeforeCompile = (s, r) => { prima(s, r); s.uniforms.tLiv = { value: t }; s.uniforms.uLiv = { value: new THREE.Vector4(1 / S.L, 1 / S.H, dy, 0) }; s.uniforms.uTetto = { value: new THREE.Color(C.tetto) }; s.uniforms.uBase = { value: new THREE.Color(C.base) };
    s.vertexShader = 'varying vec3 vLp,vLn;\n' + s.vertexShader.replace('#include <project_vertex>', 'vLp=position;vLn=normal;\n#include <project_vertex>');
    s.fragmentShader = 'varying vec3 vLp,vLn;uniform sampler2D tLiv;uniform vec4 uLiv;uniform vec3 uTetto,uBase;\n' + s.fragmentShader.replace('mix(vec3(1.),vTin,vern)', 'mix(vec3(1.),min(livrea_(),vec3(.70)),vern)').replace('void main() {', 'vec3 livrea_(){vec3 n=normalize(vLn);float h=(vLp.y-uLiv.z)*uLiv.y;if(h>.80&&n.y>.45)return uTetto;if(abs(n.x)<.42)return uBase;return texture2D(tLiv,vec2(.5+(n.x>0.?-1.:1.)*vLp.z*uLiv.x,h)).rgb;}\nvoid main() {'); };
  m.customProgramCacheKey = () => chiave + 'liv'; m.needsUpdate = true; return m;
}
/** Barra blu sul tetto (o due luci sulle moto). Restituisce luce(t, acceso, buio): lampi alternati; di notte più bassi, senza alone. */
export function lampeggianti(padre, scocca, S, moto = false) {
  const A = [0, 1].map(() => new THREE.MeshStandardMaterial({ color: 0x0b2f86, emissive: 0x1450ff, emissiveIntensity: 0, roughness: .25 })), nero = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .6 }), scatola = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; padre.add(o); };
  if (moto) { for (const s of [-1, 1]) scatola(.07, .06, .06, s * .17, .93, .55, A[s > 0 ? 0 : 1]); scatola(.05, .34, .05, 0, 1.02, -.86, nero); scatola(.09, .09, .09, 0, 1.23, -.86, A[0]); }
  else { const p = scocca.attributes.position, z0 = S.H > 2.4 ? S.L * .36 : S.H > 1.9 ? S.L * .12 : -S.L * .06; const Y = [], N = scocca.attributes.normal; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < S.W * .3 && Math.abs(p.getZ(i) - z0) < .45 && (!N || N.getY(i) > .8)) Y.push(p.getY(i)); Y.sort((a, b) => a - b); const y = Y.length ? Y[Math.floor(Y.length * .8)] : S.H - .57; /* la lamiera, non l'antenna */ const w = S.W * .30; scatola(S.W * .66, .035, .20, 0, y + .02, z0, nero); for (const s of [-1, 1]) scatola(w, .085, .17, s * (w / 2 + .02), y + .08, z0, A[s > 0 ? 0 : 1]); }
  return (t, si, buio = 0) => { const q = t * 2.2 % 1, k = 3.2 - 2.1 * buio; A[0].emissiveIntensity = si && q < .5 && q % .17 < .10 ? k : 0; A[1].emissiveIntensity = si && q >= .5 && (q - .5) % .17 < .10 ? k : 0; };
}
/** Autopompa: cabina doppia, serrande, scala sul tetto. Misure STIMATE sui mezzi urbani da 12 t. */
export const AUTOPOMPA = { L: 7.4, W: 2.3, H: 3.0, R: .47, wf: 2.45, wr: -1.95, track: 1.0, com: .25, alzo: 2.35, lungo: 10.8, lock: .74 };
export function autopompa() {
  const B = new Builder(), L = 3.7, W = 1.15; B.loft([[L, 1.22, W - .14, .80, 5], [L - .06, 1.42, W - .05, 1.05, 7], [L - .34, 1.60, W, 1.24, 10], [1.05, 1.62, W, 1.26, 12], [1.0, 1.60, W - .04, 1.20, 12]], 'paint', { seg: 44 });
  B.loft([[.92, 1.72, W, 1.24, 14], [-L + .06, 1.72, W, 1.24, 14], [-L, 1.70, W - .05, 1.18, 12]], 'paint', { seg: 44 });
  for (const s of [-1, 1]) {
    for (const [z, l] of [[2.55, .46], [1.52, .40]]) B.box(s * (W + .002), 2.05, z, .008, .36, l, 'glass').box(s * (W + .004), 1.28, z + .02, .006, .02, l, 'black'); B.box(s * (W + .003), 1.55, 2.04, .005, 1.0, .012, 'gap');
    for (const z of [.18, -.92, -2.55]) { B.box(s * (W + .004), 1.86, z, .006, .62, .46, 'alloyD'); for (let i = 0; i < 9; i++) B.box(s * (W + .011), 1.34 + i * .13, z, .003, .006, .45, 'black'); }
    for (const z of [2.45, -1.95]) B.box(s * (W + .001), .62, z, .006, .36, .60, 'gap').box(s * (W + .001), .99, z, .006, .05, .50, 'gap');
    B.box(s * .84, .82, L - .03, .17, .09, .03, 'head').box(s * .97, 1.05, -L + .02, .07, .22, .03, 'tail').box(s * .97, .76, -L + .02, .07, .05, .03, 'amber').tube([V(s * .95, 2.62, L - .25), V(s * 1.22, 2.58, L + .02), V(s * 1.26, 2.40, L + .06)], .022, 'black', 7).box(s * 1.26, 2.15, L + .06, .085, .20, .05, 'black');
    B.box(s * .26, 3.10, -1.2, .03, .04, 2.35, 'alloy');
  }
  for (let i = 0; i < 12; i++) B.box(0, 3.10, -3.4 + i * .4, .25, .018, .018, 'alloy');
  B.box(0, 2.02, L - .14, 1.0, .40, .05, 'glass', -.10).box(0, .56, L - .02, 1.05, .16, .08, 'plateB').box(0, 1.16, L - .012, .62, .15, .02, 'black').box(0, .55, -L + .03, 1.05, .12, .05, 'black').box(0, 1.75, -L + .006, .72, .72, .01, 'alloyD').box(0, .82, -L + .008, .26, .06, .01, 'plate').box(0, .74, L + .03, .26, .055, .01, 'plate').box(0, .50, 0, .95, .12, 3.0, 'under');
  return B.geometry();
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
