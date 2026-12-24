"""ビルの台（オリジナル）：ブラックジャック・ポーカー・ルーレット・ビリヤード・オセロ・碁盤・麻雀・チェス卓・クレーン・ダーツ
羅紗や盤の面はもとの部品をそのまま載せかえる（YGProps の KEEP）。前は −z"""
from gkit import *
GO=(.86,.58,.22)
MATS={k:dict(c=c,m=m,r=r,uv=1,s=s) for k,(c,m,r,s) in dict(mahogany=((.115,.021,.010),0,.26,.6),walnut=((.105,.036,.012),0,.32,.6),rail_leather=((.018,.012,.011),0,.42,.3),rail_red=((.16,.012,.016),0,.42,.3),furn_brass=(GO,1,.24,.2),furn_chrome=((.86,.87,.90),1,.12,.2),furn_dark=((.018,.018,.022),0,.38,.2),black_glass=((.004,.004,.005),0,.06,.2),ivory=((.86,.80,.66),0,.3,.2),felt_blue=((.012,.10,.20),0,.95,.2),furn_book=((1,1,1),0,.3,.2),cr_body=((.90,.90,.93),0,.22,.4),cr_acc=((.80,.03,.16),0,.24,.4),glass_clear=((.75,.90,1,.12),0,.04,.4),cr_floor=((.80,.74,.88),0,.6,.2),oak=((.55,.30,.10),0,.42,.5),pocket_net=((.05,.035,.02),0,.8,.05)).items()}
for n,e,c in (('cr_led',(1,.25,.62),(1,.3,.65)),('cr_led2',(.25,.85,1),(.3,.85,1)),('tb_lamp',(1,.80,.5),(1,.85,.6)),('tb_red',(1,.04,.04),(1,.05,.05)),('tb_green',(.1,1,.3),(.1,1,.3))): MATS[n]=dict(c=c,m=0,r=.3,e=e,uv=1,s=.2)
# ---- もとの羅紗のふちの形を読む
def outline(root,mesh):
    b=open('/home/claude/syugiclub-shogi-dojo/public/assets/props3.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); B=b[28+n:]; nd=next(o for o in g['nodes'] if o['name']==mesh); p=g['meshes'][nd['mesh']]['primitives'][0]; a=g['accessors'][p['attributes']['POSITION']]; v=g['bufferViews'][a['bufferView']]; P=np.frombuffer(B,np.float32,a['count']*3,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
    Q=np.unique(np.round(P[:,[0,2]],3),axis=0); 
    from functools import cmp_to_key
    def half(S):
        h=[]
        for q in S:
            while len(h)>1 and ((h[-1]-h[-2])[0]*(q-h[-2])[1]-(h[-1]-h[-2])[1]*(q-h[-2])[0])<=1e-9: h.pop()
            h.append(q)
        return h
    S=Q[np.lexsort((Q[:,1],Q[:,0]))]; a=half(S); c=half(S[::-1]); return np.array(a[:-1]+c[:-1])
def resamp(P,n,closed=True):
    P=np.array(P,float); R=np.vstack([P,P[:1]]) if closed else P; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(R,axis=0),axis=1))]; t=np.linspace(0,d[-1],n+(0 if not closed else 1)); t=t[:-1] if closed else t; return np.stack([np.interp(t,d,R[:,i]) for i in (0,1)],1)
def off(P,k):
    """ふちを k だけ外へ"""
    a=np.roll(P,1,0); b=np.roll(P,-1,0); t=b-a; t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; n=np.stack([t[:,1],-t[:,0]],1); c=P.mean(0); n*=np.sign(np.einsum('ij,ij->',n,P-c)); return P+n*k
