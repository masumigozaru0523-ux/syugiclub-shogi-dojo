# ナワバリバトル用ステージ「しおまち市場」を作る（オリジナルの配置）
# 長さ約100m・幅約32m の細長い桟橋の市場。点対称(x,z)->(-x,-z)。ピンク陣地 x<0、みどり陣地 x>0。
# 出力: turf.glb（見た目のメッシュ + 当たり判定 turf_col）と、上から見た図 map.png
import json, struct, math, random, subprocess, io
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

random.seed(7)
DECK = 1.2   # 桟橋の床の高さ（海面0）

boxes = []   # dict(a=(x0,y0,z0), b=(x1,y1,z1), mat, col=(r,g,b), solid, ao)
wedges = []  # 坂: dict(a,b, up='+x'|'-x'|'+z'|'-z', mat, col)
tris = []    # 旗などの三角形: (p0,p1,p2, mat, col)

def box(x0, x1, y0, y1, z0, z1, mat, col=(1, 1, 1), solid=True, ao=True, mirror=True):
    b = dict(a=(min(x0, x1), y0, min(z0, z1)), b=(max(x0, x1), y1, max(z0, z1)), mat=mat, col=col, solid=solid, ao=ao)
    boxes.append(b)
    if mirror:
        boxes.append(dict(b, a=(-b['b'][0], y0, -b['b'][2]), b=(-b['a'][0], y1, -b['a'][2])))

def wedge(x0, x1, y0, y1, z0, z1, up, mat, col=(1, 1, 1), mirror=True):
    w = dict(a=(min(x0, x1), y0, min(z0, z1)), b=(max(x0, x1), y1, max(z0, z1)), up=up, mat=mat, col=col)
    wedges.append(w)
    if mirror:
        flip = {'+x': '-x', '-x': '+x', '+z': '-z', '-z': '+z'}[up]
        wedges.append(dict(w, a=(-w['b'][0], y0, -w['b'][2]), b=(-w['a'][0], y1, -w['a'][2]), up=flip))

def tint(c, j=.06):
    return tuple(max(0, min(1.2, v * (1 + random.uniform(-j, j)))) for v in c)

CONC = (1, .97, .92); WOOD = (1, 1, 1); STEEL = (1, 1, 1)
# ---------------- 床（桟橋） ----------------
def deck(x0, x1, z0, z1, mat='conc', col=CONC, mirror=True):
    box(x0, x1, .3, DECK, z0, z1, mat, col, mirror=mirror)
