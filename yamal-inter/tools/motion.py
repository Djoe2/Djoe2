"""Offline motion matching: planned paths + CMU captures -> full-body tracks with planted feet.
usage: motion.py <bvhdir> <paths.json> <assets dir> <out.json> [ids]"""
import sys,json,base64,os,numpy as np
from multiprocessing import Pool
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
M,PATHS,AS,OUT=sys.argv[1:5]
T0=-1.5;FPS=60;TC=5.42
# ---------- bvh ----------
def load(p):
    L=open(p).read().split('MOTION');names=[];off=[];par=[];ch=[];st=[]
    for l in L[0].split('\n'):
        t=l.split()
        if not t:continue
        if t[0] in('ROOT','JOINT'):names.append(t[1]);par.append(st[-1] if st else -1);st.append(len(names)-1);off.append(0);ch.append([])
        elif t[0]=='End':names.append('E'+names[st[-1]]);par.append(st[-1]);st.append(len(names)-1);off.append(0);ch.append([])
        elif t[0]=='OFFSET':off[st[-1]]=np.array(list(map(float,t[1:4])))
        elif t[0]=='CHANNELS':ch[st[-1]]=t[2:]
        elif t[0]=='}':st.pop()
    return names,par,off,ch,np.array([list(map(float,x.split())) for x in L[1].strip().split('\n')[2:] if x.strip()])[1:]
def Rx(a,d):
    c,s=np.cos(np.radians(d)),np.sin(np.radians(d));m=np.zeros((len(d),3,3));i='XYZ'.index(a);j,k=(i+1)%3,(i+2)%3
    m[:,i,i]=1;m[:,j,j]=c;m[:,k,k]=c;m[:,j,k]=-s;m[:,k,j]=s;return m
def fkb(m):
    n,par,off,ch,D=m;F=len(D);k=0;G=[];P=[]
    for i in range(len(n)):
        r=np.repeat(np.eye(3)[None],F,0);T=np.repeat(np.array(off[i],float)[None],F,0)
        for c in ch[i]:
            v=D[:,k];k+=1
            if c.endswith('position'):
                if par[i]<0:T[:,'XYZ'.index(c[0])]=v
            else:r=r@Rx(c[0],v)
        if par[i]<0:G.append(r);P.append(T)
        else:P.append(P[par[i]]+np.einsum('fij,fj->fi',G[par[i]],T));G.append(G[par[i]]@r)
    return dict(zip(n,P)),dict(zip(n,G))
# ---------- quats xyzw ----------
def m2q(R):
    q=np.empty(R.shape[:-2]+(4,));w=np.sqrt(np.maximum(0,1+R[...,0,0]+R[...,1,1]+R[...,2,2]))/2;x=np.sqrt(np.maximum(0,1+R[...,0,0]-R[...,1,1]-R[...,2,2]))/2
    y=np.sqrt(np.maximum(0,1-R[...,0,0]+R[...,1,1]-R[...,2,2]))/2;z=np.sqrt(np.maximum(0,1-R[...,0,0]-R[...,1,1]+R[...,2,2]))/2
    a=np.stack([x,y,z,w],-1);k=a.argmax(-1)
    r=lambda i,j:R[...,i,j]
    c=np.stack([np.stack([4*x*x,r(0,1)+r(1,0),r(0,2)+r(2,0),r(2,1)-r(1,2)],-1),np.stack([r(0,1)+r(1,0),4*y*y,r(1,2)+r(2,1),r(0,2)-r(2,0)],-1),np.stack([r(0,2)+r(2,0),r(1,2)+r(2,1),4*z*z,r(1,0)-r(0,1)],-1),np.stack([r(2,1)-r(1,2),r(0,2)-r(2,0),r(1,0)-r(0,1),4*w*w],-1)],-2)
    q=np.take_along_axis(c,k[...,None,None],-2)[...,0,:];return q/np.linalg.norm(q,axis=-1,keepdims=True)
def qm(a,b):
    ax,ay,az,aw=np.moveaxis(a,-1,0);bx,by,bz,bw=np.moveaxis(b,-1,0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1)
