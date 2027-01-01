// 操作とパネル
{
const M = SIM, V = VIEW, PV = M.PV, $ = i => document.getElementById(i), C0 = MAP.countries;
let HOLD = 0; let S = null, me = 'it', diff = 1, started = false, speed = 1, dock = null, win = null, mode = null, trainT = 'inf', trainN = 20000, modalQ = [], down = false, sound = true, last = '', lastW = '', held = 0;
const KEY = 'control-europe-r1', store = { get(k) { try { return localStorage.getItem(k) } catch { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch { } }, del(k) { try { localStorage.removeItem(k) } catch { } } };
const ic = n => `<svg class="i"><use href="#${n}"/></svg>`, fl = c => `<i class="fl" style="${flc(S.C[c].f)}"></i>`, fcache = {}, flc = f => fcache[f] = fcache[f] || V.flagCss(f).replace(/"/g, "'");
const yen = m => { const a = Math.abs(m), s = m < 0 ? '-' : ''; return s + '$' + (a >= 1e4 ? (a / 1e4).toFixed(2) + '兆' : a >= 100 ? (a / 100).toFixed(a >= 1000 ? 0 : 1) + '億' : Math.round(a * 100).toLocaleString() + '万') }, man = V.man;
const date = d => { const t = new Date(2030, 0, 1); t.setDate(t.getDate() + Math.floor(d)); return `${t.getFullYear()}年${t.getMonth() + 1}月${t.getDate()}日` };
// 音 ----------------------------------------------------------------
let ac = null; window.__ac = () => sound && ac && ac.state === 'running' ? ac : null; const beep = (f, t = .08, ty = 'triangle', v = .06, to) => { if (!sound || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = ty; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + t); o.connect(g).connect(ac.destination); o.start(); o.stop(n + t) };
const sfx = { tap: () => beep(520, .05), ok: () => { beep(520, .1); setTimeout(() => beep(780, .14), 70) }, no: () => beep(180, .16, 'square', .035), war: () => { beep(220, .4, 'sawtooth', .05, 110); setTimeout(() => beep(196, .5, 'sawtooth', .05, 98), 220) }, boom: () => beep(130, .45, 'sawtooth', .09, 30), win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .25), i * 130)) };
addEventListener('pointerdown', () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch { } else if (ac.state === 'suspended') ac.resume() }, true);
/* 曲（タワーの BGM を OFF にしている人・音を消した人には鳴らさない） */
let bgmD = null, bgmG = null; function bgmTick() { if (!ac || !window.YGDeck) return; let on = sound; try { if (localStorage.getItem('yugi-bgm-on') === '0') on = false } catch (e) { } if (!bgmD) { if (!on) return; bgmG = ac.createGain(); bgmG.gain.value = .32; bgmG.connect(ac.destination); bgmD = YGDeck({ ctx: () => ac, out: () => bgmG }); bgmD.play('../../assets/bgm/war.mp3'); bgmD.unlock(); return } bgmD.play(on ? '../../assets/bgm/war.mp3' : null, { keep: true }) }
addEventListener('pointerup', () => setTimeout(bgmTick, 0), true);
// お知らせ ------------------------------------------------------------
function toast(t, k = '') { const d = document.createElement('div'); d.className = k; d.textContent = t; $('toast').append(d); while ($('toast').children.length > 4) $('toast').firstChild.remove(); setTimeout(() => d.remove(), 4200) }
const say = r => { if (r.m) toast(r.m, r.ok ? 'ok' : 'bad'); r.ok ? sfx.ok() : sfx.no(); draw(true); return r.ok };
const note = (t, k) => { if (!S) return; S.log.unshift([Math.floor(S.day), t]); S.log.length = Math.min(S.log.length, 60); if (k) toast(t, k) };
const nm = c => S.C[c].n;
M.on(window.__euH = (t, d) => {
  if (!S || !started) return; const my = (...x) => x.includes(S.me);
  switch (t) {
    case 'take': V.dirty(); if (d.c === S.me) { toast(PV[d.i].n + 'を占領しました', 'ok'); sfx.ok() } else if (d.o === S.me) { toast(PV[d.i].n + 'を失いました', 'bad'); sfx.no() } break;
    case 'just': if (d.b === S.me) { note(nm(d.a) + 'が我が国への戦争を正当化し始めました！', 'bad'); sfx.war() } break;
    case 'cb': if (d.a === S.me) ask({ t: '宣戦布告できます', h: `<p>${nm(d.b)}への戦争の正当化が終わりました。</p>` + powerCmp(d.b), b: [['宣戦布告する', 'r', () => say(M.declare(S, S.me, d.b))], ['あとで', '', () => { }]] }); break;
    case 'war': V.dirty(); note(nm(d.a) + 'が' + nm(d.b) + 'に宣戦布告', my(d.a, d.b) ? 'bad' : ''); if (d.b === S.me) { sfx.war(); ask({ t: '宣戦布告された！', h: `<p>${nm(d.a)}が我が国に攻めてきます。国境に部隊を集めましょう。</p>` + powerCmp(d.a), b: [['国境を見る', 'r', () => V.focus(front(d.a), 34)]] }) } else if (d.a === S.me) sfx.war(); break;
    case 'join': V.dirty(); note(nm(d.x) + 'が' + nm(d.b) + '側で参戦', my(d.a, d.b) ? 'bad' : ''); break;
    case 'call': ask({ t: '同盟国から参戦の要請', h: `<p>同盟国の${nm(d.b)}が${nm(d.a)}に攻められました。いっしょに戦いますか？断ると同盟は解消されます。</p>` + powerCmp(d.a), b: [['参戦する', 'r', () => { if (S.C[d.a].alive && S.C[d.b].alive) M.joinWar(S, S.me, d.b, d.a) }], ['断る', '', () => { if (M.allied(S, S.me, d.b)) M.breakAlly(S, S.me, d.b) }]] }); break;
    case 'offer': if (d.h) { if (d.to === S.me && !modalQ.some(q => q.k === 'o' + d.a)) { sfx.war(); ask({ k: 'o' + d.a, t: '講和の申し出', h: `<p>${nm(d.a)}（${hname(d.a)}）が戦争をやめたいと言っています。国境は今のままになります。</p>`, b: [['講和する', 'g', () => say(M.answer(S, S.me, d.a, 'p', 1))], ['戦いを続ける', '', () => M.answer(S, S.me, d.a, 'p', 0)]] }) } break } if (!modalQ.some(q => q.k === 'o' + d.a)) ask({ k: 'o' + d.a, t: '講和の申し出', h: `<p>${nm(d.a)}が戦争をやめたいと言っています。国境は今のままになります。</p>`, b: [['講和する', 'g', () => { if (M.atWar(S, S.me, d.a)) M.peace(S, S.me, d.a) }], ['戦いを続ける', '', () => { }]] }); break;
    case 'propose': if (d.h) { if (d.to === S.me && !modalQ.some(q => q.k === 'p' + d.a)) { sfx.ok(); ask({ k: 'p' + d.a, t: '同盟の申し出', h: `<p>${nm(d.a)}（${hname(d.a)}）が同盟を結びたいと言っています。どちらかが攻められたら、いっしょに戦います。</p>` + powerCmp(d.a), b: [['同盟を結ぶ', 'g', () => say(M.answer(S, S.me, d.a, 'a', 1))], ['断る', '', () => M.answer(S, S.me, d.a, 'a', 0)]] }) } break } if (!modalQ.some(q => q.k === 'p' + d.a)) ask({ k: 'p' + d.a, t: '同盟の申し出', h: `<p>${nm(d.a)}が同盟を結びたいと言っています。どちらかが攻められたら、いっしょに戦います。</p>` + powerCmp(d.a), b: [['同盟を結ぶ', 'g', () => { if (S.C[d.a].alive && !M.atWar(S, S.me, d.a)) M.makeAlly(S, S.me, d.a) }], ['断る', '', () => { S.rel[M.key(S.me, d.a)] = M.rel(S, S.me, d.a) - 8 }]] }); break;
    case 'peace': V.dirty(); note(nm(d.a) + 'と' + nm(d.b) + 'が講和', my(d.a, d.b) ? 'ok' : ''); break;
    case 'ally': note(nm(d.a) + 'と' + nm(d.b) + 'が同盟', my(d.a, d.b) ? 'ok' : ''); break;
    case 'cap': V.dirty(); note(nm(d.o) + 'が' + nm(d.c) + 'に降伏', d.c === S.me ? 'ok' : ''); if (d.c === S.me) sfx.win(); break;
    case 'dead': V.dirty(); note(nm(d.o) + 'が滅亡', 'x'); if (d.o === S.me) over(d.c); break;
    case 'made': if (d.a.o === S.me) { toast(PV[d.a.p].n + 'で' + M.UNIT[d.a.t].n + man(d.a.n) + '人の編成が完了', 'ok'); sfx.ok() } break;
    case 'tech': if (d.c === S.me) { toast(M.TECH[d.k].n + M.ROM[M.tl(S, S.me, d.k) - 1] + 'の研究が完了', 'ok'); sfx.ok() } break;
    case 'hit': V.boom(d.f.b, 1); if (my(d.f.o, S.P[d.f.b].o)) { sfx.boom(); toast(PV[d.f.b].n + (d.f.k === 'air' ? 'を空爆' : 'にミサイル命中') + (d.loss ? '：' + man(d.loss) + '人の損害' : ''), d.f.o === S.me ? 'ok' : 'bad') } break;
    case 'shot': V.boom(d.f.b); if (my(d.f.o, S.P[d.f.b].o)) toast(PV[d.f.b].n + 'の対空砲が撃ち落としました', d.f.o === S.me ? 'bad' : 'ok'); break;
    case 'lost': if (d.u.o === S.me) { V.arm.delete(d.u.id); toast(PV[d.u.p].n + 'で部隊が全滅しました', 'bad') } break;
    case 'siege': if (S.P[d.i].o === S.me) toast(PV[d.i].n + 'が占領されそうです！', 'bad'); break;
    case 'broke': toast('お金が足りず、兵士が逃げています！', 'bad'); break;
    case 'mission': toast('目標達成：' + d.m.n + ' +' + yen(d.m.r), 'ok'); sfx.win(); break;
    case 'form': V.dirty(); V.refont(); note(d.old + 'が' + nm(d.c) + 'になりました', d.c === S.me ? 'ok' : 'x'); if (d.c === S.me) sfx.win(); break;
    case 'refuse': if (d.to === S.me) { toast(nm(d.a) + 'に' + (d.k === 'p' ? '講和' : '同盟') + 'を断られました', 'bad'); sfx.no() } break;
    case 'win': if (S.H) { modalQ = []; if (d.c === S.me) { sfx.win(); ask({ t: 'ヨーロッパを制覇！', h: `<p>${date(S.day)}、${nm(S.me)}がヨーロッパの60%を支配しました。あなたの勝ちです！</p>` + result(), b: [['このまま続ける', 'g', () => { }], ['ロビーへもどる', '', () => window.EUON && EUON.leave()]] }) } else { sfx.no(); ask({ t: nm(d.c) + 'の勝利', h: `<p>${date(S.day)}、${nm(d.c)}（${hname(d.c)}）がヨーロッパの60%を支配しました。</p>` + result(), b: [['このまま見る', 'g', () => { }], ['ロビーへもどる', '', () => window.EUON && EUON.leave()]] }) } break }
      sfx.win(); ask({ t: 'ヨーロッパを制覇！', h: `<p>${date(S.day)}、${nm(S.me)}がヨーロッパの60%を支配しました。</p>` + result(), b: [['このまま続ける', 'g', () => { }], ['別の国で遊ぶ', '', title]] }); break
  }
});
const front = c => { for (let i = 0; i < M.N; i++)if (S.P[i].o === S.me && M.NB[i].some(e => S.P[e.j].o === c)) return i; return S.C[S.me].cap };
const powerCmp = c => { const a = M.sidePower(S, S.me), b = M.sidePower(S, c), p = Math.round(a / (a + b) * 100); return `<p>戦力の差（同盟国をふくむ目安）</p><div style="display:flex;border:2.5px solid var(--ink);border-radius:10px;overflow:hidden;color:#fff;margin-bottom:14px"><span style="width:${p}%;background:var(--grn);padding:6px 10px;white-space:nowrap;min-width:62px">自国 ${p}</span><span style="flex:1;background:var(--red);padding:6px 10px;text-align:right;white-space:nowrap;min-width:62px">${100 - p} 相手</span></div>` };
const result = () => `<div class="big"><div>都市<b>${M.count(S, S.me)}</b></div><div>占領した都市<b>${S.st.took}</b></div><div>倒した国<b>${S.st.kills}</b></div><div>日数<b>${Math.floor(S.day)}</b></div></div>`;
const hname = c => (S.H && S.H[c]) || 'だれも動かしていない国';
function over(c) { if (S.H) { modalQ = []; ask({ t: '国が滅びました', h: `<p>${nm(S.me)}は${nm(c)}に敗れました。ほかの人の戦いを見ることができます。</p>` + result(), b: [['このまま見る', 'g', () => { }], ['ロビーへもどる', '', () => window.EUON && EUON.leave()]] }); return } store.del(KEY); modalQ = []; ask({ t: '国が滅びました', h: `<p>${nm(S.me)}は${nm(c)}に敗れました。</p>` + result(), b: [['もう一度この国で', 'g', () => begin(M.newGame(S.me, S.diff))], ['国を選び直す', '', title]] }) }

