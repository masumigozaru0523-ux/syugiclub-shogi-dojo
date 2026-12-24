"""新宿 半径 5km の街を、展望台用に軽くまとめる（もと：Project PLATEAU・国土地理院・OpenStreetMap を加工した利用者の 3D 地図）"""
from tiles import *
import gzip,struct
O='out/'; os.makedirs(O,exist_ok=True)
la=35.6906-10/110950; lo=139.70024+4/90450
def photo(half,z,px,name,q):
    M,ox,oy=mosaic(la,lo,half+30,z); s=2**z*256/(2*math.pi*6378137*math.cos(math.radians(la)))*1.0; X,Y=merc(la,lo,z)
    # 楕円体の縮尺（calibration と同じ換算）
    s=1/(156543.03392*math.cos(math.radians(la))/2**z); k=2*half/px*s
    A=np.array([[k,0,X-ox-half*s+k/2-.5],[0,k,Y-oy-half*s+k/2-.5]],np.float64)
    if k>1.3: M=cv2.GaussianBlur(M,(0,0),k*.42)
    I=cv2.warpAffine(M,A,(px,px),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP); 
    for p,n in ((px,''),(px//2,'_lo')): J=I if p==px else cv2.resize(I,(p,p),interpolation=cv2.INTER_AREA); cv2.imwrite(O+name+n+'.webp',J,[64,q]); print(name+n,os.path.getsize(O+name+n+'.webp'))
TX,TZ=426,367   # 塔の足もと（駅から東 426m・南 367m の空き地）
photo(5150,16,4096,'sj_g0',72); photo(1500,18,4096,'sj_g1',72); photo(13000,13,2048,'sj_g2',66)
r=cv2.imread('road.jpg'); [cv2.imwrite(O+n+'.webp',cv2.resize(r,(p,p),interpolation=cv2.INTER_AREA),[64,66]) for n,p in (('sj_road',2048),('sj_road_lo',1024))]
def gz(n,b): z=gzip.compress(b,9); open(O+n,'wb').write(z); print(n,len(b),len(z))
gz('sj_dem.sjz',open('dem.bin','rb').read())
# 建物（全域）
B,Vn,In=212690,1162176,2210388; b=open('city.bin','rb').read(); o=0
def tk(t,n):
    global o
    a=np.frombuffer(b,t,n,o); o+=a.nbytes; return a
cnt=tk(np.uint32,400); nv=tk(np.uint16,B); bz=tk(np.int16,B); hh=tk(np.uint16,B); X=tk(np.int16,Vn); Y=tk(np.int16,Vn); I=tk(np.uint16,In); print('rest',len(b)-o,'max h',hh.max()/10)
vs=np.r_[0,np.cumsum(nv.astype(int))]; ts=np.r_[0,np.cumsum((nv.astype(int)-2)*3)]; cs=np.r_[0,np.cumsum(cnt.astype(int))]
tri=lambda k:(nv[k].astype(int)*3-2).sum()
def pack(name,keep):
    ks=[];c2=[]
    for c in range(400):
        k=np.arange(cs[c],cs[c+1]); cx=(c%20)*500-4750; cy=-((c//20)*500-4750); k=k[:int(math.ceil(len(k)*keep(math.hypot(cx-TX,cy-TZ))))]; ks.append(k); c2.append(len(k))
    k=np.concatenate(ks); vi=np.concatenate([np.arange(vs[i],vs[i+1]) for i in k]); ii=np.concatenate([np.arange(ts[i],ts[i+1]) for i in k])
    head=struct.pack('<3I',len(k),len(vi),len(ii)); gz(name,head+np.array(c2,np.uint32).tobytes()+nv[k].tobytes()+bz[k].tobytes()+hh[k].tobytes()+X[vi].tobytes()+Y[vi].tobytes()+I[ii].tobytes()); print(name,'tris',tri(k),'bld',len(k))
pack('sj_city.sjz',lambda d:1. if d<3600 else .62); pack('sj_city_lo.sjz',lambda d:1. if d<1000 else .62 if d<2300 else .30)
# 駅のまわりの実写の建物（1 つの形・1 枚の絵に）
N=[[25795,66594],[28037,69258],[21661,54462],[21576,54210],[25479,62541],[140685,341298],[119844,289107],[60031,145581],[31495,75072]]; b=open('near.bin','rb').read(); o=0; Vs=[];Is=[];base=0; slot={0:0,1:1,2:2,3:3,4:4,7:5}
for k,(n,ni) in enumerate(N):
    a=np.frombuffer(b,np.uint16,n*5,o).reshape(5,n); o+=n*10; i=np.frombuffer(b,np.uint32,ni,o); o+=ni*4
    v=np.zeros((n,6),np.int16); v[:,0]=a[0].astype(int)-32768; v[:,1]=np.minimum(a[2],32767); v[:,2]=32768-a[1].astype(int)-(a[1]==0); v[:,3]=slot.get(k,-1); v[:,4]=a[3].view(np.int16); v[:,5]=a[4].view(np.int16); Vs.append(v); Is.append(i.astype(np.uint32)+base); base+=n; print(k,'x',v[:,0].min()/16,v[:,0].max()/16,'y',a[2].min()/64,a[2].max()/64,'z',v[:,2].min()/16,v[:,2].max()/16)
V=np.concatenate(Vs); T=np.concatenate(Is).reshape(-1,3); c=V[T].astype(np.float32).mean(1)/16
def near(name,sel):
    t=T[sel]; cc=c[sel]; q=(cc[:,0]>0)*1+(cc[:,2]>60)*2; order=np.argsort(q,kind='stable'); t=t[order]; qn=[int((q==j).sum()*3) for j in range(4)]; u,inv=np.unique(t.ravel(),return_inverse=True); gz(name,struct.pack('<6I',len(u),len(inv),*qn)+V[u].tobytes()+inv.astype(np.uint32).tobytes()); print(name,'v',len(u),'t',len(inv)//3)
near('sj_near.sjz',np.ones(len(T),bool)); 
p=V[T][...,:3].astype(np.float32); p[...,0]/=16; p[...,2]/=16; p[...,1]/=64; e=p.copy(); ar=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])[:, :],axis=1)/2; print('area q',np.quantile(ar,[.1,.3,.5,.7])); near('sj_near_lo.sjz',ar>3.)
for S,n,q in ((2048,'sj_wall',76),(1024,'sj_wall_lo',74)):
    A=np.zeros((S*2,S*3,3),np.uint8)
    for k,f in enumerate((0,1,2,3,4,7)): A[(k//3)*S:(k//3+1)*S,(k%3)*S:(k%3+1)*S]=cv2.resize(cv2.imread(f'a{f}.jpg'),(S,S),interpolation=cv2.INTER_AREA)
    cv2.imwrite(O+n+'.webp',A,[64,q]); print(n,os.path.getsize(O+n+'.webp'))
b=open('trees.bin','rb').read(); n=len(b)//9; a=np.frombuffer(b,np.int16,n*3).reshape(3,n); cc=np.frombuffer(b,np.uint8,n*3,n*6).reshape(n,3); d=np.hypot(a[0]/5.-TX,a[1]/5.+TZ); 
for nm,k in (('sj_tree.sjz',(d<3400)&(d>56)),('sj_tree_lo.sjz',(d<1500)&(d>56)&((d<700)|(np.arange(n)%2==0)))): gz(nm,a[:,k].tobytes()+cc[k].tobytes()); print(nm,k.sum())
