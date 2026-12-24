from gkit import *
import sys
MATS=dict(Main=dict(c=(.18,.48,1),r=.72,n='cloth_n',s=.055,ns=.55),Sub=dict(c=(.020,.030,.072),r=.82,n='cloth_n',s=.05,ns=.7),Dark=dict(c=(.014,.015,.024),r=.55,n='grain_n',s=.05,ns=.6),Rubber=dict(c=(.018,.018,.024),r=.85,n='grip_n',s=.045,ns=.8),White=dict(c=(.88,.90,.94),r=.42,n='grain_n',s=.08,ns=.2),Trim=dict(c=(.95,.58,.05),m=.55,r=.32),Skin=dict(c=(.93,.62,.43),r=.58),Visor=dict(c=(.006,.008,.018),m=.55,r=.07),Eye=dict(c=(.25,.9,1),r=.4,e=(.30,.95,1)),Mouth=dict(c=(.30,.05,.05),r=.6),Steel=dict(c=(.6,.65,.72),m=.95,r=.3),Cheek=dict(c=(.95,.42,.32),r=.7))
class S:       # 丸い箱の表面：向き（az：正面 -z から右回り、el：上）と浮かせる量から点を出す
    def __init__(s,c,size,e=.5,f=None): s.c=np.array(c,float); s.h=np.array(size,float)/2; s.e=e; s.f=f
    def base(s,az,el): d=np.array((math.sin(az)*math.cos(el),math.sin(el),-math.cos(az)*math.cos(el))); p=2/s.e; d=d/((np.abs(d)**p).sum()**(1/p)); q=d*s.h; q=s.f(q,d) if s.f else q; return q+s.c
    def __call__(s,az,el,o=0):
        p=s.base(az,el); a=s.base(az+.01,el)-s.base(az-.01,el); b=s.base(az,el+.01)-s.base(az,el-.01); n=np.cross(b,a); l=np.linalg.norm(n); n=n/l if l>1e-9 else np.array((0,1,0)); return p+n*o*(1 if np.dot(n,p-s.c)>0 else -1)
D=math.pi/180
def patch(mat,sf,az0,az1,el0,el1,th,nu=12,nv=8,cor=.35,sink=-.004,edge=.05,bulge=0,f=None,**k):
    """曲がった面にそう板。角を丸くして、ふちも丸める"""
    nu,nv=max(2,round(nu*(.36 if LT else .7))),max(2,round(nv*(.36 if LT else .7))); g=lambda n:sorted({-1,-1+edge*.25,-1+edge,1-edge,1-edge*.25,1,*[(-1+edge)+(2-2*edge)*i/n for i in range(1,n)]}); U,W=g(nu),g(nv); V=[]
    for v in W:
        for u in U:
            m=max(abs(u),abs(v)); o=sink if m>=1 else th*.72 if m>1-edge*.5 else th; a=u*math.sqrt(1-cor*v*v/2); b=v*math.sqrt(1-cor*u*u/2); o+=bulge*(1-a*a)*(1-b*b) if m<1 else 0; az,el=(az0+az1)/2+(az1-az0)/2*a,(el0+el1)/2+(el1-el0)/2*b
            if f: az,el,o=f(a,b,az,el,o)
            V.append(sf(az*D,el*D,o))
    n=len(U); F=[]
    for j in range(len(W)-1):
        for i in range(n-1): A=j*n+i; F+=[[A,A+1,A+n+1],[A,A+n+1,A+n]]
    V=np.array(V);F=np.array(F); t=V[F]; c=sf.c; s=np.einsum('ij,ij->i',np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),t.mean(1)-c).sum(); put(mat,V,F if s>0 else F[:,::-1],66,mx=.2,**k)
def line(mat,sf,pts,r,off=.002,n=6,cl=False,m=24):
    m=max(6,int(m*(.4 if LT else .7)))
    P=[sf(a*D,e*D,off) for a,e in (crv(pts,m) if len(pts)>2 else [np.array(pts[0])+(np.array(pts[1])-np.array(pts[0]))*i/10 for i in range(11)])]; tube(mat,P,r,n,mx=.2)
