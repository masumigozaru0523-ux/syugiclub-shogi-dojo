import shutil,os
src='/home/claude/ng/asia/'; out='/home/claude/tscheck/public/games/asia/'; eu='/home/claude/tscheck/public/games/europe/'; os.makedirs(out,exist_ok=True)
def rep(s,L):
    for a,b in L:
        assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
    return s
# --- sim ---
s=open(src+'sim.js').read(); e=open(eu+'sim.js').read()
ans=e[e.index('// 人どうしの申し出への返事'):e.index("for (const f of FORM) for (const n of f.need")]
ans=ans.replace("  if (!S.C[from].alive || atWar(S, me, from)) return R(0, '同盟は結べません');","  if (!S.C[from].alive || atWar(S, me, from)) return R(0, k === 't' ? '交易はできません' : '同盟は結べません'); if (k === 't') { if (tradesOf(S, me).length >= TRMAX || tradesOf(S, from).length >= TRMAX) return R(0, '交易の相手がいっぱいです'); makeTrade(S, me, from); return R(1, S.C[from].n + 'と交易を始めました') }")
s=rep(s,[
("const taxMul =","const hum = (S, c) => S.H ? !!S.H[c] : c === S.me;   // 人が動かす国（オンラインでは全員、ひとりの時は自分だけ）\nconst taxMul ="),
("* (c === S.me ? HTAX[S.diff] : [.8, 1, 1.2][S.diff]);","* (S.H ? (S.H[c] ? 1.1 : 1) : c === S.me ? HTAX[S.diff] : [.8, 1, 1.2][S.diff]);"),
("UNIT[t].atk * (c === S.me ?","UNIT[t].atk * (c === S.me && !S.H ?"),
("if (x === S.me) emit('call', { a, b });","if (hum(S, x)) emit('call', { a, b, x });"),
("if (o !== S.me && C.hold","if (!hum(S, o) && C.hold"),
("if ((u.o === S.me) && !u.wn)","if (hum(S, u.o) && !u.wn)"),
("(b.o === S.me ? HELP[S.diff] : 1); dm.set","(b.o === S.me && !S.H ? HELP[S.diff] : 1); dm.set"),
("if (own === S.me || lead.o === S.me) emit('siege'","if (hum(S, own) || hum(S, lead.o)) emit('siege'"),
("&& (own === S.me)) emit('block'","&& hum(S, own)) emit('block'"),
("if (S.C[S.me].alive && (S.ev -= n) <= 0)","if (!S.H && S.C[S.me].alive && (S.ev -= n) <= 0)"),
("if (c === S.me && Math.floor(S.day) % 5 === 0) emit('broke', {});","if (hum(S, c) && Math.floor(S.day) % 5 === 0) emit('broke', { c });"),
("if (!C.alive) continue; if (c !== S.me) { C.nx -= n;","if (!C.alive) continue; if (S.H && !S.H[c]) { } else if (c !== S.me && !S.H) { C.nx -= n;"),
("  if (!S.won && S.C[S.me].alive && (count","  if (S.H) { for (const c in S.H) if (!S.won && S.C[c].alive && (count(S, c) >= WINP || wondersOf(S, c).length >= WINW)) { S.won = c; emit('win', { c, w: count(S, c) < WINP }) } }\n  else if (!S.won && S.C[S.me].alive && (count"),
("while (S.mis < MISSION.length","while (!S.H && S.mis < MISSION.length"),
])
def off(fn,kind,word,ev,cost):
    global s
    i=s.index('function '+fn+'('); j=s.index('\n',i); L=s[i:j]; k=L.index('if (rnd() <'); L=L[:k]+f"if (S.H && S.H[b]) {{ (S.pend = S.pend || {{}})['{kind}' + a + '>' + b] = S.day; emit('{ev}', {{ a, to: b, h: 1 }}); return R(1, S.C[b].n + 'に{word}を申し出ました。返事を待っています') }} if (S.H && {'true' if kind!='p' else 'false'}) return R(0, 'だれも動かしていない国とは結べません'); "+L[k:]; s=s[:i]+L+s[j:]
