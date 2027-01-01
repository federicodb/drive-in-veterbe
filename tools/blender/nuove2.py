# 12 nuove auto dalle linee vere (inbox/auto/nuove -> TripoSG su Colab T4 -> raddrizza -> pelle):
# a112, alfa145, barchetta, defender, giulia, gtjunior, iperviola, lanciay, microgialla, mini, multipla1, niva.
# Nessun marchio, scritta o nome vero. Esporta nuove2.glb (_b/_c per traffico/soste) + auto/<corpo>.glb (_a da guidare).
# uso: bl.sh -P nuove2.py -- <uscita.glb> [nome…]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from nuove import P_, ovale, stile, finisci, DOVE, pelle as _pelle_base

QUI = os.path.dirname(os.path.abspath(__file__))
RAD = os.path.dirname(os.path.dirname(QUI))
MIS = json.load(open(QUI + '/../veicoli/misure.json'))
if RAD + '/tools/out/forme_nuove' not in DOVE:
    DOVE.insert(0, RAD + '/tools/out/forme_nuove')

def _fari_coppia(A, B, x0, x1, y0, y1, mat='faro', d=AV, off=.006, r=.018):
    for q in (-1, 1):
        A.pannello(B, P_(q, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), 'z', mat, off, d, r)

def _finestrini_std(A, V, S, zA, zB, zC, y0, y1, yT, zF0=.05, corn='lucido', tetto_nero=False):
    L, W, H = S['L'], S['W'], S['H']
    # Cornice finestrini laterali + 2 vetri separati da montante B
    zM = (zA + zC) * .5 + .05
    A.pannello(V, [(zA, y0), (zB, y1), (zC + .12, y1), (zC - .12, y0)], 'x', corn, .0024, r=.04)
    A.pannello(V, [(zA - .05, y0 + .02), (zB - .03, y1 - .02), (zM + .03, y1 - .02), (zM + .03, y0 + .02)], 'x', 'vetro', .005, r=.025)
    A.pannello(V, [(zM - .03, y0 + .02), (zM - .03, y1 - .02), (zC + .08, y1 - .02), (zC - .08, y0 + .02)], 'x', 'vetro', .005, r=.025)
    # Parabrezza e lunotto
    x0 = W * .38; x1 = W * .31
    A.pannello(V, [(-x0, y0 + .01), (x0, y0 + .01), (x1, yT), (-x1, yT)], 'z', 'vetro', .005, [(zF0, 3.4)], .06)
    A.pannello(V, [(-x0 * .92, y0 + .03), (x0 * .92, y0 + .03), (x1 * .92, yT - .02), (-x1 * .92, yT - .02)], 'z', 'vetro', .005, DI, .06)
    if tetto_nero:
        A.pannello(V, [(-x1 * 1.15, zB), (x1 * 1.15, zB), (x1 * 1.15, zC), (-x1 * 1.15, zC)], 'y', 'lucido', .004, [(y1 - .05, 3.0)], .06)

def a112():
    A = Auto(); S = stile('a112'); B = V = A.solido(_pelle_base('a112', 16000, 26))
    _finestrini_std(A, V, S, .62, .22, -1.08, .82, 1.27, 1.28, zF0=.0, corn='nero')
    A.pannello(B, [(-.62, .48), (.62, .48), (.62, .68), (-.62, .68)], 'z', 'nero', .005, AV, .02)
    for q in (-1, 1):
        ovale(A, B, q * .49, .58, .085, .085, 'metallo', .008, AV, 2)
        ovale(A, B, q * .49, .58, .072, .072, 'faro', .012, AV, 2)
        A.pannello(B, P_(q, [(.42, .52), (.62, .52), (.62, .64), (.42, .64)]), 'z', 'coda', .008, DI, .01)
    for d in (AV, DI):
        A.pannello(B, [(-.68, .32), (.68, .32), (.68, .39), (-.68, .39)], 'z', 'nero', .009, d, .015)
    A.pannello(B, [(.82, .20), (.82, .25), (-.85, .25), (-.85, .20)], 'x', 'nero', .004, r=.01)
    A.specchi(.74, .88, .44)
    return finisci(A, B, S)

