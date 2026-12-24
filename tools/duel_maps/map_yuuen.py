# 新ステージ「夜の遊園地」（2対2の広いステージ）：メリーゴーラウンド・おばけ屋敷（中に入れる）・コーヒーカップ・売店・お城の橋・観覧車
AS=M('asph','6a6478'); PV=M('stone','b8a8b0'); CO=M('conc','a8a0b0'); WL=M('wall','e8d8d0'); WP=M('wall2','6a4a8a'); WG=M('wall3','c8b8d8'); WN=M('wood','a87848'); MT=M('metal','a8aec0'); RF=M('roof','8a2a4a'); TA=M('teamA','d84a5a'); TB=M('teamB','3a8ae0'); DK=M('dark','26232a'); BR=M('brick','8a7a9a'); RD=M('red','d8344a')
CF.remap.update(wall='stucco',red='plain',asph='panel'); CF.base='5a5268'; random.seed(33); HALF=[32,22]; GLD=T('e8b848'); WH=T('f4eee4')
CC=('e8405a','f0b430','3a8ae0','42b070','a05ad0','f07a3a')
box(-32,-1,-22,32,0,22,AS,mirror=False); outer_walls()
box(-32,0,21.4,32,2.6,22,BR); box(-32,0,8.2,-31.4,2.6,21.4,BR); box(-32,0,-21.4,-31.4,2.6,-8.2,BR)
box(-32,0,-8.2,-31.4,4.4,8.2,TA,mirror=False); box(31.4,0,-8.2,32,4.4,8.2,TB,mirror=False)
# まん中：メリーゴーラウンドの台（四方に段）
box(-5,0,-5,5,.75,5,CO,mirror=False,tag='merry'); box(-1.1,.75,-1.1,1.1,5,1.1,WL,mirror=False,tag='mcore')
box(-5.8,0,-1.6,-5,.38,1.6,PV,tag='step'); box(-1.6,0,5,1.6,.38,5.8,PV,tag='step')
for x,z in ((-3.4,-2.0),(-3.4,2.0),(-1.6,3.5),(1.6,3.5)): box(x-.35,.75,z-.35,x+.35,2.0,z+.35,WN,tag='horse')
# 左上：おばけ屋敷（中に入れる。階段で 2 階の窓へ）
A0,A1,B0,B1,F2,HH=-26,-16,11.2,19.4,3.4,6.8
OPS=[('s',-21,2.2,0,2.6),('s',-24.4,1.4,1.1,2.3),('s',-17.8,1.4,1.1,2.3),('s',-23.6,1.6,4.5,5.7),('s',-18.4,1.6,4.5,5.7),('e',13.4,1.6,0,2.5),('e',16.8,1.3,1.1,2.3),('e',14.4,1.6,4.5,5.7),('w',15.2,1.5,1.1,2.3),('w',14.2,1.6,4.5,5.7)]
room_b(A0,B0,A1,B1,[(0,HH,WP)],OPS,t=.26,frame=WN)
box(A0+.13,F2-.25,B0+.13,A1-.13,F2,17.3,WN); box(A0+.13,F2-.25,17.3,-22.6,F2,B1-.13,WN); stairs(-17.0,17.6,19.1,13,F2/13,.42,-1,WN); rail(-22.6,17.3,-16.3,17.3,F2,WN,h=.95)
box(A0-.1,HH,B0-.1,A1+.1,HH+.2,B1+.1,RF,tag='obake'); box(-22.8,0,14.4,-19.6,1.2,15.2,WN,tag='hako'); box(-25.4,0,12.0,-24.4,1.9,13.4,WN,tag='hako'); box(-24.6,F2,12.4,-23.2,F2+1.1,13.4,WN); box(-19.2,F2,14.6,-17.8,F2+.9,15.4,WN,tag='hako')
# 左下：お城の門と橋（階段で上がって、広場を見下ろす）
for x in (-23.4,-14.4): box(x-1.2,0,-15.4,x+1.2,3.4,-13.0,BR,tag='tower')
box(-22.2,3.1,-15.2,-15.6,3.4,-13.2,CO,tag='bridge'); rail(-22.2,-15.15,-15.6,-15.15,3.4,MT,h=.95); rail(-22.2,-13.25,-15.6,-13.25,3.4,MT,h=.95)
stairs(-30.0,-15.2,-13.2,13,3.4/13,5.4/13,1,PV); stairs(-7.8,-15.2,-13.2,13,3.4/13,5.4/13,-1,PV)
# コーヒーカップ（低い盾）・売店・チケット売り場・ベンチ・柱
for x,z,c in ((-13.6,-7.6,0),(-10.0,-9.2,1),(-10.6,-5.4,2)): cylv(x,z,1.05,0,1.15,M('cup%d'%c,CC[c]))
box(-20.4,0,-7.6,-17.2,2.8,-5.2,WL,tag='kiosk0'); box(-12.6,0,3.6,-9.6,2.8,6.0,WL,tag='kiosk1'); box(-8.6,0,16.4,-5.4,2.8,18.8,WL,tag='kiosk2')
box(-26.6,0,-2.9,-26.0,1.1,-.9,CO,tag='gate'); box(-26.6,0,.9,-26.0,1.1,2.9,CO,tag='gate'); box(-22.2,0,3.0,-21.6,2.4,7.0,WG,tag='pan'); box(-15.6,0,-2.6,-15.0,2.4,1.4,WG,tag='pan'); box(-9.0,0,-19.4,-8.4,2.4,-16.6,WG,tag='pan')
box(-12.4,0,10.4,-10.6,1.2,11.6,WN); box(-2.0,0,-12.6,.6,1.2,-10.8,PV,tag='hana'); box(-28.6,0,-19.6,-26.8,1.3,-18.4,WN); box(-4.4,0,10.2,-3.8,1.15,13.2,CO,tag='hana'); box(-17.6,0,-19.8,-15.4,1.2,-18.4,WN); box(-29.8,0,10.6,-28.4,1.2,12.0,WN)
for x,z in ((-18.0,2.0),(-7.4,8.4),(-7.6,-13.0),(-27.6,7.6)): cylv(x,z,.16,0,3.6,MT)
def H(it,a,b,d,k):
    t=it.get('tag')
    if a is None:
        if it['k']=='cylv' and it['m'].startswith('cup'):
            (x,z)=it['p']; c=T(HEX[it['m']][0]); lathe('plain',[(0,.02),(1.5,.02),(1.5,.10),(1.42,.12),(0,.12)],26,T('d8ccd8'),cx=x,cz=z); lathe('plain',[(.42,.12),(.5,.2),(.62,.32),(.95,.62),(1.06,1.05),(1.08,1.15),(1.0,1.15),(.96,1.0),(.8,.6),(0,.5)],26,c,cx=x,cz=z,smooth=.8); lathe('plain',[(1.065,.92),(1.085,.96),(1.085,1.04),(1.07,1.08)],26,GLD,cx=x,cz=z)
            for i in range(8): a_=i*.785; sphere('neon',(x+1.08*math.cos(a_),.80,z+1.08*math.sin(a_)),.045,7,GL('ffe8a0',1.2))
            with at(x,.72,z,int(x)*1.3): tube('plain',[(1.0,.3,0),(1.38,.28,0),(1.42,.0,0),(1.05,-.15,0)],.07,8,c)
            lathe('metal',[(0,.5),(.06,.5),(.06,.95),(.3,.97),(.3,1.02),(0,1.02)],16,T('b8bcc8'),cx=x,cz=z); lamp((x,1.5,z),mul(lin('ffe0a0'),.35),.2); return True
        if it['k']=='cylv':
            (x,z)=it['p']; lathe('plain',[(0,0),(.26,0),(.26,.14),(.14,.3),(.08,.6),(.07,3.3),(0,3.3)],14,T('4a4058'),cx=x,cz=z)
            for q in range(3): a_=q*2.094; tube('plain',[(x,3.1,z),(x+.32*math.cos(a_),3.02,z+.32*math.sin(a_)),(x+.42*math.cos(a_),3.3,z+.42*math.sin(a_))],.025,6,T('4a4058')); sphere('neon',(x+.42*math.cos(a_),3.45,z+.42*math.sin(a_)),.15,12,GL('fff0d0',1.15))
            sphere('neon',(x,3.62,z),.18,12,GL('fff0d0',1.15)); lamp((x,3.1,z),mul(lin('ffe4b8'),1.9),.45); return True
        return
    cx,cz=(a[0]+b[0])/2,(a[2]+b[2])/2; s=it['s']
    if t=='merry': return merry()
    if t=='mcore':
        for i in range(8):
            a_=i*math.pi/4
            with at(0,0,0,a_): rbox('plain',-.5,.5,.75,4.6,.9,1.12,bev=.03,col=WH if i%2 else T('e8405a'),sub=.8); rbox('chrome',-.40,.40,1.2,3.0,1.11,1.14,bev=.02,col=T('c8d0e0'),skip='z'); rbox('plain',-.44,.44,3.2,3.5,1.11,1.16,bev=.02,col=GLD,skip='z'); [sphere('neon',(-.4+j*.2,3.35,1.18),.04,7,GL('ffe8a0',1.2)) for j in range(5)]
        return True
    if t=='horse':
        i=int(cx*3+cz); yaw=math.atan2(-cz,cx)+0; c=T(('f4eee4','e8c8a0','c8d0e8','f0b8c8')[i%4])
        with at(cx,0,cz,yaw+math.pi/2):
            y=1.45; tube('chrome',[(0,.75,0),(0,4.6,0)],.035,8,T('e8b848')); sphere('plain',(0,y,0),.30,14,c,sq=(1.35,.85,.75)); tube('plain',[(.28,y+.05,0),(.42,y+.35,0),(.48,y+.5,0)],.13,9,c); sphere('plain',(.58,y+.52,0),.13,10,c,sq=(1.5,.85,.75))
            for q in (-1,1): sphere('plain',(.46,y+.66,q*.06),.05,6,c,sq=(.7,1.6,.6)); tube('plain',[(.26,y-.15,q*.13),(.48,y-.35,q*.13),(.36,y-.55,q*.13)],.055,7,c); tube('plain',[(-.28,y-.12,q*.13),(-.40,y-.36,q*.13),(-.55,y-.55,q*.13)],.06,7,c); sphere('gloss',(.64,y+.56,q*.1),.022,6,C('101010'))
            tube('plain',[(-.36,y+.05,0),(-.55,y+.0,0),(-.62,y-.3,0)],.05,7,T(CC[i%6])); [sphere('plain',(.33-j*.05,y+.5-j*.11,0),.08,7,T(CC[i%6])) for j in range(4)]; rbox('cloth',-.17,.17,y+.20,y+.30,-.2,.2,bev=.04,col=T(CC[(i+2)%6])); rbox('cloth',-.14,.14,y-.1,y+.24,-.245,.245,bev=.02,col=T(CC[(i+2)%6]))
        return True
    if t=='step': rbox('plain',a[0],b[0],0,b[1],a[2],b[2],bev=.03,col=T('c83a5a'),sub=.8,skip='y'); rbox('plain',a[0]-.02,b[0]+.02,b[1]-.06,b[1]+.004,a[2]-.02,b[2]+.02,bev=.01,col=GLD,sub=1.); return True
    if t=='tower':
        bx('block',a,(b[0],b[1]-.12,b[2]),T('a89ab8'),bev=.03,sub=.8); rbox('conc',a[0]-.08,b[0]+.08,b[1]-.14,b[1],a[2]-.08,b[2]+.08,bev=.03,col=T('c8bcd0'),sub=.9)
        for q in (0,math.pi):
            with at(cx,0,cz,q): glow(-.28,.28,1.3,2.2,1.215,GL('ffd080',1.),.4); tube('conc',[(-.34,1.2,1.22),(-.34,2.2,1.22),(0,2.6,1.22),(.34,2.2,1.22),(.34,1.2,1.22)],.06,6,T('d8ccdc'))
        return True
    if t=='bridge':
        bx('panel',a,b,T('b8acc0'),bev=.02,sub=.8); m=14
        for z in (a[2]+.0,b[2]-.1):      # 橋の下のアーチ
            P=[];N=[];U=[]
            for i in range(m+1): x=a[0]+d[0]*i/m; u=i/m*2-1; y=a[1]-.05-1.0*abs(u)**2.4; P+=[(x,y,z),(x,a[1],z),(x,y,z+.1),(x,a[1],z+.1)]; N+=[(0,0,-1),(0,0,-1),(0,0,1),(0,0,1)]; U+=[(x/2,y/2),(x/2,1.6),(x/2,y/2),(x/2,1.6)]
            I=[]
            for i in range(m): A=i*4; I+=[A,A+1,A+5,A,A+5,A+4,A+2,A+3,A+7,A+2,A+7,A+6]
            add('block',P,N,U,I,T('a89ab8')); 
            for i in range(m): x0,x1=a[0]+d[0]*i/m,a[0]+d[0]*(i+1)/m; u=lambda i:a[1]-.05-1.0*abs(i/m*2-1)**2.4; quad('block',[(x0,u(i),z),(x1,u(i+1),z),(x1,u(i+1),z+.1),(x0,u(i),z+.1)] if True else 0,col=T('8a7c9a'))
        return True
    if t and t.startswith('kiosk'): return kiosk(it,a,b,int(t[5])+(3 if s<0 else 0))
    if t=='gate':
        bx('plain',a,b,T('d8344a' if s>0 else '2f7ad8'),bev=.05,sub=.8); rbox('chrome',a[0]+.05,b[0]-.05,b[1],b[1]+.03,a[2]+.05,b[2]-.05,bev=.01,col=T('c8ccd8')); [glow_x(q,cz) for q in ()]
        for z in (a[2]+.25,b[2]-.25): tube('metal',[(cx-.32,.8,z),(cx-.32,.8,z)],.02,5) if False else None
        return True
    if t=='pan':        # 顔出しパネルのような、絵のついたついたて
        al=d[2]>d[0]; L=max(d[0],d[2]); r=random.Random(int(cx*3))
        with at(cx,0,cz,math.pi/2 if al else 0):
            rbox('plain',-L/2,L/2,0,b[1],-.26,.26,bev=.04,col=T('4a3a78'),sub=.8,skip='y'); c=T(CC[int(abs(cx))%6])
            for q in (0,math.pi):
                with at(yaw=q):
                    rbox('plain',-L/2+.12,L/2-.12,.3,b[1]-.14,.25,.28,bev=.01,col=T('2a2458'),skip='z',sub=1.); 
                    for i in range(6): a_=i*1.047; tube('neon',[(0+.25*math.cos(a_),1.2+.25*math.sin(a_),.29),(.8*math.cos(a_),1.2+.8*math.sin(a_),.29)],.025,5,GL(CC[i],1.2))
                    lathe_z(0,1.2,.29,.2,GL('fff0b0',1.2)); [sphere('neon',(-L/2+.06+i*(L-.12)/12,y,.28),.04,6,GL('ffe8a0',1.2)) for i in range(13) for y in (b[1]-.07,.2)]; lamp((0,1.2,1.1),mul(lin('ffb0d0'),.9),.3)
                    for i in range(5): w=.5; x=r.uniform(-L/2+.4,L/2-.4); star(x,r.uniform(.5,2.0),.285,.09,GLD)
        return True
    if t=='hana':
        with at(cx,0,cz,0 if d[0]>d[2] else math.pi/2): planter(max(d[0],d[2]),.6,min(d[0],d[2]),'b8a8b8'); [leafball(-max(d[0],d[2])/2+.45+i*.75,.95,0,.36,8,(.8,.95,.8)) for i in range(int(max(d[0],d[2])/.75))]
        return True
    if t=='hako':
        bx('wood',a,b,T('5a3a4a'),bev=.03,sub=.8); rbox('wood',a[0]-.05,b[0]+.05,b[1]-.12,b[1],a[2]-.05,b[2]+.05,bev=.03,col=T('7a4a5a')); return True
    if t=='obake':
        with at(cx,a[1],cz):
            rbox('plain',-d[0]/2-.3,d[0]/2+.3,0,.2,-d[2]/2-.3,d[2]/2+.3,bev=.04,col=T('3a2a4a'),sub=1.2)
            with at(0,.2,0): roof(dict(a=(-d[0]/2-.1,0,-d[2]/2-.1),b=(d[0]/2+.1,2.9,d[2]/2+.1),ax='x',m='roof',l='a',s=1))
            for x in (-3.8,3.8): lathe('stucco',[(1.0,.1),(1.0,3.2)],8,T('6a4a8a'),cx=x,cz=0); lathe('plain',[(1.35,3.1),(.9,3.8),(.35,5.4),(.05,6.6),(0,6.7)],10,T('4a2a5a'),cx=x,cz=0); [glow_at(x,2.2,0,q) for q in range(4)]
        return True
