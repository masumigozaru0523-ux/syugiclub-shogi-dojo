"""虎カートを「ゲームセンターの筐体モード」で動くように書きかえる（?arcade=1 のときだけ有効。単体で開いたときは今までどおり）"""
import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()


def rep(a, b, cnt=1):
    global s
    n = s.count(a)
    assert n == cnt, (n, a[:80])
    s = s.replace(a, b)


# ---------- 見た目（クレジット表示・コンティニュー画面・セレクトの残り時間） ----------
rep('</style>', '''
/* ---------- arcade（実戦タワーの筐体モード） ---------- */
#arcCr{position:fixed;right:12px;bottom:8px;z-index:60;font:900 15px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em;color:#ffe14a;text-shadow:0 0 6px #ff9a00,0 2px 0 #000;pointer-events:none;display:none}
body.arc #arcCr{display:block}
#arcSel{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:70;font:900 14px/1 ui-monospace,Menlo,monospace;letter-spacing:.18em;color:#fff;background:#000a;border:2px solid #ffd84a;border-radius:20px;padding:6px 14px;display:none}
#arcSel b{color:#ffd84a;font-size:18px;margin-left:6px}
#arcTk{position:absolute;left:6vw;bottom:calc(9vh + 74px + env(safe-area-inset-bottom,0px));z-index:3;font-size:13px;font-weight:800;letter-spacing:.06em;color:#fff;opacity:.9;text-shadow:0 2px 4px #000;min-height:1.4em}
#arcTk b{color:#ffd84a}
body.arc #title .tap{font-family:ui-monospace,Menlo,Consolas,monospace;letter-spacing:.2em}
body.arc #title .tap.ins{color:#ff5a7a;animation:arcBl 1s steps(2) infinite}
@keyframes arcBl{50%{opacity:0}}
#arcCt{position:fixed;inset:0;z-index:95;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(ellipse at 50% 45%,#2a0a3acc,#000e 70%);text-align:center}
#arcCt.on{display:flex}
#arcCt h1{margin:0;font:900 italic min(13vw,72px)/1 var(--font);letter-spacing:.04em;color:#ffd84a;text-shadow:0 0 18px #ff8a00,0 4px 0 #6a2a00}
#arcCt .n{font:900 min(26vw,150px)/1 ui-monospace,Menlo,monospace;color:#fff;text-shadow:0 0 24px #4fe3ff}
#arcCt p{margin:0;font-size:15px;font-weight:800;opacity:.92}
#arcCt .bb{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
#arcCt button{font:900 16px var(--font);padding:12px 20px;border-radius:14px;border:3px solid #fff8;background:#ffffff1a;color:#fff}
#arcCt button.g{background:linear-gradient(#ffe46a,#ff9a1a);color:#3a1600;border-color:#fff}
#arcCt.over h1{color:#ff5a7a;text-shadow:0 0 18px #ff2a5a,0 4px 0 #4a0010}
.arcPrize{display:inline-block;margin-top:4px;padding:4px 12px;border-radius:12px;background:linear-gradient(#ffe46a,#ff9a1a);color:#3a1600;font-weight:900}
</style>''')

rep('<div id="err"></div>', '<div id="err"></div><div id="arcCr"></div><div id="arcSel">SELECT<b>60</b></div><div id="arcCt"><h1>CONTINUE?</h1><div class="n">10</div><p class="m"></p><div class="bb"></div></div>')

