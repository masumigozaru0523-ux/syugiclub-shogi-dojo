# 各階の扉の外の写し絵（かごの中から見た景色）
from playwright.sync_api import sync_playwright
import cv2,numpy as np,math,json
E={'lobby':(-2.4,-8.8,0),'hall':(6.5,8.8,math.pi),'casino':(-11.8,0,math.pi/2),'arena':(-11.8,7,math.pi/2),'metro':(-11,11.1,math.pi),'sky':(0,4.55,0)}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1200,'height':1000})
    pg.add_init_script("window.__skHour=12;localStorage.setItem('shogi-avatar-v1', JSON.stringify({n:'みる', look:{v:2,orig:true}}));localStorage.setItem('shogi-dojo-q-v2','2');")
    pg.goto('http://localhost:3100/'); pg.wait_for_timeout(3000); pg.evaluate("() => { ['ykacc','intro'].forEach(i=>{const e=document.getElementById(i);e&&e.remove()}); window.openDojo3D(); }")
    for i in range(60):
        pg.wait_for_timeout(1000)
        if pg.evaluate("() => !!(YGDojoState().active && YGDojoState().mode==='dojo')"): break
    pg.add_style_tag(content="#dj3>*:not(canvas),.dj3-hud{opacity:0!important}#xmfx{display:none!important}")
    for r,(x,z,a) in E.items():
        pg.evaluate(f"()=>__dojoRoom('{r}')"); pg.wait_for_timeout(22000 if r=='sky' else 10000); s,c=math.sin(a),math.cos(a); d=-2.26; q=[x+s*d,1.64,z+c*d,x+s*9,1.64,z+c*9]
        pg.add_style_tag(content='body>*:not(#dj3){visibility:hidden!important}'); pg.evaluate("()=>{const g=__dojoRM[__dojoD.room].group;let s=g;while(s.parent)s=s.parent;s.traverse(o=>{if(o.isSprite||(o.geometry&&(o.geometry.type==='RingGeometry'||o.geometry===__dojoD.gOrb||o.geometry===__dojoD.gOrbR))||(o.isGroup&&o.parent===s&&o!==g))o.visible=false})}")
        pg.evaluate(f"()=>{{window.__dojoCamFix={json.dumps(q)};const c=__dojoCam();c.near=2.62;c.fov=75;c.updateProjectionMatrix()}}"); pg.wait_for_timeout(3000); pg.screenshot(path='/tmp/_o.png'); im=cv2.imread('/tmp/_o.png'); cut=int(1000*.902); im[cut:]=im[cut-1:cut-1-(1000-cut):-1]; cv2.imwrite(f'/home/claude/atb/ev_{r}.webp',im,[64,78]); cv2.imwrite(f'/tmp/evo_{r}.jpg',cv2.resize(im,(600,500)))
        pg.evaluate("()=>{const c=__dojoCam();c.near=.1;c.fov=60;c.updateProjectionMatrix();window.__dojoCamFix=null}")
    b.close()