# 陣地まわり
deck(-53, -40, -10, 10)
deck(-40, -26, -13, 13)
deck(-26, -14, -16, -7)          # 入り江の手前（南）
deck(-26, -14, -3, 16)           # 入り江の手前（北）
deck(-34, -26, 13, 17)           # 北の張り出し（裏道）
deck(-14, 0, -14, 14)            # 中央（反対側は点対称で埋まる）
# 入り江にかかる板の橋（細い・低い）
box(-21.5, -18.5, DECK - .25, DECK, -7, -3, 'wood', (.95, .9, .85))
# 陣地の高台（スタート地点）
box(-53, -45, DECK, 4.0, -6.5, 6.5, 'block', (.82, .84, .88))
wedge(-45, -40.5, DECK, 4.0, -3.2, 3.2, '-x', 'block', (.82, .84, .88))      # 前へ下りる坂
box(-53, -45, 4.0, 4.6, -6.6, -6.4, 'steel', STEEL, solid=True)               # 手すり
box(-53, -45, 4.0, 4.6, 6.4, 6.6, 'steel', STEEL, solid=True)
# ---------------- 高台 ----------------
# 北西の高台（自陣寄り）: 坂で中央側へ下りる
box(-31, -23, DECK, 3.6, 5, 12, 'block', (.84, .82, .78))
wedge(-23, -18.5, DECK, 3.6, 6, 10, '-x', 'block', (.84, .82, .78))
# 南の低い段（木箱を積んだ荷さばき場）
box(-19, -14.5, DECK, 2.5, -14, -9.5, 'conc', CONC)
wedge(-14.5, -11.5, DECK, 2.5, -13.5, -10, '-x', 'conc', CONC)
# 中央の台（時計台のある広場）: 東西から坂
box(-2.6, 2.6, DECK, 3.0, -2.6, 2.6, 'block', (.9, .86, .8), mirror=False)
wedge(-6.8, -2.6, DECK, 3.0, -1.6, 1.6, '+x', 'block', (.9, .86, .8))
# 時計台の柱と屋根（上に乗れない高さ）
box(-.35, .35, 3.0, 6.6, -.35, .35, 'steel', STEEL, mirror=False)
box(-1.3, 1.3, 6.6, 7.4, -1.3, 1.3, 'roof', (1, .55, .35), mirror=False, solid=True)
# コンテナ（壁塗りで登れる）
box(-12.5, -6.5, DECK, 3.6, 8.5, 11, 'paint', (.25, .55, .85))
box(-12.5, -6.5, DECK, 3.6, 11, 13.5, 'paint', (.95, .55, .2))
box(-35, -29, DECK, 3.6, -12.5, -10, 'paint', (.3, .7, .45))
# ---------------- 屋台（市場のカウンター） ----------------
def stall(cx, cz, along_x, col):
    w, d = (3.0, 1.1) if along_x else (1.1, 3.0)
    box(cx - w / 2, cx + w / 2, DECK, DECK + 1.05, cz - d / 2, cz + d / 2, 'wood', (1, .92, .8))
    box(cx - w / 2 - .05, cx + w / 2 + .05, DECK + 1.05, DECK + 1.15, cz - d / 2 - .05, cz + d / 2 + .05, 'roof', (.95, .95, .95))
    # 柱と日よけ（日よけは通り抜けられる布）
    for sx in (-1, 1):
        for sz in (-1, 1):
            px, pz = cx + sx * (w / 2 - .08), cz + sz * (d / 2 + .5 if along_x else d / 2 - .08)
            if not along_x: px = cx + sx * (w / 2 + .5)
            box(px - .06, px + .06, DECK, DECK + 2.7, pz - .06, pz + .06, 'steel', STEEL, solid=False)
    aw = 1.3
    if along_x:
        box(cx - w / 2 - .1, cx + w / 2 + .1, DECK + 2.6, DECK + 2.68, cz - d / 2 - aw, cz + d / 2 + aw, 'cloth', col, solid=False, ao=False)
    else:
        box(cx - w / 2 - aw, cx + w / 2 + aw, DECK + 2.6, DECK + 2.68, cz - d / 2 - .1, cz + d / 2 + .1, 'cloth', col, solid=False, ao=False)
    # 売り物の箱（魚・果物）
    for i in range(3):
        ox = (i - 1) * (.85 if along_x else 0); oz = (i - 1) * (.85 if not along_x else 0)
        c = random.choice([(.95, .35, .3), (.95, .8, .3), (.4, .75, .4), (.4, .6, .95)])
        box(cx + ox - .3, cx + ox + .3, DECK + 1.15, DECK + 1.4, cz + oz - .25, cz + oz + .25, 'plastic', c, solid=False, ao=False)
