# Riquadri per il gioco: suolo (senza perdite) + luce del cielo (WebP), indice e curva tarata. uso: impacchetta.py riquadri_png cielo_citta.png taratura.json uscita [qualità]
import sys, os, json, glob, subprocess, hashlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
png, cielo, tara, out = sys.argv[1:5]; q = int(sys.argv[5]) if len(sys.argv) > 5 else 80; MU = os.path.join(os.path.dirname(cielo), 'muri_citta.png'); W = np.array(Image.open(MU)).reshape(3, 4875, 4500) if os.path.exists(MU) else None; os.makedirs(out, exist_ok=True); C = np.array(Image.open(cielo)); RHO = .35
def uno(f):
    k = os.path.basename(f)[1:-4]; i, j = map(int, k.split('_')); a = C[(j + 7) * 375:(j + 8) * 375, (i + 6) * 375:(i + 7) * 375]; assert a.shape == (375, 375), (k, a.shape)
    if W is not None: Image.fromarray(np.concatenate([w[(j + 7) * 375:(j + 8) * 375, (i + 6) * 375:(i + 7) * 375] for w in W])).convert('RGB').save(f'{out}/m{k}.webp', quality=70, method=6)      # facciate: tre altezze impilate
    Image.fromarray(a).convert('RGB').save(f'{out}/c{k}.webp', quality=q, method=6); Image.open(f).convert('RGB').save(f'{out}/s{k}.webp', lossless=True, method=6); return k
with ThreadPoolExecutor(6) as e: K = sorted(e.map(uno, glob.glob(png + '/s*.png')))
V, D = [], []; zone = json.load(open(tara))
for n, _, _, L in zone:
    L = np.array(L); c = C[((L[:, 1] + 2100) / .8).astype(int), ((L[:, 0] + 1800) / .8).astype(int)] / 255; V.append(L[:, 2] / 255); D.append(c / (1 - RHO * (1 - c)))
v, d = np.concatenate(V), np.concatenate(D); fa = lambda x, g, k: np.clip(1 - k * (1 - x ** g), .15, 1); k = 1.2   # contrasto scelto a occhio: scurisce archi e vicoli stretti
g = min(np.linspace(.2, 1.2, 101), key=lambda g: abs(fa(d, g, k).mean() - v.mean()))   # stessa luminosità media di prima: cambia dove cade l'ombra
for (n, *_), a, b in zip(zone, V, D): b = fa(b, g, k); print(f'{n:15} media prima {a.mean():.2f} dopo {b.mean():.2f} · 10° percentile {np.percentile(a, 10):.2f} → {np.percentile(b, 10):.2f} · 90° {np.percentile(a, 90):.2f} → {np.percentile(b, 90):.2f}')
x = np.arange(256) / 255; json.dump(dict(curva=[int(round(255 * q)) for q in fa(x / (1 - RHO * (1 - x)), g, k)], riquadri=K, muri=W is not None), open(out + '/indice.json', 'w')); S = lambda p: sum(os.path.getsize(f) for f in glob.glob(f'{out}/{p}*.webp')) / 1e6; print('curva', round(g, 2), round(k, 2), 'suolo', round(S('s'), 2), 'MB, cielo', round(S('c'), 2), 'MB, facciate', round(S('m'), 2), 'MB, riquadri', len(K))
