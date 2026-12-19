"""ガチデュエルの新ステージ 2 つ（Blender）
  yard   … 雪の貨物ヤード（くもりの昼。貨車・コンテナ・信号所・雪の山）
  temple … 砂漠の遺跡（晴れ。三段のピラミッド・こわれた柱・アーチ・やしの木）
使い方：python3 du_maps2.py <出力フォルダ> <yard|temple> [サンプル数]
→ map_<id>.glb・<id>.json・<id>_light.png
道具（箱・階段・文字・UV・材質）は du_alley.py のものを使う。地図は点対称（(x, z) → (−x, −z)）"""
import sys, math, random, json
_src = open('/home/claude/du_alley.py').read()
_argv = sys.argv[:]; MAPID = _argv[2]; sys.argv = [_argv[0], _argv[1], _argv[3] if len(_argv) > 3 else '48']
exec(_src[:_src.index('# ================= 地面と外まわり')])
random.seed({'yard': 11, 'temple': 23}[MAPID])

def cylv(x, z, r, y0, y1, m, col=True, lst=None, mirror=True, seg=14, cr=None):
    """立った円柱（見た目）。当たり判定は内側の四角（r × 0.85）"""
    for s in ((1, -1) if mirror else (1,)):
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=y1 - y0, vertices=seg, location=B(x * s, (y0 + y1) / 2, z * s))
        o = bpy.context.active_object; o.data.materials.append(m); (lst if lst is not None else objs_arena).append(o)
        if col: k = (cr or r * .85); COL.append([round(x * s - k, 3), y0, round(z * s - k, 3), round(x * s + k, 3), y1, round(z * s + k, 3), 1])
def lump(x, y, z, r, m, sx=1, sy=.6, sz=1, lst=None, mirror=True, seed=0):
    """雪の山・砂の山（当たり判定なしの飾り。当たりは別に低い箱で）"""
    for s in ((1, -1) if mirror else (1,)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=B(x * s, y, z * s), segments=16, ring_count=8)
        o = bpy.context.active_object; o.scale = (sx, sz, sy); o.data.materials.append(m)
        for p in o.data.polygons: p.use_smooth = True
        (lst if lst is not None else objs_arena).append(o)
def outer_walls(h=14):
    for c in ([-23, 0, -16, -22, h, 16, 0], [-23, 0, -16, 23, h, -15, 0], [22, 0, -16, 23, h, 16, 0], [-23, 0, 15, 23, h, 16, 0]): COL.append(c)

