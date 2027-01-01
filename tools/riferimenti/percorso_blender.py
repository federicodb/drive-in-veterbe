# Compone un'unica scena Blender (.blend) per un intero percorso estratto in manifest.json:
# - Suolo continuo 2x2 m da viterbo-terreno.bin
# - Edifici affacciati sul percorso come oggetti 3D separati e selezionabili singolarmente (con tetto/gronda, materiali e coordinate gioco)
# - Edifici di contesto (quinte lontane) in mesh leggera separata
# - Tutte le camere calibrate degli scorci (con foto reale in Background Image dove presente)
# - Collezioni ordinate pronte per modellare Edifici, Arredi e Segnaletica
# Uso: sh tools/blender/bl.sh -P "$PWD/tools/riferimenti/percorso_blender.py" -- [uscita.blend] [--preview out.png] [--glb out.glb] [--meta out.json]
import bpy, bmesh, gzip, json, math, os, struct, sys
from mathutils import Vector

OX, OZ = 185.0, 330.0
def B3(x, y, z):
    return Vector((x - OX, -(z - OZ), y))

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def take_opt(flag, is_path=True):
    if flag in argv:
        idx = argv.index(flag)
        raw = argv[idx + 1] if idx + 1 < len(argv) else None
        val = os.path.abspath(raw) if (raw and is_path) else raw
        del argv[idx:idx + 2]
        return val
    return None

PREVIEW_OUT = take_opt('--preview')
GLB_OUT = take_opt('--glb')
META_OUT = take_opt('--meta')
SOLO_ZONA = take_opt('--solo-zona', is_path=False)  # es. "-218,366,44" (cx,cz,raggio) per isolato pilota leggero
zona_filtro = tuple(float(v) for v in SOLO_ZONA.split(',')) if SOLO_ZONA else None

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
RIF_DIR = os.path.abspath(os.environ.get('RIFERIMENTI_DIR', os.path.expanduser('~/.cache/viterbo-lavoro/riferimenti')))
MANIFEST_PATH = os.path.join(RIF_DIR, 'manifest.json')
if not os.path.exists(MANIFEST_PATH):
    raise SystemExit(f'manifest.json non trovato in {RIF_DIR}')

manifest = json.load(open(MANIFEST_PATH, 'r', encoding='utf-8'))
scorci = manifest.get('scorci', [])
if not scorci:
    raise SystemExit('Nessuno scorcio in manifest.json')

OUT_BLEND = os.path.abspath(argv[0]) if argv else os.path.join(RIF_DIR, 'blend', 'percorso_carluccio_borgolungo.blend')
os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)

# ---- Decodifica viterbo-terreno.bin
tb = gzip.decompress(open(os.path.join(ROOT, 'public/data/viterbo-terreno.bin'), 'rb').read())
hlen = struct.unpack_from('<I', tb, 0)[0]
tmeta = json.loads(tb[4:4 + hlen].decode('utf-8'))
base_elev = tmeta['base']
q_step = tmeta['q']
g0 = tmeta['griglie'][0]
nx, nz = g0['nx'], g0['nz']
deltas = struct.unpack_from(f'<{nx * nz}h', tb, 4 + hlen)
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

# ---- Decodifica viterbo-carta.bin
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

# ---- Bounding box del percorso
xs_sc = [float(s['x']) for s in scorci]
zs_sc = [float(s['z']) for s in scorci]
min_x, max_x = min(xs_sc), max(xs_sc)
min_z, max_z = min(zs_sc), max(zs_sc)

def min_dist_percorso(px, pz):
    best_d = 1e9
    best_sc = scorci[0]
    for s in scorci:
        d = math.hypot(px - float(s['x']), pz - float(s['z']))
        if d < best_d:
            best_d = d
            best_sc = s
    return best_d, best_sc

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

col_suolo = make_col('01_Suolo_e_Strade')
col_ed = make_col('02_Edifici_Percorso')
def make_subcol(parent, name):
    c = bpy.data.collections.new(name)
    parent.children.link(c)
    return c
