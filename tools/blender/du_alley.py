"""ガチデュエルの新ステージ「ネオン横丁」（夜の路地裏・Blender）
→ map_alley.glb（arena と bg）、alley.json（当たり判定の箱・出現位置・月の光）、alley_light.webp（焼き込んだ光）、thumb_alley.webp
・当たり判定は「軸にそろった箱」。見た目の箱と同じものを書き出す
・地図は点対称（(x, z) → (−x, −z)）。A チームは左（x<0）、B チームは右
・ネオン看板・ちょうちん・街灯の光は、壁や床に焼き込む（Cycles のベイク）
座標はゲーム（three）の座標：x 右・y 上・z 手前。Blender へは (x, −z, y)"""
import sys, math, random, json, os
import bpy, bmesh
from mathutils import Vector
OUT = sys.argv[1]; SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 48
random.seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
B = lambda x, y, z: (x, -z, y)

# ---------------- 材質（名前はゲームの読み込み側の決まりに合わせる） ----------------
MATS = {}
def M(name, hexc, emit=0., rough=.8):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = tuple(int(hexc[i:i + 2], 16) / 255 for i in (0, 2, 4)); c = tuple(v ** 2.2 for v in c)
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = emit
    MATS[name] = m; return m
FLOOR = M('floor', '4a4a52'); STONE = M('stone', '8a8680'); WALL = M('wall', 'b8a898'); WALL2 = M('trim', '6a5a64')
WOOD = M('wood', '8a5a34'); METAL = M('metal', '8a9098', rough=.5); DARK = M('dark', '26232a'); WHITE = M('white', 'e8e4dc')
ROOF = M('roof', '3a3036'); TA = M('teamA', 'd84a5a'); TB = M('teamB', '3a8ae0')
NP = M('neonP', 'ff3aa8', 8); NC = M('neonC', '3ae8ff', 8); NY = M('neonY', 'ffd23a', 7); NR = M('neonR', 'ff3a3a', 7); NW = M('neonW', 'fff1d8', 6); WIN = M('neonWin', 'b08a52', 2.5); NOR = M('teamB', '3a8ae0')
BGT = M('bg_tower', '4a5072'); BGT2 = M('bg_tower2', '5a4a78'); BGA = M('bg_accent', 'ff5ab0')

objs_arena, objs_neon, objs_bg, COL = [], [], [], []
def box(x0, y0, z0, x1, y1, z1, m, col=True, lst=None, mirror=True):
    """ゲーム座標の箱。mirror なら点対称の相手も作る"""
    out = []
    for s in ((1, -1) if mirror else (1,)):
        if s == 1: a, b = (x0, y0, z0), (x1, y1, z1)
        else: a, b = (-x1, y0, -z1), (-x0, y1, -z0)
        cx, cy, cz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2
        bpy.ops.mesh.primitive_cube_add(size=1, location=B(cx, cy, cz)); o = bpy.context.active_object
        o.scale = (b[0] - a[0], b[2] - a[2], b[1] - a[1]); bpy.ops.object.transform_apply(scale=True)
        o.data.materials.append(m)
        (lst if lst is not None else objs_arena).append(o); out.append(o)
        if col: COL.append([round(a[0], 3), round(a[1], 3), round(a[2], 3), round(b[0], 3), round(b[1], 3), round(b[2], 3), 1])
    return out
def stairs(x0, z0, z1, n, rise, run, dirx, m):
    """x0 から dirx の向きへ上る階段（段ごとの箱）"""
    for k in range(n):
        xa = x0 + dirx * k * run; xb = xa + dirx * run
        box(min(xa, xb), 0, z0, max(xa, xb), rise * (k + 1), z1, m)
