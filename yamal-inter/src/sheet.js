import * as THREE from 'three';import * as B from './body.js';
await B.loadAll();const W=1600,H=1100;const r=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
const s=new THREE.Scene();s.background=new THREE.Color('#1c4a35');const l=new THREE.DirectionalLight('#fff4e0',2.6);l.position.set(3,6,5);l.castShadow=true;l.shadow.camera.left=-6;l.shadow.camera.right=6;l.shadow.camera.top=4;l.shadow.camera.bottom=-4;l.shadow.mapSize.set(2048,2048);l.shadow.normalBias=.02;s.add(l,new THREE.HemisphereLight('#8fb4ff','#24402c',1.1));
const g=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.MeshLambertMaterial({color:'#2f7d3b'}));g.rotation.x=-Math.PI/2;g.receiveShadow=true;s.add(g);
B.stadiumEnv(r);
const mk=o=>{const p=new B.Player(o);s.add(p.root);return p};import {CAST} from './sim.js';
const C=CAST,a=mk(C.Y),b=mk(C.Y),c=mk(C.Y),d=mk(C.T),e=mk(C.M),f=mk(C.S),g2=mk(C.G),h2=mk(C.L);
a.set(B.newPose(),-3.2,0,.35);b.set(B.clip('run',.18),-2.0,0,.9);const kc=B.CLIPS.kick.contact;c.set(B.clip('kick',kc),-.6,0,.6);d.set(B.stance('b'),.9,0,-.3);e.set(B.clip('run2',.5),2.1,0,Math.PI+.4);f.set(B.stance('a',{crouch:1,arms:.8,wide:.25}),3.3,0,0);
g2.set(B.stance('c'),4.4,0,-.3);h2.set(B.stance('a'),5.5,0,-.3);
const cam=new THREE.PerspectiveCamera(30,W/H,.05,100);
const cu=(p,y,dx,fov)=>{cam.fov=fov;cam.updateProjectionMatrix();const h=p.world('Head',[0,.09,.05]);cam.position.set(h.x+dx,h.y+.02,h.z+1.6);cam.lookAt(h.x,h.y-.03,h.z)};
window.shot=k=>{if(k==0){cam.fov=30;cam.position.set(.8,1.5,9.2);cam.updateProjectionMatrix();cam.lookAt(.8,.9,0)}if(k==2){cam.fov=30;cam.updateProjectionMatrix();cam.position.set(.6,.5,2.6);cam.lookAt(.2,.45,0)}
 const H=[a,d,e,f,g2,h2];if(k>=10)cu(H[k-10],0,.55,k==10?15:19);r.render(s,cam)};window.shot(0);

window.hand=(k,d=.45,b='LeftHand',ox=.3,oz=.3)=>{const P=[a,d_,e,f,g2,h2,b_,c][k],h=P.world(b);cam.fov=30;cam.updateProjectionMatrix();cam.position.set(h.x+ox,h.y+.05,h.z+oz+d);cam.lookAt(h);r.render(s,cam)};const d_=d,b_=b;window.body=(k,w=3.2,ox=.8,y=1.05)=>{const P=[a,d,e,f,g2,h2,b,c][k],h=P.world('Hips');cam.fov=30;cam.updateProjectionMatrix();cam.position.set(h.x+ox,y+.1,h.z+w);cam.lookAt(h.x,y,h.z);r.render(s,cam)};