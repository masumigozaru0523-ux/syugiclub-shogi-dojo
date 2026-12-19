"""ガチデュエル「廃工場」（2対2向けの広いステージ・夕方）
まん中に大きな倉庫（中に入れる。2 階の通路・ベルトコンベア・機械・棚・天井の穴から夕日）。
左右に 2 階建ての事務所（中の階段で 2 階へ。窓から撃てる）、タンク、コンテナの山、開いたコンテナ（中に隠れる）、
線路の上の貨車（中に入れる）、土のう、配管の橋、警備の小屋。地図は点対称、広さは 64×44（ふつうの約 2 倍）。
使い方：python3 du_map_factory.py <出力> [サンプル数]"""
exec(open('/home/claude/du_mapkit.py').read())
random.seed(91)
HALF = [32, 22]
X, Z = HALF
# ---------------- 材質（名前で模様が決まる） ----------------
ASPH = M('asph', '5a5856'); DIRT = M('dirt', '8a7458'); CONC = M('conc', 'b8b2a8'); CONC2 = M('conc2', '8e8a84')
PANEL = M('metalp7', 'c4cacc', rough=.45)                       # 倉庫の上の壁（波板の模様）
BRICK = M('brick', 'a8604a'); METP = M('metalp', '8a8e92', rough=.45); METP2 = M('metalp2', '5a6066', rough=.45)
MET = M('metal', '9aa0a6', rough=.4); RUST = M('rust', '8a4a2a'); DARK = M('dark', '26232a'); TRIM = M('trim', '3a3a40')
WOOD = M('wood', '9a6a3a'); PLANK = M('roof', '6a6a70'); YEL = M('yellow', 'e8b828'); WHITE = M('white', 'e8e4dc')
CR = M('metalp3', 'b8402e', rough=.5); CB = M('metalp4', '2e6aa8', rough=.5); CG = M('metalp5', '3a8a4a', rough=.5); CO = M('metalp6', 'd8822a', rough=.5)
RIBR = M('ribR', '9a3424'); RIBB = M('ribB', '24588a'); RIBG = M('ribG', '2e7038'); RIBO = M('ribO', 'b86a1e')
TANK = M('tank', 'c8c4bc', rough=.4); SAND = M('sand', 'b8a878'); TIRE = M('tire', '1e1e22'); GLASS = M('glass', '2a3440', rough=.1)
CAR = M('car', '5a7a9a', rough=.35); DESK = M('desk', 'b8986a'); LOCK = M('locker', '6a8a9a', rough=.4); SOFA = M('sofa', '7a3a3a')
TA = M('teamA', 'd84a5a'); TB = M('teamB', '3a8ae0')
LAMPW = M('neonW', 'fff2d8', 6); LAMPO = M('neonO', 'ffb060', 6); NR = M('neonR', 'ff4a3a', 5); NY = M('neonY', 'ffd23a', 5); NC = M('neonC', '6ae8ff', 4)
BGH = M('bg_hill', '6a6a7a'); BGF = M('bg_factory', '7a7480'); BGS = M('bg_stack', 'b8b0a8'); BGR = M('bg_accent', 'c84a3a')

# ================= 地面・外の塀 =================
box(-X, -1, -Z, X, 0, Z, ASPH, mirror=False)
outer_walls()
# 土のところ（倉庫のまわりは少し汚れた土）と、白線・黄色の通路
for (x0, z0, x1, z1) in ((-31, -21, -26, -9), (-24, -21, -15, -17), (-30, 9, -27, 14)):
    box(x0, 0, z0, x1, .012, z1, DIRT, col=False)
box(-11.6, 0, -8.6, 11.6, .015, 8.6, CONC2, col=False, mirror=False)                 # 倉庫の床（外にも少し）
for z in (-1.9, 1.9): box(-31, 0, z - .06, -11.6, .02, z + .06, YEL, col=False)       # 出現所 → 倉庫の大扉の黄色い線
for x in range(-30, -12, 3): box(x, 0, -.05, x + 1.6, .02, .05, WHITE, col=False)
# 外の塀（コンクリ・上に金網の柱）
for (x0, z0, x1, z1) in ((-X, Z - .4, X, Z), (-X, -Z, -X + .4, -8.2), (-X, 8.2, -X + .4, Z)):
    box(x0, 0, z0, x1, 2.4, z1, CONC, col=False, mirror=(x1 != X))
    if x1 == X: box(-X, 0, -Z, X, 2.4, -Z + .4, CONC, col=False, mirror=False)
