"""7F ゲームセンターのレース筐体「虎カート」（Blender）→ props4.glb。正面（プレイヤー側）は +Y、原点は床の中心"""
import sys, math
exec(open('/home/claude/props_lib.py').read())
outdir = sys.argv[-1]

M['orange'] = mat('kart_orange', srgb('ff8a1a'), .25, 0, 1)
M['blackp'] = mat('kart_black', srgb('141416'), .35, 0, .6)
M['blackm'] = mat('kart_black_matte', srgb('1c1c20'), .8)
M['bezel'] = mat('kart_bezel', srgb('060608'), .1, 0, 1)
M['ribbed'] = mat('kart_floor_plate', srgb('3a3c42'), .45, .9)
M['seat'] = mat('kart_seat', srgb('16161a'), .55, 0, .2)
M['seatO'] = mat('kart_seat_orange', srgb('e86a10'), .5, 0, .2)
M['rubber'] = mat('kart_rubber', srgb('0e0e10'), .7)
M['btnR'] = mat('kart_btn_red', srgb('e01828'), .2, 0, 1)
M['btnY'] = mat('kart_btn_yellow', srgb('ffc21a'), .2, 0, 1)
M['led'] = mat('kart_led', srgb('ff3aa0'), .3)
M['grill'] = mat('kart_grill', srgb('2a2a30'), .6, .5)


def prism_yz(name, pts, x0, x1, m, parent=None, bevel=.008):
    """(y,z) の多角形を x0〜x1 に押し出した板（横から見た形で作る筐体の胴・側板）。横の面に (y,z) から UV"""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    a = [bm.verts.new((x0, y, z)) for y, z in pts]; b = [bm.verts.new((x1, y, z)) for y, z in pts]
    bm.faces.new(a); bm.faces.new(list(reversed(b)))
    n = len(pts)
    for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update()
    uv = bm.loops.layers.uv.new('UVMap')
    ys = [p[0] for p in pts]; zs = [p[1] for p in pts]
    for f in bm.faces:
        for l in f.loops: l[uv].uv = ((l.vert.co.y - min(ys)) / (max(ys) - min(ys)), (l.vert.co.z - min(zs)) / (max(zs) - min(zs)))
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if bevel:
        bv = o.modifiers.new('bev', 'BEVEL'); bv.width = bevel; bv.segments = 3; bv.limit_method = 'ANGLE'
    if parent: o.parent = parent
    return o