def fold(amp=.006,fr=3,ax=1,ph=0): return lambda q,d:q*np.array([1+amp*18*math.sin(q[1]*fr*36+ph+2.2*math.sin(math.atan2(d[2],d[0])*2+ph)) if i!=ax else 1 for i in range(3)])
T=[('fighter',None,(0,0,0)),('hips','fighter',(0,.86,0)),('hips_m','hips',(0,0,0)),('torso','hips',(0,.08,0)),('torso_m','torso',(0,0,0)),('head','torso',(0,.46,0)),('head_m','head',(0,0,0))]
for i in range(4): T.append((f'hat_{i}','head',(0,0,0)))
for s,x in (('R',1),('L',-1)): T+=[('leg'+s,'hips',(.12*x,-.06,0)),(f'leg{s}_m','leg'+s,(0,0,0)),('shin'+s,'leg'+s,(0,-.34,0)),(f'shin{s}_m','shin'+s,(0,0,0)),('arm'+s,'torso',(.325*x,.37,0)),(f'arm{s}_m','arm'+s,(0,0,0)),('fore'+s,'arm'+s,(0,-.23,0)),(f'fore{s}_m','fore'+s,(0,0,0))]
def hand(R=1.):
    """にぎった手袋（原点は手のひらの中心、指先は -z、手首は +z、親指は -x 側）"""
    sb('Dark',(.020,0,.012),(.050,.094,.074),.62,8,mx=.2); patch('Rubber',S((.020,0,.012),(.050,.094,.074),.62),40,140,-38,38,.0045,6,6,.5)
    for i in range(4):
        y=.034-i*.0232; L=[1,1.05,1.,.86][i]; P=[(.032,y,-.012),(.036,y*1.02,-.036),(.026,y*1.02,-.054*L),(.002,y,-.062*L),(-.020,y*.98,-.052*L),(-.028,y*.96,-.034*L)]; Q=crv(P,14); rad=[.0128*(1+.16*max(0,math.cos((j/14*3-.0)*2*math.pi))*(.6 if j<13 else 0))*(.82 if j>12 else 1) for j in range(15)]; tube('Dark',Q,rad,10,mx=.2); sphere_('Dark',Q[-1],.0108); sphere_('Dark',Q[0],.0140)
        c=Q[3]; sb('White',(c[0]+.0065,c[1],c[2]+.004),(.014,.0165,.022),.6,4,mx=.2)
    P=crv([(.004,.030,.034),(-.022,.036,.018),(-.034,.030,-.006),(-.030,.024,-.030)],10); tube('Dark',P,[.0165,.016,.0155,.015,.015,.0148,.0145,.014,.0135,.012,.010],10,mx=.2); sphere_('Dark',P[-1],.0105); sb('White',(-.036,.032,.004),(.012,.018,.024),.6,4,mx=.2)
def sphere_(m,c,r,n=6,sq=(1,1,1),**k): sb(m,c,(2*r*sq[0],2*r*sq[1],2*r*sq[2]),1.,n,mx=.2,**k)
def koma(mat,w,h,t,b=.003): fr_(mat,[(-w*.5,-h*.5),(w*.5,-h*.5),(w*.40,h*.28),(0,h*.5),(-w*.40,h*.28)],-t/2,t/2,b)
def fr_(mat,out,z0,z1,bev,holes=(),**k):
    with at(z=(z0+z1)/2,ry=math.pi/2): poly(mat,[(-p[0],p[1]) for p in out],-(z1-z0)/2,(z1-z0)/2,bev,holes=[[(-p[0],p[1]) for p in h] for h in holes],mx=.2,**k)
def ftext(mat,s,size,x,y,z,ry=0):       # -z を向いた文字
    with at(x,y,z,ry=ry): text(mat,s,size,0,0,0,1,.0012) if False else None
    with at(x,y,z,ry=ry+math.pi/2): text(mat,s,size,0,0,0,1,.0012)

# ===== 胴 =====
node('torso_m')
TS=S((0,.235,0),(.452,.470,.300),.62,lambda q,d:np.array((q[0]*(1.0+.10*q[1]/.235),q[1],q[2]*(1+.06*q[1]/.235)+(-.010 if q[2]<0 else .004)))*np.array((1+.012*math.sin(q[1]*46+d[0]*3),1,1+.014*math.sin(q[1]*40+d[0]*5)))); 
def body(mat,sf,n=16,e0=-89.,e1=89.,off=0,az=(0,360),**k):
    n=round(n*(.55 if LT else .8)); V=[];F=[];m=n*2
    for j in range(n+1):
        for i in range(m): V.append(sf(i*2*math.pi/m,(e0+(e1-e0)*j/n)*D,off))
    for j in range(n):
        for i in range(m): A=j*m+i;B=j*m+(i+1)%m; F+=[[A,B,B+m],[A,B+m,A+m]]
    V=np.array(V);F=np.array(F); put(mat,V,ori(V-sf.c+sf.c.mean()*0,F) if False else (F if np.einsum('ij,ij->i',np.cross(V[F][:,1]-V[F][:,0],V[F][:,2]-V[F][:,0]),V[F].mean(1)-sf.c).sum()>0 else F[:,::-1]),70,mx=.2,**k)
