"""競走馬と騎手（オリジナル）：骨格の寸法 → 筋肉 → 1 枚の皮（骨で曲がる）→ 馬具・毛・騎手
節の名前は前と同じ（kb_leg_* / kb_knee_* / kb_fet_* / kb_neck / kb_tail / kb_jockey）。世界の寸法 m、き甲 1.66m"""
import os,sys; LO=bool(os.environ.get('LO')); 
if LO: os.environ['LITE']='1'
from gkit import *; import gkit
import sdf; from sdf import *; from sdf import loft as sloft, line as ln
ROOT='kb_horse_lo' if LO else 'kb_horse'
U=np.array([.629,-.777]); NN=np.array([.777,.629]); PO=np.array([1.115,2.165])
def hd(x,s,t): f,y=PO+U*s+NN*t; return (x,f,y)          # 頭の座標：s 後頭部から鼻へ、t 顔の表へ
HR=[[1,0,0],[0,U[0],U[1]],[0,NN[0],NN[1]]]               # 頭に沿った楕円
# ================= 胴 =================
TR=[sloft([(-.975,1.36,1.22,.04),(-.93,1.445,1.12,.125),(-.85,1.520,1.06,.190),(-.72,1.590,1.04,.228),(-.55,1.620,1.045,.244),(-.40,1.600,1.045,.240),(-.22,1.556,1.005,.254),(-.02,1.535,.955,.272),(.16,1.545,.918,.272),(.32,1.600,.900,.246),(.45,1.655,.915,.212),(.58,1.630,.965,.192),(.70,1.520,1.03,.172),(.80,1.42,1.09,.130),(.865,1.32,1.16,.06)]),
 ell((.085,.47,1.555),(.050,.34,.080),.07),                                           # き甲の両わき
 rcone((.150,.40,1.52),(.178,.71,1.225),.062,.080,.05,.62), rcone((.165,.30,1.44),(.176,.50,1.16),.060,.085,.05,.6),   # 肩甲骨の筋・三頭筋
 ell((.178,.455,1.13),(.058,.115,.120),.05), ell((.072,.775,1.165),(.066,.080,.130),.07), ell((.085,.66,1.045),(.075,.17,.085),.08), ell((0,.70,1.20),(.12,.16,.17),.07,False),    # 三頭筋・胸前・胸の下
 ell((.125,-.60,1.475),(.115,.25,.125),.06), ell((.115,-.30,1.50),(.075,.24,.06),.05), ell((.205,-.40,1.44),(.04,.07,.055),.05)]     # 中殿筋・背の筋・腰の角
# ================= 脚 =================
FL=[rcone((.158,.455,1.02),(.140,.515,.78),.078,.062,.06,.80), rcone((.150,.585,1.00),(.137,.575,.76),.062,.048,.05,.85), rcone((.137,.515,.80),(.135,.545,.60),.056,.037,.03,.88), rcone((.137,.590,.78),(.135,.590,.60),.040,.030,.03,.9),
 ell((.150,.415,1.005),(.034,.042,.052),.04),                                          # ひじ
 ell((.135,.572,.565),(.0400,.0400,.050),.022), ell((.135,.600,.560),(.030,.016,.040),.014), ell((.135,.525,.572),(.017,.018,.026),.014),          # ひざ（手根）・副手根骨
 rcone((.135,.572,.53),(.135,.580,.24),.0275,.0240,.02,.92), rcone((.135,.534,.52),(.135,.544,.24),.0150,.0155,.012,.80), rcone((.135,.552,.44),(.135,.556,.25),.0110,.0120,.010,.8),   # 管骨・屈腱・つなぎ靱帯
 ell((.135,.576,.203),(.0325,.0340,.0340),.016), ell((.135,.545,.197),(.0240,.0190,.0240),.012), rcone((.135,.585,.180),(.135,.648,.088),.0275,.0300,.016,.95), ell((.135,.660,.078),(.0435,.0480,.0170),.014), ell((.135,.618,.088),(.030,.022,.022),.014)]
HL=[rcone((.165,-.470,1.32),(.170,-.415,1.07),.108,.074,.07,.78), rcone((.150,-.760,1.36),(.158,-.600,1.04),.115,.082,.07,.74), rcone((.108,-.885,1.30),(.130,-.800,.98),.075,.052,.06,.80), rcone((.130,-.800,.98),(.134,-.800,.80),.052,.024,.06,.80),   # 大腿四頭筋・大腿二頭筋・半腱様筋
 ell((.178,-.400,1.045),(.042,.050,.052),.04), rcone((.152,-.480,1.02),(.136,-.762,.640),.078,.036,.05,.80), rcone((.146,-.640,1.00),(.135,-.800,.70),.070,.026,.06,.76), rcone((.156,-.445,1.0),(.138,-.745,.640),.046,.027,.03,.85),   # ひざ・下腿の筋
 rcone((.135,-.775,.83),(.135,-.842,.672),.0165,.0190,.018,.9),                         # アキレス腱
 ell((.135,-.782,.610),(.0340,.0470,.0600),.022), ell((.135,-.843,.652),(.0200,.0190,.0290),.014), ell((.135,-.750,.595),(.0300,.0190,.0400),.016),
 rcone((.135,-.775,.565),(.135,-.742,.240),.0310,.0250,.02,.92), rcone((.135,-.818,.590),(.135,-.778,.240),.0165,.0160,.012,.80), rcone((.135,-.796,.47),(.135,-.767,.25),.0115,.0125,.010,.8),
 ell((.135,-.744,.203),(.0325,.0340,.0340),.016), ell((.135,-.775,.197),(.0240,.0190,.0240),.012), rcone((.135,-.735,.180),(.135,-.672,.088),.0275,.0300,.016,.95), ell((.135,-.660,.078),(.0435,.0480,.0170),.014), ell((.135,-.702,.088),(.030,.022,.022),.014)]
# ================= 首と頭 =================
NK=[rcone((0,.585,1.455),(0,.830,1.735),.232,.150,.10,.60,False), rcone((0,.830,1.735),(0,1.045,2.005),.150,.093,.06,.62,False), rcone((0,.50,1.60),(0,.86,1.90),.070,.050,.07,.62,False), rcone((0,.86,1.90),(0,1.08,2.115),.052,.050,.05,.72,False),   # 首・たてがみの線
 rcone((.105,.700,1.42),(.060,1.020,1.915),.055,.034,.05,.70)]                          # 胸頭筋（首の横のふくらみ）
