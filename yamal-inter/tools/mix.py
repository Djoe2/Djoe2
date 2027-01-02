"""Synthesise score + SFX and mix under the voice. usage: mix.py vo.mp3 out.wav"""
import sys,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;DUR=55.0;N=int(SR*DUR);rng=np.random.default_rng(4)
vo=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
import json,os
_raw=vo;vo=np.zeros(N)
for a,b,o in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/vo_cuts.json'))):
    x=_raw[int(a*SR):int(b*SR)].copy();f=int(.012*SR);x[:f]*=np.linspace(0,1,f);x[-f*2:]*=np.linspace(1,0,f*2);k=int(o*SR);vo[k:k+len(x)]+=x[:N-k]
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
# ---- ambience: stadium bed that thins out as the tension rises, dead silent before the strike, erupts on the net
HIT2=53.30;POST2=54.12;NET2=54.27;HIT=37.56;POSTT=40.71;NET=42.02
env=np.interp(T,[0,1.9,3.9,5.4,6,7,11.2,11.8,13,14.5,19,19.8,20.6,22.2,25.5,27.2,28,31,33.4,35.2,36.6,36.95,HIT,HIT+.6,40.3,POSTT,POSTT+.1,41.9,42.15,43.2,45.3,47.6,48.5,48.75,51,53.1,53.28,53.8,NET2-.03,NET2+.06,55.0],[.30,.34,.22,.20,.13,.10,.12,.34,.20,.10,.12,.30,.16,.12,.14,.26,.12,.09,.06,.05,.02,.0,.0,.10,.20,.24,.08,.10,.85,1.0,.55,.42,.10,.20,.34,.44,.16,.34,.40,1.0,1.0])
for c in(0,1):amb[:,c]=crowd(DUR)*env*.30
t=tt(5);add(amb,NET+.02,crowd(5,300,3800)*np.minimum(1,t*7)*np.exp(-t*.55),.50,-.3);add(amb,NET+.08,crowd(5,300,3800)*np.minimum(1,t*6)*np.exp(-t*.5),.50,.3)
m=lambda n:440*2**((n-69)/12)
def pad(ns,d,br=900):
    t=tt(d);x=0
    for n in ns:
        for dt in(-.06,.05,.0):x=x+2*((m(n+dt)*t+rng.random())%1)-1
    e=np.minimum(1,t/.5)*np.minimum(1,(d-t)/.5);return bp(x,40,br)*e/len(ns)/2
secs=[(0,3.9,[38,50,53],700),(3.9,5.45,[33,45,49],420),(6,11.3,[38,50,57],380),(11.3,13.05,[36,48,55],850),(13.05,19.05,[34,46,53],430),(19.05,20.65,[36,48,52],900),(20.65,25.6,[31,43,50],460),(25.6,27.95,[33,45,49],850),(27.95,33.35,[38,50,51],380),(33.35,36.6,[37,49,50],300),(39.5,40.7,[33,45,49],1100),(42.02,44.45,[38,50,57,62,65],3200),(44.45,46.9,[34,46,53,58,62],2400),(46.9,48.5,[38,50,53],800),(48.75,51.0,[38,50,57],520),(51.0,53.25,[41,53,60],1000),(54.27,55.0,[38,50,57,62,65],3200)]
for a,b,ns,br in secs:
    x=pad(ns,b-a+.5,br);add(mus,a,x,.20 if br<2000 else .24,-.35);add(mus,a,pad(ns,b-a+.5,br),.20 if br<2000 else .24,.35)
def pluck(n,d=.22,br=1800):
    t=tt(d);return bp(2*((m(n)*t)%1)-1+np.sin(2*np.pi*m(n-12)*t),60,br)*np.exp(-t*16)
