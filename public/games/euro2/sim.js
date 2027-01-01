// ゲームのルール。画面には触らない(Nodeでもテストできる)。お金の単位は M(百万)。
(function (root) {
'use strict';
const MAP = root.MAP, PV = MAP.provs, N = PV.length;
const dist = (a, b) => Math.hypot(PV[a].p[0] - PV[b].p[0], PV[a].p[1] - PV[b].p[1]);
const key = (a, b) => a < b ? a + '|' + b : b + '|' + a;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = Math.random, pick = a => a[rnd() * a.length | 0];
// つながり(陸+海)
const NB = PV.map((p, i) => [...p.l.map(j => ({ j, d: Math.max(1.2, dist(i, j)), sea: 0 })),
  ...p.s.map(s => ({ j: s[0], d: Math.max(1.5, dist(i, s[0])), sea: 1 }))]);
const byName = {}; PV.forEach((p, i) => byName[p.n] = i);

const UNIT = {
  inf: { n: '歩兵', atk: 1, cost: 4, up: .045, sp: .75, d: '安くて数をそろえやすい。都市の占領と守りの主力。' },
  mech: { n: '機械化歩兵', atk: 1.55, cost: 8, up: .08, sp: 1.15, d: '装甲車に乗る歩兵。歩兵より速くて強い。都市の占領も早い。石油を使う。', need: ['inf', 1] },
  tank: { n: '戦車', atk: 2.4, cost: 15, up: .14, sp: 1.2, d: '足が速く攻撃力は歩兵の2.4倍。値段と維持費は高い。石油を使う。', need: ['tank', 1] },
  art: { n: '砲兵', atk: 2.1, cost: 12, up: .1, sp: .65, d: '守りのかたい都市に強い（防衛レベルの効き目を半分にする）。弾薬をたくさん使う。守りは弱い。', need: ['inf', 2] },
  para: { n: '空挺', atk: 1.5, cost: 11, up: .1, sp: .85, d: '空軍基地から、敵の後ろの都市へ直接おりられる。', need: ['air', 1] }
};
const TECH = {
  inf: { n: '歩兵', d: ['歩兵の攻撃 +10%', '歩兵の攻撃 +10%', '歩兵の攻撃 +12%', '歩兵の攻撃 +15%'] },
  tank: { n: '機甲', d: ['戦車を解放', '戦車の攻撃 +12%', '戦車の攻撃 +12%', '戦車の攻撃 +18%'] },
  eco: { n: '経済', d: ['税収 +10%', '税収 +10%', '税収 +15%', '税収 +20%'] },
  man: { n: '動員', d: ['人員の増加 +25%', '人員の増加 +25%', '編成時間 -30%', '人員の増加 +50%'] },
  pol: { n: '政治', d: ['政治力 +20%', '政治力 +20%', '正当化の日数 -30%', '政治力 +40%'] },
  nav: { n: '海軍', d: ['駆逐艦・海上移動 +25%', '潜水艦・上陸の不利を半減', '空母・海上移動 +35%', '艦隊の戦闘力 +30%'] },
  air: { n: '航空', d: ['攻撃機・空挺部隊', '航続距離 +35%', 'ステルス機', '整備が2倍速'] },
  mis: { n: 'ミサイル', d: ['巡航ミサイル', '弾道ミサイル', '中距離弾道ミサイル', '命中と威力 +35%'] },
  rad: { n: '防空・偵察', d: ['迎撃率 +15%', 'レーダーの範囲 +50%', '迎撃率 +25%', '偵察衛星（敵の基地が全部見える）'] }
};
const TCOST = [60, 170, 430, 1050], TDAYS = [8, 15, 25, 40], ROM = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ'];
// 樹立できる国。need の都市をすべて持つと、国名・国旗・色が変わる
const FORM = [
  { f: 'reich', n: 'ドイツ国', col: '#7d4a4a', by: ['de'], need: 'ベルリン ウィーン プラハ グダニスク ストラスブール ルクセンブルク市'.split(' ') },
  { f: 'kais', n: 'ドイツ帝国', col: '#5f6670', by: ['de'], need: 'ベルリン ストラスブール ポズナン グダニスク カリーニングラード'.split(' ') },
  { f: 'hre', n: '神聖ローマ帝国', col: '#c9a227', by: ['de', 'at', 'li'], need: 'ベルリン ウィーン プラハ ベルン ミラノ'.split(' ') },
  { f: 'itk', n: 'イタリア王国', col: '#3f9a55', by: ['it'], need: 'ローマ ティラナ リュブリャナ スプリト ロードス'.split(' ') },
  { f: 'rome', n: 'ローマ帝国', col: '#9c2b3c', by: ['it', 'sm'], need: 'ローマ アテネ マドリード パリ イスタンブール'.split(' ') },
  { f: 'papal', n: '教皇領', col: '#d8bd4a', by: ['va'], need: 'バチカン市国 ローマ ペルージャ ボローニャ'.split(' ') },
  { f: 'ussr', n: 'ソビエト連邦', col: '#c23a32', by: ['ru'], need: 'モスクワ キーウ ミンスク タリン リガ ヴィリニュス キシナウ トビリシ エレバン バクー'.split(' ') },
  { f: 'rusemp', n: 'ロシア帝国', col: '#9a8fc4', by: ['ru'], need: 'モスクワ サンクトペテルブルク ヘルシンキ ワルシャワ キーウ リガ'.split(' ') },
  { f: 'femp', n: 'フランス帝国', col: '#3559b8', by: ['fr'], need: 'パリ ブリュッセル アムステルダム ケルン ミラノ'.split(' ') },
  { f: 'frk', n: 'フランス王国', col: '#8fa6dd', by: ['fr', 'mc'], need: 'パリ ブリュッセル ジュネーヴ モナコ市'.split(' ') },
  { f: 'brit', n: 'ブリテン諸島連合', col: '#3f7a5c', by: ['gb', 'ie'], need: 'ロンドン ダブリン ベルファスト'.split(' ') },
  { f: 'spemp', n: 'スペイン帝国', col: '#d0803a', by: ['es'], need: 'マドリード リスボン ナポリ ミラノ アントウェルペン'.split(' ') },
  { f: 'iber', n: 'イベリア連合', col: '#d98a2b', by: ['es', 'pt', 'ad'], need: 'マドリード リスボン'.split(' ') },
  { f: 'ptk', n: 'ポルトガル王国', col: '#4a86c4', by: ['pt'], need: 'リスボン ポルト ラコルーニャ バダホス'.split(' ') },
  { f: 'bnl', n: 'ベネルクス', col: '#e07a3a', by: ['nl', 'be', 'lu'], need: 'アムステルダム ブリュッセル ルクセンブルク市'.split(' ') },
  { f: 'nlr', n: 'ネーデルラント連邦共和国', col: '#ee9440', by: ['nl'], need: 'アムステルダム アントウェルペン ケルン'.split(' ') },
  { f: 'nord', n: 'カルマル同盟', col: '#d8b040', by: ['se', 'no', 'dk', 'fi', 'is'], need: 'ストックホルム オスロ コペンハーゲン ヘルシンキ'.split(' ') },
  { f: 'swno', n: 'スウェーデン＝ノルウェー', col: '#4a86b8', by: ['se', 'no'], need: 'ストックホルム オスロ ベルゲン'.split(' ') },
  { f: 'ah', n: 'オーストリア＝ハンガリー', col: '#b85a5a', by: ['at', 'hu'], need: 'ウィーン ブダペスト プラハ ザグレブ ブラチスラヴァ'.split(' ') },
  { f: 'hunk', n: 'ハンガリー王国', col: '#8aa860', by: ['hu'], need: 'ブダペスト ブラチスラヴァ コシツェ クルージュ ノヴィ・サド'.split(' ') },
  { f: 'csr', n: 'チェコスロバキア', col: '#6a86c8', by: ['cz', 'sk'], need: 'プラハ ブラチスラヴァ コシツェ'.split(' ') },
  { f: 'pl2', n: 'ポーランド第二共和国', col: '#d0607c', by: ['pl'], need: 'ワルシャワ リヴィウ ヴィリニュス フロドナ'.split(' ') },
  { f: 'plc', n: 'ポーランド・リトアニア共和国', col: '#c2506e', by: ['pl', 'lt'], need: 'ワルシャワ ヴィリニュス ミンスク リガ'.split(' ') },
  { f: 'ldk', n: 'リトアニア大公国', col: '#c08a3a', by: ['lt'], need: 'ヴィリニュス ミンスク キーウ'.split(' ') },
  { f: 'balk', n: 'ユーゴスラビア', col: '#5a78bd', by: ['rs', 'hr', 'si', 'ba', 'me', 'mk'], need: 'ベオグラード ザグレブ サラエボ リュブリャナ スコピエ'.split(' ') },
  { f: 'hrk', n: 'クロアチア王国', col: '#c8586c', by: ['hr'], need: 'ザグレブ スプリト サラエボ'.split(' ') },
  { f: 'bosk', n: 'ボスニア王国', col: '#4c6fb0', by: ['ba'], need: 'サラエボ モスタル スプリト'.split(' ') },
  { f: 'alk', n: 'アルバニア王国', col: '#a83a34', by: ['al'], need: 'ティラナ ヴロラ ポドゴリツァ'.split(' ') },
  { f: 'byz', n: 'ビザンツ帝国', col: '#8a3a68', by: ['gr', 'cy'], need: 'アテネ テッサロニキ イスタンブール ソフィア'.split(' ') },
  { f: 'grk', n: 'ギリシャ王国', col: '#5a9fd6', by: ['gr'], need: 'アテネ テッサロニキ ニコシア イズミル'.split(' ') },
  { f: 'bgk', n: 'ブルガリア王国', col: '#6aa878', by: ['bg'], need: 'ソフィア スコピエ アレクサンドルーポリ コンスタンツァ'.split(' ') },
  { f: 'grro', n: 'ルーマニア王国', col: '#cfae35', by: ['ro', 'md'], need: 'ブカレスト キシナウ クルージュ ヴァルナ'.split(' ') },
  { f: 'ott', n: 'オスマン帝国', col: '#3f8a55', by: ['tr'], need: 'イスタンブール ソフィア アテネ ベオグラード'.split(' ') },
  { f: 'gek', n: 'グルジア王国', col: '#d9d0c2', by: ['ge'], need: 'トビリシ クタイシ エレバン トラブゾン'.split(' ') },
  { f: 'helv', n: 'ヘルヴェティア共和国', col: '#5f9a54', by: ['ch'], need: 'ベルン ジュネーヴ チューリッヒ ファドゥーツ ミラノ'.split(' ') },
  { f: 'hosp', n: 'マルタ騎士団国', col: '#b84450', by: ['mt'], need: 'ヴァレッタ ロードス ニコシア'.split(' ') },
  { f: 'eufed', n: 'ヨーロッパ連邦', col: '#2f55b5', by: null, share: .4 }
];
const MISSION = [
  { n: '首都の街ティアを1つ上げる', r: 60, ok: (S, m) => S.P[capOf(S, m)] && S.P[capOf(S, m)].t > S.st.t0 },
  { n: '部隊を1つ編成する', r: 40, ok: (S, m) => S.st.made > 0 },
  { n: '技術を1つ研究する', r: 60, ok: (S, m) => S.st.tech > 0 },
  { n: 'どこかの国と同盟を結ぶ', r: 80, ok: (S, m) => alliesOf(S, m).length > 0 },
  { n: '戦争を正当化する', r: 60, ok: (S, m) => S.st.just > 0 },
  { n: '都市を3つ占領する', r: 150, ok: (S, m) => S.st.took >= 3 },
  { n: '国を1つ降伏させる', r: 250, ok: (S, m) => S.st.kills > 0 },
  { n: '空爆かミサイルで敵の基地をたたく', r: 160, ok: (S, m) => S.st.hits > 0 },
  { n: '航空隊を1つ作る', r: 120, ok: (S, m) => S.st.wing > 0 },
  { n: '艦隊を出航させる', r: 150, ok: (S, m) => S.st.sail > 0 },
  { n: '敵の基地を1つ破壊する', r: 260, ok: (S, m) => S.st.razed > 0 },
  { n: '30都市を支配する', r: 400, ok: (S, m) => count(S, m) >= 30 },
  { n: '新しい国家を樹立する', r: 600, ok: (S, m) => S.C[m].formed }
];

let emit = () => { };
const count = (S, c) => { let n = 0; for (const p of S.P) if (p.o === c) n++; return n };
const capOf = (S, c) => S.C[c].cap;
const atWar = (S, a, b) => a !== b && !!S.war[key(a, b)];
const hum = (S, c) => S.H ? !!S.H[c] : c === S.me;   // 人が動かす国（オンラインでは全員、ひとりの時は自分だけ）
const allied = (S, a, b) => a === b || !!S.ally[key(a, b)];
const enemiesOf = (S, c) => S._en[c] || [];
const alliesOf = (S, c) => S._al[c] || [];
function reindex(S) {
  S._en = {}; S._al = {};
  for (const k in S.war) { const [a, b] = k.split('|'); (S._en[a] = S._en[a] || []).push(b); (S._en[b] = S._en[b] || []).push(a) }
  for (const k in S.ally) { const [a, b] = k.split('|'); (S._al[a] = S._al[a] || []).push(b); (S._al[b] = S._al[b] || []).push(a) }
}
const rel = (S, a, b) => S.rel[key(a, b)] || 0;
const addRel = (S, a, b, v) => { S.rel[key(a, b)] = clamp(rel(S, a, b) + v, -100, 100) };
const tl = (S, c, k) => S.C[c].tech[k] || 0;

function newGame(me, diff) {
  const S = { v: 4, day: 0, me, diff, C: {}, P: [], A: [], Q: [], F: [], war: {}, ally: {}, rel: {}, just: [], cb: {}, truce: {}, id: 1, log: [],
    st: { made: 0, tech: 0, just: 0, took: 0, kills: 0, hits: 0, lost: 0, t0: 0 }, mis: 0, won: 0 };
  PV.forEach(p => S.P.push({ o: p.c, t: p.cap ? 2 : 1, d: p.cap ? 1 : 0, aa: 0, air: 0, cd: 0, k: 0, kb: null, h: [[0, p.c]] }));
  for (const c in MAP.countries) {
    const m = MAP.countries[c], core = PV.map((p, i) => i).filter(i => PV[i].c === c);
    S.C[c] = { n: m.n, f: c, col: m.col, money: 0, mp: Math.round(m.pop * 3600 + 14000), pp: 40, tech: {}, res: [], cap: core.find(i => PV[i].cap), core: core.length, max: core.length, alive: 1,
      ag: rnd() ** 1.6, nx: 1 + rnd() * 6, dn: 12 + rnd() * 20, mcd: 0 };
  }
  reindex(S);
  for (const c in S.C) {
    const C = S.C[c], inc = taxOf(S, c); C.f0 = clamp(Math.sqrt(inc / 45), .35, 1.5); C.money = inc * 14 + 120;
    const want = Math.min(C.mp * .55, inc * .22 / UNIT.inf.up * 1000); const k = clamp(Math.round(core(S, c).length / 4), 1, 6);
    const cities = core(S, c).sort((a, b) => PV[b].w - PV[a].w);
    for (let i = 0; i < k; i++) { const n = Math.round(want / k / 500) * 500; if (n >= 500) { addArmy(S, c, 'inf', n, cities[i % cities.length]); C.mp -= n } }
  }
  S.st.t0 = S.P[S.C[me].cap].t; S.C[me].pp = 60;
  OPS.init(S);
  // 近い国どうしの軽い同盟
  const ids = Object.keys(S.C).filter(c => c !== me);
  for (let i = 0; i < 9; i++) { const a = pick(ids), b = pick(neigh(S, a).filter(x => x !== me)); if (b && alliesOf(S, a).length < 2 && alliesOf(S, b).length < 2 && !allied(S, a, b)) { S.ally[key(a, b)] = 1; addRel(S, a, b, 40); reindex(S) } }
  return S;
}
const core = (S, c) => S.P.map((p, i) => i).filter(i => S.P[i].o === c);
function neigh(S, c) { const s = new Set(); S.P.forEach((p, i) => { if (p.o === c) for (const e of NB[i]) { const o = S.P[e.j].o; if (o !== c) s.add(o) } }); return [...s] }
// 占領したばかりの都市は働かない。60日かけて少しずつ回復する
const calm = (S, i) => { const p = S.P[i]; return PV[i].c === p.o ? 1 : .15 + .55 * Math.min(1, (S.day - (p.oc ?? -99)) / 60) };
// n人で占領するのにかかる日数。元の持ち主が取り返すときは半分
function capDays(S, i, n, by) { const p = S.P[i]; return (5 + p.t * .8 + p.d * 2.5 + (S.C[p.o].cap === +i ? 6 : 0)) / clamp((n / 20000) ** .35, .5, 1.5) * (PV[i].c === by ? .5 : 1) }
const provPop = i => MAP.countries[PV[i].c].pop * PV[i].w;
function provTax(S, i) { const p = S.P[i], m = MAP.countries[PV[i].c]; return (provPop(i) * m.rich * .68 + 1.5 + (PV[i].m ? 3 : 0)) * (1 + .22 * (p.t - 1)) * calm(S, i) }
const provMan = (S, i) => (provPop(i) * 32 + 22) * (1 + .1 * (S.P[i].t - 1)) * calm(S, i);
const ECO = [0, .1, .2, .35, .55], MAN = [0, .25, .5, .5, 1], POL = [0, .2, .4, .4, .8];
function taxOf(S, c) { let t = 0; S.P.forEach((p, i) => { if (p.o === c) t += provTax(S, i) }); return t * (1 + ECO[tl(S, c, 'eco')]) * (hum(S, c) ? 1.1 : S.H ? 1 : [.8, 1, 1.25][S.diff]) }
function manOf(S, c) { let t = 0; S.P.forEach((p, i) => { if (p.o === c) t += provMan(S, i) }); return t * (1 + MAN[tl(S, c, 'man')]) }
const upOf = (S, c) => S.A.reduce((s, a) => a.o === c ? s + a.n / 1000 * UNIT[a.t].up : s, 0);
const ppOf = (S, c) => (.8 + Math.min(1.2, count(S, c) * .02)) * (1 + POL[tl(S, c, 'pol')]);
const atkOf = (S, c, t) => UNIT[t].atk * (c === S.me && !S.H ? [1.5, 1.15, 1][S.diff] : 1) * (1 + (t === 'tank' ? [0, 0, .12, .24, .42][tl(S, c, 'tank')] : [0, .1, .2, .32, .47][tl(S, c, 'inf')])) * (root.OPS ? OPS.mod(S, c, t) : 1);
const power = (S, c) => S.A.reduce((s, a) => a.o === c ? s + a.n * atkOf(S, c, a.t) : s, 0) + Math.min(S.C[c].mp, S.C[c].money / 4 * 1000) * .45 + 3000;
const sidePower = (S, c) => power(S, c) + alliesOf(S, c).reduce((s, x) => s + power(S, x) * .6, 0);

function addArmy(S, o, t, n, p) { const a = { id: S.id++, o, t, n, mx: n, p, path: [], pr: 0, auto: 0, land: 0 }; S.A.push(a); return a }

// 行動 ------------------------------------------------------------
const R = (ok, m) => ({ ok, m });
const unlocked = (S, c, t) => !UNIT[t].need || tl(S, c, UNIT[t].need[0]) >= UNIT[t].need[1];
function train(S, c, p, t, n) {
  const C = S.C[c], cost = n / 1000 * UNIT[t].cost;
  if (S.P[p].o !== c) return R(0, '自分の都市ではありません'); if (!unlocked(S, c, t)) return R(0, '「機甲Ⅰ」の研究が必要です');
  if (n < 1000) return R(0, '1,000人から編成できます'); if (C.money < cost) return R(0, 'お金が足りません'); if (C.mp < n) return R(0, '人員が足りません');
  if (S.Q.some(q => q.p === p)) return R(0, 'この都市はすでに編成中です');
  C.money -= cost; C.mp -= n; const d = (3 + Math.min(9, n / 14000)) * (t === 'tank' ? 1.3 : 1) * (tl(S, c, 'man') >= 3 ? .7 : 1) * (OPS.ok(S, p, 'army') ? .7 : 1);
  S.Q.push({ o: c, p, t, n, l: d, d }); if (c === S.me) S.st.made++; return R(1, PV[p].n + 'で編成を始めました')
}
const tierCost = (S, i) => Math.round((14 + provTax(S, i) * 4.5) * 1.75 ** (S.P[i].t - 1));
const defCost = (S, i) => Math.round(24 * 1.8 ** S.P[i].d);
const AACOST = 55, AIRCOST = 110;
function build(S, c, i, k) {
  const p = S.P[i], C = S.C[c]; if (p.o !== c) return R(0, '自分の都市ではありません');
  const cost = k === 't' ? tierCost(S, i) : k === 'd' ? defCost(S, i) : k === 'aa' ? AACOST : AIRCOST;
  if (k === 't' && p.t >= 6 || k === 'd' && p.d >= 5) return R(0, 'これ以上は上げられません'); if ((k === 'aa' || k === 'air') && p[k]) return R(0, '建設済みです');
  if (C.money < cost) return R(0, 'お金が足りません'); C.money -= cost; p[k]++; return R(1, { t: '街ティアを上げました', d: '都市防衛を強化しました', aa: '対空砲を建設しました', air: '空軍基地を建設しました' }[k])
}
const techCost = (S, c, k) => Math.round(TCOST[tl(S, c, k)] * S.C[c].f0);
function research(S, c, k) {
  const C = S.C[c], l = tl(S, c, k); if (l >= 4) return R(0, '研究済みです'); if (C.res.some(r => r.k === k)) return R(0, '研究中です'); if (C.res.length >= 2 && !C.blk) return R(0, '同時に研究できるのは2つまでです');
  const cost = techCost(S, c, k); if (C.money < cost) return R(0, 'お金が足りません'); C.money -= cost; C.res.push({ k, l: TDAYS[l], d: TDAYS[l] }); return R(1, TECH[k].n + ROM[l] + 'の研究を始めました')
}
const JCOST = 25;
function justify(S, a, b) {
  if (allied(S, a, b)) return R(0, '同盟国には宣戦できません'); if (atWar(S, a, b)) return R(0, 'すでに戦争中です'); if (S.just.some(j => j.a === a && j.b === b)) return R(0, '正当化を進めています');
  if (S.cb[a + '>' + b]) return R(0, 'もう宣戦布告できます'); if ((S.truce[key(a, b)] || 0) > S.day) return R(0, '停戦中です(残り' + Math.ceil(S.truce[key(a, b)] - S.day) + '日)');
  if (S.C[a].pp < JCOST) return R(0, '政治力が足りません(' + JCOST + '必要)'); S.C[a].pp -= JCOST; const d = tl(S, a, 'pol') >= 3 ? 7 : 10; S.just.push({ a, b, l: d, d }); addRel(S, a, b, -35); if (a === S.me) S.st.just++;
  emit('just', { a, b }); return R(1, S.C[b].n + 'への戦争を正当化しています')
}
function setWar(S, a, b) { if (a === b || atWar(S, a, b)) return; delete S.ally[key(a, b)]; S.war[key(a, b)] = { d: S.day, by: a, c: 0 }; S.just = S.just.filter(j => !(j.a === a && j.b === b || j.a === b && j.b === a)); addRel(S, a, b, -60); reindex(S) }
function declare(S, a, b) {
  if (!S.cb[a + '>' + b]) return R(0, '先に戦争を正当化してください'); delete S.cb[a + '>' + b]; setWar(S, a, b); emit('war', { a, b });
  for (const x of alliesOf(S, b).slice()) if (x !== a && !atWar(S, x, a)) { if (hum(S, x)) emit('call', { a, b, x }); else if (allied(S, x, a)) { delete S.ally[key(x, a)]; reindex(S) } else { setWar(S, x, a); emit('join', { x, b, a }) } }
  return R(1, S.C[b].n + 'に宣戦布告しました')
}
function joinWar(S, x, b, a) { setWar(S, x, a); addRel(S, x, b, 30); emit('join', { x, b, a }) }
function peace(S, a, b) {
  delete S.war[key(a, b)]; S.truce[key(a, b)] = S.day + 60; reindex(S);
  for (const u of S.A) if ((u.o === a || u.o === b)) { const o = S.P[u.p].o; if (o !== u.o && !allied(S, u.o, o) && !atWar(S, u.o, o)) sendHome(S, u) } emit('peace', { a, b })
}
function sendHome(S, u) { let b = -1, bd = 1e9; S.P.forEach((p, i) => { if (p.o === u.o) { const d = dist(u.p, i); if (d < bd) { bd = d; b = i } } }); if (b >= 0) { u.p = b; u.path = []; u.pr = 0 } }
// 相手が講和に応じる見込み 0-1
function peaceChance(S, a, b) { const w = S.war[key(a, b)]; if (!w) return 0; const r = sidePower(S, a) / sidePower(S, b), long = (S.day - w.d) / 120; return clamp(.12 + (r - 1) * .35 + long * .3, .02, .95) }
function offerPeace(S, a, b) { const C = S.C[a]; if (C.pp < 10) return R(0, '政治力が足りません(10必要)'); C.pp -= 10; if (S.H && S.H[b]) { (S.pend = S.pend || {})['p' + a + '>' + b] = S.day; emit('offer', { a, to: b, h: 1 }); return R(1, S.C[b].n + 'に講和を申し出ました。返事を待っています') } if (rnd() < peaceChance(S, a, b)) { peace(S, a, b); return R(1, S.C[b].n + 'が講和に応じました') } return R(0, S.C[b].n + 'は講和を断りました') }
function allyChance(S, a, b) {
  if (atWar(S, a, b) || allied(S, a, b) || alliesOf(S, b).length >= 4 || alliesOf(S, a).length >= 4) return 0; const ce = enemiesOf(S, a).filter(x => atWar(S, b, x)).length;
  return clamp(.15 + rel(S, a, b) / 90 + ce * .3 + (power(S, a) / power(S, b) > 1.3 ? .12 : 0) - (enemiesOf(S, a).length && !ce ? .3 : 0), 0, .95)
}
function offerAlly(S, a, b) { const C = S.C[a]; if (C.pp < 15) return R(0, '政治力が足りません(15必要)'); C.pp -= 15; if (S.H && S.H[b]) { (S.pend = S.pend || {})['a' + a + '>' + b] = S.day; emit('propose', { a, to: b, h: 1 }); return R(1, S.C[b].n + 'に同盟を申し出ました。返事を待っています') } if (rnd() < allyChance(S, a, b)) { makeAlly(S, a, b); return R(1, S.C[b].n + 'と同盟を結びました') } addRel(S, a, b, -4); return R(0, S.C[b].n + 'に断られました。関係を良くしてみましょう') }
function makeAlly(S, a, b) { S.ally[key(a, b)] = 1; addRel(S, a, b, 30); S.just = S.just.filter(j => !(j.a === a && j.b === b || j.a === b && j.b === a)); reindex(S); emit('ally', { a, b }) }
function breakAlly(S, a, b) { delete S.ally[key(a, b)]; addRel(S, a, b, -40); S.truce[key(a, b)] = S.day + 20; reindex(S); emit('unally', { a, b }); return R(1, S.C[b].n + 'との同盟を解消しました') }
function improve(S, a, b) { const C = S.C[a]; if (C.pp < 10) return R(0, '政治力が足りません(10必要)'); C.pp -= 10; addRel(S, a, b, 18); return R(1, S.C[b].n + 'との関係が良くなりました') }
function aid(S, a, b, m) { const C = S.C[a]; if (C.money < m) return R(0, 'お金が足りません'); C.money -= m; S.C[b].money += m; addRel(S, a, b, clamp(m / (taxOf(S, b) + 5) * 4, 3, 30)); return R(1, S.C[b].n + 'に支援を送りました') }
function formables(S, c) { return FORM.filter(f => (!f.by || f.by.includes(c)) && S.C[c].formed !== f.f).map(f => { const need = f.need ? f.need.map(n => ({ n, i: byName[n], ok: S.P[byName[n]].o === c })) : [{ n: '全都市の40%を支配(' + count(S, c) + '/' + Math.ceil(N * f.share) + ')', ok: count(S, c) >= N * f.share }]; return { ...f, list: need, ok: need.every(x => x.ok) } }) }
function form(S, c, id) { const f = formables(S, c).find(f => f.f === id); if (!f || !f.ok) return R(0, '条件を満たしていません'); if (S.C[c].pp < 80) return R(0, '政治力が足りません(80必要)'); const C = S.C[c]; C.pp -= 80; const old = C.n; C.n = f.n; C.f = f.f; C.col = f.col; C.formed = f.f; C.fd = C.fd || []; const first = !C.fd.includes(f.f); if (first) { C.fd.push(f.f); C.money += 400; C.mp += 60000 } emit('form', { c, old }); return R(1, f.n + 'を樹立しました!') }

// 移動 ------------------------------------------------------------
const canEnter = (S, o, i) => { const q = S.P[i].o; return q === o || allied(S, o, q) || atWar(S, o, q) };
function findPath(S, o, a, b, safe) {
  if (a === b) return []; const D = new Float64Array(N).fill(1e9), from = new Int16Array(N).fill(-1), done = new Uint8Array(N); D[a] = 0;
  for (; ;) {
    let u = -1, m = 1e9; for (let i = 0; i < N; i++)if (!done[i] && D[i] < m) { m = D[i]; u = i } if (u < 0) return null; if (u === b) break; done[u] = 1;
    for (const e of NB[u]) { if (!canEnter(S, o, e.j)) continue; const h = atWar(S, o, S.P[e.j].o); if (h && safe && e.j !== b) continue; const d = m + e.d * (e.sea ? 1.4 : 1) + (h ? 5 : 0); if (d < D[e.j]) { D[e.j] = d; from[e.j] = u } }
  }
  const path = []; for (let x = b; x !== a; x = from[x]) path.unshift(x); return path
}
function move(S, u, to) {
  if (!canEnter(S, u.o, to)) return R(0, S.C[S.P[to].o].n + 'とは戦争していないので入れません'); const p = findPath(S, u.o, u.p, to); if (!p) return R(0, '道がつながっていません');
  if (u.pr > 0 && u.path[0] !== p[0]) u.pr = 0; u.path = p; return R(1, '')
}
const edge = (a, b) => NB[a].find(e => e.j === b);
function strikeInfo(S, c, k) { const l = tl(S, c, k === 'air' ? 'air' : 'mis'); return k === 'air' ? { cost: 12, range: l >= 2 ? 22 : 16, cd: l >= 4 ? 4 : 8, pow: 1 + (l >= 1 ? .3 : 0) + (l >= 3 ? .4 : 0) } : { cost: 60, range: l >= 2 ? 42 : 30, cd: l >= 4 ? 7 : 14, pow: 2.2 * (l >= 3 ? 1.5 : 1) } }
function strike(S, c, k, a, b) {
  const s = strikeInfo(S, c, k), C = S.C[c]; if (!atWar(S, c, S.P[b].o)) return R(0, '戦争中の国の都市を選んでください'); if (k === 'mis' && !tl(S, c, 'mis')) return R(0, '「ミサイルⅠ」の研究が必要です');
  if (k === 'air' && !S.P[a].air) return R(0, '空軍基地が必要です'); if (dist(a, b) > s.range) return R(0, '遠すぎて届きません'); if (k === 'air' ? S.P[a].cd > 0 : C.mcd > 0) return R(0, '準備中です(残り' + Math.ceil(k === 'air' ? S.P[a].cd : C.mcd) + '日)');
  if (C.money < s.cost) return R(0, 'お金が足りません'); C.money -= s.cost; if (k === 'air') S.P[a].cd = s.cd; else C.mcd = s.cd; S.F.push({ id: S.id++, o: c, k, a, b, pr: 0, d: dist(a, b) / (k === 'air' ? 7 : 12) }); return R(1, (k === 'air' ? '爆撃機が' : 'ミサイルが') + PV[b].n + 'へ向かいました')
}
function hit(S, f) {
  if (f.nw) return OPS.impact(S, f);
  const p = S.P[f.b], s = strikeInfo(S, f.o, f.k); if (!atWar(S, f.o, p.o)) return; const stop = p.aa ? (f.k === 'air' ? .55 : .3) : 0; if (rnd() < stop) { emit('shot', { f }); return }
  let loss = 0; for (const u of S.A) if (u.p === f.b && atWar(S, f.o, u.o)) { const l = Math.min(u.n * .8, (u.n * .07 + 900) * s.pow); u.n -= l; loss += l; } if (p.d && rnd() < .28 * s.pow) p.d--; if (f.k === 'mis' && p.t > 1 && rnd() < .25) p.t--; if (p.aa && rnd() < .15) p.aa = 0;
  if (f.o === S.me) S.st.hits++; emit('hit', { f, loss: Math.round(loss) })
}

// 占領と降伏 ------------------------------------------------------
function take(S, i, c) {
  const p = S.P[i], o = p.o; if (o === c) return; p.o = c; p.oc = S.day; p.k = 0; p.kb = null; p.aa = 0; p.d = Math.max(0, p.d - 1); p.h.push([Math.floor(S.day), c]); if (p.h.length > 12) p.h.splice(1, 1); S.C[c].money += 6 + provTax(S, i) * 2; S.Q = S.Q.filter(q => q.p !== i);
  const w = S.war[key(c, o)]; if (w) w.c = S.day; S.C[c].max = Math.max(S.C[c].max, count(S, c)); OPS.taken(S, i, o, c); if (c === S.me) S.st.took++; if (o === S.me) S.st.lost++; emit('take', { i, o, c });
  const left = core(S, o), C = S.C[o], lostCap = C.cap === i; if (lostCap) { C.hold = c; if (left.length) C.cap = left.sort((a, b) => provPop(b) - provPop(a))[0] }
  if (!left.length) return kill(S, o, c); if (!hum(S, o) && C.hold && S.P[core0(o)].o !== o && left.length <= Math.max(1, C.max * .3)) { const win = atWar(S, C.hold, o) && S.C[C.hold].alive ? C.hold : c; for (const j of left) { S.P[j].o = win; S.P[j].oc = S.day; S.P[j].k = 0; S.P[j].h.push([Math.floor(S.day), win]) } S.Q = S.Q.filter(q => q.o !== o); emit('cap', { o, c: win }); kill(S, o, win) }
}
const C0 = {}; PV.forEach((p, i) => { if (p.cap) C0[p.c] = i }); const core0 = c => C0[c];
function kill(S, o, c) {
  OPS.dead(S, o, c); const C = S.C[o]; C.alive = 0; S.A = S.A.filter(a => a.o !== o); S.Q = S.Q.filter(q => q.o !== o); S.F = S.F.filter(f => f.o !== o); S.just = S.just.filter(j => j.a !== o && j.b !== o);
  for (const t of [S.war, S.ally]) for (const k in t) if (k.split('|').includes(o)) delete t[k]; for (const k in S.cb) if (k.split('>').includes(o)) delete S.cb[k]; S.C[c].money += C.money * .5; S.C[c].max = Math.max(S.C[c].max, count(S, c)); reindex(S); S.C[c].dn += 45; if (c === S.me) S.st.kills++; emit('dead', { o, c });
  for (const u of S.A) { const q = S.P[u.p].o; if (q !== u.o && !allied(S, u.o, q) && !atWar(S, u.o, q)) sendHome(S, u) }
}

// 時間 ------------------------------------------------------------
function step(S, dt) {
  const d0 = Math.floor(S.day); S.day += dt;
  // 編成・研究・正当化
  for (const q of S.Q) q.l -= dt; const done = S.Q.filter(q => q.l <= 0); if (done.length) { S.Q = S.Q.filter(q => q.l > 0); for (const q of done) if (S.P[q.p].o === q.o) { const a = addArmy(S, q.o, q.t, q.n, q.p); emit('made', { a }) } }
  for (const c in S.C) { const C = S.C[c]; if (!C.alive) continue; if (C.mcd > 0) C.mcd -= dt; if (C.res.length) { for (const r of C.res) r.l -= dt; for (const r of C.res.filter(r => r.l <= 0)) { C.tech[r.k] = (C.tech[r.k] || 0) + 1; if (c === S.me) S.st.tech++; emit('tech', { c, k: r.k }) } C.res = C.res.filter(r => r.l > 0) } }
  for (const j of S.just.slice()) { j.l -= dt; if (j.l <= 0) { S.just = S.just.filter(x => x !== j); S.cb[j.a + '>' + j.b] = S.day + 70; emit('cb', { a: j.a, b: j.b }) } }
  for (const p of S.P) if (p.cd > 0) p.cd -= dt;
  OPS.step(S, dt);
  for (const f of S.F) f.pr += dt / f.d; for (const f of S.F.filter(f => f.pr >= 1)) { S.F = S.F.filter(x => x !== f); hit(S, f) }
  // 移動
  const at = {};
  for (const u of S.A) {
    u.bt = 0; if (u.land > 0) u.land -= dt; const o = S.P[u.p].o, foe = atWar(S, u.o, o);
    if (u.rest > 0) u.rest -= dt; if (u.path.length && !(u.rest > 0) && !(foe && u.pr === 0 && S.P[u.path[0]].o !== u.o)) {
      const nx = u.path[0]; if (!canEnter(S, u.o, nx)) { u.path = []; u.pr = 0 } else {
        const e = edge(u.p, nx); if (!e) { u.path = []; u.pr = 0 } else {
          const nv = tl(S, u.o, 'nav'); u.pr += dt * UNIT[u.t].sp * OPS.speed(S, u) * (e.sea ? .85 * (1 + (nv >= 1 ? .25 : 0) + (nv >= 3 ? .35 : 0)) : 1) * (S.P[nx].o === u.o ? 1.25 : atWar(S, u.o, S.P[nx].o) ? .75 : 1) / e.d;
          if (u.pr >= 1) { u.from = u.p; u.p = nx; u.pr = 0; u.path.shift(); if (e.sea && atWar(S, u.o, S.P[nx].o)) u.land = OPS.escort(S, u.o, nx) ? 2 : 6 }
        }
      }
    } else if (!u.path.length) u.pr = 0;
    (at[u.p] = at[u.p] || []).push(u)
  }
  // 戦闘と占領
  for (const i in at) {
    const L = at[i], P = S.P[i], own = P.o; let battle = false; const os = [...new Set(L.map(u => u.o))];
    if (os.length > 1) for (let x = 0; x < os.length; x++)for (let y = x + 1; y < os.length; y++)if (atWar(S, os[x], os[y])) battle = true;
    if (battle) {
      const dm = new Map(); for (const a of L) {
        const foes = L.filter(b => atWar(S, a.o, b.o)); if (!foes.length) continue; a.bt = 1; const tot = foes.reduce((s, b) => s + b.n, 0); const def = allied(S, a.o, own);
        const nv = tl(S, a.o, 'nav'), lnd = a.land > 0 && !def ? (nv >= 4 ? 1 : nv >= 2 ? .82 : .65) : 1; const pw = a.n * atkOf(S, a.o, a.t) * .075 * dt * (.75 + rnd() * .5) * lnd * OPS.unitMod(S, a); OPS.fought(S, a, dt);
        for (const b of foes) { const bd = (allied(S, b.o, own) ? 1.12 + .16 * P.d * (a.t === 'art' ? .5 : 1) + OPS.guard(S, b.o) : 1) * (b.t === 'art' ? .6 : 1) * (b.o === S.me && !S.H ? [1.5, 1.15, 1][S.diff] : 1); dm.set(b, (dm.get(b) || 0) + pw * b.n / tot / bd) }
      }
      for (const [b, v] of dm) b.n -= v
    }
    const inv = L.filter(u => atWar(S, u.o, own) && u.n > 0); const guard = L.some(u => allied(S, u.o, own) && inv.some(v => atWar(S, u.o, v.o)));
    if (inv.length && !guard) {
      const lead = inv.reduce((a, b) => b.n > a.n ? b : a); if (P.kb !== lead.o) { P.kb = lead.o; P.k = 0; if (hum(S, own) || hum(S, lead.o)) emit('siege', { i, c: lead.o }) }
      const rt = dt / capDays(S, i, inv.filter(u => u.o === lead.o).reduce((t, u) => t + u.n, 0), lead.o); P.k += rt; lead.n -= (600 + 800 * P.d + 200 * P.t) * rt; if (P.k >= 1) { for (const u of inv) if (u.o === lead.o) u.rest = 2; take(S, +i, lead.o) }
    }
  }
  for (const p of S.P) if (p.k > 0 && p.kb && !S.A.some(a => a.o === p.kb && S.P[a.p] === p && !a.pr)) { p.k -= dt * .08; if (p.k <= 0) { p.k = 0; p.kb = null } }
  for (const u of S.A.filter(u => u.n < Math.max(250, u.mx * .05))) { S.A = S.A.filter(x => x !== u); emit('lost', { u }) }
  if (Math.floor(S.day) > d0) { daily(S, Math.floor(S.day) - d0); OPS.daily(S, Math.floor(S.day) - d0) }
}
function daily(S, n) {
  const tax = {}, man = {}, cnt = {}; S.P.forEach((p, i) => { tax[p.o] = (tax[p.o] || 0) + provTax(S, i); man[p.o] = (man[p.o] || 0) + provMan(S, i); cnt[p.o] = (cnt[p.o] || 0) + 1 }); const up = {}; for (const a of S.A) up[a.o] = (up[a.o] || 0) + a.n / 1000 * UNIT[a.t].up;
  for (const c in S.C) {
    const C = S.C[c]; if (!C.alive) continue; const m = hum(S, c) ? 1.1 : S.H ? 1 : [.8, 1, 1.25][S.diff]; C.inc = (tax[c] || 0) * (1 + ECO[tl(S, c, 'eco')]) * m * OPS.pol(S, c, 'tax'); C.up = (up[c] || 0) + OPS.upkeep(S, c); C.money += (C.inc - C.up) * n; C.mp = Math.min(C.mp + (man[c] || 0) * (1 + MAN[tl(S, c, 'man')]) * OPS.pol(S, c, 'man') * n, (man[c] || 0) * 420 + 20000); C.pp = Math.min(999, C.pp + (.8 + Math.min(1.2, (cnt[c] || 0) * .02)) * (1 + POL[tl(S, c, 'pol')]) * OPS.pol(S, c, 'pp') * n);
    if (C.money < 0) { for (const u of S.A) if (u.o === c) u.n *= .985; if (hum(S, c) && Math.floor(S.day) % 5 === 0) emit('broke', { c }); C.money = Math.max(C.money, -200) }
  }
  for (const k in S.rel) S.rel[k] *= .997; for (const k in S.cb) if (S.cb[k] < S.day) delete S.cb[k];
  for (const c in S.C) { const C = S.C[c]; if (!C.alive) continue; if (S.H && !S.H[c]) { } else if (c !== S.me && !S.H) { C.nx -= n; if (C.nx <= 0) { C.nx = 2 + rnd() * 2; think(S, c) } C.dn -= n; if (C.dn <= 0) { C.dn = 10 + rnd() * 14; diplo(S, c) } } else { const au = S.A.filter(u => u.o === c && u.auto); if (au.length) command(S, c, au) } }
  if (S.H) { for (const c in S.H) if (!S.won && S.C[c].alive && count(S, c) >= N * .6) { S.won = c; emit('win', { c }) } }
  else if (!S.won && count(S, S.me) >= N * .6) { S.won = 1; emit('win', {}) }
  while (!S.H && S.mis < MISSION.length && S.C[S.me].alive && MISSION[S.mis].ok(S, S.me)) { const m = MISSION[S.mis++]; S.C[S.me].money += m.r; emit('mission', { m }) }
}

// AI --------------------------------------------------------------
// 同じ都市に集まった待機部隊を、部隊のいない自国の都市へ分ける(国境を優先)
function spread(S, c, list, war) {
  const n = {}; for (const u of S.A) if (u.o === c) { const q = u.path.length ? u.path[u.path.length - 1] : u.p; n[q] = (n[q] || 0) + 1 }
  for (const u of list) {
    if (u.path.length || u.bt || S.P[u.p].o !== c || n[u.p] < 2) continue; let best = -1, bs = -1e9;
    for (const e of NB[u.p]) { if (S.P[e.j].o !== c || e.sea || e.j === u.from || (n[e.j] || 0) + 1 >= n[u.p]) continue; const edge = NB[e.j].some(x => war ? atWar(S, c, S.P[x.j].o) : S.P[x.j].o !== c); const s = -(n[e.j] || 0) * 3 + (edge ? 2 : 0) + rnd() * 2; if (s > bs) { bs = s; best = e.j } }
    if (best >= 0) { n[u.p]--; n[best] = (n[best] || 0) + 1; u.path = [best]; u.pr = 0 }
  }
}
function command(S, c, list) {
  const en = enemiesOf(S, c); if (!en.length) return;
  const foeAt = {}, myAt = {}; for (const u of S.A) { const v = u.n * atkOf(S, u.o, u.t); if (atWar(S, c, u.o)) foeAt[u.p] = (foeAt[u.p] || 0) + v; else if (allied(S, c, u.o)) myAt[u.path[0] ?? u.p] = (myAt[u.path[0] ?? u.p] || 0) + v }
  // 前線までの距離
  const D = new Float64Array(N).fill(1e9); let fr = []; S.P.forEach((p, i) => { if (atWar(S, c, p.o)) { D[i] = 0; fr.push(i) } }); while (fr.length) { const g = []; for (const i of fr) for (const e of NB[i]) if (D[e.j] > D[i] + e.d + (e.sea ? 4 : 0) && canEnter(S, c, e.j)) { D[e.j] = D[i] + e.d + (e.sea ? 4 : 0); g.push(e.j) } fr = g }
  for (const u of list) {
    if (u.pr > 0 || u.path.length && rnd() < .75) continue; const here = S.P[u.p]; /* 歩き出した部隊には、次の都市に着くまで新しい命令を出さない（出すと元の都市へ引き戻されて、はね返ったように見える） */ if (atWar(S, c, here.o)) { if (foeAt[u.p] > (myAt[u.p] || 0) * 2.2) { const b = NB[u.p].find(e => allied(S, c, S.P[e.j].o) && !foeAt[e.j]); if (b) u.path = [b.j] } continue }
    const mine = S.A.filter(a => a.p === u.p && a.o === c && !a.path.length).reduce((s, a) => s + a.n * atkOf(S, c, a.t), 0); let best = null, bs = -1e9;
    for (const e of NB[u.p]) { const q = S.P[e.j]; if (atWar(S, c, q.o)) { const f = (foeAt[e.j] || 0) * (1.1 + .16 * q.d); const sup = mine + (myAt[e.j] || 0); if (sup < f * 1.15 + 1500 || u.n < 1800 * (q.d + 1)) continue; const s = 30 + (S.C[q.o].cap === e.j ? 12 : 0) - f / 4000 - e.d - (e.sea ? 9 : 0) + (PV[e.j].c === c ? 10 : 0) + rnd() * 6; if (s > bs) { bs = s; best = e.j } } else if (allied(S, c, q.o) && foeAt[e.j] && !e.sea && !foeAt[u.p] && e.j !== u.from) { const s = 18 + rnd() * 5; if (s > bs) { bs = s; best = e.j } } }
    if (best != null) { u.path = [best]; u.pr = 0; continue }
    if (D[u.p] < 1e8) { let b = -1, d = D[u.p] - .1; for (const e of NB[u.p]) if (D[e.j] > 0 && D[e.j] < d && canEnter(S, c, e.j)) { d = D[e.j]; b = e.j } if (b >= 0 && (!NB[u.p].some(e => atWar(S, c, S.P[e.j].o)) || rnd() < .15)) { u.path = [b]; u.pr = 0 } }
  }
}
function think(S, c) {
  OPS.think(S, c);
  const C = S.C[c], war = enemiesOf(S, c).length > 0, inc = C.inc || taxOf(S, c); let up = upOf(S, c); const prov = core(S, c); if (!prov.length) return;
  const threat = S.just.some(j => j.b === c); const cap = inc * (war ? .8 : threat ? .65 : .34);
  // 部隊の合流
  const idle = S.A.filter(a => a.o === c && !a.path.length && !a.bt); for (let i = 0; i < idle.length; i++)for (let j = i + 1; j < idle.length; j++) { const a = idle[i], b = idle[j]; if (a.p === b.p && a.t === b.t && a.n > 0 && b.n > 0 && a.n + b.n < (war ? 90000 : 60000)) { a.n += b.n; a.mx = a.n; b.n = -1 } } S.A = S.A.filter(a => a.n !== -1);
  if (up < cap && C.mp > 2000 && C.money > 10) {
    const z = rnd(), t = tl(S, c, 'tank') && C.money > 150 && z < .4 ? 'tank' : tl(S, c, 'inf') >= 2 && z < .5 ? 'art' : tl(S, c, 'inf') && z < .7 ? 'mech' : 'inf', U = UNIT[t]; let n = Math.min(C.mp * (war ? .8 : .5), C.money * (war ? .7 : .4) / U.cost * 1000, (cap - up) / U.up * 1000, t !== 'inf' ? 30000 : 60000); n = Math.floor(n / 500) * 500;
    if (n >= 1500) { let ps = prov.filter(i => !S.Q.some(q => q.p === i) && !S.P[i].k); if (war) { const f = ps.filter(i => NB[i].some(e => atWar(S, c, S.P[e.j].o))); if (f.length) ps = f } else { const f = ps.filter(i => NB[i].some(e => S.P[e.j].o !== c)); if (f.length && rnd() < .7) ps = f } const emp = ps.filter(i => !S.A.some(a => a.p === i)); if (emp.length) ps = emp; if (ps.length) train(S, c, pick(ps), t, n) }
  }
  if (C.res.length < 2 && rnd() < .5) { const ks = ['eco', 'eco', 'inf', 'inf', 'man', 'tank', 'pol', 'air', 'nav', 'mis'].filter(k => tl(S, c, k) < 4 && !C.res.some(r => r.k === k) && techCost(S, c, k) < C.money * (war ? .3 : .6)); if (ks.length) research(S, c, pick(ks)) }
  if (!war || C.money > inc * 25) for (let z = 0; z < 2; z++) { const i = pick(prov), k = rnd(); if (k < .6 && S.P[i].t < 6 && tierCost(S, i) < C.money * .3) build(S, c, i, 't'); else if (k < .85 && S.P[i].d < 4 && defCost(S, i) < C.money * .15) build(S, c, i, 'd');  }
  const mineA = S.A.filter(a => a.o === c); if (!war) spread(S, c, mineA, false);
  if (war) {
    command(S, c, mineA); if (rnd() < .6) spread(S, c, mineA.filter(u => { const k = S.A.filter(a => a.o === c && a.p === u.p && !a.path.length).length; return k > 2 }), true);
    for (const e of enemiesOf(S, c).slice()) { const w = S.war[key(c, e)]; if (!w) continue; const quiet = S.day - Math.max(w.c, w.d); if (quiet > 70 && rnd() < .12) { if (e === S.me) emit('offer', { a: c }); else peace(S, c, e) } }
  }
}
function diplo(S, c) {
  if (!S.C[c].formed && S.C[c].pp >= 80 && rnd() < .4) { const f = formables(S, c).filter(f => f.ok); if (f.length) form(S, c, pick(f).f) }
  const C = S.C[c], war = enemiesOf(S, c).length; const nb = neigh(S, c);
  for (const k in S.cb) { const [a, b] = k.split('>'); if (a === c && S.C[b].alive && !allied(S, c, b)) { if (sidePower(S, c) > sidePower(S, b) * 1.1) { declare(S, c, b); return } } }
  const grace = [110, 60, 25][S.diff], busy = enemiesOf(S, S.me).length + S.just.filter(j => j.b === S.me).length >= [1, 2, 9][S.diff];
  if (!war && S.day > 18 && C.pp >= JCOST && rnd() < .08 + C.ag * .38) {
    const me = power(S, c); const t = nb.filter(b => !allied(S, c, b) && (S.truce[key(c, b)] || 0) < S.day && rel(S, c, b) < 35 && (b !== S.me || S.day > grace && !busy && rnd() < [.25, .55, 1][S.diff])).map(b => ({ b, r: me / sidePower(S, b) })).filter(o => o.r > 1.45 - C.ag * .25).sort((a, b) => b.r - a.r);
    if (t.length) { justify(S, c, t[Math.min(t.length - 1, rnd() * 2 | 0)].b); C.dn = 11; return }
  }
  if (rnd() < .35 && alliesOf(S, c).length < 3) { const t = nb.concat(nb.flatMap(x => neigh(S, x))).filter(b => b !== c && !allied(S, c, b) && !atWar(S, c, b) && alliesOf(S, b).length < 3 && rel(S, c, b) > -10); if (t.length) { const b = pick(t); if (b === S.me) { if (S.day > 10 && rel(S, c, b) > -5) emit('propose', { a: c }) } else { addRel(S, c, b, 12); if (rnd() < .35 + rel(S, c, b) / 100) makeAlly(S, c, b) } } }
}

// 人どうしの申し出への返事・部隊の操作（オンラインではホストのところで行う） ----------------
function answer(S, me, from, k, yes) {
  const id = k + from + '>' + me; if (!S.pend || S.pend[id] == null) return R(0, 'その申し出はもうありません'); delete S.pend[id];
  if (!yes) { addRel(S, me, from, -8); emit('refuse', { a: me, to: from, k }); return R(1, '断りました') }
  if (k === 'p') { if (!atWar(S, me, from)) return R(0, 'もう戦争していません'); peace(S, me, from); return R(1, S.C[from].n + 'と講和しました') }
  if (!S.C[from].alive || atWar(S, me, from)) return R(0, '同盟は結べません'); makeAlly(S, me, from); return R(1, S.C[from].n + 'と同盟を結びました')
}
const mine = (S, c, ids) => S.A.filter(u => u.o === c && ids.includes(u.id));
function setAuto(S, c, ids, on) { for (const u of mine(S, c, ids)) u.auto = on ? 1 : 0; return R(1, '') }
function split(S, c, id) { const u = mine(S, c, [id])[0]; if (!u || u.n < 1000) return R(0, '分けられません'); const n = Math.floor(u.n / 2); u.n -= n; u.mx = u.n; const b = { ...u, id: S.id++, n, mx: n, path: [] }; delete b.x; delete b.z; delete b.sp; S.A.push(b); return R(1, '') }
function merge(S, c, ids) { const L = mine(S, c, ids); if (L.length < 2) return R(0, ''); const u = L[0]; u.n = L.reduce((s, a) => s + a.n, 0); u.mx = u.n; const d = new Set(L.slice(1).map(a => a.id)); S.A = S.A.filter(a => !d.has(a.id)); return R(1, '') }
function halt(S, c, ids) { for (const u of mine(S, c, ids)) { if (u.pr > 0) u.path = u.path.slice(0, 1); else u.path = [] } return R(1, '') }
function disband(S, c, ids) { const d = new Set(mine(S, c, ids).map(u => u.id)); S.A.forEach(u => { if (d.has(u.id)) S.C[c].mp += Math.round(u.n * .9) }); S.A = S.A.filter(u => !d.has(u.id)); return R(1, '') }
for (const f of FORM) for (const n of f.need || []) if (byName[n] == null) throw new Error('都市名まちがい: ' + n);
root.SIM = { _emit: (t, d) => emit(t, d), sendHome, addArmy, addRel, hitOld: hit, answer, setAuto, split, merge, halt, disband, hum, PV, N, NB, UNIT, TECH, TDAYS, ROM, FORM, MISSION, JCOST, AACOST, AIRCOST, newGame, step, reindex, count, atWar, allied, enemiesOf, alliesOf, rel, tl, taxOf, manOf, upOf, ppOf, atkOf, power, sidePower, provPop, capDays, provTax, provMan, unlocked, train, build, tierCost, defCost, techCost, research, justify, declare, joinWar, peace, peaceChance, offerPeace, allyChance, offerAlly, makeAlly, breakAlly, improve, aid, formables, form, findPath, move, edge, strike, strikeInfo, canEnter, core, neigh, dist, key, clamp, on: f => { emit = f } };
})(typeof window !== 'undefined' ? window : globalThis);