def sweep(mat,P,prof,closed=True,ang=50,**k):
    """prof=[(外へのずれ, 高さ)..] をふちに沿って回す"""
    m=len(prof); V=[]; rs=[off(P,o) if closed else P+_nrm(P)*o for o,_ in prof]; n=len(P)
    for (o,y),R in zip(prof,rs): V+=[(p[0],y,p[1]) for p in R]
    F=[]
    for j in range(m-1):
        for i in range(n if closed else n-1): a,b=j*n+i,j*n+(i+1)%n; F+=[[a,b,b+n],[a,b+n,a+n]]
    V=np.array(V); F=np.array(F); t=V[F]; nn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); c=np.array([P[:,0].mean(),np.mean([y for _,y in prof]),P[:,1].mean()]); mo=np.mean([o for o,_ in prof]); s=(np.einsum('ij,ij->i',nn,t.mean(1)-c)).sum(); put(mat,V,F if s>0 else F[:,::-1],ang,**k)
def _nrm(P):
    t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); n=np.stack([t[:,1],-t[:,0]],1); return n*np.sign(np.einsum('ij,ij->',n,P-P.mean(0)))
def pad(P,r,y,o,mat='rail_leather',closed=True,sx=1.0,n=12):
    V=[(o+math.cos(a)*r*sx,y+math.sin(a)*r) for a in np.linspace(0,-2*math.pi,n+1)]; sweep(mat,P,V,closed)
def turned(mat,x,z,h,r,n=20,foot=True):
    lathe(mat,[(r*.55,0),(r*.62,h*.02),(r*.62,h*.05),(r*.42,h*.08),(r*.40,h*.12),(r*.70,h*.20),(r*.98,h*.36),(r*1.0,h*.46),(r*.80,h*.60),(r*.46,h*.68),(r*.44,h*.71),(r*.72,h*.74),(r*.74,h*.77),(r*.52,h*.80),(r*.52,h*.83),(r*.86,h*.87),(r*.88,h)],x,0,z,'y',n); [ring('furn_brass',r*q,r*.3,h*a,h*b,x,0,z,'y',n) for q,a,b in ((.65,.018,.052),(.77,.742,.768))]
    [tube(mat,[(x+math.cos(a)*r*f,h*y,z+math.sin(a)*r*f) for f,y in ((.80,.26),(1.0,.36),(1.02,.46),(.84,.58))],r*.075,5) for a in np.linspace(0,2*math.pi,10,endpoint=False)]
def cup(x,z,y,r=.040):
    ring('furn_brass',r,r*.80,y-.002,y+.004,x,0,z,'y',22); lathe('furn_dark',[(r*.80,y+.002),(r*.74,y-.004),(.001,y-.004)],x,0,z,'y',18,cap=False)
def apron(P,y0,y1,o,n,mat='mahogany'):
    """腰の板：丸みのある段と、金の線、等間隔の飾り板"""
    h=y1-y0; sweep(mat,P,[(o-.10,y0),(o-.03,y0),(o-.024,y0+.012),(o-.024,y0+.022),(o-.012,y0+.030),(o-.010,y1-.030),(o,y1-.022),(o,y1-.010),(o-.006,y1)]); sweep('furn_brass',P,[(o-.0095,y0+.036),(o-.006,y0+.038),(o-.006,y0+.042),(o-.0095,y0+.044)]); sweep('furn_brass',P,[(o-.0095,y1-.044),(o-.006,y1-.042),(o-.006,y1-.038),(o-.0095,y1-.036)])
    Q=resamp(off(P,o-.010),n); d=np.roll(Q,-1,0)-np.roll(Q,1,0)
    for q,t in zip(Q,d):
        with at(q[0],(y0+y1)/2,q[1],ry=math.atan2(-t[1],t[0])):
            for s in (1,): lathe('furn_brass',[(.013,-.006),(.013,.004),(.008,.007),(.002,.008)],0,0,0,'z',12) if _side(P,q,t)>0 else lathe('furn_brass',[(.002,-.008),(.008,-.007),(.013,-.004),(.013,.006)],0,0,0,'z',12)
