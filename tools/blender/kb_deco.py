"""屋上競馬場の飾り（Blender）→ keiba4.glb
ベンチ・街灯・植え込み（花）・木・生け垣・旗・パラソル席・屋台・ごみ箱。
座標は three の座標（x 右・y 上・z 手前、m）。各モデルの原点は床の中心、正面は +z（kb_env.py と同じ決まり）。
屋台の看板と旗の布は JS 側で絵を貼る板を名前付きで残す（UV は 0..1）"""
import sys, math, random
import bpy, bmesh
from mathutils import Vector, noise
# kb_env.py の道具（P3・bx・cy・beam・quad・prop・材質の作り方）をそのまま使う
_src = open('/home/claude/kb_env.py').read()
exec(_src[:_src.index('# ================= スタンド')])

LEAF1 = pmat('kd_leaf', srgb('2f6e2c'), .75, 0, .05)
LEAF2 = pmat('kd_leaf2', srgb('4a8a34'), .75, 0, .05)
LEAF3 = pmat('kd_leaf3', srgb('24552a'), .8)
BARK = pmat('kd_bark', srgb('4a3626'), .9)
SOIL = pmat('kd_soil', srgb('3a2a1e'), 1.)
IRON = pmat('kd_iron', srgb('1f2a24'), .45, .7, .2)
PAINT = pmat('kd_paint', srgb('2a3a34'), .5, .3, .3)
SLAT = pmat('kd_slat', srgb('9a6a3e'), .55, 0, .25)
FAB_R = pmat('kd_fabric_red', srgb('c8282c'), .7)
FAB_W = pmat('kd_fabric_white', srgb('f2efe8'), .7)
FAB_G = pmat('kd_fabric_green', srgb('1f6a3a'), .7)
CLOTH = pmat('kd_cloth', srgb('ffffff'), .6)          # 旗（JS で絵）
FLW = [pmat('kd_flower_' + c, srgb(c), .6) for c in ('e8384f', 'f6c934', 'ffffff', 'f08ac0', '8a5ad8')]
PLANT = pmat('kd_planter', srgb('c8c2b4'), .8)
random.seed(7)

def blob(name, r, x, y, z, m, sx=1., sy=1., sz=1., rough=.28, sub=2, seed=0):
    """木の葉・植え込み：でこぼこの球（ノイズで押し出す）"""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    off = Vector((seed * 3.1, seed * 1.7, seed * 2.3))
    for v in bm.verts:
        n = v.co.normalized(); k = 1 + rough * noise.noise(v.co * (2.2 / r) + off) + rough * .5 * noise.noise(v.co * (5. / r) + off)
        v.co = Vector((n.x * r * k * sx, n.y * r * k * sz, n.z * r * k * sy))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.parent = C; me.materials.append(m)
    o.location = P3(x, y, z)
    for p in me.polygons: p.use_smooth = True
    return o

# ================= ベンチ（幅 1.8m、座面は前 +z を向く） =================
prop('kb_bench')
for x in (-.78, .78):
    # 鋳物の脚：前脚・後ろ脚・ひじ掛け・背もたれの支え
    beam('bn_fleg', (x, 0, .26), (x, .44, .2), .028, IRON)
    beam('bn_bleg', (x, 0, -.24), (x, .44, -.16), .028, IRON)
    beam('bn_rail', (x, .42, .26), (x, .42, -.24), .026, IRON)
    beam('bn_back', (x, .42, -.2), (x, .88, -.32), .026, IRON)
    beam('bn_arm1', (x, .44, .26), (x, .66, .22), .024, IRON)
    beam('bn_arm2', (x, .66, .22), (x, .68, -.18), .024, IRON)
    for z in (.26, -.24): cy('bn_foot', .045, .03, x, .015, z, IRON, 10)
for k in range(5): bx('bn_seat', 1.78, .035, .085, 0, .45, .2 - k * .1, SLAT, .008, 2)
for k in range(3): bx('bn_bk', 1.78, .085, .03, 0, .56 + k * .11, -.235 - k * .025, SLAT, .008, 2, rx=math.radians(-15))

# ================= 街灯（高さ 4.6m、ランプ 2 つ） =================
prop('kb_lamp')
cy('lp_base', .2, .5, 0, .25, 0, PAINT, 16, r2=.15)
cy('lp_ring', .17, .06, 0, .53, 0, PAINT, 16)
cy('lp_pole', .075, 3.9, 0, 2.5, 0, PAINT, 12, r2=.055)
cy('lp_cap', .1, .12, 0, 4.48, 0, PAINT, 12)
for s in (-1, 1):
    beam('lp_arm', (0, 4.2, 0), (s * .55, 4.42, 0), .03, PAINT)
    beam('lp_arm2', (s * .1, 3.9, 0), (s * .45, 4.4, 0), .02, PAINT)
    cy('lp_hood', .2, .1, s * .62, 4.44, 0, PAINT, 16, r2=.06)
    cy('lp_glass', .16, .34, s * .62, 4.23, 0, LIT, 16, r2=.12)
    cy('lp_btm', .1, .05, s * .62, 4.04, 0, PAINT, 12)