off('offerPeace','p','講和','offer',10); off('offerAlly','a','同盟','propose',15); off('offerTrade','t','交易','tradeask',10)
s=rep(s,[("for (const f of FORM) for (const n of f.need",ans+"for (const f of FORM) for (const n of f.need"),("root.SIM = {","root.SIM = { answer, setAuto, split, merge, halt, disband, hum,")])
open(out+'sim.js','w').write(s)
# --- ui ---
u=open(src+'ui.js').read(); eU=open(eu+'ui.js').read()
def h(k,t,word,snd,extra='',yes='',no='断る'):
    return f"if (d.h) {{ if (d.to === S.me && !modalQ.some(q => q.k === '{k}' + d.a)) {{ sfx.{snd}(); ask({{ k: '{k}' + d.a, t: '{t}', h: `<p>${{nm(d.a)}}（${{hname(d.a)}}）が{word}</p>`{extra}, b: [['{yes}', 'g', () => say(M.answer(S, S.me, d.a, '{ {'o':'p','p':'a','t':'t'}[k] }', 1))], ['{no}', '', () => M.answer(S, S.me, d.a, '{ {'o':'p','p':'a','t':'t'}[k] }', 0)]] }}) }} break }} "
def cut(a,b): i=u.index(a); return u[i:u.index(b,i)]
hn=eU[eU.index("const hname ="):eU.index("\n",eU.index("const hname ="))]
u=rep(u,[
("M.on((t, d) => {","M.on(window.__euH = (t, d) => {"),
("case 'offer': ","case 'offer': "+h('o','講和の申し出','戦争をやめたいと言っています。国境は今のままになります。','war','','講和する','戦いを続ける')),
("case 'propose': ","case 'propose': "+h('p','同盟の申し出','同盟を結びたいと言っています。どちらかが攻められたら、いっしょに戦います。','ok',' + powerCmp(d.a)','同盟を結ぶ')),
("case 'tradeask': ","case 'tradeask': "+h('t','交易の申し出','交易を始めたいと言っています。おたがいに毎日の収入が増えます。','ok','','交易を始める','ことわる')),
("case 'win': sfx.win();","case 'refuse': if (d.to === S.me) { toast(nm(d.a) + 'に' + ({ p: '講和', a: '同盟', t: '交易' }[d.k]) + 'を断られました', 'bad'); sfx.no() } break;\n    case 'win': if (S.H) { modalQ = []; const w = d.w ? M.WINW + 'の名所を手に入れました。' : 'アジアの半分を支配しました。', mine = d.c === S.me; mine ? (sfx.win(), V.party(S.C[S.me].cap)) : sfx.no(); ask({ t: mine ? 'アジアを制覇！' : nm(d.c) + 'の勝利', h: `<p>${date(S.day)}、${nm(d.c)}${mine ? '' : '（' + hname(d.c) + '）'}が${w}${mine ? 'あなたの勝ちです！' : ''}</p>` + result(), b: [[mine ? 'このまま続ける' : 'このまま見る', 'g', () => { }], ['ロビーへもどる', '', () => window.EUON && EUON.leave()]] }); break } sfx.win();"),
("function over(c) {",hn+"\nfunction over(c) { if (S.H) { modalQ = []; ask({ t: '国が滅びました', h: `<p>${nm(S.me)}は${nm(c)}に敗れました。ほかの人の戦いを見ることができます。</p>` + result(), b: [['このまま見る', 'g', () => { }], ['ロビーへもどる', '', () => window.EUON && EUON.leave()]] }); return }"),
(cut("case 'allauto': {","\n"),eU.split('\n')[132].strip()),
(cut("case 'auto': {","\n"),eU.split('\n')[133].strip()),
(cut("case 'split': {","\n"),eU.split('\n')[134].strip()),
(cut("case 'merge': {","\n"),eU.split('\n')[135].strip()),
(cut("case 'halt': ","\n"),eU.split('\n')[136].strip()),
(cut("[['解散する', 'r', () => {","], ['やめる'"),"[['解散する', 'r', () => { M.disband(S, m, L.map(u => u.id)); V.arm.clear() }"),
("case 'save': save();","case 'save': if (S.H) { toast('オンライン対戦はセーブしません', 'bad'); break } save();"),
("case 'title': save();","case 'title': if (S.H) { win = null; window.EUON && EUON.leave(); return } save();"),
("if (b) { speed = +b.dataset.s; sfx.tap(); draw(true) } };","if (b && S && S.H && window.EUON && !EUON.host) { toast('速さはホスト（' + EUON.hostName() + '）が決めます'); return } if (b) { speed = +b.dataset.s; sfx.tap(); draw(true) } };"),
("keys.add(e.code); if (!started) return;","keys.add(e.code); if (!started || (S && S.H && window.EUON && !EUON.host && /^(Space|Digit[1-3])$/.test(e.code))) return;"),
("function save() { if (S && started &&","function save() { if (S && started && !S.H &&"),
("function tick(dt) { if (rep) return repTick(dt); if (!started || !speed || (win && win.k === 'ask') || !S.C[S.me].alive) return;","function tick(dt) { if (started && S.H && window.EUON && EUON.on && !EUON.host) { if (rep) repTick(dt); if (speed) EUON.predict(dt * DPS[speed]); return } if (rep && !(S && S.H)) return repTick(dt); if (rep) repTick(dt); if (!started || !speed || (!S.H && ((win && win.k === 'ask') || !S.C[S.me].alive))) return;"),
("M.step(S, .1); if (win && win.k === 'ask' || !started)","M.step(S, .1); if (!S.H && win && win.k === 'ask' || !started)"),
("window.__g = { miniDraw,","window.__g = { get speed() { return speed }, toast, note, ask, sfx, title,\n  "+eU[eU.index("/* オンライン：ホストから届いた"):eU.rindex(" };",0,eU.index("V.arm.delete(id) } }")+40)]+",\n  miniDraw,"),
])
u=u.replace("const ms = M.MISSION[S.mis];","const ms = S.H ? null : M.MISSION[S.mis];")
open(out+'ui.js','w').write(u)
# --- net ---
n=open(eu+'net.js').read()
n=rep(n,[
("'offerPeace', 'offerAlly', 'makeAlly'","'offerPeace', 'offerAlly', 'offerTrade', 'endTrade', 'doctrine', 'makeAlly'"),
("new Set(['offerPeace', 'offerAlly'])","new Set(['offerPeace', 'offerAlly', 'offerTrade'])"),
("need = f === 'offerPeace' ? 10 : 15","need = f === 'offerAlly' ? 15 : 10"),
("if (t === 'broke' && d.c !== me) return;","if (t === 'broke' && d.c !== me) return;\n    if (t === 'sink' && d.u.o !== me) return; if (t === 'block' && S.P[d.i].o !== me) return;"),
("k === '_en' || k === '_al' || k === 'x'","k === '_en' || k === '_al' || k === '_m' || k === 'hist' || k === 'x'"),
("S.ally = {}; S.mis","S.ally = {}; S.trade = {}; S.mis"),
("const nv = M.tl(S, u.o, 'nav'), sp =","const nv = M.tl(S, u.o, 'nav'), e2 = e, sp ="),
("e = M.edge(u.p, nx); if (!e)","e = M.edge(u.p, nx, u.t === 'ship'); if (!e)"),
("実戦タワーの 7F アミューズメント","実戦タワーの 1F アミューズメント"),
("都市の 60% をとった人の勝ち。","アジアの半分か 12 の名所を手に入れた人の勝ち。"),
("return (S, x)","return (S, x)") if False else ("const s = d.s; if (!s","const s = d.s; if (s) { s.hist = window.__g.S && window.__g.S.H ? window.__g.S.hist || [] : [] } if (!s"),
]).replace("e2 = e, ","").replace("'Dela Gothic One','M PLUS Rounded 1c',sans-serif","'Zen Antique','Hiragino Mincho ProN',serif")
open(out+'net.js','w').write(n)
i=open(src+'index.html').read()
i=rep(i,[('<meta charset="utf-8">','<meta charset="utf-8"><script src="../lowpower.js"></script>'),('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','../europe/three.min.js'),('<script src="ui.js"></script>','<script src="ui.js"></script>\n<script src="net.js"></script>')])
open(out+'index.html','w').write(i)
for f in ('map-data.js','models.js','view.js'): shutil.copy(src+f,out+f)
