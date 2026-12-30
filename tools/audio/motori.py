"""Banchi dei motori: anelli a giri costanti tagliati da accelerazioni e rilasci veri. uso: motori.py <cartella clip FSD50K> <uscita>
   voce: (strato m/su/giu, clip, da, a, Hz all'inizio, Hz alla fine (0 = già costante), giri per Hz, periodi per ciclo motore intero)"""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taglia import *
B = {
 # quattro cilindri a benzina: minimo Mini 1.6; sotto gas Peugeot 206 (scoppi = giri/30); rilascio Kangoo 1.6
 'benzina': (45, [('m','269771',.05,2.1,29.5,0,30,4), ('su','176641',1.5,2.35,57,92,30,4), ('su','176641',2.35,3.1,92,124,30,4), ('su','176641',5.0,6.6,108,130,30,4), ('su','176641',6.7,8.4,131,153,30,4),
   ('giu','425656',11.7,12.6,75,39,30,4), ('giu','425656',10.75,11.7,119,75,30,4), ('giu','425656',9.95,10.75,172,119,30,4)]),
 # diesel: minimo BMW 120d, tutto il resto Golf II 1.6 D
 'diesel': (40, [('m','401552',.05,3.0,28,0,30,4), ('su','425860',1.9,3.4,83,97,30,4), ('su','425860',4.0,5.55,150,158,30,4), ('giu','425860',5.7,6.4,150,88,30,4), ('giu','425860',6.35,6.95,88,48,30,4)]),
 # bicilindrica e mono quattro tempi: ducati.py, scoppio per scoppio
 # due tempi classico, un cilindro: MZ 250 (uno scoppio per giro)
 'duetempi': (55, [('m','414263',.95,1.8,34,29,60,2), ('su','414263',8.4,9.3,83,73,60,2), ('su','414263',10.4,10.8,58,78,60,2), ('giu','414263',8.6,9.95,84,61,60,2), ('giu','414263',10.8,11.7,78,61,60,2), ('giu','414263',12.2,13.4,51,52,60,2), ('giu','414263',13.9,14.8,42,34,60,2)]),
 # la Vespa ha un montaggio suo, scoppio per scoppio: vespa.py (da lanciare dopo ambiente.py)
 # scooter quattro tempi (ciclo intero = giri/120)
 'scooter': (45, [('m','414263',.95,1.8,34,29,60,2), ('su','97159',.8,1.6,34,36,120,1), ('su','97159',1.65,2.5,37,42,120,1), ('su','97159',2.5,3.3,42,56,120,1), ('su','97159',3.4,5.4,57,53,120,1), ('giu','97159',5.4,7.0,54,54,120,1)]),
 'cinquantino': (70, [('m','414263',.95,1.8,34,29,60,2), ('su','55035',.35,.8,80,102,60,2), ('su','55035',1.0,2.5,101,85,60,2), ('su','55035',2.7,3.9,86,91,60,2), ('giu','55035',6.5,7.9,79,81,60,2)]),
 # fuoristrada due tempi: Honda CRM 250
 'cross': (45, [('m','148862',.75,1.4,63,54,60,2), ('su','148862',3.4,4.75,77,109,60,2), ('su','148862',5.3,7.0,90,116,60,2), ('su','148862',7.2,9.2,117,113,60,2), ('giu','148862',11.8,14.0,115,59,60,2)]),
}
def nettezza(y, hz, cicli):                                        # quanto l'anello si ripete davvero col periodo dichiarato
    P = int(round(SR / hz * cicli)); z = np.tile(y, 3); a, b = z[:len(z) - P], z[P:]; return float((a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum()))
if __name__ == '__main__':
    clip, fuori = sys.argv[1:3]; os.makedirs(fuori, exist_ok=True); M = {}; memo = {}
    for nome, (taglio, voci) in B.items():
        M[nome] = []; A = []
        for i, (strato, c, t0, t1, f0, f1, per, cicli) in enumerate(voci):
            if c not in memo: memo[c] = leggi(f'{clip}/{c}.wav')
            x = filtro(memo[c], taglio); lo = hi = hz = f0
            if f1: y, hz, (lo, hi) = motore(x, t0, t1, f0, f1, cicli)
            else: y, _ = fermo(x, t0, t1)
            if strato != 'm': y = allunga(y, SR / hz * cicli, 3.6, 3 if strato == 'giu' else 1)          # tratti corti: rimontati a cicli interi, più lunghi del tempo in cui si riconosce il giro
            if strato == 'giu': y = filtro(y, None, 4200)
            if strato != 'm': y = infase(y, len(y) / max(1, round(len(y) / (SR / hz * cicli))))
            A.append((y, strato, hz * per)); print(f'{nome:13}{strato:4}{c}  {lo:5.0f}-{hi:4.0f} Hz  giri {hz * per:6.0f}  {len(y) / SR:.2f}s  ripete {nettezza(y, hz, cicli):.2f}')
        for i, (y, (_, strato, giri)) in enumerate(zip(accorda(A), A)): f = f'm_{nome}_{i}.mp3'; M[nome].append({'f': f, 's': strato, 'giri': round(giri, 2), 'a': salva(f'{fuori}/{f}', livello(y, -19), True, 80)})
    json.dump(M, open(f'{fuori}/motori.json', 'w'))
