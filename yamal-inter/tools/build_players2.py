"""Realistic footballers: MakeHuman CC0 body + system assets (skins, hair, eyes, clothes). usage: build_players2.py <assetdir> <outdir> <variant...> (run variants in parallel)"""
import bpy,json,sys,base64,numpy as np
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
A,OUT=sys.argv[1:3]
_A=dict(muscle=.75,weight=.5,height=.66,age=.55,race=(.05,.9,.05)); _B=dict(muscle=.8,weight=.5,height=.72,age=.52,race=(.0,.15,.85))
lr=lambda n,w:{'l-'+n:w,'r-'+n:w}
VAR={
 'yamal':dict(muscle=.60,weight=.36,height=.60,age=.42,race=(.0,.35,.65),t={'head-oval':.45,'head-scale-horiz-decr':.25,'chin-width-decr':.35,'chin-height-incr':.25,'mouth-lowerlip-volume-incr':.35,'mouth-upperlip-volume-incr':.35,'nose-scale-vert-incr':.25,**lr('cheek-volume-decr',.35)}),
 'a':dict(**_A,t={'head-square':.35,'nose-scale-depth-incr':.35,'nose-scale-vert-incr':.3,**lr('cheek-bones-incr',.3)}),
 'c':dict(**_A,t={'head-oval':.5,'nose-hump-incr':.5,'nose-scale-vert-incr':.4,'chin-prominent-incr':.3,**lr('cheek-volume-decr',.4)}),
 's':dict(**_A,t={'head-rectangular':.4,'forehead-scale-vert-incr':.3,'nose-scale-horiz-decr':.3,'head-age-incr':.25,**lr('cheek-volume-decr',.3)}),
 'b':dict(**_B,t={'head-oval':.3,'chin-prominent-incr':.3,**lr('cheek-bones-incr',.3)}),
}
ASSETS={'suit':('clothes/male_casualsuit04',1),'suitl':('clothes/male_casualsuit02',1),'shoes':('clothes/shoes06',1),'eyes':('eyes/high-poly',0),'brows':('eyebrows/eyebrow001',0),'lashes':('eyelashes/eyelashes01',0),
 'h1':('hair/short01',0),'h2':('hair/short02',0),'h4':('hair/short04',0),'afro':('hair/afro01',0)}
