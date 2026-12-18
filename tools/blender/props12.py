"""VEGAS TIGER の筐体（Blender）→ props12.glb の vegas_cab（作り込み版）
角はすべて丸め、縁はメッキの段差を重ねる。液晶枠・リール窓・下パネルの枠は角丸の額縁として作る。
液晶・リール・LED の光・ボタン・サイコロの役物・絵は JS 側（位置はゲームの座標に合わせてある）。
座標は three の台の座標（x 右・y 上・z 手前、m）で書き、P3 で Blender に直す。
最後に材質ごとに 1 つにまとめて書き出し、確認用にレンダリングする"""
import sys, math
exec(open('/home/claude/props_lib.py').read())
outdir = sys.argv[1]
PREVIEW = '--preview' in sys.argv
def P3(x, y, z): return (-x, z, y)
def S3(w, h, d): return (w, d, h)

def pmat(name, col, rough, metal=0., coat=0., emit=None, alpha=1.):
    m = mat(name, col, rough, metal, coat); b = m.node_tree.nodes['Principled BSDF']
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 1.0
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    return m
CHR = pmat('vc_chrome', srgb('f6f7fa'), .05, 1)
CHR2 = pmat('vc_chrome_satin', srgb('c9ccd3'), .22, 1)
GOLD = pmat('vc_gold', srgb('f0c050'), .16, 1)
BODY = pmat('vc_body', srgb('15151b'), .38, .15, .8)
PAINT = pmat('vc_paint_wine', srgb('3a0c2a'), .3, .3, 1)
BLK = pmat('vc_black', srgb('060608'), .12, .1, 1)
RUB = pmat('vc_rubber', srgb('141416'), .8)
DRK = pmat('vc_dark', srgb('2a2b31'), .4, .5)
GRILL = pmat('vc_grill', srgb('ffffff'), .55, .3)
t = GRILL.node_tree; tx = t.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load('/home/claude/b13/grill.png'); t.links.new(tx.outputs['Color'], t.nodes['Principled BSDF'].inputs['Base Color'])
C = empty('vegas_cab')

def finish(o, bev=0., segs=2, smooth=True):
    if bev:
        m = o.modifiers.new('bev', 'BEVEL'); m.width = bev; m.segments = segs; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(40)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def bx(name, w, h, d, x, y, z, m, bev=.004, segs=3, rot=None):
    o = cube(name, S3(w, h, d), (0, 0, 0), m, bev, segs, C)
    if rot: o.rotation_euler = (-rot[0], rot[2], -rot[1]) if False else (rot[0], 0, rot[1])
    o.location = P3(x, y, z); return o
def rr_pts(w, h, r, seg=8):
    pts = []; r = min(r, w / 2 - 1e-4, h / 2 - 1e-4)
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg); pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return pts
def ring(name, cx, cy, z, w, h, r, t, depth, m, bev=.0015, inner=None):
    """角丸の額縁（外 w×h 角半径 r、太さ t、奥行き depth、前の面が z）"""
    o_ = rr_pts(w, h, r); i_ = rr_pts(w - 2 * t, h - 2 * t, max(.0015, r - t)) if inner is None else rr_pts(*inner)
    n = len(o_); verts = []; faces = []
    for (px, py) in o_: verts.append(P3(cx + px, cy + py, z))
    for (px, py) in i_: verts.append(P3(cx + px, cy + py, z))
    for k in range(n): faces.append((k, (k + 1) % n, n + (k + 1) % n, n + k))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.parent = C; me.materials.append(m)
    s = o.modifiers.new('sol', 'SOLIDIFY'); s.thickness = depth; s.offset = 1
    return finish(o, bev, 2)
def plate(name, cx, cy, z, w, h, r, depth, m, bev=.002):
    pts = rr_pts(w, h, r); verts = [P3(cx + px, cy + py, z) for px, py in pts]
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], [tuple(range(len(pts)))]); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.parent = C; me.materials.append(m)
    s = o.modifiers.new('sol', 'SOLIDIFY'); s.thickness = depth; s.offset = 1
    return finish(o, bev, 2)
