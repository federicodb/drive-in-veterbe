// Viterbo dalla carta topografica regionale (1:5000, 2014) e da OpenStreetMap, preparata da tools/carta/*.py.
// Quote, carreggiate, marciapiedi, scalinate, muri, recinzioni e confine dell'area pubblica: qui si disegna solo ciò che è rilevato.
import { posaCarreggiate } from './carreggiate.js';
import { sgombra, sgombraVerde } from './sgombra.js';
import { aNorma } from './norma.js';
import { aggiungiMarciapiedi, marciapiediRegolari } from './marciapiedi.js'; import { sistemaQuestura } from './questura-carta.js';
import { sistemaVeneto } from './veneto.js';
import { sistemaDante, terrazzaDante } from './dante.js';
import { ringhiere, qualeRinghiera } from './ringhiere.js';
import { materialeSiepe, ombraVerde } from './verde.js';
import { sistemaCrispi, chiudiTrincea } from './crispi.js';
import { girataPellegrino } from './pellegrino.js';
import { scavaSottopasso, ritaglia, locale } from './sottopasso.js';
import { raccordaPonti } from './testate.js';
import { scavaPonteFerrovia } from './ponteferrovia.js';
import { sistemaPonti, sottoIlPonte } from './ponti.js';
import { liberaDaiGradini, posaGradini } from './gradini.js';
import { solettaDuomo, scalaDuomo } from './scaladuomo.js';
import { muroSanBiele } from './sanbiele.js';
import { scavaGallerie } from './trincee.js';
import { ZONE, BASE, unisciZone } from './zone.js';
import { stradeMorte } from './piazzamorte.js';
import { gradinoSbagliato } from './piazzaduomo.js';
import { pulisci, triangoli, quotaSu } from './impalcati.js';
import * as THREE from 'three';
import { onda, caso } from './irregolare.js';
import { gemello } from './render/ombre.js';

const DATI = (import.meta.env?.BASE_URL ?? '/') + 'data/';   /* vale anche da una sottocartella */
const gunzip = async url => { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
const anello = (a, s) => { const o = []; let x = 0, z = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; o.push([x / s, z / s]); } return o; };

/** Una frazione: stessa carta e stesse correzioni generali della città, quote riferite alla sua base (BASE della città). */
export async function loadZona(nome, base = BASE) {
  const [tb, cb, piane] = await Promise.all([gunzip(DATI + `viterbo-${nome}-terreno.bin`), gunzip(DATI + `viterbo-${nome}-carta.bin`), gunzip(DATI + `viterbo-${nome}-carreggiate.bin`).catch(() => null)]), c = decodifica(tb, cb, base);
  aggiungiMarciapiedi(c); sistemaPonti(c); liberaDaiGradini(c); c.sgombrati = sgombra(c); c.verdeSgombro = sgombraVerde(c); c.norma = aNorma(c); if (!globalThis.__senzaRaccordi) { raccordaPonti(c); sottoIlPonte(c, quotaSu); posaGradini(c); } posaCarreggiate(c, piane); sottoIlPonte(c, quotaSu); return c;
}

/** Lungo la linea dove i fogli si uniscono ogni foglio conosce solo le proprie strade: lì il verde si ricontrolla con tutte. */
function verdeSullaCucitura(c) {
  const vicino = (x, z) => ZONE.some(q => Math.abs(q.bordo(x, z)) < 140), tocca = l => l.some(p => vicino(p[0], p[1])), fuori = l => l.filter(q => !vicino(q[0], q[1])), q = { strade: c.strade.filter(r => r.p.some((p, i) => vicino(...p) || i && vicino((p[0] + r.p[i - 1][0]) / 2, (p[1] + r.p[i - 1][1]) / 2))), sup: c.sup.filter(s => tocca(s.r[0])), marc: c.marc.filter(m => tocca(m[0])), edifici: c.edifici.filter(e => tocca(e.r[0])), gradini: [], alberi: c.alberi.filter(p => vicino(p[0], p[1])), chiome: c.chiome.filter(p => vicino(p[0], p[1])) };
  sgombraVerde(q); c.alberi = [...fuori(c.alberi), ...q.alberi]; c.chiome = [...fuori(c.chiome), ...q.chiome];
}

export async function loadCarta() {
  const zone = (globalThis.__senzaZone || new URLSearchParams(globalThis.location?.search).has('senzazone')) ? [] : ZONE.map(z => loadZona(z.nome, BASE).catch(e => { console.warn('Zona non caricata: ' + z.nome, e); return null; }));
  const [tb, cb, percorsi, piane, vernice] = await Promise.all([gunzip(DATI + 'viterbo-terreno.bin'), gunzip(DATI + 'viterbo-carta.bin'), gunzip(DATI + 'viterbo-percorsi.bin').catch(() => null), gunzip(DATI + 'viterbo-carreggiate.bin').catch(() => null), gunzip(DATI + 'viterbo-vernice.bin').catch(() => null)]);
  const carta = Object.assign(decodifica(tb, cb), { percorsi, vernice });
  solettaDuomo(carta);
  for (const p of carta.ponti) if (p.r.some(q => Math.hypot(q[0] + 196.7, q[1] + 1606.6) < .5)) p.r = p.r.map(q => q[1] > -1609 && q[0] > -206 ? [q[0] + 1, q[1] + 4] : q[1] < -1619.5 && q[0] < -197 ? [q[0] - 1.1, q[1] - 2.9] : q);   /* via Baracca: l'impalcato raggiunge la strada prima della scarpata, da tutti e due i lati */
  stradeMorte(carta); sistemaCrispi(carta); sistemaVeneto(carta); sistemaDante(carta); girataPellegrino(carta); aggiungiMarciapiedi(carta); marciapiediRegolari(carta); sistemaQuestura(carta); piazzeLastricate(carta); sistemaPonti(carta); liberaDaiGradini(carta); carta.sgombrati = sgombra(carta); carta.verdeSgombro = sgombraVerde(carta); carta.norma = aNorma(carta);
  if (!globalThis.__senzaRaccordi) { raccordaPonti(carta); sottoIlPonte(carta, quotaSu); posaGradini(carta); } posaCarreggiate(carta, piane); sottoIlPonte(carta, quotaSu); scalaDuomo(carta); chiudiTrincea(carta); if (!globalThis.__senzaScavo) scavaSottopasso(carta); terrazzaDante(carta); muroSanBiele(carta); scavaGallerie(carta); scavaPonteFerrovia(carta); const F = await Promise.all(zone); unisciZone(carta, F); if (F.some(Boolean)) verdeSullaCucitura(carta); return carta;
}

