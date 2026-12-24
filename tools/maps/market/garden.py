# 水上ガーデン: まん中に大きな木の広場(4方向の坂)、輪になった遊歩道、生け垣、見晴らし台、温室
from stagekit import *
random.seed(33); P=1.2; STONE=(.92,.89,.82); HG=(.78,1.0,.62); WHITE=(.94,.95,.93); COPPER=(.24,.50,.44)
def deck(x0,x1,z0,z1,kind='deck',mirror=True): B(x0,x1,-.2,P,z0,z1,kind,mirror=mirror)
deck(-50,-39,-10,10); deck(-39,-20,-15,15,'lawn'); deck(-13,0,-9,9,'plaza'); deck(-9,0,-13,13,'plaza2')
deck(-20,-13,-2.6,2.6,'bridge')                                          # 中央への橋
deck(-20,0,14.5,18.5,'walk'); deck(0,20,14.5,18.5,'walk')                # 輪になる遊歩道
B(-2.2,2.2,P-.3,P,13,14.5,'plank')                                      # 遊歩道から広場へ
B(-50,-43,P,4.0,-5.5,5.5,'high',STONE); W(-43,-38.5,P,4.0,-3,3,'-x',STONE)
B(-50,-43,4.0,4.6,-5.6,-5.4,'rail'); B(-50,-43,4.0,4.6,5.4,5.6,'rail')
# まん中の広場
B(-4,4,P,3.2,-4,4,'mid',STONE,mirror=False); W(-7.6,-4,P,3.2,-1.7,1.7,'+x',STONE); W(-1.7,1.7,P,3.2,-7.6,-4,'+z',STONE)
B(-1.0,1.0,3.2,3.95,-1.0,1.0,'planter',mirror=False); B(-.45,.45,3.95,8.5,-.45,.45,'trunk',mirror=False)
# 芝生の庭: 見晴らし台、温室、生け垣
B(-36,-28,P,3.5,7,13,'high',STONE); W(-28,-23.6,P,3.5,8,12,'-x',STONE)
B(-34,-26,P,3.9,-13.2,-8.2,'green'); W(-37.6,-34,P,3.9,-12.2,-9.2,'+x',STONE,kind='x')
for x0,x1,z0,z1 in ((-33,-28.5,3.6,4.6),(-28.5,-27.5,1.6,4.6),(-24.5,-23.5,-6.6,-2.6),(-27.5,-23.5,-3.6,-2.6),(-36.5,-35.5,-4.6,-1.0),(-22.4,-21.4,3.4,6.8),(-23.6,-22.6,-13.6,-10.4)): B(x0,x1,P,P+1.35,z0,z1,'hedge')
for x0,x1,z0,z1 in ((-11.8,-10.8,4.2,7.8),(-8.6,-5.2,-8.0,-7.0),(-11.6,-10.6,-8.2,-5.0),(-7.6,-6.6,9.4,12.2)): B(x0,x1,P,P+1.35,z0,z1,'hedge')
for x,z in ((-31.8,-1.0),(-20.9,-8.0),(-8.8,3.4),(-37.6,5.6),(-15,17.6),(-6,15.4),(9,17.6)): B(x-1.1,x+1.1,P,P+.5,z-.55,z+.55,'bed')
for x,z in ((-25.6,6.0),(-36.6,-6.6),(-3.4,11.2),(-12.2,1.9),(-12.2,-1.9)): B(x-.5,x+.5,P,P+1.7,z-.5,z+.5,'topi')
for x in (-17.5,-12.5,-7.5,-2.5,2.5,7.5,12.5,17.5):
    for z in (14.75,18.25): B(x-.12,x+.12,P,P+2.9,z-.12,z+.12,'post')
