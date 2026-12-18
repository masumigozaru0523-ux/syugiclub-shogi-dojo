"""競馬の馬と騎手（Blender）→ keiba1.glb
馬は部位ごとに分けて書き出し、脚・首・尻尾は JS 側で回して走らせる（ギャロップ）。
節（関節）の位置に空のノードを置き、その子に形を付ける。形はメタボールで作って面に直す。
座標は Blender（x 右・y 前・z 上、m）。正面は +Y（読み込み側で +Z に回る）"""
import sys, math
exec(open('/home/claude/props_lib.py').read())
outdir = sys.argv[1]
PREVIEW = '--preview' in sys.argv
from mathutils import Vector, Quaternion, Matrix

def pmat(name, col, rough, metal=0., coat=0., sheen=0.):
    m = mat(name, col, rough, metal, coat); b = m.node_tree.nodes['Principled BSDF']
    if sheen: b.inputs['Sheen Weight'].default_value = sheen
    return m
COAT = pmat('kb_coat', srgb('6b3a1e'), .42, 0, .25)          # 毛色（JS で馬ごとに変える）
PTS = pmat('kb_points', srgb('1a1210'), .5, 0, .2)           # 脚先（鹿毛は黒い）
HAIR = pmat('kb_hair', srgb('1a1210'), .65)                   # たてがみ・尾
HOOF = pmat('kb_hoof', srgb('2a2420'), .45, 0, .3)
EYE = pmat('kb_eye', srgb('050404'), .05, 0, 1)
MUZ = pmat('kb_muzzle', srgb('2a2220'), .55)
LEA = pmat('kb_leather', srgb('2a1a12'), .45, 0, .4)
STEEL = pmat('kb_steel', srgb('d8dade'), .2, 1)
CLOTH = pmat('kb_numcloth', srgb('ffffff'), .8)               # ゼッケン（番号の絵は JS）
PAD = pmat('kb_pad', srgb('f2f2f2'), .8)
SILK = pmat('kb_silk', srgb('d01818'), .35, 0, .3, .5)        # 勝負服（胴）
SILK2 = pmat('kb_silk2', srgb('ffffff'), .35, 0, .3, .5)      # 勝負服（袖・模様）
CAP = pmat('kb_cap', srgb('ffffff'), .3, 0, .6)               # 帽子（枠の色）
PANT = pmat('kb_pants', srgb('f4f2ee'), .7)
BOOT = pmat('kb_boot', srgb('0c0c0e'), .3, 0, .6)
SKIN = pmat('kb_skin', srgb('e0b090'), .55)
GOG = pmat('kb_goggle', srgb('101418'), .05, .6, 1)
GLV = pmat('kb_glove', srgb('f4f2ee'), .6)
WHIP = pmat('kb_whip', srgb('202022'), .4)