for a,b,ns,br in secs:
    if b-a<1.2 or br<=300:continue
    k=0;u=np.ceil(a/.25)*.25
    while u<b-.1:
        q=[ns[0]+12,ns[0]+12,ns[-1],ns[0]+12,ns[1]+(12 if k%8==4 else 0),ns[0]+12,ns[-1],ns[1]][k%8];hot=br>=700
        add(mus,u,pluck(q,br=900+br),.15 if hot else .06,.45*(-1)**k)
        if hot and k%2==0:add(mus,u,boom(.35,50,60,12),.22)
        k+=1;u+=.25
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
def hit(t,g=.75):add(fx,t,boom(.5,70,120,10),g);add(fx,t,bp(nz(.15),1200,7000)*np.exp(-tt(.15)*40),.45*g)
def paint(t,d=.45,g=.75): # brush-streak wipe: three quick dry swipes
    for k,p in((0,-.5),(.07,.1),(.15,.5)):add(fx,t+k,whoosh(d-.05*k,900,6500,.45),g*.55,p);add(fx,t+k+.03,bp(nz(.28),2500,9000)*np.sin(np.pi*tt(.28)/.28)**2,g*.30,p)
for c in(1.95,3.95,11.3,13.05,20.65,22.15,24.75,27.95,29.3):add(fx,c-.28,whoosh(.45,350,2400,.62),.16,rng.uniform(-.5,.5))
# opens on the strike: two steps, contact at .70, the ball leaves
add(fx,0,boom(1.0),.35);add(fx,.10,step(),.55);add(fx,.34,step(),.55);add(fx,.36,grass(.2),.3);add(fx,.0,riser(.66),.28)
add(fx,.69,kick(),1.15);add(fx,.70,boom(1.6,40,110,2.6),.7);add(fx,1.02,whoosh(.9,300,2600,.45),.55,-.2)
# one, two, three, all of them
for k,q in enumerate((1.95,2.47,2.97)):add(fx,q,boom(.45,64+k*8,90,11),.8);add(fx,q,tick(),.4);add(fx,q-.16,whoosh(.25,700,4200,.7),.28,(-.4,.4,0)[k])
add(fx,3.45,boom(1.2,42,80,4),.75);add(fx,4.23,boom(.7,55,80,6),.5);add(fx,4.57,boom(1.4,36,70,3),.6)
d=.55;t=tt(d);rw=np.sin(2*np.pi*np.cumsum(500+900*abs(np.sin(t*23))+1900*t)/SR)*.25+sweep(nz(d),3500,700)*.9;add(fx,5.45,rw*(.6+.4*np.sign(np.sin(t*90))),.34);add(fx,5.99,boom(.8,55,60,7),.6)
for q in(6.1,6.95,8.9,10.6,28.05,28.85,33.5,34.35,35.45,36.15):add(fx,q,heart(),.62)
for q in(7.25,9.28,14.75,16.85):add(fx,q,boom(.6,60,80,9),.45);add(fx,q,tick(),.25)
add(fx,7.95,whoosh(.7,400,3400),.45,.5);add(fx,10.0,whoosh(.8,400,3400),.40,.5)
for q in plants(7.1,9.25,lambda t:.36+np.where(t<.75,t*.22,.165+(t-.75)*.50)):add(fx,q,step(),.4)
for q in plants(9.25,11.3,lambda t:.56+np.where(t<.8,t*.30,.24+(t-.8)*.46)):add(fx,q,step(),.4)
for q in plants(14.6,16.75,lambda t:1.80+t*.34):add(fx,q,step(),.42)
for q in plants(44.45,48.6,lambda t:2.84+2.44*t/4.15):add(fx,q,step(),.34)
for q in(8.35,10.3,15.3,16.2,17.6,45.1,46.2,47.3):add(fx,q,touch(),.38);add(fx,10.7,riser(.62),.4)
add(fx,11.32,whoosh(.7,250,4200,.3),.8,-.2);add(fx,11.34,grass(.6),.5);add(fx,11.34,boom(1,50,90,5),.6);hit(11.72)
for q in plants(11.3,13.05,lambda t:.78+(t/1.4)**1.25*1.35):add(fx,q,step(),.45)
for q in plants(13.05,14.6,lambda t:2.08+(.05+t*1.55)*.28):add(fx,q,step(),.28)
for q in np.arange(13.2,14.6,.3):add(fx,q,tick(),.12)
add(fx,15.5,whoosh(.8,300,1800),.25,.6);add(fx,16.95,whoosh(.8,500,3600),.3,-.5);add(fx,18.0,whoosh(.5,700,5000),.3,-.3)
add(fx,19.10,grass(.6),.55);add(fx,19.12,whoosh(.6,300,3500,.3),.6);hit(19.57)
for q in(19.3,19.9):add(fx,q,touch(),.55)
add(fx,22.33,boom(.6,60,80,8),.5);add(fx,22.70,whoosh(.25,1200,6000,.5),.4);add(fx,23.2,boom(.5,60,70,8),.45);add(fx,23.65,boom(.5,52,70,8),.5)
add(fx,24.9,riser(.75),.35);add(fx,25.75,touch(),.9);add(fx,25.72,grass(.35),.35);add(fx,26.65,whoosh(.7,300,3600,.35),.55);hit(27.27)
add(fx,29.38,boom(.5,70,80,9),.5);add(fx,30.1,boom(.8,48,80,5),.6)
for i in range(5):add(fx,31.43+i*.17,boom(.25,70+i*8,60,15),.45);add(fx,31.43+i*.17,tick(),.28)
add(fx,31.95,boom(1,40,60,4),.55);add(fx,33.97,boom(2.0,34,60,2.2),.85);add(fx,35.3,boom(1.2,38,40,3),.35)
# the gap lights up: a low hit, a rising shimmer, then it is cut dead for the strike
add(fx,36.22,boom(.9,46,90,5),.7);add(fx,36.22,tick(),.45);add(fx,36.20,riser(.74),.34)
for q in(7.1,11.02,14.6,16.45):add(fx,q,whoosh(.32,900,6500,.5),.42)
# the silence: only breath-level heartbeats, real turf, then everything at once
add(fx,36.76,bp(nz(.35),2500,9000)*np.sin(np.pi*tt(.35)/.35)**2,.28,.3);add(fx,37.12,step(),.45);add(fx,37.34,step(),.55);add(fx,37.36,grass(.15),.35)
add(fx,HIT-.02,kick(),1.6);add(fx,HIT,boom(2.6,36,120,1.6),1.15);add(fx,HIT,bp(nz(.5),300,9000)*np.exp(-tt(.5)*9),.55)
t=tt(2.0);add(fx,HIT+.25,np.sin(2*np.pi*3100*t)*np.exp(-t*1.6)*np.minimum(1,t*8),.035) # ringing ears
add(fx,38.55,whoosh(1.0,300,2400,.55),.45,-.3);add(fx,39.55,whoosh(.8,400,3800,.6),.6,.4);add(fx,39.95,riser(.74),.45)
add(fx,POSTT,clang(),1.2);add(fx,POSTT,boom(1.3,50,110,4),.9)
add(fx,NET-.07,net(),1.3,-.1);add(fx,NET,boom(2,42,80,2.3),.95);paint(42.2,.38,.6);add(fx,42.5,net(),.7,.3);paint(43.03,.38,.7);add(fx,43.06,boom(2,38,90,2),.8)
for q in plants(43.05,44.45,lambda t:6.72+(.1+t)*.85):add(fx,q,step(),.35)
add(fx,45.72,boom(.6,55,80,7),.45);add(fx,46.57,boom(1,45,80,4),.65);add(fx,47.38,boom(1.2,38,70,3),.6);add(fx,48.0,riser(.6),.3)
# ---- the full goal through his eyes: eyes open, his own steps and breath, real time
add(fx,48.52,boom(1.0,40,70,4),.6);add(fx,48.62,whoosh(.5,300,2600,.5),.45)
lq=0
for q in plants(48.6,54.0,lambda t:.72+t):
    if q-lq>.19:add(fx,q,step(),.62);lq=q
