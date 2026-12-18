"""(元) 競馬場まわりの小物（Blender）→ keiba2.glb
スタンド（1 区画 24m）・大型ビジョン・ゲートの 1 枠と端の塔・ゴール板・自動発売機・壁のテレビ・記入台・観客席の長いす。
座標は three の座標（x 右・y 上・z 手前、m）で書き、P3 で Blender に直す。各モデルの原点は床の中心、正面は +z。
絵（看板・画面・番号）は JS 側で貼る板を名前付きで残す（UV は 0..1）"""
import sys, math
import bpy, bmesh
exec(open('/home/claude/props_lib.py').read())
outdir = sys.argv[1]
PREVIEW = '--preview' in sys.argv
def P3(x, y, z): return (-x, z, y)
def S3(w, h, d): return (w, d, h)
def pmat(name, col, rough, metal=0., coat=0., emit=None):
    m = mat(name, col, rough, metal, coat); b = m.node_tree.nodes['Principled BSDF']
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 1.0
    return m
CON = pmat('du_concrete', srgb('b9b6ae'), .85)
CON2 = pmat('du_concrete_d', srgb('8e8b84'), .9)
STL = pmat('du_steel', srgb('dfe2e6'), .3, 1)
STW = pmat('du_steel_white', srgb('f0f1f3'), .35, .2, .3)
STD = pmat('du_steel_dark', srgb('3a3d44'), .4, .6)
GLS = pmat('du_glass', srgb('1a2a3a'), .05, .2, 1)
SEATG = pmat('du_seat_green', srgb('1f6a3a'), .45, 0, .4)
SEATW = pmat('du_seat_white', srgb('e8e8e8'), .45, 0, .4)
ROOF = pmat('du_roof', srgb('e9ebee'), .5, .1)
SIGN = pmat('du_sign', srgb('ffffff'), .5)           # 看板の板（JS で絵）
SCR = pmat('du_screen', srgb('000000'), .2)           # 画面（JS で絵）
BLK = pmat('du_black', srgb('0c0c0e'), .35, .2, .6)
RED = pmat('du_red', srgb('c81e24'), .4, 0, .3)
GRN = pmat('du_green', srgb('1c6a3a'), .45, 0, .3)
PADM = pmat('du_pad', srgb('2a6a3a'), .8)
YEL = pmat('du_yellow', srgb('f2c020'), .4)
WHT = pmat('du_white', srgb('f4f4f2'), .5)
WOOD = pmat('du_wood', srgb('8a5a30'), .45, 0, .3)
RUB = pmat('du_rubber', srgb('151517'), .85)
LIT = pmat('du_light', srgb('fff6e0'), .3, 0, 0, srgb('fff1d0'))

C = None
def prop(name):
    global C
    C = empty(name); return C
def fin(o, smooth=True):
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def bx(name, w, h, d, x, y, z, m, bev=.01, segs=2, ry=0., rx=0.):
    o = cube(name, S3(w, h, d), (0, 0, 0), m, bev, segs, C)
    o.rotation_euler = (rx, 0, -ry)
    o.location = P3(x, y, z); return o
def cy(name, r, h, x, y, z, m, verts=16, axis='y', r2=None):
    rot = {'y': (0, 0, 0), 'x': (0, math.pi / 2, 0), 'z': (math.pi / 2, 0, 0)}[axis]
    return cyl(name, r, h, P3(x, y, z), m, verts, 0, C, rot=rot, r2=r2)
