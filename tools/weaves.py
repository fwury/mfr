# Packs the surfaces of cloth, leather and skin into two pictures, weave_a.jpg (jersey, denim, twill) and weave_b.jpg (knit, leather, skin), one in each colour channel.
#   python3 tools/weaves.py <folder with the scans> <out folder>        needs numpy, scipy, Pillow
# The cloth and leather are scans from Poly Haven (CC0), downloaded as <name>_Displacement.jpg at 1k: cotton_jersey, denim_fabric_04, terlenka, knitted_fleece, brown_leather. Each covers about 27 cm, the leather 40 cm. The skin is made here: plates between furrows at two sizes, and pores. It covers 6 cm.
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
S,O=sys.argv[1:];N=1024
def load(k,lo=40,crop=1):
    im=Image.open(f'{S}/{k}_Displacement.jpg').convert('L').resize((N,N),Image.LANCZOS);a=np.asarray(im).astype(float)
    if crop<1: pass
    a=a-nd.gaussian_filter(a,lo,mode='wrap');s=a.std();print(k,'std',round(s,2));return np.clip(.5+a/s*.15,0,1)
rng=np.random.default_rng(5)
def voro(n,ax=1.):
    p=rng.random((n,2))*N;P=np.concatenate([p+[i*N,j*N] for i in(-1,0,1) for j in(-1,0,1)]);from scipy.spatial import cKDTree
    y,x=np.mgrid[0:N,0:N];x=x+10*nd.gaussian_filter(rng.standard_normal((N,N)),14,mode='wrap')*14;q=np.stack([y.ravel()*1.,x.ravel()],1);d,_=cKDTree(P).query(q,k=2);return (d[:,1]-d[:,0]).reshape(N,N)
# skin, 6 cm across: plates between furrows at two sizes, and pores where furrows meet
big=voro(2600);small=voro(9000);f=lambda d,w:1-np.exp(-(d/w)**1.3)
h=.55*f(big,4.5)+.30*f(small,2.8);pore=np.zeros((N,N));pt=(rng.random((1500,2))*N).astype(int);pore[pt[:,0],pt[:,1]]=rng.uniform(.5,1,1500);pore=nd.gaussian_filter(pore,3.0,mode='wrap');pore/=pore.max();h-=.9*np.clip(pore*1.3,0,1)
h=nd.gaussian_filter(h,.9,mode='wrap');h+=.10*nd.gaussian_filter(rng.standard_normal((N,N)),6,mode='wrap')*20;h-=h.mean();skin=np.clip(.5+h/h.std()*.15,0,1)
A=[load('cotton_jersey'),load('denim_fabric_04'),load('terlenka')];B=[load('knitted_fleece'),load('brown_leather',60),skin]
for n,c in(('weave_a',A),('weave_b',B)):
    im=Image.fromarray((np.stack(c,2)*255).round().astype(np.uint8));im.save(f'{O}/{n}.jpg',quality=86,subsampling=0);import os;print(n,os.path.getsize(f'{O}/{n}.jpg')//1000,'KB')