// 確認の窓 -------------------------------------------------------------
function ask(q) { modalQ.push(q); if (modalQ[0] === q) { win = { k: 'ask' }; draw(true) } }
function closeWin() { if (win && win.k === 'ask') { modalQ.shift(); win = modalQ.length ? { k: 'ask' } : null } else win = null; draw(true) }
// パネルの中身 ------------------------------------------------------------
const btn = (a, l, sub = '', cls = '', dis = false) => `<button class="b ${cls}" data-a="${a}" ${dis ? 'disabled' : ''}><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</button>`;
const relT = v => v > 40 ? 'とても良い' : v > 12 ? '良い' : v > -12 ? 'ふつう' : v > -45 ? '悪い' : '最悪';
const pct = v => v > .7 ? '高い' : v > .4 ? '五分五分' : v > .12 ? '低い' : 'ほぼない';
function dockHtml() {
  if (window.CMD) { const t = CMD.dock(); if (t) return t }
  const C = S.C[S.me], x = btn('close', ic('x'), '', '').replace('class="b ', 'aria-label="閉じる" class="b ');
  if (mode) return `<header><div><b>${mode.k === 'air' ? '空爆する都市' : 'ミサイルの目標'}をタップ</b><span>赤く光っている敵の都市に届きます（費用 ${yen(M.strikeInfo(S, S.me, mode.k).cost)}）</span></div>${x}</header>`;
  if (V.arm.size) {
    const L = S.A.filter(u => V.arm.has(u.id)); if (!L.length) { V.arm.clear(); return null } const n = L.reduce((s, u) => s + u.n, 0), u = L[0], same = L.every(a => a.p === u.p && !a.path.length), auto = L.every(a => a.auto), kinds = new Set(L.map(a => a.t));
    return `<header>${fl(S.me)}<div><b>${L.length > 1 ? L.length + '部隊' : M.UNIT[u.t].n + '部隊'}　${man(n)}人</b><span>${same ? PV[u.p].n + (u.bt ? 'で戦闘中' : 'で待機中') : '移動中'}　維持費 1日${yen(L.reduce((s, a) => s + a.n / 1000 * M.UNIT[a.t].up, 0))}　${L.length === 1 ? OPS.RANK[OPS.rank(u)][0] + '・' : ''}補給 ${Math.round(Math.min(...L.map(a => a.su == null ? 1 : a.su)) * 100)}%</span></div>${x}</header><p style="margin:0 0 10px;font-size:14px">地図の都市をタップすると移動します。敵の都市なら攻撃・占領します。</p><div class="acts">${btn('auto', '自動で戦う', auto ? 'オン' : 'オフ', auto ? 'y' : '')}${btn('split', '分割', '半分に', '', L.length !== 1 || n < 2000 || u.path.length > 0)}${btn('merge', '合流', '1つに', '', L.length < 2 || !same || kinds.size > 1)}${btn('halt', '停止', '移動をやめる', '', !L.some(a => a.path.length))}${btn('disband', '解散', '人員に戻す', '')}${L.length === 1 && u.t === 'para' ? btn('drop', '空から降下', 'おりる都市を選ぶ', 'r') : ''}</div>`
  }
  if (V.sel < 0) return null; const i = V.sel, P = S.P[i], o = P.o, mine = o === S.me, p = PV[i];
  const head = `<header>${fl(o)}<div><b>${p.n}${S.C[o].cap === i ? '（首都）' : ''}</b><span>${nm(o)}　人口 ${man(M.provPop(i) * 1e6)}人</span></div>${x}</header><div class="st"><span>税収 <b>1日 ${yen(M.provTax(S, i))}</b></span><span>人員 <b>1日 +${Math.round(M.provMan(S, i)).toLocaleString()}</b></span><span>街ティア <b>${M.ROM[P.t - 1]}</b></span><span>防衛 <b>${P.d || 'なし'}</b></span>${window.CMD ? CMD.badges(i) : ''}${!mine && !M.allied(S, S.me, o) ? `<span>占領の目安 <b>2万人で${Math.ceil(M.capDays(S, i, 20000, S.me))}日</b></span>` : ''}${mine && p.c !== S.me && S.day - (P.oc ?? -99) < 60 ? `<span><b>回復中 あと${Math.ceil(60 - S.day + P.oc)}日</b></span>` : ''}</div>`;
  if (mine) {
    const q = S.Q.find(q => q.p === i), here = S.A.filter(a => a.o === S.me && a.p === i && !a.pr); let h = head; if (q) h += `<div style="margin-bottom:10px;font-size:14px">${M.UNIT[q.t].n}${man(q.n)}人を編成中（あと${Math.ceil(q.l)}日）<div class="bar"><i style="width:${Math.round((1 - q.l / q.d) * 100)}%"></i></div></div>`;
    const tc = M.tierCost(S, i), dc = M.defCost(S, i); h += `<div class="acts">${btn('train', ic('men') + '部隊を編成', '', 'g', !!q)}${here.length ? btn('pickhere', ic('sword') + '部隊を選ぶ', man(here.reduce((s, a) => s + a.n, 0)) + '人', 'y') : ''}${btn('b-t', ic('up') + 'ティア上げ', P.t >= 6 ? '最大' : yen(tc), '', P.t >= 6 || C.money < tc)}${btn('b-d', ic('shield') + '防衛強化', P.d >= 5 ? '最大' : yen(dc), '', P.d >= 5 || C.money < dc)}${btn('bld', ic('bank') + '基地・工場', P.bq ? '工事中 あと' + Math.ceil(P.bq.l) + '日' : '建てる・直す', 'u')}</div>`; return h
  }
  return head + `<div class="acts">${warBtn(o)}${dipBtn(o)}${btn('nation:' + o, ic('bank') + 'くわしく', '', '')}</div>`
}
function warBtn(o) {
  if (M.atWar(S, S.me, o)) return btn('peace:' + o, '講和を申し込む', '見込み ' + pct(M.peaceChance(S, S.me, o)), 'y'); if (M.allied(S, S.me, o)) return ''; const j = S.just.find(j => j.a === S.me && j.b === o); if (j) return btn('', ic('sword') + '正当化中', 'あと' + Math.ceil(j.l) + '日', '', true);
  if (S.cb[S.me + '>' + o]) return btn('declare:' + o, ic('sword') + '宣戦布告', '準備完了', 'r'); const tr = (S.truce[M.key(S.me, o)] || 0) - S.day; return btn('just:' + o, ic('sword') + '戦争を正当化', tr > 0 ? '停戦中 あと' + Math.ceil(tr) + '日' : '政治力 ' + M.JCOST, 'r', tr > 0 || S.C[S.me].pp < M.JCOST)
}
function dipBtn(o) { if (M.atWar(S, S.me, o)) return ''; const pp = S.C[S.me].pp; return (M.allied(S, S.me, o) ? btn('unally:' + o, ic('pact') + '同盟を解消', '', '') : btn('ally:' + o, ic('pact') + '同盟を提案', '見込み ' + pct(M.allyChance(S, S.me, o)), 'u', pp < 15)) + btn('imp:' + o, '関係を良くする', '政治力 10', '', pp < 10) }
const WINS = window.__W = {
  dip() {
    const en = M.enemiesOf(S, S.me), al = M.alliesOf(S, S.me), inc = S.just.filter(j => j.b === S.me), row = (c, t, b) => `<div class="li">${fl(c)}<div><b>${nm(c)}</b><small>${t}</small></div>${b}</div>`, go = c => btn('nation:' + c, 'くわしく');
    return ['外交', (inc.length ? '<h3>せまる危険</h3>' + inc.map(j => row(j.a, 'あと' + Math.ceil(j.l) + '日で宣戦布告の準備ができます', go(j.a))).join('') : '') + '<h3>戦争中の国</h3>' + (en.map(c => row(c, '都市 ' + M.count(S, c) + '　兵力 ' + man(armyN(c)) + '人', btn('peace:' + c, '講和', '見込み ' + pct(M.peaceChance(S, S.me, c)), 'y') + btn('front:' + c, '前線を見る'))).join('') || '<p>今はどの国とも戦っていません。</p>') + '<h3>同盟国</h3>' + (al.map(c => row(c, '兵力 ' + man(armyN(c)) + '人　関係 ' + relT(M.rel(S, S.me, c)), btn('aid:' + c, '支援を送る', yen(aidM()), '', S.C[S.me].money < aidM()) + go(c))).join('') || '<p>同盟国がいません。都市をタップするか、下の国から同盟を提案できます。</p>') + '<h3>となりの国</h3>' + M.neigh(S, S.me).filter(c => !en.includes(c) && !al.includes(c)).map(c => row(c, '都市 ' + M.count(S, c) + '　兵力 ' + man(armyN(c)) + '人　関係 ' + relT(M.rel(S, S.me, c)), go(c))).join('') + '<h3>世界のできごと</h3>' + (S.log.slice(0, 14).map(l => `<div class="chk" style="display:flex">${date(l[0]).slice(5)}　${l[1]}</div>`).join('') || '<p>まだ何も起きていません。</p>')]
  },
  nation(c) {
    const C = S.C[c]; if (!C.alive) return [C.n, '<p>この国は滅亡しました。</p>']; const li = a => a.map(x => `<span class="chk">${fl(x)} ${nm(x)}</span>`).join('') || '<p>なし</p>';
    return [C.n, `<div class="big"><div>都市<b>${M.count(S, c)}</b></div><div>兵力<b>${man(armyN(c))}人</b></div><div>税収（1日）<b>${yen(M.taxOf(S, c))}</b></div><div>関係<b>${c === S.me ? '自国' : relT(M.rel(S, S.me, c))}</b></div></div>${c === S.me ? '' : powerCmp(c)}<h3>戦争中</h3>${li(M.enemiesOf(S, c))}<h3>同盟国</h3>${li(M.alliesOf(S, c))}${c === S.me ? '' : `<div class="acts" style="margin-top:18px">${warBtn(c)}${dipBtn(c)}${btn('aid:' + c, '支援を送る', yen(aidM()), '', S.C[S.me].money < aidM())}${btn('front:' + c, '地図で見る')}</div>`}`]
  },
  army() {
    const L = S.A.filter(a => a.o === S.me).sort((a, b) => b.n - a.n), n = L.reduce((s, a) => s + a.n, 0); return ['軍隊', `<div class="big"><div>兵力<b>${man(n)}人</b></div><div>部隊<b>${L.length}</b></div><div>維持費（1日）<b>${yen(M.upOf(S, S.me))}</b></div><div>残りの人員<b>${man(S.C[S.me].mp)}人</b></div></div><div class="row" style="margin-bottom:12px">${btn('all', 'すべての部隊を選ぶ', '', 'y', !L.length)}${btn('allauto', L.length && L.every(a => a.auto) ? '全軍の自動をオフ' : '全軍を自動で戦わせる', '', '', !L.length)}${btn('traincap', '首都で編成する', '', 'g')}</div>` + (L.map(a => `<div class="li"><div><b>${M.UNIT[a.t].n}　${man(a.n)}人</b><small>${PV[a.p].n}　${a.bt ? '戦闘中' : a.path.length ? PV[a.path[a.path.length - 1]].n + 'へ移動中' : '待機中'}${a.auto ? '　自動' : ''}</small></div>${btn('sel:' + a.id, '選ぶ', '', 'y')}</div>`).join('') || '<p>部隊がいません。自分の都市をタップして「部隊を編成」を押してください。</p>')]
  },
  bulk() {
    const row = (k, t, d) => { const p = BULK.plan(S, M, k); return `<div class="li"><div><b>${t}</b><small>${d}<br>${p.L.length ? (k === 'u' ? p.L.length + '都市で ' + p.n.toLocaleString() + '人' : k === 'r' ? p.n + 'つ' : p.n + '都市') + '　費用 ' + yen(p.sum) : '今はできるものがありません'}</small></div>${btn('bulk:' + k, 'まとめて行う', '', 'g', !p.L.length)}</div>` };
    return ['一斉強化', `<p>1回で使えるのは ${yen(BULK.MAX)} まで、編成は3万人までです。安いものから順にえらびます。所持金 ${yen(S.C[S.me].money)}</p>` + row('t', '街ティアを上げる', '税収と人員がふえる') + row('d', '都市の防衛を強くする', '攻められにくくなる') + row('r', '技術を研究する', '同時にいくつでも') + row('u', '歩兵を編成する', '首都と大きな都市で、同時に') + `<div class="row" style="margin-top:12px">${btn('w:tech', '技術にもどる', '')}</div>`]
  },
  tech() {
    const C = S.C[S.me]; const own = BULK.on(S); return ['技術', (`<div class="li"><div><b>一斉強化${own ? '（研究済み）' : ''}</b><small>${own ? '1回で3万まで、まとめて強くできます。技術も同時にいくつでも研究できます' : '街・防衛・技術・編成を、1回で3万までまとめて行えるようになります（このゲームでずっと有効・オンライン対戦でも使えます）'}</small></div>${own ? btn('w:bulk', 'ひらく', '', 'g') : btn('bulkbuy', '研究する', '100,000コイン', 'y')}</div>`) + `<p>${own ? '同時にいくつでも' : '同時に2つまで'}研究できます。所持金 ${yen(C.money)}</p><div class="scroll"><div class="tech">` + Object.keys(M.TECH).map(k => { const t = M.TECH[k], l = M.tl(S, S.me, k); return `<b>${t.n}</b>` + t.d.map((d, i) => { const r = i === l && C.res.find(r => r.k === k), c = M.techCost(S, S.me, k), can = i === l && !r; return `<button data-a="${can ? 'tech:' + k : ''}" class="${i < l ? 'done' : r ? 'now' : can && C.money >= c && (own || C.res.length < 2) ? 'can' : ''}"><span>${M.ROM[i]}　${d}</span><span>${i < l ? '研究済み' : r ? 'あと' + Math.ceil(r.l) + '日' : can ? yen(c) + '・' + M.TDAYS[i] + '日' : ''}</span></button>` }).join('') }).join('') + '</div></div>']
  },
  form() { const L = M.formables(S, S.me); return ['歴史の国を樹立', `<p>条件の都市をすべて支配し、政治力80を使うと、昔の国名と国旗に変わります。はじめて樹立した国では$4億と6万人の人員がもらえます。都市名を押すと地図で見られます。</p>` + L.map(f => `<div class="li"><i class="fl" style="${flc(f.f)};width:64px;height:48px"></i><div><b>${f.n}</b><div>${f.list.map(n => n.i == null ? `<span class="chk ${n.ok ? '' : 'n'}">${ic(n.ok ? 'ok' : 'no')}${n.n}</span>` : `<button class="chk ${n.ok ? '' : 'n'}" style="min-height:36px" data-a="loc:${n.i}">${ic(n.ok ? 'ok' : 'no')}${n.n}</button>`).join('')}</div></div>${btn('form:' + f.f, '樹立する', '', 'g', !f.ok || S.C[S.me].pp < 80)}</div>`).join('') + '<h3>目標</h3>' + M.MISSION.map((m, i) => `<div class="chk ${i < S.mis ? '' : 'n'}" style="display:flex">${ic(i < S.mis ? 'ok' : 'no')}${m.n}（${yen(m.r)}）</div>`).join('')] },
  rank() { const L = Object.keys(S.C).filter(c => S.C[c].alive).map(c => [c, M.count(S, c)]).sort((a, b) => b[1] - a[1]), mx = L[0][1]; return ['国のランキング', `<p>${L.length}か国が残っています。都市の数でくらべています（勝利まで ${Math.ceil(M.N * .6)}都市）。</p>` + L.map(([c, n], i) => `<button class="li" data-a="nation:${c}" style="width:100%;text-align:left"><span style="width:26px">${i + 1}</span>${fl(c)}<div><b>${nm(c)}</b><div class="bar" style="margin-top:3px"><i style="width:${n / mx * 100}%;background:${S.C[c].col}"></i></div></div><b style="width:44px;text-align:right">${n}</b></button>`).join('')] },
  help() { return ['遊び方と設定', `<h3>勝ち方</h3><p>ヨーロッパの${M.N}都市のうち60%（${Math.ceil(M.N * .6)}都市）を支配すると勝ちです。</p><h3>戦争の流れ</h3><p>1. 相手の都市をタップして「戦争を正当化」（10日）→「宣戦布告」<br>2. 「作戦」で偵察し、ミサイルや空爆で敵の基地をこわす<br>3. 部隊をタップ → 敵の都市をタップで攻撃。部隊を置いておくと占領が進みます<br>4. 首都をとって都市の7割ほどを占領すると、相手は降伏します</p><h3>基地をこわすと何が起きる？</h3><p>・<b>陸軍基地</b>：近くの敵部隊に補給がとどかなくなり、弱くなる<br>・<b>空軍基地</b>：航空隊が飛べなくなる<br>・<b>防空ミサイル</b>：こちらのミサイルや空爆が落とされにくくなる<br>・<b>ミサイル基地</b>：撃ち返されなくなる<br>・<b>海軍基地</b>：艦隊が作れず、直せなくなる<br>耐久が40%より下がると使えません。自分の基地は「基地」から直せます。</p><h3>資源</h3><p>・<b>石油</b>：戦車・装甲車・航空機・船が使う。なくなると遅く弱くなる<br>・<b>鋼材</b>：兵器・基地・工場を作るのに使う<br>・<b>弾薬</b>：戦闘と空爆で使う。なくなると攻撃が3割以上落ちる<br>足りないときは「生産」で輸入できます。</p><h3>コツ</h3><p>・部隊は戦うほど強くなります（新兵→一般→精鋭→親衛）<br>・補給は基地から遠いほど下がります。占領した都市に陸軍基地を作ると前へ進めます<br>・砲兵は防衛レベルの高い都市に強い<br>・海をわたって上陸するときは、近くに自分の艦隊がいると不利がほとんどなくなります</p><h3>操作</h3><p>ドラッグで移動、ホイール（2本指）で拡大、右ドラッグで回転。<br>キーボード：スペースで一時停止、1〜3で速さ、WASDで移動、Escで閉じる</p><h3>設定</h3><div class="row">${btn('cinemode', '演出：' + ({ full: '全部見る', short: '着弾だけ', off: 'なし' })[CINE.mode])}${btn('sound', '音：' + (sound ? 'オン' : 'オフ'))}${btn('save', 'セーブする', '', 'g')}${btn('title', 'タイトルにもどる', '', 'r')}</div><p style="margin-top:12px;font-size:14px;color:var(--sub)">10日ごとに、このブラウザへ自動でセーブします。登場する国の強さや行動・兵器はゲーム用の作り物で、現実とは関係ありません。衛星写真 NASA Blue Marble、地形 Natural Earth、国旗 flag-icons。</p>`] },
  train(i) {
    const C = S.C[S.me], U = M.UNIT[trainT], mx = Math.max(0, Math.floor(Math.min(C.mp, C.money / U.cost * 1000) / 1000) * 1000); trainN = Math.max(1000, Math.min(trainN, Math.max(1000, mx))); const ok = M.unlocked(S, S.me, trainT);
    return [PV[i].n + 'で編成', `<div class="seg" style="margin-bottom:12px">${Object.keys(M.UNIT).map(t => `<button data-a="tt:${t}" aria-pressed="${trainT === t}">${M.UNIT[t].n}</button>`).join('')}</div><p>${U.d}</p>${ok ? `<div class="big"><div>人数<b id="tn">${trainN.toLocaleString()}人</b></div><div>費用<b id="tc">${yen(trainN / 1000 * U.cost)}</b></div><div>維持費（1日）<b id="tu">${yen(trainN / 1000 * U.up)}</b></div></div><input type="range" id="tr" min="1000" max="${Math.max(1000, mx)}" step="1000" value="${trainN}" aria-label="人数"><div class="row" style="margin-top:8px">${btn('tq:.25', '25%')}${btn('tq:.5', '50%')}${btn('tq:1', '最大')}</div><div class="row" style="margin-top:14px">${btn('dotrain', '編成する', '', 'g', mx < 1000)}</div>` : `<p><b>${U.n}を作るには、技術「${M.TECH[U.need[0]].n}${M.ROM[U.need[1] - 1]}」の研究が必要です。</b></p><div class="row">${btn('w:tech', '技術を見る', '', 'u')}</div>`}`]
  },
  ask() { const q = modalQ[0]; return [q.t, q.h + `<div class="row">${q.b.map((b, i) => btn('ans:' + i, b[0], '', b[1])).join('')}</div>`] }
};
const armyN = c => S.A.reduce((s, a) => a.o === c ? s + a.n : s, 0), aidM = () => Math.max(20, Math.round(S.C[S.me].money * .1));
const SIDE = [['dip', 'pact', '外交'], ['army', 'men', '軍隊'], ['ops', 'rocket', '作戦'], ['prod', 'gear', '生産'], ['bases', 'shield', '基地'], ['plan', 'bank', '方針'], ['tech', 'bolt', '技術'], ['form', 'flag', '国家'], ['rank', 'cup', '順位'], ['help', 'help', '遊び方']];
$('side').innerHTML = SIDE.map(([k, i, n]) => `<button class="box" data-a="w:${k}">${ic(i)}<span>${n}</span><span class="dot hide" id="d-${k}"></span></button>`).join('');
function draw(force) {
  if (!S || !started) return; if (down && !force) return; const C = S.C[S.me];
  const set = (i, t) => { const e = $(i); if (e.textContent !== t) e.textContent = t };
  $('hf').style.cssText = flc(C.f); set('nm', C.n); set('hm', yen(C.money)); const net = M.taxOf(S, S.me) - M.upOf(S, S.me); set('hi', (net >= 0 ? '+' : '') + yen(net)); $('hi').className = net < 0 ? 'neg' : ''; set('hp', man(C.mp)); set('hp2', '+' + Math.round(M.manOf(S, S.me)).toLocaleString()); set('hb', Math.floor(C.pp) + ''); set('hb2', '+' + M.ppOf(S, S.me).toFixed(1)); set('hd', date(S.day));
  for (const b of $('spd').children) b.setAttribute('aria-pressed', +b.dataset.s === speed); const ms = M.MISSION[S.mis]; $('mis').classList.toggle('hide', !ms); if (ms) { const t = `<span>目標：${ms.n}</span><b>${yen(ms.r)}</b>`; if ($('mis').innerHTML !== t) $('mis').innerHTML = t }
  const dots = { dip: M.enemiesOf(S, S.me).length + S.just.filter(j => j.b === S.me).length, tech: Math.max(0, 2 - C.res.length), form: M.formables(S, S.me).filter(f => f.ok).length }; for (const k in dots) { $('d-' + k).classList.toggle('hide', !dots[k]); set('d-' + k, dots[k] + '') }
  const h = dockHtml(); $('dock').classList.toggle('hide', !h); const hd = !force && performance.now() < HOLD; if (!hd) { if (h && h !== last) { $('dock').innerHTML = h } last = h }
  $('veil').classList.toggle('hide', !win); if (win) { const [t, b] = WINS[win.k](win.v); const k = win.k + t + b; if (win.k === 'train' && !force) return; if (k !== lastW && !hd) { const same = lastW.startsWith(win.k + t), y = $('body').scrollTop, sx = $('body').querySelector('.scroll')?.scrollLeft || 0; $('wt').textContent = t; $('body').innerHTML = b; $('body').scrollTop = same ? y : 0; const sc = $('body').querySelector('.scroll'); if (sc) sc.scrollLeft = same ? sx : 0; lastW = k } $('wx').classList.toggle('hide', win.k === 'ask') } else lastW = ''
}
// ボタン ----------------------------------------------------------------
const deselect = () => { V.sel = -1; V.arm.clear(); mode = null; V.targets = null };
const open = (k, v) => { win = { k, v }; draw(true) };
function act(a) {
  const [k, v] = a.split(':'), i = V.sel, m = S.me, L = S.A.filter(u => V.arm.has(u.id)); sfx.tap(); if (window.CMD && CMD.act(k, v, i)) return;
  switch (k) {
    case 'close': if (mode) { mode = null; V.targets = null } else deselect(); break;
    case 'w': return win && win.k === v ? closeWin() : open(v);
    case 'nation': return open('nation', v);
    case 'train': return open('train', i); case 'traincap': return open('train', S.C[m].cap);
    case 'tt': trainT = v; break; case 'tq': { const U = M.UNIT[trainT], C = S.C[m]; trainN = Math.max(1000, Math.floor(Math.min(C.mp, C.money / U.cost * 1000) * +v / 1000) * 1000); break }
    case 'dotrain': if (say(M.train(S, m, win.v, trainT, trainN))) { win = null } break;
    case 'b-t': case 'b-d': case 'b-aa': case 'b-air': return say(M.build(S, m, i, k.slice(2)));
    case 'air': case 'mis': { mode = { k, a: i }; const r = M.strikeInfo(S, m, k).range; V.targets = PV.map((_, j) => j).filter(j => M.atWar(S, m, S.P[j].o) && M.dist(i, j) <= r); if (!V.targets.length) { mode = null; V.targets = null; say({ ok: 0, m: '届く範囲に敵の都市がありません' }) } break }
    case 'pickhere': V.arm = new Set(S.A.filter(u => u.o === m && u.p === i && !u.pr).map(u => u.id)); V.sel = -1; break;
    case 'sel': { const u = S.A.find(u => u.id == v); if (u) { deselect(); V.arm.add(u.id); V.focus(u.p, Math.min(V.cam.td, 38)); win = null } break }
    case 'all': deselect(); V.arm = new Set(S.A.filter(u => u.o === m).map(u => u.id)); win = null; break;
    case 'allauto': { const A = S.A.filter(u => u.o === m), on = !A.every(u => u.auto); M.setAuto(S, m, A.map(u => u.id), on); break }
    case 'auto': { const on = !L.every(u => u.auto); M.setAuto(S, m, L.map(u => u.id), on); toast(on ? '自動で敵の都市を攻めます' : '自動をやめました', 'ok'); break }
    case 'split': { const u = L[0]; if (u) M.split(S, m, u.id); break }
    case 'merge': { const u = L[0]; M.merge(S, m, L.map(a => a.id)); V.arm = new Set([u.id]); break }
    case 'halt': M.halt(S, m, L.map(u => u.id)); break;
    case 'disband': ask({ t: '部隊を解散しますか？', h: `<p>${man(L.reduce((s, u) => s + u.n, 0))}人が人員に戻ります。使ったお金は戻りません。</p>`, b: [['解散する', 'r', () => { M.disband(S, m, L.map(u => u.id)); V.arm.clear() }], ['やめる', '', () => { }]] }); return;
    case 'just': return say(M.justify(S, m, v)); case 'declare': return say(M.declare(S, m, v)); case 'peace': return say(M.offerPeace(S, m, v)); case 'ally': return say(M.offerAlly(S, m, v)); case 'unally': return say(M.breakAlly(S, m, v)); case 'imp': return say(M.improve(S, m, v)); case 'aid': return say(M.aid(S, m, v, aidM()));
    case 'loc': deselect(); V.sel = +v; V.focus(+v, 38); win = null; break;
    case 'front': { let t = -1; for (let j = 0; j < M.N; j++)if (S.P[j].o === v && (t < 0 || M.NB[j].some(e => S.P[e.j].o === m))) { t = j; if (M.NB[j].some(e => S.P[e.j].o === m)) break } if (t >= 0) V.focus(t, 36); win = null; break }
    case 'bulkbuy': if (say(BULK.buy())) { BULK.mark(S, M); open('bulk') } return; case 'bulk': say(BULK.run(S, M, v)); return;
    case 'tech': BULK.mark(S, M); return say(M.research(S, m, v)); case 'form': if (say(M.form(S, m, v))) V.refont(); return;
    case 'ans': { const q = modalQ[0]; if (!q) break; closeWin(); q.b[+v][2](); break }
    case 'sound': sound = !sound; break; case 'save': if (S.H) { toast('オンライン対戦はセーブしません', 'bad'); break } save(); toast('セーブしました', 'ok'); break; case 'title': if (S.H) { win = null; window.EUON && EUON.leave(); return } save(); win = null; title(); return
  } draw(true)
}
/* 指でボタンを押している間は、窓を書き直さない（オンラインでは 0.6 秒ごとに書き直すので、押したボタンが消えて反応しないことがあった） */
addEventListener('pointerdown', () => { HOLD = performance.now() + 1500 }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { HOLD = performance.now() + (n === 'pointerup' ? 350 : 0) }, true);
document.addEventListener('click', e => { HOLD = 0; const b = e.target.closest('[data-a]'); if (b && b.dataset.a && !b.disabled && started) act(b.dataset.a) });
$('wx').onclick = closeWin; $('veil').addEventListener('click', e => { if (e.target === $('veil') && win && win.k !== 'ask') closeWin() });
$('body').addEventListener('input', e => { if (e.target.id === 'tr') { trainN = +e.target.value; const U = M.UNIT[trainT]; $('tn').textContent = trainN.toLocaleString() + '人'; $('tc').textContent = yen(trainN / 1000 * U.cost); $('tu').textContent = yen(trainN / 1000 * U.up) } });
$('spd').onclick = e => { const b = e.target.closest('button'); if (b && S && S.H && window.EUON && !EUON.host) { toast('速さはホスト（' + EUON.hostName() + '）が決めます'); return } if (b) { speed = +b.dataset.s; sfx.tap(); draw(true) } };
addEventListener('pointerdown', () => { down = true }, true); addEventListener('pointerup', () => { setTimeout(() => { down = false }, 60) }, true); addEventListener('pointercancel', () => { down = false }, true);
// 地図の操作 --------------------------------------------------------------
const cv = $('gl'), pts = new Map(); let mv = 0, btnR = false, pinch = 0, ang = 0, grab = null;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId) } catch { } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { mv = 0; btnR = e.button === 2; grab = V.ground(e.clientX, e.clientY) } else { mv = 99; pinch = 0 } });
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); mv += Math.abs(dx) + Math.abs(dy); const c = V.cam;
  if (pts.size >= 2) { const [a, b] = [...pts.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]), g = Math.atan2(b[1] - a[1], b[0] - a[0]); if (pinch) { c.td *= pinch / l; let d = g - ang; if (Math.abs(d) < .5) c.tyaw += d } pinch = l; ang = g; return }
  if (mv < 7) return; if (btnR) { c.tyaw -= dx * .006; return } const k = c.d * .69 / innerHeight, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), y = dy * 1.25; c.tx -= (dx * cs + y * sn) * k; c.tz -= (y * cs - dx * sn) * k
});
const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); pinch = 0; if (e.type === 'pointerup' && mv < 8 && !pts.size) tap(e.clientX, e.clientY, btnR) }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); const c = V.cam, g = V.ground(e.clientX, e.clientY), o = c.td; c.td *= Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0028); V.clampCam(); if (g && c.td < o) { const f = 1 - c.td / o; c.tx += (g[0] - c.tx) * f; c.tz += (g[1] - c.tz) * f } }, { passive: false });
function tap(x, y, right) {
  const h = V.pick(x, y); if (!started) { if (h.p >= 0) choose(PV[h.p].c, 1); return } V.follow = 0; if (window.CMD && CMD.tap(h, x, y, right)) return;
  if (mode) { const t = h.a ? S.A.find(u => u.id === h.a[0]).p : h.p; if (t >= 0) { if (say(M.strike(S, S.me, mode.k, mode.a, t))) { mode = null; V.targets = null } } draw(true); return }
  if (h.a && !right) { const on = h.a.every(i => V.arm.has(i)); V.sel = -1; if (on) V.arm.clear(); else V.arm = new Set(h.a); sfx.tap(); return draw(true) }
  const t = h.a ? S.A.find(u => u.id === h.a[0])?.p ?? -1 : h.p;
  if (V.arm.size && t >= 0) { const L = S.A.filter(u => V.arm.has(u.id)); let ok = 0, r = null; for (const u of L) { r = M.move(S, u, t); if (r.ok) { ok++; u.auto = 0 } } if (ok) { toast(PV[t].n + (M.atWar(S, S.me, S.P[t].o) ? 'を攻撃します' : 'へ移動します'), 'ok'); sfx.ok(); if (speed === 0) toast('一時停止中です。再生を押すと動きます') } else { V.arm.clear(); V.sel = t; toast(r.m, 'bad'); sfx.no() } return draw(true) }
  if (right) { deselect(); return draw(true) } V.arm.clear(); V.sel = t === V.sel ? -1 : t; if (t >= 0) sfx.tap(); draw(true)
}
const keys = new Set(); addEventListener('keydown', e => { if (e.target.matches?.('input')) return; keys.add(e.code); if (!started || (S && S.H && window.EUON && !EUON.host && /^(Space|Digit[1-3])$/.test(e.code))) return; if (e.code === 'Space') { e.preventDefault(); if (speed) { held = speed; speed = 0 } else speed = held || 1; draw(true) } else if (/^Digit[1-3]$/.test(e.code)) { speed = +e.code[5]; draw(true) } else if (e.code === 'Escape') { if (win) { if (win.k !== 'ask') closeWin() } else { deselect(); draw(true) } } }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
// 国選び -----------------------------------------------------------------
const stars = c => { const p = C0[c].pop * C0[c].rich; return p > 38 ? 1 : p > 14 ? 2 : p > 5 ? 3 : p > 1 ? 4 : 5 }, SN = ['', 'とても強い', '強い', 'ふつう', '弱い', 'とても弱い'];
function listDraw() { const q = $('q').value.trim(), ks = Object.keys(C0).filter(c => C0[c].n.includes(q)).sort((a, b) => stars(a) - stars(b) || C0[b].pop * C0[b].rich - C0[a].pop * C0[a].rich); $('list').innerHTML = ks.map(c => `<button data-c="${c}" aria-pressed="${c === me}"><i class="fl" style="${flc(c)}"></i><span>${C0[c].n}<small>${SN[stars(c)]}</small></span></button>`).join('') || '<p>見つかりませんでした。</p>' }
function choose(c, foc) { me = c; if (S) { S.me = c; V.dirty() } const cap = PV.findIndex(p => p.c === c && p.cap), L = PV.filter(p => p.c === c); V.sel = cap; $('info').innerHTML = `<i class="fl" style="${flc(c)}"></i><div><b>${C0[c].n}</b><span>${SN[stars(c)]}　都市 ${L.length}　人口 ${man(C0[c].pop * 1e6)}人</span></div>`; V.focus(cap, 66); for (const b of $('list').children) if (b.dataset) b.setAttribute('aria-pressed', b.dataset.c === c); if (foc) $('list').querySelector(`[data-c=${c}]`)?.scrollIntoView({ block: 'nearest' }) }
$('q').oninput = listDraw; $('list').onclick = e => { const b = e.target.closest('button'); if (b) choose(b.dataset.c) };
$('diff').onclick = e => { const b = e.target.closest('button'); if (b) { diff = +b.dataset.d; setDiff() } }; const setDiff = () => { for (const b of $('diff').children) b.setAttribute('aria-pressed', +b.dataset.d === diff) };
$('play').onclick = () => begin(M.newGame(me, diff)); $('cont').onclick = () => { const s = load(); if (s) begin(s); else { $('cont').classList.add('hide') } };
const layout = () => { const w = innerWidth > 760; V.cam.off = started ? 0 : w ? .27 : 0; V.cam.offy = started || w ? 0 : -.36 }; addEventListener('resize', layout);
const pack = () => JSON.stringify(S, (k, v) => k === '_en' || k === '_al' || k === 'x' || k === 'z' || k === 'sp' ? undefined : typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v);
function save() { if (S && started && !S.H && S.C[S.me].alive) store.set(KEY, pack()) }
const unpack = t => { try { const s = typeof t === 'string' ? JSON.parse(t) : t; if (s && s.v === 4 && s.P.length === M.N) { M.reindex(s); return s } } catch { } return null }, load = () => unpack(store.get(KEY));
function begin(s) { S = V.S = s; started = true; modalQ = []; win = null; last = ''; deselect(); V.run = true; speed = 1; layout(); $('start').classList.add('hide'); $('hud').classList.remove('hide'); $('toast').innerHTML = ''; V.dirty(); const cap = S.C[S.me].cap; V.focus(cap, 46); sfx.win(); if (S.day < 1) { V.sel = cap; toast('まずは首都を育てて、部隊を編成しましょう') } draw(true); save() }
function title() { started = false; V.run = false; modalQ = []; win = null; $('veil').classList.add('hide'); $('hud').classList.add('hide'); $('start').classList.remove('hide'); S = V.S = M.newGame(me, diff); V.arm.clear(); mode = null; V.targets = null; $('cont').classList.toggle('hide', !load()); layout(); listDraw(); setDiff(); choose(me); V.dirty() }
// ループ ------------------------------------------------------------------
let t0 = 0, acc = 0, ui = 0, sv = 0; const DPS = [0, 1, 2, 4];
function tick(dt) { if (window.CINE && CINE.on && !(S && S.H)) return; if (started && S.H && window.EUON && EUON.on && !EUON.host) { if (speed) EUON.predict(dt * DPS[speed]); return } if (!started || !speed || (!S.H && ((win && win.k === 'ask') || !S.C[S.me].alive))) return; acc += dt * DPS[speed]; while (acc >= .1) { acc -= .1; M.step(S, .1); if (!S.H && win && win.k === 'ask' || !started) { acc = 0; break } } if (S.day - sv > 10 || S.day < sv) { sv = S.day; save() } }
function loop(now) { const dt = Math.max(0, Math.min(.1, (now - t0) / 1000 || 0)); t0 = now; const c = V.cam, k = c.d * dt * .75, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); let x = 0, z = 0; if (keys.has('KeyW') || keys.has('ArrowUp')) z--; if (keys.has('KeyS') || keys.has('ArrowDown')) z++; if (keys.has('KeyA') || keys.has('ArrowLeft')) x--; if (keys.has('KeyD') || keys.has('ArrowRight')) x++; if (x || z) { c.tx += (x * cs + z * sn) * k; c.tz += (z * cs - x * sn) * k } if (keys.has('KeyQ')) c.tyaw -= dt; if (keys.has('KeyE')) c.tyaw += dt;
  tick(dt); V.frame(now); if (now - ui > 250) { ui = now; draw() } if (!window.__stop) requestAnimationFrame(loop) }
