// Corpo articolato: undici segmenti con masse, giunti e limiti umani nel motore fisico. Chi cade urta muri, auto, arredi e terreno, ci scivola sopra e ci si ferma contro.
// Non è un pupazzo: ogni giunto ha un muscolo che cerca una postura. In volo ci si protegge (mento al petto, braccia avanti, ginocchia piegate), strisciando ci si tiene raccolti,
// e appena il corpo è giù la posa si blocca: scivola e si ferma tutto insieme, senza afflosciarsi. Le posture e la prontezza dei muscoli sono STIMATE.
// Le ossa del modello seguono i segmenti; finita la caduta i corpi spariscono e la persona si rialza dalla posa in cui si trova.
import * as THREE from 'three';
import { sellaDi } from './rientro.js';
import { MASSA } from './cadute.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), cl = (v, a, b) => Math.max(a, Math.min(b, v));
const GRUPPO = 0x0002fff9;                                     // i segmenti non si urtano fra loro e ignorano l'ingombro (gruppo 4) di chi è appena stato sbalzato
export const GRUPPO_SELLA = 0x0004ffff, GRUPPO_TUTTI = 0xffffffff;
// nome, da, a, raggio, quota di massa (tabelle antropometriche, arrotondate), genitore, giunto, limite in radianti
const PARTI = [
  ['bacino', 'pelvis', null, .115, .15], ['busto', 'spine_02', 'neck_01', .125, .35, 'bacino', 'spine_02', .5], ['testa', 'head', null, .105, .07, 'busto', 'neck_01', .5],
  ...['l', 'r'].flatMap(s => [['braccio_' + s, 'upperarm_' + s, 'lowerarm_' + s, .046, .03, 'busto', 'upperarm_' + s, 1.45], ['avambraccio_' + s, 'lowerarm_' + s, 'hand_' + s, .04, .023, 'braccio_' + s, 'lowerarm_' + s, 'gomito'],
    ['coscia_' + s, 'thigh_' + s, 'calf_' + s, .07, .10, 'bacino', 'thigh_' + s, .95], ['gamba_' + s, 'calf_' + s, 'foot_' + s, .05, .062, 'coscia_' + s, 'calf_' + s, 'ginocchio']])];
// ossa da scrivere, in ordine di gerarchia: osso, segmento, eventuale secondo segmento con cui fare la media
const OSSA = [['pelvis', 'bacino'], ['spine_01', 'bacino', 'busto'], ['spine_02', 'busto'], ['spine_03', 'busto'], ['neck_01', 'busto', 'testa'], ['head', 'testa'], ...['l', 'r'].flatMap(s => [['upperarm_' + s, 'braccio_' + s], ['lowerarm_' + s, 'avambraccio_' + s], ['thigh_' + s, 'coscia_' + s], ['calf_' + s, 'gamba_' + s]])];

// Posture: busto e testa piegati in avanti (rad; negativo = indietro); braccio e coscia come direzione nel riferimento di chi li porta [lungo il tronco, avanti, in fuori]; gomito e ginocchio (rad)
const POSTURE = {
  avanti: { busto: .06, testa: -.30, braccio: [.22, .95, .24], gomito: .45, coscia: [-.97, .18, .10], ginocchio: .30 },          // si va giù di faccia: braccia tese verso il suolo, gambe lunghe dietro
  dietro: { busto: .30, testa: .42, braccio: [-.72, -.30, .55], gomito: .55, coscia: [-.78, .60, .12], ginocchio: .75 },          // si va giù di schiena: mento al petto, mani dietro
  prono: { busto: .02, testa: -.10, braccio: [.10, .50, .80], gomito: 1.35, coscia: [-.96, .12, .22], ginocchio: .40 },
  supino: { busto: .10, testa: .14, braccio: [-.80, .10, .58], gomito: .70, coscia: [-.92, .34, .18], ginocchio: .70 }
};
// Come ci si rialza (angoli STIMATI): di pancia si passa carponi, di schiena ci si mette seduti; poi accovacciati e in piedi
const CARPONI = { giu: .44, pelvis: 1.32, neck: -.65, thigh: -1.34, calf: 1.50, foot: .85, upperarm: -1.45, lowerarm: -.10 };
const SEDUTO = { giu: .79, avanti: -.05, pelvis: -.28, spine: .22, neck: .22, thigh: -1.78, calf: 1.52, foot: .50, upperarm: .55, lowerarm: -.15 };
const ACCOVACCIATO = { giu: .42, avanti: -.10, pelvis: .45, spine: .40, neck: -.35, thigh: -1.75, calf: 2.05, foot: -.75, upperarm: -.75, lowerarm: -.35 };
const OSSA2 = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', ...['l', 'r'].flatMap(s => ['upperarm_' + s, 'lowerarm_' + s, 'thigh_' + s, 'calf_' + s, 'foot_' + s])];
const APPOGGI = [['pelvis', .10], ['head', .10], ...['l', 'r'].flatMap(s => [['foot_' + s, .08], ['ball_' + s, .035], ['punta_' + s, .015], ['calf_' + s, .06], ['hand_' + s, .035], ['middle_03_' + s, .025], ['lowerarm_' + s, .04]])];
// prontezza dei muscoli (1/s): il tronco è quasi un pezzo solo, le braccia cedono quel tanto che ammortizza
const PRESA = { busto: 130, testa: 60, coscia: 75, gamba: 60, braccio: 45, avambraccio: 38 };

