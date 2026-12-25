from playwright.sync_api import sync_playwright
import cv2
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for n,h in (('d',12),('e',16.7),('n',21)):
        pg=b.new_page(viewport={'width':2048,'height':340})
        pg.add_init_script(f"window.__skHour={h};localStorage.setItem('shogi-avatar-v1', JSON.stringify({{n:'みる', look:{{v:2,orig:true}}}}));localStorage.setItem('shogi-dojo-q-v2','2');")
        pg.goto('http://localhost:3100/'); pg.wait_for_timeout(3000); pg.evaluate("() => { ['ykacc','intro'].forEach(i=>{const e=document.getElementById(i);e&&e.remove()}); window.openDojo3D(); }")
        for i in range(60):
            pg.wait_for_timeout(1000)
            if pg.evaluate("() => !!(YGDojoState().active && YGDojoState().mode==='dojo')"): break
        pg.add_style_tag(content="#dj3>*:not(canvas),.dj3-hud{opacity:0!important}#xmfx{display:none!important}"); pg.evaluate("()=>__dojoRoom('sky')")
        for i in range(90):
            pg.wait_for_timeout(1000)
            if pg.evaluate("()=>window.__sj&&__sj.ready===2&&!__sj.sm"): break
        pg.evaluate("()=>{window.__dojoCamFix=[0,-191,44,-42,-186.5,120];const c=__dojoCam();c.fov=26;c.near=6;c.updateProjectionMatrix()}"); pg.wait_for_timeout(4000); pg.screenshot(path='/tmp/_w.png'); im=cv2.imread('/tmp/_w.png'); cv2.imwrite(f'/home/claude/atb/at_win_{n}.webp',im,[64,82]); cv2.imwrite(f'/tmp/win_{n}.jpg',im); pg.close()
    b.close()