if MAPID == 'yard':
    SNOW = M('snow', 'eef2f6', rough=.9); ICE = M('stone', '9aa6b4'); RAIL = M('metal', '6a6e74', rough=.4)
    CAR1 = M('car_red', '8a2a22'); CAR2 = M('car_blue', '2a4a7a'); CAR3 = M('car_green', '2f5a3a'); CONT = M('cont_orange', 'c86a2a'); SLEEP = M('wood', '5a4030')
    LAMP = M('neonW', 'fff1d8', 5); SIG = M('neonR', 'ff3a3a', 6); SIGG = M('neonC', '3aff8a', 6)
    box(-22, -1, -15, 22, 0, 15, SNOW, mirror=False)
    # 線路 2 本（奥と手前）：枕木とレール
    for z0 in (6.0, -6.0):
        for x in range(-21, 22, 1): box(x - .12, 0, z0 - 1.25, x + .12, .08, z0 + 1.25, SLEEP, col=False, mirror=False)
        for dz in (-.75, .75): box(-22, .08, z0 + dz - .05, 22, .2, z0 + dz + .05, RAIL, col=False, mirror=False)
    # 貨車（屋根に上がれる：端に段）
    def wagon(x0, x1, z, m):
        box(x0, .35, z - 1.35, x1, 2.75, z + 1.35, m)
        box(x0 - .05, 2.75, z - 1.42, x1 + .05, 2.9, z + 1.42, RAIL)                      # 屋根
        for xx in (x0 + 1.2, x1 - 1.2):
            for dz in (-.75, .75): cylv(xx, z + dz, .38, 0, .76, DARK, col=False, seg=12)   # 車輪
        box(x0 + .3, 0, z - 1.0, x1 - .3, .35, z + 1.0, DARK)                             # 台車
        for k in range(int((x1 - x0) / 1.2)): box(x0 + .5 + k * 1.2, .6, z + 1.35, x0 + .58 + k * 1.2, 2.6, z + 1.4, RAIL, col=False)   # 側面のすじ
        box((x0 + x1) / 2 - .9, .8, z + 1.36, (x0 + x1) / 2 + .9, 2.4, z + 1.42, DARK, col=False)   # 扉
    wagon(-15.5, -8.5, 6.0, CAR1); wagon(-5.5, 1.5, 6.0, CAR2)
    stairs(-17.5, 4.65, 7.35, 6, 2.9 / 6, .33, 1, ICE)      # 左の貨車へ上がる段（x=-17.5 → -15.5）
    # コンテナの山（角）
    box(-21.0, 0, 9.5, -15.0, 2.6, 13.6, CONT); box(-20.6, 2.6, 10.0, -17.6, 5.2, 13.2, CAR3)
    box(-13.0, 0, 10.8, -7.0, 2.6, 13.6, CAR3)
    # 信号所（まん中の小屋：屋根に上がれる）
    box(-2.4, 0, -1.6, 2.4, 2.8, 1.6, WALL, mirror=False); box(-2.6, 2.8, -1.8, 2.6, 2.95, 1.8, ROOF, mirror=False)
    for x0, z0, x1, z1 in [(-2.6, 1.65, 2.6, 1.8), (-2.6, -1.8, -2.45, .3)]: box(x0, 2.95, z0, x1, 3.8, z1, RAIL, mirror=True)   # 階段の上がり口はあけておく
    stairs(4.6, -1.6, -.4, 6, 2.95 / 6, .366, -1, ICE)        # 右から上る（x=4.6 → 2.4）
    box(-2.0, 1.2, -1.62, 2.0, 2.2, -1.58, DARK, col=False, mirror=True)                 # 窓
    # 信号機
    for x, z in ((-11, 2.2), (9, -2.2)):
        box(x - .08, 0, z - .08, x + .08, 4.4, z + .08, RAIL, col=False, mirror=False)
        box(x - .3, 3.6, z - .2, x + .3, 4.6, z + .2, DARK, col=False, mirror=False)
        box(x - .12, 4.2, z + .2, x + .12, 4.44, z + .24, SIG, col=False, lst=objs_neon, mirror=False)
        box(x - .12, 3.8, z + .2, x + .12, 4.04, z + .24, SIGG, col=False, lst=objs_neon, mirror=False)
    # 雪の山・木箱・ドラム缶（低い盾）
    for x, z, w in ((-9.5, -1.5, 1.4), (-17.5, -2.0, 1.2), (-5.5, 11.0, 1.3), (-11.5, -10.5, 1.5)):
        box(x - w * .8, 0, z - w * .5, x + w * .8, 1.0, z + w * .5, SNOW); lump(x, .6, z, w, SNOW, 1.15, .62, .75)
    box(-7.0, 0, -12.6, -5.8, 1.15, -11.4, WOOD); box(-6.8, 1.15, -12.4, -6.0, 1.75, -11.6, WOOD)
    box(-19.0, 0, -6.6, -18.0, 1.2, -5.6, RAIL)
    # 倉庫の壁（奥）・フェンス
    for xa, xb, h, m in ((-22, -12, 6.5, WALL), (-12, 2, 5.0, WALL2), (2, 12, 7.0, WALL), (12, 22, 5.5, WALL2)):
        box(xa, 0, 13.8, xb, h, 15, m); box(xa, h, 13.6, xb, h + .2, 15, ROOF, col=False)
        box(xa - .02, h + .2, 13.6, xb + .02, h + .45, 15, SNOW, col=False)           # 屋根の雪
        for k in range(int((xb - xa) / 2.5)): box(xa + 1 + k * 2.5, 3.2, 13.74, xa + 2 + k * 2.5, 4.4, 13.8, DARK, col=False)
    box(-22, 0, -13.8, -21.2, 4.0, 13.8, TA, mirror=False); box(21.2, 0, -13.8, 22, 4.0, 13.8, TB, mirror=False); box(-22, 4.0, -13.8, -21.2, 4.25, 13.8, SNOW, col=False)
    # 街灯（ヤードの照明）
    for x, z in ((-13, -3.2), (-1, 4.0), (1, -4.0), (13, 3.2)):
        box(x - .08, 0, z - .08, x + .08, 6.0, z + .08, RAIL, col=False, mirror=False)
        box(x - .5, 5.9, z - .2, x + .5, 6.1, z + .2, LAMP, col=False, lst=objs_neon, mirror=False)
    text('JISSEN', .9, -7, 4.2, 13.7, math.pi, SIG, objs_neon); text('貨物', .9, 7, 4.6, 13.7, math.pi, SIGG, objs_neon)
    outer_walls()
    # 遠く：雪の山と林
    BGM = M('bg_snow', 'c8d0dc'); TREE = M('bg_tree', '3a5a48')
    for i in range(46):
        a = random.random() * math.tau; r = 45 + random.random() * 80; x, z = math.cos(a) * r, math.sin(a) * r
        if abs(x) < 30 and abs(z) < 22: continue
        lump(x, -2, z, 8 + random.random() * 14, BGM, 1, .45 + random.random() * .3, 1, lst=objs_bg, mirror=False)
        for k in range(3): bpy.ops.mesh.primitive_cone_add(radius1=1.6, depth=6, vertices=8, location=B(x + random.uniform(-6, 6), 3, z + random.uniform(-6, 6))); o = bpy.context.active_object; o.data.materials.append(TREE); objs_bg.append(o)
    WORLD = ((.78, .84, .94, 1), 1.1); SUN = {'dir': [.35, .75, .55], 'color': '#f2f6ff', 'power': 2.6}; SKY = '#c8d6ea'; LAMPS = []; BOOST = 1.15