E=(.0765,.168,.020)
HD=[rcone(hd(0,.02,-.020),hd(0,.17,-.012),.060,.076,.05,1.06,False), rcone(hd(0,.15,.010),hd(0,.47,.000),.060,.0415,.05,.94,False), rcone(hd(0,.10,-.110),hd(0,.42,-.058),.052,.026,.04,1.0,False),
 ell(hd(.043,.130,-.098),(.0330,.0920,.0880),.030,True,R=HR), ell(hd(0,.530,-.012),(.0445,.0720,.0480),.045,False,R=HR), ell(hd(0,.572,-.016),(.0370,.0300,.0390),.028,False,R=HR), ell(hd(0,.520,-.064),(.0260,.0360,.0190),.026,False,R=HR), ell(hd(0,.480,-.056),(.0240,.0560,.0200),.03,False,R=HR),   # ほお・鼻づら・上くちびる・下くちびる・あご
 ell(hd(.033,.553,.018),(.0170,.0320,.0230),.018,True,R=HR), ell(hd(.052,.150,.036),(.0290,.0420,.0200),.022,True,R=HR), ell(hd(.058,.190,-.006),(.0240,.0480,.0200),.020,True,R=HR), ell(hd(.045,.075,.012),(.03,.05,.03),.03,True,R=HR)]
for s,t,sc in ((E[1],E[2],1.),): HD+=[ell(hd(E[0]-.004,s,t),(.0150,.0290,.0220),.010,True,R=HR), ell(hd(E[0]+.010,s+.001,t),(.0170,.0185,.0110),.0055,True,'sub',R=HR)]   # まぶたのふくらみ → 目の切れこみ
HD+=[ell(hd(.0470,.566,.016),(.0125,.0185,.0088),.006,True,'sub',R=[[1,0,0],[0,.8*U[0]+.6*NN[0],.8*U[1]+.6*NN[1]],[0,-.6*U[0]+.8*NN[0],-.6*U[1]+.8*NN[1]]])]   # 鼻の穴
ED=np.array([.16,.10,.98]); ED/=np.linalg.norm(ED); eb=np.array(hd(.047,.012,.012))
EA=[rcone(eb-ED*.012,eb+ED*.066,.0165,.0245,.040), rcone(eb+ED*.060,eb+ED*.150,.0270,.0040,.012), ell(tuple(eb+ED*.078+np.array([.006,.0245,0])),(.0165,.0190,.0560),.008,True,'sub')]
# ================= 表面の細かい起伏（筋のさかい・血管・あばら・腱） =================
D_=[ln([(.236,.335,1.50),(.262,.36,1.28),(.232,.375,1.05)],.030,-.0080), ln([(.20,.585,1.46),(.215,.60,1.27),(.195,.585,1.08)],.020,-.0060), ln([(.18,.72,1.36),(.17,.80,1.20)],.018,-.0050),   # 三頭筋の前後・胸のさかい
 ln([(.215,-.52,1.36),(.232,-.52,1.16),(.205,-.52,1.02)],.028,-.0080), ln([(.170,-.80,1.42),(.196,-.745,1.20),(.182,-.70,1.00)],.022,-.0085), ln([(.236,-.315,1.36),(.250,-.33,1.18)],.050,-.0120), ln([(.10,-.90,1.35),(.13,-.86,1.10)],.016,-.005),       # 大腿の筋のさかい・わき腹のくぼみ
 ln([(.13,.63,1.60),(.105,.86,1.80),(.076,1.03,1.97)],.030,-.0050), ln([(.120,.74,1.37),(.078,.95,1.67),(.055,1.075,1.89)],.013,-.0080), ln([(0,.10,1.56),(0,-.35,1.60),(0,-.86,1.545)],.018,-.0050,False),    # 首の筋・頸静脈溝・背の中央
 ln([hd(.071,.215,-.026),hd(.058,.33,-.026),hd(.045,.40,-.022)],.0085,.0045), ln([hd(.066,.24,-.045),hd(.052,.36,-.038)],.010,-.0035), ln([hd(.048,.500,-.044),hd(.040,.560,-.047),hd(0,.592,-.046)],.0042,-.0052), ln([hd(.050,.485,-.012),hd(.052,.52,-.026)],.008,-.0025),   # 顔の稜・ほおのみぞ・口・鼻の後ろ
 ln([hd(.060,.225,.004),hd(.050,.33,-.004),hd(.043,.47,.010)],.0045,.0022), ln([hd(.075,.10,-.12),hd(.068,.20,-.105),hd(.05,.30,-.085)],.0045,.0020),        # 顔の血管
 ln([(.150,.600,.95),(.168,.565,.80),(.160,.555,.68)],.0060,.0030), ln([(.186,.53,.97),(.178,.545,.82),(.165,.56,.66)],.012,-.0045), ln([(.200,-.52,1.0),(.182,-.62,.86),(.160,-.735,.68)],.012,-.0055), ln([(.110,-.50,.98),(.105,-.66,.76),(.110,-.76,.62)],.0060,.0032),   # 前腕・下腿の筋と血管
 ln([(.105,.560,.50),(.108,.562,.26)],.0060,-.0030), ln([(.163,.556,.50),(.161,.561,.26)],.0060,-.0030), ln([(.105,-.796,.52),(.108,-.760,.26)],.0060,-.0030), ln([(.163,-.796,.52),(.161,-.760,.26)],.0060,-.0030),       # 管と腱のさかい
 ln([(.250,.20,1.05),(.235,-.05,1.02),(.215,-.28,1.09)],.0060,.0032), ln([(.236,.30,1.02),(.245,.12,1.03)],.0050,.0026)]              # 腹の血管
for i in range(8): f=.20-i*.068; D_.append(ln([(.225,f+.03,1.44),(.278,f+.005,1.25),(.255,f+.045,1.06)],.0150,.0021 if i<6 else .0014))   # あばら（うっすら）
BODY=TR+FL+HL+NK+HD+EA+D_
BASE=TR+FL+HL+NK    # 馬具を沿わせる相手
J0={ROOT:(0,0,0),'kb_neck':(0,.62,1.45),'kb_tail':(0,-.9,1.5),'kb_jockey':(0,.2,1.75)}; PAR={ROOT:None,'kb_neck':ROOT,'kb_tail':ROOT,'kb_jockey':ROOT}
for t,sx,fr in (('fl',1,1),('fr',-1,1),('hl',1,0),('hr',-1,0)):
    a,b,c=((.55,1.22),(.57,.56),(.58,.20)) if fr else ((-.64,1.28),(-.78,.60),(-.74,.20)); J0['kb_leg_'+t]=(sx*.135,*a); J0['kb_knee_'+t]=(sx*.135,*b); J0['kb_fet_'+t]=(sx*.135,*c); PAR['kb_leg_'+t]=ROOT; PAR['kb_knee_'+t]='kb_leg_'+t; PAR['kb_fet_'+t]='kb_knee_'+t
gl=lambda P:np.stack([np.asarray(P)[...,0],np.asarray(P)[...,2],-np.asarray(P)[...,1]],-1)
NP={n:gl(np.array(p,float)) for n,p in J0.items()}
def add(nd,mat,P,F,ang=60,col=None,wear=0):
    """世界の (x,f,y) で作った面を、節 nd に入れる"""
    P=gl(np.asarray(P,float))-NP[nd.split('@')[0]] if 0 else gl(np.asarray(P,float))-NP[NODEOF.get(nd,nd)]; F=np.asarray(F,int); node(nd); put(mat,P,F,ang,col,wear=wear)
