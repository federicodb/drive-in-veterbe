// Pannello di prova (F2 oppure ?debug): fasi 01–12, parametri, telemetria del veicolo, vettori delle forze, FPS.
import * as THREE from 'three';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import { FASI } from './phases.js';

export function createDebug({ renderer, scene, pipe, sim, car, world, RAPIER, city }) {
  const g = new GUI({ title: 'Viterbo 2027 · banco prova', width: 300 }), o = pipe.o, re = () => pipe.applica();
  g.domElement.style.cssText += ';z-index:50;max-height:100vh;top:0;right:8px';
  const cv = document.createElement('canvas'); cv.width = 560; cv.height = 330; cv.style.cssText = 'width:280px;height:165px;display:block;margin:0 auto;background:#14161a'; g.$children.appendChild(cv);
  const f = g.addFolder('Fasi di rendering'); for (const [k, n] of FASI) f.add(o, k).name(n);
  f.add({ si() { for (const [k] of FASI) o[k] = k !== 'f01'; f.controllers.forEach(c => c.updateDisplay()); } }, 'si').name('Tutte accese');
  f.add(o, 'vista', ['finale', 'occlusione', 'velocità']).name('Buffer mostrato');
  const p = g.addFolder('Parametri grafici').close();
  p.add(o, 'esposizione', .3, 2.5, .01).name('Esposizione (12)'); p.add(o, 'fxaa').name('FXAA');
  p.add(o.ao, 'raggio', .2, 3, .05).name('AO raggio (m)'); p.add(o.ao, 'forza', .3, 2.5, .05).name('AO intensità'); p.add(o.ao, 'fette', 1, 4, 1).name('AO fette').onChange(re); p.add(o.ao, 'passi', 2, 8, 1).name('AO passi').onChange(re); p.add(o.ao, 'scala', [.33, .5, .75, 1]).name('AO risoluzione').onChange(re);
  p.add(o.refl, 'forza', 0, 1, .05).name('Riflesso'); p.add(o.refl, 'scala', [.25, .33, .5, .75, 1]).name('Riflesso risoluzione').onChange(re); p.add(o.refl, 'ogni', 1, 4, 1).name('Riflesso ogni N fotogr.');
  p.add(o.fog, 'densita', 0, 5, .05).name('Nebbia densità'); p.add(o.fog, 'passi', 4, 32, 1).name('Nebbia passi').onChange(re); p.add(o.fog, 'scala', [.25, .33, .5, 1]).name('Nebbia risoluzione').onChange(re);
  p.add(o.mb, 'otturatore', 0, 1, .05).name('Otturatore'); p.add(o.mb, 'max', .005, .1, .005).name('Scia massima'); p.add(o.mb, 'campioni', 4, 20, 1).name('Mosso campioni').onChange(re);
  p.add(o.bloom, 'soglia', .5, 5, .05).name('Bloom soglia HDR'); p.add(o.bloom, 'forza', 0, 1.5, .01).name('Bloom intensità'); p.add(o.bloom, 'raggio', 0, 1, .01).name('Bloom raggio');
  const v = g.addFolder('Fisica del veicolo'), C = car.sim;
  v.add(sim, 'attiva').name('Simulazione attiva'); v.add(sim, 'virtuale', 0, 40, .5).name('Demo: velocità (m/s)'); v.add(sim, 'orbita').name('Demo: camera in orbita');
  v.add(sim, 'hz', [60, 120, 240]).name('Passo fisso (Hz)'); v.add(C, 'auto').name('Cambio automatico (Q/E)'); v.add(C, 'abs').name('ABS'); v.add(C, 'tc').name('Controllo trazione');
  v.add(C, 'muScale', .3, 1.5, .05).name('Scala aderenza'); v.add(C, 'micro', 0, 3, .1).name('Micro-rilievo'); v.add(C.P, 'kF', 9000, 50000, 500).name('Molle ant. (N/m)'); v.add(C.P, 'kR', 9000, 50000, 500).name('Molle post. (N/m)'); v.add(C.P, 'cReb', 300, 6000, 50).name('Smorz. estensione'); v.add(C.P, 'cBump', 300, 6000, 50).name('Smorz. compressione');
  v.add(sim, 'vettori').name('Vettori delle forze'); v.add(sim, 'collider').name('Mostra collider');

  // vettori: per ruota carico (verde), longitudinale (rosso), laterale (blu), raggio sospensione (giallo)
  const arr = n => new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const line = n => { const e = new THREE.BufferGeometry(); e.setAttribute('position', arr(n)); e.setAttribute('color', arr(n)); const l = new THREE.LineSegments(e, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, toneMapped: false })); l.frustumCulled = false; l.renderOrder = 99; scene.add(l); return l; };
  const vec = line(32), col = line(60000), cx = cv.getContext('2d'); let fps = 60, ms = 16, k = 0;
  return {
    gui: g,
    mostra(b) { g.show(b); }, get aperto() { return !g._hidden; },
    update(dt, pos) {
      fps += (1 / Math.max(.001, dt) - fps) * .06; k++;
      vec.visible = sim.vettori; col.visible = sim.collider;
      if (sim.vettori) {
        const a = vec.geometry.attributes.position, c = vec.geometry.attributes.color; let i = 0; const seg = (p, x, y, z, r, gg, b) => { a.setXYZ(i, p.x, p.y, p.z); c.setXYZ(i++, r, gg, b); a.setXYZ(i, p.x + x, p.y + y, p.z + z); c.setXYZ(i++, r, gg, b); };
        const s = 1 / 3500; for (const w of C.w) { const p = w.point, n = w.n, F = w.f || n, l = { x: n.y * F.z - n.z * F.y, y: n.z * F.x - n.x * F.z, z: n.x * F.y - n.y * F.x };
          seg(p, n.x * w.load * s, n.y * w.load * s, n.z * w.load * s, .2, 3, .4); seg(p, F.x * w.Fx * s * 2, F.y * w.Fx * s * 2, F.z * w.Fx * s * 2, 4, .3, .15); seg(p, l.x * w.Fy * s * 2, l.y * w.Fy * s * 2, l.z * w.Fy * s * 2, .2, .6, 4); seg(p, n.x * (w.len + .3), n.y * (w.len + .3), n.z * (w.len + .3), 2, 1.6, .1); }
        vec.geometry.setDrawRange(0, i); a.needsUpdate = c.needsUpdate = true;
      }
      if (sim.collider && k % 3 === 0) { // solo forme semplici vicine: le maglie dell'intera città sarebbero milioni di linee
        const R = world.debugRender(undefined, c => { const t = c.translation(), y = c.shapeType(); return y !== RAPIER.ShapeType.TriMesh && y !== RAPIER.ShapeType.HeightField && Math.hypot(t.x - pos.x, t.z - pos.z) < 45; });
        const a = col.geometry.attributes.position, c = col.geometry.attributes.color, m = Math.min(30000, R.vertices.length / 3); a.array.set(R.vertices.subarray(0, m * 3)); let n = m;
        for (const Z of city.arredo || []) if (Math.hypot(Z.x - pos.x, Z.z - pos.z) < 100) for (let q = 0; q < Z.i.length && n < 59990; q += 3) { if (Math.hypot(Z.p[Z.i[q] * 3] - pos.x, Z.p[Z.i[q] * 3 + 2] - pos.z) > 45) continue; for (const [u, w] of [[0, 1], [1, 2]]) for (const e of [u, w]) { a.array.set(Z.p.subarray(Z.i[q + e] * 3, Z.i[q + e] * 3 + 3), n * 3); n++; } }
         for (let i = 0; i < n; i++) c.setXYZ(i, .1, 1.6, 1.8); col.geometry.setDrawRange(0, n); a.needsUpdate = c.needsUpdate = true;
      }
      if (k % 6 || g._hidden || g._closed) return;
      const I = renderer.info.render; cx.clearRect(0, 0, 560, 330); cx.font = '20px system-ui'; cx.fillStyle = '#e8eaed';
      cx.fillText(`${fps.toFixed(0)} FPS   ${(1000 / fps).toFixed(1)} ms   ${sim.calls || I.calls} call   ${((sim.tris || I.triangles) / 1e6).toFixed(2)} M tri`, 12, 26);
      cx.fillStyle = '#9aa3ad'; cx.fillText(`${(C.v * 3.6).toFixed(0)} km/h  marcia ${C.gear < 0 ? 'R' : C.gear}  ${C.rpm.toFixed(0)} giri  long ${C.gLong.toFixed(2)} g  lat ${C.gLat.toFixed(2)} g`, 12, 52);
      C.w.forEach((w, i) => { // specchiato: la ruota con x>0 è a sinistra
        const X = i % 2 ? 12 : 288, Y = w.front ? 66 : 200, u = w.surf; cx.fillStyle = '#1f2329'; cx.fillRect(X, Y, 260, 124);
        const bar = (y, v, c) => { cx.fillStyle = '#2c323a'; cx.fillRect(X + 128, y, 122, 12); cx.fillStyle = c; cx.fillRect(X + 128, y, 122 * Math.min(1, Math.max(0, v)), 12); };
        const row = (n, y, t, v, c) => { cx.fillStyle = '#9aa3ad'; cx.fillText(n, X + 8, y + 12); cx.fillStyle = '#e8eaed'; cx.fillText(t, X + 62, y + 12); if (v !== undefined) bar(y, v, c); };
        cx.font = '16px system-ui'; row('molla', Y + 6, (w.comp * 1000).toFixed(0) + ' mm', w.comp / C.P.travel, w.comp > C.P.stopAt ? '#ff6a4d' : '#e8c04a'); row('carico', Y + 26, w.load.toFixed(0), w.load / 7000, '#58c27a');
        row('slip λ', Y + 46, w.kappa.toFixed(2), Math.abs(w.kappa) / .4, '#ff7a5c'); row('slip α', Y + 66, ((w.alpha || 0) * 57.3).toFixed(1) + '°', Math.abs(w.alpha || 0) / .4, '#6aa8ff'); row('ω', Y + 86, w.omega.toFixed(0) + ' rad/s');
        cx.fillStyle = u?.wet > .5 ? '#6ad1ff' : '#c9ced4'; cx.fillText(u ? `${u.k}  µ ${(w.mu || 0).toFixed(2)}` : 'in aria', X + 8, Y + 118); });
    },
    dispose() { g.destroy(); scene.remove(vec, col); }
  };
}