def glow_at(x,y,z,q):
    with at(x,y,z,q*math.pi/2+.39*0): glow(-.26,.26,-.4,.45,.98,GL('b8ff70',1.1),.3)
def lathe_z(x,y,z,r,c):
    with at(x,y,z): lathe_disc(r,c,'neon')
def star(x,y,z,r,c,k='plain'):
    P=[(x,y,z)]+[(x+(r if i%2==0 else r*.45)*math.sin(i*.6283),y+(r if i%2==0 else r*.45)*math.cos(i*.6283),z) for i in range(10)]; add(k,P,[(0,0,1)]*11,[(0,0)]*11,sum([[0,i+1,(i+1)%10+1] for i in range(10)],[]),c)
def merry():
    lathe('plain',[(0,0),(5.0,0),(5.0,.75)],32,T('c83a5a')); lathe('plain',[(5.0,.56),(5.08,.58),(5.08,.74),(5.,.76)],40,GLD); bx('plain',(-5,0,-5),(5,.70,5),T('a8385a'),bev=.03,sub=.8,skip='y'); bx('wood',(-5,.69,-5),(5,.75,5),T('c89a68'),bev=.01,sub=.7,skip='y')
    n=16      # しま模様の屋根
    for i in range(n):
        a0,a1=i*6.28319/n,(i+1)*6.28319/n; c=T('f4eee4') if i%2 else T('e8405a')
        P=[];N=[];U=[]
        for j in range(5):
            r=5.7*(1-j/4)+.1; y=4.7+1.9*(j/4)**.8
            for a_ in (a0,(a0+a1)/2,a1): P.append((r*math.cos(a_),y,r*math.sin(a_))); N.append((math.cos(a_)*.5,1,math.sin(a_)*.5)); U.append((a_*3,j*.6))
        grid('cloth',P,N,U,2,4,c)
        P=[];N=[];U=[]
        for j in range(3):
            for q in range(5): a_=a0+(a1-a0)*q/4; P.append((5.72*math.cos(a_),4.72-j*.30-(.16*math.sin(math.pi*q/4) if j==2 else 0),5.72*math.sin(a_))); N.append((math.cos(a_),0,math.sin(a_))); U.append((a_*3,j*.3))
        grid('plain',P,N,U,4,2,T('f0c050') if i%2 else T('c83a5a'))
        for q in (.25,.75): a_=a0+(a1-a0)*q; sphere('neon',(5.78*math.cos(a_),4.55,5.78*math.sin(a_)),.07,8,GL('ffe8a0',1.25))
        lamp((5.9*math.cos(a0),4.3,5.9*math.sin(a0)),mul(lin('ffd890'),.8),.3); tube('neon',[(5.7*math.cos(a0),4.72,5.7*math.sin(a0)),(.3*math.cos(a0),6.62,.3*math.sin(a0))],.03,5,GL('ffd070',1.1))
    lathe('wood',[(5.6,4.66),(1.0,4.6)],24,T('e8c8a0')); 
    for i in range(8): a_=i*.7854+.39; lamp((3*math.cos(a_),4.2,3*math.sin(a_)),mul(lin('ffd8a0'),.8),.3); glowd(3*math.cos(a_),4.585,3*math.sin(a_)); tube('chrome',[(4.75*math.cos(a_),.75,4.75*math.sin(a_)),(4.75*math.cos(a_),4.65,4.75*math.sin(a_))],.045,8,T('e8b848'))
    lathe('chrome',[(.32,6.5),(.2,6.8),(.3,7.0),(.12,7.3),(0,7.5)],14,T('e8b848')); return True
