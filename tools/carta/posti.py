"""Rimette nella carta già scritta i posti auto (soste.json) e le chiome (chiome.json) senza rifare tutta uscite.py."""
import gzip, pickle, re
from base import *
D = pickle.load(open(f'{FONTI}/pianta.pkl', 'rb')); INT = D['INT']; shapely.prepare(INT); f = f'{USCITA}/viterbo-carta.bin'; doc = json.loads(gzip.open(f).read()); S = doc['s']
TOLTE = eval(re.search(r'^TOLTE = (\[.*?\])', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uscite.py')).read(), re.M).group(1))
fissi = json.load(open(f'{FONTI}/soste_fisse.json')) if os.path.exists(f'{FONTI}/soste_fisse.json') else doc['soste']; json.dump(fissi, open(f'{FONTI}/soste_fisse.json', 'w'))
ps = [[round(x * S), round(z * S), round(a * 100), int(INT.contains(Point(x, z)))] for x, z, a, v in json.load(open(f'{FONTI}/soste.json'))]
G = np.array([p[:2] for p in fissi], float).reshape(-1, 2) / S
ps = [q for q in ps if (not len(G) or np.hypot(*(G - np.array(q[:2]) / S).T).min() > 4) and all(math.hypot(q[0] / S - x, q[1] / S - z) > r for x, z, r in TOLTE)] + fissi
doc['soste'] = ps; doc['chiome'] = [[round(x * 10), round(z * 10), round(q * 10), k] for x, z, q, k in json.load(open(f'{FONTI}/chiome.json'))]
b = gzip.compress(json.dumps(doc, separators=(',', ':'), default=float).encode(), 9); open(f, 'wb').write(b); print('posti auto', len(ps), 'di cui a mano', len(fissi), 'chiome', len(doc['chiome']), 'KB', len(b) // 1024)
