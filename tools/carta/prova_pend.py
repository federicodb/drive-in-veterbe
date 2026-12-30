# Prova delle pendenze: quote a inizio e fine di strade note, contro gli assi rilevati.
from terreno import *
# profili di strade note: quota all'inizio e alla fine, pendenza massima su 20 m, confronto con le quote rilevate degli assi
AS = np.concatenate([q for r, R in strato('EL_STR_EL_STR_TRA_SG') if r['EL_STR_SED'] == '01' and r['EL_STR_LIV'] == '02' for q in R]); K = cKDTree(AS[:, :2])
import collections
N = collections.defaultdict(list)
for e in osm():
    if e['type'] == 'way' and 'highway' in e.get('tags', {}) and e['tags'].get('name'): N[e['tags']['name']].append(LineString([pj(p) for p in e['geometry']]))
for n in ['Via Cardinal la Fontaine', 'Via San Lorenzo', 'Corso Italia', 'Via Giuseppe Garibaldi', 'Via Giacomo Matteotti', 'Via Faul', 'Via San Pellegrino', 'Via Ascenzi', 'Via Guglielmo Marconi', 'Via Giuseppe Mazzini', 'Via delle Fabbriche', 'Via del Pilastro', 'Via Sant\'Antonio', 'Via San Clemente', 'Via di Piano Scarano','Salita Dietro la Chiesa di Sant\'Andrea']:
    if n not in N: continue
    p = []; pm = 0; sc = []
    for l in N[n]:
        d = np.arange(0, l.length, 2.); P = np.array([l.interpolate(t).coords[0] for t in d]); y = H(P); p += [(y.min(), y.max())]
        if len(y) > 10: pm = max(pm, abs(y[10:] - y[:-10]).max() / 20)
        dd, i = K.query(P); m = dd < 3; sc += list(y[m] - AS[i[m], 2])
    print(f'{n:30} da {min(a for a,b in p):.1f} a {max(b for a,b in p):.1f} m s.l.m. · pendenza max su 20 m {pm*100:.0f}% · scarto dagli assi {np.median(np.abs(sc)) if sc else 0:.2f} m')
