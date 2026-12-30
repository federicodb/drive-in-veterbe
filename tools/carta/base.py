"""Letture comuni: carta topografica regionale (DBGT 1:5000, 2014), DTM 5 m, OpenStreetMap -> coordinate di gioco (x est, z sud, metri).
Ordine: terreno.py, carta.py, raddrizza.py, liscia.py, uscite.py, testate.py, poi `node tools/percorsi_cuoci.mjs`. Controlli: salti.py, gobbe.py; in gioco tools/percorsi.mjs e tools/aperte.mjs."""
import json, math, os, warnings
import numpy as np, shapefile, shapely
from pyproj import Transformer
from shapely.geometry import *
from shapely.ops import unary_union
from shapely import make_valid, STRtree
warnings.simplefilter('ignore')
FONTI = os.environ.get('FONTI') or os.path.join(os.path.dirname(__file__), '../../assets-src/carta')
USCITA = os.environ.get('USCITA') or os.path.join(os.path.dirname(__file__), '../../public/data')
LA, LO = 42.41770588479495, 12.10694867873817          # origine fissa del gioco
KX = 111320 * math.cos(math.radians(LA))
OSM_DX, OSM_DZ = -.6, -.1                              # scarto medio misurato OSM -> carta regionale (sovrapposizione degli edifici)
AREA = tuple(map(float, os.environ['AREA'].split(','))) if os.environ.get('AREA') else (-1700., -1900., 1600., 1600.)                  # x0 z0 x1 z1: zona giocabile, tutta la città con la stessa carta (fino al 28/12/2026 solo il centro: -1040, -980, 820, 980)
QUADRO = box(*AREA)
_T = Transformer.from_crs(25833, 4326, always_xy=True)
_BB = [259800, 4698100, 264000, 4702600]
if os.environ.get('AREA'):
    _I = Transformer.from_crs(4326, 25833, always_xy=True); _q = [_I.transform(LO + x / KX, LA - z / 111132) for x in (AREA[0], AREA[2]) for z in (AREA[1], AREA[3])]; _BB = [min(p[0] for p in _q) - 300, min(p[1] for p in _q) - 300, max(p[0] for p in _q) + 300, max(p[1] for p in _q) + 300]

def proj(p):
    p = np.asarray(p, float); lon, lat = _T.transform(p[:, 0], p[:, 1])
    return np.c_[(np.array(lon) - LO) * KX, -(np.array(lat) - LA) * 111132]

def strato(n):
    """(attributi, anelli con quota) per ogni oggetto dello strato"""
    for s in shapefile.Reader(f'{FONTI}/s345/{n}.shp').iterShapeRecords(bbox=_BB):
        sh = s.shape
        if not sh.points: continue
        xy = proj([q[:2] for q in sh.points]); z = np.array(getattr(sh, 'z', np.zeros(len(xy)))); pr = list(sh.parts) + [len(xy)] if len(getattr(sh, 'parts', [])) else [0, len(xy)]
        yield s.record.as_dict(), [np.c_[xy[a:b], z[a:b]] for a, b in zip(pr, pr[1:])]

def solo_poli(g):
    return [p for q in getattr(g, 'geoms', [g]) for p in getattr(q, 'geoms', [q]) if p.geom_type == 'Polygon' and p.area > .05]

def poli(R):
    ext, holes = [], []
    for r in R:
        if len(r) < 4: continue
        x, y = r[:, 0], r[:, 1]; (ext if (x[:-1] * y[1:] - x[1:] * y[:-1]).sum() > 0 else holes).append(make_valid(Polygon(r[:, :2])))
    u = unary_union(ext) if ext else Polygon()
    if holes: u = u.difference(unary_union(holes))
    return unary_union(solo_poli(u)) if not u.is_empty else u

class Loc:                                     # poligono grande tagliato a riquadri: le intersezioni locali costano poco
    def __init__(s, g, L=60.):
        s.L = L; s.t = []; a, b, c, d = g.bounds
        def taglia(g, i0, j0, i1, j1):         # si dimezza via via: ogni taglio lavora su un pezzo sempre più piccolo, non sull'intera città
            g = shapely.intersection(g, box(i0 * L, j0 * L, i1 * L, j1 * L))
            if g.is_empty: return
            if i1 - i0 == 1 == j1 - j0: s.t.append(g)
            elif i1 - i0 >= j1 - j0: m = (i0 + i1) // 2; taglia(g, i0, j0, m, j1); taglia(g, m, j0, i1, j1)
            else: m = (j0 + j1) // 2; taglia(g, i0, j0, i1, m); taglia(g, i0, m, i1, j1)
        taglia(g, int(a // L), int(b // L), int(c // L) + 1, int(d // L) + 1); s.T = STRtree(s.t)
    def a(s, g):
        k = [s.t[i].intersection(g) for i in s.T.query(g)]; k = [x for x in k if not x.is_empty]; return unary_union(k) if k else Polygon()

class Parti:                                   # pezzi di un'unione, per vicinanza: togliere o intersecare solo quelli che toccano davvero la forma
    def __init__(s, g): s.t = [p for p in getattr(g, 'geoms', [g]) if not p.is_empty]; s.T = STRtree(s.t)
    def a(s, g): k = [s.t[i] for i in s.T.query(g)]; return unary_union(k) if k else Polygon()

def osm():
    E = {}
    for f in [f for f in ('v3.json', 'v4.json', 'v.json', 'v2.json') if os.path.exists(f'{FONTI}/osm/{f}')]:               # v3 e v4: la periferia; dove si sovrappongono valgono i dati già verificati del centro
        for e in json.load(open(f'{FONTI}/osm/{f}'))['elements']: E[(e['type'], e['id'])] = e
    return list(E.values())

def pj(p): return ((p['lon'] - LO) * KX + OSM_DX, -(p['lat'] - LA) * 111132 + OSM_DZ)

def anelli_rel(e):
    from shapely.ops import polygonize
    L = lambda role: unary_union(list(polygonize(unary_union([LineString([pj(q) for q in m['geometry']]) for m in e['members'] if m['type'] == 'way' and (m.get('role') or 'outer') == role and len(m.get('geometry', [])) > 1] or [LineString()]))))
    return L('outer').difference(L('inner'))

def forma(e):
    if e['type'] == 'relation': return anelli_rel(e)
    g = [pj(p) for p in e['geometry']]
    return make_valid(Polygon(g)) if len(g) > 3 else Polygon()

def cinta(E):
    """interno delle mura"""
    w = unary_union([LineString([pj(p) for p in e['geometry']]) for e in E if e['type'] == 'way' and (e.get('tags') or {}).get('barrier') == 'city_wall'])
    b = w.buffer(70)
    if not solo_poli(b): return w, Polygon()                # frazioni senza cinta
    return w, max((Polygon(p.exterior) for p in solo_poli(b)), key=lambda p: p.area).buffer(-70)