def _side(P,q,t): return np.sign(-t[1]*(q[0]-P[:,0].mean())+t[0]*(q[1]-P[:,1].mean()))
def ped(x,z,h,mat='mahogany',k=1.):
    """彫りのある柱脚と 4 本の猫あし"""
    lathe(mat,[(.17*k,.10),(.19*k,.115),(.19*k,.14),(.13*k,.17),(.10*k,.20),(.12*k,.26),(.155*k,.33),(.15*k,.39),(.10*k,.45),(.085*k,.48),(.12*k,.50),(.20*k,h-.03),(.21*k,h)],x,0,z,'y',28); [ring('furn_brass',r*k,.05,a,b,x,0,z,'y',28) for r,a,b in ((.197,.121,.135),(.095,.468,.482))]
    [tube(mat,[(x+math.cos(a)*r*k,y,z+math.sin(a)*r*k) for r,y in ((.115,.25),(.152,.32),(.152,.385),(.112,.44))],.011*k,5) for a in np.linspace(0,2*math.pi,14,endpoint=False)]
    for a in (.785,2.356,3.927,5.498):
        q=crv([(.10,.15),(.20,.155),(.28,.10),(.345,.045),(.39,.028)],10); tube(mat,[(x+math.cos(a)*r*k,y,z+math.sin(a)*r*k) for r,y in q],[.040-.0016*i for i in range(11)],10); lathe('furn_brass',[(.030,0),(.034,.008),(.030,.028),(.016,.046)],x+math.cos(a)*.385*k,0,z+math.sin(a)*.385*k,'y',14)
# ==== ブラックジャック
node('bj_table'); P=resamp(outline('bj_table','bj_felt'),120); back=P[:,1]>.33
apron(P,.60,.742,.018,26); ped(-.52,-.22,.60); ped(.52,-.22,.60); arc=[p for p in P]; i0=next(i for i in range(120) if back[i-1] and not back[i]); C=np.array([P[(i0+j)%120] for j in range(120) if not back[(i0+j)%120]]); C=resamp(C,64,False)
pad(C,.046,.782,.010,closed=False,sx=1.15); n_=_nrm(C); sweep('furn_brass',C,[(-.044,.760),(-.047,.763),(-.047,.768),(-.044,.771)],False)
for s in (0,-1): lathe('furn_brass',[(.050,-.006),(.052,.0),(.050,.006)],*[(C+n_*.010)[s][0],.782,(C+n_*.010)[s][1]],'z',18)
for j in range(6): q=(C-n_*.098)[int(5+j*10.6)]; cup(q[0],q[1],.761,.034) if j in (0,5) else None
bx('mahogany',0,.795,.405,2.50,.10,.10,.008); bx('furn_brass',0,.847,.405,2.42,.004,.012,.001)
bx('furn_dark',0,.770,.27,.64,.026,.19,.004); R=random.Random(1)
for i in range(8):
    x=-.27+i*.0772; c=((.75,.74,.70),(.55,.02,.03),(.02,.16,.42),(.03,.30,.10),(.03,.03,.04),(.34,.06,.42),(.70,.32,.03),(.72,.10,.30))[i]; bx('furn_dark',x,.785,.27,.060,.010,.165,.002)
    for k in range(24-R.randrange(9)): cyl('furn_book',.0195,.193+k*.0062,.1985+k*.0062,x,.800,0,'z',12,bev=.0006,col=c if k%6 else (.8,.8,.78))
