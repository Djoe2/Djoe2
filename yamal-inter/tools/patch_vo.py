"""Splices corrected lines into the narration. usage: patch_vo.py vo_v1.mp3 takeA.mp3 takeB.mp3 out.mp3
Cue times are the original slots, so nothing else in the edit moves."""
import sys,subprocess,numpy as np
SR=44100
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,'f4').copy()
v,a,b=map(rd,sys.argv[1:4])
def rms(x): x=x[np.abs(x)>.02];return float(np.sqrt((x**2).mean()))
ref=rms(v)
def seg(x,t0,t1,f=.012):
    y=x[int(t0*SR):int(t1*SR)].copy();n=int(f*SR);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);return y*ref/rms(x)
def clear(t0,t1):
    i,j=int(t0*SR),int(t1*SR);n=int(.02*SR);v[i:i+n]*=np.linspace(1,0,n);v[i+n:j-n]=0;v[j-n:j]*=np.linspace(0,1,n)
def put(t,y): i=int(t*SR);v[i:i+len(y)]+=y
def fast(y,k): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-af',f'atempo={k}','-f','f32le','-'],input=y.astype('f4').tobytes(),capture_output=True,check=True).stdout,'f4').copy()
clear(27.86,35.50);clear(39.74,44.20)
put(28.00,seg(a,0,1.80));put(29.66,seg(a,1.84,3.70));put(31.40,fast(seg(a,3.70,5.00),1.08))      # Now you're Calhanoglu / White shirts / no gap
put(32.46,fast(seg(b,1.28,4.80),1.13))                                                            # So you stay on your feet... and he just moves it.
put(39.84,seg(b,4.90,5.62));put(40.50,seg(b,5.78,6.98));put(41.56,seg(b,7.06,8.36));put(42.48,seg(b,8.36,9.40));put(43.36,seg(b,9.40,10.16))
v=np.clip(v,-.99,.99)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-b:a','192k',sys.argv[4]],input=v.astype('f4').tobytes(),check=True)
