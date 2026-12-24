# ナワバリのステージ作りの共通部品（market.py から整理）。y が上、点対称
import json,struct,subprocess,sys,os,math,random
import numpy as np
import meshlib
from meshlib import *
from atlas import R
LITE='lite' in sys.argv; meshlib.LITE=LITE
NAME=os.path.basename(sys.argv[0])[:-3]; OUT=NAME+('_lite.glb' if LITE else '.glb')
rnd=random.uniform; D=1.2; boxes=[]; wedges=[]
def B(x0,x1,y0,y1,z0,z1,kind='',col=(1,1,1),mirror=True,**k):
    """当たり判定の箱。kind は見た目を作るときの目印"""
    b=dict(a=(min(x0,x1),y0,min(z0,z1)),b=(max(x0,x1),y1,max(z0,z1)),kind=kind,col=col,s=1,**k); boxes.append(b)
    if mirror: boxes.append(dict(b,a=(-b['b'][0],y0,-b['b'][2]),b=(-b['a'][0],y1,-b['a'][2]),s=-1))
def W(x0,x1,y0,y1,z0,z1,up,col=(.84,.82,.78),mirror=True,**k):
    w=dict(a=(min(x0,x1),y0,min(z0,z1)),b=(max(x0,x1),y1,max(z0,z1)),up=up,col=col,**k); wedges.append(w)
    if mirror: wedges.append(dict(w,a=(-w['b'][0],y0,-w['b'][2]),b=(-w['a'][0],y1,-w['a'][2]),up={'+':'-','-':'+'}[up[0]]+up[1]))
def of(kind): return [b for b in boxes if b['kind']==kind]
def jit(c,j=.06): k=1+rnd(-j,j); return tuple(max(0,min(1,v*k*(1+rnd(-j,j)*.4))) for v in c)
def sign(k,w,h,z=0,two=False,x=0,y=0):
    u0,v0,u1,v1=R[k]; quad('sign',[(x-w/2,y-h/2,z),(x+w/2,y-h/2,z),(x+w/2,y+h/2,z),(x-w/2,y+h/2,z)],[(u0,v1),(u1,v1),(u1,v0),(u0,v0)])
    if two: quad('sign',[(x+w/2,y-h/2,-z),(x-w/2,y-h/2,-z),(x-w/2,y+h/2,-z),(x+w/2,y+h/2,-z)],[(u0,v1),(u1,v1),(u1,v0),(u0,v0)])
STEEL=(.62,.66,.70); DARK=(.24,.27,.30); WD=(.95,.86,.74); RED=(.78,.16,.12); TEAL=(.16,.42,.44)
def edges_of(decks,tire=True,pile=True,board=True,curb='hazard'):
    """床のかたまりの、海に面したふちを飾る。decks=[(x0,x1,z0,z1,高さ)]"""
    D=decks[0][4]; nt=0
    def on(x,z): return any(a<x<b and c<z<d for a,b,c,d,_ in decks)
    edges=[]
    for x in range(-64,64):
        for z in range(-30,30):
            if not on(x+.5,z+.5): continue
            for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)):
                if not on(x+.5+dx,z+.5+dz): edges.append((x,z,dx,dz))
    runs={}
    for x,z,dx,dz in edges:
        key=(dx,dz,x if dx else z); runs.setdefault(key,[]).append(z if dx else x)
    nt=0
    for (dx,dz,q),v in sorted(runs.items()):
        v=sorted(v); st=v[0]; pv=v[0]; segs=[]
        for a in v[1:]+[None]:
            if a is None or a!=pv+1: segs.append((st,pv+1)); st=a
            pv=a
        for a,b in segs:
            ln=b-a; e=q+(1 if (dx or dz)>0 else 0); sg=dx or dz; yaw=0 if dz>0 else math.pi if dz<0 else math.pi/2 if dx>0 else -math.pi/2
            mx,mz=((a+b)/2,e) if dz else (e,(a+b)/2)
            with at(mx,0,mz,yaw):    # ここでは +z が海側
                n=int(ln/.24); 
                for i in range(4 if board else 0): rbox('wood',-ln/2+.02,ln/2-.02,D-.02,D+.022,-1.14+i*.25,-1.14+i*.25+.235,bev=.012,col=jit((.86,.78,.68),.12),sub=2,skip='y')
                rbox(curb,-ln/2,ln/2,D-.02,D+(.02 if curb=='hazard' else .05),-.14 if curb=='hazard' else -.3,.012,bev=.008,col=(1,1,1) if curb=='hazard' else (.80,.77,.71),sub=1.5,skip='y')
                rbox('rust',-ln/2,ln/2,D-.42,D-.24,-.02,.09,bev=.02,col=(.72,.62,.55),sub=2)
                for i in range(max(1,int(ln/4.5)) if tire else 0):
                    x=-ln/2+(i+.5)*ln/max(1,int(ln/4.5))+rnd(-.4,.4)
                    with at(x,D-.62,.2): torus('rubber',.34,.12,14,7,col=(.13,.13,.14))
                    tube('rope',[(x,D-.32,.2),(x,D-.05,.1),(x,D+.03,-.02)],.018,5,col=(.72,.62,.44))
                for i in range(0 if ln<8 or not tire else int(ln/(14 if LITE else 8))):
                    x=-ln/2+(i+.5)*ln/int(ln/(14 if LITE else 8))+1.6
                    with at(x,D,-.32): lathe('steel',[(0,0),(.17,0),(.17,.035),(.085,.06),(.075,.22),(.15,.27),(.16,.31),(.12,.35),(0,.355)],12,col=(.24,.25,.28)); [torus and None]
                # 杭
                for i in range(max(1,int(ln/3.2)) if pile else 0):
                    x=-ln/2+(i+.5)*ln/max(1,int(ln/3.2))
                    lathe('wood',[(.2,-3.2),(.2,.43),(.17,.46),(0,.46)],9,col=jit((.44,.38,.31),.12),cx=x,cz=-.35)
                    lathe('rope',[(.2,.0),(.245,.03),(.245,.17),(.2,.2)],9,col=(.6,.52,.38),cx=x,cz=-.35)
                rbox('wood',-ln/2,ln/2,-.35,-.12,-.42,-.28,bev=.02,col=(.42,.36,.30),sub=2)
