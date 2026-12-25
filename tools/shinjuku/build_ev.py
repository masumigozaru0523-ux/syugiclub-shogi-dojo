"""エレベーターの窓から見える分だけ（西〜北西の扇形）を小さくまとめる"""
src=open('build.py').read().split("# 駅のまわりの実写の建物")
import re
head=src[0]; head=re.sub(r"^photo\(5150.*$","",head,flags=re.M); head=re.sub(r"^r=cv2\.imread.*$","",head,flags=re.M); head=re.sub(r"^gz\('sj_dem.*$","",head,flags=re.M); head=head.split("pack('sj_city.sjz'")[0]
exec(head)
def ang(x,z): return np.degrees(np.arctan2(-(z-TZ),-(x-TX)))   # 西=0、北へ＋
fx=X[vs[:-1]]*.2; fz=-Y[vs[:-1]]*.2; an=ang(fx,fz); ds=np.hypot(fx-TX,fz-TZ); ok=(an>-24)&(an<66)&(ds<3600); big=np.zeros(B,bool)
for c in range(400): n=cs[c+1]-cs[c]; big[cs[c]:cs[c]+int(n*.45)]=True
ok&=(ds<1300)|big; ks=[];c2=[]
for c in range(400): k=np.arange(cs[c],cs[c+1]); k=k[ok[k]]; ks.append(k); c2.append(len(k))
k=np.concatenate(ks); vi=np.concatenate([np.arange(vs[i],vs[i+1]) for i in k]); ii=np.concatenate([np.arange(ts[i],ts[i+1]) for i in k])
gz('sj_city_ev.sjz',struct.pack('<3I',len(k),len(vi),len(ii))+np.array(c2,np.uint32).tobytes()+nv[k].tobytes()+bz[k].tobytes()+hh[k].tobytes()+X[vi].tobytes()+Y[vi].tobytes()+I[ii].tobytes()); print('bld',len(k),'tri',tri(k))
n2=src[1].split("for S,n,q in")[0]; n2=n2.split("near('sj_near.sjz'")[0]; exec("# "+n2)
p=V[T][...,:3].astype(np.float32); p[...,0]/=16; p[...,2]/=16; p[...,1]/=64; ar=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)/2; m=p.mean(1); a2=ang(m[:,0],m[:,2]); near('sj_near_ev.sjz',(a2>-24)&(a2<66)&(ar>5.))
b=open('trees.bin','rb').read(); n=len(b)//9; a=np.frombuffer(b,np.int16,n*3).reshape(3,n); cc=np.frombuffer(b,np.uint8,n*3,n*6).reshape(n,3); d=np.hypot(a[0]/5.-TX,a[1]/5.+TZ); t=ang(a[0]/5.,-a[1]/5.); k=(d>56)&(d<1500)&(t>-24)&(t<66); gz('sj_tree_ev.sjz',a[:,k].tobytes()+cc[k].tobytes()); print(k.sum())
