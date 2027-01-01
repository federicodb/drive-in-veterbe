// Mezzi pubblici: autobus Francigena e Cotral e treni, con percorsi e orari veri (viterbo-orari.json, tools/carta/orari.py).
// L'orologio del gioco decide che corsa passa; il mezzo poi si muove a velocità reale. Alla fermata si aspetta (il tempo corre), si sale, si scende.
// STIMATI: passaggio alle fermate intermedie (24 km/h dall'ingresso nell'area), sosta alle paline.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './city.js';
import { creaFerrovia } from './ferrovia.js';

const $ = i => document.getElementById(i), V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (x, a, b) => x < a ? a : x > b ? b : x, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const TIPO = { feriale: 'f', sabato: 's', festivo: 'd' }, ora = m => { m = Math.round((m % 1440 + 1440) % 1440); return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }, ATT = 400;      // metri al minuto
const COL = { F: 0xf0efe9, C: 0x2c62a4 }, bello = s => (s || '').split('|').pop().split('#')[0].trim();

export async function creaTrasporti({ city, world, RAPIER, fix, mobile, traffico, scene, day, P, note, snd, camera }) {
  const [dati, orari] = await Promise.all(['trasporti', 'orari'].map(n => fetch(`${import.meta.env?.BASE_URL ?? '/'}data/viterbo-${n}.json`).then(r => r.ok ? r.json() : null).catch(() => null))); if (!dati || !orari) return null;
  const F = creaFerrovia({ dati, city, world, RAPIER, fix, mobile }); scene.add(F.root);

  // ---------- passaggio a livello: la via che lo attraversa e i suoi rossi
  for (const X of F.passaggi) { const n = city.nearRoad(X.x, X.z, r => r.car); if (!n || n.d > 6) continue; const a = n.r.p, i = a.findIndex((p, k) => k + 1 < a.length && (() => { const q = a[k + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = ((X.x - p[0]) * (q[0] - p[0]) + (X.z - p[1]) * (q[1] - p[1])) / l; return t > -1 && t < l + 1; })()), p = a[Math.max(0, i)], q = a[Math.max(0, i) + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    F.barriere(X, { u, w: n.r.w, o: n.r.o || 0 }); const G = { pl: X };
    for (const d of [1, -1]) { const x = X.x - u[0] * d * 6.5, z = X.z - u[1] * d * 6.5; let b = null; for (const e of traffico.E) { if (e.ux * u[0] * d + e.uz * u[1] * d < .85) continue; const t = cl((x - e.a[0]) * e.ux + (z - e.a[1]) * e.uz, 0, e.L), D = Math.hypot(e.a[0] + e.ux * t - x, e.a[1] + e.uz * t - z); if (D < 4 && (!b || D < b.D)) b = { e, t, D }; } if (b && !b.e.sem) b.e.sem = { t: b.t, G, f: 0 }; } }

  // ---------- treni
  const PR = dati.stazioni['Porta Romana'], PF = dati.stazioni['Porta Fiorentina'], sDi = (l, q) => { let b = 0, bd = 1e9; l.p.forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; b = l.S[i]; } }); return b; };
  const L = F.L, sPR = sDi(L.FL3, PR.find(q => q.n === '2').q), sPF = L.FL3.tot, NOMI = { PR: 'Viterbo Porta Romana', PF: 'Viterbo Porta Fiorentina', RV: 'Viterbo Viale Trieste' };
  const gal = k => { const l = L[k]; let o = [], a = -1; l.g.forEach((v, i) => { if (v && a < 0) a = i; if (!v && a >= 0) { o.push((l.S[a] + l.S[i]) / 2); a = -1; } }); return o; }, G3 = gal('FL3');      // le due gallerie, a sud e sotto piazza Crispi
  const FL = F.convoglio('FL3', sPF, -1), VA = F.convoglio('VA', 0, 1), RV = F.convoglio('RV', L.RV.tot - 46, -1), conv = { FL3: FL, VA, RV };
  const t_ = { x: 0, y: 0, z: 0 }, lontano = (c, s, px, pz) => { F.punto(c.l, s, t_); return Math.hypot(t_.x - px, t_.z - pz) > 230; };
  let px = 0, pz = 0;
  function posa(c, s, dir) { if (!c.fuori && c.d < 230 && !c.corsa || !lontano(c, s, px, pz) && !(c.l.g[Math.min(c.l.g.length - 1, s / 4 | 0)])) return false; c.s = s; c.dir = dir; c.v = 0; c.fuori = false; c.fermate = []; c.sosta = 0; return true; }
  const FUORI = 1e9;
  /** Fa partire una corsa; da: punto da cui il convoglio entra in scena (assente: dal fondo della linea). */
  function parte(e, da) {
    const c = conv[e.l]; if (c.corsa || c.passeggero) return false;
    if (e.l === 'FL3') {
      if (e.v === 'nord') { if (!posa(c, da ?? -c.LUNG / 2, 1)) return false; c.v = 14; c.fermate = [{ s: sPR, k: 'PR', dura: e.pf == null && !/Fiorentina/.test(e.nome) ? 25 : 28 }, { s: sPF, k: 'PF', dura: FUORI, fine: true }]; }
      else { if (da !== undefined) { if (!posa(c, da, -1)) return false; c.v = 14; } else if (Math.abs(c.s - sPF) > 5 || c.fuori) { if (!posa(c, sPF, -1)) return false; } c.dir = -1; c.fermate = [{ s: sPR, k: 'PR', dura: 28 }]; if (c.s < sPR + 5) c.fermate = []; }
    } else { const sv = e.l === 'RV', casa = sv ? L.RV.tot - 46 : 0, esce = sv ? -1 : 1, st = sv ? 'RV' : 'PF';
      if (e.v === 'giu') { if (!posa(c, da ?? (esce > 0 ? c.l.tot + c.LUNG / 2 : -c.LUNG / 2), -esce)) return false; c.v = 14; c.fermate = [{ s: casa, k: st, dura: FUORI, fine: true }]; }
      else { if (Math.abs(c.s - casa) > 5 || c.fuori) if (!posa(c, casa, esce)) return false; c.dir = esce; c.fermate = []; } }
    c.fermate = c.fermate.filter(f => (f.s - c.s) * c.dir > 5); c.corsa = e; return true;
  }
  const arrivo = (e, st) => e.l === 'FL3' ? st === 'PR' ? e.pr ?? (e.v === 'nord' ? e.pf - 6 : e.pf + 5) : e.v === 'sud' ? e.pf : null : st === (e.l === 'RV' ? 'RV' : 'PF') && e.v === 'su' ? e.a : null;      // partenze utili da una stazione
  const inizio = e => e.l === 'FL3' ? e.v === 'nord' ? [e.pr ?? e.pf - 6, 78] : [e.pf ?? e.pr - 5, 0] : e.v === 'su' ? [e.a, 0] : [e.a, e.l === 'VA' ? 85 : 110];      // minuto e secondi veri di anticipo
 
  // ---------- autobus: ogni percorso con le sue paline
  const nomi = dati.fermate.map(f => [f[0], f[1], f[2]]), linee = orari.bus.map(b => {
    const S = [0]; for (let i = 1; i < b.p.length; i++) S.push(S[i - 1] + Math.hypot(b.p[i][0] - b.p[i - 1][0], b.p[i][1] - b.p[i - 1][1])); const o = { ...b, S, tot: S.at(-1), ultimo: b.n.split(/→|-/).pop().trim(), paline: [] };
    for (const f of b.g === 'C' && b.f.length > 2 ? b.f.map(f => [bello(f[0]), f[1], f[2]]) : nomi) { let m = null; for (let i = 0; i + 1 < b.p.length; i++) { const a = b.p[i], c = b.p[i + 1], l = S[i + 1] - S[i] || 1, ux = (c[0] - a[0]) / l, uz = (c[1] - a[1]) / l, t = cl((f[1] - a[0]) * ux + (f[2] - a[1]) * uz, 0, l), dx = f[1] - a[0] - ux * t, dz = f[2] - a[1] - uz * t, d = Math.hypot(dx, dz), destra = -dx * uz + dz * ux; if (d < 13 && destra > -3 && (!m || d < m.d)) m = { d, s: S[i] + t, x: f[1], z: f[2], n: f[0] || city.nearRoad(f[1], f[2], r => r.n)?.r.n || 'Fermata' }; } if (m) o.paline.push(m); }
    o.paline.sort((a, b) => a.s - b.s); o.paline = o.paline.filter((f, i, l) => !i || f.s - l[i - 1].s > 25); return o; });
  // dentro le mura, fra i vicoli, passano pulmini: la linea che percorre almeno 60 m di vie strette del centro è servita da un mezzo corto
  for (const b of linee) { let m = 0; if (city.inCentro) for (let i = 1; i < b.p.length; i++) { const n = Math.ceil((b.S[i] - b.S[i - 1]) / 8) || 1; for (let k = 0; k < n; k++) { const x = b.p[i - 1][0] + (b.p[i][0] - b.p[i - 1][0]) * k / n, z = b.p[i - 1][1] + (b.p[i][1] - b.p[i - 1][1]) * k / n; if (city.inCentro(x, z) && (city.nearRoad(x, z, r => r.car)?.r.w ?? 9) < 6) m += (b.S[i] - b.S[i - 1]) / n; } } b.stretti = m; b.corto = b.g === 'F' && m > 60; }
  const fermate = []; for (const b of linee) for (const f of b.paline) { let k = fermate.find(q => Math.hypot(q.x - f.x, q.z - f.z) < 9); if (!k) fermate.push(k = { x: f.x, z: f.z, n: f.n, l: [] }); k.l.push([b, f.s]); }
  for (const b of linee) if (/^Viterbo/i.test(b.ultimo) && b.paline.length) b.ultimo = b.paline.at(-1).n;
  // paline: sul marciapiede più vicino al punto rilevato, col cartello verso chi arriva (forma STIMATA)
  { const g = []; const pezzo = (w, h, d, x, y, z, c) => { const q = new THREE.BoxGeometry(w, h, d).translate(x, y, z), n = q.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.push(q); };
    pezzo(.055, 2.75, .055, 0, 1.375, 0, '#6d7275'); pezzo(.46, .5, .03, .26, 2.45, 0, '#1f4f8c'); for (const z of [.017, -.017]) { pezzo(.3, .2, .006, .26, 2.48, z, '#f3f2ec'); pezzo(.24, .075, .009, .26, 2.52, z, '#1f4f8c'); for (const x of [.17, .35]) pezzo(.05, .05, .01, x, 2.375, z, '#f3f2ec'); } pezzo(.34, .5, .03, .2, 1.5, 0, '#8d9294'); for (const z of [.017, -.017]) pezzo(.29, .44, .006, .2, 1.5, z, '#efede4');
    const m = new THREE.InstancedMesh(mergeGeometries(g), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .15 }), fermate.length), o = new THREE.Object3D();
    fermate.forEach((f, i) => { const r = city.nearRoad(f.x, f.z, r => r.car); let b = [f.x, f.z], t = false;
      for (let d = 0; d < 10 && !t; d += .4) for (let a = 0; a < 6.28 && !t; a += .4) { const x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d; if (city.pub(x, z) === 2 && !city.solidAt(x, z) && city.pub(x + Math.cos(a) * .3, z + Math.sin(a) * .3) === 2) { b = [x, z]; t = true; } }
      // Se non c'è marciapiede mappato e il punto cade in carreggiata (es. Via Francesco Baracca), sposta la palina fuori corsia sul ciglio
      if (!t && r && r.r?.p?.length >= 2 && city.pub(b[0], b[1]) === 1) {
        let bi = 0, bd = 1e9;
        for (let k = 0; k + 1 < r.r.p.length; k++) { const a = r.r.p[k], c = r.r.p[k + 1], d = Math.hypot((a[0] + c[0]) * .5 - r.x, (a[1] + c[1]) * .5 - r.z); if (d < bd) { bd = d; bi = k; } }
        const ax = r.r.p[bi], bx = r.r.p[bi + 1] || ax, dx = bx[0] - ax[0], dz = bx[1] - ax[1], L = Math.hypot(dx, dz) || 1;
        const nx = -dz / L, nz = dx / L, sg = (b[0] - r.x) * nx + (b[1] - r.z) * nz >= 0 ? 1 : -1;
        for (const side of [sg, -sg]) {
          let ok = null;
          for (let s = (r.r.w || 6) * .5 + .35; s < 9.5; s += .35) {
            const x = r.x + nx * side * s, z = r.z + nz * side * s;
            if (city.solidAt(x, z)) break;
            if (city.pub(x, z) !== 1) { ok = [x, z]; break; }
          }
          if (ok) { b = ok; t = true; break; }
        }
      }
      if (!t && r) { const w = r.r.w / 2 + .25, nx = -Math.cos(r.a), nz = Math.sin(r.a), s = (f.x - r.x) * nx + (f.z - r.z) * nz >= 0 ? 1 : -1; for (const k of [w, w + .5]) { const x = r.x + nx * s * k, z = r.z + nz * s * k; if (!city.solidAt(x, z)) { b = [x, z]; break; } } }
      f.px = b[0]; f.pz = b[1]; o.position.set(b[0], (city.quota || H)(b[0], b[1]), b[1]); o.rotation.y = r ? r.a : 0; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = !mobile; m.computeBoundingSphere(); scene.add(m); }
  const via = b => b.T === undefined ? b.T = traffico.tragitto(b.p) : b.T;
  /** Mette in strada la corsa: il mezzo nasce a s metri dall'inizio del percorso. */
  function autobus(b, s, serve) { const T = via(b); if (!T) return null; let i = 0; while (i < b.S.length - 2 && b.S[i + 1] < s) i++; const f = (s - b.S[i]) / (b.S[i + 1] - b.S[i] || 1), x = b.p[i][0] + (b.p[i + 1][0] - b.p[i][0]) * f, z = b.p[i][1] + (b.p[i + 1][1] - b.p[i][1]) * f, ux = b.p[i + 1][0] - b.p[i][0], uz = b.p[i + 1][1] - b.p[i][1];
    let m = null; for (const O of T) O.forEach((e, k) => { if (e.ux * ux + e.uz * uz < 0) return; const t = cl((x - e.a[0]) * e.ux + (z - e.a[1]) * e.uz, 0, e.L), d = Math.hypot(e.a[0] + e.ux * t - x, e.a[1] + e.uz * t - z); if (d < 16 && (!m || d < m.d)) m = { d, k, t, O }; }); if (!m) return null;
    const pal = b.paline.filter(p => p.s > s + 8 && m.O.some((e, k) => k >= m.k && Math.abs((p.x - e.a[0]) * -e.uz + (p.z - e.a[1]) * e.ux) < 14 && (p.x - e.a[0]) * e.ux + (p.z - e.a[1]) * e.uz > -4 && (p.x - e.a[0]) * e.ux + (p.z - e.a[1]) * e.uz < e.L + 4)); if (serve !== undefined && !pal.some(p => Math.abs(p.s - serve) < 12)) return null;
    const c = traffico.servizio(m.O, m.k, m.t, pal.map(p => ({ ...p })), COL[b.g], b.corto); if (c) c.b = b; return c; }
  /** Il punto del percorso prima di s da cui il mezzo può comparire senza che lo si veda nascere. */
  function dietro(b, s, da, a) { for (let d = da; d <= a; d += 12) { const q = s - d; if (q < 0) return q > -40 ? 0 : null; let i = 0; while (i < b.S.length - 2 && b.S[i + 1] < q) i++; const f = (q - b.S[i]) / (b.S[i + 1] - b.S[i] || 1), x = b.p[i][0] + (b.p[i + 1][0] - b.p[i][0]) * f, z = b.p[i][1] + (b.p[i + 1][1] - b.p[i][1]) * f; if (Math.hypot(x - px, z - pz) > 45 && !traffico.inVista(x, z) || Math.hypot(x - px, z - pz) > 200) return q; } return null; }

  // ---------- tabellone, attesa, viaggio
  const T = () => TIPO[traffico.ztl.tipo] || 'f', el = $('corsa'), tit = $('corsa-dove'), lista = $('corsa-lista'), bt = $('corsa-fai');
  let attesa = null, viaggio = null, prima = null, m0 = -1, giro = 0, tab = 0, testo = '', azione = null, freno = null;
  const lento = v => { if (freno === null) freno = day.speed; day.speed = v; }, libera = () => { if (freno !== null) day.speed = freno; freno = null; };
  const prossime = (l, m) => l.map(e => ({ ...e, fra: (e.m - m + 1440) % 1440 })).sort((a, b) => a.fra - b.fra);
  function tabella(q, m) { if (q.st) return prossime(orari.treni.filter(e => e.g === T() && arrivo(e, q.st) != null).map(e => ({ m: arrivo(e, q.st), dove: e.l === 'FL3' && e.v === 'nord' ? 'Porta Fiorentina' : e.nome, sigla: 'Treno', e })), m); return prossime(q.f.l.flatMap(([b, s]) => (b.c[T()] || []).map(t => ({ m: t + s / ATT, dove: b.ultimo, sigla: b.l, b, s }))), m); }
  const stazioni = [['PR', PR.map(q => q.q)], ['PF', PF.map(q => q.q)]];
  function dove(p) { for (const [st, Q] of stazioni) if (dati.banchine.some(b => vicinoPoli(b, p.x, p.z) < 1.5 && Q.some(q => Math.hypot(q[0] - b[0][0], q[1] - b[0][1]) < 260))) return { st, n: NOMI[st] }; let b = null; for (const f of fermate) { const d = Math.min(Math.hypot(f.x - p.x, f.z - p.z), Math.hypot(f.px - p.x, f.pz - p.z)); if (d < 6 && (!b || d < b.d)) b = { d, f, n: f.n }; } return b; }
  function vicinoPoli(r, x, z) { let d = false, m = 1e9; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j], ux = b[0] - a[0], uz = b[1] - a[1], t = cl(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1), 0, 1); m = Math.min(m, Math.hypot(a[0] + ux * t - x, a[1] + uz * t - z)); if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d ? 0 : m; }
  const scrivi = (n, righe, tasto) => { const t = n + '|' + righe.join('|') + '|' + tasto; if (t === testo) return; testo = t; el.hidden = !n; if (!n) return; tit.textContent = n; lista.replaceChildren(...righe.map(r => { const li = document.createElement('li'); for (const [i, x] of (Array.isArray(r) ? r : ['', r]).entries()) { const s = document.createElement(i ? 'span' : 'b'); s.textContent = x; li.append(s); } return li; })); bt.hidden = !tasto; bt.textContent = tasto && document.body.classList.contains('touch') ? tasto.replace(' (F)', '') : tasto || ''; };

  function aspetta(q, m) {
    const l = tabella(q, m); if (!l.length) { note('Oggi non passa più niente'); return; } let e = l[0];
    if (!q.st) { e = l.find(x => via(x.b) && x.s > 25); if (!e) { note('Qui non passa nessuna corsa'); return; } }
    attesa = { q, e, m: e.m, fase: 'corre' };
  }
  function chiama() { // il mezzo atteso entra in scena a poca distanza
    const { e, q } = attesa; if (q.st) { const c = conv[e.e.l]; if (c.corsa && c.fermate[0]?.k === q.st) return true; if (q.st !== 'PR' && !c.corsa && c.d < 230 && !c.fuori) return true; if (c.corsa && !c.passeggero && c.d > 230) { c.corsa = null; c.fuori = true; }
      if (q.st === 'PR') return parte(e.e, e.e.v === 'nord' ? G3[0] : G3[1]); return posa(c, e.e.l === 'FL3' ? sPF : 0, e.e.l === 'FL3' ? -1 : 1) || (c.s = c.riposo, c.fuori = false, true); }
    const S = () => traffico.auto.filter(c => c.serv && c.via && !c.passeggero); for (const c of S()) if (!traffico.inVista(c.v.x, c.v.z)) traffico.togli(c); if (traffico.auto.every(c => !c.serv || c.via || c.corto !== !!e.b?.corto)) { const c = S().filter(c => c.corto === !!e.b?.corto).sort((a, b) => Math.hypot(b.v.x - px, b.v.z - pz) - Math.hypot(a.v.x - px, a.v.z - pz))[0]; if (c) traffico.togli(c); }
    const prova = e => { const mete = [dietro(e.b, e.s, 70, 170), dietro(e.b, e.s, 120, 220), dietro(e.b, e.s, 180, 320), Math.max(0, e.s - 140), Math.max(0, e.s - 95), Math.max(0, e.s - 200)]; for (const s of mete) if (s !== null && s < e.s - 25) { const c = autobus(e.b, s, e.s); if (c) { attesa.c = c; attesa.e = e; return true; } } return false; };
    if (prova(e)) return true; for (const o of tabella(q, day.h * 60).slice(0, 8)) if (o !== e && o.fra < 45 && via(o.b) && prova(o)) return true; return false;
  }
  function sali(c, treno) { libera(); lento(1); attesa = null; viaggio = { c, treno, yaw: 0, pit: 0, lato: 1, fuori: !treno, hist: null, chiede: false }; c.passeggero = true; const K = P.piedi; K.show(false); K.w.b.setEnabled(false); prima = K.orbit; K.orbit = (dx, dy) => { viaggio.yaw = wrap(viaggio.yaw + dx); viaggio.pit = cl(viaggio.pit + dy, -.5, .5); };
    if (treno) { // si guarda fuori dal lato opposto alla banchina, dove il paesaggio è aperto
      const g = c.casse[2].g, a = g.rotation.y, dx = K.pos.x - g.position.x, dz = K.pos.z - g.position.z; viaggio.lato = dx * Math.cos(a) - dz * Math.sin(a) > 0 ? -1 : 1; } snd.hit?.(620, .12, .2, 3); }
  function scendi(forza) { if (!viaggio) return; const { c, treno } = viaggio, K = P.piedi; let x, z, a;
    if (treno) { let b = null; const g = c.casse[2].g; for (const { g } of c.casse) for (const d of [1, -1]) for (const o of [2.3, 2.9, 3.5]) { const r = g.rotation.y, X = g.position.x + Math.cos(r) * d * o, Z = g.position.z - Math.sin(r) * d * o; if (city.pub(X, Z) > 0 && !city.solidAt(X, Z)) { const m = o + Math.hypot(X - c.casse[2].g.position.x, Z - c.casse[2].g.position.z) * .1; if (!b || m < b.m) b = { m, X, Z, r }; } } if (!b) { if (!forza) return; F.punto(c.l, c.s, t_); const n = city.nearRoad(t_.x, t_.z); b = { X: n.x, Z: n.z, r: 0 }; } x = b.X; z = b.Z; a = b.r; }
    else { const r = c.v.yaw, dx = -Math.cos(r), dz = Math.sin(r); let o = c.S_.W / 2 + .6; while (o < 5 && (city.solidAt(c.v.x + dx * o, c.v.z + dz * o) || city.pub(c.v.x + dx * o, c.v.z + dz * o) !== 2)) o += .3; if (o >= 5) o = c.S_.W / 2 + .7; x = c.v.x + dx * o; z = c.v.z + dz * o; a = r; }
    c.passeggero = c.trattieni = false; if (K.orbit !== prima) K.orbit = prima; viaggio = null; libera(); K.w.b.setEnabled(true); K.place(V(x, (city.quota || H)(x, z), z), a); K.show(true); }
  function premi() { azione?.(); }
  bt.onclick = premi;

  const api = {
    F, linee, fermate, conv, parte, autobus, dati, orari, premi, scendi, aspetta: () => { const q = dove(P.piedi.pos); if (q) aspetta(q, day.h * 60); return !!q; },
    lascia() { if (viaggio) scendi(true); attesa = null; libera(); scrivi('', [], ''); },
    get viaggio() { return viaggio; }, get vel() { return viaggio ? viaggio.treno ? viaggio.c.v : viaggio.c.sp : 0; }, get attesa() { return attesa; }, vista() { if (viaggio?.treno) viaggio.fuori = !viaggio.fuori; },
    /** Chi viaggia sta dove sta il mezzo: vale per mappa, dettaglio e vita attorno. */
    porta() { const c = viaggio.c, p = P.piedi.pos; if (viaggio.treno) { F.punto(c.l, c.s, t_); p.set(t_.x, t_.y + .7, t_.z); } else p.set(c.v.x, c.v.y + .7, c.v.z); },
    update(dt, p, mode, h) {
      px = p.x; pz = p.z; const m = h * 60, g = T(); if (m0 < 0) m0 = m; const da = m0, passo = (m - m0 + 1440) % 1440; m0 = m; const cade = t => { const d = (t - da + 2880) % 1440; return passo < 240 && d > 0 && d <= passo; };
      // treni in partenza
      if (passo > 0 && !(attesa?.q.st)) for (const e of orari.treni) { if (e.g !== g) continue; const [t, sec] = inizio(e); if (t != null && cade(t - sec * day.speed / 60)) parte(e); }
      F.update(dt, px, pz, day.dark, snd);
      // autobus di passaggio: quelli che a quest'ora incrociano chi gioca
      if (passo > 0 && passo < 60 && !attesa && !viaggio) { const b = linee[giro++ % linee.length]; { let bd = 170; b.vicino = null; for (let i = 0; i < b.p.length; i++) { const d = Math.hypot(b.p[i][0] - px, b.p[i][1] - pz); if (d < bd) { bd = d; b.vicino = b.S[i]; } } }
        for (const b of linee) if (b.vicino != null) for (const t of b.c[g] || []) if (cade(t + b.vicino / ATT)) { if (traffico.auto.filter(c => c.serv && c.via).length > 1) break; const s = dietro(b, b.vicino, 60, 260); if (s !== null) autobus(b, s); break; } }

      if (attesa) { const a = attesa; if (mode !== 'piedi' || !dove(p) || Math.hypot(p.x - (a.x ??= p.x), p.z - (a.z ??= p.z)) > 9 && !a.q.st) { attesa = null; libera(); }
        else if (a.fase === 'corre') { const resta = (a.m - m + 1440) % 1440; if (resta > 1439 || resta < .6 || a.t > 9) { lento(1); a.fase = 'arriva'; a.t = 0; if (!chiama()) { attesa = null; libera(); note('La corsa è saltata: capita'); } } else { a.t = (a.t || 0) + dt; a.v ??= Math.max(60, resta * 60 / 3.5); lento(Math.min(a.v, resta * 60 / Math.max(dt, .016))); } }
        else { a.t += dt; if (a.t > 150 || a.q.st && a.t > 8 && a.e.e && !(a.e.e.l !== 'FL3' || conv.FL3.corsa && conv.FL3.fermate[0]?.k === a.q.st || !conv.FL3.corsa) || !a.q.st && a.c && !a.c.via) { attesa = null; libera(); } } }

      // ---- riquadro: tabellone, attesa, viaggio
      azione = null; if (viaggio) { const { c, treno } = viaggio, f = treno ? c.fermate[0] : c.paline?.[0], nome = f ? treno ? NOMI[f.k] : f.n : '';
        if (treno && c.corsa?.l === 'FL3' && c.dir < 0 && c.s < sPR + 2 && c.aperte && c.sosta > 20 || treno && c.aperte && f?.fine && c.sosta > 6 || !treno && (!c.via || c.fine && !f && c.sp < .4)) { note(treno && !f?.fine ? 'Da qui il treno lascia Viterbo: si scende' : 'Capolinea'); scendi(true); }
        else if (viaggio.chiede && c.aperte) scendi(); else { const puo = c.aperte; azione = () => { if (puo) scendi(); else { viaggio.chiede = !viaggio.chiede; } }; scrivi(treno ? 'In treno' : 'Linea ' + c.b.l, [[puo ? 'Fermo a' : 'Prossima', nome || (treno ? c.corsa ? c.corsa.nome : NOMI.PF : 'capolinea')], ...(treno && !c.corsa ? [['Parte', prossimaPartenza(c, m)]] : [])], (puo ? 'Scendi' : viaggio.chiede ? 'Fermata prenotata' : 'Prenota la fermata') + ' (F)');
          if (treno && !c.corsa) { const e = primaCorsa(c, m); if (e && viaggio.attende !== e) { viaggio.attende = e; } if (e) { const r = (arrivoDi(e) - m + 1440) % 1440; lento(r > 1 && r < 1430 ? Math.max(60, r * 60 / 6) : 1); if (r < 1 || r > 1430) { c.passeggero = false; parte(e); c.passeggero = true; lento(1); } } } else lento(1); } }
      else if (mode === 'piedi') { const q = dove(p);
        const T_ = F.corpi.find(c => !c.fuori && c.aperte && F.vicino(c, p.x, p.z) < (q?.st ? 16 : 3.2)), B = traffico.auto.find(c => c.serv && c.via && c.aperte && (d => d < 7.5 || d < 18 && q?.f && c.paline[0] && Math.hypot(c.paline[0].x - q.f.x, c.paline[0].z - q.f.z) < 9)(Math.hypot(c.v.x - p.x, c.v.z - p.z)));
        if (T_ && T_.k !== 'RV' && !(T_.corsa && T_.fermate[0]?.fine)) { azione = () => sali(T_, true); scrivi(q?.n || 'Treno', [['Treno', T_.corsa ? T_.corsa.v === 'nord' ? 'Porta Fiorentina' : T_.corsa.nome : prossimaPartenza(T_, m)]], 'Sali (F)'); }
        else if (B) { azione = () => sali(B, false); scrivi(q?.n || 'Autobus', [[B.b.l, B.b.ultimo]], 'Sali (F)'); }
        else if (attesa) scrivi(q?.n || '', [[attesa.e.sigla, attesa.fase === 'corre' ? attesa.e.dove + ', ' + ora(attesa.m) : 'in arrivo per ' + attesa.e.dove]], '');
        else if (q) { if (q !== null && ((tab = (tab + 1) % 20) === 0 || !testo.startsWith(q.n))) { const l = tabella(q, m).slice(0, 4); scrivi(q.n, l.length ? l.map(e => [ora(e.m), e.sigla === 'Treno' ? e.dove : e.sigla + ' ' + e.dove]) : ['Nessuna corsa oggi'], l.length ? 'Aspetta (F)' : ''); } azione = () => aspetta(q, day.h * 60); }
        else scrivi('', [], ''); }
      else scrivi('', [], '');
    },
    /** Inquadratura del viaggio: al finestrino in treno, alle spalle del mezzo in autobus o con V. */
    inquadra(dt) { const { c, treno, yaw, pit, fuori } = viaggio;
      if (treno && !fuori) { const g = c.casse[2].g, a = g.rotation.y, l = viaggio.lato, ex = .3 * l, x = g.position.x + Math.cos(a) * ex + Math.sin(a) * .6, z = g.position.z - Math.sin(a) * ex + Math.cos(a) * .6, y = g.position.y + 2.02, d = a + l * (Math.PI / 2 - .38) + yaw; camera.fissa(V(x, y, z), V(x + Math.sin(d) * 5 * Math.cos(pit), y - .25 - Math.sin(pit) * 5, z + Math.cos(d) * 5 * Math.cos(pit))); return 62; }
      if (treno) { const s = c.s - c.dir * (c.LUNG / 2 + 13); F.punto(c.l, s, t_); const A = V(t_.x, t_.y + 3.7, t_.z); F.punto(c.l, c.s - c.dir * c.LUNG / 2, t_); const d = Math.atan2(t_.x - A.x, t_.z - A.z) + yaw; camera.fissa(A, V(A.x + Math.sin(d) * 12, A.y - .6 - Math.sin(pit) * 10, A.z + Math.cos(d) * 12)); return 58; }
      const v = c.v; viaggio.hist = viaggio.hist === null ? v.yaw : viaggio.hist + wrap(v.yaw - viaggio.hist) * (1 - Math.exp(-dt * 2.2)); const a = viaggio.hist + yaw; let D = 11.5; const y = v.y + 4.3 + Math.sin(pit) * 4; while (D > 6.8 && city.solidAt(v.x - Math.sin(a) * D, v.z - Math.cos(a) * D)) D -= .4; camera.fissa(V(v.x - Math.sin(a) * D, Math.max(y, H(v.x - Math.sin(a) * D, v.z - Math.cos(a) * D) + 1), v.z - Math.cos(a) * D), V(v.x, v.y + 1.7, v.z)); return 60; }
  };
  const arrivoDi = e => e.l === 'FL3' ? e.pf ?? e.pr - 5 : e.a, corseDa = c => orari.treni.filter(e => e.g === T() && e.l === c.k && e.v === (c.k === 'FL3' ? 'sud' : 'su') && arrivoDi(e) != null), primaCorsa = (c, m) => corseDa(c).sort((a, b) => (arrivoDi(a) - m + 1440) % 1440 - (arrivoDi(b) - m + 1440) % 1440)[0], prossimaPartenza = (c, m) => { const e = primaCorsa(c, m); return e ? ora(arrivoDi(e)) + ' ' + e.nome : 'nessuna corsa oggi'; };
  return api;
}
