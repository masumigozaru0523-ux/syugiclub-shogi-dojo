"""ガチデュエル「ショッピングモール」：2 階建て。まん中は吹き抜け（天窓・噴水）、奥と手前に店が並ぶ。
2 階の通路（高さ 3.6）は手すりつき、エスカレーター（階段）で上がる。ベンチ・植木・案内板・天井の照明。
使い方：python3 du_map_mall.py <出力> [サンプル数]"""
exec(open('/home/claude/du_mapkit.py').read())
random.seed(71)
FL = M('tiles', 'eae4da', rough=.25); FL2 = M('tiles2', 'c8bca8', rough=.25); WALLW = M('wall', 'f2eee6'); WALLC = M('conc', 'd8d4cc')
WOOD = M('wood', 'b88a5a'); MET = M('metal', 'b8bec6', rough=.25); DARKG = M('dark', '1a1e26', rough=.1); GRN = M('leaf', '3a8a3a'); POT = M('pot', '8a5a3a')
WATER = M('water', '6ab8e8', rough=.05); STONE = M('stone', 'cfc8bc')
LAMP = M('neonW', 'fffaf0', 6); SKY_ = M('neonSky', 'dff0ff', 3.5)
SHOPC = [M('neonP', 'ff5ab0', 4), M('neonY', 'ffc83a', 4), M('neonC', '3ae8ff', 4), M('neonG', '5ae87a', 4), M('neonR', 'ff6a4a', 4)]
UP = 3.6
box(-22, -1, -15, 22, 0, 15, FL, mirror=False)
for x in range(-20, 21, 4): box(x - .05, 0, -15, x + .05, .006, 15, FL2, col=False, mirror=False)     # 床の線
# ---- 2 階の通路（奥：z 9.5〜13.8、手前は点対称で自動）と手すり ----
box(-22, UP - .3, 9.5, 22, UP, 13.8, WALLC)
rail(-22, 9.5, -3.1, 9.5, UP, MET, h=1.0, post=2.0); rail(-1.5, 9.5, 22, 9.5, UP, MET, h=1.0, post=2.0)   # エスカレーターの上がり口はあける
box(-22, UP - .32, 9.42, 22, UP - .3, 9.5, LAMP, col=False, lst=objs_neon)                            # 通路のふちの光
# 2 階の店の前のベンチ・植木
for x in (-14, -2, 10):
    box(x - .9, UP, 12.9, x + .9, UP + .45, 13.4, WOOD)
for x in (-8, 4, 16):
    cylv(x, 12.6, .38, UP, UP + .6, POT, cr=.34); lump(x, UP + 1.0, 12.6, .55, GRN, 1, 1.1, 1, seed=x + 30)
# ---- エスカレーター（左右に 1 本ずつ・点対称）：1 階 x=-10 → 2 階 x=-3 ----
EZ0, EZ1 = 7.6, 9.4
for k in range(14):
    x0 = -10.0 + k * .5; box(x0, 0, EZ0, x0 + .5, UP * (k + 1) / 14, EZ1, MET, col=True)
for z in (EZ0 - .15, EZ1 + .0):
    box(-10.0, 0, z, -3.0, 1.0, z + .15, DARKG, col=False)
    for k in range(14):
        x0 = -10.0 + k * .5; box(x0, UP * (k + 1) / 14, z, x0 + .5, UP * (k + 1) / 14 + 1.0, z + .15, DARKG, col=False)
box(-3.0, UP - .3, EZ0, -1.6, UP, EZ1, WALLC)                                                          # 上がった所
box(-3.0, 0, EZ0, -1.6, UP - .3, EZ1, WALLC)
# ---- 店（1 階と 2 階：ガラスの正面・看板） ----
shops1 = [('JISSEN', -19), ('CAFE', -12.5), ('BOOK', -6), ('GAME', .5), ('SHOE', 7), ('TOY', 13.5), ('BURGER', 19.5)]
for i, (nm, x) in enumerate(shops1):
    box(x - 3.1, 0, 13.8, x + 3.1, UP - .3, 15, WALLW)                                                  # 1 階の店（奥の壁）
    box(x - 2.6, .1, 13.74, x + 2.6, 2.6, 13.8, DARKG, col=False)                                     # ガラス
    box(x - 2.65, 2.75, 13.7, x + 2.65, 3.2, 13.8, SHOPC[i % 5], col=False, lst=objs_neon)            # 看板の光る帯
    text(nm, .32, x, 2.97, 13.66, math.pi, M('signtxt', '1a1a1a', 0), objs_arena)
    box(x - 3.12, 0, 13.6, x - 2.95, UP - .3, 13.8, WALLC, col=False)
    # 2 階の店
    box(x - 3.1, UP, 14.0, x + 3.1, UP + 3.2, 15, WALLW)
    box(x - 2.6, UP + .1, 13.94, x + 2.6, UP + 2.4, 14.0, DARKG, col=False)
    box(x - 2.65, UP + 2.5, 13.9, x + 2.65, UP + 2.85, 14.0, SHOPC[(i + 2) % 5], col=False, lst=objs_neon)
