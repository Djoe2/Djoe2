import * as THREE from 'three';
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
export const PART={skin:0,shirt:1,shorts:2,socks:3,shoes:4,eyes:5,curl:6,scalp:7,shirtl:8,hand:9,brows:10,lashes:11,hair:12};
export const TEX={};let ENV=null;export const setEnv=t=>{ENV=t};
export let MOTION={};export let DATA={},CLIPS={},BI={},BN=[],PAR=[],KIDS=[];
export const TRUE_H={yamal:1.80,a:1.79,b:1.94,c:1.83,s:1.87}; // real player heights, metres
export async function loadAll(){
  await Promise.all(['yamal','a','b','c','s'].map(async k=>{const d=DATA[k]=await(await fetch('/assets/p_'+k+'.json')).json(),f=d.sc=TRUE_H[k]/d.height;d.height*=f;d.neck=d.neck.map(x=>x*f);for(const b of d.bones){b.h=b.h.map(x=>x*f);b.t=b.t.map(x=>x*f)}}));
  const mc=await (await fetch('/assets/mocap.json')).json();
  for(const k in mc){const c=mc[k];CLIPS[k]={...c,q:dec(c.q,Float32Array)}}
  MOTION=await(await fetch('/assets/motion.json')).json();for(const k in MOTION){const m=MOTION[k];m.q=dec(m.q,Int16Array);m.r=dec(m.r,Float32Array);m.c=dec(m.c,Uint8Array);calm(m)}
  await Promise.all(['skin_dark','skin_light','skin_mid','skin_mix','suit','suitl','h1','h2','h4','eye','eyeb','brow','lash','shoe'].map(n=>new THREE.TextureLoader().loadAsync('/assets/tex/'+n+'.webp').then(t=>{t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;TEX[n]=t})));
  BN=DATA.yamal.bones.map(b=>b.n);BN.forEach((n,i)=>BI[n]=i);PAR=DATA.yamal.bones.map(b=>b.p);
  KIDS=BN.map((_,i)=>{const r=[];BN.forEach((_,j)=>{let k=j;while(k>=0){if(k===i){r.push(j);break}k=PAR[k]}});return r});
}
// low-pass the upper body (gaussian over time): legs and root stay exactly as captured so boots keep their grip
function calm(m){const nb=31,q=m.q,src=Float32Array.from(q),S={LowerBack:3,Spine:3,Spine1:4,Neck:5,Neck1:5,Head:6};for(const s of['Left','Right'])Object.assign(S,{[s+'Shoulder']:5,[s+'Arm']:2.2,[s+'ForeArm']:2,[s+'Hand']:2.5,[s+'FingerBase']:5,[s+'HandFinger1']:5,[s[0]+'Thumb']:5});
  const names=BN.length?BN:DATA.yamal.bones.map(b=>b.n);names.forEach((n,i)=>{const sg=S[n];if(!sg)return;const r=Math.ceil(sg*2.5);for(let f=0;f<m.n;f++){const o=(f*nb+i)*4;const a=[0,0,0,0];for(let k=-r;k<=r;k++){const g=Math.max(0,Math.min(m.n-1,f+k)),p=(g*nb+i)*4,w=Math.exp(-k*k/(2*sg*sg));const d=src[p]*src[o]+src[p+1]*src[o+1]+src[p+2]*src[o+2]+src[p+3]*src[o+3]<0?-w:w;for(let j=0;j<4;j++)a[j]+=src[p+j]*d}const L=Math.hypot(...a)||1;for(let j=0;j<4;j++)q[o+j]=Math.round(a[j]/L*32767)}})}
// ---------- pose maths: q = global rotation delta per bone (body frame, facing +z) ----------
const NB=31,Q=THREE.Quaternion,V=THREE.Vector3;
export const newPose=()=>{const q=new Float32Array(NB*4);for(let i=0;i<NB;i++)q[i*4+3]=1;return{q,r:[0,null,0]}};
export function clip(name,t){const c=CLIPS[name],p=newPose();let f=t*c.fps;
  if(c.loop){f=((f%c.n)+c.n)%c.n}else f=Math.max(0,Math.min(c.n-1.001,f));
  const a=Math.floor(f),b=c.loop?(a+1)%c.n:Math.min(a+1,c.n-1),w=f-a;
  mixArr(c.q,a*NB*4,c.q,b*NB*4,w,p.q);
  p.r=[0,1,2].map(k=>c.r[a][k]*(1-w)+c.r[b][k]*w);return p}
function mixArr(A,ao,B,bo,w,O){for(let i=0;i<NB;i++){const o=i*4;let d=0;for(let k=0;k<4;k++)d+=A[ao+o+k]*B[bo+o+k];const s=d<0?-1:1;let l=0;
  for(let k=0;k<4;k++){const v=A[ao+o+k]*(1-w)+B[bo+o+k]*w*s;O[o+k]=v;l+=v*v}l=Math.sqrt(l)||1;for(let k=0;k<4;k++)O[o+k]/=l}}
export function mix(a,b,w){if(w<=0)return a;if(w>=1)return b;const p=newPose();mixArr(a.q,0,b.q,0,w,p.q);
  p.r=[0,1,2].map(k=>(a.r[k]??b.r[k])*(1-w)+(b.r[k]??a.r[k])*w);return p}
export function rotB(p,bone,ax,ay,az){const q=new Q().setFromEuler(new THREE.Euler(ax,ay,az,'YXZ'));return rotBQ(p,bone,q)}
const _q=new Q();
export function rotBQ(p,bone,q){for(const j of KIDS[BI[bone]]){_q.fromArray(p.q,j*4).premultiply(q).toArray(p.q,j*4)}return p}
export function fk(p,vr){const B=DATA[vr].bones,out=[];const v=new V();
  for(let i=0;i<NB;i++){const h=B[i].h;if(PAR[i]<0){out.push(new V(p.r[0]||0,p.r[1]??h[1],p.r[2]||0));continue}
    const ph=B[PAR[i]].h;v.set(h[0]-ph[0],h[1]-ph[1],h[2]-ph[2]).applyQuaternion(_q.fromArray(p.q,PAR[i]*4));out.push(out[PAR[i]].clone().add(v))}return out}
export function tip(p,vr,bone){const B=DATA[vr].bones[BI[bone]],o=fk(p,vr)[BI[bone]];return o.add(new V(B.t[0]-B.h[0],B.t[1]-B.h[1],B.t[2]-B.h[2]).applyQuaternion(_q.fromArray(p.q,BI[bone]*4)))}
// baked full-body track (60 Hz): pose in body frame + root
export function track(id,f){const m=MOTION[id],p=newPose();f=Math.max(0,Math.min(m.n-1.001,f));const a=Math.floor(f),w=f-a,o=NB*4;const A=new Float32Array(o),C=new Float32Array(o);for(let i=0;i<o;i++){A[i]=m.q[a*o+i]/32767;C[i]=m.q[(a+1)*o+i]/32767}
  mixArr(A,0,C,0,w,p.q);const g=k=>m.r[a*4+k]*(1-w)+m.r[a*4+4+k]*w;p.r=[0,g(1),0];return{p,x:g(0),z:g(2),yaw:g(3)}}