def block(b,trim=(.80,.76,.69)):
    (x0,y0,z0),(x1,y1,z1)=b['a'],b['b']; rbox('paint_block',x0,x1,y0,y1-.2,z0,z1,bev=.03,col=b['col'],sub=1.0,skip='yY',off=(0,0))
    rbox('paint_pave',x0-.07,x1+.07,y1-.2,y1,z0-.07,z1+.07,bev=.035,col=trim,sub=1.0)
    rbox('paint_pave',x0-.05,x1+.05,y0,y0+.22,z0-.05,z1+.05,bev=.03,col=(.66,.63,.58),sub=1.2,skip='yY')
    for x in (x0,x1):
        for z in (z0,z1): rbox('paint_pave',x-.06 if x==x0 else x-.3,x+.3 if x==x0 else x+.06,y0+.2,y1-.2,z-.06 if z==z0 else z-.3,z+.3 if z==z0 else z+.06,bev=.03,col=(.72,.68,.62),skip='yY')
def ramp(w,body='paint_block',top='paint_pave',edge='hazard',cleat=True):
    (x0,y0,z0),(x1,y1,z1)=w['a'],w['b']; ax=w['up'][1]; s=1 if w['up'][0]=='+' else -1
    if ax=='x': ln,W=x1-x0,(z1-z0)/2; org=((x0 if s>0 else x1),y0,(z0+z1)/2); yaw=0 if s>0 else math.pi
    else: ln,W=z1-z0,(x1-x0)/2; org=((x0+x1)/2,y0,(z0 if s>0 else z1)); yaw=-math.pi/2 if s>0 else math.pi/2
    H=y1-y0; sl=math.hypot(ln,H); an=math.atan2(H,ln)
    with at(*org,yaw):
        prism(body,[(0,0),(ln,0),(ln,H-.02)],-W+.02,W-.02,col=w['col'],sub=1.0)
        with at(rz=an):
            rbox(top,0,sl,-.16,0,-W,W,bev=.02,col=(.86,.82,.75),sub=.9,off=(0,0))
            for q in (-1,1): rbox('paint_pave',0,sl,-.2,.035,q*W-.1,q*W+.1,bev=.025,col=(.70,.66,.60),sub=1.2)
            if edge: rbox(edge,.05,.3,-.05,.012,-W+.12,W-.12,bev=.004,sub=1.2,skip='y'); rbox(edge,sl-.3,sl-.05,-.05,.012,-W+.12,W-.12,bev=.004,sub=1.2,skip='y')
            if cleat:
                for i in range(1,int(sl/.55)): rbox('wood',i*.55-.03,i*.55+.03,-.02,.022,-W+.35,W-.35,bev=.01,col=(.62,.55,.47),skip='y')
def container(b,lab):
    (x0,y0,z0),(x1,y1,z1)=b['a'],b['b']; c=b['col']; dk=tuple(v*.72 for v in c); W,H,Dp=x1-x0,y1-y0,z1-z0; e=.11
    with at((x0+x1)/2,y0,(z0+z1)/2):
        X,Z=W/2,Dp/2; rbox('paint_cont',-X+.06,X-.06,.06,H-.05,-Z+.07,Z-.07,bev=.001,col=dk,skip='yxXzZ',sub=1.2)
        def corr(n,ln,yaw,off):      # 波板
            with at(yaw=yaw):
                p=[]; k=int(ln/.28); st=ln/k
                for i in range(k): a=-ln/2+i*st; p+=[(a,0),(a+st*.32,0),(a+st*.5,-.045),(a+st*.82,-.045)]
                p.append((ln/2,0)); P=[];N=[];U=[];I=[]
                ys=seg(.14,H-.14,.8)
                for (ax,az),(bx,bz) in zip(p[:-1],p[1:]):
                    nx,nz=-(bz-az),(bx-ax); q=math.hypot(nx,nz); base=len(P)
                    for y in ys:
                        for (px,pz) in ((ax,az),(bx,bz)): P.append((px,y,off+pz));N.append((nx/q,0,nz/q));U.append((px/2.2,-y/2.2))
                    for j in range(len(ys)-1): A=base+j*2; I+=[A,A+1,A+3,A,A+3,A+2]
                add('paint_cont',P,N,U,I,col=c)
        corr(0,W-.2,0,Z-.03); corr(0,W-.2,math.pi,Z-.03); corr(0,Dp-.2,-math.pi/2,X-.03)
        for sx in (-1,1):
            for sz in (-1,1): rbox('paint_cont',sx*X-(e if sx>0 else 0),sx*X+(0 if sx>0 else e),0,H,sz*Z-(e if sz>0 else 0),sz*Z+(0 if sz>0 else e),bev=.02,col=dk); [rbox('steel',sx*(X-.07)-.09,sx*(X-.07)+.09,y,y+.13,sz*(Z-.07)-.09,sz*(Z-.07)+.09,bev=.02,col=(.35,.33,.31)) for y in (0,H-.125)]
        for sz in (-1,1): rbox('rust',-X+.1,X-.1,.02,.15,sz*Z-(.1 if sz>0 else 0),sz*Z+(0 if sz>0 else .1),bev=.015,col=(.75,.6,.5),sub=1.5); rbox('paint_cont',-X+.1,X-.1,H-.14,H-.005,sz*Z-(.1 if sz>0 else 0),sz*Z+(0 if sz>0 else .1),bev=.015,col=dk,sub=1.5)
        for i in range(int((W-.2)/.3)): x=-X+.12+i*(W-.24)/int((W-.2)/.3); rbox('paint_cont',x,x+(W-.24)/int((W-.2)/.3)-.05,H-.06,H,-Z+.08,Z-.08,bev=.015,col=jit(c,.03),sub=1.3,skip='y')
        with at(yaw=math.pi/2):   # とびら
            for q in (-1,1):
                rbox('paint_cont',min(q*.03,q*(Z-.1)),max(q*.03,q*(Z-.1)),.12,H-.12,X-.09,X-.03,bev=.02,col=c,sub=1.2)
                for x in (.28,.78):
                    tube('steel',[(q*x,.08,X+.0),(q*x,H-.08,X+.0)],.022,6,col=(.72,.74,.76))
                    for y in (.3,H/2,H-.3): cb('steel',q*x,y,X-.01,.1,.07,.05,bev=.01,col=(.5,.52,.54))
                    tube('steel',[(q*x,1.0,X+.03),(q*(x+.24),1.0,X+.045)],.016,5,col=(.8,.8,.8))
                for y in (.35,.95,1.6,2.1): cb('steel',q*(Z-.1),y,X-.02,.12,.12,.05,bev=.01,col=dk)
        for s in (0,math.pi):
            with at(yaw=s): sign('line',2.2,.55,Z-.022,x=-W/2+1.7,y=H-.62)
