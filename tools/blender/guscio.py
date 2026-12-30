# Scocca chiusa per le auto del parco: niente fessure fra portiere, cofano e vetri a nessuna distanza.
# uso: bl.sh -P guscio.py -- <parco.blend> <uscita>   Legge nome_a, nome_b, nome_c; a e b ricevono dentro un guscio continuo appena più piccolo; c (420 triangoli, pannelli staccati) si toglie: da lontano si usa b.
# Il guscio si ricava dal modello dettagliato: sezioni trasversali, raggi dall'esterno verso l'asse, e a ogni faccia la classe (vernice, vetro, plastica, fanale) di ciò che il raggio ha colpito.
import bpy, sys, json, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
SRC,OUT=sys.argv[sys.argv.index('--')+1:][:2]; bpy.ops.wm.open_mainfile(filepath=SRC); D=bpy.data.objects
info=json.loads(next(o['stili'] for o in D if 'stili' in o.keys())); mat=next(o for o in D if o.type=='MESH').data.materials[0]
def dati(o):
    me=o.data; me.calc_loop_triangles(); n=len(me.vertices); v=np.empty(n*3); me.vertices.foreach_get('co',v); T=[]; L=[]
    for t in me.loop_triangles: T.append(tuple(t.vertices)); L.append(tuple(t.loops))
    a=lambda k:(lambda q:(me.color_attributes[k].data.foreach_get('color',q),q.reshape(-1,4))[1])(np.empty(n*4,np.float32)); uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv)
    return v.reshape(-1,3),np.array(T),np.array(L),a('K'),a('T'),uv.reshape(-1,2)
