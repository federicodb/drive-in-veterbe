"""Mette ogni attività al suo numero civico ufficiale (Overture Addresses, dall'archivio nazionale dei numeri civici) oppure la esclude. Niente posizioni approssimate.
p=2: civico trovato · p=1: punto OSM senza civico (si accetta solo a pochi metri da una facciata) · le altre si scartano e si elencano.
uso: python collocate.py cartella   (legge viterbo-attivita.json, civici_ov.json, civici_osm.json; scrive attivita-certe.json)"""
import json, sys, re, math, unicodedata, collections; from difflib import SequenceMatcher
D = sys.argv[1]; LA, LO = 42.41770588479495, 12.10694867873817; CL = math.cos(math.radians(LA)) * 111320
xz = lambda la, lo: ((lo - LO) * CL, -(la - LA) * 110574)
def via(s):
    s = unicodedata.normalize('NFD', (s or '').lower().replace("'", ' ').replace('.', ' ')).encode('ascii', 'ignore').decode(); s = re.sub(r'\b(s|santo|santa|sant)\b', 'san', s); s = re.sub(r'[^a-z0-9 ]', ' ', s)
    s = re.sub(r'\b(via|viale|v le|piazza|p zza|piazzale|strada|largo|corso|vicolo|provinciale|statale|del|della|dello|dei|degli|delle|di|d|la|il|lo|l)\b', ' ', s); return ' '.join(s.split())
tipo = lambda s: 'p' if re.match(r'\s*(piazz|p\.zza|largo)', (s or '').lower()) else 'v'
num = lambda s: (re.match(r'\d+', str(s or '')) or [None])[0]
C = collections.defaultdict(lambda: collections.defaultdict(list))
for s, n, lo, la, _ in json.load(open(f'{D}/civici_ov.json')): C[via(s)][num(n)].append((*xz(la, lo), str(n).lower(), tipo(s)))
for e in json.load(open(f'{D}/civici_osm.json'))['elements']:
    t = e['tags']; c = e.get('center', e)
    if t.get('addr:street'): C[via(t['addr:street'])][num(t['addr:housenumber'])].append((*xz(c['lat'], c['lon']), t['addr:housenumber'].lower(), tipo(t['addr:street'])))
nomi = list(C); fuori, conflitti, O, st = [], [], [], collections.Counter()
def cerca(a):
    v, n = via(a.get('v')), num(a.get('i'))
    if not v or not n: return None
    if v not in C:
        m = [k for k in nomi if k and (set(k.split()) >= set(v.split()) or set(v.split()) >= set(k.split()) and len(k) > 4)] or [k for k in nomi if SequenceMatcher(None, k, v).ratio() > .86]
        if not m: return None
        v = max(m, key=lambda k: (n in C[k], SequenceMatcher(None, k, v).ratio()))
    L = C[v].get(n)
    if not L: return None
    e = str(a['i']).lower().replace(' ', ''); T = [q for q in L if q[3] == tipo(a['v'])] or L; E = [q for q in T if q[2].replace(' ', '') == e] or T
    return min(E, key=lambda q: math.dist(q[:2], (a['x'], a['z'])))
DEBOLI = {(n or '').lower() for n, k, q, *r in json.load(open(f'{D}/overture.json')) if q < .62}
for a in json.load(open(f'{D}/viterbo-attivita.json')):
    if not a['f'] and a['n'].lower() in DEBOLI: fuori.append(a['n'] + ' (una sola fonte incerta)'); st['escluse'] += 1; continue
    q = cerca(a); d = q and math.dist(q[:2], (a['x'], a['z']))
    if q and (d < 60 or not a['f']):
        if d > 25: conflitti.append((a['n'], a['v'], a['i'], round(d)))
        # se il punto OSM è già accanto al civico vale OSM (sta sull'ingresso), altrimenti il civico
        if not (a['f'] and d < 12): a['x'], a['z'] = round(q[0], 1), round(q[1], 1)
        a['p'] = 2; st['civico'] += 1
    elif a['f']:
        if q: conflitti.append((a['n'], a['v'], a['i'], round(d), 'tengo OSM'))
        a['p'] = 1; st['OSM'] += 1
    else: fuori.append(f"{a['n']} ({a.get('v')} {a.get('i')})"); st['escluse'] += 1; continue
    O.append(a)
json.dump(O, open(f'{D}/attivita-certe.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(dict(st)); print('punto e civico discordi:', *conflitti, sep='\n '); print('ESCLUSE:', '; '.join(fuori))
for a in O:
    if re.search('shock|settanta|bar 77|lucio|cioffi|formaggeria|magna|labirinto|schenard', a['n'], re.I): print(a)
