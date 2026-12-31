"""Ricerca di immagini delle frazioni su Wikimedia Commons: per vicinanza e per nome, solo licenze aperte. Scarica anteprime fuori dal repository e scrive l'elenco con autore, licenza e pagina.
Le foto servono da riferimento a occhio (forme, colori, proporzioni): nessun pixel entra nel gioco. uso: foto_frazioni.py [luogo ...]"""
import json, os, re, sys, time, urllib.parse, urllib.request
OUT = os.path.expanduser('~/.cache/viterbo-lavoro/foto-frazioni'); API = 'https://commons.wikimedia.org/w/api.php?'
LUOGHI = {  # punti (lat, lon, raggio m) e ricerche per nome
    'la-quercia': ([(42.4305, 12.1287, 600)], ['Santuario della Madonna della Quercia Viterbo', 'Santa Maria della Quercia Viterbo basilica', 'La Quercia Viterbo chiostro']),
    'bagnaia': ([(42.4266, 12.1545, 900)], ['Villa Lante Bagnaia', 'Bagnaia Viterbo', 'Bagnaia Viterbo castello torre', 'Bagnaia Viterbo piazza XX Settembre']),
    'santa-barbara': ([(42.4367, 12.1092, 900)], ['Santa Barbara Viterbo quartiere', 'chiesa Santa Barbara Viterbo']),
    'san-martino': ([(42.3679, 12.1276, 900)], ['Abbazia San Martino al Cimino', 'San Martino al Cimino', 'Palazzo Doria Pamphilj San Martino al Cimino', 'San Martino al Cimino porta']),
    'tobia': ([(42.36, 12.1001, 900)], ['Tobia Viterbo frazione']),
    'tre-croci': ([(42.3317, 12.0847, 1000)], ['Tre Croci Vetralla']),
}
LIBERE = re.compile(r'^(cc[- ]?0|cc[- ]by|public domain|pd|gfdl|attribution)', re.I)
def leggi(**p):
    for k in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(API + urllib.parse.urlencode(dict(p, format='json', maxlag=5)), headers={'User-Agent': 'open-photo-survey/1.0 (python-urllib)'}), timeout=30))
        except Exception as e: print('  riprovo', e); time.sleep(4 * (k + 1))
    return {}
INFO = dict(prop='imageinfo|coordinates', iiprop='url|extmetadata|size|mime', iiurlwidth=900, action='query')
testo = lambda m, k: re.sub('<[^>]+>', '', (m.get(k) or {}).get('value', '')).strip()[:160]
for nome in sys.argv[1:] or LUOGHI:
    geo, cerca = LUOGHI[nome]; T = {}; d = f'{OUT}/{nome}'; os.makedirs(d, exist_ok=True)
    for la, lo, r in geo: T |= leggi(**INFO, generator='geosearch', ggscoord=f'{la}|{lo}', ggsradius=r, ggslimit=60, ggsnamespace=6).get('query', {}).get('pages', {})
    for q in cerca: T |= leggi(**INFO, generator='search', gsrsearch=q, gsrnamespace=6, gsrlimit=30).get('query', {}).get('pages', {}); time.sleep(.5)
    E = []
    for i, p in sorted(T.items()):
        if not p.get('imageinfo'): continue
        q = p['imageinfo'][0]; m = q.get('extmetadata', {}); lic = testo(m, 'LicenseShortName')
        if not q['mime'].startswith('image/') or 'svg' in q['mime'] or not LIBERE.match(lic): continue
        c = (p.get('coordinates') or [{}])[0]; E.append(dict(id=i, titolo=p['title'][5:], autore=testo(m, 'Artist'), licenza=lic, pagina=q['descriptionurl'], data=testo(m, 'DateTimeOriginal'), descrizione=testo(m, 'ImageDescription'), lat=c.get('lat'), lon=c.get('lon'), anteprima=q['thumburl']))
    n = 0
    for e in E:
        f = f"{d}/{e['id']}.jpg"
        if not os.path.exists(f):
            try: open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(e['anteprima'], headers={'User-Agent': 'open-photo-survey/1.0 (python-urllib)'}), timeout=30).read()); time.sleep(.25)
            except Exception as x: print('  no', e['titolo'], x); time.sleep(2); continue
        n += 1
    json.dump(E, open(f'{d}/elenco.json', 'w'), ensure_ascii=False, indent=1); print(nome, 'foto', len(E), 'scaricate', n, flush=True)
