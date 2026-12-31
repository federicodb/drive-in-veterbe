# Attrezzi per costruire carrozzerie nostre in Blender: solidi lisci (scocca, abitacolo) e pannelli ritagliati con booleane esatte da una copia gonfiata di pochi millimetri.
# Coordinate del gioco: x destra, y su, z avanti, terra a 0. Usato da elettrici.py e parco_nostro.py: esegui({nome: funzione}, file, {nome: {livello: triangoli}}).
import bpy, bmesh, sys, math, json, os, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
a=sys.argv[sys.argv.index('--')+1:]; OUT=a[0]; FOTO='--foto' in a; SOLO=[x for x in a[1:] if not x.startswith('--')]
# classe: (vernice, ruvidità, metallo, luce 0/1/2), colore lineare
MT={'vernice':((1,.28,0,0),(1,1,1)),'vetro':((0,.05,0,0),(.016,.021,.026)),'nero':((0,.55,0,0),(.012,.012,.013)),'lucido':((0,.14,0,0),(.010,.011,.013)),'giunto':((0,.9,0,0),(.002,.002,.002)),'sotto':((0,.95,0,0),(.006,.006,.007)),
 'faro':((0,.10,0,1),(.9,.93,.95)),'coda':((0,.12,0,2),(.42,.012,.012)),'freccia':((0,.16,0,0),(.7,.2,.01)),'targa':((0,.42,0,0),(.62,.62,.6)),'blu':((0,.42,0,0),(.006,.03,.25)),'metallo':((0,.30,.85,0),(.42,.45,.48)),'bianco':((0,.28,0,0),(.78,.78,.75)),'scuro':((0,.28,0,0),(.012,.085,.060)),'filo':((0,.35,0,0),(.55,.012,.012)),'tmp':((0,1,0,0),(1,0,1))}
NM=list(MT); ix={k:i for i,k in enumerate(NM)}
def pulisci():
    bpy.ops.wm.read_factory_settings(use_empty=True); [bpy.data.materials.new(k) for k in NM]
def curva(p):                                   # cubica monotona per punti (z crescente)
    p=sorted(p); X=np.array([q[0] for q in p],float); Y=np.array([q[1] for q in p],float); h=np.diff(X); d=np.diff(Y)/h; m=np.r_[d[0],[0 if d[i]*d[i+1]<=0 else 2*d[i]*d[i+1]/(d[i]+d[i+1]) for i in range(len(d)-1)],d[-1]]
    def f(x):
        x=min(max(x,X[0]),X[-1]); i=min(max(int(np.searchsorted(X,x))-1,0),len(h)-1); t=(x-X[i])/h[i]; return float((2*t**3-3*t*t+1)*Y[i]+(t**3-2*t*t+t)*h[i]*m[i]+(3*t*t-2*t**3)*Y[i+1]+(t**3-t*t)*h[i]*m[i+1])
    return f
def oggetto(nm,bm,mat):
    me=bpy.data.meshes.new(nm); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    for f in bm.faces: f.material_index=ix[mat]; f.smooth=True
    bm.to_mesh(me); bm.free(); [me.materials.append(bpy.data.materials[k]) for k in NM]; o=bpy.data.objects.new(nm,me); bpy.context.scene.collection.objects.link(o); return o
def anelli(R,mat='vernice',nm='c'):             # pelle fra anelli chiusi, poli chiusi con un punto
    bm=bmesh.new(); V=[[bm.verts.new(p) for p in r] for r in R]; n=len(R[0])
    for i in range(len(R)-1):
        for j in range(n): bm.faces.new((V[i][j],V[i+1][j],V[i+1][(j+1)%n],V[i][(j+1)%n]))
    for r in (V[0],V[-1]):
        c=bm.verts.new(sum((v.co for v in r),Vector())/n)
        for j in range(n): bm.faces.new((c,r[j],r[(j+1)%n]))
    return oggetto(nm,bm,mat)
