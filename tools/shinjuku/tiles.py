import numpy as np,cv2,urllib.request,concurrent.futures as cf,os,math,sys
def get(z,x,y):
    f=f't/{z}_{x}_{y}.jpg'
    if not os.path.exists(f):
        for k in range(3):
            try: b=urllib.request.urlopen(urllib.request.Request(f'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',headers={'User-Agent':'jissen-tower-build'}),timeout=30).read(); open(f,'wb').write(b); break
            except Exception as e: err=e
        else: print('NG',z,x,y,err); return np.full((256,256,3),120,np.uint8)
    return cv2.imread(f)
def merc(lat,lon,z): n=256*2**z; return ((lon+180)/360*n,(1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n)
KX=lambda la:111412.84*math.cos(math.radians(la))-93.5*math.cos(3*math.radians(la)); KY=lambda la:111132.92-559.82*math.cos(2*math.radians(la))
def mosaic(la,lo,half,z):
    """中心から東西南北 half m を z で集めた絵と、m→px の式"""
    x0,y0=merc(la+half/KY(la),lo-half/KX(la),z); x1,y1=merc(la-half/KY(la),lo+half/KX(la),z); a,b,c,d=int(x0//256),int(y0//256),int(x1//256),int(y1//256)
    T=[(z,x,y) for y in range(b,d+1) for x in range(a,c+1)]
    with cf.ThreadPoolExecutor(4) as e: I=list(e.map(lambda t:get(*t),T))
    w=c-a+1; M=np.vstack([np.hstack(I[i:i+w]) for i in range(0,len(I),w)]); return M,a*256,b*256
