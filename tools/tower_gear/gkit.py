"""ガチデュエルの武器とキャラを作る道具：横顔の押し出し（面取り・穴つき）・ろくろ・管・丸い箱・レール・ねじ・文字。
角のなめらかさ・こまかい凹凸の絵・すきまの影（AO）・角のすれ を付けて .glb に書き出す"""
import numpy as np, math, random, json, struct, os, subprocess, bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
LT=bool(os.environ.get('LITE'))
G={}; NODE=['x']; M4=[np.eye(4)]
def node(n): NODE[0]=n
class at:
    def __init__(s,x=0,y=0,z=0,rx=0,ry=0,rz=0,s_=1,sx=1): s.a=(x,y,z,rx,ry,rz,s_,sx)
    def __enter__(s):
        x,y,z,rx,ry,rz,k,sx=s.a; c,q=math.cos,math.sin
        X=np.array([[1,0,0],[0,c(rx),-q(rx)],[0,q(rx),c(rx)]]);Y=np.array([[c(ry),0,q(ry)],[0,1,0],[-q(ry),0,c(ry)]]);Z=np.array([[c(rz),-q(rz),0],[q(rz),c(rz),0],[0,0,1]])
        m=np.eye(4); m[:3,:3]=Y@X@Z*k@np.diag([sx,1,1]); m[:3,3]=(x,y,z); M4.append(M4[-1]@m)
    def __exit__(s,*a): M4.pop()
def both(f):
    for s in (1,-1):
        with at(sx=s): f(s)
def put(mat,V,F,ang=48,col=None,mx=None,wear=1):
    V=np.asarray(V,float); F=np.asarray(F,int); m=M4[-1]; V=V@m[:3,:3].T+m[:3,3]
    if np.linalg.det(m[:3,:3])<0: F=F[:,::-1]
    G.setdefault(NODE[0],[]).append((mat,V[F],ang,col,mx,wear))
def tri(P):  return [[P[0],P[i],P[i+1]] for i in range(1,len(P)-1)]
def poly(mat,pts,x0,x1,bev=.003,holes=(),seg=2,ang=48,res=1,**k):
    """横から見た形 pts=(z,y) を x0..x1 に押し出す。holes は穴。角は面取り"""
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; w=x1-x0; bev=min(bev,w*.45); ez=np.ptp(np.array(pts),axis=0); seg=1 if LT or max(ez)<.05 or bev<.0021 else seg; cu.extrude=w/2-bev; cu.bevel_depth=bev; cu.bevel_resolution=seg-1; cu.offset=-bev
    for q in [pts,*holes]:
        s=cu.splines.new('POLY'); s.points.add(len(q)-1); s.use_cyclic_u=True
        for i,(z,y) in enumerate(q): s.points[i].co=(z,y,0,1)
    o=bpy.data.objects.new('c',cu); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.calc_loop_triangles()
    V=np.array([v.co[:] for v in me.vertices]); F=np.array([t.vertices[:] for t in me.loop_triangles]); bpy.data.objects.remove(o); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)
    if not len(F): return
    P=np.stack([V[:,2]+(x0+x1)/2,V[:,1],V[:,0]],1); F=F[:,::-1]; fix(P,F); put(mat,P,F,ang,**k)
def fix(P,F):
    t=P[F]; vol=np.einsum('ij,ij->i',t[:,0],np.cross(t[:,1],t[:,2])).sum()
    if vol<0: F[:]=F[:,::-1].copy()
def rect(z0,z1,y0,y1): return [(z0,y0),(z1,y0),(z1,y1),(z0,y1)]
def rr(cz,cy,w,h,r=None,n=4):
    """角の丸い四角・長穴"""
    r=min(r if r else min(w,h)/2,w/2,h/2); o=[]
    for (sx,sy,a0) in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(n+1): a=math.radians(a0+90*i/n); o.append((cz+sx*(w/2-r)+r*math.cos(a),cy+sy*(h/2-r)+r*math.sin(a)))
    return o