col_lod2 = make_subcol(col_ed, 'LOD2_LowPoly')
col_lod1 = make_subcol(col_ed, 'LOD1_High')
col_lod0 = make_subcol(col_ed, 'LOD0_Xtra')
col_xtra_extra = make_subcol(col_lod0, 'Xtra_Dettagli_Liberi')
col_ctx = make_col('03_Edifici_Contesto')
col_cam = make_col('04_Camere_Scorci')
col_arr = make_col('05_Arredi')
col_seg = make_col('06_Segnaletica')

def make_mat(name, rgba, rough=0.88):
    m = bpy.data.materials.new(name)
    m.diffuse_color = rgba
    if m.node_tree:
        bsdf = m.node_tree.nodes.get('Principled BSDF')
        if bsdf:
            bsdf.inputs['Base Color'].default_value = rgba
            bsdf.inputs['Roughness'].default_value = rough
    return m

mat_suolo = make_mat('Mat_Suolo_Peperino', (0.24, 0.23, 0.22, 1.0), 0.92)
mat_peperino = make_mat('Mat_Peperino_Medievale', (0.34, 0.31, 0.27, 1.0), 0.90)
mat_intonaco_1 = make_mat('Mat_Intonaco_Ocra', (0.64, 0.49, 0.32, 1.0), 0.88)
mat_intonaco_2 = make_mat('Mat_Intonaco_Caldo', (0.58, 0.42, 0.31, 1.0), 0.88)
mat_intonaco_3 = make_mat('Mat_Intonaco_Sabbia', (0.68, 0.62, 0.51, 1.0), 0.88)
mat_coppi = make_mat('Mat_Coppi_Tetto', (0.45, 0.20, 0.12, 1.0), 0.86)
mat_cornice = make_mat('Mat_Cornice_Peperino', (0.26, 0.24, 0.22, 1.0), 0.85)
mat_vetro = make_mat('Mat_Vetro_Scuro', (0.06, 0.08, 0.11, 1.0), 0.12)
mat_legno = make_mat('Mat_Legno_Scuri', (0.18, 0.12, 0.08, 1.0), 0.65)
mat_ferro = make_mat('Mat_Ferro_Ringhiere', (0.05, 0.05, 0.055, 1.0), 0.45)
mat_ctx = make_mat('Mat_Contesto_Lontano', (0.50, 0.48, 0.45, 1.0), 0.92)
mat_traccia = make_mat('Mat_Asse_Percorso', (0.92, 0.45, 0.12, 1.0), 0.50)
mat_scala = make_mat('Mat_Scala_Umana', (0.92, 0.42, 0.12, 1.0), 0.55)
mats_muro = [mat_peperino, mat_peperino, mat_intonaco_1, mat_intonaco_2, mat_intonaco_3]

# ---- 1. Suolo continuo 2x2 m attorno a tutto il percorso (+45 m margine)
MARG = 46.0
STEP = 2.0
x0_s, x1_s = min_x - MARG, max_x + MARG
z0_s, z1_s = min_z - MARG, max_z + MARG
nx_s = int((x1_s - x0_s) / STEP) + 1
nz_s = int((z1_s - z0_s) / STEP) + 1

bm_s = bmesh.new()
gv = [[bm_s.verts.new(B3(x0_s + i * STEP, height_at(x0_s + i * STEP, z0_s + j * STEP), z0_s + j * STEP)) for i in range(nx_s)] for j in range(nz_s)]
for j in range(nz_s - 1):
    for i in range(nx_s - 1):
        bm_s.faces.new((gv[j][i], gv[j][i + 1], gv[j + 1][i + 1], gv[j + 1][i]))
me_s = bpy.data.meshes.new('Suolo_Percorso')
bm_s.to_mesh(me_s)
bm_s.free()
me_s.materials.append(mat_suolo)
ob_s = bpy.data.objects.new('Suolo_Percorso', me_s)
col_suolo.objects.link(ob_s)

