# サンセット屋上：ヘリポート風の高台・空調・給水タンク・すりガラスの天窓・ルーフガーデン
RF=M('floor','a89a92'); CO=M('conc','c0b4aa'); WL=M('wall','e2cdb8'); MT=M('metal','9aa0a8'); MP=M('metalp','7a8088'); DK=M('dark','2a2a32'); WD_=M('wood','a87848'); BR=M('brick','b86a4e'); TA=M('teamA','d84a5a'); TB=M('teamB','3a8ae0'); BT=M('bg_tower','a87a8a'); BT2=M('bg_tower2','8a6a92')
CF.remap.update(floor='panel'); random.seed(5); CF.base='8a7e78'
box(-22,-1,-15,22,0,15,RF,mirror=False)
box(-22,0,-15,22,1.15,-14.6,CO); box(-22,0,-14.6,-21.6,1.15,14.6,CO)
box(-5,2.6,-3.5,5,3,3.5,CO,mirror=False)
for z in (-3,3): box(-4.775,0,z-.275,-4.225,2.6,z+.275,MT)
box(-.75,0,-.75,.75,1.1,.75,MP,mirror=False)
stairs(-10.04,-3.4,-1.0,12,.25,.42,1,CO)
rail(-5,-1,-5,3.4,3,MT,h=.95); rail(-5,-3.45,2,-3.45,3,MT,h=.95); rail(3.1,-3.45,4.9,-3.45,3,MT,h=.95)
box(-3,3,.85,-1.4,4.15,1.55,MP)
box(-.5,0,-14.4,12.5,2,-10.4,BR); stairs(-3.86,-14.2,-11.6,8,.25,.42,1,CO)
rail(6,-10.5,10,-10.5,2,MT,h=.95); box(12.65,0,-12.95,14.15,1.1,-11.45,WD_); box(2.6,2,-12.2,3.8,3.2,-11,WD_); box(7.4,2,-13.9,9.8,3.5,-12.5,MP)
box(-15.9,0,-3.5,-15.3,3,3.5,WL); box(-13.3,0,4.9,-10.7,2.3,7.5,MP); box(-8.25,0,7.6,-7.75,2.6,11.6,WL); box(-12.05,0,-8.2,-11.55,2.5,-4.2,WL)
box(-15.7,0,-9.9,-13.5,1.2,-9.3,CO,tag='pl'); box(-5.15,0,6.55,-3.85,1.1,7.85,WD_); box(-6.55,0,6.35,-5.25,1.3,7.65,WD_); box(-19.3,0,-9.3,-17.9,1.1,-7.9,WD_)
for x,z in ((-7.6,-5.2),(-17.5,9),(-18.3,8.5)): cylv(x,z,.34,0,1.1,M('metal2','c8502e' if x>-17.9 else '3a6aa8'))
box(-21.4,0,12.4,-19.4,6.4,14.4,MT,tag='tank')
r=random.Random(9)
for i in range(90):
    a=r.uniform(0,6.283); q=r.uniform(46,170); x,z=math.cos(a)*q,math.sin(a)*q; w=r.uniform(8,20); h=r.uniform(8,52)-26
    if abs(x)<34 and abs(z)<27: continue
    box(x-w/2,-60,z-w/2,x+w/2,h,z+w/2,BT if i%2 else BT2,col=False,lst=objs_bg,mirror=False)
box(-400,-61,-400,400,-60,400,M('bg_ground','6a5468'),col=False,lst=objs_bg,mirror=False); box(-22.3,-60,-15.3,22.3,-.99,15.3,M('bg_tower3','b88a84'),col=False,lst=objs_bg,mirror=False)
def H(it,a,b,d,k):
    if a is None: return
    t=it['tag']
    if t=='tank':
        cx,cz=(a[0]+b[0])/2,(a[2]+b[2])/2
        with at(cx,0,cz):
            for x in (-.9,.9):
                for z in (-.9,.9): rbox('metal',x-.08,x+.08,0,2.9,z-.08,z+.08,bev=.01,col=T('8a9098'),skip='y')
                tube('metal',[(x,.2,-.9),(x,2.7,.9)],.03,5,T('8a9098')); tube('metal',[(-.9,.2,x),(.9,2.7,x)],.03,5,T('8a9098'))
            rbox('metal',-1,1,2.8,3.,-1,1,bev=.02,col=T('70767e')); lathe('plain',[(0,3.),(.98,3.),(1.,3.1),(1.,5.7),(.8,6.15),(.3,6.38),(0,6.4)],26,T('e8dccc'),smooth=.8)
            for y in (3.3,4.2,5.1,5.65): lathe('metal',[(1.,y),(1.03,y+.02),(1.03,y+.07),(1.,y+.09)],26,T('9a8e84'))
            for q in (-.18,.18): tube('metal',[(q,.1,1.07),(q,6.2,1.07)],.018,5,T('5a5e64'))
            for i in range(20): tube('metal',[(-.18,.3+i*.3,1.07),(.18,.3+i*.3,1.07)],.012,4,T('5a5e64'))
        return True
    if t=='pl':
        with at((a[0]+b[0])/2,0,(a[2]+b[2])/2): planter(d[0],.62,d[2],'b8a898'); leafball(-.5,1.0,0,.4,8,(.85,.95,.75)); leafball(.45,.95,0,.4,8,(.95,1,.8))
        return True
    if it['m']=='metalp' and d[0]>1.4 and a[1]<3.1: return hvac(a,b,d)
