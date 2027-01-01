// Eventi random notturni: risse in centro storico o al Terminal Bus del Sacrario.
// Se il giocatore segnala alla Polizia (tasto R o pulsante HUD), in pochi secondi arriva una volante con lampeggianti e sirena,
// scendono 2 agenti che arrestano i colpevoli e assegnano un bonus civico di +200 €.
import * as THREE from 'three';
import { loadPeople, makePerson, gesto } from './people.js';
import { playerCar, contactShadow } from './vehicles.js';

// Punti caldi notturni (tutti verificati fuori carreggiata su slarghi/banchine)
const LUOGHI_RISSA = [
  { nome: 'Terminal Bus del Sacrario', x: -318.0, z: -64.5, vx: -312.0, vz: -58.5 },
  { nome: 'Piazza San Carluccio', x: -130.5, z: 392.0, vx: -124.0, vz: 386.0 },
  { nome: 'Piazza della Morte', x: -308.0, z: 307.5, vx: -300.0, vz: 304.0 },
  { nome: 'Piazza del Gesù', x: -256.5, z: 199.0, vx: -249.0, vz: 195.0 },
  { nome: 'Piazza della Rocca', x: -158.0, z: -454.0, vx: -150.0, vz: -446.0 },
  { nome: 'Piazza delle Erbe', x: -110.0, z: -40.0, vx: -104.0, vz: -34.0 },
];

