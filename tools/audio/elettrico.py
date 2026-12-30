"""Voce dei mezzi elettrici, a metà fra canto del motore e fruscio. Solo registrazioni vere:
   canto = due treni elettrici in partenza (Tokyo per i bassi regimi, S-Bahn di Berlino per gli alti): motore, ingranaggi e inverter, come in un'auto elettrica ma ben udibili;
   fruscio = il passaggio di una Nissan Leaf. Stesso livello d'ascolto (-19 dB) dei motori a scoppio. Nel banco «giri» = Hz del tono principale × 6.
   uso: elettrico.py <cartella clip> <uscita>"""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taglia import *
from scipy.ndimage import median_filter
from battito import calma
def segui(x, t0, t1, guida, larg=.05):
    """altezza del tono istante per istante, cercata attorno a guida = [(s, Hz)…]"""
    N = 8192; T = np.arange(t0, t1, .03); f = np.fft.rfftfreq(4 * N, 1 / SR); F = []
    for t in T:
        c = np.interp(t, *zip(*guida)); a = max(0, int(t * SR) - N // 2); Y = np.abs(np.fft.rfft(x[a:a + N] * np.hanning(N), 4 * N)); m = (f > c * (1 - larg)) & (f < c * (1 + larg)); F.append((f[m] * Y[m] ** 4).sum() / (Y[m] ** 4).sum())
    return T, np.convolve(np.pad(F, 5, 'edge'), np.ones(11) / 11, 'valid')
def cuci(y, P, sec, seme=5):
    """allunga l'anello con pezzi presi a caso, sempre a periodi interi del tono: nelle giunte il canto resta in fase e non pulsa"""
    r = np.random.default_rng(seme); n = int(sec * SR / P); N = int(round(n * P)); z = np.zeros(N); c = int(.25 * SR); su = np.sin(np.linspace(0, np.pi / 2, c)) ** 2; pezzi = max(4, int(sec / 1.1)); T = np.round(np.linspace(0, n, pezzi + 1)).astype(int); y3 = np.r_[y, y]
    e = np.sqrt(mobile(y3 * y3, int(.3 * SR)) + 1e-9); y3 = y3 / (e / e.mean()) ** .8
    for a, b in zip(T[:-1], T[1:]):
        k = int(round(a * P)); d = int(round(b * P)) - k; i = int(round(int(r.integers(0, int(len(y) / P))) * P)); w = np.ones(d + c); w[:c] = su; w[-c:] = 1 - su; q = np.take(y3, np.arange(i, i + d + c), mode='wrap'); np.add.at(z, (k + np.arange(d + c)) % N, q * w)
    return z
def canto(x, t0, t1, guida, sec, fondo):
    """ricampiona perché il tono resti fermo, poi lascia passare i toni e solo una parte (fondo) del rumore di stazione"""
    T, F = segui(x, t0, t1, guida); hz = float(np.median(F)); t = np.arange(t0, t1 - .04, 1 / SR); fi = np.cumsum(np.interp(t, T, F)) / SR; u = np.interp(np.arange(int(fi[-1] * SR / hz)) * hz / SR, fi, t); y = np.interp(u * SR, np.arange(len(x)), x)
    e = np.sqrt(mobile(y * y, 8820) + 1e-12); y = y / (e / e.mean()) ** .8; P = SR / hz; c = int(.35 * SR); y = giunta(y, int(round(int((len(y) - c) / P) * P)), c)
    Y = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR); k = max(3, int(6 / f[1])); A = np.convolve(np.abs(Y), np.ones(k) / k, 'same'); r = A / (median_filter(A, int(160 / f[1]) | 1) + 1e-12)
    y = np.fft.irfft(Y * (fondo + (1 - fondo) * np.clip((r - 1.5) / 1.5, 0, 1)), len(y)); y = cuci(y, P, sec)
    for _ in range(3): y = calma(y, 6000, 1)                              # via le pulsazioni fra toni vicini: il motore non deve tremolare
    return y, hz
if __name__ == '__main__':
    clip, fuori = sys.argv[1:3]; K = json.load(open(f'{fuori}/suoni.json')); M = []
    for c, t0, t1, guida in (('364866', 1.4, 4.1, [(1.4, 505), (4.1, 715)]), ('218178', 4.2, 9.0, [(4.2, 900), (9, 890)])):
        y, hz = canto(filtro(leggi(f'{clip}/{c}.wav'), 180, 7000), t0, t1, guida, 8, .30); f = f'm_elettrico_{len(M)}.mp3'
        M.append({'f': f, 's': 'm', 'giri': round(hz * 6), 'a': salva(f'{fuori}/{f}', livello(y / udito(y), -19), True, 88)}); print(c, 'tono', round(hz), 'Hz', round(len(y) / SR, 1), 's')
    K['motori']['elettrico'] = M
    y = tessuto(filtro(leggi(f'{clip}/170421.wav'), 180, 9000)[int(5.6 * SR):int(8 * SR)], 12, .6, 1.2); K['anelli']['fruscio_ev'] = {'f': 'a_fruscio_ev.mp3', 'a': salva(f'{fuori}/a_fruscio_ev.mp3', livello(y / udito(y), -19), True, 88)}
    json.dump(K, open(f'{fuori}/suoni.json', 'w'), separators=(',', ':'))