NODEOF={}
SS=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def skin():
    keep=lambda P:np.clip(np.where(P[:,1]>1.10,1.,0)+np.where((P[:,2]<.72),.45,0)+.42,0,1)
    P,T,N=mesh(BODY,(-.33,-1.02,.045),(.33,1.62,2.36),.0085 if LO else .0052,5200 if LO else 38000,None)
    ax=np.abs(P[:,0]); f,y=P[:,1],P[:,2]; dt=ev(TR+NK,*P.T); df=ev(FL,*P.T); dh=ev(HL,*P.T); J=['kb_neck']+[k+t for t in ('fl','fr','hl','hr') for k in ('kb_leg_','kb_knee_','kb_fet_')]; names=[ROOT]+J; W=np.zeros((len(P),len(names)))
    fr=SS(-.045,.035,dt-df)*SS(1.18,.93,y)*(f>.2); hi=SS(-.060,.030,dt-dh)*SS(1.34,1.02,y)*(f<-.2); fr=np.where((y<.88)&(f>.2),1,fr); hi=np.where((y<.96)&(f<-.2),1,hi)
    nk=SS(.02,.42,(f-.52)*.62+(y-1.36)*.785)*SS(1.18,1.42,y+np.clip(f-.75,0,1)*.4)
    # なめらかに（となり同士の平均）
    from scipy.sparse import coo_matrix; e=np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]; A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(P),)*2).tocsr(); A.data[:]=1; dg=np.asarray(A.sum(1)).ravel()
    for _ in range(10 if LO else 40): fr=.5*fr+.5*(A@fr)/dg; hi=.5*hi+.5*(A@hi)/dg; nk=.5*nk+.5*(A@nk)/dg
    kn=SS(.625,.505,y); fk=SS(.690,.545,y-(f+.78)*.35); ft=SS(.232,.170,y); sd=P[:,0]>0
    for i,(t,s,isf) in enumerate((('fl',1,1),('fr',0,1),('hl',1,0),('hr',0,0))):
        m=(sd if s else ~sd)*(fr if isf else hi); k=kn if isf else fk; W[:,2+i*3]=m*(1-k); W[:,3+i*3]=m*k*(1-ft); W[:,4+i*3]=m*k*ft
    W[:,1]=nk*(1-W[:,2:].sum(1)); W[:,0]=np.clip(1-W[:,1:].sum(1),0,1)
    a=ao(BODY,P,N); s=(f-PO[0])*U[0]+(y-PO[1])*U[1]; t=(f-PO[0])*NN[0]+(y-PO[1])*NN[1]
    pts=np.where(f>0,SS(.80,.50,y),SS(.86,.56,y)); mz=SS(.455,.545,s)*(f>1); ed=np.linalg.norm((np.stack([ax,f,y],1)-np.array(hd(E[0]+.004,E[1],E[2])))/np.array([.03,.03,.024]),axis=1); eye=SS(1.35,.80,ed); ear=SS(.004,-.006,ev([EA[2]],*P.T)+0.-.004)*(y>2.2); fl=SS(.12,.0,np.hypot(f+.42,(y-1.05)))*0
    M=np.stack([pts,a,np.maximum(mz,eye*.9),ear],1)
    return P,T,N,W,names,M
def ribbon(nd,mat,P,N,w,th,closed=False,col=None):
    """面に沿う帯：P 中心の線、N 外向き、w 幅、th 厚み"""
    P=np.asarray(P,float);N=np.asarray(N,float); n=len(P); t=np.roll(P,-1,0)-np.roll(P,1,0) if closed else np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; S=np.cross(N,t); S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-9; w=np.broadcast_to(np.asarray(w,float),(n,))[:,None]; q=[(-.5,-.3),(-.5,.55),(-.36,1),(.36,1),(.5,.55),(.5,-.3)]; V_=np.concatenate([P+S*w*a+N*th*b for a,b in q]); m=len(q); F=[]
    for i in range(n if closed else n-1):
        j=(i+1)%n
        for k in range(m): a,b=k,(k+1)%m; F+=[[a*n+i,a*n+j,b*n+j],[a*n+i,b*n+j,b*n+i]]
    if not closed:
        for i,sg in ((0,1),(n-1,-1)):
            for k in range(1,m-1): F.append([i,k*n+i,(k+1)*n+i][::sg])
    T=V_[np.array(F)]; g=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); c=np.tile(P,(m,1))[np.array(F)].mean(1)
    F=np.array(F); fl=((T.mean(1)-c)*g).sum(1).sum()<0; add(nd,mat,V_,F[:,::-1] if fl else F,50,col)
