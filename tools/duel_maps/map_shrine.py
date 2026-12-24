# 桜の神社
GD=M('dirt','cdbb9c'); STN=M('stone','b4b0a8'); PL=M('conc','c4bfb6'); WL=M('wall','f0ebe0'); VR=M('wood','b8402c'); WN=M('wood2','8a5a34'); RF=M('roof','4a5a68'); TA=M('teamA','d84a5a'); TB=M('teamB','3a8ae0'); GR=M('grass','7a9a54')
CF.base='8f897e'; random.seed(6); RED=T('c23a26'); BLK=T('2a2422'); GLD=T('d8a83a')
box(-22,-1,-15,22,0,15,GD,mirror=False)
box(-22,0,-15,22,2.5,-14.5,WL,tag='dobei'); box(-22,0,-14.5,-21.5,2.5,14.5,TA,mirror=False,tag='dobei'); box(21.5,0,-14.5,22,2.5,14.5,TB,mirror=False,tag='dobei')
box(-3.75,0,-3.75,3.75,1,3.75,PL,mirror=False,tag='dai'); stairs(-5.43,-1.6,1.6,4,.25,.42,1,STN)
def stz(x0,x1,z0,n,rise,run,m):
    for k in range(n): box(x0,0,z0+k*run,x1,rise*(k+1),z0+(k+1)*run,m,tag='step')
stz(-1.6,1.6,-5.43,4,.25,.42,STN); box(-.25,.9,-2.55,.25,5.1,-2.05,VR,tag='torii'); box(-3.05,1,-3.05,-1.75,2.15,-1.75,STN,tag='koma')
box(-15.5,0,4.1,-7.5,1.25,9.5,WN,tag='yuka'); stairs(-5.4,5.5,8.1,5,.25,.42,-1,WN); stz(-13,-10,2.0,5,.25,.42,WN)
for x in (-15.1,-7.9):
    for z in (4.5,9.1): box(x-.17,1.25,z-.17,x+.17,4.45,z+.17,VR,tag='hasira')
box(-16.3,4.45,3.3,-6.7,6.15,10.3,RF,tag='yane'); box(-14.3,1.25,9.05,-8.7,3.55,9.25,WL,tag='kabe'); box(-14.1,1.25,5.75,-12.5,2.3,6.65,WN,tag='saisen')
box(-3.5,0,-12.7,7.5,1.9,-10.1,STN,tag='ishi'); stairs(-6.86,-12.5,-10.3,8,.2375,.42,1,STN); rail(1.1,-10.2,6.1,-10.2,1.9,VR,h=.9); box(7.7,0,-12,9.1,1.1,-10.6,WN); box(4.7,1.9,-12.3,6.1,3.1,-11.3,WN)
box(-16.85,0,-4.4,-16.35,2.6,2,WL,tag='dobei'); box(-10,0,-4.425,-6.4,2.2,-3.975,WL,tag='dobei'); box(-13.025,0,-10,-12.575,1.2,-6.4,STN)
for x,z in ((-6.6,2.4),(-4.8,-7.6),(-18.8,6),(-18.8,-6)): box(x-.28,0,z-.28,x+.28,1.7,z+.28,STN,tag='toro')
SK=((-9.2,-12.6),(12,-12.8),(18.8,-12.2))
box(-11.25,0,-10.45,-9.55,1.05,-9.15,STN,tag='tyozu'); box(14.45,0,-10.95,15.95,1.1,-9.45,WN)
for x,z in ((-4.9,8.3),(-5.7,8.8)): box(x-.34,0,z-.34,x+.34,1.1,z+.34,WN,tag='taru')
def kawara(a0,a1,y,z,w=.42,c='4a5a68',al='x'):
    """へいの上の瓦"""
    c=T(c)
    with at((a0+a1)/2 if al=='x' else z,y,z if al=='x' else (a0+a1)/2,0 if al=='x' else math.pi/2):
        L=a1-a0; prism_solid('plain',[(-w,-.02),(w,-.02),(.06,.26),(-.06,.26)],-L/2,L/2,mul(c,.85)); tube('plain',[(-L/2,.29,0),(L/2,.29,0)],.075,7,mul(c,1.1))
        if not LITE:
            for i in range(int(L/.34)+1):
                x=-L/2+.05+i*(L-.1)/max(1,int(L/.34)); tube('plain',[(x,.25,.05),(x,.0,w+.02)],.038,5,c,caps=True); tube('plain',[(x,.25,-.05),(x,.0,-w-.02)],.038,5,c,caps=True)