def lantern(x,y,z,s=1,col=(1,1,1)):
    with at(x,y,z,rnd(0,6),s=s):
        n=7 if LITE else 11; prof=[(.10,-.2),(.165,-.13),(.185,0),(.165,.13),(.10,.2)]; u0,v0,u1,v1=R['lan']; P=[];N=[];U=[]
        for j,(r,h) in enumerate(prof):
            for i in range(n+1): t=2*math.pi*i/n; P.append((r*math.cos(t),h,r*math.sin(t)));N.append((math.cos(t),h*2,math.sin(t)));U.append((u0+(u1-u0)*(1-i/n),v1+(v0-v1)*j/4))
        grid('signglow',P,N,U,n,4)
        lathe('steel',[(0,-.235),(.105,-.235),(.105,-.19)],8,col=(.1,.09,.09)); lathe('steel',[(.105,.19),(.105,.235),(0,.235)],8,col=(.1,.09,.09)); tube('wire',[(0,.23,0),(0,.42,0)],.007,4,col=(.1,.1,.1))
KS=2 if LITE else 4; JA=4 if LITE else 7
def awning(w,dp,h,c,drop=.42):       # しま模様の布。まん中がたるみ、前のふちは波形
    ns=int(w/.3); ns+=ns%2; st=w/ns
    for i in range(ns):
        col=c if i%2==0 else (.97,.95,.90); P=[];N=[];U=[]
        for j in range(JA+1):
            v=j/JA
            for k in (0,2):
                x=-w/2+(i+k/2)*st; u=(x+w/2)/w; z=-dp/2+dp*v; y=h+drop*(1-v)-.09*math.sin(math.pi*v)*(.6+.4*math.sin(math.pi*u))-.03*math.sin(u*math.pi*4)**2*math.sin(math.pi*v)
                P.append((x,y,z));N.append((0,1,.32));U.append((x/.8,z/.8))
        grid('cloth',P,N,U,1,JA,col=col)
        for zz,yy,sg in ((dp/2,h,1),(-dp/2,h+drop,-1)):
            P=[];N=[];U=[]
            for j in range(3):
                for k in range(KS+1): q=k/KS; P.append((-w/2+(i+q)*st,yy-(j/2)*(.13+.09*math.sin(math.pi*q)),zz+sg*.015*j));N.append((0,.1,sg));U.append((q*st/.8,j*.1))
            grid('cloth',P,N,U,KS,2,col=col)
def crate(b,v):
    (x0,y0,z0),(x1,y1,z1)=b['a'],b['b']; c=jit((.98,.80,.58) if v%3 else (.80,.66,.50),.1)
    with at((x0+x1)/2,y0,(z0+z1)/2,(v%4)*math.pi/2+rnd(-.035,.035)):
        q=.575; rbox('wood',-q,q,.03,1.17,-q,q,bev=.005,col=tuple(k*.62 for k in c),skip='y')
        for s in range(4):
            with at(yaw=s*math.pi/2):
                for y in (.0,1.07): rbox('wood',-.6,.6,y,y+.13,q-.02,.605,bev=.015,col=jit(c,.08))
                for x in (-.535,.535): rbox('wood',x-.065,x+.065,.13,1.07,q-.02,.6,bev=.015,col=jit(c,.08))
                with at(0,.6,.588,rz=.72 if s%2 else -.72): rbox('wood',-.6,.6,-.055,.055,-.012,.012,bev=.008,col=jit(c,.08))
        for i in range(4): rbox('wood',-.6+i*.302,-.6+i*.302+.29,1.165,1.2,-.6,.6,bev=.012,col=jit(c,.08),skip='y')
        if v%4==1: sign('p3',.44,.3,.603,y=.6)