else:
    SAND = M('sand', 'd8b98a', rough=.95); SST = M('stone', 'c8a070'); SST2 = M('wall', 'b88a5a'); GOLD = M('gold', 'e0b040', rough=.35)
    PALM = M('leaf', '3a7a3a'); TRUNK = M('wood', '7a5a3a'); CLOTH = M('teamB', '3a8ae0'); FIRE = M('neonY', 'ffb43a', 6)
    box(-22, -1, -15, 22, 0, 15, SAND, mirror=False)
    # まん中：三段のピラミッド（東西に階段）
    for k, (hx, hz) in enumerate(((5.2, 4.2), (3.8, 3.0), (2.4, 1.8))):
        box(-hx, k * 1.0, -hz, hx, (k + 1) * 1.0, hz, SST if k % 2 == 0 else SST2, mirror=False)
    for sgn in (1, -1):                                   # 1 段目・2 段目・3 段目への階段（左右）
        x0 = -5.2 * sgn
        for k in range(4): box(min(x0 - sgn * (k + 1) * .5, x0 - sgn * k * .5), 0, -.9, max(x0 - sgn * (k + 1) * .5, x0 - sgn * k * .5), 1.0 - k * .25, .9, SST2, mirror=False)
        x1 = -3.8 * sgn
        for k in range(4): box(min(x1 - sgn * (k + 1) * .35, x1 - sgn * k * .35), 1.0, -.7, max(x1 - sgn * (k + 1) * .35, x1 - sgn * k * .35), 2.0 - k * .25, .7, SST2, mirror=False)
        x2 = -2.4 * sgn
        for k in range(4): box(min(x2 - sgn * (k + 1) * .35, x2 - sgn * k * .35), 2.0, -.6, max(x2 - sgn * (k + 1) * .35, x2 - sgn * k * .35), 3.0 - k * .25, .6, SST2, mirror=False)
    box(-.6, 3.0, -.6, .6, 3.5, .6, GOLD, col=False, mirror=False)                   # 頂上の金の台
    # こわれた柱の列（高さを変えて）
    for i, (x, z, h) in enumerate(((-9, 6.5, 4.2), (-12, 6.5, 2.0), (-15, 6.5, 4.2), (-9, -6.5, 1.4), (-15, -6.5, 3.4), (-18, 9.5, 4.2))):
        cylv(x, z, .55, 0, h, SST, seg=16); box(x - .7, 0, z - .7, x + .7, .3, z + .7, SST2, col=False)
        if h > 4: box(x - .75, h, z - .75, x + .75, h + .3, z + .75, SST2)
    box(-15.75, 4.5, 6.0, -8.25, 4.9, 7.0, SST2)                                       # 柱の上の梁（下をくぐれる）
    # アーチ（下を通れる門）
    for z in (-11.0,):
        box(-10.6, 0, z - .6, -9.6, 3.8, z + .6, SST); box(-6.4, 0, z - .6, -5.4, 3.8, z + .6, SST)
        box(-10.8, 3.8, z - .7, -5.2, 4.6, z + .7, SST2)
    # 低い遺跡の壁（盾）
    for x0, z0, x1, z1, h in ((-19.5, -2.8, -17.8, 2.8, 1.25), (-13.5, 1.8, -12.6, 4.2, 1.9), (-7.5, 9.8, -3.0, 10.6, 1.4), (-3.5, -13.6, 2.0, -12.8, 1.1), (-12.5, -4.5, -10.5, -3.6, 1.2)):
        box(x0, 0, z0, x1, h, z1, SST2)
        for k in range(3): box(x0 + random.random() * (x1 - x0 - .4), h, z0, min(x1, x0 + .4 + random.random() * (x1 - x0)), h + random.random() * .35, z1, SST2, col=False)
    # 砂の山（低い盾）
    for x, z, w in ((-16.5, 11.5, 1.6), (-4.5, 6.6, 1.2), (-19.5, -10.5, 1.8)):
        box(x - w * .7, 0, z - w * .45, x + w * .7, .9, z + w * .45, SAND); lump(x, .45, z, w, SAND, 1.2, .5, .8)
    # 奥の大きな壁（神殿のへり）と、チームの旗
    for xa, xb, h in ((-22, -10, 6.0), (-10, -2, 4.5), (-2, 10, 7.5), (10, 22, 5.0)):
        box(xa, 0, 13.8, xb, h, 15, SST2); box(xa - .05, h, 13.6, xb + .05, h + .35, 15, SST, col=False)
        for k in range(int((xb - xa) / 3)): box(xa + 1.2 + k * 3, 1.0, 13.74, xa + 1.8 + k * 3, h - .8, 13.8, SST, col=False)   # 浮き彫りの柱
    box(-22, 0, -13.8, -21.2, 4.2, 13.8, TA, mirror=False); box(21.2, 0, -13.8, 22, 4.2, 13.8, TB, mirror=False)
    for x in (-18, -6, 6, 18): box(x - .7, 2.2, 13.55, x + .7, 5.0, 13.6, CLOTH if x > 0 else TA, col=False, mirror=False)   # 垂れ幕
    # かがり火
    for x, z in ((-6.2, 5.0), (6.2, -5.0), (-6.2, -5.0), (6.2, 5.0)):
        box(x - .25, 0, z - .25, x + .25, 1.1, z + .25, DARK, col=True, mirror=False)
        bpy.ops.mesh.primitive_cone_add(radius1=.28, depth=.7, vertices=10, location=B(x, 1.45, z)); o = bpy.context.active_object; o.data.materials.append(FIRE); objs_neon.append(o)
    # やしの木（飾り）
    for x, z in ((-20, 6), (-14, -12.5), (-8, 12.5)):
        for s in (1, -1):
            for k in range(6):
                a0 = .08 * k; bpy.ops.mesh.primitive_cylinder_add(radius=.22 - k * .02, depth=1.0, vertices=8, location=B(x * s + math.sin(a0) * k * .2, .5 + k * .95, z * s)); o = bpy.context.active_object; o.data.materials.append(TRUNK); objs_arena.append(o)
            for k in range(7):
                a = k / 7 * math.tau; bpy.ops.mesh.primitive_cone_add(radius1=.5, depth=2.6, vertices=4, location=B(x * s + math.cos(a) * 1.1, 6.1, z * s + math.sin(a) * 1.1)); o = bpy.context.active_object
                o.rotation_euler = (math.cos(a) * 1.25, math.sin(a) * -1.25, 0); o.scale = (1, .25, 1); o.data.materials.append(PALM); objs_arena.append(o)
    outer_walls()
    BGM = M('bg_dune', 'd8b080'); BGM2 = M('bg_dune2', 'c89a6a')
    for i in range(40):
        a = random.random() * math.tau; r = 48 + random.random() * 90; x, z = math.cos(a) * r, math.sin(a) * r
        if abs(x) < 30 and abs(z) < 22: continue
        lump(x, -3, z, 10 + random.random() * 16, BGM if i % 2 else BGM2, 1.4, .3 + random.random() * .25, 1, lst=objs_bg, mirror=False)
    for x, z, s in ((70, 40, 22), (-80, -60, 30)):
        bpy.ops.mesh.primitive_cone_add(radius1=s, depth=s * 1.1, vertices=4, location=B(x, s * .55 - 1, z)); o = bpy.context.active_object; o.data.materials.append(BGM2); objs_bg.append(o)
    WORLD = ((.95, .85, .7, 1), 1.0); SUN = {'dir': [.5, .8, -.3], 'color': '#fff0d0', 'power': 4.4}; SKY = '#a8d0f0'; LAMPS = []; BOOST = 1.0

