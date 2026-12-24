# 新ステージ「湯けむり温泉街」（1対1・夕ぐれ）：まん中の湯だまりと東屋、2 階の渡りろうか、湯屋、足湯、旅館の町なみ
GD=M('stone','a89c8c'); STN=M('stone2','8f877a'); WN=M('wood','8a5a36'); WD2=M('wood2','6a4228'); WL=M('wall','ecdfc6'); RF=M('roof','3c4450'); TA=M('teamA','d84a5a'); TB=M('teamB','3a8ae0'); CO=M('conc','9a9286')
CF.remap.update(wall='stucco'); CF.base='7a7064'; random.seed(14); HALF=[22,15]; RED=T('b8402c'); DW=T('5a3a26'); BLK=T('241e1c')
WS=('c83a2a','2a4a7a','6a3a5a','2f5a4a')
box(-22,-1,-15,22,0,15,GD,mirror=False); outer_walls()
box(-22,0,-13.8,-21.2,3.2,13.8,TA,mirror=False); box(21.2,0,-13.8,22,3.2,13.8,TB,mirror=False)
BL=((-22,-13,7.4),(-13,-5,6.2),(-5,4,8.2),(4,13,6.6),(13,22,7.6))
for xa,xb,h in BL: box(xa,0,13.8,xb,h,15,WL,tag='ryo')
# まん中：湯だまりの島（石の段）と東屋の柱
box(-3.6,0,-2.8,3.6,.9,2.8,STN,mirror=False,tag='yu'); stairs(-4.8,-1.3,1.3,3,.3,.4,1,STN)
for x in (-3.2,): 
    for z in (-2.4,2.4): box(x-.16,.9,z-.16,x+.16,4.1,z+.16,WN,tag='post')
box(-1.1,.9,-.9,1.1,1.75,.9,STN,mirror=False,tag='tubo')
# 2 階の渡りろうか：階段で上がって、角を曲がる
box(-12.4,2.75,6.6,2.2,3.0,9.2,WN,tag='deck'); 
for x in (-12.0,-8.4,-4.8,-1.2,1.8):
    for z in (6.9,8.9): box(x-.14,0,z-.14,x+.14,2.75,z+.14,WD2,tag='leg')
stairs(-17.6,6.8,9.0,12,.25,.4333,1,WN); stairs(6.96,6.8,9.0,11,3.0/11,.4333,-1,WN)
rail(-12.4,6.65,-7.2,6.65,3,WN,h=.95); rail(-5.4,6.65,2.2,6.65,3,WN,h=.95); rail(-12.4,9.15,2.2,9.15,3,WN,h=.95)
box(-10.2,3,8.2,-8.8,4.1,9.0,WN); box(-2.6,3,6.8,-1.2,3.95,7.5,WD2)
# 湯屋（中には入れない）・へい・足湯・たる・石
box(-13.6,0,-8.6,-8.4,2.9,-4.4,WL,tag='yuya'); box(-17.6,0,-1.9,-17.0,2.3,1.9,WD2,tag='take'); box(-7.6,0,1.6,-7.1,2.2,4.6,WD2,tag='take'); box(-4.6,0,-9.8,-4.1,2.2,-6.6,WD2,tag='take')
box(-14.8,0,1.2,-11.4,.55,3.4,STN,tag='ashi'); box(-1.6,0,-12.6,1.4,.6,-10.6,STN,tag='ashi')
for x,z in ((-18.8,-6.4),(-18.0,-7.1),(-6.3,-11.9),(-15.2,-11.8)): cylv(x,z,.4,0,1.05,WN)
box(-19.4,0,-11.4,-18.0,1.1,-10.,WN); box(-11.0,0,-12.4,-9.7,1.15,-11.1,WN); box(-19.6,0,4.4,-17.8,1.15,5.5,CO,tag='iwa'); box(-6.4,0,-3.9,-5.0,1.2,-2.9,CO,tag='iwa')
def hiroof(w,dp,h,c='3c4450',n=None):
    roof(dict(a=(-w/2,0,-dp/2),b=(w/2,h,dp/2),ax='x',m='roof',l='a',s=1))
def steam(x,y,z,n,s=1.):
    r=random.Random(int(x*7+z*3)); c=T('f4f4f8')