body('Main',TS,18)
patch('Sub',TS,-40,40,-34,40,.013,14,12,.25); patch('Sub',TS,140,220,-40,46,.012,12,12,.25)
[patch('Sub',TS,q*92-22,q*92+22,-36,-4,.012,6,6,.2) for q in (1,-1)]; [line('Dark',TS,[(q*40,e),(q*72,e-3)],.0065,.012) for q in (1,-1) for e in (-14,-26)]; [patch('Dark',TS,q*56-6,q*56+6,e-5,e+4,.018,3,3,.2) for q in (1,-1) for e in (-14,-26)]
for q in (1,-1):        # 肩のベルトとバックル
    P=[TS(a*D,e*D,.012) for a,e in ((q*24,34),(q*30,52),(q*46,68),(q*90,76),(q*134,68),(q*150,52),(q*156,34))]; Q=crv(P,20)
    V=[];F=[]
    for i,p in enumerate(Q): 
        d=Q[min(i+1,20)]-Q[max(i-1,0)]; d/=np.linalg.norm(d); nn=p-np.array((q*.10,.25,0)); nn-=d*nn.dot(d); nn/=np.linalg.norm(nn); w=np.cross(d,nn)*.026; V+=[p-w-nn*.010,p-w+nn*.004,p-w*.86+nn*.008,p+w*.86+nn*.008,p+w+nn*.004,p+w-nn*.010]
    for i in range(20):
        for j in range(5): A=i*6+j; F+=[[A,A+1,A+7],[A,A+7,A+6]]
    V=np.array(V);F=np.array(F); t=V[F]; F=F if np.einsum('ij,ij->i',np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),t.mean(1)-np.array((q*.1,.25,0))).sum()>0 else F[:,::-1]; put('Dark',V,F,50,mx=.2)
    patch('White',TS,q*25-6,q*25+6,33,42,.024,3,3,.2); patch('Trim',TS,q*25-3,q*25+3,35,40,.029,2,2,.2)
# 胸：えり・チャック・ポケット・駒の紋章・無線機
V=[];F=[]; 
lathe('Main',[(.098,.440),(.112,.452),(.110,.486),(.100,.496),(.092,.490),(.090,.45)],0,0,0,'y',28,mx=.2); lathe('Dark',[(.090,.430),(.093,.478),(.086,.505),(.07,.51)],0,0,0,'y',24,mx=.2,cap=False); lathe('Trim',[(.1125,.466),(.1145,.468),(.1135,.475),(.111,.476)],0,0,0,'y',28,cap=False,mx=.2)
line('Dark',TS,[(0,40),(0,66)],.005,.002); 
e=TS(0,14*D,.0145)
with at(e[0],e[1],e[2],rx=.0): koma('Trim',.104,.118,.016,.004); 
with at(e[0],e[1],e[2]-.0065): koma('White',.086,.098,.006,.002); ftext('Dark','実戦' if False else '実',.056,0,-.006,-.0034)
for q in (1,-1):
    patch('Sub',TS,q*21-13,q*21+13,-30,-10,.034,7,6,.18,edge=.10); patch('Dark',TS,q*21-14,q*21+14,-14,-7,.040,7,3,.15,edge=.14); patch('Trim',TS,q*21-3,q*21+3,-17,-12,.0445,2,2,.4); line('Dark',TS,[(q*21-9,-27),(q*21+9,-27)],.0014,.0345)
patch('Dark',TS,28,40,10,30,.032,4,5,.2,edge=.12); line('Dark',TS,[(37,28),(38,42),(39,52)],.0045,.026); patch('Eye',TS,31,37,22,25,.0345,2,2,.2); [patch('White',TS,30,38,12+i*3,13.6+i*3,.034,2,1,.1) for i in range(3)]
[line('White',TS,[(q*48,e),(q*66,e)],.0024,.0135) for q in (1,-1) for e in (24,27)] 
line('White',TS,[(a,-38+2*math.sin(a*.02)) for a in range(-180,181,20)],.0045,.004,m=60)
# 背中：バックパック・ボンベ・灯り・アンテナ・巻いたマット
with at(0,.245,.168):
    BP=S((0,0,.030),(.300,.330,.130),.42); body('Dark',BP,12); patch('Sub',BP,150,210,-40,14,.014,8,7,.2,edge=.08); patch('White',BP,160,200,17,27,.010,7,4,.2,edge=.1); patch('Trim',BP,174,186,-4,6,.020,3,3,.3); [line('White',BP,[(150,e),(210,e)],.0020,.0145) for e in (-12,)]
    for q in (1,-1):
        lathe('White',[(.0005,-.150),(.020,-.146),(.030,-.130),(.031,-.120),(.031,.100),(.027,.116),(.012,.126),(.012,.140),(.0005,.142)],q*.118,0,.080,'y',18,mx=.2); [lathe('Dark',[(.0315,y),(.034,y+.003),(.034,y+.019),(.0315,y+.022)],q*.118,0,.080,'y',18,cap=False,mx=.2) for y in (-.095,.055)]; lathe('Eye',[(.0316,-.050),(.0325,-.049),(.0325,-.041),(.0316,-.040)],q*.118,0,.080,'y',18,cap=False,mx=.2); tube('Dark',crv([(q*.118,.138,.080),(q*.112,.168,.070),(q*.080,.170,.040),(q*.060,.140,.020)],12),.007,8,mx=.2); sb('Trim',(q*.118,.147,.080),(.030,.012,.012),.5,4,mx=.2)
    lathe('Sub',[(.0005,-.150),(.034,-.148),(.040,-.142),(.040,.142),(.034,.148),(.0005,.150)],0,-.205,.045,'x',18,mx=.2); [lathe('Trim',[(.0405,x-.012),(.0430,x-.010),(.0430,x+.010),(.0405,x+.012)],0,-.205,.045,'x',18,cap=False,mx=.2) for x in (-.080,.080)]
    tube('Dark',[(.095,.14,.045),(.110,.300,.062)],[.0045,.0026],8,mx=.2); sphere_('Eye',(.110,.305,.062),.0085)