def H(it,a,b,d,k):
    if a is None: return
    t=it['tag']; cx,cz=(a[0]+b[0])/2,(a[2]+b[2])/2; team=it['m'].startswith('team')
    if t=='dobei':
        c=T('f2ede2') if not team else tint(it['m']); bx('stucco',(a[0],.45,a[2]),(b[0],b[1]-.24,b[2]),c,bev=.01,sub=.9,skip='yY'); bx('stone',(a[0]-.05,0,a[2]-.05),(b[0]+.05,.5,b[2]+.05),T('9a948a'),bev=.03,sub=1.,skip='y')
        al='x' if d[0]>d[2] else 'z'; q=0 if al=='x' else 2; kawara(a[q]-.05,b[q]+.05,b[1]-.26,cz if al=='x' else cx,.44,al=al)
        for s in (0,1):
            z=(b if s else a)[2-q]; g=.02 if s else -.02
            for x in np.arange(a[q]+.2,b[q],2.4 if d[q]>8 else 1.6): p=[0,0,0]; lo=[x-.07,.5,min(z,z+g)]; hi=[x+.07,b[1]-.26,max(z,z+g)]; (bx('wood',lo,hi,T('6a4630'),bev=0) if al=='x' else bx('wood',(lo[2],lo[1],lo[0]),(hi[2],hi[1],hi[0]),T('6a4630'),bev=0))
            lo=[a[q],b[1]-.62,min(z,z+g)]; hi=[b[q],b[1]-.52,max(z,z+g)]; (bx('wood',lo,hi,T('6a4630'),bev=0,sub=2) if al=='x' else bx('wood',(lo[2],lo[1],lo[0]),(hi[2],hi[1],hi[0]),T('6a4630'),bev=0,sub=2))
        return True
    if t=='dai':
        bx('stone',a,(b[0],b[1]-.16,b[2]),T('aaa498'),bev=.03,sub=.8,skip='yY'); rbox('panel',a[0]-.08,b[0]+.08,b[1]-.17,b[1],a[2]-.08,b[2]+.08,bev=.035,col=T('ccc6ba'),sub=.75,skip='y')
        return True
    if t=='torii':
        if it['s']<0: return True
        for z in (-2.3,2.3): lathe('wood',[(0,.98),(.34,.98),(.36,1.05),(.36,1.35),(.30,1.42),(.235,1.42),(.22,4.95),(0,4.95)],20,RED,cz=z); lathe('plain',[(.365,1.0),(.37,1.02),(.37,1.36),(.31,1.43)],20,BLK,cz=z)
        n=12
        for (y0,h,w,ex,c,k) in ((4.95,.26,.17,3.55,RED,'wood'),(5.21,.13,.24,3.75,BLK,'plain'),(4.12,.26,.10,2.95,RED,'wood')):
            up=lambda t,e=ex:(abs(t)**2.6)*(.34 if y0>4.5 else 0)
            for i in range(n): t0,t1=-1+2*i/n,-1+2*(i+1)/n; P=[(x,y0+dy*h+up(t),t*ex) for t in (t0,t1) for dy in (0,1) for x in (-w,w)]; N=[]; 
            P=[];U=[];N=[]
            for i in range(n+1):
                t=-1+2*i/n; q=y0+up(t)
                for (x,y,nx,ny) in ((-w,q,-1,0),(-w,q+h,-1,0),(-w,q+h,0,1),(w,q+h,0,1),(w,q+h,1,0),(w,q,1,0),(w,q,0,-1),(-w,q,0,-1)): P.append((x,y,t*ex)); N.append((nx,ny,0)); U.append((t*ex/1.6,y+x))
            I=[]
            for i in range(n):
                for j in (0,2,4,6): A=i*8+j; I+=[A,A+1,A+9,A,A+9,A+8]
            add(k,P,N,U,I,c); [bx(k,(-w,y0+up(1),q*ex-.005),(w,y0+h+up(1),q*ex+.005),c,bev=0) for q in (-1,1)]
        bx('wood',(-.09,4.38,-.28),(.09,4.95,.28),RED); 
        for s in (0,math.pi):
            with at(0,4.66,0,s+math.pi/2): rbox('wood',-.24,.24,-.3,.3,.09,.14,bev=.01,col=BLK); rbox('plain',-.19,.19,-.25,.25,.14,.15,bev=0,col=GLD,skip='z'); bigtext('実',.17,0,.1,.152,0,BLK,depth=.003); bigtext('戦',.17,0,-.11,.152,0,BLK,depth=.003)
        tube('matte',[(0,3.86-.30*math.sin(math.pi*i/14),-2.1+4.2*i/14) for i in range(15)],.085,9,C('d8c088'))   # しめなわ
        for i in range(1,6):
            z=-2.1+4.2*i/6; y=3.86-.30*math.sin(math.pi*i/6); [quad('cloth',[(x+.004,y-.08-j*.13,z-.05+.03*(j%2)),(x+.004,y-.08-j*.13,z+.05+.03*(j%2)),(x+.004,y-.23-j*.13,z+.05-.03*(j%2)),(x+.004,y-.23-j*.13,z-.05-.03*(j%2))],col=T('f8f6f0')) for j in range(3) for x in (.03,)]
        return True
    if t=='koma':          # こま犬の台（オリジナルの、将棋の駒の石像）
        with at(cx,1,cz,math.pi/4 if it['s']>0 else -3*math.pi/4):
            c=T('b8b4aa'); rbox('stone',-.6,.6,0,.18,-.6,.6,bev=.03,col=mul(c,.85),skip='y'); rbox('conc',-.48,.48,.18,.42,-.48,.48,bev=.03,col=c)
            meshlib.prism('conc',[(-.36,.42),(.36,.42),(.30,.98),(0,1.15),(-.30,.98)],-.13,.13,col=mul(c,1.08)); 
            for s in (0,math.pi):
                with at(0,0,0,s): bigtext('王' if it['s']>0 else '玉',.36,0,.74,.135,0,T('3a3632'),depth=.005)
        return True
    if t=='yuka':
        rbox('stone',a[0]+.2,b[0]-.2,0,.2,a[2]+.2,b[2]-.2,bev=.02,col=T('9a948a'),skip='yY'); rbox('wood',a[0]+.35,b[0]-.35,.2,b[1]-.2,a[2]+.35,b[2]-.35,bev=0,col=T('4a3020'),skip='yY',sub=1.2)
        for x in np.linspace(a[0]+.17,b[0]-.17,6):
            for z in (a[2]+.17,b[2]-.17): cyl('wood',.12,0,b[1]-.15,10,.01,RED,cx=x,cz=z)
        n=int(d[2]/.3)
        for i in range(n): rbox('wood',a[0],b[0],b[1]-.09,b[1],a[2]+i*d[2]/n+.004,a[2]+(i+1)*d[2]/n-.004,bev=.006,col=jit(T('c08a54'),.09),sub=1.2,skip='y')
        for z in (a[2]-.02,b[2]-.08): rbox('wood',a[0]-.03,b[0]+.03,b[1]-.28,b[1]-.08,z,z+.10,bev=.012,col=RED,sub=1.5)
        for x in (a[0]-.02,b[0]-.08): rbox('wood',x,x+.10,b[1]-.28,b[1]-.08,a[2],b[2],bev=.012,col=RED,sub=1.5)
        return True
    if t=='hasira':
        cyl('wood',.165,a[1],b[1]+.1,16,.01,RED,cx=cx,cz=cz); cyl('plain',.175,a[1],a[1]+.18,16,.01,GLD,cx=cx,cz=cz); cyl('plain',.172,b[1]-.35,b[1]-.27,16,.005,GLD,cx=cx,cz=cz); [bx('wood',(cx-.45,b[1]-.2,cz-.07),(cx+.45,b[1]-.06,cz+.07),RED),bx('wood',(cx-.07,b[1]-.2,cz-.45),(cx+.07,b[1]-.06,cz+.45),RED)]; return True
    if t=='yane': return irimoya(a,b,d)
    if t=='kabe':
        bx('stucco',a,b,T('f0ebe0'),bev=.01,sub=.8)
        for x in np.linspace(a[0],b[0],5): bx('wood',(x-.06,a[1],a[2]-.03),(x+.06,b[1]+.9,b[2]+.03),RED)
        bx('wood',(a[0],b[1]-.05,a[2]-.04),(b[0],b[1]+.08,b[2]+.04),RED); s=-1 if it['s']>0 else 1; z=(a[2] if s<0 else b[2])
        with at(cx,a[1],z,math.pi if s<0 else 0): cyl_z(0,1.35,.03,.55,.03,GLD,'chrome',30); bigtext('歩',.55,0,1.35,.065,0,BLK,depth=.01)
        return True
    if t=='saisen':
        rbox('wood',a[0]+.05,b[0]-.05,a[1],b[1]-.1,a[2]+.05,b[2]-.05,bev=.02,col=T('6a4228'),skip='yY'); [rbox('wood',a[0]+.06,b[0]-.06,b[1]-.08,b[1]-.02,a[2]+.08+i*.13,a[2]+.13+i*.13,bev=.008,col=T('8a5a34')) for i in range(6)]
        for x in (a[0],b[0]-.1): 
            for z in (a[2],b[2]-.1): rbox('wood',x,x+.1,a[1],b[1],z,z+.1,bev=.012,col=T('7a4a2c'),skip='y')
        for z in (a[2],b[2]-.08): rbox('wood',a[0],b[0],b[1]-.12,b[1],z,z+.08,bev=.01,col=T('7a4a2c'))
        with at(cx,a[1]+.5,a[2]+.04 if it['s']>0 else b[2]-.04,math.pi if it['s']>0 else 0): bigtext('奉納',.34,0,0,.012,0,GLD,depth=.006)
        return True
    if t=='ishi':
        bx('stone',a,(b[0],b[1]-.18,b[2]),T('a49e92'),bev=.02,sub=.8,skip='yY'); rbox('panel',a[0]-.06,b[0]+.06,b[1]-.18,b[1],a[2]-.06,b[2]+.06,bev=.03,col=T('c4beb2'),sub=.9,skip='y'); return True
    if t=='toro':
        c=jit(T('aaa69c'),.05)
        with at(cx,0,cz): 
            lathe('stone',[(0,0),(.30,0),(.30,.12),(.22,.2),(.14,.26),(.125,.8),(.15,.86),(.29,.95),(.29,1.02),(0,1.02)],6,c); 
            for i in range(6): a_=i*1.0472+.52; rbox('conc',.19*math.cos(a_)-.03,.19*math.cos(a_)+.03,1.02,1.30,.19*math.sin(a_)-.03,.19*math.sin(a_)+.03,bev=0,col=c)
            cyl('neon',.13,1.05,1.28,8,.01,GL('ffc870',1.)); lathe('stone',[(.16,1.30),(.40,1.30),(.38,1.36),(.12,1.52),(.07,1.56),(.09,1.62),(.05,1.70),(0,1.71)],6,c); lamp((0,1.2,.45),mul(lin('ffb860'),.10),.1); lamp((0,1.2,-.45),mul(lin('ffb860'),.10),.1)
        return True
    if t=='tyozu':
        rbox('stone',a[0],b[0],0,.8,a[2],b[2],bev=.04,col=T('9a968c'),skip='yY',sub=.6); 
        for q in ((a[0],a[0]+.16,a[2],b[2]),(b[0]-.16,b[0],a[2],b[2]),(a[0]+.16,b[0]-.16,a[2],a[2]+.16),(a[0]+.16,b[0]-.16,b[2]-.16,b[2])): rbox('conc',q[0],q[1],.78,.92,q[2],q[3],bev=.02,col=T('b4b0a6'))
        rbox('water',a[0]+.14,b[0]-.14,.8,.86,a[2]+.14,b[2]-.14,bev=0,col=C('3a7a88'),skip='yxXzZ'); tube('wood',[(a[0]+.1,.95,cz),(b[0]-.1,.95,cz)],.03,7,T('b8a860')); [tube('wood',[(cx-.3+i*.25,.98,cz-.4),(cx-.3+i*.25,1.0,cz+.25)],.012,5,T('c8a870')) for i in range(3)]; tube('wood',[(b[0]-.1,0,cz-.3),(b[0]-.1,1.3,cz-.3),(cx+.2,1.22,cz-.1)],.045,8,T('8a9a4a'))
        for x in (a[0]-.1,b[0]+.1):
            for z in (a[2]-.1,b[2]+.1): rbox('wood',x-.06,x+.06,0,2.5,z-.06,z+.06,bev=.01,col=T('7a5234'),skip='y')
        with at(cx,2.45,cz): roof(dict(a=(-1.25,0,-1.05),b=(1.25,.75,1.05),ax='x',m='roof',l='a',s=1))
        return True
    if t=='taru':
        lathe('wood',[(0,0),(.27,0),(.34,.3),(.34,.8),(.29,1.08),(.24,1.08),(.24,1.04),(0,1.04)],18,T('e8dcc0'),cx=cx,cz=cz); [lathe('matte',[(r_-.01,y),(r_+.02,y+.02),(r_+.02,y+.07),(r_-.01,y+.09)],18,C('a8905a'),cx=cx,cz=cz) for y,r_ in ((.12,.30),(.88,.32))]
        for s in (0,math.pi):
            with at(cx,.52,cz,s+(0 if it['s']>0 else math.pi)): bigtext('麻' if cx*it['s']>-5.2 else '清',.36,0,0,.345,0,T('c23a26'),depth=.004)
        return True