for x,z in ((-10.2,16.5),(5.2,16.0)): B(x-.9,x+.9,P,P+1.15,z-.5,z+.5,'crate2')
TR=[(-38,12.6),(-22,13.6),(-38,-12.8),(-21.4,-14)]
for x,z in TR: B(x-.35,x+.35,P,P+4,z-.35,z+.35,'tree')
# ================= 床 =================
allc=[(b['a'][0],b['b'][0],b['a'][2],b['b'][2],P) for b in boxes if b['kind'] in ('deck','lawn','plaza','plaza2','bridge','walk')]
for b in boxes:
    k=b['kind']; (x0,_,z0),(x1,_,z1)=b['a'],b['b']
    if k in ('deck','lawn','plaza','plaza2'): rbox('paint_pave',x0,x1,-.2,P,z0,z1,bev=.03,col=(.92,.88,.80),sub=1.0,skip='y',off=(0,0))
    if k=='bridge':
        for i in range(int((x1-x0)/.25)): x=x0+i*.25; rbox('wood',x+.01,x+.24,P-.08,P,z0-.1,z1+.1,bev=.014,col=jit((.92,.80,.64),.1),sub=1.0,skip='y')
        for z in (z0+.3,z1-.3,0): rbox('wood',x0,x1,P-.38,P-.08,z-.12,z+.12,bev=.02,col=(.5,.4,.32),sub=2)
        for z in (z0-.05,z1+.05):
            rbox('paint_cont',x0,x1,P-.3,P+.16,z-.08,z+.08,bev=.03,col=WHITE,sub=1.5); n=5
            for i in range(n+1): x=x0+.2+i*(x1-x0-.4)/n; cyl('paint_cont',.07,P,P+.62,8,.02,col=WHITE,cx=x,cz=z); sphere('paint_cont',(x,P+.68,z),.095,9,col=WHITE)
            tube('rope',[(x0+.2+(x1-x0-.4)*t,P+.55-.13*math.sin(math.pi*n*t)**2,z) for t in np.linspace(0,1,21)],.03,5,col=(.86,.80,.68))
    if k=='walk':
        for i in range(int((x1-x0)/.25)): x=x0+i*.25; rbox('wood',x+.01,x+.24,P-.08,P,z0,z1,bev=.014,col=jit((.88,.76,.62),.1),sub=1.3,skip='y')
        for z in (z0+.4,(z0+z1)/2,z1-.4): rbox('wood',x0,x1,P-.4,P-.08,z-.12,z+.12,bev=.02,col=(.5,.4,.32),sub=2)
        for z in (z0+.06,z1-.06): rbox('wood',x0,x1,P-.02,P+.09,z-.07,z+.07,bev=.02,col=(.72,.58,.44),sub=2)
        for i in range(int((x1-x0)/3.4)+1):
            for z in (z0+.4,z1-.4): cyl('wood',.15,-3.2,P-.2,9,.02,col=(.48,.40,.33),cx=min(x0+1+i*3.4,x1-.6),cz=z)
def top(m,x0,x1,z0,z1,col,h=.016,uv=None,off=(0,0)): rbox(m,x0,x1,P-.02,P+h,z0,z1,bev=.006,col=col,sub=1.0,skip='y',uv=uv,off=off)
CB=(.78,.74,.67)
def frame(x0,x1,z0,z1,w=.11,h=.05):
    for z in (z0,z1): rbox('paint_pave',x0-w,x1+w,P-.02,P+h,z-w,z+w,bev=.02,col=CB,sub=1.4,skip='y')
    for x in (x0,x1): rbox('paint_pave',x-w,x+w,P-.02,P+h,z0,z1,bev=.02,col=CB,sub=1.4,skip='y')
GR=(.86,1.0,.62)
def tufts(x0,x1,z0,z1,n):
    for i in range(int(n*(.4 if LITE else 1))):
        x,z=rnd(x0,x1),rnd(z0,z1); a=rnd(0,3.1); h=rnd(.10,.2); w=rnd(.16,.28); dx,dz=math.cos(a)*w,math.sin(a)*w; quad('blade',[(x-dx,P+h,z-dz),(x+dx,P+h,z+dz),(x+dx,P-.02,z+dz),(x-dx,P-.02,z-dz)],[(0,0),(1,0),(1,1),(0,1)],col=jit((.80,.95,.62),.12))
for s in (1,-1):
    with at(yaw=0 if s>0 else math.pi):
        # 芝生と小道
        for (x0,x1,z0,z1) in ((-38.4,-20.6,3.1,14.4),(-38.4,-20.6,-14.4,-3.1)): top('grass',x0,x1,z0,z1,GR,.03); frame(x0,x1,z0,z1); tufts(x0+.3,x1-.3,z0+.3,z1-.3,120)
        top('paint_block',-39,-13.2,-2.4,2.4,(.98,.90,.78),uv=1.8) if False else top('paint_block',-39,-20.1,-2.7,2.7,(.98,.90,.78),uv=1.8)
        top('paint_block',-49.6,-39.4,-9.5,9.5,(.98,.92,.82))
        for z in (-14.75,14.75): top('paint_block',-38.9,-20.1,z-.2,z+.2,(.9,.86,.78))
        for r in range(5): # 飛び石
            for (cx,cz,dx,dz) in ((-24.4,3.6,.5,1.35),(-30.6,-3.8,-.3,-1.1)):
                with at(cx+dx*r+rnd(-.12,.12),P,cz+dz*r,rnd(0,6)): lathe('paint_pave',[(.42,0),(.42,.035),(.38,.05),(0,.052)],9,col=(.80,.77,.71))