def beam(name, a, b, r, m, verts=8):
    """2 点を結ぶ丸い鋼管"""
    A, B = Vector(P3(*a)), Vector(P3(*b)); d = B - A
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, vertices=verts, location=(A + B) / 2)
    o = bpy.context.active_object; o.name = name; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); o.data.materials.append(m); o.parent = C
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o
def quad(name, w, h, x, y, z, m, ry=0., rx=0.):
    """JS で絵を貼る板（正面 +z、UV 0..1）"""
    me = bpy.data.meshes.new(name)
    v = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    me.from_pydata([(0, 0, 0)] * 4, [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.parent = C
    for i, (px, py) in enumerate(v): me.vertices[i].co = P3(px, py, 0)
    uv = me.uv_layers.new(name='UVMap')
    for i, l in enumerate(me.loops): uv.data[i].uv = ((v[l.vertex_index][0] / w) + .5, (v[l.vertex_index][1] / h) + .5)
    me.materials.append(m)
    o.rotation_euler = (rx, 0, -ry); o.location = P3(x, y, z)
    return o


# ============ B1F 地下アリーナ：ゲーム席（机・曲面モニター・キーボード・マウス・ゲーミングチェア・光るPC・ヘッドセット） ============
NEON = pmat('du_neon_cyan', srgb('38e1ff'), .3, 0, 0, srgb('38e1ff'))
NEO2 = pmat('du_neon_orange', srgb('ff7a1a'), .3, 0, 0, srgb('ff7a1a'))
DESK = pmat('du_desk', srgb('1c1f28'), .35, .2, .6)
CHR = pmat('du_chair', srgb('15171d'), .5, 0, .3)
CHR2 = pmat('du_chair_acc', srgb('ff4f3e'), .45, 0, .4)
KEYC = pmat('du_keycap', srgb('2a2e38'), .5)
GLASS = pmat('du_glass', srgb('20303a'), .03, .3, 1)
prop('du_booth')
# 机（天板は角を丸く、前の縁に光る帯）
bx('de_top', 1.6, .05, .78, 0, .74, 0, DESK, .02, 3)
bx('de_edge', 1.56, .012, .012, 0, .72, .385, NEON, .003)
for s in (-1, 1):
    bx('de_leg', .06, .72, .66, s * .74, .36, 0, STD, .015, 2)
    bx('de_foot', .1, .03, .72, s * .74, .015, 0, STD, .01)
bx('de_back', 1.4, .3, .02, 0, .55, -.36, STD, .01)
bx('de_mat', .9, .004, .38, .1, .767, .12, BLK, .002)
# 曲面モニター（画面は JS で絵）
import bmesh as _bm
def curved(name, w, h, R, y0, z0, m, uvq=False):
    me = bpy.data.meshes.new(name); bm = _bm.new(); n = 16; uv = bm.loops.layers.uv.new(); V = []
    for i in range(n + 1):
        a = (i / n - .5) * w / R
        x, z = R * math.sin(a), z0 + R * (1 - math.cos(a))
        V.append((bm.verts.new(P3(x, y0 - h / 2, z)), bm.verts.new(P3(x, y0 + h / 2, z)), i / n))
    for i in range(n):
        (a0, a1, u0), (b0, b1, u1) = V[i], V[i + 1]
        f = bm.faces.new((a0, b0, b1, a1))
        for l, (uu, vv) in zip(f.loops, ((u0, 0), (u1, 0), (u1, 1), (u0, 1))): l[uv].uv = (uu, vv)
    bm.to_mesh(me); bm.free(); me.uv_layers[0].name = 'UVMap'
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.parent = C; me.materials.append(m)
    return o
curved('mo_back', .86, .4, 1.0, 1.08, -.17, BLK)
o = curved('kb_booth_screen', .82, .36, 1.0, 1.08, -.165, SCR); o.name = 'du_booth_screen'
for k, z in enumerate((-.18,)):
    bx('mo_bezel', .88, .02, .04, 0, .87, -.18, BLK, .006)
bx('mo_neck', .06, .26, .04, 0, .8, -.22, STL, .01, 2)
bx('mo_arm', .05, .05, .12, 0, .92, -.2, STL, .01, 2)
cy('mo_base', .14, .015, 0, .772, -.2, STL, 24)
bx('mo_glowbar', .6, .01, .01, 0, .9, -.205, NEON, .002)
# キーボード（キー 1 つずつ）・マウス
bx('kb_body', .44, .025, .14, -.08, .78, .1, BLK, .006, 2)
for r in range(5):
    for c in range(14):
        bx('kb_key', .024, .012, .02, -.08 - .2 + c * .03, .797, .1 - .05 + r * .025, KEYC, .003, 1)
bx('kb_space', .14, .012, .02, -.08, .797, .155, KEYC, .003)
bx('kb_rgb', .44, .004, .004, -.08, .775, .172, NEO2, .001)
o = sphere('ms', .03, P3(.3, .785, .12), BLK, C, 12, (.65, .45, 1.1))
bx('ms_led', .006, .004, .02, .3, .8, .1, NEON, .001)
# ヘッドセット（スタンドに掛けてある）
cy('hs_pole', .008, .26, -.6, .9, -.1, STL, 8)
cy('hs_base', .05, .01, -.6, .772, -.1, STL, 16)
bpy.ops.mesh.primitive_torus_add(major_radius=.085, minor_radius=.012, location=P3(-.6, 1.02, -.1), rotation=(math.pi / 2, 0, 0), major_segments=20, minor_segments=6)
hb = bpy.context.active_object; hb.name = 'hs_band'; hb.data.materials.append(BLK); hb.parent = C
for s in (-1, 1): cy('hs_cup', .045, .03, -.6 + s * .085, .95, -.1, BLK, 16, 'x'); cy('hs_ring', .047, .006, -.6 + s * .1, .95, -.1, NEO2, 16, 'x')
# PC（ガラスの横板、光るファン 3 つ）
bx('pc_case', .22, .48, .46, .66, .24 + .0, -.08, STD, .015, 2)
bx('pc_glass', .005, .42, .4, .55, .26, -.08, GLASS, .002)
for k in range(3):
    bpy.ops.mesh.primitive_torus_add(major_radius=.055, minor_radius=.008, location=P3(.66, .14 + k * .13, .15), rotation=(math.pi / 2, 0, 0), major_segments=20, minor_segments=5)
    f = bpy.context.active_object; f.name = 'pc_fan'; f.data.materials.append(NEON if k % 2 == 0 else NEO2); f.parent = C
bx('pc_front', .2, .44, .005, .66, .25, .152, GLASS, .002)
# ゲーミングチェア：座面・背もたれ（左右のふくらみ）・ヘッドレスト・ひじ掛け・ガスシリンダー・5 本脚とキャスター
CZ = .72
bx('ch_seat', .5, .1, .48, 0, .5, CZ, CHR, .04, 3)
for s in (-1, 1): bx('ch_bol', .07, .07, .46, s * .23, .57, CZ, CHR2, .03, 2)
bx('ch_back', .5, .78, .1, 0, .98, CZ + .26, CHR, .04, 3, rx=math.radians(-8))
for s in (-1, 1): bx('ch_wing', .08, .62, .12, s * .25, .96, CZ + .24, CHR2, .035, 2, rx=math.radians(-8))
bx('ch_head', .3, .14, .1, 0, 1.36, CZ + .32, CHR2, .04, 2, rx=math.radians(-8))
bx('ch_lumbar', .3, .12, .06, 0, .74, CZ + .2, CHR2, .03, 2)
for s in (-1, 1):
    bx('ch_arm', .07, .03, .26, s * .3, .7, CZ + .02, BLK, .012, 2)
    bx('ch_armp', .03, .16, .03, s * .3, .6, CZ + .06, STD, .008)
cy('ch_gas', .03, .3, 0, .3, CZ, STL, 12)
cy('ch_gascov', .045, .12, 0, .2, CZ, BLK, 12)
for k in range(5):
    a = k / 5 * math.pi * 2
    beam('ch_leg', (0, .1, CZ), (math.cos(a) * .3, .06, CZ + math.sin(a) * .3), .02, BLK)
    sphere('ch_caster', .03, P3(math.cos(a) * .3, .03, CZ + math.sin(a) * .3), BLK, C, 10)

# ============ ポスター台（武器の絵を貼る板つきの看板） ============
prop('du_poster')
bx('po_frame', 1.0, 1.4, .05, 0, 1.45, 0, STD, .02, 2)
quad('du_poster_img', .9, 1.3, 0, 1.45, .03, SIGN)
for s in (-1, 1): bx('po_led', .015, 1.36, .015, s * .5, 1.45, .03, NEON, .003)

# ============ 書き出し ============
for top in [o for o in bpy.data.objects if o.parent is None and o.type == 'EMPTY']:
    kids = [o for o in top.children if o.type == 'MESH' and not o.name.startswith('du_booth_screen') and not o.name.startswith('du_poster_img')]
    for o in kids:
        bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    bym = {}
    for o in kids: bym.setdefault(o.data.materials[0].name, []).append(o)
    for name, objs in bym.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
        objs[0].name = top.name + '_' + name
for top in [o for o in bpy.data.objects if o.parent is None and o.type == 'EMPTY']:
    print(top.name, sum(len(c.data.polygons) for c in top.children if c.type == 'MESH'))
bpy.ops.export_scene.gltf(filepath=outdir + '/arena1.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)
if PREVIEW:
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.15, .16, .2, 1)
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3; so = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(200))
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.render.resolution_x = 900; sc.render.resolution_y = 640
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co; cam.lens = 32
    bpy.data.objects['du_poster'].location = (2.2, 0, 0)
    def shot(fn, loc, tgt):
        co.location = loc; d = Vector(tgt) - Vector(loc); co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = outdir + '/' + fn; bpy.ops.render.render(write_still=True)
    shot('du_booth.png', (-1.6, 2.6, 1.7), (0, -.2, .8))
    shot('du_booth2.png', (1.4, -1.8, 1.5), (0, .3, .85))
