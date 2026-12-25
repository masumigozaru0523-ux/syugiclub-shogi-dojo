// オンライン対戦の通信：このゲームは実戦タワーの中（iframe）で動くので、タワーの通信（WebSocket）を親の画面に頼んで使う。
// 親へ：{ type: 'duel_net', op: 'queue' | 'cancel' | 'peek' | 'leave' | 'rel', ... }
// 親から：{ type: 'duel_net', m: サーバーからのメッセージ（du_q / du_match / du_rel / du_left） }
export const NET = {
  can: window.parent !== window, on: false, host: false, guest: false, id: '', opp: '', map: '', ls: new Map(), waitList: [],
  post(op, extra) { try { window.parent.postMessage({ type: 'duel_net', op, ...extra }, location.origin); } catch { } },
  queue(map) { this.post('queue', { map }); },
  makeRoom(map, pub) { this.post('room_make', { map, pub: pub ? 1 : 0 }); },
  joinRoom(code) { this.post('room_join', { code: String(code) }); },
  cancel() { this.post('cancel'); },
  peek() { this.post('peek'); },
  br(m) { this.post('br', { m }); },
  leave() { if (this.on) this.post('leave'); this.on = false; },
  send(d) { if (this.on) this.post('rel', { id: this.id, d }); },
  listen(k, f) { this.ls.set(k, f); },
};
addEventListener('message', e => {
  if (e.source !== window.parent || !e.data || e.data.type !== 'duel_net' || !e.data.m) return;
  const m = e.data.m;
  if (/^br_|^du_(wait|ok)$/.test(m.type)) { NET.ls.get(m.type)?.(m); return; }
  if (m.type === 'du_q') { NET.waitList = m.list || []; NET.ls.get('queue')?.(NET.waitList); }
  else if (m.type === 'du_match') { NET.on = true; NET.id = m.id; NET.host = !!m.host; NET.guest = !m.host; NET.opp = String(m.opp || '相手').slice(0, 12); NET.map = m.map; NET.ls.get('match')?.(m); }
  else if (m.type === 'du_rel' && NET.on && m.id === NET.id && m.d) NET.ls.get('rel')?.(m.d);
  else if (m.type === 'du_left' && NET.on && m.id === NET.id) { NET.on = false; NET.ls.get('left')?.(m.why); }
  else if (m.type === 'du_room') NET.ls.get('room')?.(m);
  else if (m.type === 'du_room_err') NET.ls.get('roomerr')?.(m);
});
