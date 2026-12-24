# ---- 小物と店 ----（at() の中で使う。+z が正面、y が上）
def both(f,*a,**k):
    for y in (0,math.pi):
        with at(yaw=y): f(*a,**k)
GL=lambda h,k=1.: tuple(v*k for v in lin(h))      # 光る色
def glow(x0,x1,y0,y1,z,c,l=.10,depth=.01):
    rbox('neon',x0,x1,y0,y1,z-depth,z,bev=0,col=c,skip='xXyYz')
    if l: 
        n=max(1,int((x1-x0)/2)); 
        for i in range(n): lamp((x0+(i+.5)*(x1-x0)/n,(y0+y1)/2,z+.4),tuple(v*(x1-x0)*(y1-y0)/n*l*CF.neon for v in c),.2)
def ntube(pts,c,r=.022,l=.05):
    tube('neon',pts,r,5,col=c)
    if l: p=np.mean(np.array(pts),0); lamp((p[0],p[1],p[2]+.3),tuple(v*l*len(pts)*CF.neon for v in c),.15)
def lantern(x,y,z,c='ff5a34',s=1,h=1.25,l=.22,txt=None):
    g=GL(c,1.05)
    with at(x,y,z,s=s):
        pr=[]; n=7
        for i in range(n+1):
            t=i/n; r=.13+.10*math.sin(t*math.pi)**.6; pr.append((r,-.25*h+t*.5*h)); 
            if i<n: pr.append((r+.012,-.25*h+(t+.5/n)*.5*h))
        lathe('neon',pr,12,g,smooth=2); 
        for yy in (-.25*h-.05,.25*h): lathe('plain',[(0,yy),(.125,yy),(.125,yy+.05),(0,yy+.05)],10,T('1c1816'))
        tube('plain',[(0,.25*h+.05,0),(0,.25*h+.22,0)],.008,4,T('1c1816'))
    lamp((x,y-.25*s*h-.25,z),mul(g,l*s*CF.neon),.2)
def wirep(p,q,sag=.4,r=.012,c='141418',n=9): tube('plain',[(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n-4*sag*(i/n)*(1-i/n),p[2]+(q[2]-p[2])*i/n) for i in range(n+1)],r,4,T(c),caps=False)
def noren(w,h,c,y,z,n=4,k='cloth'):
    tube('wood',[(-w/2-.08,y,z),(w/2+.08,y,z)],.018,6,T('8a6238')); e=w/n
    for i in range(n):
        P=[];N=[];U=[]
        for j in range(5):
            for q in range(4): x=-w/2+i*e+.012+(e-.024)*q/3; P.append((x,y-h*j/4,z+.03*math.sin(x*9+j*.8)*j/4));N.append((-.25*math.cos(x*9),.05,1));U.append((x,j*.2))
        grid(k,P,N,U,3,4,col=jit(c,.05))
def awn(w,d,y,z,c1,c2,n=None,drop=.45):
    n=n or max(4,int(w/.42)); e=w/n
    for i in range(n):
        c=c1 if i%2 else c2; P=[];N=[];U=[]
        for j in range(5):
            t=j/4
            for q in (0,1): P.append((-w/2+(i+q)*e,y-drop*t-.06*math.sin(t*3.14),z+d*t));N.append((0,1,.5));U.append(((i+q)*e,t))
        for q in (0,1): P.append((-w/2+(i+q)*e,y-drop-.20,z+d+.01));N.append((0,.3,1));U.append(((i+q)*e,1.2))
        grid('cloth',P,N,U,1,5,col=c)
    for x in (-w/2+.05,w/2-.05): tube('metal',[(x,y-.75,z),(x,y-drop+.02,z+d-.04)],.014,5,T('8a8e94'))
def shutter(w,h,c,z):
    n=int(h/.11)
    for i in range(n): rbox('plain',-w/2,w/2,i*h/n+.006,(i+1)*h/n-.006,z-.02,z+(.018 if i%2 else .006),bev=.005 if not LITE else 0,col=jit(c,.04),skip='zyY')
    rbox('plain',-w/2-.05,w/2+.05,h,h+.24,z-.05,z+.16,bev=.02,col=mul(c,.8),skip='z')
    for x in (-w/2-.05,w/2-.01): rbox('metal',x,x+.06,0,h,z-.02,z+.05,bev=.006,col=T('8a8e92'),skip='z')
GOODS=['e0483a','f0b429','3a86d8','42a860','f2ece0','8c56c8','ff8a3c','e86aa0','2c3a52']
def shelfin(w,h,z,rows=3):
    """店の中の棚（浅い奥行きに商品を並べる）"""
    for r in range(rows):
        y=.35+r*(h-.5)/rows; rbox('wood',-w/2,w/2,y-.03,y,z-.02,z+.12,bev=0,col=T('b08a5a'),skip='zxX'); x=-w/2+.06
        while x<w/2-.12:
            q=rnd(.07,.2); g=rnd(.12,(h-.6)/rows*.8); 
            if random.random()<.85: rbox('gloss',x,min(x+q,w/2-.03),y,y+g,z,z+.09,bev=0,col=mul(C(random.choice(GOODS)),rnd(.6,1.)),skip='zy')
            x+=q+rnd(.01,.06)*(3 if LITE else 1)
