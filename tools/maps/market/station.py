# うみかぜ駅: 海の上の駅。ホーム3本、停車中の電車、線路の裏道、まん中の跨線橋
from stagekit import *
random.seed(21); P=1.6; T=.6; TEALS=(.13,.42,.52); CREAM=(.95,.91,.80); NAVY=(.12,.22,.36)
# ================= 当たり判定 =================
def deck(x0,x1,z0,z1,mirror=True): B(x0,x1,-.2,P,z0,z1,'deck',mirror=mirror)
deck(-53,-38,-13,13); B(-38,38,-.2,P,-3,3,'deck',mirror=False)          # 駅前広場と中央ホーム
deck(-38,38,7,13); deck(-31,-9,13,18.5)                                 # 外側のホーム、海側のテラス
B(-38,38,-.2,T,3,7,'bed')                                               # 線路
B(-53,-45,P,4.4,-6,6,'high',(.86,.86,.88)); W(-45,-40.6,P,4.4,-3.2,3.2,'-x',(.86,.86,.88),kind='base')
B(-53,-45,4.4,5.0,-6.1,-5.9,'rail'); B(-53,-45,4.4,5.0,5.9,6.1,'rail')
W(-38,-34.6,T,P,3.05,6.95,'-x',(.7,.7,.7),kind='slope'); W(34.6,38,T,P,3.05,6.95,'+x',(.7,.7,.7),kind='slope')   # 線路へ下りる坂
for x in (-20.5,31): B(x-1.6,x+1.6,T,P,3,7,'plank')                      # 線路をわたる板
B(-3,3,4.1,4.4,-13,13,'over',mirror=False)                              # 跨線橋
W(-9,-3,P,4.4,8.2,11.8,'+x',(.8,.8,.82),kind='stair'); W(3,9,P,4.4,8.2,11.8,'-x',(.8,.8,.82),kind='stair')
B(-3,3,4.4,5.4,12.8,13.0,'oside')
B(5,27,T,P+2.35,3.45,6.55,'train')                                      # 電車（屋根に登れる）
B(-28,-21,P,3.9,14,18.5,'high',(.84,.80,.74)); W(-21,-16.4,P,3.9,14.6,17.6,'-x',(.84,.80,.74),kind='terr')
for x,z in ((-28,-1.2),(-13,1.2),(-29,9.2),(17,10.6)): B(x-1.6,x+1.6,P,P+2.5,z-1.0,z+1.0,'kiosk')
for x,z in ((-35.5,11.9),(-6.2,-2.2),(24,11.9),(13.5,7.9)): B(x-.75,x+.75,P,P+2.0,z-.45,z+.45,'vend')
for x,z in ((-22,0),(-9.5,-1.8),(-33.5,1.4),(-23,11.2),(-14,8.4),(12,11.6),(29,8.6),(-13,16.5)): B(x-1.1,x+1.1,P,P+.55,z-.35,z+.35,'bench')
for x,z in ((-17.5,-1.6),(-24.5,1.9),(21,8.4),(-33,8.3),(-11.2,11.8),(-42,9),(-42,-9.5),(33.5,11.4)): B(x-.6,x+.6,P,P+1.1,z-.45,z+.45,'bag')
for z in (-10.5,-7.4,-4.3,4.3,7.4,10.5): B(-39.2,-37.8,P,P+1.05,z-.2,z+.2,'gate')
PX=[-32,-16,0,16,32]
for x in PX:
    if x: B(x-.25,x+.25,P,9.6,12.35,12.85,'col')
