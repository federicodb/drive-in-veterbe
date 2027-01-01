// Scatta gli screenshot del gioco nella stessa esatta posa (x, z, azimuth) dei riferimenti estratti in manifest.json.
// Uso: node tools/riferimenti/scatta.mjs [--out dir] [--id id1,id2] [--via slug] [--solo-mancanti] [--ora 15.5]
import fs from 'fs';
import os from 'os';
import path from 'path';
import { apri, sl } from '../cdp.mjs';

const DEFAULT_OUT = path.join(os.homedir(), '.cache/viterbo-lavoro/riferimenti');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const OUT = path.resolve(opt('--out', DEFAULT_OUT));
const IDS = new Set(opt('--id', '').split(',').map(s => s.trim()).filter(Boolean));
const VIA = opt('--via', '').trim();
const SOLO_MANCANTI = args.includes('--solo-mancanti');
const SOLO_CON_FOTO = args.includes('--solo-con-foto');
const ORA = Number(opt('--ora', 15.5)) || 15.5;
const URL_GIOCO = process.env.URL_GIOCO || 'http://localhost:5174/';

const manifestPath = path.join(OUT, 'manifest.json');
if (!fs.existsSync(manifestPath)) {
  console.error('manifest.json non trovato in', OUT, '— esegui prima: node tools/riferimenti/estrai.mjs');
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const target = manifest.scorci.filter(sc => {
  if (IDS.size && !IDS.has(sc.id)) return false;
  if (VIA && sc.slugVia !== VIA && sc.via.toLowerCase() !== VIA.toLowerCase()) return false;
  if (SOLO_CON_FOTO && !sc.fileReale) return false;
  if (SOLO_MANCANTI && sc.fileGioco && fs.existsSync(path.join(OUT, sc.fileGioco))) return false;
  return true;
});

if (!target.length) {
  console.log('Nessuno scorcio da scattare con i filtri indicati.');
  process.exit(0);
}

process.env.PROFILO = process.env.PROFILO || 'riferimenti';
console.log(`Avvio scatti gioco (${target.length} pose) da ${URL_GIOCO} → ${OUT}`);
const b = await apri({ url: URL_GIOCO, gioco: true, w: 960, h: 540 });

// Prepara clima sereno, luce fissa, HUD nascosto
await b.ev(`(() => {
  __g.day.speed = 0;
  __g.day.set(${ORA});
  __g.aria.scegli('sereno');
  __g.aria.vai('sereno', true);
  __g.renderer.domElement.classList.add('scatto-main');
  const st = document.createElement('style');
  st.textContent = 'body * { visibility: hidden !important; } canvas.scatto-main { visibility: visible !important; }';
  document.head.append(st);
  __g.enter('piedi');
})()`);
await sl(800);

let fatti = 0;
for (const sc of target) {
  const rad = (sc.azimuth * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dz = -Math.cos(rad);
  const y = await b.ev(`(async () => {
    const x = ${sc.x}, z = ${sc.z};
    __g.spawn(x - ${dx} * 6, z - ${dz} * 6);
    __g.city.stream(x, z, 0, true);
    for (let i = 0; i < 16 && __g.city.suoloCotto?.attesa; i++) await new Promise(r => setTimeout(r, 60));
    __g.city.stream(x, z, 0, false);
    const h = __g.H(x, z);
    const ey = h + 1.65;
    __g.occhio = c => {
      if (Math.abs(c.fov - 60) > 0.05) { c.fov = 60; c.updateProjectionMatrix(); }
      c.position.set(x, ey, z);
      c.lookAt(x + ${dx} * 20, ey - 0.3, z + ${dz} * 20);
    };
    for (let i = 0; i < 4; i++) {
      __g.city.lavora?.();
      await new Promise(r => requestAnimationFrame(r));
    }
    return +h.toFixed(3);
  })()`);

  await sl(450);
  const shot = await b.s('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
  const num = String(sc.indice).padStart(3, '0');
  const rel = path.join(sc.slugVia, `gioco_${num}.jpg`);
  const abs = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, Buffer.from(shot.result.data, 'base64'));

  sc.y = typeof y === 'number' && Number.isFinite(y) ? y : sc.y;
  sc.fileGioco = rel;
  fatti++;
  if (fatti % 5 === 0 || fatti === target.length) {
    console.log(`  [${fatti}/${target.length}] ${sc.id} (x=${sc.x}, y=${sc.y}, z=${sc.z}, az=${sc.azimuth}°)`);
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  }
}

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
console.log(`Completati ${fatti} scatti. Manifest aggiornato: ${manifestPath}`);
b.chiudi();