def text(s, size, x, y, z, ry, m, lst, depth=.03, mirror=True):
    for sgn in ((1, -1) if mirror else (1,)):
        bpy.ops.object.text_add(location=B(x * sgn, y, z * sgn)); o = bpy.context.active_object
        o.data.body = s; o.data.size = size; o.data.extrude = depth; o.data.align_x = 'CENTER'; o.data.align_y = 'CENTER'
        try: o.data.font = bpy.data.fonts.load('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc', check_existing=True)
        except Exception as e: print('font', e)
        o.rotation_euler = (math.pi / 2, 0, ry + (math.pi if sgn < 0 else 0))
        bpy.ops.object.convert(target='MESH'); o.data.materials.clear(); o.data.materials.append(m); lst.append(o)
def tube_rect(x0, y0, x1, y1, z, m, ry_axis='z', r=.035, mirror=True):
    """ネオン管の四角い枠（看板のふち）"""
    pts = [(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)]
    for sgn in ((1, -1) if mirror else (1,)):
        cu = bpy.data.curves.new('neon', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
        for i, (u, v) in enumerate(pts):
            p = (u, v, z) if ry_axis == 'z' else (z, v, u)
            sp.points[i].co = (*B(p[0] * sgn, p[1], p[2] * sgn), 1)
        o = bpy.data.objects.new('neon', cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o.select_set(False); objs_neon.append(o)

# ================= 地面と外まわり =================
box(-22, -1, -15, 22, 0, 15, FLOOR, mirror=False)
# 歩道（少し高い縁石）
box(-22, 0, 11.6, 22, .12, 13.8, STONE, col=False, mirror=True)
# 道路の白線
for x in range(-18, 19, 4): box(x - .9, 0, -.07, x + .9, .01, .07, WHITE, col=False, mirror=False)
# 奥と手前の建物の壁（店の並び）：高さを変えてでこぼこに
for i, (xa, xb, h, m) in enumerate([(-22, -14, 7.5, WALL), (-14, -6.5, 5.2, WALL2), (-6.5, 1, 8.5, WALL), (1, 8, 6.2, WALL2), (8, 14.5, 9.2, WALL), (14.5, 22, 5.8, WALL2)]):
    box(xa, 0, 13.8, xb, h, 15, m)
    box(xa - .05, h, 13.6, xb + .05, h + .25, 15, ROOF, col=False)           # 屋上のふち
    for k in range(int((xb - xa) / 2.2)):                                     # 窓（暗い）と、ひさし
        wx = xa + 1.1 + k * 2.2
        if h > 6: box(wx - .5, 4.2, 13.74, wx + .5, 5.4, 13.8, WIN if (k + i) % 3 else DARK, col=False, lst=objs_neon if (k + i) % 3 else None)
        if h > 8: box(wx - .5, 6.6, 13.74, wx + .5, 7.6, 13.8, WIN if (k + i) % 2 else DARK, col=False, lst=objs_neon if (k + i) % 2 else None)
    box(xa + .3, 2.6, 13.1, xb - .3, 2.75, 13.8, ROOF, col=False)                # 1 階の上のひさし
# 左右の端：チームの色の壁（出現する所）
box(-22, 0, -13.8, -21.2, 4.5, 13.8, TA, mirror=False); box(21.2, 0, -13.8, 22, 4.5, 13.8, TB, mirror=False)
box(-22, 4.5, -13.8, -21.2, 4.8, 13.8, ROOF, col=False)

# ================= 左半分の地形（右は点対称で自動） =================
# 2 階建ての小さな店（屋上に上がれる）＋階段
box(-16, 0, 5.4, -10, 3.2, 11.4, WALL2)
box(-16.1, 3.2, 5.3, -9.9, 3.35, 11.5, ROOF)
for x0, x1, z0, z1 in [(-16.1, -9.9, 11.4, 11.55), (-16.1, -15.95, 5.3, 11.55), (-16.1, -12.2, 5.3, 5.45)]:
    box(x0, 3.35, z0, x1, 4.25, z1, METAL)                                       # 屋上の手すり
stairs(-5.1, 3.6, 5.3, 12, 3.35 / 12, .4, -1, STONE)                              # 右（x=-5）から屋上へ上る
box(-16.05, .8, 5.35, -10.05, 2.4, 5.4, DARK, col=False)                          # 店のガラス
box(-15.6, 2.45, 5.0, -10.4, 2.6, 5.4, ROOF, col=False)                           # ひさし
# 路地の低い壁・自販機・木箱・ドラム缶
box(-8.0, 0, -11.2, -7.4, 2.4, -5.2, WALL)
box(-13.2, 0, -7.0, -12.3, 1.95, -6.2, WHITE); box(-12.2, 0, -7.0, -11.3, 1.95, -6.2, TA)   # 自販機 2 台
box(-5.6, 0, -9.0, -4.4, 1.1, -7.8, WOOD); box(-5.3, 1.1, -8.7, -4.7, 1.7, -8.1, WOOD)
box(-18.5, 0, -2.9, -17.2, 1.15, -1.6, METAL)
box(-6.8, 0, 7.2, -5.6, 1.1, 8.4, WOOD)
box(-20.3, 0, -9.6, -17.0, 1.2, -9.1, STONE)                                     # 植え込みの低い壁
box(-11.2, 0, 2.2, -10.6, 2.6, 3.8, WALL)                                         # 柱のような壁
# 屋台（ラーメン）：低い屋根の下をくぐれる
box(-3.6, 0, -13.6, 1.2, 1.0, -12.4, WOOD)
box(-3.8, 2.4, -13.8, 1.4, 2.55, -11.6, ROOF, col=False)
for x in (-3.7, 1.3):
    for z in (-13.7, -11.7): box(x - .06, 0, z - .06, x + .06, 2.4, z + .06, WOOD, col=False)
# まん中：小さな交番のような建物（両側から撃ち合える角）
box(-2.2, 0, -1.1, 2.2, 2.6, 1.1, WALL, mirror=False)
box(-2.4, 2.6, -1.3, 2.4, 2.8, 1.3, ROOF, mirror=False)
box(-1.0, 2.8, -.3, 1.0, 3.3, .3, TB, col=False, mirror=False)

# ================= ネオン看板・ちょうちん・街灯（当たり判定なし） =================
signs = [('居酒屋', -10.2, 4.0, 13.7, NR), ('ラーメン', -3.0, 5.2, 13.7, NY), ('カラオケ', 4.4, 4.6, 13.7, NC), ('BAR', 11.0, 5.0, 13.7, NP), ('実戦', -18, 5.2, 13.7, NC)]
for s, x, y, z, m in signs:
    text(s, 1.25, x, y, z - .08, math.pi, m, objs_neon, mirror=True)
    w = 1.3 * len(s) * (.6 if s.isascii() else 1) + .5
    tube_rect(x - w / 2, y - .85, x + w / 2, y + .85, z - .1, m, mirror=True)
    box(x - w / 2 - .1, y - .95, z - .06, x + w / 2 + .1, y + .95, z, DARK, col=False)
text('営業中', .45, -13, 2.0, 5.25, math.pi, NW, objs_neon)
text('24H', .5, -12.75, 2.3, -6.25, math.pi, NC, objs_neon)
# ちょうちんの列（路地の上に渡したひも）
for k in range(9):
    x = -20 + k * 2.5
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.22, location=B(x, 3.9 - .25 * math.sin(k / 8 * math.pi), 9.0), segments=12, ring_count=8)
    o = bpy.context.active_object; o.scale = (1, 1, 1.35); o.data.materials.append(NR if k % 2 else NY); objs_neon.append(o)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.22, location=B(-x, 3.9 - .25 * math.sin(k / 8 * math.pi), -9.0), segments=12, ring_count=8)
    o = bpy.context.active_object; o.scale = (1, 1, 1.35); o.data.materials.append(NR if k % 2 else NY); objs_neon.append(o)