# ================= 植え込み（コンクリートの鉢 1.6 × 0.6m、低木と花） =================
prop('kb_planter')
bx('pl_box', 1.6, .48, .62, 0, .24, 0, PLANT, .03, 3)
bx('pl_lip', 1.66, .05, .68, 0, .485, 0, PLANT, .015, 2)
bx('pl_soil', 1.5, .02, .52, 0, .47, 0, SOIL, .005, 1)
for i in range(3): blob('pl_bush', .32, -.48 + i * .48, .7, 0, [LEAF1, LEAF2][i % 2], 1.1, .8, .75, .3, 2, i)
for i in range(34):
    x = -.72 + random.random() * 1.44; z = .05 + random.random() * .22 if i % 3 else -.2 + random.random() * .1
    blob('pl_fl', .065, x, .62 + random.random() * .3, z, FLW[i % 5], 1, .75, 1, .15, 1, i)

# ================= 木（高さ 5.5m） =================
prop('kb_tree')
cy('tr_trunk', .2, 2.6, 0, 1.3, 0, BARK, 10, r2=.13)
cy('tr_root', .34, .18, 0, .09, 0, BARK, 10, r2=.2)
for a, h, L in ((0, 2.2, 1.1), (2.1, 2.5, 1.0), (4.2, 2.35, 1.0), (1.0, 2.8, .8)):
    beam('tr_br', (0, h, 0), (math.cos(a) * L * .7, h + L * .7, math.sin(a) * L * .7), .07, BARK, 6)
for i, (x, y, z, r) in enumerate([(0, 4.1, 0, 1.45), (.9, 3.5, .3, 1.0), (-.8, 3.6, -.4, 1.05), (.2, 3.4, -.95, .95), (-.3, 3.3, .95, .95), (.4, 4.9, .2, .9), (-.5, 4.6, -.2, .85)]):
    blob('tr_leaf', r, x, y, z, [LEAF1, LEAF2, LEAF3][i % 3], 1, .85, 1, .3, 3, i + 10)

# ================= 生け垣（長さ 3m） =================
prop('kb_hedge')
for i in range(4): blob('hg_leaf', .55, -1.12 + i * .75, .5, 0, [LEAF1, LEAF3][i % 2], 1.05, .95, .62, .22, 3, i + 30)
bx('hg_base', 3.0, .12, .5, 0, .06, 0, SOIL, .02, 1)

# ================= 旗（ポール 6m、布 1.8 × 1.2m。布は風になびく形） =================
prop('kb_flag')
cy('fg_pole', .045, 6.0, 0, 3.0, 0, STW, 10, r2=.035)
cy('fg_base', .16, .12, 0, .06, 0, STD, 12)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.07, location=P3(0, 6.05, 0)); o = bpy.context.active_object; o.name = 'fg_ball'; o.data.materials.append(YEL); o.parent = C
me = bpy.data.meshes.new('kb_flag_cloth'); W_, H_, nx, ny = 1.8, 1.2, 12, 6
vs, fs, uvs = [], [], []
for j in range(ny + 1):
    for i in range(nx + 1):
        u, v = i / nx, j / ny; x = .05 + u * W_; y = 5.85 - (1 - v) * H_; z = math.sin(u * 5.0) * .12 * u
        vs.append(P3(x, y, z)); uvs.append((u, v))
for j in range(ny):
    for i in range(nx):
        a = j * (nx + 1) + i; fs.append((a, a + 1, a + nx + 2, a + nx + 1))
me.from_pydata(vs, [], fs); uv = me.uv_layers.new(name='UVMap')
for l in me.loops: uv.data[l.index].uv = uvs[l.vertex_index]
me.materials.append(CLOTH); o = bpy.data.objects.new('kb_flag_cloth', me); bpy.context.collection.objects.link(o); o.parent = C
for p in me.polygons: p.use_smooth = True

# ================= パラソル席（丸テーブル＋いす 4 脚） =================
prop('kb_parasol')
cy('ps_top', .45, .04, 0, .74, 0, WHT, 24)
cy('ps_leg', .035, .7, 0, .37, 0, STD, 10)
cy('ps_foot', .26, .04, 0, .02, 0, STD, 16)
cy('ps_pole', .025, 2.3, 0, 1.45, 0, STW, 8)
# 傘：8 枚の布を赤と白で交互に
for k in range(8):
    a0, a1 = k / 8 * math.tau, (k + 1) / 8 * math.tau
    me = bpy.data.meshes.new('ps_cloth'); R0 = 1.25
    vv = [P3(0, 2.55, 0), P3(math.cos(a0) * R0, 2.12, math.sin(a0) * R0), P3(math.cos((a0 + a1) / 2) * R0 * 1.0, 2.15, math.sin((a0 + a1) / 2) * R0), P3(math.cos(a1) * R0, 2.12, math.sin(a1) * R0)]
    me.from_pydata(vv, [], [(0, 1, 2), (0, 2, 3)]); me.materials.append(FAB_R if k % 2 else FAB_W)
    o = bpy.data.objects.new('ps_cloth', me); bpy.context.collection.objects.link(o); o.parent = C
    bpy.context.view_layer.objects.active = o; mo = o.modifiers.new('s', 'SOLIDIFY'); mo.thickness = .012