def bx(mat,cx,cy,cz_,w,h,d,bev=.002,**k): poly(mat,rect(cz_-d/2,cz_+d/2,cy-h/2,cy+h/2),cx-w/2,cx+w/2,bev,**k)
def lathe(mat,prof,x=0,y=0,z=0,ax='z',n=20,ang=40,cap=True,a0=0,flat=None,**k):
    """prof=[(半径,位置)..] を軸のまわりに回す"""
    n=max(6,round(n*.5)) if LT and n>8 else n; V=[];F=[]; m=len(prof)
    for r,t in prof:
        for i in range(n): a=a0+2*math.pi*i/n; V.append((r*math.cos(a),r*math.sin(a),t))
    for j in range(m-1):
        for i in range(n): A=j*n+i;B=j*n+(i+1)%n; F+=[[A,B,B+n],[A,B+n,A+n]]
    V=np.array(V)
    if cap:
        for j,rv in ((0,1),(m-1,0)):
            if prof[j][0]>1e-5: c=len(V); V=np.vstack([V,[0,0,prof[j][1]]]); F+=[[c,j*n+(i+1)%n,j*n+i][::1 if rv else -1] for i in range(n)]
    if ax=='y': V=V[:,[1,2,0]]
    elif ax=='x': V=V[:,[2,0,1]]
    F=np.array(F); V=V+np.array((x,y,z)); put(mat,V,ori(V-np.array((x,y,z)),F),ang,**k)
def ori(V,F):
    t=V[F]; v=np.einsum('ij,ij->i',t[:,0]-V.mean(0),np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])).sum(); return F if v>0 else F[:,::-1]
def cyl(mat,r,a,b,x=0,y=0,z=0,ax='z',n=16,bev=None,r1=None,**k):
    e=min(r*.2,abs(b-a)*.3,.004) if bev is None else bev; r1=r1 or r; lathe(mat,[(r-e,a),(r,a+e),(r1,b-e),(r1-e,b)],x,y,z,ax,n,**k)
def ring(mat,R,r,a,b,x=0,y=0,z=0,ax='z',n=20,**k):
    e=min((R-r)*.25,.002); lathe(mat,[(r,a),(R-e,a),(R,a+e),(R,b-e),(R-e,b),(r,b),(r,a)],x,y,z,ax,n,cap=False,**k)
def tube(mat,pts,r,n=8,cap=True,ang=60,**k):
    n=max(4,round(n*.6)) if LT else n; pts=[np.array(p,float) for p in pts]; rs=r if isinstance(r,(list,tuple)) else [r]*len(pts); V=[];F=[];ref=None
    for i,p in enumerate(pts):
        d=pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]; d/=np.linalg.norm(d)+1e-9
        if ref is None: ref=np.array([0,1.,0]) if abs(d[1])<.9 else np.array([1.,0,0])
        a=np.cross(d,ref); a/=np.linalg.norm(a)+1e-9; b=np.cross(a,d); ref=b
        for q in range(n): t=2*math.pi*q/n; V.append(p+(a*math.cos(t)+b*math.sin(t))*rs[i])
    for i in range(len(pts)-1):
        for q in range(n): A=i*n+q;B=i*n+(q+1)%n; F+=[[A,B+n,B],[A,A+n,B+n]]
    if cap:
        for i,s in ((0,1),(len(pts)-1,-1)): c=len(V); V.append(pts[i]); F+=[[c,i*n+q,i*n+(q+1)%n][::s] for q in range(n)]
    V=np.array(V);F=np.array(F)[:,::-1]; put(mat,V,F if chk(V,F,pts) else F[:,::-1],ang,**k)
def chk(V,F,pts):
    t=V[F[:2]]; c=(pts[0]+pts[1])/2; return np.dot(np.cross(t[0,1]-t[0,0],t[0,2]-t[0,0]),t[0].mean(0)-c)>0
def crv(pts,n=24):
    """点を通るなめらかな線"""
    p=[np.array(q,float) for q in pts]; p=[2*p[0]-p[1]]+p+[2*p[-1]-p[-2]]; o=[]; m=len(p)-3
    for i in range(n+1):
        t=i/n*m; k=min(int(t),m-1); u=t-k; a,b,c,d=p[k:k+4]; o.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return o