def strap(nd,mat,O,dirs,w,th,off=.002,prims=None,closed=False,n=28):
    """体のまわりを回る帯：軸の点 O から、向き dirs（角の点をなめらかにつなぐ）に面をさがす"""
    d=np.array(dirs,float); O=np.array(O,float); O=O if O.ndim==2 else np.tile(O,(len(d),1)); u=np.linspace(0,1,len(d)); g=np.linspace(0,1,(n//2 if LO else n)); I=lambda a:np.stack([PC(u,a[:,i])(g) for i in range(3)],1); D=I(d); D/=np.linalg.norm(D,axis=1,keepdims=True); Q=I(O); P=ray(prims or BASE,Q,D,off); Nn=grad(prims or BASE,P.astype(np.float32),.012); ribbon(nd,mat,P,Nn,w,th,closed); return P,Nn
def tb(nd,mat,pts,r,n=8,col=None,cap=True):
    node(nd); base=NP[NODEOF.get(nd,nd)]; tube(mat,[tuple(gl(np.array(p,float))-base) for p in pts],r,n,cap,wear=0,col=col)
def blob(nd,mat,prims,h,tg,box=None,col=None):
    lo=np.min([p.lo for p in prims if p.op=='add'],0)-.01; hi=np.max([p.hi for p in prims if p.op=='add'],0)+.01
    if any(p.sym for p in prims): lo[0]=-hi[0]
    P,T,N=mesh(prims,lo,hi,h*(1.5 if LO else 1),tg//7 if LO else tg); add(nd,mat,P,T,75,col); return P,T,N

# ================= ひづめ・目 =================
def hoof(nd,x,f0):
    n=14 if LO else 28; pr=[(.0,.0545,.0600,.0),(.006,.0575,.0635,.0),(.030,.0540,.0600,-.010),(.062,.0485,.0535,-.024),(.080,.0455,.0500,-.031),(.086,.0400,.0440,-.034)]; V_=[];F=[]   # (高さ, 横, 前後, 前へのずれ)
    for y,a,b,df in pr:
        for i in range(n):
            t=2*math.pi*i/n; c=math.cos(t); q=math.sin(t); bb=b*(1.06 if q>0 else .84); V_.append((x+a*c*(1 if q>-.2 else .93),f0+df+bb*q+(.004 if q>0 else 0),y))
    for j in range(len(pr)-1):
        for i in range(n): A,B=j*n+i,j*n+(i+1)%n; F+=[[A,B,B+n],[A,B+n,A+n]]
    m=len(V_); V_+=[(x,f0,.004),(x,f0-.034,.080)]; F+=[[m,(i+1)%n,i] for i in range(n)]+[[m+1,m-n+i,m-n+(i+1)%n] for i in range(n)]; add(nd,'kb_hoof',V_,F,48,(1,1,1))
    if not LO:   # 蹄鉄（アルミ）と釘
        sh=[(x+math.cos(a)*.0535,f0+.004+math.sin(a)*(.0600 if math.sin(a)>0 else .046),.0035) for a in np.linspace(-1.05,math.pi+1.05,20)]; tb(nd,'kb_steel',sh,.0062,6)
        for s in (-1,1):
            for k in range(3): a=.25+k*.36; tb(nd,'kb_steel',[(x+s*math.cos(a)*.0550,f0-.002+math.sin(a)*.0610,.024),(x+s*math.cos(a)*.0565,f0-.002+math.sin(a)*.0630,.025)],.0016,4)
def eyes():
    for s in (-1,1):
        c=np.array(hd(s*(E[0]-.0075),E[1]+.001,E[2])); n=12 if LO else 22; V_=[];F=[]
        for i in range(n+1):
            for j in range(n*2): a=math.pi*i/n; b=math.pi*j/n; V_.append(c+np.array([math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),math.cos(a)])*.0172)
        for i in range(n):
            for j in range(n*2): A,B=i*n*2+j,i*n*2+(j+1)%(n*2); F+=[[A,B,B+n*2],[A,B+n*2,A+n*2]]
        V_=np.array(V_); F=np.array(F); add('kb_neck','kb_eye',V_,ori(gl(V_-c),F),70)
        if not LO:   # まつげ・まぶたのふち
            for sg,k in ((1,6),(-1,0)):
                rim=[np.array(hd(s*(E[0]+.0060-abs(u)*.006),E[1]+u*.0170,E[2]+sg*(.0098*(1-u*u)))) for u in np.linspace(-1,1,11)]; tb('kb_neck','kb_muzzle',rim,.0024,6)
                for i in range(k): u=-.8+1.6*i/(k-1); p=np.array(hd(s*(E[0]+.007-abs(u)*.006),E[1]+u*.0165,E[2]+.0100*(1-u*u))); q=np.array(hd(s*(E[0]+.024),E[1]+u*.022,E[2]+.004)); tb('kb_neck','kb_hair',[p,(p+q)/2+np.array([0,0,.002]),q],[.0008,.0006,.0003],3)
# ================= 毛（1 房ずつ、先が細く、少しねじれる） =================
RN=random.Random(12)
def lock(nd,P,w,nm,th=.004,k=2):
    """毛の房：ふくらんだ帯（断面は山形）"""
    P=np.asarray(P,float); n=len(P); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; S=np.cross(nm,t); S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-9; u=np.linspace(0,1,n); W=w*np.minimum(1,.55+u*2.2)*(1-u**2.6*.97); V_=np.concatenate([P-S*W[:,None],P+nm*th*(1-u[:,None]*.6),P+S*W[:,None]]); F=[]
    for i in range(n-1):
        for a in (0,n): F+=[[a+i,a+n+i,a+n+i+1],[a+i,a+n+i+1,a+i+1]]
    F=np.array(F); q=V_[F]; g=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); 
    if (g@np.asarray(nm).reshape(-1,3).mean(0)).sum()<0: F=F[:,::-1]
    F=np.r_[F,F[:,::-1]]; c=.72+RN.random()*.28; add(nd,'kb_hair',V_,F,80,(c,c,c))
def crest(u):
    """たてがみの生えぎわ：き甲の前 → 後頭部"""
    p=np.array([[.56,1.30],[.72,1.40],[.88,1.50],[1.02,1.60],[1.10,1.70]]); f=.50+u*.60; o=ray(BASE+HD,[(0,f,1.35+u*.45)],[(0,-.42,1.)],-.004)[0]; return o
def mane():
    n=24 if LO else 135
    for i in range(n):
        u=(i+RN.random()*.7)/n; b=crest(u); L=.170+.055*math.sin(u*9)*.4+RN.random()*.055-.03*u; sd=1 if RN.random()<.90 else -1; m=5 if LO else 7; P=[]; dr=(RN.random()-.5)*.05-.012
        for k in range(m):
            t=k/(m-1); y=b[2]+.010*math.sin(min(1,t*4)*math.pi*.5)-L*t**1.15; f=b[1]+dr*t-.04*t*t+.006*math.sin(t*7+i); q=ray(BASE+HD,[(0,f,min(y,b[2]-.006))],[(sd,0,.02)],.009+.008*RN.random())[0] if t>.12 else np.array([b[0]+sd*.004*k,f,b[2]+.006]); P.append((q[0],q[1],y if t>.12 else q[2]))
        lock('kb_neck',P,.0085+RN.random()*.006,np.array([sd*.93,0,.36]),.005)
    for i in range(8 if LO else 26):      # 前髪
        x=(RN.random()-.5)*.055; L=.13+RN.random()*.07; P=[hd(x*(1+t*.5)+.004*math.sin(t*6+i),-.012+L*t*1.0,.062+.020*math.sin(t*math.pi)*(1-t*.5)-(.006*(1-t))) for t in np.linspace(0,1,4 if LO else 7)]; lock('kb_neck',P,.0070+RN.random()*.004,np.array([0,.72,.69]),.004)
def tail():
    # 尾の芯
    c=[(0,-.925,1.475),(0,-.985,1.455),(0,-1.025,1.385),(0,-1.035,1.29),(0,-1.035,1.20)]; tb('kb_tail','kb_hair',c,[.034,.031,.025,.018,.008],8 if LO else 12,(.6,.6,.6))
    n=26 if LO else 130
    for i in range(n):
        a=RN.random()*2*math.pi; r=math.sqrt(RN.random()); st=RN.random()**1.3*.62; j=st*(len(c)-1); k=min(int(j),len(c)-2); o=np.array(c[k])+(np.array(c[k+1])-np.array(c[k]))*(j-k); R0=.030*(1-st*.5); d=np.array([math.cos(a),math.sin(a)*.8-.15,0]); e=np.array([math.cos(a)*r*.062,-1.055+math.sin(a)*r*.045,.70+RN.random()*.22+r*.05]); P=[]
        for t in np.linspace(0,1,5 if LO else 9): b0=o+d*R0*min(1,t*6+.6); mid=np.array([e[0]*1.15,-1.075+math.sin(a)*r*.05,1.12]); P.append((1-t)**2*b0+2*t*(1-t)*mid+t*t*e+np.array([math.sin(t*5+i)*.006*t,math.cos(t*4+i*2)*.007*t,0]))
        lock('kb_tail',P,.0100+RN.random()*.0075,np.array([d[0],d[1]*.8-.05,.05])/(np.linalg.norm([d[0],d[1]*.8-.05,.05])),.006)
# ================= 馬具 =================
TK='kb_tackg'
def smooth2(A,k):
    from scipy.ndimage import gaussian_filter; return gaussian_filter(A,k,mode='nearest')
def cloth():
    """ゼッケン：体に沿わせて、下のほうは少し垂らす。両側・ふちどり"""
    nu,nv=(9,6) if LO else (22,15); f=np.linspace(.40,-.20,nu); y=np.linspace(1.075,1.525,nv); Fg,Yg=np.meshgrid(f,y,indexing='ij'); P=ray(BASE,np.stack([Fg.ravel()*0,Fg.ravel(),Yg.ravel()],1),np.tile([1.,0,0],(nu*nv,1)),.013)[:,0].reshape(nu,nv); P=np.maximum(P,np.maximum.accumulate(P[:,::-1],1)[:,::-1]-.030); P=smooth2(P,.5 if LO else 1.1)+.0035*np.sin(Fg*42+Yg*9)*np.clip((1.36-Yg)/.3,0,1)
    for s in (-1,1):
        V_=np.stack([s*P,Fg,Yg],-1).reshape(-1,3); T=[]; uv=np.stack([(np.arange(nu)[:,None]/(nu-1)*np.ones(nv)) if s<0 else 1-(np.arange(nu)[:,None]/(nu-1)*np.ones(nv)),1-np.arange(nv)[None]/(nv-1)*np.ones((nu,1))],-1).reshape(-1,2)
        for i in range(nu-1):
            for j in range(nv-1): a=i*nv+j; T+=[[a,a+nv,a+nv+1],[a,a+nv+1,a+1]]
        T=np.array(T); q=gl(V_)[T]; g=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); T=T[:,::-1] if (g[:,0]*s).sum()<0 else T; NUM.append((gl(V_),T,uv))
        ed=[(i,0) for i in range(nu)]+[(nu-1,j) for j in range(1,nv)]+[(i,nv-1) for i in range(nu-2,-1,-1)]+[(0,j) for j in range(nv-2,-1,-1)]; tb(TK,'kb_trim',[(s*(P[i,j]+.001),f[i],y[j]) for i,j in ed],.0052,6)
