# Rifinisce le forme generate dal gioco (abitacoli, caschi): salda i vertici, orienta le facce, smussa gli spigoli vivi, cuoce le ombre di contatto (Cycles) nei colori.
# uso: bl.sh -P rifinisci.py -- <cartella json> <cartella glb> [nome ...]
import bpy, bmesh, sys, json, os, math, numpy as np
from mathutils import Vector
A=sys.argv[sys.argv.index('--')+1:]; IN,OUT=A[:2]; nomi=A[2:] or sorted(f[:-5] for f in os.listdir(IN) if f.endswith('.json')); os.makedirs(OUT,exist_ok=True)
for nm in nomi:
    bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=48; S.cycles.device='CPU'; S.render.threads_mode='FIXED'; S.render.threads=6
    W=bpy.data.worlds.new('w'); S.world=W; W.light_settings.distance=.05 if nm=='caschi' else .45
    J=json.load(open(f'{IN}/{nm}.json')); C=J['centro'] and Vector(J['centro']); sm=J.get('smusso',.0032); og=[]; conta=[]
    for pz,g in J['pezzi'].items():
        P=np.array(g['p']).reshape(-1,3); K=np.array(g['k']).reshape(-1,4); T=np.array(g['c']).reshape(-1,3); I=np.array(g['i']).reshape(-1,3); classi={}; bm=bmesh.new(); vm={}
        def vert(i):
            k=tuple(np.round(P[i]/2e-5).astype(int)); v=vm.get(k)
            if v is None: v=vm[k]=bm.verts.new(P[i])
            return v
        for t in I:
            v=[vert(i) for i in t]
            if len(set(v))<3: continue
            try: f=bm.faces.new(v)
            except ValueError: continue
            k=(tuple(K[t[0]].round(3)),tuple(T[t[0]].round(4))); f.material_index=classi.setdefault(k,len(classi))
        bm.normal_update(); bmesh.ops.dissolve_limit(bm,angle_limit=.004,verts=bm.verts,edges=bm.edges,delimit={'MATERIAL'}); visti=set()
        for f0 in bm.faces: # isole: chiuse → normali fuori; aperte → verso chi sta dentro (abitacolo) o come sono (casco)
            if f0 in visti: continue
            isola,coda=[],[f0]; visti.add(f0); aperta=False
            while coda:
                f=coda.pop(); isola.append(f)
                for e in f.edges:
                    if len(e.link_faces)<2: aperta=True
                    for h in e.link_faces:
                        if h not in visti: visti.add(h); coda.append(h)
            bmesh.ops.recalc_face_normals(bm,faces=isola)
            if aperta:
                c=C if C else Vector((0,0,0)); s=sum(f.normal.dot((c if C else c)-f.calc_center_median())*f.calc_area() for f in isola)
                if (s<0)==bool(C): bmesh.ops.reverse_faces(bm,faces=isola)
        me=bpy.data.meshes.new(pz); bm.to_mesh(me); bm.free()
        for _ in classi: me.materials.append(bpy.data.materials.new('m'))
        o=bpy.data.objects.new(pz,me); S.collection.objects.link(o); og.append(o); b=o.modifiers.new('b','BEVEL'); b.width=sm; b.segments=2; b.limit_method='ANGLE'; b.angle_limit=math.radians(38); b.use_clamp_overlap=True; b.harden_normals=False
        bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='b'); me=o.data; me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(48)); o.modifiers.new('n','WEIGHTED_NORMAL').keep_sharp=True; bpy.ops.object.modifier_apply(modifier='n'); o['classi']=json.dumps([[list(k),list(t)] for k,t in classi]); o.select_set(False)
    for o in og: # ombre: ogni pezzo vede gli altri (il volante sta al suo posto solo nel gioco: lo si cuoce da solo)
        me=o.data; a=me.color_attributes.new('AO','FLOAT_COLOR','CORNER'); me.color_attributes.active_color=a
        for q in og: q.hide_render=(o.name in('sterzo','integrale','jet'))!=(q.name==o.name) if o.name in('sterzo','integrale','jet') else q.name in('sterzo',)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
    for o in og:
        me=o.data; n=len(me.loops); ao=np.empty(n*4,np.float32); me.color_attributes['AO'].data.foreach_get('color',ao); ao=ao.reshape(-1,4)[:,0]; li=np.empty(n,int); me.loops.foreach_get('vertex_index',li); mi=np.empty(n,int); cl=json.loads(o['classi'])
        for p in me.polygons: mi[p.loop_start:p.loop_start+p.loop_total]=p.material_index
        # media sui vertici della stessa classe, per togliere la grana
        d={}; [d.setdefault((a,b),[]).append(q) for a,b,q in zip(li,mi,ao)]; ao=np.array([np.mean(d[(a,b)]) for a,b in zip(li,mi)]); ao=.22+.78*ao**.9
        K=np.array([c[0] for c in cl],np.float32)[mi]; T=np.array([c[1] for c in cl],np.float32)[mi]*ao[:,None]; K[:,3]/=2
        me.color_attributes.remove(me.color_attributes['AO'])
        for k,v in(('K',K),('T',np.c_[T,np.ones(n)])): me.color_attributes.new(k,'FLOAT_COLOR','CORNER').data.foreach_set('color',v.astype(np.float32).ravel())
        me.color_attributes.active_color=me.color_attributes['K']; me.color_attributes.render_color_index=0; me.materials.clear(); me.materials.append(bpy.data.materials.get('u') or bpy.data.materials.new('u')); del o['classi']; me.calc_loop_triangles(); conta.append(f'{o.name} {len(me.loop_triangles)}')
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{nm}.glb',export_format='GLB',use_selection=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_yup=False,export_animations=False,export_texcoords=False); print('FATTO',nm,conta,flush=True)