# 広場の丸い石畳
def disc(r0,r1,h,col,n=48,m='paint_block',sg=1):
    P_=[];N=[];U=[];k=max(1,int((r1-r0)/.9))
    for j in range(k+1):
        r=r0+(r1-r0)*j/k
        for i in range(n+1): a=6.28318*i/n; P_.append((r*math.cos(a),P+h,r*math.sin(a)));N.append((0,1,0));U.append((a*(r0+r1)/2/2.4,r/2.4))
    grid(m,P_,N,U,n,k,col)
disc(3.9,8.6,.018,(.98,.90,.78)); disc(8.6,8.95,.032,CB,m='paint_pave'); disc(8.95,11.0,.014,(.90,.84,.76)) 
for i in range(8):
    a=i*math.pi/4+math.pi/8; 
    with at(0,0,0,a): rbox('paint_cont',5.6,7.6,P,P+.026,-.35,.35,bev=.005,col=(.30,.56,.50),skip='y') if False else None
edges_of(allc,tire=False,pile=False,board=False,curb='paint_pave')
for b in of('high'): block(b,(.90,.87,.80))
for w in wedges: ramp(w,'paint_block','paint_pave',None,True)
for b in of('mid'): block(b,(.92,.89,.82)); rbox('paint_block',-3.4,3.4,3.18,3.218,-3.4,3.4,bev=.006,col=(.98,.90,.78),sub=1,skip='y',uv=1.8)
def balus(x0,z0,x1,z1,y,h=.62):
    ln=math.hypot(x1-x0,z1-z0); yaw=-math.atan2(z1-z0,x1-x0)
    with at(x0,y,z0,yaw):
        rbox('paint_pave',0,ln,h-.1,h,-.1,.1,bev=.03,col=(.93,.90,.84),sub=1.5); rbox('paint_pave',0,ln,0,.08,-.1,.1,bev=.02,col=(.93,.90,.84),sub=1.5); n=int(ln/.42)
        for i in range(n): lathe('paint_pave',[(.05,.08),(.075,.2),(.045,.36),(.06,h-.1)],7,col=(.93,.90,.84),cx=(i+.5)*ln/n,cz=0)
for s in (1,-1):
    tc=(.95,.18,.45) if s>0 else (.10,.62,.55)
    with at(yaw=0 if s>0 else math.pi):
        for z in (-5.5,5.5): balus(-50,z,-43,z,4.0)
        for z in (-3.6,3.6): # 陣地のつぼと花
            with at(-43.6,4.0,z): lathe('paint_pave',[(0,0),(.22,0),(.2,.08),(.1,.16),(.12,.24),(.34,.42),(.40,.62),(.44,.66),(.36,.66),(.33,.6),(0,.6)],14,col=(.93,.90,.84)); flowers(.5,.5,.6,8 if LITE else 18,(tc,(.97,.95,.92)))
        # うしろの大きな温室
        with at(-58.5,0,0):
            rbox('paint_block',-7,7,-3,1.4,-15,15,bev=.08,col=(.86,.82,.75),sub=2,skip='y'); rbox('paint_pave',-7.2,7.2,1.3,1.6,-15.2,15.2,bev=.05,col=(.93,.90,.84),sub=2)
            for z in np.linspace(-14.5,14.5,13):
                pts=[(6.6*math.cos(t),1.6+4.4+4.6*math.sin(t),z) for t in np.linspace(0,math.pi,11)]; tube('paint_cont',[(6.6,1.6,z)]+pts+[(-6.6,1.6,z)],.09,6,col=WHITE)
            for t in np.linspace(0,math.pi,9): tube('paint_cont',[(6.6*math.cos(t),6+4.6*math.sin(t),-14.5),(6.6*math.cos(t),6+4.6*math.sin(t),14.5)],.055,5,col=WHITE)
            for y in (1.7,3.1,4.6): tube('paint_cont',[(6.6,y,-14.5),(6.6,y,14.5)],.06,5,col=WHITE)
            ts=np.linspace(0,math.pi,9)
            for i in range(12):
                z0,z1=-14.5+i*29/12,-14.5+(i+1)*29/12; quad('glassT',[(6.58,1.6,z0),(6.58,1.6,z1),(6.58,6,z1),(6.58,6,z0)])
                for a0,a1 in zip(ts[:-1],ts[1:]): quad('glassT',[(6.58*math.cos(a0),6+4.58*math.sin(a0),z0),(6.58*math.cos(a0),6+4.58*math.sin(a0),z1),(6.58*math.cos(a1),6+4.58*math.sin(a1),z1),(6.58*math.cos(a1),6+4.58*math.sin(a1),z0)])
            for i in range(7):
                with at(rnd(1,4.5),1.6,-12+i*4,rnd(0,6),s=rnd(1.0,1.35)): palm()  if False else tree(1.0,(.62,.92,.50))
        with at(-51.75,7.6,0,math.pi/2):
            rbox('wood',-3.4,3.4,-.85,.85,-.1,.1,bev=.04,col=(.42,.31,.23)); sign('gd',6.0,1.5 if False else 1.45,.11); [tube('paint_cont',[(x,-6.4,-.1),(x,1.1,-.1)],.12,8,col=WHITE) for x in (-3.5,3.5)]; [sphere('paint_cont',(x,1.2,-.1),.2,10,col=(.90,.74,.38)) for x in (-3.5,3.5)]
        for z in (-8.6,8.6):
            with at(-49.2,P,z): cyl('steel',.06,0,7,10,.01,col=WHITE); P_=[];N=[];U=[]; [ (P_.append((.06+i/8*2.1,6.8-j*.4-.1*math.sin(i*.4)*i/8,.16*math.sin(i*.9+j*.4)*i/8)),N.append((0,0,1)),U.append((i*.3,j*.5))) for j in range(4) for i in range(9)]; grid('cloth',P_,N,U,8,3,col=tc)
