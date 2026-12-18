"""競馬の馬と騎手・高精細版（Blender）→ keiba3.glb の kb_horse
近くで見る用。遠くは keiba1.glb の kb_horse_lo（軽い版）を使う。節（ノード）の名前と材質の名前は軽い版と同じ。
作り方：
  ・体は「断面（少し角ばった楕円）」をつないで作り、細分化してから筋肉の盛り上がり・くぼみを法線の向きに押し出す
  ・たてがみ・前髪・尻尾は毛束を 1 本ずつ（先を細く）
  ・ひづめは蹄冠・蹄壁・蹄鉄まで、脚は腱・ひざ・飛節・球節・付蝉（チェスナット）まで
  ・馬具は頭絡・シャドーロール・ハミ・胸がい・鞍・あぶみ・腹帯・ゼッケンの縁取り
  ・騎手はヘルメットと帽子カバー・ゴーグル・えり・そで口・手袋の指・ズボン・ブーツの折り返し・ムチ
座標は Blender（x 右・y 前・z 上、m）。正面は +Y"""
import sys, math
exec(open('/home/claude/props_lib.py').read())
import bmesh
from mathutils import Vector, Euler
outdir = sys.argv[1]
PREVIEW = '--preview' in sys.argv
ROOT = 'kb_horse'

def pmat(name, col, rough, metal=0., coat=0., sheen=0.):
    m = mat(name, col, rough, metal, coat); b = m.node_tree.nodes['Principled BSDF']
    if sheen: b.inputs['Sheen Weight'].default_value = sheen
    return m
COAT = pmat('kb_coat', srgb('6b3a1e'), .38, 0, .35)
PTS = pmat('kb_points', srgb('1a1210'), .45, 0, .25)
HAIR = pmat('kb_hair', srgb('1a1210'), .6, 0, .1, .4)
HOOF = pmat('kb_hoof', srgb('2a2420'), .35, 0, .5)
EYE = pmat('kb_eye', srgb('050404'), .03, 0, 1)
MUZ = pmat('kb_muzzle', srgb('2a2220'), .55)
LEA = pmat('kb_leather', srgb('2a1a12'), .4, 0, .5)
STEEL = pmat('kb_steel', srgb('d8dade'), .18, 1)
CLOTH = pmat('kb_numcloth', srgb('ffffff'), .8)
TRIM = pmat('kb_trim', srgb('14204a'), .7)
PAD = pmat('kb_pad', srgb('f2f2f2'), .85, 0, 0, .8)
SILK = pmat('kb_silk', srgb('d01818'), .3, 0, .4, .6)
SILK2 = pmat('kb_silk2', srgb('ffffff'), .3, 0, .4, .6)
CAP = pmat('kb_cap', srgb('ffffff'), .28, 0, .7)
PANT = pmat('kb_pants', srgb('f4f2ee'), .65)
BOOT = pmat('kb_boot', srgb('0c0c0e'), .25, 0, .8)
BTOP = pmat('kb_boottop', srgb('7a4a22'), .4, 0, .5)
SKIN = pmat('kb_skin', srgb('e0b090'), .5)
GOG = pmat('kb_goggle', srgb('101418'), .03, .7, 1)
RUBB = pmat('kb_rubber', srgb('151517'), .7)
GLV = pmat('kb_glove', srgb('f4f2ee'), .55)
WHIP = pmat('kb_whip', srgb('202022'), .35)
EARIN = pmat('kb_earin', srgb('241812'), .7)

# ---------------- 形を作る道具 ----------------
def _cr(a, b, c, d, t):
    t2, t3 = t * t, t * t * t
    return .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
def loft(name, secs, m, ring=20, side=(1, 0, 0), sub=1, dens=3, cap=True):
    """断面をつなぐ。secs: (中心, 横の半径 w, 縦の半径 h[, {n:角ばり, bw:下の幅, tw:上の幅, dy:断面の上下のずれ}])"""
    P = []
    for s in secs:
        o = s[3] if len(s) > 3 else {}
        P.append((Vector(s[0]), s[1], s[2], o.get('n', 2.), o.get('bw', 1.), o.get('tw', 1.)))
    S = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(dens):
            t = k / dens
            S.append((Vector([_cr(a[0][j], b[0][j], c[0][j], d[0][j], t) for j in range(3)]),) + tuple(max(.002, _cr(a[q], b[q], c[q], d[q], t)) for q in range(1, 6)))
    S.append(P[-1])
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    sv = Vector(side)
    for i, (c, w, h, n, bw, tw) in enumerate(S):
        t = (S[min(len(S) - 1, i + 1)][0] - S[max(0, i - 1)][0]).normalized()
        sd = (sv - t * sv.dot(t)).normalized(); up = sd.cross(t); R = []
        for k in range(ring):
            a = 2 * math.pi * k / ring; ca, sa = math.cos(a), math.sin(a)
            ex = math.copysign(abs(ca) ** (2 / n), ca); ey = math.copysign(abs(sa) ** (2 / n), sa)
            wf = 1 + ((bw - 1) * -sa if sa < 0 else (tw - 1) * sa)
            R.append(bm.verts.new(c + sd * w * wf * ex + up * h * ey))
        rings.append(R)
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(ring): bm.faces.new((r0[k], r0[(k + 1) % ring], r1[(k + 1) % ring], r1[k]))
    if cap:
        for rr, c, sg, wh in ((rings[0], S[0][0], -1, S[0]), (rings[-1], S[-1][0], 1, S[-1])):
            t = (S[-1][0] - S[-2][0]).normalized() if sg > 0 else (S[0][0] - S[1][0]).normalized()
            pole = bm.verts.new(c + t * min(wh[1], wh[2]) * .35)
            for k in range(ring): bm.faces.new((rr[k], rr[(k + 1) % ring], pole) if sg > 0 else (rr[(k + 1) % ring], rr[k], pole))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    if sub:
        sm = o.modifiers.new('sub', 'SUBSURF'); sm.levels = sm.render_levels = sub
    return o