/** Dai due file (quote e pianta) agli oggetti di gioco. base: quota zero a cui riferire tutto (predefinita: quella del file). */
function decodifica(tb, cb, base = null) {
  // ---- quote: due griglie (2 m sulla città, 40 m attorno), differenze a 16 bit
  const n = new DataView(tb).getUint32(0, true), t = JSON.parse(new TextDecoder().decode(new Uint8Array(tb, 4, n))); const su = base === null ? 0 : t.base - base; t.base -= su; let off = 4 + n;
  const G = t.griglie.map(g => {
    const d = new Int16Array(tb, off, g.nx * g.nz), h = new Float32Array(g.nx * g.nz); off += d.byteLength;
    for (let j = 0, r = 0; j < g.nz; j++) { r += d[j * g.nx]; for (let i = 0, v = r; i < g.nx; i++) { if (i) v += d[j * g.nx + i]; h[j * g.nx + i] = v * t.q + su; } }
    return { ...g, h };
  });
  // stessa divisione in triangoli del collider di Rapier: ciò che si vede è ciò che si tocca
  const alt = (g, x, z) => {
    const u = Math.max(0, Math.min(g.nx - 1.0001, (x - g.x) / g.p)), v = Math.max(0, Math.min(g.nz - 1.0001, (z - g.z) / g.p)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * g.nx + i, h = g.h;
    return a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + g.nx] - h[k]) * b : h[k + g.nx + 1] + (h[k + g.nx] - h[k + g.nx + 1]) * (1 - a) + (h[k + 1] - h[k + g.nx + 1]) * (1 - b);
  };
  const [g0, g1] = G, X1 = g0.x + (g0.nx - 1) * g0.p, Z1 = g0.z + (g0.nz - 1) * g0.p;
  const heightAt = (x, z) => {
    const m = Math.min(x - g0.x, X1 - x, z - g0.z, Z1 - z);
    if (m >= 30) return alt(g0, x, z); if (m <= 0) return alt(g1, x, z); const k = m / 30; return alt(g0, x, z) * k + alt(g1, x, z) * (1 - k);
  };
  let minH = 1e9, maxH = -1e9; for (const h of g0.h) { if (h < minH) minH = h; if (h > maxH) maxH = h; }

  const c = JSON.parse(new TextDecoder().decode(cb)), s = c.s, P = p => p.map(r => anello(r, s)), L = l => anello(l, s);
  const bb = r => { let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (const [x, z] of r) { if (x < a) a = x; if (x > d) d = x; if (z < b) b = z; if (z > e) e = z; } return [a, b, d, e]; };
  const sup = []; for (const [k, l] of c.sup) for (const p of l) { const r = P(p); sup.push({ k, r, b: bb(r[0]) }); }
  const carta = {
    base: t.base, baseElev: t.base, minH, maxH, span: 4000, heightAt, griglia: g0, area: c.area, lat: c.la, lon: c.lo, dx: c.dx, dz: c.dz, sup,
    edifici: c.edifici.map(([r, z, q, f], i) => ({ r: P(r), z: z / 10 - t.base, q: q / 10 - t.base, f, e: +(c.epoche?.[i] || 0) })),
    gradini: c.gradini.map(([r]) => L(r)).filter(r => !gradinoSbagliato(r)), muri: c.muri.map(([k, v, l, z]) => ({ k, v, p: L(l), z: z.map(e => e / 20) })),
    confine: c.confine.map(L), pub: c.pub.map(P), marc: c.marc.map(P), ponti: c.ponti.map(([r, z, m]) => pulisci({ r: L(r), z: z.map(e => e / 50 - t.base), m: m / 50 - t.base })),
    // via Marconi: il filare rilevato sull'ortofoto 2023 separa le due corsie dalla fascia di sosta a monte, quindi la carreggiata è più stretta e spostata a valle
    strade: c.strade.map(([n, kind, sf, car, oneway, lanes, w, o, mL, mR, rot, ponte, l, segn]) => ({ n, kind, s: sf, car: !!car, oneway, lanes, w: n === 'Via Guglielmo Marconi' ? 6.2 : w / s, o: n === 'Via Guglielmo Marconi' ? -1.3 : o / s, mL: mL / s, mR: mR / s, roundabout: !!rot, ponte, segn: segn ?? 0, p: L(l) })),
    arredi: c.arredi, semafori: c.semafori || [], alberi: c.alberi.map((p, i) => c.alberiR ? [p[0] / s, p[1] / s, undefined, c.alberiR[i] / 10] : [p[0] / s, p[1] / s]), boschi: c.boschi.map(P), chiome: (c.chiome || []).map(([x, z, r, k]) => [x / 10, z / 10, r / 10, k]), soste: (c.soste || []).map(([x, z, a, k]) => [x / s, z / s, a / 100, k]), porte: c.porte, ingressi: c.ingressi, mura: c.mura.map(L), interno: L(c.interno)
  };
  return carta;
}

const V2 = p => new THREE.Vector2(p[0], p[1]);
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
/** Triangoli di un poligono con fori (ordine degli indici rivolto verso l'alto). */
function triangola(r) { const f = THREE.ShapeUtils.triangulateShape(r[0].map(V2), r.slice(1).map(h => h.map(V2))), v = r.flat(); return { v, f: f.map(t => { const [a, b, c] = t.map(i => v[i]); return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [t[0], t[2], t[1]] : t; }) }; }
const infittisci = (r, m) => { const o = []; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / m)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };

