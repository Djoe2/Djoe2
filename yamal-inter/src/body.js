import * as THREE from 'three';
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
export const PART={skin:0,shirt:1,shorts:2,socks:3,boots:4,eyes:5,hair:6,scalp:7,sleeve_long:8,hand:9};
export let DATA={},CLIPS={},BI={},BN=[],PAR=[],KIDS=[];
export async function loadAll(){
  DATA=await (await fetch('/assets/players.json')).json();
  const mc=await (await fetch('/assets/mocap.json')).json();
  for(const k in mc){const c=mc[k];CLIPS[k]={...c,q:dec(c.q,Float32Array)}}
  BN=DATA.yamal.bones.map(b=>b.n);BN.forEach((n,i)=>BI[n]=i);PAR=DATA.yamal.bones.map(b=>b.p);
  KIDS=BN.map((_,i)=>{const r=[];BN.forEach((_,j)=>{let k=j;while(k>=0){if(k===i){r.push(j);break}k=PAR[k]}});return r});
}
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
function buildGeo(vr,o){const D=DATA[vr],key=vr+o.hair+(o.gloves?1:0)+(o.long?1:0);if(geoCache[key])return geoCache[key];
  const P=[],N=[],SI=[],SW=[],PT=[],I=[];const add=(p,n,si,sw,idx,part)=>{const b=P.length/3;for(const x of p)P.push(x);for(const x of n)N.push(x);for(const x of si)SI.push(x);for(const x of sw)SW.push(x);for(let i=0;i<p.length/3;i++)PT.push(part);for(const x of idx)I.push(x+b)};
  const parts={};for(const k in D.parts){const g=D.parts[k];parts[k]={p:dec(g.p,Float32Array),n:dec(g.n,Float32Array),si:dec(g.si,Uint16Array),sw:dec(g.sw,Float32Array),i:dec(g.i,Uint32Array)}}
  for(const k of['skin','shirt','shorts','socks','boots','eyes']){const g=parts[k];add(g.p,g.n,g.si,g.sw,g.i,PART[k])}
  if(o.long){const g=parts.sleeve_long;add(g.p,g.n,g.si,g.sw,g.i,8)} if(o.gloves){const g=parts.hand;add(g.p,g.n,g.si,g.sw,g.i,9)}
  const s=parts.scalp,hb=BI.Head,top=D.height;
  if(o.hair!=='bald'){const p=s.p.slice(),th=o.hair==='short'?.012:o.hair==='curly'?.006:.026;const n=s.n;
    for(let i=0;i<p.length;i+=3){const k=Math.max(0,Math.min(1,(p[i+1]-(top-.10))/.08));const e=th*(.35+k);p[i]+=n[i]*e;p[i+1]+=n[i+1]*e*1.1;p[i+2]+=n[i+2]*e}
    add(p,s.n,s.si,s.sw,s.i,7)}
  if(o.hair==='curly'){const ico=new THREE.IcosahedronGeometry(1,1),ip=ico.attributes.position.array;let sd=7;const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};const done=[];
    for(let i=0;i<s.p.length;i+=3){const y=s.p[i+1];if(y<top-.075)continue;const c=[s.p[i],y,s.p[i+2]];if(done.some(d=>Math.hypot(d[0]-c[0],d[1]-c[1],d[2]-c[2])<.019))continue;done.push(c);
      const r=.018+rn()*.009,h=.010+rn()*.016;const cx=c[0]+s.n[i]*h,cy=c[1]+s.n[i+1]*h*1.2,cz=c[2]+s.n[i+2]*h;const p=[],n=[],si=[],sw=[],id=[];
      for(let k=0;k<ip.length;k+=3){const q=1+.12*Math.sin(ip[k]*3.1+ip[k+1]*4.3+ip[k+2]*2.7+i);p.push(cx+ip[k]*r*q,cy+ip[k+1]*r*q,cz+ip[k+2]*r*q);n.push(ip[k],ip[k+1],ip[k+2]);si.push(hb,0,0,0);sw.push(1,0,0,0);id.push(k/3)}
      add(p,n,si,sw,id,6)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));g.setAttribute('part',new THREE.Float32BufferAttribute(PT,1));g.setIndex(I);
  const e=parts.eyes.p;let ex=0,ey=0,ez=-9,c=0;for(let i=0;i<e.length;i+=3)if(e[i]>0){ex+=e[i];ey+=e[i+1];ez=Math.max(ez,e[i+2]);c++}
  g.userData.eye=[ex/c,ey/c,ez];geoCache[key]=g;return g}