for x in range(-31, 32, 3):
    for z in (Z - .2, -Z + .2): box(x - .04, 2.4, z - .04, x + .04, 3.6, z + .04, DARK, col=False, mirror=False)
for z in (Z - .2, -Z + .2): box(-X, 3.5, z - .02, X, 3.55, z + .02, DARK, col=False, mirror=False)
# 出現する所のチームの壁
box(-X, 0, -8.2, -X + .6, 4.4, 8.2, TA, mirror=False); box(X - .6, 0, -8.2, X, 4.4, 8.2, TB, mirror=False)
box(-X, 4.4, -8.3, -X + .7, 4.65, 8.3, TRIM, col=False)
text('A', 2.6, -X + .65, 2.4, 0, math.pi / 2, WHITE, objs_arena, mirror=False); text('B', 2.6, X - .65, 2.4, 0, -math.pi / 2, WHITE, objs_arena, mirror=False)
# 出現所の前のコンクリのさく（低い：しゃがまないでも半分かくれる）
for (z0, z1) in ((-5.6, -3.4), (3.4, 5.6)):
    box(-27.4, 0, z0, -26.8, .95, z1, CONC); box(-27.5, 0, z0 - .05, -26.7, .18, z1 + .05, CONC2, col=False)

# ================= まん中：大きな倉庫（中に入れる） =================
W0, W1, D0, D1, WH = -11, 11, -8, 8, 7.5
OPS = [('w', 0, 4.2, 0, 3.4), ('w', 5.6, 1.4, 0, 2.4), ('w', -4.5, 2.2, 1.2, 2.3), ('w', 6.8, 1.6, 4.4, 5.6),
       ('e', 0, 4.2, 0, 3.4), ('e', -5.6, 1.4, 0, 2.4), ('e', 4.5, 2.2, 1.2, 2.3), ('e', -6.8, 1.6, 4.4, 5.6),
       ('n', -6.5, 1.6, 0, 2.4), ('n', -1.5, 2.0, 1.2, 2.3), ('n', 6.0, 2.0, 1.2, 2.3), ('n', -9.0, 1.8, 4.4, 5.6), ('n', -5.0, 1.8, 4.4, 5.6), ('n', -1.0, 1.8, 4.4, 5.6), ('n', 5.5, 2.0, 5.0, 6.2),
       ('s', 6.5, 1.6, 0, 2.4), ('s', 1.5, 2.0, 1.2, 2.3), ('s', -6.0, 2.0, 1.2, 2.3), ('s', 9.0, 1.8, 4.4, 5.6), ('s', 5.0, 1.8, 4.4, 5.6), ('s', 1.0, 1.8, 4.4, 5.6), ('s', -5.5, 2.0, 5.0, 6.2)]
room_b(W0, D0, W1, D1, [(0, 1.3, CONC), (1.3, WH, PANEL)], OPS, t=.3, mirror=False, frame=TRIM)
# 波板のすじ（外側）
for x in [W0 + .5 + k * .6 for k in range(int((W1 - W0 - 1) / .6) + 1)]:
    for z in (D1 + .15, D0 - .19):
        if any(sd == ('n' if z > 0 else 's') and abs(x - c) < w / 2 + .1 and lo < 6.5 for (sd, c, w, lo, hi) in OPS if hi > 1.3): continue
        box(x - .05, 1.35, z, x + .05, WH - .1, z + .04, METP2, col=False, mirror=False)
# 屋根（2m の板。いくつか抜けていて、夕日が床に落ちる）と はり
HOLES = {(3, 3), (3, 4), (7, 4), (7, 3), (5, 1), (5, 6), (1, 5), (9, 2)}
for i in range(11):
    for j in range(8):
        if (i, j) in HOLES: continue
        box(W0 + 2 * i, WH, D0 + 2 * j, W0 + 2 * i + 2, WH + .22, D0 + 2 * j + 2, PLANK, mirror=False)
for (i, j) in HOLES:       # 穴のふちのギザギザ（折れた板）
    box(W0 + 2 * i, WH - .05, D0 + 2 * j, W0 + 2 * i + .5, WH + .2, D0 + 2 * j + 2, METP2, col=False, mirror=False)
