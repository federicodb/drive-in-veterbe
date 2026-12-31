# Divide il file delle auto nuove: <nome>.glb con i livelli leggeri di tutte (traffico, soste) e auto/<corpo>.glb col livello da guidare, uno per carrozzeria, che il gioco carica in sottofondo.
# uso: python3 dividi.py <sorgente.glb> <cartella modelli> <nome>         oppure: dividi.py --tieni <file.glb> nome1 nome2…  (toglie dal file tutte le altre carrozzerie)
import sys, json, struct, subprocess, tempfile, os
def leggi(f): b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[20 + n:]
def scrivi(f, j, resto): t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(t) + len(resto)) + struct.pack('<I4s', len(t), b'JSON') + t + resto)
def estrai(da, a, tieni):
    j, r = leggi(da); s = j['scenes'][j.get('scene', 0)]; s['nodes'] = [i for i in s['nodes'] if tieni(j['nodes'][i].get('name', ''))]
    d = tempfile.mkdtemp(); scrivi(d + '/0.glb', j, r); g = ['npx', '--yes', '@gltf-transform/cli']; q = dict(check=True, stdout=subprocess.DEVNULL)
    subprocess.run(g + ['prune', '--keep-attributes', 'true', '--keep-leaves', 'true', d + '/0.glb', d + '/1.glb'], **q); subprocess.run(g + ['weld', d + '/1.glb', d + '/2.glb'], **q); subprocess.run(g + ['meshopt', '--level', 'medium', d + '/2.glb', d + '/3.glb'], **q); os.replace(d + '/3.glb', a) if os.stat(d).st_dev == os.stat(os.path.dirname(a)).st_dev else open(a, 'wb').write(open(d + '/3.glb', 'rb').read()); print(os.path.basename(a), os.path.getsize(a) // 1024, 'KB', flush=True)
if sys.argv[1] == '--tieni': K = set(sys.argv[3:]); estrai(sys.argv[2], sys.argv[2], lambda n: n == 'stili' or n.rsplit('_', 1)[0] in K)
else:
    src, dove, nome = sys.argv[1:4]; N = [x.get('name', '') for x in leggi(src)[0]['nodes']]; os.makedirs(dove + '/auto', exist_ok=True); estrai(src, f'{dove}/{nome}.glb', lambda n: not n.endswith('_a'))
    for n in N:
        if n.endswith('_a'): estrai(src, f'{dove}/auto/{n[:-2]}.glb', lambda x: x == n)