def sb(mat,c,size,e=.35,n=10,f=None,ang=70,col=None,**k):
    """丸みのある箱（e が小さいほど四角い）。f(点)->点 で形をゆがめる"""
    n=max(3,round(n*.6)) if LT else n; P={};V=[];F=[]
    def v(a):
        q=tuple(np.round(a,6)); 
        if q not in P: P[q]=len(V); V.append(a)
        return P[q]
    for ax in range(3):
        for s in (-1,1):
            u,w=[i for i in range(3) if i!=ax]; g=[[0]*(n+1) for _ in range(n+1)]
            for i in range(n+1):
                for j in range(n+1): a=[0,0,0]; a[ax]=s; a[u]=math.tan((i/n*2-1)*.7854); a[w]=math.tan((j/n*2-1)*.7854); g[i][j]=v(a)
            for i in range(n):
                for j in range(n): q=[g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]]; F+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]
    V=np.array(V,float); p=2/e; V/= (np.abs(V)**p).sum(1,keepdims=True)**(1/p); U=V.copy(); V=V*np.array(size)/2
    if f: V=np.array([f(a.copy(),b) for a,b in zip(V,U)])
    F=np.array(F); t=V[F]; nn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); fl=np.einsum('ij,ij->i',nn,t.mean(1)-V.mean(0))<0; F[fl]=F[fl][:,::-1]
    put(mat,V+np.array(c),F,ang,col,**k)
def screw(x,y,z,s=1,r=.0045,mat='Steel'):
    if LT: return
    lathe(mat,[(r*.45,x+s*.0004),(r*.5,x+s*.0022),(r*.85,x+s*.0024),(r,x+s*.001),(r,x-s*.002)][::1],0,y,z,'x',8,cap=False); poly('Dark',rr(z,y,r*.95,r*.95,r*.47,2),min(x,x+s*.0008),max(x,x+s*.0008),.0001,seg=1)
def rail(z0,z1,y,w=.021,mat='Dark',h=.008,x=0):
    """上のレール（きざみつき）"""
    a,b=min(z0,z1),max(z0,z1); bx(mat,x,y+h*.3,(a+b)/2,w*.74,h*.6,b-a,.0008,seg=1); n=int((b-a)/(.024 if LT else .013)); st=(b-a)/n
    for i in range(n): c=a+(i+.5)*st; pr=[(-w/2,y+h*.4),(-w/2,y+h*.75),(-w*.36,y+h),(w*.36,y+h),(w/2,y+h*.75),(w/2,y+h*.4)]; pris(mat,[(q[0]+x,q[1]) for q in pr],c-st*.28,c+st*.28)
def xy(mat,pts,z0,z1,bev=.001,seg=1,**k):
    """前から見た形 (x,y) を z 方向に押し出す"""
    with at(ry=-math.pi/2): poly(mat,[(p[0],p[1]) for p in pts],z0,z1,bev,seg=seg,**k) if False else None
    n=len(pts); A=np.array(pts,float); ar=(A[:,0]*np.roll(A[:,1],-1)-np.roll(A[:,0],-1)*A[:,1]).sum(); A=A if ar>0 else A[::-1]; c=A.mean(0); L=np.linalg.norm(A-c,axis=1).max(); I=c+(A-c)*(1-bev/L*1.4)
    V=[(*p,z) for z,Q in ((z0,I),(z0+bev,A),(z1-bev,A),(z1,I)) for p in Q]; F=[]
    for j in range(3):
        for i in range(n): a,b=j*n+i,j*n+(i+1)%n; F+=[[a,b,b+n],[a,b+n,a+n]]
    for i in range(1,n-1): F+=[[0,i+1,i],[3*n,3*n+i,3*n+i+1]]
    put(mat,V,F,48,**k)
