import os,json,re
p='/home/claude/duel/js/main.js'; s=open(p).read(); src=open('/home/claude/duel2/kit.py').read(); i=src.index('KM = dict('); exec(src[i:src.index('\nTILE.update')])
ent=lambda v:[v[0],v[1],v[2],v[3],''.join(q for q in 'nr' if v[0] and v[0]!='window' and os.path.exists(f'/home/claude/duel2/dtex/{v[0]}_{q}.webp'))]
s=re.sub(r"KM = \{.*?\}, kitTex","KM = "+json.dumps({k:ent(v) for k,v in KM.items()},separators=(',',':')).replace('\\','')+", kitTex",s,count=1); open(p,'w').write(s)
