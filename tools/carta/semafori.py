"""Nodi semaforici di OpenStreetMap, tutti (anche quelli che cadono sull'asse della via): li usa src/incroci.js.
[x, z, 1 = attraversamento pedonale, verso]: il nodo sta dove ci si ferma; verso = angolo di chi si ferma (traffic_signals:direction, o il senso unico della via), 9 = tutti, null = non detto. uso: semafori.py carta.bin"""
import gzip, sys, json
from base import *
f = sys.argv[1]; d = json.loads(gzip.open(f).read()); O = []; E = list(osm()); P = {e['id']: pj(e) for e in E if e['type'] == 'node' and 'lat' in e}
VIE = {e['id']: e for e in E if e['type'] == 'way' and 'highway' in (e.get('tags') or {}) and e['tags']['highway'] not in ('footway', 'steps', 'path', 'cycleway', 'pedestrian')}
SUL = {}
for w in VIE.values():
    for i, n in enumerate(w.get('nodes', [])): SUL.setdefault(n, []).append((w, i))
VERSO = {4153343052: (249.8, 65.1)}      # Porta della Verità: ferma chi esce dalla città (foto indicate da chi ci vive, 2026)
def ang(w, i, s):
    c = w['nodes'][i]; n = [q for q in w['nodes'] if q in P]; k = n.index(c); a, b = P[n[max(0, k - 1)]], P[n[min(len(n) - 1, k + 1)]]; return None if a is b else math.atan2((b[0] - a[0]) * s, (b[1] - a[1]) * s)
for e in E:
    t = e.get('tags') or {}
    if e['type'] != 'node' or 'lat' not in e or not (t.get('highway') == 'traffic_signals' or t.get('crossing') == 'traffic_signals'): continue
    x, z = P[e['id']]
    if not (AREA[0] < x < AREA[2] and AREA[1] < z < AREA[3]) or any(math.dist((x, z), q[:2]) < 1 for q in O): continue
    v = list({w['id']: (w, i) for w, i in SUL.get(e['id'], [])}.values()); q = t.get('traffic_signals:direction'); a = None
    if e['id'] in VERSO: g = VERSO[e['id']]; a = math.atan2(g[0] - x, g[1] - z)
    elif q == 'both': a = 9
    elif len(v) and q in ('forward', 'backward'): a = ang(*v[0], 1 if q == 'forward' else -1)
    elif len(v) == 1 and v[0][0]['tags'].get('oneway') in ('yes', '1', '-1') and 'crossing' not in t: a = ang(*v[0], -1 if v[0][0]['tags']['oneway'] == '-1' else 1)
    elif len(v) > 1 and 'crossing' not in t: print('verso non detto', x, z, [w['tags'].get('name') for w, _ in v])
    O.append([round(float(x), 1), round(float(z), 1), int('crossing' in t), a if a is None else round(float(a), 2)])
d['semafori'] = O; open(f, 'wb').write(gzip.compress(json.dumps(d, separators=(',', ':')).encode(), 9)); print(len(O), 'nodi'); [print(o) for o in O if o[3] is not None]
