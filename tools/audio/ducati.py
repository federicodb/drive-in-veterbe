"""Banchi «bicilindrica» (due cilindri a L, scoppi a 270° e 450°) e «mono» (un cilindro quattro tempi): scoppi veri di una Ducati Monster, staccati dalle registrazioni e rimessi in fila al ritmo dei giri.
   Il timbro dello scarico resta fermo a ogni regime: niente anelli accelerati, quindi niente ululati. Nessuna sintesi. uso: ducati.py <cartella clip> <uscita>"""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taglia import *
from scipy.signal import butter, sosfiltfilt, find_peaks
clip, fuori = sys.argv[1:3]; rng = np.random.default_rng(916)
def stacca(tratti, coda, distanza, prima=.004, tieni=14):
    """scoppi da più tratti [(clip, da, a)], allineati sul picco e ordinati per somiglianza col tipo medio"""
    G = []; n0, n1 = int(prima * SR), int(coda * SR)
    for c, a, b in tratti:
        x = filtro(leggi(f'{clip}/{c}.wav'), 45); y = x[int(a * SR):int(b * SR)]; e = sosfiltfilt(butter(2, 110, fs=SR, output='sos'), np.maximum(y, 0)); p, _ = find_peaks(e, distance=int(distanza * SR), prominence=np.percentile(e, 80) * .35)
        for t in p:
            t = max(0, t - 200) + int(np.argmax(y[max(0, t - 200):t + 200])); t += int(a * SR)
            if t > n0 and t + n1 < len(x): g = x[t - n0:t + n1]; G.append(g / np.sqrt((g[:int(.02 * SR)] ** 2).mean() + 1e-12))
    m = np.median(G, 0); k = int(.018 * SR); q = [float((g[:k] * m[:k]).sum() / np.sqrt((g[:k] ** 2).sum() * (m[:k] ** 2).sum())) for g in G]; o = np.argsort(q)[::-1][:tieni]; print(len(G), 'scoppi, tenuti', len(o), 'somiglianza', round(q[o[0]], 2), '…', round(q[o[-1]], 2)); return [G[i] for i in o]
CARICO = stacca([('338121', 4.3, 6.4), ('338121', 1.5, 2.5), ('338129', 4.3, 6.4)], .034, .017); FERMO = stacca([('338127', 3.95, 5.2), ('338128', 4.9, 6.1), ('338125', 4.6, 5.5)], .085, .055, tieni=10)
def fila(giri, sec, G, tempi, gas, coda):
    """tempi: istanti degli scoppi in frazione di ciclo (720°), con la forza di ciascun cilindro"""
    P = 120 / giri * SR; n = max(4, int(round(sec * SR / P))); L = int(round(n * P)); y = np.zeros(L); d = min(len(G[0]), int(coda * SR)); w = np.ones(d); a = int(.0015 * SR); w[:a] = np.linspace(0, 1, a); c = int(d * .55); w[-c:] = np.cos(np.linspace(0, np.pi / 2, c)) ** 2
    M = [sum(G[(k + j) % len(G)] for j in range(3)) / 3 for k in range(6)]                       # ogni cilindro ha la sua voce, fatta di scoppi simili: a regime la combustione è regolare
    for i in range(n):
        for j, (f, forza) in enumerate(tempi):
            q = forza * (1 + (.07 if gas else .05) * rng.standard_normal());
            g = M[(j * 3 + int(rng.integers(0, 2))) % 6][:d] * w * q; t = (i + f) * P + rng.standard_normal() * P * (.0025 if gas else .003); np.add.at(y, (int(round(t)) + np.arange(d)) % L, g)
    return y
def presenza(y, da, k): return y + k * filtro(y, da)
K = json.load(open(f'{fuori}/suoni.json'))
def banco(nome, tempi, regimi):
    A = [(presenza(fila(1150, 6, FERMO, tempi, 0, .085), 500, .5), 'm', 1150)]
    for g in regimi: lento = g < 2700; A.append((filtro(presenza(fila(g, 4, FERMO if lento else CARICO, tempi, 1, .085 if lento else .034), 500, .9), None, 7000), 'su', g))     # ai bassi lo scoppio sotto carico è troppo corto: fra l'uno e l'altro restava silenzio
    for g in regimi[::2] + ([regimi[-1]] if len(regimi) % 2 == 0 else []): lento = g < 2700; A.append((filtro(fila(g, 4, FERMO if lento else CARICO, tempi, 0, .085 if lento else .034), None, 4500), 'giu', g))
    M = []
    for y, (_, s, g) in zip(accorda(A), A): f = f'm_{nome}_{len(M)}.mp3'; M.append({'f': f, 's': s, 'giri': g, 'a': salva(f'{fuori}/{f}', livello(y, -19), True, 96)})
    K['motori'][nome] = M; print(nome, len(M), 'anelli')
banco('bicilindrica', [(0, 1), (.375, .86)], [1800, 2500, 3400, 4500, 5800, 7300, 9000]); banco('mono', [(0, 1)], [1700, 2500, 3500, 4800, 6400, 8000])
json.dump(K, open(f'{fuori}/suoni.json', 'w'), separators=(',', ':'))