B(-.0-.25,.25,P,4.1,-2.6,-2.1,'col2'); 
if 'col' in sys.argv: pass
for q in wedges: q.setdefault('kind','')
# ================= 床 =================
decks=[(b['a'][0],b['b'][0],b['a'][2],b['b'][2],P) for b in of('deck')]
for i,(a,b,c,d,_) in enumerate(decks): rbox('paint_pave',a,b,-.2,P,c,d,bev=.03,col=(.90,.90,.90),sub=1.0,skip='y',off=(0,0))
def tiles(x0,x1,z0,z1,col,m='paint_block',h=.016): rbox(m,x0,x1,P-.02,P+h,z0,z1,bev=.006,col=col,sub=1.0,skip='y',off=(0,0))
for s in (1,-1):
    with at(yaw=0 if s>0 else math.pi):
        tiles(-44.8,-39.4,-12.4,12.4,(.96,.88,.78)); tiles(-52.4,-45,6.6,12.4,(.96,.88,.78)); tiles(-52.4,-45,-12.4,-6.6,(.96,.88,.78)); tiles(-30.6,-9.4,13.2,17.9,(.90,.92,.94))
        for (x0,x1,z,w) in ((-37.6,37.6,2.45,1),(-37.6,37.6,7.55,1)):       # 点字ブロックとホームのふち
            n=int((x1-x0)/(1.2 if LITE else .6)); st=(x1-x0)/n
            rbox('paint_cont',x0,x1,P-.02,P+.022,z-.16,z+.16,bev=.004,col=(.96,.76,.12),sub=1.5,skip='y')
            e=3.0 if z<3 else 7.0; q=-1 if z<3 else 1
            rbox('paint_pave',x0,x1,P-.02,P+.03,min(e,e+q*.24),max(e,e+q*.24),bev=.015,col=(.98,.98,.96),sub=1.5,skip='y')
            rbox('paint_pave',x0,x1,P-.22,P-.03,min(e+q*.02,e-q*.05),max(e+q*.02,e-q*.05),bev=.015,col=(.72,.72,.74),sub=2)
        for x in (-30,-12,10,28):       # のりばの番号と、ドアの位置の印
            rbox('paint_cont',x-1.0,x+1.0,P-.02,P+.02,8.2,8.34,bev=0,col=(.20,.62,.52),skip='y'); rbox('paint_cont',x-1.0,x-.86,P-.02,P+.02,7.8,8.34,bev=0,col=(.20,.62,.52),skip='y'); rbox('paint_cont',x+.86,x+1.0,P-.02,P+.02,7.8,8.34,bev=0,col=(.20,.62,.52),skip='y')
        # 線路: 砂利、まくら木、レール
        rbox('ballast',-38,38,-.2,T-.06,3,7,bev=.01,col=(.95,.92,.88),sub=1.0,skip='y'); 
        for i in range(62 if not LITE else 42): x=-34+i*(68/(61 if not LITE else 41)); rbox('deckw',x-.13,x+.13,T-.1,T+.01,3.75,6.25,bev=.012,col=jit((.60,.52,.46),.12),skip='y')
        for z in (4.35,5.65):
            rbox('rail',-34.5,34.5,T,T+.03,z-.07,z+.07,bev=0,col=(.42,.34,.30),sub=4,skip='y'); rbox('rail',-34.5,34.5,T+.03,T+.13,z-.018,z+.018,bev=0,col=(.42,.36,.33),sub=4); rbox('rail',-34.5,34.5,T+.12,T+.16,z-.038,z+.038,bev=.008,col=(.85,.87,.90),sub=4)
edges_of(decks+[(-38,38,3,7,P),(-38,38,-7,-3,P)],board=False,curb='paint_pave')
# 白い手すりは見た目だけ（海側・低い植木ばち）
def planter(x,z,yaw=0,w=1.6,y=P):
    with at(x,y,z,yaw):
        rbox('paint_block',-w/2,w/2,0,.42,-.26,.26,bev=.03,col=(.88,.84,.78),skip='y',uv=1.4); rbox('ballast',-w/2+.05,w/2-.05,.38,.43,-.21,.21,bev=0,col=(.35,.26,.2),skip='y')
        flowers(w-.2,.36,.42,int(w*(9 if LITE else 20)))
for b in of('high'): block(b,(.86,.85,.82))
for w in wedges:
    if w['kind']=='slope': ramp(w,'paint_pave','paint_pave','hazard',False)
    elif w['kind']=='stair': ramp(w,'paint_cont','paint_pave','hazard',True)
    else: ramp(w)
# ================= 跨線橋 =================
rbox('paint_cont',-3,3,4.1,4.32,-13,13,bev=.03,col=TEALS,sub=1.2); rbox('paint_pave',-3,3,4.3,4.4,-13,13,bev=.02,col=(.92,.92,.92),sub=1.0,off=(0,0))
for x in (-2.9,2.9):
    rbox('paint_cont',x-.09,x+.09,3.72,4.12,-13,13,bev=.02,col=TEALS,sub=2)
    for i in range(27): z=-12.7+i*.977; (abs(z)<7.9 or abs(z)>12) and rbox('steel',x-.03,x+.03,4.4,5.42,z-.03,z+.03,bev=0,col=(.90,.93,.94))
    for z0,z1 in ((-7.9,7.9),(-12.9,-12.1),(12.1,12.9)):
        for y,r in ((5.42,.045),(4.75,.02),(5.08,.02)): tube('steel',[(x,y,z0),(x,y,z1)],r,8,col=(.90,.93,.94) if r<.04 else TEALS)
for z in (-12.9,12.9):
    rbox('paint_cont',-3,3,4.4,5.36,z-.06,z+.06,bev=.02,col=CREAM,sub=1.2); tube('steel',[(-3,5.42,z),(3,5.42,z)],.05,8,col=TEALS)
