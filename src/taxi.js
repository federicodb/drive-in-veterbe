// Piazzola Taxi a fianco dello Chalet (Porta Fiorentina) e servizio taxi verso qualunque punto della città.
import * as THREE from 'three';
import { playerCar, contactShadow } from './vehicles.js';
import { H } from './city.js';

// 3 stalli taxi paralleli al piazzale a fianco dello Chalet (Porta Fiorentina), fuori dalle corsie di marcia
const STALLI = [
  { x: -198.0, z: -523.5, yaw: .67, style: 'utilitaria' },
  { x: -194.6, z: -519.2, yaw: .67, style: 'golf' },
  { x: -191.2, z: -514.9, yaw: .67, style: 'renegade' },
];
const CENTRO = { x: -194.6, z: -519.2 };

function creaInsegna() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 80;
  const c = cv.getContext('2d');
  c.fillStyle = '#f8f5ec'; c.fillRect(0, 0, 256, 80);
  c.fillStyle = '#15181c'; c.font = '800 58px system-ui,sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('TAXI', 128, 43);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const lato = new THREE.MeshStandardMaterial({ color: 0xf8f5ec, roughness: .45 });
  const fronte = new THREE.MeshStandardMaterial({ map: t, roughness: .45, emissive: 0xfff5d6, emissiveMap: t, emissiveIntensity: .35 });
  return new THREE.Mesh(new THREE.BoxGeometry(.48, .15, .14), [lato, lato, lato, lato, fronte, fronte]);
}

function creaPalina(x, z, y) {
  const g = new THREE.Group();
  const palo = new THREE.Mesh(new THREE.CylinderGeometry(.035, .04, 2.35, 8), new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: .6, metalness: .4 }));
  palo.position.y = 1.175; g.add(palo);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#f2b824'; c.fillRect(0, 0, 256, 128);
  c.strokeStyle = '#181a1f'; c.lineWidth = 10; c.strokeRect(8, 8, 240, 112);
  c.fillStyle = '#15181c'; c.font = '900 72px system-ui,sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('TAXI', 128, 68);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const cart = new THREE.Mesh(new THREE.BoxGeometry(.56, .28, .04), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }));
  cart.position.y = 2.28; g.add(cart);
  g.position.set(x, y, z); g.rotation.y = .67;
  return g;
}

