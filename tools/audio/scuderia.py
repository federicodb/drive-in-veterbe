"""Voci dei mezzi Bannella Racing. Tutto da registrazioni vere, rimontate:
   «vespa_corsa»: gli scoppi della PK 125 S (vespa.py) con lo scarico aperto e più compressione, minimo zoppo da motore molto spinto;
   «rally»: due cilindri con scoppi a 360° (scoppi Ducati, ducati.py) sopra il brontolio di un'auto da rally ferma alla partenza;
   «turbina»: fischio di un trapano dentistico ad aria, che è una microturbina, sull'aria di un reattore di linea in spinta; «soffio»: aria compressa (protossido);
   uso: scuderia.py <cartella clip> <uscita>   (dopo ducati.py e vespa.py)"""
import sys, os, json, io, contextlib, tempfile, shutil, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
clip, fuori = sys.argv[1:3]; prova = tempfile.mkdtemp(); shutil.copy(f'{fuori}/suoni.json', prova); sys.argv = ['', clip, prova]
with contextlib.redirect_stdout(io.StringIO()): import vespa as VE, ducati as DU, v8 as V8
shutil.rmtree(prova); from taglia import *
K = json.load(open(f'{fuori}/suoni.json')); rng = np.random.default_rng(16)
def spinto(y, k):
    """scarico aperto: gli scoppi più forti si schiacciano, come in un silenziatore vuoto e in un microfono vicino"""
    y = y / (np.percentile(np.abs(y), 99) + 1e-9); return np.tanh(y * k) / np.tanh(k)
def banco(nome, A, db):
    M = []
    for y, (_, s, g) in zip(accorda(A), A): f = f'm_{nome}_{len(M)}.mp3'; M.append({'f': f, 's': s, 'giri': g, 'a': salva(f'{fuori}/{f}', livello(y, db), True, 96)})
    K['motori'][nome] = M; print(nome, len(M), 'anelli')
su = lambda y, da, k: y + k * filtro(y, da)
VE.zoppo = .05                                                            # minimo irregolare: fasatura spinta
A = [(spinto(VE.minimo(1150, 7), 1.8), 'm', 1150), (spinto(VE.minimo(1600, 5), 2), 'm', 1600)]
A += [(su(filtro(spinto(VE.fila(g / 60, 4, 1), 1.5), 70, 6500), 900, .35), 'su', g) for g in (2200, 2700, 3300, 4050, 4950, 6050, 7400, 9000)] + [(filtro(spinto(VE.fila(g / 60, 4, 0), 1.3), 70, 4200), 'giu', g) for g in (2200, 3000, 4000, 5300, 7000, 9000)]
banco('vespa_corsa', A, -18)
R = filtro(leggi(f'{clip}/278188.wav'), 60, 5000)
def rombo(giri, sec, gas):
    lento = giri < 2700; y = DU.fila(giri, sec, DU.FERMO if lento else DU.CARICO, [(0, 1), (.5, .93)], gas, .085 if lento else .034); y = spinto(su(y, 450, 1.1), 3 if gas else 1.8); fondo = tessuto(R, len(y) / SR, .5, 1.2, seme=giri)
    if len(fondo) != len(y): fondo = np.resize(fondo, len(y))
    otto = V8.v8(clip, giri, sec, gas); y = infase(y, 120 / giri * SR) if len(otto) == len(y) else y; otto = np.resize(otto, len(y))
    return y / udito(y) + fondo / udito(fondo) * (.25 if gas else .35) + otto / udito(otto) * (.75 if gas else .55)      # il brontolio dell'auto vera lega gli scoppi, sotto ci sta la voce piena di un V8
# in rilascio è lo stesso motore con la farfalla chiusa: stessi scoppi, più cupi. Le registrazioni di rilascio sono irregolari e ripetute in anello sbattono
chiuso = lambda y: filtro(filtro(y, 45, 1500, 1), None, 3200)
banco('rally', [(rombo(1100, 7, 0), 'm', 1100)] + [(filtro(rombo(g, 4, 1), 50, 7500), 'su', g) for g in (1700, 2400, 3300, 4300, 5400, 6600, 7800)] + [(chiuso(rombo(g, 4, 1)), 'giu', g) for g in (1700, 2400, 3300, 4300, 5400, 6600, 7800)], -18)
# turbina: il fischio regolare del trapano (4,75 kHz) sopra l'aria del reattore
T = leggi(f'{clip}/141512.wav'); from scipy.signal import butter, sosfiltfilt
banda = lambda x, a, b: sosfiltfilt(butter(4, [a, b], 'bandpass', fs=SR, output='sos'), x)
f = banda(T[int(4.5 * SR):int(7.6 * SR)], 4300, 5200); f = tessuto(f, 6, .6, 1.2, .25); aria = tessuto(banda(leggi(f'{clip}/140582.wav')[int(3.5 * SR):int(8.8 * SR)], 700, 7000), 6, .8, 1.6)
def anello(nome, y, db): n = f'a_{nome}.mp3'; K['anelli'][nome] = {'f': n, 'a': salva(f'{fuori}/{n}', livello(y / udito(y), db), True, 96)}; print(nome, round(len(y) / SR, 1), 's')
anello('turbina', f / udito(f) + .75 * aria / udito(aria), -20)
s = leggi(f'{clip}/118723.wav'); anello('soffio', tessuto(banda(s[int(1.0 * SR):int(2.2 * SR)], 1500, 9000), 4, .35, .8, .15), -20)
def colpi(nome, L): K['colpi'][nome] = []; [(salva(f'{fuori}/c_{nome}_{j}.mp3', picco(y, .8), False, 80), K['colpi'][nome].append(f'c_{nome}_{j}.mp3')) for j, y in enumerate(L)]; print(nome, len(L), 'varianti')
K['colpi'].pop('sfiato', None)                                             # la valvola di un camion a ogni rilascio pareva un cancello
K['colpi'].pop('fiammata', None)                                          # i ritorni di fiamma non piacevano
json.dump(K, open(f'{fuori}/suoni.json', 'w'), separators=(',', ':'))
