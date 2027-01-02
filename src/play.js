// Motore di gioco Viterbo 2027:
// 1 mondo reale (OpenStreetMap + quartiere fallback), 5 andature:
// A piedi, Moto, E-bike, Auto, Gatto (dashcam).
import { detto } from './detti.js';
import { creaScorci } from './scorci.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { creaTrasporti } from './trasporti.js';
import { creaTaxi } from './taxi.js';
import { creaFauna } from './fauna.js';
import { creaRisse } from './risse.js';
import { textures } from './textures.js';
import { buildCity, H, W, TRAIL, setFlat, setHeightFn } from './city.js';
import { caricaPalazzi } from './palazzi.js';
import { caricaLandmark } from './landmark.js';
import { caricaOrizzonte, creaOrizzonte } from './orizzonte.js';
import { buildReal, inside } from './real.js';
import { loadDEM } from './dem.js';
import { buildUrban } from './urban.js';
import { buildLife } from './life.js';
import { creaUrti, tocca } from './urti.js';
import { creaGiardini } from './giardini.js';
import { buildStorefronts } from './storefronts.js';
import { buildLandmarks } from './landmarks.js';
import { buildWeather } from './weather.js';
import { creaErbacce } from './erbacce.js';
import { inGalleria } from './trincee.js';
import { creaVarchi } from './varchi.js';
import { creaAdas, quadroAdas } from './adas.js';
import { frase } from './avvio.js';
import { caricaIndirizzi, cercaIndirizzo } from './indirizzi.js';
import { creaEnergia, PEDALE } from './energia.js'; let enT = 0;
import { creaPilota } from './pilota.js'; import { creaAttori } from './attori.js'; import { autoDellaQuestura } from './questura.js'; import { creaLegge, NOMI as LIVELLI } from './legge.js';
import { creaZoro } from './zoro.js'; import { CORPI, lampeggianti } from './servizio.js'; import { creaIngombri } from './ingombri.js';
import { cadutaMezzo, scambio, MASSA } from './cadute.js';
import { creaBambole, GRUPPO_SELLA, GRUPPO_TUTTI } from './bambola.js';
import { calendario } from './stagioni.js';
import { creaAtmosfera, TEMPI, uBrezza, uNube } from './atmosfera.js';
import { fetchNearestStreetPhoto } from './panoramax.js';
import { makeDay, KEY, romeHour } from './day.js';
import * as K from './things.js';
import { loadPeople, makePerson } from './people.js';
import { creaContatto } from './contatto.js';
import { creaGuardrail } from './guardrail.js';
import { creaOrecchio } from './eco.js';
import { creaMemoria } from './memoria.js';
import { creaNebbia } from './nebbia.js';
import { creaPartita } from './partita.js';
import { creaBottega } from './bottega.js';
import { CON_ADAS, elaborato, tira } from './officina.js';
import { creaDanni, dannoMio } from './danni.js';
import { vernicia, verniciabile } from './vernice.js';
import { creaPlancia } from './plancia.js';
import { usaCaschi } from './casco.js';
import { MEZZI, CLASSI, ABITI, PERSONE, NOME_CLASSE } from './catalogo.js';
import { mettiMotoInSosta, droneModel, motoSpeciale, specialeDueRuote, usaElettrici } from './speciali.js';
import { motorino, usaScooter, spinta, corpoAuto, misure, mezziDiStrada } from './mezzi.js';
import { parametri, scocca } from './physics/varianti.js';
import { creaAppoggio } from './appoggio.js';
import { creaQuota } from './suolo.js';
import { creaCamera } from './camera.js';
import { creaNavigatore } from './naviga.js';
import { creaSegnali, fmt } from './segnali.js';
import { CARR, playerCar, motoModel, biciModel, Builder, vehicleMaterial, buildFleet, contactShadow, ombraDueRuote, useCarLibrary, STYLES, daBlender } from './vehicles.js';
import { loadModel } from './assets.js';
import { sound } from './sound.js';
import { creaGomme, onda, ss } from './gomme.js';
import { createPipeline } from './render/pipeline.js';
import { patchPBR } from './render/phases.js';
import { creaAptico } from './aptico.js';
import { creaOmbraLarga, ombreInDueTempi } from './render/ombre.js';
import { cullInstances } from './instcull.js';
import { vestiFacchino } from './facchino.js';
import { targaMoto } from './retro.js';
import { cuociLume, preparaLume, uLume, uLumeC, uLumeA } from './render/lume.js';
import { creaLampioni, creaFari } from './luci.js';
import { VISTA } from './merge.js';
import { loadCat } from './cat.js';
import { creaScie } from './scie.js';
import { suPerLaVia, inPiu, dillo } from './salita.js';
import { seguiMeteo } from './meteo.js';
import { RaycastVehicle, UTILITARIA, rapierChassis } from './physics/vehicle.js';
import { makeSurface, makeRelief } from './physics/surfaces.js';

const $ = i => document.getElementById(i);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const UP = V(0, 1, 0);
const DT = 1 / 60;
const touch = matchMedia('(pointer:coarse)').matches;
const mobile = touch && Math.min(screen.width, screen.height) < 900;
if (touch) document.body.classList.add('touch');

export let live = null;
let run = 0, pre = null;

/** Avvia subito in parallelo i download di Rapier, modelli 3D e dati pesanti mentre si carica la carta. */
export function precarica() {
  if (pre) return pre;
  const senzaPalazzi = new URLSearchParams(location.search).has('senzapalazzi');
  pre = {
    rapier: RAPIER.init(),
    palazzi: senzaPalazzi ? Promise.resolve(null) : caricaPalazzi(),
    landmark: senzaPalazzi ? Promise.resolve(null) : caricaLandmark(),
    orizzonte: caricaOrizzonte(),
    attivita: fetch(import.meta.env.BASE_URL + 'data/viterbo-attivita.json').then(r => r.ok ? r.json() : []).catch(() => [])
  };
  for (const m of ['nuove', 'scooter', 'elettrici', 'caschi', 'parco', 'moto', 'bici', 'verde']) loadModel(m).catch(() => null);
  return pre;
}

const step = async (t, p) => {
  const ld = $('load');
  if (ld) ld.hidden = false;
  const msg = $('msg');
  if (msg) msg.textContent = t;
  const bar = document.querySelector('#load i');
  if (bar) bar.style.width = p + '%';
  await new Promise(r => setTimeout(r, 25));
};

