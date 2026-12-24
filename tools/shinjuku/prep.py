import json,base64,gzip,glob,hashlib,sys
D=sys.argv[1]; names={'4c0d5afe':'dem','7dbdbd36':'dem2','cd4061d4':'city','7835cd8f':'near','62f8712e':'trees','c753acfa':'a0','4232b9fe':'a1','ceaf2b50':'a2','ae892cc7':'a3','74c3ec49':'a4','7aecafce':'a7','a4eec438':'road'}
for f in glob.glob(D+'/*'):
    b=open(f,'rb').read(); n=names.get(hashlib.sha256(b).hexdigest()[:8])
    if not n: continue
    if b[:1]==b'[': b=gzip.decompress(b''.join(base64.b64decode(t) for t in json.loads(b))); open(n+'.bin','wb').write(b)
    else: open(n+'.jpg','wb').write(b)
    print(n,len(b))