def H(it,a,b,d,k):
    if a is None:
        if it['k']=='cylv' and it['m']=='wood':
            (x,z),r_=it['p'],it['r']; lathe('wood',[(0,0),(r_*.92,0),(r_,.05),(r_,1.05),(r_*.9,1.05),(r_*.9,.9),(0,.9)],18,T('c0905a'),cx=x,cz=z); [lathe('metal',[(r_-.005,y),(r_+.018,y+.01),(r_+.018,y+.07),(r_-.005,y+.08)],18,T('5a4a3a'),cx=x,cz=z) for y in (.14,.8)]; lathe('water',[(r_*.9,.94),(0,.95)],18,C('4a8a94'),cx=x,cz=z); return True
        return
    t=it['tag']; cx,cz=(a[0]+b[0])/2,(a[2]+b[2])/2
    if t=='yu':
        bx('stone',a,(b[0],.72,b[2]),T('8a8276'),bev=.03,sub=.7,skip='yY'); rr=random.Random(3)
        rbox('panel',a[0]-.05,b[0]+.05,.70,.9,a[2]-.05,b[2]+.05,bev=.03,col=T('b4aa9a'),sub=.7,skip='y'); return True
    if t=='tubo':       # 石の湯つぼ：お湯がわいている
        lathe('stone',[(1.22,.88),(1.18,1.5),(1.12,1.74),(.92,1.75),(.88,1.6)],22,T('8f877a')); lathe('water',[(.93,1.68),(0,1.69)],22,C('5aa8a8')); tube('wood',[(0,1.7,-.98),(0,2.35,-.9),(0,2.3,-.35)],.09,9,T('9aa04a')); tube('clear',[(0,2.24,-.34),(0,2.0,-.27),(0,1.70,-.25)],.05,7,C('d8f4ff'))
        for i in range(9): a_=i*.698; boulder(1.12*math.cos(a_),.98,1.0*math.sin(a_),.24,(1.1,.7,1),jit(T('847c70'),.12),'rock',seed=i)
        return True
    if t=='post':
        bx('wood',a,(b[0],b[1]+.05,b[2]),RED,bev=.02,sub=1.); bx('plain',(a[0]-.03,a[1],a[2]-.03),(b[0]+.03,a[1]+.2,b[2]+.03),BLK,bev=.01); return True
    if t=='deck':
        n=int(d[0]/.32)
        for i in range(n): rbox('wood',a[0]+i*d[0]/n+.004,a[0]+(i+1)*d[0]/n-.004,b[1]-.08,b[1],a[2],b[2],bev=.006,col=jit(T('b07a48'),.10),sub=1.2,skip='y')
        for z in (a[2]+.02,cz-.08,b[2]-.18): rbox('wood',a[0],b[0],a[1]-.06,b[1]-.08,z,z+.16,bev=.012,col=DW,sub=1.5)
        rbox('wood',a[0]+.05,b[0]-.05,a[1]+.05,b[1]-.09,a[2]+.1,b[2]-.1,bev=0,col=T('4a3020'),skip='YxXzZ',sub=1.2); return True
    if t=='leg': bx('wood',a,b,DW,bev=.015,sub=1.1,skip='yY'); bx('stone',(a[0]-.1,0,a[2]-.1),(b[0]+.1,.16,b[2]+.1),T('8a8276'),bev=.03,skip='y'); return True
    if t=='take':      # 竹がき
        al=d[0]>d[2]; L=max(d[0],d[2]); n=int(L/.13)
        with at(cx,0,cz,0 if al else math.pi/2):
            rbox('matte',-L/2+.03,L/2-.03,0,b[1]-.08,-.13,.13,bev=0,col=C('6a5a30'),skip='y')
            for i in range(n):
                x=-L/2+(i+.5)*L/n
                for q in (-1,1): tube('plain',[(x,0,q*.18),(x,b[1]-rnd(0,.06),q*.18)],.062,6,jit(T('b8a558'),.13))
            for y in (.35,1.1,b[1]-.35):
                for q in (-1,1): tube('plain',[(-L/2-.04,y,q*.26),(L/2+.04,y,q*.26)],.05,6,T('8a7a3a')); [torus_b(-L/2+.3+i*.9,y,q*.26) for i in range(int(L/.9))]
        return True
    if t=='ashi':
        al=.24; 
        for q in ((a[0],b[0],a[2],a[2]+al),(a[0],b[0],b[2]-al,b[2]),(a[0],a[0]+al,a[2]+al,b[2]-al),(b[0]-al,b[0],a[2]+al,b[2]-al)): rbox('stone',q[0],q[1],0,b[1]-.06,q[2],q[3],bev=.02,col=T('8f877a'),sub=.8,skip='y'); rbox('wood',q[0]-.04,q[1]+.04,b[1]-.06,b[1],q[2]-.03,q[3]+.03,bev=.012,col=jit(T('b88a58'),.05),sub=1.)
        rbox('water',a[0]+al,b[0]-al,.2,b[1]-.13,a[2]+al,b[2]-al,bev=0,col=C('5aa8a8'),skip='yxXzZ',sub=.8); return True
    if t=='iwa':
        rr=int(cx*3); boulder(cx,.42,cz,.8,(d[0]/1.6,.86,d[2]/1.55),T('857d72'),'rock',seed=rr,rough=.22); boulder(cx+d[0]*.35,.12,cz+d[2]*.4,.34,(1.2,.8,1),T('7a7268'),'rock',seed=rr+1); return True
    if t=='yuya': return yuya(it,a,b)
    if t=='ryo': return True