qi=lambda q:q*np.array([-1,-1,-1,1.])
def qr(q,v):u=q[...,:3];t=2*np.cross(u,v);return v+q[...,3:]*t+np.cross(u,t)
yq=lambda a:np.stack([0*a,np.sin(a/2),0*a,np.cos(a/2)],-1)
nq=lambda q:q/np.linalg.norm(q,axis=-1,keepdims=True)
def nl(a,b,w):
    s=np.sign((a*b).sum(-1,keepdims=True));s[s==0]=1;return nq(a*(1-w)+b*s*w)
def frm(a,b):
    a=a/np.linalg.norm(a,axis=-1,keepdims=True);b=b/np.linalg.norm(b,axis=-1,keepdims=True);return nq(np.concatenate([np.cross(a,b),1+(a*b).sum(-1,keepdims=True)],-1))
def gs(x,s): # gaussian smooth along 0, edge-extended
    if s<=0:return x
    n=int(s*4)+1;k=np.exp(-.5*(np.arange(-n,n+1)/s)**2);k/=k.sum();y=x.reshape(len(x),-1);a=np.concatenate([2*y[0]-y[n:0:-1] if len(y)>n else np.repeat(y[:1],n,0),y,2*y[-1]-y[-2:-n-2:-1] if len(y)>n+1 else np.repeat(y[-1:],n,0)])
    return np.stack([np.convolve(a[:,i],k,'valid') for i in range(y.shape[1])],1).reshape(x.shape)
# ---------- rig ----------
TRUE_H={'yamal':1.80,'a':1.79,'b':1.94,'c':1.83,'s':1.87};RIG={}
for v in TRUE_H:
    d=json.load(open(f'{AS}/p_{v}.json'));f=TRUE_H[v]/d['height']
    for b in d['bones']:b['h']=[x*f for x in b['h']];b['t']=[x*f for x in b['t']]
    RIG[v]=d['bones']
B=RIG['yamal'];BN=[b['n'] for b in B];PAR=[b['p'] for b in B];I={n:i for i,n in enumerate(BN)};NB=len(BN)
OFF={v:np.array([np.array(b['h'])-(np.array(r[b['p']]['h']) if b['p']>=0 else 0) for b in r]) for v,r in RIG.items()}
def rfk(Q,r,v):
    P=[None]*NB;o=OFF[v]
    for i in range(NB):P[i]=r if PAR[i]<0 else P[PAR[i]]+qr(Q[...,PAR[i],:],np.broadcast_to(o[i],r.shape))
    return np.stack(P,-2)
