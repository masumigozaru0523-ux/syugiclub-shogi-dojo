"""ガチデュエルのステージを作る道具（Blender）。du_map_<id>.py から exec で読みこむ。
・箱・階段・円柱・文字・ネオン管・こぶ（du_alley.py の道具＋追加）
・材質：名前で模様が決まる（brick / conc / metalp / tiles / asph / rock / dirt / hex / stone / wall / wood / floor / grass …。brick2 のように数字をつけると同じ模様で色ちがい）
・finish()：UV（0 番は 1m ごとのタイル、1 番は焼き込み）→ Cycles で光と影を焼く（空・太陽の照り返し・電灯・光る材質）→ 少しなめらかに → 書き出し
座標はゲーム（three）の座標：x 右・y 上・z 手前。Blender へは (x, −z, y)。地図は点対称（(x, z) → (−x, −z)）"""
import sys, math, random, json, array
_src = open('/home/claude/du_alley.py').read()
exec(_src[:_src.index('# ================= 地面と外まわり')])     # M・box・stairs・text・tube_rect・objs_*・COL など
WATER = []
HALF = [22, 15]          # 地図の半分の大きさ（x, z）。広い地図は上書きする

def cylv(x, z, r, y0, y1, m, col=True, lst=None, mirror=True, seg=16, cr=None, r2=None):
    for s in ((1, -1) if mirror else (1,)):
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r if r2 is None else r2, depth=y1 - y0, vertices=seg, location=B(x * s, (y0 + y1) / 2, z * s))
        o = bpy.context.active_object; o.data.materials.append(m); (lst if lst is not None else objs_arena).append(o)
        for p in o.data.polygons: p.use_smooth = True
        if col: k = (cr or r * .8); COL.append([round(x * s - k, 3), y0, round(z * s - k, 3), round(x * s + k, 3), y1, round(z * s + k, 3), 1])
