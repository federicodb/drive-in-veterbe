# Luce del cielo: per ogni punto a terra, quanta volta celeste si vede (pesata col coseno) fra terreno, edifici e archi. Ricetta Colab (T4), gira anche su CPU.
# uso: invia.sh --gpu T4 --upload volumi.json tools/cielo/cielo.py [passo=0.4] [lato=400] [azimut=64] [alzi=16]
import json, os, sys, time
sys.path.insert(0, "/content")
from comune import args, input_files, fine_lavoro, gpu_info, USCITA
import numpy as np, torch
from PIL import Image, ImageDraw
A = dict(passo=.4, lato=400, azimut=64, alzi=16); A.update({k: float(v) for k, v in (a.split("=") for a in args())})
dev = "cuda" if torch.cuda.is_available() else "cpu"; torch.set_num_threads(6 if dev == "cpu" else torch.get_num_threads())
print("[cielo]", gpu_info(), dev, A, flush=True); os.makedirs(USCITA, exist_ok=True); t0 = time.time()
V = json.load(open(next(f for f in input_files() if f.endswith(".json")))); R = V["r"]; Q = .2; N = int(2 * R / Q); X0, Z0 = V["x"] - R, V["z"] - R
n = 2 * R + 1; terra = torch.tensor(V["t"], dtype=torch.float32, device=dev).view(1, 1, n, n) / 50
c = (torch.arange(N, device=dev) + .5) * Q / R - 1; gy, gx = torch.meshgrid(c, c, indexing="ij")
suolo = torch.nn.functional.grid_sample(terra, torch.stack((gx, gy), -1)[None], align_corners=True, padding_mode="border")[0, 0]
def maschera(b):                                   # impronta con i fori, solo nel suo riquadro
    P = [[((x - X0) / Q, (z - Z0) / Q) for x, z in r] for r in [b["o"]] + b["h"]]; xs, ys = zip(*P[0])
    i0, j0, i1, j1 = max(0, int(min(xs))), max(0, int(min(ys))), min(N, int(max(xs)) + 2), min(N, int(max(ys)) + 2)
    if i1 <= i0 or j1 <= j0: return None
    im = Image.new("1", (i1 - i0, j1 - j0)); d = ImageDraw.Draw(im)
    for k, r in enumerate(P): d.polygon([(x - i0 - .5, y - j0 - .5) for x, y in r], fill=0 if k else 1)
    return i0, j0, i1, j1, np.array(im)
alto = suolo.cpu().numpy().copy(); casa = np.zeros((N, N), bool); giu = np.full((N, N), 1e6, np.float32); su = np.full((N, N), -1e6, np.float32); saltati = 0
for b in V["b"]:
    if b["l"]: saltati += 1; continue              # tettoie, dehors e baracche leggere: fuori dalla prova
    q = maschera(b)
    if q is None: continue
    i0, j0, i1, j1, m = q; s = np.s_[j0:j1, i0:i1]
    if b["a"]:                                     # arco: una soletta sospesa, sotto si passa
        q = float(np.median(b["s"])) if b["s"] else 99; luce = q if q < .8 * (b["y"] - b["g"]) else 3.5   # volta misurata nel gioco; se lontana e non costruita, 3,5 m (STIMATO)
        base = suolo.cpu().numpy()[s] + luce
        giu[s] = np.where(m, np.minimum(giu[s], base), giu[s]); su[s] = np.where(m, np.maximum(su[s], b["y"]), su[s])
    else: alto[s] = np.where(m, np.maximum(alto[s], b["y"]), alto[s]); casa[s] |= m
print("[cielo] volumi", len(V["b"]), "saltati", saltati, f"{time.time()-t0:.1f} s", flush=True)
alto, giu, su = (torch.tensor(a, dtype=torch.float32, device=dev).ravel() for a in (alto, giu, su))
p, L = A["passo"], A["lato"]; M = int(L / p); NA, NE = int(A["azimut"]), int(A["alzi"])
u = (torch.arange(M, device=dev) + .5) * p - L / 2 + R; pz, px = torch.meshgrid(u, u, indexing="ij"); px, pz = px.ravel(), pz.ravel()
idx = lambda x, z: (z / Q).long().clamp(0, N - 1) * N + (x / Q).long().clamp(0, N - 1)
occhio = suolo.ravel()[idx(px, pz)] + .15
# alzi a uguale peso di coseno: sin²(h) uniforme → ogni raggio vale 1/(NA·NE)
s2 = (torch.arange(NE, device=dev) + .5) / NE; tan = torch.sqrt(s2 / (1 - s2))
D = []; d = .3
while d < 145: D.append(d); d += max(.3, d * .03)  # passo fine vicino, più largo lontano
t1 = time.time(); out = torch.zeros(M * M, device=dev); B = 1 << 18 if dev == "cuda" else 1 << 15
with torch.no_grad():
    for a in range(0, M * M, B):
        x, z, y = px[a:a + B], pz[a:a + B], occhio[a:a + B]; tot = torch.zeros_like(x)
        for k in range(NA):
            f = (k + .5) / NA * 2 * np.pi; libero = torch.ones((NE, len(x)), dtype=torch.bool, device=dev)
            for d in D:
                i = idx(x + np.cos(f) * d, z + np.sin(f) * d); h = y + tan[:, None] * d
                libero &= (h > alto[i]) & ((h < giu[i]) | (h > su[i]))
            tot += libero.float().mean(0)
        out[a:a + B] = tot / NA
if dev == "cuda": torch.cuda.synchronize()
sec = time.time() - t1; v = out.view(M, M).cpu().numpy(); m = casa[(pz / Q).long().cpu().numpy(), (px / Q).long().cpu().numpy()].reshape(M, M)
# dentro le case si propaga il valore del suolo vicino: i muri leggono 1,2 m fuori dal filo e il filtro bilineare non deve pescare nero
w = np.where(m, 0, 1).astype(np.float32); a = v * w
for _ in range(12):
    S = lambda q: sum(np.roll(q, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)); sa, sw = S(a), S(w); n_ = (w == 0) & (sw > 0); a[n_] = sa[n_] / sw[n_]; w[n_] = 1
fin = np.where(w > 0, a, v); Image.fromarray(np.clip(fin * 255 + .5, 0, 255).astype(np.uint8)).save(f"{USCITA}/cielo.png", optimize=True)
r = dict(x=V["x"], z=V["z"], lato=L, passo=p, secondi=round(sec, 2), scheda=gpu_info(), raggi=M * M * NA * NE, passi=len(D), aperto=[round(float(q), 3) for q in np.percentile(v[~m], [1, 10, 50, 90, 99])])
json.dump(r, open(f"{USCITA}/cielo.json", "w")); print("[cielo]", r, flush=True); fine_lavoro("luce del cielo")
