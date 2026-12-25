from playwright.sync_api import sync_playwright
import base64,cv2,numpy as np
src=open('/home/claude/tscheck/dist/games/asia/view.js').read().split('\n'); L=[i for i,l in enumerate(src) if 'const MN = $c(440' in l][0]; src[L]=src[L].replace('440','2048').replace('999','9999')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1000,'height':600})
    pg.route('**/games/asia/view.js',lambda r:r.fulfill(body='\n'.join(src),content_type='text/javascript')); pg.goto('http://localhost:3100/games/asia/index.html'); pg.wait_for_timeout(8000)
    im=cv2.imdecode(np.frombuffer(base64.b64decode(pg.evaluate("()=>VIEW.mini.toDataURL('image/png')").split(',')[1]),np.uint8),1); b.close()
h,w=im.shape[:2]; m=(np.abs(im.astype(int)-[143,116,23]).sum(2)>12).astype(np.uint8); d=cv2.distanceTransform(1-m,2,5); s=im.astype(np.float32); sea=m==0
for r,k in ((46,14),(30,16),(14,26)): s[sea&(d<r)]+=k
sh=cv2.GaussianBlur(np.roll(m,(9,6),(0,1)).astype(np.float32),(0,0),4); s[sea]*=(1-.45*sh[sea])[:,None]
e=cv2.morphologyEx(m,cv2.MORPH_GRADIENT,np.ones((5,5),np.uint8)); s[e>0]=s[e>0]*.35+np.array([24,30,40])*.65
g=np.linspace(0,1,h)[:,None,None]; s*=1.03-.10*g; T=int(w*1.80/2.60); y0=max(0,(h-T)//2); s=s[y0:y0+T]; o=np.clip(s,0,255).astype(np.uint8); cv2.rectangle(o,(18,18),(w-18,o.shape[0]-18),(80,180,225),7); cv2.rectangle(o,(34,34),(w-34,o.shape[0]-34),(80,180,225),2)
G='/home/claude/tscheck/public/games/'; cv2.imwrite(G+'asia/table.webp',o,[64,82]); print(o.shape)
for n,(x0,x1,y0,y1) in {'kyukoka':(330,1280,60,540),'sakishima':(400,1280,70,515)}.items():
    c=cv2.imread(f'/tmp/g_{n}c.png')[y0:y1,x0:x1]; cv2.imwrite(G+n+'/cover.webp',cv2.resize(c,(1024,512),interpolation=cv2.INTER_CUBIC),[64,86])