/** Suolo: tre maglie concentriche a passo crescente che seguono il giocatore; i bordi combaciano, quindi niente fessure né falde. */
export function creaSuolo(carta, H, mat, mobile, campagna = null) {
  // oltre i fogli rilevati il terreno sale e scende come dal vero (Copernicus, lo stesso dei monti) e dopo 700 m finisce, sempre nello stesso punto: da lì in poi si vede la campagna di orizzonte.js.
  // Prima proseguiva piatto per tre chilometri seguendo chi guida, e copriva le falde dei Cimini.
  const FINE = 700, FOGLI = (carta.griglie || [carta.griglia]).map(g => [g.x + 2, g.z + 2, g.x + (g.nx - 1) * g.p - 2, g.z + (g.nz - 1) * g.p - 2]), W = [0, 0, 0];
  const oltre = (x, z) => { let b = 1e18; for (const f of FOGLI) { const X = Math.max(f[0], Math.min(f[2], x)), Z = Math.max(f[1], Math.min(f[3], z)), d = (x - X) ** 2 + (z - Z) ** 2; if (d < b) { b = d; W[1] = X; W[2] = Z; if (!d) break; } } return W[0] = Math.sqrt(b); };
  const vera = h => !campagna ? h : (x, z) => { const d = oltre(x, z); if (d <= 0) return h(x, z); const k = Math.min(1, FINE / d); x = W[1] + (x - W[1]) * k; z = W[2] + (z - W[2]) * k; const q = campagna(x, z), a = h(x, z); if (q !== q) return a; const t = Math.min(1, d / 300); return a + (q - a) * t * t * (3 - 2 * t); };
  const vicino = vera(H), larga = vera(carta.heightAt);      // le maglie rade non vedono gli scavi: una fossa larga cinque metri lì diventerebbe un cratere
  const root = new THREE.Group(); root.renderOrder = 45; const LV = (mobile ? [[2, 32, 0], [8, 32, 8], [32, 16, 8], [128, 16, 4]] : [[2, 48, 0], [8, 32, 12], [32, 32, 8], [128, 24, 8]]).map(([p, m, buco], l, tutti) => {
    const n = 2 * m + 1, g = new THREE.BufferGeometry(), gonna = l < tutti.length - 1 ? 4 * (n - 1) : 0, tot = n * n + gonna, I = [], pos = new Float32Array(tot * 3), nor = new Float32Array(tot * 3), gg = new Float32Array(tot);
    for (let j = 0; j < 2 * m; j++) for (let i = 0; i < 2 * m; i++) { if (i >= m - buco && i < m + buco && j >= m - buco && j < m + buco) continue; const k = j * n + i; I.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
    // gonna: il bordo scende di mezzo metro, così fra una maglia e l'altra non si apre nessuna fessura sul cielo
    const giro = gonna ? [...Array(4 * (n - 1)).keys()].map(q => { const e = n - 1, r = q % e, s = q / e | 0; return s === 0 ? r : s === 1 ? r * n + e : s === 2 ? e * n + e - r : (e - r) * n; }) : [];
    giro.forEach((k, q) => { const k2 = giro[(q + 1) % gonna], a = n * n + q, b = n * n + (q + 1) % gonna; I.push(k, k2, a, k2, b, a, k, a, k2, k2, a, b); });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('g', new THREE.BufferAttribute(gg, 1)); g.setIndex(I);
    const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.receiveShadow = true; root.add(o); return { p, m, n, g, pos, nor, gg, giro, est: tutti[l + 1]?.[0] / p || 0, pos2: pos.slice(), nor2: nor.slice(), gg2: gg.slice(), Q: new Float32Array((n + 2) * (n + 2)) };
  });
  let cx = 1e9, cz = 1e9, lavoro = null, prox = null;
  // si prepara a pezzi in una copia e si scambia tutto insieme: in velocità non si interrompe mai a metà, così la maglia fine si aggiorna davvero anche su smartphone
  function* riempi(tx, tz) { for (const { p, m, n, pos2: pos, nor2: nor, gg2: gg, giro, est, Q } of LV) { const w = n + 2, H = p > 2 ? larga : vicino;
    for (let j = 0, k = 0; j < w; j++) { for (let i = 0; i < w; i++, k++) Q[k] = H(tx + (i - m - 1) * p, tz + (j - m - 1) * p); if (j % 16 === 15) yield; }
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
      let x = tx + (i - m) * p, z = tz + (j - m) * p; const q = (j + 1) * w + i + 1; let h = Q[q];
      if (est) { // sul bordo la quota è quella della maglia più larga, interpolata
        const f = (a, b, r) => a + (b - a) * r / est; if ((j === 0 || j === n - 1) && i % est) { const r = i % est; h = f(H(x - r * p, z), H(x + (est - r) * p, z), r); } else if ((i === 0 || i === n - 1) && j % est) { const r = j % est; h = f(H(x, z - r * p), H(x, z + (est - r) * p), r); } }
      if (campagna) { const d = oltre(x, z); if (d > FINE) { x = W[1] + (x - W[1]) * FINE / d; z = W[2] + (z - W[2]) * FINE / d; } }
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; gg[k] = h;
      // accanto a uno scavo coperto (gallerie, sottopasso, San Biele, terrazza Dante) la pendenza è quella della superficie, non del pozzo sotto la soletta: altrimenti lo shader dipinge sull'asfalto una striscia di scarpata
      let a = Q[q - 1] - Q[q + 1], b = Q[q - w] - Q[q + w]; if (p < 9 && carta.scavo && a * a + b * b > .16 * p * p && Math.abs(Q[q] - larga(x, z)) < .1) { a = larga(x - p, z) - larga(x + p, z); b = larga(x, z - p) - larga(x, z + p); }
      const l = Math.sqrt(a * a + 4 * p * p + b * b); nor[k * 3] = a / l; nor[k * 3 + 1] = 2 * p / l; nor[k * 3 + 2] = b / l;
    }
    giro.forEach((k, q) => { const j = n * n + q; for (let c = 0; c < 3; c++) { pos[j * 3 + c] = pos[k * 3 + c]; nor[j * 3 + c] = nor[k * 3 + c]; } pos[j * 3 + 1] -= .5; gg[j] = gg[k]; }); yield; }
    for (const l of LV) { l.pos.set(l.pos2); l.nor.set(l.nor2); l.gg.set(l.gg2); for (const a of ['position', 'normal', 'g']) l.g.attributes[a].needsUpdate = true; } }
  const cl = (v, m) => Math.max(-m, Math.min(m, v));
  return { root, lavora: () => !!lavoro, update(x, z, vx = 0, vz = 0) {
    const a = Math.round((x + cl(vx * 1.4, 24)) / 32) * 32, b = Math.round((z + cl(vz * 1.4, 24)) / 32) * 32;
    if (a !== cx || b !== cz) {
      if (Math.hypot(a - cx, b - cz) > 80) { cx = a; cz = b; prox = null; lavoro = riempi(cx, cz); while (!lavoro.next().done); lavoro = null; return; }
      if (!lavoro) { cx = a; cz = b; lavoro = riempi(cx, cz); } else prox = [a, b];
    }
    if (lavoro) { const t0 = performance.now(), lim = mobile ? 2.4 : 1.6; do if (lavoro.next().done) { lavoro = null; if (prox) { [cx, cz] = prox; prox = null; lavoro = riempi(cx, cz); } break; } while (performance.now() - t0 < lim); }
  } };
}

export function colliderSuolo(carta, RAPIER, world, fix) { for (const g of carta.griglie || [carta.griglia]) {
  const h = new Float32Array(g.nx * g.nz); for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) h[i * g.nz + j] = g.h[j * g.nx + i]; // Rapier vuole le colonne
  const sx = (g.nx - 1) * g.p, sz = (g.nz - 1) * g.p;
  world.createCollider(RAPIER.ColliderDesc.heightfield(g.nz - 1, g.nx - 1, h, { x: sx, y: 1, z: sz }).setTranslation(g.x + sx / 2, 0, g.z + sz / 2).setFriction(.85), fix); }
}

/** La cartografia segna «cortile» (terra battuta) anche piazze e slarghi del centro. Dentro le mura quelli in gran parte pubblici sono lastricati;
 *  i cortili privati restano come rilevati. Quello del liceo di via della Verità è asfaltato (foto). */
