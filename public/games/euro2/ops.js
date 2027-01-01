/* 本格版の仕組み：資源・基地・工場・航空隊・艦隊・ミサイル・偵察・補給・国の方針。画面には触らない（Node でもテストできる）
   距離と座標は地図のもとの単位。お金は M（百万）。状態はすべて S の中に入れる（セーブとオンラインのため） */
(function (root) {
'use strict';
const MAP = root.MAP, PV = MAP.provs, N = PV.length, GEO = root.GEO, rnd = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[rnd() * a.length | 0];
const M = () => root.SIM, R = (ok, m, x) => Object.assign({ ok, m }, x), D = (i, x, z) => Math.hypot(PV[i].p[0] - x, PV[i].p[1] - z), emit = (t, d) => M()._emit(t, d), tl = (S, c, k) => S.C[c].tech[k] || 0;
/* 基地の種類 */
const BASE = {
  army: { n: '陸軍基地', c: 70, s: 30, d: 12, t: '補給の出発点。近くの部隊が強いまま戦える。部隊の編成が早くなる' },
  air: { n: '空軍基地', c: 110, s: 45, d: 16, t: '航空隊を2つまで置ける。空爆・制空・偵察・空挺の出発点' },
  navy: { n: '海軍基地', c: 150, s: 70, d: 20, t: '艦隊を作る・直す・補給する。海ぞいの都市だけ', port: 1 },
  silo: { n: 'ミサイル基地', c: 220, s: 90, d: 24, t: 'ここからミサイルを撃つ。こわされると撃てない', need: ['mis', 1] },
  sam: { n: '防空ミサイル', c: 80, s: 30, d: 10, t: '近くの都市をねらう敵のミサイルと航空機を撃ち落とす' },
  radar: { n: 'レーダー', c: 60, s: 20, d: 9, t: 'まわりの敵の部隊と基地が見える。迎撃も当たりやすくなる' }
};
const FAC = { mil: { n: '軍需工場', c: 120, s: 40, d: 18, t: '兵器の生産が早くなる。弾薬も作る' }, oil: { n: '製油所', c: 90, s: 30, d: 14, t: '石油をふやす' }, steel: { n: '製鉄所', c: 90, s: 0, d: 14, t: '鋼材をふやす' } };
/* 作る物：お金・鋼材・石油・手間（工場 1 つで何日） */
const ITEM = {
  fig: { n: '戦闘機隊', u: '12機', c: 170, s: 55, w: 14, t: '制空・迎撃が得意。敵の航空機を落とす', g: 'air' },
  atk: { n: '攻撃機隊', u: '12機', c: 200, s: 65, w: 16, t: '基地・工場・部隊への空爆が得意', g: 'air', need: ['air', 1] },
  stl: { n: 'ステルス機隊', u: '12機', c: 430, s: 120, w: 30, t: '防空をすり抜けて空爆できる。空中戦も強い', g: 'air', need: ['air', 3] },
  cru: { n: '巡航ミサイル', u: '4発', c: 60, s: 18, w: 5, t: '低く飛ぶ。射程は短め、艦隊からも撃てる', g: 'mis', need: ['mis', 1] },
  bal: { n: '弾道ミサイル', u: '2発', c: 130, s: 36, w: 9, t: '高く上がって落ちる。基地を一撃で止める威力', g: 'mis', need: ['mis', 2] },
  irb: { n: '中距離弾道ミサイル', u: '1発', c: 240, s: 60, w: 14, t: '遠くまで届き、撃ち落とされにくい', g: 'mis', need: ['mis', 3] },
  ff: { n: '駆逐艦', u: '1隻', c: 190, s: 90, w: 22, t: '艦隊の守り。迎撃・対潜。巡航ミサイルも撃てる', g: 'sea', need: ['nav', 1] },
  ss: { n: '潜水艦', u: '1隻', c: 260, s: 110, w: 28, t: '敵の艦隊から見つかりにくく、大きな損害を与える', g: 'sea', need: ['nav', 2] },
  cv: { n: '空母', u: '1隻', c: 850, s: 380, w: 70, t: '航空隊を3つのせて海から空爆できる', g: 'sea', need: ['nav', 3] }
};
const MIS = { cru: { n: '巡航ミサイル', r: 28, v: 9, dmg: 34, hit: .55, out: 1 }, bal: { n: '弾道ミサイル', r: 42, v: 16, dmg: 62, hit: .36, out: 2 }, irb: { n: '中距離弾道ミサイル', r: 85, v: 22, dmg: 88, hit: .2, out: 3 } };
const POLICY = {
  war: { n: '戦時経済', t: '兵器の生産 +30%、税収 -12%', mil: 1.3, tax: .88 }, free: { n: '自由経済', t: '税収 +14%、兵器の生産 -10%', tax: 1.14, mil: .9 }, draft: { n: '徴兵の強化', t: '人員 +35%、税収 -6%', man: 1.35, tax: .94 }, heavy: { n: '重工業化', t: '鋼材 +40%', steel: 1.4 }, save: { n: '石油の節約', t: '石油の使用 -30%', use: .7 }, news: { n: '国民への宣伝', t: '政治力 +30%', pp: 1.3 },
  blitz: { n: '電撃戦', t: '戦車・機械化歩兵の速さ +25%、攻撃 +10%', blitz: 1 }, deep: { n: '縦深防御', t: '自分の都市を守るとき +15%', deep: .15 }, shield: { n: '防空の優先', t: '迎撃率 +12%、基地の修理 +50%', sam: .12, fix: 1.5 }, sea: { n: '海洋国家', t: '艦船が25%安く、艦隊の速さ +25%', sea: 1 }, air: { n: '空軍の優先', t: '航空隊が20%安く、整備 +40%', air: 1 }, spy: { n: '情報機関', t: '戦争中の国の基地が見える。空爆とミサイルの命中 +10%', spy: 1 }
};
const PSLOT = 3, RANK = [['新兵', 0], ['一般', 25], ['精鋭', 80], ['親衛', 190]];
const OILP = 'バクー スタヴァンゲル ベルゲン ブカレスト プロイエシュティ アバディーン サマラ ウファ カザン ペルミ アンカラ ハンブルク ロッテルダム トロンハイム クラスノダール アストラハン ティラナ サラトフ グロズヌイ'.split(' '), STP = 'ドルトムント エッセン ケルン カトヴィツェ リール メス ビルバオ トリノ ミラノ リンツ オストラヴァ ドネツク ドニプロ クリヴィー・リフ チェリャビンスク シェフィールド バーミンガム マンチェスター グラスゴー リエージュ ストラスブール キルナ ルレオ コシツェ マグニトゴルスク トゥーラ'.split(' ');
const rich = i => { const c = MAP.countries[PV[i].c]; return c.pop * PV[i].w * c.rich }; /* 都市の大きさ */
const hp = (S, i, k) => (S.P[i].b && S.P[i].b[k]) || 0, ok = (S, i, k) => hp(S, i, k) >= 40, own = (S, c) => S.P.map((_, i) => i).filter(i => S.P[i].o === c), has = (S, c, k) => own(S, c).filter(i => ok(S, i, k)), port = i => GEO.port[i];
const pol = (S, c, k) => { const C = S.C[c]; let v = 1; for (const p of C.ps || []) { const q = POLICY[p]; if (q && typeof q[k] === 'number' && k !== 'deep' && k !== 'sam') v *= q[k] } return v }, hasP = (S, c, p) => (S.C[c].ps || []).includes(p);

// はじめの状態 -------------------------------------------------------------
function init(S) {
  S.W = []; S.N = []; S.rc = {}; S.st.wing = S.st.sail = S.st.razed = 0;
  PV.forEach((p, i) => { const P = S.P[i]; P.b = {}; P.f = {}; if (p.cap) { P.b.army = 100; if (!p.m) P.b.air = 100 } if (OILP.includes(p.n)) P.f.oil = 1; if (STP.includes(p.n)) P.f.steel = 1 });
  for (const c in S.C) {
    const C = S.C[c], L = own(S, c).sort((a, b) => rich(b) - rich(a)), big = clamp(Math.round(Math.sqrt(MAP.countries[c].pop * MAP.countries[c].rich) * .75), 0, 9); C.ms = { cru: 0, bal: 0, irb: 0 }; C.pq = []; C.ps = []; C.pl = {}; C.pw = big;
    const cap = C.cap; if (big >= 1) S.P[cap].b.radar = 100; if (big >= 2) S.P[cap].b.sam = 100; S.P[cap].f.mil = 1; let k = 0; for (const i of L) { if (i === cap || PV[i].m) continue; k++; if (k <= big / 1.5) S.P[i].b.army = 100; if (k <= big / 2.2) S.P[i].b.air = 100; if (k <= big / 3) S.P[i].b.sam = 100; if (k <= big / 2.5) S.P[i].b.radar = 100; if (k <= big / 1.6) S.P[i].f.mil = 1; if (k % 4 === 1 && big > 2) S.P[i].f.steel = 1; if (k % 5 === 2 && big > 2) S.P[i].f.oil = 1 }
    const po = L.filter(i => port(i) && !(PV[i].m && !PV[i].cap)).sort((a, b) => (b === cap) - (a === cap) || rich(b) - rich(a)); po.slice(0, big >= 7 ? 3 : big >= 4 ? 2 : big >= 2 ? 1 : 0).forEach(i => S.P[i].b.navy = 100);
    if (big >= 6) { C.tech.mis = 1; C.tech.nav = 1; C.tech.air = 1; C.ms.cru = 4; const q = L.find(i => i !== cap && !PV[i].m); S.P[q != null ? q : cap].b.silo = 100 }
    C.rs = { oil: 120 + big * 60, steel: 120 + big * 60, ammo: 150 + big * 70 };
    const ab = has(S, c, 'air'); for (let j = 0; j < Math.round(big / 2) && ab.length; j++) addWing(S, c, j % 3 === 2 && big >= 6 ? 'atk' : 'fig', ab[j % ab.length]);
    const nb = has(S, c, 'navy'); if (nb.length && big >= 3) addFleet(S, c, nb[0], { cv: big >= 7 && nb.length > 1 ? 1 : 0, ff: big >= 7 ? 3 : 2, ss: big >= 6 ? 1 : 0 }); for (const i of ab) S.P[i].air = 1;
  }
  sync(S)
}
/* 古い仕組み（空軍基地・対空砲の印）を今の基地に合わせる */
function sync(S) { S.P.forEach((P, i) => { P.air = ok(S, i, 'air') ? 1 : 0; P.aa = ok(S, i, 'sam') ? 1 : 0 }) }
const room = (S, i) => S.W.filter(w => w.p === i).length;
function addWing(S, c, t, p) { const w = { id: S.id++, o: c, t, n: 12, p, m: 'idle', r: 0, xp: 0 }; S.W.push(w); return w }
const FN = ['第1艦隊', '第2艦隊', '第3艦隊', '第4艦隊', '第5艦隊', '第6艦隊', '第7艦隊', '第8艦隊'];
function addFleet(S, c, p, s) { const q = port(p), used = S.N.filter(f => f.o === c).map(f => f.nm), f = { id: S.id++, o: c, nm: FN.find(n => !used.includes(n)) || '特別艦隊', p, X: q[0] + q[2] * 1.3, Z: q[1] + q[3] * 1.3, s: Object.assign({ cv: 0, ff: 0, ss: 0 }, s), h: 100, pt: [], r: 0 }; S.N.push(f); return f }

// 毎日の収支 ----------------------------------------------------------------
function rates(S, c) { // 1日にふえる量・使う量
  const C = S.C[c], r = { oil: 2 + C.pw * .6, steel: 2 + C.pw * .6, ammo: 3 + C.pw * .5 }, u = { oil: 0, steel: 0, ammo: 0 }; let mil = 0;
  for (const i of own(S, c)) { const f = S.P[i].f, q = PV[i].c === c ? 1 : .6; if (f.oil) r.oil += 5 * q; if (f.steel) r.steel += 5 * q; if (f.mil) { mil += q; r.ammo += 4 * q } r.oil += .12; r.steel += .15 } r.steel *= pol(S, c, 'steel');
  for (const a of S.A) if (a.o === c) { if (a.t === 'tank') u.oil += a.n / 9000 * (a.path.length ? 1.6 : .35); else if (a.t === 'mech') u.oil += a.n / 16000 * (a.path.length ? 1.4 : .3); if (a.bt) u.ammo += a.n / 4200 * (a.t === 'art' ? 2.2 : a.t === 'inf' ? .8 : 1.1) }
  for (const w of S.W) if (w.o === c && w.m === 'cap') u.oil += 1.1 * w.n / 12; for (const f of S.N) if (f.o === c && f.p < 0) u.oil += .5 * f.s.ff + .3 * f.s.ss + 2.2 * f.s.cv; u.oil *= pol(S, c, 'use');
  return { r, u, mil: Math.max(.5, mil) * pol(S, c, 'mil') }
}
const cap = (S, c, k) => 400 + S.C[c].pw * 160 + own(S, c).filter(i => S.P[i].f[k === 'ammo' ? 'mil' : k]).length * 120;
const upkeep = (S, c) => { let u = 0; for (const w of S.W || []) if (w.o === c) u += (w.t === 'stl' ? 2.2 : 1) * w.n / 12; for (const f of S.N || []) if (f.o === c) u += f.s.ff * .8 + f.s.ss * 1 + f.s.cv * 3.6; return u };
const PRICE = { oil: 1.1, steel: 1, ammo: .9 };
function trade(S, c, k, n) { const C = S.C[c]; if (!PRICE[k]) return R(0, ''); n = Math.round(n); if (n > 0) { const m = n * PRICE[k] * (M().enemiesOf(S, c).length ? 1.25 : 1); if (C.money < m) return R(0, 'お金が足りません'); if (C.rs[k] + n > cap(S, c, k) + 1) return R(0, 'これ以上ためられません'); C.money -= m; C.rs[k] += n; return R(1, '輸入しました') } n = -n; if (C.rs[k] < n) return R(0, '足りません'); C.rs[k] -= n; C.money += n * PRICE[k] * .55; return R(1, '輸出しました') }
function policy(S, c, k) { const C = S.C[c]; if (!POLICY[k]) return R(0, ''); if (hasP(S, c, k)) { C.ps = C.ps.filter(p => p !== k); return R(1, '方針をやめました') } if (C.ps.length >= PSLOT) return R(0, '方針は' + PSLOT + 'つまでです。どれかをやめてください'); if (C.pp < 30) return R(0, '政治力が足りません（30必要）'); C.pp -= 30; C.ps.push(k); return R(1, '「' + POLICY[k].n + '」を始めました') }

// 建設と修理 -----------------------------------------------------------------
const bcost = (S, c, k) => { const q = BASE[k] || FAC[k]; return { c: q.c, s: q.s, d: q.d } };
function construct(S, c, i, k) {
  const P = S.P[i], C = S.C[c], q = BASE[k] || FAC[k], g = BASE[k] ? 'b' : 'f'; if (!q || P.o !== c) return R(0, '自分の都市ではありません'); if (P.bq) return R(0, 'この都市は工事中です'); if (q.port && !port(i)) return R(0, '海に面した都市だけです'); if (q.need && tl(S, c, q.need[0]) < q.need[1]) return R(0, '技術「' + M().TECH[q.need[0]].n + M().ROM[q.need[1] - 1] + '」が必要です');
  if (g === 'f' ? P.f[k] : P.b[k] >= 100) return R(0, 'もうあります'); const fix = g === 'b' && P.b[k] != null, f = fix ? (100 - P.b[k]) / 100 * .7 : 1, m = Math.ceil(q.c * f), s = Math.ceil(q.s * f); if (g === 'b' && !fix && Object.keys(P.b).length >= (PV[i].cap ? 6 : 4)) return R(0, 'この都市にはもう建てる場所がありません');
  if (C.money < m) return R(0, 'お金が足りません（$' + m + 'M）'); if (C.rs.steel < s) return R(0, '鋼材が足りません（' + s + '必要）'); C.money -= m; C.rs.steel -= s; const d = Math.max(2, q.d * (fix ? .45 * f / .7 : 1) / (fix ? pol(S, c, 'fix') : 1)); P.bq = { k, l: d, d }; return R(1, q.n + (fix ? 'の修理' : 'の建設') + 'を始めました')
}
// 生産 ---------------------------------------------------------------------
const icost = (S, c, k) => { const q = ITEM[k], f = q.g === 'sea' && hasP(S, c, 'sea') ? .75 : q.g === 'air' && hasP(S, c, 'air') ? .8 : 1; return { c: Math.round(q.c * f), s: Math.round(q.s * f), w: q.w } };
function produce(S, c, k) {
  const C = S.C[c], q = ITEM[k]; if (!q) return R(0, ''); if (q.need && tl(S, c, q.need[0]) < q.need[1]) return R(0, '技術「' + M().TECH[q.need[0]].n + M().ROM[q.need[1] - 1] + '」が必要です'); if (C.pq.length >= 8) return R(0, '生産の予定がいっぱいです（8つまで）'); if (q.g === 'sea' && !has(S, c, 'navy').length) return R(0, '使える海軍基地がありません'); if (q.g === 'air' && !has(S, c, 'air').length) return R(0, '使える空軍基地がありません');
  const p = icost(S, c, k); if (C.money < p.c) return R(0, 'お金が足りません'); if (C.rs.steel < p.s) return R(0, '鋼材が足りません（' + p.s + '必要）'); C.money -= p.c; C.rs.steel -= p.s; C.pq.push({ id: S.id++, k, l: p.w, d: p.w }); return R(1, q.n + 'の生産を始めました')
}
function cancel(S, c, id) { const C = S.C[c], q = C.pq.find(x => x.id === id); if (!q) return R(0, ''); const p = icost(S, c, q.k); C.money += p.c * .7; C.rs.steel += p.s * .7; C.pq = C.pq.filter(x => x !== q); return R(1, '生産をやめました（7割もどりました）') }
function done(S, c, k) {
  const C = S.C[c], q = ITEM[k]; if (q.g === 'mis') C.ms[k] += k === 'cru' ? 4 : k === 'bal' ? 2 : 1;
  else if (q.g === 'air') { const L = has(S, c, 'air').sort((a, b) => room(S, a) - room(S, b)); if (!L.length || room(S, L[0]) >= 2 + (PV[L[0]].cap ? 1 : 0)) return false; addWing(S, c, k, L[0]); if (c === S.me) S.st.wing++ }
  else { const L = has(S, c, 'navy'); if (!L.length) return false; let f = S.N.find(f => f.o === c && f.p >= 0 && ok(S, f.p, 'navy')); if (!f) f = addFleet(S, c, L[0], {}); f.s[k]++ }
  return true
}

// 偵察：見える都市 -------------------------------------------------------------
const rrange = (S, c) => 9 * (tl(S, c, 'rad') >= 2 ? 1.5 : 1); let VC = null;
function vis(S, c) { const k = c + '|' + Math.floor(S.day * 2) + '|' + S.P.length; if (VC && VC.S === S && VC.k === k) return VC.v; const v = new Uint8Array(N), rr = rrange(S, c), mine = o => o === c || M().allied(S, c, o), all = tl(S, c, 'rad') >= 4; for (let i = 0; i < N; i++) { if (all || mine(S.P[i].o)) v[i] = 1; if (S.rc[c] && S.rc[c][i] > S.day) v[i] = 1 } for (let i = 0; i < N; i++) if (mine(S.P[i].o)) { for (const e of M().NB[i]) v[e.j] = 1; if (ok(S, i, 'radar')) for (let j = 0; j < N; j++) if (M().dist(i, j) < rr) v[j] = 1 } for (const a of S.A) if (mine(a.o)) v[a.p] = 1; for (const f of S.N) if (mine(f.o)) for (let j = 0; j < N; j++) if (D(j, f.X, f.Z) < 5) v[j] = 1; if (hasP(S, c, 'spy')) for (const e of M().enemiesOf(S, c)) for (let j = 0; j < N; j++) if (S.P[j].o === e && Object.keys(S.P[j].b).length) v[j] = 1; VC = { S, k, v }; return v }

// 防空 ---------------------------------------------------------------------
function shield(S, i, by) { const o = S.P[i].o; let p = 0, at = -1; for (let j = 0; j < N; j++) if (S.P[j].o === o && ok(S, j, 'sam')) { const d = M().dist(i, j), q = d < .1 ? 1 : d < 6 ? .75 : d < 9 ? .4 : 0; if (q * hp(S, j, 'sam') / 100 > p) { p = q * hp(S, j, 'sam') / 100; at = j } } if (p) { let t = [0, .15, .15, .4, .4][tl(S, o, 'rad')] + (hasP(S, o, 'shield') ? .12 : 0); for (let j = 0; j < N; j++) if (S.P[j].o === o && ok(S, j, 'radar') && M().dist(i, j) < rrange(S, o)) { t += .15; break } p *= 1 + t } for (const f of S.N) if (f.o === o && f.s.ff && D(i, f.X, f.Z) < 5) p = Math.max(p, .5) + .08 * f.s.ff; return { p: clamp(p, 0, 1.45), at } }
const dropP = (S, i, k, c) => clamp(shield(S, i, c).p * MIS[k].hit, 0, .85);
const TG = k => (BASE[k] || FAC[k] || { n: '部隊' }).n;
/* ねらえる物（見えている物だけ） */
function targets(S, c, i) { const P = S.P[i], o = []; if (!vis(S, c)[i]) return [{ k: 'army', n: '都市（くわしい場所は不明）', h: null }]; for (const k in P.b) if (P.b[k] > 0) o.push({ k, n: BASE[k].n, h: P.b[k] }); for (const k in P.f) if (P.f[k]) o.push({ k, n: FAC[k].n, h: 100 }); const n = S.A.reduce((s, a) => a.p === i && M().atWar(S, c, a.o) ? s + a.n : s, 0); if (n) o.push({ k: 'troop', n: '部隊 ' + Math.round(n / 1000) + '千人', h: null }); return o }
const DX = (S, c) => (tl(S, c, 'mis') >= 4 ? 1.35 : 1) * (hasP(S, c, 'spy') ? 1.1 : 1);
function hurt(S, i, k, d, c, f) { // 被害を入れる
  const P = S.P[i]; let loss = 0, razed = 0, n = ''; const tr = k === 'troop' ? 1 : .22; for (const u of S.A) if (u.p === i && M().atWar(S, c, u.o)) { const l = Math.min(u.n * .7, (u.n * .0022 * d + d * 16) * tr); u.n -= l; loss += l }
  if (BASE[k]) { if (P.b[k] == null) { n = 'から振り（そこに基地はありませんでした）' } else { const a = P.b[k]; P.b[k] = Math.max(0, a - d); n = BASE[k].n; if (a >= 40 && P.b[k] < 40) { razed = 1; if (c === S.me) S.st.razed++; if (P.bq && P.bq.k === k) delete P.bq } if (k === 'air') for (const w of S.W) if (w.p === i) { w.n = Math.max(0, w.n - Math.round(d / 22 + rnd())); if (w.n < 3) w.n = 0 } if (k === 'navy') for (const q of S.N) if (q.p === i) dent(S, q, d * .35); if (k === 'silo') { const C = S.C[P.o]; for (const m in C.ms) if (C.ms[m] && rnd() < d / 130) C.ms[m] = Math.max(0, C.ms[m] - 1) } } }
  else if (FAC[k] && P.f[k]) { n = FAC[k].n; if (rnd() < d / 85) { delete P.f[k]; razed = 1 } } else if (k === 'troop') n = '部隊'; if (P.d && rnd() < d / 260) P.d--; S.W = S.W.filter(w => w.n > 0); sync(S); return { loss: Math.round(loss), razed, n }
}

// ミサイル -------------------------------------------------------------------
function silos(S, c, k) { const L = has(S, c, 'silo').map(i => ({ i, x: PV[i].p[0], z: PV[i].p[1] })); if (k === 'cru') for (const f of S.N) if (f.o === c && f.s.ff + f.s.ss > 0) L.push({ f: f.id, x: f.X, z: f.Z }); return L }
const inRange = (S, c, k, j) => { let b = null, bd = MIS[k].r; for (const s of silos(S, c, k)) { const d = D(j, s.x, s.z); if (d <= bd) { bd = d; b = s } } return b };
function launch(S, c, k, j, t) {
  const C = S.C[c], m = MIS[k]; if (!m) return R(0, ''); if (!C.ms[k]) return R(0, m.n + 'がありません。「生産」で作ってください'); if (!M().atWar(S, c, S.P[j].o)) return R(0, '戦争中の国だけをねらえます'); const s = inRange(S, c, k, j); if (!s) return R(0, silos(S, c, k).length ? '遠すぎて届きません' : '使えるミサイル基地がありません'); if (C.mcd > 0) return R(0, '次の発射の準備中です（あと' + Math.ceil(C.mcd) + '日）');
  C.ms[k]--; C.mcd = tl(S, c, 'mis') >= 4 ? .5 : 1; const f = { id: S.id++, nw: 1, o: c, k: 'mis', mk: k, a: s.i != null ? s.i : -1, fl: s.f, X: s.x, Z: s.z, b: j, t, pr: 0, d: Math.max(.5, D(j, s.x, s.z) / m.v), to: S.P[j].o }; S.F.push(f); emit('launch', { f: { ...f } }); return R(1, m.n + 'を発射しました')
}
function impact(S, f) {
  const P = S.P[f.b], c = f.o; if (!S.C[c].alive) return; if (f.k === 'air') return strikeHit(S, f); if (f.k === 'rec') { const o = S.rc[c] = S.rc[c] || {}; for (let j = 0; j < N; j++) if (M().dist(f.b, j) < 7) o[j] = S.day + 12; VC = null; back(S, f, 0); emit('recon', { f }); return } if (f.k === 'para') { const u = M().addArmy(S, c, 'para', f.n, f.b); u.rest = 1; u.xp = f.xp || 0; emit('drop', { f }); return }
  if (!M().atWar(S, c, P.o)) return; if (rnd() < dropP(S, f.b, f.mk, c)) { emit('shot', { f }); return }
  const d = MIS[f.mk].dmg * (.75 + rnd() * .5) * DX(S, c), h0 = BASE[f.t] ? hp(S, f.b, f.t) : 100, r = hurt(S, f.b, f.t, d, c, f); if (c === S.me) S.st.hits++; M().addRel(S, c, P.o, -4); emit('hit', { f, loss: r.loss, razed: r.razed, n: r.n, h0: Math.round(h0), h1: BASE[f.t] ? Math.round(hp(S, f.b, f.t)) : r.razed ? 0 : 60 })
}

// 航空隊 --------------------------------------------------------------------
const wpos = (S, w) => { if (w.p >= 0) return PV[w.p].p; const f = S.N.find(f => f.id === w.fl); return f ? [f.X, f.Z] : [0, 0] }, wrange = (S, w) => ({ fig: 15, atk: 20, stl: 26 })[w.t] * (tl(S, w.o, 'air') >= 2 ? 1.35 : 1), wok = (S, w) => w.p >= 0 ? ok(S, w.p, 'air') : S.N.some(f => f.id === w.fl && f.s.cv);
const ready = (S, w) => w.n >= 3 && w.r <= 0 && w.m === 'idle' && wok(S, w);
/* 空戦と防空での損失の見込み */
function risk(S, c, L, j) { const o = S.P[j].o; let cap_ = 0, esc = 0, bomb = 0, n = 0; for (const w of S.W) if (w.m === 'cap' && M().atWar(S, c, w.o)) { const p = wpos(S, w); if (D(j, p[0], p[1]) < 12) cap_ += w.n * (w.t === 'stl' ? 1.8 : w.t === 'fig' ? 1 : .4) } for (const w of L) { esc += w.n * (w.t === 'stl' ? 1.8 : w.t === 'fig' ? 1.1 : .25); bomb += w.n * (w.t === 'stl' ? 1.15 : w.t === 'atk' ? 1 : .45); n += w.n } const stl = L.length && L.every(w => w.t === 'stl') ? .35 : 1, s = shield(S, j, c).p * stl; const a = cap_ ? clamp(cap_ / (cap_ + esc * 1.4), 0, .8) * stl : 0; return { air: a, sam: clamp(s * .30, 0, .5), dmg: bomb * 3.1 * (1 - a * .7) * (1 - clamp(s * .3, 0, .5)) * (hasP(S, c, 'spy') ? 1.1 : 1), n, cap: cap_ } }
function sortie(S, c, ids, j, t, kind = 'air') {
  const C = S.C[c], L = S.W.filter(w => w.o === c && ids.includes(w.id) && ready(S, w)); if (!L.length) return R(0, '出せる航空隊がありません'); if (kind !== 'rec' && !M().atWar(S, c, S.P[j].o)) return R(0, '戦争中の国だけをねらえます'); const G = L.filter(w => { const p = wpos(S, w); return D(j, p[0], p[1]) <= wrange(S, w) * (kind === 'rec' ? 1.4 : 1) }); if (!G.length) return R(0, '遠すぎて届きません'); const oil = Math.ceil(G.reduce((s, w) => s + w.n, 0) * .35 * pol(S, c, 'use')), am = kind === 'rec' ? 0 : Math.ceil(G.reduce((s, w) => s + w.n, 0) * .5); if (C.rs.oil < oil) return R(0, '石油が足りません（' + oil + '必要）'); if (C.rs.ammo < am) return R(0, '弾薬が足りません（' + am + '必要）'); C.rs.oil -= oil; C.rs.ammo -= am;
  const p = wpos(S, G[0]); for (const w of G) w.m = 'fly'; const f = { id: S.id++, nw: 1, o: c, k: kind, a: G[0].p >= 0 ? G[0].p : -1, fl: G[0].fl, X: p[0], Z: p[1], b: j, t, w: G.map(w => w.id), wt: G[0].t, n: G.reduce((s, w) => s + w.n, 0), pr: 0, d: Math.max(.5, D(j, p[0], p[1]) / 8), to: S.P[j].o }; S.F.push(f); emit(kind === 'rec' ? 'scout' : 'sortie', { f: { ...f } }); return R(1, kind === 'rec' ? '偵察に出ました' : '出撃しました（' + f.n + '機）')
}
function back(S, f, lost) { let L = S.W.filter(w => (f.w || []).includes(w.id)); for (let k = 0; k < lost && L.length; k++) { const w = pick(L); w.n--; if (w.n < 3) { w.n = 0; L = L.filter(x => x !== w) } } for (const w of S.W) if ((f.w || []).includes(w.id)) { w.m = 'idle'; w.r = (f.k === 'rec' ? 2 : 4) / (tl(S, w.o, 'air') >= 4 ? 2 : 1) / (hasP(S, w.o, 'air') ? 1.4 : 1); w.xp = Math.min(200, w.xp + 12); if (!wok(S, w)) rebase(S, w) } S.W = S.W.filter(w => w.n > 0) }
function rebase(S, w) { const p = wpos(S, w), L = has(S, w.o, 'air').sort((a, b) => D(a, p[0], p[1]) - D(b, p[0], p[1])); if (L.length) { w.p = L[0]; delete w.fl } }
function strikeHit(S, f) {
  const c = f.o, L = S.W.filter(w => (f.w || []).includes(w.id)), j = f.b; if (!L.length) return; if (!M().atWar(S, c, S.P[j].o)) return back(S, f, 0); const q = risk(S, c, L, j), n = q.n, la = Math.round(n * q.air * .45 * (.6 + rnd() * .8)), ls = Math.round(n * q.sam * .5 * (.5 + rnd())), lost = Math.min(n, la + ls); if (q.cap) { let k = Math.round(la * .5 + n * .12 * rnd()); for (const w of S.W) if (k > 0 && w.m === 'cap' && M().atWar(S, c, w.o)) { const p = wpos(S, w); if (D(j, p[0], p[1]) < 12) { const z = Math.min(k, w.n); w.n -= z; k -= z } } }
  const h0 = BASE[f.t] ? hp(S, j, f.t) : 100, r = lost >= n ? { loss: 0, razed: 0, n: '' } : hurt(S, j, f.t, q.dmg * (.75 + rnd() * .5), c, f); back(S, f, lost); if (c === S.me) S.st.hits++; emit('hit', { f, loss: r.loss, razed: r.razed, n: r.n, lost, all: lost >= n ? 1 : 0, h0: Math.round(h0), h1: BASE[f.t] ? Math.round(hp(S, j, f.t)) : r.razed ? 0 : 60 })
}
function capOn(S, c, ids) { let n = 0; for (const w of S.W) if (w.o === c && ids.includes(w.id)) { if (w.m === 'cap') { w.m = 'idle'; n++ } else if (ready(S, w)) { w.m = 'cap'; n++ } } return R(n ? 1 : 0, n ? '制空の命令を変えました' : '整備中です') }
function moveWing(S, c, id, to, fl) { const w = S.W.find(w => w.id === id && w.o === c); if (!w || w.m === 'fly') return R(0, '今は動かせません'); if (fl) { const f = S.N.find(f => f.id === fl && f.o === c); if (!f || !f.s.cv) return R(0, '空母がありません'); if (S.W.filter(x => x.fl === fl).length >= 3 * f.s.cv) return R(0, '空母はいっぱいです（3隊まで）'); w.p = -1; w.fl = fl } else { if (S.P[to].o !== c || !ok(S, to, 'air')) return R(0, '使える空軍基地ではありません'); if (room(S, to) >= 2 + (PV[to].cap ? 1 : 0)) return R(0, '基地がいっぱいです'); w.p = to; delete w.fl } w.m = 'idle'; w.r = Math.max(w.r, 1); return R(1, '移動しました') }
function airdrop(S, c, id, j) { const u = S.A.find(u => u.id === id && u.o === c && u.t === 'para'); if (!u || u.path.length || u.pr) return R(0, '空挺部隊が止まっていません'); if (!ok(S, u.p, 'air')) return R(0, '空軍基地のある都市から出発します'); if (!M().atWar(S, c, S.P[j].o)) return R(0, '戦争中の国の都市へおります'); if (M().dist(u.p, j) > 16) return R(0, '遠すぎます'); if (S.C[c].rs.oil < 15) return R(0, '石油が足りません（15必要）'); S.C[c].rs.oil -= 15; const s = shield(S, j, c).p; S.A = S.A.filter(x => x !== u); const f = { id: S.id++, nw: 1, o: c, k: 'para', a: u.p, X: PV[u.p].p[0], Z: PV[u.p].p[1], b: j, n: Math.round(u.n * (1 - s * .25)), xp: u.xp, pr: 0, d: Math.max(.5, M().dist(u.p, j) / 7), to: S.P[j].o }; S.F.push(f); emit('para', { f: { ...f } }); return R(1, '空挺部隊が出発しました') }

// 海と艦隊 -------------------------------------------------------------------
const GW = GEO.w, GH = GEO.h, SEA = new Uint8Array(GW * GH); { let i = 0; for (const [v, n] of GEO.sea) { SEA.fill(v, i, i + n); i += n } }
const cell = (x, z) => { const a = Math.floor((x + 60) / .75), b = Math.floor((z + 58) / .75); return a < 0 || b < 0 || a >= GW || b >= GH ? -1 : b * GW + a }, cx = k => -60 + (k % GW + .5) * .75, cz = k => -58 + ((k / GW | 0) + .5) * .75;
const nearSea = (x, z, v) => { const a = Math.floor((x + 60) / .75), b = Math.floor((z + 58) / .75); let best = -1, bd = 1e9; for (let q = -4; q <= 4; q++) for (let p = -4; p <= 4; p++) { const X = a + p, Y = b + q; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; const s = SEA[Y * GW + X]; if (!s || v && s !== v) continue; const d = p * p + q * q; if (d < bd) { bd = d; best = Y * GW + X } } return best };
function seaPath(x0, z0, x1, z1) {
  const a = nearSea(x0, z0); if (a < 0) return null; const b = nearSea(x1, z1, SEA[a]); if (b < 0) return null; if (a === b) return [[x1, z1]]; const G = new Float32Array(GW * GH).fill(1e9), F = new Int32Array(GW * GH).fill(-1), h = [[0, a]], bx = b % GW, by = b / GW | 0; G[a] = 0; const push = e => { h.push(e); let i = h.length - 1; while (i) { const p = i - 1 >> 1; if (h[p][0] <= h[i][0]) break;[h[p], h[i]] = [h[i], h[p]]; i = p } }, pop = () => { const r = h[0], e = h.pop(); if (h.length) { h[0] = e; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[i][0] <= h[c][0]) break;[h[c], h[i]] = [h[i], h[c]]; i = c } } return r };
  while (h.length) { const [, k] = pop(); if (k === b) break; const x = k % GW, y = k / GW | 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { if (!p && !q) continue; const X = x + p, Y = y + q; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; const j = Y * GW + X; if (SEA[j] !== SEA[a] || p && q && (!SEA[y * GW + X] || !SEA[Y * GW + x])) continue; const edge = !SEA[Math.max(0, j - 1)] || !SEA[Math.min(GW * GH - 1, j + 1)] || !SEA[Math.max(0, j - GW)] || !SEA[Math.min(GW * GH - 1, j + GW)], g = G[k] + (p && q ? 1.414 : 1) * (edge ? 1.5 : 1); if (g < G[j] - 1e-4) { G[j] = g; F[j] = k; push([g + Math.hypot(X - bx, Y - by), j]) } } }
  if (F[b] < 0) return null; const L = []; for (let k = b; k >= 0 && k !== a; k = F[k]) L.unshift([cx(k), cz(k)]); const clear = (p, q) => { const n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / .3); for (let i = 0; i <= n; i++) { const t = i / n; if (!SEA[cell(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)]) return false } return true }, o = []; let c = [cx(a), cz(a)], i = 0; while (i < L.length) { let j = L.length - 1; while (j > i && !clear(c, L[j])) j -= Math.max(1, (j - i) >> 2); o.push(L[j]); c = L[j]; i = j + 1 } return o.map(p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100])
}
const nships = f => f.s.cv + f.s.ff + f.s.ss, fpow = (S, f) => (f.s.ff * 1 + f.s.ss * 1.7 + f.s.cv * 1.4 + S.W.filter(w => w.fl === f.id && w.n >= 3).length * 1.2) * (.4 + f.h / 170) * (tl(S, f.o, 'nav') >= 4 ? 1.3 : 1);
function dent(S, f, d) { f.h -= d / Math.max(1, nships(f) * .45); while (f.h <= 0 && nships(f) > 0) { const k = f.s.ff ? 'ff' : f.s.ss ? 'ss' : 'cv'; f.s[k]--; f.h += 60; emit('sunk', { o: f.o, k, nm: f.nm }); if (k === 'cv' && !f.s.cv) S.W.filter(w => w.fl === f.id).forEach(w => rebase(S, w)), S.W = S.W.filter(w => w.fl !== f.id) } if (!nships(f)) { S.N = S.N.filter(x => x !== f); S.W = S.W.filter(w => w.fl !== f.id) } }
function sail(S, c, id, x, z) { const f = S.N.find(f => f.id === id && f.o === c); if (!f || !nships(f)) return R(0, ''); if (S.C[c].rs.oil < 8) return R(0, '石油が足りません'); const p = seaPath(f.X, f.Z, x, z); if (!p || !p.length) return R(0, 'そこへは船で行けません'); const was = f.p; f.pt = p; f.hp = -1; if (was >= 0) { f.p = -1; if (c === S.me) S.st.sail++; emit('sail', { f: { id: f.id, o: c, nm: f.nm, s: { ...f.s }, p: was } }) } return R(1, was >= 0 ? f.nm + 'が出航しました' : f.nm + 'が向かっています') }
function dock(S, c, id, i) { const f = S.N.find(f => f.id === id && f.o === c); if (!f) return R(0, ''); let L = has(S, c, 'navy'); if (!L.length) return R(0, '使える海軍基地がありません'); if (i == null || !L.includes(i)) i = L.sort((a, b) => D(a, f.X, f.Z) - D(b, f.X, f.Z))[0]; const q = port(i), x = q[0] + q[2] * 1.3, z = q[1] + q[3] * 1.3, p = seaPath(f.X, f.Z, x, z); if (!p) return R(0, '行けません'); f.pt = [...p, [x, z]]; f.hp = i; return R(1, PV[i].n + 'へ帰ります') }
const escort = (S, c, i) => S.N.some(f => f.p < 0 && M().allied(S, c, f.o) && D(i, f.X, f.Z) < 7);
function blockade(S, i) { const o = S.P[i].o; return port(i) ? S.N.some(f => f.p < 0 && M().atWar(S, o, f.o) && Math.hypot(port(i)[0] - f.X, port(i)[1] - f.Z) < 4) : false }