def alfa145():
    A = Auto(); S = stile('alfa145'); B = V = A.solido(_pelle_base('alfa145', 17000, 28))
    _finestrini_std(A, V, S, .85, .28, -1.45, .88, 1.33, 1.34, zF0=.0, corn='lucido')
    A.pannello(B, [(-.22, .42), (.22, .42), (.16, .66), (-.16, .66)], 'z', 'nero', .005, AV, .03)
    _fari_coppia(A, B, .38, .74, .58, .69, 'faro', AV, .007, .015)
    _fari_coppia(A, B, .44, .76, .74, .88, 'coda', DI, .007, .015)
    A.pannello(B, [(-.68, .22), (.68, .22), (.68, .35), (-.68, .35)], 'z', 'nero', .004, AV, .02)
    A.pannello(B, [(-.72, .20), (.72, .20), (.72, .34), (-.72, .34)], 'z', 'nero', .004, DI, .02)
    A.specchi(.86, .94, .58)
    return finisci(A, B, S)

def barchetta():
    A = Auto(); S = stile('barchetta', gomma=1.22); B = V = A.solido(_pelle_base('barchetta', 19000, 30))
    # Roadster bassa: parabrezza avvolgente, abitacolo scuro, lame LED davanti e dietro
    A.pannello(V, [(-.66, .78), (.66, .78), (.54, 1.08), (-.54, 1.08)], 'z', 'vetro', .006, [(.05, 3.4)], .08)
    A.pannello(V, [(.52, .78), (.12, 1.02), (-.65, .96), (-.72, .78)], 'x', 'lucido', .004, r=.04)
    A.pannello(B, [(-.52, .16), (.52, .16), (.42, .42), (-.42, .42)], 'z', 'nero', .005, AV, .04)
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.46, .52), (.82, .58), (.80, .63), (.44, .57)]), 'z', 'faro', .009, AV, .01)
        A.pannello(B, P_(q, [(.42, .62), (.84, .64), (.82, .70), (.40, .67)]), 'z', 'coda', .009, DI, .01)
    A.pannello(B, [(-.70, .14), (.70, .14), (.62, .38), (-.62, .38)], 'z', 'nero', .005, DI, .04)
    A.specchi(.92, .84, .45)
    return finisci(A, B, S)

def defender():
    A = Auto(); S = stile('defender', gomma=1.18); B = V = A.solido(_pelle_base('defender', 18000, 26))
    _finestrini_std(A, V, S, 1.05, .62, -1.92, 1.24, 1.82, 1.84, zF0=.15, corn='lucido', tetto_nero=True)
    A.pannello(B, [(-.76, .82), (.76, .82), (.76, 1.12), (-.76, 1.12)], 'z', 'nero', .005, AV, .02)
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.56, .86), (.84, .86), (.84, 1.08), (.56, 1.08)]), 'z', 'lucido', .007, AV, .02)
        ovale(A, B, q * .70, .97, .085, .075, 'faro', .011, AV, 2.4)
        A.pannello(B, P_(q, [(.70, .74), (.88, .74), (.88, 1.16), (.70, 1.16)]), 'z', 'lucido', .006, DI, .02)
        A.pannello(B, P_(q, [(.73, .80), (.85, .80), (.85, .94), (.73, .94)]), 'z', 'coda', .010, DI, .01)
        A.pannello(B, P_(q, [(.73, .98), (.85, .98), (.85, 1.12), (.73, 1.12)]), 'z', 'coda', .010, DI, .01)
    A.pannello(B, [(-.88, .28), (.88, .28), (.88, .54), (-.88, .54)], 'z', 'nero', .005, AV, .03)
    A.pannello(B, [(-.88, .28), (.88, .28), (.88, .52), (-.88, .52)], 'z', 'nero', .005, DI, .03)
    A.pannello(B, [(1.18, .24), (1.18, .44), (-1.18, .44), (-1.18, .24)], 'x', 'nero', .005, r=.02)
    A.specchi(1.02, 1.32, .82)
    return finisci(A, B, S)

