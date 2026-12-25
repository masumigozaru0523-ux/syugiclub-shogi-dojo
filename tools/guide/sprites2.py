import sys; sys.path.insert(0,'/tmp/ny'); from chr import *
from PIL import Image
S=open('/tmp/ny/chr.js').read(); H=S[:S.index("  const M = (c, r, m, o)")]
POSE='''
  const av=YGAdminAv.create(); av.blob.visible=false; sc.add(av.g); av.g.scale.setScalar(1/.65); const J=av.J, S=Math.sin, P2=6.28318, E=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
  const gs=new T.Mesh(new T.CircleGeometry(.75,40),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){gl_FragColor=vec4(.05,.01,.03,.42*pow(max(0.,1.-length(u)),1.5));}'})); gs.rotation.x=-Math.PI/2; gs.position.y=.002; gs.renderOrder=-1; sc.add(gs);
  cam.position.set(0,2.0,7.4); cam.lookAt(0,1.34,0); cam.updateMatrixWorld();
  window.__c={shot(m,t){ YGAdminAv.rest(av); const w=S(t*P2),w2=S(t*P2*2); let bl=0,mo=0,hp=0; J.chest.scale.setScalar(1); J.hips.position.y=.99+w*.006;
    [['L',-1],['R',1]].forEach(([q,s])=>{J['ua'+q].rotation.set(.04,0,s*.15);J['fa'+q].rotation.set(-.24,0,-s*.05);J['th'+q].rotation.set(0,s*.12,s*.035);});
    if(m==='talk'){mo=[0,.75,.25,1,.25,.5,0,.75,.5,1,.25,.5][Math.floor(t*12+.01)%12];bl=t>.80&&t<.90?1:0;J.head.rotation.set(-.02+w2*.035,w*.10,w*.04);J.chest.rotation.y=w*.06;J.uaR.rotation.set(-.62+w*.10,0,.24);J.faR.rotation.set(-1.20+w2*.14,0,-.10);J.uaL.rotation.set(-.08,0,-.18);}
    if(m==='wave'){hp=1;mo=.75;J.head.rotation.set(-.04,.06,.09+w*.035);J.chest.rotation.set(0,.06,-.03);J.uaL.rotation.set(0,0,-2.45);J.faL.rotation.set(-.08,0,-.26+w2*.38);J.hips.position.y+=Math.abs(w)*.03;}
    if(m==='point'){mo=[.5,1,.5,1,.25,.75,.25,1,.5,1,.5,.75][Math.floor(t*12+.01)%12];J.head.rotation.set(-.08,.10,-.05+w*.03);J.chest.rotation.set(-.03,.10,0);J.uaR.rotation.set(-.25,0,2.55+w2*.05);J.faR.rotation.set(-.12,0,.10);J.uaL.rotation.set(0,0,-.55);J.faL.rotation.set(-1.30,0,1.0);J.hips.position.y+=Math.abs(w)*.045;}
    if(m==='bow'){const k=E(Math.min(1,S(Math.min(1,t*1.02)*Math.PI)*1.25));J.chest.rotation.x=.95*k;J.head.rotation.x=.24*k;J.hips.position.z=-.12*k;bl=k>.4?1:0;[['L',-1],['R',1]].forEach(([q,s])=>{J['ua'+q].rotation.set(-.42*k,0,s*(.15-.08*k));J['fa'+q].rotation.set(-.42,0,-s*(.05+.22*k));});}
    av.set(bl,mo,hp); R.render(sc,cam); return cv.toDataURL('image/png');}};
};'''
def boot2(p,W,H_):
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(); pg.on('pageerror',lambda e:print('PE',e)); pg.set_content('<body></body>'); pg.add_script_tag(path='/home/claude/tscheck/public/lib3/three.min.js'); pg.evaluate("()=>{"+open('/home/claude/work/adminav.js').read()+"}"); pg.evaluate("window.CHR2="+H[H.index('(W, H)'):].rstrip()+POSE.rstrip().rstrip(';')); pg.evaluate(f"CHR2({W},{H_})"); return b,pg
O='/home/claude/tscheck/public/assets/guide'
with sync_playwright() as p:
    b,pg=boot2(p,700,960); A={m:[shot(pg,m,i/12) for i in range(12)] for m in ('talk','wave','point','bow')}; b.close()
al=np.max([f[...,3] for v in A.values() for f in v],0); ys,xs=np.where(al>6); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
# 前と同じ縦横比（394:560）に合わせる
hh=y1-y0; m=max(350-x0,x1-350); hh2=max(hh,int(m*2*560/394)); y0=y1-hh2; m=round(hh2*394/560/2); print(x0,x1,y0,y1,m)
H1=560; W1=394; prev=[]
for k,v in A.items():
    Sx=np.zeros((H1*2,W1*6,4),np.uint8)
    for i,f in enumerate(v):
        f=cv2.copyMakeBorder(f,300,0,300,300,cv2.BORDER_CONSTANT,value=(0,0,0,0)); f=f[y0+300:y1+300,650-m:650+m].astype('f4'); a=f[...,3:]/255; f[...,:3]*=a; f=cv2.resize(f,(W1,H1),interpolation=cv2.INTER_AREA); f[...,:3]/=np.maximum(f[...,3:]/255,1e-3); Sx[i//6*H1:(i//6+1)*H1,i%6*W1:(i%6+1)*W1]=np.clip(f,0,255)
    Image.fromarray(cv2.cvtColor(Sx,cv2.COLOR_BGRA2RGBA)).save(f'{O}/{k}.webp',quality=84,method=6); a=Sx[...,3:]/255.; prev.append((Sx[...,:3]*a+np.array([90,60,60])*(1-a)).astype('u1')[:H1,:W1*3])
cv2.imwrite('/tmp/ny/c.jpg',np.vstack([np.hstack(prev[:2]),np.hstack(prev[2:])]))