# ---------- 筐体モードの本体（親ページとのやりとり） ----------
rep("const $ = id => document.getElementById(id);", r"""const $ = id => document.getElementById(id);
/* ---- arcade：実戦タワーの筐体の中で動くとき（コイン＝クレジット、レース結果で実戦タワーのコインがもらえる） ---- */
const ARC = (() => { let on = false; try { on = new URLSearchParams(location.search).has('arcade') } catch (e) { } const host = on && window.parent !== window; return { on, host, cr: on && !host ? 99 : 0, price: 20, paid: 0, selT: 0, ct: null } })();
const arcPost = m => { if (ARC.host) try { parent.postMessage(Object.assign({ yg: 'kart' }, m), '*') } catch (e) { } };
function arcUI() {
  const c = document.getElementById('arcCr'); if (c) c.textContent = ARC.host ? `CREDIT ${ARC.cr}　1PLAY 🪙${ARC.price}` : 'FREE PLAY';
  const t = document.querySelector('#title .tap'); if (t && ARC.on) { const ins = ARC.cr <= 0; t.textContent = ins ? 'INSERT COIN' : '▶ PRESS START'; t.classList.toggle('ins', ins) }
}
/* クレジットを1つ使う（使えたら true） */
function arcUse() { if (!ARC.on) return true; if (ARC.cr <= 0) return false; ARC.cr--; if (ARC.host) arcPost({ t: 'use' }); arcUI(); return true }
const arcInsert = () => arcPost({ t: 'insert' });
if (ARC.on) {
  addEventListener('message', e => { const d = e.data; if (!d || d.yg !== 'club') return; if (d.t === 'credits') { ARC.cr = d.n | 0; arcUI(); if (ARC.ct && ARC.cr > 0) ARC.ct.ok() } if (d.t === 'start' && typeof arcTitleGo === 'function') arcTitleGo() });
  addEventListener('keydown', e => { if (e.code === 'Digit5' || e.code === 'Numpad5') arcInsert() });
}
""")

# ---------- タイトル：INSERT COIN / PRESS START ----------
rep("""    setTimeout(() => {
      $('load').classList.add('off'); const t = $('title'); t.classList.remove('hide'); G.ui = 'title';
      const go = e => { if (G.ui != 'title') return; e.preventDefault(); auInit(); SFX('ok'); t.classList.add('hide'); t.removeEventListener('pointerdown', go); removeEventListener('keydown', go); MUS.start(TR.st.music); scrClass() };
      t.addEventListener('pointerdown', go); addEventListener('keydown', go);
    }, 350);""", """    setTimeout(() => { $('load').classList.add('off'); showTitle(); arcPost({ t: 'ready' }) }, 350);""")

rep("function boot() {", r"""let arcTitleGo = null;
function showTitle() {
  const t = $('title'); t.classList.remove('hide'); G.ui = 'title'; arcUI();
  if (ARC.on && !$('arcTk')) { const k = document.createElement('div'); k.id = 'arcTk'; t.appendChild(k) }
  let tk = 0; const tick = setInterval(() => { if (G.ui != 'title') { clearInterval(tick); return } const k = $('arcTk'); if (!k) return; const L = STAGES.filter(s => BEST[s.key]); k.innerHTML = L.length ? (s => `🏁 ベストタイム　${s.emo} ${s.name}　<b>${fmt(BEST[s.key])}</b>`)(L[tk++ % L.length]) : '🏁 8コース・3クラス　1位をめざそう！' }, 2600);
  const go = e => {
    if (G.ui != 'title') return;
    if (ARC.on) {
      if (e && e.type == 'keydown' && !['Enter', 'Space', 'Digit1', 'Numpad1', 'NumpadEnter'].includes(e.code)) return;
      if (!arcUse()) { arcPost({ t: 'need' }); SFX('click'); const tp = t.querySelector('.tap'); tp && tp.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 300 }); return }
      ARC.paid = 1; ARC.selT = 90;
    }
    e && e.preventDefault && e.preventDefault(); auInit(); SFX('ok'); t.classList.add('hide'); t.removeEventListener('pointerdown', go); removeEventListener('keydown', go); arcTitleGo = null; MUS.start(TR.st.music); scrClass()
  };
  arcTitleGo = () => go(null);
  t.addEventListener('pointerdown', go); addEventListener('keydown', go);
}
/* コンティニュー（クレジットが無いまま次のレースへ進もうとしたとき） */
function arcContinue(fn) {
  const el = $('arcCt'); let n = 10; el.className = 'on'; el.querySelector('h1').textContent = 'CONTINUE?';
  el.querySelector('.m').innerHTML = `コインを入れると続きから遊べます（1PLAY 🪙${ARC.price}）`;
  el.querySelector('.bb').innerHTML = `<button class='g' data-c='ins'>🪙 コインを入れる</button><button data-c='no'>やめる</button>`;
  const nEl = el.querySelector('.n'); nEl.textContent = n;
  const end = () => { clearInterval(iv); ARC.ct = null; el.onclick = null };
  const over = () => { end(); el.className = 'on over'; el.querySelector('h1').textContent = 'GAME OVER'; nEl.textContent = ''; el.querySelector('.m').textContent = 'あそんでくれてありがとう！'; el.querySelector('.bb').innerHTML = ''; SFX('fin'); setTimeout(() => { el.className = ''; G.paused = false; toMenu() }, 2200) };
  const iv = setInterval(() => { n--; nEl.textContent = n; SFX('click'); if (n <= 0) over() }, 1000);
  ARC.ct = { ok: () => { if (!arcUse()) return; end(); el.className = ''; ARC.paid = 1; SFX('ok'); fn() } };
  el.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; if (b.dataset.c == 'ins') arcInsert(); else over() };
  arcPost({ t: 'need' });
}
/* セレクト画面の残り時間（ゲームセンターと同じく、時間が来たら今の選択でスタート） */
setInterval(() => {
  const el = $('arcSel'); if (!el) return; const sel = ARC.on && ARC.paid && ['class', 'cup', 'gar'].includes(G.ui);
  el.style.display = sel ? 'block' : 'none'; if (!sel) return;
  ARC.selT--; el.querySelector('b').textContent = Math.max(0, ARC.selT);
  if (ARC.selT <= 0) { const b = $('buy'); if (b) b.remove(); beginGP() }
}, 1000);
function boot() {
  if (ARC.on) { document.body.classList.add('arc'); arcUI() }""")

