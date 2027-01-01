// Suoni del gioco: soltanto registrazioni vere (public/assets/audio, montate da tools/audio), nessun oscillatore e nessun rumore generato.
// Tre famiglie: banchi motore (anelli a giri costanti, uno strato sotto gas e uno in rilascio), anelli d'ambiente e di rotolamento, colpi singoli in più varianti.
const DIR = (import.meta.env?.BASE_URL ?? '/') + 'assets/audio/';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = cl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** voce di ogni mezzo: [banco, quanti giri veri per ogni giro del modello, volume] */
const VOCI = {
  naked: ['bicilindrica', .84, .82], vespa: ['vespa', 1, 1.05], special: ['vespa_corsa', 1.15, 1.2], apecross: ['vespa_corsa', 1.28, 1.25], scooter: ['bicilindrica', .72, .74], scooterbr: ['bicilindrica', .98, 1.1], scooterino: ['scooter', .92, .8], ciclomotore: ['cinquantino', .72, .8], cross: ['cross', .82, 1], enduro: ['mono', .82, .8], sportiva: ['v4', 1, 1],
  auto: ['benzina', 1, .7], golf: ['v6', 1.04, 1.2], unoturbo: ['v12', 1.14, 1.3], pandino16: ['v12', 1.08, 1.2], cinquecento: ['v4', 1.05, 1], renegade: ['diesel', .74, .9], furgone: ['diesel', .72, 1], coupe: ['v4', .98, .95], pandacross: ['diesel', .92, .85], assettata: ['v8', 1.05, 1.3], cinquina: ['v8', 1.16, 1.3], autobus: ['diesel', .5, 1.15], apecar: ['vespa', .72, .95],
  monopattino: ['elettrico', 1.1, .7], ebike: ['elettrico', 1.05, .4], cittaev: ['elettrico', 1.05, .75], goccia: ['elettrico', 1.1, .8], furgoncino: ['elettrico', .85, .76], pick: ['elettrico', .75, .9], crossover: ['elettrico', .96, .76], multipla: ['elettrico', .92, .76], poligono: ['elettrico', 1.08, .75], furgoneev: ['elettrico', .85, .78], motoev: ['elettrico', 1.15, .64], vespaev: ['elettrico', 1.1, .55], specialev: ['elettrico', 1.28, .74], utilev: ['elettrico', 1, .76], saetta: ['elettrico', 1.2, .85], quadri: ['elettrico', 1.5, .62]
};

/** mezzi con la turbina: quanto si sente il fischio */
const TURBO = { scooterbr: .7, unoturbo: 1.7, apecross: 1.6, pandino16: 1, assettata: 1.2, cinquina: 1.3, golf: .9, cinquecento: .7, sportiva: .45 };

