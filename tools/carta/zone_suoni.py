"""Luoghi che si sentono: chiese (campane), parchi giochi e scuole (bambini). Posizioni di OpenStreetMap. uso: zone_suoni.py ../../public/data/viterbo-luoghisuono.json"""
import sys, json
from base import *
O = {'chiese': [], 'giochi': [], 'scuole': []}
for e in osm():
    T = e.get('tags') or {}; k = 'chiese' if T.get('amenity') == 'place_of_worship' and T.get('religion', 'christian') == 'christian' else 'giochi' if T.get('leisure') == 'playground' else 'scuole' if T.get('amenity') in ('school', 'kindergarten') else None
    if not k: continue
    p = [pj(g) for g in e['geometry']] if e.get('geometry') else [pj(e)] if 'lat' in e else [pj(e['center'])] if e.get('center') else []
    if p:
        x, z = (round(sum(q[i] for q in p) / len(p)) for i in (0, 1))
        if AREA[0] < x < AREA[2] and AREA[1] < z < AREA[3]: O[k].append([x, z])
json.dump(O, open(sys.argv[1], 'w'), separators=(',', ':')); print({k: len(v) for k, v in O.items()})
