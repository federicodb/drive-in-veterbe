// Come cdp.mjs ma in Firefox (WebDriver BiDi): lì le chiamate WebGL costano più che in Chromium. Stessa interfaccia minima: ev, foto, vai, conta, chiudi.
import { spawn } from 'child_process'; import fs from 'fs'; import path from 'path'; import { OUT, URL_, sl } from './cdp.mjs';
export { sl };
export async function apri({ url = URL_, gioco = false, w = 1920, h = 960 } = {}) {
  const porta = 9950 + process.pid % 40, prof = path.join(OUT, 'proff', String(process.env.PROFILO || 0)); fs.mkdirSync(prof, { recursive: true }); fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
  fs.writeFileSync(prof + '/user.js', 'user_pref("browser.shell.checkDefaultBrowser",false);user_pref("media.autoplay.default",0);user_pref("datareporting.policy.dataSubmissionEnabled",false);user_pref("app.update.enabled",false);user_pref("toolkit.telemetry.enabled",false);\n');
  // FF_SCHERMO=nome: dentro uno schermo virtuale accelerato (senza, Firefox compone via software e gli fps non valgono):
  //   SEMPRE con una XDG_RUNTIME_DIR propria (mktemp -d, chmod 700): altrimenti il portale documenti della sessione di prova smonta /run/user/$UID/doc dell'utente e i Flatpak non partono più
  //   dbus-run-session mutter --headless --wayland --no-x11 --virtual-monitor 1920x1080@60 --wayland-display=prova
  const vero = process.env.FF_SCHERMO, ch = spawn('firefox', [...(vero ? [] : ['--headless']), '--no-remote', '--profile', prof, '--remote-debugging-port=' + porta, `--width=${w}`, `--height=${h}`, 'about:blank'], { stdio: 'ignore', env: vero ? { ...process.env, WAYLAND_DISPLAY: vero, MOZ_ENABLE_WAYLAND: '1', GDK_BACKEND: 'wayland', DISPLAY: '' } : process.env }); process.on('exit', () => ch.kill());
  let ws; for (let i = 0; i < 60 && !ws; i++) { await sl(300); ws = await new Promise(r => { const q = new WebSocket(`ws://127.0.0.1:${porta}/session`); q.onopen = () => r(q); q.onerror = () => r(null); }); }
  let id = 0; const P = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) P.get(d.id)?.(d); else if (d.method === 'log.entryAdded' && d.params.level === 'error') console.log('ERRORE', String(d.params.text).slice(0, 300)); };
  const s = (method, params = {}) => new Promise(r => { P.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await s('session.new', { capabilities: {} }); await s('session.subscribe', { events: ['log.entryAdded'] });
  const ctx = (await s('browsingContext.getTree', {})).result.contexts[0].context; await s('browsingContext.setViewport', { context: ctx, viewport: { width: w, height: h } });
  const ev = async e => { const r = await s('script.evaluate', { expression: e, target: { context: ctx }, awaitPromise: true }); const q = r.result; return q?.type === 'success' ? q.result.value : 'ERR ' + (q?.exceptionDetails?.text || JSON.stringify(r).slice(0, 200)); };
  const foto = async n => { const r = await s('browsingContext.captureScreenshot', { context: ctx, format: { type: 'image/jpeg', quality: .88 } }); fs.writeFileSync(path.join(OUT, 'shots', n + '.jpg'), Buffer.from(r.result.data, 'base64')); };
  const chiudi = () => { ws.close(); ch.kill(); process.exit(0); };
  const t0 = Date.now(); await s('browsingContext.navigate', { context: ctx, url, wait: 'interactive' });
  if (gioco) { for (let i = 0; i < 180; i++) { await sl(500); if (await ev('self.__ready===true') === true) break; } console.log('pronto in', Date.now() - t0, 'ms'); await sl(3000); }
  const vai = async (luogo, ora, mezzo = 'piedi') => { const r = await ev(`(()=>{const q=__g.city.places.find(p=>new RegExp(${JSON.stringify(luogo)},'i').test(p[0]));if(!q)return 'luogo assente';__g.day.speed=0;__g.day.set(${ora});__g.spawn(q[1],q[2]);__g.enter('${mezzo}');return q[0]})()`); await sl(2500); return r; };
  const conta = () => ev(`(()=>{const i=__g.renderer.info;i.autoReset=false;i.reset();__g.frame(.016);const o={call:i.render.calls,tri:i.render.triangles};i.autoReset=true;return JSON.stringify(o)})()`);
  return { s, ev, foto, chiudi, vai, conta };
}
