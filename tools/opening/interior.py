import os, json
from playwright.sync_api import sync_playwright
proxy = os.environ.get('HTTPS_PROXY')
FPS = 24
# (room, seconds, cam start [px,py,pz,lx,ly,lz], cam end)
SHOTS = [
 ('lobby', 3.2, [-1.4,1.7,8.6, 0,2.4,-6], [-1.1,2.5,5.0, 0,3.5,-9]),
 ('casino', 1.3, [-6.5,2.3,6.6, 3,1.0,-2], [-3.8,2.2,6.8, 4,1.0,-2.5]),
 ('slots', 1.3, [-10.4,2.0,7.6, 5,1.4,-3], [-8.4,2.0,7.0, 6,1.4,-4]),
 ('chess', 1.3, [9.4,2.3,7.4, -6,1.2,-3], [7.0,2.1,7.6, -6,1.2,-2]),
 ('games', 1.3, [3.4,2.1,-6.6, -10,1.1,3], [1.2,2.1,-6.4, -10,1.1,4]),
 ('amuse', 1.4, [5.6,2.3,-2.2, -10,1.4,5], [5.6,2.1,1.0, -11,1.4,7]),
]
INIT = """
window.__vclock = { on: false, t: 0 };
const __pn = performance.now.bind(performance), __raf0 = window.requestAnimationFrame.bind(window), __q = [];
performance.now = () => window.__vclock.on ? window.__vclock.t : __pn();
window.requestAnimationFrame = cb => { if (window.__vclock.on) { __q.push(cb); return __q.length; } return __raf0(cb); };
window.__step = dt => { window.__vclock.t += dt * 1000; const c = __q.splice(0); c.forEach(f => { try { f(window.__vclock.t); } catch (e) { console.error(e); } }); };
localStorage.setItem('shogi-avatar-v1', JSON.stringify({n:'ゲスト', look:{v:2,orig:true,vrm:'dress'}}));
"""
with sync_playwright() as p:
    b = p.chromium.launch(proxy={'server': proxy, 'bypass': 'localhost'}, args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':1280,'height':720}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script(INIT)
    pg.goto('http://localhost:3100/'); pg.wait_for_timeout(3000)
    pg.evaluate("() => { for (const x of [...document.body.children]) if (getComputedStyle(x).position==='fixed') x.style.display='none'; }")
    pg.evaluate("() => window.openDojo3D()")
    for i in range(60):
        pg.wait_for_timeout(1000)
        if pg.evaluate("() => !!(window.__dojoD && __dojoD.active && __dojoD.mode==='dojo')"): break
    pg.add_style_tag(content="#dj3 > :not(canvas){display:none!important} body > :not(#dj3){visibility:hidden!important} #dj3{visibility:visible!important}")
    n = 0; cur = None
    for rid, sec, a, z in SHOTS:
        if rid != cur:
            pg.evaluate("() => { window.__vclock.on = false; }")
            if rid != 'lobby' or cur is not None: pg.evaluate(f"() => __dojoElev('{rid}')"); pg.wait_for_timeout(11000)
            else: pg.wait_for_timeout(6000)
            cur = rid
            pg.evaluate("""(rid) => { const g = __dojoRM[rid].group.parent || __dojoRM[rid].group; g.traverse(o => { if (o.userData && typeof o.userData.set === 'function') o.visible = false; }); }""", rid)
            pg.evaluate("() => { window.__vclock.t = performance.now(); window.__vclock.on = true; }")
            pg.wait_for_timeout(300)
        frames = int(round(sec * FPS))
        for f in range(frames):
            k = f / max(1, frames - 1); k = k * k * (3 - 2 * k) * .85 + k * .15
            c = [a[i] + (z[i] - a[i]) * k for i in range(6)]
            pg.evaluate(f"() => {{ window.__dojoCamFix = {json.dumps(c)}; window.__step(1/{FPS}); }}")
            pg.screenshot(path=f'/home/claude/opening/int/f{n:04d}.jpg', type='jpeg', quality=92); n += 1
        print(rid, 'frames', frames, flush=True)
    print('total', n, errs[:4]); b.close()
