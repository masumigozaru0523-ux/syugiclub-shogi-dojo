import sys; sys.path.insert(0,'/home/claude/snd')
from eng import *
def lead(s,*k):
    for x in k: s.tr[x]['lead']=1
def lobby():   # ホテルのラウンジ風ボサノバ
    s=Song('lobby',118,32,'Fmaj9|Fmaj9|Gm9|C13|Am7|D7b9|Gm9|C13|Fmaj9|Fmaj9|Cm9|F13|Bbmaj9|Bbm6|Am7 D7|Gm7 C13|Bbmaj9|Bbm6|Am7|D7b9|Gm9|C13|Fmaj9|F13|Bbmaj9|Bbm6|Am7|D7b9|Gm9|Gm7 C13|F69|Gm7 C7sus',seed=3)
    s.track('gt',24,.8,-.35,.2).track('bs',32,1.0,0,.06).track('pf',0,.8,.1,.28).track('fl',73,.62,.25,.4).track('st',48,.34,0,.5).track('dr',0,.5,0,.12,True)
    s.comp('gt',0,32,'x=.x=.x=..x=.x=./x=.x=..x=.x=..x=',52,4,62,strum=.12); s.bass('bs',0,32,'r=====.r5=====.5/r=====.r5=====.n',29,88)
    s.drum('dr',0,32,dict(K='x.....oox.....oo',R='x..x..x...x..x../..x..x...x..x...',M='o-o-o-o-o-o-o-o-'))
    A="r:2 C5:2 E5:4 G5:6 E5:2|D5:4 C5:2 A4:10|r:2 Bb4:2 D5:4 F5:6 D5:2|E5:4 D5:2 Bb4:10|r:2 A4:2 C5:4 E5:6 G5:2|F#5:6 Eb5:2 D5:8|Bb4:4 D5:4 A5:4 G5:4|E5:6 D5:2 C5:8|"
    A2="r:2 C5:2 E5:4 G5:6 A5:2|G5:4 E5:2 C5:10|r:2 Eb5:2 G5:4 Bb5:6 G5:2|A5:4 G5:2 Eb5:10|D5:4 F5:4 A5:6 G5:2|F5:4 Db5:4 Bb4:6 G4:2|C5:6 E5:2 F#5:4 A5:4|G5:4 F5:4 E5:4 D5:4|"
    s.mel('pf',0,A+A2,80)
    s.mel('fl',16,"D5:12 F5:4|Db5:6 F5:2 G5:8|E5:12 G5:4|F#5:6 Eb5:2 D5:8|D5:4 F5:4 A5:6 Bb5:2|A5:4 G5:4 E5:4 D5:4|C5:14 r:2|Eb5:4 D5:4 C5:4 A4:4|D5:8 F5:4 A5:4|G5:6 F5:2 Db5:8|C5:4 E5:4 G5:6 E5:2|Eb5:4 F#5:4 A5:8|Bb5:6 A5:2 G5:4 F5:4|D5:4 F5:4 E5:4 D5:4|C5:12 r:4|r:16",78)
    s.comp('pf',16,32,'....o=....o=..../..o=......o=....',60,3,50); s.comp('st',16,32,'x==============.',55,4,56); lead(s,'pf','fl'); s.render()
