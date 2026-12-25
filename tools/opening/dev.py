s=open('/home/claude/tscheck/dist/index.html').read(); k="  window.YGRoomPost = (id, ctx) =>"; assert s.count(k)==1
s=s.replace(k,"  window.__X = { get skCity() { return skCity; }, get KBT() { return KBT; }, get KBN() { return KBN; }, get rmStd() { return rmStd; }, get rmTex() { return rmTex; }, get mix3() { return mix3; }, get atGlow() { return atGlow; }, get atMerge() { return atMerge; }, get nyCrane() { return nyCrane; }, get place() { return place; }, get cachedT() { return cachedT; } };\n"+k)
open('/home/claude/tscheck/dist/op_dev.html','w').write(s)
