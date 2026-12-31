"""Monta solo i suoni indicati e li aggiunge a quelli già pronti. uso: aggiungi.py <cartella clip> <uscita> nome…"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taglia import *
from scelte import ANELLI, COLPI, TESSUTI
from ambiente import scegli
clip, fuori, *nomi = sys.argv[1:]; K = json.load(open(f'{fuori}/suoni.json'))
for n in nomi:
    if n in ANELLI:
        c, t0, t1, giu, db, su = ANELLI[n]; x = filtro(leggi(f'{clip}/{c}.wav'), giu, su); y = rms(rumore(x, t0, min(t1, len(x) / SR), min(.8, (t1 - t0) * .2)), db)
        if n in TESSUTI: y = rms(tessuto(y, TESSUTI[n]), db)
        f = f'a_{n}.mp3'; K['anelli'][n] = {'f': f, 'a': salva(f'{fuori}/{f}', y, True, 80)}; print(n, round(len(y) / SR, 1), 's')
    else:
        v, giu, L = COLPI[n]; K['colpi'][n] = []; L = [r for q in L for r in ([(q[0], t, *q[2:3], None, *q[4:5]) for t in scegli(filtro(leggi(f'{clip}/{q[0]}.wav'), giu), q[2], q[3])] if q[1] == 'auto' else [q])]
        for j, q in enumerate(L): f = f'c_{n}_{j}.mp3'; salva(f'{fuori}/{f}', picco(colpo(filtro(leggi(f'{clip}/{q[0]}.wav'), giu), q[1], q[2], coda=q[4] if len(q) > 4 else None), v), False, 72); K['colpi'][n].append(f)
        print(n, len(L), 'varianti')
json.dump(K, open(f'{fuori}/suoni.json', 'w'), separators=(',', ':'))
