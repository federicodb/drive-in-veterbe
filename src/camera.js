// Un solo proprietario della telecamera. I mezzi dicono dove sono e che cosa guardare; qui si decide la posa.
// Regola: ogni punto si raggiunge spostando una sfera a partire dal corpo del soggetto (che è libero per costruzione),
// quindi la telecamera non può mai trovarsi oltre un muro, un terreno o un cordolo. Mai un raggio singolo.
import * as THREE from 'three';

const cl = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), FERMO = { x: 0, y: 0, z: 0, w: 1 };
/** Inseguimento esatto di un bersaglio che si è mosso da b0 a b1 durante il fotogramma: il ritardo resta costante anche se i fotogrammi durano diversamente.
 *  Con lo smorzamento semplice, a 200 km/h un fotogramma da 33 ms in mezzo a quelli da 16 spostava la telecamera di quasi mezzo metro: era il tremolio. */
const segui = (a, b0, b1, k, dt) => { if (dt < 1e-5) return a; const l = (b1 - b0) / dt / k; return b1 - l + (a - b0 + l) * Math.exp(-k * dt); };
/** Molla a smorzamento critico (soluzione esatta): parte e si ferma con dolcezza, senza gradini di velocità. s[k] = posizione, s[w] = velocità. */
const molla = (s, k, w, meta, o, dt) => { const y = s[k] - meta, j = s[w] + o * y, e = Math.exp(-o * dt); s[k] = meta + (y + j * dt) * e; s[w] = (s[w] - j * o * dt) * e; return s[k]; };
const SUOLO = .4, ATTESA = .55;       // m sopra il suolo; s prima di riallungare il braccio

