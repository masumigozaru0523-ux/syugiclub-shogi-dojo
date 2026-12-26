# 1939 年ごろの国旗をまとめて 1 枚の絵にする。今と同じ旗は flag-icons（MIT）、当時だけ違う旗はここで描く。
# 使い方: npm pack flag-icons を展開した場所で python3 own.py（連邦の旗）→ python3 flags_real.py
import json,math,base64,re
from playwright.sync_api import sync_playwright
from fontTools.ttLib import TTFont; from fontTools.pens.svgPathPen import SVGPathPen
s=open('map-data.js').read(); F=json.loads(s[s.index('window.MAP=')+11:s.index(';\nwindow.FLAGS')])['flags']
R=lambda x,y,w,h,c:f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}"/>'
H3=lambda *c:''.join(R(0,480*i/len(c),640,480/len(c)+.5,q) for i,q in enumerate(c)); V3=lambda *c:''.join(R(640*i/len(c),0,640/len(c)+.5,480,q) for i,q in enumerate(c))
def star(x,y,r,c,n=5,k=.382,a=-90): return '<path fill="%s" d="M%sZ"/>'%(c,'L'.join('%.2f %.2f'%(x+math.cos(math.radians(a+i*180/n))*(r if i%2==0 else r*k),y+math.sin(math.radians(a+i*180/n))*(r if i%2==0 else r*k)) for i in range(2*n)))
raw=lambda c:open(f'package/flags/4x3/{c}.svg').read()
def inner(c): t=raw(c); return t[t.index('>',t.index('<svg'))+1:t.rindex('</svg>')]
def glyph(ch,x,y,h,c):
    f=TTFont('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'); g=f.getGlyphSet(); n=f.getBestCmap()[ord(ch)]; p=SVGPathPen(g); g[n].draw(p); from fontTools.pens.boundsPen import BoundsPen; b=BoundsPen(g); g[n].draw(b); x0,y0,x1,y1=b.bounds; k=h/(y1-y0); return f'<path fill="{c}" transform="translate({x-(x0+x1)/2*k} {y+(y0+y1)/2*k}) scale({k} {-k})" d="{p.getCommands()}"/>'