def glowd(x,y,z):
    with at(x,y,z,rx=math.pi/2): lathe_disc(.22,GL('fff0c8',1.2),'neon')
def kiosk(it,a,b,i):
    NM=(('ポップコーン','e8405a'),('アイス','3a8ae0'),('わたあめ','e86aa8'),('チュロス','c87a2a'),('射的','42a060'),('おみやげ','8a4ac8'))[i]; W_,D_=b[0]-a[0],b[2]-a[2]; c=T(NM[1])
    with at((a[0]+b[0])/2,0,(a[2]+b[2])/2,0 if it['s']>0 else math.pi):
        X_,Z_=W_/2,D_/2; rbox('plain',-X_,X_,0,1.05,-Z_,Z_,bev=.04,col=c,sub=.8,skip='y'); rbox('plain',-X_+.06,X_-.06,1.05,2.8,-Z_+.06,Z_-.06,bev=.02,col=WH,sub=.8,skip='y')
        for yw,w,z in ((0,W_,Z_),(math.pi,W_,Z_),(math.pi/2,D_,X_),(-math.pi/2,D_,X_)):
            with at(yaw=yw):
                n=int(w/.32)
                for q in range(n): 
                    if q%2: rbox('plain',-w/2+q*w/n,-w/2+(q+1)*w/n,.12,.98,z-.01,z+.012,bev=0,col=WH,skip='z')
                rbox('wood',-w/2-.06,w/2+.06,1.03,1.10,z-.1,z+.10,bev=.012,col=T('c89a68')); awn(w+.3,.8,2.72,z-.04,c,WH,drop=.42)
                if w>2.7:
                    glow(-w/2+.25,w/2-.25,1.15,2.15,z-.045,GL('ffe0a0',.85),.5); 
                    with at(0,1.10,z-.06): shelfin(w-.7,1.05,.0,2)
                    sign(NM[0],w*.9,.62,0,3.18,z+.05,0,lin(NM[1]),GL('fff4d0',1.1),glow='text')
                    for q in range(int(w/.3)): sphere('neon',(-w/2+.15+q*.3,2.86,z+.05),.045,7,GL('ffe8a0',1.25))
        rbox('plain',-X_-.05,X_+.05,2.78,2.9,-Z_-.05,Z_+.05,bev=.02,col=mul(c,.7),sub=1.)
    return True