for s in (1,-1):
    with at(yaw=0 if s>0 else math.pi):
        for x in (-2.55,2.55):
            for z in (2.35,7.7): rbox('paint_cont',x-.17,x+.17,P,4.12,z-.17,z+.17,bev=.03,col=TEALS) if False else None
        for sx in (-1,1):       # 階段の手すり
            for z in (8.3,11.7):
                pts=[(sx*9,P+.95,z),(sx*3,4.4+.95,z)]; tube('steel',pts,.04,8,col=TEALS); tube('steel',[(sx*9,P+.5,z),(sx*3,4.9,z)],.02,6,col=(.9,.93,.94))
                for i in range(7): t=i/6; x=sx*(9-6*t); y=P+2.8*t; cyl('steel',.028,y-.02,y+.95,7,.004,col=(.9,.93,.94),cx=x,cz=z)
        for k,(x,yw) in enumerate(((-3.12,-math.pi/2),(3.12,math.pi/2))):
            with at(x,3.92+.02,0,yw): pass
        with at(0,5.55,2.0): pass
sg=[('t1',10),('t2',0),('t3',-10)]
for k,z in sg:
    for yw in (-math.pi/2,math.pi/2):
        with at(0,0,z,yw): rbox('steel',-1.0,1.0,3.42,3.98,2.93,3.0,bev=.01,col=DARK) if abs(z)<5 else None; (sign(k,1.9,.5,3.012,y=3.7) if abs(z)<5 else None)
with at(.0,0,0): rbox('paint_cont',-.25,.25,P,4.1,-2.6,-2.1,bev=.04,col=TEALS); rbox('paint_cont',-.25,.25,P,4.1,2.1,2.6,bev=.04,col=TEALS); [rbox('paint_pave',-.36,.36,P,P+.25,z-.36,z+.36,bev=.03,col=(.7,.7,.7),skip='y') for z in (-2.35,2.35)]
# ================= ガラスの大屋根 =================
RY=lambda z:9.4+3.4*(1-(z/19.5)**2)
Zs=np.linspace(-19.5,19.5,14)
for x in [-40,-32,-24,-16,-8,0,8,16,24,32,40]:
    big=x in PX or abs(x)==40
    for o in ((0,.10),(-.55,.05)): tube('steel',[(x,RY(z)+o[0]*(1 if abs(z)<19 else .2),z) for z in Zs],o[1] if big else o[1]*.75,6,col=TEALS if o[1]>.06 else (.88,.92,.94))
    if big:
        for i,(z0,z1) in enumerate(zip(Zs[:-1],Zs[1:])): tube('steel',[(x,RY(z0)-(.55 if i%2 else 0),z0),(x,RY(z1)-(0 if i%2 else .55),z1)],.028,5,col=(.88,.92,.94))
for z in Zs: tube('steel',[(x,RY(z)+.08,z) for x in (-40,0,40)],.05,6,col=(.88,.92,.94))
for i in range(10):
    x0=-40+i*8
    for j,(z0,z1) in enumerate(zip(Zs[:-1],Zs[1:])):
        if (i*5+j*3)%7==0: continue
        quad('glassT',[(x0+.1,RY(z0)+.14,z0),(x0+7.9,RY(z0)+.14,z0),(x0+7.9,RY(z1)+.14,z1),(x0+.1,RY(z1)+.14,z1)],col=(1,1,1))
for s in (1,-1):
    with at(yaw=0 if s>0 else math.pi):
        for x in PX:
            if x:
                with at(x,P,12.6):
                    rbox('paint_pave',-.36,.36,0,.3,-.36,.36,bev=.04,col=(.72,.72,.72),skip='y'); rbox('paint_cont',-.24,.24,.28,2.0,-.24,.24,bev=.05,col=TEALS,sub=1); lathe('steel',[(.26,2.0),(.28,2.06),(.2,2.14),(.15,2.3),(.13,7.2),(.2,7.35),(.24,7.5),(0,7.5)],14,col=CREAM)
                    for a in (0,math.pi/2,math.pi,-math.pi/2):
                        with at(yaw=a): tube('steel',[(.12,6.1,0),(.45,6.6,0),(1.0,7.15,0),(1.9,7.75,0)],.05,6,col=TEALS)
                    tube('steel',[(0,7.4,0),(0,RY(12.6)-P-.1,0)],.11,8,col=CREAM)
        # つり下げ看板・発車案内・時計
        for x,k in ((-26,'t1'),(-11,'t1'),(20,'t1')):
            with at(x,5.0,9.9,math.pi/2):
                rbox('steel',-1.45,1.45,-.4,.4,-.07,.07,bev=.02,col=DARK); sign(k,2.76,.7,.075,True); [tube('steel',[(q,.4,0),(q,RY(9.9)-5.1,0)],.018,5,col=DARK) for q in (-1.1,1.1)]
        with at(-34,5.2,0,math.pi/2):
            rbox('steel',-2.7,2.7,-.75,.75,-.12,.12,bev=.04,col=DARK); [tube('steel',[(q,.7,0),(q,RY(0)-5.3,0)],.03,6,col=DARK) for q in (-2.2,2.2)]
            for yw in (0,math.pi):
                with at(yaw=yw): sign('st_main',5.0,1.25,.13)
        for x in (-22,10):
            with at(x,4.9,-.0,math.pi/2):
                lathe if 0 else None
                with at(rx=math.pi/2): cyl('steel',.62,-.13,.13,28,.03,col=TEALS)
                u0,v0,u1,v1=R['clock']; uc,vc=(u0+u1)/2,(v0+v1)/2; n=24
                for q in (1,-1):
                    add('sign',[(0,0,q*.14)]+[(q*.54*math.cos(6.283*k/n),.54*math.sin(6.283*k/n),q*.14) for k in range(n)],[(0,0,q)]*(n+1),[(uc,vc)]+[(uc+(u1-u0)*.42*math.cos(6.283*k/n),vc-(v1-v0)*.42*math.sin(6.283*k/n)) for k in range(n)],sum([[0,k+1,(k+1)%n+1] for k in range(n)],[]))
                tube('steel',[(0,.6,0),(0,RY(0)-5,0)],.03,6,col=DARK)
        for x in (-29,-19,-10,12,22): # 屋根からの丸い照明
            for z in (0,9.9):
                with at(x,6.6,z): tube('wire',[(0,.3,0),(0,RY(z)-6.6,0)],.012,4,col=(.2,.2,.2)); lathe('steel',[(.05,.34),(.12,.28),(.40,.06),(.42,0)],14,col=TEALS); sphere('lamp',(0,.06,0),.17,12)