def casino():  # はねるビッグバンド
    s=Song('casino',152,36,'Bb6|Eb9|Bb6|Fm7 Bb7|Eb9|Edim7|Bb6|G7b9|Cm7|F13|Bb6 G7|Cm7 F13|Bb6|Eb9|Bb6|Fm7 Bb7|Eb9|Edim7|Bb6|G7b9|Cm7|F13|Bb6 G7|Cm7 F13|Ebmaj7|Ebm6|Dm7|G7b9|Cm7|F13|Bb6|Bb7|Ebmaj7|Ebm6|Dm7 G7|Cm7 F13',swing=.3,seed=5)
    s.track('bs',32,1.1,0,.05).track('pf',0,.62,-.3,.15).track('vb',11,.95,.3,.25).track('sx',66,.62,-.12,.22).track('br',61,.62,.15,.25).track('dr',0,.62,0,.12,True)
    s.bass('bs',0,36,'r==.3==.5==.n==./r==.5==.8==.n==.',34,98); s.comp('pf',0,36,'..o=..x=......o=/....x=....o=..x=',58,4,62)
    s.drum('dr',0,36,dict(D='x...x.o.x...x.o.',P='....x.......x...',K='x.......o.......',S='......-.......-./..-.......-..o..')); s.drum('dr',11,12,dict(S='........x.x.xxxx')); s.drum('dr',23,24,dict(S='....x.x.x.xxxXxX')); s.drum('dr',0,1,dict(C='X...............')); s.drum('dr',24,25,dict(C='X...............'))
    s.mel('vb',0,"r:2 F5:2 G5:2 F5:2 D5:4 Bb4:4|Db5:4 Eb5:2 G5:6 r:4|r:2 F5:2 G5:2 Bb5:2 A5:2 G5:2 F5:4|Eb5:4 C5:4 D5:4 F5:4|G5:2 G5:4 F5:2 Eb5:4 Db5:4|E5:4 G5:4 Bb5:4 G5:4|F5:6 D5:2 Bb4:8|B4:4 D5:4 F5:4 Ab5:4|G5:4 Eb5:2 C5:6 Eb5:4|D5:4 C5:2 A4:6 F4:4|Bb4:4 D5:4 F5:4 D5:4|Eb5:4 C5:4 A4:4 r:4",88)
    s.mel('sx',12,"D5:6 F5:2 D5:4 Bb4:4|G4:2 Bb4:2 Db5:4 Eb5:8|F5:6 G5:2 F5:4 D5:4|C5:4 Eb5:4 D5:4 Ab4:4|Bb4:2 C5:2 Db5:4 G5:8|G5:4 E5:4 Db5:4 Bb4:4|D5:4 F5:2 G5:6 F5:4|D5:2 F5:2 Ab5:4 G5:8|Eb5:4 G5:2 F5:2 Eb5:4 C5:4|D5:4 Eb5:2 C5:2 A4:8|Bb4:2 D5:2 F5:4 B4:4 D5:4|Eb5:4 D5:4 C5:4 r:4",86,-12)
    s.mel('br',12,"r:16|r:12 G4+Bb4+Db5:2 r:2|r:16|r:8 C5+Eb5+G5:2 r:2 D5+F5+Ab5:2 r:2|r:16|r:16|r:6 D5+F5+Bb5:2 r:8|r:16|r:16|r:16|D5+F5+Bb5:2 r:6 B4+D5+F5:2 r:6|C5+Eb5+G5:2 r:2 C5+Eb5+G5:2 r:2 A4+Eb5+G5:4 r:4",92)
    s.mel('br',24,"G4+Bb4+D5:12 r:4|Gb4+Bb4+C5:6 Gb4+Bb4+Eb5:2 r:8|F4+A4+C5:12 r:4|F4+B4+D5:6 Ab4+B4+F5:2 r:8|G4+Bb4+Eb5:12 r:4|A4+Eb5+G5:4 r:4 A4+D5+F5:4 r:4|F4+Bb4+D5:12 r:4|Ab4+D5+F5:4 r:4 Ab4+D5+F5:4 r:4|G4+Bb4+D5:12 r:4|Gb4+Bb4+Eb5:4 r:4 Gb4+C5+Eb5:4 r:4|F4+A4+D5:8 F4+B4+D5:8|G4+Bb4+Eb5:4 r:4 A4+Eb5+F5:4 r:4",84)
    s.mel('vb',24,"r:4 Bb5:4 G5:4 D5:4|r:4 Gb5:4 Eb5:4 C5:4|r:4 A5:4 F5:4 C5:4|D5:4 F5:4 Ab5:8|r:4 G5:4 Eb5:4 C5:4|D5:4 Eb5:4 A5:8|F5:12 r:4|Ab5:4 F5:4 D5:8|r:4 Bb5:4 G5:4 D5:4|Eb5:4 Gb5:4 Bb5:8|A5:4 F5:4 F5:4 D5:4|G5:4 Eb5:4 C5:4 A4:4",76); lead(s,'vb','sx'); s.render()
def amuse():   # わくわくする遊園地ポップ
    s=Song('amuse',138,32,'D|A/C#|Bm7|G|D|A/C#|Em7|A7sus A|D|A/C#|Bm7|G|Em7|F#m7|G|A|Gmaj7|A|F#m7|Bm7|Em7|A|D|D7|Gmaj7|A|F#7|Bm7|Em7|F#m7|G|A',seed=7)
    s.track('bs',38,.85,0,.03).track('sq',80,.36,.12,.18).track('mb',12,.85,-.4,.18).track('pl',87,.0,0,0).track('br',62,.48,-.1,.2).track('gl',9,.4,.4,.3).track('pf',1,.55,.25,.14).track('dr',0,.72,0,.06,True); del s.tr['pl']
    s.bass('bs',0,32,'r.r8.r8.r.r8.r8.',33,92); s.comp('pf',0,32,'x=.x=.x=..x=x=../x=.x=.x=.x=.x=x=',57,4,70)
    s.drum('dr',0,32,dict(K='x...x...x...x...',L='....x.......x...',S='....x.......x...',H='x.o.x.o.x.o.x.o.',O='..x...x...x...x.')); s.drum('dr',0,1,dict(C='X...............')); s.drum('dr',16,17,dict(C='X...............'))
    for b in (7,15,31): s.drum('dr',b,b+1,dict(S='........x.x.xxxX',X='..........x.....'))
    s.arp('mb',0,32,[0,2,4,2,3,1,4,3],62,2,72,.9)
    A="F#5:2 F#5:2 A5:4 F#5:2 E5:2 D5:4|E5:2 E5:2 C#5:4 A4:8|D5:2 D5:2 F#5:4 D5:2 C#5:2 B4:4|B4:2 D5:2 G5:4 F#5:4 E5:4|"
    s.mel('sq',0,A+"F#5:2 F#5:2 A5:4 B5:2 A5:2 F#5:4|E5:2 A5:2 C#6:4 A5:8|G5:4 F#5:2 E5:4 D5:2 B4:4|D5:4 E5:4 C#5:4 E5:4|"+A+"G5:2 F#5:2 E5:4 B5:4 G5:4|A5:2 G5:2 F#5:4 C#5:4 E5:4|D5:4 G5:4 B5:4 D6:4|C#6:4 B5:2 A5:10|",84,leg=.8)
    s.mel('br',16,"B4+D5+F#5:6 B4+D5+G5:6 D5+F#5+A5:4|C#5+E5+A5:12 r:4|A4+C#5+E5:6 A4+C#5+F#5:6 C#5+E5+G#5:4|D5+F#5+A5:12 r:4|B4+E5+G5:6 G5:2 F#5:4 E5:4|C#5+E5+A5:8 C#5+E5+G5:8|A4+D5+F#5:14 r:2|A4+C5+F#5:8 D5+F#5+A5:8|B4+D5+G5:6 D5+F#5+A5:6 D5+G5+B5:4|C#5+E5+A5:12 r:4|A#4+C#5+F#5:6 C#5+E5+G5:6 C#5+F#5+A#5:4|D5+F#5+B5:12 r:4|E5+G5+B5:8 D5+G5+A5:4 G5:4|C#5+E5+A5:8 A4+C#5+F#5:8|B4+D5+G5:8 D5+G5+B5:8|C#5+E5+A5:8 r:8",84,leg=.85)
    s.arp('gl',16,32,[4,3,2,1,0,1,2,3],74,2,58,.9); lead(s,'sq'); s.render()