export function creaRisse({ scene, city, H, snd, nota, incassa }) {
  const root = new THREE.Group();
  root.name = 'risse_notturne';
  scene.add(root);

  // Pulsante HUD per segnalare la rissa alla Polizia (tasto X o clic/tap)
  const btn = document.createElement('button');
  btn.id = 'btn-rissa';
  btn.type = 'button';
  btn.hidden = true;
  btn.style.cssText = 'position:fixed;bottom:92px;left:50%;transform:translateX(-50%);z-index:26;padding:10px 18px;border:none;border-radius:10px;background:rgba(185,28,28,.94);color:#fff;font:600 14px/1.2 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.45);cursor:pointer;backdrop-filter:blur(6px)';
  document.body.appendChild(btn);

  let modelli = null, caricando = false;
  let stato = null; // { luogo, fase: 'rissa'|'chiamata'|'arresto'|'via', t, rissosi:[], agenti:[], volante, luci[], posV, startV, endV, sirenaT }
  let cooldown = 18; // attesa prima del prossimo evento notturno

  function assicuraModelli() {
    if (modelli || caricando) return;
    caricando = true;
    loadPeople(['uomo2', 'uomo4', 'uomo6', 'uomo1']).then(g => { modelli = g; caricando = false; }).catch(() => { caricando = false; });
  }

  function creaVolante() {
    const g = new THREE.Group();
    const car = playerCar(0x1b56a8); // livrea blu Polizia di Stato
    g.add(car.G);
    const sh = contactShadow(2.2, 4.4);
    const sm = new THREE.Mesh(sh.geo, sh.mat);
    sm.position.y = 0.03;
    g.add(sm);
    // Barra lampeggianti blu sul tetto
    const barra = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 0.24), new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.4 }));
    barra.position.set(0, 1.56, 0.1);
    g.add(barra);
    const luci = [];
    for (const sx of [-0.34, 0.34]) {
      const m = new THREE.MeshBasicMaterial({ color: 0x258bff });
      const gem = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.22), m);
      gem.position.set(sx, 1.58, 0.1);
      g.add(gem);
      const pl = new THREE.PointLight(0x258bff, 0, 18, 2);
      pl.position.set(sx, 1.85, 0.1);
      g.add(pl);
      luci.push({ m, pl });
    }
    return { g, luci };
  }

  function pulisci() {
    if (!stato) return;
    for (const p of [...stato.rissosi, ...stato.agenti]) root.remove(p.m.G);
    if (stato.volante) root.remove(stato.volante.g);
    stato = null;
    btn.hidden = true;
    cooldown = 55 + Math.random() * 45;
  }

  function avviaRissa(luogo) {
    if (!modelli) return;
    const y0 = (city.quota || H)(luogo.x, luogo.z);
    const rissosi = [];
    const tinteR = [
      { sopra: 0x22252b, sotto: 0x1c1e24 },
      { sopra: 0x6e2424, sotto: 0x252830 },
      { sopra: 0x3a3d42, sotto: 0x1f2228 },
    ];
    const cast = ['uomo2', 'uomo6', 'uomo4'];
    for (let i = 0; i < 3; i++) {
      const m = makePerson(modelli[cast[i]], { tinte: tinteR[i], aspetto: {} });
      m.setLod(1);
      const ang = (i / 3) * Math.PI * 2;
      const rx = luogo.x + Math.cos(ang) * 0.72, rz = luogo.z + Math.sin(ang) * 0.72;
      m.G.position.set(rx, (city.quota || H)(rx, rz), rz);
      m.G.rotation.y = Math.atan2(luogo.x - rx, luogo.z - rz);
      root.add(m.G);
      rissosi.push({ m, rx, rz, ang, phase: i * 1.9 });
    }
    stato = { luogo, fase: 'rissa', t: 0, rissosi, agenti: [], volante: null, sirenaT: 0, urlaT: 0 };
  }

  function segnala() {
    if (!stato || stato.fase !== 'rissa') return false;
    stato.fase = 'chiamata';
    stato.t = 0;
    btn.hidden = true;
    nota?.(`Segnalazione inviata al 112: Volante della Polizia in arrivo a ${stato.luogo.nome}!`);
    snd?.hit?.(880, 0.14, 0.22, 6);

    // Prepara la volante della Polizia a ~65 m di distanza lungo la strada più vicina
    const l = stato.luogo;
    const nr = city.nearRoad?.(l.vx, l.vz, r => r.car);
    const ex = nr ? nr.x : l.vx, ez = nr ? nr.z : l.vz;
    const ang = nr ? nr.a : 0;
    const sx = ex - Math.sin(ang) * 65, sz = ez - Math.cos(ang) * 65;
    const vol = creaVolante();
    vol.g.position.set(sx, (city.quota || H)(sx, sz), sz);
    vol.g.rotation.y = Math.atan2(ex - sx, ez - sz);
    root.add(vol.g);
    stato.volante = vol;
    stato.startV = { x: sx, z: sz };
    stato.endV = { x: ex, z: ez };
    return true;
  }

  btn.onclick = () => segnala();
  window.addEventListener('keydown', e => {
    if (e.code === 'KeyX' && stato?.fase === 'rissa' && !btn.hidden) { e.preventDefault(); segnala(); }
  });

  return {
    root,
    segnala,
    get attiva() { return stato; },
    update(dt, playerPos, ora) {
      const notte = ora >= 20.5 || ora < 5.0;
      if (!notte) {
        if (stato) pulisci();
        return;
      }
      assicuraModelli();
      if (!modelli) return;

      const px = playerPos.x, pz = playerPos.z;
      if (!stato) {
        cooldown -= dt;
        if (cooldown <= 0) {
          // Scegli un luogo caldo notturno entro 170 m dal giocatore
          const vic = LUOGHI_RISSA.filter(l => {
            const d = Math.hypot(l.x - px, l.z - pz);
            return d > 18 && d < 175;
          });
          if (vic.length) {
            avviaRissa(vic[Math.floor(Math.random() * vic.length)]);
          } else {
            cooldown = 12;
          }
        }
        return;
      }

      stato.t += dt;
      const l = stato.luogo;
      const distP = Math.hypot(l.x - px, l.z - pz);
      if (distP > 240 && stato.fase === 'rissa') { pulisci(); return; }

      // 1) Fase rissa attiva: animazione concitata + spintoni + pulsante segnalazione entro 48 m
      if (stato.fase === 'rissa' || stato.fase === 'chiamata') {
        stato.urlaT -= dt;
        if (stato.urlaT <= 0 && distP < 42) {
          stato.urlaT = 1.6 + Math.random() * 1.4;
          snd?.hit?.(210 + Math.random() * 90, 0.08, 0.14 * Math.max(0.2, 1 - distP / 45), 1.8);
        }
        stato.rissosi.forEach((r, i) => {
          const osc = Math.sin(stato.t * 6.5 + i * 2.1) * 0.18;
          const nx = r.rx + Math.cos(r.ang) * osc, nz = r.rz + Math.sin(r.ang) * osc;
          r.m.G.position.set(nx, (city.quota || H)(nx, nz), nz);
          r.m.G.rotation.y = Math.atan2(l.x - nx, l.z - nz) + Math.sin(stato.t * 4.5 + i) * 0.25;
          r.phase += dt * 4.2;
          r.m.animate(0.8, r.phase, false, dt, stato.t + i, 0, 0);
          gesto(r.m, 'litiga', 1.0, stato.t * 1.4 + i * 1.7, 1.0);
        });
      }

      if (stato.fase === 'rissa') {
        const vic = distP < 48;
        btn.hidden = !vic;
        if (vic) btn.textContent = `🚨 Rissa: ${l.nome} — Segnala Polizia (X)`;
        if (stato.t > 90) pulisci();
        return;
      }

      // Lampeggianti blu e sirena bitonale Polizia
      if (stato.volante) {
        const flash = Math.floor(stato.t * 8) % 2;
        stato.volante.luci.forEach((lu, i) => {
          const on = i === flash;
          lu.m.color.setHex(on ? 0x3ba4ff : 0x0a1c38);
          lu.pl.intensity = on ? 9.5 : 0.4;
        });
      }

      // 2) Fase chiamata: la volante arriva in 6.5 secondi con sirena bitonale
      if (stato.fase === 'chiamata') {
        const dur = 6.5;
        const u = Math.min(1, stato.t / dur);
        const ease = 1 - Math.pow(1 - u, 3);
        const vx = stato.startV.x + (stato.endV.x - stato.startV.x) * ease;
        const vz = stato.startV.z + (stato.endV.z - stato.startV.z) * ease;
        stato.volante.g.position.set(vx, (city.quota || H)(vx, vz), vz);
        stato.sirenaT -= dt;
        if (stato.sirenaT <= 0 && distP < 120) {
          stato.sirenaT = 0.42;
          const notaHz = Math.floor(stato.t * 2.4) % 2 === 0 ? 660 : 510;
          snd?.hit?.(notaHz, 0.36, 0.14 * Math.max(0.25, 1 - distP / 120), 0.25);
        }
        if (u >= 1) {
          // Volante arrivata: scendono 2 agenti in divisa blu Polizia di Stato
          stato.fase = 'arresto';
          stato.t = 0;
          for (const sx of [-1.4, 1.4]) {
            const ag = makePerson(modelli.uomo1, { tinte: { sopra: 0x132b54, sotto: 0x101c34 }, aspetto: {} });
            ag.setLod(1);
            const ax = stato.endV.x + sx, az = stato.endV.z + 1.2;
            ag.G.position.set(ax, (city.quota || H)(ax, az), az);
            root.add(ag.G);
            stato.agenti.push({ m: ag, x: ax, z: az, phase: 0 });
          }
          nota?.('La Polizia è intervenuta e sta fermando i responsabili!');
        }
        return;
      }

      // 3) Fase arresto (7 secondi): gli agenti raggiungono i rissosi e li scortano alla volante, poi +200 €
      if (stato.fase === 'arresto') {
        const u = Math.min(1, stato.t / 3.2);
        stato.agenti.forEach((a, i) => {
          const tx = l.x + (i === 0 ? -0.9 : 0.9), tz = l.z + 0.5;
          const mx = stato.t < 3.2 ? a.x + (tx - a.x) * u : tx + (stato.endV.x - tx) * Math.min(1, (stato.t - 3.2) / 3.5);
          const mz = stato.t < 3.2 ? a.z + (tz - a.z) * u : tz + (stato.endV.z - tz) * Math.min(1, (stato.t - 3.2) / 3.5);
          a.m.G.position.set(mx, (city.quota || H)(mx, mz), mz);
          a.m.G.rotation.y = Math.atan2(stato.t < 3.2 ? l.x - mx : stato.endV.x - mx, stato.t < 3.2 ? l.z - mz : stato.endV.z - mz);
          a.phase += dt * 4.5;
          a.m.animate(1.4, a.phase, false, dt, stato.t + i, 0, 0);
        });
        stato.rissosi.forEach((r, i) => {
          if (stato.t < 3.2) {
            r.m.animate(0, r.phase, false, dt, stato.t + i, 0, 0);
          } else {
            const w = Math.min(1, (stato.t - 3.2) / 3.5);
            const mx = r.rx + (stato.endV.x - r.rx) * w, mz = r.rz + (stato.endV.z - r.rz) * w;
            r.m.G.position.set(mx, (city.quota || H)(mx, mz), mz);
            r.m.G.rotation.y = Math.atan2(stato.endV.x - mx, stato.endV.z - mz);
            r.phase += dt * 3.8;
            r.m.animate(1.2, r.phase, false, dt, stato.t + i, 0, 0);
          }
        });
        if (stato.t >= 6.8) {
          incassa?.(200);
          nota?.('Colpevoli arrestati dalla Polizia! Grazie per la segnalazione (+200 €).');
          snd?.hit?.(1175, 0.22, 0.25, 10);
          pulisci();
        }
      }
    },
  };
}
