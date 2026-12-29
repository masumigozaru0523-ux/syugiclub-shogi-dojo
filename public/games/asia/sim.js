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
// 軍艦の航路。港から港へ、水の上だけを通る
const SB = PV.map(p => p.sh.map(s => ({ j: s[0], d: Math.max(1.5, s[1]), sea: 1, ln: s[2] })));
const byName = {}; PV.forEach((p, i) => byName[p.n] = i);

const UNIT = {
  inf: { n: '歩兵', atk: 1, cost: 4, up: .045, sp: .75, d: '安くて数をそろえやすい。都市の占領と守りの主力。' },
  tank: { n: '戦車', atk: 2.4, cost: 15, up: .14, sp: 1.2, d: '足が速く攻撃力は歩兵の2.4倍。値段と維持費は高い。', need: ['tank', 1] },
  ship: { n: '軍艦', atk: 1.5, cost: 9, up: .1, sp: 2.4, d: '港のある都市で作る。敵の船と戦い、港をふさぎ、上陸を助ける。都市の占領はできない。', ship: 1 }
};
// 気候: 進みやすさ・守りやすさ
const CLIM = { p: { n: '平地', mv: 1, df: 0 }, d: { n: '砂漠', mv: .82, df: .03 }, m: { n: '山岳', mv: .62, df: .24 }, j: { n: '密林', mv: .74, df: .13 }, s: { n: '草原', mv: 1.12, df: 0 }, c: { n: '寒冷地', mv: .85, df: .06 } };
// 資源: 持っている都市の数だけ国に効く(max まで)
const RES = {
  o: { n: '石油', d: '戦車・軍艦・空爆の費用 -4%と収入', v: .04, max: 6, inc: 2.5 }, r: { n: '米', d: '人員の増加 +4%', v: .04, max: 8, inc: 0 }, i: { n: '鉄', d: '部隊の費用 -3%', v: .03, max: 8, inc: 0 },
  t: { n: '茶と香辛料', d: '交易の収入 +5%と収入', v: .05, max: 8, inc: 1.5 }, g: { n: '宝石', d: '1日の収入が増える', v: 0, max: 99, inc: 3 }, k: { n: '半導体', d: '研究費 -4%', v: .04, max: 6, inc: 1.5 }
};
const WON = MAP.wonders, WAT = {}; WON.forEach(w => WAT[w.p] = w);
const EFFN = { tax: '税収', man: '人員の増加', pp: '政治力', def: '自国の都市の守り', atk: '攻撃', inf: '歩兵の攻撃', navy: '軍艦の攻撃', sci: '研究費', trade: '交易の収入', cost: '部隊の費用', heavy: '戦車と軍艦の費用', cap: '占領の速さ', sea: '海の移動', heal: '占領地の回復', sp: '敵地での移動', ally: '同盟の見込み' };
// 国策: 2つまで選べる
const DOC = {
  mob: { n: '総動員', d: '人員の増加 +30%、税収 -8%', e: { man: .3, tax: -.08 } }, free: { n: '自由貿易', d: '交易の収入 +50%、税収 +4%', e: { trade: .5, tax: .04 } }, cult: { n: '文化立国', d: '政治力 +25%、同盟の見込み +15%', e: { pp: .25, ally: .15 } },
  navy: { n: '海洋国家', d: '軍艦の攻撃 +15%、海の移動 +25%', e: { navy: .15, sea: .25 } }, fort: { n: '守りの国', d: '自国の都市の守り +20%、攻撃 -5%', e: { def: .2, atk: -.05 } }, sci: { n: '科学立国', d: '研究費 -18%', e: { sci: .18 } },
  bltz: { n: '電撃作戦', d: '敵地での移動 +25%、占領の速さ +20%、守り -10%', e: { sp: .25, cap: .2, def: -.1 } }, farm: { n: '復興と農業', d: '占領地の回復が2倍、人員の増加 +10%', e: { heal: 1, man: .1 } }
}, DOCPP = 40;
const TECH = {
  inf: { n: '歩兵', d: ['歩兵の攻撃 +10%', '歩兵の攻撃 +10%', '歩兵の攻撃 +12%', '歩兵の攻撃 +15%'] },
  tank: { n: '機甲', d: ['戦車を解放', '戦車の攻撃 +12%', '戦車の攻撃 +12%', '戦車の攻撃 +18%'] },
  eco: { n: '経済', d: ['税収 +10%', '税収 +10%', '税収 +15%', '税収 +20%'] },
  man: { n: '動員', d: ['人員の増加 +25%', '人員の増加 +25%', '編成時間 -30%', '人員の増加 +50%'] },
  pol: { n: '政治', d: ['政治力 +20%', '政治力 +20%', '正当化の日数 -30%', '政治力 +40%'] },
  nav: { n: '海軍', d: ['海の移動 +25%', '軍艦の攻撃 +20%、上陸の不利を半減', '海の移動 +35%', '軍艦の攻撃 +30%、上陸の不利なし'] },
  air: { n: '航空', d: ['空爆の威力 +30%', '航続距離 +35%', '空爆の威力 +40%', '再出撃が2倍速'] },
  mis: { n: 'ミサイル', d: ['ミサイルを解放', '射程 +40%', '威力 +50%', '再発射が2倍速'] }
};
const TCOST = [60, 170, 430, 1050], TDAYS = [8, 15, 25, 40], ROM = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ'];
// 樹立できる国。need の都市をすべて持つと、国名・国旗・色が変わる
const FORM = [
  { f: 'dainip', n: '大日本帝国', col: '#b8404a', by: ['jp'], need: '東京 ソウル 平壌 台北 ユジノサハリンスク'.split(' ') },
  { f: 'edo', n: '江戸幕府', col: '#3f6b58', by: ['jp'], need: '東京 京都 大阪 札幌 那覇 釜山'.split(' ') },
  { f: 'kogu', n: '高句麗', col: '#8e3a44', by: ['kr', 'kp'], need: '平壌 ソウル 瀋陽 長春'.split(' ') },
  { f: 'koryo', n: '高麗', col: '#3f8078', by: ['kr', 'kp'], need: 'ソウル 平壌 開城 釜山'.split(' ') },
  { f: 'dhan', n: '大韓帝国', col: '#6f8fd0', by: ['kr', 'kp'], need: 'ソウル 平壌 咸興 済州 清津'.split(' ') },
  { f: 'han', n: '漢', col: '#b03a34', by: ['cn', 'tw'], need: '西安 南京 酒泉 ハノイ 平壌'.split(' ') },
  { f: 'tang', n: '唐', col: '#d9a83a', by: ['cn', 'tw'], need: '西安 北京 カシュガル ハノイ サマルカンド'.split(' ') },
  { f: 'ming', n: '明', col: '#c4353a', by: ['cn', 'tw'], need: '南京 北京 昆明 瀋陽 ハノイ'.split(' ') },
  { f: 'qing', n: '清', col: '#d8b23a', by: ['cn', 'mn'], need: '北京 瀋陽 ウランバートル 台北 ラサ カシュガル'.split(' ') },
  { f: 'roc5', n: '中華民国', col: '#4a72b8', by: ['tw'], need: '台北 南京 上海 広州 北京'.split(' ') },
  { f: 'tungning', n: '東寧王国', col: '#3f6f98', by: ['tw'], need: '台北 高雄 福州'.split(' ') },
  { f: 'moeng', n: 'モンゴル帝国', col: '#4a90c9', by: ['mn'], need: 'ウランバートル 北京 カシュガル サマルカンド バグダード アスタナ'.split(' ') },
  { f: 'yuan', n: '元', col: '#5a86c0', by: ['mn'], need: 'ウランバートル 北京 西安 平壌 ラサ'.split(' ') },
  { f: 'nguyen', n: '大南（阮朝）', col: '#cfa838', by: ['vn'], need: 'ハノイ フエ ホーチミン プノンペン ビエンチャン'.split(' ') },
  { f: 'khmer', n: 'クメール帝国', col: '#94424c', by: ['kh'], need: 'シェムリアップ プノンペン パクセー バンコク カントー'.split(' ') },
  { f: 'lanx', n: 'ラーンサーン王国', col: '#c05a5a', by: ['la'], need: 'ルアンパバーン ビエンチャン ウドーンターニー チェンマイ'.split(' ') },
  { f: 'ayut', n: 'アユタヤ王朝', col: '#b04a48', by: ['th'], need: 'バンコク チェンマイ シェムリアップ ダウェイ'.split(' ') },
  { f: 'siam', n: 'シャム王国', col: '#c75a5e', by: ['th'], need: 'バンコク ビエンチャン ルアンパバーン シェムリアップ ペナン'.split(' ') },
  { f: 'taung', n: 'タウングー朝', col: '#c9a86a', by: ['mm'], need: 'ヤンゴン マンダレー チェンマイ バンコク ビエンチャン'.split(' ') },
  { f: 'maja', n: 'マジャパヒト王国', col: '#c04a42', by: ['id'], need: 'ジャカルタ スラバヤ デンパサール シンガポール バンダルスリブガワン ディリ'.split(' ') },
  { f: 'sriv', n: 'シュリーヴィジャヤ王国', col: '#9c4650', by: ['id', 'my', 'sg'], need: 'パレンバン ジャカルタ クアラルンプール シンガポール スラートターニー'.split(' ') },
  { f: 'melaka', n: 'マラッカ王国', col: '#c9b26a', by: ['my', 'sg'], need: 'クアラルンプール ジョホールバル シンガポール メダン'.split(' ') },
  { f: 'bruemp', n: 'ブルネイ帝国', col: '#d8ba3a', by: ['bn'], need: 'バンダルスリブガワン クチン コタキナバル サンボアンガ マニラ'.split(' ') },
  { f: 'philr', n: 'フィリピン第一共和国', col: '#4f78c4', by: ['ph'], need: 'マニラ セブ ダバオ プエルトプリンセサ コタキナバル'.split(' ') },
  { f: 'singap', n: 'シンガプーラ王国', col: '#d06060', by: ['sg'], need: 'シンガポール ジョホールバル パレンバン'.split(' ') },
  { f: 'mughal', n: 'ムガル帝国', col: '#4f8f5a', by: ['in', 'pk', 'bd'], need: 'デリー ラホール ダッカ カーブル アーグラ'.split(' ') },
  { f: 'maurya', n: 'マウリヤ朝', col: '#dc8a3e', by: ['in'], need: 'パトナ デリー ダッカ カラチ カンダハール'.split(' ') },
  { f: 'maratha', n: 'マラーター王国', col: '#e08a4a', by: ['in'], need: 'プネー デリー ナーグプル ラホール'.split(' ') },
  { f: 'bengal', n: 'ベンガル・スルターン朝', col: '#4a8f80', by: ['bd'], need: 'ダッカ コルカタ パトナ グワーハーティー'.split(' ') },
  { f: 'kandy', n: 'キャンディ王国', col: '#a04a48', by: ['lk'], need: 'キャンディ コロンボ マドゥライ マレ'.split(' ') },
  { f: 'gorkha', n: 'ゴルカ王国', col: '#b84a62', by: ['np'], need: 'カトマンズ ダージリン シムラー ティンプー'.split(' ') },
  { f: 'bhutk', n: '雷龍の王国', col: '#e09a3a', by: ['bt'], need: 'ティンプー ダージリン ラサ'.split(' ') },
  { f: 'maldk', n: 'モルディブ・スルターン国', col: '#c84a58', by: ['mv'], need: 'マレ コーチ コロンボ'.split(' ') },
  { f: 'durr', n: 'ドゥッラーニー帝国', col: '#5a7a9c', by: ['af'], need: 'カンダハール カーブル ペシャーワル ラホール マシュハド'.split(' ') },
  { f: 'safav', n: 'ペルシア帝国', col: '#4f9a62', by: ['ir'], need: 'テヘラン エスファハーン バグダード バクー ヘラート'.split(' ') },
  { f: 'achaem', n: 'アケメネス朝ペルシア', col: '#b84a4e', by: ['ir'], need: 'シーラーズ バグダード アンカラ エルサレム サマルカンド'.split(' ') },
  { f: 'babyl', n: 'バビロニア王国', col: '#4a72b0', by: ['iq'], need: 'バグダード バスラ ダマスカス エルサレム'.split(' ') },
  { f: 'abbas', n: 'アッバース朝', col: '#55555c', by: ['iq'], need: 'バグダード ダマスカス マディーナ テヘラン マスカット'.split(' ') },
  { f: 'umay', n: 'ウマイヤ朝', col: '#c9cbb8', by: ['sy'], need: 'ダマスカス エルサレム バグダード ジッダ テヘラン'.split(' ') },
  { f: 'ott', n: 'オスマン帝国', col: '#3f8a5c', by: ['tr'], need: 'イスタンブール ダマスカス バグダード エルサレム マディーナ'.split(' ') },
  { f: 'seljuk', n: 'セルジューク朝', col: '#4a9cbc', by: ['tr', 'tm'], need: 'コンヤ エルズルム バグダード テヘラン マル'.split(' ') },
  { f: 'arabf', n: 'アラブ連邦', col: '#5f6f58', by: ['jo', 'iq'], need: 'アンマン バグダード バスラ'.split(' ') },
  { f: 'arabu', n: 'アラビア連合', col: '#5a9a62', by: ['sa', 'ye', 'om', 'ae', 'qa', 'bh', 'kw'], need: 'リヤド サナア マスカット アブダビ ドーハ クウェート市'.split(' ') },
  { f: 'gulf', n: '湾岸連合', col: '#9c5662', by: ['ae', 'qa', 'bh', 'kw', 'om'], need: 'アブダビ ドーハ マナーマ クウェート市 マスカット'.split(' ') },
  { f: 'himyar', n: 'ヒムヤル王国', col: '#a8643e', by: ['ye'], need: 'サナア アデン サラーラ アブハー'.split(' ') },
  { f: 'omanem', n: 'オマーン帝国', col: '#b04048', by: ['om'], need: 'マスカット バンダルアッバース グワーダル マナーマ'.split(' ') },
  { f: 'phoen', n: 'フェニキア', col: '#8a5a98', by: ['lb'], need: 'ベイルート ラタキア ニコシア テルアビブ'.split(' ') },
  { f: 'cypk', n: 'キプロス王国', col: '#d0a868', by: ['cy'], need: 'ニコシア アンタルヤ ベイルート'.split(' ') },
  { f: 'georg', n: 'グルジア王国', col: '#c9b8a4', by: ['ge'], need: 'トビリシ クタイシ エレバン トラブゾン'.split(' ') },
  { f: 'armen', n: 'アルメニア王国', col: '#b85a48', by: ['am'], need: 'エレバン ヴァン ディヤルバクル タブリーズ'.split(' ') },
  { f: 'shirv', n: 'シルヴァン・シャー朝', col: '#3f8ca8', by: ['az'], need: 'バクー ギャンジャ ラシュト トビリシ'.split(' ') },
  { f: 'golden', n: 'ジョチ・ウルス', col: '#c98a5a', by: ['kz'], need: 'アスタナ アティラウ チェリャビンスク オムスク ヌクス'.split(' ') },
  { f: 'kazakh', n: 'カザフ・ハン国', col: '#4aa8c0', by: ['kz'], need: 'アスタナ アルマトイ シムケント タシケント ビシュケク'.split(' ') },
  { f: 'timur', n: 'ティムール帝国', col: '#4a88a0', by: ['uz', 'tj'], need: 'サマルカンド ヘラート テヘラン バグダード デリー'.split(' ') },
  { f: 'khwar', n: 'ホラズム・シャー朝', col: '#4f7a68', by: ['tm', 'uz'], need: 'ダショグズ ブハラ マル マシュハド ヘラート'.split(' ') },
  { f: 'kyrg', n: 'キルギス可汗国', col: '#c05a4a', by: ['kg'], need: 'ビシュケク オシ アルマトイ アバカン'.split(' ') },
  { f: 'saman', n: 'サーマーン朝', col: '#a88a4a', by: ['tj'], need: 'ドゥシャンベ ブハラ サマルカンド マシュハド カーブル'.split(' ') },
  { f: 'ussr', n: 'ソビエト連邦', col: '#c23a32', by: ['ru'], need: 'エカテリンブルク アスタナ タシケント ビシュケク ドゥシャンベ アシガバート トビリシ エレバン バクー'.split(' ') },
  { f: 'rusemp', n: 'ロシア帝国', col: '#9a8fc4', by: ['ru'], need: 'エカテリンブルク ウラジオストク アスタナ タシケント トビリシ'.split(' ') },
  { f: 'sibir', n: 'シベリア共和国', col: '#7fae8c', by: ['ru'], need: 'ノヴォシビルスク ヤクーツク ウランバートル ハルビン'.split(' ') },
  { f: 'silk', n: 'シルクロード連盟', col: '#b08a4e', by: ['kz', 'uz', 'tm', 'kg', 'tj', 'mn', 'af'], need: '西安 サマルカンド テヘラン カシュガル'.split(' ') },
  { f: 'seu', n: '東南アジア連合', col: '#3f72b0', by: ['vn', 'la', 'kh', 'th', 'mm', 'my', 'sg', 'bn', 'id', 'ph', 'tl'], need: 'ジャカルタ マニラ バンコク ハノイ ヤンゴン シンガポール クアラルンプール'.split(' ') },
  { f: 'asia', n: 'アジア連邦', col: '#c8503f', by: null, share: .35 }
];
const MISSION = [
  { n: '首都の街ティアを1つ上げる', r: 60, ok: (S, m) => S.P[capOf(S, m)] && S.P[capOf(S, m)].t > S.st.t0 },
  { n: '部隊を1つ編成する', r: 40, ok: (S, m) => S.st.made > 0 },
  { n: '国策を1つ選ぶ', r: 50, ok: (S, m) => S.C[m].doc.length > 0 },
  { n: '技術を1つ研究する', r: 60, ok: (S, m) => S.st.tech > 0 },
  { n: 'ほかの国と交易を始める', r: 70, ok: (S, m) => tradesOf(S, m).length > 0 },
  { n: 'どこかの国と同盟を結ぶ', r: 80, ok: (S, m) => alliesOf(S, m).length > 0 },
  { n: '戦争を正当化する', r: 60, ok: (S, m) => S.st.just > 0 },
  { n: '都市を3つ占領する', r: 150, ok: (S, m) => S.st.took >= 3 },
  { n: '国を1つ降伏させる', r: 250, ok: (S, m) => S.st.kills > 0 },
  { n: '名所を3つ持つ', r: 250, ok: (S, m) => wondersOf(S, m).length >= 3 },
  { n: '空爆か海戦で敵に損害を出す', r: 120, ok: (S, m) => S.st.hits > 0 || S.st.sea > 0 },
  { n: '40都市を支配する', r: 500, ok: (S, m) => count(S, m) >= 40 },
  { n: '歴史の国を樹立する', r: 600, ok: (S, m) => S.C[m].formed },
  { n: '80都市を支配する', r: 1200, ok: (S, m) => count(S, m) >= 80 }
];
const WINP = Math.ceil(N * .5), WINW = 12; // 勝利: 都市の半分、または名所12