def giulia():
    A = Auto(); S = stile('giulia', gomma=1.12); B = V = A.solido(_pelle_base('giulia', 19000, 28))
    _finestrini_std(A, V, S, .72, .05, -1.35, .92, 1.34, 1.35, zF0=.0, corn='lucido')
    # Trilobo anteriore pulito senza stemma
    A.pannello(B, [(-.22, .34), (.22, .34), (.26, .68), (-.26, .68)], 'z', 'nero', .005, AV, .04)
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.40, .58), (.82, .64), (.80, .73), (.42, .67)]), 'z', 'faro', .008, AV, .015)
        A.pannello(B, P_(q, [(.30, .24), (.74, .24), (.70, .42), (.28, .42)]), 'z', 'nero', .005, AV, .02)
        A.pannello(B, P_(q, [(.36, .74), (.82, .76), (.80, .86), (.38, .84)]), 'z', 'coda', .008, DI, .015)
    A.pannello(B, [(-.72, .16), (.72, .16), (.68, .36), (-.68, .36)], 'z', 'nero', .005, DI, .03)
    A.specchi(.94, .98, .54)
    return finisci(A, B, S)

def gtjunior():
    A = Auto(); S = stile('gtjunior'); B = V = A.solido(_pelle_base('gtjunior', 18000, 28))
    _finestrini_std(A, V, S, .56, .12, -1.06, .82, 1.24, 1.25, zF0=.0, corn='metallo')
    A.pannello(B, [(-.66, .52), (.66, .52), (.66, .70), (-.66, .70)], 'z', 'nero', .005, AV, .02)
    for q in (-1, 1):
        for x in (.40, .58):
            ovale(A, B, q * x, .61, .078, .078, 'metallo', .009, AV, 2)
            ovale(A, B, q * x, .61, .066, .066, 'faro', .013, AV, 2)
        A.pannello(B, P_(q, [(.40, .56), (.68, .56), (.68, .66), (.40, .66)]), 'z', 'coda', .009, DI, .01)
    for d in (AV, DI):
        A.pannello(B, [(-.72, .36), (.72, .36), (.72, .43), (-.72, .43)], 'z', 'metallo', .010, d, .015)
    A.specchi(.78, .88, .42)
    return finisci(A, B, S)

def iperviola():
    A = Auto(); S = stile('iperviola', gomma=1.25); B = V = A.solido(_pelle_base('iperviola', 19000, 30))
    _finestrini_std(A, V, S, .72, .05, -1.25, .78, 1.14, 1.15, zF0=.0, corn='lucido', tetto_nero=True)
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.42, .48), (.86, .54), (.84, .60), (.44, .54)]), 'z', 'faro', .009, AV, .01)
    A.pannello(B, [(-.84, .64), (.84, .64), (.84, .69), (-.84, .69)], 'z', 'coda', .009, DI, .008)
    A.pannello(B, [(-.76, .12), (.76, .12), (.70, .34), (-.70, .34)], 'z', 'nero', .005, AV, .03)
    A.pannello(B, [(-.80, .12), (.80, .12), (.74, .38), (-.74, .38)], 'z', 'nero', .005, DI, .03)
    A.specchi(.98, .84, .48)
    return finisci(A, B, S)

def lanciay():
    A = Auto(); S = stile('lanciay'); B = V = A.solido(_pelle_base('lanciay', 17000, 28))
    _finestrini_std(A, V, S, .68, .18, -1.28, .88, 1.35, 1.36, zF0=.0, corn='lucido')
    A.pannello(B, [(-.24, .52), (.24, .52), (.22, .72), (-.22, .72)], 'z', 'metallo', .006, AV, .02)
    A.pannello(B, [(-.21, .55), (.21, .55), (.19, .69), (-.19, .69)], 'z', 'nero', .009, AV, .015)
    _fari_coppia(A, B, .38, .72, .56, .68, 'faro', AV, .007, .025)
    _fari_coppia(A, B, .54, .72, .62, .94, 'coda', DI, .007, .025)
    A.pannello(B, [(-.66, .22), (.66, .22), (.66, .35), (-.66, .35)], 'z', 'nero', .004, AV, .02)
    A.specchi(.82, .94, .48)
    return finisci(A, B, S)

def microgialla():
    A = Auto(); S = stile('microgialla'); B = V = A.solido(_pelle_base('microgialla', 16000, 26))
    _finestrini_std(A, V, S, .62, .25, -.95, .94, 1.44, 1.45, zF0=.0, corn='lucido', tetto_nero=True)
    for q in (-1, 1):
        ovale(A, B, q * .48, .68, .085, .078, 'faro', .008, AV, 2.2)
        ovale(A, B, q * .48, .66, .078, .072, 'coda', .008, DI, 2.2)
    A.pannello(B, [(-.52, .22), (.52, .22), (.52, .34), (-.52, .34)], 'z', 'nero', .005, AV, .025)
    A.pannello(B, [(-.52, .22), (.52, .22), (.52, .34), (-.52, .34)], 'z', 'nero', .005, DI, .025)
    A.specchi(.74, 1.00, .40)
    return finisci(A, B, S)

