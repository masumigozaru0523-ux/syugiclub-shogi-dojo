"""遊戯倶楽部ビルの小物を Blender で作って props.glb に書き出す（メートル単位、各モデルの原点は床の中心・正面は +Y → glTF で +Z）"""
import bpy, bmesh, math, sys, random
from mathutils import Vector

out = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
random.seed(7)

# ---------- 素材 ----------
def mat(name, col, rough=.5, metal=0., coat=0.):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat
    return m
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
M = {
    'steel': mat('steel', srgb('c9ccd1'), .28, 1),
    'steelD': mat('steel_dark', srgb('7d828a'), .35, 1),
    'brass': mat('brass', srgb('c9a24f'), .25, 1),
    'black': mat('black_glass', srgb('0b0c0e'), .08, 0, 1),
    'walnut': mat('walnut', srgb('5a3418'), .38, 0, .4),
    'oak': mat('oak', srgb('9a6a3a'), .42),
    'marble': mat('marble_top', srgb('ece8e0'), .12, 0, .6),
    'leather': mat('leather_red', srgb('6a1616'), .45, 0, .2),
    'leatherB': mat('leather_brown', srgb('5a3420'), .5, 0, .2),
    'fabric': mat('fabric_navy', srgb('2a3550'), .85),
    'cushion': mat('fabric_cream', srgb('d9cfbd'), .9),
    'pot': mat('ceramic', srgb('e8e2d6'), .3, 0, .5),
    'soil': mat('soil', srgb('2a1a10'), .95),
    'leaf': mat('leaf', srgb('2f6a32'), .6),
    'leaf2': mat('leaf_light', srgb('4f8a3a'), .6),
    'bark': mat('bark', srgb('4a3020'), .9),
    'white': mat('white_matte', srgb('f1ede6'), .6),
    'mann': mat('mannequin', srgb('e9e4dc'), .35, 0, .3),
    'red': mat('lamp_red', srgb('d01818'), .3),
    'glow': mat('bulb', srgb('fff1d0'), .3),
    'crystal': mat('crystal', srgb('f4f6ff'), .02, 0, 1),
    'chrome': mat('chrome', srgb('e6e8ec'), .12, 1),
    'seat': mat('seat_red', srgb('9a1020'), .4, 0, .4),
    'books': [mat('book_' + str(i), srgb(c), .7) for i, c in enumerate(['7a1f1f', '1f4a7a', '2f6a3a', '8a6a2a', '4a2a5a', 'd9c9a0', '2a2a2a', 'a0522d'])],
}

def link(o, parent=None):
    bpy.context.collection.objects.link(o) if o.name not in bpy.context.collection.objects else None
    if parent: o.parent = parent
    return o