def lounge():  # ゲームラウンジ・ゆったり
    s=Song('lounge',80,20,'Dm9|G13|Cmaj9|Am9|Dm9|G13|Em7|A7b9|Dm9|G13|Cmaj9|Fmaj9|Bm7b5|E7b9|Am9|A7b9|Fmaj9|Em7|Dm9|Dm7 G7sus',swing=.16,seed=9)
    s.track('ep',4,.95,-.15,.22).track('bs',33,1.05,0,.04).track('gt',26,.62,.3,.28).track('pd',89,.22,0,.4).track('dr',0,.62,0,.08,True)
    s.comp('ep',0,20,'x=====..x=.x==../x=====.x==..x=..',55,5,66,strum=.1); s.bass('bs',0,20,'r=====.r..5=..n=',33,90); s.comp('pd',0,20,'x==============.',55,4,50)
    s.drum('dr',0,20,dict(K='x......x..x...../x.....x...x....o',S='....x.......x...',R='.......o.......-',H='x-o-x-o-x-o-x-o-'))
    s.mel('gt',0,"r:16|r:4 E5:2 D5:2 B4:4 A4:4|G4:4 B4:2 D5:10|r:4 C5:2 E5:2 G5:4 E5:4|F5:6 E5:2 C5:8|r:4 B4:2 D5:2 E5:4 A5:4|G5:6 E5:2 D5:4 B4:4|C#5:4 E5:4 G5:8|F5:4 E5:2 D5:2 C5:4 A4:4|B4:6 D5:2 E5:8|r:4 G5:2 E5:2 D5:4 B4:4|C5:4 A4:4 G4:8|A4:4 B4:4 D5:4 F5:4|E5:6 D5:2 B4:8|C5:4 E5:4 G5:4 B5:4|A5:8 G5:4 E5:4|G5:6 E5:2 C5:8|B4:4 D5:4 G5:8|F5:4 E5:4 C5:4 A4:4|r:16",74); lead(s,'gt'); s.render()
def sky():     # 展望台・夜景
    s=Song('sky',72,16,'Dbmaj9|Dbmaj9|Bbm9|Bbm9|Gbmaj9|Gbmaj9|Ab7sus|Ab|Fm7|Bbm9|Ebm9|Ab7sus|Gbmaj9|Ab|Dbmaj9|Gbmaj9 Ab7sus',seed=11)
    s.track('pd',89,.5,0,.5).track('st',49,.42,0,.6).track('pf',0,.8,-.1,.45).track('hp',46,.75,.35,.45).track('ce',8,.5,-.4,.5).track('bs',32,.7,0,.15)
    s.comp('pd',0,16,'x===============',53,5,60); s.comp('st',8,16,'x===============',58,4,58); s.arp('hp',0,16,[0,1,2,3,4,3,2,1],56,2,62,3); s.bass('bs',0,16,'r=======5=====..',29,72)
    s.mel('pf',0,"r:4 F5:4 Ab5:8|C6:6 Ab5:2 F5:8|r:4 Db5:4 F5:8|Ab5:6 F5:2 C5:8|r:4 Bb4:4 Db5:4 F5:4|Ab5:8 F5:4 Db5:4|Eb5:12 Db5:4|C5:8 Eb5:8|Ab5:8 C6:4 Ab5:4|F5:12 Db5:4|Gb5:6 F5:2 Db5:4 Bb4:4|Eb5:8 Db5:8|F5:6 Ab5:2 Bb5:8|C6:6 Bb5:2 Ab5:8|F5:12 C5:4|Db5:8 Eb5:8",72)
    s.mel('ce',8,"r:8 Eb6:4 C6:4|r:8 Db6:4 F6:4|r:8 F6:4 Db6:4|r:8 Db6:4 Ab5:4|r:8 F6:4 Db6:4|r:8 Eb6:4 C6:4|r:4 Ab6:4 F6:4 C6:4|r:16",60); lead(s,'pf'); s.render()
