"""Packs the CC0 MakeHuman textures the reel uses. usage: build_textures.py <assetdir> <outdir>"""
import sys,numpy as np
from PIL import Image
A,O=sys.argv[1:3];Image.MAX_IMAGE_PIXELS=None
L=lambda p,s,m='RGB':Image.open(f'{A}/{p}').convert(m).resize((s,s),Image.LANCZOS)
d=L('skins/young_african_male/young_darkskinned_male_diffuse.png',2048);c=L('skins/young_caucasian_male2/young_lightskinned_male_diffuse2.png',2048);m=L('skins/middleage_caucasian_male/middleage_lightskinned_male_diffuse.png',2048)
lin=lambda i:(np.asarray(i,float)/255)**2.2
# normalise every skin to its cheek/forehead tone so the shader can set the real tone; 0.5 = mean
def norm(a):
    r=a[int(.44*2048):int(.50*2048),int(.90*2048):int(.93*2048)].reshape(-1,3);f=np.median(a[int(.40*2048):int(.64*2048),int(.80*2048):int(.94*2048)].reshape(-1,3),0);print('mean',f.round(3));return a/f
def save(a,n): Image.fromarray((np.clip(a*.35,0,1)**(1/2.2)*255).astype('u1')).save(f'{O}/{n}.webp',quality=90)
D,C,M=norm(lin(d)),norm(lin(c)),norm(lin(m));save(D,'skin_dark');save(C,'skin_light');save(M,'skin_mid')
k=.55;save(np.exp(k*np.log(D+.004)+(1-k)*np.log(C+.004)),'skin_mix')
def pack(s,n):
    N=np.asarray(L(f'clothes/{s}/{s}_normal.png',2048));ao=np.asarray(L(f'clothes/{s}/{s}_ao.png',2048,'L'));Image.fromarray(np.dstack([N[...,0],N[...,1],ao])).save(f'{O}/{n}.webp',quality=92)
pack('male_casualsuit04','suit');pack('male_casualsuit02','suitl')
for p,n,s in(('hair/short01/short01_diffuse','h1',1024),('hair/short02/short02_diffuse','h2',1024),('hair/short04/short04_diffuse','h4',1024),('eyes/materials/brown_eye','eye',1024),('eyes/materials/bluegreen_eye','eyeb',1024),('eyebrows/eyebrow001/eyebrow001','brow',512),('eyelashes/eyelashes01/eyelashes01','lash',512),('clothes/shoes06/shoes06_diffuse','shoe',1024)):
    i=L(p+'.png',s,'RGBA')
    if n=='shoe': i.paste(i.crop((560,880,620,930)),(470,950-0-0))  # plain toe: cover the maker's mark
    a=np.asarray(i)[...,3];print(n,'alpha',a.min(),a.mean().round(1));i.save(f'{O}/{n}.webp',quality=90,exact=True)