UJ=f'<svg x="0" y="0" width="320" height="240" viewBox="0 0 640 480">{inner("gb")}</svg>'
SHIELD='M0 0H100V60Q100 105 50 125Q0 105 0 60Z'
def shield(x,y,w,body,edge,ew=6): k=w/100; return f'<g transform="translate({x-w/2} {y}) scale({k})"><clipPath id="s"><path d="{SHIELD}"/></clipPath><g clip-path="url(#s)">{body}</g><path d="{SHIELD}" fill="none" stroke="{edge}" stroke-width="{ew}"/></g>'
lion=lambda t,c:f'<g transform="{t}" fill="{c}"><path d="M-62 6Q-60-16-34-16L18-18Q26-44 50-42Q74-40 74-18Q74-8 66-4L58 2Q54 20 50 26L52 54H62V62H38L34 30L4 26L-26 28L-34 54H-24V62H-50L-48 34Q-60 26-62 6Z"/><path d="M60-4L78 6L92-10L98-4L80 18L56 12Z"/><path d="M-60 4Q-92 0-86-30Q-82-46-94-50" fill="none" stroke="{c}" stroke-width="7" stroke-linecap="round"/><circle cx="-94" cy="-52" r="8"/></g>'
sword=lambda x,y,k,c:f'<g transform="translate({x} {y}) scale({k})" fill="{c}"><path d="M-150 14Q-60 34 92 6L92-8Q-50 14-150 14Z"/><path d="M92-22H102V22H92Z"/><path d="M102-7H140Q150-7 148 8Q146 18 136 16Q138 8 130 7H102Z"/></g>'
leaf=re.search(r'<path[^>]*d="(M[^"]{300,})"',raw('ca')).group(1)
C={}
C['de']=R(0,0,640,480,'#d3131f')+'<circle cx="320" cy="240" r="150" fill="#fff"/>'            # 真ん中のしるしは入れない（白い丸だけ）
C['it']=V3('#008c45','#f4f5f0','#cd212a')+shield(320,150,130,R(0,0,100,130,'#cf1520')+R(38,0,24,130,'#fff')+R(0,38,100,24,'#fff'),'#1a4aa0',12)
C['su']=R(0,0,640,480,'#cc1a1a')+glyph('☭',150,168,150,'#ffd42a')+star(150,56,30,'#ffd42a')+star(150,56,17,'#cc1a1a')
C['es']=R(0,0,640,480,'#c60b1e')+R(0,120,640,240,'#ffc400')
C['jp']=R(0,0,640,480,'#fff')+'<circle cx="313.6" cy="240" r="144" fill="#d7003a"/>'   # 大日本帝国の国旗（明治 3 年の決まり：丸は縦の 3/5、旗ざお側へ 1/100、紅色）
C['hu']=H3('#cd2a3e','#fff','#436f4d')+shield(320,150,150,R(0,0,50,130,'#cd2a3e')+''.join(R(0,16+i*32,50,16,'#fff') for i in range(4))+R(50,0,50,130,'#cd2a3e')+R(72,18,6,72,'#fff')+R(62,32,26,6,'#fff')+R(58,48,34,6,'#fff')+'<path fill="#2f7a4a" d="M50 130V100Q56 84 64 92Q74 74 86 92Q94 84 100 98V130Z"/>','#c9a030',5)+'<path fill="#e0b030" stroke="#7a5a10" stroke-width="3" d="M262 146Q256 96 320 88Q384 96 378 146Z"/><path fill="#e0b030" d="M316 60H324V68H332V76H324V90H316V76H308V68H316Z"/><path fill="#cd2a3e" d="M276 138Q274 110 304 104V138ZM364 138Q366 110 336 104V138Z"/>'
C['sk']=H3('#fff','#1b4a9c','#d62030')
C['yu']=H3('#0c4076','#fff','#de1f2b')
C['gr']=R(0,0,640,480,'#1f5fae')+R(272,0,96,480,'#fff')+R(0,192,640,96,'#fff')
C['mk']=R(0,0,640,480,'#fcc917')+R(0,0,320,60,'#ce2028')+R(0,60,320,60,'#0b57a4')+R(0,120,320,60,'#fff')+R(0,180,320,60,'#15151a')
C['cn']=inner('tw')
m=re.sub(r'<path fill="#(da2032|0066b3)" d="M(0|213)[^>]*>','',inner('mn')).replace('translate(-10.5 -37.3)scale(1.0989)','translate(205 -46)scale(1.08)').replace('#da2032','#c8202c').replace('#ffd900','#f6c52a')
C['mn']=R(0,0,640,480,'#c8202c')+m+'<path fill="#f6c52a" d="M320 446Q290 420 250 418Q262 450 320 456Q378 450 390 418Q350 420 320 446Z"/>'
rays=''.join('<path fill="%s" d="M320 210L%.1f %.1fL%.1f %.1fZ"/>'%(('#c8202c','#1c3f94')[i%2],320+900*math.cos(math.radians(-90+(i-.5)*30)),210+900*math.sin(math.radians(-90+(i-.5)*30)),320+900*math.cos(math.radians(-90+(i+.5)*30)),210+900*math.sin(math.radians(-90+(i+.5)*30))) for i in range(12))
C['tb']=rays+'<path fill="#fff" d="M320 190L560 480H80Z"/><circle cx="320" cy="190" r="58" fill="#ffc72c"/><path fill="#fff" d="M320 218L548 480H92Z"/>'+lion('translate(236 414) scale(.86)','#2f9a8a')+lion('translate(404 414) scale(-.86 .86)','#2f9a8a')+'<circle cx="320" cy="384" r="24" fill="#1c3f94"/><path fill="#e8641e" d="M320 296Q344 324 330 350H310Q296 324 320 296Z"/><circle cx="302" cy="350" r="11" fill="#c8202c"/><circle cx="338" cy="350" r="11" fill="#2f9a5a"/><circle cx="320" cy="338" r="11" fill="#1c5fb4"/><path fill="none" stroke="#ffc72c" stroke-width="26" d="M640 13H13V467H640"/>'
C['in']=R(0,0,640,480,'#c8102e')+UJ+'<circle cx="480" cy="300" r="96" fill="#e8b830"/>'+star(480,300,112,'#f4cc50',16,.80)+'<circle cx="480" cy="300" r="74" fill="#8ac4e8"/><circle cx="480" cy="300" r="56" fill="#f4cc50"/>'+star(480,300,54,'#fff')
C['ir']=H3('#1f9a4a','#fff','#d8202e')+'<g transform="translate(320 236) scale(.98)">'+star(-14,-22,50,'#f0b428',12,.72)+lion('translate(0 6)','#e0a020')+'<path fill="none" stroke="#b0b6c0" stroke-width="7" stroke-linecap="round" d="M92-8Q112-34 96-64"/></g>'
C['iq']=H3('#111','#fff','#0a7a3c')+'<path fill="#d0142a" d="M0 0L200 160V320L0 480Z"/>'+star(88,186,38,'#fff',7,.5)+star(88,294,38,'#fff',7,.5)
C['ye']=R(0,0,640,480,'#d0142a')+sword(320,240,1.35,'#fff')+''.join(star(x,y,34,'#fff') for x,y in((96,84),(544,84),(96,396),(544,396),(320,140)))
C['eg']=R(0,0,640,480,'#0a7a3c')+'<path fill="#fff" fill-rule="evenodd" d="M310 90A150 150 0 1 0 310 390A150 150 0 0 0 398 361A126 126 0 1 1 398 119A150 150 0 0 0 310 90Z"/>'+star(352,176,28,'#fff')+star(352,304,28,'#fff')+star(300,240,28,'#fff')
OFS=''.join(R(0,i*17.2,120,17.2,('#fff','#f08020')[i%2]) for i in range(7))+R(0,0,48,17.2*2.4,'#ae1c28')+R(0,13.8,48,13.8,'#fff')+R(0,27.6,48,13.8,'#21468b'); 
C['za']=H3('#f08020','#fff','#1c3a8c')+f'<svg x="196" y="206" width="90" height="68" viewBox="0 0 640 480" preserveAspectRatio="none">{inner("gb")}</svg><g transform="translate(354 190) rotate(90) scale(.84 .56)">{OFS}</g>'+R(362,206,90,22.7,'#c8202c')+R(362,228.7,90,22.7,'#fff')+R(362,251.4,90,22.6,'#1c3a8c')+R(362,206,22,68,'#0a7a3c')+'<rect x="362" y="206" width="90" height="68" fill="none" stroke="#0002" stroke-width="2"/>'
C['us']=''.join(R(0,i*480/13,640,480/13+.4,('#b22234','#fff')[i%2]) for i in range(13))+R(0,0,300,480*7/13,'#2a3a6e')+''.join(star(21+i*36.8,24+j*42,13.5,'#fff') for i in range(8) for j in range(6))
ml=lambda x,y,k:f'<path fill="#2f8a3a" transform="translate({x} {y}) scale({k}) translate(-320 -240)" d="{leaf}"/>'
C['ca']=R(0,0,640,480,'#c8102e')+UJ+shield(490,214,170,R(0,0,50,42,'#c8202c')+''.join(R(8,8+i*11,34,6,'#f4c430') for i in range(3))+R(50,0,50,42,'#f4c430')+'<path fill="#c8202c" d="M64 36Q62 22 70 18L66 8L78 6Q88 10 84 20L88 36H80L76 28L72 36Z"/>'+R(0,42,50,38,'#1c3f94')+'<path fill="#f4c430" d="M14 74Q10 52 28 48Q38 50 36 58L22 74Z"/>'+R(50,42,50,38,'#1c3f94')+''.join(f'<path fill="#f4c430" d="M{x} {y}l5 8-5 9-5-9z"/>' for x,y in((64,45),(86,45),(75,61)))+R(0,80,100,50,'#fff')+ml(35,93,.055)+ml(65,93,.055)+ml(50,109,.055),'#e8b830',4)
C['ve']=H3('#fccf0a','#1c3f94','#cf142b')+''.join(star(320+130*math.cos(math.radians(a)),306+130*math.sin(math.radians(a)),20,'#fff') for a in range(-162,-17,24))
C['ce']=inner('hn'); C['cb']=inner('do')
own=base64.b64encode(open('own.png','rb').read()).decode(); W,H=192,144; rows=-(-len(F)//8); h=''
for i,f in enumerate(F):
    x,y=i%8*W,i//8*H; st=f'position:absolute;left:{x}px;top:{y}px;width:{W}px;height:{H}px;'
    if i>=60: h+=f'<div style="{st}background:url(data:image/png;base64,{own}) -{x}px -{y}px"></div>'; continue
    t=C.get(f); t=raw(f) if t is None else f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 640 480">{t}</svg>'
    if f=='np': t=t.replace('viewBox="0 0 640 480"','viewBox="-145 0 640 480"')
    h+=f'<img style="{st}" src="data:image/svg+xml;base64,{base64.b64encode(t.encode()).decode()}">'
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':W*8,'height':H*rows}); g.set_content(f'<body style="margin:0;background:transparent">{h}'); g.wait_for_timeout(1500); g.screenshot(path='flags.png',omit_background=True); print(g.evaluate("[...document.images].filter(i=>!i.naturalWidth).length"),'枚が読めない'); b.close()
from PIL import Image
im=Image.open('flags.png').convert('RGBA'); im.save('flags.webp',quality=88,method=6); import os; print(im.size,os.path.getsize('flags.webp'),len(F))
b=Image.new('RGBA',im.size,(110,118,128,255)); b.alpha_composite(im); b.convert('RGB').save('/tmp/ny/fl.png')
