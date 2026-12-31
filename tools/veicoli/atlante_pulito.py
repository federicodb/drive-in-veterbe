"""Pulisce l'atlante di public/assets/models/parco.glb: toglie nomi e marchi rimasti dipinti sul fuoristrada, gli ridà la vernice piena sulle porte e leva ruggine e terra dall'utilitaria.
Tocca solo l'immagine: le maglie compresse restano identiche. uso: python tools/veicoli/atlante_pulito.py <parco.glb> <uscita.glb>  (una volta sola)"""
import sys, io, json, struct, numpy as np
from PIL import Image
from scipy import ndimage as nd
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:]); bv = J['bufferViews'][J['images'][0]['bufferView']]; o = bv.get('byteOffset', 0)
A = np.array(Image.open(io.BytesIO(bytes(B[o:o + bv['byteLength']]))).convert('RGBA')); k = 690 / 1840
# --- fuoristrada: riquadro in alto a sinistra; caselle lette su un ingrandimento di 2,667 volte
q = lambda x0, y0, x1, y1: (slice(int(y0 * k), int(y1 * k) + 1), slice(int(x0 * k), int(x1 * k) + 1))
for r in [(105, 280, 140, 342), (362, 924, 440, 948), (1190, 850, 1268, 876), (1602, 854, 1672, 874), (1390, 954, 1474, 986), (395, 1312, 505, 1334), (624, 1370, 732, 1394)]:      # scritte sulla lamiera: si ricoprono col colore attorno
    s = q(*r); h, w = A[s].shape[:2]; t = np.linspace(0, 1, h)[:, None, None]; su, giu = A[s][0:1].astype(float), A[s][-1:].astype(float); A[s] = (np.maximum(su, np.median(su, 1, keepdims=True)) * (1 - t) + np.maximum(giu, np.median(giu, 1, keepdims=True)) * t).astype(np.uint8)
A[q(1385, 912, 1482, 950)] = A[q(1372, 912, 1373, 913)][0, 0]                    # portatarga
A[q(0, 1700, 400, 1812)] = (0, 0, 0, A[q(0, 1700, 400, 1812)][0, 0, 3])          # stemmini e crediti
T = A[:681, :679]; c = T[..., :3].astype(float) / 255; mn, mx = c.min(2), c.max(2); piena = np.clip((mn - .34) / .08, 0, 1) * (mx - mn < .12); via = np.zeros(mn.shape, bool)
for r in [(110, 830, 690, 925), (60, 170, 135, 450), (745, 625, 1700, 665), (760, 925, 1065, 1175), (0, 1180, 1840, 1255), (740, 1745, 1700, 1812), (0, 675, 770, 780)]: via[q(*r)] = 1      # calandra, fari, mancorrenti, ruota: restano com'erano
T[..., 3] = np.where(via, T[..., 3], np.maximum(T[..., 3], 30 + 225 * piena))
# --- utilitaria: il marrone è terra e ruggine
U = A[681:1362, :679]; c = U[..., :3].astype(float) / 255; L = c.mean(2); m = nd.gaussian_filter(((c[..., 0] - c[..., 2]) > .035).astype(float), 1.2); chiaro = nd.maximum_filter(L, 9); lam = nd.median_filter(L, 17) > .30; largo = nd.maximum_filter(L, 15)
mac = lam & (L < .55) & (largo > .75) & (nd.gaussian_filter(((c[..., 0] - c[..., 2]) > .025).astype(float), 6) > .12); m = np.maximum(m, nd.gaussian_filter(mac.astype(float), .8) * 1.6)      # schizzi scuri attorno alla ruggine
g = np.where(lam, np.maximum(L, np.minimum(.94, np.maximum(chiaro + .12, largo - .06))), L * .55); m = np.clip(m * 1.6, 0, 1); U[..., :3] = (255 * (c * (1 - m[..., None]) + g[..., None] * m[..., None])).astype(np.uint8); U[..., 3] = np.maximum(U[..., 3], 255 * m * lam)
w = io.BytesIO(); Image.fromarray(A).save(w, 'WEBP', quality=88, alpha_quality=92, method=6, exact=True); w = w.getvalue(); vecchio = bv['byteLength']; bv['byteLength'] = len(w)
# il nuovo prende il posto del vecchio; chi viene dopo scala di conseguenza
d = len(w) + (-len(w) % 4) - (vecchio + (-vecchio % 4)); B[o:o + vecchio + (-vecchio % 4)] = w + b'\0' * (-len(w) % 4)
for v in J['bufferViews']:
    e = v.get('extensions', {}).get('EXT_meshopt_compression', v)
    if v is not bv and e.get('buffer', 0) == 0 and e.get('byteOffset', 0) > o: e['byteOffset'] += d
J['buffers'][0]['byteLength'] = len(B); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); Image.fromarray(np.concatenate([A[:1362, :679, :3], np.repeat(A[:1362, :679, 3:], 3, 2)], 1)).save('tools/out/atl/dopo.jpg')
