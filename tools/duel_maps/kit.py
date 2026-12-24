"""ガチデュエルのステージ作り（作り直し版）。もとの du_map_*.py の道具（box・cylv・lump・container…）と同じ名前で、
ていねいな見た目（面取り・模様・窓わく・木箱・ドラム缶・葉・さび…）を作る。当たり判定は今の assets/<id>.json をそのまま使う"""
import sys, math, random, json, os, struct, subprocess
import numpy as np, bpy, bmesh
from mathutils import Vector, noise as mnoise
import meshlib
from meshlib import *
LITE = 'lite' in sys.argv; meshlib.LITE = LITE
lin = lambda h: tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))
rnd = random.uniform
# ---- 模様の種類：(絵, 粗さ, 金属, 両面)。色は頂点の色でつける ----
KM = dict(plain2=('plain',.55,.05,1),stucco=('plain',.95,0,0),tilesB=('panel',.16,.05,0),clear2=(None,.1,0,0),leafc=(None,.8,0,1),wet=('asph',.32,.1,0),panel=('panel',.8,0,0),stone=('stone',.92,0,0),plaster=('plaster',.9,0,0),wood=('wood',.8,0,0),plain=('plain',.55,.05,0),gloss=(None,.22,.05,0),metal=('steel',.42,.55,0),chrome=('steel',.25,.9,0),brick=('brick',.9,0,0),conc=('conc',.9,0,0),checker=('metalp',.5,.45,0),
  tiles=('tiles',.28,0,0),asph=('asph',.95,0,0),rock=('rock',.95,0,0),dirt=('dirt',1,0,0),hex=('hex',.45,.1,0),grass=('grass',1,0,0),sand=('sandy',1,0,0),block=('block',.9,0,0),rust=('rust',.8,.25,0),cloth=('cloth',.95,0,1),snow=('sandy',.85,0,0),matte=(None,.85,0,0),
  glass=(None,.06,.35,1),clear=(None,.05,0,1),neon=(None,1,0,0),leaf=('leaf',.85,0,1),leafP=('leafP',.85,0,1),blade=('blade',.95,0,1),hazard=('hazard',.7,0,0),water=(None,.05,.25,0),far=(None,1,0,0),farwin=('window',1,0,0),grate=('grate',.5,.5,1))
TILE.update(plain2=2.4,stucco=3.4,tilesB=2,wet=3.6,panel=2,stone=2.4,plaster=3.2,wood=1.6,plain=2.4,metal=2,chrome=2,brick=2,conc=3.4,checker=1.5,tiles=2,asph=3.6,rock=3,dirt=3.4,hex=2.4,grass=4,sand=4,block=2,rust=2,cloth=.8,snow=5,hazard=.8,farwin=8,grate=.8)
BASE = {'floor':'panel','wall':'plaster','trim':'plain','metal':'metal','dark':'plain','white':'plain','roof':'plain','teamA':'plaster','teamB':'plaster','metalp':'checker','leaf':'leaf','hedge':'leaf','glass':'glass','gold':'chrome','water':'water','trunk':'wood','bark':'wood','plank':'wood','log':'wood',
  'tank':'plain','car':'gloss','car_red':'plain','car_blue':'plain','car_green':'plain','cont_orange':'plain','tire':'matte','tent':'cloth','sofa':'cloth','seat':'gloss','bed':'cloth','solar':'glass','snow':'snow','sand':'sand','rust':'rust','train':'gloss','train_line':'gloss','gravel':'rock','desk':'wood','shelf':'plain','tatami':'cloth','pot':'plaster'}
class Cfg: pass
CF = Cfg(); CF.remap={}; CF.skipraw=set(); CF.hook=None; CF.rawhook=None; CF.big=None; CF.base=None; CF.snow=False; CF.extra=None; CF.sky=.55; CF.sun=1.; CF.lamp=.06; CF.neon=1.; CF.sub=.8; CF.grime=1.; CF.ground=None; CF.hemi=1.; CF.nodress=set(); CF.col=None
def kind(n):
    q=n.rstrip('0123456789'); 
    for k in (n,q):
        if k in CF.remap: return CF.remap[k]
    if q.startswith('neon'): return 'neon'
    if q.startswith('bg'): return 'far'
    return BASE.get(q, q if q in KM else 'plain')
# ---- 材質（もとの道具と同じ呼び方） ----
MATS={}; HEX={}
def M(name,hexc,emit=0.,rough=.8):
    if name not in MATS: m=bpy.data.materials.new(name); MATS[name]=m; HEX[m.name]=(CF.col or {}).get(name,hexc),emit
    return MATS[name]
def tint(n,k=None):
    k=k or kind(n); h=lin(HEX[n][0] if n in HEX else n)
    if k in ('leaf','leafP','blade'): return (h[0]/.10,h[1]/.22,h[2]/.06) if k!='leafP' else (1,1,1)
    if KM[k][0] and k not in('hazard','farwin','grate'): return tuple(v/.47 for v in h)
    return h
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; B=lambda x,y,z:(x,-z,y)
objs_arena,objs_neon,objs_bg,COL=[],[],[],[]; HALF=[22,15]; ITEMS=[]; LMP=[]
FLOOR=M('floor','4a4a52'); STONE=M('stone','8a8680'); WALL=M('wall','b8a898'); WALL2=M('trim','6a5a64'); WOOD=M('wood','8a5a34'); METAL=M('metal','8a9098'); DARK=M('dark','26232a'); WHITE=M('white','e8e4dc'); ROOF=M('roof','3a3036'); TA=M('teamA','d84a5a'); TB=M('teamB','3a8ae0')
NP=M('neonP','ff3aa8',8); NC=M('neonC','3ae8ff',8); NY=M('neonY','ffd23a',7); NR=M('neonR','ff3a3a',7); NW=M('neonW','fff1d8',6); WIN=M('neonWin','b08a52',2.5); NOR=TB
for _n in list(MATS): del MATS[_n]     # 台本ごとに色を決め直せるように（同じ名前なら同じ材質）
def _reuse(name,hexc,emit=0.,rough=.8):
    old=bpy.data.materials.get(name)
    if name not in MATS:
        if old: MATS[name]=old; HEX[name]=((CF.col or {}).get(name,hexc),emit)
        else: m=bpy.data.materials.new(name); MATS[name]=m; HEX[m.name]=((CF.col or {}).get(name,hexc),emit)
    return MATS[name]
M=_reuse
BGT=M('bg_tower','4a5072'); BGT2=M('bg_tower2','5a4a78'); BGA=M('bg_accent','ff5ab0')
for _n in list(MATS): del MATS[_n]
lname=lambda l:'n' if l is objs_neon else 'b' if l is objs_bg else 'a'
def box(x0,y0,z0,x1,y1,z1,m,col=True,lst=None,mirror=True,tag=None):
    for s in ((1,-1) if mirror else (1,)):
        a=(x0,x1,z0,z1) if s==1 else (-x1,-x0,-z1,-z0)
        ITEMS.append(dict(k='box',a=(min(a[0],a[1]),min(y0,y1),min(a[2],a[3])),b=(max(a[0],a[1]),max(y0,y1),max(a[2],a[3])),m=m.name,col=col,l=lname(lst),s=s,tag=tag))
    return []
def stairs(x0,z0,z1,n,rise,run,dirx,m):
    for k in range(n): xa=x0+dirx*k*run; xb=xa+dirx*run; box(min(xa,xb),0,z0,max(xa,xb),rise*(k+1),z1,m,tag='step')
def cylv(x,z,r,y0,y1,m,col=True,lst=None,mirror=True,seg=16,cr=None,r2=None):
    for s in ((1,-1) if mirror else (1,)): ITEMS.append(dict(k='cylv',p=(x*s,z*s),r=r,r2=r if r2 is None else r2,y=(y0,y1),m=m.name,col=col,l=lname(lst),seg=seg,s=s))
def cylh(a0,a1,c,y,r,m,axis='x',lst=None,mirror=True,seg=12,col=False):
    for s in ((1,-1) if mirror else (1,)): ITEMS.append(dict(k='cylh',a=(min(a0*s,a1*s),max(a0*s,a1*s)),c=c*s,y=(y,),r=r,m=m.name,ax=axis,l=lname(lst),seg=seg,s=s))
def lump(x,y,z,r,m,sx=1,sy=.6,sz=1,lst=None,mirror=True,seed=0,sub=2,rough=.18):
    for s in ((1,-1) if mirror else (1,)): ITEMS.append(dict(k='lump',p=(x*s,y,z*s),r=r,q=(sx,sy,sz),m=m.name,l=lname(lst),seed=seed,s=s))