NUM=[]
def shell(nd,mat,ff,hf,th0,hfun,base=BASE,nf=26,nt=30,c=(0,0,1.30),col=None):
    """背中をまたぐ形（鞍・パッド）：前後 ff×角度 ±th0 に、体の面から hfun(u,v) だけ厚みをつける"""
    if LO: nf,nt=nf//2,nt//2
    u=np.linspace(0,1,nf);v=np.linspace(-1,1,nt); Ug,Vg=np.meshgrid(u,v,indexing='ij'); f=ff[0]+(ff[1]-ff[0])*Ug; tm=th0(Ug) if callable(th0) else th0; a=Vg*tm; O=np.stack([f*0,f,f*0+c[2]],-1).reshape(-1,3); Dd=np.stack([np.sin(a),a*0,np.cos(a)],-1).reshape(-1,3); r=ray(base,O,Dd,.003); rr_=np.linalg.norm(r-O,axis=1).reshape(nf,nt); rr_=smooth2(rr_,1.2)+hfun(Ug,Vg); P=O+Dd*rr_.reshape(-1,1); T=[]
    for i in range(nf-1):
        for j in range(nt-1): q=i*nt+j; T+=[[q,q+nt,q+nt+1],[q,q+nt+1,q+1]]
    T=np.array(T); q=gl(P)[T]; g=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); T=T[:,::-1] if (g*gl(Dd)[T[:,0]]).sum()<0 else T; add(nd,mat,P,T,70,col)
def tack():
    ed=lambda U_,V_,p=.10:SS(0,p,U_)*SS(1,1-p,U_)*SS(1,1-p,np.abs(V_))
    shell(TK,'kb_pad',(.47,-.20),None,lambda u:1.02+.10*np.sin(u*math.pi),lambda u,v:.002+.020*ed(u,v,.07)+.0022*np.cos(v*60)*ed(u,v,.2),nf=34,nt=54)                    # 白いパッド（キルト）
    def seat(u,v): e=ed(u,v,.13); av=np.abs(v); return .006+e*(.026+.030*np.exp(-((u-.96)/.14)**2)*(av<2)*np.exp(-(av/.42)**2)+.046*np.exp(-((u-.03)/.13)**2)*np.exp(-(av/.26)**2)+.010*np.exp(-((av-.42)/.16)**2)-.008*np.exp(-(av/.20)**2))
    shell(TK,'kb_leather',(.385,-.085),None,lambda u:.70+.34*SS(1,.25,u),seat,nf=40,nt=52)
    shell(TK,'kb_leather',(.375,.060),None,lambda u:.98-.05*np.cos(u*6),lambda u,v:.008+.012*ed(u,v,.05)*(np.abs(v)>.55),nf=22,nt=54,col=(1.25,1.15,1.05))        # あおり
    strap(TK,'kb_pad',(0,.300,1.24),[(1,.06,.55),(1,.02,-.1),(.72,0,-1),(0,0,-1),(-.72,0,-1),(-1,.02,-.1),(-1,.06,.55)],.074,.013,.002,n=54)     # 腹帯
    strap(TK,'kb_trim',(0,.285,1.24),[(.75,.0,1),(1,.02,.25),(1,.04,-.3),(.7,.05,-1),(0,.05,-1),(-.7,.05,-1),(-1,.04,-.3),(-1,.02,.25),(-.75,0,1)],.050,.006,.014,n=60)   # 上腹帯
    b=[(1,-.10,.14),(1,.35,.06),(.62,1,-.02),(0,1,-.06),(-.62,1,-.02),(-1,.35,.06),(-1,-.10,.14)]; strap(TK,'kb_pad',(0,.36,1.285),b,.044,.010,.004,n=60)       # 胸がい
    for s in (-1,1): strap(TK,'kb_leather',[(0,.60,1.38),(0,.60,1.38),(0,.56,1.38)],[(s*1,.35,-.32),(s*1,.05,.35),(s*.32,-.15,1)],.017,.005,.003,n=20)
    strap(TK,'kb_leather',[(0,.70,1.20),(0,.62,1.05),(0,.45,1.05),(0,.32,1.10)],[(0,1,-.02),(0,.7,-1),(0,.15,-1),(0,0,-1)],.022,.006,.003,n=22)     # マルタンガール
    for s in (-1,1):
        # あぶみ革・あぶみ・尾錠
        p=ray(BASE,[(0,.24,1.52),(0,.28,1.44),(0,.305,1.37)],[(s,0,.25),(s,0,0),(s,0,-.05)],.040); P=np.r_[p,[(s*.322,.315,1.335)]]; nn=np.array([(s,0,.15)]*4,float); u=np.linspace(0,1,10); P=np.stack([PC(np.linspace(0,1,4),P[:,i])(u) for i in range(3)],1); ribbon(TK,'kb_leather',P,np.repeat(nn[:1],10,0),.022,.0055)
        x,f,y=s*.325,.318,1.300; tb(TK,'kb_steel',[(x,f+.050*math.cos(a),y-.050+.082*math.sin(a) if math.sin(a)>0 else y-.050) for a in np.linspace(0,math.pi,15)],.0060,8); tb(TK,'kb_steel',[(x,f-.054,y-.052),(x,f+.054,y-.052)],.0085,8); tb(TK,'kb_steel',[(x-.018,f-.044,y-.046),(x-.018,f+.044,y-.046)],.0045,6); tb(TK,'kb_steel',[(x+.018,f-.044,y-.046),(x+.018,f+.044,y-.046)],.0045,6)
        for F0,Y0 in ((.31,1.47),(.292,1.42)):
            if LO: continue
            q=ray(BASE,[(0,F0,Y0)],[(s,0,0)],.020)[0]; w,h=.022,.014; tb(TK,'kb_steel',[(q[0],q[1]-w,q[2]-h),(q[0],q[1]+w,q[2]-h),(q[0],q[1]+w,q[2]+h),(q[0],q[1]-w,q[2]+h),(q[0],q[1]-w,q[2]-h)],.0028,6)