# ================= 中央の大樹 =================
with at(0,3.2,0):
    rbox('paint_block',-1,1,0,.66,-1,1,bev=.05,col=(.90,.84,.74),skip='y',uv=1.6); rbox('paint_pave',-1.06,1.06,.62,.75,-1.06,1.06,bev=.04,col=(.94,.91,.84)); rbox('ballast',-.86,.86,.7,.76,-.86,.86,bev=0,col=(.38,.29,.22),skip='y')
    with at(0,.76,0): flowers(1.7,1.7,0,30 if LITE else 70)
    n=11; P_=[];N=[];U=[]; ys=[.7,.95,1.4,2.2,3.2,4.2,5.2]; rs=[.80,.56,.46,.42,.40,.42,.5]
    for j,(y,r) in enumerate(zip(ys,rs)):
        for i in range(n+1): a=6.28318*i/n; q=r*(1+.13*math.sin(a*4+j*.25)+.06*math.sin(a*7-j)); P_.append((q*math.cos(a)+.05*math.sin(j),y,q*math.sin(a)));N.append((math.cos(a),0,math.sin(a)));U.append((a*.45/1.0,-y/1.6))
    grid('woodT' if False else 'wood',P_,N,U,n,6,col=(.56,.47,.38))
    tops=[]
    for i in range(9):
        a=i*2.4; L=rnd(3.0,4.6); e=(L*math.cos(a),5.0+rnd(1.2,3.4),L*math.sin(a)); tube('wood',[(0,rnd(3.6,4.8),0),(e[0]*.45,5.1+(e[1]-5)*.35,e[2]*.45),e],.15,6,col=(.52,.43,.34)); tops.append(e)
    C_=(.90,1.0,.70)
    for i,e in enumerate(tops): leafball(e[0],e[1]+.4,e[2],2.0,16 if LITE else 34,C_,sq=.72)
    leafball(0,9.2,0,2.8,20 if LITE else 44,C_,sq=.7); 
    for i in range(10):       # 枝からさげた灯り
        a=i*.628; r=3.1+.5*(i%2); tube('wire',[(r*math.cos(a),6.0,r*math.sin(a)),(r*math.cos(a),4.3-.3*(i%3),r*math.sin(a))],.01,4,col=(.2,.2,.2)); sphere('lamp',(r*math.cos(a),4.2-.3*(i%3),r*math.sin(a)),.13,9)