S_=lambda c,e:math.copysign(abs(c)**(2/e),c)
def scocca(L,W,alto,basso,p=7,e=5,naso=.46,rientro=.05,nz=56,nj=56,fianco=None,pv=None):
    """superellissoide tirato: alto(z), basso(z) profilo; p squadratura in pianta, e della sezione; pv squadratura di profilo, se diversa dalla pianta"""
    R=[]
    for i in range(1,nz):
        t=-math.pi/2+math.pi*i/nz; k=p if not isinstance(p,tuple) else p[t<0]; u=S_(math.sin(t),k); s=abs(math.cos(t))**(2/k); z=u*L/2; yt,yb=alto(z),basso(z); w=W/2*(1-.05*abs(u)**3)
        sv=abs(math.cos(t))**(2/pv) if pv else s; yt=naso+(yt-naso)*sv; yb=naso+(yb-naso)*sv; ym,h=(yt+yb)/2,(yt-yb)/2; r=[]
        for j in range(nj):
            q=2*math.pi*(j+.5)/nj; c,k=S_(math.cos(q),e),S_(math.sin(q),e); y=ym+h*k; x=w*s*c*(1-rientro*max(0,k)**2-.05*max(0,-k)**2)
            if fianco: x*=1-fianco*math.exp(-((y-.62)/.09)**2)*(1-abs(u)**6)
            r.append((x,y,z))
        R.append(r)
    return anelli(R)
def abitacolo(prof,base,wb,wt,curvaP=.16,curvaL=.10,e=4.2,nz=60,nj=44,mat='vernice'):
    """prof: linea del tetto [(z,y)…] dalla coda al parabrezza; base: quota d'appoggio; wb/wt mezza larghezza alla cintura e al tetto"""
    f=curva(prof); z0,z1=min(q[0] for q in prof),max(q[0] for q in prof); H=max(q[1] for q in prof); R=[]; zm=(z0+z1)/2
    for i in range(nz+1):
        t=i/nz; z=zm+(z1-z0)/2*math.sin((t-.5)*math.pi); y1=max(f(z),base+.004); r=[]
        for j in range(nj+1):
            q=math.pi*j/nj; c,s=S_(math.cos(q),e),abs(math.sin(q))**(2/e); y=base+(y1-base)*s; k=(y-base)/(H-base); w=wb+(wt-wb)*k; x=w*c
            g=(abs(x)/wb)**2; zz=z-(curvaP*g*max(0,(z-zm)/(z1-zm))**2)+(curvaL*g*max(0,(zm-z)/(zm-z0))**2); r.append((x,y,zz))
        R.append(r)
    return anelli(R,mat,'v')
def tondo(P,r=.03,n=6):                         # poligono con gli angoli raccordati; r numero o lista
    P=[np.array(p,float) for p in P]; O=[]; m=len(P); r=r if isinstance(r,(list,tuple)) else [r]*m
    for i,p in enumerate(P):
        a,b=P[i-1]-p,P[(i+1)%m]-p; la,lb=np.linalg.norm(a),np.linalg.norm(b); d=min(r[i],la*.48,lb*.48)
        if d<1e-4: O.append(p); continue
        A,B=p+a/la*d,p+b/lb*d
        for k in range(n+1): t=k/n; O.append((1-t)**2*A+2*t*(1-t)*p+t*t*B)
    return O
def prisma(P,asse,d0,d1):                       # asse 'x': poligono (z,y); 'z': (x,y); 'y': (x,z)
    g={'x':lambda p,d:(d,p[1],p[0]),'z':lambda p,d:(p[0],p[1],d),'y':lambda p,d:(p[0],d,p[1])}[asse]; bm=bmesh.new(); A=[bm.verts.new(g(p,d0)) for p in P]; B=[bm.verts.new(g(p,d1)) for p in P]; n=len(P); bm.faces.new(A); bm.faces.new(B)
    for i in range(n): bm.faces.new((A[i],A[(i+1)%n],B[(i+1)%n],B[i]))
    return oggetto('t',bm,'tmp')
def booleana(o,t,op):
    m=o.modifiers.new('b','BOOLEAN'); m.operation=op; m.solver='EXACT'; m.object=t; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(t)