# ---- 1b. Linee guida delle vie del percorso (leggermente sollevate di 12 cm)
vie_nomi = {v.lower() for v in manifest.get('vie', [])}
curve_data = bpy.data.curves.new('Asse_Percorso', type='CURVE')
curve_data.dimensions = '3D'
curve_data.bevel_depth = 0.12
for st in carta['strade']:
    if (st[0] or '').lower() not in vie_nomi:
        continue
    pts = dec_ring(st[12])
    if len(pts) < 2:
        continue
    sp = curve_data.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for k, (px, pz) in enumerate(pts):
        p3 = B3(px, height_at(px, pz) + 0.14, pz)
        sp.points[k].co = (p3.x, p3.y, p3.z, 1.0)
curve_data.materials.append(mat_traccia)
ob_tr = bpy.data.objects.new('Asse_Percorso', curve_data)
col_suolo.objects.link(ob_tr)

# ---- 2. Edifici: separati sul percorso (<= 26 m), contesto unico oltre (26..68 m)
bm_ctx = bmesh.new()
n_percorso = 0
n_contesto = 0
meta_edifici = []
# Piazza San Pellegrino ha già monumenti dedicati in src/pellegrino.js: li escludiamo dalla sostituzione per non sovrapporci
def in_pellegrino_mano(x, z):
    return -134.0 <= x <= -94.0 and 418.0 <= z <= 456.0

# Raccoglie i punti delle strade del percorso per non estrudere a terra gli edifici "a ponte/arco" che scavalcano il vicolo
strade_pts = []
for st in carta['strade']:
    if (st[0] or '').lower() in vie_nomi:
        strade_pts.extend(dec_ring(st[12]))

def point_in_poly(x, z, poly):
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, zi = poly[i]
        xj, zj = poly[j]
        if ((zi > z) != (zj > z)) and (x < (xj - xi) * (z - zi) / ((zj - zi) or 1e-9) + xi):
            inside = not inside
        j = i
    return inside

def scavalca_strada(poly):
    # Se un vertice stradale o uno scorcio cade dentro il poligono dell'edificio, è un arco/voltone: lo lasciamo al gioco!
    for sx_, sz_ in strade_pts:
        if point_in_poly(sx_, sz_, poly):
            return True
    for sc_ in scorci:
        if point_in_poly(float(sc_['x']), float(sc_['z']), poly):
            return True
    return False

def add_box_local(bm, p0, u, n_out, s0, s1, ya, yb, d0, d1, origin_b3, mat_idx):
    """Aggiunge un parallelepipedo lungo un fronte (senza faccia posteriore contro il muro)."""
    def pt(s, y, d):
        return B3(p0[0] + u[0] * s + n_out[0] * d, y, p0[1] + u[1] * s + n_out[1] * d) - origin_b3
    v = [
        bm.verts.new(pt(s0, ya, d0)), bm.verts.new(pt(s1, ya, d0)),
        bm.verts.new(pt(s1, yb, d0)), bm.verts.new(pt(s0, yb, d0)),
        bm.verts.new(pt(s0, ya, d1)), bm.verts.new(pt(s1, ya, d1)),
        bm.verts.new(pt(s1, yb, d1)), bm.verts.new(pt(s0, yb, d1)),
    ]
    for quad in ((4, 5, 6, 7), (0, 4, 7, 3), (5, 1, 2, 6), (3, 7, 6, 2), (0, 1, 5, 4)):
        try:
            f = bm.faces.new([v[i] for i in quad])
            f.material_index = mat_idx
        except ValueError:
            pass

