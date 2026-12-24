import sys; MAP=sys.argv[1]
exec(open('/home/claude/duel2/kit.py').read())
src=lambda f:open('/home/claude/'+f).read()
from maps_cfg import CFG
cfg=CFG.get(MAP,{})
exec(cfg.get('pre',''),globals())
for _n,_h in (CF.col or {}).items():
    if _n in HEX: HEX[_n]=(_h,HEX[_n][1])
NS=dict(globals())      # もとの台本は別の入れ物で動かす（同じ名前の変数がぶつからないように）
if MAP=='alley':
    random.seed(3); _t=src('du_alley.py'); exec(_t[_t.index('# ================= 地面と外まわり'):_t.index('# ================= UV')],NS); exec(cfg.get('post',''),globals())
    finish('alley',((.32,.36,.6,1),.55),{'dir':[-.45,.8,.38],'color':'#9fb4ff','power':1.6},'#2a2050',[(x-.3,3.95,z,260,(1,.85,.65),.3) for x,z in ((-14,-3.3),(-4,3.4),(6,-3.4),(16,3.3))])
elif MAP in('yard','temple'):
    NS['MAPID']=MAP; random.seed({'yard':11,'temple':23}[MAP]); _t=src('du_maps2.py'); exec(_t[_t.index("if MAPID == 'yard':"):_t.index('# ================= UV')],NS); exec(cfg.get('post',''),globals())
    finish(MAP,NS['WORLD'],NS['SUN'],NS['SKY'],NS['LAMPS'])
elif os.path.exists(f'/home/claude/du_map_{MAP}.py'):
    _t=src(f'du_map_{MAP}.py').replace("exec(open('/home/claude/du_mapkit.py').read())",''); _i=_t.rindex("finish('"); exec(_t[:_i],NS); exec(cfg.get('post',''),globals()); exec(_t[_i:],NS)
else: exec(open(f'/home/claude/duel2/map_{MAP}.py').read(),globals())