# ================= 温室(芝生の庭・屋根に登れる) =================
for b in of('green'):
    (x0,y0,z0),(x1,y1,z1)=b['a'],b['b']
    with at((x0+x1)/2,y0,(z0+z1)/2,0 if b['s']>0 else math.pi):
        X,Z,H=(x1-x0)/2,(z1-z0)/2,y1-y0
        rbox('paint_block',-X,X,0,.62,-Z,Z,bev=.03,col=(.88,.82,.72),sub=1,skip='y'); rbox('paint_pave',-X-.05,X+.05,.6,.7,-Z-.05,Z+.05,bev=.02,col=(.93,.90,.84),sub=1.5)
        rbox('paint_cont',-X-.06,X+.06,H-.28,H,-Z-.06,Z+.06,bev=.05,col=WHITE,sub=1.0); rbox('paint_block',-X+.25,X-.25,H-.01,H+.015,-Z+.25,Z-.25,bev=0,col=(.96,.90,.80),sub=1,skip='y',uv=1.8)
        rbox('paint_cont',-X+.12,X-.12,.7,H-.28,-Z+.12,Z-.12,bev=0,col=(.30,.52,.46),sub=1.0,skip='yY')
        for s in (0,math.pi):
            with at(yaw=s):
                for i in range(9): x=-X+i*2*X/8; rbox('paint_cont',x-.05,x+.05,.7,H-.26,Z-.09,Z+.02,bev=.01,col=WHITE)
                for y in (1.35,1.95): rbox('paint_cont',-X,X,y-.03,y+.03,Z-.07,Z+.01,bev=0,col=WHITE,sub=2)
                for i in range(16 if LITE else 34): x=rnd(-X+.3,X-.3); y=rnd(.8,H-.6); leafball(x,y,Z-.1,.26,3,(.75,1,.6)) if i%2 else sphere('plastic',(x,y,Z-.09),.07,6,col=random.choice([(.95,.4,.5),(.98,.8,.3),(.95,.95,.9)]))
                quad('glassT',[(-X,.7,Z+.0),(X,.7,Z+.0),(X,H-.26,Z+.0),(-X,H-.26,Z+.0)])
            with at(yaw=s+math.pi/2):
                for i in range(6): x=-Z+i*2*Z/5; rbox('paint_cont',x-.05,x+.05,.7,H-.26,X-.09,X+.02,bev=.01,col=WHITE)
                for i in range(8 if LITE else 18): leafball(rnd(-Z+.3,Z-.3),rnd(.8,H-.6),X-.1,.26,3,(.75,1,.6))
                quad('glassT',[(-Z,.7,X),(Z,.7,X),(Z,H-.26,X),(-Z,H-.26,X)])
# ================= 生け垣・花壇・トピアリー =================
for b in of('hedge'):
    (x0,y0,z0),(x1,y1,z1)=b['a'],b['b']; rbox('paint_block',x0-.05,x1+.05,y0,y0+.18,z0-.05,z1+.05,bev=.02,col=(.86,.82,.74),sub=1.5,skip='y'); rbox('grassH',x0+.03,x1-.03,y0+.16,y1-.03,z0+.03,z1-.03,bev=.10,col=HG,sub=.5,skip='y')
    n=int(((x1-x0)*(z1-z0)+2*(y1-y0)*((x1-x0)+(z1-z0)))*(3 if LITE else 8))
    for i in range(n):          # 表面に葉をちらす
        f=random.random(); ar=[(x1-x0)*(z1-z0),(x1-x0)*(y1-y0)*2,(z1-z0)*(y1-y0)*2]; t=f*sum(ar)
        if t<ar[0]: p=(rnd(x0,x1),y1-.02,rnd(z0,z1)); nn=np.array((0,1,0))
        elif t<ar[0]+ar[1]: q=random.choice((0,1)); p=(rnd(x0,x1),rnd(y0+.25,y1),(z0,z1)[q]); nn=np.array((0,.2,(-1,1)[q]))
        else: q=random.choice((0,1)); p=((x0,x1)[q],rnd(y0+.25,y1),rnd(z0,z1)); nn=np.array(((-1,1)[q],.2,0))
        p=np.array(p)-nn*.03; t=np.cross(nn,(rnd(-1,1),rnd(-1,1),rnd(-1,1))); t/=np.linalg.norm(t)+1e-9; bt=np.cross(nn,t); w=rnd(.16,.26); ti=nn*w*rnd(-.3,.3)
        add('leaf',[p-t*w-bt*w-ti,p+t*w-bt*w+ti,p+t*w+bt*w-ti,p-t*w+bt*w+ti],[nn]*4,[(0,1),(1,1),(1,0),(0,0)],[0,1,2,0,2,3],jit((.66,.86,.52),.14))
