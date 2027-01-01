"""CMU mocap (free use) -> per-bone rotation deltas on our rig -> assets/mocap.json"""
import sys,json,base64,numpy as np
sys.path.insert(0,sys.argv[3]); from look import load,fk,rot
M=sys.argv[1]; pl=json.load(open(sys.argv[2]))['yamal']; B=pl['bones']; bn=[b['n'] for b in B]
ren={'LeftHandFinger1':'LeftHandIndex1','RightHandFinger1':'RightHandIndex1'}
nz=lambda v:v/max(1e-9,np.linalg.norm(v))
def between(a,b):
    a,b=nz(a),nz(b);c=np.dot(a,b);x=np.cross(a,b)
    K=np.array([[0,-x[2],x[1]],[x[2],0,-x[0]],[-x[1],x[0],0]]);return np.eye(3)+K+K@K/(1+c+1e-9)
def q(R):
    t=np.trace(R)
    if t>0: s=2*np.sqrt(t+1);return np.array([(R[2,1]-R[1,2])/s,(R[0,2]-R[2,0])/s,(R[1,0]-R[0,1])/s,s/4])
    i=int(np.argmax(np.diag(R)));j,k=(i+1)%3,(i+2)%3;s=2*np.sqrt(max(1e-9,1+R[i,i]-R[j,j]-R[k,k]));o=np.zeros(4)
    o[i]=s/4;o[3]=(R[k,j]-R[j,k])/s;o[j]=(R[j,i]+R[i,j])/s;o[k]=(R[k,i]+R[i,k])/s;return o
def glob(m,f):
    n,par,off,ch,D=m;k=0;G=[];root=None
    for i in range(len(n)):
        R=np.eye(3);T=[0,0,0]
        for c in ch[i]:
            v=D[f][k];k+=1
            if c.endswith('position'):T['XYZ'.index(c[0])]=v
            else:R=R@rot(c[0],v)
        if par[i]<0: root=np.array(T);G.append(R)
        else:G.append(G[par[i]]@R)
    return G,root