# 街灯
for x, z in ((-14, -3.3), (-4, 3.4), (6, -3.4), (16, 3.3)):
    box(x - .07, 0, z - .07, x + .07, 4.2, z + .07, DARK, col=False, mirror=False)
    box(x - .45, 4.2, z - .08, x + .07, 4.3, z + .08, DARK, col=False, mirror=False)
    box(x - .45, 4.05, z - .14, x - .17, 4.2, z + .14, NW, col=False, lst=objs_neon, mirror=False)
# 電線・配管（壁ぞい）
for z in (13.75,):
    box(-22, 6.0, z - .05, 22, 6.06, z, DARK, col=False, mirror=True)
for x in (-12.5, -2.5, 6.5):
    box(x - .07, 0, 13.6, x + .07, 6.0, 13.74, METAL, col=False, mirror=True)
# 室外機
for x, y in ((-9, 3.2), (-5, 3.6), (3, 3.0), (12, 3.4)):
    box(x - .45, y, 13.25, x + .45, y + .6, 13.8, WHITE, col=False, mirror=True)

# のれん（店の入口の布）
for x in (-17.5, -9.5, -1.0, 6.0, 12.5, 18.5):
    for k in range(3): box(x - .9 + k * .62, 1.55, 13.55, x - .32 + k * .62, 2.45, 13.6, [TA, NOR, WALL2][(int(x) + 30) % 3], col=False)