bx('furn_dark',.55,.792,.14,.15,.062,.27,.008); poly('black_glass',[(-.02,.765),(.10,.765),(.10,.80),(-.02,.775)],.49,.61,.002); bx('furn_book',.55,.800,.05,.066,.040,.09,.002,col=(.85,.84,.80)); bx('furn_dark',-.55,.80,.20,.11,.075,.13,.006); bx('black_glass',-.55,.838,.20,.075,.002,.09,.0005)
# ==== ポーカー
node('poker_table'); P=resamp(outline('poker_table','pk_felt'),120); apron(P,.60,.742,.030,30); ped(-.62,0,.60); ped(.62,0,.60); pad(P,.055,.790,.012,sx=1.18); sweep('furn_brass',P,[(-.052,.760),(-.056,.763),(-.056,.768),(-.052,.771)]); Q=resamp(off(P,-.095),10)
for q in Q: cup(q[0],q[1],.761,.036)
# ==== ルーレット
node('roulette_table'); P=resamp([(p[0],p[1]) for p in rr(0,0,2.62,1.22,.10,8)],120); apron(P,.60,.742,.022,30); [turned('mahogany',x,z,.60,.085) for x in (-1.12,0,1.12) for z in (-.47,.47)]; bx('mahogany',0,.13,.0,2.0,.03,.05,.004); pad(P,.040,.776,.004,sx=1.1); sweep('furn_brass',P,[(-.040,.760),(-.043,.763),(-.043,.768),(-.040,.771)])
with at(-.85,0,0): lathe('mahogany',[(.487,.742),(.492,.75),(.492,.80),(.500,.815),(.500,.855),(.488,.868),(.468,.868),(.458,.855),(.452,.83),(.40,.795),(.385,.785),(.001,.785)],0,0,0,'y',64,cap=False); [ring('furn_brass',.503,.48,a,b,0,0,0,'y',64) for a,b in ((.820,.826),(.846,.852))]; [bx('furn_brass',0,0,0,.001,.001,.001,.0002) for _ in ()]
for i in range(8):
    with at(-.85,.822,0,ry=i*math.pi/4): bx('furn_brass',0,0,.427,.030 if i%2 else .008,.005,.008 if i%2 else .030,.002)
# ==== ビリヤード
node('pool_table'); W,D=1.12,.56
P=resamp([(p[0],p[1]) for p in rr(0,0,2.58,1.47,.09,10)],140); sweep('mahogany',P,[(-.30,.50),(-.10,.50),(-.092,.512),(-.092,.53),(-.075,.545),(-.060,.60),(-.045,.70),(-.030,.725),(-.030,.735),(-.008,.748),(0,.760),(0,.808),(-.008,.822),(-.016,.826)]); [sweep('furn_brass',P,[(o,y),(o+.004,y+.002),(o+.004,y+.006),(o,y+.008)]) for o,y in ((-.092,.517),(-.0005,.781))]
[turned('mahogany',x,z,.52,.105,24) for x in (-1.04,1.04) for z in (-.50,.50)]
R_=.070; PK=[(-W,-D),(0,-D-.02),(W,-D),(-W,D),(0,D+.02),(W,D)]
def top(x0,x1,z0,z1): bx('mahogany',(x0+x1)/2,.8135,(z0+z1)/2,x1-x0,.025,z1-z0,.003)
for s in (-1,1):
    for a,b in ((-1.05,-.075),(.075,1.05)): z=s*.668; bx('mahogany',(a+b)/2,.812,z,b-a,.026,.110,.004); bx('furn_brass',(a+b)/2,.8255,s*.717,b-a-.02,.0012,.003,.0003); poly('felt_blue',[(s*.614,.770),(s*.614,.812),(s*.606,.813),(s*.566,.806),(s*.562,.800),(s*.572,.790),(s*.574,.770)],a+.004,b-.004,.002,ang=60)
    x=s*1.230; bx('mahogany',x,.812,0,.110,.026,.98,.004); bx('furn_brass',s*1.279,.8255,0,.003,.0012,.96,.0003)
    with at(ry=math.pi/2): poly('felt_blue',[(s*1.176,.770),(s*1.176,.812),(s*1.168,.813),(s*1.128,.806),(s*1.124,.800),(s*1.134,.790),(s*1.136,.770)],-.486,.486,.002,ang=60)
