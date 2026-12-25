import sys,os,time; sys.path.insert(0,'/tmp/ny'); from ext import *
with sync_playwright() as p:
    b,pg=boot(p)
    for n,N in (('a',180),('z',150)):
        os.makedirs(f'/tmp/ny/f/{n}',exist_ok=True)
        for i in range(N):
            f=f'/tmp/ny/f/{n}/{i:04d}.jpg'
            if os.path.exists(f): continue
            d=pg.evaluate(f"__extL.shot({json.dumps(cam(n,i/(N-1)))},.94)"); open(f+'.t','wb').write(base64.b64decode(d.split(',')[1])); os.replace(f+'.t',f)
        print(n,'done',flush=True)
    b.close()
