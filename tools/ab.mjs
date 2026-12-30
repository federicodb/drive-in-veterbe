// Confronto fra due versioni a turni alterni, a freddo di condizioni: node tools/ab.mjs ff|ch urlA urlB [giri]
const [q, A, B, giri = 2] = process.argv.slice(2); const { spawnSync } = await import('child_process');
if (process.env.UNO) {
  const { apri, sl } = await import(q === 'ch' ? './cdp.mjs' : './ff.mjs'); const b = await apri({ gioco: true, w: 1920, h: 960, url: A }); const R = [];
  for (const [l, m] of [['Cattedrale', 'gatto'], ['Porta Romana', 'auto'], ['San Pellegrino', 'piedi']]) { await b.vai(l, 18.5, m); await sl(4500); R.push(await b.ev(`new Promise(r=>{const L=[];let p=performance.now();const t=p;const f=()=>{const q=performance.now();L.push(q-p);p=q;q-t>3000?r(L):requestAnimationFrame(f)};requestAnimationFrame(f)}).then(L=>{L.sort((a,b)=>a-b);return (1000*L.length/L.reduce((a,b)=>a+b,0)).toFixed(0)+' fps (95%: '+L[L.length*.95|0].toFixed(0)+' ms, pr '+__g.renderer.getPixelRatio().toFixed(2)+')'})`)); }
  console.log(R.join(' · ')); b.chiudi();
} else for (let i = 0; i < giri; i++) for (const [n, u] of [['A', A], ['B', B]]) { const r = spawnSync('node', [process.argv[1], q, u], { env: { ...process.env, UNO: 1 }, encoding: 'utf8', timeout: 60000 }); console.log(n, (r.stdout || '').split('\n').filter(s => /fps/.test(s)).join('') || 'NIENTE ' + r.stdout.slice(-300) + r.stderr.slice(-200)); }