box(W0 - .3, WH + .22, D0 - .3, W1 + .3, WH + .5, D0 + .05, TRIM, col=False, mirror=False); box(W0 - .3, WH + .22, D1 - .05, W1 + .3, WH + .5, D1 + .3, TRIM, col=False, mirror=False)
for x in range(-9, 10, 3):
    box(x - .12, WH - .7, D0, x + .12, WH, D1, METP2, col=False, mirror=False)                # はり
for z in (-4, 0, 4): box(W0, WH - .35, z - .06, W1, WH - .25, z + .06, METP2, col=False, mirror=False)
# 天井のランプ（光る板）
for x in (-8, -3, 3, 8):
    for z in (-3.5, 3.5):
        box(x - .9, WH - .95, z - .18, x + .9, WH - .85, z + .18, LAMPW, col=False, lst=objs_neon, mirror=False)
        box(x - .95, WH - .85, z - .22, x + .95, WH - .78, z + .22, DARK, col=False, mirror=False)
        box(x - .02, WH - .78, z - .02, x + .02, WH - .7, z + .02, DARK, col=False, mirror=False)
# 2 階の通路（奥の壁ぞい。手前は点対称で自動）・階段・手すり
CW = 3.4
box(W0 + .15, CW - .25, 5.6, 3.0, CW, D1 - .15, METP)
for x in (-10, -6, -2, 2): box(x - .1, 0, 5.62, x + .1, CW - .25, 5.82, METP2)                # 通路の柱
rail(W0 + .15, 5.6, 3.0, 5.6, CW, MET, h=1.0, post=1.8)
rail(3.0, 5.6, 3.0, 5.95, CW, MET, h=1.0)
stairs(8.0, 6.0, 7.6, 12, CW / 12, .42, -1, METP)
# ベルトコンベア（低い盾：0.95）
box(-8.0, .55, 1.6, -.6, .95, 2.6, DARK)
box(-8.0, 0, 1.75, -.6, .55, 2.45, METP2)
for x in [-7.8 + k * .4 for k in range(19)]:
    box(x - .04, .95, 1.62, x + .04, .99, 2.58, MET, col=False)
for x in (-8.0, -.6):
    box(x - .1, 0, 1.5, x + .1, 1.15, 2.7, YEL, col=False)
for x, w in ((-6.2, .5), (-3.0, .6)): box(x - w, .99, 1.75, x + w, 1.45, 2.45, WOOD)             # 運ばれている箱
# プレス機（大きい機械：中央の盾）
box(-5.6, 0, -5.4, -3.4, 2.9, -3.3, METP2); box(-5.8, 2.9, -5.6, -3.2, 3.5, -3.1, CO)
box(-5.0, .9, -3.3, -4.0, 2.0, -3.0, DARK, col=False); box(-5.4, 0, -5.6, -3.6, .25, -3.1, YEL, col=False)
cylv(-4.5, -4.35, .22, 3.5, 4.6, MET, col=False)
# 発電機
box(-2.4, 0, 4.0, .2, 1.8, 5.3, CG); box(-2.2, 1.8, 4.2, -1.0, 2.4, 5.1, DARK)
for x in [-2.2 + k * .25 for k in range(9)]: box(x, .4, 3.96, x + .12, 1.5, 4.0, DARK, col=False)
# 棚（西の壁ぞい：板のすきまから撃てる）
for x in (-10.7, -9.5):
    for z in (-7.6, -6.65, -5.7): box(x - .05, 0, z - .05, x + .05, 3.0, z + .05, CO)
for y in (.15, 1.1, 2.05, 2.95): box(-10.75, y - .06, -7.65, -9.45, y, -5.65, METP2)
for (z, y, h) in ((-7.1, .15, .8), (-6.2, 1.1, .7), (-7.0, 2.05, .7), (-6.2, .15, .6)):
    box(-10.6, y, z - .45, -9.6, y + h, z + .45, WOOD)
# 木箱の山（南の通路の下）
box(-2.6, 0, -7.6, -1.2, 1.4, -6.2, WOOD); box(-2.3, 1.4, -7.3, -1.5, 2.2, -6.5, WOOD); box(-1.0, 0, -7.6, .2, 1.2, -6.4, WOOD)
# ドラム缶
for (x, z, m) in ((-8.6, 4.0, CR), (-8.0, 4.6, CB), (-8.9, 4.8, CR), (-7.4, 4.1, YEL)):
    cylv(x, z, .3, 0, .9, m, cr=.28)