def empty(name):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); return e
def cube(name, size, loc, m, bevel=.01, segs=3, parent=None, sub=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        b = o.modifiers.new('bev', 'BEVEL'); b.width = bevel; b.segments = segs; b.limit_method = 'ANGLE'
    if sub:
        s = o.modifiers.new('sub', 'SUBSURF'); s.levels = s.render_levels = sub
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return o
def cyl(name, r, h, loc, m, verts=32, bevel=0, parent=None, rot=(0, 0, 0), r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=verts, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, vertices=verts, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name
    if bevel:
        b = o.modifiers.new('bev', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    o.data.materials.append(m)
    sm = o.modifiers.new('ws', 'WEIGHTED_NORMAL') if False else None
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    if parent: o.parent = parent
    return o
def sphere(name, r, loc, m, parent=None, segs=24, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=segs, ring_count=segs // 2)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    bpy.ops.object.shade_smooth(); o.data.materials.append(m)
    if parent: o.parent = parent
    return o
def lathe(name, prof, m, loc=(0, 0, 0), parent=None, steps=40):
    """prof: [(r, z), ...] を回転させて作る（壺・脚・燭台）"""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    verts = [bm.verts.new((r, 0, z)) for r, z in prof]
    for a, b in zip(verts, verts[1:]): bm.edges.new((a, b))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=steps, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = loc
    for p in me.polygons: p.use_smooth = True
    me.materials.append(m)
    if parent: o.parent = parent
    return o
def torus(name, R, r, loc, m, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=48, minor_segments=12)
    o = bpy.context.active_object; o.name = name; bpy.ops.object.shade_smooth(); o.data.materials.append(m)
    if parent: o.parent = parent
    return o

# ================= エレベーター（扉は左右別オブジェクト：JSで開閉） =================
E = empty('elevator')
cube('elev_frameL', (.16, .14, 2.55), (-1.03, 0, 1.275), M['steel'], .02, parent=E)
cube('elev_frameR', (.16, .14, 2.55), (1.03, 0, 1.275), M['steel'], .02, parent=E)
cube('elev_frameT', (2.22, .14, .2), (0, 0, 2.55 + .1), M['steel'], .02, parent=E)
cube('elev_sill', (2.0, .2, .03), (0, .02, .015), M['steelD'], .004, parent=E)
cube('elev_back', (1.9, .04, 2.5), (0, -.14, 1.25), M['black'], 0, parent=E)
for nm, x in (('elevator_doorL', -.475), ('elevator_doorR', .475)):
    d = cube(nm, (.95, .04, 2.5), (x, -.03, 1.25), M['steel'], .006, parent=E)
    cube(nm + '_line', (.012, .042, 2.48), (x + (.47 if x < 0 else -.47), -.03, 1.25), M['steelD'], 0, parent=d)
# 階数表示（上の黒いガラス）
cube('elev_indicator', (.7, .05, .22), (0, .02, 2.95), M['black'], .01, parent=E)
cube('elev_indicator_trim', (.76, .04, .28), (0, .0, 2.95), M['brass'], .008, parent=E)
# 呼びボタン
cube('elev_callplate', (.14, .03, .34), (1.32, .02, 1.15), M['steel'], .008, parent=E)
cyl('elev_btn_up', .03, .02, (1.32, .04, 1.23), M['glow'], 24, rot=(math.pi / 2, 0, 0), parent=E)
cyl('elev_btn_dn', .03, .02, (1.32, .04, 1.07), M['glow'], 24, rot=(math.pi / 2, 0, 0), parent=E)
E.location = (0, 0, 0)

# ================= 受付・ショップのカウンター =================
D = empty('desk')
cube('desk_body', (3.2, .7, 1.0), (0, 0, .5), M['walnut'], .02, parent=D)
for i in range(6):
    cube('desk_panel%d' % i, (.48, .02, .7), (-1.3 + i * .52, .36, .52), M['oak'], .01, parent=D)
cube('desk_top', (3.36, .86, .06), (0, .02, 1.03), M['marble'], .02, parent=D)
cube('desk_kick', (3.1, .62, .08), (0, -.02, .04), M['black'], .005, parent=D)
cube('desk_brass', (3.3, .02, .03), (0, .43, .92), M['brass'], .005, parent=D)
# カウンター上：レジ風の端末と小さな看板立て
cube('desk_term', (.34, .24, .22), (.9, -.1, 1.18), M['black'], .02, parent=D).rotation_euler = (-.4, 0, 0)
cube('desk_bell_base', (.12, .12, .02), (-.9, .1, 1.07), M['walnut'], .005, parent=D)
sphere('desk_bell', .05, (-.9, .1, 1.1), M['brass'], parent=D, scale=(1, 1, .7))

# ================= ソファ =================
S = empty('sofa')
cube('sofa_base', (1.9, .82, .36), (0, 0, .3), M['leatherB'], .05, 4, S, sub=1)
cube('sofa_back', (1.9, .22, .55), (0, -.32, .7), M['leatherB'], .06, 4, S, sub=1)
for x in (-.98, .98): cube('sofa_arm', (.2, .82, .42), (x, 0, .55), M['leatherB'], .07, 4, S, sub=1)
for x in (-.43, .43): cube('sofa_cush', (.84, .62, .14), (x, .06, .54), M['leatherB'], .05, 4, S, sub=1)
for x in (-.85, .85):
    for y in (-.32, .32): cyl('sofa_leg', .025, .12, (x, y, .06), M['brass'], 16, parent=S, r2=.018)

# ================= 観葉植物（鉢＋幹＋葉の塊） =================
P = empty('plant')
lathe('plant_pot', [(0, 0), (.2, 0), (.24, .05), (.27, .45), (.3, .5), (.29, .52), (.26, .5)], M['pot'], parent=P)
cyl('plant_soil', .255, .02, (0, 0, .47), M['soil'], 32, parent=P)
cyl('plant_trunk', .03, 1.1, (0, 0, 1.0), M['bark'], 10, parent=P, r2=.02)
for i in range(14):
    a = random.random() * math.tau; h = .9 + random.random() * .9; rr = .12 + random.random() * .3
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.18 + random.random() * .12, location=(math.cos(a) * rr, math.sin(a) * rr, h))
    o = bpy.context.active_object; o.name = 'plant_leaf'; o.parent = P
    o.scale = (1, 1, .7)
    d = o.modifiers.new('disp', 'DISPLACE'); t = bpy.data.textures.get('leafnoise') or bpy.data.textures.new('leafnoise', 'CLOUDS'); t.noise_scale = .08; d.texture = t; d.strength = .08
    o.data.materials.append(M['leaf'] if i % 2 else M['leaf2'])
    for p in o.data.polygons: p.use_smooth = False

# ================= チェス卓（猫脚風の四角いテーブル）と革のクラブチェア =================
CT = empty('chess_table')
cube('ct_top', (.9, .9, .05), (0, 0, .74), M['walnut'], .015, parent=CT)
cube('ct_inlay', (.62, .62, .004), (0, 0, .767), M['oak'], 0, parent=CT)
cube('ct_apron', (.8, .8, .1), (0, 0, .66), M['walnut'], .01, parent=CT)
for x in (-.36, .36):
    for y in (-.36, .36):
        lathe('ct_leg', [(0, 0), (.035, 0), (.03, .1), (.022, .25), (.04, .32), (.028, .4), (.03, .55), (.04, .6), (.04, .62), (0, .62)], M['walnut'], (x, y, 0), CT, 20)
CH = empty('club_chair')
cube('cc_base', (.78, .74, .3), (0, 0, .28), M['leather'], .05, 4, CH, sub=1)
cube('cc_back', (.78, .2, .62), (0, -.3, .7), M['leather'], .07, 4, CH, sub=1)
for x in (-.36, .36): cube('cc_arm', (.16, .72, .36), (x, 0, .5), M['leather'], .07, 4, CH, sub=1)
cube('cc_cush', (.56, .56, .12), (0, .05, .48), M['leather'], .05, 4, CH, sub=1)
for x in (-.3, .3):
    for y in (-.28, .28): cyl('cc_leg', .02, .14, (x, y, .07), M['walnut'], 12, parent=CH, r2=.015)
# 鋲（ボタン留め）
for i in range(5):
    for j in range(2): sphere('cc_tuft', .012, (-.24 + i * .12, -.2, .62 + j * .16), M['leather'], CH, 8)

# ================= 本棚（本はランダムな色と高さ） =================
BS = empty('bookshelf')
cube('bs_side', (.04, .4, 2.6), (-.98, 0, 1.3), M['walnut'], .006, parent=BS)
cube('bs_side', (.04, .4, 2.6), (.98, 0, 1.3), M['walnut'], .006, parent=BS)
cube('bs_back', (2.0, .02, 2.6), (0, -.19, 1.3), M['walnut'], 0, parent=BS)
cube('bs_crown', (2.12, .46, .08), (0, .02, 2.62), M['walnut'], .015, parent=BS)
cube('bs_plinth', (2.04, .42, .12), (0, 0, .06), M['walnut'], .01, parent=BS)
for k in range(5):
    z = .12 + k * .5
    cube('bs_shelf', (1.92, .38, .03), (0, 0, z), M['walnut'], .004, parent=BS)
    if k == 4: break
    x = -.92
    while x < .9:
        w = .025 + random.random() * .035; h = .3 + random.random() * .12; lean = random.random() < .06
        b = cube('bs_book', (w, .26 + random.random() * .06, h), (x + w / 2, .02, z + .015 + h / 2), random.choice(M['books']), .002, 1, BS)
        if lean: b.rotation_euler = (0, .25, 0)
        x += w + .003
        if random.random() < .05: x += .12

# ================= シャンデリア（真鍮・燭台・クリスタル） =================
C = empty('chandelier')
cyl('ch_rod', .012, .7, (0, 0, .35), M['brass'], 12, parent=C)
lathe('ch_body', [(0, -.25), (.05, -.24), (.09, -.12), (.06, -.02), (.08, .02), (.03, .08), (0, .08)], M['brass'], (0, 0, 0), C, 24)
torus('ch_ring', .5, .018, (0, 0, -.12), M['brass'], C)
for i in range(8):
    a = i * math.tau / 8; x, y = math.cos(a) * .5, math.sin(a) * .5
    lathe('ch_cup', [(0, 0), (.04, 0), (.05, .03), (.03, .05), (0, .05)], M['brass'], (x, y, -.12), C, 16)
    cyl('ch_candle', .016, .12, (x, y, -.05), M['white'], 12, parent=C)
    sphere('ch_bulb', .025, (x, y, .03), M['glow'], C, 12, (1, 1, 1.5))
    for j in range(2):
        sphere('ch_crystal', .018, (x * .9, y * .9, -.2 - j * .05), M['crystal'], C, 8, (1, 1, 1.6))
for i in range(16):
    a = i * math.tau / 16
    sphere('ch_drop', .014, (math.cos(a) * .3, math.sin(a) * .3, -.3 - (i % 2) * .05), M['crystal'], C, 8, (1, 1, 1.8))

# ================= マネキン（ショップのディスプレイ） =================
MN = empty('mannequin')
cyl('mn_base', .22, .03, (0, 0, .015), M['chrome'], 40, parent=MN)
cyl('mn_pole', .015, .8, (0, 0, .43), M['chrome'], 12, parent=MN)
lathe('mn_body', [(0, 0), (.13, 0), (.16, .12), (.14, .3), (.17, .45), (.2, .58), (.12, .66), (.05, .7), (0, .7)], M['mann'], (0, 0, .82), MN, 32)
sphere('mn_head', .1, (0, 0, 1.68), M['mann'], MN, 24, (1, 1, 1.15))
cyl('mn_neck', .04, .1, (0, 0, 1.56), M['mann'], 16, parent=MN)

# ================= 大型ディスプレイ（ランキング表示：screen_face に絵を貼る） =================
SC = empty('display')
cube('disp_bezel', (3.0, .08, 1.8), (0, 0, 0), M['black'], .02, parent=SC)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, .042, 0), rotation=(math.pi / 2, 0, 0))
f = bpy.context.active_object; f.name = 'screen_face'; f.scale = (2.86, 1.66, 1); bpy.ops.object.transform_apply(scale=True); f.parent = SC; f.data.materials.append(M['white'])
cube('disp_trim', (3.06, .06, .04), (0, -.01, -.92), M['brass'], .01, parent=SC)

# ================= パチスロ用の丸椅子 =================
ST = empty('stool')
cyl('st_seat', .18, .07, (0, 0, .64), M['seat'], 40, .02, ST)
torus('st_pipe', .18, .012, (0, 0, .64), M['seat'], ST)
cyl('st_pole', .025, .58, (0, 0, .32), M['chrome'], 16, parent=ST)
torus('st_ring', .14, .008, (0, 0, .25), M['chrome'], ST)
cyl('st_base', .2, .03, (0, 0, .015), M['chrome'], 40, .01, ST)

# ================= フロアランプ（チェスクラブ用） =================
FL = empty('floor_lamp')
cyl('fl_base', .16, .03, (0, 0, .015), M['brass'], 32, .008, FL)
cyl('fl_pole', .012, 1.5, (0, 0, .78), M['brass'], 12, parent=FL)
lathe('fl_shade', [(.08, 1.45), (.22, 1.45), (.14, 1.72), (.06, 1.72)], M['cushion'], (0, 0, 0), FL, 32)

# 配置を散らしておく（JSでは名前で取り出すだけ）
for i, o in enumerate([E, D, S, P, CT, CH, BS, C, MN, SC, ST, FL]):
    o.location = ((i % 6) * 4 - 10, (i // 6) * 4, 0)
    if o is C: o.location.z = 2.5
    if o is SC: o.location.z = 1.5

if len(sys.argv) > 2 and sys.argv[-2] == '--preview':
    pass
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)
print('exported', out)
