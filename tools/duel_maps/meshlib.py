# 小さなメッシュ作りの道具箱。y が上。位置は at() で重ねる
import math, numpy as np, random
from contextlib import contextmanager
LITE=False; geo={}; ST=[np.eye(4)]; FAR=[False]
TILE=dict(paint_pave=4,paint_block=2.4,paint_cont=2.2,wood=1.6,woodD=1.6,rust=2,steel=2,metal=2,checker=1.5,hazard=.9,cloth=.8,plastic=1,foam=1,ice=.5,rubber=1,rope=.4,conc=4,corr=3,hill=9,rock=5,wire=1,roofT=2,paint_deck=3,grass=5,grassH=1.6,rail=2,ballast=2.2,paint_train=2.5,deckw=1.6,petal=1,grate=.8,leaf=1,blade=1,glassT=1,neon=1)
def G(m):
    if FAR[0]: m='far_'+m
    return geo.setdefault(m,dict(p=[],n=[],uv=[],c=[],i=[],k=0))
@contextmanager
def at(x=0,y=0,z=0,yaw=0,rx=0,rz=0,s=1):
    c,q=math.cos(yaw),math.sin(yaw); R=np.array([[c,0,q],[0,1,0],[-q,0,c]])
    c,q=math.cos(rx),math.sin(rx); R=R@np.array([[1,0,0],[0,c,-q],[0,q,c]])
    c,q=math.cos(rz),math.sin(rz); R=R@np.array([[c,-q,0],[q,c,0],[0,0,1]])
    M=np.eye(4); M[:3,:3]=R*s; M[:3,3]=(x,y,z); ST.append(ST[-1]@M)
    try: yield
    finally: ST.pop()
def add(m,P,N,UV,I,col=(1,1,1)):
    g=G(m); M=ST[-1]; P=np.asarray(P,float); N=np.asarray(N,float); A=M[:3,:3]; P=P@A.T+M[:3,3]; N=N@A.T; N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    I=np.asarray(I,int).reshape(-1,3); a,b,c=P[I[:,0]],P[I[:,1]],P[I[:,2]]; f=np.cross(b-a,c-a); keep=np.linalg.norm(f,axis=1)>1e-10
    bad=(f*(N[I[:,0]]+N[I[:,1]]+N[I[:,2]])).sum(1)<0; I=I.copy(); I[bad]=I[bad][:,[0,2,1]]; I=I[keep]
    col=np.asarray(col,float); C=np.tile(col,(len(P),1)) if col.ndim==1 else col
    g['p'].append(P); g['n'].append(N); g['uv'].append(np.asarray(UV,float)); g['c'].append(C); g['i'].append(I+g['k']); g['k']+=len(P)
def grid(m,P,N,UV,nu,nv,col=(1,1,1)):
    I=[]
    for j in range(nv):
        for i in range(nu):
            a=j*(nu+1)+i; I+=[a,a+1,a+nu+2,a,a+nu+2,a+nu+1]
    add(m,P,N,UV,I,col)
def seg(a,b,sub):
    n=1 if not sub else max(1,int(math.ceil((b-a)/sub-1e-6))); return [a+(b-a)*i/n for i in range(n+1)]
