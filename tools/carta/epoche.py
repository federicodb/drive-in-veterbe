"""Epoca di costruzione di ogni edificio dal censimento ISTAT 2011 (sezioni di censimento, CC BY 3.0 IT): in ogni sezione si sa quanti edifici residenziali sono di ciascuna epoca, quanti in muratura o in cemento armato e quanti piani hanno.
Quale edificio sia di quale epoca è STIMATO: i più alti ai decenni del cemento armato, i più piccoli ai più vecchi, rispettando i numeri della sezione. Scrive nella carta 'epoche': una cifra per edificio (0 ignota, 1 prima del 1919, 2 1919-45, 3 1946-60, 4 1961-70, 5 1971-80, 6 1981-90, 7 dopo il 1990).
uso: epoche.py carta.bin istat.json [scrivi]"""
import gzip, sys, collections
from base import *
f = sys.argv[1]; d = json.loads(gzip.open(f).read()); S = d['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / S
Z = [(make_valid(Polygon(s['A'][0])), s['E']) for s in json.load(open(sys.argv[2])) if len(s['A'][0]) > 3]; T = STRtree([z[0] for z in Z]); conta = lambda E: [E['E8'], E['E9'], E['E10'], E['E11'], E['E12'], E['E13'], E['E14'] + E['E15'] + E['E16']]
ED = []; H = []
for r, z, q, fl in d['edifici']: p = Polygon(an(r[0] if isinstance(r[0], list) else r)); ED.append(p); H.append((q - z) / 10)
dove = collections.defaultdict(list)
for i, p in enumerate(ED):
    c = p.centroid; k = [j for j in T.query(c) if Z[j][0].contains(c)]; j = k[0] if k else T.nearest(c); dove[int(j)].append(i)
ep = np.zeros(len(ED), int); vuote = [j for j in range(len(Z)) if not sum(conta(Z[j][1]))]; piene = [j for j in range(len(Z)) if sum(conta(Z[j][1]))]; TP = STRtree([Z[j][0] for j in piene])
for j, l in dove.items():
    n = np.array(conta(Z[j][1] if j not in vuote else Z[piene[TP.nearest(Z[j][0].centroid)]][1]), float); casa = [i for i in l if ED[i].area > 45 and H[i] > 3.2]; altri = [i for i in l if i not in casa]
    if not casa: ep[l] = int(n.argmax()) + 1; continue
    q = n / n.sum() * len(casa); m = np.floor(q).astype(int); 
    for k in np.argsort(-(q - m))[:len(casa) - m.sum()]: m[k] += 1
    # peso: quanto un'altezza sta bene in un'epoca; chi è alto prende per primo i decenni dei condomìni
    ordine = sorted(casa, key=lambda i: H[i] * (1 + (hash((round(ED[i].centroid.x), round(ED[i].centroid.y))) % 100) / 300), reverse=True); posti = [k for k in (4, 3, 5, 6, 2, 1, 0) for _ in range(m[k])]
    for i, k in zip(ordine, posti): ep[i] = k + 1
    for i in altri: ep[i] = ep[min(casa, key=lambda c: ED[c].distance(ED[i]))]
print(collections.Counter(ep.tolist())); alti = [i for i in range(len(ED)) if H[i] > 13]; print('oltre 13 m', collections.Counter(ep[alti].tolist()))
if len(sys.argv) > 3: d['epoche'] = ''.join(map(str, ep)); open(f, 'wb').write(gzip.compress(json.dumps(d, separators=(',', ':')).encode(), 9)); print('scritta')