# ================= 電車 =================
for b in of('train'):
    s=b['s']; x0,x1=b['a'][0],b['b'][0]; zc=(b['a'][2]+b['b'][2])/2; top=b['b'][1]; c=(.86,.30,.18) if s>0 else (.12,.42,.62)
    with at((x0+x1)/2,0,zc,0 if s>0 else math.pi):
        H=11; hw=1.52; fl=P-.16
        for sz in (-1,1):       # 側面: 腰の帯、窓、扉
            rbox('paint_train',-H+.05,H-.05,fl,fl+.95,sz*hw-.05,sz*hw+.03 if sz>0 else sz*hw+.05,bev=.02,col=c,sub=1.0); rbox('paint_train',-H+.05,H-.05,fl+.95,fl+1.04,sz*hw-.05,sz*hw+.05,bev=.01,col=(.96,.93,.86),sub=1.5)
            rbox('paint_train',-H+.05,H-.05,fl+1.9,top-.12,sz*hw-.05,sz*hw+.05,bev=.03,col=(.96,.93,.86),sub=1.0)
            for i in range(7):
                x=-H+1.1+i*3.3
                door=i%2==1
                if door:
                    for q in (-1,1):
                        rbox('paint_train',x+q*.36-.33,x+q*.36+.33,fl+.03,fl+1.98,sz*(hw+.03)-.03,sz*(hw+.03)+.03,bev=.02,col=(.90,.91,.92),sub=1); rbox('glass',x+q*.36-.22,x+q*.36+.22,fl+1.0,fl+1.78,sz*(hw+.062)-.006,sz*(hw+.062)+.006,bev=0,col=(.10,.17,.22)); tube('steel',[(x+q*.07,fl+.7,sz*(hw+.09)),(x+q*.07,fl+1.05,sz*(hw+.09))],.014,5,col=(.8,.82,.84))
                    cb('lamp',x,fl+2.06,sz*(hw+.05),.2,.05,.04,bev=0)
                rbox('paint_train',x-.8 if door else x-1.0,x-.72 if door else x+1.0,fl+1.0,fl+1.95,sz*hw-.05,sz*hw+.05,bev=.01,col=(.96,.93,.86)) if door else None
                if not door:
                    for q in (-1,1): rbox('glass',x+q*.46-.42,x+q*.46+.42,fl+1.1,fl+1.86,sz*(hw+.035)-.006,sz*(hw+.035)+.006,bev=0,col=(.12,.20,.26)); rbox('paint_train',x+q*.46-.45,x+q*.46+.45,fl+1.52,fl+1.55,sz*(hw+.045)-.01,sz*(hw+.045)+.01,bev=0,col=(.75,.77,.78))
            rbox('paint_train',-H+.05,H-.05,fl+1.02,fl+1.92,sz*(hw-.02)-.03,sz*(hw-.02)+.03,bev=0,col=(.90,.87,.80),sub=1.5)
            with at(-H+1.1+3.3*3,0,0,0 if sz>0 else math.pi): sign('st_main',1.5,.375,hw+.055,y=fl+.52)
        rbox('paint_train',-H,H,top-.14,top,-hw,hw,bev=.06,col=(.80,.82,.83),sub=1.0); 
        for i in range(12): rbox('paint_train',-H+.8+i*1.86,-H+.86+i*1.86,top-.01,top+.015,-hw+.1,hw-.1,bev=0,col=(.65,.67,.69),skip='y')
        for sx in (-1,1):       # 先頭: 丸みのある顔
            with at(sx*H,0,0,0 if sx>0 else math.pi):
                rbox('paint_train',-.1,.14,fl,fl+1.0,-hw,hw,bev=.06,col=c,sub=1); rbox('paint_train',-.1,.10,fl+1.0,top-.02,-hw,hw,bev=.06,col=(.96,.93,.86),sub=1)
                for z in (-.98,0,.98): rbox('glass',.10,.125,fl+1.12,fl+1.92,z-.42,z+.42,bev=.01,col=(.08,.14,.18))
                for z in (-1.1,1.1):
                    with at(.14,fl+.55,z,math.pi/2,rx=math.pi/2): cyl('steel',.17,-.02,.05,16,.012,col=(.85,.87,.88)); cyl('lamp',.12,.03,.065,14,.01)
                cb('lamp',.12,top-.24,0,.03,.14,1.1,bev=0); rbox('steel',.0,.32,fl-.35,fl-.2,-.12,.12,bev=.02,col=DARK); rbox('hazard',.02,.16,fl-.22,fl-.02,-1.3,1.3,bev=.02)
        for x in (-7.2,7.2):    # 台車
            rbox('steel',x-1.6,x+1.6,T+.3,fl-.05,-1.15,1.15,bev=.04,col=(.20,.21,.23))
            for q in (-1,1):
                for z in (-.65,.65):
                    with at(x+q*.95,T+.55,z,rx=math.pi/2): cyl('rail',.40,-.06,.06,18,.015,col=(.55,.56,.58)); 
        rbox('steel',-4.5,4.5,T+.45,fl-.02,-1.1,1.1,bev=.05,col=(.30,.31,.33),sub=2)
        # パンタグラフと空調
        for x in (-5,5):
            rbox('paint_train',x-1.2,x+1.2,top,top+.05,-.8,.8,bev=.02,col=(.70,.72,.74)) 
        with at(0,top,0):
            for z in (-.5,.5): tube('steel',[(-.7,.05,z),(.55,.62,z*.8),(-.25,1.15,z*.9)],.03,6,col=(.25,.26,.28))
            tube('steel',[(-.25,1.17,-.85),(-.25,1.17,.85)],.035,6,col=(.25,.26,.28))
