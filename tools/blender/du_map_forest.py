"""ガチデュエル「森のキャンプ場」：まん中に小川（2 本の橋）、丸太小屋、見張り台（階段で上がる）、テント、たき火、
大きな岩、倒れた丸太、木（幹は当たりあり）、柵。晴れた昼。
使い方：python3 du_map_forest.py <出力> [サンプル数]"""
exec(open('/home/claude/du_mapkit.py').read())
random.seed(47)
GRASS = M('grass', '6a9a4a', rough=.95); DIRT = M('dirt', '8a6a48', rough=.95); DIRT2 = M('dirt2', '7a5a3a'); ROCK = M('rock', '8a8a86'); ROCK2 = M('rock2', '6e6e6a')
LOG = M('wood', '7a5234'); LOG2 = M('wood2', '5a3c26'); PLANK = M('wood3', 'a8784a'); BARK = M('bark', '4a3426')
LEAF = M('leaf', '3a7a34'); LEAF2 = M('leaf2', '2a5e2a'); LEAF3 = M('leaf3', '58903e'); TENT1 = M('tent', 'e86a2a'); TENT2 = M('tent2', '2a8ad8')
WATER = M('water', '3a7aa8', rough=.1); FIRE = M('neonY', 'ffa83a', 7); ROOF = M('roof', '6a3a2a')
box(-22, -1, 2.2, 22, 0, 15, GRASS, mirror=False); box(-22, -1, -15, 22, 0, -2.2, GRASS, mirror=False)
# 小川（z が −2〜2、少し低い）：底と水面（水は光らせた薄い板・当たりなし）
box(-22, -1, -2.2, 22, -.55, 2.2, DIRT2, mirror=False)
box(-22, -.55, -2.3, 22, -.25, -2.0, ROCK2, col=False, mirror=False); box(-22, -.55, 2.0, 22, -.25, 2.3, ROCK2, col=False, mirror=False)
box(-22, -.34, -2.0, 22, -.32, 2.0, WATER, col=False, mirror=False)
# 川の地面の切れ目を埋める：川岸は低い段（上り下りできる）
box(-22, -.55, 1.75, 22, -.28, 2.2, DIRT, mirror=True)   # 川岸の段
# 橋（2 本・点対称）
box(-10.0, -.05, -2.9, -7.6, .12, 2.9, PLANK)
for z in (-2.9, 2.9): box(-10.05, .12, z - .06, -9.95, .9, z + .06, LOG2, col=False); box(-7.65, .12, z - .06, -7.55, .9, z + .06, LOG2, col=False)
box(-10.08, .8, -2.9, -9.92, .88, 2.9, LOG2, col=False); box(-7.68, .8, -2.9, -7.52, .88, 2.9, LOG2, col=False)
for k in range(12): box(-10.0, .12, -2.85 + k * .48, -7.6, .14, -2.85 + k * .48 + .4, PLANK, col=False)
# 道（土の帯）
for x0, z0, x1, z1 in ((-21, -3.6, -10, -2.6), (-10, -3.6, -7.6, -2.9), (-7.6, -4.6, 4, -3.6)): box(x0, 0, z0, x1, .012, z1, DIRT, col=False)
# 丸太小屋（中は入れない・屋根は三角）
def cabin(x0, z0, x1, z1, h):
    for k in range(int(h / .3)):
        y = k * .3; box(x0, y, z0, x1, y + .3, z1, LOG if k % 2 else LOG2, col=False)
    COL.append([x0, 0, z0, x1, h, z1, 1]); COL.append([-x1, 0, -z1, -x0, h, -z0, 1])
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    for s in (1, -1):
        bpy.ops.mesh.primitive_cone_add(radius1=1, depth=1, vertices=4, location=B(cx * s, h + .9, cz * s)); o = bpy.context.active_object
        o.scale = ((x1 - x0) * .78, (z1 - z0) * .78, 1.8); o.rotation_euler = (0, 0, math.pi / 4); o.data.materials.append(ROOF); objs_arena.append(o)
    box(cx - .5, 0, z1 - .02, cx + .5, 1.9, z1 + .04, LOG2, col=False)        # 戸
    box(x0 + .5, 1.0, z1 - .02, x0 + 1.3, 1.7, z1 + .04, M('dark', '1a1e26'), col=False)   # 窓
    box(x0 - .3, 0, z1, x1 + .3, .25, z1 + 1.2, PLANK)                           # 縁台
