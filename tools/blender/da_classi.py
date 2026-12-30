# dalle parti riconosciute (npz: P, F, K) a un GLB con un materiale per parte, alleggerito. uso: bl.sh -P da_classi.py -- parti.npz uscita.glb triangoli
import bpy,sys,numpy as np
a=sys.argv[sys.argv.index('--')+1:]; z=np.load(a[0]); P,F,K=z['P'],z['F'],z['K']; bpy.ops.wm.read_factory_settings(use_empty=True); tot=int(a[2])/len(F)
for k in np.unique(K):
    f=F[K==k]; j,i=np.unique(f,return_inverse=True); me=bpy.data.meshes.new(k); me.from_pydata(P[j].tolist(),[],i.reshape(-1,3).tolist()); m=bpy.data.materials.new(k); m.use_nodes=True; me.materials.append(m); o=bpy.data.objects.new(k,me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o
    d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,max(tot,600/len(f))); bpy.ops.object.modifier_apply(modifier='d'); print('parte',k,len(f),len(me.polygons))
bpy.ops.export_scene.gltf(filepath=a[1],export_format='GLB'); print('FATTO')
