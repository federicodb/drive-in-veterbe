// Genera la tavola HTML locale interattiva «Realtà vs Gioco» in ~/.cache/viterbo-lavoro/riferimenti/index.html.
// Uso: node tools/riferimenti/tavola.mjs [--out dir]
import fs from 'fs';
import os from 'os';
import path from 'path';

const DEFAULT_OUT = path.join(os.homedir(), '.cache/viterbo-lavoro/riferimenti');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const OUT = path.resolve(opt('--out', DEFAULT_OUT));

const manifestPath = path.join(OUT, 'manifest.json');
if (!fs.existsSync(manifestPath)) {
  console.error('manifest.json non trovato in', OUT);
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const dataJson = JSON.stringify(manifest).replace(/</g, '\\u003c');

const html = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Drive in Veterbe — Tavola riferimenti Realtà vs Gioco</title>
<style>
  :root {
    --bg: #121316; --card: #1b1d22; --line: #2c303a; --txt: #eef0f4; --mut: #9aa2b1;
    --acc: #e57a2e; --ok: #3ea86b; --warn: #d89b2b; --bl: #5596e6;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--txt); }
  header { position: sticky; top: 0; z-index: 10; background: #16181df2; backdrop-filter: blur(8px); border-bottom: 1px solid var(--line); padding: 12px 18px; }
  h1 { margin: 0 0 6px; font-size: 18px; font-weight: 650; }
  .stats { font-size: 13px; color: var(--mut); display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 10px; }
  .bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  select, button, input { background: var(--card); color: var(--txt); border: 1px solid var(--line); border-radius: 6px; padding: 6px 10px; font-size: 13px; }
  button { cursor: pointer; }
  button:hover { border-color: var(--acc); }
  .btn-acc { background: var(--acc); border-color: var(--acc); color: #111; font-weight: 600; }
  main { padding: 16px 18px 60px; display: grid; gap: 16px; max-width: 1500px; margin: 0 auto; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
  .card-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid var(--line); background: #17191e; }
  .badge { display: inline-block; padding: 2px 7px; border-radius: 99px; font-size: 11px; font-weight: 650; background: #292d38; color: var(--txt); }
  .b-p { background: #3b2a1c; color: #f6b376; }
  .b-px { background: #1f3328; color: #79d79f; }
  .b-mp { background: #1d2d3f; color: #7eb7f5; }
  .b-wm { background: #332a1b; color: #ebc16f; }
  .b-no { background: #3a2020; color: #f08a8a; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 2px; background: #0c0d0f; }
  @media (max-width: 820px) { .pair { grid-template-columns: 1fr; } }
  .pane { position: relative; min-height: 220px; display: flex; align-items: center; justify-content: center; background: #0d0e11; }
  .pane img { width: 100%; height: 320px; object-fit: cover; display: block; cursor: zoom-in; }
  .pane .lbl { position: absolute; top: 8px; left: 8px; background: #000b; color: #fff; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 5px; }
  .miss { color: var(--mut); font-size: 13px; padding: 24px; text-align: center; }
  .card-foot { padding: 10px 14px; display: grid; gap: 8px; font-size: 12.5px; }
  .meta { color: var(--mut); display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
  .meta a { color: #8cb8f5; text-decoration: none; }
  .meta a:hover { text-decoration: underline; }
  .ctrl { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .chip { padding: 4px 9px; border-radius: 99px; font-size: 12px; background: #23262e; border: 1px solid var(--line); color: var(--mut); cursor: pointer; }
  .chip.on { background: #3d2817; border-color: var(--acc); color: #ffd4b0; }
  .st-btn.on[data-st="da_sistemare"] { background: #472d18; border-color: var(--warn); color: #ffd88a; }
  .st-btn.on[data-st="in_blender"] { background: #192d47; border-color: var(--bl); color: #a7d1ff; }
  .st-btn.on[data-st="ok"] { background: #183a26; border-color: var(--ok); color: #9be8b8; }
  .nota { flex: 1; min-width: 200px; }
  dialog { max-width: 96vw; max-height: 94vh; padding: 0; border: 1px solid var(--line); border-radius: 8px; background: #000; }
  dialog::backdrop { background: #000c; }
  dialog img { max-width: 95vw; max-height: 90vh; display: block; }
</style>
</head>
<body>
<header>
  <h1>Drive in Veterbe — Audit «Realtà vs Gioco»</h1>
  <div class="stats" id="stats"></div>
  <div class="bar">
    <select id="f-via"><option value="">Tutte le vie</option></select>
    <select id="f-fonte">
      <option value="">Tutte le fonti</option>
      <option value="panoramax">Panoramax</option>
      <option value="mapillary">Mapillary</option>
      <option value="wikimedia">Wikimedia</option>
      <option value="none">Scoperti (senza foto)</option>
    </select>
    <select id="f-stato">
      <option value="">Tutti gli stati</option>
      <option value="da_sistemare">Da sistemare</option>
      <option value="in_blender">In Blender</option>
      <option value="ok">OK</option>
      <option value="vuoto">Non valutati</option>
    </select>
    <select id="f-cat">
      <option value="">Tutte le categorie</option>
      <option value="Edificio/Facciata">Edificio/Facciata</option>
      <option value="Arredo urbano">Arredo urbano</option>
      <option value="Segnaletica reale">Segnaletica reale</option>
      <option value="Verde/Tinta">Verde/Tinta</option>
    </select>
    <button class="btn-acc" id="btn-export">Esporta lista interventi JSON</button>
  </div>
</header>
<main id="lista"></main>
<dialog id="lb"><img id="lb-img" alt=""></dialog>
<script>
const MANIFEST = ${dataJson};
const KEY = 'viterbo-riferimenti-audit-v1';
const CATS = ['Edificio/Facciata', 'Arredo urbano', 'Segnaletica reale', 'Verde/Tinta'];
const STATI = [['da_sistemare', 'Da sistemare'], ['in_blender', 'In Blender'], ['ok', 'OK']];
let audit = {};
try { audit = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
const saveAudit = () => localStorage.setItem(KEY, JSON.stringify(audit));
const getA = id => audit[id] || (audit[id] = { stato: '', cats: [], nota: '' });

const fVia = document.getElementById('f-via');
for (const v of MANIFEST.vie) {
  const o = document.createElement('option');
  o.value = v; o.textContent = v; fVia.append(o);
}
const fFonte = document.getElementById('f-fonte');
const fStato = document.getElementById('f-stato');
const fCat = document.getElementById('f-cat');
const lista = document.getElementById('lista');
const stats = document.getElementById('stats');
const lb = document.getElementById('lb');
const lbImg = document.getElementById('lb-img');
lb.addEventListener('click', () => lb.close());

function aggiornaStats() {
  const tot = MANIFEST.scorci.length;
  const px = MANIFEST.scorci.filter(s => s.fonte === 'panoramax').length;
  const mp = MANIFEST.scorci.filter(s => s.fonte === 'mapillary').length;
  const wm = MANIFEST.scorci.filter(s => s.fonte === 'wikimedia').length;
  const no = MANIFEST.scorci.filter(s => !s.fonte).length;
  const da = Object.values(audit).filter(a => a.stato === 'da_sistemare').length;
  const bl = Object.values(audit).filter(a => a.stato === 'in_blender').length;
  const ok = Object.values(audit).filter(a => a.stato === 'ok').length;
  stats.innerHTML =
    \`<span>Scorci: <b>\${tot}</b> (passo \${MANIFEST.passoM} m)</span>\` +
    \`<span>Panoramax: <b>\${px}</b> · Mapillary: <b>\${mp}</b> · Wikimedia: <b>\${wm}</b> · Scoperti: <b>\${no}</b></span>\` +
    \`<span>Audit: <b>\${da}</b> da sistemare · <b>\${bl}</b> in Blender · <b>\${ok}</b> OK</span>\`;
}

function copia(txt, btn) {
  navigator.clipboard?.writeText(txt).then(() => {
    const prev = btn.textContent; btn.textContent = 'Copiato!'; setTimeout(() => btn.textContent = prev, 1200);
  });
}

function render() {
  aggiornaStats();
  lista.innerHTML = '';
  const items = MANIFEST.scorci.filter(s => {
    const a = audit[s.id] || { stato: '', cats: [] };
    if (fVia.value && s.via !== fVia.value) return false;
    if (fFonte.value === 'none' && s.fonte) return false;
    if (fFonte.value && fFonte.value !== 'none' && s.fonte !== fFonte.value) return false;
    if (fStato.value === 'vuoto' && a.stato) return false;
    if (fStato.value && fStato.value !== 'vuoto' && a.stato !== fStato.value) return false;
    if (fCat.value && !(a.cats || []).includes(fCat.value)) return false;
    return true;
  });

  for (const s of items) {
    const a = getA(s.id);
    const card = document.createElement('section');
    card.className = 'card';
    const bFonte = s.fonte === 'panoramax' ? 'b-px' : s.fonte === 'mapillary' ? 'b-mp' : s.fonte === 'wikimedia' ? 'b-wm' : 'b-no';
    const cmdBl = \`sh tools/blender/bl.sh -P "$PWD/tools/riferimenti/scena_blender.py" -- \${s.id}\`;
    const poseTxt = \`x=\${s.x}, y=\${s.y ?? '?'}, z=\${s.z}, az=\${s.azimuth}°\`;

    card.innerHTML = \`
      <div class="card-head">
        <div>
          <span class="badge b-p">P\${s.priorita}</span>
          <b>\${s.via}</b> · #\${String(s.indice).padStart(3,'0')} (\${s.progM} m · \${s.verso})
          <span class="badge \${bFonte}">\${s.fonte || 'scoperto'}\${s.is360 ? ' 360°' : ''}</span>
        </div>
        <div class="ctrl">
          <button type="button" class="cp-bl" title="\${cmdBl}">Copia comando Blender</button>
          <button type="button" class="cp-pos" title="\${poseTxt}">Copia posa</button>
        </div>
      </div>
      <div class="pair">
        <div class="pane">
          <span class="lbl">Realtà\${s.fonte ? ' · ' + s.fonte : ''}</span>
          \${s.fileReale ? \`<img src="\${s.fileReale}" loading="lazy" alt="Realtà \${s.id}">\` : '<div class="miss">Nessuna foto open entro 25 m.<br>Imposta MAPILLARY_TOKEN o fotografa sul posto.</div>'}
        </div>
        <div class="pane">
          <span class="lbl">Gioco · \${poseTxt}</span>
          \${s.fileGioco ? \`<img src="\${s.fileGioco}" loading="lazy" alt="Gioco \${s.id}">\` : '<div class="miss">Scatto gioco non ancora generato.<br>Esegui: node tools/riferimenti/scatta.mjs</div>'}
        </div>
      </div>
      <div class="card-foot">
        <div class="meta">
          <span>ID: <code>\${s.id}</code></span>
          <span>WGS84: \${s.lat}, \${s.lon}</span>
          \${s.distanzaM != null ? \`<span>Δpos: \${s.distanzaM} m\${s.scartoAz != null ? ' · Δaz: ' + s.scartoAz + '°' : ''}</span>\` : ''}
          \${s.autore ? \`<span>Autore: \${s.autore}</span>\` : ''}
          \${s.data ? \`<span>Data: \${s.data}</span>\` : ''}
          \${s.licenza ? \`<span>Licenza: \${s.licenza}</span>\` : ''}
          \${s.urlPagina ? \`<a href="\${s.urlPagina}" target="_blank" rel="noopener">Fonte originale ↗</a>\` : ''}
        </div>
        <div class="ctrl">
          \${STATI.map(([k, l]) => \`<button type="button" class="st-btn \${a.stato === k ? 'on' : ''}" data-st="\${k}">\${l}</button>\`).join('')}
          \${CATS.map(c => \`<span class="chip \${(a.cats || []).includes(c) ? 'on' : ''}" data-cat="\${c}">\${c}</span>\`).join('')}
          <input type="text" class="nota" placeholder="Note intervento (es. arco in peperino, cartello ZTL, lampione…)" value="\${(a.nota || '').replace(/"/g, '&quot;')}">
        </div>
      </div>
    \`;

    card.querySelectorAll('img').forEach(img => img.addEventListener('click', () => { lbImg.src = img.src; lb.showModal(); }));
    card.querySelector('.cp-bl').addEventListener('click', e => copia(cmdBl, e.target));
    card.querySelector('.cp-pos').addEventListener('click', e => copia(poseTxt, e.target));
    card.querySelectorAll('.st-btn').forEach(btn => btn.addEventListener('click', () => {
      a.stato = a.stato === btn.dataset.st ? '' : btn.dataset.st;
      saveAudit(); render();
    }));
    card.querySelectorAll('.chip').forEach(ch => ch.addEventListener('click', () => {
      const c = ch.dataset.cat, i = a.cats.indexOf(c);
      if (i >= 0) a.cats.splice(i, 1); else a.cats.push(c);
      saveAudit(); ch.classList.toggle('on');
    }));
    card.querySelector('.nota').addEventListener('input', e => { a.nota = e.target.value; saveAudit(); });
    lista.append(card);
  }
}

document.getElementById('btn-export').addEventListener('click', () => {
  const out = MANIFEST.scorci
    .map(s => ({ ...s, audit: audit[s.id] || null }))
    .filter(s => s.audit && (s.audit.stato || s.audit.cats?.length || s.audit.nota));
  const blob = new Blob([JSON.stringify({ esportato: new Date().toISOString(), interventi: out }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'interventi-viterbo.json';
  a.click();
});

[fVia, fFonte, fStato, fCat].forEach(el => el.addEventListener('change', render));
render();
</script>
</body>
</html>
`;

const outHtml = path.join(OUT, 'index.html');
fs.writeFileSync(outHtml, html);
console.log(`Tavola HTML generata: ${outHtml} (${manifest.scorci.length} scorci)`);
