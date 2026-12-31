# Luce del cielo: per ogni punto a terra, quanta volta celeste si vede (pesata col coseno) fra terreno, edifici e archi. Ricetta Colab (T4), gira anche su CPU.
# Tutta la città, a riquadri di 300 m come quelli del suolo. uso: invia.sh --gpu T4 --upload citta.json [--upload volte.json] tools/cielo/cielo_citta.py [passo=0.8] [azimut=64] [alzi=16]
# INCREMENTALE: se fra i file ci sono anche citta_prima.json e cielo_prima.png (i .json anche .gz) si ricalcolano solo i punti attorno a ciò che è cambiato e il resto si riusa. Poche modifiche: pochi secondi di raggi (tools/cielo/aggiorna.sh).
import gzip, json, os, sys, time
sys.path.insert(0, "/content")
from comune import args, input_files, fine_lavoro, gpu_info, USCITA
import numpy as np, torch
from PIL import Image, ImageDraw
import base64
A = dict(passo=.8, azimut=64, alzi=16); A.update({k: float(v) for k, v in (a.split("=") for a in args())})
dev = "cuda" if torch.cuda.is_available() else "cpu"; torch.set_num_threads(6 if dev == "cpu" else torch.get_num_threads())
print("[cielo]", gpu_info(), dev, A, flush=True); os.makedirs(USCITA, exist_ok=True); t0 = time.time()
F = {os.path.basename(f): f for f in input_files()}; leggi = lambda n: json.load(gzip.open(F[n + ".gz"], "rt") if n + ".gz" in F else open(F[n])); V = leggi("citta.json"); VOLTE = json.load(open(F["volte.json"])) if "volte.json" in F else {}
Q = .25; X0, Z0, LX, LZ = -1800, -2100, 3600, 3900; NX, NZ = int(LX / Q), int(LZ / Q)
def campi(V):                                       # dai volumi alle altezze su una griglia di 25 cm
    T = torch.tensor(np.frombuffer(base64.b64decode(V["t"]), np.int16).reshape(V["nz"], V["nx"]).astype(np.float32) / 50, device=dev)[None, None]
    gx = ((torch.arange(NX, device=dev) + .5) * Q + X0 - V["x"]) / (V["p"] * (V["nx"] - 1)) * 2 - 1; suolo = torch.zeros((NZ, NX), device=dev)
    for a in range(0, NZ, 1000):
        gz = ((torch.arange(a, min(NZ, a + 1000), device=dev) + .5) * Q + Z0 - V["z"]) / (V["p"] * (V["nz"] - 1)) * 2 - 1; yy, xx = torch.meshgrid(gz, gx, indexing="ij")
        suolo[a:a + 1000] = torch.nn.functional.grid_sample(T, torch.stack((xx, yy), -1)[None], align_corners=True, padding_mode="border")[0, 0]
    def maschera(b):                                   # impronta con i fori, solo nel suo riquadro
        P = [[((x - X0) / Q, (z - Z0) / Q) for x, z in r] for r in [b["o"]] + b["h"]]; xs, ys = zip(*P[0])
        i0, j0, i1, j1 = max(0, int(min(xs))), max(0, int(min(ys))), min(NX, int(max(xs)) + 2), min(NZ, int(max(ys)) + 2)
        if i1 <= i0 or j1 <= j0: return None
        im = Image.new("1", (i1 - i0, j1 - j0)); d = ImageDraw.Draw(im)
        for k, r in enumerate(P): d.polygon([(x - i0 - .5, y - j0 - .5) for x, y in r], fill=0 if k else 1)
        return i0, j0, i1, j1, np.array(im)
    terra = suolo.cpu().numpy(); alto = terra.copy(); casa = np.zeros((NZ, NX), bool); giu = np.full((NZ, NX), 1e6, np.float32); su = np.full((NZ, NX), -1e6, np.float32); saltati = misurati = 0
    for b in V["b"]:
        if b["l"]: saltati += 1; continue              # tettoie, dehors e baracche leggere: fuori dalla prova
        q = maschera(b)
        if q is None: continue
        i0, j0, i1, j1, m = q; s = np.s_[j0:j1, i0:i1]
        if b["a"]:                                     # arco: una soletta sospesa, sotto si passa
            k = VOLTE.get(f"{b['o'][0][0]:.1f},{b['o'][0][1]:.1f}"); misurati += k is not None; base = terra[s] + (k or 3.5)   # volta misurata nel gioco, altrimenti 3,5 m (STIMATO)
            giu[s] = np.where(m, np.minimum(giu[s], base), giu[s]); su[s] = np.where(m, np.maximum(su[s], b["y"]), su[s])
        else: alto[s] = np.where(m, np.maximum(alto[s], b["y"]), alto[s]); casa[s] |= m
    for tipo, P, z in V["muri"]:                       # muri di divisione e siepi: striscia di 30 cm, altezza come la disegna il gioco
        lo, hi = (.7, 3.4) if tipo == "M" else (1.1, 2.2)
        for (ax, az), (bx, bz), h in zip(P, P[1:], z):
            n = max(1, int(np.hypot(bx - ax, bz - az) / .2)); u = np.linspace(0, 1, n + 1); i = ((ax + (bx - ax) * u - X0) / Q).astype(int); j = ((az + (bz - az) * u - Z0) / Q).astype(int); ok = (i >= 0) & (j >= 0) & (i < NX) & (j < NZ); i, j = i[ok], j[ok]
            alto[j, i] = np.maximum(alto[j, i], terra[j, i] + min(hi, max(lo, h)))
    print("[cielo] volumi", len(V["b"]), "saltati", saltati, "archi misurati", misurati, "muri", len(V["muri"]), f"{time.time()-t0:.1f} s", flush=True)
    return terra, alto, casa, giu, su
