# 模様を「明るさがそろった灰色ベース」に直す（色は頂点の色でつける）。タイルの絵からは凹凸も作る
from PIL import Image, ImageFilter
import numpy as np, os
O='dtex'; os.makedirs(O,exist_ok=True)
def norm(a,keep=.35,mean=.72):
    a=a.astype(np.float32)/255; m=a.reshape(-1,3).mean(0); g=(a/m); l=g.mean(2,keepdims=True); g=l*(1-keep)+g*keep; g=1+(g-1)*1.0; return np.clip(g*mean,0,1)
def save(n,a,q=88): Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(f'{O}/{n}.webp',quality=q)
def nrm(h,k): gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; n=np.stack([-gx,gy,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=2,keepdims=True); return n*.5+.5
T='tex/'; S={'conc':'conc','asph':'deckA','dirt':'soil','rock':'rock','steel':'steel','metalp':'checker','plain':'metal','wood':'wood','rust':'rust','grass':'hill','plaster':'paint','block':'block','sandy':'sand'}
for k,s in S.items():
    im=Image.open(f'{T}{s}_c.webp').convert('RGB').resize((512,512)); save(k+'_c',norm(np.asarray(im),{'rust':.8,'metalp':.6,'grass':.7,'wood':.8,'rock':.5}.get(k,.35)))
    for q in 'nr':
        if os.path.exists(f'{T}{s}_{q}.webp'): Image.open(f'{T}{s}_{q}.webp').convert('RGB').resize((512,512)).save(f'{O}/{k}_{q}.webp',quality=88)
A='/home/claude/duel/assets/tile_'
for k in ('stone','brick','tiles','hex','panel'):
    a=np.asarray(Image.open(f'{A}{k}.webp').convert('RGB').resize((512,512),Image.LANCZOS)); g=a.astype(np.float32).mean(2)/255; r=np.random.default_rng(len(k)); nz=np.asarray(Image.fromarray((r.random((64,64))*255).astype(np.uint8)).resize((512,512),Image.BICUBIC),np.float32)/255
    c=norm(a,.5,.74)*(.90+.2*nz[...,None]); save(k+'_c',c); h=np.asarray(Image.fromarray((g*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)),np.float32)/255; save(k+'_n',nrm(h+nz*.02,2.2 if k!='tiles' else 1.6))
for k in ('leaf','leafP','blade','grate'): Image.open(f'{T}{k}_c.webp').convert('RGBA').save(f'{O}/{k}_c.webp',quality=88)
Image.open(T+'cloth_c.webp').convert('RGB').save(f'{O}/cloth_c.webp',quality=85); Image.open(T+'cloth_n.webp').convert('RGB').save(f'{O}/cloth_n.webp',quality=85); Image.open(T+'hazard_c.webp').convert('RGB').save(f'{O}/hazard_c.webp',quality=88)
import glob; fs=sorted(glob.glob(O+'/*_c.webp')); im=Image.new('RGB',(8*150,150*((len(fs)+7)//8)))
for i,f in enumerate(fs): im.paste(Image.open(f).convert('RGB').resize((148,148)),(i%8*150,i//8*150))
im.save('/tmp/dtex.jpg'); print([os.path.basename(f) for f in fs])