# フォークリフト（大扉の中）
box(-7.0, .25, -2.6, -5.4, 1.2, -1.6, YEL); box(-7.0, 1.2, -2.6, -6.0, 2.2, -1.6, DARK, col=False)
for (x, z) in ((-7.0, -2.6), (-6.0, -2.6), (-7.0, -1.6), (-6.0, -1.6)): box(x - .04, 1.2, z - .04, x + .04, 2.3, z + .04, DARK, col=False)
box(-7.05, 2.25, -2.65, -5.95, 2.32, -1.55, DARK)
box(-5.4, 0, -2.4, -5.25, 2.4, -1.8, DARK, col=False); box(-5.25, .05, -2.5, -4.2, .12, -2.3, DARK, col=False); box(-5.25, .05, -1.9, -4.2, .12, -1.7, DARK, col=False)
for (x, z) in ((-6.8, -2.65), (-5.7, -2.65), (-6.8, -1.55), (-5.7, -1.55)): cylh(z - .1, z + .1, x, .28, .28, TIRE, axis='z', mirror=True)
# 倉庫の壁の大きな番号
text('B-2', 2.2, -11.2, 5.2, -4.5, -math.pi / 2, WHITE, objs_arena, depth=.02)
text('危険', .6, -11.18, 2.6, 2.8, -math.pi / 2, NY, objs_neon, depth=.02)
box(-11.2, 2.15, 2.0, -11.16, 3.05, 3.6, DARK, col=False)

# ================= 左上：2 階建ての事務所（中の階段で 2 階へ） =================
O0, O1, P0, P1, OH, F2 = -26, -17, 11, 19.5, 6.8, 3.4
OOPS = [('s', -21, 1.4, 0, 2.4), ('s', -24.2, 1.6, 1.1, 2.3), ('s', -18.5, 1.4, 1.1, 2.3), ('s', -24.2, 1.6, 4.5, 5.7), ('s', -21, 1.6, 4.5, 5.7), ('s', -18.5, 1.4, 4.5, 5.7),
        ('e', 14.0, 1.4, 0, 2.4), ('e', 16.4, 1.2, 1.1, 2.3), ('e', 12.8, 1.6, 4.5, 5.7), ('e', 15.8, 1.6, 4.5, 5.7),
        ('w', 14.0, 1.6, 1.1, 2.3), ('w', 15.0, 1.6, 4.5, 5.7), ('n', -24.5, 1.6, 4.5, 5.7), ('n', -20.0, 1.4, 4.7, 5.7)]
room_b(O0, P0, O1, P1, [(0, .6, CONC2), (.6, OH, BRICK)], OOPS, t=.25, frame=WHITE)
box(O0 - .15, F2 - .3, P0 - .15, O1 + .15, F2 - .05, P1 + .15, CONC, col=False)                  # 2 階の床の帯（外）
box(O0 + .12, F2 - .3, P0 + .12, O1 - .12, F2, 17.6, CONC)                                       # 2 階の床
box(O0 + .12, F2 - .3, 17.6, -23.0, F2, P1 - .12, CONC)
stairs(-17.6, 17.8, 19.3, 12, F2 / 12, .45, -1, CONC2)
rail(-23.0, 17.6, -17.25, 17.6, F2, MET, h=1.0, post=1.5)
box(O0 - .1, OH, P0 - .1, O1 + .1, OH + .22, P1 + .1, CONC)                                      # 屋根
for (x0, z0, x1, z1) in ((O0 - .1, P0 - .1, O1 + .1, P0 + .1), (O0 - .1, P1 - .1, O1 + .1, P1 + .1), (O0 - .1, P0 - .1, O0 + .1, P1 + .1), (O1 - .1, P0 - .1, O1 + .1, P1 + .1)):
    box(x0, OH + .22, z0, x1, OH + .7, z1, CONC2, col=False)
