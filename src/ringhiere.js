// Cancellate e ringhiere: disegni diversi, uno per proprietà. Dove corrono è rilevato; il disegno è STIMATO secondo quello che si vede in giro: ferro battuto e lance in centro,
// profilati, pannelli zincati e doghe nei quartieri del dopoguerra. La trama copre un metro in larghezza e l'altezza intera.
const barre = (c, col, passo, l, y0 = 0, y1 = 128) => { c.fillStyle = col; for (let i = passo / 2; i < 128; i += passo) c.fillRect(i - l / 2, y0, l, y1 - y0); }, correnti = (c, ys, h) => { for (const y of ys) c.fillRect(0, y, 128, h); };
const DISEGNI = [
  c => { barre(c, '#4a5250', 16, 4); correnti(c, [8, 104], 7); },                                                                             // tondini e due correnti
  c => { barre(c, '#2b2d2c', 16, 4, 16); correnti(c, [24, 108], 6); c.beginPath(); for (let i = 8; i < 128; i += 16) { c.moveTo(i - 5, 18); c.lineTo(i, 1); c.lineTo(i + 5, 18); } c.fill(); },      // lance
  c => { barre(c, '#3a332d', 32, 5); correnti(c, [6, 40, 112], 6); c.strokeStyle = '#3a332d'; c.lineWidth = 4; for (let i = 16; i <= 128; i += 32) { c.beginPath(); c.arc(i, 26, 11, 0, 7); c.stroke(); c.beginPath(); c.arc(i, 76, 9, 1.2, 5.4); c.stroke(); c.beginPath(); c.arc(i, 94, 9, 4.3, 8.4); c.stroke(); } },      // ferro battuto con volute
  c => { barre(c, '#8d9592', 12.8, 3); correnti(c, [3, 34, 64, 94, 122], 3); },                                                                // pannello zincato a maglia
  c => { c.fillStyle = '#3f5a48'; correnti(c, [6, 28, 50, 72, 94], 13); c.fillRect(0, 0, 7, 128); },                                              // doghe orizzontali verdi
  c => { c.fillStyle = '#6b4a33'; for (let i = 0; i < 128; i += 21.4) c.fillRect(i, 6, 15, 122); correnti(c, [20, 100], 8); },                    // piatti verniciati marrone
  c => { barre(c, '#c9c7bf', 21.3, 6); correnti(c, [4, 116], 9); c.strokeStyle = '#c9c7bf'; c.lineWidth = 4; for (let i = 10.6; i < 128; i += 42.6) { c.beginPath(); c.moveTo(i, 14); c.lineTo(i + 21.3, 114); c.moveTo(i + 21.3, 14); c.lineTo(i, 114); c.stroke(); } }      // tubolare chiaro a croci, anni 60 e 70
], CENTRO = [1, 2, 0, 1, 2], FUORI = [0, 3, 6, 0, 4, 5, 3, 6, 0, 1];
export const ringhiere = trama => DISEGNI.map(d => trama(d, 1));
/** Stessa proprietà, stesso disegno: dipende dal punto in cui comincia la cancellata, a passi di 30 m, così i tratti spezzati di un recinto restano uguali. */
export const qualeRinghiera = (a, b, centro) => { const x = Math.round((a[0] + b[0]) / 60), z = Math.round((a[1] + b[1]) / 60), n = Math.abs(Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) >>> 3, l = centro(a[0], a[1]) ? CENTRO : FUORI; return l[n % l.length]; };
