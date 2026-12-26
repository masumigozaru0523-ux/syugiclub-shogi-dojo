"""サッカー選手の体。体・ユニフォーム・ショーツ・髪を別々の立体で作り、骨の重みをつけて 1 つのファイルに焼く。
座標は (x 横, f 前, y 上)、身長 1.80 m、腕は斜め 45 度。書き出しは three.js 向き（x, y, z=前）"""
import sys; sys.path.insert(0,'/home/claude/gear')
from sdf import *
import struct, json
rng=np.random.RandomState(3)
SH=np.array((.178,-.012,1.448)); AD=np.array((.7071,0,-.7071)); L1,L2=.285,.255
arm=lambda t,df=0,du=0:tuple(SH+AD*t+np.array((.7071*du,df,.7071*du)))
HIP=np.array((.092,0,.945)); KN=(.098,.004,.505); AN=(.100,-.022,.095)
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---------------- 体 ----------------
B=[ # 首と頭
 rcone((0,-.030,1.44),(0,-.004,1.60),.062,.054,.04,sym=False),
 rcone((.05,-.030,1.47),(.13,-.025,1.452),.040,.030,.05),
 ell((0,-.012,1.715),(.0765,.0960,.0900),.03,False), ell((0,-.045,1.695),(.0720,.0640,.0760),.03,False),
 ell((0,.030,1.650),(.0600,.0600,.0640),.035,False), ell((0,.050,1.598),(.0330,.0360,.0200),.030,False), rcone((.050,.004,1.632),(.018,.066,1.596),.0165,.0150,.025),
 ell((.040,.058,1.664),(.0220,.0200,.0150),.020), rcone((.012,.086,1.712),(.044,.066,1.711),.0085,.0090,.016),
 ell((.0305,.0880,1.6935),(.0170,.0130,.0110),.012,op='sub'), ell((.0305,.0655,1.6930),(.0150,.0150,.0140),.004),
 rcone((0,.083,1.706),(0,.108,1.668),.0085,.0110,.012,sym=False), ell((.0105,.096,1.664),(.0085,.0100,.0070),.007),
 ell((0,.083,1.641),(.0230,.0120,.0068),.006,False), ell((0,.081,1.631),(.0200,.0120,.0072),.006,False), line([(0,.098,1.6362),(.012,.095,1.6364),(.023,.086,1.6360)],.0024,-.0040),
 ell((.0790,-.012,1.684),(.0085,.0190,.0320),.006), ell((.0850,-.006,1.688),(.0060,.0095,.0180),.004,op='sub'),
 # 腕：肩、上腕、ひじ、前腕、手
 rcone(arm(-.01),arm(.10),.060,.050,.04), rcone(arm(.06,.012),arm(.24,.006),.0480,.0385,.03), rcone(arm(.10,-.020),arm(.25,-.014),.0400,.0350,.03), rcone(arm(.25),arm(.32),.0375,.0400,.03), rcone(arm(.30,.004),arm(.52),.0420,.0262,.03),
 rcone(arm(.53),arm(.585,.002),.0270,.0330,.02), ell(arm(.605,.004),(.030,.040,.030),.02), rcone(arm(.600,.034),arm(.650,.050,-.012),.0130,.0100,.012), rcone(arm(.630,.026),arm(.690,.022,-.030),.0110,.0085,.007), rcone(arm(.632,.006),arm(.696,.004,-.034),.0112,.0086,.007), rcone(arm(.630,-.013),arm(.690,-.014,-.032),.0108,.0084,.007), rcone(arm(.622,-.030),arm(.672,-.033,-.026),.0098,.0076,.007),
 # 胴（服の下）
 rcone((0,-.01,1.05),(0,-.01,1.36),.115,.135,.05,sx=1.15,sym=False),
 # 脚：もも、ひざ、すね当てとふくらはぎ（ソックス）
 rcone((.094,.010,.90),(.098,.016,.58),.0870,.0620,.04), rcone((.100,-.022,.88),(.098,-.018,.58),.0740,.0500,.04), rcone((.070,.018,.66),(.080,.022,.56),.0380,.0330,.03), ell((.098,.026,.510),(.0430,.0400,.0480),.025), rcone(KN,(.100,.000,.42),.0500,.0500,.03),
 rcone((.100,.010,.44),(.100,-.004,.14),.0430,.0310,.03), rcone((.104,-.034,.40),(.102,-.030,.26),.0545,.0350,.04), rcone((.084,-.026,.37),(.092,-.024,.27),.0390,.0300,.03), rcone((.100,.022,.39),(.100,.010,.17),.0300,.0260,.02), rcone((.100,-.018,.17),(.100,-.024,.085),.0330,.0360,.02),
 # スパイク
 ell((.100,-.050,.052),(.0340,.0420,.0400),.02), rcone((.100,-.030,.062),(.104,.090,.044),.0380,.0330,.03), ell((.106,.128,.036),(.0430,.0640,.0270),.02), ell((.100,.000,.090),(.0300,.0480,.0260),.02), rcone((.100,-.062,.018),(.107,.150,.016),.0330,.0360,.012,sx=1.0),
 rcone((.075,.10,.012),(.075,.10,-.004),.0070,.0060,.003), rcone((.136,.09,.012),(.136,.09,-.004),.0070,.0060,.003), rcone((.106,.155,.012),(.106,.155,-.004),.0070,.0060,.003), rcone((.082,-.062,.012),(.082,-.062,-.004),.0070,.0060,.003), rcone((.120,-.062,.012),(.120,-.062,-.004),.0070,.0060,.003),
]
# 靴底を平らに・かかとの下を切る
SOLE=[Prim('el',.004,False,c=V(0,0,-.40),r=V(.6,.6,.398),op='sub',R=None,lo=V(-.3,-.3,-.05),hi=V(.3,.35,.03))]
def noise(X,F,Y,s,seed):
    r=np.random.RandomState(seed); o=0
    for i in range(5): k=r.normal(size=3)*s; o=o+np.sin(k[0]*X+k[1]*F+k[2]*Y+r.rand()*6.28)
    return o/5