def metro():   # 地下鉄・シティポップ
    s=Song('metro',106,24,'Amaj7|G#7|C#m9|Bm9 E7|Amaj7|G#7|C#m9|C#m9|Amaj7|G#7|C#m9|Bm9 E7|Amaj7|B|G#m7|C#m9|F#m9|G#m7|Amaj7|B7sus|F#m9|G#m7|Amaj7|G#7sus G#7',seed=13)
    s.track('ep',5,.78,-.2,.2).track('bs',36,.85,0,.03).track('gt',28,.5,.4,.12).track('sx',65,.6,.05,.32).track('st',50,.3,0,.4).track('dr',0,.7,0,.08,True)
    s.comp('ep',0,24,'x=..x=.x=..x=.../x=..x=.x=..x=.x=',56,4,68); s.bass('bs',0,24,'r..r.8..r.5.8.n./r..r.8.5r...8.5.',32,92); s.comp('gt',0,24,'..o.x..o..o.x.o.',61,3,64,ln=.5); s.comp('st',8,24,'x==============.',60,4,52)
    s.drum('dr',0,24,dict(K='x.....x.x..o....',S='....x.......x..-',H='x-x-x-x-x-x-x-x-',O='..............x.',T='..o...o...o...o.')); s.drum('dr',7,8,dict(S='..........x.xxxx')); s.drum('dr',8,9,dict(C='x...............'))
    s.mel('sx',0,"r:4 E5:2 G#5:4 F#5:2 E5:4|D#5:6 C5:2 G#4:8|r:4 E5:2 D#5:2 C#5:4 B4:4|D5:4 F#5:4 E5:8|r:4 C#5:2 E5:4 G#5:2 B5:4|C6:4 B5:2 G#5:10|E5:4 D#5:4 C#5:8|r:16|G#5:6 E5:2 C#5:4 E5:4|D#5:6 F#5:2 G#5:8|E5:4 G#5:4 B5:4 G#5:4|A5:4 F#5:4 G#5:4 E5:4|C#5:4 E5:4 A5:8|F#5:4 D#5:4 B4:8|B4:4 D#5:4 F#5:4 G#5:4|E5:12 r:4|A4:4 C#5:4 E5:4 G#5:4|F#5:6 D#5:2 B4:8|C#5:4 E5:4 G#5:4 B5:4|A5:8 F#5:8|G#5:6 F#5:2 E5:4 C#5:4|D#5:6 B4:2 G#4:8|C#5:4 E5:4 G#5:8|C#6:8 C6:8",80); lead(s,'sx'); s.render()
def arena():   # ガチデュエル ロビー
    s=Song('arena',130,32,'Em|Em|C|D|Em|Em|Am|B7|Em|Em|C|D|C|D|Em|Em|C|D|Bm|Em|C|D|G|B7|C|D|Bm|Em|Am|C|B7sus|B7',seed=15)
    s.track('gt',30,.42,-.5,.08).track('g2',29,.40,.5,.08).track('bs',38,.95,0,.03).track('ld',81,.36,.08,.25).track('st',48,.42,0,.35).track('sq',90,.24,.2,.3).track('dr',16,.85,0,.08,True)
    for bar in range(32):
        for i,c in enumerate('x.xx..x.x.xx..x.' if bar<16 else 'x=====x=====x==='):
            if c!='x': continue
            st=bar*16+i; r=s.at(st)[2]; x=40+(r-4)%12; l=1 if bar<16 else 4
            for k in ('gt','g2'):
                for q in (0,7,12): s.note(k,st,l*.9,x+q,88)
    s.bass('bs',0,32,'r.rrr.rrr.rrr.rr',28,96); s.arp('sq',0,16,[0,2,3,4,3,2,4,3],64,1,56,.8); s.comp('st',16,32,'x==============.',59,4,72)
    s.drum('dr',0,16,dict(K='x..x..x.x..x..x.',S='....x.......x...',H='x.x.x.x.x.x.x.x.')); s.drum('dr',16,32,dict(K='x...x.x.x...x.x.',S='....X.......X...',D='x.x.x.x.x.x.x.x.'))
    for b in (0,8,16,24): s.drum('dr',b,b+1,dict(C='X...............'))
    for b in (7,15,23,31): s.drum('dr',b,b+1,dict(S='........xxxxxxXX',Y='..........x.....',F='............x...'))
    s.mel('ld',8,"E5:3 G5:3 B5:4 A5:2 G5:4|F#5:3 G5:3 E5:10|E5:3 G5:3 C6:4 B5:2 G5:4|A5:6 F#5:2 D5:8|C5:3 E5:3 G5:4 E5:6|D5:3 F#5:3 A5:4 D6:6|B5:12 G5:4|E5:12 r:4|G5:6 E5:2 C5:8|A5:6 F#5:2 D5:8|F#5:4 B5:4 D6:4 B5:4|G5:12 E5:4|G5:6 E5:2 C6:8|A5:6 D6:2 F#5:8|G5:4 B5:4 D6:8|D#6:8 B5:8|E6:6 D6:2 C6:8|D6:6 A5:2 F#5:8|D6:4 B5:4 F#5:4 B5:4|G5:12 B5:4|C6:4 A5:4 E5:8|G5:4 C6:4 E6:8|E6:8 B5:8|D#6:8 r:8",84); lead(s,'ld'); s.render(kb=112)