// move the pelvis but keep both boots where they are
export function shift(p,vr,dx,dy,dz){const P=fk(p,vr),F=['Left','Right'].map(s=>P[BI[s+'Foot']].clone()),q=['Left','Right'].map(s=>[p.q.slice(BI[s+'Foot']*4,BI[s+'Foot']*4+4),p.q.slice(BI[s+'ToeBase']*4,BI[s+'ToeBase']*4+4)]);p.r=[(p.r[0]||0)+dx,p.r[1]+dy,(p.r[2]||0)+dz];
  ['Left','Right'].forEach((s,i)=>{const K=fk(p,vr),k=K[BI[s+'Leg']],h=K[BI[s+'UpLeg']];const pole=k.clone().sub(h.clone().add(F[i]).multiplyScalar(.5)).add(new V(0,0,.15));ik(p,vr,s+'UpLeg',s+'Leg',s+'Foot',F[i],pole);p.q.set(q[i][0],BI[s+'Foot']*4);p.q.set(q[i][1],BI[s+'ToeBase']*4)});return p}
// two-bone IK in body frame
export function ik(p,vr,up,lo,end,target,pole,w=1){
  const P=fk(p,vr),a=P[BI[up]],b=P[BI[lo]],c=P[BI[end]];const l1=a.distanceTo(b),l2=b.distanceTo(c);
  const tgt=c.clone().lerp(target,w),d=tgt.clone().sub(a);let L=Math.min(d.length(),(l1+l2)*.995);d.normalize();
  const cosA=(l1*l1+L*L-l2*l2)/(2*l1*L),x=l1*Math.max(-1,Math.min(1,cosA)),h=Math.sqrt(Math.max(0,l1*l1-x*x));
  const pl=pole.clone().sub(d.clone().multiplyScalar(pole.dot(d))).normalize();
  const nb=a.clone().addScaledVector(d,x).addScaledVector(pl,h),nc=a.clone().addScaledVector(d,L);
  rotBQ(p,up,new Q().setFromUnitVectors(b.clone().sub(a).normalize(),nb.clone().sub(a).normalize()));
  const P2=fk(p,vr);rotBQ(p,lo,new Q().setFromUnitVectors(P2[BI[end]].clone().sub(P2[BI[lo]]).normalize(),nc.clone().sub(P2[BI[lo]]).normalize()));return p}
// ---------- hand-keyed stances ----------
export function stance(vr,{crouch=.5,wide=.12,arms=.35,fwd=.28,sway=0}={}){const p=newPose(),H=DATA[vr].bones[0].h[1];
  p.r=[sway,H-.24*crouch,0];
  const P=fk(p,vr);
  for(const s of['Left','Right']){const m=s==='Left'?1:-1,B=DATA[vr].bones;
    const f=B[BI[s+'Foot']].h;ik(p,vr,s+'UpLeg',s+'Leg',s+'Foot',new V(f[0]+m*wide,f[1]+.012,f[2]+(m>0?.10:-.08)),new V(m*.25,0,1));}
  for(const s of['Left','Right']){const i=BI[s+'Foot'];new Q().setFromEuler(new THREE.Euler(0,(s==='Left'?.25:-.25),0)).toArray(p.q,i*4);new Q().setFromEuler(new THREE.Euler(0,(s==='Left'?.25:-.25),0)).toArray(p.q,BI[s+'ToeBase']*4)}
  rotB(p,'LowerBack',fwd*.5,0,0);rotB(p,'Spine',fwd*.5,0,0);rotB(p,'Neck',-fwd*.8,0,0);
  rotB(p,'LeftArm',-.15,0,arms-.35);rotB(p,'RightArm',-.15,0,-arms+.35);rotB(p,'LeftForeArm',-.45,0,0);rotB(p,'RightForeArm',-.45,0,0);
  return p}
// ---------- rendering ----------
export const LIGHT={tones:null};
export function toonRamp(){const d=new Uint8Array([92,92,92,255, 160,160,160,255, 255,255,255,255, 255,255,255,255]);const t=new THREE.DataTexture(d,4,1);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t}
const geoCache={};
// relaxed half-closed hands: fingers are rolled round the knuckles in the rest mesh, thumb folded across
function fists(g,D,amt){const p=g.p,n=g.n,nV=p.length/3;for(const[S,sg]of[['Left',1],['Right',-1]]){const ids=[S+'Hand',S[0]+'Thumb',S+'FingerBase',S+'HandFinger1'].map(k=>BI[k]),W=new V(...D.bones[ids[0]].h),wt=(i,set)=>{let w=0;for(let k=0;k<4;k++)if(set.includes(g.si[i*4+k]))w+=g.sw[i*4+k];return w};
  const F=[],all=[];for(let i=0;i<nV;i++){const w=wt(i,ids);if(w>.3)all.push([i,w,wt(i,[ids[1]])>.5]);if(wt(i,[ids[3]])>.9)F.push(new V(p[i*3],p[i*3+1],p[i*3+2]))}
  const c=F.reduce((a,b)=>a.add(b),new V()).multiplyScalar(1/F.length),e=c.clone().sub(W).normalize();
  // palm normal = direction of least spread across the long axis
  let best=1e9,N=null;const x=new V(0,1,0).cross(e).normalize(),y=e.clone().cross(x);for(let a=0;a<180;a+=2){const d=x.clone().multiplyScalar(Math.cos(a/57.3)).addScaledVector(y,Math.sin(a/57.3));let q=0;for(const f of F)q+=f.clone().sub(c).dot(d)**2;if(q<best){best=q;N=d}}
  if(N.x*sg>0)N.negate();const L=N.clone().cross(e);const len=c.distanceTo(W),K=len*.74,rho=.0255/Math.max(.25,amt),cn=c.clone().sub(W).dot(N);let tl=0,tc=0;for(const q of all)if(q[2]){tl+=new V(p[q[0]*3],p[q[0]*3+1],p[q[0]*3+2]).sub(W).dot(L);tc++}tl=Math.sign(tl);
  const put=(i,v,m)=>{p[i*3]=v.x;p[i*3+1]=v.y;p[i*3+2]=v.z;n[i*3]=m.x;n[i*3+1]=m.y;n[i*3+2]=m.z};
  const TH=[];for(const[i,w,th]of all){const v=new V(p[i*3],p[i*3+1],p[i*3+2]).sub(W),m=new V(n[i*3],n[i*3+1],n[i*3+2]);let s=v.dot(e),l=v.dot(L),q=v.dot(N)-cn*Math.min(1,s/len);
    if(th){TH.push([i,v,m]);continue}
    else if(s>K-.012){const d=s-K,f=Math.max(0,d);l*=1-.22*amt*Math.min(1,f/.05);const ph=Math.min(f/rho,2.75*Math.min(1,amt+.1)),ex=f-ph*rho;const rr=rho-q;v.copy(W).sub(W).addScaledVector(e,Math.min(s,K)+Math.sin(ph)*rr+Math.cos(ph)*ex).addScaledVector(L,l).addScaledVector(N,cn+rho-Math.cos(ph)*rr+Math.sin(ph)*ex);m.applyAxisAngle(L,(()=>{const t=e.clone().applyAxisAngle(L,.1);return t.dot(N)>0?ph:-ph})())}
    put(i,v.add(W),m);if(w>.6){for(let k=0;k<4;k++){g.si[i*4+k]=ids[0];g.sw[i*4+k]=k?0:1}}}
  {let b=new V(),tp=new V(),k=0;TH.sort((a,c)=>a[1].length()-c[1].length());const m=Math.round(TH.length*.12);for(let i=0;i<m;i++){b.add(TH[i][1]);tp.add(TH[TH.length-1-i][1])}b.multiplyScalar(1/m);tp.multiplyScalar(1/m);const d0=tp.clone().sub(b),D1=d0.length();d0.normalize();const aim=e.clone().multiplyScalar(.62).addScaledVector(N,.66).addScaledVector(L,-tl*.42).normalize();const q=new Q().setFromUnitVectors(d0,aim),q0=new Q();
   for(const[i,v,mm]of TH){const u=Math.max(0,Math.min(1,v.clone().sub(b).dot(d0)/D1/.22+.35));const qq=q0.clone().slerp(q,u*amt);const r=v.clone().sub(b).applyQuaternion(qq).multiplyScalar(1-.08*u);put(i,r.add(b).add(W),mm.applyQuaternion(qq));for(let k=0;k<4;k++){g.si[i*4+k]=ids[0];g.sw[i*4+k]=k?0:1}}}}}