def irimoya(a,b,d):
    """入母屋の大屋根：そりのある屋根・瓦・千木"""
    cx,cz=(a[0]+b[0])/2,(a[2]+b[2])/2; y0=a[1]; H_=b[1]-a[1]; c=T('46586a'); X_,Z_=d[0]/2+.25,d[2]/2+.25
    with at(cx,y0,cz):
        for x in np.arange(-X_+.4,X_-.2,.55): [rbox('wood',x-.04,x+.04,-.02,.07,min(0,s*(Z_-.12)),max(0,s*(Z_-.12)),bev=0,col=RED,skip='Y') for s in (-1,1)] if not LITE else None
        rbox('wood',-X_+.35,X_-.35,-.10,.02,-Z_+.35,Z_-.35,bev=.01,col=T('e8dcc4'),sub=1.,skip='Y')
        n=9; nx=int(2*X_/.42); f=lambda t:H_*(1-t)**1.0*(.62+.38*(1-t))+.05; ridge=X_*.72
        for s in (-1,1):
            P=[];N=[];U=[]
            for j in range(n+1):
                t=j/n
                for i in range(nx*2+1):
                    u=-1+2*i/(nx*2); w=ridge+(X_-ridge)*t**.8; e=.16*abs(u)**4*t; rib=.035*(i%2); P.append((u*w,f(t)+e+rib,s*(.08+(Z_-.08)*t))); N.append((.45*(-1 if i%4==1 else 1)*(i%2),1,s*(.35+.2*(1-t)))); U.append((u*w/2.4,t*2))
            grid('plain2',P,N,U,nx*2,n,c)
            for j in range(1,n+1): t=j/n; tube('plain',[(u*(ridge+(X_-ridge)*t**.8),f(t)+.16*abs(u)**4*t+.02,s*(.09+(Z_-.08)*t)) for u in np.linspace(-1,1,9)],.03,5,mul(c,.85)) if not LITE or j==n else None
            # 妻がわ
            P=[];N=[];U=[]
            for j in range(n+1):
                t=.0+j/n; w=ridge+(X_-ridge)*t**.8
                for i in range(9): u=-1+2*i/8; P.append((s*w,f(t)+.16*t*abs(u)**4+.01,u*(.08+(Z_-.08)*t))); N.append((s,.7,0)); U.append((u*3,t*2))
            grid('plain2',P,N,U,8,n,mul(c,.95)); rbox('wood',min(s*ridge*.98,s*ridge*.93),max(s*ridge*.98,s*ridge*.93),0,H_*.9,-.5,.5,bev=0,col=T('e8dcc4'))
        rbox('plain',-ridge-.15,ridge+.15,H_-.02,H_+.24,-.14,.14,bev=.03,col=mul(c,.8),sub=1.); tube('plain',[(-ridge-.2,H_+.27,0),(ridge+.2,H_+.27,0)],.10,9,mul(c,1.05))
        for s in (-1,1):
            for q in (-1,1): tube('wood',[(s*(ridge-.1),H_+.1,-q*.25),(s*(ridge-.1),H_+1.0,q*.42)],.045,6,GLD)
        for x in np.linspace(-ridge*.6,ridge*.6,4): tube('wood',[(x,H_+.36,-.32),(x,H_+.36,.32)],.075,8,T('6a4228')); [cyl_x_(x,H_+.36,q) for q in ()]
        for q in (-1,1): rbox('wood',-X_,X_,.0,.13,q*Z_-.05,q*Z_+.05,bev=.01,col=RED,sub=1.5)
    return True
