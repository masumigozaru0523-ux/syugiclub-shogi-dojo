"""競馬場まわりの小物（Blender）→ keiba2.glb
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
CON = pmat('ke_concrete', srgb('b9b6ae'), .85)
CON2 = pmat('ke_concrete_d', srgb('8e8b84'), .9)
STL = pmat('ke_steel', srgb('dfe2e6'), .3, 1)
STW = pmat('ke_steel_white', srgb('f0f1f3'), .35, .2, .3)
STD = pmat('ke_steel_dark', srgb('3a3d44'), .4, .6)
GLS = pmat('ke_glass', srgb('1a2a3a'), .05, .2, 1)
SEATG = pmat('ke_seat_green', srgb('1f6a3a'), .45, 0, .4)
SEATW = pmat('ke_seat_white', srgb('e8e8e8'), .45, 0, .4)
ROOF = pmat('ke_roof', srgb('e9ebee'), .5, .1)
SIGN = pmat('ke_sign', srgb('ffffff'), .5)           # 看板の板（JS で絵）
SCR = pmat('ke_screen', srgb('000000'), .2)           # 画面（JS で絵）
BLK = pmat('ke_black', srgb('0c0c0e'), .35, .2, .6)
RED = pmat('ke_red', srgb('c81e24'), .4, 0, .3)
GRN = pmat('ke_green', srgb('1c6a3a'), .45, 0, .3)
PADM = pmat('ke_pad', srgb('2a6a3a'), .8)
YEL = pmat('ke_yellow', srgb('f2c020'), .4)
WHT = pmat('ke_white', srgb('f4f4f2'), .5)
WOOD = pmat('ke_wood', srgb('8a5a30'), .45, 0, .3)
RUB = pmat('ke_rubber', srgb('151517'), .85)
LIT = pmat('ke_light', srgb('fff6e0'), .3, 0, 0, srgb('fff1d0'))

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

# ================= スタンド 1 区画（幅 24m、前が +z。最前列の前の手すりが z=0） =================
prop('kb_stand')
W = 24.; NR = 14; RD = .85; RH = .45
for i in range(NR):   # 段（コンクリート）
    z = -.3 - i * RD; h = .5 + i * RH
    bx('st_tier', W, h, RD + .02, 0, h / 2, z - RD / 2, CON, .015)
    bx('st_nose', W, .04, .06, 0, h - .02, z - .03, CON2, .005)
# 座席（白と緑。通路は 8m ごと）
seat_w = .5
for i in range(NR):
    z = -.3 - i * RD - .42; y0 = .5 + i * RH
    x = -W / 2 + .5
    while x < W / 2 - .3:
        if any(abs(x - ax) < .7 for ax in (-8, 0, 8)): x += seat_w; continue
        m = SEATW if (i in (5, 6) or (i > 8 and abs(x) < 3)) else SEATG
        bx('seat', .44, .06, .38, x, y0 + .4, z + .06, m, 0)
        bx('seatb', .44, .38, .05, x, y0 + .62, z - .14, m, 0, rx=math.radians(-12))
        bx('seatleg', .05, .38, .05, x, y0 + .19, z, STD, 0) if int(x * 2) % 2 == 0 else None
        x += seat_w
# 通路の階段と手すり
for ax in (-8, 0, 8):
    for i in range(NR * 2):
        z = -.3 - i * RD / 2; h = .5 + i * RH / 2
        bx('st_step', 1.1, h, RD / 2 + .01, ax, h / 2, z - RD / 4, CON2, .01)
    beam('st_hand', (ax + .6, 1.4, -.3), (ax + .6, .9 + NR * RH, -.3 - NR * RD), .025, STL)
    for i in range(0, NR, 3): beam('st_handp', (ax + .6, .5 + i * RH + .1, -.3 - i * RD - .2), (ax + .6, .5 + i * RH + .95, -.3 - i * RD - .2), .02, STL)
# 最前列の前のガラスの手すり
bx('st_frontwall', W, 1.0, .2, 0, .5, -.2, CON, .02)
bx('st_glassrail', W, .9, .03, 0, 1.45, -.12, GLS, .005)
beam('st_toprail', (-W / 2, 1.92, -.12), (W / 2, 1.92, -.12), .03, STL)
for x in range(-12, 13, 2): beam('st_rp', (x, 1.0, -.12), (x, 1.92, -.12), .02, STL)
# 後ろの建物（コンコース・ガラス張りの上の階）
ZB = -.3 - NR * RD; YT = .5 + NR * RH
bx('st_back', W, YT + 4.5, 1.2, 0, (YT + 4.5) / 2, ZB - .6, CON, .03)
bx('st_glass_up', W - .4, 2.8, .06, 0, YT + 2.0, ZB + .02, GLS, .005)
for x in range(-12, 13, 3): bx('st_mullion', .1, 3.0, .12, x, YT + 2.0, ZB + .05, STL, .01)
bx('st_slab', W, .3, 3.4, 0, YT + .4, ZB + 1.6, CON2, .02)
bx('st_rail2', W, .05, .05, 0, YT + 1.6, ZB + 3.25, STL, .01)
for x in range(-12, 13, 2): beam('st_rp2', (x, YT + .55, ZB + 3.25), (x, YT + 1.6, ZB + 3.25), .018, STL)
# 屋根（後ろの柱から前へ片持ち。下にトラス）
YR = YT + 5.2; ZF = -1.0
for x in (-12, -4, 4, 12):
    xx = max(-11.8, min(11.8, x))
    bx('st_col', .5, YR, .5, xx, YR / 2, ZB - .9, STW, .03)
    beam('st_truss_t', (xx, YR + .2, ZB - .9), (xx, YR + .9, ZF), .12, STW)
    beam('st_truss_b', (xx, YR - 1.2, ZB - .9), (xx, YR + .55, ZF + .2), .1, STW)
    for k in range(1, 6):
        t0, t1 = (k - 1) / 5, k / 5
        za, zb = ZB - .9 + (ZF - ZB + .9) * t0, ZB - .9 + (ZF - ZB + .9) * t1
        beam('st_truss_d', (xx, YR + .2 + .7 * t0, za), (xx, YR - 1.2 + 1.75 * t1, zb), .05, STW)
roofz = ZF - (ZB - .9)
o = bx('st_roof', W + .2, .25, roofz + 1.2, 0, YR + .55, (ZF + ZB - .9) / 2, ROOF, .05, 2, rx=math.radians(-3))
bx('st_fascia', W + .3, .9, .2, 0, YR + .8, ZF + .05, STW, .04)
quad('kb_stand_sign', W - 1, .7, 0, YR + .8, ZF + .17, SIGN)
for x in range(-10, 11, 4): bx('st_lamp', .5, .08, .3, x, YR + .2, ZF + .4, LIT, .02)
# 下の売店の入口（1 階のアーチ）
for x in (-10, -4, 4, 10): bx('st_door', 2.2, 2.4, .1, x, 1.2, ZB - .02 - (0 if False else 0) , GLS, .01)

# ================= 大型ビジョン（16 × 7m、脚 2 本） =================
prop('kb_vision')
SW, SH, YB = 16., 7., 5.
bx('vi_frame', SW + .8, SH + .8, .9, 0, YB + SH / 2, -.45, BLK, .12, 3)
bx('vi_bezel', SW + .3, SH + .3, .1, 0, YB + SH / 2, .02, STD, .04)
quad('kb_vision_screen', SW, SH, 0, YB + SH / 2, .09, SCR)
bx('vi_top', SW + .9, .9, 1.0, 0, YB + SH + .85, -.45, STW, .1)
quad('kb_vision_top', SW - 1, .6, 0, YB + SH + .85, .07, SIGN)
for x in (-5.5, 5.5):
    bx('vi_leg', 1.0, YB + .5, 1.0, x, (YB + .5) / 2, -.6, STW, .08)
    bx('vi_foot', 1.8, .3, 1.8, x, .15, -.6, CON, .03)
    for k in range(4): beam('vi_br', (x - .45, .5 + k * 1.1, -.1), (x + .45, 1.0 + k * 1.1, -.1), .04, STL)
bx('vi_walk', SW + .4, .08, 1.0, 0, YB - .2, -.9, STL, .01)
for k in range(9): beam('vi_wr', (-8 + k * 2, YB - .2, -1.4), (-8 + k * 2, YB + .7, -1.4), .02, STL)

# ================= ゲートの 1 枠（幅 .95m、奥行き 3.4m）。前の扉は別ノードで開く =================
prop('kb_gate_stall')
GW, GD, GH = .95, 3.4, 2.6
for s in (-1, 1):
    x = s * GW / 2
    for z in (-GD / 2, -GD / 6, GD / 6, GD / 2): beam('gs_post', (x, 0, z), (x, GH, z), .045, STW)
    bx('gs_pad', .08, 1.1, GD - .3, x - s * .05, 1.15, 0, PADM, .03)
    beam('gs_rail_t', (x, GH, -GD / 2), (x, GH, GD / 2), .05, STW)
    beam('gs_rail_m', (x, 1.75, -GD / 2), (x, 1.75, GD / 2), .035, STW)
beam('gs_top_f', (-GW / 2, GH, GD / 2), (GW / 2, GH, GD / 2), .05, STW)
beam('gs_top_b', (-GW / 2, GH, -GD / 2), (GW / 2, GH, -GD / 2), .05, STW)
bx('gs_numplate', .7, .42, .05, 0, GH + .32, GD / 2 - .02, WHT, .02)
quad('kb_gate_num', .62, .36, 0, GH + .32, GD / 2 + .01, SIGN)
for z in (-GD / 2,):     # 後ろの扉（閉まったまま）
    bx('gs_backdoor', GW - .1, 1.2, .05, 0, 1.05, z, STW, .02)
for s, nm in ((-1, 'kb_gate_doorL'), (1, 'kb_gate_doorR')):   # 前の扉：蝶番は外側
    D = empty(nm); D.parent = C; D.location = P3(s * (GW / 2 - .04), 0, GD / 2 + .03)
    for k, yy in enumerate((.55, 1.0, 1.45)):
        o = cube('gd_bar', S3(GW / 2 - .06, .05, .05), P3(s * (GW / 2 - .04) - s * (GW / 4 - .02), yy, GD / 2 + .03), STW, .01, 2)
        mw = o.matrix_world.copy(); o.parent = D; o.matrix_parent_inverse = D.matrix_world.inverted()
    o = cube('gd_panel', S3(GW / 2 - .08, 1.0, .03), P3(s * (GW / 2 - .04) - s * (GW / 4 - .02), 1.0, GD / 2 + .03), PADM, .01, 2)
    o.parent = D; o.matrix_parent_inverse = D.matrix_world.inverted()

prop('kb_gate_end')     # 端の塔（車輪と運転台）
bx('ge_body', 1.3, 3.4, 3.6, 0, 1.9, 0, STW, .06)
bx('ge_cab', 1.2, 1.0, 1.4, 0, 3.9, .6, GLS, .05)
bx('ge_roof', 1.4, .12, 1.8, 0, 4.45, .6, STW, .03)
for z in (-1.3, 1.3):
    for s in (-1, 1):
        cy('ge_wheel', .45, .3, s * .55, .45, z, RUB, 24, 'x')
        cy('ge_hub', .2, .32, s * .55, .45, z, STL, 16, 'x')
bx('ge_stripe', 1.32, .25, 3.62, 0, 2.4, 0, GRN, .02)

# ================= ゴール板 =================
prop('kb_goal')
cy('go_pole', .08, 4.2, 0, 2.1, 0, STW, 16)
cy('go_disc', .75, .06, 0, 4.4, 0, WHT, 48, 'z')
cy('go_disc_r', .55, .07, 0, 4.4, 0, RED, 48, 'z')
cy('go_disc_w', .35, .08, 0, 4.4, 0, WHT, 40, 'z')
cy('go_disc_c', .14, .09, 0, 4.4, 0, RED, 32, 'z')
bx('go_base', .6, .2, .6, 0, .1, 0, CON, .03)

# ================= 自動発売機 =================
prop('kb_kiosk')
bx('ki_body', .78, 1.5, .62, 0, .75, 0, STW, .04, 3)
bx('ki_side', .8, 1.52, .5, 0, .76, -.07, GRN, .03, 2)
bx('ki_face', .7, .62, .08, 0, 1.12, .3, BLK, .02, 2, rx=math.radians(-18))
quad('kb_kiosk_screen', .58, .44, 0, 1.13, .35, SCR, rx=math.radians(-18))
bx('ki_slot1', .28, .03, .03, -.14, .7, .31, BLK, .006)
bx('ki_slot2', .2, .03, .03, .18, .7, .31, BLK, .006)
bx('ki_tray', .5, .06, .14, 0, .42, .34, STL, .02)
bx('ki_card', .12, .08, .03, .25, .86, .31, YEL, .01)
bx('ki_top', .82, .3, .66, 0, 1.66, 0, STW, .04)
quad('kb_kiosk_sign', .74, .22, 0, 1.66, .335, SIGN)
for k in range(4): cy('ki_btn', .02, .02, -.25 + k * .07, .86, .315, [RED, YEL, GRN, WHT][k], 12, 'z')

# ================= 壁のテレビ（2.4 × 1.35m） =================
prop('kb_tv')
bx('tv_body', 2.5, 1.45, .09, 0, 0, 0, BLK, .02, 2)
quad('kb_tv_screen', 2.42, 1.37, 0, 0, .047, SCR)
bx('tv_bracket', .4, .3, .15, 0, 0, -.1, STD, .02)

# ================= 記入台（立って書く台） =================
prop('kb_desk')
bx('de_top', 2.4, .05, .7, 0, 1.05, 0, WOOD, .015)
bx('de_slant', 2.4, .03, .32, 0, 1.12, -.15, WHT, .01, rx=math.radians(12))
for x in (-1.1, 1.1): bx('de_leg', .08, 1.03, .6, x, .52, 0, STD, .02)
bx('de_shelf', 2.3, .03, .5, 0, .35, 0, STD, .01)
for x in (-.6, 0, .6): bx('de_div', .02, .3, .35, x, 1.22, -.15, GLS, .005)
for x in (-.9, -.3, .3, .9):
    bx('de_box', .22, .1, .14, x, 1.15, -.27, GRN, .01)
    bx('de_sheet', .18, .005, .26, x + .05, 1.08, .12, WHT, 0)
    cy('de_pen', .008, .14, x - .07, 1.085, .15, BLK, 8, 'x')

# ================= 観客席の長いす（5 席つながり） =================
prop('kb_seats')
bx('se_beam', 2.6, .08, .08, 0, .38, 0, STD, .01)
for x in (-1.1, 1.1): bx('se_leg', .08, .38, .5, x, .19, 0, STD, .01)
for k in range(5):
    x = -1.0 + k * .5
    bx('se_seat', .44, .06, .42, x, .45, .05, SEATG, .03, 2)
    bx('se_back', .44, .42, .05, x, .7, -.17, SEATG, .03, 2, rx=math.radians(-10))

# ================= まとめて書き出し =================
for top in [o for o in bpy.data.objects if o.parent is None and o.type == 'EMPTY']:
    def collect(p):
        out = []
        for c in p.children:
            if c.type == 'MESH': out.append(c)
        return out
    def merge(parent):
        kids = [o for o in parent.children if o.type == 'MESH' and not o.name.startswith('kb_')]
        for o in kids:
            if o.data.users > 1: o.data = o.data.copy()
            bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
            for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
        bym = {}
        for o in kids: bym.setdefault(o.data.materials[0].name, []).append(o)
        for name, objs in bym.items():
            bpy.ops.object.select_all(action='DESELECT')
            for o in objs: o.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
            if len(objs) > 1: bpy.ops.object.join()
            objs[0].name = parent.name + '_' + name
        for c in parent.children:
            if c.type == 'EMPTY': merge(c)
    merge(top)
bpy.ops.object.select_all(action='DESELECT')
print('faces', sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
for top in [o for o in bpy.data.objects if o.parent is None and o.type == 'EMPTY']:
    n = 0
    def cnt(p):
        global n
        for c in p.children:
            if c.type == 'MESH': n += len(c.data.polygons)
            cnt(c)
    cnt(top); print(top.name, n)
bpy.ops.export_scene.gltf(filepath=outdir + '/keiba2.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)

if PREVIEW:
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .8, .95, 1)
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4; so = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(200))
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.render.resolution_x = 1000; sc.render.resolution_y = 600
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co; cam.lens = 35
    def place(name, x, y):
        bpy.data.objects[name].location = (x, y, 0)
    place('kb_stand', 0, 0); place('kb_vision', -40, 60); place('kb_gate_stall', 30, 20); place('kb_gate_end', 32, 20); place('kb_goal', 14, 3); place('kb_kiosk', -16, 8); place('kb_desk', -19, 8); place('kb_seats', -22, 8); place('kb_tv', -16, 12)
    for nm in ('kb_vision',): bpy.data.objects[nm].rotation_euler = (0, 0, math.pi)
    def shot(fn, loc, tgt, lens=35):
        cam.lens = lens; co.location = loc; d = Vector(tgt) - Vector(loc); co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = outdir + '/' + fn; bpy.ops.render.render(write_still=True)
    shot('e_stand.png', (10, 30, 8), (0, -2, 5))
    shot('e_small.png', (-14, 14, 3), (-19, 8, 1), 40)
    shot('e_gate.png', (28, 27, 4), (31, 20, 1.5), 40)