b64=lambda a:base64.b64encode(a.tobytes()).decode()
conv=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1)
out={}
for name in sys.argv[3:]:
    v=VAR[name]
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete()
    m=TargetService.get_default_macro_info_dict()
    m.update(gender=1.0,muscle=v['muscle'],weight=v['weight'],height=v['height'],age=v['age'],proportions=.75); m['race']=dict(asian=v['race'][0],caucasian=v['race'][1],african=v['race'][2])
    h=HumanService.create_human(scale=.1,macro_detail_dict=m)
    for t,w in v['t'].items():
        p=TargetService.target_full_path(t); TargetService.load_target(h,p,weight=w) if p else print('NO TARGET',t)
    r=HumanService.add_builtin_rig(h,'cmu_mb'); loc=np.array(r.location); bones=list(r.data.bones); bi={b.name:i for i,b in enumerate(bones)}
    head=conv(np.array([list(b.head_local) for b in bones])+loc); tail=conv(np.array([list(b.tail_local) for b in bones])+loc)
    H=lambda nm:head[bi[nm]]
    objs={'body':(h,0)}
    for k,(d,sub) in ASSETS.items():
        if (k=='suitl' and name!='s') or k=='afro': continue
        o=HumanService.add_mhclo_asset(f"{A}/{d}/{d.split('/')[1]}.mhclo",h,asset_type={'eyes':'Eyes','eyebrows':'Eyebrows','eyelashes':'Eyelashes','hair':'Hair'}.get(d.split('/')[0],'Clothes'),subdiv_levels=0,material_type='NONE',import_subrig=False,import_weights=False)
        objs[k]=(o,sub)
    knee=H('LeftLeg')[1];ankle=H('LeftFoot')[1];hip=H('LeftUpLeg')[1];neck=H('Neck')[1];sh=H('LeftArm');el=H('LeftForeArm');wr=H('LeftHand')
    armi=[bi[k] for k in bi if any(q in k for q in('Arm','Hand','Finger','Thumb'))]
    def armT(c):
        p=np.stack([abs(c[:,0]),c[:,1],c[:,2]],1);d=el-sh;t=((p-sh)@d)/(d@d);d2=wr-el;t2=1+np.maximum(0,((p-el)@d2)/(d2@d2));return np.where(t<=1,t,t2)
    def drape(P,T,src,w,nv):
        # weld seams, subdivide once, simulate cloth against the body, return collar/cuff distances as uv
        un,inv=np.unique((P*4000).round().astype(int),axis=0,return_inverse=True);inv=inv.ravel();Pw=np.zeros((len(un),3));Pw[inv]=P;Ww=np.zeros((len(un),w.shape[1]));Ww[inv]=w;Tw=inv[T];Tw=Tw[(Tw[:,0]!=Tw[:,1])&(Tw[:,1]!=Tw[:,2])&(Tw[:,0]!=Tw[:,2])]
        E={};Pn=list(Pw);Wn=list(Ww);Tn=[]
        def mid(a,b):
            kk=(min(a,b),max(a,b))
            if kk not in E:E[kk]=len(Pn);Pn.append((Pw[a]+Pw[b])/2);Wn.append((Ww[a]+Ww[b])/2)
            return E[kk]
        for a,b,c in Tw:
            x,y,z=mid(a,b),mid(b,c),mid(c,a);Tn+=[[a,x,z],[x,b,y],[z,y,c],[x,y,z]]
        Pn=np.array(Pn);Wn=np.array(Wn);Tn=np.array(Tn)
        ec={}
        for t in Tn:
            for a,b in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])):kk=(min(a,b),max(a,b));ec[kk]=ec.get(kk,0)+1
        bd=np.array(sorted({i for kk,c in ec.items() if c==1 for i in kk}));bp=Pn[bd]
        col=bp[(np.abs(bp[:,0])<.13)&(bp[:,1]>neck-.16)];cuf=bp[np.abs(bp[:,0])>.17]
        dist=lambda Q:np.sqrt(((Pn[:,None]-Q[None])**2).sum(2).min(1)) if len(Q) else np.ones(len(Pn))
        dc,df=dist(col),dist(cuf)
        # smooth weights so shoulders roll instead of puffing
        nb=np.array([kk for kk in ec]);deg=np.zeros(len(Pn));np.add.at(deg,nb[:,0],1);np.add.at(deg,nb[:,1],1)
        for _ in range(14):
            A=np.zeros_like(Wn);np.add.at(A,nb[:,0],Wn[nb[:,1]]);np.add.at(A,nb[:,1],Wn[nb[:,0]]);Wn=.5*Wn+.5*A/deg[:,None]
        inv_=lambda q:np.stack([q[:,0],-q[:,2],q[:,1]],1)
        rg=np.random.default_rng(4);Ps=Pn+np.stack([.004*np.sin(Pn[:,1]*17+1.3),0*Pn[:,1],.004*np.sin(Pn[:,0]*23+Pn[:,1]*9+.7)],1)*np.clip(dc/.1,0,1)[:,None];me=bpy.data.meshes.new('cl');me.from_pydata(inv_(Ps).tolist(),[],Tn.tolist());ob=bpy.data.objects.new('cl',me);bpy.context.collection.objects.link(ob)
        cm=bpy.data.meshes.new('bd');cm.from_pydata((BV).tolist(),[],BF);cb=bpy.data.objects.new('bd',cm);bpy.context.collection.objects.link(cb);cb.modifiers.new('c','COLLISION');cb.collision.thickness_outer=.004;cb.collision.cloth_friction=8
        g=ob.vertex_groups.new(name='pin')
        for i in range(len(Pn)):
            ww=float(np.clip(1-(dc[i]-.02)/.03,0,1))
            if ww>0:g.add([i],ww,'REPLACE')
        c=ob.modifiers.new('cloth','CLOTH');cs=c.settings;cs.quality=6;cs.mass=.12;cs.tension_stiffness=18;cs.compression_stiffness=18;cs.shear_stiffness=6;cs.bending_stiffness=.35;cs.vertex_group_mass='pin';cs.shrink_min=-.02;cs.air_damping=2
        c.collision_settings.distance_min=.004;c.collision_settings.collision_quality=3;c.point_cache.frame_start=1;c.point_cache.frame_end=46
        sc=bpy.context.scene
        for f in range(1,47):sc.frame_set(f)
        dg=bpy.context.evaluated_depsgraph_get();Q=np.array([list(x.co) for x in ob.evaluated_get(dg).data.vertices]);Q=conv(Q)
        for it in range(90):   # relax the symmetric centre pleat and the hem
            A=np.zeros_like(Q);np.add.at(A,nb[:,0],Q[nb[:,1]]);np.add.at(A,nb[:,1],Q[nb[:,0]]);A/=deg[:,None]
            k=np.clip(1.4-np.abs(Pn[:,0])/.045,0,1)*np.clip(dc/.03,0,1)*.5
            if it<3:k=np.maximum(k,.3*np.clip(dc/.03,0,1))
            k[bd]=0;Q=Q*(1-k[:,None])+A*k[:,None]
        print('drape moved',np.abs(Q-Pn).max().round(3),np.abs(Q-Pn).mean().round(4),'nan',np.isnan(Q).any())
        bpy.data.objects.remove(ob);bpy.data.objects.remove(cb);sc.frame_set(1)
        return Q,np.stack([np.minimum(dc,1),np.minimum(df,1)],1),Wn,Tn,np.arange(len(Q))
    BV=None;BF=None
    parts={};parts_uv=[0]
    for k,(o,sub) in objs.items():
        for md in o.modifiers: md.show_viewport=False
        if sub:
            s=o.modifiers.new('s','SUBSURF');s.levels=sub;s.show_viewport=True
        bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg);me=e.to_mesh()
        M=np.array(o.matrix_world);V=np.array([list(x.co) for x in me.vertices]);V=conv((V@M[:3,:3].T)+M[:3,3] if k!='body' else V+loc)
        W=np.zeros((len(V),len(bones)));G={g.index:g.name for g in o.vertex_groups};inb=np.zeros(len(V),bool)
        for x in me.vertices:
            for g in x.groups:
                nm=G.get(g.group)
                if nm in bi:W[x.index,bi[nm]]=g.weight
                elif nm=='body' and g.weight>.5:inb[x.index]=1
        uv=me.uv_layers[0].data; F=[(list(p.vertices),[tuple(uv[l].uv) for l in p.loop_indices]) for p in me.polygons]
        cen=np.array([V[f].mean(0) for f,_ in F]); arm=np.array([W[f].mean(0)[armi].sum()>.5 for f,_ in F]); at=armT(cen)
        def emit(pn,sel,fn=None):
            nonlocal_ids={};P=[];U=[];WW=[];T=[];src=[]
            for fi in np.nonzero(sel)[0]:
                f,u=F[fi];q=[]
                for i,c in zip(f,u):
                    kk=(i,round(c[0],5),round(c[1],5))
                    if kk not in nonlocal_ids: nonlocal_ids[kk]=len(P);P.append(V[i]);U.append(c);WW.append(W[i]);src.append(i)
                    q.append(nonlocal_ids[kk])
                for j in range(1,len(q)-1):T.append([q[0],q[j],q[j+1]])
            P=np.array(P);T=np.array(T);src=np.array(src);w=np.array(WW)
            def nrm(P):
                n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);acc=np.zeros((max(len(V),src.max()+1),3));[np.add.at(acc,src[T[:,j]],n) for j in range(3)];N=acc[src];return N/np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None]
            def wsm(w):
                W2=np.zeros((src.max()+1,w.shape[1]));W2[src]=w;e=np.concatenate([src[T[:,[0,1]]],src[T[:,[1,2]]],src[T[:,[2,0]]]]);dg_=np.zeros(len(W2));np.add.at(dg_,e[:,0],1);np.add.at(dg_,e[:,1],1);dg_=np.maximum(dg_,1)
                for _ in range(8):
                    A=np.zeros_like(W2);np.add.at(A,e[:,0],W2[e[:,1]]);np.add.at(A,e[:,1],W2[e[:,0]]);W2=.5*W2+.5*A/dg_[:,None]
                return W2[src]
            if fn:P,w=fn(P,nrm(P),w)
            if pn=="shorts":w=wsm(w)
            if parts_uv[0]: P,U,w,T,src=drape(P,T,src,w,len(V)); 
            w=w/np.maximum(1e-9,w.sum(1))[:,None];od=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,od,1);ww/=np.maximum(1e-9,ww.sum(1))[:,None]
            parts[pn]=dict(p=b64(P.astype('f4')),n=b64(nrm(P).astype('f4')),uv=b64(np.array(U,'f4')),si=b64(od.astype('u2')),sw=b64(ww.astype('f4')),i=b64(T.astype('u4')))
            print(name,pn,len(P),len(T),P.min(0).round(2),P.max(0).round(2))
        y=cen[:,1]
        if k=='body':
            BV=np.stack([V[:,0],-V[:,2],V[:,1]],1);BF=[f for f,_ in F if inb[f].all()]
            fb=np.array([inb[f].all() for f,_ in F])
            emit('skin',fb&((~arm&(y>neck-.15))|(arm&(at>.42))|(~arm&(y<knee+.17)&(y>knee-.12))))
            emit('hand',fb&arm&(at>1.82),lambda P,N,w:(P+N*.008,w)); top=V[inb][:,1].max()
            g=[x.index for x in o.data.vertices if any(G[q.group]=='scalp' and q.weight>.5 for q in x.groups)];ss=np.zeros(len(V),bool);ss[g]=1;emit('scalp',np.array([ss[f].all() for f,_ in F]))
            tg=np.zeros(len(V),bool);tg[[x.index for x in o.data.vertices if any(G[q.group]=='helper-tights' and q.weight>.5 for q in x.groups)]]=1
            emit('socks',np.array([tg[f].all() for f,_ in F])&~arm&(y<knee-.045)&(y>ankle-.02),lambda P,N,w:(P+N*.008,w))
        elif k in('suit','suitl'):
            # split shirt / trousers by mesh island
            par=list(range(len(V)))
            def fd(a):
                while par[a]!=a:par[a]=par[par[a]];a=par[a]
                return a
            for f,_ in F:
                for i in f[1:]:par[fd(i)]=fd(f[0])
            isl={};[isl.setdefault(fd(f[0]),[]).append(j) for j,(f,_) in enumerate(F)]
            info=[(len(j),cen[j][:,1].min().round(2),cen[j][:,1].max().round(2)) for j in isl.values()];print(k,sorted(info)[::-1][:6])
            shirt=np.zeros(len(F),bool)
            for j in isl.values():
                if cen[j][:,1].max()>neck-.25: shirt[j]=1
            def loosen(P,N,w):
                isA=w[:,armi].sum(1)>.5;t=armT(P);amt=np.where(isA,.004+.014*np.clip(t/.8,0,1),.004+.016*np.clip((neck-.15-P[:,1])/.4,0,1));P=P+N*amt[:,None]
                P[:,1]-=np.where(isA,0,.05*np.clip((hip+.20-P[:,1])/.2,0,1));return P,w
            parts_uv[0]=1;emit('shirt' if k=='suit' else 'shirtl',shirt,loosen);parts_uv[0]=0
            if k=='suit':
                def sh_(P,N,w):
                    kk=np.clip((hip-P[:,1])/(hip-knee-.06),0,1);P=P+N*(.005+.040*kk)[:,None];return P,w
                emit('shorts',~shirt&(y>knee+.035),sh_)
        elif k=='shoes': emit('shoes',np.ones(len(F),bool))
        else: emit(k,np.ones(len(F),bool))
        e.to_mesh_clear()
    out[name]=dict(bones=[dict(n=b.name,p=(bi[b.parent.name] if b.parent else -1),h=head[i].round(5).tolist(),t=tail[i].round(5).tolist()) for i,b in enumerate(bones)],parts=parts,height=float(top),neck=H('Neck').tolist())
import json as _j
for k in out:_j.dump(out[k],open(f'{OUT}/p_{k}.json','w'))