def turf():    # 競馬場・ブラスのマーチ
    s=Song('turf',128,32,'Bb|Bb|F7|Bb|Gm|Cm|F7|F7|Bb|Bb|F7|Bb|Eb|Bb|F7|Bb|Eb|Eb|Bb|Bb|F7|F7|Bb|Bb7|Eb|Ebm6|Bb|G7|Cm|F7|Bb|F7',seed=17)
    s.track('tp',56,.66,.12,.25).track('hn',60,.6,-.3,.3).track('tb',57,.6,.3,.2).track('tu',58,.8,0,.12).track('pc',72,.38,.35,.25).track('gl',9,.35,-.4,.3).track('dr',48,.7,0,.18,True)
    s.bass('tu',0,32,'r==.....5==...../r==.....5==.n==.',34,92); s.comp('hn',0,32,'....x=......x=..',55,3,74); s.drum('dr',0,32,dict(K='x.......x.......',S='x..xx.x.x..xx.x./x..xx.x.xxxxx.x.')); 
    for b in (0,8,16,24): s.drum('dr',b,b+1,dict(C='X...............'))
    M="F5:3 F5:1 Bb5:4 D6:4 Bb5:4|F5:4 D5:4 F5:8|G5:3 F5:1 Eb5:4 C5:4 Eb5:4|D5:4 F5:4 Bb4:8|"
    s.mel('tp',0,M+"D5:3 G5:1 Bb5:4 A5:4 G5:4|Eb5:4 G5:4 C6:8|C6:3 Bb5:1 A5:4 G5:4 F5:4|A5:4 C6:4 F5:8|"+M+"Eb5:3 G5:1 Bb5:4 Eb6:4 Bb5:4|D6:4 Bb5:4 F5:8|G5:3 A5:1 C6:4 A5:4 Eb5:4|Bb5:8 r:8|",94,leg=.85)
    s.mel('tb',16,"G4:6 Bb4:2 Eb5:8|D5:4 Eb5:4 Bb4:8|F4:6 Bb4:2 D5:8|C5:4 D5:4 Bb4:8|A4:6 C5:2 Eb5:8|D5:4 C5:4 A4:8|Bb4:4 C5:4 D5:4 F5:4|D5:8 Ab4:8|G4:6 Bb4:2 Eb5:8|Eb5:4 C5:4 Gb4:8|F4:4 Bb4:4 D5:8|F5:4 D5:4 B4:8|C5:4 Eb5:4 G5:8|F5:4 Eb5:4 C5:4 A4:4|Bb4:12 r:4|A4:4 C5:4 Eb5:8",92)
    s.mel('pc',16,"r:8 Bb5:2 G5:2 Eb5:4|r:8 Eb6:2 D6:2 Bb5:4|r:8 D6:2 Bb5:2 F5:4|r:8 F6:2 D6:2 Bb5:4|r:8 Eb6:2 C6:2 A5:4|r:8 C6:2 Eb6:2 F6:4|D6:2 F6:2 D6:2 Bb5:2 F5:8|Ab5:4 Bb5:4 D6:8|r:8 Bb5:2 G5:2 Eb5:4|r:8 C6:2 Gb5:2 Eb5:4|r:8 D6:2 Bb5:2 F5:4|r:8 F6:2 D6:2 B5:4|G5:4 C6:4 Eb6:8|C6:4 A5:4 F5:8|D6:4 F6:4 Bb5:8|r:16",76); s.arp('gl',16,32,[0,2,4,2],70,4,56,.8); lead(s,'tp','tb'); s.render()
def xmas():    # ジングルベル・もろびとこぞりて・ひいらぎかざろう（どれも 1900 年より前の曲）
    s=Song('xmas',116,32,'F|F|Bb F|F|Bb|F|G7|C7|F|F|Bb F|F|Bb|F|C7|F|F|F|C7 F|C7 F|F|F|C7 F|C7 F|C7|F|Dm|G7 C|F|F|Bb F|C7 F',seed=19)
    s.track('ce',8,.7,.2,.4).track('st',48,.5,0,.4).track('pf',0,.62,-.2,.25).track('bs',32,.9,0,.08).track('hp',46,.45,.4,.4).track('fl',73,.5,-.1,.35).track('dr',0,.5,0,.2,True)
    s.bass('bs',0,32,'r===..5=r===..5=',29,82); s.comp('st',0,32,'x=======x======.',55,4,60); s.comp('pf',0,32,'....o=......o=..',58,3,58); s.arp('hp',0,32,[0,1,2,3,4,3,2,1],58,2,50,2)
    s.drum('dr',0,32,dict(J='x.o.x.o.x.o.x.o.',T='o...o...o...o...',K='o.......o.......'))
    J="A5:4 A5:4 A5:8|A5:4 A5:4 A5:8|A5:4 C6:4 F5:6 G5:2|A5:16|Bb5:4 Bb5:4 Bb5:6 Bb5:2|Bb5:4 A5:4 A5:4 A5:2 A5:2|A5:4 G5:4 G5:4 A5:4|G5:8 C6:8|A5:4 A5:4 A5:8|A5:4 A5:4 A5:8|A5:4 C6:4 F5:6 G5:2|A5:16|Bb5:4 Bb5:4 Bb5:6 Bb5:2|Bb5:4 A5:4 A5:4 A5:2 A5:2|C6:4 C6:4 Bb5:4 G5:4|F5:16|"
    s.mel('ce',0,J,84)
    D="C6:6 Bb5:2 A5:4 G5:4|F5:4 G5:4 A5:4 F5:4|G5:2 A5:2 Bb5:2 G5:2 A5:6 G5:2|F5:4 E5:4 F5:8|"
    s.mel('fl',16,D+D+"G5:6 A5:2 Bb5:4 G5:4|A5:6 Bb5:2 C6:4 G5:4|A5:2 B5:2 C6:4 D6:2 E6:2 F6:4|E6:4 D6:4 C6:8|C6:6 Bb5:2 A5:4 G5:4|F5:4 G5:4 A5:4 F5:4|D6:2 D6:2 D6:2 D6:2 C6:6 Bb5:2|A5:4 G5:4 F5:8",82); s.mel('ce',16,D+D+"r:16|"*4+D,64); s.render()
