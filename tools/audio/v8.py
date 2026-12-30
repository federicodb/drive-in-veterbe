"""Banco «v8»: otto cilindri americani a croce, da registrazioni vere della raccolta aperta di Freesound (FSD50K). Scoppi al secondo = giri / 15, otto per ciclo.
   Minimo: Corvette del 1974. Bassi regimi: Ford 460 senza silenziatori. Medi: Mustang GT500 e big block 460. Oltre i 2750 giri non ci sono registrazioni libere pulite:
   si alza la velocità dell'anello e poi accorda() riporta il timbro dello scarico dov'era, così resta un motore grosso che gira forte e non un nastro accelerato.
   uso: v8.py <cartella clip> <uscita>"""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taglia import *
#            clip      da    a    Hz inizio, fine
BASE = {'m': [('432638', 1.55, 2.65, 82, 80)], 'su': [('169048', 8.2, 10.2, 106, 108), ('205507', 18.95, 19.75, 135, 186), ('127981', .75, 1.28, 158, 166)], 'giu': [('432638', 7.6, 9.0, 95, 72), ('205507', 20.9, 22.2, 135, 74)]}
memo = {}
def base(clip):
    if not memo:
        for s, L in BASE.items():
            memo[s] = []
            for c, a, b, f0, f1 in L:
                x = filtro(leggi(f'{clip}/{c}.wav'), 32); y, hz, (lo, hi) = motore(x, a, b, f0, f1, 8, .12); P = SR / hz * 8; q = np.tile(y, 3); k = int(round(P)); r = float((q[:-k] * q[k:]).sum() / (q * q).sum()); memo[s].append((y, hz * 15)); print(f'{s:4}{c} {lo:5.0f}-{hi:4.0f} Hz  {hz * 15:5.0f} giri  {len(y) / SR:.2f} s  ripete {r:.2f}')
    return memo
def v8(clip, giri, sec, gas):
    """anello a giri dati: si parte dalla registrazione più vicina e si ricampiona"""
    L = base(clip)['su' if gas else 'giu' if giri > 1350 else 'm']; y, g = min(L, key=lambda q: abs(np.log(giri / q[1]))); n = len(y); m = max(64, int(round(n * g / giri))); z = np.interp(np.arange(m) * n / m, np.arange(n + 1), np.r_[y, y[0]]); C = 120 / giri * SR
    return infase(allunga(np.concatenate([z] * max(1, int(np.ceil(12 * C / m)))), C, sec, 1 if gas else 2, seme=int(giri)), C)
if __name__ == '__main__':
    clip, fuori = sys.argv[1:3]; K = json.load(open(f'{fuori}/suoni.json')); M = []
    A = [(v8(clip, 900, 6, 0), 'm', 900)] + [(filtro(v8(clip, g, 4, 1), 35, 7000), 'su', g) for g in (1500, 2000, 2600, 3300, 4100, 5100, 6400)] + [(filtro(filtro(v8(clip, g, 4, 1), 35, 1500, 1), None, 3200), 'giu', g) for g in (1500, 2000, 2600, 3300, 4100, 5100, 6400)]
    for y, (_, s, g) in zip(accorda(A), A): f = f'm_v8_{len(M)}.mp3'; M.append({'f': f, 's': s, 'giri': g, 'a': salva(f'{fuori}/{f}', livello(y, -19), True, 96)})
    K['motori']['v8'] = M; json.dump(K, open(f'{fuori}/suoni.json', 'w'), separators=(',', ':')); print(len(M), 'anelli')