def pris(mat,pts,z0,z1):
    n=len(pts); A=np.array(pts,float); ar=(A[:,0]*np.roll(A[:,1],-1)-np.roll(A[:,0],-1)*A[:,1]).sum(); A=A if ar>0 else A[::-1]; V=[(*p,z) for z in (z0,z1) for p in A]; F=[[0,i+1,i] for i in range(1,n-1)]+[[n,n+i,n+i+1] for i in range(1,n-1)]
    for i in range(n): b=(i+1)%n; F+=[[i,b,b+n],[i,b+n,i+n]]
    put(mat,V,F,30)
def xz(mat,pts,y0,y1,bev=.001,**k):
    """上から見た形 (x,z) を y 方向に押し出す"""
    with at(rx=math.pi/2): xy(mat,[(p[0],p[1]) for p in pts],-y1,-y0,bev,**k)
_f=None
def text(mat,s,size,x,y,z,side=1,depth=.0008,k=3.0):
    """x 面（side=±1）に貼る文字。z は文字のまん中"""
    global _f
    if LT and size<.012: return
    _f=_f or bpy.data.fonts.load('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'); bpy.ops.object.text_add(); o=bpy.context.active_object; o.data.font=_f; o.data.body=s; o.data.size=size*k; o.data.align_x='CENTER'; o.data.align_y='CENTER'; o.data.extrude=depth; o.data.resolution_u=1; o.data.extrude=depth; bpy.ops.object.convert(target='MESH'); me=bpy.context.active_object.data; me.calc_loop_triangles(); V=np.array([v.co[:] for v in me.vertices]); F=np.array([t.vertices[:] for t in me.loop_triangles]); bpy.data.objects.remove(bpy.context.active_object)
    P=np.stack([x+side*V[:,2],y+V[:,1],z-side*V[:,0]],1); put(mat,P,F,30,wear=0)
def split(T_,L):
    """長い辺を細かくする（となりの面とずれない分け方）"""
    for _ in range(6):
        d=np.linalg.norm(T_-np.roll(T_,-1,1),axis=2)>L; c=d.sum(1)
        if not c.any(): break
        o=[T_[c==0]]
        t=T_[c==3]; m=(t+np.roll(t,-1,1))/2
        if len(t): o+=[np.stack(q,1) for q in ((t[:,0],m[:,0],m[:,2]),(m[:,0],t[:,1],m[:,1]),(m[:,2],m[:,1],t[:,2]),(m[:,0],m[:,1],m[:,2]))]
        for n_ in (1,2):
            t=T_[c==n_]; dd=d[c==n_]
            if not len(t): continue
            k=dd.argmax(1) if n_==1 else (np.argmin(dd,1)+1)%3; ix=np.arange(len(t)); a,b,e=t[ix,k],t[ix,(k+1)%3],t[ix,(k+2)%3]; m=(a+b)/2
            if n_==1: o+=[np.stack((a,m,e),1),np.stack((m,b,e),1)]
            else: q=(b+e)/2; o+=[np.stack((m,b,q),1),np.stack((a,m,q),1),np.stack((a,q,e),1)]
        T_=np.concatenate(o)
    return T_
