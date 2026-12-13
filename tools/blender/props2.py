"""エレベーターのかご（内装）・パチスロ島の部品・遊技場のじゅうたん（Blenderで焼き込み）"""
import sys, math, random
exec(open('/home/claude/props_lib.py').read())
outdir = sys.argv[-1]
M['mirror'] = mat('mirror', srgb('dfe5ec'), .02, 1)
M['granite'] = mat('granite', srgb('2b2c30'), .25, 0, .5)
M['graniteL'] = mat('granite_light', srgb('8d8a84'), .3, 0, .4)
M['hair'] = mat('steel_hairline', srgb('b9bdc4'), .38, 1)
M['alu'] = mat('aluminium', srgb('a7abb2'), .45, 1)
lp = mat('light_panel', srgb('ffffff'), .5); b = lp.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, .97, .9, 1); b.inputs['Emission Strength'].default_value = 3.0
M['lightp'] = lp
M['btn'] = mat('button_white', srgb('eef0f3'), .25, 0, .8)
M['gray'] = mat('panel_gray', srgb('3a3d44'), .4, .3)

# ================= エレベーターのかご（原点：床の中心、扉は +Y） =================
CAR = empty('elevator_car')
W, Dp, H = 2.0, 2.0, 2.45
cube('car_floor', (W, Dp, .04), (0, 0, -.02), M['granite'], .002, parent=CAR)
cube('car_floor_inlay', (W - .3, Dp - .3, .004), (0, 0, .002), M['graniteL'], 0, parent=CAR)
cube('car_floor_inlay2', (W - .36, Dp - .36, .005), (0, 0, .0025), M['granite'], 0, parent=CAR)
# 側壁と奥の壁（ヘアラインのステンレスを3枚ずつ、継ぎ目つき）
for side in (-1, 1):
    for i in range(3):
        cube('car_wall_side', (.03, Dp / 3 - .01, H - .1), (side * (W / 2 + .015), -Dp / 2 + Dp / 6 + i * Dp / 3, H / 2), M['hair'], .004, parent=CAR)
    cube('car_kick', (.035, Dp, .1), (side * (W / 2 + .01), 0, .05), M['gray'], .003, parent=CAR)
for i in range(3):
    cube('car_wall_back_low', (W / 3 - .01, .03, 1.0), (-W / 2 + W / 6 + i * W / 3, -Dp / 2 - .015, .5), M['hair'], .004, parent=CAR)
cube('car_mirror', (W - .2, .01, 1.2), (0, -Dp / 2 + .002, 1.62), M['mirror'], 0, parent=CAR)
cube('car_mirror_frame', (W - .14, .02, 1.26), (0, -Dp / 2 - .004, 1.62), M['steel'], .004, parent=CAR)
cube('car_wall_back_top', (W, .03, .25), (0, -Dp / 2 - .015, H - .13), M['hair'], .004, parent=CAR)
# 手すり（左右と奥）
for side in (-1, 1):
    cyl('car_rail', .018, Dp - .4, (side * (W / 2 - .07), 0, .92), M['steel'], 20, rot=(math.pi / 2, 0, 0), parent=CAR)
    for y in (-Dp / 2 + .3, Dp / 2 - .3):
        cyl('car_rail_bracket', .01, .07, (side * (W / 2 - .035), y, .92), M['steel'], 12, rot=(0, math.pi / 2, 0), parent=CAR)
