# python3 rooms.py scout|run [hour]  部屋の撮影
import sys,os,time,json,base64; sys.path.insert(0,'/home/claude/mk'); from film import *
B=30
S=[('hall','hall',[-6.5,2.5,6.8,0,1.0,.6],[-5.2,2.9,6.6,0,1.2,.6],62),('chess','chess',[-1.5,1.75,3.9,.1,.75,.6],[-.4,1.7,3.7,.1,.75,.6],60),('casino','casino',[5.6,2.1,6.2,0,.9,-1],[4.4,2.0,6.2,-.2,.95,-1],60),('slots','slots',[-.9,1.8,6.2,-.4,1.3,-6],[.7,1.75,5.8,.3,1.3,-6],60),('amuse','amuse',[8.5,2.6,7.5,-3,1.0,-4],[6.8,2.4,7.7,-4,1.0,-4],62),('arena','arena',[-4,2.4,8,0,1.8,-6],[-2,2.3,7.7,0,1.8,-6],62),('metro','metro',[-2,2.2,7.2,-10,1.5,-4],[-.4,2.0,6.8,-9.5,1.5,-4],62),('turf','turf',[-62,2.4,5.2,-40,3.6,5.2],[-56.5,2.2,5.2,-40,3.8,5.2],62)]
J=[(n,r,a,z,f,B) for n,r,a,z,f in S]
J.insert(0,('lobby','lobby',[-.9,.75,5.1,0,1.0,.6],[1.5,1.7,6.9,0,4.0,.4],62,120))
J.append(('sky','sky',[5.2,1.75,-1.2,14,2.0,6.0],[7.0,1.7,-.2,14.5,2.1,6.2],60,60))
def lerp(a,b,k): return [x+(y-x)*k for x,y in zip(a,b)]
if __name__=='__main__':
    mode=sys.argv[1]; only=sys.argv[2:]; W,H=(960,540) if mode=='scout' else (1280,720)
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS); pg=b.new_page(viewport={'width':W,'height':H}); hour=6.6 if 'sky' in only else 10; pg.add_init_script("Object.defineProperty(window,'YGSeason',{get:()=>()=>'',set(){}})") if os.environ.get('SEASON') else None; tower(pg,3100,hour); pg.evaluate(open('/home/claude/mk/modes.js').read()); pg.evaluate("()=>{MK.dt=1000/24}"); cur='lobby'; pg.wait_for_timeout(4000)
        if os.environ.get('SEASON'): pg.evaluate(f"()=>{{window.YGSeason=()=>'{os.environ['SEASON'].strip('_')}'}}"); cur=''
        for n,r,a,z,f,N in J:
            if only and n not in only: continue
            o='/tmp/ny/f/'+n+os.environ.get('SEASON',''); os.makedirs(o,exist_ok=True)
            pg.evaluate("()=>{__clk.release();window.__dojoCamFix=null}")
            if r!=cur or r=='lobby': pg.evaluate(f"()=>{{MK.bg=undefined;MK.h=[];__dojoRoom('{r}')}}"); pg.wait_for_timeout(22000 if r in('sky','turf') else 13000); cur=r
            pg.evaluate("()=>{MK.hide=()=>{const s=MK.sc();s.traverse(o=>{if(o.isSprite||(o.geometry&&(o.geometry.type==='RingGeometry'||o.geometry===__dojoD.gOrb||o.geometry===__dojoD.gOrbR)))o.visible=false});s.children.forEach(c=>{let k=0;c.traverse(o=>{if(o.isSkinnedMesh)k=1});if(k&&c!==__dojoRM[__dojoD.room].group)c.visible=false})};MK.hide();__clk.freeze()}"); pg.wait_for_timeout(300)
            t=time.time()
            for i in ([0,N-1] if mode=='scout' else range(N)):
                k=i/(N-1); k=k*k*(3-2*k)*.6+k*.4
                pg.evaluate(f"()=>{{const c=__dojoCam();c.fov={f};c.updateProjectionMatrix();window.__dojoCamFix={json.dumps(lerp(a,z,k))}}}")
                if i==0: [pg.evaluate("()=>MK.shot()") for _ in range(4)]
                d=pg.evaluate("()=>{MK.hide();const r=__dojoGL();if(r.domElement.width<innerWidth){r.__pf.lvl=0;r.setPixelRatio(1);MK.shot()}else r.__pf.lvl=0;return MK.shot(.94)}"); open(f'/tmp/ny/sc_{n}_{0 if i==0 else 1}.jpg' if mode=='scout' else f'{o}/{i:04d}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
            print(n,round(time.time()-t),flush=True)
        b.close()
