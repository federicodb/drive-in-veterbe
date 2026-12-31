"""Forma 3D di un veicolo da una fotografia, su Colab T4: TripoSG (codice e pesi MIT, VAST-AI) solo per la geometria; sfondo tolto con rembg/ISNet (licenza aperta).
Le fotografie servono da riferimento e restano fuori dal progetto: dal modello esce solo una maglia senza colori, che poi si raddrizza, si misura e si rifà in Blender.
uso: invia.sh --gpu T4 --upload foto.jpg … tools/veicoli/forme.py passi=40 semi=1 minuti=28   (minuti: almeno 8 meno di --max-min)"""
import sys, os, time, subprocess, json; sys.path.insert(0, "/content")
from comune import args, input_files, pip, segnale, gpu_info, fine_lavoro, USCITA
A = dict(a.split('=') for a in args() if '=' in a); PASSI = int(A.get('passi', 40)); SEMI = int(A.get('semi', 1)); os.makedirs(USCITA, exist_ok=True)
print(gpu_info(), flush=True); subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'diffusers==0.34.0', 'transformers==4.52.4', 'huggingface_hub<1'], check=True)      # versioni dell'epoca di TripoSG
pip({'einops': 'einops', 'trimesh': 'trimesh', 'omegaconf': 'omegaconf', 'peft': 'peft', 'jaxtyping': 'jaxtyping', 'typeguard': 'typeguard', 'fast-simplification': 'fast_simplification', 'rembg': 'rembg', 'onnxruntime': 'onnxruntime'})
if not os.path.exists('/content/TripoSG'): subprocess.run(['git', 'clone', '-q', '--depth', '1', 'https://github.com/VAST-AI-Research/TripoSG', '/content/TripoSG'], check=True)
sys.path.insert(0, '/content/TripoSG')
import numpy as np, torch, fast_simplification as fs
from PIL import Image
from rembg import new_session, remove
from huggingface_hub import snapshot_download
sess = new_session('isnet-general-use', providers=['CPUExecutionProvider']); F = [f for f in input_files() if f.lower().endswith(('.jpg', '.png'))]; P = {}
for f in F:                                         # ritaglio su fondo bianco, soggetto al centro col 10% di margine
    im = Image.open(f).convert('RGB'); k = 1400 / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); m = np.asarray(remove(im, session=sess, only_mask=True)).astype(np.float32) / 255
    from scipy import ndimage as nd
    L, n = nd.label(m > .5); g = L == (1 + np.argmax(nd.sum(m > .5, L, range(1, n + 1)))); m = m * nd.binary_dilation(g, iterations=4); y, x = np.where(m > .5); y0, y1, x0, x1 = y.min(), y.max() + 1, x.min(), x.max() + 1
    a = np.asarray(im).astype(np.float32) * m[..., None] + 255 * (1 - m[..., None]); c = a[y0:y1, x0:x1].astype(np.uint8); s = round(max(c.shape[:2]) * 1.2); q = Image.new('RGB', (s, s), (255, 255, 255)); q.paste(Image.fromarray(c), ((s - c.shape[1]) // 2, (s - c.shape[0]) // 2)); nm = os.path.basename(f).rsplit('.', 1)[0]; P[nm] = q.resize((1024, 1024), Image.LANCZOS); P[nm].resize((320, 320)).save(f'{USCITA}/{nm}_ritaglio.jpg'); print('ritaglio', nm, flush=True)
from triposg.pipelines.pipeline_triposg import TripoSGPipeline
w = snapshot_download(repo_id='VAST-AI/TripoSG'); pipe = TripoSGPipeline.from_pretrained(w).to('cuda', torch.float16); print('modello pronto', flush=True); T = {}
MINUTI = float(A.get('minuti', 28)); FINE = time.time() + MINUTI * 60      # prima un tentativo per tutte, poi i successivi; allo scadere si consegna ciò che c'è: invia.sh allo stop non scarica nulla
for s in range(SEMI):
    for nm, im in P.items():
        t0 = time.time()
        if t0 > FINE - 150: continue
        try:
            with torch.no_grad(): o = pipe(image=im, generator=torch.Generator(device='cuda').manual_seed(42 + s), num_inference_steps=PASSI, guidance_scale=7.0).samples[0]
            v, f = o[0].astype(np.float32), np.ascontiguousarray(o[1]).astype(np.int32); n0 = len(f)
            if n0 > 400000: v, f = fs.simplify(v, f, target_reduction=1 - 400000 / n0)
            np.savez_compressed(f'{USCITA}/{nm}_{s}.npz', P=v.astype(np.float32), F=f.astype(np.int32)); T[f'{nm}_{s}'] = [n0, len(f), round(time.time() - t0)]; print('FORMA', nm, s, *T[f'{nm}_{s}'], flush=True)
        except Exception as e: print('ERRORE', nm, s, repr(e)[:300], flush=True)
        torch.cuda.empty_cache()
json.dump(dict(passi=PASSI, guida=7.0, seme0=42, gpu=torch.cuda.get_device_name(0), forme=T), open(f'{USCITA}/forme.json', 'w'), indent=1); fine_lavoro('forme dei veicoli')
