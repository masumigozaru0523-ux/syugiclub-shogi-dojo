"""ガチデュエルの武器アイコンを描き直す（Blender・Cycles）→ icon_<id>.png（512×288、背景は透明）
weapons.glb の武器を 1 つずつ、少し斜め上からスタジオの光（キー・フィル・リム）で撮る"""
import sys, math, bpy
from mathutils import Vector
SRC, OUT = sys.argv[1], sys.argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=SRC)
tops = [o for o in bpy.data.objects if o.parent is None]
print('weapons', [o.name for o in tops])
sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.use_denoising = True
try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception: pass
sc.render.film_transparent = True; sc.render.resolution_x = 512; sc.render.resolution_y = 288
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.55, .6, .7, 1); bg.inputs[1].default_value = .6
def light(name, kind, energy, loc, rot, size, col=(1, 1, 1)):
    L = bpy.data.lights.new(name, kind); L.energy = energy; L.color = col
    if kind == 'AREA': L.size = size
    o = bpy.data.objects.new(name, L); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; return o
cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
for t in [x for x in tops if x.name != 'shell']:
    keep = set([t] + list(t.children_recursive))
    for o in bpy.data.objects:
        if o.type == 'MESH' or o.type == 'EMPTY': o.hide_render = o not in keep
    # 武器の大きさと中心（子のメッシュ全部）
    pts = []
    for o in [t] + list(t.children_recursive):
        if o.type == 'MESH': pts += [o.matrix_world @ Vector(c) for c in o.bound_box]
    if not pts: continue
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    c = (mn + mx) / 2; ext = mx - mn; L = max(ext.x, ext.y, ext.z)
    # 長い向きを横に：武器の長い軸が y（glTF の前）か x か
    long_y = ext.y >= ext.x
    d = Vector((-1, -.18, .28)) if long_y else Vector((-.18, -1, .28))
    d.normalize(); cam.location = c + d * L * 3
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.view_layer.update()
    iv = cam.matrix_world.inverted(); cp = [iv @ p for p in pts]
    wx = max(p.x for p in cp) - min(p.x for p in cp); wy = max(p.y for p in cp) - min(p.y for p in cp)
    mx_ = (max(p.x for p in cp) + min(p.x for p in cp)) / 2; my_ = (max(p.y for p in cp) + min(p.y for p in cp)) / 2
    cam.location = cam.matrix_world @ Vector((mx_, my_, 0))
    cam_d.ortho_scale = max(wx, wy * 512 / 288) * 1.12
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    key = light('key', 'AREA', 260 * L * L, c + Vector((-1.2, -1.5, 1.6)) * L, (0, 0, 0), L * 1.2, (1, .96, .9))
    key.rotation_euler = (c - key.location).to_track_quat('-Z', 'Y').to_euler()
    fill = light('fill', 'AREA', 90 * L * L, c + Vector((1.4, -1.0, .3)) * L, (0, 0, 0), L * 1.6, (.85, .9, 1))
    fill.rotation_euler = (c - fill.location).to_track_quat('-Z', 'Y').to_euler()
    rim = light('rim', 'AREA', 420 * L * L, c + Vector((.6, 1.6, 1.0)) * L, (0, 0, 0), L * .8, (.8, .95, 1))
    rim.rotation_euler = (c - rim.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{OUT}/icon_{t.name}.png'; bpy.ops.render.render(write_still=True)
    print('done', t.name, flush=True)