AW = [(.92, .25, .3), (.2, .55, .9), (.98, .75, .2), (.3, .7, .5)]
stall(-30.5, -4.5, False, AW[0])
stall(-36, 6.5, True, AW[1])
stall(-20, 2.5, True, AW[2])
stall(-9, -6.5, True, AW[3])
stall(-16.5, 12.5, False, AW[0])
stall(-4.5, 7.5, False, AW[1])
# ---------------- 木箱（身をかくす壁） ----------------
def crates(cx, cz, n, h=1):
    for i in range(n):
        x = cx + (i % 2) * 1.25 - .6; z = cz + (i // 2 % 2) * 1.25 - .6; y = DECK + (i // 4) * 1.2
        box(x - .6, x + .6, y, y + 1.2, z - .6, z + .6, 'wood_crate', tint((1, .95, .85), .1))
crates(-37.5, -6, 3); crates(-37.5, 7.5, 2); crates(-24, -12.5, 4); crates(-17, -11.5, 2)
crates(-11, 3.5, 3); crates(-27, 1, 2); crates(-6, -11.5, 4); crates(-15.5, -1, 1)
# 低い魚箱（しゃがむと隠れる）
for (x, z) in [(-33, 1), (-28.5, -8), (-13, 6.5), (-22, 13.5), (-8, -2.5), (-43, -8), (-43, 8.5)]:
    box(x - .9, x + .9, DECK, DECK + .55, z - .6, z + .6, 'wood', (.85, .92, 1.0))
# ---------------- 杭・柵・街灯・旗 ----------------
def piles(x0, x1, z0, z1, step=4):
    for x in np.arange(x0 + .5, x1, step):
        for z in (z0 + .3, z1 - .3):
            box(x - .25, x + .25, -3, .35, z - .25, z + .25, 'wood', (.6, .55, .5), solid=False, ao=False)
piles(-53, -40, -10, 10); piles(-40, -26, -13, 13); piles(-26, -14, -16, -7); piles(-26, -14, -3, 16); piles(-14, 0, -14, 14); piles(-34, -26, 13, 17)
poles = [(-40, -13), (-26, -13), (-14, -14), (-40, 13), (-26, 16), (-14, 14), (-52, -10), (-52, 10)]
for (x, z) in poles:
    box(x - .1, x + .1, DECK, DECK + 5.2, z - .1, z + .1, 'steel', STEEL, solid=True)
    box(x - .35, x + .35, DECK + 5.0, DECK + 5.25, z - .35, z + .35, 'lamp', (1, .9, .7), solid=False, ao=False)
# 旗の列（ポールからポールへ）
def bunting(p, q, h):
    n = int(math.dist(p, q) / .7)
    for i in range(n):
        t0, t1 = i / n, (i + .8) / n
        a = (p[0] + (q[0] - p[0]) * t0, h - math.sin(t0 * math.pi) * .8, p[1] + (q[1] - p[1]) * t0)
        b = (p[0] + (q[0] - p[0]) * t1, h - math.sin(t1 * math.pi) * .8, p[1] + (q[1] - p[1]) * t1)
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .45, (a[2] + b[2]) / 2)
        c = AW[i % 4]
        for s in (1, -1):
            tris.append(((a, b, m) if s > 0 else (b, a, m), 'cloth', c))
            tris.append((((-a[0], a[1], -a[2]), (-b[0], b[1], -b[2]), (-m[0], m[1], -m[2])) if s > 0 else ((-b[0], b[1], -b[2]), (-a[0], a[1], -a[2]), (-m[0], m[1], -m[2])), 'cloth', c))
for (p, q) in [((-40, -13), (-26, -13)), ((-26, -13), (-14, -14)), ((-40, 13), (-26, 16)), ((-26, 16), (-14, 14)), ((-14, -14), (14, 14)), ((-14, 14), (14, -14))]:
    bunting(p, q, DECK + 5.0)
# ---------------- 頭上の鉄骨やぐらと看板（駅の構内のような雰囲気） ----------------
signs = []
def truss(x):
    for zz in (-17.8, 17.2):
        box(x - .3, x + .3, -2, 8.8, zz, zz + .6, 'steel', (.75, .78, .82), solid=True, ao=False)
    box(x - .25, x + .25, 8.2, 8.5, -17.8, 17.8, 'steel', (.75, .78, .82), solid=False, ao=False)
    box(x - .25, x + .25, 9.4, 9.7, -17.8, 17.8, 'steel', (.75, .78, .82), solid=False, ao=False)
    for zz in np.arange(-17, 17.6, 1.7):
        box(x - .08, x + .08, 8.5, 9.4, zz - .08, zz + .08, 'steel', (.75, .78, .82), solid=False, ao=False)
truss(-22)
SIGNS = [(-22, 0, 3.6, 1.0, 1, 0), (-22, -9, 3.2, .9, 3, 3), (-22, 9, 3.2, .9, 3, 3), (22, 0, 3.6, 1.0, 0, 2), (22, -9, 3.2, .9, 3, 3), (22, 9, 3.2, .9, 3, 3)]   # x, z, 幅, 高さ, +x向きの面の絵, -x向きの面の絵
for (x, z, w, h, pp, pm) in SIGNS:
    box(x - .03, x + .03, 7.4 + h / 2, 8.2, z - .02, z + .02, 'steel', (.6, .6, .6), solid=False, ao=False, mirror=False)
