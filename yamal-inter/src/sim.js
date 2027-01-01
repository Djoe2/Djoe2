import * as THREE from 'three';import * as B from './body.js';
const V=THREE.Vector3,Q=THREE.Quaternion;export const TC=5.42,TG=6.24; // strike, ball at post
export const POST=new V(52.47,1.62,-3.56);
export const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},lp=(a,b,t)=>a+(b-a)*t;
const angl=(a,b,t)=>{let d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*t};
export const CAST={
 Y:{vr:'yamal',kit:'barca',num:19,name:'LAMINE YAMAL',skin:'#b07a52',skinTex:'skin_mix',hair:'curly',hairCol:'#ecc47a',hair2:'#20140d',boot:'#ff3f9a',boot2:'#a5ecf2',tape:1,
   k:[[-1.5,13.4,29.8],[0,14,29.2],[.5,14.15,29.15],[.85,14.4,28.5],[1.35,16.6,27.4],[2.2,22.6,24.2],[3,28.2,20.6],[3.35,30.4,18.7],[3.7,31.8,16.3],[4.2,34.2,13.6],[4.7,36,11.7],[5,36.6,10.4],[5.42,37.5,8.7],[6.1,38.9,7.7],[6.9,41,8.4],[8,44.5,13],[9.5,47.3,20],[11,49,27],[13,50,31]]},
 T:{vr:'b',kit:'inter',num:9,name:'THURAM',skin:'#734a31',skinTex:'skin_dark',hair:'twist',hairCol:'#14100d',beard:0.35,boot:'#ff7a1a',boot2:'#fff',look:1,k:[[-1.5,14.5,29.7],[0,14.82,29.15],[.5,14.9,29.12],[.85,15.1,29.35],[1.35,15.0,29.9],[2.2,17.6,28.6],[3,22.5,25],[4,29.5,19.5],[5.42,36,14.2],[7,39,12],[9,40,11.6]]},
 M:{vr:'a',kit:'inter',num:22,name:'MKHITARYAN',skin:'#c98f6c',skinTex:'skin_mid',hair:'h4',hairCol:'#17110d',beard:0.75,boot:'#1d1d26',boot2:'#e8e8f0',look:1,k:[[-1.5,34,16],[0,33.6,17.2],[2,33,18.4],[2.8,32,19.7],[3.35,31.7,20.4],[3.8,32.0,20.0],[4.5,32.6,16.0],[5.42,34.7,10.9],[7,37,8.6],[9,37.6,8.2]]},
 L:{vr:'s',kit:'inter',num:15,name:'ACERBI',skin:'#cf9a78',skinTex:'skin_light',hair:'h1',hairCol:'#2a1c13',beard:0.8,boot:'#e9ff3a',boot2:'#111',look:1,k:[[-1.5,42.6,5.5],[0,42.1,6.7],[2.5,41.3,8.1],[3.8,40.8,9.0],[4.7,40.3,9.5],[5.42,39.95,9.55],[6.5,40.3,8.9],[9,40.5,8.7]]},
 D:{vr:'c',kit:'inter',num:95,name:'BASTONI',skin:'#d2a080',skinTex:'skin_light',hair:'h2',hairCol:'#4a3220',beard:0.3,boot:'#fff',boot2:'#2a63c9',look:1,k:[[-1.5,44,2.5],[0,43.5,3.6],[3,42.6,5.6],[4.6,42.0,7.0],[5.42,41.7,7.55],[7,41.9,7.0],[9,42.1,6.6]]},
 E:{vr:'a',kit:'inter',num:32,name:'DIMARCO',skin:'#d0997a',skinTex:'skin_mid',hair:'none',hairCol:'#c9a86a',hair2:'#a58250',beard:0.6,boot:'#ff3d6e',boot2:'#fff',look:1,k:[[-1.5,39,21.5],[0,39,20.4],[2.5,39.2,18.8],[4,39.5,16.0],[5.42,39.9,12.2],[6.5,40.2,11],[9,40.4,10.6]]},
 F:{vr:'b',kit:'inter',num:31,name:'BISSECK',skin:'#7b5036',skinTex:'skin_dark',hair:'twist',hairCol:'#15100c',beard:0.3,boot:'#28d7e8',boot2:'#fff',look:1,k:[[-1.5,45,-4],[0,44.6,-3],[3,44,-1.4],[5.42,43.9,1.3],[6.4,45.4,.4],[9,46,0]]},
 G:{vr:'c',kit:'inter',num:20,name:'ÇALHANOĞLU',skin:'#cb9470',skinTex:'skin_mid',hair:'h4',hairCol:'#150f0b',beard:0.9,boot:'#f2f2f5',boot2:'#ff7a1a',look:1,k:[[-1.5,33,1.5],[0,33.6,2.6],[2.6,34.6,5.0],[3.9,35.5,6.5],[4.6,36.15,7.25],[5.1,36.5,6.95],[5.42,36.75,6.45],[6.4,37.3,5.6],[9,37.6,5.3]]},
 S:{vr:'s',kit:'gk',num:1,name:'SOMMER',skin:'#d6a484',skinTex:'skin_light',hair:'h1',hairCol:'#8a6a42',hair2:'#6f5230',beard:0.15,eyeb:1,gloves:1,long:1,boot:'#fff',boot2:'#1a1a22',look:1,k:[[-1.5,50.6,1.7],[0,50.7,1.7],[4,51.1,1.35],[5.42,51.25,.75],[5.62,51.25,.6],[12,51.25,.6]]},
 b1:{vr:'yamal',kit:'barca',num:7,name:'FERRAN',skin:'#cf9a76',skinTex:'skin_light',hair:'h4',hairCol:'#2a1b12',beard:0.3,boot:'#fff',look:1,k:[[-1.5,38,2],[0,39,2.6],[3,42.8,3.6],[5.42,44.2,4.4],[6.6,45.6,5.6],[8,45,11],[10,45.8,18],[13,47,28]]},
 b2:{vr:'c',kit:'barca',num:20,name:'OLMO',skin:'#d3a07e',skinTex:'skin_light',hair:'h1',hairCol:'#553922',beard:0.4,boot:'#ff7a1a',look:1,k:[[-1.5,29,7],[0,30.5,7.4],[3,37,9.2],[4.4,40,10.2],[5.42,41.0,10.5],[7,41.6,10.6],[9,43.4,15.5],[11,46.0,24],[13,47,29]]},
 b3:{vr:'b',kit:'barca',num:23,name:'KOUNDÉ',skin:'#4f3120',skinTex:'skin_dark',hair:'twist',hairCol:'#120d0a',boot:'#28d7e8',look:1,k:[[-1.5,6,27],[0,8,27],[2,15,30],[4,25,29.5],[5.42,31,27.5],[7,37,23],[9,44.5,22],[11,48,27.5],[13,49,31]]},
};
export const HZ=120,T0=-1.5,T1=13;const NT=Math.round((T1-T0)*HZ)+1;
export const TAB={};export const PL={};
export function initSim(scene){
  for(const id in CAST){const c=CAST[id];PL[id]=new B.Player(c);PL[id].id=id;scene.add(PL[id].root);
    const K=c.k,n=K.length,m=[];for(let i=0;i<n;i++){const a=K[Math.max(0,i-1)],b=K[Math.min(n-1,i+1)],d=b[0]-a[0];m.push([(b[1]-a[1])/d,(b[2]-a[2])/d])}
    const t={x:new Float32Array(NT),z:new Float32Array(NT),v:new Float32Array(NT),y:new Float32Array(NT),ph:new Float32Array(NT),vx:new Float32Array(NT),vz:new Float32Array(NT)};let s=0;
    for(let i=0;i<NT;i++){const T=T0+i/HZ;while(s<n-2&&T>K[s+1][0])s++;const a=K[s],b=K[s+1],h=b[0]-a[0],u=cl((T-a[0])/h),u2=u*u,u3=u2*u;for(const[k,o]of[['x',1],['z',2]])t[k][i]=(2*u3-3*u2+1)*a[o]+(u3-2*u2+u)*h*m[s][o-1]+(-2*u3+3*u2)*b[o]+(u3-u2)*h*m[s+1][o-1]}
    for(let i=0;i<NT;i++){const a=Math.max(0,i-5),b=Math.min(NT-1,i+5);t.vx[i]=(t.x[b]-t.x[a])/(b-a)*HZ;t.vz[i]=(t.z[b]-t.z[a])/(b-a)*HZ;t.v[i]=Math.hypot(t.vx[i],t.vz[i])}
    TAB[id]=t}
  for(const id in CAST){const t=TAB[id],Y=TAB.Y;let yaw=0,ph=(id.charCodeAt(0)*.37)%1;
    for(let i=0;i<NT;i++){const T=T0+i/HZ,v=t.v[i];let vy=v>.15?Math.atan2(t.vx[i],t.vz[i]):yaw;const ly=Math.atan2(Y.x[i]-t.x[i],Y.z[i]-t.z[i]);let tgt;
      if(id==='Y'){tgt=T<.62?-Math.PI/2-.1*Math.sin(T*3):vy;if(T>=.62&&T<1.3){const e=sm(.62,1.25,T);tgt=lp(-Math.PI/2,vy-2*Math.PI*(vy>0?1:0),e)}yaw=T<1.3?tgt:angl(yaw,tgt,T<1.32?1:.22)}
      else{const w=id==='S'?1:1-sm(2.4,4.6,v);tgt=angl(vy,ly,w);yaw=i?angl(yaw,tgt,.085):tgt}
      t.y[i]=yaw;const fw=Math.cos(vy-yaw)>=-.1?1:-1;const cs=v>2.3?4.4:1.4,cyc=v>2.3?.683:1.1;const cad=v<.15?0:Math.pow(v/cs,.62)/cyc;ph+=fw*cad/HZ;t.ph[i]=ph}}
  // ball release point = left boot at contact
  const st=act('Y',TC);PL.Y.set(st.p,st.x,st.z,st.yaw,st.o);BALL0=PL.Y.world('LeftFoot',[0,-.03,.24]);BALL0.y=Math.max(.13,Math.min(.24,BALL0.y));
}
export let BALL0=new V(37.5,.15,8.4);
const at=(id,T)=>{const f=cl((T-T0)*HZ,0,NT-1.001),i=Math.floor(f),w=f-i,t=TAB[id];return{x:lp(t.x[i],t.x[i+1],w),z:lp(t.z[i],t.z[i+1],w),v:lp(t.v[i],t.v[i+1],w),yaw:angl(t.y[i],t.y[i+1],w),ph:lp(t.ph[i],t.ph[i+1],w),vx:t.vx[i],vz:t.vz[i]}};
export const pos=(id,T)=>{const a=at(id,T);return new V(a.x,0,a.z)};
export const spd=(id,T)=>at(id,T).v;
const SHOTYAW=Math.atan2(POST.x-37.5,POST.z-2.0-8.6);
const ex=(x,y,z)=>new Q().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
export function act(id,T){
  const c=CAST[id],a=at(id,T),vr=c.vr;let o={},p,yaw=a.yaw,x=a.x,z=a.z;const v=a.v;
  const st=B.stance(vr,{crouch:id==='S'?.95:.55,wide:id==='S'?.2:.12,arms:id==='S'?.75:.45,sway:Math.sin(T*3+id.charCodeAt(0))*.025});
  const rn={Y:'run',T:'run3',M:'run2',L:'run3',D:'run2',E:'run',F:'run3',G:'run2',b1:'run2',b2:'run',b3:'run3',S:'run2'}[id];const C=B.CLIPS;
  const run=B.clip(rn,a.ph*C[rn].n/C[rn].fps),wk=B.clip('walk',a.ph*C.walk.n/C.walk.fps);
  const wr=sm(1.9,3.1,v),wm=sm(.12,.9,v);p=B.mix(st,B.mix(B.mix(st,wk,.72),run,wr),wm);
  // athletic amplification + lean into acceleration & turns
  const i=Math.round(cl((T-T0)*HZ,8,NT-9)),t=TAB[id],ax=(t.vx[i+8]-t.vx[i-8])*HZ/16,az=(t.vz[i+8]-t.vz[i-8])*HZ/16;const f=[Math.sin(yaw),Math.cos(yaw)],r=[Math.cos(yaw),-Math.sin(yaw)];
  const af=cl((ax*f[0]+az*f[1])/14,-.4,.45),al=cl((ax*r[0]+az*r[1])/17,-.5,.5);
  if(wr>.02){const k=wr*sm(4.5,8,v);for(const s of['Left','Right']){const q=new Q().fromArray(p.q,B.BI[s+'UpLeg']*4),e=new THREE.Euler().setFromQuaternion(q,'YXZ');B.rotB(p,s+'UpLeg',e.x*.32*k,0,0)}B.rotB(p,'LowerBack',.12*k,0,0)}
  if(wr>.02){const F=B.fk(p,vr);for(const[s,g]of[['Left',1],['Right',-1]]){const sh=F[B.BI[s+'Arm']],h=F[B.BI[s+'Hand']].clone();const my=sh.y-.30,mx=.15;const k=sm(-.06,.10,h.y-my)*wr,tx=Math.max(mx,g*h.x)*g;B.ik(p,vr,s+'Arm',s+'ForeArm',s+'Hand',new V(lp(h.x,tx,wr),lp(h.y,Math.min(h.y,my+.03),k),h.z),new V(g*.55,-.5,-1),1)}}
  let tilt=ex(af*.55*wm,0,-al*.62*wm);
  // look at the ball
  if(id!=='Y'&&c.look){const b=ball(T).p,ly=Math.atan2(b.x-x,b.z-z);let d=((ly-yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;d=cl(d,-1.15,1.15);B.rotB(p,'Neck',.05,d*.4,0);B.rotB(p,'Head',.08,d*.45,0)}
  if(id==='Y'){
    if(T<.95){const k=1-sm(.7,.95,T);const sh=B.stance(vr,{crouch:.75,wide:.17,arms:.95,fwd:.5,sway:Math.sin(T*5)*.03});B.rotB(sh,'LeftUpLeg',-.25*Math.sin(T*7),0,0);p=B.mix(p,sh,k);B.rotB(p,'Neck',.12*k,.35*k,0)}
    if(T>.62&&T<1.5){const k=Math.sin(Math.PI*sm(.62,1.5,T));tilt.multiply(ex(.12*k,0,.34*k))}
    if(T>3.15&&T<4.05){const k=Math.sin(Math.PI*sm(3.15,4.05,T));tilt.multiply(ex(-.05*k,0,.30*k));p.r[1]-=.09*k}
    const kc=B.CLIPS.kick.contact,d=T-TC;
    if(d>-.46&&d<1.25){const k=sm(-.46,-.22,d)*(1-sm(.62,1.15,d));const kp=B.clip('kick',kc+d*1.12);const c0=B.CLIPS.kick,ky=SHOTYAW+.0;const r0=kp.r.slice();kp.r=[0,r0[1],0];p=B.mix(p,kp,k);
      const P0=pos('Y',TC),cy=Math.cos(ky),sy=Math.sin(ky);const wx=P0.x+r0[0]*cy+r0[2]*sy,wz=P0.z-r0[0]*sy+r0[2]*cy;const kk=sm(-.40,-.12,d)*(1-sm(.40,1.1,d));x=lp(x,wx,kk);z=lp(z,wz,kk);yaw=angl(yaw,ky,k);tilt.slerp(new Q(),k)}
    if(T>7.0){const k=sm(7.0,7.7,T);const cs=B.stance(vr,{arms:1});B.rotB(cs,'LeftArm',0,0,.75+.08*Math.sin(T*9));B.rotB(cs,'RightArm',0,0,-.75-.08*Math.sin(T*9+1));for(const s of['Left','Right'])for(const b of['Arm','ForeArm','Hand']){const j=B.BI[s+b]*4;new Q().fromArray(p.q,j).slerp(new Q().fromArray(cs.q,j),k).toArray(p.q,j)}B.rotB(p,'Spine',-.16*k,0,0);B.rotB(p,'Neck',-.12*k,0,0)}
  }
  if(id==='T'&&T<1.05){const k=(1-sm(.75,1.05,T)),Yp=at('Y',T);yaw=angl(yaw,Math.atan2(Yp.x-x,Yp.z-z),k);const cy=Math.cos(yaw),sy=Math.sin(yaw);const loc=(wx,wy,wz)=>{const dx=wx-x,dz=wz-z;return new V(dx*cy-dz*sy,wy,dx*sy+dz*cy)};
    const bx=Yp.x+.16,bz=Yp.z;B.ik(p,vr,'LeftArm','LeftForeArm','LeftHand',loc(bx,1.22,bz+.14),new V(.6,-1,0),k);B.ik(p,vr,'RightArm','RightForeArm','RightHand',loc(bx,1.12,bz-.18),new V(-.6,-1,0),k)}
  if(id==='T'&&T>.85&&T<2.2){const k=Math.sin(Math.PI*sm(.85,2.2,T));tilt.multiply(ex(.34*k,0,-.42*k));B.rotB(p,'LeftArm',-.7*k,0,.7*k);B.rotB(p,'RightArm',-.9*k,0,-.6*k)}
  if(id==='M'&&T>2.95&&T<4.1){const k=Math.sin(Math.PI*sm(2.95,4.1,T));B.rotB(p,'RightUpLeg',-.75*k,.0,-.5*k);B.rotB(p,'RightLeg',.35*k,0,0);tilt.multiply(ex(-.08*k,0,.30*k));B.rotB(p,'LeftArm',-.3*k,0,.9*k);B.rotB(p,'RightArm',.2*k,0,-.8*k);p.r[1]-=.16*k}
  // nobody goes to ground: Çalhanoğlu sets, leans the wrong way; Dimarco/Acerbi/Bastoni arrive upright, a step late
  if(id==='G'&&T>4.2&&T<7){const k=sm(4.2,4.6,T)*(1-sm(6.2,6.9,T)),w=Math.sin(Math.PI*sm(4.7,5.9,T));B.rotB(p,'Spine',.16*k,0,0);B.rotB(p,'LeftArm',.35*k,0,.35*k);B.rotB(p,'RightArm',.35*k,0,-.35*k);p.r[1]-=.10*k;tilt.multiply(ex(.02*w,0,-.17*w))}
  if((id==='L'||id==='D'||id==='E')&&T>4.9&&T<7.4){const k=sm(4.95,5.35,T)*(1-sm(6.5,7.3,T));B.rotB(p,'LeftArm',.45*k,0,-.25*k);B.rotB(p,'RightArm',.45*k,0,.25*k);B.rotB(p,'Spine',.10*k,0,0);B.rotB(p,'Head',0,.0,0)}
  if(false){const k=1-sm(5.42,5.58,T);B.ik(p,vr,'LeftArm','LeftForeArm','LeftHand',new V(.21,1.38+.02*Math.sin(T*40),.66),new V(.8,-1,0),k);B.ik(p,vr,'RightArm','RightForeArm','RightHand',new V(-.21,1.36,.66),new V(-.8,-1,0),k)}
  if(id==='S'){const d=T-5.60;yaw=angl(yaw,-Math.PI/2,sm(5.45,5.62,T));
    if(d>-.18){const k=sm(-.14,.30,d)*(1-.55*sm(.95,1.7,d)),H=B.DATA[vr].bones[0].h[1];const q=B.stance(vr,{crouch:.9,wide:.34,arms:.8,fwd:.25});
      B.rotB(q,'RightUpLeg',-.12,0,-.30);B.rotB(q,'RightLeg',.25,0,0);
      B.ik(q,vr,'RightArm','RightForeArm','RightHand',new V(-.52,H+.86,.16),new V(-1,-.2,.2),1);B.ik(q,vr,'LeftArm','LeftForeArm','LeftHand',new V(.30,H+.42,.34),new V(1,-.6,0),.8);B.rotB(q,'Neck',-.16,-.22,0);B.rotB(q,'Head',-.10,-.2,0);
      p=B.mix(p,q,k);tilt.slerp(ex(0,0,.36),k);z-=.95*sm(-.05,.60,d)}}
  o.tilt=tilt;
  // grounding: lowest foot touches turf
  {const F=B.fk(p,vr);let lo=9;for(const s of['Left','Right']){const h=B.tip(p,vr,s+'Foot').applyQuaternion(tilt).y,k=F[B.BI[s+'Foot']].clone().applyQuaternion(tilt).y-.055;lo=Math.min(lo,h,k)}const air=wr*wm*.05*Math.max(0,Math.sin(a.ph*Math.PI*4));p.r[1]-=((lo-.018)-air)}
  return{p,x,z,yaw,o}
}
export function ball(T){const V3=(x,y,z)=>new V(x,y,z);
  if(T<TC){const a=at('Y',T),kk=sm(TC-.32,TC-.02,T);let ox,oz;
    if(T<.62){ox=a.x-.42+.05*Math.sin(T*5);oz=a.z-.12+.10*Math.sin(T*4)}
    else{const vy=Math.atan2(a.vx,a.vz),touch=[.70,1.15,1.65,2.15,2.65,3.12,3.42,3.95,4.45,4.78,5.05,5.42];let i=0;while(i<touch.length-2&&T>touch[i+1])i++;const u=cl((T-touch[i])/(touch[i+1]-touch[i]));const d=.40+Math.min(.62,a.v*.085)*Math.sin(Math.PI*u);
      const s=sm(.62,.95,T);const tx=a.x+Math.sin(vy)*d+Math.cos(vy)*.10,tz=a.z+Math.cos(vy)*d-Math.sin(vy)*.10;ox=lp(a.x-.4,tx,s);oz=lp(a.z-.2,tz,s)}
    return{p:V3(lp(ox,BALL0.x,kk),.11,lp(oz,BALL0.z,kk)),spin:T*9}}
  if(T<TG){const u=(T-TC)/(TG-TC),A=BALL0,Bz=POST;const x=lp(A.x,Bz.x,u),z=lp(A.z,Bz.z,u)-1.05*4*u*(1-u)*.62*(1-.15*u);const y=lp(.13,Bz.y,u)+4*u*(1-u)*.72;return{p:V3(x,y,z),spin:T*30}}
  const d=T-TG,q=cl(d/.17),N=V3(54.15,1.28,-1.95);if(d<.17){const e=q;return{p:V3(lp(POST.x,N.x,e),lp(POST.y,N.y,e),lp(POST.z+.06,N.z,e)),spin:T*24}}
  const e=d-.17,y=Math.max(.11,1.28-4.9*e*e),g=Math.max(0,e-.49);let yy=y;if(g>0)yy=.11+Math.abs(Math.sin(g*7))*.22*Math.exp(-g*3);return{p:V3(54.15-.55*(1-Math.exp(-e*1.6)),yy,-1.95+.7*(1-Math.exp(-e*1.3))),spin:TG*24+(1-Math.exp(-e*2))*8}}
export const netHit=T=>{const d=T-TG-.12;return d<0?0:Math.min(1,d/.07)*Math.exp(-Math.max(0,d-.07)*2.2)*(1+.25*Math.sin(d*24)*Math.exp(-d*3))};
