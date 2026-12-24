import json,struct,io
from PIL import Image,ImageDraw
sheet=[];seen={}
for f in ['isle','fort','canal','row']:
    b=open(f'/home/claude/g4/stages/{f}.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); off=20+n+8
    def img(t):
        T=j['textures'][t]; s=T.get('source',T.get('extensions',{}).get('EXT_texture_webp',{}).get('source')); bv=j['bufferViews'][j['images'][s]['bufferView']]; o=off+bv.get('byteOffset',0); return b[o:o+bv['byteLength']]
    for m in j['materials']:
        p=m.get('pbrMetallicRoughness',{}); 
        if 'baseColorTexture' not in p: continue
        d={'c':img(p['baseColorTexture']['index'])}
        if 'metallicRoughnessTexture' in p: d['r']=img(p['metallicRoughnessTexture']['index'])
        if 'normalTexture' in m: d['n']=img(m['normalTexture']['index'])
        k=(m['name'],d['c'][:4000])
        if k in seen: continue
        nm=m['name']; 
        while nm in seen.values(): nm+='_'
        seen[k]=nm
        for q,v in d.items(): open(f'tex/{nm}_{q}.webp','wb').write(v)
        sheet.append((f,nm,Image.open(io.BytesIO(d['c'])),''.join(d)))
W=10; im=Image.new('RGB',(W*190,(len(sheet)//W+1)*210),(90,90,90)); d=ImageDraw.Draw(im)
for i,(f,nm,t,q) in enumerate(sheet):
    x,y=i%W*190,i//W*210; r=t.convert('RGBA').resize((186,186)); im.paste(r,(x,y),r); d.text((x+3,y+190),f'{f}:{nm} {t.size[0]} {q}',fill=(255,255,255))
im.save('/tmp/texs.jpg',quality=88); print(len(sheet))
