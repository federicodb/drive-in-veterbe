# Gatto: da "cat Walk" (syaharanichan, CC BY 4.0) a un'unica mesh skinned con ossa nominate.
# uso: tools/blender/bl.sh -P tools/blender/gatto.py -- assets-src/gatto_walk.glb tools/out/gatto_raw.glb
import bpy,sys,mathutils
f,out=sys.argv[-2:]; SC=.268
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
sc=bpy.context.scene; arm=next(o for o in sc.objects if o.type=='ARMATURE')
arm.data.pose_position='REST'; arm.animation_data_clear(); bpy.context.view_layer.update()
ms=[o for o in sc.objects if o.type=='MESH' and not o.name.startswith('Icosphere')]
for o in ms:
    if not any(m.type=='ARMATURE' for m in o.modifiers):
        q=o; b=''
        while q and not b: b=q.parent_bone; q=q.parent
        print('rigido',o.name,b); o.vertex_groups.clear(); o.vertex_groups.new(name=b).add(range(len(o.data.vertices)),1,'REPLACE')
        o['parte']=1
# pesi sbagliati nell'originale: padiglioni e occhi seguono solo la testa
main0=max(ms,key=lambda o:len(o.data.vertices)); names={g.index:g.name for g in main0.vertex_groups}
HEADB={'Bone'+k+'_Armature' for k in ('.009','.010','.011','.012','.013','.014','.015','.016')}
hv=[v for v in main0.data.vertices if (main0.matrix_world@v.co).y<-.98 and (main0.matrix_world@v.co).z>-.12]
bad=[v.index for v in hv if sum(g.weight for g in v.groups if names[g.group] in HEADB)<.95*max(1e-6,sum(g.weight for g in v.groups)) or not v.groups]
import collections; print('testa',len(hv),'da correggere',len(bad),collections.Counter(names[g.group] for i in bad for g in main0.data.vertices[i].groups).most_common(6))
for g in main0.vertex_groups: g.remove(bad)
main0.vertex_groups['Bone.009_Armature'].add(bad,1,'REPLACE')
AW=arm.matrix_world.copy()
for o in ms+[arm]:
    w=o.matrix_world.copy(); o.parent=None; o.matrix_world=w
for o in list(sc.objects):
    if o not in ms and o is not arm: bpy.data.objects.remove(o)
N={'':'hips','.001':'chest','.008':'neck','.009':'head','.011':'nose','.012':'jaw','.010':'ears','.013':'earL','.015':'earTipL','.014':'earR','.016':'earTipR',
 '.002':'loin','.003':'tail0','.004':'tail1','.006':'tail2','.005':'tail3','.007':'tail4',
 '.017':'scapL','.021':'f0L','.025':'f1L','.029':'f2L','.033':'f3L','.019':'scapR','.023':'f0R','.027':'f1R','.031':'f2R','.035':'f3R',
 '.018':'pelvL','.022':'h0L','.026':'h1L','.030':'h2L','.034':'h3L','.020':'pelvR','.024':'h0R','.028':'h1R','.032':'h2R','.036':'h3R'}
for b in arm.data.bones:
    k=b.name.replace('_Armature','').replace('Bone','')
    if b.name.startswith('Armature_root'): b.name='root'
    elif k in N:
        old=b.name; b.name=N[k]
        for o in ms:                      # i gruppi delle parti rigide non seguono da soli il nuovo nome
            if old in o.vertex_groups: o.vertex_groups[old].name=N[k]
# attributo: R = lunghezza pelo, G = lucido (occhi, naso)
for o in ms:
    me=o.data; rig=o.get('parte'); ca=me.color_attributes.new('Color','FLOAT_COLOR','POINT'); uv=me.uv_layers.active.data
    vu={}
    for l in me.loops: vu[l.vertex_index]=uv[l.index].uv
    gn={g.index:g.name for g in o.vertex_groups}
    for v in me.vertices:
        p=o.matrix_world@v.co; u=vu.get(v.index,(0,0)); fur=1.; gl=0.
        if rig: fur=0
        else:
            W={gn[g.group]:g.weight for g in v.groups}
            paw=sum(w for k,w in W.items() if k[0] in 'fh' and k[1:2] in '23'); leg=sum(w for k,w in W.items() if k[0] in 'fh' and k[1:2]=='1')
            ear=sum(w for k,w in W.items() if k.startswith('ear') and k!='ears')
            fur=1-.72*min(1,paw)-.4*min(1,leg)-.75*min(1,ear)
            d=(p-mathutils.Vector((0,-1.3,.02))).length; fur*=min(1,max(.0,(d-.05)/.45))
            if d<.05: gl=.4
            if u[0]>.74 and u[1]<.18: fur=0; gl=1   # iride
            if .74<u[0] and .62<u[1]<.78 : fur=0
        ca.data[v.index].color=(max(0,fur),gl,0,1)
    me.color_attributes.active_color=ca; me.color_attributes.render_color_index=0
bpy.ops.object.select_all(action='DESELECT')
main=max(ms,key=lambda o:len(o.data.vertices))
for o in ms: o.select_set(True); o.data.materials[0]=main.data.materials[0]
bpy.context.view_layer.objects.active=main; bpy.ops.object.join(); main.name='gatto'
arm.select_set(True); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
lo=min(v.co.z for v in main.data.vertices)
for o in (main,arm): o.location=(0,0,-lo*SC); o.scale=(SC,)*3
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for m in list(main.modifiers):
    if m.type=='ARMATURE': main.modifiers.remove(m)
md=main.modifiers.new('a','ARMATURE'); md.object=arm; main.parent=arm
bpy.data.objects['gatto'].data.shade_smooth()
for b in arm.data.bones: print(b.name,[round(x,3) for x in b.head_local],end=' ')
bb=[main.matrix_world@mathutils.Vector(c) for c in main.bound_box]; print('\nBOX',[[round(f(p[i] for p in bb),3) for i in range(3)] for f in (min,max)],len(main.data.vertices))
arm.data.pose_position='POSE'
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_all_influences=False,export_image_format='AUTO')
