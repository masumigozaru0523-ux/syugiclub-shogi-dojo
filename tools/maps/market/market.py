# しおまち市場 v2: 当たり判定は初版(turf/make_stage.py の配置)と同じまま、見た目を全部作り直す
import json,struct,subprocess,sys
import meshlib
LITE='lite' in sys.argv; meshlib.LITE=LITE; OUT='lite.glb' if LITE else 'market.glb'
from meshlib import *
from atlas import R
src=open('/home/claude/turf/make_stage.py').read(); L={}
exec(src[:src.index('# 旗の列')],L); boxes,wedges,DECK=L['boxes'],L['wedges'],L['DECK']
exec("signs=[]\n"+src[src.index('def truss'):src.index('SIGNS =')],L)
SOL=[b for b in boxes if b['solid']]
random.seed(11); rnd=random.uniform
def jit(c,j=.06): k=1+rnd(-j,j); return tuple(max(0,min(1,v*k*(1+rnd(-j,j)*.4))) for v in c)
def sign(k,w,h,z=0,two=False,x=0,y=0):
    u0,v0,u1,v1=R[k]; quad('sign',[(x-w/2,y-h/2,z),(x+w/2,y-h/2,z),(x+w/2,y+h/2,z),(x-w/2,y+h/2,z)],[(u0,v1),(u1,v1),(u1,v0),(u0,v0)])
    if two: quad('sign',[(x+w/2,y-h/2,-z),(x-w/2,y-h/2,-z),(x-w/2,y+h/2,-z),(x+w/2,y+h/2,-z)],[(u0,v1),(u1,v1),(u1,v0),(u0,v0)])
STEEL=(.62,.66,.70); DARK=(.24,.27,.30); WD=(.95,.86,.74); RED=(.78,.16,.12); TEAL=(.16,.42,.44)
D=DECK
# ================= 床 =================
decks=[(b['a'][0],b['b'][0],b['a'][2],b['b'][2]) for b in SOL if b['mat']=='conc' and b['a'][1]<1]
def on(x,z): return any(a<x<b and c<z<d for a,b,c,d in decks)
seen=set()
for a,b,c,d in decks:
    if (a,b,c,d) in seen: continue
    seen.add((a,b,c,d)); rbox('paint_pave',a,b,.3,D,c,d,bev=.03,col=(.93,.90,.84),sub=1.0,skip='y',off=(0,0))
# 中央通りの石畳（帯の縁石つき）と広場
def pave(x0,x1,z0,z1,col=(.92,.86,.78)):
    rbox('paint_block',x0,x1,D-.02,D+.018,z0,z1,bev=.012,col=col,sub=1.0,skip='y',off=(0,0))
    for z in (z0,z1): rbox('paint_pave',x0,x1,D-.02,D+.03,z-.13,z+.13,bev=.015,col=(.70,.67,.62),sub=1.2,skip='y')
for s in (1,-1):
    pave(*sorted((s*-40.4,s*-7)),-1.9,1.9)
rbox('paint_block',-7,7,D-.02,D+.02,-5.2,5.2,bev=.012,col=(.96,.90,.82),sub=1.0,skip='y',off=(.3,.2))
for r0,z0 in ((-7,-5.2),(-7,5.2)): rbox('paint_pave',-7,7,D-.02,D+.034,z0-.14,z0+.14,bev=.015,col=(.70,.67,.62),sub=1.2,skip='y')
for x0 in (-7,7): rbox('paint_pave',x0-.14,x0+.14,D-.02,D+.034,-5.2,5.2,bev=.015,col=(.70,.67,.62),sub=1.2,skip='y')
# 海側のふち: 木の歩み板、黄と黒の注意帯、角材、古タイヤ、係船柱
edges=[]
for x in range(-53,53):
    for z in range(-17,18):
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
            for i in range(4): rbox('wood',-ln/2+.02,ln/2-.02,D-.02,D+.022,-1.14+i*.25,-1.14+i*.25+.235,bev=.012,col=jit((.86,.78,.68),.12),sub=2,skip='y')
            rbox('hazard',-ln/2,ln/2,D-.02,D+.02,-.14,.012,bev=.008,col=(1,1,1),sub=1.5,skip='y',uv=.9)
            rbox('rust',-ln/2,ln/2,D-.42,D-.24,-.02,.09,bev=.02,col=(.72,.62,.55),sub=2)
            for i in range(max(1,int(ln/4.5))):
                x=-ln/2+(i+.5)*ln/max(1,int(ln/4.5))+rnd(-.4,.4)
                with at(x,D-.62,.2): torus('rubber',.34,.12,14,7,col=(.13,.13,.14))
                tube('rope',[(x,D-.32,.2),(x,D-.05,.1),(x,D+.03,-.02)],.018,5,col=(.72,.62,.44))
            for i in range(0 if ln<8 else int(ln/(14 if LITE else 8))):
                x=-ln/2+(i+.5)*ln/int(ln/(14 if LITE else 8))+1.6
                with at(x,D,-.32): lathe('steel',[(0,0),(.17,0),(.17,.035),(.085,.06),(.075,.22),(.15,.27),(.16,.31),(.12,.35),(0,.355)],12,col=(.24,.25,.28)); [torus and None]
            # 杭
            for i in range(max(1,int(ln/3.2))):
                x=-ln/2+(i+.5)*ln/max(1,int(ln/3.2))
                lathe('wood',[(.2,-3.2),(.2,.43),(.17,.46),(0,.46)],9,col=jit((.44,.38,.31),.12),cx=x,cz=-.35)
                lathe('rope',[(.2,.0),(.245,.03),(.245,.17),(.2,.2)],9,col=(.6,.52,.38),cx=x,cz=-.35)
            rbox('wood',-ln/2,ln/2,-.35,-.12,-.42,-.28,bev=.02,col=(.42,.36,.30),sub=2)
