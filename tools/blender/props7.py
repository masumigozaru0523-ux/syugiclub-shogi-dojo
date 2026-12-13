"""実戦タワー 2F（将棋の階）の和の小物（Blender）→ props7.glb
囲炉裏（自在鉤と鉄瓶）・門松・盆栽（台つき）・行灯
正面は +Y、原点は床の中心。燃える炭は wa_ember、行灯の和紙は wa_paper（JS で光らせる）"""
import sys, math
exec(open('/home/claude/props_lib.py').read())
outdir = sys.argv[-1]
random.seed(31)

KEYAKI = mat('wa_keyaki', srgb('6a3e1e'), .38, 0, .35)       # 欅（炉縁）
DARKW = mat('wa_darkwood', srgb('2e1c10'), .5)
ASH = mat('wa_ash', srgb('b9b2a6'), .98)
CHAR = mat('wa_charcoal', srgb('151312'), .9)
EMBER = mat('wa_ember', srgb('ff5a14'), .6)
IRON = mat('wa_iron', srgb('2a2826'), .55, .8)
BAMBOO = mat('wa_bamboo', srgb('6f9a3c'), .35, 0, .3)
BAMIN = mat('wa_bamboo_in', srgb('e8dcb0'), .7)
STRAW = mat('wa_straw', srgb('c9a964'), .95)
ROPE = mat('wa_rope', srgb('8a6a36'), .9)
PINE = mat('wa_pine', srgb('1d4a26'), .8)
PINE2 = mat('wa_pine2', srgb('2f6a34'), .8)
PLUMR = mat('wa_plum_red', srgb('c8102e'), .5)
PLUMW = mat('wa_plum_white', srgb('f6f1ea'), .6)
GLAZE = mat('wa_glaze', srgb('2c4a6e'), .18, 0, .8)
BARK = mat('wa_bonsai_bark', srgb('4a3626'), .9)
PAPER = mat('wa_paper', srgb('f6ead0'), .9)
LACQ = mat('wa_lacquer', srgb('1a0e08'), .25, 0, .8)

def sel_join(objs, name, parent):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join()
    o = bpy.context.active_object; o.name = name; o.parent = parent; return o

# ================= 囲炉裏 =================
I = empty('wa_irori')
S = 1.7
for k in range(4):   # 炉縁（4本の角材、角は留め）
    a = k * math.pi / 2
    c = cube('wi_rim', (S, .16, .14), (0, 0, 0), KEYAKI, .015, 3)
    c.rotation_euler = (0, 0, a); c.location = (math.sin(a) * (S / 2 - .08), -math.cos(a) * (S / 2 - .08), .07); c.parent = I
cube('wi_ash', (S - .3, S - .3, .04), (0, 0, .02), ASH, 0, 1, I)
for i in range(14):   # 炭（いくつかは赤く燃えている）
    c = cube('wi_char', (random.uniform(.08, .16), random.uniform(.05, .08), random.uniform(.04, .07)), (0, 0, 0), EMBER if i % 3 == 0 else CHAR, .01, 2)
    c.rotation_euler = (random.uniform(-.3, .3), random.uniform(-.3, .3), random.uniform(0, math.pi)); c.location = (random.uniform(-.22, .22), random.uniform(-.22, .22), .07); c.parent = I
# 自在鉤：天井から下がる竹の筒・横木（魚の形）・鉤
cyl('wi_pole', .035, 3.0, (0, 0, 2.7), BAMBOO, 12, 0, I)
for z in (1.6, 2.2, 2.8, 3.4, 4.0): cyl('wi_node', .04, .03, (0, 0, z), BAMBOO, 12, 0, I)
cyl('wi_rod', .012, .9, (0, 0, 1.05), IRON, 8, 0, I)
fish = cube('wi_yokogi', (.5, .07, .14), (0, 0, 0), KEYAKI, .03, 3); fish.location = (0, 0, 1.25); fish.parent = I
cube('wi_tail', (.1, .05, .18), (.27, 0, 1.25), KEYAKI, .02, 2, I)
torus('wi_hook', .045, .009, (0, 0, .64), IRON, I, (math.pi / 2, 0, 0))
# 鉄瓶
prof = [(0, 0), (.13, 0), (.17, .04), (.19, .1), (.18, .16), (.13, .2), (.06, .215), (.03, .23), (0, .23)]
lathe('wi_kettle', prof, IRON, (0, 0, .34), I, 32)
sphere('wi_knob', .025, (0, 0, .585), IRON, I, 10)
sp = cyl('wi_spout', .018, .16, (0, 0, 0), IRON, 10, 0, None, (0, 0, 0), .028); sp.rotation_euler = (0, math.radians(55), 0); sp.location = (.22, 0, .47); sp.parent = I
torus('wi_handle', .17, .012, (0, 0, .6), IRON, I, (math.pi / 2, 0, 0))
# 灰の上の五徳は無し（自在鉤で吊る）。湯気は JS で

