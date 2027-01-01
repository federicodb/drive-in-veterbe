// La home: uno scorcio di Viterbo dal vivo, con la camera che si muove piano. A ogni apertura ne tocca uno diverso; si ricomincia solo quando sono passati tutti.
// Ogni scorcio: soggetto [lat, lon] o [x, z] in metri, quota a cui si guarda, e da → a del punto di vista [direzione in gradi da nord, distanza in m, quota dell'occhio sul suolo].
export const SCORCI = [
  { nome: 'Torre dei Priori', s: [42.41717, 12.10525], mira: 13, da: [205, 52, 2.0], a: [218, 40, 6.0] },
  { nome: 'Fontana Grande', s: [33, 316], mira: 2.6, da: [338, 20, 1.8], a: [302, 16, 4.2] },
  { nome: 'San Pellegrino', s: [-116, 429], mira: 3.4, da: [165, 16, 1.8], a: [145, 14, 3.4], lato: .12 },
  { nome: 'Rocca Albornoz', s: [42.42205, 12.10480], mira: 8, da: [80, 62, 2.4], a: [112, 54, 8.0] },
  { nome: 'Porta Romana', s: [42.414482, 12.1099128], mira: 7, da: [146, 32, 2.2], a: [128, 25, 5.0] },
  { nome: 'Il Duomo', s: [42.41528, 12.10125], mira: 10, da: [84, 30, 2.0], a: [68, 27, 5.0] },
  { nome: 'Porta Fiorentina', s: [42.4224015, 12.1049311], mira: 6.5, da: [330, 30, 2.4], a: [304, 24, 5.0] },
  { nome: 'La loggia dei Papi', s: [42.41572, 12.10140], mira: 7, da: [182, 28, 2.6], a: [168, 20, 5.5] },
  { nome: 'Valle Faul', s: [42.41560, 12.10110], mira: 4, da: [285, 170, 22], a: [312, 150, 34] }
];
const GIRO = 80, CHIAVE = 'viterbo-scorci';   // secondi per andare e tornare

export function creaScorci({ city, quota }) {
  let ora = 0, t = 0, px = 0, py = 0, tx = 0, ty = 0; const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calmo && typeof window !== 'undefined') {
    window.addEventListener('pointermove', e => {
      tx = (e.clientX / Math.max(1, window.innerWidth) - .5) * 2;
      ty = (e.clientY / Math.max(1, window.innerHeight) - .5) * 2;
    }, { passive: true });
  }
  /** Il prossimo, estratto fra quelli non ancora visti. */
  function prossimo() {
    let visti = []; try { visti = JSON.parse(localStorage.getItem(CHIAVE)) || []; } catch { /* memoria non disponibile */ }
    let liberi = SCORCI.map((_, i) => i).filter(i => !visti.includes(i)); if (!liberi.length) { liberi = SCORCI.map((_, i) => i).filter(i => i !== visti.at(-1)); visti = []; }
    ora = liberi[Math.random() * liberi.length | 0]; visti.push(ora); try { localStorage.setItem(CHIAVE, JSON.stringify(visti)); } catch { /* idem */ } t = 0; return SCORCI[ora];
  }
  const punto = (S, k) => { const [x, z] = S.s[0] > 42 && S.s[0] < 43 ? city.project(...S.s) : S.s, m = i => S.da[i] + (S.a[i] - S.da[i]) * k, r = m(0) * Math.PI / 180, X = x + Math.sin(r) * m(1), Z = z - Math.cos(r) * m(1); return { x, z, X, Z, alto: m(2) }; };
  return {
    prossimo, vai(i, k = null) { ora = i; t = k === null ? 0 : Math.acos(1 - 2 * k) / 6.2832 * GIRO; }, get nome() { return SCORCI[ora].nome; },
    /** Occhio e mira di questo momento: il suolo si legge ai due capi, così la camera scorre liscia anche sopra i gradini, con parallax morbido. */
    passo(dt, occhio, mira, cam) {
      t += calmo ? 0 : dt; const S = SCORCI[ora], k = .5 - .5 * Math.cos(t / GIRO * 6.2832), p = punto(S, k), a = punto(S, 0), b = punto(S, 1), q0 = quota(a.X, a.Z), q1 = quota(b.X, b.Z);
      const damp = 1 - Math.exp(-Math.min(.1, dt) * 4.5);
      px += (tx - px) * damp; py += (ty - py) * damp;
      occhio.set(p.X, q0 + (q1 - q0) * k + p.alto, p.Z); mira.set(p.x, quota(p.x, p.z) + S.mira, p.z);
      const dx = p.x - p.X, dz = p.z - p.Z, d = Math.hypot(dx, dz) || 1;
      // parallax fluido sull'asse laterale e verticale della camera Home (leggerissimo, 0 draw call extra)
      if (!calmo) {
        const amp = Math.min(2.4, d * .045);
        occhio.x += (dz / d) * px * amp;
        occhio.z -= (dx / d) * px * amp;
        occhio.y = Math.max(q0 + .9, occhio.y - py * Math.min(.85, amp * .35));
      }
      // il soggetto sta dove non ci sono scritte: a destra sugli schermi larghi, al centro sul telefono dritto
      const tg = Math.tan(cam.fov * Math.PI / 360), lato = cam.aspect > 1 ? (S.lato ?? .34) * tg * cam.aspect * d : 0; mira.x += dz / d * lato; mira.z -= dx / d * lato; return occhio;
    }
  };
}
