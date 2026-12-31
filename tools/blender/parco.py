# Parco circolante italiano: modelli CC BY riportati in metri con proporzioni originali (una sola scala, dalla lunghezza vera).
# uso: bl.sh -P parco.py -- <sorgenti> <uscita> [nomi…]   → parco.glb: nome_a (dettaglio) e nome_b (lontano), un atlante solo.
# Restano solo le facce visibili da fuori; le ruote si tolgono (nel gioco sono comuni a tutta la flotta) e se ne misurano raggio e posizione.
import bpy, bmesh, sys, math, json, os, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
a=sys.argv[sys.argv.index('--')+1:]; SRC,OUT=a[:2]; SOLO=a[2:]
# classi: vernice, ruvidità, luce (.5 ant., 1 post.), colore lineare; 'tex' = cella dell'atlante
V=(1,.30,0,(1,1,1)); G=(0,.05,0,(.018,.024,.028)); N=(0,.62,0,(.012,.012,.013)); C=(0,.18,0,(.45,.46,.47)); GR=(0,.5,0,(.12,.12,.125))
FA=(0,.10,.5,(.75,.78,.8)); FR=(0,.12,1,(.42,.012,.012)); AR=(0,.16,0,(.7,.2,.01)); TG=(0,.42,0,(.62,.62,.6)); X=None
LU=(0,.10,.5,(.75,.78,.8)); RU='ruota'   # LU: faro davanti, fanale dietro
def tex(im,masc=None,cella=(341,341),r=.35,**k): return dict(im=im,masc=masc,cella=cella,r=r,**k)
M={ # file, lunghezza vera (m), avanti nel modello Blender, materiali
 'panda':('panda84',3.38,'+x',lambda n,c:V if n in('Material.168','Material.169','Material.151','Material.149','Material.150','Material.152','Material.148') else FA if n in('Material.158','Material.159','Material.017','Material.005') else FR if c[0]>.5 and c[1]<.1 else AR if c[0]>.5 and c[1]<.35 else N),
 'cinquecento':('z_500a',3.546,None,{'Car_Paint':V,'Glass_Windscreen':G,'Chrome':C,'Glass':FA,'Glass_Red':FR,'Red_Chrome':FR,'Abarth_Logo':X,'Logo500_Back':X,'Satin_Metal':C,'Seat':X}),
 'golf':('z_golf32',4.149,None,{'Paint2':V,'Paint':V,'Glass':G,'GlassTinted':G,'GlassHeater':G,'BlackGloss':N,'GlassTaillight':FR,'TaillightInside':FR,'TaillightRedDeep':FR,'GlassHeadlight':FA,'Chrome':C,'GlassTaillightAmber':AR,'TaillightAmber':AR,'FrontBumper':N,'LicenseYellow':TG,'LicenseWhite':TG,'Mirror':C,'RedStripes':FR}),
 'punto':('punto95',3.77,None,{'gt_body':tex('Image_15','sat',(682,682)),'gt_windows':G,'gt_details':N,'gt_shadow':X,'gt_black':N,'gt_license':TG,'Hemi.001':tex('Image_13',None,(341,341),.12,luci=1)}),
 'suv':('dz_urban10',4.315,None,{'dust_body':V,'dust_bottom':N,'dust_glass':G,'dust_glass_rim':N,'dust_void':N,'dust_headlights':tex('Image_1',None,(341,341),.12,luci=1)}),
 'p208':('p208',4.055,None,{'Scene_-_Root':tex('Image_0','sat',(682,682),.25)}),
 'renegade':('renegade',4.236,None,{'car_jeep':tex('Image_0','lum',(682,682),.3),'FrontCol':N}),
 'smart':('dz_compact07',2.695,None,{'w451_body':V,'w451_body.001':N,'w451_bottom':N,'w451_bottom.001':N,'w451_glass':G,'w451_glass_secondary':G,'w451_void':N,'w451_lights':tex('Image_1',None,(341,341),.12,luci=1)}),
 'duster':('duster_a',4.315,None,{'varnish':V,'glass':G,'black_plastic':N,'chrome':C,'metal':C,'metal_dark':N,'brakelights_red':FR,'front_lamps':FA,'blinker_lamps':AR,'back_blinkers':AR,'rearlights_white':TG,'panel':N,'mirror_left':C,'mirror_right':C,'sits_leather':X,'interior':X,'brakes':X}),
 'focus':('z_focus',4.362,None,lambda n,c:V if n.startswith(('body','Color_C')) else G if n.startswith(('glass','black_glass')) else FR if 'glass_red' in n else FA if 'glass_cle' in n or n.startswith('reflector') else C if n.startswith('chrome') else X if n.startswith(('leather','bump','headliner','gauge','digital','textured','mottled')) else N),
 # aggiunte a fine dicembre 2026: carrozzerie vere del parco italiano (Objaverse, CC BY; elenco in CREDITS.md)
 'p206':('p206_classi',3.835,None,{'vernice':V,'vetro':G,'gomma':N,'nero':N,'cromo':C,'faro':FA,'fanale':FR,'targa':TG,'ruota':RU}),   # da p206_classi.py
 'pandanuova':('panda16_classi',3.653,None,{'vernice':V,'vetro':G,'gomma':N,'nero':N,'cromo':C,'faro':FA,'fanale':FR,'targa':TG,'ruota':RU}),   # da panda16_classi.py
 'uno':('cf685e42',3.69,None,{'Material.004':tex('Image_0','lum',(682,682),.35),'Material.002':N,'Wheel':RU,'Material.006':G}),
 'c1':('334053c2',3.435,None,{'Tire':RU,'BrightRedTricoat_840978':V,'Steel_Rough':RU,'Chrome_Polished_4':C,'Hard_Shiny_Plastic_Red_2':FR,'Glass_Cubes_White':FA,'Glass_Basic_Grey':G,'Glass_Basic_Black':G,'Glass_Ridges_Black_1':FR}),
 'giulietta':('32a03e40',4.351,None,{'polished_aluminum228233237':RU,'gloss_red12533':V,'chromium_plate163170173':C,'tire_tread255255255':RU,'tire_tread255255255_0':G,'candy_apple_red25500':FR,'red_high_gloss_plastic1772525':FR,'color202209238':TG,'gloss_blue167185245':FA,'polished_gold255206127':FA}),
 'a4':('2f6aea14',4.479,None,{'hull.001':tex('Image_5','sat',(682,682),.3),'Interior.001':X,'Car_Rim.001':RU,'wheel.001':RU,'Glass.001':G,'Car_extra_parts.001':N}),
 'e90':('28f0bc2f',4.52,None,{'velg':RU,'material_0':V,'Text__0':X,'Material.006':C,'glass':G}),
 'k11':('7b23a6f6',3.72,None,{'Material.001':V,'Material.004':FA,'Material.002':G,'Material.013':C,'Material.006':C,'Material.009':RU,'Material.007':RU,'Material.005':FR,'Material.019':AR}),
 'micra':('66aa00a8',3.991,None,{'alloy':RU,'alloy_insert':RU,'wheelgroup':RU,'Interior':X,'material':V,'Chromes':C,'LightGlass':FA,'LightGlassRed':FR,'Lights':FA,'light_rear':FR,'Glass_Tinted':G,'Glass_Dark':G,'Glass':G,'GlassClear':G,'light_chev':FA,'light_fog':FA,'light_orange':AR,'ground_occlu':X}),
 'familiare':('c14f271c',4.774,None,{'.002':V,'material':C,'.007':G,'.003':FR,'.004':G,'material_0':GR}),
 'clio':('f9a26326',3.773,None,{'mat19':V,'mat8':RU,'mat0':G,'mat25':AR,'mat5':FR,'mat13':FR,'mat23':FA,'mat16':FA,'mat11':C}),
 'sportage':('f15205a4',4.44,None,{'ethihad_gold':RU,'Zchrome_matte_DARK':GR,'chrome_shiny':C,'Zchrome_matte1':C,'Wheel':RU,'Body_1':V,'Translucent_Glass_Gray':FR,'Glass_lights':FA,'window_glass':G,'lamp__car':FA,'motor_3':C}),
 'astra':('d76ad5a0',4.466,None,{'bodypaint':V,'aluminum':RU,'calipers':RU,'brake_disk':RU,'chrome':C,'red_chrome':FR,'red_glass':FR,'glass':FA,'windshilds':G,'20_-_Default22':X,'20_-_Default':GR}),
 'milano':('122a22d2',3.73,None,{'UCB_BOTTOM':N,'body':V,'GEN4DR_INTERIOR':X,'RB3_StampedEuro_chrome':RU,'UCB_GLASS_CLEAN':G,'krmlgtbdy85_headlights':LU,'GENERIC_BADGES':X,'Numberplates':TG}),
 'ace':('055ff8a2',4.05,None,{'MODERNHATCH_body':tex('Image_0','lum',(682,682),.3),'MODERNHATCH_INTERIOR':X,'GLASS':G}),
 # due ruote in sosta: ruote comprese, nessuna animazione
 'vespa':('z_vespa',1.77,'fermo',{'material':V,'chrome':C,'Material_71':C,'Material_72':C,'GRIS_TEST':GR,'material_5':GR,'Material_84':FR,'Material_85':FA}),
 'scooter':('z_genio',1.87,'fermo',{'GenioCBS_u1_v1':tex('Image_0',None,(682,682),.4)}),
 'ciclomotore':('z_si',1.66,'fermo',{'Piaggio_SI':tex('Image_1',None,(682,682),.4),'Wheels':GR}),
 'furgone':('ducato',4.963,None,{'varnish':V,'glass':G,'black_plastic':N,'black_plastic.001':N,'chrome':C,'chrome.001':C,'metal':C,'brakelights_red':FR,'front_lamps':FA,'blinker_lamps':AR,'back_blinkers':AR,'rearlights_white':TG,'panel':N,'mirror_right':C,'mirror_left':C}),
}
ZONA_FANALI={'e90':(.42,.6,.98),'uno':(.5,.55,1.0),'duster':(.55,.7,1.25)}; SALDA={'giulietta':.004}
AT=np.zeros((2048,2048,4),np.float32); AT[...,3]=.1; AT[:8,:8]=1; info={}; tieni=[]; celle={}
SCAF=[(683*a,683*b,682,682) for a in range(3) for b in range(3) if a or b]+[(342,0,341,341),(0,342,341,341),(342,342,341,341)]  # x y w h liberi
def pix(i,w,h):
    s=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(s); s=s.reshape(i.size[1],i.size[0],4); H,W=s.shape[:2]; o=0
    for j in range(2):
        for k in range(2): o=o+s[np.ix_(((np.arange(h)+(j+.5)/2)/h*H).astype(int),((np.arange(w)+(k+.5)/2)/w*W).astype(int))]
    return o/4
