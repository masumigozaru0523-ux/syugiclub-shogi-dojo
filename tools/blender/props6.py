"""実戦タワー 1F ロビーのクリスマスツリー（Blender）→ props6.glb
飾りはまだ付けない、もみの木だけ。木の鉢・幹・段になった枝の層・垂れる枝先
正面は +Y、原点は床の中心。高さ約 3.6m"""
import sys, math
exec(open('/home/claude/props_lib.py').read())
outdir = sys.argv[-1]
random.seed(23)

NEED = mat('xt_needle', srgb('1b4326'), .82)
NEED2 = mat('xt_needle_tip', srgb('35703c'), .78)
BARK = mat('xt_bark', srgb('3e2818'), .92)
WOOD = mat('xt_tub_wood', srgb('6a4224'), .55, 0, .2)
BAND = mat('xt_tub_band', srgb('2a2a2c'), .4, .9)
SOIL = mat('xt_soil', srgb('22160e'), .95)

R = empty('xmas_tree')
H = 3.62                       # 木のてっぺん
BASE = .98                     # 一番下の枝の高さ

# ---- 鉢：木の樽（たが2本）----
prof = [(0, .02), (.44, .02), (.47, .06), (.5, .3), (.52, .52), (.5, .56), (0, .56)]
lathe('xt_tub', prof, WOOD, (0, 0, 0), R, 48)
for z in (.14, .44):
    torus('xt_band', .49 + (z - .14) * .07, .012, (0, 0, z), BAND, R)
cyl('xt_soil', .47, .02, (0, 0, .54), SOIL, 40, 0, R)

# ---- 幹 ----
cyl('xt_trunk', .07, 1.2, (0, 0, .55 + .6), BARK, 16, 0, R, r2=.05)

# ---- 枝の層（ギザギザのスカート）----
def skirt(name, z0, z1, r0, r1, n, jag, droop, m):
    bm = bmesh.new()
    top = [bm.verts.new((math.cos(a) * r1, math.sin(a) * r1, z1)) for a in [i / n * math.tau for i in range(n)]]
    bot = []
    for i in range(n):
        a = i / n * math.tau + random.uniform(-.04, .04)
        rr = r0 * (1 + (jag if i % 2 == 0 else -jag) + random.uniform(-.05, .05))
        bot.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, z0 - (droop if i % 2 == 0 else 0) - random.uniform(0, .03))))
    mid = []
    for i in range(n):   # 中ほどを少しふくらませる
        a = i / n * math.tau
        rm = (r0 * .62 + r1 * .38) * (1.08 + random.uniform(-.04, .04))
        mid.append(bm.verts.new((math.cos(a) * rm, math.sin(a) * rm, z0 * .55 + z1 * .45)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((bot[i], bot[j], mid[j], mid[i])); bm.faces.new((mid[i], mid[j], top[j], top[i]))
    cap = bm.verts.new((0, 0, z1 + .02)); [bm.faces.new((top[i], top[(i + 1) % n], cap)) for i in range(n)]
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o

def frond(z, a, L, r, droop, m):
    """枝先：細長い円すいを外向き・やや下向きに。小枝を左右に2本"""
    d = Vector((math.cos(a), math.sin(a), -droop)).normalized()
    out = []
    for k, (off, sc) in enumerate([(0, 1), (.35, .55), (-.35, .55)]):
        dd = Vector((math.cos(a + off), math.sin(a + off), -droop - .1 * abs(off))).normalized()
        st = Vector((0, 0, z)) + (d * L * .35 if k else Vector((0, 0, 0)))
        ll = L * sc
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r * sc, radius2=0, depth=ll, location=(0, 0, 0))
        o = bpy.context.active_object; o.name = 'xt_frond'
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(dd)
        o.location = st + dd * ll / 2
        o.data.materials.append(m); out.append(o)
    return out

parts_dark, parts_tip = [], []
TIERS = 9
for t in range(TIERS):
    f = t / (TIERS - 1)                                   # 0=下 1=上
    z0 = BASE + f * (H - BASE - .55)
    z1 = z0 + .62 - f * .18
    r0 = 1.18 * (1 - f) ** .95 + .16
    r1 = r0 * .38
    parts_dark.append(skirt('xt_tier', z0, z1, r0 * .8, r1, 24 - int(f * 10), .1, .06 + .05 * (1 - f), NEED))
    nf = int(34 - f * 20)
    for i in range(nf):
        a = (i + random.random() * .6) / nf * math.tau + t * .37
        L = r0 * random.uniform(.92, 1.1)
        parts_tip += frond(z0 + random.uniform(.1, .34), a, L, .075 + .035 * (1 - f), .4 + random.uniform(-.08, .12), NEED2 if random.random() < .55 else NEED)
# てっぺんの芽
bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=.13, radius2=0, depth=.62, location=(0, 0, H - .25))
tip = bpy.context.active_object; tip.name = 'xt_leader'; tip.data.materials.append(NEED2); parts_tip.append(tip)

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = name; o.parent = R
    # 葉の面をざらつかせる（ほんの少し頂点をずらす）
    for v in o.data.vertices: v.co += Vector((random.uniform(-.012, .012), random.uniform(-.012, .012), random.uniform(-.01, .01)))
    return o
join(parts_dark, 'xt_foliage')
ft = join(parts_tip, 'xt_fronds')
for p in ft.data.polygons: p.use_smooth = False

bpy.ops.export_scene.gltf(filepath=outdir + '/props6.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)
tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
print('exported props6 tris', tris)