CF.hook=H
def X():
    r=random.Random(12)
    for i in range(7):       # 石だたみの参道
        for q in range(3): rbox('stone',-20.8+i*2.1+.03,-20.8+(i+1)*2.1-.03,0,.022,-1.5+q*1.0+.02,-1.5+(q+1)*1.0-.02,bev=.0,col=jit(T('b8b2a6'),.06),skip='y',sub=.9) if -20.8+(i+1)*2.1<-5.4 and not (-17.2<-20.8+i*2.1<-15.9) else None
    for i,(x,z) in enumerate(SK): sakura(x,z,6.2,2.5,i,(1,.97,.98))
    for i,(x,z) in enumerate(((-20.3,-13.3),(-20.2,12.9),(-1.6,-13.7))): sakura(x,z,5.6,2.1,i+7,(1,.97,.98))
    for i in range(120 if LITE else 420): x,z=r.uniform(-21,21),r.uniform(0,14.2); s=r.uniform(.03,.055); a=r.uniform(0,6); quad('cloth',[(x+s*math.cos(a+k*1.5708),.02+(.01 if k%2 else 0),z+s*math.sin(a+k*1.5708)) for k in (3,2,1,0)],col=mul(T('f6b8cc'),r.uniform(.8,1.)))
    for i in range(24 if LITE else 60): x=r.uniform(-21,21); tuft(x,r.uniform(13.4,14.3),r.uniform(.14,.3),2,(.95,1.,.62),w=.22)
    for x,z,w in ((-19.6,13.9,2.4),(-3.6,13.9,3.),(3.4,-13.9,2.)): k_hedge((x-w/2,0,z-.35),(x+w/2,.7,z+.35),(.85,.95,.75))
    for x in np.linspace(-14.,-9.,4): lantern(x,3.95,4.3,'fff0dc',1.0,1.1,.12)
    with at(-11.5,1.25,3.95): 
        for q in (-1,1): 
            for i in range(3): rbox('cloth',q*3.35-.32+i*.0,q*3.35+.32,1.2+i*.62,1.78+i*.62,-.01,.0,bev=0,col=T(('c23a26','f4f0e4','4a2a6a')[i]))
    with at(-19.4,0,2.9,math.pi/2):      # 絵馬かけ
        for x in (-.9,.9): rbox('wood',x-.05,x+.05,0,1.75,-.05,.05,bev=.01,col=T('7a5234'),skip='y')
        for y in (.75,1.2,1.62): rbox('wood',-.95,.95,y,y+.05,-.03,.03,bev=0,col=T('7a5234'))
        for y in (1.13,1.55):
            for i in range(6): x=-.72+i*.29; meshlib.prism('wood',[(x-.11,y-.26),(x+.11,y-.26),(x+.11,y-.08),(x,y),(x-.11,y-.08)],.04,.055,col=jit(T('e0b880'),.1)); quad('cloth',[(x-.05,y-.2,.058),(x+.05,y-.2,.058),(x+.05,y-.1,.058),(x-.05,y-.1,.058)],col=T(r.choice(('c23a26','2a5a8a','3a7a4a'))))
        with at(0,1.72,0): roof(dict(a=(-1.1,0,-.35),b=(1.1,.3,.35),ax='x',m='roof',l='a',s=1))
