# Crea una scena Blender (.blend) calibrata 1:1 sullo scorcio selezionato, pronta per modellare edifici, arredi e segnaletica reale.
# Usa lo stesso sistema di coordinate di tools/blender/landmark.py: OX=185, OZ=330, B3=(x-OX, -(z-OZ), y).
# Uso: tools/blender/bl.sh -P tools/riferimenti/scena_blender.py -- <id_scatto> [uscita.blend]
import bpy, bmesh, gzip, json, math, os, struct, sys
from mathutils import Vector

OX, OZ = 185.0, 330.0
def B3(x, y, z):
    return Vector((x - OX, -(z - OZ), y))

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('Uso: bl.sh -P tools/riferimenti/scena_blender.py -- <id_scatto> [uscita.blend]')

SCATTO_ID = argv[0]
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
RIF_DIR = os.path.abspath(os.environ.get('RIFERIMENTI_DIR', os.path.expanduser('~/.cache/viterbo-lavoro/riferimenti')))
MANIFEST_PATH = os.path.join(RIF_DIR, 'manifest.json')
if not os.path.exists(MANIFEST_PATH):
    raise SystemExit(f'manifest.json non trovato in {RIF_DIR}')

manifest = json.load(open(MANIFEST_PATH, 'r', encoding='utf-8'))
sc = next((s for s in manifest['scorci'] if s['id'] == SCATTO_ID), None)
if not sc:
    raise SystemExit(f'Scorcio "{SCATTO_ID}" non trovato in {MANIFEST_PATH}')

OUT_BLEND = os.path.abspath(argv[1]) if len(argv) > 1 else os.path.join(RIF_DIR, 'blend', f'{SCATTO_ID}.blend')
os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)

# ---- Decodifica viterbo-terreno.bin (stessa formula di src/carta.js)
tb = gzip.decompress(open(os.path.join(ROOT, 'public/data/viterbo-terreno.bin'), 'rb').read())
hlen = struct.unpack_from('<I', tb, 0)[0]
tmeta = json.loads(tb[4:4 + hlen].decode('utf-8'))
base_elev = tmeta['base']
q_step = tmeta['q']
g0 = tmeta['griglie'][0]
nx, nz = g0['nx'], g0['nz']
off = 4 + hlen
deltas = struct.unpack_from(f'<{nx * nz}h', tb, off)
hgrid = [0.0] * (nx * nz)
r_acc = 0
for j in range(nz):
    r_acc += deltas[j * nx]
    v_acc = r_acc
    hgrid[j * nx] = v_acc * q_step
    for i in range(1, nx):
        v_acc += deltas[j * nx + i]
        hgrid[j * nx + i] = v_acc * q_step

def height_at(x, z):
    u = max(0.0, min(nx - 1.0001, (x - g0['x']) / g0['p']))
    v = max(0.0, min(nz - 1.0001, (z - g0['z']) / g0['p']))
    i, j = int(u), int(v)
    a, b = u - i, v - j
    k = j * nx + i
    if a + b <= 1.0:
        return hgrid[k] + (hgrid[k + 1] - hgrid[k]) * a + (hgrid[k + nx] - hgrid[k]) * b
    return hgrid[k + nx + 1] + (hgrid[k + nx] - hgrid[k + nx + 1]) * (1.0 - a) + (hgrid[k + 1] - hgrid[k + nx + 1]) * (1.0 - b)

# ---- Decodifica viterbo-carta.bin per gli edifici circostanti
cb = gzip.decompress(open(os.path.join(ROOT, 'public/data/viterbo-carta.bin'), 'rb').read())
carta = json.loads(cb.decode('utf-8'))
scale_c = carta['s']
def dec_ring(arr):
    pts = []
    cx, cz = 0, 0
    for k in range(0, len(arr), 2):
        cx += arr[k]
        cz += arr[k + 1]
        pts.append((cx / scale_c, cz / scale_c))
    return pts

# ---- Reset scena e collezioni ordinate
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.render.resolution_x = 960
scene.render.resolution_y = 540