# ---------- メニューへ戻る → 筐体モードではタイトル（INSERT COIN）へ ----------
rep("showLoading(() => { startAttract(); MUS.start(TR.st.music); scrClass() }) }",
    "ARC.paid = 0; showLoading(() => { startAttract(); MUS.start(TR.st.music); if (ARC.on) { menuHide(); showTitle() } else scrClass() }) }")

# ---------- レース開始にはクレジットが1つ要る ----------
rep("function startRaceUI(si) {\n  menuHide();",
    "function startRaceUI(si) {\n  if (ARC.on && !ARC.paid) { if (!arcUse()) { menuHide(); if (G.state == 'race' || G.state == 'count') G.paused = true; arcContinue(() => { G.paused = false; startRaceUI(si) }); return } ARC.paid = 1 }\n  ARC.paid = 0; menuHide();")

# ---------- 結果：順位に応じて実戦タワーのコイン ----------
rep("  const more = G.cupK < G.cupList.length - 1;\n  const EM = ['🐯'",
    """  let prize = 0; if (ARC.on) { const ccM = G.cc >= 150 ? 1.5 : G.cc <= 50 ? .5 : 1; prize = Math.round(([40, 25, 15, 8, 4, 2, 0, 0][rank - 1] || 0) * ccM + Math.floor(G.pl.coins / 2)); arcPost({ t: 'result', rank, prize, time: G.pl.fin ? G.pl.finT : 0, course: TR.st.name, key: TR.st.key, cc: G.cc, best: !!nb }) }
  const more = G.cupK < G.cupList.length - 1;
  const EM = ['🐯'""")
rep("""（所持 ${WL.pts}pt）${TYPES.some((t, i) => !owned(i) && t.price <= WL.pts) ? '<br>🛒 新しいマシンが買えるよ！' : ''}</p>""",
    """（所持 ${WL.pts}pt）${TYPES.some((t, i) => !owned(i) && t.price <= WL.pts) ? '<br>🛒 新しいマシンが買えるよ！' : ''}${ARC.host ? `<br><span class='arcPrize'>🎰 実戦タワーのコイン +${prize}枚</span>` : ''}${ARC.on && more && ARC.cr <= 0 ? '<br><small>次のレースにはコインが必要です</small>' : ''}</p>""")
rep("if (me <= 3) { const bonus = [0, 500, 300, 150][me]; WL.pts += bonus; saveWl(); confetti(me) }",
    "if (me <= 3) { const bonus = [0, 500, 300, 150][me]; WL.pts += bonus; saveWl(); confetti(me) }\n  const cbonus = ARC.on && me <= 3 ? Math.round([0, 60, 30, 15][me] * (G.cc >= 150 ? 1.5 : G.cc <= 50 ? .5 : 1)) : 0; if (cbonus) arcPost({ t: 'bonus', n: cbonus, rank: me, cup: CUPS[G.cupI].n });")