def lump(x, y, z, r, m, sx=1, sy=.6, sz=1, lst=None, mirror=True, seed=0, sub=2, rough=.18):
    from mathutils import noise
    for s in ((1, -1) if mirror else (1,)):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); off = Vector((seed * 3.1 + s, seed * 1.7, seed * 2.3))
        for v in bm.verts:
            n = v.co.normalized(); k = 1 + rough * noise.noise(v.co * (2.0 / r) + off)
            v.co = Vector((n.x * r * k * sx, n.y * r * k * sz, n.z * r * k * sy))
        me = bpy.data.meshes.new('lump'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('lump', me); bpy.context.collection.objects.link(o)
        o.location = B(x * s, y, z * s); me.materials.append(m)
        for p in me.polygons: p.use_smooth = True
        (lst if lst is not None else objs_arena).append(o)
def outer_walls(h=14):
    X, Z = HALF
    for c in ([-X - 1, 0, -Z - 1, -X, h, Z + 1, 0], [-X - 1, 0, -Z - 1, X + 1, h, -Z, 0], [X, 0, -Z - 1, X + 1, h, Z + 1, 0], [-X - 1, 0, Z, X + 1, h, Z + 1, 0]): COL.append(c)
def room(x0, z0, x1, z1, h, wm, ops=(), t=.22, mirror=True, y=0, inner=None):
    """入れる建物の壁：ops は開口部 (辺 'n'|'s'|'w'|'e', 中心, 幅, 下, 上)。ドアは下 0。辺：n＝z1、s＝z0、w＝x0、e＝x1"""
    im = inner or wm
    for side in 'nswe':
        horiz = side in 'ns'; a, b = (x0, x1) if horiz else (z0, z1)
        o = sorted([(c - w / 2, c + w / 2, lo, hi) for (sd, c, w, lo, hi) in ops if sd == side])
        segs = []; cur = a
        for (oa, ob, lo, hi) in o:
            if oa > cur: segs.append((cur, oa, 0, h))
            if lo > 0: segs.append((oa, ob, 0, lo))
            if hi < h: segs.append((oa, ob, hi, h))
            cur = ob
        if cur < b: segs.append((cur, b, 0, h))
        for (p0, p1, y0_, y1_) in segs:
            if horiz:
                zz = z1 if side == 'n' else z0
                box(p0, y + y0_, zz - t / 2, p1, y + y1_, zz + t / 2, wm, mirror=mirror)
            else:
                xx = x1 if side == 'e' else x0
                box(xx - t / 2, y + y0_, p0, xx + t / 2, y + y1_, p1, wm, mirror=mirror)
def rail(x0, z0, x1, z1, y, m, h=1.0, post=1.6, mirror=True):
    """手すり：上の横棒と柱（当たりは 1 本の細い箱）"""
    box(min(x0, x1) - .04, y + h - .06, min(z0, z1) - .04, max(x0, x1) + .04, y + h, max(z0, z1) + .04, m, col=False, mirror=mirror)
    box(min(x0, x1) - .02, y + h * .45, min(z0, z1) - .02, max(x0, x1) + .02, y + h * .5, max(z0, z1) + .02, m, col=False, mirror=mirror)
    L = math.hypot(x1 - x0, z1 - z0); n = max(1, int(L / post))
    for k in range(n + 1):
        px, pz = x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n
        box(px - .03, y, pz - .03, px + .03, y + h, pz + .03, m, col=False, mirror=mirror)
    xa, xb, za, zb = min(x0, x1) - .05, max(x0, x1) + .05, min(z0, z1) - .05, max(z0, z1) + .05
    COL.append([round(xa, 3), y, round(za, 3), round(xb, 3), y + h, round(zb, 3), 1])
    if mirror: COL.append([round(-xb, 3), y, round(-zb, 3), round(-xa, 3), y + h, round(-za, 3), 1])
def lights_rect(x0, z0, x1, z1, y, m, mirror=True):
    """天井の光る板（蛍光灯）：焼き込みの光にもなる"""
    box(x0, y - .05, z0, x1, y, z1, m, col=False, lst=objs_neon, mirror=mirror)

def room_b(x0, z0, x1, z1, bands, ops=(), t=.25, mirror=True, frame=None):
    """帯ごとに材質を変えた壁（下はコンクリ・上は波板 など）。bands＝[(下, 上, 材質)]。frame の材質で窓とドアにふちをつける"""
    for (ya, yb, m) in bands:
        o2 = [(sd, c, w, max(lo, ya) - ya, min(hi, yb) - ya) for (sd, c, w, lo, hi) in ops if lo < yb and hi > ya]
        room(x0, z0, x1, z1, yb - ya, m, o2, t=t, mirror=mirror, y=ya)
    if frame is None: return
    for (sd, c, w, lo, hi) in ops:
        e = .07; d = t / 2 + .04
        if sd in 'ns':
            zz = z1 if sd == 'n' else z0
            box(c - w / 2 - e, hi, zz - d, c + w / 2 + e, hi + e, zz + d, frame, col=False, mirror=mirror)
            if lo > 0: box(c - w / 2 - e, lo - e, zz - d - .06, c + w / 2 + e, lo, zz + d + .06, frame, col=False, mirror=mirror)
            for xx in (c - w / 2 - e, c + w / 2): box(xx, lo, zz - d, xx + e, hi, zz + d, frame, col=False, mirror=mirror)
        else:
            xx = x1 if sd == 'e' else x0
            box(xx - d, hi, c - w / 2 - e, xx + d, hi + e, c + w / 2 + e, frame, col=False, mirror=mirror)
            if lo > 0: box(xx - d - .06, lo - e, c - w / 2 - e, xx + d + .06, lo, c + w / 2 + e, frame, col=False, mirror=mirror)
            for zz in (c - w / 2 - e, c + w / 2): box(xx - d, lo, zz, xx + d, hi, zz + e, frame, col=False, mirror=mirror)
def cylh(a0, a1, c, y, r, m, axis='x', lst=None, mirror=True, seg=12, col=False):
    """横向きの円柱（配管・車輪）。axis='x' なら x が a0→a1、z＝c。axis='z' なら z が a0→a1、x＝c"""
    for s in ((1, -1) if mirror else (1,)):
        L = abs(a1 - a0); mid = (a0 + a1) / 2
        p = (mid * s, y, c * s) if axis == 'x' else (c * s, y, mid * s)
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=L, vertices=seg, location=B(*p))
        o = bpy.context.active_object; o.rotation_euler = (0, math.pi / 2, 0) if axis == 'x' else (math.pi / 2, 0, 0)
        bpy.ops.object.transform_apply(rotation=True); o.data.materials.append(m); (lst if lst is not None else objs_arena).append(o)
        for pp in o.data.polygons: pp.use_smooth = True
        if col:
            lo, hi = min(a0, a1) * s, max(a0, a1) * s; lo, hi = min(lo, hi), max(lo, hi)
            if axis == 'x': COL.append([round(lo, 3), y - r, round(c * s - r, 3), round(hi, 3), y + r, round(c * s + r, 3), 1])
            else: COL.append([round(c * s - r, 3), y - r, round(lo, 3), round(c * s + r, 3), y + r, round(hi, 3), 1])
