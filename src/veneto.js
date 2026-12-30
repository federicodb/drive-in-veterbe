// Piazza Vittorio Veneto: sull'isola c'è il monumento «Ai caduti del mare» (OpenStreetMap; foto di settembre 2025), modellato in tools/blender/landmark_luoghi.py.
export const CIPPO = [-398.9, -167.6];
/** Toglie dalla carta il muro generico dell'aiuola, che nel modello ha la sua coperta, e i due posti auto sul bordo dell'isola: nella foto e nelle ortofoto lì non sosta nessuno. */
export function sistemaVeneto(carta) {
  sistemaPlebiscito(carta);
  // Porta Romana: le mura arrivano fino alla torre (immagine di settembre 2025); la carta le interrompeva sei metri prima
  for (const w of carta.mura || []) for (const [i, f] of [[0, 'unshift'], [w.length - 1, 'push']]) if (Math.hypot(w[i][0] - 251.8, w[i][1] - 344.2) < .5) { w[f]([254.1, 341]); w[f]([255.6, 337.6]); break; }
  const qui = (x, z) => x > 461 && x < 481.6 && z > 122.8 && z < 132.8;
  // slargo di via Santissima Maria Liberatrice: due alberi grandi e, in mezzo, il cippo (ortofoto 2020 e 2023, foto di settembre 2025). Il cippo lo disegna dante.js
  carta.chiome = carta.chiome.filter(([x, z]) => !(x > -406.5 && x < -390.5 && z > -177 && z < -159.5)); carta.chiome.push([-401.8, -164.6, 4.9, 0], [-396.6, -171.2, 5, 0]);
  // fondo a sampietrini nello slargo e lungo la via (foto di settembre 2025): la carta diceva asfalto
  const pietra = r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of r) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } carta.sup.push({ k: 'b', r: [r], b: [a, b, c, d] }); };
  pietra([[-411, -159.5], [-414, -166.5], [-398.5, -181.5], [-388, -173], [-378, -160.5], [-399, -152.5]]);
  // piazza della Trinità: sampietrini, cipressi davanti al muro dell'orto (immagine di settembre 2025; posizioni STIMATE)
  pietra([[-468, -146.5], [-477.5, -153.5], [-455, -163.5], [-443, -168], [-427, -174.2], [-413, -171], [-404, -160], [-423, -149.8], [-441, -131.8], [-455.5, -120], [-462, -122], [-458, -126]]);
  carta.chiome = carta.chiome.filter(([x, z]) => !(z > -118 - (x + 480) * .385 - 45 && z < -140 && x > -479 && x < -424 && (x - -478) * .358 + (z + 154) * .934 > -1.6));
  for (const [t, r] of [[9, 1.35], [15, 1.6], [20.5, 1.5], [27, 1.45], [34, 2], [43, 1.5], [49, 1.9]]) carta.chiome.push([-478 + .934 * t + .72, -154 - .358 * t + 1.85, r, 9]);
  for (const r of carta.strade) if (r.n === 'Via Maria Santissima Liberatrice' || r.n === 'Via San Giovanni Decollato' && r.p.some(p => p[0] > -400)) { r.s = 'b'; for (let i = 1; i < r.p.length; i++) { const [a, b] = [r.p[i - 1], r.p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * 5.5, nz = (b[0] - a[0]) / l * 5.5; pietra([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]); } }
  carta.soste = carta.soste.filter(s => ![[-401.8, -164.6], [-396.6, -171.2], CIPPO].some(q => Math.hypot(s[0] - q[0], s[1] - q[1]) < 2.4));
  carta.muri = carta.muri.filter(m => !m.p.every(p => qui(...p))); carta.soste = carta.soste.filter(s => !qui(s[0], s[1]));
}
/** Piazza del Plebiscito: la corsia verso l'arco di via Ascenzi corre fra le due file di fioriere (foto di ottobre 2025); il tracciato di OpenStreetMap ne tagliava una. */
function sistemaPlebiscito(carta) {
  const presso = (p, x, z) => Math.hypot(p[0] - x, p[1] - z) < .5, N = [-156.5, 72.4];
  for (const r of carta.strade) {
    if (r.n !== 'Piazza del Plebiscito' || !r.p.some(p => presso(p, -155.6, 75))) continue; const a = r.p[0], z = r.p[r.p.length - 1];
    if (presso(a, -150.1, 101.8) && presso(z, -170.9, 61)) { r.p = [a, [-150.9, 91.2], [-150.6, 84], [-152, 77.5], N, [-166.3, 67.2], z]; r.w = 6.5; r.o = 0; }
    else r.p = r.p.map(p => presso(p, -155.6, 75) ? N : presso(p, -147.9, 76.8) ? [-148.5, 74.6] : p);
  }
}