for s in (1,-1):
    tube('wire',[(-46,5.35,s*5),(0,5.15 if False else 5.62,s*5),(46,5.35,s*5)],.015,4,col=(.15,.15,.16)) if False else None
# ================= 売店・自販機・ベンチ・荷物・改札 =================
def kiosk(b,k):
    with at((b['a'][0]+b['b'][0])/2,P,(b['a'][2]+b['b'][2])/2,0 if b['s']>0 else math.pi):
        c=[(.80,.22,.16),(.16,.46,.42),(.88,.62,.16),(.20,.38,.62)][k%4]
        rbox('paint_block',-1.6,1.6,0,.22,-1,1,bev=.03,col=(.7,.68,.64),skip='y'); rbox('wood',-1.52,1.52,.2,1.0,-.92,.92,bev=.02,col=(.42,.31,.23),sub=1); rbox('wood',-1.52,1.52,1.0,2.3,-.5,.5,bev=.02,col=(.55,.42,.31),sub=1)
        for sz in (-1,1):
            for i in range(11): x=-1.56+i*.284; rbox('wood',x,x+.274,.2,.98,min(sz*.93,sz*1.0),max(sz*.93,sz*1.0),bev=.01,col=jit((.90,.74,.55),.1))
            rbox('wood',-1.6,1.6,.98,1.06,min(sz*.7,sz*1.0),max(sz*.7,sz*1.0),bev=.015,col=(.95,.82,.62))
            for x in (-1.52,1.52): rbox('paint_cont',x-.08,x+.08,.2,2.3,sz*.92-.08,sz*.92+.08,bev=.02,col=c)
            rbox('paint_cont',-1.6,1.6,1.98,2.32,min(sz*.86,sz*1.0),max(sz*.86,sz*1.0),bev=.02,col=c); 
            with at(yaw=0 if sz>0 else math.pi): sign('kiosk',.62,.31,1.012,y=2.15); [sign('p%d'%((k+i)%8),.26,.195,1.01,x=q,y=2.15) for i,q in enumerate((-1.2,-.8,.8,1.2))]
            for r in range(2):      # 棚の品物
                y=1.08+r*.42; rbox('wood',-1.4,1.4,y+.32,y+.36,min(sz*.6,sz*.9),max(sz*.6,sz*.9),bev=0,col=(.8,.65,.48))
                for i in range(6 if LITE else 11): x=-1.28+i*2.56/(5 if LITE else 10); cb('plastic',x,y+.13,sz*.80,.17,rnd(.16,.27),.13,bev=0,col=jit(random.choice([(.93,.32,.26),(.98,.78,.24),(.28,.62,.78),(.40,.70,.38),(.95,.92,.86),(.92,.52,.66)]),.08))
        for sx in (-1,1):
            for i in range(7): z=-.98+i*.282; rbox('wood',min(sx*1.52,sx*1.6),max(sx*1.52,sx*1.6),.2,2.3,z,z+.27,bev=.01,col=jit((.90,.74,.55),.1))
            with at(sx*1.605,1.2,0,sx*math.pi/2): sign('po%d'%(k%3+1),.7,1.05,.01)
        rbox('paint_cont',-1.6,1.6,2.3,2.5,-1,1,bev=.05,col=c,sub=1)
