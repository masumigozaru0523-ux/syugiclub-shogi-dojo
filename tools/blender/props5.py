"""遊戯倶楽部ビルの豪華な装飾（Blender）→ props5.glb
大理石の柱・クリスタルのシャンデリア・壁の燭台・金の額縁・飾り壺・ベルベットのロープ・噴水・ヤシの鉢・腰壁・天井のメダリオン・ベンチ
正面は +Y、原点は床の中心（壁掛けの物は壁の面）"""
import sys, math
exec(open('/home/claude/props_lib.py').read())
outdir = sys.argv[-1]
random.seed(11)

G = mat('deco_gold', srgb('d4a640'), .22, 1)
GD = mat('deco_gold_dark', srgb('9a7428'), .32, 1)
MW = mat('deco_marble_white', srgb('efebe4'), .14, 0, .7)
MD = mat('deco_marble_dark', srgb('2a2624'), .12, 0, .8)
MG = mat('deco_marble_green', srgb('1f4a3a'), .12, 0, .8)
VEL = mat('deco_velvet_red', srgb('7a0f1c'), .8)
VELB = mat('deco_velvet_navy', srgb('1c2448'), .8)
WOOD = mat('deco_wood_dark', srgb('3a2012'), .35, 0, .5)
PORC = mat('deco_porcelain', srgb('f4f2ee'), .18, 0, .8)
BLUE = mat('deco_cobalt', srgb('1f3f8f'), .2, 0, .8)
CRY = mat('deco_crystal', srgb('f6f8ff'), .02, 0, 1)
BULB = mat('deco_bulb', srgb('fff0c8'), .3)
SHADE = mat('deco_shade', srgb('f2e2c0'), .7)
WATER = mat('deco_water', srgb('5aa8d8'), .05, 0, 1)
LEAF = mat('deco_palm_leaf', srgb('2f6a2a'), .55)
LEAF2 = mat('deco_palm_leaf2', srgb('4a8a32'), .55)
TRUNK = mat('deco_palm_trunk', srgb('6a4a2a'), .9)
CANVAS = mat('deco_canvas', srgb('ffffff'), .6)


def lath(name, prof, m, loc=(0, 0, 0), parent=None, steps=40):
    o = lathe(name, prof, m, loc, parent, steps)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o


def tube(name, pts, r, m, parent=None, res=3):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        bp = sp.bezier_points[i]; bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.active_object; o.select_set(False)
    for p in o.data.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return o


def fluted(name, r, h, z0, flutes, depth, m, parent):
    """溝の入った柱身"""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); n = flutes * 4
    ring = lambda z: [bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, z)) for a, rr in ((i / n * math.tau, r - (depth if i % 4 in (1, 2) else 0)) for i in range(n))]
    rings = [ring(z0 + h * k / 6) for k in range(7)]
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m); o.parent = parent
    for p in me.polygons: p.use_smooth = True
    return o


# ================= 大理石の柱（高さ 4.2m：床から天井） =================
C = empty('deco_column')
cube('dc_plinth', (.78, .78, .16), (0, 0, .08), MD, .01, parent=C)
lath('dc_base', [(.0, .16), (.36, .16), (.36, .2), (.33, .23), (.34, .27), (.31, .3), (.3, .33), (0, .33)], MW, parent=C, steps=48)
torus('dc_base_ring', .3, .022, (0, 0, .345), G, C)
fluted('dc_shaft', .27, 3.3, .35, 16, .028, MW, C)
torus('dc_neck_ring', .27, .02, (0, 0, 3.66), G, C)
# 柱頭：アカンサスの葉を思わせる金の帯＋渦巻き
lath('dc_capital', [(0, 3.67), (.27, 3.67), (.29, 3.75), (.34, 3.86), (.4, 3.95), (.42, 3.98), (0, 3.98)], MW, parent=C, steps=48)
for i in range(8):
    a = i / 8 * math.tau
    lf = cube('dc_leaf', (.09, .03, .22), (0, 0, 0), G, .012, parent=C); lf.rotation_euler = (0, math.radians(-16), a); lf.location = (math.cos(a) * .31, math.sin(a) * .31, 3.8)
