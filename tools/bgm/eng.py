# 小さな作曲エンジン：コード・メロディ・リズムの楽譜 → FluidR3(MIT) の楽器で演奏 → つなぎ目なしのループ
import numpy as np, re, subprocess, random, tinysoundfont as T
SF='/home/claude/snd/dl/FluidR3Mono_GM.sf3'; SR=44100
PC={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def nn(s):
    m=re.match(r'([A-G])([#b]?)(-?\d)$',s); assert m,s
    return PC[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
Q={'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'maj7':[0,4,7,11],'m7':[0,3,7,10],'9':[0,4,7,10,14],'maj9':[0,4,7,11,14],'m9':[0,3,7,10,14],'6':[0,4,7,9],'m6':[0,3,7,9],'69':[0,4,7,9,14],'sus':[0,5,7],'7sus':[0,5,7,10],'sus2':[0,2,7],'dim7':[0,3,6,9],'m7b5':[0,3,6,10],'7b9':[0,4,7,10,13],'13':[0,4,10,14,21],'5':[0,7],'add9':[0,4,7,14],'7#9':[0,4,7,10,15],'aug':[0,4,8]}
def chord(s):
    b=None
    if '/' in s: s,b=s.split('/')
    m=re.match(r'([A-G][#b]?)(.*)$',s); r=nn(m[1]+'0')%12; return r,[(r+i)%12 for i in Q[m[2]]],(nn(b+'0')%12 if b else r)
def voice(pcs,lo,n,prev=None):
    # なめらかにつながる和音の形（lo から 1 オクターブ半）
    c=[]; pcs=pcs[1:]+pcs[:1] if len(pcs)>3 else pcs
    for sh in range(len(pcs)):
        o=[];x=lo
        for k in range(n):
            p=pcs[(k+sh)%len(pcs)]
            while x%12!=p: x+=1
            o.append(x);x+=1
        c.append(o)
    if prev is None: return min(c,key=lambda o:sum(o))
    return min(c,key=lambda o:sum(abs(a-b) for a,b in zip(sorted(o),sorted(prev)))+.3*abs(sum(o)/n-lo-7))
class Song:
    def __init__(s,name,bpm,bars,chords,swing=0,seed=1):
        s.name,s.bpm,s.bars,s.sw=name,bpm,bars,swing; s.tr={}; s.R=random.Random(seed)
        s.ch=[]                                     # 1 小節ごと： [(16分の位置,コード)]
        L=[b.split() for b in chords.split('|') if b.strip()]
        while len(s.ch)<bars:
            for b in L: s.ch.append([(i*16//len(b),c) for i,c in enumerate(b)])
        s.ch=s.ch[:bars]
    def at(s,st):
        b=s.ch[(st//16)%s.bars]; c=b[0][1]
        for p,x in b:
            if p<=st%16: c=x
        return chord(c)
    def track(s,k,prog,vol=1,pan=0,rev=.2,drum=False): s.tr[k]=dict(p=prog,v=vol,pan=pan,rev=rev,d=drum,ev=[]); return s
    def note(s,k,st,ln,n,v=90,hum=6):
        s.tr[k]['ev'].append((st,ln,n,max(1,min(127,int(v+s.R.uniform(-hum,hum))))))
    def mel(s,k,start,txt,v=92,tr=0,leg=.95):
        # "E5:4 r:2 ..."  | で小節を区切り、1 小節 16 になっているか確かめる
        st=start*16; s.tr[k]['mel']=1
        for bi,bar in enumerate([b for b in txt.split('|') if b.strip()]):
            tot=0
            for t in bar.split():
                n,l=t.split(':'); l=float(l); acc=v+(8 if tot%8==0 else 0)
                if n!='r':
                    for x in n.split('+'): s.note(k,st+tot,l*leg,nn(x)+tr,acc)
                tot+=l
            assert abs(tot-16)<.01,(s.name,k,start+bi,bar,tot); st+=16
    def drum(s,k,a,b,pats,v=1):
        M=dict(K=36,S=38,R=37,H=42,O=46,P=44,C=49,D=51,B=53,L=39,M=70,T=54,J=83,W=75,X=45,Y=47,Z=50,F=43,G=41,Q=63,U=62,V=64,A=82)
        for bar in range(a,b):
            for key,p in pats.items():
                p=p.split('/'); p=p[(bar-a)%len(p)]; assert len(p)==16,(s.name,key,p)
                for i,c in enumerate(p):
                    if c!='.': s.note(k,bar*16+i,1,M[key],{'x':96,'X':118,'o':62,'-':40}[c]*v)
    def comp(s,k,a,b,pat,lo,n=4,v=70,ln=None,strum=0):
        prev=None
        for bar in range(a,b):
            p=pat.split('/'); p=p[(bar-a)%len(p)]; assert len(p)==16,(s.name,p)
            for i,c in enumerate(p):
                if c=='.' or c=='=': continue
                st=bar*16+i; l=1
                while i+l<16 and p[i+l]=='=': l+=1
                o=voice(s.at(st)[1],lo,n,prev); prev=o
                for q,x in enumerate(sorted(o)): s.note(k,st+q*strum,(ln or l*.95),x,v*(1.15 if c=='X' else .7 if c=='o' else 1))
    def arp(s,k,a,b,seq,lo,step=2,v=70,ln=1.6,n=5):
        i=0
        for st in range(a*16,b*16,step):
            o=[];pcs=s.at(st)[1];x=lo
            while len(o)<n:
                if x%12 in pcs:o.append(x)
                x+=1
            q=seq[i%len(seq)]; i+=1
            if q is not None: s.note(k,st,step*ln,o[q%n]+12*(q//n),v*(1.12 if st%8==0 else .95))
    def bass(s,k,a,b,pat,lo=36,v=95):
        # r=根音 5=五度 8=オクターブ上 3=三度 n=次の根音へ半音で近づく
        for bar in range(a,b):
            p=pat.split('/'); p=p[(bar-a)%len(p)]; assert len(p)==16,(s.name,p)
            for i,c in enumerate(p):
                if c in '.=': continue
                st=bar*16+i; l=1
                while i+l<16 and p[i+l]=='=': l+=1
                r,pcs,bb=s.at(st); x=lo+(bb-lo)%12
                if c=='5': x+=7 if x+7<lo+16 else -5
                elif c=='8': x+=12
                elif c=='3': x+=(pcs[1]-r)%12
                elif c=='7': x+=(pcs[3]-r)%12-12 if len(pcs)>3 else -5
                elif c=='n': nx=s.at(st+l); y=lo+(nx[2]-lo)%12; x=y-1 if s.R.random()<.6 else y+1
                s.note(k,st,l*.92,x,v)
    def t(s,st):
        st=float(st)
        if s.sw:                                     # 8分のはねかた（ジャズ）
            q=int(st//4);f=st-q*4; f=f*(1+s.sw) if f<2 else 2*(1+s.sw)+(f-2)*(1-s.sw); st=q*4+f
        return st*60/s.bpm/4
    def render(s,loop=True,tail=3,lufs=-19,kb=96):
        L=int(round(s.t(s.bars*16)*SR)); N=L*2 if loop else L+int(tail*SR); out=np.zeros((N,2),'f4'); wet=np.zeros((N,2),'f4')
        for k,t in s.tr.items():
            syn=T.Synth(samplerate=SR,gain=-6); sf=syn.sfload(SF); syn.program_select(0,sf,128 if t['d'] else 0,t['p'],t['d']) if t['d'] else syn.program_select(0,sf,0,t['p'])
            ev=[]
            for rep in range(2 if loop else 1):
                for st,ln,n,v in t['ev']:
                    j=s.R.uniform(-.006,.006); a=max(0,s.t(st)+j); e=max(a+.04,s.t(st+ln)+j); o=rep*L
                    ev.append((o+int(a*SR),1,n,v)); ev.append((o+int(e*SR),0,n,0))
            ev.sort(key=lambda e:(e[0],e[1])); pos=0; buf=[]
            def gen(m):
                if m>0: buf.append(np.frombuffer(bytes(syn.generate(m)),dtype='f4').reshape(-1,2).copy())
            for p,on,n,v in ev:
                p=min(p,N); gen(p-pos); pos=max(pos,p)
                syn.noteon(0,n,v) if on else syn.noteoff(0,n)
            gen(N-pos); a=np.concatenate(buf)[:N]; m=a.mean(1); g=t['v']; pl,pr=np.cos((t['pan']+1)*np.pi/4)*1.414,np.sin((t['pan']+1)*np.pi/4)*1.414
            a=np.stack([(a[:,0]*.6+m*.4)*pl,(a[:,1]*.6+m*.4)*pr],1)*g; t['rms']=float(np.sqrt((a**2).mean())); out+=a; 
            z=np.fft.rfft(a.mean(1)); q=np.fft.rfftfreq(len(a),1/SR); kw=(q/(q+60))*np.where(q>1500,1.35,1); y=np.fft.irfft(z*kw,len(a)); h=SR//5; e=(y[:len(y)//h*h].reshape(-1,h)**2).mean(1); e=e[e>e.max()*.02]
            act=10*np.log10(e.mean()+1e-12); role=0 if t.get('lead') else -4.5 if t.get('mel') else ROLE.get(k,-9); g=10**((role-act)/20); out-=a; a=a*g; out+=a; t['rms']=float(np.sqrt((a**2).mean())); wet+=a*t['rev']
        out+=reverb(wet)
        if loop: out=out[L:]
        else: f=int(SR*1.5); out[-f:]*=np.linspace(1,0,f)[:,None]**2
        out/=max(1e-6,abs(out).max())/.8
        w=f'/home/claude/snd/out/{s.name}'; p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','highpass=f=32','-c:a','pcm_s16le',w+'.wav'],stdin=subprocess.PIPE); p.communicate(out.astype('f4').tobytes())
        r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',w+'.wav','-af','ebur128=peak=true:framelog=quiet','-f','null','-'],capture_output=True,text=True).stderr
        I=float(re.findall(r'I:\s+(-?[\d.]+)',r)[-1]); g=lufs-I
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w+'.wav','-af',f'volume={g}dB,alimiter=limit=0.84:level=false:attack=3:release=80','-ac','2','-ar','44100','-c:a','libmp3lame','-b:a',f'{kb}k','-map_metadata','-1',w+'.mp3'],check=True)
        import os; bal=' '.join(f"{k}:{20*np.log10(t['rms']+1e-9)-20*np.log10(max(x['rms'] for x in s.tr.values())+1e-9):.0f}" for k,t in s.tr.items())
        print(f"{s.name:9s} {N/SR/(2 if loop else 1):5.1f}s {os.path.getsize(w+'.mp3')//1024:5d}KB 元{I:.1f}LUFS 補正{g:+.1f}dB | {bal}",flush=True); s.check()
    def check(s):
        # メロディの長い音が、コードか、その音階から外れていないか
        for k,t in s.tr.items():
            if not t.get('lead'): continue
            bad=[]
            for st,ln,n,v in t['ev']:
                pcs=s.at(int(st))[1]
                if ln>=3 and n%12 not in pcs and any((n-p)%12 in (1,) for p in pcs): bad.append((int(st)//16+1,int(st)%16,n))
            if bad: print('   ぶつかり候補',k,bad)
ROLE=dict(bs=-4,tu=-5,lo=-6,dr=-5,tk=-4,ti=-9,gt=-10,g2=-10,ep=-7,pf=-9,pd=-14,st=-12,ss=-9,hp=-10,ce=-10,mb=-9,mr=-6,ko=-6,sm=-6,sq=-13,gl=-14,hn=-9,pz=-7,ch=-9)
_ir=None
def reverb(x):
    global _ir
    if _ir is None:
        r=np.random.default_rng(5); n=int(SR*2.0); t=np.arange(n)/SR; _ir=r.standard_normal((n,2))*np.exp(-t*3.6)[:,None]; _ir[:int(.012*SR)]=0
        f=np.fft.rfft(_ir,axis=0); q=np.fft.rfftfreq(n,1/SR); f*=(1/(1+(q/4200)**2)*(q/(q+180)))[:,None]; _ir=np.fft.irfft(f,n,axis=0); _ir/=np.sqrt((_ir**2).sum(0))
    m=len(x)+len(_ir); z=1<<(m-1).bit_length()
    return np.fft.irfft(np.fft.rfft(x,z,axis=0)*np.fft.rfft(_ir,z,axis=0),z,axis=0)[:len(x)].astype('f4')