def blob(name, elems, m, res=.035, thr=.6):
    """メタボールで形を作って面に直す。elems: (種類, 中心, 半径, (sx,sy,sz), 回転(度 xyz))"""
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res; mb.threshold = thr
    o = bpy.data.objects.new(name + '_mb', mb); bpy.context.collection.objects.link(o)
    for e in elems:
        kind, co, rad = e[0], e[1], e[2]
        el = mb.elements.new(); el.type = kind; el.co = co; el.radius = rad
        if len(e) > 3 and e[3]:
            el.size_x, el.size_y, el.size_z = e[3]
        if len(e) > 4 and e[4]:
            el.rotation = Euler([math.radians(a) for a in e[4]]).to_quaternion()
        if len(e) > 5: el.stiffness = e[5]
    dg = bpy.context.evaluated_depsgraph_get(); oe = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(oe)
    bpy.data.objects.remove(o); bpy.data.metaballs.remove(mb)
    r = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(r)
    me.materials.clear(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    return r
from mathutils import Euler
def torus(name, R, r, loc, m, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=16, minor_segments=6)
    o = bpy.context.active_object; o.name = name; bpy.ops.object.shade_smooth(); o.data.materials.append(m)
    return o

def _cr(a, b, c, d, t):
    t2, t3 = t * t, t * t * t
    return .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
def loft(name, secs, m, ring=18, side=(1, 0, 0), sub=0, dens=3, cap=True, flat=None):
    """断面（中心, 横の半径 w, 縦の半径 h）を順につないだ滑らかな形。断面の間は曲線で補う"""
    import bmesh
    P = [(Vector(c), w, h) for c, w, h in secs]
    S = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(dens):
            t = k / dens
            S.append((Vector([_cr(a[0][j], b[0][j], c[0][j], d[0][j], t) for j in range(3)]), max(.002, _cr(a[1], b[1], c[1], d[1], t)), max(.002, _cr(a[2], b[2], c[2], d[2], t))))
    S.append(P[-1])
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    sv = Vector(side)
    for i, (c, w, h) in enumerate(S):
        t = (S[min(len(S) - 1, i + 1)][0] - S[max(0, i - 1)][0]).normalized()
        sd = (sv - t * sv.dot(t)).normalized(); up = sd.cross(t)
        rings.append([bm.verts.new(c + sd * w * math.cos(2 * math.pi * k / ring) + up * h * math.sin(2 * math.pi * k / ring)) for k in range(ring)])
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(ring): bm.faces.new((r0[k], r0[(k + 1) % ring], r1[(k + 1) % ring], r1[k]))
    if cap:
        for rr, c, sg in ((rings[0], S[0][0], -1), (rings[-1], S[-1][0], 1)):
            t = (S[-1][0] - S[-2][0]).normalized() if sg > 0 else (S[0][0] - S[1][0]).normalized()
            pole = bm.verts.new(c + t * min(S[0 if sg < 0 else -1][1], S[0 if sg < 0 else -1][2]) * .35)
            for k in range(ring): bm.faces.new((rr[k], rr[(k + 1) % ring], pole) if sg > 0 else (rr[(k + 1) % ring], rr[k], pole))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    if sub:
        sm = o.modifiers.new('sub', 'SUBSURF'); sm.levels = sm.render_levels = sub
    return o
def node(name, loc, parent):
    # loc は世界座標。親（空の節・回転なし）の位置を引いて、親から見た位置にする（関節の回転の中心が正しい位置に来るように）
    bpy.context.view_layer.update()
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); e.parent = parent
    e.location = Vector(loc) - (parent.matrix_world.translation if parent else Vector((0, 0, 0)))
    return e
def attach(o, parent):
    """世界の位置のまま parent の子にする"""
    bpy.context.view_layer.update()
    mw = o.matrix_world.copy(); o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted(); o.matrix_world = mw
    return o
def decim(o, ratio):
    d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = ratio
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='dec'); o.select_set(False)
    return o