def guscio(nm,NY,NA,dentro):
    P,T,L,K,C,UV=dati(D[nm+'_a']); S=info[nm]; bv=BVHTree.FromPolygons([tuple(p) for p in P],[tuple(int(i) for i in t) for t in T]); lo,hi=P.min(0),P.max(0); y0,y1=lo[1]+.13,hi[1]-.10; R=S['R']; assi=[-S['wf'],-S['wr']]; tk=S['track']
    # stazioni: più fitte a muso e coda, e ai bordi dei passaruota
    t=np.linspace(0,1,NY); Y=y0+(y1-y0)*(t-.09*np.sin(4*math.pi*t)/1.6)
    for a in assi:
        for b in (a-R*1.12,a+R*1.12): Y[1+int(abs(Y[1:-1]-b).argmin())]=b
    Y=np.sort(Y); G=np.full((NY,NA,3),np.nan)
    Zc=[]                                # asse: a metà fra sottoscocca e profilo superiore, stazione per stazione (davanti al parabrezza si abbassa col cofano)
    for y in Y:
        q=[bv.ray_cast(Vector((x,y,3)),Vector((0,0,-1)),3) for x in (-.35,-.12,.12,.35)]; q=[h[0].z for h in q if h[0] is not None and h[0].z>.4]; Zc.append(min(.80,.22+(float(np.median(q)) if q else .7))/1.0*.5+.11 if q else np.nan)
    Zc=np.array(Zc); ok=Zc==Zc; Zc=np.interp(Y,Y[ok],Zc[ok])
    ang=np.linspace(0,2*math.pi,NA,endpoint=False)+math.pi/NA
    for i,y in enumerate(Y):
        zc=float(Zc[i])
        for j,g in enumerate(ang):
            d=Vector((math.cos(g),0,math.sin(g))); o=Vector((0,y,zc)); h=bv.ray_cast(o+d*2.6,-d,2.6-.12)
            if h[0] is not None: G[i,j]=h[0]
    r=np.hypot(G[...,0],G[...,2]-Zc[:,None])
    # buchi e raggi passati da una fessura: distanza dall'asse portata alla mediana dei vicini
    for _ in range(3):
        q=r.copy()
        for i in range(NY):
            for j in range(NA):
                v=[r[a,(j+b)%NA] for a in range(max(0,i-1),min(NY,i+2)) for b in (-1,0,1) if (a!=i or b) ]; v=[x for x in v if x==x]
                if not v: continue
                m=float(np.median(v))
                if r[i,j]!=r[i,j] or r[i,j]<m*.80 or r[i,j]>m*1.28: q[i,j]=m
        r=q
    r=np.nan_to_num(r,nan=.4); r0=r.copy()
    for i in range(NY): # mai fuori: ogni punto sta sotto al più vicino dei suoi vicini
        for j in range(NA): r[i,j]=min(r0[a,(j+b)%NA] for a in range(max(0,i-1),min(NY,i+2)) for b in (-1,0,1))*.35+r0[i,j]*.65
    r=np.maximum(.08,r-dentro); X=np.cos(ang)*r; Z=Zc[:,None]+np.sin(ang)*r; Z=np.maximum(Z,.17); YY=np.repeat(Y[:,None],NA,1)
    for a in assi: # passaruota: il guscio rientra dietro la ruota
        g=np.hypot(YY-a,Z-R)<R*1.10; X=np.where(g,np.clip(X,-(tk-.17),tk-.17),X)
    if dentro: g=Z<.42; X=np.where(g,np.clip(X,-(tk-.17),tk-.17),X)
    pt=np.stack([X,YY,Z],-1); F=[]
    for i in range(NY-1):
        for j in range(NA): F.append(((i,j),(i,(j+1)%NA),(i+1,(j+1)%NA),(i+1,j)))
    W=[Vector(p) for p in pt.reshape(-1,3)]; ix=lambda p:p[0]*NA+p[1]; W+= [Vector((0,Y[0],pt[0,:,2].mean())),Vector((0,Y[-1],pt[-1,:,2].mean()))]; n=NY*NA
    faces=[tuple(ix(p) for p in f) for f in F]+[(j,n,(j+1)%NA) for j in range(NA)]+[((NY-1)*NA+j,(NY-1)*NA+(j+1)%NA,n+1) for j in range(NA)]
    me=bpy.data.meshes.new('t'); me.from_pydata(W,[],faces); me.update()
    c=[p.center.copy() for p in me.polygons]; asse=lambda q:Vector((0,min(max(q.y,y0+.7),y1-.7),.6))
    if sum(p.normal.dot(q-asse(q)) for p,q in zip(me.polygons,c))<0: faces=[f[::-1] for f in faces]; me=bpy.data.meshes.new('t'); me.from_pydata(W,[],faces); me.update()
    nor=[v.normal.copy() for v in me.vertices]
    # classe di ogni faccia: il triangolo più vicino, guardato da fuori
    V,FF,kk,cc,uu,nn={},[],[],[],[],[]; pos=[]
    for p in me.polygons:
        q=p.center; nq=p.normal; h=bv.ray_cast(q+nq*.35,-nq,.6); f=h[2] if h[0] is not None else bv.find_nearest(q)[2]; a=int(T[f][0]); tex=UV[L[f][0]][0]<1.5
        ruota=any(math.hypot(q.y-w,q.z-R)<R*1.10 and abs(q.x)>.3 for w in assi); buio=q.z<.24 or ruota; key=('n',) if buio else (tuple(K[a].round(2)),tuple(C[a].round(3)),f if tex else -1); fv=[]
        for i in p.vertices:
            k=(i,key)
            if k not in V:
                V[k]=len(pos); pos.append(W[i]); nn.append(nor[i]); kk.append((0,.62,0,1) if buio else tuple(K[a])); cc.append((.012,.012,.013,1) if buio else tuple(C[a]))
                if tex and not buio: # posizione nell'atlante, proiettata sul triangolo colpito
                    A,B,Q=(P[T[f][s]] for s in range(3)); e1,e2,w=B-A,Q-A,np.array(W[i])-A; m=np.array([[e1@e1,e1@e2],[e1@e2,e2@e2]]); s=np.linalg.lstsq(m,[w@e1,w@e2],rcond=None)[0]; s=np.clip(s,0,1); s=s/max(1,s.sum()); U=UV[L[f]]; uu.append(U[0]+(U[1]-U[0])*s[0]+(U[2]-U[0])*s[1])
                else: uu.append((4/2048*1,4/2048*1))
            fv.append(V[k])
        FF.append(fv)
    g=bpy.data.meshes.new(nm+'_g'); g.from_pydata(pos,[],FF); g.update(); ul=g.uv_layers.new(name='UVMap'); ul.data.foreach_set('uv',np.array([uu[l.vertex_index] for l in g.loops],np.float32).ravel())
    for k,v in (('K',kk),('T',cc)): g.color_attributes.new(k,'FLOAT_COLOR','POINT').data.foreach_set('color',np.array(v,np.float32).ravel())
    g.shade_smooth(); g.normals_split_custom_set_from_vertices(nn); g.materials.append(mat); o=D.new(nm+'_g',g); bpy.context.scene.collection.objects.link(o); return o
def unisci(a,b):
    bpy.ops.object.select_all(action='DESELECT'); a.select_set(True); b.select_set(True); bpy.context.view_layer.objects.active=a; bpy.ops.object.join()
for nm,S in info.items():
    if S.get('fermo') or nm+'_a' not in D: continue
    d1=guscio(nm,24,18,.035); d2=guscio(nm,24,18,.03); v=D[nm+'_c']; bpy.data.objects.remove(v)
    na,nb=len(D[nm+'_a'].data.polygons),len(D[nm+'_b'].data.polygons); unisci(D[nm+'_a'],d1); unisci(D[nm+'_b'],d2)
    print('AUTO',nm,[len(D[nm+s].data.polygons) for s in('_a','_b')])
bpy.ops.object.select_all(action='SELECT'); bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/parco.blend')
bpy.ops.export_scene.gltf(filepath=f'{OUT}/parco.glb',export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_extras=True,use_selection=True,export_animations=False); print('FATTO')