def shopfront(w,h,z,style=0,accent='c8452f',lit='ffd9a0',name=None,night=True,k=1.):
    """1 階の店がまえ：わく・ガラス・中のたな・ドア・足もと・ひさし・看板"""
    a=T(accent); fr=T('3a332e'); L=GL(lit,.62*k if night else .5*k)
    if style==2: shutter(w,h,T('8a9094'),z)
    else:
        glow(-w/2,w/2,.02,h,z+.004,L,.05*k if night else .01); shelfin(w*.92,h*.92,z+.01,3)
        rbox('stone',-w/2,w/2,0,.34,z,z+.16,bev=.012,col=T('7a6e64'),skip='z',sub=1.2) if style==0 else rbox('wood',-w/2,w/2,0,.75,z,z+.15,bev=.012,col=T('6a4a30'),skip='z',sub=1.2)
        for x in [ -w/2+i*w/max(2,int(w/1.05)) for i in range(max(2,int(w/1.05))+1)]: rbox('wood',x-.04,x+.04,0,h,z+.02,z+.17,bev=.01,col=fr,skip='zyY')
        rbox('wood',-w/2,w/2,h*.74,h*.74+.05,z+.03,z+.15,bev=.006,col=fr,skip='zxX')
        # 引き戸
        dx=-w*.22 if w>2.6 else 0
        rbox('wood',dx-.48,dx+.48,.02,h*.74,z+.10,z+.165,bev=.008,col=mul(fr,1.5),skip='z'); 
        for q in range(3): glow(dx-.40,dx+.40,.75+q*.36,.75+q*.36+.31,z+.172,mul(L,1.25),0); 
        rbox('metal',dx+.38,dx+.42,.95,1.15,z+.165,z+.185,bev=0,col=T('c0b090'))
    rbox('plain',-w/2-.08,w/2+.08,h,h+.14,z-.02,z+.22,bev=.015,col=mul(a,.7),skip='z')
    if name:
        sign(name,w*.92,.74,0,h+.80,z+.14,0,lin(accent),(1.,.93,.78),glow='text' if night else None)
def lamppost(x,z,h,c='26262c',col='fff0d0',l=.9,arm=.55,yaw=0):
    with at(x,0,z,yaw):
        lathe('plain',[(0,0),(.16,0),(.16,.05),(.12,.12),(.09,.5),(.062,.62),(.05,h*.6),(.04,h),(0,h)],12,T(c)); tube('plain',[(0,h-.25,0),(arm*.4,h+.02,0),(arm,h+.08,0)],.028,6,T(c)); rbox('plain',arm-.22,arm+.26,h+.03,h+.12,-.12,.12,bev=.02,col=T(c)); rbox('neon',arm-.17,arm+.21,h+.012,h+.032,-.085,.085,bev=0,col=GL(col,1.15)); lamp((arm,h-.12,0),mul(lin(col),l*CF.neon),.15)
def cone(x,z,yaw=0,c='f0602a'):
    with at(x,0,z,yaw): rbox('matte',-.18,.18,0,.03,-.18,.18,bev=.01,col=C('1e1e20'),skip='y'); lathe('gloss',[(.13,.03),(.10,.2),(.095,.21)],12,C(c)); lathe('gloss',[(.095,.21),(.068,.36)],12,C('f4f2ee')); lathe('gloss',[(.068,.36),(.03,.56),(0,.57)],12,C(c))
def binb(x,z,yaw=0,c='3a5a86',s=1.):
    with at(x,0,z,yaw,s=s): lathe('gloss',[(0,0),(.20,0),(.26,.72),(.275,.72),(.275,.76),(.25,.80),(.12,.86),(0,.87)],16,C(c)); [tube('gloss',[(.24*math.cos(a),.08,.24*math.sin(a)),(.265*math.cos(a),.7,.265*math.sin(a))],.012,4,mul(C(c),.8)) for a in np.linspace(0,5.5,8)]
def beercrate(x,y,z,yaw,c):
    with at(x,y,z,yaw):
        for q in (-.2,.2): rbox('gloss',q-.012,q+.012,0,.30,-.16,.16,bev=0,col=C(c)); rbox('gloss',-.2,.2,0,.12,q*.75-.012,q*.75+.012,bev=0,col=C(c)); rbox('gloss',-.2,.2,.22,.30,q*.75-.012,q*.75+.012,bev=0,col=C(c))
        rbox('gloss',-.2,.2,0,.02,-.16,.16,bev=0,col=mul(C(c),.6))
        for i in range(4):
            for j in range(3): lathe('gloss',[(.034,.02),(.034,.2),(.014,.27),(.014,.32),(0,.32)],6,C('3a2412'),cx=-.15+i*.1,cz=-.1+j*.1)
def bike(x,z,yaw,c='c23a34'):
    with at(x,0,z,yaw,rz=0,rx=.10):
        k=C(c); W=.33
        for q in (-.52,.52):
            with at(q,W,0): torus('matte',W-.02,.018,22,6,C('161618')); torus('chrome',W-.05,.008,22,4,T('b8bcc0')); [tube('chrome',[(0,0,0),((W-.05)*math.cos(a),(W-.05)*math.sin(a),0)],.003,3,T('a8acb0')) for a in np.linspace(0,5.8,8 if LITE else 14)]
        P=lambda *p:tube('gloss',list(p),.018,6,k); P((-.52,W,0),(-.12,.30,0),(-.20,.82,0),(-.52,W,0)); P((-.12,.30,0),(.34,.78,0),(-.18,.70,0)); P((.52,W,0),(.36,.86,0),(.34,.98,0)); tube('chrome',[(.22,1.0,-.24),(.36,1.0,-.12),(.36,1.0,.12),(.22,1.0,.24)],.012,5,T('b8bcc0')); rbox('matte',-.34,-.06,.84,.90,-.07,.07,bev=.02,col=C('1a1a1c'))
        for y in (.86,1.06): tube('metal',[(.40,y,-.16),(.68,y,-.16),(.68,y,.16),(.40,y,.16),(.40,y,-.16)],.007,4,T('8a8e92'))
        for a in range(6): tube('metal',[(.40+a*.056,.86,-.16),(.40+a*.056,1.06,-.16)],.004,3,T('8a8e92')); tube('metal',[(.40+a*.056,.86,.16),(.40+a*.056,1.06,.16)],.004,3,T('8a8e92'))