def prism(x0,x1,z0,z1,y0,y1,m,axis='x',lst=None,mirror=True,over=0.):
    for s in ((1,-1) if mirror else (1,)):
        a=(x0-over,x1+over,z0-over,z1+over); a=a if s==1 else (-a[1],-a[0],-a[3],-a[2]); ITEMS.append(dict(k='roof',a=(a[0],y0,a[2]),b=(a[1],y1,a[3]),ax=axis,m=m.name,l=lname(lst),s=s))
def rail(x0,z0,x1,z1,y,m,h=1.,post=1.6,mirror=True):
    for s in ((1,-1) if mirror else (1,)): ITEMS.append(dict(k='rail',p=(x0*s,z0*s,x1*s,z1*s),y=y,h=h,post=post,m=m.name,l='a',s=s))
def container(x0,z0,along,m,y=0,open_end=False,rib=None,mirror=True):
    L,Wd=6.06,2.44; x1,z1=(x0+Wd,z0+L) if along=='z' else (x0+L,z0+Wd)
    for s in ((1,-1) if mirror else (1,)):
        a=(x0,x1,z0,z1) if s==1 else (-x1,-x0,-z1,-z0); ITEMS.append(dict(k='cont',a=(a[0],y,a[2]),b=(a[1],y+2.6,a[3]),ax=along,m=m.name,open=open_end,l='a',s=s))
    return x1,z1
_sc=open('/home/claude/du_alley.py').read(); exec(_sc[_sc.index('def text('):_sc.index('# ================= 地面と外まわり')])
_mk=open('/home/claude/du_mapkit.py').read(); exec(_mk[_mk.index('def outer_walls'):_mk.index('def rail(')]); exec(_mk[_mk.index('def lights_rect'):_mk.index('def cylh(')])
def text(s,size,x,y,z,ry,m,lst,depth=.03,mirror=True):
    for g in ((1,-1) if mirror else (1,)): ITEMS.append(dict(k='text',t=s,size=size,p=(x*g,y,z*g),yaw=ry+(math.pi if g<0 else 0),m=m.name,l=lname(lst),s=g))
def jit(c,j=.06): k=1+rnd(-j,j); return tuple(max(0,v*k*(1+rnd(-j,j)*.4)) for v in c)
mul=lambda c,k: tuple(v*k for v in c)
C=lambda h: lin(h)               # なにも模様がない材質の色
T=lambda h: mul(lin(h),1/.47)    # 模様つきの材質の色

_PH=np.random.default_rng(7).random((512,))
class mnoise:
    @staticmethod
    def noise(v):
        x,y,z=v; X,Y,Z=math.floor(x),math.floor(y),math.floor(z); f=lambda t:t*t*(3-2*t); u,w,q=f(x-X),f(y-Y),f(z-Z); h=lambda i,j,k:_PH[(i*73+j*179+k*283)%512]*2-1; L=lambda a,b,t:a+(b-a)*t
        return L(L(L(h(X,Y,Z),h(X+1,Y,Z),u),L(h(X,Y+1,Z),h(X+1,Y+1,Z),u),w),L(L(h(X,Y,Z+1),h(X+1,Y,Z+1),u),L(h(X,Y+1,Z+1),h(X+1,Y+1,Z+1),u),w),q)
# ================= 部品 =================
OCC=None
def hidden(a,b,me=None):
    """箱の6面のうち、ほかの箱の中にうまっている面を返す（描かない）"""
    out=''; e=.012
    for ax,(lo,hi) in enumerate((('x','X'),('y','Y'),('z','Z'))):
        for sg,nm in ((0,lo),(1,hi)):
            u,v=[q for q in range(3) if q!=ax]; pl=(b[ax]+e) if sg else (a[ax]-e)
            m=(OCC[:,ax]<=pl)&(OCC[:,ax+3]>=pl)&(OCC[:,u]<=a[u]+.03)&(OCC[:,u+3]>=b[u]-.03)&(OCC[:,v]<=a[v]+.03)&(OCC[:,v+3]>=b[v]-.03)
            if m.any(): out+=nm
    if a[1]<=.02 and 'y' not in out: out+='y'
    return out
def bx(k,a,b,col,bev=.02,sub=None,skip=None,**kw): rbox(k,a[0],b[0],a[1],b[1],a[2],b[2],bev=bev,col=col,sub=sub,skip=hidden(a,b) if skip is None else skip,**kw)
def crate(a,b,c,v=None):
    W,H,Dp=[b[i]-a[i] for i in range(3)]; v=random.randrange(99) if v is None else v; e=min(.13,W*.14,H*.16)
    with at((a[0]+b[0])/2,a[1],(a[2]+b[2])/2):
        X,Z=W/2,Dp/2; rbox('wood',-X+.03,X-.03,.02,H-.03,-Z+.03,Z-.03,bev=.004,col=mul(c,.55),skip='y')
        for sgn,yaw,L,q in ((1,0,X,Z),(1,math.pi,X,Z),(1,math.pi/2,Z,X),(1,-math.pi/2,Z,X)):
            with at(yaw=yaw):
                n=max(3,int(H/.2)); 
                for i in range(n): y=.02+i*(H-.05)/n; rbox('wood',-L+.05,L-.05,y+.006,y+(H-.05)/n-.006,q-.05,q-.022,bev=.004,col=jit(c,.12),skip='zxXyY')
                for y in (0,H-e): rbox('wood',-L,L,y,y+e,q-.03,q+.004,bev=.012,col=jit(mul(c,.92),.06))
                for x in (-L,L-e): rbox('wood',x,x+e,e,H-e,q-.03,q+.002,bev=.012,col=jit(mul(c,.92),.06))
                if v%3!=2 and not LITE:
                    ln=math.hypot(2*L-2*e,H-2*e); an=math.atan2(H-2*e,2*L-2*e)*(1 if v%2 else -1)
                    with at(0,H/2,q-.012,rz=an): rbox('wood',-ln/2+.03,ln/2-.03,-e*.42,e*.42,-.012,.012,bev=.008,col=jit(mul(c,.88),.06))
        n=max(3,int(W/.24))
        for i in range(n): rbox('wood',-X+i*W/n+.006,-X+(i+1)*W/n-.006,H-.035,H,-Z,Z,bev=.008,col=jit(c,.10),skip='y')
def drum(x,z,r,y0,y1,c):
    H=y1-y0
    with at(x,y0,z,rnd(0,6)):
        lathe('plain',[(0,0),(r*.96,0),(r,.02),(r,.05),(r*.95,.07),(r*.95,H*.32),(r*1.0,H*.34),(r*.95,H*.37),(r*.95,H*.64),(r*1.0,H*.66),(r*.95,H*.69),(r*.95,H-.06),(r,H-.04),(r,H),(r*.93,H),(r*.93,H-.03),(0,H-.03)],18,jit(c,.08))
        cyl('metal',.035,H-.03,H+.005,7,.005,T('7a7e84'),cx=r*.6,cz=0); cyl('metal',.022,H-.03,H+.0,6,.005,T('7a7e84'),cx=-r*.55,cz=r*.2)
def corrug(k,ln,H,y0,off,c,st=.28,dep=.05):
    """波板（+z を向いた面）"""
    n=max(2,int(ln/st)); st=ln/n; p=[]
    for i in range(n): a=-ln/2+i*st; p+=[(a,0),(a+st*.32,0),(a+st*.5,-dep),(a+st*.82,-dep)]
    p.append((ln/2,0)); P=[];N=[];U=[];I=[]; ys=seg(y0,y0+H,1.1 if LITE else .85); s=TILE.get(k,2)
    for (ax,az),(bx_,bz) in zip(p[:-1],p[1:]):
        nx,nz=-(bz-az),(bx_-ax); q=math.hypot(nx,nz); g=len(P)
        for y in ys:
            for (px,pz) in ((ax,az),(bx_,bz)): P.append((px,y,off+pz));N.append((nx/q,0,nz/q));U.append((px/s,-y/s))
        for j in range(len(ys)-1): A=g+j*2; I+=[A,A+1,A+3,A,A+3,A+2]
    add(k,P,N,U,I,c)