# ================= 高台・坂 =================
def block(b,trim=(.80,.76,.69)):
    (x0,y0,z0),(x1,y1,z1)=b['a'],b['b']; rbox('paint_block',x0,x1,y0,y1-.2,z0,z1,bev=.03,col=b['col'],sub=1.0,skip='yY',off=(0,0))
    rbox('paint_pave',x0-.07,x1+.07,y1-.2,y1,z0-.07,z1+.07,bev=.035,col=trim,sub=1.0)
    rbox('paint_pave',x0-.05,x1+.05,y0,y0+.22,z0-.05,z1+.05,bev=.03,col=(.66,.63,.58),sub=1.2,skip='yY')
    for x in (x0,x1):
        for z in (z0,z1): rbox('paint_pave',x-.06 if x==x0 else x-.3,x+.3 if x==x0 else x+.06,y0+.2,y1-.2,z-.06 if z==z0 else z-.3,z+.3 if z==z0 else z+.06,bev=.03,col=(.72,.68,.62),skip='yY')
for b in SOL:
    if b['mat']=='block': block(b)
    if b['mat']=='conc' and b['a'][1]>1:
        (x0,y0,z0),(x1,y1,z1)=b['a'],b['b']; rbox('paint_pave',x0,x1,y0,y1,z0,z1,bev=.03,col=(.80,.78,.74),sub=1.0,skip='y')
        for x in (x0,x1): rbox('hazard',x-.02,x+.02,y1-.18,y1-.03,z0,z1,bev=.005,sub=1.2)
        for z in (z0,z1): rbox('hazard',x0,x1,y1-.18,y1-.03,z-.02,z+.02,bev=.005,sub=1.2)
for w in wedges:
    (x0,y0,z0),(x1,y1,z1)=w['a'],w['b']; up=w['up']; hi,lo=(x1,x0) if up=='+x' else (x0,x1); H=y1-y0; ln=x1-x0; sl=math.hypot(ln,H); an=math.atan2(H,ln); s=1 if up=='+x' else -1
    prism('paint_block',[(lo,y0),(hi,y0),(hi,y1-.02),(lo,y0+.0)],z0+.02,z1-.02,col=w['col'],sub=1.0)
    with at(lo,y0,(z0+z1)/2,0 if s>0 else math.pi):
        W=(z1-z0)/2
        with at(rz=an):
            rbox('paint_pave',0,sl,-.16,0,-W,W,bev=.02,col=(.86,.82,.75),sub=.9,off=(0,0))
            for q in (-1,1): rbox('paint_pave',0,sl,-.2,.035,q*W-.1,q*W+.1,bev=.025,col=(.70,.66,.60),sub=1.2)
            rbox('hazard',.05,.3,-.05,.012,-W+.12,W-.12,bev=.004,sub=1.2,skip='y'); rbox('hazard',sl-.3,sl-.05,-.05,.012,-W+.12,W-.12,bev=.004,sub=1.2,skip='y')
            for i in range(1,int(sl/.55)): rbox('wood',i*.55-.03,i*.55+.03,-.02,.022,-W+.35,W-.35,bev=.01,col=(.62,.55,.47),skip='y')
# ================= 陣地 =================
for s,k in ((1,'pink'),(-1,'green')):
    tc=(.95,.18,.45) if s>0 else (.10,.62,.55)
    with at(yaw=0 if s>0 else math.pi):
        for z in (-6.5,6.5):       # 手すり（足もとに板、パイプ2本）
            rbox('checker',-52.95,-45.05,4.0,4.24,z-.05,z+.05,bev=.01,col=(.8,.8,.8),sub=1.2)
            for y in (4.42,4.6): tube('steel',[(-52.9,y,z),(-45.1,y,z)],.035,8,col=STEEL)
            for i in range(6): x=-52.9+i*1.56; cyl('steel',.035,4.0,4.6,8,.005,col=STEEL,cx=x,cz=z); sphere('steel',(x,4.62,z),.055,8,col=tc)
        # うしろの門と大きな看板
        for z in (-5.6,5.6):
            with at(-53.7,-3,z):
                rbox('paint_block',-.45,.45,0,4.6,-.45,.45,bev=.05,col=(.72,.7,.67),sub=1.1); 
                for a in (-.24,.24):
                    for c in (-.24,.24): tube('steel',[(a,4.6,c),(a,11.2,c)],.045,6,col=(.80,.30,.16) )
                for i in range(8):
                    y=4.7+i*.8
                    for a in (-.24,.24): tube('steel',[(a,y,-.24),(a,y+.8,.24)],.022,5,col=(.80,.30,.16)); tube('steel',[(-.24,y,a),(.24,y+.8,a)],.022,5,col=(.80,.30,.16))
        with at(-53.7,7.45,0,math.pi/2):
            rbox('wood',-5.9,5.9,-1.35,1.35,-.16,.10,bev=.04,col=(.55,.40,.30),sub=2); sign('main',9.6,2.4,.115)
            for x in (-5.75,5.75): rbox('wood',x-.14,x+.14,-1.6,1.6,-.2,.18,bev=.03,col=(.42,.3,.22))
            rbox('roofT',-6.5,6.5,1.42,1.56,-.75,.85,bev=.03,col=(.20,.30,.40),sub=2)
            for i in range(44): x=-6.4+i*.297; tube('roofT',[(x,1.6,-.75),(x,1.6,.86)],.05,6,col=(.24,.36,.47))
            for x in (-4.5,-1.5,1.5,4.5):
                tube('steel',[(x,1.4,.1),(x,1.28,.75),(x,1.12,.95)],.025,6,col=DARK); lathe('steel',[(.05,1.12),(.2,.98),(.21,.95)],12,col=tc,cx=x,cz=.98); sphere('lamp',(x,.98,.98),.08,8)
        with at(-53.7,5.15,0,math.pi/2): sign(k,5.2,1.3,.06); rbox('wood',-2.8,2.8,-.75,.75,-.05,.05,bev=.02,col=(.5,.38,.28))
        # 旗竿
        for z in (-9.4,9.4):
            cyl('steel',.06,D,8.6,10,.01,col=(.85,.86,.88),cx=-52.4,cz=z); sphere('steel',(-52.4,8.68,z),.11,10,col=(.95,.78,.35))
            P=[];N=[];U=[]
            for j in range(4):
                for i in range(9): u=i/8; P.append((-52.4+.06+u*2.2,8.3-j*.4-.12*math.sin(u*3)*u,z+.16*math.sin(u*7+j*.4)*u)); N.append((0,0,1)); U.append((u*2.2/.8,j*.5))
            grid('cloth',P,N,U,8,3,col=tc)