# ---------------- ユニフォーム ----------------
def fsh(X,F,Y):
    ax=np.abs(X); t=(ax-SH[0])*AD[0]+(Y-SH[2])*AD[2]; s=np.exp(-((t-.10)/.09)**2)*ss(ax,.15,.22); w=ss(Y,1.30,.95)
    q=np.sin(Y*62+np.sin(X*17+1)*1.7+F*12)*.0022*w+noise(X,F,Y,30,5)*.0040*w+np.sin(X*46*np.sign(F+1e-6)+Y*21+np.sin(Y*13)*2)*.0030*w; q=q+np.sin(t*95+F*26+X*3)*.0024*s
    pit=np.exp(-((ax-.150)/.05)**2-((Y-1.30)/.09)**2); return q+np.sin((ax*.75+Y)*88)*.0030*pit
SHIRT=[ rcone((0,.010,1.395),(0,.000,1.10),.132,.120,.05,sx=1.28,sym=False), rcone((0,.004,1.12),(0,.000,.885),.124,.138,.05,sx=1.30,sym=False),
 rcone((.060,.022,1.385),(.075,.028,1.330),.090,.080,.05), rcone((.075,-.045,1.42),(.080,-.040,1.28),.075,.080,.05), rcone((.03,-.026,1.470),(.165,-.016,1.446),.062,.066,.045), rcone(arm(-.01),arm(.13),.0700,.0660,.045), rcone(arm(.12),arm(.205),.0660,.0690,.02),
 rcone((0,-.026,1.485),(0,-.018,1.520),.066,.064,.012,sym=False),
 ell(arm(.262),(.070,.090,.070),.004,op='sub'), ell((0,.0,.68),(.4,.4,.175),.006,False,op='sub'), ell((0,.012,1.585),(.064,.082,.074),.004,False,op='sub'), fold(fsh,(-.45,-.25,.84),(.45,.25,1.52)) ]