def cont(it,lab=None):
    a,b=it['a'],it['b']; c=T(HEX[it['m']][0]); dk=mul(c,.62); W,H,Dp=[b[i]-a[i] for i in range(3)]; al=it['ax']; op=it.get('open'); s=it['s']
    L,Wd=(Dp,W) if al=='z' else (W,Dp)
    # ここでは長い向きを x、扉は +x
    yaw=(0 if s>0 else math.pi) if al=='x' else (-math.pi/2 if s>0 else math.pi/2)
    with at((a[0]+b[0])/2,a[1],(a[2]+b[2])/2,yaw):
        X,Z=L/2,Wd/2; e=.10
        for yw,ln,q in ((0,L-.2,Z-.012),(math.pi,L-.2,Z-.012),(-math.pi/2,Wd-.2,X-.012)):
            with at(yaw=yw): corrug('plain',ln,H-.28,.14,q,c)
            if op:
                with at(yaw=yw): rbox('plain',-ln/2,ln/2,.12,H-.1,q-.075,q-.06,bev=.001,col=mul(c,.8),skip='xXyYZ',sub=.9)
        rbox('plain',-X+.05,X-.05,H-.07,H-.012,-Z+.05,Z-.05,bev=.002,col=mul(c,.92),sub=.9,skip='xXzZ'+('' if op else 'y'))
        for i in range(int(L/.45)): x=-X+.25+i*(L-.5)/max(1,int(L/.45)-1); rbox('plain',x-.12,x+.12,H-.02,H+.002,-Z+.12,Z-.12,bev=.006,col=jit(c,.04),skip='y')
        if op: rbox('wood',-X+.05,X,.05,.15,-Z+.05,Z-.05,bev=.004,col=T('6a5038'),sub=.8,skip='y')
        for sx in (-1,1):
            for sz in (-1,1):
                rbox('plain',min(sx*X,sx*(X-e)),max(sx*X,sx*(X-e)),0,H,min(sz*Z,sz*(Z-e)),max(sz*Z,sz*(Z-e)),bev=.018,col=dk,skip='yY')
                for y in (0,H-.13): cb('metal',sx*(X-.075),y+.065,sz*(Z-.075),.17,.13,.17,bev=.018,col=T('55565a'))
        for sz in (-1,1):
            for y0,y1 in ((.0,.15),(H-.13,H-.005)): rbox('plain',-X+.1,X-.1,y0,y1,min(sz*Z,sz*(Z-e)),max(sz*Z,sz*(Z-e)),bev=.015,col=dk,sub=1.2,skip='xX')
        for sx in (-1,1):
            for y0,y1 in ((.0,.15),(H-.13,H-.005)): rbox('plain',min(sx*X,sx*(X-e)),max(sx*X,sx*(X-e)),y0,y1,-Z+.1,Z-.1,bev=.015,col=dk,skip='zZ')
        for q in (-1,1):       # とびら
            if not op:
                rbox('plain',X-.08,X-.015,.13,H-.12,min(q*.012,q*(Z-.1)),max(q*.012,q*(Z-.1)),bev=.012,col=c,sub=1,skip='x')
                for k_ in range(4): rbox('plain',X-.03,X-.004,.3+k_*.56,.62+k_*.56,min(q*.12,q*(Z-.2)),max(q*.12,q*(Z-.2)),bev=.012,col=mul(c,.94),skip='x')
                for z in (.28,.78):
                    tube('chrome',[(X+.012,.08,q*z),(X+.012,H-.08,q*z)],.021,6,col=T('b4b8bc'))
                    for y in (.3,H/2,H-.3): cb('metal',X+.004,y,q*z,.04,.07,.11,bev=.008,col=T('70747a'))
                    rbox('chrome',X+.03,X+.045,1.02,1.06,min(q*z,q*(z+.22)),max(q*z,q*(z+.22)),bev=.004,col=T('c4c8cc'))
            else:
                rbox('plain',X+.0,X+Wd/2,.1,H-.1,min(q*(Z-.05),q*(Z+.02)),max(q*(Z-.05),q*(Z+.02)),bev=.012,col=c,sub=.9)
                for z in (.3,.85): tube('chrome',[(X+z,.12,q*(Z+.04)),(X+z,H-.12,q*(Z+.04))],.021,6,col=T('b4b8bc'))
        # 番号の白いしるし
        for q in (-1,1):
            for i in range(3): rbox('plain',-X+.5+i*.34,-X+.76+i*.34,H-.62,H-.42,q*(Z+.0)-.004,q*(Z+.0)+.004,bev=0,col=T('e8e6e0'),skip='yYxX'+('z' if q>0 else 'Z'))
def window(a,b,lit=None,frame='d8d4cc',glass='141c26',bars=None):
    """壁にはりついた窓。うすい向きを見て、わく・さん・台・ガラスを作る"""
    ax=0 if b[0]-a[0]<b[2]-a[2] else 2; w=(b[2]-a[2]) if ax==0 else (b[0]-a[0]); h=b[1]-a[1]; c=[(a[i]+b[i])/2 for i in range(3)]
    e=.018; pr=None
    for yaw,d in (((math.pi/2,(1,0)),(-math.pi/2,(-1,0))) if ax==0 else ((0,(0,1)),(math.pi,(0,-1)))):
        t=(b[ax]-a[ax])/2; p=(c[0]+d[0]*(t+.02),c[1],c[2]+d[1]*(t+.02))
        if ((OCC[:,0]<p[0])&(OCC[:,3]>p[0])&(OCC[:,1]<p[1])&(OCC[:,4]>p[1])&(OCC[:,2]<p[2])&(OCC[:,5]>p[2])).any(): continue
        with at(p[0]-d[0]*.02,a[1],p[2]-d[1]*.02,yaw):
            if lit: rbox('neon',-w/2,w/2,0,h,-.02,.0,bev=0,col=lit,skip='xXyYz')
            else: rbox('glass',-w/2,w/2,0,h,-.02,.0,bev=0,col=C(glass),skip='xXyYz')
            f=T(frame); t_=min(.075,w*.09,h*.09)
            for x in (-w/2-.02,w/2-t_+.02): rbox('plain',x,x+t_,-.02,h+.02,-.03,.05,bev=.01,col=f,skip='z')
            for y in (-.02,h-t_+.02): rbox('plain',-w/2+t_-.02,w/2-t_+.02,y,y+t_,-.03,.05,bev=.01,col=f,skip='zxX')
            nb=bars if bars is not None else max(0,int(round(w/1.1))-1)
            for i in range(nb): x=-w/2+(i+1)*w/(nb+1); rbox('plain',x-.022,x+.022,0,h,-.01,.032,bev=.006,col=f,skip='zyY')
            if h>1.2: rbox('plain',-w/2,w/2,h*.62-.02,h*.62+.02,-.01,.03,bev=.006,col=f,skip='zxX')
            if a[1]>.5: rbox('conc',-w/2-.08,w/2+.08,-.1,-.02,-.02,.12,bev=.014,col=T('b8b2a8'),skip='z')
def vending(a,b,c,face=None):
    W,H,Dp=[b[i]-a[i] for i in range(3)]; cx,cz=(a[0]+b[0])/2,(a[2]+b[2])/2
    yaw=face if face is not None else (0 if cz<0 else math.pi)
    if abs(math.sin(yaw))>.5: W,Dp=Dp,W
    with at(cx,a[1],cz,yaw):
        X,Z=W/2,Dp/2; rbox('plain',-X,X,.06,H,-Z,Z-.05,bev=.03,col=c,sub=.7); rbox('plain',-X+.04,X-.04,0,.07,-Z+.04,Z-.08,bev=.005,col=T('26262a')); rbox('plain',-X+.015,X-.015,.08,H-.02,Z-.05,Z,bev=.02,col=mul(c,.9))
        rbox('neon',-X+.07,X-.07,H*.46,H-.12,Z-.004,Z+.004,bev=0,col=(1.05,1.12,1.2),skip='xXyYz')
        cols=[C(h) for h in ('e03a3a','f2b01e','2f7de0','35a45a','f4f1ea','8a4ae0','ff7a2a')]
        for r in range(3):
            y=H*.49+r*(H*.42)/3; rbox('plain',-X+.07,X-.07,y-.03,y-.005,Z,Z+.03,bev=0,col=T('d0d2d6'),skip='z')
            n=6
            for i in range(n):
                x=-X+.13+i*(W-.26)/(n-1); lathe('gloss',[(.026,y),(.028,y+.01),(.028,y+.13),(.018,y+.15),(0,y+.15)],7,random.choice(cols),cx=x,cz=Z+.018); rbox('neon',x-.02,x+.02,y-.026,y-.012,Z+.03,Z+.033,bev=0,col=(.9,.25,.2),skip='xXyYz')
        rbox('plain',-X+.07,X-.07,.18,.42,Z-.002,Z+.012,bev=.004,col=T('1c1e22'),skip='z'); rbox('plain',-X+.1,X-.1,.42,.45,Z,Z+.04,bev=.006,col=T('b8bcc0'))
        rbox('metal',X-.2,X-.09,H*.33,H*.41,Z,Z+.02,bev=.004,col=T('9aa0a6')); rbox('neon',X-.33,X-.24,H*.35,H*.385,Z,Z+.006,bev=0,col=(.3,1.2,.7),skip='xXyYz')