def war():     # 国盗り（ヨーロッパ・アジア）
    s=Song('war',86,16,'Dm|Dm|Bb|C|Gm|Dm|Em7b5|A|Dm|C|Bb|F|Gm|Bb|A7sus|A7',seed=21)
    s.track('st',48,.7,0,.35).track('lo',43,.75,.25,.25).track('hn',60,.75,-.2,.4).track('pz',45,.6,.3,.25).track('ob',68,.5,.15,.4).track('ti',47,.8,0,.35).track('dr',48,.45,0,.3,True)
    s.comp('st',0,16,'x===============',55,4,66); s.bass('lo',0,16,'r=====r=5=====n=',36,78); s.arp('pz',0,16,[0,2,1,3,2,4,3,1],50,2,72,.7)
    for b in range(16):
        r=s.at(b*16)[2]; x=38+(r-2)%12
        for i,v in ((0,96),(6,60),(8,78),(14,58),(15,64)): s.note('ti',b*16+i,2,x if x<48 else x-12,v)
    s.drum('dr',8,16,dict(S='o..oo.o.o..oo.oo'),.8)
    s.mel('hn',0,"D4:6 E4:2 F4:4 A4:4|G4:4 F4:4 D4:8|F4:6 G4:2 A4:4 Bb4:4|G4:12 E4:4|D4:6 G4:2 Bb4:4 A4:4|A4:4 G4:4 F4:8|G4:6 F4:2 E4:4 D4:4|C#4:12 r:4|A4:6 D5:2 F5:8|E5:6 D5:2 C5:8|D5:6 C5:2 Bb4:4 F4:4|A4:6 G4:2 F4:8|G4:4 Bb4:4 D5:8|F5:6 D5:2 Bb4:8|A4:4 D5:4 E5:8|C#5:12 r:4",86)
    s.mel('ob',8,"r:8 D5:4 F5:4|r:8 G5:4 E5:4|r:8 F5:4 D5:4|r:8 C5:4 A4:4|r:8 G5:4 D5:4|r:8 D5:4 F5:4|E5:8 D5:8|E5:8 r:8",74); lead(s,'hn'); s.render()
def br_wait(): # バトロワ待合室
    s=Song('br_wait',104,16,'Bm|Bm|G|A|Bm|Bm|Em|F#|Bm|D|G|A|Em|G|F#sus|F#',seed=23)
    s.track('mr',12,.85,-.3,.22).track('ko',107,.75,.3,.28).track('st',48,.5,0,.4).track('bs',38,.75,0,.04).track('sh',77,.55,.1,.45).track('tk',116,.8,0,.3).track('dr',0,.5,0,.1,True)
    s.arp('mr',0,16,[0,2,4,2,3,2,4,1],59,2,74,.8); s.arp('ko',0,16,[None,3,None,4,None,2,None,3],62,2,64,1.5); s.comp('st',0,16,'x===============',54,4,58); s.bass('bs',0,16,'r...r.r.....r.r.',35,84)
    for b in range(16):
        for i,n,v in ((0,45,96),(6,45,66),(10,50,74),(12,45,84)): s.note('tk',b*16+i,3,n,v)
    s.drum('dr',4,16,dict(H='o.o.x.o.o.o.x.o.',L='....o.......o...'))
    s.mel('sh',4,"F#5:8 D5:4 E5:4|F#5:12 r:4|G5:6 F#5:2 E5:4 D5:4|C#5:12 r:4|B4:4 D5:4 F#5:8|A5:6 F#5:2 D5:8|B5:6 A5:2 G5:4 D5:4|E5:12 r:4|G5:4 E5:4 B4:8|D5:4 G5:4 B5:8|C#6:6 B5:2 F#5:8|A#5:8 r:8",80); lead(s,'sh'); s.render()
