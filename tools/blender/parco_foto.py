# Provino delle carrozzerie uscite da parco.py: due viste ciascuna, con le ruote segnaposto. uso: bl.sh -P parco_foto.py -- parco.blend uscita_cartella [nomi…]
import bpy,sys,json,math
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.open_mainfile(filepath=a[0]); O={o.name:o for o in bpy.data.objects if o.type=='MESH'}; st=json.loads(next(o['stili'] for o in O.values() if 'stili' in o.keys()))
m=bpy.data.materials.new('p'); m.use_nodes=True; T=m.node_tree; n=T.nodes; b=n['Principled BSDF']; k=n.new('ShaderNodeVertexColor'); k.layer_name='K'; t=n.new('ShaderNodeVertexColor'); t.layer_name='T'; sp=n.new('ShaderNodeSeparateColor'); T.links.new(k.outputs[0],sp.inputs[0]); im=n.new('ShaderNodeTexImage'); im.image=next(i for i in bpy.data.images if 'atlante' in i.name)
mu=n.new('ShaderNodeMix'); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=1; T.links.new(t.outputs[0],mu.inputs[6]); T.links.new(im.outputs[0],mu.inputs[7]); ve=n.new('ShaderNodeMix'); ve.data_type='RGBA'; ve.blend_type='MULTIPLY'; q=n.new('ShaderNodeMath'); q.operation='MULTIPLY'; T.links.new(sp.outputs[0],q.inputs[0]); T.links.new(im.outputs[1],q.inputs[1]); T.links.new(q.outputs[0],ve.inputs[0]); T.links.new(mu.outputs[2],ve.inputs[6]); ve.inputs[7].default_value=(.08,.16,.30,1); T.links.new(ve.outputs[2],b.inputs['Base Color']); T.links.new(sp.outputs[1],b.inputs['Roughness'])
g=bpy.data.materials.new('g'); g.use_nodes=True; g.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.02,.02,.02,1); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=14; sc.render.threads_mode='FIXED'; sc.render.threads=4; sc.render.resolution_x,sc.render.resolution_y=520,300; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.82,.9,1)
s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); s.data.energy=3; s.rotation_euler=(.6,.3,.5); sc.collection.objects.link(s); c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); c.data.lens=60; sc.collection.objects.link(c); sc.camera=c
for o in O.values(): o.hide_render=True; o.data.materials.clear(); o.data.materials.append(m)
for nm,q in st.items():
    if a[2:] and nm not in a[2:]: continue
    o=O[nm+'_a']; o.hide_render=False; R=[]
    for y in (-q['wf'],-q['wr']):
        for x in (1,-1):
            if q.get('fermo'): continue
            bpy.ops.mesh.primitive_cylinder_add(radius=q['R'],depth=.19,location=(x*(q['track']-.02),y,q['R']),rotation=(0,math.pi/2,0),vertices=28); R.append(bpy.context.object); R[-1].data.materials.append(g)
    for i,d in enumerate((Vector((.6,-.8,.28)),Vector((-.7,.72,.35)))):
        t_=Vector((0,0,.65)); c.location=t_+d.normalized()*9.2*q['L']/4.2; c.rotation_euler=(t_-c.location).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{a[1]}/{nm}_{i}.png'; bpy.ops.render.render(write_still=True)
    o.hide_render=True; [bpy.data.objects.remove(r) for r in R]
