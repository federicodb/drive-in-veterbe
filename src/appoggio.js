// Appoggio di un mezzo a due ruote: ogni ruota è un cerchio (raggio e passo del modello) posato sul suolo rigido.
// Contano solo i corpi fissi: auto, passanti e traffico non sono terreno. La quota del rilievo è sempre il limite inferiore.
const PUNTI = [-.8, -.45, 0, .45, .8];

export function creaAppoggio({ quota, ruote }) {
  const { zA, RA, yA, zP, RP, yP } = ruote, base = zA - zP;
  // si parte poco sopra la ruota: la cima di un muretto non è una rampa
  const suolo = (x, z, y) => quota(x, z, y, 3);
  /** quota del mozzo perché il cerchio di raggio R, centrato in x,z, tocchi il suolo senza tagliarlo */
  const mozzo = (x, z, y, fx, fz, R) => { let m = -1e9; for (const k of PUNTI) { const s = k * R, q = suolo(x + fx * s, z + fz * s, y) + Math.sqrt(R * R - s * s); if (q > m) m = q; } return m; };
  const alza = (P, y, a) => { const c = Math.cos(a), s = Math.sin(a); return Math.max(P.a - (y + yA * c + zA * s), P.p - (y + yP * c + zP * s)); };
  return {
    /** P: quote dei mozzi; pit: inclinazione (positiva in salita); y: quota dell'origine del mezzo */
    calcola(p, yaw, pit) {
      const fx = Math.sin(yaw), fz = Math.cos(yaw), c = Math.cos(pit), s = Math.sin(pit), su = z => p.y + .42 + Math.max(0, z * s);
      const P = { a: mozzo(p.x + fx * zA * c, p.z + fz * zA * c, su(zA), fx, fz, RA), p: mozzo(p.x + fx * zP * c, p.z + fz * zP * c, su(zP), fx, fz, RP) };
      P.pit = Math.asin(Math.max(-.6, Math.min(.6, (P.a - P.p - (yA - yP)) / base))); P.y = P.p - yP * Math.cos(P.pit) - zP * Math.sin(P.pit); return P;
    },
    /** quanto va alzato il mezzo, con quota y e inclinazione a qualunque, perché nessuna ruota entri nel suolo */
    alza: (P, y, a) => Math.max(0, alza(P, y, a))
  };
}
