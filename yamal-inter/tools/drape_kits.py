"""Real drape for the shirts: simulate the shirt mesh over the body in Blender, keep vertex order. cloth.py in.json out.json"""
import bpy,json,base64,sys,numpy as np
from mathutils import Vector
src,dst=sys.argv[-2:]
D=json.load(open(src));P=D['parts']
f=lambda s,t:np.frombuffer(base64.b64decode(s),t)
enc=lambda a:base64.b64encode(a.tobytes()).decode()
def weld(p,i):
    u,inv=np.unique(p.round(5),axis=0,return_inverse=True);inv=inv.reshape(-1);F=inv[i.reshape(-1,3)];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];return u,inv,F
def mk(n,v,F):
    m=bpy.data.meshes.new(n);m.from_pydata(v.tolist(),[],F.tolist());m.update();o=bpy.data.objects.new(n,m);bpy.context.collection.objects.link(o);return o
hip=[b for b in D['bones'] if b['n']=='LeftUpLeg'][0]['h'][1];neck=[b for b in D['bones'] if b['n']=='Neck'][0]['h'][1]
for name in('shirt','shirtl'):
    if name not in P:continue
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.gravity=(0,-9.81,0);sc.frame_end=70
    for c in('skin','shorts'):
        v,_,F=weld(f(P[c]['p'],'f4').reshape(-1,3),f(P[c]['i'],'u4'));o=mk(c,v,F);o.modifiers.new('c','COLLISION');o.collision.thickness_outer=.004;o.collision.cloth_friction=8
    p=f(P[name]['p'],'f4').reshape(-1,3);i=f(P[name]['i'],'u4');v,inv,F=weld(p,i);n=f(P[name]['n'],'f4').reshape(-1,3);vn=np.zeros_like(v);np.add.at(vn,inv,n);vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9
    # loose match cut: a little more room at the waist
    k=np.clip((neck-.12-v[:,1])/(neck-.12-hip),0,1);v2=v+vn*(.004+.012*k[:,None])
    o=mk('cloth',v2,F);bpy.context.view_layer.objects.active=o
    w=o.vertex_groups.new(name='pin');ax=abs(v[:,0])
    for a in range(len(v)):
        g=max(float(np.clip((v[a,1]-(neck-.20))/.10,0,1)),float(np.clip((ax[a]-.135)/.045,0,1))*float(v[a,1]>neck-.32))  # shoulders and sleeves stay on the arm
        if g>0:w.add([a],g,'REPLACE')
    m=o.modifiers.new('cl','CLOTH');s=m.settings;s.quality=7;s.mass=.22;s.tension_stiffness=18;s.compression_stiffness=10;s.shear_stiffness=6;s.bending_stiffness=.18;s.tension_damping=8;s.compression_damping=8;s.air_damping=2;s.vertex_group_mass='pin';s.pin_stiffness=30;s.shrink_min=-.085;s.shrink_max=-.085
    c=m.collision_settings;c.collision_quality=3;c.distance_min=.004;c.use_self_collision=False;m.point_cache.frame_end=70
    for fr in range(1,71):sc.frame_set(fr)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());q=np.zeros(len(v)*3,'f4');e.data.vertices.foreach_get('co',q);q=q.reshape(-1,3)
    d=np.linalg.norm(q-v2,axis=1);bad=d>.09;q[bad]=v2[bad]
    # light smoothing, then smooth normals and a cavity value (valley -1 .. ridge +1)
    E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);E=np.unique(np.sort(E,1),axis=0)
    def lap(x):
        a=np.zeros_like(x);c=np.zeros(len(x));np.add.at(a,E[:,0],x[E[:,1]]);np.add.at(a,E[:,1],x[E[:,0]]);np.add.at(c,E[:,0],1);np.add.at(c,E[:,1],1);return a/np.maximum(c,1).reshape((-1,)+(1,)*(x.ndim-1))
    for _ in range(2):q=q*.5+lap(q)*.5
    fn=np.cross(q[F[:,1]]-q[F[:,0]],q[F[:,2]]-q[F[:,0]]);N=np.zeros_like(q)
    for a in range(3):np.add.at(N,F[:,a],fn)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    if (N*vn).sum(1).mean()<0:N=-N
    sm=q.copy()
    for _ in range(14):sm=lap(sm)
    cav=((q-sm)*N).sum(1);cav/=np.percentile(abs(cav),92)+1e-9;cav=np.clip(cav,-1.5,1.5)
    for _ in range(1):cav=cav*.5+lap(cav)*.5
    P[name]['p']=enc(q[inv].astype('f4'));P[name]['n']=enc(N[inv].astype('f4'));P[name]['c']=enc(cav[inv].astype('f4'))
    print(src[-12:],name,len(v),'moved mean %.3f max %.3f bad %d'%(d.mean(),d.max(),bad.sum()),flush=True)
json.dump(D,open(dst,'w'),separators=(',',':'))
