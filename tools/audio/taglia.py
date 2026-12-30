"""Attrezzi per montare i suoni del gioco da registrazioni vere (nessuna sintesi).
   motore(): segue la frequenza degli scoppi in un tratto di accelerazione, ricampiona perché resti costante e chiude l'anello su cicli motore interi.
   rumore(): anello con dissolvenza a potenza costante. colpo(): singolo evento ripulito. onde(): trova gli attacchi (passi, urti)."""
import subprocess, numpy as np
SR = 44100
def mobile(x, h):
    """media mobile centrata lunga h campioni, con le somme cumulate (stesso risultato della convoluzione, mille volte più svelta)"""
    s = np.cumsum(np.r_[0., x]); n = len(x); i = np.arange(n) + (h - 1) // 2 + 1; return np.maximum(s[np.minimum(i, n)] - s[np.maximum(i - h, 0)], 0) / h
def leggi(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(r, np.float32).astype(np.float64)
def filtro(x, giu=None, su=None, ordine=2):
    from scipy.signal import butter, sosfiltfilt
    if len(x) < 64: return x
    if giu: x = sosfiltfilt(butter(ordine, giu, 'highpass', fs=SR, output='sos'), x)
    if su: x = sosfiltfilt(butter(ordine, su, 'lowpass', fs=SR, output='sos'), x)
    return x
def periodo(x, t0, t1, f0, f1, cicli=4, larg=.2, passo=.015):
    """frequenza degli scoppi istante per istante: somiglianza fra un ciclo motore e il successivo, cercata attorno alla retta f0 → f1 (Viterbi)"""
    T = np.arange(t0, t1 + 1e-6, passo); G = np.exp(np.linspace(np.log(1 - larg), np.log(1 + larg), 161)); C = np.zeros((len(T), len(G))); guida = f0 * (f1 / f0) ** ((T - t0) / (t1 - t0))
    for i, t in enumerate(T):
        n = int(2.2 * cicli / guida[i] * SR); k = int(t * SR); a = x[max(0, k - n // 2):k + n // 2]
        for j, g in enumerate(G):
            L = int(round(cicli * SR / (guida[i] * g))); b = x[max(0, k - n // 2) + L:k + n // 2 + L]; m = min(len(a), len(b)); C[i, j] = (a[:m] * b[:m]).sum() / (np.sqrt((a[:m] ** 2).sum() * (b[:m] ** 2).sum()) + 1e-9)
    d = np.subtract.outer(np.arange(161), np.arange(161)); pena = .0045 * d ** 2; S = C[0].copy(); P = []
    for i in range(1, len(T)): q = S[None, :] - pena; k = q.argmax(1); P.append(k); S = q.max(1) + C[i]
    j = int(S.argmax()); R = [j]
    for k in P[::-1]: j = int(k[j]); R.append(j)
    F = guida * G[np.array(R[::-1])]; return T, np.convolve(np.pad(F, 2, 'edge'), np.ones(5) / 5, 'valid')
def fermo(x, t0, t1, giri_min=.8):
    """anello senza ricampionare, per i minimi già regolari: si chiude dove la coda somiglia di più all'inizio"""
    y = x[int(t0 * SR):int(t1 * SR)]; c = int(.09 * SR); a = y[:c]; best = (-9, 0)
    for L in range(int(len(y) * giri_min) - c, len(y) - c, 3): b = y[L:L + c]; s = (a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum() + 1e-9); best = max(best, (s, L))
    return giunta(y, best[1], c), best[0]
def motore(x, t0, t1, f0, f1, cicli=4, larg=.2, durata=None):
    """restituisce (anello, hz degli scoppi). cicli = scoppi per ciclo motore completo"""
    T, F = periodo(x, t0, t1, f0, f1, cicli, larg); dt = 1 / SR; t = np.arange(t0, t1 - .03, dt); f = np.interp(t, T, F); fi = np.cumsum(f) * dt
    med = float(np.median(F)); m = int(fi[-1] * SR / med); u = np.interp(np.arange(m) * med / SR, fi, t)     # istanti a fase uniforme
    k = u * SR; i = k.astype(int).clip(1, len(x) - 3); a = k - i                                              # ricampionamento cubico
    y0, y1, y2, y3 = x[i - 1], x[i], x[i + 1], x[i + 2]; y = y1 + .5 * a * (y2 - y0 + a * (2 * y0 - 5 * y1 + 4 * y2 - y3 + a * (3 * (y1 - y2) + y3 - y0)))
    e = np.sqrt(mobile(y * y, 4410) + 1e-9); y = y / (e / e.mean()) ** .8         # livello uniforme
    P = SR / med * cicli; giri = int((len(y) - .12 * SR) / P);
    if durata: giri = min(giri, max(1, int(durata * SR / P)))
    return giunta(y, int(round(giri * P)), int(min(.12 * SR, P * max(1, round(.1 * SR / P))))), med, (F.min(), F.max())
def giunta(y, L, c):
    """anello lungo L: la coda c dopo la fine sfuma sopra l'inizio"""
    c = min(c, len(y) - L); z = y[:L].copy(); r = np.linspace(0, 1, c); z[:c] = z[:c] * np.sin(r * np.pi / 2) + y[L:L + c] * np.cos(r * np.pi / 2) if c > 0 else z[:c]; return z
def rumore(x, t0, t1, sfuma=.6, piatto=True):
    y = x[int(t0 * SR):int(t1 * SR)].copy()
    if piatto:
        n = SR; s = np.cumsum(np.r_[0, np.pad(y * y, n // 2, 'reflect')]); e = np.sqrt((s[n:] - s[:-n])[:len(y)] / n + 1e-10); y = y / (e / e.mean()) ** .85
    c = int(sfuma * SR); return giunta(y, len(y) - c, c)
def tessuto(y, sec, a=.7, b=1.5, sfuma=.3, seme=7):
    """allunga un fondo corto senza che se ne senta il giro: pezzi presi a caso dalla stessa registrazione, a livello pari, cuciti a potenza costante"""
    r = np.random.default_rng(seme); c = int(sfuma * SR); n = int(sec * SR); z = np.zeros(n); h = int(.4 * SR); e = np.sqrt(mobile(y * y, h) + 1e-9); y = y / (e / e.mean()) ** .7; k = 0; ult = -1
    a = min(a, len(y) / SR * .45); b = min(b, len(y) / SR * .7); su = np.sin(np.linspace(0, np.pi / 2, c)); P = []
    while k < n: d = int(r.uniform(a, b) * SR); P.append((k, d)); k += d
    P[-1] = (P[-1][0], n - P[-1][0]) if n - P[-1][0] > c * 1.2 else P[-1]
    if P[-1][0] + P[-1][1] != n: q = P.pop(); P[-1] = (P[-1][0], n - P[-1][0])
    for k, d in P:
        d = min(d, len(y) - c - 1); m = len(y) - d - c
        for _ in range(8):
            i = int(r.integers(0, m))
            if abs(i - ult) > .3 * SR: break
        ult = i + d; w = np.ones(d + c); w[:c] = su; w[-c:] = su[::-1]; j = (k + np.arange(d + c)) % n; np.add.at(z, j, y[i:i + d + c] * w)
    return z
def allunga(y, ciclo, sec, media=1, seme=3):
    """allunga un anello di motore a giri costanti: gruppi di cicli interi presi a caso, così il giro non si riconosce. media > 1: ogni ciclo è la media di più cicli veri, il soffio della registrazione cala e gli scoppi restano. Si pesca solo nel cuore dell'anello: ai capi le risonanze sono salite o scese, e ripetute suonano come un verso d'uccello"""
    r = np.random.default_rng(seme); N = int(len(y) / ciclo); L = int(round(max(1, round(sec * SR / ciclo)) * ciclo)); z = np.zeros(L); c = int(min(ciclo, .03 * SR)); su = np.sin(np.linspace(0, np.pi / 2, c)) ** 2; k = 0; tot = int(round(L / ciclo)); y2 = np.concatenate([y, y, y])
    if media > 1: y2 = sum(np.roll(y2, -int(round(i * ciclo))) * p for i, p in enumerate((.42, .33, .25)[:media]))
    while k < tot:
        g = min(tot - k, int(r.integers(3, max(5, min(12, N))))); i = int(r.integers(int(N * .28), max(int(N * .28) + 1, int(N * .66)))); a = int(round(k * ciclo)); d = int(round((k + g) * ciclo)) - a; s = int(round(i * ciclo)); w = np.ones(d + c); w[:c] = su; w[-c:] = 1 - su; np.add.at(z, (a + np.arange(d + c)) % L, y2[s:s + d + c] * w); k += g
    return z
def onde(x, soglia=.25, minimo=.2):
    """istanti d'attacco: salti dell'inviluppo sopra la soglia relativa"""
    h = 220; e = np.array([np.abs(x[i:i + h]).max() for i in range(0, len(x) - h, h)]); s = soglia * np.percentile(e, 99.5); out = []; ult = -1e9
    for i in range(1, len(e)):
        if e[i] > s and e[max(0, i - 6):i].min() < .4 * e[i] and (i * h / SR - ult) > minimo: ult = i * h / SR; out.append(ult)
    return out
def colpo(x, t0, dur, prima=.006, coda=None):
    a = max(0, int((t0 - prima) * SR)); y = x[a:a + int(dur * SR)].copy(); n = int(prima * SR) or 1; y[:n] *= np.linspace(0, 1, n)
    c = int((coda or dur * .45) * SR); c = min(c, len(y)); y[-c:] *= np.cos(np.linspace(0, np.pi / 2, c)) ** 2; return y
def udito(y):
    """livello come lo sente l'orecchio e lo rende un altoparlante piccolo: i bassi profondi contano poco"""
    Y = np.abs(np.fft.rfft(y)) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); w = (f / 160) ** 4 / (1 + (f / 160) ** 4) * (1 + .6 * f ** 2 / (f ** 2 + 1800 ** 2)); return np.sqrt((Y * w).sum() * 2) / len(y) + 1e-12
FC = 55 * 2 ** (np.arange(0, 24) / 3)
def inviluppo(y):
    """forma dello spettro in dB, a terzi d'ottava molto smussati: è il timbro della marmitta e del luogo, non le singole armoniche"""
    Y = np.abs(np.fft.rfft(y / udito(y))) ** 2 / len(y) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); l = np.log2(np.maximum(f, 1)); return np.array([10 * np.log10((Y * np.exp(-.5 * ((l - np.log2(c)) / .45) ** 2)).sum() + 1e-12) for c in FC])
def accorda(L, forza=.85):
    """L = [(y, strato, giri)] di uno stesso mezzo: porta tutti gli anelli allo stesso microfono e allo stesso luogo. Il minimo e il rilascio prendono il timbro della registrazione sotto gas,
       un po' più chiuso (a farfalla chiusa lo scarico è più cupo), e tutti escono allo stesso livello d'ascolto. Filtro a fase zero sull'anello intero: la giunta resta perfetta"""
    E = [inviluppo(y) for y, _, _ in L]; T = np.mean([e for e, (_, s, _) in zip(E, L) if s == 'su'], 0); T = np.minimum(T, T[(FC > 300) & (FC < 1500)].max() + 9); alti = np.clip(np.log2(FC / 700), 0, 3) / 3; fuori = []
    r = np.median([g for _, s, g in L if s == 'su'])
    for (y, s, g), e in zip(L, E):
        apre = 3 * np.clip(np.log2(g / r), -1.5, 1.5) if s == 'su' else -6 if s == 'giu' else -4; d = np.clip((T + alti * apre - e) * forza, -26, 11)
        f = np.fft.rfftfreq(len(y), 1 / SR); G = np.interp(np.log2(np.maximum(f, 20)), np.log2(FC), d); z = np.fft.irfft(np.fft.rfft(y) * 10 ** (G / 20), len(y)); fuori.append(z / udito(z))
    return fuori
def infase(y, ciclo):
    """gira l'anello perché cominci su uno scoppio: due anelli vicini, sfumati uno nell'altro, scoppiano insieme e non sembrano due motori"""
    n = int(len(y) / ciclo); k = int(ciclo); m = np.mean([np.roll(y, -int(round(i * ciclo)))[:k] for i in range(n)], 0); e = np.abs(filtro(np.tile(m, 3), None, 900))[k:2 * k]; return np.roll(y, -int(e.argmax()) + int(.004 * SR))
def livello(y, db): return np.tanh(y * 10 ** (db / 20) * .9) / .9
def rms(x, db): return np.tanh(x * 10 ** (db / 20) / (np.sqrt((x * x).mean()) + 1e-9) * .9) / .9
def picco(x, v=.85): return x * v / (np.abs(x).max() + 1e-9)
def salva(p, y, anello=False, kb=72):
    """mp3 mono; gli anelli hanno 0,2 s di avvolgimento prima e dopo: i ritardi del codificatore non si sentono. Rende [inizio, fine] dell'anello in secondi"""
    if anello:
        L = len(y); b = int(.2 * SR); r = 1 + 2 * b // L; z = np.concatenate([np.tile(y, r + 1)[-b:], y, np.tile(y, r + 1)[:b]]); g = [round(b / SR, 5), round((b + L) / SR, 5)]
    else: z = y; g = None
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '%dk' % kb, p], input=z.astype(np.float32).tobytes(), check=True)
    return g