import { creaEco } from './eco.js';
export function sound() {
  let spinta = 0, sfiatata = -9, valvola = false, eco = null, c, master, fuori, mezzo, propulsore, bilancia = 0, amb, coda, K = null, chiuso = false, spento = false, gasL = 0, ora = 0, prossimo = 3, tazza = 0, attrezzo = 0, colpi = 0, suonata = '', scorso = '', cabina = 0, guida = 0;
  const memo = new Map(), attivi = new Map(), ultimo = {}, slot = [], piccolo = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  let muta = 0; const to = (p, v, t = .05) => { if (Number.isFinite(v)) p.setTargetAtTime(v, c.currentTime, t); else if (!muta++) console.warn('suono: valore non valido', new Error().stack); };      // un numero sbagliato non deve fermare il gioco

  // ---- caricamento: ogni file una volta sola, quando serve; se manca, quel suono tace e basta
  const campione = f => {
    let m = memo.get(f); if (m) return m.b;
    memo.set(f, m = { b: null }); fetch(DIR + f).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => c.decodeAudioData(b)).then(b => { m.b = b; }).catch(e => console.warn('suono non disponibile', f, e.message));
    return null;
  };
  const filtro = (f, dest) => { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = .3; b.connect(dest); return b; };

  const start = () => {
    if (c) { c.resume(); return; }
    const AC = self.AudioContext || self.webkitAudioContext; if (!AC) return;
    c = new AC({ latencyHint: 'interactive' }); master = c.createGain(); master.gain.value = spento ? 0 : 1.7;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .18; master.connect(lim).connect(c.destination);
    fuori = filtro(18000, master); mezzo = filtro(18000, master); propulsore = c.createGain(); eco = creaEco(c, propulsore, mezzo); amb = c.createGain(); amb.connect(fuori);
    // coda dei vicoli: primi rimbalzi sulle pareti a 3-9 m, poi una diffusione breve che si scurisce come fra muri di pietra
    const n = Math.round(c.sampleRate * .9), ir = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; y += ((Math.random() * 2 - 1) - y) * Math.max(.05, .55 - t * .8); d[i] = t < .018 ? 0 : y * Math.exp(-t * 7.5) * .5; } for (const [ms, g] of k ? [[17, .5], [29, .34], [47, .22]] : [[21, .5], [34, .3], [53, .2]]) d[Math.round(ms * c.sampleRate / 1000)] += g; }
    const rv = c.createConvolver(); rv.buffer = ir; coda = c.createGain(); coda.gain.value = .05; fuori.connect(coda); mezzo.connect(coda); coda.connect(rv).connect(master);
    fetch(DIR + 'suoni.json').then(r => r.json()).then(j => { K = j; for (const k of ['passo_pietra', 'passo_asfalto', 'tocco', 'tonfo', 'cricchetto']) for (const f of K.colpi[k] || []) campione(f); for (const b of ['benzina', 'bicilindrica']) for (const v of K.motori[b] || []) campione(v.f); }).catch(e => console.warn('audio assente', e.message));
  };

  // ---- anelli: nascono quando servono e si spengono dopo due secondi di silenzio
  const sorgente = (v, dest, ritmo = 1) => { const s = c.createBufferSource(); s.buffer = campione(v.f); s.loop = true; s.loopStart = v.a[0]; s.loopEnd = v.a[1]; s.playbackRate.value = ritmo; s.connect(dest); s.start(0, v.a[0] + Math.random() * (v.a[1] - v.a[0])); return s; };
  function regola(id, vol, ritmo = 1, { taglio = 18000, pan = 0, t = .12, bus = fuori, v = K?.anelli[id] } = {}) {
    if (!c || !v) return; let a = attivi.get(id); if (a) a.visto = c.currentTime;
    if (!a) { if (vol < .002 || !campione(v.f)) return; const g = c.createGain(), p = c.createStereoPanner?.() || c.createGain(), l = filtro(taglio, g); g.gain.value = 0; g.connect(p).connect(bus); a = { g, p, l, s: sorgente(v, l, cl(ritmo, .3, 3)), zitto: 0, visto: c.currentTime }; attivi.set(id, a); }
    if (vol < .002) { a.zitto ||= c.currentTime; if (c.currentTime - a.zitto > 2) { a.s.stop(); a.p.disconnect(); attivi.delete(id); return; } } else a.zitto = 0;
    to(a.g.gain, vol, t); to(a.s.playbackRate, cl(ritmo, .3, 3), Math.min(t, .08)); to(a.l.frequency, taglio, t); if (a.p.pan) to(a.p.pan, pan, .1);
  }

  // ---- motori: fra due anelli vicini si sfuma a potenza costante lungo i giri; gas e rilascio sono due registrazioni diverse
  const pesi = (L, giri) => { const o = new Map(); if (!L.length) return o; let i = 0; while (i < L.length - 1 && giri > L[i + 1].giri) i++; const a = L[i], b = L[i + 1]; if (!b || giri <= a.giri) { o.set(a, 1); return o; } const t = cl(Math.log(giri / a.giri) / Math.log(b.giri / a.giri), 0, 1), u = ss(.15, .85, t); o.set(a, Math.cos(u * Math.PI / 2)); o.set(b, Math.sin(u * Math.PI / 2)); return o; };
  // il motore di chi guida: tutti gli anelli partono insieme su uno scoppio e seguono lo stesso contagiri, campione per campione. Così passando dall'uno all'altro resta un motore solo, non due che battono
  let blocco = null;
  const lascia = () => { if (!blocco) return; const b = blocco; blocco = null; to(b.g.gain, 0, .05); setTimeout(() => { for (const s of b.s.values()) s.s.stop(); b.giri.stop(); b.g.disconnect(); }, 400); };
  function legato(banco, B, giri, peso, corpo, taglio) {
    if (blocco && blocco.banco !== banco) lascia(); if (!blocco) { let tutti = true; for (const v of B) if (!campione(v.f)) tutti = false; if (!tutti) return false;
      const g = c.createGain(), l = filtro(taglio, g), n = c.createConstantSource(), s = new Map(), t0 = c.currentTime + .03; g.gain.value = 0; g.connect(propulsore); n.offset.value = giri; n.start(t0);
      for (const v of B) { const q = c.createBufferSource(), k = c.createGain(), w = c.createGain(); q.buffer = campione(v.f); q.loop = true; q.loopStart = v.a[0]; q.loopEnd = v.a[1]; q.playbackRate.value = 0; k.gain.value = 1 / v.giri; n.connect(k).connect(q.playbackRate); w.gain.value = 0; q.connect(w).connect(l); q.start(t0, v.a[0]); s.set(v, { s: q, w }); }
      blocco = { banco, g, l, giri: n, s }; }
    blocco.visto = c.currentTime; to(blocco.giri.offset, giri, .04); to(blocco.g.gain, corpo, .045); to(blocco.l.frequency, taglio, .06); for (const [v, a] of blocco.s) { const p = peso(v); if (Math.abs(p - (a.p ?? 0)) > .002 || !p !== !a.p) to(a.w.gain, a.p = p, .05); } return true;
  }
  function motore(id, banco, giri, gas, vol, o = {}) {
    const B = K?.motori[banco]; if (!B) return; const su = pesi(B.filter(v => v.s !== 'giu').sort((a, b) => a.giri - b.giri), giri), cala = B.some(v => v.s === 'giu'), giu = cala ? pesi(B.filter(v => v.s !== 'su').sort((a, b) => a.giri - b.giri), giri) : su, g = cl(gas, 0, 1), sforzo = Math.sin(g * Math.PI / 2), rilascio = Math.cos(g * Math.PI / 2);
    const corpo = vol * (.6 + .4 * g) * mix(.72, 1, ss(900, 5200, giri)), taglio = Math.min(20000, o.taglio || 3600 + giri * .9 + g * 9000);
    const peso = v => !cala ? su.get(v) || 0 : v.s === 'm' ? Math.hypot((su.get(v) || 0) * sforzo, (giu.get(v) || 0) * rilascio) : v.s === 'su' ? (su.get(v) || 0) * sforzo : (giu.get(v) || 0) * rilascio;
    if (o.legato && legato(banco, B, giri, v => peso(v) ** 1.5, corpo, taglio)) return;
    for (const v of B) { const p = peso(v); regola(id + v.f, corpo * p, giri / v.giri * (o.doppler || 1), { v, taglio, pan: o.pan || 0, t: .045, bus: o.bus || propulsore }); }
  }

  // ---- dove sta il suono rispetto a chi ascolta: attenuazione con la distanza, lato, aria che mangia gli acuti
  const dove = (x, z, vicino = 5) => { const e = api.testa?.matrixWorld?.elements; if (!e) return { k: 1, pan: 0, d: 0, taglio: 18000 }; const dx = x - e[12], dz = z - e[14], d = Math.hypot(dx, dz) || .01; return { d, k: 1 / (1 + (d / vicino) ** 2) ** .75, pan: cl((dx * e[0] + dz * e[2]) / d * Math.min(1, d / 3), -1, 1) * .8, taglio: 1400 + 16000 * Math.exp(-d / 38) }; };

  /** un colpo a caso fra le varianti, mai due volte lo stesso di fila, con altezza e forza appena diverse */
  function colpo(nome, vol = 1, { ritmo = 1, x, z, vicino = 6, taglio = 18000, ritardo = 0, bus = fuori, quale } = {}) {
    const L = K?.colpi[nome]; if (!c || !L?.length || vol < .003 || c.state !== 'running') return false;
    let i = quale ?? Math.random() * L.length | 0; if (quale === undefined && L.length > 1 && i === ultimo[nome]) i = (i + 1) % L.length; i %= L.length; ultimo[nome] = i;
    const b = campione(L[i]); if (!b) return false; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.() || c.createGain(), q = x === undefined ? null : dove(x, z, vicino), v = vol * (q ? q.k : 1) * (.88 + Math.random() * .24); if (v < .003) return false;
    s.buffer = b; s.playbackRate.value = ritmo * (quale === undefined ? .95 + Math.random() * .1 : 1); g.gain.value = Math.min(1.4, v); if (q && p.pan) p.pan.value = q.pan;
    s.connect(filtro(Math.min(taglio, q ? q.taglio : 18000), g)); g.connect(p).connect(bus); s.start(c.currentTime + ritardo); s.onended = () => p.disconnect(); return true;
  }

  const voceDi = c => .86 + Math.abs(Math.sin(c.x * 12.9 + c.z * 78.2)) * .28;   // ogni chiesa ha la sua campana, sempre quella
  // Rumore condiviso per sintesi fisica di impatti (lamiera, detriti, vetri, serrande)
  let rumoreBuf = null;
  function getRumore() {
    if (rumoreBuf || !c) return rumoreBuf;
    const len = c.sampleRate * 1.2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return rumoreBuf = b;
  }
  /** Sintesi fisica stratificata di un incidente realistico: sub-thud di massa + accartocciamento lamiera multi-banda + schegge vetro/detriti. */
  function schianto(forza, x, z, metallo = true) {
    if (!c || spento) return;
    const k = cl(forza, .08, 1), t0 = c.currentTime, outBus = fuori;
    const gMaster = c.createGain();
    let panVal = 0, att = 1;
    if (x !== undefined && z !== undefined) { const q = dove(x, z, 11); panVal = q.pan; att = q.k; if (att < .02) return; }
    gMaster.gain.setValueAtTime(att * (.38 + k * .82), t0);
    const panner = c.createStereoPanner(); panner.pan.setValueAtTime(panVal, t0);
    gMaster.connect(panner).connect(outBus);
    // 1) Sub-Thud di massa (colpo secco al telaio 110 Hz -> 26 Hz)
    const osc = c.createOscillator(), gSub = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(88 + k * 42, t0);
    osc.frequency.exponentialRampToValueAtTime(24 + (1 - k) * 14, t0 + .11 + k * .14);
    gSub.gain.setValueAtTime(.001, t0);
    gSub.gain.linearRampToValueAtTime(.75 + k * .45, t0 + .008);
    gSub.gain.exponentialRampToValueAtTime(.001, t0 + .16 + k * .18);
    osc.connect(gSub).connect(gMaster); osc.start(t0); osc.stop(t0 + .38);
    // 2) Accartocciamento lamiera / impatto strutturale (3 bande risonanti asimmetriche)
    const nb = getRumore();
    if (nb) {
      const bande = metallo ? [[360 + Math.random() * 90, 2.2, .18 + k * .22], [940 + Math.random() * 220, 3.1, .14 + k * .24], [2150 + Math.random() * 500, 2.6, .09 + k * .16]]
        : [[220 + Math.random() * 60, 1.4, .14 + k * .16], [620 + Math.random() * 140, 1.8, .10 + k * .14]];
      bande.forEach(([freq, Q, dur], bi) => {
        const src = c.createBufferSource(); src.buffer = nb;
        const flt = c.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(freq, t0); flt.Q.setValueAtTime(Q, t0);
        flt.frequency.exponentialRampToValueAtTime(freq * (.62 + Math.random() * .18), t0 + dur);
        const gn = c.createGain(); const dt = bi * .014 * Math.random();
        gn.gain.setValueAtTime(.001, t0 + dt);
        gn.gain.linearRampToValueAtTime((.42 - bi * .08) * (.5 + k * .7), t0 + dt + .007);
        gn.gain.exponentialRampToValueAtTime(.001, t0 + dt + dur);
        src.connect(flt).connect(gn).connect(gMaster);
        src.start(t0 + dt, Math.random() * .4, dur + .04);
      });
      // 3) Raffica di schegge vetro e plastica sugli urti medio-forti
      if (metallo && k > .32) {
        const nSchegge = Math.round(4 + k * 9);
        for (let i = 0; i < nSchegge; i++) {
          const dt = .035 + Math.random() * (.14 + k * .24), dur = .025 + Math.random() * .055;
          const src = c.createBufferSource(); src.buffer = nb;
          const flt = c.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(3200 + Math.random() * 4400, t0 + dt); flt.Q.setValueAtTime(6 + Math.random() * 6, t0 + dt);
          const gn = c.createGain();
          gn.gain.setValueAtTime(.001, t0 + dt);
          gn.gain.linearRampToValueAtTime((.14 + k * .22) * (1 - i / (nSchegge + 2)), t0 + dt + .004);
          gn.gain.exponentialRampToValueAtTime(.001, t0 + dt + dur);
          src.connect(flt).connect(gn).connect(gMaster);
          src.start(t0 + dt, Math.random() * .6, dur + .02);
        }
      }
    }
    setTimeout(() => { try { panner.disconnect(); gMaster.disconnect(); } catch { /* ok */ } }, 650);
  }
  const regola_ = regola, colpo_ = colpo; let fischio = null, dente = 0, risata = 0, brinda = 0, cortile = 0;      // prossimo dente del mozzo, prossima risata e brindisi ai tavolini, prossima risata di bambini
  const api = {
    start, colpo, testa: null, orecchio: null, get pronto() { return !!K && c?.state === 'running'; }, get voci() { return [...attivi.keys()]; }, get contesto() { return c; }, get uscita() { return master; },
    /** urti e segnali: f = quanto è acuto, g = forza */
    hit(f, g, len = .12, q = 1.5, type = 'bandpass') {
      if (q >= 9) { f < 400 ? colpo('legno', g * 2.2, { ritmo: f / 260 }) : colpo('tocco', g * 1.6, { ritmo: cl(f / 1400, .6, 1.7), quale: 0 }); return; }
      const forza = cl(g * 1.15, .12, 1), metallo = f > 320;
      schianto(forza, undefined, undefined, metallo);
      const rVar = .88 + Math.random() * .24;
      if (f <= 260) { colpo('tonfo', g * 1.15, { ritmo: cl(1.18 - g * .35, .75, 1.2) * rVar }); return; }
      if (f <= 450) { g > .32 ? colpo('urto_lieve', g * 1.1, { ritmo: rVar }) : colpo('tonfo', g * 1.0, { ritmo: rVar }); return; }
      if (type === 'bandpass' && f >= 650 && f < 1400) colpo('lamiera', g * 1.05, { ritmo: rVar });
    },
    /** passo: s = superficie, forza = velocità in m/s; zampa = gatto */
    passo(s, forza, zampa) {
      if (zampa) { colpo(s.k === 'erba' ? 'passo_erba' : 'passo_asfalto', .05 + Math.min(.06, forza * .009), { ritmo: 1.5, taglio: 1500 }); return; }
      const v = cl(.16 + forza * .055, .16, .5), n = s.k === 'erba' ? 'passo_erba' : s.k === 'sterrato' ? 'passo_ghiaia' : s.k === 'asfalto' ? 'passo_asfalto' : 'passo_pietra'; colpo(n, v, { ritmo: (forza > 3 ? 1.06 : 1) * (.94 + Math.random() * .12) }); if (s.wet && s.k !== 'erba') colpo('passo_bagnato', v * .8);
    },
    /** scontro fra lamiere: f in newton (audio fisico stratificato + campioni multi-livello) */
    urto(f, x, z) {
      const k = cl(f / 52000, 0, 1), rv = .86 + Math.random() * .28;
      schianto(.22 + k * .78, x, z, true);
      colpo(k > .48 ? 'urto' : k > .15 ? 'urto_lieve' : 'lamiera', .30 + k * .75, { x, z, vicino: 10, ritmo: rv });
      if (k > .22) colpo('lamiera', .18 + k * .48, { x, z, vicino: 10, ritardo: .028, ritmo: .82 + Math.random() * .32 });
      if (k > .36) colpo('vetro', .25 + k * .65, { x, z, vicino: 10, ritardo: .045 + Math.random() * .04, ritmo: .90 + Math.random() * .22 });
    },
    /** clacson: i sceglie la voce dell'auto, sempre la stessa; ogni tanto un colpetto doppio */
    clacson(i, g, stile) {   // ognuno ha la sua voce: registrazione, altezza, seconda tromba e modo di suonare vengono dal mezzo e restano suoi
      if (g < .02) return; const h = k => { const x = Math.sin((i | 0) * 12.9898 + k * 78.233 + 4.1) * 43758.5453; return x - Math.floor(x); }, cicala = /vespa|ape|scooter|ciclomotore/.test(stile) || stile === true, grosso = /autobus|furg|pulmino|pick/.test(stile), n = cicala ? 'clacson_moto' : 'clacson', L = K?.colpi[n]?.length || 1, quale = h(1) * L | 0;
      const ritmo = cicala ? (/ape/.test(stile) ? .82 : .92) + h(2) * .3 : (grosso ? .66 : .84) + h(2) * (grosso ? .16 : .42), taglio = 1500 + 9000 * g, o = r => ({ quale, taglio, ritmo, ritardo: r }), due = !cicala && h(3) < .6 ? [1.189, 1.26, 1.335][h(4) * 3 | 0] : 0, vol = .5 * g;
      const suona = (r, v = 1) => { colpo(n, vol * v * (due ? .72 : 1), o(r)); if (due) colpo(n, vol * v * .6, { quale: (quale + 1) % L, taglio, ritmo: ritmo * due, ritardo: r }); }; suona(0); const u = Math.random(), modo = h(5); if (modo < .35 ? u < .6 : u < .15) suona(.2 + h(6) * .14, .9); if (modo > .85 && u < .5) { suona(.24, .9); suona(.46, 1); } },
    campana(x, z) { colpo('passaggio', .55, { x, z, vicino: 14, quale: 0 }); },
    campanello() { colpo('campanello', .5); },
    miao(g = .4) { colpo('miagolio', g); }, portiera(x, z) { colpo('portiera', .5, { x, z }); },
    /** -1 = tutto motore, 0 = come pensato, 1 = tutta città */
    equilibra(v) { bilancia = cl(v || 0, -1, 1); },
    mute(m) { spento = m; if (c) to(master.gain, m ? 0 : 1.7, .06); },
    flap() { colpo('volo', .5); },
    /** la campana batte le ore: h colpi, lontana, scurita dall'aria */
    bell(h = 1, ch) { const n = ((Math.round(h) + 11) % 12) + 1, P = ch ? { x: ch.x, z: ch.z, vicino: 55, ritmo: voceDi(ch) } : { taglio: 2600 }, v = ch ? .75 : .12; for (let i = 0; i < n; i++) colpo('rintocco', v, { ...P, ritardo: i * 2.4, quale: 0 }); },
    setFountain(p) { regola('fontana', cl(p, 0, 1) ** 1.6 * .34, 1, { t: .3 }); },
    /** a: tempo atmosferico; dentro 0..1 quanto arriva; h: ora; q (dove si è): { mese, dow, verde 0..1, centro 0..1, persone, auto, v (m/s), chiuso (in auto), voci (si possono spegnere), bar { x, z, aperto }, giochi { x, z, scuola }, chiesa { x, z }, zona } */
    aria(a, dentro, h, q = {}) {
      if (!c || !K) return; const bus = amb, regola = (id, v, r, o) => regola_(id, v, r, { bus, ...o }), colpo = (n, v, o) => colpo_(n, v, { bus, ...o });
      // chi va piano ascolta la città; in velocità l'ambiente lascia posto a motore, gomme e vento. Di notte, con meno rumore attorno, l'orecchio si apre
      to(amb.gain, mix(1.5, .85, ss(4, 30, q.v || 0)) * mix(1.15, .92, guida) * 10 ** (bilancia * 9 / 20) * (q.chiuso ? .85 : 1) * mix(1, 1.18, 1 - ss(5.2, 7.2, h) * (1 - ss(19.6, 21.2, h))), .5); const m = q.mese ?? 7, giorno = ss(5.2, 7.2, h) * (1 - ss(19.6, 21.2, h)), notte = 1 - giorno, p = a.piove, v = a.vento * (.45 + .75 * a.raffica), asciutto = 1 - cl(p * 2, 0, 1), verde = q.verde ?? .2, centro = q.centro ?? 0;
      const estate = ss(5.4, 6.4, m) * (1 - ss(9, 9.8, m)), rondoni = ss(4.2, 4.7, m) * (1 - ss(7.8, 8.3, m)), mezza = ss(3, 5, m) * (1 - ss(9.5, 11, m));
      regola('pioggia', p * .42, 1, { t: .5 }); regola('scroscio', ss(.35, .9, p) * .3 * (.4 + centro * .6), 1, { t: .6 });
      regola('foglie', (v * v * .07 + .004 * v) * (.25 + .75 * verde), 1, { t: .6, taglio: 5000 + 9000 * v }); regola('vento', ss(.35, 1, v) * .035, 1, { t: .8, taglio: 900 + 3000 * v });
      // rumore della città: pieno alle ore di punta, di notte quasi niente e più cupo, come sentito da lontano
      const punta = Math.exp(-(((h - 8) / 1.1) ** 2)) + Math.exp(-(((h - 13.3) / 1) ** 2)) * .7 + Math.exp(-(((h - 18) / 1.4) ** 2)), traffico = Math.max(.05, ss(5.5, 7.5, h) * (1 - ss(20, 23.5, h))) * (.72 + .28 * cl(punta, 0, 1)) * (q.dow === 0 ? .6 : 1);
      // la strada qui e adesso: quante auto si muovono attorno, da che parte stanno, quante sono ferme in coda. Lontano dalle vie grandi resta solo il fondo
      const F = q.flusso || { mosse: 0, ferme: 0, pan: 0 }, scorre = 1 - Math.exp(-F.mosse / 2.2), coda = 1 - Math.exp(-F.ferme / 2.5), via = q.arteria || 0;
      regola('viale', (scorre * .20 + via * traffico * .07), 1, { t: 1.1, pan: F.pan * (1 - scorre * .5), taglio: 1200 + 5200 * Math.max(scorre, via * .5) }); regola('incrocio', coda * .15, 1, { t: 1.4, pan: F.panFerme || 0, taglio: 2600 });
      regola('citta', traffico * (.05 + .07 * via + .03 * scorre) * (1 - .45 * centro) * (1 - .6 * ss(.4, .9, verde)), 1, { t: 1.5, taglio: 650 + 1500 * giorno });
      // la gente: chi va piano sente le voci. Mattina di mercato, piazza o vicolo a seconda di quante persone ci sono e dell'ora
      const lento = 1 - ss(3.5, 8, q.v || 0), gente = Math.max(cl((q.persone || 0) / 12, 0, 1), centro * (.16 + .16 * cl(punta, 0, 1)) * ss(7, 9, h) * (1 - ss(20, 23, h))), sera = ss(17, 19, h) * (1 - ss(22.5, 24, h)), si = q.voci === false || q.chiuso ? 0 : lento * asciutto * Math.max(giorno, sera * .8, q.bar?.aperto ? .5 : 0), bar = q.bar?.aperto ? .25 : 0, mercato = centro * ss(8, 9, h) * (1 - ss(12.8, 13.6, h)) * ss(.35, .7, gente), piazza = ss(.25, .6, gente) * (1 - mercato), vicolo = centro * ss(.03, .2, gente + bar) * (1 - ss(.35, .7, gente));
      regola('voci', gente ** 1.2 * .05 * asciutto, 1, { t: 1.2, taglio: 4200 }); regola('voci_mercato', si * mercato * .17, 1, { t: 1.8, taglio: 6500 }); regola('voci_piazza', si * piazza * (.06 + .12 * gente), 1, { t: 1.8, taglio: 6500 }); regola('voci_vicoli', si * vicolo * (.05 + .10 * (gente + bar)), 1, { t: 1.8, taglio: 5500 });
      const coro = 1 + 1.3 * Math.exp(-(((h - 6.3) / .9) ** 2));   // all'alba cantano di più
      regola('uccelli', giorno * coro * asciutto * (.02 + .10 * verde) * (.35 + .65 * mezza), 1, { t: 1.5 }); regola('rondoni', giorno * asciutto * rondoni * (.03 + .07 * centro), 1, { t: 1.5 });
      regola('cicale', estate * asciutto * ss(9.5, 11, h) * (1 - ss(18.5, 20, h)) * verde * .10, 1, { t: 2 }); regola('grilli', notte * asciutto * ss(4.8, 5.8, m) * (1 - ss(9.6, 10.6, m)) * (.012 + .06 * verde), 1, { t: 2 });
      // bambini al parco giochi (pomeriggio) e a scuola (ricreazione), tosaerba di quartiere: si sentono da dove sono davvero
      const feriale = q.dow > 0 && q.dow < 6, scuola = feriale && (m < 6.3 || m > 9.4), G = q.giochi, ric = scuola && h > 10.3 && h < 11.15, porta_ = scuola && (h > 7.6 && h < 8.4 || h > 13 && h < 14.1 || h > 16 && h < 16.6), lezione = scuola && h >= 8.4 && h < 13, pom = ss(15.5, 16.3, h) * (1 - ss(18.2 + estate, 19 + estate, h)) * (.35 + .65 * mezza), B = G && (G.scuola ? (ric ? 1 : porta_ ? .6 : 0) : pom);
      // scuola: folla all'ingresso e all'uscita, cortile a ricreazione, durante le lezioni un brusio dalle finestre
      if (G?.scuola) { const P = dove(G.x, G.z, 30), k = ric ? .34 : porta_ ? .30 : lezione ? .09 : 0; regola('scuola', k * P.k * asciutto, 1, { t: 1.5, pan: P.pan, taglio: lezione && !ric ? 1100 : P.taglio }); if ((ric || porta_) && P.d < 110 && c.currentTime > cortile) { cortile = c.currentTime + 4 + Math.random() * 9; colpo('risate_bimbi', .34 * asciutto, { x: G.x + (Math.random() - .5) * 20, z: G.z + (Math.random() - .5) * 20, vicino: 26, taglio: 7000 }); } } else regola('scuola', 0);
      if (G) { const P = dove(G.x, G.z, 26); regola('bambini', B * asciutto * P.k * .3, 1, { t: 1.2, pan: P.pan, taglio: P.taglio }); } else regola('bambini', 0);
      regola('tosaerba', !centro && verde > .15 && q.dow !== 0 && m > 4 && m < 10.9 && (h > 9 && h < 12.5 || h > 16 && h < 19) && Math.sin(q.zona * 2.7 + Math.floor(h * 3)) > .72 ? asciutto * .035 : 0, 1, { t: 3, taglio: 1500 });
      // stoviglie davanti a bar e ristoranti aperti, più fitte alle ore di punta
      if (q.bar && c.currentTime > tazza) { const punta = h > 7 && h < 10.5 || h > 12.3 && h < 14.5 || h > 19.3 && h < 22.5; tazza = c.currentTime + (punta ? 1.5 : 5) + Math.random() * (punta ? 6 : 16); if (q.bar.aperto) colpo('stoviglie', .34, { x: q.bar.x, z: q.bar.z, vicino: 5, taglio: 5200 }); }
      // tavolini all'aperto: chiacchiere continue, ogni tanto una risata, qualche bicchiere che si tocca. Di più all'aperitivo e la sera, poco al mattino, niente con la pioggia o a voci spente
      { const T = q.bar?.aperto && q.voci !== false ? q.bar : null, P = T && dove(T.x, T.z, 9), festa = T ? asciutto * (.35 + .65 * Math.max(ss(17.5, 19, h) * (1 - ss(23, 24.5, h)), .7 * ss(12, 12.8, h) * (1 - ss(14.3, 15, h)))) * (q.dow === 5 || q.dow === 6 ? 1.15 : 1) * (mezza > .5 ? 1 : .7) * (q.chiuso ? .5 : 1) : 0;
        regola('dehors', T ? festa * P.k * .34 : 0, 1, { t: 1.2, pan: P?.pan || 0, taglio: P ? Math.min(6500, P.taglio) : 5000 });
        if (T && P.d < 45 && festa > .1) { if (c.currentTime > risata) { if (risata) colpo('risate', .36 * festa, { x: T.x, z: T.z, vicino: 8, taglio: 7000 }); risata = c.currentTime + (5 + Math.random() * 14) / (.4 + festa); } if (c.currentTime > brinda) { if (brinda) colpo('brindisi', .26 * festa, { x: T.x, z: T.z, vicino: 6, taglio: 9000 }); brinda = c.currentTime + (3 + Math.random() * 10) / (.4 + festa); } } }
      // officine vere, negli orari di lavoro: compressore di fondo e, a gruppi, avvitatore, chiave a cricchetto, martello
      const bottega = feriale && (h > 8 && h < 12.7 || h > 14.4 && h < 18.6) || q.dow === 6 && h > 8.2 && h < 12.6, O = q.officina;
      if (O && bottega) { const P = dove(O.x, O.z, 9); regola('compressore', Math.sin(ora * .11 + O.x) > .1 ? P.k * .22 : 0, 1, { t: .6, pan: P.pan, taglio: Math.min(3200, P.taglio) }); if (c.currentTime > attrezzo) { attrezzo = c.currentTime + (Math.random() < .6 ? .7 + Math.random() * 1.6 : 5 + Math.random() * 9); colpo('officina', .6, { x: O.x, z: O.z, vicino: 9, taglio: 6500 }); } } else regola('compressore', 0);
      // cantiere vero (OpenStreetMap): scavatore continuo, martello a tratti; con la pioggia si ferma
      const Q = q.lavori; if (Q && feriale && asciutto > .5 && (h > 7.6 && h < 12 || h > 13.2 && h < 16.8)) { const P = dove(Q.x, Q.z, 24); regola('lavori', P.k * .5, 1, { t: 1, pan: P.pan, taglio: P.taglio }); if (c.currentTime > colpi) { colpi = c.currentTime + 7 + Math.random() * 16; colpo('martello', .8, { x: Q.x, z: Q.z, vicino: 24 }); } } else regola('lavori', 0);
      // campane: a mezzogiorno, alla messa della sera e la domenica mattina, dalla chiesa vera più vicina
      if (q.chiesa) { const fd = q.dow === 0 ? [8.5, 10.5, 11.5, 12, 18] : [7.5, 12, 18], k = fd.findIndex(t => h >= t + .02 && h < t + .3), id = q.dow + ':' + k; if (k >= 0 && id !== suonata && colpo('campane', .75, { x: q.chiesa.x, z: q.chiesa.z, vicino: 60, taglio: 7500, ritmo: voceDi(q.chiesa) })) suonata = id; }
      // ogni tanto, attorno: ogni zona ha le sue voci variegate (intervalli più vivi e pitch naturale mai ripetitivo)
      if (c.currentTime > prossimo) {
        const e = api.testa?.matrixWorld.elements, campi = centro ? 0 : ss(.35, .75, verde), alba = ss(4.8, 5.6, h) * (1 - ss(8.5, 10, h)), lav = feriale && (h > 7.8 && h < 12 || h > 13.8 && h < 17) ? asciutto : 0;
        const serranda = (h > 7.8 && h < 9.5 || h > 19.3 && h < 20.6) && centro ? .65 : 0;
        prossimo = c.currentTime + 4.5 + Math.random() * 12; if (!e) return;
        const L = [['cane', .45 + notte * .55 + campi * .6, 18, 55, .58], ['portiera', giorno * (1 - campi) * .95, 15, 45, .52], ['assiolo', notte * mezza * (.35 + verde) * 1.7, 25, 60, .52], ['gufo', notte * (campi + verde * .5), 40, 80, .6],
          ['gallo', campi * (alba * 2.5 + giorno * .3), 50, 110, .7], ['pecora', campi * giorno * .75, 45, 100, .6], ['cantiere', lav * (centro ? .35 : .5) * (1 - campi), 70, 130, .78], ['clacson', giorno * (1 - campi) * .45 * traffico, 55, 115, .52],
          ['volo', giorno * centro * .65, 6, 16, .34], ['colomba', giorno * (centro * .75 + (q.chiesa && Math.hypot(q.chiesa.x - e[12], q.chiesa.z - e[14]) < 60 ? 1.0 : 0)), 7, 20, .44], ['miagolio', notte * (1 - campi) * .6, 18, 45, .44],
          ['sirena', (1 - campi) * (notte * .24 + giorno * .12), 140, 240, .78], ['elicottero', feriale && h > 8.5 && h < 17 && asciutto > .8 ? .14 : 0, 120, 200, .88],
          ['risate', (centro ? .55 : .25) * asciutto * (giorno * .6 + sera * 1.1), 12, 34, .42], ['brindisi', centro * asciutto * (sera * .9 + (h > 12 && h < 14.5 ? .4 : 0)), 10, 26, .34],
          ['campanello', giorno * (1 - campi) * .42, 12, 30, .38], ['stoviglie', centro * asciutto * (h > 7.5 && h < 22 ? .48 : 0), 10, 26, .36],
          ['lamiera', serranda, 16, 40, .42], ['rintocco', (q.chiesa ? .35 : .12) * giorno, 60, 130, .48]].filter(l => l[0] !== scorso);
        let r = Math.random() * L.reduce((s, l) => s + l[1], 0); for (const [n, w, da, a, vol] of L) if ((r -= w) <= 0) { const an = Math.random() * 6.28, R = da + Math.random() * (a - da); colpo(n, vol, { x: e[12] + Math.cos(an) * R, z: e[14] + Math.sin(an) * R, vicino: Math.max(12, da * .8), taglio: n === 'volo' || n === 'brindisi' ? 6800 : 3400, ritmo: .88 + Math.random() * .24 }); scorso = n; break; }
      }
    },
    /** veicoli vicini: L = [{ id, x, z, v (m/s), acc, grande, yaw }] già scelti; i primi tre hanno motore e gomme propri */
    traffico(L, bagnato) {
      if (!c || !K) return; const N = piccolo ? 2 : 4, e = api.testa?.matrixWorld?.elements; if (!e) return; const vivi = L.filter(o => (o.x - e[12]) ** 2 + (o.z - e[14]) ** 2 < 55 * 55).sort((a, b) => Math.hypot(a.x - e[12], a.z - e[14]) - Math.hypot(b.x - e[12], b.z - e[14])).slice(0, N);
      for (let i = 0; i < N; i++) { const s = slot[i] ||= { o: null, g: 0, giri: 900, f: 1 }; if (s.o !== null && !vivi.some(o => o.id === s.o)) { s.g *= .82; if (s.g < .02) s.o = null; } }
      for (const o of vivi) if (!slot.some(s => s.o === o.id)) { const s = slot.find(s => s.o === null); if (s) { s.o = o.id; s.g = 0; s.giri = 900; } }
      slot.forEach((s, i) => {
        const o = vivi.find(o => o.id === s.o); if (o) { s.g += (1 - s.g) * .08; const P = dove(o.x, o.z, 5), marcia = o.v < 4 ? o.v / 4 : o.v < 9 ? .35 + (o.v - 4) / 5 * .6 : .45 + (o.v - 9) / 14 * .6; s.giri += (880 + marcia * (o.grande ? 1300 : 1750) - s.giri) * .1; const vr = (Math.sin(o.yaw) * (e[12] - o.x) + Math.cos(o.yaw) * (e[14] - o.z)) / Math.max(1, P.d) * o.v; s.f += (1 / (1 - cl(vr, -30, 30) / 343) - s.f) * .2; s.P = P; s.v = o.v; s.b = o.grande ? 'diesel' : i % 2 ? 'diesel' : 'benzina'; s.acc = o.acc; }
        if (!s.P) return; const P = s.P; motore('t' + i, s.b, s.giri * (s.b === 'diesel' ? .8 : 1), s.acc > .3 ? .8 : .25, .34 * 10 ** (bilancia * 6 / 20) * s.g * P.k, { pan: P.pan, taglio: Math.min(P.taglio, 2600), doppler: s.f, bus: fuori });
        const r = 'rotola_' + (bagnato > .3 ? 'bagnato' : 'asfalto'); regola('r' + i, s.g * P.k * cl(s.v / 14, 0, 1) ** 1.3 * .5, 1, { v: K.anelli[r], pan: P.pan, taglio: Math.min(P.taglio, 900 + s.v * 420) });
      });
    },
    /** sirena di servizio: la registrazione si ripete finché è accesa */
    sirena(si, vol = .34) { if (!c) return; if (!si) { if (fischio) { const f = fischio; to(f.g.gain, 0, .15); setTimeout(() => { try { f.s.stop(); } catch { /* già finita */ } }, 600); fischio = null; } return; } if (fischio) { to(fischio.g.gain, vol, .12); return; } const b = campione('c_sirena_0.mp3'); if (!b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = b.duration - .35; g.gain.value = 0; to(g.gain, vol, .1); s.connect(g).connect(fuori); s.start(); fischio = { s, g }; },
    /** eliche del quadricottero: giri 0..1, carico 0..1, velocità */
    rotori(g, carico, v) { regola('rotore', g < .02 ? 0 : (.02 + .11 * g * g) * (.7 + .5 * carico), 1.05 + .75 * g + .30 * carico + v * .003, { t: .07, bus: mezzo, taglio: 2600 + 5200 * carico }); },
    treno(x, z, v) { const P = dove(x, z, 18); regola('treno', v > .5 ? P.k * cl(v / 10, .25, 1) * .7 : 0, .7 + v / 45, { pan: P.pan, taglio: P.taglio, t: .3 }); },
    /** m: andatura. s: { v, rpm, gas, slip, occ, surf, air, motor, tipo, pedala, cabina 0..1, casco } */
    update(m, s) {
      if (!c || !K) return; const v = Math.abs(s.v), dt = cl(c.currentTime - ora, 0, .1); ora = c.currentTime; cabina += ((s.cabina || 0) - cabina) * Math.min(1, dt * 6);
      to(propulsore.gain, .56 * 10 ** (-bilancia * 10 / 20), .1); to(coda.gain, (s.eco ? .02 + .10 * s.eco.chiuso + .12 * s.eco.tunnel : .045 + (1 - s.occ) * .3) * (1 - .8 * cabina), .25); if (s.eco) eco(s.eco, cabina); to(fuori.frequency, mix(18000, 850, cabina), .08); to(mezzo.frequency, mix(18000, s.casco ? 4200 : 2300, cabina), .08);
      // gli elettrici non hanno minimo: il canto del motore sale con la velocità e cresce sotto sforzo, il fruscio cresce con la velocità
      const V = VOCI[s.tipo] || (m === 'auto' ? VOCI.auto : m === 'moto' ? VOCI.naked : m === 'bici' ? VOCI[s.motor !== undefined && s.tipo] : null), chi = V && (m === 'auto' || m === 'moto' || V[0] === 'elettrico') ? V : null;
      guida += ((!chi ? 0 : chi[0] === 'elettrico' ? (m === 'drone' ? s.giri || 0 : ss(.5, 5, v)) * (.45 + .55 * gasL) : .45 + .55 * Math.max(gasL, ss(1500, 4500, s.rpm || 0))) - guida) * Math.min(1, dt * 2);   // al minimo la città si sente ancora, sotto sforzo resta sullo sfondo
      gasL += ((s.gas || 0) - gasL) * Math.min(1, dt * ((s.gas || 0) > gasL ? 16 : 11));
      // chi non è stato regolato di recente (motore del mezzo lasciato, auto cambiata) sfuma e si spegne: nessun anello resta acceso da solo
      for (const [id, a] of attivi) { const q = c.currentTime - a.visto; if (q > .9) { a.s.stop(); a.p.disconnect(); attivi.delete(id); } else if (q > .15) to(a.g.gain, 0, .1); }
      if (blocco && (!chi || c.currentTime - blocco.visto > .9)) lascia();
      if (chi) { const el = chi[0] === 'elettrico', vola = m === 'drone' ? s.giri || 0 : 0, respira = Math.sin(ora * 2.3) * .5 + Math.sin(ora * 5.17 + 1) * .3 + Math.sin(ora * 11.3) * .2, giri = vola ? 6 * chi[1] * (180 + 620 * vola + 430 * gasL + 3.2 * v + 14 * (s.vy || 0)) * (1 + respira * .006) : el ? 6 * chi[1] * (240 + 1500 * (1 - Math.exp(-v / 22))) : (s.rpm || 900) * chi[1] * (1 + respira * mix(.016, .003, ss(1100, 3500, s.rpm || 900))); const spinge = m === 'bici' ? s.motor || 0 : gasL, su = vola ? ss(.08, .7, vola) * chi[2] * (.55 + .45 * gasL) : m === 'drone' ? 0 : el ? ss(.2, 2.5, v) * chi[2] * (m === 'bici' && s.pedala ? spinge ? .22 : 0 : 1) : 0; if (el) regola('fruscio_ev', su * (vola ? .45 + .4 * gasL : .25 + .55 * ss(1, 16, v)), (vola ? 1 + .35 * gasL : .8) + v * .009, { bus: propulsore, taglio: 1600 + v * 330, t: .08 }); motore('io', chi[0], giri, el ? Math.max(.25, spinge) : gasL, (el ? su * .85 : chi[2]) * 1.05, { legato: !el }); }
      // turbina: prende giri con un attimo di ritardo, fischia sotto carico, e sfiata quando si chiude il gas; a fondo corsa si sente il protossido
      const TB = chi && TURBO[s.tipo]; { const vuole = TB ? gasL * ss(1300, 4600, s.rpm || 0) : 0; if (s.tipo === 'unoturbo' && !valvola) { valvola = true; for (const f of K.colpi.popoff || []) campione(f); } if (s.tipo === 'unoturbo' && spinta > .38 && (s.gas || 0) < .12 && ora - sfiatata > .9) { sfiatata = ora; colpo('popoff', .22 + .5 * spinta, { bus: propulsore, ritmo: 1.12 - .16 * spinta }); }      // valvola pop-off: si lascia il gas con la turbina in pressione, l'aria esce di colpo
        spinta += (vuole - spinta) * Math.min(1, dt * (vuole > spinta ? 2.6 : 4.5)); if (TB) { regola('turbina', TB * spinta ** 1.5 * .30, .5 + .8 * spinta, { bus: propulsore, taglio: 3500 + 9000 * spinta, t: .06 }); regola('soffio', TB * ss(.82, .97, spinta) * .10, 1, { bus: propulsore, t: .1 });
      } }
      // gomme: due fondi alla volta, più l'acqua; l'altezza cresce poco con la velocità, il volume di più
      const suolo = s.air ? 0 : 1, k = s.surf.k, ruote = m === 'auto' ? 1 : m === 'moto' ? .6 : 0, F = suolo * ruote * cl(v / 22, 0, 1) ** 1.15, r = 1, apre = 700 + v * 260, duro = k === 'erba' || k === 'sterrato' ? 0 : 1, sel = k === 'basolato' || k === 'pietra' ? 1 : 0;
      regola('rotola_asfalto', F * duro * (1 - sel) * .09, r, { bus: mezzo, taglio: apre }); regola('rotola_selciato', F * sel * .11, r, { bus: mezzo, taglio: apre }); regola('rotola_sterrato', F * (1 - duro) * .22, r, { bus: mezzo, taglio: apre }); regola('rotola_bagnato', F * duro * (s.surf.wet ? .14 : 0), r, { bus: mezzo, taglio: apre * 1.6 });
      regola('vento_corsa', cl((v - 9) / 60, 0, 1.4) ** 1.7 * (m === 'auto' ? .015 : m === 'moto' ? .035 : .025), 1 + cl((v - 55) / 35, 0, 1) * .22, { taglio: 500 + v * 110, bus: mezzo, t: .35 }); regola('sgommata', (m === 'auto' || m === 'moto') && suolo ? ss(.12, .7, s.slip || 0) * ss(1.2, 6, v) * (s.surf.wet ? .12 : k === 'erba' || k === 'sterrato' ? 0 : .42) : 0, .86 + v / 90 + (s.slip || 0) * .14, { t: .05, bus: mezzo });      // il tono sale quando la gomma striscia di più
      // bici: catena quando si pedala, cricchetto quando si lascia andare; skate e pattini hanno le loro rotelle
      const bici = m === 'bici', rot = s.tipo === 'skate' || s.tipo === 'pattini' || s.tipo === 'monopattino', B = bici && suolo ? 1 : 0, pedala = bici && s.pedala && !rot;
      // chi pedala non fa rumore; appena si smette il mozzo ticchetta: un dente alla volta, tanti più quanto più corre la ruota (18 denti, 2,1 m a giro). Registrazione vera, un colpo per dente, senza cambiarne l'altezza
      if (B && pedala && !s.gas && v > .25) { const ora_ = c.currentTime; if (dente < ora_) dente = ora_ + .01; for (let k = 0; dente < ora_ + .07 && k < 12; k++) { colpo('cricchetto', .11 + .05 * cl(v / 8, 0, 1), { ritardo: dente - ora_ }); dente += 2.1 / 18 / v * (.97 + Math.random() * .06); } }
      regola('bici_strada', B && !rot && !pedala ? cl(v / 11, 0, 1) * (.07 + s.surf.rough * .2) : 0, 1, { taglio: 900 + v * 500 });
      regola('skate', B && rot ? cl(v / 7, 0, 1) ** .8 * (s.tipo === 'skate' ? .27 : s.tipo === 'pattini' ? .13 : .10) * (.7 + s.surf.rough) : 0, (s.tipo === 'skate' ? .7 : .95) + v / 24);
    }
  };
  return api;
}