def add_building_to_bm(bm, poly, y0, y1, origin_b3, mat_wall_idx=0, mat_roof_idx=1, mat_corn_idx=2, lod=2, y_suolo=0.0):
    """lod: -1 contesto, 2 LowPoly, 1 High (marcapiani + cornici/finestre), 0 Xtra (mensole, balconi, persiane, comignoli)."""
    n = len(poly)
    vb = [bm.verts.new(B3(px, y0, pz) - origin_b3) for px, pz in poly]
    vt = [bm.verts.new(B3(px, y1, pz) - origin_b3) for px, pz in poly]
    for i in range(n):
        j = (i + 1) % n
        try:
            f = bm.faces.new((vb[i], vb[j], vt[j], vt[i]))
            f.material_index = mat_wall_idx
        except ValueError:
            pass
    if lod < 0:
        try:
            f = bm.faces.new(vt)
            f.material_index = mat_roof_idx
        except ValueError:
            pass
        return

    cx = sum(p[0] for p in poly) / n
    cz = sum(p[1] for p in poly) / n
    # Cornice di gronda (in Xtra a 2 fasce scalate)
    fasce = [(-0.12, 0.12, 0.18)] if lod > 0 else [(-0.18, -0.02, 0.14), (-0.02, 0.14, 0.28)]
    vc_top_last = vt
    for dy0, dy1, sp in fasce:
        vc_b, vc_t = [], []
        for px, pz in poly:
            dx, dz = px - cx, pz - cz
            dl = math.hypot(dx, dz) or 1.0
            ox, oz = px + dx / dl * sp, pz + dz / dl * sp
            vc_b.append(bm.verts.new(B3(ox, y1 + dy0, oz) - origin_b3))
            vc_t.append(bm.verts.new(B3(ox, y1 + dy1, oz) - origin_b3))
        for i in range(n):
            j = (i + 1) % n
            try:
                f1 = bm.faces.new((vc_b[i], vc_b[j], vc_t[j], vc_t[i]))
                f1.material_index = mat_corn_idx
                f2 = bm.faces.new((vc_top_last[i], vc_top_last[j], vc_b[j], vc_b[i]))
                f2.material_index = mat_corn_idx
            except ValueError:
                pass
        vc_top_last = vc_t

    rmax = max(math.hypot(px - cx, pz - cz) for px, pz in poly)
    h_tetto = min(2.4, max(0.6, rmax * 0.28))
    v_colmo = bm.verts.new(B3(cx, y1 + 0.14 + h_tetto, cz) - origin_b3)
    for i in range(n):
        j = (i + 1) % n
        try:
            ft = bm.faces.new((vc_top_last[i], vc_top_last[j], v_colmo))
            ft.material_index = mat_roof_idx
        except ValueError:
            pass

    if lod >= 2:
        return

    # ---- Dettagli architettonici per LOD1 (High) e LOD0 (Xtra)
    h_tot = y1 - y_suolo
    n_piani = max(1, min(6, int(round(h_tot / 3.2))))
    fh = h_tot / n_piani
    # Orientazione poligono per calcolare normale esterna di ogni lato
    area2 = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
    sgn = 1.0 if area2 >= 0 else -1.0

    for i in range(n):
        a = poly[i]
        b = poly[(i + 1) % n]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 2.6:
            continue
        u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        # normale verso esterno dell'edificio
        n_out = (u[1] * sgn, -u[0] * sgn)
        if (a[0] + b[0]) * 0.5 + n_out[0] - cx != 0:
            if ((a[0] + b[0]) * 0.5 - cx) * n_out[0] + ((a[1] + b[1]) * 0.5 - cz) * n_out[1] < 0:
                n_out = (-n_out[0], -n_out[1])

        # Dettagliamo solo i fronti che guardano verso il percorso (entro 20 m): risparmia 70% dei triangoli sui retri/muri ciechi!
        mx, mz = (a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5
        d_lato, sc_lato = min_dist_percorso(mx, mz)
        if d_lato > 20.0:
            continue
        to_sc_x, to_sc_z = float(sc_lato['x']) - mx, float(sc_lato['z']) - mz
        if to_sc_x * n_out[0] + to_sc_z * n_out[1] < -0.15 * max(1.0, math.hypot(to_sc_x, to_sc_z)):
            continue

        # Zoccolo in peperino alla base (High + Xtra)
        add_box_local(bm, a, u, n_out, 0.0, L, y_suolo - 0.6, y_suolo + 0.85, 0.0, 0.05, origin_b3, mat_corn_idx)
        # Marcapiani tra i piani
        for fl in range(1, n_piani):
            ym = y_suolo + fl * fh
            add_box_local(bm, a, u, n_out, 0.0, L, ym - 0.08, ym + 0.08, 0.0, 0.09 if lod == 0 else 0.06, origin_b3, mat_corn_idx)

        # Aperture (finestre ai piani superiori, portone al piano terra)
        nc = max(1, int(L / 3.0))
        w_cell = L / nc
        for fl in range(n_piani):
            yb_fl = y_suolo + fl * fh
            for c_i in range(nc):
                mid = (c_i + 0.5) * w_cell
                if fl == 0 and c_i == nc // 2:
                    # Portone con cornice in peperino
                    hw = min(0.75, w_cell * 0.32)
                    hp = min(2.45, fh - 0.45)
                    add_box_local(bm, a, u, n_out, mid - hw, mid + hw, yb_fl, yb_fl + hp, -0.02, 0.04, origin_b3, 4)
                    add_box_local(bm, a, u, n_out, mid - hw - 0.16, mid - hw, yb_fl, yb_fl + hp + 0.16, 0.0, 0.10, origin_b3, mat_corn_idx)
                    add_box_local(bm, a, u, n_out, mid + hw, mid + hw + 0.16, yb_fl, yb_fl + hp + 0.16, 0.0, 0.10, origin_b3, mat_corn_idx)
                    add_box_local(bm, a, u, n_out, mid - hw - 0.16, mid + hw + 0.16, yb_fl + hp, yb_fl + hp + 0.18, 0.0, 0.11, origin_b3, mat_corn_idx)
                elif fl >= 1:
                    hw = min(0.52, w_cell * 0.28)
                    yf0 = yb_fl + 0.90
                    yf1 = min(yb_fl + fh - 0.38, yf0 + 1.48)
                    if yf1 <= yf0 + 0.5:
                        continue
                    # Vetro + cornice + davanzale (High + Xtra)
                    add_box_local(bm, a, u, n_out, mid - hw, mid + hw, yf0, yf1, -0.02, 0.03, origin_b3, 3)
                    add_box_local(bm, a, u, n_out, mid - hw - 0.12, mid + hw + 0.12, yf0 - 0.10, yf0, 0.0, 0.16, origin_b3, mat_corn_idx)
                    add_box_local(bm, a, u, n_out, mid - hw - 0.11, mid - hw, yf0, yf1 + 0.11, 0.0, 0.07, origin_b3, mat_corn_idx)
                    add_box_local(bm, a, u, n_out, mid + hw, mid + hw + 0.11, yf0, yf1 + 0.11, 0.0, 0.07, origin_b3, mat_corn_idx)
                    add_box_local(bm, a, u, n_out, mid - hw - 0.14, mid + hw + 0.14, yf1, yf1 + 0.13, 0.0, 0.10, origin_b3, mat_corn_idx)

                    # Particolari extra SOLO in LOD0_Xtra: persiane aperte, balconcini con mensole e ringhiera
                    if lod == 0:
                        # Persiane aperte ai lati
                        add_box_local(bm, a, u, n_out, mid - hw - 0.42, mid - hw - 0.04, yf0 + 0.02, yf1 - 0.02, 0.04, 0.08, origin_b3, 4)
                        add_box_local(bm, a, u, n_out, mid + hw + 0.04, mid + hw + 0.42, yf0 + 0.02, yf1 - 0.02, 0.04, 0.08, origin_b3, 4)
                        # Balconcino al 1° piano su fronti larghi (un'apertura su due)
                        if fl == 1 and L > 5.5 and (c_i % 2 == 0):
                            lb = min(hw + 0.48, w_cell * 0.46)
                            add_box_local(bm, a, u, n_out, mid - lb, mid + lb, yb_fl + 0.02, yb_fl + 0.18, 0.0, 0.85, origin_b3, mat_corn_idx)
                            # 2 mensole in peperino sotto il balcone
                            for ms in (-lb * 0.65, lb * 0.65):
                                add_box_local(bm, a, u, n_out, mid + ms - 0.09, mid + ms + 0.09, yb_fl - 0.28, yb_fl + 0.02, 0.0, 0.62, origin_b3, mat_corn_idx)
                            # Corrimano e montanti ringhiera in ferro
                            add_box_local(bm, a, u, n_out, mid - lb, mid + lb, yb_fl + 1.08, yb_fl + 1.14, 0.78, 0.84, origin_b3, 5)
                            for bx in (-lb + 0.04, 0.0, lb - 0.04):
                                add_box_local(bm, a, u, n_out, mid + bx - 0.02, mid + bx + 0.02, yb_fl + 0.18, yb_fl + 1.12, 0.78, 0.84, origin_b3, 5)

        # Modiglioni/mensole sotto gronda SOLO in LOD0_Xtra
        if lod == 0:
            n_mod = max(2, int(L / 1.45))
            for mi in range(n_mod):
                ms = (mi + 0.5) * (L / n_mod)
                add_box_local(bm, a, u, n_out, ms - 0.06, ms + 0.06, y1 - 0.34, y1 - 0.14, 0.0, 0.22, origin_b3, mat_corn_idx)

    # Comignolo in mattoni/peperino SOLO in LOD0_Xtra
    if lod == 0 and rmax > 3.5:
        add_box_local(bm, (cx - 0.35, cz), (1.0, 0.0), (0.0, 1.0), 0.0, 0.70, y1 + h_tetto * 0.4, y1 + h_tetto + 0.85, -0.35, 0.35, origin_b3, mat_corn_idx)

for idx_ed, ed in enumerate(carta['edifici']):
    rings = ed[0]
    if not rings or len(rings[0]) < 6:
        continue
    poly = dec_ring(rings[0])
    if len(poly) > 1 and math.hypot(poly[0][0] - poly[-1][0], poly[0][1] - poly[-1][1]) < 0.05:
        poly = poly[:-1]
    if len(poly) < 3:
        continue
    cx = sum(p[0] for p in poly) / len(poly)
    cz = sum(p[1] for p in poly) / len(poly)
    if cx < min_x - 70 or cx > max_x + 70 or cz < min_z - 70 or cz > max_z + 70:
        continue
    d_min, sc_vic = min_dist_percorso(cx, cz)
    if d_min > 68.0:
        continue
    y_suolo = height_at(cx, cz)
    y0 = min(ed[1] / 10.0 - base_elev, y_suolo) - 1.2
    y1 = ed[2] / 10.0 - base_elev
    if y1 <= y0 + 1.5:
        continue

    in_zona = (zona_filtro is None) or (math.hypot(cx - zona_filtro[0], cz - zona_filtro[1]) <= zona_filtro[2])
    if d_min <= 26.0 and in_zona and not in_pellegrino_mano(cx, cz) and not scavalca_strada(poly):
        n_percorso += 1
        meta_edifici.append([round(cx, 2), round(cz, 2)])
        origin_b3 = B3(cx, y_suolo, cz)
        is_sp = 'pellegrino' in sc_vic['slugVia'] or 'carluccio' in sc_vic['slugVia']
        m_wall = mat_peperino if (is_sp and (idx_ed % 3 != 0)) else mats_muro[idx_ed % len(mats_muro)]
        for lod_num, col_target in ((2, col_lod2), (1, col_lod1), (0, col_lod0)):
            bm = bmesh.new()
            add_building_to_bm(bm, poly, y0, y1, origin_b3, 0, 1, 2, lod=lod_num, y_suolo=y_suolo)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            nome = f'Ed_{n_percorso:03d}_{sc_vic["slugVia"][:12]}_LOD{lod_num}'
            me = bpy.data.meshes.new(nome)
            bm.to_mesh(me)
            bm.free()
            for mm in (m_wall, mat_coppi, mat_cornice, mat_vetro, mat_legno, mat_ferro):
                me.materials.append(mm)
            ob = bpy.data.objects.new(nome, me)
            ob.location = origin_b3
            ob['viterbo_via'] = sc_vic['via']
            ob['viterbo_lod'] = lod_num
            ob['viterbo_cx'] = round(cx, 2)
            ob['viterbo_cz'] = round(cz, 2)
            ob['viterbo_y0'] = round(y_suolo, 2)
            ob['viterbo_y1'] = round(y1, 2)
            col_target.objects.link(ob)
    else:
        n_contesto += 1
        add_building_to_bm(bm_ctx, poly, y0, y1, Vector((0, 0, 0)), 0, 0, 0, lod=-1, y_suolo=y_suolo)

bmesh.ops.recalc_face_normals(bm_ctx, faces=bm_ctx.faces)
me_ctx = bpy.data.meshes.new('Contesto_Lontano')
bm_ctx.to_mesh(me_ctx)
bm_ctx.free()
me_ctx.materials.append(mat_ctx)
ob_ctx = bpy.data.objects.new('Contesto_Lontano', me_ctx)
col_ctx.objects.link(ob_ctx)

# ---- 3. Camere calibrate per tutti gli scorci del percorso (con foto di sfondo se presente)
n_foto_bg = 0
for k, sc in enumerate(scorci, 1):
    sx, sz = float(sc['x']), float(sc['z'])
    sy = float(sc['y']) if sc.get('y') is not None else height_at(sx, sz)
    az_rad = math.radians(float(sc['azimuth']))
    dx, dz = math.sin(az_rad), -math.cos(az_rad)
    cname = f'Cam_{k:02d}_{sc["id"]}'
    cd = bpy.data.cameras.new(cname)
    cd.lens_unit = 'FOV'
    cd.angle = math.radians(60.0)
    cd.clip_start = 0.1
    cd.clip_end = 500.0
    co = bpy.data.objects.new(cname, cd)
    cam_pos = B3(sx, sy + 1.65, sz)
    cam_tgt = B3(sx + dx * 20.0, sy + 1.65 - 0.3, sz + dz * 20.0)
    co.location = cam_pos
    co.rotation_euler = (cam_tgt - cam_pos).to_track_quat('-Z', 'Y').to_euler()
    col_cam.objects.link(co)
    if k == 1:
        scene.camera = co
    foto_rel = sc.get('fileReale')
    if foto_rel:
        foto_abs = os.path.join(RIF_DIR, foto_rel)
        if os.path.exists(foto_abs):
            img = bpy.data.images.load(foto_abs, check_existing=True)
            cd.show_background_images = True
            bg = cd.background_images.new()
            bg.image = img
            bg.alpha = 0.65
            bg.display_depth = 'FRONT'
            bg.frame_method = 'FIT'
            n_foto_bg += 1

# ---- 4. Segnaposti scala umana (1,75 m) su San Carluccio (6 m davanti a Cam_01) e San Pellegrino
az0 = math.radians(float(scorci[0]['azimuth']))
for label, sx, sz in [('Scala_Umana_Carluccio', scorci[0]['x'] + math.sin(az0) * 6.0, scorci[0]['z'] - math.cos(az0) * 6.0), ('Scala_Umana_Pellegrino', -113.0, 442.4)]:
    sy = height_at(sx, sz)
    bm_u = bmesh.new()
    bmesh.ops.create_cube(bm_u, size=1.0)
    for v in bm_u.verts:
        v.co.x *= 0.45
        v.co.y *= 0.28
        v.co.z = (v.co.z + 0.5) * 1.75
    me_u = bpy.data.meshes.new(label)
    bm_u.to_mesh(me_u)
    bm_u.free()
    me_u.materials.append(mat_scala)
    ob_u = bpy.data.objects.new(label, me_u)
    ob_u.location = B3(sx, sy, sz)
    col_arr.objects.link(ob_u)

# ---- 5. Luce sole (ore 15:30) + mondo cielo chiaro
sun_d = bpy.data.lights.new('Sole_1530', type='SUN')
sun_d.energy = 3.2
sun_o = bpy.data.objects.new('Sole_1530', sun_d)
sun_o.rotation_euler = (math.radians(46), math.radians(18), math.radians(-52))
col_suolo.objects.link(sun_o)

world = bpy.data.worlds.new('Cielo_Viterbo')
world.use_nodes = True
bg_node = world.node_tree.nodes.get('Background')
if bg_node:
    bg_node.inputs[0].default_value = (0.55, 0.68, 0.85, 1.0)
    bg_node.inputs[1].default_value = 0.65
scene.world = world

# Nasconde LOD2 e LOD1 di default così in apertura vedi subito LOD0_Xtra nitido senza sovrapposizioni (basta 1 clic nell'Outliner per passare tra LOD0_Xtra / LOD1_High / LOD2_LowPoly)
col_lod2.hide_viewport = col_lod2.hide_render = True
col_lod1.hide_viewport = col_lod1.hide_render = True
col_lod0.hide_viewport = col_lod0.hide_render = False

bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
print(f'Percorso salvato: {OUT_BLEND}')
print(f'Edifici sul percorso: {n_percorso} × 3 LOD (LOD0_Xtra, LOD1_High, LOD2_LowPoly) | Contesto: {n_contesto} | Camere: {len(scorci)} (con foto bg: {n_foto_bg})')

# ---- Export GLB multi-LOD pronto per il gioco (3 mesh unite per LOD = 3 draw call totali, velocissimo!)
if GLB_OUT:
    os.makedirs(os.path.dirname(GLB_OUT), exist_ok=True)
    # Duplica e unisce per ogni LOD in 3 oggetti puliti LOD2_LowPoly, LOD1_High, LOD0_Xtra così il gioco fa pochissime draw call
    for c_ in (col_lod2, col_lod1, col_lod0):
        c_.hide_viewport = c_.hide_render = False
    exp_objs = []
    for lod_name, col_src in (('LOD2_LowPoly', col_lod2), ('LOD1_High', col_lod1), ('LOD0_Xtra', col_lod0)):
        src_objs = [o for o in col_src.objects if o.type == 'MESH']
        if not src_objs:
            continue
        bpy.ops.object.select_all(action='DESELECT')
        clones = []
        for o in src_objs:
            co = o.copy()
            co.data = o.data.copy()
            scene.collection.objects.link(co)
            clones.append(co)
            co.select_set(True)
        bpy.context.view_layer.objects.active = clones[0]
        if len(clones) > 1:
            bpy.ops.object.join()
        joined = bpy.context.view_layer.objects.active
        joined.name = lod_name
        # Applica posizione così l'origine è (0,0,0) = (OX, 0, OZ) in gioco
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        exp_objs.append(joined)
    bpy.ops.object.select_all(action='DESELECT')
    for o in exp_objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_draco_mesh_compression_enable=False,
        export_texcoords=False,
        export_tangents=False
    )
    for o in exp_objs:
        bpy.data.objects.remove(o, do_unlink=True)
    print(f'GLB multi-LOD esportato: {GLB_OUT}')

if META_OUT:
    os.makedirs(os.path.dirname(META_OUT), exist_ok=True)
    json.dump({'ox': OX, 'oz': OZ, 'edifici': meta_edifici}, open(META_OUT, 'w', encoding='utf-8'))
    print(f'Metadati sostituzione salvati: {META_OUT} ({len(meta_edifici)} edifici)')

# ---- Anteprima render veloce se richiesta (da Camera 01 a livello strada su LOD0_Xtra!)
if PREVIEW_OUT:
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'MATERIAL'
    scene.display.shading.show_shadows = True
    scene.display.shading.show_cavity = True
    scene.render.filepath = PREVIEW_OUT
    bpy.ops.render.render(write_still=True)
    print(f'Anteprima LOD0_Xtra salvata: {PREVIEW_OUT}')
