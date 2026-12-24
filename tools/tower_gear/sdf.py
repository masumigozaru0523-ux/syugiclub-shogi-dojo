"""なめらかにつながる立体（距離の式）→ 面。筋肉・骨・顔などの有機的な形を作る道具。
座標は (x 横, f 前, y 上)。左右対称の部品は x>0 側だけ書けば両側にできる（sym）"""
import numpy as np
from skimage.measure import marching_cubes
V=lambda *a:np.array(a,np.float32)
class Prim:
    def __init__(s,kind,k,sym,**a): s.kind=kind;s.k=k;s.sym=sym;s.__dict__.update(a)
def rcone(a,b,ra,rb,k=.03,sx=1.,sym=True,op='add'):
    r=max(ra,rb)*max(1,sx)+k+.02; a,b=V(*a),V(*b); return Prim('rc',k,sym,a=a,b=b,ra=ra,rb=rb,sx=sx,op=op,lo=np.minimum(a,b)-r,hi=np.maximum(a,b)+r)
def ell(c,r,k=.03,sym=True,op='add',R=None):
    c,r=V(*c),V(*r); m=r.max()+k+.02; return Prim('el',k,sym,c=c,r=r,op=op,R=R,lo=c-m,hi=c+m)
def line(P,r,a,sym=True):
    """表面の細い盛り上がり（a>0）・みぞ（a<0）"""
    P=np.array(P,np.float32); m=r*3; return Prim('ln',0,sym,P=P,r=r,a_=a,op='bump',lo=P.min(0)-m,hi=P.max(0)+m)
def loft(S,k=.03,n=2.25,topn=.2):
    """前後に断面をつなぐ胴。S=(f, 上, 下, 横の半径)"""
    S=np.array(S,np.float32); return Prim('lo',k,False,S=S,n=n,tn=topn,op='add',lo=V(-.45,S[0,0]-.05,.6),hi=V(.45,S[-1,0]+.05,2.0))
def fold(fn,lo,hi): return Prim('fn',0,False,fn=fn,op='bump',lo=V(*lo),hi=V(*hi))
def seg(px,pf,py,a,b):
    bx,bf,by=b-a; L=bx*bx+bf*bf+by*by; t=np.clip(((px-a[0])*bx+(pf-a[1])*bf+(py-a[2])*by)/L,0,1); return t,np.sqrt((px-a[0]-bx*t)**2+(pf-a[1]-bf*t)**2+(py-a[2]-by*t)**2)
from scipy.interpolate import PchipInterpolator as PC
def dist(p,X,F,Y):
    x=np.abs(X) if p.sym else X
    if p.kind=='rc':
        sx=p.sx; a=p.a.copy();b=p.b.copy()
        if sx!=1:
            c=(a[0]+b[0])/2; x=c+(x-c)/sx if a[0]==b[0] else x
            if a[0]!=b[0]: tt=np.clip(((F-a[1])*(b[1]-a[1])+(Y-a[2])*(b[2]-a[2]))/((b[1]-a[1])**2+(b[2]-a[2])**2+1e-9),0,1); cx=a[0]+(b[0]-a[0])*tt; x=(x-cx)/sx; a[0]=b[0]=0
        t,d=seg(x,F,Y,a,b); return (d-(p.ra+(p.rb-p.ra)*t))*min(1,sx if sx>.6 else (.6+sx)/2)
    if p.kind=='el':
        q=[x-p.c[0],F-p.c[1],Y-p.c[2]]
        if p.R is not None: R=p.R; q=[R[i][0]*q[0]+R[i][1]*q[1]+R[i][2]*q[2] for i in range(3)]
        q0=np.sqrt(sum((q[i]/p.r[i])**2 for i in range(3))); q1=np.sqrt(sum((q[i]/p.r[i]**2)**2 for i in range(3)))+1e-6; return q0*(q0-1)/q1
    if p.kind=='lo':
        S=p.S; f=np.clip(F,S[0,0],S[-1,0]); I=lambda j:PC(S[:,0],S[:,j])(f).astype(np.float32); T,B,H=I(1),I(2),I(3); c=(T+B)/2;h=(T-B)/2; v=(Y-c)/h; H=H*(1-p.tn*np.clip(v,-1,1)); q=(np.abs(x/H)**p.n+np.abs(v)**p.n)**(1/p.n); d=(q-1)*np.minimum(h,H)*.92; o=np.maximum(np.abs(F-f),0); return np.where(o>0,np.sqrt(np.maximum(d,0)**2+o*o),d)
def ev(prims,X,F,Y,d0=1.):
    """点（1 次元の配列）または格子（broadcast できる 3 つの配列）で値を出す"""
    grid=X.ndim==3; shp=np.broadcast(X,F,Y).shape; D=np.full(shp,d0,np.float32)
    for p in prims:
        lo,hi=p.lo.copy(),p.hi.copy()
        if grid:
            xs=np.abs(X[:,0,0]) if p.sym else X[:,0,0]; ix=np.flatnonzero((xs>=lo[0])&(xs<=hi[0])); jf=np.flatnonzero((F[0,:,0]>=lo[1])&(F[0,:,0]<=hi[1])); ky=np.flatnonzero((Y[0,0,:]>=lo[2])&(Y[0,0,:]<=hi[2]))
            if not(len(ix) and len(jf) and len(ky)): continue
            groups=[ix] if not p.sym else [g for g in (ix[X[ix,0,0]<0],ix[X[ix,0,0]>=0]) if len(g)]
            for g in groups:
                sl=(slice(g[0],g[-1]+1),slice(jf[0],jf[-1]+1),slice(ky[0],ky[-1]+1)); D[sl]=comb(p,D[sl],X[sl[0]],F[:,sl[1]],Y[:,:,sl[2]])
        else:
            x=np.abs(X) if p.sym else X; m=(x>=lo[0])&(x<=hi[0])&(F>=lo[1])&(F<=hi[1])&(Y>=lo[2])&(Y<=hi[2])
            if m.any(): D[m]=comb(p,D[m],X[m],F[m],Y[m])
    return D
