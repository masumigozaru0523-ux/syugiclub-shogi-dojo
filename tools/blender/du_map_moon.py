"""ガチデュエル「月面基地」：灰色の砂とクレーター、ドーム（中は入れない）、モジュール（箱の建物）、高い通路（階段で上がる）、
着陸船、太陽光パネル、アンテナ塔、光る誘導灯。空は黒く、地球が見える。太陽は低く強い（影が長い）。
使い方：python3 du_map_moon.py <出力> [サンプル数]"""
exec(open('/home/claude/du_mapkit.py').read())
random.seed(59)
REG = M('dirt', 'a8a8a4', rough=1.0); REG2 = M('dirt2', '8a8a86'); RK = M('rock', '7a7a76')
HEX = M('hex', 'd8dce2', rough=.4); HEX2 = M('hex2', '9aa2ae', rough=.4); MET = M('metalp', '7a828e', rough=.35); DARKM = M('dark', '23262e', rough=.3)
ORG = M('trim', 'ff8a2a'); GOLD = M('gold', 'd8a83a', rough=.25); PANEL = M('solar', '1a2a5a', rough=.15)
GL = M('neonC', '3ae8ff', 5); GLW = M('neonW', 'eef6ff', 5); GLR = M('neonR', 'ff4a3a', 5); GLY = M('neonY', 'ffc83a', 5)
box(-22, -1, -15, 22, 0, 15, REG, mirror=False)
# クレーター（へこみの見た目：ふちの盛り上がりだけ。低い盾）
for i, (x, z, r) in enumerate(((-14, -9, 2.4), (-5, 9.5, 1.8), (-18.5, 7.5, 1.5))):
    for k in range(10):
        a = k / 10 * math.tau; lump(x + math.cos(a) * r, .1, z + math.sin(a) * r, .7, REG2, 1.4, .45, 1, seed=i * 10 + k, sub=2, rough=.2)
    box(x - r * .5, -.02, z - r * .5, x + r * .5, .005, z + r * .5, REG2, col=False)
    COL.append([x - r - .5, 0, z - .5, x - r + .5, .45, z + .5, 1]); COL.append([-x + r - .5, 0, -z - .5, -x + r + .5, .45, -z + .5, 1])
# 岩
for i, (x, z, r) in enumerate(((-9.5, -3.5, .9), (-20, -6, 1.1), (-2.5, -12.5, 1.0))):
    lump(x, r * .45, z, r, RK, 1.2, .7, 1, seed=i + 40, sub=3, rough=.3); COL.append([x - r, 0, z - r * .8, x + r, r * .95, z + r * .8, 1]); COL.append([-x - r, 0, -z - r * .8, -x + r, r * .95, -z + r * .8, 1])
# ドーム（半球＋入口。当たりは中の四角）
def dome(x, z, r):
    for s in (1, -1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=32, ring_count=16, location=B(x * s, 0, z * s)); o = bpy.context.active_object
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.01], context='VERTS'); bm.to_mesh(o.data); bm.free()
        for p in o.data.polygons: p.use_smooth = True
        o.data.materials.append(HEX); objs_arena.append(o)
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.12, location=B(x * s, .1, z * s)); o = bpy.context.active_object; o.data.materials.append(MET); objs_arena.append(o)
    k = r * .72; COL.append([x - k, 0, z - k, x + k, r * .75, z + k, 1]); COL.append([-x - k, 0, -z - k, -x + k, r * .75, -z + k, 1])
    box(x - .8, 0, z + r - .7, x + .8, 2.1, z + r + .5, HEX2)                    # 入口
    box(x - .55, .1, z + r + .5, x + .55, 1.9, z + r + .52, DARKM, col=False); box(x - .6, 2.0, z + r + .5, x + .6, 2.08, z + r + .54, GL, col=False, lst=objs_neon)