// boxy match shirt: sleeves run almost to the elbow and hang a little wide
function sleeves(g,D){const p=g.p,sl=g.slw=new Float32Array(p.length/3);for(const[S,sg]of[['Left',1],['Right',-1]]){const a=new V(...D.bones[BI[S+'Arm']].h),d=new V(...D.bones[BI[S+'ForeArm']].h).sub(a),L2=d.lengthSq();
  for(let i=0;i<p.length/3;i++){let w=0;for(let k=0;k<4;k++)if([BI[S+'Arm'],BI[S+'ForeArm']].includes(g.si[i*4+k]))w+=g.sw[i*4+k];if(w<.25)continue;w=Math.min(1,(w-.25)/.5);sl[i]=w;const v=new V(p[i*3],p[i*3+1],p[i*3+2]).sub(a),t=v.dot(d)/L2;if(t<.10)continue;const r=v.addScaledVector(d,-t),t2=t+(t-.10)*1.0*w,f=1+.20*w*Math.min(1,(t-.10)/.25);r.multiplyScalar(f).addScaledVector(d,t2).add(a);p[i*3]=r.x;p[i*3+1]=r.y;p[i*3+2]=r.z}}}
function buildGeo(vr,o){const D=DATA[vr],key=vr+o.hair+(o.gloves?1:0)+(o.long?1:0)+(o.curl??.9);if(geoCache[key])return geoCache[key];
  const P=[],N=[],SI=[],SW=[],PT=[],I=[],UV=[],CV=[];const add=(p,n,si,sw,idx,part,uv,cv,slw)=>{const b=P.length/3;for(let i=0;i<p.length/3;i++)CV.push(cv?cv[i]:0);for(const x of p)P.push(x);for(const x of n)N.push(x);for(const x of si)SI.push(x);for(const x of sw)SW.push(x);for(const x of uv)UV.push(x);for(let i=0;i<p.length/3;i++)PT.push(part+(slw?slw[i]*.4:0));for(const x of idx)I.push(x+b)};
  const get=k=>{const g=D.parts[k];return{p:dec(g.p,Float32Array).map(x=>x*D.sc),n:dec(g.n,Float32Array),uv:dec(g.uv,Float32Array),c:g.c?dec(g.c,Float32Array):null,si:dec(g.si,Uint16Array),sw:dec(g.sw,Float32Array),i:dec(g.i,Uint32Array)}};
  const hipY=D.bones[BI.LeftUpLeg].h[1],shx=D.bones[BI.LeftArm].h[0];const put=(k,part)=>{const g=get(k);if(k==='skin'&&!o.gloves)fists(g,D,o.curl??.9);if(k==='shirt')sleeves(g,D);add(g.p,g.n,g.si,g.sw,g.i,part,g.uv,g.c,g.slw);return g};
  put('skin',0);put(o.long?'shirtl':'shirt',o.long?8:1);put('shorts',2);put('socks',3);put('shoes',4);const ey=put('eyes',5);put('brows',10);put('lashes',11);if(o.gloves)put('hand',9);
  if(['h1','h2','h4'].includes(o.hair))put(o.hair,12);
  {const pp=[],nn=[],si=[],sw=[],id=[],uu=[];for(const[S,sg]of[['Left',1],['Right',-1]]){const f=D.bones[BI[S+'Foot']].h,t=D.bones[BI[S+'ToeBase']].h,dx=(t[0]-f[0])/(t[2]-f[2]);for(const[x,z]of[[-.022,.0],[.022,.0],[-.03,.10],[.03,.10],[-.032,.14],[.03,.14],[0,.175]]){const cz=f[2]-.05+z,cx=f[0]+dx*(z-.05)+x,b=pp.length/3,toe=z>.08;for(let r=0;r<2;r++)for(let k=0;k<6;k++){const a=k/6*6.283,R=r?.0045:.0075;pp.push(cx+Math.cos(a)*R,r?-.006:.010,cz+Math.sin(a)*R);nn.push(Math.cos(a),-.3,Math.sin(a));si.push(BI[S+(toe?'ToeBase':'Foot')],0,0,0);sw.push(1,0,0,0);uu.push(.5,.5)}for(let k=0;k<6;k++){const q=(k+1)%6;id.push(b+k,b+q,b+6+q,b+k,b+6+q,b+6+k)}for(let k=1;k<5;k++)id.push(b+6,b+6+k,b+7+k)}}add(pp,nn,si,sw,id,4,uu)}
  const s=get('scalp'),hb=BI.Head,top=D.height;
  if(o.hair==='curly'||o.hair==='twist'){ // real strand clumps: thin helical tubes rooted on the scalp
    const cu=o.hair==='curly';let sd=7;const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
    {const p=s.p.slice();for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++)p[i+k]+=s.n[i+k]*.003;add(p,s.n,s.si,s.sw,s.i,7,s.uv)}
    const T=s.i,cdf=[];let A=0;const a=new V(),b=new V(),c=new V(),n=new V(),u=new V(),w=new V(),q=new V(),d=new V();
    for(let i=0;i<T.length;i+=3){a.fromArray(s.p,T[i]*3);b.fromArray(s.p,T[i+1]*3);c.fromArray(s.p,T[i+2]*3);const y=(a.y+b.y+c.y)/3;const xm=Math.abs(a.x+b.x+c.x)/3,zm=(a.z+b.z+c.z)/3;A+=((cu?(y>top-.062+.35*Math.max(0,xm-.045)&&xm<.074):y>top-.088)?1:0)*b.clone().sub(a).cross(c.clone().sub(a)).length();cdf.push(A)}
    const M=cu?1150:620,SG=cu?15:7,RD=3;
    for(let m=0;m<M;m++){const r=rn()*A;let t=cdf.findIndex(x=>x>=r);let e=rn(),f=rn();if(e+f>1){e=1-e;f=1-f}a.fromArray(s.p,T[t*3]*3);b.fromArray(s.p,T[t*3+1]*3);c.fromArray(s.p,T[t*3+2]*3);
      const root=a.clone().multiplyScalar(1-e-f).addScaledVector(b,e).addScaledVector(c,f);n.fromArray(s.n,T[t*3]*3);
      const hi=Math.max(0,Math.min(1,(root.y-(top-(cu?.062:.088)))/.05));const len=(cu?.030+.046*hi:.012+.010*hi)*(.65+.7*rn());
      d.copy(n);if(cu)d.x*=.55;d.add(u.set((rn()-.5)*.9,(cu?.75:.35)+.25*rn(),(rn()-.5)*.9+.12)).normalize();u.set(rn()-.5,rn()-.5,rn()-.5).cross(d).normalize();w.copy(d).cross(u);
      const hr=cu?.0042+.0040*rn():.0012,turn=(cu?1.5+1.0*rn():.6)*Math.PI*2*(rn()<.5?-1:1),ph=rn()*6.28,th=cu?.0032+.0015*rn():.0030;const pp=[],nn=[],uu=[],si=[],sw=[],id=[];const sid=rn();
      const at=k=>{const g=k/SG;return q.copy(root).addScaledVector(d,len*g*(1-.22*g)).addScaledVector(u,hr*Math.min(1,g*3)*Math.cos(ph+turn*g)).addScaledVector(w,hr*Math.min(1,g*3)*Math.sin(ph+turn*g)).add(new V(n.x*len*.12*g*g,-len*.16*g*g,n.z*len*.16*g*g)).clone()};
      for(let k=0;k<=SG;k++){const c0=at(k),tn=at(Math.min(SG,k+.5)).sub(at(Math.max(0,k-.5))).normalize();const x=new V(.3,.9,.2).cross(tn).normalize(),y=tn.clone().cross(x);const rr=th*(1-.75*Math.pow(k/SG,3));
        for(let j=0;j<RD;j++){const an=j/RD*6.283,nx=x.clone().multiplyScalar(Math.cos(an)).addScaledVector(y,Math.sin(an));pp.push(c0.x+nx.x*rr,c0.y+nx.y*rr,c0.z+nx.z*rr);nx.addScaledVector(n,.55).normalize();nn.push(nx.x,nx.y,nx.z);uu.push(sid,k/SG);si.push(hb,0,0,0);sw.push(1,0,0,0);
          if(k<SG){const A0=k*RD+j,B0=k*RD+(j+1)%RD;id.push(A0,B0,B0+RD,A0,B0+RD,A0+RD)}}}
      add(pp,nn,si,sw,id,6,uu)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));g.setAttribute('part',new THREE.Float32BufferAttribute(PT,1));g.setAttribute('cav',new THREE.Float32BufferAttribute(CV,1));g.setIndex(I);{const J=[];for(let i=0;i<I.length;i+=3){const q=PT[I[i]];if(q<=4||q===7||q===8||q===9)J.push(I[i],I[i+1],I[i+2])}const e=new THREE.BufferGeometry();for(const k of['position','normal','skinIndex','skinWeight','part'])e.setAttribute(k,g.getAttribute(k));e.setIndex(J);g.userData.edge=e}
  const e=ey.p;let ex=0,eyy=0,ez=-9,c=0;for(let i=0;i<e.length;i+=3)if(e[i]>0){ex+=e[i];eyy+=e[i+1];ez=Math.max(ez,e[i+2]);c++}
  g.userData.eye=[ex/c,eyy/c,ez];geoCache[key]=g;return g}
