"""実戦タワー 将棋の道具（Blender）→ props8.glb
本榧の足つき盤（6寸・くちなし形の脚・へそ）、柘植の駒（5つの大きさ・面取り・駒尻が厚い五角形）、駒台、駒箱、座布団
単位はメートル（実物大）。盤の上面は sb_top（JS で木目と盤の目を描く）。
駒は表 pc_front・裏 pc_back・まわり pc_side の3つの面を持つ（JS で文字を描く）。駒の向き：+Y が玉の向いている方（先手から見て奥）"""
import sys, math
exec(open('/home/claude/props_lib.py').read())
outdir = sys.argv[-1]
random.seed(41)

KAYA = mat('sb_kaya', srgb('e2b766'), .42, 0, .5)
TOP = mat('sb_top', srgb('ffffff'), .38, 0, .5)
LEGM = mat('sb_leg', srgb('cf9f52'), .45, 0, .4)
LACQ = mat('sb_lacquer', srgb('1e1008'), .22, 0, .8)
DAI = mat('sb_dai', srgb('b07a3c'), .4, 0, .5)
BOXW = mat('sb_box', srgb('a26a34'), .4, 0, .5)
CLOTH = mat('sb_zabuton', srgb('6e1a22'), .85)
CLOTH2 = mat('sb_zabuton_trim', srgb('2a1e34'), .8)

# ================= 盤 =================
BW, BD, BH = .333, .364, .182      # 1尺1寸 × 1尺2寸 × 6寸
LEG = .095
R = empty('sb_board')
cube('sb_body', (BW, BD, BH - .002), (0, 0, LEG + BH / 2 - .001), KAYA, .004, 3, R)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, LEG + BH + .0002))
tp = bpy.context.active_object; tp.name = 'sb_top'; tp.scale = (BW - .004, BD - .004, 1); bpy.ops.object.transform_apply(scale=True); tp.data.materials.append(TOP); tp.parent = R
# くちなしの脚（4本）
prof = [(0, 0), (.018, 0), (.03, .008), (.036, .022), (.038, .04), (.034, .058), (.026, .07), (.02, .078), (.026, .086), (.03, .092), (.03, .095), (0, .095)]
for sx in (-1, 1):
    for sy in (-1, 1):
        lathe('sb_leg', prof, LEGM, (sx * (BW / 2 - .055), sy * (BD / 2 - .06), 0), R, 28)

# ================= 駒（5つの大きさ）=================
# (名前, 幅, 長さ, 厚さ) 実物：王将 29×33×9mm … 歩兵 23×27×7mm
SIZES = [('pc_8', .029, .033, .0092), ('pc_7', .0275, .0315, .0088), ('pc_5', .026, .030, .0084), ('pc_3', .0245, .0285, .0080), ('pc_1', .0230, .0270, .0075)]
def piece(name, w, L, h):
    """五角形：底辺 w、肩（L*0.66）で少しすぼまり、先端は尖る。駒尻（-Y）が厚く、先が薄い"""
    sh = L * .66
    outline = [(-w / 2, -L / 2), (w / 2, -L / 2), (w * .42, -L / 2 + sh), (0, L / 2), (-w * .42, -L / 2 + sh)]
    bm = bmesh.new()
    def th(y): return h * (1 - .28 * (y + L / 2) / L)   # 先にいくほど薄い
    bot = [bm.verts.new((x, y, 0)) for x, y in outline]
    top = [bm.verts.new((x, y, th(y))) for x, y in outline]
    fb = bm.faces.new(list(reversed(bot))); ft = bm.faces.new(top)
    for i in range(5):
        j = (i + 1) % 5; bm.faces.new((bot[i], bot[j], top[j], top[i]))
    bm.normal_update()
    # 面取り（角を丸く）
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.0007, segments=2, profile=.6, affect='EDGES')
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for m in (mat('pc_front', srgb('ffffff'), .42, 0, .45), mat('pc_back', srgb('ffffff'), .42, 0, .45), mat('pc_side', srgb('e6c07a'), .45, 0, .4)): me.materials.append(m)
    # UV：表は上から、裏は下から（左右反転して）平行投影。まわりは木目用
    uvl = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        n = p.normal
        p.material_index = 0 if n.z > .7 else 1 if n.z < -.7 else 2
        for li in p.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            u, vv = (v.x / w + .5), (v.y / L + .5)
            if p.material_index == 1: u = 1 - u
            if p.material_index == 2: u, vv = (v.x + v.y) / (w + L) + .5, v.z / h
            uvl.data[li].uv = (u, vv)
        p.use_smooth = p.material_index == 2
    return o
for nm, w, L, h in SIZES:
    o = piece(nm, w, L, h); o.location = (.5 + SIZES.index((nm, w, L, h)) * .05, 0, 0)

# ================= 駒台（2つ置くので1つ作る）=================
D = empty('sb_komadai')
cube('sd_top', (.17, .17, .012), (0, 0, .232), DAI, .002, 2, D)
for (x, y, w, d) in [(0, .081, .17, .008), (0, -.081, .17, .008), (.081, 0, .008, .17), (-.081, 0, .008, .17)]:
    cube('sd_rim', (w, d, .006), (x, y, .241), DAI, .0015, 2, D)
cube('sd_skirt', (.15, .15, .03), (0, 0, .212), DAI, .002, 2, D)
for sx in (-1, 1):
    for sy in (-1, 1):
        lp = [(0, 0), (.012, 0), (.009, .02), (.008, .1), (.010, .17), (.013, .197), (0, .197)]
        lathe('sd_leg', lp, DAI, (sx * .06, sy * .06, 0), D, 16)
cube('sd_base', (.16, .16, .01), (0, 0, .005), DAI, .002, 2, D)

# ================= 駒箱 =================
K = empty('sb_komabako')
cube('sk_box', (.115, .07, .04), (0, 0, .02), BOXW, .003, 2, K)
cube('sk_lid', (.12, .075, .012), (.01, .012, .046), BOXW, .003, 2, K).rotation_euler = (0, 0, .12)

# ================= 座布団（八端判）=================
Z = empty('sb_zabuton')
cube('sz_cushion', (.55, .59, .07), (0, 0, .035), CLOTH, .03, 4, Z, 1)
for (x, y) in [(.26, .28), (-.26, .28), (.26, -.28), (-.26, -.28)]:
    sphere('sz_tassel', .012, (x, y, .05), CLOTH2, Z, 10)
sphere('sz_button', .01, (0, 0, .072), CLOTH2, Z, 10, (1, 1, .5))

bpy.ops.export_scene.gltf(filepath=outdir + '/props8.glb', export_format='GLB', export_apply=True, export_cameras=False, export_lights=False)
print('exported props8')
