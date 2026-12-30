# Monti e colline veri attorno a Viterbo. uso: orizzonte.py <cartella con i GeoTIFF> <uscita.bin>
# Quote: Copernicus DEM GLO-30 (© DLR 2010-2014, © Airbus 2014-2018, fornito da ESA nel programma Copernicus). Copertura del suolo: ESA WorldCover 2021 v200, CC BY 4.0.
# Uscita: fino a 17 km una rete polare con le quote vere (si gira attorno e le cime si spostano come dal vero); oltre, tre crinali per distanza come angoli sull'orizzonte, con curvatura terrestre e rifrazione.
import sys, struct, numpy as np, tifffile
from scipy.ndimage import map_coordinates
D, OUT = sys.argv[1:3]; LA, LO, KX, KZ = 42.41770588479495, 12.10694867873817, 82190., 111070.; Q0 = float(sys.argv[3]) if len(sys.argv) > 3 else 333.; RT = 6371000 / (1 - .13)
T = {}
def dem(la, lo):
    o = np.zeros(la.shape, np.float32); fa = np.floor(la).astype(int); fo = np.floor(lo).astype(int)
    for a, b in {*zip(fa.ravel(), fo.ravel())}:
        k = (a, b)
        if k not in T:
            try: T[k] = tifffile.imread(f'{D}/N{a}_00_E{b:03d}.tif')
            except FileNotFoundError: T[k] = None
        if T[k] is None: continue
        m = (fa == a) & (fo == b); n = T[k].shape; o[m] = map_coordinates(T[k], [(a + 1 - la[m]) * n[0], (lo[m] - b) * n[1]], order=1, mode='nearest')
    return o
def cop(la, lo):                                    # classe di suolo, dalla copia a 40 m
    o = np.zeros(la.shape, np.uint8)
    for b in (9, 12):
        w = tifffile.imread(f'{D}/wc_N42E{b:03d}.tif', key=2); m = (lo >= b) & (lo < b + 3) & (la >= 42); o[m] = w[np.clip(((45 - la[m]) * 3000).astype(int), 0, 8999), np.clip(((lo[m] - b) * 3000).astype(int), 0, 8999)]
    return o
geo = lambda x, z: (LA - z / KZ, LO + x / KX * np.cos(np.radians(LA)) / np.cos(np.radians(LA - z / KZ)))
NA, NR = 720, 52; r = 1150 * (17000 / 1150) ** (np.arange(NR) / (NR - 1)); a = np.arange(NA) / NA * 2 * np.pi; R, A = np.meshgrid(r, a, indexing='ij'); X, Z = R * np.sin(A), -R * np.cos(A); la, lo = geo(X, Z)
# ogni nodo prende la media di un intorno grande quanto la maglia, con un occhio alla cima: il crinale non si abbassa
S = [dem(*geo((R * f) * np.sin(A + g), -(R * f) * np.cos(A + g))) for f in (.985, 1, 1.015) for g in (-.003, 0, .003)]; q = .5 * np.mean(S, 0) + .5 * np.max(S, 0); q[R < 2600] = np.mean(S, 0)[R < 2600]
y = q - Q0 - R ** 2 / (2 * RT); c = cop(la, lo)
FA = 1440; b = np.arange(FA) / FA * 2 * np.pi; FASCE = [(17000, 28000), (28000, 46000), (46000, 110000)]; F = []
for d0, d1 in FASCE:
    d = np.arange(d0, d1, 90.); DD, BB = np.meshgrid(d, b, indexing='ij'); la, lo = geo(DD * np.sin(BB), -DD * np.cos(BB)); h = dem(la, lo); an = (h - (Q0 + 20) - DD ** 2 / (2 * RT)) / DD; i = an.argmax(0); F.append((an.max(0), d[i], h[i, np.arange(FA)]))
with open(OUT, 'wb') as f:
    f.write(struct.pack('<4sHHHH', b'ORZ1', NA, NR, FA, len(FASCE))); f.write(r.astype('<f4').tobytes()); f.write(np.round(y * 10).clip(-32768, 32767).astype('<i2').tobytes())
    for an, d, h in F: f.write(np.round(an * 1e5).clip(-32768, 32767).astype('<i2').tobytes()); f.write((d / 10).astype('<u2').tobytes()); f.write(h.clip(0, 4000).astype('<u2').tobytes())
    f.write(c.astype('u1').tobytes())
print('nodi', NA * NR, 'classi', dict(zip(*[v.tolist() for v in np.unique(c, return_counts=True)])))
for n, la1, lo1 in (('Palanzana', 42.4085, 12.1440), ('Monte Cimino', 42.4083, 12.2020), ('Monte Fogliano', 42.3240, 12.1520), ('Monte Venere', 42.3470, 12.1830), ('Montefiascone', 42.5380, 12.0300), ('Soratte', 42.2440, 12.5030), ('Amiata', 42.8880, 11.6250), ('Terminillo', 42.4740, 12.9970)):
    g = np.linspace(-.022, .022, 160); La, Lo = np.meshgrid(la1 + g, lo1 + g, indexing='ij'); h = dem(La, Lo); k = np.unravel_index(h.argmax(), h.shape); la2, lo2 = La[k], Lo[k]; x, z = (lo2 - LO) * 111320 * np.cos(np.radians(la2)), (LA - la2) * KZ; d = np.hypot(x, z)
    el = (h.max() - Q0 - 5 - d * d / (2 * RT)) / d; az = np.degrees(np.arctan2(x, -z)) % 360; print(f'{n:15s} cima {h.max():6.0f} m a {d / 1000:5.1f} km, azimut {az:5.1f}°, {np.degrees(el):4.2f}° sopra il piano; crinale disegnato', end=' ')
    if d < 17000: j = int(round(az * 2)) % NA; col = [(y[:, (j + s) % NA] - 5) / r for s in range(-3, 4)]; m = max(col, key=lambda v: v.max()); print(f'{np.degrees(m.max()):.2f}° a {r[m.argmax()] / 1000:.1f} km')
    else: j = int(round(az * 4)) % FA; m = max((max(F[q][0][(j + s) % FA] for s in range(-3, 4)), q) for q in range(3)); print(f'{np.degrees(m[0]):.2f}° fascia {m[1]}')