for i in range(4):
    a = i / 4 * math.tau + math.pi / 4
    v = torus('dc_volute', .07, .022, (math.cos(a) * .4, math.sin(a) * .4, 3.92), G, C, rot=(math.pi / 2, 0, a + math.pi / 2))
cube('dc_abacus', (.94, .94, .1), (0, 0, 4.03), MW, .012, parent=C)
cube('dc_abacus_gold', (.96, .96, .03), (0, 0, 3.985), G, .004, parent=C)
cube('dc_top', (1.0, 1.0, .12), (0, 0, 4.14), MD, .01, parent=C)

# ================= クリスタルのシャンデリア（天井から吊る：原点は天井の取り付け点、下へ伸びる） =================
H = empty('deco_chandelier')
cyl('dh_canopy', .2, .08, (0, 0, -.04), G, 32, .01, H, r2=.12)
for i in range(6): sphere('dh_chain', .028, (0, 0, -.12 - i * .07), G, H, 12)
lath('dh_stem', [(0, -.5), (.05, -.5), (.07, -.6), (.045, -.75), (.09, -.95), (.06, -1.1), (.12, -1.25), (.1, -1.32), (0, -1.36)], G, parent=H)
for tier, (R, z, arms) in enumerate([(.62, -1.15, 10), (.4, -.82, 8), (.22, -.6, 6)]):
    torus('dh_ring', R, .018, (0, 0, z), G, H)
    for k in range(arms):
        a = k / arms * math.tau + tier * .3; ca, sa = math.cos(a), math.sin(a)
        tube('dh_arm', [(ca * .06, sa * .06, z - .12), (ca * R * .55, sa * R * .55, z - .2), (ca * R, sa * R, z - .06), (ca * R * 1.05, sa * R * 1.05, z + .05)], .012, G, H)
        cyl('dh_cup', .035, .03, (ca * R * 1.05, sa * R * 1.05, z + .07), G, 16, 0, H, r2=.05)
        cyl('dh_candle', .016, .1, (ca * R * 1.05, sa * R * 1.05, z + .13), SHADE, 12, 0, H)
        sphere('deco_bulb', .03, (ca * R * 1.05, sa * R * 1.05, z + .2), BULB, H, 12, (1, 1, 1.4))
        # クリスタルの雫（2〜3連）
        for j in range(3 if tier == 0 else 2):
            sphere('dh_drop', .022 - j * .003, (ca * R * .8, sa * R * .8, z - .1 - j * .055), CRY, H, 8, (1, 1, 1.6))
# 下の籠：クリスタルの帯
for k in range(24):
    a = k / 24 * math.tau
    for j in range(4): sphere('dh_bead', .02, (math.cos(a) * (.5 - j * .1), math.sin(a) * (.5 - j * .1), -1.25 - j * .07), CRY, H, 8, (1, 1, 1.5))
sphere('dh_ball', .09, (0, 0, -1.48), CRY, H, 20)
sphere('dh_tip', .03, (0, 0, -1.6), CRY, H, 10, (1, 1, 2))

# ================= 壁の燭台（壁に付ける面が原点。手前 +Y） =================
W = empty('deco_sconce')
plate = lath('ds_plate', [(0, -.2), (.06, -.2), (.09, -.12), (.07, -.02), (.1, .08), (.05, .2), (0, .24)], G, steps=24)
plate.rotation_euler = (math.pi / 2, 0, 0); plate.scale = (1, 1, .25); plate.location = (0, .02, 0); plate.parent = W
for s in (-1, 1):
    tube('ds_arm', [(0, .04, -.06), (s * .08, .16, -.1), (s * .2, .2, 0), (s * .22, .2, .08)], .012, G, W)
    cyl('ds_cup', .03, .025, (s * .22, .2, .1), G, 16, 0, W, r2=.045)
    cyl('ds_candle', .015, .09, (s * .22, .2, .155), SHADE, 12, 0, W)
    sphere('deco_bulb', .028, (s * .22, .2, .22), BULB, W, 12, (1, 1, 1.4))
    cyl('ds_shade', .07, .12, (s * .22, .2, .24), SHADE, 24, 0, W, r2=.045)