def sign_quad(x, y, z, w, h, panel, face):
    g = G('sign'); u0, v0 = (panel % 2) * .5, (panel // 2) * .5; base = len(g['p'])
    for (dz, dy, u, v) in ((-w / 2, -h / 2, 0, 1), (-w / 2, h / 2, 0, 0), (w / 2, h / 2, 1, 0), (w / 2, -h / 2, 1, 1)):
        g['p'].append(np.array((x, y + dy, z - dz * face), float)); g['n'].append((face, 0, 0)); g['uv'].append((u0 + (.03 + u * .94) * .5, v0 + (.30 + v * .40) * .5)); g['c'].append((1, 1, 1))
    g['i'] += [base, base + 1, base + 2, base, base + 2, base + 3]
def emit_signs():
    for (x, z, w, h, pp, pm) in SIGNS:
        sign_quad(x + .05, 7.4, z, w, h, pp, 1); sign_quad(x - .05, 7.4, z, w, h, pm, -1)

# ---------------- 遠くの景色（倉庫とクレーン、当たり判定なし） ----------------
for i in range(9):
    x = -70 + i * 17 + random.uniform(-3, 3); w = random.uniform(8, 14); h = random.uniform(6, 14)
    z0 = random.uniform(48, 58); box(x - w / 2, x + w / 2, -1, h, z0, z0 + random.uniform(8, 14), 'far_ware', tint((.62, .58, .55), .18), solid=False, ao=False)
for i in range(3):
    x = -50 + i * 45
    box(x - .6, x + .6, 0, 22, 44, 45.2, 'far_crane', (.85, .45, .2), solid=False, ao=False)
    box(x - 10, x + 4, 21, 22.2, 44, 45.2, 'far_crane', (.85, .45, .2), solid=False, ao=False)

# ================= メッシュ化 =================
MATS = {  # 名前: (テクスチャ, 1枚あたりの長さm, roughness, metalness, 両面)
    'conc': ('conc', 4, .85, 0, False), 'block': ('block', 3, .8, 0, False), 'wood': ('wood', 2.5, .8, 0, False), 'wood_crate': ('crate', 1.2, .8, 0, False),
    'paint': ('ribs', 2.4, .55, .25, False), 'roof': ('plain', 2, .7, 0, False), 'steel': ('plain', 2, .45, .6, False), 'plastic': ('plain', 1, .5, 0, False),
    'cloth': ('stripe', 1.3, .9, 0, True), 'lamp': ('plain', 1, .4, 0, False), 'far_ware': ('win', 6, .9, 0, False), 'sign': ('sign', 1, .7, 0, True), 'far_crane': ('plain', 4, .7, .3, False),
}
FACES = [  # 法線, 4隅（0/1 の組で a/b のどちらの値を使うか）
    ((1, 0, 0), [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)]), ((-1, 0, 0), [(0, 0, 1), (0, 1, 1), (0, 1, 0), (0, 0, 0)]),
    ((0, 1, 0), [(0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)]), ((0, -1, 0), [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)]),
    ((0, 0, 1), [(1, 0, 1), (1, 1, 1), (0, 1, 1), (0, 0, 1)]), ((0, 0, -1), [(0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)]),
]
geo = {}   # mat -> lists
def G(m):
    return geo.setdefault(m, dict(p=[], n=[], uv=[], c=[], i=[]))

def uv_of(p, n, s):
    ax = int(np.argmax(np.abs(n)))
    if ax == 0: return (p[2] / s, p[1] / s)
    if ax == 1: return (p[0] / s, p[2] / s)
    return (p[0] / s, p[1] / s)

