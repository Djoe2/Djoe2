"""Synthesise score + SFX and mix under the voice. usage: mix.py vo.mp3 out.wav"""
import sys,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;DUR=53.2;N=int(SR*DUR);rng=np.random.default_rng(4)
vo=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
vo=np.pad(vo,(0,max(0,N-len(vo))))[:N]
mus=np.zeros((N,2));fx=np.zeros((N,2));amb=np.zeros((N,2));T=np.arange(N)/SR
def bp(x,lo=None,hi=None,o=2):
    if lo and hi:s=butter(o,[lo,hi],'band',fs=SR,output='sos')
    elif lo:s=butter(o,lo,'high',fs=SR,output='sos')
    else:s=butter(o,hi,'low',fs=SR,output='sos')
    return sosfilt(s,x)
def add(b,t,x,g=1,pan=0):
    i=int(t*SR);
    if i<0:x=x[-i:];i=0
    x=x[:max(0,N-i)];b[i:i+len(x),0]+=x*g*np.cos((pan+1)*np.pi/4)*1.3;b[i:i+len(x),1]+=x*g*np.sin((pan+1)*np.pi/4)*1.3
tt=lambda d:np.arange(int(d*SR))/SR
nz=lambda d:rng.standard_normal(int(d*SR))
def sweep(x,f0,f1,q=.6): # time-varying bandpass via crossfaded bands
    n=12;out=np.zeros(len(x));p=np.linspace(0,1,len(x))
    for k in range(n):
        c=f0*(f1/f0)**(k/(n-1));out+=bp(x,c*(1-q*.5),min(c*(1+q),SR*.45))*np.clip(1-abs(p*(n-1)-k),0,1)
    return out
def whoosh(d=.5,f0=300,f1=2600,pk=.6):
    t=tt(d)/d;e=np.where(t<pk,(t/pk)**2.2,((1-t)/(1-pk))**1.6);return sweep(nz(d),f0,f1)*e*1.4
def boom(d=1.6,f=46,drop=70,dec=3.2):
    t=tt(d);ph=2*np.pi*np.cumsum(f+drop*np.exp(-t*22))/SR;return np.tanh(1.8*np.sin(ph)*np.exp(-t*dec))+.35*bp(nz(d),None,500)*np.exp(-t*22)
def kick():
    t=tt(.35);return 1.0*boom(.9,52,150,7)[:len(t)]+.9*bp(nz(.35),900,5200)*np.exp(-t*70)+.5*np.sin(2*np.pi*210*t)*np.exp(-t*45)
def touch():
    t=tt(.12);return (.8*np.sin(2*np.pi*(120+90*np.exp(-t*60))*t)*np.exp(-t*45)+.35*bp(nz(.12),700,3800)*np.exp(-t*90))
def step():
    t=tt(.11);return bp(nz(.11),200,2600)*np.exp(-t*50)*.5+.5*np.sin(2*np.pi*70*t)*np.exp(-t*45)
def grass(d=.7):
    t=tt(d)/d;return bp(nz(d),900,7000)*np.minimum(1,t*14)*(1-t)**1.4*.8
def tick():
    t=tt(.05);return np.sin(2*np.pi*2400*t)*np.exp(-t*120)+.4*bp(nz(.05),3000,9000)*np.exp(-t*200)
def clang():
    t=tt(1.9);x=0
    for f,a,d in((412,1,3),(688,.8,3.6),(1124,.75,4.5),(1733,.5,6),(2480,.4,8),(3390,.25,11)):x=x+a*np.sin(2*np.pi*f*t+a)*np.exp(-t*d)
    return x*.5+.9*bp(nz(1.9),1500,8000)*np.exp(-t*80)
def net(d=.55):
    t=tt(d);return bp(nz(d),1400,7500)*np.exp(-t*8)*(1-np.exp(-t*130))*(.6+.4*np.sin(2*np.pi*34*t))
def heart(g=1):
    a=boom(.5,48,26,13);b=np.zeros(int(.62*SR));b[:len(a)]+=a;o=int(.19*SR);b[o:o+len(a)]+=a[:len(b)-o]*.7;return b*g
def riser(d):
    t=tt(d)/d;return sweep(nz(d),250,6500)*t**2.6+.35*np.sin(2*np.pi*np.cumsum(110*2**(t*2))/SR)*t**2.2