COL=[(.80,.17,.15),(.14,.42,.70),(.93,.66,.16),(.20,.52,.38),(.95,.94,.90)]
def rope(p,q,h0,h1,sag,kind):
    ln=math.hypot(q[0]-p[0],q[1]-p[1]); n=int(ln/.55); f=lambda t:np.array((p[0]+(q[0]-p[0])*t,h0+(h1-h0)*t-4*sag*t*(1-t),p[1]+(q[1]-p[1])*t))
    tube('wire',[f(i/16) for i in range(17)],.012,4,col=(.16,.16,.17))
    if kind=='flag':
        dr=np.array(((q[0]-p[0])/ln,0,(q[1]-p[1])/ln)); nr=np.array((-dr[2],0,dr[0]))
        for i in range(1,n):
            a=f(i/n); sw=rnd(-.10,.14); w=.19; P=[];N=[]
            for y,ww in ((0,1),(-.17,.68),(-.34,.35),(-.5,.02)): P+=[a-dr*w*ww+np.array((0,y,0))+nr*sw*(y/.5)**2*-1,a+dr*w*ww+np.array((0,y,0))+nr*(sw*(y/.5)**2*-1+.03*ww)]; N+=[nr,nr]
            grid('cloth',P,N,[(0,0),(1,0)]*4,1,3,col=COL[i%5])
    else:
        for i in range(1,int(ln/1.7)): a=f(i/int(ln/1.7)); lantern(a[0],a[1]-.42,a[2],1.15)
def coil(x,z,y=D):
    with at(x,y,z): tube('rope',[((.34-.02*t)*math.cos(t),.03+.05*(int(t/6.283)%3)+.0,(.34-.02*t)*math.sin(t)) for t in np.linspace(0,18.8,60)],.028,5,col=(.76,.66,.46))
def ring(x,y,z,yaw):
    with at(x,y,z,yaw):
        torus('plastic',.27,.07,20,8,col=(.93,.30,.14))
        for i in range(4): a=i*math.pi/2+.78; 
        for i in range(4):
            a=i*math.pi/2+.78
            with at(rz=a): tube('plastic',[(.27+.078*math.cos(t),0,.078*math.sin(t)) for t in np.linspace(0,6.283,9)],.022,5,col=(.97,.96,.92))
def boat(x,z,yaw,c,nm):
    with at(x,-.12,z,yaw):
        st=[(-3.6,.95,.95,-.25),(-2.4,1.2,.85,-.35),(-.6,1.35,.80,-.4),(1.4,1.25,.92,-.38),(2.8,.8,1.12,-.25),(3.9,.06,1.42,.25)]
        for a,b_,mat,col in ((0,1,'paint_cont',c),(1,2,'paint_cont',(.95,.94,.90))):
            for sg in (-1,1):
                P=[];N=[];U=[]
                for (px,hw,sh,kl) in st:
                    y=[kl,kl+(sh-kl)*.72,sh]; w=[hw*.45,hw*.93,hw]
                    for q in (a,b_): P.append((px,y[q],sg*w[q]))
                    n=np.array((0.12 if px>2 else 0,-.45 if a==0 else -.12,sg)); N+=[n,n]; U+=[(px/2,0),(px/2,.5)]
                grid(mat,P,N,U,1,5,col=col)
        P=[];N=[];U=[]
        for (px,hw,sh,kl) in st: P+=[(px,sh-.28,-hw*.94),(px,sh-.28,hw*.94)];N+=[(0,1,0)]*2;U+=[(px/1.6,0),(px/1.6,hw)]
        grid('wood',P,N,U,1,5,col=(.80,.68,.54))
        for sg in (-1,1): tube('wood',[(px,sh,sg*hw) for (px,hw,sh,kl) in st],.055,6,col=(.55,.36,.24))
        quad('paint_cont',[(-3.6,.95,-.95),(-3.6,.95,.95),(-3.6,-.25,.43),(-3.6,-.25,-.43)],col=(.95,.94,.9))
        rbox('paint_cont',-1.9,-.2,.5,2.1,-.75,.75,bev=.06,col=(.95,.94,.90),sub=1); rbox('paint_cont',-2.1,.05,2.08,2.2,-.9,.9,bev=.04,col=c)
        for zz in (-.76,.76): cb('glass',-1.05,1.5,zz,1.2,.55,.02,bev=.005,col=(.10,.16,.22))
        cb('glass',-.19,1.5,0,.02,.6,1.2,bev=.005,col=(.10,.16,.22)); cyl('steel',.045,2.2,4.3,8,.01,col=STEEL,cx=-1,cz=0); tube('wire',[(-1,4.2,0),(3.85,1.5,0)],.012,4,col=(.2,.2,.2)); tube('wire',[(-1,4.2,0),(-3.5,1.0,0)],.012,4,col=(.2,.2,.2))
        tube('steel',[(-1,3.2,0),(1.9,3.9,0)],.035,6,col=(.9,.6,.2)); sphere('lamp',(-1,4.36,0),.08,8)
        for i in range(5): sphere('plastic',(rnd(.6,2.2),.72+rnd(0,.12),rnd(-.5,.5)),.17,9,col=(.94,.42,.12))
        for i in range(3): 
            for sg in (-1,1):
                with at(-2.2+i*1.7,.35,sg*1.36): cyl('rubber',.11,-.25,.25,9,.03,col=(.2,.24,.3))
        with at(3,.95,.62,.42): sign(nm,.9,.225,.12)