def rbox(m,x0,x1,y0,y1,z0,z1,bev=.02,col=(1,1,1),sub=None,skip='',uv=None,off=None):
    """角を落とした箱。面はくっきり、角だけなめらか。skip: 'xXyYzZ' で描かない面(大文字は+側)"""
    a=[min(x0,x1),min(y0,y1),min(z0,z1)]; b=[max(x0,x1),max(y0,y1),max(z0,z1)]; L=[b[k]-a[k] for k in range(3)]; bev=min(bev,min(L)*.3); bev=0 if min(L)<(.05 if m.startswith('wood') else .1) or max(L)<(.7 if LITE else .4) or (LITE and min(L)<.3) else bev; sub=(sub*(1.5 if LITE else 1.25) if min(L)<.4 else sub) if sub else sub; s=uv or TILE.get(m,1)
    o=off if off is not None else (random.random(),random.random()); S=[seg(a[k]+bev,b[k]-bev,sub) for k in range(3)]; P=[];N=[];U=[];I=[]; idx={}
    def vert(p,n,ax,wood=m.startswith('wood')):
        q=[k for k in range(3) if k!=ax]; q=[2,1] if ax==0 else [0,2] if ax==1 else [0,1]
        if wood and L[q[0]]>L[q[1]]: q=q[::-1]
        P.append(p);N.append(n);U.append((p[q[0]]/s+o[0],-p[q[1]]/s+o[1])); return len(P)-1
    for ax in range(3):
        u,v=[k for k in range(3) if k!=ax]
        for sg in (0,1):
            nm='xyz'[ax] if sg==0 else 'XYZ'[ax]; n=[0,0,0]; n[ax]=1 if sg else -1
            for j,vv in enumerate(S[v]):
                for i,uu in enumerate(S[u]):
                    p=[0,0,0]; p[ax]=b[ax] if sg else a[ax]; p[u]=uu; p[v]=vv; idx[(ax,sg,i,j)]=vert(p,tuple(n),ax)
            if nm in skip: continue
            for j in range(len(S[v])-1):
                for i in range(len(S[u])-1): A,B,C,D=[idx[(ax,sg,i+q,j+w)] for q,w in ((0,0),(1,0),(1,1),(0,1))]; I+=[A,B,C,A,C,D]
    if bev>.001:
        def e(ax,sg,other,osg,k):   # ax面の、other側の辺の k 番目
            u,v=[q for q in range(3) if q!=ax]; last=len(S[other])-1 if osg else 0
            return idx[(ax,sg,last,k)] if other==u else idx[(ax,sg,k,last)]
        for p,q,r in ((0,1,2),(0,2,1),(1,2,0)):
            for sp in (0,1):
                for sq in (0,1):
                    if ('xyz'[p] if not sp else 'XYZ'[p]) in skip and ('xyz'[q] if not sq else 'XYZ'[q]) in skip: continue
                    if 'y' in skip and ((p==1 and sp==0) or (q==1 and sq==0)): continue
                    for k in range(len(S[r])-1): A,B=e(p,sp,q,sq,k),e(p,sp,q,sq,k+1); C,D=e(q,sq,p,sp,k+1),e(q,sq,p,sp,k); I+=[A,B,C,A,C,D]
        for sx in (0,1):
            for sy in (0,1):
                if 'y' in skip and sy==0: continue
                for sz in (0,1):
                    li=lambda k,t:len(S[k])-1 if t else 0
                    I+=[idx[(0,sx,li(1,sy),li(2,sz))],idx[(1,sy,li(0,sx),li(2,sz))],idx[(2,sz,li(0,sx),li(1,sy))]]
    add(m,P,N,U,I,col)
def cb(m,cx,cy,cz,w,h,d,**k): rbox(m,cx-w/2,cx+w/2,cy-h/2,cy+h/2,cz-d/2,cz+d/2,**k)
def lathe(m,prof,n=16,col=(1,1,1),smooth=.6,uv=None,cx=0,cz=0):
    """prof=[(半径,高さ)...] を y 軸で回す。折れ目がきつい所は角を立てる"""
    s=uv or TILE.get(m,1); segs=[]; n=max(6,int(n*.6)) if LITE else n
    for i in range(len(prof)-1):
        (r0,y0),(r1,y1)=prof[i],prof[i+1]; dx,dy=r1-r0,y1-y0; l=math.hypot(dx,dy) or 1; segs.append((dy/l,-dx/l))
    P=[];N=[];U=[];I=[]; ln=0
    for i,(nr,ny) in enumerate(segs):
        ends=[]
        for e,j in ((i,i-1),(i+1,i+1)):
            a=(nr,ny)
            if 0<=j<len(segs) and nr*segs[j][0]+ny*segs[j][1]>smooth: a=(nr+segs[j][0],ny+segs[j][1])
            ends.append(a)
        (r0,y0),(r1,y1)=prof[i],prof[i+1]; l2=ln+math.hypot(r1-r0,y1-y0); base=len(P); R=max(r0,r1,.02)
        for k in range(n+1):
            t=2*math.pi*k/n; c,q=math.cos(t),math.sin(t)
            for (r,y,(a,b),L) in ((r0,y0,ends[0],ln),(r1,y1,ends[1],l2)): P.append((cx+r*c,y,cz+r*q));N.append((a*c,b,a*q));U.append((t*R/s,-L/s))
        for k in range(n): A=base+k*2; I+=[A,A+1,A+3,A,A+3,A+2]
        ln=l2
    add(m,P,N,U,I,col)
def cyl(m,r,y0,y1,n=12,bev=.015,col=(1,1,1),cx=0,cz=0,r1=None):
    r1=r if r1 is None else r1; lathe(m,[(0,y0),(r-bev,y0),(r,y0+bev),(r1,y1-bev),(r1-bev,y1),(0,y1)],n,col,.6,None,cx,cz)