def specchia(P): return [(-p[0],p[1]) for p in P]
class Auto:
    def __init__(s): s.pezzi=[]
    def solido(s,o): s.pezzi.append(o); return o
    def pannello(s,o,P,asse,mat,off=.003,d=None,r=.03):
        P=tondo(P,r) if r else P; d=d or {'x':[(.05,1.6),(-1.6,-.05)],'z':[(0,3.4)],'y':[(.3,3)]}[asse]
        for d0,d1 in d:
            c=o.copy(); c.data=o.data.copy(); bpy.context.scene.collection.objects.link(c); me=c.data; N=[v.normal.copy() for v in me.vertices]
            for v,n in zip(me.vertices,N): v.co+=n*off
            for f in me.polygons: f.material_index=ix[mat]
            booleana(c,prisma(P,asse,d0,d1),'INTERSECT'); bm=bmesh.new(); bm.from_mesh(c.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index==ix['tmp']],context='FACES'); bm.to_mesh(c.data); bm.free(); c['aperto']=1; s.pezzi.append(c)
    def linea(s,o,A,asse,l=.004,**k):           # giunto: striscia lungo una spezzata
        for p,q in zip(A[:-1],A[1:]):
            d=np.array(q,float)-np.array(p,float); d/=np.linalg.norm(d); n=np.array([-d[1],d[0]])*l; p,q=np.array(p)-d*l*.5,np.array(q)+d*l*.5; s.pannello(o,[p+n,q+n,q-n,p-n],asse,'giunto',off=.0035,r=0,**k)
    def scatola(s,c,h,mat,sm=.01,rot=0):
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=2); [setattr(v,'co',Vector((v.co.x*h[0],v.co.y*h[1],v.co.z*h[2]))) for v in bm.verts]
        if sm: bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(sm,min(h)*.8),segments=3,affect='EDGES',profile=.5)
        if rot:
            for v in bm.verts: y,z=v.co.y,v.co.z; v.co.y=y*math.cos(rot)-z*math.sin(rot); v.co.z=y*math.sin(rot)+z*math.cos(rot)
        for v in bm.verts: v.co+=Vector(c)
        return s.solido(oggetto('s',bm,mat))
    def passaruota(s,o,z,R,W,ra=.055,dentro=.30):
        for q in (-1,1): booleana(o,cil(z,R,R+ra,q*(W/2-dentro),q*(W/2+.3)),'DIFFERENCE')
        if o.get('aperto'):                     # su un pannello sottile il taglio lascerebbe la parete del cilindro
            bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index==ix['sotto']],context='FACES'); bm.to_mesh(o.data); bm.free()
    def specchi(s,x,y,z):
        for q in (-1,1):
            R=[[(q*(x+.092*S_(math.cos(t),3)*k),y+.060*S_(math.sin(t),3)*k,zz) for t in np.linspace(0,2*math.pi,25)[:-1]] for zz,k in ((z+.085,.45),(z+.06,.82),(z+.02,1),(z-.03,1),(z-.045,.96))]; o=s.solido(anelli(R,'vernice','sp'))
            s.solido(oggetto('q',disco([(q*(x+.080*S_(math.cos(t),3)),y+.049*S_(math.sin(t),3),z-.0465) for t in np.linspace(0,2*math.pi,25)[:-1]]),'metallo')); s.scatola((q*(x-.10),y-.045,z+.01),(.05,.012,.022),'lucido',.006)
    def targhe(s,o,yf,yr):
        for y,d in ((yf,(0,3.4)),(yr,(-3.4,0))):
            s.pannello(o,[(-.225,y-.055),(.225,y-.055),(.225,y+.055),(-.225,y+.055)],'z','targa',.006,[d],.006)
            for q in (-1,1): s.pannello(o,[(q*.225,y-.055),(q*.262,y-.055),(q*.262,y+.055),(q*.225,y+.055)],'z','blu',.006,[d],.004)
def disco(P): bm=bmesh.new(); bm.faces.new([bm.verts.new(p) for p in P]); return bm
def cil(z,y,r,x0,x1,n=56,mat='sotto'):
    bm=bmesh.new(); A,B=[[bm.verts.new((x,y+r*math.cos(t),z+r*math.sin(t))) for t in np.linspace(0,2*math.pi,n+1)[:-1]] for x in (x0,x1)]; bm.faces.new(A); bm.faces.new(B)
    for i in range(n): bm.faces.new((A[i],A[(i+1)%n],B[(i+1)%n],B[i]))
    return oggetto('r',bm,mat)
AV=[(0,3.4)]; DI=[(-3.4,0)]

def parafango(A,z,R,W,spess=.16):               # bombatura attorno alla ruota
    for q in (-1,1):
        Q=[]
        for i in range(1,22):
            a=math.pi*i/22; c,sn=S_(math.cos(a),2.6),abs(math.sin(a))**(2/2.6); Q.append([(q*(W/2-spess-.012+spess*max(0,-0+c*.5+.5)),R+.03+(R+.125)*sn*math.sin(t)*(.96 if math.sin(t)>0 else .35),z+(R+.15)*sn*math.cos(t)) for t in np.linspace(0,2*math.pi,49)[:-1]])
        o=A.solido(anelli(Q,'vernice','pf'))