def applymods(o):
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    o.select_set(False); return o
def bumps(o, B):
    """筋肉：中心 c・半径 r（x,y,z）・高さ a（マイナスはくぼみ）を法線の向きに足す"""
    applymods(o); bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update()
    mw = o.matrix_world
    for v in bm.verts:
        p = mw @ v.co; d = 0.
        for c, r, a in B:
            q = ((p.x - c[0]) / r[0]) ** 2 + ((p.y - c[1]) / r[1]) ** 2 + ((p.z - c[2]) / r[2]) ** 2
            if q < 9: d += a * math.exp(-q)
        v.co += v.normal * d
    bm.to_mesh(o.data); bm.free(); o.data.update(); return o
def sym(L):
    """左右対称に（x を ±）"""
    out = []
    for c, r, a in L:
        if abs(c[0]) < 1e-6: out.append((c, r, a))
        else: out += [((c[0], c[1], c[2]), r, a), ((-c[0], c[1], c[2]), r, a)]
    return out
def node(name, loc, parent):
    # loc は世界座標。親（空の節・回転なし）の位置を引いて、親から見た位置にする（関節の回転の中心が正しい位置に来るように）
    bpy.context.view_layer.update()
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); e.parent = parent
    e.location = Vector(loc) - (parent.matrix_world.translation if parent else Vector((0, 0, 0)))
    return e
def attach(o, parent):
    bpy.context.view_layer.update()
    mw = o.matrix_world.copy(); o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted(); o.matrix_world = mw
    return o
