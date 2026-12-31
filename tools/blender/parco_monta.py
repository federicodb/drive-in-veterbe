# Monta il parco finale da quello cotto: toglie i modelli scartati, riprende da un'altra cottura quelli riusciti meglio, leva gli ultimi stemmi. uso: bl.sh -P parco_monta.py -- parco.blend altro.blend uscita.glb
import bpy, bmesh, sys, json
A,B,OUT=sys.argv[sys.argv.index('--')+1:]; VIA={'giulietta','astra','renegade'}; DA_B=['astra','renegade']; TONDI={'pandanuova','golf','micra','a4','duster','cinquecento','k11','familiare','renegade'}
bpy.ops.wm.open_mainfile(filepath=A); D=bpy.data.objects
e=next(o for o in D if 'stili' in o.keys()); st=json.loads(e['stili'])
for o in list(D):
    if o.type=='MESH' and o.name[:-2] in VIA: D.remove(o)
with bpy.data.libraries.load(B) as (da,a): a.objects=[n for n in da.objects if n[:-2] in DA_B or n=='panda_a']
m=next(o for o in D if o.type=='MESH').data.materials[0]
for o in a.objects:
    if o.name[:5]!='panda': bpy.context.scene.collection.objects.link(o); o.data.materials.clear(); o.data.materials.append(m)
    else: s=json.loads(o['stili']); [st.__setitem__(k,s[k]) for k in DA_B]
for k in VIA-set(DA_B): st.pop(k,None)
# scritte dipinte nella trama del fuoristrada: solo quelle facce passano alla tinta piena (texel bianco)
for o in [o for o in D if o.type=='MESH' and o.name[:-2]=='renegade' and o.name in bpy.context.scene.objects]:
    me=o.data; uv=me.uv_layers[0].data; ye=max(v.co.y for v in me.vertices); n=0
    for f in me.polygons:
        c=f.center
        if abs(c.x)<.24 and 1.04<c.z<1.16 and c.y<-ye+.45 or abs(c.x)<.42 and .93<c.z<1.12 and c.y>ye-.3 or abs(c.x)>.7 and .62<c.z<.8 and abs(c.y)<.75 and f.area<.03:
            n+=1
            for l in f.loop_indices: uv[l].uv=(4/2048,4/2048)
    print('SCRITTE',o.name,n)
# stemmi: isole piccole e tonde, non verniciate, a metà del muso o della coda
for o in [o for o in D if o.type=='MESH' and o.name[:-2] in TONDI]:
    bm=bmesh.new(); bm.from_mesh(o.data); K=bm.verts.layers.float_color.get('K') or bm.verts.layers.color.get('K'); ye=max(abs(v.co.y) for v in bm.verts); visti=set(); via=[]
    P={}
    for v in bm.verts: P.setdefault(tuple(round(c,3) for c in v.co),[]).append(v)
    for v0 in bm.verts:
        if v0 in visti: continue
        L=[];Q=[v0];visti.add(v0)
        while Q:
            v=Q.pop(); L.append(v)
            for w in [x.other_vert(v) for x in v.link_edges]+P[tuple(round(c,3) for c in v.co)]:
                if w not in visti: visti.add(w); Q.append(w)
        X=[v.co for v in L]; lo=[min(c[i] for c in X) for i in range(3)]; hi=[max(c[i] for c in X) for i in range(3)]; d=[hi[i]-lo[i] for i in range(3)]; c=[(hi[i]+lo[i])/2 for i in range(3)]
        if abs(c[0])<.05 and abs(c[1])>ye-.5 and .35<c[2]<1.15 and .03<max(d[0],d[2])<.2 and d[1]<.13 and (d[2]>.035): via+=L; print('STEMMA',o.name,[round(q,2) for q in c],[round(q,3) for q in d],len(L),round(L[0][K][0],2) if K else '')
    bmesh.ops.delete(bm,geom=via,context='VERTS'); bm.to_mesh(o.data); bm.free()
a_=D['pandanuova_a']; b_=D['pandanuova_b']; b_.data=a_.data.copy(); b_.data.name='pandanuova_b'
e['stili']=json.dumps(st)
for o in list(D):
    if o.type!='MESH' or o.name not in bpy.context.scene.objects: D.remove(o)
bpy.ops.object.select_all(action='SELECT'); [o.hide_set(False) for o in bpy.context.scene.objects]
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_extras=True,use_selection=True,export_animations=False)
print('PEZZI',len(D),sorted(st))
