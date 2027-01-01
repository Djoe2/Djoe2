import * as THREE from 'three';import * as B from './body.js';import * as W from './world.js';import * as S from './sim.js';
const {cl,sm,lp,pos,act,ball,TC,TG,PL,CAST,POST}=S;const V=THREE.Vector3;
await B.loadAll();const CAP=await(await fetch('/assets/captions.json')).json();
const RW=1080,RH=1920,Qp=new URLSearchParams(location.search),SC=+(Qp.get('s')||1);const w=Math.round(RW*SC),h=Math.round(RH*SC);
const gl=document.createElement('canvas'),out=document.getElementById('c');out.width=RW;out.height=RH;const cx=out.getContext('2d');
const R=new THREE.WebGLRenderer({canvas:gl,antialias:false,preserveDrawingBuffer:true});R.setSize(w,h,false);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;
const scene=new THREE.Scene();const world=W.buildWorld(scene),bl=W.buildBall(scene);
const key=new THREE.DirectionalLight('#fff3df',2.75),fill=new THREE.HemisphereLight('#86a8ff','#1d3a28',1.25);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.03;key.shadow.radius=2;const eyeL=new THREE.DirectionalLight('#cfe0ff',1.15);scene.add(key,key.target,fill,eyeL,eyeL.target);
S.initSim(scene);
const G1=new B.Player({...CAST.Y}),G2=new B.Player({...CAST.Y});for(const g of[G1,G2]){scene.add(g.root);g.root.visible=false;g.out.visible=false}G1.ghost('#ff2f45',.62);G2.ghost('#ff2f45',.62);
const gb1=new THREE.Mesh(new THREE.SphereGeometry(.11,20,14),new THREE.MeshBasicMaterial({color:'#ff5566',transparent:true,opacity:.8})),gb2=gb1.clone();scene.add(gb1,gb2);
const YEL='#ffd21f',RED='#ff2f45',WHT='#ffffff';
const rib=[W.ribbon(scene,YEL),W.ribbon(scene,RED),W.ribbon(scene,YEL),W.ribbon(scene,RED)],trail=W.ribbon(scene,'#ffe9a0',.9,true),speedR=[0,1,2,3].map(()=>W.ribbon(scene,'#a9c8ff',.35,true));
const rings=[...Array(10)].map(()=>W.ring(scene));const dirt=W.particles(scene,90,1),dust=W.particles(scene,140,1);
const cam=new THREE.PerspectiveCamera(50,9/16,.03,700);
// ---------- post ----------
const rt=(a,b,s=0)=>new THREE.WebGLRenderTarget(a,b,{type:THREE.HalfFloatType,samples:s,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
const A=rt(w,h,4),ACC=rt(w,h),b1=rt(w>>2,h>>2),b2=rt(w>>2,h>>2),c1=rt(w>>4,h>>4),c2=rt(w>>4,h>>4);
const qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const sh=(f,un,o={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 u;'+f,uniforms:un,depthTest:false,depthWrite:false,...o});
const mCopy=sh('uniform sampler2D t;uniform float k;void main(){gl_FragColor=vec4(texture2D(t,u).rgb*k,1.);}',{t:{value:null},k:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation});
const mBr=sh('uniform sampler2D t;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(6.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.0,2.2,l),1.);}',{t:{value:null}});
const mBl=sh('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)/18.);c+=texture2D(t,u+d*float(i)).rgb*k;s+=k;}gl_FragColor=vec4(c/s,1.);}',{t:{value:null},d:{value:new THREE.Vector2()}});
const PU={t:{value:null},b:{value:null},c:{value:null},time:{value:0},flash:{value:0},rad:{value:0},ctr:{value:new THREE.Vector2(.5,.5)},inv:{value:0},vhs:{value:0},vig:{value:1},ca:{value:.45},sat:{value:1},dim:{value:0},red:{value:0},lens:{value:0},bars:{value:0}};
const mPost=sh(`uniform sampler2D t,b,c;uniform float time,flash,rad,inv,vhs,vig,ca,sat,dim,red,lens;uniform vec2 ctr;
 float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 vec3 S(vec2 p){return texture2D(t,clamp(p,.001,.999)).rgb;}
 void main(){vec2 p=u;vec2 q=u-.5;if(lens>0.){float r=dot(q*vec2(.8,1.),q);p=.5+q*(1.-lens*.35+lens*r*1.1);}
  if(vhs>0.){float y=floor(u.y*240.);p.x+=(h(vec2(y,floor(time*30.)))-.5)*.022*vhs+sin(u.y*9.+time*20.)*.006*vhs;float bd=fract(u.y*1.1-time*2.3);p.x+=vhs*.09*smoothstep(.10,.0,abs(bd-.5))*(h(vec2(y,time))-.3);}
  vec3 col=vec3(0.);vec2 d=(p-ctr);float amt=.0016*ca+.010*vhs;
  if(rad>0.){float s=0.;for(int i=0;i<12;i++){float k=1.-rad*.20*(float(i)+h(u*999.+time))/12.*smoothstep(.02,.35,length(d));vec2 z=ctr+d*k;col+=S(z);s+=1.;}col/=s;col.r=mix(col.r,S(p+d*amt*4.).r,.3);}
  else{col=vec3(S(p+q*amt*4.).r,S(p).g,S(p-q*amt*4.).b);}
  col+=texture2D(b,p).rgb*.55+texture2D(c,p).rgb*.65;
  float l=dot(col,vec3(.25,.65,.1));col=mix(vec3(l),col,sat*1.10);
  col=mix(col,col*vec3(.86,.96,1.16),(1.-smoothstep(0.,.4,l))*.8);col*=mix(vec3(1.),vec3(1.05,1.,.93),smoothstep(.4,1.,l));
  col=mix(col,vec3(l)*vec3(1.4,.16,.2),red);
  float v=smoothstep(1.05,.25,length(q*vec2(.95,1.05)))   ;col*=mix(1.,.38+.62*v,vig);col*=1.-dim;
  col=pow(max(col,0.),vec3(1./2.2));col=(col-.5)*1.07+.5;
  if(inv>0.){float g=smoothstep(.30,.34,dot(col,vec3(.3,.59,.11)));float a=atan(d.y*1.78,d.x);float ln=step(.74,h(vec2(floor(a*64.),floor(time*30.))))*smoothstep(.16,.30,length(d*vec2(1.,1.78)));vec3 k=inv<1.5?mix(vec3(.02),vec3(1.,.80,.12),g):mix(vec3(1.),vec3(.03),g);k=mix(k,inv<1.5?vec3(1.):vec3(.02),ln);col=k;}
  if(vhs>0.){col*=.88+.12*sin(u.y*1920.*1.2);col+=vhs*.05;}
  col+=(h(u*vec2(1080.,1920.)+time)-.5)*.035;col=mix(col,vec3(1.),flash);gl_FragColor=vec4(col,1.);}`.replace('smoothstep(.10,.0,abs(bd-.5))','(1.-smoothstep(0.,.10,abs(bd-.5)))').replace('smoothstep(1.05,.25,length(q*vec2(.95,1.05)))','(1.-smoothstep(.25,1.05,length(q*vec2(.95,1.05))))'),PU);
const pass=(m,o,clear=true)=>{qm.material=m;R.setRenderTarget(o);R.autoClear=clear;R.render(qs,qc);R.autoClear=true};
// ---------- helpers ----------
const noise=(t,s)=>Math.sin(t*1.7+s)*.5+Math.sin(t*3.1+s*2.3)*.3+Math.sin(t*6.7+s*1.1)*.2;
const eo=x=>1-Math.pow(1-cl(x),3),eio=x=>sm(0,1,x),back=x=>{x=cl(x);const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const v3=(x,y,z)=>new V(x,y,z),L3=(a,b,t)=>a.clone().lerp(b,t);
const eyeOf=(id,f=.07,up=.0)=>{const p=PL[id],e=p.eye,H=B.DATA[p.vr].bones[B.BI.Head].h;return p.world('Head',[0,e[1]-H[1]+up,e[2]-H[2]+f])};
let st;  // per-frame state
const reset=()=>{st={pov:null,rings:[],rib:[],gh:[],hide:[],hud:[],trail:0,dirt:null,shake:0,near:.03,roll:0,hype:.08,post:{},led:null,timer:true,mb:1,spd:0,eye:0}};
const ringAt=(i,p,r,col,o=1)=>st.rings.push([p,r,col,o]);
const line=(a,b,col,wd=.12,prog=1,o=.95,dash=0)=>st.rib.push([t=>L3(a,b,t).setY(.045),col,wd,prog,o,dash]);
const curve=(pts,col,wd=.3,prog=1,o=.9,dash=0)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>v3(p[0],.045,p[1])));st.rib.push([t=>c.getPoint(t),col,wd,prog,o,dash])};
const hud=(f)=>st.hud.push(f);
const proj=p=>{const q=p.clone().project(cam);return[(q.x*.5+.5)*RW,(-q.y*.5+.5)*RH,q.z<1]};
function txt(s,x,y,sz,{f='BarlowXI',c='#fff',a='center',st:sk=0,sh=.6,al=1,rot=0,sp=0}={}){cx.save();cx.globalAlpha=al;cx.translate(x,y);cx.rotate(rot);cx.font=`${f==='BarlowB'||f==='Baskerville'?'700 ':''}${sz}px ${f}`;cx.textAlign=a;cx.textBaseline='alphabetic';if(sp)cx.letterSpacing=sp+'px';cx.shadowColor=`rgba(0,0,0,${sh})`;cx.shadowBlur=sz*.16;cx.shadowOffsetY=sz*.05;if(sk){cx.lineJoin='round';cx.lineWidth=sk;cx.strokeStyle='rgba(6,8,18,.92)';cx.strokeText(s,0,0)}cx.fillStyle=c;cx.fillText(s,0,0);cx.restore()}
const pop=(s,x,y,sz,t,o={})=>{const k=back(t/.22);if(t<0||k<=0)return;cx.save();cx.translate(x,y);cx.scale(k*(1+.5*(1-cl(t/.12))),k);cx.translate(-x,-y);txt(s,x,y,sz,{...o,al:(o.al??1)*cl(t/.08)});cx.restore()};
const stat=(big,unit,sub,x,y,t,c=YEL,sz=230)=>{const k=eo(t/.25);if(t<0)return;cx.save();cx.translate((1-k)*160,0);cx.globalAlpha=k;cx.font=`${sz}px BarlowXI`;const m=cx.measureText(big).width;txt(big,x-(unit?sz*.13:0),y,sz,{c});if(unit)txt(unit,x+m/2-sz*.08,y,sz*.45,{c,a:'left'});if(sub){cx.font='700 50px BarlowB';const sw=cx.measureText(sub).width+44;cx.fillStyle='rgba(6,10,28,.86)';cx.beginPath();cx.roundRect(x-sw/2,y+24,sw*k,70,8);cx.fill();cx.fillStyle=c;cx.fillRect(x-sw/2,y+24,8,70);txt(sub,x+4,y+76,50,{f:'BarlowB',sh:0})}cx.restore()};
const tag=(s,p,c=YEL,dy=0,t=1)=>{const q=proj(p);if(!q[2])return;pop(s,q[0],q[1]+dy,62,t,{c,f:'BarlowXI',st:10})};
const beat=(n,t)=>{if(t<0)return;const k=back(t/.25);cx.save();cx.translate(540,560);cx.rotate(-.05);cx.scale(k,k);cx.fillStyle=RED;cx.beginPath();cx.moveTo(-250,-92);cx.lineTo(270,-92);cx.lineTo(250,72);cx.lineTo(-270,72);cx.fill();txt(n+' BEATEN',0,42,150,{c:'#fff',sh:.3});cx.restore()};
// ---------- shots ----------
const Yp=T=>{const a=act('Y',T);return v3(a.x,0,a.z)};
const dirV=(T)=>{const a=Yp(T-.04),b=Yp(T+.04);return b.sub(a).setY(0).normalize()};
const setCam=(p,l,fov=50,roll=0)=>{cam.fov=fov;cam.up.set(0,1,0);cam.position.copy(p);cam.lookAt(l);cam.rotateZ(roll)};
const START=[v3(-34,31,40),v3(30,3,2)];
const SH=[
/*A*/[0,1.66,t=>({T:-.7+t*.35,c(){const k=Math.pow(cl((t+.12)/1.78),1.75);const Y=pos('Y',-.2);setCam(L3(START[0],v3(9.2,1.0,32.6),k),L3(START[1],Y.setY(1.05),Math.pow(k,.7)),lp(58,46,k),.10*(1-k)-.04*k);st.mb=3;st.post.rad=.5*k*(1-k)*4*.6;st.timer=false;
   hud(()=>{const a=1-sm(1.35,1.62,t);cx.save();cx.globalAlpha=a;txt('BARCELONA',330,560,84,{f:'BarlowB',a:'center',sp:4});txt('INTER',780,560,84,{f:'BarlowB',sp:4});pop('0',330,860,380,t+.3,{c:'#fff'});pop('2',780,860,380,t-.55,{c:YEL});txt('–',555,820,200,{c:'#fff'});cx.restore()})}})],
/*B*/[1.66,3.36,t=>{const T=1.75+t*.92;return{T,c(){const Y=Yp(T),d=dirV(T),s=v3(-d.z,0,d.x);const p=Y.clone().addScaledVector(d,3.1-.5*t).addScaledVector(s,1.25-t*1.5).setY(.42+.08*noise(t*9,1));setCam(p,Y.clone().addScaledVector(d,.35).setY(1.5),60,.09-.10*t);st.mb=3;st.shake=.012;st.spd=.8;st.dirt=[Y,T,.5];
   hud(()=>pop('6',540,620,420,t-.2,{c:YEL}));hud(()=>pop('SECONDS',540,710,84,t-.35,{f:'BarlowB',sp:8}))}}}],
/*C bullet time*/[3.36,5.72,t=>{const T=5.33+t*.036;return{T,c(){const Y=v3(37.55,0,8.55),a=3.35+t*.86,r=3.9-.75*eio(t/2.3);setCam(v3(Y.x+Math.cos(a)*r,.55+.55*Math.sin(t*1.3),Y.z+Math.sin(a)*r),Y.clone().setY(.93),52,-.07+.05*t);st.post.sat=1.08;st.hide=['G','D','L'];
   if(t<.1)st.post.flash=(1-t/.1)*.7;hud(()=>{stat('17','','YEARS OLD',790,640,t-.2,YEL,300)})}}}],
/*D rewind*/[5.72,6.95,t=>{const u=cl(t/1.16),T=lp(5.42,.05,eio(u));return{T,c(){const Y=Yp(T);const k=Math.sin(Math.PI*u);setCam(v3(Y.x-7+k*2,5+14*k,Y.z+7+7*k),Y.clone().setY(.8).addScaledVector(v3(1,0,-.4),2*k),50,.12*k);st.post.vhs=1;st.mb=2;st.post.sat=.75;
   const pts=[];for(let i=0;i<=16;i++){const p=Yp(lp(0.1,5.4,i/16));pts.push([p.x,p.z])}curve(pts,YEL,.34,T/5.42,.9);hud(()=>txt('◀◀ REWIND',540,575,120,{c:'#fff',al:Math.sin(t*26)>-.4?1:.5}))}}}],
/*E Thuram POV*/[6.95,9.34,t=>{const T=.02+t*.12;return{T,c(){st.pov='T';const e=eyeOf('T',.05);const Y=Yp(T);setCam(e.add(v3(.10+.02*noise(t*4,3),.05,.02*noise(t*4,1))),v3(Y.x-.05,1.12+.05*noise(t*3,2),Y.z),lp(80,62,eio(t/2.4))-3*Math.pow(Math.max(0,Math.sin(t*7.3)),6),.025*noise(t*3,5));hud(()=>pov('THURAM',9,t))}}}],
/*F tactical*/[9.34,11.5,t=>{const T=.30+t*.07;return{T,c(){const Y=pos('Y',T),k=eio(t/2.2);setCam(L3(v3(4,7.5,41),v3(-1,15,43),k),L3(v3(17,0,27),v3(27,0,17),k),52,-.05+.03*k);ringAt(0,Y,1.15,YEL);ringAt(1,pos('T',T).add(v3(.35,0,0)),1.0,RED,.8);
   line(v3(-10,0,34),v3(46,0,34),RED,.55,eo((t-.75)/.5),.95);line(v3(Y.x+1,0,Y.z),v3(52.5,0,0),WHT,.22,eo((t-.1)/.6),.8,26);hud(()=>{stat('38','m','TO GOAL, ABOUT',300,600,t-.12,WHT,250);tag('TOUCHLINE',v3(24,.0,34),RED,60,t-.9)})}}}],
/*G two bad options*/[11.5,15.42,t=>{const T=.42+t*.02;return{T,c(){const a=1.05+t*.30;const Y=pos('Y',T);setCam(v3(Y.x-1.6+t*1.0,2.0-.27*t,Y.z+6.2-.35*t),v3(Y.x+.75+.12*t,1.2,Y.z),60-1.5*t,.07-.03*t);st.post.dim=.16;
   const g1=cl((t-.75)/.95),g2=cl((t-2.6)/1.0);if(t<2.1)st.gh.push([G1,.75+g1*.95,sm(.5,.8,t)*(1-sm(1.85,2.1,t)),gb1,0]);else st.gh.push([G2,.62+g2*.62,sm(2.2,2.5,t),gb2,1]);
   hud(()=>{if(t<2.05)pop('TOO TIGHT',540,575,170,t-.15,{c:RED});else pop('TOO LOOSE',540,575,170,t-2.15,{c:RED});if(t>1.1&&t<2.05)pop('HE ROLLS YOU',540,665,78,t-1.2,{f:'BarlowB'});if(t>3.0)pop('HE TURNS',540,665,78,t-3.1,{f:'BarlowB'})})}}}],
/*H grab*/[15.42,16.62,t=>{const T=.42+t*.27;return{T,c(){st.pov='T';const e=eyeOf('T',.05),Y=Yp(T+.02);setCam(e.add(v3(.06-.14*eo(t),.04,0)),v3(Y.x,1.16,Y.z),lp(74,60,eio(t)),.05*t);st.shake=.006*t;hud(()=>pov('THURAM',9,9))}}}],
/*I gone*/[16.62,18.02,t=>{const T=.78+Math.pow(t/1.4,1.25)*1.35;return{T,c(){const Y=Yp(T),d=v3(.88,0,-.47),k=eo(t/1.2);const p=v3(13.4,.55,31.2).lerp(v3(16.9,.62,29.9),k);setCam(p,Y.clone().setY(1.4).addScaledVector(d,.5),lp(66,56,k),-.10+.08*k);st.mb=3;st.shake=.018*(1-k);st.spd=.6;st.dirt=[pos('Y',.95),T-.95,1.2];if(t<.12)st.post.rad=1-t/.12;hud(()=>beat(1,t-.42))}}}],
/*J Mkhi POV*/[18.02,21.06,t=>{const T=1.62+t*.40;return{T,c(){st.pov='M';const e=eyeOf('M',.05),Y=Yp(T);const D=Y.distanceTo(pos('M',T));setCam(e.add(v3(0,.02+.015*noise(t*6,2),0)),Y.clone().setY(1.0),lp(50,60,eio(t/3)),.03*noise(t*4,4));ringAt(0,Y,.95,YEL,.9);st.spd=.25;
   hud(()=>{pov('MKHITARYAN',22,t);const q=proj(Y.clone().setY(2.15));if(t>.9)pop(D.toFixed(0)+' m',Math.max(300,Math.min(780,q[0])),Math.max(690,q[1]-40),150,t-.95,{c:YEL,st:12})})}}}],
/*K fork*/[21.06,25.92,t=>{const T=2.80+t*.045;return{T,c(){const Y=Yp(T),k=eio(t/4.8);setCam(L3(v3(20.5,4.2,28.0),v3(18.2,10.5,21.5),k),L3(v3(33.5,.4,18.5),v3(36,.4,15.5),k),56,.03-.04*k);st.post.dim=.12;ringAt(0,Y,1.0,WHT);ringAt(1,pos('M',T),1.1,RED,.9);
   const o=t<2.18?1:.28,a=eo((t-.1)/.8),b=eo((t-2.25)/.75);curve([[Y.x+.9,Y.z+.1],[33,22.2],[40,25.2],[50.6,25.6]],RED,.75,a,o,18);if(t>2.2){curve([[Y.x+.9,Y.z-.6],[32.5,15.4],[36,11],[37.5,8.7]],YEL,.75,b,1,18);if(t>3.4)line(v3(37.5,0,8.7),v3(52.4,0,-3.4),YEL,.34,eo((t-3.4)/.4),.95)}
   hud(()=>{if(t<2.15){pop('OUTSIDE',540,575,190,t-.15,{c:RED});pop('BYLINE',...proj(v3(47,0,25.5)).slice(0,2),70,t-.95,{c:RED,st:10})}else{pop('INSIDE',540,575,190,t-2.25,{c:YEL});if(t>3.3)pop('LEFT FOOT',540,667,84,t-3.4,{f:'BarlowB'})}})}}}],
/*L cut*/[25.92,28.02,t=>{const T=t<.72?3.02+t*.45:t<1.25?3.344+(t-.72)*.22:3.46+(t-1.25)*1.0;return{T,c(){const Y=Yp(T),k=eio(t/2);setCam(v3(33.1+3.7*k,.30+.25*k,15.9-5.4*k),Y.clone().setY(1.25),lp(48,44,k),.13-.2*k);st.mb=t>1.2||t<.7?3:1;st.dirt=[pos('Y',3.36),T-3.36,1.6];st.shake=.01;if(t>1.12&&t<1.28)st.post.rad=.8;hud(()=>beat(2,t-1.2))}}}],
/*M last man*/[28.02,29.64,t=>{const T=3.98+t*.20;return{T,c(){const l=pos('L',T),Y=Yp(T),d=Y.clone().sub(l).normalize(),s=v3(-d.z,0,d.x);setCam(l.clone().addScaledVector(d,-1.75+.4*t).addScaledVector(s,.62).setY(1.72),Y.clone().setY(1.02),50,.03);ringAt(0,Y,.9,YEL,.9);hud(()=>pop('LAST MAN',540,575,180,t-.35,{c:'#fff'}))}}}],
/*N top*/[29.64,32.28,t=>{const T=4.30+t*.06;return{T,c(){const k=eio(t/2.6);setCam(v3(37.3,16.2-3.0*k,11.2),v3(37.8,0,11.2),58,1.57+.14*k-.07);const ids=['M','E','L','D','G'];ids.forEach((id,i)=>{if(t>.08+i*.22)ringAt(i,pos(id,T),1.05*back((t-.08-i*.22)/.2),RED)});ringAt(9,Yp(T),1.0,YEL);
   hud(()=>{const n=Math.min(5,Math.floor((t-.08)/.22)+1);if(n>0&&t<1.5)pop(String(n),540,580,340,(t-.08)%.22+(n>=5?t-.96:0),{c:RED});if(t<1.5)txt('AROUND HIM',540,665,76,{f:'BarlowB',al:sm(.2,.4,t)});if(t>1.55)pop('NO GAP',540,560,230,t-1.8,{c:'#fff'})});if(t>1.45)ids.forEach((id,i)=>line(pos(id,T),pos(ids[(i+1)%5],T),RED,.16,eo((t-1.45)/.35),.85))}}}],
/*O slide POV*/[32.28,33.78,t=>{const T=4.40+Math.pow(t/1.5,1.5)*.46;return{T,c(){st.pov='L';const e=eyeOf('L',.03,.03),b=ball(T).p;setCam(e.add(v3(0,.06,0)),b.clone().lerp(Yp(T).setY(.9),.30-.2*sm(.5,1.2,t)),88,.12*sm(.6,1.4,t));st.mb=t>.8?2:1;st.shake=.014*sm(.7,1.4,t);ringAt(0,b.clone().setY(0),.32,YEL,.95);st.dirt=[pos('L',4.72),T-4.72,1.2]}}}],
/*P moves it*/[33.78,35.56,t=>{const T=4.82+(t<.8?t*.12:.096+(t-.8)*.42);return{T,c(){const Y=Yp(T),k=eio(t/1.7);setCam(v3(34.2+.9*k,.26+.12*k,8.3-.9*k),v3(lp(36.7,37.2,k),1.2,lp(11.2,10.0,k)),58,-.10+.08*k);st.mb=t>.8?2:1;st.dirt=[pos('L',4.80),T-4.80,1.4];hud(()=>beat(3,t-.72))}}}],
/*Q GK POV*/[35.56,38.0,t=>{const T=5.12+t*.085;return{T,c(){st.pov='S';const e=eyeOf('S',.05),Y=Yp(T);setCam(e.add(v3(0,.0,.03*noise(t*3,2))),v3(Y.x,.92,Y.z-.7),lp(62,27,Math.pow(eio(t/2.44),1.3))-1.6*Math.pow(Math.max(0,Math.sin((t-.14)*7.85)),8),.05*noise(t*2,1)-.03);ringAt(0,Y,.85,YEL,.9);hud(()=>pov('SOMMER',1,t))}}}],
/*R near/far*/[38.0,39.0,t=>{const T=5.335+t*.02;return{T,c(){const b=S.BALL0;st.hide=['L','M','T','E'];setCam(v3(35.0+.4*t,2.6-.3*t,12.7-.3*t),v3(47.5,.9,.1),68,0);line(b,v3(52.4,0,3.4),RED,.4,eo(t/.3),.9);if(t>.62)line(b,v3(52.4,0,-3.4),YEL,.4,eo((t-.62)/.25),1);hud(()=>{const n=proj(v3(52.5,2.9,3.3)),f=proj(v3(52.5,2.9,-3.3));pop('NEAR',Math.min(905,n[0]-10),n[1],110,t-.05,{c:RED,st:12});pop('FAR',f[0],f[1],110,t-.7,{c:YEL,st:12})})}}}],
/*S eye*/[39.0,39.84,t=>{const T=5.36+t*.05;return{T,c(){const b=S.BALL0;setCam(v3(50,1.5,.9),v3(37.5,.95,8.55),15,0);st.eye=1+t;st.timer=false}}}],
/*T strike*/[39.84,40.48,t=>{const T=t<.12?5.35+t*.58:5.42+(t-.12)*.13;return{T,c(){const b=S.BALL0;setCam(v3(b.x+.95+.3*t,.24,b.z-1.15),v3(b.x-.05+1.0*Math.max(0,t-.12),.30,b.z+.06-.9*Math.max(0,t-.12)),54,-.12);const d=t-.12;st.timer=false;st.mb=t<.12?3:1;if(d>=0&&d<.17){st.post.inv=d<.067?1:d<.1?2:1;const q=proj(b);PU.ctr.value.set(q[0]/RW,1-q[1]/RH)}else if(d>=.17){st.post.rad=.4*(1-(d-.17)/.35);st.post.flash=.25*cl(1-(d-.17)/.08)}st.shake=.05*Math.exp(-Math.max(0,d)*6)*(d>0?1:0);st.dirt=[b.clone().setY(0),d*1.0,2.2]}}}],
/*U boot*/[40.48,41.46,t=>{const T=5.465+t*.135;return{T,c(){const b=ball(T).p,n=ball(T+.02).p,d=n.sub(b).normalize();setCam(b.clone().addScaledVector(d,-1.35+.35*t).add(v3(-.05,.16,.34)),b.clone().addScaledVector(d,2.2).add(v3(0,.02,-.1)),62,.10-.1*t);st.trail=.05;st.mb=1;st.post.rad=.22;st.hype=.3;hud(()=>pop('PAST THE BOOT',540,500,130,t-.02,{c:'#fff'}))}}}],
/*V glove*/[41.46,42.38,t=>{const T=6.0+t*.19;return{T,c(){const b=ball(T).p;const H=PL.S.world('RightHand');setCam(H.clone().add(v3(1.0-.15*t,.28,-1.05)),H.clone().lerp(b,.25).add(v3(0,.1,0)),60,.10);st.trail=.12;st.post.rad=.12;st.hype=.4;hud(()=>pop('PAST THE GLOVE',540,500,130,t-.02,{c:'#fff'}))}}}],
/*X post*/[42.38,43.34,t=>{const T=t<.30?6.17+t*.235:6.2405+(t-.30)*.045;return{T,c(){const d=t-.30;st.hide=['S'];st.timer=false;setCam(v3(50.9,1.38,-2.35+.12*t),POST.clone().add(v3(-.1,.05,.05)),42-5*eo(t),-.10);st.trail=.10;if(d>=0){st.sp=[POST.clone().add(v3(-.03,0,.10)),d];st.shake=.07*Math.exp(-d*8);st.post.flash=.55*cl(1-d/.09);if(d<.066)st.post.inv=1;const q=proj(POST);PU.ctr.value.set(q[0]/RW,1-q[1]/RH);st.post.rad=.5*cl(1-d/.35)}st.hype=.5;hud(()=>pop('OFF THE POST',540,500,140,t-.30,{c:YEL}))}}}],
/*Z net*/[43.34,44.28,t=>{const T=6.27+t*.52;return{T,c(){st.timer=false;setCam(v3(56.0-.2*t,1.15,-3.3+.3*t),v3(50.5,1.15,-.5),64,.07);st.trail=.12;st.mb=2;st.hype=.8*sm(.1,.4,t);st.shake=.05*Math.exp(-Math.max(0,t-.15)*4);if(t>.15&&t<.3)st.post.flash=.5*(1-(t-.15)/.15);st.post.rad=.3*cl(1-t/.5)}}}],
/*AA erupt*/[44.28,46.2,t=>{const T=6.72+t*.85;return{T,c(){const Y=Yp(T),k=eio(t/1.9);const d=dirV(T);st.hide=['T','M','E','L','G','D','b1','b3'];setCam(Y.clone().addScaledVector(d,-3.3+.5*k).add(v3(.55,.45+.25*k,-.45)),Y.clone().addScaledVector(d,3).setY(2.35+.5*k),66,-.06+.05*k);st.hype=1;st.mb=2;st.led='2';st.timer=false;st.conf=t;hud(()=>{txt('BARCELONA',330,560,84,{f:'BarlowB',sp:4});txt('INTER',780,560,84,{f:'BarlowB',sp:4});pop('1',330,860,380,t-.05,{c:YEL});pop('2',780,860,380,9,{c:'#fff'});txt('–',555,820,200)})}}}],
/*BB hero*/[46.2,49.24,t=>{const T=8.45+t*.36;return{T,c(){const Y=Yp(T),d=dirV(T),s=v3(-d.z,0,d.x),a=-.95+t*.62;const p=Y.clone().addScaledVector(d,Math.cos(a)*(3.3-.3*t)).addScaledVector(s,Math.sin(a)*(3.3-.3*t)).setY(.62+.10*t);setCam(p,Y.clone().setY(1.55),60,.06-.03*t);st.hype=1;st.led='2';st.timer=false;st.conf=t+2;hud(()=>{pop('YOUNGEST',540,470,190,t-.0,{c:YEL});pop('SEMI-FINAL SCORER',540,570,104,t-.55,{c:'#fff'});if(t>.8)txt('CHAMPIONS LEAGUE · AT THE TIME',540,640,46,{f:'BarlowB',al:sm(.8,1.1,t),sp:3})})}}}],
/*CC out*/[49.24,53.2,t=>{const T=9.6+t*.55;return{T,c(){const Y=Yp(T),k=eio(cl(t/3.9));const k2=Math.pow(k,1.4);setCam(L3(Y.clone().add(v3(-5,1.1,3.2)),START[0],k2),L3(Y.clone().setY(1.2),START[1],k),lp(50,58,k),lp(-.03,.10,k));st.hype=1-.55*k;st.led='2';st.timer=false;st.conf=t+5;st.post.dim=.12*sm(1.5,2.4,t)*(1-sm(3.3,3.9,t));
   hud(()=>{const o=1-sm(3.55,3.9,t);if(t>.15){pop('6',540,700,560,t-.2,{c:YEL,al:o});txt('SECONDS',540,790,96,{f:'BarlowB',sp:14,al:o*sm(.4,.6,t)})}})}}}],
];
export const DUR=53.2;
function pov(n,num,t){const k=eo(t/.25);cx.save();cx.globalAlpha=k*(t>8?.95:1);const g=cx.createRadialGradient(540,960,560,540,960,1180);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.72)');cx.fillStyle=g;cx.fillRect(0,0,RW,RH);
  cx.strokeStyle='rgba(255,255,255,.75)';cx.lineWidth=5;const m=70,l=90,y0=250,y1=1500;for(const[x,y,a,b]of[[m,y0,1,1],[RW-m,y0,-1,1],[m,y1,1,-1],[RW-m,y1,-1,-1]]){cx.beginPath();cx.moveTo(x+a*l,y);cx.lineTo(x,y);cx.lineTo(x,y+b*l);cx.stroke()}
  if(t<8){cx.translate((1-k)*-200,0);txt("YOU'RE",110,395,64,{f:'BarlowB',a:'left',sp:4});txt(n,110,510,132,{a:'left',c:YEL})}cx.restore()}
function eyeArt(k){ // keeper's eye, reflection = live 3D frame
  const im=document.createElement('canvas');im.width=540;im.height=960;im.getContext('2d').drawImage(gl,0,0,540,960);const z=1+.10*k;cx.save();cx.fillStyle='#d49b78';cx.fillRect(0,0,RW,RH);cx.translate(540,930);cx.rotate(-.10);cx.scale(z,z);
  const bl=(c,f)=>{cx.fillStyle=c;cx.beginPath();f();cx.fill()};
  bl('#b87b5c',()=>{cx.moveTo(-800,-420);cx.quadraticCurveTo(0,-660,800,-330);cx.lineTo(800,-150);cx.quadraticCurveTo(0,-520,-800,-180)});bl('#c08763',()=>{cx.moveTo(-800,300);cx.quadraticCurveTo(0,640,800,240);cx.lineTo(800,420);cx.quadraticCurveTo(0,820,-800,520)});
  bl('#6b4a2c',()=>{cx.moveTo(-800,-690);cx.quadraticCurveTo(0,-960,800,-600);cx.lineTo(800,-830);cx.quadraticCurveTo(0,-1230,-800,-930)});cx.strokeStyle='#3e2817';cx.lineWidth=12;for(let i=0;i<34;i++){const x=-760+i*46,y=-790-170*Math.cos(x/620)+40;cx.beginPath();cx.moveTo(x,y+90);cx.quadraticCurveTo(x+34,y,x+110,y-60);cx.stroke()}
  const lid=()=>{cx.beginPath();cx.moveTo(-520,40);cx.bezierCurveTo(-260,-330,240,-350,530,60);cx.bezierCurveTo(260,310,-220,320,-520,40);cx.closePath()};
  cx.save();lid();cx.clip();cx.fillStyle='#eef2f7';cx.fillRect(-700,-600,1400,1200);const ir=262*(1-.03*k),ix=6,iy=-24;const g=cx.createRadialGradient(ix,iy,60,ix,iy,ir);g.addColorStop(0,'#c9a25c');g.addColorStop(.55,'#5f8f9d');g.addColorStop(.9,'#24505f');g.addColorStop(1,'#0c1c26');cx.fillStyle=g;cx.beginPath();cx.arc(ix,iy,ir,0,7);cx.fill();
  cx.strokeStyle='rgba(12,30,40,.55)';cx.lineWidth=6;for(let i=0;i<72;i++){const a=i/72*6.283,r=ir*(.62+.3*Math.abs(Math.sin(i*7.3)));cx.beginPath();cx.moveTo(ix+Math.cos(a)*r,iy+Math.sin(a)*r);cx.lineTo(ix+Math.cos(a)*ir*.97,iy+Math.sin(a)*ir*.97);cx.stroke()}
  cx.save();cx.beginPath();const pr=196+10*k;cx.arc(ix,iy,pr,0,7);cx.clip();cx.fillStyle='#05070c';cx.fillRect(-400,-400,800,800);cx.globalAlpha=.95;const s=(.80+.12*k);cx.drawImage(im,ix-270*s,iy-505*s,540*s,960*s);cx.globalAlpha=1;const v=cx.createRadialGradient(ix,iy,pr*.55,ix,iy,pr);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.85)');cx.fillStyle=v;cx.fillRect(-400,-400,800,800);cx.restore();
  cx.strokeStyle='#05070c';cx.lineWidth=16;cx.beginPath();cx.arc(ix,iy,ir,0,7);cx.stroke();cx.fillStyle='rgba(255,255,255,.9)';cx.beginPath();cx.ellipse(ix-120,iy-130,40,26,-.6,0,7);cx.fill();const sg=cx.createLinearGradient(0,-300,0,-40);sg.addColorStop(0,'rgba(20,20,40,.75)');sg.addColorStop(1,'rgba(20,20,40,0)');cx.fillStyle=sg;cx.fillRect(-700,-400,1400,420);cx.restore();
  cx.strokeStyle='#120c0a';cx.lineJoin='round';cx.lineWidth=34;cx.beginPath();cx.moveTo(-540,52);cx.bezierCurveTo(-260,-335,240,-355,560,40);cx.stroke();cx.lineWidth=12;lid();cx.stroke();cx.lineWidth=14;for(let i=0;i<15;i++){const u=i/14,x=-430+u*930,y=-20-245*Math.sin(Math.PI*(u*.92+.05));cx.beginPath();cx.moveTo(x,y);cx.quadraticCurveTo(x+(u-.45)*60,y-60,x+(u-.42)*170,y-112);cx.stroke()}
  cx.lineWidth=10;cx.strokeStyle='#7a4a35';cx.beginPath();cx.moveTo(-560,-120);cx.bezierCurveTo(-260,-470,260,-490,600,-130);cx.stroke();cx.restore();const vg=cx.createRadialGradient(540,930,380,540,930,1150);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(3,6,20,.86)');cx.fillStyle=vg;cx.fillRect(0,0,RW,RH)}
// ---------- frame ----------
const seed=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)};
function setup(t){reset();let s=SH[SH.length-1];for(const q of SH)if(t>=q[0]-1e-6&&t<q[1]-1e-6){s=q;break}const lt=t-s[0],d=s[2](lt),T=d.T;st.T=T;st.lt=lt;st.id=SH.indexOf(s);
  for(const id in PL){const a=act(id,T);PL[id].set(a.p,a.x,a.z,a.yaw,a.o);PL[id].U.uPov.value=0;PL[id].ow.value=.0017;}
  const b=ball(T);bl.position.copy(b.p);const mv=ball(T+.02).p.sub(ball(T-.02).p);if(mv.lengthSq()>1e-6){const ax=v3(mv.z,0,-mv.x).normalize();bl.ball.quaternion.setFromAxisAngle(ax,b.spin)}
  scene.updateMatrixWorld();cam.near=.03;cam.updateProjectionMatrix();PU.ctr.value.set(.5,.5);d.c();
  if(st.shake){const f=t*31;cam.position.add(v3(noise(f,1),noise(f,2),noise(f,3)).multiplyScalar(st.shake));cam.rotateZ(noise(f,4)*st.shake*.6)}
  cam.updateProjectionMatrix();cam.updateMatrixWorld();if(st.pov)PL[st.pov].U.uPov.value=1;for(const id in PL){const q=PL[id];q.root.visible=!st.hide.includes(id)&&(id==='Y'||st.pov||st.id===12||q.root.position.distanceTo(cam.position.clone().setY(0))>1.1);if(q.out)q.out.visible=q.root.visible}
  const od=cam.position.distanceTo(b.p);bl.outl.scale.setScalar(1+Math.max(.03,.0019*od/.11));
  for(let i=0;i<rings.length;i++){const r=st.rings[i],m=rings[i];m.visible=!!r;if(r){m.position.set(r[0].x,.035,r[0].z);m.scale.setScalar(Math.max(.001,r[1]));m.material.uniforms.c.value.set(r[2]);m.material.uniforms.o.value=r[3]}}
  for(let i=0;i<rib.length;i++){const r=st.rib[i],m=rib[i];m.visible=!!r&&r[3]>0;if(m.visible){m.setPath(r[0],r[2]);const u=m.material.uniforms;u.c.value.set(r[1]);u.p.value=r[3];u.o.value=r[4];u.dash.value=r[5]}}
  for(let i=rib.length;i<st.rib.length;i++){}
  G1.root.visible=G2.root.visible=gb1.visible=gb2.visible=false;for(const[g,gT,o,gb,md]of st.gh){if(o<=0)continue;const a=act('Y',gT);if(md===1){const p0=pos('Y',.62);const e=sm(.62,1.24,gT);a.x=lp(p0.x,16.4,e);a.z=lp(p0.z,30.9,e);a.yaw=lp(-Math.PI/2,1.25,sm(.62,1.0,gT))}g.set(a.p,a.x,a.z,a.yaw,a.o);g.root.visible=true;g.mesh.material.opacity=.7*o;gb.visible=true;const q=md?v3(a.x+Math.sin(a.yaw)*.6,.11,a.z+Math.cos(a.yaw)*.6):ball(gT).p;gb.position.copy(q)}
  trail.visible=st.trail>0;if(trail.visible){const t0=Math.max(TC,T-.20);trail.setPath(u=>ball(lp(t0,T,u)).p,.17,cam.position);trail.material.uniforms.tail.value=1;trail.material.uniforms.o.value=.42}
  for(const r of speedR)r.visible=false;
  // particles: turf clods / post sparks / confetti
  const Dp=dirt;let n=0;const put=(p,x,y,z,s,r,g,b,a)=>{if(n>=p.n)return;p.A.set([x,y,z,s],n*4);p.C.set([r,g,b,a],n*4);n++};
  if(st.dirt&&st.dirt[1]>0&&st.dirt[1]<1.1){const[p,q,k]=st.dirt;for(let i=0;i<70;i++){const a=seed(i)*6.28,v=(1+seed(i+99)*2.6)*k,vy=(1.4+seed(i+50)*2.6)*Math.sqrt(k);const y=.03+vy*q-4.9*q*q;if(y<0)continue;const g=seed(i+7)>.45;put(Dp,p.x+Math.cos(a)*v*q,y,p.z+Math.sin(a)*v*q,.018+seed(i+3)*.045,g?.10:.10,g?.34:.07,g?.10:.04,1)}}
  if(st.sp){const[p,q]=st.sp;for(let i=0;i<80;i++){const a=seed(i)*6.28,e=seed(i+31)*3.14-1.57,v=1.2+seed(i+5)*3.6,q2=1-Math.exp(-q*5);put(Dp,p.x+Math.cos(a)*Math.cos(e)*v*q2*.35-.1*q2,p.y+Math.sin(e)*v*q2*.35-.6*q*q,p.z+Math.sin(a)*Math.cos(e)*v*q2*.35,(.012+seed(i+2)*.03)*(1-q*.8),4,2.9,1.1,1)}}
  for(;n<Dp.n;)put(Dp,0,-9,0,0,0,0,0,0);Dp.flush();n=0;
  if(st.conf!==undefined){const q=st.conf,c=cam.position,f=v3(0,0,-1).applyQuaternion(cam.quaternion);const cs=[[.1,.25,1.2],[1.1,.08,.3],[1.3,.95,.2]];for(let i=0;i<140;i++){const x=c.x+f.x*7+(seed(i)-.5)*15+.4*Math.sin(q*2+i),z=c.z+f.z*7+(seed(i+300)-.5)*15,y=((seed(i+77)*9-q*(.7+seed(i)*.6))%9+9)%9;const k=cs[i%3],s=.045*(.5+.5*Math.abs(Math.sin(q*6+i)))+.012;put(dust,x,y,z,s,k[0],k[1],k[2],Math.min(1,q*2)*.9)}}
  else{const c=cam.position;for(let i=0;i<140;i++){const f=v3(0,0,-1).applyQuaternion(cam.quaternion);const x=c.x+f.x*4+(seed(i)-.5)*9+.2*Math.sin(t*.8+i),z=c.z+f.z*4+(seed(i+300)-.5)*9,y=.1+seed(i+77)*3.4+.12*Math.sin(t*.6+i*2);put(dust,x,y,z,.006+seed(i+9)*.012,.7,.8,1.1,.30)}}
  for(;n<dust.n;)put(dust,0,-9,0,0,0,0,0,0);dust.flush();
  W.U.time.value=t;W.U.hype.value=st.hype;W.U.hit.value.set(54.3,1.3,-1.95,S.netHit(T));
  // light follows action
  const f=v3(0,0,-1).applyQuaternion(cam.quaternion);let c=cam.position.clone().addScaledVector(f,Math.min(9,cam.position.y/Math.max(.05,-f.y)));if(cam.position.y>4){const k=cam.position.y/Math.max(.05,-f.y);c=cam.position.clone().addScaledVector(f,Math.min(k,45))}c.y=0;const ext=cam.position.y>4?Math.min(34,8+cam.position.y*1.2):9;const sc=key.shadow.camera;if(sc.right!==ext){Object.assign(sc,{left:-ext,right:ext,top:ext,bottom:-ext,near:1,far:140});sc.updateProjectionMatrix()}
  key.target.position.copy(c);eyeL.position.copy(cam.position).add(v3(0,1.2,0));eyeL.target.position.copy(cam.position).addScaledVector(f,5);eyeL.intensity=cam.position.y>4?0:(st.id===1||st.id===10||st.id===8?1.5:.7);key.position.set(c.x-16,38,c.z+20);W.U.focus.value.copy(cam.position.y>4?c:cam.position.clone().addScaledVector(f,2.6).setY(0));world.blades.visible=cam.position.y<5;
  world.setLed(st.led?'BARCELONA  1 – 2  INTER':'BARCELONA  0 – 2  INTER')}