def faretto(A,o,x,y,r,mat='faro',off=.007,d=AV): A.pannello(o,[(x+r*math.cos(t),y+r*math.sin(t)) for t in np.linspace(0,2*math.pi,29)[:-1]],'z',mat,off,d,0)
def quadro(cx,cy,hx,hy,e=3.6,n=28,q=1): return [(q*(cx+hx*S_(math.cos(t),e)),cy+hy*S_(math.sin(t),e)) for t in np.linspace(0,2*math.pi,n+1)[:-1]]
def cilz(x,y,r,z0,z1,mat,n=24):
    bm=bmesh.new(); X,Y=[[bm.verts.new((x+r*math.cos(t),y+r*math.sin(t),z)) for t in np.linspace(0,2*math.pi,n+1)[:-1]] for z in (z0,z1)]; bm.faces.new(X); bm.faces.new(Y)
    for i in range(n): bm.faces.new((X[i],X[(i+1)%n],Y[(i+1)%n],Y[i]))
    return oggetto('z',bm,mat)
def taglia(A,B,S):                              # i passaruota attraversano scocca e pannelli
    for o in list(A.pezzi):
        bb=[Vector(c) for c in o.bound_box]; lo,hi=[f(c.z for c in bb) for f in (min,max)]; giu=min(c.y for c in bb)
        for z in (S['wf'],S['wr']):
            r=S['R']+.055
            if giu<S['R']+r and lo<z+r and hi>z-r and (o is B or max(abs(c.x) for c in bb)>S['W']/2-.3): A.passaruota(o,z,S['R'],S['W'])
def tri(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
def cuoci(o):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=40; sc.cycles.device='CPU'; sc.render.threads_mode='FIXED'; sc.render.threads=6; W=bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); sc.world=W; W.light_settings.distance=.55
    me=o.data; c=me.color_attributes.new('AO','FLOAT_COLOR','CORNER'); me.color_attributes.active_color=c; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
    n=len(me.loops); ao=np.empty(n*4,np.float32); me.color_attributes['AO'].data.foreach_get('color',ao); ao=ao.reshape(-1,4)[:,0]; li=np.empty(n,int); me.loops.foreach_get('vertex_index',li); mi=np.empty(n,int)
    for p in me.polygons: mi[p.loop_start:p.loop_start+p.loop_total]=p.material_index
    k=li*32+mi; u,inv=np.unique(k,return_inverse=True); m=np.bincount(inv,ao)/np.bincount(inv); ao=.30+.70*m[inv]**.9; K=np.array([MT[q][0] for q in NM],np.float32)[mi]; T=np.array([MT[q][1] for q in NM],np.float32)[mi]*ao[:,None]; K[:,3]/=2
    me.color_attributes.remove(me.color_attributes['AO'])
    for q,v in (('K',K),('T',np.c_[T,np.ones(n)])): me.color_attributes.new(q,'FLOAT_COLOR','CORNER').data.foreach_set('color',v.astype(np.float32).ravel())
    me.color_attributes.active_color=me.color_attributes['K']; me.color_attributes.render_color_index=0
def foto(nm,S):                                 # controllo a occhio: tre viste, senza motore di gioco
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=32; sc.cycles.use_denoising=False; PIC=bool(os.environ.get('PICCOLE')); sc.cycles.samples=14 if PIC else 32; sc.render.resolution_x,sc.render.resolution_y=(520,300) if PIC else (900,520); col={'vernice':(.62,.62,.60)}
    for k in NM:
        m=bpy.data.materials[k]; m.use_nodes=True; b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); (v,r,me,l),c=MT[k]; b.inputs['Base Color'].default_value=(*col.get(k,c),1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=me
        if v: b.inputs['Coat Weight'].default_value=1
        if l: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=1.2
    ex=[]; 
    for z in (S['wf'],S['wr']):
        for q in (-1,1): ex.append(cil(z,S['R'],S['R'],q*S['track']-.10,q*S['track']+.10,mat='nero')); ex.append(cil(z,S['R'],S['R']*.66,q*S['track']-.103,q*S['track']+.103,mat='metallo'))
    p=prisma([(-9,-9),(9,-9),(9,9),(-9,9)],'y',-.02,0); [setattr(f,'material_index',ix['targa']) for f in p.data.polygons]; ex.append(p); W=sc.world or bpy.data.worlds.new('w'); sc.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.75,.82,.92,1); W.node_tree.nodes['Background'].inputs[1].default_value=.7
    s=bpy.data.objects.new('sole',bpy.data.lights.new('sole','SUN')); s.data.energy=3; s.data.angle=.05; sc.collection.objects.link(s); s.rotation_mode='QUATERNION'; s.rotation_quaternion=Vector((-.5,-.9,-.35)).to_track_quat('-Z','Y'); c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); c.data.lens=48; sc.collection.objects.link(c); sc.camera=c; c.rotation_mode='QUATERNION'
    for i,d in enumerate((Vector((3.6,1.35,5.2)),Vector((-3.6,1.7,-5.2)),Vector((6.6,1.0,0)))[:2 if PIC else 3]):
        d=d*(S['L']/4.2+.12); t=Vector((0,S['H']*.45,0)); c.location=t+d; f=(t-c.location).normalized(); r=f.cross(Vector((0,1,0))).normalized(); u=r.cross(f); from mathutils import Matrix; c.rotation_quaternion=Matrix((r,u,-f)).transposed().to_quaternion(); sc.render.filepath=f'{OUT}/{nm}_{i}.png'; bpy.ops.render.render(write_still=True)
    for o in ex+[s,c]: bpy.data.objects.remove(o)