def container(x0, z0, along, m, y=0, open_end=False, rib=None, mirror=True):
    """コンテナ（6.06×2.44×2.6）。along='z' なら z0 から +z へ長い。open_end なら +側の扉があいて中に入れる"""
    L, W, H = 6.06, 2.44, 2.6
    x1, z1 = (x0 + W, z0 + L) if along == 'z' else (x0 + L, z0 + W)
    rib = rib or m
    if not open_end:
        box(x0, y, z0, x1, y + H, z1, m, mirror=mirror)
    else:
        t = .07
        box(x0, y, z0, x1, y + .16, z1, M('dark', '26232a'), mirror=mirror)          # 床
        box(x0, y + H - t, z0, x1, y + H, z1, m, mirror=mirror)                       # 屋根
        if along == 'z':
            box(x0, y, z0, x0 + t, y + H, z1, m, mirror=mirror); box(x1 - t, y, z0, x1, y + H, z1, m, mirror=mirror); box(x0, y, z0, x1, y + H, z0 + t, m, mirror=mirror)
            box(x0 - .02, y + .1, z1, x0 + .05, y + H - .1, z1 + W / 2, rib, mirror=mirror); box(x1 - .05, y + .1, z1, x1 + .02, y + H - .1, z1 + W / 2, rib, mirror=mirror)   # 開いた扉
        else:
            box(x0, y, z0, x1, y + H, z0 + t, m, mirror=mirror); box(x0, y, z1 - t, x1, y + H, z1, m, mirror=mirror); box(x0, y, z0, x0 + t, y + H, z1, m, mirror=mirror)
            box(x1, y + .1, z0 - .02, x1 + W / 2, y + H - .1, z0 + .05, rib, mirror=mirror); box(x1, y + .1, z1 - .05, x1 + W / 2, y + H - .1, z1 + .02, rib, mirror=mirror)
    # 波のすじ（横の長い面）と角の金具
    n = int(L / .42)
    for k in range(1, n):
        if along == 'z':
            zz = z0 + k * L / n
            for xx in (x0 - .035, x1): box(xx, y + .12, zz - .07, xx + .035, y + H - .12, zz + .07, rib, col=False, mirror=mirror)
        else:
            xx = x0 + k * L / n
            for zz in (z0 - .035, z1): box(xx - .07, y + .12, zz, xx + .07, y + H - .12, zz + .035, rib, col=False, mirror=mirror)
    dk = M('dark', '26232a')
    for (cx, cz) in ((x0, z0), (x1, z0), (x0, z1), (x1, z1)):
        box(cx - .06, y, cz - .06, cx + .06, y + .2, cz + .06, dk, col=False, mirror=mirror); box(cx - .06, y + H - .2, cz - .06, cx + .06, y + H, cz + .06, dk, col=False, mirror=mirror)
    if not open_end:       # 扉の閉じ棒
        for k in (.35, .8, 1.64, 2.09):
            if along == 'z': box(x0 + k - .025, y + .15, z1, x0 + k + .025, y + H - .15, z1 + .04, dk, col=False, mirror=mirror)
            else: box(x1, y + .15, z0 + k - .025, x1 + .04, y + H - .15, z0 + k + .025, dk, col=False, mirror=mirror)
    return x1, z1
