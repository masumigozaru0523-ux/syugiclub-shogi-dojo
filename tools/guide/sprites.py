import sys; sys.path.insert(0,'/tmp/ny'); from chr import *
from PIL import Image
O='/home/claude/tscheck/public/assets/guide'; os.makedirs(O,exist_ok=True)
with sync_playwright() as p:
    b,pg=boot(p,660,960); A={m:[shot(pg,m,i/12) for i in range(12)] for m in ('talk','wave','point','bow')}; b.close()
al=np.max([f[...,3] for v in A.values() for f in v],0); ys,xs=np.where(al>6); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; m=max(330-x0,x1-330); x0,x1=max(0,330-m),min(660,330+m); print(x0,x1,y0,y1)
H=560; W=round((x1-x0)*H/(y1-y0))
for k,v in A.items():
    S=np.zeros((H*2,W*6,4),np.uint8)
    for i,f in enumerate(v):
        f=f[y0:y1,x0:x1].astype('f4'); a=f[...,3:]/255; f[...,:3]*=a; f=cv2.resize(f,(W,H),interpolation=cv2.INTER_AREA); f[...,:3]/=np.maximum(f[...,3:]/255,1e-3); S[i//6*H:(i//6+1)*H,i%6*W:(i%6+1)*W]=np.clip(f,0,255)
    Image.fromarray(cv2.cvtColor(S,cv2.COLOR_BGRA2RGBA)).save(f'{O}/{k}.webp',quality=84,method=6)
    print(k,W,H,os.path.getsize(f'{O}/{k}.webp')//1024,'KB')