def aircon(cx,cy,cz,w,h,d,yaw,c='dcdad4'):
    with at(cx,cy,cz,yaw):
        rbox('plain',-w/2,w/2,0,h,-d/2,d/2,bev=.02,col=T(c)); r=min(h,w)*.36
        with at(-w*.14,h/2,d/2+.004): 
            torus('plain',r,.02,18,6,col=T('6a6c70')); lathe_disc(r,T('1a1b1f'))
            for i in range(4): rbox('plain',-r,r,-r*.8+i*r*.53-.006,-r*.8+i*r*.53+.006,.0,.012,bev=0,col=T('8a8c90'),skip='z')
        for i in range(5): rbox('plain',w*.30,w*.44,.12*h+i*h*.14,.18*h+i*h*.14,d/2,d/2+.012,bev=0,col=T('a8a8a4'),skip='z')
def lathe_disc(r,c,k='plain'):
    n=14; add(k,[(0,0,0)]+[(r*math.cos(6.2832*i/n),r*math.sin(6.2832*i/n),0) for i in range(n)],[(0,0,1)]*(n+1),[(0,0)]*(n+1),sum([[0,i+1,(i+1)%n+1] for i in range(n)],[]),c)
def leafball(cx,cy,cz,r,n,col,m='leaf',sq=.8,sz=1):
    for i in range(n):
        y=1-2*(i+.5)/n; a=i*2.39996+rnd(0,.6); q=math.sqrt(1-y*y); nn=np.array((math.cos(a)*q,y,math.sin(a)*q)); p=np.array((cx,cy,cz))+nn*r*np.array((1,sq,sz))*rnd(.55,.92); t=np.cross(nn,(0,1,.13)); t/=np.linalg.norm(t)+1e-9; b=np.cross(nn,t); th=rnd(0,6.3); t,b=t*math.cos(th)+b*math.sin(th),b*math.cos(th)-t*math.sin(th); s=min(r*rnd(.55,.85),.95); nn2=nn+np.array((0,.35,0)); c=jit(tuple(v*(.62+.48*(y*.5+.5)) for v in col),.12)
        tl=nn*.22*s*rnd(-1,1); add(m,[p-t*s-b*s-tl,p+t*s-b*s+tl,p+t*s+b*s-tl,p-t*s+b*s+tl],[nn2]*4,[(0,1),(1,1),(1,0),(0,0)],[0,1,2,0,2,3],c)
def trunk(x,z,r,y0,y1,c,k='wood',bend=.12):
    H=y1-y0; n=7; px,pz=rnd(-bend,bend),rnd(-bend,bend); P=[(x+px*math.sin(i/n*3.1),y0+H*i/n,z+pz*math.sin(i/n*3.1)) for i in range(n+1)]
    prof=[(r*(1.55 if i==0 else 1.12 if i==1 else 1-.35*i/n)) for i in range(n+1)]; m=9; V=[];N=[];U=[]
    for i,p in enumerate(P):
        for j in range(m+1): t=6.2832*j/m; w=prof[i]*(1+.13*math.sin(t*3+i*.7)); V.append((p[0]+w*math.cos(t),p[1],p[2]+w*math.sin(t)));N.append((math.cos(t),.1,math.sin(t)));U.append((j/m*1.2,-p[1]/1.6))
    grid(k,V,N,U,m,n,c)
def boulder(cx,cy,cz,r,q,c,k='rock',seed=0,rough=.3,flat=True,cut=True):
    n,v=(6,4) if r<.2 else (10,6) if k=='far' and r<5 else (9,6) if r<.45 else (12,8) if LITE else (18,12); P=[]
    for j in range(v+1):
        for i in range(n+1):
            a,b=6.28319*(i%n)/n,math.pi*j/v; d=Vector((math.sin(b)*math.cos(a),math.cos(b),math.sin(b)*math.sin(a))); f=1+rough*mnoise.noise(d*1.6+Vector((seed*3.1,seed*1.7,seed)))+rough*.45*mnoise.noise(d*4+Vector((seed,5,2)))
            p=[cx+d.x*r*q[0]*f,cy+d.y*r*q[1]*f,cz+d.z*r*q[2]*f]
            if cut: p[1]=max(p[1],-.05)
            P.append(p)
    P=np.array(P); I=[]
    for j in range(v):
        for i in range(n): a=j*(n+1)+i; I+=[[a,a+1,a+n+2],[a,a+n+2,a+n+1]]
    I=np.array(I); N=np.zeros_like(P); f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); o=P[I].mean(1)-np.array((cx,cy,cz)); f*=np.sign((f*o).sum(1))[:,None]
    for t in range(3): np.add.at(N,I[:,t],f)
    G_={}      # つぎ目と極の法線をそろえる
    for i,p in enumerate(np.round(P,4)): G_.setdefault(tuple(p),[]).append(i)
    for ix in G_.values(): N[ix]=N[ix].sum(0)
    s=TILE.get(k,3); U=[(6.28319*i/n*r/s*1.0,j/v*math.pi*r*.8/s) for j in range(v+1) for i in range(n+1)]
    if q[1]<.55: U=[(p[0]/s,p[2]/s) for p in P]
    add(k,P,N+1e-9,U,I.reshape(-1),c)
def railing(it):
    x0,z0,x1,z1=it['p']; y,h=it['y'],it['h']; k=kind(it['m']); c=tint(it['m']); L=math.hypot(x1-x0,z1-z0); yaw=-math.atan2(z1-z0,x1-x0); wood=k=='wood'
    with at(x0,y,z0,yaw):
        r=.045 if wood else .03
        if wood:
            rbox('wood',0,L,h-.09,h,-.055,.055,bev=.015,col=c,sub=1.2); rbox('wood',0,L,h*.42,h*.5,-.03,.03,bev=.01,col=c)
        else:
            tube(k,[(0,h-.03,0),(L,h-.03,0)],.034,8,col=c)
            for yy in (.36,.66): tube(k,[(0,h*yy,0),(L,h*yy,0)],.016,5,col=c)
            rbox(k,0,L,.0,.09,-.012,.012,bev=0,col=mul(c,.8),skip='xX')
        n=max(1,int(round(L/it['post'])))
        for i in range(n+1):
            x=min(max(i*L/n,.04),L-.04)
            if wood: rbox('wood',x-.05,x+.05,0,h-.05,-.05,.05,bev=.012,col=jit(c,.06),skip='y')
            else: tube(k,[(x,0,0),(x,h-.03,0)],.026,6,col=c); rbox(k,x-.07,x+.07,0,.014,-.06,.06,bev=0,col=c,skip='y')
def roof(it):
    """切り妻屋根：瓦のすじ・棟・破風"""
    a,b=it['a'],it['b']; c=tint(it['m'],'plain'); al=it['ax']; L,W=((b[0]-a[0]),(b[2]-a[2])) if al=='x' else ((b[2]-a[2]),(b[0]-a[0])); H=b[1]-a[1]
    with at((a[0]+b[0])/2,a[1],(a[2]+b[2])/2,0 if al=='x' else math.pi/2):
        sl=math.hypot(W/2,H); an=math.atan2(H,W/2)
        prism_solid('plaster',[(-W/2+.3,0),(W/2-.3,0),(0,H-.12)],-L/2+.35,L/2-.35,T('d8d0c0') if H>.6 else c)
        for s in (0,math.pi):
            with at(0,H,0,s):
                with at(rx=an):
                    rbox('plain',-L/2,L/2,-.09,-.01,0,sl,bev=.012,col=mul(c,.8),sub=1.2,skip='z')
                    n=max(3,int(sl/.34))
                    for i in range(n): z=i*sl/n; rbox('plain',-L/2-.01,L/2+.01,-.02,.035,z,z+sl/n+.02,bev=.015,col=jit(c,.10),sub=None if LITE else 1.0,skip='yz')
                    if not LITE:
                        for i in range(int(L/.42)+1): x=-L/2+i*L/int(L/.42); tube('plain',[(x,.03,.05),(x,.03,sl+.01)],.032,5,col=mul(c,.9),caps=False)
                    for x in (-L/2-.03,L/2-.03): rbox('plain',x,x+.06,-.16,.05,0,sl+.02,bev=.01,col=T('e6e0d2'),skip='z')
        tube('plain',[(-L/2-.03,H+.05,0),(L/2+.03,H+.05,0)],.10,8,col=mul(c,.75)); [cyl('plain',.13,-.03,.03,9,.01,mul(c,.7)) for _ in ()]
def prism_solid(m,poly,x0,x1,c):
    with at(yaw=math.pi/2): meshlib.prism(m,poly,x0,x1,col=c,sub=1.0)