// 難しさごとの、遊び手の強さと税収の補正
const HELP = [1.75, 1.35, 1.1], HTAX = [1.6, 1.3, 1.1];
let emit = () => { };
const count = (S, c) => { let n = 0; for (const p of S.P) if (p.o === c) n++; return n };
const capOf = (S, c) => S.C[c].cap;
const atWar = (S, a, b) => a !== b && !!S.war[key(a, b)];
const allied = (S, a, b) => a === b || !!S.ally[key(a, b)];
const enemiesOf = (S, c) => S._en[c] || [];
const alliesOf = (S, c) => S._al[c] || [];
function reindex(S) {
  S._m = {};
  S._en = {}; S._al = {};
  for (const k in S.war) { const [a, b] = k.split('|'); (S._en[a] = S._en[a] || []).push(b); (S._en[b] = S._en[b] || []).push(a) }
  for (const k in S.ally) { const [a, b] = k.split('|'); (S._al[a] = S._al[a] || []).push(b); (S._al[b] = S._al[b] || []).push(a) }
}
const rel = (S, a, b) => S.rel[key(a, b)] || 0;
const addRel = (S, a, b, v) => { S.rel[key(a, b)] = clamp(rel(S, a, b) + v, -100, 100) };
const tl = (S, c, k) => S.C[c].tech[k] || 0;
const wondersOf = (S, c) => WON.filter(w => S.P[w.p].o === c);
const tradesOf = (S, c) => { const o = []; for (const k in S.trade) { const [a, b] = k.split('|'); if (a === c) o.push(b); else if (b === c) o.push(a) } return o };
// 国の補正(名所・資源・国策・できごと)をまとめる。reindex と日付の変わり目で作り直す
function mods(S, c) {
  if (S._m[c]) return S._m[c]; const m = { tax: 0, man: 0, pp: 0, def: 0, atk: 0, inf: 0, navy: 0, sci: 0, trade: 0, cost: 0, heavy: 0, cap: 0, sea: 0, heal: 0, sp: 0, ally: 0, inc: 0, res: { o: 0, r: 0, i: 0, t: 0, g: 0, k: 0 } };
  S.P.forEach((p, i) => { if (p.o === c && PV[i].rs) { m.res[PV[i].rs]++; m.inc += RES[PV[i].rs].inc * calm(S, i) } });
  const f = k => Math.min(m.res[k], RES[k].max) * RES[k].v; m.heavy += f('o'); m.man += f('r'); m.cost += f('i'); m.trade += f('t'); m.sci += f('k');
  for (const w of WON) if (S.P[w.p].o === c) m[w.k] += w.v; for (const d of S.C[c].doc) for (const k in DOC[d].e) m[k] += DOC[d].e[k]; for (const x of S.fx) if (x.c === c) m[x.k] += x.v;
  return S._m[c] = m
}
// 季節: 1雪 2雨季 3酷暑
const month = S => new Date(2030, 0, 1 + Math.floor(S.day)).getMonth() + 1;
function season(S, i) { const m = S.mon, p = PV[i]; if ((m === 12 || m <= 2) && (p.la > 39 || p.cl === 'c' || p.cl === 'm' && p.la > 27 && !(p.lo > 103 && p.la < 37))) return 1; if (m >= 6 && m <= 9 && p.la > 4 && p.la < 28 && p.lo > 69 && p.cl !== 'd') return 2; if (m >= 6 && m <= 8 && p.cl === 'd') return 3; return 0 }
const SEAS = [null, { n: '雪', mv: .7, d: '移動が遅く、攻めこむ軍は兵が減る' }, { n: '雨季', mv: .72, d: '移動が遅い' }, { n: '酷暑', mv: .88, d: '攻めこむ軍は兵が減る' }];