for (x,z) in PK:
    sx,sz=np.sign(x),np.sign(z); e=.02 if x else 0; X,Z=x+sx*.03,z+sz*(.03 if x else .012); ring('rail_leather',.084,.060,.800,.826,X,0,Z,'y',26); lathe('furn_dark',[(.062,.822),(.060,.70),(.045,.62),(.001,.615)],X,0,Z,'y',20,cap=False); lathe('furn_dark',[(.001,.612),(.047,.617),(.064,.70),(.066,.80)],X,0,Z,'y',20,cap=False)
    w=rr(X+sx*.045,Z+sz*.045,.13,.13,.05,5) if x else rr(X,Z+sz*.055,.20,.06,.02,3); Y=.8262; xz('furn_brass',w,.800,.8285,.002) if not x else None
    if x: [tube('furn_brass',[(X+math.cos(a)*.088,.823,Z+math.sin(a)*.088) for a in np.linspace(math.atan2(sz,sx)-1.5,math.atan2(sz,sx)+1.5,16)],.0085,7)]; lathe('furn_brass',[(.020,.822),(.018,.829),(.004,.831)],X+sx*.105/1.414*1.0,0,Z+sz*.105/1.414,'y',14)
    cc=[(X+math.cos(a)*.066,Z+math.sin(a)*.066) for a in np.linspace(0,2*math.pi,12,endpoint=False)]
bx('furn_dark',0,.742,0,2.46,.016,1.34,.002)
for sx in (-1,1):
    for sz in (-1,1):
        pt=[(1.05,.723),(1.215,.723),(1.255,.710),(1.277,.682),(1.285,.645),(1.285,.49),(1.175,.49)]+[(1.15+.074*math.cos(math.radians(a)),.59+.074*math.sin(math.radians(a))) for a in np.linspace(-70,160,16)]+[(1.05,.613)]
        with at(rz=math.pi/2): poly('mahogany',[(sz*z,-sx*x) for x,z in pt],.797,.8245,.003)
def dia(x,z):
    lathe('ivory',[(.0105,.8255),(.0095,.8268),(.001,.8272)],x,0,z,'y',4,ang=20)
for s in (-1,1): [dia(x,s*.672) for x in (-.84,-.56,-.28,.28,.56,.84)]; [dia(s*1.232,z) for z in (-.28,0,.28)]
bx('furn_brass',0,.60,-.678,.16,.045,.004,.001); [bx('furn_dark',0,.608-i*.014,-.6812,.11-.03*i,.005,.001,.0002) for i in range(2)]
# ==== オセロ卓
node('othello_set'); poly('walnut',[(-.45,.70),(-.455,.71),(-.455,.722),(-.44,.732),(.44,.732),(.455,.722),(.455,.71),(.45,.70)],-.45,.45,.004); P=resamp(rr(0,0,.82,.82,.02,3),80); sweep('walnut',P,[(-.06,.62),(-.004,.62),(0,.626),(0,.634),(-.010,.642),(-.010,.690),(.006,.700)]); sweep('furn_brass',P,[(-.010,.650),(-.006,.652),(-.006,.655),(-.010,.657)])
for x in (-.375,.375):
    for z in (-.375,.375): turned('walnut',x,z,.66,.042,16)
[tube('walnut',[(a*-.36,.14,b*-.36),(0,.15,0),(a*.36,.14,b*.36)],.013,8) for a,b in ((1,1),(1,-1))]; lathe('walnut',[(.03,.12),(.05,.14),(.05,.16),(.03,.18),(.012,.21),(.004,.225)],0,0,0,'y',16)
P=resamp(rr(0,0,.60,.60,.014,4),60); sweep('furn_dark',P,[(0,.731),(0,.750),(-.004,.7565),(-.010,.7588),(-.024,.7588),(-.028,.7575),(-.032,.754)]); sweep('furn_brass',P,[(-.0265,.7580),(-.0275,.7592),(-.0305,.7592),(-.0315,.7560)])
for s in (-1,1):
    bx('furn_dark',0,.744,s*.375,.42,.020,.075,.004); 
    for i in range(20): x=-.18+i*.019; cyl('furn_book',.0165,x,x+.0080,0,.752,s*.375,'x',12,bev=.001,col=(.02,.02,.022)); cyl('furn_book',.0165,x+.0080,x+.0155,0,.752,s*.375,'x',12,bev=.001,col=(.88,.87,.84))
