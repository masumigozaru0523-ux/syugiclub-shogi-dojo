# 看板・値札・時計・ポスターの絵を1枚にまとめる
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import math,random,numpy as np
F='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
S=2048; im=Image.new('RGB',(S,S),(230,226,214)); d=ImageDraw.Draw(im); R={}; cur=[0,0,0]
def cell(k,w,h):
    if cur[0]+w>S: cur[0]=0; cur[1]+=cur[2]; cur[2]=0
    x,y=cur[0],cur[1]; cur[0]+=w; cur[2]=max(cur[2],h); R[k]=((x+3)/S,(y+3)/S,(x+w-3)/S,(y+h-3)/S); return x,y
def text(x,y,w,h,t,fg,pad=.12,vert=False,st=0,sf=None):
    if vert:
        n=len(t); s=int(min(w*(1-2*pad),h*(1-2*pad)/n)); f=ImageFont.truetype(F,s)
        for i,c in enumerate(t): d.text((x+w/2,y+h/2+(i-(n-1)/2)*s*1.03),c,font=f,fill=fg,anchor='mm',stroke_width=st,stroke_fill=sf)
        return
    s=int(h*(1-2*pad)); f=ImageFont.truetype(F,s)
    while d.textlength(t,font=f)>w*(1-pad*.9): s-=2; f=ImageFont.truetype(F,s)
    d.text((x+w/2,y+h/2),t,font=f,fill=fg,anchor='mm',stroke_width=st,stroke_fill=sf)
def board(k,t,bg,fg,w=512,h=128,sub=None):
    x,y=cell(k,w,h); d.rectangle([x,y,x+w,y+h],fill=bg); d.rectangle([x+7,y+7,x+w-8,y+h-8],outline=fg,width=4); text(x,y,w,h*(1 if not sub else .72),t,fg)
    if sub: text(x,y+h*.62,w,h*.34,sub,fg)
x,y=cell('main',1024,256); d.rectangle([x,y,x+1024,y+256],fill=(24,58,92)); d.rectangle([x+12,y+12,x+1011,y+243],outline=(255,206,84),width=7)
for i in range(9): cx=x+i*128; d.arc([cx-64,y+196,cx+64,y+296],180,360,fill=(120,190,220),width=9)
text(x,y-6,1024,230,'しおまち市場',(255,246,224),st=8,sf=(214,66,48))
board('pink','ピンクの陣地',(250,246,240),(220,34,106),512,128); board('green','みどりの陣地',(250,246,240),(16,120,108),512,128)
board('fish','鮮魚',(28,84,140),(255,255,255),256,128); board('veg','青果',(66,130,52),(255,250,220),256,128); board('shell','貝・えび',(206,74,48),(255,246,220),256,128); board('lamp','ちょうちん',(120,30,34),(255,214,110),256,128); board('ramune','ラムネ',(70,170,196),(255,255,255),256,128); board('dry','ひもの',(120,84,48),(255,240,200),256,128)
board('park','荷さばき場',(244,196,52),(30,28,24),512,128); board('water','足もと注意',(244,196,52),(30,28,24),512,128)
x,y=cell('line',512,128); d.rectangle([x,y,x+512,y+128],fill=(245,245,240)); text(x,y,512,80,'SHIOMACHI LINE',(30,60,90)); text(x,y+70,512,54,'SHMU 204817 6',(30,60,90))
for i,(p,c) in enumerate([('¥120',(200,30,40)),('¥380',(200,30,40)),('¥50',(30,90,160)),('大漁!',(210,60,20)),('旬',(30,110,60)),('特売',(200,30,40)),('朝どれ',(30,90,160)),('甘い',(200,60,90))]):
    x,y=cell('p%d'%i,128,96); d.rectangle([x,y,x+128,y+96],fill=(255,250,232)); d.rectangle([x+4,y+4,x+123,y+91],outline=c,width=4); text(x,y,128,96,p,c,.16)
x,y=cell('clock',256,256); d.rectangle([x,y,x+256,y+256],fill=(40,60,74)); d.ellipse([x+6,y+6,x+249,y+249],fill=(206,170,92)); d.ellipse([x+18,y+18,x+237,y+237],fill=(252,248,236))
for i in range(60):
    a=i*math.pi/30; r0=86 if i%5==0 else 97; d.line([x+128+r0*math.sin(a),y+128-r0*math.cos(a),x+128+104*math.sin(a),y+128-104*math.cos(a)],fill=(30,40,52),width=7 if i%5==0 else 2)
