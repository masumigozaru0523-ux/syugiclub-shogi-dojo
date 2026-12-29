// オンライン対戦（AI なし）：実戦タワーの中（iframe）で、タワーの通信を親の画面に頼んで使う。
// ・計算はホストのブラウザでする。ホストは状態（0.6 秒ごと）と出来事をみんなへ送る
// ・ほかの人の操作（編成・移動・外交…）はホストへ送り、ホストが同じ関数を実行する（自分の国の操作だけ受けつける）
// ・ほかの人の画面では、次の状態が届くまで部隊の移動だけを先に動かして見せる
(function () {
  const M = SIM, PV = M.PV, C0 = MAP.countries, $ = i => document.getElementById(i);
  const inTower = window.parent !== window;
  const post = (op, extra) => { try { window.parent.postMessage(Object.assign({ type: 'eu_net', op }, extra || {}), location.origin) } catch (e) { } };
  const E = window.EUON = {
    on: false, host: false, room: null, myName: '', me: '', lobbyRooms: [],
    hostName() { return this.room ? this.room.host : '' },
    leave() { post('leave'); stopHost(); this.on = false; this.host = false; this.room = null; location.replace(location.pathname + '?online=1') },
    predict
  };
  // ---------------- 操作をホストへ送る（ほかの人のとき） ----------------
  const ACT = ['train', 'build', 'research', 'justify', 'declare', 'peace', 'offerPeace', 'offerAlly', 'offerTrade', 'endTrade', 'doctrine', 'makeAlly', 'breakAlly', 'improve', 'aid', 'form', 'move', 'strike', 'joinWar', 'answer', 'setAuto', 'split', 'merge', 'halt', 'disband', 'bulk'];
  const ORIG = {}; for (const f of ACT) ORIG[f] = M[f];
  const RANDOM = new Set(['offerPeace', 'offerAlly', 'offerTrade']);           // 結果がホストで決まるもの（自分の画面では先に決めない）
  const ser = a => a && typeof a === 'object' && !Array.isArray(a) && a.id != null && a.o ? { _u: a.id } : a;
  for (const f of ACT) M[f] = function (S, ...args) {
    if (!(E.on && !E.host && S === window.__g.S)) return ORIG[f](S, ...args);
    post('cmd', { d: JSON.stringify({ f, a: args.map(ser) }) });
    if (RANDOM.has(f)) { const c = S.C[args[0]], need = f === 'offerAlly' ? 15 : 10; if (c.pp < need) return { ok: 0, m: '政治力が足りません(' + need + '必要)' }; c.pp -= need; return { ok: 1, m: '申し出を送りました。返事を待っています' } }
    try { return ORIG[f](S, ...args) } catch (e) { return { ok: 1, m: '' } }
  };
  // ホストで、ほかの人の操作を実行する
  function runCmd(from, n, raw) {
    const S = window.__g.S; if (!S || !from || !S.C[from] || !S.C[from].alive) return; let d; try { d = JSON.parse(raw) } catch (e) { return }
    if (!ACT.includes(d.f) || !Array.isArray(d.a)) return;
    const a = d.a.map(x => x && typeof x === 'object' && !Array.isArray(x) && x._u != null ? S.A.find(u => u.id === x._u) : x);
    if (d.f === 'move') { if (!a[0] || a[0].o !== from) return } else if (a[0] !== from) return;      // 自分の国の操作だけ
    let r = null; try { r = ORIG[d.f](S, ...a) } catch (e) { return }
    if (d.f === 'move' && r && r.ok) a[0].auto = 0;
    if (r && r.m && (RANDOM.has(d.f) || !r.ok)) sendEv([{ t: 'res', d: { to: from, ok: r.ok, m: r.m } }], n);
    stDirty = true;
  }
  // ---------------- 出来事：ホストで起きたら、みんなへ配る ----------------
  const H0 = window.__euH; let evQ = [], stDirty = false;
  const deliver = (t, d) => {
    const S = window.__g.S; if (!S) return; const me = S.me;
    if (t === 'res') { if (d.to === me && d.m) window.__g.toast(d.m, d.ok ? 'ok' : 'bad'); return }
    if (t === 'call' && d.x !== me) return;
    if (t === 'broke' && d.c !== me) return;
    if (t === 'sink' && d.u.o !== me) return; if (t === 'block' && S.P[d.i].o !== me) return;
    if (t === 'chat') { window.__g.note(d.n + '：' + d.s, ''); return }
    try { H0(t, d) } catch (e) { }
  };
  M.on((t, d) => {
    if (E.on && !E.host) return;                                // ほかの人の画面の先読みでは出来事を出さない
    deliver(t, d);
    if (E.on && E.host) { evQ.push({ t, d: strip(d) }); if (/^(take|war|peace|ally|dead|cap|form|join|unally)$/.test(t)) stDirty = true }
  });
  const strip = d => JSON.parse(JSON.stringify(d, (k, v) => k === 'x' || k === 'z' || k === 'sp' || k === 'ok' ? undefined : v));
  const sendEv = (list, to) => post('ev', { d: JSON.stringify(list), to });
  // ---------------- ホストの仕事 ----------------
  let hostT = null, evT = null;
  /* 状態は「変わった所だけ」送る。12 秒に 1 回と、頼まれたときは全部。番号 q がとんだら、受け手が全部を頼む（gap）
     P：土地（番号ごと）、A：部隊（id ごと。Ax は並び順）、C：国、K：そのほか */
  const rep = (k, v) => k === '_en' || k === '_al' || k === '_m' || k === 'hist' || k === 'x' || k === 'z' || k === 'sp' ? undefined : typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v;
  let snap = null, seq = 0, fullAt = 0, wantFull = true;
  function pack(S, full) {
    const J = v => JSON.stringify(v, rep), n = { P: S.P.map(J), A: new Map(S.A.map(u => [u.id, J(u)])), C: {}, K: {} }; for (const c in S.C) n.C[c] = J(S.C[c]);
    for (const k in S) if (k !== 'P' && k !== 'A' && k !== 'C' && rep(k, 0) !== undefined) { const j = J(S[k]); if (j !== undefined) n.K[k] = j }
    const o = full ? null : snap, out = [], dict = (name, a, b) => { const L = []; for (const k in a) if (!b || a[k] !== b[k]) L.push(JSON.stringify(k) + ':' + a[k]); if (L.length) out.push('"' + name + '":{' + L.join(',') + '}'); if (b) { const x = Object.keys(b).filter(k => !(k in a)); if (x.length) out.push('"' + name + 'x":' + JSON.stringify(x)) } };
    if (o) { const L = []; n.P.forEach((j, i) => { if (j !== o.P[i]) L.push('"' + i + '":' + j) }); if (L.length) out.push('"P":{' + L.join(',') + '}') } else out.push('"P":[' + n.P.join(',') + ']');
    { const L = []; n.A.forEach((j, id) => { if (!o || o.A.get(id) !== j) L.push(j) }); if (L.length) out.push('"A":[' + L.join(',') + ']'); if (!o || o.A.size !== n.A.size || [...n.A.keys()].some(id => !o.A.has(id))) out.push('"Ax":' + JSON.stringify([...n.A.keys()])) }
    dict('C', n.C, o && o.C); dict('K', n.K, o && o.K); snap = n; seq++; return '{"q":' + seq + ',"f":' + (o ? 0 : 1) + ',"spd":' + window.__g.speed + (out.length ? ',' + out.join(',') : '') + '}';
  }
  let base = null, bq = -1, gapAt = 0;
  function unpack(d) {
    if (d.f) base = { P: d.P, A: new Map((d.A || []).map(u => [u.id, u])), Ax: d.Ax || [], C: d.C || {}, K: d.K || {} };
    else {
      if (!base || d.q !== bq + 1) { base = null; if (Date.now() - gapAt > 1500) { gapAt = Date.now(); post('gap') } return null }
      for (const i in d.P || {}) base.P[i] = d.P[i]; for (const u of d.A || []) base.A.set(u.id, u); if (d.Ax) base.Ax = d.Ax;
      for (const n of ['C', 'K']) { Object.assign(base[n], d[n] || {}); for (const k of d[n + 'x'] || []) delete base[n][k] }
    }
    bq = d.q; if (d.Ax) { const s = new Set(d.Ax); for (const id of [...base.A.keys()]) if (!s.has(id)) base.A.delete(id) }
    return JSON.parse(JSON.stringify(Object.assign({}, base.K, { P: base.P, A: base.Ax.map(id => base.A.get(id)).filter(Boolean), C: base.C })));
  }
  function startHost() {
    stopHost(); E.host = true; let last = 0;
    wantFull = true; hostT = setInterval(() => { const S = window.__g.S; if (!S || !E.on || !E.host) return; const now = Date.now(); if ((stDirty && now - last > 250) || now - last > 600) { stDirty = false; last = now; const full = wantFull || now - fullAt > 12000; if (full) { fullAt = now; wantFull = false } post('st', { d: pack(S, full) }) } }, 150);
    evT = setInterval(() => { if (evQ.length) { sendEv(evQ.splice(0, 60)) } }, 200);
    bar();
  }
  function stopHost() { clearInterval(hostT); clearInterval(evT); hostT = evT = null }
  // ---------------- ほかの人：届いた状態に入れかえ・移動の先読み ----------------
  function onState(raw) {
    let d; try { d = JSON.parse(raw) } catch (e) { return }
    const s = unpack(d); if (s) { s.hist = window.__g.S && window.__g.S.H ? window.__g.S.hist || [] : [] } if (!s || !s.P || s.P.length !== M.N) return;
    const g = window.__g;
    if (!g.S || !g.S.H || !document.getElementById('hud') || $('hud').classList.contains('hide')) { s.me = E.me; M.reindex(s); g.begin(s); g.setSpeed(d.spd); closeLobby(); bar(); g.toast('オンライン対戦が始まりました。' + C0[E.me].n + 'を動かします', 'ok'); return }
    g.swap(s); g.setSpeed(d.spd);
  }
  function predict(dt) {
    const S = window.__g.S; if (!S) return; S.day += dt;
    for (const u of S.A) {
      if (!u.path || !u.path.length || u.rest > 0) continue; const nx = u.path[0], e = M.edge(u.p, nx, M.SH(u.t)); if (!e) continue;
      const nv = M.tl(S, u.o, 'nav'), sp = M.UNIT[u.t].sp * (e.sea ? .85 * (1 + (nv >= 1 ? .25 : 0) + (nv >= 3 ? .35 : 0)) : 1) * (S.P[nx].o === u.o ? 1.25 : M.atWar(S, u.o, S.P[nx].o) ? .75 : 1) / e.d;
      u.pr = Math.min(.97, u.pr + dt * sp);
    }
  }
  // ---------------- ゲームを始める（ホスト） ----------------
  function hostBegin(room) {
    const S = M.newGame(E.me, 2, 0); S.H = {}; for (const m of room.mem) if (m.c) S.H[m.c] = m.n;
    S.ally = {}; S.trade = {}; S.war = {}; S.mis = M.MISSION.length; for (const c in S.C) S.C[c].pp = S.H[c] ? 60 : 40; M.reindex(S);
    window.__g.begin(S); closeLobby(); startHost(); stDirty = true;
    window.__g.toast('オンライン対戦が始まりました。あなたがホストです（速さを決められます）', 'ok');
  }
  // ---------------- 親（タワー）から届くメッセージ ----------------
  addEventListener('message', e => {
    if (e.source !== window.parent || !e.data || e.data.type !== 'eu_net' || !e.data.m) return;
    const m = e.data.m;
    switch (m.type) {
      case 'eu_lobby': E.lobbyRooms = m.rooms || []; if (!E.room) drawLobby(); break;
      case 'eu_room': { if (m.room.you) E.myName = m.room.you; const same = JSON.stringify(E.room) === JSON.stringify(m.room); E.room = m.room; const wasHost = E.host; if (m.room.started) { E.on = true; E.host = m.room.host === E.myName; if (E.host && !hostT && window.__g.S && window.__g.S.H) startHost(); if (!E.host && wasHost) { stopHost(); window.__g.toast('ホストは ' + m.room.host + ' さんになりました') } } E.me = (m.room.mem.find(x => x.n === E.myName) || {}).c || E.me; if (!same) { drawLobby(); bar() } break }
      case 'eu_me': if (E.myName !== m.n) { E.myName = m.n; drawLobby() } break;
      case 'eu_err': lobMsg(m.why); try { window.__g.toast(m.why, 'bad') } catch (er) { } break;
      case 'eu_start': E.room = m.room; if (m.room.you) E.myName = m.room.you; E.on = true; E.me = (m.room.mem.find(x => x.n === E.myName) || {}).c; E.host = m.room.host === E.myName; if (E.host) hostBegin(m.room); else lobMsg('ホストが準備しています…'); break;
      case 'eu_st': if (E.on && !E.host) onState(m.d); break;
      case 'eu_ev': if (E.on && !E.host) { let L; try { L = JSON.parse(m.d) } catch (er) { L = [] } for (const x of L) deliver(x.t, x.d) } break;
      case 'eu_cmd': if (E.on && E.host) runCmd(m.from, m.n, m.d); break;
      case 'eu_need': if (E.host) { wantFull = true; stDirty = true } break;
      case 'eu_host': if (E.on && !(E.host && hostT)) { if (!window.__g.S) break; startHost(); window.__g.toast('ホストが抜けたので、あなたがホストになりました', 'ok') } break;
      case 'eu_left': if (E.on) window.__g.note(m.n + 'が抜けました（国はそのまま残ります）', 'x'); break;
      case 'eu_back': if (E.on) window.__g.note(m.n + 'がもどってきました', 'ok'); break;
      case 'eu_chat': deliver('chat', m); break;
    }
  });
  // ---------------- ロビーの画面 ----------------
  const st = document.createElement('style');
  st.textContent = `#eulob{position:fixed;inset:0;z-index:60;background:rgba(20,33,43,.55);display:flex;align-items:center;justify-content:center;padding:max(10px,env(safe-area-inset-top)) 10px 10px}
#eulob .w{width:min(760px,100%);max-height:100%;overflow:auto;padding:16px 18px;display:grid;gap:12px}
#eulob h2{margin:0;font:400 26px/1.2 'Dela Gothic One','Hiragino Mincho ProN',serif}#eulob p{margin:0;color:var(--sub)}
#eulob .rs{display:grid;gap:6px}#eulob .rs>div{display:flex;align-items:center;gap:10px;border:2px solid var(--line);border-radius:11px;padding:6px 6px 6px 12px}#eulob .rs b{flex:1}
#eulob .mem{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px}#eulob .mem>div{border:2px solid var(--ink);border-radius:11px;padding:6px 10px;display:flex;gap:8px;align-items:center}
#eulob .dot{width:22px;height:22px;border-radius:6px;border:2px solid var(--ink);flex:none}#eulob .off{opacity:.45}
#eulob .cl{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px;max-height:34vh;overflow:auto}#eulob .cl button{display:flex;align-items:center;gap:7px;text-align:left;border:2px solid var(--line);border-radius:10px;padding:6px 8px;min-height:44px;background:#fff}#eulob .cl button[aria-pressed=true]{border-color:var(--ink);background:var(--yel)}#eulob .cl button[disabled]{opacity:.4}
#eulob input{height:44px;border:2.5px solid var(--ink);border-radius:11px;padding:0 12px;font-size:16px;width:7.5em;background:var(--pale)}
#eulob .msg{color:#c22a1e;min-height:1.2em}#eubar{position:fixed;left:10px;top:max(66px,calc(env(safe-area-inset-top) + 66px));z-index:4;pointer-events:none;opacity:.92;background:var(--ink);color:#fff;border-radius:10px;padding:4px 10px;font-size:13px;max-width:60vw}body:has(#veil:not(.hide)) #eubar{visibility:hidden}`;
  document.head.appendChild(st);
  let lob = null, q = '', msgT = '';
  const lobMsg = s => { msgT = s || ''; const e = lob && lob.querySelector('.msg'); if (e) e.textContent = msgT };
  function openLobby() {
    if (!inTower) { alert('オンライン対戦は、雲椿庭園の「アミューズメント」から開いてください'); return }
    if (!lob) { lob = document.createElement('div'); lob.id = 'eulob'; document.body.appendChild(lob) }
    post('hello'); post('lobby', { on: 1 }); drawLobby();
  }
  function closeLobby() { if (lob) { lob.remove(); lob = null; post('lobby', { on: 0 }) } }
  E.openLobby = openLobby;
  const dot = c => `<i class="dot" style="background:${c && C0[c] ? C0[c].col : '#fff'}"></i>`;
  function drawLobby() {
    if (!lob) return; const R = E.room, k = JSON.stringify([R, E.lobbyRooms, E.myName, q, msgT]); if (lob.__k === k && lob.firstChild) return; lob.__k = k; const sc = lob.querySelector('.cl'), top = sc ? sc.scrollTop : 0, i0 = lob.querySelector('#eucode'), v0 = i0 ? i0.value : '', f0 = i0 && document.activeElement === i0; drawLobby2(R); const i1 = lob.querySelector('#eucode'); if (i1 && v0) i1.value = v0; if (i1 && f0) { i1.focus(); try { i1.setSelectionRange(v0.length, v0.length) } catch (e) { } } const sc2 = lob.querySelector('.cl'); if (sc2) sc2.scrollTop = top;
  }
  function drawLobby2(R) {
    if (!R) {
      lob.innerHTML = `<div class="w box"><h2>オンライン対戦（AIなし）</h2>
        <p>2〜8 人で、それぞれ国を 1 つ動かします。ほかの国は自分からは動きません（攻めてこない）。世界の半分か 12 の拠点を手に入れた人の勝ち。</p>
        <div class="row"><button class="b g" data-a="make1">公開の部屋を作る</button><button class="b" data-a="make0">番号だけの部屋を作る</button></div>
        <div class="row" style="align-items:center"><input id="eucode" inputmode="numeric" maxlength="4" placeholder="番号 4 けた" aria-label="部屋の番号"><button class="b u" data-a="join">番号で入る</button><button class="b" data-a="back">ひとりで遊ぶ</button></div>
        <div class="msg">${msgT}</div>
        <b>開いている部屋</b><div class="rs">${E.lobbyRooms.length ? E.lobbyRooms.map(r => `<div><b>${esc(r.host)} の部屋 <small>（${r.code}・${r.n}人${r.started ? '・対戦中' : ''}）</small></b><button class="b ${r.started ? '' : 'g'}" data-a="j" data-c="${r.code}">${r.started ? 'もどる' : '入る'}</button></div>`).join('') : '<p>今は公開の部屋がありません。部屋を作って、友だちに番号を教えましょう。</p>'}</div></div>`;
      return;
    }
    const meM = R.mem.find(x => x.n === E.myName) || {}, taken = new Set(R.mem.filter(x => x.c && x !== meM).map(x => x.c));
    const ks = Object.keys(C0).filter(c => !q || C0[c].n.includes(q)).sort((a, b) => C0[b].pop * C0[b].rich - C0[a].pop * C0[a].rich);
    const ready = R.mem.filter(x => x.on).length >= 2 && R.mem.filter(x => x.on).every(x => x.c);
    lob.innerHTML = `<div class="w box"><h2>部屋 ${R.code}</h2><p>${R.pub ? '公開の部屋：オンライン対戦の一覧に出ます。' : '番号だけの部屋：番号を教えた人だけが入れます。'}ホストは ${esc(R.host)} さん。${R.started ? '対戦中です。' : ''}</p>
      <div class="mem">${R.mem.map(x => `<div class="${x.on ? '' : 'off'}">${dot(x.c)}<span><b>${esc(x.n)}</b>${x.n === R.host ? ' 👑' : ''}<br><small>${x.c ? C0[x.c].n : '国をえらんでいます'}</small></span></div>`).join('')}</div>
      ${R.started ? '' : `<b>国をえらぶ（同じ国はえらべません）</b><input id="euq" placeholder="国を名前で検索" style="width:100%" value="${esc(q)}"><div class="cl">${ks.map(c => `<button data-a="pick" data-c="${c}" aria-pressed="${meM.c === c}" ${taken.has(c) ? 'disabled' : ''}>${dot(c)}<span>${C0[c].n}</span></button>`).join('')}</div>`}
      <div class="msg">${msgT}</div>
      <div class="row">${R.host === E.myName && !R.started ? `<button class="b g" data-a="start" ${ready ? '' : 'disabled'}>対戦をはじめる</button>` : R.started ? '' : '<p>ホストが始めるのを待っています…</p>'}<button class="b" data-a="leave">部屋を出る</button></div></div>`;
    const qi = lob.querySelector('#euq'); if (qi) qi.oninput = () => { q = qi.value.trim(); const pos = qi.selectionStart; drawLobby(); const n = lob.querySelector('#euq'); n.focus(); n.setSelectionRange(pos, pos) };
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  document.addEventListener('click', e => {
    const b = e.target.closest('#eulob [data-a]'); if (!b) return; const a = b.dataset.a; msgT = '';
    if (!E.myName && a !== 'back') return lobMsg('つないでいます…少し待ってから押してください');
    if (a === 'make1' || a === 'make0') post('make', { pub: a === 'make1' ? 1 : 0 });
    else if (a === 'join') { const v = (lob.querySelector('#eucode').value || '').replace(/\D/g, ''); if (v.length !== 4) return lobMsg('番号は 4 けたです'); post('join', { code: v }) }
    else if (a === 'j') post('join', { code: b.dataset.c });
    else if (a === 'back') { closeLobby() }
    else if (a === 'pick') post('pick', { c: b.dataset.c });
    else if (a === 'start') post('start');
    else if (a === 'leave') { post('leave'); E.room = null; drawLobby() }
  });
  // 対戦中の小さな表示（だれがどの国か）
  function bar() {
    let b = $('eubar'); if (!E.on || !E.room) { if (b) b.remove(); return }
    if (!b) { b = document.createElement('div'); b.id = 'eubar'; document.body.appendChild(b) }
    b.innerHTML = 'オンライン：' + E.room.mem.map(x => `${esc(x.n)}${x.n === E.room.host ? '👑' : ''}=${x.c ? C0[x.c].n : '?'}${x.on ? '' : '（不在）'}`).join('　');
  }
  // スタート画面に「オンライン対戦」ボタン
  const go = $('go'); if (go) { const btn = document.createElement('button'); btn.className = 'b u'; btn.id = 'euonline'; btn.textContent = '🌐 オンライン対戦（AIなし）'; btn.onclick = openLobby; go.appendChild(btn); if (!inTower) btn.title = 'タワーの中で使えます' }
  if (/[?&]online=1/.test(location.search)) setTimeout(openLobby, 300);
  setInterval(() => { if (!inTower) return; if (E.room) post('hello', { code: E.room.code, you: E.myName, re: E.room.started ? { host: E.room.host, mem: E.room.mem.map(x => ({ n: x.n, c: x.c })) } : undefined }); else if (lob && !E.myName) { post('hello'); post('lobby', { on: 1 }) } }, 2000);
})();
