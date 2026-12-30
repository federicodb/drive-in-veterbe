"""Attività vere di Viterbo: fonde OpenStreetMap (ODbL) e Overture Places (CDLA-Permissive 2.0 / Apache 2.0) e sceglie le 100 più riconoscibili dentro le mura e le 100 fuori.
Le recensioni non sono dati aperti: la notorietà è STIMATA da quante fonti indipendenti le riportano, affidabilità, sito e pagine sociali, tipo di attività; FISSE = indicate da chi vive a Viterbo o dalle guide.
uso: python attivita.py cartella_con_osm.json_e_overture.json"""
import json, sys, re, math, unicodedata, pickle, os
from difflib import SequenceMatcher
from base import *
import numpy as np
D = sys.argv[1]; INT = pickle.load(open(f'{FONTI}/pianta.pkl', 'rb'))['INT']; shapely.prepare(INT); CL = math.cos(math.radians(LA)) * 111320
xz = lambda la, lo: ((lo - LO) * CL, -(la - LA) * 110574)
norma = lambda s: re.sub(r'[^a-z0-9 ]', '', unicodedata.normalize('NFD', (s or '').lower().replace("'", ' ')).encode('ascii', 'ignore').decode()).strip()
VUOTE = re.compile(r'\b(ristorante|bar|pizzeria|trattoria|osteria|viterbo|di|da|del|della|dei|il|la|lo|le|srl|snc|sas|caffe|cafe|supermercato|supermercati|hotel|farmacia|the|e)\b')
chiave = lambda s: re.sub(' +', ' ', VUOTE.sub('', norma(s))).strip() or norma(s)
# genere del gioco -> (peso, categorie OSM, categorie Overture)
G = {
 'supermercato': (3, 'supermarket', 'supermarket grocery_store'), 'centrocomm': (3, 'mall department_store', 'shopping_mall department_store'), 'benzinaio': (3, 'fuel', 'gas_station'),
 'formaggi': (2.6, 'cheese dairy', 'cheese_shop'), 'gastronomia': (2.2, 'deli farm wine alcohol', 'delicatessen gourmet_food wine_bar'), 'bar': (2.2, 'cafe bar', 'bar cafe coffee_shop cocktail_bar diner'), 'pub': (2.4, 'pub biergarten nightclub', 'pub gastropub beer_bar'),
 'ristorante': (2.2, 'restaurant', 'restaurant italian_restaurant mediterranean_restaurant seafood_restaurant steakhouse sushi_restaurant japanese_restaurant chinese_restaurant'), 'pizzeria': (2, 'fast_food', 'pizza_restaurant fast_food_restaurant burger_restaurant sandwich_shop'),
 'gelateria': (2.3, 'ice_cream', 'ice_cream_shop gelato'), 'forno': (2.2, 'bakery pastry confectionery', 'bakery pastry_shop patisserie'), 'macelleria': (2, 'butcher', 'butcher_shop'), 'pescheria': (2, 'seafood', 'fishmonger seafood_market'), 'fruttivendolo': (1.9, 'greengrocer', 'fruits_and_vegetables'),
 'alimentari': (1.8, 'convenience', 'convenience_store specialty_grocery_store'), 'farmacia': (1.9, 'pharmacy chemist', 'pharmacy'), 'tabacchi': (1.8, 'tobacco newsagent', 'tobacco_shop'), 'libreria': (2, 'books stationery', 'bookstore'), 'moda': (1.1, 'clothes shoes boutique jewelry', 'clothing_store shoe_store jewelry_store womens_clothing_store mens_clothing_store'),
 'ottica': (1.2, 'optician', 'eyewear_and_optician'), 'casa': (1.7, 'furniture houseware doityourself hardware electronics', 'furniture_store hardware_store electronics_store home_improvement_store'), 'banca': (1.2, 'bank post_office', 'bank_credit_union post_office'), 'teatro': (2, 'cinema theatre', 'cinema theatre'), 'fiori': (1.4, 'florist', 'florist')}
DI = {0: {}, 1: {}}
for g, (p, a, b) in G.items():
    for k in a.split(): DI[0][k] = g
    for k in b.split(): DI[1][k] = g
# (nome, genere, dentro le mura?) indicate dall'utente o da guide pubblicate: entrano sempre, se i dati aperti le collocano
FISSE = """beer shock;beershock downtown;bar 77;al settantasette;da lucio;caseificio cioffi;piccola formaggeria artigiana;magna magna;tredicigradi;l altro gusto;osteria del vecchio orologio;tre re;gran caffe schenardi;schenardino;ejelo la bottega del gojo;happiness cafe;andrew s pub;toto s;enoteca la torre;chalet garbini;il gargolo;ipercoop;il labirinto""".split(';')
V = []
for e in json.load(open(f'{D}/osm.json'))['elements']:
    t = e['tags']; c = e.get('center', e); g = next((DI[0][t[k]] for k in ('shop', 'amenity') if t.get(k) in DI[0]), None); n = t.get('name') or t.get('brand')
    if not g or not n or 'disused' in str(t): continue
    V.append(dict(n=n, g=g, x=xz(c['lat'], c['lon']), via=t.get('addr:street'), num=t.get('addr:housenumber'), marca=t.get('brand'), f=1.6, q=.8, o=1, sito='website' in t or 'contact:website' in t, k=chiave(n)))