def pot(x,z,s=1.,c='a8603a',kindp='leaf',col=(.9,.95,.8),y=0):
    with at(x,y,z,rnd(0,6),s=s): lathe('plaster',[(0,0),(.17,0),(.24,.32),(.27,.32),(.27,.38),(.22,.38),(.21,.33),(0,.33)],14,T(c)); leafball(0,.68,0,.36,6 if LITE else 10,col,kindp)
def planter(w,h,d,c='8a8478',col=(.9,.95,.8),fl=True):
    rbox('conc',-w/2,w/2,0,h,-d/2,d/2,bev=.03,col=T(c),sub=.8,skip='y'); rbox('dirt',-w/2+.08,w/2-.08,h-.01,h+.015,-d/2+.08,d/2-.08,bev=0,col=T('4a3626'),skip='y')
    n=max(2,int(w/.5))
    for i in range(n): leafball(-w/2+(i+.5)*w/n,h+.22,0,min(.36,d*.55),5 if LITE else 8,jit(col,.1),sq=.8)
    if fl: flowers(w-.2,d-.1,h+.12,int(w*(5 if LITE else 11)))
def flowers(w,d,y,n,cols=('e84a6a','f6c840','f4f0ea','a06ad8','f08038')):
    c0=random.choice(cols)
    for i in range(n):
        x,z,h,a,r=rnd(-w/2,w/2),rnd(-d/2,d/2),rnd(.14,.34),rnd(0,6.3),rnd(.05,.085); g=C('4f8a34')
        for q in range(2): t=a+q*1.6; dx,dz=math.cos(t)*.05,math.sin(t)*.05; quad('matte',[(x-dx,y,z-dz),(x+dx,y,z+dz),(x+dx*1.6,y+h*.85,z+dz*1.6)],col=jit(g,.2))
        c=jit(C(c0 if random.random()<.7 else random.choice(cols)),.1); pts=[(x+r*math.cos(a+1.2566*j),y+h+.02*math.sin(j*2.1),z+r*math.sin(a+1.2566*j)) for j in range(5)]; add('matte',[(x,y+h-.02,z)]+pts,[(0,1,0)]*6,[(0,0)]*6,sum([[0,j+1,(j+1)%5+1] for j in range(5)],[]),c); quad('matte',[(x-.018,y+h+.01,z-.018),(x+.018,y+h+.01,z-.018),(x+.018,y+h+.01,z+.018),(x-.018,y+h+.01,z+.018)],col=C('f8d850'))
def tuft(x,z,h=.35,n=3,col=(.9,1,.7),y=0,w=.35):
    for i in range(n): a=i*3.1416/n+rnd(-.3,.3); dx,dz=math.cos(a)*w,math.sin(a)*w; quad('blade',[(x-dx,y+h,z-dz),(x+dx,y+h,z+dz),(x+dx,y-.01,z+dz),(x-dx,y-.01,z-dz)],uv=[(0,1),(1,1),(1,.02),(0,.02)],col=jit(col,.12))
def bench(w=1.8,wood='a87848',back=True):
    for x in (-w/2+.18,w/2-.18): rbox('metal',x-.03,x+.03,0,.42,-.2,.2,bev=.01,col=T('3a3c40'),skip='y'); back and tube('metal',[(x,.4,-.19),(x,.85,-.27)],.02,5,T('3a3c40'))
    for i in range(4): rbox('wood',-w/2,w/2,.42,.455,-.2+i*.105,-.2+i*.105+.09,bev=.008,col=jit(T(wood),.08))
    if back:
        for i in range(3): rbox('wood',-w/2,w/2,.54+i*.115,.54+i*.115+.095,-.235-i*.02,-.205-i*.02,bev=.008,col=jit(T(wood),.08))
def palm(x,z,h=6,lean=.5,seed=0):
    r=random.Random(seed); a=r.uniform(0,6.3); n=16; P=[(x+math.cos(a)*lean*(i/n)**1.8,h*i/n,z+math.sin(a)*lean*(i/n)**1.8) for i in range(n+1)]
    pr=[]; V=[];N=[];U=[]
    for i,p in enumerate(P):
        for e in (0,1):
            rr=(.26-.13*i/n)*(1.16 if e else .94)+(.10 if i==0 else 0)
            for j in range(10): t=6.2832*j/9; V.append((p[0]+rr*math.cos(t),p[1]+e*.12,p[2]+rr*math.sin(t)));N.append((math.cos(t),.35 if e else -.2,math.sin(t)));U.append((j/9,-p[1]/1.2))
    grid('wood',V,N,U,9,2*n+1,T('8a6a48')); t=P[-1]
    for i in range(6): sphere('wood',(t[0]+.2*math.cos(i),t[1]-.12,t[2]+.2*math.sin(i)),.11,8,T('7a5a30'))
    nf=9 if LITE else 14
    for i in range(nf):
        b=i*2.39996; up=.9 if i%3==0 else .5 if i%3==1 else .15; L=r.uniform(2.1,2.7); m=8; d=np.array((math.cos(b),0,math.sin(b))); s=np.array((-d[2],0,d[0])); 
        pt=[np.array(t)+d*L*(q/m)*(1-.15*(q/m))+np.array((0,1,0))*(up*L*.5*(q/m)-1.75*(q/m)**2*(1.2-up*.5)) for q in range(m+1)]
        for sd in (-1,1):       # 羽のような葉：片側ずつ細い葉をならべる
            for q in range(1,m*2+1):
                f=q/(m*2); u=min(int(f*m),m-1); c0=pt[u]+(pt[u+1]-pt[u])*(f*m-u); tn=pt[u+1]-pt[u]; tn=tn/np.linalg.norm(tn); w=.62*math.sin(math.pi*min(1,f*.86+.12))+.05; e=c0+s*sd*w+tn*w*.55+np.array((0,-.28*w,0)); nn=np.array((0,1,0))+s*sd*.4; g=C('5f9a3a' if i%2 else '4c8632'); hw=tn*.05
                add('leafc',[c0-hw,c0+hw,e],[nn]*3,[(0,0)]*3,[0,1,2],jit(g,.18))
        tube('leafc',pt,.018,4,C('7a9a4a'))
