"""ガチデュエル「地下鉄ホーム」：ホームが 2 本（奥と手前）、まん中に線路の溝（下りられる）、止まった電車、
ホームの上をまたぐ連絡橋（階段で上がる）、柱・ベンチ・自販機・駅名の看板・広告・天井の蛍光灯。
使い方：python3 du_map_subway.py <出力> [サンプル数]"""
exec(open('/home/claude/du_mapkit.py').read())
random.seed(31)
TILE = M('tiles', 'e8ecef', rough=.35); TILEB = M('tiles2', '3a7ad8', rough=.35); TILEY = M('tiles3', 'f2c230', rough=.5)
CONC = M('conc', 'a8aaae'); CONC2 = M('conc2', '6a6c72'); ASPH = M('asph', '4a4a50'); MET = M('metalp', '8a9098', rough=.45)
TRAIN = M('train', 'd8dde2', rough=.3); TRAINL = M('train_line', '2a9a5a', rough=.3); GLASS = M('dark', '1a1e26', rough=.15)
SEAT = M('seat', 'c83a3a', rough=.6); LAMP = M('neonW', 'f4f8ff', 6); SIGNG = M('neonC', '3ae8ff', 4); SIGNY = M('neonY', 'ffd23a', 4); ADS1 = M('neonP', 'ff5ab0', 2.5)
SLEEP = M('wood', '4a3a2e'); STEEL = M('metal', '9aa0a8', rough=.35)
PIT = -1.2
# ---- 床：ホーム（z が ±5〜±15）と、線路の溝（z が −5〜5、高さ −1.2） ----
box(-22, -1, 5, 22, 0, 15, TILE, mirror=False); box(-22, -1, -15, 22, 0, -5, TILE, mirror=False)
box(-22, PIT - 1, -5, 22, PIT, 5, ASPH, mirror=False)
box(-22, PIT, 4.6, 22, 0, 5, CONC2, mirror=False); box(-22, PIT, -5, 22, 0, -4.6, CONC2, mirror=False)    # 溝の壁
box(-22, PIT, -.25, 22, -.55, .25, CONC2, mirror=False)                                                  # 線路の間の低い仕切り
for z0 in (-2.5, 2.5):
    for x in range(-21, 22): box(x - .12, PIT, z0 - 1.0, x + .12, PIT + .1, z0 + 1.0, SLEEP, col=False, mirror=False)
    for dz in (-.72, .72): box(-22, PIT + .1, z0 + dz - .04, 22, PIT + .22, z0 + dz + .04, STEEL, col=False, mirror=False)
# ホームのふち：黄色の点字ブロックと白線
box(-22, 0, 5.0, 22, .015, 5.6, TILEY, col=False, mirror=True)
box(-22, 0, 5.75, 22, .012, 5.85, M('white', 'f0f0ea'), col=False, mirror=True)
# 溝から上がる階段（端）：点対称
for k in range(5): box(-19.0 + k * .36, PIT, 2.0, -19.0 + (k + 1) * .36, PIT + .24 * (k + 1), 4.6, CONC)   # 溝の中の階段：x=-19 から上って、ホームの高さへ
box(-17.2, PIT, 2.0, -15.4, 0, 4.6, CONC)                     # 階段の上の台（ホームと同じ高さ）
# ---- 止まった電車（奥の線路の左半分）：大きな盾 ----
def car(x0, x1, z):
    box(x0, PIT + .35, z - 1.45, x1, 2.4, z + 1.45, TRAIN)
    box(x0 - .02, 2.4, z - 1.3, x1 + .02, 2.6, z + 1.3, TRAIN, col=False)
    box(x0, .9, z + 1.45, x1, 1.05, z + 1.5, TRAINL, col=False); box(x0, .9, z - 1.5, x1, 1.05, z - 1.45, TRAINL, col=False)
    for k in range(int((x1 - x0) / 2.2)):
        wx = x0 + 1.1 + k * 2.2
        box(wx - .7, 1.15, z + 1.44, wx + .7, 2.0, z + 1.5, GLASS, col=False); box(wx - .7, 1.15, z - 1.5, wx + .7, 2.0, z - 1.44, GLASS, col=False)
    box(x0 - .05, PIT, z - 1.2, x1 + .05, PIT + .35, z + 1.2, M('dark2', '20242a'), col=True)
