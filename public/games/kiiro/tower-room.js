// 実戦タワーの中（iframe）で遊ぶとき：オンライン対戦の「部屋」を、タワーの通信（親の画面）を通して作る。
// ゲーム側は window.claude.use('room') の形で使う（join → presence / peers / onPeers / connected / leave）。
(function () {
  if (window.parent === window) return;
  const post = (op, extra) => { try { window.parent.postMessage(Object.assign({ type: 'pr_net', op }, extra || {}), location.origin) } catch (e) { } };
  let cur = null;
  addEventListener('message', e => {
    if (e.source !== window.parent || !e.data || e.data.type !== 'pr_net' || !e.data.m || !cur) return;
    const m = e.data.m;
    if (m.type === 'pr_you') { cur.id = m.id; for (const q of m.L || []) cur.set(q.id, q.p); cur.ok && cur.ok(); cur.ok = cur.ng = null }
    else if (m.type === 'pr_err') { const ng = cur.ng; cur.ok = cur.ng = null; if (ng) ng(m.why) }
    else if (m.type === 'pr_up') { for (const q of m.L || []) cur.set(q.id, q.p); cur.fire() }
    else if (m.type === 'pr_gone') { cur.peers.delete(m.id); cur.fire() }
  });
  const room = {
    /* name：「kiiro-合言葉」。opt.create：新しく作る（同じ名前があればエラー） */
    join(name, opt) {
      return new Promise((ok, ng) => {
        const r = cur = { id: null, peers: new Map(), mine: null, cbs: [], closed: false, ok, ng,
          set(id, p) { try { this.peers.set(id, JSON.parse(p)) } catch (e) { } },
          fire() { for (const f of this.cbs) try { f() } catch (e) { } } };
        post('join', { g: String(name).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40), create: opt && opt.create ? 1 : 0 });
        setTimeout(() => { if (r.ng) { const f = r.ng; r.ok = r.ng = null; f('timeout') } }, 10000);
      }).then(() => {
        const r = cur;
        return {
          onPeers(f, closed) { r.cbs.push(f); r.onClosed = closed },
          presence(p) { r.mine = p; post('set', { p: JSON.stringify(p) }); return Promise.resolve() },
          peers() { const a = []; if (r.id) a.push({ peer: r.id, kind: 'viewer', sameTab: true, presence: r.mine }); for (const [id, p] of r.peers) a.push({ peer: id, kind: 'viewer', sameTab: false, presence: p }); return a },
          connected() { return !r.closed },
          leave() { r.closed = true; post('leave'); if (cur === r) cur = null; return Promise.resolve() }
        };
      });
    }
  };
  window.claude = Object.assign(window.claude || {}, { use: k => k === 'room' ? room : null, tower: true });
})();
