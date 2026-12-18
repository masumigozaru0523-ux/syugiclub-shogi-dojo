"""パチスロの筐体（Blender）→ props11.glb の pachi_cab
実物のパチスロ台と同じ作り：赤い樹脂の上部ランプ、銀の本体とメッキの枠、リール窓のメッキ縁、
せり出した操作部（黒い帯とメッキの丸いボタン受け）、鍵穴、下皿とスピーカー。絵（パネル）とボタン類は JS 側。
座標は three.js の台の座標（x 右・y 上・z 手前、単位 m、正面の板は z≒0）で書き、P3 で Blender に直す"""
import sys, math
exec(open('/home/claude/props_lib.py').read())
outdir = sys.argv[-1]
def P3(x, y, z): return (-x, z, y)
def S3(w, h, d): return (w, d, h)
SIL = mat('pc_silver', srgb('c9ccd2'), .28, .85)
SILD = mat('pc_silver_dark', srgb('8e939b'), .35, .8)
CHR = mat('pc_chrome', srgb('f2f3f6'), .08, 1)
BLK = mat('pc_black', srgb('0d0d10'), .35, .1, .6)
DRK = mat('pc_dark', srgb('2a2c31'), .45, .4)
RED = mat('pc_lamp_red', srgb('d0121c'), .18, 0, 1)
RED.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .78
REDO = mat('pc_red_solid', srgb('b80f18'), .25, .1, .8)
GRN = mat('pc_lamp_inner', srgb('c8ffd0'), .3); b_ = GRN.node_tree.nodes['Principled BSDF']; b_.inputs['Emission Color'].default_value = (.55, 1, .6, 1); b_.inputs['Emission Strength'].default_value = 1.0
GRILL = mat('pc_grill', srgb('ffffff'), .6, .2)
t = GRILL.node_tree; tx = t.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load('/home/claude/b13/grill.png'); t.links.new(tx.outputs['Color'], t.nodes['Principled BSDF'].inputs['Base Color'])

C = empty('pachi_cab')
def bx(name, w, h, d, x, y, z, m, bev=.004, segs=2): return cube(name, S3(w, h, d), P3(x, y, z), m, bev, segs, C)
def frame(name, cx, cy, w, h, t, d, z, m, bev=.003):
    """四角い縁（内側 w×h、太さ t）"""
    bx(name, w + 2 * t, t, d, cx, cy + h / 2 + t / 2, z, m, bev); bx(name, w + 2 * t, t, d, cx, cy - h / 2 - t / 2, z, m, bev)
    bx(name, t, h, d, cx - w / 2 - t / 2, cy, z, m, bev); bx(name, t, h, d, cx + w / 2 + t / 2, cy, z, m, bev)
W = .54
# ---- 本体（銀の箱）と左右のメッキの柱
bx('pc_body', W, .80, .36, 0, .44, -.2, SILD, .01, 3)
for s in (-1, 1):
    bx('pc_pillar', .03, .74, .05, s * (W / 2 - .012), .47, -.005, SIL, .012, 4)
    bx('pc_pillar_hi', .006, .72, .005, s * (W / 2 - .02), .47, .021, CHR, .002, 1)