function piazzeLastricate(carta) {
  // via le ringhiere che non ci sono (immagini di ottobre 2025): tavolini di piazza delle Erbe; il muro di via Macel Maggiore e quello d'edera di San Carluccio sono modellati (landmark_sancarluccio.py)
  const via = (m, a, b, c, d) => m.p.every(([x, z]) => x > a && x < c && z > b && z < d);
  carta.muri = carta.muri.filter(m => !(m.k !== 'S' && (via(m, -84.5, 1.5, -72.5, 12.5) || via(m, -242.5, 331, -238.5, 345.5) || via(m, -243, 361, -234.5, 364))) && !((m.k === 'B' || m.k === 'S' || m.k === 'M') && via(m, -332, 628, -303, 689)));
  const tagli = new Map(), ingombro = r => { let q = tagli.get(r); if (!q) { q = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of r) { if (x < q[0]) q[0] = x; if (z < q[1]) q[1] = z; if (x > q[2]) q[2] = x; if (z > q[3]) q[3] = z; } tagli.set(r, q); } return q; };
  const dentro = (x, z, r) => { const q = ingombro(r); if (x < q[0] || z < q[1] || x > q[2] || z > q[3]) return false; let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
  const pub = carta.pub.map(p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of p[0]) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return { p, a, b, c, d }; });
  for (const s of carta.sup) {
    if (s.k !== 'c') continue; if (dentro(-76, 3.6, s.r[0]) && s.r[0].every(p => p[0] > -90 && p[0] < -66)) { s.k = 'b'; continue; } if (dentro(140, 115, s.r[0])) { s.k = 'a'; continue; } let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of s.r[0]) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    if (!dentro((x0 + x1) / 2, (z0 + z1) / 2, carta.interno) && !s.r[0].some(p => dentro(p[0], p[1], carta.interno))) continue;
    const P = pub.filter(q => q.a < x1 && q.c > x0 && q.b < z1 && q.d > z0); let n = 0, u = 0, m = 0; if (!P.length) continue; const passo = Math.max(1.5, Math.sqrt((x1 - x0) * (z1 - z0) / 900));
    for (let x = x0 + passo / 2; x < x1; x += passo) for (let z = z0 + passo / 2; z < z1; z += passo) if (dentro(x, z, s.r[0]) && !s.r.slice(1).some(h => dentro(x, z, h))) { n++; if (dentro(x, z, carta.interno)) m++; if (P.some(q => dentro(x, z, q.p[0]) && !q.p.slice(1).some(h => dentro(x, z, h)))) u++; }
    if (n && m / n > .6 && u / n > .5) s.k = 'b';
  }
}
/** Pianta dell'area pubblica a 1 m: 0 privato o edificio, 1 pubblico, 2 marciapiede. */
export function creaMaschera(carta) {
  const [x0, z0, x1, z1] = carta.area, L = 512, nx = Math.ceil((x1 - x0) / L), nz = Math.ceil((z1 - z0) / L), P = new Array(nx * nz).fill(null), cv = document.createElement('canvas'); cv.width = cv.height = L; const c = cv.getContext('2d', { willReadFrequently: true });      // a riquadri: un foglio unico supererebbe il limite dei telefoni, e la campagna vuota non occupa memoria
  const bb = p => { let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (const [x, z] of p[0]) { if (x < a) a = x; if (x > d) d = x; if (z < b) b = z; if (z > e) e = z; } return [a, b, d, e]; }, pub = carta.pub.map(p => [p, bb(p)]), marc = carta.marc.map(p => [p, bb(p)]);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const X = x0 + i * L, Z = z0 + j * L, qui = l => l.filter(([, b]) => b[0] < X + L && b[2] > X && b[1] < Z + L && b[3] > Z), a = qui(pub), m = qui(marc); if (!a.length && !m.length) continue;
    c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, L, L); const f = (l, col) => { c.fillStyle = col; for (const [p] of l) { c.beginPath(); for (const r of p) { r.forEach((q, k) => c[k ? 'lineTo' : 'moveTo'](q[0] - X, q[1] - Z)); c.closePath(); } c.fill('evenodd'); } };
    f(a, '#f00'); c.globalCompositeOperation = 'lighter'; f(m, '#0f0'); const d = c.getImageData(0, 0, L, L).data, o = P[j * nx + i] = new Uint8Array(L * L); for (let k = 0; k < o.length; k++) o[k] = d[k * 4] < 140 ? 0 : d[k * 4 + 1] > 127 ? 2 : 1; }
  return (x, z) => { const i = Math.floor(x - x0), j = Math.floor(z - z0); if (i < 0 || j < 0 || i >= nx * L || j >= nz * L) return 0; const p = P[(j / L | 0) * nx + (i / L | 0)]; return p ? p[(j % L) * L + i % L] : 0; };
}

const rete = (dis, rip) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); dis(c); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.repeat.set(rip, 1); return t; };
export const CORDOLO = .12;

