"""Voci delle sportive, tutte da registrazioni vere rimontate: «v4» (a doppio impulso), «v6» (scoppi ogni 120°), «v8» (a croce), «v12» (scoppi ogni 60°).
   Ogni voce ha tre strati in fase: gli scoppi veri staccati uno a uno (ducati.py) messi all'ordine di accensione di quel motore; il corpo di un V8 vero (v8.py) portato alla
   stessa cadenza di scoppi; la «pancia», cioè la stessa registrazione rallentata di una o più ottave finché gli scoppi cadono fra 40 e 85 Hz, con le armoniche che la fanno
   percepire anche da un altoparlante piccolo. Nessun oscillatore. uso: sportive.py <cartella clip> <uscita>"""
import sys, os, json, io, contextlib, tempfile, shutil, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
clip, fuori = sys.argv[1:3]; prova = tempfile.mkdtemp(); shutil.copy(f'{fuori}/suoni.json', prova); sys.argv = ['', clip, prova]
with contextlib.redirect_stdout(io.StringIO()): import ducati as DU, v8 as V8
shutil.rmtree(prova); from taglia import *
K = json.load(open(f'{fuori}/suoni.json'))
def lungo(y, n):
    """porta un anello a n campioni esatti (ritocco sotto l'uno per cento): la giunta resta chiusa"""
    m = len(y); return np.interp(np.arange(n) * m / n, np.arange(m + 1), np.r_[y, y[0]])
def anello(f, y):
    """filtra come anello: tre giri di fila, si tiene quello di mezzo"""
    n = len(y); return f(np.tile(y, 3))[n:2 * n]
norma = lambda y: y / (np.sqrt((y * y).mean()) + 1e-12)
satura = lambda y, k: np.tanh(norma(y) * k)
# ordine di accensione in frazione di ciclo (720°) e forza di ogni cilindro: le due bancate scaricano da tubi diversi, quindi non sono mai identiche
ORDINI = {'v4': [(0, 1), (.125, .9), (.403, .96), (.528, .86)], 'v6': [(k / 6, (1, .84)[k % 2]) for k in range(6)], 'v8': [(k / 8, (1, .82, .95, .7, .9, .98, .74, .88)[k]) for k in range(8)], 'v12': [(k / 12, (1, .92)[k % 2]) for k in range(12)]}
PESI = {'v4': (.75, .7), 'v6': (.55, .85), 'v8': (.3, 1), 'v12': (.35, .9)}          # quanto scoppio staccato, quanto corpo del V8
def voce(tipo, giri, gas):
    T = ORDINI[tipo]; cil = len(T); C = 120 / giri * SR; cicli = max(8, int(round(4 * SR / C / 8)) * 8); lento = giri * cil / 4 < 2700
    y = DU.fila(giri, cicli * C / SR, DU.FERMO if lento else DU.CARICO, T, gas, .085 if lento else .034); n = len(y); pari = giri * cil / 8   # giri a cui il V8 vero scoppia con la stessa cadenza
    corpo = infase(lungo(V8.v8(clip, pari, n / SR, gas), n), 120 / pari * SR); s, c = PESI[tipo]
    return anello(lambda z: filtro(z, 38, 7500 if gas else None), infase(norma(anello(lambda z: z + .8 * filtro(z, 450), y)), C) * s + norma(corpo) * c)
def pancia(tipo, giri, gas, n):
    hz = giri / 120 * len(ORDINI[tipo]); k = 0
    while hz / 2 ** k > 85: k += 1
    p = giri * len(ORDINI[tipo]) / 8 / 2 ** k; b = lungo(V8.v8(clip, p, n / SR, gas), n)
    b = anello(lambda z: filtro(z, 30, 105, 3), b); return norma(anello(lambda z: filtro(z, 30, 210), satura(b, 2.2)))
def banco(tipo, minimo, regimi):
    A = [(voce(tipo, minimo, 0), 'm', minimo)] + [(voce(tipo, g, 1), 'su', g) for g in regimi] + [(anello(lambda z: filtro(filtro(z, 38, 1500, 1), None, 3200), voce(tipo, g, 1)), 'giu', g) for g in regimi]; M = []
    for y, (_, s, g) in zip(accorda(A), A):
        y = norma(y) + pancia(tipo, g, s != 'giu', len(y)) * {'m': .8, 'su': 1.0, 'giu': .75}[s] * (.62 if tipo == 'v4' else 1); y = np.tanh(y / udito(y) * 10 ** (-19 / 20) * 1.0); y *= min(1, .97 / np.abs(y).max())
        f = f'm_{tipo}_{len(M)}.mp3'; M.append({'f': f, 's': s, 'giri': g, 'a': salva(f'{fuori}/{f}', y, True, 96)})
    K['motori'][tipo] = M; print(tipo, len(M), 'anelli')
banco('v4', 1200, (1800, 2500, 3400, 4500, 5800, 7300, 9000)); banco('v6', 950, (1500, 2100, 2900, 3900, 5100, 6500, 8000)); banco('v8', 900, (1500, 2000, 2600, 3300, 4100, 5100, 6400)); banco('v12', 900, (1500, 2100, 2900, 3900, 5100, 6500, 8200))
json.dump(K, open(f'{fuori}/suoni.json', 'w'), separators=(',', ':'))
