"""Un anello di motore non deve battere: qui si misura quanto il volume va su e giù fra 1,5 e 22 volte al secondo (cancello che sbatte, scatola trascinata, elica)
   e quanto ci sono risonanze metalliche isolate sopra i 900 Hz. uso: battito.py cartella [banchi…]  → segnala chi passa la soglia ed esce con errore."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taglia import *
def misura(y, giri):
    n = SR // 200; e = np.sqrt(np.add.reduceat(y[:len(y) // n * n] ** 2, np.arange(0, len(y) // n * n, n)) / n); e = e / e.mean(); F = abs(np.fft.rfft(e - e.mean())) / len(e) * 2; f = np.fft.rfftfreq(len(e), 1 / 200); lim = min(22, giri / 120 * .8); b = float(np.sqrt((F[(f > 1.2) & (f < lim)] ** 2).sum() / 2))
    N = 8192; w = np.hanning(N); S = np.mean([abs(np.fft.rfft(y[i:i + N] * w)) ** 2 for i in range(0, len(y) - N, N // 2)], 0); q = np.fft.rfftfreq(N, 1 / SR); s = 10 * np.log10(S + 1e-12); g = (q > 900) & (q < 6000); from scipy.ndimage import median_filter
    tot = 10 * np.log10(S.sum()); picco = (s - median_filter(s, 121))[g]; forte = s[g] > tot - 34; return b, float(np.where(forte, picco, 0).max())
def calma(y, giri, forza=.9):
    """toglie il su e giù più lento del ciclo motore, senza toccare gli scoppi; l'anello resta chiuso"""
    h = int(SR * 120 / giri * 2) | 1; e = np.sqrt(mobile(np.r_[y[-h:], y, y[:h]] ** 2, h))[h:h + len(y)]; return y * (np.sqrt((y ** 2).mean()) / np.maximum(e, 1e-5)) ** forza
def pari(z, y):
    """z allo stesso livello d'ascolto di y. Non usare livello(): vuole un anello già a livello 1, e ogni passata toglieva altri 20 dB fino al silenzio"""
    return z * udito(y) / udito(z)
if __name__ == '__main__':
    correggi = 'correggi' in sys.argv and not sys.argv.remove('correggi')
    d = sys.argv[1]; K = json.load(open(d + '/suoni.json')); male = 0
    for b, L in K['motori'].items():
        if sys.argv[2:] and b not in sys.argv[2:]: continue
        for v in L if correggi else []:
            y = leggi(f"{d}/{v['f']}")[round(v['a'][0] * SR):round(v['a'][1] * SR)]      # solo l'anello: i margini li rimette salva()
            if misura(y, v['giri'])[0] > .10: v['a'] = salva(f"{d}/{v['f']}", pari(calma(y, v['giri']), y), True, 96); print('calmato', b, v['s'], v['giri'])
        r = [(v['s'], v['giri'], *misura(leggi(f"{d}/{v['f']}"), v['giri'])) for v in L]; print(f'{b:14}', ' '.join(f"{s}{int(g)}:{x:.2f}{'!' if x > .16 else ''}/{m:.0f}{'!' if m > 24 else ''}" for s, g, x, m in r)); male += sum(x > .16 for _, _, x, m in r)
    if correggi: json.dump(K, open(d + '/suoni.json', 'w'), separators=(',', ':'))
    print('da rifare', male); sys.exit(male > 0)