def make_col(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

col_rif = make_col('Riferimento')
col_ed = make_col('Edifici')
col_ar = make_col('Arredi')
col_sg = make_col('Segnaletica')

def make_mat(name, rgba, rough=0.85):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = rgba
        bsdf.inputs['Roughness'].default_value = rough
    return m

mat_suolo = make_mat('Rif_Suolo', (0.36, 0.35, 0.33, 1.0), 0.92)
mat_vol = make_mat('Rif_Volumi_Esistenti', (0.62, 0.58, 0.52, 1.0), 0.88)
mat_scala = make_mat('Rif_Scala_Umana', (0.90, 0.45, 0.15, 1.0), 0.6)

sx, sz = float(sc['x']), float(sc['z'])
sy = float(sc['y']) if sc.get('y') is not None else height_at(sx, sz)
az_rad = math.radians(float(sc['azimuth']))
dx, dz = math.sin(az_rad), -math.cos(az_rad)

# ---- 1. Suolo locale (raggio 65 m, passo 2 m)
bm_s = bmesh.new()
R_SUOLO = 64
STEP = 2
xs = [sx - R_SUOLO + i * STEP for i in range(int(2 * R_SUOLO / STEP) + 1)]
zs = [sz - R_SUOLO + j * STEP for j in range(int(2 * R_SUOLO / STEP) + 1)]
grid_v = [[bm_s.verts.new(B3(x, height_at(x, z), z)) for x in xs] for z in zs]
for j in range(len(zs) - 1):
    for i in range(len(xs) - 1):
        bm_s.faces.new((grid_v[j][i], grid_v[j][i + 1], grid_v[j + 1][i + 1], grid_v[j + 1][i]))
me_s = bpy.data.meshes.new('Suolo_Locale')
bm_s.to_mesh(me_s)
bm_s.free()
me_s.materials.append(mat_suolo)
ob_s = bpy.data.objects.new('Suolo_Locale', me_s)
col_rif.objects.link(ob_s)

# ---- 2. Volumi base edifici circostanti (raggio 75 m)
bm_e = bmesh.new()
R_ED = 75.0
n_ed = 0
for ed in carta['edifici']:
    rings = ed[0]
    if not rings or len(rings[0]) < 6:
        continue
    poly = dec_ring(rings[0])
    cx = sum(p[0] for p in poly) / len(poly)
    cz = sum(p[1] for p in poly) / len(poly)
    if math.hypot(cx - sx, cz - sz) > R_ED:
        continue
    y0 = ed[1] / 10.0 - base_elev - 1.0
    y1 = ed[2] / 10.0 - base_elev
    if y1 <= y0 + 0.5:
        continue
    if len(poly) > 1 and math.hypot(poly[0][0] - poly[-1][0], poly[0][1] - poly[-1][1]) < 0.05:
        poly = poly[:-1]
    if len(poly) < 3:
        continue
    v_bot = [bm_e.verts.new(B3(px, y0, pz)) for px, pz in poly]
    v_top = [bm_e.verts.new(B3(px, y1, pz)) for px, pz in poly]
    n = len(poly)
    for i in range(n):
        j = (i + 1) % n
        try:
            bm_e.faces.new((v_bot[i], v_bot[j], v_top[j], v_top[i]))
        except ValueError:
            pass
    try:
        bm_e.faces.new(v_top)
    except ValueError:
        pass
    n_ed += 1

me_e = bpy.data.meshes.new('Volumi_Edifici_Esistenti')
bm_e.to_mesh(me_e)
bm_e.free()
me_e.materials.append(mat_vol)
ob_e = bpy.data.objects.new('Volumi_Edifici_Esistenti', me_e)
ob_e.display_type = 'SOLID'
col_rif.objects.link(ob_e)

# ---- 3. Segnaposto scala umana (1,75 m) a 6 m davanti alla camera
px_u, pz_u = sx + dx * 6.0, sz + dz * 6.0
py_u = height_at(px_u, pz_u)
bm_u = bmesh.new()
bmesh.ops.create_cube(bm_u, size=1.0)
for v in bm_u.verts:
    v.co.x *= 0.45
    v.co.y *= 0.28
    v.co.z = (v.co.z + 0.5) * 1.75
me_u = bpy.data.meshes.new('Scala_Umana_175cm')
bm_u.to_mesh(me_u)
bm_u.free()
me_u.materials.append(mat_scala)
ob_u = bpy.data.objects.new('Scala_Umana_175cm', me_u)
ob_u.location = B3(px_u, py_u, pz_u)
col_rif.objects.link(ob_u)

# ---- 4. Camera calibrata 1:1 + foto reale come Background Image
cam_data = bpy.data.cameras.new(f'Cam_{SCATTO_ID}')
cam_data.lens_unit = 'FOV'
cam_data.angle = math.radians(60.0)
cam_data.clip_start = 0.1
cam_data.clip_end = 500.0
cam_obj = bpy.data.objects.new(f'Cam_{SCATTO_ID}', cam_data)
col_rif.objects.link(cam_obj)
scene.camera = cam_obj

cam_pos = B3(sx, sy + 1.65, sz)
cam_tgt = B3(sx + dx * 20.0, sy + 1.65 - 0.3, sz + dz * 20.0)
cam_obj.location = cam_pos
cam_obj.rotation_euler = (cam_tgt - cam_pos).to_track_quat('-Z', 'Y').to_euler()

foto_rel = sc.get('fileReale')
foto_caricata = False
if foto_rel:
    foto_abs = os.path.join(RIF_DIR, foto_rel)
    if os.path.exists(foto_abs):
        img = bpy.data.images.load(foto_abs)
        cam_data.show_background_images = True
        bg = cam_data.background_images.new()
        bg.image = img
        bg.alpha = 0.65
        bg.display_depth = 'FRONT'
        bg.frame_method = 'FIT'
        foto_caricata = True

# ---- 5. Luce sole orientativa (ore 15:30 circa)
sun_data = bpy.data.lights.new('Sole_Riferimento', type='SUN')
sun_data.energy = 3.0
sun_obj = bpy.data.objects.new('Sole_Riferimento', sun_data)
sun_obj.rotation_euler = (math.radians(48), math.radians(15), math.radians(-55))
col_rif.objects.link(sun_obj)

# Salva metadati dello scorcio nella scena
scene['viterbo_scatto_id'] = SCATTO_ID
scene['viterbo_via'] = sc.get('via', '')
scene['viterbo_x'] = sx
scene['viterbo_y'] = sy
scene['viterbo_z'] = sz
scene['viterbo_azimuth'] = sc.get('azimuth', 0)

bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
print(f'Scena Blender salvata: {OUT_BLEND} | edifici contesto={n_ed} | foto sfondo={foto_caricata}')