def quad(m, corners, n, col, sub=1.0):
    """4隅の四角を sub m ごとに細かく分ける（あとで陰を頂点ごとに付けるため）"""
    g = G(m); c0, c1, c2, c3 = [np.array(c, float) for c in corners]
    nu = max(1, int(math.ceil(np.linalg.norm(c3 - c0) / sub))); nv = max(1, int(math.ceil(np.linalg.norm(c1 - c0) / sub)))
    if m.startswith('far') or m in ('cloth', 'lamp', 'plastic'): nu = nv = 1
    s = MATS[m][1]; base = len(g['p'])
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv
            p = c0 + (c3 - c0) * u + (c1 - c0) * v + ((c2 - c1) - (c3 - c0)) * u * v
            g['p'].append(p); g['n'].append(n); g['uv'].append(uv_of(p, n, s)); g['c'].append(col)
    for j in range(nv):
        for i in range(nu):
            a = base + j * (nu + 1) + i; b = a + 1; c = a + nu + 1; d = c + 1
            g['i'] += [a, c, b, b, c, d]

for b in boxes:
    a, bb = b['a'], b['b']
    for n, cs in FACES:
        if n[1] == -1 and a[1] <= DECK + .01 and b['mat'] not in ('cloth', 'roof', 'lamp'): continue   # 床に乗っている箱の底は描かない
        if n[1] == -1 and a[1] < 0: continue
        corners = [tuple(bb[k] if f[k] else a[k] for k in range(3)) for f in cs]
        quad(b['mat'], corners, n, b['col'])
for w in wedges:
    (x0, y0, z0), (x1, y1, z1) = w['a'], w['b']; up = w['up']; m = w['mat']; c = w['col']
    if up in ('+x', '-x'):
        hi = x1 if up == '+x' else x0; lo = x0 if up == '+x' else x1
        P = lambda x, z, top: (x, (y1 if x == hi else y0) if top else y0, z)
        top = [(lo, y0, z0), (hi, y1, z0), (hi, y1, z1), (lo, y0, z1)] if up == '+x' else [(hi, y1, z1), (lo, y0, z1), (lo, y0, z0), (hi, y1, z0)]
        L = math.hypot(x1 - x0, y1 - y0); nx = -(y1 - y0) / L * (1 if up == '+x' else -1); ny = (x1 - x0) / L
        # 上面
        tq = [(lo, y0, z0), (lo, y0, z1), (hi, y1, z1), (hi, y1, z0)] if up == '+x' else [(lo, y0, z1), (lo, y0, z0), (hi, y1, z0), (hi, y1, z1)]
        quad(m, tq, (nx, ny, 0), c)
        # 高い側の壁と横の三角
        quad(m, [(hi, y0, z0 if up == '+x' else z1), (hi, y1, z0 if up == '+x' else z1), (hi, y1, z1 if up == '+x' else z0), (hi, y0, z1 if up == '+x' else z0)], (1 if up == '+x' else -1, 0, 0), c)
        for zz, nz in ((z0, -1), (z1, 1)):
            g = G(m); base = len(g['p']); pts = [(lo, y0, zz), (hi, y0, zz), (hi, y1, zz)]
            for p in pts: g['p'].append(np.array(p, float)); g['n'].append((0, 0, nz)); g['uv'].append(uv_of(p, (0, 0, 1), MATS[m][1])); g['c'].append(c)
            g['i'] += [base, base + 1, base + 2] if (nz > 0) == (up == '+x') else [base, base + 2, base + 1]
    else:
        raise SystemExit('z向きの坂は未対応')
for (pts, m, c) in tris:
    g = G(m); base = len(g['p']); p0, p1, p2 = [np.array(p, float) for p in pts]; n = np.cross(p1 - p0, p2 - p0); n = n / (np.linalg.norm(n) or 1)
    for p in (p0, p1, p2): g['p'].append(p); g['n'].append(tuple(n)); g['uv'].append((.5, .5)); g['c'].append(c)
    g['i'] += [base, base + 1, base + 2]

emit_signs()
# 三角形の向きを法線に合わせる（裏返りを直す）
for m, g in geo.items():
    P = np.array(g['p']); N = np.array(g['n'], float); I = np.array(g['i']).reshape(-1, 3)
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); bad = (fn * N[I[:, 0]]).sum(1) < 0
    I[bad] = I[bad][:, [0, 2, 1]]; g['i'] = I.reshape(-1).tolist()