def crowd(d,lo=250,hi=2400):
    x=bp(nz(d),lo,hi);m=bp(nz(d),None,3);m/=abs(m).max()+1e-9;v=0;t=tt(d)
    for k in range(14):
        f=rng.uniform(170,420);w=np.cumsum(f*(1+.03*np.sin(2*np.pi*rng.uniform(.3,1.4)*t+k)))/SR;v=v+np.sign(np.sin(2*np.pi*w))*(.5+.5*np.sin(2*np.pi*rng.uniform(.2,.7)*t+k))
    return x*(1+.5*m)+bp(v,350,1500)*.045
# ---- ambience: stadium bed; drops out in frozen shots; erupts on goal
env=np.interp(T,[0,1.6,3.3,3.5,5.7,6.9,9,15.4,16.6,18,21,25.9,28,32.2,35.4,38,39,39.8,40.4,41.4,42.35,42.45,43.3,43.55,44.6,49,52.4,53.2],[.35,.6,.6,.15,.18,.3,.13,.14,.32,.20,.16,.36,.16,.24,.13,.10,.03,.0,.16,.26,.36,.10,.12,.85,1.0,.62,.30,.35])
for c in(0,1):amb[:,c]=crowd(DUR)*env*.30
t=tt(5);gr=crowd(5,300,3800)*np.minimum(1,t*7)*np.exp(-t*.55);add(amb,43.42,gr,.50,-.3);add(amb,43.48,crowd(5,300,3800)*np.minimum(1,t*6)*np.exp(-t*.5),.50,.3)
# ---- score, D minor, 120bpm pulse
m=lambda n:440*2**((n-69)/12)
def pad(ns,d,br=900):
    t=tt(d);x=0
    for n in ns:
        for dt in(-.06,.05,.0):x=x+2*((m(n+dt)*t+rng.random())%1)-1
    e=np.minimum(1,t/.5)*np.minimum(1,(d-t)/.5);return bp(x,40,br)*e/len(ns)/2
secs=[(0,5.75,[38,50,53],900),(6.95,9.0,[38,50,57],420),(9.0,15.4,[34,46,53],480),(15.4,18,[36,48,55],900),(18,22,[38,50,53],560),(22,26,[34,46,50],700),(26,28,[36,48,52],1000),(28,32.3,[31,43,50],650),(32.3,35.6,[33,45,49],900),(35.6,39.0,[38,50,51],420),(40.45,42.4,[33,45,49],1400),(43.5,46.2,[38,50,57,62,65],3200),(46.2,48.0,[34,46,53,58,62],3000),(48.0,49.3,[36,48,55,60,64],3000),(49.3,53.2,[38,50,53],900)]
for a,b,ns,br in secs:
    x=pad(ns,b-a+.5,br)
    add(mus,a,x,.20 if br<2000 else .24,-.35);add(mus,a,pad(ns,b-a+.5,br),.20 if br<2000 else .24,.35)
def pluck(n,d=.22,br=1800):
    t=tt(d);return bp(2*((m(n)*t)%1)-1+np.sin(2*np.pi*m(n-12)*t),60,br)*np.exp(-t*16)
for a,b,ns,br in secs:
    if b-a<1.2:continue
    k=0;s=np.ceil(a/.25)*.25
    while s<b-.1:
        q=[ns[0]+12,ns[0]+12,ns[-1],ns[0]+12,ns[1]+ (12 if k%8==4 else 0),ns[0]+12,ns[-1],ns[1]][k%8];hot=(a>=15 and a<36) or a<6 or a>40
        add(mus,s,pluck(q,br=900+br),.16 if hot else .08,.45*(-1)**k)
        if hot and k%2==0 and a<48:add(mus,s,boom(.35,50,60,12),.22)
        if a>43 and a<49 and k%4==2:
            t=tt(.3);add(mus,s,bp(nz(.3),700,8000)*np.exp(-t*16),.16)
        k+=1;s+=.25
# ---- footsteps: Yamal's real foot-plants from the baked motion, through each shot's time warp (see SH in main.js)
import json,base64,os
_m=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/motion.json')))['Y']
_c=np.frombuffer(base64.b64decode(_m['c']),'u1').reshape(-1,2)
def plants(a,b,warp):
    ts=np.linspace(a,b,4000);W=np.array([warp(x-a) for x in ts]);o=[]
    for k in(0,1):
        on=np.flatnonzero((_c[1:,k]>0)&(_c[:-1,k]==0))+1
        for T0 in on/60-1.5:
            if W[0]<T0<W[-1]:o.append(float(np.interp(T0,W,ts)))
    o=[x for i,x in enumerate(sorted(o)) if i==0 or x-sorted(o)[i-1]>.06];print('steps %.1f-%.1f'%(a,b),np.round(o,2));return o
