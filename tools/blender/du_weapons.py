"""ガチデュエルの追加武器（Blender）→ weapons2.glb
今の武器（weapons.glb）と同じ決まりで作る：
  ・根っこの空の節の名前＝武器の id。原点はにぎる所。銃口は −z（Blender では +y）、上は +y
  ・子：<id>_main（本体のメッシュ）、<id>_mag（弾倉のメッシュ。リロードで動く）、<id>_fore（左手）、<id>_muzzle（銃口）、<id>_sight（のぞく位置）
  ・材質の名前：Body（白：スキンの色）・Accent（オレンジ：スキンの色）・Glow（光る：スキンの色）・Dark・Grey・Steel・Wood・Red・Lens・Green
ゲーム座標 (x, y, z) → Blender (x, −z, y)"""
import sys, math, bpy, bmesh
from mathutils import Vector
OUT = sys.argv[1]; PREVIEW = '--preview' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
B = lambda x, y, z: (x, -z, y)
def mat(name, rgb, metal=0., rough=.4, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*rgb, 1); p.inputs['Metallic'].default_value = metal; p.inputs['Roughness'].default_value = rough
    if emit: p.inputs['Emission Color'].default_value = (*emit, 1); p.inputs['Emission Strength'].default_value = 3
    return m
STEEL = mat('Steel', (.584, .644, .730), .9, .22); DARK = mat('Dark', (.0168, .0194, .0284), .3, .45); GREY = mat('Grey', (.105, .122, .168), .5, .4)
ACC = mat('Accent', (1, .195, .0103), .05, .35); BODY = mat('Body', (.888, .905, .939), .1, .35); GREEN = mat('Green', (.038, .578, .165), 0, .45)
WOOD = mat('Wood', (.392, .125, .042), 0, .6); GLOW = mat('Glow', (.0395, .753, 1), 0, .3, (.0395, .753, 1)); RED = mat('Red', (.871, .042, .070), 0, .4)
LENS = mat('Lens', (.023, .15, 1), .2, .05, (.0139, .09, .6))

class Gun:
    def __init__(s, id_):
        s.id = id_; s.root = bpy.data.objects.new(id_, None); bpy.context.collection.objects.link(s.root); s.parts = {'main': [], 'mag': [], 'bolt': []}
    def add(s, o, m, part='main', bevel=0.):
        o.data.materials.clear(); o.data.materials.append(m)
        if bevel:
            md = o.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = 2; md.limit_method = 'ANGLE'
        for p in o.data.polygons: p.use_smooth = False
        s.parts[part].append(o); return o
    def box(s, sx, sy, sz, x, y, z, m, part='main', bevel=.006, rx=0):
        bpy.ops.mesh.primitive_cube_add(size=1, location=B(x, y, z)); o = bpy.context.active_object; o.scale = (sx, sz, sy)
        o.rotation_euler = (rx, 0, 0); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); return s.add(o, m, part, bevel)
    def tube(s, r, L, x, y, z0, z1, m, part='main', seg=16, r2=None):
        """−z 向きの筒（z0 から z1 まで）"""
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2 if r2 is not None else r, depth=abs(z1 - z0), vertices=seg, location=B(x, y, (z0 + z1) / 2), rotation=(math.pi / 2, 0, 0))
        o = bpy.context.active_object
        for p in o.data.polygons: p.use_smooth = True
        o.data.materials.append(m); s.parts[part].append(o); return o
    def cyl_y(s, r, x, y0, y1, z, m, part='main', seg=16, r2=None):
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2 if r2 is not None else r, depth=y1 - y0, vertices=seg, location=B(x, (y0 + y1) / 2, z))
        o = bpy.context.active_object
        for p in o.data.polygons: p.use_smooth = True
        o.data.materials.append(m); s.parts[part].append(o); return o
    def finish(s, fore, muzzle, sight, mag_at=None):
        for part, objs in s.parts.items():
            if not objs: continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in objs: o.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
            bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.active_object; o.name = f'{s.id}_{part}'
            if part != 'main' and mag_at is not None:
                # 弾倉は、つけ根を原点にした子にする（リロードで下へずらす動きのため）
                p = Vector(B(*mag_at)); bpy.context.scene.cursor.location = p; bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
            o.parent = s.root
        for n, p in (('fore', fore), ('muzzle', muzzle), ('sight', sight)):
            e = bpy.data.objects.new(f'{s.id}_{n}', None); bpy.context.collection.objects.link(e); e.parent = s.root; e.location = B(*p)
        return s