# ================= 時計塔 =================
with at(0,3.0,0):
    rbox('paint_pave',-.62,.62,0,.12,-.62,.62,bev=.03,col=(.75,.71,.64),skip='y'); 
    lathe('steel',[(0,.12),(.44,.12),(.44,.2),(.33,.32),(.28,.5),(.30,.62),(.24,.72),(.20,1.1),(.18,2.6),(.24,2.72),(.27,2.84),(.21,2.95),(.30,3.2),(.52,3.42),(.52,3.5),(0,3.5)],20,col=(.17,.34,.36))
    for i in range(8):
        a=i*math.pi/4; tube('steel',[(.205*math.cos(a),.75,.205*math.sin(a)),(.185*math.cos(a),2.6,.185*math.sin(a))],.02,5,col=(.88,.70,.34))
    for y in (.66,2.78): lathe('steel',[(.29,y-.03),(.315,y),(.29,y+.03)],20,col=(.88,.70,.34))
    for i in range(4):      # 唐草の持ち送り
        with at(yaw=i*math.pi/2): tube('steel',[(.22+.72*t+.06*math.sin(t*6),3.0+.5*t**1.6,0) for t in np.linspace(0,1,9)],.03,6,col=(.88,.70,.34))
    rbox('wood',-1.2,1.2,3.6,4.4,-1.2,1.2,bev=.05,col=(.88,.84,.76),sub=1.2); rbox('steel',-1.29,1.29,3.52,3.66,-1.29,1.29,bev=.03,col=(.17,.34,.36)); rbox('steel',-1.29,1.29,4.3,4.42,-1.29,1.29,bev=.03,col=(.17,.34,.36))
    for i in range(4):
        with at(yaw=i*math.pi/2):
            u0,v0,u1,v1=R['clock']; uc,vc=(u0+u1)/2,(v0+v1)/2; n=28; rr=.42; P=[(0,3.99,1.235)]+[(rr*math.cos(2*math.pi*k/n),3.99+rr*math.sin(2*math.pi*k/n),1.235) for k in range(n)]
            U=[(uc,vc)]+[(uc+(u1-u0)*.47*math.cos(2*math.pi*k/n),vc-(v1-v0)*.47*math.sin(2*math.pi*k/n)) for k in range(n)]
            add('sign',P,[(0,0,1)]*(n+1),U,sum([[0,k+1,(k+1)%n+1] for k in range(n)],[]))
            with at(0,3.99,1.23): torus('steel',.44,.04,28,8,col=(.88,.70,.34))
            for x in (-1.15,1.15): rbox('steel',x-.06,x+.06,3.6,4.35,1.15,1.25,bev=.02,col=(.17,.34,.36))
            sign('lan',.5,.25,1.235,x=-.8,y=3.98); sign('lan',.5,.25,1.235,x=.8,y=3.98)
    # 瓦の寄せ棟屋根
    for i in range(4):
        with at(yaw=i*math.pi/2):
            quad('roofT',[(-1.62,4.38,1.62),(1.62,4.38,1.62),(.16,5.25,.16),(-.16,5.25,.16)],[(0,1),(1.6,1),(.9,0),(.7,0)],col=(.62,.24,.16))
            for k in range(13):
                x=-1.5+k*.25; t=min(1,(1.62-abs(x))/1.46); tube('roofT',[(x,4.42,1.62),(x,4.42+.87*t,1.62-1.46*t)],.045,6,col=(.70,.28,.18))
            tube('roofT',[(1.64,4.42,1.64),(.16,5.29,.16)],.075,7,col=(.50,.18,.12)); rbox('wood',-1.6,1.6,4.3,4.38,1.52,1.62,bev=.02,col=(.45,.33,.24))
    lathe('steel',[(0,5.2),(.2,5.22),(.22,5.32),(.1,5.4),(.05,5.6),(.035,6.3),(0,6.32)],12,col=(.88,.70,.34)); sphere('steel',(0,5.75,0),.1,10,col=(.88,.70,.34))
    tube('steel',[(-.5,6.0,0),(.5,6.0,0)],.018,5,col=(.88,.70,.34)); prism('steel',[(.42,5.9),(.66,6.0),(.42,6.1)],-.012,.012,col=(.88,.70,.34)); prism('steel',[(-.62,5.88),(-.36,5.98),(-.36,6.02),(-.62,6.12)],-.012,.012,col=(.88,.70,.34))
# ================= コンテナ =================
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
li=0
for b in SOL:
    if b['mat']=='paint': container(b,li); li+=1