def strand(name, pts, r, m, taper=None, res=2, ures=4, flat=1.):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True; cu.resolution_u = ures
    sp = cu.splines.new('NURBS' if len(pts) > 2 else 'POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    if len(pts) > 2: sp.use_endpoint_u = True; sp.order_u = min(4, len(pts))
    if taper:
        for i, w in enumerate(taper): sp.points[i].radius = w
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o.select_set(False)
    for p in o.data.polygons: p.use_smooth = True
    if flat != 1.: o.scale = (flat, 1, 1)
    return o
def ball(name, r, loc, m, sc=(1, 1, 1), segs=16, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=segs, ring_count=max(6, segs // 2), rotation=rot)
    o = bpy.context.active_object; o.name = name; o.scale = sc; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def ringT(name, R, r, loc, m, rot=(0, 0, 0), seg=(20, 6)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=seg[0], minor_segments=seg[1])
    o = bpy.context.active_object; o.name = name; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def box(name, size, loc, m, bev=.004, rot=(0, 0, 0)):
    o = cube(name, size, (0, 0, 0), m, bev, 2); o.rotation_euler = rot; o.location = loc; return o
def rod(name, a, b, r, m, verts=10):
    A, B = Vector(a), Vector(b); d = B - A
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, vertices=verts, location=(A + B) / 2)
    o = bpy.context.active_object; o.name = name; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o
def buckle(name, loc, rot=(0, 0, 0), s=1.):
    o = ringT(name, .014 * s, .0028 * s, loc, STEEL, rot, (4, 4)); o.scale = (1.25, 1, 1); return o

H = empty(ROOT)
# ======================== 胴 ========================
def bsec(y, top, bot, w, n=2.35, bw=.82, tw=.92): return ((0, y, (top + bot) / 2), w, (top - bot) / 2, {'n': n, 'bw': bw, 'tw': tw})
body = loft('kb_body', [bsec(-1.0, 1.37, 1.23, .07, 2.), bsec(-.95, 1.48, 1.12, .15), bsec(-.86, 1.555, 1.05, .22), bsec(-.74, 1.595, 1.02, .255), bsec(-.58, 1.615, 1.01, .27),
    bsec(-.42, 1.585, 1.0, .275), bsec(-.24, 1.545, .975, .28), bsec(-.06, 1.525, .945, .288), bsec(.12, 1.535, .925, .29), bsec(.3, 1.585, .925, .282),
    bsec(.44, 1.65, .955, .262), bsec(.56, 1.655, 1.0, .245), bsec(.68, 1.6, 1.05, .225), bsec(.78, 1.52, 1.11, .19, 2.2, .7), bsec(.85, 1.43, 1.17, .14, 2.1, .7), bsec(.9, 1.33, 1.24, .06, 2.)], COAT, 28, sub=1, dens=3)
bumps(body, sym([
    ((.25, .56, 1.38), (.07, .2, .2), .026),    # 肩（肩甲骨の上の筋肉）
    ((.22, .5, 1.08), (.07, .13, .12), .03),     # 上腕三頭筋（ひじの後ろ）
    ((.12, .79, 1.16), (.08, .07, .13), .022),   # 胸の前
    ((.28, .32, 1.32), (.04, .12, .2), -.008),   # 肩の後ろのくぼみ
    ((.2, -.62, 1.5), (.12, .24, .13), .022),    # 尻の上（中殿筋）
    ((.23, -.84, 1.22), (.07, .12, .2), .028),   # もも裏（半腱様筋）
    ((.25, -.47, 1.03), (.06, .08, .08), .03),   # ひざ（後膝）
    ((.27, -.3, 1.17), (.05, .1, .1), -.016),    # けん部（わき腹のくぼみ）
    ((.27, .05, 1.2), (.03, .25, .14), .006),    # あばら
    ((0, .44, 1.66), (.05, .18, .05), .016),     # き甲
    ((0, -.68, 1.6), (.05, .2, .05), .01),       # 腰
    ((.14, -.98, 1.33), (.05, .05, .14), -.01),  # 尻の割れ目
]))
attach(body, H)

# ======================== 首と頭 ========================
NECK = node('kb_neck', (0, .62, 1.45), H)
neck = loft('kb_neckm', [((0, .48, 1.4), .21, .25, {'n': 2.2}), ((0, .66, 1.53), .18, .26, {'n': 2.3, 'tw': .8}), ((0, .82, 1.7), .15, .225, {'n': 2.3, 'tw': .75}), ((0, .95, 1.85), .125, .185, {'n': 2.3, 'tw': .7}),
    ((0, 1.05, 1.97), .108, .15, {'tw': .75}), ((0, 1.13, 2.06), .1, .13)], COAT, 22, sub=1, dens=3)
bumps(neck, sym([((0, .82, 1.88), (.04, .25, .06), .022), ((.1, .78, 1.6), (.03, .25, .05), -.008), ((.12, .7, 1.55), (.05, .18, .1), .012)]))
attach(neck, NECK)
head = loft('kb_head', [((0, 1.1, 2.1), .085, .09), ((0, 1.18, 2.08), .1, .135, {'n': 2.4, 'tw': .85}), ((0, 1.27, 1.98), .094, .135, {'n': 2.4, 'bw': .65, 'tw': .85}), ((0, 1.36, 1.87), .077, .11, {'n': 2.4, 'bw': .72}),
    ((0, 1.44, 1.77), .072, .09, {'n': 2.3}), ((0, 1.5, 1.69), .068, .08), ((0, 1.55, 1.64), .066, .072), ((0, 1.585, 1.6), .05, .05)], COAT, 22, sub=1, dens=3)
bumps(head, sym([((.085, 1.2, 1.93), (.035, .1, .08), .03), ((.08, 1.25, 2.055), (.03, .05, .022), .016), ((.07, 1.33, 1.93), (.02, .12, .02), .01), ((.05, 1.555, 1.665), (.025, .03, .025), .012), ((0, 1.38, 1.9), (.03, .12, .03), .006), ((.07, 1.4, 1.83), (.02, .08, .03), -.006)]))
attach(head, NECK)
for s in (-1, 1):
    ear = loft('kb_ear', [((s * .055, 1.13, 2.15), .032, .022), ((s * .06, 1.145, 2.22), .03, .02), ((s * .066, 1.16, 2.285), .014, .01)], COAT, 12, side=(0, 1, 0), sub=0, dens=3); attach(ear, NECK)
    attach(ball('kb_earin', .019, (s * .058, 1.162, 2.215), EARIN, (.55, .3, 1.7)), NECK)
    attach(ball('kb_eye', .027, (s * .088, 1.25, 2.02), EYE, (.8, 1.2, .95), 16), NECK)
    attach(ringT('kb_lid', .028, .007, (s * .094, 1.25, 2.02), COAT, (0, math.radians(90 * s), 0), (16, 5)), NECK)
    attach(ball('kb_nostril', .016, (s * .042, 1.582, 1.632), MUZ, (.7, .5, 1.1), 10), NECK)
muz = loft('kb_muz', [((0, 1.49, 1.68), .062, .068), ((0, 1.55, 1.635), .066, .066), ((0, 1.59, 1.6), .048, .045)], MUZ, 16, sub=1, dens=2); attach(muz, NECK)
lip = loft('kb_lip', [((0, 1.47, 1.58), .045, .025), ((0, 1.54, 1.575), .05, .028), ((0, 1.58, 1.58), .03, .02)], MUZ, 12, sub=1, dens=2); attach(lip, NECK)
# たてがみ：首の上から右側へ落ちる毛束、前髪
NT = [(.48, 1.655, .21), (.66, 1.8, .18), (.82, 1.945, .15), (.95, 2.05, .125), (1.05, 2.13, .108), (1.13, 2.2, .1)]
def ntop(y):
    for a, b in zip(NT, NT[1:]):
        if a[0] <= y <= b[0]:
            t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t
    return NT[-1][1], NT[-1][2]
for i in range(30):
    t = i / 29; y = .5 + t * .6; zt, w = ntop(y); zt += .012
    L = .13 + .05 * math.sin(i * 2.3) - t * .03
    pts = [(-.01, y, zt + .01), (w * .55, y - .025, zt - L * .25), (w * .95, y - .05, zt - L * .6), (w * 1.05 + .01, y - .07, zt - L)]
    attach(strand('kb_mane', pts, .02, HAIR, [1.3, 1.1, .7, .15], 1, 3), NECK)
for k in range(5):
    dx = (k - 2) * .015
    attach(strand('kb_forelock', [(dx, 1.15, 2.2), (dx * 1.3, 1.22, 2.14), (dx * 1.6, 1.28, 2.05), (dx * 1.8, 1.3, 1.98)], .012, HAIR, [1, .9, .6, .15], 1, 3), NECK)
# 頭絡・シャドーロール・ハミ
def bridle(pts, r=.009): return attach(strand('kb_bridle', pts, r, LEA, None, 1, 4, 1.), NECK)
for s in (-1, 1):
    bridle([(0, 1.12, 2.21), (s * .09, 1.15, 2.1), (s * .102, 1.2, 1.98), (s * .098, 1.32, 1.84), (s * .078, 1.46, 1.68)])   # ほおの革
    bridle([(s * .1, 1.16, 2.07), (s * .1, 1.12, 1.95), (s * .06, 1.13, 1.86), (0, 1.15, 1.84)])                             # のど革
    attach(buckle('kb_buckle', (s * .1, 1.28, 1.89), (0, math.radians(90), math.radians(-40))), NECK)
    attach(ringT('kb_bit', .03, .0055, (s * .074, 1.5, 1.61), STEEL, (0, math.pi / 2, 0)), NECK)
bridle([(.1, 1.16, 2.12), (.05, 1.215, 2.135), (-.05, 1.215, 2.135), (-.1, 1.16, 2.12)], .011)        # 額革
attach(strand('kb_shadowroll', [(.075, 1.4, 1.74), (.045, 1.455, 1.79), (0, 1.47, 1.805), (-.045, 1.455, 1.79), (-.075, 1.4, 1.74)], .03, PAD, None, 3, 5), NECK)   # 白いシャドーロール
attach(rod('kb_bitbar', (.074, 1.5, 1.61), (-.074, 1.5, 1.61), .006, STEEL), NECK)

# ======================== 脚 ========================
LEGS = {}
def leg(tag, x, y, front):
    s = 1 if x > 0 else -1
    if front:
        top, knee, fet = (x, y, 1.22), (x, y + .02, .56), (x, y + .03, .2)
        up = [((x, y - .03, 1.26), .09, .14, {'n': 2.2}), ((x, y - .015, 1.05), .088, .118, {'n': 2.3}), ((x, y, .86), .072, .088), ((x, y + .01, .7), .055, .066), ((x, y + .02, .6), .053, .06), ((x, y + .02, .52), .046, .05)]
        lo = [((x, y + .02, .62), .052, .06, {'n': 2.6}), ((x, y + .025, .54), .047, .055, {'n': 2.8}), ((x, y + .022, .46), .036, .046), ((x, y + .02, .36), .033, .043, {'bw': 1.}), ((x, y + .022, .27), .036, .047), ((x, y + .028, .21), .046, .056), ((x, y + .036, .16), .04, .046)]
        upB = [((x, y + .055, .98), (.05, .03, .12), .014), ((x + s * .02, y - .05, .94), (.03, .03, .1), .008)]
        loB = [((x, y - .02, .4), (.02, .015, .14), .012), ((x, y + .06, .56), (.035, .02, .04), .01), ((x, y - .025, .21), (.03, .02, .03), .01)]
        chest = (x - s * .055, y + .0, .78)
    else:
        top, knee, fet = (x, y, 1.28), (x, y - .14, .6), (x, y - .1, .2)
        up = [((x, y + .02, 1.32), .095, .16, {'n': 2.2}), ((x, y + .04, 1.12), .092, .165, {'n': 2.3}), ((x, y - .02, .93), .072, .13), ((x, y - .09, .76), .05, .09), ((x, y - .14, .64), .045, .078), ((x, y - .15, .56), .042, .062)]
        lo = [((x, y - .14, .66), .047, .075, {'n': 2.6}), ((x, y - .135, .56), .042, .06), ((x, y - .125, .46), .035, .046), ((x, y - .113, .36), .033, .043), ((x, y - .105, .27), .036, .047), ((x, y - .1, .21), .046, .056), ((x, y - .094, .16), .04, .046)]
        upB = [((x, y - .06, .86), (.04, .04, .1), .016), ((x, y - .21, .64), (.025, .03, .04), .02)]
        loB = [((x, y - .17, .42), (.02, .015, .14), .012), ((x, y - .21, .65), (.02, .03, .04), .014), ((x, y - .145, .21), (.03, .02, .03), .01)]
        chest = (x - s * .045, y - .14, .52)
    P = node('kb_leg_' + tag, top, H)
    u = loft('kb_up_' + tag, up, COAT, 16, sub=1, dens=2); bumps(u, upB); attach(u, P)
    attach(ball('kb_chestnut', .018, chest, HOOF, (.35, 1, 1.4), 10), P)
    K = node('kb_knee_' + tag, knee, P)
    lw = loft('kb_lo_' + tag, lo, PTS, 14, sub=1, dens=2); bumps(lw, loB); attach(lw, K)
    F = node('kb_fet_' + tag, fet, K)
    fy = fet[1]
    attach(ball('kb_ergot', .016, (fet[0], fy - .045, .19), HOOF, (1, 1, .7), 8), F)
    pst = loft('kb_pastern_' + tag, [((fet[0], fy, .2), .043, .047), ((fet[0], fy + .02, .16), .037, .041), ((fet[0], fy + .045, .12), .038, .042), ((fet[0], fy + .07, .075), .046, .05)], PTS, 14, sub=1, dens=2); attach(pst, F)
    hc = (fet[0], fy + .09, 0)
    c_ = ringT('kb_coronet', .046, .007, (hc[0], hc[1], .084), PTS, (0, 0, 0), (20, 6)); c_.scale = (1, 1.12, 1); attach(c_, F)
    hf = lathe('kb_hoof_' + tag, [(0, .004), (.058, .004), (.062, .012), (.061, .03), (.055, .06), (.048, .086), (0, .09)], HOOF, hc, None, 24); hf.scale = (1, 1.15, 1); attach(hf, F)
    shoe = strand('kb_shoe', [(hc[0] - .045, hc[1] - .055, .006), (hc[0] - .058, hc[1] + .01, .006), (hc[0] - .03, hc[1] + .06, .006), (hc[0], hc[1] + .068, .006), (hc[0] + .03, hc[1] + .06, .006), (hc[0] + .058, hc[1] + .01, .006), (hc[0] + .045, hc[1] - .055, .006)], .006, STEEL, None, 1, 3)
    attach(shoe, F)
    LEGS[tag] = P
leg('fl', .135, .55, True); leg('fr', -.135, .55, True); leg('hl', .135, -.64, False); leg('hr', -.135, -.64, False)

# ======================== 尻尾（毛束） ========================
TAIL = node('kb_tail', (0, -.9, 1.5), H)
attach(loft('kb_dock', [((0, -.92, 1.5), .055, .06), ((0, -.99, 1.45), .045, .05), ((0, -1.03, 1.36), .035, .04), ((0, -1.04, 1.28), .02, .025)], COAT, 12, side=(1, 0, 0), sub=1, dens=2), TAIL)
import random
random.seed(5)
for k in range(16):
    dx = (random.random() - .5) * .07; dy = (random.random() - .5) * .03; L = .55 + random.random() * .25; w = .9 + random.random() * .4
    pts = [(dx * .3, -.95 + dy * .2, 1.48), (dx * .7, -1.03 + dy * .5, 1.38), (dx * 1.2, -1.08 + dy, 1.38 - L * .35), (dx * 1.6 + (random.random() - .5) * .03, -1.06 + dy, 1.38 - L * .7), (dx * 1.9, -1.02 + dy * 1.4, 1.38 - L)]
    attach(strand('kb_tailh', pts, .028 * w, HAIR, [1.0, 1.1, 1.0, .7, .15], 1, 3), TAIL)

# ======================== 馬具 ========================
TACK = empty('kb_tackg'); TACK.parent = H
def clothside(s):
    me = bpy.data.meshes.new('kb_numcloth'); bm = bmesh.new(); uv = bm.loops.layers.uv.new()
    nx, nz = 10, 6; V = {}
    for i in range(nx + 1):
        for j in range(nz + 1):
            u, v = i / nx, j / nz
            y = .42 - u * .6; z = 1.07 + v * .45
            bulge = .262 + .036 * math.sin(math.pi * v) * (1 - abs(u - .5) * .8)
            V[i, j] = bm.verts.new((s * (bulge + .012), y, z))
    UV = {}
    for (i, j), vv in V.items(): UV[vv] = ((1 - i / nx) if s > 0 else i / nx, j / nz)
    for i in range(nx):
        for j in range(nz):
            f = bm.faces.new([V[i, j], V[i + 1, j], V[i + 1, j + 1], V[i, j + 1]] if s < 0 else [V[i, j], V[i, j + 1], V[i + 1, j + 1], V[i + 1, j]])
            for l in f.loops: l[uv].uv = UV[l.vert]
    edge = [V[i, 0].co.copy() for i in range(nx + 1)] + [V[nx, j].co.copy() for j in range(1, nz + 1)] + [V[i, nz].co.copy() for i in range(nx - 1, -1, -1)] + [V[0, j].co.copy() for j in range(nz - 1, 0, -1)]
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('kb_numcloth', me); bpy.context.collection.objects.link(o); me.materials.append(CLOTH)
    so = o.modifiers.new('sol', 'SOLIDIFY'); so.thickness = .007
    for p in me.polygons: p.use_smooth = True
    # 縁取り（パイピング）
    edge = [Vector((p.x + s * .006, p.y, p.z)) for p in edge] + [Vector((edge[0].x + s * .006, edge[0].y, edge[0].z))]
    cu = bpy.data.curves.new('kb_trim', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .007; cu.bevel_resolution = 1
    sp = cu.splines.new('POLY'); sp.points.add(len(edge) - 1)
    for k, p in enumerate(edge): sp.points[k].co = (p.x, p.y, p.z, 1)
    t = bpy.data.objects.new('kb_trim', cu); bpy.context.collection.objects.link(t); cu.materials.append(TRIM)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = t; t.select_set(True); bpy.ops.object.convert(target='MESH'); t.select_set(False)
    return o, t
for s in (-1, 1):
    a, b = clothside(s); attach(a, TACK); attach(b, TACK)
pad = loft('kb_pad', [((0, -.13, 1.565), .2, .022), ((0, -.02, 1.585), .28, .028), ((0, .18, 1.6), .292, .028), ((0, .34, 1.64), .23, .025), ((0, .44, 1.67), .11, .02)], PAD, 18, sub=1, dens=2); attach(pad, TACK)
sad = loft('kb_saddle', [((0, -.03, 1.61), .13, .03), ((0, .04, 1.615), .17, .03), ((0, .16, 1.625), .19, .03), ((0, .28, 1.65), .16, .032), ((0, .35, 1.69), .08, .035), ((0, .37, 1.71), .03, .02)], LEA, 16, sub=1, dens=2); attach(sad, TACK)
attach(loft('kb_cantle', [((0, -.05, 1.62), .1, .02), ((0, -.04, 1.645), .09, .018), ((0, -.03, 1.655), .05, .01)], LEA, 12, side=(1, 0, 0), sub=1, dens=2), TACK)
for s in (-1, 1):
    flap = loft('kb_flap', [((s * .2, .08, 1.6), .015, .1), ((s * .26, .12, 1.48), .012, .14), ((s * .275, .16, 1.38), .01, .1)], LEA, 8, side=(0, 0, 1), sub=1, dens=2); attach(flap, TACK)
    attach(strand('kb_leather_s', [(s * .19, .2, 1.635), (s * .27, .26, 1.47), (s * .315, .3, 1.35), (s * .325, .31, 1.32)], .011, LEA, None, 1, 3, 1.), TACK)
    attach(buckle('kb_buckle', (s * .3, .29, 1.39), (0, math.radians(90), 0)), TACK)
    # あぶみ：U の形と踏み板
    sx, sy, sz = s * .325, .31, 1.3
    attach(strand('kb_stirrup', [(sx, sy - .05, sz - .06), (sx, sy - .045, sz), (sx, sy, sz + .025), (sx, sy + .045, sz), (sx, sy + .05, sz - .06)], .006, STEEL, None, 1, 4), TACK)
    attach(box('kb_tread', (.05, .11, .01), (sx, sy, sz - .062), STEEL, .002), TACK)
    # 腹帯の金具
    attach(buckle('kb_buckle', (s * .29, .3, 1.5), (0, math.radians(90), 0), 1.3), TACK)
attach(strand('kb_girth', [(.285, .27, 1.52), (.31, .29, 1.22), (.25, .31, 1.0), (.12, .32, .92), (0, .325, .9), (-.12, .32, .92), (-.25, .31, 1.0), (-.31, .29, 1.22), (-.285, .27, 1.52)], .03, PAD, None, 1, 4, 1.), TACK)
attach(strand('kb_overgirth', [(.25, .2, 1.63), (.3, .22, 1.3), (.24, .24, 1.0), (0, .25, .92), (-.24, .24, 1.0), (-.3, .22, 1.3), (-.25, .2, 1.63)], .012, TRIM, None, 1, 4), TACK)
# 胸がい（白いゴム）
attach(strand('kb_breast', [(.28, .3, 1.42), (.27, .55, 1.35), (.18, .76, 1.28), (0, .84, 1.24), (-.18, .76, 1.28), (-.27, .55, 1.35), (-.28, .3, 1.42)], .022, PAD, None, 1, 4), TACK)

# ======================== 騎手 ========================
J = node('kb_jockey', (0, .2, 1.75), H)
torso = loft('kb_torso', [((0, .06, 1.87), .11, .075), ((0, .1, 1.9), .16, .11, {'n': 2.3}), ((0, .2, 1.95), .17, .12, {'n': 2.3}), ((0, .33, 2.0), .185, .125, {'n': 2.4}), ((0, .45, 2.04), .2, .118, {'n': 2.5}), ((0, .53, 2.065), .17, .1), ((0, .58, 2.075), .09, .06)], SILK, 22, sub=1, dens=2)
bumps(torso, sym([((.1, .48, 2.12), (.06, .06, .05), .012), ((0, .3, 2.1), (.03, .2, .03), -.006)]))
attach(torso, J)
attach(ringT('kb_collar', .055, .014, (0, .585, 2.08), SILK2, (math.radians(-50), 0, 0), (18, 6)), J)
attach(loft('kb_pat_sash', [((.18, .5, 2.06), .035, .02), ((.07, .4, 2.12), .04, .02), ((-.07, .24, 2.06), .04, .02), ((-.17, .12, 1.95), .035, .02)], SILK2, 10, side=(0, 0, 1), sub=1, dens=2), J)
attach(loft('kb_pat_band', [((0, .26, 1.975), .19, .136, {'n': 2.3}), ((0, .31, 1.995), .194, .137, {'n': 2.35}), ((0, .36, 2.015), .2, .137, {'n': 2.4})], SILK2, 22, sub=0, dens=2, cap=False), J)
attach(loft('kb_pat_yoke', [((0, .43, 2.042), .214, .132, {'n': 2.5}), ((0, .5, 2.062), .2, .118), ((0, .555, 2.072), .16, .098), ((0, .585, 2.079), .096, .068)], SILK2, 22, sub=1, dens=2), J)
for s in (-1, 1):
    arm = loft('kb_arm', [((s * .17, .5, 2.08), .055, .055), ((s * .195, .52, 1.98), .05, .05), ((s * .2, .55, 1.89), .046, .046), ((s * .18, .62, 1.83), .04, .04), ((s * .13, .72, 1.79), .036, .036), ((s * .1, .77, 1.775), .033, .033)], SILK2, 14, side=(0, 1, 0), sub=1, dens=2)
    attach(arm, J)
    attach(ringT('kb_cuff', .034, .008, (s * .1, .775, 1.775), PANT, (math.radians(90), 0, math.radians(-s * 20)), (14, 5)), J)
    # 手袋：手のひら・指 4 本（手綱をにぎる）・親指
    attach(ball('kb_hand', .034, (s * .085, .81, 1.765), GLV, (.8, 1.1, .9), 12), J)
    for k in range(4):
        attach(strand('kb_finger', [(s * (.1 - k * .012), .825, 1.79), (s * (.1 - k * .012), .85, 1.77), (s * (.1 - k * .012), .84, 1.745)], .009, GLV, None, 1, 3), J)
    attach(strand('kb_thumb', [(s * .07, .8, 1.785), (s * .06, .83, 1.79)], .009, GLV, None, 1, 2), J)
    # ズボン：もも・ひざ、ブーツ（黒）と折り返し（茶色）
    attach(loft('kb_thigh', [((s * .1, .08, 1.87), .075, .075), ((s * .18, .18, 1.85), .078, .074), ((s * .245, .29, 1.8), .066, .064), ((s * .275, .34, 1.765), .058, .058)], PANT, 14, side=(0, 0, 1), sub=1, dens=2), J)
    attach(loft('kb_shin', [((s * .282, .34, 1.74), .052, .054), ((s * .3, .32, 1.58), .046, .05), ((s * .315, .3, 1.44), .042, .046), ((s * .32, .29, 1.36), .04, .045)], BOOT, 14, sub=1, dens=2), J)
    attach(ringT('kb_boottop', .056, .012, (s * .283, .34, 1.735), BTOP, (0, 0, 0), (16, 5)), J)
    attach(loft('kb_foot', [((s * .32, .26, 1.32), .04, .035), ((s * .322, .31, 1.305), .042, .033), ((s * .322, .37, 1.3), .036, .028), ((s * .322, .4, 1.3), .02, .02)], BOOT, 12, side=(1, 0, 0), sub=1, dens=2), J)
    # ヘルメットの耳とあご紐
    attach(ball('kb_ear_j', .02, (s * .09, .64, 2.17), SKIN, (.5, 1, 1.2), 10), J)
    attach(strand('kb_chinstrap', [(s * .085, .64, 2.2), (s * .07, .67, 2.12), (0, .7, 2.1)], .006, RUBB, None, 1, 3), J)
attach(rod('kb_jneck', (0, .55, 2.07), (0, .62, 2.14), .045, SKIN, 12), J)
head = loft('kb_jhead', [((0, .6, 2.12), .06, .06), ((0, .63, 2.17), .085, .09), ((0, .66, 2.22), .09, .095), ((0, .68, 2.27), .07, .07)], SKIN, 16, side=(1, 0, 0), sub=1, dens=2)
bumps(head, [((0, .725, 2.18), (.02, .03, .03), .02), ((0, .71, 2.13), (.03, .02, .02), .01)])
attach(head, J)
cap = loft('kb_capm', [((0, .58, 2.2), .1, .02), ((0, .6, 2.24), .108, .06), ((0, .64, 2.28), .1, .075), ((0, .68, 2.31), .06, .04)], CAP, 18, side=(1, 0, 0), sub=1, dens=2)
attach(cap, J)
attach(loft('kb_visor', [((0, .7, 2.255), .07, .006), ((0, .75, 2.25), .085, .006), ((0, .78, 2.245), .07, .005)], CAP, 12, side=(1, 0, 0), sub=0, dens=2), J)
attach(ball('kb_pompom', .025, (0, .64, 2.335), CAP, (1, 1, .7), 12), J)
for s in (-1, 1):
    attach(ball('kb_lens', .027, (s * .035, .73, 2.215), GOG, (1, .4, .8), 14), J)
    attach(ringT('kb_lensrim', .027, .005, (s * .035, .727, 2.215), RUBB, (math.radians(90), 0, 0), (14, 4)), J)
attach(strand('kb_gogstrap', [(.06, .72, 2.22), (.1, .65, 2.23), (.08, .56, 2.24), (0, .55, 2.245), (-.08, .56, 2.24), (-.1, .65, 2.23), (-.06, .72, 2.22)], .008, RUBB, None, 1, 4), J)
# 手綱（手からハミへ。たるみをつけて）とムチ
for s in (-1, 1): attach(strand('kb_rein', [(s * .085, .83, 1.77), (s * .08, 1.0, 1.7), (s * .074, 1.22, 1.66), (s * .074, 1.5, 1.61)], .007, LEA, None, 1, 4), J)
wp = [(-.11, .74, 1.78), (-.14, .58, 1.98), (-.16, .42, 2.18)]
attach(rod('kb_whip', wp[0], wp[2], .0055, WHIP, 8), J)
attach(rod('kb_whipgrip', wp[0], (wp[0][0] - .008, wp[0][1] - .06, wp[0][2] + .07), .009, RUBB, 8), J)
attach(box('kb_whipflap', (.004, .05, .03), wp[2], WHIP, .002, (math.radians(-50), 0, 0)), J)

bpy.context.view_layer.update()
for o in bpy.data.objects:
    if o.type == 'MESH':
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; cy_ = sum(v.y for v in bb) / 8
        if cy_ > 1.62 or cy_ < -1.15: print('FAR', o.name, round(cy_, 2), round(sum(v.z for v in bb) / 8, 2))
# ================ 節ごとに材質でまとめる・書き出し ================
KEEP = {'kb_pat_sash', 'kb_pat_band', 'kb_pat_yoke'}
def bake(parent):
    for o in [o for o in parent.children if o.type == 'MESH']: applymods(o)
    kids = [o for o in parent.children if o.type == 'MESH' and o.name not in KEEP]
    bym = {}
    for o in kids: bym.setdefault(o.data.materials[0].name, []).append(o)
    for name, objs in bym.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
        objs[0].name = parent.name + '_' + name.replace('kb_', '')
    for c in parent.children:
        if c.type == 'EMPTY': bake(c)
bake(H)
bpy.ops.object.select_all(action='DESELECT')
faces = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
print('faces', faces, 'tris~', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
print(sorted([(len(o.data.polygons), o.name) for o in bpy.data.objects if o.type == 'MESH'])[-10:])
bpy.ops.export_scene.gltf(filepath=outdir + '/keiba3.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)

if PREVIEW:
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.78, .84, .92, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
    cube('ground', (12, 12, .02), (0, 0, -.01), mat('gnd', srgb('5a8a3a'), .9), 0)
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4; so = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(30))
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.render.resolution_x = 900; sc.render.resolution_y = 640
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
    def shot(fn, loc, tgt, lens=50):
        cam.lens = lens; co.location = loc; d = Vector(tgt) - Vector(loc); co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = outdir + '/' + fn; bpy.ops.render.render(write_still=True)
    shot('h2_side.png', (6.5, .2, 1.4), (0, .2, 1.15))
    shot('h2_q.png', (3.6, 4.0, 2.2), (0, .3, 1.3))
    shot('h2_head.png', (1.3, 2.6, 2.3), (0, 1.25, 1.95), 60)
    shot('h2_jockey.png', (1.6, 1.6, 2.5), (0, .5, 1.9), 55)
    shot('h2_hoof.png', (1.0, 1.6, .5), (.13, .6, .25), 60)
