// Chromium headless via CDP, con la GPU vera (ANGLE su EGL). Usa il server di sviluppo già attivo.
import { spawn } from 'child_process'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
export const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out');
export const URL_ = process.env.URL_GIOCO || 'http://localhost:4174/';
export const sl = t => new Promise(r => setTimeout(r, t));
export async function apri({ url = URL_, telefono = false, gioco = false, w = 1600, h = 900 } = {}) {
  const porta = 9300 + process.pid % 600, prof = path.join(OUT, 'prof', String(process.env.PROFILO || 0)); fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
  const ch = spawn('chromium', ['--headless=new', '--remote-debugging-port=' + porta, '--user-data-dir=' + prof, `--window-size=${w},${h}`, '--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-automation', '--autoplay-policy=no-user-gesture-required', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  process.on('exit', () => ch.kill());
  let tabs; for (let i = 0; i < 40 && !tabs; i++) { await sl(300); try { tabs = await (await fetch(`http://127.0.0.1:${porta}/json`)).json(); } catch {} }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = new Map(), visti = new Set();
  const log = (...a) => { const s = a.join(' ').slice(0, 500); if (!visti.has(s)) { visti.add(s); console.log(s); } };
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) P.get(d.id)?.(d); else if (d.method === 'Runtime.exceptionThrown') log('ECCEZIONE', d.params.exceptionDetails.exception?.description); else if (d.method === 'Runtime.consoleAPICalled' && /error|warning/.test(d.params.type)) log(d.params.type, JSON.stringify(d.params.args.map(a => a.value ?? a.description))); else if (d.method === 'Log.entryAdded') log('LOG', d.params.entry.text, d.params.entry.url || ''); };
  const s = (method, params = {}) => new Promise(r => { P.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => { const r = await s('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? (r.result?.exceptionDetails ? 'ERR ' + r.result.exceptionDetails.exception?.description : null); };
  const foto = async n => { const r = await s('Page.captureScreenshot', { format: 'jpeg', quality: 88 }); fs.writeFileSync(path.join(OUT, 'shots', n + '.jpg'), Buffer.from(r.result.data, 'base64')); };
  const salva = (n, d) => fs.writeFileSync(path.join(OUT, 'shots', n + '.jpg'), Buffer.from(d.split(',')[1], 'base64'));
  const chiudi = () => { ws.close(); ch.kill(); process.exit(0); };
  await s('Runtime.enable'); await s('Log.enable'); await s('Page.enable');
  if (telefono) { await s('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 3, mobile: true, screenWidth: 844, screenHeight: 390 }); await s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); }
  // DATI=cartella: i file di /data presenti lì sostituiscono quelli del gioco, per provare una carta nuova senza toccare quella in uso
  if (process.env.DATI) {
    const di = ws.onmessage; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method !== 'Fetch.requestPaused') return di(m); const { requestId, request } = d.params, f = path.join(process.env.DATI, path.basename(new URL(request.url).pathname));
      if (fs.existsSync(f)) s('Fetch.fulfillRequest', { requestId, responseCode: 200, body: fs.readFileSync(f).toString('base64') }); else s('Fetch.continueRequest', { requestId }); };
    await s('Fetch.enable', { patterns: [{ urlPattern: '*/data/viterbo-*' }] });
  }
  const t0 = Date.now(); await s('Page.navigate', { url });
  if (gioco) {
    for (let i = 0; i < 180; i++) { await sl(500); if (await ev('self.__ready===true') === true) break; }
    console.log('pronto in', Date.now() - t0, 'ms ·', await ev(`document.getElementById('src').textContent`)); await sl(5000);
  } else await sl(1200);
  const vai = async (luogo, ora, mezzo = 'piedi') => { const r = await ev(`(()=>{const q=__g.city.places.find(p=>new RegExp(${JSON.stringify(luogo)},'i').test(p[0]));if(!q)return 'luogo assente';__g.day.speed=0;__g.day.set(${ora});__g.spawn(q[1],q[2]);__g.enter('${mezzo}');return q[0]})()`); await sl(2500); return r; };
  const conta = () => ev(`(()=>{const i=__g.renderer.info;i.autoReset=false;i.reset();__g.frame(.016);const o={call:i.render.calls,tri:i.render.triangles};i.autoReset=true;return JSON.stringify(o)})()`);
  return { s, ev, foto, salva, chiudi, vai, conta };
}