// 経済と兵力のもとになる「国力人口」。人口の差をやわらげて、小さい国でも遊べるようにする
const EP = {}; for (const c in MAP.countries) EP[c] = 2.4 * MAP.countries[c].pop ** .55;
function newGame(me, diff) {
  const S = { v: 1, day: 0, mon: 1, trade: {}, fx: [], ty: [], hist: [], ev: 14, evd: [], me, diff, C: {}, P: [], A: [], Q: [], F: [], war: {}, ally: {}, rel: {}, just: [], cb: {}, truce: {}, id: 1, log: [],
    st: { made: 0, tech: 0, just: 0, took: 0, kills: 0, hits: 0, sea: 0, lost: 0, t0: 0 }, mis: 0, won: 0 };
  PV.forEach(p => S.P.push({ o: p.c, t: p.cap ? 2 : 1, d: p.cap ? 1 : 0, aa: 0, air: p.cap && !p.m ? 1 : 0, cd: 0, k: 0, kb: null, h: [[0, p.c]] }));
  for (const c in MAP.countries) {
    const m = MAP.countries[c], core = PV.map((p, i) => i).filter(i => PV[i].c === c);
    S.C[c] = { n: m.n, f: c, col: m.col, money: 0, mp: Math.round(EP[c] * 3600 + 14000), pp: 40, doc: [], dcd: 0, tech: {}, res: [], cap: core.find(i => PV[i].cap), core: core.length, max: core.length, alive: 1,
      ag: rnd() ** 1.6, nx: 1 + rnd() * 6, dn: 12 + rnd() * 20, mcd: 0 };
  }
  reindex(S);
  for (const c in S.C) {
    const C = S.C[c], inc = taxOf(S, c); C.f0 = clamp(Math.sqrt(inc / 45), .35, 1.5); C.money = inc * 14 + 120;
    const want = Math.min(C.mp * .55, inc * .22 / UNIT.inf.up * 1000); const k = clamp(Math.round(core(S, c).length / 4), 1, 6);
    const cities = core(S, c).sort((a, b) => PV[b].w - PV[a].w);
    for (let i = 0; i < k; i++) { const n = Math.round(want / k / 500) * 500; if (n >= 500) { addArmy(S, c, 'inf', n, cities[i % cities.length]); C.mp -= n } }
    const ports = cities.filter(i => SB[i].length); if (ports.length && inc > 14) addArmy(S, c, 'ship', clamp(Math.round(inc / 9), 2, 12) * 1000, ports[0]);
    if (c !== me) C.doc = [pick(Object.keys(DOC))];
  }
  S.st.t0 = S.P[S.C[me].cap].t; S.C[me].pp = 60;
  // 近い国どうしの軽い同盟
  const ids = Object.keys(S.C).filter(c => c !== me);
  for (let i = 0; i < 9; i++) { const a = pick(ids), b = pick(neigh(S, a).filter(x => x !== me)); if (b && alliesOf(S, a).length < 2 && alliesOf(S, b).length < 2 && !allied(S, a, b)) { S.ally[key(a, b)] = 1; addRel(S, a, b, 40); reindex(S) } }
  for (let i = 0; i < 40; i++) { const a = pick(ids), b = pick(neigh(S, a).filter(x => x !== me)); if (b && tradesOf(S, a).length < 3 && tradesOf(S, b).length < 3) S.trade[key(a, b)] = 1 }
  snap(S); return S;
}
function snap(S) { const o = {}; for (const p of S.P) o[p.o] = (o[p.o] || 0) + 1; for (const c in o) if (o[c] < 4 && c !== S.me) delete o[c]; S.hist.push([Math.floor(S.day), o]); if (S.hist.length > 160) S.hist = S.hist.filter((_, i) => i % 2 === 0) }
const core = (S, c) => S.P.map((p, i) => i).filter(i => S.P[i].o === c);
function neigh(S, c) { const s = new Set(); S.P.forEach((p, i) => { if (p.o === c) for (const e of NB[i]) { const o = S.P[e.j].o; if (o !== c) s.add(o) } }); return [...s] }
// 占領したばかりの都市は働かない。60日かけて少しずつ回復する
const calm = (S, i) => { const p = S.P[i]; return PV[i].c === p.o ? 1 : .15 + .55 * Math.min(1, (S.day - (p.oc ?? -99)) * (1 + (S._m[p.o] ? S._m[p.o].heal : 0)) / 60) };
// n人で占領するのにかかる日数。元の持ち主が取り返すときは半分
function capDays(S, i, n, by) { const p = S.P[i]; return (5 + p.t * .8 + p.d * 2.5 + (S.C[p.o].cap === +i ? 6 : 0)) / clamp((n / 20000) ** .35, .5, 1.5) * (PV[i].c === by ? .5 : 1) / (1 + mods(S, by).cap) }
const provPop = i => MAP.countries[PV[i].c].pop * PV[i].w;
function provTax(S, i) { const p = S.P[i], m = MAP.countries[PV[i].c]; return (EP[PV[i].c] * PV[i].w * m.rich * .68 + 1.5 + (PV[i].m ? 3 : 0)) * (1 + .22 * (p.t - 1)) * calm(S, i) * (p.bl > S.day ? .5 : 1) }
const provMan = (S, i) => (EP[PV[i].c] * PV[i].w * 32 + 22) * (1 + .1 * (S.P[i].t - 1)) * calm(S, i);
const ECO = [0, .1, .2, .35, .55], MAN = [0, .25, .5, .5, 1], POL = [0, .2, .4, .4, .8];
function tradeInc(S, c) { const L = tradesOf(S, c); if (!L.length) return 0; const me = baseTax(S, c); return L.reduce((t, x) => t + 1.5 + .05 * Math.min(me, baseTax(S, x) * 1.5), 0) * (1 + mods(S, c).trade) }
const baseTax = (S, c) => { let t = 0; S.P.forEach((p, i) => { if (p.o === c) t += provTax(S, i) }); return t };
const hum = (S, c) => S.H ? !!S.H[c] : c === S.me;   // 人が動かす国（オンラインでは全員、ひとりの時は自分だけ）
const taxMul = (S, c) => (1 + ECO[tl(S, c, 'eco')] + mods(S, c).tax) * (S.H ? (S.H[c] ? 1.1 : 1) : c === S.me ? HTAX[S.diff] : [.8, 1, 1.2][S.diff]);
const taxOf = (S, c) => (baseTax(S, c) + mods(S, c).inc) * taxMul(S, c) + tradeInc(S, c);
const manMul = (S, c) => 1 + MAN[tl(S, c, 'man')] + mods(S, c).man;
function manOf(S, c) { let t = 0; S.P.forEach((p, i) => { if (p.o === c) t += provMan(S, i) }); return t * manMul(S, c) }
const costOf = (S, c, t) => UNIT[t].cost * Math.max(.4, 1 - mods(S, c).cost - (t === 'inf' ? 0 : mods(S, c).heavy));
const upOf = (S, c) => S.A.reduce((s, a) => a.o === c ? s + a.n / 1000 * UNIT[a.t].up : s, 0);
const ppOf = (S, c) => (.8 + Math.min(1.2, count(S, c) * .02)) * (1 + POL[tl(S, c, 'pol')] + mods(S, c).pp);
const atkOf = (S, c, t) => UNIT[t].atk * (c === S.me && !S.H ? HELP[S.diff] : 1) * (1 + (t === 'inf' ? [0, .1, .2, .32, .47] : t === 'ship' ? [0, 0, .2, .2, .5] : [0, 0, .12, .24, .42])[tl(S, c, t === 'ship' ? 'nav' : t)] + mods(S, c).atk + (t === 'inf' ? mods(S, c).inf : t === 'ship' ? mods(S, c).navy : 0));
const power = (S, c) => S.A.reduce((s, a) => a.o === c ? s + a.n * atkOf(S, c, a.t) : s, 0) + Math.min(S.C[c].mp, S.C[c].money / 4 * 1000) * .45 + 3000;
const sidePower = (S, c) => power(S, c) + alliesOf(S, c).reduce((s, x) => s + power(S, x) * .6, 0);

function addArmy(S, o, t, n, p) { const a = { id: S.id++, o, t, n, mx: n, p, path: [], pr: 0, auto: 0, land: 0 }; S.A.push(a); return a }

