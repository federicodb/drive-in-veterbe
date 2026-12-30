// Chi è caduto torna al suo mezzo: ci cammina, si china, lo rialza con le mani e risale. Niente scivolate: i passi girano con i metri percorsi, i piedi in appoggio restano dove sono.
import * as THREE from 'three';
import { arto } from './people.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), cl = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const dolce = (x, a = 0, b = 1) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const _q = new THREE.Quaternion(), _w = new THREE.Quaternion(), _v = V();
const dove = (M, n) => M.bones[n].getWorldPosition(V());
/** Nel riferimento del mezzo: dove stanno bacino, mani e piedi di chi è in sella. Da misurare prima di lasciarla. */
export function sellaDi(M, casa) { casa.updateWorldMatrix(true, false); const r = {}; for (const n of ['pelvis', 'hand_l', 'hand_r', 'foot_l', 'foot_r']) r[n] = casa.worldToLocal(dove(M, n)); return r; }

const gira = (o, asse, a) => { o.parent.getWorldQuaternion(_q); _w.copy(_q).invert().multiply(new THREE.Quaternion().setFromAxisAngle(asse, a)).multiply(_q); o.quaternion.premultiply(_w); o.updateMatrixWorld(true); };
function gambe(M, meta, F) { for (const s of ['l', 'r']) { const f = M.bones['foot_' + s], q = f.getWorldQuaternion(new THREE.Quaternion()), k = s === 'l' ? 1 : -1; arto(M.bones['thigh_' + s], M.bones['calf_' + s], f, meta[s], V(F.x, .3, F.z).addScaledVector(V(F.z, 0, -F.x), k * .2)); f.parent.getWorldQuaternion(_q); f.quaternion.copy(_q.invert().multiply(q)); f.updateMatrixWorld(true); } }
function mano(M, s, meta, k) { if (k < .01) return; const m = dove(M, 'hand_' + s).lerp(meta, k), g = M.G.quaternion; arto(M.bones['upperarm_' + s], M.bones['lowerarm_' + s], M.bones['hand_' + s], m, V((s === 'l' ? 1 : -1) * .6, -.7, -.35).applyQuaternion(g)); }