CF.hook=H
def X():
    r=random.Random(5)
    for x0,z0,x1,z1 in ((-31,-1.6,-6,1.6),):       # ひかる道のふち
        for z in (z0,z1): rbox('stone',x0,x1,0,.016,z-.12,z+.12,bev=0,col=T('d8c8d0'),skip='yxXzZ',sub=1.)
        for i in range(12): x=x0+1+i*2; [cyl('neon',.07,.0,.03,8,.004,GL('ffd890',1.1),cx=x,cz=z) for z in (z0,z1)]
    for i in range(26): x,z=r.uniform(-30,30),r.uniform(2,20); star(0,0,0,0.0001,WH); 
    P=[(-27.6,3.6,7.6),(-18.,3.6,2.),(-7.4,3.6,8.4),(-1.,5.0,5.6)]        # 電球のガーランド
    for a,b in zip(P[:-1],P[1:]):
        wirep(a,b,.5); 
        for i in range(1,9): t=i/9; p=[a[k]+(b[k]-a[k])*t for k in range(3)]; p[1]-=4*.5*t*(1-t)+.08; sphere('neon',p,.07,7,GL(CC[i%6] if i%2 else 'fff0c0',1.25))
        m=[(a[k]+b[k])/2 for k in range(3)]; lamp((m[0],2.9,m[2]),mul(lin('ffd0a8'),.7),.3)
    for i in range(12): wirep((-27.6,3.6,7.6),(-22.2,3.6,3.),.3) if i==0 else None
    with at(-21,0,11.05,math.pi):     # おばけ屋敷の看板
        sign('おばけ屋敷',4.6,1.0,0,3.15,.22,0,lin('2a1a3a'),GL('b8ff60',1.15),glow='text'); 
        for q in (-1,1): lantern(q*1.75,2.25,.35,'a8ff60',1.2,1.2,.45); torch(q*2.9,.55,.45); cyl('plain',.14,0,.6,8,.02,T('3a2a4a'),cx=q*2.9,cz=.45)
        with at(0,6.0,.25): sphere('neon',(0,0,0),.5,16,(1.,1.02,1.1),sq=(1,1.1,.35)); [sphere('matte',(q*.17,.1,.17),.09,8,C('101014')) for q in (-1,1)]; sphere('matte',(0,-.17,.17),.11,8,C('501018'),sq=(1,.7,.5))
    for x,z,y in ((-23.4,14,2.9),(-18.4,14,2.9),(-23.4,14.2,6.4),(-18.4,14.2,6.4)): lantern(x,y-.25,z,'b890ff' if y>4 else 'ffb060',1.1,1.1,1.1)
    for i in range(4): quad('cloth',[(-25.8+i*.05,3.1,11.4+i*2),(-25.8+i*.05,3.1,12.4+i*2),(-25.84,2.4,12.2+i*2),(-25.84,2.2,11.6+i*2)],col=T('6a6a78'))
    for x in (-23.4,-14.4):          # お城の塔（手すりの外がわの飾り）
        for dx in (-1.05,1.05):
            for z in (-15.25,-13.15): lathe('block',[(.22,3.4),(.22,4.5)],10,T('b8acc8'),cx=x+dx,cz=z) if False else None
    for x in (-18.9,):
        with at(x,3.05,-13.1): sign('ドリームキャッスル',4.6,.7,0,-.62,.05,0,lin('3a2a6a'),GL('ffb8e0',1.15),glow='text')
        with at(x,3.05,-15.3,math.pi): sign('ドリームキャッスル',4.6,.7,0,-.62,.05,0,lin('3a2a6a'),GL('ffb8e0',1.15),glow='text')
    for i in range(14): x=-22+i*.48; sphere('neon',(x,4.45,-13.25),.05,7,GL(CC[i%6],1.25))
    lamp((-18.9,2.2,-14.2),mul(lin('ffc0e0'),1.6),.4); lamp((-18.9,5.4,-14.2),mul(lin('ffd8c0'),1.2),.4)
    with at(-29.4,0,-4.6,math.pi/2): bench(1.8,'c84a5a'); 
    with at(-29.4,0,4.6,math.pi/2): bench(1.8,'c84a5a')
    for x,z in ((-13.4,13.9),(-24.8,-9.8),(-3.2,-18.8),(-16.4,8.4)): binb(x,z,0,'e8405a' if x<-14 else '3a8ae0',1.)
    for x in np.arange(-30,1,5.): k_hedge((x-1.8,0,20.55),(x+1.8,.75,21.35),(.75,.92,.78))
    for x,z in ((-30.2,20),(-13.2,20.2),(-3.,20.1),(-30.2,-20)): sakura(x,z,5.,1.9,int(x),(.75,.95,.75),'leaf')
    with at(-26.2,0,0,math.pi/2):       # 入口のアーチ
        for x in (-4.1,4.1): lathe('plain',[(0,0),(.34,0),(.34,.3),(.22,.4),(.22,4.4),(.32,4.5),(.32,4.7),(0,4.9)],16,T('e8405a' if x<0 else '3a8ae0'),cx=x)
        for q in range(2): tube('neon',[(4.1*math.cos(t),4.5+1.2*math.sin(t)+q*.35,0) for t in np.linspace(math.pi,0,17)],.05,6,GL(('ffd060','ff70b0')[q],1.2))
        sign('JISSEN ランド',4.4,.8,0,5.05,.06,0,lin('2a1a5a'),GL('fff0b0',1.15),glow='text')
        with at(0,0,0,math.pi): sign('JISSEN ランド',4.4,.8,0,5.05,.06,0,lin('2a1a5a'),GL('fff0b0',1.15),glow='text')
        lamp((0,4.2,0),mul(lin('ffc8a0'),1.8),.4)