for b in of('bed'):
    (x0,y0,z0),(x1,y1,z1)=b['a'],b['b']; rbox('paint_block',x0,x1,y0,y1-.06,z0,z1,bev=.03,col=(.90,.84,.74),skip='y',uv=1.5); rbox('paint_pave',x0-.04,x1+.04,y1-.08,y1,z0-.04,z1+.04,bev=.02,col=(.94,.91,.84)); rbox('ballast',x0+.1,x1-.1,y1-.02,y1+.01,z0+.1,z1-.1,bev=0,col=(.36,.27,.2),skip='y')
    with at((x0+x1)/2,0,(z0+z1)/2): flowers(x1-x0-.3,z1-z0-.3,y1,16 if LITE else 40)
for i,b in enumerate(of('topi')):
    with at((b['a'][0]+b['b'][0])/2,P,(b['a'][2]+b['b'][2])/2):
        lathe('paint_block',[(0,0),(.32,0),(.44,.5),(.47,.52),(.47,.62),(.38,.62),(.36,.56),(0,.56)],12,col=(.93,.86,.76))
        if i%2==0: sphere('grassH',(0,1.18,0),.5,14,col=HG); leafball(0,1.18,0,.53,12 if LITE else 26,(.66,.86,.52),sq=1)
        else: lathe('grassH',[(.02,.58),(.46,.62),(.36,1.1),(.2,1.6),(.03,2.05),(0,2.06)],12,col=HG); [leafball(0,.8+q*.36,0,.44-.1*q,5 if LITE else 9,(.66,.86,.52),sq=.8) for q in range(4)]
for b in of('post'): x,z=(b['a'][0]+b['b'][0])/2,(b['a'][2]+b['b'][2])/2; rbox('paint_cont',x-.11,x+.11,P,P+2.9,z-.11,z+.11,bev=.02,col=WHITE); rbox('paint_cont',x-.16,x+.16,P,P+.3,z-.16,z+.16,bev=.02,col=WHITE,skip='y')
for s in (1,-1):
    with at(yaw=0 if s>0 else math.pi):      # パーゴラと藤の花
        for z in (14.75,18.25): rbox('paint_cont',-18.2,18.2,P+2.9,P+3.08,z-.08,z+.08,bev=.02,col=WHITE,sub=3)
        for i in range(37): x=-18+i; rbox('paint_cont',x-.05,x+.05,P+3.06,P+3.2,14.2,18.8,bev=0,col=WHITE,sub=3)
        for i in range(26 if LITE else 60): x,z=rnd(-18,18),rnd(14.4,18.6); leafball(x,P+3.28,z,rnd(.4,.7),3,(.80,.98,.62),sq=.35)
        for i in range(36 if LITE else 90):
            x,z=rnd(-18,18),rnd(14.5,18.5); L=rnd(.35,.7); c=jit((.66,.50,.90),.12); 
            for q in range(3): r=.09*(1-q*.28); y=P+3.05-q*L/3; a=rnd(0,3); [quad('petal',[(x-r*math.cos(a+t),y,z-r*math.sin(a+t)),(x+r*math.cos(a+t),y,z+r*math.sin(a+t)),(x+r*.7*math.cos(a+t),y-L/3,z+r*.7*math.sin(a+t)),(x-r*.7*math.cos(a+t),y-L/3,z-r*.7*math.sin(a+t))],col=tuple(min(1,v*(1+q*.12)) for v in c)) for t in (0,1.57)]
        for i in range(8): lantern(-15.5+i*4.4,P+2.45,16.5,.9) if False else None
        for i in range(7): sphere('lamp',(-15+i*5,P+2.62,16.5),.13,9); tube('wire',[(-15+i*5,P+2.7,16.5),(-15+i*5,P+3.1,16.5)],.01,4,col=(.2,.2,.2))
        rbox('wood',-2.2,2.2,P-.02,P,13,14.5,bev=.005,col=(.9,.78,.62),sub=1,skip='y'); [rbox('wood',-2.2,2.2,P-.24,P-.02,13+i*.25+.01,13+i*.25+.24,bev=.012,col=jit((.88,.76,.62),.1)) for i in range(6)]
        for x,z in TR:
            with at(x,P,z,rnd(0,6)): 
                tube('wood',[(0,-.05,0),(.05,1.4,.04),(-.05,2.8,-.03),(.05,4.2,.02)],.24,8,col=(.54,.45,.36)); lathe('wood',[(.46,0),(.28,.35),(.24,.6)],9,col=(.54,.45,.36))
                for i in range(5): a=i*1.256; tube('wood',[(0,2.6+.2*i,0),(1.3*math.cos(a),4.0+.2*i,1.3*math.sin(a))],.08,5,col=(.54,.45,.36)); leafball(1.4*math.cos(a),4.4+.25*i,1.4*math.sin(a),1.25,8 if LITE else 18,(.92,1.0,.70) if z>0 else (1.0,.72,.82))
                leafball(0,5.6,0,1.5,9 if LITE else 22,(.92,1.0,.70) if z>0 else (1.0,.72,.82))
        for x,z in ((-39.6,4.0),(-39.6,-4.0),(-20.4,3.4),(-20.4,-3.4),(-12.4,6.4),(-9.6,-12.4)):     # 街灯
            with at(x,P,z): lathe('steel',[(0,0),(.17,0),(.17,.06),(.1,.14),(.09,.5),(.12,.55),(.06,.7),(.05,3.3),(.08,3.36),(0,3.36)],10,col=COPPER); lathe('lamp',[(.07,3.4),(.17,3.75),(.05,3.82)],10); lathe('steel',[(.22,3.76),(.12,3.92),(.03,4.05),(0,4.06)],10,col=COPPER)
        for i in range(22 if not LITE else 12):    # すいれん
            x,z=random.choice(((-16.5,rnd(4,13)),(-16.5,rnd(-13,-4)),(rnd(-18,-11),rnd(-13.5,-10.5)))); x+=rnd(-2,2); r=rnd(.3,.6); a0=rnd(0,6); k=9; pts=[(x+r*math.cos(a0+5.7*j/k),.05,z+r*math.sin(a0+5.7*j/k)) for j in range(k+1)]
            add('grassH',[(x,.05,z)]+pts,[(0,1,0)]*(k+2),[(q[0],q[2]) for q in [(x,.05,z)]+pts],sum([[0,j+1,j+2] for j in range(k)],[]),jit((.55,.95,.45),.1))
            if i%3==0:
                for q in range(2):
                    for j in range(7): a=j*.898+q*.4; rr=.16-q*.05; quad('petal',[(x,.08,z),(x+rr*math.cos(a-.25),.14+q*.05,z+rr*math.sin(a-.25)),(x+rr*1.5*math.cos(a),.2+q*.08,z+rr*1.5*math.sin(a)),(x+rr*math.cos(a+.25),.14+q*.05,z+rr*math.sin(a+.25))],col=(.98,.72,.82) if q==0 else (.99,.90,.90))
        for i,(x,z,yw) in enumerate(((-29.5,13.05,0),(-34.5,13.05,0))):
            with at(x,2.4,z,yw): sign('po%d'%(i+1),.8,1.2,.03); rbox('wood',-.45,.45,-.65,.65,-.01,.022,bev=.01,col=(.42,.31,.23))