// 補給と戦う力 -----------------------------------------------------------------
function supply(S) { for (const c in S.C) { if (!S.C[c].alive) continue; const L = S.A.filter(a => a.o === c); if (!L.length) continue; const d = new Float32Array(N).fill(99); let fr = []; for (let i = 0; i < N; i++) if (M().allied(S, c, S.P[i].o) && (ok(S, i, 'army') || ok(S, i, 'navy') && !blockade(S, i))) { d[i] = 0; fr.push(i) } while (fr.length) { const g = []; for (const i of fr) for (const e of M().NB[i]) { const w = d[i] + (e.sea ? 2 : 1); if (w < d[e.j] && w < 12) { const mine = M().allied(S, c, S.P[e.j].o); d[e.j] = w; if (mine) g.push(e.j) } } fr = g } for (const a of L) { const t = clamp(1.1 - Math.max(0, d[a.p] - 3) * .14, .25, 1); a.su = Math.round(((a.su == null ? 1 : a.su) * .6 + t * .4) * 100) / 100 } } }
const unitMod = (S, a) => (.5 + .5 * (a.su == null ? 1 : a.su)) * (1 + .07 * rank(a)) * (hasP(S, a.o, 'blitz') && (a.t === 'tank' || a.t === 'mech') ? 1.1 : 1), rank = a => { const x = a.xp || 0; return x >= 190 ? 3 : x >= 80 ? 2 : x >= 25 ? 1 : 0 };
const mod = (S, c, t) => { const r = S.C[c].rs; if (!r) return 1; return (r.ammo <= 1 ? .65 : 1) * ((t === 'tank' || t === 'mech') && r.oil <= 1 ? .7 : 1) }, speed = (S, a) => { const r = S.C[a.o].rs; return (a.t === 'tank' || a.t === 'mech' ? (r && r.oil <= 1 ? .5 : 1) * (hasP(S, a.o, 'blitz') ? 1.25 : 1) : 1) * ((a.su == null ? 1 : a.su) < .5 ? .8 : 1) };
const fought = (S, a, dt) => { a.xp = Math.min(260, (a.xp || 0) + dt * 2.2) }, guard = (S, c) => hasP(S, c, 'deep') ? .15 : 0;

