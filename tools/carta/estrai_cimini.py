#!/usr/bin/env python3
"""Estrae da OpenStreetMap (Overpass API) + DEM reale Copernicus N42_00_E012.tif i dati reali per:
1) Strada Sammartinese + borgo di San Martino al Cimino (Abbazia, Palazzo Doria Pamphilj, Porta Viterbese, case a schiera)
2) Strada Cimina (SP 1) + variante verso Soriano nel Cimino (tornanti, Faggeta del Monte Cimino, Soriano + Castello Orsini)
Scrive public/data/cimini.json (leggero, ~150-350 KB) pronto per src/cimini.js."""
import json, math, os, sys, urllib.request, urllib.parse
import numpy as np
from PIL import Image

LA = 42.41770588479495
LO = 12.10694867873817
DX = -0.6
DZ = -0.1
KX = 111320.0 * math.cos(math.radians(LA))
BASE = 333.229

def proj(lat, lon):
    return (round((lon - LO) * KX + DX, 1), round((LA - lat) * 111132.0 + DZ, 1))

# Carica DEM reale N42_00_E012.tif (1°x1°, lat 42..43, lon 12..13)
TIF = os.path.expanduser('~/.cache/viterbo-lavoro/orizzonte/N42_00_E012.tif')
Image.MAX_IMAGE_PIXELS = None
dem_im = Image.open(TIF)
dem = np.array(dem_im, dtype=np.float32)
H_DEM, W_DEM = dem.shape
print(f'DEM {TIF}: shape={dem.shape}, min={dem.min():.1f}, max={dem.max():.1f}')

def elev(lat, lon):
    # N42_00_E012 copre lat [42.0, 43.0] dall'alto (43.0 -> row 0) e lon [12.0, 13.0] da sinistra (12.0 -> col 0)
    u = max(0.0, min(W_DEM - 1.001, (lon - 12.0) * (W_DEM - 1)))
    v = max(0.0, min(H_DEM - 1.001, (43.0 - lat) * (H_DEM - 1)))
    i, j = int(u), int(v); fx, fy = u - i, v - j
    h = ((dem[j, i] * (1 - fx) + dem[j, i + 1] * fx) * (1 - fy) +
         (dem[j + 1, i] * (1 - fx) + dem[j + 1, i + 1] * fx) * fy)
    return round(float(h) - BASE, 2)

def overpass(q):
    url = 'https://overpass-api.de/api/interpreter'
    data = urllib.parse.urlencode({'data': q}).encode()
    req = urllib.request.Request(url, data=data, headers={'User-Agent': 'DriveInVeterbe-Cimini/1.0'})
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.loads(r.read().decode())

# 1) Strade principali: Sammartinese, Strada Cimina (SP1 / SR2 / SP25 / SP62), San Martino al Cimino, Soriano nel Cimino
q_strade = """
[out:json][timeout:35];
(
  way["highway"~"primary|secondary|tertiary|unclassified|residential"]["name"~"Cimina|Sammartinese|San Martino|Soriano|Cadorna|Doria|Pamphilj|Papacqua|Vittorio Emanuele",i](42.355,12.100,42.430,12.248);
  way["highway"~"primary|secondary|tertiary"](42.362,12.110,42.426,12.245);
);
out body geom;
"""
print('Interrogo Overpass per strade Cimini...')
res_s = overpass(q_strade)
strade = []
for e in res_s.get('elements', []):
    if e.get('type') != 'way' or not e.get('geometry'): continue
    tags = e.get('tags', {})
    pts = []
    for g in e['geometry']:
        x, z = proj(g['lat'], g['lon'])
        y = elev(g['lat'], g['lon'])
        pts.append([x, y, z])
    if len(pts) < 2: continue
    strade.append({
        'n': tags.get('name', ''),
        'ref': tags.get('ref', ''),
        'h': tags.get('highway', ''),
        'p': pts
    })
print('Strade estratte:', len(strade))

# 2) Edifici nei due borghi storici: San Martino al Cimino + Soriano nel Cimino
q_ed = """
[out:json][timeout:35];
(
  way["building"](42.365,12.120,42.375,12.133);
  way["building"](42.414,12.226,42.424,12.242);
);
out body geom;
"""
print('Interrogo Overpass per edifici San Martino + Soriano...')
res_e = overpass(q_ed)
edifici = []
for e in res_e.get('elements', []):
    if e.get('type') != 'way' or not e.get('geometry'): continue
    tags = e.get('tags', {})
    g = e['geometry']
    if len(g) < 3: continue
    cx = sum(p['lon'] for p in g) / len(g)
    cz = sum(p['lat'] for p in g) / len(g)
    x0, z0 = proj(cz, cx)
    y0 = elev(cz, cx)
    pts = [list(proj(p['lat'], p['lon'])) for p in g[:-1]]
    xs = [p[0] for p in pts]; zs = [p[1] for p in pts]
    w = max(4.0, max(xs) - min(xs)); d = max(4.0, max(zs) - min(zs))
    if w > 85 or d > 85: continue
    lv = tags.get('building:levels')
    h = float(tags['height'].split()[0]) if 'height' in tags and tags['height'].split()[0].replace('.','',1).isdigit() else (float(lv) * 3.1 + 1.5 if lv and lv.isdigit() else 8.5)
    edifici.append({
        'x': x0, 'y': y0, 'z': z0,
        'w': round(w, 1), 'd': round(d, 1), 'h': round(min(26.0, max(4.5, h)), 1),
        'b': 'sm' if cz < 42.39 else 'so',
        'n': tags.get('name', ''),
        't': tags.get('building', 'yes')
    })
print('Edifici estratti (San Martino + Soriano):', len(edifici))

out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/data/cimini.json')
json.dump({'strade': strade, 'edifici': edifici}, open(out_path, 'w'), separators=(',', ':'))
print('Salvato', out_path, os.path.getsize(out_path) // 1024, 'KB')
