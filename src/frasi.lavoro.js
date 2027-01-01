// Le frasi in viterbese mentre si carica: disegnate fuori dal filo principale, così scorrono anche quando il caricamento lo tiene occupato.
// Una frase diventa la successiva cambiando una lettera per volta; pesca sempre frasi nuove evitando le ultime 80 già viste.
const ULTIMA = ['le facjole colle sasse,', 'le carabbinière colle baffe'], PASSO = 34, POSA = 1500;
let cv, cx, W = 0, A = 0, D = 1, frasi = [], ora = null, verso = null, i = 0, fine = false, detto = false, calmo = false, timer = 0, corpo = 30, viste = new Set(), metaFine = null;
const pari = (a, b) => a[0] === b[0] && a[1] === b[1], righe = t => { const [a, b, c, d] = t.split(' '); return [`le ${a} colle ${b}`, `e le ${c} colle ${d}`]; };
const pesca = () => {
  if (!frasi.length) return null;
  if (viste.size >= Math.max(1, frasi.length - 5)) viste.clear();
  let k = 0;
  for (let t = 0; t < 30; t++) { k = Math.random() * frasi.length | 0; if (!viste.has(k)) break; }
  viste.add(k); postMessage({ visto: k });
  return righe(frasi[k]);
};
/** Testo in cui le prime n lettere sono già della frase nuova: si scorre la prima riga, poi la seconda. */
function misto(n) { const o = []; for (let r = 0; r < 2; r++) { const L = Math.max(ora[r].length, verso[r].length), k = Math.max(0, Math.min(L, n)); o.push(verso[r].slice(0, k) + ora[r].slice(k)); n -= L; } return o; }
/** Corpo unico per tutte le frasi: quello che fa stare la riga più larga. Si ricalcola solo se cambia lo spazio, mai mentre il testo cambia. */
function misura() {
  const largo = t => cx.measureText(t.replace(/ż/g, 'z')).width; cx.font = '900 100px Londrina'; const m = Math.max(...[ULTIMA, ...frasi.map(righe)].flat().map(largo)) * 1.04;   // 4% di margine per le parole a metà fra una frase e l'altra
  corpo = Math.floor(Math.min(36, A / 2.5, W / m * 100) * 2) / 2;
}
function scrivi(t, r, x, y, viva) { // la z col punto non è nel carattere: si disegna la z e sopra il suo punto
  for (const [k, ch] of [...t].entries()) { const z = ch === 'ż', c = z ? 'z' : ch, w = cx.measureText(c).width; cx.fillStyle = k === viva ? '#f2b72f' : '#f4ead8'; cx.fillText(c, x, y); if (z) { cx.beginPath(); cx.arc(x + w / 2, y - corpo * .66, corpo * .065, 0, 7); cx.fill(); } x += w; } }
function disegna(R, n = -1) {
  if (!W) return; cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, A); cx.font = `900 ${corpo}px Londrina`;
  const L = verso ? Math.max(ora[0].length, verso[0].length) : 0; R.forEach((t, r) => scrivi(t, r, 0, corpo * (1 + r * 1.16), n < 0 ? -1 : r ? n - L - 1 : n - 1)); }
function passo() {
  clearTimeout(timer); if (!ora) return;
  if (!verso) { if (fine) { const f_ = metaFine || ULTIMA; if (pari(ora, f_)) { if (!detto) { detto = true; postMessage('finita'); } return; } verso = f_; } else verso = pesca(); i = 0; if (!verso) return; }
  if (fine && verso !== (metaFine || ULTIMA)) { ora = misto(i); verso = metaFine || ULTIMA; i = 0; }
  const tot = Math.max(ora[0].length, verso[0].length) + Math.max(ora[1].length, verso[1].length);
  if (calmo) i = tot; else do i++; while (i < tot && pari(misto(i), misto(i - 1)));   // le lettere uguali si saltano: ogni scatto cambia davvero qualcosa
  if (i >= tot) { ora = verso; verso = null; disegna(ora); timer = setTimeout(passo, fine ? 0 : calmo ? 3500 : POSA); return; }
  disegna(misto(i), i); timer = setTimeout(passo, fine ? PASSO * .7 : PASSO);
}
onmessage = async e => { const m = e.data;
  if (m.tela) { cv = m.tela; cx = cv.getContext('2d'); calmo = m.calmo; if (Array.isArray(m.viste)) viste = new Set(m.viste); const f = new FontFace('Londrina', `url(${m.carattere})`, { weight: '900' });
    const [, j] = await Promise.all([f.load().then(q => self.fonts?.add(q)).catch(() => {}), fetch(m.frasi).then(r => r.json()).catch(() => [])]); frasi = j; if (W) misura(); metaFine = Math.random() < .15 ? ULTIMA : (pesca() || ULTIMA); ora = fine ? metaFine : pesca() || metaFine; disegna(ora); timer = setTimeout(passo, POSA); }
  if (m.w) { W = m.w; A = m.h; D = m.d; if (cv) { cv.width = Math.round(W * D); cv.height = Math.round(A * D); if (ora) { misura(); disegna(verso ? misto(i) : ora, verso ? i : -1); } } }
  if (m.fine) { fine = true; passo(); } };