sphere('ds_drop', .025, (0, .06, -.24), CRY, W, 10, (1, 1, 1.6))

# ================= 金の額縁（壁に付ける面が原点。中の絵は JS で描く：deco_canvas） =================
F = empty('deco_frame')
fw, fh = 1.2, .9
for (sx, sy, w, h) in [(0, fh / 2 + .05, fw + .2, .1), (0, -fh / 2 - .05, fw + .2, .1), (fw / 2 + .05, 0, .1, fh + .2), (-fw / 2 - .05, 0, .1, fh + .2)]:
    cube('df_bar', (w, .06, h), (sx, .03, sy), G, .02, 4, F)
    cube('df_bead', (w - .03 if w > h else .02, .075, .02 if w > h else h - .03), (sx * .97, .04, sy * .97), GD, .006, 2, F)
for (cx, cy) in [(1, 1), (1, -1), (-1, 1), (-1, -1)]:
    sphere('df_rosette', .055, (cx * (fw / 2 + .05), .065, cy * (fh / 2 + .05)), G, F, 16, (1, .5, 1))
cube('df_back', (fw, .02, fh), (0, .01, 0), WOOD, 0, parent=F)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, .025, 0), rotation=(-math.pi / 2, 0, 0))
cv = bpy.context.active_object; cv.name = 'deco_canvas'; cv.scale = (fw, fh, 1); bpy.ops.object.transform_apply(scale=True); cv.data.materials.append(CANVAS); cv.parent = F
for o in F.children: o.rotation_euler = (o.rotation_euler[0], o.rotation_euler[1], o.rotation_euler[2])
# 額縁は「立てた板」なので、全体を Y 方向の厚み・Z 方向の高さで作ってある（原点は額の中心、壁掛けで y=壁）

# ================= 飾り壺と台（高さ 1.75m） =================
V = empty('deco_vase')
lath('dv_ped', [(0, 0), (.26, 0), (.26, .05), (.21, .08), (.2, .12), (.15, .16), (.13, .7), (.16, .74), (.22, .78), (.24, .82), (.24, .86), (0, .86)], MG, parent=V)
torus('dv_ped_ring', .14, .012, (0, 0, .72), G, V)
lath('dv_body', [(0, .86), (.1, .86), (.12, .9), (.2, 1.02), (.25, 1.18), (.24, 1.32), (.16, 1.46), (.1, 1.54), (.09, 1.62), (.13, 1.7), (.12, 1.72), (0, 1.72)], PORC, parent=V, steps=48)
lath('dv_band', [(.2, 1.02), (.25, 1.18), (.24, 1.32)], BLUE, parent=V, steps=48).scale = (1.012, 1.012, 1)
for z in (.9, 1.46, 1.7): torus('dv_gold', {.9: .12, 1.46: .155, 1.7: .13}[z], .008, (0, 0, z), G, V)
for s in (-1, 1): torus('dv_handle', .06, .012, (s * .2, 0, 1.4), G, V, rot=(math.pi / 2, 0, 0))

# ================= ベルベットのロープのポール（金）＋ロープ =================
S = empty('deco_stanchion')
lath('dsn_base', [(0, 0), (.16, 0), (.16, .02), (.13, .05), (.04, .07), (0, .07)], G, parent=S)
cyl('dsn_post', .022, .9, (0, 0, .5), G, 24, 0, S)
lath('dsn_top', [(0, .94), (.03, .94), (.05, .97), (.06, 1.0), (.045, 1.04), (0, 1.06)], G, parent=S)
sphere('dsn_ball', .04, (0, 0, 1.08), G, S, 16)
R = empty('deco_rope')   # 長さ 1.6m（X 方向）、両端の高さ .9m
tube('drp_rope', [(-.8, 0, .9), (-.4, 0, .72), (0, 0, .66), (.4, 0, .72), (.8, 0, .9)], .022, VEL, R, 4)
for s in (-1, 1): cyl('drp_hook', .03, .06, (s * .78, 0, .9), G, 16, 0, R, rot=(0, math.pi / 2, 0))