# ===== 腰 =====
node('hips_m')
HS=S((0,.0,0),(.420,.205,.262),.55); body('Sub',HS,12); 
lathe('Dark',[(1.0,.052),(1.035,.056),(1.035,.100),(1.0,.104)],0,0,0,'y',36,cap=False) if False else None
def belt(mat,rx,rz,y0,y1,t,n=40,e=.62,**k):
    V=[];F=[]
    for i in range(n):
        a=2*math.pi*i/n; c,s=math.cos(a),math.sin(a); p=2/e; r=1/((abs(c)**p+abs(s)**p)**(1/p))
        for (y,o) in ((y0,-.004),(y0+.003,t),(y1-.003,t),(y1,-.004)): V.append((r*c*(rx+o),y,r*s*(rz+o)))
    for i in range(n):
        for j in range(3): A=i*4+j;B=((i+1)%n)*4+j; F+=[[A,A+1,B+1],[A,B+1,B]]
    V=np.array(V);F=np.array(F); t_=V[F]; F=F if np.einsum('ij,ij->i',np.cross(t_[:,1]-t_[:,0],t_[:,2]-t_[:,0]),t_.mean(1)*np.array((1,0,1))).sum()>0 else F[:,::-1]; put(mat,V,F,50,mx=.2,**k)
belt('Dark',.216,.140,.056,.106,.010); belt('White',.226,.150,.062,.066,.001); belt('White',.226,.150,.096,.100,.001)
fr_('Trim',rr(0,.081,.074,.056,.010),-.166,-.150,.004); fr_('Dark',rr(0,.081,.052,.034,.006),-.1685,-.160,.002); 
with at(0,.081,-.1700): koma('Trim',.022,.026,.005,.0012)
for q in (1,-1):
    PS=S((q*.232,.020,-.030),(.070,.120,.100),.4); body('Sub',PS,8); patch('Dark',PS,q*90-60,q*90+60,14,60,.006,6,4,.2,edge=.1); patch('Trim',PS,q*90-10,q*90+10,8,20,.009,2,2,.3)
    PS=S((q*.150,.030,-.150),(.074,.090,.046),.4); body('Sub',PS,8); patch('Dark',PS,-50,50,10,60,.005,6,4,.2,edge=.1); sphere_('Trim',(q*.150,.030,-.177),.006)
    PS=S((q*.110,.020,.150),(.120,.100,.056),.4); body('Sub',PS,8); patch('Dark',PS,130,230,10,60,.005,6,4,.2,edge=.1)
