// Auto autonome delle missioni: chi scappa e chi va scortato. Guidano con la stessa testa di Zoro (corsia libera scelta in anticipo, niente muri, pali o contatti) ma con numeri da auto vere.
import * as THREE from 'three';
import { creaZoro } from './zoro.js'; import { corpoAuto, misure } from './mezzi.js'; import { MEZZI } from './catalogo.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
const FUGA = { VMAX: 34, LATO: 15, FRENA: 13, SPINTA: 7, MIN: 5.5 }, CORTEO = { VMAX: 14, LATO: 6, FRENA: 8, SPINTA: 3.5, MIN: 4 };
const CACCIA = [null, { VMAX: 24, LATO: 14, FRENA: 13, SPINTA: 7, MIN: 6, lungo: 130 }, { VMAX: 33, LATO: 18, FRENA: 15, SPINTA: 9, MIN: 6.5, lungo: 130 }, { VMAX: 46, LATO: 24, FRENA: 18, SPINTA: 13, MIN: 7, lungo: 170 }], PATTUGLIE = [null, ['plauto'], ['psauto', 'ccfuori'], ['pscoupe', 'ccberlina', 'plsport']];

export function creaAttori({ city, H, nav, traffico, fleet, stili, ingombro, scene, world, RAPIER, luoghi, massimo }) {
  // riserva: mezzi di pattuglia già costruiti, pronti a tornare in strada
  const lista = [], volanti = [], riserva = {}; let nasce = 0; let scena = null, via = false, da = null;
  function togli(a) { a.z.ferma(); scene.remove(a.G); world.removeRigidBody(a.b); if (a.scorta) { (riserva[a.id] ||= []).push(a.m); return; } a.G.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); for (const m of a.m.mats) m.dispose(); }
  function vuota() { while (lista.length) togli(lista.pop()); scena = null; via = false; }
  /** Una rotta che comincia dove si trova l'auto: la meta fissata, o un luogo lontano a caso. */
  function rotta(a, yaw) { if (a.meta) return nav.calcola('auto', a.p.x, a.p.z, a.meta.x, a.meta.z, yaw); for (let k = 0; k < 30; k++) { const L = luoghi(), l = L[Math.random() * L.length | 0], d = Math.hypot(l.x - a.p.x, l.z - a.p.z); if (d < 1700 || d > 3600) continue; const R = nav.calcola('auto', a.p.x, a.p.z, l.x, l.z, yaw); if (R && R.L > 1500) return R; } return null; }
  function nuovo(id, colore, x, z, yaw, R, d, meta, numeri) {
    const mz = MEZZI[id], m = numeri.lungo && riserva[id]?.pop() || corpoAuto(id, { ...mz, colore: colore ?? mz.colore }), S = misure(mz.corpo), a = { id, scorta: !!numeri.lungo, m, S, G: m.G, p: { x, y: H(x, z), z }, q: { x, y: H(x, z), z, yaw }, meta, rot: 0, e: null, arrivato: false, hw: S.W / 2, hl: S.L / 2 };
    a.z = creaZoro({ city, nav, traffico, fleet, stili, luoghi, ingombro, attore: a, ...numeri }); m.wheels.forEach((w, i) => { w.position.set((i % 2 ? 1 : -1) * S.track, S.R - .57, i < 2 ? S.wf : S.wr); m.G.add(w); }); scene.add(m.G);
    a.b = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, a.p.y + .75, z)); world.createCollider(RAPIER.ColliderDesc.cuboid(a.hw - .06, .5, a.hl - .06).setFriction(.3), a.b);
    if (!a.z.parti(a.p, yaw, 0, { R, d })) { togli(a); return null; } a.R = { R, d }; a.yaw = yaw; posa(a, 0, 0, 0); (numeri.lungo ? volanti : lista).push(a); return a;
  }
  function posa(a, sale, pende, st) { a.G.position.set(a.p.x, a.p.y + .57, a.p.z); a.G.rotation.set(-sale, a.yaw, pende, 'YXZ'); a.m.wheels.forEach((w, i) => { w.rotation.y = i < 2 ? st : 0; w.children[0].rotation.x = a.rot; }); }
  function muovi(a, dt, st) {
    const e = a.z.passo(dt, a.p, 0, st, a.S.wf - a.S.wr); if (e.fine) return false; a.p.x += e.vx * dt; a.p.z += e.vz * dt; a.p.y = e.y; a.yaw = e.yaw; a.vx = e.vx; a.vz = e.vz; a.rot += e.v * dt / a.S.R; a.e = e; posa(a, e.sale, e.pende, e.sterzo);
    a.b.setNextKinematicTranslation({ x: a.p.x, y: a.p.y + .75, z: a.p.z }); a.b.setNextKinematicRotation({ x: 0, y: Math.sin(a.yaw / 2), z: 0, w: Math.cos(a.yaw / 2) }); return true;
  }
  /** Una pattuglia arriva da una via vera, fuori vista, fra 140 e 280 metri. */
  function chiama(l, p) {
    for (let k = 0, rotte = 0; k < 8 && !rotte; k++) { const g = Math.random() * 6.283, d = 140 + Math.random() * 140, r = city.nearRoad(p.x + Math.sin(g) * d, p.z + Math.cos(g) * d, q => q.car && q.w >= 4 && !(q.ponte >= 0) && !q.tunnel && !q.galleria); if (!r || r.d > 40 || traffico.inVista(r.x, r.z) || city.solidAt(r.x, r.z) || traffico.auto.some(c => c.via && Math.hypot(c.v.x - r.x, c.v.z - r.z) < 9)) continue;
      rotte++; const R = nav.calcola('auto', r.x, r.z, p.x, p.z); if (!R || R.L > 750 || R.L < 60) continue; const q = nav.libero(R, .5), w = nav.punto(R, 4), u = nav.punto(R, .5), a = nuovo(PATTUGLIE[l][volanti.length % PATTUGLIE[l].length], null, q[0], q[1], Math.atan2(w[0] - u[0], w[1] - u[1]), R, 0, null, CACCIA[l]); if (a) { a.rifai = 1.5; a.livello = l; return a; } } return null;
  }
  return {
    /** Al primo fatto grave si costruisce una pattuglia per volta, prima che serva: così nessuna comparsa ferma il gioco. Torna il modello nuovo, o null. */
    appronta(l) { for (const id of PATTUGLIE[l] || []) if (!riserva[id]?.length && !volanti.some(a => a.id === id)) { const m = corpoAuto(id, MEZZI[id]); (riserva[id] ||= []).push(m); return m; } return null; },
    volanti, congeda() { while (volanti.length) togli(volanti.pop()); },
    /** Le pattuglie: livello 0 = se ne vanno quando nessuno le vede. p: chi gioca, v: la sua velocità. Torna { d, vista } della più vicina. */
    caccia(dt, livello, p, v) {
      nasce -= dt; const quante = livello ? Math.min(massimo, [0, 1, 2, 3][livello]) : 0; if (livello && nasce <= 0 && volanti.length < quante) nasce = chiama(livello, p) ? 3 : .2;
      let d = 1e9, vista = false, rifatto = false; for (let i = volanti.length - 1; i >= 0; i--) {
        const a = volanti[i], m = Math.hypot(a.p.x - p.x, a.p.z - p.z), si = traffico.inVista(a.p.x, a.p.z); if (!si && (m > 420 || !livello && m > 50 || livello > a.livello && m > 70)) { togli(a); volanti.splice(i, 1); continue; } if (m < d) d = m; if (m < 160 && si) vista = true;
        a.m.lampi?.(a.t = (a.t || i * .3) + dt, livello > 0, 0); if (livello && m < 11 && v < 1.5) { a.vx = a.vz = 0; a.sosta = true; continue; }      // affiancato e fermo: aspetta, non sperona
        if ((a.rifai -= dt) <= 0 && !rifatto || a.sosta) { a.sosta = false; rifatto = true; a.rifai = .5 + Math.random() * .3; let R = null; if (livello && (a.z.resta < 30 + a.z.st.v * 1.3 || !a.fin || Math.hypot(a.fin.x - p.x, a.fin.z - p.z) > (m < 60 ? 14 : 45))) a.fin = { x: p.x, z: p.z }, R = nav.calcola('auto', a.p.x, a.p.z, p.x, p.z, a.yaw); else if (a.z.resta < 60) R = rotta(a, a.yaw); if (R && R.L > 14 && a.z.parti(a.p, a.yaw, a.z.st.v, { R, d: 0 })) a.R = { R, d: 0 }; }
        a.z.st.limite = livello ? m < 30 ? Math.max(5, Math.min(1e3, v + 5)) : 1e3 : 11; if (!muovi(a, dt, a.R)) { a.vx = a.vz = 0; a.rifai = Math.min(a.rifai, .3); }
      } return { d, vista };
    },
    vuota, lista,
    /** s: { tipo: 'fuga' | 'corteo', mezzi: [[id, colore]], meta, avanti } · p, yaw: chi gioca, già al punto di partenza */
    monta(s, p, yaw) {
      vuota(); scena = s; da = { x: p.x, z: p.z }; const m0 = s.meta, R = m0 ? nav.calcola('auto', p.x, p.z, m0.x, m0.z, yaw) : rotta({ p }, yaw); if (!R) return; const N = Math.min(massimo, s.mezzi.length);
      for (let i = 0; i < N; i++) { const d = Math.min(R.L * .3, s.avanti + (N - 1 - i) * 13), q = nav.libero(R, d), u = nav.punto(R, d), w = nav.punto(R, d + 2); traffico.auto.forEach(c => { if (c.via && Math.hypot(c.v.x - q[0], c.v.z - q[1]) < 9) traffico.togli(c); }); nuovo(...s.mezzi[i], q[0], q[1], Math.atan2(w[0] - u[0], w[1] - u[1]), R, d, m0, s.tipo === 'fuga' ? FUGA : CORTEO); }
    },
    passo(dt) {
      if (!scena || !via) return; for (const a of lista) {
        if (a.arrivato) { a.vx = a.vz = 0; continue; } if (!muovi(a, dt, a.R)) { if (a.meta && Math.hypot(a.p.x - a.meta.x, a.p.z - a.meta.z) < 40) { a.arrivato = true; continue; } const R = rotta(a, a.yaw); if (R && a.z.parti(a.p, a.yaw, a.z.st.v, { R, d: 0 })) a.R = { R, d: 0 }; else a.arrivato = !!a.meta; continue; }
      }
    },
    disegna(c, buio) { for (const a of [...lista, ...volanti]) { const d = Math.hypot(a.p.x - c.x, a.p.z - c.z); a.G.visible = d < 260; if (a.G.visible) a.m.setDetail(d < 40); a.m.lamp.emissiveIntensity = buio * 2; a.m.tail.emissiveIntensity = .4 + buio * .5; } },
    ost: () => [...lista, ...volanti].map(a => ({ x: a.p.x, y: a.p.y, z: a.p.z, yaw: a.yaw, vx: a.vx || 0, vz: a.vz || 0, hw: a.hw, hl: a.hl, att: a })),
    /** Dove sono rispetto a chi gioca, e quanto devono correre: chi scappa rallenta se resta solo, il corteo aspetta. */
    guida(p) {
      if (!scena || !lista.length) return null; if (!via && Math.hypot(p.x - da.x, p.z - da.z) > 2) via = true; let d = 1e9; for (const a of lista) d = Math.min(d, Math.hypot(a.p.x - p.x, a.p.z - p.z)); const a = lista.at(-1);
      for (const q of lista) q.z.st.limite = scena.tipo === 'fuga' ? (scena.svelta || 27) - 12 * cl((d - 45) / 130, 0, 1) - 4 * cl((14 - d) / 10, 0, 1) : d > 60 ? 3.6 : d > 40 ? 8 : 13; return { d, x: a.p.x, y: a.p.y, z: a.p.z, arrivato: scena.tipo === 'fuga' ? a.arrivato : lista.some(q => q.arrivato) };
    }
  };
}
