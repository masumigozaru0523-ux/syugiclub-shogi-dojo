from playwright.sync_api import sync_playwright
import base64,json,sys,time
sys.path.insert(0,'/tmp/ny'); from tl import cam
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def boot(p,W=1280,H=720):
    b=p.chromium.launch(args=A); pg=b.new_page(viewport={'width':640,'height':360}); pg.on('pageerror',lambda e:print('PE',str(e)[:300])); pg.on('console',lambda m:print('C',m.text[:300]) if m.type in('error','warning') and 'GPU' not in m.text and 'Audio' not in m.text else None)
    pg.add_init_script("window.__skHour=6.2"); pg.goto('http://localhost:3100/op_dev.html'); pg.wait_for_timeout(5000); pg.evaluate('()=>YGProps().then(()=>1)'); pg.evaluate(open('/tmp/ny/ext.js').read())
    print(pg.evaluate(f"EXT({W},{H})")); 
    for i in range(120):
        pg.wait_for_timeout(1000); pg.evaluate("()=>__extL.R.render(__extL.sc,__extL.cam)") if i%8==0 else None
        if pg.evaluate("__extL.city.ready")==2: break
    print('city',i); return b,pg
if __name__=='__main__':
    with sync_playwright() as p:
        b,pg=boot(p)
        for s in sys.argv[1:]:
            n,t=s.split(':'); t0=time.time(); d=pg.evaluate(f"__extL.shot({json.dumps(cam(n,float(t)))})"); open(f'/tmp/ny/x_{n}_{t}.jpg','wb').write(base64.b64decode(d.split(',')[1])); print(n,t,round(time.time()-t0,2),flush=True)
        b.close()