cabin(-17.5, 6.0, -12.5, 10.0, 2.7)
# 見張り台（柱 4 本・上は 3.2m・階段）
TY = 3.2
for x in (-4.6, -1.4):
    for z in (8.4, 11.6): cylv(x, z, .16, 0, TY, LOG2, cr=.15)
box(-4.9, TY - .2, 8.1, -1.1, TY, 11.9, PLANK)
rail(-4.9, 11.9, -1.1, 11.9, TY, LOG); rail(-4.9, 8.1, -4.9, 11.9, TY, LOG); rail(-1.1, 9.8, -1.1, 11.9, TY, LOG)
for k in range(10): box(-1.1 + k * .42, 0, 8.1, -1.1 + (k + 1) * .42, TY - k * TY / 10, 9.7, PLANK)   # 右から上る
box(-5.2, TY + 1.0, 7.8, -.8, TY + 1.15, 12.2, ROOF, col=False)               # 屋根
for x in (-4.6, -1.4):
    for z in (8.4, 11.6): box(x - .06, TY, z - .06, x + .06, TY + 1.0, z + .06, LOG2, col=False)
# テント（三角柱）
def tent(x, z, m, ry=0):
    for s in (1, -1):
        bm = bmesh.new(); vv = []
        for dx in (-1.2, 1.2):
            vv += [bm.verts.new(Vector(B(x * s + dx, 0, z * s - 1.1))), bm.verts.new(Vector(B(x * s + dx, 0, z * s + 1.1))), bm.verts.new(Vector(B(x * s + dx, 1.5, z * s)))]
        for f in ((0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)): bm.faces.new([vv[i] for i in f])
        me = bpy.data.meshes.new('tent'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('tent', me); bpy.context.collection.objects.link(o); me.materials.append(m); objs_arena.append(o)
    COL.append([x - 1.1, 0, z - 1.0, x + 1.1, 1.2, z + 1.0, 1]); COL.append([-x - 1.1, 0, -z - 1.0, -x + 1.1, 1.2, -z + 1.0, 1])
tent(-13.5, -8.5, TENT1); tent(-6.5, 12.6, TENT2)
# たき火（石の輪と火）と丸太のいす
for k in range(8): a = k / 8 * math.tau; lump(-9.5 + math.cos(a) * .55, .12, 7.2 + math.sin(a) * .55, .16, ROCK, 1, .7, 1, seed=k)
bpy.ops.mesh.primitive_cone_add(radius1=.35, depth=.7, vertices=8, location=B(-9.5, .35, 7.2)); o = bpy.context.active_object; o.data.materials.append(FIRE); objs_neon.append(o)
bpy.ops.mesh.primitive_cone_add(radius1=.35, depth=.7, vertices=8, location=B(9.5, .35, -7.2)); o = bpy.context.active_object; o.data.materials.append(FIRE); objs_neon.append(o)
COL.append([-10.1, 0, 6.6, -8.9, .35, 7.8, 1]); COL.append([8.9, 0, -7.8, 10.1, .35, -6.6, 1])
for dx, dz in ((-1.6, 0), (1.5, .2), (0, 1.5)): cylv(-9.5 + dx, 7.2 + dz, .28, 0, .45, LOG, cr=.25, seg=12)
# 大きな岩（盾）と倒れた丸太
for i, (x, z, r, h) in enumerate(((-18.5, -4.5, 1.4, 1.5), (-4.5, -9.5, 1.6, 1.8), (-14.5, 3.6, 1.0, 1.1), (-2.5, 5.4, 1.2, 1.3), (-20, 11.5, 1.3, 1.6))):
    lump(x, h * .45, z, r, ROCK if i % 2 else ROCK2, 1.15, h / r * .62, 1, seed=i + 5, sub=3, rough=.25)
    COL.append([x - r * .95, 0, z - r * .85, x + r * .95, h, z + r * .85, 1]); COL.append([-x - r * .95, 0, -z - r * .85, -x + r * .95, h, -z + r * .85, 1])
for x0, x1, z in ((-12.5, -8.0, -12.0), (-19.5, -16.5, 2.8)):
    bpy.ops.mesh.primitive_cylinder_add(radius=.38, depth=x1 - x0, vertices=14, location=B((x0 + x1) / 2, .38, z), rotation=(0, math.pi / 2, 0)); o = bpy.context.active_object; o.data.materials.append(BARK); objs_arena.append(o)
    bpy.ops.mesh.primitive_cylinder_add(radius=.38, depth=x1 - x0, vertices=14, location=B(-(x0 + x1) / 2, .38, -z), rotation=(0, math.pi / 2, 0)); o = bpy.context.active_object; o.data.materials.append(BARK); objs_arena.append(o)
    COL.append([x0, 0, z - .38, x1, .76, z + .38, 1]); COL.append([-x1, 0, -z - .38, -x0, .76, -z + .38, 1])
# 木（幹は当たりあり）
def tree(x, z, h, seed):
    cylv(x, z, .26, 0, h * .55, BARK, cr=.24, seg=10, r2=.18)
    for k, (dx, dy, dz, r) in enumerate(((0, .72, 0, 1.5), (.7, .6, .3, 1.0), (-.6, .62, -.4, 1.05), (.2, .88, -.2, 1.0))):
        lump(x + dx, h * dy, z + dz, r * h / 6.5, [LEAF, LEAF2, LEAF3][(k + seed) % 3], 1, .82, 1, seed=seed * 5 + k, sub=2, rough=.28)
for i, (x, z, h) in enumerate(((-20.0, -12.5, 7), (-16.0, -13.2, 6), (-9.5, -13.0, 7.5), (-2.0, -12.8, 6.5), (-11.0, 12.8, 7), (-15.5, -1.2, 6), (-6.5, 3.0, 5.5), (-20.2, 5.0, 6.5), (-1.0, -6.5, 5.8))):
    tree(x, z, h, i)
# 柵（地図のはし）
for x in range(-21, 22, 3):
    for z in (14.4,): box(x - .06, 0, z - .06, x + .06, 1.0, z + .06, LOG2, col=False)
box(-22, .55, 14.36, 22, .65, 14.44, LOG, col=False); box(-22, .85, 14.36, 22, .95, 14.44, LOG, col=False)
box(-22, 0, -13.8, -21.2, 2.2, 13.8, TA, mirror=False); box(21.2, 0, -13.8, 22, 2.2, 13.8, TB, mirror=False)   # 出現する所の壁：A は赤、B は青
outer_walls()
# 遠く：山と森
BGM = M('bg_mount', '6a8aa8'); BGT = M('bg_tree', '2f5a34'); BGT2 = M('bg_tree2', '3f6a3a')
for i in range(80):
    a = random.random() * math.tau; r = 32 + random.random() * 30; x, z = math.cos(a) * r, math.sin(a) * r
    if abs(x) < 25 and abs(z) < 18: continue
    bpy.ops.mesh.primitive_cone_add(radius1=2.4 + random.random(), depth=8 + random.random() * 6, vertices=8, location=B(x, 4, z)); o = bpy.context.active_object; o.data.materials.append(BGT if i % 2 else BGT2); objs_bg.append(o)
for i in range(9):
    a = i / 9 * math.tau + .3; r = 150; bpy.ops.mesh.primitive_cone_add(radius1=60 + random.random() * 30, depth=40 + random.random() * 30, vertices=7, location=B(math.cos(a) * r, 10, math.sin(a) * r)); o = bpy.context.active_object; o.data.materials.append(BGM); objs_bg.append(o)
finish('forest', ((.75, .85, 1.0, 1), 1.0), {'dir': [.45, .8, .35], 'color': '#fff3dc', 'power': 4.0, 'bake': 1.6}, '#9cc8f0', [(-9.5, .9, 7.2, 60, (1, .6, .25), .3), (9.5, .9, -7.2, 60, (1, .6, .25), .3)], BOOST=1.3,
       MAPS_SPAWN=([[-19.5, 0, -5.5], [-19.5, 0, -9], [-18, 0, 5]], [[19.5, 0, 5.5], [19.5, 0, 9], [18, 0, -5]]))
