// Urti: le auto del traffico vicine hanno un ingombro che si sposta con loro; un attimo prima del contatto quella che si sta per colpire
// (in marcia o in sosta) diventa un corpo vero, con massa e gomme bloccate, così si sposta, ruota e assorbe la botta come chi la urta.
import * as THREE from 'three';
import { STYLES } from './vehicles.js';
const Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');

/** Rettangoli orientati (in pianta) che si toccano? a, b: { x, z, yaw, hw, hl } */
export function tocca(a, b, m = 0) {
  const dx = b.x - a.x, dz = b.z - a.z, A = [Math.sin(a.yaw), Math.cos(a.yaw)], B = [Math.sin(b.yaw), Math.cos(b.yaw)];
  for (const [u, w] of [A, [A[1], -A[0]], B, [B[1], -B[0]]]) { const r = o => o.hl * Math.abs(Math.sin(o.yaw) * u + Math.cos(o.yaw) * w) + o.hw * Math.abs(Math.cos(o.yaw) * u - Math.sin(o.yaw) * w); if (Math.abs(dx * u + dz * w) > r(a) + r(b) + m) return false; } return true;
}
export function creaUrti({ world, RAPIER, fleet, traffico, city, mobile, danni }) {
  const NK = mobile ? 4 : 8, ND = mobile ? 3 : 6, lento = [], mossi = [], via = { x: 0, y: -900, z: 0 };
  const corpo = d => { const b = world.createRigidBody(d.setTranslation(0, -900, 0)); b.setEnabled(false); return b; };
  for (let i = 0; i < NK; i++) { const b = corpo(RAPIER.RigidBodyDesc.kinematicPositionBased()), c = world.createCollider(RAPIER.ColliderDesc.cuboid(.8, .6, 2).setFriction(.3), b); lento.push({ b, c, a: null }); }
  for (let i = 0; i < ND; i++) { const b = corpo(RAPIER.RigidBodyDesc.dynamic().setLinearDamping(.1).setAngularDamping(.5).setCanSleep(true)), c = world.createCollider(RAPIER.ColliderDesc.roundCuboid(.75, .5, 1.95, .06).setDensity(0).setFriction(.62).setRestitution(.1), b); mossi.push({ b, c, a: null, t: 0, quieto: 0 }); }
  const posa = v => Q.setFromEuler(E.set(-(v.pitch || 0), v.yaw, v.roll || 0)), sagoma = (v, S) => ({ x: v.x, z: v.z, yaw: v.yaw, hw: S.W / 2 - .06, hl: S.L / 2 - .04 });
  const tutti = []; let scelti = 0;

  /** L'auto v smette di seguire la strada e diventa un corpo libero. c: la sua scheda nel traffico, se circolava. */
  function sveglia(v, c) {
    const m = mossi.find(k => !k.a) || mossi.filter(k => k.quieto > 1).sort((p, q) => q.t - p.t)[0]; if (!m) return null; if (m.a) riposa(m);
    const S = STYLES[v.style], hy = (S.H - .22) / 2, M = 700 + S.L * S.W * S.H * 42; Object.assign(m, { v0: { x: c ? Math.sin(v.yaw) * c.sp : 0, z: c ? Math.cos(v.yaw) * c.sp : 0 }, ax: 0, az: 0, colpita: 0, punto: null, a: v, scheda: c || null, S, hy, t: 0, quieto: 0, M });
    for (const k of lento) if (k.a === v) { k.a = null; k.b.setEnabled(false); k.b.setTranslation(via, false); }
    if (!c) { fleet.libera(v); v.col?.setEnabled(false); v.smossa = true; v.sosta = false; fleet.add(v); v.freccia = 0; }
    else { c.urto = m; v.freno = 1; }
    m.c.setShape(new RAPIER.RoundCuboid(S.W / 2 - .06, hy - .06, S.L / 2 - .1, .06)); m.b.setAdditionalMassProperties(M, { x: 0, y: -hy * .45, z: .1 }, { x: M * (S.L ** 2 + S.H ** 2) / 12, y: M * (S.L ** 2 + S.W ** 2) / 12, z: M * (S.W ** 2 + S.H ** 2) / 12 }, { x: 0, y: 0, z: 0, w: 1 }, true);
    const q = posa(v), u = new THREE.Vector3(0, hy + .06, 0).applyQuaternion(q), sp = c ? c.sp : 0; m.b.setEnabled(true); m.b.setTranslation({ x: v.x + u.x, y: v.y + u.y + .02, z: v.z + u.z }, true); m.b.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    m.b.setLinvel({ x: Math.sin(v.yaw) * sp, y: 0, z: Math.cos(v.yaw) * sp }, true); m.b.setAngvel({ x: 0, y: 0, z: 0 }, true); return m;
  }
  /** Uno scarto brusco di velocità è un colpo: arriva dal lato opposto a dove l'auto viene spinta. */
  function ammacca(m, l, dt) {
    const u = m.v0, dx = l.x - u.x, dz = l.z - u.z, dv = Math.hypot(dx, dz); u.x = l.x; u.z = l.z; m.ax += dx; m.az += dz; if (dv > .9) { m.colpita = .10; return; } if (!(m.colpita > 0)) { m.ax *= .5; m.az *= .5; return; } if ((m.colpita -= dt) > 0) return;
    const q = Math.hypot(m.ax, m.az), ux = m.ax / (q || 1), uz = m.az / (q || 1), v = m.a, s = Math.sin(v.yaw), c = Math.cos(v.yaw), k = Math.min(m.S.L / 2 / Math.max(.05, Math.abs(ux * s + uz * c)), m.S.W / 2 / Math.max(.05, Math.abs(ux * c - uz * s))); if (q > 1.6) danni?.colpo(v, m.punto || { x: v.x - ux * k, y: v.y + .65, z: v.z - uz * k }, { x: ux, z: uz }, q); m.ax = m.az = 0; m.punto = null;
  }
  function riposa(m) {
    const v = m.a; m.a = null; m.b.setEnabled(false); m.b.setTranslation(via, false);
    if (m.scheda) { const s = m.scheda; m.scheda = null; s.sp = 0; traffico.riprendi(s); } else { const i = fleet.all.indexOf(v); if (i >= 0) fleet.all.splice(i, 1); v.smossa = false; fleet.fissa(v); city.ingombra?.(v); }
  }
  return {
    mossi, sveglia, tutti,
    /** Prima di ogni passo fisico. g: { x, z, yaw, vx, vz, hw, hl, mezzo } di chi gioca, o null. Torna la velocità d'urto più alta. */
    prima(dt, g) {
      // ingombri che viaggiano con il traffico più vicino
      if (g && scelti-- <= 0) { scelti = 8; const v = traffico.auto.filter(c => c.via && !c.urto).map(c => [Math.hypot(c.v.x - g.x, c.v.z - g.z), c]).filter(q => q[0] < 40).sort((a, b) => a[0] - b[0]).slice(0, NK), S = new Set(v.map(q => q[1].v));
        for (const k of lento) if (k.a && !S.has(k.a)) { k.a = null; k.b.setEnabled(false); k.b.setTranslation(via, false); }
        for (const [, c] of v) if (!lento.some(k => k.a === c.v)) { const k = lento.find(q => !q.a); if (!k) break; const s = c.S_; k.a = c.v; k.scheda = c; k.hy = (s.H - .1) / 2; k.c.setHalfExtents({ x: s.W / 2 - (g.due ? .17 : .08), y: k.hy, z: s.L / 2 - .05 }); const q = posa(c.v); k.b.setTranslation({ x: c.v.x, y: c.v.y + k.hy + .08, z: c.v.z }, false); k.b.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, false); k.b.setEnabled(true); } }
      for (const k of lento) if (k.a) { if (!k.scheda.via) { k.a = null; k.b.setEnabled(false); continue; } const v = k.a, q = posa(v); k.b.setNextKinematicTranslation({ x: v.x, y: v.y + k.hy + .08, z: v.z }); k.b.setNextKinematicRotation({ x: q.x, y: q.y, z: q.z, w: q.w }); }
      if (!g?.mezzo) return 0; let botta = 0;
      const p = { ...g, x: g.x + g.vx * dt * 1.6, z: g.z + g.vz * dt * 1.6 }, prova = (v, S, c) => {
        if (Math.abs(v.x - g.x) > 6 || Math.abs(v.z - g.z) > 6 || Math.abs(v.y - g.y) > 2.2 || !tocca(p, sagoma(v, S), .07)) return; const sp = c ? c.sp : 0, rx = g.vx - Math.sin(v.yaw) * sp, rz = g.vz - Math.cos(v.yaw) * sp, r = Math.hypot(rx, rz); if (g.mezzo && Math.abs(Math.sin(v.yaw - g.yaw)) < .3) { const lx = Math.abs(-(v.x - g.x) * Math.cos(v.yaw) + (v.z - g.z) * Math.sin(v.yaw)); if (lx > S.W / 2 + g.hw - (g.due ? .3 : .14)) return; }     // di striscio, fianco contro fianco: si scivola via, nessun incidente
        if (r < 1.1 || rx * (v.x - g.x) + rz * (v.z - g.z) < -r * 1.2 && !c) return;
        const m = sveglia(v, c); if (m) { botta = Math.max(botta, r); m.colpo = r; if (g.massa) { const k = g.massa * .9; m.b.applyImpulseAtPoint({ x: rx * k, y: 0, z: rz * k }, { x: (g.x + v.x) / 2, y: v.y + .6, z: (g.z + v.z) / 2 }, true); } } };
      for (const k of lento) if (k.a && k.scheda.via && !k.scheda.urto) prova(k.a, k.scheda.S_, k.scheda);
      if (Math.hypot(g.vx, g.vz) > 1.1) { const l = []; fleet.vicinoSosta(g.x, g.z, v => { if (v.col && !v.smossa) l.push(v); }); for (const v of l) prova(v, STYLES[v.style], null); }
      return botta;
    },
    dopo(dt) {
      tutti.length = 0;
      for (const m of mossi) if (m.a) {
        const v = m.a, t = m.b.translation(), r = m.b.rotation(), l = m.b.linvel(), w = m.b.angvel(); m.t += dt; ammacca(m, l, dt); Q.set(r.x, r.y, r.z, r.w); const u = new THREE.Vector3(0, -m.hy - .06, 0).applyQuaternion(Q); E.setFromQuaternion(Q, 'YXZ');
        v.x = t.x + u.x; v.y = t.y + u.y; v.z = t.z + u.z; v.yaw = E.y; v.pitch = -E.x; v.roll = E.z; const sp = Math.hypot(l.x, l.y, l.z); m.quieto = sp < .12 && Math.hypot(w.x, w.y, w.z) < .15 ? m.quieto + dt : 0; if (m.scheda) { m.scheda.sp = sp; v.freccia = m.t > .8 ? 3 : 0; }
        tutti.push({ x: v.x, z: v.z, yaw: v.yaw, vx: l.x, vz: l.z, hw: m.S.W / 2, hl: m.S.L / 2, rotta: true, v });
        // chi guidava controlla i danni e riparte; un'auto in sosta spostata resta dov'è finita
        if (m.quieto > (m.scheda ? 3.2 + (m.colpo || 0) * .25 : .6) || m.t > 25 || t.y < -200) riposa(m);
      }
    },
    spingi(m, x, y, z) { m.b.applyImpulse({ x, y, z }, true); }
  };
}