rep("""  ${me <= 3 ? `<p style='text-align:center'>🎁 表彰ボーナス <span class='pts'>+${[0, 500, 300, 150][me]}pt</span></p>` : ''}""",
    """  ${me <= 3 ? `<p style='text-align:center'>🎁 表彰ボーナス <span class='pts'>+${[0, 500, 300, 150][me]}pt</span>${ARC.host ? `<br><span class='arcPrize'>🎰 実戦タワーのコイン +${cbonus}枚</span>` : ''}</p>` : ''}""")

# ================= オンライン対戦（ほかのプレイヤーのカートを同じコースに走らせる） =================
rep("addEventListener('blur', () => { for (const k in KEY) KEY[k] = 0; if (G.state == 'race') togglePause(true) });",
    "addEventListener('blur', () => { for (const k in KEY) KEY[k] = 0; if (G.state == 'race' && !G.net) togglePause(true) });")
rep("  const pSlot = G.attract ? 3 : 7; // player starts at back",
    "  const pSlot = G.attract ? 3 : G.net ? 7 - G.net.me : 7; // player starts at back（オンラインは席順）")
rep("if (ci == 0) k.name = 'トラ' }",
    "if (ci == 0) k.name = 'トラ'; if (G.net && !G.attract) { const rp = G.net.players.find(p => p.seat != G.net.me && 7 - p.seat == s); if (rp && rp.bot) { k.name = rp.name; k.botSeat = rp.seat; G.net.bk[rp.seat] = k; netTag(k) } else if (rp) { k.remote = true; k.seat = rp.seat; k.name = rp.name; G.net.k[rp.seat] = k; netTag(k) } } }")
rep("  for (const k of G.karts) { const ki = k.isP ? (G.state == 'fin' || G.auto ? aiInput(k, dt) : inp) : aiInput(k, dt);",
    "  for (const k of G.karts) { if (k.remote) { netKart(k, dt); continue } const ki = k.isP ? (G.state == 'fin' || G.auto ? aiInput(k, dt) : inp) : aiInput(k, dt);")
rep("  else if (G.state == 'count') { stepCount(dt, inp); for (const k of G.karts) { stepKart(",
    "  else if (G.state == 'count') { if (!G.net || G.net.go) stepCount(dt, inp); for (const k of G.karts) { if (k.remote) { netKart(k, dt); syncKart(k, dt); continue } stepKart(")
rep("$('hud').classList.remove('hide'); setRacing(true); document.body.classList.remove('racing') });",
    "$('hud').classList.remove('hide'); setRacing(true); document.body.classList.remove('racing'); if (G.net) netReady() });")
rep("  if (G.state == 'race' || G.state == 'fin' || G.state == 'count' && G.cd > CD0) hud();",
    "  if (G.state == 'race' || G.state == 'fin' || G.state == 'count' && G.cd > CD0) hud();\n  if (G.net) netTick();")
rep("  let prize = 0; if (ARC.on) {", "  if (G.net) netFinal(rank); let prize = 0; if (ARC.on && !G.net) {")
rep("${ARC.host ? `<br><span class='arcPrize'>🎰 実戦タワーのコイン +${prize}枚</span>` : ''}",
    "${ARC.host && !G.net ? `<br><span class='arcPrize'>🎰 実戦タワーのコイン +${prize}枚</span>` : ''}${G.net ? `<br><span class='arcPrize'>🌐 オンライン対戦：みんなのゴールを待っています</span>` : ''}")
