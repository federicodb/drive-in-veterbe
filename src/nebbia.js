// La mappa si scopre muovendosi: celle di 20 m, un bit ciascuna, che restano scoperte per sempre (nella memoria del browser).
// Qui anche il disegno in pianta, lo stesso per il menu e per la mappa in pausa.
const C = 20, X0 = -1700, Z0 = -2800, NX = 316, NZ = 220, PEZZO = 300;
const da64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), a64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s); };

/** Memoria di prima delle frazioni (165 × 175 celle da -1700, -1900): si riporta sul foglio più grande, niente di scoperto si perde. */
function allarga(v) { const n = new Uint8Array(NX * NZ + 7 >> 3), dj = (-1900 - Z0) / C; for (let k = 0; k < 165 * 175; k++) if (v[k >> 3] & 1 << (k & 7)) { const q = ((k / 165 | 0) + dj) * NX + k % 165; n[q >> 3] |= 1 << (q & 7); } return n; }

export function creaNebbia(city, memoria) {
  let bit = new Uint8Array(NX * NZ + 7 >> 3); const leggi = () => { try { let v = memoria.d.nebbia && da64(memoria.d.nebbia); if (v?.length === 165 * 175 + 7 >> 3) v = allarga(v); bit = v && v.length === bit.length ? v : new Uint8Array(bit.length); } catch { bit = new Uint8Array(bit.length); } }; leggi();
  const cella = (x, z) => { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; }, ha = k => k >= 0 && !!(bit[k >> 3] & 1 << (k & 7));
  // contano solo le celle dove passa una via: il resto non si può raggiungere
  const utili = new Uint8Array(NX * NZ); let tot = 0; for (const r of city.roads) for (let i = 0; i + 1 < r.p.length; i++) { const [a, b] = [r.p[i], r.p[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)); for (let k = 0; k <= n; k++) { const q = cella(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); if (q >= 0 && !utili[q]) { utili[q] = 1; tot++; } } }
  let viste = 0; const conta = () => { viste = 0; for (let k = 0; k < utili.length; k++) if (utili[k] && ha(k)) viste++; }; conta();
  memoria.primaDiSalvare(d => { d.nebbia = a64(bit); });

  // la nebbia è un'immagine piccola ingrandita con sfumatura: il bordo viene morbido da solo
  const tela = document.createElement('canvas'); tela.width = NX + 2; tela.height = NZ + 2; const tx = tela.getContext('2d'), img = tx.createImageData(NX + 2, NZ + 2); let sporca = true;
  function velo() { if (!sporca) return; sporca = false; const d = img.data; for (let j = -1; j <= NZ; j++) for (let i = -1; i <= NX; i++) { let s = 0, w = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = a || b ? a && b ? 1 : 2 : 4; w += p; const I = i + a, J = j + b; if (I >= 0 && J >= 0 && I < NX && J < NZ && ha(J * NX + I)) s += p; } const k = ((j + 1) * (NX + 2) + i + 1) * 4; d[k] = 15; d[k + 1] = 18; d[k + 2] = 23; d[k + 3] = 255 * Math.min(1, Math.max(0, 1.12 - 1.3 * s / w)); } tx.putImageData(img, 0, 0); }

  // case e vie in tracciati già pronti, a pezzi di 300 m: si disegna solo ciò che si vede
  const pezzi = new Map(), pezzo = (x, z) => { const k = Math.floor(x / PEZZO) + ',' + Math.floor(z / PEZZO); let p = pezzi.get(k); if (!p) pezzi.set(k, p = { x: (Math.floor(x / PEZZO) + .5) * PEZZO, z: (Math.floor(z / PEZZO) + .5) * PEZZO, r: PEZZO * .8, case: new Path2D(), vie: new Map() }); return p; };
  for (const q of city.polys) { const p = pezzo(q[0][0], q[0][1]); q.forEach((v, i) => p.case[i ? 'lineTo' : 'moveTo'](v[0], v[1])); p.case.closePath(); }
  for (const r of city.roads) { const m = r.p[r.p.length >> 1], p = pezzo(m[0], m[1]), k = (r.car ? /trunk|primary/.test(r.kind) ? 'g' : 'a' : r.kind === 'steps' ? 's' : 'p') + Math.round(r.w); let v = p.vie.get(k); if (!v) p.vie.set(k, v = new Path2D()); r.p.forEach((q, i) => { v[i ? 'lineTo' : 'moveTo'](q[0], q[1]); p.r = Math.max(p.r, Math.hypot(q[0] - p.x, q[1] - p.z)); }); }
  const TINTA = { g: '#d9b98a', a: '#aab3c0', p: '#7e8796', s: '#a08468' }, nomi = new Map(); for (const r of city.roads) if (r.n) { const l = r.p.reduce((a, q, i) => i ? a + Math.hypot(q[0] - r.p[i - 1][0], q[1] - r.p[i - 1][1]) : 0, 0), o = nomi.get(r.n); if (!o || l > o.l) nomi.set(r.n, { l, m: r.p[r.p.length >> 1], n: r.n, auto: r.car }); } const elenco = [...nomi.values()].sort((a, b) => b.l - a.l);

  const api = {
    get frazione() { return tot ? viste / tot : 0; }, visto: (x, z) => ha(cella(x, z)), leggi() { leggi(); conta(); sporca = true; },
    /** Scopre attorno a (x,z); torna quante celle nuove con una via. */
    scopri(x, z, r = 52) { let n = 0, tocco = false; const a = Math.ceil(r / C); for (let j = -a; j <= a; j++) for (let i = -a; i <= a; i++) { const X = Math.floor((x - X0) / C) + i, Z = Math.floor((z - Z0) / C) + j; if (X < 0 || Z < 0 || X >= NX || Z >= NZ || Math.hypot(X0 + (X + .5) * C - x, Z0 + (Z + .5) * C - z) > r) continue; const k = Z * NX + X; if (ha(k)) continue; bit[k >> 3] |= 1 << (k & 7); tocco = true; if (utili[k]) { n++; viste++; } } if (tocco) { sporca = true; memoria.tocca(); } return n; },
    confini: { x0: X0, z0: Z0, x1: X0 + NX * C, z1: Z0 + NZ * C },
    /** v: { x, z, s } centro e pixel per metro. o: { luoghi, io, meta, linea, tappe, scelto, nomi, nebbia } */
    disegna(cx, w, h, v, o = {}) {
      const d = cx.getTransform().a, X = x => (x - v.x) * v.s + w / 2, Z = z => (z - v.z) * v.s + h / 2, dentro = (a, b, m = 20) => a > -m && b > -m && a < w + m && b < h + m;
      cx.fillStyle = '#1c2026'; cx.fillRect(0, 0, w, h); cx.save(); cx.translate(w / 2, h / 2); cx.scale(v.s, v.s); cx.translate(-v.x, -v.z); cx.lineCap = cx.lineJoin = 'round';
      const L = [...pezzi.values()].filter(p => dentro(X(p.x), Z(p.z), p.r * v.s)); if (v.s > .16) { cx.fillStyle = '#343b46'; for (const p of L) cx.fill(p.case); }
      for (const giro of v.s < .22 ? ['a', 'g'] : ['p', 's', 'a', 'g']) for (const p of L) for (const [k, t] of p.vie) if (k[0] === giro) { cx.strokeStyle = TINTA[giro]; cx.lineWidth = Math.max((giro === 'g' ? 2.2 : giro === 'a' ? 1.3 : .9) / v.s, +k.slice(1) * .82); cx.stroke(t); }
      if (o.nebbia !== false) { velo(); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.fillStyle = 'rgb(15,18,23)'; const a = v.x - w / 2 / v.s - 9, b = v.z - h / 2 / v.s - 9, W = w / v.s + 18, H = h / v.s + 18, m0 = X0 - C / 2, n0 = Z0 - C / 2, m1 = X0 + (NX + .5) * C, n1 = Z0 + (NZ + .5) * C; cx.fillRect(a, b, m0 - a, H); cx.fillRect(m1, b, a + W - m1, H); if (n0 > b) cx.fillRect(m0, b, m1 - m0, n0 - b); if (b + H > n1) cx.fillRect(m0, n1, m1 - m0, b + H - n1); cx.drawImage(tela, X0 - C, Z0 - C, (NX + 2) * C, (NZ + 2) * C);
        cx.strokeStyle = 'rgba(255,255,255,.035)'; cx.lineWidth = 1 / v.s; cx.beginPath(); for (let x = -1600; x <= X0 + NX * C; x += 200) { cx.moveTo(x, Z0); cx.lineTo(x, n1); } for (let z = -1800; z <= 1600; z += 200) { cx.moveTo(X0, z); cx.lineTo(m1, z); } cx.stroke(); }
      if (o.linea) for (const l of o.linea) { cx.strokeStyle = '#ffb84d'; cx.lineWidth = Math.max(4 / v.s, 2); cx.beginPath(); l.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); cx.stroke(); }
      cx.restore(); cx.textAlign = 'center'; const messi = [], scrivi = (t, a, b, f, col, sotto = 0) => { cx.font = f; const m = cx.measureText(t).width / 2 + 4; if (messi.some(q => Math.abs(q[0] - a) < q[2] + m && Math.abs(q[1] - b) < 14)) return; messi.push([a, b, m]); cx.lineWidth = 3.5; cx.strokeStyle = 'rgba(15,18,23,.92)'; cx.lineJoin = 'round'; cx.strokeText(t, a, b + sotto); cx.fillStyle = col; cx.fillText(t, a, b + sotto); };
      const punto = (x, z, r, c, orlo = '#14171c') => { cx.beginPath(); cx.arc(x, z, r, 0, 6.3); cx.fillStyle = c; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = orlo; cx.stroke(); };
      if (o.tappe) o.tappe.forEach((t, i) => { const a = X(t.x), b = Z(t.z); if (!dentro(a, b)) return; punto(a, b, 9, i < (o.fatte || 0) ? '#6f7785' : '#ffb84d'); cx.fillStyle = '#14161a'; cx.font = '700 12px "Barlow Condensed", sans-serif'; cx.fillText(i + 1, a, b + 4); messi.push([a, b, 12]); });
      if (o.luoghi) for (const l of o.luoghi) {
        const a = X(l.x), b = Z(l.z); if (!dentro(a, b)) continue;
        if (l.icona) {
          cx.save(); cx.fillStyle = l.icona === 'B' ? '#f0561d' : '#1b5fc9'; cx.strokeStyle = '#fff'; cx.lineWidth = 2.2;
          cx.beginPath(); cx.arc(a, b, 11, 0, 6.2832); cx.fill(); cx.stroke();
          cx.fillStyle = '#fff'; cx.font = '800 13px Barlow, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
          cx.fillText(l.icona, a, b + .5); cx.restore();
          if (v.s > .22) scrivi(l.n, a, b - 16, '700 12.5px Barlow, sans-serif', l.icona === 'B' ? '#ffc49a' : '#a8d1ff');
          continue;
        }
        const no = o.nebbia !== false && !api.visto(l.x, l.z); if (no) continue; cx.save(); cx.translate(a, b); cx.rotate(.785); cx.fillStyle = '#f5f1ea'; cx.strokeStyle = '#14171c'; cx.lineWidth = 2; const q = v.s > .35 ? 4.5 : 3; cx.strokeRect(-q, -q, 2 * q, 2 * q); cx.fillRect(-q, -q, 2 * q, 2 * q); cx.restore(); if (v.s > .34) scrivi(l.n, a, b - 11, '600 12.5px Barlow, sans-serif', '#ffe3bd');
      }
      if (o.nomi !== false && v.s > .85) { let n = 0; for (const r of elenco) { if (n > 46) break; const a = X(r.m[0]), b = Z(r.m[1]); if (!dentro(a, b, -30) || r.l * v.s < 46 || o.nebbia !== false && !api.visto(r.m[0], r.m[1])) continue; n++; scrivi(r.n, a, b + 4, '500 11.5px Barlow, sans-serif', '#e8ecf2'); } }
      if (o.scelto) { const a = X(o.scelto[0]), b = Z(o.scelto[1]); cx.fillStyle = '#e07a38'; cx.beginPath(); cx.arc(a, b - 13, 8, Math.PI * .85, Math.PI * 2.15); cx.lineTo(a, b); cx.closePath(); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(a, b - 13, 3, 0, 7); cx.fill(); }
      if (o.io) { const a = X(o.io.x), b = Z(o.io.z); cx.save(); cx.translate(a, b); cx.rotate(Math.PI - o.io.a); cx.fillStyle = '#fff'; cx.strokeStyle = '#e07a38'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(0, -11); cx.lineTo(8, 9); cx.lineTo(0, 4.5); cx.lineTo(-8, 9); cx.closePath(); cx.stroke(); cx.fill(); cx.restore(); }
    }
  };
  return api;
}
/** Trascina, pizzica, rotella: la stessa mano per tutte le mappe. */
export function trascina(cv, v, ridisegna, tocco, min = .1, max = 6) {
  const P = new Map(); let mosso = 0, d0 = 0; const zoom = (k, px = cv.clientWidth / 2, py = cv.clientHeight / 2) => { const w = cv.clientWidth, h = cv.clientHeight, x = (px - w / 2) / v.s + v.x, z = (py - h / 2) / v.s + v.z; v.s = Math.min(max, Math.max(min, v.s * k)); v.x = x - (px - w / 2) / v.s; v.z = z - (py - h / 2) / v.s; ridisegna(); };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.offsetX, e.offsetY]); mosso = d0 = 0; };
  cv.onpointermove = e => { const o = P.get(e.pointerId); if (!o) return; const n = [e.offsetX, e.offsetY]; if (P.size === 1) { v.x -= (n[0] - o[0]) / v.s; v.z -= (n[1] - o[1]) / v.s; mosso += Math.abs(n[0] - o[0]) + Math.abs(n[1] - o[1]); } P.set(e.pointerId, n); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); mosso = 99; if (d0) zoom(d / d0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); d0 = d; } ridisegna(); };
  cv.onpointerup = e => { P.delete(e.pointerId); d0 = 0; if (mosso < 7 && tocco) tocco((e.offsetX - cv.clientWidth / 2) / v.s + v.x, (e.offsetY - cv.clientHeight / 2) / v.s + v.z); };
  cv.onpointercancel = e => P.delete(e.pointerId); cv.onwheel = e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), e.offsetX, e.offsetY); }; return zoom;
}