# ---- cues
cut=[1.66,3.36,5.72,6.95,9.34,11.5,15.42,16.62,18.02,21.06,25.92,28.02,29.64,32.28,33.78,35.56,38,40.48,41.46,44.28,46.2,49.24]
for c in cut:add(fx,c-.28,whoosh(.45,350,2400,.62),.16,rng.uniform(-.5,.5))
add(fx,.0,boom(),.75);add(fx,.0,whoosh(1.7,160,3200,.93),.50);add(fx,.55,boom(1.2),.45)
for s in plants(1.66,3.36,lambda t:1.75+t*.92):add(fx,s,step(),.35,rng.uniform(-.2,.2))
for s in(1.8,2.3,2.85):add(fx,s,touch(),.5)
add(fx,2.85,riser(.5),.4);add(fx,3.36,boom(2.2,38,90,2),.9);add(fx,3.55,tick(),.3)
d=1.2;t=tt(d);rw=np.sin(2*np.pi*np.cumsum(500+900*abs(np.sin(t*23))+900*t)/SR)*.25+sweep(nz(d),3500,700)*.9;add(fx,5.74,rw*(.6+.4*np.sign(np.sin(t*90))),.34);add(fx,6.93,boom(.8,55,60,7),.6)
for s in np.arange(7.05,9.2,.86):add(fx,s,heart(),.55)
add(fx,9.55,whoosh(.5,500,3000),.2);add(fx,10.05,bp(np.sin(2*np.pi*90*tt(.7))*np.exp(-tt(.7)*4),None,800),.5,.4)
for s in(11.65,13.65,21.2,23.3):add(fx,s,boom(.6,60,80,9),.45);add(fx,s,tick(),.25)
add(fx,12.3,whoosh(.9,400,3000),.34,.5);add(fx,14.2,whoosh(.9,400,3000),.34,.6)
for s in(15.45,15.95,16.3):add(fx,s,heart(),.6)
add(fx,15.9,riser(.75),.5)
add(fx,16.64,whoosh(.7,250,4200,.3),.85,-.2);add(fx,16.66,grass(.6),.5);add(fx,16.66,boom(1,50,90,5),.7)
for s in plants(16.62,18.02,lambda t:.78+(t/1.4)**1.25*1.35):add(fx,s,step(),.45,(s-17.4))
for s in(16.72,17.3,17.85):add(fx,s,touch(),.55)
for b in(17.04,27.12,34.5):add(fx,b,boom(.5,70,120,10),.75);add(fx,b,bp(nz(.15),1200,7000)*np.exp(-tt(.15)*40),.4)
g=.16
for s in plants(18.02,21.06,lambda t:1.62+t*.40):add(fx,s,step(),g+.1);g+=.06
for s in np.arange(18.3,21,.40):add(fx,s,tick(),.12)
add(fx,21.95,whoosh(.8,300,1800),.25,.6);add(fx,23.3,whoosh(.8,500,3600),.3,-.5);add(fx,24.4,whoosh(.5,700,5000),.3,-.3)
add(fx,26.05,grass(.5),.4);add(fx,26.64,boom(1,45,80,4),.6);add(fx,27.05,grass(.6),.6);add(fx,27.1,whoosh(.6,300,3500,.3),.6)
for s in plants(25.92,28.02,lambda t:3.02+t*.45 if t<.72 else 3.344+(t-.72)*.22 if t<1.25 else 3.46+(t-1.25)):add(fx,s,step(),.45)
add(fx,26.7,touch(),.6);add(fx,27.3,touch(),.6)
for i in range(4):add(fx,29.72+i*.26,boom(.3,75+i*9,60,14),.55);add(fx,29.72+i*.26,tick(),.35)
add(fx,31.44,boom(1,40,60,4),.7)
add(fx,32.5,heart(),.6);add(fx,33.2,heart(),.65);add(fx,33.0,riser(.85),.35);add(fx,33.9,touch(),.9);add(fx,33.86,grass(.35),.35);add(fx,34.5,whoosh(.7,300,3600,.35),.55)
for s in(35.7,36.5,37.3):add(fx,s,heart(),.65)
add(fx,38.03,boom(.4,70,80,10),.45);add(fx,38.64,boom(.4,90,90,10),.5)
add(fx,38.3,riser(1.56),.55);add(fx,39.02,heart(),.9);add(fx,39.5,heart(),.95)
add(fx,39.95,kick(),1.5);add(fx,39.96,boom(2.4,36,120,1.7),1.1)
add(fx,40.35,whoosh(1.1,300,2600,.55),.6,-.3);add(fx,40.8,whoosh(.5,900,4500),.4,-.5);add(fx,41.5,whoosh(.8,400,3800,.6),.65,.4)
add(fx,41.9,riser(.78),.5);add(fx,42.68,clang(),1.15);add(fx,42.68,boom(1.3,50,110,4),.9)
add(fx,43.46,net(),1.3,-.1);add(fx,43.48,boom(2,42,80,2.3),.9);add(fx,44.28,boom(2.2,38,90,2),.9)
for s in plants(44.28,46.2,lambda t:6.72+t*.85):add(fx,s,step(),.4)
add(fx,46.2,boom(1,45,80,4),.55);add(fx,46.75,boom(.7,55,80,6),.5)
for s in np.arange(49.4,52.6,1.0):add(fx,s,tick(),.5);add(fx,s+.5,tick(),.3)
add(fx,49.42,boom(1.5,42,70,3),.7);add(fx,51.76,boom(1.5,36,70,2.2),.9);add(fx,52.3,riser(.9),.35)
# ---- defender vision: power-down sweep in, low hum, air back in on the way out
VIS=[(11.52,15.42),(21.08,25.92),(29.66,32.28)]
for a,b in VIS:
    t=tt(.55);add(fx,a,np.sin(2*np.pi*np.cumsum(620*np.exp(-t*5)+55)/SR)*np.exp(-t*4),.50);add(fx,a,whoosh(.5,2600,260,.2),.35)
    t=tt(b-a);h=(np.sin(2*np.pi*55*t)+.5*np.sin(2*np.pi*82.5*t+np.sin(t*3)))*np.minimum(1,t/.4)*np.minimum(1,(b-a-t)/.25);add(fx,a,h,.10)
    add(fx,b-.30,whoosh(.35,300,4200,.8),.30)
