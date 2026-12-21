(() => {
  let unlocked = false, bypass = false, state = { on: false, message: '' }, view = '';
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0d0b14;color:#f5e6c0;display:flex;align-items:center;justify-content:center;overflow:auto;font-family:sans-serif;text-align:center';
  document.documentElement.appendChild(box);
  ['keydown', 'keyup', 'keypress'].forEach(t => window.addEventListener(t, e => { if (view) e.stopImmediatePropagation(); }, true));
  const css = 'display:block;box-sizing:border-box;width:100%;margin:10px 0;padding:12px;font-size:16px;border-radius:8px;border:1px solid #c9a227';
  const input = (id, ph, type) => `<input id="${id}" type="${type}" placeholder="${ph}" autocomplete="off" style="${css};background:#1b1726;color:#fff">`;
  const btn = (id, label) => `<button id="${id}" style="${css};background:#c9a227;color:#111;cursor:pointer">${label}</button>`;
  const $ = id => box.querySelector('#' + id);
  const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then(r => r.ok ? r.json() : null).catch(() => null);

  function show(v) {
    view = v;
    box.style.display = v ? 'flex' : 'none';
    if (!v) return;
    const body = {
      lock: '<h2>🔒 実戦タワー</h2>' + input('pw', 'パスワード', 'password') + btn('go', '入る'),
      mente: '<h2>🛠️ メンテナンス中</h2><p id="msg"></p>',
      admin: '<h2>管理者メニュー</h2>' + input('apw', '管理者パスワード', 'password') + input('text', 'お知らせ文（任意）', 'text')
        + btn('on', 'メンテナンス開始') + btn('off', 'メンテナンス終了') + btn('enter', 'この端末だけ入る') + btn('back', '戻る'),
    }[v];
    box.innerHTML = `<div style="width:min(320px,86vw);padding:20px 0">${body}<p id="err"></p>`
      + (v === 'admin' ? '' : '<button id="adm" style="background:none;border:0;color:#888;cursor:pointer">管理者</button>') + '</div>';
    if (v === 'mente') $('msg').textContent = state.message || 'しばらくお待ちください。';
    if (v !== 'admin') $('adm').onclick = () => show('admin');
    if (v === 'lock') {
      const go = async () => {
        if (await post('/api/gate/unlock', { password: $('pw').value })) { unlocked = true; route(); }
        else $('err').textContent = 'パスワードが違います';
      };
      $('go').onclick = go;
      $('pw').onkeydown = e => { if (e.key === 'Enter') go(); };
    }
    if (v === 'admin') {
      const send = async extra => {
        const r = await post('/api/gate/admin', { password: $('apw').value, ...extra });
        if (!r) { $('err').textContent = '管理者パスワードが違うか、サーバーにつながりません'; return null; }
        state = r;
        return r;
      };
      const set = async on => { if (await send({ on, message: $('text').value })) $('err').textContent = on ? 'メンテナンスを開始しました' : 'メンテナンスを終了しました'; };
      $('on').onclick = () => set(true);
      $('off').onclick = () => set(false);
      $('enter').onclick = async () => { if (await send({})) { unlocked = bypass = true; route(); } };
      $('back').onclick = route;
    }
  }
  function route() { show(state.on && !bypass ? 'mente' : unlocked ? '' : 'lock'); }
  async function poll() {
    try { state = await (await fetch('/api/gate', { cache: 'no-store' })).json(); } catch {}
    const want = state.on && !bypass ? 'mente' : unlocked ? '' : 'lock';
    if (view !== 'admin' && view !== want) route();
  }
  show('lock');
  poll();
  setInterval(poll, 10000);
})();