# ==== 碁盤（四隅の足は くちなし形）と碁笥
node('goban')
for x in (-.145,.145):
    for z in (-.155,.155):
        lathe('oak',[(.030,0),(.034,.004),(.030,.02),(.034,.045),(.056,.085),(.064,.115),(.058,.15),(.040,.175),(.036,.185),(.050,.195),(.052,.203)],x,0,z,'y',24); [tube('oak',[(x+math.cos(a)*r,y,z+math.sin(a)*r) for r,y in ((.036,.05),(.057,.085),(.065,.115),(.058,.15),(.041,.174))],.0085,6) for a in np.linspace(0,2*math.pi,8,endpoint=False)]
for x,c in ((.30,(.03,.03,.035)),(-.30,(.88,.86,.80))):
    lathe('mahogany',[(.040,0),(.046,.004),(.062,.03),(.066,.055),(.060,.080),(.050,.090),(.044,.088),(.052,.07),(.050,.060),(.001,.060)],x,0,.10,'y',28,cap=False); R=random.Random(5)
    for i in range(16): a=R.random()*6.3; r=.036*math.sqrt(R.random()); lathe('furn_book',[(.001,-.0036),(.008,-.002),(.0108,0),(.008,.002),(.001,.0036)],x+r*math.cos(a),.064+R.random()*.016,.10+r*math.sin(a),'y',10,cap=False,col=c)
    lathe('mahogany',[(.050,0),(.054,.006),(.050,.012),(.020,.020),(.001,.022)],x,0,-.06,'y',26)
# ==== 全自動の麻雀卓
node('mahjong_table'); xz('furn_dark',rr(0,0,.62,.62,.06,5),0,.05,.006); xz('furn_dark',rr(0,0,.30,.30,.05,5),.05,.50,.004); xz('furn_dark',rr(0,0,.78,.78,.10,6),.50,.70,.010); P=resamp(rr(0,0,.96,.96,.05,5),80); sweep('mahogany',P,[(-.10,.690),(-.012,.690),(0,.700),(0,.752),(-.006,.764),(-.018,.770),(-.068,.770),(-.076,.766),(-.080,.756)]); sweep('furn_brass',P,[(-.0005,.712),(.003,.714),(.003,.718),(-.0005,.720)])
xz('furn_dark',rr(0,0,.15,.15,.016,3),.758,.774,.003); xz('black_glass',rr(0,0,.075,.075,.008,3),.774,.7752,.0005); 
for k in range(4):
    with at(ry=k*math.pi/2):
        bx('black_glass',0,.7752,-.056,.060,.002,.020,.0005); [bx('tb_red',-.018+i*.012,.7764,-.056,.006,.0006,.011,.0002) for i in range(4)]; cyl('tb_green',.0065,.774,.778,.052,0,-.052,'y',12); bx('furn_dark',0,.766,-.442,.30,.012,.055,.003); [bx('ivory',-.105+i*.030,.7735,-.442,.026,.003,.0045,.0008) for i in range(8)]; [bx('furn_dark',0,.60,-.393-.001*j,.30-.05*j,.10-.02*j,.006,.002) for j in range(2)]; bx('furn_brass',0,.665,-.394,.06,.008,.012,.002)
