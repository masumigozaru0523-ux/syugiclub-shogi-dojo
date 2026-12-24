# コンテナ港
FL=M('floor','b0aca4'); CO=M('conc','b8b4ac'); MT=M('metal','8a9098'); MP=M('metalp','8a9298'); DK=M('dark','2a2a30'); WD_=M('wood','b08850'); TA=M('teamA','d84a5a'); TB=M('teamB','3a8ae0')
R_,B_,G_,Y_,W_,O_=[M('cont_%d'%i,h) for i,h in enumerate(('c23a2c','2a62a8','2f7a52','e0a82a','d8d8d2','d8702a'))]
random.seed(8); CF.base='8a867e'
box(-23,-1,-15,23,0,15,FL,mirror=False); box(-23,0,-15,23,.5,-14.6,CO); box(-23,0,-14.6,-22.5,3.2,14.6,TA,mirror=False); box(22.5,0,-14.6,23,3.2,14.6,TB,mirror=False); rail(-22.8,-14.8,22.8,-14.8,.5,MT,h=.8)
def ct(x0,z0,x1,z1,m,y=0,op=False,mir=True): container(x0,z0,'x' if x1-x0>z1-z0 else 'z',m,y=y,open_end=op,mirror=mir); [i.update(a=((x0,y,z0) if i['s']>0 else (-x1,y,-z1)),b=((x1,y+2.6,z1) if i['s']>0 else (-x0,y+2.6,-z0))) for i in ITEMS[-(2 if mir else 1):]]
ct(-1.25,-3.03,1.25,3.03,O_,op=True,mir=False); ct(-3.03,-1.25,3.03,1.25,B_,y=2.6,mir=False); ct(-10.63,-5.85,-4.57,-3.35,R_); ct(1.37,-11.05,7.43,-8.55,B_); ct(1.37,-11.05,7.43,-8.55,W_,y=2.6); ct(-13.85,.37,-11.35,6.43,G_); ct(-11.43,9.35,-5.37,11.85,Y_,op=True)
stairs(-15.28,-5.7,-3.5,10,.26,.42,1,MP); box(-4.6,2.38,-5.35,-1.2,2.6,-3.85,MP,tag='br')
for a in ((-5.1,0,4.3,-3.7,1.1,5.7),(-6.6,0,4.5,-5.2,1.4,5.9),(-18.15,0,-9.55,-16.65,1.5,-8.05),(-17.9,0,-7.9,-16.5,1.1,-6.5),(-15.85,0,-12.45,-14.55,1.1,-11.15),(8.5,0,-12.9,9.9,1.1,-11.5),(-9.45,2.6,-4.55,-8.35,3.7,-3.45)): box(*a,WD_)
for x,z,c in ((-13.4,11.6,0),(-14.2,12.2,1),(.4,-7.2,0),(-9.2,4.2,1)): cylv(x,z,.34,0,1.1,M('metal2' if c else 'metal3','2a62a8' if c else 'c23a2c'))
box(-17.5,0,-3,-16.9,2.8,3,CO); box(-13.2,0,-9.7,-9.8,1.1,-9.1,CO,tag='jb')
def H(it,a,b,d,k):
    if a is None: return
    if it['tag']=='br':
        bx('checker',(a[0],a[1]+.14,a[2]),b,T('8a9298'),bev=.01,sub=.9)
        for z in (a[2]+.06,b[2]-.06): rbox('metal',a[0],b[0],a[1],b[1]-.03,z-.06,z+.06,bev=.01,col=T('e0a82a'))
        for z in (a[2]+.03,b[2]-.03):
            for x in np.linspace(a[0]+.1,b[0]-.1,4): tube('metal',[(x,b[1],z),(x,b[1]+.32,z)],.018,5,T('e0a82a'))
            tube('metal',[(a[0]+.1,b[1]+.32,z),(b[0]-.1,b[1]+.32,z)],.022,6,T('e0a82a'))
        return True
    if it['tag']=='jb':
        z=(a[2]+b[2])/2; n=2; e=d[0]/n
        for i in range(n):
            with at(a[0]+(i+.5)*e,0,z): meshlib.prism('conc',[(-.0,0),(0,0)],0,0) if False else None; [prism_solid('conc',[(-.30,0),(.30,0),(.30,.14),(.14,.40),(.10,1.1),(-.10,1.1),(-.14,.40),(-.30,.14)],-e/2+.02,e/2-.02,T('d0ccc4'))]; rbox('hazard',-e/2+.06,e/2-.06,.72,.94,-.125,.125,bev=0,col=(1,1,1),skip='yYxX',sub=1.)
        return True