for i,b in enumerate(of('kiosk')): kiosk(b,i)
for i,b in enumerate(of('vend')):
    with at((b['a'][0]+b['b'][0])/2,P,(b['a'][2]+b['b'][2])/2,0):
        for yw,c,dx in ((0,(.85,.16,.14),-.38),(0,(.14,.36,.72),.38)):
            rbox('paint_cont',dx-.36,dx+.36,.05,2.0,-.44,.40,bev=.03,col=c)
            for sz in (-1,1):
                with at(yaw=0 if sz>0 else math.pi):
                    zz=.40 if sz>0 else .44; x=dx*sz; cb('neon',x,1.42,zz+.005,.60,.82,.02,bev=.005,col=(.92,.97,1)); 
                    for r in range(3):
                        rbox('steel',x-.29,x+.29,1.08+r*.27,1.10+r*.27,zz,zz+.05,bev=0,col=(.7,.7,.72))
                        for q in range(5): cb('plastic',x-.23+q*.115,1.19+r*.27,zz+.03,.07,.16,.04,bev=0,col=jit(random.choice([(.95,.35,.2),(.2,.6,.3),(.2,.45,.85),(.95,.8,.2),(.9,.9,.9)]),.1)); cb('neon',x-.23+q*.115,1.075+r*.27,zz+.055,.05,.025,.01,bev=0,col=(.4,.9,.5))
                    cb('steel',x+.2,.82,zz+.01,.12,.2,.03,bev=.005,col=(.75,.77,.8)); cb('rubber',x-.05,.34,zz+.01,.42,.2,.03,bev=.005,col=(.08,.08,.09))
for i,b in enumerate(of('bench')):
    with at((b['a'][0]+b['b'][0])/2,P,(b['a'][2]+b['b'][2])/2):
        for x in (-.85,.85): rbox('steel',x-.04,x+.04,0,.42,-.28,.28,bev=.015,col=TEALS); rbox('steel',x-.06,x+.06,0,.04,-.34,.34,bev=.01,col=TEALS)
        for q in range(4): rbox('wood',-1.1,1.1,.45,.55,-.345+q*.176,-.345+q*.176+.162,bev=.02,col=jit((.88,.68,.46),.08))
        rbox('wood',-1.05,1.05,.36,.45,-.3,.3,bev=.01,col=(.45,.33,.24))
for i,b in enumerate(of('bag')):
    with at((b['a'][0]+b['b'][0])/2,P,(b['a'][2]+b['b'][2])/2):
        cs=[(.62,.36,.20),(.16,.36,.44),(.78,.22,.20),(.30,.42,.30)]
        def case(x,y,z,w,h,d,c,yw=0):
            with at(x,y,z,yw):
                rbox('paint_cont',-w/2,w/2,0,h,-d/2,d/2,bev=.05,col=c); 
                for q in (-w*.3,w*.3): rbox('wood',q-.025,q+.025,-.004,h+.006,-d/2-.008,d/2+.008,bev=0,col=(.42,.27,.17))
                tube('steel',[(-.09,h,0),(-.08,h+.05,0),(.08,h+.05,0),(.09,h,0)],.014,5,col=(.25,.2,.16)); [cb('steel',q,h*.62,d/2+.01,.07,.06,.02,bev=0,col=(.85,.72,.38)) for q in (-w*.3,w*.3)]
        case(-.02,0,0,1.14,.50,.86,cs[i%4]); case(-.12,.50,.02,.84,.36,.74,cs[(i+1)%4],.08); case(.05,.86,0,.56,.22,.5,cs[(i+2)%4],-.15)