rep("function toMenu() { G.attract = true;", "function toMenu() { if (G.net) { G.net = null; arcPost({ t: 'netend' }) } G.attract = true;")
rep("let arcTitleGo = null;", r"""let arcTitleGo = null;
/* ---- オンライン対戦（親ページ経由でサーバーとやりとり） ---- */
const netSend = d => arcPost({ t: 'net', d });
function netStart(d) {
  const L = [0, 1, 2, 3, 4, 5, 6, 7].filter(i => STAGES[i]), si = L[(d.seed >>> 3) % L.length];
  const hum = d.players.filter(p => !p.bot);
  G.net = { me: d.me, players: d.players, go: false, ready: {}, gone: {}, last: {}, k: {}, bk: {}, bsent: {}, host: Math.min(...hum.map(p => p.seat)), sentT: 0, readyAt: 0 };
  d.players.forEach(p => { if (p.bot) G.net.ready[p.seat] = 1 });
  ARC.paid = 1; G.cc = 100; G.mode = 'one'; G.cupList = [si]; G.cupK = 0; G.cupPts = null;
  const ct = $('arcCt'); if (ct) ct.className = ''; ARC.ct = null;
  if (G.paused) G.paused = false; $('title').classList.add('hide'); arcTitleGo = null; auInit();
  startRaceUI(si);
}
function netReady() { const N = G.net; N.ready[N.me] = 1; N.readyAt = performance.now(); netSend({ k: 'rdy' }); netCheckGo(); pop('みんなのじゅんびを待っています…', '#4fe3ff', 'small') }
function netCheckGo() {
  const N = G.net; if (!N || N.go || N.me !== N.host) return;
  const all = N.players.every(p => N.ready[p.seat] || N.gone[p.seat]);
  if (all || (N.readyAt && performance.now() - N.readyAt > 15000)) { N.go = true; netSend({ k: 'go' }) }
}
function netRecv(from, d) {
  const N = G.net; if (!N || !d) return;
  if (d.k === 'p') N.last[from] = d;
  else if (d.k === 'rdy') { N.ready[from] = 1; netCheckGo() }
  else if (d.k === 'go') N.go = true;
}
function netLeft(seat) { const N = G.net; if (!N) return; N.gone[seat] = 1; if (seat === N.host) N.host = Math.min(...N.players.filter(p => !N.gone[p.seat]).map(p => p.seat)); netCheckGo(); const k = N.k[seat]; if (k && k.tag) k.tag.material.opacity = .35 }
/* 名札（頭の上） */
/* 名札：顔写真（届いていれば）＋名前 */
function drawTag(k, img) {
  const c = k.tagCv, x = c.getContext('2d'); x.clearRect(0, 0, 320, 96);
  x.fillStyle = 'rgba(10,6,30,.8)'; x.beginPath(); x.roundRect ? x.roundRect(4, 8, 312, 80, 40) : x.rect(4, 8, 312, 80); x.fill(); x.strokeStyle = k.botSeat != null ? '#9aa' : '#4fe3ff'; x.lineWidth = 5; x.stroke();
  let tx = 160;
  if (img) { x.save(); x.beginPath(); x.arc(48, 48, 36, 0, Math.PI * 2); x.clip(); x.fillStyle = '#1a1430'; x.fillRect(12, 12, 72, 72); x.drawImage(img, 12, 12, 72, 72); x.restore(); x.beginPath(); x.arc(48, 48, 36, 0, Math.PI * 2); x.stroke(); tx = 196 }
  x.font = '900 32px ' + getComputedStyle(document.body).fontFamily; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((img ? '' : k.botSeat != null ? '🤖 ' : '🌐 ') + k.name.slice(0, 8), tx, 50);
  k.tag.material.map.needsUpdate = true;
}
function netTag(k) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 96; k.tagCv = c;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); sp.scale.set(5.4, 1.62, 1); sp.position.y = 4.4; sp.renderOrder = 10; k.mesh.add(sp); k.tag = sp;
  const seat = k.botSeat != null ? k.botSeat : k.seat; drawTag(k, G.net && G.net.faceImg && G.net.faceImg[seat]);
}
function netFace(seat, url) {
  const N = G.net; if (!N) return; const im = new Image();
  im.onload = () => { if (!G.net) return; (N.faceImg || (N.faceImg = {}))[seat] = im; const k = N.k[seat] || N.bk[seat]; if (k && k.tag) drawTag(k, im) };
  im.src = url;
}
/* ほかのプレイヤーのカート：届いた位置へなめらかに寄せる */
function netKart(k, dt) {
  const s = G.net && G.net.last[k.seat]; if (!s) { k.v = 0; return }
  const f = 1 - Math.exp(-10 * dt), ex = .1;   // 少し先読みして遅れを減らす
  const tx = s.x + Math.sin(s.a) * s.v * ex, tz = s.z + Math.cos(s.a) * s.v * ex;
  if (Math.hypot(tx - k.x, tz - k.z) > 30) { k.x = tx; k.z = tz; k.y = s.y } else { k.x += (tx - k.x) * f; k.z += (tz - k.z) * f; k.y += (s.y - k.y) * f }
  k.a += angW(s.a - k.a) * f; k.ma = k.a; k.v = s.v; k.idx = s.i | 0; k.pos = s.i; k.prog = s.pg; k.lap = s.l; k.fin = !!s.f; k.finT = s.ft || 0;
  k.drift = s.d || 0; k.air = !!s.air; k.spin = s.sp ? .3 : 0; k.boost = s.b ? .2 : 0; k.steer = s.st || 0;
}
const r2 = v => Math.round(v * 100) / 100;
function netTick() {
  const N = G.net, k = G.pl; if (!N || !k) return; netCheckGo();
  const now = performance.now(); if (now - N.sentT < 100) return; N.sentT = now;
  if (!(G.state == 'race' || G.state == 'count' || G.state == 'fin')) return;
  netSend({ k: 'p', x: r2(k.x), y: r2(k.y), z: r2(k.z), a: r2(k.a), v: r2(k.v), i: k.idx, pg: r2(k.prog), l: k.lap, f: k.fin ? 1 : 0, ft: k.fin ? r2(k.finT) : 0, d: k.drift || 0, air: k.air ? 1 : 0, sp: k.spin > 0 ? 1 : 0, b: k.boost > 0 ? 1 : 0, st: r2(k.steer || 0) });
  if (!N.sc || now - N.sc > 1000) { N.sc = now; if (!k.fin) arcPost({ t: 'netscore', v: Math.max(0, k.prog), txt: 'LAP ' + Math.max(1, Math.min(G.laps, k.lap + 1)) + '/' + G.laps, done: false });
    /* ボットのカート：部屋主の端末が代わりに順位を送る */
    if (N.me === N.host) for (const seat in N.bk) { const b = N.bk[seat]; if (N.bsent[seat]) continue; if (b.fin) { N.bsent[seat] = 1; arcPost({ t: 'netscore', as: +seat, v: 1e6 - b.finT * 100, txt: fmt(b.finT), done: true }) } else arcPost({ t: 'netscore', as: +seat, v: Math.max(0, b.prog), txt: 'LAP ' + Math.max(1, Math.min(G.laps, b.lap + 1)) + '/' + G.laps, done: false }) } }
}
function netFinal(rank) { const N = G.net, k = G.pl; arcPost({ t: 'netscore', v: k.fin ? 1e6 - k.finT * 100 : Math.max(0, k.prog), txt: k.fin ? fmt(k.finT) : 'リタイア', done: true });
  /* 結果画面の時点でまだ走っているボットは、結果表の見込みタイムで確定 */
  if (N && N.me === N.host) for (const seat in N.bk) { if (N.bsent[seat]) continue; const b = N.bk[seat], r = (G.results || []).find(x => x.k === b); const t = b.fin ? b.finT : r && r.t ? r.t : 0; N.bsent[seat] = 1; arcPost({ t: 'netscore', as: +seat, v: t ? 1e6 - t * 100 : Math.max(0, b.prog), txt: t ? fmt(t) : 'リタイア', done: true }) } }
""")
rep("if (d.t === 'start' && typeof arcTitleGo === 'function') arcTitleGo() });",
    "if (d.t === 'start' && typeof arcTitleGo === 'function') arcTitleGo(); if (d.t === 'online') netStart(d); if (d.t === 'net') netRecv(d.from, d.d); if (d.t === 'netleft') netLeft(d.seat); if (d.t === 'netface') netFace(d.seat, d.img) });")
# 親ページから中身を確かめられるように
rep("window.__mk3 = { G,", "window.__mk3 = { ARC, arcUI, showTitle, G,")
open(dst, 'w', encoding='utf-8').write(s)
print('ok', len(s))
