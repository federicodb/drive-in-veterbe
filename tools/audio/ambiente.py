"""Anelli d'ambiente e di rotolamento, colpi singoli. uso: ambiente.py <cartella clip FSD50K> <uscita>
   ANELLI nome: (clip, da, a, taglio basso Hz, livello dB, taglio alto) · COLPI nome: (livello, taglio basso, [(clip, inizio, durata)] oppure [(clip, 'auto', durata, quanti)])"""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taglia import *
from scelte import ANELLI, COLPI
def scegli(x, dur, quanti):
    """gli attacchi più puliti: forti, con silenzio prima, lontani fra loro"""
    T = onde(x, .22, dur * .8); v = []
    for t in T:
        i = int(t * SR); a = x[i:i + int(dur * SR)]; p = x[max(0, i - int(.05 * SR)):max(1, i - int(.008 * SR))]
        if len(a) < dur * SR * .95: continue
        v.append((np.abs(a).max() / (np.sqrt((p * p).mean()) + 1e-3), np.abs(a).max(), t))
    if not v: return []
    m = np.median([q[1] for q in v]); v = [q for q in v if .45 * m < q[1] < 2.2 * m]; return sorted(q[2] for q in sorted(v, reverse=True)[:quanti])
if __name__ == '__main__':
    clip, fuori = sys.argv[1:3]; K = {'motori': json.load(open(f'{fuori}/motori.json')), 'anelli': {}, 'colpi': {}}; usati = set()
    solo = sys.argv[3:]
    for n, (c, t0, t1, giu, db, su) in ANELLI.items():
        x = filtro(leggi(f'{clip}/../aporee/{c}.mp3' if c.startswith('aporee') else f'{clip}/{c}.wav'), giu, su); y = rumore(x, t0, min(t1, len(x) / SR), min(.8, (t1 - t0) * .2)); y = rms(y, db); f = f'a_{n}.mp3'; K['anelli'][n] = {'f': f, 'a': salva(f'{fuori}/{f}', y, True, 64)}
        e = np.sqrt([np.mean(y[i:i + 4410] ** 2) for i in range(0, len(y) - 4410, 4410)]); print(f'{n:18}{c}  {len(y) / SR:5.1f}s  oscilla {20 * np.log10(e.max() / (e.min() + 1e-6)):4.1f} dB')
    for n, (v, giu, L) in COLPI.items():
        K['colpi'][n] = []; j = 0
        for q in L:
            x = filtro(leggi(f'{clip}/{q[0]}.wav'), giu)
            for t in (scegli(x, q[2], q[3]) if q[1] == 'auto' else [q[1]]):
                y = colpo(x, t, q[2], coda=q[4] if len(q) > 4 else None); f = f'c_{n}_{j}.mp3'; salva(f'{fuori}/{f}', picco(y, v), False, 72); K['colpi'][n].append(f); j += 1
        print(f'{n:18}{j} varianti')
    # elettrico: il passaggio vero di una Nissan Leaf, nel tratto in cui è davanti al microfono; un solo strato, il ritmo lo dà la velocità
    x = filtro(leggi(f'{clip}/170421.wav'), 140); K['motori']['elettrico'] = [{'f': 'm_elettrico_0.mp3', 'giri': 4800, 's': 'm', 'a': salva(f'{fuori}/m_elettrico_0.mp3', rms(rumore(x, 5.6, 8, .5), -20), True, 72)}]
    json.dump(K, open(f'{fuori}/suoni.json', 'w'), separators=(',', ':'))