box(-25, OH + .22, 16, -23.4, OH + 1.3, 17.6, METP, col=False); box(-21.5, OH + .22, 12.5, -20.3, OH + 1.0, 13.7, METP, col=False)   # 屋上のエアコン
text('実戦工業', .9, -21.5, 6.25, P0 - .14, math.pi, WHITE, objs_arena, depth=.03)
box(-24.2, 2.45, P0 - .7, -17.8, 2.6, P0, TRIM, col=False)                                          # 入口のひさし
# 1 階：机・ロッカー・コピー機　2 階：机・ソファ・棚
for (x, z) in ((-24.6, 13.0), (-22.2, 13.0), (-24.6, 15.6)):
    box(x - .8, 0, z - .45, x + .8, .76, z + .45, DESK); box(x - .3, 0, z + .5, x + .3, .5, z + 1.0, DARK, col=False)
for z in (12.0, 12.7, 13.4, 14.1): box(-25.85, 0, z, -25.3, 1.9, z + .65, LOCK)
box(-18.6, 0, 11.4, -17.4, 1.1, 12.4, WHITE)
for (x, z) in ((-24.4, 12.6), (-21.0, 12.6), (-19.2, 15.2)):
    box(x - .8, F2, z - .45, x + .8, F2 + .76, z + .45, DESK)
box(-25.8, F2, 14.6, -25.0, F2 + .85, 16.8, SOFA); box(-25.8, F2 + .4, 14.6, -25.55, F2 + 1.1, 16.8, SOFA, col=False)
box(-22.6, F2, 18.6, -21.4, F2 + 1.9, 19.3, LOCK); box(-20.8, F2, 17.7, -19.0, F2 + .9, 18.4, DESK)
lights_rect(-24.5, 12.6, -18.5, 13.0, F2 - .3, LAMPW); lights_rect(-24.5, 15.6, -20.5, 16.0, F2 - .3, LAMPW)
lights_rect(-24.5, 13.6, -18.5, 14.0, OH - .02, LAMPW); lights_rect(-24.5, 17.0, -23.5, 18.6, OH - .02, LAMPW)

# ================= 左下：タンクと配管の橋 =================
T1, T2 = (-24.5, -13.0, 2.4), (-19.2, -15.0, 1.7)
cylv(T1[0], T1[1], T1[2] + .35, 0, .25, CONC2, seg=28, cr=T1[2] * .85)
cylv(T1[0], T1[1], T1[2], .25, 6.5, TANK, seg=28, cr=T1[2] * .85)
cylv(T1[0], T1[1], T1[2] + .06, 2.0, 2.15, TRIM, col=False, seg=28); cylv(T1[0], T1[1], T1[2] + .06, 4.3, 4.45, TRIM, col=False, seg=28)
cylv(T1[0], T1[1], T1[2] - .15, 6.5, 7.1, TANK, col=False, seg=28, r2=.6)
cylv(T2[0], T2[1], T2[2] + .3, 0, .25, CONC2, seg=24, cr=T2[2] * .85)
cylv(T2[0], T2[1], T2[2], .25, 5.0, TANK, seg=24, cr=T2[2] * .85)
cylv(T2[0], T2[1], T2[2] + .06, 1.6, 1.72, TRIM, col=False, seg=24); cylv(T2[0], T2[1], T2[2] - .1, 5.0, 5.5, TANK, col=False, seg=24, r2=.5)
text('A-1', .9, T1[0], 3.2, T1[1] + T1[2] + .03, 0, RUST, objs_arena, depth=.02)
# 配管の橋（タンク → ポンプ：高さ 5。下をくぐれる）
PZ = -12.0
for x in (-21.8, -17.0, -12.5): box(x - .15, 0, PZ - .15, x + .15, 4.75, PZ + .15, METP2)
box(-22.2, 4.75, PZ - .3, -9.2, 4.85, PZ + .3, METP2, col=False)
cylh(-22.3, -9.4, PZ - .12, 5.06, .2, MET); cylh(-22.3, -9.4, PZ + .2, 5.0, .13, RUST)
box(-10.0, 0, PZ - .6, -8.8, 1.3, PZ + .6, CG); cylv(-9.4, PZ - .12, .2, 1.3, 5.06, MET, col=False); box(-10.05, 1.3, PZ - .65, -8.75, 1.4, PZ + .65, DARK, col=False)
# 開いたコンテナ（中に隠れられる）と、2 段のコンテナ
container(-16.4, -15.0, 'z', CO, open_end=True, rib=RIBO)
container(-21.2, -8.9, 'z', CR, rib=RIBR); container(-21.2, -8.9, 'z', CB, y=2.6, rib=RIBB)
container(-27.6, 6.0, 'x', CG, rib=RIBG)
container(-8.3, 11.0, 'x', CB, rib=RIBB)
# 線路と貨車（中に入れる。横の扉は両方あいている）
for z in (-19.7, -18.3): box(-X, .12, z - .05, 0, .26, z + .05, MET, col=False)
for x in [-31.5 + k * .9 for k in range(35)]: box(x - .14, 0, -20.3, x + .14, .12, -17.7, WOOD, col=False)
box(-X, 0, -20.6, 0, .06, -17.4, M('gravel', '6a6460'), col=False)
C0, C1, Q0, Q1, FY, CH = -13.0, -3.0, -20.5, -17.5, .8, 4.1
box(C0, 0, Q0 + .3, C1, FY, Q1 - .3, DARK)                                                      # 台車（下はふさがっている）
for x in (C0 + 1.3, C1 - 1.3):
    for z in (Q0 + .25, Q1 - .25): cylh(z - .08, z + .08, x - .6, .4, .4, TIRE, axis='z'); cylh(z - .08, z + .08, x + .6, .4, .4, TIRE, axis='z')