# ===== 脚 =====
for sd,x in (('R',1),('L',-1)):
    node(f'leg{sd}_m'); LG=S((0,-.160,0),(.196,.372,.214),.62,lambda q,d:q*np.array((1+.05*q[1]/.18+.022*math.sin(q[1]*64+d[2]*2),1,1+.06*q[1]/.18+.022*math.sin(q[1]*58+d[0]*3)))); body('Sub',LG,14)
    line('Main',LG,[(x*90,38),(x*90,0),(x*90,-44)],.0065,.001,m=16); PK=S((x*.092,-.175,0),(.046,.120,.108),.4); body('Sub',PK,8); patch('Dark',PK,x*90-62,x*90+62,16,56,.005,6,3,.2,edge=.1); sphere_('Trim',(x*.119,-.158,0),.0065)
    belt('Dark',.098,.106,-.108,-.088,.006); 
    if x>0:       # 右ももにホルスター
        with at(.112,-.10,.010): sb('Dark',(0,0,0),(.030,.130,.072),.4,6,mx=.2); sb('White',(.012,.050,-.004),(.022,.060,.040),.4,5,mx=.2); sb('Trim',(.018,-.010,0),(.006,.016,.050),.5,4,mx=.2)
    node(f'shin{sd}_m'); SH=S((0,-.150,.004),(.172,.350,.186),.62,lambda q,d:q*np.array((1+.10*q[1]/.17+.020*math.sin(q[1]*70+d[2]*2),1,1+.12*q[1]/.17+.020*math.sin(q[1]*66)))); body('Sub',SH,14)
    # ひざあて
    KN=S((0,.0,-.020),(.176,.150,.186),.7); patch('White',KN,-46,46,-50,44,.014,8,8,.5,edge=.10,bulge=.008); patch('Main',KN,-26,26,-24,22,.030,5,5,.5,edge=.14); [line('Dark',KN,[(q*44,e),(q*100,e),(q*180,e)],.008,.000) for q in (1,-1) for e in (18,-24)]; patch('Dark',KN,-34,34,-44,-34,.020,5,2,.2,edge=.2)
    patch('White',SH,-34,34,-28,8,.010,7,8,.35,edge=.09); [patch('Dark',SH,-16,16,e,e+3.2,.0125,4,1,.3) for e in (-20,-12,-4)]; belt('Main',.094,.102,-.300,-.262,.010); belt('Trim',.100,.108,-.286,-.280,.0055)
    # スニーカー
    def shoe(q,d): 
        k=max(0,-q[2]/.165); return np.array((q[0]*(1+.10*k),q[1]*(1-.36*max(0,k-.05)) if q[1]>0 else q[1],q[2]))
    FT=S((0,-.380,-.045),(.198,.168,.330),.60,shoe); body('White',FT,14); patch('Main',FT,-52,52,4,34,.006,10,6,.4,edge=.08); patch('Dark',FT,-15,15,20,66,.010,5,8,.3,edge=.1)
    for i in range(4): e=26+i*10; line('White',FT,[(-15+i*1.5,e),(0,e+4),(15-i*1.5,e)],.0042,.0125,m=8)
    [patch('Trim',FT,q*78-20,q*78+20,-10,4,.005,5,2,.5,edge=.16) for q in (1,-1)]; [patch('Dark',FT,q*84-5,q*84+5,8,30,.006,2,3,.3) for q in (1,-1)]; patch('Main',FT,158,202,0,46,.007,5,5,.4)
    sl=[(.100*math.copysign(abs(math.cos(a))**.62,math.cos(a))*(1+.10*max(0,-math.sin(a))),-.045+.170*math.copysign(abs(math.sin(a))**.66,math.sin(a))) for a in np.linspace(0,2*math.pi,40,endpoint=False)]
    with at(rx=math.pi/2): xy('White',[(p[0]*1.02,p[1]*1.02) for p in sl],.418,.444,.006,mx=.2); xy('Dark',[(p[0]*1.0,p[1]*1.0) for p in sl],.442,.463,.004,mx=.2)
    [bx('Dark',0,-.459,-.190+i*.030,.170 if 1<=i<=8 else .13,.008,.014,.001,mx=.2) for i in range(10)]
# ===== 腕 =====
for sd,x in (('R',1),('L',-1)):
    node(f'arm{sd}_m'); AR=S((x*.006,-.095,0),(.166,.310,.180),.72,lambda q,d:q*np.array((1+.04*q[1]/.15+.026*math.sin(q[1]*66+d[2]*2),1,1+.04*q[1]/.15+.026*math.sin(q[1]*62+d[0]*2)))); body('Main',AR,14)
    PD=S((x*.022,-.012,0),(.196,.170,.214),.72); patch('White',PD,x*90-88,x*90+88,-34,64,.012,12,9,.5,edge=.07,bulge=.004); patch('Main',PD,x*90-52,x*90+52,-16,40,.026,8,6,.5,edge=.10); patch('Trim',PD,x*90-22,x*90+22,2,26,.037,4,4,.4,edge=.14); line('Dark',PD,[(x*90-76,-28),(x*90,-30),(x*90+76,-28)],.005,.012,m=16)
    belt('Dark',.082,.090,-.165,-.140,.007); belt('White',.084,.092,-.156,-.150,.0075)
    node(f'fore{sd}_m'); FA=S((0,-.090,0),(.150,.230,.160),.72,lambda q,d:q*np.array((1+.10*q[1]/.11+.030*math.sin(q[1]*76+d[2]*2),1,1+.10*q[1]/.11+.030*math.sin(q[1]*70+d[0]*2)))); body('Sub',FA,12)
    EL=S((0,-.005,.012),(.148,.120,.156),.8); patch('White',EL,132,228,-44,44,.013,7,7,.5,edge=.12); belt('White',.074,.079,-.190,-.156,.010); belt('Main',.076,.081,-.178,-.168,.0115)
    sb('Dark',(0,-.190,0),(.112,.090,.120),.8,6,mx=.2)
    if x<0: patch('Dark',S((0,-.172,0),(.166,.060,.176),.6),-126,-54,-38,38,.010,6,4,.3,edge=.12); patch('Eye',S((0,-.172,0),(.166,.060,.176),.6),-116,-64,-24,24,.0135,4,3,.3,edge=.1)
    with at(0,-.232,0,rx=-math.pi/2,s_=1.28): 
        with at(sx=x): hand()
