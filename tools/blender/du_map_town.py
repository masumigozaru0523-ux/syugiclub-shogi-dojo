"""ガチデュエル「住宅街」（2対2向けの広いステージ・晴れた朝）
まん中は公園（すべり台・ブランコ・ジャングルジム・砂場・トイレ・大きな木・生け垣）。まわりを道路がかこむ。
左右に 2 階建ての家（中の階段で 2 階・ベランダ）、平屋とカーポート、2 階建てのアパート（外の階段と廊下）、
コンビニ（中に棚・駐車場）、平屋の家、土管のある空き地、ブロック塀・電柱・止まった車・自販機。
家にはドアから入れて、窓から撃てる。地図は点対称、広さは 64×44。
使い方：python3 du_map_town.py <出力> [サンプル数]"""
exec(open('/home/claude/du_mapkit.py').read())
random.seed(57)
HALF = [32, 22]
X, Z = HALF
# ---------------- 材質 ----------------
ASPH = M('asph', '5e5e62'); GRASS = M('grass', '6aa84a'); GRASS2 = M('grass2', '7ab85a'); DIRT = M('dirt', 'a8906a'); SIDEW = M('tiles', 'c8c2b8', rough=.5)
PAVE = M('stone', 'b8b0a4'); BLOCKW = M('conc', 'b4b0a8'); CONC = M('conc2', 'd8d4cc')
WALLC = M('wall', 'efe6d4'); WALLB = M('wall2', 'd8e2ea'); WALLY = M('wall3', 'f2dca8'); WALLG = M('wall4', 'd8d8cc')
ROOFB = M('roof', '3e4a62'); ROOFR = M('roof2', '8a3a2e'); ROOFG = M('roof3', '4a5a4a')
WOOD = M('wood', 'a87a4a'); FLOORW = M('plank', 'b08a5a'); TATAMI = M('tatami', 'c8c08a'); DARK = M('dark', '26232a'); TRIM = M('trim', '5a544c'); WHITE = M('white', 'f2f0ea')
MET = M('metal', 'a8aeb4', rough=.4); RED = M('red', 'd8402e'); YEL = M('yellow', 'e8c228'); BLUE = M('blue', '3a6ac8'); GRN = M('green', '3a9a5a')
LEAF = M('leaf', '3a8a3a'); LEAF2 = M('leaf2', '4a9a3a'); TRUNK = M('trunk', '6a4a2e'); HEDGE = M('hedge', '3a7a34')
GLASS = M('glass', '2a3440', rough=.1); SOFA = M('sofa', '7a8ac8'); BED = M('bed', 'e8e0d0'); SHELF = M('shelf', 'e8e8e8'); FRIDGE = M('fridge', 'c8dce8')
CAR1 = M('car1', 'd8d8dc', rough=.3); CAR2 = M('car2', 'b83a3a', rough=.3); CAR3 = M('car3', '3a5a8a', rough=.3); TIRE = M('tire', '1e1e22'); PIPE = M('conc3', 'a8a49c')
TA = M('teamA', 'd84a5a'); TB = M('teamB', '3a8ae0')
LAMPW = M('neonW', 'fff6e8', 5); NG = M('neonG', '4ae88a', 4); NBL = M('neonB', '4aa8ff', 4); NO = M('neonO', 'ff9a3a', 4)
BGH = M('bg_hill', '7a9a8a'); BGHS = M('bg_house', 'd8d0c4'); BGR = M('bg_roof', '6a6e7e'); BGT = M('bg_tower', 'e8e4dc'); BGA = M('bg_accent', 'd84a3a')