def torus_b(x,y,z): 
    with at(x,y,z,0): rbox('matte',-.05,.05,-.07,.07,-.055,.055,bev=0,col=C('2a2018'))
def halftimber(w,h,z,c,y0=0,n=None):
    n=n or max(2,int(w/1.5)); rbox('stucco',-w/2,w/2,y0,y0+h,z-.05,z,bev=0,col=c,skip='zxXyY',sub=.8)
    for i in range(n+1): x=-w/2+i*w/n; rbox('wood',x-.07,x+.07,y0,y0+h,z-.02,z+.06,bev=.01,col=DW,skip='z')
    for y in (y0,y0+h*.36,y0+h-.12): rbox('wood',-w/2,w/2,y,y+.13,z-.02,z+.07,bev=.01,col=DW,skip='z',sub=2)
def shoji(x0,x1,y0,y1,z,c,l=.10):
    glow(x0,x1,y0,y1,z,c,l); n=max(2,int((x1-x0)/.36)); m=max(2,int((y1-y0)/.34))
    for i in range(n+1): x=x0+(x1-x0)*i/n; w=.03 if i in(0,n) or i==n//2 else .012; rbox('wood',x-w,x+w,y0,y1,z,z+.035,bev=0,col=DW,skip='z')
    for j in range(m+1): y=y0+(y1-y0)*j/m; w=.03 if j in(0,m) else .012; rbox('wood',x0,x1,y-w,y+w,z,z+.03,bev=0,col=DW,skip='z')
def yuya(it,a,b):
    W_,D_=b[0]-a[0],b[2]-a[2]
    with at((a[0]+b[0])/2,0,(a[2]+b[2])/2,0 if it['s']>0 else math.pi):
        rbox('stucco',-W_/2+.05,W_/2-.05,.4,2.9,-D_/2+.05,D_/2-.05,bev=.01,col=T('ecdfc6'),sub=.8,skip='y'); rbox('stone',-W_/2-.03,W_/2+.03,0,.5,-D_/2-.03,D_/2+.03,bev=.03,col=T('8a8276'),sub=.9,skip='y')
        for yw,w,z in ((0,W_,D_/2),(math.pi,W_,D_/2),(math.pi/2,D_,W_/2),(-math.pi/2,D_,W_/2)):
            with at(yaw=yw):
                halftimber(w-.1,2.4,z-.02,T('ecdfc6'),.5)
                if yw in(0,math.pi):
                    shoji(-2.1,-.9,1.1,2.3,z+.05,GL('ffd89a',.95),.12); shoji(.95,2.1,1.1,2.3,z+.05,GL('ffd89a',.95),.12); rbox('wood',-.75,.75,.0,2.25,z-.02,z+.06,bev=.01,col=T('3a2418'),skip='z'); glow(-.66,.66,.1,2.1,z+.07,GL('ffcf8a',.55),.08)
                    noren(1.5,.95,T('2a4a7a' if yw==0 else 'b83a3a'),2.2,z+.16,3); 
                    with at(0,1.78,z+.22): bigtext('ゆ',.62,0,0,.0,0,T('f8f4e8'),'cloth',.004)
                    for q in (-1,1): lantern(q*1.0,2.3,z+.35,'ffb450',1.0,1.2,.35)
                else: shoji(-.7,.7,1.2,2.2,z+.05,GL('ffd89a',.9),.10)
        with at(0,2.86,0): hiroof(W_+1.3,D_+1.5,1.7)
        rbox('wood',-.7,.7,4.35,5.0,-.55,.55,bev=.02,col=DW); 
        for z in (-.56,.56): [rbox('wood',-.6,.6,4.42+i*.13,4.48+i*.13,z-.03,z+.03,bev=0,col=T('8a6238')) for i in range(4)]
        with at(0,4.98,0): hiroof(1.9,1.6,.5)
    return True