for b in of('gate'):
    with at((b['a'][0]+b['b'][0])/2,P,(b['a'][2]+b['b'][2])/2):
        rbox('paint_cont',-.7,.7,0,1.0,-.2,.2,bev=.05,col=(.90,.91,.92),sub=1); rbox('paint_cont',-.66,.66,1.0,1.05,-.17,.17,bev=.02,col=TEALS); [cb('neon',q*.45,1.06,0,.24,.02,.18,bev=.005,col=(.3,.75,1)) for q in (-1,1)]
        for sz in (-1,1): rbox('glassT',-.12,.12,.35,.85,min(sz*.2,sz*.55),max(sz*.2,sz*.55),bev=0,col=(1,.6,.5)); cb('neon',.0,.5,sz*.203,.8,.05,.01,bev=0,col=(.3,.95,.55))
# ================= 陣地 =================
for s in (1,-1):
    tc=(.95,.18,.45) if s>0 else (.10,.62,.55)
    with at(yaw=0 if s>0 else math.pi):
        for z in (-6,6):
            for y in (4.72,5.0): tube('steel',[(-52.9,y,z),(-45.1,y,z)],.035,8,col=(.9,.93,.94))
            rbox('paint_cont',-52.95,-45.05,4.4,4.6,z-.05,z+.05,bev=.01,col=TEALS,sub=1.2)
            for i in range(6): x=-52.9+i*1.56; cyl('steel',.035,4.4,5.0,8,.005,col=(.9,.93,.94),cx=x,cz=z); sphere('steel',(x,5.02,z),.055,8,col=tc)
        # 駅舎の正面（うしろの壁）: れんがと大きなアーチ窓
        rbox('paint_block',-54.6,-53.4,-1,9.6,-15,15,bev=.05,col=(.80,.46,.36),sub=1.5,skip='y'); rbox('paint_pave',-54.8,-53.2,9.4,9.9,-15.4,15.4,bev=.06,col=(.92,.88,.80),sub=2); rbox('paint_pave',-54.7,-53.3,5.4,5.62,-15.1,15.1,bev=.04,col=(.92,.88,.80),sub=2)
        for z in (-15,-9,9,15): rbox('paint_pave',-54.7,-53.22,-1,9.4,z-.4,z+.4,bev=.05,col=(.92,.88,.80),sub=1.5)
        for z in (-12,-6,0,6,12):
            with at(-53.36,0,z,math.pi/2):
                w=1.5; n=9; arc=[(w*math.cos(math.pi*i/n),7.3+w*math.sin(math.pi*i/n)*.95) for i in range(n+1)]
                for (a0,b0),(a1,b1) in zip(arc[:-1],arc[1:]): quad('glass',[(0,7.3,.0),(a0,b0,0),(a1,b1,0)],col=(.16,.28,.36))
                quad('glass',[(-w,5.8,0),(w,5.8,0),(w,7.3,0),(-w,7.3,0)],col=(.16,.28,.36)); tube('paint_pave',[(-w,5.75,.05)]+[(-x,y,.05) for x,y in arc]+[(w,5.75,.05)],.11,6,col=(.95,.91,.84)); rbox('paint_pave',-w-.25,w+.25,5.62,5.8,-.05,.2,bev=.03,col=(.95,.91,.84))
                for q in (-w/2,0,w/2): tube('steel',[(q,5.8,.03),(q,7.3+math.sqrt(max(0,w*w-q*q))*.93,.03)],.025,5,col=(.92,.94,.94))
                for y in (6.5,7.3): tube('steel',[(-w,y,.03),(w,y,.03)],.025,5,col=(.92,.94,.94))
        with at(-53.7,11.0,0,math.pi/2): rbox('paint_pave',-3.6,3.6,-1.1,1.05,-.4,.4,bev=.08,col=(.92,.88,.80)); sign('st_main',6.4,1.6,.41); prism('roofT',[(-4.2,1.05),(4.2,1.05),(0,2.5)],-.55,.55,col=(.30,.42,.46))
        for z in (-8.8,8.8):
            with at(-49.5,0,z,math.pi/2): pass
        with at(-53.38,3.2,9.6,math.pi/2): sign('exit',2.2,1.1,.02); rbox('steel',-1.16,1.16,-.6,.6,-.02,.01,bev=0,col=DARK)
        with at(-53.38,3.2,-9.6,math.pi/2): sign('pink' if s>0 else 'green',3.2,.8,.02); rbox('steel',-1.66,1.66,-.45,.45,-.02,.01,bev=0,col=DARK)
        for i,z in enumerate((-13.2,-6.9,6.9,13.2)):
            with at(-53.38,3.0,z,math.pi/2): sign('po%d'%(i%3+1),.9,1.35,.02); rbox('wood',-.51,.51,-.73,.73,-.02,.01,bev=0,col=(.42,.31,.23))
        for x,z,yw in ((-47.5,12.55,0),(-50.5,12.55,0),(-47.5,-12.55,0),(-50.5,-12.55,0),(-29.5,18.05,0),(-19,18.05,0),(-12,18.05,0),(-9.45,15.8,math.pi/2)): planter(x,z,yw,2.0)
