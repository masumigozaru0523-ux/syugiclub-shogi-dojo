import sys,base64,cv2,numpy as np,os; sys.path.insert(0,'/tmp/ny'); from playwright.sync_api import sync_playwright
def boot(p,W,H):
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(); pg.on('pageerror',lambda e:print('PE',e)); pg.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None); pg.goto('http://localhost:3100/lib3/'); pg.set_content('<body></body>'); pg.add_script_tag(path='/home/claude/tscheck/public/lib3/three.min.js'); pg.evaluate(open('/tmp/ny/chr.js').read()); pg.evaluate(f'CHR({W},{H})'); return b,pg
def shot(pg,m,t): return cv2.imdecode(np.frombuffer(base64.b64decode(pg.evaluate(f"__c.shot('{m}',{t})").split(',')[1]),np.uint8),cv2.IMREAD_UNCHANGED)
if __name__=='__main__':
    with sync_playwright() as p:
        b,pg=boot(p,660,960); L=[]
        for m,t in (('talk',.1),('wave',.1),('point',.2),('bow',.5)):
            i=shot(pg,m,t).astype('f4'); a=i[...,3:]/255; L.append((i[...,:3]*a+np.array([70,60,90])*(1-a)).astype('u1'))
        ref=cv2.imread('/tmp/ny/mv/a.png'); ref=cv2.resize(ref,(558,960)); cv2.imwrite('/tmp/ny/c.jpg',np.hstack(L+[ref])); b.close()