function hudDraw(t){if(st.eye){eyeArt(st.eye-1)}for(const f of st.hud)f();
  if(st.spd){cx.save();cx.globalCompositeOperation='lighter';const fr=Math.floor(t*30);for(let i=0;i<26;i++){const a=seed(fr*31+i)*6.28,r0=620+seed(fr*17+i)*300,l=260+seed(fr*7+i)*420;cx.strokeStyle=`rgba(190,215,255,${.16*st.spd})`;cx.lineWidth=3+seed(fr+i)*7;cx.beginPath();cx.moveTo(540+Math.cos(a)*r0,960+Math.sin(a)*r0*1.35);cx.lineTo(540+Math.cos(a)*(r0+l),960+Math.sin(a)*(r0+l)*1.35);cx.stroke()}cx.restore()}
  if(st.timer&&st.id>3){const v=Math.max(0,TG-st.T).toFixed(1);txt('TO GOAL',985,300,44,{f:'BarlowB',a:'right',sp:2});txt(v,990,392,104,{a:'right',c:+v<1?RED:'#fff'})}
  let c=null;for(let i=0;i<CAP.length;i++)if(t>=CAP[i].t-.03)c=CAP[i],c.n=CAP[i+1]?.t??52.6;if(c&&t<Math.min(c.n,c.t+1.5)-.0){const k=.9+.1*back((t-c.t+.03)/.12);cx.save();cx.translate(540,1370);cx.scale(k,k);const z=st.eye?84:78;cx.font=`700 ${z}px Baskerville`;txt(c.x.replace('...','…'),0,0,z,{f:'Baskerville',st:13,sh:.75});cx.restore()}}