CF.hook=H
def ship(x,z,yaw,c,s=1.):
    FAR[0]=True
    with at(x,-3.2,z,yaw,s=s):
        n=14; P=[];N=[];cc=[]
        for sd in (-1,1):
            for i in range(n+1):
                t=i/n; X=-40+80*t; w=9*min(1,(1-t)*4.5)**.6*min(1,.6+t*6); 
                for y,q in ((-1,.82),(2.2,.95),(2.21,.95),(9+3*max(0,t-.8)*5,1)): P.append((X+(4 if y>5 else 0)*max(0,t-.8)*5,y,sd*w*q)); N.append((max(0,t-.8)*3,-.1,sd)); cc.append(lin('8a2a22') if y<2.205 else c)
        I=[]
        for h in (0,1):
            o=h*(n+1)*4
            for i in range(n):
                for j in (0,2): A=o+i*4+j; I+=[A,A+1,A+5,A,A+5,A+4]
        add('far',P,N,[(0,0)]*len(P),I,np.array(cc)); add('far',[P[(n+1)*4*h+i*4+3] for i in range(n+1) for h in (0,1)],[(0,1,0)]*(2*n+2),[(0,0)]*(2*n+2),sum([[i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2] for i in range(n)],[]),lin('7a5a4a'))
        rbox('far',-37,-27,9,24,-7,7,bev=0,col=lin('f0ece4')); rbox('far',-36.6,-26.8,20,21.6,-7.2,7.2,bev=0,col=lin('22303c')); rbox('far',-34,-30,24,30,-2,2,bev=0,col=lin('d8702a')); [rbox('far',-37.2,-26.6,11+j*3,12.+j*3,-7.05,7.05,bev=0,col=lin('8aa0b0')) for j in range(3)]
        rr=random.Random(int(x)); 
        for i in range(7):
            for j in range(6):
                for h in range(rr.randrange(2,6)): rbox('far',-24+i*7.2,-17.4+i*7.2,9+h*2.6,11.55+h*2.6,-7.4+j*2.5,-5.0+j*2.5,bev=0,col=mul(lin(rr.choice(('c23a2c','2a62a8','2f7a52','e0a82a','d8d8d2','d8702a','7a4a8a'))),rr.uniform(.8,1.1)),skip='y')
    FAR[0]=False
def crane(x,z,c,yaw):
    FAR[0]=True
    with at(x,0,z,yaw):
        b=lambda *a:rbox('far',*a,bev=0,col=lin(c)); 
        for a in (-6,6):
            for q in (-5,5): b(a-.5,a+.5,-1,26,q-.5,q+.5)
            tube('far',[(a,2,-5),(a,25,5)],.3,4,lin(c)); tube('far',[(a,25,-5),(a,2,5)],.3,4,lin(c))
        for q in (-5,5): b(-6,6,14,15,q-.5,q+.5); b(-6,6,25,26,q-.5,q+.5)
        for q in (-1.6,1.6):
            b(q-.35,q+.35,26,26.8,-16,42); b(q-.25,q+.25,29.6,30.1,-16,42); 
            for i in range(19): z0=-16+i*3; tube('far',[(q,26.6 if i%2 else 29.8,z0),(q,29.8 if i%2 else 26.6,z0+3)],.15,4,lin(c))
            b(q-.4,q+.4,26,42,-.5,.5); tube('far',[(q,42,0),(q,30,38)],.16,4,lin('3a3a3e')); tube('far',[(q,42,0),(q,30,-15)],.16,4,lin('3a3a3e'))
        rbox('far',-3,3,30,33.6,-15,-7,bev=0,col=lin('f0ece4')); rbox('far',-2,2,22.8,26,16,20,bev=0,col=lin('f0ece4')); rbox('far',-1.3,1.3,12,14.6,24,30,bev=0,col=lin('2a62a8')); [tube('far',[(q,14.6,27),(q,26,27)],.07,3,lin('2a2a2e')) for q in (-1,1)]
    FAR[0]=False