car(-15.5, -2.0, -2.5)
# ---- 連絡橋（x = −1.5〜1.5、高さ 3.4）と階段 ----
BY = 3.4
box(-1.6, BY - .25, -12.4, 1.6, BY, 12.4, CONC, mirror=False)
for z in (-12.4, 12.4): pass
rail(-1.6, -10.6, -1.6, 12.4, BY, STEEL, mirror=True)         # 橋のふち（階段の上がり口 z −12.4〜−10.6 はあける）
rail(-1.6, 12.4, 1.6, 12.4, BY, STEEL, mirror=True)
stairs(-8.0, -12.4, -10.7, 13, BY / 13, .5, 1, CONC)          # 手前のホーム：x=-8 → -1.5 へ上る
box(-8.0, 0, -12.45, -1.5, .05, -12.4, CONC2, col=False)
for x in (-6, 6):
    for z in (-11.6, 11.6): pass
# 橋の柱
for z in (-7, -3, 3, 7): box(-.3, PIT if abs(z) < 5 else 0, z - .3, .3, BY - .25, z + .3, CONC2, mirror=False)
# ---- ホームの柱・ベンチ・自販機・ごみ箱 ----
for x in (-18, -12, -6, 6, 12, 18):
    box(x - .4, 0, 9.4, x + .4, 5.5, 10.2, TILEB)
    box(x - .45, 0, 9.35, x + .45, .25, 10.25, CONC2, col=False)
for x in (-15, -9, 9, 15):
    box(x - .9, 0, 12.6, x + .9, .45, 13.1, SEAT); box(x - .9, .45, 13.0, x + .9, .95, 13.15, SEAT, col=False)
box(-21.2, 0, 11.5, -20.3, 1.9, 12.4, M('vend', 'e83a3a')); box(-21.2, 0, 12.5, -20.3, 1.9, 13.4, M('vend2', '3a6ae8'))
box(-21.22, .9, 11.6, -21.18, 1.7, 12.3, LAMP, col=False, lst=objs_neon); box(-20.28, .9, 12.6, -20.22, 1.7, 13.3, LAMP, col=False, lst=objs_neon)
for x in (-3.5, 3.5): box(x - .25, 0, 12.0, x + .25, .9, 12.5, MET)
# ---- 壁・天井・看板・広告・蛍光灯 ----
box(-22, 0, 14.6, 22, 5.5, 15, TILE); box(-22, 1.0, 14.55, 22, 1.25, 14.6, TILEB, col=False)
box(-22, 5.5, -15, 22, 6.2, 15, CONC, col=True, mirror=False)                 # 天井
for x in (-16, -8, 8, 16):
    box(x - 1.6, 1.6, 14.5, x + 1.6, 3.2, 14.6, M('board', '1a1e26'), col=False)   # 広告の枠
    box(x - 1.5, 1.7, 14.48, x + 1.5, 3.1, 14.52, [ADS1, SIGNY, SIGNG, ADS1][abs(x) // 8 % 4], col=False, lst=objs_neon)
box(-4, 3.6, 14.45, 4, 4.6, 14.6, M('board2', 'f4f4f4'), col=False)          # 駅名の看板
text('実戦', .7, -1.6, 4.1, 14.4, math.pi, M('signtxt', '1a2a6a', 0), objs_arena)
text('JISSEN', .4, 1.9, 4.1, 14.4, math.pi, TILEB, objs_arena)
for x in range(-20, 21, 4):
    lights_rect(x - 1.4, 7.3, x + 1.4, 7.6, 5.5, LAMP); lights_rect(x - 1.4, 11.8, x + 1.4, 12.1, 5.5, LAMP)
lights_rect(-21, -.15, 21, .15, 5.5, LAMP, mirror=False)
box(-22, 0, -13.8, -21.2, 5.5, 13.8, TA, mirror=False); box(21.2, 0, -13.8, 22, 5.5, 13.8, TB, mirror=False)   # 出現する所の壁：A は赤、B は青
# 時計と案内板（天井から）
for x in (-10, 10):
    box(x - 1.2, 4.2, 7.9, x + 1.2, 4.8, 8.1, M('board', '1a1e26'), col=False, mirror=False)
    box(x - 1.1, 4.28, 7.88, x + 1.1, 4.72, 7.9, SIGNG, col=False, lst=objs_neon, mirror=False)
    box(x - .03, 4.8, 7.98, x + .03, 5.5, 8.02, STEEL, col=False, mirror=False)
outer_walls(6)
LAMPS = [(x, 5.0, z, 120, (1, .98, .94), .6) for x in range(-18, 19, 9) for z in (-10, 10)] + [(x, 4.0, 0, 90, (1, .96, .9), .5) for x in (-12, 0, 12)]
finish('subway', ((.4, .42, .46, 1), .15), {'dir': [.2, .9, .3], 'color': '#f4f8ff', 'power': .9}, '#202428', LAMPS, BOOST=1.25,
       MAPS_SPAWN=([[-19.5, 0, -9], [-19.5, 0, -12.5], [-17, 0, -7]], [[19.5, 0, 9], [19.5, 0, 12.5], [17, 0, 7]]))