# ==== チェス卓（市松の象嵌は上の面：もとの部品）
node('chess_table'); P=resamp(rr(0,0,.90,.90,.05,5),80); sweep('walnut',P,[(-.10,.66),(-.045,.66),(-.040,.668),(-.040,.700),(-.030,.712),(-.008,.722),(0,.732),(0,.746),(-.008,.756),(-.020,.7595)]); sweep('furn_brass',P,[(-.0005,.736),(.003,.7375),(.003,.741),(-.0005,.7425)]); xz('walnut',rr(0,0,.862,.862,.04,5),.70,.7595,.001); ped(0,0,.66,'walnut',.92)
for s in (-1,1): bx('walnut',s*.405,.686,0,.012,.05,.30,.004); lathe('furn_brass',[(.012,.411),(.009,.420),(.013,.430),(.006,.437)],0,.686,0,'x',12) if s>0 else lathe('furn_brass',[(.006,-.437),(.013,-.430),(.009,-.420),(.012,-.411)],0,.686,0,'x',12)
# ==== クレーンゲーム
node('crane_machine')
xz('furn_dark',rr(0,0,.96,.96,.05,4),0,.07,.004); xz('cr_body',rr(0,0,1.0,1.0,.06,5),.07,.80,.010); xz('cr_acc',rr(0,0,1.014,1.014,.065,5),.30,.345,.005); xz('cr_acc',rr(0,0,1.014,1.014,.065,5),.355,.365,.002); xz('furn_chrome',rr(0,0,1.012,1.012,.06,5),.786,.800,.003); xz('cr_acc',rr(0,0,1.02,1.02,.07,5),.80,.895,.012); xz('cr_floor',rr(0,0,.94,.94,.03,3),.89,.915,.002)
for x in (-.468,.468):
    for z in (-.468,.468): xz('furn_chrome',rr(x,z,.054,.054,.018,4),.89,2.02,.002); sx,sz=np.sign(x),np.sign(z); bx('cr_led',x+sx*.0275,1.455,z,.003,1.02,.016,.0008); bx('cr_led',x,1.455,z+sz*.0275,.016,1.02,.003,.0008)
for s in (-1,1): bx('glass_clear',0,1.455,s*.470,.88,1.07,.006,.001); bx('glass_clear',s*.470,1.455,0,.006,1.07,.88,.001); [bx('furn_chrome',0,y,s*.470,.89,.022,.018,.003) or bx('furn_chrome',s*.470,y,0,.018,.022,.89,.003) for y in (.922,1.992)]
xz('cr_acc',rr(0,0,1.04,1.04,.075,5),2.0,2.30,.016); [xz('cr_led2',rr(0,0,1.046,1.046,.078,5),y,y+.010,.002) for y in (2.018,2.274)]; bx('furn_dark',0,2.15,-.520,.94,.262,.006,.002)
for i in range(13):
    for y in (2.032,2.268): x=-.45+i*.075; lathe('tb_lamp',[(.001,-.533),(.007,-.530),(.009,-.523)],x,y,0,'z',8,cap=False)
[bx('furn_chrome',0,1.955,z,.88,.018,.014,.002) for z in (-.405,.405)]; bx('furn_chrome',.0,1.972,-.0,.020,.018,.82,.002)
# 操作台・ボタン・投入口・出口
poly('cr_body',[(-.49,.80),(-.665,.80),(-.690,.825),(-.690,.870),(-.672,.900),(-.50,.955),(-.49,.955)],-.49,.49,.008); poly('cr_acc',[(-.690,.828),(-.697,.832),(-.697,.866),(-.690,.870)],-.46,.46,.002); nt=(-.672+.50,.900-.955)
def onp(x,t): return (x,.900+.055*t,-.672+.172*t)
with at(*onp(0,.5),rx=.3095): bx('black_glass',0,.001,0,.88,.006,.150,.002)
for x,c in ((-.16,'cr_led2'),(.02,'cr_led')):
    with at(*onp(x,.5),rx=-.3095): lathe('furn_chrome',[(.046,0),(.048,.006),(.040,.014),(.036,.014)],0,0,0,'y',26,cap=False); lathe(c,[(.036,.004),(.036,.018),(.030,.024),(.001,.026)],0,0,0,'y',24)
