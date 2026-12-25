import math
S=lambda k:max(0,min(1,k))**2*(3-2*max(0,min(1,k)))
def L(a,b,k): return [x+(y-x)*k for x,y in zip(a,b)] if isinstance(a,list) else a+(b-a)*k
az=math.radians(116); sx,sz=math.sin(az),-math.cos(az)   # 太陽の方角
def rel(d,side,y): return [-sx*d+sz*side,y,-sz*d-sx*side]  # 太陽の反対側から見る位置
def cam(n,k):
    if n=='a':   # 夜明け前 → 初日の出（7.5 秒）
        e=k*.4+S(k)*.6; el=-3.2+S((k-.18)/.82)*6.6
        return dict(t=k*7.5,v=.08+.94*S(k*1.02),el=el,p=rel(L(228,316,e),L(-102,-34,e),L(-138,-34,e)),l=L([0,-30,0],rel(0,-8,-52),e),fov=L(64,56,e),mist=.22)
    if n=='z':   # 朝日とタワー、折り鶴（6.25 秒）
        e=1-(1-k)**2.4
        return dict(t=20+k*6.25,v=1.04+.08*k,el=4.0+.9*k,p=rel(L(135,308,e),L(70,-9,e),L(26,-40,e)),l=L([0,4,0],rel(0,72,-48),e),fov=L(44,56,e),mist=.22,crane=dict(k=k*1.25-.12,a=rel(110,-210,-80),b=rel(-170,170,130),w=130,s=8))
