# こまかい凹凸の絵：樹脂のしぼ・みがいた金属・すべり止め・布のおり目・木
from PIL import Image, ImageFilter
import numpy as np
r=np.random.default_rng(3); n=256
def nz(s,seed): 
    q=np.random.default_rng(seed); f=np.fft.fft2(q.standard_normal((n,n))); u=np.fft.fftfreq(n)[:,None]; v=np.fft.fftfreq(n)[None]; g=np.exp(-(u*u+v*v)*(s*s)*20); a=np.fft.ifft2(f*g).real; return (a-a.mean())/a.std()
def nrm(h,k): gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; q=np.stack([-gx,gy,np.ones_like(h)],-1); q/=np.linalg.norm(q,axis=2,keepdims=True); return q*.5+.5
def sv(m,a): Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(f'tex/{m}.webp',quality=90)
def rm(m,rough,metal=1.): a=np.zeros((n,n,3)); a[...,1]=np.clip(rough,0,1); a[...,2]=metal; sv(m,a)
g=nz(1.2,1); sv('grain_n',nrm(g,.16)); rm('grain_r',.80+.07*nz(9,2)+.05*g)
b=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*np.exp(-(np.fft.fftfreq(n)[None]**2)*9000)*np.exp(-(np.fft.fftfreq(n)[:,None]**2)*8)).real; b/=b.std(); sv('brush_n',nrm(b,.10)); rm('brush_r',.72+.13*b+.10*nz(14,5))
y,x=np.mgrid[0:n,0:n]; d=np.maximum(np.abs(((x+y)%32)/16-1),np.abs(((x-y)%32)/16-1)); sv('grip_n',nrm(np.clip(1.15-d,0,.8)*3.2,.55)); rm('grip_r',.85+.1*d)
c=.5+.5*np.sin(x*2*np.pi/8)*np.where((y//4)%2,1,-1); w=np.where(((x//8+y//8)%2)==0,np.abs(np.sin(x*np.pi/8)),np.abs(np.sin(y*np.pi/8))); sv('cloth_n',nrm(w+.15*nz(1.,7)+.5*nz(10,9),.45)); sv('knit_n',nrm(np.abs(np.sin((x+4*np.abs(((y%16)/8)-1))*np.pi/16))*1.6,.6))
xx=np.linspace(0,1,512,endpoint=False); q=np.random.default_rng(12); N=512
def nn(sx,sy,seed): f=np.fft.fft2(np.random.default_rng(seed).standard_normal((N,N))); u=np.fft.fftfreq(N)[:,None]; v=np.fft.fftfreq(N)[None]; a=np.fft.ifft2(f*np.exp(-(u*u*sy*sy+v*v*sx*sx)*20)).real; return (a-a.mean())/a.std()
w=nn(6,90,1); ring=.5+.5*np.sin((np.arange(N)[None]/N*9+w*.28)*2*np.pi); fib=nn(.7,40,2); g=.62*ring**2.2+.14*fib+.10*nn(30,120,4)+.2; g=np.clip(g,0,1.1)[...,None]
a=np.array((.60,.33,.16))*(1-g)+np.array((.30,.13,.055))*g; sv('wood_c',np.clip(a,0,1)**(1/1.9)); sv('wood_n',nrm(-g[...,0]*.5+.10*fib,1.6))
