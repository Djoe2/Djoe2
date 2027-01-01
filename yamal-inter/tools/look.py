import sys,re,math
import numpy as np
def load(p):
    L=open(p).read().split('MOTION'); toks=L[0].split('\n'); names=[];off=[];par=[];ch=[];st=[];
    for l in toks:
        t=l.split()
        if not t: continue
        if t[0] in('ROOT','JOINT'): names.append(t[1]);par.append(st[-1] if st else -1);st.append(len(names)-1);off.append(0);ch.append(0)
        elif t[0]=='End': names.append('E'+names[st[-1]]);par.append(st[-1]);st.append(len(names)-1);off.append(0);ch.append([])
        elif t[0]=='OFFSET': off[st[-1]]=np.array(list(map(float,t[1:4])))
        elif t[0]=='CHANNELS': ch[st[-1]]=t[2:]
        elif t[0]=='}': st.pop()
    D=np.array([list(map(float,l.split())) for l in L[1].strip().split('\n')[2:]])
    return names,par,off,ch,D
def rot(a,d):
    c,s=math.cos(math.radians(d)),math.sin(math.radians(d))
    return np.array({'X':[[1,0,0],[0,c,-s],[0,s,c]],'Y':[[c,0,s],[0,1,0],[-s,0,c]],'Z':[[c,-s,0],[s,c,0],[0,0,1]]}[a])
def fk(m,f):
    n,par,off,ch,D=m;k=0;G=[];P=[]
    for i in range(len(n)):
        R=np.eye(3);T=np.array(off[i],float)
        for c in ch[i]:
            v=D[f][k];k+=1
            if c.endswith('position'): T['XYZ'.index(c[0])]=v if par[i]<0 else T['XYZ'.index(c[0])]
            else: R=R@rot(c[0],v)
        if par[i]<0: G.append(R);P.append(T)
        else: P.append(P[par[i]]+G[par[i]]@T);G.append(G[par[i]]@R)
    return dict(zip(n,P))
if __name__=='__main__':
    for p in sys.argv[1:]:
        m=load(p); N=len(m[4]); fs=list(range(1,N,6)); Q=[fk(m,f) for f in fs]
        if p==sys.argv[1]: print(m[0])
        hip=np.array([q['Hips'] for q in Q]); s=0.0564 # m per unit approx
        for side in('Left','Right'):
            ft=np.array([q[side+'Foot'] for q in Q]); v=np.linalg.norm(np.diff(ft,axis=0),axis=1)*s/(6/120); i=v.argmax(); print(p,side,'peakfoot %.1f m/s at f%d'%(v[i],fs[i]),end=' ')
        d=np.diff(hip[:,[0,2]],axis=0); sp=np.linalg.norm(d,axis=1)*s*20; h=np.degrees(np.unwrap(np.arctan2(d[:,1],d[:,0])))
        print('hipspd med %.1f max %.1f'%(np.median(sp),sp.max()),'turn %.0f'%(h[-2]-h[2]),'dur %.1f'%(N/120))