def gull(x,y,z,yaw,fly=False):
    with at(x,y,z,yaw,s=1.1):
        P=[];N=[];U=[]
        for a,r,h in ((-.26,.02,.10),(-.12,.075,.12),(.05,.095,.14),(.17,.06,.2),(.25,.055,.24),(.31,.01,.24)):
            for k in range(8): t=2*math.pi*k/7; P.append((a,h+r*math.cos(t),r*math.sin(t)));N.append((0,math.cos(t),math.sin(t)));U.append((a,t))
        grid('foam',P,N,U,7,5,col=(.97,.97,.96)); lathe('plastic',[(0,0),(0,0)],3) if False else tube('plastic',[(.30,.24,0),(.38,.22,0)],.012,5,col=(.95,.65,.12))
        for s in (-1,1):
            sphere('plastic',(.27,.26,s*.045),.01,5,col=(.05,.05,.05))
            if fly: quad('cloth',[(.12,.2,s*.07),(-.12,.2,s*.07),(-.10,.36,s*.5),(.10,.36,s*.5)],col=(.72,.75,.78)); quad('cloth',[(.10,.36,s*.5),(-.10,.36,s*.5),(-.18,.26,s*1.0)],col=(.30,.32,.35))
            else: quad('cloth',[(.10,.22,s*.09),(-.05,.12,s*.105),(-.34,.13,s*.03),(-.08,.21,s*.06)],col=(.70,.73,.77)); tube('plastic',[(.0,.06,s*.03),(.01,-.03,s*.03)],.008,4,col=(.95,.6,.15))
def ware(x,z,w,dp,h,c,yaw=0):
    with at(x,-1,z,yaw):
        rbox('paint_block',-w/2,w/2,0,h,-dp/2,dp/2,bev=.05,col=c,sub=6,skip='y',uv=5); rbox('paint_pave',-w/2-.3,w/2+.3,0,1.6,-dp/2-.3,dp/2+.3,bev=.08,col=(.6,.58,.55),skip='y',uv=6)
        rh=dp*.28
        for s in (-1,1):
            n=int(w/1.1); y0=h; l=math.hypot(dp/2+.5,rh); P=[(-w/2-.4,h-.15,s*(dp/2+.5)),(w/2+.4,h-.15,s*(dp/2+.5)),(w/2+.4,h+rh,0),(-w/2-.4,h+rh,0)]; quad('roofT',P,[(0,2),(w/3,2),(w/3,0),(0,0)],col=(.42,.24,.20) if c[0]>.7 else (.26,.34,.40))
            for i in range(n+1): xx=-w/2-.35+i*(w+.7)/n; tube('roofT',[(xx,h-.1,s*(dp/2+.5)),(xx,h+rh+.04,0)],.07,4,col=(.48,.28,.23) if c[0]>.7 else (.31,.40,.46),caps=False)
        for s in (-1,1): quad('paint_block',[(s*w/2,h,-dp/2),(s*w/2,h,dp/2),(s*w/2,h+rh,0)],[(0,1),(3,1),(1.5,0)],col=c)
        tube('roofT',[(-w/2-.4,h+rh+.06,0),(w/2+.4,h+rh+.06,0)],.18,6,col=(.3,.3,.32))
        for s in (0,math.pi):
            with at(yaw=s):
                k=max(2,int(w/5))
                for i in range(k): xx=-w/2+(i+.5)*w/k; sign('shut' if i%2==0 else 'win',3.2,3.4 if i%2==0 else 2.4,dp/2+.06,x=xx,y=3.3 if i%2==0 else 4.2); rbox('paint_pave',xx-1.8,xx+1.8,5.1 if i%2==0 else 5.5,5.35 if i%2==0 else 5.75,dp/2,dp/2+.5,bev=.04,col=(.5,.5,.5)); (h>8 and sign('win',2.6,2.0,dp/2+.06,x=xx,y=7.6))
def crane(x,z,c,yaw):          # 岸壁クレーン（トラス）
    with at(x,.8,z,yaw):
        for a in (-4,4):
            for q in (-3,3): rbox('steel',a-.45,a+.45,0,20,q-.45,q+.45,bev=.06,col=c)
            for y0,y1 in ((2,11),(11,20)): tube('steel',[(a,y0,-3),(a,y1,3)],.2,5,col=c); tube('steel',[(a,y0,3),(a,y1,-3)],.2,5,col=c)
        for q in (-3,3): rbox('steel',-4,4,10.6,11.4,q-.35,q+.35,bev=.05,col=c); rbox('steel',-4,4,19.2,20,q-.35,q+.35,bev=.05,col=c)
        for q in (-1.2,1.2):
            rbox('steel',q-.25,q+.25,20,20.5,-12,30,bev=.04,col=c); rbox('steel',q-.2,q+.2,22.4,22.8,-12,30,bev=.04,col=c)
            for i in range(14): z0=-12+i*3; tube('steel',[(q,20.4 if i%2 else 22.5,z0),(q,22.5 if i%2 else 20.4,z0+3)],.12,4,col=c)
        for q in (-1.2,1.2): rbox('steel',q-.3,q+.3,20,31,-.4,.4,bev=.05,col=c); tube('steel',[(q,31,0),(q,22.7,26)],.12,5,col=(.3,.3,.3)); tube('steel',[(q,31,0),(q,22.7,-11)],.12,5,col=(.3,.3,.3))
        rbox('paint_cont',-1.8,1.8,17,19.4,10,13,bev=.1,col=(.9,.9,.88)); rbox('paint_cont',-2.4,2.4,22.9,25.6,-11,-5,bev=.1,col=(.85,.85,.82))
        for q in (-.8,.8): tube('wire',[(q,20,20),(q,9,20)],.06,4,col=(.15,.15,.15))
        rbox('paint_cont',-3,3,6.6,9,18.8,21.2,bev=.08,col=(.18,.42,.62))
