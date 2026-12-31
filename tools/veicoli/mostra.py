# provino di maglie: sei viste ortografiche ombreggiate. uso: bl.sh -P mostra.py -- uscita.png a.npz b.npz …
import bpy,sys,numpy as np,math
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
for i,f in enumerate(a[1:]):
    z=np.load(f); P=z['P'].astype(float); F=z['F']; P=P-(P.max(0)+P.min(0))/2; P/=np.abs(P).max()*2; print(f,(P.max(0)-P.min(0)).round(3))
    V=[('x',P[:,[2,1,0]]*[-1,1,1]),('z',P),('y',P[:,[0,2,1]]*[1,-1,1])]
    c,s=math.cos(.7),math.sin(.7); Q=np.c_[P[:,0]*c+P[:,2]*s,P[:,1],-P[:,0]*s+P[:,2]*c]; c,s=math.cos(.35),math.sin(.35); V.append(('q',np.c_[Q[:,0],Q[:,1]*c-Q[:,2]*s,Q[:,1]*s+Q[:,2]*c]))
    for j,(n,q) in enumerate(V):
        me=bpy.data.meshes.new('m'); G=F if np.linalg.det(np.linalg.lstsq(P[:2000],q[:2000],rcond=None)[0])>0 else F[:,::-1]; me.from_pydata(q.tolist(),[],G.tolist()); me.shade_smooth(); o=bpy.data.objects.new('m',me); o.location=(j*1.1,-i*1.0,0); sc.collection.objects.link(o)
n=len(a)-1; c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); c.data.type='ORTHO'; c.data.ortho_scale=max(4.5,n*1.0*4.5/4.5); c.location=(1.65,-(n-1)/2,5); sc.collection.objects.link(c); sc.camera=c
sc.render.engine='BLENDER_WORKBENCH'; sc.display.shading.light='STUDIO'; sc.display.shading.show_cavity=True; sc.display.shading.cavity_type='BOTH'; sc.render.resolution_x=1800; sc.render.resolution_y=int(400*n); sc.render.filepath=a[0]; bpy.ops.render.render(write_still=True)