# ---- 上部ランプ：赤い樹脂のかまぼこ形（両端は丸く）、中に光る帯、真ん中にメッキの飾り
lamp_y, lamp_z = .855, .02
cyl('pc_lamp_shell', .055, .48, P3(0, lamp_y, lamp_z), RED, 40, 0, C, rot=(0, math.pi / 2, 0))
for s in (-1, 1): sphere('pc_lamp_cap', .055, P3(s * .24, lamp_y, lamp_z), REDO, C, 20, (.35, 1, 1))
bx('pc_lamp_base', .53, .03, .1, 0, .808, -.0, SIL, .008, 3)
cyl('pc_lamp_inner', .022, .36, P3(0, lamp_y, lamp_z + .012), GRN, 20, 0, C, rot=(0, math.pi / 2, 0))
bx('pc_lamp_badge', .07, .022, .012, 0, lamp_y + .002, lamp_z + .056, CHR, .005, 3)
for s in (-1, 1): bx('pc_lamp_rib', .004, .1, .115, s * .17, lamp_y, lamp_z, SIL, .002, 1)
# ---- 上パネル・リールパネル・下パネルのメッキ縁（パネルの絵は JS）
frame('pc_frame_top', 0, .72, .48, .12, .012, .022, -.008, CHR)
frame('pc_frame_reel', 0, .53, .5, .25, .012, .022, -.008, CHR)
frame('pc_frame_low', 0, .25, .48, .2, .012, .022, -.008, CHR)
bx('pc_sep_top', W - .03, .016, .03, 0, .644, -.005, SIL, .006, 2)
# リール窓のメッキ縁（窓：中心 (0, .55)、幅 .281、高さ .142）
frame('pc_frame_window', 0, .5501, .2812, .1416, .007, .012, .008, CHR, .002)
# ---- 操作部：銀のせり出し・黒い帯・ボタン受け
bx('pc_deck_top', W - .02, .016, .12, 0, .434, .04, SIL, .006, 3)
bx('pc_deck_lip', W - .02, .02, .02, 0, .426, .102, CHR, .008, 3)
bx('pc_deck_band', W - .02, .05, .11, 0, .393, .045, BLK, .006, 3)
bx('pc_deck_line', W - .02, .004, .004, 0, .369, .101, CHR, .001, 1)
for x in (-.058, 0, .058):
    torus('pc_cup', .021, .0035, P3(x, .398, .1), CHR, C, rot=(math.pi / 2, 0, 0))
    cyl('pc_cup_back', .019, .006, P3(x, .398, .097), DRK, 28, 0, C, rot=(math.pi / 2, 0, 0))
cyl('pc_key', .011, .01, P3(.235, .395, .1), CHR, 24, .002, C, rot=(math.pi / 2, 0, 0))
bx('pc_key_slot', .0018, .012, .002, .235, .395, .106, BLK, 0, 1)
for s in (-1, 1): sphere('pc_bolt', .006, P3(s * .255, .41, .101), CHR, C, 12)
bx('pc_insert', .05, .018, .03, .2, .446, .05, CHR, .006, 3)
bx('pc_insert_slot', .03, .003, .005, .2, .455, .055, BLK, 0, 1)
# ---- 下皿：灰色の台、メダルの受け皿（メッキ）、左右の丸いスピーカー、灰皿
bx('pc_base', W, .14, .16, 0, .07, .0, DRK, .012, 3)
bx('pc_base_top', W, .012, .17, 0, .14, .005, SIL, .004, 2)
bx('pc_tray', .22, .06, .09, 0, .06, .07, CHR, .015, 4)
bx('pc_tray_in', .19, .04, .07, 0, .07, .08, BLK, .01, 3)
bx('pc_chute', .05, .035, .02, 0, .115, .075, BLK, .006, 2)
for s in (-1, 1):
    cyl('pc_spk', .045, .006, P3(s * .175, .075, .081), GRILL, 40, 0, C, rot=(math.pi / 2, 0, 0))
    torus('pc_spk_ring', .046, .004, P3(s * .175, .075, .082), CHR, C, rot=(math.pi / 2, 0, 0))
bx('pc_ash', .07, .025, .05, -.21, .125, .085, SIL, .008, 3)
bx('pc_ash_in', .056, .015, .04, -.21, .132, .088, BLK, .006, 2)

# ---- 材質ごとに 1 つのメッシュにまとめる（台がたくさん並ぶので、描く回数を減らす）
bpy.ops.object.select_all(action='DESELECT')
kids = [o for o in C.children if o.type == 'MESH']
for o in kids:
    if o.data.users > 1: o.data = o.data.copy()
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.select_set(False)
bym = {}
for o in kids: bym.setdefault(o.data.materials[0].name, []).append(o)
for name, objs in bym.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = 'pc_' + name.replace('pc_', '') + '_m'
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath=outdir + '/props11.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)
print('exported', len(C.children))