# ================= 屋台 =================
NF=4 if LITE else 6
def fishm(x,y,z,yaw,s,c):
    with at(x,y,z,yaw,rz=rnd(-.08,.08),s=s):
        P=[];N=[];U=[]; prof=[(-.5,.02),(-.4,.075),(-.2,.12),(.05,.12),(.28,.07),(.4,.03)]
        for i,(a,r) in enumerate(prof):
            for k in range(NF+1): t=2*math.pi*k/NF; P.append((a,r*1.15*math.cos(t),r*.6*math.sin(t)));N.append((0,math.cos(t),math.sin(t)*1.4));U.append((a,t/6))
        cs=[tuple(v*(1.0 if P[i][1]<.02 else .45) for v in c) for i in range(len(P))]; grid('plastic',P,N,U,NF,5,col=cs)
        quad('cloth',[(.38,0,0),(.62,.13,0),(.55,0,0),(.62,-.13,0)],col=tuple(v*.55 for v in c)); quad('cloth',[(-.1,.12,0),(.12,.2,0),(.2,.1,0)],col=tuple(v*.5 for v in c))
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
def stall(cx,cz,along,k):
    kind=['fish','veg','shell','lamp','dry','ramune'][k%6]; c=[(.80,.17,.15),(.14,.42,.70),(.93,.62,.12),(.20,.52,.38),(.80,.17,.15),(.14,.42,.70)][k%6]
    with at(cx,D,cz,0 if along else math.pi/2):
        w,d=3.0,1.1
        # 台: 板張り、枠、脚、天板
        rbox('wood',-w/2+.05,w/2-.05,.1,1.02,-d/2+.05,d/2-.05,bev=.01,col=(.40,.29,.21),skip='yY')
        for s in (-1,1):
            for i in range(10): x=-w/2+.02+i*.296; rbox('wood',x,x+.285,.14,1.0,min(s*(d/2-.05),s*d/2),max(s*(d/2-.05),s*d/2),bev=.012,col=jit((.86,.68,.50),.12))
            rbox('wood',-w/2,w/2,.04,.15,min(s*(d/2-.04),s*(d/2+.02)),max(s*(d/2-.04),s*(d/2+.02)),bev=.012,col=(.5,.36,.26)); 
            for i in range(4): z=-d/2+.02+i*.267; rbox('wood',min(s*(w/2-.05),s*w/2),max(s*(w/2-.05),s*w/2),.14,1.0,z,z+.255,bev=.012,col=jit((.86,.68,.50),.12))
        for i in range(5): z=-d/2-.05+i*.24; rbox('wood',-w/2-.06,w/2+.06,1.05,1.15,z,z+.232,bev=.015,col=jit((.95,.80,.62),.08),sub=1.0)
        with at(0,.62,d/2+.012): sign(kind,1.5,.62,.022); rbox('wood',-.79,.79,-.35,.35,-.01,.015,bev=.01,col=(.4,.28,.2))
        with at(0,.62,-d/2-.012,math.pi): sign(kind,1.5,.62,.022); rbox('wood',-.79,.79,-.35,.35,-.01,.015,bev=.01,col=(.4,.28,.2))
        # 柱と骨組み、日よけ
        for sx in (-1,1):
            for sz in (-1,1): cyl('wood',.05,0,2.74 if sz>0 else 3.1,9,.01,col=(.72,.54,.38),cx=sx*(w/2-.08),cz=sz*(d/2+.5))
            tube('wood',[(sx*(w/2-.08),2.70,d/2+1.2),(sx*(w/2-.08),3.12,-d/2-1.2)],.035,7,col=(.72,.54,.38))
        for z,y in ((d/2+.5,2.76),(-d/2-.5,3.06)): tube('wood',[(-w/2-.05,y,z),(w/2+.05,y,z)],.035,7,col=(.72,.54,.38))
        awning(w+.3,d+2.6,2.68,c)
        for i in range(4): lantern(-1.2+i*.8,2.28,d/2+.55,.72)
        # 売り物
        y=1.15
        if kind in ('fish','dry','shell'):
            for i in range(3):
                x=(i-1)*.96
                with at(x,y,.05,rx=.13):
                    for a in (-.43,.43): rbox('foam',a-.03,a+.03,0,.2,-.4,.4,bev=.012,col=(.93,.95,.97))
                    for a in (-.4,.4): rbox('foam',-.45,.45,0,.2,a-.03,a+.03,bev=.012,col=(.93,.95,.97))
                    rbox('foam',-.42,.42,0,.13,-.38,.38,bev=.01,col=(.80,.90,.97),sub=.3)
                    for q in range(0 if LITE else 12): cb('foam',rnd(-.37,.37),.135,rnd(-.34,.34),rnd(.05,.09),.05,rnd(.05,.09),bev=0,col=(.88,.95,1))
                    if kind=='shell':
                        for q in range(16):
                            a,b_=rnd(-.33,.33),rnd(-.3,.3); cc=random.choice([(.86,.45,.33),(.95,.80,.62),(.55,.42,.40)]); sphere('plastic',(a,.17,b_),.055,8,col=jit(cc,.1),sq=(1.1,.6,.9))
                        for q in range(4): tube('plastic',[(rnd(-.05,.05)+.12*math.cos(t)+(q-1.5)*.2,.18+.02*math.sin(t*3),.12*math.sin(t)-.1) for t in np.linspace(.2,3.6,7)],.03,6,col=(.93,.38,.22))
                    else:
                        cc=[(.62,.72,.84),(.90,.42,.34),(.78,.80,.74)][i] if kind=='fish' else (.80,.58,.34)
                        for q in range(5): fishm(-.02+rnd(-.03,.03),.18,-.29+q*.145,rnd(-.12,.12)+(math.pi if q%2 else 0),rnd(.66,.78),jit(cc,.08))
                with at(x+.25,y+.2,.47,rx=-.2): sign('p%d'%((i+k)%8),.26,.195,.008,y=.1); cb('wood',0,.1,0,.28,.21,.012,bev=.003,col=(.7,.55,.4))
        elif kind=='veg':
            for i in range(4):
                x=(i-1.5)*.73
                with at(x,y,.05,rx=.16):
                    for a in (-.33,.33): rbox('wood',a-.015,a+.015,0,.2,-.4,.4,bev=.005,col=(.85,.68,.48))
                    for a in (-.4,.4): rbox('wood',-.34,.34,0,.2,a-.015,a+.015,bev=.005,col=(.85,.68,.48))
                    rbox('wood',-.32,.32,0,.04,-.39,.39,bev=.004,col=(.5,.38,.26))
                    cc=[(.86,.14,.12),(.96,.58,.10),(.48,.68,.18),(.95,.80,.20)][i]
                    for u in range(4):
                        for v in range(0 if LITE else 5): sphere('plastic',(-.24+u*.16+rnd(-.01,.01),.12+rnd(0,.02),-.31+v*.155),.078,8,col=jit(cc,.08))
                    if LITE: rbox('plastic',-.32,.32,.04,.17,-.39,.39,bev=.03,col=cc)
                    for u in range(3):
                        for v in range(3): sphere('plastic',(-.16+u*.16,.235,-.2+v*.17),.078,8,col=jit(cc,.08))
                with at(x,y+.2,.47,rx=-.2): sign('p%d'%((i+2)%8),.24,.18,.008,y=.1); cb('wood',0,.1,0,.26,.195,.012,bev=.003,col=(.7,.55,.4))
        elif kind=='ramune':
            rbox('paint_cont',-1.3,.2,y,y+.32,-.38,.38,bev=.03,col=(.20,.50,.66)); rbox('foam',-1.24,.14,y+.2,y+.33,-.32,.32,bev=.01,col=(.72,.90,.97),sub=.3)
            for i in range(9):
                for j in range(3): lathe('plastic',[(0,0),(.045,0),(.048,.12),(.028,.17),(.034,.21),(.02,.24),(.02,.27),(0,.27)],9,col=jit((.45,.80,.82),.08),cx=-1.1+i*.14,cz=0,smooth=.5) if False else None
            for i in range(8):
                for j in range(2 if LITE else 3):
                    with at(-1.1+i*.155,y+.24,-.2+j*.2,rx=rnd(-.15,.15),rz=rnd(-.15,.15)): lathe('plastic',[(0,0),(.045,0),(.048,.13),(.028,.18),(.035,.22),(.02,.25),(.02,.28),(0,.285)],8,col=jit((.42,.80,.80),.08)); cyl('plastic',.024,.28,.31,8,.004,col=(.2,.45,.75))
            for i in range(3):
                for j in range(2): lathe('plastic',[(0,0),(.09,0),(.13,.24),(.135,.25),(0,.25)],12,col=[(.93,.3,.35),(.98,.85,.3),(.4,.75,.45)][i],cx=.55+i*.33,cz=-.18+j*.36) if False else None
            for i in range(3):
                with at(.55+i*.33,y,.12): lathe('plastic',[(0,0),(.085,0),(.12,.22),(.125,.23),(0,.23)],12,col=(.97,.95,.9)); sphere('foam',(0,.27,0),.125,10,col=[(.96,.45,.50),(.99,.88,.40),(.50,.82,.62)][i],sq=(1,.95,1))
            with at(-.55,y,.40): sign('p2',.26,.195,.01,y=.17)
        else:
            for i in range(5):
                with at(-1.15+i*.575,y,rnd(-.1,.1)): rbox('wood',-.18,.18,0,.05,-.18,.18,bev=.01,col=(.45,.32,.24)); lantern(0,.29,0,.95)
            for i in range(4): lantern(-1.2+i*.8,2.55,-d/2-.4,.85)
        with at(w/2-.35,y,-.36): rbox('steel',-.16,.16,0,.08,-.13,.13,bev=.02,col=(.32,.45,.42)); cyl('steel',.03,.08,.2,8,.005,col=STEEL); cyl('steel',.15,.2,.225,14,.006,col=(.85,.87,.88)); 
        for q in range(2):      # 裏の丸いす・バケツ
            with at(-.7+q*1.3,0,-d/2-.62): cyl('wood',.17,.42,.47,12,.01,col=(.78,.6,.42)); [tube('wood',[(.12*math.cos(t),.42,.12*math.sin(t)),(.17*math.cos(t),0,.17*math.sin(t))],.018,5,col=(.6,.45,.32)) for t in (.7,2.27,3.84,5.4)]