# 貼り紙・ポスター（壁の色の板）
for x, y in ((-20, 1.6), (-7.2, 1.5), (3.5, 1.7), (15.8, 1.6)):
    box(x - .4, y - .55, 13.75, x + .4, y + .55, 13.8, [TA, NOR, WHITE, WOOD][int(abs(x)) % 4], col=False)
# 見えない外壁（地図の外に出ない）
for c in ([-23, 0, -16, -22, 14, 16, 0], [-23, 0, -16, 23, 14, -15, 0], [22, 0, -16, 23, 14, 16, 0], [-23, 0, 15, 23, 14, 16, 0]): COL.append(c)

# ================= 遠くのビル（bg：当たり判定なし・光らせる） =================
for i in range(70):
    a = random.random() * math.tau; r = 48 + random.random() * 90; w = 7 + random.random() * 12; h = 10 + random.random() * 34
    x, z = math.cos(a) * r, math.sin(a) * r
    if abs(x) < 30 and abs(z) < 22: continue
    box(x - w / 2, -2, z - w / 2, x + w / 2, h, z + w / 2, BGT if i % 2 else BGT2, col=False, lst=objs_bg, mirror=False)
    if i % 3 == 0: box(x - w / 2 - .1, h * .7, z - w / 2 - .1, x + w / 2 + .1, h * .7 + .5, z + w / 2 + .1, BGA, col=False, lst=objs_bg, mirror=False)

# ================= UV：0 番は 1m ごとのタイル、1 番は焼き込み用（重ならないように並べる） =================
def world_uv(o):
    me = o.data; uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='UVMap')
    mw = o.matrix_world
    for p in me.polygons:
        n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            v = mw @ me.vertices[me.loops[li].vertex_index].co
            u, w = [(v.y, v.z), (v.x, v.z), (v.x, v.y)][ax]
            uv.data[li].uv = (u * .5, w * .5)
for o in objs_arena + objs_bg: world_uv(o)
bpy.ops.object.select_all(action='DESELECT')
for o in objs_arena: o.select_set(True)
bpy.context.view_layer.objects.active = objs_arena[0]; bpy.ops.object.join(); arena = bpy.context.active_object; arena.name = 'arena_mesh'
me = arena.data; lm = me.uv_layers.new(name='LM'); me.uv_layers.active = lm
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.003, area_weight=0.0, scale_to_bounds=True)
bpy.ops.uv.pack_islands(margin=.003)
bpy.ops.object.mode_set(mode='OBJECT')
me.uv_layers.active = me.uv_layers[0]; me.uv_layers[0].active_render = True