def comb(p,D,X,F,Y):
    if p.op=='bump':
        if p.kind=='fn': return D-p.fn(X,F,Y).astype(np.float32)
        x=np.abs(X) if p.sym else X; b=None
        for i in range(len(p.P)-1): t,d=seg(x,F,Y,p.P[i],p.P[i+1]); b=d if b is None else np.minimum(b,d)
        n=len(p.P); return D-p.a_*np.exp(-(b/p.r)**2)
    d=dist(p,X,F,Y); k=max(p.k,1e-4)
    if p.op=='add': h=np.maximum(k-np.abs(D-d),0)/k; return np.minimum(D,d)-h*h*k*.25
    h=np.maximum(k-np.abs(D+d),0)/k; return np.maximum(D,-d)+h*h*k*.25
def grad(prims,P,e=.0025):
    g=[]
    for i in range(3): q=P.copy(); q[:,i]+=e; r=P.copy(); r[:,i]-=e; g.append(ev(prims,*q.T)-ev(prims,*r.T))
    n=np.stack(g,1); return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
def mesh(prims,lo,hi,h,target,keep=None):
    """格子 h で面にして、三角の数を target まで減らす。keep(P)->0..1 は細かさを残す所（1 = 残す）"""
    ax=[np.arange(lo[i],hi[i]+h,h,dtype=np.float32) for i in range(3)]; D=ev(prims,ax[0][:,None,None],ax[1][None,:,None],ax[2][None,None,:]); v,f,_,_=marching_cubes(D,0.); v=v*h+np.array([a[0] for a in ax]); f=f[:,::-1]
    import bpy
    me=bpy.data.meshes.new('m'); me.from_pydata(v.tolist(),[],f.tolist()); o=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(o); md=o.modifiers.new('d','DECIMATE'); md.ratio=min(1,target/len(f))
    if keep is not None:
        vg=o.vertex_groups.new(name='k'); w=keep(v.astype(np.float32)); q=np.round(w*20).astype(int)
        for lv in np.unique(q): vg.add(np.flatnonzero(q==lv).tolist(),float(lv)/20,'REPLACE')
        md.vertex_group='k'; md.invert_vertex_group=True; md.vertex_group_factor=2.2
    ob=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2=bpy.data.meshes.new_from_object(ob); m2.calc_loop_triangles(); P=np.array([q.co[:] for q in m2.vertices],np.float32); T=np.array([t.vertices[:] for t in m2.loop_triangles]); bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    # いちばん大きいかたまりだけ残す
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n,l=connected_components(coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),shape=(len(P),len(P))),False); c=np.bincount(l[T[:,0]],minlength=n); ok=c[l]>max(24,c.max()*.01); T=T[ok[T[:,0]]]; u,iv=np.unique(T,return_inverse=True); P=P[u]; T=iv.reshape(-1,3)
    for _ in range(2):   # 面の上へ戻す
        n=grad(prims,P); P=P-n*np.clip(ev(prims,*P.T),-.004,.004)[:,None]
    N=grad(prims,P); t=P[T]; g=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); s=(g*N[T].mean(1)).sum(1); T[s<0]=T[s<0][:,::-1]; print('  mesh',len(f),'->',len(T),flush=True); return P,T,N
def ao(prims,P,N,hs=(.012,.03,.06,.11,.18),k=1.5):
    a=np.zeros(len(P))
    for i,h in enumerate(hs): q=P+N*h; a+=np.maximum(0,h-ev(prims,*q.T))/h*(.75**i)
    return np.clip(1-a*k/sum(.75**i for i in range(len(hs)))*.75,.18,1)
def ray(prims,O,Dr,off=0.,far=.9,n=260):
    """O から外へ Dr の向きに、いちばん外側の面（off だけ離す）"""
    O=np.atleast_2d(np.array(O,np.float32)); Dr=np.atleast_2d(np.array(Dr,np.float32)); Dr=Dr/np.linalg.norm(Dr,axis=1,keepdims=True); O=np.broadcast_to(O,Dr.shape) if len(O)==1 else O; t=np.linspace(far,0,n); Q=O[:,None]+Dr[:,None]*t[None,:,None]; d=ev(prims,*Q.reshape(-1,3).T).reshape(len(Dr),n)-off; hit=(d<0).argmax(1); hit=np.maximum(hit,1); i=np.arange(len(Dr)); a,b=d[i,hit-1],d[i,hit]; u=t[hit-1]+(t[hit]-t[hit-1])*np.clip(a/(a-b+1e-9),0,1); return O+Dr*u[:,None]