# ---------------- 陰（AO）を焼く ----------------
occ = [b for b in boxes if b['ao'] and b['solid']] + [dict(a=w['a'], b=(w['b'][0], (w['a'][1] + w['b'][1]) / 2, w['b'][2])) for w in wedges]
allv = []; owners = []
for m, g in geo.items():
    if m.startswith('far') or m in ('cloth', 'lamp'): continue
    for k in range(len(g['p'])): allv.append(list(g['p'][k]) + list(g['n'][k])); owners.append((m, k))
with open('/tmp/ao_in.bin', 'wb') as f:
    f.write(struct.pack('<ii', len(occ), len(allv)))
    f.write(np.array([list(b['a']) + list(b['b']) for b in occ], np.float32).tobytes()); f.write(np.array(allv, np.float32).tobytes())
subprocess.run(['./ao', '/tmp/ao_in.bin', '/tmp/ao_out.bin'], check=True)
aov = np.fromfile('/tmp/ao_out.bin', np.float32)
for m, g in geo.items(): g['gi'] = [None] * len(g['p'])
for (m, k), a in zip(owners, np.clip(aov, 0, 1)):
    n = G(m)['n'][k]; up = .5 + .5 * n[1]
    lv = (.16 + .84 * a ** 1.3) * (.9 + .1 * up)
    G(m)['gi'][k] = (.50 * lv, .52 * lv, .55 * lv)
for m, g in geo.items():
    g['gi'] = [x if x is not None else (.48, .50, .53) for x in g['gi']]

