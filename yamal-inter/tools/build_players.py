"""Builds rigged footballers (CC0 MakeHuman mesh via MPFB) with sculpted kits -> assets/players.json"""
import bpy,json,sys,base64,numpy as np,addon_utils
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
OUT=sys.argv[1]
VAR={
 'yamal':dict(muscle=.62,weight=.38,height=.60,age=.42,race=(.0,.35,.65),t={'head/head-oval':.5,'chin/chin-width-decr':.3}),
 'a':dict(muscle=.75,weight=.5,height=.66,age=.55,race=(.05,.9,.05),t={'head/head-square':.4}),
 'b':dict(muscle=.8,weight=.5,height=.72,age=.52,race=(.0,.15,.85),t={'head/head-oval':.4}),
}
def b64(a): return base64.b64encode(a.tobytes()).decode()
def conv(p): return np.stack([p[:,0],p[:,2],-p[:,1]],1)   # z-up/-y fwd -> y-up/+z fwd
out={}
for name,v in VAR.items():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete()
    m=TargetService.get_default_macro_info_dict()
    m.update(gender=1.0,muscle=v['muscle'],weight=v['weight'],height=v['height'],age=v['age'],proportions=.75)
    m['race']=dict(asian=v['race'][0],caucasian=v['race'][1],african=v['race'][2])
    h=HumanService.create_human(scale=.1,macro_detail_dict=m)
    for t,w in v['t'].items():
        p=TargetService.target_full_path(t.split('/')[1])
        if p: TargetService.load_target(h,p,weight=w)
        else: print('no target',t)
    r=HumanService.add_builtin_rig(h,'cmu_mb')
    bones=[b for b in r.data.bones]; bi={b.name:i for i,b in enumerate(bones)}
    head=conv(np.array([list(b.head_local) for b in bones])+np.array(r.location)); tail=conv(np.array([list(b.tail_local) for b in bones])+np.array(r.location))
    # evaluated shape without modifiers
    for md in h.modifiers: md.show_viewport=False
    dg=bpy.context.evaluated_depsgraph_get(); em=h.evaluated_get(dg).to_mesh()
    V=np.array([list(x.co) for x in em.vertices])+np.array(r.location); V=conv(V)
    F=[list(p.vertices) for p in em.polygons]
    G={g.index:g.name for g in h.vertex_groups}
    n=len(V); W=np.zeros((n,len(bones))); grp={}
    for x in h.data.vertices:
        for g in x.groups:
            nm=G[g.group]
            if nm in bi: W[x.index,bi[nm]]=g.weight
            elif g.weight>.5: grp.setdefault(nm,set()).add(x.index)
    def sub(vs,cond=None):
        return [f for f in F if all(i in vs for i in f) and (cond is None or cond(V[f].mean(0),W[f].mean(0)))]
    H=lambda nm:head[bi[nm]]
    knee=H('LeftLeg')[1]; ankle=H('LeftFoot')[1]; hip=H('LeftUpLeg')[1]; neckb=H('Neck'); elbow=H('LeftForeArm'); sh=H('LeftArm')
    def armT(c):  # 0 shoulder 1 elbow 2 wrist
        s=np.sign(c[0]) or 1; p=np.array([abs(c[0]),c[1],c[2]]); w=H('LeftHand')
        d=elbow-sh; t=np.dot(p-sh,d)/np.dot(d,d)
        if t<=1: return t
        d2=w-elbow; return 1+max(0,np.dot(p-elbow,d2)/np.dot(d2,d2))
    armi=[bi[k] for k in bi if any(q in k for q in('Arm','Hand','Finger','Thumb'))]
    legi=[bi[k] for k in bi if any(q in k for q in('Leg','Foot','Toe'))]
    isarm=lambda w:w[armi].sum()>.5
    ti=grp['helper-tights']; body=grp['body']
    parts={}
    parts['shirt']=sub(ti,lambda c,w:(isarm(w) and armT(c)<.72) or (not isarm(w) and hip-.06<c[1]<neckb[1]+.035))
    parts['sleeve_long']=sub(ti,lambda c,w:isarm(w) and .60<armT(c)<1.93)
    parts['shorts']=sub(ti,lambda c,w:not isarm(w) and knee+.10<c[1]<hip+.10)
    parts['socks']=sub(ti,lambda c,w:c[1]<knee-.045 and c[1]>ankle-.03)
    parts['boots']=sub(body,lambda c,w:c[1]<ankle+.025 and not isarm(w))
    parts['skin']=sub(body,lambda c,w:c[1]>neckb[1]-.05 and not isarm(w) or (isarm(w) and armT(c)>.5) or (not isarm(w) and knee-.09<c[1]<knee+.24))
    parts['eyes']=sub(grp['helper-l-eye']|grp['helper-r-eye'])
    hh=sub(grp['helper-hair'],None); parts['hair']=hh; 
    scalp=grp.get('scalp',set()); parts['scalp']=sub(scalp)
    parts['hand']=sub(body,lambda c,w:isarm(w) and armT(c)>1.82)
    res={}
    for pn,fs in parts.items():
        if not fs: print(name,pn,'EMPTY'); continue
        ids=sorted({i for f in fs for i in f}); mp={i:k for k,i in enumerate(ids)}
        P=V[ids].copy(); w=W[ids].copy(); Q=[[mp[i] for i in f] for f in fs]
        nb=[set() for _ in ids]; ec={}
        for f in Q:
            for a,b in zip(f,f[1:]+f[:1]): nb[a].add(b);nb[b].add(a);k=(min(a,b),max(a,b));ec[k]=ec.get(k,0)+1
        bd={i for k,c in ec.items() if c==1 for i in k}
        def nrm(P):
            N=np.zeros_like(P)
            for f in Q:
                nn=np.cross(P[f[2]]-P[f[0]],P[f[-1]]-P[f[1]]) if len(f)>3 else np.cross(P[f[1]]-P[f[0]],P[f[2]]-P[f[0]])
                for i in f:N[i]+=nn
            return N/np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None]
        def smooth(P,it,l=.5):
            for _ in range(it):
                A=P.copy()
                for i in range(len(P)):
                    q=[j for j in nb[i] if (i not in bd) or (j in bd)]
                    if q: A[i]=P[i]*(1-l)+P[q].mean(0)*l
                P=A
            return P
        def smw(w,it):
            for _ in range(it):
                A=w.copy()
                for i in range(len(w)):
                    if nb[i]: A[i]=.5*w[i]+.5*w[list(nb[i])].mean(0)
                w=A
            return w
        if pn=='shirt':
            P=smooth(P,6); N=nrm(P)
            for i,p in enumerate(P):
                ar=isarm(w[i]); t=armT(p)
                o=.014+ (.022*np.clip(t/.72,0,1) if ar else .024*np.clip((neckb[1]-.12-p[1])/.45,0,1))
                if p[1]>neckb[1]-.03 and not ar: o=.006
                P[i]=p+N[i]*o
            P=smooth(P,2,.4); w=smw(w,4)
            # folds
            N=nrm(P)
            for i,p in enumerate(P): P[i]+=N[i]*.0045*np.sin(p[1]*38+p[0]*26*np.sign(p[2]))*np.clip((neckb[1]-.1-p[1])/.2,0,1)
        if pn=='shorts':
            P=smooth(P,5); N=nrm(P)
            for i,p in enumerate(P):
                k=np.clip((hip-p[1])/(hip-knee-.10),0,1); P[i]=p+N[i]*(.012+.034*k); P[i][1]-=.012*k
            P=smooth(P,2,.4); w=smw(w,5)
            N=nrm(P)
            for i,p in enumerate(P): P[i]+=N[i]*.004*np.sin(np.arctan2(p[2],abs(p[0])-.1)*7)*np.clip((hip-p[1])/.2,0,1)
        if pn=='socks': P=smooth(P,2); P=P+nrm(P)*.007
        if pn=='sleeve_long': P=smooth(P,4); P=P+nrm(P)*.016
        if pn=='hand': P=P+nrm(P)*.011; P=smooth(P,2,.4)
        if pn in('hair','scalp'): P=P+nrm(P)*(.006 if pn=='scalp' else 0)
        if pn=='boots':
            # loft a proper boot around each foot (hides toes)
            NP=[];NW=[];Q=[];NS,NR=22,20
            for sg in(1,-1):
                m=P[:,0]*sg>0; F0=P[m]; W0=w[m]; low=F0[F0[:,1]<ankle+.03]; z0,z1=low[:,2].min()-.006,low[:,2].max()+.010; base=len(NP)
                hz=H('LeftFoot')[2]
                for a in range(NS):
                    t=a/(NS-1); z=z0+(z1-z0)*t; zc=np.clip(z,z0+.02,z1-.022)
                    sl=F0[np.abs(F0[:,2]-zc)<.016]; x0,x1=sl[:,0].min()-.005,sl[:,0].max()+.005; yt=min(sl[:,1].max(),ankle+.025)+.007
                    e=min(1,((t)/.10)**.5 if t<.10 else 1,((1-t)/.16)**.5 if t>.84 else 1); e=max(e,.04)
                    cx=(x0+x1)/2; hw=(x1-x0)/2*e; yb=.0 if t<.8 else (t-.8)*.05; hh=(yt-yb)*(.35+.65*e)
                    for b in range(NR):
                        an=2*np.pi*b/NR; c,sn=np.cos(an),np.sin(an); px=cx+hw*np.sign(c)*abs(c)**.7; py=yb+hh*(.5+.5*np.sign(sn)*abs(sn)**(.62 if sn<0 else .95))
                        if sn>0: px=cx+(px-cx)*(1-.25*sn)
                        q=np.array([px,py,z]); NP.append(q); k=np.argmin(((F0-q)**2).sum(1)); NW.append(W0[k])
                for a in range(NS-1):
                    for b in range(NR):
                        i=base+a*NR+b;j=base+a*NR+(b+1)%NR;Q.append([i,j,j+NR,i+NR])
                for a,rev in((0,1),(NS-1,0)):
                    c=len(NP);NP.append(np.mean(NP[base+a*NR:base+a*NR+NR],0));NW.append(NW[base+a*NR])
                    for b in range(NR):
                        i=base+a*NR+b;j=base+a*NR+(b+1)%NR;Q.append([j,i,c] if rev else [i,j,c])
            P=np.array(NP);w=np.array(NW)
            ids=range(len(P))
        w=w/np.maximum(1e-9,w.sum(1))[:,None]
        o=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,o,1); ww/=np.maximum(1e-9,ww.sum(1))[:,None]
        T=[]
        for f in Q:
            for k in range(1,len(f)-1): T.append([f[0],f[k],f[k+1]])
        res[pn]=dict(p=b64(P.astype('f4')),n=b64(nrm(P).astype('f4')),si=b64(o.astype('u2')),sw=b64(ww.astype('f4')),i=b64(np.array(T,'u4')))
        print(name,pn,len(P),len(T))
    out[name]=dict(bones=[dict(n=b.name,p=(bi[b.parent.name] if b.parent else -1),h=head[i].round(5).tolist(),t=tail[i].round(5).tolist()) for i,b in enumerate(bones)],parts=res,height=float(V[list(body)][:,1].max()),neck=neckb.tolist())
json.dump(out,open(OUT,'w'))
