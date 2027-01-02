// Schermata di pausa: mappa scoperta, sfide, distintivi, garage. Il gioco è fermo finché è aperta.
import { detto } from './detti.js';
import { MEZZI, CLASSI, ABITI, PERSONE, PREMI, NOME_CLASSE } from './catalogo.js';
import { DISTINTIVI, MEDAGLIE, cronometro } from './partita.js';
import { mostraComandi } from './comandi.js';
import { NOMI_TIPO } from './sfide.js';
import { trascina } from './nebbia.js';
import { TINTE, FINITURE } from './vernice.js';
import { compenso } from './bottega.js';

const $ = i => document.getElementById(i), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }, esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const metri = m => m < 950 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km', num = v => String(Math.round(v * 10) / 10).replace('.', ','), esa = c => '#' + c.toString(16).padStart(6, '0');
const MOD = { notte: 'di notte', alba: 'all’alba', pioggia: 'sotto la pioggia' };

export function creaPlancia(g) {
  const { memoria, nebbia, partita, segnali, nav, city } = g, radice = $('plancia'), cv = $('pl-mappa'), cx = cv.getContext('2d'); let aperta = false, scheda = 'mappa', scelto = null, cerca = false, chiuse = null; const v = { x: 0, z: 0, s: .6 };
  const tela = (c, x) => { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) return null; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } x.setTransform(d, 0, 0, d, 0, 0); return [w, h]; };
  const officineMap = () => [g.elabora?.() && { ...g.elabora(), icona: 'B' }, g.tuning?.() && { ...g.tuning(), icona: 'M' }].filter(Boolean);
  let prenota = 0; const disegna = () => { if (prenota) return; prenota = requestAnimationFrame(() => { prenota = 0; if (!aperta || scheda !== 'mappa') return; const q = tela(cv, cx); if (!q) return; const s = g.stato(), c = partita.corso; nebbia.disegna(cx, q[0], q[1], v, { luoghi: segnali.luoghi.concat(officineMap()), io: s.io, linea: s.linea, tappe: c && !c.esito && !c.s.nascosta ? c.s.tappe : null, fatte: s.fatte, scelto: scelto && [scelto.x, scelto.z] }); }); };
  const zoom = trascina(cv, v, disegna, (x, z) => { const cand = officineMap().concat(segnali.luoghi.filter(q => nebbia.visto(q.x, q.z))); const l = cand.map(q => [Math.hypot(q.x - x, q.z - z), q]).sort((a, b) => a[0] - b[0])[0]; if (l && l[0] < 18 / v.s) scelto = { x: l[1].x, z: l[1].z, n: l[1].n }; else { const r = city.nearRoad(x, z, q => q.n), noto = nebbia.visto(x, z); scelto = { x, z, n: noto ? r && r.d < 50 && r.r.n || 'Punto sulla mappa' : 'Zona ancora da scoprire' }; } puntina(); disegna(); }, .13, 5);
  $('pl-piu').onclick = () => zoom(1.5); $('pl-meno').onclick = () => zoom(1 / 1.5); $('pl-io').onclick = () => { const s = g.stato(); v.x = s.io.x; v.z = s.io.z; v.s = 1; disegna(); }; new ResizeObserver(disegna).observe(cv);
  // Scorciatoie rapide sulla mappa grande: centra subito su B (Bannella) o M (Mac O' Torso)
  const ctrlMap = $('pl-io')?.parentElement;
  if (ctrlMap && !ctrlMap.querySelector('[data-off-pin]')) {
    for (const [ico, col, get] of [['B', '#f0561d', () => g.elabora?.()], ['M', '#1b5fc9', () => g.tuning?.()]]) {
      const bt = el('button', '', ico); bt.type = 'button'; bt.dataset.offPin = ico;
      bt.title = ico === 'B' ? 'Centra su Officina Bannella' : "Centra su Mac O' Torso — Tuning & Detailing";
      bt.style.cssText = `background:${col};color:#fff;font-weight:800;border-color:rgba(255,255,255,.65)`;
      bt.onclick = () => { const o = get(); if (!o) return; v.x = o.x; v.z = o.z; v.s = 1.1; scelto = { x: o.x, z: o.z, n: o.n }; puntina(); disegna(); };
      ctrlMap.appendChild(bt);
    }
  }
  function puntina() { const b = $('pl-scelta'); b.hidden = !scelto; if (!scelto) return; $('pl-nome').textContent = scelto.n; $('pl-vai').disabled = !!(partita.corso && !partita.corso.esito); $('pl-vai').textContent = partita.corso && !partita.corso.esito ? 'Sfida in corso' : 'Vai qui'; }
  $('pl-vai').onclick = () => { if (g.meta(scelto)) chiudi(); else g.nota('Non ci si arriva con questo mezzo'); };

  // ---- sfide
  /** Il percorso in piccolo: è lui che fa venire voglia. */
  function schizzo(c, s) { const x = c.getContext('2d'), q = tela(c, x); if (!q) return; let P = []; if (s.nascosta) P = [[s.parte.x, s.parte.z]]; else if (s.classe === 'drone') P = [s.parte, ...s.tappe].map(t => [t.x, t.z]); else { let a = s.parte; for (const t of s.tappe) { const r = nav.calcola(s.classe, a.x, a.z, t.x, t.z); if (r) for (let d = 0; d <= r.L; d += 6) P.push(nav.punto(r, d)); a = t; } } let a = 1e9, b = 1e9, A = -1e9, B = -1e9; for (const p of P) { a = Math.min(a, p[0]); A = Math.max(A, p[0]); b = Math.min(b, p[1]); B = Math.max(B, p[1]); }
    const w = { x: (a + A) / 2, z: (b + B) / 2, s: Math.min(1.1, (q[0] - 28) / (A - a || 1), (q[1] - 28) / (B - b || 1)) }; nebbia.disegna(x, q[0], q[1], w, { nebbia: false, nomi: false, linea: s.nascosta ? null : [P], tappe: s.nascosta ? null : s.tappe }); if (s.nascosta) { x.fillStyle = '#ffb84d'; x.font = '700 44px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.fillText('?', q[0] / 2, q[1] / 2 + 15); } }
  const guarda = new IntersectionObserver(l => { for (const q of l) if (q.isIntersecting) { guarda.unobserve(q.target); q.target.mezzo ? ritratto(q.target, q.target.mezzo) : setTimeout(() => schizzo(q.target, q.target.sfida)); } }, { root: null, rootMargin: '120px' });   // il disegno del percorso si fa solo quando la scheda si vede
  const mezzoDi = s => MEZZI[s.mezzo]?.nome || NOME_CLASSE[s.mezzo];
  function riga(s) {
    const e = el('article', 'sfida'), c = el('canvas', 'sf-mappa'), n = [metri(s.L), s.su + s.giu > 12 && (s.su > s.giu ? 'sale ' + s.su : 'scende ' + s.giu) + ' m', s.nuove > 15 && s.nuove + '% di strade nuove'].filter(Boolean).join(' · ');
    const m = el('div', 'sf-mezzo', `<canvas class="ritratto" width="1" height="1"></canvas><strong>${esc(mezzoDi(s))}</strong>${s.prestito ? '<small>in prestito</small>' : ''}`), t = el('div', 'sf-testo', `<p class="sf-tipo">${esc(s.servizio ? s.corpo + ' · missione ' + s.grado + ' di 3' : NOMI_TIPO[s.tipo])}${s.mod ? ' ' + MOD[s.mod] : ''}</p><h3>${esc(s.titolo)}</h3><p>${esc(s.testo)}</p><p class="sf-dati"><b class="sf-guadagno">Guadagni ${compenso(s, 'bronzo')}–${compenso(s, 'oro')} €</b> · ${n}</p>`);
    const f = el('div', 'sf-via', `<dl class="sf-tempi">${[['oro', s.tempi.oro], ['argento', s.tempi.argento], ['bronzo', s.tempi.limite]].map(q => `<div><dt title="Medaglia d’${q[0]}"><i class="md ${q[0]}"></i><span class="solo-voce">${q[0]}</span></dt><dd>${cronometro(q[1])}<b class="sf-euro">${compenso(s, q[0])} €</b></dd></div>`).join('')}</dl>`), b = el('button', 'bt', 'Comincia'); m.mezzo = s.mezzo;
    b.onclick = () => { chiudi(); partita.comincia(s); }; f.append(b); e.append(m, t, c, f); guarda.observe(c); guarda.observe(m); c.sfida = s; return e;
  }
  /** Riempie l'elenco fino a 8-12 sfide; con daCapo butta le vecchie. */
  async function altre(daCapo) { if (cerca) return; const L = $('pl-lista'); cerca = true; $('pl-altre').disabled = true; if (daCapo) memoria.d.proposte = []; if (!memoria.d.proposte.length) L.replaceChildren(el('p', 'pl-vuoto', 'Studio i percorsi nei dintorni…')); await new Promise(r => setTimeout(r, 30));
    try { await partita.sfide.tutte(g.stato().io, partita.miei(), s => { L.querySelector('.pl-vuoto')?.remove(); L.append(riga(s)); }, () => aperta); } finally { cerca = false; $('pl-altre').disabled = false; } if (!memoria.d.proposte.length) elenca([]); }
  function elenca(l) { $('pl-lista').replaceChildren(...(l.length ? l.map(riga) : [el('p', 'pl-vuoto', 'Qui attorno non c’è un percorso all’altezza: spostati un po’ e riprova.')])); }
  /** Missioni dei corpi: per ognuno la prossima, o una già fatta da rigiocare. Si preparano una alla volta, a schermata aperta. */
  async function servizio() {
    const L = $('pl-servizio'); if (servizio.va) return; servizio.va = true; try { const pos = g.stato().io; for (const k of partita.missioni.corpi) { if (!aperta) break; const s = await partita.missioni.prossima(k, pos); let e = L.querySelector(`[data-k=${k}]`); if (!e) { e = el('div'); e.dataset.k = k; L.append(e); } if (e.sfida !== s) { e.sfida = s; e.replaceChildren(...(s ? [riga(s)] : [])); } await new Promise(r => setTimeout(r)); } } finally { servizio.va = false; }
  }
  function sfide() {
    const c = partita.corso, m = memoria.d.medaglie; $('pl-medaglie').innerHTML = Object.keys(MEDAGLIE).map(k => `<span><i class="md ${k}"></i>${m[k]}</span>`).join(''); const a = $('pl-attiva'); a.hidden = !c || !!c.esito; if (c && !c.esito) { $('pl-attiva-nome').textContent = c.s.titolo + ' · ' + cronometro(c.t) + ' · vale fino a ' + compenso(c.s, 'oro') + ' €'; }
    $('pl-premio').hidden = !memoria.d.premio; if (memoria.d.proposte.length) elenca(memoria.d.proposte.slice(0, 12)); altre(false).then(servizio);
  }
  $('pl-altre').onclick = () => altre(true); $('pl-lascia').onclick = () => { partita.lascia(); sfide(); }; $('pl-riparti').onclick = () => { const s = partita.corso?.s; if (s) { chiudi(); partita.lascia(true); partita.comincia(s); } };

  // ---- distintivi
  function distintivi() { const x = partita.dati(), d = memoria.d, n = Object.keys(d.distintivi).length; $('pl-dist-n').textContent = n + ' di ' + DISTINTIVI.length; $('pl-dist').replaceChildren(...DISTINTIVI.map(b => { const ok = d.distintivi[b.id], [a, m] = b.q(d, x), k = Math.min(1, a / (m || 1)); return el('li', ok ? 'ok' : '', `<span class="gettone" style="--k:${k.toFixed(3)}"><b>${b.sigla}</b></span><strong>${b.nome}</strong><small>${b.come}${ok ? '' : `<br>${num(Math.min(a, m))} di ${num(m)}`}</small>`); })); const s = d.st, T = Object.values(s.km).reduce((a, b) => a + b, 0); $('pl-num').innerHTML = [['Percorsi', metri(T)], ['Velocità massima', s.vmax + ' km/h'], ['Volo più lungo', num(s.saltoMax) + ' s'], ['Fermate servite', s.soste]].map(q => `<div><dt>${q[0]}</dt><dd>${q[1]}</dd></div>`).join(''); }

  // ---- garage e guardaroba
  const campione = p => p.fam === 'abito' || p.tinte ? `<i class="stoffa" style="background:linear-gradient(${p.tinte.sopra != null ? esa(p.tinte.sopra) : '#7a7468'} 0 55%,${p.fascia ? esa(p.fascia) + ' 55% 64%,' : ''}${p.tinte.sotto != null ? esa(p.tinte.sotto) : '#38424f'} ${p.fascia ? 64 : 55}% 100%)"></i>` : '';
  // Una scheda sola per tutto: foto, famiglia, nome, due righe, tre barre, tasto. Sempre la stessa quantità di testo, anche per ciò che è ancora chiuso.
  const FAMIGLIE = [[/ Bannella Racing$/, 'Bannella Racing'], [/ dei Carabinieri$/, 'Carabinieri'], [/ della Polizia locale$/, 'Polizia locale'], [/ della Polizia$/, 'Polizia'], [/ dei Vigili del fuoco$/, 'Vigili del fuoco']], CORPO = { cc: 'Carabinieri', ps: 'Polizia', pl: 'Polizia locale', vf: 'Vigili del fuoco' };
  const testata = p => { const f = FAMIGLIE.find(q => q[0].test(p.nome)); return [f ? f[1] : p.servizio ? CORPO[p.servizio] : p.classe ? (p.elettrica || p.batteria ? 'Elettrica' : NOME_CLASSE[p.classe]) : p.tinte ? 'Abito' : 'Personaggio', f ? p.nome.replace(f[0], '') : p.nome]; };
  const PIANO = { ebike: 13, muscolare: 11, bmx: 10, monopattino: 16.7, skate: 12.4, pattini: 16.9 }, stringi = v => Math.max(.06, Math.min(1, v));      // barre indicative, per confrontare a colpo d'occhio: non sono misure
  const barre = (id, p) => p.classe ? [['Velocità', Math.sqrt((p.vmax || PIANO[id] || 12) / 90)], ['Scatto', Math.sqrt((p.elettrica?.a || p.spinta || (p.coppia || 1) / (p.massa || 1100) * 3300) / 24)], ['Tenuta', ((p.presa || 1) + (p.sterzo ? p.sterzo - 1 : 0) - (p.massa > 1700 ? .3 : 0)) / 2.3]].map(([n, v]) => `<span><i>${n}</i><b style="--v:${stringi(v).toFixed(2)}"></b></span>`).join('') : '';
  function voce(id, p, attivo, scegli, dono) {
    const seq = partita.ha(id) && g.legge.chiuso(id), ok = dono || partita.ha(id) && !seq, [fam, nome] = testata(p), T = memoria.d.st.km[id];
    const tasto = dono ? 'Prendi' : seq ? 'Torna fra ' + g.legge.manca(id) : ok ? p.classe ? attivo ? 'In uso' : 'Guida' : attivo ? 'Indossato' : p.tinte ? 'Indossa' : 'Scegli' : p.servizio ? 'Si ottiene in servizio' : p.prezzo ? 'Bannella, ' + p.prezzo + ' €' : p.scuderia ? 'Si vince con un oro' : 'Si vince nelle sfide';
    const b = el('button', 'voce' + (ok ? '' : ' chiusa'), `<canvas class="ritratto" width="1" height="1"></canvas>${campione(p)}<span class="fam">${esc(fam)}${T > 50 ? '<i>' + metri(T) + '</i>' : ''}</span><strong>${esc(nome)}</strong><small>${esc(p.nota)}</small>${p.classe ? '<span class="barre">' + barre(id, p) + '</span>' : ''}<span class="usa">${esc(!p.tinte && !p.classe && attivo ? 'In gioco' : tasto)}</span>`);
    b.setAttribute('aria-pressed', !!attivo); b.disabled = !ok; b.onclick = scegli; b.mezzo = id; guarda.observe(b); return b;
  }
  // La miniatura pronta la carica il browser, tutte insieme. Il disegno dal vivo serve solo ai mezzi riverniciati (e se manca il file): si fa in coda e prende il posto dell'immagine quando è finito.
  const coda = []; let lavora = false;
  function ritratto(b, id) {
    const c = b.querySelector('canvas'), u = g.foto?.(id); if (!u) return accoda(c, id);
    const im = new Image(480, 300); im.className = 'ritratto'; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.onerror = () => { im.onerror = null; im.replaceWith(c); accoda(c, id); }; im.src = u.url; c.replaceWith(im); if (u.tinta) accoda(c, id, im);
  }
  async function accoda(...q) {
    coda.push(q); if (lavora) return; lavora = true;
    while (coda.length && aperta) { const [c, id, im] = coda.shift(); let ok = false; try { ok = await g.ritratto(id, c); } catch (e) { console.warn('ritratto', id, e); } if (im) { if (ok && im.isConnected) im.replaceWith(c); } else if (!ok) c.remove(); await new Promise(r => setTimeout(r, 16)); }
    lavora = false; coda.length = 0;
  }
  function garage() {
    const s = memoria.d.scelte, bloc = (t, l) => { if (!l.length) return null; const e = el('section', 'gruppo', `<h3>${t}</h3>`), w = el('div', 'voci'); w.append(...l); e.append(w); return e; };
    const tutti = ['auto', 'moto', 'bici', 'drone'].flatMap(c => CLASSI[c]), uso = g.inUso(), primo = id => id === uso ? 0 : MEZZI[id].prezzo ? 1 : MEZZI[id].scuderia ? 2 : 3, ordina = l => l.sort((a, b) => primo(a) - primo(b)), miei = ordina(tutti.filter(partita.ha)), chiusi = ordina(tutti.filter(id => !partita.ha(id))), manca = f => chiusi.filter(id => f(MEZZI[id])).map(id => voce(id, MEZZI[id], false, () => {}));
    // prima ciò che si può guidare subito: un tocco e si è in sella
    const mezzo = id => voce(id, MEZZI[id], uso === id, async () => { chiudi(); await g.scegli(id, true); });
    const veste = (o, k) => Object.entries(o).sort((a, b) => partita.ha(b[0]) - partita.ha(a[0])).map(([id, p]) => voce(id, p, s[k] === id, () => { g.scegli(id); garage(); }));
    const guasta = g.danno?.(), rip = guasta && guasta.totale > .005 ? (() => { const e = el('section', 'gruppo', `<h3>Carrozzeria</h3>`), b = el('button', 'voce riga', `<strong>Ripara l’auto</strong><small>Danni ${Math.max(1, Math.round(guasta.totale * 100))}%: lamiera, vetri, fanali e motore</small>`); b.onclick = () => { g.ripara(); garage(); }; e.append(b); return e; })() : null;
    const officina = uso && MEZZI[uso] && g.telaio() ? (() => {
      const e = el('section', 'gruppo officina', `<h3>Vernicia: ${esc(MEZZI[uso].nome)}</h3>`), ora = g.vernici[uso], w = el('div', 'off'), c = el('canvas', 'ritratto'), t = el('div', 'off-scelte'), tinte = el('div', 'tinte'), fin = el('div', 'finiture'); c.width = c.height = 1;
      const metti = s => { g.vernicia(uso, s); garage(); }, premi = (b, si) => { b.type = 'button'; b.setAttribute('aria-pressed', si); return b; };
      for (const [n, k] of TINTE) { const b = premi(el('button', 'tinta'), ora?.c === k); b.style.setProperty('--c', esa(k)); b.title = n; b.setAttribute('aria-label', n); b.onclick = () => metti({ ...ora, c: k }); tinte.append(b); }
      for (const k in FINITURE) { const b = premi(el('button', 'fin', FINITURE[k][0]), (ora?.f || 'lucida') === k); b.onclick = () => metti({ ...ora, f: k }); fin.append(b); }
      if (ora) { const b = premi(el('button', 'fin', 'Torna all’originale'), false); b.onclick = () => metti(null); fin.append(b); }
      t.append(tinte, fin); w.append(c, t); e.append(w); ritratto(e, uso); return e;
    })() : null;
    const eb = (g.elabora?.() || g.tuning?.()) && (() => {
      const e = el('section', 'gruppo', '<h3>Officine · Collegamenti rapidi</h3>');
      const rigaOff = (icona, col, titolo, sub, dest) => {
        const w = el('div', 'voce riga'); w.style.cssText = 'display:flex;align-items:center;gap:10px;justify-content:space-between';
        const sx = el('div'); sx.style.cssText = 'display:flex;align-items:center;gap:10px;cursor:pointer;flex:1';
        const badge = el('span', '', icona); badge.style.cssText = `flex:0 0 28px;height:28px;border-radius:50%;background:${col};color:#fff;font:800 14px/28px Barlow,sans-serif;text-align:center;border:1.5px solid #fff`;
        const txt = el('div', '', `<strong>${titolo}</strong><small>${sub}</small>`);
        sx.append(badge, txt);
        sx.onclick = () => { if (g.meta(dest)) chiudi(); else g.nota('Non ci si arriva con questo mezzo'); };
        const dx = el('div'); dx.style.cssText = 'display:flex;gap:6px';
        const bNav = el('button', 'fin', 'Naviga'); bNav.onclick = ev => { ev.stopPropagation(); if (g.meta(dest)) chiudi(); else g.nota('Non ci si arriva con questo mezzo'); };
        const bVai = el('button', 'fin', 'Vai subito'); bVai.style.cssText = 'background:#f0561d;color:#fff;border-color:transparent';
        bVai.onclick = ev => { ev.stopPropagation(); g.vaiSubito?.(dest); chiudi(); };
        dx.append(bNav, bVai);
        w.append(sx, dx);
        return w;
      };
      if (g.elabora?.()) e.append(rigaOff('B', '#f0561d', 'Officina Bannella', 'Via San Biele · elaborazioni moto, scooter, bici e monopattini', g.elabora()));
      if (g.tuning?.()) e.append(rigaOff('M', '#1b5fc9', 'Mac O’ Torso — Tuning & Detailing', 'Via Igino Garbini · elaborazioni auto termiche & Hyper-EV, inverter 800V, batterie e detailing', g.tuning()));
      return e;
    })(); $('pl-garage').replaceChildren(...[rip, eb, officina, bloc('I tuoi mezzi', miei.map(mezzo)), bloc('Bannella Racing, da conquistare', manca(m => m.scuderia)), bloc('Mezzi da vincere nelle sfide', manca(m => !m.scuderia && !m.servizio)), bloc('Mezzi di servizio', manca(m => m.servizio)), bloc('Abiti', veste(ABITI, 'abito')), bloc('Personaggi', veste(PERSONE, 'persona'))].filter(Boolean)); $('pl-gar-n').textContent = PREMI.filter(p => memoria.d.sbloccati.includes(p.id)).length + ' di ' + PREMI.length + ' sbloccati';
  }

  // ---- risultato e scelta del premio
  function risultato(s, r) {
    apri('fine'); const p = memoria.d.premio; $('fi-medaglia').className = 'md grande ' + (r.ok ? r.medaglia : 'niente'); $('fi-titolo').textContent = r.ok ? MEDAGLIE[r.medaglia].nome + '!' : 'Non è andata'; $('fi-testo').textContent = r.ok ? s.titolo + ' in ' + cronometro(r.t) + (r.medaglia !== 'oro' ? '. Per l’oro servivano ' + cronometro(s.tempi.oro) : '') : r.perche; $('fi-detto').textContent = detto(r.ok ? 'vinta' : 'persa'); if (r.nuovo) $('fi-testo').textContent += '. Mezzo tuo: ' + MEZZI[r.nuovo].nome.toLowerCase() + ', nel garage'; $('fi-soldi').hidden = !r.ok; $('fi-soldi').textContent = r.ok ? '+' + r.soldi + ' €' : ''; $('fi-riprova').hidden = r.ok; $('fi-altre').hidden = false; premio(p);
  }
  function premio(p) { $('fi-premi').hidden = !p; if (!p) { $('fi-lista').replaceChildren(); $('fi-altre').disabled = false; return; } $('fi-altre').disabled = true; $('fi-invito').textContent = p.scelte.length > 1 ? 'Scegli una cosa da tenere' : 'Ecco cosa ti resta da sbloccare'; $('fi-lista').replaceChildren(...p.scelte.map(id => { const q = PREMI.find(k => k.id === id), b = voce(id, q, false, null, true); b.onclick = () => { const k = partita.riscatta(id); if (!k) return; g.scegli(id, true); $('fi-lista').replaceChildren(el('p', 'pl-vuoto', `<strong>${esc(k.nome)}</strong> è tuo. Lo ritrovi nel garage.`)); $('fi-invito').textContent = ''; $('fi-altre').disabled = false; }; return b; })); }
  $('pl-premio').onclick = () => { const p = memoria.d.premio; if (!p) return; mostra('fine'); $('fi-medaglia').className = 'md grande ' + p.medaglia; $('fi-titolo').textContent = 'Il tuo premio'; $('fi-detto').textContent = ''; $('fi-testo').textContent = p.titolo; $('fi-soldi').hidden = true; $('fi-riprova').hidden = true; premio(p); };
  $('fi-riprova').onclick = () => { chiudi(true); partita.riprova(); }; $('fi-altre').onclick = () => { partita.archivia(); mostra('sfide'); }; $('fi-gioca').onclick = () => chiudi();

  function mostra(t) { scheda = t; radice.dataset.scheda = t; for (const b of radice.querySelectorAll('[role=tab]')) { const si = b.dataset.t === t; b.setAttribute('aria-selected', si); b.tabIndex = si ? 0 : -1; } for (const s of radice.querySelectorAll('[data-s]')) s.hidden = s.dataset.s !== t; const x = partita.dati(); $('pl-perc').textContent = (x.scoperta * 100).toFixed(x.scoperta < .1 ? 1 : 0).replace('.', ',') + '%'; $('pl-luo').textContent = x.luoghi + ' di ' + x.luoghiTot; t === 'mappa' ? (puntina(), disegna()) : t === 'sfide' ? sfide() : t === 'distintivi' ? distintivi() : t === 'comandi' ? mostraComandi($('pl-comandi'), g.modo?.()) : t === 'garage' && garage(); }
  function apri(t = 'mappa') { if (!aperta) { aperta = true; radice.hidden = false; g.pausa(true); const s = g.stato(); v.x = s.io.x; v.z = s.io.z; v.s = .55; scelto = null; chiuse = document.activeElement; } mostra(t); radice.focus({ preventScroll: true }); }
  function chiudi(tieni) { if (!aperta) return; if (scheda === 'fine' && !tieni) partita.archivia(); aperta = false; radice.hidden = true; g.pausa(false); if (!matchMedia('(pointer:coarse)').matches) { chiuse?.blur?.(); if (document.activeElement && radice.contains(document.activeElement)) document.activeElement.blur(); } }
  for (const b of radice.querySelectorAll('[role=tab]')) b.onclick = () => { if (scheda === 'fine') { if (memoria.d.premio) return; partita.archivia(); } mostra(b.dataset.t); }; $('pl-chiudi').onclick = () => chiudi();
  radice.addEventListener('keydown', e => { const T = [...radice.querySelectorAll('[role=tab]')], i = T.indexOf(document.activeElement); if (i >= 0 && /ArrowLeft|ArrowRight/.test(e.code)) { e.preventDefault(); const n = T[(i + (e.code === 'ArrowRight' ? 1 : -1) + T.length) % T.length]; n.click(); n.focus(); } });
  return { apri, chiudi, risultato, premio, disegna, get aperta() { return aperta; }, get scheda() { return scheda; }, commuta(t) { aperta && scheda === t ? chiudi() : apri(t); } };
}
