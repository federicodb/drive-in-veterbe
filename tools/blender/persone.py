# Persone contemporanee: corpo e abiti MakeHuman/MPFB (CC0), animazioni Universal Animation Library (CC0).
# uso: bl.sh -P tools/blender/persone.py -- <cartella risorse MH> <UAL.gltf> <cartella uscita> [nome]
# Ogni persona: una sola maglia per livello di dettaglio, un atlante colore + normali, 53 ossa (dita comprese), clip in loco.
import bpy, sys, os, json, math, numpy as np
from mathutils import Vector, Matrix, Quaternion
from bl_ext.user_default.mpfb.services.humanservice import HumanService
A=sys.argv[sys.argv.index('--')+1:]; MH,UAL,OUT=A[:3]; ONLY=A[3] if len(A)>3 else None
SYS=MH+'/makehuman_system_assets/'; C=SYS+'clothes/'; SH=MH+'/shirts01/clothes/'; PA=MH+'/pants01/clothes/'; H=SYS+'hair/'
def race(c=1.,a=0.,s=0.): return dict(caucasian=c,african=a,asian=s)
P={ # età: .5=25 anni, .75≈50, 1=90
 'uomo1': dict(g=1,age=.53,mus=.60,w=.47,h=.56,pr=.75,skin='young_caucasian_male',a=[C+'male_casualsuit05'],shoe='shoes05',hair='short02',brow='eyebrow001',px=2048),
 'uomo2': dict(g=1,age=.68,mus=.5,w=.62,h=.50,pr=.5,skin='middleage_caucasian_male',a=[SH+'toigo_fisherman_sweater',PA+'toigo_wool_pants'],shoe='shoes01',hair='short04',brow='eyebrow006',px=1024),
 'uomo3': dict(g=1,age=.86,mus=.42,w=.60,h=.44,pr=.45,skin='old_caucasian_male',a=[C+'male_casualsuit03'],shoe='shoes03',hair='short04',brow='eyebrow006',px=1024),
 'uomo4': dict(g=1,age=.5,mus=.6,w=.45,h=.6,pr=.7,race=race(0,1),skin='young_african_male',a=[SH+'namuhekam_male_polo_shirt',C+'male_casualsuit06#sotto'],shoe='shoes06',hair='afro01',brow='eyebrow001',px=1024),
 'donna1':dict(g=0,age=.5,mus=.5,w=.45,h=.52,pr=.75,skin='young_caucasian_female',a=[SH+'toigo_fisherman_sweater',C+'female_casualsuit01#sotto'],shoe='shoes05',hair='ponytail01',brow='eyebrow009',px=1024),
 'donna2':dict(g=0,age=.68,mus=.45,w=.58,h=.48,pr=.55,skin='middleage_caucasian_female',a=[C+'female_elegantsuit01'],shoe='shoes04',hair='bob02',brow='eyebrow009',px=1024),
 'uomo5': dict(g=1,age=.93,mus=.38,w=.50,h=.40,pr=.42,skin='old_caucasian_male',a=[C+'male_elegantsuit01'],shoe='shoes01',hair='short03',brow='eyebrow006',px=1024),
 'uomo6': dict(g=1,age=.36,mus=.45,w=.42,h=.50,pr=.62,skin='young_caucasian_male2',a=[SH+'elvs_crude_t-shirt_male',PA+'cortu_jeans_shorts'],shoe='shoes05',hair='short01',brow='eyebrow001',px=1024),
 'uomo7': dict(g=1,age=.62,mus=.62,w=.58,h=.52,pr=.55,race=race(.2,0,.8),skin='middleage_asian_male',a=[C+'male_worksuit01'],shoe='shoes02',hair='short02',brow='eyebrow001',px=1024),
 'donna3':dict(g=0,age=.92,mus=.38,w=.60,h=.36,pr=.42,skin='old_caucasian_female',a=[C+'female_casualsuit02'],shoe='shoes04',hair='bob01',brow='eyebrow009',px=1024),
 'donna4':dict(g=0,age=.37,mus=.45,w=.42,h=.46,pr=.68,skin='young_caucasian_female2',a=[SH+'joepal_crude_t-shirt_female',PA+'cortu_cargo_pants'],shoe='shoes05',hair='long01',brow='eyebrow009',px=1024),
 'donna5':dict(g=0,age=.5,mus=.6,w=.42,h=.55,pr=.7,race=race(.1,.9),skin='young_african_female',a=[C+'female_sportsuit01'],shoe='shoes06',hair='braid01',brow='eyebrow009',px=1024),
}
CLIP={'fermo':'Idle_Loop','passo':'Walk_Loop','corsa':'Jog_Fwd_Loop','scatto':'Sprint_Loop','aria':'Jump_Loop','parla':'Idle_Talking_Loop','seduto':'Sitting_Idle_Loop','guida':'Driving_Loop'}
BM={'pelvis':'DEF-hips','spine_01':'DEF-spine.001','spine_02':'DEF-spine.002','spine_03':'DEF-spine.003','neck_01':'DEF-neck','head':'DEF-head'}
for s,S in (('l','L'),('r','R')):
    for t,b in dict(clavicle='shoulder',upperarm='upper_arm',lowerarm='forearm',hand='hand',thigh='thigh',calf='shin',foot='foot',ball='toe').items(): BM[f'{t}_{s}']=f'DEF-{b}.{S}'
    for t,b in dict(index='f_index',middle='f_middle',ring='f_ring',pinky='f_pinky',thumb='thumb').items():
        for i in '123': BM[f'{t}_0{i}_{s}']=f'DEF-{b}.0{i}.{S}'