def hills(rings=((210,26,(.62,.78,.66)),(330,58,(.55,.70,.78))),seed=4):
    r=np.random.default_rng(seed)
    for ring_,(rad,hh,cc) in enumerate(rings):
        n=140; P=[];N=[];U=[]; ph=r.random(6)*6
        prof=[max(.02,.45+.3*math.sin(a*3+ph[0])+.22*math.sin(a*7+ph[1])+.12*math.sin(a*17+ph[2])+.06*math.sin(a*41+ph[3]))*(abs(math.sin(a))**.7*.9+.1) for a in np.linspace(0,2*math.pi,n+1)]
        prof[-1]=prof[0]
        for j in range(7):
            v=j/6
            for i,a in enumerate(np.linspace(0,2*math.pi,n+1)):
                q=rad+v*46+4*math.sin(a*23+j*2); y=-2+hh*prof[i]*math.sin(v*math.pi/2)*(1+.10*math.sin(a*61+j*1.7)*(1 if 0<j<6 else 0)); P.append((q*math.cos(a),y,q*math.sin(a))); N.append((-math.cos(a)*.7,.72+.25*math.sin(a*37+j),-math.sin(a)*.7)); U.append((a*rad/9,v*6))
        grid('hill',P,N,U,n,6,col=cc)
MAT=dict(paint_pave=('conc',.9,0,0),paint_block=('block',.9,0,0),paint_cont=('metal',.55,.1,0),wood=('wood',.85,0,0),rust=('rust',.8,.2,0),steel=('steel',.42,.55,0),checker=('checker',.6,.4,0),hazard=('hazard',.75,0,0),
  cloth=('cloth',.9,0,1),plastic=(None,.38,0,0),foam=(None,.6,0,0),rubber=(None,.85,0,0),rope=(None,.95,0,1),lamp=(None,.4,0,0),wire=(None,.6,0,0),glass=(None,.08,.3,0),sign=('sign',.6,0,0),signglow=('sign',.7,0,0),roofT=('metal',.6,.05,0),hill=('hill',1,0,1),
  grass=('hill',.95,0,0),grassH=('hill',.95,0,0),leaf=('leaf',.8,0,1),leafP=('leafP',.8,0,1),blade=('blade',.9,0,1),glassT=(None,.05,0,1),rail=('steel',.25,.9,0),neon=(None,.4,0,0),ballast=('rock',.95,0,0),paint_train=('metal',.32,.1,0),deckw=('wood',.85,0,0),petal=(None,.7,0,1),grate=('grate',.6,.5,1))
def flowers(w,d,y,n,cols=((.93,.26,.42),(.98,.78,.20),(.96,.95,.92),(.62,.42,.86),(.98,.52,.22))):
    c0=random.choice(cols)
    for i in range(n):
        x,z=rnd(-w/2,w/2),rnd(-d/2,d/2); h=rnd(.14,.30); a=rnd(0,6.3); g=jit((.80,1.0,.58),.12)
        for q in range(2):
            t=a+q*1.6; dx,dz=math.cos(t)*.07,math.sin(t)*.07; quad('grassH',[(x-dx,y,z-dz),(x+dx,y,z+dz),(x+dx*1.9,y+h*.8,z+dz*1.9)],col=g); quad('grassH',[(x+dx,y,z+dz),(x-dx,y,z-dz),(x-dx*1.9,y+h*.7,z-dz*1.9)],col=g)
        c=jit(c0 if random.random()<.7 else random.choice(cols),.08); r=rnd(.055,.085); k=5; pts=[(x+r*math.cos(a+6.283*j/k),y+h+.02*math.sin(j*2.1),z+r*math.sin(a+6.283*j/k)) for j in range(k)]
        add('petal',[(x,y+h-.025,z)]+pts,[(0,1,0)]*(k+1),[(0,0)]*(k+1),sum([[0,j+1,(j+1)%k+1] for j in range(k)],[]),c); quad('petal',[(x-.02,y+h+.012,z-.02),(x+.02,y+h+.012,z-.02),(x+.02,y+h+.012,z+.02),(x-.02,y+h+.012,z+.02)],col=(.98,.86,.35))
def leafball(cx,cy,cz,r,n,col,m='leaf',sq=.8):
    if col[0]>.99 and col[1]<.8: m,col='leafP',(.98,.96,.97)
    for i in range(n):
        y=1-2*(i+.5)/n; a=i*2.39996+rnd(0,.6); q=math.sqrt(1-y*y); nn=np.array((math.cos(a)*q,y,math.sin(a)*q)); p=np.array((cx,cy,cz))+nn*r*np.array((1,sq,1))*rnd(.62,.95); t=np.cross(nn,(0,1,.13)); t/=np.linalg.norm(t)+1e-9; b=np.cross(nn,t); th=rnd(0,6.3); t,b=t*math.cos(th)+b*math.sin(th),b*math.cos(th)-t*math.sin(th); s=r*rnd(.62,.92); nn2=nn+np.array((0,.35,0)); c=jit(tuple(v*(.72+.38*(y*.5+.5)) for v in col),.10)
        tl=nn*.22*s*rnd(-1,1); add(m,[p-t*s-b*s-tl,p+t*s-b*s+tl,p+t*s+b*s-tl,p-t*s+b*s+tl],[nn2]*4,[(0,1),(1,1),(1,0),(0,0)],[0,1,2,0,2,3],c)