def hvac(a,b,d):
    machine(a,(b[0],b[1]-.06,b[2]),T('b4b0a8'),'plain'); n=max(1,int(round(max(d[0],d[2])/1.2))); al=d[0]>=d[2]
    for i in range(n):
        x,z=((a[0]+(i+.5)*d[0]/n),(a[2]+b[2])/2) if al else ((a[0]+b[0])/2,a[2]+(i+.5)*d[2]/n); r_=min(d[0]/n,d[2])*.40 if al else min(d[0],d[2]/n)*.40
        lathe('plain',[(r_*1.05,b[1]-.08),(r_*1.05,b[1]-.0),(r_*.95,b[1]-.0),(r_*.95,b[1]-.1)],20,T('8a867e'),cx=x,cz=z)
        with at(x,b[1]-.075,z,rx=-math.pi/2):
            lathe_disc(r_*.95,T('1a1a1e')); 
            for j in range(5):
                with at(rz=j*1.2566): quad('plain',[(.05,-.02,.01),(r_*.9,-.09,.01),(r_*.9,.09,.03),(.05,.03,.03)],col=T('9a9aa0'))
            for q in (.45,.75,.98): torus('metal',r_*q,.008,18,4,T('b8bcc0'))
    return True
CF.hook=H
def X():
    with at(0,3.0,0):      # ヘリポートのしるし
        for q in range(36): a=q*.17453; rbox('plain',2.45*math.cos(a)-.18,2.45*math.cos(a)+.18,.0,.014,2.45*math.sin(a)-.18,2.45*math.sin(a)+.18,bev=0,col=T('f0d050'),skip='yxXzZ') if q%2==0 and not(-3.2<2.45*math.cos(a)<-1.2 and .7<2.45*math.sin(a)<1.7) else None
        for x0,x1,z0,z1 in ((-.95,-.6,-1.1,1.1),(.6,.95,-1.1,1.1),(-.6,.6,-.17,.17)): rbox('plain',x0,x1,.0,.013,z0,z1,bev=0,col=T('f4f0e8'),skip='yxXzZ')
    rbox('hazard',-5.02,-4.98,2.6,3.0,-3.5,3.5,bev=0,col=(1,1,1),skip='yYzZX',sub=1.)
    pipex(-14.8,-13.4,.35,7.2,.09,'c86a3a'); pipex(-21.4,-8.4,.16,13.9,.10); pipex(-21.4,-8.4,.4,14.2,.06,'c86a3a')
    tube('metal',[(-10.7,1.2,6.2),(-9.6,1.2,6.2),(-9.4,1.0,6.2),(-9.4,.05,6.2)],.16,10,T('a8a49c'))
    with at(6,2,-14.35): 
        with at(0,1.2,0): pass
    for x in (1,5,9): 
        with at(x,0,-10.38): window((x-.6-x,.55,-.03),(x+.6-x,1.5,.03)) if False else (glow(-.7,.7,.6,1.45,.03,GL('ffd8a0',.8),.2),rbox('plain',-.78,.78,.52,.6,0,.08,bev=.01,col=T('4a4048'),skip='z'),rbox('plain',-.78,.78,1.45,1.53,0,.08,bev=.01,col=T('4a4048'),skip='z'),rbox('plain',-.03,.03,.6,1.45,0,.06,bev=0,col=T('4a4048'),skip='z'))
    for x in (-10.2,-6.2): 
        with at(x,0,14.2,math.pi): bench(1.8)
    for x in (-12.,-8.2,-4.4): pot(x,14.15,1.1,'c8784a')
    for x,z in ((-20.9,-13.9),(-20.9,-5)): pot(x,z,1.5,'8a7868')
    # 大きなネオンの看板（かべの外側）
    with at(-9,1.15,-15.4):
        for x in (-4,0,4): rbox('metal',x-.08,x+.08,-1,3.6,-.1,.1,bev=.01,col=T('4a4048')); tube('metal',[(x,3,0),(x,-.5,-1.4)],.05,5,T('4a4048'))
        rbox('plain',-4.6,4.6,.5,3.5,.1,.25,bev=.03,col=T('3a2a4a'),sub=1.2); bigtext('JISSEN COLA',1.25,0,2.05,.28,0,GL('fff0c8',1.15),'neon',.05); ntube([(-4.4,.7,.3),(4.4,.7,.3),(4.4,3.3,.3),(-4.4,3.3,.3),(-4.4,.7,.3)],GL('ff5a8a',1.2),.04,.2)
    for z in (-10.2,4.2): 
        with at(-21.8,1.15,z): tube('metal',[(0,0,0),(0,2.6,0)],.03,6,T('6a6e76')); [tube('metal',[(-.5+.0,2.5-i*.22,0),(.5,2.5-i*.22,0)],.014,4,T('9aa0a8')) for i in range(4)]
    for i in range(9): x=-20+i*2.1; sphere('neon',(x,3.7-.35*math.sin(i*.78)**2,9.4),.06,8,GL('ffd890',1.2)); lamp((x,3.5,9.4),mul(lin('ffc870'),.06),.1)
    wirep((-21,3.75,9.4),(-2.6,3.75,9.4),.18); tube('metal',[(-21,1.1,9.4),(-21,3.8,9.4)],.04,6,T('5a5058')); tube('metal',[(-2.6,2,11.4),(-2.6,3.8,9.4)],.04,6,T('5a5058'))
CF.extra=lambda: both(X)
finish('rooftop',((1.,.70,.62,1),.95),{'dir':[-.62,.62,.48],'color':'#ffc07a','power':4.2},'#a79be0')