for a,l,w in ((-.95,58,13),(.95,88,8)): d.line([x+128-14*math.sin(a),y+128+14*math.cos(a),x+128+l*math.sin(a),y+128-l*math.cos(a)],fill=(24,34,48),width=w)
d.ellipse([x+118,y+118,x+138,y+138],fill=(200,60,44))
def poster(k,t,sub,bg,fg,draw):
    x,y=cell(k,256,384); d.rectangle([x,y,x+256,y+384],fill=(250,246,234)); d.rectangle([x+10,y+10,x+245,y+373],fill=bg); draw(x,y); text(x,y+262,256,70,t,fg); text(x,y+326,256,40,sub,fg)
def fish(x,y):
    for j,(cy,s) in enumerate(((90,1),(180,.8))):
        cx=x+128+(-14 if j else 10); d.ellipse([cx-78*s,y+cy-32*s,cx+58*s,y+cy+32*s],fill=(240,244,248)); d.polygon([(cx+46*s,y+cy),(cx+92*s,y+cy-30*s),(cx+92*s,y+cy+30*s)],fill=(240,244,248)); d.ellipse([cx-58*s,y+cy-12*s,cx-44*s,y+cy+2*s],fill=(20,30,50)); d.arc([cx-46*s,y+cy-26*s,cx-14*s,y+cy+26*s],-80,80,fill=(120,150,180),width=5)
def wave(x,y):
    d.ellipse([x+70,y+40,x+186,y+156],fill=(236,84,50))
    for j in range(4):
        for i in range(5): d.arc([x+6+i*52-(j%2)*26,y+150+j*26,x+66+i*52-(j%2)*26,y+210+j*26],180,360,fill=(255,255,255),width=7)
def paintd(x,y):
    random.seed(3)
    for c in ((240,50,130),(30,170,150)):
        for i in range(9): r=random.randint(12,46); a,b=random.randint(40,215),random.randint(50,230); d.ellipse([x+a-r//1.4,y+b-r//1.4,x+a+r//1.4,y+b+r//1.4],fill=c)
poster('po1','朝市','まいにち 5:00',(34,92,150),(255,255,255),fish); poster('po2','潮まつり','12月24日',(28,120,150),(255,246,210),wave); poster('po3','塗り勝負','参加者募集',(252,232,120),(40,30,30),paintd)
# 倉庫の窓・シャッター（遠景）
x,y=cell('win',256,256); d.rectangle([x,y,x+256,y+256],fill=(98,110,118))
for i in range(4):
    for j in range(3): d.rectangle([x+10+i*61,y+12+j*82,x+60+i*61,y+82+j*82],fill=[(64,84,104),(84,108,130),(200,186,140)][(i*7+j*5)%3 if (i+j)%4==0 else (i+j)%2]); d.line([x+35+i*61,y+12+j*82,x+35+i*61,y+82+j*82],fill=(98,110,118),width=4)
x,y=cell('shut',256,256); d.rectangle([x,y,x+256,y+256],fill=(150,156,158))
for i in range(0,256,16): d.rectangle([x,y+i,x+256,y+i+4],fill=(104,110,114))
x,y=cell('lan',256,128); d.rectangle([x,y,x+256,y+128],fill=(214,52,38)); [d.line([x,y+i,x+256,y+i],fill=(168,34,26),width=2) for i in range(0,128,12)]; text(x,y,128,128,'市',(255,250,230),.18); text(x+128,y,128,128,'市',(255,250,230),.18)
cur[0]=0; cur[1]=896-0; cur[2]=0
board('st_main','うみかぜ駅',(20,64,110),(255,255,255),512,128,'UMIKAZE  STATION')
for k,t,c in (('t1','1番のりば',(214,66,48)),('t2','2番のりば',(30,120,90)),('t3','3番のりば',(40,90,170))): board(k,t,(252,252,248),c,256,128)
board('exit','出口 →',(250,206,40),(24,24,24),256,128); board('kiosk','売店',(214,66,48),(255,250,220),256,128)
board('gd','水上ガーデン',(46,94,58),(255,246,214),256,128)
# 使い込んだ感じの汚れ
a=np.asarray(im,np.float32); r=np.random.default_rng(1); n=np.zeros((S,S),np.float32)
for k in (8,32,128): n+=np.asarray(Image.fromarray((r.random((k,k))*255).astype(np.uint8)).resize((S,S),Image.BICUBIC),np.float32)/255/3
a*=(.86+.24*n)[...,None]; im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)).crop((0,0,2048,1024)); R={k:(v[0],v[1]*2,v[2],v[3]*2) for k,v in R.items()}; im.save('tex/sign_c.webp',quality=90)