/** Marciapiedi, scalinate, muri, recinzioni e confine invisibile dell'area pubblica, a celle di 64 m attorno al giocatore. */
export function creaRilievi(carta, { H, T, RAPIER, world, fix, mobile, muro, suolo, marcia, centro, pep }) {
  const C = 64, celle = new Map(), root = new THREE.Group(), velo = new Set();
  const cella = (x, z) => { const i = Math.floor(x / C), j = Math.floor(z / C), k = i + ',' + j; let c = celle.get(k); if (!c) celle.set(k, c = { x: (i + .5) * C, z: (j + .5) * C, m: [], g: [], w: [], f: [] }); return c; };
  const cen = r => { let x = 0, z = 0; for (const p of r) { x += p[0]; z += p[1]; } return [x / r.length, z / r.length]; };
  for (const p of carta.marc) cella(...cen(p[0])).m.push(p);
  carta.gradini.forEach((r, i) => cella(...cen(r)).g.push([r, carta.quoteGradini?.[i]]));
  // Raddrizza micro-zig-zag planimetrici su recinzioni e muretti (Ramer-Douglas-Peucker eps=0.22 m)
  const rdp = (pts, zs, eps) => {
    if (pts.length <= 2) return [pts, zs];
    const [a, b] = [pts[0], pts[pts.length - 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    let md = 0, mi = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const d = Math.abs((pts[i][0] - a[0]) * dz - (pts[i][1] - a[1]) * dx) / L;
      if (d > md) { md = d; mi = i; }
    }
    if (md <= eps) return [[a, b], [zs[0], zs[zs.length - 1]]];
    const [p1, z1] = rdp(pts.slice(0, mi + 1), zs.slice(0, mi + 1), eps), [p2, z2] = rdp(pts.slice(mi), zs.slice(mi), eps);
    return [[...p1.slice(0, -1), ...p2], [...z1.slice(0, -1), ...z2]];
  };
  for (const m of carta.muri) {
    const tipo = m.k === 'C' || m.k === 'R' ? qualeRinghiera(m.p[0], m.p.at(-1), centro) : 0;
    const [mp, mz] = (m.k === 'C' || m.k === 'R' || m.k === 'B') && m.p.length > 2 ? rdp(m.p, m.z, .22) : [m.p, m.z];
    for (let i = 0; i + 1 < mp.length; i++) { const a = mp[i], b = mp[i + 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > .08) cella((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).w.push([m.k, m.v, a, b, mz[i], mz[i + 1], tipo]); }
  }
  // Chi si tocca con chi: a ogni vertice i tratti di muro che vi arrivano (versore uscente e tipo). Serve a chiudere gli spigoli e a dare a due tratti contigui la stessa altezza.
  const nodiM = new Map(), kv = p => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10); for (const c of celle.values()) for (const [k, , a, b] of c.w) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (const [p, s] of [[a, 1], [b, -1]]) { const q = kv(p); let l = nodiM.get(q); if (!l) nodiM.set(q, l = []); l.push([u[0] * s, u[1] * s, k]); } }
  /** vertice p del tratto che ne esce lungo (ux,uz): normale media con l'unico vicino e allungamento per chiudere lo spigolo di un muro grosso 2s */
  const giunto = (p, ux, uz, k) => { const l = (nodiM.get(kv(p)) || []).filter(q => q[2] === k && !(Math.abs(q[0] - ux) < 1e-3 && Math.abs(q[1] - uz) < 1e-3)); if (l.length !== 1) return { n: [-uz, ux], t: l.length ? .9 : 0, capo: true }; const [vx, vz] = l[0], c = ux * vx + uz * vz; let nx = -uz + vz, nz = ux - vx; const m = Math.hypot(nx, nz); if (m < .2) return { n: [-uz, ux], t: 0, capo: true }; return { capo: c > .3, n: [nx / m, nz / m], t: Math.min(1, Math.sqrt(Math.max(0, (1 + c) / Math.max(1e-3, 1 - c)))) }; };
  const varcoCimini = (x, z) => Math.hypot(x - 1562, z - 1230) < 28 || (x > 1520 && z > 1180);
  for (const l of carta.confine) for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12)); for (let k = 0; k < n; k++) { const p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], A = p(k / n), B = p((k + 1) / n), mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2; if (varcoCimini(mx, mz)) continue; cella(mx, mz).f.push([A, B]); } }
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, ...o }), M = {
    pietra: pep, suolo, marcia, muro,   // cordoli e gradini in peperino; i marciapiedi hanno il loro materiale
    rete: std({ map: rete(c => { c.strokeStyle = '#8f9a8c'; c.lineWidth = 3; for (let i = -128; i < 256; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 128, 128); c.moveTo(i + 128, 0); c.lineTo(i, 128); c.stroke(); } c.fillStyle = '#6d776a'; c.fillRect(0, 0, 5, 128); c.fillRect(0, 0, 128, 4); }, 1), alphaTest: .4, side: THREE.DoubleSide, metalness: .3, roughness: .6 }),
    siepe: materialeSiepe() }; ringhiere(rete).forEach((t, i) => { M['ferro' + i] = std({ map: t, alphaTest: .4, side: THREE.DoubleSide, metalness: .35, roughness: .65 }); }); const ombraSiepe = ombraVerde();
  // un triangolo nullo per materiale: così gli shader di siepi, muri e ringhiere sono pronti prima di partire, anche se all'avvio non ce n'è nessuno vicino
  const provini = new THREE.Group(); provini.visible = false; for (const k in M) { const g = new THREE.BufferGeometry(); for (const [n, s] of [['position', 3], ['normal', 3], [k === 'siepe' ? 'dati' : 'color', 3], ['uv', 2], ['g', 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(new Float32Array(3 * s), s)); const m = new THREE.Mesh(g, M[k]); m.receiveShadow = true; m.castShadow = k === 'muro' || k === 'siepe'; if (k === 'siepe') m.customDepthMaterial = ombraSiepe; provini.add(m); } root.add(provini);
  const PIETRA = [1, .98, .94], BORDO = [1.22, 1.2, 1.14], GRADINO = [1.12, 1.09, 1.02], MURO = [.86, .83, .76], N = [1, 1, 1], ora = () => performance.now();

  // Materiale del marciapiede. In centro lastre di peperino; fuori masselli dove OSM dà un percorso pedonale lastricato, altrimenti asfalto colato. STIMATO dove OSM tace.
  const lastricati = carta.strade.filter(r => r.kind === 'footway' && r.s === 'b' && r.p.some(q => !centro(q[0], q[1]))), vicino = (x, z, d) => lastricati.some(r => r.p.some((b, i) => { if (!i) return false; const a = r.p[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < d; }));
  const tipoMarc = p => { const [x, z] = cen(p[0]); return centro(x, z) ? 1 : vicino(x, z, 2.5) ? 2 : 0; };
  function* costruisci(c) {
    const B = {}, bin = m => B[m] || (B[m] = { p: [], n: [], c: [], u: [], i: [], g: [] }), solP = [], solI = [], velP = [], velI = [];
    const q = (m, a, b, d, e, n, t, u) => { const o = bin(m), k = o.p.length / 3; for (const v of [a, b, d, e]) { o.p.push(...v); o.n.push(...n); o.c.push(...t); o.g.push(H(v[0], v[2])); } o.u.push(...(u || [0, 0, 1, 0, 1, 1, 0, 1]));
      const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2], s = (y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2]; s > 0 ? o.i.push(k, k + 1, k + 2, k, k + 2, k + 3) : o.i.push(k, k + 2, k + 1, k, k + 3, k + 2); };
    const sol = (P, I, a, b, d, e) => { const k = P.length / 3; P.push(...a, ...b, ...d, ...e); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    // marciapiedi rilevati, con cordolo
    let qm = 0; for (const p of c.m) { if (++qm % 3 === 0) yield; const r = p.map(l => infittisci(l, 2.4)), { v, f } = triangola(r), o = bin('marcia'), tipo = [tipoMarc(p), 0, 0], k = o.p.length / 3, ks = solP.length / 3;
      for (const [x, z] of v) { const h = H(x, z); o.p.push(x, h + CORDOLO, z); const a = H(x - 1, z) - H(x + 1, z), b = H(x, z - 1) - H(x, z + 1), l = Math.hypot(a, 2, b); o.n.push(a / l, 2 / l, b / l); o.c.push(...tipo); o.u.push(0, 0); o.g.push(h); solP.push(x, h + CORDOLO, z); }
      if (p.buco) { for (const t of f) for (const P of p.buco.reduce((l, b) => l.flatMap(P => ritaglia(P, b)), [t.map(i => v[i]).map(([x, z]) => [x, H(x, z), z])])) { const a = o.p.length / 3, b = solP.length / 3; for (const [x, y, z] of P) { o.p.push(x, y + CORDOLO, z); o.n.push(0, 1, 0); o.c.push(...tipo); o.u.push(0, 0); o.g.push(y); solP.push(x, y + CORDOLO, z); } for (let i = 1; i + 1 < P.length; i++) { o.i.push(a, a + i, a + i + 1); solI.push(b, b + i, b + i + 1); } } }
      else for (const t of f) { o.i.push(k + t[0], k + t[1], k + t[2]); solI.push(ks + t[0], ks + t[1], ks + t[2]); }
      (p.buco ? r.map(l => infittisci(l, .2)) : r).forEach((l, li) => { const sg = (area(l) > 0 ? 1 : -1) * (li ? -1 : 1); for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .02) continue; const mu = (x, y) => Math.abs(x - y) < .06 && Math.abs(x / 4 - Math.round(x / 4)) < .013; if (mu(a[0], b[0]) || mu(a[1], b[1])) continue; if (p.buco) { const [u, w] = locale((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (p.buco.some(([a, b, t]) => u > a && u < b + (a > 0 ? 6 : 0) && Math.abs(w) < t)) continue; }
        const n = [(b[1] - a[1]) / L * sg, 0, -(b[0] - a[0]) / L * sg], ha = H(...a), hb = H(...b), W = [[a[0], ha - .06, a[1]], [b[0], hb - .06, b[1]], [b[0], hb + CORDOLO, b[1]], [a[0], ha + CORDOLO, a[1]]]; q('pietra', ...W, n, BORDO); sol(solP, solI, ...W); } }); }
    yield;
    // scalinate: gradini piani appoggiati al pendio rilevato
    for (const [r, piano] of c.g) { if (++qm % 6 === 0) yield; const hs = infittisci(r, 1).map(p => H(...p)), hM = Math.max(...hs), y = piano === piano && piano !== undefined ? piano : hM + .015, giu = Math.max(.3, Math.min(1.2, y - Math.min(...hs) + .05)), { v, f } = triangola([r]), o = bin('pietra'), k = o.p.length / 3; for (const w of v) { o.p.push(w[0], y, w[1]); o.n.push(0, 1, 0); o.c.push(...GRADINO); o.u.push(0, 0); o.g.push(y); } const ks = solP.length / 3; for (const w of v) solP.push(w[0], y, w[1]); for (const t of f) { o.i.push(k + t[0], k + t[1], k + t[2]); solI.push(ks + t[0], ks + t[1], ks + t[2]); }   // il gradino si vede e si calpesta: stessa maglia
      const sg = area(r) > 0 ? 1 : -1; r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) return; const W = [[a[0], y - giu, a[1]], [b[0], y - giu, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]]; q('pietra', ...W, [(b[1] - a[1]) / L * sg, 0, -(b[0] - a[0]) / L * sg], BORDO); sol(solP, solI, ...W); }); }
    yield;
    // Corpo di un muro o di una siepe: pezzi corti, faccia che spancia, sommità mossa. Il rumore è nel mondo, quindi i tratti successivi combaciano.
    // giu/su: quote di piede e cima ai due capi; s: mezzo spessore; am: ampiezza laterale; ay: ampiezza in altezza; tondo: spigolo smussato
    const corpo = (m, a, b, giu, su, nx, nz, L, s, t, u0, am, ay, tondo, passo) => {
      const n = Math.max(1, Math.round(L / passo)), R = []; for (let i = 0; i <= n; i++) { const f = i / n, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, y0 = giu[0] + (giu[1] - giu[0]) * f, y1 = su[0] + (su[1] - su[0]) * f + onda(x, z, 2.3, 1) * ay + onda(x, z, .8, 2) * ay * .5, ym = y0 + (y1 - y0) * .62; R.push({ x, z, y0, y1, ym, d: d => s + onda(x + d * 9, z, 1.9, 3) * am, e: d => s * .94 + onda(x + d * 9, z, 1.3, 4) * am, u: u0 + L * f }); }
      for (let i = 0; i < n; i++) { const A = R[i], B = R[i + 1], P = (r, y, d) => [r.x + nx * d, y, r.z + nz * d], T = A.y1 - A.y0, tq = t.map(c => c * (1 + onda(A.x, A.z, 3.1, 5) * .10)); for (const g of [1, -1]) { const N = [nx * g, 0, nz * g], v = y => (y - A.y0) / T;
          q(m, P(A, A.y0, A.d(g) * g), P(B, B.y0, B.d(g) * g), P(B, B.ym, B.e(g) * g), P(A, A.ym, A.e(g) * g), N, tq, [A.u, 0, B.u, 0, B.u, v(B.ym), A.u, v(A.ym)]);
          q(m, P(A, A.ym, A.e(g) * g), P(B, B.ym, B.e(g) * g), P(B, B.y1 - tondo, B.e(-g) * g), P(A, A.y1 - tondo, A.e(-g) * g), N, tq, [A.u, v(A.ym), B.u, v(B.ym), B.u, 1, A.u, 1]);
          if (tondo > .001) q(m, P(A, A.y1 - tondo, A.e(-g) * g), P(B, B.y1 - tondo, B.e(-g) * g), P(B, B.y1, (B.e(-g) - tondo) * g), P(A, A.y1, (A.e(-g) - tondo) * g), [nx * g * .7, .7, nz * g * .7], tq, [A.u, .9, B.u, .9, B.u, 1, A.u, 1]); }
        q(m, P(A, A.y1, tondo - A.e(1)), P(B, B.y1, tondo - B.e(1)), P(B, B.y1, B.e(-1) - tondo), P(A, A.y1, A.e(-1) - tondo), [0, 1, 0], tq, [A.u, 0, B.u, 0, B.u, .3, A.u, .3]); }
      return R; };
    // testate: chiudono il muro ai due capi, un filo oltre la faccia che spancia
    const teste = (m, a, b, giu, su, nx, nz, L, s, t, capi) => { const ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L, e = s + .004; for (const [p, y0, y1, g] of [[a, giu[0], su[0], -1], [b, giu[1], su[1], 1]]) { if (!capi[g < 0 ? 0 : 1]) continue; const P = (y, d) => [p[0] + nx * d + ex * g * .004, y, p[1] + nz * d + ez * g * .004], T = y1 + onda(p[0], p[1], 2.3, 1) * .035 + onda(p[0], p[1], .8, 2) * .018; q(m, P(y0, -e), P(y0, e), P(T, e), P(T, -e), [ex * g, 0, ez * g], t, [0, 0, e * 2, 0, e * 2, 1, 0, 1]); } };
    // Siepe: sezione tonda e mossa, senza spigoli, con due gusci radi di foglie attorno (verde.js)
    const PROFILO = [[.62, 0, 1, 0], [.86, .3, 1, -.05], [1.02, .62, 1, .1], [.9, .86, .9, .45], [.52, .985, .45, .9], [0, 1.01, 0, 1], [-.52, .985, -.45, .9], [-.9, .86, -.9, .45], [-1.02, .62, -1, .1], [-.86, .3, -1, -.05], [-.62, 0, -1, 0]];
    const siepe = (a, b, giu, su, nx, nz, L, s) => {
      const dritto = nx * (b[1] - a[1]) - nz * (b[0] - a[0]) > 0, o = bin('siepe'), n = Math.max(1, Math.round(L / .42)), m = PROFILO.length, ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L;
      for (const [liv, fuori] of [[1, 0], [2, .045], [2, .10]]) { const k0 = o.p.length / 3;
        for (let i = 0; i <= n; i++) { const f = i / n, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, y0 = giu[0] + (giu[1] - giu[0]) * f, H1 = su[0] + (su[1] - su[0]) * f + onda(x, z, 1.7, 1) * .11 + onda(x, z, .55, 2) * .06 - y0;
          for (const [d, h, nd, ny] of PROFILO) { const g = (onda(x + d * 7, z + h * 5, 1.1, 3) * .075 + onda(x + d * 9, z + h * 8, .42, 4) * .05) * (.35 + .65 * h) + fuori * (.3 + .7 * h), l = Math.hypot(nd, ny) || 1, q = [x + nx * (d * s + nd / l * g), y0 + h * H1 + ny / l * g * .8, z + nz * (d * s + nd / l * g)], cp = i === 0 ? -1 : i === n ? 1 : 0; o.p.push(q[0] + ex * cp * fuori, q[1], q[2] + ez * cp * fuori); o.n.push(nx * nd / l, ny / l, nz * nd / l); const alto = h * H1 - .4; o.c.push(Math.min(1, .42 + Math.max(0, alto) * .55 + (h > .9 ? .2 : 0)), liv, .5 + onda(x, z, 2.7, 6) * .5); o.u.push(0, 0); o.g.push(H(x, z)); } }
        for (let i = 0; i < n; i++) for (let j = 0; j + 1 < m; j++) { const A = k0 + i * m + j; dritto ? o.i.push(A, A + 1, A + m, A + 1, A + m + 1, A + m) : o.i.push(A, A + m, A + 1, A + 1, A + m, A + m + 1); }
        for (const [i, v] of [[0, 1], [n, 0]]) { const A = k0 + i * m; for (let j = 0; j < m >> 1; j++) { const p = A + j, q = A + j + 1, u = A + m - 1 - j, w = A + m - 2 - j; if (v === (dritto ? 1 : 0)) o.i.push(p, u, q, q, u, w); else o.i.push(p, q, u, q, w, u); } } }
    };
    // muretto con cimasa in peperino: sui giardini che la carta lascia aperti (B) e sotto le reti rilevate lungo la via, come si usa qui.
    // Le pietre della cimasa sono una per una: lunghe 60-120 cm, appena storte, con lo spigolo consumato e la fuga aperta.
    const muretto = (a, b, A, D, nx, nz, L, h, s, u0, capi) => { const P = (p, y, d) => [p[0] + nx * d, y, p[1] + nz * d], t = (Math.round(a[0] / 40) + Math.round(a[1] / 40)) % 3 ? MURO : [1.12, 1.04, .88], ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      corpo('muro', a, b, [A[0] - .4, D[0] - .4], [A[1] + h, D[1] + h], nx, nz, L, s, t, u0, .014, .018, 0, 1.1); teste('muro', a, b, [A[0] - .4, D[0] - .4], [A[1] + h, D[1] + h], nx, nz, L, s, t, capi);
      let f = 0; for (let k = 0; f < L - .02 && k < 400; k++) { let l = .6 + caso(a[0] + f, a[1], 1) * .6; if (L - f - l < .4) l = L - f; const x = a[0] + ux * f, z = a[1] + uz * f, r = i => caso(x, z, i) - .5, g = Math.min(.005, l * .1), e = s + .035 + r(2) * .022, sp = .055 + r(3) * .014, c = .013 + r(4) * .008, st = r(5) * .012, pt = i => { const q = (i ? f + l - g : f + g) / L; return { x: a[0] + (b[0] - a[0]) * q + nx * st * (i ? 1 : -1), z: a[1] + (b[1] - a[1]) * q + nz * st * (i ? 1 : -1), y: A[1] + (D[1] - A[1]) * q + h - .022 + r(6 + i) * .012 }; }, p = pt(0), o = pt(1), T = (w, y, d) => [w.x + nx * d, w.y + y, w.z + nz * d], v = .86 + (r(8) + .5) * .3, col = BORDO.map(k => k * v);
        for (const d of [1, -1]) { q('pietra', T(p, 0, e * d), T(o, 0, e * d), T(o, sp, e * d), T(p, sp, e * d), [nx * d, 0, nz * d], col); q('pietra', T(p, sp, e * d), T(o, sp, e * d), T(o, sp + c, (e - c * 1.3) * d), T(p, sp + c, (e - c * 1.3) * d), [nx * d * .7, .7, nz * d * .7], col); }
        q('pietra', T(p, sp + c, c * 1.3 - e), T(o, sp + c, c * 1.3 - e), T(o, sp + c, e - c * 1.3), T(p, sp + c, e - c * 1.3), [0, 1, 0], col);
        for (const [w, d] of [[p, -1], [o, 1]]) q('pietra', T(w, 0, -e), T(w, 0, e), T(w, sp, e), T(w, sp, -e), [ux * d, 0, uz * d], col); f += l; }
      return P; };
    // muri di sostegno (S), muri divisori (M), cancellate (C), reti (R), siepi (H): la sommità è quella rilevata
    for (let [k, v, a, b, za, zb, tipo] of c.w) { if (++qm % 4 === 0) yield;
      const L0 = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L0, uz = (b[1] - a[1]) / L0, ga = giunto(a, ux, uz, k), gb = giunto(b, -ux, -uz, k), gn = new Map([[a, ga.n], [b, gb.n]]);
      const L = L0, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, lato = (p, s) => { const n = gn.get(p); return H(p[0] + n[0] * s, p[1] + n[1] * s); }, g = p => { const l = lato(p, 1.6), r = lato(p, -1.6), m = H(...p); return [Math.min(l, r, m), Math.max(l, r, m), m]; }, A = g(a), D = g(b);
      // ai piedi dei muri il terreno resta alla quota della via per due metri (terreno.py): l'altezza di ciò che il muro regge si legge più indietro, ma mai oltre la sommità rilevata.
      // Per cancellate (C) e ringhiere (R) evitiamo il campionamento largo ±3.6 m sulle scarpate che faceva saltare su e giù la ringhiera a zig-zag!
      if (k === 'S' || k === 'M') for (const [e, p, z] of [[A, a, za], [D, b, zb]]) { const su = Math.min(Math.max(lato(p, 3.6), lato(p, -3.6)), e[2] + z - (k === 'S' ? .04 : 1.2)); if (su > e[1] + .3) e[1] = su; }
      if (k === 'C' || k === 'R') { A[1] = A[2]; D[1] = D[2]; }
      const cima = (e, z) => k === 'S' ? Math.min(e[1] + 1.2, Math.max(e[1] + .04, e[2] + z)) : k === 'M' ? Math.min(e[1] + 3.4, Math.max(e[1] + .7, e[2] + z)) : (k === 'C' || k === 'R') ? e[1] + (v ? 1.55 : 1.45) : e[1] + Math.max(1.1, Math.min(2.2, e[2] + z - e[1])); const ta = cima(A, za), tb = cima(D, zb);
      if (k === 'S' && ta - A[0] < .22 && tb - D[0] < .22) continue;
      // il terreno scende in un passo di griglia e può spuntare davanti alla faccia: il muro si porta avanti, verso valle, di quanto basta (al massimo mezzo metro)
      if (k === 'S') { const avanti = p => { const n = gn.get(p), g = lato(p, 1.6) < lato(p, -1.6) ? 1 : -1, b = Math.min(lato(p, 1.6), lato(p, -1.6)); let d = 0; while (d < .5 && lato(p, (d + .18) * g) > b + .12) d += .1; return [p[0] + n[0] * d * g, p[1] + n[1] * d * g]; }; const a1 = avanti(a), b1 = avanti(b); a = a1; b = b1; } { const s = k === 'S' ? .16 : k === 'M' ? .13 : k === 'B' ? .12 : 0; if (s) { a = [a[0] - ux * s * ga.t, a[1] - uz * s * ga.t]; b = [b[0] + ux * s * gb.t, b[1] + uz * s * gb.t]; } } const u0 = (a[0] * nz - a[1] * nx) / 1, u1 = u0 + L;
      if (k === 'B') { const h = .95, P = muretto(a, b, A, D, nx, nz, L, h, .12, u0, [ga.capo, gb.capo]); for (const d of [.12, -.12]) sol(solP, solI, P(a, A[0] - .4, d), P(b, D[0] - .4, d), P(b, D[1] + h + .06, d), P(a, A[1] + h + .06, d)); continue; }
      if (k === 'R' && v) muretto(a, b, A, D, nx, nz, L, .5, .11, u0, [ga.capo, gb.capo]);
      if (k === 'C' || k === 'R') { const m = k === 'C' || v ? 'ferro' + tipo : 'rete', ya = A[1] - .1, yb = D[1] - .1, W = [[a[0], ya, a[1]], [b[0], yb, b[1]], [b[0], tb, b[1]], [a[0], ta, a[1]]]; q(m, ...W, [nx, 0, nz], N, m === 'rete' ? [u0, 0, u1, 0, u1, tb - yb, u0, ta - ya] : [u0, 0, u1, 0, u1, 1, u0, 1]); sol(solP, solI, ...W.map((w, i) => i < 2 ? [w[0], w[1] - .5, w[2]] : w)); continue; }
      const s = k === 'H' ? .25 : k === 'S' ? .16 : .13, m = k === 'H' ? 'siepe' : 'muro', t = k === 'H' ? N : MURO, P = (p, y, d) => [p[0] + nx * d, y, p[1] + nz * d], ba = A[0] - .4, bb = D[0] - .4;
      if (k === 'H') siepe(a, b, [ba, bb], [ta, tb], nx, nz, L, s); else corpo(m, a, b, [ba, bb], [ta, tb], nx, nz, L, s, t, u0, .02, .035, .02, 1.3);
      const ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L; if (k !== 'H') teste(m, a, b, [ba, bb], [ta, tb], nx, nz, L, s, t, [ga.capo, gb.capo]);
      for (const d of [s, -s]) sol(solP, solI, P(a, ba, d), P(b, bb, d), P(b, tb, d), P(a, ta, d)); }
    yield;
    // i confini senza recinzione (c.f) non fermano nessuno: ferma solo ciò che si vede
    const G = new THREE.Group(); for (const k in B) { const b = B[k], g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', b.p, 3], ['normal', b.n, 3], [k === 'siepe' ? 'dati' : 'color', b.c, 3], ['uv', b.u, 2], ['g', b.g, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(b.i); const m = new THREE.Mesh(g, M[k]); m.receiveShadow = true; m.castShadow = k === 'muro' || k === 'siepe'; if (k === 'siepe') m.customDepthMaterial = ombraSiepe; G.add(m); }
    root.add(G); c.G = G; c.col = []; G.renderOrder = 42;
    if (solI.length) c.col.push(world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(solP), new Uint32Array(solI)).setFriction(.8), fix));
    if (velI.length) { const v = world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(velP), new Uint32Array(velI)).setFriction(.1), fix); velo.add(v.handle); c.col.push(v); }
  }
  // impalcati dei ponti: soletta alla quota rilevata, parapetti sui lati lunghi
  const ponti = new THREE.Group(); root.add(ponti);
  const taglia = (p, q, a, b) => { const o = (u, v, w) => Math.sign((v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])); return o(p, q, a) !== o(p, q, b) && o(a, b, p) !== o(a, b, q); };
  for (const [ip, p] of carta.ponti.entries()) { const pos = [], nor = [], col = [], uv = [], gg = [], I = [], v = p.r, f = triangoli(p), n = v.length, zo = i => p.z[i] ?? p.m, base = k => { for (let i = 0; i < n; i++) { pos.push(v[i][0], zo(i) - k, v[i][1]); nor.push(0, k ? -1 : 1, 0); col.push(...PIETRA); uv.push(0, 0); gg.push(zo(i)); } }; base(0); base(.7);
    for (const t of f) I.push(...t); const piano = I.length; for (const t of f) I.push(n + t[0], n + t[2], n + t[1]);
    const su = q => { let d = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = p.r[i], b = p.r[j]; if (a[1] > q[1] !== b[1] > q[1] && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
    const vie = carta.strade.filter(s => s.ponte === ip || su(s.p[0]) || su(s.p.at(-1)));      // anche le vie che proseguono oltre la testata: senza, il parapetto le murava
    for (const s of vie) if (s.ponte < 0) s.testa = ip;                                        // nei primi metri sono ancora sull'impalcato (city.quota)
    const oltre = vie.filter(s => s.car && s.ponte !== ip), inVia = (s, x, z) => s.p.some((q, t) => { if (!t) return false; const o = s.p[t - 1], dx = q[0] - o[0], dz = q[1] - o[1], l = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - o[0]) * dx + (z - o[1]) * dz) / l)); return Math.hypot(x - o[0] - dx * u, z - o[1] - dz * u) < s.w / 2 + .4; });
    const sg = area(p.r) > 0 ? 1 : -1, lung = p.r.map((a, i) => { const b = p.r[(i + 1) % n]; return Math.hypot(b[0] - a[0], b[1] - a[1]); });
    p.r.forEach((a, i) => { const j = (i + 1) % n, b = p.r[j], L = lung[i], nx = (b[1] - a[1]) / L * sg, nz = -(b[0] - a[0]) / L * sg, mx = (a[0] + b[0]) / 2 + nx * 1.5, mz = (a[1] + b[1]) / 2 + nz * 1.5, passa = vie.some(s => s.p.some((q, t) => t && taglia(s.p[t - 1], q, a, b))), vuoto = !passa && !p.parapettiPropri && (zo(i) + zo(j)) / 2 - H(mx, mz) > .8; if (L < .3) return;
      // la punta dell'impalcato può finire dentro la via che prosegue: lì il parapetto si interrompe, a tratti di due metri
      const pezzi = vuoto && L > 2 && oltre.some(s => [0, .25, .5, .75, 1].some(t => inVia(s, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))) ? Math.ceil(L / 2) : 1, A = a, B = b, za = zo(i), zb = zo(j);
      for (let w = 0; w < pezzi; w++) { const mi = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], a = mi(w / pezzi), b = mi((w + 1) / pezzi), z0 = za + (zb - za) * w / pezzi, z1 = za + (zb - za) * (w + 1) / pezzi, su1 = vuoto && !(pezzi > 1 && oltre.some(s => inVia(s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)));
      const k = pos.length / 3, y = su1 ? 1 : 0; for (const [q, h] of [[a, z0 - .7], [b, z1 - .7], [b, z1 + y], [a, z0 + y]]) { pos.push(q[0], h, q[1]); nor.push(nx, 0, nz); col.push(...BORDO); uv.push(0, 0); gg.push(h); } I.push(k, k + 1, k + 2, k, k + 2, k + 3);
      if (su1) { const e = pos.length / 3; for (const [q, h] of [[a, z0], [b, z1], [b, z1 + 1], [a, z0 + 1]]) { pos.push(q[0] - nx * .25, h, q[1] - nz * .25); nor.push(-nx, 0, -nz); col.push(...BORDO); uv.push(0, 0); gg.push(h); } I.push(e, e + 2, e + 1, e, e + 3, e + 2, k + 3, k + 2, e + 2, k + 3, e + 2, e + 3); } } });
    const g = new THREE.BufferGeometry(); for (const [m, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2], ['g', gg, 1]]) g.setAttribute(m, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); g.addGroup(0, piano, 0); g.addGroup(piano, I.length - piano, 1); const m = new THREE.Mesh(g, [suolo, pep]); m.castShadow = m.receiveShadow = true; ponti.add(m);
    world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(pos), new Uint32Array(I)).setFriction(.85), fix); }

  const near = mobile ? 95 : 120, lista = [...celle.values()]; let job = null;
  let pronte = 0; return { root, velo, celle, get pronte() { return pronte; }, mostra(v) { if (v) for (const c of lista) if (c.G) { c.G.visible = c.d < 24 || v.alto(c.x, c.z); if (!c.S && c.G.children.length) { c.S = gemello(c.G, root); pronte++; } c.S?.nascosto(!c.G.visible); } }, update(x, z, ms = 2, tutto = false) {
    const t0 = ora(); for (const c of lista) { c.d = Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) - C / 2; if (c.G && c.d > near + 60) { c.S?.via(); c.S = null; root.remove(c.G); c.G.traverse(o => o.geometry?.dispose()); for (const k of c.col) { velo.delete(k.handle); world.removeCollider(k, false); } c.G = null; } }
    do { if (!job) { let b = null; for (const c of lista) if (!c.G && c.d < near && (!b || c.d < b.d)) b = c; if (!b) break; job = costruisci(b); job.c = b; } if (tutto || job.c.d < 24) { while (!job.next().done); job = null; } else if (job.next().done) job = null; } while (tutto ? lista.some(c => !c.G && c.d < 40) : ora() - t0 < ms); } };
}
