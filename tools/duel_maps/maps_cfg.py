CFG={}
CFG['alley']=dict(pre='''
CF.remap.update(floor='wet',trim='plaster',dark='plain'); CF.sky=1.05; CF.sun=.8; CF.neon=2.2; CF.lamp=.10; HEX['_win']=1
''',post='''
def H(it,a,b,d,k):
    if a is None: return it['k']=='text'
    n=it['m']; z=max(abs(a[2]),abs(b[2]))
    if n.startswith('dark') and min(d)<.1 and d[1]>1.7 and a[1]>2.5: return True
    if z>13.5 and d[1]<1. and d[2]<.06 and 1.4<a[1]<1.7: return True
    if n in('white','teamA') and abs(d[1]-1.95)<.01: vending(a,b,T('e8e6e2') if n=='white' else T('c8323a')); return True
    if n=='white' and abs(d[1]-.6)<.01 and z>13.7: aircon((a[0]+b[0])/2,a[1],(a[2]+b[2])/2,.9,.6,.5,math.pi if a[2]>0 else 0); return True
    if n=='dark' and abs(d[1]-1.6)<.01 and d[2]<.06 :
        with at((a[0]+b[0])/2,0,(a[2]+b[2])/2+(-.03 if it['s']>0 else .03),math.pi if it['s']>0 else 0): shopfront(5.6,2.35,.03,1,'2a5a8a','ffe2b0','コンビニ 実戦')
        return True
    if n in('neonW',) and d[1]<.2: return neonbox(a,b,n,2.4) or True
    if n=='neonC' or n=='neonP': return False
CF.hook=H; CF.rawhook=lambda o,l,n,lo,hi: l!='b'
def X():
    B_=[(-22,-14,7.5,'居酒屋 麻'),(-14,-6.5,5.2,'カラオケ'),(-6.5,1,8.5,'ラーメン'),(1,8,6.2,'薬局'),(8,14.5,9.2,'BAR 月光'),(14.5,22,5.8,'将棋クラブ')]; AC=['b8322a','6a2a8a','c8541a','1a7a5a','a81a5a','2a4a9a']; LI=['ffc878','d8a0ff','ffd890','e0ffe8','ff9ac0','ffe8c0']
    for i,(xa,xb,h,nm) in enumerate(B_):
        with at((xa+xb)/2,0,13.8,math.pi):
            w=xb-xa; shopfront(w-1.1,2.4,.02,[0,1,0,1,0,1][i],AC[i],LI[i],nm); L=GL(LI[i]); 
            if i in(0,2): noren(w*.36,.62,T(AC[i]),2.38,.30); 
            if i in(1,4): awn(w-1.4,.62,2.72,.04,T(AC[i]),T('ece6da'))
            if i in(0,2,5):
                for q in (-1,1): lantern(q*(w/2-.75),2.05,.32,'ff5a30' if i!=5 else 'fff0d0',1.15)
            if h>6: 
                c=[ 'ff4a3a','','ffc030','','ff4ab0',''][i] or '40e0ff'; sgn=-1 if i%2 else 1
                sign({0:'酒',2:'麺',4:'BAR'}.get(i,'薬'),.85,2.3 if i!=4 else 1.0,sgn*(w/2-.9),h-2.2,.36,0,(.02,.02,.03),GL(c,1.1),glow='text',size=.72 if i!=4 else .38); tube('plain',[(sgn*(w/2-.9),h-1.2,0),(sgn*(w/2-.9),h-1.2,.3)],.03,5,T('2a2a2e'))
                q=sgn*(w/2-.9); hh=1.2 if i!=4 else .55; ntube([(q-.48,h-2.2-hh,.40),(q+.48,h-2.2-hh,.40),(q+.48,h-2.2+hh,.40),(q-.48,h-2.2+hh,.40),(q-.48,h-2.2-hh,.40)],GL(c,1.1),.02,.10)
            pipes(-w/2+.12,.1,h-.3,.0); binb(w/2-.35,.34,0,['3a5a86','6a6e72','2f6a4a'][i%3],.8)
            if i%2==0: [beercrate(-w/2+.62,.31*q,.26,.05*q,'e8b020' if q%2 else 'c8342c') for q in range(3)]
            else: pot(-w/2+.5,.3,.85); pot(-w/2+1.0,.28,.65,'4a6a8a')
            for q in range(3): poster(w/2-.9-q*.5,1.25,.4,.56,.20 if q==9 else .19,['f4e2c0','e8483a','3a6ad0'][q],['c8322a','ffe08a','f4f4f4'][q],i*3+q) if i in(1,3,5) else None
    for x,z in ((-16.4,2.6),(-9.0,-2.2),(-2.6,6.0),(-19,-7),(-12.6,9.2)): puddle(x,z,rnd(.7,1.5),rnd(.4,.9),int(x*9))
    manhole(-9.6,1.2); manhole(-3.2,-5.2,.28); bike(-10.3,-13.25,.12); bike(-9.0,-13.3,-.05,'2a6ac0')
    for k in range(10): x=-20+k*4.4; lantern(x,3.75-.18*math.sin(k),9.0,'ff4a2c' if k%2 else 'ffb42a',1.25,l=.28)
    wirep((-22,4.4,9),(22,4.4,9),.25); 
    for z,y in ((13.0,6.6),(12.6,6.2),(6,7.4)): wirep((-22,y,z),(22,y-.3,z-1.5),.9,.014)
    for q in (-15,-3.4,9.5): wirep((q,6.2,13.7),(q+2.5,5.9,-13.7),1.1,.016)
    with at(0,0,0): sign('交番',1.5,.5,0,2.28,1.17,0,GL('10204a'),GL('ffffff',1.1),glow='text'); sphere('neon',(-1.55,2.35,1.3),.13,10,GL('ff3a2a',1.2)); lamp((-1.55,2.3,1.6),mul(lin('ff3a2a'),.3),.15); poster(1.35,1.45,.5,.7,1.14,'f4f0e4','3a5ad0',4); glow(-.45,.45,.1,2.0,1.125,GL('dfe8ff',.7),.10); rbox('metal',-.02,.02,.05,2.0,1.11,1.15,bev=0,col=T('6a7078'))
    with at(-19.4,0,-9.35): [leafball(q*.62-1.1+1.9,1.35,0,.36,8,(.8,.9,.8)) for q in range(5)]
    with at(-7.7,0,-8.2,math.pi/2): [poster(-2.2+q*1.05,1.25+.08*(q%2),.72,1.0,.34,['f0d8a0','2a3a6a','e85a4a','f4f0e8','2f7a5a'][q],['c83a2a','ffd060','fff','d83a5a','f4e8c0'][q].replace('fff','ffffff') if q==2 else ['c83a2a','ffd060','ffffff','d83a5a','f4e8c0'][q],q) for q in range(5)]
    with at(-13,3.35,8.4): aircon(-2.3,0,-2.2,1.0,.8,.5,0); aircon(-2.3,0,-1.2,1.0,.8,.5,0)
CF.extra=lambda: both(X)
''')
CFG['temple']=dict(pre='''
CF.remap.update(wall='block',stone='conc',dark='rock'); CF.skipraw={'leaf','wood'}; CF.sky=.55; CF.col=dict(stone='d9bd94',wall='c9a87c',sand='e2c79c',dark='7a5a40'); CF.base='a8845a'
''',post='''
def H(it,a,b,d,k):
    n=it['m']
    if a is None:
        if it['k']=='cylv' and n=='stone':
            (x,z),r,(y0,y1)=it['p'],it['r'],it['y']; c=tint(n); m=36 if not LITE else 20; ys=seg(.55,max(y1-(.55 if y1>4 else .05),.6),.7); P=[];N=[];U=[]
            for y in ys:
                q=r*(.90-.06*y/4.2); 
                for i in range(m+1): t=6.28319*i/m; f=1-.075*(i%3==0); g=1 if y1>4 or y<ys[-1]-.1 else 1; P.append((x+q*f*math.cos(t),y+(0 if y1>4 or y<ys[-1] else .22*math.sin(t*2+x)),z+q*f*math.sin(t)));N.append((math.cos(t),0,math.sin(t)));U.append((t*r/2.4,-y/2.4))
            grid('conc',P,N,U,m,len(ys)-1,mul(c,1.08)); lathe('conc',[(0,.28),(r*1.18,.28),(r*1.24,.36),(r*1.18,.44),(r*1.02,.48),(r*1.05,.56),(r*.9,.6)],24,c,cx=x,cz=z)
            if y1>4: lathe('conc',[(r*.84,y1-.6),(r*.95,y1-.52),(r*.86,y1-.46),(r*1.0,y1-.2),(r*1.3,y1-.05),(r*1.3,y1),(0,y1)],24,c,cx=x,cz=z); [leafless(x,y1-.3,z,r,t) for t in range(0)]
            else: add('conc',[(x,y1-.05,z)]+[(x+r*.86*math.cos(6.283*i/12),y1-.05+.22*math.sin(12.566*i/12+x),z+r*.86*math.sin(6.283*i/12)) for i in range(12)],[(0,1,0)]*13,[(0,0)]*13,sum([[0,i+1,(i+1)%12+1] for i in range(12)],[]),mul(c,1.15))
            return True
        return
    if n.startswith('team') and d[2]<.1:
        c=tint(n); P=[];N=[];U=[]; z=a[2] if a[2]>0 else b[2]; s=-1 if z>0 else 1
        for j in range(9):
            for i in range(9): x=a[0]+d[0]*i/8; P.append((x,b[1]-d[1]*j/8-(.25*(1-abs(i-4)/4) if j==8 else 0),z+s*(.08+.04*math.sin(i*1.4+j*.5)*j/8)));N.append((.3*math.cos(i*1.4),0,s));U.append((i*.2,j*.4))
        grid('cloth',P,N,U,8,8,c); g=T('e8c050'); mx=(a[0]+b[0])/2
        for y in (b[1]-.35,b[1]-2.2): rbox('cloth',a[0]+.02,b[0]-.02,y,y+.1,min(z+s*.10,z+s*.13),max(z+s*.10,z+s*.13),bev=0,col=g)
        with at(mx,b[1]-1.25,z+s*.14,0 if s>0 else math.pi): lathe_disc(.34,g,'plain'); lathe_disc(0.0001,g); bigtext('金' if n=='teamA' else '王',.42,0,0,.012,0,T('5a2a1a'),depth=.004)
        rbox('wood',a[0]-.15,b[0]+.15,b[1],b[1]+.08,min(z,z+s*.12),max(z,z+s*.12),bev=.02,col=T('6a4a2a')); return True
    if n=='gold': 
        lathe('chrome',[(0,3.0),(.6,3.0),(.6,3.12),(.42,3.16),(.36,3.36),(.5,3.42),(.5,3.5),(0,3.5)],8,T('f0b838')); sphere('neon',(0,3.86,0),.24,16,GL('ffe08a',1.1)); lamp((0,3.9,0),mul(lin('ffd070'),.6),.3)
        with at(0,3.86,0): torus('chrome',.40,.03,24,8,T('f0c040'))
        return True
CF.hook=H; CF.rawhook=lambda o,l,n,lo,hi: l=='n' or (l=='a')
def X():
    for i,(x,z) in enumerate(((-20.5,6.2),(-14,-12.6),(-8,12.4),(-21,-13),(-20.6,13.2))): palm(x,z,[6.2,5.4,6.8,7.4,5.9][i],.6,i)
    for x,z in ((-6.2,5.0),(-6.2,-5.0)): torch(x,1.08,z)
    r=random.Random(5)
    for i in range(22 if LITE else 46): x,z=r.uniform(-21,0),r.choice((-1,1))*r.uniform(9,13.4); s=r.uniform(.06,.2); boulder(x,s*.3,z,s,(1.2,.8,1),T(r.choice(('c0986a','a8805a','d0ac80'))),'stone',seed=i)
    for i,(x,z) in enumerate(((-17.4,-1.7),(-17.35,1.9),(-13.05,4.7),(-5.6,-11.9),(-9.2,-11.9))):
        lathe('plaster',[(0,0),(.15,0),(.27,.25),(.29,.42),(.18,.62),(.13,.70),(.17,.78),(.14,.79),(.10,.70),(0,.68)],16,T(('a8583a','c8744a','8a4a34')[i%3]),cx=x,cz=z); lathe('plaster',[(.292,.36),(.296,.40),(.292,.44)],16,T('f0dcb0'),cx=x,cz=z)
    for x0,x1,h in ((-22,-10,6.0),(-10,-2,4.5),(-2,10,7.5),(10,22,5.0)):     # 壁の絵文字ふうの彫り（オリジナルの模様）
        for k in range(int((x1-x0)/1.0)):
            x=x0+.5+k; y=1.2+.0
            if (x-x0-1.5)%3<.8 or abs(abs(x)-6)<1. or abs(abs(x)-18)<1.: continue
            for q in range(int((h-2)/1.1)):
                t=r.randrange(5)
                with at(x,y+q*1.1,13.79,math.pi):
                    c=T('8a5f3a')
                    if t==0: torus('stone',.2,.03,14,6,c)
                    elif t==1: [rbox('stone',-.25,.25,-.2+i*.16,-.14+i*.16,-.01,.03,bev=0,col=c,skip='z') for i in range(3)]
                    elif t==2: tube('stone',[(-.26,-.22,0),(0,.26,0),(.26,-.22,0),(-.26,-.22,0)],.03,5,c)
                    elif t==3: tube('stone',[(-.28+.07*i,.12*math.sin(i*1.4),0) for i in range(9)],.03,5,c)
                    else: rbox('stone',-.05,.05,-.25,.25,-.01,.03,bev=0,col=c,skip='z'); rbox('stone',-.2,.2,.06,.14,-.01,.03,bev=0,col=c,skip='z')
    for x,z in ((-10.1,-10.3),(-5.9,-10.3)): 
        with at(x,3.95,z): torus('plain',.24,.05,16,6,T('d8a840'))
    for i in range(12): tuft(r.uniform(-21,-2),r.choice((-1,1))*r.uniform(11,13.5),.3,2,(1.3,1.0,.7))
    with at(-1.2,0,-12.0): tarp(2.2,.1,.02,T('b84a3a')) if False else None
CF.extra=lambda: both(X)
''')
CFG['yard']=dict(pre='''
CF.remap.update(stone='conc',wall='brick',trim='brick'); CF.snow=True; CF.sky=.62; CF.col=dict(wall='a86a52',trim='7a5a50',snow='eef3f8')
''',post='''
def H(it,a,b,d,k):
    n=it['m']
    if a is None:
        if it['k']=='text': return True
        if it['k']=='cylv' and n=='dark' and it['r']==.38: return True
        if it['k']=='lump' and it['l']=='b': return
        return
    if n in('car_red','car_blue') : k_wagon(a,b,tint(n)); return True
    if n in('cont_orange','car_green'): it['ax']='x'; it['open']=False; cont(it); return True
    if n=='metal' and d[0]<.1 and 1.9<d[1]<2.1: return True
    if n=='dark' and (abs(d[1]-1.6)<.01 or abs(d[1]-.35)<.01) and d[0]>1.5: return True
    if n=='metal' and abs(d[1]-.12)<.01: rail_(a,b); return True
    if n=='metal' and d[1]==6 : return True
    if n=='neonW': return True
    if n=='neonR' or n=='neonC':
        x,y,z=[(a[i]+b[i])/2 for i in range(3)]; s=1 if z-round(z,1)>=0 else 1
        with at(x,y,b[2]-.03): cyl_z(0,0,0,.11,.03,GL('ff3020',1.3) if n=='neonR' else GL('20ff90',.9),'neon',14); lathe('plain',[(.13,0),(.13,0)],8)
        lamp((x,y,b[2]+.3),mul(lin(HEX[n][0]),.25),.1); return True
def rail_(a,b):
    for y0,y1,w in ((.08,.10,.075),(.10,.165,.018),(.165,.2,.045)): rbox('metal' if y0<.16 else 'chrome',a[0],b[0],y0,y1,(a[2]+b[2])/2-w,(a[2]+b[2])/2+w,bev=0,col=T('6a5a50' if y0<.16 else 'c8ccd2'),sub=3,skip='xXy')
CF.hook=H
def RH(o,l,n,lo,hi):
    if n=='bg_tree': 
        if lo[1]<4: fartree((lo[0]+hi[0])/2,(lo[2]+hi[2])/2,rnd(6,10),'33503f',True,0)
        return True
CF.rawhook=RH
def X():
    for x,z in ((-13,-3.2),(-1,4.0)): lamppost(x,z,6.0,'3a3e44','fff0d8',2.2,.7,0 if z<0 else math.pi)
    for i,(xa,xb,h) in enumerate(((-22,-12,6.5),(-12,2,5.),(2,12,7.),(12,22,5.5))):
        with at((xa+xb)/2,0,13.8,math.pi):
            w=xb-xa; sign(['第一倉庫','貨物受付','JISSEN 物流','機関庫'][i],2.9,.62,0,[4.95,4.0,5.4,4.0][i]+.0,.13,0,lin(['26405a','7a2a22','1f4a3a','5a4a22'][i]),(.95,.94,.9)); icicles(-w/2+.2,w/2-.2,h+.02,.2); 
            if i!=1: shutter(3.2,3.0,T(['3a6a8a','8a3a30','4a5a50','b8862a'][i]),.02)
            else:
                for q in (-3.6,3.6):
                    with at(q,0,0): shutter(2.6,2.8,T('6a7480'),.02)
            pipes(-w/2+.25,.1,h-.2,0)
            for q in (-1,1): glow(q*2.3-.18,q*2.3+.18,3.35,3.47,.24,GL('ffdca0',1.1),1.4); rbox('plain',q*2.3-.22,q*2.3+.22,3.47,3.55,.0,.3,bev=.01,col=T('3a3e44'))
    for x,z in ((-20.6,-12.6),(-14.6,-13.2),(-3.2,12.9),(-19.8,3.2)): pinetree(x,z,rnd(3.6,5.2),True)
    for i in range(10 if LITE else 20): x,z=random.uniform(-21,0),random.choice((-1,1))*random.uniform(8.4,13.3); boulder(x,-.05,z,rnd(.3,.7),(1.3,.35,1),T('eef3f8'),'snow',seed=i,rough=.2)
    [drum(x,z,.3,0,.9,T(c)) for x,z,c in ((-20.3,-3.9,'b8402e'),(-20.4,-4.7,'2e6aa8'))] ; 
    for z0 in (6.,-6.):      # 線路のわきの雪と足もとの石
        for i in range(16 if LITE else 34): boulder(random.uniform(-21.5,0),.0,z0+random.choice((-1,1))*rnd(1.25,1.5),rnd(.05,.13),(1.3,.8,1),T('8a8e94'),'rock',seed=i)
    with at(0,0,0): sign('信号所',1.6,.45,0,2.5,1.67,0,lin('26405a'),(.95,.95,.9))
CF.extra=lambda: both(X)
''')