# ================= 噴水（直径 3m） =================
Fo = empty('deco_fountain')
n = 8; ro, ri = 1.5, 1.32
me = bpy.data.meshes.new('dfo_basin'); bm = bmesh.new()
def oct_ring(r, z): return [bm.verts.new((math.cos(i / n * math.tau + math.pi / 8) * r, math.sin(i / n * math.tau + math.pi / 8) * r, z)) for i in range(n)]
a0, a1, b1, b0 = oct_ring(ro, 0), oct_ring(ro, .5), oct_ring(ri, .5), oct_ring(ri, .12)
for A, B in ((a0, a1), (a1, b1), (b1, b0)):
    for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
bm.faces.new(list(reversed(b0)))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
o = bpy.data.objects.new('dfo_basin', me); bpy.context.collection.objects.link(o); me.materials.append(MW); o.parent = Fo
bv = o.modifiers.new('bev', 'BEVEL'); bv.width = .02; bv.segments = 3; bv.limit_method = 'ANGLE'
# 縁石（八角形の幅広の縁）
me = bpy.data.meshes.new('dfo_rim'); bm = bmesh.new()
o1, i1, o2, i2 = oct_ring(1.56, .5), oct_ring(1.28, .5), oct_ring(1.56, .58), oct_ring(1.28, .58)
for A, B in ((o1, o2), (o2, i2), (i2, i1), (i1, o1)):
    for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
o = bpy.data.objects.new('dfo_rim', me); bpy.context.collection.objects.link(o); me.materials.append(MW); o.parent = Fo
bv = o.modifiers.new('bev', 'BEVEL'); bv.width = .025; bv.segments = 3; bv.limit_method = 'ANGLE'
for i in range(n):   # 角ごとの金の飾り
    a = i / n * math.tau + math.pi / 8
    sphere('dfo_knob', .05, (math.cos(a) * 1.42, math.sin(a) * 1.42, .62), G, Fo, 12)
cyl('deco_water', 1.33, .02, (0, 0, .42), WATER, 8, 0, Fo).rotation_euler = (0, 0, math.pi / 8)
lath('dfo_pillar', [(0, .1), (.32, .1), (.3, .2), (.18, .3), (.14, .9), (.2, 1.0), (.62, 1.08), (.66, 1.14), (.6, 1.18), (.2, 1.14), (.12, 1.2), (.1, 1.7), (.14, 1.75), (.36, 1.8), (.38, 1.85), (.32, 1.88), (.1, 1.86), (.07, 2.2), (.1, 2.26), (.05, 2.36), (0, 2.4)], MW, parent=Fo, steps=48)
cyl('deco_water', .6, .02, (0, 0, 1.15), WATER, 32, 0, Fo)
cyl('deco_water', .33, .02, (0, 0, 1.84), WATER, 32, 0, Fo)
for z, r in ((1.08, .63), (1.8, .37), (.5, 1.5)): torus('dfo_gold', r, .015, (0, 0, z), G, Fo)
sphere('dfo_finial', .07, (0, 0, 2.45), G, Fo, 16, (1, 1, 1.4))