KID=[[j for j in range(NB) if (lambda j:[k for k in iter(lambda s=[j]:(s.append(PAR[s[-1]]) or s[-2]),-1)])(j).count(i)] for i in range(NB)]
SW=[I[x.replace('Left','#').replace('Right','Left').replace('#','Right')] if('Left' in x or 'Right' in x) else I[{'LHipJoint':'RHipJoint','RHipJoint':'LHipJoint','LThumb':'RThumb','RThumb':'LThumb'}.get(x,x)] for x in BN]
ren={'LeftHandFinger1':'LeftHandIndex1','RightHandFinger1':'RightHandIndex1'}
def between(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=a@b;x=np.cross(a,b);K=np.array([[0,-x[2],x[1]],[x[2],0,-x[0]],[-x[1],x[0],0]]);return np.eye(3)+K+K@K/(1+c+1e-9)
def clipload(name):
    m=load(f'{M}/{name}.bvh');n,par,off,ch,D=m;ix={x:i for i,x in enumerate(n)};P,G=fkb(m);H={b['n']:np.array(b['h']) for b in B};T={b['n']:np.array(b['t']) for b in B}
    kid={}
    for i,p in enumerate(par):kid.setdefault(p,[]).append(i)
    A={}
    for x in BN:
        if any(k in x for k in('UpLeg','Leg','Foot','Arm','Hand','Finger','Shoulder')) and 'Hip' not in x:
            d=T[x]-H[x];ks=[off[c] for c in kid.get(ix[ren.get(x,x)],[]) if 'Thumb' not in n[c]]
            if 'Hand' in x or 'Finger' in x:
                f=x.split('Hand')[0].split('Finger')[0]+'ForeArm';d=T[f]-H[f];ks=[off[ix[f.replace('ForeArm','Hand')]]]
            A[x]=between(d,ks[0]) if ks and np.linalg.norm(ks[0])>1e-6 else np.eye(3)
        else:A[x]=np.eye(3)
    for s in('Left','Right'):A[s+'ToeBase']=A[s+'Foot'];A[s[0]+'Thumb']=A[s+'Hand']
    ll=np.linalg.norm(off[ix['LeftLeg']])+np.linalg.norm(off[ix['LeftFoot']]);mh=np.linalg.norm(H['LeftLeg']-H['LeftUpLeg'])+np.linalg.norm(H['LeftFoot']-H['LeftLeg']);sc=mh/ll
    Q=np.stack([m2q(G[ren.get(x,x)]@A[x]) for x in BN],1);r=P['Hips']*sc
    for f in range(1,len(Q)):
        s=np.sign((Q[f]*Q[f-1]).sum(-1));s[s==0]=1;Q[f]*=s[:,None]
    Q=nq(gs(Q,1.2))
    pos=rfk(Q,r,'yamal');toe=pos[:,[I['LeftToeBase'],I['RightToeBase']]];g=np.percentile(toe[...,1].min(1),4);r=r.copy();r[:,1]-=g-.0277;toe=toe.copy();toe[...,1]-=g-.0277
    v=np.linalg.norm(np.gradient(gs(toe,2),axis=0)[...,[0,2]],axis=-1)*120;con=(v<.85)&(toe[...,1]<.085)
    for s in(0,1):
        c=con[:,s];e=np.flatnonzero(np.diff(np.r_[0,c,0]));iv=[[e[i],e[i+1]] for i in range(0,len(e),2)];j=[]
        for a in iv:
            if j and a[0]-j[-1][1]<6:j[-1][1]=a[1]
            else:j.append(a)
        con[:,s]=0
        for a in j:
            if a[1]-a[0]>=6:con[a[0]:a[1],s]=1
    z=qr(Q[:,0],np.array([0,0,1.]));x=-qr(Q[:,I['Spine1']],np.array([0,0,1.]))*-1;f=z+.6*x;psi=gs(np.unwrap(np.arctan2(f[:,0],f[:,2])),12)
    return dict(name=name,Q=Q,r=r,psi=psi,con=con.astype(float))
def rev(c):return dict(name=c['name']+'r',Q=c['Q'][::-1],r=c['r'][::-1],psi=c['psi'][::-1],con=c['con'][::-1])
def mir(c):return dict(name=c['name']+'m',Q=c['Q'][:,SW]*np.array([1,-1,-1,1]),r=c['r']*np.array([-1,1,1]),psi=-c['psi'],con=c['con'][:,::-1])
J=[I[x] for x in('LeftFoot','RightFoot','LeftLeg','RightLeg','LeftHand','RightHand','Head','LeftForeArm','RightForeArm')];JW=np.array([1.6,1.6,1,1,.45,.45,.5,.4,.4])
H=[-.2,.15,.3,.5];
def feat(c,rate):
    """per 30 Hz frame: trajectory + pose features in body frame"""
    st=4*rate;n=int((len(c['Q'])-2)/st);f=np.arange(n)*st;i=f.astype(int);w=(f-i)[:,None];L=len(c['Q'])
    lin=lambda a,g:(lambda k,u:a[k]*(1-u)+a[np.minimum(k+1,L-1)]*u)(np.clip(g,0,L-1.001).astype(int),(np.clip(g,0,L-1.001)%1).reshape((-1,)+(1,)*(a.ndim-1)))
    r=c['r'];psi=c['psi'];k=min(36,L-1);v0=(r[k]-r[0])/k;v1=(r[-1]-r[-1-k])/k;w0=0;w1=0
    def traj(g):
        a=lin(r,g)+np.minimum(g,0)[:,None]*v0+np.maximum(g-(L-1),0)[:,None]*v1;return a,lin(psi,g)
    p0,y0=traj(f);F=[]
    for h in H:
        p,y=traj(f+h*120*rate);d=p-p0;c0,s0=np.cos(y0),np.sin(y0);F+=[(d[:,0]*c0-d[:,2]*s0),(d[:,0]*s0+d[:,2]*c0),.45*np.sin(y-y0),.45*np.cos(y-y0)]
    Ql=qm(yq(-psi)[:,None],c['Q']);pp=rfk(Ql,np.stack([0*psi,r[:,1],0*psi],-1),'yamal')[:,J];vv=np.gradient(gs(pp,2),axis=0)*120*rate
    X=np.concatenate([(lin(pp,f)*JW[:,None]**.5).reshape(n,-1),(lin(vv,f)*.075*JW[:,None]**.5).reshape(n,-1)],1)
    Xn=np.concatenate([X[1:],(X[-1:]+np.concatenate([X[-1:,len(J)*3:]/.075/30,0*X[-1:,len(J)*3:]],1))])
    return np.stack(F,1),X,Xn,f
RUN='143_01 143_02 143_03 143_42 143_04 78_12 16_35 16_45 16_46 16_48 16_49 16_50 16_51 16_52 16_53 16_54 16_55 16_56 16_57 16_08 127_03 127_04 127_05 127_06 127_07 127_08 127_09 127_10 127_11 127_12 127_13 127_14 127_15 127_16 127_17 127_18 127_19 127_20 104_53 104_54 104_56 104_57 104_37 104_48 09_01 09_05'.split()
DEF='78_22 78_23 76_04 78_24 78_25 78_26 78_27 78_28 78_29 78_30 143_29 143_39 143_40 16_30 16_47'.split()
REV='78_22 78_23 78_24 78_25 78_26 78_27 78_28 78_29 78_30 78_31 76_04'.split()
SPIN='78_13 78_14 78_17 78_31'.split();KICK=['11_01'];AIR=['143_36']
CL={}
def getclips(names):
    o=[]
    for n in names:
        if n not in CL:CL[n]=clipload(n);CL[n+'m']=mir(CL[n])
        o+=[CL[n],CL[n+'m']]
        if n in REV:o+=[rev(CL[n]),rev(CL[n+'m'])]
    return o
def solve(id):
    pl=json.load(open(PATHS));p=pl[id];vr=p['vr'];x=np.array(p['x']);z=np.array(p['z']);y=np.unwrap(np.array(p['y']));N=len(x);T=T0+np.arange(N)/FPS
    path=gs(np.stack([x,z],1),5);yd=gs(y,6);sets=RUN+DEF
    if id=='Y':sets=RUN+DEF+['78_20','78_21','78_18','78_19']+SPIN+KICK+AIR
    C=getclips(sets);ent=[]
    for c in C:
        sp=np.linalg.norm(c['r'][-1]-c['r'][0])/len(c['r'])*120
        for rate in((1.,1.15,1.3) if c['name'].startswith('143_36') else (1.,1.1,1.2) if c['name'].startswith('143_0') else (1.,1.15) if c['name'][:-1] in RUN or c['name'] in RUN else (1.,)):
            if c['name'].startswith('11_01'):
                if c['name']!='11_01m':continue
                rate=1.12
            ent.append((c,rate))
    F=[];X=[];Xn=[];own=[];fr=[]
    for k,(c,rate) in enumerate(ent):
        a,b,d,f=feat(c,rate);F.append(a);X.append(b);Xn.append(d);own+=[k]*len(a);fr.append(f)
    F=np.concatenate(F).astype('f4');X=np.concatenate(X).astype('f4');Xn=np.concatenate(Xn).astype('f4');own=np.array(own);fr=np.concatenate(fr);n=len(F)
    nxt=np.arange(1,n+1);last=np.r_[own[1:]!=own[:-1],True];nm=np.array([ent[k][0]['name'].rstrip('mr') for k in own]);hh=np.concatenate([c['r'][np.minimum(fr[own==k].astype(int),len(c['r'])-1),1] for k,(c,_) in enumerate(ent)])
    sc=OFF[vr][0][1]/OFF['yamal'][0][1]
    isk=nm=='11_01';kf=408-1  # contact frame in the capture (first frame dropped)
    # kick orientation: swing-foot direction just before contact -> shot line
    if id=='Y':
        kc=CL['11_01m'];pk=rfk(kc['Q'],kc['r'],'yamal')[:,I['LeftFoot']];d=pk[kf-2]-pk[kf-8];kyaw=pl['SHOT']-np.arctan2(d[0],d[2]);ca,sa=np.cos(kyaw),np.sin(kyaw)
        rel=kc['r']-kc['r'][kf];kx=rel[:,0]*ca+rel[:,2]*sa;kz=-rel[:,0]*sa+rel[:,2]*ca
        i0=np.argmin(abs(T-TC));P0=path[i0].copy();sm=lambda a,b,t:(lambda u:u*u*(3-2*u))(np.clip((t-a)/(b-a),0,1))
        src=np.clip(kf+(T-TC)*120*1.12,0,len(kx)-1).astype(int);w=(sm(-.5,-.2,T-TC)*(1-sm(.35,1.0,T-TC)))
        path=path*(1-w[:,None])+w[:,None]*(P0+np.stack([kx[src],kz[src]],1));path=gs(path,2)
        ky=kc['psi'][src]+kyaw;ky+=2*np.pi*np.round((yd-ky)/2/np.pi);wy=sm(-.5,-.25,T-TC)*(1-sm(.5,1.0,T-TC));yd=yd*(1-wy)+ky*wy
    S=np.arange(0,N,2);q=[]
    at=lambda a,t:np.stack([np.interp(t,T,a[:,k]) for k in range(a.shape[1])],1)
    for h in H:
        d=at(path,T[S]+h)-path[S];dy=np.interp(T[S]+h,T,yd)-yd[S];c0,s0=np.cos(yd[S]),np.sin(yd[S]);q+=[(d[:,0]*c0-d[:,1]*s0)/sc,(d[:,0]*s0+d[:,1]*c0)/sc,.45*np.sin(dy),.45*np.cos(dy)]
    q=np.stack(q,1).astype('f4');W=np.array([1,1,1,1, 2.2,2.2,1,1, 1.2,1.2,1,1, .6,.6,.8,.8],'f4')*1.1
    lam=.75;wp=1.0;cost=np.zeros(n);bp=np.empty((len(S),n),'i4');big=1e6
    still=np.hypot(F[:,8]-F[:,4],F[:,9]-F[:,5])/.15;limp=np.isin(nm,['127_04','127_05','127_17','127_18','127_19','127_20','143_39','143_02','143_03','104_53','104_54','104_56','104_57','16_57','16_08','143_29','143_04','143_42','143_40','16_47','16_30'])&(still<1.3)
    for s,k in enumerate(S):
        t=T[k];u=((F-q[s])**2@W)*.9
        u=u+np.where(limp,1.2 if t<6.9 else 0,0)
        if t>6.9 and id!='S':u=u+np.where(np.char.startswith(nm,'78_')|(nm=='76_04'),2.5,0)
        if t<6.6:
            v=np.hypot(*(path[min(N-1,k+6)]-path[max(0,k-6)]))/12*60
            if v<2.2:u=u+3*(hh-(.86 if id!='Y' else .88))**2*4
        if id=='Y':
            want=kf+(t-TC)*120*1.12;ink=-.42<t-TC<.62
            u=u+np.where(isk,(0 if ink else big)+np.minimum(50,np.abs(fr-want)*.5),60 if ink else 0)
            sp=np.isin(nm,SPIN);u=u+np.where(sp,-.25 if .45<t<1.3 else 3,0);u=u+np.where(nm=='143_36',9,0)
            u=u+np.where(np.isin(nm,['127_13','127_14','78_20','78_21','78_18','78_19','143_04','127_15','127_16']),-.9 if 3.18<t<3.8 else -.35 if 4.5<t<4.98 else .0,0)+np.where(np.isin(nm,['78_20','78_21','78_18','78_19']),0 if 3.18<t<3.8 else 3,0)
            if t<.5:u=u+np.where(nm=='78_31',-.1,0)
        if s==0:cost=u;bp[0]=-1;continue
        new=np.full(n,np.inf);b=np.full(n,-1,'i4')
        ok=~last;idx=np.flatnonzero(ok);new[idx+1]=cost[idx];b[idx+1]=idx
        K=np.argpartition(cost,260)[:260];D=(Xn[K]**2).sum(1)[:,None]+(X**2).sum(1)[None]-2*Xn[K]@X.T
        j=cost[K][:,None]+lam+wp*D*3.0;a=j.argmin(0);jv=j[a,np.arange(n)];m=jv<new;new[m]=jv[m];b[m]=K[a[m]];cost=new+u;bp[s]=b
    k=int(cost.argmin());seq=[k]
    for s in range(len(S)-1,0,-1):k=int(bp[s][k]);seq.append(k)
    seq=seq[::-1]
    # ---- assemble ----
    Q=np.empty((N,NB,4));hy=np.empty(N);dl=np.zeros((N,2));dpsi=np.zeros(N);con=np.zeros((N,2));jmp=[];lab=[]
    off=None;oh=0;tj=-9;dur=.30
    for s,k in enumerate(seq):
        c,rate=ent[own[k]];jump=s>0 and not(k==seq[s-1]+1 and own[k]==own[seq[s-1]])
        if s==0 or jump:lab.append(f"{T[S[s]]:.2f}:{c['name']}@{int(fr[k])}x{rate}")
        for h in(0,1):
            i=2*s+h
            if i>=N:break
            f=min(fr[k]+2*rate*h,len(c['Q'])-1.01);a=int(f);w=f-a;psi=c['psi'][a]*(1-w)+c['psi'][a+1]*w
            ql=qm(yq(np.array(-psi))[None],nl(c['Q'][a],c['Q'][a+1],w));r0=c['r'][a]*(1-w)+c['r'][a+1]*w
            fb=f-2*rate;e=max(f,2*rate+.01);a2=int(e);rA=c['r'][min(a2,len(c['r'])-1)];g=e-2*rate;rB=c['r'][int(g)]*(1-g%1)+c['r'][int(g)+1]*(g%1);rA=c['r'][a2]*(1-e%1)+c['r'][min(a2+1,len(c['r'])-1)]*(e%1)
            d=rA-rB;ps=c['psi'][a];dl[i]=[d[0]*np.cos(ps)-d[2]*np.sin(ps),d[0]*np.sin(ps)+d[2]*np.cos(ps)];dpsi[i]=c['psi'][min(a2,len(c['psi'])-1)]-c['psi'][max(0,int(g))]
            if jump and h==0:
                pred=nq(Q[i-1]+(Q[i-1]-Q[i-2]*np.sign((Q[i-1]*Q[i-2]).sum(-1,keepdims=True)))*.8);off=qm(pred,qi(ql));off*=np.where(off[:,3:]<0,-1,1);oh=hy[i-1]+(hy[i-1]-hy[i-2])*.8-r0[1];tj=T[i];jmp.append(i)
            u=np.clip((T[i]-tj)/dur,0,1)
            if off is not None and u<1:
                e1=1-(u**3*(u*(6*u-15)+10));ql=qm(nl(np.broadcast_to([0,0,0,1.],off.shape),off,e1),ql);r1=r0[1]+oh*e1
            else:r1=r0[1]
            Q[i]=ql;hy[i]=r1;con[i]=c['con'][min(int(round(f)),len(c['con'])-1)]
    for i in range(1,N):
        g=np.sign((Q[i]*Q[i-1]).sum(-1));g[g==0]=1;Q[i]*=g[:,None]
    # root: planned path for the slow part, captured sway for the fast part
    psi=np.cumsum(dpsi);yaw=psi+gs(yd-psi,11);cy,sy=np.cos(yaw),np.sin(yaw);sim=np.cumsum(np.stack([dl[:,0]*cy+dl[:,1]*sy,-dl[:,0]*sy+dl[:,1]*cy],1)*sc,0)
    root=sim+gs(path-sim,11);R=np.stack([root[:,0],hy*sc,root[:,1]],1);Qw=nq(qm(yq(yaw)[:,None],Q))
    # ---- plant the feet ----
    slip0=[];tg=[];busy=[];cc=np.zeros((N,2))
    PW=rfk(Qw,R,vr);rest=OFFTOE[vr]
    bs=gs(np.hypot(*np.gradient(root,axis=0).T)*FPS,4)
    for s,nme in enumerate(('Left','Right')):
        toe=PW[:,I[nme+'ToeBase']];c=con[:,s]>.5;e=np.flatnonzero(np.diff(np.r_[0,c,0]));iv=[(e[i],e[i+1]) for i in range(0,len(e),2)]
        # sprint stances are only ~0.1 s: find each stride's slowest low point and plant it
        iv=[(a,b) for a,b in iv if b-a>=4];tv=np.hypot(*np.gradient(gs(toe[:,[0,2]],1),axis=0).T)*FPS
        for i in range(8,N-8):
            if bs[i]>2.5 and tv[i]==tv[i-8:i+9].min() and tv[i]<.5*bs[i]+.3 and toe[i,1]<rest+.12:
                h=int(np.clip(.42/bs[i]*FPS,3,5))
                if all(i+h+4<a or i-h-4>=b for a,b in iv):iv.append((i-h,i+h+1))
        iv.sort()
        o=np.zeros((N,3));kn=[];lift=np.zeros(N);mg=[]
        for a,b in iv:
            if mg and a-mg[-1][1]<10 and np.linalg.norm((toe[a]-toe[mg[-1][1]-1])[[0,2]])<.10:mg[-1][1]=b
            else:mg.append([a,b])
        c[:]=False;ST=14
        for a,b in mg:
            if b-a<4:continue
            while True:
                anc=toe[a:min(b,a+20)].mean(0);anc[1]=rest;far=np.linalg.norm((toe[a:b]-anc)[:,[0,2]],axis=1)>.14;k=a+int(far.argmax()) if far.any() else b
                while k<b and np.linalg.norm((toe[k]-anc)[[0,2]])<.26 and any(x<k+ST+2 and k<y+2 for x,y in busy):k+=1
                end=b-k<ST+6
                k=max(k,a+1);o[a:k]=anc-toe[a:k];kn.append((a,k));c[a:k]=True
                if k-a>1:slip0.append(np.linalg.norm(np.diff(toe[a:k,[0,2]],axis=0),axis=1).mean()*FPS)
                if k>=b or end:break
                busy.append((k,k+ST));lift[k:k+ST]=.065*np.sin(np.pi*(np.arange(ST)+.5)/ST)**1.3;a=k+ST
        cc[:,s]=c
        pv=None
        for a,b in kn+[(N,N)]:
            a0=pv if pv is not None else 0;st=o[a0-1] if pv else (o[a] if a<N else np.zeros(3));en=o[a] if a<N else np.zeros(3)
            m=a-a0
            if m>0:
                u=(np.arange(1,m+1)/(m+1))[:,None];
                # release quickly after toe-off, arrive late before plant
                wa=1-np.clip(u*m/min(m,16),0,1);wa=wa*wa*(3-2*wa);wb=np.clip(1-(1-u)*m/min(m,16),0,1);wb=wb*wb*(3-2*wb)
                o[a0:a]=st*wa+en*wb
            pv=b
        t=toe+o;t[:,1]+=lift;lowk=np.minimum(0,t[:,1]-rest*.95);t[:,1]-=lowk;tg.append(t)
    con=cc
    # pelvis drop so the planted leg can always reach
    l1=np.linalg.norm(OFF[vr][I['LeftLeg']]);l2=np.linalg.norm(OFF[vr][I['LeftFoot']]);lim=(l1+l2)*.978;need=np.zeros(N);ank=[]
    for s,nme in enumerate(('Left','Right')):
        an=tg[s]+(PW[:,I[nme+'Foot']]-PW[:,I[nme+'ToeBase']]);ank.append(an);hp=PW[:,I[nme+'UpLeg']];dh=np.linalg.norm((an-hp)[:,[0,2]],axis=1);need=np.maximum(need,(hp[:,1]-an[:,1])-np.sqrt(np.maximum(.05,lim**2-dh**2)))
    need=np.clip(need,0,.13);mx=np.array([need[max(0,i-4):i+5].max() for i in range(N)]);drop=gs(mx,4);R[:,1]-=drop;PW=rfk(Qw,R,vr)
    for s,nme in enumerate(('Left','Right')):
        u,l,ft=I[nme+'UpLeg'],I[nme+'Leg'],I[nme+'Foot'];a=PW[:,u];b=PW[:,l];c=ank[s];d=c-a;L=np.linalg.norm(d,axis=1);L0=(l1+l2)*.965;L1=(l1+l2)*.997;Lc=np.where(L>L0,L0+(L1-L0)*(1-np.exp(-(L-L0)/(L1-L0))),L);d/=L[:,None];ca=np.clip((l1*l1+Lc*Lc-l2*l2)/(2*l1*Lc),-1,1);xx=l1*ca;hh=np.sqrt(np.maximum(0,l1*l1-xx*xx))
        fw=qr(Qw[:,u],np.array([0,0,1.]));pole=(b-a)-((b-a)*d).sum(1,keepdims=True)*d;pole=pole+.06*(fw-(fw*d).sum(1,keepdims=True)*d);pole/=np.linalg.norm(pole,axis=1,keepdims=True)+1e-9
        nb=a+d*xx[:,None]+pole*hh[:,None];nc=a+d*Lc[:,None];q1=frm(b-a,nb-a);Qw[:,u]=qm(q1,Qw[:,u]);q2=frm(qr(Qw[:,l],np.broadcast_to(OFF[vr][ft],b.shape)),nc-nb);Qw[:,l]=qm(q2,Qw[:,l])
    PW=rfk(Qw,R,vr);sl=[]
    for s,nme in enumerate(('Left','Right')):
        t=PW[:,I[nme+'ToeBase']];c=(con[1:,s]>.5)&(con[:-1,s]>.5);v=np.linalg.norm(np.diff(t[:,[0,2]],axis=0),axis=1)*FPS;sl.append(v[c].mean() if c.any() else 0)
    Ql=nq(qm(yq(-yaw)[:,None],Qw))
    ac=np.abs(np.diff(PW[:,J],2,axis=0)).max(-1)*3600;acc=ac.max();top=[(round(T[i+1],2),BN[J[j]],int(ac[i,j])) for i,j in (np.unravel_index(q,ac.shape) for q in np.argsort(-ac.ravel())[:400:60])];print('  ',id,top)
    print(id,f'jumps {len(jmp)} slip raw {np.mean(slip0):.2f} -> {np.mean(sl):.3f} m/s  drop {drop.max():.3f}  path err {np.linalg.norm(root-path,axis=1).max():.2f} maxacc {acc:.0f}\n   ',' '.join(lab),flush=True)
    return id,dict(n=N,q=base64.b64encode(np.round(Ql*32767).astype('<i2').tobytes()).decode(),r=base64.b64encode(np.concatenate([R,yaw[:,None]],1).astype('<f4').tobytes()).decode(),c=base64.b64encode(con.astype('u1').tobytes()).decode())
OFFTOE={v:[b for b in r if b['n']=='LeftToeBase'][0]['h'][1] for v,r in RIG.items()}
if __name__=='__main__':
    os.environ.setdefault('OMP_NUM_THREADS','1');ids=sys.argv[5].split(',') if len(sys.argv)>5 else [k for k in json.load(open(PATHS)) if k!='SHOT']
    old=json.load(open(OUT)) if os.path.exists(OUT) else {}
    with Pool(4) as po:
        for id,d in po.imap_unordered(solve,ids):old[id]=d
    json.dump(old,open(OUT,'w'))