ST_=[(-30.5,-4.5,False),(-36,6.5,True),(-20,2.5,True),(-9,-6.5,True),(-16.5,12.5,False),(-4.5,7.5,False)]
for i,(x,z,a) in enumerate(ST_): stall(x,z,a,i)
with at(yaw=math.pi):
    for i,(x,z,a) in enumerate(ST_): stall(x,z,a,(i+3))
# ================= 木箱・魚箱 =================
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
def fishbox(b,v):
    (x0,y0,z0),(x1,y1,z1)=b['a'],b['b']
    with at((x0+x1)/2,y0,(z0+z1)/2):
        for i in range(3):
            x=-.6+i*.6
            for l in range(2):
                y=l*.27; col=[(.92,.95,.97),(.35,.62,.80),(.93,.93,.90)][(i+v)%3]
                rbox('foam',x-.285,x+.285,y+.005,y+.06,-.585,.585,bev=.02,col=col)
                for a in (-.27,.27): rbox('foam',x+a-.022,x+a+.022,y+.04,y+.265,-.585,.585,bev=.015,col=col)
                for a in (-.565,.565): rbox('foam',x-.285,x+.285,y+.04,y+.265,a-.022,a+.022,bev=.015,col=col); cb('foam',x,y+.17,a*1.045,.16,.05,.02,bev=.008,col=tuple(k*.6 for k in col))
            if (i+v)%3!=2:
                rbox('foam',x-.25,x+.25,.4,.47,-.54,.54,bev=.01,col=(.82,.92,.98),sub=.3)
                for q in range(6): fishm(x+rnd(-.02,.02),.50,-.44+q*.175,rnd(-.2,.2)+(math.pi if q%2 else 0),rnd(.5,.58),jit((.60,.70,.80),.1))
            else: rbox('foam',x-.29,x+.29,.5,.55,-.59,.59,bev=.02,col=(.96,.97,.98)); tube('rope',[(x-.29,.3,.2),(x-.295,.555,.2),(x+.295,.555,.2),(x+.29,.3,.2)],.012,4,col=(.2,.45,.7))
v=0
for b in SOL:
    if b['mat']=='wood_crate': crate(b,v); v+=1
for b in SOL:
    if b['mat']=='wood' and abs((b['b'][1]-b['a'][1])-.55)<.01: fishbox(b,v); v+=1
# ================= 入り江の板橋 =================
for s in (1,-1):
    with at(-20*s,0,-5*s,0 if s>0 else math.pi):
        for i in range(17): z=-2+i*.2355; rbox('wood',-1.5+rnd(-.05,.03),1.5+rnd(-.03,.05),D-.07,D,z,z+.22,bev=.014,col=jit((.90,.78,.64),.12),sub=1.0)
        for x in (-1.15,1.15): rbox('wood',x-.09,x+.09,D-.27,D-.07,-2.1,2.1,bev=.02,col=(.5,.42,.34),sub=1)
        for x in (-1.42,1.42):
            for z in (-1.8,0,1.8): cyl('wood',.07,-2.6,D+.02,8,.01,col=(.5,.42,.33),cx=x*1.06,cz=z)
# ================= 街灯・やぐら =================
for (x,z) in L['poles']:
    for s in (1,-1):
        with at(x*s,D,z*s):
            lathe('steel',[(0,0),(.2,0),(.2,.06),(.14,.12),(.12,.4),(.15,.45),(.10,.52),(.075,1.0),(.06,4.6),(.09,4.66),(.09,4.74),(.05,4.8),(0,4.8)],12,col=TEAL)
            w=math.atan2(z*s,-x*s)
            for q in (0,math.pi):
                with at(yaw=q+ (0 if abs(z)>12.5 else math.pi/2)):
                    tube('steel',[(0,4.55,0),(.18,4.85,0),(.42,4.98,0),(.62,4.9,0),(.66,4.78,0)],.028,7,col=TEAL)
                    with at(.66,4.45,0): lathe('steel',[(0,.36),(.05,.34),(.08,.28),(.24,.2),(.25,.17)],14,col=TEAL); sphere('lamp',(0,.1,0),.13,12); 
