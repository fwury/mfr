# Where each brow picture has hair: writes 150 places per brow into people.json as [triangle, a, b], so that single hairs can grow there on any face.  python3 tools/brow-roots.py
import json,gzip,numpy as np
from PIL import Image
D='assets/people/';raw=open(D+'people.json').read();m=json.loads(raw);rng=np.random.default_rng(3);T={'f32':'<f4','u16':'<u2','u8':'|u1'}
for k,v in m['items'].items():
    if v['kind']!='brow': continue
    b=open(D+k+'.bin','rb').read();b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b;g=lambda n:np.frombuffer(b,T.get(v['dir'][n][2],v['dir'][n][2]),v['dir'][n][1],v['dir'][n][0])
    A=np.asarray(Image.open(D+v['map']).convert('RGBA'))[...,3]/255;H,W=A.shape;uv=g('uv').reshape(-1,2);tri=g('tri').reshape(-1,3);u=uv[tri];e,f=u[:,1]-u[:,0],u[:,2]-u[:,0];ar=abs(e[:,0]*f[:,1]-e[:,1]*f[:,0]);p=ar/ar.sum();out=[];n=0
    while len(out)<150 and n<40000:
        n+=1;t=rng.choice(len(tri),p=p);a,c=rng.random(2)
        if a+c>1: a,c=1-a,1-c
        q=u[t,0]*(1-a-c)+u[t,1]*a+u[t,2]*c;x=int(q[0]%1*W)%W;y=int((1-q[1]%1)*H)%H
        if A[y,x]>.5: out.append([int(t),round(float(a),2),round(float(c),2)])
    v['roots']=[x for r in out for x in r];print(k,len(tri),len(out),n)
json.dump(m,open(D+'people.json','w'),separators=(',',':') if '": ' not in raw[:500] else None,ensure_ascii=False)