def EX():
    both(X); r=random.Random(3); FAR[0]=True
    rbox('far',-300,300,-1.2,-.05,-300,300,bev=0,col=lin('86a868'),sub=40,skip='y')
    for i in range(60):
        a=r.uniform(0,6.283); q=r.uniform(28,62); x,z=q*math.cos(a)*1.15,q*math.sin(a); 
        if abs(x)<25 and abs(z)<19: continue
        c=lin(r.choice(('f4bccc','f0a8bc','f8d0da','7aa860'))); tube('far',[(x,-1,z),(x,3,z)],.3,5,lin('6a5040')); [boulder(x+r.uniform(-1.6,1.6),4+r.uniform(-.6,1.6),z+r.uniform(-1.6,1.6),r.uniform(1.5,2.3),(1,.8,1),mul(c,r.uniform(.85,1.05)),'far',seed=i*3+k,rough=.4,cut=False) for k in range(3)]
    for i in range(18): a=i*.35; hill(170*math.cos(a),-10,170*math.sin(a),42+14*math.sin(i*2.1),(1.5,.7,1),lin('7a9a8a' if i%2 else '8aa8a0'),i)
    for y,w in ((0,7),(6,6),(11.5,5),(16.5,4)):    # 遠くの塔
        rbox('far',58-w/2,58+w/2,y,y+4.4,-62-w/2,-62+w/2,bev=0,col=lin('d8c8b0')); farroof((58-w*.95,y+4.2,-62-w*.95),(58+w*.95,y+6.6,-62+w*.95),'x',lin('4a5a68'))
    FAR[0]=False
CF.extra=EX
finish('shrine',((.88,.86,.98,1),1.),{'dir':[.5,.7,-.55],'color':'#ffe9cf','power':4.2},'#b7cdf5')
