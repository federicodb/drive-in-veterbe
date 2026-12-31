"""Valvola di sfiato (pop-off) della turbina: aria compressa vera che esce di colpo e si spegne in mezzo secondo, più lo sfarfallio della girante quando la farfalla si chiude a metà.
   Dalle registrazioni 367125 e 240263 di FSD50K. uso: popoff.py <cartella clip> <uscita>"""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taglia import *
from scipy.signal import butter, sosfilt
clip, fuori = sys.argv[1:3]; K = json.load(open(f'{fuori}/suoni.json')); A, B = filtro(leggi(f'{clip}/367125.wav'), 500), filtro(leggi(f'{clip}/240263.wav'), 600)
def scende(y, da, a, tau):
    """il timbro si chiude mentre la pressione cala: passabasso a blocchi, dal chiaro al cupo"""
    n = int(.02 * SR); o = np.zeros(len(y) + n); w = np.hanning(2 * n)
    for k in range(0, len(y) - 2 * n, n): f = a + (da - a) * np.exp(-k / SR / tau); o[k:k + 2 * n] += sosfilt(butter(2, f, fs=SR, output='sos'), y[k:k + 2 * n]) * w
    return o
def sfiato(x, t0, dur, tau, da, a, batte=0, hz=26):
    n = int(dur * SR); y = x[int(t0 * SR):int(t0 * SR) + n].copy(); t = np.arange(len(y)) / SR; y /= np.sqrt(mobile(y * y, int(.05 * SR)) + 1e-9)
    e = np.minimum(1, t / .004) * np.exp(-t / tau); fase = 2 * np.pi * np.cumsum(hz * (1 - .35 * t / dur)) / SR; e *= 1 - batte + batte * np.clip(.5 + .75 * np.cos(fase), 0, 1) ** 1.6
    y = scende(y * e, da, a, tau * .8); return y * np.minimum(1, (len(y) - np.arange(len(y))) / (.06 * SR))
L = [sfiato(A, .02, .75, .20, 9500, 1500), sfiato(A, .12, .62, .15, 8200, 1300), sfiato(B, 2.1, .85, .23, 9000, 1400), sfiato(A, .05, .70, .26, 6500, 1200, .85, 27), sfiato(B, 2.5, .62, .22, 6000, 1100, .8, 31)]
K['colpi']['popoff'] = []
for j, y in enumerate(L): f = f'c_popoff_{j}.mp3'; salva(f'{fuori}/{f}', picco(y, .8), False, 80); K['colpi']['popoff'].append(f)
json.dump(K, open(f'{fuori}/suoni.json', 'w'), separators=(',', ':')); print(len(L), 'varianti')