# ===== 頭 =====
node('head_m')
def face(q,d): y=q[1]/.2; k=1-.11*max(0,-y-.1)**1.4; return np.array((q[0]*k,q[1],q[2]*(1-.05*max(0,-y))))
HD=S((0,.215,0),(.440,.410,.410),.80,face); body('Skin',HD,20)
patch('Skin',HD,-7,7,-20,-10,.012,4,4,.8,edge=.3); line('Mouth',HD,[(-14,-30),(-5,-33.5),(6,-33),(15,-28.5)],.0042,.0005,m=14); [patch('Cheek',HD,q*36-9,q*36+9,-28,-18,.0012,5,4,1.1,sink=-.001) for q in (1,-1)]
# ゴーグル：わく・レンズ・光る目・バンド
patch('Dark',HD,-66,66,-13,25,.034,18,9,.30,edge=.05); patch('White',HD,-62,62,-10.5,22.5,.039,18,9,.30,edge=.035,sink=.030); patch('Visor',HD,-58,58,-8,20,.043,20,10,.30,edge=.03,sink=.034,bulge=.006)
for q in (1,-1):       # 目：上のふちを少しななめに
    patch('Eye',HD,q*21-6.5,q*21+6.5,-3.5,15,.0482,6,7,.55,edge=.05,sink=.046,f=lambda a,b,az,el,o:(az,el-(1.8*(1-a*q) if b>0 else 0)*max(0,b),o+.004*(1-(az/60)**2)))
    patch('White',HD,q*25-1.6,q*25+1.6,9,12.5,.0545,2,2,.8,sink=.050); patch('Dark',HD,q*100-34,q*100+34,-3,17,.012,8,4,.2,edge=.1); patch('Trim',HD,q*70-3.5,q*70+3.5,-6,19,.026,2,5,.3)
patch('Dark',HD,134,226,-2,16,.012,10,4,.2,edge=.1); patch('Trim',HD,172,188,0,14,.018,3,3,.3)
# ヘルメット：殻・つば・すじ・通気口・縁
def rim(az): a=abs(((az+180)%360)-180); return 27 if a<62 else 27-(a-62)*.95 if a<96 else -5.-(a-96)*.12
V=[];F=[]; nu,nv=56,14
for off,rev in ((.030,0),(.016,1)):
    for j in range(nv+1):
        for i in range(nu): az=i*360/nu; el=rim(az)+(89.5-rim(az))*j/nv; o=off+(.004*max(0,math.cos(az*D*2))**2 if not rev else 0)-(.006 if j==0 and not rev else 0); V.append(HD(az*D,el*D,o))
for k in (0,1):
    for j in range(nv):
        for i in range(nu): o=k*(nv+1)*nu; A=o+j*nu+i;B=o+j*nu+(i+1)%nu; q=[[A,B,B+nu],[A,B+nu,A+nu]]; F+=q if k==0 else [t[::-1] for t in q]
