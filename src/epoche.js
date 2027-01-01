// Aspetto degli edifici fuori le mura secondo l'epoca (censimento ISTAT 2011 per sezione, tools/carta/epoche.py) e secondo le foto stradali Panoramax di aprile 2025 (CC BY-SA 4.0).
// 1 prima del 1919, 2 1919-45 (piazza Crispi, Carmine, Ellera), 3 1946-60, 4 1961-70, 5 1971-80, 6 1981-90, 7 dopo. STIMATE: quote di intonaco e cortina, tinte, ritmo dei balconi.
import * as THREE from 'three';
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, L = l => l.map(lin);
const TINTE = [null,
  L(['#d9b272', '#cf9c5c', '#e5d3a8', '#d69c7c', '#cdb893']),                                   // casali e borghi
  L(['#e2b566', '#d99a72', '#ecd9a4', '#d98a5c', '#e7c58a', '#c97a58', '#e9dcc0']),             // ocra, rosa e salmone con finiture in peperino
  L(['#e9d3a4', '#e0b48a', '#ecdfc4', '#d9a070', '#e6c48e', '#d8c7a8']),
  L(['#ece0c4', '#e4bd90', '#f0e6d0', '#d98f62', '#e8cc9c', '#e3d3b8', '#cf7f58']),
  L(['#efe4cc', '#e6c49a', '#ded2bc', '#d9996c', '#ead6b0', '#f0ebe0']),
  L(['#f0e3c6', '#e9c896', '#e0a47c', '#f1ead9', '#dcc8a6', '#e8b98e']),
  L(['#f0d9a6', '#eec9a2', '#e39a6c', '#f3eee2', '#e7d08e', '#e9b7a0'])];
const CORTINA = L(['#8b6a58', '#9a7c68', '#806052', '#a48c78', '#8f705f', '#b3a08c']), QUOTA = [0, 0, .02, .10, .30, .42, .36, .20];   // mattoni a vista: rossicci, bruni, qualcuno giallo
const TAPP = L(['#d9d2c0', '#8a6a4c', '#e6e3dc', '#6e4a34', '#b9b4aa', '#5d6e60']), PERS = L(['#6b3f2c', '#3d5a46', '#7a4a33', '#4b3526', '#2f4a38']), PORTE = L(['#5a3a24', '#472d1d', '#6b4a30', '#403c38']);
const PIETRA = [2.92, 2.91, 2.88], CLS = [.60, .57, .52];
/** Tinta + 16 sul rosso: cortina di mattoni, la legge wallMaterial (niente materiali in più). */
export const cotto = t => [t[0] + 16, t[1], t[2]];
/** Scurisce una tinta senza perderne il segno (cortina). */
export const scura = (t, k) => t[0] > 15 ? [16 + (t[0] - 16) * k, t[1] * k, t[2] * k] : t.map(x => x * k);

// Borghi storici delle frazioni (verificati da foto Wikimedia Commons): Bagnaia centro storico (inclusa Piazza XX Settembre / Palazzo Ducale) e nucleo storico della Quercia
const inBagnaiaStorico = b => Math.hypot(b.cx - 3945, b.cz + 1045) < 270;
const inQuerciaStorico = b => Math.hypot(b.cx - 2135, b.cz + 1015) < 155;

/** Aspetto di un edificio fuori le mura. b.epoca 1..7; R caso dell'edificio. */
export function aspettoFuori(b, R) {
  const e = b.epoca || 5, pick = a => a[Math.floor(R() * a.length)];
  const borgo = inBagnaiaStorico(b) || inQuerciaStorico(b);
  // Borgo medievale di Bagnaia e nucleo storico della Quercia: peperino scuro a faccia-vista (foto reale bagnaia_2.jpg) e intonaci caldi usurati, persiane scure, niente balconi moderni
  if (borgo && e <= 3 && b.A < 420) {
    const pietraBorgo = inBagnaiaStorico(b) ? R() < .74 : R() < .52;
    if (pietraBorgo) {
      const v = .70 + R() * .20; // peperino scuro/medio tipico di Bagnaia
      return { plaster: false, tint: [v, v * .98, v * .94], st: { infissi: pick(PERS), porta: pick(PORTE), telaio: [.22, .13, .08], senzaPersiane: R() < .35 } };
    }
    const baseB = pick(TINTE[1]).map(x => Math.min(1, x * (.88 + R() * .12)));
    return { plaster: true, tint: baseB, st: { moderno: false, cornici: R() < .65, marcapiano: R() < .35, infissi: pick(PERS), porta: pick(PORTE), telaio: [.24, .13, .07], zoccolo: PIETRA, balconi: null, fasce: null } };
  }
  const pietra = e === 1 && b.fl < 3 && b.A < 220 && R() < .22, grande = b.fl > 2 && b.A > 90, cort = !pietra && R() < QUOTA[e] * (grande ? 1.35 : .6);
  const k = .90 + R() * .12, base = pick(TINTE[e]).map(x => Math.min(1, x * k)), tint = cort ? cotto(pick(CORTINA)) : base, moderno = e > 3, v = .78 + R() * .2;
  if (pietra) return { plaster: false, tint: [v, v * .985, v * .95], st: { infissi: pick(PERS), porta: pick(PORTE), telaio: [.24, .13, .07], senzaPersiane: R() < .5 } };
  // balconi: stessa colonna a tutti i piani; dagli anni Sessanta spesso continui, col parapetto pieno
  const passo = e < 3 ? 4 : e === 3 ? 3 : 2, pieno = moderno && R() < (e === 4 ? .35 : .55), lungo = moderno && grande && R() < .5, para = pieno ? (cort ? base : R() < .4 ? cotto(pick(CORTINA)) : scura(tint, R() < .5 ? 1.05 : .86)) : null;
  const st = { moderno, cornici: e === 2 ? R() < .75 : e === 1 ? R() < .4 : e === 3 && R() < .25, marcapiano: e === 2 || e < 4 && R() < .3, infissi: pick(moderno ? TAPP : PERS), porta: pick(PORTE), telaio: R() < .35 ? [.24, .13, .07] : [.72, .70, .64],
    zoccolo: e < 4 ? R() < (e === 2 ? .85 : .5) ? PIETRA : scura(tint, .6) : R() < .4 ? PIETRA : R() < .5 ? scura(base, .62) : null,
    balconi: b.fl > 1 ? { passo, fase: Math.floor(R() * passo), lungo, para, largo: .55 } : null, fasce: cort && e > 3 && R() < .7 ? CLS : null };
  return { plaster: true, tint, st };
}
/** Colonne con balcone, uguali da vicino e da lontano. */
export const conBalcone = (o, c, nc) => !!o && nc > 1 && (o.lungo ? nc < 3 ? c === 0 : c > 0 && c < nc - 1 || nc === 3 && c === 1 : (c + o.fase) % o.passo === 0);