def tread(a,b,c,k):
    """階段の1段：体＋少し出っぱった踏み板＋ふちの金具"""
    sk=hidden(a,b); w=(b[0]-a[0])<(b[2]-a[2]); bx(k,a,(b[0],b[1]-.045,b[2]),c,bev=0,sub=1.1,skip=sk+'Y'); o=.018
    aa=(a[0]-(o if w else 0),b[1]-.05,a[2]-(0 if w else o)); bb=(b[0]+(o if w else 0),b[1],b[2]+(0 if w else o)); rbox(k,aa[0],bb[0],aa[1],bb[1],aa[2],bb[2],bev=.012,col=mul(c,1.12),sub=1.1)
    for q in (0,1):
        if w: x=b[0]-.05 if q else a[0]; nm='X' if q else 'x'
        else: x=b[2]-.05 if q else a[2]; nm='Z' if q else 'z'
        if nm in sk: continue
        if w: rbox('metal',x,x+.05,b[1]-.003,b[1]+.006,a[2]+.08,b[2]-.08,bev=0,col=T('d8b23a'),skip='y')
        else: rbox('metal',a[0]+.08,b[0]-.08,b[1]-.003,b[1]+.006,x,x+.05,bev=0,col=T('d8b23a'),skip='y')
def machine(a,b,c,k,greeble=True):
    """機械・金属の箱：板のつぎ目・ふち・ビス・通気口"""
    sk=hidden(a,b); bx(k,a,b,c,bev=.03,sub=.9,skip=sk); W,H,Dp=[b[i]-a[i] for i in range(3)]
    if H<.5 or not greeble: return
    for yaw,L,q,nm in ((0,W,Dp/2,'Z'),(math.pi,W,Dp/2,'z'),(math.pi/2,Dp,W/2,'X'),(-math.pi/2,Dp,W/2,'x')):
        if nm in sk or L<.5: continue
        with at((a[0]+b[0])/2,a[1],(a[2]+b[2])/2,yaw):
            n=max(1,int(round(L/1.25))); w=L/n
            for i in range(n):
                x0=-L/2+i*w+.06; x1=x0+w-.12; rbox(k,x0,x1,.12,H-.10,q-.005,q+.022,bev=.012,col=jit(mul(c,1.06),.05),skip='z')
                t=random.random()
                if t<.4 and H>.8:
                    m=int(min(7,(H-.4)/.12)); y0=H*.5-m*.05
                    rbox('plain',x0+.1,x1-.1,y0-.04,y0+m*.10+.02,q+.018,q+.024,bev=0,col=T('1c1e22'),skip='z')
                    for j in range(m): rbox(k,x0+.12,x1-.12,y0+j*.10,y0+j*.10+.05,q+.02,q+.045,bev=0,col=c,skip='z')
                elif t<.7 and not LITE:
                    for xx in (x0+.05,x1-.05):
                        for y in (.18,H-.16): cyl_z(xx,y,q+.02,.016,.012,T('70747a'))
                    rbox('metal',x1-.14,x1-.10,H*.45,H*.45+.2,q+.02,q+.05,bev=.006,col=T('b0b4b8'))
            rbox(k,-L/2-.012,L/2+.012,0,.10,q-.01,q+.03,bev=.01,col=mul(c,.6),skip='zy')
def cyl_z(x,y,z,r,d,c,k='metal',n=7):
    with at(x,y,z,rx=math.pi/2): cyl(k,r,0,d,n,.003,c)
def lamp(p,c,s=.06): q=ST[-1]@np.array((*p,1.)); LMP.append((q[0],q[1],q[2],*c,s))
def neonbox(a,b,n,power=1.):
    h,e=HEX[n]; c=lin(h); d=[b[i]-a[i] for i in range(3)]; g=1.15 if max(c)>.5 else 1.; rbox('neon',a[0],b[0],a[1],b[1],a[2],b[2],bev=min(.02,min(d)*.3),col=tuple(v*g+.02 for v in c),skip='')
    ar=2*(d[0]*d[1]+d[1]*d[2]+d[0]*d[2]); L=max(d); m=max(1,int(L/1.8)); ax=d.index(L)
    if ar<.02: return
    for i in range(m):
        p=[(a[k]+b[k])/2 for k in range(3)]; p[ax]=a[ax]+(i+.5)*L/m
        # 面からすこし離れた所に置く（箱自身にかくれないように）。壁側かどうかは描いた後に決める
        lamp(p,tuple(v*max(e,1)*ar/m*.028*CF.neon*power for v in c),max(.12,sorted(d)[1]*.55+.05))

def isbig(d): return d[1]>=1.7 and max(d[0],d[2])>=1.4
def dobox(it):
    if CF.snow and it['l']=='a' and it['col']: snowcap(it)
    dobox_(it)
def dobox_(it):
    a,b,n,l=it['a'],it['b'],it['m'],it['l']; d=[b[i]-a[i] for i in range(3)]; k=kind(n); tag=it['tag']
    if min(d)<=0: return
    if CF.hook and CF.hook(it,a,b,d,k): return
    if l=='b': return tower(a,b,d,n)
    if n.startswith('neonWin') and min(d[0],d[2])<.12: h=lin(HEX[n][0]); window(a,b,lit=tuple(v*rnd(.5,1.15) for v in h),frame='4a4640'); return
    if k=='neon': return neonbox(a,b,n)
    c=tint(n); sub=CF.sub
    if k in('leaf','leafP'): return k_hedge(a,b,c,k)
    if d[1]<=.032 and a[1]<=.02:          # 床の模様・白線：上の面だけ
        return rbox(k,a[0],b[0],a[1],max(b[1],.014),a[2],b[2],bev=0,col=c,sub=sub if max(d)>1.2 else None,skip='yxXzZ')
    if it['col'] and k=='wood' and .55<=min(d[0],d[2]) and max(d[0],d[2])<=1.7 and .5<=d[1]<=1.6 and max(d[0],d[2])/min(d[0],d[2])<1.5: return crate(a,b,c)
    if tag=='step' or (it['col'] and .3<=min(d[0],d[2])<=.56 and max(d[0],d[2])>=1.1 and (a[1]==0 or True) and .2<=b[1]-a[1]<=3.9 and k in('stone','conc','metal','checker','wood','plain','plaster') and isstep(it)): return tread(a,b,c,k if k not in('plain',) else 'conc')
    if min(d[0],d[2])<=.11 and .4<=d[1]<=2.7 and max(d[0],d[2])>=.45 and (k=='glass' or n.startswith('dark')) and not it['col']: return window(a,b)
    if min(d)<.11: return bx(k,a,b,c,bev=.008,sub=1.2 if max(d)>2 else None)
    if isbig(d) and k in('plaster','stucco','conc','brick','tiles','block','stone') and it['col'] and n not in CF.nodress: return wall(a,b,c,CF.big if CF.big and k=='stone' else k,n,it)
    if k in('checker','hex','metal') and it['col'] and max(d)>.8 and max(d[0],d[2])<14 and n not in CF.nodress: return machine(a,b,c,k)
    bx(k,a,b,c,bev=.028 if max(d)>1 else .015,sub=sub if max(d)>1.2 else None)
STEPS=set()
def isstep(it): return id(it) in STEPS
def findsteps():
    bs=[i for i in ITEMS if i['k']=='box' and i['col'] and i['l']=='a']
    for i in bs:
        a,b=i['a'],i['b']
        for ax in (0,2):
            o=2-ax
            if not(.3<=b[ax]-a[ax]<=.56) or b[o]-a[o]<1.1: continue
            for j in bs:
                if j is i or j['m']!=i['m']: continue
                c,d=j['a'],j['b']
                if abs(c[o]-a[o])<.02 and abs(d[o]-b[o])<.02 and abs((d[ax]-c[ax])-(b[ax]-a[ax]))<.02 and (abs(c[ax]-b[ax])<.02 or abs(d[ax]-a[ax])<.02) and .1<abs(d[1]-b[1])<.55: STEPS.add(id(i))