# ---------- ライトマシンガン（長い弾帯の箱・二脚・持ち手） ----------
g = Gun('lmg')
g.box(.08, .13, .5, 0, .06, -.05, BODY, bevel=.012)                 # 機関部
g.box(.082, .03, .5, 0, .135, -.05, DARK)                           # 上のレール
for k in range(8): g.box(.02, .015, .018, 0, .158, -.25 + k * .055, GREY, bevel=0)
g.box(.07, .05, .26, 0, .04, .33, BODY, bevel=.01)                  # 銃床
g.box(.074, .11, .05, 0, .02, .47, DARK, bevel=.01)                 # 床尾
g.box(.04, .12, .05, 0, -.06, .06, DARK, rx=math.radians(-14), bevel=.008)   # グリップ
g.box(.05, .02, .12, 0, -.03, .0, GREY, bevel=.004)                 # 用心金
g.tube(.035, 0, 0, .06, -.3, -.62, GREY, seg=14)                    # 放熱筒
for k in range(6): g.box(.074, .008, .03, 0, .06, -.33 - k * .05, ACC, bevel=0)
g.tube(.016, 0, 0, .06, -.62, -.86, STEEL, seg=12)                  # 銃身
g.tube(.024, 0, 0, .06, -.84, -.9, DARK, seg=10)                    # 消炎器
g.box(.016, .045, .22, 0, .2, -.06, DARK, bevel=.004)               # 持ち手
g.box(.012, .05, .012, 0, .17, -.15, DARK, bevel=0); g.box(.012, .05, .012, 0, .17, .04, DARK, bevel=0)
for sx in (-1, 1): g.box(.012, .012, .2, sx * .02, .036, -.68, STEEL, bevel=0)   # 二脚（たたんだ）
g.box(.084, .02, .5, 0, .086, -.05, ACC, bevel=0)                   # オレンジの線
g.box(.03, .03, .03, 0, .19, .14, GLOW, bevel=.004)                 # 照門の光
# 弾倉（箱）
g.box(.11, .12, .14, .0, -.06, -.12, DARK, part='mag', bevel=.012)
g.box(.112, .02, .142, .0, -.04, -.12, ACC, part='mag', bevel=0)
g.finish(fore=(0, .02, -.42), muzzle=(0, .06, -.92), sight=(0, .2, .1), mag_at=(0, 0, -.12))

# ---------- マークスマンライフル（細長い・小さいスコープ） ----------
g = Gun('dmr')
g.box(.06, .11, .44, 0, .05, -.02, BODY, bevel=.01)
g.box(.062, .022, .44, 0, .11, -.02, DARK)
g.box(.05, .1, .3, 0, .03, .34, BODY, bevel=.012); g.box(.052, .12, .05, 0, .0, .5, DARK, bevel=.01)
g.box(.05, .03, .14, 0, .1, .32, GREY, bevel=.006)                  # 頬あて
g.box(.035, .12, .045, 0, -.06, .06, DARK, rx=math.radians(-12), bevel=.006)
g.box(.064, .07, .3, 0, .04, -.38, GREY, bevel=.008)                # ハンドガード
for k in range(5): g.box(.066, .012, .03, 0, .04, -.27 - k * .055, ACC, bevel=0)
g.tube(.013, 0, 0, .05, -.53, -.95, STEEL, seg=12); g.tube(.02, 0, 0, .05, -.92, -1.0, DARK, seg=10)
g.tube(.03, 0, 0, .2, -.13, .12, DARK, seg=16)                      # スコープ
g.tube(.036, 0, 0, .2, -.17, -.12, DARK, seg=16, r2=.03); g.tube(.034, 0, 0, .2, .12, .17, DARK, seg=16, r2=.03)
g.tube(.028, 0, 0, .2, -.172, -.168, LENS, seg=16)
for z in (-.06, .06): g.box(.02, .07, .03, 0, .15, z, DARK, bevel=0)
g.box(.062, .016, .44, 0, .077, -.02, ACC, bevel=0)
g.box(.04, .09, .1, 0, -.04, -.12, DARK, part='mag', bevel=.008); g.box(.042, .015, .1, 0, -.085, -.12, ACC, part='mag', bevel=0)
g.finish(fore=(0, .02, -.4), muzzle=(0, .05, -1.02), sight=(0, .2, .14), mag_at=(0, 0, -.12))