export function creaTaxi({ scene, city, nav, segnali, P, note, camera, switchMode }) {
  const root = new THREE.Group();
  const quota = (x, z) => (city.quota || H)(x, z);

  // 3 taxi reali bianchi parcheggiati a fianco dello Chalet
  const mezzi = STALLI.map((s) => {
    const m = playerCar(0xf4f3ee);
    m.body.position.y = .57;
    const WPOS = [[-.76, .30, 1.24], [.76, .30, 1.24], [-.76, .30, -1.20], [.76, .30, -1.20]];
    m.wheels.forEach((w, i) => { w.position.set(...WPOS[i]); m.G.add(w); });
    const sh = contactShadow(1.75, 4.1, .9), shM = new THREE.Mesh(sh.geo, sh.mat); shM.position.y = .02; m.G.add(shM);
    const ins = creaInsegna();
    ins.position.set(0, .96, -.12);
    m.body.add(ins);
    const y = quota(s.x, s.z);
    m.G.position.set(s.x, y, s.z);
    m.G.rotation.set(0, s.yaw, 0);
    root.add(m.G);
    return { s, m, x: s.x, y, z: s.z, yaw: s.yaw };
  });
  root.add(creaPalina(-199.6, -525.5, quota(-199.6, -525.5)));
  scene.add(root);

  // UI leggera iniettata in DOM (zero bloat su index.html)
  const css = document.createElement('style');
  css.textContent = `
    #taxi-pill{position:fixed;left:50%;bottom:88px;transform:translateX(-50%);z-index:26;display:flex;align-items:center;gap:10px;padding:9px 15px;border-radius:999px;background:rgba(16,18,22,.88);border:1px solid rgba(242,184,36,.65);color:#f7f4eb;font:600 13px/1.2 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45);backdrop-filter:blur(8px)}
    #taxi-pill[hidden]{display:none}
    #taxi-pill button{background:#f2b824;color:#141619;border:0;border-radius:999px;padding:6px 12px;font:700 12px system-ui,sans-serif;cursor:pointer}
    #taxi-pill button.sec{background:rgba(255,255,255,.14);color:#f5f2ea}
    #taxi-mod{position:fixed;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;background:rgba(8,10,14,.62);backdrop-filter:blur(6px)}
    #taxi-mod[hidden]{display:none}
    #taxi-card{width:min(440px,92vw);max-height:80vh;display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:16px;background:rgba(18,20,25,.96);border:1px solid rgba(242,184,36,.45);color:#f5f3ec;font-family:system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.6)}
    #taxi-card h3{margin:0;font-size:16px;display:flex;justify-content:space-between;align-items:center}
    #taxi-card input{width:100%;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;font-size:14px;outline:none}
    #taxi-list{overflow-y:auto;display:flex;flex-direction:column;gap:6px;max-height:52vh;padding-right:4px}
    .taxi-row{display:flex;justify-content:space-between;align-items:center;padding:8px 11px;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid transparent;color:#f5f3ec;cursor:pointer;text-align:left;font-size:13px}
    .taxi-row:hover{background:rgba(242,184,36,.18);border-color:rgba(242,184,36,.45)}
    .taxi-row span{opacity:.68;font-size:11px}
    #taxi-close{background:transparent;border:0;color:#ccc;font-size:20px;cursor:pointer;padding:0 4px}
  `;
  document.head.appendChild(css);

  const pill = document.createElement('div'); pill.id = 'taxi-pill'; pill.hidden = true;
  document.body.appendChild(pill);
  const mod = document.createElement('div'); mod.id = 'taxi-mod'; mod.hidden = true;
  mod.innerHTML = `<div id="taxi-card"><h3><span>🚕 Taxi Viterbo — Dove ti porto?</span><button id="taxi-close" title="Chiudi">×</button></h3><input id="taxi-q" type="search" placeholder="Cerca piazza, porta, quartiere o frazione..." autocomplete="off"><div id="taxi-list"></div></div>`;
  document.body.appendChild(mod);

  const qEl = mod.querySelector('#taxi-q'), listEl = mod.querySelector('#taxi-list');
  mod.querySelector('#taxi-close').onclick = () => { mod.hidden = true; };
  mod.onclick = e => { if (e.target === mod) mod.hidden = true; };

  let vicino = false, viaggio = null, vel = 0;

  function meteDisponibili() {
    const out = [], visti = new Set();
    const add = (n, x, z) => { const k = (n || '').trim(); if (!k || visti.has(k.toLowerCase())) return; visti.add(k.toLowerCase()); out.push({ n: k, x, z }); };
    for (const l of segnali?.luoghi || []) add(l.n, l.x, l.z);
    for (const p of city.places || []) add(p[0], p[1], p[2]);
    // Destinazioni chiave sempre presenti
    add('Piazza della Rocca', -138, -474);
    add('Piazza del Plebiscito', -95, 6);
    add('Piazza San Pellegrino', -115, 436);
    add('Piazza San Lorenzo (Duomo)', -388, 286);
    add('Porta Romana', 27, 456);
    add('Porta della Verità', 256, 118);
    add('San Faustino', -142, -312);
    add('Sacrario (Piazza dei Caduti)', -78, -212);
    return out;
  }

  function renderLista(filtro = '') {
    const f = filtro.trim().toLowerCase();
    const pos = P.piedi?.pos || CENTRO;
    const items = meteDisponibili()
      .filter(m => !f || m.n.toLowerCase().includes(f))
      .sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z))
      .slice(0, 60);
    listEl.replaceChildren(...items.map(m => {
      const b = document.createElement('button');
      b.className = 'taxi-row';
      const d = Math.hypot(m.x - CENTRO.x, m.z - CENTRO.z);
      b.innerHTML = `<strong>${m.n}</strong><span>${d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}</span>`;
      b.onclick = () => parti(m);
      return b;
    }));
  }
  qEl.oninput = () => renderLista(qEl.value);

  function apriMenu() {
    if (viaggio) return;
    qEl.value = ''; renderLista('');
    mod.hidden = false;
    setTimeout(() => qEl.focus(), 40);
  }

  function scendi(teletrasporto = false) {
    if (!viaggio) return;
    const tx = teletrasporto ? viaggio.meta.x : viaggio.x;
    const tz = teletrasporto ? viaggio.meta.z : viaggio.z;
    const ty = quota(tx, tz);
    const nome = viaggio.meta.n;
    // Rimette il taxi in piazzola allo Chalet
    const auto0 = mezzi[0];
    auto0.x = auto0.s.x; auto0.z = auto0.s.z; auto0.y = quota(auto0.s.x, auto0.s.z); auto0.yaw = auto0.s.yaw;
    auto0.m.G.position.set(auto0.x, auto0.y, auto0.z);
    auto0.m.G.rotation.set(0, auto0.yaw, 0);
    viaggio = null; vel = 0; pill.hidden = true;
    P.piedi.pos.set(tx, ty + .05, tz);
    P.piedi.M.G.visible = true;
    note(teletrasporto ? `Arrivato in taxi a ${nome}` : `Sceso dal taxi (${nome})`);
  }

  function parti(meta) {
    mod.hidden = true;
    if (switchMode) switchMode('piedi');
    const auto0 = mezzi[0];
    const R = nav?.calcola('auto', auto0.s.x, auto0.s.z, meta.x, meta.z, auto0.s.yaw);
    if (!R || !R.pts || R.pts.length < 2) {
      // Se fuori grafo stradale auto, porta direttamente con sicurezza
      P.piedi.pos.set(meta.x, quota(meta.x, meta.z) + .05, meta.z);
      note(`Arrivato in taxi a ${meta.n}`);
      return;
    }
    viaggio = { meta, R, s: 0, x: auto0.s.x, y: quota(auto0.s.x, auto0.s.z), z: auto0.s.z, yaw: auto0.s.yaw, rot: 0 };
    P.piedi.M.G.visible = false;
    note(`In taxi verso ${meta.n}`);
  }

  function update(dt, playerPos, mode) {
    if (viaggio) {
      const auto0 = mezzi[0], R = viaggio.R;
      const resta = Math.max(0, R.L - viaggio.s);
      // Velocità urbana fluida (fino a 13.5 m/s ≈ 49 km/h, rallenta all'arrivo)
      const targetV = resta < 25 ? Math.max(3.5, resta * .45) : 13.2;
      vel += (targetV - vel) * Math.min(1, dt * 2.5);
      viaggio.s = Math.min(R.L, viaggio.s + vel * dt);
      const [px, pz] = nav.punto(R, viaggio.s);
      const [nx, nz] = nav.punto(R, Math.min(R.L, viaggio.s + 4.5));
      const py = quota(px, pz);
      const ang = Math.hypot(nx - px, nz - pz) > .1 ? Math.atan2(nx - px, nz - pz) : viaggio.yaw;
      viaggio.yaw += Math.atan2(Math.sin(ang - viaggio.yaw), Math.cos(ang - viaggio.yaw)) * Math.min(1, dt * 6);
      viaggio.x = px; viaggio.y = py; viaggio.z = pz; viaggio.rot += vel * dt / .32;
      auto0.m.G.position.set(px, py, pz);
      auto0.m.G.rotation.set(0, viaggio.yaw, 0);
      if (auto0.m.wheels) for (const w of auto0.m.wheels) w.rotation.x = viaggio.rot;
      P.piedi.pos.set(px, py + .9, pz);
      // Aggiorna barra corsa
      pill.hidden = false;
      const distTxt = resta > 999 ? (resta / 1000).toFixed(1) + ' km' : Math.round(resta) + ' m';
      if (pill.dataset.m !== viaggio.meta.n + distTxt) {
        pill.dataset.m = viaggio.meta.n + distTxt;
        pill.innerHTML = `<span>🚕 Verso <b>${viaggio.meta.n}</b> · ${distTxt}</span><button id="tx-skip">Arriva subito</button><button id="tx-off" class="sec">Scendi (F)</button>`;
        pill.querySelector('#tx-skip').onclick = () => scendi(true);
        pill.querySelector('#tx-off').onclick = () => scendi(false);
      }
      if (resta <= 2.2) scendi(true);
      return;
    }
    const d = playerPos ? Math.hypot(playerPos.x - CENTRO.x, playerPos.z - CENTRO.z) : 999;
    vicino = d < 17 && mode !== 'drone';
    if (vicino && mod.hidden) {
      pill.hidden = false;
      if (pill.dataset.m !== 'stand') {
        pill.dataset.m = 'stand';
        pill.innerHTML = `<span>🚕 Piazzola Taxi · Chalet</span><button id="tx-go">Prendi Taxi (F)</button>`;
        pill.querySelector('#tx-go').onclick = apriMenu;
      }
    } else if (!vicino) {
      if (!pill.hidden) { pill.hidden = true; pill.dataset.m = ''; }
      if (!mod.hidden) mod.hidden = true;
    }
  }

  function inquadra(dt) {
    if (!viaggio) return 0;
    const s = Math.sin(viaggio.yaw), c = Math.cos(viaggio.yaw);
    const tx = viaggio.x - s * 6.8, ty = viaggio.y + 2.45, tz = viaggio.z - c * 6.8;
    const k = 1 - Math.exp(-dt * 5.5);
    camera.position.x += (tx - camera.position.x) * k;
    camera.position.y += (ty - camera.position.y) * k;
    camera.position.z += (tz - camera.position.z) * k;
    camera.lookAt(viaggio.x + s * 4.0, viaggio.y + 1.15, viaggio.z + c * 4.0);
    return 54;
  }

  function premi() {
    if (viaggio) { scendi(false); return true; }
    if (vicino) { apriMenu(); return true; }
    return false;
  }

  return {
    get viaggio() { return !!viaggio; },
    get vel() { return vel; },
    get aperto() { return !mod.hidden; },
    update, inquadra, premi, scendi,
  };
}