// 行動 ------------------------------------------------------------
const R = (ok, m) => ({ ok, m });
const unlocked = (S, c, t) => !UNIT[t].need || tl(S, c, UNIT[t].need[0]) >= UNIT[t].need[1];
function train(S, c, p, t, n) {
  const C = S.C[c], cost = n / 1000 * costOf(S, c, t);
  if (S.P[p].o !== c) return R(0, '自分の都市ではありません'); if (!unlocked(S, c, t)) return R(0, '「機甲Ⅰ」の研究が必要です');
  if (t === 'ship' && !SB[p].length) return R(0, '軍艦は港のある都市で作れます'); if (n < 1000) return R(0, '1,000人から編成できます'); if (C.money < cost) return R(0, 'お金が足りません'); if (C.mp < n) return R(0, '人員が足りません');
  if (S.Q.some(q => q.p === p)) return R(0, 'この都市はすでに編成中です');
  C.money -= cost; C.mp -= n; const d = (t === 'ship' ? 6 + n / 1600 : 3 + Math.min(9, n / 14000)) * (t === 'tank' ? 1.3 : 1) * (tl(S, c, 'man') >= 3 ? .7 : 1);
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
const techCost = (S, c, k) => Math.round(TCOST[tl(S, c, k)] * S.C[c].f0 * Math.max(.4, 1 - mods(S, c).sci));
function research(S, c, k) {
  const C = S.C[c], l = tl(S, c, k); if (l >= 4) return R(0, '研究済みです'); if (C.res.some(r => r.k === k)) return R(0, '研究中です'); if (C.res.length >= 2 && !(S.blk && !S.H && c === S.me)) return R(0, '同時に研究できるのは2つまでです');
  const cost = techCost(S, c, k); if (C.money < cost) return R(0, 'お金が足りません'); C.money -= cost; C.res.push({ k, l: TDAYS[l], d: TDAYS[l] }); return R(1, TECH[k].n + ROM[l] + 'の研究を始めました')
}
const JCOST = 25;
function justify(S, a, b) {
  if (allied(S, a, b)) return R(0, '同盟国には宣戦できません'); if (atWar(S, a, b)) return R(0, 'すでに戦争中です'); if (S.just.some(j => j.a === a && j.b === b)) return R(0, '正当化を進めています');
  if (S.cb[a + '>' + b]) return R(0, 'もう宣戦布告できます'); if ((S.truce[key(a, b)] || 0) > S.day) return R(0, '停戦中です(残り' + Math.ceil(S.truce[key(a, b)] - S.day) + '日)');
  if (S.C[a].pp < JCOST) return R(0, '政治力が足りません(' + JCOST + '必要)'); S.C[a].pp -= JCOST; const d = tl(S, a, 'pol') >= 3 ? 7 : 10; S.just.push({ a, b, l: d, d }); addRel(S, a, b, -35); if (a === S.me) S.st.just++;
  emit('just', { a, b }); return R(1, S.C[b].n + 'への戦争を正当化しています')
}
function setWar(S, a, b) { if (a === b || atWar(S, a, b)) return; delete S.ally[key(a, b)]; delete S.trade[key(a, b)]; S.war[key(a, b)] = { d: S.day, by: a, c: 0 }; S.just = S.just.filter(j => !(j.a === a && j.b === b || j.a === b && j.b === a)); addRel(S, a, b, -60); reindex(S) }
function declare(S, a, b) {
  if (!S.cb[a + '>' + b]) return R(0, '先に戦争を正当化してください'); delete S.cb[a + '>' + b]; setWar(S, a, b); emit('war', { a, b });
  for (const x of alliesOf(S, b).slice()) if (x !== a && !atWar(S, x, a)) { if (hum(S, x)) emit('call', { a, b, x }); else if (allied(S, x, a)) { delete S.ally[key(x, a)]; reindex(S) } else { setWar(S, x, a); emit('join', { x, b, a }) } }
  return R(1, S.C[b].n + 'に宣戦布告しました')
}
function joinWar(S, x, b, a) { setWar(S, x, a); addRel(S, x, b, 30); emit('join', { x, b, a }) }
function peace(S, a, b) {
  delete S.war[key(a, b)]; S.truce[key(a, b)] = S.day + 60; reindex(S);
  for (const u of S.A) if ((u.o === a || u.o === b) && u.t !== 'ship') { const o = S.P[u.p].o; if (o !== u.o && !allied(S, u.o, o) && !atWar(S, u.o, o)) sendHome(S, u) } emit('peace', { a, b })
}
function sendHome(S, u) { let b = -1, bd = 1e9; S.P.forEach((p, i) => { if (p.o === u.o) { const d = dist(u.p, i); if (d < bd) { bd = d; b = i } } }); if (b >= 0) { u.p = b; u.path = []; u.pr = 0 } }
// 相手が講和に応じる見込み 0-1
function peaceChance(S, a, b) { const w = S.war[key(a, b)]; if (!w) return 0; const r = sidePower(S, a) / sidePower(S, b), long = (S.day - w.d) / 120; return clamp(.12 + (r - 1) * .35 + long * .3, .02, .95) }
function offerPeace(S, a, b) { const C = S.C[a]; if (C.pp < 10) return R(0, '政治力が足りません(10必要)'); C.pp -= 10; if (S.H && S.H[b]) { (S.pend = S.pend || {})['p' + a + '>' + b] = S.day; emit('offer', { a, to: b, h: 1 }); return R(1, S.C[b].n + 'に講和を申し出ました。返事を待っています') } if (S.H && false) return R(0, 'だれも動かしていない国とは結べません'); if (rnd() < peaceChance(S, a, b)) { peace(S, a, b); return R(1, S.C[b].n + 'が講和に応じました') } return R(0, S.C[b].n + 'は講和を断りました') }
function allyChance(S, a, b) {
  if (atWar(S, a, b) || allied(S, a, b) || alliesOf(S, b).length >= 4 || alliesOf(S, a).length >= 4) return 0; const ce = enemiesOf(S, a).filter(x => atWar(S, b, x)).length;
  return clamp(.15 + rel(S, a, b) / 90 + ce * .3 + (power(S, a) / power(S, b) > 1.3 ? .12 : 0) + mods(S, a).ally + (S.trade[key(a, b)] ? .1 : 0) - (enemiesOf(S, a).length && !ce ? .3 : 0), 0, .95)
}
function offerAlly(S, a, b) { const C = S.C[a]; if (C.pp < 15) return R(0, '政治力が足りません(15必要)'); C.pp -= 15; if (S.H && S.H[b]) { (S.pend = S.pend || {})['a' + a + '>' + b] = S.day; emit('propose', { a, to: b, h: 1 }); return R(1, S.C[b].n + 'に同盟を申し出ました。返事を待っています') } if (S.H && true) return R(0, 'だれも動かしていない国とは結べません'); if (rnd() < allyChance(S, a, b)) { makeAlly(S, a, b); return R(1, S.C[b].n + 'と同盟を結びました') } addRel(S, a, b, -4); return R(0, S.C[b].n + 'に断られました。関係を良くしてみましょう') }
function makeAlly(S, a, b) { S.ally[key(a, b)] = 1; addRel(S, a, b, 30); S.just = S.just.filter(j => !(j.a === a && j.b === b || j.a === b && j.b === a)); reindex(S); emit('ally', { a, b }) }
function breakAlly(S, a, b) { delete S.ally[key(a, b)]; addRel(S, a, b, -40); S.truce[key(a, b)] = S.day + 20; reindex(S); emit('unally', { a, b }); return R(1, S.C[b].n + 'との同盟を解消しました') }
function improve(S, a, b) { const C = S.C[a]; if (C.pp < 10) return R(0, '政治力が足りません(10必要)'); C.pp -= 10; addRel(S, a, b, 18); return R(1, S.C[b].n + 'との関係が良くなりました') }
function aid(S, a, b, m) { const C = S.C[a]; if (C.money < m) return R(0, 'お金が足りません'); C.money -= m; S.C[b].money += m; addRel(S, a, b, clamp(m / (taxOf(S, b) + 5) * 4, 3, 30)); return R(1, S.C[b].n + 'に支援を送りました') }
const TRMAX = 5;
function tradeChance(S, a, b) { if (atWar(S, a, b) || S.trade[key(a, b)] || tradesOf(S, a).length >= TRMAX || tradesOf(S, b).length >= TRMAX) return 0; return clamp(.4 + rel(S, a, b) / 70 + (allied(S, a, b) ? .4 : 0), 0, .97) }
function offerTrade(S, a, b) { const C = S.C[a]; if (C.pp < 10) return R(0, '政治力が足りません(10必要)'); if (tradesOf(S, a).length >= TRMAX) return R(0, '交易の相手は' + TRMAX + 'か国までです'); C.pp -= 10; if (S.H && S.H[b]) { (S.pend = S.pend || {})['t' + a + '>' + b] = S.day; emit('tradeask', { a, to: b, h: 1 }); return R(1, S.C[b].n + 'に交易を申し出ました。返事を待っています') } if (S.H && true) return R(0, 'だれも動かしていない国とは結べません'); if (rnd() < tradeChance(S, a, b)) { makeTrade(S, a, b); return R(1, S.C[b].n + 'と交易を始めました') } addRel(S, a, b, -2); return R(0, S.C[b].n + 'に断られました') }
function makeTrade(S, a, b) { S.trade[key(a, b)] = 1; addRel(S, a, b, 15); emit('trade', { a, b }) }
function endTrade(S, a, b) { delete S.trade[key(a, b)]; addRel(S, a, b, -10); return R(1, S.C[b].n + 'との交易をやめました') }
function doctrine(S, c, k) {
  const C = S.C[c]; if (C.doc.includes(k)) { C.doc = C.doc.filter(x => x !== k); S._m = {}; return R(1, DOC[k].n + 'をやめました') } if (C.doc.length >= 2) return R(0, '国策は2つまでです。先に1つやめてください'); if (C.pp < DOCPP) return R(0, '政治力が足りません(' + DOCPP + '必要)');
  C.pp -= DOCPP; C.doc.push(k); S._m = {}; return R(1, '国策「' + DOC[k].n + '」を始めました')
}
function formables(S, c) { return FORM.filter(f => (!f.by || f.by.includes(c)) && S.C[c].formed !== f.f).map(f => { const need = f.need ? f.need.map(n => ({ n, i: byName[n], ok: S.P[byName[n]].o === c })) : [{ n: '全都市の' + Math.round(f.share * 100) + '%を支配(' + count(S, c) + '/' + Math.ceil(N * f.share) + ')', ok: count(S, c) >= N * f.share }]; return { ...f, list: need, ok: need.every(x => x.ok) } }) }
function form(S, c, id) { const f = formables(S, c).find(f => f.f === id); if (!f || !f.ok) return R(0, '条件を満たしていません'); if (S.C[c].pp < 80) return R(0, '政治力が足りません(80必要)'); const C = S.C[c]; C.pp -= 80; const old = C.n; C.n = f.n; C.f = f.f; C.col = f.col; C.formed = f.f; C.fd = C.fd || []; const first = !C.fd.includes(f.f); if (first) { C.fd.push(f.f); C.money += 400; C.mp += 60000 } emit('form', { c, old }); return R(1, f.n + 'を樹立しました!') }

// 移動 ------------------------------------------------------------
const canEnter = (S, o, i) => { const q = S.P[i].o; return q === o || allied(S, o, q) || atWar(S, o, q) };
function findPath(S, o, a, b, safe, ship) {
  if (a === b) return []; const D = new Float64Array(N).fill(1e9), from = new Int16Array(N).fill(-1), done = new Uint8Array(N); D[a] = 0;
  for (; ;) {
    let u = -1, m = 1e9; for (let i = 0; i < N; i++)if (!done[i] && D[i] < m) { m = D[i]; u = i } if (u < 0) return null; if (u === b) break; done[u] = 1;
    for (const e of ship ? SB[u] : NB[u]) { if (!ship && !canEnter(S, o, e.j)) continue; const h = !ship && atWar(S, o, S.P[e.j].o); if (h && safe && e.j !== b) continue; const d = m + e.d * (ship ? 1 : e.sea ? 1.4 : 1 / CLIM[PV[e.j].cl].mv) + (h ? 5 : 0); if (d < D[e.j]) { D[e.j] = d; from[e.j] = u } }
  }
  const path = []; for (let x = b; x !== a; x = from[x]) path.unshift(x); return path
}
function move(S, u, to) {
  if (u.t === 'ship') { if (!SB[to].length) return R(0, '軍艦は港のある都市にしか行けません'); const p = findPath(S, u.o, u.p, to, 0, 1); if (!p) return R(0, 'その海へはつながっていません'); if (u.pr > 0 && u.path[0] !== p[0]) u.pr = 0; u.path = p; return R(1, '') }
  if (!canEnter(S, u.o, to)) return R(0, S.C[S.P[to].o].n + 'とは戦争していないので入れません'); const p = findPath(S, u.o, u.p, to); if (!p) return R(0, '道がつながっていません');
  if (u.pr > 0 && u.path[0] !== p[0]) u.pr = 0; u.path = p; return R(1, '')
}
const edge = (a, b, ship) => (ship ? SB : NB)[a].find(e => e.j === b);
function strikeInfo(S, c, k) { const l = tl(S, c, k === 'air' ? 'air' : 'mis'); return k === 'air' ? { cost: Math.round(12 * Math.max(.5, 1 - mods(S, c).heavy)), range: l >= 2 ? 19 : 14, cd: l >= 4 ? 4 : 8, pow: 1 + (l >= 1 ? .3 : 0) + (l >= 3 ? .4 : 0) } : { cost: 60, range: l >= 2 ? 36 : 26, cd: l >= 4 ? 7 : 14, pow: 2.2 * (l >= 3 ? 1.5 : 1) } }
function strike(S, c, k, a, b) {
  const s = strikeInfo(S, c, k), C = S.C[c]; if (!atWar(S, c, S.P[b].o)) return R(0, '戦争中の国の都市を選んでください'); if (k === 'mis' && !tl(S, c, 'mis')) return R(0, '「ミサイルⅠ」の研究が必要です');
  if (k === 'air' && !S.P[a].air) return R(0, '空軍基地が必要です'); if (dist(a, b) > s.range) return R(0, '遠すぎて届きません'); if (k === 'air' ? S.P[a].cd > 0 : C.mcd > 0) return R(0, '準備中です(残り' + Math.ceil(k === 'air' ? S.P[a].cd : C.mcd) + '日)');
  if (C.money < s.cost) return R(0, 'お金が足りません'); C.money -= s.cost; if (k === 'air') S.P[a].cd = s.cd; else C.mcd = s.cd; S.F.push({ id: S.id++, o: c, k, a, b, pr: 0, d: dist(a, b) / (k === 'air' ? 7 : 12) }); return R(1, (k === 'air' ? '爆撃機が' : 'ミサイルが') + PV[b].n + 'へ向かいました')
}
function hit(S, f) {
  const p = S.P[f.b], s = strikeInfo(S, f.o, f.k); if (!atWar(S, f.o, p.o)) return; const stop = p.aa ? (f.k === 'air' ? .55 : .3) : 0; if (rnd() < stop) { emit('shot', { f }); return }
  let loss = 0; for (const u of S.A) if (u.p === f.b && atWar(S, f.o, u.o)) { const l = Math.min(u.n * .8, (u.n * .07 + 900) * s.pow); u.n -= l; loss += l; } if (p.d && rnd() < .28 * s.pow) p.d--; if (f.k === 'mis' && p.t > 1 && rnd() < .25) p.t--; if (p.aa && rnd() < .15) p.aa = 0;
  if (f.o === S.me) S.st.hits++; emit('hit', { f, loss: Math.round(loss) })
}

// 占領と降伏 ------------------------------------------------------
function take(S, i, c) {
  const p = S.P[i], o = p.o; if (o === c) return; p.o = c; p.oc = S.day; p.k = 0; p.kb = null; p.aa = 0; p.d = Math.max(0, p.d - 1); p.h.push([Math.floor(S.day), c]); if (p.h.length > 40) p.h.splice(1, 1); S._m = {}; S.C[c].money += 6 + provTax(S, i) * 2; S.Q = S.Q.filter(q => q.p !== i);
  const w = S.war[key(c, o)]; if (w) w.c = S.day; S.C[c].max = Math.max(S.C[c].max, count(S, c)); if (c === S.me) S.st.took++; if (o === S.me) S.st.lost++; emit('take', { i, o, c });
  const left = core(S, o), C = S.C[o], lostCap = C.cap === i; if (lostCap) { C.hold = c; if (left.length) C.cap = left.sort((a, b) => provPop(b) - provPop(a))[0] }
  if (!left.length) return kill(S, o, c); if (!hum(S, o) && C.hold && S.P[core0(o)].o !== o && left.length <= Math.max(1, C.max * .3)) { const win = atWar(S, C.hold, o) && S.C[C.hold].alive ? C.hold : c; for (const j of left) { S.P[j].o = win; S.P[j].oc = S.day; S.P[j].k = 0; S.P[j].h.push([Math.floor(S.day), win]) } S.Q = S.Q.filter(q => q.o !== o); emit('cap', { o, c: win }); kill(S, o, win) }
}
const C0 = {}; PV.forEach((p, i) => { if (p.cap) C0[p.c] = i }); const core0 = c => C0[c];
function kill(S, o, c) {
  const C = S.C[o]; C.alive = 0; S.A = S.A.filter(a => a.o !== o); S.Q = S.Q.filter(q => q.o !== o); S.F = S.F.filter(f => f.o !== o); S.just = S.just.filter(j => j.a !== o && j.b !== o);
  for (const t of [S.war, S.ally, S.trade]) for (const k in t) if (k.split('|').includes(o)) delete t[k]; for (const k in S.cb) if (k.split('>').includes(o)) delete S.cb[k]; S.C[c].money += C.money * .5; S.C[c].max = Math.max(S.C[c].max, count(S, c)); reindex(S); S.C[c].dn += 45; if (c === S.me) S.st.kills++; emit('dead', { o, c });
  for (const u of S.A) { if (u.t === 'ship') continue; const q = S.P[u.p].o; if (q !== u.o && !allied(S, u.o, q) && !atWar(S, u.o, q)) sendHome(S, u) }
}

// 時間 ------------------------------------------------------------
function step(S, dt) {
  const d0 = Math.floor(S.day); S.day += dt; S.mon = month(S);
  const fleet = {}; for (const u of S.A) if (u.t === 'ship' && !u.pr) (fleet[u.p] = fleet[u.p] || []).push(u); // 港ごとの艦隊
  const hostile = (i, o) => { const f = fleet[i]; if (!f || f.some(x => allied(S, x.o, o))) return 0; return f.reduce((t, x) => atWar(S, x.o, o) ? t + x.n * atkOf(S, x.o, 'ship') : t, 0) };
  tick(S, dt);
  // 編成・研究・正当化
  for (const q of S.Q) q.l -= dt; const done = S.Q.filter(q => q.l <= 0); if (done.length) { S.Q = S.Q.filter(q => q.l > 0); for (const q of done) if (S.P[q.p].o === q.o) { const a = addArmy(S, q.o, q.t, q.n, q.p); emit('made', { a }) } }
  for (const c in S.C) { const C = S.C[c]; if (!C.alive) continue; if (C.mcd > 0) C.mcd -= dt; if (C.res.length) { for (const r of C.res) r.l -= dt; for (const r of C.res.filter(r => r.l <= 0)) { C.tech[r.k] = (C.tech[r.k] || 0) + 1; if (c === S.me) S.st.tech++; emit('tech', { c, k: r.k }) } C.res = C.res.filter(r => r.l > 0) } }
  for (const j of S.just.slice()) { j.l -= dt; if (j.l <= 0) { S.just = S.just.filter(x => x !== j); S.cb[j.a + '>' + j.b] = S.day + 70; emit('cb', { a: j.a, b: j.b }) } }
  for (const p of S.P) if (p.cd > 0) p.cd -= dt;
  for (const f of S.F) f.pr += dt / f.d; for (const f of S.F.filter(f => f.pr >= 1)) { S.F = S.F.filter(x => x !== f); hit(S, f) }
  // 移動
  const at = {};
  for (const u of S.A) {
    u.bt = 0; if (u.land > 0) u.land -= dt; const o = S.P[u.p].o, sh = u.t === 'ship', foe = !sh && atWar(S, u.o, o), sn = season(S, u.p), M = mods(S, u.o);
    if (foe && (sn === 1 || sn === 3)) u.n -= u.n * (PV[u.p].cl === 'c' && sn === 1 ? .005 : .003) * dt; // 雪と酷暑で攻め手が減る
    if (u.rest > 0) u.rest -= dt; if (u.path.length && !(u.rest > 0) && !(foe && u.pr === 0 && S.P[u.path[0]].o !== u.o)) {
      const nx = u.path[0]; if (!sh && !canEnter(S, u.o, nx)) { u.path = []; u.pr = 0 } else {
        const e = edge(u.p, nx, sh); if (!e) { u.path = []; u.pr = 0 } else {
          const nv = tl(S, u.o, 'nav'), sea = (1 + (nv >= 1 ? .25 : 0) + (nv >= 3 ? .35 : 0) + M.sea) * (storm(S, u.p) ? .45 : 1), en = atWar(S, u.o, S.P[nx].o), s2 = season(S, nx);
          u.pr += dt * UNIT[u.t].sp * (sh ? sea : e.sea ? .85 * sea : CLIM[PV[nx].cl].mv * (s2 ? SEAS[s2].mv : 1) * (S.P[nx].o === u.o ? 1.25 : en ? .75 * (1 + M.sp) : 1)) / e.d;
          if (e.sea && !sh) { const h = Math.max(hostile(u.p, u.o), hostile(nx, u.o)); if (h > 0) { const l = Math.min(u.n * .07, h * .16) * dt; u.n -= l; u.hit = S.day; if (hum(S, u.o) && !u.wn) { u.wn = 1; emit('sink', { u }) } } }
          if (u.pr >= 1) { u.from = u.p; u.p = nx; u.pr = 0; u.wn = 0; u.path.shift(); if (e.sea && !sh && atWar(S, u.o, S.P[nx].o)) u.land = 6 }
        }
      }
    } else if (!u.path.length) u.pr = 0;
    if (!sh) (at[u.p] = at[u.p] || []).push(u)
  }
  naval(S, dt, fleet, at);
  // 戦闘と占領
  for (const i in at) {
    const L = at[i], P = S.P[i], own = P.o; let battle = false; const os = [...new Set(L.map(u => u.o))];
    if (os.length > 1) for (let x = 0; x < os.length; x++)for (let y = x + 1; y < os.length; y++)if (atWar(S, os[x], os[y])) battle = true;
    if (battle) {
      const dm = new Map(); for (const a of L) {
        const foes = L.filter(b => atWar(S, a.o, b.o)); if (!foes.length) continue; a.bt = 1; const tot = foes.reduce((s, b) => s + b.n, 0); const def = allied(S, a.o, own);
        const nv = tl(S, a.o, 'nav'), cover = fleet[i] && fleet[i].some(x => allied(S, x.o, a.o)), lnd = a.land > 0 && !def ? (nv >= 4 || cover ? 1 : nv >= 2 ? .82 : .65) : 1; const pw = a.n * atkOf(S, a.o, a.t) * .075 * dt * (.75 + rnd() * .5) * lnd;
        for (const b of foes) { const bd = (allied(S, b.o, own) ? 1.12 + .16 * P.d + CLIM[PV[i].cl].df + mods(S, own).def + (WAT[i] ? .1 : 0) : 1) * (b.o === S.me && !S.H ? HELP[S.diff] : 1); dm.set(b, (dm.get(b) || 0) + pw * b.n / tot / bd) }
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
  if (Math.floor(S.day) > d0) daily(S, Math.floor(S.day) - d0)
}
// 海の戦い・港の封鎖・艦砲射撃
function naval(S, dt, fleet, at) {
  for (const i in fleet) {
    const L = fleet[i], own = S.P[i].o, dm = new Map(); for (const a of L) { const foes = L.filter(b => atWar(S, a.o, b.o)); if (!foes.length) continue; a.bt = 1; const tot = foes.reduce((t, b) => t + b.n, 0), pw = a.n * atkOf(S, a.o, 'ship') * .07 * dt * (.7 + rnd() * .6); for (const b of foes) dm.set(b, (dm.get(b) || 0) + pw * b.n / tot / ((allied(S, b.o, own) ? 1.15 + .06 * S.P[i].d : 1) * (b.o === S.me ? HELP[S.diff] : 1))); if (a.o === S.me) S.st.sea++ }
    for (const [b, v] of dm) b.n -= v; const at0 = L.filter(a => atWar(S, a.o, own)); if (!at0.length || L.some(a => allied(S, a.o, own) && at0.some(b => atWar(S, a.o, b.o)))) continue;
    if (!(S.P[i].bl > S.day) && hum(S, own)) emit('block', { i, c: at0[0].o }); S.P[i].bl = S.day + 1.5; const pow = at0.reduce((t, a) => t + a.n * atkOf(S, a.o, 'ship'), 0);
    const tg = (at[i] || []).filter(u => at0.some(a => atWar(S, a.o, u.o))); if (tg.length) { const u = tg[rnd() * tg.length | 0]; u.n -= Math.min(u.n * .05, pow * .022) * dt; u.sb = S.day; for (const a of at0) a.bt = 1 } if (S.P[i].d) for (const a of at0) a.n -= 45 * S.P[i].d / at0.length * dt
  }
}
// 台風: 夏から秋に海で生まれ、北西へ進んでから北東へ曲がる
const storm = (S, i) => { for (const t of S.ty) if (Math.hypot(t.x - PV[i].p[0], t.y - PV[i].p[1]) < 5.5) return true; return false };
function tick(S, dt) {
  for (const t of S.ty) { t.a += dt; const k = clamp(t.a / 14, 0, 1.6), an = Math.PI * (1.12 + k * .52); t.x += Math.cos(an) * 1.5 * dt; t.y += Math.sin(an) * 1.5 * dt }
  if (S.ty.length) { S.ty = S.ty.filter(t => t.a < t.l); for (const u of S.A) if (u.t === 'ship' && storm(S, u.p)) u.n -= u.n * .02 * dt }
}
// できごと。選ぶと効果がある ------------------------------------------
const fx = (S, c, k, v, d, n) => { S.fx.push({ c, k, v, u: S.day + d, n }); S._m = {} };
const EVENTS = [
  { id: 'caravan', t: '隊商がやって来た', h: 'ラクダに絹と香辛料を積んだ隊商が、町で市を開きたいと言っています。', ok: () => 1, c: [['市を開かせる', '収入 +8%（60日）', (S, m) => fx(S, m, 'tax', .08, 60, '隊商の市')], ['高い税を取る', 'すぐにお金', (S, m) => { S.C[m].money += 6 * taxOf(S, m) }]] },
  { id: 'harvest', t: '米の大豊作', h: '田んぼが金色です。倉に入りきらないほどの米がとれました。', ok: (S, m) => mods(S, m).res.r > 0, c: [['兵の食料にする', '人員がすぐ増える', (S, m) => { S.C[m].mp += manOf(S, m) * 18 }], ['となりの国に分ける', '近くの国と仲良くなる', (S, m) => { for (const c of neigh(S, m)) if (!atWar(S, m, c)) addRel(S, m, c, 22) }], ['売る', 'すぐにお金', (S, m) => { S.C[m].money += 7 * taxOf(S, m) }]] },
  { id: 'scholar', t: '学者の招き', h: '名高い学者が、この国で研究を続けたいと手紙を送ってきました。', ok: () => 1, c: [['大学を建てる', 'お金を使い、研究費 -20%（90日）', (S, m) => { S.C[m].money -= 4 * taxOf(S, m); fx(S, m, 'sci', .2, 90, '新しい大学') }], ['軍の研究をたのむ', '攻撃 +6%（60日）', (S, m) => fx(S, m, 'atk', .06, 60, '軍の研究所')], ['ことわる', '政治力 +15', (S, m) => { S.C[m].pp += 15 }]] },
  { id: 'typhoon', t: '大きな台風のあと', h: '沿岸の町が大きな被害を受けました。どう助けますか。', ok: (S, m) => S.mon >= 7 && S.mon <= 11 && core(S, m).some(i => PV[i].port && PV[i].lo > 95), c: [['全力で助ける', 'お金を使い、政治力 +40', (S, m) => { S.C[m].money -= 5 * taxOf(S, m); S.C[m].pp += 40 }], ['軍を送る', '人員が減り、政治力 +25', (S, m) => { S.C[m].mp *= .85; S.C[m].pp += 25 }], ['様子を見る', '税収 -8%（40日）', (S, m) => fx(S, m, 'tax', -.08, 40, '台風の被害')]] },
  { id: 'oil', t: '油田が見つかった', h: '砂の下から黒い油がふき出しました。', ok: (S, m) => core(S, m).some(i => PV[i].cl === 'd'), c: [['国が掘る', '収入 +10%（120日）', (S, m) => fx(S, m, 'tax', .1, 120, '新しい油田')], ['軍に回す', '戦車と軍艦の費用 -20%（90日）', (S, m) => fx(S, m, 'heavy', .2, 90, '軍の燃料')]] },
  { id: 'fest', t: '春の祭り', h: '灯籠と太鼓で町がにぎわっています。', ok: S => S.mon >= 1 && S.mon <= 4, c: [['盛大に祝う', 'お金を使い、政治力 +30', (S, m) => { S.C[m].money -= 3 * taxOf(S, m); S.C[m].pp += 30 }], ['外国の使者を招く', '関係の悪い国とも少し仲直り', (S, m) => { for (const c in S.C) if (c !== m && S.C[c].alive) addRel(S, m, c, 10) }]] },
  { id: 'pirate', t: '海賊が出た', h: '商船が海賊におそわれています。', ok: (S, m) => core(S, m).some(i => SB[i].length), c: [['海軍を強くする', '軍艦の攻撃 +15%（90日）、お金を使う', (S, m) => { S.C[m].money -= 3 * taxOf(S, m); fx(S, m, 'navy', .15, 90, '海賊退治') }], ['海賊をやとう', '軍艦が3隻もらえる、関係が悪くなる', (S, m) => { const p = core(S, m).filter(i => SB[i].length); addArmy(S, m, 'ship', 3000, pick(p)); for (const c of neigh(S, m)) addRel(S, m, c, -10) }], ['ほうっておく', '交易の収入 -30%（60日）', (S, m) => fx(S, m, 'trade', -.3, 60, '海賊')]] },
  { id: 'horse', t: '草原の騎兵', h: '草原の人々が、いっしょに戦いたいと言っています。', ok: (S, m) => core(S, m).some(i => 'sdc'.includes(PV[i].cl)), c: [['仲間にする', '歩兵 2万人が加わる', (S, m) => addArmy(S, m, 'inf', 20000, S.C[m].cap)], ['道案内をたのむ', '敵地での移動 +25%（90日）', (S, m) => fx(S, m, 'sp', .25, 90, '草原の道案内')]] },
  { id: 'rail', t: '鉄道の計画', h: '大陸を横切る鉄道を作る計画が持ちこまれました。', ok: (S, m) => count(S, m) >= 10, c: [['作る', 'お金を多く使い、税収 +12%（180日）', (S, m) => { S.C[m].money -= 9 * taxOf(S, m); fx(S, m, 'tax', .12, 180, '大陸鉄道') }], ['見送る', '政治力 +10', (S, m) => { S.C[m].pp += 10 }]] },
  { id: 'spy', t: '宮中のスパイ', h: 'となりの国のスパイがつかまりました。', ok: (S, m) => neigh(S, m).some(c => !allied(S, m, c)), c: [['にせの情報を持たせる', '自国の守り +12%（60日）', (S, m) => fx(S, m, 'def', .12, 60, 'にせの情報')], ['送り返す', '近くの国と少し仲良くなる', (S, m) => { for (const c of neigh(S, m)) addRel(S, m, c, 12) }], ['公開する', '政治力 +25、関係が悪くなる', (S, m) => { S.C[m].pp += 25; for (const c of neigh(S, m)) addRel(S, m, c, -12) }]] },
  { id: 'monk', t: '山の賢者', h: '山寺の賢者が、国のゆくえについて語りました。「急ぐ者は道をうしなう」', ok: (S, m) => core(S, m).some(i => PV[i].cl === 'm'), c: [['教えを守る', '政治力 +20%（120日）', (S, m) => fx(S, m, 'pp', .2, 120, '賢者の教え')], ['今こそ動く', '占領の速さ +20%（60日）', (S, m) => fx(S, m, 'cap', .2, 60, '進軍の合図')]] },
  { id: 'film', t: '映画が大ヒット', h: '自国の映画が、アジア中で上映されています。', ok: () => 1, c: [['もっと作る', 'お金を使い、すべての国と仲良くなる', (S, m) => { S.C[m].money -= 3 * taxOf(S, m); for (const c in S.C) if (c !== m && S.C[c].alive) addRel(S, m, c, 16) }], ['観光をのばす', '収入 +7%（90日）', (S, m) => fx(S, m, 'tax', .07, 90, '観光ブーム')]] },
  { id: 'reform', t: '若い役人の提案', h: '古い税のしくみを変えたいという提案が出ました。', ok: S => S.day > 60, c: [['思い切って変える', '40日は税収 -10%、そのあと技術が1つ進む', (S, m) => { fx(S, m, 'tax', -.1, 40, '税の改革'); if (tl(S, m, 'eco') < 4) S.C[m].tech.eco = tl(S, m, 'eco') + 1 }], ['少しずつ変える', '税収 +4%（90日）', (S, m) => fx(S, m, 'tax', .04, 90, '小さな改革')]] },
  { id: 'chip', t: '工場をさそう', h: '世界的な会社が、新しい工場を建てる場所を探しています。', ok: (S, m) => mods(S, m).res.k > 0, c: [['土地を用意する', 'お金を使い、税収 +10%（150日）', (S, m) => { S.C[m].money -= 5 * taxOf(S, m); fx(S, m, 'tax', .1, 150, '新しい工場') }], ['共同で研究する', '研究費 -25%（80日）', (S, m) => fx(S, m, 'sci', .25, 80, '共同研究')]] },
  { id: 'vol', t: '志願兵が集まる', h: '国を守りたいという若者が、広場に集まっています。', ok: (S, m) => enemiesOf(S, m).length > 0, c: [['受け入れる', '人員が大きく増える', (S, m) => { S.C[m].mp += manOf(S, m) * 25 }], ['工場で働いてもらう', '部隊の費用 -20%（60日）', (S, m) => fx(S, m, 'cost', .2, 60, '志願の工員')]] },
  { id: 'treasure', t: '沈んだ宝船', h: '漁師の網に、古い金貨がかかりました。', ok: (S, m) => core(S, m).some(i => PV[i].port), c: [['引き上げる', 'お金がたくさん手に入る', (S, m) => { S.C[m].money += 9 * taxOf(S, m) }], ['博物館を建てる', '政治力 +15%（150日）', (S, m) => fx(S, m, 'pp', .15, 150, '海の博物館')]] }
];
function choose(S, id, k) { const e = EVENTS.find(e => e.id === id), m = S.me; e.c[k][2](S, m); if (S.C[m].money < 0) S.C[m].money = 0; S._m = {}; return R(1, e.t + '：' + e.c[k][0]) }
function daily(S, n) {
  S._m = {}; S.fx = S.fx.filter(x => x.u > S.day); if (Math.floor(S.day) % 8 === 0) snap(S);
  if (S.mon >= 7 && S.mon <= 10 && S.ty.length < 2 && rnd() < .035) { const t = { x: 52 + rnd() * 14, y: 18 + rnd() * 10, a: 0, l: 22 + rnd() * 8, id: S.id++ }; S.ty.push(t); emit('typhoon', { t }) }
  if (!S.H && S.C[S.me].alive && (S.ev -= n) <= 0) { S.ev = 26 + rnd() * 20; const L = EVENTS.filter(e => !S.evd.includes(e.id) && e.ok(S, S.me)); if (L.length) { const e = pick(L); S.evd.push(e.id); if (S.evd.length > 9) S.evd.shift(); emit('event', { e }) } }
  const tax = {}, man = {}, cnt = {}; S.P.forEach((p, i) => { tax[p.o] = (tax[p.o] || 0) + provTax(S, i); man[p.o] = (man[p.o] || 0) + provMan(S, i); cnt[p.o] = (cnt[p.o] || 0) + 1 }); const up = {}; for (const a of S.A) up[a.o] = (up[a.o] || 0) + a.n / 1000 * UNIT[a.t].up;
  for (const c in S.C) {
    const C = S.C[c]; if (!C.alive) continue; C.inc = ((tax[c] || 0) + mods(S, c).inc) * taxMul(S, c) + tradeInc(S, c); C.up = up[c] || 0; C.money += (C.inc - C.up) * n; C.mp = Math.min(C.mp + (man[c] || 0) * manMul(S, c) * n, (man[c] || 0) * 420 + 20000); C.pp = Math.min(999, C.pp + (.8 + Math.min(1.2, (cnt[c] || 0) * .02)) * (1 + POL[tl(S, c, 'pol')] + mods(S, c).pp) * n);
    if (C.money < 0) { for (const u of S.A) if (u.o === c) u.n *= .985; if (hum(S, c) && Math.floor(S.day) % 5 === 0) emit('broke', { c }); C.money = Math.max(C.money, -200) }
  }
  for (const k in S.rel) S.rel[k] *= .997; for (const k in S.cb) if (S.cb[k] < S.day) delete S.cb[k];
  for (const c in S.C) { const C = S.C[c]; if (!C.alive) continue; if (S.H && !S.H[c]) { } else if (c !== S.me && !S.H) { C.nx -= n; if (C.nx <= 0) { C.nx = 2 + rnd() * 2; think(S, c) } C.dn -= n; if (C.dn <= 0) { C.dn = 10 + rnd() * 14; diplo(S, c) } } else { const au = S.A.filter(u => u.o === c && u.auto); if (au.length) { command(S, c, au.filter(u => u.t !== 'ship')); fleetAI(S, c, au.filter(u => u.t === 'ship')) } } }
  if (S.H) { for (const c in S.H) if (!S.won && S.C[c].alive && (count(S, c) >= WINP || wondersOf(S, c).length >= WINW)) { S.won = c; emit('win', { c, w: count(S, c) < WINP }) } }
  else if (!S.won && S.C[S.me].alive && (count(S, S.me) >= WINP || wondersOf(S, S.me).length >= WINW)) { S.won = 1; emit('win', { w: count(S, S.me) < WINP }) }
  while (!S.H && S.mis < MISSION.length && S.C[S.me].alive && MISSION[S.mis].ok(S, S.me)) { const m = MISSION[S.mis++]; S.C[S.me].money += m.r; emit('mission', { m }) }
}

// AI --------------------------------------------------------------
// 同じ都市に集まった待機部隊を、部隊のいない自国の都市へ分ける(国境を優先)
function spread(S, c, list, war) {
  const n = {}; for (const u of S.A) if (u.o === c && u.t !== 'ship') { const q = u.path.length ? u.path[u.path.length - 1] : u.p; n[q] = (n[q] || 0) + 1 }
  for (const u of list) {
    if (u.path.length || u.bt || S.P[u.p].o !== c || n[u.p] < 2) continue; let best = -1, bs = -1e9;
    for (const e of NB[u.p]) { if (S.P[e.j].o !== c || e.sea || e.j === u.from || (n[e.j] || 0) + 1 >= n[u.p]) continue; const edge = NB[e.j].some(x => war ? atWar(S, c, S.P[x.j].o) : S.P[x.j].o !== c); const s = -(n[e.j] || 0) * 3 + (edge ? 2 : 0) + rnd() * 2; if (s > bs) { bs = s; best = e.j } }
    if (best >= 0) { n[u.p]--; n[best] = (n[best] || 0) + 1; u.path = [best]; u.pr = 0 }
  }
}
// 艦隊のAI: 勝てる敵の港へ向かい、負けそうなら味方の港へ戻る
function fleetAI(S, c, list) {
  const en = enemiesOf(S, c); if (!list.length) return; const at = {}, mine = {}; for (const u of S.A) if (u.t === 'ship') { const q = u.path.length ? u.path[u.path.length - 1] : u.p, v = u.n * atkOf(S, u.o, 'ship'); if (atWar(S, c, u.o)) at[u.p] = (at[u.p] || 0) + v; else if (u.o === c) mine[q] = (mine[q] || 0) + v }
  for (const u of list) {
    if (u.pr > 0 || u.path.length && rnd() < .85) continue; const v = u.n * atkOf(S, c, 'ship'); if (en.length && !(at[u.p] > v * 1.3)) { if (atWar(S, c, S.P[u.p].o) && rnd() < .8) continue; let b = -1, bs = -1e9; S.P.forEach((p, i) => { if (!SB[i].length) return; const own = p.o === c && at[i], foe = atWar(S, c, p.o); if (!own && !foe || (at[i] || 0) * 1.15 > v) return; const s = (own ? 22 : 8) + (S.C[p.o].cap === i ? 6 : 0) + (S.A.some(a => a.o === c && a.t !== 'ship' && a.p === i) ? 10 : 0) - dist(u.p, i) * .7 - (mine[i] ? 7 : 0) + rnd() * 5; if (s > bs) { bs = s; b = i } }); if (b >= 0 && b !== u.p) move(S, u, b) }
    else if (S.P[u.p].o !== c) { let b = -1, bd = 1e9; S.P.forEach((p, i) => { if (p.o === c && SB[i].length && !at[i]) { const d = dist(u.p, i); if (d < bd) { bd = d; b = i } } }); if (b >= 0) move(S, u, b) }
  }
}
function command(S, c, list) {
  const en = enemiesOf(S, c); if (!en.length) return;
  const foeAt = {}, myAt = {}; for (const u of S.A) { if (u.t === 'ship') continue; const v = u.n * atkOf(S, u.o, u.t); if (atWar(S, c, u.o)) foeAt[u.p] = (foeAt[u.p] || 0) + v; else if (allied(S, c, u.o)) myAt[u.path[0] ?? u.p] = (myAt[u.path[0] ?? u.p] || 0) + v }
  // 前線までの距離
  const D = new Float64Array(N).fill(1e9); let fr = []; S.P.forEach((p, i) => { if (atWar(S, c, p.o)) { D[i] = 0; fr.push(i) } }); while (fr.length) { const g = []; for (const i of fr) for (const e of NB[i]) if (D[e.j] > D[i] + e.d + (e.sea ? 4 : 0) && canEnter(S, c, e.j)) { D[e.j] = D[i] + e.d + (e.sea ? 4 : 0); g.push(e.j) } fr = g }
  for (const u of list) {
    if (u.pr > 0 || u.path.length && rnd() < .75) continue; const here = S.P[u.p]; /* 歩き出した部隊には、次の都市に着くまで新しい命令を出さない（出すと元の都市へ引き戻されて、はね返ったように見える） */ if (atWar(S, c, here.o)) { if (foeAt[u.p] > (myAt[u.p] || 0) * 2.2) { const b = NB[u.p].find(e => allied(S, c, S.P[e.j].o) && !foeAt[e.j]); if (b) u.path = [b.j] } continue }
    const mine = S.A.filter(a => a.p === u.p && a.o === c && a.t !== 'ship' && !a.path.length).reduce((s, a) => s + a.n * atkOf(S, c, a.t), 0); let best = null, bs = -1e9;
    for (const e of NB[u.p]) { const q = S.P[e.j]; if (atWar(S, c, q.o)) { const f = (foeAt[e.j] || 0) * (1.1 + .16 * q.d); const sup = mine + (myAt[e.j] || 0); if (sup < f * 1.15 + 1500 || u.n < 1800 * (q.d + 1)) continue; const s = 30 + (S.C[q.o].cap === e.j ? 12 : 0) - f / 4000 - e.d - (e.sea ? 9 : 0) + (PV[e.j].c === c ? 10 : 0) + rnd() * 6; if (s > bs) { bs = s; best = e.j } } else if (allied(S, c, q.o) && foeAt[e.j] && !e.sea && !foeAt[u.p] && e.j !== u.from) { const s = 18 + rnd() * 5; if (s > bs) { bs = s; best = e.j } } }
    if (best != null) { u.path = [best]; u.pr = 0; continue }
    if (D[u.p] < 1e8) { let b = -1, d = D[u.p] - .1; for (const e of NB[u.p]) if (D[e.j] > 0 && D[e.j] < d && canEnter(S, c, e.j)) { d = D[e.j]; b = e.j } if (b >= 0 && (!NB[u.p].some(e => atWar(S, c, S.P[e.j].o)) || rnd() < .15)) { u.path = [b]; u.pr = 0 } }
  }
}
function think(S, c) {
  const C = S.C[c], war = enemiesOf(S, c).length > 0, inc = C.inc || taxOf(S, c); let up = upOf(S, c); const prov = core(S, c); if (!prov.length) return;
  const threat = S.just.some(j => j.b === c); const cap = inc * (war ? .8 : threat ? .65 : .34);
  // 部隊の合流
  const idle = S.A.filter(a => a.o === c && !a.path.length && !a.bt); for (let i = 0; i < idle.length; i++)for (let j = i + 1; j < idle.length; j++) { const a = idle[i], b = idle[j]; if (a.p === b.p && a.t === b.t && a.n > 0 && b.n > 0 && a.n + b.n < (a.t === 'ship' ? 14000 : war ? 90000 : 60000)) { a.n += b.n; a.mx = a.n; b.n = -1 } } S.A = S.A.filter(a => a.n !== -1);
  if (up < cap && C.mp > 2000 && C.money > 10) {
    const hp = prov.filter(i => SB[i].length), sn = S.A.reduce((s, a) => a.o === c && a.t === 'ship' ? s + a.n : s, 0), t = hp.length && inc > 12 && sn < inc * 260 && rnd() < .3 ? 'ship' : tl(S, c, 'tank') && C.money > 150 && rnd() < .45 ? 'tank' : 'inf', U = UNIT[t]; let n = Math.min(C.mp * (war ? .8 : .5), C.money * (war ? .7 : .4) / costOf(S, c, t) * 1000, (cap - up) / U.up * 1000, t === 'ship' ? 8000 : t === 'tank' ? 30000 : 60000); n = Math.floor(n / 500) * 500;
    if (n >= 1500) { let ps = (t === 'ship' ? hp : prov).filter(i => !S.Q.some(q => q.p === i) && !S.P[i].k); if (war) { const f = ps.filter(i => NB[i].some(e => atWar(S, c, S.P[e.j].o))); if (f.length) ps = f } else { const f = ps.filter(i => NB[i].some(e => S.P[e.j].o !== c)); if (f.length && rnd() < .7) ps = f } const emp = ps.filter(i => !S.A.some(a => a.p === i)); if (emp.length) ps = emp; if (ps.length) train(S, c, pick(ps), t, n) }
  }
  if (C.res.length < 2 && rnd() < .5) { const ks = ['eco', 'eco', 'inf', 'inf', 'man', 'tank', 'pol', 'air', 'nav', 'mis'].filter(k => tl(S, c, k) < 4 && !C.res.some(r => r.k === k) && techCost(S, c, k) < C.money * (war ? .3 : .6)); if (ks.length) research(S, c, pick(ks)) }
  if (!war || C.money > inc * 25) for (let z = 0; z < 2; z++) { const i = pick(prov), k = rnd(); if (k < .6 && S.P[i].t < 6 && tierCost(S, i) < C.money * .3) build(S, c, i, 't'); else if (k < .85 && S.P[i].d < 4 && defCost(S, i) < C.money * .15) build(S, c, i, 'd'); else if (C.money > 600) build(S, c, i, rnd() < .5 ? 'aa' : 'air') }
  if (rnd() < .5) fleetAI(S, c, S.A.filter(a => a.o === c && a.t === 'ship')); const mineA = S.A.filter(a => a.o === c && a.t !== 'ship'); if (!war) spread(S, c, mineA, false);
  if (war) {
    command(S, c, mineA); if (rnd() < .6) spread(S, c, mineA.filter(u => { const k = S.A.filter(a => a.o === c && a.p === u.p && !a.path.length).length; return k > 2 }), true);
    if (rnd() < .5) { const bs = prov.filter(i => S.P[i].air && S.P[i].cd <= 0); if (bs.length && C.money > 60) { const a = pick(bs), r = strikeInfo(S, c, 'air').range; const t = S.A.filter(u => atWar(S, c, u.o) && atWar(S, c, S.P[u.p].o) && dist(a, u.p) < r); if (t.length) strike(S, c, 'air', a, pick(t).p) } }
    if (tl(S, c, 'mis') && C.mcd <= 0 && C.money > 260) { const t = S.A.filter(u => atWar(S, c, u.o) && atWar(S, c, S.P[u.p].o) && dist(C.cap, u.p) < 30); if (t.length) strike(S, c, 'mis', C.cap, pick(t).p) }
    for (const e of enemiesOf(S, c).slice()) { const w = S.war[key(c, e)]; if (!w) continue; const quiet = S.day - Math.max(w.c, w.d); if (quiet > 70 && rnd() < .12) { if (e === S.me) emit('offer', { a: c }); else peace(S, c, e) } }
  }
}
function diplo(S, c) {
  if (!S.C[c].formed && S.C[c].pp >= 80 && rnd() < .4) { const f = formables(S, c).filter(f => f.ok); if (f.length) form(S, c, pick(f).f) }
  const C = S.C[c], war = enemiesOf(S, c).length; const nb = neigh(S, c);
  if (C.pp > 90 && rnd() < .25 && C.doc.length < 2) doctrine(S, c, pick(Object.keys(DOC).filter(k => !C.doc.includes(k))));
  if (rnd() < .3 && tradesOf(S, c).length < 3) { const b = pick(nb.concat(Object.keys(S.C).filter(x => S.C[x].alive && x !== c && rnd() < .15))); if (b && !atWar(S, c, b) && !S.trade[key(c, b)] && rel(S, c, b) > -15) { if (b === S.me) { if (S.day > 6 && tradesOf(S, b).length < TRMAX) emit('tradeask', { a: c }) } else if (tradesOf(S, b).length < 4) makeTrade(S, c, b) } }
  for (const k in S.cb) { const [a, b] = k.split('>'); if (a === c && S.C[b].alive && !allied(S, c, b)) { if (sidePower(S, c) > sidePower(S, b) * 1.1) { declare(S, c, b); return } } }
  const grace = [190, 100, 35][S.diff], busy = enemiesOf(S, S.me).length + S.just.filter(j => j.b === S.me).length >= [1, 2, 9][S.diff];
  if (!war && S.day > 18 && C.pp >= JCOST && rnd() < .08 + C.ag * .38) {
    const me = power(S, c); const t = nb.filter(b => !allied(S, c, b) && (S.truce[key(c, b)] || 0) < S.day && rel(S, c, b) < 35 && (b !== S.me || S.day > grace && !busy && rnd() < [.12, .35, .9][S.diff])).map(b => ({ b, r: me / sidePower(S, b) })).filter(o => o.r > 1.45 - C.ag * .25).sort((a, b) => b.r - a.r);
    if (t.length) { justify(S, c, t[Math.min(t.length - 1, rnd() * 2 | 0)].b); C.dn = 11; return }
  }
  if (rnd() < .35 && alliesOf(S, c).length < 3) { const t = nb.concat(nb.flatMap(x => neigh(S, x))).filter(b => b !== c && !allied(S, c, b) && !atWar(S, c, b) && alliesOf(S, b).length < 3 && rel(S, c, b) > -10); if (t.length) { const b = pick(t); if (b === S.me) { if (S.day > 10 && rel(S, c, b) > -5) emit('propose', { a: c }) } else { addRel(S, c, b, 12); if (rnd() < .35 + rel(S, c, b) / 100) makeAlly(S, c, b) } } }
}

// 人どうしの申し出への返事・部隊の操作（オンラインではホストのところで行う） ----------------
function answer(S, me, from, k, yes) {
  const id = k + from + '>' + me; if (!S.pend || S.pend[id] == null) return R(0, 'その申し出はもうありません'); delete S.pend[id];
  if (!yes) { addRel(S, me, from, -8); emit('refuse', { a: me, to: from, k }); return R(1, '断りました') }
  if (k === 'p') { if (!atWar(S, me, from)) return R(0, 'もう戦争していません'); peace(S, me, from); return R(1, S.C[from].n + 'と講和しました') }
  if (!S.C[from].alive || atWar(S, me, from)) return R(0, k === 't' ? '交易はできません' : '同盟は結べません'); if (k === 't') { if (tradesOf(S, me).length >= TRMAX || tradesOf(S, from).length >= TRMAX) return R(0, '交易の相手がいっぱいです'); makeTrade(S, me, from); return R(1, S.C[from].n + 'と交易を始めました') } makeAlly(S, me, from); return R(1, S.C[from].n + 'と同盟を結びました')
}
const mine = (S, c, ids) => S.A.filter(u => u.o === c && ids.includes(u.id));
function setAuto(S, c, ids, on) { for (const u of mine(S, c, ids)) u.auto = on ? 1 : 0; return R(1, '') }
function split(S, c, id) { const u = mine(S, c, [id])[0]; if (!u || u.n < 1000) return R(0, '分けられません'); const n = Math.floor(u.n / 2); u.n -= n; u.mx = u.n; const b = { ...u, id: S.id++, n, mx: n, path: [] }; delete b.x; delete b.z; delete b.sp; S.A.push(b); return R(1, '') }
function merge(S, c, ids) { const L = mine(S, c, ids); if (L.length < 2) return R(0, ''); const u = L[0]; u.n = L.reduce((s, a) => s + a.n, 0); u.mx = u.n; const d = new Set(L.slice(1).map(a => a.id)); S.A = S.A.filter(a => !d.has(a.id)); return R(1, '') }
function halt(S, c, ids) { for (const u of mine(S, c, ids)) { if (u.pr > 0) u.path = u.path.slice(0, 1); else u.path = [] } return R(1, '') }
function disband(S, c, ids) { const d = new Set(mine(S, c, ids).map(u => u.id)); S.A.forEach(u => { if (d.has(u.id)) S.C[c].mp += Math.round(u.n * .9) }); S.A = S.A.filter(u => !d.has(u.id)); return R(1, '') }
for (const f of FORM) for (const n of f.need || []) if (byName[n] == null) throw new Error('都市名まちがい: ' + n);
root.SIM = { answer, setAuto, split, merge, halt, disband, hum, FORM, PV, N, NB, SB, CLIM, RES, WON, WAT, DOC, DOCPP, EFFN, SEAS, EVENTS, WINP, WINW, TRMAX, mods, season, storm, choose, tradesOf, wondersOf, tradeInc, tradeChance, offerTrade, makeTrade, endTrade, doctrine, costOf, UNIT, TECH, TDAYS, ROM, MISSION, JCOST, AACOST, AIRCOST, newGame, step, reindex, count, atWar, allied, enemiesOf, alliesOf, rel, tl, taxOf, manOf, upOf, ppOf, atkOf, power, sidePower, provPop, capDays, provTax, provMan, unlocked, train, build, tierCost, defCost, techCost, research, justify, declare, joinWar, peace, peaceChance, offerPeace, allyChance, offerAlly, makeAlly, breakAlly, improve, aid, formables, form, findPath, move, edge, strike, strikeInfo, canEnter, core, neigh, dist, key, clamp, on: f => { emit = f } };
})(typeof window !== 'undefined' ? window : globalThis);