def torch(x,y,z,h=.0):
    lathe('metal',[(0,y),(.10,y),(.12,y+.05),(.26,y+.22),(.30,y+.26),(.26,y+.27),(.2,y+.2),(0,y+.18)],14,T('4a3a2a'),cx=x,cz=z)
    for i in range(5): sphere('rock',(x+.11*math.cos(i*1.25),y+.24,z+.11*math.sin(i*1.25)),.07,6,T('2a1c14'))
    for r,hh,c in ((.15,.62,'ff7a1c'),(.10,.46,'ffc040'),(.05,.3,'fff2b0')): lathe('neon',[(r*.6,y+.22),(r,y+.32),(r*.75,y+.22+hh*.5),(r*.3,y+.22+hh*.8),(0,y+.22+hh)],9,GL(c,1.2),cx=x,cz=z)
    lamp((x,y+.75,z),mul(lin('ff9a40'),.55*CF.neon),.2)
def tarp(w,d,h,c):
    P=[];N=[];U=[]; n=10
    for j in range(n+1):
        for i in range(n+1): u,v=i/n*2-1,j/n*2-1; e=max(abs(u),abs(v)); y=h*(1-max(0,(e-.7)/.3)**2)*(1+.06*math.sin(u*7+v*5)); P.append((u*w/2,max(y,.01),v*d/2));N.append((u*.4,1,v*.4));U.append((u*w,v*d))
    grid('cloth',P,N,U,n,n,col=c)
def pallet(y=0,s=1.2):
    for i in range(6): rbox('wood',-s/2+i*s/6+.01,-s/2+(i+1)*s/6-.02,y+.10,y+.125,-s/2+.05,s/2-.05,bev=.004,col=jit(T('b08c5c'),.12),skip='')
    for z in (-s/2+.08,0,s/2-.08): rbox('wood',-s/2,s/2,y+.02,y+.10,z-.04,z+.04,bev=.004,col=jit(T('9a7848'),.08)); rbox('wood',-s/2,s/2,y,y+.02,z-.05,z+.05,bev=0,col=T('9a7848'))
def puddle(x,z,rx,rz,seed=0):
    r=random.Random(seed); n=18; P=[(x,.016,z)]+[(x+rx*math.cos(6.2832*i/n)*r.uniform(.75,1.1),.016,z+rz*math.sin(6.2832*i/n)*r.uniform(.75,1.1)) for i in range(n)]; add('water',P,[(0,1,0)]*(n+1),[(0,0)]*(n+1),sum([[0,i+1,(i+1)%n+1] for i in range(n)],[]),C('20242e'))
def manhole(x,z,r=.33):
    cyl('checker',r,0,.018,22,.004,T('5a5c60'),cx=x,cz=z); 
    with at(x,.018,z,rx=-math.pi/2): torus('metal',r+.02,.018,22,5,T('4a4c50'))
def pipes(x,y0,y1,z,c='8a8e94',n=2):
    for i in range(n):
        q=x+i*.14; tube('metal',[(q,y0,z+.07),(q,y1,z+.07)],.045,8,T(c)); [rbox('metal',q-.065,q+.065,y,y+.04,z,z+.12,bev=.004,col=T('6a6e74'),skip='z') for y in np.arange(y0+.4,y1,1.5)]
def poster(x,y,w,h,z,c1,c2,seed=0):
    r=random.Random(seed); rbox('plain',x-w/2,x+w/2,y-h/2,y+h/2,z,z+.012,bev=0,col=T(c1),skip='z'); rbox('plain',x-w*.42,x+w*.42,y+h*.12,y+h*.42,z+.012,z+.016,bev=0,col=T(c2),skip='z')
    for i in range(4): rbox('plain',x-w*.4,x-w*.4+w*r.uniform(.4,.8),y-h*.02-i*h*.1,y-h*.02-i*h*.1+h*.045,z+.012,z+.016,bev=0,col=T('2a2a30'),skip='z')
def pipex(x0,x1,y,z,r=.07,c='8a8e94'):
    tube('metal',[(x0,y,z),(x1,y,z)],r,8,T(c)); [rbox('metal',x-.03,x+.03,y-r-.02,y+r+.02,z-r-.02,z+r+.02,bev=.004,col=T('5a5e64')) for x in np.arange(x0+.6,x1,2.2)]