export async function start(data) {
  if (live) live.stop();
  self.__ready = false;
  const ac = new AbortController();
  const on = { signal: ac.signal };
  const me = ++run;

  await step(frase('porte'), 10);
  const P0 = precarica();
  await P0.rapier;
  patchPBR();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = DT;
  // A ogni passo Rapier ripassa tutti i collisori (migliaia) in cerca di corpi molli e di rimossi: qui non ce ne sono, basta farlo ogni tanto
  { const riallaccia = world.mapNewSoftBodies?.bind(world); let n = 0; if (riallaccia) world.mapNewSoftBodies = () => { if (++n % 240 === 0) riallaccia(); }; }
  const events = new RAPIER.EventQueue(true);

  const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); renderer.debug.checkShaderErrors = !!navigator.webdriver || /debug/.test(location.search);      // chi gioca non aspetta il resoconto di ogni shader; le prove sì
  $('c').addEventListener('webglcontextlost', e => { e.preventDefault(); pausa = true; $('sospeso').textContent = 'Grafica interrotta: tocca per ricaricare'; $('sospeso').hidden = false; $('sospeso').onclick = () => location.reload(); }, on);
  $('c').addEventListener('webglcontextrestored', () => { pausa = false; $('sospeso').hidden = true; $('sospeso').textContent = 'In pausa: tocca per riprendere'; }, on);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;   // PCFSoftShadowMap non esiste più in three 0.188: stesso filtro, ampiezza da shadow.radius
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(58, 1, .05, 950);
  const time = { value: 0 };
  scene.fog = new THREE.FogExp2(0xa9aca8, .0026);

  await step(frase('terra'), 25);
  const t0T = performance.now(), T = textures(renderer, mobile), relief = makeRelief(T), tTex = Math.round(performance.now() - t0T);

  await step(frase('salita'), 42);
  setFlat(!!data);
  let demInfo = null;
  if (data) {
    try {
      let la = 0, lo = 0, n = 0;
      for (const w of data.ways) if (w.tags.building) { la += w.pts[0][0]; lo += w.pts[0][1]; n++; }
      if (!n) for (const w of data.areas) { la += w.pts[0][0]; lo += w.pts[0][1]; n++; }
      la /= Math.max(1, n); lo /= Math.max(1, n);
      demInfo = data.carta || await loadDEM(la, lo, 1750);
      setHeightFn(demInfo.heightAt);
    } catch (e) {
      console.warn('DEM fallback flat:', e);
      setHeightFn(null);
    }
  } else {
    setHeightFn(null);
  }

  await step(frase('mura'), 58);
  if (data?.carta && !new URLSearchParams(location.search).has('senzapalazzi')) [data.palazzi, data.landmark] = await Promise.all([P0.palazzi, P0.landmark]);   // ?senzapalazzi: confronto con le case generate
  if (data?.carta) data.orizzonte = await P0.orizzonte;
  const city = data ? buildReal(data, T, RAPIER, world, mobile) : buildCity(T, RAPIER, world);
  city.dem = demInfo;
  if (!data) {
    city.solidAt = (x, z) => city.polys.some(p => inside(x, z, p));
    city.nearRoad = (x, z, f = () => true) => {
      let b = null, bd = 1e9;
      for (const r of city.roads) if (f(r)) {
        for (let i = 0; i + 1 < r.p.length; i++) {
          const a = r.p[i], c = r.p[i + 1], dx = c[0] - a[0], dz = c[1] - a[1];
          const t = cl(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
          const X = a[0] + dx * t, Z = a[1] + dz * t, d = (X - x) ** 2 + (Z - z) ** 2;
          if (d < bd) { bd = d; b = { x: X, z: Z, a: Math.atan2(dx, dz), r, d: Math.sqrt(d) }; }
        }
      }
      return b;
    };
  }
  scene.add(city.root);

  await step(frase('acqua'), 80);
  const sky = K.makeSky();
  let hl = null; if (data?.orizzonte) { const fogli = data.carta?.griglie || (data.carta?.griglia ? [data.carta.griglia] : null), m = creaOrizzonte(data.orizzonte, mobile, data.carta?.heightAt, fogli); hl = m.root; hl.monti = m; if (city.shared?.uInvB) m.un.uInv = city.shared.uInvB; } else hl = K.hills();   // monti veri; il profilo di fantasia resta al solo quartiere di prova
  sky.scale.setScalar(10);
  const memoria = creaMemoria(), scelte = memoria.d.scelte, vernici = memoria.d.vernici;
  // Beta test: tutti i mezzi del catalogo sono subito sbloccati all'inizio
  { let agg = false; for (const id in MEZZI) if (!memoria.d.sbloccati.includes(id)) { memoria.d.sbloccati.push(id); agg = true; } if (agg) memoria.tocca(); }
  const legge = creaLegge(memoria); let partita = null, plancia = null, bottega = null;
  if (!PERSONE[scelte.persona]) scelte.persona = 'uomo1';
  const modPersona = id => PERSONE[id]?.modello || id;
  const caricaPersona = async id => { const m = modPersona(id); const q = await loadPeople([m]); gente[id] = q[m]; return q[m]; };
  const [gNuove, gNuove2, gScooter, gElettrici, gCaschi, gParco, gMoto, gBici, gente] = await Promise.all([loadModel('nuove'), loadModel('nuove2').catch(() => null), loadModel('scooter'), loadModel('elettrici'), loadModel('caschi').catch(() => null), loadModel('parco'), loadModel('moto'), loadModel('bici'), loadPeople([...new Set(['uomo1', modPersona(scelte.persona)])])]);
  if (PERSONE[scelte.persona]?.modello) gente[scelte.persona] = gente[modPersona(scelte.persona)];
  // chi si interpreta: personaggio e abito scelti nel guardaroba, uguali a piedi e su ogni mezzo
  const veste = () => (ABITI[scelte.abito] || ABITI.quotidiano), fascia = (M, a = veste()) => { if (a.facchino) return vestiFacchino(M); const c = a.fascia; if (!c) return M; const B = new Builder(), n = 22, giro = (y, r) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 6.2832; return V(Math.sin(a) * .172 * r, y, Math.cos(a) * .128 * r + .008); }); B.tube(giro(1.035, 1), .021, 'paint', 7, 1, 1.5).tube(giro(1.075, .985), .021, 'paint', 7, 1, 1.5).tube([V(.165, 1.04, .03), V(.185, .90, .05), V(.18, .74, .045)], [.020, .026, .030], 'paint', 7, .5, 1.4); const o = new THREE.Mesh(B.geometry(), vehicleMaterial(c)); o.castShadow = true; M.G.updateMatrixWorld(true); M.G.add(o); M.bones.pelvis.attach(o); return M; };
  const tintePersona = (id, ab) => ({ ...(PERSONE[id]?.tinte || {}), ...(ab?.tinte || {}) });
  const io = (o = {}) => fascia(makePerson(gente[scelte.persona] || gente.uomo1, { ...o, tinte: { ...tintePersona(scelte.persona, veste()), ...o.tinte }, aspetto: { ...o.aspetto, ...veste().aspetto }, tratti: PERSONE[scelte.persona]?.tratti || null }));
  // le auto nuove arrivano leggere (traffico e soste); il modello da guidare si carica in sottofondo, uno alla volta, dopo l'avvio
  const leggere = new Set(), arrivi = {}, dettaglia = c => leggere.has(c) ? arrivi[c] ||= loadModel('auto/' + c).then(g => { usaElettrici(g); leggere.delete(c); }, e => { delete arrivi[c]; console.warn('modello', c, e); throw e; }) : Promise.resolve();
  if (gCaschi) usaCaschi(daBlender(gCaschi)); useCarLibrary(gParco, true); usaElettrici(gElettrici); usaElettrici(gScooter); usaElettrici(gNuove); if (gNuove2) usaElettrici(gNuove2); { const mia = MEZZI[scelte.auto]?.corpo; for (const k in CARR) if (k.endsWith('_b') && !CARR[k.slice(0, -1) + 'a']) { CARR[k.slice(0, -1) + 'a'] = CARR[k]; leggere.add(k.slice(0, -2)); } if (leggere.has(mia)) await dettaglia(mia).catch(() => {}); } usaScooter(); mettiMotoInSosta(); mezziDiStrada(gente);
  const fleet = buildFleet(mobile);
  scene.add(fleet.root);
  const urbanGroup = buildUrban(city, T, RAPIER, world, fleet, mobile);
  const giardini = city.carta ? creaGiardini(await loadModel('verde'), city, H, time, mobile) : null, verde = giardini ? giardini.root : K.vegetation(time, city), addobbi = K.dressing(city, time);
  scene.add(sky, hl, verde, addobbi, urbanGroup);
  const istanze = [];
  for (const [g, r] of [...(giardini ? [] : [[verde, mobile ? 130 : 230]]), [addobbi, mobile ? 90 : 160], [urbanGroup, mobile ? 75 : 140]]) g.traverse(im => istanze.push({ im, r }));
  const cull = cullInstances(istanze);
  scene.environmentIntensity = 1.25;
  if (data && !hl.monti) hl.scale.set(2.2, 1.7, 2.2);

  const sun = new THREE.DirectionalLight(0xffd9ac, 4.8);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1536 : 2560);
  const sc = sun.shadow.camera;
  sc.near = 1; sc.far = 210;
  sun.shadow.bias = -.00035;
  sun.shadow.normalBias = .032;
  sun.shadow.radius = 2.4;
  const sunFermo = { p: V(1e9, 0, 0), k: V(), R: 0 }; scene.add(sun, sun.target); const larga = data ? creaOmbraLarga(scene, sun, mobile) : null;

  const day = makeDay(renderer, scene, sky, hl, sun, mobile);
  if (data) { day.lat = city.lat; day.lon = city.lon; }

  const prop = K.props(RAPIER, world, city);
  scene.add(prop.root); if (city.carta) { prop.root.visible = false; for (const o of prop.all) o.b.setEnabled(false); prop.all.length = 0; }   // sedie, vasi e coni del quartiere di prova: qui non servono e tenevano sveglia la fisica
  const shops = buildStorefronts(city, mobile, city.carta ? await P0.attivita : [], (x, y, z, a, b, c, yaw) => world.createCollider(RAPIER.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })));
  scene.add(shops.group);
  const landmarks = buildLandmarks(city, T, mobile);
  scene.add(landmarks.group);
  if (city.vista) { fleet.vede = city.vista.basso; VISTA.v = city.vista; }
  const _capPed = new RAPIER.Capsule(.30, .27), _idQ = { x: 0, y: 0, z: 0, w: 1 }, _cubiAuto = new Map();
  const _filtroFissi = c => !city.velo?.has(c.handle) && !c.isSensor();
  const fisica = {
    pedone(x, y, z) { return !!world.intersectionWithShape({ x, y: y + .92, z }, _idQ, _capPed, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, undefined, undefined, _filtroFissi); },
    auto(x, y, z, yaw, style, hw, hl) {
      let sh = _cubiAuto.get(style);
      if (!sh) _cubiAuto.set(style, sh = new RAPIER.Cuboid(Math.max(.24, hw - .07), .32, Math.max(.38, hl - .12)));
      return !!world.intersectionWithShape({ x, y: y + .92, z }, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, sh, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, undefined, undefined, _filtroFissi);
    }
  };
  let tra = null, taxi = null; const life = buildLife(city, mobile, fleet, fisica);
  const fauna = creaFauna(city, mobile); scene.add(fauna.root);
  const risse = data ? creaRisse({ scene, city, H, snd: { hit: (...a) => snd?.hit?.(...a) }, nota: t => note?.(t), incassa: n => bottega?.incassa(n) }) : null;
  scene.add(life.root); city.accendiSemafori?.();
  const danni = creaDanni({ scene, mobile }); danni.fari = fleet.mat.userData.u; fleet.danni = danni;
  const urti = creaUrti({ world, RAPIER, fleet, traffico: life.traffico, city, mobile, danni });
  const birds = K.pigeons(city);
  scene.add(birds.root); const scie = creaScie(), luciScia = [new THREE.Vector3(), new THREE.Vector3()]; scene.add(scie.mesh); let slancio = 0, follia = 0, velFx = 0, inZoro = false;   // velFx: velocità letta dagli effetti. follia: 0-1 fra 200 e 330 all'ora.  slancio: 0-1, segue la velocità con calma
  const dust = K.particles();
  scene.add(dust.o);
  const weather = buildWeather(mobile);
  scene.add(weather.mesh);
  const seme = new URLSearchParams(location.search).get('meteo'), aria = creaAtmosfera({ H, inCentro: city.inCentro, mobile });
  const erbacce = city.carta ? creaErbacce(city.carta, { H, pub: city.pub, centro: city.inCentro, mobile }) : null; if (erbacce) scene.add(erbacce.mesh);
  { let m = seme; try { m ||= localStorage.getItem('viterbo-meteo2'); } catch { /* memoria non disponibile */ } if (TEMPI[m]) { aria.vai(m, true); aria.scegli(m); $('meteo').value = m; } else if (m === 'auto') { aria.scegli('auto'); $('meteo').value = m; } }
  let giorno_ = 0, pendenza = 0, gradi = null; const cielo = seguiMeteo(aria, m => { gradi = m; giorno_ = -1; $('meteo-fonte').textContent = `Adesso ${m.gradi}°, ${TEMPI[m.stato].toLowerCase()} · dati ${m.fonte}`; });
  $('meteo').onchange = e => { aria.scegli(e.target.value); if (e.target.value === 'vero') cielo.adesso(); giorno_ = -1; try { localStorage.setItem('viterbo-meteo2', e.target.value); } catch { /* idem */ } };
  const skid = K.skids();
  scene.add(skid.o); const gomme = creaGomme({ polveri: dust, segni: skid, mobile });

  const postfx = createPipeline(renderer, scene, cam, mobile); postfx.ombre = ombreInDueTempi(renderer, scene, sun);
  postfx.refl.nascondi.push(sky, hl, verde, dust.o, skid.o, weather.mesh, birds.root);
  // Banco prova: la simulazione si può fermare lasciando viva la grafica
  const sim = { attiva: true, virtuale: 12, orbita: true, hz: 120, vettori: false, collider: false, calls: 0, tris: 0 };
  let dbg = null;
  const banco = async () => {
    if (dbg) { dbg.mostra(!dbg.aperto); return; }
    const { createDebug } = await import('./render/debug.js');
    dbg = createDebug({ renderer, scene, pipe: postfx, sim, car: auto, world, RAPIER, city });
  };
  const fxBox = $('fx');
  if (fxBox) {
    postfx.setEnabled(fxBox.checked);
    fxBox.onchange = e => postfx.setEnabled(e.target.checked);
  }
  const qualEl = $('qualita'), pelEl = $('pellicola');
  const PELLICOLE = { naturale: 0, minecraft: 1, '8bit': 1, cinematic: 2, bn50: 3, contrastato: 4, rotoscopia: 5 };
  let qualitaScelta = 'high', pellicolaScelta = 'naturale';
  function applicaQualita(q) {
    if (!['low', 'high', 'xtra'].includes(q)) q = 'high';
    qualitaScelta = q;
    const lp = q === 'low';
    city.lowPoly = lp;
    if (city.shared?.uLowPoly) city.shared.uLowPoly.value = lp ? 1 : 0;
    postfx.setQualita(q);
    if (q === 'xtra') { gradino = 0; if (Math.abs(pr - prMax) > .001) { pr = prMax; size(); } }
    if (erbacce) erbacce.mesh.visible = !lp;
    city.mostra?.();
    if (qualEl) qualEl.value = q;
    try { localStorage.setItem('viterbo-qualita', q); } catch { /* idem */ }
  }
  function applicaPellicola(p) {
    if (!(p in PELLICOLE)) p = 'naturale';
    pellicolaScelta = p;
    postfx.setFiltro(PELLICOLE[p]);
    document.body.classList.toggle('cinema', p === 'cinematic');
    if (pelEl) pelEl.value = p;
    try { localStorage.setItem('viterbo-pellicola', p); } catch { /* idem */ }
  }
  if (qualEl) {
    let q0 = 'high'; try { q0 = localStorage.getItem('viterbo-qualita') || 'high'; } catch { /* idem */ }
    if (!['low', 'high', 'xtra'].includes(q0)) q0 = 'high';
    qualitaScelta = q0; qualEl.value = q0;
    qualEl.onchange = e => applicaQualita(e.target.value);
  }
  if (pelEl) {
    let p0 = 'naturale'; try { p0 = localStorage.getItem('viterbo-pellicola') || 'naturale'; } catch { /* idem */ }
    if (!(p0 in PELLICOLE)) p0 = 'naturale';
    pelEl.value = p0; if (p0 !== 'naturale') applicaPellicola(p0);
    pelEl.onchange = e => applicaPellicola(e.target.value);
  }

  const snd = sound(), luogo = {}; let suonano = null; fetch(import.meta.env.BASE_URL + 'data/viterbo-luoghisuono.json').then(r => r.json()).then(j => { suonano = j; }).catch(() => {});   // chiese, parchi giochi, scuole (OpenStreetMap)

  // ---------- comandi
  const key = {}, pad = { x: 0, y: 0 }, btn = {}, look = { x: 0, y: 0, t: 0 };
  let ampia = false, gattoFuori = false;   // V: inquadratura esterna vicina o larga; per il gatto dorso o esterna

  const MAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'dn', ArrowDown: 'dn',
    KeyA: 'lf', ArrowLeft: 'lf',
    KeyD: 'rt', ArrowRight: 'rt',
    Space: 'act', ShiftLeft: 'run', ShiftRight: 'run'
  };

  /** Clacson, campanello o voce: chi è davanti si sposta. */
  // ---- la legge: chi fa danni in strada viene segnalato, fermato, multato o arrestato. A piedi e da gatto non si viene mai segnalati; in servizio e in modalità Zoro nemmeno
  const esente = () => !attori || !partita || inServizio() || zoro?.st.attivo || tra?.viaggio || !!partita.corso?.s.scena || !(mode === 'auto' || mode === 'moto' || mode === 'bici');
  function reato(tipo, v) { if (esente()) return; if (legge.fatto(tipo, v)) avvisaLegge(); }
  const avvisaLegge = () => { note(['', 'Ti hanno segnalato: accosta e aspetta la pattuglia', 'Sei ricercato: fermati o andrà peggio', 'Ti cercano tutti: se ti prendono è un arresto'][legge.st.livello], 4200); snd.hit(740, .2, .22, 3); };
  let approntaT = 0;
  const QUESTURA = { x: 286, z: 914 }; let oraPrima = null, verT = 0;
  function verbale(titolo, testo, nero, poi) { const e = $('verbale'); $('ver-titolo').textContent = titolo; $('ver-testo').textContent = testo; e.hidden = false; e.classList.toggle('nero', !!nero); clearTimeout(verT); const via = () => { clearTimeout(verT); if (e.hidden) return; e.hidden = true; poi?.(); }; $('ver-ok').onclick = via; verT = setTimeout(via, nero ? 9000 : 6500); }
  /** Toglie il mezzo in uso; se era in prestito la sfida finisce e basta. */
  function sequestra() { const id = P[mode].tipo; if (partita.corso && !partita.corso.esito) partita.ferma('Ti hanno fermato'); if (!partita.ha(id) || !legge.sequestra(id)) return ''; memoria.scrivi(); return MEZZI[id].nome; }
  function lasciaMezzo() { for (const m in CLASSI) if (!partita.guida(P[m].tipo)) { const L = CLASSI[m].filter(partita.guida); if (L.length) P[m].monta(L[0]); } chiavi(); }
  function giustizia(dt, p, v) {
    { const h = day.h, d = oraPrima === null ? 0 : (h - oraPrima + 24) % 24; oraPrima = h; const resi = legge.trascorre(day.adesso ? dt * .75 : d < 1.02 ? d * 60 : 0); for (const id of resi) { note('Restituito dal sequestro: ' + MEZZI[id].nome, 4000); chiavi(); } }
    if (!attori || !partita) return; if (legge.st.punti > 0 && (approntaT -= dt) <= 0) { approntaT = .7; const m = attori.appronta(Math.min(3, legge.st.livello + 1)); if (m) { m.G.position.set(p.x, p.y - 60, p.z); scene.add(m.G); (renderer.compileAsync ? renderer.compileAsync(m.G, cam, scene) : Promise.resolve()).finally(() => { if (!attori.volanti.some(a => a.m === m)) scene.remove(m.G); }); } }
    if (legge.st.livello && (inServizio() || partita.corso?.s.scena)) legge.azzera(); const q = attori.caccia(dt, legge.st.livello, p, Math.abs(v)), r = legge.passo(dt, { v: Math.abs(v), pattuglia: q.d, vista: q.vista }), e = $('legge'), l = legge.st.livello;
    if (e.hidden === l > 0) e.hidden = !l; if (l) { [...e.querySelectorAll('i')].forEach((t, i) => t.classList.toggle('su', i < l)); dici(e.querySelector('span'), legge.st.fermo > .3 ? 'Resta fermo' : legge.st.nascosto > 5 ? 'Ti stanno perdendo' : LIVELLI[l]); }
    if (!r) return; if (r.tipo === 'sale') avvisaLegge(); else if (r.tipo === 'scende') note(r.livello ? 'Li hai distanziati, ma ti cercano ancora' : 'Ti hanno perso di vista', 3600);
    else if (r.tipo === 'multa') { const ho = Math.floor(memoria.d.soldi || 0), paga = Math.min(ho, r.importo); bottega?.incassa(-paga); let t = 'Motivo: ' + r.motivo + '. '; if (paga >= r.importo) t += 'Hai pagato ' + paga + ' €. Puoi ripartire.'; else { const n = sequestra(); t += 'Dovevi ' + r.importo + ' €, ne avevi ' + paga + '.' + (n ? ' ' + n + ' resta sotto sequestro per 24 ore.' : ''); if (n) { switchMode('piedi'); lasciaMezzo(); } } verbale('Multa', t); }
    else { const n = sequestra(); attori.congeda(); snd.sirena(false); switchMode('piedi'); lasciaMezzo(); porta('piedi', QUESTURA, { x: 320, z: 930 }); verbale('Arrestato', 'Motivo: ' + r.motivo + '. ' + (n ? n + ' resta sotto sequestro per 24 ore di gioco. ' : '') + 'Esci a piedi dalla questura.', true); }
  }
  { const e = $('legge-si'); try { e.checked = localStorage.getItem('viterbo-legge') !== '0'; } catch { /* resta accesa */ } legge.st.attiva = e.checked; e.onchange = () => { legge.st.attiva = e.checked; if (!e.checked) attori?.congeda(); try { localStorage.setItem('viterbo-legge', e.checked ? '1' : '0'); } catch { /* idem */ } }; }
  let sirena = false, sirenaT = 0; const inServizio = () => (mode === 'auto' || mode === 'moto') && !!MEZZI[P[mode].tipo]?.servizio;
  /** Sirena e lampeggianti del mezzo di servizio; chi sta davanti si sposta. */
  function servizio(dt) {
    if (sirena && !inServizio()) sirena = false;  const luce = mode === 'auto' ? auto.A?.m.lampi : mode === 'moto' ? P.moto.M?.lampi : null; luce?.(time.value, sirena, day.dark);
    if (sirena) snd.sirena(true); else { const v = legge.st.livello && attori?.volanti.length ? Math.min(...attori.volanti.map(a => Math.hypot(a.p.x - P[mode].pos.x, a.p.z - P[mode].pos.z))) : 1e9; snd.sirena(v < 260, .34 / (1 + (v / 24) ** 2) ** .7); }
    if (sirena && (sirenaT -= dt) <= 0) { sirenaT = 1.1; const p = P[mode].pos; life.traffico.clacson(p.x, p.z, P[mode].heading ?? 0, true); life.traffico.clacson(p.x, p.z, P[mode].heading ?? 0); }
  }
  let suonato = 0; function avvisa() {
    if (inServizio()) { if (performance.now() - suonato < 250) return; suonato = performance.now(); sirena = !sirena; note(sirena ? 'Sirena accesa' : 'Sirena spenta'); return; }
    if (mode === 'gatto') { if (!P.gatto.scendi() && performance.now() - suonato > 900) { suonato = performance.now(); snd.miao(); } return; } if (!mode || performance.now() - suonato < 350) return; suonato = performance.now(); const p = P[mode].pos, bici_ = mode === 'bici' && MEZZI[bici.tipo].pedala;
    if (mode === 'piedi') { if (life.clacson(p.x, p.z, P.piedi.heading ?? 0, true)) note('Permesso!'); return; } bici_ ? snd.campanello() : snd.clacson([...(P[mode].tipo || mode)].reduce((a, c) => a * 7 + c.charCodeAt(0) | 0, 3) & 1023, 1, mode === 'moto' && !/vespa|scooter|ciclomotore/.test(P[mode].tipo) ? 'moto' : P[mode].tipo || mode); const mossi = life.clacson(p.x, p.z, P[mode].heading ?? 0, !!bici_, true); if (mossi.ingorgo > 1) note('Sbloccati ' + mossi.ingorgo + ' mezzi: annàmoce!');
  }
  // Ripristina posizione (R): fa respawn sul checkpoint stradale sicuro più vicino invece di riportare all'inizio
  function respawnVicino(m) {
    const cur = P[m]?.pos;
    if (!cur || !city.nearRoad) { P[m].reset(); return; }
    const filtro = m === 'auto' ? (r => r.car && (r.w || 6) >= 4.2) : (m === 'moto' || m === 'bici') ? (r => r.car) : null;
    const nr = (filtro && city.nearRoad(cur.x, cur.z, filtro)) || city.nearRoad(cur.x, cur.z);
    if (!nr || nr.d > 450) { P[m].reset(); return; }
    const sa = Math.sin(nr.a), ca = Math.cos(nr.a);
    let rx = nr.x, rz = nr.z;
    if (city.solidAt?.(rx, rz)) {
      for (const off of [4, -4, 8, -8, 12, -12]) {
        const tx = nr.x + sa * off, tz = nr.z + ca * off;
        if (!city.solidAt?.(tx, tz)) { rx = tx; rz = tz; break; }
      }
    }
    P[m].place(V(rx, quota(rx, rz), rz), nr.a);
    note('Ripristinato' + (nr.r?.n ? ' su ' + nr.r.n : ' sul checkpoint più vicino'));
  }
  // Ctrl si preme guidando, magari con W tenuto giù: per il browser Ctrl+W chiude la scheda. In quel caso si chiede conferma
  let ctrlT = -1e9; addEventListener('beforeunload', e => { if (mode && performance.now() - ctrlT < 2500) e.preventDefault(); });
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.code === 'KeyB' && !e.repeat && mode === 'auto') { const t = performance.now(), due = t - bPrima < 380; bPrima = due ? -1e9 : t; clearTimeout(bAspetta); if (due) { e.preventDefault(); ripara(); return; } if (plancia && !plancia.aperta) { e.preventDefault(); bAspetta = setTimeout(() => { bPrima = -1e9; if (mode && !plancia.aperta) plancia.apri('garage'); }, 390); return; } }     // B due volte di fila: riparata all'istante, senza mai aprire il garage. Un colpo solo lo apre appena passato il tempo del secondo
    if (plancia?.aperta) { // in pausa contano solo i tasti della schermata
      if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyM') { e.preventDefault(); plancia.chiudi(); } else if (e.code === 'KeyL') plancia.commuta('sfide'); else if (e.code === 'KeyB') plancia.commuta('garage'); else if (e.code === 'KeyH') plancia.commuta('comandi'); return;
    }
    const k = MAP[e.code];
    if (k && mode) { if (k === 'run' && !e.repeat) corsaGiu(); key[k] = 1; e.preventDefault(); }
    if (e.repeat) return;
    if (plancia && mode && (e.code === 'KeyM' || e.code === 'KeyL' || e.code === 'KeyB' || e.code === 'KeyH')) { e.preventDefault(); plancia.apri({ KeyM: 'mappa', KeyL: 'sfide', KeyB: 'garage', KeyH: 'comandi' }[e.code]); return; }
    const m = { Digit1: 'piedi', Digit2: 'moto', Digit3: 'bici', Digit4: 'auto', Digit5: 'gatto', Digit6: 'drone' }[e.code];
    if (m && self.__ready) cambia(m);
    if (e.code === 'F2') { e.preventDefault(); banco(); }
    if (mode === 'auto' && (e.code === 'KeyQ' || e.code === 'KeyE')) { auto.sim.auto = false; auto.sim.shiftTo(auto.sim.gear + (e.code === 'KeyE' ? 1 : -1) || (e.code === 'KeyE' ? 1 : -1)); note('Cambio manuale: ' + (auto.sim.gear < 0 ? 'R' : auto.sim.gear)); }
    if (e.code === 'KeyV' && mode === 'gatto') { gattoFuori = !gattoFuori; note(gattoFuori ? 'Visuale esterna' : 'Dashcam sul dorso'); }
    if (e.code === 'KeyV' && !e.repeat && (mode === 'moto' || mode === 'bici' || mode === 'auto' || mode === 'drone') && !tra?.viaggio) { ampia = !ampia; note(ampia ? 'Inquadratura larga' : 'Inquadratura vicina'); }
    if (e.code === 'KeyR' && mode) respawnVicino(mode);
    if (e.code === 'KeyZ' && mode && !((mode === 'auto' || mode === 'moto') && MEZZI[P[mode].tipo].assistita)) zoomMappa(); else if (e.code === 'KeyZ' && mode && !e.repeat) cambiaZoro();
    if (e.code === 'KeyC' && mode) avvisa();
    if (e.code === 'KeyF' && mode) { if (taxi?.premi()) return; if (!$('corsa').hidden && !$('corsa-fai').hidden || !bottega?.apri()) tra?.premi(); }
    if (e.code === 'KeyV' && tra?.viaggio) tra.vista();
    if (e.code === 'KeyN' && mode) day.set(day.h + 1);
    if (e.code === 'KeyU') audio(!$('snd').checked);
    if (e.code === 'KeyG' && mode && data) { e.preventDefault(); apriDove($('dove').hidden); }
    if (e.code === 'KeyP' && mode) openRealPhoto();
    if (/^Control/.test(e.code) && !e.repeat) { ctrlT = performance.now(); if (assisteOra()) { e.preventDefault(); cambiaAdas(); } }
    if ((e.code === 'KeyK' || /^Control/.test(e.code)) && !e.repeat && mode === 'drone' && drone.pilota.ce()) { e.preventDefault(); drone.pilota.cambia(); }
    if (e.code === 'KeyK' && assisteOra()) cambiaAdas();
    if (e.code === 'KeyT' && mode) {
      const k = aria.stato === 'pioggia' ? 'schiarita' : 'pioggia'; if (aria.scelta === 'auto') aria.vai(k); else { aria.scegli(k); $('meteo').value = k; giorno_ = -1; }
      note(k === 'pioggia' ? 'Si sta mettendo a piovere' : 'Smette di piovere');
    }
    if (e.code === 'KeyJ' && mode) {
      $('hud').hidden = !$('hud').hidden;
    }
    if (e.code === 'Escape' && mode) {
      if (document.pointerLockElement) document.exitPointerLock();
      else menu();
    }
  }, on);

  addEventListener('keyup', e => { const k = MAP[e.code]; if (k) key[k] = 0; if (k === 'run' && mode) corsaSu(); }, on);
  addEventListener('blur', () => { for (const k in key) key[k] = 0; }, on);

  {
    // la leva nasce sotto il pollice, ovunque lo si appoggi nella metà sinistra; lasciandola torna al suo posto
    const zona = $('leva'), st = $('stick'), kn = st.firstChild, stL = getComputedStyle(st);
    let id = null, cx = 0, cy = 0, R = 58;
    const mv = e => {
      const dx = (e.clientX - cx) / (R * .8), dy = (e.clientY - cy) / (R * .8), l = Math.max(1, Math.hypot(dx, dy)), x = dx / l, y = dy / l;
      pad.x = Math.sign(x) * Math.pow(Math.abs(x), 1.4);
      pad.y = -y;
      kn.style.transform = `translate(${x * R * .62}px,${y * R * .62}px)`;
    };
    zona.onpointerdown = e => {
      if (id !== null) return; id = e.pointerId; zona.setPointerCapture(id); const r = zona.getBoundingClientRect(); R = parseFloat(stL.width) / 2 || 58;
      cx = cl(e.clientX, r.left + R, r.right - R); cy = cl(e.clientY, r.top + R, r.bottom - R); st.style.left = cx - r.left + 'px'; st.style.top = cy - r.top + 'px'; st.classList.add('on'); mv(e);
    };
    zona.onpointermove = e => e.pointerId === id && mv(e);
    zona.onpointerup = zona.onpointercancel = zona.onlostpointercapture = e => { if (e.pointerId !== id) return; id = null; pad.x = pad.y = 0; kn.style.transform = st.style.left = st.style.top = ''; st.classList.remove('on'); };
    $('btn-clacson').onclick = e => { e.currentTarget.blur(); avvisa(); };
    for (const b of $('btns').children) {
      const k = b.dataset.k;
      b.onpointerdown = e => { b.setPointerCapture(e.pointerId); btn[k] = 1; b.classList.add('on'); if (k === 'run') corsaGiu(); };
      b.onpointerup = b.onpointercancel = () => { btn[k] = 0; if (k === 'run') corsaSu(); b.classList.toggle('on', k === 'run' && corsaFissa); };
    }
    let d = null;
    const cvEl = $('c');
    cvEl.onpointerdown = e => {
      if (touch && mode && !$('dove').hidden) { apriDove(false); return; }
      d = { x: e.clientX, y: e.clientY, i: e.pointerId };
      // Pointer Lock su desktop per guardarsi intorno in modo naturale
      if (!touch && mode && !document.pointerLockElement && e.button === 0) {
        cvEl.requestPointerLock?.();
      }
    };
    addEventListener('mousemove', e => {
      if (document.pointerLockElement !== cvEl || !mode) return;
      if (mode === 'piedi') {
        piedi.orbit(-e.movementX * .0026, e.movementY * .0020);
      } else {
        look.x = cl(look.x - e.movementX * .0028, -2.9, 2.9);
        look.y = cl(look.y + e.movementY * .0020, -.5, .7);
        look.t = 1.9;
      }
    }, on);
    addEventListener('pointermove', e => {
      if (document.pointerLockElement === cvEl) return;
      if (!d || e.pointerId !== d.i || !mode) return;
      if (mode === 'piedi') {
        piedi.orbit(-(e.clientX - d.x) * .0055, (e.clientY - d.y) * .0035);
      } else {
        look.x = cl(look.x - (e.clientX - d.x) * .005, -2.9, 2.9);
        look.y = cl(look.y + (e.clientY - d.y) * .003, -.5, .7);
        look.t = 1.6;
      }
      d.x = e.clientX; d.y = e.clientY;
    }, on);
    addEventListener('pointerup', e => { if (d && e.pointerId === d.i) d = null; }, on);
  }

  // Corsa: Shift tenuto premuto, oppure un tocco solo per continuare a correre finché si va avanti
  let corsaFissa = false, giuDa = 0, avantiDa = 0; const CORRE = { piedi: 1, bici: 1, gatto: 1 };
  const corsaGiu = () => { giuDa = performance.now(); }, corsaSu = () => { if (!mode || !CORRE[mode]) { corsaFissa = false; return; } const prima = corsaFissa; corsaFissa = performance.now() - giuDa < 260 && !prima; if (corsaFissa) { avantiDa = performance.now(); note('Di corsa: tocca ancora per rallentare'); } };
  const correre = () => { if (corsaFissa) { const t = performance.now(); if (key.up || btn.gas || pad.y > .2 || mode === 'piedi' && (key.lf || key.rt || Math.abs(pad.x) > .2)) avantiDa = t; else if (t - avantiDa > 1200) corsaFissa = false; if (!CORRE[mode]) corsaFissa = false; } return corsaFissa; };
  const inp = () => ({
    x: cl((key.rt ? 1 : 0) - (key.lf ? 1 : 0) + pad.x, -1, 1),
    gas: cl((key.up || btn.gas ? 1 : 0), 0, 1),
    brk: key.dn || btn.brk ? 1 : 0,
    y: cl((key.up ? 1 : 0) - (key.dn ? 1 : 0) + pad.y, -1, 1),
    act: key.act || btn.act ? 1 : 0,
    run: key.run || btn.run || correre() ? 1 : 0
  });

  const tmpQ = new THREE.Quaternion();
  const orecchio = creaOrecchio((o, d, L) => world.castRayAndGetNormal(new RAPIER.Ray(o, d), L, true, undefined, undefined, undefined, undefined, c => !c.parent() || c.parent().isFixed()));
  const ray = (o, d, L, ex) => world.castRayAndGetNormal(new RAPIER.Ray(o, d), L, true, undefined, undefined, undefined, ex);
  const down = (x, y, z, L, ex) => {
    const r = ray({ x, y, z }, { x: 0, y: -1, z: 0 }, L, ex);
    return r && r.timeOfImpact > .002 ? { y: y - r.timeOfImpact, n: r.normal, c: r.collider } : null;
  };
  const quota = creaQuota({ world, RAPIER, H, velo: () => city.velo, scavo: city.carta?.scavo }), camera = creaCamera({ cam, world, RAPIER, city, quota });
  /** punto d'appoggio allo stesso livello di chi c'è già (sui ponti resta il ponte, sui gradini il gradino) */
  const appoggia = (x, z, y) => V(x, quota(x, z, y + .6), z);
  // visuale scelta da chi gioca (30/12/2026), senza cursori: movimento della camera 80%, senso di velocità 100%, ampiezza della vista 70%
  // In modalità Cinematic: ottica Panavision Anamorphic 2.39:1 (focale ~40mm stile Tarantino: compressione prospettica cinematografica)
  const campo = () => pellicolaScelta === 'cinematic' ? .78 : 1.06, tmpF = new THREE.Vector3();
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, MOSSO = () => quieto ? 0 : 1, SW = () => .8;

  // ---------- base comune per controller cinematici (piedi, moto, bici, gatto)
  function walker(r, cy, mass, light, forma) {
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    const c = world.createCollider(forma || (r > .2 ? RAPIER.ColliderDesc.capsule(.42, r) : RAPIER.ColliderDesc.ball(r)), b);
    const cc = world.createCharacterController(.02);
    cc.setApplyImpulsesToDynamicBodies(true);
    cc.setCharacterMass(mass);
    cc.setSlideEnabled(true);
    cc.setMaxSlopeClimbAngle(1.2);
    b.setEnabled(false);
    // la massa di un corpo non cambia: la risposta si tiene, perché il solver la chiede migliaia di volte al secondo
    const pesi = new WeakMap(), pesa = k => { const p = k.parent(); return !p || !p.isDynamic() || p.mass() > light; };
    const heavy = k => { if (k === c || k.handle === c.handle) return false; let v = pesi.get(k); if (v === undefined) { v = pesa(k); if (!k.parent()?.isDynamic()) pesi.set(k, v); } return v; };
    return {
      b, c, heavy,
      put(p) { b.setTranslation({ x: p.x, y: p.y + cy, z: p.z }, true); },
      move(p, d) {
        cc.computeColliderMovement(c, d, undefined, undefined, heavy);
        const m = cc.computedMovement();
        p.x += m.x; p.y += m.y; p.z += m.z;
        b.setNextKinematicTranslation({ x: p.x, y: p.y + cy, z: p.z });
        return m;
      }
    };
  }

  // ---------- 1. A PIEDI (inerzia naturale, Pointer Lock, passo sincronizzato)
  // cadute: corpi articolati nel mondo fisico e ripresa al rallentatore
  const suoloDi = (x, z, y) => quota(x, z, y === undefined ? undefined : y + .5), bambole = creaBambole({ world, RAPIER, suolo: suoloDi, corsa: (...a) => corsa(...a), scene, massimo: mobile ? 2 : 3, botta(p, f) { snd.hit(200, Math.min(.8, .1 + f * .07), .14, .8, 'lowpass'); for (let i = 0; i < Math.min(5, f); i++) dust.emit(V(p.x, p.y - .1, p.z), V((Math.random() - .5) * 1.6, .3 + Math.random() * .8, (Math.random() - .5) * 1.6), 'polvere', 1, V()); } });
  // quanta strada può fare una persona (sfera a mezza altezza) prima di un muro, un'auto ferma o un palo: chi torna al mezzo ci gira attorno
  const corpo_ = new RAPIER.Ball(.27), FERMO_ = { x: 0, y: 0, z: 0, w: 1 }, corsa = (a, dx, dz, L, alto = .78) => { const h = world.castShape({ x: a.x, y: a.y + alto, z: a.z }, FERMO_, { x: dx, y: 0, z: dz }, corpo_, 0, L, false, undefined, undefined, undefined, undefined, c => (!c.parent() || c.parent().isFixed()) && !city.velo?.has(c.handle)); return h ? Math.max(0, (h.time_of_impact ?? h.timeOfImpact ?? L) - .02) : L; };
  /** Guida tollerante: varchi fra i veicoli e, a mani ferme e ad andatura sostenuta, il mezzo segue da solo la direzione della via. */
  const dirM = { x: 0, y: 0, z: 0 }, daM = { x: 0, y: 0, z: 0 }, raggioM = new RAPIER.Ray(daM, dirM);
  const paretiA = (x, y, z, dx, dz, L) => { daM.x = x; daM.y = y; daM.z = z; dirM.x = dx; dirM.z = dz; raggioM.origin = daM; raggioM.dir = dirM; const h = world.castRayAndGetNormal(raggioM, L, true, undefined, undefined, undefined, undefined, c => (!c.parent() || c.parent().isFixed()) && !city.velo?.has(c.handle)); return h && Math.abs(h.normal.y) < .5 ? h.timeOfImpact ?? h.toi ?? L : L; };
  const adas = creaAdas({ traffico: life.traffico, fleet, city, stili: STYLES, navigatore: () => nav, raggio: paretiA }), quadro = quadroAdas($('adas')), adasG = {};
  try { adas.st.acceso = localStorage.getItem('viterbo-adas') !== '0'; } catch { /* resta acceso */ }
  const assiste = id => !!MEZZI[id]?.assistita || CON_ADAS.includes(id) && !!memoria.d.modifiche[id]?.adas, assisteOra = () => (mode === 'auto' || mode === 'moto' || mode === 'bici') && assiste(P[mode].tipo);
  /** L'assistente sulle due ruote elettriche: gli stessi occhi delle auto, tradotti in rotazione al secondo. Restituisce i comandi corretti, la rotazione da aggiungere e la frenata (m/s²). */
  const AIUTO = { I: null, gira: 0, frena: 0 }, aiuta = (id, T, p, yaw, v, giro, I) => {
    AIUTO.I = I; AIUTO.gira = AIUTO.frena = 0; if (I === idle || !assiste(id)) return AIUTO;
    const passo = T.lati[1] * 1.4, a = adas.passo({ x: p.x, y: p.y, z: p.z, yaw, v, hw: T.lati[0], hl: T.lati[1], gas: I.gas, freno: I.brk, mano: I.act, sterzo: I.x, giro, passo, forte: T.assistita ? .8 : .45, guida: partita?.corso && !partita.corso.esito ? null : guida, meta: nav?.st.R ? { x: nav.st.tx, z: nav.st.tz } : null });
    if (!adas.st.acceso) return AIUTO; AIUTO.gira = cl(v * Math.tan(cl((Math.abs(I.x) > .05 ? 0 : a.mira) + a.muro, -.6, .6)) / passo, -1.9, 1.9); AIUTO.frena = Math.min(a.frena, T.freno); const J = { ...I, x: I.x * a.filtro };
    if (!I.gas && !I.brk) { if (a.gas < 0) J.brk = 1; else if (a.va) J.gas = a.gas; } if (AIUTO.frena > .5) J.gas = 0; if (a.suona) { a.suona = false; avvisa(); } AIUTO.I = J; return AIUTO;
  };
  const cambiaAdas = () => { adas.st.acceso = !adas.st.acceso; try { localStorage.setItem('viterbo-adas', adas.st.acceso ? '1' : '0'); } catch { /* idem */ } note(adas.st.acceso ? 'Assistente acceso: legge la strada, tu comandi sempre' : 'Assistente spento: guidi senza aiuti'); };
  $('adas-scheda').onclick = () => mode === 'drone' ? drone.pilota.cambia() : cambiaAdas();
  $('btn-adas').onclick = () => cambiaAdas();
  $('btn-zoro').onclick = () => cambiaZoro();
  let bPrima = -1e9, bAspetta = 0; function ripara() { const d = auto.danno; if (mode !== 'auto') return; if ((d?.totale || 0) < .002) { note('L’auto è già a posto'); return; } d.ripara(); snd.hit(420, .5, .18, .8, 'bandpass'); note('Auto come nuova'); }
  const energia = creaEnergia();
  /** Insegna luminosa sul tetto, solo durante una corsa da tassista. */
  let taxi_ = null; function insegnaTaxi() { const si = partita?.corso?.s.tipo === 'taxi' && !partita.corso.esito && mode === 'auto'; if (si === !!taxi_ && (!si || taxi_.parent === auto.A.m.body)) return; taxi_?.removeFromParent(); if (!si) { taxi_ = null; return; }
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 80; const c = cv.getContext('2d'); c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, 256, 80); c.fillStyle = '#16181b'; c.font = '700 62px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TAXI', 128, 43); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const chiara = new THREE.MeshStandardMaterial({ color: 0xf4f2ea, roughness: .5 }), scritta = new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12 });
    taxi_ = new THREE.Mesh(new THREE.BoxGeometry(.46, .15, .14), [chiara, chiara, chiara, chiara, scritta, scritta]); taxi_.position.set(0, auto.A.mis.H - .57 + .06, -.05 * auto.A.mis.L); taxi_.castShadow = true; auto.A.m.body.add(taxi_); }
  /** Riflesso del faro nell'obiettivo: nasce solo quando la luce guarda la camera; in impennata, da dietro, resta un filo di alone sul bordo del faro. */
  let riflesso = null; function abbaglio(p, f, buio, alto) {
    if (!riflesso) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.globalCompositeOperation = 'lighter'; const d = (x, y, r, a, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.25, `rgba(${col},${a * .32})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }; d(128, 128, 120, .5, '255,232,200'); d(128, 128, 34, 1, '255,250,240');
      for (let i = 0; i < 6; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 6 + .2); g.scale(1, .018); const q = g.createRadialGradient(0, 0, 0, 0, 0, 118); q.addColorStop(0, 'rgba(255,240,215,.75)'); q.addColorStop(1, 'rgba(255,240,215,0)'); g.fillStyle = q; g.fillRect(-128, -128 / .018, 256, 256 / .018); g.restore(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; riflesso = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); riflesso.renderOrder = 50; scene.add(riflesso); }
    const v = V().copy(cam.position).sub(p), d = v.length(), q = Math.max(0, v.dot(f) / d), a = buio * (Math.pow(q, 3) * .9 + alto * .16); riflesso.visible = a > .01; if (a <= .01) return; riflesso.position.copy(p).addScaledVector(v, .12 / d); riflesso.material.opacity = Math.min(1, a); riflesso.scale.setScalar((.35 + 1.5 * Math.pow(q, 5)) * Math.min(2, .6 + d * .05)); }
  let attori = null, cortile = null, zoro = null, solida = 0, zoroIn = 'auto';      // zoroIn: auto o moto, chi sta guidando Zoro
  const ZQ = new THREE.Quaternion(), ZE = new THREE.Euler();
  const spegniZoro = perche => { if (!zoro?.st.attivo) return; zoro.ferma(); solida = 1; { const p = P[zoroIn].pos; if (data) city.stream(p.x, p.z, 0, true); } rimaterializza(); if (perche) note(perche); };
  /** Uscendo da Zoro la carrozzeria torna solida appena non c'è nessuno addosso: nessun urto nemmeno in quel momento. */
  function rimaterializza() { if (!solida) return; const p = P[zoroIn].pos, M = zoroIn === 'moto' ? { L: 1.9 } : auto.A.mis; if (life.traffico.ost.some(o => !o.io && Math.abs((o.y ?? p.y) - p.y) < 3 && Math.hypot(o.x - p.x, o.z - p.z) < (o.hl || .4) + M.L / 2 + .3) && solida++ < 90) return; solida = 0; auto.fantasma(false); }
  function cambiaZoro() {
    if (zoro?.st.attivo) { spegniZoro('Guidi tu'); return; } if (partita?.corso && !partita.corso.esito) { note('In sfida guidi tu'); return; } if (!nav || tra?.viaggio) return;
    zoro ||= creaZoro({ city, nav, traffico: life.traffico, fleet, stili: STYLES, luoghi: () => segnali.luoghi, ingombro: data ? creaIngombri(city, { giardini, lampioni: lampioni?.tutti, H }) : null }); zoroIn = mode; if (zoro.parti(P[mode].pos, P[mode].heading, P[mode].S.v, guida)) { solida = 0; if (mode === 'auto') auto.fantasma(true); note('Zoro'); } else note('Da qui non si parte: torna in strada');
  }
  const cercaVarco = creaVarchi({ traffico: life.traffico, fleet, city }), QV = {}; let viaT = 0, viaA = null;
  const agevola = (p, yaw, v, giro, hw, hl, due, I) => {
    Object.assign(QV, { x: p.x, y: p.y, z: p.z, yaw, v, giro, hw, hl, due, sterzo: I.x }); const e = cercaVarco(QV); if (I.brk) e.lato *= .4; if (self.__senzaVarchi) { e.lato = e.x = e.dritto = e.frena = 0; return e; }
    if (--viaT <= 0) { viaT = 5; viaA = null; if (v > 11 && Math.abs(I.x) < .06) { const n = city.nearRoad(p.x, p.z, r => r.car); if (n && n.d < n.r.w / 2) { const a = wrap(n.a - yaw), q = Math.abs(a) > 1.5708 ? wrap(a + Math.PI) : a; if (Math.abs(q) < .32) viaA = q; } } }
    e.dritto = viaA === null || Math.abs(I.x) >= .06 ? 0 : cl(viaA * .9, -.14, .14); return e;
  };
  const giuDaSella = (soglia, persona, gruppo, modo) => cadutaMezzo({ soglia, persona, modo, corsa, suolo: suoloDi, suono: f => snd.hit(260, f, .16, .9, 'lowpass'), rimetti(R) { bambole.rimetti(R); gruppo().setCollisionGroups(GRUPPO_TUTTI); },
    lancia(M, d) { const R = bambole.lancia(M, d); if (R) gruppo().setCollisionGroups(GRUPPO_SELLA); return R; } });
  const piedi = (() => {
    const w = walker(.30, .92, 75, 40);
    // appoggio dei piedi: raggio verso il basso sotto ogni caviglia (gradini, marciapiedi, pendenze)
    let M; const vesti = () => { const c = !!M?.G.visible; if (M) scene.remove(M.G); M = io({ ik: (x, z, y) => quota(x, z, y + .42) }); if (mobile) M.setLod(1); scene.add(M.G); M.G.visible = c; }; vesti();
    const s = W(0, 22);
    const p = V(s[0], H(...s), s[1]), o = p.clone();
    let yaw = Math.PI, oy = yaw, camYaw = Math.PI, camPit = 0.20;
    let vx = 0, vz = 0, vy = 0, air = false, jp = 0, phase = 0, oPhase = 0, fst = 0, turnRate = 0, corpo = p.y, passo = 0, mira = 9;   // passo: velocità voluta, col segno; mira: secondi dall'ultima volta che si è girato lo sguardo a mano
    const S = { v: 0, surf: city.surface(...s), air: false };

    return {
      S, pos: p, fov: 55, w, get M() { return M; }, vesti,
      get heading() { return camYaw; },
      show(k) { M.G.visible = k; },
      orbit(dx, dy) {
        camYaw += dx; mira = 0;
        camPit = cl(camPit + dy, -0.32, 0.92);
      },
      place(pos, heading) {
        p.copy(pos); p.y = corpo = Math.max(p.y, quota(p.x, p.z, p.y + .6)); o.copy(p);
        yaw = oy = camYaw = heading;
        vx = vz = vy = turnRate = passo = 0; mira = 9; camera.taglia();
        w.put(p);
      },
      reset() {
        const [t, n] = base('piedi');
        const a = Math.atan2(n.x - t.x, n.z - t.z);
        this.place(t, a);
      },
      step(I) {
        o.copy(p); oy = yaw;
        S.surf = city.surface(p.x, p.z, p.y);
        oPhase = phase; mira += DT;
        // Si va sempre dove guarda il corpo: i tasti dicono verso dove girarsi rispetto alla vista, e la vista torna da sola alle spalle. Indietro si arretra senza voltarsi.
        const mag = Math.min(1, Math.hypot(I.x, I.y)), arretra = I.y < -.2, corre = I.run && !arretra;
        const voluto = mag > .05 ? arretra ? camYaw - I.x * .6 : camYaw - Math.atan2(I.x, Math.max(0, I.y)) : yaw, scarto = wrap(voluto - yaw);
        // il corpo gira come una molla smorzata, più lento di corsa: niente scatti e niente dondolio
        const om = corre ? 7.5 : 9.5, tetto = corre ? 3.4 : 4.6; if (mag > .05) turnRate += (om * om * scarto - 2 * om * turnRate) * DT; else turnRate = damp(turnRate, 0, 12, DT); turnRate = cl(turnRate, -tetto, tetto); yaw = wrap(yaw + turnRate * DT);
        // passo svelto 1,75 m/s, corsa 6,4; chi deve girarsi molto prima si volta e poi parte
        const meta = mag < .05 ? 0 : arretra ? -1.05 * mag : (corre ? 6.4 * (1 + ((bottega?.gambe ?? 1) - 1) * .6) : 1.75) * mag * cl(1.15 - Math.abs(scarto) * .75, .12, 1);
        passo = damp(passo, meta, air ? 1.4 : meta === 0 ? 9 : Math.abs(meta) > Math.abs(passo) ? 4.6 : 7, DT); if (!meta && Math.abs(passo) < .04) passo = 0; vx = Math.sin(yaw) * passo; vz = Math.cos(yaw) * passo;
        // la vista si riallinea con dolcezza a chi cammina, dopo un secondo che non la si muove a mano
        const segue = arretra ? 0 : mag < .05 ? cl((mira - 2.4) / .8, 0, 1) * .8 : cl((mira - .9) / .8, 0, 1) * Math.min(1, Math.abs(passo) / 1.2); camYaw = wrap(camYaw + cl(wrap(yaw - camYaw) * 1.9, -1.7, 1.7) * segue * DT + (arretra ? -I.x * .9 * DT : 0)); camPit += (.20 - camPit) * .9 * segue * DT;

        const g = down(p.x, p.y + .85, p.z, 6, w.b);
        const gy = g ? g.y : H(p.x, p.z);
        vy -= 13.5 * DT;
        if (I.act && !air && !jp) {
          vy = 5.2;
          air = true;
          jp = 1;
          snd.hit(240, .14, .08);
        }
        if (!I.act) jp = 0;

        let dy;
        if ((air && p.y + vy * DT > gy + .04) || p.y - gy > .45) {
          air = true;
          dy = vy * DT;
        } else {
          if (air && vy < -3) snd.hit(180, Math.min(.45, -vy * .05), .12, .8, 'lowpass');
          air = false;
          vy = 0;
          dy = cl(gy - p.y, -.28, .28);
        }

        const moved = w.move(p, { x: vx * DT, y: dy, z: vz * DT });
        const realSp = Math.min(Math.hypot(moved.x, moved.z) / DT, Math.abs(passo) + .3);
        S.v = damp(S.v, realSp, 14, DT);
        S.air = air;

        // Cadenza passi legata alla distanza reale percorsa (zero effetto pattini)
        if (!air && realSp > 0.18) {
          const strideLen = M.falcata(realSp);
          const stepFreq = realSp / strideLen;
          phase += DT * Math.PI * 2 * stepFreq * (passo < 0 ? -1 : 1);
          fst += DT * stepFreq * 2;
          if (fst >= 1) {
            fst = 0;
            const wet = S.surf.wet;
            snd.passo(S.surf, realSp);
            if (wet && realSp > 3.2) dust.emit(p, V((Math.random() - .5) * .7, .65, (Math.random() - .5) * .7), 'acqua');
          }
        }
      },
      draw(al, dt, on) {
        const q = o.clone().lerp(p, al);
        const y = oy + wrap(yaw - oy) * al;
        // il corpo sale e scende i gradini con un movimento continuo; a posare i piedi sul gradino vero pensa l'IK
        corpo = S.air ? q.y : q.y + cl(damp(corpo, q.y, 13, dt) - q.y, -.2, .2);
        M.G.position.set(q.x, corpo, q.z);
        M.G.rotation.set(0, y, 0);
        const headLook = wrap(camYaw - y);
        M.animate(S.v, oPhase + (phase - oPhase) * al, S.air, dt, time.value, turnRate, headLook * 0.55);
        if (!on) return q;

        // Sopra la spalla, tutto affidato al gestore unico
        const base = V(q.x, q.y + .92, q.z);
        camera.esterna({
          id: 'piedi', libera: true, base, alto: .62, lato: .44, verso: camYaw, el: camPit, lungo: 2.75 + Math.min(.35, S.v * .05), corto: .62, avanti: 6, sopra: .35, miraY: -Math.sin(camPit) * 2,
          segue: 14, segueY: S.air ? 8 : 5, r: .25, ex: w.b, dt, interno: V(q.x + Math.sin(camYaw) * .12, q.y + 1.62, q.z + Math.cos(camYaw) * .12)
        });
        M.G.visible = camera.dentro < .45;
        this.fov = 63 + Math.min(1.5, S.v * .2);
        return q;
      }
    };
  })();

  /** Piega che si vede: segue quella fisica con una molla smorzata, senza scatti né rimbalzi, e resta entro un angolo da strada. */
  const mollaPiega = (forza, tetto, k) => { let x = 0, vx = 0; return (t, dt) => { t = tetto * Math.tanh(t * k / tetto); for (let r = Math.min(dt, .1); r > 1e-5; r -= .02) { const h = Math.min(r, .02); vx += (forza * forza * (t - x) - 2 * forza * vx) * h; x += vx * h; } return x; }; };
  const piegaMoto = mollaPiega(6, .50, .78), piegaBici = mollaPiega(5, .34, .70), pieghe = { moto: 0, bici: 0 };   // rad/s della molla, tetto, quota della piega fisica

  // ---------- 2. MOTO
  const motoBase = (id, chi) => targaMoto(id === 'naked' ? motoModel(gMoto, chi) : specialeDueRuote(id) ? motoSpeciale(id, chi) : motorino(id, chi), id);
  /** Le moto di servizio: telaio di una moto del gioco, colore del corpo e lampeggianti. */
  const motoDi = (id, chi) => { const q = MEZZI[id]; if (!q?.servizio) return motoBase(id, chi); const m = motoBase(q.base, chi); m.G.traverse(o => { const M = o.material; if (o.isMesh && o.name !== 'casco' && M?.userData?.u?.uPaint) { M.userData.u.uPaint.value.setHex(CORPI[q.servizio].base); M.userData.diserie = { c: CORPI[q.servizio].base, v: M.clearcoat }; } }); m.lampi = lampeggianti(m.body || m.G, null, null, true); return m; };
  const moto = (() => {
    const w = walker(.34, .92, 220, 80);
    let M, terra, tipo = 'naked', T = MEZZI.naked, pronti = {};
    function monta(id) {
      const c = !!M?.G.visible; if (M) M.G.visible = false;
      if (!pronti[id]) { const pilota = io(); pilota.setLod(mobile ? 1 : 0); const m = motoDi(id, pilota); vernicia(m.G, vernici[id]); const o = m.ombra = ombraDueRuote(.6, 2.1 * MEZZI[id].lati[1] / 1.02, .88); m.G.add(o); scene.add(m.G); pronti[id] = { M: m, terra: creaAppoggio({ quota, ruote: m.ruote }) }; }
      ({ M, terra } = pronti[id]); tipo = id; T = elaborato(id, memoria?.d.modifiche[id]); M.G.visible = c;
    }
    const vesti = () => { const c = M.G.visible; for (const k in pronti) scene.remove(pronti[k].M.G); pronti = {}; monta(tipo); M.G.visible = c; };
    monta(MEZZI[scelte.moto]?.classe === 'moto' ? scelte.moto : 'naked'); let Y = 0, oY = 0, oPit = 0;
    const s = W(4, 34);
    const p = V(s[0], H(...s), s[1]), o = p.clone();
    let yaw = Math.PI, oy = yaw, v = 0, vy = 0, air = false;
    let lx = 0, st = 0, lean = 0, pit = 0, wheelie = 0, wv = 0, suolo = p.y, oSuolo = p.y, pSuolo = 0, sus = 0, sv = 0, wr = 0, susV = 0, sterzoV = 0;
    let rpm = 1400, gear = 0, sh = 0, freno = 0, blocca = 0, pattina = 0, coda = 0, oCoda = 0, trav = 0, giraV = 0, wrD = 0, metri = 0;      // leva del freno, ruota dietro bloccata o che slitta, scodata
    let maniA = 0; const cad = giuDaSella(12, () => M.persona, () => w.c);
    const S = { v: 0, rpm: 1400, gas: 0, slip: 0, surf: city.surface(...s), air: false, gear: 1 };
    const MGEAR = [2.8, 1.95, 1.45, 1.12, 0.9, 0.74];
    /** Zoro in sella: traiettoria, velocità e quota le decide zoro.js; qui la piega che serve a tenere quella curva, le ruote e la scodata. */
    let verso = 0; function magia(I) {
      const z = zoro.passo(DT, p, I.x, guida, T.lati[1] * 1.4); if (z.fine) { spegniZoro('Arrivo: guidi tu'); return; } const mira = z.v > 1 ? Math.atan2(z.vx, z.vz) : z.yaw, giro = Math.abs(wrap(mira - verso)) < .5 ? wrap(mira - verso) / DT : 0; verso = mira;
      oY = Y; oPit = pit; oSuolo = suolo; p.x += z.vx * DT; p.z += z.vz * DT; p.y = z.y; yaw = z.yaw; v = z.v; w.put(p); vy = wv = 0; air = false; wheelie = damp(wheelie, 0, 6, DT); pit = damp(pit, z.sale + wheelie, 14, DT); suolo = Y = p.y; pSuolo = z.sale;
      lean = damp(lean, cl(Math.atan(v * giro / 9.81), -.98, .98), 8, DT); st = z.sterzo * 1.5 * Math.max(1, v * .22); blocca = pattina = trav = 0; giraV = coda = damp(coda, 0, 8, DT); wr += v / M.ruote.RA * DT; wrD += v / M.ruote.RA * DT; sus = damp(sus, 0, 8, DT);
      const u = S.surf = city.surface(p.x, p.z, p.y), k = cl((Math.abs(z.deriva) - .07) / .4, 0, 1), m = { x: Math.sin(yaw), z: Math.cos(yaw) }; if (k > .02) gomme.ruota('moto', { p: V(p.x - m.x * .7, p.y, p.z - m.z * .7), muso: m, v, vx: z.vx, vz: z.vz, k, fondo: u.k, wet: u.wet ? 1 : 0, largo: .15, dt: DT, gira: k > .3 }); else skid.add('moto', p, V(m.x, 0, m.z), 0); skid.add('motoA', p, V(m.x, 0, m.z), 0);
      energia.passo(DT, tipo, v, { m: T.massa, cx: T.cx * T.massa, kW: T.elettrica.kW, pend: z.sale, aria: false, tira: true }); M.tail.emissiveIntensity = .8 + day.dark * .4; S.v = v; S.rpm = rpm = 1400 + v / T.vmax * 9000; S.gas = .8; S.slip = k; S.air = false; S.pend = z.sale; S.gear = 'Z';
    }

    return {
      S, pos: p, fov: 62, w, get M() { return M; }, get tipo() { return tipo; }, monta, vesti,
      get heading() { return yaw; },
      show(k) { M.G.visible = k; },
      place(pos, heading) {
        p.copy(pos); o.copy(pos);
        yaw = oy = heading;
        v = vy = lean = wheelie = trav = coda = giraV = oCoda = 0; cad.chiudi();
        camera.taglia();
        const P = terra.calcola(p, yaw, 0); pit = oPit = P.pit; p.y = o.y = Y = oY = suolo = oSuolo = P.y; pSuolo = P.pit;
        w.put(p);
      },
      reset() {
        const [t, n] = base('moto');
        this.place(t, Math.atan2(n.x - t.x, n.z - t.z));
      },
      get pitta() { return wheelie; }, get velocita() { return v; }, set velocita(k) { v = k; }, get terra() { return cad.attiva; }, get cad() { return cad; },
      /** Colpo subito: si perde velocità e, se è forte, si cade di lato e ci si rialza. */
      botta(dv) { partita?.urto(); cad.prova(dv * (T.stabile || 1), v, lean, yaw); v = Math.max(0, v - dv); sh = Math.min(1, sh + dv * .1); },
      step(I) {
        o.copy(p); oy = yaw; oCoda = giraV; if (cad.attiva) { I = idle; v = cad.passo(DT, v, city.surface(p.x, p.z, p.y).wet); }
        if (zoro?.st.attivo && zoroIn === 'moto') { if (I.brk || I.act || cad.attiva || !T.assistita) spegniZoro('Guidi tu'); else { magia(I); return; } }
        const A_ = aiuta(tipo, T, p, yaw, v, st, I); I = A_.I;
        const f = V(Math.sin(yaw), 0, Math.cos(yaw));
        let u = S.surf = city.surface(p.x, p.z, p.y); if (T.terra && (u.k === 'erba' || u.k === 'sterrato')) u = { ...u, grip: Math.max(u.grip, .86), drag: u.drag * .35, rough: u.rough * .55 };   // gomme tassellate e sospensioni lunghe
        oY = Y; oPit = pit;
        // quota e inclinazione nel punto d'arrivo del passo, non in quello di partenza: in salita non si resta indietro
        let P = terra.calcola(V(p.x + f.x * v * DT, p.y, p.z + f.z * v * DT), yaw, pit);
        const slope = air ? pit : P.pit;

        let F = 0; freno = damp(freno, I.brk ? 1 : 0, I.brk ? 7 : 16, DT);
        // la spinta è il minore fra ciò che la gomma scarica a terra e ciò che il motore può dare: potenza / velocità; al regime massimo il limitatore chiude
        const boost = I.run ? 1.2 : 1.0;
        if (!air) {
          if (I.gas) F = I.gas * Math.min(T.spinta * boost, u.grip * 10.5 * (T.presa || 1), T.potenza / Math.max(1, v)) * cl((T.vmax * 1.012 - v) / (T.vmax * .015), 0, 1);
          if (T.belva && F > 0) F *= 1 - .8 * cl(Math.abs(trav) / .5, 0, 1) * ss(6, 14, v);      // di traverso la potenza va in fumo: in curva non scappa via
          F = suPerLaVia('moto', F, slope, v); S.pend = slope;
          if (T.elettrica && !I.gas && !I.brk && v > .3) F -= PEDALE * cl(.45 + v / 6, 0, 1);      // un pedale solo: a gas lasciato il motore frena e ricarica
          if (I.brk) {
            if (v > .5) F -= T.freno * u.grip * (.25 + .75 * freno) * (1 - .16 * blocca + .08 * (onda(metri * .5, 3) - .5));      // la leva si tira in un attimo, non di colpo; chi striscia frena meno
            else F = v > -4 ? -4.2 : 0;
          }
          F -= (.12 + u.drag * .85) * Math.sign(v) + T.cx * v * Math.abs(v);
          if (!I.gas && !I.brk && Math.abs(v) < .4 && 9.81 * Math.sin(-slope) < .3) F = -v * 5;
        }
        const prevV = v;
        if (A_.frena && !air && v > 0) F -= Math.min(A_.frena * Math.min(1, u.grip), v / DT);
        v += F * DT;
        if (v < 0 && !I.brk) v = 0;

        // Marce & RPM moto sportiva
        const av = Math.abs(v);
        if (!T.marce) gear = cl(Math.floor(av / (T.vmax * .186)), 0, 5);
        const wheelRpm = av / 0.31 * 60 / 6.283 * 28 / T.vmax;
        rpm = damp(rpm, cl(1400 + I.gas * 1600 + wheelRpm * MGEAR[gear] * 4.2, 1400, 11500), 12, DT);
        if (T.marce) { const R = [.30, .52, .76, 1.02]; while (gear < 3 && av > R[gear] * T.vmax * .96) gear++; while (gear > 0 && av < R[gear - 1] * T.vmax * .74) gear--; gear = Math.min(gear, 3); rpm = damp(rpm, Math.max(950 + I.gas * 1500, 950 + av / (R[gear] * T.vmax) * 5300), 12, DT); }   // quattro marce, come al manettino: i giri cadono a ogni cambio

        // Sterzo e piega realistica in curva
        const gripLim = Math.max(2.0, u.grip * 11.5 * (T.presa || 1));
        const maxTurn = Math.min(2.3, gripLim / Math.max(2.8, av)) * T.sterzo;
        st = damp(st, -I.x * maxTurn, air ? 1.2 : T.belva ? 8 : 5, DT);
        if (T.belva) { // traverso comandato: gas e sterzo aprono la coda, Spazio la apre di più; lasciando torna dritta da sola. L'angolo è limitato, quindi non si va mai in testacoda
          const tx = air || cad.attiva || v < 4 ? 0 : -I.x * (I.act ? .52 : I.gas ? .36 : I.brk ? .24 : 0) * ss(4, 9, v) * (1 - .55 * ss(30, 60, v)); trav = damp(trav, tx, Math.abs(tx) > Math.abs(trav) ? 5.5 : 8, DT); }
        else trav = 0;
        const yr = st * (1 + .5 * Math.abs(trav)) * (T.impenna === 2 ? 1 - .5 * cl(wheelie / .6, 0, 1) : 1) * cl(av / 2.0, .25, 1) * (v < -.1 ? -1 : 1) * (air ? .3 : 1) + (air ? 0 : A_.gira);
        const vr = agevola(p, yaw, v, yr, T.lati[0], T.lati[1], true, I); lx = damp(lx, air || cad.attiva ? 0 : vr.lato, 9, DT); if (vr.frena && v > 5 && !air) v -= Math.min(v - 4, vr.frena * DT);     // nessun varco: si alza il piede
        yaw += (yr + (air ? 0 : vr.dritto)) * DT;
        const targetLean = cl(Math.atan(v * yr / 9.81) * 1.15 - lx * .07, -.72, .72);
        lean = damp(lean, targetLean, 9, DT);

        // Impennata leggera con Spazio / accelerazione forte, beccheggio in frenata
        const accel = (v - prevV) / DT;
        const wantWheelie = (T.impenna === 1 && I.act && I.gas && v > 3 && v < 22 && !air && !(T.belva && I.x)) ? 0.32 : T.belva && I.gas && !I.x && v > 2 && v < 24 && !air ? .09 : 0;
        if (T.impenna !== 2) wheelie = damp(wheelie, wantWheelie + cl(accel * 0.001, -.01, .01), 8, DT);
        if (T.impenna === 2) { // leggera e corta: con troppo gas l'avantreno si alza da solo, togliendolo (o frenando) scende. Oltre i 55° ci pensa chi guida: non si ribalta. Freno e Spazio: si alza dietro
          const G = air || cad.attiva ? 0 : I.gas * Math.min(T.spinta * boost, u.grip * 10.5 * (T.presa || 1), T.potenza / Math.max(1, v)) + (I.act && I.gas && v > 2 ? 2.5 : 0), giu = I.brk && I.act && v > 5 && wheelie < .05;
          if (giu || wheelie < -.01) { wv = 0; wheelie = damp(wheelie, giu ? -.5 : 0, giu ? 5 : 7, DT); }
          else { wv += (G * .95 - 5.6 * Math.cos(Math.min(1.4, wheelie * 1.25)) - av * av * .0024 - (I.brk ? 14 : 0) - Math.max(0, wheelie - .8) * 34 - wv * 3.2) * DT; wheelie += wv * DT; if (wheelie <= 0) { if (wv < -1.1) { sv -= Math.min(2.5, -wv * .9); snd.hit(170, Math.min(.5, -wv * .14), .14, .8, 'lowpass'); } wheelie = wv = 0; } }
        }
        pit = damp(pit, (air ? cl(vy / Math.max(6, v), -.4, .4) : slope) + wheelie, air ? 2.5 : 22, DT);

        // Gravità & salti su dossi
        const gy = P.y;
        vy -= 9.81 * DT;
        let dy;
        if (p.y + vy * DT > gy + .06 && (air || v > 5 || p.y - gy > .4)) {
          dy = vy * DT; air = true;
        } else {
          dy = cl(gy - p.y, -.35, .35);
          if (air && Math.abs(vy) > 2.5) {
            sv -= Math.min(3.5, Math.abs(vy) * .45);
            snd.hit(150, Math.min(.8, Math.abs(vy) * .12), .18, .8, 'lowpass');
          }
          vy = damp(vy, cl(dy / DT, -6, 5), 16, DT);
          air = false;
        }

        // Collisione frontale morbida; lx è lo scarto di lato verso il varco
        const m = w.move(p, { x: (f.x * v - f.z * lx) * DT, y: dy, z: (f.z * v + f.x * lx) * DT });
        let got = (m.x * f.x + m.z * f.z) / DT;
        // di striscio contro un muro o un cordolo si scivola lungo l'ostacolo e il mezzo si raddrizza, non ci si pianta
        const lungo = Math.hypot(m.x, m.z) / DT; if (v > 1.5 && got < v * .97 && lungo > v * .42) { const giro = wrap(Math.atan2(m.x, m.z) - yaw); if (Math.abs(giro) < 1.1) { yaw += giro * Math.min(1, DT * 9); st *= .9; sh = Math.min(1, sh + .02); v = Math.max(lungo, v * (1 - DT * 1.6)); got = v; } }
        if (v > 2 && got < v * .72) {
          const loss = v - got;
          sh = Math.min(1, loss * .1);
          if (loss > 3) snd.hit(320, Math.min(.85, loss * .08), .18);
          if (loss > 3) partita?.urto(); cad.prova(loss * (T.stabile || 1), v, lean, yaw); v = Math.max(0, got * .75);
          P = terra.calcola(p, yaw, pit);
        }
        if (!air && Math.abs(P.y - p.y) < .35) p.y = P.y;
        Y = p.y + terra.alza(P, p.y, pit); oSuolo = suolo; suolo = P.y; pSuolo = P.pit;

        // Sospensione & particelle
        const rg = u.rough * Math.min(1, av / 9) * (air ? 0 : 1);
        sv += (Math.random() - .5) * rg * 2.4;
        sv += (-sus * 220 - sv * 16) * DT;
        sus = cl(sus + sv * DT, -.10, .05);

        { // la ruota dietro: in frenata si scarica e striscia a strappi, a gas spalancato da fermi slitta; la coda si muove di conseguenza
          metri += Math.max(av, pattina * 5) * DT; const molle = /erba|sterrato/.test(u.k), n = onda(metri * .22, 1), n2 = onda(metri * .9, 2), scarica = (u.wet || molle ? .8 : .28 + .4 * cl(freno * T.freno / 10, 0, 1)) * ss(2.5, 9, av);
          const vB = !air && I.brk && v > 2.5 ? cl(scarica * (.45 + 1.1 * n) * freno * freno + (I.act && T.impenna !== 2 ? .6 : 0), 0, 1) : !air && Math.abs(lean) > .5 && u.wet ? .4 * n : 0, vP = !air && I.gas > .7 && !I.brk && v > -.1 ? cl(cl((T.spinta * boost - 4) / 5, 0, 1) * (1 - ss(T.belva ? 7 : 2, T.belva ? 24 : u.wet || molle ? 13 : 8, av)) * (.5 + .6 * n2) / Math.max(.6, u.grip), 0, 1) : 0;
          blocca = damp(blocca, vB, vB > blocca ? 9 : 6, DT); pattina = damp(pattina, vP, vP > pattina ? 12 : 5, DT);
          coda = damp(coda, air || cad.attiva ? 0 : cl((lean * .55 + (onda(metri * .13, 5) - .5) * .34) * blocca * ss(3, 10, av) + (onda(metri * .5, 6) - .5) * (T.belva ? .08 : .22) * pattina, -.26, .26), 5.5, DT);
        }
        const di = Math.min(1, Math.abs(trav) * 2.4), slip = Math.max(blocca, pattina, di); giraV = coda + trav;
        if (!air && !cad.attiva && (av > .3 || pattina > .1)) {
          const m = { x: Math.sin(yaw + giraV), z: Math.cos(yaw + giraV) }, g = Math.max(pattina, di) > blocca, r = { p: V(p.x + f.x * .7 - m.x * 1.4, p.y, p.z + f.z * .7 - m.z * 1.4), muso: m, v: av, vx: f.x * v, vz: f.z * v, k: slip, fondo: u.k, wet: u.wet ? 1 : 0, largo: T.belva ? .19 : .15, dt: DT, gira: g, ardore: T.belva ? 4 : 1, fumo: T.belva ? 2.4 : 1 };
          gomme.ruota('moto', r); gomme.ruota('motoA', { ...r, p: V(p.x + f.x * .7, p.y, p.z + f.z * .7), muso: f, k: I.brk ? .2 * freno * ss(6, 14, av) : 0, largo: .10, gira: false });
        } else { skid.add('moto', p, f, 0); skid.add('motoA', p, f, 0); }

        wrD += (v * (1 - Math.min(1, blocca * 1.5)) + Math.max(pattina, di) * 9) / M.ruote.RA * DT;
        wr += v / M.ruote.RA * DT;
        M.tail.emissiveIntensity = (I.brk && v > -.2 ? 2.5 : .14) + day.dark * 1.05;
        if (T.elettrica) energia.passo(DT, tipo, v, { m: T.massa || 255, cx: T.cx * (T.massa || 255), kW: T.elettrica.kW || 82, pend: slope, aria: air, tira: !!I.gas });
        S.v = v; S.rpm = rpm; S.gas = I.gas; S.slip = slip; S.air = air; S.gear = v < -.2 ? 'R' : T.elettrica ? 'D' : gear + 1;
      },
      draw(al, dt, on) {
        const q = o.clone().lerp(p, al);
        const y = oy + wrap(yaw - oy) * al, le = pieghe.moto = piegaMoto(lean, dt);
        const pi = oPit + (pit - oPit) * al;
        // le ruote restano a terra; il pneumatico in piega sale della propria spalla
        const cd = oCoda + (giraV - oCoda) * al, px = (Math.sin(y) - Math.sin(y + cd)) * .7, pz = (Math.cos(y) - Math.cos(y + cd)) * .7;      // la scodata gira attorno alla ruota davanti
        M.G.position.set(q.x + px, oY + (Y - oY) * al + .045 * Math.abs(Math.sin(le)), q.z + pz);
        M.G.rotation.set(-pi, y + cd, -le, 'YXZ'); if (on) cad.scena(M.G, pi, y, le, dt); else if (cad.attiva) cad.chiudi(); M.ombra.userData.stendi(M.G, y, pSuolo, oSuolo + (suolo - oSuolo) * al, wheelie);
        sterzoV = damp(sterzoV, cl(st * .35 / Math.max(1, Math.abs(v) * .22), -.55, .55), 9, dt); M.steer.rotation.y = sterzoV - cd * .85;
        M.wFront.rotation.x = wr;
        M.wRear.rotation.x = wrD;
        M.rider.rotation.z = le * .10; susV = damp(susV, sus, 12, dt); M.rider.position.y = susV * .2;      // il busto resta un po' più dritto della moto
        if (!on) return q;

        sh = damp(sh, 0, 5, dt);
        const sp = Math.abs(S.v);
        M.rider.visible = cad.guida;
        if (cad.guida && Math.abs(sterzoV - maniA) > .004) { maniA = sterzoV; M.posa(); }   // le mani vanno con il manubrio, come in bicicletta
        vicinoA(.025);
        const vib = SW() * Math.max(0, sh - .2) * .1 /* l'immagine è ferma: trema solo per un urto vero */, f = V(Math.sin(y), 0, Math.cos(y));
        camera.esterna({
          id: 'moto', base: V(q.x, q.y + .92, q.z), alto: .4, verso: y, svolta: -le * .12, rapido: 2.6 + Math.min(4, sp * .25), giro: look.x, el: .22 - follia * .07 + look.y * .75, lungo: (3.35 + Math.min(70, sp) * .038 - follia * .9) * (ampia ? 1.6 : 1), corto: 1.25, avanti: 5,
          indietro: S.v < -1, segue: 24 + follia * 30, r: .25, ex: w.b, dt, scossa: { x: 0, y: Math.sin(time.value * 64) * vib }, interno: V(q.x, q.y + 1.62, q.z).addScaledVector(f, .3)
        });
        M.rider.visible = cad.guida && camera.dentro < .5;
        this.fov = 69 + Math.min(5, sp * .09);
        return q;
      }
    };
  })();

  // ---------- 3. AUTO
  const carDesc = (x, y, z, yaw, P, mis) => {
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }).setAngularDamping(.35).setCanSleep(true));
    if (P) b.setAdditionalMassProperties(P.mass, P.com, P.inertia, { x: 0, y: 0, z: 0, w: 1 }, true);
    else b.setAdditionalMassProperties(930, { x: 0, y: -.22, z: .12 }, { x: 1150, y: 1250, z: 380 }, { x: 0, y: 0, z: 0, w: 1 }, true);
    const K_ = P ? scocca(mis) : { sotto: [.70, .24, 1.72], sopra: { h: [.55, .25, .72], c: [0, .72, -.4] } };
    const c = world.createCollider(RAPIER.ColliderDesc.roundCuboid(...K_.sotto, .08).setTranslation(0, .12, 0).setDensity(0).setFriction(.25).setRestitution(.08).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(5000), b);
    world.createCollider(RAPIER.ColliderDesc.cuboid(...K_.sopra.h).setTranslation(...K_.sopra.c).setDensity(0).setFriction(.3), b);
    return { b, c };
  };
  const wheelPos = [[-.70, 1.18], [.70, 1.18], [-.70, -1.18], [.70, -1.18]];
  function makeCar(color, x, z, yaw, P, mz) {
    const m = mz ? corpoAuto(mz.id, mz) : playerCar(color); if (mz) { vernicia(m.G, vernici[mz.id]); m.wheels.forEach(w => vernicia(w, vernici[mz.id])); } const mis = misure(mz?.corpo);
    const { b, c } = carDesc(x, H(x, z) + (P ? .60 : .72), z, yaw, P, mis);
    const bb = m.body;
    const ws = m.wheels.map(i => { const g = new THREE.Group(); g.add(i); return { g, i }; });
    const G = new THREE.Group();
    G.add(bb); ws.forEach(w => G.add(w.g));
    const cs = contactShadow(mis.W, mis.L), blob = new THREE.Mesh(cs.geo, cs.mat);
    blob.position.y = -.54; G.add(blob);
    scene.add(G);
    if (P) return { m, b, c, G, bb, ws, blob, rot: [0, 0, 0, 0], mis, ruote: P.wheels.map((w, i) => [mis.uno && i < 2 ? 0 : w.x, w.z]) };
    const vc = world.createVehicleController(b);
    vc.indexUpAxis = 1; vc.setIndexForwardAxis = 2;
    wheelPos.forEach((p, i) => {
      vc.addWheel({ x: p[0], y: -.02, z: p[1] }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, .30, .30);
      vc.setWheelSuspensionStiffness(i, 34);
      vc.setWheelSuspensionCompression(i, 3.0);
      vc.setWheelSuspensionRelaxation(i, 3.8);
      vc.setWheelMaxSuspensionTravel(i, .2);
      vc.setWheelMaxSuspensionForce(i, 12000);
      vc.setWheelFrictionSlip(i, 1.4);
      vc.setWheelSideFrictionStiffness(i, 1);
    });
    return { m, b, c, vc, G, bb, ws, rot: [0, 0, 0, 0] };
  }
  const placeWheels = (a, st, sd = 0) => a.ws.forEach((w, i) => {
    const s = a.vc ? .02 + (a.vc.wheelSuspensionLength(i) ?? .25) : a.len[i] - a.P.hardY, q = (a.ruote || wheelPos)[i];
    w.g.position.set(q[0], -s, q[1]);
    w.g.rotation.y = i < 2 ? st : sd;
    w.i.rotation.x = a.rot[i];
  });

  const auto = (() => {
    const s0 = W(0, 40), surf = makeSurface(city), pronti = {}; let A, C, tipo, corpo, veicolo;
    // Il solver non conosce né Three.js né Rapier: riceve raggi, fondo e micro-rilievo come funzioni. Ogni mezzo ha il suo telaio, costruito la prima volta che serve
    function costruisci(id) {
      const m = { id, ...elaborato(id, memoria?.d.modifiche[id]) }, P = parametri(m, misure(m.corpo)), a = makeCar(m.colore, s0[0], s0[1], Math.PI, P, m), c = new RaycastVehicle({
        chassis: rapierChassis(a.b), surface: surf, relief, params: P,
        raycast: (o, d, L) => { const h = ray(o, d, L, a.b); return h && { distance: h.timeOfImpact, normal: h.normal }; }
      });
      a.danno = dannoMio(a.m.geometrie(), a.mis, a.m.body.children.filter(o => o.userData.adesivo || o.userData.retro)); a.P = P; a.len = c.w.map(w => w.len); return { A: a, C: c, corpo: { body: a.bb, wheels: a.ws.map(w => w.g) }, veicolo: { omega: [0, 0, 0, 0] } };
    }
    /** Arrivato il modello dettagliato, prende il posto di quello leggero: stesso punto, stessa corsa. */
    function rifai(id) {
      const v = pronti[id]; if (!v) return; const o = v.A.b, t = o.translation(), r = o.rotation(), l = o.linvel(), w = o.angvel(); scene.remove(v.A.G); delete pronti[id]; if (id !== tipo) { world.removeRigidBody(o); return; }
      const c = v.A.G.visible; prendi(id); world.removeRigidBody(o); A.b.setTranslation(t, true); A.b.setRotation(r, true); A.b.setLinvel(l, true); A.b.setAngvel(w, true); A.G.position.copy(v.A.G.position); A.G.quaternion.copy(v.A.G.quaternion); A.G.visible = c;
    }
    function prendi(id) { const cz = MEZZI[id].corpo; if (leggere.has(cz)) dettaglia(cz).then(() => rifai(id), () => {}); for (const k in pronti) if (k !== id) { pronti[k].A.G.visible = false; pronti[k].A.b.setEnabled(false); }
      if (mobile) { const vecchi = Object.keys(pronti).filter(k => k !== id); while (vecchi.length > 1) { const k = vecchi.shift(), v = pronti[k]; scene.remove(v.A.G); world.removeRigidBody(v.A.b); v.A.G.traverse(o => { if (o.isMesh) { o.geometry?.dispose?.(); [o.material].flat().forEach(m => m?.dispose?.()); } }); delete pronti[k]; } }
      const p = pronti[id] ||= costruisci(id); ({ A, C, corpo, veicolo } = p); tipo = id; A.G.visible = true; A.b.setEnabled(true); }
    prendi(MEZZI[scelte.auto]?.classe === 'auto' ? scelte.auto : 'utilitaria');
    const tocchi = [], qInv = new THREE.Quaternion(); let zoroE = null, filtro = 1, spinge = 0, scatto = null, scattato = false; const RETRO = 14;      // m/s: retromarcia svelta ma governabile (50 km/h)
    let mira = 0, frena = 0, steer = 0, gas = 0, brake = 0, still = 0, len0 = [...A.len];
    let p0 = V(), q0 = new THREE.Quaternion(), p1 = V(), q1 = new THREE.Quaternion();
    let yaw = Math.PI, kick = 0, flip = 0; const lv = { x: 0, z: 0 }, colpo = { x: 0, z: 0, t: 0 };
    const S = { v: 0, rpm: 900, gas: 0, slip: 0, surf: city.surface(...s0), air: false, gear: 1 };
    const read = () => {
      const t = A.b.translation(), r = A.b.rotation(); p1.set(t.x, t.y, t.z); q1.set(r.x, r.y, r.z, r.w);
      // rete anti-sprofondamento: ad alte velocità (es. giuntura Bagnaia) l'auto non può mai passare sotto il terreno
      const gh = H(t.x, t.z);
      if (t.y < gh - .15 && !city.carta?.scavo?.dentro(t.x, t.z) && !inGalleria(t.x, t.z, t.y)) {
        const ny = gh + .58; p1.y = ny; A.b.setTranslation({ x: t.x, y: ny, z: t.z }, true);
        const lv0 = A.b.linvel(); if (lv0.y < 0) A.b.setLinvel({ x: lv0.x, y: 0, z: lv0.z }, true);
      }
    };
    read(); p0.copy(p1); q0.copy(q1);
    return {
      get A() { return A; }, S, get sim() { return C; }, pos: p1, fov: 56, get veicolo() { return veicolo; }, get corpo() { return corpo; }, get danno() { return A.danno; }, get tipo() { return tipo; }, get mis() { return A.mis; },
      /** Cambia mezzo restando dov'è (o dove lo si mette subito dopo). */
      monta(id) { if (id === tipo) return; const h = yaw, p = p1.clone(); prendi(id); this.place(V(p.x, p.y - .57 + .06, p.z), h); },
      rifai(id) { rifai(id); },
      get heading() { return yaw; },
      get sveglia() { return still < 1; },
      place(pos, heading) {
        A.b.setTranslation({ x: pos.x, y: pos.y + .62, z: pos.z }, true);
        A.b.setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) }, true);
        A.b.setLinvel({ x: 0, y: 0, z: 0 }, true);
        A.b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        camera.taglia(); yaw = heading; still = 0; steer = gas = brake = 0; C.reset(); read(); p0.copy(p1); q0.copy(q1); lv.x = lv.z = colpo.x = colpo.z = colpo.t = 0;
      },
      reset() {
        const [t, n] = base('auto');
        this.place(t, Math.atan2(n.x - t.x, n.z - t.z));
      },
      begin() { p0.copy(p1); q0.copy(q1); len0 = C.w.map(w => w.len); },
      /** un sotto-passo di fisica; primo = una volta per tick da 60 Hz (effetti, ingressi) */
      step(I, on, dt, primo) {
        if (!on) { // auto lasciata in strada: freno tirato, e quando è ferma non consuma più nulla
          if (A.b.isSleeping()) return;
          still = Math.abs(C.v) < .03 ? still + dt : 0;
          if (still > 1) { A.b.sleep(); return; }
        } else still = 0;
        if (on && zoro?.st.attivo && zoroIn === 'auto') { // guida Zoro: la fisica tiene ruote e sospensioni, traiettoria e velocità le decide zoro.js
          if (I.brk || I.act || !MEZZI[tipo].assistita) spegniZoro('Guidi tu');
          else { if (primo) { zoroE = zoro.passo(DT, p1, I.x, guida, C.P.passo); adas.passo({ x: p1.x, y: p1.y - .57, z: p1.z, yaw, v: C.v, hw: A.mis.W / 2, hl: A.mis.L / 2, gas: 1, freno: 0, mano: 0, sterzo: 1 }); if (zoroE.fine) { spegniZoro('Arrivo: guidi tu'); } }
            steer = zoroE.sterzo; C.step(dt, { throttle: .25, brake: 0, handbrake: 0, steer }); const l = A.b.linvel(), w = A.b.angvel(), f = V(0, 0, 1).applyQuaternion(q1), su = C.w.filter(k => k.on), n = su[0]?.n, sale = n && n.y > .5 ? -(n.x * zoroE.vx + n.z * zoroE.vz) / n.y : l.y;
            // quota e assetto vengono dalla strada percorsa (ponti e sottopassi compresi): il suolo fisico, che si costruisce man mano, a questa velocità può non esserci ancora
            const ny = zoroE.yaw; A.b.setTranslation({ x: p1.x, y: zoroE.y + .57, z: p1.z }, true); { const q = ZQ.setFromEuler(ZE.set(-zoroE.sale, ny, zoroE.pende, 'YXZ')); A.b.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true); }
            A.b.setLinvel({ x: zoroE.vx, y: 0, z: zoroE.vz }, true); A.b.setAngvel({ x: 0, y: 0, z: 0 }, true); lv.x = zoroE.vx; lv.z = zoroE.vz;
            if (primo) { const rw = C.w[2]; S.surf = city.surface(rw.point.x, rw.point.z, rw.on ? rw.point.y : undefined); S.v = zoroE.v; S.rpm = C.rpm; S.gas = .8; const der = cl((Math.abs(zoroE.deriva) - .07) / .4, 0, 1); S.slip = 0; S.air = C.air > 3; S.gear = 'Z'; S.pend = Math.asin(cl(f.y, -1, 1)); { const el = MEZZI[tipo].elettrica; if (el) energia.passo(DT, tipo, zoroE.v, { m: C.P.mass, cx: .5 * C.P.rho * C.P.Cd * C.P.A, kW: el.kW, pend: S.pend, aria: false, tira: true }); } A.m.tail.emissiveIntensity = .8 + day.dark * .4; C.w.forEach((w, i) => { const k = i > 1 ? der : der * .45; if (!w.on || !w.surf || k < .02) { skid.add('a' + i, p1, f, 0); return; } S.slip = Math.max(S.slip, gomme.ruota('a' + i, { p: V(w.point.x, w.point.y, w.point.z), muso: f, v: zoroE.v, vx: zoroE.vx, vz: zoroE.vz, k, fondo: w.surf.fondo, wet: w.surf.wet, largo: .19, dt: DT, gira: i > 1 && der > .3 }) || 0); }); } return; }
        }
        if (solida && primo) rimaterializza();
        // curva ad angolo retto: freno a mano e sterzo insieme. In un decimo di secondo muso e velocità girano di novanta gradi, o si allineano alla via che si apre da quel lato
        if (on && MEZZI[tipo].scatta) { const vuole = I.act && Math.abs(I.x) > .3; if (primo && vuole && !scatto && !scattato && C.v > 5 && C.air < 3) { const l = Math.sign(I.x); let a = -l * Math.PI / 2; const x = p1.x + Math.sin(yaw) * 3 - Math.cos(yaw) * l * 7, z = p1.z + Math.cos(yaw) * 3 + Math.sin(yaw) * l * 7, n = city.nearRoad(x, z, r => r.car); if (n && n.d < n.r.w / 2 + 2) for (const q of [n.a, n.a + Math.PI]) { const e = wrap(q - yaw - a); if (Math.abs(e) < .6) a += e; } scatto = { resta: a, tot: a, v: C.v }; scattato = true; snd.hit(900, .35, .12, 1.4, 'bandpass'); } if (!I.act) scattato = false;
          if (scatto) { const d = Math.abs(scatto.resta) < 1e-3 ? 0 : Math.sign(scatto.tot) * Math.min(Math.abs(scatto.resta), Math.abs(scatto.tot) * dt / .13); scatto.resta -= d; const q = ZQ.setFromAxisAngle(V(0, 1, 0), d).multiply(q1), f = V(0, 0, 1).applyQuaternion(q), l = A.b.linvel(), h = Math.hypot(f.x, f.z) || 1; A.b.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true); A.b.setAngvel({ x: 0, y: 0, z: 0 }, true); lv.x = f.x / h * scatto.v; lv.z = f.z / h * scatto.v; A.b.setLinvel({ x: lv.x, y: l.y, z: lv.z }, true); if (!scatto.resta || Math.abs(scatto.resta) < 1e-3) scatto = null; return; } if (scattato) I = { ...I, act: 0, x: 0 }; }
        const v = C.v, av = Math.abs(v), man = !C.auto;
        if (primo && on && assiste(tipo)) { const a_ = adas.passo({ x: p1.x, y: p1.y - .57, z: p1.z, yaw, v, hw: A.mis.W / 2, hl: A.mis.L / 2, gas: I.gas, freno: I.brk, mano: I.act, sterzo: I.x, giro: A.b.angvel().y, passo: C.P.passo, forte: MEZZI[tipo].assistita ? 1 : .5, guida: partita?.corso && !partita.corso.esito ? null : guida, meta: nav?.st.R ? { x: nav.st.tx, z: nav.st.tz } : null }), q = (1 + .6 * (C.P.guida || 0)) * (1 - C.dietro()); mira = (Math.abs(I.x) > .05 ? 0 : a_.mira / q) + a_.muro / q; filtro = a_.filtro; frena = Math.min(1, a_.frena / (C.P.freni > 1 ? 20 : 9.5)); spinge = a_.va ? a_.gas : 0; if (a_.suona) { a_.suona = false; avvisa(); } }      // la Saetta tiene la corsia a volante fermo; chi sterza comanda
        else if (primo && on) { filtro = 1; spinge = 0; const e = agevola(p1, yaw, v, A.b.angvel().y, A.mis.W / 2, A.mis.L / 2, false, I), Ld = cl(e.d + 2, 7, 34); mira = e.x ? -Math.atan(2 * 2.4 * e.x / (Ld * Ld)) * 1.4 : e.dritto * 2.4 / Math.max(6, v); frena = v > 6 ? Math.min(1, e.frena / 9) : 0; }
        const lim = C.steerLimit(); steer = damp(steer, cl(-I.x * filtro * lim * (1 - .22 * cl((av - 14) / 20, 0, 1)) + (on ? cl(mira * (1 + .6 * (C.P.guida || 0)), -lim * .7, lim * .7) : 0), -lim, lim), (Math.abs(I.x) > .05 ? 5 : 8) * (MEZZI[tipo].rigida ? 2.6 : 1 + .25 * (C.P.guida || 0)), dt);     // in velocità il volante è meno nervoso
        let g = 0, b = 0;
        if (man) { g = I.gas; b = I.brk ? 1 : 0; }
        else {
          if (I.gas) { if (v < -.6) b = 1; else { g = I.gas; if (C.gear < 1) C.shiftTo(1); } }
          if (I.brk) { if (v > 1) b = 1; else { if (C.gear > 0) C.shiftTo(-1); const E = C.P.gears.length < 2; g = (E ? Math.min(.9, 5.5 / MEZZI[tipo].elettrica.a) : .95) * cl((RETRO + v) / 2, 0, 1); } }
        }
        // elettriche: un pedale solo. Lasciando il gas il motore frena, ricarica e alla fine tiene ferma l'auto
        const el_ = MEZZI[tipo].elettrica; if (on && el_ && !I.gas && !I.brk && !I.act && !spinge && v > .05) b = Math.max(b, Math.min(1, PEDALE / (C.P.freni > 1 ? 20 : 9.5)) * cl(.45 + v / 6, 0, 1));
        if (on && spinge > 0 && !I.gas && !I.brk && v > -.5) { g = spinge; if (!man && C.gear < 1) C.shiftTo(1); }
        if (on && spinge < 0 && !I.gas && !I.brk) { if (C.gear > 0) C.shiftTo(-1); b = 0; g = .5 * cl((1.8 + v) / 1, 0, 1); }
        if (on && frena && !I.act) { b = Math.max(b, frena); g = 0; }
        if (!I.gas && !I.brk && !spinge && av < .5) b = .5;                    // tenuta in salita
        gas = damp(gas, g, g > gas ? C.P.guida ? 18 : C.gear < 0 ? 12 : 7 : 14, dt); brake = damp(brake, b, b > brake ? C.P.freni > 1 ? 32 : 16 : 22, dt);
        const D = A.danno; C.step(dt, on ? { throttle: gas * D.spinta, brake, handbrake: I.act, steer: steer + D.tira * .035 * Math.min(1, av / 8) } : { throttle: 0, brake: 1, handbrake: 1, steer: 0 });
        if (on && C.P.stabile && C.air < 3) { // assetto da corsa: non si ribalta e, di traverso, non va in testacoda
          const X = V(1, 0, 0).applyQuaternion(q1), F = V(0, 0, 1).applyQuaternion(q1), w = A.b.angvel(), I0 = C.P.inertia, wz = w.x * F.x + w.y * F.y + w.z * F.z, n = C.w.find(k => k.on)?.n || { x: 0, y: 1, z: 0 }, rollio = X.x * n.x + X.y * n.y + X.z * n.z, be = Math.atan2(C.vlat, Math.max(2, av)), eb = be - cl(be, -.62, .62), td = (-rollio * 60 - wz * 9) * I0.z * dt, pieno = C.P.guida && !I.act && C.deriva < .15, giro = cl(v * Math.tan(steer) * (1 - C.dietro()) / C.P.passo, -13 / Math.max(3, av), 13 / Math.max(3, av)), ty = pieno ? (be * 16 - (w.y - giro) * 9) * I0.y * dt : (eb * 26 - (eb ? w.y * 5 : 0) - (C.deriva > .1 ? 0 : (w.y - v * Math.tan(steer) / C.P.passo * .55) * 1.2)) * I0.y * dt;
          A.b.applyTorqueImpulse({ x: F.x * td, y: F.y * td + (av > 3 ? ty : 0), z: F.z * td }, true);
        }
        if (!primo) return;
        const f = V(0, 0, 1).applyQuaternion(q1); S.pend = C.air < 3 ? Math.asin(cl(f.y, -1, 1)) : 0;
        if (on && C.air < 3) { const k = inPiu(S.pend, v) * A.b.mass() * DT; A.b.applyImpulse({ x: f.x * k, y: f.y * k, z: f.z * k }, true); }      // la salita pesa
        let strisce = 0; C.w.forEach((w, i) => {
          if (!w.on || !on || !w.surf) { skid.add('a' + i, p1, f, 0); return; }
          const u = w.surf, gira = Math.abs(w.kappa) > .16 && Math.abs(w.omega) * C.P.R > av + .6, abs = brake > .8 && av > 7 && w.sat > .75 ? .2 : 0, l = A.b.linvel();
          const k = Math.max(abs, av > 1.2 || gira ? cl((w.sat - 1.15) / 2.3, 0, 1) * (gira ? 1 : Math.min(1, av / 4)) : 0);
          strisce = Math.max(strisce, gomme.ruota('a' + i, { p: V(w.point.x, w.point.y, w.point.z), muso: f, v: Math.hypot(l.x, l.z), vx: l.x, vz: l.z, k, fondo: u.fondo, wet: u.wet, largo: .19, dt: DT, gira }));
        });
        if (V(0, 1, 0).applyQuaternion(q1).y < .25 && av < 1) { flip += DT; if (flip > 1.5) { flip = 0; respawnVicino('auto'); } } else flip = 0;
        const rw = C.w[2]; S.surf = city.surface(rw.point.x, rw.point.z, rw.on ? rw.point.y : undefined);
        if (on && el_) energia.passo(DT, tipo, v, { m: C.P.mass, cx: .5 * C.P.rho * C.P.Cd * C.P.A, kW: el_.kW, pend: S.pend, aria: C.air > 3, tira: gas > .02 });
        S.v = v; S.rpm = C.rpm; S.gas = gas; S.slip = C.air < 4 ? on ? strisce : C.slip : 0; S.air = C.air > 3; S.gear = C.gear < 0 ? 'R' : C.P.gears.length < 2 ? 'D' : C.gear;
        A.m.tail.emissiveIntensity = (on && brake > .1 ? 2.5 : .08) + day.dark * 1.05;
      },
      after: read,
      /** Dopo ogni sotto-passo: uno scarto di velocità che gomme e freni non possono dare è un urto. Si somma per un decimo di secondo e poi la lamiera cede, nel punto del contatto. */
      urtata(h) {
        if (zoro?.st.attivo) return;
        const l = A.b.linvel(), dx = l.x - lv.x, dz = l.z - lv.z, k = Math.hypot(dx, dz); lv.x = l.x; lv.z = l.z; if (!colpo.t && k < .35 + 22 * h) return; colpo.x += dx; colpo.z += dz;
        if (k > .35) { colpo.t = .10; let n = 0; world.contactPairsWith(A.c, o => world.contactPair(A.c, o, m => { for (let i = 0; i < m.numSolverContacts(); i++) { const q = m.solverContactPoint(i); if (q && Math.abs(m.normal().y) < .7) { n++; if (tocchi.length < 48) tocchi.push([V(q.x, q.y, q.z).sub(p1).applyQuaternion(qInv.copy(q1).invert()), Math.max(1e-3, m.contactImpulse?.(i) || 0)]); } } })); return; } if ((colpo.t -= h) > 0) return;
        const dv = Math.hypot(colpo.x, colpo.z), d = V(colpo.x, 0, colpo.z).normalize(), Qi = q1.clone().invert(); colpo.t = colpo.x = colpo.z = 0; if (dv < 1.6 || tick < 150) { tocchi.length = 0; return; } d.applyQuaternion(Qi); d.y = 0; d.normalize();
        // solo i contatti sulla faccia da cui arriva la spinta, pesati con la forza che hanno trasmesso; la loro larghezza dice se era un palo o un muro
        let pp = null, largo = .35; { let w = 0, sm = 0, sM = 0, a = 1e9, b = -1e9; const P_ = V(); for (const [t, f] of tocchi) { if (t.x * d.x + t.z * d.z > -.15) continue; w += f; P_.addScaledVector(t, f); const u = t.x * d.z - t.z * d.x; a = Math.min(a, u); b = Math.max(b, u); } if (w) { pp = P_.divideScalar(w); largo = cl((b - a) / 2, .1, .95); } tocchi.length = 0; } if (!pp) return;      // nessun contatto su quella faccia: è il rimbalzo dopo l'urto, non un secondo colpo
        const q = A.danno.colpo(pp, d, dv, largo); if (q > .05) note(A.danno.totale > .7 ? 'Auto molto danneggiata: si ripara nel garage' + (touch ? '' : ' (B due volte)') : 'Carrozzeria ammaccata');
      },
      /** Zoro: niente contatti con le altre lamiere, restano le ruote a terra */
      fantasma(si) { for (let i = 0; i < A.b.numColliders(); i++) A.b.collider(i).setSensor(si); lv.x = lv.z = colpo.x = colpo.z = colpo.t = 0; const l = A.b.linvel(); lv.x = l.x; lv.z = l.z; },
      hit(f) { kick = Math.min(1, kick + f / 90000); },
      draw(al, dt, on) {
        if (!sim.attiva) al = 1;
        const p = p0.clone().lerp(p1, al), q = q0.clone().slerp(q1, al);
        A.G.position.copy(p); A.G.quaternion.copy(q);
        // beccheggio e rollio sono quelli del corpo rigido; le ruote seguono la corsa delle sospensioni
        const virt = !sim.attiva && on;
        C.w.forEach((w, i) => { A.len[i] = len0[i] + (w.len - len0[i]) * al; const om = virt ? sim.virtuale / C.P.R : w.omega; veicolo.omega[i] = om; A.rot[i] = (A.rot[i] + om * dt) % 6.28319; });
        placeWheels(A, steer, zoro?.st.attivo && zoroE ? zoroE.dietro : C.w[2].steer);
        { // ombra di contatto: quota, inclinazione, ampiezza e opacità dalla compressione delle quattro sospensioni
          const y = A.len.map(l => C.P.hardY - l - C.P.R), my = (y[0] + y[1] + y[2] + y[3]) / 4, volo = S.air ? Math.max(0, p.y - H(p.x, p.z) - .57) : 0, h = -my - .57 + volo;
          A.blob.visible = true; A.blob.position.y = my - volo + .025;
          A.blob.rotation.set(-Math.atan2((y[0] + y[1] - y[2] - y[3]) / 2, C.P.passo || 2.36), 0, Math.atan2((y[1] + y[3] - y[0] - y[2]) / 2, 1.4));
          const k = cl(1 + h * 1.6, .92, 2); A.blob.scale.set(k, 1, k); A.blob.material.opacity = cl(1 - h * 2.4, 0, 1);
        }
        if (!on) return p;
        const f = V(0, 0, 1).applyQuaternion(q), sp = Math.abs(S.v);
        yaw = Math.atan2(f.x, f.z);
        kick = damp(kick, 0, 6, dt); if (A.danno.muso > .45 && Math.random() < dt * 14 * A.danno.muso) dust.emit(p.clone().addScaledVector(f, A.mis.L * .36).add(V(0, .45, 0)), V(f.x * S.v * .5 + (Math.random() - .5) * .4, .9 + Math.random() * .6, f.z * S.v * .5 + (Math.random() - .5) * .4), 'fumo', 1, V());
        const vib = SW() * Math.max(0, kick - .15) * .14;
        vicinoA(.12);
        camera.esterna({
          id: 'auto', base: p, alto: (A.mis.alzo || Math.max(1.05, A.mis.H - .5)) - (zoro?.st.attivo ? follia * .38 : 0), verso: yaw, svolta: steer * .22 * Math.min(1, sp / 5), rapido: 1.6 + Math.min(3.2, sp * .35), giro: look.x, el: .25 - follia * .06 + look.y * .8, lungo: ((A.mis.lungo || Math.max(4.4, A.mis.L * 1.22)) + Math.min(70, sp) * .035 - follia * .8) * (ampia ? 1.45 : 1), corto: Math.max(2.3, A.mis.L * .62), avanti: 5,
          indietro: S.v < -1.5, segue: 22 + follia * 30, r: .28, ex: A.b, dt, scossa: { x: Math.sin(time.value * 47) * vib, y: Math.sin(time.value * 61) * vib }, interno: p.clone().addScaledVector(f, A.mis.L > 6 ? 3.7 : A.mis.uno ? .55 : .95).add(V(0, Math.max(.70, A.mis.H * .56 - .05), 0))
        });
        this.fov = 69 + Math.min(4, sp * .08);
        return p;
      }
    };
  })();

  if (city.soste) city.soste.miei = () => [auto.pos];
  const parked = city.carta ? [] : [[73.6, -30, 0], [73.6, -17, 0], [-73.4, 24, Math.PI], [W(15, -12)[0] - 1, W(15, -12)[1] + 2, .2], [30, 73.4, 1.57]]
    .map((p, i) => makeCar([0x8f9aa0, 0x2f4a63, 0xd9d4c6, 0x4c5a45, 0x1d1f22][i], ...p));

  // ---------- 4. E-BIKE
  const telaioBici = (id, chi) => { const e = MEZZI[id].pedala && id !== 'bmx' ? biciModel(gBici, chi) : spinta(id, chi); if (id === 'muscolare') e.G.traverse(q => { if (q.isMesh && !q.isSkinnedMesh && q.material.map) { q.material = q.material.clone(); q.material.color.set(0x5f9fe0); } }); return e; };
  const vicinoA = n => { if (cam.near !== n) { cam.near = n; cam.updateProjectionMatrix(); } };
  const bici = (() => {
    const w = walker(.27, 1.0, 95, 40), M = { mats: [] };
    let E, terra, tipo = 'ebike', T = MEZZI.ebike, pronti = {}, Y = 0, oY = 0, oPit = 0;
    function monta(id) {
      const c = !!E?.G.visible; if (E) E.G.visible = false;
      if (!pronti[id]) { const ciclista = io({ tinte: { sotto: 0x23272e } }); ciclista.setLod(mobile ? 1 : 0); const e = telaioBici(id, ciclista); vernicia(e.G, vernici[id]); const o = e.ombra = ombraDueRuote(.45, 2.1 * MEZZI[id].lati[1], .8); e.G.add(o); scene.add(e.G); pronti[id] = { E: e, terra: creaAppoggio({ quota, ruote: e.ruote }) }; }
      ({ E, terra } = pronti[id]); tipo = id; T = elaborato(id, memoria?.d.modifiche[id]); E.G.visible = c; M.mats = E.mats;
    }
    const vesti = () => { const c = E.G.visible; for (const k in pronti) scene.remove(pronti[k].E.G); pronti = {}; monta(tipo); E.G.visible = c; };
    monta(MEZZI[scelte.bici]?.classe === 'bici' ? scelte.bici : 'ebike'); 
    let visibile = false;
    const s = W(0, 30), p = V(s[0], H(...s), s[1]), o = p.clone();
    let lx = 0;
    let yaw = Math.PI, oy = yaw, v = 0, vy = 0, air = false, st = 0, lean = 0, pit = 0, sus = 0, sv = 0, batt = 1, wr = 0, at = 0, ped = 0, jp = 0, ey = p.y, suolo = p.y, oSuolo = p.y, pSuolo = 0, sh = 0, gasA = 0, susV = 0, sterzoV = 0, pitV = 0; const cad = giuDaSella(6.8, () => E.persona, () => w.c, () => tipo === 'skate' || tipo === 'pattini' ? 'tavola' : tipo === 'monopattino' ? 'pedana' : 'cavallo');
    const S = { v: 0, surf: city.surface(...s), motor: 0, air: false };
    return {
      S, pos: p, fov: 78, w, M, ricarica() { batt = 1; }, get E() { return E; }, get tipo() { return tipo; }, monta(id) { monta(id); if (visibile) this.show(true); }, vesti,
      get heading() { return yaw; },
      show(k) { visibile = k; E.G.visible = k; camera.taglia(); },
      place(pos, heading) {
        p.copy(pos); o.copy(pos); yaw = oy = heading; v = vy = lean = 0; cad.chiudi();
        const P = terra.calcola(p, yaw, 0); pit = oPit = P.pit; p.y = o.y = Y = oY = ey = suolo = oSuolo = P.y; pSuolo = P.pit; w.put(p);
      },
      reset() {
        const [t, n] = base('bici');
        this.place(t, Math.atan2(n.x - t.x, n.z - t.z));
      },
      get velocita() { return v; }, set velocita(k) { v = k; }, get terra() { return cad.attiva; }, get cad() { return cad; },
      botta(dv) { partita?.urto(); cad.prova(dv, v, lean, yaw); v = Math.max(0, v - dv); sh = Math.min(1, sh + dv * .12); },
      step(I) {
        o.copy(p); oy = yaw; if (cad.attiva) { I = idle; v = cad.passo(DT, v, city.surface(p.x, p.z, p.y).wet); } const A_ = aiuta(tipo, T, p, yaw, v, st, I); I = A_.I;
        const f = V(Math.sin(yaw), 0, Math.cos(yaw)), u = S.surf = city.surface(p.x, p.z, p.y);
        oY = Y; oPit = pit;
        // quota e inclinazione nel punto d'arrivo del passo: in salita non si resta indietro
        let P = terra.calcola(V(p.x + f.x * v * DT, p.y, p.z + f.z * v * DT), yaw, pit);
        pit = damp(pit, air ? cl(vy / Math.max(4, v), -.5, .5) : P.pit, air ? 2.5 : 24, DT);
        let F = 0;
        const [spinta_, assist] = tira(T, v, I.run, batt, bottega?.gambe ?? 1);
        if (!air) {
          if (I.gas) {
            F = I.gas * spinta_;
            batt = Math.max(0, batt - DT * .00055 * assist * (1 + Math.max(0, pit) * 6));
          }
          F = suPerLaVia('bici', F, P.pit, v); S.pend = P.pit;
          if (I.brk) { if (v > .4) F -= T.freno * u.grip; else F = v > -1.2 ? -1.5 : 0; }
          F -= (.07 * (T.scorre || 1) + u.drag * .55 + (T.ruvido || 0) * u.rough * .5) * Math.sign(v) + T.cx * (T.spingi && I.run && !I.gas ? .65 : 1) * v * Math.abs(v);   // Shift senza spingere: ci si accuccia
          if (!I.gas && !I.brk && Math.abs(v) < .5 && F < .05) F = -v * 4;
        }
        if (A_.frena && !air && v > 0) F -= Math.min(A_.frena * Math.min(1, u.grip), v / DT);
        v += F * DT; if (v < 0 && !I.brk) v = 0; S.motor = I.gas * assist; S.gas = I.gas;
        const gl = Math.max(1.2, u.grip * 8.2 * (T.presa || 1)), mx = Math.min(2.4, gl / Math.max(2.2, Math.abs(v))) * T.sterzo;
        st = damp(st, -I.x * mx, air ? 1 : T.pronto || 4.6, DT);
        const yr = st * cl(Math.abs(v) / 1.5, .3, 1) * (v < -.1 ? -1 : 1) * (air ? .35 : 1) + (air ? 0 : A_.gira);
        const vr = agevola(p, yaw, v, yr, T.lati[0], T.lati[1], true, I); lx = damp(lx, air || cad.attiva ? 0 : vr.lato, 9, DT); if (vr.frena && v > 5 && !air) v -= Math.min(v - 4, vr.frena * DT);
        yaw += yr * DT; lean = damp(lean, Math.atan(v * yr / 9.81) - lx * .07, 8, DT);
        const gy = P.y;
        vy -= 9.81 * DT;
        if (I.act && T.salto && !air && !jp) { vy = T.salto; air = true; jp = 1; at = 0; snd.hit(300, .12); }
        if (!I.act) jp = 0;
        let dy;
        if (p.y + vy * DT > gy + .05 && (air || v > 2.5 || p.y - gy > .4)) { dy = vy * DT; air = true; at += DT; }
        else {
          dy = cl(gy - p.y, -.3, .3);
          if (air) { sv -= Math.min(3.4, Math.abs(vy) * .5); snd.hit(140, Math.min(.8, Math.abs(vy) * .13), .2, .7, 'lowpass'); if (at > .75 && !partita?.corso) note('Salto di ' + at.toFixed(1) + ' s'); partita?.salto(at); for (let i = 0; i < 5 && Math.abs(vy) > 2; i++) dust.emit(p, V((Math.random() - .5) * 2, .6, (Math.random() - .5) * 2), u.wet ? 'acqua' : 'polvere'); }
          const n = dy / DT; vy = damp(vy, cl(n, -6, 5.5), 16, DT);
          if (Math.abs(dy) > .06) { sv += dy * 9; snd.hit(190, Math.min(.4, Math.abs(dy) * 2), .09, 1, 'lowpass'); }
          air = false; at = 0;
        }
        {
          const h = ray({ x: p.x, y: p.y + .85, z: p.z }, { x: f.x, y: 0, z: f.z }, 2, w.b);
          if (h && h.normal.y < .5 && -(h.normal.x * f.x + h.normal.z * f.z) > .72 && (!h.collider.parent().isDynamic() || h.collider.parent().mass() > 40) && v > 0) {
            const l = Math.max(0, (h.timeOfImpact - T.lati[1] - .12) * 10);
            if (v > l) { if (v - l > 2) snd.hit(420, Math.min(.8, v * .08), .15); if (v - l > 2.5) partita?.urto(); sh = Math.min(1, (v - l) * .12); cad.prova(v - l, v, lean, yaw); v = l; }
          }
        }
        const m = w.move(p, { x: (f.x * v - f.z * lx) * DT, y: dy, z: (f.z * v + f.x * lx) * DT }), lungo = Math.hypot(m.x, m.z) / DT; let got = (m.x * f.x + m.z * f.z) / DT;
        if (v > 1 && got < v * .97 && lungo > v * .42) { const giro = wrap(Math.atan2(m.x, m.z) - yaw); if (Math.abs(giro) < 1.1) { yaw += giro * Math.min(1, DT * 9); st *= .9; v = Math.max(lungo, v * (1 - DT * 1.6)); got = v; } }
        if (v > 1 && got < v * .75) { const l = v - got; sh = Math.min(1, l * .12); if (l > 2) snd.hit(420, Math.min(.8, l * .09), .15); v = Math.max(0, got * .8); P = terra.calcola(p, yaw, pit); }
        if (!air && Math.abs(P.y - p.y) < .3) p.y = P.y;
        Y = p.y + terra.alza(P, p.y, pit); oSuolo = suolo; suolo = P.y; pSuolo = P.pit;
        const rg = u.rough * Math.min(1, Math.abs(v) / 6) * (air ? 0 : 1);
        sv += (Math.random() - .5) * rg * 2.1; sv += (-sus * 210 - sv * 15) * DT; sus = cl(sus + sv * DT, -.11, .05); ey = damp(ey, p.y, 22, DT);
        if (Math.abs(v) > 1.5 && !air) gomme.ruota('bici', { p: V(p.x - f.x * .5, p.y, p.z - f.z * .5), muso: f, v: Math.abs(v), vx: f.x * v, vz: f.z * v, k: I.brk && v > 4 ? .5 * ss(4, 9, v) : 0, fondo: u.k, wet: u.wet ? 1 : 0, largo: .045, dt: DT }); else skid.add('bici', p, f, 0);
        wr += v / E.ruote.RA * DT;
        
        ped += DT * (T.pedala ? I.gas ? Math.min(8.5, 2 + v * .9) : 0 : I.gas && !air ? 4.2 + Math.min(1.6, v * .2) : 0); gasA = I.gas;
        S.v = v; S.air = air; S.batt = T.batteria ? batt : null;
      },
      draw(al, dt, on) {
        const q = o.clone().lerp(p, al);
        if (!on) { if (cad.attiva) cad.chiudi(); return q; }
        const y = oy + wrap(yaw - oy) * al, k = SW(), f = V(Math.sin(y), 0, Math.cos(y)), le = pieghe.bici = piegaBici(lean, dt), pi = oPit + (pit - oPit) * al;
        sh = damp(sh, 0, 5, dt); susV = damp(susV, sus, 11, dt); pitV = damp(pitV, pi, 8, dt);
        E.G.visible = visibile; {
          const sp = Math.abs(v), sz = sterzoV = damp(sterzoV, cl(st * .55 / Math.max(1, sp * .32), -.6, .6), 8, dt);
          E.G.position.set(q.x, oY + (Y - oY) * al + .012 * Math.abs(Math.sin(le)), q.z); E.G.rotation.set(-pi, y, -le, 'YXZ'); cad.scena(E.G, pi, y, le, dt); E.ombra.userData.stendi(E.G, y, pSuolo, oSuolo + (suolo - oSuolo) * al); E.rider.visible = cad.guida;
          E.steer.rotation.y = sz; E.wFront.rotation.x = E.wRear.rotation.x = wr; if (E.crank) E.crank.rotation.x = ped; if (cad.guida) E.posa(ped, sz, { v, gas: gasA, aria: air, t: time.value });
          camera.esterna({
            id: 'bici', base: V(q.x, q.y + 1, q.z), alto: .35, verso: y, svolta: st * .1, rapido: 2.4 + Math.min(3, sp * .4), giro: look.x, el: .20 + look.y * .75, lungo: (2.8 + sp * .05) * (ampia ? 1.6 : 1), corto: 1.15, avanti: 4.5,
            indietro: v < -.8, segue: 20, segueY: air ? 7 : 5, r: .22, ex: w.b, dt, scossa: { x: 0, y: -Math.max(0, sh - .2) * .07 }, interno: V(q.x, q.y + 1.66, q.z).addScaledVector(f, .25)
          });
          E.G.visible = visibile && camera.dentro < .5;
          this.fov = 68 + Math.min(3, sp * .2);
          return q;
        }
      }
    };
  })();

  // ---------- 5. GATTO (DASHCAM SUL DORSO)
  { const g = city.guardrail = creaGuardrail({ city, world, RAPIER, H }); scene.add(g.root); }
  // Gruppi statici: le matrici si calcolano una volta sola
  for (const g of [city.root, verde, addobbi, urbanGroup]) { g.updateMatrixWorld(true); g.updateMatrixWorld = () => {}; }
  const micio = await loadCat(mobile), contatto = creaContatto(scene, city.quota || H, quota, mobile, micio);
  const gatto = (() => {
    const w = walker(.105, .23, 5, 4), C = micio;
    scene.add(C.G); C.G.visible = false;
    const s = W(1, 17), p = V(s[0], H(...s), s[1]), o = p.clone();
    let yaw = Math.PI, oy = yaw, v = 0, vy = 0, air = false, ph = 0, yr = 0, ey = p.y, pit = 0, J = null, aim = null, come = '', muro = null, sotto = null, tk = 0, jp = 0, fst = 0, room = 1, slancio = false, nitido = null, pitN = 0;
    const S = { v: 0, surf: city.surface(...s), air: false };
    const suTetto = () => p.y - H(p.x, p.z) > 2.6;
    /** Muro di un edificio davanti al muso: il percorso per salirci, gronda compresa (parete, sotto la gronda, bordo, tetto). Solo corpi fissi, mai veicoli. */
    function parete(lungo) {
      const f = V(Math.sin(yaw), 0, Math.cos(yaw)), h = ray({ x: p.x, y: p.y + .27, z: p.z }, f, lungo, w.b), corpo = h?.collider.parent();
      if (!h || Math.abs(h.normal.y) > .3 || (corpo && !corpo.isFixed())) return null;
      const d = V(-h.normal.x, 0, -h.normal.z).normalize(), c = p.clone().addScaledVector(f, h.timeOfImpact); if (d.dot(f) < .35) return null;
      let cima = null, q = null; for (const k of [.45, .8, 1.3]) { q = c.clone().addScaledVector(d, k); const a = down(q.x, p.y + 48, q.z, 48.2, w.b); if (a && a.n.y > .5 && a.y - p.y > 2.1) { cima = a; q.y = a.y; break; } }
      if (!cima) return null;
      let sporge = 0, bordo = cima.y; for (let k = .1; k < 1.7; k += .1) { const a = down(c.x - d.x * k, cima.y + 3, c.z - d.z * k, 4.5, w.b); if (!a) break; sporge = k; bordo = a.y; }
      const a = c.clone().addScaledVector(d, -.03), b = a.clone(), via = [p.clone(), a, b]; a.y = p.y + .15; b.y = bordo - (sporge ? .32 : 0);
      if (sporge) { const e = c.clone().addScaledVector(d, -sporge - .06), g = e.clone(); e.y = bordo - .28; g.y = bordo + .06; via.push(e, g); } via.push(q);
      const L = [0]; for (let i = 1; i < via.length; i++) L.push(L[i - 1] + via[i].distanceTo(via[i - 1])); return { via, L, verso: Math.atan2(d.x, d.z) };
    }
    /** parabola vera da a a b: h è la freccia, il tempo lo decide la gravità */
    const parabola = (a, b) => { const g = b.y - a.y, L = Math.hypot(b.x - a.x, b.z - a.z), h = Math.max(.22 + L * .09, Math.abs(g) / 4 + .16 + L * .05); return { a: a.clone(), b: b.clone(), t: 0, T: Math.sqrt(8 * h / 9.81), h }; };
    const libera_ = j => { const u = j.a.clone(), n = V(); for (let i = 1; i <= 7; i++) { const t = i / 8; n.lerpVectors(j.a, j.b, t); n.y = j.a.y + (j.b.y - j.a.y) * t + j.h * 4 * t * (1 - t) + .16; if (i === 1) u.y += .2; const d = n.clone().sub(u), l = d.length(); if (ray(u, d.divideScalar(l), l, w.b)) return false; u.copy(n); } return true; };
    /** Dal tetto: il prossimo tetto a portata di salto, oppure la strada sotto il bordo. */
    function tetti() {
      let best = 1e9, giu = null; const pr = V();
      for (const off of [0, -.18, .18, -.4, .4]) {
        const sx = Math.sin(yaw + off), sz = Math.cos(yaw + off); let prima = p.y, vuoto = 0;
        for (let d = .4; d < 7.6; d += .35) {
          const x = p.x + sx * d, z = p.z + sz * d, h = down(x, p.y + 4.4, z, 45, w.b), y = h ? h.y : -99; if (!vuoto && Math.abs(y - prima) > .9) vuoto = d; prima = y; if (!vuoto || !h) continue;
          const g = y - p.y; if (h.n.y > .5 && y - H(x, z) > 2.6 && g > -7 && g < 2.6) {
            const h2 = down(x + sx * .35, p.y + 4.4, z + sz * .35, 45, w.b), sc = d + Math.abs(off) * 4; if (!h2 || Math.abs(h2.y - y) > .5 || sc >= best) continue;
            pr.set(x + sx * .2, 0, z + sz * .2); pr.y = down(pr.x, p.y + 4.4, pr.z, 45, w.b)?.y ?? y; if (libera_(parabola(p, pr))) { best = sc; aim = pr.clone(); come = 'tetto'; } break;
          }
          if (!off && !giu && d - vuoto > .6 && d < 3.2 && h.n.y > .6 && g < -2) giu = V(x, y, z);
        }
      }
      if (giu && libera_(parabola(p, giu))) { sotto = giu; if (!aim) { aim = giu; come = 'giu'; } }
    }
    const mk = new THREE.Mesh(new THREE.RingGeometry(.10, .135, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: .85, depthTest: false }));
    mk.visible = false; scene.add(mk);

    function seek() {
      aim = sotto = null; come = ''; const alto = suTetto(); muro = parete(1.1); if (alto) tetti(); if (muro) { aim = null; come = ''; return; } if (aim) return;
      const f = V(Math.sin(yaw), 0, Math.cos(yaw)), r = V(f.z, 0, -f.x);
      let best = 1e9;
      for (const off of [0, -.32, .32]) for (const d of [.45, .75, 1.05, 1.4, 1.8, 2.3]) {
        const x = p.x + f.x * d + r.x * off * d, z = p.z + f.z * d + r.z * off * d;
        const h = down(x, p.y + 2.35, z, 2.2, w.b);
        if (!h || h.y > p.y + 2.3 || h.n.y < .6) continue;
        const dy = h.y - p.y;
        if (dy < .3 || dy > 2.1) continue;
        const u1 = ray({ x: p.x, y: p.y + .2, z: p.z }, { x: 0, y: 1, z: 0 }, dy + .15, w.b);
        if (u1) continue;
        const dx = x - p.x, dz = z - p.z, L = Math.hypot(dx, dz);
        const fw = ray({ x: p.x, y: h.y + .24, z: p.z }, { x: dx / L, y: 0, z: dz / L }, L, w.b);
        if (fw) continue;
        const sc = d + Math.abs(off) * 1.5 + dy * .15;
        if (sc < best) {
          best = sc; aim = V(x, h.y, z);
          const q = h.c.halfExtents && h.c.halfExtents();
          if (q && q.x < .4 && q.z < .4) { const t = h.c.translation(); aim.set(t.x, h.y, t.z); }
        }
      }
    }

    return {
      S, pos: p, fov: 92, w, M: C,
      get heading() { return yaw; },
      show(k) { C.G.visible = k; if (!k) mk.visible = false; },
      /** cosa può fare adesso: '' a terra, 'muro', 'sale', 'tetto' (con il bersaglio in .salto) */
      get stato() { return J?.via ? 'sale' : suTetto() ? 'tetto' : muro ? 'muro' : ''; }, get salto() { return muro ? 'muro' : come; }, get giu() { return !!sotto; },
      scendi() { if (!sotto || J || S.air) return false; J = parabola(p, sotto); sotto = aim = muro = null; come = ''; return true; },
      place(pos, heading) {
        p.copy(pos); p.y = Math.max(p.y, quota(p.x, p.z, p.y + .6)) + .02; o.copy(p); yaw = oy = heading; v = vy = 0; J = null; muro = aim = sotto = null; come = ''; slancio = false; ey = p.y; w.put(p); camera.taglia();
      },
      reset() {
        const [t, n] = base('gatto');
        this.place(t, Math.atan2(n.x - t.x, n.z - t.z));
      },
      step(I) {
        o.copy(p); oy = yaw;
        S.surf = city.surface(p.x, p.z, p.y);
        const run = I.run || pad.y > .93 ? 1 : 0;
        const tv = I.y > 0 ? I.y * (run ? 10.5 : 2.1) : I.y * .9;
        v = damp(v, tv, I.y ? 4.5 : 8, DT);
        {
          const h = ray({ x: p.x, y: p.y + .27, z: p.z }, { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) }, 2, w.b);
          room = h && h.normal.y < .5 && (!h.collider.parent().isDynamic() || h.collider.parent().mass() > 4) ? h.timeOfImpact : 2;
          if (v > 0) v = Math.min(v, Math.max(0, (room - .40) * 9));
        }
        yr = damp(yr, -I.x * (2.9 - Math.min(1.1, Math.abs(v) * .16)), 9, DT);
        yaw += yr * DT;
        const f = V(Math.sin(yaw), 0, Math.cos(yaw));
        if (J?.via) { // su per il muro: circa 6 m/s, passo che rallenta sotto la gronda
          const L = J.L, fine = L[L.length - 1]; let i = 1; while (i < L.length - 1 && J.s > L[i]) i++;
          J.s = Math.min(fine, J.s + (i <= 2 ? 6.2 : 2.6) * DT); while (i < L.length - 1 && J.s > L[i]) i++;
          p.lerpVectors(J.via[i - 1], J.via[i], (J.s - L[i - 1]) / Math.max(.001, L[i] - L[i - 1])); w.b.setNextKinematicTranslation({ x: p.x, y: p.y + .23, z: p.z });
          yaw += wrap(J.verso - yaw) * Math.min(1, DT * 14); pit = damp(pit, i === L.length - 1 ? .5 : 1.42, 16, DT); v = 6; ey = p.y; S.v = 6; S.air = false;
          if ((J.passo += 6 * DT) > .55) { J.passo = 0; snd.passo({ k: 'pietra' }, 4, true); }
          if (J.s >= fine) { J = null; vy = v = 0; jp = 1; air = false; snd.hit(160, .12, .08, .7, 'lowpass'); }
          return;
        }
        if (J) {
          J.t += DT / J.T; const t = Math.min(1, J.t);
          p.lerpVectors(J.a, J.b, t);
          p.y = J.a.y + (J.b.y - J.a.y) * t + J.h * 4 * t * (1 - t); ey = p.y;
          w.b.setNextKinematicTranslation({ x: p.x, y: p.y + .23, z: p.z });
          pit = damp(pit, (1 - 2 * t) * .6, 12, DT);
          if (t >= 1) { J = null; vy = 0; snd.hit(160, .18, .08, .7, 'lowpass'); }
          S.air = true; S.v = v; return;
        }
        if (++tk % 6 === 0) seek();
        const sali = m => { J = { via: m.via, L: m.L, verso: m.verso, s: 0, passo: 0 }; J.via[0] = p.clone(); muro = aim = null; come = ''; slancio = false; };
        if (slancio && air) { const m = parete(.55); if (m) { sali(m); return; } }       // saltato contro un palazzo: ci si aggrappa
        if (I.act && !jp && !air) {
          jp = 1; const m = parete(1.1); if (m) { sali(m); return; } slancio = true;
          if (aim && come) { J = parabola(p, aim); snd.hit(500, .08, .08); aim = null; come = ''; v = Math.max(v, 3); return; }
          if (aim) { const L = p.distanceTo(aim); J = { a: p.clone(), b: aim.clone(), t: 0, T: .26 + L * .13, h: .16 + L * .09 }; snd.hit(500, .08, .08); aim = null; return; }
          vy = 2.9; air = true;
        }
        if (!I.act) jp = 0;
        const c = down(p.x, p.y + .36, p.z, 9, w.b), a = down(p.x + f.x * .17 * Math.sign(v || 1), p.y + .36, p.z + f.z * .17 * Math.sign(v || 1), 9, w.b);
        let gy = c ? c.y : p.y;
        if (!air && Math.abs(v) > .02 && suTetto()) { const s = Math.sign(v), b = down(p.x + f.x * .32 * s, p.y + .36, p.z + f.z * .32 * s, 2, w.b); if (!b) v = 0; }   // sul bordo del tetto il gatto si ferma: si scende solo saltando
        if (a && a.y > gy && a.y - p.y < .33) gy = a.y;
        vy -= 9.81 * DT;
        let dy;
        if ((air && p.y + vy * DT > gy) || p.y - gy > .3) { air = true; dy = vy * DT; }
        else { if (air && vy < -3) snd.hit(140, Math.min(.4, -vy * .05), .1, .7, 'lowpass'); air = slancio = false; vy = 0; dy = cl(gy - p.y, -.12, .075); }
        const m = w.move(p, { x: f.x * v * DT, y: dy, z: f.z * v * DT }), got = Math.hypot(m.x, m.z) / DT;
        if (Math.abs(v) > .5 && got < Math.abs(v) * .5) v *= .8;
        const n = c ? c.n : UP;
        pit = damp(pit, air ? cl(vy * .08, -.5, .4) : Math.asin(cl(-(n.x * f.x + n.z * f.z), -.7, .7)), 9, DT);
        const cad = Math.abs(v) > 4 ? 2.5 + Math.abs(v) * .12 : 1.3 + Math.abs(v) * .42;
        fst += DT * cad * 2 * (Math.abs(v) > .1 && !air ? 1 : 0);
        if (fst > 1) { fst = 0; snd.passo(S.surf, Math.abs(v), true); }
        ey = damp(ey, p.y, air ? 40 : 17, DT);
        S.v = v; S.air = air;
      },
      draw(al, dt, on) {
        const q = o.clone().lerp(p, al);
        if (!on) return q;
        const y = oy + wrap(yaw - oy) * al, k = SW();
        const b = V(q.x, J || S.air ? q.y : ey, q.z), vicino = (birds.near || 9) < 7;
        C.G.position.copy(b); C.G.rotation.set(-pit, y, 0, 'YXZ');
        C.animate({ v, yr, air: !!J && !J.via || S.air, vy: J && !J.via ? (1 - 2 * J.t) * 2.5 : vy, hy: cl(yr * .2 + look.x * .35 + Math.sin(time.value * .5) * .18 * (Math.abs(v) < .2 ? 1 : 0), -.9, .9), hp: cl(look.y * .4, -.3, .3), alert: vicino ? 1 : 0, basso: !gattoFuori && !J?.via, dt, time: time.value });
        if (gattoFuori || J?.via) { // esterna: bassa, dietro al gatto (sempre mentre si arrampica)
          camera.esterna({
            id: 'gatto', base: J?.via ? V(q.x - Math.sin(J.verso) * .5, q.y + .15, q.z - Math.cos(J.verso) * .5) : V(q.x, q.y + .23, q.z), alto: .06, verso: y, rapido: 3, giro: look.x + (J?.via ? .55 : 0), el: (J?.via ? -.22 : .24) + look.y * .8, lungo: J?.via ? 1.9 : 1.35, corto: .3, avanti: 1.2, sopra: .22,
            indietro: v < -.6, segue: 24, segueY: J || S.air ? 12 : 5, r: .09, ex: w.b, dt, interno: V(q.x, q.y + .42, q.z)
          });
          C.G.visible = !!J?.via || camera.dentro < .5; this.fov = J?.via ? 58 : 52;
        } else {
          // l'occhio è ammortizzato: segue il cammino del gatto, non i balzi del galoppo né il beccheggio della schiena
          this.fov = 80; C.G.visible = true; const salto_ = J || S.air; if (nitido == null || Math.abs(nitido - b.y) > .6) { nitido = b.y; pitN = pit; } nitido = damp(nitido, b.y, salto_ ? 16 : 5, dt); pitN = damp(pitN, pit, 3, dt);
          const e = new THREE.Euler(-pitN * .7, y, 0, 'YXZ');
          camera.soggettiva({
            id: 'dorso', base: V(q.x, q.y + .23, q.z), occhio: V(b.x, nitido, b.z).add(V(0, .43, -.05).applyEuler(new THREE.Euler(-pitN, y, 0, 'YXZ'))), minimo: .2, ex: w.b, r: .06,
            q: tmpQ.setFromEuler(e).clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.16 - look.y, Math.PI + look.x, 0, 'YXZ')))
          });
        }
        mk.visible = !!aim && !J;
        if (aim) { mk.position.copy(aim).y += .02; mk.scale.setScalar(1 + Math.sin(time.value * 5) * .08); }
        return q;
      },
      can: () => aim || muro
    };
  })();

  // ---------- 5. QUADRICOTTERO: assetto automatico, quota tenuta da sola, 120 m sopra il suolo come tetto
  const drone = (() => {
    const w = walker(2.0, 1.02, 480, 80, RAPIER.ColliderDesc.cylinder(.92, 2.0)), T = MEZZI.quadri, ALTO = 120; let M = null, visibile = false;
    const p = V(), o = V(); let yaw = 0, oy = 0, vx = 0, vz = 0, vy = 0, giri = 0, yr = 0, trav = 0, beccheggio = 0, rollio = 0, sh = 0, suolo = 0, posato = true, decolla = false;
    const S = { v: 0, surf: { k: 'aria', grip: 1, rough: 0, drag: 0 }, air: false, gas: 0, alto: 0, giri: 0, vy: 0 };
    /** ringhiere, muretti, panchine: ciò che è solido ma non sta nella pianta */
    const ingombroV = new RAPIER.Cuboid(1.7, .75, 1.7), recinto = (x, z) => !!world.intersectionWithShape({ x, y: quota(x, z) + 1.15, z }, { x: 0, y: 0, z: 0, w: 1 }, ingombroV, undefined, undefined, undefined, undefined, c => c.parent()?.isFixed() && !city.velo?.has(c.handle));
    /** Uno spazio aperto grande quanto i rotori, il più vicino possibile, lontano dalle chiome. */
    const spiazzo = (x, z) => { const vic = (city.trees || []).filter(t => Math.abs(t[0] - x) < 146 && Math.abs(t[1] - z) < 146), ok = (x, z) => { if (vic.some(t => Math.hypot(t[0] - x, t[1] - z) < 4.6) || Math.hypot(x - auto.pos.x, z - auto.pos.z) < 5.5 || inSosta(x, z, 3.4) || city.solidAt(x, z) || city.pub && !city.pub(x, z)) return false; for (const r of [1.6, 2.9, 3.9]) for (let k = 0; k < 14; k++) if (city.solidAt(x + Math.cos(k * .4488) * r, z + Math.sin(k * .4488) * r)) return false; return !recinto(x, z); }; for (let r = 0; r < 140; r += 3) for (let k = 0, n = Math.max(1, Math.round(r * 1.4)); k < n; k++) { const a = k / n * 6.2832, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (ok(X, Z)) return [X, Z]; } return [x, z]; };
    const pilota = creaPilota({ city, H, spiazzo, sotto: (x, z) => life.traffico.vivi(x, z).some(c => Math.hypot(c.x - x, c.z - z) < 5.2), note: t => note(t), ce: () => !!memoria?.d.modifiche.quadri?.pilota });
    return {
      pilota, S, pos: p, fov: 62, w, get M() { return M; }, tipo: 'quadri', monta() {}, vesti() {}, spiazzo, get heading() { return yaw; }, get velocita() { return S.v; }, set velocita(k) { const q = S.v || 1; vx *= k / q; vz *= k / q; },
      show(k) { visibile = k; if (k && !M) { M = droneModel(); vernicia(M.G, vernici.quadri); scene.add(M.G); } if (M) M.G.visible = k; },
      place(pos, heading) { const [x, z] = spiazzo(pos.x, pos.z); p.set(x, quota(x, z, pos.y + 1.2), z); o.copy(p); yaw = oy = heading; vx = vz = vy = yr = beccheggio = rollio = 0; giri = 0; posato = true; decolla = false; camera.taglia(); w.put(p); },
      reset() { const [t, n] = base('drone'); this.place(t, Math.atan2(n.x - t.x, n.z - t.z)); },
      botta() {},
      step(I) {
        o.copy(p); oy = yaw; const avanti = (I.gas || 0) - (I.brk ? 1 : 0) * (.55), su = I.act ? 1 : 0, giu = I.run ? 1 : 0; suolo = H(p.x, p.z); S.alto = p.y - suolo;
        const mano = !!(I.x || avanti || su || giu), pil = pilota.passo(DT, { x: p.x, y: p.y, z: p.z, yaw, v: Math.hypot(vx, vz), vx, vz, posato, mano, meta: partita?.corso && !partita.corso.esito ? null : route.drone[prog.drone] || null, vmax: T.vmax });
        if (pil && posato && pil.su) { posato = false; decolla = false; }
        if (posato && (su || avanti > 0)) { posato = false; decolla = !su; } if (decolla && (p.y - suolo > 3.2 || su || giu)) decolla = false;
        giri = damp(giri, posato ? su ? 1 : .14 : 1, posato ? 1.6 : 2.6, DT); const pronto = cl((giri - .45) / .4, 0, 1);
        yr = damp(yr, posato ? 0 : (pil ? pil.gira : -I.x) * cl(44 / Math.max(1, S.v), 1.25, 2.8), 11, DT); yaw += yr * DT; const s = Math.sin(yaw), c = Math.cos(yaw), vm = T.vmax * (avanti < 0 ? .5 : 1), basso = cl((p.y - suolo) / 2.5, .15, 1);
        // otto motori elettrici: spinta pronta. Di traverso si corregge più forte che in avanti, così la rotta segue subito il muso
        const fermo = posato || decolla ? 0 : 1; let volta = 0; if (!pil && fermo && avanti > 0) { const q = Math.hypot(vx, vz), e = wrap(yaw - Math.atan2(vx, vz)); if (q > 4 && Math.abs(e) < 2) { volta = cl(e * 8, -36 / q, 36 / q) * pronto; const A = Math.atan2(vx, vz) + volta * DT; vx = Math.sin(A) * q; vz = Math.cos(A) * q; volta *= q; } }      // la spinta di traverso gira la rotta senza mangiare velocità
        const tx = fermo * (pil ? pil.vx : s * avanti * vm * basso), tz = fermo * (pil ? pil.vz : c * avanti * vm * basso), dx = tx - vx, dz = tz - vz, lungo = dx * s + dz * c, diTraverso = dx * c - dz * s, cala = lungo * (vx * s + vz * c) < 0, al_ = cl(lungo * 5, cala ? -17 : -13, cala ? 17 : 13) * pronto, at_ = volta ? 0 : cl(diTraverso * 7, -36, 36) * pronto; vx += (s * al_ + c * at_) * DT; vz += (c * al_ - s * at_) * DT; { const q = Math.hypot(vx, vz); if (q > T.vmax) { vx *= T.vmax / q; vz *= T.vmax / q; } } trav = damp(trav, at_ + volta, 10, DT);
        const av = (vx * s + vz * c), lat = vx * c - vz * s, tetto = cl((ALTO - (p.y - suolo)) / 8, 0, 1); let vt = decolla ? 2.4 : pil ? pil.vy : su ? 11 * tetto : giu ? -8 * cl((p.y - suolo) / 7 + .16, 0, 1) : 0; if (p.y - suolo > ALTO + 2) vt = Math.min(vt, -2); if (posato) vt = -1; vt *= posato ? 1 : pronto; vy = damp(vy, vt, posato ? 20 : 6, DT);
        const chiede = { x: vx * DT, y: vy * DT, z: vz * DT }, m = w.move(p, chiede), piano = Math.hypot(vx, vz), fatto = Math.hypot(m.x, m.z) / DT;
        if (piano > 1.5 && fatto < piano * .75) { const perso = piano - fatto; vx = m.x / DT * .8 - s * Math.min(2, perso * .15); vz = m.z / DT * .8 - c * Math.min(2, perso * .15); sh = Math.min(1, sh + perso * .06); if (perso > 2) { snd.urto(perso * 5200); aptico.colpo(Math.min(.8, perso / 20)); partita?.urto(perso > 4); } }
        const terra = quota(p.x, p.z, p.y + .8); if (p.y < terra) p.y = terra; const tocca = p.y - terra < .06 || chiede.y < -.004 && m.y > chiede.y * .35; if (tocca && vy <= 0 && !su && !(pil && pil.vy > 0)) { if (!posato && vy < -.8) { snd.hit(200, .25, .1, .8, 'lowpass'); } if (piano < 3) { posato = true; vx = vz = 0; } vy = Math.max(vy, -.5); } if (!su && !decolla && giu === 0 && !posato && tocca && !(pil && (pil.vy > 0 || piano > 3))) posato = true;
        beccheggio = damp(beccheggio, posato ? 0 : cl(av / T.vmax * .26 + al_ * .024, -.42, .48), 8, DT); rollio = damp(rollio, posato ? 0 : cl(Math.atan(trav / 9.81) * .72, -.8, .8), 9, DT); sh = damp(sh, 0, 5, DT);
        S.v = Math.hypot(vx, vz); S.vy = vy; { const sforzo = Math.hypot(al_, trav, vy > 0 ? vy * .8 : 0) / 20; S.gas = damp(S.gas, posato ? su * .5 : Math.min(1, .18 + sforzo + .4 * (S.v / T.vmax) ** 2), 12, DT); energia.vola(DT, 'quadri', posato ? .02 + giri * .04 : 1, { m: T.massa, v: S.v, vy, spinta: Math.hypot(1, al_ / 9.81, trav / 9.81), area: 14, cx: 1.1 }); } S.air = !posato; S.giri = giri; S.quota = p.y - suolo;
      },
      draw(al, dt) {
        const q = o.clone().lerp(p, al), y = oy + wrap(yaw - oy) * al; if (!M) return q; const t = time.value, f = posato ? 0 : 1; M.G.position.set(q.x, q.y + (posato ? 0 : Math.sin(t * 1.7) * .03), q.z); M.G.rotation.set(0, y, 0); M.body.rotation.set(beccheggio + Math.sin(t * 1.3) * .006 * f, 0, -rollio + Math.sin(t * 1.1 + 1) * .006 * f, 'YXZ');
        M.gira(giri, dt); M.lamp.emissiveIntensity = .5 + day.dark * 2.5; M.tail.emissiveIntensity = .2 + day.dark * .8 + (Math.sin(t * 6) > .93 ? 1.4 : 0); vicinoA(.25);
        const sp = S.v, vib = SW() * Math.max(0, sh - .2) * .14; camera.esterna({ id: 'drone', base: V(q.x, q.y + 1.1, q.z), alto: .9, verso: y, svolta: -cl(yr, -1.35, 1.35) * .12, rapido: 3.6 + Math.min(2, sp * .06), giro: look.x, el: .24 + look.y * .8 - cl(S.vy * .012, -.08, .08), lungo: (8.2 + sp * .05) * (ampia ? 1.7 : 1), corto: 2.6, avanti: 3 + cl(S.quota * .05, 0, 4), segue: 24, segueY: 16, r: .35, ex: w.b, dt, scossa: { x: 0, y: Math.sin(t * 58) * vib }, interno: V(q.x, q.y + 1.3, q.z) });
        this.fov = 66 + Math.min(5, sp * .12); return q;
      }
    };
  })();

  const P = { piedi, moto, bici, auto, gatto, drone };
  const KINEMATICS = ['piedi', 'moto', 'bici', 'gatto', 'drone'];

  // ---------- percorsi a tappe
  const gp = (x, z) => V(x, H(x, z), z), wp = (x, z) => gp(...W(x, z)), tr = i => gp(...TRAIL[i % 72]);
  const cl0 = city.climbs[0], cl1 = city.climbs[1] || cl0;
  const route = data ? { piedi: [], moto: [], bici: [], auto: [], gatto: [], drone: [] } : {
    drone: [],
    piedi: [wp(0, 12), wp(16, 0), wp(0, -14), wp(-14, 0), wp(0, 22)],
    moto: [wp(0, 22), gp(0, -80), gp(80, -62), gp(80, 62), gp(-66, 80), gp(-80, -40), wp(0, -4)],
    auto: [wp(0, 22), wp(0, -20), gp(0, -80), gp(80, -62), gp(80, 20), gp(77, 75), gp(20, 80), gp(-50, 80), gp(-77, 76), gp(-80, 20), gp(-80, 0), wp(-56, 0), wp(-24, 0), wp(0, -4)],
    bici: [wp(0, 18), wp(16, 0), wp(33, 0), wp(33, 20), wp(33, 33), wp(16, 33), wp(0, 33), gp(0, 80), tr(18), tr(24), tr(30), tr(36), tr(40), gp(-80, 0), wp(-33, 0), wp(-12, -3), wp(-3, 7), city.sagrato.clone()],
    gatto: [wp(-5, 7), ...(cl0 ? [cl0.foot, cl0.path[0].clone(), cl0.path[Math.min(2, cl0.path.length - 1)].clone()] : []), city.sagrato.clone(), wp(12, -8), ...(cl1 ? [cl1.foot, cl1.path[0].clone(), cl1.path[cl1.path.length - 1].clone()] : [])]
  };
  const LAB = { piedi: 'Tappa', moto: 'Check', bici: 'Porta', auto: 'Consegna', gatto: 'Traccia', drone: 'Punto' };
  const prog = { piedi: 0, moto: 0, bici: 0, auto: 0, gatto: 0, drone: 0 };
  const clock = { piedi: 0, moto: 0, bici: 0, auto: 0, gatto: 0, drone: 0 };
  const REACH = { piedi: [2.2, 2.0], moto: [3.6, 2.2], bici: [2.1, 2], auto: [4.2, 2.2], gatto: [.45, .7], drone: [8, 3] };

  // Navigatore e segnali nel mondo (percorso a terra, traguardo, etichette)
  const nav = data ? creaNavigatore(city, life.traffico.ztl) : null, segnali = creaSegnali({ scene, city, quota, H, world, RAPIER, overlay: ($('segni').replaceChildren(), $('segni')), mobile });
  const opz = { percorso: true, luoghi: true }; let guida = null, meta = null;
  const FRECCE = { destra: 'M16 42V24q0-8 8-8h12M28 7l9 9-9 9', sinistra: 'M32 42V24q0-8-8-8H12M20 7l-9 9 9 9', dritto: 'M24 42V8M14 18L24 8l10 10', inversione: 'M33 42V17q0-9-9-9t-9 9v14M7 24l8 8 8-8', rotonda: 'M24 43V33M24 33a9 9 0 1 1 9-9M33 24V8M26 14l7-7 7 7', arrivo: 'M15 43V7M15 9h20l-6 7 6 7H15' };
  // scrive nella pagina solo se il testo è cambiato: riscriverlo uguale a ogni fotogramma costa caro, soprattutto in Firefox
  const dici = (e, t) => { e = typeof e === 'string' ? $(e) : e; t = String(t); if (e._t !== t) e.textContent = e._t = t; };
  let guidaT = 0;
  function mostraGuida(st, dt) {
    if ((guidaT -= dt) > 0) return; guidaT = .15; const g = $('guida'); if (!st) { g.hidden = true; return; } g.hidden = false; const m = st.manovra, vel = Math.max(1.2, Math.abs(P[mode].S.v)), qui = m && m.fra < Math.max(12, vel * 3.2);
    $('guida-freccia').setAttribute('d', FRECCE[m ? m.tipo : st.resta < 60 ? 'arrivo' : 'dritto']); $('guida-fra').textContent = m ? qui && m.fra < 9 ? 'Ora' : 'Tra ' + fmt(m.fra) : fmt(st.resta);
    const t = m ? m.testo + (m.via ? ' in ' + m.via : '') : st.resta < 60 ? 'Sei quasi arrivato' : 'Prosegui' + (st.R.vie[nav.punto(st.R, st.d)[2]]?.n ? ' su ' + st.R.vie[nav.punto(st.R, st.d)[2]].n : ' dritto'); if ($('guida-testo').textContent !== t) $('guida-testo').textContent = t;
    $('guida-poi').textContent = m?.poi ? 'poi ' + m.poi.testo.toLowerCase() : ''; g.classList.toggle('vicina', !!qui);
  }
  function versoCivico(q) {
    const auto = mode === 'auto' || mode === 'moto', va = r => (!auto || r.car) && r.kind !== 'steps', pa = q.via.toLowerCase().split(' ').filter(w => w.length > 3).at(-1) || '', sua = city.nearRoad(q.x, q.z, r => va(r) && r.n?.toLowerCase().includes(pa)), r = sua && sua.d < 45 ? sua : city.nearRoad(q.x, q.z, va); if (!r || r.d > 120) { note(q.n + ' è fuori dalla mappa'); return true; }
    meta = { n: q.n }; route[mode] = [Object.assign(V(r.x, quota(r.x, r.z, (city.quota || H)(r.x, r.z, r.r) + .5), r.z), { n: q.n })]; prog[mode] = 0; clock[mode] = 0; note(q.chiesto && !q.esatto ? 'Il ' + q.chiesto + ' non è rilevato: si va a ' + q.n : 'Si va a ' + q.n); return true;
  }
  /** Meta scelta dal giocatore: il punto di via più vicino raggiungibile con il mezzo che si sta usando. */
  function vaiA(nome) {
    // via e numero: si arriva davanti al portone, sulla strada che porta quel nome
    if (/\d\s?\/?\s?[a-z]?\s*$/i.test(nome) && mode && nav && !segnali.luoghi.some(l => l.n.toLowerCase() === nome.trim().toLowerCase())) { const q = cercaIndirizzo(nome, 1)[0]; if (q) return versoCivico(q); }
    const v = nome.trim().toLowerCase(); if (!v || !mode || !nav) return false; const p = segnali.luoghi.map(l => [l.n, l.x, l.z]).concat(city.places), t = p.find(q => q[0].toLowerCase() === v) || p.find(q => q[0].toLowerCase().includes(v)); if (!t) { const q = cercaIndirizzo(nome, 1)[0]; return q ? versoCivico(q) : false; }
    const auto = mode === 'auto' || mode === 'moto', r = city.nearRoad(t[1], t[2], q => (!auto || q.car) && q.kind !== 'steps'); if (!r) return false; meta = { n: t[0] }; route[mode] = [Object.assign(V(r.x, quota(r.x, r.z, (city.quota || H)(r.x, r.z, r.r) + .5), r.z), { n: t[0] })]; prog[mode] = 0; clock[mode] = 0; note('Si va a ' + t[0]); return true;
  }

  // ---------- spawn & lampioni
  const spawnP = {}, homeP = V();
  const base = m => [
    prog[m] ? route[m][prog[m] - 1] : spawnP[m] || route[m][0] || homeP,
    route[m][prog[m]] || V((spawnP[m]?.x || 0) + Math.sin(spawnP[m]?.a || 0), 0, (spawnP[m]?.z || 0) + Math.cos(spawnP[m]?.a || 0))
  ];
  function lampsFor(cx, cz) {
    const out = [], R = data ? (mobile ? 150 : 210) : 400, free = (x, z) => !city.solidAt(x, z);
    for (const p of city.lampNodes || []) if (Math.hypot(p[0] - cx, p[1] - cz) < R && free(...p)) out.push({ x: p[0], y: 3.85, z: p[1] });
    if (out.length < 12) for (const r of city.roads) {
      if (data && /path|track|steps|motorway/.test(r.kind)) continue;
      let acc = 9, sd = 1;
      for (let i = 0; i + 1 < r.p.length; i++) {
        const a = r.p[i], b = r.p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
        if (L < .1) continue;
        while (acc < L) {
          const x = a[0] + dx * acc / L, z = a[1] + dz * acc / L;
          acc += r.w < 4 ? 19 : 27; sd = -sd;
          if (Math.hypot(x - cx, z - cz) > R || !free(x, z) || out.some(o => Math.hypot(o.x - x, o.z - z) < 11)) continue;
          const n = { x: -dz / L * sd, y: 0, z: dx / L * sd }, g = H(x, z);
          const h = world.castRay(new RAPIER.Ray({ x, y: g + 3.9, z }, n), r.w / 2 + 6, true, undefined, undefined, undefined, undefined, c => !city.velo?.has(c.handle));
          if (h) { const t = h.timeOfImpact - .72; if (t > -.3 && (!data || city.solidAt(x + n.x * (t + 1), z + n.z * (t + 1)))) out.push({ x: x + n.x * t, y: g + 3.7, z: z + n.z * t, n: { x: -n.x, z: -n.z } }); }
          else if (!data) { const q = r.w / 2 + .5, X = x + n.x * q, Z = z + n.z * q; if (free(X, Z)) out.push({ x: X, y: H(X, Z) + 3.85, z: Z }); }
        }
        acc -= L;
      }
    }
    return out.slice(0, 420);
  }

  // Trova SEMPRE un punto strada garantito libero da edifici in un raggio di sicurezza (zero spawn dentro i muri!)
  const isClear = (x, z, r = 1.45) => {
    if (city.solidAt(x, z) || city.pub && !city.pub(x, z)) return false;
    for (let k = 0; k < 8; k++) {
      const a = k * 0.7854;
      const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (city.solidAt(X, Z) || city.pub && !city.pub(X, Z)) return false;
    }
    return !inSosta(x, z, Math.min(r, 1.1));
  };
  /** Vero se il punto sta a meno di m metri dalla carrozzeria di un mezzo in sosta. */
  const inSosta = (x, z, m) => {
    let si = false;
    fleet.vicinoSosta(x, z, c => {
      const S = STYLES[c.style], a = c.x - x, b = c.z - z, s = Math.sin(c.yaw), k = Math.cos(c.yaw);
      if (Math.hypot(Math.max(0, Math.abs(a * k - b * s) - S.W / 2), Math.max(0, Math.abs(a * s + b * k) - S.L / 2)) < m) si = true;
    });
    return si;
  };

  /** Vero se un'auto messa lì toccherebbe un muro, un paletto o un altro ostacolo fermo (fascia fra .55 e .95 m dal suolo). */
    const ingombro = (x, z, a) => !!world.intersectionWithShape({ x, y: H(x, z) + .75, z }, { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }, new RAPIER.Cuboid(auto.mis.W / 2 + .17, .2, auto.mis.L / 2 + .2), RAPIER.QueryFilterFlags.ONLY_FIXED);

  function safeRoadPoint(x, z, carOnly = false, da = 0) {
    const filter = r => {
      if (carOnly && data && (!r.car || r.w < 3.6)) return false;
      if (!carOnly && data && r.kind === 'steps') return false;
      return true;
    };
    let best = null, bd = 1e9;
    for (const r of city.roads) {
      if (!filter(r)) continue;
      for (let i = 0; i + 1 < r.p.length; i++) {
        const a = r.p[i], b = r.p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
        const L = dx * dx + dz * dz || 1;
        const t0 = ((x - a[0]) * dx + (z - a[1]) * dz) / L, l = Math.sqrt(L);
        for (const o of [0, 5, -5, 11, -11]) { // se il punto più vicino è occupato si prova poco più in là sulla stessa strada
          const t = cl(cl(t0, 0, 1) + o / l, 0, 1), X = a[0] + dx * t, Z = a[1] + dz * t, d = (X - x) ** 2 + (Z - z) ** 2;
          if (d >= bd || d < da * da || !isClear(X, Z, carOnly ? 1.8 : 1.15) || carOnly && (inSosta(X + dx / l * 1.4, Z + dz / l * 1.4, 1) || inSosta(X - dx / l * 1.4, Z - dz / l * 1.4, 1)) || carOnly && ingombro(X, Z, Math.atan2(dx, dz))) continue;
          bd = d;
          best = { x: X, z: Z, a: Math.atan2(dx, dz), r, d: Math.sqrt(d) };
          break;
        }
      }
    }
    return best || city.nearRoad(x, z, filter) || { x, z, a: 0 };
  }

  let giroC = 0, lampX = 1e9, lampZ = 1e9, cottura = null, lampioni = null; const fari = creaFari({ city, traffico: life.traffico, mobile });
  // lampioni attorno a (x,z): lampade visibili subito, luce a terra e sui muri cotta poco per volta
  let uLumeQui = [1e9, 0], cittaAccesa = false; const muro_ = (x, z) => (city.vista ? city.vista.solido : city.solidAt)(x, z), riflettori = () => (city.porte || []).map(g => ({ x: g.x + g.w.x * 5, y: g.y + 5.5, z: g.z + g.w.z * 5 }));   // il riflettore davanti alle porte
  function accendi(x, z) {
    if (!lampioni && data && city.pub) { lampioni = creaLampioni(city); day.setPunti(lampioni.tutti); preparaLume(city.carta?.area || [-1700, -2800, 4620, 1600], mobile ? 5.5 : 3.5); }
    day.setLamps(lampioni ? lampioni.attorno(x, z, mobile ? 170 : 215) : lampsFor(x, z));
  }
  /** Luce a terra e sui muri: prima il riquadro fine attorno a chi sta a terra, poi, una volta sola, tutta la città. In volo il riquadro si spegne piano e resta la città intera. */
  function lume(p, dt) {
    const vola = inVolo > .25, d = Math.hypot(p.x - uLumeQui[0], p.z - uLumeQui[1]);
    if (!cottura && !vola && d > 90) { const x = p.x, z = p.z; uLumeQui = [x, z]; cottura = cuociLume([...(lampioni ? lampioni.attorno(x, z, 240) : lampsFor(x, z)), ...riflettori()], muro_, x, z); if (d > 200) { cottura.fretta = cottura.subito = true; uLumeA.w = 0; } }
    if (!cottura && !cittaAccesa && lampioni) { cittaAccesa = 1; cottura = cuociLume([...lampioni.tutti, ...riflettori()], muro_); cottura.citta = true; }
    for (const t0 = performance.now(); cottura && performance.now() - t0 < (cottura.subito && !vola ? 250 : cottura.fretta || vola ? 9 : 2.5);) if (cottura.next().done) { if (cottura.citta) cittaAccesa = 2; if (cottura.subito) uLumeA.w = 1; cottura = null; }
    if (cittaAccesa === 2) uLumeC.w = Math.min(1, uLumeC.w + dt / 2); uLumeA.w = cl(uLumeA.w + (vola && cittaAccesa === 2 || uLume.x > 1e5 || Math.hypot(uLume.x - p.x, uLume.y - p.z) > 200 ? -dt / 1.5 : dt / .8), 0, 1); day.volo(inVolo);
  }
  function spawn(x, z) {
    if (data) city.stream(x, z, 0, true);
    world.step(events);
    // Spawn ESCLUSIVAMENTE su strade libere verificate (mai dentro cortili o edifici!)
    const c = safeRoadPoint(x, z, true);
    const b = safeRoadPoint(x, z, false);
    const set = (m, q) => {
      const suolo = (q.r?.ponte >= 0 || q.r?.testa >= 0) && city.quota ? city.quota(q.x, q.z, q.r) : H(q.x, q.z);   // sui ponti si nasce sull'impalcato
      spawnP[m] = Object.assign(V(q.x, suolo, q.z), { a: q.a });
      prog[m] = 0; clock[m] = 0;
      if (data) route[m] = [];
      else {
        const r = route[m]; let k = 0, bd = 1e9;
        r.forEach((t, i) => { const d = Math.hypot(t.x - q.x, t.z - q.z); if (d < bd && d > REACH[m][0] * 1.5) { bd = d; k = i; } });
        k = (k + 1) % r.length;
        route[m] = [...r.slice(k), ...r.slice(0, k)];
      }
      const n = route[m][0];
      if (n && m !== 'gatto') { const s = Math.sin(q.a) * (n.x - q.x) + Math.cos(q.a) * (n.z - q.z); if (s < 0) q.a += Math.PI; }
      P[m].place(V(q.x, suolo, q.z), q.a);
    };
    const along = (q, dist) => {
      const nx = q.x + Math.sin(q.a) * dist, nz = q.z + Math.cos(q.a) * dist;
      return isClear(nx, nz, 1.1) ? { x: nx, z: nz, a: q.a, r: q.r } : { ...q };
    };
    // nessuno nasce dentro l'auto o addosso a un altro: se il posto è preso si passa di fianco, poi dietro o davanti
    const presi = [], posto = (q, m) => {
      const s = Math.sin(c.a), k = Math.cos(c.a), ok = (x, z) => { const a = x - c.x, b = z - c.z; return Math.hypot(Math.max(0, Math.abs(a * k - b * s) - auto.mis.W / 2 - .07), Math.max(0, Math.abs(a * s + b * k) - auto.mis.L / 2 - .15)) > m && !presi.some(p => Math.hypot(p.x - x, p.z - z) < p.m + m); };
      let e = ok(q.x, q.z) ? q : null;
      if (!e) for (const [u, w] of [[1.8, 0], [-1.8, 0], [1.8, -1.8], [-1.8, -1.8], [2.4, 0], [-2.4, 0], [0, -3.4], [0, 3.4], [0, -5.2], [0, 5.2], [0, -7], [0, 7]]) { const x = c.x + k * u + s * w, z = c.z - s * u + k * w; if (ok(x, z) && isClear(x, z, .45)) { e = { ...q, x, z }; break; } }
      e ||= q; presi.push({ x: e.x, z: e.z, m }); return e;
    };
    set('auto', { ...c }); riposta = false; if (mode && mode !== 'auto') queueMicrotask(() => sistemaAuto(mode, false));
    set('moto', posto(along(c, 4.2), .7));
    set('piedi', posto({ ...b }, .4));
    set('bici', posto(along(b, -3.2), .6));
    set('gatto', posto(along(b, 2.0), .3));
    set('drone', { ...b });
    homeP.set(b.x, H(b.x, b.z), b.z);

    if (data) {
      const R = Math.random, used = [[c.x, c.z], [b.x, b.z]];
      const side = (x0, z0, off) => {
        for (let k = 0; k < 30; k++) {
          const q = city.nearRoad(x0 + (R() - .5) * 110, z0 + (R() - .5) * 110, r => r.w >= 4);
          if (!q) break;
          const s = R() < .5 ? 1 : -1, o = q.r.w / 2 + off;
          const X = q.x + Math.cos(q.a) * o * s, Z = q.z - Math.sin(q.a) * o * s;
          if (!city.solidAt(X, Z) && !city.solidAt(X + .5, Z) && !city.solidAt(X - .5, Z) && !used.some(u => Math.hypot(X - u[0], Z - u[1]) < 6)) {
            used.push([X, Z]); return [X, Z, q.a];
          }
        }
        return null;
      };
      if (!city.carta) for (const o of prop.all) {
        const q = !city.carta && /vaso|bidone|cassetta/.test(o.k) && side(x, z, .1) || [x + 400 + o.i * 2, z + 400 + o.k.length * 3, 0];
        o.b.setTranslation({ x: q[0], y: H(q[0], q[1]) + o.home[1] - o.hy + .05, z: q[1] }, true);
        o.b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
        o.b.setLinvel({ x: 0, y: 0, z: 0 }, true);
      }
      prop.sync(true);
      for (const a of parked) {
        const st = !city.carta && city.stalli?.length ? city.stalli.filter(s => !used.includes(s) && !(city.centroLibero && s[3])).sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z))[0] : null; if (st) used.push(st);
        const q = st || !city.carta && side(x, z, -.7) || [x - 300, z, 0];
        a.b.setTranslation({ x: q[0], y: H(q[0], q[1]) + .75, z: q[1] }, true);
        a.b.setRotation({ x: 0, y: Math.sin(q[2] / 2), z: 0, w: Math.cos(q[2] / 2) }, true);
        a.b.setLinvel({ x: 0, y: 0, z: 0 }, true);
      }
      birds.move([1, 2, 3, 4].map(() => {
        const q = city.nearRoad(x + (R() - .5) * 50, z + (R() - .5) * 50);
        return q ? [q.x, q.z] : [x, z];
      }));
    }
    lampX = x; lampZ = z;
    accendi(x, z);
  }

  // ---------- Minimappa
  const mmCv = $('minimap');
  const mmCx = mmCv ? mmCv.getContext('2d') : null;
  // Tre livelli di zoom. In automatico decide la velocità (con un margine, perché non salti avanti e indietro); con Z o toccando la mappa si sceglie a mano.
  // Case e strade stanno su una tela pronta per livello, orientata a nord e più larga del cerchio: si ridisegna solo ogni tanto, non a ogni fotogramma.
  const MM = [{ n: 'Vicino', k: 2.4 }, { n: 'Medio', k: 1.15 }, { n: 'Largo', k: .48 }], mm = { scelta: -1, liv: 1, k: 1.15, tele: [] };
  try { const q = +(localStorage.getItem('viterbo-zoom') ?? -1); if (q >= -1 && q < 3) mm.scelta = q; } catch { /* memoria non disponibile */ }
  const mmScrivi = () => { const t = mm.scelta < 0 ? 'Auto' : MM[mm.scelta].n; $('mm-zoom').textContent = t; $('minimap-wrap').setAttribute('aria-label', 'Minimappa, zoom ' + t + '. Tocca per cambiare'); };
  const zoomMappa = () => { mm.scelta = mm.scelta >= 2 ? -1 : mm.scelta + 1; mmScrivi(); note('Minimappa: ' + (mm.scelta < 0 ? 'zoom automatico, segue la velocità' : MM[mm.scelta].n.toLowerCase())); try { localStorage.setItem('viterbo-zoom', mm.scelta); } catch { /* idem */ } };
  $('minimap-wrap').addEventListener('click', e => { e.stopPropagation(); $('minimap-wrap').blur(); touch ? $('btn-mappa').click() : zoomMappa(); }, on); mmScrivi(); if (touch) $('minimap-wrap').setAttribute('aria-label', 'Apri la mappa');
  const mmBox = p => p.bb || (p.bb = p.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [1e9, 1e9, -1e9, -1e9]));
  function mmTela(l, pl, r, dpr) {
    const k = MM[l].k, marg = 26 / k, t = mm.tele[l] || (mm.tele[l] = { cv: document.createElement('canvas'), x: 1e9, z: 0 }), R = r / k + marg, lato = Math.ceil(2 * R * k * dpr); if (Math.hypot(pl.x - t.x, pl.z - t.z) < marg && t.cv.width === lato) return t;
    t.cv.width = t.cv.height = lato; t.x = pl.x; t.z = pl.z; t.R = R; const c = t.cv.getContext('2d'), q = k * dpr, vede = b => b[0] < t.x + R && b[2] > t.x - R && b[1] < t.z + R && b[3] > t.z - R; c.fillStyle = '#181a1f'; c.fillRect(0, 0, lato, lato); c.setTransform(q, 0, 0, q, (R - t.x) * q, (R - t.z) * q);
    c.fillStyle = '#2d313a'; c.beginPath(); for (const p of city.polys) { if (!vede(mmBox(p))) continue; p.forEach((e, i) => c[i ? 'lineTo' : 'moveTo'](e[0], e[1])); c.closePath(); } c.fill();
    c.lineCap = c.lineJoin = 'round'; const gr = /^(trunk|primary|secondary|tertiary)/;
    for (const [f, col] of [[v => !v.car, '#4a5260'], [v => v.car && !gr.test(v.kind), '#677080'], [v => v.car && gr.test(v.kind), '#8d97a8']]) { if (l === 2 && col === '#4a5260') continue; c.strokeStyle = col; for (const v of city.roads) { if (!f(v) || !vede(mmBox(v.p))) continue; c.lineWidth = Math.max((col === '#8d97a8' ? 3 : 1.8) / k, v.w * .72); c.beginPath(); v.p.forEach((e, i) => c[i ? 'lineTo' : 'moveTo'](e[0], e[1])); c.stroke(); } }
    return t;
  }
  function drawMinimap(pl, heading) {
    if (!mmCx) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const sz = mmCv.clientWidth || 156;
    if (mmCv.width !== Math.round(sz * dpr)) { mmCv.width = mmCv.height = Math.round(sz * dpr); }
    mmCx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = sz / 2;
    mmCx.clearRect(0, 0, sz, sz);
    mmCx.save();
    mmCx.beginPath();
    mmCx.arc(r, r, r - 2, 0, Math.PI * 2);
    mmCx.clip();

    // Sfondo scuro della minimappa
    mmCx.fillStyle = '#181a1f';
    mmCx.fillRect(0, 0, sz, sz);

    const kmh = Math.abs(P[mode]?.S?.v || 0) * 3.6; if (mm.scelta >= 0) mm.liv = mm.scelta; else if (kmh > (mm.liv === 2 ? 38 : 46)) mm.liv = 2; else if (kmh > (mm.liv ? 9 : 14)) mm.liv = 1; else mm.liv = 0;
    mm.k += (MM[mm.liv].k - mm.k) * .08; if (Math.abs(mm.k / MM[mm.liv].k - 1) < .01) mm.k = MM[mm.liv].k; const scale = mm.k; // px per metro
    const rot = heading - Math.PI;
    mmCx.translate(r, r);
    mmCx.rotate(rot);
    { let l = MM.findIndex(q => q.k <= scale * 1.001); const t = mmTela(l < 0 ? 2 : l, pl, r, dpr), w = 2 * t.R * scale; mmCx.drawImage(t.cv, (t.x - t.R - pl.x) * scale, (t.z - t.R - pl.z) * scale, w, w); }

    // Percorso ancora da fare
    if (guida) { const R = guida.R; mmCx.strokeStyle = '#ffb84d'; mmCx.lineWidth = 4.5; mmCx.beginPath(); for (let d = guida.d, k = 0, F = Math.min(R.L, guida.d + 60 + r / scale * 1.6); d <= F; d += 3, k++) { const a = nav.libero(R, d); mmCx[k ? 'lineTo' : 'moveTo']((a[0] - pl.x) * scale, (a[1] - pl.z) * scale); } mmCx.stroke(); }
    mmCx.fillStyle = '#e8ecf2'; for (const l of segnali.luoghi) if (Math.hypot(l.x - pl.x, l.z - pl.z) < r / scale + 10) mmCx.fillRect((l.x - pl.x) * scale - 2.5, (l.z - pl.z) * scale - 2.5, 5, 5);

    if (legge.st.livello && attori && performance.now() % 700 < 460) for (const a of attori.volanti) { let x = (a.p.x - pl.x) * scale, y = (a.p.z - pl.z) * scale; const d = Math.hypot(x, y), m = r - 9; if (d > m) { x *= m / d; y *= m / d; } mmCx.fillStyle = '#5b9bff'; mmCx.beginPath(); mmCx.arc(x, y, 5, 0, 6.2832); mmCx.fill(); }      // pattuglie: puntini blu, anche fuori dal bordo
    // Icone officine sulla minimappa: B (Officina Bannella) e M (Mac O' Torso — Tuning & Detailing)
    for (const [o, ico, col] of [[bottega?.officina, 'B', '#f0561d'], [bottega?.tuning, 'M', '#1b5fc9']]) {
      if (!o?.posto) continue;
      let ox = (o.posto.x - pl.x) * scale, oy = (o.posto.z - pl.z) * scale;
      const d = Math.hypot(ox, oy), maxR = r - 11;
      if (d > 3500 * scale) continue; // sempre visibili sul bordo minimappa da tutta la città
      if (d > maxR) { ox = ox / d * maxR; oy = oy / d * maxR; }
      mmCx.save(); mmCx.translate(ox, oy); mmCx.rotate(-rot);
      mmCx.fillStyle = col; mmCx.strokeStyle = '#ffffff'; mmCx.lineWidth = 1.6;
      mmCx.beginPath(); mmCx.arc(0, 0, 7.5, 0, Math.PI * 2); mmCx.fill(); mmCx.stroke();
      mmCx.fillStyle = '#ffffff'; mmCx.font = '800 9.5px Barlow, sans-serif'; mmCx.textAlign = 'center'; mmCx.textBaseline = 'middle';
      mmCx.fillText(ico, 0, .5);
      mmCx.restore();
    }
    // Tappa attiva
    const tgt = partita?.nascosta ? null : route[mode]?.[prog[mode]];
    if (tgt) {
      let tx = (tgt.x - pl.x) * scale, ty = (tgt.z - pl.z) * scale;
      const td = Math.hypot(tx, ty);
      const maxR = r - 10;
      if (td > maxR) { tx = tx / td * maxR; ty = ty / td * maxR; }
      mmCx.fillStyle = '#ffb84d';
      mmCx.beginPath(); mmCx.arc(tx, ty, 5.5, 0, Math.PI * 2); mmCx.fill();
      mmCx.strokeStyle = '#181a1f'; mmCx.lineWidth = 1.5; mmCx.stroke();
    }

    mmCx.restore();

    // Freccia giocatore al centro (punta sempre verso l'alto)
    mmCx.save();
    mmCx.translate(r, r);
    mmCx.fillStyle = '#f5f7fa';
    mmCx.beginPath();
    mmCx.moveTo(0, -8); mmCx.lineTo(6, 7); mmCx.lineTo(0, 3.5); mmCx.lineTo(-6, 7);
    mmCx.closePath();
    mmCx.fill();
    mmCx.restore();

    // Indicatore Nord sul bordo
    mmCx.save();
    mmCx.translate(r, r);
    const nx = Math.sin(rot) * (r - 10), ny = -Math.cos(rot) * (r - 10);
    mmCx.fillStyle = '#e85d4a';
    mmCx.font = '700 10px Barlow, sans-serif';
    mmCx.textAlign = 'center'; mmCx.textBaseline = 'middle';
    mmCx.fillText('N', nx, ny);
    mmCx.restore();
  }

  const raggio = t => partita ? partita.raggio(t, REACH[mode][0]) : REACH[mode][0];
  function check(pl, dt) {
    const r = route[mode], t = r?.[prog[mode]];
    if (!t) return 0;
    clock[mode] += dt;
    const d = Math.hypot(pl.x - t.x, pl.z - t.z);
    if (d < raggio(t) && Math.abs(pl.y - t.y) < (mode === 'gatto' && !partita?.corso ? .55 : mode === 'drone' ? t.quota ? 11 : 200 : 2.6) && (!partita?.corso || partita.tappa(t, d, dt, P[mode].S.v))) {
      prog[mode]++;
      snd.hit(1500, .25, .35, 14); segnali.preso(); const era = meta; meta = null;
      if (partita?.arrivo(prog[mode], r.length)) { if (prog[mode] && prog[mode] < r.length) note((t.fa || 'Tappa') + ' ' + prog[mode] + ' di ' + r.length); return d; }
      if (prog[mode] >= r.length) {
        note(era ? 'Sei arrivato: ' + era.n : 'Percorso completato in ' + clock[mode].toFixed(1) + ' s');
        prog[mode] = 0; clock[mode] = 0;
        if (data) route[mode] = [];   // si gira liberi finché non si sceglie un’altra meta o una sfida
      } else note(LAB[mode] + ' ' + prog[mode] + ' di ' + r.length);
    }
    return d;
  }

  let nt, pausa = false, velato = false; let menuSu = false; const inPiedi = matchMedia('(orientation: portrait)'), dritto = () => touch && inPiedi.matches, zitto = () => { if (mode) snd.mute(pausa || velato || menuSu || dritto() || !$('snd').checked); };   // un posto solo decide se si sente: a menu aperto o finestra dietro, mai
  /** i comandi utili in quel momento, solo quando il gatto è davanti a un muro o sui tetti */
  let aiuto_ = '';
  function aiutoGatto(stato, salto, giu) {
    const k = stato + salto + giu; if (k === aiuto_) return; aiuto_ = k; const e = $('azioni'), tocco = document.body.classList.contains('touch') || document.documentElement.classList.contains('touch');
    const T = (tasto, dito, testo, forte) => `<span${forte ? ' class="forte"' : ''}><kbd>${tocco ? dito : tasto}</kbd>${testo}</span>`, S = testo => T('Spazio', 'Salto', testo, true);
    e.innerHTML = stato === 'muro' ? S('Arrampicati fino al tetto') : stato === 'sale' ? '<span>Su per il muro</span>' : stato === 'tetto' ? S({ tetto: 'Salta sull’altro tetto', giu: 'Scendi in strada', muro: 'Arrampicati più su' }[salto] || 'Salta') + (giu && salto !== 'giu' ? T('C', 'Clacson', 'Scendi in strada', true) : '') + T('WASD', 'Leva', 'Cammina') + T('Shift', 'Leva a fondo', 'Corri') + (tocco ? '' : T('V', '', 'Visuale')) : '';
    e.hidden = !stato;
  }
  let oraDetto = -1e9, dopoDetto = 0;
  /** Un proverbio dopo l'avviso del momento: mai più di uno al minuto, e mai sopra un altro avviso. */
  function dilla(tema, attesa = 2900) {
    if (performance.now() - oraDetto < 60000) return; oraDetto = performance.now();
    const primo = $('note').textContent; clearTimeout(dopoDetto); dopoDetto = setTimeout(() => { if ($('note').textContent === primo) note(detto(tema), 5200); }, attesa);
  }
  function note(t, ms = 2800) {
    $('note').textContent = t;
    $('note').style.opacity = 1;
    clearTimeout(nt);
    nt = setTimeout(() => $('note').style.opacity = 0, ms);
  }

  let pr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2, Math.max(1, Math.sqrt(2.4e6 / (innerWidth * innerHeight)))), prMax = pr, ridim = false;   // schermi densi: non oltre 2,4 milioni di punti
  function size() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    postfx.setSize(w, h, pr);
    cam.aspect = w / h;
    dust.m.uniforms.h.value = h * pr;
    cam.updateProjectionMatrix();
  }
  addEventListener('resize', size, on);
  size();

  // ---------- modalità & cambio istantaneo sul posto
  // scala della qualità: [livello degli effetti, risoluzione]. Si scende un gradino al secondo finché il gioco è fluido
  const SCALA = mobile ? [[0, 1], [1, 1], [2, .85], [3, .85], [3, .72], [4, .72], [5, .6]] : [[0, 1], [1, 1], [2, 1], [3, 1], [3, .85], [4, .85], [4, .72], [5, .72], [5, .6]];
  let gradino = 0;
  const applica = (g, subito) => {
    // Zoro: a quella velocità il dettaglio non si vede. Meno geometria, riflessi e ombre in cambio di fotogrammi regolari; la scia di movimento invece resta fitta
    const [l, k] = SCALA[g], z = inZoro; postfx.livello(z ? Math.max(l, 4) : l); postfx.o.mb.fitti = z ? mobile ? 8 : 14 : 0; if (Math.abs(pr - prMax * k) > .001) { pr = prMax * k; subito ? size() : ridim = true; }
    if (!navigator.webdriver) try { localStorage.setItem('viterbo-q', g); } catch { /* memoria non disponibile */ }
  };
  // si riparte dalla qualità trovata la volta scorsa, senza i primi secondi a scatti (le prove automatiche partono sempre piene)
  if (!navigator.webdriver) { let q = null; try { q = localStorage.getItem('viterbo-q'); } catch { /* idem */ } gradino = cl(q === null ? (mobile ? 2 : 1) : +q || 0, 0, SCALA.length - 1); if (gradino) applica(gradino, true); }
  if (qualitaScelta !== 'high') applicaQualita(qualitaScelta);
  let mode = null, expo = 1.0, acc = 0, last = 0, slow = 0, fast = 0, sunK = 1;
  // ---------- vibrazione e contachilometri
  const aptico = creaAptico(), colpo_ = snd.hit; snd.hit = (f, g, ...r) => { if (f <= 450 && g >= .22) aptico.colpo(g); return colpo_(f, g, ...r); };
  $('opz-aptico-l').hidden = !aptico.c; $('opz-aptico').checked = aptico.attivo; $('opz-aptico').onchange = e => { aptico.attivo = e.target.checked; if (e.target.checked) aptico.colpo(1); };
  const air_ = () => !!P[mode]?.S.air;
  // Cifre a rullo: quella dei cento metri scorre davvero, le altre scattano quando la precedente passa dal nove allo zero.
  const RULLI = 6, odo = $('odo-cifre'); odo.innerHTML = Array.from({ length: RULLI }, (_, i) => (i === RULLI - 1 ? '<i class="virgola">,</i>' : '') + `<b${i === RULLI - 1 ? ' class="dec"' : ''}><i>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].join('<br>')}</i></b>`).join(''); const rulli = [...odo.querySelectorAll('b > i')], scritto = [];
  function contaKm() {
    if (!memoria) return; const K = memoria.d.st.km, m = Object.values(K).reduce((a, b) => a + b, 0); let resto = m / 100;    // unità: cento metri
    for (let i = RULLI - 1; i >= 0; i--) { const u = 10 ** (RULLI - 1 - i), q = resto / u, n = Math.floor(q) % 10, sotto = i === RULLI - 1 ? q % 1 : Math.max(0, (resto % u) / u * 10 ** (RULLI - 1 - i) - (10 ** (RULLI - 1 - i) - 1)), y = Math.round((n + sotto) * 50) / 50; if (scritto[i] !== y) { scritto[i] = y; rulli[i].style.transform = `translateY(${(-y / 11 * 100).toFixed(3)}%)`; } }
    const id = P[mode].tipo || mode, k = (K[id] || 0) / 1000; dici('odo-mezzo', (MEZZI[id]?.nome || { piedi: 'A piedi', gatto: 'Gatto' }[id] || '') + ' ' + (k < 100 ? k.toFixed(1).replace('.', ',') : Math.round(k)) + ' km' + (mode === 'auto' && auto.A.danno.totale > .02 ? ' · danni ' + Math.round(auto.A.danno.totale * 100) + '%' : ''));
  }
  const HELP = touch ? {
    piedi: 'Pollice a sinistra per camminare, trascina a destra per guardarti intorno', moto: 'Pollice a sinistra per sterzare, gas e freno a destra', bici: 'Pollice a sinistra per sterzare, gas e freno a destra', auto: 'Pollice a sinistra per sterzare, gas e freno a destra', gatto: 'Pollice a sinistra per muoverti, salto sul cerchio luminoso', drone: 'Pollice a sinistra per girare, a destra avanti, indietro e quota'
  } : {
    piedi: 'A piedi: WASD per muoverti, Shift per correre (un tocco e continui), Spazio per saltare · clicca per guardarti intorno (Esc libera il mouse)',
    moto: 'Moto: WASD guida, Shift sport, Spazio impenna, V inquadratura larga · clicca per guardarti intorno',
    bici: 'WASD pedala o spinge, Shift corre (un tocco e continui), Spazio salta, V inquadratura larga · 1-6 cambia andatura',
    auto: 'Auto: WASD guida, Spazio freno a mano, Q/E marce, V inquadratura larga · clicca per guardarti intorno',
    gatto: 'Gatto: WASD muovi, Shift corri (un tocco e continui), Spazio salta sul cerchio luminoso o su per i muri fino ai tetti, C scende in strada, V visuale esterna · 1-6 cambia andatura',
    drone: 'Quadricottero: WASD vola e gira, Spazio sale, Shift scende, V inquadratura larga · la quota si tiene da sola, fino a 120 m'
  };

  function switchMode(m) {
    if (mode && mode !== m) {
      const wasAuto = mode === 'auto';
      // Trasferisce la posizione corrente sul punto strada libero più vicino (zero incastri nei muri!)
      if (tra) tra.lascia();
      const curPos = P[mode].pos.clone();
      const curHead = P[mode].heading ?? 0;
      if (wasAuto) { // si scende di fianco all'auto, mai sul tetto
        const c = V(curPos.x, 0, curPos.z), side = V(Math.cos(curHead), 0, -Math.sin(curHead));
        for (const e of [.93, 1.6, 2.4]) for (const d of [e + auto.mis.W / 2, -e - auto.mis.W / 2]) {
          const q = c.clone().addScaledVector(side, d);
          if (isClear(q.x, q.z, .45)) { P[m].place(appoggia(q.x, q.z, curPos.y), curHead); enter(m); return; }
        }
        const back = c.addScaledVector(V(Math.sin(curHead), 0, Math.cos(curHead)), -auto.mis.L / 2 - 1.7);
        P[m].place(appoggia(back.x, back.z, curPos.y), curHead);
        enter(m);
        return;
      }
      if (m === 'auto' || m === 'moto') {
        const nr = safeRoadPoint(curPos.x, curPos.z, m === 'auto');
        P[m].place(appoggia(nr.x, nr.z, curPos.y), nr.a);
      } else if (!isClear(curPos.x, curPos.z, 0.9)) {
        const nr = safeRoadPoint(curPos.x, curPos.z, false);
        P[m].place(appoggia(nr.x, nr.z, curPos.y), curHead);
      } else {
        P[m].place(appoggia(curPos.x, curPos.z, curPos.y), curHead);
      }
    }
    enter(m);
  }

  // l'auto del giocatore non resta in mezzo alla corsia: finché non la si usa sta nel posto libero più vicino
  let riposta = false;
  // La home: uno scorcio della città dal vivo, ogni volta un altro (scorci.js)
  const scorci = data && city.carta && city.project ? creaScorci({ city, quota: H }) : null, occhioC = V(), miraC = V(); scorci?.prossimo();
  if (scorci && aria.scelta === 'auto' && aria.stato !== 'sereno') aria.vai(Math.random() < .7 ? 'sereno' : 'velato', true);   // si apre col bel tempo; in gioco poi cambia da solo
  function copertina(dt) {
    if (scorci) scorci.passo(dt, occhioC, miraC, cam); else { const q = spawnP.moto || homeP, a = q.a || 0; occhioC.set(q.x - Math.sin(a) * 4, q.y + 1.9, q.z - Math.cos(a) * 4); miraC.set(q.x + Math.sin(a) * 3, q.y + 1.2, q.z + Math.cos(a) * 3); }
    camera.fissa(occhioC, miraC); return V(occhioC.x, H(occhioC.x, occhioC.z), occhioC.z);
  }
  function sistemaAuto(m, scesa) {
    if (!data) return;
    if (m === 'auto') { if (riposta && !mode && spawnP.auto) auto.place(V(spawnP.auto.x, spawnP.auto.y, spawnP.auto.z), spawnP.auto.a); riposta = false; return; }
    if (scesa || riposta) return; const p = auto.pos, t = (city.stalli || []).filter(s => !(city.centroLibero && s[3])).map(s => [Math.hypot(s[0] - p.x, s[1] - p.z), s]).sort((a, b) => a[0] - b[0])[0]; riposta = true;
    if (t && t[0] < 160 && auto.mis.L < 5.2) auto.place(V(t[1][0], H(t[1][0], t[1][1]), t[1][1]), t[1][2]); else auto.place(V(p.x - 700, H(p.x, p.z), p.z), 0);
  }
  /** Chi spinge e non si muove è incastrato: lo si rimette sulla via più vicina, girato nel verso di marcia. Se succede ancora, un po' più in là. */
  const fermoQui = { t: 0, x: 0, z: 0, versi: 0, ultimo: -1e9, m: null };
  function sblocca(dt) {
    const F = fermoQui; if (!mode || mode === 'gatto' || mode === 'drone' || !P[mode]?.pos) { F.t = 0; return; } const p = P[mode].pos, su = key.up || btn.gas || pad.y > .4, giu = key.dn || btn.brk || pad.y < -.4, spinge = su || giu || mode === 'piedi' && (key.lf || key.rt || Math.abs(pad.x) > .4);
    if (F.m !== mode || Math.hypot(p.x - F.x, p.z - F.z) > (mode === 'piedi' ? .45 : .8) || P[mode].cad?.attiva || partita?.corso?.esito) { F.m = mode; F.x = p.x; F.z = p.z; F.t = F.versi = 0; return; }
    if (!spinge) { F.t = Math.max(0, F.t - dt * .5); return; } F.t += dt; F.versi |= (su ? 1 : 0) | (giu ? 2 : 0) | (key.lf ? 4 : 0) | (key.rt ? 8 : 0);
    const coda = mode !== 'piedi' && life.traffico.vivi(p.x, p.z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < 6.5), prove = F.versi === 3 || F.versi > 6; if (F.t < (coda ? 14 : prove ? 2.2 : mode === 'piedi' ? 9 : 3.4)) return;
    const ancora = performance.now() - F.ultimo < 15000, q = safeRoadPoint(p.x, p.z, mode === 'auto', ancora ? 14 : 0), libera = k => { let d = 0; while (d < 14 && !city.solidAt(q.x + Math.sin(k) * d, q.z + Math.cos(k) * d)) d += .5; return d; }; let a = q.a + (q.r?.oneway < 0 ? Math.PI : 0); if (libera(a) < 7 && libera(a + Math.PI) > libera(a)) a += Math.PI; F.ultimo = performance.now(); F.t = F.versi = 0; P[mode].place(appoggia(q.x, q.z, p.y), a); F.x = q.x; F.z = q.z; note('Eri incastrato: sei di nuovo in strada');
  }
  const FRENO_ = document.querySelector('#btns [data-k=brk]').textContent;
  function enter(m) {
    sistemaAuto(m, mode === 'auto'); live.onenter?.(); if (memoria?.d && !navigator.webdriver) memoria.d.modo = m;
    snd.start();
    mode = m; zitto();
    if (!$('menu').hidden && scorci) { const q = P[m].pos; city.stream(q.x, q.z, 0, 'rapido'); }   // si arriva da un altro angolo della città: collisioni e sagome vicine subito, il resto nei frame seguenti senza bloccare il clic
    $('menu').hidden = true;
    $('hud').hidden = false;
    for (const k of KINEMATICS) {
      P[k].w.b.setEnabled(k === m);
      P[k].show(k === m);
      if (k === m) P[k].w.put(P[k].pos);
    }
    for (const b of document.querySelectorAll('#tabs [data-m]')) b.setAttribute('aria-pressed', b.dataset.m === m);
    const t = k => document.querySelector('#btns [data-k=' + k + ']');
    t('act').textContent = m === 'auto' ? 'A mano' : m === 'moto' ? 'Impenna' : m === 'drone' ? 'Sali' : 'Salto'; t('act').style.visibility = m === 'moto' && !MEZZI[moto.tipo].impenna || m === 'bici' && !MEZZI[bici.tipo].salto ? 'hidden' : '';
    t('run').textContent = m === 'moto' ? 'Sport' : m === 'drone' ? 'Scendi' : 'Corri';
    t('run').style.visibility = m === 'auto' ? 'hidden' : '';
    t('gas').style.visibility = t('brk').style.visibility = (m === 'gatto' || m === 'piedi') ? 'hidden' : '';
    t('gas').textContent = m === 'bici' ? MEZZI[bici.tipo].pedala ? 'Pedala' : MEZZI[bici.tipo].assist ? 'Gas' : 'Spingi' : m === 'drone' ? 'Avanti' : 'Gas'; t('brk').textContent = m === 'drone' ? 'Indietro' : FRENO_;
    $('osd').hidden = m !== 'gatto'; $('btns').dataset.modo = m;
    look.x = look.y = 0; camera.taglia(); $('btn-dove').hidden = !data;
    cam.near = (m === 'auto' || m === 'piedi') ? .12 : .025;
    note(m in CLASSI && m !== 'drone' && P[m].tipo !== { moto: 'naked', bici: 'ebike', auto: 'utilitaria' }[m] ? touch ? HELP[m] : MEZZI[P[m].tipo].nome + ': ' + HELP[m].split(': ').slice(1).join(': ').replace('WASD pedala', /skate|pattini|monopattino/.test(P[m].tipo) ? 'WASD muovi' : 'WASD pedala').replace(', Spazio impenna', MEZZI[P[m].tipo].impenna ? ', Spazio impenna' : '').replace(', Spazio salta', MEZZI[P[m].tipo].salto ? ', Spazio salta' : '') : HELP[m]);
  }

  const clk = () => {
    const m = Math.floor(day.h * 60);
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  };

  let lastHour = Math.floor(day.h), inZtl = false, contromano = false;
  async function openRealPhoto() {
    const box = $('real-photo');
    if (!box) return;
    if (!box.hidden) { box.hidden = true; return; }
    if (!city.unproject || !mode) { note('Foto stradali Panoramax disponibili sulla vera Viterbo'); return; }
    const pl = P[mode].pos;
    const [lat, lon] = city.unproject(pl.x, pl.z);
    $('rp-meta').textContent = 'Ricerca foto Panoramax a Viterbo…';
    box.hidden = false;
    try {
      const pic = await fetchNearestStreetPhoto(lat, lon);
      if (!pic) {
        $('rp-meta').textContent = 'Nessuna foto open entro 120 m da questo punto';
        return;
      }
      $('rp-img').src = pic.url;
      $('rp-meta').textContent = `${pic.source} · a ${pic.dist} m${pic.date ? ' · ' + pic.date : ''}`;
    } catch {
      $('rp-meta').textContent = 'Panoramax temporaneamente non raggiungibile';
    }
  }
  const btnPhoto = $('btn-photo'), rpClose = $('rp-close');
  if (btnPhoto) btnPhoto.onclick = () => { openRealPhoto(); btnPhoto.blur(); };
  if (rpClose) rpClose.onclick = () => { $('real-photo').hidden = true; };

  function menu() {
    if (document.pointerLockElement) document.exitPointerLock?.();
    tra?.lascia(); if (partita?.corso) partita.lascia(true); ricorda(); memoria.scrivi();
    if ($('real-photo')) $('real-photo').hidden = true;
    mode = null; segnali.nascondi(); apriDove(false); if (menuSu) apriMenu(false);
    live.onmenu?.();
    $('menu').hidden = false;
    $('hud').hidden = true;
    for (const k of KINEMATICS) { P[k].show(false); P[k].w.b.setEnabled(false); }
    cam.near = .15; scorci?.prossimo();
    snd.mute(true);
  }

  for (const b of document.querySelectorAll('button[data-m]')) b.onclick = () => { cambia(b.dataset.m); b.blur(); };
  $('back').onclick = menu;
  // telefono: menu a tutto schermo (il gioco aspetta), e solo in orizzontale
  const apriMenu = si => { menuSu = si; $('hud').classList.toggle('menu-su', si); $('btn-menu').setAttribute('aria-expanded', si); $('btn-menu').setAttribute('aria-label', si ? 'Chiudi il menu' : 'Menu di gioco'); if (si) { apriDove(false); for (const k in btn) btn[k] = 0; pad.x = pad.y = 0; const st = $('tabs-stato'); if (st) st.textContent = clk() + ' · ' + Math.floor(memoria.d.soldi || 0) + ' €'; } zitto(); };
  const orizzontale = async () => { if (!inPiedi.matches && document.fullscreenElement) return; try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* iPhone: decide chi lo tiene in mano */ } };
  if (touch) {
    $('btn-menu').onclick = () => apriMenu(!menuSu);
    const setPausaTouch = si => {
      pausa = si;
      const bp = $('btn-pausa');
      if (bp) { bp.classList.toggle('in-pausa', si); bp.setAttribute('aria-pressed', si); }
      const sp = $('sospeso');
      if (sp) { sp.textContent = 'In pausa: tocca per riprendere'; sp.hidden = !si; }
      if (si) { for (const k in btn) btn[k] = 0; pad.x = pad.y = 0; }
      zitto();
    };
    if ($('btn-pausa')) $('btn-pausa').onclick = e => { e.stopPropagation(); setPausaTouch(!pausa); };
    if ($('sospeso')) $('sospeso').onclick = () => { if (pausa) setPausaTouch(false); };
    if ($('btn-ripristina')) $('btn-ripristina').onclick = e => {
      e.stopPropagation();
      if (!mode) return;
      if (pausa) setPausaTouch(false);
      P[mode].reset?.();
      note('Ripristinato in strada');
    };
    $('tabs').addEventListener('click', e => { if (!e.target.closest('#btn-audio')) apriMenu(false); }, on);      // ogni scelta chiude, anche un tocco fuori dai tasti
    for (const [b, code] of [['btn-vista', 'KeyV'], ['btn-strada', 'KeyR']]) $(b).onclick = () => dispatchEvent(new KeyboardEvent('keydown', { code }));
    $('back').textContent = 'Schermata iniziale'; $('menu').addEventListener('click', e => { if (e.target.closest('#gioca, #signs button')) orizzontale(); }, on);
    $('gira-via').hidden = !(document.documentElement.requestFullscreen && screen.orientation?.lock); $('gira-via').onclick = orizzontale; inPiedi.addEventListener('change', zitto, on);
  }

  // ---------- partita: mezzi e abiti sbloccati, sfide, mappa scoperta
  const nebbia = data && city.carta ? creaNebbia(city, memoria) : null;
  const chiusa = m => !!partita && m in CLASSI && !CLASSI[m].some(partita.guida);
  function chiavi() { for (const b of document.querySelectorAll('button[data-m]')) { const c = chiusa(b.dataset.m); b.classList.toggle('chiusa', c); b.title = c ? 'Si sblocca vincendo una sfida' : ''; } }
  /** Il giocatore chiede un mezzo: se la classe è già in uso si passa alla variante successiva fra quelle sbloccate. */
  function cambia(m) {
    if (!partita || !(m in CLASSI)) { switchMode(m); return; }
    const L = CLASSI[m].filter(partita.guida), c = partita.corso; if (c && !c.esito && c.s.classe === m) { if (P[m].tipo !== c.s.mezzo) P[m].monta(c.s.mezzo); if (mode !== m) switchMode(m); return; }
    if (!L.length) { const sq = CLASSI[m].find(partita.ha), t = sq ? MEZZI[sq].nome + ' sotto sequestro: torna fra ' + legge.manca(sq) : NOME_CLASSE[m] + ': si sblocca vincendo una sfida'; if (mode) { note(t + (touch ? '' : ' (tasto L)')); snd.hit(220, .2, .16, 2); } else $('invito').textContent = 'Questo lo vinci con una sfida.'; return; }
    if (mode === m && L.length > 1) { scegli(L[(L.indexOf(P[m].tipo) + 1) % L.length]); return; } if (!L.includes(P[m].tipo)) P[m].monta(L.includes(scelte[m]) ? scelte[m] : L[0]); switchMode(m);
  }
  /** Dal garage o come premio: si usa subito. */
  async function scegli(id, sali = false) {
    if (MEZZI[id]) { const m = MEZZI[id].classe; P[m].monta(id); memoria.d.scelte[m] = id; if (sali || mode === m) { if (mode !== m) switchMode(m); else enter(m); } }
    else { if (PERSONE[id]) { gente[id] ||= await caricaPersona(id); memoria.d.scelte.persona = id; } else memoria.d.scelte.abito = id; for (const k of ['piedi', 'moto', 'bici']) P[k].vesti(); if (mode) P[mode].show?.(true); }
    memoria.tocca(300); chiavi();
  }
  /** Porta il giocatore al punto di partenza di una sfida, rivolto verso la prima tappa. */
  function porta(m, a, t) {
    let x = a.x, z = a.z, h = Math.atan2(t.x - x, t.z - z); const R = m === 'drone' ? null : nav.calcola(m, a.x, a.z, t.x, t.z); city.stream(x, z, 0, 'rapido'); world.step(events);
    if (R) for (let d = 0; d < Math.min(60, R.L * .5); d += 4) { const p = nav.libero(R, d + .5), q = nav.punto(R, d + 5), k = nav.punto(R, d + .5), yaw = Math.atan2(q[0] - k[0], q[1] - k[1]); if (m === 'auto' ? ingombro(p[0], p[1], yaw) || inSosta(p[0], p[1], 1.2) : inSosta(p[0], p[1], .5) || city.solidAt(p[0], p[1])) continue; x = p[0]; z = p[1]; h = yaw; break; }
    const r = city.nearRoad(x, z), y = quota(x, z, (city.quota || H)(x, z, r?.r) + .5); if (mode !== m) enter(m); spawnP[m] = Object.assign(V(x, y, z), { a: h }); riposta = m !== 'auto' && riposta; P[m].place(V(x, y, z), h); homeP.set(x, y, z); enter(m); nebbia.scopri(x, z);
  }
  attori = data ? creaAttori({ city, H, nav, traffico: life.traffico, fleet, stili: STYLES, ingombro: creaIngombri(city, { giardini, lampioni: lampioni?.tutti, H }), scene, world, RAPIER, luoghi: () => segnali.luoghi, massimo: mobile ? 2 : 3 }) : null;
  cortile = data ? autoDellaQuestura({ scene, H, world, RAPIER }) : null;
  if (nebbia) {
    const suoni = { si: [[880, 0], [1175, 110], [1568, 220], [2093, 330]], no: [[330, 0], [220, 160]], scatto: [[2600, 0], [1500, 70]], distintivo: [[1568, 0], [2093, 120]] }, ritratti = new Map(); let mostrato = 0;
    const stato = () => { const p = mode ? P[mode].pos : homeP, l = guida && !partita.nascosta ? (() => { const L = []; for (let d = guida.d; d <= guida.R.L; d += 8) L.push(nav.punto(guida.R, d)); return [L]; })() : null; return { io: { x: p.x, z: p.z, a: mode ? P[mode].heading ?? 0 : 0 }, linea: l, fatte: mode ? prog[mode] : 0 }; };
    partita = creaPartita({
      legge, memoria, nebbia, city, nav, H, segnali, nota: note, incassa: n => bottega?.incassa(n), modo: () => mode, variante: c => P[c].tipo, porta,
      suono: k => { aptico.evento(k); for (const [f, t] of suoni[k]) setTimeout(() => snd.hit(f, .22, .3, 12), t); },
      monta(c, id) { P[c].monta(id); }, ora: h => { const a = day.adesso; day.set(h); day.adesso = a; }, pioggia(si) { aria.forza(si ? 'pioggia' : aria.stato === 'pioggia' ? 'schiarita' : aria.stato); },   // durante una sfida il tempo non cambia: i tempi restano confrontabili
      tappe(m, l) { route[m] = l.map(t => Object.assign(V(t.x, quota(t.x, t.z, (city.quota || H)(t.x, t.z, city.nearRoad(t.x, t.z)?.r) + .5), t.z), { ...t })); for (const q of route[m]) { q.y ??= H(q.x, q.z); if (q.quota) q.y = H(q.x, q.z) + q.quota; } prog[m] = 0; clock[m] = 0; meta = null; },
      sguardo: () => ({ p: cam.position, f: cam.getWorldDirection(tmpF) }), fine(s, e) { note(e.ok ? 'Sfida completata!' : e.perche); setTimeout(() => partita.corso?.s === s && plancia.risultato(s, e), e.ok ? 1100 : 1600); },
      restituisci(salta) { aria.forza(null); for (const m in CLASSI) if (m !== salta && (mode === m || m === 'auto' && P.auto.A.G.visible) && !partita.guida(P[m].tipo)) { const L = CLASSI[m].filter(partita.guida); if (L.length) { P[m].monta(L.includes(scelte[m]) ? scelte[m] : L[0]); if (mode === m) enter(m); } else if (mode === m) switchMode('piedi'); } },
      scena(s) { attori.vuota(); if (!s) { sirena = false; return; } if (s.urgente) sirena = true; if (s.scena) attori.monta(s.scena, P[s.classe].pos, P[s.classe].heading ?? 0); },
      compagni(p) { const q = attori.guida(p), r = q && route[mode]?.[prog[mode]]; if (r && (r.preda || r.corteo && !q.arrivato) && Math.hypot(r.x - q.x, r.z - q.z) > (r.preda ? 22 : 1e9)) { route[mode] = route[mode].slice(); route[mode][prog[mode]] = Object.assign(V(q.x, q.y, q.z), { n: r.n, fa: r.fa, preda: r.preda }); } return q; },
      avviso(b) { if (!mode || pausa || performance.now() < mostrato) return false; const e = $('premio'); e.querySelector('b').textContent = b.sigla; e.querySelector('strong').textContent = b.nome; e.querySelector('small').textContent = b.come; e.classList.add('su'); mostrato = performance.now() + 4600; setTimeout(() => e.classList.remove('su'), 3900); for (const [f, t] of suoni.distintivo) setTimeout(() => snd.hit(f, .2, .4, 14), t); return true; }
    });
    bottega = creaBottega({ memoria, partita: () => partita, plancia: () => plancia, city, nota: note, danno: () => auto.danno, ripara: () => auto.danno.ripara(), ricarica: () => bici.ricarica(), scopri: (x, z, r) => nebbia.scopri(x, z, r), scegli, rimonta(id) { const m = MEZZI[id].classe; if (m === 'auto') P.auto.rifai?.(id); else if (P[m].tipo === id) P[m].monta(id); }, inUso: () => mode ? P[mode].tipo || null : null,
      ignoto() { const p = mode ? P[mode].pos : homeP; return segnali.luoghi.filter(l => !nebbia.visto(l.x, l.z)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; } });
    plancia = creaPlancia({ legge, elabora: () => { const o = bottega.officina; return o && { n: o.n, x: o.posto.x, z: o.posto.z }; }, tuning: () => { const o = bottega.tuning; return o && { n: o.n, x: o.posto.x, z: o.posto.z }; }, vaiSubito(p) { if (!p) return; const m = mode || 'auto', r = city.nearRoad(p.x, p.z, q => q.car && q.kind !== 'steps') || city.nearRoad(p.x, p.z); const x = r ? r.x : p.x, z = r ? r.z : p.z, h = r ? r.a : 0; city.stream(x, z, 0, 'rapido'); const y = quota(x, z, (city.quota || H)(x, z, r?.r) + .5); P[m].place(V(x, y, z), h); homeP.set(x, y, z); nebbia.scopri(x, z, 110); note('Arrivato a ' + p.n); }, danno: () => auto.danno, ripara() { auto.danno.ripara(); note('Auto come nuova'); },
      memoria, nebbia, partita, segnali, nav, city, stato, nota: note, scegli, vernici, telaio: () => telaioDi(),
      vernicia(id, s) { if (s) vernici[id] = s; else delete vernici[id]; for (const k of [...ritratti.keys()]) if (k === id) ritratti.delete(k); const G = telaioDi(); if (G) vernicia(G, vernici[id]); memoria.tocca(300); }, inUso: () => mode ? P[mode].tipo || null : null,
      pausa(si) { pausa = si; for (const k in key) key[k] = 0; for (const k in btn) btn[k] = 0; pad.x = pad.y = 0; if (si) document.exitPointerLock?.(); zitto(); },
      meta(p) { const v = mode === 'auto' || mode === 'moto', r = city.nearRoad(p.x, p.z, q => (!v || q.car) && q.kind !== 'steps'); if (!r) return false; const n = nebbia.visto(p.x, p.z) ? p.n : 'Punto da scoprire'; meta = { n }; route[mode] = [Object.assign(V(r.x, quota(r.x, r.z, (city.quota || H)(r.x, r.z, r.r) + .5), r.z), { n })]; prog[mode] = 0; clock[mode] = 0; note('Si va a ' + n); return true; },
      /** Ritratto in miniatura del mezzo o del personaggio, disegnato con lo stesso motore mentre il gioco è in pausa. */
      modo: () => mode,
      /** Miniatura già pronta: indirizzo e, se il mezzo è riverniciato, il segno che va ridisegnato. */
      foto: id => MEZZI[id] ? { url: `${import.meta.env?.BASE_URL ?? '/'}assets/miniature/${id}.webp`, tinta: !!vernici[id] } : id === 'piedi' ? (PERSONE[scelte.persona]?.tratti ? null : { url: `${import.meta.env?.BASE_URL ?? '/'}assets/miniature/${scelte.persona}.webp` }) : (PERSONE[id] ? !PERSONE[id].tratti && (scelte.abito === 'quotidiano' || !ABITI[scelte.abito]) : ABITI[id] && scelte.persona === 'uomo1') ? { url: `${import.meta.env?.BASE_URL ?? '/'}assets/miniature/${id}.webp` } : null,
      ritratto(id, cv) {
        const cotta = MEZZI[id] ? !vernici[id] : PERSONE[id] ? !PERSONE[id].tratti && (scelte.abito === 'quotidiano' || !ABITI[scelte.abito]) : ABITI[id] && scelte.persona === 'uomo1';
        if (cotta && !ritratti.has('foto ' + id)) { const im = new Image(); im.src = `${import.meta.env?.BASE_URL ?? '/'}assets/miniature/${id}.webp`; return im.decode().then(() => { ritratti.set('foto ' + id, im); return this.ritratto(id, cv); }, () => { ritratti.set('foto ' + id, null); return this.ritratto(id, cv); }); }      // le immagini pronte arrivano subito; se una manca si disegna sul momento
        const pronta = cotta && ritratti.get('foto ' + id); if (pronta) { cv.width = pronta.naturalWidth; cv.height = pronta.naturalHeight; cv.getContext('2d').drawImage(pronta, 0, 0); return true; }
        const chiave = id + (MEZZI[id] ? '' : scelte.persona + scelte.abito); let img = ritratti.get(chiave);
        if (!img && id === 'gatto') { const G = micio.G, pa = G.parent, ps = G.position.clone(), qs = G.quaternion.clone(), vs = G.visible, g = new THREE.Group(); G.position.set(0, 0, 0); G.quaternion.identity(); G.visible = true; g.add(G); img = fotografa({ g, h: .4, l: .62 }); pa ? pa.add(G) : g.remove(G); G.position.copy(ps); G.quaternion.copy(qs); G.visible = vs; ritratti.set(chiave, img); }
        if (!img && PERSONE[id] && !gente[id]) return caricaPersona(id).then(() => this.ritratto(id, cv));
        if (!img && leggere.has(MEZZI[id]?.corpo)) return dettaglia(MEZZI[id].corpo).then(() => this.ritratto(id, cv), () => false);
        if (!img) { const o = modellino(id); if (!o) return false; img = fotografa(o); ritratti.set(chiave, img); }
        cv.width = img.width; cv.height = img.height; cv.getContext('2d').drawImage(img, 0, 0); return true;
      }
    });
    for (const [b, t] of [['btn-mappa', 'mappa'], ['btn-sfide', 'sfide'], ['btn-garage', 'garage'], ['btn-comandi', 'comandi']]) $(b).onclick = e => { e.currentTarget.blur(); plancia.apri(t); };
  } else for (const b of ['btn-mappa', 'btn-sfide', 'btn-garage', 'btn-comandi']) $(b).hidden = true;
  // modellini per i ritratti: una scena a parte, luce da studio
  let studio = null;
  /** Il telaio che si sta guidando, se ha lamiera da verniciare. */
  function telaioDi() { const p = mode && P[mode], G = mode === 'auto' ? p.A.G : mode === 'moto' ? p.M.G : mode === 'bici' ? p.E.G : mode === 'drone' ? p.M.G : null; return G && verniciabile(G) ? G : null; }
  const modellino = id => { const o = modellinoGrezzo(id); if (o && MEZZI[id]) vernicia(o.g, vernici[id]); return o; };
  function modellinoGrezzo(id) {
    const m = MEZZI[id]; if (id === 'quadri') { const o = droneModel(); o.gira(0, 0); return { g: o.G, h: 2.1, l: 4.6 }; } if (m?.classe === 'auto') { const o = corpoAuto(id, m), S = misure(m.corpo); o.wheels.forEach((w, i) => { const a = i < 2; w.position.set(S.uno && a ? 0 : (i % 2 ? 1 : -1) * S.track, S.R - .57, a ? S.wf : S.wr); o.G.add(w); }); o.G.position.y = .57; const g = new THREE.Group(); g.add(o.G); return { g, h: S.H, l: S.L }; }
    if (PERSONE[id] && !gente[id]) return null; const pId = PERSONE[id] ? id : scelte.persona, ab = ABITI[id] || veste(), p = MEZZI[id] ? io() : fascia(makePerson(gente[pId], { tinte: tintePersona(pId, ab), aspetto: ab.aspetto || {}, tratti: PERSONE[pId]?.tratti || null }), ab);
    if (m) { const o = m.classe === 'moto' ? motoDi(id, p) : telaioBici(id, p); if (id === 'skate' || id === 'pattini') o.G.traverse(q => { if (q.geometry?.type === 'SphereGeometry') q.visible = false; }); if (id === 'pattini') return { g: o.G, h: 1.9, l: .9 }; p.G.visible = !!self.__pilota; /* in vetrina si guarda il mezzo, non chi lo guida */ return { g: o.G, h: 1.75, l: 1.9 }; } const g = new THREE.Group(); g.add(p.G); for (let i = 0; i < 12; i++) p.animate(0, 0, false, .05, 1 + i * .05); return { g, h: 1.85, l: .8 };
  }
  /** Sala di posa: pannelli luminosi che scorrono sulla lamiera, fondo sfumato e ombra a terra. Le miniature già pronte in assets/miniature nascono da qui (tools/miniature.mjs). */
  function sala() {
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, 1.6, .1, 80), E = new THREE.Scene(), luce = (x, y, z, w, hh, k, col = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, .6, 0); E.add(m); };
    if (mobile && scene.environment) s.environment = scene.environment;
    else { E.background = new THREE.Color(0x23272e); luce(0, 9, 1, 5, 12, 9); luce(9, 3.4, 4, 3, 7, 7, 0xfff0dc); luce(-9, 3, 2, 2.4, 8, 5, 0xcfe0ff); luce(2, 2.6, 10, 9, 1.2, 5); luce(0, -6, 0, 30, 30, .12, 0x9a8f82); const pm = new THREE.PMREMGenerator(renderer); s.environment = pm.fromScene(E, .015).texture; pm.dispose(); }
    const tela = (f, w = 512, hh = 320) => { const o = document.createElement('canvas'); o.width = w; o.height = hh; f(o.getContext('2d'), w, hh); const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; return t; };
    s.background = tela((x, w, hh) => { const g = x.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#1b2027'); g.addColorStop(.56, '#3a424d'); g.addColorStop(.64, '#2a3038'); g.addColorStop(1, '#14171c'); x.fillStyle = g; x.fillRect(0, 0, w, hh); const r = x.createRadialGradient(w * .5, hh * .5, 0, w * .5, hh * .5, w * .5); r.addColorStop(0, 'rgba(226,190,140,.26)'); r.addColorStop(1, 'rgba(226,190,140,0)'); x.fillStyle = r; x.fillRect(0, 0, w, hh); });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tela((x, w, hh) => { x.scale(w / hh, 1); const r = x.createRadialGradient(hh / 2, hh / 2, hh * .12, hh / 2, hh / 2, hh * .5); r.addColorStop(0, 'rgba(4,5,7,.92)'); r.addColorStop(.55, 'rgba(4,5,7,.62)'); r.addColorStop(1, 'rgba(4,5,7,0)'); x.fillStyle = r; x.fillRect(0, 0, hh, hh); }, 256, 256) })); o.position.y = .004;
    const a = new THREE.DirectionalLight(0xfff0dc, 2.1), b = new THREE.DirectionalLight(0xbfd4ff, 1.5); a.position.set(4, 6, 5); b.position.set(-5, 4, -5); s.add(o, a, b); return { s, c, o };
  }
  function fotografa({ g, h, l }, w = 480, hh = 300, nitido = 1, gira = 0) {
    studio ||= sala(); const { s: SC, c: K, o: ombra } = studio, figura = h > 1.8 && l < 1; SC.environmentIntensity = 1; SC.add(g); const B = new THREE.Box3(); g.updateMatrixWorld(true); g.traverseVisible(m => { if (m.isMesh && !figura) { const q = m.geometry; q.boundingBox || q.computeBoundingBox(); if (m.isSkinnedMesh) return; B.union(q.boundingBox.clone().applyMatrix4(m.matrixWorld)); } }); const ok = !B.isEmpty() && B.max.y - B.min.y < 6, M = B.getCenter(new THREE.Vector3()), D = B.getSize(new THREE.Vector3()); if (!ok) { M.set(0, h / 2, 0); D.set(.8, h, l); }
    ombra.scale.set(D.x * 1.75, 1, D.z * 1.42); ombra.position.set(M.x, .004, M.z); ombra.visible = true; const a = (figura ? .25 : .74) + gira, alto = figura ? .1 : .17, L = Math.abs(D.z * Math.sin(a)) + Math.abs(D.x * Math.cos(a)), d = Math.max(L / K.aspect, D.y * 1.12 + Math.abs(D.x) * alto) / 2 / Math.tan(K.fov * Math.PI / 360) * 1.13 + D.x * .4; K.position.set(M.x + Math.sin(a) * d, M.y + d * alto, M.z + Math.cos(a) * d); K.lookAt(M.x, M.y * .96, M.z); K.updateProjectionMatrix();
    const W = w * nitido, HH = hh * nitido, S = renderer.getSize(new THREE.Vector2()), q = renderer.getPixelRatio(), vp = renderer.getViewport(new THREE.Vector4()), e = renderer.toneMappingExposure, tm = renderer.toneMapping, ac = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(null); renderer.setPixelRatio(1); renderer.setSize(W, HH, false); renderer.toneMappingExposure = 1; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.render(SC, K);
    const o = document.createElement('canvas'); o.width = w; o.height = hh; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(renderer.domElement, 0, 0, w, hh); renderer.toneMapping = tm; renderer.setPixelRatio(q); renderer.setSize(S.x, S.y, false); renderer.setViewport(vp); renderer.toneMappingExposure = e; renderer.autoClear = ac; SC.remove(g); g.traverse(m => { if (m.isMesh && !m.isSkinnedMesh) m.geometry.dispose?.(); }); return o;
  }
  /** La prossima volta si riparte da qui. */
  function ricorda() { if (!mode || !nebbia || navigator.webdriver) return; const p = P[mode].pos; if (nebbia.visto(p.x, p.z)) memoria.d.dove = { x: Math.round(p.x), z: Math.round(p.z), n: city.nearRoad(p.x, p.z, q => q.n)?.r.n || '' }; }
  memoria.primaDiSalvare(ricorda);
  chiavi();
  // Audio: lo stesso interruttore nel menu e nella schermata di gioco (pulsante o tasto U)
  const audio = si => { $('snd').checked = si; zitto(); $('btn-audio').setAttribute('aria-pressed', si); $('btn-audio').innerHTML = (si ? 'Audio sì' : 'Audio no') + '<span class="k"> (U)</span>'; try { localStorage.setItem('viterbo-audio', si ? '1' : '0'); } catch { /* memoria non disponibile */ } };
  try { audio(localStorage.getItem('viterbo-audio') !== '0'); } catch { audio(true); }
  $('snd').onchange = e => audio(e.target.checked);
  // Motore o città: lo stesso cursore nelle opzioni e nella schermata dei comandi
  const cursori = [...document.querySelectorAll('.bilancia input')], equilibra = v => { snd.equilibra(v / 100); for (const q of cursori) { q.value = v; q.setAttribute('aria-valuetext', v < -5 ? 'più motore' : v > 5 ? 'più città' : 'in equilibrio'); } try { localStorage.setItem('viterbo-bilancia', v); } catch { /* memoria non disponibile */ } };
  for (const q of cursori) { q.oninput = () => equilibra(+q.value); q.ondblclick = () => equilibra(0); } try { equilibra(+localStorage.getItem('viterbo-bilancia') || 0); } catch { equilibra(0); }
  $('btn-audio').onclick = e => { audio(!$('snd').checked); e.currentTarget.blur(); };
  // Dove andiamo?
  function apriDove(si) {
    if (si) caricaIndirizzi(); $('dove').hidden = !si; $('btn-dove').setAttribute('aria-expanded', si); if (!si) { $('dove-nome').blur(); return; } if (document.pointerLockElement) document.exitPointerLock?.(); for (const k in key) key[k] = 0;
    const p = P[mode].pos; $('dove-vicini').replaceChildren(...[...segnali.luoghi].filter(l => Math.hypot(l.x - p.x, l.z - p.z) > 40).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 7).map(l => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = l.n; b.onclick = () => { if (vaiA(l.n)) apriDove(false); }; return b; })); $('dove-nome').value = ''; if (!mobile) $('dove-nome').focus();
  }
  $('btn-dove').onclick = e => { apriDove($('dove').hidden); e.currentTarget.blur(); };
  if ($('dove-chiudi')) $('dove-chiudi').onclick = () => apriDove(false);
  // mentre si scrive: vie e civici che corrispondono, al posto dei luoghi vicini
  $('dove-nome').oninput = async e => { await caricaIndirizzi(); const t = e.target.value; if (t.trim().length < 3) return; const L = cercaIndirizzo(t, 6); if (!L.length) return; $('dove-vicini').replaceChildren(...L.map(q => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = q.n; b.onclick = () => { if (q.chiesto) { if (versoCivico(q)) apriDove(false); } else { $('dove-nome').value = q.via + ' '; $('dove-nome').focus(); } }; return b; })); };
  $('dove').onsubmit = e => { e.preventDefault(); if (vaiA($('dove-nome').value)) apriDove(false); else note('Nessun luogo con questo nome'); };
  $('dove').onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); apriDove(false); } };
  for (const k of ['percorso', 'luoghi']) $('opz-' + k).onchange = e => { opz[k] = e.target.checked; };
  const soste = $('soste'); // mezzi in sosta in centro: la scelta resta memorizzata
  if (soste && city.sosteCentro) {
    try { soste.checked = localStorage.getItem('viterbo-soste') !== '0'; } catch { /* memoria non disponibile */ }
    city.sosteCentro(soste.checked);
    soste.onchange = () => { city.sosteCentro(soste.checked); try { localStorage.setItem('viterbo-soste', soste.checked ? '1' : '0'); } catch { /* idem */ } const l = mode && P[mode].pos; if (l) for (const a of parked) { const t = a.b.translation(); if (!soste.checked && city.inCentro?.(t.x, t.z)) a.b.setTranslation({ x: t.x - 600, y: t.y, z: t.z }, true); } };
  }

  const idle = { x: 0, gas: 0, brk: 0, y: 0, act: 0, run: 0 };
  let tick = 0;

  function physics() {
    const I = mode ? inp() : idle;
    if (tra?.viaggio) tra.porta(); else if (taxi?.viaggio) { /* guida il taxi */ } else { if (KINEMATICS.includes(mode)) P[mode].step(I); sblocca(DT); }
    // Passo fisso: 60 Hz per chi cammina, 120 Hz (o altro, dal banco prova) finché l'auto è in moto
    const on = mode === 'auto', n = on || auto.sveglia ? sim.hz / 60 : 1, h = DT / n;
    if (zoro?.st.attivo && mode !== zoroIn) spegniZoro(); if (zoroIn === 'moto') rimaterializza();
    attori?.passo(DT); world.timestep = h; auto.begin(); { const b = urti.prima(DT, zoro?.st.attivo || solida && zoroIn === 'moto' ? null : gioca()); if (b) reato('urto', b); if (b && mode !== 'auto') P[mode].botta?.(b * .85); }
    for (let s = 0; s < n; s++) {
      bambole.prima(h); auto.step(on ? I : idle, on, h, s === 0);
      for (const a of parked) if (!a.b.isSleeping()) a.vc.updateVehicle(h, undefined, undefined, c => c.parent()?.handle !== a.b.handle);
      world.step(events);
      auto.after(); auto.urtata(h);
      events.drainContactForceEvents(urto);
    }
    urti.dopo(DT); bambole.dopo(DT);
    tick++;
  }
  let ultimo = 0;
  /** Ingombro e velocità di chi gioca: serve a chi guida e cammina attorno, e agli urti. */
  const GI = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, hw: .3, hl: .3, mezzo: false };
  function gioca() {
    if (!mode || mode === 'gatto' || mode === 'drone' && drone.S.quota > 2.2 || tra?.viaggio) return null; const p = P[mode].pos, a = P[mode].heading ?? 0; GI.mezzo = mode !== 'piedi'; const q = mode === 'auto' ? null : MEZZI[P[mode].tipo]; GI.massa = q?.massa || 0; GI.peso = mode === 'auto' ? auto.sim.P.mass : GI.massa; if (mode === 'auto') { GI.hw = auto.mis.W / 2 - .045; GI.hl = auto.mis.L / 2 - .11; } else { [GI.hw, GI.hl] = q?.lati || [.28, .28]; if (q) GI.hw *= .72; }     // il manubrio passa sopra i cofani e gli specchi: conta la sagoma di gambe e telaio
    GI.magico = !!zoro?.st.attivo; GI.due = !!q; GI.x = p.x; GI.z = p.z; GI.y = mode === 'auto' ? p.y - .57 : p.y; GI.yaw = a;
    if (mode === 'auto') { const l = auto.A.b.linvel(); GI.vx = l.x; GI.vz = l.z; } else { const v = GI.mezzo ? P[mode].velocita : P[mode].S.v; GI.vx = Math.sin(a) * v; GI.vz = Math.cos(a) * v; } return GI;
  }
  const altri = () => { const o = urti.tutti.slice(); for (const a of [...parked, ...(mode && mode !== 'auto' ? [auto.A] : [])]) { const t = a.b.translation(), r = a.b.rotation(); o.push({ x: t.x, z: t.z, yaw: 2 * Math.atan2(r.y, r.w), vx: 0, vz: 0, hw: auto.mis.W / 2, hl: auto.mis.L / 2 - .09 }); } if (attori) for (const q of attori.ost()) o.push(q); return o; };
  life.eventi = {
    contromano(x, z) { if (!mode) return; const p = P[mode].pos; if (Math.hypot(x - p.x, z - p.z) < 60) note('Attenzione: un anziano ha sbagliato strada e arriva contromano'); },
    clacson(x, z, i) { if (!mode) return; const p = P[mode].pos, d = Math.hypot(x - p.x, z - p.z); if (d < 70) snd.clacson(i, 1 / (1 + d * d / 140), life.traffico.auto.find(c => c.id === i)?.v.style || ''); },
    lancia(M, d, dir) { const R = bambole.lancia(M, d); return R; },
    trascina(dt) { if (mode === 'auto') { const l = auto.A.b.linvel(), v = Math.hypot(l.x, l.z) || 1, k = -MASSA * 9.81 * .62 * dt / v; auto.A.b.applyImpulse({ x: l.x * k, y: 0, z: l.z * k }, true); } else P[mode].velocita *= Math.exp(-dt * 3); },
    investito(e, v) { // niente sangue: il passante cade e si rialza; chi guida sente il colpo
      snd.hit(150, Math.min(.8, .2 + v * .05), .16, .8, 'lowpass'); if (mode === 'auto') { auto.hit(v * 2600); const l = auto.A.b.linvel(), k = -MASSA * auto.sim.P.mass / (auto.sim.P.mass + MASSA) * .85; auto.A.b.applyImpulse({ x: l.x * k, y: 0, z: l.z * k }, true); } else P[mode].botta?.(scambio(v, GI.massa || 90).perso * .85); partita?.urto();
      note('Hai urtato un passante: rallenta'); reato('passante', v); dilla('urto');
    }
  };
  function urto(e) {
    if (time.value - ultimo < .07) return;               // un suono d'urto alla volta: crearne uno per contatto costava ~6 ms a fotogramma
      const f = e.totalForceMagnitude(), h = [e.collider1(), e.collider2()], car = h.includes(auto.A.c.handle);
      if (tick < 150) return;
      if (car || f > 150) ultimo = time.value;
      if (car) { auto.hit(f); if (f > 14000 * auto.sim.P.mass / 1080 && Math.abs(auto.S.v) > 1) partita?.urto(); snd.urto(f); if (f > 40000) aptico.colpo(Math.min(.9, f / 60000));
        // schegge d'intonaco e polvere nel punto esatto del contatto
        const v = Math.abs(auto.S.v); if (f > 12000 && v > 1.5) { const a = world.getCollider(h[0]), b = world.getCollider(h[1]); if (a && b) world.contactPair(a, b, m => { if (!m.numSolverContacts()) return; const q = m.solverContactPoint(0), n = Math.min(5, 1 + f / 25000 | 0); if (q) for (let i = 0; i < n; i++) dust.emit(V(q.x, q.y, q.z), V((Math.random() - .5) * 2.4, .6 + Math.random() * 1.6, (Math.random() - .5) * 2.4), i % 2 ? 'fumo' : 'polvere', 1, V()); }); } }
      else if (f > 150) snd.hit(1100, Math.min(.35, f / 4500), .1, 2.5);
  }

  let giroM = 0, inVolo = 0, lontano = 0;
  const mix = (a, b, t) => a + (b - a) * t;
  function shade(p, dt) {
    if (tick % 8 === 0) {
      const ex = mode === 'auto' ? auto.A.b : mode ? P[mode].w.b : undefined;
      const h = world.castRay(new RAPIER.Ray({ x: p.x, y: p.y + 1, z: p.z }, KEY), 70, true, undefined, undefined, undefined, ex, c => !city.velo?.has(c.handle));
      sunK = h ? 0 : 1;
    }
    const oc = city.occ(p.x, p.z), dk = day.dark;
    const t = mix(
      mix((sunK ? .92 : 1.22) + (1 - oc) * (mode === 'gatto' ? .75 : .45), 1.65, cl((6 - day.alt) / 9, 0, 1)),
      (mode === 'gatto' ? 2.8 : 2.35) - day.lampAt(p.x, p.z) * .9,
      dk
    );
    expo = damp(expo, t * (1 - .16 * inVolo * (1 - dk)), t > expo ? 1.2 : 2.4, dt);
    renderer.toneMappingExposure = expo;
    const e = cl(.3 + oc * .85, 0, 1);
    for (const m of auto.A.m.mats) m.envMapIntensity = city.occ(auto.pos.x, auto.pos.z) * .8 + .25;
    if (mode && P[mode].M?.mats) for (const m of P[mode].M.mats) m.envMapIntensity = e;
    return oc;
  }

  let giaX = 0, giaZ = 0, corsaX = 0, corsaZ = 0, lavoro = 8;
  function frame(dt, draw = true) {
    time.value += dt;
    dt = Math.min(dt, mode === 'auto' ? .067 : .085);      // camera e fisica avanzano dello stesso tempo: con due tempi diversi, nei fotogrammi lenti il mezzo «pompa» avanti e indietro (prova: tools/avanti_indietro.mjs)
    acc += dt;   // al più tre passi: recuperarne sei allungherebbe ancora il fotogramma lento. In moto e ad alta velocità i passi costano poco e perderli si vedrebbe come uno strappo
    if (sim.attiva) while (acc >= DT) { physics(); acc -= DT; }
    else { acc = 0; if (sim.orbita && mode === 'auto') { look.x = wrap(look.x + dt * .22); look.t = 1; } }
    const al = acc / DT;

    let p = auto.draw(al, dt, mode === 'auto');
    snd.orecchio = cam.position; snd.testa = cam; let fovT = 0; if (tra && mode && sim.attiva) tra.update(Math.min(dt, .05), P[mode].pos, mode, day.h);
    if (taxi && mode && sim.attiva) taxi.update(Math.min(dt, .05), P[mode].pos, mode);
    if (tra?.viaggio) { tra.porta(); p = P.piedi.pos.clone(); fovT = tra.inquadra(dt); }
    else if (taxi?.viaggio) { p = P.piedi.pos.clone(); fovT = taxi.inquadra(dt); }
    else if (KINEMATICS.includes(mode)) p = P[mode].draw(al, dt, true);
    else if (!mode) {
    p = copertina(dt);
    }

    look.t -= dt;
    if (look.t < 0) { look.x = damp(look.x, 0, 3, dt); look.y = damp(look.y, 0, 3, dt); }

    for (const a of parked) {
      const t = a.b.translation(), r = a.b.rotation();
      a.G.position.set(t.x, t.y, t.z); a.G.quaternion.set(r.x, r.y, r.z, r.w); placeWheels(a, 0);
    }

    const S = mode ? P[mode].S : { v: 0 }, sp = Math.abs(S.v);
    prop.sync();
    shops.update(day.dark);
    landmarks.update(day.dark);
    urbanGroup.userData.update?.(time.value, day.dark);
    if (!pausa) giustizia(dt, p, sp); servizio(dt); attori?.disegna(cam.position, day.dark); life.update(dt, p, day.dark, cam, gioca(), altri(), day.h, weather.raining); fauna.update(dt, p); risse?.update(dt, p, day.h); city.soste?.update(day.h, p.x, p.z, life.traffico.inVista);
    bambole.disegna(al, dt, time.value); contatto.update(p.x, p.z);
    fleet.alta = postfx.o.f05; auto.A.m.setDetail(postfx.o.f05); landmarks.cull(p.x, p.z, postfx.o.f05); shops.cull(p.x, p.z, postfx.o.f05); cull.update(p.x, p.z); giardini?.update(p.x, p.z, VISTA.v, VISTA.q);
    fleet.update(p.x, p.z, day.dark, cam); fari(p.x, p.z, cam, day.dark);
    if (birds.update(dt, p, mode === 'gatto' ? sp * .45 : mode ? sp : 0, time.value) > 1) snd.flap();
    birds.near = 9;

    if (giroC % 16 === 0) cortile?.(p.x, p.z);
    if (data && (city.lavora?.() || ++giroC % 4 === 0)) { const vx = dt > 0 ? cl((p.x - giaX) / dt, -100, 100) : 0, vz = dt > 0 ? cl((p.z - giaZ) / dt, -100, 100) : 0; corsaX += (vx - corsaX) * .15; corsaZ += (vz - corsaZ) * .15; city.buffer = zoro?.st.attivo ? zoro.buffer() : null; city.stream(p.x, p.z, mobile ? city.buffer ? 5 : sp > 6 ? cl(14 - lavoro, 4, 6.5) : 3 : city.buffer ? cl(13 - lavoro, zoro.pronta < 150 ? 7 : 3, 11) : cl(12.5 - lavoro, 1.4, 5.5), false, corsaX, corsaZ); }   // si costruisce nel tempo che avanza al fotogramma, prima ciò che si ha davanti
    giaX = p.x; giaZ = p.z;
    if (Math.hypot(p.x - lampX, p.z - lampZ) > 90 && data) { lampX = p.x; lampZ = p.z; accendi(p.x, p.z); }
    lume(p, dt);

    erbacce?.update(p.x, p.z); city.pisciacane?.update(p.x, p.z); aria.update(dt, p, day.h, day.alt); city.shared.uWet.value = aria.bagnato;
    if (day.adesso && !partita?.corso && Math.abs(((romeHour() - day.h + 36) % 24) - 12) > .004) day.h = romeHour();      // orologio vero: si riallinea anche dopo una pausa
    const corre = day.speed; if (!mode && !day.adesso) day.speed = 0; day.update(dt, p, innerHeight * pr, aria); day.speed = corre;   // nella home il sole aspetta

    if (!postfx.o.f04) sun.intensity = 0;                              // fase 04: resta solo il riempimento (emisferica + IBL)

    // Fari dinamici + cono volumetrico notturno per Auto, Moto, E-bike
    {
      const s = day.spot;
      const beam = day.beam;
      const hasLight = mode === 'auto' || mode === 'moto' || mode === 'bici' || mode === 'drone' && drone.S.quota < 30;
      const L = hasLight ? day.dark * (mode === 'auto' ? 54 : mode === 'moto' ? 46 : mode === 'drone' ? 75 : 38) : 0;
      s.intensity = L; if (riflesso) riflesso.visible = false;
      auto.A.m.lamp.emissiveIntensity = mode === 'auto' ? .6 + day.dark * 2.6 : .3;
      bici.E.faro.material.emissiveIntensity = mode === 'bici' ? .5 + day.dark * 2.2 : .3;
      moto.M.lamp.emissiveIntensity = mode === 'moto' ? .7 + day.dark * 2.6 : .3;

      if (hasLight && day.dark > 0.05) {
        if (mode === 'auto') {
          const f = V(0, 0, 1).applyQuaternion(auto.A.G.quaternion);
          s.position.copy(auto.A.G.position).addScaledVector(f, auto.mis.L / 2 - .04); s.position.y += .34;
          s.target.position.copy(s.position).addScaledVector(f, 26); s.target.position.y -= 0.75;
          beam.visible = true;
          beam.position.copy(s.position);
          beam.lookAt(s.target.position);
          day.beamMat.uniforms.uOp.value = day.dark * 0.85;
          abbaglio(s.position, f, day.dark, 0.25);
        } else if (mode === 'drone') {
          const f = V(Math.sin(drone.heading), 0, Math.cos(drone.heading)); s.position.copy(drone.pos).addScaledVector(f, 1.3); s.position.y += .6; s.target.position.copy(s.position).addScaledVector(f, 14); s.target.position.y -= 9; beam.visible = false;
        } else if (mode === 'moto') {
          const f = V(0, 0, 1).applyQuaternion(moto.M.G.quaternion);
          s.position.copy(moto.M.G.position).addScaledVector(f, 0.85); s.position.y += .84;
          s.target.position.copy(s.position).addScaledVector(f, 24); s.target.position.y -= 0.72;
          // in impennata il fascio non trova più la strada: nell'aria pulita non si vede, resta il faro che abbaglia chi lo guarda
          const su = cl(1 - (f.y - .07) / .38, 0, 1); s.intensity *= .06 + .94 * su * su; beam.visible = su > .02;
          beam.position.copy(s.position);
          beam.lookAt(s.target.position);
          day.beamMat.uniforms.uOp.value = day.dark * 0.85 * su * su;
          abbaglio(s.position, f, day.dark, Math.max(0.25, 1 - su));
        } else {
          // il faro sta sul manubrio, davanti a chi pedala, e gira con lo sterzo
          { const e = bici.E.faro; e.updateWorldMatrix(true, false); e.getWorldPosition(s.position); e.getWorldDirection(tmpF); s.position.addScaledVector(tmpF, .06); }
          { const su = cl(1 - (tmpF.y - .07) / .38, 0, 1); s.intensity *= .06 + .94 * su * su; } s.target.position.copy(s.position).addScaledVector(tmpF, 18); s.target.position.y -= .82;
          beam.visible = false;
        }
      } else {
        beam.visible = false;
      }
    }

    // Tinta luce ambiente sul fumo/polvere (così di sera non brilla di bianco!)
    dust.setLight(scene.fog.color.clone().multiplyScalar(1.35).addScalar(0.18 * (1 - day.dark)));
    dust.update(dt); skid.passo(dt);
    weather.update(dt, aria.piove, uBrezza, scene.fog.color);

    if (city.water) city.water.bumpScale = 1.2 + Math.sin(time.value * 2) * .4;

    const oc = shade(p, dt);
    if (mode) {
      snd.update(mode, { ...S, tipo: P[mode].tipo, casco: mode === 'moto', eco: orecchio.passo(p.x, p.y, p.z, P[mode].heading ?? 0), pedala: mode !== 'bici' || !!MEZZI[bici.tipo].pedala, occ: oc, gas: S.gas || 0, rpm: S.rpm || 0, motor: S.motor || 0, slip: S.slip || 0 });
      // Audio acqua delle fontane reali vicine + campana allo scoccare dell'ora
      let fProx = 0;
      for (const [fx, fz] of city.fountains || []) {
        const fd = Math.hypot(p.x - fx, p.z - fz);
        if (fd < 24) fProx = Math.max(fProx, 1 - fd / 24);
      }
      if (tick % 15 === 0 && bottega) bottega.guarda(p.x, p.z, Math.abs(sp), mode !== 'gatto' && (mode !== 'drone' || !drone.S.air) && !tra?.viaggio && (mode === 'drone' || !air_()) && !(partita?.corso && !partita.corso.esito));
      if (tick % 30 === 0) { // che posto è: quanto verde attorno, quanta gente, che mese
        let n = 0; for (let i = 0; i < 12; i++) { const a = i * .5236, d = i % 2 ? 16 : 38; if (city.surface(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d).k === 'erba') n++; }
        const g = calendario.data; luogo.verde = n / 12; luogo.centro = !city.inCentro || city.inCentro(p.x, p.z) ? 1 : 0; luogo.mese = g.getUTCMonth() + 1 + g.getUTCDate() / 31; luogo.persone = life.quanti(p.x, p.z, 38); luogo.dow = g.getUTCDay(); luogo.voci = $('gente').checked; { const r = city.nearRoad(p.x, p.z, r => r.car && /trunk|primary|secondary/.test(r.kind)); luogo.arteria = r ? Math.max(0, 1 - Math.max(0, r.d - 6) / (/secondary/.test(r.r.kind) ? 90 : 150)) : 0; } luogo.zona = Math.floor(p.x / 180) * 7 + Math.floor(p.z / 180);
        const vic = (l, R, f = q => q) => { let b = null, d = R; for (const q of l || []) { const w = f(q), D = Math.hypot(w[0] - p.x, w[1] - p.z); if (D < d) { d = D; b = q; } } return b; };
        const B = vic((city.attivita || []).filter(a => /^(bar|pub|ristorante|pizzeria|gelateria)$/.test(a.g)), 45, a => [a.posto.x, a.posto.z]), gi = vic(suonano?.giochi, 130), sc = luogo.dow > 0 && luogo.dow < 6 && day.h > 7.4 && day.h < 16.7 || !gi ? vic(suonano?.scuole, 150) : null, ch = vic(suonano?.chiese, 420);
        luogo.bar = B && { x: B.posto.x, z: B.posto.z, aperto: B.g === 'bar' ? day.h > 6.5 && day.h < 20.5 : B.g === 'pub' ? day.h > 18.5 || day.h < 1 : day.h > 12 && day.h < 15 || day.h > 19 && day.h < 23.3 }; luogo.giochi = sc ? { x: sc[0], z: sc[1], scuola: true } : gi && { x: gi[0], z: gi[1] }; { const o = vic(suonano?.officine, 90), l = vic(suonano?.lavori, 260); luogo.officina = o && { x: o[0], z: o[1] }; luogo.lavori = l && { x: l[0], z: l[1] }; } luogo.chiesa = ch && { x: ch[0], z: ch[1] };
      }
      snd.rotori(mode === 'drone' ? drone.S.giri : 0, mode === 'drone' ? S.gas : 0, sp); snd.setFountain(fProx); luogo.v = Math.abs(sp); luogo.chiuso = mode === 'auto'; if (tick % 12 === 0) { const e = cam.matrixWorld.elements; luogo.flusso = life.traffico.flusso(p.x, p.z, e[0], e[2]); } snd.aria(aria, 1, day.h, luogo); snd.traffico(life.traffico.vivi(p.x, p.z), city.shared.uWet.value);
      { const c = tra?.F?.corpi.reduce((a, b) => b.v > .1 && b.d < (a?.d ?? 260) ? b : a, null), g = c?.casse.reduce((a, q) => { const d = Math.hypot(q.g.position.x - p.x, q.g.position.z - p.z); return !a || d < a.d ? { d, g: q.g.position } : a; }, null); snd.treno(g ? g.g.x : 0, g ? g.g.z : 0, g ? c.v : 0); }
      const curH = Math.floor(day.h);
      if (curH !== lastHour) { lastHour = curH; snd.bell(curH, luogo.chiesa); }
    }

    const R = mode === 'gatto' ? 24 : mode === 'piedi' ? 32 : mode === 'bici' ? 38 : mode === 'drone' ? 52 + 38 * inVolo : 52;
    const ts = 2 * R / sun.shadow.mapSize.x;
    const ct = p.clone(); if (inVolo > 0) ct.y = mix(p.y, Math.max(H(p.x, p.z), p.y - 40), inVolo); const pS = inVolo > 0 ? V(p.x, H(p.x, p.z), p.z) : p;
    if (mode) { const d = cam.getWorldDirection(V()).setY(0).normalize(); ct.addScaledVector(d, R * .48); }
    if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.updateProjectionMatrix(); }
    postfx.ombre.dove = mode ? P[mode].pos : null;
    const z = KEY, x = V().crossVectors(UP, z).normalize(), y = V().crossVectors(z, x);
    // a passo d'uomo la mappa resta ferma finché ci si sposta poco: i bordi non formicolano. In velocità segue di continuo, a ogni ridisegno: a salti si vedeva avanzare a scatti il confine fra ombra nitida e larga
    if (sunFermo.R !== R || !sunFermo.k.equals(z) || ct.distanceTo(sunFermo.p) > (Math.abs(sp) > 2.5 ? postfx.ombre.scade ? 0 : R * .25 : R * .07)) { sunFermo.p.copy(ct); sunFermo.R = R; sunFermo.k.copy(z);
      sun.target.position.copy(x).multiplyScalar(Math.round(ct.dot(x) / ts) * ts).addScaledVector(y, Math.round(ct.dot(y) / ts) * ts).addScaledVector(z, ct.dot(z));
      sun.position.copy(sun.target.position).addScaledVector(z, 95); }
    if (larga?.update(pS, KEY, time.value, city.pronte?.() ?? 0)) giardini?.larga(p.x, p.z, larga.R);
    { // dall'alto si vede lontano: meno foschia, masse e chiome oltre le case vere, monti spostati dietro la città
      inVolo = damp(inVolo, mode === 'drone' ? cl((p.y - H(p.x, p.z) - 6) / 30, 0, 1) : 0, 2, dt); if (inVolo < .002) inVolo = 0; const su = mode === 'drone', k = su ? 6.5 : 1, Rl = su ? 1e9 : 2650;
      // anche da terra il paesaggio c'è tutto, già pronto: masse e chiome fino a due chilometri, poi i monti. Sul telefono solo in volo.
      const terso = !mobile && !!city.panorama; if (su || terso) { city.panorama?.update(true, su ? 12 : mode ? 4 : 10, p.x, p.z, Rl); giardini?.lontane.update(true, p.x, p.z, 2, Rl); } else { city.panorama?.update(false); giardini?.lontane.update(false); } lontano = damp(lontano, terso ? .82 : 0, .8, dt); scene.fog.volo = Math.max(inVolo, lontano); if (!hl.monti) hl.scale.set(k, k, k); const L = su ? 3600 : terso ? 2700 : 950; if (cam.far !== L) cam.far = L;
    }
    sky.position.copy(cam.position);
    if (data && !hl.monti) hl.position.set(cam.position.x, 0, cam.position.z);

    // Zoro sta sotto i 200 all'ora, ma si deve sentire come il doppio: gli effetti leggono una velocità più alta di quella vera, e salgono e scendono piano
    { const z = !!zoro?.st.attivo; if (z !== inZoro) { inZoro = z; applica(gradino); } const e = z ? follia : 0; postfx.o.mb.otturatore = .55 + .4 * e; postfx.o.mb.max = .034 + .034 * e; }
    velFx = damp(velFx, sp * (zoro?.st.attivo ? 1.7 : 1), 3, dt); if (Math.abs(velFx - sp) < .05) velFx = sp;
    { const k = mode && !quieto ? cl((velFx * 3.6 - 35) / 175, 0, 1) : 0; slancio = damp(slancio, k * k * (3 - 2 * k), slancio < k ? 1.1 : 2.2, dt); if (slancio < .001) slancio = 0; const f = mode && !quieto ? cl((velFx * 3.6 - 200) / 130, 0, 1) : 0; follia = damp(follia, f * f * (3 - 2 * f), follia < f ? .9 : 1.8, dt); if (follia < .001) follia = 0; }
    const cine = pellicolaScelta === 'cinematic';
    const fv = fovT ? fovT * (cam.aspect < 1 ? 1.12 : 1) : mode ? Math.min(112, (P[mode].fov + slancio * (cine ? 4.5 : 7) + follia * (zoro?.st.attivo ? 17 : cine ? 6 : 9)) * (cam.aspect < 1 ? 1.12 : 1) * campo()) : cam.aspect < 1 ? 62 : cine ? 38 : 46;   // le vie sono in scala 1:1: lo spazio lo dà la prospettiva
    if (Math.abs(cam.fov - fv) > .02) cam.fov = damp(cam.fov, fv, cine ? 3.2 : 5, dt);
    cam.updateProjectionMatrix();
    self.__g?.occhio?.(cam); // inquadrature degli strumenti di prova
    if (city.vista) { cam.updateMatrixWorld(); city.vista.aggiorna(cam); city.mostra(); }

    if (mode) {
      const pp = P[mode].pos, d0 = check(pp, dt), f = cam.getWorldDirection(V());
      const t = route[mode]?.[prog[mode]] || pp, b = t === pp || partita?.nascosta ? null : t;
      guida = nav && mode !== 'drone' ? nav.aggiorna(dt, mode, pp.x, pp.z, P[mode].heading ?? 0, b, Math.abs(P[mode].S.v)) : null; if (guida?.ricalcolato && performance.now() - (nav.detto || -1e9) > 9000) { nav.detto = performance.now(); note('Percorso aggiornato'); }
      mostraGuida(guida, dt); const d = guida ? Math.max(d0, guida.resta) : d0; cam.updateMatrixWorld();
      const trovato = segnali.update({ dt, t: time.value, cam, p: pp, modo: mode, buio: day.dark, nav, stato: guida, b, vel: sp, raggio: raggio(b), W: innerWidth, HH: innerHeight, opz });
      if (trovato) { note('Scoperto: ' + trovato + ' (' + segnali.scoperti + ' di ' + segnali.luoghi.length + ')'); snd.hit(1900, .18, .5, 10); dilla(mode === 'gatto' ? 'gatto' : /^Porta /.test(trovato) ? 'porta' : /chies|^san|cattedr|basil|santuar/i.test(trovato) ? 'chiesa' : day.dark > .6 ? 'notte' : 'scoperta'); }
      const an = Math.atan2(t.x - p.x, t.z - p.z) - Math.atan2(f.x, f.z);
      $('arrow').style.transform = `rotate(${-an}rad)`;
      partita?.aggiorna(dt, { p: pp, v: sp, modo: mode, mezzo: P[mode].tipo, notte: day.dark > .6, pioggia: weather.raining, contromano, ztl: inZtl });
      const gara = partita?.stato(b || partita.nascosta && t, d0); $('goal').classList.toggle('gara', !!gara); $('goal').hidden = !gara && !b; $('arrow').hidden = !!gara?.calore;
      dici('dist', gara?.calore || fmt(d)); const ks = gara ? 'md ' + gara.medaglia : ''; if ($('goal-md').className !== ks) $('goal-md').className = ks;
      dici('leg', gara ? (route[mode].length > 1 ? (prog[mode] + 1) + '/' + route[mode].length + ' · ' : '') + gara.cosa : (meta ? 'Meta' : route[mode]?.length ? (LAB[mode] + ' ' + (prog[mode] + 1) + '/' + route[mode].length) : 'Esplorazione libera') + (t.n ? ' · ' + t.n : ''));
      dici('time', gara ? gara.tempo + ' · entro ' + gara.entro : guida ? 'Arrivo in ' + Math.max(1, Math.round(guida.tempo / 60)) + ' min' : ''); dici('or-ora', clk()); if (giorno_ !== calendario.giorno) { giorno_ = calendario.giorno; dici('or-data', calendario.testo()); }
      // meteo: la temperatura si mostra solo se è quella misurata; col tempo scelto a mano resta lo stato
      { const m = aria.scelta === 'vero' ? gradi : null, st = m?.neve ? 'neve' : m && m.stato === aria.stato && aria.nebbia > .4 ? 'nebbia' : aria.stato === 'schiarita' ? 'velato' : aria.stato || 'sereno', ico = '#t-' + st + (/sereno|velato/.test(st) && day.dark > .5 ? 'n' : ''), e = $('tempo-hud'); if (e.hidden) e.hidden = false; if (e.dataset.i !== ico) { e.dataset.i = ico; $('tempo-ico').setAttribute('href', ico); } dici('tempo-gradi', m ? m.gradi + '°' : ''); dici('tempo-stato', st === 'neve' ? 'Neve' : st === 'nebbia' ? 'Nebbia' : TEMPI[aria.stato] || ''); }
      insegnaTaxi();
        if (mode === 'auto') { const Z = auto.danno.zone, k = JSON.stringify(Z), e = $('danni-hud'); if (e.dataset.k !== k) { e.dataset.k = k; e.hidden = k === '{}'; for (const q of e.querySelectorAll('[data-z]')) { const v = Z[q.dataset.z] || 0; q.setAttribute('class', v < .02 ? '' : v < .34 ? 'd1' : v < .67 ? 'd2' : 'd3'); } const N = { cofano: 'cofano', baule: 'bagagliaio', motore: 'motore', vetroa: 'parabrezza', vetrop: 'lunotto', a: 'muso', p: 'coda', as: 'davanti sinistra', ad: 'davanti destra', ps: 'dietro sinistra', pd: 'dietro destra', porta_s: 'porta sinistra', porta_d: 'porta destra', vetro_s: 'vetro sinistro', vetro_d: 'vetro destro', ruota_as: 'ruota ant. sinistra', ruota_ad: 'ruota ant. destra', ruota_ps: 'ruota post. sinistra', ruota_pd: 'ruota post. destra' }; const g = Object.entries(Z).sort((a, b) => b[1] - a[1])[0]; dici('danni-dove', g ? N[g[0]] + (Object.keys(Z).length > 1 ? ' +' + (Object.keys(Z).length - 1) : '') : ''); dici('danni-quanto', Math.round(auto.danno.totale * 100) + '%'); } } else $('danni-hud').hidden = true;
      { const el = mode === 'auto' || mode === 'moto' || mode === 'drone' ? MEZZI[P[mode].tipo]?.elettrica : null, e = $('energia'); if (e.hidden === !!el) e.hidden = !el; if (el) { const q = energia.st, k = q.kW, f = (v, d) => v.toFixed(d).replace('.', ','), max = (el.kW || 90) * (k < 0 ? .7 : 1), u = v => v < 1 ? Math.round(v * 1000) + ' Wh' : f(v, 2) + ' kWh', c = k < -.6 ? 'resa' : ''; if (e.className !== c) e.className = c; dici('en-usata', u(q.usata)); dici('en-resa', u(q.resa)); $('en-barra').style.transform = 'scaleX(' + cl(-k / max, -1, 1).toFixed(3) + ')'; if (time.value - (enT || 0) > .3) { enT = time.value; const w = Math.round(-k); dici('en-ora', (w > 0 ? '+' : w < 0 ? '−' : '') + Math.abs(w) + ' kW'); dici('en-carica', Math.round(q.carica * 100) + '%'); dici('en-kwh', f(q.carica * q.cap, 1) + ' / ' + q.cap + ' kWh'); $('en-pieno').setAttribute('width', (q.carica * 62).toFixed(1)); $('en-batt').setAttribute('class', k < -.6 ? 'su' : q.carica < .1 ? 'rosso' : q.carica < .25 ? 'poco' : ''); } } }
      dici('kmh', Math.round((tra?.viaggio ? tra.vel : taxi?.viaggio ? taxi.vel : sp) * 3.6)); contaKm();
      { const vola = mode === 'drone' && drone.pilota.ce(), si = vola || assisteOra(), e = $('adas-scheda'), a = adas.st; if (e.hidden === si) e.hidden = !si; if (vola) { const c = 'spento'; if (e.className !== c) e.className = c; dici('adas-testo', drone.pilota.testo); } else if (si) { const c = !a.acceso ? 'spento' : a.grave ? 'grave' : a.avviso ? 'avviso' : ''; if (e.className !== c) e.className = c; dici('adas-testo', !a.acceso ? 'Assistente spento' : zoro?.st.attivo ? 'Zoro' : a.avviso || (guida && a.pausa ? 'In pausa: tocca il gas' : Math.abs(a.muro) > .03 ? 'Lontano dal muro' : Math.abs(a.scarto) > .5 ? 'Evita l’ostacolo' : a.va ? 'Ti porto io' : a.segue ? 'Dosa la frenata' : a.tiene ? 'Tiene la corsia' : 'Guidi tu')); if (a.acceso) quadro(a, Object.assign(adasG, { x: p.x, z: p.z, yaw: P[mode].heading, due: mode !== 'auto', freno: key.dn || btn.brk }), time.value); }
        const sc = $('saetta-ctrl'), conSaetta = mode === 'auto' && P.auto.tipo === 'saetta'; if (sc.hidden === conSaetta) sc.hidden = !conSaetta; if (conSaetta) { const ba = $('btn-adas'), bz = $('btn-zoro'), onA = !!a.acceso, onZ = !!zoro?.st.attivo; if (ba.classList.contains('on') !== onA) { ba.classList.toggle('on', onA); ba.setAttribute('aria-pressed', onA); } if (bz.classList.contains('on') !== onZ) { bz.classList.toggle('on', onZ); bz.setAttribute('aria-pressed', onZ); } } }
      $('hud').classList.toggle('via', !!document.pointerLockElement || sp > 2);
      if (touch) dici('info', 'km/h' + (mode === 'drone' ? ' · ' + Math.max(0, Math.round(drone.S.quota || 0)) + ' m' : S.batt != null ? ' · ' + Math.round(S.batt * 100) + '%' : '')); else dici('info', mode === 'drone' ? 'km/h · quota ' + Math.max(0, Math.round(drone.S.quota || 0)) + ' m' : 'km/h · ' + (CORRE[mode] && (key.run || btn.run || corsaFissa) ? 'di corsa · ' : '') + (city.pub?.(p.x, p.z) === 2 ? 'marciapiede' : S.surf.k).replace('basolato', S.surf.lastre ? 'lastre di peperino' : 'sampietrini').replace('sampietrini bagnato', 'sampietrini bagnati').replace('erba bagnato', 'erba bagnata').replace(/lastre( di peperino)? bagnato/, 'lastre di peperino bagnate').replace(/^lastre$/, 'lastre di peperino') + ((mode === 'auto' || mode === 'moto') ? ' · ' + (S.gear > 0 ? 'M' : '') + S.gear : mode === 'bici' ? ' · ' + (S.batt == null ? MEZZI[bici.tipo].nome : Math.round(S.batt * 100) + '%') : '') + dillo(pendenza = damp(pendenza, mode === 'auto' || mode === 'moto' || mode === 'bici' ? S.pend || 0 : 0, 3, dt)));

      aiutoGatto(mode === 'gatto' ? gatto.stato : '', gatto.salto, gatto.giu);
      if (mode === 'gatto') {
        const coords = city.unproject ? city.unproject(p.x, p.z) : [42.4168, 12.1050];
        const sec = String(Math.floor(day.h * 3600 % 60)).padStart(2, '0');
        $('osd').textContent = `● REC  CAT-CAM 4K  ${calendario.data.toLocaleDateString('it-IT')} ${clk()}:${sec}\nGPS ${coords[0].toFixed(5)}°N  ${coords[1].toFixed(5)}°E · VITERBO`;
      }

      if (++giroM % 3 === 0) drawMinimap(p, P[mode].heading ?? Math.atan2(f.x, f.z));
      if (tick % 24 === 0) {
        const nr = city.nearRoad(p.x, p.z);
        const stEl = $('loc-street'), znEl = $('loc-zone');
        if (stEl) dici(stEl, (nr && nr.r.n) ? nr.r.n : 'Strada di Viterbo');
        if (znEl) {
          const elev = city.dem ? ` · ${Math.round(city.dem.baseElev + p.y)} m` : '';
          const owTag = nr?.r.oneway ? ' · Senso unico' : '';
          let wrongWay = '';
          if ((mode === 'auto' || mode === 'moto') && nr && nr.d < 6 && nr.r.oneway && sp > 2.2) {
            const roadDir = V(Math.sin(nr.a) * nr.r.oneway, 0, Math.cos(nr.a) * nr.r.oneway);
            const vehDir = V(Math.sin(P[mode].heading ?? 0), 0, Math.cos(P[mode].heading ?? 0));
            if (roadDir.dot(vehDir) < -0.5) wrongWay = ' ⚠ CONTROMANO';
          }
          const zone = (city.inCentro ? city.inCentro(p.x, p.z) : true) ? 'Centro storico' : 'Viterbo';
          const zt = life.traffico.ztl, dentro = nr && nr.d < 6 ? zt.zona(nr.r) : 0, guida_ = mode === 'auto' || mode === 'moto';
          if (guida_ && dentro === 1 && zt.attiva && !inZtl) { note('ZTL attiva (' + zt.orario + '): qui passa solo chi ha il permesso'); snd.hit(1300, .14, .22, 9); } inZtl = guida_ && dentro === 1 && zt.attiva;
          const zl = dentro === 2 ? ' · Area pedonale' : dentro === 1 ? zt.attiva ? ' · ZTL attiva' : ' · ZTL spenta (' + zt.orario + ')' : '';
          contromano = !!wrongWay; dici(znEl, wrongWay ? `⚠ CONTROMANO · ${nr.r.n || 'Senso unico'}` : (zone + (mode === 'drone' ? '' : zl + owTag) + elev));
          znEl.style.color = wrongWay ? '#ff5c4d' : guida_ && (dentro === 2 || inZtl) ? '#ffb84d' : '';
        }
      }
    }

    if (draw) {
      const speedNorm = mode ? cl((velFx * 3.6 - 30) / 190, 0, 1) : 0;     // pieno solo a 220 km/h: a 100 la città deve scorrere come a 100
      postfx.setVehicle(mode === 'auto' ? auto.corpo : null);
      { let n = []; if (!quieto && !gattoFuori) { if (mode === 'auto') { const m = auto.mis, G = auto.A.G; n = [luciScia[0].set((m?.W || 1.6) * .38, .12, -(m?.L || 3.8) / 2 + .05), luciScia[1].set(-(m?.W || 1.6) * .38, .12, -(m?.L || 3.8) / 2 + .05)]; for (const q of n) q.applyQuaternion(G.quaternion).add(G.position); }
          else if (mode === 'moto') { const M = moto.M, R = M.ruote; n = [luciScia[0].set(0, (R?.RP || .3) + .5, (R?.zP ?? -.7) - .2)]; M.body.updateWorldMatrix(true, false); M.body.localToWorld(n[0]); } }
        scie.update(n, velFx * 3.6, day.dark, cam, dt, zoro?.st.attivo ? 1 : 0); }
      if (city.shared.uWet.value > 0) postfx.refl.piano(p.x, p.z, H, dt);
      if (dbg) { renderer.info.autoReset = false; renderer.info.reset(); }
      postfx.render({
        time: time.value, dt, speed: speedNorm, mosso: MOSSO() * slancio * (1 + follia * (zoro?.st.attivo ? 1.1 : .55)), folle: follia, dashcam: mode === 'gatto' && !gattoFuori, notte: day.dark, sole: { dir: KEY, luce: sun, quota: day.alt }, lampioni: day.pool, quota: p.y,
        bagnato: city.shared.uWet.value, aria, veicolo: mode === 'auto' ? auto.veicolo : null,
        virtuale: !sim.attiva && mode === 'auto' ? { dir: V(0, 0, 1).applyQuaternion(auto.A.G.quaternion), v: sim.virtuale } : null
      });
      if (dbg) { sim.calls = renderer.info.render.calls; sim.tris = renderer.info.render.triangles; renderer.info.autoReset = true; dbg.update(dt, p); }
    }
  }

  let sale = 0, attesa = 600, media = 1 / 60, saltati = 0;   // se salire di qualità costa fluidità, la volta dopo si aspetta il triplo
  // Fermo: mappa aperta, o finestra non in primo piano (niente calore per un gioco che nessuno guarda). Le prove automatiche girano sempre.
  let toccato = performance.now(); for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { toccato = performance.now(); }, { ...on, passive: true });
  let disegnati = 0; const distratto = () => !navigator.webdriver && (touch ? document.visibilityState !== 'visible' : !document.hasFocus()) && disegnati > 40;
  const velo = si => { if (si === velato) return; velato = si; $('sospeso').hidden = !si; zitto(); };
  $('sospeso').onclick = () => { window.focus?.(); velo(false); };
  const battiti = new Float32Array(48); let nBat = 0, battito = 1 / 60, resto = 0;
  function loop(t) {
    if (me !== run) return;
    requestAnimationFrame(loop);
    const via = distratto(); velo(via && !!mode && !pausa);
    if (pausa || via || menuSu || dritto() || self.__fermo) { last = t; slow = fast = 0; return; }
    if (!mode && !navigator.webdriver && (t - last < 30 || t - toccato > 45000 && disegnati > 40)) return;   // dietro al menu bastano trenta fotogrammi al secondo, e nessuno se il menu è lasciato lì
    disegnati++;
    if (ridim) { ridim = false; size(); }                // prima di disegnare: ridimensionare svuota il canvas e dopo darebbe un lampo nero
    const dt = Math.min(.1, (t - last) / 1000 || .016);
    last = t;
    // passo regolare: il tempo grezzo del browser balla di qualche millisecondo anche quando lo schermo no, e in velocità si vede. Si arrotonda ai battiti dello schermo e si restituisce l'errore poco alla volta
    if (dt < .034) { battiti[nBat++ % 48] = dt; if (nBat % 24 === 0) battito = [...battiti].filter(v => v > .003).sort((a, b) => a - b)[Math.min(nBat, 48) >> 2] || battito; }
    let passo = dt; if (nBat > 48 && dt < .06) { passo = Math.max(1, Math.round(dt / battito)) * battito; resto += dt - passo; const c = cl(resto, -.0012, .0012); passo += c; resto = Math.abs(resto) > .05 ? 0 : resto - c; }
    const t0 = performance.now(); frame(passo); lavoro += (performance.now() - t0 - lavoro) * .1;
    if (mode && document.visibilityState === 'visible' && tick > 90) {
      saltati += ((dt > .0225 ? 1 : 0) - saltati) * .02;               // quota di fotogrammi arrivati tardi: a media quasi giusta si vede lo stesso il singhiozzo
      media += (Math.min(dt, .08) - media) * .05;                      // sulla media: fotogrammi alterni da 16 e 33 ms sono lenti anche se metà sembra veloce
      media > .0192 || saltati > .10 ? (slow++, fast = 0) : media < .0176 && saltati < .02 ? (fast++, slow = 0) : (slow = 0);
      if (dbg?.aperto || qualitaScelta === 'xtra') return;                             // al banco prova o in Xtra decide chi gioca
      if (slow > 35) {                                       // circa un secondo per gradino
        const lento = media; slow = 0; media = .0185; saltati = .05; if (sale && t - sale < 12000) attesa = Math.min(20000, attesa * 3); sale = 0;
        if (gradino < SCALA.length - 1 && (SCALA[gradino + 1][1] > .8 || lento > .0200)) applica(gradino = Math.min(SCALA.length - 1, gradino + (lento > .03 ? 2 : 1)));   // sotto l'80% della risoluzione solo se si resta sotto i 50 fps
      }
      if (fast > attesa) { fast = 0; if (gradino > 0) { sale = t; applica(--gradino); } }
    }
  }

  if (data && city.carta) { await step(frase('ore'), 91); const suolo = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); tra = await creaTrasporti({ city, world, RAPIER, fix: suolo, mobile, traffico: life.traffico, scene, day, P, note, snd, camera }).catch(e => { console.error(e); return null; }); taxi = creaTaxi({ scene, city, nav, segnali, P, note, camera: cam, switchMode }); }
  await step(frase('via'), 93);
  if (city.homes || !data) {
    const p = city.places.find(q => /plebiscito|fontana/i.test(q[0])) || city.places[0] || ['', 0, 0];
    spawn(p[1], p[2]);
  }

  live = {
    city, day, spawn, scorci, enter: switchMode, cambia, clk, nebbia, memoria, partita, plancia, chiusa,
    get mode() { return mode; },
    frame,
    stop() {
      ac.abort(); run++; mode = null;
      dbg?.dispose();
      postfx.dispose();
      renderer.dispose();
      scene.traverse(o => { o.geometry?.dispose(); });
      world.free?.();
    }
  };

  for (let i = 0; i < 8; i++) physics();
  // prepara lo scorcio iniziale della copertina prima di alzare il sipario: l'immagine appare già completamente costruita e renderizzata
  if (data && scorci) {
    const p0 = copertina(0); city.stream(p0.x, p0.z, 0, true);
    if (city.suoloCotto) { for (let i = 0; i < 14 && city.suoloCotto.attesa; i++) await new Promise(r => setTimeout(r, 25)); city.stream(p0.x, p0.z, 0, false); }
  }
  try { frame(1 / 60); } catch (e) { console.warn('Primo fotogramma', e); }
  self.__g = { applicaQualita, applicaPellicola, miniatura: async (id, gira = 0, w = 480) => { if (PERSONE[id] && !gente[id]) gente[id] = (await loadPeople([id]))[id]; const v = vernici[id]; delete vernici[id]; try { await dettaglia(MEZZI[id]?.corpo); const o = modellino(id); return o ? fotografa(o, w, w * .625, 3, gira).toDataURL('image/webp', .86) : ''; } finally { if (v) vernici[id] = v; } }, elenchi: () => ({ mezzi: Object.keys(MEZZI), persone: Object.keys(PERSONE), abiti: Object.keys(ABITI) }), get attori() { return attori; }, legge, reato, get bottega() { return bottega; }, snd, calendario, scorci, bambole, THREE, RAPIER, aria, erbacce, weather, uNube, get tra() { return tra; }, tTex, T, frame, enter: switchMode, P, route, prog, city, get lampioni() { return lampioni; }, adas, get zoro() { return zoro; }, STYLES, key, cam, renderer, world, look, scene, day, spawn, postfx, sim, auto, banco, life, fleet, urti, tocca, parked, gioca, pieghe, occhio: null, H, camera, quota, nav, segnali, vaiA, get guida() { return guida; }, partita, plancia, nebbia, memoria, cambia, scegli, MEZZI, porta, __rit: (id, c) => { const f = fotografa(modellino(id)); c.width = f.width; c.height = f.height; c.getContext('2d').drawImage(f, 0, 0); }, get mode() { return mode; } };
  self.__ready = true;
  $('load').hidden = true;
  dispatchEvent(new Event('gioco-pronto'));   // l'ultima frase in viterbese
  $('msg').textContent = '';
  for (const b of document.querySelectorAll('.sg')) b.disabled = false;
  requestAnimationFrame(loop);
  const q = new URLSearchParams(location.search);
  if (q.has('demo')) { sim.attiva = false; switchMode('auto'); }
  if (q.has('demo') || q.has('debug')) banco();
  if (!mobile) setTimeout(async () => { for (const c of [...leggere]) { await dettaglia(c).catch(() => {}); await new Promise(r => setTimeout(r, 900)); } }, 15000);      // su telefono si scarica solo il mezzo scelto
  return live;
}