for n, k, q, lon, lat, a, b, s, w, so, st, ds in json.load(open(f'{D}/overture.json')):
    g = DI[1].get(k)
    if not n or not g or q < (.5 if any(f in norma(n) for f in FISSE if len(f) > 9) else .62) or re.search(r'\b(srl|s\.r\.l|snc|spa)\b|^viterbo|\d{4,}', n, re.I) or b and k not in ('gas_station', 'supermarket') or g in ('centrocomm', 'casa') or st in ('permanently_closed', 'temporarily_closed'): continue
    m = re.match(r'\s*(.+?),?\s+(\d+[/\w]*)', a or ''); x = xz(lat, lon); kk = chiave(n); c = None
    for v in V:
        d = math.dist(v['x'], x)
        if d < (180 if v['o'] else 60) and (kk == v['k'] or kk and v['k'] and (kk in v['k'] or v['k'] in kk) and min(len(kk), len(v['k'])) > 3 or SequenceMatcher(None, kk, v['k']).ratio() > .82): c = v; break
    if c: c['f'] += s * .5; c['q'] = max(c['q'], q); c['sito'] |= bool(w or so); c['via'] = c['via'] or (m and m[1].title()); c['num'] = c['num'] or (m and m[2]); continue
    V.append(dict(n=n.title() if n.isupper() else n, g=g, x=x, via=m and m[1].title(), num=m and m[2], marca=b, f=s * .5, q=q, o=0, sito=bool(w or so), k=kk))
V = [v for v in V if QUADRO.buffer(-15).contains(Point(*v['x'])) and not (v['g'] == 'centrocomm' and re.search('piazza', v['n'], re.I)) and not (v['g'] == 'benzinaio' and not v['o'])]
U = []
for v in sorted(V, key=lambda v: -v['o']):
    if not any(math.dist(u['x'], v['x']) < (45 if v['o'] else 250) and (u['k'] == v['k'] or not v['o'] and SequenceMatcher(None, u['k'], v['k']).ratio() > .75) for u in U): U.append(v)
V = U
# l'indirizzo deve stare d'accordo con il punto: se la via dichiarata esiste ed è lontana, il punto è sbagliato (solo voci non censite in OSM)
import gzip
C = json.loads(gzip.open('../../public/data/viterbo-carta.bin').read()); VIE = {}; corta = lambda s: ' '.join(norma(s).split()[1:]).replace('s ', 'san ')
for r in C['strade']:
    if r[0]: VIE.setdefault(corta(r[0]), []).append(np.cumsum(np.array(r[12]).reshape(-1, 2), 0) / C['s'])
lungi = lambda v: v['via'] and corta(v['via']) in VIE and min(np.hypot(*(p - v['x']).T).min() for p in VIE[corta(v['via'])]) > 140
V = [v for v in V if v['o'] or not lungi(v)]; doppi = {(v['k'], corta(v['via'])) for v in V if v['o'] and v['via']}
V = [v for v in V if v['o'] or not v['via'] or (v['k'], corta(v['via'])) not in doppi]
fissa = lambda v: any(norma(v['n']) == f or f in norma(v['n']) and len(f) > 5 for f in FISSE)
for v in V: v['fissa'] = fissa(v); v['c'] = bool(INT.contains(Point(*v['x']))); v['p'] = G[v['g']][0] * (.6 + .4 * v['q']) + v['f'] * .45 + .35 * v['sito'] + .5 * v['o'] + .3 * bool(v['marca']) + 9 * v['fissa']
def scegli(L, n, tetto):
    o, c = [], {}
    for v in sorted(L, key=lambda v: -v['p']):
        if len(o) < n and (c.get(v['g'], 0) < tetto.get(v['g'], n * .09) or v['fissa']): o.append(v); c[v['g']] = c.get(v['g'], 0) + 1
    return o, c
A, ca = scegli([v for v in V if v['c']], 100, {'ristorante': 26, 'bar': 18, 'pizzeria': 10}); B, cb = scegli([v for v in V if not v['c']], 100, {'supermercato': 18, 'benzinaio': 18, 'ristorante': 12, 'bar': 14, 'casa': 9})
print(len(V), 'candidate;', len(A), ca, '\n', len(B), cb); print('non trovate:', [f for f in FISSE if not any(f in norma(v['n']) for v in V)])
scelte = {id(v) for v in A + B}; O = []
for v in sorted(A + B, key=lambda v: -v['p']) + [v for v in V if v['o'] and id(v) not in scelte]:      # le altre censite in OSM restano, dopo le 200
    r = dict(n=v['n'], g=v['g'], x=round(v['x'][0], 1), z=round(v['x'][1], 1), c=int(v['c']), t=int(id(v) in scelte), f=v['o'])
    if v['via']: r['v'] = v['via']
    if v['num']: r['i'] = v['num']
    if v['marca']: r['m'] = 1
    O.append(r)
json.dump(O, open(f'{D}/viterbo-attivita.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(len(O), 'scritte')
for nome, L in (('CENTRO', A), ('FUORI', B)): print(nome, '; '.join(f"{v['n']} [{v['g'][:4]}]" for v in L))