for i,b in enumerate(of('crate2')):    # 花の荷車
    with at((b['a'][0]+b['b'][0])/2,P,(b['a'][2]+b['b'][2])/2):
        rbox('wood',-.85,.85,.42,.52,-.45,.45,bev=.015,col=(.66,.50,.36)); [rbox('wood',-.9,.9,.5+q*.17,.5+q*.17+.155,min(s*.42,s*.48),max(s*.42,s*.48),bev=.012,col=jit((.36,.62,.56),.06)) for q in range(3) for s in (-1,1)]; [rbox('wood',min(s*.85,s*.9),max(s*.85,s*.9),.5,1.0,-.48,.48,bev=.012,col=(.36,.62,.56)) for s in (-1,1)]
        rbox('ballast',-.84,.84,.8,.9,-.42,.42,bev=0,col=(.36,.27,.2),skip='y'); flowers(1.5,.75,.88,24 if LITE else 60)
        for s in (-1,1):
            with at(.35,.32,s*.52): torus('wood',.29,.035,18,6,col=(.45,.33,.24)); [tube('wood',[(0,0,0),(.28*math.cos(a),.28*math.sin(a),0)],.02,5,col=(.45,.33,.24)) for a in np.linspace(0,6.28,9)[:-1]]
        rbox('wood',-.75,-.66,0,.45,-.4,.4,bev=.01,col=(.5,.37,.27))
