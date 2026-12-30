# Libreria mezzi: auto generiche (comrade1280), moto naked (EmanuelRestrepoVelez), MTB (Saushkin), tutti CC BY 4.0.
# uso: bl.sh -P mezzi.py -- <assets-src> <uscita> auto|moto|bici
# auto → carrozzerie raddrizzate (avanti -Y Blender = +Z gioco, terra a 0), un atlante con maschera vernice in alfa, due livelli.
# moto, bici → parti separate (telaio, sterzo, ruotaA, ruotaP, pedivella) con origine sul perno, atlante unico.
import bpy, sys, math, json, bmesh, numpy as np
from mathutils import Vector, Matrix
SRC,OUT,CHE=sys.argv[sys.argv.index('--')+1:][:3]
sc=None
def carica(f):
    global sc
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{SRC}/{f}.glb'); sc=bpy.context.scene
    return [o for o in bpy.data.objects if o.type=='MESH']
def px(i,w=None,h=None):
    a=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(a); a=a.reshape(i.size[1],i.size[0],4)
    if w:
        H,W=a.shape[:2]; n=2; o=np.zeros((h,w,4),np.float32)
        for j in range(n):
            for k in range(n): o+=a[np.ix_(((np.arange(h)+(j+.5)/n)/h*H).astype(int),((np.arange(w)+(k+.5)/n)/w*W).astype(int))]
        a=o/(n*n)
    return a
def nuova(nm,a,cs):
    i=bpy.data.images.new(nm,a.shape[1],a.shape[0],alpha=True,is_data=not cs); i.alpha_mode='CHANNEL_PACKED'; i.pixels.foreach_set(np.clip(a,0,1).astype(np.float32).ravel()); i.filepath_raw=f'{OUT}/{nm}.png'; i.file_format='PNG'; i.save(); i.pack(); return i
