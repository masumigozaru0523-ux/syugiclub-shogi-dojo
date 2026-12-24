from tiles import *
la,lo=35.6906,139.70024; M,ox,oy=mosaic(la,lo,5400,16); print(M.shape); B=cv2.GaussianBlur(M,(0,0),1.2).astype(np.float32)
b=open('trees.bin','rb').read(); n=len(b)//9;  a=np.frombuffer(b,np.int16,n*3); c=np.frombuffer(b,np.uint8,n*3,n*6).reshape(-1,3).astype(np.float32); x=a[:n]/5; y=a[n:2*n]/5; print(n,x.min(),x.max(),y.min(),y.max())
z=16; X,Y=merc(la,lo,z); s=1/(156543.03392*math.cos(math.radians(la))/2**z)
best=None
def score(dx,dy,k=1.):
    u=((x*k+dx)*s+X-ox).astype(np.float32); v=((-y*k+dy)*s+Y-oy).astype(np.float32); p=cv2.remap(B,u.reshape(5,-1),v.reshape(5,-1),1).reshape(-1,3)[:,::-1]; g=p.sum(1); h=c.sum(1); return np.corrcoef(g,h)[0,1]
g=[(score(dx,dy),dx,dy) for dx in range(-120,121,6) for dy in range(-120,121,6)]; g.sort(reverse=True); print(g[:4]); _,dx,dy=g[0]
g=[(score(dx+i,dy+j,k),dx+i,dy+j,k) for i in np.arange(-6,6.1,1) for j in np.arange(-6,6.1,1) for k in (.998,.999,1,1.001,1.002)]; g.sort(reverse=True); print(g[:4])