for s in (1,-1):
    for (tx,zz) in ((-22,-17.5),(-22,17.5)):
        with at(tx*s,-2.6,zz*s):
            rbox('paint_pave',-.55,.55,-1,2.5,-.55,.55,bev=.05,col=(.66,.64,.6),sub=1)
            for a in (-.27,.27):
                for c in (-.27,.27): rbox('steel',a-.04,a+.04,2.4,12.3,c-.04,c+.04,bev=.01,col=(.80,.84,.86),sub=2)
            for i in range(11):
                y=2.6+i*.86
                for q in range(4):
                    with at(yaw=q*math.pi/2): tube('steel',[(-.27,y,.27),(.27,y+.86,.27)],.02,5,col=(.80,.84,.86)); tube('steel',[(-.27,y,.27),(.27,y,.27)],.016,4,col=(.80,.84,.86))
    X=-22*s
    for a in (-.27,.27):
        for y in (8.35,9.55): rbox('steel',X+a-.045,X+a+.045,y-.045,y+.045,-17.6,17.6,bev=.01,col=(.80,.84,.86),sub=3)
        for i in range(29):
            z=-17.4+i*1.2; up=i%2
            tube('steel',[(X+a,8.35 if up else 9.55,z),(X+a,9.55 if up else 8.35,z+1.2)],.024,5,col=(.80,.84,.86))
    for i in range(30):
        z=-17.4+i*1.2
        for y in (8.35,9.55): tube('steel',[(X-.27,y,z),(X+.27,y,z)],.018,4,col=(.80,.84,.86))
    for (z,w,k,k2) in ((0,4.8,'main','main'),(-8.6,3.6,'park' ,'pink' if s>0 else 'green'),(8.6,3.6,'green' if s>0 else 'pink','water')):
        with at(X,7.45,z,math.pi/2):
            h=w/4; rbox('steel',-w/2-.08,w/2+.08,-h/2-.08,h/2+.08,-.09,.09,bev=.03,col=DARK); sign(k,w,h,.095); 
            with at(yaw=math.pi): sign(k2,w,h,.095)
            for x in (-w*.38,w*.38): tube('steel',[(x,h/2,0),(x,.9,0)],.03,6,col=DARK); [ (tube('steel',[(x,h/2+.05,0),(x,h/2+.16,q*.42)],.015,5,col=DARK), sphere('lamp',(x,h/2+.13,q*.44),.07,8)) for q in (-1,1)]
    for z in (-13,-4.4,4.4,13):   # 投光器
        with at(X,8.2,z): cb('steel',0,-.15,0,.34,.24,.4,bev=.04,col=DARK); cb('lamp',0,-.28,0,.26,.03,.32,bev=.01)
# ================= 三角旗とちょうちんの列 =================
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
T=D+4.75
for s in (1,-1):
    for (p,q,k) in (((-40,-13),(-26,-13),'flag'),((-26,-13),(-14,-14),'flag'),((-40,13),(-26,16),'flag'),((-26,16),(-14,14),'flag'),((-40,-13),(-40,13),'lan'),((-52,-10),(-40,-13),'flag'),((-52,10),(-40,13),'flag')):
        rope((p[0]*s,p[1]*s),(q[0]*s,q[1]*s),T,T,.55,k)
    rope((-14*s,-14*s),(0,0),T,7.55,.6,'lan'); rope((-14*s,14*s),(0,0),T,7.55,.6,'flag')
    rope((-14*s,-14*s),(14*s,-14*s),T,T,.9,'flag')
# ================= 小物(床に平らか、壁にそうもの) =================
def coil(x,z,y=D):
    with at(x,y,z): tube('rope',[((.34-.02*t)*math.cos(t),.03+.05*(int(t/6.283)%3)+.0,(.34-.02*t)*math.sin(t)) for t in np.linspace(0,18.8,60)],.028,5,col=(.76,.66,.46))
def ring(x,y,z,yaw):
    with at(x,y,z,yaw):
        torus('plastic',.27,.07,20,8,col=(.93,.30,.14))
        for i in range(4): a=i*math.pi/2+.78; 
        for i in range(4):
            a=i*math.pi/2+.78
            with at(rz=a): tube('plastic',[(.27+.078*math.cos(t),0,.078*math.sin(t)) for t in np.linspace(0,6.283,9)],.022,5,col=(.97,.96,.92))
for s in (1,-1):
    with at(yaw=0 if s>0 else math.pi):
        for x,z in ((-38.8,-11.6),(-27.6,-11.9),(-15.2,-7.9),(-25,14.8),(-3,12.6),(-51.6,8.8)): coil(x,z)
        ring(-27,2.5,12.1,0); ring(-44.9,2.6,-5.2,math.pi/2); ring(-22.92,2.4,11.2,math.pi/2)
        for i,(x,y,z,yw) in enumerate(((-29.6,2.35,12.045,0),(-28.5,2.35,12.045,0),(-24.6,2.35,12.045,0),(-31.045,2.35,8,-math.pi/2),(-44.955,2.6,4.6,math.pi/2),(-44.955,2.6,5.7,math.pi/2),(-1.6,2.1,2.645,0),(1.7,2.1,2.645,0))):
            with at(x,y,z,yw): sign('po%d'%(i%3+1),.8,1.2,.03); rbox('wood',-.45,.45,-.65,.65,-.01,.022,bev=.01,col=(.42,.31,.23))
        with at(-26.4,2.9,4.94,math.pi): sign('park',2.6,.65,.04); rbox('steel',-1.36,1.36,-.38,.38,-.02,.03,bev=.015,col=DARK)
        # 雨どい・配管・換気扇
        for x,z,yw in ((-30.6,4.93,math.pi),(-45.0+.05,-6.0,math.pi/2)):
            with at(x,0,z,yw): tube('steel',[(0,D+.05,.06),(0,3.4,.06)],.05,8,col=(.55,.60,.62)); [cb('steel',0,y,.05,.16,.04,.1,bev=.008,col=DARK) for y in (1.6,2.6)]
        # 排水のふた・マンホール
        for x,z in ((-34,-3),(-16,-10.6),(-10,1.0)):
            with at(x,D,z): cyl('checker',.36,-.02,.022,18,.006,col=(.62,.62,.62)); torus and None
        # 係留した漁船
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
boat(-30,-16.2,.05,(.10,.34,.52),'fish'); boat(30,16.2,math.pi+.05,(.74,.20,.14),'fish'); boat(-46,13.4,math.pi-.04,(.16,.46,.40),'shell'); boat(46,-13.4,-.04,(.86,.58,.14),'shell'); boat(-7,-18.4,-.1,(.74,.20,.14),'dry'); boat(8,18.6,math.pi-.08,(.10,.34,.52),'dry')
for x,z in ((-36,-22),(-12,-24),(20,-23),(40,-21),(-40,22),(-10,24),(14,25),(38,23)):      # 浮標
    with at(x,-.15,z,0,rz=rnd(-.12,.12)): lathe('plastic',[(0,-.4),(.5,-.3),(.6,0),(.5,.25),(.16,.5),(.10,1.5),(0,1.52)],14,col=(.92,.36,.12)); sphere('lamp',(0,1.62,0),.12,8); cb('plastic',0,1.05,0,.5,.3,.5,bev=.05,col=(.97,.95,.9))