def obox(cx, cy, cz, sx, sy, sz, ang, m, mirror=True, axis='x', lst=None):
    """傾いた箱（見た目だけ）。axis='x' なら x 軸のまわりに ang ラジアン（+ なら +z 側が下がる）"""
    for s in ((1, -1) if mirror else (1,)):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        vs = []
        for v in bm.verts:
            x, y, z = v.co.x * sx, v.co.y * sy, v.co.z * sz
            if axis == 'x': y, z = y * math.cos(ang) - z * math.sin(ang), y * math.sin(ang) + z * math.cos(ang)
            else: y, x = y * math.cos(ang) - x * math.sin(ang), y * math.sin(ang) + x * math.cos(ang)
            gx, gy, gz = cx + x, cy + y, cz + z
            if s < 0: gx, gz = -gx, -gz
            v.co = Vector(B(gx, gy, gz))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('obox'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('obox', me); bpy.context.collection.objects.link(o)
        me.materials.append(m); (lst if lst is not None else objs_arena).append(o)
def stairs_z(x0, x1, z0, n, rise, run, dirz, m):
    for k in range(n):
        za = z0 + dirz * k * run; zb = za + dirz * run
        box(x0, 0, min(za, zb), x1, rise * (k + 1), max(za, zb), m)
def car(x, z, along, m):
    """止まっている車（盾：高さ 1.5）。along は長い向き"""
    L, W = 4.2, 1.8
    x0, x1, z0, z1 = (x - W / 2, x + W / 2, z - L / 2, z + L / 2) if along == 'z' else (x - L / 2, x + L / 2, z - W / 2, z + W / 2)
    box(x0, .3, z0, x1, .95, z1, m)
    if along == 'z':
        box(x0 + .1, .95, z - .9, x1 - .1, 1.5, z + .9, m); box(x0 + .08, 1.0, z - .85, x1 - .08, 1.45, z + .85, GLASS, col=False)
        for zz in (z0 + .75, z1 - .75):
            for xx in (x0 + .08, x1 - .08): cylh(xx - .12, xx + .12, zz, .33, .33, TIRE, axis='x')
        box(x0 + .2, .55, z1 - .02, x0 + .5, .7, z1 + .02, YEL, col=False, lst=objs_neon); box(x1 - .5, .55, z1 - .02, x1 - .2, .7, z1 + .02, YEL, col=False, lst=objs_neon)
    else:
        box(x - .9, .95, z0 + .1, x + .9, 1.5, z1 - .1, m); box(x - .85, 1.0, z0 + .08, x + .85, 1.45, z1 - .08, GLASS, col=False)
        for xx in (x0 + .75, x1 - .75):
            for zz in (z0 + .08, z1 - .08): cylh(zz - .12, zz + .12, xx, .33, .33, TIRE, axis='z')
    COL.append([round(x0, 3), 0, round(z0, 3), round(x1, 3), .3, round(z1, 3), 1]); COL.append([round(-x1, 3), 0, round(-z1, 3), round(-x0, 3), .3, round(-z0, 3), 1])
def tree(x, z, s=1.0, mirror=True, seed=0):
    cylv(x, z, .22 * s, 0, 2.4 * s, TRUNK, mirror=mirror, seg=10, cr=.2 * s)
    for k, (dx, dy, dz, r) in enumerate(((0, 3.1, 0, 1.25), (.6, 2.7, .3, .9), (-.5, 2.8, -.4, .95), (.1, 3.7, -.2, .85))):
        lump(x + dx * s, dy * s, z + dz * s, r * s, LEAF if k % 2 else LEAF2, 1, .85, 1, mirror=mirror, seed=seed * 7 + k, sub=2, rough=.22)
def hedge(x0, z0, x1, z1, h=1.1):
    box(x0, 0, z0, x1, h - .15, z1, HEDGE)
    L = max(x1 - x0, z1 - z0); n = max(1, int(L / .8))
    for k in range(n):
        t = (k + .5) / n; cx, cz = x0 + (x1 - x0) * t if x1 - x0 > z1 - z0 else (x0 + x1) / 2, z0 + (z1 - z0) * t if z1 - z0 >= x1 - x0 else (z0 + z1) / 2
        lump(cx, h - .3, cz, .5, HEDGE if k % 2 else LEAF, 1, .7, 1, seed=int(abs(cx * 7 + cz * 3)) + k, sub=1, rough=.2)
def bwall(x0, z0, x1, z1, h=1.35):
    """ブロック塀（上にかさ石）"""
    box(x0, 0, z0, x1, h, z1, BLOCKW); box(x0 - .03, h, z0 - .03, x1 + .03, h + .08, z1 + .03, CONC, col=False)
def pole(x, z):
    cylv(x, z, .16, 0, 8.0, PIPE, seg=10, cr=.15)
    box(x - .8, 7.2, z - .05, x + .8, 7.3, z + .05, DARK, col=False); box(x - .12, 6.0, z - .14, x + .12, 6.5, z + .14, PIPE, col=False)
def houseroom(x0, z0, x1, z1, h, ops, wm, frame=TRIM, mirror=True):
    room_b(x0, z0, x1, z1, [(0, .45, CONC), (.45, h, wm)], ops, t=.2, mirror=mirror, frame=frame)
    box(x0 + .1, 0, z0 + .1, x1 - .1, .02, z1 - .1, FLOORW, col=False, mirror=mirror)

# ================= 地面（道路はアスファルトのまま） =================
box(-X, -1, -Z, X, 0, Z, ASPH, mirror=False)
outer_walls()
# 区画（芝・土・歩道）。道路：x −12〜−8（南北）、z 8〜12（公園の北と南の東西）、出現所からの路地 z −2.6〜2.6
for (x0, z0, x1, z1, m) in ((-X, 2.6, -13, 9.6, GRASS), (-X, -9.6, -13, -2.6, GRASS), (-X, 12.6, -13, Z, PAVE), (-X, -Z, -13, -9.6, PAVE),
                            (-7.4, 12.6, 0, Z, GRASS2), (-7.4, -Z, 0, -12.6, DIRT)):
    box(x0, 0, z0, x1, .015, z1, m, col=False)
for (x0, z0, x1, z1) in ((-13, -Z, -12, Z), (-8, 12, -7.4, Z), (-8, -Z, -7.4, -12), (-7.4, 12, 0, 12.6), (-7.4, -12.6, 0, -12), (-8, -8, -7.6, 8), (-7.6, 7.6, 0, 8), (-7.6, -8, 0, -7.6)):
    box(x0, 0, z0, x1, .1, z1, SIDEW, col=False)                                   # 歩道（低いので当たりなし）
for z in range(-20, 21, 4): box(-10.08, 0, z - .9, -9.92, .012, z + .9, WHITE, col=False)        # センターライン
for x in (-6, -2): box(x - .9, 0, 9.92, x + .9, .012, 10.08, WHITE, col=False); box(x - .9, 0, -10.08, x + .9, .012, -9.92, WHITE, col=False)
for k in range(6): box(-11.8 + k * .66, 0, 12.2, -11.5 + k * .66, .012, 13.6, WHITE, col=False)  # 横断歩道
box(-12, 0, 11.6, -8, .012, 11.85, WHITE, col=False)                                           # 止まれの線
# 外の塀（家の裏）
box(-X, 0, Z - .3, X, 1.8, Z, BLOCKW, col=False, mirror=False); box(-X, 0, -Z, X, 1.8, -Z + .3, BLOCKW, col=False, mirror=False)
box(-X, 0, -Z, -X + .3, 1.8, -3.0, BLOCKW, col=False); box(-X, 0, 3.0, -X + .3, 1.8, Z, BLOCKW, col=False)
# 出現所の壁（チームの色）
box(-X, 0, -3.0, -X + .5, 3.6, 3.0, TA, mirror=False); box(X - .5, 0, -3.0, X, 3.6, 3.0, TB, mirror=False)
box(-X, 3.6, -3.1, -X + .6, 3.8, 3.1, TRIM, col=False)
text('A', 2.0, -X + .55, 1.9, 0, math.pi / 2, WHITE, objs_arena, mirror=False); text('B', 2.0, X - .55, 1.9, 0, -math.pi / 2, WHITE, objs_arena, mirror=False)

# ================= 家 1：2 階建て（中の階段・ベランダ） x −24〜−16, z 3〜9 =================
H1 = (-24, 3, -16, 9); F2, HT = 3.0, 6.0
O1 = [('s', -19, 1.2, 0, 2.3), ('s', -22.2, 1.8, 1.0, 2.2), ('s', -22.2, 1.8, 4.0, 5.2), ('s', -18.5, 1.4, 4.0, 5.2),
      ('e', 5.0, 1.6, 1.0, 2.2), ('e', 6.0, 1.1, F2, 5.3), ('e', 4.2, .9, 4.0, 5.2),
      ('w', 6.0, 1.4, 1.0, 2.2), ('w', 5.5, 1.4, 4.0, 5.2), ('n', -22.5, 1.1, 0, 2.2), ('n', -19.0, 1.4, 4.0, 5.2)]
houseroom(*H1, HT, O1, WALLC)
box(-23.88, F2 - .25, 3.12, -16.12, F2, 7.3, FLOORW); box(-23.88, F2 - .25, 7.3, -21.4, F2, 8.88, FLOORW)
box(-24.1, F2 - .25, 2.9, -15.9, F2 - .05, 3.0, TRIM, col=False); box(-24.1, F2 - .25, 9.0, -15.9, F2 - .05, 9.1, TRIM, col=False)
stairs(-16.6, 7.45, 8.8, 10, F2 / 10, .48, -1, WOOD)
rail(-21.4, 7.3, -16.2, 7.3, F2, WOOD, h=.95, post=1.3)
box(-24.2, HT, 2.8, -15.8, HT + .12, 9.2, TRIM)                                                           # 天井（屋根の下）
prism(-24, -16, 3, 9, HT + .12, HT + 1.9, ROOFB, axis='x', over=.45)
box(-21.8, HT + .6, 5.4, -21.0, HT + 2.2, 6.2, BLOCKW, col=False)                                          # えんとつ
box(-19.7, 2.35, 2.4, -18.3, 2.45, 3.0, TRIM, col=False)                                                    # 玄関のひさし
# 1 階：間仕切り（戸口あり）・ソファ・テーブル・台所・テレビ
box(-20.1, 0, 3.12, -19.9, F2 - .25, 4.3, WALLC); box(-20.1, 0, 5.6, -19.9, F2 - .25, 7.3, WALLC)
box(-23.8, 0, 3.3, -23.2, .9, 6.6, WOOD); box(-23.85, .9, 3.3, -23.15, .95, 6.6, SHELF, col=False)         # 台所
box(-22.6, 0, 4.6, -21.2, .72, 5.8, WOOD)                                                                    # 食卓
box(-19.6, 0, 6.2, -17.0, .75, 7.1, SOFA); box(-19.6, .75, 6.8, -17.0, 1.1, 7.1, SOFA, col=False)
box(-18.4, 0, 3.3, -16.9, .5, 3.7, WOOD); box(-18.2, .5, 3.4, -17.1, 1.2, 3.5, DARK, col=False)            # テレビ
# 2 階：ベッド・机・たんす
box(-23.7, F2, 3.3, -21.8, F2 + .55, 5.4, BED); box(-17.4, F2, 3.3, -16.3, F2 + .75, 4.9, WOOD); box(-23.7, F2, 6.2, -22.9, F2 + 1.9, 7.2, WOOD)
lights_rect(-22.6, 4.8, -21.4, 5.4, F2 - .25, LAMPW); lights_rect(-18.6, 4.8, -17.4, 5.4, F2 - .25, LAMPW); lights_rect(-21.0, 4.8, -19.0, 5.4, HT, LAMPW)
# ベランダ（2 階の東：道路を見下ろす）
box(-16, F2 - .2, 4.6, -14.6, F2, 7.6, CONC)
for (z0, z1) in ((4.6, 4.7), (7.5, 7.6)): box(-16, F2, z0, -14.6, F2 + 1.0, z1, WHITE)
box(-14.7, F2, 4.6, -14.6, F2 + 1.0, 7.6, WHITE)
for z in (4.7, 7.5): box(-14.75, 0, z - .08, -14.6, F2 - .2, z + .08, WHITE)
# 庭とブロック塀（門あり）
bwall(-25, 9.5, -13.3, 9.7); bwall(-25, 2.5, -20.1, 2.7); bwall(-17.9, 2.5, -13.3, 2.7); bwall(-25, 2.5, -24.8, 9.7)
bwall(-13.5, 2.5, -13.3, 4.0); bwall(-13.5, 5.6, -13.3, 9.7)
tree(-14.4, 8.6, .8, seed=1); box(-15.4, 0, 2.9, -14.0, .9, 3.4, M('ac', 'dcdcd4'))                          # 室外機
box(-24.6, 0, 8.4, -23.0, 1.2, 9.3, WOOD)                                                                   # 物置

# ================= 家 2：平屋とカーポート x −24〜−17, z −9〜−3.5 =================
O2 = [('n', -20.5, 1.2, 0, 2.3), ('n', -22.8, 1.6, 1.0, 2.1), ('e', -6.2, 1.6, 1.0, 2.1), ('w', -6.0, 1.4, 1.0, 2.1), ('s', -21.0, 1.6, 1.0, 2.1), ('s', -18.4, 1.0, 0, 2.2)]
houseroom(-24, -9, -17, -3.5, 2.9, O2, WALLY)
box(-24.2, 2.9, -9.2, -16.8, 3.0, -3.3, TRIM)
prism(-24, -17, -9, -3.5, 3.0, 4.6, ROOFR, axis='z', over=.4)
box(-21.6, 0, -9, -21.4, 2.6, -6.6, WALLY); box(-21.6, 0, -5.4, -21.4, 2.6, -3.5, WALLY)                     # 間仕切り
box(-23.8, 0, -8.8, -22.0, .5, -6.8, TATAMI); box(-23.4, .5, -8.4, -22.4, .85, -7.6, WOOD)                  # こたつ
box(-20.8, 0, -8.8, -19.2, .9, -8.2, WOOD); box(-18.6, 0, -6.4, -17.3, 1.8, -5.6, FRIDGE)
lights_rect(-23.2, -6.6, -22.4, -5.8, 2.9, LAMPW); lights_rect(-19.8, -6.6, -19.0, -5.8, 2.9, LAMPW)
# カーポート（屋根の下に車）
for (x, z) in ((-16.5, -8.7), (-13.6, -8.7), (-16.5, -4.1), (-13.6, -4.1)): box(x - .06, 0, z - .06, x + .06, 2.5, z + .06, MET)
box(-16.7, 2.5, -9.0, -13.4, 2.6, -3.8, M('carport', 'c8d8e0', rough=.2), col=False)
car(-15.05, -6.4, 'z', CAR1)
bwall(-25, -10.4, -13.3, -10.2); bwall(-25, -10.4, -24.8, -2.5); bwall(-25, -2.7, -21.3, -2.5); bwall(-19.7, -2.7, -13.3, -2.5)
bwall(-13.5, -10.4, -13.3, -9.0); bwall(-13.5, -3.6, -13.3, -2.5)
box(-24.4, 0, -3.3, -23.2, .8, -2.8, M('ac', 'dcdcd4'))

# ================= 出現所のまわり（x −32〜−25） =================
box(-31.6, 0, 6.8, -29.6, 2.1, 8.6, M('shed', '8a9aa8', rough=.4)); box(-31.7, 2.1, 6.7, -29.5, 2.2, 8.7, DARK, col=False)   # 物置
hedge(-28.2, 4.2, -27.6, 7.8)
box(-26.6, 0, 4.0, -25.8, 1.0, 4.6, GRN); box(-26.6, 0, 4.8, -25.8, 1.0, 5.4, BLUE)                          # ゴミ箱
# バス停
box(-30.2, 0, -8.6, -26.4, .12, -6.8, CONC, col=False)
for x in (-30.0, -26.6): box(x - .05, 0, -8.5, x + .05, 2.4, -8.4, MET)
box(-30.2, 2.4, -8.7, -26.4, 2.5, -7.4, M('carport', 'c8d8e0', rough=.2), col=False); box(-30.1, 0, -8.6, -26.5, 2.4, -8.5, GLASS, col=False)
box(-29.6, 0, -8.3, -27.0, .45, -7.9, WOOD); box(-25.8, 0, -7.2, -25.6, 2.6, -7.0, MET); box(-26.1, 2.1, -7.15, -25.3, 2.6, -7.05, BLUE, col=False)
tree(-30.5, -4.2, .9, seed=2)

# ================= アパート（2 階建て・外の廊下と階段） x −30〜−17.6, z 15.5〜20.6 =================
A0, A1, B0, B1, AF2, AH = -30, -17.6, 15.5, 20.6, 3.2, 6.4
OA = [('s', -27.6, 1.0, 0, 2.2), ('s', -25.4, 1.6, 1.0, 2.2), ('s', -21.4, 1.0, 0, 2.2), ('s', -19.2, 1.6, 1.0, 2.2),
      ('s', -27.6, 1.0, AF2, AF2 + 2.2), ('s', -25.4, 1.6, AF2 + 1.0, AF2 + 2.2), ('s', -21.4, 1.0, AF2, AF2 + 2.2), ('s', -19.2, 1.6, AF2 + 1.0, AF2 + 2.2),
      ('n', -27.0, 1.6, 1.0, 2.2), ('n', -20.6, 1.6, 1.0, 2.2), ('n', -27.0, 1.6, AF2 + 1.0, AF2 + 2.2), ('n', -20.6, 1.6, AF2 + 1.0, AF2 + 2.2),
      ('w', 18.0, 1.4, 1.0, 2.2), ('e', 18.0, 1.4, AF2 + 1.0, AF2 + 2.2)]
room_b(A0, B0, A1, B1, [(0, .5, CONC), (.5, AH, WALLB)], OA, t=.22, frame=WHITE)
box(A0 + .11, AF2 - .25, B0 + .11, A1 - .11, AF2, B1 - .11, CONC)                                          # 2 階の床
box(-23.9, 0, B0 + .11, -23.7, AF2 - .25, B1 - .11, WALLB); box(-23.9, AF2, B0 + .11, -23.7, AH, B1 - .11, WALLB)   # 部屋の間の壁
box(A0 - .1, AH, B0 - .1, A1 + .1, AH + .25, B1 + .1, CONC); box(A0 - .1, AH + .25, B0 - .1, A1 + .1, AH + .5, B0 + .1, TRIM, col=False)
for (x, z0) in ((-29.6, 16), (-23.4, 16)):                                                                  # 中：畳・ちゃぶ台・冷蔵庫・ベッド
    box(x, 0, z0 - .3, x + 5.6, .03, B1 - .2, TATAMI, col=False); box(x + 2.0, 0, 17.6, x + 3.0, .4, 18.6, WOOD); box(x + 4.8, 0, 19.6, x + 5.5, 1.7, 20.3, FRIDGE)
    box(x, AF2, z0 + 2.2, x + 2.0, AF2 + .5, B1 - .2, BED); box(x + 4.6, AF2, 16.0, x + 5.5, AF2 + 1.8, 16.8, WOOD)
    lights_rect(x + 2.4, 17.6, x + 3.2, 18.4, AF2 - .25, LAMPW); lights_rect(x + 2.4, 17.6, x + 3.2, 18.4, AH, LAMPW)
# 外の廊下（2 階）・手すり・柱・階段（東のはし）
box(A0 - .1, AF2 - .25, 14.0, -16.6, AF2, B0, CONC)
box(A0 - .1, AF2 - .25, 13.9, -16.6, AF2 - .05, 14.0, TRIM, col=False)
rail(A0 - .1, 14.0, -18.0, 14.0, AF2, MET, h=1.0, post=1.5); rail(A0 - .1, 14.0, A0 - .1, B0, AF2, MET, h=1.0)
for x in (-29.8, -24.0, -18.2): box(x - .1, 0, 14.0, x + .1, AF2 - .25, 14.2, CONC)
stairs_z(-17.9, -16.7, 14.0 - 11 * .34, 11, AF2 / 11, .34, 1, MET)
text('ハイツ実戦', .5, -24, AH - .55, B0 - .13, math.pi, TRIM, objs_arena, depth=.02)
# 前の自転車置き場・自販機
for k in range(4):
    x = -28.5 + k * .9
    cylh(12.2, 12.8, x, .35, .33, TIRE, axis='z'); cylh(13.2, 13.8, x, .35, .33, TIRE, axis='z'); box(x - .03, .35, 12.4, x + .03, .95, 13.6, BLUE if k % 2 else RED, col=False)
COL.append([-29.0, 0, 12.05, -25.2, 1.0, 13.9, 1]); COL.append([25.2, 0, -13.9, 29.0, 1.0, -12.05, 1])
box(-15.6, 0, 13.0, -14.8, 1.9, 13.8, RED); box(-14.8, 0, 13.0, -14.0, 1.9, 13.8, BLUE)
box(-15.55, 1.0, 12.98, -14.85, 1.7, 13.0, NO, col=False, lst=objs_neon); box(-14.75, 1.0, 12.98, -14.05, 1.7, 13.0, NBL, col=False, lst=objs_neon)
bwall(-X + .3, 11.8, -18.4, 12.0); tree(-31.0, 13.0, .8, seed=4)

# ================= コンビニ x −28〜−19, z −20.8〜−14.2（中に棚） =================
S0, S1, T0, T1, SH = -28, -19, -20.8, -14.2, 3.4
OS = [('n', -23.4, 2.0, 0, 2.5), ('n', -26.3, 2.6, .5, 2.5), ('n', -20.6, 2.2, .5, 2.5), ('e', -18.8, 1.8, .5, 2.5), ('w', -19.5, 1.0, 0, 2.2)]
room_b(S0, T0, S1, T1, [(0, .5, CONC), (.5, SH, WHITE)], OS, t=.22, frame=MET)
box(S0 + .1, 0, T0 + .1, S1 - .1, .02, T1 - .1, M('tiles2', 'eeeae4', rough=.3), col=False)
box(S0 - .1, SH, T0 - .1, S1 + .1, SH + .2, T1 + .1, CONC)
box(S0 - .12, SH - .9, T1 - .02, S1 + .12, SH - .3, T1 + .12, GRN, col=False); box(S0 - .12, SH - .3, T1 - .02, S1 + .12, SH - .15, T1 + .12, NO, col=False, lst=objs_neon)
text('JISSEN MART', .42, -23.5, SH - .6, T1 + .14, 0, WHITE, objs_arena, depth=.02)
box(S0 - .12, SH - .9, T0 - .12, S0 + .02, SH - .3, T1 + .12, GRN, col=False)
for z in (-15.9, -17.3, -18.7):                                                                             # 棚（1.5：かくれられる）
    box(-26.8, 0, z - .3, -23.2, 1.5, z + .3, SHELF)
    for k in range(5): box(-26.7 + k * .7, .5, z - .32, -26.2 + k * .7, 1.4, z + .32, (RED, YEL, BLUE, GRN)[k % 4], col=False)
box(-27.7, 0, -20.6, -21.2, 2.0, -20.0, FRIDGE); box(-27.6, .2, -20.02, -21.3, 1.9, -19.98, GLASS, col=False)
box(-21.9, 0, -17.6, -19.6, 1.0, -16.9, WOOD); box(-21.4, 1.0, -17.4, -20.8, 1.35, -17.1, DARK, col=False)   # レジ
box(-19.4, 0, -20.4, -19.2, 1.6, -18.8, SHELF)
for x in (-26.0, -24.0, -22.0, -20.4): lights_rect(x - .7, -18.8, x + .7, -15.6, SH, LAMPW)
box(-18.9, 0, -16.2, -18.1, 1.9, -15.3, RED); box(-18.9, 0, -15.2, -18.1, 1.9, -14.3, WHITE)                  # 自販機
box(-18.92, 1.0, -16.1, -18.88, 1.7, -15.4, NO, col=False, lst=objs_neon)
box(-18.7, 0, -13.9, -17.9, .9, -13.2, GRN); box(-17.8, 0, -13.9, -17.0, .9, -13.2, BLUE)                     # ゴミ箱
# 看板の柱・駐車場の白線・車止め・車
cylv(-16.2, -11.0, .14, 0, 5.2, MET, seg=10, cr=.13)
box(-16.9, 5.2, -11.15, -15.5, 6.4, -10.85, WHITE); box(-16.85, 5.25, -11.17, -15.55, 6.35, -11.13, NG, col=False, lst=objs_neon)
for x in (-29.5, -26.5, -23.5, -20.5, -17.5): box(x - .06, 0, -13.8, x + .06, .012, -10.4, WHITE, col=False)
for x in (-28.0, -25.0, -19.0): box(x - .7, 0, -13.75, x + .7, .14, -13.55, CONC, col=False)
car(-22.0, -12.3, 'x', CAR2)

# ================= 平屋（北の中） x −7〜−1.6, z 14.5〜20.5 ・ 空き地（南の中） =================
O3 = [('s', -4.4, 1.2, 0, 2.3), ('s', -6.2, 1.0, 1.0, 2.1), ('s', -2.5, 1.2, 1.0, 2.1), ('e', 17.5, 1.4, 1.0, 2.1), ('w', 17.0, 1.4, 1.0, 2.1), ('n', -4.0, 1.6, 1.0, 2.1)]
houseroom(-7, 14.5, -1.6, 20.5, 2.9, O3, WALLG)
box(-7.2, 2.9, 14.3, -1.4, 3.0, 20.7, TRIM)
prism(-7, -1.6, 14.5, 20.5, 3.0, 4.7, ROOFG, axis='z', over=.4)
box(-6.9, 0, 18.4, -4.6, .55, 20.4, BED); box(-2.6, 0, 18.6, -1.7, 1.8, 20.4, WOOD); box(-4.2, 0, 16.0, -2.8, .7, 17.0, WOOD)
lights_rect(-4.8, 16.8, -3.8, 17.8, 2.9, LAMPW)
bwall(-7.6, 13.2, -5.0, 13.4); bwall(-3.8, 13.2, -.4, 13.4); bwall(-7.6, 13.2, -7.4, Z - .3); bwall(-.6, 13.2, -.4, Z - .3)
box(-6.8, 0, 20.7, -5.4, 1.0, 21.5, WOOD)
# 空き地：土管 3 本（積んである）・物置・草むら
for (z, y) in ((-17.0, .7), (-15.6, .7), (-16.3, 1.92)): cylh(-6.4, -3.9, z, y, .7, PIPE, col=True, seg=20)
for (z, y) in ((-17.0, .7), (-15.6, .7), (-16.3, 1.92)):
    for xx in (-6.42, -3.88): cylh(xx - .01, xx + .01, z, y, .5, DARK, seg=20)
box(-2.8, 0, -21.2, -.9, 2.2, -19.4, M('shed', '8a9aa8', rough=.4)); box(-2.9, 2.2, -21.3, -.8, 2.3, -19.3, DARK, col=False)
for k in range(10): lump(-7.0 + random.random() * 6.5, .15, -21.5 + random.random() * 8.5, .45, GRASS, 1, .6, 1, seed=k + 40, sub=1, rough=.3)
for x in [-6.0 + k * .92 for k in range(6)]: box(x - .05, 0, -12.75, x + .05, .9, -12.65, WOOD, col=False)
box(-6.05, .7, -12.75, -1.35, .78, -12.65, WOOD, col=False); box(-6.05, .3, -12.75, -1.35, .38, -12.65, WOOD, col=False)
COL.append([-6.05, 0, -12.78, -1.35, .9, -12.62, 1]); COL.append([1.35, 0, 12.62, 6.05, .9, 12.78, 1])
box(-1.0, .0, -14.0, -.2, 1.2, -13.2, WOOD)                                                                 # 木の箱

# ================= 公園（x −7.6〜7.6, z −7.6〜7.6） =================
box(-7.6, 0, -7.6, 7.6, .02, 7.6, GRASS, col=False, mirror=False)
box(-1.2, 0, -7.6, 1.2, .03, 7.6, DIRT, col=False, mirror=False); box(-7.6, 0, -1.2, 7.6, .03, 1.2, DIRT, col=False, mirror=False)
hedge(-7.8, 2.0, -7.2, 7.8); hedge(-7.8, -7.8, -7.2, -2.0); hedge(-7.2, 7.2, -2.5, 7.8); hedge(-7.2, -7.8, -2.5, -7.2)
# まん中の大きな木と丸いベンチ
cylv(0, 0, 1.6, 0, .45, WOOD, mirror=False, seg=24, cr=1.2); cylv(0, 0, 1.4, .45, .5, TRIM, col=False, mirror=False, seg=24)
cylv(0, 0, .45, .5, 3.6, TRUNK, mirror=False, seg=12, cr=.4)
for k, (dx, dy, dz, r) in enumerate(((0, 4.6, 0, 2.3), (1.3, 4.0, .6, 1.6), (-1.2, 4.2, -.7, 1.7), (.5, 5.6, -.4, 1.5), (-.6, 4.0, 1.2, 1.4), (.7, 4.1, -1.3, 1.4))):
    lump(dx, dy, dz, r, LEAF if k % 2 else LEAF2, 1, .8, 1, mirror=False, seed=90 + k, sub=2, rough=.22)
# すべり台（北西）：台の上に乗れる
for (x, z) in ((-5.9, 2.9), (-4.7, 2.9), (-5.9, 4.1), (-4.7, 4.1)): box(x - .06, 0, z - .06, x + .06, 2.6, z + .06, RED)
box(-6.0, 1.5, 2.8, -4.6, 1.6, 4.2, YEL)
stairs(-7.1, 3.2, 3.8, 5, 1.6 / 5, .22, 1, MET)                                                              # 急な階段（はしご）
for z in (3.15, 3.8): box(-7.1, 1.75, z, -6.0, 1.8, z + .05, MET, col=False)
a = math.atan2(1.5, 2.6); obox(-5.3, .85, 5.5, .8, .08, math.hypot(1.5, 2.6), a, BLUE)
obox(-5.72, 1.05, 5.5, .06, .3, math.hypot(1.5, 2.6), a, BLUE); obox(-4.88, 1.05, 5.5, .06, .3, math.hypot(1.5, 2.6), a, BLUE)
box(-6.0, 2.55, 2.8, -4.6, 2.65, 4.2, RED, col=False)
# ブランコ（北）
for x in (-3.8, -1.4):
    obox(x, 1.2, 5.25, .1, 2.5, .1, .25, MET); obox(x, 1.2, 5.95, .1, 2.5, .1, -.25, MET)
    COL.append([x - .1, 0, 5.0, x + .1, 2.4, 6.2, 1]); COL.append([-x - .1, 0, -6.2, -x + .1, 2.4, -5.0, 1])
box(-3.85, 2.35, 5.55, -1.35, 2.45, 5.65, MET, col=False)
for x in (-3.0, -2.1):
    box(x - .02, .5, 5.58, x - .01, 2.35, 5.62, DARK, col=False); box(x + .3, .5, 5.58, x + .31, 2.35, 5.62, DARK, col=False); box(x - .05, .45, 5.45, x + .36, .52, 5.75, YEL, col=False)
# トイレ（南西：中に入れる小さな建物）
room_b(-6.9, -6.9, -4.7, -5.0, [(0, 2.6, M('wall5', 'c8b8a8'))], [('e', -5.95, .9, 0, 2.1), ('n', -5.8, .8, 1.6, 2.1)], t=.18, frame=TRIM)
box(-7.0, 2.6, -7.0, -4.6, 2.75, -4.9, ROOFG)
text('WC', .35, -5.8, 2.3, -4.88, 0, BLUE, objs_arena, depth=.02)
# ジャングルジム（南）
for x in (-4.0, -3.2, -2.4, -1.6):
    for z in (-4.4, -3.6, -2.8, -2.0): box(x - .04, 0, z - .04, x + .04, 2.4, z + .04, (RED, YEL, BLUE, GRN)[int((x + z) * 2) % 4])
for y in (.8, 1.6, 2.4):
    for z in (-4.4, -3.6, -2.8, -2.0): box(-4.04, y - .04, z - .04, -1.56, y + .04, z + .04, YEL, col=False)
    for x in (-4.0, -3.2, -2.4, -1.6): box(x - .04, y - .04, -4.44, x + .04, y + .04, -1.96, BLUE, col=False)
# 砂場・ベンチ・木・街灯
box(-6.8, 0, -3.8, -5.0, .3, -3.6, WOOD); box(-6.8, 0, -2.2, -5.0, .3, -2.0, WOOD); box(-6.8, 0, -3.8, -6.6, .3, -2.0, WOOD); box(-5.2, 0, -3.8, -5.0, .3, -2.0, WOOD)
box(-6.6, 0, -3.6, -5.2, .12, -2.2, M('sand', 'e0cc98'), col=False)
box(-3.6, 0, -7.0, -2.0, .45, -6.6, WOOD); box(-3.6, .45, -7.0, -2.0, .9, -6.9, WOOD, col=False)
tree(-6.6, 6.6, .9, seed=7); tree(-6.9, -4.4, .7, seed=8)
for (x, z) in ((-1.8, -1.8),):
    box(x - .06, 0, z - .06, x + .06, 4.0, z + .06, DARK, col=False); box(x - .25, 4.0, z - .25, x + .25, 4.25, z + .25, LAMPW, col=False, lst=objs_neon)
    COL.append([x - .08, 0, z - .08, x + .08, 4, z + .08, 1]); COL.append([-x - .08, 0, -z - .08, -x + .08, 4, -z + .08, 1])

# ================= 道路の小物：止まった車・電柱と電線・カーブミラー =================
car(-10.6, 4.2, 'z', CAR3); car(-4.6, 10.2, 'x', CAR1); car(-9.4, -16.5, 'z', CAR2)
for z in (-19.0, -7.0, 5.0, 17.0): pole(-12.6, z)
for y in (7.05, 7.25): box(-12.6 - .02, y, -Z, -12.6 + .02, y + .03, Z, DARK, col=False)
for (x, z) in ((-12.6, -7.0), (-12.6, 5.0)): box(min(x, -16.0), 6.1, z - .02, max(x, -16.0), 6.13, z + .02, DARK, col=False)
cylv(-12.7, 12.7, .05, 0, 2.8, YEL, seg=8, cr=.06)
cylv(-12.4, 12.4, .3, 2.6, 3.2, M('mirror', 'f0a030'), col=False, seg=16)
box(-12.9, 0, -11.2, -12.3, 1.1, -10.6, RED)                                                                # ポスト
box(-13.0, 0, 9.9, -12.2, .9, 10.6, GRN)                                                                     # ごみの集め場（ネット）

# ================= 遠くの景色 =================
for k in range(26):
    a = k / 26 * math.tau; r = 70 + 12 * math.sin(k * 2.3)
    x, z = math.cos(a) * r, math.sin(a) * r * .8
    if abs(z) < 30 and abs(x) < 40: continue
    w = 6 + 3 * math.sin(k * 1.3); h = 5 + 2 * math.cos(k * .9)
    box(x - w / 2, 0, z - w / 2, x + w / 2, h, z + w / 2, BGHS, col=False, lst=objs_bg, mirror=False)
    prism(x - w / 2, x + w / 2, z - w / 2, z + w / 2, h, h + 2.4, BGR, axis='x', lst=objs_bg, mirror=False, over=.3)
cylv(-60, 52, 1.4, 0, 48, BGT, col=False, lst=objs_bg, mirror=False, seg=10, r2=.5)
for y in (20, 34): cylv(-60, 52, 3.2 - y * .04, y, y + 2.4, BGA, col=False, lst=objs_bg, mirror=False, seg=14)
box(-260, -.8, -260, 260, -.03, 260, M('bg_ground', '7aa86a'), col=False, lst=objs_bg, mirror=False)
for k in range(14):
    a = k / 14 * math.tau; r = 150
    lump(math.cos(a) * r, -6, math.sin(a) * r, 34 + 10 * math.sin(k * 1.9), BGH, 1.5, .5, 1, lst=objs_bg, mirror=False, seed=k + 3, sub=2, rough=.25)

# ================= 仕上げ =================
LAMPS = []
def L2(x, y, z, e, c=(1, .94, .84), s=.35): LAMPS.extend([(x, y, z, e, c, s), (-x, y, -z, e, c, s)])
for (x, z) in ((-22.0, 5.1), (-18.0, 5.1)): L2(x, F2 - .5, z, 90)
L2(-20.0, HT - .5, 5.1, 120)
for (x, z) in ((-22.8, -6.2), (-19.4, -6.2)): L2(x, 2.4, z, 80)
for x in (-26.8, -20.6):
    L2(x, AF2 - .55, 18.0, 90); L2(x, AH - .5, 18.0, 90)
for x in (-26.0, -22.0): L2(x, SH - .5, -17.2, 160)
L2(-4.3, 2.4, 17.3, 80); L2(-5.8, 2.1, -5.95, 25)
finish('town', ((.75, .87, 1.0, 1), 1.05), {'dir': [.48, .78, -.4], 'color': '#fff6e4', 'power': 3.8, 'bake': 1.6}, '#8ec4f0', LAMPS, BOOST=1.0, RES=2048,
       MAPS_SPAWN=([[-29.5, 0, -1.4], [-29.5, 0, 1.4], [-27.6, 0, -4.4]], [[29.5, 0, 1.4], [29.5, 0, -1.4], [27.6, 0, 4.4]]))
