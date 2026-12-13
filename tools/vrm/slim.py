# VRM0 を軽くする：使わない表情（モーフ）を外し、テクスチャを 1024px 以下・不透明は JPEG に
import sys, struct, json, io
from PIL import Image
KEEP = {'Fcl_EYE_Close', 'Fcl_ALL_Joy'}
src, dst = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read()
L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L])
binoff = 20 + L + 8; BIN = b[binoff:binoff + struct.unpack('<I', b[20 + L:24 + L])[0]]
bv, acc = j['bufferViews'], j['accessors']
def view(i): v = bv[i]; o = v.get('byteOffset', 0); return BIN[o:o + v['byteLength']]
# --- モーフ ---
remap = {}
for mi, m in enumerate(j['meshes']):
    names = (m.get('extras') or {}).get('targetNames')
    if not names: names = (m['primitives'][0].get('extras') or {}).get('targetNames')
    if not names: continue
    keep = [k for k, n in enumerate(names) if n in KEEP]
    remap[mi] = {o: n for n, o in enumerate(keep)}
    for p in m['primitives']:
        if 'targets' in p: p['targets'] = [p['targets'][k] for k in keep]
        if p.get('extras', {}).get('targetNames'): p['extras']['targetNames'] = [names[k] for k in keep]
    if m.get('extras', {}).get('targetNames'): m['extras']['targetNames'] = [names[k] for k in keep]
    if 'weights' in m: m['weights'] = [m['weights'][k] for k in keep]
V = j['extensions']['VRM']
for g in V.get('blendShapeMaster', {}).get('blendShapeGroups', []):
    g['binds'] = [dict(x, index=remap[x['mesh']][x['index']]) for x in g.get('binds', []) if x['mesh'] in remap and x['index'] in remap[x['mesh']]]
# --- 画像 ---
newimg = {}
for ii, im in enumerate(j['images']):
    raw = view(im['bufferView']); pic = Image.open(io.BytesIO(raw)); pic.load()
    lim = 128 if im.get('name') == 'Thumbnail' else 1024
    if max(pic.size) > lim: pic = pic.resize((max(1, pic.width * lim // max(pic.size)), max(1, pic.height * lim // max(pic.size))), Image.LANCZOS)
    alpha = pic.mode in ('RGBA', 'LA', 'P') and pic.convert('RGBA').getextrema()[3][0] < 250
    out = io.BytesIO()
    if alpha: pic.convert('RGBA').save(out, 'PNG', optimize=True); mt = 'image/png'
    else: pic.convert('RGB').save(out, 'JPEG', quality=86); mt = 'image/jpeg'
    data = out.getvalue()
    if len(data) >= len(raw): data, mt = raw, im.get('mimeType', 'image/png')
    newimg[ii] = data; im['mimeType'] = mt
# --- 使われている bufferView だけ詰め直す ---
used = set()
for a in acc:
    if 'bufferView' in a: pass
def mark_acc(i): used.add(i)
uacc = set()
for m in j['meshes']:
    for p in m['primitives']:
        uacc.update(p['attributes'].values()); 
        if 'indices' in p: uacc.add(p['indices'])
        for t in p.get('targets', []): uacc.update(t.values())
for s in j.get('skins', []):
    if 'inverseBindMatrices' in s: uacc.add(s['inverseBindMatrices'])
for an in j.get('animations', []):
    for sm in an['samplers']: uacc.update([sm['input'], sm['output']])
amap = {}; nacc = []
for i in sorted(uacc): amap[i] = len(nacc); nacc.append(acc[i])
uview = sorted({a['bufferView'] for a in nacc if 'bufferView' in a} | {im['bufferView'] for im in j['images']})
vmap = {}; nbv = []; out = bytearray()
for i in uview:
    data = newimg[[k for k, im in enumerate(j['images']) if im['bufferView'] == i][0]] if any(im['bufferView'] == i for im in j['images']) else view(i)
    while len(out) % 4: out.append(0)
    v = dict(bv[i]); v['byteOffset'] = len(out); v['byteLength'] = len(data); v['buffer'] = 0
    vmap[i] = len(nbv); nbv.append(v); out += data
for a in nacc:
    if 'bufferView' in a: a['bufferView'] = vmap[a['bufferView']]
    if 'sparse' in a: raise SystemExit('sparse not handled')
for im in j['images']: im['bufferView'] = vmap[im['bufferView']]
for m in j['meshes']:
    for p in m['primitives']:
        p['attributes'] = {k: amap[v] for k, v in p['attributes'].items()}
        if 'indices' in p: p['indices'] = amap[p['indices']]
        if 'targets' in p: p['targets'] = [{k: amap[v] for k, v in t.items()} for t in p['targets']]
for s in j.get('skins', []):
    if 'inverseBindMatrices' in s: s['inverseBindMatrices'] = amap[s['inverseBindMatrices']]
for an in j.get('animations', []):
    for sm in an['samplers']: sm['input'] = amap[sm['input']]; sm['output'] = amap[sm['output']]
j['accessors'] = nacc; j['bufferViews'] = nbv
while len(out) % 4: out.append(0)
j['buffers'] = [{'byteLength': len(out)}]
js = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out)
open(dst, 'wb').write(glb)
print(dst, len(b) // 1024, '->', len(glb) // 1024, 'KB')