CF.hook=H
def X():
    r=random.Random(21); NM=('旅館 麻乃屋','まんじゅう','湯本 清流館','射的','そば処')
    for i,(xa,xb,h) in enumerate(BL):
        with at((xa+xb)/2,0,13.8,math.pi):
            w=xb-xa; halftimber(w,h-3.0,.0,T(('ecdfc6','e0cfae','f0e8d8','d8c4a4','ecdfc6')[i]),3.0); halftimber(w,3.0,.0,T('d8c8aa'),0)
            shopfront(w-1.6,2.35,.05,1,WS[i%4],'ffd090',None); noren((w-1.6)*.5,.75,T(WS[(i+1)%4]),2.3,.32,5); sign(NM[i],min(w-2,4.4),.72,0,3.35,.62,0,lin('4a2e1c'),GL('ffe2a8',1.05),glow='text')
            n=3 if w>8.5 else 2
            for q in range(n): x=(q-(n-1)/2)*w/n; shoji(x-.95,x+.95,4.05,5.35,.09,GL(('ffd89a','ffc070')[q%2],r.choice((.95,.9,.35))),.14); crowd=[rbox('wood',x-1.1,x+1.1,3.98,4.03,.05,.5,bev=.01,col=DW),tube('wood',[(x-1.1,4.5,.48),(x+1.1,4.5,.48)],.03,6,RED)]+[tube('wood',[(x-1.1+j*.36,4.0,.48),(x-1.1+j*.36,4.5,.48)],.018,5,RED) for j in range(7)]
            with at(0,2.72,.0): prism_solid('plain',[(0,.42),(0,.32),(1.05,.0),(1.05,.09)],-w/2+.15,w/2-.15,T('4a5260')); [tube('plain',[(-w/2+.3+j*.42,.40,.05),(-w/2+.3+j*.42,.10,1.06)],.035,5,T('566070'),caps=False) for j in range(int((w-.5)/.42))] if not LITE else None
            with at(0,h-.02,-.6): hiroof(w+.1,3.0,1.5)
            for q in (-1,1): lantern(q*(w/2-.55),2.35,.55,'ff6a34' if i%2 else 'ffb450',1.25,1.3,.30)
    with at(0,4.08,0): 
        if ST[-1][0,0]>0:
            rbox('wood',-3.5,3.5,-.02,.16,-2.7,2.7,bev=.02,col=DW,sub=1.,skip='Y'); [rbox('wood',-3.5+i*.7-.04,-3.5+i*.7+.04,-.10,.0,-2.9,2.9,bev=0,col=RED) for i in range(11)]
            with at(0,.12,0): hiroof(8.4,6.8,1.9)
            for s in (0,math.pi): 
                with at(0,-.4,0,s): sign('湯けむり',2.2,.55,0,.05,2.62,0,lin('3a2418'),GL('ffd890',1.1),glow='text')
    for x in (-3.0,-1.0): lantern(x,3.45,-2.55,'ffb450',1.1,1.2,.38)
    for x in np.arange(-11.5,2,2.2): lantern(x,2.25,6.55,'ff6a34' if int(x)%2 else 'ffb450',.95,1.2,.24)
    for x in np.arange(-12.2,2.,3.6): 
        tube('wood',[(x,3.,9.1),(x,5.1,9.1)],.05,6,DW); lantern(x,4.75,8.85,'ffb450',1.1,1.2,.3)
    for x in np.arange(-20,-6,2.3): sphere('neon',(x,4.6-.4*math.sin((x+20)/14*3.14),0),.07,8,GL('ffd08a',1.2)); lamp((x,4.3,0),mul(lin('ffc070'),.10),.1)
    wirep((-21.2,4.65,0),(-3.4,4.6,0),.42)
    for i,(x,z,h_) in enumerate(((-20.2,-12.6,5.4),(-20.3,12.4,5.8),(-6.4,12.3,4.6))): sakura(x,z,h_,2.,i,(1.7,.62,.30) if i!=1 else (1.8,.85,.3),'leaf')
    for x,z in ((-18.6,2.9),(-6.0,-5.6),(-8.0,-10.2)): 
        lathe('stone',[(0,0),(.28,0),(.28,.12),(.13,.24),(.12,.8),(.26,.92),(.26,1.),(0,1.)],6,T('8f897c'),cx=x,cz=z); cyl('neon',.13,1.02,1.26,8,.01,GL('ffc060',1.1),cx=x,cz=z); lathe('stone',[(.14,1.27),(.38,1.27),(.1,1.5),(.05,1.66),(0,1.67)],6,T('8f897c'),cx=x,cz=z); lamp((x,1.15,z+.45),mul(lin('ffb050'),.25),.1); lamp((x,1.15,z-.45),mul(lin('ffb050'),.25),.1)
    for i in range(60 if LITE else 200): x,z=r.uniform(-21,21),r.uniform(0,13); s=r.uniform(.03,.055); a=r.uniform(0,6); quad('cloth',[(x+s*math.cos(a+k*1.5708),.02+(.012 if k%2 else 0),z+s*math.sin(a+k*1.5708)) for k in (3,2,1,0)],col=mul(T(r.choice(('d8602a','e8a030','c8402a'))),r.uniform(.8,1.)))
    puddle(-9.4,.4,1.1,.6,3); puddle(-15.,-3.4,.9,.5,4)
    for q in range(3):
        with at(-12.9+q*1.0,.55,3.32): pass
    with at(-16.4,0,-13.0): [ (rbox('wood',-.5+i*.5,-.1+i*.5,0,.9+.2*(i%2),-.2,.2,bev=.02,col=jit(T('a87848'),.1),skip='y')) for i in range(3)]