cm = lambda a: np.clip(a * 100, -32000, 32000).round().astype(np.int16)   # la città di prima si tiene in centimetri interi: su Colab ci sono 12 GB di memoria
PRIMA = None
if "cielo_prima.png" in F: t_, a_, c_, g_, s_ = campi(leggi("citta_prima.json")); PRIMA = [cm(a_)]; del a_; PRIMA.append(cm(t_)); del t_; PRIMA.append(cm(g_)); del g_; PRIMA.append(cm(s_)); del s_; PRIMA.append(c_); del c_
terra, alto, casa, giu, su = campi(V); suolo = torch.tensor(terra, device=dev); FATTO = None
if PRIMA:
    FATTO = np.array(Image.open(F["cielo_prima.png"])).astype(np.float32) / 255
    k = max(1, int(A["passo"] / Q * 5 + .5)); h_, w_ = NZ // k, NX // k; lato = k * Q; grosso = np.zeros((h_, w_), np.float32)   # celle di circa 4 m
    for a in range(0, h_, 50):
        r = np.s_[a * k:min(h_, a + 50) * k, :w_ * k]; d = np.zeros((r[0].stop - r[0].start, w_ * k), np.float32)
        for ora, pri in zip((alto, terra, giu, su), PRIMA): np.maximum(d, np.minimum(9, abs(cm(ora[r]).astype(np.float32) - pri[r]) / 100), out=d)
        d[casa[r] != PRIMA[4][r]] = 9; grosso[a:a + 50] = d.reshape(-1, k, w_, k).max((1, 3))
    PRIMA = None
    RIFAI = np.zeros(grosso.shape, bool)
    for soglia, raggio in ((.12, 6), (.5, 15), (2, 45)): n_ = int(np.ceil(raggio / lato)); RIFAI |= torch.nn.functional.max_pool2d(torch.tensor(grosso > soglia, dtype=torch.float32)[None, None], 2 * n_ + 1, 1, n_)[0, 0].numpy() > 0   # quanto lontano arriva l'effetto di un cambiamento alto così
    print("[cielo] incrementale: cambia", f"{(grosso > .12).mean():.2%}", "da rifare", f"{RIFAI.mean():.2%}", flush=True)
