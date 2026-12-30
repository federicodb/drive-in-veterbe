"""Elenco autori e licenze dei clip davvero usati. uso: crediti.py <cartella metadati FSD50K>  → tabella markdown per CREDITS.md"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scelte import ANELLI, COLPI
from motori import B
I = {}; [I.update(json.load(open(f'{sys.argv[1]}/{s}_clips_info_FSD50K.json'))) for s in ('dev', 'eval')]
usi = {'170421': ['elettrico'], '218178': ['elettrico'], '364866': ['elettrico']}
for n, v in ANELLI.items(): usi.setdefault(v[0], []).append(n)
for n, v in COLPI.items(): [usi.setdefault(q[0], []).append(n) for q in v[2]]
for n, v in B.items(): [usi.setdefault(q[1], []).append(n) for q in v[1]]
for k in sorted((k for k in usi if k.isdigit()), key=int): v = I[k]; l = v['license']; assert '/zero/' in l or '/by/' in l, (k, l); print(f"| {k} | {v['title'].replace('|', '/')} | {v['uploader']} | {'CC0' if 'zero' in l else 'CC BY ' + l.strip('/').split('/')[-1]} | {', '.join(sorted(set(usi[k])))} |")