def cella(nm,t):
    k=(nm,t['im'])
    if k in celle: return celle[k]
    i=next(i for i,c in enumerate(SCAF) if c[2:]==t['cella']); x,y,w,h=SCAF.pop(i); p=pix(bpy.data.images[t['im']],w,h); rgb=p[...,:3].copy(); mx=rgb.max(2); mn=rgb.min(2)
    if t['masc']=='sat': m=np.clip(((mx-mn)/np.maximum(mx,.02)-.36)/.2,0,1)*np.clip((mx-.05)/.08,0,1)*(rgb[...,1]>rgb[...,0]*.35)
    elif t['masc']=='lum': m=np.clip((mx-.55)/.2,0,1)*(mx-mn<.12)
    else: m=mx*0
    if t['masc']: L=np.clip(mx/np.percentile(mx[m>.9],80),0,1)[...,None]; rgb=m[...,None]*L+(1-m[...,None])*rgb
    AT[y:y+h,x:x+w,:3]=rgb; AT[y:y+h,x:x+w,3]=.1+.9*m; celle[k]=(x,y,w,h); return celle[k]
def tri(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
sc=None
for nm,(f,LV,tipo,MT) in M.items():
    if SOLO and nm not in SOLO: continue
    for o in list(bpy.data.objects):
        if o not in tieni: bpy.data.objects.remove(o)
    for b in (bpy.data.materials,bpy.data.images):
        for q in list(b): b.remove(q)
    if sc is None: bpy.ops.wm.read_factory_settings(use_empty=True)
    prima=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{SRC}/{f}.glb'); sc=bpy.context.scene; O=[o for o in bpy.data.objects if o not in prima and o.type=='MESH']
    if sum(tri(o) for o in O)>150000: # modelli molto fitti: prima si alleggeriscono i pezzi singoli
        for o in O:
            o.data=o.data.copy(); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=max(o.data.vertices[0].co.length*0,1e-5*max((max(abs(c) for c in v.co) for v in o.data.vertices),default=1))); bm.to_mesh(o.data); bm.free(); n=tri(o); k=.06 if any(m and m.name.startswith(('Tyre','Lock','Brake','Rims')) for m in o.data.materials) else .3
            if n>1500: m=o.modifiers.new('d','DECIMATE'); m.ratio=k; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d')
    # tutto in un'unica rete di triangoli: posizione, classe, uv d'atlante, colore
    P=[];F=[];K=[];U=[];S=[]; nv=0; usate={}
    for o in O:
        me=o.data; me.calc_loop_triangles(); W=np.array(o.matrix_world); v=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3)@W[:3,:3].T+W[:3,3]
        if nm=='p208' and False: continue
        uv=None
        if me.uv_layers: uv=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
        fl=np.linalg.det(W[:3,:3])<0
        for t in me.loop_triangles:
            m=o.material_slots[t.material_index].material if o.material_slots else None; n=m.name if m else ''
            if n not in usate:
                b=[x for x in (m.node_tree.nodes if m else []) if x.type=='BSDF_PRINCIPLED']; c=tuple(b[0].inputs['Base Color'].default_value[:3]) if b else (0,0,0)
                q=MT(n,c) if callable(MT) else MT.get(n,N if not (n.lower().startswith(('tyre','wheel','brake','rim','lock','gt_tire','gt_rim','tier','wx220','metal.001','metal_dark'))) else 'ruota'); usate[n]=q
            q=usate[n]
            if q is X: continue
            q_=q
            i=list(t.vertices); l=list(t.loops)
            if fl: i.reverse(); l.reverse()
            F.append([x+nv for x in i]); K.append(n); U.append(uv[l] if uv is not None else np.zeros((3,2)))
        P.append(v); nv+=len(v)
    P=np.concatenate(P); F=np.array(F); U=np.array(U); K=np.array(K,object); B=lambda s:(P[F[s].ravel()].min(0),P[F[s].ravel()].max(0))
    if nm=='p208': # due auto nel file: si tiene quella di sinistra
        c=P[F].mean(1); d=int(np.argmax([np.ptp(c[:,0]),np.ptp(c[:,1])])) ; 
        # le parti si dividono con il vuoto maggiore lungo x e lungo y
        best=None
        for ax in(0,1):
            s=np.sort(c[:,ax]); g=np.diff(s); i=int(np.argmax(g)); best=max(best or (0,),(g[i],ax,(s[i]+s[i+1])/2))
        k=c[:,best[1]]<best[2]; F,U,K=F[k],U[k],K[k]
    if nm=='scooter': # la scansione ha la pedana di posa: si taglia al piano su cui poggiano le ruote
        q=P[F]; n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); A=np.linalg.norm(n,axis=1)/2; su=n[:,2]>1.8*A; zc=q[:,:,2].mean(1); h=np.ptp(P[:,2]); W_,E_=np.histogram(zc[su],bins=120,range=(P[:,2].min(),P[:,2].min()+h*.35),weights=A[su]); zt=E_[int(W_.argmax())+1]+h*.006
        c3=q.mean(1); g=su&(abs(zc-zt)<h*.05)
        for _ in range(6): w,*_r=np.linalg.lstsq(np.c_[c3[g][:,:2],np.ones(g.sum())],c3[g][:,2],rcond=None); dz=c3[:,2]-c3[:,:2]@w[:2]-w[2]; g=su&(abs(dz)<h*.02)
        g=(q[:,:,2]-q[:,:,:2]@w[:2]-w[2]).min(1)>h*.012; F,U,K=F[g],U[g],K[g]
        T=F.copy(); lb=np.arange(len(P)) # resta solo il pezzo connesso più grande: lo scooter
        _,iv=np.unique(np.round(P/(h*1e-4)).astype(np.int64),axis=0,return_inverse=True); T=iv.ravel()[F]; lb=np.arange(T.max()+1)
        while True:
            m=lb[T].min(1); Q=lb.copy(); [np.minimum.at(Q,T[:,j],m) for j in range(3)]; Q=Q[Q]
            if (Q==lb).all(): break
            lb=Q
        L_=lb[T[:,0]]; g=L_==np.bincount(L_).argmax(); F,U,K=F[g],U[g],K[g]; print('  pedana tolta, restano',len(F))
    lo,hi=B(slice(None)); e=hi-lo; ax=0 if e[0]>e[1] else 1; s=LV/e[ax]; P=(P-[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]])*s
    if ax==0: P=np.c_[P[:,1],-P[:,0],P[:,2]]
    # parti staccate (vertici coincidenti uniti)
    _,inv=np.unique(np.round(P/.0008).astype(np.int64),axis=0,return_inverse=True); inv=inv.ravel(); R=np.arange(inv.max()+1); T=inv[F]
    while True: # etichette minime propagate
        m=R[T].min(1); Q=R.copy(); [np.minimum.at(Q,T[:,j],m) for j in range(3)]; Q=Q[Q]
        if (Q==R).all(): break
        R=Q
    lab=R[T[:,0]]; ids=np.unique(lab); bb={i:B(lab==i) for i in ids}
    # ruote: pneumatici = parti che toccano terra, larghe <35 cm e circolari
    if nm=='scooter': g=np.isin(lab,[i for i in ids if (lab==i).sum()>60]); F,U,K,lab=F[g],U[g],K[g],lab[g]
    fermo=tipo=='fermo'; pn=[]
    for i,(l,h) in bb.items():
        d=h-l
        if l[2]<.06 and .42<d[2]<.85 and abs(d[1]-d[2])<.07*d[2]+.01 and d[0]<.36: pn.append(((l+h)/2,d[2]/2))
    mozzi={}
    for c,r in pn:
        q=(c[0]>0,c[1]>0); 
        if q not in mozzi or r>mozzi[q][1]: mozzi[q]=(c,r)
    if not fermo and len(mozzi)<2:              # ruote in tanti pezzi: si misurano dalle facce già segnate come ruota
        q=P[F[np.array([usate[k]=='ruota' for k in K])]].reshape(-1,3)
        if len(q):
            mozzi={}
            for a in (0,1):
                for b_ in (0,1):
                    w=q[((q[:,0]>0)==a)&((q[:,1]>0)==b_)]
                    if len(w): mozzi[(a,b_)]=((w.min(0)+w.max(0))/2,np.ptp(w[:,2])/2)
    print('AUTO',nm,'dim',(e*s).round(2) if ax else (e[[1,0,2]]*s).round(2),'pneumatici',len(pn),'mozzi',len(mozzi)); assert fermo or len(mozzi)>=2,(nm,[(b[0].round(2).tolist(),b[1].round(2).tolist()) for b in bb.values() if b[0][2]<.05][:12])
    if fermo: mozzi={0:(np.zeros(3),0.)}
    Rr=float(np.mean([r for _,r in mozzi.values()])); ya=sorted({round(float(c[1]),3) for c,_ in mozzi.values()}); tk=float(np.mean([abs(c[0]) for c,_ in mozzi.values()])); y0,y1=ya[0],ya[-1]
    via=np.zeros(len(F),bool)
    for i,(l,h) in bb.items():
        c=(l+h)/2
        for y in(y0,y1):
            if math.hypot(max(abs(l[1]-y),abs(h[1]-y)),0)<Rr*1.06 and max(abs(l[2]-Rr),abs(h[2]-Rr))<Rr*1.06 and abs(c[0])>tk-.22: via|=lab==i
    via|=np.array([usate[k]=='ruota' for k in K])
    if fermo: via[:]=False
    if not fermo:
        ye=np.abs(P[F][:,:,1]).max(); tolti=0
        for i,(l,h) in bb.items():
            c=(l+h)/2; d=h-l; g=lab==i; q=usate[K[np.argmax(g)]]
            if abs(c[1])>ye-.55 and max(d)<.24 and .35<c[2]<1.25 and abs(c[0])<(.13 if q is not C else .62) and q not in (FA,FR,AR,LU,G,TG) and min(d)<.05: via|=g; tolti+=1
        print('  stemmi e scritte tolti',tolti)
    if not fermo:                               # stemmi tondi a metà muso o coda; targhe di qualunque tinta: bianche
        for i,(l,h) in bb.items():
            c=(l+h)/2; d=h-l
            if abs(c[0])>.03 or abs(c[1])<ye-.45 or not .3<c[2]<1.2: continue
            if .06<d[0]<.17 and abs(d[0]-d[2])<.045 and d[1]<.12: via|=lab==i
            elif .27<d[0]<.56 and .085<d[2]<.145 and d[1]<.06: K[lab==i]='TARGA'
    usate['TARGA']=TG; usate['VERNICE_']=V; usate['FANALE_']=FR
    F,U,K=F[~via],U[~via],K[~via]
    # avanti = -Y: il parabrezza sta più in basso davanti; si decide dal baricentro dei vetri rispetto alla metà (muso più lungo) e si forza se serve
    vet=np.array([usate[k] is G for k in K]); luciF=np.array([usate[k] is FA for k in K]); luciR=np.array([usate[k] is FR for k in K]); cy=P[F].mean(1)[:,1]
    dav=-1 if (cy[luciF].mean() if luciF.any() else 0)<(cy[luciR].mean() if luciR.any() else 0) else 1
    if not (luciF.any() and luciR.any()): dav={'punto':-1,'suv':1,'familiare':1,'p208':-1,'renegade':-1,'smart':1}.get(nm,-1)
    dav=int(os.environ.get('GIRA_'+nm,dav))
    if dav>0: P[:,:2]*=-1; y0,y1=-y1,-y0
    q=P[F].mean(1); ye=P[F][:,:,1].max()          # muso verso -Y: correzioni per zona dove il modello di partenza sbaglia
    if nm in ZONA_FANALI: a,z0,z1=ZONA_FANALI[nm]; g=(q[:,1]>ye-.42)&(abs(q[:,0])>a)&(q[:,2]>z0)&(q[:,2]<z1)&np.array([usate[k] in (N,G) if not isinstance(usate[k],dict) else False for k in K]); K[g]='FANALE_'; print('  fanali rifatti',g.sum())
    if nm=='punto': g=(K=='gt_body')&(q[:,1]>ye-.5)&((q[:,2]<.60)|(abs(q[:,0])<.60)&(q[:,2]<.92)); K[g]='VERNICE_'
    if nm=='renegade': g=(K=='car_jeep')&(abs(q[:,0])<.2)&(q[:,2]>.93)&(q[:,1]<P[F][:,:,1].min()+.4)|(K=='car_jeep')&(abs(q[:,0])<.42)&(q[:,2]>.93)&(q[:,2]<1.12)&(q[:,1]>ye-.3); K[g]='VERNICE_'
    if nm=='panda': # il modello non ha vetri: si chiude l'abitacolo con l'involucro convesso dei montanti
        q=np.array([usate[k] is V for k in K]); j=np.unique(F[q]); j=j[(P[j,2]>.84)&(P[j,1]>-.86)]; bm=bmesh.new(); c=P[j].mean(0); [bm.verts.new(tuple((p-c)*(.97,.985,.93)+c-(0,0,.03))) for p in P[j]]; h=bmesh.ops.convex_hull(bm,input=bm.verts); bmesh.ops.triangulate(bm,faces=bm.faces); bm.verts.index_update(); nv=len(P); P=np.r_[P,[v.co[:] for v in bm.verts]]; f_=np.array([[v.index+nv for v in f.verts] for f in bm.faces]); F=np.r_[F,f_]; U=np.r_[U,np.zeros((len(f_),3,2))]; K=np.r_[K,np.array(['vetro']*len(f_),object)]; usate['vetro']=G; bm.free()
    # visibilità dall'esterno: raggi dal centro della faccia verso l'esterno
    bv=BVHTree.FromPolygons([tuple(p) for p in P],[tuple(int(i) for i in t) for t in F]); D=[]
    for i in range(90):
        z=1-(i+.5)/90*1.25; r=math.sqrt(1-z*z); t=i*2.39996; D.append(Vector((r*math.cos(t),r*math.sin(t),z)))
    vis=np.zeros(len(F),bool); gira=np.zeros(len(F),bool)
    for i,t in enumerate(F):
        p=[Vector(P[j]) for j in t]; c=(p[0]+p[1]+p[2])/3; n=(p[1]-p[0]).cross(p[2]-p[0])
        if n.length<1e-10: continue
        n.normalize(); pos=neg=0
        for d in D:
            k=d.dot(n)
            if abs(k)<.08: continue
            if bv.ray_cast(c+d*.004,d,12)[0] is None:
                if k>0: pos+=1
                else: neg+=1
        vis[i]=pos+neg>1; gira[i]=neg>pos
    F[gira]=F[gira][:,::-1]; U[gira]=U[gira][:,::-1]; F,U,K=F[vis],U[vis],K[vis]
    # una rete per materiale, saldata e poi semplificata
    parti=[]
    for n in dict.fromkeys(K):
        q=usate[n]; s_=K==n; f_=F[s_]; u_=U[s_]; j,iv=np.unique(f_,return_inverse=True); me=bpy.data.meshes.new(n); me.from_pydata(P[j].tolist(),[],iv.reshape(-1,3).tolist()); ul=me.uv_layers.new(name='UVMap')
        if isinstance(q,dict):
            x,y,w,h=cella(nm,q); uu=u_.reshape(-1,2)%1.0; uu=np.clip(uu,.002,.998)*[w,h]+[x,y]; r=q['r']; col=(1,1,1); ver=1 if q['masc'] else 0
        else: uu=np.full((len(f_)*3,2),4.); ver,r,luc,col=q
        if len(me.loops)!=len(uu): print('  facce perse',n,len(me.loops),len(uu)); uu=uu[:len(me.loops)]
        ul.data.foreach_set('uv',(uu/2048).astype(np.float32).ravel())
        k1=me.color_attributes.new('K','FLOAT_COLOR','POINT'); k2=me.color_attributes.new('T','FLOAT_COLOR','POINT')
        for v in me.vertices:
            lz=luc if not isinstance(q,dict) else ((.5 if v.co.y<0 else 1) if q.get('luci') else 0); dietro=(nm=='cinquecento' and q is FA or q is LU) and v.co.y>0; k1.data[v.index].color=(ver,r,1 if dietro else lz,1); k2.data[v.index].color=(*(FR[3] if dietro else col),1)
        o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); parti.append(o)
        bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=SALDA.get(nm,.0012)); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=.0005); bm.to_mesh(me); bm.free()
    def versione(suff,tot):
        L=[]; A={o:sum(p.area for p in o.data.polygons) for o in parti}; tt=sum(tri(o) for o in parti); at=sum(A.values()); k=min(1,tot/tt)
        for o in parti:
            if suff=='_c' and A[o]<.008*at: continue   # da lontano i pezzetti non si vedono
            c=o.copy(); c.data=o.data.copy(); sc.collection.objects.link(c); n=tri(c); vuoi=max(12,tot*(.5*A[o]/at+.5*n/tt) if suff!='_c' else tot*A[o]/at)
            if n>vuoi: m=c.modifiers.new('d','DECIMATE'); m.ratio=vuoi/n; bpy.context.view_layer.objects.active=c; bpy.ops.object.modifier_apply(modifier='d')
            L.append(c)
        bpy.ops.object.select_all(action='DESELECT'); [c.select_set(True) for c in L]; bpy.context.view_layer.objects.active=L[0]
        if len(L)>1: bpy.ops.object.join()
        c=L[0]; c.name=c.data.name=nm+suff; c.data.shade_smooth(); m=c.modifiers.new('w','EDGE_SPLIT'); m.split_angle=math.radians(38); bpy.ops.object.modifier_apply(modifier='w'); return c
    C_=versione('_c',220 if fermo else 600); A_,B_=versione('_a',4000 if fermo else 9000),versione('_b',1000 if fermo else 2600); [bpy.data.objects.remove(o) for o in parti]; tieni+=[A_,B_,C_]
    z=np.array([v.co[:] for v in A_.data.vertices]); lo,hi=z.min(0),z.max(0)
    info[nm]=dict(L=round(float(hi[1]-lo[1]),3),W=round(float(hi[0]-lo[0]),3),H=round(float(hi[2]),3),R=round(Rr,3),wf=round(-y0,3),wr=round(-y1,3),track=round(tk,3),**({'fermo':1} if fermo else {})); print('  ',info[nm],'tri',tri(A_),tri(B_),tri(C_),'davanti',dav)
for i in list(bpy.data.images): bpy.data.images.remove(i)
i=bpy.data.images.new('parco_atlante',2048,2048,alpha=True); i.alpha_mode='CHANNEL_PACKED'; i.pixels.foreach_set(np.clip(AT,0,1).ravel()); i.filepath_raw=f'{OUT}/parco_atlante.png'; i.file_format='PNG'; i.save(); i.pack()
m=bpy.data.materials.new('parco'); m.use_nodes=True; t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=i; b=m.node_tree.nodes['Principled BSDF']; m.node_tree.links.new(t.outputs[0],b.inputs[0]); m.node_tree.links.new(t.outputs[1],b.inputs['Alpha'])
for o in list(bpy.data.objects):
    if o not in tieni: bpy.data.objects.remove(o)
for o in tieni: o.data.materials.clear(); o.data.materials.append(m)
# il gioco legge K (vernice, ruvidità, luce) dal colore 0 e la tinta fissa T dal colore 1
tieni[0]['stili']=json.dumps(info); bpy.ops.object.select_all(action='SELECT')
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/parco.blend')
bpy.ops.export_scene.gltf(filepath=f'{OUT}/parco.glb',export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_extras=True,use_selection=True,export_animations=False)
print('FATTO')