for s in(9.7,11.8,21.26,26.02,28.5,30.6,30.7,30.8,30.9,34.05,38.15,4.62,47.7):add(fx,s,tick(),.28)
# ---- closing replay (see shot CC): strike, post, net, crowd
add(fx,49.24,whoosh(.4,500,4200,.5),.4);rp=lambda q:49.24+(q-2.75)/1.22
add(fx,rp(5.42),kick(),.9);add(fx,rp(6.24),clang(),.55);add(fx,rp(6.35),net(),.8);add(fx,rp(6.4),boom(1.2,42,80,3),.5)
# reverb send
ir=nz(1.8)*np.exp(-tt(1.8)*3.6);ir=bp(ir,250,5000);ir/=np.sqrt((ir**2).sum())
for c in(0,1):fx[:,c]+=.28*fftconvolve(fx[:,c],ir)[:N];mus[:,c]+=.25*fftconvolve(mus[:,c],ir)[:N]
lowA=np.stack([bp(amb[:,c],None,380) for c in(0,1)],1);lowM=np.stack([bp(mus[:,c],None,700) for c in(0,1)],1);w=np.zeros(N)
for a,b in VIS:w=np.maximum(w,np.interp(T,[a,a+.25,b-.12,b+.03],[0,1,1,0]))
amb=amb*(1-w[:,None])+lowA*.8*w[:,None];mus=mus*(1-w[:,None])+lowM*w[:,None]
# silence before strike for contrast
gate=np.interp(T,[39.72,39.80,39.93,39.96],[1,.03,.03,1]);amb*=gate[:,None];mus*=gate[:,None]
# duck under the voice
e=np.sqrt(np.maximum(0,bp(vo**2,None,6)));e=np.minimum(1,e/np.percentile(e,90));duck=1-.58*e
v=vo/np.percentile(abs(vo[abs(vo)>.01]),98)*.62;v=bp(v,80,None);v=np.tanh(v*1.25)/1.1
mix=v[:,None]+(mus*.95+amb*.8)*duck[:,None]+fx*.50*(1-.30*e)[:,None]
mix=np.tanh(mix*.95);mix[-240:]*=np.linspace(1,.0,240)[:,None]
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-14:TP=-1.2:LRA=9',"-ar",'48000',sys.argv[2]],input=mix.astype(np.float32).tobytes(),check=True)
def db(x):return 20*np.log10(np.sqrt((x**2).mean())+1e-9)
for a,b in((7,9.3),(21,25.8),(36,39),(44.5,49)):
    i,j=int(a*SR),int(b*SR);print('%.0f-%.0f voice %.1f  bed %.1f dB'%(a,b,db(v[i:j]),db((mix-v[:,None])[i:j].mean(1))))
