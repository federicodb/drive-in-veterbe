// Entry point Viterbo 2027: avvio automatico sulla vera Viterbo da OpenStreetMap,
// mappa interattiva di partenza, luoghi celebri e ciclo ora solare.
import { start, precarica } from './play.js';
import { parse } from './real.js';
import { heavens, romeHour } from './day.js';
import { calendario, PERIODI } from './stagioni.js';
import { loadCarta } from './carta.js';
import { trascina } from './nebbia.js';
import { fetchRealViterbo, VITERBO_LANDMARKS, cacheGet, cachePut } from './osm.js';

const $ = i => document.getElementById(i);
// In sviluppo ogni salvataggio ricaricava il gioco a chi stava giocando: ora si avvisa e si ricarica quando si vuole (tasto sull'avviso, o F5)
import.meta.hot?.on('vite:beforeFullReload', () => { if (!document.getElementById('nuova-versione')) { const b = document.createElement('button'); b.id = 'nuova-versione'; b.textContent = 'Versione aggiornata: ricarica'; b.style.cssText = 'position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:999;padding:8px 14px;border:0;border-radius:10px;background:#e07a2f;color:#fff;font:600 14px inherit;cursor:pointer'; b.onclick = () => location.reload(); document.body.append(b); } return new Promise(() => {}); });      // una promessa che non si compie mai ferma la ricarica senza errori
let g = null, pick = null; const view = { x: 0, z: 0, s: 1 };

// ---- Mappa 2D interattiva nel menu
const cv = $('map'), cx = cv.getContext('2d');
function draw() {
  if (!g) return;
  const c = g.city, d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (!w) return;
  if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  cx.setTransform(d, 0, 0, d, 0, 0);
  cx.fillStyle = '#1b1e25';
  cx.fillRect(0, 0, w, h);

  if (g.nebbia) {   // la stessa carta della schermata di pausa: si parte solo da dove si è già stati
    g.nebbia.disegna(cx, w, h, view, { luoghi: self.__g?.segnali.luoghi, scelto: pick });
    const q = g.nebbia.frazione * 100; $('scoperta').textContent = `Scoperta il ${q.toFixed(q < 10 ? 1 : 0).replace('.', ',')}% della città. Il resto si svela girando.`; return;
  }
  const X = x => (x - view.x) * view.s + w / 2;
  const Z = z => (z - view.z) * view.s + h / 2;
  const vis = p => p.some(q => { const a = X(q[0]), b = Z(q[1]); return a > -60 && b > -60 && a < w + 60 && b < h + 60; });
  const path = p => { cx.beginPath(); p.forEach((q, i) => cx[i ? 'lineTo' : 'moveTo'](X(q[0]), Z(q[1]))); };

  cx.fillStyle = '#313744';
  if (view.s > .06) for (const p of c.polys) if (vis(p)) { path(p); cx.fill(); }

  cx.lineCap = cx.lineJoin = 'round';
  for (const r of c.roads) if (r.p.length > 60 || vis(r.p) || r.p.length < 4) {
    if (view.s < .12 && !r.car) continue;
    path(r.p);
    cx.strokeStyle = r.car ? '#b7c0cf' : '#737d8f';
    cx.lineWidth = Math.max(r.car === false ? .8 : 1.3, r.w * view.s);
    cx.stroke();
  }

  if (view.s > 1.0) {
    cx.fillStyle = '#f5f1ea';
    cx.font = '600 12px Barlow, sans-serif';
    cx.textAlign = 'center';
    const seen = new Set();
    for (const r of c.roads) if (r.n && !seen.has(r.n)) {
      const m = r.p[Math.floor(r.p.length / 2)], a = X(m[0]), b = Z(m[1]);
      if (a > 50 && a < w - 50 && b > 14 && b < h - 8) {
        seen.add(r.n);
        cx.strokeStyle = 'rgba(18, 20, 26, .9)'; cx.lineWidth = 3;
        cx.strokeText(r.n, a, b); cx.fillText(r.n, a, b);
      }
      if (seen.size > 14) break;
    }
  }

  if (pick) {
    const a = X(pick[0]), b = Z(pick[1]);
    cx.fillStyle = '#e07a38';
    cx.beginPath(); cx.arc(a, b - 12, 8, Math.PI * .85, Math.PI * 2.15); cx.lineTo(a, b); cx.closePath(); cx.fill();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(a, b - 12, 3, 0, 7); cx.fill();
  }
}

const zoom = trascina(cv, view, draw, (x, z) => choose(x, z), .1);
$('zi').onclick = () => zoom(1.5);
$('zo').onclick = () => zoom(1 / 1.5);

function choose(x, z, name) {
  if (!g) return;
  if (g.nebbia && !g.partita.libero && !g.nebbia.visto(x, z)) { $('where').textContent = (name || 'Questa zona') + ': non ancora scoperta, raggiungila giocando'; draw(); return; }
  pick = [x, z];
  const r = g.city.nearRoad(x, z);
  $('where').textContent = 'Partenza: ' + (name || (r && r.d < 40 && r.r.n) || 'punto sulla mappa');
  draw();
  $('invito').textContent = 'Un attimo, ci arriviamo…';
  setTimeout(() => { g.spawn(x, z); $('invito').textContent = INVITO; invita(); }, 25);
}