function numTex(num,name,col){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.textAlign='center';x.fillStyle=col;x.strokeStyle=col;
  // left half = front, right half = back
  x.font='104px Anton';x.fillText(num,128,486);
  x.font='700 78px BarlowB';x.fillText(name,768,95);x.font='270px Anton';x.fillText(num,768,392);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const COL=h=>new THREE.Color(h);
// kits copied from photos of the match (30 Apr 2025), without crests, makers' marks or sponsors.  a/b halves, c collar+cuffs, st side panel
const KITS={barca:{a:'#1a3bb0',b:'#c01343',c:'#15234f',shorts:'#15234f',socks:'#15234f',num:'#f0cf62',st:'#15234f',pat:1},inter:{a:'#eceef3',b:'#eceef3',c:'#3f5688',shorts:'#eceef3',socks:'#eceef3',num:'#17264f',st:'#2a3c6c',pat:2},gk:{a:'#ffc414',b:'#ffc414',c:'#ffc414',shorts:'#ffc414',socks:'#ffd21c',num:'#17171d',st:'#f2b60e',pat:3}};
export const RAMP={t:null};
const FRAG_HEAD=`varying float vPart,vCav;varying vec3 vRest;varying vec3 vRestN;varying vec2 vU;uniform vec3 uSkin,uHair,uHair2,uA,uB,uC,uSh,uSo,uBoot,uBoot2,uEye,uRim;
uniform sampler2D uNum,tSkin,tSuit,tShoe,tHair,tEye,tBrow,tLash;uniform float uPov,uBeard,uTape,uElb,uNeck,uChest,uHip,uKnee,uCuff,uFade,uWrist,uCap,uTop;uniform vec4 uTint;uniform vec3 uSt,uWr,uWrD;uniform float uPat,uFx;uniform vec3 uArm,uArmD;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fld(vec2 p){return vn(p+vec2(vn(p*.7+3.)*1.6,vn(p*.9+9.)*1.1));}
float ink(float f,float w){float a=fwidth(f)+1e-5;return (1.-smoothstep(w*.5,w,abs(fract(f)-.5)/a))*(1.-smoothstep(.22,.5,a));}
vec3 camo(vec3 c,vec2 p){float f=vn(p*vec2(1.,.62)+vec2(vn(p*1.7)*2.2,vn(p*2.3+7.)*1.4));c=mix(c,vec3(1.,.33,.01),smoothstep(.55,.59,f)*.62);return mix(c,vec3(1.,.74,.16),smoothstep(.36,.32,f)*.5);}
vec3 gHair=vec3(0.);float gRough=.6,gAO=1.,gSSS=0.,gSheen=0.,gH=0.;vec2 gN=vec2(0.);
vec3 pert(vec3 N,vec2 t,vec2 uv){vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a=dFdx(uv),b=dFdy(uv);vec3 p1=cross(q1,N),p0=cross(N,q0);vec3 T=p1*a.x+p0*b.x,B=p1*a.y+p0*b.y;float d=max(dot(T,T),dot(B,B));float s=d==0.?0.:inversesqrt(d);return normalize(T*t.x*s+B*t.y*s+N);}
vec3 bumpN(vec3 N,float h){vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);vec3 r1=cross(Y,N),r2=cross(N,X);float d=dot(X,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-g);}
`;
const FRAG_COL=`
  int pt=int(vPart+.5); vec3 rp=vRest; vec3 c=uSkin; float ax=abs(rp.x);float as=dot(vec3(ax,rp.yz)-uArm,uArmD);bool slv=pt==1&&vPart>1.2;
  if(pt==0&&ax<.24&&rp.y<uNeck-.115&&rp.y>uHip)discard; if(pt==0&&ax>.088&&as<.60&&rp.y>uHip&&rp.y<uNeck+.05)discard; if(pt==1&&slv&&as>.70)discard; if(pt==1&&rp.y<uHip-.012+.018*cos(atan(rp.z,ax)*2.))discard; if(pt==3&&rp.y<.128)discard;
  if(uPov>.5&&rp.y>uNeck-.02&&(pt==0||pt>4)&&pt!=8&&pt!=9&&ax<.2)discard; if(uPov>.5&&(pt==1||pt==8)&&rp.y>uNeck-.05)discard;
  float bz=vRestN.z;float front=step(uEye.z-.05,rp.z);
  if(pt==0){ c=pow(texture2D(tSkin,vU).rgb,vec3(2.2))/.35; c=mix(vec3(dot(c,vec3(.33))),c,.75); c=uSkin*mix(vec3(1.),c,.34);{float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.12)*vec3(1.05,1.,.97);c=max(c,0.);} gRough=.50;gSSS=1.;
    float lx=rp.x/.026, ly=(rp.y-(uEye.y-.0715))/.011; float lip=front*(1.-smoothstep(.6,1.1,lx*lx+ly*ly)); c=mix(c,c*vec3(.95,.66,.64),lip*.55); gRough=mix(gRough,.34,lip);
    float be=step(ax,.105)*(1.-smoothstep(uEye.y-.072,uEye.y-.030,rp.y+.55*max(0.,.045-ax)-.25*max(0.,ax-.05)))*smoothstep(uNeck+.022,uNeck+.05,rp.y)*smoothstep(uEye.z-.135,uEye.z-.09,rp.z);
    float must=front*(1.-smoothstep(.024,.034,ax))*(1.-smoothstep(.0045,.0085,abs(rp.y-(uEye.y-.0575))));
    float bn=.62+.38*vn(rp.xy*vec2(1400.,420.)+rp.z*900.);be=max(be,must)*(1.-lip*.95)*uBeard*bn; c=mix(c,uHair2*.55,clamp(be,0.,.93)); gRough=mix(gRough,.75,be);
    float oil=front*(1.-smoothstep(.0,.03,ax))*smoothstep(uEye.y-.05,uEye.y+.05,rp.y); gRough-=.10*oil; 
    if(uTape>0.&&rp.x<0.&&length(vec3(ax,rp.yz)-uWr)<.11&&dot(vec3(ax,rp.yz)-uWr,uWrD)>-.062&&dot(vec3(ax,rp.yz)-uWr,uWrD)<-.004){float e=1.;c=vec3(.88)*(.90+.10*sin(dot(vec3(ax,rp.yz),uWrD)*700.));gSSS=0.;gRough=.9;}
    }
  if(pt==1||pt==8){ bool sl=slv||ax>.185+1.1*max(0.,uChest+.045-rp.y)&&rp.y>uChest-.12; float sd=rp.x>0.?1.:0.; if(sl||pt==8&&ax>.19) sd=1.-sd; c=mix(uB,uA,sd); if(!sl){float mid=smoothstep(.0,.03,ax);c*=mix(.93,1.,mid);}
    gRough=.72;gSheen=1.; vec2 uv=vec2(rp.x/.46,(rp.y-uChest)/.46);
    if(!sl&&uPat<1.5&&pt==1){float zs=rp.y>uNeck-.16?uArm.z:.02;float w=fwidth(rp.x)+.0006;float m=smoothstep(-w,w,rp.x);if(rp.z<zs)m=1.-m;c=mix(uB,uA,m);}
    if(uPat>2.5)c=camo(c,sl?vec2(as*7.,atan(vRestN.z,vRestN.y)*2.2):vec2(rp.x*17.+(bz>0.?0.:31.),rp.y*17.));
    vec2 fp=sl?vec2(as*3.2,atan(vRestN.z,vRestN.y)*1.3):vec2(rp.x*13.+rp.y*6.+(bz>0.?0.:17.),rp.y*3.2+rp.x*3.);
    float f0=fld(fp),f1n=f0*5.; float patch0=smoothstep(.34,.62,vn(fp*.55+5.));
    if(uPat<1.5){float tone=sin(f0*26.);c*=1.+.09*smoothstep(-.3,.3,tone);float k=ink(f1n,2.1)*patch0;c=mix(c,c*.45,k*.72);float k2=ink(f1n+.16,1.5)*patch0;c=mix(c,c*1.5+.02,k2*.55);}
    else{float px=sl?atan(vRestN.z,vRestN.y)*.055:rp.x;float a1=fwidth(px)/.0125;float ps=(1.-smoothstep(.06,.06+max(.10,a1*1.3),abs(fract(px/.0125)-.5)))*(1.-smoothstep(.35,.9,a1));c*=1.-.07*ps;float k=ink(f0*3.2,1.5)*patch0;c=mix(c,c*vec3(.50,.55,.70),k*.42);}
    {float yb=uNeck-.215;if(!sl&&ax>.05&&rp.y<yb&&abs(vRestN.x)>.45){float hw=uPat<1.5?.021:.040;hw*=smoothstep(yb,yb-.07,rp.y);float w=fwidth(rp.z)+.0005;float k=1.-smoothstep(hw-w,hw+w,abs(rp.z-.02));c=mix(c,(uPat>1.5&&uPat<2.5&&rp.z>.02+.030-.10*(yb-rp.y))?uSt*.55:uSt,k);}
     if(!sl&&rp.y>uNeck-.055&&ax<.11){float l=length(vec2(ax,rp.z-.01));float k=smoothstep(.004,.0,abs(l-.082)-.010);c=mix(c,uC,k);}
     if(uPat>1.5&&uPat<2.5&&!sl&&bz>.2&&ax<.07){float v=rp.y-(uNeck-.098+ax*1.05);float w=fwidth(v)+.0006;c=mix(c,uC,smoothstep(-w,w,v));if(rp.z>.03)c=mix(c,uSkin*.80,smoothstep(-w,w,v-.021));}
     if(slv){if(uPat<1.5){if(as>.635)c=uC;}else if(uPat<2.5){if(as>.575)c=as<.645?uC:as<.655?vec3(.86):as<.68?uSt*.5:vec3(.86);}}}
    if(bz>.0){uv.x=.25+uv.x*.5;}else{uv.x=.75-uv.x*.5;} uv.y=.5+uv.y; vec4 n=(uv.y>(bz>0.?.27:0.)&&uv.y<1.&&!sl&&ax<.2)&&bz<0.?texture2D(uNum,uv):vec4(0.); c=mix(c,n.rgb,n.a); gRough=mix(gRough,.5,n.a);
    // drape: real cloth-fold normal data, projected
    vec2 f1=vec2(.07+.24*(.5+rp.x*1.35*(bz>0.?1.:-1.)),.06+.46*clamp((rp.y-uHip)/.62,0.,1.)); if(sl)f1=vec2(.48+.20*clamp((ax-.18)/.2,0.,1.),.1+.3*fract((rp.y-rp.z)*1.9)); vec3 q=texture2D(tSuit,f1).rgb; float am=sl?.5:mix(.62,.28,smoothstep(uChest-.05,uNeck-.08,rp.y)); gN=(q.rg*2.-1.)*am; gAO=mix(1.,.45+.55*q.b,.55*am);{float v=clamp(-vCav,0.,1.3),r=clamp(vCav,0.,1.3);float iv=smoothstep(.42,.72,v);c=mix(c,c*.46,iv*(uPat>1.5?.22:.9));c*=1.+.16*smoothstep(.45,.75,r);gRough=.95;}
    float fd=clamp(1.-length(fwidth(rp.xy))*900.,0.,1.); vec2 w=rp.xy*vec2(760.,760.); gH=(sin(w.x)*sin(w.y))*.00010*fd; c*=1.-.05*fd*step(.3,sin(w.x)*sin(w.y)); }
  if(pt==2){if(rp.y<uKnee+.100||rp.y>uHip+.075)discard;c=uSh;if(uPat>2.5)c=camo(c,vec2(rp.x*17.+(vRestN.z>0.?5.:39.),rp.y*17.));{float hy=rp.y-uKnee-.100;if(uPat>1.5&&uPat<2.5){if(abs(rp.z-.012)<.036&&ax>.12)c=uSt;if(hy<.034)c=hy<.005?vec3(.86):hy<.013?uSt*.5:hy<.018?vec3(.86):uC;}else if(uPat<1.5&&ax>.12){float hw=.050*clamp((uHip-.09-rp.y)/(uHip-.09-uKnee-.10),0.,1.);float w=fwidth(rp.z)+.0005;c=mix(c,rp.x<0.?uB:uA,1.-smoothstep(hw-w,hw+w,abs(rp.z-.012)));}} vec3 q=texture2D(tSuit,vU).rgb; gN=(q.rg*2.-1.)*1.5; gAO=mix(1.,q.b,.8); gRough=.68;gSheen=1.; {vec2 sp=vec2(rp.x*11.+(vRestN.z>0.?0.:9.),rp.y*9.);float f=fld(sp*vec2(1.3,.5))*4.;c=mix(c,c*.5,ink(f,1.9)*.7*smoothstep(.35,.6,vn(sp*.6)));}
    {float ns=uPat<1.5?-1.:1.;if(rp.x*ns>0.&&vRestN.z>.15){vec2 q2=vec2((rp.x-.118*ns)/.085,(rp.y-uKnee-.172)/.085)+.5;if(q2.x>0.&&q2.x<1.&&q2.y>0.&&q2.y<1.){vec4 n=texture2D(uNum,vec2(.0625+q2.x*.125,q2.y*.25));c=mix(c,n.rgb,n.a);}}} float fd=clamp(1.-length(fwidth(rp.xy))*900.,0.,1.);gH=sin(rp.x*760.)*sin(rp.y*760.)*.0001*fd;}
  if(pt==3){c=uSo; float yy=rp.y; if(uPat>1.5&&uPat<2.5){float d=uKnee-.115-yy;if(d>-.002&&d<.118){float k=fract(d/.029);if(k<.15)c=uSt*.8;}}else if(yy<.165)c=vec3(.86); float a=atan(rp.z-.02,ax-.12);gH=sin(a*40.)*.00018;gAO=.94+.06*sin(a*40.);gRough=.85;gSheen=.6; gN=vec2(0.);float w=sin(rp.y*210.+sin(a*3.)*1.6)*(1.-smoothstep(uKnee-.34,uKnee-.24,rp.y))*.0006;gH+=w;}
  if(pt==4){vec3 t=pow(texture2D(tShoe,vU).rgb,vec3(2.2));float l=dot(t,vec3(.3,.5,.2)); float toe=smoothstep(.02,.13,rp.z); bool sock=rp.y>.088+.030*smoothstep(.05,-.04,rp.z); if(sock){c=uPat>1.5&&uPat<2.5?uSo*.95:vec3(.84);gRough=.85;float a=atan(rp.z-.02,ax-.12);gH=sin(a*46.)*.0004;}else{toe=smoothstep(.045,.050,rp.z+.25*(rp.y-.05));c=mix(uBoot,uBoot2,toe)*(.86+.4*min(l,.34)); if(rp.y<.016)c=mix(uBoot2,vec3(.9),.6);if(rp.y<.009)c=mix(uBoot,vec3(.1),.35);{float lx=ax-uFx-.14*(rp.z-.04);float lc=step(abs(lx),.019)*step(.045,rp.z)*step(rp.z,.118)*step(.35,vRestN.y);float z1=fract(rp.z/.0125+abs(lx)*16.);c=mix(c,z1<.38?vec3(.93):c*.42,lc);float sw=abs(rp.y-.030-.10*(rp.z-.02)-.25*(rp.z-.02)*(rp.z-.02));c=mix(c,mix(uBoot2,vec3(.95),.3),step(sw,.0045)*step(rp.z,.10)*step(-.03,rp.z)*step(abs(vRestN.y),.75));}gRough=.34;gH=l*.0012;}}
  if(pt==5){vec4 t=texture2D(tEye,vU);if(t.a<.9)discard;c=pow(t.rgb,vec3(2.2))*.9;c=mix(vec3(dot(c,vec3(.33))),c,.6);{float s=max(c.r-c.g,0.);if(s>.03&&uSkin.r<2.)c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.5,.95,.55),.75*smoothstep(.02,.08,s)*step(length(vec2(ax-uEye.x,rp.y-uEye.y)),.0085));}gRough=.08;float ey=rp.y-uEye.y;gAO=mix(.35,1.,smoothstep(.0105,.002,ey))*mix(.55,1.,smoothstep(.022,.010,abs(ax-uEye.x)));c*=gAO;}
  if(pt==6){float r=vU.x;c=mix(uHair2*.9,uHair*1.25,smoothstep(.05,.5,vU.y))*(.62+.66*r);gAO=mix(.16,1.,smoothstep(.1,.85,vU.y));gRough=.9;c=mix(uHair2*1.2,uHair*(.78+.26*r),smoothstep(.16,.58,vU.y+.12*(r-.5)));gAO=mix(.45,1.,smoothstep(.1,.6,vU.y));}
  if(pt==7){float tp=uCap*smoothstep(uTop-.062,uTop-.045,rp.y-.35*max(0.,ax-.045));c=mix(mix(uSkin*.55,uHair2,.45+.4*vn(rp.xz*900.+rp.y*700.)),uHair*.4,tp);if(uCap<.5)c=mix(c,uHair2,.6);gRough=.8;gAO=mix(.85,.5,tp);}
  if(pt==9){c=mix(vec3(.72,.95,.06),vec3(1.,.22,.36),smoothstep(.60,.64,vn(rp.xy*34.)));gRough=.7;}
  if(pt==10){vec4 t=texture2D(tBrow,vU);if(t.a<.06)discard;c=mix(uSkin*.8,uHair2*.6,smoothstep(.05,.75,t.a)*.88);gRough=.6;gSSS=.5;}
  if(pt==11){vec4 t=texture2D(tLash,vU);if(t.a<.35)discard;c=vec3(.012);gRough=.6;}
  if(pt==12){vec4 t=texture2D(tHair,vU);float a=t.a*(.75+.5*h21(floor(vU*700.)));if(a<.42)discard;float l=dot(pow(t.rgb,vec3(2.2)),vec3(.33));c=uHair*(.30+uFade*l);gRough=.44;gHair=uHair*.35;gH=l*.004;gAO=.45+.55*smoothstep(uEye.y-.03,uEye.y+.08,rp.y);}
  if(!gl_FrontFacing&&(pt==1||pt==2||pt==8)){c*=.28;gN=vec2(0.);}
  diffuseColor.rgb=c;`;
export class Player{
  constructor(o){Object.assign(this,o);const vr=o.vr,D=DATA[vr],g=buildGeo(vr,o),k=KITS[o.kit];this.eye=g.userData.eye;
    const B=D.bones;this.bones=B.map((b,i)=>{const n=new THREE.Bone();const ph=b.p<0?[0,0,0]:B[b.p].h;n.position.set(b.h[0]-ph[0],b.h[1]-ph[1],b.h[2]-ph[2]);return n});
    B.forEach((b,i)=>{if(b.p>=0)this.bones[b.p].add(this.bones[i])});
    const inv=B.map(b=>new THREE.Matrix4().makeTranslation(-b.h[0],-b.h[1],-b.h[2]));
    this.skel=new THREE.Skeleton(this.bones,inv);
    const J=n=>B[BI[n]].h;
    const hx=o.hair==='h1'?TEX.h1:o.hair==='h2'?TEX.h2:TEX.h4;
    const U={uSkin:{value:COL(o.skin)},uHair:{value:COL(o.hairCol||'#1a120d')},uHair2:{value:COL(o.hair2||o.hairCol||'#1a120d')},uA:{value:COL(k.a)},uB:{value:COL(k.b)},uC:{value:COL(k.c)},uSh:{value:COL(k.shorts)},uSo:{value:COL(k.socks)},
      uBoot:{value:COL(o.boot||'#ff3d6e')},uBoot2:{value:COL(o.boot2||'#ffffff')},uNum:{value:numTex(String(o.num),o.name||'',k.num)},uEye:{value:new V(...this.eye)},uBeard:{value:o.beard||0},uTape:{value:o.tape?1:0},uCap:{value:o.hair==='curly'?1:0},uTop:{value:D.height},uWrist:{value:J('RightHand')[1]},uArm:{value:new V(...J('LeftArm'))},uArmD:{value:(()=>{const d=new V(...J('LeftForeArm')).sub(new V(...J('LeftArm')));return d.multiplyScalar(1/d.lengthSq())})()},
      tSkin:{value:TEX[o.skinTex||'skin_light']},tSuit:{value:TEX.suit},tShoe:{value:TEX.shoe},tHair:{value:hx},tEye:{value:o.eyeb?TEX.eyeb:TEX.eye},tBrow:{value:TEX.brow},tLash:{value:TEX.lash},
      uElb:{value:J('RightHand')[1]+.055},uNeck:{value:J('Neck')[1]-.01},uChest:{value:J('Neck')[1]-.235},uHip:{value:J('LeftUpLeg')[1]},uKnee:{value:J('LeftLeg')[1]},uCuff:{value:J('LeftArm')[0]+(J('LeftForeArm')[0]-J('LeftArm')[0])*.60},uRim:{value:new THREE.Color('#bcd4ff')},uFade:{value:o.hair==='h2'?5:16},uPov:{value:0},uTint:{value:new THREE.Vector4(0,0,0,0)},uSt:{value:COL(k.st)},uWr:{value:new V(...J('LeftHand'))},uWrD:{value:new V(...J('LeftHand')).sub(new V(...J('LeftForeArm'))).normalize()},uPat:{value:k.pat},uFx:{value:J('LeftFoot')[0]}};
    this.U=U;
    const m=new THREE.MeshStandardMaterial({metalness:0,roughness:.6,side:THREE.DoubleSide,envMap:ENV,envMapIntensity:.55});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
      s.vertexShader='attribute float part,cav;varying float vPart,vCav;varying vec3 vRest;varying vec3 vRestN;varying vec2 vU;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPart=part;vCav=cav;vRest=position;vRestN=normal;vU=uv;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nREPL').replace('varying vec3 vViewPosition;','').replace('REPL','varying vec3 vViewPosition;\n'+FRAG_HEAD)
       .replace('#include <color_fragment>',FRAG_COL).replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gRough,.05,1.);')
       .replace('#include <normal_fragment_maps>',`if(pt==1||pt==8)normal=pert(normal,gN,rp.xy*vec2(bz>0.?1.:-1.,1.));else if(pt==2)normal=pert(normal,gN,vU);normal=bumpN(normal,gH);`)
       .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        vec3 VV=normalize(vViewPosition);float nv=saturate(dot(normal,VV));
        #if NUM_DIR_LIGHTS>0
        {vec3 Lc=directionalLights[0].color,Ld=directionalLights[0].direction;float nl=dot(normal,Ld);
         if(gSSS>0.){vec3 wrap=saturate((vec3(nl)+vec3(.38,.16,.09))/(1.+vec3(.38,.16,.09)))-saturate(nl);reflectedLight.directDiffuse+=wrap*Lc*diffuseColor.rgb*.318*.9*mix(vec3(1.),vec3(1.25,.7,.5),.5);
           float bk=pow(saturate(dot(VV,-Ld)),3.)*pow(1.-nv,2.);reflectedLight.directDiffuse+=bk*Lc*vec3(.5,.12,.05)*.10;}
         if(gHair.r+gHair.g>0.){vec3 H=normalize(Ld+VV);float s1=pow(saturate(dot(normal,H)),26.);reflectedLight.directSpecular+=gHair*Lc*s1*.16*gAO;reflectedLight.directDiffuse+=saturate((nl+.5)/1.5)*Lc*diffuseColor.rgb*.318*.35*gAO;}}
        #endif
        if(gSheen>0.)reflectedLight.indirectDiffuse+=diffuseColor.rgb*pow(1.-nv,3.)*.35*gSheen;
        {vec3 dc=max(diffuseColor.rgb,vec3(.012));float li=dot(reflectedLight.directDiffuse/dc,vec3(.333))*3.14159*.318;
         float a=smoothstep(.20,.27,li),h=smoothstep(.78,.86,li);vec3 warm=vec3(1.05,1.,.93),cool=vec3(.56,.64,.95);
         float g=smoothstep(.0,1.,li);vec3 tone=mix(cool*mix(.20,.46,smoothstep(.35,.8,dot(diffuseColor.rgb,vec3(.33)))),warm*(.62+.20*g),a)+warm*.13*h; if(gSSS>.5){float a2=smoothstep(.10,.34,li);tone=mix(vec3(.50,.25,.22)*.62,vec3(1.08,.96,.84)*(.60+.32*g),a2)+vec3(1.,.86,.66)*.12*h;} if(pt!=5){reflectedLight.directDiffuse=diffuseColor.rgb*tone;reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*.42;reflectedLight.directSpecular*=(pt==4?.5:.10);reflectedLight.indirectSpecular*=(pt==4?.6:.12);}}
        reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO*(pt==5?1.6:1.);reflectedLight.directDiffuse*=mix(1.,gAO,.45);`)
       .replace('#include <opaque_fragment>',`
        float rim=pow(1.-nv,3.6)*smoothstep(-.3,.6,normal.y+.2); if(pt!=5&&pt<10)outgoingLight+=uRim*rim*.38*gAO*(.25+diffuseColor.rgb);
        outgoingLight=mix(outgoingLight,uTint.rgb,uTint.a);
        #include <opaque_fragment>`)};
    m.customProgramCacheKey=()=>'toon15';
    this.mesh=new THREE.SkinnedMesh(g,m);this.mesh.castShadow=true;this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;this.ow={value:1};
    const em=new THREE.MeshBasicMaterial({color:'#05070f',side:THREE.BackSide});em.onBeforeCompile=s=>{s.uniforms.uNeck=U.uNeck;s.uniforms.uHip=U.uHip;s.uniforms.uCuff=U.uCuff;s.uniforms.uKnee=U.uKnee;s.uniforms.uPov=U.uPov;s.uniforms.uArm=U.uArm;s.uniforms.uArmD=U.uArmD;s.uniforms.ow=this.ow;s.vertexShader='attribute float part;varying float vP;varying vec3 vR;uniform float ow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=part;vR=position;').replace('#include <skinning_vertex>','#include <skinning_vertex>\n{vec3 on=(boneMatX*vec4(normal,0.)*skinWeight.x+boneMatY*vec4(normal,0.)*skinWeight.y+boneMatZ*vec4(normal,0.)*skinWeight.z+boneMatW*vec4(normal,0.)*skinWeight.w).xyz;float dd=length(cameraPosition-transformed);transformed+=normalize(on)*ow*clamp(dd*.0017,.0016,.020);}');
      s.fragmentShader='varying float vP;varying vec3 vR;uniform float uNeck,uHip,uCuff,uKnee,uPov;uniform vec3 uArm,uArmD;\n'+s.fragmentShader.replace('#include <color_fragment>','int pt=int(vP+.5);float ax=abs(vR.x);if(pt==0&&ax<.24&&vR.y<uNeck-.115&&vR.y>uHip)discard;float as=dot(vec3(ax,vR.yz)-uArm,uArmD);bool slv=pt==1&&vP>1.2;if(pt==0&&ax>.088&&as<.62&&vR.y>uHip&&vR.y<uNeck+.05)discard;if(pt==1&&slv&&as>.70)discard;if(pt==1&&vR.y<uHip-.012+.018*cos(atan(vR.z,ax)*2.))discard;if(pt==3&&vR.y<.128)discard;if(pt==2&&(vR.y<uKnee+.100||vR.y>uHip+.03))discard;if(uPov>.5&&vR.y>uNeck-.06)discard;')};
    em.customProgramCacheKey=()=>'edge9';this.out=new THREE.SkinnedMesh(g.userData.edge,em);this.out.frustumCulled=false;this.out.bind(this.skel,new THREE.Matrix4());this.out.bindMode='detached';this.out.bindMatrixInverse.identity();
    this.root=new THREE.Group();this.root.add(this.bones[0],this.mesh,this.out);
    this.mesh.bind(this.skel,new THREE.Matrix4());
    this.mesh.bindMode='detached';this.mesh.bindMatrixInverse.identity();
  }
  // pose in body frame; pos=[x,z], yaw, tilt=quaternion applied about ground/hip
  set(pose,x,z,yaw,{tilt=null,y=0,pivot='ground'}={}){
    const B=this.bones,q=pose.q,a=new Q(),b=new Q();
    for(let i=0;i<NB;i++){a.fromArray(q,i*4);if(PAR[i]>=0){b.fromArray(q,PAR[i]*4).invert();a.premultiply(b)}B[i].quaternion.copy(a)}
    const H=DATA[this.vr].bones[0].h;B[0].position.set(pose.r[0]||0,(pose.r[1]??H[1]),(pose.r[2]||0)+0);
    this.root.position.set(x,y,z);const yq=new Q().setFromAxisAngle(new V(0,1,0),yaw);if(tilt)yq.multiply(tilt);this.root.quaternion.copy(yq);
    this.root.updateMatrixWorld(true);
    // skinned vertices are produced in world space: mesh matrixWorld must be identity
    for(const m of[this.mesh,this.out]){m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;m.matrixWorld.identity()}
    this.skel.update();return this}
  world(bone,off=[0,0,0]){return new V(...off).applyMatrix4(this.bones[BI[bone]].matrixWorld)}
  ghost(col,op){this.U.uTint.value.set(...COL(col).toArray(),.82);for(const m of[this.mesh.material]){m.transparent=true;m.opacity=op;m.depthWrite=true}this.out.visible=false;this.mesh.castShadow=false}
}

