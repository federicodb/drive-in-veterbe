// Solver raycast-vehicle in JavaScript puro: nessuna dipendenza da Three.js o da un motore fisico specifico.
// Al telaio servono solo: stato del corpo rigido e applyImpulse(punto, impulso) (vedi rapierChassis in fondo).
//
// Passo (120 Hz):  raggi → sospensioni (molla-smorzatore + barre) → carichi → pneumatici (slip con lunghezza di
// rilassamento, 6 sotto-passi per la rotazione ruota) → impulsi sul telaio. Beccheggio, rollio e trasferimento di
// carico NON sono imposti: nascono dalle forze a terra applicate a distanza h dal baricentro.
//
// Collo di bottiglia: i raggi (3 per ruota per passo, per far salire la ruota tonda sui cordoli). Tutto il resto è trascurabile.
const cl = (x, a, b) => x < a ? a : x > b ? b : x;
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const norm = a => { const l = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const rot = (q, x, y, z) => { // ruota un vettore con un quaternione
  const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
  return { x: x + q.w * tx + q.y * tz - q.z * ty, y: y + q.w * ty + q.z * tx - q.x * tz, z: z + q.w * tz + q.x * ty - q.y * tx };
};

export const UTILITARIA = {
  mass: 1080, inertia: { x: 1280, y: 1450, z: 430 }, com: { x: 0, y: -.05, z: .10 },   // baricentro a ~0,52 m da terra
  R: .30, Iw: .95,
  wheels: [{ x: -.70, z: 1.18, front: true }, { x: .70, z: 1.18, front: true }, { x: -.70, z: -1.18 }, { x: .70, z: -1.18 }],
  hardY: .05,            // attacco superiore rispetto all'origine del telaio
  L0: .447, travel: .22, // lunghezza libera e corsa massima
  kF: 21500, kR: 19500, cBump: 1350, cReb: 2250, arbF: 9000, arbR: 4500, stopAt: .165, stopK: 130000, Fmax: 17000,
  rollCenter: .11,       // altezza a cui le forze orizzontali entrano nel telaio
  Cx: 1.5, Bx: Math.tan(Math.PI / 3), loadSens: .07, relaxX: .28, relaxY: .42,
  gears: [3.7, 2.1, 1.42, 1.03, .82], rev: 3.55, final: 4.1, eff: .91, Ie: .055, idle: 900, redline: 6300,
  torque: [[800, 95], [1500, 150], [1900, 172], [4000, 172], [5200, 146], [6300, 108], [7000, 0]],
  brakeF: 1650, brakeR: 720, handbrake: 1500, engBrake: 34,
  Cd: .32, A: 2.12, rho: 1.225
};

export class RaycastVehicle {
  /** raycast(o,d,L) → { distance, normal } | null · surface(x,z,y) → fondo · relief(x,z,fx,fz,fondo) → m */
  constructor({ chassis, raycast, surface, relief = () => 0, params = UTILITARIA }) {
    Object.assign(this, { chassis, raycast, surface, relief, P: params });
    this.abs = true; this.tc = true; this.auto = true; this.micro = 1; this.muScale = 1;
    this.w = params.wheels.map(p => ({ ...p, comp: .12, prev: .12, len: params.L0 - .12, load: 0, omega: 0, angle: 0, mic: 0, kappa: 0, sy: 0, Fx: 0, Fy: 0, on: false, abs: 1, point: { x: 0, y: 0, z: 0 }, n: { x: 0, y: 1, z: 0 }, surf: null, steer: 0 }));
    this.reset();
  }
  reset() {
    this.gear = 1; this.rpm = this.P.idle; this.shift = 0; this.hold = 0; this.v = this.vlat = 0; this.gLong = this.gLat = 0; this.steer = 0; this.slip = 0; this.air = 0;
    for (const w of this.w) { w.comp = w.prev = .12; w.omega = w.kappa = w.sy = w.Fx = w.Fy = 0; w.abs = 1; }
  }
  engineTorque(rpm) {
    const t = this.P.torque; let i = 1; while (i < t.length - 1 && rpm > t[i][0]) i++;
    const [a, A] = t[i - 1], [b, B] = t[i]; return A + (B - A) * cl((rpm - a) / (b - a), 0, 1);
  }
  ratio(g = this.gear) { return (g < 0 ? -this.P.rev : g ? this.P.gears[g - 1] : 0) * this.P.final; }
  shiftTo(g) { g = cl(g, -1, this.P.gears.length); if (g !== this.gear) { this.gear = g; this.shift = g < 0 ? .08 : this.P.cambio || .22; this.hold = this.P.cambio ? .35 : .7; } }

  /** ctl: { throttle 0..1, brake 0..1, handbrake 0..1, steer rad } */
  step(dt, ctl) {
    const P = this.P, C = this.chassis, s = C.state(), q = s.q, W = this.w, R = P.R;
    const F = rot(q, 0, 0, 1), U = rot(q, 0, 1, 0), X = rot(q, 1, 0, 0);
    const v = dot(s.v, F), speed = Math.hypot(s.v.x, s.v.y, s.v.z);
    this.v = v; this.vlat = dot(s.v, X); this.steer = ctl.steer;
    const imp = [], push = (p, f) => imp.push([p, { x: f.x * dt, y: f.y * dt, z: f.z * dt }]);

    // ---- 1. sospensioni: la ruota è un arco di tre raggi, così il cordolo la solleva in modo progressivo
    this.air = 0;
    W.forEach((w, i) => {
      const st = w.steer = w.front ? ctl.steer : ctl.steer * this.dietro(), c = Math.cos(st), sn = Math.sin(st);
      const f = { x: F.x * c + X.x * sn, y: F.y * c + X.y * sn, z: F.z * c + X.z * sn };
      const o = rot(q, w.x, P.hardY, w.z), h = { x: s.p.x + o.x, y: s.p.y + o.y, z: s.p.z + o.z };
      let best = null, bl = 1e9;
      for (const k of [0, .16, -.16]) {
        const r = this.raycast({ x: h.x + f.x * k, y: h.y + f.y * k, z: h.z + f.z * k }, { x: -U.x, y: -U.y, z: -U.z }, P.L0 + R);
        if (!r) continue; const l = r.distance - Math.sqrt(R * R - k * k); if (l < bl) { bl = l; best = r; w.k = k; }
      }
      w.f = f; w.on = !!best && bl < P.L0;
      if (!w.on) { this.air++; w.len = Math.min(P.L0, w.len + 2.2 * dt); w.prev = w.comp = P.L0 - w.len; w.load = 0; w.compVel = 0; return; }
      const d = best.distance; w.n = best.normal; w.point = { x: h.x + f.x * w.k - U.x * d, y: h.y + f.y * w.k - U.y * d, z: h.z + f.z * w.k - U.z * d };
      w.surf = this.surface(w.point.x, w.point.z, w.point.y);
      const mic = this.micro ? this.relief(w.point.x, w.point.z, f.x, f.z, w.surf) * this.micro * cl(Math.abs(v) / 1.5, 0, 1) : 0;
      w.mic += (mic - w.mic) * (1 - Math.exp(-dt / .016));       // cedevolezza verticale della gomma
      w.len = cl(bl - w.mic, P.L0 - P.travel, P.L0); w.comp = P.L0 - w.len;
      w.compVel = cl((w.comp - w.prev) / dt, -3, 3); w.prev = w.comp;
    });
    W.forEach((w, i) => {
      if (!w.on) return;
      const o = W[i ^ 1], k = w.front ? P.kF : P.kR;
      let N = k * w.comp + (w.compVel > 0 ? P.cBump : P.cReb) * w.compVel + (w.front ? P.arbF : P.arbR) * (w.comp - o.comp);
      if (w.comp > P.stopAt) N += P.stopK * (w.comp - P.stopAt);
      w.load = cl(N, 0, P.Fmax);
    });

    // chi è fatto per derapare: il freno a mano fa perdere presa dietro, il gas tiene la scivolata finché si sterza o si è di traverso; poi la presa torna piano
    if (P.derapa) { const b = Math.abs(Math.atan2(this.vlat, Math.max(2, Math.abs(v)))), vuole = speed < 4 ? 0 : ctl.handbrake ? 1 : !P.guida && ctl.throttle > .5 && b > .14 ? .8 : 0; this.deriva = (this.deriva || 0) + (vuole - (this.deriva || 0)) * (1 - Math.exp(-dt * (vuole ? 9 : P.guida ? 7 : 3))); }

    // ---- 2. trasmissione: anteriore (posteriore se P.dietro, tutte se P.integrale), differenziale aperto, frizione semplificata alle basse velocità
    this.shift -= dt; this.hold -= dt;
    const trae = w => P.integrale ? true : P.dietro ? !w.front : w.front, drive = W.filter(trae), nd = drive.length, wd = drive.reduce((a, w) => a + w.omega, 0) / nd;
    if (this.auto && this.gear > 0 && this.hold < 0) {
      const r = Math.abs(v) / R * 9.549 * this.ratio();
      if (r > 2500 + 2900 * ctl.throttle && this.gear < P.gears.length) this.shiftTo(this.gear + 1);
      else if (this.gear > 1 && r < 1250 + 900 * ctl.throttle) this.shiftTo(this.gear - 1);
    }
    const ratio = this.ratio(), locked = Math.abs(wd * ratio) * 9.549, launch = P.idle + ctl.throttle * 1100;
    this.rpm += (cl(Math.max(locked, launch), P.idle, 7000) - this.rpm) * (1 - Math.exp(-dt * 18));
    let thr = ctl.throttle; if (P.guida && !this.deriva && Math.abs(v) > .5) thr *= cl(1.5 - Math.max(...drive.map(w => Math.abs(w.kappa))) / .13, .06, 1);      // elettronica da corsa: dosa invece di tagliare, resta sul picco dell'aderenza
    else if (this.tc && !this.deriva && Math.max(...drive.map(w => Math.abs(w.kappa) * (Math.abs(v) > 1 ? 1 : .5))) > .16) thr *= .35;
    let Te = 0;
    if (this.shift <= 0 && this.gear) Te = (locked > P.redline ? 0 : this.engineTorque(this.rpm) * thr) - (locked > P.idle * 1.05 ? P.engBrake * (1 - thr) * Math.sign(wd * ratio) * this.rpm / 6000 : 0);
    const Tw = Te * ratio * P.eff / nd, Ieng = this.gear ? P.Ie * ratio * ratio / nd : 0;

    // ---- 3. pneumatici: slip ratio e slip angle separati, combinati sull'ellisse di aderenza
    this.slip = 0;
    const frena = P.frena || 2600, sub = 6, h = dt / sub, low = Math.exp(-v * v / 1.2);
    for (const w of W) {
      const I = P.Iw + (trae(w) ? Ieng : 0), T = trae(w) ? Tw : 0;
      let B = ctl.brake * (w.front ? P.brakeF : P.brakeR) * (P.freni || 1) * w.abs + (w.front ? 0 : ctl.handbrake * P.handbrake * (P.derapa ? .3 : 1));
      if (!w.on) { // ruota in aria
        w.omega += T / I * dt; const b = (B + 2) / I * dt; w.omega = Math.abs(w.omega) < b ? 0 : w.omega - Math.sign(w.omega) * b;
        w.kappa = w.sy = w.Fx = w.Fy = 0; w.angle += w.omega * dt; continue;
      }
      const n = w.n, fn = dot(w.f, n), f = norm({ x: w.f.x - n.x * fn, y: w.f.y - n.y * fn, z: w.f.z - n.z * fn }), side = cross(n, f), u = w.surf;
      const r = { x: w.point.x - s.com.x, y: w.point.y - s.com.y, z: w.point.z - s.com.z }, wv = cross(s.w, r), pv = { x: s.v.x + wv.x, y: s.v.y + wv.y, z: s.v.z + wv.z };
      const vx = dot(pv, f), vy = dot(pv, side), av = Math.abs(vx);
      const mu = w.mu = u.mu * this.muScale * (P.presa || 1) * (w.front ? 1 : 1 - .45 * (this.deriva || 0)) * cl(1 - P.loadSens * (w.load / (P.rif || 2650) - 1), .7, 1.12), top = mu * w.load, roll = u.crr * w.load * R;
      let sx = 0, sF = 0;
      for (let k = 0; k < sub; k++) {
        w.kappa = cl(w.kappa + h * ((w.omega * R - vx) - av * w.kappa) / P.relaxX, -1, 1);
        w.sy = cl(w.sy + h * (-vy - av * w.sy) / P.relaxY, -1, 1);
        const a = w.kappa / u.kp, b = w.sy / u.ap, rho = Math.hypot(a, b), g = rho > 1e-5 ? top * Math.sin(P.Cx * Math.atan(P.Bx * rho)) / rho : top * P.Cx * P.Bx;
        let fx = a * g + low * frena * (w.omega * R - vx), fy = b * g - low * frena * vy;   // smorzamento solo quasi da fermi
        const m = Math.hypot(fx, fy); if (m > top) { fx *= top / m; fy *= top / m; }
        w.omega += (T - fx * R) / I * h;
        const br = (B + roll) / I * h; w.omega = Math.abs(w.omega) <= br ? 0 : w.omega - Math.sign(w.omega) * br;
        sx += fx; sF += fy;
      }
      w.Fx = sx / sub; w.Fy = sF / sub; w.angle += w.omega * dt; w.alpha = Math.atan(w.sy); w.vx = vx;
      // ABS: modula la pressione per restare attorno al picco della curva di slip
      w.abs += ((this.abs && ctl.brake > 0 && av > 1.2 ? cl(1.6 - Math.abs(w.kappa) / u.kp, .1, 1) : 1) - w.abs) * .5;
      const e = Math.hypot(w.kappa / u.kp, w.sy / u.ap); w.sat = e;
      if (speed > 1.2) this.slip = Math.max(this.slip, cl((e - 1.25) / 2.5, 0, 1));
      push(w.point, { x: n.x * w.load, y: n.y * w.load, z: n.z * w.load });
      push({ x: w.point.x + U.x * P.rollCenter, y: w.point.y + U.y * P.rollCenter, z: w.point.z + U.z * P.rollCenter },
        { x: f.x * w.Fx + side.x * w.Fy, y: f.y * w.Fx + side.y * w.Fy, z: f.z * w.Fx + side.z * w.Fy });
    }

    // ---- 4. aria (Fd = ½ ρ Cd A v²) e peso. Il corpo ha gravityScale 0: se la gravità la integrasse Rapier nei suoi
    // sotto-passi e le reazioni entrassero a inizio passo, l'auto ferma in salita scivolerebbe di ~5 mm/s.
    const kd = -.5 * P.rho * P.Cd * P.A * speed; push(s.com, { x: s.v.x * kd, y: s.v.y * kd - P.mass * 9.81, z: s.v.z * kd });
    if (P.guida && this.air < 3) { const k = -P.mass * Math.min(4, v * v * .012); push(s.com, { x: U.x * k, y: U.y * k, z: U.z * k }); }      // mezzi della scuderia: il carico dell'aria li schiaccia a terra

    const lat = W.reduce((a, w) => a + w.Fy, 0) / (P.mass * 9.81), lon = W.reduce((a, w) => a + w.Fx, 0) / (P.mass * 9.81), e = 1 - Math.exp(-dt * 12);
    this.gLat += (lat - this.gLat) * e; this.gLong += (lon - this.gLong) * e;
    if (imp.every(([, j]) => Number.isFinite(j.x + j.y + j.z))) for (const [p, j] of imp) C.applyImpulse(p, j); else this.reset();
  }
  /** angolo di sterzo massimo utile: geometria a bassa velocità, picco dell'aderenza a quella alta */
  /** quattro ruote sterzanti: angolo delle posteriori rispetto alle anteriori. Piano al contrario (curve strette), veloce appena nello stesso verso (stabilità) */
  dietro() { const k = this.P.sterza4; if (!k) return 0; const v = Math.abs(this.v); return v < 7 ? -k : v < 14 ? -k * (14 - v) / 7 : .3 * k * Math.min(1, (v - 14) / 11); }
  steerLimit(lock = this.P.lock || .60) { const f = this.w[0], u = f.surf, mu = (u ? u.mu : .9) * Math.min(this.P.presa || 1, 1.35), ap = u ? u.ap : .13; return Math.min(lock, Math.atan((this.P.passo || 2.36) * mu * 9.81 / Math.max(1, this.v * this.v)) + ap * 1.15); }
}

/** Adattatore per un corpo Rapier3D */
export const rapierChassis = b => (b.setGravityScale(0, true), {
  state: () => ({ p: b.translation(), q: b.rotation(), v: b.linvel(), w: b.angvel(), com: b.worldCom() }),
  applyImpulse: (p, j) => b.applyImpulseAtPoint(j, p, true)
});