def tube(name, pts, r, m, res=3):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*P3(*p), 1)
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); cu.materials.append(m); o.parent = C
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o.select_set(False)
    for p in o.data.polygons: p.use_smooth = True
    return o
def disc(name, r, x, y, z, depth, m, verts=40, bev=0):
    return cyl(name, r, depth, P3(x, y, z + depth / 2), m, verts, bev, C, rot=(math.pi / 2, 0, 0))
def ringT(name, R, r, x, y, z, m):
    return torus(name, R, r, P3(x, y, z), m, C, rot=(math.pi / 2, 0, 0))

W = .56
# ================= 本体 =================
bx('vc_body', W, .9, .34, 0, .47, -.19, BODY, .016, 5)
for s in (-1, 1):   # 側面のワインレッドのはめ込みパネルとメッキの細い縁
    bx('vc_side_panel', .004, .66, .26, s * (W / 2 + .001), .5, -.2, PAINT, .003, 2)
    bx('vc_side_trim', .006, .68, .006, s * (W / 2 + .002), .5, -.066, CHR, .002, 2)
    bx('vc_side_trim', .006, .68, .006, s * (W / 2 + .002), .5, -.334, CHR, .002, 2)
# ================= 左右の柱（丸いメッキの柱、間に LED の溝） =================
for s in (-1, 1):
    for dx, wd in ((-.002, .016), (-.034, .014)):
        bx('vc_pillar', wd, .86, .07, s * (W / 2 + dx), .47, 0, CHR, wd * .48, 6)
    bx('vc_pillar_back', .022, .84, .01, s * (W / 2 - .019), .47, -.025, BLK, .002, 1)
    for y in (.04, .9): sphere('vc_pillar_cap', .02, P3(s * (W / 2 - .018), y, .02), CHR, C, 18, (1.1, .5, 1.6))
# ================= 上の看板と飾り =================
bx('vc_marq_box', W + .02, .09, .11, 0, .875, .012, BODY, .02, 5)
bx('vc_marq_cap', W + .03, .016, .118, 0, .926, .012, CHR, .007, 4)
bx('vc_marq_cap2', W - .04, .01, .09, 0, .938, .006, CHR2, .004, 3)
ring('vc_marq_frame', 0, .875, .066, .5, .074, .014, .008, .01, CHR)
ring('vc_marq_gold', 0, .875, .07, .486, .064, .01, .003, .004, GOLD)
for s in (-1, 1):   # 看板の両端のメッキの飾り（丸いキャップ）
    sphere('vc_cap_ball', .022, P3(s * .292, .875, .03), CHR, C, 24, (.6, 1.6, 1.2))
    sphere('vc_cap_jewel', .008, P3(s * .3, .875, .05), GOLD, C, 14)
# ================= 液晶の両脇のスピーカー =================
for s in (-1, 1):
    o = bx('vc_spk_box', .058, .215, .055, s * .222, .69, -.004, BODY, .014, 5); o.rotation_euler = (0, 0, s * .16)
    for y in (.735, .645):
        disc('vc_spk_cone', .024, s * .222, y, .016, .006, DRK, 40)
        disc('vc_spk_grill', .022, s * .222, y, .023, .003, GRILL, 40)
        ringT('vc_spk_ring', .0245, .0032, s * .222, y, .026, CHR)
    for k in range(5): sphere('vc_spk_led', .0035, P3(s * .222, .69 - .02 + k * .01, .027), CHR2, C, 10)
