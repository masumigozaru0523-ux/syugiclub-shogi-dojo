import json
import re,sys
B='/home/claude/tscheck/public/games/ww2/'; A='/home/claude/tscheck/public/games/asia/'
def rd(f): return open(A+f).read()
def R(s,L):
    for a,b in L:
        n=s.count(a)
        if n<1: print('!! 見つからない',a[:100]); sys.exit(1)
        s=s.replace(a,b)
    return s
def ships(s): 
    s=re.sub(r"(\b[\w$]+)\.t === 'ship'",r"SH(\1.t)",s); s=re.sub(r"(\b[\w$]+)\.t !== 'ship'",r"!SH(\1.t)",s); return s
def cut(s,a,b,new,inc=False):
    i=s.index(a); j=s.index(b,i); return s[:i]+new+s[j+(len(b) if inc else 0):]
# ================= sim.js =================
s=ships(rd('sim.js'))
s=R(s,[("...p.s.map(s => ({ j: s[0], d: Math.max(1.5, dist(i, s[0])), sea: 1 }))","...p.s.map(s => ({ j: s[0], d: Math.max(1.5, s[5]), sea: 1 }))"),
("new Date(2030, 0, 1 +","new Date(1939, 8, 1 +"),
("day: 0, mon: 1, trade: {}","day: 0, mon: 9, hst: hst ? 1 : 0, tl: 0, trade: {}"),("function newGame(me, diff) {","function newGame(me, diff, hst) {"),
("S.P.push({ o: p.c, t: p.cap ? 2 : 1, d: p.cap ? 1 : 0, aa: 0, air: p.cap && !p.m ? 1 : 0, cd: 0, k: 0, kb: null, h: [[0, p.c]] })","S.P.push({ o: p.o || p.c, t: p.cap ? 2 : p.rs === 'k' ? 2 : 1, d: p.cap ? 1 : FORT[p.n] || 0, aa: 0, air: p.cap && !p.m || AIRB.has(p.n) ? 1 : 0, cd: 0, k: 0, kb: null, h: [[0, p.o || p.c]] })"),
("filter(i => PV[i].c === c);\n","filter(i => (PV[i].o || PV[i].c) === c);\n"),
("addRel(S, a, b, 40); reindex(S) } }\n  for (let i = 0; i < 40;","addRel(S, a, b, 40); reindex(S) } }\n  opening(S);\n  for (let i = 0; i < 40;"),("for (let i = 0; i < 9; i++) { const a = pick(ids), b = pick(neigh(S, a)","for (let i = 0; i < (S.hst ? 0 : 9); i++) { const a = pick(ids), b = pick(neigh(S, a)"),
("clamp(Math.round(core(S, c).length / 4), 1, 6)","clamp(Math.round(core(S, c).length / 4), 1, 9)"),
("if (ports.length && inc > 14) addArmy(S, c, 'ship', clamp(Math.round(inc / 9), 2, 12) * 1000, ports[0]);","if (ports.length && inc > 14) { addArmy(S, c, 'ship', clamp(Math.round(inc / 9), 2, 10) * 1000, ports[0]); for (const [t, n] of FLEET[c] || []) addArmy(S, c, t, n * 1000, ports[(t.length + n) % Math.min(4, ports.length)]) } for (const [t, n] of LANDF[c] || []) addArmy(S, c, t, n * 1000, cities[(n + t.length) % Math.min(5, cities.length)]); Object.assign(C.tech, TECH0[c] || {});"),
("return p.c === c && p.cap","return p.c === c && p.cap") if False else ("const WINP = Math.ceil(N * .5), WINW = 12; // 勝利: 都市の半分、または名所12","const WINP = Math.ceil(N * .5), WINW = 12; // 勝利: 都市の半分、または拠点12"),
("'「機甲Ⅰ」の研究が必要です'","'「' + TECH[UNIT[t].need[0]].n + ROM[UNIT[t].need[1] - 1] + '」の研究が必要です'"),
("if (t === 'ship' && !SB[p].length) return R(0, '軍艦は港","if (SH(t) && !SB[p].length) return R(0, '軍艦は港"),
("(t === 'ship' ? 6 + n / 1600 : 3 + Math.min(9, n / 14000)) * (t === 'tank' ? 1.3 : 1)","(SH(t) ? (6 + n / 1600) * (t === 'bb' || t === 'cv' ? 1.7 : 1) : 3 + Math.min(9, n / 14000)) * (t === 'tank' ? 1.3 : 1)"),
("if ((k === 'aa' || k === 'air') && p[k]) return R(0, '建設済みです');","if (k === 'aa' && p.aa || k === 'air' && p.air >= 3) return R(0, 'これ以上は作れません');"),
("k === 'aa' ? AACOST : AIRCOST;","k === 'aa' ? AACOST : AIRCOST * (1 + p.air);"),("air: '空軍基地を建設しました'","air: '空軍基地を強くしました'"),
("- (t === 'inf' ? 0 : mods(S, c).heavy)","- (FOOT.has(t) ? 0 : mods(S, c).heavy)"),
("(1 + (t === 'inf' ? [0, .1, .2, .32, .47] : t === 'ship' ? [0, 0, .2, .2, .5] : [0, 0, .12, .24, .42])[tl(S, c, t === 'ship' ? 'nav' : t)] + mods(S, c).atk + (t === 'inf' ? mods(S, c).inf : t === 'ship' ? mods(S, c).navy : 0))","(1 + (FOOT.has(t) ? [0, .1, .2, .32, .47] : SH(t) ? [0, 0, .2, .2, .5] : [0, 0, .12, .24, .42])[tl(S, c, SH(t) ? 'nav' : FOOT.has(t) ? 'inf' : 'tank')] + mods(S, c).atk + (FOOT.has(t) ? mods(S, c).inf : SH(t) ? mods(S, c).navy : 0))"),
("x.n * atkOf(S, x.o, 'ship')","x.n * atkOf(S, x.o, x.t)"),("u.n * atkOf(S, u.o, 'ship')","u.n * atkOf(S, u.o, u.t)"),("u.n * atkOf(S, c, 'ship')","u.n * atkOf(S, c, u.t)"),("t + a.n * atkOf(S, a.o, 'ship')","t + a.n * atkOf(S, a.o, a.t) * (a.t === 'bb' ? 1.6 : a.t === 'sub' ? .3 : 1)"),
("pw = a.n * atkOf(S, a.o, 'ship') * .07 * dt * (.7 + rnd() * .6); for (const b of foes) dm.set(b, (dm.get(b) || 0) + pw * b.n / tot /","pw = a.n * atkOf(S, a.o, a.t) * .07 * dt * (.7 + rnd() * .6); for (const b of foes) dm.set(b, (dm.get(b) || 0) + pw * b.n / tot * (ADV[a.t + b.t] || 1) / TOUGH[b.t] /"),
("dm.set(b, (dm.get(b) || 0) + pw * b.n / tot / bd) }","dm.set(b, (dm.get(b) || 0) + pw * b.n / tot / (a.t === 'art' ? 1 + (bd - 1) * .35 : bd)) }"),
("c === S.me ? HTAX[S.diff] : [.8, 1, 1.2][S.diff])","c === S.me ? HTAX[S.diff] : [.8, 1, 1.2][S.diff])"),
("if (S.mon >= 7 && S.mon <= 10 && S.ty.length < 2 && rnd() < .035) { const t = { x: 52 + rnd() * 14, y: 18 + rnd() * 10,","timeline(S); if (S.mon >= 7 && S.mon <= 10 && S.ty.length < 2 && rnd() < .035) { const t = { x: 116 + rnd() * 16, y: -3 + rnd() * 8,"),
("t = hp.length && inc > 12 && sn < inc * 260 && rnd() < .3 ? 'ship' : tl(S, c, 'tank') && C.money > 150 && rnd() < .45 ? 'tank' : 'inf', U = UNIT[t]","t = aiType(S, c, hp.length && inc > 12 && sn < inc * 300 && rnd() < .32, war), U = UNIT[t]"),
("t === 'ship' ? 8000 : t === 'tank' ? 30000 : 60000)","SH(t) ? 8000 : t === 'inf' ? 60000 : 30000)"),("let ps = (t === 'ship' ? hp : prov)","let ps = (SH(t) ? hp : prov)"),
("rnd() < .08 + C.ag * .38)","rnd() < (.08 + C.ag * .38) * (S.hst ? .3 : 1))"),("if (rnd() < .35 && alliesOf(S, c).length < 3) {","if (rnd() < (S.hst ? .08 : .35) && alliesOf(S, c).length < 3) {"),
("const mineA = S.A.filter(a => a.o === c && !SH(a.t));","const mineA = S.A.filter(a => a.o === c && !SH(a.t)); if (war) for (const u of S.A) if (u.o === c && (u.t === 'cv' || u.t === 'para') && rnd() < .3 && C.money > 80) { const r = strikeInfo(S, c, u.t).range, t = S.P.map((_, i) => i).filter(i => atWar(S, c, S.P[i].o) && dist(u.p, i) < r); if (t.length) strike(S, c, u.t, u.id, pick(t)) }"),
("'mis', 'mis'","'mis'") if False else ("root.SIM = { answer,","root.SIM = { SH, FOOT, answer,"),
("a.t === b.t && a.n > 0 && b.n > 0 && a.n + b.n < (SH(a.t) ? 14000","a.t === b.t && a.n > 0 && b.n > 0 && a.n + b.n < (SH(a.t) ? 14000"),
("m.trade += f('t'); m.sci += f('k');","m.trade += f('t'); m.cost += f('k');"),
("S.C[c].money += 6 + provTax(S, i) * 2;","S.C[c].money += 6 + provTax(S, i) * 2;"),
("else if (rnd() < .35 +","else if (rnd() < .35 +") if False else ("p.air && S.P[i].cd <= 0","p.air && S.P[i].cd <= 0") if False else ("max: core.length,","max: core.length,")])
s=cut(s,"const UNIT = {","// 気候:","""const UNIT = {
  inf: { n: '歩兵', atk: 1, cost: 4, up: .045, sp: .75, d: '安くて数をそろえやすい。都市の占領と守りの主力。' },
  mot: { n: '機械化歩兵', atk: 1.35, cost: 8, up: .08, sp: 1.3, d: 'トラックと装甲車に乗った歩兵。足が速く、戦車といっしょに進める。', need: ['inf', 1] },
  art: { n: '砲兵', atk: 1.5, cost: 10, up: .09, sp: .6, d: '大砲の部隊。守りの固い都市や山にこもる敵に強い。足は遅い。' },
  tank: { n: '戦車', atk: 2.5, cost: 15, up: .14, sp: 1.2, d: '足が速く攻撃力は歩兵の2.5倍。値段と維持費は高い。', need: ['tank', 1] },
  para: { n: '空挺兵', atk: 1.25, cost: 9, up: .08, sp: .75, d: '空軍基地のある都市から、敵の都市へ直接おりることができる。', need: ['air', 1] },
  ship: { n: '駆逐艦', atk: 1.4, cost: 8, up: .09, sp: 2.5, d: '安くて速い。潜水艦に強く、輸送船を守る。', ship: 1 },
  sub: { n: '潜水艦', atk: 1.3, cost: 6, up: .06, sp: 1.8, d: '戦艦と空母に強い。敵の港をふさいで、税収をへらす。駆逐艦に弱い。', ship: 1 },
  bb: { n: '戦艦', atk: 3.1, cost: 22, up: .2, sp: 1.9, d: '大きな大砲で、敵の船と、港の町を守る兵を撃つ。上陸の助けになる。', ship: 1 },
  cv: { n: '空母', atk: 1.8, cost: 30, up: .24, sp: 2.1, d: '海の上の空軍基地。艦載機で遠くの敵の都市と船を空爆できる。戦艦に強い。', ship: 1, need: ['nav', 1] }
};
const SH = t => !!(UNIT[t] && UNIT[t].ship), FOOT = new Set(['inf', 'mot', 'para']);
// 船の相性と、しずみにくさ
const ADV = { subbb: 1.7, subcv: 1.8, shipsub: 2, cvbb: 1.7, cvsub: .7, bbship: 1.4, bbcv: .8, subship: .7 }, TOUGH = { ship: 1, sub: .9, bb: 1.9, cv: 1.5 };
""")
s=cut(s,"const RES = {","const WON = MAP","""const RES = {
  o: { n: '石油', d: '戦車・軍艦・空爆の費用 -4%と収入', v: .04, max: 6, inc: 2.5 }, r: { n: '食料', d: '人員の増加 +4%', v: .04, max: 8, inc: 0 }, i: { n: '鉄', d: '部隊の費用 -2%', v: .02, max: 8, inc: 0 },
  t: { n: 'ゴム', d: '交易の収入 +5%と収入', v: .05, max: 8, inc: 1.5 }, g: { n: '金とダイヤ', d: '1日の収入が増える', v: 0, max: 99, inc: 3 }, k: { n: '工業地帯', d: '部隊の費用 -1.5%と収入', v: .015, max: 14, inc: 1.5 }
};
""")
s=s.replace("mis: { n: 'ミサイル', d: ['ミサイルを解放'","mis: { n: 'ロケット', d: ['ロケットを解放'").replace("ミサイルⅠ","ロケットⅠ").replace("'ミサイルが'","'ロケットが'")
s=R(s,[("nav: { n: '海軍', d: ['海の移動 +25%'","nav: { n: '海軍', d: ['空母を解放、海の移動 +25%'"),("inf: { n: '歩兵', d: ['歩兵の攻撃 +10%'","inf: { n: '歩兵', d: ['機械化歩兵を解放、攻撃 +10%'"),("air: { n: '航空', d: ['空爆の威力 +30%'","air: { n: '航空', d: ['空挺兵を解放、空爆 +30%'"),("tank: { n: '機甲', d: ['戦車を解放', '戦車の攻撃 +12%'","tank: { n: '機甲と砲', d: ['戦車を解放', '戦車と砲の攻撃 +12%'")])
s=cut(s,"const FORM = [","const MISSION","""const FORM = [
  { f: 'eufed', n: 'ヨーロッパ連邦', col: '#4a68b0', by: 'de gb fr it pl es pt ie nl be ch hu ro yu sk'.split(' '), need: 'ロンドン パリ ベルリン ローマ マドリード ワルシャワ'.split(' ') },
  { f: 'nordic', n: '北欧連合', col: '#5a9ac0', by: 'se no dk fi ee lv lt'.split(' '), need: 'ストックホルム オスロ コペンハーゲン ヘルシンキ レイキャビク'.split(' ') },
  { f: 'balkan', n: 'バルカン連邦', col: '#7a6ab8', by: 'yu bg ro gr hu tr'.split(' '), need: 'ベオグラード ソフィア アテネ ブカレスト ティラナ'.split(' ') },
  { f: 'arab', n: 'アラブ連邦', col: '#5a8a5a', by: 'eg iq sa ye'.split(' '), need: 'カイロ バグダード リヤド ダマスカス エルサレム'.split(' ') },
  { f: 'andes', n: '大コロンビア', col: '#d8b04a', by: 'co ve ec'.split(' '), need: 'ボゴタ カラカス キト パナマ'.split(' ') },
  { f: 'sam', n: '南アメリカ連邦', col: '#3f9a8a', by: 'br ar cl pe bo py uy'.split(' '), need: 'リオデジャネイロ ブエノスアイレス サンティアゴ リマ ラパス'.split(' ') },
  { f: 'cam', n: '中央アメリカ連邦', col: '#5aa0c8', by: 'ce mx cu cb'.split(' '), need: 'グアテマラシティ テグシガルパ マナグア パナマ ハバナ'.split(' ') },
  { f: 'seasia', n: '東南アジア連合', col: '#c0703a', by: 'th in au'.split(' '), need: 'バンコク ハノイ ラングーン シンガポール バタヴィア マニラ'.split(' ') },
  { f: 'eastas', n: '東アジア連邦', col: '#4a88a0', by: 'jp cn mk mn tb'.split(' '), need: '東京 北京 京城 新京 台北 重慶'.split(' ') },
  { f: 'africa', n: 'アフリカ連邦', col: '#c89a3a', by: 'za eg lr'.split(' '), need: 'カイロ ラゴス アディスアベバ ナイロビ プレトリア ダカール'.split(' ') },
  { f: 'atlan', n: '大西洋連合', col: '#4a78b8', by: 'us ca gb'.split(' '), need: 'ワシントンD.C. ロンドン オタワ レイキャビク アゾレス諸島 カサブランカ'.split(' ') },
  { f: 'world', n: '世界連邦', col: '#3f8ac8', by: null, share: .6 }
];
""")
s=s.replace("名所","拠点").replace("歴史の国を樹立する","新しい連邦を樹立する")
# 年表と開戦
s=R(s,[("function snap(S) {",r"""// 1939年9月のようす：軍隊・とりで・基地・技術 ---------------------------
const FORT = { ストラスブール: 4, リール: 2, シンガポール: 3, ジブラルタル: 4, マルタ: 3, 真珠湾: 2, ヘルシンキ: 2, レニングラード: 2, ケルン: 2, 硫黄島: 3, トラック諸島: 2, マニラ: 1, 香港: 1, モスクワ: 2, ロンドン: 2, セヴァストポリ: 3, トブルク: 2 };
const AIRB = new Set('マンチェスター ケルン ハンブルク ミュンヘン リール ミラノ 福岡 台北 サイパン 真珠湾 マルタ シンガポール サンフランシスコ ニューヨーク スターリングラード キエフ アレクサンドリア ダーウィン マニラ 南京 サイゴン'.split(' '));
const FLEET = { gb: [['bb', 5], ['cv', 3], ['ship', 6], ['sub', 2]], us: [['bb', 5], ['cv', 3], ['ship', 5]], jp: [['bb', 4], ['cv', 4], ['ship', 5], ['sub', 2]], de: [['sub', 6], ['bb', 2]], it: [['bb', 3], ['sub', 3]], fr: [['bb', 3], ['sub', 2]], su: [['sub', 3], ['bb', 1]], nl: [['ship', 2]] };
const LANDF = { de: [['tank', 60], ['tank', 40], ['mot', 60], ['art', 40], ['para', 10]], su: [['tank', 40], ['art', 40], ['inf', 90]], fr: [['tank', 12], ['art', 18]], gb: [['mot', 15], ['tank', 8]], jp: [['inf', 80], ['mot', 30], ['art', 25], ['tank', 10]], it: [['tank', 10], ['art', 15]], us: [['mot', 15], ['tank', 8]], pl: [['inf', 40], ['art', 8]], cn: [['inf', 120], ['inf', 70], ['art', 6]], fi: [['inf', 25]] };
const TECH0 = { de: { inf: 1, tank: 2, air: 1 }, su: { tank: 1, man: 1 }, gb: { nav: 2, air: 1, eco: 1 }, us: { eco: 1, nav: 1, tank: 1 }, jp: { nav: 2, inf: 1, air: 1 }, fr: { tank: 1, inf: 1 }, it: { nav: 1, tank: 1 }, ca: { inf: 1 }, au: { inf: 1 } };
const link = (S, a, b) => { if (S.C[a] && S.C[b] && S.C[a].alive && S.C[b].alive && !atWar(S, a, b)) { S.ally[key(a, b)] = 1; addRel(S, a, b, 60); reindex(S) } };
function opening(S) {
  if (!S.hst) return; for (const [a, l] of [['gb', 'fr in ca au nz za eg iq pl'], ['fr', 'pl'], ['de', 'sk'], ['jp', 'mk'], ['su', 'mn']]) for (const b of l.split(' ')) link(S, a, b);
  for (const b of 'pl gb fr ca au nz za in'.split(' ')) setWar(S, 'de', b); setWar(S, 'jp', 'cn'); setWar(S, 'mk', 'cn'); setWar(S, 'sk', 'pl');
  for (const [a, b, v] of [['de', 'su', 45], ['de', 'it', 60], ['de', 'jp', 45], ['us', 'gb', 65], ['us', 'fr', 50], ['us', 'cn', 45], ['us', 'jp', -40], ['su', 'jp', -40], ['su', 'fi', -45], ['it', 'gr', -40], ['gb', 'be', 30], ['gb', 'nl', 35], ['gb', 'no', 30], ['us', 'ca', 60]]) addRel(S, a, b, v);
  for (const [c, k, v, d, n] of [['de', 'atk', .30, 420, '電撃作戦'], ['de', 'cap', .30, 420, '電撃作戦'], ['de', 'def', .15, 500, '備えた軍隊'], ['jp', 'atk', .15, 900, '訓練された軍隊'], ['jp', 'navy', .15, 900, '訓練された艦隊'], ['fr', 'atk', -.2, 330, '守りの作戦'], ['gb', 'atk', -.12, 300, '準備不足'], ['su', 'atk', -.15, 700, '軍の立て直し中'], ['cn', 'def', .35, 1200, '広い国土'], ['su', 'man', .5, 1500, '大動員'], ['us', 'cost', .15, 2000, '大きな工業力']]) S.fx.push({ c, k, v, u: d, n }); S._m = {};
}
/* 史実の流れ：日付（開戦からの日数）, 題, 内容, だれが, 相手, 種類（w=宣戦 a=同盟） */
const TLN = [
  [16, '東からの進軍', 'ソビエト連邦が、東からポーランドに入りました。', 'su', 'pl', 'w'], [90, '冬の戦争', 'ソビエト連邦とフィンランドの戦いが、雪の中で始まりました。', 'su', 'fi', 'w'], [221, '北欧への上陸', 'ドイツがデンマークとノルウェーに向かっています。', 'de', 'dk no', 'w'],
  [252, '西への進撃', 'ドイツがオランダとベルギーに攻めこみ、西の戦いが動き出しました。', 'de', 'nl be', 'w'], [283, 'イタリアの参戦', 'イタリアがドイツの側に立って参戦しました。', 'it', 'fr gb', 'w', 'de'], [290, 'バルトの国々', 'ソビエト連邦がバルト三国に軍を進めました。', 'su', 'ee lv lt', 'w'],
  [391, '三国の同盟', 'ドイツ・イタリア・日本が同盟を結びました。', 'jp', 'de it', 'a'], [423, 'ギリシャの山で', 'イタリアがギリシャに攻めこみました。', 'it', 'gr', 'w'], [448, '東欧の選択', 'ハンガリーとルーマニアがドイツと手を結びました。', 'de', 'hu ro', 'a'], [547, 'ブルガリアの選択', 'ブルガリアがドイツの側につきました。', 'de', 'bg', 'a'],
  [583, 'バルカンの戦い', 'ドイツがユーゴスラビアとギリシャに攻めこみました。', 'de', 'yu gr', 'w'], [660, '東部戦線', 'ドイツがソビエト連邦に攻めこみました。いちばん大きな陸の戦いです。', 'de', 'su', 'w'], [675, '連合の握手', 'イギリスとソビエト連邦が協力を始めました。', 'gb', 'su', 'a'],
  [828, '太平洋の戦い', '日本とアメリカ・イギリス・オランダの戦いが、太平洋で始まりました。', 'jp', 'us gb nl', 'w'], [830, '連合国', 'アメリカが連合国に加わりました。', 'us', 'gb cn', 'a'], [832, '世界大戦', 'ドイツとイタリアが、アメリカと戦争を始めました。', 'de', 'us', 'w', 'it'], [840, 'タイの選択', 'タイが日本と手を結びました。', 'jp', 'th', 'a'], [1086, 'ブラジルの参戦', 'ブラジルが連合国の側で参戦しました。', 'br', 'de it', 'w']
];
function timeline(S) {
  if (!S.hst || S.H) return; while (S.tl < TLN.length && S.day >= TLN[S.tl][0]) {
    const [, t, h, a, bs, k, w] = TLN[S.tl++], C = S.C[a]; if (!C.alive) continue; const L = bs.split(' ').filter(b => S.C[b].alive && b !== a && (k === 'w' ? !atWar(S, a, b) && !allied(S, a, b) : !atWar(S, a, b) && !allied(S, a, b))); if (!L.length) continue;
    const go = S => { if (w && S.C[w].alive && !atWar(S, a, w)) link(S, a, w); for (const b of L) if (S.C[b].alive) { if (k === 'w') { setWar(S, a, b); if (w && w !== S.me && S.C[w].alive && !allied(S, w, b)) setWar(S, w, b); emit('war', { a, b, q: 1 }) } else if (b === S.me) emit('propose', { a }); else { link(S, a, b); emit('ally', { a, b }) } } reindex(S) };
    if (a === S.me) { if (k === 'w') { for (const b of L) S.cb[a + '>' + b] = S.day + 120; } emit('tl', { t, h: k === 'w' ? '歴史では、このころ' + S.C[a].n + 'が ' + L.map(b => S.C[b].n).join('・') + ' との戦争を始めました。どうしますか。' : '歴史では、このころ' + S.C[a].n + 'が ' + L.map(b => S.C[b].n).join('・') + ' と同盟を結びました。どうしますか。', a, i: S.tl - 1 }); TLGO[S.tl - 1] = go }
    else if (k === 'w' && (sidePower(S, a) < sidePower(S, L[0]) * .55 && a !== 'jp')) continue; else { go(S); emit('tl', { t, h }) }
  }
}
const TLGO = {}; const tlGo = (S, i) => { if (TLGO[i]) TLGO[i](S); return R(1, TLN[i][1]) };
function aiType(S, c, sea, war) { const t = tl(S, c, 'tank'), r = rnd(), m = S.C[c].money; if (sea) { const cv = tl(S, c, 'nav') >= 1 && m > 260; return cv && r < .22 ? 'cv' : m > 200 && r < .42 ? 'bb' : r < (c === 'de' || c === 'su' ? .8 : .58) ? 'sub' : 'ship' } if (t && m > 150 && r < .34) return 'tank'; if (tl(S, c, 'inf') >= 1 && m > 90 && r < .5) return 'mot'; if (m > 100 && r < .64) return 'art'; if (tl(S, c, 'air') >= 1 && war && m > 120 && r < .69) return 'para'; return 'inf' }
function snap(S) {"""),
("root.SIM = { SH,","root.SIM = { tlGo, TLN, SH,")])
# 空爆：基地・空母・空挺・ロケット
s=cut(s,"function strikeInfo(S, c, k) {","// 占領と降伏","""function strikeInfo(S, c, k) {
  const l = tl(S, c, k === 'mis' ? 'mis' : 'air'), h = Math.max(.5, 1 - mods(S, c).heavy); if (k === 'mis') return { cost: 60, range: l >= 2 ? 26 : 18, cd: l >= 4 ? 7 : 14, pow: 2 * (l >= 3 ? 1.5 : 1) };
  if (k === 'para') return { cost: 15, range: l >= 2 ? 16 : 11, cd: 0, pow: 0 }; return { cost: Math.round((k === 'cv' ? 10 : 12) * h), range: (l >= 2 ? 19 : 14) * (k === 'cv' ? 1.1 : 1), cd: l >= 4 ? 4 : 8, pow: (1 + (l >= 1 ? .3 : 0) + (l >= 3 ? .4 : 0)) * (k === 'cv' ? 1.15 : 1) }
}
function strike(S, c, k, a, b) {
  const s = strikeInfo(S, c, k), C = S.C[c]; if (!atWar(S, c, S.P[b].o)) return R(0, '戦争中の国の都市を選んでください'); if (k === 'mis' && !tl(S, c, 'mis')) return R(0, '「ロケットⅠ」の研究が必要です'); let from = a, u = null;
  if (k === 'cv' || k === 'para') { u = S.A.find(x => x.id === a && x.o === c && x.t === k); if (!u) return R(0, 'その部隊はもういません'); from = u.p; if (u.pr > 0) return R(0, '移動中は出せません') }
  if (k === 'air' && (!S.P[a].air || S.P[a].o !== c)) return R(0, '空軍基地が必要です'); if (k === 'para' && (!S.P[from].air || S.P[from].o !== c)) return R(0, '空軍基地のある自分の都市から出発します'); if (dist(from, b) > s.range) return R(0, '遠すぎて届きません');
  const cd = k === 'air' ? S.P[a].cd : k === 'cv' ? u.cd || 0 : k === 'mis' ? C.mcd : 0; if (cd > 0) return R(0, '準備中です(残り' + Math.ceil(cd) + '日)'); if (C.money < s.cost) return R(0, 'お金が足りません'); C.money -= s.cost;
  if (k === 'air') S.P[a].cd = s.cd * (1 - .2 * (S.P[a].air - 1)); else if (k === 'cv') u.cd = s.cd; else if (k === 'mis') C.mcd = s.cd; else { S.A = S.A.filter(x => x !== u) }
  S.F.push({ id: S.id++, o: c, k, a: from, b, pr: 0, d: Math.max(.4, dist(from, b) / (k === 'mis' ? 12 : 7)), ...(k === 'cv' ? { n: Math.min(2, .6 + u.n / 6000) } : k === 'air' ? { n: .8 + .2 * S.P[a].air } : k === 'para' ? { n: u.n } : {}) }); return R(1, ({ air: '爆撃機が', cv: '艦載機が', mis: 'ロケットが', para: '空挺兵が' })[k] + PV[b].n + 'へ向かいました')
}
function hit(S, f) {
  const p = S.P[f.b], s = strikeInfo(S, f.o, f.k), sky = Math.min(.45, S.P.reduce((t, q, i) => q.air && atWar(S, f.o, q.o) && dist(i, f.b) < 9 ? t + .11 * q.air : t, 0)); // 近くの戦闘機が迎え撃つ
  if (f.k === 'para') { const n = Math.round(f.n * (1 - sky * .6 - (p.aa ? .2 : 0))), a = addArmy(S, f.o, 'para', n, f.b); a.mx = f.n; a.land = 3; emit('drop', { f, n }); return }
  if (!atWar(S, f.o, p.o)) return; const stop = 1 - (1 - (p.aa ? (f.k === 'mis' ? .3 : .45) : 0)) * (1 - (f.k === 'mis' ? 0 : sky)); if (rnd() < stop) { emit('shot', { f, sky: sky > .1 && !p.aa }); return }
  let loss = 0, sunk = 0; const pow = s.pow * (f.n || 1); for (const u of S.A) if (u.p === f.b && atWar(S, f.o, u.o) && !(SH(u.t) && u.pr > 0)) { const l = Math.min(u.n * .8, (u.n * .07 + (SH(u.t) ? 260 : 900)) * pow * (u.t === 'sub' ? .5 : 1)); u.n -= l; SH(u.t) ? sunk += l : loss += l; } if (p.d && rnd() < .28 * pow) p.d--; if (p.t > 1 && rnd() < (f.k === 'mis' ? .25 : .08)) p.t--; if (p.aa && rnd() < .15) p.aa = 0; if (p.air > 1 && rnd() < .15) p.air--;
  if (f.o === S.me) S.st.hits++; emit('hit', { f, loss: Math.round(loss), sunk: Math.round(sunk / 1000) })
}

""")
s=R(s,[("for (const p of S.P) if (p.cd > 0) p.cd -= dt;","for (const p of S.P) if (p.cd > 0) p.cd -= dt; for (const u of S.A) if (u.cd > 0) u.cd -= dt;")])
# できごと
s=cut(s,"const EVENTS = [","function choose(S, id, k)","""const EVENTS = [
  { id: 'code', t: '暗号が読めた', h: '数学者たちが、敵の暗号の一部を読みとくことに成功しました。', ok: (S, m) => enemiesOf(S, m).length > 0, c: [['作戦に使う', '攻撃 +8%（60日）', (S, m) => fx(S, m, 'atk', .08, 60, '暗号の解読')], ['守りに使う', '自国の守り +14%（60日）', (S, m) => fx(S, m, 'def', .14, 60, '暗号の解読')], ['ひみつにして研究', '研究費 -20%（80日）', (S, m) => fx(S, m, 'sci', .2, 80, '計算機の研究')]] },
  { id: 'ration', t: '配給の始まり', h: '食料と燃料が足りなくなりそうです。町では行列ができています。', ok: (S, m) => S.day > 60, c: [['平等に分ける', '政治力 +35、税収 -4%（60日）', (S, m) => { S.C[m].pp += 35; fx(S, m, 'tax', -.04, 60, '配給') }], ['軍を先にする', '部隊の費用 -12%（60日）、政治力 -10', (S, m) => { fx(S, m, 'cost', .12, 60, '軍の優先'); S.C[m].pp = Math.max(0, S.C[m].pp - 10) }], ['畑をふやす', 'お金を使い、人員 +15%（120日）', (S, m) => { S.C[m].money -= 3 * taxOf(S, m); fx(S, m, 'man', .15, 120, 'みんなの畑') }]] },
  { id: 'scholar', t: '科学者がたどり着いた', h: 'ふるさとを追われた科学者たちが、助けを求めています。', ok: () => 1, c: [['研究所にむかえる', 'お金を使い、研究費 -22%（90日）', (S, m) => { S.C[m].money -= 3 * taxOf(S, m); fx(S, m, 'sci', .22, 90, '新しい研究所') }], ['大学で教えてもらう', '税収 +6%（120日）', (S, m) => fx(S, m, 'tax', .06, 120, '大学')], ['となりの国へ送る', '近くの国と仲良くなる', (S, m) => { for (const c of neigh(S, m)) addRel(S, m, c, 15) }]] },
  { id: 'factory', t: '工場が夜も動く', h: '町じゅうの人が、交代で工場に入っています。', ok: (S, m) => mods(S, m).res.k > 0, c: [['戦車と船を作る', '戦車と軍艦の費用 -20%（80日）', (S, m) => fx(S, m, 'heavy', .2, 80, '夜の工場')], ['くらしの品も作る', '税収 +9%（90日）', (S, m) => fx(S, m, 'tax', .09, 90, 'くらしの工場')]] },
  { id: 'oil', t: '油田が見つかった', h: '地面の下から黒い油がふき出しました。', ok: (S, m) => core(S, m).some(i => 'dsj'.includes(PV[i].cl)), c: [['国が掘る', '収入 +10%（120日）', (S, m) => fx(S, m, 'tax', .1, 120, '新しい油田')], ['軍に回す', '戦車と軍艦の費用 -20%（90日）', (S, m) => fx(S, m, 'heavy', .2, 90, '軍の燃料')]] },
  { id: 'convoy', t: '輸送船団が来た', h: '嵐をこえて、荷物を山ほど積んだ船団が港に着きました。', ok: (S, m) => core(S, m).some(i => SB[i].length), c: [['食料を配る', '政治力 +30', (S, m) => { S.C[m].pp += 30 }], ['武器を受けとる', '人員が増え、すぐにお金', (S, m) => { S.C[m].mp += manOf(S, m) * 10; S.C[m].money += 5 * taxOf(S, m) }], ['海軍をふやす', '駆逐艦が3隻加わる', (S, m) => addArmy(S, m, 'ship', 3000, pick(core(S, m).filter(i => SB[i].length)))]] },
  { id: 'resist', t: '地下の仲間たち', h: '占領された町で、ひそかに助けてくれる人たちがいます。', ok: (S, m) => S.P.some((p, i) => p.o !== m && PV[i].c === m), c: [['鉄道の情報をもらう', '占領の速さ +25%（60日）', (S, m) => fx(S, m, 'cap', .25, 60, '地下の仲間')], ['仲間を集める', '歩兵 1万5千人が加わる', (S, m) => addArmy(S, m, 'inf', 15000, S.C[m].cap)]] },
  { id: 'winter', t: '記録的な寒さ', h: '川も道もこおりつき、エンジンが動かなくなっています。', ok: (S, m) => (S.mon === 12 || S.mon <= 2) && core(S, m).some(i => PV[i].la > 45), c: [['冬の服を送る', 'お金を使い、守り +12%（60日）', (S, m) => { S.C[m].money -= 3 * taxOf(S, m); fx(S, m, 'def', .12, 60, '冬じたく') }], ['春を待つ', '人員がすぐ増える', (S, m) => { S.C[m].mp += manOf(S, m) * 14 }]] },
  { id: 'rail', t: '鉄道の計画', h: '大陸を横切る鉄道を強くする計画が持ちこまれました。', ok: (S, m) => count(S, m) >= 10, c: [['作る', 'お金を多く使い、税収 +12%（180日）', (S, m) => { S.C[m].money -= 9 * taxOf(S, m); fx(S, m, 'tax', .12, 180, '大陸鉄道') }], ['見送る', '政治力 +10', (S, m) => { S.C[m].pp += 10 }]] },
  { id: 'spy', t: 'スパイをつかまえた', h: '港のカフェで、地図を写していた人がつかまりました。', ok: (S, m) => neigh(S, m).some(c => !allied(S, m, c)), c: [['にせの情報を持たせる', '自国の守り +12%（60日）', (S, m) => fx(S, m, 'def', .12, 60, 'にせの情報')], ['送り返す', '近くの国と少し仲良くなる', (S, m) => { for (const c of neigh(S, m)) addRel(S, m, c, 12) }], ['公開する', '政治力 +25、関係が悪くなる', (S, m) => { S.C[m].pp += 25; for (const c of neigh(S, m)) addRel(S, m, c, -12) }]] },
  { id: 'radio', t: 'ラジオの夜', h: '人びとがラジオの前に集まり、遠くの町のたよりを聞いています。', ok: () => 1, c: [['音楽を流す', '政治力 +18%（90日）', (S, m) => fx(S, m, 'pp', .18, 90, 'ラジオの音楽')], ['世界へ放送する', 'すべての国と少し仲良くなる', (S, m) => { for (const c in S.C) if (c !== m && S.C[c].alive) addRel(S, m, c, 12) }]] },
  { id: 'vol', t: '志願兵が集まる', h: '国を守りたいという人たちが、広場に集まっています。', ok: (S, m) => enemiesOf(S, m).length > 0, c: [['受け入れる', '人員が大きく増える', (S, m) => { S.C[m].mp += manOf(S, m) * 25 }], ['工場で働いてもらう', '部隊の費用 -20%（60日）', (S, m) => fx(S, m, 'cost', .2, 60, '志願の工員')]] },
  { id: 'pilot', t: '若いパイロットたち', h: '飛行学校から、最初の卒業生が飛び立ちました。', ok: (S, m) => S.P.some(p => p.o === m && p.air), c: [['基地を強くする', '首都の空軍基地が1つ上がる', (S, m) => { const p = S.P[S.C[m].cap]; p.air = Math.min(3, p.air + 1) }], ['研究を進める', '航空の技術が1つ進む（Ⅱまで）', (S, m) => { if (tl(S, m, 'air') < 2) S.C[m].tech.air = tl(S, m, 'air') + 1; else S.C[m].money += 4 * taxOf(S, m) }]] },
  { id: 'relief', t: '病院からの手紙', h: '戦場の病院が、薬と包帯を必要としています。', ok: (S, m) => enemiesOf(S, m).length > 0 && S.day > 90, c: [['すぐに送る', 'お金を使い、人員 +20%（90日）', (S, m) => { S.C[m].money -= 4 * taxOf(S, m); fx(S, m, 'man', .2, 90, '戦場の病院') }], ['敵の兵も助ける', '政治力 +20、戦っている国とも関係が良くなる', (S, m) => { S.C[m].pp += 20; for (const c of enemiesOf(S, m)) addRel(S, m, c, 25) }]] }
];
""")
s=s.replace("for (const f of FORM) for (const n of f.need || [])","for (const f of FORM) for (const n of [...(f.need || []), ...Object.keys(FORT), ...AIRB])")
open(B+'sim.js','w').write(s)
# ================= view.js =================
v=ships(rd('view.js')); v=v.replace("SH(","M.SH(")
v=R(v,[("[s[0], ...big(s.slice(1))]","[s[0], ...big(s.slice(1, 5)), s[5], big(s[6])]"),("const TW = phone ? 2048 : 3072","const TW = phone ? 2048 : window.YG_LOW ? 3072 : 4096"),("new T.PlaneGeometry(1500, 1500)","new T.PlaneGeometry(3200, 3200)"),("i < 26000","i < 30000"),
("vec3(.09,.455,.561)","vec3(.075,.33,.44)"),("'#17748f'","'#135470'"),("[[17, '#1a7d97'], [12, '#2089a1'], [7.6, '#2b99ac'], [4.6, '#41adb8'], [2.5, '#6bc7c8'], [1, '#b9ebe0']]","[[15, '#165c78'], [10, '#1a6883'], [6.4, '#237a90'], [3.8, '#3a94a0'], [2, '#64b4b4'], [.8, '#b4dfd4']]"),
("Math.min(cap, p.a * ({ p: .16, d: .045, m: .12, j: .34, s: .05, c: .2 })[p.cl] + 1)","Math.min(cap, p.a * ({ p: .10, d: .02, m: .07, j: .16, s: .03, c: .05 })[p.cl] + 1)"),
("{ jp: 'e', kr: 'e', kp: 'e', cn: 'e', tw: 'e', mn: 'e', vn: 'e' }, SOUTH = 'la kh th mm my sg bn id ph tl in bd lk np bt mv'.split(' ')","p => p.lo > 95 && p.la > 20 && p.la < 52 ? 'e' : p.lo > 66 && p.la < 30 && p.la > -12 ? 's' : p.cl === 'j' && p.la < 20 ? 's' : p.la > 10 && p.la < 41 && p.lo > -18 && p.lo < 76 && p.c !== 'it' && p.c !== 'es' && p.c !== 'gr' ? 'w' : 'u'"),
("g = REG[p.c] || (SOUTH.includes(p.c) ? 's' : 'w'), y","g = REG(p), y"),("const n = { e: 0, s: 0, w: 0, t: 0 }","const n = { e: 0, s: 0, w: 0, t: 0, u: 0 }"),
("for (const [k, n] of [['inf', 900], ['tank', 320], ['ship', 260], ['boat', 160]])","for (const [k, n] of [['inf', 700], ['mot', 240], ['art', 240], ['tank', 260], ['para', 120], ['ship', 180], ['sub', 120], ['bb', 100], ['cv', 80], ['boat', 160]])"),
("ftx.minFilter = T.LinearFilter","ftx.minFilter = T.LinearFilter"),("C.td = clamp(C.td, 11, 235); C.tx = clamp(C.tx, BX[0] * .8, BX[2] * .86); C.tz = clamp(C.tz, BX[1] * .8, BX[3] * .75)","C.td = clamp(C.td, 11, 430); C.tx = clamp(C.tx, BX[0] * .96, BX[2] * .96); C.tz = clamp(C.tz, BX[1] * .8, BX[3] * .85)"),
("const ls = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]));","const ls = pts.slice(1).map((b, i) => { const l = Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]); return l > BW * .6 ? 1e-6 : l });"),
("pts = s ? [[x, z], [s[1], s[2]], [s[3], s[4]], PV[j].p] : [[x, z], PV[j].p]","pts = s ? [[x, z], ...pairs(s[6]), PV[j].p] : [[x, z], PV[j].p]"),("sea = !sh && pts.length > 2 && q[3] === 1","sea = !sh && pts.length > 2 && q[3] >= 1 && q[3] < pts.length - 2"),
("['西安', '蘭州', '酒泉', 'ハミ', 'ウルムチ', 'アルマトイ', 'タシケント', 'サマルカンド', 'ブハラ', 'マル', 'マシュハド', 'テヘラン', 'ケルマーンシャー', 'バグダード', 'デリゾール', 'アレッポ']","['モスクワ', 'ゴーリキー', 'カザン', 'スヴェルドロフスク', 'オムスク', 'ノヴォシビルスク', 'クラスノヤルスク', 'イルクーツク', 'チタ', 'チチハル', 'ハルビン', 'ウラジオストク']"),
("const t = c.t - k * .0052 *","const t = c.t - k * .0030 *"),("H + (live ? Math.abs(Math.sin(tt * 4 + k)) * .03 : 0)","H"),
("CAMEL), 36","CAMEL), 36"),("f.k === 'air' ? 2.6","f.k !== 'mis' ? 2.6"),("if (f.k === 'air') pa","if (f.k !== 'mis') pa"),
("k % 8 * 96, (k / 8 | 0) * 72, 96, 72,","k % 8 * 128, (k / 8 | 0) * 96, 128, 96,"),("{ o: '油', r: '米', i: '鉄', t: '茶', g: '宝', k: '半' }","{ o: '油', r: '食', i: '鉄', t: 'ゴ', g: '金', k: '工' }"),
("V.num = (n, t) => t === 'ship' ?","V.num = (n, t) => M.SH(t) ?"),("w.m === 'everest' ? 1.7 : w.m === 'fuji' ? 1.45 : 1.25","1.2"),("g2.lineTo(p[0], p[1]) } a = i })","L[q - 1] && Math.abs(L[q][0] - L[q - 1][0]) > BW * .6 ? g2.moveTo(p[0], p[1]) : g2.lineTo(p[0], p[1]) } a = i })"),
("k = u.o + (M.SH(u.t) ? 's' : '')","k = u.o + (M.SH(u.t) ? 's' : '') + (d < 46 ? u.t : '')"),("const d = C.d, me = S.me, RC = []","const d = C.d, me = S.me, RC = []"),
("d: 150, yaw: 0, tx: 0, tz: 0, td: 150","d: 260, yaw: 0, tx: 0, tz: 0, td: 260"),("M.edge(j.a, j.b, 1).d * SC","M.edge(j.a, j.b, 1).d * SC"),
("inst(MD.merge([[MD.cyl(.035, .045, 2, 6), '#f5f1e6', 0, 1], [MD.ball(.08), '#ffc62e', 0, 2.03]]), 60)","inst(MD.merge([[MD.cyl(.035, .045, 2, 6), '#f5f1e6', 0, 1], [MD.ball(.08), '#ffc62e', 0, 2.03]]), 80)"),("A = inst(g, 60), B = inst(MD.hull(g, .05), 60, omat)","A = inst(g, 80), B = inst(MD.hull(g, .05), 80, omat)"),
("bk.k","bk.k") if False else ("const RCOL = { o: '#3f4652'","const RCOL = { o: '#3f4652'")])
# 札に兵科のしるし
v=R(v,[("const tx = V.num(o.n, o.t),","const tx = (d < 46 && M.SH(o.t) ? { ship: '駆', sub: '潜', bb: '戦艦', cv: '空母' }[o.t] + ' ' : '') + V.num(o.n, o.t),")])
open(B+'view.js','w').write(v)
# ================= ui.js =================
u=ships(rd('ui.js')); u=re.sub(r"(?<![\w.])SH\(","M.SH(",u); u=u.replace("trainT === 'ship'","M.SH(trainT)")
u=R(u,[("control-asia-1","control-ww2-1"),("new Date(2030, 0, 1)","new Date(1939, 8, 1)"),("me = 'jp', diff = 1","me = 'jp', diff = 1, hst = 1"),("M.newGame(me, diff)","M.newGame(me, diff, hst)"),("M.newGame(S.me, S.diff)","M.newGame(S.me, S.diff, S.hst)"),
("アジアの半分","世界の半分"),("アジアを制覇","世界を制覇"),("アジアの名所をそろえた","世界の拠点をそろえた"),("'アジア連邦'","'世界連邦'"),("なれる昔の国","作れる連邦"),("'アジア日本国'","'世界日本国'"),("歴史の国を樹立","新しい連邦を樹立"),("昔の国名と国旗に変わります","新しい国名と旗に変わります"),
("const SEAL = { caravan: '商', harvest: '米', scholar: '学', typhoon: '風', oil: '油', fest: '祭', pirate: '賊', horse: '馬', rail: '鉄', spy: '密', monk: '賢', film: '映', reform: '改', chip: '工', vol: '志', treasure: '宝' }","const SEAL = { code: '暗', ration: '配', scholar: '学', factory: '工', oil: '油', convoy: '船', resist: '密', winter: '寒', rail: '鉄', spy: '密', radio: '波', vol: '志', pilot: '空', relief: '医' }"),
("    case 'typhoon':","    case 'tl': sfx.war(); V.dirty(); if (d.a) ask({ t: d.t, h: `<div class=\"ev\"><span aria-hidden=\"true\">報</span><p>${d.h}</p></div>`, pick: 1, b: [['歴史のとおりに動く', 'r', () => say(M.tlGo(S, d.i)), ''], ['別の道をえらぶ', '', () => { }, 'あとから宣戦布告もできます']] }); else { note(d.h, 'x'); ask({ t: d.t, h: `<div class=\"ev\"><span aria-hidden=\"true\">報</span><p>${d.h}</p></div><p style=\"color:var(--sub);font-size:14px\">${date(S.day)}のニュース</p>`, b: [['わかった', 'g', () => { }]] }) } break;\n    case 'drop': V.boom(d.f.b); if (my(d.f.o, S.P[d.f.b].o)) { toast(PV[d.f.b].n + 'に空挺兵が降りました（' + man(d.n) + '人）', d.f.o === S.me ? 'ok' : 'bad'); sfx.boom() } break;\n    case 'typhoon':"),
("case 'war': V.dirty(); note(","case 'war': V.dirty(); if (d.q && !my(d.a, d.b)) { note(nm(d.a) + 'と' + nm(d.b) + 'が戦争状態に'); break } note("),
("(d.f.k === 'air' ? 'を空爆' : 'にミサイル命中') + (d.loss ? '：' + man(d.loss) + '人の損害' : '')","(d.f.k === 'mis' ? 'にロケット命中' : 'を空爆') + (d.loss ? '：' + man(d.loss) + '人の損害' : '') + (d.sunk ? '　船 ' + d.sunk + '隻をしずめた' : '')"),
("'の対空砲が撃ち落としました'","(d.sky ? 'の近くで、戦闘機が迎え撃ちました' : 'の対空砲が撃ち落としました')"),
("${mode.k === 'air' ? '空爆する都市' : 'ミサイルの目標'}をタップ","${{ air: '空爆する都市', cv: '艦載機で空爆する都市', mis: 'ロケットの目標', para: '空挺兵がおりる都市' }[mode.k]}をタップ"),
("${btn('split', '分割'","${L.length === 1 && u.t === 'cv' ? btn('cvair', ic('plane') + '艦載機', u.cd > 0 ? 'あと' + Math.ceil(u.cd) + '日' : yen(M.strikeInfo(S, S.me, 'cv').cost), 'r', u.cd > 0 || u.pr > 0 || !M.enemiesOf(S, S.me).length) : ''}${L.length === 1 && u.t === 'para' ? btn('drop', ic('plane') + '空からおりる', S.P[u.p].air ? yen(M.strikeInfo(S, S.me, 'para').cost) : '空軍基地が必要', 'r', !S.P[u.p].air || S.P[u.p].o !== S.me || u.pr > 0 || !M.enemiesOf(S, S.me).length) : ''}${btn('split', '分割'"),
("P.air ? '<span><b>空軍基地あり</b></span>' : ''","P.air ? `<span>空軍基地 <b>${M.ROM[P.air - 1]}</b></span>` : ''"),
("P.cd > 0 || !M.enemiesOf(S, S.me).length) : btn('b-air', ic('plane') + '空軍基地', yen(M.AIRCOST), '', C.money < M.AIRCOST)}","P.cd > 0 || !M.enemiesOf(S, S.me).length) : ''}${P.air >= 3 ? '' : btn('b-air', ic('plane') + (P.air ? '基地を強化' : '空軍基地'), yen(M.AIRCOST * (1 + P.air)), '', C.money < M.AIRCOST * (1 + P.air))}"),
("'ミサイル', C.mcd","'ロケット', C.mcd"),
("`<div class=\"seg\" style=\"margin-bottom:12px\"><button data-a=\"tt:inf\" aria-pressed=\"${trainT === 'inf'}\">歩兵</button><button data-a=\"tt:tank\" aria-pressed=\"${trainT === 'tank'}\">戦車</button>${M.SB[i].length ? `<button data-a=\"tt:ship\" aria-pressed=\"${sh}\">軍艦</button>` : ''}</div>","`<div class=\"seg seg2\" style=\"margin-bottom:12px\">${Object.keys(M.UNIT).filter(k => !M.SH(k) || M.SB[i].length).map(k => `<button data-a=\"tt:${k}\" aria-pressed=\"${trainT === k}\"${M.unlocked(S, S.me, k) ? '' : ' style=\"opacity:.5\"'}>${M.UNIT[k].n}</button>`).join('')}</div>"),
("<p><b>戦車を作るには、技術「機甲Ⅰ」の研究が必要です。</b></p>","<p><b>${U.n}を作るには、技術「${M.TECH[(U.need || ['inf'])[0]].n}${M.ROM[(U.need || [0, 1])[1] - 1]}」の研究が必要です。</b></p>"),
("trainN = v === 'ship' ? 3000 : 20000","trainN = M.SH(v) ? 3000 : 20000"),
("case 'pickhere':","case 'cvair': case 'drop': { const u = L[0], kk = k === 'drop' ? 'para' : 'cv'; if (!u) break; mode = { k: kk, a: u.id }; const r = M.strikeInfo(S, m, kk).range; V.targets = PV.map((_, j) => j).filter(j => M.atWar(S, m, S.P[j].o) && M.dist(u.p, j) <= r); if (!V.targets.length) { mode = null; V.targets = null; say({ ok: 0, m: '届く範囲に敵の都市がありません' }) } break }\n    case 'pickhere':"),
("REGS = { all: ['すべて'], e: ['東', 'jp kr kp cn tw mn ru'], s: ['東南', 'vn la kh th mm my sg bn id ph tl'], i: ['南', 'in pk bd lk np bt mv'], c: ['中央', 'kz uz tm kg tj af'], w: ['西', 'ir iq sy tr lb il ps jo sa ye om ae qa bh kw cy ge am az'] }","REGS = { all: ['すべて'], big: ['大国', 'us su de gb jp fr it cn'], eu: ['欧州'], as: ['アジア'], me: ['中東'], af: ['アフリカ'], am: ['米大陸'], oc: ['大洋州'] }"),
("REGS[reg][1].split(' ').includes(c)","(REGS[reg][1] ? REGS[reg][1].split(' ').includes(c) : C0[c].rg === reg)"),
("p > 30 ? 1 : p > 14 ? 2 : p > 7.5 ? 3 : p > 4.6 ? 4 : 5","p > 24 ? 1 : p > 13 ? 2 : p > 6.5 ? 3 : p > 3.4 ? 4 : 5"),
("PV.findIndex(p => p.c === c && p.cap), L = PV.filter(p => p.c === c)","PV.findIndex(p => p.c === c && p.cap), L = PV.filter(p => (p.o || p.c) === c)"),
("innerWidth < innerHeight ? 230 : 190","innerWidth < innerHeight ? 420 : 330"),("V.cam.tz = 4; V.cam.td","V.cam.tz = -20; V.cam.td"),
("const setDiff = () => {","$('hst').onclick = e => { const b = e.target.closest('button'); if (b) { hst = +b.dataset.h; setDiff(); title() } }; const setDiff = () => { for (const b of $('hst').children) b.setAttribute('aria-pressed', +b.dataset.h === hst);"),
("toast('まずは国策を選んで、首都を育てましょう')","toast(S.hst && M.enemiesOf(S, S.me).length ? '戦争が始まっています。国境に部隊を集めましょう' : 'まずは国策を選んで、首都を育てましょう')")])
u=u.replace("名所","拠点")
i=u.index("  help() {"); j=u.index("<h3>設定</h3>",i)
u=u[:i]+"""  help() { return ['遊び方と設定', `<h3>勝ち方</h3><p>どちらかを達成すると勝ちです。<br>・${M.N}都市のうち半分（${M.WINP}都市）を支配する<br>・20ある拠点のうち${M.WINW}を手に入れる<br>勝ったあとも続けて、世界のすべてを目指せます。</p><h3>戦争の流れ</h3><p>1. 相手の都市をタップして「戦争を正当化」（10日かかります）<br>2. 準備ができたら「宣戦布告」<br>3. 自分の部隊をタップ → 敵の都市をタップで攻撃<br>4. 部隊を敵の都市に置いておくと占領が進みます<br>5. 首都をとって都市の7割ほどを占領すると、相手は降伏します</p><h3>陸の部隊</h3><p>・歩兵：安い。守りの主力<br>・機械化歩兵：速い<br>・砲兵：とりでや山にこもる敵に強い<br>・戦車：強くて速い<br>・空挺兵：空軍基地から、敵の都市へ直接おりる</p><h3>海の部隊</h3><p>・駆逐艦は潜水艦に、潜水艦は戦艦と空母に、空母は戦艦に強い<br>・空母を1つだけ選ぶと「艦載機」で空爆できます<br>・敵の港に軍艦を置くと、税収が半分になります<br>・敵の軍艦がいる海を渡ると、部隊が大きな損害を受けます</p><h3>空</h3><p>・空軍基地は3段階。近くの基地の戦闘機が、敵の飛行機を迎え撃ちます<br>・対空砲も敵の飛行機を落とします</p><h3>土地と季節</h3><p>・山岳と密林は進みにくく、守る側が有利です<br>・12〜2月は北に雪がつもり、攻めこむ軍の兵が減ります<br>・6〜9月は南アジアが雨季になり、移動が遅くなります</p><h3>史実の流れ</h3><p>はじめる時に「あり」を選ぶと、1939年からの世界の動きに合わせて、国どうしの戦争や同盟が起こります。自分の国の番になったら、従うかどうかを選べます。</p><h3>操作</h3><p>ドラッグで移動、ホイール（2本指）で拡大、右ドラッグで回転。左下の小さい地図をタップすると、そこへ移動します。<br>キーボード：スペースで一時停止、1〜3で速さ、WASDで移動、Mで音楽、Escで閉じる</p>"""+u[j:]
i=u.index("10日ごとに、このブラウザへ"); j=u.index("</p>`] },",i)
u=u[:i]+"10日ごとに、このブラウザへ自動でセーブします。1939年ごろの世界をもとにした架空のゲームです。国旗は1939年ごろのものをもとにしています（ドイツの旗は、まん中の印を入れていません）。国の強さ・国境はゲーム用に簡単にしたもので、どの国の主張や行いを支持するものでもありません。海岸線は公開地図データ Natural Earth をもとにしています。"+u[j:]
open(B+'ui.js','w').write(u)
# ================= net.js =================
n=ships(rd('net.js')); n=re.sub(r"(?<![\w.])SH\(","M.SH(",n)
n=R(n,[("M.newGame(E.me, 2)","M.newGame(E.me, 2, 0)"),("S.ally = {}; S.trade = {};","S.ally = {}; S.trade = {}; S.war = {};"),("アジアの半分か 12 の名所","世界の半分か 12 の拠点")])
open(B+'net.js','w').write(n)
print('ok')
# ================= models.js =================
m=rd('models.js')
i=m.index("  ship: [[[box(.5, .3, 1.7)"); j=m.index("};\nconst JUNK",i)
m=m[:i]+r"""  mot: [[[box(.62, .26, .5), W, 0, .42, .5], [box(.56, .22, .34), '#e8e8e8', 0, .62, .34], [box(.66, .34, .86), '#dcdcdc', 0, .5, -.34], [box(.68, .12, .88), '#f2f2f2', 0, .72, -.34]], [[box(.5, .16, .02), '#9fc4d8', 0, .63, .515], [box(.66, .12, 1.3), INK, 0, .26, .04], ...[[-.3, .5], [.3, .5], [-.3, -.22], [.3, -.22], [-.3, -.56], [.3, -.56]].flatMap(([x, z]) => [[cyl(.15, .15, .12, 12), '#22262a', x, .16, z, 0, 0, PI / 2], [cyl(.07, .07, .13, 8), '#8f9aa1', x, .16, z, 0, 0, PI / 2]]), ...[-.18, .18].flatMap(x => [-.6, -.34, -.08].flatMap(z => [[ball(.085, 8, 6), SKIN, x, .86, z], [new T.SphereGeometry(.1, 8, 5, 0, 6.3, 0, 1.6), '#5a6a4a', x, .88, z]])), [box(.4, .04, .03), '#f4e6a8', 0, .4, .765]]],
  art: [[[box(.6, .42, .05), W, 0, .48, .1], [box(.22, .14, .5), '#e4e4e4', 0, .46, -.06], [cyl(.4, .42, .06, 16), '#dcdcdc', 0, .03, -.1]], [[cyl(.05, .065, 1.15, 10), '#46525a', 0, .62, .56, PI / 2 - .3], [cyl(.08, .08, .12, 10), '#2f383e', 0, .8, 1.1, PI / 2 - .3], [cyl(.075, .075, .36, 8), '#5a666e', 0, .5, .16, PI / 2 - .3], ...[-.38, .38].flatMap(x => [[cyl(.25, .25, .07, 16), '#2a2e32', x, .25, .02, 0, 0, PI / 2], [cyl(.17, .17, .08, 10), '#7a858c', x, .25, .02, 0, 0, PI / 2]]), [box(.07, .07, .95), '#4a555c', -.17, .16, -.52, .12, .22], [box(.07, .07, .95), '#4a555c', .17, .16, -.52, .12, -.22], [cyl(.05, .05, .2, 8), '#c9a24a', .44, .1, -.4], [cyl(.05, .05, .2, 8), '#c9a24a', .54, .1, -.3], [box(.26, .16, .2), '#7a6a45', -.5, .14, -.42]]],
  para: [[[ball(.52, 14, 8).scale(1, .62, 1), W, 0, 1.32], [cyl(.16, .2, .36), W, 0, .5], [box(.14, .26, .16), '#d5d5d5', -.09, .24], [box(.14, .26, .16), '#d5d5d5', .09, .24], [box(.09, .4, .1), '#ececec', -.2, .78, 0, 0, 0, .3], [box(.09, .4, .1), '#ececec', .2, .78, 0, 0, 0, -.3], [new T.SphereGeometry(.17, 12, 6, 0, 6.3, 0, 1.6), '#dcdcdc', 0, .82, 0], [cyl(.34, .38, .08, 16), W, 0, .04]], [[ball(.13, 10, 8), SKIN, 0, .79, .02], ...[0, 1, 2, 3, 4, 5].map(k => [cyl(.008, .008, .62, 4), '#3a3f44', Math.cos(k * 1.047) * .3, 1.02, Math.sin(k * 1.047) * .3, Math.sin(k * 1.047) * .52, 0, -Math.cos(k * 1.047) * .52]), [ball(.525, 14, 4).scale(1, .12, 1), '#c8d0d4', 0, 1.24], [box(.24, .24, .12), '#7a6a45', 0, .56, -.18]]],
  ship: [[[box(.36, .22, 1.6), W, 0, .11], [new T.ConeGeometry(.255, .6, 4).rotateY(PI / 4).scale(1, 1, .6), W, 0, .11, 1.09, PI / 2], [box(.24, .16, .42), '#ececec', 0, .3, .22]], [[box(.3, .03, 1.5), '#8d7a58', 0, .232], [box(.38, .05, 1.62), '#7a2a22', 0, .0], [box(.2, .16, .2), '#dfe6e9', 0, .46, .26], [box(.21, .05, .1), '#2b5f80', 0, .48, .33], [cyl(.018, .025, .56, 6), '#46525a', 0, .74, .2], [box(.2, .02, .02), '#46525a', 0, .86, .2], [cyl(.07, .085, .24, 10), '#5a666e', 0, .36, -.1, -.12], [cyl(.07, .085, .24, 10), '#5a666e', 0, .36, -.4, -.12], ...[.62, -.68].flatMap(z => [[cyl(.09, .1, .1, 10), '#7e8b93', 0, .29, z], [cyl(.018, .018, .32, 6), '#39424a', 0, .33, z + (z > 0 ? .2 : -.2), PI / 2]])]],
  sub: [[[ball(1, 12, 14).scale(.18, .18, .98), W, 0, .04], [box(.2, .24, .44), '#e8e8e8', 0, .26, .04], [box(.13, .08, .16), '#dcdcdc', 0, .4, .1]], [[box(.12, .02, 1.4), '#6b6250', 0, .2], [cyl(.012, .012, .34, 5), '#39424a', -.02, .56, .06], [cyl(.012, .012, .26, 5), '#39424a', .04, .52, -.02], [cyl(.018, .018, .3, 6), '#39424a', 0, .27, .52, PI / 2], [cyl(.045, .05, .08, 8), '#46525a', 0, .24, .4], [box(.5, .02, .12), '#4a555c', 0, .04, -.72], [box(.02, .3, .14), '#4a555c', 0, .1, -.84], [cyl(.005, .005, .9, 4), '#39424a', 0, .36, .46, PI / 2 - .25]]],
  bb: [[[box(.62, .3, 2.1), W, 0, .13], [new T.ConeGeometry(.438, .8, 4).rotateY(PI / 4).scale(1, 1, .48), W, 0, .13, 1.44, PI / 2], [new T.ConeGeometry(.438, .4, 4).rotateY(PI / 4).scale(1, 1, .48), W, 0, .13, -1.24, -PI / 2], [box(.42, .16, .9), '#ececec', 0, .37, -.06]], [[box(.54, .04, 2.0), '#a08a60', 0, .295], [box(.65, .07, 2.12), '#7a2a22', 0, -.01], [box(.26, .3, .24), '#dfe6e9', 0, .58, .18], [box(.2, .24, .18), '#c9d2d6', 0, .84, .16], [box(.24, .05, .1), '#2b5f80', 0, .86, .24], [box(.3, .04, .04), '#46525a', 0, 1.02, .16], [cyl(.02, .03, .5, 6), '#46525a', 0, 1.2, .14], [cyl(.11, .13, .36, 12), '#5a666e', 0, .6, -.16, -.12], [cyl(.115, .115, .05, 12), '#22262a', 0, .78, -.18, -.12], [cyl(.02, .03, .6, 6), '#46525a', 0, .74, -.42],
    ...[[.92, .36], [.56, .46], [-.86, .36]].flatMap(([z, y]) => [[cyl(.17, .19, .12, 12), '#8a969d', 0, y, z], [box(.26, .1, .22), '#9aa6ac', 0, y + .08, z], ...[-.07, 0, .07].map(x => [cyl(.018, .022, .46, 6), '#39424a', x, y + .1, z + (z > 0 ? .3 : -.3), PI / 2 - (z > 0 ? .1 : -.1)])]), ...[-.24, .24].flatMap(x => [-.3, 0, .3].map(z => [cyl(.04, .05, .07, 7), '#7e8b93', x, .42, z]))]],
  cv: [[[box(.6, .34, 2.1), W, 0, .15], [new T.ConeGeometry(.42, .6, 4).rotateY(PI / 4).scale(1, 1, .55), W, 0, .15, 1.34, PI / 2], [box(.18, .26, .46), '#ececec', .34, .58, .1]], [[box(.86, .05, 2.6), '#8f7a55', -.02, .43, .02], [box(.63, .07, 2.12), '#7a2a22', 0, .01], ...[-.9, -.5, -.1, .3, .7, 1.1].map(z => [box(.03, .054, .24), '#f4efdc', -.06, .431, z]), [box(.84, .054, .04), '#f4efdc', -.02, .431, -1.18], [box(.13, .2, .14), '#dfe6e9', .34, .8, .18], [cyl(.02, .025, .44, 6), '#46525a', .34, 1.04, .12], [cyl(.06, .07, .2, 8), '#5a666e', .36, .78, -.04, 0, 0, -.2], ...[[-.22, -.8], [.08, -.8], [-.22, -.48], [.08, -.48], [-.1, .5]].flatMap(([x, z]) => [[box(.24, .02, .06), '#d8dde0', x, .49, z], [box(.035, .035, .2), '#d8dde0', x, .49, z - .02], [box(.09, .015, .04), '#d8dde0', x, .49, z - .11]])]],
  boat: [[[box(.55, .25, 1.2), W, 0, .1], [box(.5, .3, .06), W, 0, .24, .62, -.3]], [[box(.6, .06, 1.24), '#4a5560', 0, .24, 0], [box(.3, .26, .24), '#c9d2d6', 0, .36, -.44], ...[[-.14, .3], [.14, .3], [-.14, .04], [.14, .04], [-.14, -.2], [.14, -.2]].flatMap(([x, z]) => [[box(.13, .18, .12), '#5e6f4a', x, .34, z], [ball(.07, 7, 5), SKIN, x, .47, z], [new T.SphereGeometry(.085, 7, 4, 0, 6.3, 0, 1.6), '#4a5a3c', x, .49, z]])]],
"""+m[j:]
i=m.index("const JUNK = "); j=m.index("// 木:",i)
m=m[:i]+r"""const JUNK = [[box(.3, .16, 1.1), '#5a4a42', 0, .08], [cone(.2, .3, 4).rotateY(PI / 4), '#5a4a42', 0, .08, .66, PI / 2], [box(.26, .02, 1.0), '#a08a60', 0, .17], [box(.24, .2, .22), '#ece6d6', 0, .27, -.1], [cyl(.05, .06, .2, 8), '#b8452f', 0, .44, -.14], [box(.18, .1, .22), '#7a8a5a', 0, .22, .3], [box(.18, .1, .2), '#c09a4a', 0, .22, -.4], [cyl(.012, .012, .36, 5), '#3a3f44', 0, .36, .12], [cyl(.012, .012, .36, 5), '#3a3f44', 0, .36, .46]];
const prop = (x, z) => [[cyl(.055, .06, .3, 8), '#8a9298', x, -.01, z, PI / 2], [box(.34, .015, .015), '#2a2e32', x, -.01, z + .17, 0, 0, .6], [cone(.03, .06, 6), '#c8a23a', x, -.01, z + .18, PI / 2]];
const PLANE = [[cyl(.1, .045, 1.25, 10), '#8f9a7a', 0, 0, -.1, PI / 2], [ball(.1, 10, 7), '#b9d4e0', 0, 0, .52], [box(1.7, .035, .3), '#7f8a6a', 0, .01, .12], [box(.02, .037, .3), '#e8e2cc', -.62, .01, .12], [box(.02, .037, .3), '#e8e2cc', .62, .01, .12], [box(.62, .03, .18), '#7f8a6a', 0, .02, -.62], [box(.03, .22, .18), '#7f8a6a', -.29, .1, -.62], [box(.03, .22, .18), '#7f8a6a', .29, .1, -.62], [ball(.07, 8, 6), '#b9d4e0', 0, .1, .16], ...prop(-.36, .26), ...prop(.36, .26)];
const MISSILE = [[cyl(.09, .09, .8, 10), '#e8e2d2', 0, 0, 0, PI / 2], [cone(.09, .34, 10), '#d8452f', 0, 0, .57, PI / 2], [cyl(.092, .092, .12, 10), '#2a2e32', 0, 0, .1, PI / 2], [box(.4, .025, .2), '#2a2e32', 0, 0, -.36], [box(.025, .4, .2), '#2a2e32', 0, 0, -.36], [cone(.07, .3, 8), '#ffb13d', 0, 0, -.54, -PI / 2]];
"""+m[j:]
m=R(m,[("const HOUSE = { e:","const HOUSE = { u: [[box(.22, .22, .26), '#efe4cf', 0, .11], [roof(.32, .2, .38), '#b5533c', 0, .32], [box(.05, .16, .05), '#8a5a4a', .07, .4, -.06], [box(.06, .1, .02), '#5a4030', 0, .05, .135], [box(.05, .05, .02), '#7fa8bc', -.06, .16, .135], [box(.05, .05, .02), '#7fa8bc', .06, .16, .135]], e:")])
i=m.index("const CAMEL = "); j=m.index("// 名所",i); m=m[:i]+"const CAMEL = [[box(.2, .2, .5), '#3f5f4a', 0, .2], [box(.22, .03, .52), '#2a2e32', 0, .31], [box(.205, .05, .4), '#e8dca8', 0, .23], ...[-.17, .17].flatMap(z => [-.1, .1].map(x => [cyl(.05, .05, .03, 8), '#22262a', x, .05, z, 0, 0, PI / 2]))];\n"+m[j:]
i=m.index("const WONDER = {"); j=m.index("window.MODEL",i)
m=m[:i]+r"""const WONDER = {
  canal: [[box(2, .1, 1.1), '#c9b98a', 0, .05], [box(2.02, .11, .5), '#3f9ac0', 0, .055], ...[-.55, .2, .8].flatMap(x => [[box(.12, .34, .14), '#8a8f92', x, .2, .32], [box(.12, .34, .14), '#8a8f92', x, .2, -.32], [box(.06, .24, .28), '#4a555c', x, .16, .13, 0, .3], [box(.06, .24, .28), '#4a555c', x, .16, -.13, 0, -.3]]), ...JUNK.map(p => [p[0], p[1], (p[4] || 0) * 1 - .15, (p[3] || 0) + .08, p[2] || 0, 0, PI / 2]).slice(0, 0), [box(.7, .14, .22), '#b8452f', -.18, .18, 0], [box(.16, .16, .16), '#f4efe0', -.38, .32, 0], [cyl(.04, .05, .14, 8), '#22262a', -.38, .46, 0], [box(.34, .3, .3), '#e8dcc0', .5, .25, .48], [roof(.42, .14, .38), '#b5533c', .5, .47, .48]],
  fort: [[cyl(.95, 1.1, .3, 6), '#9a9484', 0, .15], [cyl(.7, .78, .34, 6), '#aba594', 0, .46], ...row(6, i => [[cyl(.17, .2, .58, 8), '#b8b2a0', Math.cos(i * 1.047) * .86, .4, Math.sin(i * 1.047) * .86], [cyl(.2, .2, .06, 8), '#8a8474', Math.cos(i * 1.047) * .86, .71, Math.sin(i * 1.047) * .86]]), [cyl(.3, .34, .3, 10), '#8f8a7a', 0, .76], [dome(.28), '#5a666e', 0, .9], [cyl(.045, .055, .8, 8), '#39424a', -.07, 1.0, .42, PI / 2 - .2], [cyl(.045, .055, .8, 8), '#39424a', .07, 1.0, .42, PI / 2 - .2], [cyl(.015, .015, .5, 5), '#5a4030', 0, 1.36, -.1], [box(.26, .16, .01), '#ffc62e', .14, 1.5, -.1]],
  port: [[box(1.9, .12, .9), '#a8a294', 0, .06, -.2], [box(1.9, .05, .5), '#3f9ac0', 0, .03, .5], [box(.6, .46, .5), '#b5785a', -.6, .35, -.3], [roof(.86, .2, .74), '#5a4a4a', -.6, .67, -.3], ...[.1, .72].flatMap(x => [[box(.07, .9, .07), '#d8903a', x - .12, .55, -.1], [box(.07, .9, .07), '#d8903a', x + .12, .55, -.1], [box(.34, .08, .1), '#d8903a', x, 1.0, -.1], [box(.06, .06, .9), '#d8903a', x, 1.08, .16], [cyl(.008, .008, .5, 4), '#22262a', x, .84, .5]]), ...UNIT.ship[0].map(p => [p[0], '#8a969d', (p[2] || 0) + .4, (p[3] || 0) + .02, (p[4] || 0) * 0 + .52, p[5] || 0]).slice(0, 0), [box(1.0, .16, .26), '#8a969d', .4, .1, .52], [box(.3, .16, .18), '#b9c4c9', .4, .26, .52], [cyl(.05, .06, .16, 8), '#5a666e', .3, .4, .52]],
  works: [[box(1.8, .08, 1.1), '#8f8a7c', 0, .04], ...[-.55, -.1, .35].flatMap(x => [[box(.44, .42, .8), '#b0634a', x, .29, .05], [box(.24, .18, .82), '#c9d2d6', x + .08, .56, .05, 0, 0, .5], [box(.3, .1, .02), '#9fc4d8', x, .3, .46]]), ...[[.72, 1.3], [.92, 1.05], [.76, .9]].flatMap(([x, h], i) => [[cyl(.08, .12, h, 10), '#a0543f', x, h / 2, -.3 + i * .3], [cyl(.085, .085, .08, 10), '#f0ece0', x, h - .1, -.3 + i * .3], [ball(.13, 8, 6), '#d8dcde', x + .06, h + .12, -.3 + i * .3], [ball(.18, 8, 6), '#e8ecee', x + .2, h + .3, -.34 + i * .3]]), [box(.3, .12, .4), '#5a6a4a', -.5, .14, .7], [box(.18, .08, .2), '#6a7a5a', -.5, .24, .68]],
  oil: [[cyl(.9, 1.0, .06, 18), '#b09a6a', 0, .03], ...[[-.36, -.1, 1.3], [.4, .2, 1.0]].flatMap(([x, z, h]) => [...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [cyl(.018, .026, h, 5), '#4a3a30', x + a * .12, h / 2, z + b * .12, b * -.13, 0, a * .13]), ...[.2, .45, .7].map(t => [box(.34 * (1 - t * .7), .025, .34 * (1 - t * .7)), '#5a4a3c', x, h * t, z]), [box(.12, .07, .12), '#b8452f', x, h, z]]), ...[[.1, -.5], [.5, -.45], [-.3, .5]].flatMap(([x, z]) => [[cyl(.18, .18, .26, 14), '#d8dcde', x, .16, z], [cyl(.182, .182, .04, 14), '#c8452f', x, .22, z], [dome(.17).scale(1, .3, 1), '#eef1f2', x, .29, z]]), [cone(.08, .3, 8), '#ffb13d', .4, 1.2, .2]],
  radar: [[box(1.5, .06, 1), '#6f9a58', 0, .03], [box(.5, .26, .34), '#e8dcc0', -.4, .19, .2], [roof(.7, .16, .5), '#5a6a72', -.4, .4, .2], ...[-.1, .3, .7].flatMap(x => [...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [cyl(.014, .02, 1.3, 4), '#8a969d', x + a * .07, .68, -.2 + b * .07, b * -.06, 0, a * .06]), ...[.4, .75, 1.1].map(y => [box(.2, .02, .2), '#a9b4ba', x, y, -.2])]), [box(1.0, .012, .012), '#46525a', .3, 1.26, -.2], [cyl(.26, .1, .1, 16), '#dfe6e9', -.42, .74, .2, .9], [cyl(.02, .02, .3, 5), '#46525a', -.42, .58, .16]],
  camp: [[cone(.8, .8, 7), '#7f8a7a', .5, .4, -.4], [cone(.6, .56, 6), '#8f9a8a', -.4, .28, -.5], [cone(.26, .28, 7), '#fff', .5, .68, -.4], ...[-.5, 0, .5].flatMap((x, i) => [[roof(.42, .3, .42), i % 2 ? '#8a7a50' : '#6f7a52', x, .15, .35], [box(.08, .16, .01), '#3a3226', x, .08, .56]]), [box(1.7, .02, .16), '#c9b08a', 0, .01, .75], ...UNIT.mot[1].slice(0, 0), [box(.2, .16, .34), '#5f6f48', .1, .12, .76], [cyl(.012, .012, .7, 5), '#5a4030', -.8, .35, .2], [box(.26, .16, .01), '#d8452f', -.67, .62, .2]],
  mine: [[cone(.9, .7, 8), '#9a7a50', -.2, .35, -.2], [box(.36, .36, .1), '#4a3a2c', -.1, .18, .44], [box(.24, .28, .04), '#15120e', -.1, .14, .5], [box(.08, .9, .08), '#6b4a2f', .6, .45, 0, 0, 0, .14], [box(.08, .9, .08), '#6b4a2f', .82, .45, 0, 0, 0, -.14], [cyl(.17, .17, .04, 14), '#46525a', .71, .92, 0, PI / 2], [box(.34, .3, .3), '#b5785a', .72, .16, -.36], ...[0, 1, 2, 3, 4].map(i => [new T.DodecahedronGeometry(.1, 0), '#ffcf3a', .1 + (i % 3) * .15, .08 + (i > 2 ? .14 : 0), .7 + (i > 2 ? 0 : (i % 2) * .08)]), [box(.7, .02, .05), '#5a666e', -.1, .02, .66]],
  bank: [[box(1.4, .1, 1), '#d8d2c4', 0, .05], [box(1.2, .08, .84), '#e4dfd2', 0, .14], [box(.94, .5, .6), '#d0c9b8', 0, .42, -.06], ...row(6, i => [[cyl(.045, .05, .52, 9), '#f4f0e4', (i - 2.5) * .19, .44, .32]]), [box(1.2, .08, .84), '#eae5d8', 0, .74], [roof(1.24, .24, .84), '#c9c2b0', 0, .9], [cyl(.11, .11, .04, 16), '#ffcf3a', 0, .86, .3, PI / 2], [box(.18, .3, .03), '#6b4a2f', 0, .3, .26]]
};
"""+m[j:]
open(B+'models.js','w').write(m)
# ================= index.html =================
h=rd('index.html')
h=R(h,[("<title>アジアをコントロール</title>","<title>世界をコントロール 1939</title>"),("アジアの立体地図","世界の立体地図"),("アジアを<wbr>コントロール","世界を<wbr>コントロール"),
("国を選んで、アジアの半分か12の名所を手に入れたら勝ち。","1939年、世界大戦。国を1つ選び、世界の半分か12の拠点を手に入れたら勝ち。"),
("family=Zen+Antique&","family=Dela+Gothic+One&"),("'Zen Antique','Hiragino Mincho ProN','Noto Serif JP',serif","'Dela Gothic One','Hiragino Sans','Noto Sans JP',sans-serif"),
("--ink:#1b2230;--red:#d23a2c;--yel:#ffcf3a;--grn:#1f8f78;--blu:#2a6fb8;--sub:#5d5a56;--line:#e2dac8;--pale:#f7f1e3;--paper:#fffdf6","--ink:#1a2226;--red:#b8392b;--yel:#e9b93c;--grn:#4a7a4a;--blu:#2f6690;--sub:#59605a;--line:#d6d6c6;--pale:#eceadb;--paper:#faf8ee;--hd:#3f4f3c"),
("background:#17748f","background:#135470"),("background:var(--red);color:#fff8e2;padding:max(20px","background:var(--hd);color:#fbf6e2;padding:max(20px"),("clamp(30px,4.1vw,54px)/1.08","clamp(27px,3.5vw,46px)/1.12"),
("""<pattern id="nami" width="56" height="28" patternUnits="userSpaceOnUse"><g fill="none" stroke="#fff3c8" stroke-opacity=".2" stroke-width="2"><circle cx="28" cy="28" r="26"/><circle cx="28" cy="28" r="17"/><circle cx="28" cy="28" r="8"/><circle cx="0" cy="42" r="26" /><circle cx="56" cy="42" r="26"/><circle cx="0" cy="14" r="0"/></g></pattern>""","""<pattern id="nami" width="80" height="80" patternUnits="userSpaceOnUse"><g fill="none" stroke="#fff3c8" stroke-opacity=".13" stroke-width="1.5"><path d="M0 40H80M40 0V80M0 0H80M0 0V80"/><path d="M0 62C20 44 44 76 80 58M0 26C30 10 50 34 80 18" stroke-opacity=".18"/></g></pattern>"""),
("""      <div class="row"><button class="b hide" id="cont">""","""      <div style="display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center"><span style="font-size:14px;line-height:1.3">史実の<br>流れ</span><div class="seg" id="hst" role="group" aria-label="史実の流れ"><button data-h="1">あり（大戦中）</button><button data-h="0">なし（平和から）</button></div></div>
      <div class="row"><button class="b hide" id="cont">"""),
(".hide{display:none!important}",".seg2{grid-auto-flow:row;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));grid-auto-columns:auto}.seg2 button{border-left:0!important;font-size:14px;outline:1px solid var(--line)}\n.hide{display:none!important}"),("名所","拠点")])
import re as _r
h=_r.sub(r'<meta name="claude:search"[^>]*>\n','',h)
h=h.replace("#fff8e2","#fbf6e2")
open(B+'index.html','w').write(h)
u=open(B+'ui.js').read().replace("Zen Antique","Dela Gothic One"); open(B+'ui.js','w').write(u)
v=open(B+'view.js').read().replace("'Zen Antique','Noto Serif JP','Hiragino Mincho ProN',serif","'Dela Gothic One','Hiragino Sans','Noto Sans JP',sans-serif").replace("G.font = `900 ${fw * .92}px","G.font = `400 ${fw * .86}px"); open(B+'view.js','w').write(v)
n=open(B+'net.js').read().replace("'Zen Antique'","'Dela Gothic One'"); open(B+'net.js','w').write(n); h=open(B+'index.html').read().replace("'Zen Antique'","'Dela Gothic One'"); open(B+'index.html','w').write(h)
print('models ok')
# ================= 画面外を描かない =================
v=open(B+'view.js').read()
v=R(v,[("const KIT = {}; for (const [k, n]","""// 画面に映る範囲だけ描く(iPad むけ)
let VR = [-1e9, -1e9, 1e9, 1e9], ck = ''; const CUL = [], keep = m => { if (!CUL.includes(m)) CUL.push(m); m.sn = m.count; m.sm = m.instanceMatrix.array.slice(0, m.count * 16); m.sc = m.instanceColor && m.instanceColor.array.slice(0, m.count * 3); ck = '' };
function cull(d) { const g = [[0, HH], [W, HH], [W, 0], [0, 0]].map(p => V.ground(p[0], p[1]) || [cam.position.x + (p[0] ? 1 : -1) * d * 3, cam.position.z - d * 4]), e = 3 + d * .05; VR = [Math.min(...g.map(p => p[0])) - e, Math.min(...g.map(p => p[1])) - e, Math.max(...g.map(p => p[0])) + e, Math.max(...g.map(p => p[1])) + e]; if (d > 135) return; const s = Math.max(1, d * .02), k = VR.map(a => Math.round(a / s)).join(); if (k === ck) return; ck = k;
  for (const m of CUL) { const S = m.sm, D = m.instanceMatrix.array, c = m.sc, E = c && m.instanceColor.array; let n = 0; for (let i = 0; i < m.sn; i++) { const o = i * 16, x = S[o + 12], z = S[o + 14]; if (x < VR[0] || x > VR[2] || z < VR[1] || z > VR[3]) continue; const q = n * 16; for (let j = 0; j < 16; j++)D[q + j] = S[o + j]; if (c) { E[n * 3] = c[i * 3]; E[n * 3 + 1] = c[i * 3 + 1]; E[n * 3 + 2] = c[i * 3 + 2] } n++ } m.count = n; m.instanceMatrix.needsUpdate = true; if (c) m.instanceColor.needsUpdate = true } }
const KIT = {}; for (const [k, n]"""),
("done(m, l.length); DEC.push(m); return m }","done(m, l.length); DEC.push(m); keep(m); return m }"),
("LT.setColorAt(k, col.set(c)) }); LT.instanceColor.needsUpdate = true }","col.set(c).toArray(LT.sc, k * 3) }); ck = '' }"),
("for (const k in n) done(HS[k], n[k]) }","for (const k in n) { done(HS[k], n[k]); keep(HS[k]) } }"),
("  const mo = V.rep == null ? S.mon : 5,","  cull(d); const mo = V.rep == null ? S.mon : 5,"),
("&& !M.atWar(S, S.me, u.o)) continue; const K =","&& !M.atWar(S, S.me, u.o) || u.x < VR[0] || u.x > VR[2] || u.z < VR[1] || u.z > VR[3]) continue; const K =")])
v=v.replace("deco(MD.MOUNT, mt); DEC.pop()","deco(MD.MOUNT, mt); DEC.pop(); MTN = CUL[CUL.length - 1]").replace("let leafM = -1;","let leafM = -1;",1)
v=v.replace("const DEC = [], deco","let MTN = null; const DEC = [], deco").replace("if (d > 135) return; const s","if (d > 135) { if (ck !== 'all') { ck = 'all'; const m = MTN; m.instanceMatrix.array.set(m.sm); m.count = m.sn; m.instanceMatrix.needsUpdate = true; if (m.sc) { m.instanceColor.array.set(m.sc); m.instanceColor.needsUpdate = true } } return } const s")
open(B+'view.js','w').write(v)
v=open(B+'view.js').read()
v=R(v,[("const h = Math.min(len / k * 1.12, hh, 15), w = Math.min(len, h * k * 1.45);","""let h = Math.min(len / k * 1.12, hh, 15), w = Math.min(len, h * k * 1.45); { const key = best.length + ':' + best.reduce((a, i) => (a * 31 + i) % 1e9, 7) + k; if (n.ky !== key) { n.ky = key; n.ft = fitName(best, x, y, an, h, w / h / k, k) } [x, y, an, h, w] = n.ft }"""),
("const NM = {}; function names(O) {","""// 国名が海にはみ出さない場所と大きさをさがす
function fitName(L, x, y, an, h, r, k) { const on = (a, b) => L.some(i => inP(a, b, i)), C0 = [[x, y]]; L.slice().sort((a, b) => PV[b].a - PV[a].a).slice(0, 7).forEach(i => { const b = BB[i], c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; C0.push(c, [(c[0] + x) / 2, (c[1] + y) / 2]) }); let best = [x, y, an, h, h * k * r], bs = -1;
  for (const [a, b] of C0) for (const A of an ? [an, 0] : [0]) for (const s of [1, .82, .66, .52, .4, .3]) for (const q of [r, Math.max(1, r * .8)]) { const H1 = h * s, W1 = H1 * k * q, c = Math.cos(A), n = Math.sin(A); if (H1 < .5) continue; let ok = 0, tot = 0; for (let g = 0; g < k; g++) for (const [u, w] of [[-.32, -.3], [.32, -.3], [0, 0], [-.32, .3], [.32, .3]]) { const px = ((g + .5) / k - .5) * W1 + u * W1 / k, py = w * H1; tot++; if (on(a + px * c - py * n, b + px * n + py * c)) ok++ } const S = (ok / tot) ** 6 * Math.sqrt(H1) * (.9 + .1 * q / r); if (S > bs) { bs = S; best = [a, b, A, H1, W1] } if (ok === tot) break } return best }
const NM = {}; function names(O) {""")])
open(B+'view.js','w').write(v)
# 本物の国旗（flags_real.py）用：旗の絵の大きさを決めうちにしない・四角でない旗（ネパール）の外側をすかす
v=open(B+'view.js').read()
for a,b in (("k % 8 * 128, (k / 8 | 0) * 96, 128, 96,","k % 8 * fim.naturalWidth / 8, (k / 8 | 0) * fim.naturalHeight / FR, fim.naturalWidth / 8, fim.naturalHeight / FR,"),("{ map: ftx, side: T.DoubleSide }","{ map: ftx, side: T.DoubleSide, alphaTest: .5 }")): assert a in v,a; v=v.replace(a,b)
open(B+'view.js','w').write(v)
# 世界征服のごほうび（将軍の服）
v=open(B+'ui.js').read()
for a,b in json.loads(r'''[["function closeWin() {", "// 世界征服のごほうび：勝った国を覚えておく（タワーのアバター工房で、その国の将軍の服が着られる）\nconst UNI = { us: 1, gb: 1, su: 1, fr: 1, de: 1, jp: 1, it: 1, cn: 1 }, wonL = () => { try { return JSON.parse(localStorage.getItem('control-ww2-win') || '{}') || {} } catch (e) { return {} } };\nfunction award(c) { const W = wonL(), first = !W[c]; if (first) { W[c] = Date.now(); try { localStorage.setItem('control-ww2-win', JSON.stringify(W)) } catch (e) { } } return UNI[c] ? `<div class=\"card prize\"><b>🎖 ${first ? 'ごほうび！' : 'ごほうび（もう持っています）'}</b><p>タワーの「アバター工房」で、<b>${C0[c].n}の将軍の服と軍帽</b>が着られます。</p></div>` : `<div class=\"card prize\"><b>🎖 おめでとう！</b><p>${C0[c].n}で世界を制覇した記録がつきました。将軍の服がもらえるのは、アメリカ・イギリス・ソ連・フランス・ドイツ・日本・イタリア・中国です。</p></div>` }\nfunction closeWin() {"], ["${mine ? 'あなたの勝ちです！' : ''}</p>` + result()", "${mine ? 'あなたの勝ちです！' : ''}</p>` + (mine ? award(S.me) : '') + result()"], ["の拠点を手に入れました。' : '世界の半分を支配しました。'}</p>` + result()", "の拠点を手に入れました。' : '世界の半分を支配しました。'}</p>` + award(S.me) + result()"], ["function begin(s) { S = V.S = s;", "function begin(s) { S = V.S = s; if (s.won && (s.H ? s.won === s.me : 1)) award(s.me); /* 前に勝ったセーブの分 */"]]'''): assert v.count(a)==1,a; v=v.replace(a,b)
open(B+'ui.js','w').write(v)
v=open(B+'ui.js').read()
for a,b in json.loads(r'''[[".slice(0, 2).join('　') })()}</span></div>`; V.focus(cap, 78)", ".slice(0, 2).join('　') })()}</span>${UNI[c] ? `<span class=\"gen\">🎖 ${wonL()[c] ? '将軍の服：もっています' : '世界を制覇すると、将軍の服がもらえる'}</span>` : ''}</div>`; V.focus(cap, 78)"]]'''): assert v.count(a)==1,a; v=v.replace(a,b)
open(B+'ui.js','w').write(v)
h=open(B+'index.html').read(); a='.card{display:grid;'; assert h.count(a)==1; open(B+'index.html','w').write(h.replace(a,'.prize{display:block!important;background:#e9b93c;border-radius:12px;padding:11px 14px;margin:8px 0}.prize p{margin:4px 0 0}.prize p b{display:inline!important}#info span.gen{color:#8a5a00;font-weight:700}'+a))