for k in range(4):
    a = k / 4 * math.tau + math.pi / 4; cx, cz = math.cos(a) * .8, math.sin(a) * .8
    ry = -a - math.pi / 2
    for dx, dz in ((-.17, -.17), (.17, -.17), (-.17, .17), (.17, .17)):
        rx_, rz_ = dx * math.cos(ry) - dz * math.sin(ry), dx * math.sin(ry) + dz * math.cos(ry)
        beam('ps_cl', (cx + rx_, 0, cz + rz_), (cx + rx_, .44, cz + rz_), .015, STD, 6)
    s = bx('ps_cs', .42, .035, .42, cx, .45, cz, WHT, .01, 2, ry=-ry)
    bx('ps_cb', .42, .36, .03, cx - math.cos(a) * .2, .64, cz - math.sin(a) * .2, WHT, .01, 2, ry=-ry)

# ================= 屋台（幅 3m・奥行き 2m）。看板 kb_stall_sign は JS で絵 =================
prop('kb_stall')
bx('st_counter', 3.0, 1.0, .7, 0, .5, .6, WOOD, .02, 2)
bx('st_ctop', 3.1, .05, .8, 0, 1.025, .62, WHT, .01, 2)
bx('st_front', 2.9, .8, .02, 0, .5, .96, FAB_W, .005, 1)
bx('st_floor', 3.0, .04, 2.0, 0, .02, 0, CON2, .01, 1)
bx('st_wall', 3.0, 2.3, .08, 0, 1.15, -.96, WOOD, .02, 2)
for x in (-1.46, 1.46):
    for z in (-.95, .95): cy('st_post', .045, 2.5, x, 1.25, z, WOOD, 8)
bx('st_shelf', 2.6, .04, .35, 0, 1.4, -.75, WOOD, .01, 1)
bx('st_shelf2', 2.6, .04, .35, 0, 1.8, -.75, WOOD, .01, 1)
for i in range(9): cy('st_cup', .06, .14, -1.1 + i * .27, 1.49, -.75, [RED, YEL, WHT][i % 3], 10)
for i in range(6): bx('st_box', .3, .25, .25, -1. + i * .4, 1.95, -.75, [FAB_R, YEL, WHT][i % 3], .01, 1)
cy('st_grill', .3, .05, -.7, 1.07, .55, STD, 16)
bx('st_pan', .9, .06, .45, .5, 1.08, .55, STL, .01, 1)
# 縞のひさし（前へ傾く）
for k in range(10):
    bx('st_awn', .3, .03, 1.2, -1.35 + k * .3, 2.35, 1.2, FAB_R if k % 2 else FAB_W, .005, 1, rx=math.radians(-22))
for k in range(10):
    bx('st_val', .3, .18, .02, -1.35 + k * .3, 2.03, 1.75, FAB_R if k % 2 else FAB_W, .003, 1)
bx('st_roof', 3.2, .06, 2.2, 0, 2.58, -.05, WHT, .01, 2)
quad('kb_stall_sign', 2.6, .45, 0, 2.9, .2, SIGN)
bx('st_signbk', 2.7, .55, .06, 0, 2.9, .15, WOOD, .01, 1)
bx('st_lantern_l', .22, .34, .22, -1.62, 2.1, 1.0, RED, .05, 3)
bx('st_lantern_r', .22, .34, .22, 1.62, 2.1, 1.0, RED, .05, 3)

# ================= ごみ箱（分別 2 つ） =================
prop('kb_bin')
for s, m in ((-1, GRN), (1, STD)):
    cy('bi_body', .22, .82, s * .24, .41, 0, m, 20)
    cy('bi_lid', .235, .06, s * .24, .85, 0, STW, 20)
    cy('bi_hole', .1, .02, s * .24, .885, 0, BLK, 14)
    cy('bi_band', .225, .05, s * .24, .62, 0, STW, 20)

exec(_src[_src.index('# ================= まとめて書き出し'):_src.index("bpy.ops.export_scene.gltf(")])
bpy.ops.export_scene.gltf(filepath=outdir + '/keiba4.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)

if PREVIEW:
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .8, .95, 1)
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4; so = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(200))
    sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'CYCLES'
    if sc.render.engine == 'CYCLES': sc.cycles.samples = 16
    sc.render.resolution_x = 1400; sc.render.resolution_y = 700
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); bpy.context.active_object.data.materials.append(CON)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co; cam.lens = 30
    xs = {'kb_bench': -9, 'kb_lamp': -6.5, 'kb_planter': -4.5, 'kb_tree': -1.5, 'kb_hedge': 2, 'kb_flag': 5, 'kb_parasol': 8, 'kb_stall': 12, 'kb_bin': 15}
    for n, x in xs.items(): bpy.data.objects[n].location = (-x, 0, 0)
    co.location = (-3, 17, 4.0); d = Vector((-3, 0, 1.6)) - co.location; co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = outdir + '/deco.png'; bpy.ops.render.render(write_still=True)
