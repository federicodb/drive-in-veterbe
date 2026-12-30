// Come suona un motore dove si trova: fra le case del vicolo rimbomba e i muri lo rimandano subito, in piazza l'eco torna dalla facciata di fronte, sotto un arco si chiude, in aperta campagna si perde.
// Le distanze sono misurate sui muri veri attorno a chi guida; i ritardi sono quelli del suono (343 m/s, andata e ritorno).
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const N = 8, LONTANO = 60;
/** Misura: un raggio a fotogramma, otto direzioni attorno più uno in alto. ray(o, d, L) → { timeOfImpact, normal, collider } o null */
export function creaOrecchio(ray) {
  const d = new Float32Array(N).fill(LONTANO), E = { d, sopra: LONTANO, chiuso: 0, tunnel: 0, sx: LONTANO, dx: LONTANO, fronte: LONTANO }; let i = 0, lx = 1e9, lz = 1e9;
  E.passo = (x, y, z, yaw) => {
    if (Math.hypot(x - lx, z - lz) > 25) for (let k = 0; k <= N; k++) uno(k, x, y, z, yaw); else uno(i = (i + 1) % (N + 1), x, y, z, yaw); lx = x; lz = z;
    let s = 0; for (const q of d) s += 1 / (1 + (q / 5) ** 2); s /= N; E.sx = Math.min(d[2], d[1] * .8, d[3] * .8); E.dx = Math.min(d[6], d[5] * .8, d[7] * .8); E.fronte = Math.min(d[0], d[4]);
    E.tunnel += ((E.sopra < 9 ? 1 - ss(5, 9, E.sopra) : 0) - E.tunnel) * .08; E.chiuso += (cl(s * 1.5, 0, 1) - E.chiuso) * .08; return E; };
  // a 2,3 m da terra: auto in sosta, siepi basse e guardrail non fanno da parete
  const uno = (k, x, y, z, yaw) => { if (k === N) { const h = ray({ x, y: y + 1.6, z }, { x: 0, y: 1, z: 0 }, 12); E.sopra = h ? h.timeOfImpact + 1.6 : LONTANO; return; } const a = yaw + k / N * 6.28318, h = ray({ x, y: y + 2.3, z }, { x: Math.sin(a), y: 0, z: Math.cos(a) }, LONTANO); d[k] = h && Math.abs(h.normal.y) < .5 ? h.timeOfImpact : LONTANO; };
  return E;
}
/** Catena: ingresso (motore) → rimbalzi di sinistra, destra e fronte, diffusione breve da vicolo o lunga da volta, corpo più pieno al chiuso. */
export function creaEco(c, da, a) {
  const G = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; }, F = (t, f, q = .4) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }, to = (p, v, t) => p.setTargetAtTime(v, c.currentTime, t);
  const corpo = F('lowshelf', 320), aria = F('highshelf', 3500); corpo.gain.value = aria.gain.value = 0; da.connect(corpo).connect(aria).connect(a);
  const rimbalzo = pan => { const r = c.createDelay(.45), l = F('lowpass', 4200), g = G(), p = c.createStereoPanner?.() || G(1); if (p.pan) p.pan.value = pan; da.connect(r).connect(l).connect(g).connect(p).connect(a); return { r, l, g, m: 0, fino: 0 }; };
  const R = [rimbalzo(-.75), rimbalzo(.75), rimbalzo(0)];
  // risposta all'impulso: tanti rimbalzi sparsi che si diradano, sempre più scuri; nessun tono fisso
  const stanza = (dur, cala, primo, scuro) => { const n = Math.round(c.sampleRate * dur), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0, e = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; if (t < primo) continue; const f = Math.min(1, .08 + t * 9); y += ((Math.random() < f ? Math.random() * 2 - 1 : 0) - y) * Math.max(.05, scuro - t * .7); d[i] = y * Math.exp(-(t - primo) * cala); e += d[i] ** 2; } const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= g; } const v = c.createConvolver(); v.normalize = false; v.buffer = b; const g = G(); da.connect(g).connect(v).connect(a); return g; };
  const vicolo = stanza(.55, 11, .010, .5), volta = stanza(1.3, 4.2, .006, .42);
  return function regola(E, dentro = 0) {
    const t = c.currentTime, ch = E.chiuso, k = 1 - .65 * dentro;
    [[E.sx, .42], [E.dx, .42], [E.fronte, .30]].forEach(([d, forza], i) => { const q = R[i], rit = cl(d * 2 / 343, .006, .40), g = d >= LONTANO - 1 ? 0 : forza * k / (1 + d / 7);
      // il muro cambia di colpo (uno slargo, una via che si apre): prima il rimbalzo si spegne, poi riparte dalla parete nuova. Così l'altezza del suono non scivola mai
      if (Math.abs(rit - q.m) > .005) { if (!q.fino) { q.fino = t + .16; to(q.g.gain, 0, .035); } else if (t > q.fino) { q.r.delayTime.setValueAtTime(rit, t); q.m = rit; q.fino = 0; } } else if (!q.fino) { q.m += cl(rit - q.m, -.00004, .00004); to(q.r.delayTime, q.m, .1); to(q.g.gain, g, .15); to(q.l.frequency, 5200 - 2600 * ss(4, 45, d), .2); } else q.fino = 0; });
    to(vicolo.gain, (.02 + .40 * ss(.12, .75, ch)) * (1 - .6 * E.tunnel) * k, .3); to(volta.gain, .62 * E.tunnel * k, .25);
    to(corpo.gain, 4.5 * ss(.15, .8, ch) + 2.5 * E.tunnel - 1.2 * (1 - ss(.02, .15, ch)), .35); to(aria.gain, 1.5 * ss(.2, .8, ch) - 1.5 * (1 - ss(.02, .15, ch)), .35);
  };
}
