// Vita urbana reale di Viterbo: pedoni animati sui marciapiedi (che si scansano, cadono e si rialzano); le auto stanno in traffico.js.
// Si riciclano dinamicamente attorno al giocatore così ogni quartiere di Viterbo è vivo!
import { corpo, passo, posa, abbandona, scambio } from './cadute.js';
import { VISTA } from './merge.js';
import * as THREE from 'three';
import { H } from './city.js';
import { loadPeople, makePerson, gesto, anima, indole } from './people.js';
import { calendario } from './stagioni.js';
import { comparsa, vesti } from './comparse.js';
import { creaTraffico } from './traffico.js';
import { STYLES } from './vehicles.js';
import { zona } from './ztl.js';

export function buildLife(city, mobile, fleet, fisica = null) {
  const root = new THREE.Group(); root.userData.passanti = true;
  // si cammina solo dove il corpo passa davvero
  const ogni = (r, f) => r.p.slice(1).every((_, i) => f(i));
  const pedRoads = city.roads.filter(r => r.p.length >= 2 && r.kind !== 'proposed' && (!city.passa || ogni(r, i => !(city.passa(r, i) & 1))));
  const peds = [];
  const nPeds = mobile ? 14 : 30;

  // ---- incroci: da ogni punto comune a più vie si può proseguire su un'altra, rispettando i sensi unici
  const chiave = p => Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4);
  const rete = list => { const N = new Map(); for (const r of list) r.p.forEach((q, i) => { const k = chiave(q); (N.get(k) || N.set(k, []).get(k)).push({ r, i }); }); return N; };
  const retePiedi = rete(pedRoads);
  // ---- dove si cammina: 2 marciapiede o area pedonale, 1 ciglio di una via minore senza marciapiede, 0 carreggiata
  const libero = r => !r.car || zona(r) === 2 || r.kind === 'living_street', GROSSA = /^(trunk|primary|secondary|tertiary)/, memo = new Map();
  const scarto = (r, i, t, lato) => city.libera ? city.libera(r, i, t, lato > 0 ? 3 : 4) : (lato > 0 ? r.mR : r.mL) || ((r.o || 0) + Math.max(.4, Math.min(r.w, 9) * .5 - .7) * lato);
  const dove = (r, i, t, lato) => { const a = r.p[i], b = r.p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, o = scarto(r, i, t, lato), X = a[0] + dx * t, Z = a[1] + dz * t; let x = X - dz / L * o, z = Z + dx / L * o;
    if (r.car && city.pub && city.pub(x, z) === 1 && !libero(r)) for (let s = .3; s < 2.2; s += .3) { const q = o + s * lato, u = X - dz / L * q, v = Z + dx / L * q; if (city.solidAt(u, v)) break; if (city.pub(u, v) === 2) { const e = q + .3 * lato, h = X - dz / L * e, k = Z + dx / L * e; [x, z] = city.pub(h, k) === 2 && !city.solidAt(h, k) ? [h, k] : [u, v]; break; } }      // un passo più in là c'è il marciapiede: si sta su quello
    return [x, z]; };
  function qualita(r, i, lato) {
    let m = memo.get(r); if (!m) memo.set(r, m = new Int8Array(r.p.length * 2).fill(-1)); const k = i * 2 + (lato > 0 ? 1 : 0); if (m[k] >= 0) return m[k];
    if (libero(r)) return m[k] = 2; let n = 0, orlo = 0; for (const t of [.1, .35, .65, .9]) { const [x, z] = dove(r, i, t, lato); if (!city.pub || city.pub(x, z) === 2) n++; if (Math.abs(scarto(r, i, t, lato) - (r.o || 0)) > r.w / 2 - 1.15) orlo++; }
    const vicolo = r.w < 5.2 && city.inCentro?.(r.p[i][0], r.p[i][1]);      // nei vicoli senza marciapiede si cammina rasente al muro; altrove, se il ciglio è occupato, non ci si va
    return m[k] = n >= 3 ? 2 : GROSSA.test(r.kind) ? 0 : n + orlo >= 3 || vicolo ? 1 : 0;
  }
  // attraversamenti pedonali: i due capi, presi dalla segnaletica della carta
  const zebre = (city.carta?.arredi?.strisce || []).map(([x, z, a, da, fino], k) => { const nx = -Math.cos(a), nz = Math.sin(a); return { k, x, z, a: [x + nx * (da - .5), z + nz * (da - .5)], b: [x + nx * (fino + .5), z + nz * (fino + .5)] }; }), Zg = new Map();
  for (const q of zebre) for (const c of [q.a, q.b]) { const k = Math.floor(c[0] / 12) + ',' + Math.floor(c[1] / 12); (Zg.get(k) || Zg.set(k, []).get(k)).push([q, c, c === q.a ? q.b : q.a]); }
  const zebraPresso = (x, z, r) => { let b = null, bd = r; const i = Math.floor(x / 12), j = Math.floor(z / 12); for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) for (const q of Zg.get(u + ',' + v) || []) { const d = Math.hypot(q[1][0] - x, q[1][1] - z); if (d < bd) { bd = d; b = q; } } return b; };
  const sgombro = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .6); for (let i = 1; i < n; i++) if (city.solidAt(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; };
  const carreggiata = (x0, z0, x1, z1) => { let m = 0; const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .7); for (let i = 1; i < n; i++) if (city.pub && city.pub(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) === 1) m += .7; return m; };
  /** Prosecuzioni dal vertice i della via r in direzione dir per chi sta in (x,z): via, verso, lato e il percorso a piedi per arrivarci. */
  function uscite(ent, r, i, dir, x, z) {
    const o = [], q = r.p[i], prima = r.p[i - dir], ux = q[0] - prima[0], uz = q[1] - prima[1], L = Math.hypot(ux, uz) || 1;
    for (const e of retePiedi.get(chiave(q)) || []) for (const d of [1, -1]) {
      const n = e.r.p[e.i + d]; if (!n) continue; const vx = n[0] - q[0], vz = n[1] - q[1], c = (ux * vx + uz * vz) / L / (Math.hypot(vx, vz) || 1); if (c < -.85) continue;      // niente inversioni a U all'incrocio
      const k = d > 0 ? e.i : e.i - 1, l = Math.hypot(vx, vz) || 1;
      for (const lato of [1, -1]) {
        const ql = qualita(e.r, k, lato); if (!ql && !ent.ribelle) continue; const m = Math.min(.45, 1.5 / l), t = d > 0 ? m : 1 - m, [X, Z] = dove(e.r, k, t, lato), D = Math.hypot(X - x, Z - z); if (D > 26 || !sgombro(x, z, X, Z)) continue;
        const strada = libero(r) && libero(e.r) ? 0 : carreggiata(x, z, X, Z); let peso = [.02, .22, 2.6][ql] * (1.2 + c), via = [[X, Z]];
        if (strada > 1.6) { const w = zebraPresso(x, z, 14); if (w && Math.hypot(w[2][0] - X, w[2][1] - Z) < 14) via = [w[1], w[2], [X, Z]]; else if (strada < 4.2 && city.inCentro?.(x, z) && !GROSSA.test(r.kind) && !GROSSA.test(e.r.kind)) peso *= .04; else continue; }   // si attraversa quasi esclusivamente sulle strisce pedonali; niente tagli in mezzo alla carreggiata
        o.push({ r: e.r, dir: d, idx: k, t, lato, via, peso: peso / (1 + D * .12) * (ent.viste?.includes(e.r) ? .02 : 1) });   // non si gira in tondo: le vie già percorse non vengono ripetute
      }
    }
    return o;
  }

  // ---- chi si vede: davanti alla telecamera e non coperto dalle case. Si compare e si sparisce solo dove nessuno guarda.
  let ox = 0, oz = 0, fx = 0, fz = 0, apre = -1; const fw = new THREE.Vector3();
  const LONTANO = mobile ? 95 : 190;
  function inVista(x, z) {
    const a = x - ox, b = z - oz, d = Math.hypot(a, b); if (d > LONTANO) return false; if (d < 9) return true;
    if (a * fx + b * fz < apre * d - 4) return false;
    return !VISTA.v || VISTA.v.basso(x, z);
  }

  const vicine = { piedi: [], x: 1e9, z: 1e9 };       // vie attorno al giocatore: si pesca solo tra queste
  function aggiornaVicine(px, pz) {
    if (Math.hypot(px - vicine.x, pz - vicine.z) < 25) return; vicine.x = px; vicine.z = pz; const o = vicine.piedi; o.length = 0;
    for (const r of pedRoads) { const B = r.bb_ ||= [Math.min(...r.p.map(q => q[0])), Math.min(...r.p.map(q => q[1])), Math.max(...r.p.map(q => q[0])), Math.max(...r.p.map(q => q[1]))]; if (px < B[0] - 120 || px > B[2] + 120 || pz < B[1] - 120 || pz > B[3] + 120) continue; for (let i = 0; i + 1 < r.p.length; i++) { const a = r.p[i], b = r.p[i + 1]; if (Math.hypot((a[0] + b[0]) / 2 - px, (a[1] + b[1]) / 2 - pz) < 120) o.push({ r, i }); } }
  }
  const pickNearRoad = (px, pz, minR, maxR) => {
    const list = vicine.piedi; if (!list.length) return null;
    for (let tries = 0; tries < 10; tries++) {
      const { r, i: idx } = list[Math.random() * list.length | 0], t = Math.random(), a = r.p[idx], b = r.p[idx + 1];
      const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, d = Math.hypot(x - px, z - pz);
      if (d < minR || d > maxR || inVista(x, z)) continue;
      const qa = qualita(r, idx, 1), qb = qualita(r, idx, -1), q = Math.max(qa, qb); if (!q || q === 1 && Math.random() < .92) continue;      // si nasce quasi esclusivamente sui marciapiedi e aree pedonali
      return { r, idx, t, dir: Math.random() < .5 ? 1 : -1, lato: qa === qb ? Math.random() < .5 ? 1 : -1 : qa > qb ? 1 : -1 };
    }
    return null;
  };

  // I passanti arrivano appena i modelli sono scaricati, senza bloccare l'avvio
  const cast = mobile ? ['uomo2', 'donna3', 'uomo6', 'donna1', 'uomo7', 'donna4', 'uomo3'] : ['uomo2', 'donna1', 'uomo6', 'donna3', 'uomo4', 'donna4', 'uomo5', 'donna2', 'uomo7', 'donna5', 'uomo3', 'uomo1'];
  const seduti = [], panche = (city.carta?.arredi?.bench || []).map(([x, z, a]) => ({ x, z, a, tipo: 'panca' })), mucchi = new Map();
  // Tavoli reali dei dehors (Piazza della Morte, Piazza del Gesù, Portici Grandori a Piazza della Rocca, Chalet Porta Fiorentina)
  const TAVOLI_DEHORS = [
    // Piazza della Morte (Il Gargolo / osterie)
    { x: -311.6, z: 311.6, a: .5, tipo: 'dehors', coperto: false },
    { x: -313.4, z: 309.3, a: .4, tipo: 'dehors', coperto: false },
    { x: -302.4, z: 306.2, a: .5, tipo: 'dehors', coperto: false },
    { x: -319.3, z: 310.6, a: .2, tipo: 'dehors', coperto: false },
    // Piazza del Gesù (TrediciGradi / Bar delle Meraviglie)
    { x: -261.2, z: 196.2, a: .1, tipo: 'dehors', coperto: false },
    { x: -255.8, z: 197.2, a: .2, tipo: 'dehors', coperto: false },
    // Piazza della Rocca — sotto i portici Grandori (riparati anche con la pioggia!)
    { x: -118.2, z: -500.5, a: 2.38, tipo: 'dehors', coperto: true },
    { x: -113.5, z: -495.6, a: 2.38, tipo: 'dehors', coperto: true },
    { x: -108.8, z: -490.8, a: 2.38, tipo: 'dehors', coperto: true },
    // Zona Chalet / Porta Fiorentina (tavoli bar all'aperto)
    { x: -201.5, z: -522.0, a: .6, tipo: 'dehors', coperto: false },
  ];
  const inZonaMulti = (x, z) => x > -265 && x < 10 && z > -565 && z < -145; // San Faustino, Piazza della Rocca, Sacrario, Porta Fiorentina, Chalet
  // Zone reali di jogging a Viterbo: Capretta, Mazzetta, Murialdo e Viale Trieste
  const inZonaCorsa = (x, z) =>
    (x > -140 && x < 680 && z > -2450 && z < -1450) || // Capretta / Santa Barbara sud
    (x > 520 && x < 1550 && z > -560 && z < 260) ||    // Mazzetta (Via Monte Amiata / Cervino)
    (x > -520 && x < 320 && z > -1580 && z < -760) ||  // Murialdo / Ellera
    (x > 180 && x < 1750 && z > -1320 && z < -520);    // Viale Trieste verso La Quercia
  // medie del mese a Viterbo (STIMATE, climatologia 1991-2020 arrotondata): decidono solo come si veste la gente
  const gradi = () => [6, 7, 10, 13, 17, 22, 25, 25, 20, 16, 10, 7][new Date(calendario.giorno).getUTCMonth()];
  /** Chi ricompare è un'altra persona: abiti, statura e portamento nuovi sullo stesso corpo (con demografia reale del quartiere). */
  let nuovi = 200;
  const rinasce = (e, x = 0, z = 0, forzaZona = null) => {
    if (!e.nome) return;
    if (e.con && !forzaZona) return;
    const z_ = forzaZona || (inZonaMulti(x, z) ? 'multi' : null);
    const C = comparsa(e.nome, nuovi++, e.altezza, gradi(), z_);
    e.m.tinge(C.tinte); e.m.vesti(C.aspetto); e.m.G.scale.setScalar(C.scala);
    // Jogging concentrato in zona Capretta, Mazzetta, Murialdo e Viale Trieste; rarissimo altrove
    const jog = !e.amico && !e.con && e.C.cammina !== 'bastone' && (inZonaCorsa(x, z) ? Math.random() < .34 : Math.random() < .025);
    e.correOra = jog;
    if (jog) { e.v = 2.75 + Math.random() * .65; e.sosta = 0; }
    else if (e.C.cammina !== 'bastone') e.v = Math.min(C.v, 1.55);
    e.I = indole(Math.random, e.C.curvo > 0); e.gn = null; e.etnia = C.etnia;
    // Se cammina in gruppo/coppia in zona San Faustino / Rocca / Sacrario, il compagno appartiene spesso alla stessa cerchia
    if (e.amico && C.etnia) rinasce(e.amico, x, z, C.etnia);
  };
  // Gesti naturali e sobri: niente posture rigide o ripetitive (tolti fianchi, mento, orologio ossessivo)
  const mani = e => e.C.cose,
    DA_FERMO = e => e.C.cammina === 'bastone' ? ['guarda', null, null] : [null, null, e.C.fermo, 'guarda', ...(mani(e).includes('spesa') ? ['tasca'] : ['tasche', 'braccia', ...(e.C.curvo ? ['schiena'] : [])])],
    DA_PASSO = e => e.C.corre ? [null] : [null, null, null, e.C.cammina, ...(gradi() < 15 ? ['tasca'] : [])];
  const sorte = (L, no) => { for (let k = 0; k < 6; k++) { const g = L[Math.random() * L.length | 0]; if (g !== no) return g; } return null; };
  const crea = (n, g, i, seduto) => {
    let alto = 0; g.scene.traverse(o => { alto ||= o.userData.alt || 0; });
    const C = comparsa(n, i, alto, gradi()), m = makePerson(g, { tinte: C.tinte, aspetto: C.aspetto });
    m.G.userData.siede = !!seduto;
    if (seduto) { C.cose = C.cose.filter(k => /tracolla/.test(k)); C.cose.push('bicchiere'); }
    const cose = vesti(m, C, i);
    for (const o of cose) if (o.name === 'bicchiere') o.visible = false;
    m.setLod(1); m.G.scale.setScalar(C.scala); m.G.visible = false; root.add(m.G);
    return { nome: seduto ? null : n, altezza: alto, I: indole(Math.random, C.curvo > 0), m, C, cose, alt: m.bones.head.getWorldPosition(new THREE.Vector3()).y / C.scala / 1.6 };
  };
  // ogni modello popola la strada appena arriva: i primi passanti non aspettano gli ultimi
  cast.forEach((n, j) => loadPeople([n]).then(g => {
    for (let i = j; i < nPeds; i += cast.length) { const q = crea(n, g[n], i), e = { ...q, id: i, road: null, idx: 0, t: 0, dir: 1, side: i % 2 ? 1 : -1, v: q.C.v, speed: 1.2, phase: Math.random() * 6.28, sosta: 0, prossima: 12 + Math.random() * 45, ribelle: i % 15 === 4, estro: 10 + Math.random() * 30, zeb: -1, occhio: 0, fretta: 0, acc: 0, yaw: null, gk: 0, scena: null, scenaT: 0 };
      // coppie: uno su tre cammina in compagnia e quando si ferma parla, litiga o si abbraccia
      if (i % 3 === 2 && !q.C.corre) mucchi.set(i, e); peds.push(e); }
    for (const [i, e] of mucchi) { const con = peds.find(o => o.id === i - 1 && !o.con && !o.C.corre); if (con) { e.con = con; con.amico = e; e.C.cammina = e.C.cammina === 'bastone' ? 'bastone' : null; con.v = e.v = Math.min(con.v, e.v); mucchi.delete(i); } }
    if (seduti.length < (mobile ? 4 : 12)) {
      const nSed = mobile ? (j < 4 ? 1 : 0) : 1;
      for (let k = 0; k < nSed && seduti.length < (mobile ? 4 : 12); k++) seduti.push({ ...crea(n, g[n], 100 + j * 3 + k, true), b: null, posto: 0, fa: 'riposa' });
    }
  }).catch(e => console.warn('Passante non caricato', n, e)));

  const dehorsAperto = (ora, pioggia, coperto) => {
    if (pioggia && !coperto) return false;
    return (ora >= 7.8 && ora <= 10.6) || (ora >= 11.8 && ora <= 15.0) || (ora >= 17.2 && ora <= 22.8);
  };
  /** Chi sta seduto: occupa tavoli dei dehors (a mangiare/bere in base a ora e meteo) oppure panchine (da solo o in coppia, spesso a bere). */
  function siediti(px, pz, dt, ora = 12, pioggia = false) {
    for (const [i, q] of seduti.entries()) {
      if (q.b) {
        const fuori = Math.hypot(q.b.x - px, q.b.z - pz) > 135;
        const chiuso = q.b.tipo === 'dehors' && !dehorsAperto(ora, pioggia, q.b.coperto);
        if (fuori || chiuso) { q.b.occ = Math.max(0, (q.b.occ || 1) - 1); q.b = null; q.m.G.visible = false; }
      }
      if (!q.b) {
        let b = null, bd = 120;
        // Prima priorità: dehors dei ristoranti negli orari di pasto/aperitivo (fino a 2 commensali per tavolo)
        if (i < (mobile ? 2 : 7)) {
          for (const t of TAVOLI_DEHORS) {
            if ((t.occ || 0) >= 2 || !dehorsAperto(ora, pioggia, t.coperto) || inVista(t.x, t.z)) continue;
            const d = Math.hypot(t.x - px, t.z - pz); if (d < bd) { bd = d; b = t; }
          }
        }
        // Altrimenti: panchine pubbliche (anche in coppia, spesso qualcuno che beve)
        if (!b && !pioggia) {
          for (const p of panche) {
            if ((p.occ || 0) >= 2 || inVista(p.x, p.z)) continue;
            const d = Math.hypot(p.x - px, p.z - pz); if (d < bd) { bd = d; b = p; }
          }
        }
        if (!b) continue;
        q.posto = b.occ || 0; b.occ = q.posto + 1; q.b = b; q.nuovo = true;
        q.fa = b.tipo === 'dehors' ? (ora >= 11.8 && ora <= 15.0 || ora >= 19.0 ? 'mangia' : 'beve') : (i % 2 === 0 ? 'beve' : 'riposa');
        if (inZonaMulti(b.x, b.z)) {
          const C = comparsa(cast[i % cast.length], nuovi++, q.altezza, gradi(), 'multi');
          q.m.tinge(C.tinte); q.m.vesti(C.aspetto);
        }
      }
      const b = q.b, M = q.m, d = Math.hypot(b.x - px, b.z - pz), v = d < 14 || !VISTA.v || VISTA.v.basso(b.x, b.z);
      M.G.visible = v; if (!v) continue;
      M.setLod(d < 16 ? 1 : 2); M.L[M.lod].castShadow = d < 40;
      for (const o of q.cose) o.visible = d < 35 && (o.name !== 'bicchiere' || q.fa === 'beve');
      q.acc = (q.acc || 0) + dt; if (!q.nuovo && (giro + i) % (d < 25 ? 2 : 8)) continue;
      const c = Math.cos(b.a), s = Math.sin(b.a);
      M.animate(0, 0, false, q.acc, tempo + i * 2.3, 0, 0, 'seduto'); q.acc = 0;
      if (q.nuovo) {
        q.nuovo = false; M.G.position.set(0, 0, 0); M.G.rotation.set(0, 0, 0); M.G.updateMatrixWorld(true);
        const p = M.bones.pelvis.getWorldPosition(new THREE.Vector3());
        if (b.tipo === 'dehors') {
          // Commensali seduti uno di fronte all'altro ai lati del tavolo
          const sg = q.posto === 0 ? 1 : -1, distT = .68;
          const sx = b.x + s * distT * sg, sz = b.z + c * distT * sg, yawT = b.a + (sg > 0 ? Math.PI : 0);
          const ct = Math.cos(yawT), st = Math.sin(yawT);
          M.G.position.set(sx - p.x * ct - p.z * st, (city.quota || H)(sx, sz) + .54 - p.y, sz + p.x * st - p.z * ct);
          M.G.rotation.y = yawT;
        } else {
          const lato = q.posto === 0 ? -.42 : .42;
          M.G.position.set(b.x + (lato - p.x) * c + (-.06 - p.z) * s, (city.quota || H)(b.x, b.z) + .56 - p.y, b.z - (lato - p.x) * s + (-.06 - p.z) * c);
          M.G.rotation.y = b.a;
        }
      }
      if (q.fa === 'mangia') gesto(M, 'mangia', .85, tempo + i * 1.9, q.alt);
      else if (q.fa === 'beve') gesto(M, 'beve', .85, tempo + i * 2.1, q.alt);
      else if (i % 3 === 0) gesto(M, 'guarda', .45, tempo + i, q.alt);
    }
  }

  const traffico = creaTraffico(city, mobile, fleet, fisica);

  // ---- Controllo totale anti-compenetrazione NPC: edifici, arredi rigidi (Rapier), auto in sosta e traffico
  const sostaTocca = (x, y, z, r) => {
    if (!fleet?.vicinoSosta) return false;
    let hit = false;
    fleet.vicinoSosta(x, z, v => {
      if (hit || v.hidden || Math.abs(v.y - y) > 2.2) return;
      const S = STYLES[v.style]; if (!S) return;
      const dx = x - v.x, dz = z - v.z, s = Math.sin(v.yaw), c = Math.cos(v.yaw);
      if (Math.abs(dx * s + dz * c) < S.L / 2 + r && Math.abs(dx * c - dz * s) < S.W / 2 + r) hit = true;
    }, 8);
    return hit;
  };
  const autoTocca = (x, y, z, r) => {
    for (const o of traffico.ost) {
      if (o.ped || o.io && !o.mezzo) continue;
      if (o.y !== undefined && Math.abs(o.y - y) > 2.2) continue;
      const dx = x - o.x, dz = z - o.z;
      if (dx * dx + dz * dz > (o.hl + o.hw + r + 1) ** 2) continue;
      const s = Math.sin(o.yaw), c = Math.cos(o.yaw);
      if (Math.abs(dx * s + dz * c) < o.hl + r && Math.abs(dx * c - dz * s) < o.hw + r) return true;
    }
    return false;
  };
  const bloccatoPed = (x, y, z, vicino) => city.solidAt(x, z) || sostaTocca(x, y, z, .30) || autoTocca(x, y, z, .32) || (vicino && fisica?.pedone(x, y, z));

  const togli = ent => { ent.road = null; ent.gk = 0; ent.m.G.visible = false; return null; };
  function stepEntity(ent, dt, px, pz, maxR) {
    if (!ent.road) {
      const pick = pickNearRoad(px, pz, 12, maxR * .92);
      if (!pick) { ent.m.G.visible = false; return null; }
      const [sx0, sz0] = dove(pick.r, pick.idx, pick.t, pick.lato), sy0 = (city.quota || H)(sx0, sz0, pick.r);
      if (bloccatoPed(sx0, sy0, sz0, Math.hypot(sx0 - px, sz0 - pz) < 75)) { ent.m.G.visible = false; return null; }
      rinasce(ent, sx0, sz0); ent.viste = []; ent.voltate = 0; ent.road = pick.r; ent.idx = pick.idx; ent.t = pick.t; ent.dir = pick.dir; ent.side = pick.lato; ent.ex = ent.ez = ent.sx = ent.sz = 0; ent.tx = undefined; ent.tra = null; ent.zeb = -1; ent.cade = null; ent.bloccoT = 0; ent.appenaNato = true;
      ent.m.G.visible = true;
    }
    const chiudi = (x, z, yaw, r) => { const l = Math.hypot(x - px, z - pz); if (l > maxR && (!inVista(x, z) || l > maxR * 1.5)) return togli(ent); return { x, y: (city.quota || H)(x, z, r), z, yaw }; };

    // si sta attraversando o girando l'angolo: dritti da un punto all'altro
    if (ent.tra) { const T = ent.tra, q = T.l[0], dx = q[0] - T.x, dz = q[1] - T.z, d = Math.hypot(dx, dz), p = ent.speed * dt;
      if (d <= p + .02) { T.x = q[0]; T.z = q[1]; T.l.shift(); if (!T.l.length) { ent.tra = null; ent.tx = T.x; ent.tz = T.z; } } else { T.x += dx / d * p; T.z += dz / d * p; }
      if (d > .05) T.yaw = Math.atan2(dx, dz); return chiudi(T.x, T.z, T.yaw ?? ent.yaw ?? 0, ent.road); }

    let r = ent.road; { const a = r.p[ent.idx], b = r.p[ent.idx + 1]; if (!a || !b) return togli(ent); ent.t += ent.speed * dt / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) * ent.dir; }
    if (ent.t > 1 || ent.t < 0) {
      const v = ent.dir > 0 ? ent.idx + 1 : ent.idx, t = ent.dir > 0 ? 1 : 0, avanti = r.p[v + ent.dir], k = ent.idx + ent.dir, seguita = avanti && (ent.ribelle || qualita(r, k, ent.side) > 0), qui = ent.tx !== undefined ? [ent.tx + ent.ex, ent.tz + ent.ez] : dove(r, ent.idx, t, ent.side), O = !seguita || Math.random() < .3 ? uscite(ent, r, v, ent.dir, qui[0], qui[1]) : [];
      if (O.length) { let w = Math.random() * O.reduce((a, o) => a + o.peso, 0), e = O[0]; for (const o of O) if ((w -= o.peso) <= 0) { e = o; break; } (ent.viste ||= []).push(r); if (ent.viste.length > 16) ent.viste.shift(); ent.road = r = e.r; ent.dir = e.dir; ent.idx = e.idx; ent.t = e.t; ent.side = e.lato; ent.ex = ent.ez = 0; ent.tra = { x: qui[0], z: qui[1], l: e.via.map(q => [...q]), yaw: ent.yaw }; return chiudi(qui[0], qui[1], ent.yaw ?? 0, r); }
      if (seguita) { ent.idx = k; ent.t = 1 - t; } else if ((ent.voltate = (ent.voltate || 0) + 1) > 0 && !inVista(qui[0], qui[1])) return togli(ent); else { ent.dir = -ent.dir; ent.t = t; }      // niente giri in loop nei vicoli ciechi
    }

    const aa = r.p[ent.idx], bb = r.p[ent.idx + 1];
    if (!aa || !bb) return togli(ent);
    const ddx = bb[0] - aa[0], ddz = bb[1] - aa[1]; let [x, z] = dove(r, ent.idx, ent.t, ent.side);

    // cambi di traccia senza scatti: lo scarto si riassorbe in circa un secondo
    if (ent.tx !== undefined) { const jx = ent.tx - x, jz = ent.tz - z; if (Math.hypot(jx, jz) > .12 + ent.speed * dt * 2) { ent.ex += jx; ent.ez += jz; } }
    ent.tx = x; ent.tz = z; { const l = Math.hypot(ent.ex, ent.ez), k = l > 1e-4 ? Math.max(0, 1 - Math.min(l * (1 - Math.exp(-dt * 2.6)), 1.1 * dt) / l) : 0; ent.ex *= k; ent.ez *= k; x += ent.ex; z += ent.ez; }

    // strisce lungo la via: si attraversa esclusivamente sulle strisce pedonali
    if (!libero(r) && !ent.con) { const w = zebraPresso(x, z, 2.2); let l = null;
      if (w && ent.zeb !== w[0].k) { ent.zeb = w[0].k; if (Math.random() < .42) l = [w[1], w[2]]; } else if (!w) ent.zeb = -1;
      if (l) { const [X, Z] = dove(r, ent.idx, ent.t, -ent.side), q = l[1]; if (Math.hypot(X - q[0], Z - q[1]) < 6 && qualita(r, ent.idx, -ent.side) > 0 && sgombro(x, z, X, Z)) { ent.side = -ent.side; ent.ex = ent.ez = 0; ent.tra = { x, z, l: [...l.map(q => [...q]), [X, Z]], yaw: ent.yaw }; } } }
    return chiudi(x, z, Math.atan2(ddx * ent.dir, ddz * ent.dir), r);
  }

  // ---- incontri ravvicinati. g: chi guida il giocatore { x, z, yaw, vx, vz, hw, hl, mezzo }
  let eventi = { investito() {} };
  const scansa = (e, dx, dz, dt, forza = 3.8) => {
    const X = e.m.G.position.x + dx * 1.15, Z = e.m.G.position.z + dz * 1.15;
    if (city.solidAt(X, Z)) return false;
    e.sx += dx * dt * forza; e.sz += dz * dt * forza; e.salta = Math.max(e.salta || 0, .35); return true;
  };
  /** Istinto naturale di evitare qualsiasi auto/mezzo in corsa (sia del giocatore che del traffico) prima di essere investiti. */
  const schivaMezzo = (e, ox_, oz_, vx_, vz_, hw_, dt) => {
    const p = e.m.G.position, v = Math.hypot(vx_, vz_);
    if (v < 1.6) return false;
    const a = p.x - ox_, b = p.z - oz_, t = (a * vx_ + b * vz_) / (v * v);
    if (t < -.05 || t > 2.6) return false;
    const mx = a - vx_ * Math.max(0, t), mz = b - vz_ * Math.max(0, t), m = Math.hypot(mx, mz);
    const marg = hw_ + 1.45;
    if (m >= marg) return false;
    // sceglie la direzione laterale perpendicolare alla traiettoria dell'auto che allontana di più (preferendo il marciapiede)
    const lx = -vz_ / v, lz = vx_ / v;
    const lat = a * lx + b * lz, s0 = Math.abs(lat) > .08 ? Math.sign(lat) : (e.side || 1);
    const forza = t < .85 ? 8.2 : 5.6;
    e.sosta = 0; e.occhio = Math.max(e.occhio || 0, 1.4); e.fretta = Math.max(e.fretta || 0, 1.6);
    if (!scansa(e, lx * s0, lz * s0, dt, forza)) scansa(e, -lx * s0, -lz * s0, dt, forza);
    return true;
  };
  function reagisci(e, g, dt) {
    const p = e.m.G.position; if (Math.abs(p.y - g.y) > 2.2) return;   // chi è sulla via sopra la galleria
    let a = p.x - g.x, b = p.z - g.z; const v = Math.hypot(g.vx, g.vz);
    if (g.mezzo) {
      const s = Math.sin(g.yaw), c = Math.cos(g.yaw), av = a * s + b * c, la = a * c - b * s;
      if (Math.abs(av) < g.hl + .22 && Math.abs(la) < g.hw + .2 && !g.magico) {                      // toccato
        if (v > 2) { const d = Math.sign(la) || 1, centro = 1 - .45 * Math.min(1, Math.abs(la) / (g.hw + .2)) ** 2, r = scambio(v, g.peso || 90).preso * centro * .85, sb = r * .22 * Math.abs(la) / (g.hw + .2) * d;   // di spigolo si prende meno colpo e si viene girati di lato
          if (r < 1.7) { e.sx += c * d * r * .5 + g.vx / v * r * .4; e.sz += -s * d * r * .5 + g.vz / v * r * .4; e.salta = .6; eventi.investito(e, v); return; }   // colpo lieve: barcolla e si sposta
          const auto_ = g.hw > .6, dx = g.vx / v, dz = g.vz / v, vy = auto_ ? Math.min(3.4, r * .16) : .3, alto = auto_ ? .68 : 1.02, R = eventi.lancia?.(e.m, { vel: { x: dx * r + c * sb, y: vy, z: dz * r - s * sb }, om: Math.max(-5, Math.min(5, (alto - .95) * r / .23)), dv: r, resta: Math.min(12, 1 + .7 * r), yaw: e.yaw }, { x: dx, z: dz });
          e.cade = R ? { R, x: p.x, z: p.z, dv: r } : corpo({ x: p.x, z: p.z, y: p.y, vx: dx * r + c * sb, vz: dz * r - s * sb, vy, alto, yaw: e.yaw, dv: r }); eventi.investito(e, v); return; }
        const d = Math.sign(la) || 1; e.sx += c * d * dt * 2; e.sz -= s * d * dt * 2;
      } else if (v > 1.6) {
        schivaMezzo(e, g.x, g.z, g.vx, g.vz, g.hw, dt);
      }
    } else { const d = Math.hypot(a, b); if (d < .62 && d > .01) { const k = (.62 - d) / d; e.sx += a * k * Math.min(1, dt * 14); e.sz += b * k * Math.min(1, dt * 14); } }
  }
  /** Chi è a terra: scivola, resta giù qualche secondo, si rialza e riprende la sua strada. */
  function caduto(e, dt, g) {
    { const q = e.cade, R = q.R; if (R) { const p = e.m.G.position; e.ex += p.x - q.x; e.ez += p.z - q.z; q.x = p.x; q.z = p.z; e.speed = 0; if (R.finita) { e.yaw = R.yaw; e.cade = null; e.sosta = 1.5 + Math.random() * 2 + q.dv * .3; } return; } }
    if (g?.mezzo && e.cade.su <= 0) { // chi è a terra davanti al mezzo viene spinto, non attraversato
      const q = e.cade, s = Math.sin(g.yaw), c = Math.cos(g.yaw), a = q.x - g.x, b = q.z - g.z, av = a * s + b * c, la = a * c - b * s, v = g.vx * s + g.vz * c;
      if (Math.abs(la) < g.hw + .15 && Math.abs(av) < g.hl + .45 && q.t > .1 && Math.sign(av) === Math.sign(v) && q.vx * s * Math.sign(v) + q.vz * c * Math.sign(v) < Math.abs(v)) { q.vx = g.vx * 1.04; q.vz = g.vz * 1.04; q.terra = 0; eventi.trascina?.(dt); } }
    const q = e.cade, G = e.m.G, x = q.x, z = q.z, fine = passo(q, dt, (X, Z) => (city.quota || H)(X, Z, e.road), (X, Z) => city.solidAt(X, Z)); e.ex += q.x - x; e.ez += q.z - z; e.speed = 0; e.yaw = q.yaw; posa(q, G);
    if (fine) { e.cade = null; G.rotation.set(0, e.yaw, 0); e.sosta = 1.5 + Math.random() * 2 + q.dv * .3; }
  }

  /** Chi cammina in compagnia: a fianco se c'è posto, altrimenti un passo dietro; da fermi ci si guarda. */
  function accanto(e, dt) {
    const L = e.con, p = L.m.G.position; if (!L.road || L.yaw == null || L.cade) return null; const nuovo = !e.road, k = L.speed < .25 ? .82 : .66, s = Math.sin(L.yaw), c = Math.cos(L.yaw), prova = (a, b) => { const x = p.x + c * a + s * b, z = p.z - s * a + c * b; return city.solidAt(x, z) || city.pub && (city.pub(x, z) === 0 || !libero(L.road) && !L.tra && city.pub(p.x, p.z) === 2 && city.pub(x, z) !== 2) ? null : [x, z]; };
    const q = prova(k * (e.lato_ ||= 1), 0) || (e.lato_ = -e.lato_, prova(k * e.lato_, 0)) || prova(0, -.95) || [p.x, p.z]; e.road = L.road; e.idx = L.idx; e.t = L.t; e.dir = L.dir; e.ex = e.ez = 0; e.tx = undefined;
    if (nuovo) { e.qx = q[0]; e.qz = q[1]; e.sx = e.sz = 0; } const x0 = e.qx, z0 = e.qz, f = 1 - Math.exp(-dt * 3); e.qx += (q[0] - e.qx) * f; e.qz += (q[1] - e.qz) * f; e.speed += (Math.hypot(e.qx - x0, e.qz - z0) / Math.max(dt, 1e-3) - e.speed) * (1 - Math.exp(-dt * 8)); if (nuovo || e.speed > 4) e.speed = L.speed;
    return { x: e.qx, y: (city.quota || H)(e.qx, e.qz, L.road), z: e.qz, yaw: L.speed < .25 ? Math.atan2(p.x - e.qx, p.z - e.qz) : L.yaw };
  }

  /** Clacson o campanello da (x,z) verso yaw: chi è davanti in strada si sposta, chi è vicino si volta; le auto ferme davanti si danno una mossa. */
  function clacson(x, z, yaw, piano = false, io = false) {
    const s = Math.sin(yaw), c = Math.cos(yaw), R = piano ? 14 : 30; let n = 0;
    for (const e of peds) { if (!e.road || e.cade) continue; const p = e.m.G.position, a = p.x - x, b = p.z - z, d = Math.hypot(a, b); if (d > R) continue; n++; if (Math.random() < .85) e.occhio = 1.2 + Math.random() * 1.6;
      const av = a * s + b * c, la = a * c - b * s; if (av < -1 || Math.abs(la) > 2.4 || city.pub?.(p.x, p.z) === 2 && Math.abs(la) > 1.2) continue;
      e.sosta = 0; e.fretta = 2.5; if (!e.tra) { const k = Math.sign(la) || 1; e.via_ = { x: c * k, z: -s * k, t: .55 }; } }
    const ingorgo = piano && !io ? 0 : traffico.clacson(x, z, yaw, io); return io ? { gente: n, ingorgo } : n;
  }

  let tempo = 0, giro = 0; const oss = [], guarda = {};
  return {
    /** quante persone si vedono entro R metri */
    quanti(x, z, R) { let n = 0; for (const e of peds) if (e.m.G.visible && Math.hypot(e.m.G.position.x - x, e.m.G.position.z - z) < R) n++; return n; },
    root, peds, traffico, clacson, qualita, zebre, set eventi(e) { eventi = e; traffico.eventi = e; },
    /** g: ingombro e velocità di chi gioca; altri: auto smosse dagli urti; ora: ora del giorno; pioggia: meteo attuale */
    update(dt, playerPos, darkAmt, cam, g = null, altri = [], ora = 12, pioggia = false) {
      const px = playerPos.x, pz = playerPos.z;
      if (cam) { cam.getWorldDirection(fw); const l = Math.hypot(fw.x, fw.z); ox = cam.position.x; oz = cam.position.z; if (l > .35) { fx = fw.x / l; fz = fw.z / l; apre = Math.cos(Math.min(3, Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + .15)); } else apre = -2; }
      aggiornaVicine(px, pz);

      tempo += dt; giro++;
      peds.forEach((e, i) => {
        // ogni tanto ci si ferma (chiacchiere, vetrina, telefono); chi fa jogging non si ferma a caso
        if (e.sosta > 0) {
          e.sosta -= dt;
          if (e.scenaT > 0) { e.scenaT -= dt; if (e.scenaT <= 0) { e.scena = null; if (e.amico) e.amico.scena = null; } }
        } else if (!e.correOra && (e.prossima -= dt) < 0) {
          e.sosta = (4 + Math.random() * 8) * e.C.pausa * (e.amico ? 1.8 : 1);
          e.prossima = 25 + Math.random() * 55;
          if (e.amico && !e.amico.cade) {
            const qs = Math.random();
            if (qs < .18) { e.scena = e.amico.scena = 'litiga'; e.scenaT = 6 + Math.random() * 5; }
            else if (qs < .32) { e.scena = e.amico.scena = 'abbraccia'; e.scenaT = 3.2 + Math.random() * 1.4; }
            else { e.scena = e.amico.scena = null; e.scenaT = 0; }
          }
        }
        if (e.lascia) { if (!e.cade && e.road && Math.hypot(e.sx || 0, e.sz || 0) < 1.5) scansa(e, e.lascia.x, e.lascia.z, dt * .5); e.sosta = Math.min(e.sosta, .3); e.lascia = null; }
        if (e.via_) { if (!e.cade && e.road) scansa(e, e.via_.x, e.via_.z, dt); if ((e.via_.t -= dt) < 0) e.via_ = null; }
        if (e.cade) { e.tra = null; caduto(e, dt, g); const M = e.m, d = Math.hypot(M.G.position.x - px, M.G.position.z - pz); M.G.visible = d < 175; if (e.cade?.R) return; M.animate(0, e.phase, false, dt, tempo + i, 0, 0); if (e.cade && d < 60) abbandona(M, e.cade); return; }
        // non si mette piede in strada davanti a un'auto che arriva, e si schivano istintivamente le auto in corsa del traffico
        let cede = false;
        if (e.road && e.yaw != null) {
          const p = e.m.G.position, s = Math.sin(e.yaw) * 1.1, c = Math.cos(e.yaw) * 1.1;
          for (const o of traffico.ost) {
            const v = Math.hypot(o.vx, o.vz); if (!o.c || v < 1.2) continue;
            if (Math.hypot(p.x - o.x, p.z - o.z) < 28 && v > 2.2) schivaMezzo(e, o.x, o.z, o.vx, o.vz, o.hw || .95, dt);
            const a = p.x + s - o.x, b = p.z + c - o.z, t = (a * o.vx + b * o.vz) / v; if (t < 0 || t > 3.5 + v * 1.4) continue;
            const l = (a * o.vz - b * o.vx) / v, l0 = ((p.x - o.x) * o.vz - (p.z - o.z) * o.vx) / v;
            if (Math.abs(l) < 1.9 && Math.abs(l0) >= Math.abs(l) && Math.abs(l0) > 1.2) { cede = true; break; }
          }
        }
        e.occhio = Math.max(0, e.occhio - dt); e.fretta = Math.max(0, e.fretta - dt);
        e.salta = Math.max(0, (e.salta || 0) - dt); const vuole = e.salta > 0 ? 3.4 : (e.sosta > 0 && !e.tra) || cede ? 0 : e.fretta > 0 ? Math.max(e.v * 1.7, 2.2) : e.v * (1 + .10 * Math.sin(tempo * .21 + i * 2.3) + .06 * Math.sin(tempo * .57 + i)); if (!e.con) e.speed += (vuole - e.speed) * (1 - Math.exp(-dt * 4));
        const res = e.con ? accanto(e, dt) : stepEntity(e, dt, px, pz, 115); if (e.con && !res) togli(e);
        if (!res) { e.yaw = null; return; }
        const M = e.m, d = Math.hypot(res.x - px, res.z - pz);
        if (e.amico && e.sosta > 0 && e.speed < .3 && e.amico.road) res.yaw = Math.atan2(e.amico.m.G.position.x - res.x, e.amico.m.G.position.z - res.z);
        const prima_ = e.yaw; e.yaw = e.yaw == null ? res.yaw : e.yaw + Math.atan2(Math.sin(res.yaw - e.yaw), Math.cos(res.yaw - e.yaw)) * (1 - Math.exp(-dt * (e.speed < .3 ? 2.2 : 5)));
        if (prima_ != null) { const g = Math.atan2(Math.sin(e.yaw - prima_), Math.cos(e.yaw - prima_)) / Math.max(dt, .004); e.volta = (e.volta || 0) + (g - (e.volta || 0)) * (1 - Math.exp(-dt * 8)); }
        { const k = Math.exp(-dt * (e.salta > 0 ? .2 : .9)); e.sx = (e.sx || 0) * k; e.sz = (e.sz || 0) * k; const l = Math.hypot(e.sx, e.sz); if (l > 2) { e.sx *= 2 / l; e.sz *= 2 / l; } }
        const vicino = d < 75, prevX = M.G.position.x, prevZ = M.G.position.z, avevaPos = !e.appenaNato;
        let nx = res.x + e.sx, nz = res.z + e.sz;
        if (bloccatoPed(nx, res.y, nz, vicino)) {
          // aggira dolcemente arredi rigidi (vasi, fioriere, tavolini, panchine, botti, pali) e auto in sosta
          const sn = Math.sin(e.yaw), cs = Math.cos(e.yaw); let trovato = false;
          for (const lat of [.42, -.42, .80, -.80, 1.15, -1.15]) {
            const tx = nx + cs * lat, tz = nz - sn * lat;
            if (!bloccatoPed(tx, res.y, tz, vicino)) {
              const step = Math.min(1, dt * 6);
              e.sx += (tx - nx) * step; e.sz += (tz - nz) * step;
              nx = res.x + e.sx; nz = res.z + e.sz;
              if (bloccatoPed(nx, res.y, nz, vicino)) { nx = tx; nz = tz; }
              trovato = true; e.bloccoT = 0; break;
            }
          }
          if (!trovato) {
            if (avevaPos && !bloccatoPed(prevX, res.y, prevZ, vicino)) { nx = prevX; nz = prevZ; }
            e.speed = 0; e.bloccoT = (e.bloccoT || 0) + dt;
            if (e.bloccoT > 1.0 && !e.con) { e.dir = -e.dir; e.tra = null; e.bloccoT = 0; }
          }
        } else e.bloccoT = 0;
        e.appenaNato = false;
        M.G.position.set(nx, (city.quota || H)(nx, nz, e.road), nz); M.G.rotation.set(0, e.yaw, 0); if (g && Math.hypot(nx - g.x, nz - g.z) < 42) { reagisci(e, g, dt); if (e.cade) return; }
        const vista = d < 14 || (d < 175 * Math.max(.7, VISTA.q) && (!VISTA.v || VISTA.v.basso(res.x, res.z))); M.G.visible = vista;   // dietro le case si cammina, ma non si disegna né si anima
        M.setLod(d < 5 && !mobile ? 0 : d < (mobile ? 16 : 26) ? 1 : 2);
        M.L[M.lod].castShadow = d < (mobile ? 18 : 40);
        e.phase += dt * e.speed / M.falcata(e.speed) * 6.28318; e.acc += dt;
        // da lontano lo scheletro si aggiorna meno spesso
        if (!vista) return;
        const ogni = d < 22 ? 1 : d < 50 ? 2 : d < 90 ? 4 : 8;
        if ((giro + i) % ogni) return;
        // il gesto si sorteggia quando ci si ferma o si riparte, con transizioni calme e naturali
        { const fermo = e.speed < .3, compagnia = e.con || e.amico; if (fermo && e.scena) { e.scelto = e.scena; } else if (fermo !== e.eraFermo || (e.durata -= e.acc) < 0) { e.eraFermo = fermo; e.durata = fermo ? 6 + Math.random() * 12 : 16 + Math.random() * 40; const L = fermo ? DA_FERMO(e) : DA_PASSO(e); e.scelto = sorte(compagnia ? L.filter(q => !/telefono|chiama/.test(q || '')) : L, e.scelto); } }
        const verso = Math.atan2(px - res.x, pz - res.z) - e.yaw, vg = Math.atan2(Math.sin(verso), Math.cos(verso));
        const passetto = e.speed < .3 ? Math.min(.55, Math.abs(e.volta || 0) * .45) : 0; if (passetto > .08) e.phase += e.acc * 5.2;      // girarsi da fermi costa qualche passo, non si ruota sui piedi
        M.animate(e.speed + (passetto > .08 ? passetto : 0), e.phase, false, e.acc, (tempo + i * 1.7) * (e.I.molle || 1), 0, (d < 4.5 || e.occhio > 0) && Math.abs(vg) < 1.3 ? vg * .8 : e.occhio > 0 && d < 30 ? Math.sign(vg) * 1.05 : 0); if (d < 34) anima(M, e.I, e.speed, e.phase, tempo, e.acc, d < 4.5 || e.occhio > 0 || e.gn === 'telefono' && e.gk > .3, d < 16); { // gesti: si entra e si esce con dolcezza; in compagnia si chiacchiera
          const vuoi = e.salta > 0 ? null : e.scelto; if (vuoi && !e.gn) e.gn = vuoi; e.gk += ((vuoi && vuoi === e.gn ? 1 : 0) - e.gk) * (1 - Math.exp(-e.acc * 5)); if (e.gk < .03 && vuoi !== e.gn) e.gn = vuoi;
          for (const o of e.cose) o.visible = d < (mobile ? 25 : 45) && (o.name !== 'cellulare' || e.gk > .3 && (e.gn === 'telefono' || e.gn === 'chiama'));
          if (d < 50) { if (e.C.curvo && d < 30) gesto(M, 'curvo', 1, e.C.curvo); if (e.gn) gesto(M, e.gn, e.gk, e.gn === 'bastone' ? e.phase : tempo + i, e.alt); } } e.acc = 0;
      });

      siediti(px, pz, dt, ora, pioggia);
      // ---- Evitamento preventivo e separazione laterale NPC ↔ NPC: mai scontri a loop faccia a faccia
      const attivi = peds.filter(e => e.road && !e.cade && e.yaw != null);
      for (let i = 0; i < attivi.length; i++) {
        const a = attivi[i], pa = a.m.G.position, vicA = Math.hypot(pa.x - px, pa.z - pz) < 75;
        for (let j = i + 1; j < attivi.length; j++) {
          const b = attivi[j], pb = b.m.G.position;
          if (Math.abs(pa.y - pb.y) > 1.8) continue;
          const dx = pb.x - pa.x, dz = pb.z - pa.z, d2 = dx * dx + dz * dz;
          if (d2 > 6.76) continue; // controllo fino a 2.6 m di anticipo
          const d = Math.sqrt(d2);
          const sA = Math.sin(a.yaw), cA = Math.cos(a.yaw), sB = Math.sin(b.yaw), cB = Math.cos(b.yaw);
          if (d < .82) {
            // spinta prevalentemente laterale (regola della destra) così si superano al primo passo invece di incastrarsi in loop
            const ux = d > .01 ? dx / d : cA, uz = d > .01 ? dz / d : -sA;
            const lx = -uz, lz = ux; // perpendicolare per scartare di lato
            const push = (.82 - d) * .45, lat = .34, vicB = Math.hypot(pb.x - px, pb.z - pz) < 75;
            const ax = pa.x - ux * push + lx * lat, az = pa.z - uz * push + lz * lat;
            const bx = pb.x + ux * push - lx * lat, bz = pb.z + uz * push - lz * lat;
            if (!bloccatoPed(ax, pa.y, az, vicA)) { a.sx += (-ux * push + lx * lat) * .6; a.sz += (-uz * push + lz * lat) * .6; pa.x = ax; pa.z = az; }
            if (!bloccatoPed(bx, pb.y, bz, vicB)) { b.sx += (ux * push - lx * lat) * .6; b.sz += (uz * push - lz * lat) * .6; pb.x = bx; pb.z = bz; }
          } else if (a.con !== b && b.con !== a) {
            // evitamento preventivo fluido: chi viene incontro si sposta leggermente a destra con largo anticipo
            const fronte = sA * sB + cA * cB < -.15 && dx * sA + dz * cA > 0;
            const corsia = Math.abs(dx * cA - dz * sA) < .95;
            if (fronte && corsia) {
              const f = d < 1.5 ? 2.6 : 1.5;
              if (!scansa(a, cA, -sA, dt, f)) scansa(a, -cA, sA, dt, f);
              if (!scansa(b, cB, -sB, dt, f)) scansa(b, -cB, sB, dt, f);
            }
          }
        }
        for (const q of seduti) {
          if (!q.b || !q.m.G.visible) continue;
          const ps = q.m.G.position; if (Math.abs(pa.y - ps.y) > 1.8) continue;
          const dx = pa.x - ps.x, dz = pa.z - ps.z, d = Math.hypot(dx, dz);
          if (d < .72 && d > .01) {
            const push = .72 - d, ax = pa.x + dx / d * push, az = pa.z + dz / d * push;
            if (!bloccatoPed(ax, pa.y, az, vicA)) { a.sx += dx / d * push; a.sz += dz / d * push; pa.x = ax; pa.z = az; }
          }
        }
      }
      oss.length = 0; for (const o of altri) oss.push(o); if (g) oss.push({ ...g, io: true });
      for (const e of peds) if (e.road) { const p = e.m.G.position; if (Math.hypot(p.x - px, p.z - pz) < 120) oss.push({ x: p.x, z: p.z, yaw: e.yaw || 0, vx: Math.sin(e.yaw || 0) * e.speed, vz: Math.cos(e.yaw || 0) * e.speed, hw: e.cade ? .9 : .28, hl: e.cade ? .9 : .28, ped: e }); }
      guarda.ox = ox; guarda.oz = oz; guarda.fx = fx; guarda.fz = fz; guarda.apre = apre;
      traffico.update(dt, playerPos, ora, VISTA.v, guarda, oss);
    }
  };
}