alto, giu, su = (torch.tensor(a, device=dev).ravel() for a in (alto, giu, su))
p = A["passo"]; MX, MZ = int(LX / p), int(LZ / p); NA, NE = int(A["azimut"]), int(A["alzi"])
cx, cz = (torch.arange(MX, device=dev) + .5) * p, (torch.arange(MZ, device=dev) + .5) * p; m = casa[(cz / Q).long().cpu().numpy()][:, (cx / Q).long().cpu().numpy()]
rif = np.ones((MZ, MX), bool) if FATTO is None else RIFAI[np.minimum(((np.arange(MZ) + .5) * p / lato).astype(int), RIFAI.shape[0] - 1)][:, np.minimum(((np.arange(MX) + .5) * p / lato).astype(int), RIFAI.shape[1] - 1)]; qui = torch.tensor(np.flatnonzero(~m & rif), device=dev); px, pz = cx[qui % MX], cz[qui // MX]
idx = lambda x, z: (z / Q).long().clamp(0, NZ - 1) * NX + (x / Q).long().clamp(0, NX - 1)
occhio = suolo.ravel()[idx(px, pz)] + .15
# alzi a uguale peso di coseno: sin²(h) uniforme → ogni raggio vale 1/(NA·NE)
s2 = (torch.arange(NE, device=dev) + .5) / NE; tan = torch.sqrt(s2 / (1 - s2))
D = []; d = .3
while d < 145: D.append(d); d += max(.3, d * .03)  # passo fine vicino, più largo lontano
t1 = time.time(); K = len(px); out = torch.zeros(K, device=dev); B = 1 << 18 if dev == "cuda" else 1 << 15
with torch.no_grad():
    for a in range(0, K, B):
        x, z, y = px[a:a + B], pz[a:a + B], occhio[a:a + B]; tot = torch.zeros_like(x)
        for k in range(NA):
            f = (k + .5) / NA * 2 * np.pi; libero = torch.ones((NE, len(x)), dtype=torch.bool, device=dev)
            for d in D:
                i = idx(x + np.cos(f) * d, z + np.sin(f) * d); h = y + tan[:, None] * d
                libero &= (h > alto[i]) & ((h < giu[i]) | (h > su[i]))
            tot += libero.float().mean(0)
        out[a:a + B] = tot / NA
        if a // B % 8 == 0: print(f"[cielo] {a / K:.0%} {time.time() - t1:.0f} s", flush=True)
if dev == "cuda": torch.cuda.synchronize()
sec = time.time() - t1; v = np.zeros(MX * MZ, np.float32); v[qui.cpu().numpy()] = out.cpu().numpy(); v = v.reshape(MZ, MX); v = v if FATTO is None else np.where(rif, v, FATTO)
# dentro le case si propaga il valore del suolo vicino: i muri leggono 1,2 m fuori dal filo e il filtro bilineare non deve pescare nero
w = np.where(m, 0, 1).astype(np.float32); a = v * w
for _ in range(12):
    S = lambda q: sum(np.roll(q, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)); sa, sw = S(a), S(w); n_ = (w == 0) & (sw > 0); a[n_] = sa[n_] / sw[n_]; w[n_] = 1
fin = np.where(w > 0, a, v); Image.fromarray(np.clip(fin * 255 + .5, 0, 255).astype(np.uint8)).save(f"{USCITA}/cielo_citta.png")
r = dict(x0=X0, z0=Z0, lx=LX, lz=LZ, passo=p, secondi=round(sec, 1), scheda=gpu_info(), punti=K, raggi=K * NA * NE, passi=len(D), aperto=[round(float(q), 3) for q in np.percentile(v[~m], [1, 10, 50, 90, 99])])
# FACCIATE: la stessa luce a tre altezze (3, 7, 13 m da terra) nelle celle entro 4,5 m dalle case. Peso ad angolo solido, non a coseno: serve a pareti, persone e mezzi. Incrementale come il suolo (muri_prima.png).
LIV = (3, 7, 13); vic = torch.nn.functional.max_pool2d(torch.tensor(m, dtype=torch.float32)[None, None], 13, 1, 6)[0, 0].numpy() > 0; PM = np.array(Image.open(F["muri_prima.png"])).reshape(3, MZ, MX).astype(np.float32) / 255 if FATTO is not None and "muri_prima.png" in F else None
rf = vic & ~m & (rif if PM is not None else True); qui = torch.tensor(np.flatnonzero(rf), device=dev); px, pz = cx[qui % MX], cz[qui // MX]; terra_ = suolo.ravel()[idx(px, pz)]; NA2, NE2 = 48, 12
se = (torch.arange(NE2, device=dev) + .5) / NE2; tan = se / torch.sqrt(1 - se * se); K = len(px); t2 = time.time(); strati = []; print("[cielo] facciate: punti", K, flush=True)
for n_l, alt_ in enumerate(LIV):
    out = torch.zeros(K, device=dev)
    with torch.no_grad():
        for a in range(0, K, B):
            x, z, y = px[a:a + B], pz[a:a + B], terra_[a:a + B] + alt_; tot = torch.zeros_like(x)
            for k in range(NA2):
                f = (k + .5) / NA2 * 2 * np.pi; libero = torch.ones((NE2, len(x)), dtype=torch.bool, device=dev)
                for d in D:
                    i = idx(x + np.cos(f) * d, z + np.sin(f) * d); h = y + tan[:, None] * d; libero &= (h > alto[i]) & ((h < giu[i]) | (h > su[i]))
                tot += libero.float().mean(0)
            out[a:a + B] = tot / NA2
            if a // B % 8 == 0: print(f"[cielo] {alt_} m {a / max(1, K):.0%} {time.time() - t2:.0f} s", flush=True)
    q = np.zeros(MX * MZ, np.float32); q[qui.cpu().numpy()] = out.cpu().numpy(); q = q.reshape(MZ, MX); w = (vic & ~m).astype(np.float32)
    if PM is not None: q = np.where(rf, q, PM[n_l])
    a = q * w                                          # il valore si allarga dentro i muri (filtro bilineare) e fuori dalla fascia
    for _ in range(14): sa, sw = S(a), S(w); n_ = (w == 0) & (sw > 0); a[n_] = sa[n_] / sw[n_]; w[n_] = 1
    strati.append(np.where(w > 0, a, .9))
Image.fromarray(np.clip(np.concatenate(strati) * 255 + .5, 0, 255).astype(np.uint8)).save(f"{USCITA}/muri_citta.png"); r["facciate"] = dict(livelli=LIV, punti=K, raggi=K * NA2 * NE2 * 3, secondi=round(time.time() - t2, 1))
json.dump(r, open(f"{USCITA}/cielo_citta.json", "w")); print("[cielo]", r, flush=True); fine_lavoro("luce del cielo, città")