def ferris(x,z,R,yaw):
    FAR[0]=True
    with at(x,R+3,z,yaw):
        for q in (-1.6,1.6):
            for rr in (1.,.86): tube('neon',[(R*rr*math.cos(t),R*rr*math.sin(t),q) for t in np.linspace(0,6.2832,49)],.14,5,GL('ff70b0' if rr==1 else '70c8ff',1.))
            for i in range(16): a_=i*.3927; tube('neon' if i%2 else 'far',[(0,0,q),(R*math.cos(a_),R*math.sin(a_),q)],.09,4,GL('ffd070',.9) if i%2 else lin('d8d0e8'))
            tube('far',[(0,0,q*1.6),(-R*.55,-R-3,q*2.4)],.5,6,lin('d8d0e8')); tube('far',[(0,0,q*1.6),(R*.55,-R-3,q*2.4)],.5,6,lin('d8d0e8'))
        for i in range(16): a_=i*.3927; gx,gy=R*math.cos(a_),R*math.sin(a_)-1.4; sphere('far',(gx,gy,0),1.35,10,lin(CC[i%6]),sq=(1,1,.9)); rbox('neon',gx-1.0,gx+1.0,gy-.1,gy+.6,-1.25,1.25,bev=0,col=GL('fff0c0',.9),skip='yY')
        sphere('neon',(0,0,2.4),1.2,12,GL('ffe8a0',1.1))
    FAR[0]=False