// stadium reflections: dark sky, green turf bounce, four floodlight banks
export function stadiumEnv(R){const s=new THREE.Scene();const box=new THREE.Mesh(new THREE.SphereGeometry(40,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){vec3 c=mix(vec3(.10,.16,.36),vec3(.03,.05,.14),smoothstep(.0,.8,p.y));c=mix(c,vec3(.34,.33,.42),(1.-smoothstep(.0,.34,abs(p.y-.16))));c=mix(c,vec3(.05,.16,.05),1.-smoothstep(-.12,-.02,p.y));gl_FragColor=vec4(c,1.);}'}));s.add(box);
  for(const[x,z]of[[1,1],[-1,1],[1,-1],[-1,-1]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(13,6),new THREE.MeshBasicMaterial({color:new THREE.Color(16,15.5,14.5),side:THREE.DoubleSide}));m.position.set(x*22,20,z*22);m.lookAt(0,0,0);s.add(m)}
  const g=new THREE.PMREMGenerator(R),t=g.fromScene(s,.01,.1,100).texture;setEnv(t);return t}

const _m=new THREE.Matrix4(),_fr=(d,n)=>{const z=d.clone().cross(n).normalize();return _m.makeBasis(d,n,z).clone()};
export function armTo(p,vr,S,dU,dF,wrist,w){const B=DATA[vr].bones,h=n=>new V(...B[BI[n]].h),U0=h(S+'ForeArm').sub(h(S+'Arm')).normalize(),F0=h(S+'Hand').sub(h(S+'ForeArm')).normalize(),n0=U0.clone().cross(F0).normalize(),n1=dU.clone().cross(dF).normalize();
  const mk=(a,b)=>new Q().setFromRotationMatrix(_fr(b,n1).multiply(_fr(a,n0).transpose()));const qU=mk(U0,dU),qF=mk(F0,dF),qH=qF.clone();if(wrist)qH.premultiply(new Q().setFromAxisAngle(n1,wrist[0])).premultiply(new Q().setFromAxisAngle(dF,wrist[1]));
  const st=(n,q)=>{const o=BI[n]*4;_q.fromArray(p.q,o).slerp(q,w).toArray(p.q,o)};st(S+'Arm',qU);st(S+'ForeArm',qF);for(const n of[S+'Hand',S[0]+'Thumb',S+'FingerBase',S+'HandFinger1'])st(n,qH);return p}