def fso(X,F,Y): w=ss(Y,.98,.72); a=np.arctan2(F,np.abs(X)-.10); return np.sin(a*5+Y*9)*.0055*w+noise(X,F,Y,32,9)*.004*w+np.sin(Y*70+a*2)*.0015
SHORT=[ rcone((0,-.004,1.00),(0,-.006,.90),.098,.108,.05,sx=1.30,sym=False), rcone((.088,-.004,.90),(.112,.000,.655),.100,.099,.05), ell((.062,-.046,.86),(.080,.080,.080),.05), ell((.115,0,.44),(.22,.24,.200),.005,op='sub'), ell((0,0,.40),(.012,.3,.42),.02,False,op='sub'), fold(fso,(-.35,-.25,.55),(.35,.25,1.05)) ]
# ---------------- 髪（頭の丸みに沿う殻。6 種類） ----------------
def scalp(o,cut): return [ell((0,-.014,1.716),(.0790+o,.0985+o,.0925+o),.02,False),ell((0,-.048,1.696),(.0750+o,.0660+o,.0790+o),.02,False)]+cut
FACE=lambda k=.012:[ell((0,.098,1.660),(.078,.060,.080),k,False,op='sub'),ell((.092,.030,1.630),(.034,.040,.066),k,op='sub'),ell((0,.02,1.55),(.12,.12,.085),k,False,op='sub')]
bump=lambda s,a,seed:fold(lambda X,F,Y:noise(X,F,Y,s,seed)*a,(-.2,-.25,1.5),(.2,.2,1.95))
HAIR={'crop':scalp(.002,FACE())+[ell((0,.030,1.790),(.060,.052,.018),.02,False),bump(130,.0040,1)],
 'fade':scalp(-.0015,FACE())+[rcone((-.03,.052,1.797),(-.02,-.060,1.808),.030,.034,.02,sym=False),rcone((.03,.052,1.797),(.02,-.060,1.808),.030,.034,.02,sym=False),fold(lambda X,F,Y:np.sin(X*230+F*60)*.0028*ss(Y,1.77,1.79),(-.2,-.2,1.7),(.2,.2,1.9))],
 'side':scalp(.004,FACE())+[rcone((-.045,.062,1.782),(.040,.072,1.800),.022,.027,.02,sym=False),rcone((.045,.055,1.790),(.055,-.050,1.790),.026,.026,.02,sym=False),rcone((-.04,.040,1.795),(-.035,-.05,1.798),.024,.024,.02,sym=False),fold(lambda X,F,Y:np.sin(X*70-F*150+Y*40)*.0032,(-.2,-.25,1.5),(.2,.2,1.95))],
 'curl':scalp(.016,FACE())+[bump(150,.0130,4),bump(260,.0060,8)],
 'long':scalp(.007,FACE())+[rcone((.060,-.050,1.690),(.050,-.070,1.560),.034,.026,.03),rcone((0,-.090,1.700),(0,-.086,1.545),.044,.034,.03,sym=False),rcone((-.030,.058,1.795),(.030,.058,1.795),.020,.020,.02,sym=False),fold(lambda X,F,Y:np.sin(X*170+np.sin(Y*22)*1.4+F*30)*.0032,(-.2,-.25,1.5),(.2,.2,1.95))],
 'tail':scalp(.003,FACE())+[ell((0,-.128,1.760),(.030,.030,.030),.012,False),rcone((0,-.140,1.750),(0,-.165,1.660),.026,.012,.02,sym=False),fold(lambda X,F,Y:np.sin(X*160+Y*40*np.sign(X))*.0024,(-.2,-.25,1.5),(.2,.2,1.95))],
 'spike':scalp(.003,FACE())+[rcone((x,f,1.785),(x*1.25,f*1.1+.012,1.785+h),.019,.004,.014,sym=False) for x,f,h in [(-.045,.045,.040),(-.015,.066,.046),(.018,.064,.050),(.046,.040,.040),(-.050,0,.044),(-.018,.02,.056),(.018,.02,.056),(.050,0,.044),(-.045,-.045,.038),(-.012,-.03,.052),(.022,-.03,.050),(.045,-.045,.036),(0,-.075,.036)]]+[bump(120,.003,2)]}