# ================= ヤシの鉢（高さ 2.4m） =================
P = empty('deco_palm')
lath('dp_pot', [(0, 0), (.22, 0), (.24, .04), (.3, .3), (.34, .55), (.36, .6), (.34, .62), (0, .62)], G, parent=P)
torus('dp_rim', .34, .02, (0, 0, .6), GD, P)
cyl('dp_soil', .32, .02, (0, 0, .6), mat('soil', srgb('2a1a10'), .95), 24, 0, P)
tube('dp_trunk', [(0, 0, .6), (.04, .02, 1.2), (.02, -.03, 1.8)], .06, TRUNK, P)
for i in range(11):
    a = i / 11 * math.tau + random.random() * .3; ln = 1.0 + random.random() * .3; ca, sa = math.cos(a), math.sin(a)
    pts = [(.02, -.03, 1.8), (ca * ln * .4, sa * ln * .4, 2.05 + random.random() * .1), (ca * ln * .8, sa * ln * .8, 1.95), (ca * ln, sa * ln, 1.55 + random.random() * .2)]
    tube('dp_rib', pts, .008, TRUNK, P, 2)
    for k in range(9):   # 葉
        t = (k + 1) / 10; px = pts[0][0] + (pts[3][0] - pts[0][0]) * t; py = pts[0][1] + (pts[3][1] - pts[0][1]) * t
        pz = 1.8 + (2.05 - 1.8) * min(1, t * 2.2) - max(0, t - .45) * 1.0
        for s in (-1, 1):
            lf = cube('dp_leaf', (.4 * (1 - t * .5), .085, .006), (0, 0, 0), LEAF if (k + i) % 2 else LEAF2, 0, parent=P)
            lf.rotation_euler = (0, s * .5, a + s * 1.2); lf.location = (px - sa * s * .14, py + ca * s * .14, pz - .05)

# ================= 腰壁（2m 幅・高さ 1.1m：壁に付ける面が原点、手前 +Y） =================
WP = empty('deco_wainscot')
cube('dw_panel', (2.0, .03, 1.1), (0, .015, .55), WOOD, .004, parent=WP)
cube('dw_cap', (2.0, .07, .06), (0, .035, 1.11), WOOD, .01, 4, WP)
cube('dw_capg', (2.0, .075, .012), (0, .04, 1.075), G, .002, parent=WP)
cube('dw_base', (2.0, .05, .14), (0, .025, .07), WOOD, .01, 4, WP)
for s in (-1, 1):
    x = s * .5
    for (w, h, z) in [(.8, .02, .92), (.8, .02, .24)]: cube('dw_mold', (w, .045, h), (x, .03, z), G, .004, parent=WP)
    for zz in (.24, .92): pass
    cube('dw_moldL', (.02, .045, .7), (x - .39, .03, .58), G, .004, parent=WP)
    cube('dw_moldR', (.02, .045, .7), (x + .39, .03, .58), G, .004, parent=WP)
    cube('dw_inset', (.74, .035, .64), (x, .02, .58), mat('deco_wood_inset', srgb('4a2a16'), .3, 0, .6), .006, parent=WP)

# ================= 天井のメダリオン（原点は天井、下向き） =================
MD_ = empty('deco_medallion')
lath('dm_disc', [(0, 0), (.9, 0), (.9, -.03), (.8, -.05), (.7, -.04), (.55, -.07), (.4, -.06), (.25, -.09), (.12, -.08), (0, -.1)], mat('deco_plaster', srgb('f2ece0'), .7), parent=MD_, steps=64)
for r in (.82, .55, .3): torus('dm_gold', r, .012, (0, 0, -.06 if r < .8 else -.04), G, MD_)
for i in range(16):
    a = i / 16 * math.tau; lf = sphere('dm_petal', .06, (math.cos(a) * .68, math.sin(a) * .68, -.06), G, MD_, 10, (1.8, .7, .4)); lf.rotation_euler = (0, 0, a)

# ================= ふかふかのベンチ（長さ 1.6m） =================
B = empty('deco_bench')
cube('db_seat', (1.6, .55, .16), (0, 0, .42), VELB, .06, 4, B, sub=1)
for i in range(5):
    for j in range(2): sphere('db_button', .018, (-.64 + i * .32, -.12 + j * .24, .505), G, B, 8, (1, 1, .5))
cube('db_frame', (1.66, .6, .08), (0, 0, .3), WOOD, .02, 3, B)
for sx in (-1, 1):
    for sy in (-1, 1):
        lath('db_leg', [(0, 0), (.035, 0), (.045, .04), (.03, .14), (.04, .22), (.05, .26), (0, .27)], G, (sx * .72, sy * .24, 0), B, 16)

bpy.ops.export_scene.gltf(filepath=outdir + '/props5.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)
print('exported props5')
