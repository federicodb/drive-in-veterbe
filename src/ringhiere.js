// Cancellate e ringhiere: disegni diversi, uno per proprietà. Dove corrono è rilevato; il disegno è STIMATO secondo quello che si vede in giro: ferro battuto e lance in centro,
// profilati, pannelli zincati e doghe nei quartieri del dopoguerra. La trama copre un metro in larghezza e l'altezza intera.
const barre = (c, col, passo, l, y0 = 0, y1 = 128) => { c.fillStyle = col; for (let i = passo / 2; i < 128; i += passo) c.fillRect(i - l / 2, y0, l, y1 - y0); }, correnti = (c, ys, h) => { for (const y of ys) c.fillRect(0, y, 128, h); };
const DISEGNI = [
  c => { barre(c, '#424947', 16, 4); correnti(c, [8, 106], 7); },                                                                             // ferro verniciato grigio scuro a tondini verticali
  c => { barre(c, '#282a29', 16, 4, 16); correnti(c, [24, 108], 6); c.beginPath(); for (let i = 8; i < 128; i += 16) { c.moveTo(i - 5, 18); c.lineTo(i, 1); c.lineTo(i + 5, 18); } c.fill(); },      // ferro battuto con lance
  c => { barre(c, '#36302b', 32, 5); correnti(c, [6, 40, 112], 6); c.strokeStyle = '#36302b'; c.lineWidth = 4; for (let i = 16; i <= 128; i += 32) { c.beginPath(); c.arc(i, 26, 11, 0, 7); c.stroke(); c.beginPath(); c.arc(i, 76, 9, 1.2, 5.4); c.stroke(); c.beginPath(); c.arc(i, 94, 9, 4.3, 8.4); c.stroke(); } },      // ferro battuto con volute
  c => { barre(c, '#6e7673', 12.8, 3); correnti(c, [4, 36, 68, 98, 122], 3); },                                                               // pannello zincato a maglia fitta
  c => { barre(c, '#2a4232', 14.2, 4); correnti(c, [8, 22, 110], 6); c.fillRect(0, 0, 5, 128); },                                             // ringhiera verde bosco scuro a barre verticali (tipica di Viterbo)
  c => { barre(c, '#4c3a2e', 16, 5); correnti(c, [10, 108], 7); c.fillRect(0, 0, 5, 128); },                                                  // ferro verniciato bronzo/marrone scuro a barre verticali
  c => { barre(c, '#464b4f', 18.3, 4); correnti(c, [6, 20, 112], 7); c.fillRect(0, 0, 5, 128); }                                              // ferro micaceo antracite moderno a montanti dritti (niente zig-zag)
], CENTRO = [1, 2, 0, 1, 2], FUORI = [0, 4, 6, 3, 4, 5, 0, 6, 1, 4];
export const ringhiere = trama => DISEGNI.map(d => trama(d, 1));
/** Stessa proprietà, stesso disegno: dipende dal punto in cui comincia la cancellata, a passi di 30 m, così i tratti spezzati di un recinto restano uguali. */
export const qualeRinghiera = (a, b, centro) => { const x = Math.round((a[0] + b[0]) / 60), z = Math.round((a[1] + b[1]) / 60), n = Math.abs(Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) >>> 3, l = centro(a[0], a[1]) ? CENTRO : FUORI; return l[n % l.length]; };