def X():
    r=random.Random(4)
    for x0,z0,x1,z1 in ((-21.8,-3.4,-18,-3.25),(-21.8,3.25,-18,3.4),(-14.4,7.4,-4,7.55),(-14.4,13.0,-4,13.15)): rbox('plain',x0,x1,0,.014,z0,z1,bev=0,col=T('e8c040'),skip='yxXzZ',sub=2.)
    for i in range(7): rbox('plain',-21+i*.9,-20.6+i*.9,0,.014,-12.6,-10.6,bev=0,col=T('f0eee8'),skip='yxXzZ')
    for x in range(-21,22,6):       # 係船柱と、へりのゴム
        with at(x,.5,-14.45-.35): lathe('metal',[(0,0),(.17,0),(.13,.08),(.11,.26),(.22,.34),(.22,.42),(.1,.5),(0,.5)],14,T('3a3c42'))
    for x,z,q in ((-19.4,7.6,1.2),(-7.4,-8.,1.),(-3.4,8.4,.8)): puddle(x,z,q,q*.6,int(x*5))
    lamppost(-22.1,-13.6,7.,'4a4e54','fff4dc',.3,1.0); lamppost(-22.1,13.6,7.,'4a4e54','fff4dc',.3,1.0)
    with at(-20.6,0,11.6,.2): pallet(0); pallet(.13); pallet(.26); pallet(.39)
    with at(-19.4,0,13.2,.1): [tube('matte',[(.5*math.cos(t)*(1-.02*k),.08+k*.1,.5*math.sin(t)*(1-.02*k)) for t in np.linspace(0,6.283,19)],.05,6,C('c8a868')) for k in range(5)]
    with at(-13.0,0,-13.9): 
        for i in range(3): torus_=None; cyl('matte',.42,i*.24,i*.24+.22,18,.05,C('1c1c1f'),cx=0,cz=0)
    cone(-16.2,-10.6); cone(-13.8,-6.6); cone(-14.8,2.2); binb(-17.9,3.6,0,'2f7a52',1.05)
    with at(-17.2,0,0,math.pi/2):
        with at(0,0,.31): bigtext('A-12',1.2,0,1.7,.01,0,T('2a5a8a'),depth=.006)
    with at(-17.2,0,0,-math.pi/2):
        with at(0,0,.31): bigtext('第三埠頭',.9,0,1.7,.01,0,T('c23a2c'),depth=.006)
def EX():
    both(X); FAR[0]=True; 
    n=40; P=[];N=[]
    for j in range(n+1):
        for i in range(n+1): P.append((-420+840*i/n,-3.4,-420+840*j/n)); N.append((.12*math.sin(i*2.1+j),1,.12*math.cos(j*1.9+i)))
    grid('far',P,N,[(0,0)]*len(P),n,n,np.array([mul(lin('2f8ab8'),1+.12*math.sin(i*1.7)*math.cos(i*.31)) for i in range(len(P))])); rbox('far',-24,24,-4,-.02,-15.6,15.6,bev=0,col=lin('8a867e'),sub=8); rbox('far',-150,150,-4,-.3,16.5,75,bev=0,col=lin('a8a49a'),sub=25,skip='y')
    FAR[0]=False; ship(10,-44,0,lin('24466a')); ship(-120,-95,.25,lin('2f5a4a'),.9)
    for x,c in ((-45,'d8602a'),(6,'2f72b8'),(52,'d8602a')): crane(x,36,c,math.pi)
    r=random.Random(2); FAR[0]=True
    for i in range(34): x,z,h=r.uniform(-90,90),r.uniform(20,32),r.randrange(1,4); [rbox('far',x,x+6,-.3+q*2.6,2.25+q*2.6,z,z+2.5,bev=0,col=mul(lin(r.choice(('c23a2c','2a62a8','2f7a52','e0a82a','d8d8d2'))),r.uniform(.8,1.)),skip='y') for q in range(h)]
    for i in range(7): x=-140+i*44; rbox('far',x,x+34,-.3,11,58,74,bev=0,col=lin(('d8d0c4','c8b8a4','b8c4cc')[i%3])); farroof((x-1,11,57),(x+35,16,75),'x',lin(('7a4a3a','4a6a7a','6a6a70')[i%3]))
    for i in range(16): a=3.3+i*.19; hill(260*math.cos(a),-8,260*math.sin(a),40+12*math.sin(i*1.7),(1.6,.55,1),lin('6a9a8a'),i)
    FAR[0]=False
CF.extra=EX
finish('harbor',((.74,.87,1.,1),1.),{'dir':[.45,.85,.4],'color':'#fff1d6','power':4.4},'#8fc6f2')
