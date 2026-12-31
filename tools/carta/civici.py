"""Numeri civici per la ricerca della meta: OpenStreetMap (precedenza) e Overture Maps «addresses», già in cache. Nessun civico inventato: chi manca, manca.
   uso: civici.py ~/.cache/viterbo-lavoro/attivita public/data/viterbo-civici.json"""
import sys, json, re
D, fuori = sys.argv[1:3]; PIC = {'del', 'della', 'dei', 'degli', 'delle', 'di', 'da', 'dal', 'e', 'al', 'alla', 'a', 'in', 'lo', 'la', 'il'}; V = {}
XZ = lambda lat, lon: ((lon - 12.10694867873817) * 82188, -(lat - 42.41770588479495) * 111133)
def nome(s):
    s = re.sub(r'\s+', ' ', s).strip(); w = s.split(' '); s = ' '.join(p.lower() if i and p.lower() in PIC else p if re.fullmatch(r'[IVXL]+', p) else p.capitalize() for i, p in enumerate(w)) if s.isupper() else s
    return re.sub(r"(['’])(\w)", lambda m: "'" + m[2].upper(), s)
def metti(via, num, lat, lon):
    num = str(num).upper().replace(' ', ''); 
    if not via or not re.match(r'\d', num) or num == '0' or len(num) > 7: return
    k = nome(via); ch = k.lower(); V.setdefault(ch, [k, {}])[1].setdefault(num, [round(v, 1) for v in XZ(lat, lon)])
for e in json.load(open(D + '/civici_osm.json'))['elements']:
    t = e.get('tags', {}); c = e.get('center', e)
    if 'lat' in c: metti(t.get('addr:street'), t.get('addr:housenumber', '').split(';')[0].split(',')[0], c['lat'], c['lon'])
for via, num, lon, lat, _ in json.load(open(D + '/civici_ov.json')): metti(via, num or '', lat, lon)
ord_ = lambda n: (int(re.match(r'\d+', n)[0]), n)
R = [[k, *[v for n in sorted(q, key=ord_) for v in (n, *q[n])]] for k, q in sorted(V.values())]; json.dump(R, open(fuori, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(R), 'vie', sum(len(q) for _, q in V.values()), 'civici')