// 時間 ----------------------------------------------------------------------
function step(S, dt) {
  for (const w of S.W) if (w.r > 0) w.r -= dt;
  for (const f of S.N.slice()) { if (f.pt.length) { let m = dt * 1.15 * (f.s.cv ? .9 : 1) * [1, 1.15, 1.15, 1.35, 1.35][tl(S, f.o, 'nav')] * (hasP(S, f.o, 'sea') ? 1.25 : 1) * (S.C[f.o].rs.oil <= 1 ? .4 : 1); while (m > 0 && f.pt.length) { const [x, z] = f.pt[0], d = Math.hypot(x - f.X, z - f.Z); if (d <= m) { f.X = x; f.Z = z; f.pt.shift(); m -= d } else { f.X += (x - f.X) / d * m; f.Z += (z - f.Z) / d * m; m = 0 } } if (!f.pt.length && f.hp >= 0) { if (S.P[f.hp].o === f.o && ok(S, f.hp, 'navy')) { f.p = f.hp; emit('dock', { o: f.o, nm: f.nm, p: f.p }) } f.hp = -1 } } }
  for (let i = 0; i < S.N.length; i++) for (let j = i + 1; j < S.N.length; j++) { const a = S.N[i], b = S.N[j]; if (!a || !b || a.p >= 0 || b.p >= 0 || !M().atWar(S, a.o, b.o)) continue; if (Math.hypot(a.X - b.X, a.Z - b.Z) > 2.6) continue; const pa = fpow(S, a), pb = fpow(S, b); if (!(a.bt > S.day) && (M().hum(S, a.o) || M().hum(S, b.o))) emit('sea', { a: a.nm, b: b.nm, oa: a.o, ob: b.o, X: a.X, Z: a.Z }); a.bt = b.bt = S.day + 2; dent(S, a, pb * 9 * dt * (.6 + rnd() * .8)); dent(S, b, pa * 9 * dt * (.6 + rnd() * .8)) }
  for (const u of S.A) if (u.pr > 0 && u.path.length) { const e = M().edge(u.p, u.path[0]); if (!e || !e.sea) continue; for (const f of S.N) if (f.p < 0 && M().atWar(S, u.o, f.o) && Math.min(D(u.p, f.X, f.Z), D(u.path[0], f.X, f.Z)) < 5) { u.n *= 1 - .05 * dt * Math.min(3, fpow(S, f) / 2); if (M().hum(S, u.o) && !(u.wn > S.day)) { u.wn = S.day + 3; emit('convoy', { o: f.o, to: u.o }) } } }
}
function daily(S, n) {
  VC = null; for (let i = 0; i < N; i++) { const P = S.P[i], q = P.bq; if (q) { q.l -= n; if (q.l <= 0) { delete P.bq; if (BASE[q.k]) { const fix = P.b[q.k] != null; P.b[q.k] = 100; emit('built', { o: P.o, p: i, k: q.k, n: BASE[q.k].n, fix }) } else { P.f[q.k] = 1; emit('built', { o: P.o, p: i, k: q.k, n: FAC[q.k].n }) } } } for (const k in P.b) if (P.b[k] > 0 && P.b[k] < 100 && !(P.bq && P.bq.k === k)) P.b[k] = Math.min(100, P.b[k] + .5 * n * pol(S, P.o, 'fix')) } sync(S);
  for (const c in S.C) { const C = S.C[c]; if (!C.alive) continue; const q = rates(S, c); C.fl = { oil: q.r.oil - q.u.oil, steel: q.r.steel, ammo: q.r.ammo - q.u.ammo, mil: q.mil }; for (const k in C.rs) C.rs[k] = clamp(C.rs[k] + C.fl[k] * n, 0, cap(S, c, k)); if (M().hum(S, c)) for (const k of ['oil', 'ammo']) if (C.rs[k] <= 1 && !(C.wn > S.day)) { C.wn = S.day + 12; emit('short', { c, k }) }
    let w = q.mil * n, g = 0; for (const x of C.pq) { if (g++ >= Math.max(1, Math.ceil(q.mil))) break; const u = Math.min(x.l, Math.max(.6, w / Math.min(C.pq.length, Math.ceil(q.mil))) * 1); x.l -= u } for (const x of C.pq.filter(x => x.l <= 0)) { if (done(S, c, x.k)) { C.pq = C.pq.filter(y => y !== x); emit('ready', { c, k: x.k, n: ITEM[x.k].n }) } else x.l = .01 } }
  for (const f of S.N) if (f.p >= 0) { if (S.P[f.p].o !== f.o || !ok(S, f.p, 'navy')) { const L = has(S, f.o, 'navy'); if (L.length && S.P[f.p].o !== f.o) { f.p = -1; dock(S, f.o, f.id) } } else f.h = Math.min(100, f.h + 5 * n) } else if (S.C[f.o].rs.oil <= 1) f.h = Math.max(15, f.h - 1 * n);
  for (const w of S.W) { if (w.p >= 0 && (S.P[w.p].o !== w.o || !ok(S, w.p, 'air')) && w.m !== 'fly') { const was = w.p; rebase(S, w); if (w.p === was) w.r = Math.max(w.r, 1) } else if (w.n < 12 && w.r <= 0 && w.m !== 'fly' && S.C[w.o].rs.steel > 30 && S.C[w.o].money > 20 && rnd() < .5 * n) { w.n++; S.C[w.o].rs.steel -= 5; S.C[w.o].money -= 12 } if (w.m === 'cap' && S.C[w.o].rs.oil <= 1) w.m = 'idle' }
  supply(S); for (const u of S.A) if ((u.su || 1) < .35) u.n *= 1 - .006 * n
}
function taken(S, i, o, c) { const P = S.P[i]; delete P.bq; for (const k in P.b) { P.b[k] = Math.max(0, P.b[k] - 25 - rnd() * 40); if (P.b[k] <= 0) delete P.b[k] } for (const w of S.W) if (w.p === i && w.o !== c) { rebase(S, w); if (w.p === i) w.n = 0; else w.n = Math.max(0, w.n - 4) } S.W = S.W.filter(w => w.n > 0); sync(S) }
function dead(S, o) { S.W = S.W.filter(w => w.o !== o); S.N = S.N.filter(f => f.o !== o) }