def wall(a,b,c,k,n,it):
    sk=hidden(a,b); W,H,Dp=[b[i]-a[i] for i in range(3)]; team=n.startswith('team'); bx(k,a,b,c,bev=.025,sub=CF.sub,skip=sk)
    base=T(CF.base) if CF.base else mul(c,.62) if k in('stone','tiles','block') else T('6a665f'); y0=a[1]
    for yaw,L,q,nm in ((0,W,Dp/2,'Z'),(math.pi,W,Dp/2,'z'),(math.pi/2,Dp,W/2,'X'),(-math.pi/2,Dp,W/2,'x')):
        if nm in sk or L<.35: continue
        with at((a[0]+b[0])/2,y0,(a[2]+b[2])/2,yaw):
            if y0<.6: rbox('conc',-L/2-.02,L/2+.02,0,.22,q-.01,q+.035,bev=.014,col=base,sub=1.2,skip='zy')
            if 'Y' not in sk: rbox('conc',-L/2-.05,L/2+.05,H-.14,H+.0,q-.05,q+.055,bev=.02,col=mul(base,1.45),sub=1.4,skip='z')
            if L>3.4 and H>2 and k in('plaster','stucco','brick','conc'):
                m=int(L/3)
                for i in range(m+1): x=min(max(-L/2+i*L/m,-L/2+.13),L/2-.13); rbox(k,x-.13,x+.13,.22,H-.14,q-.01,q+.032,bev=.012,col=mul(c,.93),sub=1.0,skip='zyY')
            if team:
                for y,h_,cc in ((1.15,.10,T('f4f0ea')),(1.32,.05,T('f4f0ea'))): rbox('plain',-L/2,L/2,y,y+h_,q+.0,q+.036,bev=.004,col=cc,skip='z',sub=1.6)
                rbox('hazard',-L/2,L/2,.24,.44,q,q+.034,bev=0,col=(.8,.8,.8),skip='zyYxX',sub=1.6)
    if 'Y' not in sk: rbox('conc',a[0]-.02,b[0]+.02,b[1]-.02,b[1]+.012,a[2]-.02,b[2]+.02,bev=.01,col=mul(base,1.35),sub=1.4,skip='y')
def k_hedge(a,b,c,k='leaf'):
    bx('matte',(a[0]+.1,a[1],a[2]+.1),(b[0]-.1,b[1]-.12,b[2]-.1),(.012,.03,.01),bev=0); L=max(b[0]-a[0],b[2]-a[2]); al=0 if b[0]-a[0]>b[2]-a[2] else 2; h=b[1]-a[1]; n=max(1,int(L/.55)); w=min(b[0]-a[0],b[2]-a[2])
    for i in range(n):
        for y in ([.5] if h<.7 else [.28,.76]):
            p=[(a[q]+b[q])/2 for q in range(3)]; p[al]=a[al]+(i+.5)*L/n; p[1]=a[1]+h*y; leafball(*p,.42 if w<1 else w*.48,6 if LITE else 9,c,k,sq=.75)
def tower(a,b,d,n):
    c=lin(HEX[n][0]); FAR[0]=True
    try:
        if d[1]>9 and min(d[0],d[2])>2.5 and HEX.get('_win'):
            w=HEX['_win']; rbox('farwin',a[0],b[0],a[1],b[1],a[2],b[2],bev=0,col=c,skip='yY'); rbox('far',a[0]-.15,b[0]+.15,b[1]-.02,b[1]+.5,a[2]-.15,b[2]+.15,bev=0,col=mul(c,.7),skip='y')
            r=random.Random(int(a[0]*7+a[2]*3)); 
            if r.random()<.6: x,z=r.uniform(a[0],b[0]-1.5),r.uniform(a[2],b[2]-1.5); rbox('far',x,x+1.8,b[1],b[1]+1.6,z,z+1.6,bev=0,col=mul(c,.55),skip='y')
            if r.random()<.4: x,z=(a[0]+b[0])/2,(a[2]+b[2])/2; tube('far',[(x,b[1],z),(x,b[1]+r.uniform(3,7),z)],.12,4,col=mul(c,.4))
            if r.random()<.35: e=d[0]*.16; rbox('farwin',a[0]+e,b[0]-e,b[1],b[1]+d[1]*.22,a[2]+e,b[2]-e,bev=0,col=c,skip='y'); rbox('far',a[0]+e,b[0]-e,b[1]+d[1]*.22,b[1]+d[1]*.22+.3,a[2]+e,b[2]-e,bev=0,col=mul(c,.7),skip='y')
        else: rbox('far',a[0],b[0],a[1],b[1],a[2],b[2],bev=0,col=c,sub=20 if max(d)>60 else None)
    finally: FAR[0]=False
def raw(o,l):
    n=o.data.materials[0].name if o.data.materials else 'white'; k=kind(n)
    if CF.rawhook:
        bpy.context.view_layer.update(); q=np.array([o.matrix_world@Vector(v) for v in o.bound_box]); lo=np.array((q[:,0].min(),q[:,2].min(),(-q[:,1]).min())); hi=np.array((q[:,0].max(),q[:,2].max(),(-q[:,1]).max()))
        if CF.rawhook(o,l,n,lo,hi): return
    if l=='a' and (n.rstrip('0123456789') in CF.skipraw or k in CF.skipraw): return
    bpy.context.view_layer.update(); me=o.data; me.calc_loop_triangles(); mw=o.matrix_world; R=mw.to_3x3().inverted().transposed(); P=[];N=[];I=[]
    cn=[R@Vector(x.vector) for x in me.corner_normals]
    for t in me.loop_triangles:
        for li in t.loops: v=mw@me.vertices[me.loops[li].vertex_index].co; P.append((v.x,v.z,-v.y)); q=cn[li]; N.append((q.x,q.z,-q.y)); I.append(len(P)-1)
    if not P: return
    P=np.array(P); N=np.array(N)/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9); s=TILE.get(k,2)
    if l=='a':      # 大きい三角は細かく分けて、焼いた光がきれいに出るようにする
        for _ in range(4):
            t=P.reshape(-1,3,3); n_=N.reshape(-1,3,3); L=np.linalg.norm(t-np.roll(t,-1,1),axis=2); w=L.argmax(1); bigm=L.max(1)>(1.6 if LITE else 1.0)
            if not bigm.any(): break
            keep=[t[~bigm]]; kn=[n_[~bigm]]; tb,nb,wb=t[bigm],n_[bigm],w[bigm]; ix=np.arange(len(tb)); A,B2,C2=(tb[ix,wb],tb[ix,(wb+1)%3],tb[ix,(wb+2)%3]); a_,b_,c_=(nb[ix,wb],nb[ix,(wb+1)%3],nb[ix,(wb+2)%3]); m_=(A+B2)/2; mn=(a_+b_)/2
            P=np.concatenate(keep+[np.stack([A,m_,C2],1),np.stack([m_,B2,C2],1)]).reshape(-1,3); N=np.concatenate(kn+[np.stack([a_,mn,c_],1),np.stack([mn,b_,c_],1)]).reshape(-1,3)
        I=list(range(len(P)))
    key=np.round(np.hstack([P,N]),3); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); P,N=P[ix],N[ix]; I=np.asarray(inv).reshape(-1)
    ax=np.abs(N).argmax(1); U=np.where(ax[:,None]==1,P[:,[0,2]],np.where(ax[:,None]==0,P[:,[2,1]],P[:,[0,1]]))/s*np.array((1,-1))
    FAR[0]=l=='b'; c=tint(n) if k!='neon' else tuple(v*1.12+.02 for v in lin(HEX[n][0])); add(k if l!='b' else 'far',P,N,U,I,c); FAR[0]=False
    if k=='neon':
        A=np.linalg.norm(np.cross(P[I.reshape(-1,3)[:,1]]-P[I.reshape(-1,3)[:,0]],P[I.reshape(-1,3)[:,2]]-P[I.reshape(-1,3)[:,0]]),axis=1).sum()/2; e=max(HEX[n][1],1); lo,hi=P.min(0),P.max(0); m=max(1,int(max(hi-lo)/2)); q=int(np.argmax(hi-lo))
        for i in range(m): p=(lo+hi)/2; p[q]=lo[q]+(i+.5)*(hi-lo)[q]/m; lamp(p,tuple(v*e*A/m*.028*CF.neon for v in lin(HEX[n][0])),.35)