dome(-15.5, 9.0, 3.6)
# モジュール（長い箱）と高い通路
box(-9.0, 0, -12.8, -3.0, 2.8, -9.6, HEX2)
box(-9.05, 2.8, -12.85, -2.95, 3.0, -9.55, MET)
for k in range(5): box(-8.6 + k * 1.2, 1.2, -9.62, -8.0 + k * 1.2, 2.0, -9.58, DARKM, col=False); box(-8.6 + k * 1.2, 2.05, -9.62, -8.0 + k * 1.2, 2.1, -9.58, GLW, col=False, lst=objs_neon)
box(-9.05, .15, -9.6, -2.95, .25, -9.5, ORG, col=False)
# 通路：モジュールの屋根（3.0）から、まん中の塔へ渡る橋
box(-3.0, 2.8, -11.6, 3.0, 3.0, -10.4, MET)
rail(-3.0, -11.6, 3.0, -11.6, 3.0, MET, h=.9); rail(-3.0, -10.4, 3.0, -10.4, 3.0, MET, h=.9)
for x in (-1.5, 1.5): box(x - .12, 0, -11.12, x + .12, 2.8, -10.88, DARKM)
box(3.0, 0, -12.6, 5.0, 3.0, -9.4, HEX2); box(2.95, 3.0, -12.65, 5.05, 3.08, -9.35, ORG, col=False)   # 橋の向こうの見張り台
rail(5.0, -12.6, 5.0, -9.4, 3.0, MET, h=.9); rail(3.0, -9.4, 5.0, -9.4, 3.0, MET, h=.9)
for k in range(12): box(-9.0 - (k + 1) * .36, 0, -12.8, -9.0 - k * .36, 3.0 - k * .25, -11.6, MET)   # モジュールの西から上る階段
rail(-9.0, -9.6, -3.0, -9.6, 3.0, MET, h=.9)
# 着陸船（まん中・高い台に脚4本）
box(-1.4, 1.5, -1.4, 1.4, 3.0, 1.4, GOLD, mirror=False)
box(-1.0, 3.0, -1.0, 1.0, 4.1, 1.0, HEX, mirror=False)
box(-.5, 4.1, -.5, .5, 4.4, .5, MET, col=False, mirror=False)
COL.append([-2.1, 0, -2.1, 2.1, 1.5, 2.1, 1])
for x, z in ((-1.9, -1.9), (1.9, -1.9)): cylv(x, z, .12, 0, 1.6, GOLD, col=False, seg=8)   # 脚（点対称で 4 本）
for x, z in ((-1.9, -1.9), (1.9, -1.9)): cylv(x, z, .32, 0, .08, MET, col=False, seg=12)  # 足の皿
box(-.6, 1.5, 1.4, .6, 2.6, 1.45, DARKM, col=False, mirror=True); box(-.7, 2.6, 1.4, .7, 2.66, 1.48, GLY, col=False, lst=objs_neon)
# 太陽光パネル（低い盾：台に斜めの板）
for x, z in ((-12, -1.0), (-5.5, 3.5)):
    box(x - .1, 0, z - .1, x + .1, 1.0, z + .1, MET, col=False)
    box(x - 1.6, .9, z - .9, x + 1.6, 1.3, z + .9, PANEL)
    box(x - 1.62, 1.3, z - .92, x + 1.62, 1.34, z + .92, MET, col=False)
# アンテナ塔
for s in (1,):
    box(-19.6, 0, -12.6, -18.4, 6.5, -11.4, MET, col=True)
    box(-19.7, 6.5, -12.7, -18.3, 6.7, -11.3, DARKM, col=False)
    cylv(-19.0, -12.0, .04, 6.7, 9.5, MET, col=False, seg=6)
    box(-19.1, 9.4, -12.1, -18.9, 9.6, -11.9, GLR, col=False, lst=objs_neon)
# 誘導灯（地面の光る点）
for x in range(-19, 20, 3):
    box(x - .12, 0, -6.4, x + .12, .08, -6.2, GLY if x % 2 else GL, col=False, lst=objs_neon)
# 端の壁（基地のフェンス）
box(-22, 0, -13.8, -21.2, 3.0, 13.8, TA, mirror=False); box(21.2, 0, -13.8, 22, 3.0, 13.8, TB, mirror=False)   # 出現する所の壁：A は赤、B は青
for x in range(-21, 22, 4): box(x - .1, 0, 14.4, x + .1, 2.0, 14.6, MET, col=False); box(x - .1, 2.0, 14.4, x + .1, 2.1, 14.6, GL, col=False, lst=objs_neon)
box(-22, 1.0, 14.45, 22, 1.08, 14.55, MET, col=False); box(-22, 1.9, 14.45, 22, 1.98, 14.55, MET, col=False)
text('JISSEN BASE', .55, -15.5, 3.2, 12.2, 0, GL, objs_neon)
outer_walls()
# 遠く：月の山と地球
BGM = M('bg_moonhill', '6a6a6e')
for i in range(30):
    a = random.random() * math.tau; r = 60 + random.random() * 90
    lump(math.cos(a) * r, -4, math.sin(a) * r, 18 + random.random() * 22, BGM, 1.6, .25 + random.random() * .2, 1, lst=objs_bg, mirror=False, seed=i + 90)
bpy.ops.mesh.primitive_uv_sphere_add(radius=40, segments=32, ring_count=16, location=B(-180, 120, -320)); o = bpy.context.active_object; o.data.materials.append(M('bg_cloud', '4a8ae8')); objs_bg.append(o)
LAMPS = [(-15.5, 2.6, 12.9, 45, (.6, .95, 1), .2), (15.5, 2.6, -12.9, 45, (.6, .95, 1), .2), (0, 3.0, 1.7, 40, (1, .85, .4), .2), (0, 3.0, -1.7, 40, (1, .85, .4), .2)]
finish('moon', ((.05, .06, .09, 1), .6), {'dir': [-.75, .38, .45], 'color': '#ffffff', 'power': 4.6, 'bake': 2.2}, '#05060c', LAMPS, BOOST=1.2)