def br_calm(): # 島を歩く
    s=Song('br_calm',84,16,'Am9|Am9|Fmaj7|G|Am9|Am9|Dm9|Em7|Fmaj7|G|Em7|Am9|Dm9|Fmaj7|G7sus|Em7',seed=25)
    s.track('ko',107,.8,-.25,.35).track('pd',91,.3,0,.5).track('sh',77,.55,.2,.55).track('st',49,.38,0,.5).track('bs',32,.75,0,.1).track('tk',116,.5,0,.4).track('dr',0,.3,.3,.2,True)
    s.arp('ko',0,16,[0,2,3,4,None,3,2,None,1,2,4,3,None,2,None,None],57,2,66,2); s.comp('pd',0,16,'x===============',52,4,52); s.comp('st',8,16,'x===============',57,4,52); s.bass('bs',0,16,'r=======..5===..',33,74)
    for b in range(0,16,2):
        for i,v in ((0,72),(20,46),(22,54)): s.note('tk',b*16+i,3,43,v)
    s.drum('dr',0,16,dict(A='..o...o...o...o.',W='o.........-.....'))
    s.mel('sh',2,"r:4 A4:4 C5:4 E5:4|D5:12 B4:4|C5:4 E5:8 D5:4|E5:16|F5:6 E5:2 D5:4 A4:4|G4:8 B4:8|A4:4 C5:4 E5:4 G5:4|D5:12 r:4|G5:6 E5:2 D5:8|E5:12 r:4|A5:6 F5:2 E5:4 D5:4|C5:4 E5:4 A5:8|G5:8 F5:4 D5:4|E5:16",76); lead(s,'sh'); s.render()
def br_fight():# 戦闘
    s=Song('br_fight',150,32,'Am|Am|F|G|Am|Am|Dm|E7|Am|Am|F|G|Dm|F|E7sus|E7|F|G|Em|Am|F|G|C|E7|F|G|Em|Am|Dm|F|E7sus|E7',seed=27)
    s.track('sm',106,.7,-.35,.12).track('ss',48,.62,0,.2).track('bs',38,.85,0,.03).track('br',61,.55,.2,.25).track('tk',116,1.0,0,.22).track('ld',81,.26,.1,.25).track('dr',16,.62,0,.08,True)
    s.bass('bs',0,32,'r.rrr.rrr.rrr.rr',33,88); s.arp('sm',0,16,[0,None,0,2,3,None,2,0,4,None,3,2,3,2,0,None],57,1,88,.9); s.comp('ss',0,16,'x..x..x..x..x.x.',57,4,82,ln=.8); s.comp('ss',16,32,'x==============.',57,4,78)
    for b in range(32):
        for i,v in ((0,118),(3,82),(6,96),(8,104),(11,82),(14,92)): s.note('tk',b*16+i,2,43 if i%8==0 else 48,v)
    s.drum('dr',0,32,dict(K='x...x...x...x...',S='....x.......x...',H='xoxoxoxoxoxoxoxo'))
    for b in (0,8,16,24): s.drum('dr',b,b+1,dict(C='X...............'))
    for b in (7,15,23,31): s.drum('dr',b,b+1,dict(S='........xxxxXXXX',X='............x.x.'))
    s.mel('br',4,"A4+E5:4 r:2 A4+E5:2 C5+G5:4 A4+E5:4|r:16|D5+A5:4 r:2 D5+A5:2 F5:4 D5:4|E4+B4+G#4:4 r:4 E4+B4+G#4:4 r:4|",92)
    s.mel('ld',8,"A5:3 E5:3 C5:2 E5:4 A5:4|G5:3 E5:3 D5:2 E5:8|F5:3 A5:3 C6:4 A5:6|B5:3 G5:3 D5:10|F5:4 A5:4 D6:8|C6:4 A5:4 F5:8|E5:4 A5:4 B5:8|G#5:8 B5:8|",84)
    s.mel('br',16,"A4+C5+F5:6 C5+A5:2 F5:8|B4+D5+G5:6 D5+B5:2 G5:8|G4+B4+E5:6 B4+G5:2 E5:8|A4+C5+E5:12 r:4|A4+C5+F5:6 A5:2 C6:8|B4+D5+G5:6 B5:2 D6:8|C5+E5+G5:8 E5+G5+C6:8|B4+E5+G#5:8 r:8|C5+F5+A5:6 G5:2 F5:8|B4+D5+G5:6 F5:2 D5:8|B4+E5+G5:6 F5:2 E5:8|C5+E5+A5:12 r:4|A4+D5+F5:6 A5:2 D6:8|C5+F5+A5:6 C6:2 F6:8|B4+E5+A5:8 E5+A5+B5:8|B4+E5+G#5:12 r:4",90); lead(s,'ld','br'); s.render(kb=112)
