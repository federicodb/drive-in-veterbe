"""Banco della Vespa: i singoli scoppi di una PK 125 S vera, staccati dalla registrazione e rimessi in fila al ritmo dei giri.
   Così il timbro della marmitta resta quello suo a ogni regime (accelerando il nastro si sposterebbe anche quello). Nessuna sintesi: ogni scoppio è registrato.
   uso: vespa.py <cartella clip> <uscita>      (serve vespa_pk.wav, Wikimedia Commons «Piaggio Vespa Suono Motore», Dan1gia2, CC BY-SA 4.0)"""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taglia import *
from scipy.signal import butter, sosfiltfilt
clip, fuori = sys.argv[1:3]; rng = np.random.default_rng(125)
x = filtro(leggi(f'{clip}/vespa_pk.wav'), 45)
def smorza(x, picchi):
    """abbassa le risonanze della stanza e del microfono: spostandosi coi giri si sentivano come un verso d'uccello"""
    f = np.fft.rfftfreq(len(x), 1 / SR); d = sum(k * np.exp(-.5 * (np.log2(np.maximum(f, 1) / c) / w) ** 2) for c, w, k in picchi); return np.fft.irfft(np.fft.rfft(x) * 10 ** (d / 20), len(x))
x = smorza(x, [(2750, .20, -9), (1420, .10, -4)])
def scoppi(x, prima=.004, coda=.16):
    """stacca gli scoppi, li allinea fra loro e tiene i più puliti (quiete prima dell'attacco)"""
    e = sosfiltfilt(butter(2, 90, fs=SR, output='sos'), np.abs(x)); h = int(.012 * SR); d = e[h:] - e[:-h]; s = np.percentile(d, 97); T = []; i = 0
    while i < len(d):
        if d[i] > s: j = i + int(np.argmax(d[i:i + int(.03 * SR)])); T.append(j + h // 2); i = j + int(.075 * SR)
        else: i += 1
    n0, n1 = int(prima * SR), int(coda * SR); G = [x[t - n0:t + n1] for t in T if t > n0 + 400 and t + n1 + 400 < len(x)]; P = [t for t in T if t > n0 + 400 and t + n1 + 400 < len(x)]
    m = np.mean(G, 0); k = int(.05 * SR)
    for _ in range(4):
        Q = []
        for t in P: c = np.correlate(x[t - n0 - 300:t - n0 + k + 300], m[:k], 'valid'); q = t - 300 + int(c.argmax()); Q.append(q if q > n0 + 400 and q + n1 + 400 < len(x) else t)
        P = Q; m = np.mean([x[t - n0:t + n1] / (np.abs(x[t - n0:t + n1]).max() + 1e-9) for t in P], 0)
    q = [float((x[t - n0:t - n0 + k] * m[:k]).sum() / np.sqrt((x[t - n0:t - n0 + k] ** 2).sum() * (m[:k] ** 2).sum())) for t in P]; o = np.argsort(q)[::-1]
    return np.array(P), [x[P[i] - n0:P[i] + n1].copy() for i in o], m, [q[i] for i in o]
T, G, m, q = scoppi(x); print(len(T), 'scoppi, distanza media', round(float(np.median(np.diff(np.sort(T)))) / SR, 3), 's; somiglianza', [round(v, 2) for v in q[:4]], '…', round(q[len(q) // 2], 2))
G = [g / np.sqrt((g[:int(.05 * SR)] ** 2).mean()) for g in G[:max(12, len(G) // 2)]]
def fila(hz, sec, gas):
    """scoppi in fila a hz per giri/60. gas = 1: scoppia a ogni giro, regolare; gas = 0: in rilascio uno forte e uno debole, senza vuoti né soffio"""
    P = SR / hz; n = max(8, int(sec * hz)); L = int(round(n * P)); y = np.zeros(L); dur = min(len(G[0]), int(max(2.6 * P, .034 * SR))); w = np.ones(dur); a = int(.0025 * SR); w[:a] = np.linspace(0, 1, a); c = int(dur * .6); w[-c:] = np.cos(np.linspace(0, np.pi / 2, c)) ** 2
    stretti = [sum(G[k:k + 4]) / 4 for k in range(0, 24, 4)] if not gas else [sum(G[k:k + 2]) / 2 for k in range(0, 24, 2)]                  # in rilascio ogni scoppio è la media di quattro: il soffio della registrazione cala
    for i in range(n):
        if not gas:                                                       # rilascio
            forza = (.82 if i % 2 else 1) + .05 * rng.standard_normal()
        else: forza = 1 + .10 * rng.standard_normal() - (.22 if rng.random() < .05 else 0)
        t = i * P + rng.standard_normal() * P * (.012 if gas else .008); g = stretti[rng.integers(len(stretti))][:dur] * w * forza; k = (int(round(t)) + np.arange(dur)) % L; np.add.at(y, k, g)
    return y
# Il minimo NON è la registrazione così com'è: è stata fatta al chiuso e si sentiva la stanza, che spariva appena si partiva. Stessi scoppi, uno per uno, con l'irregolarità vera della PK.
D = np.diff(np.sort(T)); D = D[(D > np.median(D) * .8) & (D < np.median(D) * 1.2)]; zoppo = float(np.clip(D.std() / D.mean(), .012, .035)); print('irregolarità del minimo', round(zoppo, 3))
def minimo(giri, sec):
    P = 60 / giri * SR; n = int(sec * giri / 60); L = int(round(n * P)); y = np.zeros(L); d = min(len(G[0]), int(1.25 * P)); w = np.ones(d); a = int(.0025 * SR); w[:a] = np.linspace(0, 1, a); c = int(d * .7); w[-c:] = np.cos(np.linspace(0, np.pi / 2, c)) ** 2; o = 0
    for i in range(n): o = .55 * o + rng.standard_normal() * zoppo * P * .8; k = rng.integers(0, len(G)); g = (G[k] + G[(k + 1) % len(G)]) / 2; np.add.at(y, (int(round(i * P + (o if i else 0))) + np.arange(d)) % L, g[:d] * w * (1 + .10 * rng.standard_normal()))
    return y
A = [(minimo(900, 7), 'm', 900), (minimo(1300, 5), 'm', 1300)] + [(filtro(fila(g / 60, 4, 1), None, 7000), 'su', g) for g in (1750, 2150, 2650, 3250, 4000, 4900, 6000, 7300)] + [(filtro(fila(g / 60, 4, 0), None, 4500), 'giu', g) for g in (1750, 2350, 3150, 4200, 5600, 7300)]
M = []
for y, (_, s, g) in zip(accorda(A), A): f = f'm_vespa_{len(M)}.mp3'; M.append({'f': f, 's': s, 'giri': g, 'a': salva(f'{fuori}/{f}', livello(y, -19), True, 88)})
K = json.load(open(f'{fuori}/suoni.json')); K['motori']['vespa'] = M; json.dump(K, open(f'{fuori}/suoni.json', 'w'), separators=(',', ':')); print(len(M), 'anelli')
