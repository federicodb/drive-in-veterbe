// Salite e discese nel peso dei mezzi. La gravità lungo la strada è quella vera, aumentata di quanto basta a sentirla senza avere il corpo sul sedile;
// in salita il motore lavora fuori dal regime buono e rende meno. Chi dà gas però sale sempre, almeno a passo d'uomo: nessuna via della città diventa un vicolo cieco.
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), PESO = { moto: 1.5, bici: 1.3, auto: 1.5 };
/** Accelerazione (m/s²) lungo la strada: motore, pendenza (rad, positiva in salita), velocità. */
export function suPerLaVia(classe, spinta, pend, v) {
  const s = Math.sin(pend), fiato = classe === 'bici' ? 1 : 1 - cl(s * 1.7, 0, .32), F = spinta * fiato - 9.81 * PESO[classe] * s;
  return spinta > 0 && s > 0 && v < 2.6 ? Math.max(F, .9 * cl((2.6 - v) / .8, 0, 1) + F * cl((v - 1.8) / .8, 0, 1)) : F;
}
/** Quota di gravità in più per le auto, che quella vera ce l'hanno già nel solutore: sparisce da ferme, così non scivolano e ripartono sempre. */
export const inPiu = (pend, v) => -9.81 * (PESO.auto - 1) * Math.sin(pend) * (pend * v > 0 ? cl((Math.abs(v) - 2) / 4, 0, 1) : cl(Math.abs(v) / 3, 0, 1));
/** «salita 8%» per il cruscotto; niente sotto il 4%. */
export const dillo = pend => { const p = Math.round(Math.tan(pend) * 100); return Math.abs(p) < 4 ? '' : (p > 0 ? ' · salita ' : ' · discesa ') + Math.abs(p) + '%'; };