# 店の中の棚の影（ガラスごしに見える箱）
for i, (nm, x) in enumerate(shops1):
    box(x - 2.0, 0, 14.0, x - .6, 1.5, 14.6, WOOD, col=False); box(x + .6, 0, 14.0, x + 2.0, 1.2, 14.6, WOOD, col=False)
# ---- 吹き抜けのまん中：噴水（丸い縁は四角い当たり）と植木の島 ----
cylv(0, 0, 2.6, 0, .55, STONE, mirror=False, seg=32, cr=2.1)
cylv(0, 0, 2.35, .3, .52, WATER, col=False, mirror=False, seg=32)
cylv(0, 0, .5, .5, 1.6, STONE, col=False, mirror=False, seg=16); cylv(0, 0, .9, 1.6, 1.75, STONE, col=False, mirror=False, seg=20)
cylv(0, 0, .22, 1.75, 2.6, WATER, col=False, mirror=False, seg=12)
for x, z in ((-7.5, 3.0), (-15, -1.5)):
    box(x - 1.3, 0, z - .7, x + 1.3, .55, z + .7, STONE); lump(x - .6, 1.0, z, .7, GRN, 1, 1, .8, seed=int(x)); lump(x + .6, 1.1, z, .75, GRN, 1, 1.05, .8, seed=int(x) + 1)
# ベンチ（1 階）と案内板
for x, z in ((-4.5, 4.6), (-18.5, 4.8), (-11, -4.8)):
    box(x - 1.0, 0, z - .25, x + 1.0, .45, z + .25, WOOD)
box(-12.4, 0, 3.6, -11.6, 2.2, 3.9, M('board', '2a2e38')); box(-12.35, .9, 3.58, -11.65, 2.0, 3.6, SHOPC[2], col=False, lst=objs_neon)
# 柱（2 階を支える）
for x in (-16, -8, 8, 16): box(x - .35, 0, 9.0, x + .35, UP - .3, 9.7, WALLC)
# ---- 壁・天井・天窓 ----
box(-22, 0, -13.8, -21.2, UP * 2, 13.8, TA, mirror=False); box(21.2, 0, -13.8, 22, UP * 2, 13.8, TB, mirror=False)   # 出現する所の壁：A は赤、B は青
box(-22, UP * 2 + .6, -15, 22, UP * 2 + 1.2, 15, WALLC, mirror=False)                                  # 天井（高い）
box(-22, UP + 3.2, 13.8, 22, UP * 2 + .6, 15, WALLW, col=False)
for x in range(-18, 19, 6): box(x - 2.2, UP * 2 + .55, -6.5, x + 2.2, UP * 2 + .6, 6.5, SKY_, col=False, lst=objs_neon, mirror=False)   # 天窓（光る）
for x in range(-20, 21, 5):
    lights_rect(x - .8, 11.0, x + .8, 12.3, UP - .3, LAMP)                                             # 2 階の床の裏の照明（1 階の通路を照らす）
    lights_rect(x - .8, 11.6, x + .8, 12.2, UP + 3.2, LAMP)
outer_walls(UP * 2 + 1)
LAMPS = [(x, UP - .6, z, 70, (1, .95, .85), .5) for x in range(-18, 19, 9) for z in (-11.5, 11.5)] + [(x, UP * 2 - .5, 0, 220, (1, .98, .95), 2.0) for x in (-12, 0, 12)]
finish('mall', ((.85, .9, 1.0, 1), .35), {'dir': [.25, .9, .2], 'color': '#fff8ec', 'power': 1.2}, '#dfe8f4', LAMPS, BOOST=1.25,
       MAPS_SPAWN=([[-19.5, 0, 0], [-19.5, 0, 4], [-19.5, 0, -4]], [[19.5, 0, 0], [19.5, 0, -4], [19.5, 0, 4]]))