with at(*onp(-.34,.5)): lathe('furn_chrome',[(.034,-.002),(.034,.006),(.012,.012),(.008,.030),(.008,.075)],0,0,0,'y',18); lathe('cr_acc',[(.008,.072),(.024,.082),(.027,.098),(.020,.114),(.001,.121)],0,0,0,'y',20)
with at(*onp(.30,.5),rx=.3095): bx('furn_dark',0,.006,0,.20,.004,.10,.002); bx('tb_red',0,.0085,.0,.13,.001,.040,.0004)
bx('furn_dark',.30,.44,-.503,.36,.36,.012,.006); bx('furn_chrome',.30,.44,-.507,.32,.32,.012,.008); bx('black_glass',.30,.435,-.512,.28,.26,.010,.004); poly('cr_led2',[(-.519,.576),(-.515,.576),(-.515,.584),(-.519,.584)],.18,.42,.0008)
bx('furn_dark',-.30,.55,-.503,.20,.30,.012,.005); [bx('furn_chrome',-.30,.62-i*.11,-.510,.05,.06,.010,.003) or bx('furn_dark',-.30,.62-i*.11,-.516,.005,.030,.002,.0005) for i in range(2)]; bx('tb_lamp',-.30,.672,-.510,.12,.018,.002,.0005); cyl('furn_chrome',.012,-.514,-.502,-.30,.17,0,'z',14); bx('furn_dark',-.30,.17,-.503,.26,.14,.008,.004)
# 景品の落ち口のかこい（x .15〜.45, z -.45〜-.15）
bx('furn_dark',.30,.917,-.30,.30,.004,.30,.001); [bx('glass_clear',.148,.985,-.30,.006,.13,.31,.001),bx('glass_clear',.30,.985,-.147,.31,.13,.006,.001)]; [bx('furn_chrome',.148,1.052,-.30,.010,.006,.315,.002),bx('furn_chrome',.30,1.052,-.147,.315,.006,.010,.002)]
# ==== ダーツの機械
node('dart_machine')
poly('furn_dark',[(.40,0),(-.06,0),(-.06,.55),(.0,.62),(.0,2.20),(.40,2.20)],-.40,.40,.012); bx('furn_dark',0,.03,.16,.90,.06,.56,.010)
for s in (-1,1): bx('cr_led',s*.412,1.12,-.012,.012,1.98,.014,.003); bx('cr_led2',s*.418,1.12,.10,.005,1.98,.008,.002); poly('cr_acc',[(-.012,.16),(-.012,2.12),(.09,2.12),(.055,1.2),(.09,.16)],s*.402-.004,s*.402+.004,.002)
ring('furn_dark',.395,.312,-.075,.005,0,1.5,0,'z',56); ring('furn_chrome',.330,.310,-.084,-.050,0,1.5,0,'z',56); ring('cr_led2',.3985,.388,-.050,-.044,0,1.5,0,'z',56)
bx('furn_dark',0,2.08,-.010,.80,.24,.03,.008); bx('cr_led',0,1.955,-.026,.80,.008,.006,.002); bx('furn_dark',0,.82,-.02,.60,.34,.05,.008); bx('black_glass',0,.82,-.046,.54,.29,.004,.001)
poly('furn_dark',[(-.055,.52),(-.20,.54),(-.215,.575),(-.055,.615)],-.36,.36,.006); [lathe('furn_chrome',[(.026,0),(.026,.004),(.020,.008)],x,.588,-.13,'y',16) or lathe(c,[(.020,0),(.020,.010),(.014,.013),(.001,.014)],x,.590,-.13,'y',16) for x,c in ((-.24,'tb_red'),(-.17,'tb_green'),(.17,'tb_lamp'),(.24,'cr_led2'))]
bx('furn_dark',0,.32,-.064,.34,.26,.010,.004); [bx('furn_chrome',x,.36,-.071,.045,.09,.008,.003) for x in (-.07,.07)]; bx('furn_dark',0,.24,-.072,.12,.05,.006,.002); [cyl('furn_chrome',.020,.62+i*0,.66,-.36+.72*i,0,-.10,'y',12) for i in (0,1)]
names=['bj_table','poker_table','roulette_table','pool_table','othello_set','goban','mahjong_table','chess_table','crane_machine','dart_machine']
if __name__=='__main__': export('/home/claude/gear/tabl_raw.glb',[(n,None,(0,0,0)) for n in names],MATS,L=.4,wear=.10)