def fora(o,T=None,vicino=.025):                                    # sotto i vetri niente lamiera: semplificando, affiorava a chiazze sopra il parabrezza
    from mathutils.bvhtree import BVHTree
    bm=bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); g=ix['vetro']; V=[f for f in bm.faces if f.material_index==g]
    if not V: bm.free(); return
    prima=T is None; T=T or BVHTree.FromPolygons([v.co.copy() for v in bm.verts],[[v.index for v in f.verts] for f in V]); sotto=(lambda p,n: T.ray_cast(p-n*.002,n,vicino)[0] is not None) if prima else (lambda p,n: any(T.ray_cast(p,d*n,vicino)[0] is not None for d in (1,-1)))
    via=[f for f in bm.faces if f.material_index!=g and sotto(f.calc_center_median(),f.normal) and all(sotto(v.co.lerp(f.calc_center_median(),.02 if prima else .3),f.normal) for v in f.verts)]
    bmesh.ops.delete(bm,geom=via,context='FACES'); bm.to_mesh(o.data); bm.free(); return T
def esegui(TUTTE,FILE,STRADA={}):
    pulisci(); tieni=[]; stili={}
    for nm,f in TUTTE.items():
        if SOLO and nm not in SOLO: continue
        for q in list(bpy.data.objects):
            if q not in tieni: bpy.data.objects.remove(q)
        for q in tieni: q.hide_render=True
        A,S=f(); bpy.ops.object.select_all(action='DESELECT')
        for o in A.pezzi: o.select_set(True)
        bpy.context.view_layer.objects.active=A.pezzi[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=o.data.name=nm+'_a'; me=o.data; me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38)); stili[nm]=S
        if FOTO: foto(nm,S)
        def ridotto(k,n):                           # livelli di dettaglio: a da vicino, b e c più leggeri
            b=o.copy(); b.data=o.data.copy(); b.name=b.data.name=nm+'_'+k; bpy.context.scene.collection.objects.link(b)
            T=fora(b) if k!='a' else None
            m=b.modifiers.new('d','DECIMATE'); m.ratio=min(1,n/tri(o)); bpy.context.view_layer.objects.active=b; bpy.ops.object.modifier_apply(modifier='d')
            if T: fora(b,T,.06)                     # la semplificazione può richiudere il foro: ciò che torna davanti al vetro si toglie
            return b
        if nm in STRADA:                            # nel traffico se ne vedono molte insieme
            L=[ridotto(k,n) for k,n in STRADA[nm].items()]; me=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me); o=L[0]; b=L[1]
            for q,k in zip(L,STRADA[nm]): q.name=q.data.name=nm+'_'+k
        else: L=[o,ridotto('b',3600)]
        if not FOTO:
            for q in L:
                for z in L: z.hide_render=z is not q
                cuoci(q)
            for q in L: q.hide_render=True
        print('FATTO',nm,*[tri(q) for q in L],flush=True); tieni+=L
    if not FOTO:
        u=bpy.data.materials.new('u')
        for o in tieni: o.hide_render=False; o.data.materials.clear(); o.data.materials.append(u)
        e=bpy.data.objects.new('stili',None); e['stili']=json.dumps(stili); bpy.context.scene.collection.objects.link(e); bpy.ops.object.select_all(action='SELECT')
        bpy.ops.export_scene.gltf(filepath=f'{OUT}/{FILE}.glb',export_format='GLB',use_selection=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_yup=False,export_animations=False,export_texcoords=False,export_extras=True)