def tri(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
def unisci(l,nm):
    bpy.ops.object.select_all(action='DESELECT')
    for o in l: o.select_set(True)
    bpy.context.view_layer.objects.active=l[0]
    if len(l)>1: bpy.ops.object.join()
    l[0].name=l[0].data.name=nm; return l[0]
def decima(o,n):
    t=tri(o)
    if t<=n: return o
    m=o.modifiers.new('d','DECIMATE'); m.ratio=n/t; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d'); return o
def stacca(o):
    M=o.matrix_world.copy(); o.parent=None; o.data=o.data.copy(); o.data.transform(M); o.matrix_world=Matrix()
    if M.determinant()<0: o.data.flip_normals()
def esporta(nm,tieni):
    for o in list(bpy.data.objects):
        if o not in tieni: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{nm}.glb',export_format='GLB',export_vertex_color='ACTIVE' if nm=='auto' else 'NONE',export_extras=True,use_selection=True,export_animations=False)

if CHE=='auto':
    O=carica('auto_generiche')
    ctr=lambda o:sum((o.matrix_world@v.co for v in o.data.vertices),Vector())/len(o.data.vertices)
    W=[o for o in O if o.name.startswith('Wheel') and 'Body' not in o.name]
    # nome gioco: (modello, scala lungo, scala largo, scala alto)
    C={'compatta':('Compact',1.14,1.06,1.14),'berlina2v':('Hatchback',1.04,1.0,1.06),'berlina':('Sedan',1.03,.96,1.05),'familiare':('Wagon',1.02,.95,1.05),'monovolume':('minivan',1.0,1.0,1.04)}
    GR={v[0]:[o for o in O if o.name.startswith(v[0]+' ')] for v in C.values()}
    TW,TH=682,1024; AT=np.zeros((2048,2048,4),np.float32); info={}; tieni=[]
    ottica=None
    for k,(nm,(mod,sl,sw,sh)) in enumerate(C.items()):
        l=GR[mod]; bodyo=[o for o in l if '_Body_' in o.name][0]; c=ctr(bodyo)
        ws=sorted(W,key=lambda w:(ctr(w).xy-c.xy).length)[:4]; wc=sum((ctr(w) for w in ws),Vector())/4
        # asse dell'auto: dai mozzi dello stesso lato (la disposizione è a raggiera, muso verso il centro)
        ap=(-wc.xy).normalized(); pts=[ctr(w).xy-wc.xy for w in ws]; fr=[p for p in pts if p.dot(ap)>0]; d=((fr[0]+fr[1])/2).normalized()
        ang=math.atan2(-1,0)-math.atan2(d.y,d.x); T=Matrix.Diagonal((sw,sl,sh,1))@Matrix.Rotation(ang,4,'Z')@Matrix.Translation((-wc.x,-wc.y,0))
        x0,y0=(k%3)*TW,(k//3)*TH
        for o in l:
            stacca(o); o.data.transform(T); tipo=o.data.materials[0].name.split('_')[0]; me=o.data
            if tipo=='Body':
                im=[n.image for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image and n.image.colorspace_settings.name=='sRGB'][0]
                a=px(im,TW,TH); mx=a[...,:3].max(2); mn=a[...,:3].min(2); sat=np.where(mx>.02,(mx-mn)/np.maximum(mx,.02),0)
                m=np.clip((sat-.12)/.14,0,1); pic=np.percentile(mx[m>.9],85)
                lum=np.clip(mx/pic,0,1.0)**.55   # l'ombra cotta resta, la tinta diventa neutra
                t=np.where(m[...,None]>0,m[...,None]*lum[...,None]+(1-m[...,None])*a[...,:3],a[...,:3]); AT[y0:y0+TH,x0:x0+TW,:3]=t; AT[y0:y0+TH,x0:x0+TW,3]=.1+.9*m
                R=(x0,y0,TW,TH)
            elif tipo=='Optics':
                if ottica is None: ottica=px([n.image for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image][0],600,960); AT[TH+8:TH+968,2*TW+8:2*TW+608,:3]=ottica[...,:3]; AT[TH:,2*TW:,3]=.1
                R=(2*TW+8,TH+8,600,960)
            else: R=None
            uv=me.uv_layers.active or me.uv_layers.new()
            U=np.empty(len(me.loops)*2,np.float32); uv.data.foreach_get('uv',U); U=U.reshape(-1,2)
            if R:
                U=np.clip(U-np.floor(np.median(U,0)) if tipo=='Body' else U%1.0,0.001,.999); U=(U*(R[2],R[3])+(R[0],R[1]))/2048
            else: U[:]=(2046/2048,2046/2048)
            uv.data.foreach_set('uv',U.ravel()); uv.name='UVMap'
            ca=me.color_attributes.new('K','FLOAT_COLOR','POINT'); 
            for v in me.vertices:
                if tipo=='Glass': q=(0,.05,0,1)
                elif tipo=='Optics': q=(0,.10,0,.5 if v.co.y<0 else 0.)   # alfa: luce 1 ant., .5=… vedi sotto
                else: q=(1,.32,0,1)
                ca.data[v.index].color=(q[0],q[1],{'Glass':0,'Optics':(.5 if v.co.y<0 else 1.)}.get(tipo,0),1)
        o=unisci(l,nm+'_a'); o.data.shade_smooth(); 
        for e in o.data.edges: pass
        z=np.array([v.co[:] for v in o.data.vertices]); lo,hi=z.min(0),z.max(0)
        tr=[abs((ctr(w).xy-wc.xy).dot(Vector((-d.y,d.x))))*sw for w in ws]; wb=[(ctr(w).xy-wc.xy).dot(d)*sl for w in ws]
        info[nm]=dict(L=round(float(hi[1]-lo[1]),3),W=round(float(hi[0]-lo[0]),3),H=round(float(hi[2]),3),R=round(ctr(ws[0]).z*sh,3),wf=round(max(wb),3),wr=round(min(wb),3),track=round(float(np.mean(tr)),3))
        b=o.copy(); b.data=o.data.copy(); b.name=b.data.name=nm+'_b'; sc.collection.objects.link(b); decima(b,1000); tieni+=[o,b]; print('AUTO',nm,info[nm],tri(o),tri(b))
    AT[2030:,2030:]=(1,1,1,1)
    m=bpy.data.materials.new('auto'); m.use_nodes=True; t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=nuova('auto_atlante',AT,True); bs=m.node_tree.nodes['Principled BSDF']; m.node_tree.links.new(t.outputs[0],bs.inputs[0]); m.node_tree.links.new(t.outputs[1],bs.inputs['Alpha'])
    for o in tieni: o.data.materials.clear(); o.data.materials.append(m)
    tieni[0]['stili']=json.dumps(info); esporta('auto',tieni)
else:
    moto=CHE=='moto'; O=carica('moto_z1000' if moto else 'mtb')
    for o in O: stacca(o)
    P=np.array([v.co[:] for o in O for v in o.data.vertices]); lo,hi=P.min(0),P.max(0); L=(hi-lo).max()
    if moto: # avanti = +Y nel modello
        S=2.05/L; T=Matrix.Scale(S,4)@Matrix.Rotation(math.pi,4,'Z')@Matrix.Translation(-Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]))); xs=.195*L+lo[0]
        T=Matrix.Scale(S,4)@Matrix.Rotation(math.pi,4,'Z')@Matrix.Translation(-Vector((xs,(lo[1]+hi[1])/2,lo[2])))
        assi=dict(A=(-.3545*2.05,.1555*2.05),P=(.3445*2.05,.1555*2.05)); rr=.168*2.05; rake=math.radians(24.5); off=.028*2.05
    else:
        S=1.81/L; T=Matrix.Scale(S,4)@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Translation(-Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2])))
        assi=dict(A=(-.3065*1.81,.1935*1.81),P=(.3065*1.81,.1935*1.81)); rr=.205*1.81; rake=math.radians(20.5); off=.026*1.81
    G={k:[] for k in('telaio','sterzo','ruotaA','ruotaP','pedivella')}
    ped=(.068*1.81,.171*1.81)
    # punto sull'asse di sterzo alla quota z (l'asse passa poco dietro il mozzo anteriore)
    axy=lambda z:assi['A'][0]+off+(z-assi['A'][1])*math.tan(rake)
    for o in O:
        o.data.transform(T); me=o.data; p=list(range(len(me.vertices)))
        def f(i):
            while p[i]!=i: p[i]=p[p[i]]; i=p[i]
            return i
        key={}
        for v in me.vertices:
            k=tuple(round(c,5) for c in v.co)
            if k in key: p[f(v.index)]=f(key[k])
            else: key[k]=v.index
        for e in me.edges: p[f(e.vertices[0])]=f(e.vertices[1])
        R={}
        for v in me.vertices: R.setdefault(f(v.index),[]).append(v.co)
        cls={}
        for r,l in R.items():
            a=np.array([c[:] for c in l]); mn,mx=a.min(0),a.max(0); c=(mn+mx)/2; g='telaio'
            for w in 'AP':
                y,z=assi[w]; d=np.hypot(a[:,1]-y,a[:,2]-z)
                if math.hypot(c[1]-y,c[2]-z)<(.03 if moto else .04)*(1 if len(l)>40 else 1) and d.max()<rr: g='ruota'+w
                elif not moto and d.max()<rr*.93 and mx[1]-mn[1]<.34 and w=='A' and abs(c[0])<.045 and len(l)<200 and d.max()>.2: g='ruota'+w   # raggi
                elif not moto and w=='P' and abs(c[0])<.045 and d.max()<rr*.93 and len(l)<200 and d.max()>.2 and d.min()<.06: g='ruota'+w
            if g=='telaio':
                if c[1]<axy(c[2])+(-.035*2.05*-1 if moto else .035*1.81) and mx[1]<axy(c[2])+.09*2: g='sterzo'
                if not moto and .11*1.81<mn[2] and mx[2]<.225*1.81 and abs(c[1]-ped[0])<.09*1.81 and mx[1]-mn[1]>.09*1.81*.9 and len(l)!=296: g='pedivella'
            cls[r]=g
        for g in set(cls.values()):
            n=o.copy(); n.data=me.copy(); sc.collection.objects.link(n); bm=bmesh.new(); bm.from_mesh(n.data); bm.verts.ensure_lookup_table()
            bmesh.ops.delete(bm,geom=[v for v in bm.verts if cls[f(v.index)]!=g],context='VERTS'); bm.to_mesh(n.data); bm.free(); G[g].append(n)
    # atlante
    m=bpy.data.materials.new('mezzo'); m.use_nodes=True; nt=m.node_tree; bs=nt.nodes['Principled BSDF']
    if moto:
        CE={'negrobrillante':(0,0,1024),'negromate':(1024,0,1024),'aluminio':(0,1024,1024),'cobre':(1024,1024,512),'cobre_0':(1536,1024,512),'vidrio':(1024,1536,512)}
        col=np.zeros((2048,2048,4),np.float32)+1; mr=col.copy(); nn=col.copy(); nn[...]=(.5,.5,1,1)
        for mt in list(bpy.data.materials):
            k=mt.name.split('.')[0]
            if k not in CE: continue
            x,y,s=CE[k]; pb=[n for n in mt.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]
            def segui(sock,vis=0):
                if not sock.links: return None
                n=sock.links[0].from_node
                if n.type=='TEX_IMAGE': return n.image
                for i in n.inputs:
                    r=segui(i) if i.type in('RGBA','VECTOR','VALUE') else None
                    if r: return r
            b,r,n=segui(pb.inputs['Base Color']),segui(pb.inputs['Roughness']),segui(pb.inputs['Normal'])
            c=px(b,s,s) if b else np.zeros((s,s,4),np.float32)+np.array([*(max(0,q)**(1/2.2) for q in pb.inputs[0].default_value[:3]),1],np.float32)
            if k=='negrobrillante': # via i marchi: le scritte chiare tornano al colore di fondo
                fondo=np.median(c.reshape(-1,4),0); H=c.shape[0]; z=np.zeros(c.shape[:2],bool); z[int(.10*H):]=True; bad=z&(np.abs(c[...,:3]-fondo[:3]).max(2)>.05)
                for _ in range(3): bad=bad|np.roll(bad,1,0)|np.roll(bad,-1,0)|np.roll(bad,1,1)|np.roll(bad,-1,1)
                c[bad]=fondo
            if k=='negromate': v=(c[...,1]>.5)&(c[...,0]<.5); c[v]=(.05,.055,.06,1)
            c[...,3]=1; col[y:y+s,x:x+s]=c
            if r: mr[y:y+s,x:x+s]=px(r,s,s)
            if n: nn[y:y+s,x:x+s]=px(n,s,s)
        for l in G.values():
            for o in l:
                x,y,s=CE[o.data.materials[0].name.split('.')[0]]; uv=o.data.uv_layers.active.data; U=np.empty(len(uv)*2,np.float32); uv.foreach_get('uv',U); U=np.clip(U.reshape(-1,2)%1.0000001,.001,.999); uv.foreach_set('uv',((U*s+(x,y))/2048).astype(np.float32).ravel())
    else:
        im=[n for n in O[0].data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE']; ims=[n.image for n in im]; print([i.name for i in ims]); ims.sort(key=lambda i:i.name); col,mr,nn=[px(i) for i in ims]; col[...,3]=1
    mr[...,0]=1
    t=[nt.nodes.new('ShaderNodeTexImage') for _ in range(3)]; t[0].image=nuova(CHE+'_colore',col,True); t[1].image=nuova(CHE+'_mr',mr,False); t[2].image=nuova(CHE+'_norm',nn,False)
    nt.links.new(t[0].outputs[0],bs.inputs[0]); s=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t[1].outputs[0],s.inputs[0]); nt.links.new(s.outputs[1],bs.inputs['Roughness']); nt.links.new(s.outputs[2],bs.inputs['Metallic']); q=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t[2].outputs[0],q.inputs[1]); nt.links.new(q.outputs[0],bs.inputs['Normal'])
    tieni=[]; tot=0; zs=.92 if moto else .86
    piv=dict(telaio=(0,0),sterzo=(axy(zs),zs),ruotaA=assi['A'],ruotaP=assi['P'],pedivella=ped)
    lim=dict(telaio=40000,sterzo=40000,ruotaA=20000,ruotaP=20000,pedivella=20000) if moto else dict(telaio=9000,sterzo=4200,ruotaA=4200,ruotaP=5200,pedivella=2600)
    for g,l in G.items():
        if not l: continue
        o=unisci(l,g); o.data.materials.clear(); o.data.materials.append(m)
        for pl in o.data.polygons: pl.material_index=0
        decima(o,lim[g]); y,z=piv[g]; o.data.transform(Matrix.Translation((0,-y,-z))); o.location=(0,y,z); o['perno']=[0,z,-y]; tieni.append(o); tot+=tri(o); bb=np.array([v.co[:] for v in o.data.vertices]); print('PARTE',g,tri(o),piv[g],bb.min(0).round(2),bb.max(0).round(2))
    tieni[0]['rake']=rake; print('TOT',tot); esporta(CHE,tieni)