function numTex(num,name,col){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.textAlign='center';x.fillStyle=col;x.strokeStyle=col;
  // left half = front, right half = back
  x.font='150px Anton';x.fillText(num,256,235);
  x.font='700 78px BarlowB';x.fillText(name,768,95);x.font='330px Anton';x.fillText(num,768,440);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const COL=h=>new THREE.Color(h);
const KITS={barca:{a:'#0b2f8f',b:'#a3103a',c:'#ffd23c',shorts:'#0b2768',socks:'#0b2768',num:'#ffd84a'},inter:{a:'#f2f5fa',b:'#f2f5fa',c:'#2a63c9',shorts:'#f2f5fa',socks:'#f2f5fa',num:'#14306e'},gk:{a:'#ffb400',b:'#ffb400',c:'#1a1a22',shorts:'#ffb400',socks:'#ffb400',num:'#1a1a22'}};
export const RAMP={t:null};
const FRAG_COL=`
  if(vPart<.5&&abs(vRest.x)<.24&&vRest.y<uNeck-.012&&vRest.y>uHip)discard;
  if(uPov>.5&&vRest.y>uNeck-.02&&(vPart<.5||vPart>4.5)&&vPart<7.5&&abs(vRest.x)<.2)discard; if(uPov>.5&&vPart>.5&&vPart<1.5&&vRest.y>uNeck-.05)discard;
  int pt=int(vPart+.5); vec3 rp=vRest; vec3 c=uSkin;
  float bz=vRestN.z;
  if(pt==0){ float ax=abs(rp.x);
    float f=step(uEye.z-.045,rp.z);
    float bx=(ax-uEye.x+.002)/.0235; float by=rp.y-(uEye.y+.0205-.0065*bx*bx);
    float brow=f*(1.-smoothstep(.85,1.05,abs(bx)))*(1.-smoothstep(.0032,.0045,abs(by)));
    c=mix(c,uHair2*.6,brow);
    float lx=rp.x/.0235, ly=(rp.y-(uEye.y-.0715))/.0085; float lip=f*(1.-smoothstep(.8,1.,lx*lx+ly*ly)); c=mix(c,c*vec3(.74,.52,.52),lip);
    float mouth=f*(1.-smoothstep(.75,1.,abs(lx)))*(1.-smoothstep(.0007,.0014,abs(rp.y-(uEye.y-.0712)))); c=mix(c,c*.35,mouth);
    float beard=uBeard*step(ax,.11)*(1.-smoothstep(uEye.y-.06,uEye.y-.045,rp.y))*step(uNeck-.0,rp.y)*step(uEye.z-.115,rp.z)*(1.-lip); 
    float must=uBeard*f*step(uNeck,rp.y)*(1.-smoothstep(.85,1.,abs(rp.x)/.03))*(1.-smoothstep(.004,.006,abs(rp.y-(uEye.y-.059)))); c=mix(c,uHair2*.8,max(beard,must)*.72);
    if(uTape>0. && rp.x<0. && rp.y<uElb && rp.y>uElb-.03 ) c=vec3(.95);
  }
  if(pt==1||pt==8){ bool sl=abs(rp.x)>.19&&rp.y>uChest-.10; float sd=rp.x>0.?1.:0.; if(sl||pt==8) sd=1.-sd; c=mix(uB,uA,sd);
    if(pt==1){ vec2 uv=vec2(rp.x/.44,(rp.y-uChest)/.44*1.0); 
      if(bz>.0){uv.x=.25+uv.x*.5;}else{uv.x=.75-uv.x*.5;} uv.y=.5+uv.y; vec4 n=(uv.y>0.&&uv.y<1.&&!sl)?texture2D(uNum,uv):vec4(0.); c=mix(c,n.rgb,n.a);
      if(rp.y>uNeck+.012) c=uC; if(rp.y<uHip-.035&&!sl) c*=.45; if(sl && abs(rp.x)>uCuff) c=uC;  }
  }
  if(pt==2){c=uSh; if(abs(rp.x)>.155+ (uHip-rp.y)*.18 ) c=uC;}
  if(pt==3){c=uSo; float yy=rp.y; if(yy>uKnee-.085&&yy<uKnee-.065) c=uC;}
  if(pt==4){c=uBoot; if(rp.y<.018)c=uBoot2; if(fract((rp.z+rp.y)*14.)<.18&&rp.y>.03)c=uBoot2;}
  if(pt==5){vec2 e=vec2(abs(rp.x)-uEye.x,rp.y-uEye.y); float r=length(e); c=vec3(.93); if(r<.0062)c=vec3(.23,.12,.05); if(r<.003)c=vec3(.01); if(length(e-vec2(.002,.0025))<.0013)c=vec3(1.5);}
  if(pt==6)c=uHair; if(pt==7)c=uHair2;
  if(pt==9)c=vec3(.95,.95,.98)*step(.0,1.);
  diffuseColor.rgb=c;`;
export class Player{
  constructor(o){Object.assign(this,o);const vr=o.vr,D=DATA[vr],g=buildGeo(vr,o),k=KITS[o.kit];this.eye=g.userData.eye;
    const B=D.bones;this.bones=B.map((b,i)=>{const n=new THREE.Bone();const ph=b.p<0?[0,0,0]:B[b.p].h;n.position.set(b.h[0]-ph[0],b.h[1]-ph[1],b.h[2]-ph[2]);return n});
    B.forEach((b,i)=>{if(b.p>=0)this.bones[b.p].add(this.bones[i])});
    const inv=B.map(b=>new THREE.Matrix4().makeTranslation(-b.h[0],-b.h[1],-b.h[2]));
    this.skel=new THREE.Skeleton(this.bones,inv);
    const J=n=>B[BI[n]].h;
    const U={uSkin:{value:COL(o.skin)},uHair:{value:COL(o.hairCol||'#1a120d')},uHair2:{value:COL(o.hair2||o.hairCol||'#1a120d')},uA:{value:COL(k.a)},uB:{value:COL(k.b)},uC:{value:COL(k.c)},uSh:{value:COL(k.shorts)},uSo:{value:COL(k.socks)},
      uBoot:{value:COL(o.boot||'#ff3d6e')},uBoot2:{value:COL(o.boot2||'#ffffff')},uNum:{value:numTex(String(o.num),o.name||'',k.num)},uEye:{value:new V(...this.eye)},uBeard:{value:o.beard||0},uTape:{value:o.tape?1:0},
      uElb:{value:J('RightHand')[1]+.055},uNeck:{value:J('Neck')[1]-.01},uChest:{value:J('Neck')[1]-.235},uHip:{value:J('LeftUpLeg')[1]},uKnee:{value:J('LeftLeg')[1]},uCuff:{value:J('LeftArm')[0]+(J('LeftForeArm')[0]-J('LeftArm')[0])*.62},uRim:{value:new THREE.Color('#9fc4ff')},uFade:{value:1},uPov:{value:0},uTint:{value:new THREE.Vector4(0,0,0,0)}};
    this.U=U;
    const m=new THREE.MeshToonMaterial({gradientMap:RAMP.t||(RAMP.t=toonRamp())});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
      s.vertexShader='attribute float part;varying float vPart;varying vec3 vRest;varying vec3 vRestN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPart=part;vRest=position;vRestN=normal;');
      s.fragmentShader='varying float vPart;varying vec3 vRest;varying vec3 vRestN;uniform vec3 uSkin,uHair,uHair2,uA,uB,uC,uSh,uSo,uBoot,uBoot2,uEye,uRim;uniform sampler2D uNum;uniform float uPov,uBeard,uTape,uElb,uNeck,uChest,uHip,uKnee,uCuff,uFade;uniform vec4 uTint;\n'+
       s.fragmentShader.replace('#include <color_fragment>',FRAG_COL).replace('#include <opaque_fragment>',`
        float rim=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6); rim=smoothstep(.34,.42,rim)*smoothstep(-.2,.5,normal.y+.35);
        if(vPart>5.5&&vPart<7.5)rim*=.25; outgoingLight+=uRim*rim*.42*(.35+diffuseColor.rgb);
        outgoingLight=mix(outgoingLight,uTint.rgb,uTint.a);
        #include <opaque_fragment>`)};
    m.customProgramCacheKey=()=>'kit';
    this.mesh=new THREE.SkinnedMesh(g,m);this.mesh.castShadow=true;this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;
    const om=new THREE.MeshBasicMaterial({color:'#0a0b14',side:THREE.BackSide});this.ow={value:.0017};
    om.onBeforeCompile=s=>{s.uniforms.uW=this.ow;s.uniforms.uPov=U.uPov;s.uniforms.uNeck=U.uNeck;s.uniforms.uHip=U.uHip;s.fragmentShader='uniform float uPov,uNeck;uniform float uHip;varying vec3 vR;varying float vP;\n'+s.fragmentShader.replace('#include <color_fragment>','if(vP<.5&&abs(vR.x)<.24&&vR.y<uNeck-.012&&vR.y>uHip)discard;if(uPov>.5&&vR.y>uNeck-.05&&abs(vR.x)<.24)discard;');s.vertexShader='uniform float uW;attribute float part;varying float vP;varying vec3 vR;\n'+s.vertexShader.replace('#include <project_vertex>','vR=position;vP=part;vec4 mv0=modelViewMatrix*vec4(transformed,1.);transformed+=normalize(objectNormal)*uW*clamp(-mv0.z,.35,22.)*1.0;\n#include <project_vertex>')};
    this.out=new THREE.SkinnedMesh(g,om);this.out.frustumCulled=false;
    this.root=new THREE.Group();this.root.add(this.bones[0],this.mesh,this.out);
    this.mesh.bind(this.skel,new THREE.Matrix4());this.out.bind(this.skel,new THREE.Matrix4());
    this.mesh.bindMode=this.out.bindMode='detached';this.mesh.bindMatrixInverse.identity();this.out.bindMatrixInverse.identity();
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