# ================= UV（0 番：1m ごとのタイル、1 番：焼き込み） =================
exec(_src[_src.index('# ================= UV'):_src.index('# ================= 焼き込み')])
# ================= 焼き込み（空の光と物の陰。日なたの光はゲームの太陽が出す） =================
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = False
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = WORLD[0]; bg.inputs[1].default_value = WORLD[1]
img = bpy.data.images.new('LM', 1024, 1024, float_buffer=True)
for m in arena.data.materials:
    nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'LM'; nt.links.new(uvn.outputs[0], n.inputs[0])
    for x in nt.nodes: x.select = False
    n.select = True; nt.nodes.active = n
bpy.ops.object.select_all(action='DESELECT'); arena.select_set(True); bpy.context.view_layer.objects.active = arena
sc.render.bake.margin = 4
print('baking…', flush=True)
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, uv_layer='LM')
import array
a = array.array('f', list(img.pixels))
lum = sorted(a[i] * .3 + a[i + 1] * .55 + a[i + 2] * .15 for i in range(0, len(a), 4 * 7)); p98 = lum[int(len(lum) * .985)] or 1
for i in range(0, len(a), 4):
    for c in range(3): a[i + c] = min(1., (a[i + c] / p98) ** (1 / 2.2))
img.pixels = a; img.filepath_raw = OUT + f'/{MAPID}_light.png'; img.file_format = 'PNG'; img.save()
LIGHT = p98 * BOOST
for m in arena.data.materials:
    nt = m.node_tree
    for n in [n for n in nt.nodes if n.type in ('TEX_IMAGE', 'UVMAP')]: nt.nodes.remove(n)
root = bpy.data.objects.new('arena', None); bpy.context.collection.objects.link(root); arena.parent = root
for o in objs_neon: o.parent = root
bgr = bpy.data.objects.new('bg', None); bpy.context.collection.objects.link(bgr)
bpy.ops.object.select_all(action='DESELECT')
for o in objs_bg: o.select_set(True)
bpy.context.view_layer.objects.active = objs_bg[0]; bpy.ops.object.join(); bgm = bpy.context.active_object; bgm.name = 'bg_mesh'; bgm.parent = bgr
for o in list(bpy.data.objects):
    if o.type == 'LIGHT': bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=OUT + f'/map_{MAPID}.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False, export_texcoords=True)
d = {'half': [22, 15], 'col': COL, 'spawnA': [[-19.5, 0, 0], [-19.5, 0, 4], [-19.5, 0, -4]], 'spawnB': [[19.5, 0, 0], [19.5, 0, -4], [19.5, 0, 4]], 'sun': SUN, 'sky': SKY, 'light': round(LIGHT, 4)}
json.dump(d, open(OUT + f'/{MAPID}.json', 'w'))
print('cols', len(COL), 'light', LIGHT, flush=True)