def pinetree(x,z,h,snow=False,y=0,far=False):
    """針葉樹：段ごとに葉をならべる"""
    c=(.55,.72,.62); trunk(x,z,.17*h/6,y,y+h*.9,T('5a4230')); n=5 if LITE else 7
    for i in range(n):
        f=i/(n-1); yy=y+h*(.24+.70*f); r=h*.27*(1-f*.88); m=max(4,int((6 if LITE else 9)*(1-f*.5)))
        for j in range(m):
            a=j*6.2832/m+i*.7+rnd(-.2,.2); d=np.array((math.cos(a),0,math.sin(a))); s=np.array((-d[2],0,d[0])); p0=np.array((x,yy+r*.18,z)); p1=np.array((x,yy-r*.42,z))+d*r*rnd(.85,1.12); w=r*.55; nn=d*.5+np.array((0,.8,0)); cc=jit(c,.16)
            add('leaf',[p0-s*w*.5,p0+s*w*.5,p1+s*w,p1-s*w],[nn]*4,[(.2,.0),(.8,.0),(1,1),(0,1)],[0,1,2,0,2,3],cc)
            if snow: e=np.array((0,.05,0)); add('snow',[p0*.6+p1*.4-s*w*.42+e,p0*.6+p1*.4+s*w*.42+e,p1+s*w*.55+e*1.5-d*.12],[nn]*3,[(0,0)]*3,[0,1,2],T('f4f7fb'))
def sakura(x,z,h=5,r=2.,seed=0,col=(1,1,1),k='leafP',y=0):
    rr=random.Random(seed); trunk(x,z,.24,y,y+h*.52,T('5a463c'),bend=.25); t=np.array((x,y+h*.48,z)); n=4 if LITE else 6
    for i in range(n):
        a=i*6.2832/n+rr.uniform(-.3,.3); e=t+np.array((math.cos(a)*r*.62,h*rr.uniform(.14,.34),math.sin(a)*r*.62)); tube('wood',[t,(t+e)/2+np.array((0,.12,0)),e],.07,5,T('5a463c')); leafball(e[0],e[1]+.15,e[2],r*rr.uniform(.48,.62),9 if LITE else 15,jit(col,.05),k,sq=.72)
    leafball(x,y+h*.86,z,r*.62,9 if LITE else 16,col,k,sq=.75)
def snowcap(it):
    a,b=it['a'],it['b']; w,d=b[0]-a[0],b[2]-a[2]
    if b[1]<.3 or w<.5 or d<.5 or it['m']=='snow' or 'Y' in hidden(a,b): return
    if ((OCC[:,1]<=b[1]+.01)&(OCC[:,4]>=b[1]+.25)&(OCC[:,0]<b[0]-.1)&(OCC[:,3]>a[0]+.1)&(OCC[:,2]<b[2]-.1)&(OCC[:,5]>a[2]+.1)).any() and w*d<6: return
    if w*d<.9 and min(w,d)<.6: return
    nx,nz=max(3,int(w/(.9 if LITE else .55))),max(3,int(d/(.9 if LITE else .55))); P=[];U=[]
    for j in range(nz+1):
        for i in range(nx+1):
            u,v=i/nx*2-1,j/nz*2-1; ex=min((1-abs(u))*w/2,(1-abs(v))*d/2); h=.13*min(1,(ex/.22))**.5+.035*math.sin(a[0]+u*w*1.3)*math.sin(a[2]+v*d*1.1)*(ex>0)
            P.append(((a[0]+b[0])/2+u*(w/2+.05),b[1]+(h if ex>0 else -.05),(a[2]+b[2])/2+v*(d/2+.05))); U.append((P[-1][0]/5,P[-1][2]/5))
    P=np.array(P); g=P.reshape(nz+1,nx+1,3); dy_x=np.gradient(g[...,1],axis=1)/(w/nx); dy_z=np.gradient(g[...,1],axis=0)/(d/nz); N=np.stack([-dy_x,np.ones_like(dy_x),-dy_z],-1).reshape(-1,3)
    grid('snow',P,N,U,nx,nz,T('f2f6fa'))
def icicles(x0,x1,y,z):
    x=x0
    while x<x1: h=rnd(.08,.38); lathe('water',[(.022,y),(.014,y-h*.5),(.001,y-h)],5,C('b8d4e8'),cx=x,cz=z); x+=rnd(.07,.3)
def fartree(x,z,h,c='2f5a34',snow=False,y=0):
    FAR[0]=True; r=h*.24
    for i in range(3): y0=y+h*(.15+.25*i); rr=r*(1-.27*i); lathe('far',[(rr,y0),(rr*.45,y0+h*.2),(0,y0+h*.42)],8,jit(C('dfe8ee') if snow and i!=1 else C(c),.12),cx=x,cz=z)
    FAR[0]=False