# 白鳥のボート
def swan(x,z,yaw,c=(.97,.97,.96)):
    with at(x,-.1,z,yaw):
        P_=[];N=[];U=[]
        for a,w,h0,h1 in ((-1.7,.2,.5,.9),(-1.3,.75,.05,.85),(-.3,1.0,-.1,.72),(.7,.9,-.05,.75),(1.5,.35,.15,.9),(1.75,.1,.4,.95)):
            for k in range(9): t=math.pi*k/8; P_.append((a,h1-(h1-h0)*math.sin(t),-w*math.cos(t)));N.append((a*.3,-math.sin(t)+.2,-math.cos(t)));U.append((a,t))
        grid('foam',P_,N,U,8,5,col=c); rbox('wood',-1.0,.9,.42,.5,-.7,.7,bev=.02,col=(.55,.40,.28)); rbox('cloth',-.9,-.3,.5,.72,-.6,.6,bev=.05,col=(.85,.25,.3))
        tube('foam',[(1.5,.8,0),(1.85,1.3,0),(1.75,1.9,0),(1.72,2.3,0),(1.95,2.55,0)],.15,9,col=c); sphere('foam',(2.0,2.55,0),.23,12,col=c); tube('plastic',[(2.18,2.52,0),(2.45,2.40,0)],.07,6,col=(.95,.58,.14)); [sphere('plastic',(2.1,2.62,q*.17),.035,6,col=(.06,.06,.07)) for q in (-1,1)]
        for q in (-1,1): sphere('foam',(-.3,.85,q*.95),.75,12,col=c,sq=(1.3,.55,.22))
for x,z,y in ((-16,10,.6),(-31,-18.5,2.8),(-28,19.5,.2)): swan(x,z,y); swan(-x,-z,y+math.pi)
for i in range(3 if LITE else 7): gull(rnd(-45,45),rnd(13,20),rnd(-28,28),rnd(0,6),True)
# ================= 遠くの森と丘、気球 =================
FAR[0]=True; random.seed(12)
def ftree(x,y,z,s,c):
    with at(x,y,z,rnd(0,6),s=s): tube('wood',[(0,0,0),(0,3,0)],.35,5,col=(.5,.42,.34)); [leafball(rnd(-1.2,1.2),4+q*1.3,rnd(-1.2,1.2),2.3-q*.35,5 if LITE else 9,c) for q in range(3)]
for sz in (-1,1):
    for i in range(6): 
        x0=-125+i*42; w=rnd(34,46); z=sz*rnd(62,70); sphere('hill',(x0+w/2,-9,z+sz*8),w*.62,22,col=(.86,.98,.62),sq=(1.1,.52,.7))
    for i in range(34 if LITE else 64):
        x=rnd(-120,120); z=sz*rnd(50,60); ftree(x,rnd(-.5,.8),z,rnd(1.1,2.0),random.choice([(.82,.98,.60),(.66,.90,.52),(.95,.98,.62),(1.0,.76,.84),(.74,.92,.70)]))
    rbox('grass',-130,130,-3,.7,min(sz*46,sz*64),max(sz*46,sz*64),bev=.3,col=(.80,.98,.60),sub=24,skip='y',uv=9)
    for i in range(3): # 遠くの東屋
        with at(-70+i*62+rnd(-6,6),.7,sz*49):
            for a in range(8): t=a*math.pi/4; cyl('paint_cont',.16,0,4,7,.02,col=WHITE,cx=2.6*math.cos(t),cz=2.6*math.sin(t))
            lathe('paint_pave',[(3.4,0),(3.4,.3),(0,.3)],16,col=(.9,.87,.8)); lathe('roofT',[(3.3,4),(3.2,4.3),(2.6,5.4),(1.4,6.2),(.2,6.6),(0,7.3)],16,col=(.32,.56,.50))
def balloon(x,y,z,s,cs):
    with at(x,y,z,rnd(0,6),s=s):
        prof=[(.6,-3.4),(1.6,-2.2),(2.7,-.6),(3.1,.9),(2.7,2.3),(1.6,3.3),(.0,3.7)]; n=16
        for i in range(n):
            P_=[];N=[];U=[]
            for r,h in prof:
                for k in (0,1): t=6.28318*(i+k)/n; P_.append((r*math.cos(t),h,r*math.sin(t)));N.append((math.cos(t),h*.3,math.sin(t)));U.append((k,h))
            grid('cloth',P_,N,U,1,len(prof)-1,col=cs[i%len(cs)])
        rbox('wood',-.5,.5,-5.4,-4.6,-.5,.5,bev=.08,col=(.7,.5,.34)); [tube('wire',[(q*.45,-4.6,w*.45),(q*.5,-3.4,w*.5)],.03,4,col=(.3,.25,.2)) for q in (-1,1) for w in (-1,1)]
balloon(-30,30,-70,1.6,((.90,.26,.24),(.98,.94,.86))); balloon(36,36,74,1.4,((.20,.50,.74),(.98,.82,.32))); balloon(78,28,-50,1.1,((.36,.66,.46),(.98,.94,.86),(.95,.56,.24)))
hills(((190,34,(.70,.90,.62)),(320,64,(.58,.74,.76))),9)
FAR[0]=False
finish()
