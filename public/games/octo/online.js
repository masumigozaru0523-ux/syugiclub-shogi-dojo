// オンライン協力(最大4人)。タワーの中で開いたときだけ使える。
// ホスト: 部屋を作り、ステージを選んで始める。島の動きはホストが計算して配る。
// ゲスト: 合言葉で入り、ホストが始めると自動で同じステージに入る。足りない席はCPUの仲間。
export function setupOnline(A) {
  const $ = A.$;
  if (window.parent === window) return null;
  const qs = new URLSearchParams(location.search);
  const name = (qs.get('n') || '').trim().slice(0, 10) || 'プレイヤー' + (10 + Math.random() * 89 | 0);
  const S = { turf: false, id: null, code: '', role: null, mem: new Map(), seats: {}, run: 0, myRun: 0, hostId: null, st: 'lobby', stage: 0, level: 0, lob: null, loading: false, playing: false };
  const box = $('online'); box.hidden = false;
  const send = (op, o = {}) => parent.postMessage({ type: 'pr_net', op, ...o }, location.origin);
  const setP = o => { let p = JSON.stringify(o);
    while (p.length > 63500 && o.g?.ev?.length > 1) { o.g.ev = o.g.ev.slice(0, o.g.ev.length >> 1); p = JSON.stringify(o); }   // 大きすぎたら出来事を次回へ回す
    if (p.length > 63500 && o.g) { delete o.g.i; p = JSON.stringify(o); }
    if (p.length > 63500) { console.warn('octo: presence too big', p.length); return; } send('set', { p }); };
  const msg = t => { $('onMsg').textContent = t; };
  const guests = () => [...S.mem.entries()].filter(([, m]) => m.k === 'g');
  const lob = () => ({ st: S.st, run: S.run, stage: S.stage, level: S.level, turf: S.turf, seats: S.seats, list: [name, ...guests().map(([, m]) => m.n)] });
  const pushLobby = () => { if (S.role === 'host' && S.id) setP({ k: 'h', n: name, lob: lob() }); };
  const guestP = extra => ({ k: 'g', n: name, run: S.myRun, ...extra });

  // 部屋に入る頼みには必ず1つ返事が来る(順番どおり)。最後の頼みへの返事だけを使う
  let pendT = 0, tries = 0, out = 0;
  function sendJoin() { out++; send('join', { g: 'octo-' + S.code, create: S.role === 'host' ? 1 : 0 }); clearTimeout(pendT); pendT = setTimeout(() => { if (S.id || !S.role) return; out = 0; if (++tries < 4) sendJoin(); else { reset(); msg('つながりませんでした。もう一度ためしてください'); } }, 9000); }
  function reset() { clearTimeout(pendT); S.id = null; S.role = null; S.code = ''; S.mem.clear(); S.seats = {}; S.hostId = null; S.lob = null; S.st = 'lobby'; A.game.net.cfg = null; A.game.net.send = null; A.game.net.sendIn = null; render(); }
  function create() { S.role = 'host'; S.code = String(1000 + Math.random() * 9000 | 0); S.st = 'lobby'; S.seats = {}; msg('部屋を作っています…'); tries = 0; sendJoin(); render(); }
  function join(code) { if (!/^\d{4}$/.test(code)) { msg('合言葉は4けたの数字です'); return; } S.role = 'guest'; S.code = code; msg('部屋に入っています…'); tries = 0; sendJoin(); render(); }
  function leaveRoom() { if (S.playing) A.leave(true); send('leave'); reset(); msg('部屋を出ました'); }

  async function guestFollow() {
    const L = S.lob; if (!L || S.role !== 'guest' || S.loading) return;
    const seat = L.seats?.[S.id];
    if (L.st === 'play' && seat && L.run !== S.myRun) {
      S.myRun = L.run; S.loading = true; msg('ホストがゲームを始めました。ステージを読み込み中…');
      try {
        if (S.playing) A.leave(true);
        if (!(await A.load(L.stage))) { msg('ステージを読み込めませんでした'); return; }
        const n = L.turf ? 8 : 4, names = Array(n).fill(''); names[0] = L.list?.[0] || 'ホスト'; for (const s of Object.values(L.seats)) names[s.slot] = s.name;
        A.beginGuest(L.level, { slot: seat.slot, names, n }); S.playing = true;
        A.game.net.sendIn = inp => setP(guestP({ in: inp }));
      } finally { S.loading = false; }
    } else if (L.st === 'lobby' && S.playing) { A.leave(true); S.playing = false; msg('ホストがステージ選択に戻りました。次の開始を待っています'); }
    render();
  }

  function upd(id, p) {
    let d; try { d = JSON.parse(p); } catch (e) { return; }
    const was = S.mem.get(id); S.mem.set(id, d);
    if (S.role === 'host' && d.k === 'g') {
      if (d.in && S.playing && S.seats[id] && d.run === S.run) A.game.net.input(id, d.in);
      if (!was || was.n !== d.n) { pushLobby(); render(); }
    } else if (S.role === 'guest' && d.k === 'h') {
      S.hostId = id; const old = JSON.stringify(S.lob); S.lob = d.lob;
      if (d.g && S.playing && d.lob?.run === S.myRun) A.game.net.recv(d.g);
      if (JSON.stringify(d.lob) !== old) guestFollow();
    }
  }
  function gone(id) {
    const m = S.mem.get(id); S.mem.delete(id);
    if (S.role === 'host') { if (S.seats[id] && S.playing) A.game.net.drop(id); delete S.seats[id]; pushLobby(); render(); }
    else if (S.role === 'guest' && (id === S.hostId || m?.k === 'h')) { if (S.playing) { A.leave(true); S.playing = false; } send('leave'); reset(); msg('ホストが部屋を出たので、終わりました'); }
  }

  addEventListener('message', e => {
    if (e.source !== window.parent || !e.data || e.data.type !== 'pr_net' || !e.data.m) return;
    const m = e.data.m;
    if (m.type === 'pr_you') {
      out = Math.max(0, out - 1); if (!S.role || out > 0) return; clearTimeout(pendT); S.id = m.id; S.mem.clear(); for (const x of m.L || []) upd(x.id, x.p);
      if (S.role === 'host') { msg(''); pushLobby(); }
      else { setP(guestP()); if (![...S.mem.values()].some(x => x.k === 'h')) msg('ホストを待っています…'); else msg(''); }
      render();
    } else if (m.type === 'pr_err') {
      out = Math.max(0, out - 1); if (S.id || !S.role || out > 0) return;
      if (m.why === 'who') { setTimeout(() => { if (S.role && !S.id) sendJoin(); }, 1500); return; }
      if (S.role === 'host' && m.why === 'exists') { create(); return; }
      const why = { none: 'その合言葉の部屋は見つかりませんでした', full: '部屋がいっぱいです', name: '合言葉が正しくありません' }[m.why] || '部屋に入れませんでした';
      reset(); msg(why);
    } else if (m.type === 'pr_up') { for (const x of m.L || []) upd(x.id, x.p); }
    else if (m.type === 'pr_gone') gone(m.id);
  });

  function render() {
    const inRoom = !!(S.id && S.role);
    $('onA').hidden = inRoom || !!S.role; $('onB').hidden = !inRoom;
    const guest = inRoom && S.role === 'guest';
    $('list').hidden = guest; $('lv').hidden = guest || document.querySelector('[name=mode]:checked')?.value === 'walk';
    const mf = document.querySelector('[name=mode]').closest('fieldset'); mf.hidden = inRoom;
    if (inRoom) document.querySelector('[name=mode][value=game]').checked = true;
    if (!inRoom) return;
    $('onCode').textContent = S.code;
    const list = S.role === 'host' ? [name, ...guests().map(([, m]) => m.n)] : (S.lob?.list || []);
    $('onMem').replaceChildren(...list.map((n, i) => { const li = document.createElement('li'); li.textContent = (i ? '' : '👑 ') + n + (i > 7 ? '(満員・次の回まで見学)' : ''); return li; }),
      ...Array.from({ length: Math.max(0, 4 - list.length) }, () => { const li = document.createElement('li'); li.className = 'cpu'; li.textContent = 'CPU の仲間'; return li; }));
    $('onSay').textContent = S.role === 'host'
      ? (S.st === 'play' ? 'ゲーム中です' : '友だちに合言葉を伝えてね。下のステージを選ぶと、部屋のみんなで始まります（協力は4人・ナワバリバトルは8人まで。足りない分はCPU）。')
      : (S.lob?.st === 'play' && !S.lob?.seats?.[S.id] ? 'ゲーム中です。終わったら次の回から参加できます' : 'ホストがステージを選ぶのを待っています');
  }

  $('onMake').onclick = create;
  $('onJoin').onclick = () => join($('onIn').value.trim());
  $('onIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') join($('onIn').value.trim()); });
  $('onOut').onclick = leaveRoom;
  addEventListener('pagehide', () => { if (S.id) send('leave'); });
  window.__octoNet = () => ({ id: S.id, role: S.role, code: S.code, run: S.run, myRun: S.myRun, st: S.st, out, tries, playing: S.playing, mem: [...S.mem.entries()].map(([k, v]) => k + ':' + v.k + ':' + v.n), lob: S.lob });   // 動作確認用
  render();

  return {
    active: () => !!(S.id && S.role && S.playing),
    guest: () => S.role === 'guest' && !!S.id,
    beforeBegin(level) {
      if (S.role !== 'host' || !S.id) { A.game.net.cfg = null; A.game.net.send = null; return; }
      S.turf = !!A.isTurf?.(); const order = S.turf ? [4, 1, 5, 2, 6, 3, 7] : [1, 2, 3];   // ナワバリは2チームに交互に分ける
      S.seats = {}; guests().slice(0, order.length).forEach(([id, m], k) => { S.seats[id] = { slot: order[k], name: (m.n || 'ゲスト').slice(0, 10) }; });
      S.run++; S.st = 'play'; S.stage = A.current(); S.level = level; S.playing = true;
      A.game.net.cfg = { role: 'host', name, seats: Object.entries(S.seats).map(([id, s]) => ({ id, slot: s.slot, name: s.name })) };
      A.game.net.send = snap => setP({ k: 'h', n: name, lob: lob(), g: snap });
      pushLobby(); render();
    },
    afterLeave(ended) {
      if (S.role === 'host' && S.id) { S.playing = false; S.st = 'lobby'; A.game.net.send = null; pushLobby(); render(); }
      else if (S.role === 'guest' && S.id) { S.playing = false; if (!ended && S.lob?.st === 'play') leaveRoom(); else { msg('次の開始を待っています'); render(); } }
    }
  };
}