def img(path,cs=True):
    if not path or not os.path.exists(path): return None
    i=bpy.data.images.load(path); w,h=i.size; a=np.empty(w*h*4,np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(h,w,4)
def crop(a,u0,v0,u1,v1,w,h,rem=None):
    H_,W_=a.shape[:2]; n=max(1,int(min((u1-u0)*W_/w,(v1-v0)*H_/h)+.5)); o=np.zeros((h,w,4),np.float32)
    for j in range(n):
        for i in range(n):
            x=((u0+(np.arange(w)+(i+.5)/n)/w*(u1-u0))*W_).astype(int)%W_; y=((v0+(np.arange(h)+(j+.5)/n)/h*(v1-v0))*H_).astype(int)%H_
            o+=a[np.ix_(y,x)]
    return o/(n*n)
def mhmat(d):
    if '/eyes/' in d: d=os.path.dirname(d)+'/materials'
    f=sorted((x for x in os.listdir(d) if x.endswith('.mhmat')),key=lambda x:x!='brown.mhmat')[0]; r={}
    for l in open(d+'/'+f,errors='ignore'):
        q=l.split(None,1)
        if len(q)==2: r[q[0]]=q[1].strip()
    g=lambda k: os.path.join(d,r[k]) if k in r else None
    def find(s): 
        m=[x for x in os.listdir(d) if s in x.lower() and x.lower().endswith('.png')]; return d+'/'+m[0] if m else None
    return dict(col=g('diffuseTexture'),nor=g('normalmapTexture') or find('norm'),ao=find('_ao'))
def comps(me):
    p=list(range(len(me.vertices)))
    def f(i):
        while p[i]!=i: p[i]=p[p[i]]; i=p[i]
        return i
    for e in me.edges: p[f(e.vertices[0])]=f(e.vertices[1])
    return [f(i) for i in range(len(p))]

def build(name,q):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    import addon_utils; addon_utils.enable('bl_ext.user_default.mpfb')
    sc=bpy.context.scene
    body=HumanService.create_human(macro_detail_dict=dict(gender=q['g'],age=q['age'],muscle=q['mus'],weight=q['w'],height=q['h'],proportions=q['pr'],cupsize=.45,firmness=.55,race=q.get('race',race())),scale=.1)
    rig=HumanService.add_builtin_rig(body,'game_engine')
    parts=[(body,'pelle',SYS+'skins/'+q['skin'],0)]
    def add(d,typ,cls):
        f=[x for x in os.listdir(d) if x.endswith('.mhclo')][0]
        o=HumanService.add_mhclo_asset(d+'/'+f,body,asset_type=typ,subdiv_levels=0,material_type='NONE'); parts.append((o,cls,d,0)); return o
    for i,a in enumerate(q['a']): add(a.split('#')[0],'Clothes','abito%d'%i+('#' if '#' in a else ''))
    add(C+q['shoe'],'Clothes','scarpe'); add(H+q['hair'],'Hair','capelli'); add(SYS+'eyes/low-poly','Eyes','occhi'); add(SYS+'eyebrows/'+q['brow'],'Eyebrows','ciglia')
    px=q['px']; two=len(q['a'])>1
    R={'abito0':(0,0,.5,.5 if two else 1),'abito1':(0,.5,.5,.5),'testa':(.5,0,.5,.5),'capelli':(.5,.5,.25,.25),'scarpe':(.75,.5,.25,.25),'manoL':(.5,.75,.2,.125),'manoR':(.5,.875,.2,.125),
       'occhi':(.7,.75,.12,.12),'ciglia':(.82,.75,.18,.06),'gambaL':(.7,.875,.12,.125),'gambaR':(.82,.875,.12,.125)}
    col=np.zeros((px,px,4),np.float32); col[...,3]=1; col[...,:3]=.3; nor=np.zeros((px,px,4),np.float32); nor[...]=(.5,.5,1,1)
    dg=bpy.context.evaluated_depsgraph_get(); out=[]
    waist=rig.data.bones['spine_01'].head_local.z
    for o,cls,d,_ in parts:
        for m in o.modifiers:
            if m.type=='ARMATURE': m.show_viewport=False
            if m.type=='SUBSURF': m.show_viewport=False
    dg.update()
    for o,cls,d,_ in parts:
        gn=[g.name for g in o.vertex_groups]; ev=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(ev,preserve_all_data_layers=True,depsgraph=dg); me.transform(o.matrix_world)
        n=bpy.data.objects.new(cls,me); sc.collection.objects.link(n)
        for g in gn: n.vertex_groups.new(name=g)
        half=cls.endswith('#'); cls=cls.rstrip('#')
        if half: # solo i pantaloni di un completo
            co=comps(me); z={}
            for v in me.vertices: z.setdefault(co[v.index],[]).append(v.co.z)
            keep={k for k,l in z.items() if sum(l)/len(l)<waist-.05}
            import bmesh; bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
            bmesh.ops.delete(bm,geom=[v for v in bm.verts if co[v.index] not in keep],context='VERTS'); bm.to_mesh(me); bm.free(); print('metà',len(z),len(keep),len(me.vertices))
        import bmesh
        if cls=='abito0' and two: # la maglia sta sopra ai pantaloni: orlo allargato
            zl=min(v.co.z for v in me.vertices); nn=[v.normal.copy() for v in me.vertices]
            for v in me.vertices: v.co+=nn[v.index]*(.004+.014*max(0,1-(v.co.z-zl)/.22))
            orlo=zl
        kill=None
        if cls=='abito1': kill=lambda v:v.co.z>orlo+.05
        if cls=='scarpe' and name!='donna2': kill=lambda v:v.co.z>.125
        if cls=='scarpe':
            for v,nv in [(v,v.normal.copy()) for v in me.vertices]:
                if v.co.z>.085: v.co-=nv*.007
        if kill:
            bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm,geom=[v for v in bm.verts if kill(v)],context='VERTS'); bm.to_mesh(me); bm.free()
        mt=mhmat(d); tex=img(mt['col']); nt=img(mt['nor']); ao=img(mt['ao'])
        if tex is None: print('!! manca',cls,mt)
        if ao is not None and ao.shape==tex.shape: tex[...,:3]*=(ao[...,:3]**.7)
        uv=me.uv_layers.active.data
        if cls=='occhi': g=tex[...,:3].mean(2,keepdims=True); tex[...,:3]=g+(tex[...,:3]-g)*.6
        if cls=='capelli': a_=tex[...,3:4]; tono=(tex[...,:3]*a_).sum((0,1))/max(1,a_.sum())
        if cls=='ciglia': tex[...,:3]=tono*.8+np.array((.05,.035,.025)); tex[...,3]=np.clip(tex[...,3]*1.15,0,1)
        def zone(poly):
            if cls!='pelle': return cls
            W={}
            for vi in poly.vertices:
                for g in me.vertices[vi].groups:
                    k=gn[g.group]
                    if k in BM: W[k]=W.get(k,0)+g.weight
            k=max(W,key=W.get) if W else 'head'
            if k in('head','neck_01','spine_03','spine_02','spine_01','clavicle_l','clavicle_r','pelvis'): return 'testa'
            return ('gamba' if k.split('_')[0] in('thigh','calf','foot','ball') else 'mano')+k[-1].upper()
        Z={}
        for p in me.polygons: Z.setdefault(zone(p),[]).append(p)
        for z,ps in Z.items():
            U=np.array([uv[l].uv[:] for p in ps for l in p.loop_indices]); lo,hi=U.min(0),U.max(0); pad=(hi-lo)*.01+.002; lo-=pad; hi+=pad
            x,y,w,h=[int(round(t*px)) for t in R[z]]
            c=crop(tex,lo[0],lo[1],hi[0],hi[1],w,h)
            if z in('capelli','ciglia'):
                al=c[...,3:4]; mean=(c[...,:3]*al).sum((0,1))/max(1,al.sum()); k=np.clip(al*2.5,0,1); c[...,:3]=c[...,:3]*k+mean*(1-k)
            else: c[...,3]=1
            col[y:y+h,x:x+w]=c
            if nt is not None: nor[y:y+h,x:x+w]=crop(nt,lo[0],lo[1],hi[0],hi[1],w,h)
            for p in ps:
                for l in p.loop_indices:
                    u=uv[l].uv; uv[l].uv=((x+(u[0]-lo[0])/(hi[0]-lo[0])*w)/px,(y+(u[1]-lo[1])/(hi[1]-lo[1])*h)/px)
        # colore di vertice: R = gruppo di tinta (0 nessuno, .25 sopra, .5 sotto, .75 capelli, 1 pelle), G = ruvidità
        ca=me.color_attributes.new('Tinta','BYTE_COLOR','POINT')
        co=comps(me); zc={}
        for v in me.vertices: zc.setdefault(co[v.index],[]).append(v.co.z)
        zc={k:sum(l)/len(l) for k,l in zc.items()}
        rg=dict(pelle=.56,occhi=.12,capelli=.62,ciglia=.7,scarpe=.5).get(cls,.86)
        for v in me.vertices:
            t=1. if cls=='pelle' else .75 if cls in('capelli','ciglia') else 0. if cls in('scarpe','occhi') else (.25 if zc[co[v.index]]>waist-.05 else .5)
            ca.data[v.index].color=(t,rg,0,1)
        for l in list(me.uv_layers):
            if l!=me.uv_layers.active: me.uv_layers.remove(l)
        me.uv_layers.active.name='UVMap'
        for a in [a.name for a in me.color_attributes if a.name!='Tinta']: me.color_attributes.remove(me.color_attributes[a])
        me.materials.clear(); out.append(n); print('parte',cls,len(me.polygons),{k:len(v) for k,v in Z.items()})
    # restano rig + maglie finali
    for o,*_ in parts: bpy.data.objects.remove(o)
    mat=bpy.data.materials.new('persona'); mat.use_nodes=True; nt=mat.node_tree; bs=nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value=.7
    def mk(nm,a,cs):
        i=bpy.data.images.new(nm,px,px,alpha=True,is_data=not cs); i.pixels.foreach_set(a.ravel()); i.filepath_raw=f'{OUT}/{name}_{nm}.png'; i.file_format='PNG'; i.save(); i.pack(); t=nt.nodes.new('ShaderNodeTexImage'); t.image=i; return t
    t=mk('colore',np.clip(col,0,1),True); nt.links.new(t.outputs[0],bs.inputs['Base Color']); nt.links.new(t.outputs[1],bs.inputs['Alpha'])
    t2=mk('normali',np.clip(nor,0,1),False); nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t2.outputs[0],nm.inputs[1]); nt.links.new(nm.outputs[0],bs.inputs['Normal'])
    bpy.ops.object.select_all(action='DESELECT')
    for o in out: o.data.materials.append(mat); o.select_set(True)
    bpy.context.view_layer.objects.active=out[0]; bpy.ops.object.join(); m=out[0]; m.name=m.data.name='L0'
    for g in list(m.vertex_groups):
        if g.name not in rig.data.bones: m.vertex_groups.remove(g)
    m.data.shade_smooth()
    bpy.context.view_layer.objects.active=rig; rig.select_set(True)
    tri=lambda o:sum(len(p.vertices)-2 for p in o.data.polygons)
    T=tri(m); L=[m]
    for i,n in ((1,4200),(2,1100)):
        o=m.copy(); o.data=m.data.copy(); o.name=o.data.name=f'L{i}'; sc.collection.objects.link(o)
        md=o.modifiers.new('d','DECIMATE'); md.ratio=n/T; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d'); L.append(o)
    if T>16000:
        md=m.modifiers.new('d','DECIMATE'); md.ratio=16000/T; bpy.context.view_layer.objects.active=m; bpy.ops.object.modifier_apply(modifier='d')
    print('TRI',name,T,[tri(o) for o in L])
    for o in L: o.parent=rig; o.modifiers.new('a','ARMATURE').object=rig
    # ---- animazioni ----
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=UAL); new=[o for o in bpy.data.objects if o not in before]; src=[o for o in new if o.type=='ARMATURE'][0]
    MW=src.matrix_world.to_3x3().normalized().to_4x4(); ss=src.matrix_world.to_scale().x
    rs={b.name:(src.matrix_world@b.matrix_local) for b in src.data.bones}; rt={b.name:b.matrix_local.copy() for b in rig.data.bones}
    qs=lambda M:M.to_quaternion()
    def ds(n,R_): # direzione dell'osso sorgente a riposo
        b=src.data.bones[n]; return (src.matrix_world.to_3x3()@(b.tail_local-b.head_local)).normalized()
    CH={'upperarm':'lowerarm','lowerarm':'hand','thigh':'calf','calf':'foot'}
    ps=lambda n:rs[BM[n]].translation; pt=lambda n:rt[n].translation
    Q={}
    for b in rig.data.bones:
        n=b.name
        if n not in BM: continue
        base,sd=n.rsplit('_',1)[0],n[-1]; Q[n]=Quaternion()
        if base in CH: Q[n]=(pt(CH[base]+'_'+sd)-pt(n)).normalized().rotation_difference((ps(CH[base]+'_'+sd)-ps(n)).normalized())
        elif base=='hand':
            def fr(p):
                x=(p('middle_01_'+sd)-p(n)).normalized(); z=x.cross(p('index_01_'+sd)-p('pinky_01_'+sd)).normalized(); return Matrix((x,z.cross(x),z)).transposed()
            Q[n]=(fr(ps)@fr(pt).transposed()).to_quaternion()
        elif base[:-3] in('index','middle','ring','pinky','thumb'):
            h=Q['hand_'+sd]; i=base[-1]
            if i!='3': nx=base[:-1]+str(int(i)+1)+'_'+sd; Q[n]=(h@(pt(nx)-pt(n)).normalized()).rotation_difference((ps(nx)-ps(n)).normalized())@h
            else: Q[n]=Q[base[:-1]+'2_'+sd].copy()
    for b in rig.data.bones: # le ossa sono ordinate dal padre al figlio: le mani prima delle dita
        pass
    kh=pt('pelvis').z/ps('pelvis').z; info={}; rig.animation_data_create()
    for pb in rig.pose.bones: pb.rotation_mode='QUATERNION'
    sc.render.fps=30; order=[b.name for b in rig.data.bones]
    for cn,an in CLIP.items():
        ac=[a for a in bpy.data.actions if a.name==an or a.name.startswith(an+'_') or a.name.startswith(an+'.')]; ac=[a for a in ac if 'Mannequin' not in a.name][0]
        src.animation_data.action=ac
        if hasattr(src.animation_data,'action_slot') and ac.slots: src.animation_data.action_slot=ac.slots[0]
        f0,f1=ac.frame_range; nf=max(2,int(round((f1-f0)))+1)
        F=[]
        for f in range(nf):
            t=f0+(f1-f0)*f/(nf-1); sc.frame_set(int(t),subframe=t-int(t)); W={}
            for n in order:
                if n in BM: MM=src.matrix_world@src.pose.bones[BM[n]].matrix; W[n]=(qs(MM)@qs(rs[BM[n]]).inverted()@Q[n]@qs(rt[n]),MM.translation.copy())
            # postura: busto meno curvo, gambe meno larghe da fermi (le clip nascono per un gioco d'azione)
            X=lambda a:Quaternion((1,0,0),a); g=dict(passo=-.17,corsa=-.16,scatto=-.14,fermo=-.05,parla=-.05).get(cn,0)
            for n in W:
                b=n.rsplit('_',1)[0]; k=0 if n=='head' or b in('thigh','calf','foot','ball') else .25 if n=='pelvis' else .55 if n=='spine_01' else .8 if n=='neck_01' else 1
                rr=X(g*k)
                if cn in('fermo','parla') and b in('thigh','calf'): rr=Quaternion((0,1,0),(.115 if n[-1]=='l' else -.115))
                W[n]=(rr@W[n][0],W[n][1])
            F.append(W)
        # posa in spazio modello → locali; bacino scalato, poi rialzato perché la suola tocchi terra
        def fk(W,dz):
            G={}
            for n in order:
                b=rig.data.bones[n]
                if n not in W: G[n]=rt[n].copy(); continue
                loc=(pt('pelvis')+(W[n][1]-ps('pelvis'))*kh+Vector((0,0,dz))) if n=='pelvis' else (G[b.parent.name]@(rt[b.parent.name].inverted()@rt[n])).translation
                G[n]=Matrix.LocRotScale(loc,W[n][0],None)
            return G
        lowr=min(min(pt('ball_l').z,pt('ball_r').z),9); GG=[fk(W,0) for W in F]
        dz=0
        if cn in('fermo','passo','corsa','scatto','parla'): dz=lowr-min(min(g['ball_l'].translation.z,g['ball_r'].translation.z) for g in GG)
        act=bpy.data.actions.new(cn); rig.animation_data.action=act; prev={}
        for f,W in enumerate(F):
            G=fk(W,dz)
            for n in order:
                b=rig.data.bones[n]; pb=rig.pose.bones[n]
                if n not in W: continue
                rl=(rt[b.parent.name].inverted()@rt[n]) if b.parent else rt[n]; pm=G[b.parent.name] if b.parent else Matrix()
                B=(pm@rl).inverted()@G[n]; qq=B.to_quaternion()
                if n[:4] in('inde','midd','ring','pink','thum') and cn in('fermo','passo','parla','aria'): qq=Quaternion().slerp(qq,.3); G[n]=pm@rl@qq.to_matrix().to_4x4()
                if n in prev and prev[n].dot(qq)<0: qq.negate()
                prev[n]=qq; pb.rotation_quaternion=qq; pb.keyframe_insert('rotation_quaternion',frame=f)
                if n=='pelvis': pb.location=B.translation; pb.keyframe_insert('location',frame=f)
        # velocità naturale: quanto arretra il piede in appoggio
        v=[]
        for f in range(1,nf):
            for s in 'lr':
                a,b_=GG[f-1]['ball_'+s].translation,GG[f]['ball_'+s].translation
                if b_.z+dz<lowr+.03 and a.z+dz<lowr+.03 and b_.y>a.y: v.append((b_.y-a.y)*30)
        yl=[g['ball_l'].translation.y for g in GG]; corsa_=max(yl)-min(yl)
        info[cn]=dict(dur=round((nf-1)/30,3),vel=round(float(np.median(v)) if v else 0,3),amp=round(corsa_,3),fase=round(yl.index(min(yl))/(nf-1),3))
        tr=rig.animation_data.nla_tracks.new(); tr.name=cn; tr.strips.new(cn,0,act); tr.mute=True; rig.animation_data.action=None
    print('CLIP',json.dumps(info))
    for o in new: bpy.data.objects.remove(o)
    for a in list(bpy.data.actions):
        if a.name not in CLIP: bpy.data.actions.remove(a)
    for pb in rig.pose.bones: pb.matrix_basis=Matrix()
    rig['clip']=json.dumps(info); rig['alt']=round(max((v.co.z for v in L[2].data.vertices)),3); rig.name=name
    for tr in rig.animation_data.nla_tracks: tr.mute=False
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb',export_format='GLB',export_animation_mode='NLA_TRACKS',export_vertex_color='ACTIVE',export_extras=True,export_force_sampling=True,export_optimize_animation_size=True,export_tangents=False,use_selection=True)
for n,q in P.items():
    if not ONLY or n==ONLY: build(n,q)