def k_wagon(a,b,c):
    """貨車：波板の横・とびら・はしご・台わく・車輪"""
    W,Dp=b[0]-a[0],b[2]-a[2]; H=b[1]-a[1]
    with at((a[0]+b[0])/2,a[1],(a[2]+b[2])/2):
        X,Z=W/2,Dp/2; rbox('rust',-X+.03,X-.03,0,H,-Z+.06,Z-.06,bev=.02,col=mul(c,.8),skip='yYzZ',sub=.9)
        for yw in (0,math.pi):
            with at(yaw=yw):
                for q in (-1,1): 
                    with at(q*(X/2+.55),0,0): corrug('plain',X-1.1,H-.16,.08,Z-.01,c,st=.34)
                rbox('plain',-1.1,1.1,.04,H-.08,Z-.05,Z+.05,bev=.02,col=mul(c,1.12),sub=.9,skip='z')
                for q in (-.55,.55):
                    tube('plain',[(q-.5,.2,Z+.055),(q+.5,H-.25,Z+.055)],.022,5,mul(c,.8)); tube('plain',[(q+.5,.2,Z+.055),(q-.5,H-.25,Z+.055)],.022,5,mul(c,.8))
                rbox('plain',-.03,.03,.04,H-.08,Z+.03,Z+.075,bev=.006,col=mul(c,.7),skip='z'); rbox('metal',.08,.14,.9,1.25,Z+.05,Z+.09,bev=.006,col=T('b8bcc0'),skip='z')
                for y in (.0,H-.1): rbox('metal',-X,X,y,y+.09,Z-.03,Z+.06,bev=.012,col=T('50545a'),skip='z')
                for x in (-X+.05,X-.05): rbox('plain',x-.05,x+.05,.05,H-.05,Z-.06,Z+.05,bev=.012,col=mul(c,.72),skip='z')
                for i in range(6): tube('metal',[(X-.62,.25+i*.36,Z+.09),(X-.22,.25+i*.36,Z+.09)],.014,5,T('b0b4b8'))
                for x in (X-.62,X-.22): tube('metal',[(x,.1,Z+.09),(x,H-.1,Z+.09)],.016,5,T('b0b4b8'))
                bigtext('JF-%d'%(300+int(a[0]*7)%90),.34,-X+1.1,H*.62,Z+.03,0,T('eceae2'),depth=.004)
                rbox('metal',-X,X,-.32,-.05,Z-.32,Z-.18,bev=.02,col=T('3a3c40'),sub=1.5)
        for q in (-1,1):
            tube('metal',[(q*X,-.1,0),(q*(X+.38),-.1,0)],.07,6,T('4a4c50')); cb('metal',q*(X+.42),-.1,0,.14,.26,.26,bev=.03,col=T('5a5c60'))
            for zz in (-.75,.75):
                for w in (-.42,.42):
                    with at(q*(X-1.2)+w,.38-a[1],zz,rx=math.pi/2): lathe('metal',[(0,-.06),(.34,-.06),(.38,-.05 if zz<0 else .05),(.34,.06),(.28,.05),(.12,.02),(.1,.08),(0,.08)],16,T('6a5a50'))
            rbox('metal',q*(X-1.2)-.75,q*(X-1.2)+.75,-.3+.12,-.02+.05,-1.02,-.9,bev=.02,col=T('3a3c40')); rbox('metal',q*(X-1.2)-.75,q*(X-1.2)+.75,-.18,.03,.9,1.02,bev=.02,col=T('3a3c40'))
def nicecar(a,b,c,top,taxi=False):
    """車：なめらかな横顔を押し出して、ガラス・ライト・バンパー・ミラーを付ける"""
    W,Dp=b[0]-a[0],b[2]-a[2]; al=W>Dp; L,w=(W,Dp) if al else (Dp,W); k='gloss'
    with at((a[0]+b[0])/2,0,(a[2]+b[2])/2,0 if al else math.pi/2):
        X,Z=L/2,w/2; y0=.24; belt=.92; pr=[(-X,.42),(-X+.03,.72),(-X+.12,.84),(-X+.55,.90),(-.95,belt),(.98,belt),(X-.85,.87),(X-.16,.72),(X-.01,.55),(X,.40)]
        m=len(pr); zs=[-Z,-Z+.05,-Z+.16,0,Z-.16,Z-.05,Z]; dy=[-.09,-.03,0,.015,0,-.03,-.09]; P=[];N=[];U=[]
        for j,z in enumerate(zs):
            for i,(x,y) in enumerate(pr): P.append((x*(1-(.02 if j in(0,6) else 0)),y+dy[j],z)); t=(pr[min(i+1,m-1)][0]-pr[max(i-1,0)][0],pr[min(i+1,m-1)][1]-pr[max(i-1,0)][1]); l=math.hypot(*t); s=(z/Z)**5; N.append((-t[1]/l,t[0]/l*(1-abs(s)*.6),s*1.2)); U.append((x,z))
        grid(k,P,N,U,m-1,6,col=c)
        for s in (-1,1):       # 横の面（車輪の所はくりぬいた形）
            z=s*Z; arch=[]; 
            def arc(cx): return [(cx-.42*math.cos(t),.33+.42*math.sin(t)) for t in np.linspace(0,math.pi,8)]
            bot=[(-X,.42),(-X+.05,y0)]+arc(-X+.8)+arc(X-.8)+[(X-.03,y0),(X,.40)]; tp=lambda x:np.interp(x,[q[0] for q in pr],[q[1] for q in pr])-.09
            P=[];N=[]; 
            for (x,y) in bot: P+=[(x,y,z*(.97 if y<.3 else 1)),(x,(max(y,.1)+tp(x))/2,z*1.012),(x,tp(x),z)]; N+=[(0,-.25,s),(0,0,s),(0,.3,s)]
            I=[]
            for i in range(len(bot)-1):
                for q in (0,1): A=i*3+q; I+=[A,A+1,A+4,A,A+4,A+3]
            add(k,P,N,[(0,0)]*len(P),I,c)
            for cx in (-X+.8,X-.8): 
                Q=arc(cx); add('matte',[(x,y,z*.99) for x,y in Q]+[(x,y,z*.72) for x,y in Q],[(0,-1,0)]*16,[(0,0)]*16,sum([[i,i+1,i+9,i,i+9,i+8] for i in range(7)],[]),C('121214')); lathe_wheel(cx,z*.93,s)
            rbox('matte',-X+1.3,X-1.3,y0-.02,y0+.08,min(z,z-s*.1),max(z,z-s*.1)+.0,bev=.01,col=C('18181a')); rbox('chrome',-.1,.1,.74,.77,z,z+s*.02,bev=0,col=T('c8ccd0')); rbox('chrome',-.95,-.75,.74,.77,z,z+s*.02,bev=0,col=T('c8ccd0'))
            for x in (-.42,.62): rbox('matte',x-.004,x+.004,.36,.84,z+s*.004,z+s*.012,bev=0,col=mul(c,.25))
            cb(k,.86,1.0,z+s*.09,.12,.12,.16,bev=.03,col=c)
        # 屋根とガラス
        rx0,rx1,bx0,bx1=-.95,.42,-1.42,1.06; zt=Z-.24; zb=Z-.07; R=top
        rbox(k,rx0,rx1,R-.05,R,-zt,zt,bev=.03,col=c,sub=.8)
        for s in (-1,1):
            quad('glass',[(bx0+.05,belt-.02,s*zb),(bx1-.05,belt-.02,s*zb),(rx1,R-.04,s*zt),(rx0,R-.04,s*zt)],col=C('10161c'),uv=[(0,0)]*4)
            for x0,x1 in ((bx0,rx0),(bx1,rx1),(-.32,-.30)): tube(k,[(x0,belt-.03,s*zb),(x1,R-.03,s*zt)],.035,5,c)
        quad('glass',[(bx1,belt-.02,-zb),(bx1,belt-.02,zb),(rx1,R-.03,zt),(rx1,R-.03,-zt)],col=C('141c24'),uv=[(0,0)]*4); quad('glass',[(bx0,belt-.02,-zb),(bx0,belt-.02,zb),(rx0,R-.03,zt),(rx0,R-.03,-zt)],col=C('141c24'),uv=[(0,0)]*4)
        for s in (-1,1):
            cb('neon',X-.07,.62,s*(Z-.27),.12,.12,.34,bev=.03,col=(.95,.97,1.)); cb('neon',-X+.02,.66,s*(Z-.24),.06,.13,.30,bev=.02,col=(.75,.05,.04))
        cb('matte',X-.03,.42,0,.10,.14,w-.1,bev=.03,col=C('1c1c1f')); cb('matte',-X+.03,.42,0,.10,.14,w-.1,bev=.03,col=C('1c1c1f')); cb('matte',X-.02,.60,0,.04,.10,w-1.1,bev=.01,col=C('101012')); cb('plain',X+.022,.44,0,.012,.12,.36,bev=0,col=T('f0eee6')); cb('plain',-X-.022,.50,0,.012,.12,.36,bev=0,col=T('f0eee6')); rbox('matte',-X+.2,X-.2,y0-.04,y0+.05,-Z+.2,Z-.2,bev=0,col=C('0c0c0e'))