def prism(x0, x1, z0, z1, y0, y1, m, axis='x', lst=None, mirror=True, over=0.0):
    """三角屋根：axis='x' なら棟が x 方向（z の中心が高い）。over はのき（はみ出し）"""
    for s in ((1, -1) if mirror else (1,)):
        bm = bmesh.new()
        a0, a1, b0, b1 = x0 - over, x1 + over, z0 - over, z1 + over
        if s < 0: a0, a1, b0, b1 = -a1, -a0, -b1, -b0
        if axis == 'x':
            pts = [(a0, y0, b0), (a0, y0, b1), (a0, y1, (b0 + b1) / 2), (a1, y0, b0), (a1, y0, b1), (a1, y1, (b0 + b1) / 2)]
        else:
            pts = [(a0, y0, b0), (a1, y0, b0), ((a0 + a1) / 2, y1, b0), (a0, y0, b1), (a1, y0, b1), ((a0 + a1) / 2, y1, b1)]
        vs = [bm.verts.new(B(*p)) for p in pts]
        for f in ((0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)): bm.faces.new([vs[i] for i in f])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('prism'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('prism', me); bpy.context.collection.objects.link(o)
        me.materials.append(m); (lst if lst is not None else objs_arena).append(o)

def finish(MAPID, WORLD, SUN, SKY, LAMPS=(), BOOST=1.0, RES=1536, MAPS_SPAWN=None, LIGHT=None):
    exec(_src[_src.index('# ================= UV'):_src.index('# ================= 焼き込み')], globals())
    arena = globals()['arena']
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = WORLD[0]; bg.inputs[1].default_value = WORLD[1]
    for (x, y, z, e, col, size) in LAMPS:
        L = bpy.data.lights.new('lamp', 'POINT'); L.energy = e; L.color = col; L.shadow_soft_size = size
        lo = bpy.data.objects.new('lamp', L); bpy.context.collection.objects.link(lo); lo.location = B(x, y, z)
    # 太陽の照り返し（弱い太陽を焼く：日なたの直接の光はゲームの太陽が出すので、ここは影の柔らかさと照り返しのため）
    if SUN.get('bake', 0) > 0:
        d = SUN['dir']; L = bpy.data.lights.new('sun', 'SUN'); L.energy = SUN['bake']; L.angle = math.radians(3)
        lo = bpy.data.objects.new('sun', L); bpy.context.collection.objects.link(lo)
        v = Vector(B(*d)).normalized(); lo.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler()
    img = bpy.data.images.new('LM', RES, RES, float_buffer=True)
    for m in arena.data.materials:
        nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'LM'; nt.links.new(uvn.outputs[0], n.inputs[0])
        for x in nt.nodes: x.select = False
        n.select = True; nt.nodes.active = n
    bpy.ops.object.select_all(action='DESELECT'); arena.select_set(True); bpy.context.view_layer.objects.active = arena
    sc.render.bake.margin = 6
    print('baking…', flush=True)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, uv_layer='LM')
    import numpy as np
    a = np.array(img.pixels[:], dtype=np.float32).reshape(RES, RES, 4)
    rgb = a[..., :3]
    try:
        import cv2
        # 粒を少しなめらかに（色の差が大きい所＝影のふちは残す）
        rgb = cv2.bilateralFilter(rgb, 7, .12, 3)
    except Exception as e: print('no cv2', e)
    lum = (rgb[..., 0] * .3 + rgb[..., 1] * .55 + rgb[..., 2] * .15).ravel(); p98 = float(np.quantile(lum[lum > 0], .985)) or 1
    rgb = np.clip(rgb / p98, 0, 1) ** (1 / 2.2)
    a[..., :3] = rgb; img.pixels = a.ravel().tolist()
    img.filepath_raw = OUT + f'/{MAPID}_light.png'; img.file_format = 'PNG'; img.save()
    light = LIGHT if LIGHT else p98 * BOOST
    for m in arena.data.materials:
        nt = m.node_tree
        for n in [n for n in nt.nodes if n.type in ('TEX_IMAGE', 'UVMAP')]: nt.nodes.remove(n)
    root = bpy.data.objects.new('arena', None); bpy.context.collection.objects.link(root); arena.parent = root
    for o in objs_neon: o.parent = root
    bgr = bpy.data.objects.new('bg', None); bpy.context.collection.objects.link(bgr)
    if objs_bg:
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs_bg: o.select_set(True)
        bpy.context.view_layer.objects.active = objs_bg[0]; bpy.ops.object.join(); bgm = bpy.context.active_object; bgm.name = 'bg_mesh'; bgm.parent = bgr
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    bpy.ops.export_scene.gltf(filepath=OUT + f'/map_{MAPID}.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False, export_texcoords=True)
    sp = MAPS_SPAWN or ([[-19.5, 0, 0], [-19.5, 0, 4], [-19.5, 0, -4]], [[19.5, 0, 0], [19.5, 0, -4], [19.5, 0, 4]])
    d = {'half': HALF, 'col': COL, 'spawnA': sp[0], 'spawnB': sp[1], 'sun': {k: v for k, v in SUN.items() if k != 'bake'}, 'sky': SKY, 'light': round(light, 4)}
    json.dump(d, open(OUT + f'/{MAPID}.json', 'w'))
    print('cols', len(COL), 'light', light, 'p98', p98, flush=True)