def tubeW(name, pts, r, m, res=2, taper=None):
    """世界座標の点を通る管（手綱・ベルト・尾の毛など）"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True; cu.resolution_u = 4
    sp = cu.splines.new('NURBS' if len(pts) > 3 else 'POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    if len(pts) > 3: sp.use_endpoint_u = True; sp.order_u = 3
    if taper:
        for i, w in enumerate(taper): sp.points[i].radius = w
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o.select_set(False)
    for p in o.data.polygons: p.use_smooth = True
    return o

H = empty('kb_horse_lo')
# ======================== 胴体（後ろから前へ断面をつなぐ） ========================
def bsec(y, top, bot, w): return ((0, y, (top + bot) / 2), w, (top - bot) / 2)
body = loft('kb_body', [bsec(-1.0, 1.37, 1.23, .07), bsec(-.93, 1.5, 1.1, .17), bsec(-.78, 1.58, 1.03, .245), bsec(-.58, 1.61, 1.01, .27),
    bsec(-.36, 1.565, 1.0, .275), bsec(-.1, 1.525, .945, .285), bsec(.15, 1.54, .925, .285), bsec(.36, 1.615, .93, .27),
    bsec(.52, 1.66, .98, .245), bsec(.66, 1.62, 1.04, .225), bsec(.78, 1.53, 1.11, .19), bsec(.86, 1.43, 1.18, .13), bsec(.9, 1.33, 1.25, .05)], COAT, 16, sub=1, dens=2)
attach(body, H)
# ======================== 首と頭（首の付け根で回す） ========================
NECK = node('kb_neck', (0, .62, 1.45), H)
neck = loft('kb_neckm', [((0, .5, 1.42), .2, .24), ((0, .7, 1.55), .17, .25), ((0, .86, 1.72), .14, .21), ((0, .98, 1.87), .12, .17), ((0, 1.08, 1.98), .105, .14), ((0, 1.15, 2.05), .1, .13)], COAT, 14, side=(1, 0, 0), sub=1, dens=2)
attach(neck, NECK)
head = loft('kb_head', [((0, 1.12, 2.08), .09, .1), ((0, 1.2, 2.06), .11, .14), ((0, 1.3, 1.95), .1, .13), ((0, 1.4, 1.83), .08, .1), ((0, 1.48, 1.72), .07, .085), ((0, 1.54, 1.65), .068, .075), ((0, 1.57, 1.61), .05, .05)], COAT, 12)
attach(head, NECK)
jaw = loft('kb_jaw', [((0, 1.15, 1.98), .07, .05), ((0, 1.22, 1.9), .1, .09), ((0, 1.3, 1.85), .085, .06), ((0, 1.38, 1.78), .05, .04)], COAT, 9)
attach(jaw, NECK)
for s in (-1, 1):
    ear = cyl('kb_ear', .032, .13, (s * .055, 1.13, 2.2), COAT, 12, 0, None, rot=(math.radians(-12), math.radians(s * 14), 0), r2=.004)
    ear.scale = (1, .55, 1); attach(ear, NECK)
    eye = sphere('kb_eye', .024, (s * .098, 1.25, 2.02), EYE, None, 14); attach(eye, NECK)
    nos = sphere('kb_nostril', .02, (s * .042, 1.575, 1.635), MUZ, None, 10, (1, .6, 1)); attach(nos, NECK)
muz = loft('kb_muz', [((0, 1.5, 1.67), .062, .07), ((0, 1.555, 1.63), .066, .068), ((0, 1.585, 1.6), .045, .045)], MUZ, 9); attach(muz, NECK)
# たてがみ（首の上にそって）・前髪
mane = []
for i in range(9):
    t = i / 8; y = .5 + t * .62; z = 1.64 + t * .43 + math.sin(t * math.pi) * .02
    mane.append((0, y - .03, z + .045))
mn = tubeW('kb_mane', mane, .05, HAIR, 2, [1.0, 1.15, 1.15, 1.1, 1.05, 1.0, .9, .8, .5]); mn.scale = (.5, 1, 1); attach(mn, NECK)
fl = tubeW('kb_forelock', [(0, 1.16, 2.17), (0, 1.24, 2.11), (0, 1.29, 2.03)], .03, HAIR, 2, [1, .9, .5]); attach(fl, NECK)
# 頭絡（革のベルト）とハミ
for loop in ([(0, 1.13, 2.19), (.1, 1.16, 2.04), (.095, 1.3, 1.86), (.07, 1.42, 1.72)], [(-.07, 1.42, 1.72), (-.095, 1.3, 1.86), (-.1, 1.16, 2.04), (0, 1.13, 2.19)]):
    attach(tubeW('kb_bridle', loop, .01, LEA, 1), NECK)
nb = tubeW('kb_noseband', [(.07, 1.4, 1.73), (.04, 1.45, 1.79), (0, 1.46, 1.8), (-.04, 1.45, 1.79), (-.07, 1.4, 1.73)], .012, LEA, 1); attach(nb, NECK)
nb2 = tubeW('kb_browband', [(.1, 1.16, 2.12), (0, 1.21, 2.13), (-.1, 1.16, 2.12)], .01, LEA, 1); attach(nb2, NECK)
for s in (-1, 1): attach(torus('kb_bit', .028, .006, (s * .072, 1.5, 1.62), STEEL, None, rot=(0, math.pi / 2, 0)), NECK)

# ======================== 脚（肩・ひざ・球節で曲げる） ========================
LEGS = {}
def leg(tag, x, y, front):
    if front:
        top, knee, fet = (x, y, 1.22), (x, y + .02, .56), (x, y + .03, .2)
        up = [((x, y - .03, 1.24), .085, .13), ((x, y - .01, 1.02), .09, .12), ((x, y, .84), .075, .09), ((x, y + .01, .68), .055, .065), ((x, y + .02, .58), .052, .06), ((x, y + .02, .5), .045, .05)]
        lo = [((x, y + .02, .6), .05, .058), ((x, y + .025, .5), .04, .045), ((x, y + .028, .38), .034, .04), ((x, y + .03, .28), .036, .042), ((x, y + .03, .21), .045, .05), ((x, y + .04, .15), .04, .045)]
    else:
        top, knee, fet = (x, y, 1.28), (x, y - .14, .6), (x, y - .1, .2)
        up = [((x, y + .02, 1.3), .09, .15), ((x, y + .04, 1.1), .09, .16), ((x, y - .03, .9), .07, .12), ((x, y - .1, .74), .05, .085), ((x, y - .14, .62), .045, .075), ((x, y - .145, .54), .042, .06)]
        lo = [((x, y - .14, .64), .045, .07), ((x, y - .13, .52), .038, .05), ((x, y - .115, .38), .034, .042), ((x, y - .105, .27), .036, .044), ((x, y - .1, .21), .045, .05), ((x, y - .09, .15), .04, .045)]
    P = node('kb_leg_' + tag, top, H)
    attach(loft('kb_up_' + tag, up, COAT, 14), P)
    K = node('kb_knee_' + tag, knee, P)
    attach(loft('kb_lo_' + tag, lo, PTS, 14), K)
    F = node('kb_fet_' + tag, fet, K)
    pst = loft('kb_pastern_' + tag, [((fet[0], fet[1], .2), .042, .046), ((fet[0], fet[1] + .03, .14), .038, .04), ((fet[0], fet[1] + .06, .09), .046, .05)], PTS, 8); attach(pst, F)
    hf = lathe('kb_hoof_' + tag, [(0, 0), (.062, 0), (.064, .012), (.055, .06), (.045, .085), (0, .09)], HOOF, (fet[0], fet[1] + .085, 0), None, 20); hf.scale = (1, 1.15, 1); attach(hf, F)
    LEGS[tag] = P
leg('fl', .135, .55, True); leg('fr', -.135, .55, True); leg('hl', .135, -.64, False); leg('hr', -.135, -.64, False)

# ======================== 尻尾 ========================
TAIL = node('kb_tail', (0, -.9, 1.5), H)
for k, (dx, dz) in enumerate([(0, 0), (.03, .01), (-.03, .01), (0, .025)]):
    pts = [(dx, -.9, 1.5 + dz), (dx * 1.5, -1.02, 1.42 + dz), (dx * 2, -1.08, 1.15), (dx * 2.4, -1.06, .85), (dx * 2.6, -1.0, .62)]
    attach(tubeW('kb_tailh', pts, .06, HAIR, 2, [.8, 1.0, 1.0, .8, .25]), TAIL)
attach(cyl('kb_dock', .055, .16, (0, -.95, 1.48), COAT, 14, 0, None, rot=(math.radians(60), 0, 0), r2=.04), TAIL)

# ======================== 馬具（鞍・ゼッケン・腹帯・あぶみ） ========================
TACK = empty('kb_tackg'); TACK.parent = H
def clothside(s):
    """ゼッケン（片側）。番号の絵は JS 側で UV いっぱいに貼る"""
    import bmesh
    me = bpy.data.meshes.new('kb_numcloth'); bm = bmesh.new(); uv = bm.loops.layers.uv.new()
    nx, nz = 8, 5; V = {}
    for i in range(nx + 1):
        for j in range(nz + 1):
            u, v = i / nx, j / nz
            y = .42 - u * .6; z = 1.06 + v * .46
            # 胴の丸みに沿わせる
            bulge = .248 + .04 * math.sin(math.pi * v) * (1 - abs(u - .5)) - (v - .9) * .12 * (v > .9)
            V[i, j] = bm.verts.new((s * (bulge + .012), y, z))
    for i in range(nx):
        for j in range(nz):
            f = bm.faces.new([V[i, j], V[i + 1, j], V[i + 1, j + 1], V[i, j + 1]] if s < 0 else [V[i, j], V[i, j + 1], V[i + 1, j + 1], V[i + 1, j]])
            for l in f.loops:
                ii = [k for k, vv in V.items() if vv == l.vert][0]
                l[uv].uv = ((1 - ii[0] / nx) if s > 0 else ii[0] / nx, ii[1] / nz)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('kb_numcloth', me); bpy.context.collection.objects.link(o); me.materials.append(CLOTH)
    so = o.modifiers.new('sol', 'SOLIDIFY'); so.thickness = .008
    for p in me.polygons: p.use_smooth = True
    return o
for s in (-1, 1): attach(clothside(s), TACK)
# 鞍下（白）・鞍（革）
pad = loft('kb_pad', [((0, -.12, 1.565), .2, .02), ((0, .0, 1.58), .28, .025), ((0, .2, 1.6), .29, .025), ((0, .36, 1.64), .22, .022), ((0, .44, 1.67), .1, .018)], PAD, 11)
attach(pad, TACK)
sad = loft('kb_saddle', [((0, -.02, 1.6), .14, .025), ((0, .08, 1.615), .2, .028), ((0, .2, 1.63), .2, .028), ((0, .3, 1.66), .15, .03), ((0, .36, 1.69), .06, .03)], LEA, 9)
attach(sad, TACK)
g1 = tubeW('kb_girth', [(.285, .26, 1.5), (.31, .28, 1.2), (.24, .3, .98), (0, .31, .9), (-.24, .3, .98), (-.31, .28, 1.2), (-.285, .26, 1.5)], .028, PAD, 1); attach(g1, TACK)
for s_ in (-1, 1):   # あぶみ革とあぶみ（短い：騎手が前に乗る）
    attach(tubeW('kb_leather_s', [(s_ * .2, .2, 1.63), (s_ * .29, .27, 1.45), (s_ * .32, .3, 1.33)], .011, LEA, 1), TACK)
    attach(torus('kb_stirrup', .04, .008, (s_ * .32, .3, 1.29), STEEL, None, rot=(0, math.pi / 2, 0)), TACK)

# ======================== 騎手（前かがみ。体ごと少し上下に揺らす） ========================
J = node('kb_jockey', (0, .2, 1.75), H)
torso = loft('kb_torso', [((0, .08, 1.86), .1, .07), ((0, .12, 1.9), .16, .11), ((0, .25, 1.97), .17, .12), ((0, .4, 2.03), .19, .12), ((0, .5, 2.06), .19, .11), ((0, .56, 2.07), .12, .07)], SILK, 12)
attach(torso, J)
# 模様（JS でどれかを見せる）：たすき・胴の輪・肩の色
attach(loft('kb_pat_sash', [((.17, .5, 2.05), .03, .02), ((.0, .32, 2.12), .035, .02), ((-.16, .14, 1.96), .03, .02)], SILK2, 8, side=(0, 0, 1)), J)
attach(loft('kb_pat_band', [((0, .27, 1.98), .176, .126), ((0, .32, 2.0), .18, .127), ((0, .37, 2.02), .186, .126)], SILK2, 12, cap=False), J)
attach(loft('kb_pat_yoke', [((0, .44, 2.05), .195, .123), ((0, .5, 2.065), .195, .113), ((0, .565, 2.075), .124, .072)], SILK2, 12), J)
for s_ in (-1, 1):
    # 腕：肩→ひじ→手（手綱を持って首の上）
    attach(loft('kb_arm', [((s_ * .17, .5, 2.06), .05, .05), ((s_ * .19, .53, 1.96), .045, .045), ((s_ * .19, .56, 1.87), .042, .042), ((s_ * .15, .68, 1.8), .035, .035), ((s_ * .1, .78, 1.77), .03, .03)], SILK2, 8, side=(0, 1, 0)), J)
    attach(sphere('kb_hand', .036, (s_ * .085, .81, 1.765), GLV, None, 12), J)
    # 脚：短いあぶみで、ひざを高く前へ
    attach(loft('kb_thigh', [((s_ * .1, .1, 1.86), .07, .07), ((s_ * .19, .2, 1.84), .072, .07), ((s_ * .27, .33, 1.77), .06, .06)], PANT, 8, side=(0, 0, 1)), J)
    attach(loft('kb_shin', [((s_ * .275, .34, 1.77), .055, .055), ((s_ * .3, .31, 1.55), .048, .05), ((s_ * .32, .29, 1.36), .042, .045)], BOOT, 8), J)
    attach(cube('kb_boot_toe', (.07, .16, .06), (s_ * .32, .32, 1.31), BOOT, .02), J)
neckj = cyl('kb_jneck', .045, .1, (0, .58, 2.1), SKIN, 12, 0, None, rot=(math.radians(-50), 0, 0)); attach(neckj, J)
head = sphere('kb_jhead', .095, (0, .65, 2.18), SKIN, None, 20, (.92, 1.0, 1.05)); attach(head, J)
cap = sphere('kb_capm', .108, (0, .64, 2.22), CAP, None, 22, (.98, 1.05, .9)); attach(cap, J)
attach(cube('kb_visor', (.15, .07, .012), (0, .75, 2.2), CAP, .006), J)
attach(cyl('kb_pompom', .022, .02, (0, .64, 2.32), CAP, 10), J)
gg = tubeW('kb_goggle', [(.09, .66, 2.17), (.06, .735, 2.18), (-.06, .735, 2.18), (-.09, .66, 2.17)], .021, GOG, 1); attach(gg, J)
# 手綱（手からハミへ）とムチ
for s_ in (-1, 1): attach(tubeW('kb_rein', [(s_ * .085, .82, 1.765), (s_ * .075, 1.0, 1.73), (s_ * .072, 1.25, 1.67), (s_ * .072, 1.5, 1.62)], .007, LEA, 1), J)
attach(cyl('kb_whip', .006, .6, (-.13, .68, 1.92), WHIP, 8, 0, None, rot=(math.radians(-60), math.radians(-14), 0)), J)

# ================ 部位ごとに材質でまとめる（節の下ごと）・書き出し ================
def bake(parent):
    kids = [o for o in parent.children if o.type == 'MESH']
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
        objs[0].name = parent.name + '_' + name.replace('kb_', '')
    for c in parent.children:
        if c.type == 'EMPTY': bake(c)
# 模様は別々のまま（JS で出し入れ）
for nm in ('kb_pat_sash', 'kb_pat_band', 'kb_pat_yoke'):
    o = bpy.data.objects[nm]; o.data.materials[0] = SILK2
def bake_keep(parent, keep):
    kids = [o for o in parent.children if o.type == 'MESH' and o.name not in keep]
    for o in [o for o in parent.children if o.type == 'MESH']:
        bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    bym = {}
    for o in kids: bym.setdefault(o.data.materials[0].name, []).append(o)
    for name, objs in bym.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
        objs[0].name = parent.name + '_' + name.replace('kb_', '')
    for c in parent.children:
        if c.type == 'EMPTY': bake_keep(c, keep)
bake_keep(H, {'kb_pat_sash', 'kb_pat_band', 'kb_pat_yoke'})
bpy.ops.object.select_all(action='DESELECT')
faces = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
print(sorted([(len(o.data.polygons), o.name) for o in bpy.data.objects if o.type == 'MESH'])[-14:])
print('faces', faces, 'objs', len([o for o in bpy.data.objects if o.type == 'MESH']))
bpy.ops.export_scene.gltf(filepath=outdir + '/keiba1.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)

if PREVIEW:
    import os
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .8, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    gr = cube('ground', (12, 12, .02), (0, 0, -.01), mat('gnd', srgb('5a8a3a'), .9), 0)
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4; so = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(30))
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'; sc.render.resolution_x = 900; sc.render.resolution_y = 640
    try: sc.cycles.use_denoising = True
    except Exception: pass
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co; cam.lens = 50
    def shot(fn, loc, tgt):
        co.location = loc; d = Vector(tgt) - Vector(loc); co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = outdir + '/' + fn; bpy.ops.render.render(write_still=True)
    shot('h_side.png', (6.5, .2, 1.4), (0, .2, 1.15))
    shot('h_q.png', (4.2, 4.6, 2.2), (0, .2, 1.2))