for i in range(nu): A=i;B=(i+1)%nu;o=(nv+1)*nu; F+=[[A,A+o,B+o],[A,B+o,B]]
V=np.array(V);F=np.array(F); t=V[F]; F=F if np.einsum('ij,ij->i',np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])[:2*nu*nv],t.mean(1)[:2*nu*nv]-HD.c).sum()>0 else F[:,::-1]; put('Main',V,F,60,mx=.2)
line('White',HD,[(a,rim(a)+1.5) for a in range(-180,181,9)],.0062,.030,m=90); patch('White',HD,-9,9,34,70,.038,4,9,.2,edge=.1); patch('Trim',HD,-6,6,33,42,.045,3,3,.3)
for q in (1,-1):
    patch('White',HD,q*40-7,q*40+7,38,62,.037,4,6,.3,edge=.12); [patch('Dark',HD,q*(62+i*13)-3,q*(62+i*13)+3,30-i*4,50-i*3,.0335,2,4,.6) for i in range(3)]; patch('Main',HD,q*140-24,q*140+24,12,40,.036,7,6,.4,edge=.1); line('Dark',HD,[(q*72,16),(q*62,-20),(q*40,-46),(0,-52)],.0065,.003,m=18)
    # ヘッドホン
    c=HD(q*92*D,4*D,.020)
    lathe('Dark',[(.074,0),(.082,.004),(.084,.020),(.074,.034),(.060,.036)],q*.0,0,0,'x',26) if False else None
    with at(c[0],c[1]+.004,c[2]):
        s=q; lathe('Dark',[(.070,s*-.016),(.080,s*-.010),(.082,s*.010),(.072,s*.020),(.040,s*.021)],0,0,0,'x',28,mx=.2); lathe('White',[(.062,s*.016),(.066,s*.020),(.062,s*.034),(.046,s*.038)],0,0,0,'x',28,mx=.2); lathe('Trim',[(.044,s*.034),(.046,s*.037),(.040,s*.044),(.020,s*.046)],0,0,0,'x',24,mx=.2); lathe('Eye',[(.018,s*.045),(.014,s*.049),(.0005,s*.050)],0,0,0,'x',16,mx=.2)
        if q<0: tube('Dark',crv([(-.014,-.050,-.020),(-.010,-.098,-.070),(.040,-.112,-.150),(.105,-.106,-.186)],18),[.006]*14+[.005]*5,8,mx=.2); sb('Dark',(.118,-.104,-.190),(.040,.026,.026),.7,6,mx=.2); sphere_('Eye',(.136,-.104,-.200),.004)
line('Dark',HD,[(-92,24),(-91,50),(-90,72),(0,89.4)],.010,.034,m=20); line('Dark',HD,[(92,24),(91,50),(90,72),(0,89.4)],.010,.034,m=20)
# ===== かぶりもの =====
node('hat_0')      # モヒカンのひれ
pr=[(-.165,.392),(-.180,.450),(-.120,.520),(-.030,.552),(.080,.540),(.170,.480),(.215,.400),(.222,.330),(.190,.330),(.170,.385),(.080,.436),(-.060,.436),(-.130,.410)]; poly('Trim',pr,-.017,.017,.007,seg=2,mx=.2); poly('White',[(z*.93+.002,(y-.45)*.80+.455) for z,y in pr],-.022,.022,.005,mx=.2); [poly('Eye',[(-.085+i*.062,.462),(-.060+i*.062,.468),(-.044+i*.062,.516-abs(i-1)*.010),(-.070+i*.062,.508-abs(i-1)*.010)],-.0238,.0238,.0015,mx=.2) for i in range(4)]
node('hat_1')      # ねこ耳のヘッドバンド
for q in (1,-1):
    with at(q*.118,.408,-.006,rz=-q*.34):
        V=[];n=10
        fr_('Main',[(-.066,-.02),(.066,-.02),(.050,.060),(.016,.128),(0,.138),(-.016,.128),(-.050,.060)],-.026,.026,.012,seg=3); fr_('Trim',[(-.040,.004),(.040,.004),(.030,.052),(.008,.096),(0,.100),(-.008,.096),(-.030,.052)],-.031,-.012,.005,seg=2); fr_('Eye',[(-.022,.016),(.022,.016),(.014,.044),(0,.070),(-.014,.044)],-.0335,-.020,.002)
line('White',HD,[(-86,40),(-84,64),(0,86),(84,64),(86,40)],.013,.040,m=24)
node('hat_2')      # 角
for q in (1,-1):
    P=crv([(q*.130,.372,-.060),(q*.200,.430,-.070),(q*.248,.500,-.066),(q*.240,.580,-.040),(q*.205,.630,-.010)],22); tube('White',P,[.040*(1-i/22)**.8+.003 for i in range(23)],14,mx=.2); [tube('Trim',[P[i]-(P[i+1]-P[i])*.2,P[i]+(P[i+1]-P[i])*.2],.040*(1-i/22)**.8+.0065,14,mx=.2) for i in (2,6,10)]; sphere_('Dark',P[0],.050,8,(1,.7,1))
node('hat_3')      # つばを後ろにしたキャップ
CP=S((0,.222,.004),(.470,.452,.452),.82); 
V=[];F=[]; nu,nv=40,8
for j in range(nv+1):
    for i in range(nu): az=i*360/nu; e0=30+4*math.cos(az*D); V.append(CP(az*D,(e0+(89.5-e0)*j/nv)*D,.006+(.003 if abs((az+30)%60-30)>4 else 0)))