for i,q in enumerate(np.arange(49.1,53.0,.52)):add(fx,q,bp(nz(.24),500,2600)*np.sin(np.pi*tt(.24)/.24)**2,(.16 if i%2 else .10)+.02*i)
for q in(49.35,49.95,50.6,51.15,51.75,52.3,52.8):add(fx,q,touch(),.45)
for q in(49.98,51.38,52.98):add(fx,q,whoosh(.4,400,4200,.4),.55,rng.uniform(-.6,.6));add(fx,q,boom(.35,60,90,11),.45)
add(fx,52.55,riser(.72),.40);add(fx,53.12,step(),.6)
add(fx,HIT2-.01,kick(),1.45);add(fx,HIT2,boom(1.0,40,120,3),.9);add(fx,HIT2+.12,whoosh(.7,300,3400,.6),.45)
add(fx,POST2,clang(),.8);add(fx,NET2,net()[:int(.7*SR)],1.1);add(fx,NET2,boom(.7,42,80,3),.8)
# ---- defender vision: power-down sweep in, low hum, air back in on the way out
VIS=[(7.12,11.3),(14.62,16.75)]
for a,b in VIS:
    t=tt(.55);add(fx,a,np.sin(2*np.pi*np.cumsum(620*np.exp(-t*5)+55)/SR)*np.exp(-t*4),.50);add(fx,a,whoosh(.5,2600,260,.2),.35)
    t=tt(b-a);h=(np.sin(2*np.pi*55*t)+.5*np.sin(2*np.pi*82.5*t+np.sin(t*3)))*np.minimum(1,t/.4)*np.minimum(1,(b-a-t)/.25);add(fx,a,h,.10);add(fx,b-.30,whoosh(.35,300,4200,.8),.30)
