"""Allunga l'elenco delle attività: solo voci il cui indirizzo dichiarato esiste fra i numeri civici ufficiali E il cui punto cade accanto a quel civico (due prove indipendenti).
Aggiunge anche le voci indicate a mano con indirizzo pubblicato (A_MANO). Si lancia dopo collocate.py; rilanciabile: riconosce ciò che ha già aggiunto.
uso: python altre_attivita.py cartella_attivita viterbo-attivita.json [scrivi]"""
import json, sys, re, math, collections, pickle
from difflib import SequenceMatcher
src = open(__file__.replace('altre_attivita', 'collocate')).read().split('DEBOLI =')[0]
exec(src)                                            # C (civici), cerca(), xz(), via(), num()
from base import FONTI, shapely; from shapely.geometry import Point
INT = pickle.load(open(f'{FONTI}/pianta.pkl', 'rb'))['INT']; F = sys.argv[2]
G = {'supermercato': 'supermarket', 'formaggi': 'cheese_shop', 'gastronomia': 'delicatessen gourmet_food wine_bar', 'bar': 'bar cafe coffee_shop cocktail_bar', 'pub': 'pub gastropub beer_bar', 'ristorante': 'restaurant italian_restaurant mediterranean_restaurant seafood_restaurant steakhouse sushi_restaurant japanese_restaurant chinese_restaurant asian_restaurant',
 'pizzeria': 'pizza_restaurant fast_food_restaurant burger_restaurant sandwich_shop', 'gelateria': 'ice_cream_shop gelato', 'forno': 'bakery pastry_shop patisserie', 'macelleria': 'butcher_shop', 'pescheria': 'fishmonger seafood_market', 'fruttivendolo': 'fruits_and_vegetables', 'alimentari': 'convenience_store specialty_grocery_store grocery_store', 'farmacia': 'pharmacy', 'tabacchi': 'tobacco_shop', 'libreria': 'bookstore',
 'moda': 'clothing_store shoe_store jewelry_store womens_clothing_store mens_clothing_store childrens_clothing_store sporting_goods toy_store cosmetic_and_beauty_supplies beauty_supply_store', 'ottica': 'eyewear_and_optician eyewear_store', 'casa': 'furniture_store hardware_store electronics_store home_improvement_store building_supply_store mobile_phone_store', 'banca': 'bank_credit_union bank_or_credit_union post_office', 'fiori': 'florist flowers_and_gifts_store',
 'parrucchiere': 'hair_salon beauty_salon barber nail_salon', 'albergo': 'hotel', 'meccanico': 'automotive_repair tire_dealer_and_repair motorcycle_repair auto_body_shop', 'agenzia': 'real_estate_agent insurance_agency travel_service travel_services travel_agents'}
DI = {k: g for g, s in G.items() for k in s.split()}
# indicate da chi vive a Viterbo, con l'indirizzo pubblicato: L'Archetto (italia.it), Ghost Chili (ViterboToday 31-8-2025: dal corso alla zona del tribunale)
A_MANO = [dict(n="Trattoria L'Archetto", g='ristorante', v='Via San Cristoforo', i='1')]
CORREGGI = {'Ghost Chili Pizza': dict(n='Ghost Chili', g='pizzeria')}
norma = lambda s: ' '.join(re.sub(r'[^a-z0-9 ]', ' ', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()).split())
VUOTE = re.compile(r'\b(ristorante|bar|pizzeria|trattoria|osteria|viterbo|di|da|del|della|dei|il|la|lo|le|l|caffe|cafe|hotel|farmacia|the|e|parrucchieri?|salone|agenzia|immobiliare|officina|autofficina)\b')
chiave = lambda s: ' '.join(VUOTE.sub(' ', norma(s)).split()) or norma(s)
L = [a for a in json.load(open(F)) if not a.get('agg')]; prima = len(L); st = collections.Counter(); K = [(chiave(a['n']), a) for a in L]
for a in L:
    if a['n'] in CORREGGI: a.update(CORREGGI[a['n']])
def nuova(a): return not any(math.dist((a['x'], a['z']), (b['x'], b['z'])) < 260 and (k == q or min(len(k), len(q)) > 3 and (k in q or q in k) or SequenceMatcher(None, k, q).ratio() > .8) for q, b in K for k in [chiave(a['n'])]) and not any(b['g'] == a['g'] and via(b.get('v')) == via(a['v']) and num(b.get('i')) == num(a['i']) for b in L)
def metti(a): L.append(a); K.append((chiave(a['n']), a)); st[a['g']] += 1
for m in A_MANO:
    v = C[via(m['v'])].get(num(m['i'])); a = dict(m, x=round(v[0][0], 1), z=round(v[0][1], 1), c=1, t=1, f=1, p=2, agg=1)
    if nuova(a): metti(a); print(a)
no = collections.Counter()
for n, k, q, lon, lat, ind, marca, s, w, so, stato, ds in sorted(json.load(open(f'{D}/overture.json')), key=lambda e: -(e[2] + .1 * e[7])):
    g = DI.get(k); m = re.match(r'\s*(.+?),?\s+(\d+[/\w]*)\s*$', ind or '')
    if not g or not n or stato in ('permanently_closed', 'temporarily_closed'): continue
    if q < .7 or not m or re.search(r'\b(srl|s\.r\.l|snc|spa|sas)\b|^viterbo|\d{4,}|www\.|\.it\b', n, re.I) or '@' in ind or g == 'albergo' and re.search(r'b&b|b & b|bed|casa|residenza|holiday|suite|room|apartment|appartament|camere|relais|affitta', n, re.I) or g == 'agenzia' and not re.search(r'immob|tecnocasa|viagg|travel|tour|assicur|assi|unipol|generali|allianz|axa|gabetti|remax|re/max|toscano|cattolica|reale|zurich|sara|agenzia|casa|tempocasa|frimm', n, re.I) or len(n) > 34 or marca and k == 'gas_station': no['fonte debole o senza civico'] += 1; continue
    x, z = xz(lat, lon); a = dict(n=n.title() if n.isupper() and len(n) > 4 else n.strip(), g=g, x=x, z=z, v=m[1].title(), i=m[2]); c = cerca(a)
    if not c: no['civico inesistente'] += 1; continue
    if math.dist(c[:2], (x, z)) > 40: no['punto lontano dal civico'] += 1; continue
    a.update(x=round(c[0], 1), z=round(c[1], 1), c=int(INT.contains(Point(*c[:2]))), t=1, f=0, p=2, agg=1)
    if not nuova(a): no['già presente'] += 1; continue
    if sum(b['g'] == g and math.dist((b['x'], b['z']), (a['x'], a['z'])) < 6 for b in L) or sum(math.dist((b['x'], b['z']), (a['x'], a['z'])) < 2 for b in L) > 1: no['stesso portone'] += 1; continue
    if -1680 < a['x'] < 1580 and -1880 < a['z'] < 1580: metti(a)
    else: no['fuori dalla carta'] += 1
print(prima, '→', len(L), dict(st), '\nscartate:', dict(no)); print('; '.join(f"{a['n']} ({a['v']} {a['i']})" for a in L if a.get('agg'))[:3500])
if len(sys.argv) > 3: json.dump(L, open(F, 'w'), ensure_ascii=False, separators=(',', ':')); print('scritte')