def tube3(name, pts, r, m, parent=None, closed=False):
    """3D の点列に沿った細い管（LED のライン・手すり）"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); o = bpy.context.active_object; o.select_set(False)
    for p in o.data.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return o


def plane(name, w, h, loc, rx, m, parent):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=(rx, 0, 0))
    f = bpy.context.active_object; f.name = name; f.scale = (w, h, 1); bpy.ops.object.transform_apply(scale=True)
    f.parent = parent; f.data.materials.append(m); return f


# ================= レース筐体（画面・ハンドル・ペダル・シート） =================
K = empty('kart_cabinet')
OY = -.45   # 全体を前後の中心にそろえるずらし
def P(pts): return [(y + OY, z) for y, z in pts]

# 胴（横から見た形）：下の前板 → ハンドルの台 → 画面の斜面 → ひさし → 天板
BODY = P([(-.95, .02), (.02, .02), (.02, .60), (.16, .78), (.14, .86), (-.12, .95), (-.30, 1.62), (.06, 1.68), (.08, 1.78), (-.95, 1.80)])
prism_yz('kc_body', BODY, -.55, .55, M['blackp'], K, .012)
# 側板（虎のオレンジ）：胴より一回り大きい
SIDE = P([(-.98, 0), (.06, 0), (.06, .58), (.22, .78), (.2, .9), (-.04, 1.0), (-.2, 1.62), (.14, 1.70), (.16, 1.84), (-.98, 1.86)])
for s in (-1, 1):
    x0, x1 = (.55, .62) if s > 0 else (-.62, -.55)
    prism_yz('kart_side', SIDE, x0, x1, M['orange'], K, .015)
    # 虎じまの黒い帯（側板の外側にうすく貼る）
    xo = .62 * s
    xa, xb = (xo, xo + .006) if s > 0 else (xo - .006, xo)
    for (ya, za, yb, zb, w) in [(-.9, .25, -.35, 1.05, .09), (-.75, .15, -.15, .95, .07), (-.55, .1, .0, .7, .06), (-.95, .9, -.6, 1.6, .08), (-.4, 1.15, -.25, 1.55, .05)]:
        dy, dz = yb - ya, zb - za; L = math.hypot(dy, dz); ny, nz = -dz / L * w, dy / L * w
        prism_yz('kc_stripe', P([(ya, za), (yb - ny * .2, zb - nz * .2), (yb + ny * .3, zb + nz * .3), (ya + ny, za + nz)]), xa, xb, M['blackm'], K, 0)
    # 側板の前のふちに LED のライン
    xl = (.625 if s > 0 else -.625)
    tube3('kart_led', [(xl, y, z) for y, z in P([(.06, .05), (.06, .58), (.22, .78), (.2, .9), (-.04, 1.0), (-.2, 1.62), (.14, 1.70), (.16, 1.84)])], .012, M['led'], K)

# 画面（斜面に合わせて 15° うしろに傾ける）。ベゼルの上に kart_screen（絵はJSで描く）
sy, sz = -.21 + OY, 1.285; ny, nz = .966, .259
cube('kc_bezel', (1.08, .03, .69), (0, sy + ny * .015, sz + nz * .015), M['bezel'], .01, parent=K).rotation_euler = (.2618, 0, 0)
plane('kart_screen', .96, .54, (0, sy + ny * .032, sz + nz * .032), -1.309, mat('kart_screen_m', srgb('101018'), .2), K)
# ひさしの下のライト（画面を照らす帯）
cube('kc_hoodlight', (1.0, .04, .015), (0, .0 + OY, 1.655), M['led'], .004, parent=K).rotation_euler = (-.17, 0, 0)

# 看板（天板の上の箱、正面の kart_marquee に絵をJSで描く）
cube('kc_marquee_box', (1.24, .62, .38), (0, -.22 + OY, 2.0), M['blackp'], .02, parent=K)
plane('kart_marquee', 1.16, .32, (0, .092 + OY, 2.0), -math.pi / 2, mat('kart_marquee_m', srgb('ffffff'), .4), K)
for s in (-1, 1):   # 看板の左右のスピーカー
    cyl('kc_spk', .07, .03, (s * .5, .1 + OY, 1.74), M['grill'], 24, .004, K, rot=(math.pi / 2, 0, 0))

# ハンドルの台・ボタン
for (x, m, r) in [(-.36, M['btnR'], .045), (.36, M['btnY'], .045)]:
    cyl('kart_btn', r, .03, (x, .06 + OY, .9), m, 32, .006, K, rot=(-.33, 0, 0))
    torus('kc_btn_ring', r + .006, .006, (x, .057 + OY, .89), M['chrome'], K, rot=(-.33, 0, 0))
# ハンドル（コラム・リム・スポーク・中央）
cyl('kc_column', .035, .24, (0, .18 + OY, .9), M['blackm'], 24, 0, K, rot=(-.913, 0, 0))
WC = (0, .3 + OY, .99); tilt = -.925
W = empty('kart_wheel'); W.location = WC; W.rotation_euler = (tilt, 0, 0); W.parent = K
torus('kart_wheel_rim', .17, .024, (0, 0, 0), M['rubber'], W)
cyl('kc_hub', .055, .05, (0, 0, .0), M['blackp'], 32, .01, W)
cyl('kc_hub_logo', .035, .052, (0, 0, .0), M['orange'], 32, 0, W)
for a in (0, math.pi * 2 / 3, math.pi * 4 / 3):
    sp = cube('kc_spoke', (.03, .14, .015), (math.sin(a) * .1, -math.cos(a) * .1, 0), M['blackp'], .005, parent=W); sp.rotation_euler = (0, 0, -a)
# 前の板：コイン投入口・スピーカー
cube('kc_coinplate', (.16, .012, .22), (.3, .028 + OY, .42), M['chrome'], .004, parent=K)
cube('kc_coinslot', (.012, .006, .06), (.3, .035 + OY, .47), M['rubber'], 0, parent=K)
cube('kart_coin_lamp', (.08, .008, .03), (.3, .035 + OY, .37), M['btnR'], .003, parent=K)
cube('kc_coinret', (.07, .01, .05), (.3, .035 + OY, .32), M['rubber'], .004, parent=K)
for x in (-.3, -.1):
    cyl('kc_fspk', .07, .02, (x, .03 + OY, .42), M['grill'], 24, .004, K, rot=(math.pi / 2, 0, 0))

# 足もとの台・ペダル
cube('kc_floor', (1.2, 1.0, .08), (0, .52 + OY, .04), M['ribbed'], .01, parent=K)
for i in range(9): cube('kc_rib', (1.1, .015, .006), (0, .1 + i * .1 + OY, .083), M['steelD'], 0, parent=K)
cube('kc_pedalbox', (.5, .22, .14), (0, .14 + OY, .14), M['blackm'], .02, parent=K)
for x, nm in ((-.12, 'kc_brake'), (.12, 'kc_accel')):
    p = cube(nm, (.1, .2 if nm == 'kc_accel' else .14, .018), (x, .3 + OY, .17), M['steelD'], .004, parent=K); p.rotation_euler = (.75, 0, 0)

# シート（台・座面・背もたれ・横の張り出し）
cube('kc_seatbase', (.42, .4, .3), (0, .9 + OY, .23), M['blackm'], .02, parent=K)
cube('kc_seatpan', (.52, .5, .1), (0, .86 + OY, .43), M['seat'], .04, segs=4, parent=K, sub=1)
bk = cube('kc_seatback', (.52, .12, .66), (0, 1.12 + OY, .78), M['seat'], .05, segs=4, parent=K, sub=1); bk.rotation_euler = (-.24, 0, 0)
for s in (-1, 1):
    b = cube('kc_bolster', (.08, .14, .6), (s * .27, 1.08 + OY, .74), M['seatO'], .035, segs=4, parent=K, sub=1); b.rotation_euler = (-.24, 0, 0)
    cube('kc_bolster_s', (.08, .46, .14), (s * .27, .84 + OY, .5), M['seatO'], .035, segs=4, parent=K, sub=1)
cube('kc_headstripe', (.18, .125, .5), (0, 1.115 + OY, .82), M['seatO'], .04, segs=4, parent=K, sub=1).rotation_euler = (-.24, 0, 0)
# 筐体とシートをつなぐ横の柱（足もとの台のふち）
for s in (-1, 1):
    cube('kc_rail', (.06, .98, .12), (s * .6, .52 + OY, .1), M['orange'], .015, parent=K)
    tube3('kart_led', [(s * .632, .05 + OY, .1), (s * .632, 1.0 + OY, .1)], .01, M['led'], K)

bpy.ops.export_scene.gltf(filepath=outdir + '/props4.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)
print('exported props4')