def lathe_wheel(x,z,s):
    with at(x,.33,z,rx=math.pi/2*s):
        lathe('matte',[(0,-.1),(.22,-.1),(.31,-.09),(.33,-.05),(.33,.05),(.31,.09),(.22,.10)],18,C('1a1a1d')); lathe('chrome',[(.22,.10),(.20,.06),(.17,.05),(.06,.08),(0,.085)],18,T('b4b8be'))
        for i in range(5): a=i*1.2566; tube('chrome',[(.05*math.cos(a),.085,.05*math.sin(a)),(.2*math.cos(a),.075,.2*math.sin(a))],.02,4,T('d0d4d8'))
def traincar(a,b,stripe='2a9a5a'):
    """電車：丸い屋根・窓・ドア・帯・車輪・連結"""
    W,Dp=b[0]-a[0],b[2]-a[2]
    with at((a[0]+b[0])/2,0,(a[2]+b[2])/2):
        X,Z=W/2,Dp/2; y0,y1=a[1],b[1]; c=T('d4d9de'); n=max(2,int(W/3.4)); st=T(stripe)
        for yw in (0,math.pi):
            with at(yaw=yw):
                rbox('plain',-X,X,y0,.86,Z-.06,Z,bev=.02,col=c,sub=1.0,skip='z'); rbox('plain',-X,X,1.98,y1,Z-.06,Z,bev=.02,col=c,sub=1.0,skip='z')
                rbox('gloss',-X,X,.62,.78,Z-.01,Z+.012,bev=0,col=C(stripe),skip='z',sub=2); rbox('gloss',-X,X,.80,.84,Z-.01,Z+.012,bev=0,col=C('f0b020'),skip='z',sub=2); rbox('gloss',-X,X,2.06,2.14,Z-.01,Z+.012,bev=0,col=C(stripe),skip='z',sub=2)
                for i in range(8): rbox('plain',-X,X,y0+.08+i*.14,y0+.10+i*.14,Z-.01,Z+.010,bev=0,col=mul(c,.86),skip='z') if y0+.12+i*.14<.6 else None
                e=W/n
                for i in range(n):
                    x=-X+(i+.5)*e
                    for q in (-1,1):    # ドア
                        x0,x1=(x+.02,x+.62) if q>0 else (x-.62,x-.02); rbox('metal',x0,x1,-.02,1.98,Z-.05,Z+.004,bev=.02,col=T('c0c5ca'),sub=1.,skip='z'); glow(x0+.10,x1-.10,.95,1.75,Z+.014,GL('fff4dc',.75),.03)
                    rbox('gloss',x-.66,x-.62,.0,2.0,Z-.03,Z+.02,bev=0,col=C('30343a'),skip='z'); rbox('gloss',x+.62,x+.66,.0,2.0,Z-.03,Z+.02,bev=0,col=C('30343a'),skip='z')
                    for q in (-1,1):    # 窓
                        x0,x1=sorted((x+q*.72,x+q*(e/2-.06))); rbox('plain',x0,x1,.84,2.0,Z-.06,Z-.03,bev=0,col=c,skip='z')
                        if x1-x0>.35: rbox('gloss',x0+.02,x1-.02,.94,1.90,Z-.04,Z+.006,bev=.02,col=C('2a2e34'),skip='z'); glow(x0+.08,x1-.08,1.0,1.84,Z+.012,GL('ffeccc',.62),.03); rbox('metal',x0+.05,x1-.05,1.56,1.59,Z+.008,Z+.022,bev=0,col=T('c8ccd0'),skip='z')
        for q in (-1,1):
            rbox('plain',min(q*X,q*(X-.08)),max(q*X,q*(X-.08)),y0,y1,-Z,Z,bev=.04,col=c,sub=.9); rbox('gloss',min(q*X,q*(X+.02)),max(q*X,q*(X+.02)),.55,.86,-Z+.04,Z-.04,bev=0,col=C(stripe)); 
            for zz in (-.72,.72): rbox('glass',min(q*X,q*(X+.02)),max(q*X,q*(X+.02)),1.05,1.98,zz-.55,zz+.55,bev=0,col=C('141a22')); cb('neon',q*(X+.02),.42,zz*1.4,.04,.14,.24,bev=0,col=(1.1,1.05,.9) if q>0 else (.9,.08,.06))
            rbox('metal',min(q*X,q*(X+.03)),max(q*X,q*(X+.03)),-.02,1.98,-.14,.14,bev=.01,col=T('b0b5ba'))
        P=[];N=[];U=[]; m=10
        for j in range(m+1):
            t=math.pi*j/m; yy,zz=y1-.02+.24*math.sin(t),Z*math.cos(t)*1.0
            for i in range(9): P.append((-X+W*i/8,yy,zz));N.append((0,math.sin(t)+.2,math.cos(t)*.8));U.append((W*i/16,t))
        grid('plain',P,N,U,8,m,T('9aa0a6'))
        for q in (-1,1): add('plain',[(q*X,y1-.02+.24*math.sin(math.pi*j/m),Z*math.cos(math.pi*j/m)) for j in range(m+1)],[(q,0,0)]*(m+1),[(0,0)]*(m+1),sum([[0,j,j+1] for j in range(1,m)],[]),T('9aa0a6'))
        for x in np.arange(-X+1.6,X-1,3.6): rbox('plain',x-.9,x+.9,y1+.16,y1+.42,-.72,.72,bev=.04,col=T('8a9096')); [rbox('plain',x-.7+i*.3,x-.55+i*.3,y1+.415,y1+.43,-.6,.6,bev=0,col=T('4a4e54')) for i in range(5)]
        for x in (-X+1.8,X-1.8):
            for w in (-.8,.8):
                for zz in (-.72,.72):
                    with at(x+w,y0-.35+.40+.0,zz,rx=math.pi/2): lathe('metal',[(0,-.06),(.36,-.06),(.40,0),(.36,.06),(0,.06)],16,T('7a6a60'))
            rbox('metal',x-1.3,x+1.3,y0-.08,y0+.02,-1.0,1.0,bev=.02,col=T('3a3d42'))