def mini():
    A = Auto(); S = stile('mini'); B = V = A.solido(_pelle_base('mini', 17000, 28))
    _finestrini_std(A, V, S, .72, .26, -1.34, .92, 1.35, 1.36, zF0=.0, corn='lucido', tetto_nero=True)
    A.pannello(B, [(-.46, .34), (.46, .34), (.40, .62), (-.40, .62)], 'z', 'nero', .005, AV, .04)
    for q in (-1, 1):
        ovale(A, B, q * .60, .70, .11, .095, 'lucido', .006, AV, 2.2)
        ovale(A, B, q * .60, .70, .092, .078, 'faro', .010, AV, 2.2)
        A.pannello(B, P_(q, [(.56, .62), (.74, .62), (.74, .88), (.56, .88)]), 'z', 'coda', .008, DI, .02)
    A.pannello(B, [(.92, .16), (.92, .27), (-.92, .27), (-.92, .16)], 'x', 'nero', .005, r=.015)
    A.specchi(.86, .98, .50)
    return finisci(A, B, S)

def multipla1():
    A = Auto(); S = stile('multipla1'); B = V = A.solido(_pelle_base('multipla1', 18000, 28))
    _finestrini_std(A, V, S, .85, .36, -1.52, .98, 1.58, 1.60, zF0=.0, corn='nero')
    # Firma leggendaria della Multipla 1a serie: fari bassi + abbaglianti alti alla base del parabrezza!
    for q in (-1, 1):
        ovale(A, B, q * .66, .68, .10, .075, 'faro', .008, AV, 2.2)
        ovale(A, B, q * .56, 1.02, .072, .058, 'faro', .009, AV, 2.2)
        A.pannello(B, P_(q, [(.54, .62), (.82, .62), (.82, .88), (.54, .88)]), 'z', 'coda', .008, DI, .02)
    A.pannello(B, [(-.76, .24), (.76, .24), (.76, .42), (-.76, .42)], 'z', 'nero', .005, AV, .03)
    A.pannello(B, [(-.78, .24), (.78, .24), (.78, .40), (-.78, .40)], 'z', 'nero', .005, DI, .03)
    A.pannello(B, [(1.00, .26), (1.00, .44), (-1.05, .44), (-1.05, .26)], 'x', 'nero', .005, r=.02)
    A.specchi(.94, 1.08, .58)
    return finisci(A, B, S)

def niva():
    A = Auto(); S = stile('niva', gomma=1.12); B = V = A.solido(_pelle_base('niva', 17000, 26))
    _finestrini_std(A, V, S, .62, .22, -1.32, 1.02, 1.56, 1.58, zF0=.0, corn='nero')
    A.pannello(B, [(-.70, .62), (.70, .62), (.70, .86), (-.70, .86)], 'z', 'nero', .005, AV, .02)
    for q in (-1, 1):
        ovale(A, B, q * .55, .74, .092, .092, 'metallo', .008, AV, 2)
        ovale(A, B, q * .55, .74, .078, .078, 'faro', .012, AV, 2)
        A.pannello(B, P_(q, [(.46, .88), (.66, .88), (.66, .94), (.46, .94)]), 'z', 'freccia', .009, AV, .008)
        A.pannello(B, P_(q, [(.44, .68), (.74, .68), (.74, .82), (.44, .82)]), 'z', 'coda', .008, DI, .01)
    for d in (AV, DI):
        A.pannello(B, [(-.76, .42), (.76, .42), (.76, .50), (-.76, .50)], 'z', 'metallo', .010, d, .015)
    A.specchi(.84, 1.08, .44)
    return finisci(A, B, S)

TUTTE = {
    'a112': a112, 'alfa145': alfa145, 'barchetta': barchetta, 'defender': defender,
    'giulia': giulia, 'gtjunior': gtjunior, 'iperviola': iperviola, 'lanciay': lanciay,
    'microgialla': microgialla, 'mini': mini, 'multipla1': multipla1, 'niva': niva,
}
if __name__ == '__main__':
    esegui(TUTTE, 'nuove2', {k: dict(a=90000, b=5200, c=1500) for k in TUTTE})