Yr=lambda a:rot('Y',np.degrees(a))
def bake(file,a,b,step,yaw='travel',mirror=False,contact=None,loop=False):
    m=load(f'{M}/{file}.bvh');n,par,off,ch,D=m;ix={x:i for i,x in enumerate(n)}
    cm={}
    for i,p in enumerate(par): cm.setdefault(p,[]).append(i)
    A={}
    for x in bn:
        b0=B[bn.index(x)]; src=ren.get(x,x)
        if any(k in x for k in('UpLeg','Leg','Foot','Arm','Hand','Finger','Shoulder')) and 'Toe' not in x and 'Hip' not in x:
            kids=[off[c] for c in cm.get(ix[src],[]) if 'Thumb' not in n[c]]
            d=np.array(b0['t'])-np.array(b0['h']); 
            if 'Hand' in x or 'Finger' in x: # keep wrist aligned with forearm
                f=[z for z in B if z['n']==x.split('Hand')[0].split('Finger')[0]+'ForeArm'][0]; d=np.array(f['t'])-np.array(f['h'])
                fs=ix[f['n']]; kids=[off[ix[f['n'].replace('ForeArm','Hand')]]]
            A[x]=between(d,kids[0]) if kids and np.linalg.norm(kids[0])>1e-6 else np.eye(3)
        else:A[x]=np.eye(3)
    for s in('Left','Right'):
        A[s+'ToeBase']=A[s+'Foot']; A[s[0]+'Thumb']=A[s+'Hand']
    # scale from leg length
    ll=lambda s:np.linalg.norm(off[ix[s+'Leg']])+np.linalg.norm(off[ix[s+'Foot']])
    H={z['n']:np.array(z['h']) for z in B}; mh=np.linalg.norm(H['LeftLeg']-H['LeftUpLeg'])+np.linalg.norm(H['LeftFoot']-H['LeftLeg']); sc=mh/ll('Left')
    fr=list(range(a,b,step)); GG=[glob(m,f) for f in fr]; R=np.array([g[1] for g in GG])*sc
    if yaw=='travel': d=R[-1]-R[0]; y=np.arctan2(d[0],d[2])
    elif yaw=='kick':
        s='Right';P=[fk(m,f)[s+'Foot'] for f in(contact-8,contact-2)];d=P[1]-P[0]; y=np.arctan2(d[0],d[2])
    else: y=yaw
    Ry=Yr(-y); Q=np.array([[q(Ry@g[0][ix[ren.get(x,x)]]@A[x]) for x in bn] for g in GG])
    # ground: lowest toe/ankle over the clip -> matches rig
    fy=min(min(fk(m,f)[s+'ToeBase'][1],fk(m,f)[s+'Foot'][1]) for f in fr for s in('Left','Right'))*sc
    R=(Ry@R.T).T; o=R[0].copy() if contact is None else R[(contact-a)//step].copy()
    R[:,0]-=o[0];R[:,2]-=o[2];R[:,1]-=fy-0.028
    if mirror:
        sw=[bn.index(x.replace('Left','#').replace('Right','Left').replace('#','Right') if ('Left' in x or 'Right' in x) else ({'LHipJoint':'RHipJoint','RHipJoint':'LHipJoint','LThumb':'RThumb','RThumb':'LThumb'}.get(x,x))) for x in bn]
        Q=Q[:,sw]*np.array([1,-1,-1,1]);R=R*np.array([-1,1,1])
    speed=None
    if loop:
        # best cycle
        N=len(Q);best=None
        for i in range(0,N//2):
            for j in range(i+int(.5*120/step),min(N,i+int(1.35*120/step))):
                e=np.sum(1-np.abs(np.sum(Q[i]*Q[j],1)))+np.sum(1-np.abs(np.sum(Q[min(i+2,N-1)]*Q[min(j+2,N-1)],1)))
                if best is None or e<best[0]:best=(e,i,j)
        e,i,j=best; L=j-i; speed=float(np.linalg.norm((R[j]-R[i])[[0,2]])/(L*step/120))
        q0=Q[i:j].copy();r0=R[i:j].copy(); w=max(3,L//5)
        # crossfade tail toward start pose
        for k in range(w):
            t=(k+1)/(w+1);t=t*t*(3-2*t); src=i-(w-k)
            tgt=Q[src] if src>=0 else Q[i]; sg=np.sign(np.sum(q0[L-w+k]*tgt,1))[:,None]
            x=q0[L-w+k]*(1-t)+tgt*sg*t; q0[L-w+k]=x/np.linalg.norm(x,axis=1)[:,None]
            r0[L-w+k,1]=r0[L-w+k,1]*(1-t)+R[max(src,0) if src>=0 else i,1]*t
        r0[:,[0,2]]=0;Q,R=q0,r0; print(file,'cycle',L*step/120,'err %.3f'%e,'speed %.2f'%speed)
    # sign continuity
    for k in range(1,len(Q)):
        s=np.sign(np.sum(Q[k]*Q[k-1],1));s[s==0]=1;Q[k]*=s[:,None]
    print(file,'frames',len(Q),'root y %.2f..%.2f'%(R[:,1].min(),R[:,1].max()))
    return dict(n=len(Q),fps=120/step,q=base64.b64encode(Q.astype('f4').tobytes()).decode(),r=np.round(R,4).tolist(),speed=speed,contact=None if contact is None else (contact-a)/120,loop=loop)
C={}
C['run']=bake('16_46',1,137,2,loop=True); C['run2']=bake('09_03',1,129,2,loop=True); C['run3']=bake('16_45',1,136,2,loop=True)
C['jog']=bake('16_35',1,163,2,loop=True); C['walk']=bake('16_47',100,400,2,loop=True); C['dribble']=bake('10_04',60,480,2,loop=True)
C['kick']=bake('11_01',330,560,1,yaw='kick',mirror=True,contact=408)
C['kick2']=bake('10_03',50,300,1,yaw='kick',mirror=True,contact=138)
json.dump(C,open(sys.argv[4],'w'))