# ---------- ハンドキャノン（大きな拳銃） ----------
g = Gun('deagle')
g.box(.05, .07, .3, 0, .035, -.08, BODY, bevel=.01)                 # スライド
for k in range(5): g.box(.052, .04, .008, 0, .04, .02 + k * .016, DARK, bevel=0)
g.box(.052, .012, .3, 0, .074, -.08, DARK, bevel=0)                 # 上の溝
g.box(.046, .05, .24, 0, -.02, -.06, GREY, bevel=.008)              # フレーム
g.box(.042, .14, .065, 0, -.1, .03, DARK, rx=math.radians(-16), bevel=.01)    # グリップ
g.box(.044, .02, .067, 0, -.05, .025, ACC, rx=math.radians(-16), bevel=0)
g.tube(.012, 0, 0, .05, -.23, -.26, STEEL, seg=10)
g.box(.012, .02, .03, 0, .09, -.2, GLOW, bevel=0); g.box(.03, .02, .02, 0, .09, .05, DARK, bevel=0)
g.box(.05, .02, .07, 0, -.045, -.07, GREY, bevel=.004)              # 用心金
g.box(.036, .03, .05, 0, -.18, .055, ACC, part='mag', bevel=.006)
g.finish(fore=(-.01, -.05, .01), muzzle=(0, .05, -.27), sight=(0, .1, .04), mag_at=(0, -.1, .03))

# ---------- マシンピストル（小さい・長い弾倉・前のグリップ） ----------
g = Gun('mpistol')
g.box(.044, .06, .22, 0, .03, -.06, DARK, bevel=.008)
g.box(.046, .03, .22, 0, .06, -.06, BODY, bevel=.008)
g.box(.04, .12, .05, 0, -.06, .02, GREY, rx=math.radians(-12), bevel=.008)
g.box(.03, .09, .03, 0, -.045, -.13, GREY, bevel=.006)              # 前のグリップ
g.tube(.012, 0, 0, .035, -.17, -.22, STEEL, seg=10); g.tube(.02, 0, 0, .035, -.2, -.24, DARK, seg=10)
g.box(.048, .01, .22, 0, .046, -.06, ACC, bevel=0); g.box(.01, .016, .02, 0, .085, -.14, GLOW, bevel=0)
g.box(.03, .16, .036, 0, -.16, .03, DARK, part='mag', bevel=.005); g.box(.032, .02, .038, 0, -.23, .03, ACC, part='mag', bevel=0)
g.finish(fore=(0, -.07, -.13), muzzle=(0, .035, -.25), sight=(0, .095, .03), mag_at=(0, -.08, .03))

# ---------- オノ（片手でも振れる重い刃） ----------
g = Gun('axe')
g.cyl_y(.022, 0, -.2, .55, 0, WOOD, seg=10)                         # 柄
g.cyl_y(.026, 0, -.22, -.12, 0, DARK, seg=10); g.cyl_y(.026, 0, .1, .16, 0, ACC, seg=10)
# 刃：台形を押し出す
bm = bmesh.new(); pts = [(-.02, .37), (-.02, .57), (-.2, .65), (-.24, .49), (-.2, .31)]
vs = [bm.verts.new(Vector(B(x, y, 0))) for x, y in pts]; f = bm.faces.new(vs)   # 刃は左（−x）に向ける：持った時に刃の面が見える
r = bmesh.ops.extrude_face_region(bm, geom=[f]);
for v in [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]: v.co.y += .03
for v in bm.verts: v.co.y -= .015
me = bpy.data.meshes.new('axe_blade'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('axe_blade', me); bpy.context.collection.objects.link(o); g.add(o, STEEL, bevel=.004)
g.box(.05, .1, .04, -.015, .47, 0, DARK, bevel=.006)                  # 刃の付け根
g.box(.07, .05, .034, .06, .47, 0, BODY, bevel=.008)                 # 反対側
bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.active_object; o.scale = (.016, .036, .26); o.location = B(-.232, .48, 0); bpy.ops.object.transform_apply(scale=True)   # 刃のふちの光る線; g.add(o, GLOW, bevel=0)
g.finish(fore=(0, -.1, 0), muzzle=(-.14, .62, 0), sight=(0, .36, 0))

# ---------- スティム（注射の回復・2 本） ----------
g = Gun('stim')
g.cyl_y(.03, 0, -.05, .12, 0, BODY, seg=16); g.cyl_y(.026, 0, -.03, .1, 0, GLOW, seg=16, r2=.026)
g.cyl_y(.034, 0, .12, .14, 0, DARK, seg=16); g.cyl_y(.012, 0, .14, .2, 0, GREY, seg=10); g.cyl_y(.03, 0, .2, .22, 0, ACC, seg=16)
g.cyl_y(.008, 0, -.11, -.05, 0, STEEL, seg=8, r2=.004); g.cyl_y(.035, 0, -.06, -.045, 0, DARK, seg=16)
g.finish(fore=(0, -.02, 0), muzzle=(0, -.11, 0), sight=(0, .12, 0))

for o in bpy.data.objects: o.select_set(o.parent is None or True)
bpy.ops.export_scene.gltf(filepath=OUT + '/weapons2.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)
print('exported', [o.name for o in bpy.data.objects if o.parent is None])