def tube(m,pts,r,n=6,col=(1,1,1),caps=True):
    n=3 if r<.03 or LITE and r<.06 else min(n,5) if r<.06 else n
    if LITE and len(pts)>12: pts=[pts[int(round(i*(len(pts)-1)/(len(pts)//2)))] for i in range(len(pts)//2+1)]
    pts=[np.array(p,float) for p in pts]; s=TILE.get(m,1); P=[];N=[];U=[];I=[]; L=0; ref=None
    for i,p in enumerate(pts):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]); d/=np.linalg.norm(d)+1e-9
        if ref is None: ref=np.array([0,1.,0]) if abs(d[1])<.9 else np.array([1.,0,0])
        a=np.cross(d,ref); a/=np.linalg.norm(a)+1e-9; b=np.cross(a,d); ref=b
        if i: L+=np.linalg.norm(p-pts[i-1])
        for k in range(n+1): t=2*math.pi*k/n; q=a*math.cos(t)+b*math.sin(t); P.append(p+q*r);N.append(q);U.append((k/n*2*math.pi*r/s,L/s))
    for i in range(len(pts)-1):
        for k in range(n): A=i*(n+1)+k; I+=[A,A+1,A+n+2,A,A+n+2,A+n+1]
    add(m,P,N,U,I,col)
def sphere(m,c,r,n=10,col=(1,1,1),sq=(1,1,1)):
    n=(max(5,int(n*.6)) if LITE else max(6,int(n*.7))); v=max(3 if LITE else 4,n//2+1); P=[];N=[];U=[]
    for j in range(v+1):
        for i in range(n+1): a,b=2*math.pi*i/n,math.pi*j/v; q=(math.sin(b)*math.cos(a),math.cos(b),math.sin(b)*math.sin(a)); P.append([c[k]+q[k]*r*sq[k] for k in range(3)]);N.append([q[k]/sq[k] for k in range(3)]);U.append((i/n,j/v))
    grid(m,P,N,U,n,v,col)
def torus(m,R,r,n=18,k=8,col=(1,1,1)):   # x-y 平面の輪
    n,k=(max(8,n//2),4) if LITE else (int(n*.8),max(5,int(k*.75)))
    P=[];N=[];U=[]; s=TILE.get(m,1)
    for j in range(k+1):
        for i in range(n+1): a,b=2*math.pi*i/n,2*math.pi*j/k; c=math.cos(b); P.append(((R+r*c)*math.cos(a),(R+r*c)*math.sin(a),r*math.sin(b)));N.append((c*math.cos(a),c*math.sin(a),math.sin(b)));U.append((a*R/s,b*r/s))
    grid(m,P,N,U,n,k,col)
def quad(m,pts,uv=None,col=(1,1,1),two=False):
    p=np.array(pts,float); n=np.cross(p[1]-p[0],p[2]-p[0]); n/=np.linalg.norm(n)+1e-9; uv=uv or [(0,1),(1,1),(1,0),(0,0)]
    if len(p)==3: uv=uv[:3]
    add(m,p,[n]*len(p),uv,[0,1,2]+([0,2,3] if len(p)==4 else []),col)
def prism(m,poly,z0,z1,col=(1,1,1),sub=None,uv=None):
    """x-y の凸多角形を z 方向に押し出す"""
    s=uv or TILE.get(m,1); k=len(poly); Z=seg(z0,z1,sub); ar=sum(poly[i][0]*poly[(i+1)%k][1]-poly[(i+1)%k][0]*poly[i][1] for i in range(k)); w=1 if ar>0 else -1
    for i in range(k):
        a,b=np.array(poly[i],float),np.array(poly[(i+1)%k],float); d=b-a; l=np.linalg.norm(d)
        if l<1e-6: continue
        n=(d[1]/l*w,-d[0]/l*w,0); X=seg(0,1,sub/l if sub else None); P=[];U=[]
        for z in Z:
            for t in X: q=a+d*t; P.append((q[0],q[1],z)); U.append(((q[0] if abs(d[0])>abs(d[1]) else z)/s,(z if abs(d[0])>abs(d[1]) else -q[1])/s))
        grid(m,P,[n]*len(P),U,len(X)-1,len(Z)-1,col)
    for z,nz in ((z0,-1),(z1,1)): add(m,[(x,y,z) for x,y in poly],[(0,0,nz)]*k,[(x/s,-y/s) for x,y in poly],sum([[0,i,i+1] for i in range(1,k-1)],[]),col)