# ================= 焼き込み（Cycles）：夜空・ネオン・ちょうちん・街灯の光と、物の陰 =================
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = False
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.32, .36, .6, 1); bg.inputs[1].default_value = .55
for x, z in ((-14, -3.3), (-4, 3.4), (6, -3.4), (16, 3.3)):
    L = bpy.data.lights.new('lamp', 'POINT'); L.energy = 260; L.color = (1, .85, .65); L.shadow_soft_size = .3
    lo = bpy.data.objects.new('lamp', L); bpy.context.collection.objects.link(lo); lo.location = B(x - .3, 3.95, z)
moon = bpy.data.lights.new('moon', 'SUN'); moon.energy = .5; moon.color = (.7, .78, 1); mo = bpy.data.objects.new('moon', moon); bpy.context.collection.objects.link(mo); mo.rotation_euler = (math.radians(40), 0, math.radians(30))
img = bpy.data.images.new('LM', 1024, 1024, float_buffer=True)
for m in arena.data.materials:
    nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'LM'; nt.links.new(uvn.outputs[0], n.inputs[0])
    for x in nt.nodes: x.select = False
    n.select = True; nt.nodes.active = n
bpy.ops.object.select_all(action='DESELECT'); arena.select_set(True); bpy.context.view_layer.objects.active = arena
sc.render.bake.margin = 4; sc.render.bake.use_pass_direct = True; sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False
print('baking…', flush=True)
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, uv_layer='LM')
px = list(img.pixels); import array
a = array.array('f', px)
lum = sorted(a[i] * .3 + a[i + 1] * .55 + a[i + 2] * .15 for i in range(0, len(a), 4 * 7))
p98 = lum[int(len(lum) * .985)] or 1
print('p98', p98, flush=True)
# ゲームでは lightMapIntensity = light × π。8bit に入れるため 1.0 を超えないように割る
for i in range(0, len(a), 4):
    for c in range(3): a[i + c] = min(1., (a[i + c] / p98) ** (1 / 2.2))
img.pixels = a
LIGHT = p98 * 1.45   # ゲームの明るさ＝焼いた光の強さ（夜なので少し明るめに）
img.filepath_raw = OUT + '/alley_light.png'; img.file_format = 'PNG'; img.save()
for m in arena.data.materials:
    nt = m.node_tree
    for n in [n for n in nt.nodes if n.type in ('TEX_IMAGE', 'UVMAP')]: nt.nodes.remove(n)

# ================= まとめて書き出し：arena（焼き込み済みの 1 つのメッシュ＋ネオン）と bg =================
root = bpy.data.objects.new('arena', None); bpy.context.collection.objects.link(root)
arena.parent = root
for o in objs_neon: o.parent = root
bgr = bpy.data.objects.new('bg', None); bpy.context.collection.objects.link(bgr)
bpy.ops.object.select_all(action='DESELECT')
for o in objs_bg: o.select_set(True)
bpy.context.view_layer.objects.active = objs_bg[0]; bpy.ops.object.join(); bgm = bpy.context.active_object; bgm.name = 'bg_mesh'; bgm.parent = bgr
for o in list(bpy.data.objects):
    if o.type == 'LIGHT': bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=OUT + '/map_alley.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False, export_texcoords=True)
d = {'half': [22, 15], 'col': COL, 'spawnA': [[-19.5, 0, 0], [-19.5, 0, 4], [-19.5, 0, -4]], 'spawnB': [[19.5, 0, 0], [19.5, 0, -4], [19.5, 0, 4]],
     'sun': {'dir': [-.45, .8, .38], 'color': '#9fb4ff', 'power': 1.6}, 'sky': '#2a2050', 'light': round(LIGHT, 4)}
json.dump(d, open(OUT + '/alley.json', 'w'))
print('cols', len(COL), 'light', LIGHT)