def br_final():# 最後の決戦
    s=Song('br_final',164,32,'Cm|Cm|Ab|Bb|Cm|Cm|Fm|G7|Cm|Eb|Ab|Bb|Fm|Ab|G7sus|G7|Ab|Bb|Gm|Cm|Ab|Bb|Eb|G7|Ab|Bb|Gm|Cm|Fm|Ab|G7sus|G7',seed=29)
    s.track('ch',52,.6,0,.45).track('ss',48,.66,-.1,.22).track('bs',38,.85,0,.03).track('br',61,.6,.15,.28).track('tk',116,1.05,0,.25).track('sm',106,.5,-.4,.12).track('ti',47,.55,.1,.3).track('dr',16,.6,0,.08,True)
    s.bass('bs',0,32,'rrrrrrrrrrrrrrrr',36,82); s.comp('ss',0,32,'x.xxx.xxx.xxx.xx',58,4,78,ln=.7); s.comp('ch',0,32,'x===============',58,4,80); s.arp('sm',0,32,[0,2,3,4,3,2,3,0],60,2,80,.8)
    for b in range(32):
        r=s.at(b*16)[2]
        for i,v in ((0,120),(2,76),(3,88),(6,104),(8,112),(10,78),(11,88),(14,104)): s.note('tk',b*16+i,2,42 if i%8==0 else 47,v)
        s.note('ti',b*16,3,36+r if r<9 else 24+r,92); s.note('ti',b*16+12,1,36+r if r<9 else 24+r,76)
    s.drum('dr',0,32,dict(K='x...x...x...x...',S='....X.......X...',D='x.x.x.x.x.x.x.x.'))
    for b in range(0,32,4): s.drum('dr',b,b+1,dict(C='X...............'))
    for b in (7,15,23,31): s.drum('dr',b,b+1,dict(S='xxxxxxxxXXXXXXXX'),.85)
    s.mel('br',0,"C5:6 G4:2 C5:4 Eb5:4|D5:4 Eb5:4 C5:8|Ab4+C5+Eb5:6 F5:2 Eb5:8|D5:4 F5:4 Bb5:8|G5:6 Eb5:2 C5:8|D5:4 Eb5:4 G5:8|Ab5:6 G5:2 F5:8|D5+G5+B5:12 r:4|C5+G5:6 F5:2 Eb5:4 G5:4|Bb5:6 G5:2 Eb5:8|C5+Ab5:6 G5:2 F5:4 Eb5:4|D5+F5+Bb5:12 r:4|Ab5:4 C6:4 F5:8|Eb5:4 Ab5:4 C6:8|G5+C6:8 D6:8|G5+B5:12 r:4|Eb5+Ab5+C6:6 Bb5:2 Ab5:8|D5+F5+Bb5:6 C6:2 D6:8|D5+G5+Bb5:6 Ab5:2 G5:8|Eb5+G5+C6:12 r:4|C5+Eb5+Ab5:6 Bb5:2 C6:8|D5+F5+Bb5:6 D6:2 F6:8|G5+Bb5+Eb6:12 r:4|G5+B5+D6:12 r:4|Eb5+Ab5+C6:6 Bb5:2 Ab5:8|D5+F5+Bb5:6 Ab5:2 F5:8|D5+G5+Bb5:6 D6:2 G5:8|Eb5+G5+C6:12 r:4|C5+F5+Ab5:6 C6:2 F6:8|C5+Eb5+Ab5:6 C6:2 Eb6:8|G5+C6+D6:8 G5+C6:8|G5+B5+D6:12 r:4",92); lead(s,'br'); s.render(kb=112)
def br_win():
    s=Song('br_win',126,5,'D|G A|D|Bb C|D',seed=31); s.track('br',61,.8,.1,.3).track('st',48,.6,0,.35).track('tk',116,1,0,.3).track('gl',9,.4,.3,.4).track('bs',43,.7,0,.2).track('dr',48,.7,0,.25,True)
    s.mel('br',0,"D5+F#5+A5:2 D5+F#5+A5:2 D5+F#5+A5:4 F#5+A5+D6:8|D5+G5+B5:6 D6:2 C#5+E5+A5:4 E6:4|F#5+A5+D6:12 r:4|F5+Bb5+D6:8 G5+C6+E6:8|F#5+A5+D6+F#6:14 r:2",100); s.comp('st',0,5,'x=======x======.',62,4,84); s.bass('bs',0,5,'r=======r=======',36,90); s.arp('gl',2,5,[0,1,2,3,4,5,6,7],74,1,70,.9)
    for b in range(5):
        for i in ((0,2,4,8) if b!=3 else range(16)): s.note('tk',b*16+i,2,45,110 if b!=3 else 60+i*4)
    s.drum('dr',0,1,dict(C='X.......X.......')); s.drum('dr',2,3,dict(C='X...............')); s.drum('dr',4,5,dict(C='X...............')); s.render(False,2.6,-17)
def br_lose():
    s=Song('br_lose',76,3,'Am F|Dm E7|Am',seed=33); s.track('ko',107,.8,-.2,.45).track('sh',77,.7,.15,.5).track('st',49,.6,0,.5).track('tk',116,.7,0,.4)
    s.comp('st',0,3,'x=======x======.',55,4,66); s.arp('ko',0,2,[4,3,2,1,0,1,2,3],60,2,70,2); s.mel('sh',0,"E5:6 D5:2 C5:4 A4:4|F5:4 D5:4 B4:8|A4:14 r:2",84); s.note('tk',0,4,43,90); s.note('tk',32,4,40,96); s.render(False,2.6,-19)
if __name__=='__main__':
    for n in sys.argv[1:] or ['lobby','casino','amuse','lounge','sky','metro','arena','turf','xmas','war','br_wait','br_calm','br_fight','br_final','br_win','br_lose']: globals()[n]()