def normals(T_,ang):
    f=np.cross(T_[:,1]-T_[:,0],T_[:,2]-T_[:,0]); l=np.linalg.norm(f,axis=1,keepdims=True); u=f/(l+1e-15); P=np.round(T_.reshape(-1,3),5); _,g=np.unique(P,axis=0,return_inverse=True); g=np.asarray(g).reshape(-1); fi=np.repeat(np.arange(len(T_)),3); od=np.argsort(g,kind='stable'); gs=g[od]; st=np.flatnonzero(np.r_[True,gs[1:]!=gs[:-1]]); cnt=np.diff(np.r_[st,len(gs)]); N=np.zeros((len(g),3)); mxc=cnt.max(); pos=np.arange(len(gs))-np.repeat(st,cnt); sr=np.repeat(st,cnt); cr=np.repeat(cnt,cnt); ca=math.cos(math.radians(ang))
    for k in range(min(mxc,40)):
        ok=k<cr; a=od[ok]; b=od[sr[ok]+k]; w=(u[fi[a]]*u[fi[b]]).sum(1)>ca; N[a[w]]+=f[fi[b[w]]]
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-15),u
def export(fn,tree,mats,L=.05,ao=True,texdir='/home/claude/gear/tex/',wear=.14,scale=1.,aopow=1.):
    """tree: [(node名, 親, 位置, 目印だけか)]"""
    if LT: fn=fn.replace('_raw','_lite_raw'); L*=2.2
    pos={}; 
    for n,p,t in tree: pos[n]=np.array(t,float)+(pos[p] if p else 0)
    parts=[]; 
    for n,ls in G.items():
        for (mat,T_,ang,col,mx,we) in ls: T2=split(T_.reshape(-1,3,3),(mx*2 if LT and mx else mx) or L); a2=np.linalg.norm(np.cross(T2[:,1]-T2[:,0],T2[:,2]-T2[:,0]),axis=1); T2=T2[a2>1e-12]; parts.append([n,mat,T2,ang,col,we])
    AO=[]
    for q in parts: q+=normals(q[2],q[3])
    if ao:
        # ノードごとに位置を足して、1 つの武器（最上位の親）ごとに計算
        root=lambda n:next((n for _ in [0] if par[n] is None),None) or root(par[n]); par={n:p for n,p,t in tree}; gr={}
        for i,q in enumerate(parts): gr.setdefault(root(q[0]),[]).append(i)
        for r,ix in gr.items():
            W=[parts[i][2]+pos[parts[i][0]]-pos[r] for i in ix]; TT=np.concatenate(W).reshape(-1,9); PV=[]
            for i,w in zip(ix,W): v=w.reshape(-1,3); nn=parts[i][6]; c=np.repeat(w.mean(1),3,0); d=c-v; PV.append(np.hstack([v+d*.12+nn*.0004,nn]))
            PV=np.concatenate(PV); sc=8/max(np.ptp(TT.reshape(-1,3),axis=0).max(),.1); TT=TT*sc; PV[:,:3]*=sc; key=np.round(np.hstack([PV[:,:3]*20,PV[:,3:]*8])); _,k1,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); Q=PV[k1].astype(np.float32); f=lambda a:np.array(a,np.float32).tobytes(); fp=f'/tmp/ao_{os.getpid()}'
            open(fp+'.in','wb').write(struct.pack('<iii',len(TT),len(Q),0)+f([1,1,1])+f([.95]*3)+f([.6]*3)+f([0,1,0])+f([0,0,0])+f(TT)+f(np.full((len(TT),3),.45))+f(np.zeros((len(TT),3)))+Q.tobytes()); subprocess.run(['/home/claude/gear/gi2',fp+'.in',fp+'.out'],check=True); e=np.fromfile(fp+'.out',np.float32).reshape(-1,3)[:,0][np.asarray(inv).reshape(-1)]; o=0
            for i,w in zip(ix,W): n=len(w)*3; parts[i].append(np.clip(e[o:o+n]/.86,.12,1)**aopow); o+=n
            os.remove(fp+'.in'); os.remove(fp+'.out')
    buf=bytearray(); bv=[];ac=[];ms=[];nd=[];mt=[];tx=[];im=[];mi={}
    def ab(d,t=None):
        while len(buf)%4: buf.append(0)
        q=dict(buffer=0,byteOffset=len(buf),byteLength=len(d)); 
        if t: q['target']=t
        bv.append(q); buf.extend(d); return len(bv)-1
    def aa(a,ct,ty,nm=False,mm=False,t=34962):
        x=dict(bufferView=ab(a.tobytes(),t),componentType=ct,count=len(a),type=ty)
        if nm: x['normalized']=True
        if mm: x['min']=a.min(0).tolist(); x['max']=a.max(0).tolist()
        ac.append(x); return len(ac)-1
    ti={}
    def texi(n):
        if n not in ti: im.append(dict(bufferView=ab(open(texdir+n+'.webp','rb').read()),mimeType='image/webp')); tx.append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(im)-1)))); ti[n]=len(tx)-1
        return dict(index=ti[n])
    def mat(n):
        if n not in mi:
            d=mats[n]; c=d['c']; pb=dict(baseColorFactor=[*c[:3],c[3] if len(c)>3 else 1],metallicFactor=d.get('m',0),roughnessFactor=d.get('r',.5)); o=dict(name=n,pbrMetallicRoughness=pb)
            if d.get('t'): pb['baseColorTexture']=texi(d['t'])
            if d.get('rt'): pb['metallicRoughnessTexture']=texi(d['rt'])
            if d.get('n'): o['normalTexture']=dict(**texi(d['n']),scale=d.get('ns',1))
            if d.get('e'): o['emissiveFactor']=list(d['e'])
            if len(c)>3: o['alphaMode']='BLEND'
            if d.get('ds'): o['doubleSided']=True
            mi[n]=len(mt); mt.append(o)
        return mi[n]
    idx={n:i for i,(n,p,t) in enumerate(tree)}; tot=0
    for n,p,t in tree:
        o=dict(name=n); 
        if any(t): o['translation']=[float(v) for v in t]
        g={}
        for q in parts:
            if q[0]==n: g.setdefault(q[1],[]).append(q)
        if g:
            pr=[]
            for m,qs in g.items():
                V=np.concatenate([q[2].reshape(-1,3) for q in qs]); N=np.concatenate([q[6] for q in qs]); U0=np.concatenate([np.repeat(q[7],3,0) for q in qs]); A=np.concatenate([q[8] if ao else np.ones(len(q[2])*3) for q in qs]); s=mats[m].get('s',.1); ax=np.abs(U0).argmax(1)
                UV=np.where(ax[:,None]==0,V[:,[2,1]],np.where(ax[:,None]==1,V[:,[2,0]] if mats[m].get('wood') else V[:,[0,2]],V[:,[0,1]]))/s
                # 角のすれ：面の向きと頂点の向きのちがいで角を見つけて、少し明るく
                cv=1-np.clip((N*U0).sum(1),0,1); w=np.concatenate([np.full(len(q[2])*3,q[5]) for q in qs]); base=(1-wear)+wear*np.clip(cv*14,0,1)*w; cc=np.concatenate([np.tile(q[4] or (1,1,1),(len(q[2])*3,1)) for q in qs]); C=np.clip(cc*(A*base)[:,None],0,1)
                key=np.round(np.hstack([V*2e4,N*40,UV*200,C*40])); _,k1,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=np.asarray(inv).reshape(-1).astype(np.uint32); I=inv.reshape(-1,3); I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]; tot+=len(I)
                a_=dict(POSITION=aa(V[k1].astype(np.float32),5126,'VEC3',mm=True),NORMAL=aa(N[k1].astype(np.float32),5126,'VEC3'),COLOR_0=aa((np.hstack([C[k1],np.ones((len(k1),1))])*255+.5).astype(np.uint8),5121,'VEC4',True))
                if any(mats[m].get(z) for z in ('t','n','rt','uv')): a_['TEXCOORD_0']=aa(UV[k1].astype(np.float32),5126,'VEC2')
                pr.append(dict(attributes=a_,indices=aa(I.reshape(-1).astype(np.uint32),5125,'SCALAR',t=34963),material=mat(m)))
            ms.append(dict(name='g_'+n,primitives=pr)); o['mesh']=len(ms)-1
        nd.append(o)
    for n,p,t in tree:
        if p: nd[idx[p]].setdefault('children',[]).append(idx[n])
    while len(buf)%4: buf.append(0)
    gl=dict(asset=dict(version='2.0',generator='jissen gear'),scene=0,scenes=[dict(nodes=[idx[n] for n,p,t in tree if not p])],nodes=nd,meshes=ms,materials=mt,accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(buf))])
    if tx: gl.update(textures=tx,images=im,samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9987)],extensionsUsed=['EXT_texture_webp'])
    js=json.dumps(gl,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); open(fn,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x4E4942)+bytes(buf)); print(fn,'tris',tot,len(buf)//1024,'KB',flush=True)