$('find').onchange = e => {
  const v = e.target.value.trim().toLowerCase();
  const p = v && (g.city.places.find(q => q[0].toLowerCase() === v) || g.city.places.find(q => q[0].toLowerCase().includes(v)));
  if (p) {
    view.x = p[1]; view.z = p[2];
    if (g.city.real) view.s = Math.max(view.s, 1.3);
    choose(p[1], p[2], p[0]);
  } else if (v) $('where').textContent = 'Nessun luogo trovato con questo nome';
};

// ---- Ora del giorno
const fmt = h => { const m = Math.round(h * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
function sunTimes() {
  let up = '', dn = '', a = heavens(0).sun.y;
  for (let m = 5; m <= 1440; m += 5) {
    const b = heavens(m / 60).sun.y;
    if (a < -.0145 && b >= -.0145) up = fmt(m / 60);
    if (a >= -.0145 && b < -.0145) dn = fmt(m / 60);
    a = b;
  }
  return `Alba ${up} · Tramonto ${dn}`;
}
const mostraGiorno = () => { $('sunt').textContent = sunTimes(); $('giorno').value = calendario.iso; const k = Object.keys(PERIODI).find(k => calendario.scelta.slice(5) === PERIODI[k]); $('periodo').value = calendario.scelta === 'oggi' ? 'oggi' : k || 'data'; };
mostraGiorno(); calendario.cambia(mostraGiorno);
$('periodo').onchange = e => { const k = e.target.value; if (k === 'data') { $('giorno').focus(); try { $('giorno').showPicker(); } catch { /* si scrive a mano */ } } else k === 'oggi' ? calendario.scegli('oggi') : calendario.periodo(k); };
$('giorno').onchange = e => { if (e.target.value && e.target.validity.valid) calendario.scegli(e.target.value); };

const showH = () => { if (!g) return; $('hh').textContent = fmt(g.day.h); $('hour').value = g.day.h; };
$('hour').oninput = e => { if (!g) return; g.day.set(+e.target.value); $('hh').textContent = fmt(g.day.h); };
$('now').onclick = () => { calendario.scegli('oggi'); $('rate').value = '1'; if (!g) return; g.day.speed = 1; g.day.set(romeHour()); g.day.adesso = true; showH(); };
$('rate').onchange = e => { if (!g) return; g.day.speed = +e.target.value; g.day.adesso = g.day.speed === 1 && calendario.scelta === 'oggi' && Math.abs(g.day.h - romeHour()) < .1; };
setInterval(() => { if (g && !g.mode && document.activeElement !== $('hour')) showH(); }, 500);

// ---- Luoghi celebri di Viterbo
function buildLandmarkChips() {
  const wrap = $('landmarks');
  wrap.replaceChildren();
  if (!g || !g.city.real || !g.city.project) return;
  for (const lm of VITERBO_LANDMARKS) {
    const [x, z] = g.city.project(lm.lat, lm.lon);
    if (Math.abs(x) > g.city.ext || Math.abs(z) > g.city.ext) continue;
    const bt = document.createElement('button');
    bt.className = 'chip';
    bt.textContent = lm.name; if (g.nebbia && !g.partita.libero && !g.nebbia.visto(x, z)) { bt.disabled = true; bt.title = 'Da scoprire'; }
    bt.onclick = () => {
      view.x = x; view.z = z; view.s = Math.max(view.s, 1.35);
      choose(x, z, lm.name);
    };
    wrap.appendChild(bt);
  }
}

// ---- Copertina: un tasto per giocare subito, i modi di muoversi, tre fogli che si aprono di lato
const FOGLI = ['panel', 'opts', 'crediti'], MODI = { piedi: 'a piedi', moto: 'in moto', bici: 'in bici', auto: 'in auto', gatto: 'da gatto', drone: 'in volo' }, INVITO = $('invito').textContent;
function apriFoglio(id) {
  for (const f of FOGLI) { const su = f === id && $(f).hidden; $(f).hidden = !su; document.querySelector(`#voci [data-f=${f}]`).setAttribute('aria-expanded', su); }
  $('menu').classList.toggle('aperto', FOGLI.some(f => !$(f).hidden)); if (id === 'panel') draw();
}
for (const b of document.querySelectorAll('#voci button')) b.onclick = () => apriFoglio(b.dataset.f);
for (const b of document.querySelectorAll('.foglio .chiudi')) b.onclick = () => { const id = b.closest('.foglio').id; apriFoglio(id); document.querySelector(`#voci [data-f=${id}]`).focus(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('menu').hidden) { const f = FOGLI.find(f => !$(f).hidden); if (f) apriFoglio(f); } });
for (const b of document.querySelectorAll('#signs .sg')) {
  const su = () => { $('invito').textContent = b.classList.contains('chiusa') ? 'Questo lo vinci con una sfida.' : b.dataset.t; }, giu = () => { $('invito').textContent = INVITO; };
  b.addEventListener('pointerenter', su); b.addEventListener('focus', su); b.addEventListener('pointerleave', giu); b.addEventListener('blur', giu);
}
/** Come si riparte: l'ultimo mezzo usato, se è ancora a disposizione, e il punto scelto. */
function ultimo() { const m = g?.memoria?.d.modo; return m && !g.chiusa?.(m) ? m : 'piedi'; }
function invita() {
  const gia = !!g?.memoria?.d.modo, via = $('where').textContent.replace(/^.*?: /, '');
  $('gioca').querySelector('b').textContent = gia ? 'Riprendi' : 'Gioca'; $('scorcio').textContent = g?.scorci?.nome || ''; $('gioca-da').textContent = `${MODI[ultimo()]}, da ${via}`;
}
$('gioca').onclick = () => { if (g) g.cambia(ultimo()); };

/** L'ora più bella del giorno scelto: il sole basso del pomeriggio, a circa undici gradi. */
function oraBella() { for (let m = 1260; m > 720; m -= 5) if (heavens(m / 60).sun.y > .19) return m / 60; return 15; }

// ---- Boot
async function boot(data, h) {
  for (const b of document.querySelectorAll('.sg')) b.disabled = true;
  g = await start(data);
  g.day.speed = +$('rate').value; g.day.set(h ?? romeHour()); g.day.adesso = calendario.scelta === 'oggi' && g.day.speed === 1 && h === undefined;
  g.onmenu = () => setTimeout(() => { showH(); buildLandmarkChips(); draw(); invita(); }, 20);

  const c = g.city;
  Object.assign(view, { x: 0, z: 0, s: Math.min(cv.clientWidth || 400, cv.clientHeight || 220) / (2 * Math.min(c.ext, c.real ? 420 : 125)) });

  // Punto di partenza predefinito: Piazza del Plebiscito o Fontana Grande
  if (c.real && c.project) {
    const [px, pz] = c.project(VITERBO_LANDMARKS[0].lat, VITERBO_LANDMARKS[0].lon);
    pick = [px, pz]; view.x = px; view.z = pz;
    $('where').textContent = 'Partenza: ' + VITERBO_LANDMARKS[0].name;
    if (g.nebbia && !g.nebbia.visto(px, pz)) g.nebbia.scopri(px, pz, 110);
    const q = g.memoria.d.dove; if (g.nebbia && q && g.nebbia.visto(q.x, q.z)) { pick = [q.x, q.z]; view.x = q.x; view.z = q.z; $('where').textContent = 'Riparti da dove eri: ' + (q.n || 'punto sulla mappa'); g.spawn(q.x, q.z); } else g.spawn(px, pz);
  } else {
    const p = c.places[0];
    if (p) { pick = [p[1], p[2]]; $('where').textContent = 'Partenza: ' + p[0]; }
  }

  $('names').replaceChildren(...c.places.slice(0, 1500).map(p => {
    const o = document.createElement('option'); o.value = p[0]; return o;
  }));

  $('src').textContent = data ? `${c.stats.edifici.toLocaleString('it')} edifici in scala reale.` : 'Mappa non disponibile: questo è il quartiere di prova.';
  $('back0').hidden = !data || !new URLSearchParams(location.search).has('debug'); $('btn-viterbo').hidden = !!data;
  buildLandmarkChips();
  showH();
  draw(); invita();
}

async function caricaViterbo() {
  try {
    for (const b of document.querySelectorAll('.sg')) b.disabled = true;
    $('load').hidden = false;
    document.querySelector('#load i').style.width = '18%';
    $('msg').textContent = 'Srotolo la mappa';
    precarica();
    const OSM_KEY = 'viterbo-osm-parsed-v1';
    const [parsed0, carta] = await Promise.all([
      cacheGet(OSM_KEY).catch(() => null).then(async c => c?.ways ? c : parse((await fetchRealViterbo(() => {})).text)),
      loadCarta()
    ]);
    if (parsed0 && !parsed0._cached) setTimeout(() => cachePut(OSM_KEY, { ...parsed0, _cached: 1 }).catch(() => {}), 3000);
    $('msg').textContent = 'Srotolo la mappa';
    document.querySelector('#load i').style.width = '40%';
    await new Promise(r => setTimeout(r, 15));
    const parsed = parsed0;
    parsed.carta = carta;
    await boot(parsed, g && !g.day.adesso ? g.day.h : calendario.scelta === 'oggi' ? undefined : oraBella());
  } catch (err) {
    console.warn('Mappa non caricata:', err);
    // se la mappa c'è ma si rompe altro, si dice quale errore è: il quartiere di prova lo nasconderebbe
    if (!/fetch|network|\b[45]\d\d\b/i.test(err.message)) { $('msg').textContent = 'Errore: ' + err.message; throw err; }
    await boot(null);
    $('src').textContent = 'Mappa di Viterbo non raggiungibile (' + err.message + '): intanto c’è il quartiere di prova.';
  }
}

$('btn-viterbo').onclick = () => caricaViterbo();
$('back0').onclick = () => boot(null);
new ResizeObserver(draw).observe(cv);

// Una sola Viterbo, tutta costruita con la stessa carta: centro e periferia insieme.
caricaViterbo();