def k_tent(x,z,c,yaw=0,L=2.4,w=2.2,h=1.5):
    with at(x,0,z,yaw):
        n=8
        for s in (-1,1):
            P=[];N=[];U=[]
            for j in range(7):
                for i in range(n+1): u,t=i/n,j/6; sag=-.10*math.sin(math.pi*t)*(1+.5*math.sin(u*math.pi)); P.append((-L/2+L*u,h*(1-t)+sag*.4-.05*math.sin(math.pi*u)*(1-t),s*(w/2*t+sag*.6)));N.append((0,w/2,s*h));U.append((u*3,t*2))
            grid('cloth',P,N,U,n,6,col=c); rbox('cloth',-L/2,L/2,0,.05,s*w/2-.05,s*w/2+.02,bev=0,col=mul(c,.6))
            for u in (-L/2,0,L/2): tube('plain',[(u,h*.55,s*w*.24),(u*1.18,.02,s*(w/2+.55))],.009,3,T('e8e0c8')); tube('metal',[(u*1.18,.0,s*(w/2+.55)),(u*1.18,.12,s*(w/2+.5))],.014,4,T('8a8e92'))
        for s in (-1,1):
            tube('metal',[(s*L/2,0,0),(s*L/2,h+.04,0)],.02,6,T('9a9ea4'))
            for q in (-1,1): quad('cloth',[(s*L/2,h-.03,0),(s*L/2,0.02,q*w/2),(s*(L/2+.06),.02,q*w*.2)],col=mul(c,.82),uv=[(0,0),(1,1),(0,1)])
        rbox('cloth',-L/2+.1,L/2-.1,.01,.05,-w/2+.12,w/2-.12,bev=0,col=T('4a5a6a')); 
        for q in (-.45,.4): sphere('cloth',(.0,.16,q),.3,10,T('d8923a' if q<0 else '3a6aa8'),sq=(2.6,.42,.8))
def crowdrail(x0,x1,z,h=.95,c='b8bcc2'): tube('metal',[(x0,h,z),(x1,h,z)],.028,7,T(c)); [tube('metal',[(x,0,z),(x,h,z)],.024,6,T(c)) for x in np.linspace(x0,x1,max(2,int((x1-x0)/1.6)+1))]