def EX():
    both(X); r=random.Random(3); FAR[0]=True
    rbox('far',-300,300,-1.2,-.05,-300,300,bev=0,col=lin('4a5a4a'),sub=40,skip='y')
    for i in range(40):
        a=r.uniform(0,6.283); q=r.uniform(30,70); x,z=q*math.cos(a)*1.2,q*math.sin(a)
        if abs(x)<27 and abs(z)<21: continue
        w,dd,h=r.uniform(6,11),r.uniform(5,8),r.uniform(4,10); rbox('far',x-w/2,x+w/2,-1,h,z-dd/2,z+dd/2,bev=0,col=lin('8a7460'),skip='y'); farroof((x-w*.6,h-.2,z-dd*.7),(x+w*.6,h+2.4,z+dd*.7),'x',lin('3c4450'))
        for f in range(int(h/3)):
            for u in np.arange(-w/2+1,w/2-.6,1.9): 
                if r.random()<.6: [rbox('neon',x+u-.5,x+u+.5,f*3+1,f*3+2.1,z+s*dd/2-.05,z+s*dd/2+.05,bev=0,col=GL('ffc878',r.uniform(.5,1.)),skip='xXyY') for s in (-1,1)]
    for i in range(20): a=i*.3142; hill(170*math.cos(a),-10,170*math.sin(a),46+16*math.sin(i*2.1),(1.4,.8,1),lin('5a5a78' if i%2 else '6a6484'),i)
    FAR[0]=False
CF.extra=EX
finish('onsen',((.80,.62,.70,1),.7),{'dir':[-.7,.38,-.42],'color':'#ffa070','power':2.3},'#c88a98')
