// 08 · Riflesso planare. Una seconda camera, specchiata sul piano locale della strada, rende solo ciò che sta entro ~55 m.
// Lo shader del suolo (textures.js) proietta il risultato sulle zone bagnate: Fresnel, sfocatura con i mipmap in base alla rugosità.
//
// Collo di bottiglia della pipeline: è l'unico effetto che ripete la geometria. Perciò: 0,5×, un fotogramma su due
// (la matrice salvata rende corretta la proiezione anche nel fotogramma saltato), niente ombre ricalcolate, niente suolo/vegetazione.
import * as THREE from 'three';
import { REFL } from '../textures.js';

export class PlanarReflection {
  constructor(renderer, scene) {
    Object.assign(this, { renderer, scene }); this.scala = .5; this.ogni = 2; this.raggio = 55; this.n = 0; this.nascondi = []; this.calls = 0;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cam = new THREE.PerspectiveCamera(); this.N = new THREE.Vector3(0, 1, 0); this.p = new THREE.Vector3();
    this.bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
    REFL.tRefl.value = this.rt.texture;
  }
  setSize(w, h) { this.rt.setSize(Math.max(4, w * this.scala | 0), Math.max(4, h * this.scala | 0)); }
  /** piano medio della strada sotto il soggetto: le vie di Viterbo sono in pendenza, un piano orizzontale sbaglierebbe */
  piano(x, z, H, dt) {
    const e = 3.5, n = new THREE.Vector3(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(), y = (H(x, z) * 2 + H(x + e, z) + H(x - e, z) + H(x, z + e) + H(x, z - e)) / 6;
    const k = this.p.distanceTo(new THREE.Vector3(x, y, z)) > 8 ? 1 : 1 - Math.exp(-dt * 8);
    this.N.lerp(n, k).normalize(); this.p.lerp(new THREE.Vector3(x, y, z), k);
  }
  spento() { REFL.uReflK.value = 0; }
  render(cam, forza) {
    REFL.uReflK.value = forza; if (this.n++ % this.ogni) return;
    const { renderer: r, scene, N, p, cam: c, rt } = this, d = -N.dot(p);
    if (N.dot(cam.position) + d < .05) { REFL.uReflK.value = 0; return; }
    // matrice di Householder: specchia posizione e orientamento
    const R = new THREE.Matrix4().set(1 - 2 * N.x * N.x, -2 * N.x * N.y, -2 * N.x * N.z, -2 * d * N.x, -2 * N.x * N.y, 1 - 2 * N.y * N.y, -2 * N.y * N.z, -2 * d * N.y, -2 * N.x * N.z, -2 * N.y * N.z, 1 - 2 * N.z * N.z, -2 * d * N.z, 0, 0, 0, 1);
    const mir = v => v.clone().applyMatrix4(R), look = mir(cam.getWorldDirection(new THREE.Vector3()).add(cam.position));
    c.position.copy(mir(cam.position)); c.up.set(0, 1, 0).applyQuaternion(cam.quaternion).reflect(N); c.lookAt(look);
    c.fov = cam.fov; c.aspect = cam.aspect; c.near = cam.near; c.far = this.raggio; c.updateProjectionMatrix(); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    REFL.uReflM.value.copy(this.bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); REFL.uReflP.value.set(N.x, N.y, N.z, d);
    // piano di taglio obliquo (Lengyel): scarta ciò che sta sotto la strada
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(N, p).applyMatrix4(c.matrixWorldInverse), P = c.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(pl.normal.x) + P[8]) / P[0], (Math.sign(pl.normal.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    const cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const vis = this.nascondi.map(o => o.visible), au = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate, rt0 = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), k0 = r.info.render.calls;
    this.nascondi.forEach(o => { o.visible = false; }); REFL.suolo.forEach(m => { m.visible = false; }); r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false; REFL.uReflK.value = 0;
    r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(scene, c); r.setRenderTarget(rt0); r.setClearColor(cc, ca);
    this.nascondi.forEach((o, i) => { o.visible = vis[i]; }); REFL.suolo.forEach(m => { m.visible = true; }); r.shadowMap.autoUpdate = au; r.shadowMap.needsUpdate = nu; REFL.uReflK.value = forza;
    this.calls = r.info.render.calls - k0;
  }
  dispose() { this.rt.dispose(); }
}