cyl('car_rail_back', .018, W - .4, (0, -Dp / 2 + .07, .92), M['steel'], 20, rot=(0, math.pi / 2, 0), parent=CAR)
# 前の壁（扉の左右・上）と三方枠
cube('car_front_L', (.45, .05, H), (-(W / 2 - .225), Dp / 2, H / 2), M['hair'], .004, parent=CAR)
cube('car_front_R', (.45, .05, H), (W / 2 - .225, Dp / 2, H / 2), M['hair'], .004, parent=CAR)
cube('car_front_T', (1.1, .05, H - 2.1), (0, Dp / 2, 2.1 + (H - 2.1) / 2), M['hair'], .004, parent=CAR)
cube('car_sill', (1.16, .14, .02), (0, Dp / 2 + .03, .01), M['alu'], .002, parent=CAR)
for k in range(3): cube('car_sill_groove', (1.14, .006, .004), (0, Dp / 2 + .0 + k * .03, .021), M['gray'], 0, parent=CAR)
for nm, x in (('car_doorL', -.275), ('car_doorR', .275)):
    d = cube(nm, (.55, .04, 2.1), (x, Dp / 2 + .045, 1.05), M['hair'], .004, parent=CAR)
# 天井：枠＋光る板＋ダウンライト
cube('car_ceiling', (W + .06, Dp + .06, .06), (0, 0, H + .03), M['steel'], .004, parent=CAR)
cube('car_light', (W - .5, Dp - .5, .02), (0, 0, H - .005), M['lightp'], .004, parent=CAR)
cube('car_light_frame', (W - .44, Dp - .44, .03), (0, 0, H - .0), M['steel'], .004, parent=CAR)
for x in (-.75, .75):
    for y in (-.75, .75):
        cyl('car_downlight', .05, .02, (x, y, H - .01), M['lightp'], 24, parent=CAR)
        torus('car_downlight_ring', .055, .008, (x, y, H - .012), M['steel'], CAR)
# 扉の上の階数表示（内側）
cube('car_ind_box', (.42, .03, .14), (0, Dp / 2 - .03, 2.25), M['black'], .006, parent=CAR)
# 操作盤（扉の右、内側を向く）
PX, PY = .72, Dp / 2 - .03
cube('car_panel', (.2, .015, 1.0), (PX, PY, 1.2), M['steel'], .006, parent=CAR)
cube('car_panel_disp', (.14, .01, .08), (PX, PY - .009, 1.64), M['black'], .003, parent=CAR)
for i, f in enumerate(['7F', '6F', '5F', '4F', '3F', '2F', '1F']):
    z = 1.53 - i * .085
    cyl('btn_' + f, .026, .016, (PX, PY - .012, z), M['btn'], 32, .003, rot=(math.pi / 2, 0, 0), parent=CAR)
    torus('btn_ring_' + f, .028, .004, (PX, PY - .009, z), M['steel'], CAR, rot=(math.pi / 2, 0, 0))
for j, nm in enumerate(['btn_open', 'btn_close']):
    cyl(nm, .022, .014, (PX - .045 + j * .09, PY - .012, .9), M['btn'], 28, .003, rot=(math.pi / 2, 0, 0), parent=CAR)
cyl('btn_alarm', .022, .014, (PX, PY - .012, .81), mat('alarm_yellow', srgb('f2c200'), .3), 28, .003, rot=(math.pi / 2, 0, 0), parent=CAR)
for k in range(4): cube('car_speaker', (.12, .012, .006), (PX, PY - .008, .76 - k * .014), M['gray'], 0, parent=CAR)
# 防犯カメラ
sphere('car_cam', .05, (-W / 2 + .12, -Dp / 2 + .12, H - .08), M['black'], CAR, 16, (1, 1, .7))

# ================= メダル貸機（サンド）：台と台の間に立つ細い機械 =================
SD = empty('sand')
cube('sand_body', (.1, .26, .56), (0, -.1, .28), M['gray'], .006, parent=SD)
cube('sand_face', (.094, .01, .5), (0, .03, .29), M['steel'], .003, parent=SD)
cube('sand_disp', (.07, .006, .05), (0, .037, .48), M['black'], .002, parent=SD)
cube('sand_bill', (.07, .02, .012), (0, .04, .38), M['black'], .002, parent=SD)
cube('sand_card', (.05, .02, .006), (0, .04, .33), M['black'], .001, parent=SD)
for z in (.27, .24): cyl('sand_btn', .009, .008, (0, .04, z), M['btn'], 16, rot=(math.pi / 2, 0, 0), parent=SD)
cyl('sand_nozzle', .015, .08, (0, .07, .12), M['steel'], 16, rot=(math.pi / 2.6, 0, 0), parent=SD)
cube('sand_lamp', (.08, .05, .03), (0, -.05, .575), mat('sand_lamp', srgb('29c46a'), .3), .006, parent=SD)