# ================= 液晶の額縁 =================
plate('vc_lcd_back', 0, .69, -.006, .40, .24, .02, .012, BLK)
ring('vc_lcd_chrome', 0, .69, .006, .394, .234, .02, .016, .016, CHR)
ring('vc_lcd_step', 0, .69, .012, .37, .21, .012, .006, .006, CHR2)
ring('vc_lcd_gold', 0, .69, .015, .364, .204, .01, .003, .004, GOLD)
for sx in (-1, 1):
    for sy in (-1, 1): sphere('vc_lcd_jewel', .006, P3(sx * .19, .69 + sy * .11, .024), GOLD, C, 14)
# ================= リールの窓 =================
ring('vc_reel_face', 0, .515, -.004, .49, .15, .022, 0, .012, BLK, .002, inner=(.274, .104, .01))
ring('vc_reel_chrome', 0, .515, .006, .292, .122, .014, .009, .012, CHR)
ring('vc_reel_gold', 0, .515, .012, .278, .108, .01, .0025, .004, GOLD)
for sx in (-1, 1):
    for sy in (-1, 1): disc('vc_bolt', .004, sx * .225, .515 + sy * .058, .006, .004, CHR, 16, .001)
# ================= 操作部 =================
o = bx('vc_deck_slope', W - .07, .014, .12, 0, .438, .042, CHR2, .006, 4); o.rotation_euler = (math.radians(-10), 0, 0)
cyl('vc_deck_lip', .009, W - .07, P3(0, .43, .104), CHR, 32, 0, C, rot=(0, math.pi / 2, 0))
bx('vc_deck_band', W - .07, .056, .118, 0, .395, .044, BLK, .008, 4)
cyl('vc_deck_lip2', .005, W - .07, P3(0, .366, .104), GOLD, 24, 0, C, rot=(0, math.pi / 2, 0))
for x in (-.058, 0, .058):
    disc('vc_cup_back', .02, x, .398, .1, .005, DRK, 40)
    ringT('vc_cup', .021, .004, x, .398, .107, CHR)
    ringT('vc_cup_in', .017, .0015, x, .398, .108, GOLD)
disc('vc_push_base', .046, -.205, .446, .06, .006, CHR, 48, .002).rotation_euler = (0, 0, 0)
torus('vc_push_ring', .04, .005, P3(-.205, .452, .06), GOLD, C)
torus('vc_push_ring2', .046, .003, P3(-.205, .449, .06), CHR, C)
cyl('vc_lever_base', .02, .012, P3(-.135, .4, .102), CHR, 32, .003, C, rot=(math.pi / 2, 0, 0))
cyl('vc_lever_boot', .012, .016, P3(-.135, .4, .114), RUB, 24, .002, C, rot=(math.pi / 2, 0, 0), r2=.006)
cyl('vc_bet_base', .021, .006, P3(.15, .44, .06), CHR, 36, .002, C)
bx('vc_insert', .056, .02, .034, .215, .448, .05, CHR, .008, 4)
bx('vc_insert_slot', .034, .003, .006, .215, .459, .055, BLK, .001, 1)
disc('vc_key', .011, .235, .395, .104, .008, CHR, 28, .002); bx('vc_key_slot', .0018, .012, .002, .235, .395, .113, BLK, 0, 1)
disc('vc_settle', .007, -.24, .395, .104, .006, pmat('vc_red', srgb('c81820'), .3, 0, .8), 20, .001)
# ================= 下パネルの枠 =================
plate('vc_low_back', 0, .255, -.012, .5, .21, .02, .01, BLK)
ring('vc_low_chrome', 0, .255, .0, .496, .206, .02, .013, .016, CHR)
ring('vc_low_gold', 0, .255, .008, .474, .184, .012, .0025, .004, GOLD)
# ================= 下皿 =================
bx('vc_base', W, .145, .17, 0, .07, -.002, BODY, .016, 5)
cyl('vc_base_lip', .008, W, P3(0, .142, .082), CHR, 32, 0, C, rot=(0, math.pi / 2, 0))
ring('vc_tray_rim', 0, .062, .082, .23, .068, .02, .01, .09, CHR, .002)
plate('vc_tray_floor', 0, .062, -.006, .22, .06, .016, .004, CHR2)
bx('vc_chute', .06, .032, .02, 0, .118, .072, BLK, .008, 3)
for s in (-1, 1):
    disc('vc_spk2_cone', .046, s * .178, .072, .074, .006, DRK, 48)
    disc('vc_spk2_grill', .044, s * .178, .072, .08, .003, GRILL, 48)
    ringT('vc_spk2_ring', .047, .0045, s * .178, .072, .083, CHR)