# ---------------- 模様（テクスチャ） ----------------
def noise(sz, sc, seed):
    r = np.random.default_rng(seed); n = np.zeros((sz, sz))
    for o in range(4):
        k = max(1, sz // (sc * 2 ** o)); a = r.random((k + 1, k + 1)); n += np.array(Image.fromarray((a * 255).astype(np.uint8)).resize((sz, sz), Image.BICUBIC)) / 255 / 2 ** o
    return n / n.max()
def tex(kind):
    S = 256; im = Image.new('RGB', (S, S)); d = ImageDraw.Draw(im); N = noise(S, 8, hash(kind) % 999)
    if kind == 'conc':
        a = (138 + N * 34).astype(np.uint8); im = Image.fromarray(np.stack([a, (a * .97).astype(np.uint8), (a * .93).astype(np.uint8)], -1)); d = ImageDraw.Draw(im)
        for k in (0, 128): d.line([(k, 0), (k, S)], (98, 94, 88), 2); d.line([(0, k), (S, k)], (98, 94, 88), 2)
    elif kind == 'block':
        a = (160 + N * 26).astype(np.uint8); im = Image.fromarray(np.stack([a, a, (a * .96).astype(np.uint8)], -1)); d = ImageDraw.Draw(im)
        for k in range(0, S, 64): d.line([(0, k), (S, k)], (118, 118, 114), 2)
        for k in range(0, S, 128): d.line([(k, 0), (k, S)], (118, 118, 114), 2)
    elif kind in ('wood', 'crate'):
        base = np.array([150, 104, 62])
        stripes = (np.sin(np.linspace(0, 40, S))[None, :] * .06 + N * .25 + .8)
        arr = (base[None, None, :] * stripes[:, :, None]).clip(0, 255).astype(np.uint8); im = Image.fromarray(arr); d = ImageDraw.Draw(im)
        for k in range(0, S, 51): d.line([(0, k), (S, k)], (80, 52, 30), 3)
        if kind == 'crate':
            d.rectangle([4, 4, S - 5, S - 5], outline=(90, 58, 32), width=18); d.line([(14, 14), (S - 14, S - 14)], (110, 72, 40), 16)
    elif kind == 'ribs':
        a = (210 + N * 30).astype(np.uint8); im = Image.fromarray(np.stack([a, a, a], -1)); d = ImageDraw.Draw(im)
        for k in range(0, S, 21): d.rectangle([k, 0, k + 7, S], fill=(170, 170, 170))
    elif kind == 'stripe':
        im = Image.new('RGB', (S, S), (245, 245, 245)); d = ImageDraw.Draw(im)
        for k in range(0, S, 64): d.rectangle([k, 0, k + 31, S], fill=(255, 255, 255))
        for k in range(32, S, 64): d.rectangle([k, 0, k + 31, S], fill=(205, 205, 205))
    elif kind == 'win':
        im = Image.new('RGB', (S, S), (200, 196, 190)); d = ImageDraw.Draw(im)
        for y in range(16, S, 64):
            for x in range(10, S, 42): d.rectangle([x, y, x + 24, y + 30], fill=(70, 86, 104) if (x + y) % 3 else (230, 210, 150))
    elif kind == 'sign':
        from PIL import ImageFont
        f = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc', 46); g = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc', 30)
        im = Image.new('RGB', (512, 512)); d = ImageDraw.Draw(im)
        cells = [((250, 190, 40), 'しおまち市場', '#2a1408'), ((255, 255, 255), 'ピンクの陣地', '#e0206e'), ((255, 255, 255), 'みどりの陣地', '#178a7e'), ((40, 52, 60), '鮮魚・青果', '#ffd25e')]
        for k, (bg, tx, fg) in enumerate(cells):
            x0, y0 = (k % 2) * 256, (k // 2) * 256; d.rectangle([x0, y0, x0 + 255, y0 + 255], fill=bg); d.rectangle([x0 + 8, y0 + 8, x0 + 247, y0 + 247], outline=fg, width=6)
            ff = f if len(tx) <= 5 else g; w = d.textlength(tx, font=ff); d.text((x0 + 128 - w / 2, y0 + 100), tx, font=ff, fill=fg)
        b = io.BytesIO(); im.save(b, 'PNG'); return b.getvalue()
    else:
        a = (228 + N * 22).astype(np.uint8); im = Image.fromarray(np.stack([a, a, a], -1))
    b = io.BytesIO(); im.save(b, 'PNG'); return b.getvalue()

# ---------------- GLB を書く ----------------
bin_ = bytearray(); bviews = []; accs = []
def add_buf(data, target=None):
    while len(bin_) % 4: bin_.append(0)
    off = len(bin_); bin_.extend(data); bv = dict(buffer=0, byteOffset=off, byteLength=len(data))
    if target: bv['target'] = target
    bviews.append(bv); return len(bviews) - 1
def add_acc(arr, ctype, typ, norm=False, minmax=False, target=34962):
    v = add_buf(arr.tobytes(), target); a = dict(bufferView=v, componentType=ctype, count=int(arr.shape[0]), type=typ)
    if norm: a['normalized'] = True
    if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a); return len(accs) - 1
images, textures, materials, meshes, nodes = [], [], [], [], []
texid = {}
for m, (t, s, r, mt, ds) in MATS.items():
    if m not in geo: continue
    if t not in texid:
        bv = add_buf(tex(t)); images.append(dict(bufferView=bv, mimeType='image/png')); textures.append(dict(source=len(images) - 1, sampler=0)); texid[t] = len(textures) - 1
    mat = dict(name=m.replace('far_', '') if not m.startswith('far') else 'far', pbrMetallicRoughness=dict(baseColorTexture=dict(index=texid[t]), roughnessFactor=r, metallicFactor=mt), doubleSided=ds)
    if m == 'lamp': mat['emissiveFactor'] = [1, .85, .6]
    materials.append(mat)
    g = geo[m]
    P = np.array(g['p'], np.float32); Nn = np.array(g['n'], np.float32); UV = np.array(g['uv'], np.float32)
    C = (np.clip(np.array([list(c) + [1] for c in g['c']]), 0, 1) * 255).astype(np.uint8)
    GI = (np.clip(np.array([list(x) + [1] for x in g['gi']]), 0, 1) * 255).astype(np.uint8)
    I = np.array(g['i'], np.uint32)
    attrs = dict(POSITION=add_acc(P, 5126, 'VEC3', minmax=True), NORMAL=add_acc(Nn, 5126, 'VEC3'), TEXCOORD_0=add_acc(UV, 5126, 'VEC2'), COLOR_0=add_acc(C, 5121, 'VEC4', norm=True), _GI=add_acc(GI, 5121, 'VEC4', norm=True))
    ia = add_acc(I, 5125, 'SCALAR', target=34963)
    meshes.append(dict(name=m, primitives=[dict(attributes=attrs, indices=ia, material=len(materials) - 1)]))
    nodes.append(dict(name=('far_' if m.startswith('far') else 'vis_') + m, mesh=len(meshes) - 1))