CFG['subway']=dict(pre="""
CF.sky=.9; CF.sun=0; CF.lamp=.055; CF.neon=1.2; CF.remap.update(tiles='tiles',conc='conc',asph='rock',wood='wood',train='plain',dark='plain'); CF.col=dict(tiles='dfe4e6',asph='6a6662'); CF.grime=.7
""",post="""
def H(it,a,b,d,k):
    n=it['m']
    if a is None: return it['k']=='text'
    if n=='train': 
        if d[1]>2: traincar(a,(b[0],2.42,b[2]))
        return True
    if n in('train_line','dark','dark2'): return True
    if n=='conc' and d[0]>40 and a[1]>5: rbox('panel',a[0],b[0],a[1],b[1],a[2],b[2],bev=0,col=T('b4bac0'),sub=.8,skip='YxXzZ'); return True
    if n in('vend','vend2'): vending(a,b,T('d83a34' if n=='vend' else '2f62d0'),math.pi/2 if a[0]<0 else -math.pi/2); return True
    if n=='neonW' and d[0]<.06: return True
    if n=='seat':
        if d[1]>.42 and it['col']:
            with at((a[0]+b[0])/2,0,(a[2]+b[2])/2,math.pi if a[2]>0 else 0):
                for q in range(3):
                    x=(q-1)*.6; P=[];N=[];U=[]
                    for j,(y,z,ny,nz) in enumerate(((.38,.24,.3,1),(.42,.2,1,.3),(.40,-.08,1,.2),(.46,-.18,.6,.8),(.86,-.25,.2,1),(.90,-.27,1,0),(.86,-.29,0,-1),(.44,-.24,0,-1))): 
                        for x_ in (-.27,.27): P.append((x+x_,y,z));N.append((0,ny,nz));U.append((x_,y))
                    grid('gloss',P,N,U,1,7,C('e07a28')); rbox('metal',x-.04,x+.04,0,.4,-.06,.02,bev=.01,col=T('6a6e74'),skip='y')
                rbox('metal',-.9,.9,.30,.36,-.08,.0,bev=.01,col=T('6a6e74'))
        return True
    if n in('board','board2') : return True
    if k=='neon' and n!='neonW': return True
    if n=='tiles3': 
        rbox('gloss',a[0],b[0],0,.016,a[2],b[2],bev=0,col=C('e0b420'),skip='yxXzZ',sub=1.)
        if not LITE:
            for i in range(int(d[0]/.3)):
                for q in range(2): rbox('gloss',a[0]+.05+i*.3,a[0]+.25+i*.3,.016,.024,a[2]+.08+q*.27,a[2]+.11+q*.27,bev=0,col=C('f0c838'),skip='yxX')
        return True
    if n=='metal' and abs(d[1]-.12)<.02: 
        for y0,y1,w in ((.0,.02,.07),(.02,.08,.016),(.08,.12,.04)): rbox('metal' if y0<.07 else 'chrome',a[0],b[0],a[1]+y0,a[1]+y1,(a[2]+b[2])/2-w,(a[2]+b[2])/2+w,bev=0,col=T('6a5a50' if y0<.07 else 'c8ccd2'),sub=3,skip='xXy')
        return True
    if n=='tiles2' and d[1]>5: 
        cx,cz=(a[0]+b[0])/2,(a[2]+b[2])/2; rbox('tiles',a[0],b[0],a[1],b[1],a[2],b[2],bev=.05,col=T('e6e4dc'),sub=.7); 
        for y0,y1,c in ((1.0,1.35,'2f6ad0'),(1.40,1.46,'f0b020')): rbox('tiles',a[0]-.012,b[0]+.012,y0,y1,a[2]-.012,b[2]+.012,bev=0,col=T(c),skip='yY')
        for s in (0,math.pi):
            with at(cx,0,cz,s): sign(['1','2'][a[2]<0]+'番線',.7,.5,0,2.5,.44,0,lin('1f3f8a'),(.95,.95,.95))
        return True
CF.hook=H; CF.rawhook=lambda o,l,n,lo,hi: False
def X():
    with at(0,0,14.6,math.pi):
        for x,t,bg,fg in ((-16,'将棋の日 11.17','c83a3a','fff4d8'),(-8,'ガチデュエル 夏の陣','2a4ac0','ffe070'),(8,'喫茶 銀将','3a7a4a','fff4e0'),(16,'実戦タワー 直結','7a3aa8','ffffff')):
            rbox('metal',x-1.65,x+1.65,1.5,3.25,-.02,.06,bev=.02,col=T('9aa0a6'),skip='z'); glow(x-1.52,x+1.52,1.62,3.12,.075,GL(bg,1.3),.10); r=random.Random(int(x)); 
            bigtext(t,.34,x,2.78,.08,0,GL(fg,1.1),'neon',.006)
            for q in range(4): glow(x-1.2+q*.75,x-.7+q*.75,1.8,2.45,.082,GL(GOODS[(q+int(x))%9],1.1),0); 
            glow(x-1.52,x+1.52,1.62,1.70,.083,GL(fg,1.),0)
        rbox('metal',-4.1,4.1,3.5,4.75,-.02,.10,bev=.02,col=T('c8ccd0'),skip='z'); glow(-4,4,3.6,4.65,.115,(1.05,1.08,1.1),.10); bigtext('実戦タワー前',.62,0,4.22,.12,0,GL('14204a'),'neon',.006); bigtext('JISSEN TOWER-MAE',.2,0,3.80,.12,0,GL('14204a'),'neon',.006); glow(-4,4,3.60,3.68,.118,GL('2a9a5a',1.1),0); glow(1.6,3.8,3.88,3.94,.12,GL('2a9a5a'),0)
        for x in np.arange(-20.5,21,1.46): rbox('tiles',x-.02,x+.02,.0,5.4,-.01,.012,bev=0,col=T('b0b6ba'),skip='zyY')
        rbox('tiles',-22,22,0,.35,-.01,.04,bev=0,col=T('4a5668'),skip='z',sub=1.2)
        for x in (-20,-11.8,-5,5,11.8): rbox('gloss',x-.22,x+.22,.9,1.7,0,.16,bev=.02,col=C('c8302a'),skip='z'); cyl_z(x,1.45,.16,.07,.03,GL('ff5040',1.2),'neon',10); bigtext('消火栓',.1,x,1.15,.165,0,(.9,.9,.9),'gloss',.003)
    for z in (6.6,13.2): pipex(-22,0,5.2,z,.10,'9aa4ac'); pipex(-22,0,5.32,z+.32,.05,'c86a3a')
    for x in range(-20,1,5): rbox('metal',x-.15,x+.15,5.2,5.5,5.05,14.6,bev=.02,col=T('7a8088'),skip='Y')
    with at(-10,0,8,0):
        for q in (0,math.pi):
            with at(yaw=q): sign('出口 A1  ↑' if q==0 else 'のりば  →',2.3,.5,0,4.5,.12,0,lin('f0c020') if q==0 else lin('14204a'),lin('14161a') if q==0 else (.95,.95,.95))
        for x in (-.9,.9): tube('metal',[(x,4.75,0),(x,5.5,0)],.02,5,T('8a8e94'))
    with at(-14.5,0,8.2):
        tube('metal',[(0,5.5,0),(0,4.6,0)],.025,6,T('6a6e74'))
        for q in (0,math.pi):
            with at(0,4.35,0,q): cyl_z(0,0,0,.30,.10,T('2a2d32'),'plain',24); cyl_z(0,0,.10,.265,.008,(1.1,1.1,1.05),'neon',24); rbox('matte',-.012,.012,-.02,.17,.108,.114,bev=0,col=C('101010')); rbox('matte',0,.21,-.01,.01,.108,.114,bev=0,col=C('101010'))
    for x in (-11.2,-4.6): binb(x,14.2,0,'8a8e94',.95); binb(x+.6,14.2,0,'2f6ad0',.95)
    for x in (-20,-13): cone(x,5.25+.6) if False else None
    [boulder(random.uniform(-21.5,21.5),-1.2,random.choice((-2.5,2.5))+rnd(-1.6,1.6),rnd(.05,.12),(1.2,.7,1),jit(T('7a746c'),.2),'rock',seed=i) for i in range(20 if LITE else 60)]
    for x in np.arange(-21,0,3.): 
        with at(x,-.62,4.6,math.pi): rbox('metal',-.35,.35,-.35,.25,0,.05,bev=.01,col=T('5a5e64'),skip='z'); glow(-.12,.12,.12,.18,.06,GL('ffd890',1.1),.5)
CF.extra=lambda: both(X)
""")
CFG['forest']=dict(pre="""
CF.remap.update(roof='wood',tent2='cloth',dark='plain'); CF.sky=.52; CF.sun=.9; CF.skipraw={'tent','roof'}; CF.col=dict(grass='6f9a46',dirt='9a7650',dirt2='7e6244')
""",post="""
TR=[]
def H(it,a,b,d,k):
    n=it['m']
    if a is None:
        if it['k']=='lump' and k=='leaf': return True
        if it['k']=='cylv' and n=='bark': (x,z)=it['p']; TR.append((x,z,it['y'][1]/.55)); return True
        return
    if n=='water': 
        nx,nz=(36,6); P=[(a[0]+d[0]*i/nx,b[1]+.02*math.sin(i*1.3+j)*(0<j<nz),a[2]+d[2]*j/nz) for j in range(nz+1) for i in range(nx+1)]; grid('water',P,[(.10*math.sin(i*2.1+j*1.7),1,.10*math.cos(i*1.3+j*2.3)) for j in range(nz+1) for i in range(nx+1)],[(0,0)]*len(P),nx,nz,C('2f6a78')); return True
    if n in('wood','wood2') and abs(d[1]-.3)<.01 and d[0]>3.5 and d[2]>3 and not it['col']:     # 丸太小屋の壁：丸太をならべる
        y=a[1]+.15; c=jit(T('a8703f'),.10)
        for z in (a[2],b[2]): tube('wood',[(a[0]-.22,y,z),(b[0]+.22,y,z)],.165,9,c); [cyl_x(x,y,z,.168,T('d8a870')) for x in (a[0]-.225,b[0]+.215)]
        for x in (a[0],b[0]): tube('wood',[(x,y+.02,a[2]-.22),(x,y+.02,b[2]+.22)],.165,9,jit(T('a06a3a'),.1))
        return True
    if n=='wood2' and abs(d[1]-1.9)<.01:
        z=b[2] if it['s']>0 else a[2]; s=it['s']
        with at((a[0]+b[0])/2,0,z+.14*s,0 if s>0 else math.pi):
            for i in range(5): rbox('wood',-.5+i*.2+.005,-.5+(i+1)*.2-.005,.25,2.1,-.02,.04,bev=.008,col=jit(T('8a5a32'),.1),skip='z')
            for y in (.55,1.75): rbox('wood',-.48,.48,y,y+.12,.03,.07,bev=.01,col=T('6a4426'),skip='z')
            sphere('chrome',(.36,1.15,.09),.035,8,T('c8a050')); lantern(.85,1.95,.12,'ffc870',.8,1.0,.3)
        return True
    if n=='dark': 
        s=it['s']; a=(a[0],a[1],(b[2] if s>0 else a[2])+(.10 if s>0 else -.14)); b=(b[0],b[1],a[2]+.04); window(a,b,lit=GL('ffd890',.8),frame='6a4426'); return True
    if n=='wood2' and a[1]>3 and abs(d[1]-1.)<.01 and d[0]<.2: bx('wood',a,(b[0],b[1]+1.4,b[2]),T('8a5a34'),bev=.012,skip='yY'); return True
    if n=='roof' and a[1]>4: 
        with at((a[0]+b[0])/2,a[1]+1.3,(a[2]+b[2])/2): roof(dict(a=(-d[0]/2,0,-d[2]/2),b=(d[0]/2,1.1,d[2]/2),ax='x',m='roof',l='a',s=1))
        return True
def cyl_x(x,y,z,r,c):
    with at(x,y,z,rz=-math.pi/2): cyl('wood',r,0,.01,10,.002,c)
CF.hook=H
def RH(o,l,n,lo,hi):
    if n=='bg_tree' or n=='bg_tree2': fartree((lo[0]+hi[0])/2,(lo[2]+hi[2])/2,hi[1]-lo[1]+2,'3f6b3c' if n[-1]=='2' else '2f5a34',False,-1); return True
    if n=='bg_mount':
        FAR[0]=True; x,z=(lo[0]+hi[0])/2,(lo[2]+hi[2])/2; w=(hi[0]-lo[0])/2; h=hi[1]; P=[];N=[];cc=[]; m=26
        for j in range(9):
            for i in range(m+1):
                a=6.28319*(i%m)/m; t=j/8; q=w*(1-t)**1.15*(1+.28*mnoise.noise((math.cos(a)*2+x,math.sin(a)*2+z,t*2))+.12*math.sin(a*9+x)*(1-t)); y=-6+(h+6)*t; P.append((x+q*math.cos(a),y,z+q*math.sin(a)));N.append((math.cos(a)+.35*math.sin(a*9+x),.6,math.sin(a)+.35*math.cos(a*7)));cc.append(lin('f0f4f8') if t>.62+.1*math.sin(a*5) else lin('7f98ae') if t>.2 else lin('6f9a7a'))
        grid('far',P,N,[(0,0)]*len(P),m,8,np.array(cc)); FAR[0]=False; return True
    if n=='bark':     # たおれた丸太
        c=T('7a5a40'); y,z=(lo[1]+hi[1])/2,(lo[2]+hi[2])/2; tube('wood',[(lo[0],y,z),(hi[0],y,z)],.38,14,c); [cyl_x(x,y,z,.37,T('d0a470')) for x in (lo[0]-.008,hi[0]-.002)]
        for i in range(5): boulder(lo[0]+(i+.5)*(hi[0]-lo[0])/5,.70,z+rnd(-.15,.15),rnd(.16,.3),(1.3,.3,.9),T('6f9a3a'),'grass',seed=i)
        tube('wood',[(lo[0]+1.2,y+.2,z),(lo[0]+1.0,y+.7,z+.15)],.07,7,c); return True
    return n in('tent','tent2','roof','neonY')
CF.rawhook=RH
def G1(x,z): return abs(z)>2.5 and not(-18.6<x<-11.4 and 5<z<12) and not(-5.5<x<3.5 and 7.6<z<12.2)
def X():
    sh=[(-15,8,6.6,4.0)]
    with at(-15,2.70,8): roof(dict(a=(-3.3,0,-2.75),b=(3.3,1.9,2.75),ax='x',m='roof',l='a',s=1))
    rbox('stone',-16.9,-16.2,2.7,5.2,7.4,8.1,bev=.04,col=T('8a847c')); rbox('stone',-17.0,-16.1,5.15,5.35,7.3,8.2,bev=.04,col=T('6a665f'))
    k_tent(-13.5,-8.5,T('e8702e')); k_tent(-6.5,12.6,T('2f86cc'))
    x,z=-9.5,7.2; 
    for i in range(5): a=i*1.2566; tube('wood',[(x+.34*math.cos(a),.04,z+.34*math.sin(a)),(x+.05*math.cos(a+.4),.46,z+.05*math.sin(a+.4))],.05,7,T('4a3020'))
    torch(x,-.12,z); [tube('metal',[(x+.7*math.cos(a),0,z+.7*math.sin(a)),(x,1.35,z)],.016,5,T('3a3c40')) for a in (0,2.09,4.19)]; tube('metal',[(x,1.35,z),(x,.98,z)],.008,4,T('3a3c40')); lathe('metal',[(0,.70),(.15,.72),(.19,.82),(.18,.98),(.16,.98),(.15,.84),(0,.80)],14,T('3a3c42'),cx=x,cz=z)
    r=random.Random(3); n=0
    for i in range(150 if LITE else 420):
        x,z=r.uniform(-21.5,21.5),r.uniform(2.6,14.2); e=min(abs(z-2.4),14.4-z)
        if G1(x,z) and (r.random()<.30 or e<1.2): tuft(x,z,r.uniform(.16,.34)+(.18 if e<1.2 else 0),2,(.95,1.0,.62),w=.26)
    for i in range(10 if LITE else 22):
        x,z=r.uniform(-21,20),r.choice((r.uniform(12.8,14.2),r.uniform(2.6,3.3)))
        with at(x,0,z): flowers(1.0,.6,0,7)
    for i in range(26 if LITE else 60): x=r.uniform(-21.5,21.5); s=r.uniform(.07,.24); boulder(x,-.30,r.choice((2.0,-2.0))+r.uniform(-.25,.25),s,(1.3,.75,1),jit(T('8f8f88'),.15),'rock',seed=i)
    for i in range(8): x=r.uniform(-21,21); tuft(x,1.7,.7,3,(.7,.95,.55),y=-.3,w=.3)
    for x in range(-21,22,3): cyl('wood',.075,0,1.12,8,.02,T('8a6038'),cx=x,cz=14.4)
    with at(-7.0,0,-3.3,.5): tube('wood',[(0,0,0),(0,1.5,0)],.05,7,T('7a5230')); [rbox('wood',-.1 if q else -.75,.75 if q else .1,1.0+q*.24,1.18+q*.24,.05,.08,bev=.01,col=jit(T('b0824a'),.1)) for q in range(2)]; bigtext('見張り台',.13,.3,1.33,.085,0,T('3a2414'),depth=.003); bigtext('川',.14,-.4,1.09,.085,0,T('3a2414'),depth=.003)
def EX():
    both(X)
    for i,(x,z,h) in enumerate(TR):
        if i%4==3 or i%7==0: pinetree(x,z,h*1.15)
        else: sakura(x,z,h*.95,2.0*h/6.5,i,(.85,.95,.8) if i%2 else (.75,.9,.62),'leaf')
CF.extra=EX
""")
CFG['moon']=dict(pre="""
CF.sky=1.3; CF.sun=.95; CF.lamp=.05; CF.neon=1.4; CF.grime=.3; CF.remap.update(dirt='sand',dirt2='sand',rock='rock',hex='hex',metalp='metal',trim='plain'); CF.col=dict(dirt='b4b2ae',dirt2='9c9a96')
""",post="""
def H(it,a,b,d,k):
    n=it['m']
    if a is None:
        return it['k']=='text' or n=='gold'
    if n=='solar' :
        cx,cz=(a[0]+b[0])/2,(a[2]+b[2])/2
        with at(cx,1.1,cz):
            rbox('metal',-d[0]/2,d[0]/2,-.06,.0,-d[2]/2,d[2]/2,bev=.01,col=T('c0c4ca')); nx,nz=8,4
            for i in range(nx):
                for j in range(nz): x0=-d[0]/2+.05+i*(d[0]-.1)/nx; z0=-d[2]/2+.05+j*(d[2]-.1)/nz; rbox('glass',x0+.012,x0+(d[0]-.1)/nx-.012,0,.02,z0+.012,z0+(d[2]-.1)/nz-.012,bev=0,col=C('24408a' if (i+j)%2 else '1c3478'),skip='y')
            for q in (-1,1): tube('metal',[(q*1.1,-.06,.5),(q*.2,-1.1,0)],.03,6,T('9aa0a8')); tube('metal',[(q*1.1,-.06,-.5),(q*.2,-1.1,0)],.03,6,T('9aa0a8'))
            lathe('metal',[(0,-1.1),(.5,-1.1),(.45,-1.0),(.12,-.94),(.09,-.1),(0,-.1)],14,T('8a9098'))
        return True
    if n=='metalp' and a[1]>1. and d[1]<.05: return True
    if n=='gold' :
        for yw in range(4):
            with at(0,0,0,yw*math.pi/2):
                n_=6; P=[];N=[];U=[]; r=random.Random(yw)
                for j in range(n_+1):
                    for i in range(n_+1): e=0 if i in(0,n_) or j in(0,n_) else 1; P.append((-1.4+2.8*i/n_,1.5+1.5*j/n_,1.4+e*r.uniform(-.05,.05)));N.append((r.uniform(-.45,.45),r.uniform(-.45,.45),1));U.append((i,j))
                grid('chrome',P,N,U,n_,n_,T('e8b24a')); tube('metal',[(1.4,2.9,1.4),(1.4,1.5,1.4)],.04,6,T('c8a040'))
                tube('metal',[(1.25,1.75,1.25),(2.0,.1,2.0)],.06,8,T('b8bcc4')); tube('metal',[(.4,1.55,1.3),(1.85,.45,1.85)],.03,6,T('b8bcc4')); lathe('metal',[(0,0),(.42,0),(.42,.05),(.12,.12),(0,.12)],16,T('a0a4ac'),cx=2.0,cz=2.0)
        rbox('metal',-1.38,1.38,1.42,1.52,-1.38,1.38,bev=.03,col=T('6a6e76')); lathe('metal',[(.25,1.45),(.35,1.2),(.62,.55),(.66,.55),(.4,1.2),(.3,1.45)],20,T('4a4c54')); return True
    if n=='hex' and a[1]>2.9: 
        lathe('hex',[(1.3,3.0),(1.3,3.12),(1.12,3.25),(1.05,3.85),(.75,4.1),(0,4.12)],8,T('dfe3e8')); lathe('chrome',[(1.14,3.4),(1.16,3.44),(1.12,3.48)],8,T('e08030')); 
        for q in range(4):
            with at(0,3.55,0,q*math.pi/2+.39): glow(-.22,.22,-.12,.16,1.05,GL('ffe0a0',.9),.2)
        return True
CF.hook=H
def RH(o,l,n,lo,hi):
    if n=='hex': return True
    if n=='bg_cloud': return True
    if n=='metalp' and hi[1]<.4: return True
CF.rawhook=RH
def DM(x,z,r):
    with at(x,0,z):
        m,k_=(20,8) if LITE else (30,12); 
        for j in range(k_):
            for i in range(m):
                p=[]; 
                for (u,v) in ((i,j),(i+1,j),(i+1,j+1),(i,j+1)): a,b=6.28319*(u+(.5 if j%2 and 0 else 0))/m,math.pi/2*v/k_; p.append(np.array((math.cos(b)*math.cos(a),math.sin(b),math.cos(b)*math.sin(a))))
                lit=(j in(2,3)) and i%5 in(1,2); c=sum(p)/4; q=[(c+(w-c)*(.93))*r for w in p]; add('neon' if lit else 'hex',q,p,[(i*.4,j*.4),(i*.4+.4,j*.4),(i*.4+.4,j*.4+.4),(i*.4,j*.4+.4)],[0,1,2,0,2,3],GL('bfe8ff',.75) if lit else jit(T('d8dde4'),.05))
        lathe('metal',[(r*.985*math.cos(t),r*.985*math.sin(t)) for t in np.linspace(0,1.5707,14)],m,T('70767f')); lathe('metal',[(0,0),(r+.18,0),(r+.18,.22),(r+.02,.32),(r-.1,.32)],m,T('8a9098')); 
        for i in range(4): lamp(((r+.6)*math.cos(i*1.57+.4),1.4,(r+.6)*math.sin(i*1.57+.4)),mul(lin('bfe8ff'),.5),.2)
def crater(x,z,r,seed):
    P=[];N=[];U=[]; n=40; rr=random.Random(seed); ph=[rr.uniform(0,6) for _ in range(3)]; pr=[(0,.012),(.55,.016),(.78,.03),(.92,.22),(1.02,.30),(1.15,.20),(1.4,.07),(1.75,.005)]
    for j,(q,h) in enumerate(pr):
        for i in range(n+1): a=6.28319*i/n; w=1+.06*math.sin(a*3+ph[0])+.04*math.sin(a*7+ph[1]); P.append((x+q*r*w*math.cos(a),h*(1+.25*math.sin(a*5+ph[2])),z+q*r*w*math.sin(a))); s=(pr[min(j+1,7)][1]-pr[max(j-1,0)][1])/((pr[min(j+1,7)][0]-pr[max(j-1,0)][0])*r); N.append((-s*math.cos(a),1,-s*math.sin(a))); U.append((P[-1][0]/4,P[-1][2]/4))
    grid('sand',P,N,U,n,7,T('a8a6a2'))
def dish(x,y,z,r,yaw,t=.7):
    with at(x,y,z,yaw,rx=t): lathe('plain',[(0,.0)]+[(r*q,r*.42*q*q) for q in (.25,.5,.75,1.)]+[(r*1.02,r*.44)],22,T('e4e6ea')); lathe('plain',[(r*q,r*.42*q*q-.03) for q in (1.,.75,.5,.25)]+[(0,-.03)],22,T('b0b4bc')); [tube('metal',[(r*.9*math.cos(a),r*.34,r*.9*math.sin(a)),(0,r*.85,0)],.02,5,T('8a9098')) for a in (0,2.1,4.2)]; sphere('neon',(0,r*.85,0),.05,8,GL('ff5040',1.2))
def X():
    crater(-14,-9,2.4,1); crater(-5,9.5,1.8,2); crater(-18.5,7.0,1.1,3); DM(-15.5,9.0,3.6); dish(-19,7.0,-12,1.3,.8); 
    r=random.Random(8)
    for i in range(40 if LITE else 110): x,z=r.uniform(-21,21),r.uniform(1,14); s=r.uniform(.04,.18); boulder(x,s*.2,z,s,(1.2,.8,1),jit(T('8a8884'),.15),'rock',seed=i)
    for i in range(7): crater(r.uniform(-20,18),r.uniform(5,13),r.uniform(.22,.5),i+20) if not LITE else None
    with at(-15.5,0,12.6+.6): sign('JISSEN BASE',2.4,.42,0,2.55,.0,0,(.03,.04,.07),GL('6ae8ff',1.1),glow='text'); rbox('metal',-.7,.7,2.1,2.3,-.4,.05,bev=.02,col=T('8a9098'))
    for x0,z0,x1,z1 in ((-12.2,8.2,-6.4,3.9),(-12.2,-.8,-9.2,-9.4),(-2.2,-2.,-4.2,-9.5)): tube('matte',[(x0+(x1-x0)*t,.03,z0+(z1-z0)*t+.35*math.sin(t*9)) for t in np.linspace(0,1,14)],.035,5,C('2a2c34'))
    with at(-8.2,0,13.4,-.3):      # 月面車（かべぎわ）
        rbox('metal',-1.0,1.0,.42,.56,-.55,.55,bev=.03,col=T('b8bcc4')); rbox('chrome',-.95,-.3,.56,.85,-.45,.45,bev=.03,col=T('e0ac48')); [ (rbox('cloth',.05,.5,.58,.68,q-.2,q+.2,bev=.03,col=T('d8d8d4')),rbox('cloth',-.02,.08,.62,1.15,q-.2,q+.2,bev=.03,col=T('d8d8d4'))) for q in (-.26,.26)]
        for x in (-.78,.78):
            for z in (-.72,.72):
                with at(x,.32,z,rx=math.pi/2): lathe('metal',[(0,-.12),(.30,-.12),(.32,-.08),(.32,.08),(.30,.12),(0,.12)],16,T('6a6e76'))
        dish(-.7,1.35,0,.32,.6,.5); tube('metal',[(-.7,.8,0),(-.7,1.35,0)],.02,5,T('9aa0a8'))
    for x in (-19.8,-12.4): 
        for q in range(2): drum(x+q*.68,-13.3 if x<-15 else 13.4,.3,0,1.0,T('d8dce2' if q else 'e08030'))
def EX():
    both(X); FAR[0]=True
    P=[];N=[];U=[];cc=[]; n,v=48,24       # 地球（青い星・雲と陸）
    for j in range(v+1):
        for i in range(n+1):
            a,b=6.28319*(i%n)/n,math.pi*j/v; d=(math.sin(b)*math.cos(a),math.cos(b),math.sin(b)*math.sin(a)); P.append((-180+40*d[0],120+40*d[1],-320+40*d[2])); N.append(d); U.append((0,0)); q=mnoise.noise([w*2.3+9 for w in d])+.5*mnoise.noise([w*5+3 for w in d]); cl=mnoise.noise([w*4+20 for w in d])+.6*mnoise.noise([w*9 for w in d]); c=np.array(lin('3a7ae0') if q<.18 else lin('5f9a4a') if q<.5 else lin('c0a468')); c=c*(1-max(0,min(1,(cl-.1)*2.4)))+np.array((1.,1,1))*max(0,min(1,(cl-.1)*2.4)); cc.append(c*(.35+1.5*max(0,d[0]*-.6+d[2]*.6+d[1]*.4))*.6)
    grid('neon',P,N,U,n,v,np.array(cc)*1.6)
    r=random.Random(4)
    for i in range(420):       # 星
        z=r.uniform(.02,1); a=r.uniform(0,6.283); q=math.sqrt(1-z*z); d=np.array((q*math.cos(a),z,q*math.sin(a))); t=np.cross(d,(0,1,.01)); t/=np.linalg.norm(t); w=np.cross(d,t); s=r.choice((.6,.8,1.,1.5)); p=d*700; add('neon',[p-t*s,p+w*s,p+t*s,p-w*s],[-d]*4,[(0,0)]*4,[0,1,2,0,2,3],mul((1,.96,.9) if i%3 else (.8,.9,1),1.2))
    FAR[0]=False
CF.earth=3.; CF.extra=EX
""")
CFG['mall']=dict(pre="""
CF.sky=.9; CF.sun=.5; CF.lamp=.045; CF.neon=.8; CF.remap.update(wall='plaster',tiles='tilesB',wood='wood',dark='clear2'); CF.grime=.35; CF.col=dict(tiles='e6dfd2',tiles2='b8a48a',conc='e2ddd4',wall='ece6da')
""",post="""
def H(it,a,b,d,k):
    n=it['m']
    if a is None:
        if it['k']=='text': return True
        if it['k']=='cylv' and n=='pot': 
            (x,z)=it['p']; pot(x,z,1.15,'c8784a',y=it['y'][0]); return True
        if it['k']=='lump': return True
        if it['k']=='cylv' and n=='water' and it['r']<.5: 
            for i in range(10): a_=i*.6283; tube('clear',[(.9*t*math.cos(a_),2.0+1.4*t-2.6*t*t+.3,.9*t*math.sin(a_)) for t in np.linspace(0,1,8)],.022,5,C('dff4ff'))
            return True
        return
    z=max(abs(a[2]),abs(b[2]))
    if n=='dark':
        if abs(z-13.8)<.5 or z>13.5: return True
        return True
    if n=='wood' and z>14 : return True
    if k=='neon' and n!='neonW' and n!='neonSky' and z>13.5: return True
    if n=='conc' and d[0]>40 and a[1]>5: rbox('panel',a[0],b[0],a[1],b[1],a[2],b[2],bev=0,col=T('f0ece4'),sub=.8,skip='YxXzZ'); return True
    if n=='neonSky':
        neonbox(a,b,n,.55); nx=4
        for i in range(nx+1): x=a[0]+d[0]*i/nx; rbox('plain',x-.05,x+.05,a[1]-.18,a[1]+.02,a[2],b[2],bev=0,col=T('d8d8d4'),sub=1.5)
        for i in range(9): zz=a[2]+d[2]*i/8; rbox('plain',a[0],b[0],a[1]-.10,a[1]+.02,zz-.04,zz+.04,bev=0,col=T('d8d8d4'))
        return True
    if n=='wood' and abs(d[1]-.45)<.01:
        with at((a[0]+b[0])/2,a[1],(a[2]+b[2])/2,0 if a[2]<0 else math.pi): bench(d[0],'b8844e',back=a[1]>1 and False)
        return True
    if n=='stone' and abs(d[1]-.55)<.01:
        with at((a[0]+b[0])/2,0,(a[2]+b[2])/2): planter(d[0],.55,d[2],'d8cfc0',(.9,.98,.8)); leafball(.55,1.35,0,.5,9,(.8,.95,.75)); leafball(-.55,1.2,0,.42,8,(.95,1.,.75))
        return True
    if n=='metal' and it['col'] and .4<d[0]<.56 and d[2]>1.5:     # エスカレーター
        rbox('metal',a[0],b[0],0,b[1]-.02,a[2],b[2],bev=0,col=T('8a9098'),skip=hidden(a,b)); 
        for i in range(12 if LITE else 22): zz=a[2]+.05+i*(d[2]-.1)/(12 if LITE else 22); rbox('metal',a[0]-.01,b[0]+.01,b[1]-.02,b[1],zz,zz+.045,bev=0,col=T('5a5e66'),skip='y')
        for x in (a[0],b[0]-.03): rbox('gloss',x,x+.03,b[1]-.01,b[1]+.004,a[2]+.04,b[2]-.04,bev=0,col=C('e0b020'),skip='y')
        return True
    if n=='conc' and d[0]<.8 and d[1]>3 and it['col']: rbox('gloss',a[0],b[0],a[1],b[1],a[2],b[2],bev=.08,col=C('ddd2c0'),sub=.8); rbox('chrome',a[0]-.02,b[0]+.02,0,.16,a[2]-.02,b[2]+.02,bev=.01,col=T('b8a070'),skip='y'); rbox('chrome',a[0]-.02,b[0]+.02,b[1]-.2,b[1]-.12,a[2]-.02,b[2]+.02,bev=.01,col=T('b8a070')); return True
    if n=='board' :
        rbox('plain',a[0],b[0],a[1],b[1],a[2],b[2],bev=.03,col=T('2f3440')); return True
CF.hook=H; CF.rawhook=lambda o,l,n,lo,hi: l=='n' and n!='neonC'
SH=[('ジッセン書店','2a5a8a','ffe8c8',0),('CAFE 銀','6a4426','ffd8a0',1),('BOOKS','3a6a4a','fff0d8',0),('GAME','7a2aa0','d8c0ff',1),('SHOES','c8502a','fff0e0',0),('おもちゃ','d83a6a','ffe0f0',1),('BURGER','c8342a','ffe0a0',1)]
def X():
    for i,x in enumerate((-19,-12.5,-6,.5,7,13.5,19.5)):
        nm,ac,li,st=SH[i]; w=5.7 if i<6 else 4.6
        with at(x,0,13.8,math.pi): shopfront(w-.3,2.42,.0,st,ac,li,nm,night=False,k=1); (awn(w-.6,.55,2.6,.12,T(ac),T('f4efe6'),drop=.3) if i%3==1 else None); poster(w/2-.75,1.35,.5,.75,.18,'f4f0e4',ac,i)
        nm,ac,li,st=SH[(i+3)%7]
        with at(x,3.6,14.0,math.pi): shopfront(w-.3,2.1,.0,1-st,ac,li,nm.replace('BOOKS','雑貨'),night=False)
    for z in (7.52,9.48):       # エスカレーターのガラスと手すり
        for i in range(7): x0,x1=-10+i,-9+i; y0,y1=.26+i*3.34/7,.26+(i+1)*3.34/7; quad('clear',[(x0,y0-.2,z),(x1,y1-.2,z),(x1,y1+.88,z),(x0,y0+.88,z)],col=C('bfe0e8')); quad('clear',[(x1,y1-.2,z),(x0,y0-.2,z),(x0,y0+.88,z),(x1,y1+.88,z)],col=C('bfe0e8'))
        tube('matte',[(-10.5,.55,z),(-10.62,.85,z),(-10.4,1.08,z),(-10,1.15,z),(-3,4.5,z),(-2.4,4.6,z)],.045,8,C('18181b')); tube('metal',[(-10.4,.05,z),(-10,.12,z),(-3,3.44,z),(-2.4,3.5,z)],.07,6,T('b4b8be'))
    for k,x in enumerate((-16,-4,8)):       # つり下げの垂れ幕
        for s in (0,math.pi):
            with at(x,5.6,3.2,s): c=T(('c83a4a','2a7ac0','3a9a5a')[k]); rbox('cloth',-.6,.6,-1.5,.9,-.01,.012,bev=0,col=c,skip='z'); bigtext('冬市',.5,0,.2,.02,0,T('fff4e0'),'cloth',.002); bigtext('SALE',.3,0,-.6,.02,0,T('ffe080'),'cloth',.002); tube('metal',[(-.65,.92,0),(.65,.92,0)],.025,6,T('b8bcc0'))
        for q in (-.5,.5): tube('metal',[(x+q,6.5,3.2),(x+q,7.8,3.2)],.008,4,T('8a8e94'))
    for x in (-10,-3.2): pot(x,13.0,1.0,'e8e2d6'); pot(x+1.,-3.0,.0001) if False else None
    for x in (-20,-7.2): binb(x,8.9,0,'8a8e94',1.0)
    with at(-12,0,3.58,math.pi): glow(-.33,.33,.95,1.95,.03,GL('e8f4ff',.9),.2); bigtext('案内',.18,0,1.78,.035,0,GL('1a3a6a'),'neon',.003); [glow(-.28+q*.2,-.12+q*.2,1.1+.25*(q%2),1.3+.25*(q%2),.034,GL(GOODS[q],1.),0) for q in range(3)]
CF.extra=lambda: both(X)
""")