box(C0, FY, Q0, C1, FY + .15, Q1, RUST)
room_b(C0, Q0, C1, Q1, [(FY + .15, CH, RUST)], [('n', -8.0, 2.2, FY + .15, 3.4), ('s', -8.0, 2.2, FY + .15, 3.4)], t=.12, frame=DARK)
box(C0 - .1, CH, Q0 - .1, C1 + .1, CH + .2, Q1 + .1, RUST)
for x in [C0 + .5 + k * .6 for k in range(17)]:
    for z in (Q0 - .1, Q1 + .06):
        if abs(x + 8.0) < 1.3: continue
        box(x - .04, FY + .3, z, x + .04, CH - .2, z + .04, RIBR, col=False)
box(-9.3, 0, Q1, -6.7, .47, Q1 + .8, WOOD)                                                       # 乗るための木の台
box(-9.0, FY + .15, -20.2, -7.0, FY + .85, -19.4, WOOD)                                          # 中の木箱
text('JISSEN', .6, -5.3, 2.6, Q1 + .1, 0, WHITE, objs_arena, depth=.01)

# ================= その他の盾・小物 =================
# 土のう（倉庫の大扉の前）
for k, z in enumerate([-2.4 + i * .6 for i in range(9)]):
    for y in (0, .35, .7): lump(-14.1 + (.1 if k % 2 else 0), y + .17, z, .32, SAND, 1.2, .55, .85, seed=k * 3 + int(y * 10), sub=2, rough=.08)
COL.append([-14.5, 0, -2.75, -13.6, 1.05, 2.75, 1]); COL.append([13.6, 0, -2.75, 14.5, 1.05, 2.75, 1])
# 壊れた車
box(-7.6, .35, -13.2, -3.8, 1.2, -11.4, CAR); box(-6.8, 1.2, -13.1, -4.6, 1.95, -11.5, CAR)
box(-6.75, 1.25, -13.12, -4.65, 1.9, -11.48, GLASS, col=False)
for (x, z) in ((-7.0, -13.2), (-4.4, -13.2), (-7.0, -11.4), (-4.4, -11.4)): cylh(z - .12, z + .12, x, .35, .35, TIRE, axis='z')
# ゴミの箱・パレット・ドラム缶
box(-13.4, 0, 9.4, -11.6, 1.4, 11.2, CG); box(-13.5, 1.4, 9.3, -11.5, 1.5, 11.3, DARK, col=False)
for (x, z, n) in ((-15.0, 3.6, 3), (-28.6, -6.6, 2), (-12.0, -14.6, 4), (-2.0, 15.5, 2)):
    for k in range(n): box(x - .6, k * .16, z - .5, x + .6, k * .16 + .14, z + .5, WOOD)
for (x, z, m) in ((-16.2, 6.4, CR), (-15.6, 6.9, CB), (-29.0, 10.5, YEL), (-28.4, 11.1, CR), (-1.0, -12.0, CB), (-25.6, -9.5, RUST)):
    cylv(x, z, .3, 0, .9, m, cr=.28)
