// Banco di prova: tiene aperto un gioco solo e vi esegue gli script che riceve, così non si aspetta il caricamento ogni volta.
// uso: node tools/banco.mjs &   poi   curl -s --data-binary @prova.js http://127.0.0.1:7799   (lo script ha b = pagina, sl = pausa; «ricarica» ricarica il gioco, «fine» chiude)
import { createServer } from 'node:http'; import { apri, sl } from './cdp.mjs';
const O = { gioco: true, w: +process.env.W || 1000, h: +process.env.H || 600 }; const b = await apri(O); let coda = Promise.resolve(); const AF = (async () => {}).constructor;
const S = createServer((q, r) => { let t = ''; q.on('data', d => t += d).on('end', () => { coda = coda.then(async () => { try {
  if (t.trim() === 'fine') { r.end('chiuso\n'); setTimeout(() => b.chiudi(), 200); return; }
  if (t.trim() === 'ricarica') { await b.s('Page.reload'); await sl(3000); for (let i = 0; i < 300 && await b.ev('self.__ready===true') !== true; i++) await sl(500); await sl(4000); r.end('ricaricato\n'); return; }
  const o = await new AF('b', 'sl', t)(b, sl); r.end((typeof o === 'string' ? o : JSON.stringify(o)) + '\n'); } catch (e) { r.end('ERRORE ' + (e.stack || e) + '\n'); } }); }); }).listen(7799, '127.0.0.1', () => console.log('banco pronto'));