def dress():
    global OCC
    findsteps(); OCC=np.array([[*i['a'],*i['b']] for i in ITEMS if i['k'] in('box','cont') and i['l']=='a' and kind(i['m']) not in('glass','leaf','leafP','clear','water') and min(i['b'][q]-i['a'][q] for q in range(3))>.1 and i['b'][1]-i['a'][1]>.1 and not i.get('open')] or [[0]*6],float)
    for it in ITEMS:
        k=it['k']; n=it['m']
        if k=='box': dobox(it); continue
        if CF.hook and CF.hook(it,None,None,None,kind(n)): continue
        FAR[0]=it['l']=='b'; kk=kind(n); c=tint(n)
        if k=='cylv':
            (x,z),r,r2,(y0,y1)=it['p'],it['r'],it['r2'],it['y']; H=y1-y0
            if it['l']=='b': lathe('far',[(r,y0),(r2,y1),(0,y1)],14,lin(HEX[n][0]),cx=x,cz=z)
            elif .22<=r<=.42 and .75<=H<=1.2 and kk in('plain','metal','rust','checker','gloss'): drum(x,z,r,y0,y1,c)
            elif n.rstrip('0123456789') in('bark','trunk') : trunk(x,z,r,y0,y1,c)
            elif kk=='wood' and r<.3 and H<.7: cyl('wood',r,y0,y1,14,.02,c,cx=x,cz=z); cyl('wood',r*.82,y1-.004,y1+.004,14,.002,T('c89a64'),cx=x,cz=z)
            elif kk=='water' or kk=='neon': cyl(kk,r,y0,y1,24,.01,c,cx=x,cz=z)
            else:
                cyl(kk,r,y0,y1,max(it['seg'],14 if r>.2 else 9),min(.03,r*.15),c,cx=x,cz=z,r1=r2)
                if H>2 and r>.8:
                    for i in range(int(H/1.2)): y=y0+.5+i*(H-1)/max(1,int(H/1.2)-1); lathe(kk,[(r-.01,y-.03),(r+.025,y-.025),(r+.025,y+.025),(r-.01,y+.03)],24,mul(c,.9),cx=x,cz=z)
        elif k=='cylh':
            L=it['a'][1]-it['a'][0]; r=it['r']; m=(it['a'][0]+it['a'][1])/2; tire=n.startswith('tire')
            with at(m,it['y'][0],it['c'],0) if it['ax']=='x' else at(it['c'],it['y'][0],m,math.pi/2):
                with at(rz=math.pi/2):
                    if tire: lathe('matte',[(0,-L/2),(r*.6,-L/2),(r*.92,-L/2),(r,-L/2+.03),(r,L/2-.03),(r*.92,L/2),(r*.6,L/2),(0,L/2)],18,C('1c1c20')); [lathe('chrome',[(r*.58,s*(L/2+.004)),(r*.5,s*(L/2+.012)),(r*.16,s*(L/2-.01)),(r*.12,s*(L/2+.02)),(0,s*(L/2+.02))],12,T('b0b4ba')) for s in (-1,1)]
                    else:
                        cyl(kk,r,-L/2,L/2,max(10,it['seg']),.012,c)
                        if L>2: [cyl(kk,r*1.22,y-.04,y+.04,12,.01,mul(c,.85)) for y in np.linspace(-L/2+.3,L/2-.3,max(2,int(L/2.4)))]
        elif k=='lump':
            x,y,z=it['p']; r=it['r']; q=it['q']
            if it['l']=='b': c=lin(HEX[n][0]); hill(x,y,z,r,q,c,it['seed'])
            elif kk in('leaf','leafP'): leafball(x,y,z,r*1.05,int((9 if LITE else 17)*max(.5,min(1.6,r))),c,kk,sq=q[1],sz=q[2])
            else: boulder(x,y,z,r,q,c,kk,seed=it['seed']+it['s'],rough=.32 if kk=='rock' else .16)
        elif k=='text':
            ne=kk=='neon'; bigtext(it['t'],it['size'],*it['p'],it['yaw'],tuple(v*1.1 for v in lin(HEX[n][0])) if ne else c,'neon' if ne else 'plain',.015)
            if ne: q=it['p']; lamp((q[0]+math.sin(it['yaw'])*.4,q[1],q[2]+math.cos(it['yaw'])*.4),mul(lin(HEX[n][0]),.25*it['size']*CF.neon),.2)
        elif k=='rail': railing(it)
        elif k=='roof':
            if it['l']=='b': a,b=it['a'],it['b']; meshlib.prism('far',[(0,0),(1,0),(.5,1)],0,0) if False else farroof(a,b,it['ax'],lin(HEX[n][0]))
            else: roof(it)
        elif k=='cont': cont(it)
        FAR[0]=False
    for l,lst in (('a',objs_arena),('n',objs_neon),('b',objs_bg)):
        for o in lst:
            if o and o.type=='MESH' and len(o.data.polygons): raw(o,l)
def farroof(a,b,ax,c):
    if ax=='x': P=[(a[0],a[1],a[2]),(b[0],a[1],a[2]),(b[0],a[1],b[2]),(a[0],a[1],b[2]),(a[0],b[1],(a[2]+b[2])/2),(b[0],b[1],(a[2]+b[2])/2)]; F=[(0,1,5,4),(2,3,4,5),(3,0,4),(1,2,5)]
    else: P=[(a[0],a[1],a[2]),(a[0],a[1],b[2]),(b[0],a[1],b[2]),(b[0],a[1],a[2]),((a[0]+b[0])/2,b[1],a[2]),((a[0]+b[0])/2,b[1],b[2])]; F=[(0,1,5,4),(2,3,4,5),(3,0,4),(1,2,5)]
    ce=np.mean(P,0)
    for f in F:
        q=[np.array(P[i],float) for i in f]; nn=np.cross(q[1]-q[0],q[2]-q[0]); 
        if np.dot(nn,q[0]-ce)<0: q=q[::-1]
        quad('far',q,uv=[(0,0)]*4,col=c)
def hill(x,y,z,r,q,c,seed):
    boulder(x,y,z,r,q,c,'far',seed=seed,rough=.35,cut=False)
TXS=2.95
def bigtext(s,size,x,y,z,yaw,c,k='plain',depth=.02):
    bpy.ops.object.text_add(location=(0,0,0)); o=bpy.context.active_object; o.data.body=s; o.data.size=size; o.data.extrude=depth; o.data.align_x='CENTER'; o.data.align_y='CENTER'; o.data.resolution_u=2
    o.data.font=bpy.data.fonts.load('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc',check_existing=True); bpy.ops.object.convert(target='MESH'); o=bpy.context.active_object; me=o.data; me.calc_loop_triangles(); P=[];N=[]
    for t in me.loop_triangles:
        for v in t.vertices: P.append(tuple(me.vertices[v].co)); N.append(tuple(t.normal))
    bpy.data.objects.remove(o)
    P=np.array(P)*np.array((TXS,TXS,1.)); N=np.array(N); key=np.round(np.hstack([P,N]),3); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True)
    with at(x,y,z,yaw): add(k,P[ix],N[ix],P[ix][:,:2]/2,np.asarray(inv).reshape(-1),c)
def sign(s,w,h,x,y,z,yaw,bg,fg,glow=None,size=None,two=False):
    """箱型の看板：わく・板・文字（glow なら光る文字・板）"""
    with at(x,y,z,yaw):
        rbox('plain',-w/2-.05,w/2+.05,-h/2-.05,h/2+.05,-.1,.0,bev=.015,col=T('2a2a2e')); 
        if glow=='board': rbox('neon',-w/2,w/2,-h/2,h/2,-.005,.012,bev=0,col=bg,skip='xXyYz')
        else: rbox('plain',-w/2,w/2,-h/2,h/2,-.01,.012,bev=.004,col=tuple(v/.47 for v in bg),skip='z')
    wd=sum(.62 if ch.isascii() else 1 for ch in s); sz=size or min(h*.78,w*.92/max(wd,1)); q=np.array((x,y,z))+np.array((math.sin(yaw),0,math.cos(yaw)))*.022
    bigtext(s,sz,q[0],q[1],q[2],yaw,fg if glow=='text' or glow=='board' else fg,k='neon' if glow else 'gloss',depth=.012)
    if glow:
        c=bg if glow=='board' else fg; n=np.array((math.sin(yaw),0,math.cos(yaw))); lamp(tuple(np.array((x,y,z))+n*.35),tuple(v*w*h*.16*CF.neon for v in c),.15)

exec(open('/home/claude/duel2/props.py').read())

# ================= 仕上げ：光を計算して書き出す =================
def collect():
    """新しいステージ：見た目の部品から当たり判定の箱を集める"""
    r=lambda v:round(float(v),3)
    for i in ITEMS:
        if i['k']=='box' and i['col'] and i['l']=='a': COL.append([*map(r,i['a']),*map(r,i['b']),1])
        elif i['k']=='cylv' and i['col']: k=i['r']*.85; COL.append([r(i['p'][0]-k),i['y'][0],r(i['p'][1]-k),r(i['p'][0]+k),i['y'][1],r(i['p'][1]+k),1])
        elif i['k']=='cont': COL.append([*map(r,i['a']),*map(r,i['b']),1])
        elif i['k']=='rail': x0,z0,x1,z1=i['p']; COL.append([r(min(x0,x1)-.05),i['y'],r(min(z0,z1)-.05),r(max(x0,x1)+.05),i['y']+i['h'],r(max(z0,z1)+.05),1])