# ================= 島の端の飾り板（島端パネル）：face に絵を貼る =================
IE = empty('island_end')
cube('ie_frame', (1.04, .08, 2.06), (0, 0, 1.03), M['steel'], .02, parent=IE)
cube('ie_back', (1.0, .06, 2.0), (0, -.012, 1.03), M['black'], .01, parent=IE)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, .042, 1.1), rotation=(-math.pi / 2, 0, 0))
f = bpy.context.active_object; f.name = 'island_end_face'; f.scale = (.92, 1.7, 1); bpy.ops.object.transform_apply(scale=True); f.parent = IE; f.data.materials.append(M['white'])
cube('ie_base', (1.08, .12, .12), (0, 0, .06), M['gray'], .01, parent=IE)

# ================= 呼び出しランプ（台の上） =================
CL = empty('call_lamp')
cyl('cl_base', .045, .03, (0, 0, .015), M['gray'], 24, .004, CL)
lathe('cl_dome', [(0, .1), (.03, .095), (.04, .07), (.042, .03), (0, .03)], mat('dome_red', srgb('ff3030'), .15, 0, 1), (0, 0, 0), CL, 24)

for i, o in enumerate([CAR, SD, IE, CL]): o.location = (i * 3, 0, 0)
bpy.ops.export_scene.gltf(filepath=outdir + '/props2.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)

# ================= じゅうたんの模様を焼き込む（遊技場の床） =================
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.mesh.primitive_plane_add(size=2)
pl = bpy.context.active_object
cm = bpy.data.materials.new('carpet'); cm.use_nodes = True; nt = cm.node_tree; nt.nodes.clear()
N = lambda t: nt.nodes.new(t)
out = N('ShaderNodeOutputMaterial'); em = N('ShaderNodeEmission'); nt.links.new(em.outputs[0], out.inputs['Surface'])
tc = N('ShaderNodeTexCoord'); mp = N('ShaderNodeMapping'); nt.links.new(tc.outputs['UV'], mp.inputs[0]); mp.inputs['Scale'].default_value = (1, 1, 1)
# 斜めの格子（菱形）：回した座標で checker
mp2 = N('ShaderNodeMapping'); nt.links.new(tc.outputs['UV'], mp2.inputs[0]); mp2.inputs['Scale'].default_value = (4, 4, 1)
ck = N('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = 4.0; nt.links.new(mp.outputs[0], ck.inputs['Vector'])
ck.inputs['Color1'].default_value = (*srgb('16182e'), 1); ck.inputs['Color2'].default_value = (*srgb('1c1430'), 1)
# 金の細い線：UV×4 の小数部が端に近い所（格子の境目）
sep = N('ShaderNodeSeparateXYZ'); m4 = N('ShaderNodeVectorMath'); m4.operation = 'MULTIPLY'; m4.inputs[1].default_value = (4, 4, 1)
nt.links.new(tc.outputs['UV'], m4.inputs[0]); nt.links.new(m4.outputs[0], sep.inputs[0])
def edge(sock):
    fr = N('ShaderNodeMath'); fr.operation = 'FRACT'; nt.links.new(sock, fr.inputs[0])
    om = N('ShaderNodeMath'); om.operation = 'SUBTRACT'; om.inputs[0].default_value = 1; nt.links.new(fr.outputs[0], om.inputs[1])
    mn = N('ShaderNodeMath'); mn.operation = 'MINIMUM'; nt.links.new(fr.outputs[0], mn.inputs[0]); nt.links.new(om.outputs[0], mn.inputs[1])
    r = N('ShaderNodeMapRange'); nt.links.new(mn.outputs[0], r.inputs['Value']); r.inputs['From Min'].default_value = .018; r.inputs['From Max'].default_value = .01
    return r
ex, ey = edge(sep.outputs['X']), edge(sep.outputs['Y'])
mx = N('ShaderNodeMath'); mx.operation = 'MAXIMUM'; nt.links.new(ex.outputs[0], mx.inputs[0]); nt.links.new(ey.outputs[0], mx.inputs[1])
# 各マスの中央に菱形（ワインレッド）とその金の縁
vo = N('ShaderNodeTexVoronoi'); vo.feature = 'F1'; vo.distance = 'MANHATTAN'; vo.inputs['Scale'].default_value = 4; vo.inputs['Randomness'].default_value = 0; nt.links.new(tc.outputs['UV'], vo.inputs['Vector'])
vr = N('ShaderNodeMapRange'); nt.links.new(vo.outputs['Distance'], vr.inputs['Value']); vr.inputs['From Min'].default_value = .2; vr.inputs['From Max'].default_value = .19
vg = N('ShaderNodeMapRange'); nt.links.new(vo.outputs['Distance'], vg.inputs['Value']); vg.inputs['From Min'].default_value = .235; vg.inputs['From Max'].default_value = .225
vg2 = N('ShaderNodeMapRange'); nt.links.new(vo.outputs['Distance'], vg2.inputs['Value']); vg2.inputs['From Min'].default_value = .2; vg2.inputs['From Max'].default_value = .212
ring = N('ShaderNodeMath'); ring.operation = 'MULTIPLY'; nt.links.new(vg.outputs[0], ring.inputs[0]); nt.links.new(vg2.outputs[0], ring.inputs[1])
mix1 = N('ShaderNodeMix'); mix1.data_type = 'RGBA'; nt.links.new(vr.outputs[0], mix1.inputs['Factor']); nt.links.new(ck.outputs['Color'], mix1.inputs['A']); mix1.inputs['B'].default_value = (*srgb('5a1430'), 1)
gl = N('ShaderNodeMath'); gl.operation = 'MAXIMUM'; nt.links.new(mx.outputs[0], gl.inputs[0]); nt.links.new(ring.outputs[0], gl.inputs[1])
mix2 = N('ShaderNodeMix'); mix2.data_type = 'RGBA'; nt.links.new(gl.outputs[0], mix2.inputs['Factor']); nt.links.new(mix1.outputs['Result'], mix2.inputs['A']); mix2.inputs['B'].default_value = (*srgb('a8823a'), 1)
# 繊維のざらつき
nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 900; nt.links.new(tc.outputs['UV'], nz.inputs['Vector'])
nr = N('ShaderNodeMapRange'); nt.links.new(nz.outputs['Fac'], nr.inputs['Value']); nr.inputs['To Min'].default_value = .82; nr.inputs['To Max'].default_value = 1.12
mul = N('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1; nt.links.new(mix2.outputs['Result'], mul.inputs['A'])
cvt = N('ShaderNodeCombineColor'); [nt.links.new(nr.outputs[0], cvt.inputs[k]) for k in range(3)]; nt.links.new(cvt.outputs[0], mul.inputs['B'])
nt.links.new(mul.outputs['Result'], em.inputs['Color'])
img = bpy.data.images.new('slot_carpet', 1024, 1024)
it = N('ShaderNodeTexImage'); it.image = img; nt.nodes.active = it
pl.data.materials.append(cm)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.cycles.device = 'CPU'
bpy.ops.object.select_all(action='DESELECT'); pl.select_set(True); bpy.context.view_layer.objects.active = pl
bpy.ops.object.bake(type='EMIT', margin=0)
img.filepath_raw = outdir + '/slot_carpet.jpg'; img.file_format = 'JPEG'; img.save()
print('baked')
