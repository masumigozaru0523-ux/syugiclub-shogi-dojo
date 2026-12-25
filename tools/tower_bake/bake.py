# 吹き抜けから見える「となりの階」の絵を、部屋を正面から写して作る
from playwright.sync_api import sync_playwright
import base64,cv2,numpy as np,os
OUT='/home/claude/atb/'; os.makedirs(OUT,exist_ok=True)
JS='''([w,h,p,look,up,far])=>{const T=THREE,r=__dojoRM[__dojoD.room],R=__dojoGL();let s=r.group;while(s.parent)s=s.parent;const hid=[];s.traverse(o=>{if(!o.visible)return;if(o.isSprite||o.isPoints||o.userData.atTree||o.userData.atBack||(o.isMesh&&(o.geometry.type==='RingGeometry'||o.userData.atBack))||(o.geometry&&(o.geometry===__dojoD.gOrb||o.geometry===__dojoD.gOrbR))||(o.isGroup&&o.parent===s&&o!==r.group)){o.visible=false;hid.push(o)}});
const rf=[];s.traverse(o=>{if(o.isMesh&&up[2]===-1)[].concat(o.material).forEach(m=>{if(m.roughness!=null){rf.push([m,m.roughness]);m.roughness=1}})});const c=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,far);c.position.set(...p);c.up.set(...up);c.lookAt(...look);c.updateMatrixWorld();const pr=R.getPixelRatio(),px=2048;R.setPixelRatio(1);R.setSize(px,Math.round(px*h/w),false);const f=s.fog;s.fog=null;R.render(s,c);const u=R.domElement.toDataURL('image/png');s.fog=f;hid.forEach(o=>o.visible=true);rf.forEach(([m,q])=>m.roughness=q);R.setPixelRatio(pr);R.setSize(innerWidth,innerHeight,false);return u}'''
V={'lobby':{'l_f':[24,18,[0,3.2,0],[0,0,0],[0,0,-1],3.4],'l_n':[24,4,[0,2,-6.6],[0,2,-9],[0,1,0],3.2],'l_s':[24,4,[0,2,7.4],[0,2,9],[0,1,0],3],'l_e':[18,4,[9.4,2,0],[12,2,0],[0,1,0],3.4],'l_w':[18,4,[-9.4,2,0],[-12,2,0],[0,1,0],3.4]},
'hall':{'h_c':[24,18,[0,2.75,0],[0,4,0],[0,0,1],1.6],'h_n':[24,4.2,[0,2.1,-7],[0,2.1,-9],[0,1,0],3],'h_s':[24,4.2,[0,2.1,7],[0,2.1,9],[0,1,0],3],'h_e':[18,4.2,[9.8,2.1,0],[12,2.1,0],[0,1,0],3],'h_w':[18,4.2,[-9.8,2.1,0],[-12,2.1,0],[0,1,0],3]}}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1000,'height':600}); er=[]
    pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.on('console',lambda c:c.type in('error','warning') and 'GPU' not in c.text and er.append(c.text[:900]))
    pg.add_init_script("window.__skHour=12;localStorage.setItem('shogi-avatar-v1', JSON.stringify({n:'みる', look:{v:2,orig:true}}));localStorage.setItem('shogi-dojo-q-v2','2');")
    pg.goto('http://localhost:3100/'); pg.wait_for_timeout(3000); pg.evaluate("() => { ['ykacc','intro'].forEach(i=>{const e=document.getElementById(i);e&&e.remove()}); window.openDojo3D(); }")
    for i in range(60):
        pg.wait_for_timeout(1000)
        if pg.evaluate("() => !!(YGDojoState().active && YGDojoState().mode==='dojo')"): break
    for r in V:
        pg.evaluate(f"()=>__dojoRoom('{r}')"); pg.wait_for_timeout(11000)
        for n,a in V[r].items():
            u=pg.evaluate(JS,a); im=cv2.imdecode(np.frombuffer(base64.b64decode(u.split(',')[1]),np.uint8),1); H,W=im.shape[:2]
            for (nm,x0,x1,y0,y1) in (('l_e',.07,.80,.24,.76),('l_n',.735,.885,.20,.84),('h_s',.705,.885,.26,.74)):
                if nm==n: a=slice(int(y0*H),int(y1*H)),slice(int(x0*W),int(x1*W)); im[a]=cv2.GaussianBlur(im[a],(0,0),9)
            cv2.imwrite(OUT+f'at_{n}.webp',im,[64,78]); cv2.imwrite(OUT+f'at_{n}_lo.webp',cv2.resize(im,(W//2,H//2),interpolation=cv2.INTER_AREA),[64,74]); cv2.imwrite(OUT+n+'.jpg',cv2.resize(im,(1000,int(1000*H/W)),interpolation=cv2.INTER_AREA))
    print(list(dict.fromkeys(er))[:6]); b.close()