BONES=['pelvis','spine','chest','neck','head','clL','uaL','faL','haL','clR','uaR','faR','haR','thL','shL','foL','toL','thR','shR','foR','toR']; ix={n:i for i,n in enumerate(BONES)}
def weights(P,part):
    x,f,y=P.T; n=len(P); W=np.zeros((n,len(BONES))); ax=np.abs(x); side=np.where(x>=0,1,0)   # x>0 は L（three で前が +z のとき左手側）
    t=(ax-SH[0])*AD[0]+(y-SH[2])*AD[2]; off=np.abs((ax-SH[0])*.7071+(y-SH[2])*.7071)
    if part=='hair': W[:,ix['head']]=1; return W
    if part=='short': isarm=np.zeros(n,bool)
    else: isarm=(t>-.10)&(off<.125)&(ax>.10)&(y>.86)&((t>.02)|(y>1.33))&~((ax<.21)&(y<1.22))
    ua=np.where(isarm,ss(t,-.055,.075),0); 
    # 胴の縦
    sp=ss(y,.98,1.12); ch=ss(y,1.14,1.30); nk=ss(y-.10*np.clip(f,-.1,.1),1.475,1.535)*(ax<.12); hd=ss(y-.25*np.clip(-f,-.1,.1)*0+f*.55,1.575,1.630)*(ax<.13)*(y>1.5)
    base=np.zeros((n,5)); base[:,0]=1-sp; base[:,1]=sp*(1-ch); base[:,2]=ch*(1-nk); base[:,3]=ch*nk*(1-hd); base[:,4]=ch*nk*hd
    cl=ss(ax,.05,.13)*ss(y,1.36,1.43)*(1-nk)*.7
    for s,q in ((1,'L'),(0,'R')):
        m=(side==s); fa=ss(t,L1-.045,L1+.045); ha=ss(t,L1+L2-.028,L1+L2+.022); A=ua*m
        W[:,ix['ua'+q]]+=A*(1-fa); W[:,ix['fa'+q]]+=A*fa*(1-ha); W[:,ix['ha'+q]]+=A*fa*ha
        W[:,ix['cl'+q]]+=(1-ua)*m*cl
    rest=(1-ua)*(1-cl); 
    # 脚
    lg=1-ss(y,.80 if part!='short' else .78,1.00) if part!='shirt' else (1-ss(y,.86,.97))*.30*ss(np.abs(f)+ax*.6,.05,.12)
    lg=np.where(isarm,0,lg); sL=ss(x,-.035,.035) if part!='body' else (x>=0).astype(float)
    for q,wq in (('L',sL),('R',1-sL)):
        kn=1-ss(y,.455,.555); an=1-ss(y+f*.25*0,.075,.125); an=np.maximum(an,(f>.05)*(y<.14)); to=ss(f,.085,.125)*(y<.13)
        a=rest*lg*wq; W[:,ix['th'+q]]+=a*(1-kn); W[:,ix['sh'+q]]+=a*kn*(1-an); W[:,ix['fo'+q]]+=a*kn*an*(1-to); W[:,ix['to'+q]]+=a*kn*an*to
    for j,b in enumerate(('pelvis','spine','chest','neck','head')): W[:,ix[b]]+=rest*(1-lg)*base[:,j]
    return W/W.sum(1,keepdims=True)