// AI：基地を直す・兵器を作る・たたく -------------------------------------------------
function think(S, c) {
  const C = S.C[c], war = M().enemiesOf(S, c).length > 0, L = own(S, c); if (!C.rs || !L.length || C.pw < 1) return; const rich_ = C.money > (C.inc || 20) * 8;
  for (const i of L) { const P = S.P[i]; if (P.bq) continue; const k = Object.keys(P.b).find(k => P.b[k] < 75); if (k && rnd() < .5) { construct(S, c, i, k); break } }
  if (C.rs.oil < 30 && C.money > 150) trade(S, c, 'oil', 60); if (C.rs.ammo < 40 && C.money > 150) trade(S, c, 'ammo', 60); if (C.rs.steel < 40 && C.money > 200) trade(S, c, 'steel', 60);
  if ((C.ps.length < PSLOT) && C.pp > 90 && rnd() < .2) policy(S, c, pick(Object.keys(POLICY)));
  if (rich_ && C.pq.length < 2 && rnd() < .4) { const k = pick(Object.keys(ITEM).filter(k => !ITEM[k].need || tl(S, c, ITEM[k].need[0]) >= ITEM[k].need[1])), nw = S.W.filter(w => w.o === c).length; if (ITEM[k].g !== 'air' || nw < C.pw) if (k !== 'cv' || C.pw >= 6) produce(S, c, k) }
  if (rich_ && rnd() < .12) { const i = pick(L), k = pick(['sam', 'army', 'air', 'radar', 'mil', 'oil', 'steel', 'silo', 'sam']); if (!PV[i].m) construct(S, c, i, k) }
  const mw = S.W.filter(w => w.o === c); if (war) { for (const w of mw) if (w.t === 'fig' && ready(S, w) && rnd() < .4 && C.rs.oil > 40) w.m = 'cap' } else for (const w of mw) if (w.m === 'cap') w.m = 'idle';
  if (!war) { for (const f of S.N) if (f.o === c && f.p < 0 && !f.pt.length) dock(S, c, f.id); return }
  const en = new Set(M().enemiesOf(S, c)), soft = S.diff === 0 && !S.H ? .4 : S.diff === 1 ? .75 : 1, me = o => o === S.me && !S.H ? soft : 1, sv = vis2(S, c);
  const aims = []; for (let j = 0; j < N; j++) if (en.has(S.P[j].o) && sv(j)) { for (const k in S.P[j].b) if (S.P[j].b[k] >= 40) aims.push([j, k, ({ silo: 5, air: 4, sam: 3, navy: 3, army: 3, radar: 2 })[k] * me(S.P[j].o) + rnd() * 3]); if (S.A.some(a => a.p === j && en.has(a.o))) aims.push([j, 'troop', 3 * me(S.P[j].o) + rnd() * 3]) } aims.sort((a, b) => b[2] - a[2]);
  if (C.mcd <= 0 && rnd() < .35 * soft) for (const k of ['irb', 'bal', 'cru']) if (C.ms[k] > 0) { const a = aims.find(a => inRange(S, c, k, a[0])); if (a) { launch(S, c, k, a[0], a[1]); break } }
  const aw = mw.filter(w => (w.t !== 'fig' || rnd() < .3) && ready(S, w)); if (aw.length && rnd() < .5 * soft) { const a = aims.find(a => aw.some(w => { const p = wpos(S, w); return D(a[0], p[0], p[1]) <= wrange(S, w) })); if (a && risk(S, c, aw, a[0]).air < .5) sortie(S, c, aw.slice(0, 3).map(w => w.id), a[0], a[1]) }
  for (const f of S.N) if (f.o === c && !f.pt.length) { if (f.h < 45 && f.p < 0) { dock(S, c, f.id); continue } if (f.h > 70 && rnd() < .12) { const t = L.length && PV.map((_, j) => j).filter(j => en.has(S.P[j].o) && port(j) && D(j, f.X, f.Z) < 45); if (t && t.length) { const j = pick(t), q = port(j); sail(S, c, f.id, q[0] + q[2] * 3, q[1] + q[3] * 3) } } }
}
const vis2 = (S, c) => { const mine = new Set(); for (let i = 0; i < N; i++) if (M().allied(S, c, S.P[i].o)) { mine.add(i); for (const e of M().NB[i]) { mine.add(e.j); for (const g of M().NB[e.j]) mine.add(g.j) } } return j => mine.has(j) };
/* オンラインの先読み */
function predict(S, dt) { for (const f of S.N) { let m = dt * 1.05 * (f.s.cv ? .9 : 1); if (f.pt.length) { const [x, z] = f.pt[0], d = Math.hypot(x - f.X, z - f.Z); if (d > .01) { m = Math.min(m, d); f.X += (x - f.X) / d * m; f.Z += (z - f.Z) / d * m } } } for (const f of S.F) f.pr = Math.min(.99, f.pr + dt / f.d) }
root.OPS = { predict, BASE, FAC, ITEM, MIS, POLICY, PSLOT, RANK, PRICE, init, sync, pol, hasP, mod, unitMod, fought, guard, speed, escort, step, daily, upkeep, rates, cap, trade, policy, construct, bcost, produce, cancel, icost, vis, shield, dropP, targets, TG, silos, inRange, launch, impact, ready, wrange, wpos, risk, sortie, capOn, moveWing, airdrop, sail, dock, nships, fpow, seaPath, blockade, rank, taken, dead, think, hp, ok, has, own, port, room, D };
for (const f of ['trade', 'policy', 'construct', 'produce', 'cancel', 'launch', 'sortie', 'capOn', 'moveWing', 'airdrop', 'sail', 'dock']) root.SIM[f] = root.OPS[f];
})(typeof window !== 'undefined' ? window : globalThis);