HH=HD+NK
def bridle():
    H=lambda s_,t_,x_,off=.004:ray(HH,[hd(0,s_,-.03)],[tuple(np.array(hd(x_,s_,t_))-np.array(hd(0,s_,-.03)))],off,.3)[0]
    def path(L,w=.013,th=.0042,mat='kb_leather',col=None,n=18):
        P=np.array([H(*q) for q in L],float); u=np.linspace(0,1,len(P)); g=np.linspace(0,1,n//2+1 if LO else n); Q=np.stack([PC(u,P[:,i])(g) for i in range(3)],1); c=np.array([hd(0,((q[1]-PO[0])*U[0]+(q[2]-PO[1])*U[1]),-.03) for q in Q]); D=Q-c; Q=ray(HH,c,D,.0022,.3); N=grad(HH,Q.astype(np.float32),.008); ribbon('kb_neck',mat,Q,N,w,th,False,col); return Q
    for s in (-1,1):
        path([(.040,.05,s*.02),(.060,-.01,s*.09),(.150,-.075,s*.09),(.270,-.060,s*.08),(.400,-.040,s*.06),(.478,-.034,s*.055)])     # ほお革
        path([(.045,.04,s*.03),(.060,-.05,s*.09),(.100,-.150,s*.07),(.115,-.22,0)],.010)                                          # のど革
        c=np.array(H(.490,-.034,s*.055,.010)); fv=np.array([0,*U]); nv=np.array([0,*NN]); tb('kb_neck','kb_steel',[c+(fv*math.cos(a)+nv*math.sin(a))*.0245 for a in np.linspace(0,6.283,17)],.0036,8,cap=False)
        for q in ((.175,-.076),(.330,-.052)):
            if LO: continue
            b=np.array(H(q[0],q[1],s*.08,.0065)); tb('kb_neck','kb_steel',[b+fv*x_+nv*y_ for x_,y_ in ((-.010,-.009),(.010,-.009),(.010,.009),(-.010,.009),(-.010,-.009))],.0019,5)
        for k in (1,): path([(.340,.0+.055*k,0),(.345,.035,s*.05),(.350,-.02,s*.07),(.345,-.07,s*.05),(.335,-.115,0)],.040,.019,'kb_pad',None,18)     # シャドーロール（羊毛）
    path([(.085,-.005,.09),(.075,.05,.055),(.070,.075,0),(.075,.05,-.055),(.085,-.005,-.09)],.016); c0=np.array(hd(0,.490,-.034)); tb('kb_neck','kb_steel',[(-.050,c0[1],c0[2]),(0,c0[1]-.006,c0[2]-.004),(.050,c0[1],c0[2])],.006,8)
# ================= 騎手（前傾の姿勢・つなぎ目のない体） =================
def jockey():
    J='kb_jockey'
    BK=[rcone((.045,.030,1.895),(.050,.250,1.985),.098,.100,.07,1.05), rcone((.055,.250,1.985),(.070,.470,2.060),.100,.098,.07,1.0), ell((.150,.470,2.085),(.060,.070,.060),.05), rcone((0,.50,2.075),(0,.585,2.105),.075,.050,.05,1.0,False)]
    AR=[rcone((.168,.480,2.070),(.232,.520,1.895),.0560,.0430,.05), rcone((.232,.520,1.895),(.112,.742,1.795),.0440,.0290,.022)]
    def wr(X,F_,Y): x=np.abs(X); w=np.sin(F_*95+Y*38+np.sin(x*40)*1.5); return .0035*w*np.exp(-((F_-.10)/.09)**2)+.0022*np.sin(Y*120+F_*70+x*50)*np.exp(-((x-.215)/.04)**2-((Y-1.90)/.06)**2)+.0018*np.sin(F_*60-x*90)*np.exp(-((F_-.42)/.08)**2)
    SL=BK+AR+[fold(wr,(-.32,-.15,1.7),(.32,.85,2.25))]; P,T,N=mesh(SL,(-.32,-.10,1.72),(.32,.80,2.22),.0075 if LO else .0048,1500 if LO else 8200); arm=SS(-.015,.015,ev(BK,*P.T)-ev(AR,*P.T)); SILK.append((P,T,N,np.stack([arm,ao(SL,P,N,k=1.1),P[:,0]*0,P[:,0]*0],1)))
    if not LO:   # えり・そで口・背中のゴム
        tb(J,'kb_pants',[(math.cos(a)*.054,.575+math.sin(a)*.030,2.098+math.sin(a)*.046) for a in np.linspace(0,6.283,20)],.0095,8,cap=False)
    for s in (-1,1): ax=np.array([-s*.12,.222,-.10]); ax/=np.linalg.norm(ax); u=np.cross(ax,[0,0,1.]);u/=np.linalg.norm(u); v=np.cross(ax,u); c=np.array([s*.114,.738,1.797]); tb(J,'kb_pants',[c+(u*math.cos(a)+v*math.sin(a))*.0305 for a in np.linspace(0,6.283,15)],.0070,6,cap=False)
    PN=[rcone((.075,.020,1.895),(.262,.325,1.780),.104,.066,.05), ell((.268,.340,1.765),(.056,.056,.052),.03), rcone((.268,.340,1.765),(.292,.318,1.655),.056,.050,.03), ell((.070,-.015,1.915),(.085,.080,.080),.06), rcone((0,.02,1.88),(0,.16,1.90),.085,.080,.05,1,False)]
    PN.append(fold(lambda X,F_,Y:.0028*np.sin(F_*80-Y*60+np.abs(X)*30)*np.exp(-((np.abs(X)-.25)/.06)**2-((F_-.30)/.08)**2),(-.36,-.15,1.6),(.36,.45,2.05))); blob(J,'kb_pants',PN,.0052,5200)
    BT=[rcone((.290,.322,1.690),(.312,.300,1.430),.0530,.0385,.02,.95), rcone((.312,.300,1.430),(.322,.296,1.345),.0385,.0370,.02,.95), rcone((.322,.262,1.292),(.323,.380,1.283),.0310,.0270,.03,1.15), ell((.324,.400,1.284),(.030,.034,.022),.02), ell((.321,.262,1.280),(.030,.032,.026),.02), rcone((.322,.296,1.345),(.322,.275,1.300),.036,.032,.03)]
    BT.append(fold(lambda X,F_,Y:.0022*np.sin(Y*170+F_*60)*np.exp(-((Y-1.365)/.035)**2),(-.38,.2,1.28),(.38,.42,1.46))); blob(J,'kb_boot',BT,.0045,3400)
    for s in (-1,1): c=np.array([s*.290,.322,1.690]); tb(J,'kb_boottop',[c+np.array([math.cos(a)*.0530,math.sin(a)*.0555,-.004*math.sin(a)]) for a in np.linspace(0,6.283,17)],.0085,8,cap=False); tb(J,'kb_rubber',[(s*.322,.250,1.262),(s*.324,.400,1.264)],.0125,6)
    G_=[ell((.098,.772,1.778),(.026,.036,.027),.012), rcone((.110,.745,1.792),(.100,.775,1.780),.026,.024,.02)]+[rcone((.112-.0125*i,.795,1.790),(.111-.0125*i,.822,1.770),.0090,.0085,.004) for i in range(4)]+[rcone((.111-.0125*i,.822,1.770),(.110-.0125*i,.800,1.752),.0085,.0075,.004) for i in range(4)]+[rcone((.080,.765,1.795),(.072,.800,1.796),.0095,.0080,.006)]
    blob(J,'kb_glove',G_,.0030,2600)
    # 頭：前を見る。鼻・くちびる・あご・耳
    h0=np.array([0,.655,2.215]); q=.10; HRx=[[1,0,0],[0,math.cos(q),math.sin(q)],[0,-math.sin(q),math.cos(q)]]; hp=lambda x,f,y:(x,h0[1]+f*math.cos(q)-y*math.sin(q),h0[2]+f*math.sin(q)+y*math.cos(q))
    SK=[ell(hp(0,-.010,.020),(.078,.098,.098),.03,False,R=HRx), ell(hp(0,.030,-.050),(.056,.062,.068),.04,False,R=HRx), ell(hp(0,.060,-.098),(.026,.024,.020),.03,False,R=HRx), ell(hp(.036,.056,-.036),(.024,.026,.024),.03,R=HRx), rcone(hp(0,.090,-.002),hp(0,.110,-.034),.0095,.0125,.014,1,False), ell(hp(.0085,.100,-.040),(.0085,.0100,.0075),.008,R=HRx),
        ell(hp(0,.088,-.066),(.021,.012,.0062),.007,False,R=HRx), ell(hp(0,.086,-.076),(.018,.012,.0066),.007,False,R=HRx), rcone(hp(0,-.030,-.070),(0,.560,2.090),.052,.056,.03,1,False), ell(hp(.079,-.012,-.010),(.0100,.0190,.0290),.006,R=HRx), ln([hp(-.022,.100,-.0710),hp(.022,.100,-.0710)],.0028,-.0026,False), ell(hp(.032,.088,.004),(.017,.012,.010),.008,True,'sub',R=HRx)]
    blob(J,'kb_skin',SK,.0036,3600)
    # ヘルメット：つば・つなぎ目・ボタン、あごひも、ゴーグル（レンズ・ふち・ベルト）
    HC=[ell(hp(0,-.014,.044),(.092,.114,.080),.02,False,R=HRx), ell(hp(0,.010,.070),(.078,.092,.055),.04,False,R=HRx), ell(hp(0,-.020,-.075),(.3,.3,.058),.010,False,'sub',R=HRx), ell(hp(0,.112,-.012),(.085,.055,.036),.012,False,'sub',R=HRx)]+[ln([hp(0,.12,.08),hp(0,.02,.150),hp(0,-.09,.105),hp(0,-.13,.03)],.0040,.0022,False),ln([hp(.09,.03,.05),hp(.045,.0,.130),hp(0,-.015,.142)],.0040,.0018)]
    P,T,N=blob(J,'kb_cap',HC,.0046,3400); n=9 if LO else 21; V_=[];F=[]
    for i in range(n): a=-1.15+2.3*i/(n-1); d=np.array([math.sin(a),math.cos(a)]); e=max(0,math.cos(a*1.25))**.7; V_+=[hp(d[0]*.090,-.010+d[1]*.112,.024),hp(d[0]*(.092+.012*e),-.010+d[1]*(.114+.058*e),.014-.004*e),hp(d[0]*.090,-.010+d[1]*.112,.018)]
    for i in range(n-1): a=i*3; F+=[[a,a+3,a+4],[a,a+4,a+1],[a+1,a+4,a+5],[a+1,a+5,a+2]]
    F=np.array(F); add(J,'kb_cap',V_,np.r_[F,F[:,::-1]],50); sbp=hp(0,-.010,.120); tb(J,'kb_cap',[sbp,(sbp[0],sbp[1],sbp[2]+.012)],[.016,.012],10)
    gv=[]; gf=[]; m=7 if LO else 17; k=4 if LO else 7
    for i in range(m):
        a=-1.02+2.04*i/(m-1)
        for j in range(k): b=-1+2*j/(k-1); w=.0205*(1-.35*math.exp(-(a/.16)**2)*(b<0)) ; r=.106+.010*math.cos(a*1.3)*math.sqrt(max(0,1-b*b*.8)); gv.append(hp(math.sin(a)*r*.80,math.cos(a)*r*.98-.002,.003+b*w-(.004 if abs(a)>.8 else 0)))
    for i in range(m-1):
        for j in range(k-1): a=i*k+j; gf+=[[a,a+k,a+k+1],[a,a+k+1,a+1]]
    gv=np.array(gv);gf=np.array(gf); t=gl(gv)[gf]; g=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); gf=gf[:,::-1] if g[:,2].sum()>0 else gf; add(J,'kb_goggle',gv,gf,70)
    rim=[gv[i*k] for i in range(m)]+[gv[(m-1)*k+j] for j in range(1,k)]+[gv[i*k+k-1] for i in range(m-2,-1,-1)]+[gv[j] for j in range(k-2,-1,-1)]; tb(J,'kb_rubber',rim,.0042,6)
    tb(J,'kb_rubber',[hp(math.sin(a)*.099,math.cos(a)*.122-.013,.012) for a in np.linspace(.95,6.283-.95,20)],.0065,6)
    for s in (-1,1): tb(J,'kb_rubber',[hp(s*.080,.004,-.010),hp(s*.070,.030,-.066),hp(s*.030,.066,-.112),hp(0,.070,-.117)],.0046,6)
    # 手綱・むち
    for s in (-1,1):
        b=np.array(hd(s*.056,.497,-.036)); a=np.array([s*.098,.80,1.765]); P=[a+(b-a)*t+np.array([s*.046*math.sin(t*math.pi)**.8,0,-.022*math.sin(t*math.pi)]) for t in np.linspace(0,1,12)]; ribbon(J,'kb_leather',P,np.tile([s*1.,0,.1],(12,1)),.014,.0036); a2=np.array([s*.085,.775,1.752]); tb(J,'kb_leather',[a2,(s*.06,.70,1.70),(s*.02,.63,1.685),(0,.62,1.683)],.0045,5)
    tb(J,'kb_whip',[(-.108,.84,1.745),(-.150,.62,1.93),(-.185,.42,2.10)],[.0062,.0046,.0036],8); tb(J,'kb_rubber',[(-.108,.84,1.745),(-.125,.752,1.819)],.0092,8); ribbon(J,'kb_whip',[(-.185,.42,2.10),(-.193,.375,2.14)],[(1,0,0),(1,0,0)],.026,.004)