def tree(s,col=(.86,.98,.74)):
    with at(s=s):
        lathe('paint_block',[(0,0),(.55,0),(.72,.7),(.76,.74),(.76,.86),(.64,.86),(.6,.78),(0,.78)],14,col=(.90,.86,.80)); tube('wood',[(0,.7,0),(.05,1.6,.03),(-.03,2.5,0),(.02,3.2,.04)],.11,7,col=(.50,.40,.31))
        leafball(0,3.7,0,1.25,14 if LITE else 26,col); leafball(.7,3.1,.3,.8,7 if LITE else 13,col); leafball(-.65,3.2,-.35,.8,7 if LITE else 13,col)
def finish(sundir=(.55,.62,-.56)):
    for g in geo.values():
        for k in 'p n uv c i'.split(): g[k]=np.concatenate(g[k])
    tot=sum(len(g['i']) for g in geo.values()); print('tris',tot,'verts',sum(g['k'] for g in geo.values())); print({k:len(g['i']) for k,g in sorted(geo.items(),key=lambda t:-len(t[1]['i']))})
    near=[k for k in geo if not k.startswith('far_') and k not in('wire','glassT','leaf','leafP','blade')]; leafs=[k for k in geo if k in('leaf','leafP','blade')]; bake=[k for k in near+leafs if k not in('glass','lamp','glassT','neon')]
    TEXC=dict(paint_pave=.30,paint_block=.33,wood=.24,rust=.13,steel=.35,checker=.10,hazard=.25,cloth=.75,paint_cont=.8,roofT=.8,sign=.4,signglow=.5)
    T=np.concatenate([geo[k]['p'][geo[k]['i']].reshape(-1,9) for k in near]); A=np.concatenate([geo[k]['c'][geo[k]['i'][:,0]]**2.2*TEXC.get(k,.7) for k in near])
    sun=np.array(sundir); 
    V=[]
    for k in bake:      # 角で暗くつぶれないよう、頂点を少し面の内側へ寄せて測る
        g=geo[k]; c=g['p'][g['i']].mean(1); acc=np.zeros_like(g['p']); cnt=np.zeros(len(g['p']))
        for q in range(3): np.add.at(acc,g['i'][:,q],c); np.add.at(cnt,g['i'][:,q],1)
        m=acc/np.maximum(cnt,1)[:,None]; d=m-g['p']; l=np.linalg.norm(d,axis=1,keepdims=True); V.append(np.hstack([g['p']+d/np.maximum(l,1e-9)*np.minimum(l*.25,.05),g['n']]))
    V=np.concatenate(V).astype(np.float32); s=(sun/np.linalg.norm(sun)).astype(np.float32)
    open('/tmp/gi_in'+OUT+'.bin','wb').write(struct.pack('<ii',len(T),len(V))+s.tobytes()+T.astype(np.float32).tobytes()+A.astype(np.float32).tobytes()+V.tobytes())
    subprocess.run(['./gi','/tmp/gi_in'+OUT+'.bin','/tmp/gi_out'+OUT+'.bin'],check=True); E=np.fromfile('/tmp/gi_out'+OUT+'.bin',np.float32).reshape(-1,3); E=np.nan_to_num(E); print('gi',E.min(),E.mean(),E.max())
    o=0
    for k in bake:
        g=geo[k]; n=g['k']; e=E[o:o+n].copy(); o+=n; I=g['i']
        for it in range(3):
            l=e.sum(1); ac_=np.zeros_like(e); w=np.zeros(n)
            for a,b in ((0,1),(1,2),(2,0),(1,0),(2,1),(0,2)):
                i,j=I[:,a],I[:,b]; f=np.linalg.norm(g['p'][i]-g['p'][j],axis=1)<1.8; f&=l[j]>.24; np.add.at(ac_,i[f],e[j[f]]); np.add.at(w,i[f],1)
            bad=(l<.10)&(w>0); e[bad]=ac_[bad]/w[bad,None]*.8
        g['gi']=np.sqrt(np.clip(e*1.12/4.5,0,1))
    buf=bytearray(); bv=[]; ac=[]; im=[]; tx=[]; mt=[]; ms=[]; nd=[]; tid={}
    def ab(d,t=None):
        while len(buf)%4: buf.append(0)
        bv.append(dict(buffer=0,byteOffset=len(buf),byteLength=len(d),**({'target':t} if t else {}))); buf.extend(d); return len(bv)-1
    def aa(a,ct,ty,nm=False,mm=False,t=34962):
        x=dict(bufferView=ab(a.tobytes(),t),componentType=ct,count=len(a),type=ty)
        if nm: x['normalized']=True
        if mm: x['min']=a.min(0).tolist(); x['max']=a.max(0).tolist()
        ac.append(x); return len(ac)-1
    def tex(f):
        if f not in tid: im.append(dict(bufferView=ab(open('tex/'+f,'rb').read()),mimeType='image/webp')); tx.append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(im)-1)))); tid[f]=len(tx)-1
        return dict(index=tid[f])
    mid={}
    def mat(k):
        if k in mid: return mid[k]
        t,r,m,ds=MAT[k]; pb=dict(roughnessFactor=r,metallicFactor=m); M=dict(name={'glass':'pane','signglow':'signB','roofT':'roof','glassT':'glass','grassH':'grass','leafP':'leaf','ballast':'soil','deckw':'wood','grate':'grate'}.get(k,k),pbrMetallicRoughness=pb,doubleSided=bool(ds))
        if t:
            pb['baseColorTexture']=tex(t+'_c.webp')
            if os.path.exists(f'tex/{t}_r.webp'): pb['metallicRoughnessTexture']=tex(t+'_r.webp'); pb['roughnessFactor']=1; pb['metallicFactor']=1 if t in('steel','checker','rust') else m
            if os.path.exists(f'tex/{t}_n.webp'): M['normalTexture']=tex(t+'_n.webp')
        if k in ('leaf','leafP','blade','grate'): M['alphaMode']='MASK'; M['alphaCutoff']=.4
        if k=='glassT': M['alphaMode']='BLEND'; pb['baseColorFactor']=[.72,.92,1,.27]
        if k=='neon': M['emissiveFactor']=[.9,.9,.9]
        if k=='lamp': M['emissiveFactor']=[1,.86,.62]
        if k=='signglow': M['emissiveFactor']=[.55,.45,.35]; M['emissiveTexture']=tex('sign_c.webp')
        mt.append(M); mid[k]=len(mt)-1; return mid[k]
    for k,g in geo.items():
        q=k.replace('far_',''); n=g['k']; gi=g.get('gi',np.full((n,3),.5)); c8=lambda a:(np.clip(np.hstack([a,np.ones((n,1))]),0,1)*255+.5).astype(np.uint8)
        at_=dict(POSITION=aa(g['p'].astype(np.float32),5126,'VEC3',mm=True),NORMAL=aa(g['n'].astype(np.float32),5126,'VEC3'),TEXCOORD_0=aa(g['uv'].astype(np.float32),5126,'VEC2'),COLOR_0=aa(c8(g['c']**(1.25 if q in ('paint_pave','paint_block','wood','deckw','hazard','checker','rust','ballast','grass') else 2.1)),5121,'VEC4',True),_GI=aa(c8(gi),5121,'VEC4',True))
        ms.append(dict(name=k,primitives=[dict(attributes=at_,indices=aa(g['i'].astype(np.uint32).reshape(-1),5125,'SCALAR',t=34963),material=mat(q))])); nd.append(dict(name=('far_' if k.startswith('far_') else 'vis_')+q,mesh=len(ms)-1))
    # 当たり判定は初版と同じ箱と坂
    cp=[];ci=[]
    FA=[[(1,0,0),(1,1,0),(1,1,1),(1,0,1)],[(0,0,1),(0,1,1),(0,1,0),(0,0,0)],[(0,1,0),(0,1,1),(1,1,1),(1,1,0)],[(0,0,0),(1,0,0),(1,0,1),(0,0,1)],[(1,0,1),(1,1,1),(0,1,1),(0,0,1)],[(0,0,0),(0,1,0),(1,1,0),(1,0,0)]]
    for b in boxes:
        for f in FA: k=len(cp); cp+=[[b['b'][q] if v[q] else b['a'][q] for q in range(3)] for v in f]; ci+=[k,k+1,k+2,k,k+2,k+3]
    for w in wedges:
        (x0,y0,z0),(x1,y1,z1)=w['a'],w['b']; s=w['up'][0]=='+'; k=len(cp)
        if w['up'][1]=='x': hi,lo=(x1,x0) if s else (x0,x1); cp+=[(lo,y0,z0),(hi,y0,z0),(hi,y1,z0),(lo,y0,z1),(hi,y0,z1),(hi,y1,z1)]
        else: hi,lo=(z1,z0) if s else (z0,z1); cp+=[(x0,y0,lo),(x0,y0,hi),(x0,y1,hi),(x1,y0,lo),(x1,y0,hi),(x1,y1,hi)]
        ci+=[k+q for q in (0,1,2,3,5,4,0,2,5,0,5,3,1,4,5,1,5,2,0,3,4,0,4,1)]
    _C=np.array(cp,float); _I=np.array(ci).reshape(-1,3); _nb=(6*4)*len([b for b in (boxes if 'SOL' not in globals() else SOL) if not str(b.get('mat','')).startswith('far')])   # 面を外向きにそろえる
    _o=np.where(_I[:,0]<_nb,_I[:,0]//24,10**6+(_I[:,0]-_nb)//6); _ce={int(k):_C[np.unique(_I[_o==k])].mean(0) for k in np.unique(_o)}
    for _k in range(len(_I)):
        a_,b_,c_=_C[_I[_k]]; 
        if np.dot(np.cross(b_-a_,c_-a_),a_-_ce[int(_o[_k])])<0: _I[_k]=_I[_k][[0,2,1]]
    ci=_I.reshape(-1).tolist()
    mt.append(dict(name='col')); ms.append(dict(name='turf_col',primitives=[dict(attributes=dict(POSITION=aa(np.array(cp,np.float32),5126,'VEC3',mm=True)),indices=aa(np.array(ci,np.uint32),5125,'SCALAR',t=34963),material=len(mt)-1)])); nd.append(dict(name='turf_col',mesh=len(ms)-1))
    nd.append(dict(name='turf_'+NAME,children=list(range(len(nd)))))
    gl=dict(asset=dict(version='2.0',generator=NAME+'.py'),extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'],scene=0,scenes=[dict(nodes=[len(nd)-1])],nodes=nd,meshes=ms,materials=mt,textures=tx,images=im,samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(buf))])
    while len(buf)%4: buf.append(0)
    gl['buffers'][0]['byteLength']=len(buf); js=json.dumps(gl,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
    open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x4E4942)+bytes(buf)); print('bytes',len(buf),'col',len(ci)//3)