CFG['factory']=dict(pre="""
HEX['_win']=1; CF.sky=.42; CF.sun=.95; CF.lamp=.02; CF.neon=1.; CF.sub=1.05; CF.remap.update(metalp='plain',tank='plain',ribR='plain',yellow='plain',locker='plain',conc='conc'); CF.col=dict(asph='6a6662',dirt='8f7a5c'); CF.base='8a847a'
""",post="""
def H(it,a,b,d,k):
    n=it['m']
    if a is None: return
    if n=='car' and it['col'] and d[1]<1.: nicecar((a[0],0,a[2]),(b[0],1.95,b[2]),C('4f6f8c'),1.90); return True
    if n in('car',) or (n=='glass' and d[1]<.7): return True
    if n=='yellow' and d[1]>.9 and d[0]>1.5 and it['col'] : forklift(it,a,b); return True
    if n in('metalp','metalp2') and it['col'] and d[1]<.4 and max(d)>3: 
        bx('checker',a,b,tint(n),bev=.01,sub=1.); return True
    if n=='dark' and .1<d[1]<=2.42 and d[0]<.2 and it['s'] and max(d[2],d[0])<.7 and not it['col'] and abs(abs(a[2])-2.1)<.6 and abs(abs(a[0])-6)<1.3: return True
def forklift(it,a,b):
    s=it['s']
    with at((a[0]+b[0])/2,0,(a[2]+b[2])/2,0 if s>0 else math.pi):
        y=T('e8b428'); rbox('plain',-.8,.55,.30,.82,-.48,.48,bev=.05,col=y,sub=.6); rbox('plain',-.82,-.25,.82,1.2,-.48,.48,bev=.08,col=y,sub=.6); rbox('matte',-.86,-.55,.3,1.1,-.46,.46,bev=.08,col=C('2a2a2e')); rbox('matte',-.2,.25,.82,.92,-.24,.24,bev=.03,col=C('1c1c1f')); rbox('matte',-.28,-.18,.9,1.35,-.24,.24,bev=.04,col=C('1c1c1f'))
        for z in (-.42,.42): tube('plain',[(-.75,1.2,z),(-.6,2.22,z),(.25,2.25,z),(.5,.82,z)],.03,6,T('2a2a2e'))
        for i in range(5): tube('plain',[(-.6+i*.2,2.24,-.42),(-.6+i*.2,2.24,.42)],.018,5,T('2a2a2e'))
        for z in (-.28,.28): rbox('metal',.82,.92,.05,2.4,z-.04,z+.04,bev=.01,col=T('4a4c50')); rbox('metal',.94,2.0,.05,.10,z-.06,z+.06,bev=.005,col=T('3a3c40'))
        for yy in (.4,1.2,2.35): rbox('metal',.82,.92,yy,yy+.08,-.32,.32,bev=.01,col=T('4a4c50'))
        tube('matte',[(.3,.85,0),(.15,1.1,0)],.02,5,C('1c1c1f')); 
        with at(.13,1.12,0,rz=1.0): torus_y=[(.15*math.cos(t),0,.15*math.sin(t)) for t in np.linspace(0,6.283,13)]; tube('matte',torus_y,.014,5,C('1c1c1f'))
CF.hook=H
def RH(o,l,n,lo,hi): return False
CF.rawhook=RH
def X():
    r=random.Random(2)
    for x in range(-31,32,6): 
        for q in range(5): wirep((x,2.55+q*.22,21.8),(x+6,2.55+q*.22,21.8),.0,.006,'8a8e92',1)
        P=0
    for i in range(16 if LITE else 40): x,z=r.uniform(-31,31),r.uniform(9,21); tuft(x,z if abs(x)<11 or z>20.5 else 21.3,r.uniform(.2,.5),2,(1.1,1.0,.6))
    for i in range(20 if LITE else 60): s=r.uniform(.04,.13); boulder(r.uniform(-31,31),s*.2,r.uniform(9,21.3),s,(1.2,.7,1),jit(T('8a847a'),.2),'rock',seed=i)
    for x,z,q in ((-23,-3,1.3),(-15,-8,1.),(-18,8.8,1.1),(-6,14,1.4),(-28,-12,1.)): puddle(x,z,q,q*.55,int(x*3))
    for x in (-9,-3,3,9): pipex(-10.6,2.,6.3,7.4,.09,'8a5a3a') if x==-9 else None
    pipex(-10.6,2.5,5.9,7.55,.06,'5a6a74')
    [cone(x,z,i) for i,(x,z) in enumerate(((-13.1,3.2),(-13.0,-3.3),(-27.1,7.0),(-16.8,-8.6)))]
    for x,z in ((-12.6,1.2),(-20,0)): manhole(x,z)
    with at(-26.8,2.95,16.4): dish_=None
    for z in (-1.2,1.2): [rbox('hazard',-11.4,-11.17,.02,3.4,q*2.32-.12,q*2.32+.12,bev=.01,col=(1,1,1),sub=1.) for q in (-1,1)] if z<0 else None
CF.extra=lambda: both(X)
""")
CFG['town']=dict(pre="""
CF.sky=.52; CF.sun=.95; CF.lamp=.02; CF.sub=1.05; CF.remap.update(wall='stucco',tiles='conc',stone='stone',conc='block',green='plain',yellow='plain',bed='cloth',fridge='gloss',red='gloss',blue='gloss'); CF.col=dict(grass='6f9f48',grass2='7aa850'); CF.base='a49c90'
""",post="""
CARS=[]
def H(it,a,b,d,k):
    n=it['m']
    if a is None:
        if it['k']=='lump' and k=='leaf': return False
        return
    if n.startswith('car') and it['col']:
        if d[1]<.7: nicecar((a[0],0,a[2]),(b[0],1.5,b[2]),mul(C(HEX[n][0]),1.),1.47)
        return True
    if n=='glass' and d[1]<.5 and a[1]<1.05 and min(d[0],d[2])>.8: return True
    if n=='yellow' and l_(it): return True
def l_(it): return it['l']=='n'
CF.hook=H
def X():
    r=random.Random(6)
    for i in range(60 if LITE else 150):
        x=r.uniform(-31.5,-13.2); z=r.choice((r.uniform(9.1,9.5),r.uniform(2.8,3.0),r.uniform(-9.4,-9.1),r.uniform(-3.0,-2.8))); tuft(x,z,r.uniform(.14,.30),2,(.95,1.,.62),w=.22)
    for i in range(20 if LITE else 60): tuft(r.uniform(-7.2,7.2),r.choice((r.uniform(6.6,7.5),r.uniform(20.6,21.6))),r.uniform(.14,.28),2,(.95,1.,.62),w=.22)
    for x,z,w in ((-28.4,9.2,3.),(-14.4,9.2,1.6),(-28.,-9.2,2.4)):
        with at(x,0,z): flowers(w,.35,0,int(w*6))
    for x,z in ((-10,3.5),(-10,-14),(-4.,9.2)): manhole(x,z)
    P=[(-12.3,-20),(-12.3,-4),(-12.3,14)]
    for y,dx in ((7.25,-.7),(7.25,0),(7.25,.7)): wirep((-12.4+dx,y,-22),(-12.4+dx,y,22),.8,.012,'1a1a1c',14)
    with at(-8.6,0,8.9,-math.pi/2): tube('metal',[(0,0,0),(0,2.7,0)],.035,7,T('b8bcc0')); [add('gloss',[(.36*s,2.62,.05),(0,2.02,.05),(-.36*s,2.62,.05)],[(0,0,1)]*3,[(0,0)]*3,[0,1,2],C('d03028')) for s in (1,)]; bigtext('止まれ',.15,0,2.47,.06,0,(.95,.95,.95),'gloss',.002)
    bike(-13.4,4.3,1.5,'3a6ac0'); bike(-13.3,-3.6,1.5,'c84a3a')
    [pot(x,z,s,c) for x,z,s,c in ((-15.6,2.55,.9,'a8603a'),(-20.6,2.5,.8,'4a6a8a'),(-17.4,2.5,.7,'8a8478'))]
    for x,z in ((-13.3,10.4),(-13.3,-10.2)): cone(x,z)
CF.extra=lambda: both(X)
""")

CFG['rooftop']=dict(pre="""
HEX['_win']=1; CF.sky=.5; CF.sun=.95; CF.neon=1.
""")
CFG['harbor']=dict(pre="""
CF.sky=.5; CF.sun=.95; CF.remap.update(floor='conc')
""")
CFG['shrine']=dict(pre="""
CF.sky=.52; CF.sun=.95; CF.neon=1.
""")
CFG['onsen']=dict(pre="""
CF.sky=.75; CF.sun=.9; CF.neon=1.5
""")
CFG['yuuen']=dict(pre="""
HEX['_win']=1; CF.sky=1.9; CF.sun=.9; CF.neon=2.1; CF.sub=1.05
""")