export function creaBambole({ world, RAPIER, suolo, scene, massimo = 3, botta = () => {}, corsa }) {
  const vive = [], a = V(), b = V(), c = V(), q = Q(), w = Q(), mira = Q(), err = Q(), mondo = (M, n) => M.bones[n].getWorldPosition(V());

  /** M: persona. vel: velocità del corpo; om: rovesciamento (rad/s, positivo = testa in avanti lungo la corsa); dv: colpo preso; resta: secondi a terra; fine(x, y, z, yaw). */
  function lancia(M, { vel, om = 0, dv, resta, yaw, fine }) {
    if (vive.length >= massimo || !M.bones?.pelvis) return null; const casa = M.G.parent, riga = { M, casa, G0: { p: M.G.position.clone(), q: M.G.quaternion.clone() }, corpi: {}, giunti: [], muscoli: [], lato: Math.random() < .5 ? -1 : 1, t: 0, quieto: 0, terra: 0, su: 0, dv, resta, fine, yaw, toccato: false, vmax: 0, fronte: V() };
    riga.ossa0 = new Map(Object.values(M.bones).map(o => [o, [o.quaternion.clone(), o.position.clone()]])); riga.radice0 = M.root.position.clone(); riga.sedile = sellaDi(M, casa);
    scene.attach(M.G); M.G.updateMatrixWorld(true); const X = V(1, 0, 0).applyQuaternion(M.G.quaternion), F = V(0, 0, 1).applyQuaternion(M.G.quaternion), P = mondo(M, 'pelvis'), asse = V(vel.x, 0, vel.z); riga.fronte.copy(F); asse.lengthSq() > .01 ? asse.normalize() : asse.copy(F); const Om = V().crossVectors(UP, asse).multiplyScalar(om);
    const cm = P.clone().lerp(mondo(M, 'spine_03'), .4);
    for (const [n, da, al, r, m] of PARTI) {
      const A = mondo(M, da), B = al ? mondo(M, al) : null; let C, dir, mezzo;
      if (n === 'bacino') { C = A.clone(); dir = X; mezzo = .06; } else if (n === 'testa') { C = A.clone().add(b.copy(A).sub(mondo(M, 'neck_01')).setLength(.09)); dir = UP; mezzo = 0; } else { C = A.clone().lerp(B, .5); dir = B.clone().sub(A); const L = dir.length(); dir.normalize(); mezzo = Math.max(.02, L / 2 - (n === 'busto' ? .05 : .02)); if (n.startsWith('avam')) { C.addScaledVector(dir, .05); mezzo += .05; } }
      const y = suolo(C.x, C.z, C.y) + r + .015; if (C.y < y) C.y = y;
      const v = V().crossVectors(Om, c.copy(C).sub(cm)).add(vel), k = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(C.x, C.y, C.z).setLinvel(v.x, v.y, v.z).setAngvel(Om).setCcdEnabled(true).setLinearDamping(.04).setAngularDamping(1.2).setAdditionalSolverIterations(8));
      const peso = (d, m) => world.createCollider(d.setMass(m * MASSA).setFriction(.62).setRestitution(.06).setCollisionGroups(GRUPPO), k); q.setFromUnitVectors(UP, dir);
      peso((mezzo ? RAPIER.ColliderDesc.capsule(mezzo, r) : RAPIER.ColliderDesc.ball(r)).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }), n.startsWith('gamba') ? m * .8 : m);
      if (n.startsWith('gamba')) { const p = mondo(M, 'foot_' + n.at(-1)).sub(C).addScaledVector(F, .07); peso(RAPIER.ColliderDesc.ball(.045).setTranslation(p.x, p.y, p.z), m * .2); }
      riga.corpi[n] = { k, C, dir: dir.clone(), p0: C.clone(), p1: C.clone(), q0: Q(), q1: Q() };
    }
    for (const [n, , , , , pa, osso, lim] of PARTI) { if (!pa) continue; const p = riga.corpi[pa], f = riga.corpi[n], J = mondo(M, osso), A = J.clone().sub(p.C), B = J.clone().sub(f.C);
      if (typeof lim === 'string') { // gomito e ginocchio: cerniere che si piegano da una parte sola
        const n0 = V().crossVectors(p.dir, f.dir), pieg = p.dir.angleTo(f.dir); if (pieg < .15) n0.copy(X).multiplyScalar(lim === 'ginocchio' ? 1 : -1); n0.normalize(); const d = RAPIER.JointData.revolute(A, B, n0); d.limitsEnabled = true; d.limits = [-pieg, 2.35 - pieg]; world.createImpulseJoint(d, p.k, f.k, true); riga.muscoli.push({ n, p, f, asse: n0.clone(), pieg, tipo: lim }); }
      else { world.createImpulseJoint(RAPIER.JointData.spherical(A, B), p.k, f.k, true); // centro del cono dei movimenti possibili, nel riferimento del genitore
        const s = n.endsWith('_l') ? 1 : -1, centro = n === 'busto' || n === 'testa' ? (pa === 'bacino' ? mondo(M, 'spine_01').sub(P).normalize() : p.dir.clone()) : n.startsWith('coscia') ? UP.clone().multiplyScalar(-.75).addScaledVector(F, .65).addScaledVector(X, s * .1).normalize() : p.dir.clone().multiplyScalar(-.45).addScaledVector(F, .7).addScaledVector(X, s * .5).normalize();
        riga.muscoli.push({ n, p, f, s, tronco: n === 'testa' ? riga.corpi.busto.dir.clone() : n.startsWith('braccio') ? p.dir.clone() : mondo(M, 'spine_01').sub(P).normalize(), dir: n === 'testa' ? riga.corpi.testa.C.clone().sub(J).normalize() : f.dir.clone() });
        riga.giunti.push({ p, f, centro, dir: n === 'testa' ? riga.corpi.testa.C.clone().sub(J).normalize() : f.dir.clone(), lim }); } }
    // per ogni postura, la rotazione che ogni muscolo cerca rispetto al segmento che lo porta
    for (const m of riga.muscoli) { m.meta = {}; for (const k in POSTURE) { const O = POSTURE[k], s = m.n.endsWith('_l') ? 1 : -1, sciolto = s === riga.lato ? 1.5 : .6;   // i due lati non si muovono mai uguali
        if (m.tipo) { m.meta[k] = Q().setFromAxisAngle(m.asse, O[m.tipo] * sciolto - m.pieg); continue; }
        const T = m.tronco, Av = V().crossVectors(X, T).normalize(), d = O[m.n] !== undefined ? T.clone().multiplyScalar(Math.cos(O[m.n])).addScaledVector(Av, Math.sin(O[m.n])) : (([t, a, f]) => T.clone().multiplyScalar(t).addScaledVector(Av, a * (m.n.startsWith('coscia') ? sciolto : 1)).addScaledVector(X, s * f))(O[m.n.split('_')[0]]).normalize();
        m.meta[k] = Q().setFromUnitVectors(m.dir, d); } const forte = m.n === 'busto' ? .5 : m.n === 'testa' ? .10 : m.n.startsWith('coscia') ? .22 : m.n.startsWith('gamba') ? .30 : m.n.startsWith('braccio') ? .06 : .35; m.cede = forte; m.presa = PRESA[m.n.split('_')[0]]; }
    // orientamento di ogni osso rispetto al suo segmento (che nasce con rotazione nulla)
    riga.qo = new Map(OSSA.map(([n]) => [n, M.bones[n].getWorldQuaternion(Q())])); riga.anca = P.clone().sub(riga.corpi.bacino.C); vive.push(riga); return riga;
  }

  /** Tono: ogni segmento insegue la postura del momento; il contraccolpo torna a chi lo porta. Quando il corpo è giù la meta diventa la posa in cui si trova. */
  function muscoli(R, h) {
    const B = R.corpi.busto.k.rotation(), L = R.corpi.busto.k.linvel(), giu = a.copy(R.fronte).applyQuaternion(q.set(B.x, B.y, B.z, B.w)).y, su = b.copy(R.corpi.busto.dir).applyQuaternion(q).y;
    if (!R.verso) R.verso = a.x * L.x + a.z * L.z < -.3 ? 'dietro' : 'avanti'; if (su < .75 && !R.ferma) { if (giu < -.25) R.verso = 'avanti'; else if (giu > .25) R.verso = 'dietro'; }
    if (R.basso && R.toccato) R.giu = (R.giu || 0) + h;
    if (!R.ferma && R.giu > .12) { R.ferma = true; for (const m of R.muscoli) { const r = m.p.k.rotation(), s = m.f.k.rotation(); (m.meta.ferma ||= Q()).copy(q.set(r.x, r.y, r.z, r.w).invert()).multiply(w.set(s.x, s.y, s.z, s.w)); } }
    const fase = R.ferma ? 'ferma' : R.basso && R.toccato ? R.verso === 'avanti' ? 'prono' : 'supino' : R.verso, pronti = cl(R.t / .12, .15, 1); R.fase = fase;
    for (const m of R.muscoli) { const r = m.p.k.rotation(), s = m.f.k.rotation(); q.set(r.x, r.y, r.z, r.w); w.set(s.x, s.y, s.z, s.w); mira.copy(q).multiply(m.meta[fase]); err.copy(mira).multiply(w.invert()); if (err.w < 0) err.set(-err.x, -err.y, -err.z, -err.w);
      const sn = Math.hypot(err.x, err.y, err.z), an = 2 * Math.atan2(sn, err.w); c.set(err.x, err.y, err.z).multiplyScalar(sn > 1e-5 ? Math.min(R.ferma ? 5 : 11, an * 16) / sn : 0); const o = m.f.k.angvel(), u = m.p.k.angvel(), g = (1 - Math.exp(-h * m.presa)) * pronti, dx = (c.x - o.x + u.x) * g, dy = (c.y - o.y + u.y) * g, dz = (c.z - o.z + u.z) * g, y = m.cede, x = 1 - y;
      m.f.k.setAngvel({ x: o.x + dx * x, y: o.y + dy * x, z: o.z + dz * x }, true); m.p.k.setAngvel({ x: u.x - dx * y, y: u.y - dy * y, z: u.z - dz * y }, true); }
  }
  /** Un corpo che si irrigidisce si muove tutto d'un pezzo: si calcola il moto rigido con la stessa quantità di moto e lo stesso momento angolare,
   *  e ogni segmento ci viene portato. In volo poco (le braccia arrivano in posizione), a terra quasi del tutto: scivola e ruota senza ondeggiare. */
  const In = new THREE.Matrix3(), cmR = V(), vR = V(), LR = V(), wR = V();
  function compatta(R, h) {
    const g = 1 - Math.exp(-h * (R.ferma ? 95 : R.toccato ? 26 : 9)); let M = 0; cmR.set(0, 0, 0); vR.set(0, 0, 0); LR.set(0, 0, 0); const C = Object.values(R.corpi);
    for (const s of C) { const m = s.k.mass(), t = s.k.worldCom(), l = s.k.linvel(); s.m = m; s.t = t; s.l = l; M += m; cmR.addScaledVector(t, m); vR.addScaledVector(l, m); } cmR.divideScalar(M); vR.divideScalar(M);
    let xx = 0, yy = 0, zz = 0, xy = 0, xz = 0, yz = 0; for (const s of C) { a.copy(s.t).sub(cmR); b.copy(s.l).sub(vR); const m = s.m, i = m * .006, o = s.k.angvel(); LR.addScaledVector(c.crossVectors(a, b), m); LR.x += o.x * i; LR.y += o.y * i; LR.z += o.z * i;
      xx += m * (a.y * a.y + a.z * a.z) + i; yy += m * (a.x * a.x + a.z * a.z) + i; zz += m * (a.x * a.x + a.y * a.y) + i; xy -= m * a.x * a.y; xz -= m * a.x * a.z; yz -= m * a.y * a.z; }
    wR.copy(LR).applyMatrix3(In.set(xx, xy, xz, xy, yy, yz, xz, yz, zz).invert());
    for (const s of C) { a.copy(s.t).sub(cmR); c.crossVectors(wR, a).add(vR); const o = s.k.angvel(), l = s.l; s.k.setLinvel({ x: l.x + (c.x - l.x) * g, y: l.y + (c.y - l.y) * g, z: l.z + (c.z - l.z) * g }, true); s.k.setAngvel({ x: o.x + (wR.x - o.x) * g, y: o.y + (wR.y - o.y) * g, z: o.z + (wR.z - o.z) * g }, true); }
  }
  /** Prima del passo fisico: il tono muscolare, poi i legamenti che fermano le articolazioni oltre il loro cono. */
  function prima(h = 1 / 60) {
    for (const R of vive) if (!R.su) muscoli(R, h);
    for (const R of vive) if (!R.su && !R.ferma) for (const g of R.giunti) { const r = g.p.k.rotation(), s = g.f.k.rotation(); a.copy(g.centro).applyQuaternion(q.set(r.x, r.y, r.z, r.w)); b.copy(g.dir).applyQuaternion(w.set(s.x, s.y, s.z, s.w)); const e = a.angleTo(b) - g.lim; if (e <= 0) continue;
      c.crossVectors(b, a); if (c.lengthSq() < 1e-6) continue; c.normalize(); const o = g.f.k.angvel(), u = g.p.k.angvel(), rel = (o.x - u.x) * c.x + (o.y - u.y) * c.y + (o.z - u.z) * c.z, d = Math.min(14, e * 12) - rel; if (d <= 0) continue; const x = d * .8, y = d * .12;
      g.f.k.setAngvel({ x: o.x + c.x * x, y: o.y + c.y * x, z: o.z + c.z * x }, true); g.p.k.setAngvel({ x: u.x - c.x * y, y: u.y - c.y * y, z: u.z - c.z * y }, true); }
    for (const R of vive) if (!R.su) compatta(R, h);
  }
  /** Dopo il passo fisico. */
  function dopo(dt) {
    for (const R of vive) { if (R.su) continue; R.t += dt; let v2 = 0; const B = R.corpi.busto, l0 = R.vb || 0;
      for (const n in R.corpi) { const s = R.corpi[n], t = s.k.translation(), r = s.k.rotation(), l = s.k.linvel(); s.p0.copy(s.p1); s.q0.copy(s.q1); s.p1.set(t.x, t.y, t.z); s.q1.set(r.x, r.y, r.z, r.w); v2 = Math.max(v2, l.x * l.x + l.y * l.y + l.z * l.z);
        const g = suolo(t.x, t.z, t.y) + .03; if (t.y < g - .12) { s.k.setTranslation({ x: t.x, y: g + .03, z: t.z }, true); s.k.setLinvel({ x: l.x * .5, y: Math.max(0, l.y), z: l.z * .5 }, true); s.p1.y = g + .03; } }   // mai sotto terra
      R.basso = B.p1.y - suolo(B.p1.x, B.p1.z, B.p1.y) < .55; const l = B.k.linvel(), v = Math.hypot(l.x, l.y, l.z), colpo = Math.hypot(l.x - (R.lx || l.x), l.y - (R.ly || l.y), l.z - (R.lz || l.z)); R.lx = l.x; R.ly = l.y; R.lz = l.z; R.vb = v; R.v = v; if (colpo > 1.6 && R.t > .05) { R.toccato = true; botta(B.p1, colpo); }
      R.quieto = v2 < .2 ? R.quieto + dt : Math.max(0, R.quieto - dt * .5); if (R.quieto > (R.sella ? .1 : .2) || R.t > (R.sella ? 3.5 : 9)) { R.terra += dt; R.toccato = true; } if (R.terra > R.resta) alza(R); }
  }
  function via(R) { for (const n in R.corpi) world.removeRigidBody(R.corpi[n].k); R.corpi = {}; }
  function alza(R) { // si toglie dalla fisica e si prepara a rialzarsi
    scrivi(R, 1); const M = R.M, p = R.corpi.bacino.p1, B = R.corpi.busto, s = R.fronte.clone().applyQuaternion(B.q1), t = B.dir.clone().applyQuaternion(B.q1); R.prono = s.y < 0; if (t.y < .6) R.yaw = R.prono ? Math.atan2(t.x, t.z) : Math.atan2(-t.x, -t.z);   // a pancia sotto guarda verso la testa, di schiena verso i piedi
    const mondi = OSSA.map(([n]) => M.bones[n].getWorldQuaternion(Q())), pp = mondo(M, 'pelvis'); { // vicino a un muro ci si tira su staccandosene: braccia e gambe non devono finirci dentro
      let sx = 0, sz = 0; if (corsa) for (let i = 0; i < 12; i++) { const g = i * Math.PI / 6, l = corsa({ x: p.x, y: suolo(p.x, p.z, p.y), z: p.z }, Math.sin(g), Math.cos(g), .55, .5); if (l < .55) { sx -= Math.sin(g) * (.55 - l) * .5; sz -= Math.cos(g) * (.55 - l) * .5; } } R.sposta = V(cl(sx, -.6, .6), 0, cl(sz, -.6, .6)); R.gia = 0; }
    M.G.position.set(p.x, suolo(p.x, p.z, p.y), p.z); M.G.rotation.set(0, R.yaw, 0); M.root.position.copy(R.sella ? V() : R.radice0); M.G.updateMatrixWorld(true);
    M.bones.pelvis.position.copy(M.bones.pelvis.parent.worldToLocal(pp)); OSSA.forEach(([n], i) => ruota(M.bones[n], mondi[i])); R.posa = OSSA.map(([n]) => M.bones[n].quaternion.clone()); R.anca1 = M.bones.pelvis.position.clone(); R.su = 1e-3; via(R);
  }
  const ruota = (o, W) => { o.parent.updateWorldMatrix(true, false); o.parent.getWorldQuaternion(q); o.quaternion.copy(q.invert()).multiply(W); o.updateMatrixWorld(true); };
  function scrivi(R, al) {
    const M = R.M, C = R.corpi, P = V().lerpVectors(C.bacino.p0, C.bacino.p1, al), W = {}; for (const n in C) W[n] = Q().slerpQuaternions(C[n].q0, C[n].q1, al);
    M.G.rotation.set(0, R.yaw, 0); M.G.position.set(P.x, P.y - .9, P.z); M.G.updateMatrixWorld(true); const o = M.bones.pelvis; o.position.copy(o.parent.worldToLocal(a.copy(R.anca).applyQuaternion(W.bacino).add(P)));
    for (const [n, s, s2] of OSSA) { w.copy(W[s]); if (s2) w.slerp(W[s2], .5); ruota(M.bones[n], w.multiply(R.qo.get(n))); }
  }
  /** Una posa di passaggio costruita da quella in piedi: rotazioni attorno all'asse delle spalle (rad, positivo = in avanti), dal bacino alle estremità; giu e avanti in metri. */
  function chiave(M, K, d, base) {
    const X = V(1, 0, 0).applyQuaternion(M.G.quaternion), F = V(0, 0, 1).applyQuaternion(M.G.quaternion), an = M.bones.pelvis, q0 = OSSA2.map(n => M.bones[n]?.quaternion.clone());
    an.position.copy(an.parent.worldToLocal(mondo(M, 'pelvis').addScaledVector(UP, -K.giu).addScaledVector(F, K.avanti || 0))); an.updateMatrixWorld(true);
    for (const n of OSSA2) { const o = M.bones[n], x = K[n.split('_')[0]]; if (!o || !x || n === 'spine_01' || n === 'spine_03') continue; o.parent.getWorldQuaternion(q).invert(); b.copy(X).applyQuaternion(q); o.quaternion.premultiply(w.setFromAxisAngle(b, x + (n.endsWith('_l') ? d : n.endsWith('_r') ? -d : 0) * (/^(calf|foot)/.test(n) ? -1 : 1))); o.updateMatrixWorld(true); }
    const r = { anca: an.position.clone(), q: OSSA2.map(n => M.bones[n]?.quaternion.clone()) }; OSSA2.forEach((n, i) => q0[i] && M.bones[n].quaternion.copy(q0[i])); an.position.copy(base); M.G.updateMatrixWorld(true); return r;
  }
  /** A ogni fotogramma, prima di disegnare. al: frazione fra gli ultimi due passi. */
  function disegna(al, dt, tempo) {
    for (let i = vive.length - 1; i >= 0; i--) { const R = vive[i], M = R.M; if (!R.su) { scrivi(R, al); continue; }
      // si rialza come fa una persona: prima carponi (o seduto, se era di schiena), poi accovacciato con le mani avanti, poi in piedi
      R.su += dt / (R.sella ? 1.2 : 2.6); const k = Math.min(1, R.su), dolce = (x, a, b) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }; if (!R.chiavi) for (let j = 0; j < 40; j++) M.animate(0, 0, false, .05, tempo);   // le pose si costruiscono da fermi, non da metà passo
      M.animate(0, 0, false, dt, tempo); const an = M.bones.pelvis, base = M.anca || R.ossa0.get(an)[1]; an.position.copy(base); M.G.updateMatrixWorld(true);
      R.chiavi ||= [R.prono ? CARPONI : SEDUTO, ACCOVACCIATO].map(K => chiave(M, K, R.lato * .09, base));
      { const e = dolce(k, 0, .5); M.G.position.addScaledVector(R.sposta, e - R.gia); R.gia = e; M.G.position.y = suolo(M.G.position.x, M.G.position.z, M.G.position.y); M.G.updateMatrixWorld(true); }
      const [K1, K2] = R.chiavi, e1 = dolce(k, 0, .40), e2 = dolce(k, .36, .68), e3 = dolce(k, .64, 1);
      an.position.copy(a.copy(R.anca1).lerp(K1.anca, e1).lerp(K2.anca, e2).lerp(base, e3)); OSSA2.forEach((n, j) => { const o = M.bones[n]; if (!o) return; const i = OSSA.findIndex(x => x[0] === n); w.copy(i < 0 ? K1.q[j] : R.posa[i]).slerp(K1.q[j], e1).slerp(K2.q[j], e2).slerp(o.quaternion, e3); o.quaternion.copy(w); });
      // niente sotto terra e niente a mezz'aria: il punto più basso fra piedi, ginocchia, mani e bacino poggia sul suolo che ha sotto; in piedi ci pensa già il passo
      M.G.updateMatrixWorld(true); let su = -9; for (const [n, r] of APPOGGI) { const p = n.startsWith('punta'), o = M.bones[p ? 'ball_' + n.at(-1) : n]; if (!o) continue; o.getWorldPosition(a); if (p) a.multiplyScalar(1.45).addScaledVector(mondo(M, 'foot_' + n.at(-1)), -.45); su = Math.max(su, suolo(a.x, a.z, M.G.position.y + .3) + (n.startsWith('foot') ? (M.alt || .08) : r) - a.y); }
      an.position.copy(an.parent.worldToLocal(mondo(M, 'pelvis').addScaledVector(UP, su > 0 ? su : su * dolce(k, .05, .3) * (1 - e3)))); R.affonda = su;
      if (k >= 1) { vive.splice(i, 1); an.position.copy(base); const p = M.G.position; if (!R.sella) R.casa.attach(M.G); R.finita = true; R.fine?.(p.x, p.y, p.z, R.yaw); } }
  }
  /** Rimette la persona com'era prima del lancio (in sella, o in piedi). */
  function rimetti(R) { const i = vive.indexOf(R); if (i >= 0) vive.splice(i, 1); via(R); const M = R.M; for (const [o, [r, p]] of R.ossa0) { o.quaternion.copy(r); o.position.copy(p); } M.root.position.copy(R.radice0); R.casa.add(M.G); M.G.position.copy(R.G0.p); M.G.quaternion.copy(R.G0.q); M.G.updateMatrixWorld(true); }
  return { vive, lancia, prima, dopo, disegna, rimetti, centro: R => R.su ? V().copy(R.M.G.position).add(V(0, .5, 0)) : R.corpi.bacino.p1 };
}