# 警備の小屋（入口の門）
room_b(-30.4, 15.6, -27.6, 18.4, [(0, 2.7, WHITE)], [('s', -29.0, 1.0, 0, 2.2), ('e', 17.0, 1.4, 1.0, 2.0), ('n', -29.0, 1.4, 1.0, 2.0)], t=.15, frame=TRIM)
box(-30.6, 2.7, 15.4, -27.4, 2.9, 18.6, TRIM)
# 照明の柱（夕方なので点いている）
for (x, z) in ((-17.5, -6.0), (-28.5, 2.8), (-14.5, 12.0), (-3.0, -16.0)):
    box(x - .1, 0, z - .1, x + .1, 6.0, z + .1, DARK, col=False); box(x - .1, 6.0, z - .1, x + .9, 6.12, z + .1, DARK, col=False)
    box(x + .3, 5.85, z - .2, x + .9, 6.0, z + .2, LAMPO, col=False, lst=objs_neon)
    COL.append([x - .12, 0, z - .12, x + .12, 6, z + .12, 1]); COL.append([-x - .12, 0, -z - .12, -x + .12, 6, -z + .12, 1])

# ================= 遠くの景色（bg） =================
for (x, z, r, h) in ((-52, 34, 2.2, 34), (-44, 38, 1.8, 28), (58, -30, 2.4, 36)):
    cylv(x, z, r, 0, h, BGS, col=False, lst=objs_bg, mirror=True, seg=14, r2=r * .8)
    for k in range(2): cylv(x, z, r * .86, h - 5 - k * 3, h - 4 - k * 3, BGR, col=False, lst=objs_bg, mirror=True, seg=14)
for (x0, z0, x1, z1, h) in ((-60, 30, -40, 44, 14), (-30, 34, -8, 48, 10), (10, 36, 34, 50, 16), (-75, -10, -55, 12, 12)):
    box(x0, 0, z0, x1, h, z1, BGF, col=False, lst=objs_bg, mirror=True)
box(-260, -.8, -260, 260, -.03, 260, M('bg_ground', '8a7c6a'), col=False, lst=objs_bg, mirror=False)
for k in range(16):
    a = k / 16 * math.tau; r = 120
    lump(math.cos(a) * r, -4, math.sin(a) * r, 26 + 8 * math.sin(k * 1.7), BGH, 1.4, .55, 1, lst=objs_bg, mirror=False, seed=k, sub=2, rough=.25)

# ================= 仕上げ（焼き込み） =================
LAMPS = []
for x in (-8, -3, 3, 8):
    for z in (-3.5, 3.5): LAMPS.append((x, WH - 1.1, z, 900, (1, .93, .8), .5))
for (x, z) in ((-21.5, 12.8), (-21.5, 15.8)): LAMPS += [(x, F2 - .5, z, 180, (1, .95, .85), .4), (-x, F2 - .5, -z, 180, (1, .95, .85), .4)]
for (x, z) in ((-21.5, 13.8), (-24.0, 17.8)): LAMPS += [(x, OH - .5, z, 180, (1, .95, .85), .4), (-x, OH - .5, -z, 180, (1, .95, .85), .4)]
for (x, z) in ((-17.5, -6.0), (-28.5, 2.8), (-14.5, 12.0), (-3.0, -16.0)):
    LAMPS += [(x + .6, 5.6, z, 260, (1, .72, .4), .3), (-x - .6, 5.6, -z, 260, (1, .72, .4), .3)]
LAMPS += [(-8.0, 3.0, -19.0, 60, (1, .85, .6), .3), (8.0, 3.0, 19.0, 60, (1, .85, .6), .3), (-29.0, 2.3, 17.0, 50, (1, .9, .8), .2), (29.0, 2.3, -17.0, 50, (1, .9, .8), .2)]
finish('factory', ((1.0, .72, .5, 1), .9), {'dir': [-.62, .42, .38], 'color': '#ffcf9a', 'power': 3.4, 'bake': 1.9}, '#f0b080', LAMPS, BOOST=1.0, RES=2048,
       MAPS_SPAWN=([[-29.5, 0, -1.8], [-29.5, 0, 1.8], [-29.5, 0, -6.5]], [[29.5, 0, 1.8], [29.5, 0, -1.8], [29.5, 0, 6.5]]))
