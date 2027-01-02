import * as THREE from 'three';import * as B from './body.js';
const V=THREE.Vector3,Q=THREE.Quaternion;export const TC=5.42,TG=6.24; // strike, ball at post
export const POST=new V(52.47,1.62,-3.56);
export const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},lp=(a,b,t)=>a+(b-a)*t;
const angl=(a,b,t)=>{let d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*t};
export const CAST={
 Y:{vr:'yamal',kit:'barca',num:19,name:'LAMINE YAMAL',skin:'#b07a52',skinTex:'skin_mix',hair:'curly',hairCol:'#ecc47a',hair2:'#20140d',boot:'#ff3f9a',boot2:'#a5ecf2',tape:1,
   k:[[-1.5,13.4,29.8],[0,14,29.2],[.5,14.15,29.15],[.85,14.4,28.5],[1.35,16.6,27.4],[2.2,22.8,24.1],[2.85,27.5,21.1],[3.2,29.5,20.05],[3.45,30.65,19.75],[3.8,31.75,17.0],[4.25,34.0,13.9],[4.7,36,11.7],[5,36.6,10.4],[5.42,37.5,8.7],[6.1,38.9,7.7],[6.9,41,8.4],[8,44.5,13],[9.5,47.3,20],[11,49,27],[13,50,31]]},
 T:{vr:'b',kit:'inter',num:9,name:'THURAM',skin:'#734a31',skinTex:'skin_dark',hair:'twist',hairCol:'#14100d',beard:0.6,tape:1,boot:'#9fd9e8',boot2:'#ff7fa6',look:1,k:[[-1.5,14.7,29.7],[0,15.02,29.15],[.5,15.1,29.12],[.85,15.2,29.35],[1.35,15.1,29.9],[2.2,17.6,28.6],[3,22.5,25],[4,29.5,19.5],[5.42,36,14.2],[7,39,12],[9,40,11.6]]},
 M:{vr:'a',kit:'inter',num:22,name:'MKHITARYAN',skin:'#c98f6c',skinTex:'skin_mid',hair:'h4',hairCol:'#17110d',beard:0.75,boot:'#15151b',boot2:'#24242c',look:1,k:[[-1.5,34,16],[0,33.6,17.2],[2,33,18.4],[2.8,32.7,19.8],[3.3,32.5,20.3],[3.55,32.35,20.95],[3.95,32.6,20.3],[4.6,33.2,16.0],[5.42,34.7,10.9],[7,37,8.6],[9,37.6,8.2]]},
 L:{vr:'s',kit:'inter',num:15,name:'ACERBI',skin:'#cf9a78',skinTex:'skin_light',hair:'h1',hairCol:'#2a1c13',beard:0.8,boot:'#e9ff3a',boot2:'#111',look:1,k:[[-1.5,42.6,5.5],[0,42.1,6.7],[2.5,41.3,8.1],[3.8,40.8,9.0],[4.7,40.3,9.5],[5.42,39.95,9.55],[6.5,40.3,8.9],[9,40.5,8.7]]},
 D:{vr:'c',kit:'inter',num:95,name:'BASTONI',skin:'#d2a080',skinTex:'skin_light',hair:'h2',hairCol:'#4a3220',beard:0.3,boot:'#fff',boot2:'#2a63c9',look:1,k:[[-1.5,44,2.5],[0,43.5,3.6],[3,42.6,5.6],[4.6,42.0,7.0],[5.42,41.7,7.55],[7,41.9,7.0],[9,42.1,6.6]]},
 E:{vr:'a',kit:'inter',num:32,name:'DIMARCO',skin:'#d0997a',skinTex:'skin_mid',hair:'none',hairCol:'#c9a86a',hair2:'#a58250',beard:0.6,boot:'#ff3d6e',boot2:'#fff',look:1,k:[[-1.5,39,21.5],[0,39,20.4],[2.5,39.2,18.8],[4,39.5,16.0],[5.42,39.9,12.2],[6.5,40.2,11],[9,40.4,10.6]]},
 F:{vr:'b',kit:'inter',num:31,name:'BISSECK',skin:'#7b5036',skinTex:'skin_dark',hair:'twist',hairCol:'#15100c',beard:0.3,boot:'#28d7e8',boot2:'#fff',look:1,k:[[-1.5,45,-4],[0,44.6,-3],[3,44,-1.4],[5.42,43.9,1.3],[6.4,45.4,.4],[9,46,0]]},
 G:{vr:'c',kit:'inter',num:20,name:'ÇALHANOĞLU',skin:'#cb9470',skinTex:'skin_mid',hair:'h4',hairCol:'#150f0b',beard:0.9,boot:'#f2f2f5',boot2:'#ff7a1a',look:1,k:[[-1.5,33,1.5],[0,33.6,2.6],[2.6,34.6,5.0],[3.9,35.5,6.5],[4.6,36.15,7.25],[5.1,36.5,6.95],[5.42,36.75,6.45],[6.4,37.3,5.6],[9,37.6,5.3]]},
 S:{vr:'s',kit:'gk',num:1,name:'SOMMER',skin:'#d6a484',skinTex:'skin_light',hair:'h1',hairCol:'#2c1e15',hair2:'#21160f',beard:0.25,eyeb:1,gloves:1,long:1,boot:'#d4f52a',boot2:'#e9ff66',look:1,k:[[-1.5,50.6,1.7],[0,50.7,1.7],[4,51.1,1.35],[5.42,51.25,.75],[5.62,51.25,.6],[12,51.25,.6]]},
 b1:{vr:'yamal',kit:'barca',num:7,name:'FERRAN',skin:'#cf9a76',skinTex:'skin_light',hair:'h4',hairCol:'#2a1b12',beard:0.3,boot:'#fff',look:1,k:[[-1.5,38,2],[0,39,2.6],[3,42.8,3.6],[5.42,44.2,4.4],[6.6,45.6,5.6],[8,45,11],[10,45.8,18],[13,47,28]]},
 b2:{vr:'c',kit:'barca',num:20,name:'OLMO',skin:'#d3a07e',skinTex:'skin_light',hair:'h1',hairCol:'#553922',beard:0.4,boot:'#ff7a1a',look:1,k:[[-1.5,29,7],[0,30.5,7.4],[3,37,9.2],[4.4,40,10.2],[5.42,41.0,10.5],[7,41.6,10.6],[9,43.4,15.5],[11,46.0,24],[13,47,29]]},
 b3:{vr:'b',kit:'barca',num:23,name:'KOUNDÉ',skin:'#4f3120',skinTex:'skin_dark',hair:'twist',hairCol:'#120d0a',boot:'#28d7e8',look:1,k:[[-1.5,6,27],[0,8,27],[2,15,30],[4,25,29.5],[5.42,31,27.5],[7,37,23],[9,44.5,22],[11,48,27.5],[13,49,31]]},
};
export const CLK={t:0};
export const HZ=120,T0=-1.5,T1=13;const NT=Math.round((T1-T0)*HZ)+1;
export const PLAN={};export const TAB={};export const PL={};
export function initSim(scene){
  for(const id in CAST){const c=CAST[id];PL[id]=new B.Player(c);PL[id].id=id;scene.add(PL[id].root);
    const K=c.k,n=K.length,m=[];for(let i=0;i<n;i++){const a=K[Math.max(0,i-1)],b=K[Math.min(n-1,i+1)],d=b[0]-a[0];m.push([(b[1]-a[1])/d,(b[2]-a[2])/d])}
    const t={x:new Float32Array(NT),z:new Float32Array(NT),v:new Float32Array(NT),y:new Float32Array(NT),ph:new Float32Array(NT),vx:new Float32Array(NT),vz:new Float32Array(NT)};let s=0;
    for(let i=0;i<NT;i++){const T=T0+i/HZ;while(s<n-2&&T>K[s+1][0])s++;const a=K[s],b=K[s+1],h=b[0]-a[0],u=cl((T-a[0])/h),u2=u*u,u3=u2*u;for(const[k,o]of[['x',1],['z',2]])t[k][i]=(2*u3-3*u2+1)*a[o]+(u3-2*u2+u)*h*m[s][o-1]+(-2*u3+3*u2)*b[o]+(u3-u2)*h*m[s+1][o-1]}
    for(let i=0;i<NT;i++){const a=Math.max(0,i-5),b=Math.min(NT-1,i+5);t.vx[i]=(t.x[b]-t.x[a])/(b-a)*HZ;t.vz[i]=(t.z[b]-t.z[a])/(b-a)*HZ;t.v[i]=Math.hypot(t.vx[i],t.vz[i])}
    TAB[id]=PLAN[id]=t}
  for(const id in CAST){const t=TAB[id],Y=TAB.Y;let yaw=0,ph=(id.charCodeAt(0)*.37)%1;
    for(let i=0;i<NT;i++){const T=T0+i/HZ,v=t.v[i];let vy=v>.15?Math.atan2(t.vx[i],t.vz[i]):yaw;const ly=Math.atan2(Y.x[i]-t.x[i],Y.z[i]-t.z[i]);let tgt;
      if(id==='Y'){tgt=T<.62?-Math.PI/2-.1*Math.sin(T*3):vy;if(T>=.62&&T<1.3){const e=sm(.62,1.25,T);tgt=lp(-Math.PI/2,vy-2*Math.PI*(vy>0?1:0),e)}yaw=T<1.3?tgt:angl(yaw,tgt,T<1.32?1:.22)}
      else{const w=id==='S'?1:1-sm(2.4,4.6,v);tgt=angl(vy,ly,w);yaw=i?angl(yaw,tgt,.085):tgt}
      t.y[i]=yaw;const fw=Math.cos(vy-yaw)>=-.1?1:-1;const cs=v>2.3?4.4:1.4,cyc=v>2.3?.683:1.1;const cad=v<.15?0:Math.pow(v/cs,.62)/cyc;ph+=fw*cad/HZ;t.ph[i]=ph}}
  // the baked body tracks are now the truth: cameras, rings and the ball all read from them
  for(const id in CAST){const m=B.MOTION[id];if(!m)continue;const t={};for(const k in PLAN[id])t[k]=PLAN[id][k].slice();for(let i=0;i<NT;i++){const f=Math.min(m.n-1.001,i/2),a=Math.floor(f),w=f-a;t.x[i]=lp(m.r[a*4],m.r[a*4+4],w);t.z[i]=lp(m.r[a*4+2],m.r[a*4+6],w);t.y[i]=lp(m.r[a*4+3],m.r[a*4+7],w)}TAB[id]=t}
  // ball release point = left boot at contact
  const st=act('Y',TC);PL.Y.set(st.p,st.x,st.z,st.yaw,st.o);BALL0=PL.Y.world('LeftFoot',[0,-.03,.24]);BALL0.y=Math.max(.13,Math.min(.24,BALL0.y));
  findTouches();
}
export let BALL0=new V(37.5,.15,8.4);
// what-if: Yamal's captured run moved rigidly to a new start and heading; other players can be placed by the shot
export const ALT={on:0,src:0,x:0,z:0,dy:0,o:{}};
const xf=v=>{if(!ALT.on||ALT.still)return v;const a=atR('Y',ALT.src),c=Math.cos(ALT.dy),s=Math.sin(ALT.dy),dx=v.x-a.x,dz=v.z-a.z;v.x=ALT.x+dx*c+dz*s;v.z=ALT.z-dx*s+dz*c;return v};
const at=(id,T)=>{if(!ALT.on)return atR(id,T);if(id==='Y'){const a=atR('Y',T);if(!ALT.still){xf(a);a.yaw+=ALT.dy}return a}const o=ALT.o[id],a=atR(id,o?.T??T);if(o){if(o.x!==undefined){a.x=o.x;a.z=o.z}if(o.yaw!==undefined)a.yaw=o.yaw}return a};
const atR=(id,T)=>{const f=cl((T-T0)*HZ,0,NT-1.001),i=Math.floor(f),w=f-i,t=TAB[id];return{x:lp(t.x[i],t.x[i+1],w),z:lp(t.z[i],t.z[i+1],w),v:lp(t.v[i],t.v[i+1],w),yaw:angl(t.y[i],t.y[i+1],w),ph:lp(t.ph[i],t.ph[i+1],w),vx:t.vx[i],vz:t.vz[i]}};
export const pos=(id,T)=>{const a=at(id,T);return new V(a.x,0,a.z)};
export const spd=(id,T)=>at(id,T).v;
const SHOTYAW=Math.atan2(POST.x-37.5,POST.z-2.0-8.6);
const ex=(x,y,z)=>new Q().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
export function act(id,T){
  const c=CAST[id],vr=c.vr,o={},Tb=T,ov=ALT.on&&id!=='Y'?ALT.o[id]:null;if(ov&&ov.T!==undefined)T=ov.T;let{p,x,z,yaw}=B.track(id,(T-T0)*60);
  if(ov){if(ov.x!==undefined){x=ov.x;z=ov.z}if(ov.yaw!==undefined)yaw=ov.yaw}else if(ALT.on&&id==='Y'&&!ALT.still){const q=xf({x,z});x=q.x;z=q.z;yaw+=ALT.dy}
  // eyes on the ball
  if(id!=='Y'&&c.look){const b=ball(Tb).p,ly=Math.atan2(b.x-x,b.z-z);let d=((ly-yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;d=cl(d,-1.25,1.25);B.rotB(p,'Spine1',0,d*.10,0);B.rotB(p,'Neck',.03,d*.32,0);B.rotB(p,'Head',.05,d*.38,0)}
  // loose arms: each arm answers the opposite leg, the forearm trails the upper arm, elbows soft, hands out for balance, chest turning against the hips
  {const ck=CLK.t,ph=id.charCodeAt(0)*1.7+id.length,slow=Math.sin(ck*1.9+ph),slow2=Math.sin(ck*2.7+ph*2.1);
   if(id!=='S'){const st=dT=>{const F=B.fk(B.track(id,(T+dT-T0)*60).p,vr);return cl((F[B.BI.RightFoot].z-F[B.BI.LeftFoot].z)/.60,-1.1,1.1)};
    const s0=.5*st(-.02)+.5*st(-.06),s1=.5*st(-.09)+.5*st(-.14),v=atR(id,T).v,e=sm(1.2,6.5,v),y0=atR(id,T-.10).yaw,y1=atR(id,T+.10).yaw;let w=((y1-y0+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;w=cl(w/.2,-6,6);const tw=sm(.6,4,Math.abs(w)),def=id!=='Y'&&CAST[id].kit==='inter'?1:0,jk=def*(1-sm(1.5,4,v));
    B.shift(p,vr,.016*slow*(1-e),-.040-.008*slow2,0);B.rotB(p,'LowerBack',.05,0,.018*slow);B.rotB(p,'Spine',.05+.012*slow2,-.07*s0,0);B.rotB(p,'Spine1',.012*slow2,-.09*s0,0);B.rotB(p,'Neck',-.05,.08*s0,0);B.rotB(p,'Head',0,.06*s0,0);
    const qT=new Q().fromArray(p.q,B.BI.Spine1*4),K=id==='Y'?sm(TC-.55,TC-.15,T)*(1-sm(TC+.45,TC+.9,T)):0;
    for(const[S,g]of[['Left',1],['Right',-1]]){const a=g*s0,b=g*s1;const th=(.40+.50*e)*a-.14*(1-e)+.25*jk+.05*slow2*g+.04*slow,al=.44-.20*e+.34*tw-.10*g*Math.sign(w)*tw+.14*jk+.045*Math.sin(ck*2.2+ph+g)+.10*Math.max(0,-a)*(1-e),be=.50+.50*e+.42*b+.28*jk+.16*tw+.06*Math.sin(ck*2.5+ph-g);
     const dU=new V(g*Math.sin(al),-Math.cos(al)*Math.cos(th),Math.cos(al)*Math.sin(th)),f=new V(-g*(.22+.30*Math.max(0,b)-.55*tw*(1-e)),.10,1);f.addScaledVector(dU,-f.dot(dU)).normalize();const dF=dU.clone().multiplyScalar(Math.cos(be)).addScaledVector(f,Math.sin(be)).normalize();
     dU.applyQuaternion(qT);dF.applyQuaternion(qT);B.armTo(p,vr,S,dU,dF,[.18+.25*(a-b)+.07*Math.sin(ck*3.1+ph+g),0],(id==='Y'?.84:.80)*(1-.62*K))}
    if(id==='Y'&&T>6.5){}}
   else B.shift(p,vr,.02*slow,-.01*slow2-.01,0)}
  // keeper's ready position until the shot: hands low and wide, never in front of his face
  if(id==='S'&&T<5.56&&!(ov&&ov.down)){const w=1-sm(5.42,5.56,T);for(const[S,g]of[['Left',1],['Right',-1]])B.armTo(p,vr,S,new V(g*.62,-.74,.26).normalize(),new V(g*.52,-.42,.74).normalize(),[.1,0],w)}
  if(ov&&ov.down)for(const[S,g]of[['Left',1],['Right',-1]])B.armTo(p,vr,S,new V(g*.35,-.94,0).normalize(),new V(g*.2,-.9,.35).normalize(),[0,0],1);
  // celebration: real running legs, arms opened wide like wings, still breathing with the stride
  if(id==='Y'&&T>6.5){const k=sm(6.7,7.5,T)*.9,F=B.fk(p,vr),bank=.13*Math.sin(T*1.7+.6);for(const[s,g]of[['Left',1],['Right',-1]]){const sh=F[B.BI[s+'Arm']],h=F[B.BI[s+'Hand']];B.ik(p,vr,s+'Arm',s+'ForeArm',s+'Hand',new V(sh.x+g*(.47-.02*Math.sin(T*3+g)),sh.y+.15+g*bank+.16*(h.y-sh.y+.25),sh.z+.02+.25*h.z),new V(0,-.5,-1),k)}B.rotB(p,'Spine',-.10*k,0,bank*.7*k);B.rotB(p,'Spine1',-.08*k,0,0);B.rotB(p,'Neck',-.10*k,0,-bank*.4*k);B.rotB(p,'Head',-.08*k,0,0)}
  // Thuram's hands on his back until he is spun
  if(id==='T'&&T<1.05&&!ov){const k=1-sm(.72,1.0,T),Yp=at('Y',T);const cy=Math.cos(yaw),sy=Math.sin(yaw);const loc=(wx,wy,wz)=>{const dx=wx-x,dz=wz-z;return new V(dx*cy-dz*sy,wy,dx*sy+dz*cy)};const dx=x-Yp.x,dz=z-Yp.z,L=Math.hypot(dx,dz)||1,nx=dx/L,nz=dz/L;
    const push=.03*Math.sin(T*6);B.ik(p,vr,'LeftArm','LeftForeArm','LeftHand',loc(Yp.x+nx*(.19+push)-nz*.15,1.20,Yp.z+nz*(.19+push)+nx*.15),new V(.7,-1,-.2),k);B.ik(p,vr,'RightArm','RightForeArm','RightHand',loc(Yp.x+nx*(.19-push)+nz*.16,1.10,Yp.z+nz*(.19-push)-nx*.16),new V(-.7,-1,-.2),k)}
  // keeper: loads the near leg, stretches off planted boots, never leaves his feet
  if(id==='S'&&T>5.40){const d=T-5.60,k=sm(-.16,.34,d)*(1-.5*sm(1.0,1.8,d)),e=sm(-.16,.02,d)*(1-sm(.02,.3,d));const H=B.DATA[vr].bones[0].h[1];B.shift(p,vr,-.34*k+.05*e,-.15*k-.07*e,.05*k);B.rotB(p,'LowerBack',.05*k,0,.16*k);B.rotB(p,'Spine',.04*k,-.06*k,.18*k);B.rotB(p,'Spine1',0,-.08*k,.10*k);
    B.ik(p,vr,'RightArm','RightForeArm','RightHand',new V(-1.02,H+.70,.20),new V(-.6,-1,-.1),k);B.ik(p,vr,'LeftArm','LeftForeArm','LeftHand',new V(-.02,H+.52,.44),new V(1,-.5,0),k*.85);B.rotB(p,'Neck',-.06*k,-.10*k,.08*k)}
  return{p,x,z,yaw,o}
}
// ---------- the ball is struck by whichever boot is really there ----------
let TO=[];
function findTouches(){const C=[];const m=B.MOTION.Y;const W=T=>{const a=B.track('Y',(T-T0)*60),F=B.fk(a.p,CAST.Y.vr),c=Math.cos(a.yaw),s=Math.sin(a.yaw);return{a,w:n=>{const q=F[B.BI[n]];return new V(a.x+q.x*c+q.z*s,q.y,a.z-q.x*s+q.z*c)}}};
  for(const s of['Left','Right']){let pv=[];for(let T=.5;T<TC-.1;T+=1/60){const A=W(T),b=W(T+.05).a,d=new V(b.x-A.a.x,0,b.z-A.a.z).normalize(),q=A.w(s+'ToeBase');const f=(q.x-A.a.x)*d.x+(q.z-A.a.z)*d.z;pv.push([T,f,q,d,s])}
    for(let i=2;i<pv.length-2;i++)if(pv[i][1]>pv[i-1][1]&&pv[i][1]>=pv[i+1][1]&&pv[i][1]>.15)C.push(pv[i])}
  C.sort((a,b)=>a[0]-b[0]);TO=[];let last=.45;
  for(const c of C){const T=c[0],cut=(T>3.0&&T<3.9)||T>4.45||T<1.2,gap=cut?.20:.42;const isL=c[4]==='Left';if(T-last<gap-(isL?.06:0))continue;if(TC-T<.34)continue;TO.push({T,p:new V(c[2].x+c[3].x*.17,.11,c[2].z+c[3].z*.17),s:c[4]});last=T}
}
export const touches=()=>TO;
export function ball(T){const b=ballR(T);if(T<TC&&ALT.on)xf(b.p);return b}
function ballR(T){const V3=(x,y,z)=>new V(x,y,z);
  if(T<TC){if(!TO.length)return{p:V3(atR('Y',T).x,.11,atR('Y',T).z),spin:0};
    const hold=t=>{const a=atR('Y',t),c=Math.cos(a.yaw),s=Math.sin(a.yaw),fx=.05*Math.sin(t*4.5),fz=.42+.06*Math.sin(t*3.3);return V3(a.x+fx*c+fz*s,.11,a.z-fx*s+fz*c)};
    const f=TO[0];let p,i=0;
    if(T<f.T){const k=sm(f.T-.30,f.T,T);p=hold(T).lerp(f.p,k)}
    else{while(i<TO.length-1&&T>=TO[i+1].T)i++;const a=TO[i],b=i<TO.length-1?TO[i+1]:{T:TC,p:BALL0},u=cl((T-a.T)/(b.T-a.T));const e=1-Math.pow(1-u,1.55);p=a.p.clone().lerp(b.p,e);p.y=lp(a.p.y,b.p.y,sm(.7,1,u))}
    return{p,spin:(p.x*.8-p.z*.6)/.11}}
  if(T<TG){const u=(T-TC)/(TG-TC),A=BALL0,Bz=POST;const x=lp(A.x,Bz.x,u),z=lp(A.z,Bz.z,u)-1.05*4*u*(1-u)*.62*(1-.15*u);const y=lp(.13,Bz.y,u)+4*u*(1-u)*.72;return{p:V3(x,y,z),spin:T*30}}
  const d=T-TG,q=cl(d/.17),N=V3(54.15,1.28,-1.95);if(d<.17){const e=q;return{p:V3(lp(POST.x,N.x,e),lp(POST.y,N.y,e),lp(POST.z+.06,N.z,e)),spin:T*24}}
  const e=d-.17,y=Math.max(.11,1.28-4.9*e*e),g=Math.max(0,e-.49);let yy=y;if(g>0)yy=.11+Math.abs(Math.sin(g*7))*.22*Math.exp(-g*3);return{p:V3(54.15-.55*(1-Math.exp(-e*1.6)),yy,-1.95+.7*(1-Math.exp(-e*1.3))),spin:TG*24+(1-Math.exp(-e*2))*8}}
export const netHit=T=>{const d=T-TG-.12;return d<0?0:Math.min(1,d/.07)*Math.exp(-Math.max(0,d-.07)*2.2)*(1+.25*Math.sin(d*24)*Math.exp(-d*3))};