# かもめ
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
for i,(x,y,z) in enumerate(((-22,9.63,-6),(22,9.63,4),(-26,6.05,-13),(14,6.05,14),(-53.7,9.07,3),(53.7,9.07,-4),(.3,8.33,.2))): gull(x,y,z,rnd(0,6))
for i in range(3 if LITE else 9): gull(rnd(-45,45),rnd(11,18),rnd(-28,28),rnd(0,6),True)
# ================= 遠くの港町 =================
FAR[0]=True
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
random.seed(5)
quay=(.60,.58,.55)
for sz in (-1,1):
    rbox('paint_pave',-120,120,-4,.8,min(sz*50,sz*90),max(sz*50,sz*90),bev=.1,col=quay,sub=30,skip='y',uv=8)
    x=-104
    while x<104:
        w=rnd(14,22); ware(x+w/2,sz*rnd(60,66),w,rnd(10,14),rnd(7,11.5),random.choice([(.74,.40,.30),(.82,.78,.70),(.62,.70,.72),(.78,.62,.44),(.56,.60,.56)])); x+=w+rnd(3,7)
    for i in range(12): x=-100+i*18+rnd(-3,3); cyl('steel',.12,.8,7,6,.02,col=DARK,cx=x,cz=sz*51.5); sphere('lamp',(x,7.1,sz*51.5),.3,6)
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
for i,(x,sz) in enumerate(((-62,1),(-10,1),(48,1),(-34,-1),(26,-1),(74,-1))): crane(x,sz*55,[(.80,.34,.14),(.22,.42,.56)][i%2],0 if sz<0 else math.pi)
# 灯台と防波堤
for s in (-1,1):
    with at(s*92,0,0):
        rbox('paint_pave',-3,3,-4,1.6,-46,46,bev=.2,col=(.62,.60,.57),sub=20,skip='y',uv=7)
        for i in range(16 if LITE else 46):
            with at(-s*rnd(3.2,5.5),rnd(-.6,.5),-45+i*2,rnd(0,6),rx=rnd(0,3),rz=rnd(0,3)):
                for d_ in ((1,1,1),(-1,-1,1),(-1,1,-1),(1,-1,-1)): tube('paint_pave',[(0,0,0),tuple(k*.85 for k in d_)],.36,6,col=(.62,.61,.58))
        with at(0,1.6,s*30): lathe('paint_cont',[(0,0),(2.6,0),(2.6,.6),(1.9,.9),(1.5,8),(1.9,8.2),(1.9,8.5),(0,8.5)],18,col=(.95,.94,.92)); lathe('paint_cont',[(1.76,3),(1.68,4.6)],18,col=(.82,.18,.14)); lathe('lamp',[(0,8.5),(.95,8.5),(.95,10),(0,10)],12); lathe('roofT',[(1.4,10),(1.3,10.2),(0,11.4)],14,col=(.82,.18,.14)); torus and None
# 山なみ
r=np.random.default_rng(4)
for ring_,(rad,hh,cc) in enumerate(((210,26,(.62,.78,.66)),(330,58,(.55,.70,.78)))):
    n=140; P=[];N=[];U=[]; ph=r.random(6)*6
    prof=[max(.02,.45+.3*math.sin(a*3+ph[0])+.22*math.sin(a*7+ph[1])+.12*math.sin(a*17+ph[2])+.06*math.sin(a*41+ph[3]))*(abs(math.sin(a))**.7*.9+.1) for a in np.linspace(0,2*math.pi,n+1)]
    prof[-1]=prof[0]
    for j in range(7):
        v=j/6
        for i,a in enumerate(np.linspace(0,2*math.pi,n+1)):
            q=rad+v*46+4*math.sin(a*23+j*2); y=-2+hh*prof[i]*math.sin(v*math.pi/2)*(1+.10*math.sin(a*61+j*1.7)*(1 if 0<j<6 else 0)); P.append((q*math.cos(a),y,q*math.sin(a))); N.append((-math.cos(a)*.7,.72+.25*math.sin(a*37+j),-math.sin(a)*.7)); U.append((a*rad/9,v*6))
    grid('hill',P,N,U,n,6,col=cc)
FAR[0]=False

# ================= 光を焼いて GLB にする =================
MAT=dict(paint_pave=('conc',.9,0,0),paint_block=('block',.9,0,0),paint_cont=('metal',.55,.1,0),wood=('wood',.85,0,0),rust=('rust',.8,.2,0),steel=('steel',.42,.55,0),checker=('checker',.6,.4,0),hazard=('hazard',.75,0,0),
  cloth=('cloth',.9,0,1),plastic=(None,.38,0,0),foam=(None,.6,0,0),rubber=(None,.85,0,0),rope=(None,.95,0,1),lamp=(None,.4,0,0),wire=(None,.6,0,0),glass=(None,.08,.3,0),sign=('sign',.6,0,0),signglow=('sign',.7,0,0),roofT=('metal',.6,.05,0),hill=('hill',1,0,1))
for g in geo.values():
    for k in 'p n uv c i'.split(): g[k]=np.concatenate(g[k])