def coaster():
    FAR[0]=True; n=120; P=[]
    for i in range(n+1):
        t=i/n*6.28319; P.append(np.array((58*math.cos(t)+6*math.cos(3*t),15+9*math.sin(2*t+.6)+4*math.sin(5*t),44*math.sin(t)+4*math.sin(4*t))))
    for q in (-.7,.7):
        L=[]; 
        for i,p in enumerate(P): d=P[(i+1)%n]-P[i-1]; s=np.array((-d[2],0,d[0])); s=s/np.linalg.norm(s); L.append(p+s*q)
        tube('far',L,.16,5,lin('f04a6a')) 
    for i in range(0,n,4): p=P[i]; tube('far',[p,(p[0],-1,p[2])],.22,5,lin('e8e0f0'))
    for i in range(0,n,3): sphere('neon',P[i]+np.array((0,-.3,0)),.22,6,GL('ffe090',1.1))
    for k in range(5): p=P[30+k]; rbox('far',p[0]-1.2,p[0]+1.2,p[1]+.2,p[1]+1.5,p[2]-.9,p[2]+.9,bev=0,col=lin('f0b430'))
    FAR[0]=False
def EX():
    both(X); ferris(30,-58,21,.15); ferris(-64,52,15,.7) if False else None; coaster(); r=random.Random(8); FAR[0]=True
    rbox('far',-400,400,-1.2,-.05,-400,400,bev=0,col=lin('2a2a48'),sub=50,skip='y')
    for i in range(46):
        a=r.uniform(0,6.283); q=r.uniform(100,190); x,z=q*math.cos(a),q*math.sin(a); w=r.uniform(9,18); h=r.uniform(12,46); rbox('farwin',x-w/2,x+w/2,-1,h,z-w/2,z+w/2,bev=0,col=lin('5a5a8a'),skip='yY'); rbox('far',x-w/2,x+w/2,h,h+.6,z-w/2,z+w/2,bev=0,col=lin('2a2a48'))
    for x,z,c in ((-40,-34,'e8405a'),(-46,8,'3a8ae0'),(44,28,'f0b430'),(4,38,'a05ad0'),(-22,-36,'42b070'),(48,-12,'e86aa8')):      # 遠くのテント
        for i in range(14): a0,a1=i*.4488,(i+1)*.4488; cc=lin(c) if i%2 else lin('f4eee4'); quad('far',[(x+7*math.cos(a0),5,z+7*math.sin(a0)),(x+7*math.cos(a1),5,z+7*math.sin(a1)),(x,10,z)],col=cc,uv=[(0,0)]*4); quad('far',[(x+6.4*math.cos(a1),-1,z+6.4*math.sin(a1)),(x+6.4*math.cos(a0),-1,z+6.4*math.sin(a0)),(x+6.4*math.cos(a0),5,z+6.4*math.sin(a0)),(x+6.4*math.cos(a1),5,z+6.4*math.sin(a1))][::-1],col=mul(cc,.8)); sphere('neon',(x+7*math.cos(a0),5,z+7*math.sin(a0)),.2,6,GL('ffe8a0',1.2))
    for i in range(160): z=r.uniform(.12,1); a=r.uniform(0,6.283); q=math.sqrt(1-z*z); d=np.array((q*math.cos(a),z,q*math.sin(a))); t=np.cross(d,(0,1,.01)); t/=np.linalg.norm(t); w=np.cross(d,t); p=d*600; s=r.choice((.6,.9)); add('neon',[p-t*s,p+w*s,p+t*s,p-w*s],[-d]*4,[(0,0)]*4,[0,1,2,0,2,3],(.8,.8,.95))
    FAR[0]=False
CF.extra=EX
finish('yuuen',((.30,.30,.62,1),.55),{'dir':[.4,.8,-.35],'color':'#a8b4ff','power':1.5},'#1a1a48',MAPS_SPAWN=([[-29.5,0,-1.4],[-29.5,0,1.4],[-29.5,0,-5.4]],[[29.5,0,1.4],[29.5,0,-1.4],[29.5,0,5.4]]))