for j in range(nv):
    for i in range(nu): A=j*nu+i;B=j*nu+(i+1)%nu; F+=[[A,B,B+nu],[A,B+nu,A+nu]]
V=np.array(V);F=np.array(F); t=V[F]; F=F if np.einsum('ij,ij->i',np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),t.mean(1)-CP.c).sum()>0 else F[:,::-1]; put('Sub',V,F,60,mx=.2)
line('Dark',CP,[(a,31+4*math.cos(a*D)) for a in range(-180,181,15)],.009,.006,m=48); sphere_('Trim',(0,.458,.004),.016,6,(1,.6,1)); patch('White',CP,-24,24,38,62,.012,8,6,.4,edge=.1); e=CP(0,49*D,.018)
with at(e[0],e[1],e[2],rx=-.70): koma('Trim',.050,.058,.008,.002)
V=[];F=[]; n=16        # つば
for lay,dy in ((0,.006),(1,-.006)):
    for j in range(6):
        for i in range(n+1): a=(-.95+1.9*i/n); r=j/5; p=CP(math.pi+a*.95,28*D,-.004); q=np.array((math.sin(a)*.235,0,math.cos(a)*.0+.300+.055*math.cos(a*1.4))); q=np.array((q[0],p[1]-.030-.02*math.cos(a)+.012*abs(a),q[2])); V.append(p*(1-r)+q*r+np.array((0,dy*(1-.5*r)+.020*math.sin(r*math.pi)*(1-a*a*.6),0)))
m=n+1
for l in (0,1):
    for j in range(5):
        for i in range(n): A=l*6*m+j*m+i; q=[[A,A+1,A+m+1],[A,A+m+1,A+m]]; F+=q if l else [t[::-1] for t in q]
for i in range(n): A=5*m+i;B=11*m+i; F+=[[A,B,B+1],[A,B+1,A+1]]
V=np.array(V);F=np.array(F); put('Trim',V,F,60,mx=.2,col=(1,1,1))
MATS['Trim']['ds']=True
tr=T
if 'arm' in sys.argv:
    G.clear(); tr=[('fparm',None,(0,0,0)),('fparm_m','fparm',(0,0,0))]; node('fparm_m')
    SL=lambda z,a,am:.0535*(1+.42*max(0,(z+.30)/.45))*(1+am*math.sin(z*92+1.8*math.sin(a*2+z*9))+am*.5*math.sin(z*150+a*3))
    V=[];F=[];nz,n=40,26
    for j in range(nz+1):
        z=.15-.46*j/nz
        for i in range(n): a=2*math.pi*i/n; r=SL(z,a,.030); V.append((r*math.cos(a)*1.02,r*math.sin(a),z))
    for j in range(nz):
        for i in range(n): A=j*n+i;B=j*n+(i+1)%n; F+=[[A,B,B+n],[A,B+n,A+n]]
    V=np.array(V);F=np.array(F)[:,::-1]; put('Main',V,F,70,mx=.2); tube('White',[(SL(z,1.5708,.03)*0,SL(z,1.5708,.03)+.0004,z) for z in np.linspace(.14,-.29,24)],.0035,6,mx=.2); tube('White',[(.011,SL(z,1.4,.03)*.99,z) for z in np.linspace(.14,-.29,24)],.0022,6,mx=.2)
    lathe('White',[(.052,-.268),(.0600,-.272),(.0615,-.280),(.0610,-.318),(.0590,-.326),(.050,-.330)],0,0,0,'z',30,cap=False); lathe('Main',[(.0616,-.290),(.0635,-.292),(.0635,-.306),(.0614,-.308)],0,0,0,'z',30,cap=False); lathe('Dark',[(.046,-.322),(.0500,-.330),(.0470,-.350),(.0440,-.372)],0,0,0,'z',26,cap=False); [lathe('Rubber',[(.0475,z),(.0500,z-.002),(.0500,z-.008),(.0470,z-.010)],0,0,0,'z',26,cap=False) for z in (-.336,-.350)]
    with at(0,.062,-.299): sb('Dark',(0,.004,0),(.050,.016,.044),.4,7,mx=.2); sb('Trim',(0,.0085,0),(.044,.012,.037),.4,7,mx=.2); sb('Visor',(0,.0125,0),(.037,.008,.030),.35,6,mx=.2); [bx('Eye',(-.012+i*.0065),.0168,0,.0032,.0012,.016-.004*(i%2),.0002) for i in range(4)]; lathe('Steel',[(.0035,.024),(.0045,.026),(.0035,.031)],0,.006,0,'x',10)
    with at(0,0,-.395): hand()
export('/home/claude/gear/%s_raw.glb'%('fparm' if 'arm' in sys.argv else 'fighter'),tr,MATS,L=.2,wear=.10,aopow=.85)