/** R: la persona già in piedi (R.M, R.casa, R.G0, R.ossa0, R.radice0, R.sedile). modo: 'cavallo' (si scavalca), 'pedana' (si sale), 'tavola' (niente manubrio). */
export function creaRientro(R, { suolo, modo = 'cavallo', lato, corsa = (a, x, z, L) => L }) {
  const M = R.M, B = M.bones; let l = lato, vicino, lontano, scelto = false, giro = 1, fermo = 0; const lati = () => { vicino = l > 0 ? 'l' : 'r'; lontano = l > 0 ? 'r' : 'l'; }; lati(); const PV = M.dati?.passo?.vel || 1.4, CV = M.dati?.corsa?.vel || 4.2, SV = 2.3, andatura = SV, come = u => u <= SV ? Math.min(u, PV) : PV + (u - SV) / Math.max(.5, CV - SV) * (CV - PV);   // passo svelto = passo con cadenza più alta, corsa = corsa: a metà strada i piedi pattinano
   let stato = 'va', v = 0, fase = 0, t = 0, giu = 0, tot = 0, S = null;
  /** muove la persona verso un punto e le fa fare i passi che servono */
  function cammina(X, Z, verso, dt, vmax) {
    const p = M.G.position, dx = X - p.x, dz = Z - p.z, d = Math.hypot(dx, dz), mira = d > .35 && verso !== null && d < .6 || d > .6 || verso === null ? Math.atan2(dx, dz) : verso;
    let punta = mira; if (d > .3) { // la via è libera? se no si prova a girare attorno, restando dalla parte già scelta
      const L = Math.min(d, 1.15), va = g => corsa(p, Math.sin(g), Math.cos(g), L) > L - .05; if (!va(mira)) { let ok = false; for (const g of [.45, .9, 1.35, 1.8, 2.3]) { for (const s of [giro, -giro]) if (va(mira + g * s)) { punta = mira + g * s; giro = s; ok = true; break; } if (ok) break; } } }
    let a = wrap((d < .06 && verso !== null ? verso : punta) - R.yaw); const gy = cl(a, -8 * dt, 8 * dt) * (1 - Math.exp(-dt * 60)); R.yaw += gy; a -= gy;
    const vuole = d < .03 ? 0 : Math.min(d < .6 ? 1.5 : vmax, Math.sqrt(6 * d) + .15) * (d > .6 ? Math.max(0, Math.cos(cl(a, -1.57, 1.57))) : 1); v += cl(vuole - v, -14 * dt, 8 * dt);
    let passo = Math.min(d, v * dt); if (d > 1e-4) { const k = d > .6 ? 1 : 0, ux = k ? Math.sin(R.yaw) : dx / d, uz = k ? Math.cos(R.yaw) : dz / d; const puo = Math.min(passo, corsa(p, ux, uz, passo + .02)); fermo = puo < passo * .3 && d > .3 ? fermo + dt : Math.max(0, fermo - dt); if (puo < passo * .3) v *= .8; passo = puo; p.x += ux * passo; p.z += uz * passo; }   // mai dentro un muro
    p.y += (suolo(p.x, p.z, p.y) - p.y) * (1 - Math.exp(-dt * 18)); const piedi = passo + Math.abs(gy) * .22, vp = piedi / Math.max(dt, 1e-4); fase += piedi / M.falcata(Math.max(come(vp), .35)) * 6.28318; M.G.rotation.set(0, R.yaw, 0); M.animate(come(vp), fase, false, dt, tot); M.G.updateMatrixWorld(true); return d;
  }
  return {
    get stato() { return stato; },
    /** il mezzo può cominciare a rialzarsi: ci sono sopra le mani */
    get tiene() { return stato === 'alza'; },
    /** G: il mezzo messo in scena; Y: suo orientamento sul piano; dritto: è di nuovo in piedi. Torna true quando la persona è in sella. */
    passo(G, Y, dritto, dt) {
      if (dt <= 0) return false; tot += dt; t += dt; R.casa.updateWorldMatrix(true, false); const f = V(Math.sin(Y), 0, Math.cos(Y)), x = V(f.z, 0, -f.x), o = G.position, p = M.G.position, sed = R.sedile, W = n => R.casa.localToWorld(sed[n].clone());
      if (!scelto) { scelto = true; const c = V(o.x, suolo(o.x, o.z, o.y), o.z), spazio = s => corsa(c, x.x * s, x.z * s, 1.5); if (spazio(l) < 1.3 && spazio(-l) > spazio(l) + .15) { l = -l; lati(); } }   // se da quella parte c'è un muro si rialza dall'altra
      const seduta = W('pelvis'); if (modo === 'tavola') seduta.copy(R.casa.localToWorld(V(sed.pelvis.x, .1, sed.pelvis.z))); else seduta.copy(R.casa.localToWorld(sed.pelvis.clone().add(V(l * .08, -.10, -.12)))); const presa = modo === 'tavola' ? seduta : W('hand_' + vicino);
      const lat = q => (_v.copy(q).sub(o).dot(x)) * l, lon = q => _v.copy(q).sub(o).dot(f), D = Math.max(.42, lat(presa) + .36), avanti = modo === 'tavola' ? lon(seduta) : lon(presa) * .55 + lon(seduta) * .45, meta = o.clone().addScaledVector(x, l * D).addScaledVector(f, avanti), alMezzo = Math.atan2(-l * x.x, -l * x.z);
      if (stato === 'va') {
        let X = meta.x, Z = meta.z, verso = alMezzo; const la = lat(p), lo = lon(p); if (la < D - .45 && Math.hypot(la, lo) < 30 && Math.abs(lo - avanti) > .1 || la < .3) { const k = lo >= 0 ? 1.75 : -1.75, g = o.clone().addScaledVector(x, l * (D + .25)).addScaledVector(f, k); if (_v.copy(g).sub(p).setY(0).length() > .5) { X = g.x; Z = g.z; verso = null; } }   // non si passa attraverso il mezzo: gli si gira attorno
        const lontana = Math.hypot(meta.x - p.x, meta.z - p.z), d = cammina(X, Z, verso, dt, lontana > 5 ? Math.max(4, CV) : andatura); if (fermo > .9 || tot > 7) return true;   // chiuso da ogni lato: riparte dal mezzo
        if (verso !== null && d < .06 && Math.abs(wrap(alMezzo - R.yaw)) < .12 ) { stato = 'china'; t = 0; } return false;
      }
      if (stato !== 'sale') {
        cammina(meta.x, meta.z, alMezzo, dt, 1); const k = dolce(t, 0, .22); if (stato === 'china' && t > .22) { stato = 'alza'; t = 0; } if (stato === 'alza' && dritto) { stato = 'sale'; t = 0; }
        giu += ((stato === 'china' ? k : 1) - giu) * (1 - Math.exp(-dt * 22)); const h = Math.min(presa.y, seduta.y) - p.y, F = V(Math.sin(R.yaw), 0, Math.cos(R.yaw)), destra = V(F.z, 0, -F.x), piedi = { l: dove(M, 'foot_l'), r: dove(M, 'foot_r') }, chino = giu * cl((1.02 - h) * 1.05, 0, .95), cala = giu * cl((.95 - h) * .62, 0, .5);
        B.pelvis.position.copy(B.pelvis.parent.worldToLocal(dove(M, 'pelvis').addScaledVector(UP, -cala).addScaledVector(F, -.22 * chino))); B.pelvis.updateMatrixWorld(true); gira(B.pelvis, destra, chino * .35); gira(B.spine_01, destra, chino * .35); gira(B.spine_03, destra, chino * .35); gira(B.neck_01, destra, -chino * .3);
        gambe(M, piedi, F); mano(M, vicino, presa, giu); if (modo !== 'tavola') mano(M, lontano, seduta, giu); if (stato !== 'sale') return false;
        S = { q: Object.values(B).map(b => [b, b.quaternion.clone(), b.position.clone()]), p: p.clone(), g: M.G.quaternion.clone(), r: M.root.position.clone(), l: dove(M, 'foot_l'), d: dove(M, 'foot_r'), m: { l: dove(M, 'hand_l'), r: dove(M, 'hand_r') } }; return false;
      }
      // in sella: il piede vicino fa da perno, l'altra gamba passa sopra la coda, poi ci si siede
      const T = modo === 'cavallo' ? .95 : .6, k = Math.min(1, t / T), e = dolce(k, .12, .92), casaQ = R.casa.getWorldQuaternion(new THREE.Quaternion()); M.G.position.copy(S.p).lerp(R.casa.localToWorld(R.G0.p.clone()), e); M.G.quaternion.copy(S.g).slerp(casaQ.multiply(R.G0.q), dolce(k, .05, .7)); M.root.position.copy(S.r).lerp(R.radice0, e);
      for (const [b, q, c] of S.q) { const z = R.ossa0.get(b); if (z) { b.quaternion.copy(q).slerp(z[0], e); b.position.copy(c).lerp(z[1], e); } } M.G.updateMatrixWorld(true); const bac = S.p.clone().setY(0).lerp(seduta.clone().setY(0), e), terra = suolo(p.x, p.z, p.y) + (M.alt || .08), alto = modo === 'cavallo' ? .09 : .02;
      const inizio = S.bac ||= S.q.find(([b]) => b === B.pelvis) && S.p.clone().setY(S.l.y + .84), fine = W('pelvis'), dolceB = inizio.clone().lerp(fine, e).addScaledVector(UP, Math.sin(k * Math.PI) * alto), cor = dolce(k, 0, .2) * (1 - dolce(k, .9, 1)); B.pelvis.position.copy(B.pelvis.parent.worldToLocal(dove(M, 'pelvis').lerp(dolceB, cor))); B.pelvis.updateMatrixWorld(true);
      const da = { l: S.l, r: S.d }, perno = o.clone().addScaledVector(x, l * (modo === 'cavallo' ? .34 : .24)).addScaledVector(f, lon(fine) + .04).setY(terra), F = V(0, 0, 1).applyQuaternion(M.G.quaternion).setY(0).normalize(), piedi = {};
      { const a = dolce(k, 0, .22), c = dolce(k, .74, .98); piedi[vicino] = da[vicino].clone().lerp(perno, a).addScaledVector(UP, Math.sin(a * Math.PI) * .07).lerp(W('foot_' + vicino), c); }
      { const c = dolce(k, .2, .82), A = da[lontano], Z = W('foot_' + lontano), C = modo === 'cavallo' ? fine.clone().addScaledVector(f, -.55).addScaledVector(UP, .16) : A.clone().lerp(Z, .5).addScaledVector(UP, .12), c1 = C.multiplyScalar(2).addScaledVector(A, -.5).addScaledVector(Z, -.5); piedi[lontano] = A.clone().multiplyScalar((1 - c) * (1 - c)).addScaledVector(c1, 2 * c * (1 - c)).addScaledVector(Z, c * c); }
      gambe(M, piedi, F); if (modo !== 'tavola') for (const s of ['l', 'r']) mano(M, s, S.m[s].clone().lerp(W('hand_' + s), s === vicino ? dolce(k, 0, .15) : dolce(k, .3, .75)), 1); return k >= 1;
    }
  };
}