for s in (1,-1):
    with at(yaw=0 if s>0 else math.pi):
        for (x,z) in ((-29.8,13.9),(-10.2,17.5),(-52.2,8.4),(-52.2,-8.4)):
            with at(x,P,z): tree(.75)
        coil(-24,13.4,P); ring(-20.93,3.0,14.25,math.pi/2)
boat(-20,21.5,.04,(.10,.34,.52),'fish'); boat(20,-21.5,math.pi+.04,(.74,.20,.14),'fish')
for i in range(3 if LITE else 8): gull(rnd(-45,45),rnd(15,22),rnd(-30,30),rnd(0,6),True)
for x,y,z in ((-24,6.42,21) if False else (-53.7,13.5,0),(53.7,13.5,.4)): gull(x,y,z,rnd(0,6))
# ================= 遠くの街 =================
FAR[0]=True; random.seed(9)
def tower(x,z,w,d,h,c,k):
    with at(x,.6,z,rnd(-.08,.08)):
        rbox('paint_cont',-w/2,w/2,0,h,-d/2,d/2,bev=.15,col=c,sub=8,skip='y',uv=9); nf=int(h/3.1)
        for f in range(nf):
            y=1.4+f*3.1
            for s in (1,-1): rbox('glass',-w/2+.6,w/2-.6,y,y+1.7,min(s*d/2,s*(d/2+.06)),max(s*d/2,s*(d/2+.06)),bev=0,col=(.30,.44,.54) if (f+k)%5 else (.72,.62,.40)); rbox('glass',min(s*w/2,s*(w/2+.06)),max(s*w/2,s*(w/2+.06)),y,y+1.7,-d/2+.6,d/2-.6,bev=0,col=(.28,.40,.50))
        for q in range(int(w/2.6)): xx=-w/2+1.3+q*2.6; [rbox('paint_cont',xx-.14,xx+.14,.5,h,min(s*d/2,s*(d/2+.16)),max(s*d/2,s*(d/2+.16)),bev=0,col=c) for s in (1,-1)]
        rbox('paint_cont',-w/2-.3,w/2+.3,h,h+.7,-d/2-.3,d/2+.3,bev=.1,col=tuple(v*.8 for v in c)); rbox('paint_cont',-w*.2,w*.2,h+.7,h+3,-d*.2,d*.2,bev=.1,col=(.7,.7,.7)); 
        if k%3==0: cyl('steel',.12,h+3,h+9,6,.02,col=(.8,.3,.2)); 
for sz in (-1,1):
    rbox('paint_pave',-130,130,-4,.8,min(sz*52,sz*100),max(sz*52,sz*100),bev=.1,col=(.62,.62,.62),sub=30,skip='y',uv=8); x=-118; k=0
    while x<118:
        w=rnd(9,16); tower(x+w/2,sz*rnd(66,82),w,rnd(9,13),rnd(12,40)*(1.25-.5*abs(x)/118),random.choice([(.86,.84,.80),(.72,.78,.82),(.84,.70,.60),(.62,.68,.72),(.80,.80,.74)]),k); x+=w+rnd(2,8); k+=1
    for i in range(22):
        with at(-110+i*10.4+rnd(-2,2),.8,sz*55.5,s=1.3): tree(1.0,(.70,.90,.60)) if not LITE or i%2 else None
# 観覧車
with at(64,.8,-64,.5):
    for s in (-1,1):
        with at(0,17,s*1.2): torus('steel',14,.18,40,6,col=(.92,.94,.95)); torus('steel',10,.10,36,5,col=(.92,.94,.95)); [tube('steel',[(0,0,0),(14*math.cos(a),14*math.sin(a),0)],.07,4,col=(.92,.94,.95)) for a in np.linspace(0,2*math.pi,17)[:-1]]
        for q in (-1,1): tube('steel',[(q*7,0,s*3),(0,17,s*1.4)],.35,6,col=(.92,.94,.95))
    for i in range(16):
        a=i*math.pi/8; x,y=14*math.cos(a),17+14*math.sin(a); tube('steel',[(x,y,-1.3),(x,y,1.3)],.1,5,col=(.9,.9,.9)); c=[(.90,.28,.26),(.96,.74,.22),(.28,.62,.80),(.40,.72,.46)][i%4]; rbox('paint_cont',x-.9,x+.9,y-2.3,y-.6,-.9,.9,bev=.25,col=c); rbox('glass',x-.7,x+.7,y-1.5,y-.8,-.93,.93,bev=.05,col=(.2,.3,.36))
hills(((240,30,(.60,.76,.70)),(340,52,(.58,.72,.80))),6)
FAR[0]=False
finish()
