"""カジノ・テーブルゲーム・アミューズメントの小物（Blender）→ props3.glb。正面は +Y、原点は床の中心"""
import sys, math
exec(open('/home/claude/props_lib.py').read())
outdir = sys.argv[-1]
M['felt'] = mat('felt_green', srgb('1f6a3a'), .95)
M['feltB'] = mat('felt_blue', srgb('1f4a8a'), .95)
M['feltR'] = mat('felt_red', srgb('7a1420'), .95)
M['rail'] = mat('rail_leather', srgb('2a160c'), .4, 0, .4)
M['maho'] = mat('mahogany', srgb('4a1e10'), .35, 0, .5)
M['ivory'] = mat('ivory', srgb('f2ead8'), .3, 0, .4)
M['glass'] = mat('glass_clear', srgb('e8f2ff'), .02)
M['glass'].blend_method = 'BLEND' if hasattr(M['glass'], 'blend_method') else None
M['glass'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .18
M['pinkp'] = mat('plastic_pink', srgb('ff5aa0'), .3, 0, .6)
M['yellowp'] = mat('plastic_yellow', srgb('ffc83a'), .3, 0, .6)
M['blackp'] = mat('plastic_black', srgb('141416'), .35, 0, .5)
M['pinW'] = mat('pin_white', srgb('f6f4ee'), .18, 0, .9)
M['pinR'] = mat('pin_red', srgb('c4161f'), .2, 0, .9)
M['fur1'] = mat('fur_brown', srgb('a5713a'), .95); M['fur2'] = mat('fur_white', srgb('f2eee6'), .95); M['fur3'] = mat('fur_yellow', srgb('f2c43a'), .95)
M['eye'] = mat('eye_black', srgb('0a0a0a'), .2, 0, 1)
M['pink'] = mat('nose_pink', srgb('e98aa0'), .6)

def slab(name, pts, z0, z1, m, parent=None, bevel=.01, uvbox=None):
    """多角形 pts を z0〜z1 に押し出した板。上面に (x,y) から UV を付ける"""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bot = [bm.verts.new((x, y, z0)) for x, y in pts]; top = [bm.verts.new((x, y, z1)) for x, y in pts]
    ft = bm.faces.new(top); bm.faces.new(list(reversed(bot)))
    n = len(pts)
    for i in range(n): bm.faces.new((bot[i], bot[(i + 1) % n], top[(i + 1) % n], top[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)   # 点の並びが時計回りでも上面が上を向くように
    bm.normal_update()
    uv = bm.loops.layers.uv.new('UVMap')
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    x0, x1, y0, y1 = uvbox or (min(xs), max(xs), min(ys), max(ys))
    for f in bm.faces:
        for l in f.loops: l[uv].uv = ((l.vert.co.x - x0) / (x1 - x0), (l.vert.co.y - y0) / (y1 - y0))
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if bevel:
        b = o.modifiers.new('bev', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    if parent: o.parent = parent
    return o
def ring_tube(name, pts, r, z, m, parent=None, closed=False):
    """点列に沿った丸い縁（ラバー・革のレール）"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, (x, y) in enumerate(pts): sp.points[i].co = (x, y, z, 1)
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); o = bpy.context.active_object; o.select_set(False)
    for p in o.data.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return o
def arc(R, a0, a1, n, cx=0, cy=0, sx=1, sy=1):
    return [(cx + math.cos(a0 + (a1 - a0) * i / n) * R * sx, cy + math.sin(a0 + (a1 - a0) * i / n) * R * sy) for i in range(n + 1)]
def pedestal(name, parent, h=.72, r=.2, m=None):
    lathe(name, [(0, 0), (r * 1.6, 0), (r * 1.6, .04), (r * .5, .08), (r * .35, h * .5), (r * .5, h - .04), (r * 1.2, h), (0, h)], m or M['maho'], parent=parent, steps=40)

# ================= ブラックジャック台（半月形。ディーラーは直線側 -Y、客は弧の側 +Y） =================
BJ = empty('bj_table')
R = 1.25
pts = [(-R, 0)] + arc(R, math.pi, 2 * math.pi, 48, sy=-1)[1:-1] + [(R, 0)]
pts = [(x, y - .35) for x, y in pts]
slab('bj_felt', pts, .74, .76, M['felt'], BJ, .004)
slab('bj_body', pts, .58, .74, M['maho'], BJ, .01)
ring_tube('bj_rail', [p for p in pts[1:-1]], .05, .79, M['rail'], BJ)
cube('bj_back', (2.5, .12, .1), (0, -.35 - .06, .78), M['maho'], .02, parent=BJ)
cube('bj_tray', (.62, .18, .04), (0, -.27, .775), M['blackp'], .006, parent=BJ)
for i in range(8): cube('bj_tray_slot', (.06, .16, .02), (-.27 + i * .077, -.27, .79), M['maho'], .003, parent=BJ)
cube('bj_shoe', (.18, .3, .12), (.55, -.15, .82), M['blackp'], .02, parent=BJ)
pedestal('bj_ped', BJ, .58, .22)

# ================= ポーカー台（楕円） =================
PK = empty('poker_table')
pts = arc(1.0, 0, 2 * math.pi, 64, sx=1.25, sy=.7)[:-1]
slab('pk_felt', pts, .74, .76, M['feltB'], PK, .004)
slab('pk_body', pts, .58, .74, M['maho'], PK, .01)
ring_tube('pk_rail', pts, .06, .79, M['rail'], PK, True)
pedestal('pk_ped', PK, .58, .24)

# ================= カジノの椅子 =================
CC = empty('casino_chair')
cyl('cc2_seat', .23, .1, (0, 0, .72), M['feltR'], 40, .03, CC)
torus('cc2_pipe', .23, .02, (0, 0, .72), M['brass'], CC)
cube('cc2_back', (.42, .08, .42), (0, -.22, 1.0), M['feltR'], .04, 3, CC, sub=1)
cube('cc2_backframe', (.46, .06, .46), (0, -.25, 1.0), M['brass'], .02, parent=CC)
cyl('cc2_pole', .03, .66, (0, 0, .36), M['brass'], 16, parent=CC)
torus('cc2_foot', .18, .015, (0, 0, .3), M['brass'], CC)
cyl('cc2_base', .24, .03, (0, 0, .015), M['brass'], 40, .01, CC)

# ================= ルーレット台（台・ボウル・中心の飾り。数字の輪はJSで描く） =================
RL = empty('roulette_table')
slab('rl_felt', [(-1.3, -.6), (1.3, -.6), (1.3, .6), (-1.3, .6)], .74, .76, M['felt'], RL, .004)
slab('rl_body', [(-1.35, -.65), (1.35, -.65), (1.35, .65), (-1.35, .65)], .58, .74, M['maho'], RL, .02)
ring_tube('rl_rail', [(-1.3, -.6), (1.3, -.6), (1.3, .6), (-1.3, .6)], .045, .78, M['rail'], RL, True)
for x in (-1.1, 1.1):
    for y in (-.45, .45): lathe('rl_leg', [(0, 0), (.06, 0), (.04, .1), (.05, .3), (.035, .5), (.06, .58), (0, .58)], M['maho'], (x, y, 0), RL, 20)
# ボウル（左端に埋め込む）
lathe('rl_bowl', [(0, .74), (.42, .74), (.47, .78), (.48, .86), (.44, .87), (.4, .8), (.3, .78), (0, .78)], M['maho'], (-.85, 0, 0), RL, 64)
lathe('rl_track', [(.39, .79), (.43, .8), (.44, .855), (.42, .858), (.4, .815)], M['walnut'], (-.85, 0, 0), RL, 64)

# ================= 碁盤（五目並べ）：足付きの厚い盤 =================
GB = empty('goban')
slab('goban_top', [(-.22, -.24), (.22, -.24), (.22, .24), (-.22, .24)], .2, .36, M['oak'], GB, .006)
for x in (-.14, .14):
    for y in (-.15, .15): lathe('goban_leg', [(0, 0), (.035, 0), (.055, .05), (.06, .1), (.045, .15), (.03, .2), (0, .2)], M['oak'], (x, y, 0), GB, 24)

# ================= オセロ盤（低いテーブルの上の緑の盤） =================
OT = empty('othello_set')
cube('ot_table', (.9, .9, .06), (0, 0, .7), M['walnut'], .015, parent=OT)
for x in (-.38, .38):
    for y in (-.38, .38): cube('ot_leg', (.05, .05, .68), (x, y, .34), M['walnut'], .008, parent=OT)
slab('ot_frame', [(-.3, -.3), (.3, -.3), (.3, .3), (-.3, .3)], .73, .755, M['blackp'], OT, .006)
slab('oth_top', [(-.27, -.27), (.27, -.27), (.27, .27), (-.27, .27)], .755, .758, M['felt'], OT, 0)

# ================= 全自動の麻雀卓 =================
MJ = empty('mahjong_table')
cube('mj_body', (.96, .96, .66), (0, 0, .4), M['blackp'], .03, parent=MJ)
cube('mj_skirt', (.9, .9, .1), (0, 0, .05), M['steelD'], .01, parent=MJ)
slab('mj_frame', [(-.48, -.48), (.48, -.48), (.48, .48), (-.48, .48)], .73, .76, M['maho'], MJ, .015)
slab('mj_felt', [(-.4, -.4), (.4, -.4), (.4, .4), (-.4, .4)], .76, .762, M['feltB'], MJ, 0)
cyl('mj_center', .07, .012, (0, 0, .766), M['blackp'], 32, .004, MJ)
for a in range(4):
    ang = a * math.pi / 2; cx, cy = math.sin(ang) * .44, -math.cos(ang) * .44
    o = cube('mj_score', (.1, .02, .012), (cx, cy, .765), M['black'], .002, parent=MJ); o.rotation_euler = (0, 0, ang)

# ================= ビリヤード台（8フィート：プレー面 2.24×1.12） =================
PT = empty('pool_table')
W2, H2 = 1.12, .56
slab('pool_felt', [(-W2, -H2), (W2, -H2), (W2, H2), (-W2, H2)], .76, .77, M['feltB'], PT, 0)
slab('pool_bed', [(-W2 - .02, -H2 - .02), (W2 + .02, -H2 - .02), (W2 + .02, H2 + .02), (-W2 - .02, H2 + .02)], .6, .76, M['maho'], PT, .01)
# クッション（6本：ポケットの所で切る）
cg = .07
for (x0, x1, y, s) in ((-W2 + cg, -cg * .8, H2, 1), (cg * .8, W2 - cg, H2, 1), (-W2 + cg, -cg * .8, -H2, -1), (cg * .8, W2 - cg, -H2, -1)):
    slab('pool_cushion', [(x0, y), (x1, y), (x1 - .03, y + s * .045), (x0 + .03, y + s * .045)] if s > 0 else [(x0 + .03, y + s * .045), (x1 - .03, y + s * .045), (x1, y), (x0, y)], .77, .81, M['feltB'], PT, .004)
for (x, s) in ((W2, 1), (-W2, -1)):
    pts = [(x, -H2 + cg), (x + s * .045, -H2 + cg + .03), (x + s * .045, H2 - cg - .03), (x, H2 - cg)]
    slab('pool_cushion', pts if s > 0 else list(reversed(pts)), .77, .81, M['feltB'], PT, .004)
# 木の縁（レール）と目印
for (w, h, x, y) in ((2 * W2 + .34, .13, 0, H2 + .11), (2 * W2 + .34, .13, 0, -H2 - .11), (.13, 2 * H2 + .1, W2 + .11, 0), (.13, 2 * H2 + .1, -W2 - .11, 0)):
    cube('pool_rail', (w, h, .07), (x, y, .79), M['maho'], .02, parent=PT)
for i in range(1, 8):
    if i == 4: continue
    for y in (H2 + .11, -H2 - .11): cyl('pool_sight', .008, .004, (-W2 + i * 2 * W2 / 8, y, .827), M['ivory'], 12, parent=PT)
for i in (1, 2, 3):
    for x in (W2 + .11, -W2 - .11): cyl('pool_sight', .008, .004, (x, -H2 + i * 2 * H2 / 4, .827), M['ivory'], 12, parent=PT)
# ポケット
for (x, y) in ((-W2, -H2), (0, -H2 - .02), (W2, -H2), (-W2, H2), (0, H2 + .02), (W2, H2)):
    cyl('pool_pocket', .065, .06, (x, y, .78), M['blackp'], 32, .01, PT)
    torus('pool_pocket_rim', .066, .012, (x, y, .81), M['rail'], PT)
cube('pool_apron', (2 * W2 + .3, 2 * H2 + .3, .16), (0, 0, .56), M['maho'], .02, parent=PT)
for x in (-W2 + .05, W2 - .05):
    for y in (-H2 + .02, H2 - .02): lathe('pool_leg', [(0, 0), (.09, 0), (.08, .06), (.06, .15), (.08, .3), (.07, .42), (.09, .48), (0, .48)], M['maho'], (x, y, 0), PT, 24)

# ================= ダーツマシン（ボードは dart_face にJSで描く） =================
DM = empty('dart_machine')
cube('dm_body', (.8, .4, 2.2), (0, -.2, 1.1), M['blackp'], .03, parent=DM)
cube('dm_frame', (.86, .08, 1.0), (0, .01, 1.5), M['steelD'], .02, parent=DM)
cube('dm_recess', (.74, .04, .9), (0, .03, 1.5), M['black'], .01, parent=DM)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, .052, 1.5), rotation=(-math.pi / 2, 0, 0)); f = bpy.context.active_object; f.name = 'dart_face'; f.scale = (.62, .62, 1); bpy.ops.object.transform_apply(scale=True); f.parent = DM; f.data.materials.append(M['white'])
torus('dm_catch', .36, .03, (0, .06, 1.5), M['blackp'], DM, rot=(math.pi / 2, 0, 0))
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, .02, 2.08), rotation=(-math.pi / 2, 0, 0)); f = bpy.context.active_object; f.name = 'dart_sign'; f.scale = (.74, .2, 1); bpy.ops.object.transform_apply(scale=True); f.parent = DM; f.data.materials.append(M['white'])
cube('dm_screen', (.5, .03, .28), (0, .02, .82), M['black'], .01, parent=DM)
for x in (-.42, .42): cube('dm_light', (.03, .05, 1.9), (x, .0, 1.1), M['pinkp'], .01, parent=DM)
cube('dm_ledge', (.7, .2, .04), (0, .1, .6), M['steelD'], .01, parent=DM)

# ================= クレーンゲーム機（ガラスの箱・取り出し口。アームはJS） =================
CM = empty('crane_machine')
cube('cm_base', (1.0, 1.0, .9), (0, 0, .45), M['pinkp'], .03, parent=CM)
cube('cm_panel', (1.0, .3, .12), (0, .5, .86), M['steel'], .02, parent=CM).rotation_euler = (.25, 0, 0)
cube('cm_chute', (.3, .06, .3), (.3, .52, .35), M['blackp'], .02, parent=CM)
cube('cm_chute_flap', (.26, .01, .22), (.3, .555, .37), mat('flap', srgb('d0e4ff'), .1), .005, parent=CM)
cyl('cm_joy', .012, .1, (-.2, .55, .98), M['steel'], 12, parent=CM)
sphere('cm_joyball', .03, (-.2, .55, 1.04), mat('joy_red', srgb('e02020'), .2, 0, 1), CM)
cyl('cm_btn', .035, .03, (.05, .56, .97), M['yellowp'], 24, .005, CM)
for x in (-.48, .48):
    for y in (-.48, .48): cube('cm_post', (.04, .04, 1.1), (x, y, 1.45), M['steel'], .008, parent=CM)
for side in range(4):
    a = side * math.pi / 2
    o = cube('cm_glass', (.92, .006, 1.06), (math.sin(a) * .48, -math.cos(a) * .48, 1.45), M['glass'], 0, parent=CM); o.rotation_euler = (0, 0, a)
cube('cm_floor', (.92, .92, .02), (0, 0, .91), M['white'], 0, parent=CM)
cube('cm_hole', (.3, .3, .025), (.3, .3, .912), M['blackp'], .004, parent=CM)
cube('cm_top', (1.04, 1.04, .3), (0, 0, 2.15), M['pinkp'], .03, parent=CM)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, .525, 2.15), rotation=(-math.pi / 2, 0, 0)); f = bpy.context.active_object; f.name = 'crane_sign'; f.scale = (.9, .24, 1); bpy.ops.object.transform_apply(scale=True); f.parent = CM; f.data.materials.append(M['white'])
for y in (-.4, .4): cube('cm_rail', (.9, .03, .03), (0, y, 1.96), M['steel'], .004, parent=CM)

# ================= ぬいぐるみ（景品） =================
def plush(name, body, accent):
    P = empty(name)
    sphere(name + '_body', .085, (0, 0, .085), body, P, 20, (1, .9, 1.05))
    sphere(name + '_head', .075, (0, 0, .21), body, P, 20)
    for x in (-.05, .05): sphere(name + '_ear', .028, (x, 0, .275), body, P, 12)
    for x in (-.025, .025): sphere(name + '_eye', .011, (x, .066, .22), M['eye'], P, 10)
    sphere(name + '_nose', .016, (0, .07, .198), accent, P, 10, (1.2, 1, .8))
    for x in (-.075, .075): sphere(name + '_arm', .03, (x, .02, .12), body, P, 12, (1, 1, 1.4))
    for x in (-.045, .045): sphere(name + '_foot', .032, (x, .03, .02), body, P, 12, (1, 1.3, .7))
    return P
plush('plush_bear', M['fur1'], M['pink'])
plush('plush_cat', M['fur2'], M['pink'])
plush('plush_chick', M['fur3'], mat('beak', srgb('ff8a1a'), .5))

# ================= ボウリング（ピン・ボール・ボールリターン） =================
BP = empty('bowling_pin')
prof = [(0, 0), (.026, 0), (.04, .02), (.059, .1), (.06, .13), (.05, .2), (.03, .25), (.022, .27), (.023, .29), (.032, .33), (.03, .36), (.015, .38), (0, .381)]
lathe('pin_body', prof, M['pinW'], parent=BP, steps=32)
lathe('pin_stripe', [(.0236, .262), (.0232, .265), (.0225, .272), (.0222, .278)], M['pinR'], parent=BP, steps=32)
lathe('pin_stripe2', [(.0226, .284), (.0228, .288), (.0232, .292)], M['pinR'], parent=BP, steps=32)
BB = empty('bowling_ball')
sphere('ball_body', .108, (0, 0, .108), mat('ball_blue', srgb('1f4ad6'), .12, 0, 1), BB, 32)
for (x, z) in ((-.022, .2), (.022, .2), (0, .165)): sphere('ball_hole', .012, (x, .09, z), M['eye'], BB, 10, (1, .3, 1))
BR = empty('ball_return')
cube('br_base', (.5, 1.1, .3), (0, 0, .15), M['steelD'], .03, parent=BR)
lathe('br_hood', [(0, .3), (.24, .3), (.26, .5), (.2, .66), (0, .7)], M['pinkp'], (0, .25, 0), BR, 40)
for x in (-.12, .12): cyl('br_rail', .015, 1.0, (x, -.05, .36), M['steel'], 12, rot=(math.pi / 2, 0, 0), parent=BR)

layout = [BJ, PK, CC, RL, GB, OT, MJ, PT, DM, CM, BP, BB, BR]
for i, o in enumerate(layout): o.location = ((i % 7) * 3.5 - 10, (i // 7) * 4, 0)
for i, n in enumerate(['plush_bear', 'plush_cat', 'plush_chick']): bpy.data.objects[n].location = (8 + i * .4, 6, 0)
bpy.ops.export_scene.gltf(filepath=outdir + '/props3.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)
print('exported props3')