export function creaCamera({ cam, world, RAPIER, city, quota }) {
  const sfere = new Map(), sfera = r => { let s = sfere.get(r); if (!s) sfere.set(r, s = new RAPIER.Ball(r)); return s; };
  // si vedono attraverso: corpi mobili (auto, persone) e il confine invisibile
  // si vedono attraverso anche i sostegni sottili (pali, paletti, fusti giovani): passarci davanti è meno fastidioso di uno strappo in avanti
  const esile = c => { const t = c.shapeType(); if (t === RAPIER.ShapeType.Cuboid) { const h = c.halfExtents(); return Math.min(h.x, h.z) < .2 && Math.max(h.x, h.z) < .3; } return (t === RAPIER.ShapeType.Cylinder || t === RAPIER.ShapeType.Capsule) && c.radius() < .24; };
  const pieno = c => (!c.parent() || c.parent().isFixed()) && !city.velo?.has(c.handle) && !esile(c);
  const st = { id: null, yaw: 0, dist: 0, attesa: 0, alza: 0, scarta: 0, verso_: 0, morb: 0, dentro: 0, retro: 0, vAlza: 0, vDist: 0, stretto: 0, lat: 0, su: 0, vSu: 0, vy: 0, cp: V(), base: V(), taglio: true, tempo: 0 };
  const buona = { p: V(), q: new THREE.Quaternion(), ok: false };
  const G = { braccio: null, scarti: { nan: 0, muro: 0 }, get dentro() { return st.dentro; }, get yaw() { return st.yaw; }, get dist() { return st.dist; }, get alza() { return st.alza; }, get stato() { return st; }, urtato: null, opz: { distanza: 1, fov: 1 } };

  /** sposta la sfera da a verso b; torna la frazione percorribile */
  function corsa(a, b, r, ex) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz); if (L < 1e-4) return 1;
    const h = world.castShape(a, FERMO, { x: dx / L, y: dy / L, z: dz / L }, sfera(r), 0, L, true, undefined, undefined, undefined, ex, pieno);
    if (h) G.urtato = h.collider; return h ? cl(((h.time_of_impact ?? h.timeOfImpact ?? L) - .015) / L, 0, 1) : 1;
  }
  const libera = (a, b, r, ex, out) => { const k = corsa(a, b, r, ex); return out.copy(b).sub(a).multiplyScalar(k).add(a); };

  /** stacca: dopo un cambio di mezzo, uno spawn o un teletrasporto la posa nuova si prende di colpo */
  G.taglia = () => { st.taglio = true; };

  // un salto è un teletrasporto solo se nessun mezzo potrebbe farlo in quel fotogramma: a 250 all'ora 43 ms sono già tre metri
  function inizio(id, base, dt = 0) { const t = st.taglio || st.id !== id || base.distanceTo(st.base) > 3 + 140 * Math.min(dt, .12); st.id = id; st.base.copy(base); st.taglio = false; return t; }

  function fine(p, q, base, r, ex) {
    if (![p.x, p.y, p.z, q.x, q.y, q.z, q.w].every(Number.isFinite)) { G.scarti.nan++; if (buona.ok) { cam.position.copy(buona.p); cam.quaternion.copy(buona.q); } return; }
    cam.position.copy(p); cam.quaternion.copy(q); buona.p.copy(p); buona.q.copy(q); buona.ok = true; G.braccio = { a: base.clone(), b: p.clone(), r };
  }

  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), t1 = V(), t2 = V(), t3 = V(), perno = V(), mira = V();
  // solo ciò che scende sotto i piedi del soggetto conta come suo livello: su un ponte la strada di sotto non interessa
  const alza = (p, base, y0) => { const g = quota(p.x, p.z, Math.max(p.y, y0) + .3); return g + SUOLO; };

  /**
   * Esterna. o = { id, base: centro libero del corpo, alto: perno sopra la base, yaw o verso, svolta, giro (sguardo), el, lungo, corto, avanti, lato, r, ex, dt, interno, rapido }
   * corto: sotto questa lunghezza si passa per gradi alla vista interna (interno = punto nel mondo).
   */
  G.esterna = o => {
    const { base, dt, ex, r = .25 } = o, px = st.base.x, py = st.base.y, pz = st.base.z, nuovo = inizio(o.id, base, dt); st.tempo += dt;
    if (o.libera) st.yaw = o.verso;                                                       // a piedi l'angolo lo decide il giocatore
    else {
      st.retro = o.indietro ? st.retro + dt : 0; const v = o.verso + (st.retro > 1.1 ? Math.PI : 0) + (o.svolta || 0) * (st.retro > 1.1 ? 0 : 1);
      if (nuovo) st.yaw = o.verso; else { const d = wrap(v - st.yaw), g = wrap(v - (st.vY ?? v)), r = Math.abs(g) < .5 ? g : 0; st.yaw = wrap(segui(v - d, v - r, v, o.rapido, dt)); } st.vY = v;
    }
    if (nuovo) { st.cp.copy(base); st.alza = st.vAlza = st.vDist = st.su = st.vSu = st.vy = 0; st.dentro = 0; st.attesa = 0; t3.copy(base); }
    else { const k = o.segue || 22; st.cp.x = segui(st.cp.x, px, base.x, k, dt); st.cp.z = segui(st.cp.z, pz, base.z, k, dt); { st.py = st.cp.y; molla(st, 'py', 'vy', base.y, (o.segueY || 7) * 1.7, dt); st.cp.y = st.py; } }      // in verticale più calma: buche e giunti li prende il mezzo, non l'immagine
    const a = st.yaw + (o.giro || 0), sa = Math.sin(a), ca = Math.cos(a);
    // quando il braccio si accorcia non si finisce sulla schiena: il perno sale sopra la testa e lo sguardo va più avanti, sulla strada
    const lungo = (st.lungo = nuovo ? o.lungo : damp(st.lungo, o.lungo, 3, dt)) * G.opz.distanza, str = nuovo ? 0 : 1 - ss(o.corto * 1.05, Math.max(o.corto * 1.6, lungo * .72), st.dist); st.stretto = nuovo ? 0 : damp(st.stretto, str, str > st.stretto ? 3.2 : 1.1, dt);
    // perno: dalla base si sale e poi ci si sposta di lato, fermandosi prima di ogni ostacolo; se il braccio si accorcia molto, il perno sale sopra tetto/testa così la camera non attraversa mai il mezzo o il corpo
    t1.set(st.cp.x, st.cp.y + o.alto + st.stretto * (o.sopra ?? .85), st.cp.z); libera(base, t1, r, ex, perno);
    if (o.lato) { t1.set(perno.x - ca * o.lato, perno.y, perno.z + sa * o.lato); const c = corsa(perno, t1, r, ex) * o.lato; st.lat = nuovo ? c : Math.min(c, damp(st.lat, c, 2.5, dt)); perno.x -= ca * st.lat; perno.z += sa * st.lat; }
    // braccio: sfera almeno pari al piano vicino + margine, così il near plane non taglia mai dentro un muro
    const rs = Math.max(.20, cam.near + .10, r * .78);
    const prova = (e, w = st.scarta) => { const q = cl(o.el + e, -.45, 1.25), c = Math.cos(q); t1.set(perno.x - Math.sin(a + w) * c * lungo, perno.y + Math.sin(q) * lungo, perno.z - Math.cos(a + w) * c * lungo); t1.y += st.su; const L = perno.distanceTo(t1); return { k: corsa(perno, t1, rs, ex) * L, L, e: t1.clone(), d: t1.clone().sub(perno).multiplyScalar(1 / L) }; };
    if (nuovo || !o.libera) st.scarta = 0;
    // rilievo sotto il braccio: si guarda tutto il tratto fra mezzo e occhio e un poco più avanti, così l'altezza comincia a cambiare prima di doverlo fare
    { const q = cl(o.el + st.alza, -.45, 1.25), c = Math.cos(q), h = Math.sin(q), w = a + st.scarta, sw = Math.sin(w), cw = Math.cos(w); let serve = 0, duro = 0;
      for (const k of [1.12, 1, .82, .62, .4]) { const x = perno.x - sw * c * lungo * k, z = perno.z - cw * c * lungo * k, y = perno.y + h * lungo * Math.min(1, k), m = quota(x, z, Math.max(y, base.y) + .3) + SUOLO - y; if (m > serve) serve = m; if (k === 1) duro = m - SUOLO * .6; }
      if (nuovo) { st.su = serve; st.vSu = 0; } else molla(st, 'su', 'vSu', serve, serve > st.su ? 9 : 3.2, dt); if (st.su < duro) { st.su = duro; st.vSu = Math.max(0, st.vSu); } }
    let m = prova(st.alza); const basta = Math.min(lungo * .62, o.corto * 2.2); let vuole = 0;
    if (m.k < basta && !o.libera) { let best = m.k; for (const e of [0, .3, .6]) { const n = prova(e); if (n.k > best + .8) { best = n.k; vuole = e; } } } else if (st.alza > .02) { const n = prova(0); vuole = n.k > basta * 1.15 ? 0 : st.vuole || 0; }
    // a piedi si cammina rasente ai muri: invece di finire sulla nuca il braccio ruota di lato, dalla parte libera, finché dietro non torna spazio
    if (o.libera) { let w = st.scarta; const dritta = prova(0, 0); if (dritta.k > basta * 1.1) w = 0; else { let best = prova(0, st.verso_ || 0).k + .55; w = st.verso_ || 0; for (const x of [0, .3, -.3, .6, -.6, .9, -.9]) { const k = prova(0, x).k - Math.abs(x) * .45; if (k > best) { best = k + .55; w = x; } } } st.verso_ = w; st.scarta = nuovo ? w : damp(st.scarta, w, 2, dt); m = prova(st.alza); }
    st.vuole = vuole; if (nuovo) { st.alza = vuole; st.vAlza = 0; } else molla(st, 'alza', 'vAlza', vuole, 2.6, dt); if (nuovo && vuole) m = prova(vuole);
    // accorciare: subito; riallungare: dopo una breve attesa e piano
    // Una sfera più larga sente l'ostacolo prima che tocchi: il braccio comincia ad accorciarsi con dolcezza e il limite duro (L) interviene di rado.
    const L = Math.min(m.k, m.L), largo = nuovo ? L : Math.min(L, Math.max(o.corto * 1.3, corsa(perno, m.e, r * 1.7, ex) * m.L));
    // stessa prova dove il mezzo sarà fra poco più di mezzo secondo: muri e spigoli in arrivo accorciano il braccio con anticipo
    let poi = largo; if (!nuovo && dt > 1e-5) { const vx = (base.x - px) / dt, vz = (base.z - pz) / dt, v = Math.hypot(vx, vz), k = Math.min(.6, 9 / Math.max(1, v)); if (v > 1.5) { t1.set(perno.x + vx * k, perno.y, perno.z + vz * k); libera(perno, t1, r, ex, t3); t1.copy(t3).addScaledVector(m.d, m.L); poi = Math.min(largo, Math.max(o.corto * 1.1, corsa(t3, t1, r, ex) * m.L)); } }
    if (nuovo) { st.dist = L; st.vDist = 0; } else {
      if (poi < st.dist - .02) st.attesa = ATTESA; else st.attesa -= dt;
      molla(st, 'dist', 'vDist', st.attesa > 0 ? Math.min(st.dist, poi) : poi, poi < st.dist ? 5 : 1.7, dt); if (st.dist > L) { st.dist = L; st.vDist = Math.min(0, st.vDist); } }
    t2.copy(perno).addScaledVector(m.d, st.dist);
    if (o.scossa) { t3.copy(t2); t3.x += o.scossa.x; t3.y += o.scossa.y; libera(t2, t3, r, ex, t1); t2.copy(t1); }
    const av = (o.avanti ?? 2) + st.stretto * 5; mira.set(perno.x + sa * av, perno.y + (o.miraY || 0) * (1 + st.stretto * 5 / Math.max(1, o.avanti || 1)) - st.stretto * .35, perno.z + ca * av);
    M4.lookAt(t2, mira, UP); Q.setFromRotationMatrix(M4);
    // senza spazio: passaggio graduale alla vista interna, sempre lungo un tratto libero
    const d = 1 - ss(o.corto * .5, o.corto * .85, st.dist); st.dentro = nuovo ? d : damp(st.dentro, d, d > st.dentro ? 9 : 4, dt);
    if (st.dentro > .004 && o.interno) { t3.copy(t2).lerp(o.interno, st.dentro); libera(base, t3, Math.min(r, .16), ex, t1); t2.copy(t1); M4.lookAt(t2, mira.set(t2.x + sa * 6, t2.y - (o.el || 0) * 1.6, t2.z + ca * 6), UP); Q.slerp(t4q.setFromRotationMatrix(M4), st.dentro); } else st.dentro = st.dentro > .004 ? st.dentro : 0;
    // invarianti duri finali: la camera non scende mai sotto il terreno e non penetra mai un muro dopo scossa/sollevamento
    const minY = quota(t2.x, t2.z, Math.max(t2.y, base.y) + .4) + SUOLO; if (t2.y < minY) t2.y = minY;
    libera(perno, t2, rs, ex, t1); t2.copy(t1);
    fine(t2, Q, base, r, ex); return G;
  };
  const t4q = new THREE.Quaternion();

  /** Soggettiva: occhio dentro o sopra il corpo. Il tratto base → occhio non attraversa nulla. */
  G.soggettiva = o => { inizio(o.id, o.base, o.dt); st.dentro = 1; const r = o.r || .1; t1.copy(o.occhio); const g = quota(t1.x, t1.z, o.base.y + .5) + (o.minimo ?? SUOLO); if (t1.y < g) t1.y = g; libera(o.base, t1, r, o.ex, t2); fine(t2, o.q, o.base, r, o.ex); return G; };
  /** Fin dove arriva una sfera da a verso b senza toccare nulla. */
  G.tratto = (a, b, r, ex) => libera(a, b, r, ex, V());
  /** Panoramica del menu: nessun corpo da seguire. */
  G.fissa = (p, m) => { st.id = null; st.taglio = true; cam.position.copy(p); cam.up.copy(UP); cam.lookAt(m); G.braccio = null; };
  return G;
}