def smooth(P,T,W,it=3):
    n=len(P); a=np.r_[T[:,0],T[:,1],T[:,2]]; b=np.r_[T[:,1],T[:,2],T[:,0]]
    from scipy.sparse import coo_matrix; M=coo_matrix((np.ones(len(a)*2),(np.r_[a,b],np.r_[b,a])),shape=(n,n)).tocsr(); M.data[:]=1; d=np.asarray(M.sum(1)).ravel()
    for _ in range(it): W=W*.5+(M@W)/d[:,None]*.5
    return W
ALL=B+SOLE+SHIRT[:8]
def cull(P,T,N):
    ax=np.abs(P[:,0]); t=(ax-SH[0])*AD[0]+(P[:,2]-SH[2])*AD[2]; hid=((P[:,2]>.705)&(P[:,2]<1.475)&~((t>.12)&(ax>.24)))
    hi2=((P[:,2]>.77)&(P[:,2]<1.475)&~((t>.10)&(ax>.225))); T=T[~(hid[T].all(1)|hi2[T].any(1))]; u,iv=np.unique(T,return_inverse=True); return P[u],iv.reshape(-1,3),N[u]
def join(L):
    n=0;o=[[],[],[]]
    for P,T,N in L: o[0].append(P);o[1].append(T+n);o[2].append(N);n+=len(P)
    return [np.concatenate(q) for q in o]
def part(name,prims,lo,hi,h,tgt,keep=None):
    if name=='body': hd,bd=tgt; P,T,N=join([mesh(prims,(-.13,-.16,1.505),(.13,.16,1.86),.0036,hd), cull(*mesh(prims,lo,(hi[0],hi[1],1.525),h,bd))]); print('body',len(T))
    else: P,T,N=mesh(prims,lo,hi,h,tgt)
    a=ao(prims,P,N); W=smooth(P,T,weights(P,name)) if name!='hair' else weights(P,name); return P,T,N,a,W
def keepb(P): return np.where(P[:,2]>1.55,np.where(P[:,1]>.03,1.,.45),np.where((np.abs(P[:,0])>.55),.55,np.where(P[:,2]<.12,.35,.12)))
out=open('/home/claude/tscheck/public/games/soccer/body.bin','wb') if len(sys.argv)<2 else open(sys.argv[1],'wb'); H={'bones':BONES,'parts':{}}; off=0
def put(name,D):
    global off
    P,T,N,a,W=D; n=len(P); o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w=w/w.sum(1,keepdims=True); w8=np.round(w*255).astype(int); w8[:,0]+=255-w8.sum(1)
    b=np.round(P[:,[0,2,1]]*10000).astype('<i2').tobytes()
    if n%2: b+=b'\0\0'
    nn=np.c_[N[:,[0,2,1]]*127,a*127].round().astype('i1').tobytes(); b+=nn+o.astype('u1').tobytes()+w8.astype('u1').tobytes()+T[:,[0,2,1]].astype('<u2').tobytes()
    while len(b)%4: b+=b'\0'
    H['parts'][name]=[n,len(T)*3,off]; out.write(b); off+=len(b)
q=.0045
LO,HI=(-.75,-.13,-.012),(.75,.24,1.86)
for lod,(nb,ns,no,nh) in enumerate([((1900,5600),1700,1000,900),((420,1500),640,360,240),((110,460),220,140,70)]):
    put(f'body{lod}',part('body',B+SOLE,LO,HI,.0042 if lod==0 else .006,nb)); put(f'shirt{lod}',part('shirt',SHIRT,(-.46,-.24,.84),(.46,.24,1.56),.006,ns)); put(f'short{lod}',part('short',SHORT,(-.34,-.24,.56),(.34,.24,1.06),.006,no))
    for k,h in HAIR.items(): put(f'{k}{lod}',part('hair',h,(-.15,-.24,1.50),(.15,.15,1.90),.004,nh))
out.close(); json.dump(H,open(out.name.replace('.bin','.json'),'w'),separators=(',',':')); print(off,H['parts'])
