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

