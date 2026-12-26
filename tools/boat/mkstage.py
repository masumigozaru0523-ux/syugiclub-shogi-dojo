# 会場と艇の部品を、操縦ゲーム（games/boatrace/stage.js）用に 1 つにまとめる
import re
W='/home/claude/work/'; rd=lambda f:open(W+f).read()
def cut(s,a,b): i=s.index(a); return s[i:s.index(b,i)]
rooms=rd('rooms.js'); mb=cut(rooms,'  function MB() {','  const rmStd ='); lines=rooms.split('\n')
pick=[l for l in lines if re.match(r'  const (rmStd|rmTex|seedR|rmRep) =',l)]
plank=cut(rooms,'  function rmPlank(','\n  }') if '\n  }' in rooms[rooms.index('  function rmPlank('):rooms.index('  function rmPlank(')+4000] else ''
i=rooms.index('  function rmPlank('); pl=rooms[i:rooms.index('\n',i)]
metro=rd('metro.js').split('\n'); mt=[l for l in metro if re.match(r'  const (mtBasic|mtPanel|mtText|mtMark|mtName) =',l)]
world=rd('keiba/world.js'); boat=rd('boat/world.js'); btm=open('/home/claude/tscheck/server/boatMath.js').read().replace('export const BTM','const BTM')
o="/* tools: work/boat/mkstage.py で作成。タワーの水上スタジアムと同じ会場・艇の部品 */\n(function () {\n  const MT_JP = '\"Zen Kaku Gothic New\",\"Hiragino Kaku Gothic ProN\",sans-serif', ART = {}, place = () => {}, box = () => {};\n  function artCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }\n  const T2 = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }, cachedT = (k, mk) => ART[k] || (ART[k] = T2(mk()));\n"
o+=mb+'\n'+'\n'.join(pick)+'\n'+pl+'\n'+'\n'.join(mt)+'\n'+btm+'\n'+world+'\n'+boat+"\n  window.BTM = BTM; window.STG = { MB, rmTex, rmRep, rmPlank, rmStd, seedR, kbRnd, kbSway, kbTreeGeo, kbScatter, btLamps, BTL, mtName, MT_JP, btVenue, btFleet, KBT, KBTC, KB_NZ, kbMt, kbGeo, kbLin, mtText, mtBasic, mtPanel, artCanvas, T2, BW, BB, BT_COL, BT_CSS, BT_TX, btSm };\n})();\n"
open('/home/claude/tscheck/public/games/boatrace/stage.js','w').write(o); print(len(o))