# reverb send
ir=nz(1.8)*np.exp(-tt(1.8)*3.6);ir=bp(ir,250,5000);ir/=np.sqrt((ir**2).sum())
for c in(0,1):fx[:,c]+=.28*fftconvolve(fx[:,c],ir)[:N];mus[:,c]+=.25*fftconvolve(mus[:,c],ir)[:N]
lowA=np.stack([bp(amb[:,c],None,380) for c in(0,1)],1);lowM=np.stack([bp(mus[:,c],None,700) for c in(0,1)],1);w=np.zeros(N)
for a,b in VIS:w=np.maximum(w,np.interp(T,[a,a+.25,b-.12,b+.03],[0,1,1,0]))
amb=amb*(1-w[:,None])+lowA*.8*w[:,None];mus=mus*(1-w[:,None])+lowM*w[:,None]
# silence before strike for contrast
gate=np.interp(T,[36.5,36.9,40.2,40.6],[1,.0,.0,1]);amb*=gate[:,None];mus*=gate[:,None]
# duck under the voice
e=np.sqrt(np.maximum(0,bp(vo**2,None,6)));e=np.minimum(1,e/np.percentile(e,90));duck=1-.58*e
v=vo/np.percentile(abs(vo[abs(vo)>.01]),98)*.62;v=bp(v,80,None);v=np.tanh(v*1.25)/1.1
mix=v[:,None]+(mus*.95+amb*.8)*duck[:,None]+fx*.50*(1-.30*e)[:,None]
mix=np.tanh(mix*.95);mix[-240:]*=np.linspace(1,.0,240)[:,None]
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-14:TP=-1.2:LRA=9',"-ar",'48000',sys.argv[2]],input=mix.astype(np.float32).tobytes(),check=True)
def db(x):return 20*np.log10(np.sqrt((x**2).mean())+1e-9)
for a,b in((6,11),(13,19),(28,33),(43.5,47.8)):
    i,j=int(a*SR),int(b*SR);print('%.0f-%.0f voice %.1f  bed %.1f dB'%(a,b,db(v[i:j]),db((mix-v[:,None])[i:j].mean(1))))