bx('vc_kick', W - .02, .014, .006, 0, .012, .082, CHR2, .003, 2)
for s in (-1, 1): bx('vc_foot', .05, .012, .14, s * .23, .006, -.06, RUB, .004, 2)

# ================= 材質ごとにまとめて書き出し =================
kids = [o for o in C.children if o.type == 'MESH']
for o in kids:
    if o.data.users > 1: o.data = o.data.copy()
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.select_set(False)
bym = {}
for o in kids: bym.setdefault(o.data.materials[0].name, []).append(o)
for name, objs in bym.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = name + '_m'
bpy.ops.object.select_all(action='DESELECT')
tris = sum(len(o.data.polygons) for o in C.children if o.type == 'MESH')
bpy.ops.export_scene.gltf(filepath=outdir + '/props12.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)
print('exported', len(C.children), 'faces', tris)

if PREVIEW:
    # 確認用：液晶・リール・パネルに仮の光る板を置き、斜め前から撮る
    def glow(name, w, h, x, y, z, col, k=1.):
        bpy.ops.mesh.primitive_plane_add(size=1, location=P3(x, y, z), rotation=(math.pi / 2, 0, 0)); o = bpy.context.active_object; o.scale = (w, h, 1)
        o.data.materials.append(pmat(name, col, .3, 0, 0, emit=tuple(c * k for c in col)))
    glow('pv_lcd', .36, .2, 0, .69, .012, srgb('6a2aa8'), 1.2); glow('pv_reel', .27, .1, 0, .515, .0, srgb('f2f2ea'), .8)
    glow('pv_low', .47, .18, 0, .255, .004, srgb('7a1a8a'), .8); glow('pv_marq', .48, .062, 0, .875, .068, srgb('ff3aa0'), 1.4)
    for s in (-1, 1): bx('pv_led', .014, .84, .012, s * (W / 2 - .019), .47, .01, pmat('pv_led', srgb('ff4ab0'), .3, 0, 0, emit=srgb('ff4ab0')), .003, 2)
    for s in (-1, 1): cube('pv_die', (.06, .06, .06), P3(s * .17, .955, 0), GOLD, .008, 3)
    for x in (-.058, 0, .058): disc('pv_btn', .015, x, .398, .104, .012, pmat('pv_r', srgb('ff3030'), .2, 0, 1, emit=srgb('801010')), 32, .002)
    sphere('pv_push', .032, P3(-.205, .452, .06), GOLD, None, 32, (1, 1, .55))
    sc = bpy.context.scene; w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.04, .03, .06, 1); bg.inputs['Strength'].default_value = 1
    def light(loc, en, size, col=(1, 1, 1)):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = en; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc
        d = Vector((0, 0, .55)) - Vector(loc); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    light((.9, 1.4, 1.2), 60, 1.2); light((-1.0, 1.0, .8), 25, 1.5, (.7, .8, 1)); light((0, -.8, 2.0), 30, 2, (1, .7, .9))
    cam = bpy.data.cameras.new('c'); cam.lens = 50; co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
    sc.render.resolution_x = 720; sc.render.resolution_y = 960; sc.view_settings.view_transform = 'AgX'
    for nm, loc in (('front', (-.55, 1.55, .62)), ('deck', (-.3, .62, .6))):
        co.location = loc; tgt = Vector((0, 0, .5 if nm == 'front' else .42)); co.rotation_euler = (tgt - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = outdir + '/preview_' + nm + '.png'; bpy.ops.render.render(write_still=True)
    print('rendered')