document.addEventListener('visibilitychange', () => { if (document.hidden) save() });
window.__g = { yen, ic, fl, btn, say, closeWin, deselect, nm, date, get win() { return win }, set win(w) { win = w }, get S() { return S }, get speed() { return speed }, tick, loop, act, begin, tap, open, setSpeed: v => { speed = v }, draw, toast, note, ask, sfx, title,
  /* オンライン：ホストから届いた状態に入れかえる（部隊の見た目の位置は引きつぐ） */
  swap(s) { if (!S) return; const old = new Map(S.A.map(u => [u.id, u])); for (const u of s.A) { const o = old.get(u.id); if (o) { if (o.x != null) u.x = o.x; if (o.z != null) u.z = o.z; if (o.sp != null) u.sp = o.sp } } const own = S.P.map(p => p.o).join(); s.me = S.me; M.reindex(s); S = V.S = s; if (s.P.map(p => p.o).join() !== own) V.dirty(); for (const id of [...V.arm]) if (!s.A.some(u => u.id === id && u.o === s.me)) V.arm.delete(id) } };
title(); const hot = window.claude?.hot; hot?.snapshot?.(() => started && S ? { s: pack() } : {}); const boot = d => { const s = d && d.s && unpack(d.s); if (s) begin(s) }; hot?.ready ? hot.ready(boot) : boot(hot?.data);
document.fonts?.load("800 40px 'M PLUS Rounded 1c'", 'ヨーロッパ').then(() => V.refont()).catch(() => { });
requestAnimationFrame(loop);
}
