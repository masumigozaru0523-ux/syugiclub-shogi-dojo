import os, sys, base64
from playwright.sync_api import sync_playwright
proxy = os.environ.get('HTTPS_PROXY')
FPS = 24
segs = [('a', 0.0, 10.0), ('b', 10.0, 15.5)]
with sync_playwright() as p:
    b = p.chromium.launch(proxy={'server': proxy, 'bypass': 'localhost'}, args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':1280,'height':720}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:3200/op/ext.html'); pg.wait_for_function('window.ready', timeout=60000)
    for name, t0, t1 in segs:
        os.makedirs(f'ext_{name}', exist_ok=True)
        n = int(round((t1 - t0) * FPS))
        for f in range(n):
            t = t0 + f / FPS
            u = pg.evaluate(f"() => {{ renderAt({t:.5f}); return document.querySelector('canvas').toDataURL('image/jpeg', .92); }}")
            open(f'ext_{name}/f{f:04d}.jpg','wb').write(base64.b64decode(u.split(',')[1]))
        print(name, n, flush=True)
    print(errs[:3]); b.close()