def finish(MAPID,WORLD,SUN,SKY,LAMPS=(),BOOST=1.,RES=0,MAPS_SPAWN=None,LIGHT=None,**kw):
    D0=json.load(open(f'/home/claude/duel2/orig/{MAPID}.json')) if os.path.exists(f'/home/claude/duel2/orig/{MAPID}.json') else None
    if D0 is None: collect()
    dress()
    if CF.extra: CF.extra()
    for g in geo.values():
        for q in 'p n uv c i'.split(): g[q]=np.concatenate(g[q])
    print('tris',sum(len(g['i']) for g in geo.values()),{k:len(g['i']) for k,g in sorted(geo.items(),key=lambda t:-len(t[1]['i']))},flush=True)
    W=np.array(WORLD[0][:3])**1.0*WORLD[1]*CF.sky; zen=W*np.array((.72,.84,1.05)); hor=W*np.array((1.1,1.05,1.)); 
    sd=np.array(SUN['dir'],float); sd/=np.linalg.norm(sd); suc=np.array(lin(SUN['color'].strip('#')))*SUN['power']*CF.sun/math.pi
    isf=lambda k:k.startswith('far_')
    # 色のゆらぎとよごれ
    for k,g in geo.items():
        if isf(k) or k in('neon','glass','clear','water','leaf','leafP'): continue
        p=g['p']; n1=(np.sin(p[:,0]*.9+np.sin(p[:,2]*.7)*1.7)+np.sin(p[:,2]*1.1+np.sin(p[:,0]*.5)*2)+np.sin(p[:,1]*1.3+p[:,0]*.4))/3; g['c']=g['c']*(1+.07*n1)[:,None]
        side=np.abs(g['n'][:,1])<.5; low=np.exp(-np.maximum(p[:,1],0)*2.2)*side; g['c']=g['c']*(1-low[:,None]*np.array((.22,.25,.30))*CF.grime*(.75+.25*n1)[:,None])
    near=[k for k in geo if not isf(k) and k not in('clear','leaf','leafP','blade','neon','grate')]; bake=[k for k in geo if not isf(k) and k not in('neon','clear')]
    al=lambda k,c: np.clip(c*(.47 if KM[k][0] and k not in('hazard','leaf','leafP','blade') else .22 if k.startswith('leaf') or k=='blade' else 1.),0,.85)
    T_=np.concatenate([geo[k]['p'][geo[k]['i']].reshape(-1,9) for k in near]); A=np.concatenate([al(k,geo[k]['c'][geo[k]['i'][:,0]]) for k in near]); V=[]
    for k in bake:
        g=geo[k]; c=g['p'][g['i']].mean(1); acc=np.zeros_like(g['p']); cnt=np.zeros(len(g['p']))
        for q in range(3): np.add.at(acc,g['i'][:,q],c); np.add.at(cnt,g['i'][:,q],1)
        m=acc/np.maximum(cnt,1)[:,None]; d=m-g['p']; l=np.linalg.norm(d,axis=1,keepdims=True); V.append(np.hstack([g['p']+d/np.maximum(l,1e-9)*np.minimum(l*.25,.06),g['n']]))
    V=np.concatenate(V).astype(np.float32); LP=[(*l,) for l in LMP]+[(x,y,z,*(np.array(c)*e*CF.lamp),max(s,.15)) for (x,y,z,e,c,s) in LAMPS]; LP=np.array(LP,np.float32).reshape(-1,7); f=lambda a:np.array(a,np.float32).tobytes(); tag=MAPID+('l' if LITE else '')
    open(f'/tmp/g_{tag}.in','wb').write(struct.pack('<iii',len(T_),len(V),len(LP))+f(zen)+f(hor)+f(W*.25)+f(sd)+f(suc)+f(T_)+f(A)+f(np.zeros((len(T_),3)))+f(LP)+V.tobytes()); print('verts',len(V),'lamps',len(LP),flush=True)
    subprocess.run(['/home/claude/duel2/gi2',f'/tmp/g_{tag}.in',f'/tmp/g_{tag}.out'],check=True); E=np.nan_to_num(np.fromfile(f'/tmp/g_{tag}.out',np.float32).reshape(-1,3)); os.remove(f'/tmp/g_{tag}.in'); os.remove(f'/tmp/g_{tag}.out'); print('gi',E.mean(0),np.quantile(E,.98),flush=True)
    med=float(np.median(E.sum(1)/3)); o=0
    for k in bake:
        g=geo[k]; n=g['k']; e=E[o:o+n].copy(); o+=n; I=g['i']
        # 粒をならす＋つぶれた角を直す
        ed=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]); ed=ed[(g['n'][ed[:,0]]*g['n'][ed[:,1]]).sum(1)>.9]; ed=ed[np.linalg.norm(g['p'][ed[:,0]]-g['p'][ed[:,1]],axis=1)<1.4]
        for it in range(2):
            ac=np.zeros_like(e); w=np.zeros(n)
            for i,j in ((ed[:,0],ed[:,1]),(ed[:,1],ed[:,0])): lit=(e[j].sum(1)>e[i].sum(1)*.35); np.add.at(ac,i[lit],e[j[lit]]); np.add.at(w,i[lit],1)
            has=w>0; av=ac/np.maximum(w,1)[:,None]; bad=has&(e.sum(1)<av.sum(1)*.3); e[has]=e[has]*.7+av[has]*.3; e[bad]=av[bad]*.8
        g['gi']=np.sqrt(np.clip(e/4,0,1))
    buf=bytearray(); bv=[]; ac=[]; mt=[]; ms=[]; nd=[]; mid={}
    def ab(d,t):
        while len(buf)%4: buf.append(0)
        bv.append(dict(buffer=0,byteOffset=len(buf),byteLength=len(d),target=t)); buf.extend(d); return len(bv)-1
    def aa(a,ct,ty,nm=False,mm=False,t=34962):
        x=dict(bufferView=ab(a.tobytes(),t),componentType=ct,count=len(a),type=ty)
        if nm: x['normalized']=True
        if mm: x['min']=a.min(0).tolist(); x['max']=a.max(0).tolist()
        ac.append(x); return len(ac)-1
    u8=lambda a:(np.clip(np.hstack([a,np.ones((len(a),1))]),0,1)*255+.5).astype(np.uint8)
    for k,g in geo.items():
        q=k.replace('far_',''); fr=isf(k); c=g['c']
        if fr and q!='neon':      # 遠く：空と太陽の色をあらかじめかけておく
            up=np.clip(g['n'][:,1]*.5+.5,0,1)[:,None]; c=c*(hor*(1-up)+zen*up*1.2+suc*np.clip(g['n']@sd,0,1)[:,None]+W*.35)*CF.hemi
        if (q if not fr else k) not in mid: mid[q if not fr else k]=len(mt); mt.append(dict(name=('far_' if fr else '')+q,pbrMetallicRoughness=dict(roughnessFactor=1,metallicFactor=0),doubleSided=bool(KM[q][3])))
        at_=dict(POSITION=aa(g['p'].astype(np.float32),5126,'VEC3',mm=True),NORMAL=aa(g['n'].astype(np.float32),5126,'VEC3'),COLOR_0=aa(u8(np.sqrt(np.clip(c/2.2,0,1))),5121,'VEC4',True))
        if KM[q][0]: at_['TEXCOORD_0']=aa(g['uv'].astype(np.float32),5126,'VEC2')
        if 'gi' in g: at_['_GI']=aa(u8(g['gi']),5121,'VEC4',True)
        ms.append(dict(name=k,primitives=[dict(attributes=at_,indices=aa(g['i'].astype(np.uint32).reshape(-1),5125,'SCALAR',t=34963),material=mid[q if not fr else k])])); nd.append(dict(name=('far_' if fr else 'vis_')+q,mesh=len(ms)-1))
    while len(buf)%4: buf.append(0)
    gl=dict(asset=dict(version='2.0',generator='duel2'),scene=0,scenes=[dict(nodes=list(range(len(nd))))],nodes=nd,meshes=ms,materials=mt,accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(buf))]); js=json.dumps(gl,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); fn=f"out/{MAPID}{'_lite' if LITE else ''}.glb"
    open('/home/claude/duel2/'+fn,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x4E4942)+bytes(buf))
    ar=float(np.median(E.sum(1)/3)); 
    if not LITE:
        sp=MAPS_SPAWN or ([[-19.5,0,0],[-19.5,0,4],[-19.5,0,-4]],[[19.5,0,0],[19.5,0,-4],[19.5,0,4]])
        d=dict(D0) if D0 else dict(half=HALF,col=COL,spawnA=sp[0],spawnB=sp[1],sky=SKY); d.pop('light',None); d['sun']={k:v for k,v in SUN.items() if k!='bake'}; d['custom']='map_'+MAPID; d['navMin']=.31; d['kit']=round(max(ar,.03),3); json.dump(d,open(f'/home/claude/duel2/out/{MAPID}.json','w'),separators=(',',':'))
    print('ok',MAPID,'median',ar,flush=True)
