# ゲーム用の旗（実在の旗ではない）：帯の色と、しるしの組み合わせ
import json,math
from PIL import Image,ImageDraw,ImageFilter
s=open('map-data.js').read(); M=json.loads(s[s.index('window.MAP=')+11:s.index(';\nwindow.FLAGS')]); F=M['flags']
W,H,Q=128,96,3; n=-(-len(F)//8)*8; im=Image.new('RGB',(W*8,H*(n//8)),'#222')
Y='#f0c23a';O='#fbf7ec';K='#22262c'
# 種類: h=横帯 v=たて帯 x=ななめ q=四つわり b=ふち ; しるし
D={'de':('h',['#22262c','#8d949b','#c4a04a'],'gear',O),'gb':('q',['#27407a','#b8364a'],'lion',Y),'fr':('v',['#2f55a0',O,'#c8404a'],'lys','#2f55a0'),'it':('v',['#2f8a4f',O,'#c8483f'],'column','#7a6a3a'),'su':('h',['#b8302a','#b8302a'],'wheat',Y),'pl':('h',[O,'#c8324a'],'eagle','#c8324a'),'es':('h',['#c8402f',Y,'#c8402f'],'tower','#7a3a24'),'pt':('v',['#2f7a4f','#c23a32'],'ship',Y),'ie':('v',['#3f9a5a',O,'#e8923a'],'clover','#2f7a4a'),'nl':('h',['#c23a32',O,'#2f55a0'],'mill','#d8782a'),'be':('v',[K,Y,'#c8382f'],'lion',K),'ch':('b',['#c8322a',O],'mount',O),'dk':('x',['#c03a42',O],'crown',Y),'no':('x',['#27508a',O],'boat',O),'se':('x',['#2f6ab0',Y],'crown',Y),'fi':('x',[O,'#2f62a8'],'pine','#2f62a8'),'ee':('h',['#3f7fc0',K,O],'sun',Y),'lv':('h',['#8a2f3f',O,'#8a2f3f'],'star','#8a2f3f'),'lt':('h',[Y,'#3f7a4f','#b8383a'],'horse',O),'hu':('h',['#c23f3f',O,'#3f8050'],'crown','#a07a2a'),'sk':('h',[O,'#3a5aa8','#c23a42'],'mount',O),'ro':('v',['#27488a',Y,'#c23a32'],'eagle',K),'yu':('h',['#2f55a0',O,'#c23a42'],'eagle','#27407a'),'bg':('h',[O,'#3f8a5a','#c83f3a'],'lion',Y),'gr':('s',['#3a78c0',O],'olive',O),'tr':('h',['#c0302a','#c0302a'],'tulip',O),
'jp':('b',[O,'#c23040'],'mountsun','#c23040'),'mk':('h',[Y,'#c8783a','#3a6a9a'],'orchid',O),'cn':('h',['#c23a32','#27508a'],'gate',Y),'mn':('v',['#b83a3a','#3a78b8','#b83a3a'],'horse',Y),'tb':('x',['#8a3a4a',Y],'mount',O),'th':('h',['#b83a42',O,'#2f4a8a',O,'#b83a42'],'elephant',Y),'in':('h',['#d8803a',O,'#3f8a5a'],'elephant','#27407a'),'np':('b',['#b0304a','#27488a'],'mount',O),'af':('v',[K,'#b0382f','#3f8050'],'mount',O),'ir':('h',['#3f9060',O,'#c0403f'],'lion',Y),'iq':('v',['#3a7a50',O,K],'palm','#3a7a50'),'sa':('h',['#2f7a4a','#2f7a4a'],'palm',O),'ye':('h',['#c0403a',O,K],'mount','#8a5a2a'),'eg':('h',['#3a8050','#3a8050'],'pyramid',Y),
'za':('h',['#d8803a',O,'#2f55a0'],'springbok','#7a4a24'),'lr':('s',['#b83a42',O],'ship','#27488a'),'us':('s',['#b8384a',O],'stars','#27407a'),'ca':('v',['#b83238',O,'#b83238'],'leaf','#b83238'),'mx':('v',['#3a8050',O,'#c0403a'],'cactus','#3a6a3a'),'cu':('s',['#2f55a0',O],'star','#c23a3a'),'ce':('h',['#4a8ac8',O,'#4a8ac8'],'bird','#3a8a5a'),'cb':('q',['#27508a','#c03a42'],'star',O),'co':('h',[Y,'#2f55a0','#c23a3a'],'bird',O),'ve':('h',[Y,'#2f55a0','#b8383f'],'stars',O),'ec':('h',['#e0b83a','#3a62a8','#c0403a'],'mount',O),'pe':('v',['#c23a42',O,'#c23a42'],'llama','#8a4a2a'),'bo':('h',['#c0403a',Y,'#3a8050'],'llama',O),'cl':('h',['#27488a',O,'#c03a3a'],'star',Y),'ar':('h',['#6aaad8',O,'#6aaad8'],'sun',Y),'uy':('s',[O,'#4a82c0'],'sun','#d8a02a'),'py':('h',['#c23a42',O,'#2f55a0'],'star','#d8a02a'),'br':('b',['#2f8a4f',Y],'bird','#27407a'),'au':('q',['#27407a','#3a6a9a'],'roo',Y),'nz':('q',['#1f3a6a','#2f6a7a'],'fern',O),
'eufed':('b',['#2f4a9a',Y],'stars',Y),'nordic':('x',['#3a6a9a',O],'boat',Y),'balkan':('h',['#2f4a8a',O,'#8a3a4a'],'eagle',Y),'arab':('h',[K,O,'#3a7a4a'],'palm','#b83a3a'),'andes':('h',[Y,'#2f55a0','#b8383f'],'llama',O),'sam':('b',['#2f7a8a',Y],'sun',Y),'cam':('h',['#3a78b8',O,'#3a78b8'],'stars','#3a78b8'),'seasia':('h',['#c0503a','#3a7a6a'],'elephant',O),'eastas':('b',['#2f6a8a',O],'gate',O),'africa':('h',['#3a7a4a',Y,'#b8402f'],'lion',K),'atlan':('x',['#27508a',O],'ship',O),'world':('b',['#2f7ab8',O],'globe',O)}
def star(d,x,y,r,c,k=5,a0=-math.pi/2):
    d.polygon([(x+math.cos(a0+i*math.pi/k)*(r if i%2==0 else r*.42),y+math.sin(a0+i*math.pi/k)*(r if i%2==0 else r*.42)) for i in range(2*k)],fill=c)
def emb(d,k,c,x,y,r):
    P=lambda L:d.polygon([(x+a*r,y+b*r) for a,b in L],fill=c); E=lambda a,b,w,h,f=c:d.ellipse([x+(a-w)*r,y+(b-h)*r,x+(a+w)*r,y+(b+h)*r],fill=f); R=lambda a,b,w,h:d.rectangle([x+a*r,y+b*r,x+(a+w)*r,y+(b+h)*r],fill=c); L=lambda pts,w:d.line([(x+a*r,y+b*r) for a,b in pts],fill=c,width=max(2,int(w*r)),joint='curve')
    if k=='star': star(d,x,y,r,c)
    elif k=='stars':
        for i in range(8): star(d,x+math.cos(i*math.pi/4)*r*.75,y+math.sin(i*math.pi/4)*r*.75,r*.26,c)
    elif k=='sun': 
        for i in range(12): a=i*math.pi/6; d.polygon([(x+math.cos(a-.13)*r*.6,y+math.sin(a-.13)*r*.6),(x+math.cos(a+.13)*r*.6,y+math.sin(a+.13)*r*.6),(x+math.cos(a)*r,y+math.sin(a)*r)],fill=c)
        E(0,0,.52,.52)
    elif k=='gear':
        for i in range(8): a=i*math.pi/4; d.polygon([(x+math.cos(a+t)*r*q,y+math.sin(a+t)*r*q) for t,q in[(-.2,.7),(-.15,1),(.15,1),(.2,.7)]],fill=c)
        E(0,0,.76,.76); E(0,0,.36,.36,K)
    elif k=='mount': P([(-1,.7),(-.35,-.5),(0,.1),(.3,-.8),(1,.7)])
    elif k=='mountsun': E(0,-.15,.5,.5); d.polygon([(x-r,y+.8*r),(x-.2*r,y+.1*r),(x+.2*r,y+.1*r),(x+r,y+.8*r)],fill='#3a5a8a')
    elif k=='column':
        R(-.8,.65,1.6,.2);R(-.8,-.85,1.6,.2)
        for q in(-.55,-.1,.35): R(q,-.6,.22,1.2)
    elif k=='tower': R(-.45,-.4,.9,1.2);R(-.6,-.75,.28,.4);R(-.14,-.75,.28,.4);R(.32,-.75,.28,.4);R(-.6,-.5,1.2,.18)
    elif k in('ship','boat'): P([(-1,.3),(1,.3),(.6,.8),(-.6,.8)]);R(-.05,-.9,.1,1.2);P([(.1,-.8),(.75,.1),(.1,.1)]);P([(-.1,-.6),(-.65,.1),(-.1,.1)])
    elif k=='clover':
        for a,b in((-.4,.05),(.4,.05),(0,-.45)): E(a,b,.38,.38)
        L([(0,.1),(.15,.95)],.14)
    elif k=='mill': 
        P([(-.3,.9),(.3,.9),(.18,-.1),(-.18,-.1)])
        for i in range(4): a=.4+i*math.pi/2; L([(0,-.2),(math.cos(a)*.85,-.2+math.sin(a)*.7)],.18)
    elif k=='crown': P([(-.9,.6),(-.9,-.5),(-.45,.05),(0,-.8),(.45,.05),(.9,-.5),(.9,.6)])
    elif k=='pine': P([(0,-1),(.5,-.3),(.25,-.3),(.7,.3),(.15,.3),(.15,.9),(-.15,.9),(-.15,.3),(-.7,.3),(-.25,-.3),(-.5,-.3)])
    elif k=='wheat':
        for s in(-1,1):
            L([(0,.95),(s*.6,.3),(s*.55,-.7)],.1)
            for i in range(5): E(s*(.62-.02*i)+s*.12,.3-i*.24,.13,.16)
        star(d,x,y-.1*r,r*.38,c,6)
    elif k=='lys': E(0,-.35,.24,.55);P([(-.8,.1),(-.6,-.5),(-.2,.3)]);P([(.8,.1),(.6,-.5),(.2,.3)]);R(-.6,.25,1.2,.16);P([(-.3,.4),(.3,.4),(0,.95)])
    elif k=='eagle': P([(0,-.9),(.16,-.45),(1,-.7),(.75,.1),(.3,.2),(.4,.9),(0,.6),(-.4,.9),(-.3,.2),(-.75,.1),(-1,-.7),(-.16,-.45)])
    elif k=='bird': P([(-1,-.2),(-.2,-.1),(.3,-.7),(.5,-.6),(.9,-.5),(.55,-.35),(.3,.3),(-.5,.8),(-.2,.2)])
    elif k in('lion','horse','springbok','llama','elephant','roo'):
        E(-.05,.05,.62,.34); 
        if k=='roo': E(-.1,.25,.35,.45);L([(-.2,.5),(-.9,.8)],.16);L([(.1,-.1),(.45,-.55)],.22);E(.5,-.65,.2,.15);L([(0,.6),(.35,.85)],.18)
        else:
            for q in(-.5,-.25,.25,.48): L([(q,.2),(q,.9)],.15)
            if k=='elephant': E(.6,-.15,.34,.34);L([(.85,0),(1,.7)],.15)
            elif k=='lion': E(.55,-.25,.4,.4);L([(-.6,-.05),(-1,-.5)],.09)
            elif k=='llama': L([(.45,0),(.6,-.75)],.2);E(.7,-.78,.22,.13);E(-.6,-.1,.12,.12)
            else: L([(.4,0),(.65,-.5)],.24);E(.78,-.52,.24,.14);L([(-.6,-.05),(-.85,.4)],.1);(L([(.62,-.6),(.5,-1)],.07) if k=='springbok' else None)
    elif k=='tulip': P([(-.5,-.7),(-.2,-.3),(0,-.85),(.2,-.3),(.5,-.7),(.45,.05),(0,.35),(-.45,.05)]);L([(0,.3),(0,.95)],.1);P([(0,.8),(.5,.2),(.2,.85)])
    elif k=='orchid':
        for i in range(5): a=-math.pi/2+i*2*math.pi/5; E(math.cos(a)*.5,math.sin(a)*.5,.34,.34)
        E(0,0,.18,.18,'#b0483a')
    elif k=='gate': R(-.75,-.35,.18,1.2);R(.57,-.35,.18,1.2);P([(-1,-.75),(1,-.75),(.85,-.5),(-.85,-.5)]);R(-.85,-.3,1.7,.14)
    elif k=='palm':
        L([(0,.95),(.08,-.2)],.13)
        for a in(-2.9,-2.3,-1.57,-.85,-.2): L([(.08,-.25),(.08+math.cos(a)*.75,-.25+math.sin(a)*.55+.12)],.16)
    elif k=='pyramid': P([(-1,.7),(-.25,-.7),(.5,.7)]);P([(.35,.2),(.55,-.1),(1,.7),(.62,.7)])
    elif k=='leaf': P([(0,-1),(.2,-.55),(.5,-.65),(.42,-.15),(.9,-.2),(.6,.25),(.7,.4),(.1,.45),(.1,.95),(-.1,.95),(-.1,.45),(-.7,.4),(-.6,.25),(-.9,-.2),(-.42,-.15),(-.5,-.65),(-.2,-.55)])
    elif k=='cactus': R(-.18,-.9,.36,1.8);R(-.75,-.35,.24,.6);R(-.75,.1,.7,.22);R(.5,-.55,.24,.6);R(.1,-.1,.64,.22)
    elif k=='olive' or k=='fern':
        L([(-.7,.8),(.6,-.8)],.09)
        for i in range(6): t=i/5; a=-.6+t*1.15; b=.65-t*1.4; E(a-.2,b-.08,.2,.1); E(a+.22,b+.12,.2,.1)
    elif k=='globe':
        d.ellipse([x-r*.9,y-r*.9,x+r*.9,y+r*.9],outline=c,width=int(r*.12)); d.ellipse([x-r*.4,y-r*.9,x+r*.4,y+r*.9],outline=c,width=int(r*.09)); L([(-.9,0),(.9,0)],.09);L([(-.75,-.45),(.75,-.45)],.07);L([(-.75,.45),(.75,.45)],.07)
for i,f in enumerate(F):
    k,cs,e,ec=D[f]; w,h=W*Q,H*Q; t=Image.new('RGB',(w,h),cs[0]); d=ImageDraw.Draw(t)
    if k=='h':
        for j,c in enumerate(cs): d.rectangle([0,h*j/len(cs),w,h*(j+1)/len(cs)],fill=c)
    if k=='v':
        for j,c in enumerate(cs): d.rectangle([w*j/len(cs),0,w*(j+1)/len(cs),h],fill=c)
    if k=='q': d.rectangle([0,0,w/2,h/2],fill=cs[1]); d.rectangle([w/2,h/2,w,h],fill=cs[1])
    if k=='b': m=h*.1; d.rectangle([m,m,w-m,h-m],outline=cs[1],width=int(h*.06))
    if k=='x': d.polygon([(0,h),(w*.28,h),(w,0),(w*.72,0)],fill=cs[1]); ec2=ec
    if k=='s':
        for j in range(4): d.rectangle([0,h*(2*j+1)/9,w,h*(2*j+2)/9],fill=cs[1])
    cx,cy,r=w/2,h/2,h*.31
    lum=lambda c:sum(int(c[q:q+2],16)*z for q,z in((1,.3),(3,.59),(5,.11)))
    if k in('x','s') or (k in('h','v') and len(cs)>1 and len(set(cs))>1) or k=='q':
        bg=O if lum(ec)<150 else '#2a3040'; bg=bg if k!='q' else cs[0]; d.ellipse([cx-r*1.35,cy-r*1.35,cx+r*1.35,cy+r*1.35],fill=bg,outline=ec,width=int(h*.02))
    emb(d,e,ec,cx,cy,r)
    im.paste(t.resize((W,H),Image.LANCZOS),((i%8)*W,(i//8)*H))
im.save('flags.webp',quality=90); im.save('flags.png'); print(im.size,len(F))