tot=sum(len(g['i']) for g in geo.values()); print('tris',tot,'verts',sum(g['k'] for g in geo.values())); print({k:len(g['i']) for k,g in sorted(geo.items(),key=lambda t:-len(t[1]['i']))})
near=[k for k in geo if not k.startswith('far_') and k not in('wire',)]; bake=[k for k in near if k not in('glass','lamp')]
TEXC=dict(paint_pave=.30,paint_block=.33,wood=.24,rust=.13,steel=.35,checker=.10,hazard=.25,cloth=.75,paint_cont=.8,roofT=.8,sign=.4,signglow=.5)
T=np.concatenate([geo[k]['p'][geo[k]['i']].reshape(-1,9) for k in near]); A=np.concatenate([geo[k]['c'][geo[k]['i'][:,0]]**2.2*TEXC.get(k,.7) for k in near])
sun=np.array((.55,.62,-.56)); 
import re
ih=open('/home/claude/g4/index.html').read()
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
import os
def tex(f):
    if f not in tid: im.append(dict(bufferView=ab(open('tex/'+f,'rb').read()),mimeType='image/webp')); tx.append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(im)-1)))); tid[f]=len(tx)-1
    return dict(index=tid[f])
mid={}
def mat(k):
    if k in mid: return mid[k]
    t,r,m,ds=MAT[k]; pb=dict(roughnessFactor=r,metallicFactor=m); M=dict(name={'signglow':'signB','roofT':'roof'}.get(k,k),pbrMetallicRoughness=pb,doubleSided=bool(ds))
    if t:
        pb['baseColorTexture']=tex(t+'_c.webp')
        if os.path.exists(f'tex/{t}_r.webp'): pb['metallicRoughnessTexture']=tex(t+'_r.webp'); pb['roughnessFactor']=1; pb['metallicFactor']=1 if t in('steel','checker','rust') else m
        if os.path.exists(f'tex/{t}_n.webp'): M['normalTexture']=tex(t+'_n.webp')
    if k=='lamp': M['emissiveFactor']=[1,.86,.62]
    if k=='signglow': M['emissiveFactor']=[.55,.45,.35]; M['emissiveTexture']=tex('sign_c.webp')
    mt.append(M); mid[k]=len(mt)-1; return mid[k]
for k,g in geo.items():
    q=k.replace('far_',''); n=g['k']; gi=g.get('gi',np.full((n,3),.5)); c8=lambda a:(np.clip(np.hstack([a,np.ones((n,1))]),0,1)*255+.5).astype(np.uint8)
    at_=dict(POSITION=aa(g['p'].astype(np.float32),5126,'VEC3',mm=True),NORMAL=aa(g['n'].astype(np.float32),5126,'VEC3'),TEXCOORD_0=aa(g['uv'].astype(np.float32),5126,'VEC2'),COLOR_0=aa(c8(g['c']**(1.25 if q in ('paint_pave','paint_block','wood','hazard','checker','rust') else 2.1)),5121,'VEC4',True),_GI=aa(c8(gi),5121,'VEC4',True))
    ms.append(dict(name=k,primitives=[dict(attributes=at_,indices=aa(g['i'].astype(np.uint32).reshape(-1),5125,'SCALAR',t=34963),material=mat(q))])); nd.append(dict(name=('far_' if k.startswith('far_') else 'vis_')+q,mesh=len(ms)-1))
# 当たり判定は初版と同じ箱と坂
cp=[];ci=[]
FA=[[(1,0,0),(1,1,0),(1,1,1),(1,0,1)],[(0,0,1),(0,1,1),(0,1,0),(0,0,0)],[(0,1,0),(0,1,1),(1,1,1),(1,1,0)],[(0,0,0),(1,0,0),(1,0,1),(0,0,1)],[(1,0,1),(1,1,1),(0,1,1),(0,0,1)],[(0,0,0),(0,1,0),(1,1,0),(1,0,0)]]
for b in SOL:
    if b['mat'].startswith('far'): continue
    for f in FA: k=len(cp); cp+=[[b['b'][q] if v[q] else b['a'][q] for q in range(3)] for v in f]; ci+=[k,k+1,k+2,k,k+2,k+3]
for w in wedges:
    (x0,y0,z0),(x1,y1,z1)=w['a'],w['b']; hi,lo=(x1,x0) if w['up']=='+x' else (x0,x1); k=len(cp); cp+=[(lo,y0,z0),(hi,y0,z0),(hi,y1,z0),(lo,y0,z1),(hi,y0,z1),(hi,y1,z1)]; ci+=[k+q for q in (0,1,2,3,5,4,0,2,5,0,5,3,1,4,5,1,5,2,0,3,4,0,4,1)]
_C=np.array(cp,float); _I=np.array(ci).reshape(-1,3); _nb=(6*4)*len([b for b in (boxes if 'SOL' not in globals() else SOL) if not str(b.get('mat','')).startswith('far')])   # 面を外向きにそろえる
_o=np.where(_I[:,0]<_nb,_I[:,0]//24,10**6+(_I[:,0]-_nb)//6); _ce={int(k):_C[np.unique(_I[_o==k])].mean(0) for k in np.unique(_o)}
for _k in range(len(_I)):
    a_,b_,c_=_C[_I[_k]]; 
    if np.dot(np.cross(b_-a_,c_-a_),a_-_ce[int(_o[_k])])<0: _I[_k]=_I[_k][[0,2,1]]
ci=_I.reshape(-1).tolist()
mt.append(dict(name='col')); ms.append(dict(name='turf_col',primitives=[dict(attributes=dict(POSITION=aa(np.array(cp,np.float32),5126,'VEC3',mm=True)),indices=aa(np.array(ci,np.uint32),5125,'SCALAR',t=34963),material=len(mt)-1)])); nd.append(dict(name='turf_col',mesh=len(ms)-1))
nd.append(dict(name='turf_shiomachi',children=list(range(len(nd)))))
gl=dict(asset=dict(version='2.0',generator='market.py'),extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'],scene=0,scenes=[dict(nodes=[len(nd)-1])],nodes=nd,meshes=ms,materials=mt,textures=tx,images=im,samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(buf))])
while len(buf)%4: buf.append(0)
gl['buffers'][0]['byteLength']=len(buf); js=json.dumps(gl,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x4E4942)+bytes(buf)); print('bytes',len(buf),'col',len(ci)//3)