# ================= 門松 =================
K = empty('wa_kadomatsu')
lathe('wk_base', [(0, 0), (.34, 0), (.36, .05), (.34, .5), (.36, .55), (0, .55)], STRAW, (0, 0, 0), K, 40)
for z in (.12, .3, .46): torus('wk_rope', .355, .018, (0, 0, z), ROPE, K)
def bamboo(x, y, h, r=.055):
    bm = bmesh.new(); n = 20
    bot = [bm.verts.new((x + math.cos(i / n * math.tau) * r, y + math.sin(i / n * math.tau) * r, .3)) for i in range(n)]
    top = []
    for i in range(n):
        cx, cy = math.cos(i / n * math.tau), math.sin(i / n * math.tau)
        top.append(bm.verts.new((x + cx * r, y + cy * r, h - (cx + 1) * r * 1.6)))   # 斜めに切る
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((bot[i], bot[j], top[j], top[i]))
    f = bm.faces.new(top)
    me = bpy.data.meshes.new('wk_bamboo'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('wk_bamboo', me); bpy.context.collection.objects.link(o); o.data.materials.append(BAMBOO); o.data.materials.append(BAMIN)
    o.data.polygons[-1].material_index = 1
    for p in o.data.polygons[:-1]: p.use_smooth = True
    o.parent = K
    for z in (h * .45, h * .7): cyl('wk_node', r * 1.08, .025, (x, y, z), BAMBOO, 16, 0, K)
bamboo(0, .05, 1.75); bamboo(-.1, -.08, 1.45); bamboo(.11, -.07, 1.2)
# 松の小枝（細い針の束）
needles = []
for i in range(46):
    a = i / 46 * math.tau + random.uniform(-.1, .1); z = random.uniform(.55, .95); L = random.uniform(.25, .42)
    bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=.05, radius2=0, depth=L, location=(0, 0, 0))
    o = bpy.context.active_object; d = Vector((math.cos(a), math.sin(a), random.uniform(.2, .9))).normalized()
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    o.location = Vector((math.cos(a) * .2, math.sin(a) * .2, z)) + d * L / 2
    o.data.materials.append(PINE if i % 2 else PINE2); needles.append(o)
sel_join(needles, 'wk_pine', K)
for i in range(7):   # 梅の花
    a = i * 1.1; sphere('wk_plum', .035, (math.cos(a) * .3, math.sin(a) * .3, .8 + (i % 3) * .07), PLUMR if i % 2 else PLUMW, K, 10)

# ================= 盆栽（台つき） =================
N = empty('wa_bonsai')
cube('wn_stand', (.7, .42, .05), (0, 0, .42), LACQ, .01, 2, N)
for sx in (-1, 1):
    for sy in (-1, 1): cube('wn_leg', (.05, .05, .4), (sx * .3, sy * .17, .2), LACQ, .005, 1, N)
cube('wn_pot', (.5, .3, .1), (0, 0, .5), GLAZE, .02, 3, N)
cube('wn_soil', (.46, .26, .02), (0, 0, .55), mat('wn_moss', srgb('3e5a26'), .95), 0, 1, N)
trunk = []
pts = [(0, 0, .55), (.04, 0, .68), (-.03, .01, .8), (.05, -.01, .92), (.12, 0, 1.0), (.2, .02, 1.04)]
for (a, b) in zip(pts, pts[1:]):
    va, vb = Vector(a), Vector(b); d = vb - va
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=.035 - .004 * len(trunk), depth=d.length * 1.15, location=(0, 0, 0))
    o = bpy.context.active_object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); o.location = (va + vb) / 2
    o.data.materials.append(BARK); trunk.append(o)
sel_join(trunk, 'wn_trunk', N)
pads = []
for (x, y, z, s) in [(-.1, 0, .9, .16), (.08, .03, 1.0, .18), (.22, 0, 1.06, .14), (-.02, -.02, 1.1, .12), (.15, .04, 1.16, .1)]:
    for k in range(5):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s * random.uniform(.5, .8), location=(x + random.uniform(-s, s) * .6, y + random.uniform(-s, s) * .4, z + random.uniform(-.02, .03)))
        o = bpy.context.active_object; o.scale = (1, 1, .45); o.data.materials.append(PINE if k % 2 else PINE2); pads.append(o)
sel_join(pads, 'wn_pads', N)

# ================= 行灯 =================
A = empty('wa_andon')
cube('wa_base', (.42, .42, .04), (0, 0, .02), LACQ, .01, 2, A)
for sx in (-1, 1):
    for sy in (-1, 1): cube('wa_leg', (.035, .035, .86), (sx * .19, sy * .19, .45), LACQ, .005, 1, A)
for z in (.12, .5, .86):
    for k in range(4):
        a = k * math.pi / 2; c = cube('wa_bar', (.4, .03, .03), (0, 0, 0), LACQ, .004, 1); c.rotation_euler = (0, 0, a); c.location = (math.sin(a) * .19, -math.cos(a) * .19, z); c.parent = A
pp = cube('wa_paper', (.34, .34, .7), (0, 0, .49), PAPER, 0, 1, A)
cube('wa_top', (.46, .46, .03), (0, 0, .89), LACQ, .01, 2, A)
torus('wa_ring', .06, .01, (0, 0, .95), LACQ, A, (math.pi / 2, 0, 0))

bpy.ops.export_scene.gltf(filepath=outdir + '/props7.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)
print('exported props7')