SILK=[]
MATS={k:dict(c=c,m=m,r=r) for k,(c,m,r) in dict(kb_hoof=((.045,.036,.030),0,.34),kb_eye=((.010,.006,.004),0,.03),kb_hair=((.012,.008,.007),0,.5),kb_muzzle=((.02,.014,.012),0,.5),kb_leather=((.040,.017,.009),0,.36),kb_steel=((.72,.74,.78),1,.2),kb_trim=((.012,.022,.09),0,.6),kb_pad=((.86,.86,.84),0,.92),kb_cap=((1,1,1),0,.24),kb_pants=((.88,.87,.84),0,.6),kb_boot=((.008,.008,.009),0,.16),kb_boottop=((.20,.08,.025),0,.4),kb_skin=((.48,.25,.155),0,.5),kb_goggle=((.012,.016,.024),.6,.04),kb_rubber=((.012,.012,.013),0,.7),kb_glove=((.80,.79,.76),0,.55),kb_whip=((.02,.02,.022),0,.35)).items()}
def append(fn,out,P,T,N,W,names,M):
    """書き出した .glb に、骨で曲がる皮・勝負服・ゼッケンを足す"""
    b=open(fn,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); buf=bytearray(b[28+n:]); idx={o['name']:i for i,o in enumerate(g['nodes'])}
    def acc(a,ct,ty,norm=False,mm=False,t=34962):
        while len(buf)%4: buf.append(0)
        d=a.tobytes(); v=dict(buffer=0,byteOffset=len(buf),byteLength=len(d)); 
        if t: v['target']=t
        g['bufferViews'].append(v); buf.extend(d); q=dict(bufferView=len(g['bufferViews'])-1,componentType=ct,count=len(a),type=ty)
        if norm: q['normalized']=True
        if mm: q['min']=a.min(0).tolist(); q['max']=a.max(0).tolist()
        g['accessors'].append(q); return len(g['accessors'])-1
    def mat(nm,c,r,m=0): g['materials'].append(dict(name=nm,pbrMetallicRoughness=dict(baseColorFactor=[*c,1],roughnessFactor=r,metallicFactor=m))); return len(g['materials'])-1
    f4=np.float32; o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); m8=lambda M:np.clip(M*255+.5,0,255).astype(np.uint8)
    base=dict(POSITION=acc(gl(P).astype(f4),5126,'VEC3',mm=True),NORMAL=acc(gl(N).astype(f4),5126,'VEC3'),_MASK=acc(m8(M),5121,'VEC4',True)); sk=dict(base,JOINTS_0=acc(o.astype(np.uint8),5121,'VEC4'),WEIGHTS_0=acc(w.astype(f4),5126,'VEC4'))
    ib=np.tile(np.eye(4,dtype=f4),(len(names),1,1)); 
    for i,nm in enumerate(names): ib[i,3,:3]=-NP[nm]
    g['skins']=[dict(joints=[idx[k] for k in names],inverseBindMatrices=acc(ib.reshape(-1,16),5126,'MAT4',t=None),skeleton=idx[ROOT])]; g['meshes'].append(dict(name='kb_skin_m',primitives=[dict(attributes=sk,indices=acc(T.astype(np.uint32).reshape(-1),5125,'SCALAR',t=34963),material=mat('kb_coat',(.147,.042,.013),.42))])); g['nodes'].append(dict(name='kb_hide',mesh=len(g['meshes'])-1,skin=0)); g['nodes'][idx[ROOT]].setdefault('children',[]).append(len(g['nodes'])-1)
    for P,T,N,M in SILK: g['meshes'].append(dict(name='kb_silk_m',primitives=[dict(attributes=dict(POSITION=acc((gl(P)-NP['kb_jockey']).astype(f4),5126,'VEC3',mm=True),NORMAL=acc(gl(N).astype(f4),5126,'VEC3'),_MASK=acc(m8(M),5121,'VEC4',True)),indices=acc(T.astype(np.uint32).reshape(-1),5125,'SCALAR',t=34963),material=mat('kb_silk',(.6,.01,.01),.4))])); g['nodes'].append(dict(name='kb_silkbody',mesh=len(g['meshes'])-1)); g['nodes'][idx['kb_jockey']].setdefault('children',[]).append(len(g['nodes'])-1)
    PR=[]; mc=mat('kb_numcloth',(1,1,1),.8); g['materials'][mc]['doubleSided']=True
    for P,T,uv in NUM:
        t=P[T]; fn_=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); nn=np.zeros_like(P); [np.add.at(nn,T[:,i],fn_) for i in range(3)]; nn/=np.linalg.norm(nn,axis=1,keepdims=True); PR.append(dict(attributes=dict(POSITION=acc(P.astype(f4),5126,'VEC3',mm=True),NORMAL=acc(nn.astype(f4),5126,'VEC3'),TEXCOORD_0=acc(uv.astype(f4),5126,'VEC2')),indices=acc(T.astype(np.uint32).reshape(-1),5125,'SCALAR',t=34963),material=mc))
    g['meshes'].append(dict(name='kb_num_m',primitives=PR)); g['nodes'].append(dict(name='kb_numside',mesh=len(g['meshes'])-1)); g['nodes'][idx['kb_tackg']].setdefault('children',[]).append(len(g['nodes'])-1)
    while len(buf)%4: buf.append(0)
    g['buffers'][0]['byteLength']=len(buf); js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x4E4942)+bytes(buf)); tr=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives']); print(out,'tris',tr,len(buf)//1024,'KB')
if __name__=='__main__':
    NODEOF[TK]=ROOT
    S=skin(); print('skin',flush=True)
    for t,sx,fr in (('fl',1,1),('fr',-1,1),('hl',1,0),('hr',-1,0)): hoof('kb_fet_'+t,sx*.135,.675 if fr else -.645)
    eyes(); mane(); tail(); print('hair',flush=True); cloth(); tack(); bridle(); print('tack',flush=True); jockey()
    if LO: SILK[:]=SILK
    tree=[(n,PAR[n],tuple(NP[n]-(NP[PAR[n]] if PAR[n] else 0))) for n in J0]+[(TK,ROOT,(0,0,0))]; F0='/home/claude/gear/kbh_raw.glb'; export(F0,tree,MATS,L=.3,wear=0,ao=not LO)
    append(F0.replace('_raw','_lite_raw') if LO else F0,'/tmp/'+ROOT+'.glb',*S)