# 当たり判定（見えない）
cp, ci = [], []
def col_box(a, b):
    base = len(cp)
    for n, cs in FACES:
        k = len(cp)
        for f in cs: cp.append([b[q] if f[q] else a[q] for q in range(3)])
        ci.extend([k, k + 1, k + 2, k, k + 2, k + 3])
for b in boxes:
    if b['solid'] and not b['mat'].startswith('far'): col_box(b['a'], b['b'])
for w in wedges:
    (x0, y0, z0), (x1, y1, z1) = w['a'], w['b']; hi = x1 if w['up'] == '+x' else x0; lo = x0 if w['up'] == '+x' else x1
    pts = [(lo, y0, z0), (hi, y0, z0), (hi, y1, z0), (lo, y0, z1), (hi, y0, z1), (hi, y1, z1)]; k = len(cp); cp.extend(pts)
    ci.extend([k, k + 1, k + 2, k + 3, k + 5, k + 4, k, k + 2, k + 5, k, k + 5, k + 3, k + 1, k + 4, k + 5, k + 1, k + 5, k + 2, k, k + 3, k + 4, k, k + 4, k + 1])
materials.append(dict(name='col', pbrMetallicRoughness=dict(baseColorFactor=[1, 0, 1, 1])))
attrs = dict(POSITION=add_acc(np.array(cp, np.float32), 5126, 'VEC3', minmax=True))
meshes.append(dict(name='turf_col', primitives=[dict(attributes=attrs, indices=add_acc(np.array(ci, np.uint32), 5125, 'SCALAR', target=34963), material=len(materials) - 1)]))
nodes.append(dict(name='turf_col', mesh=len(meshes) - 1))
nodes.append(dict(name='turf_shiomachi', children=list(range(len(nodes)))))
gl = dict(asset=dict(version='2.0', generator='make_stage.py'), scene=0, scenes=[dict(nodes=[len(nodes) - 1])], nodes=nodes, meshes=meshes, materials=materials, textures=textures, images=images,
          samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], accessors=accs, bufferViews=bviews, buffers=[dict(byteLength=len(bin_))])
js = json.dumps(gl, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
while len(bin_) % 4: bin_.append(0)
out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
open('turf.glb', 'wb').write(out)
print('verts', sum(len(g['p']) for g in geo.values()), 'tris', sum(len(g['i']) for g in geo.values()) // 3, 'col tris', len(ci) // 3, 'bytes', len(out))

# ---------------- 上から見た図 ----------------
S = 8; W, H = 120 * S, 44 * S
im = Image.new('RGB', (W, H), (40, 90, 120)); d = ImageDraw.Draw(im)
def px(x, z): return ((x + 60) * S, (z + 22) * S)
for b in sorted([b for b in boxes if b['solid'] and not b['mat'].startswith('far')], key=lambda b: b['b'][1]):
    h = b['b'][1]; v = int(min(255, 90 + h * 32)); col = (v, v, v) if b['mat'] not in ('paint',) else (60, 120, v)
    if b['mat'] == 'wood_crate': col = (170, 120, 70)
    d.rectangle([*px(b['a'][0], b['a'][2]), *px(b['b'][0], b['b'][2])], fill=col, outline=(30, 30, 30))
for w in wedges:
    d.rectangle([*px(w['a'][0], w['a'][2]), *px(w['b'][0], w['b'][2])], fill=(200, 180, 120), outline=(30, 30, 30))
for x, c in ((-49, (255, 80, 160)), (49, (80, 200, 120))): d.ellipse([*px(x - 1.5, -1.5), *px(x + 1.5, 1.5)], fill=c)
im.save('map.png')