window.DUR=DUR;window.frame=(f,fps=30)=>{const t=f/fps;setup(t);const n=st.mb>1?st.mb+1:1;
  R.setRenderTarget(ACC);R.setClearColor(0,1);R.clear();
  for(let i=0;i<n;i++){if(n>1)setup(Math.max(0,Math.min(DUR-1e-3,(()=>{const s=SH[st.id];return Math.min(s[1]-1e-3,Math.max(s[0],t+(i/n-.5+.5/n)*.5/fps))})())));R.setRenderTarget(A);R.render(scene,cam);mCopy.uniforms.t.value=A.texture;mCopy.uniforms.k.value=1/n;pass(mCopy,ACC,false)}
  if(n>1)setup(t);
  mBr.uniforms.t.value=ACC.texture;pass(mBr,b1);const blur=(a,b,x,y)=>{mBl.uniforms.t.value=a.texture;mBl.uniforms.d.value.set(x,y);pass(mBl,b)};blur(b1,b2,1/b1.width,0);blur(b2,b1,0,1/b1.height);mBl.uniforms.t.value=b1.texture;mBl.uniforms.d.value.set(1/c1.width*.7,0);pass(mBl,c1);blur(c1,c2,0,1/c1.height*.7);
  const p=st.post;PU.t.value=ACC.texture;PU.b.value=b1.texture;PU.c.value=c2.texture;PU.time.value=t%10;for(const k of['flash','rad','inv','vhs','dim','red','lens'])PU[k].value=p[k]||0;PU.sat.value=p.sat??1;PU.vig.value=1;pass(mPost,null);
  cx.setTransform(1,0,0,1,0,0);cx.globalAlpha=1;cx.drawImage(gl,0,0,RW,RH);hudDraw(t);return st.id};
