/* ======================================================================
   ガチデュエルのオンライン対戦（人どうしの 1 vs 1）
   ・du_queue で待ち行列に入る → 2 人そろったら du_match（先に待っていた人が「ホスト」）
   ・試合中のやりとりは du_rel でそのまま相手へ中継（中身は数と短い文字だけに絞る・回数を制限）
   ・相手が抜けたら du_left。待っている人がいることはビル中にお知らせ（1 人 2 分に 1 回まで）
   ・部屋：du_room_make で 4 けたの番号の部屋を作る → du_room_join で番号を入れた人と対戦（公開の部屋はロビーの一覧に出る）
   ・ロビー（B1F）：du_lobby で、待っている人・公開の部屋・対戦中の数を受け取る（変わるたびに届く）
   ====================================================================== */
import type { WebSocket } from 'ws';

type Who = { n: string; key: string; muted: boolean };
type Wait = { ws: WebSocket; n: string; map: string; at: number };
type Match = { id: string; a: WebSocket; b: WebSocket; ka: string; kb: string; at: number; off: number };
const GRACE = 15000;      // 試合中に通信が切れても、この間につなぎ直せば続けられる
const MAPS = new Set(['rooftop', 'harbor', 'shrine', 'alley', 'yard', 'temple', 'subway', 'forest', 'moon', 'mall', 'factory', 'town', 'yunagi', 'onsen', 'yuuen']);
type Room = { code: string; ws: WebSocket; n: string; map: string; pub: boolean; at: number };

/* 中継する中身：数・短い文字・数の配列だけを残す（深さ 3 まで） */
function clean(v: any, depth = 0): any {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0;
  if (typeof v === 'string') return v.slice(0, 24);
  if (typeof v === 'boolean') return v;
  if (Array.isArray(v)) return depth > 2 ? [] : v.slice(0, 16).map(x => clean(x, depth + 1));
  if (v && typeof v === 'object' && depth < 3) { const o: any = {}; let k = 0; for (const key of Object.keys(v)) { if (k++ > 24) break; if (/^[a-z]{1,4}$/i.test(key)) o[key] = clean(v[key], depth + 1); } return o; }
  return null;
}

export function createDuel(o: { send: (ws: WebSocket, d: any) => void; who: (ws: WebSocket) => Who | null; announce: (d: any) => void }) {
  const queue: Wait[] = [];
  const matches = new Map<string, Match>();
  const byWs = new Map<WebSocket, Match>();
  const rate = new WeakMap<WebSocket, { t: number; n: number }>();
  const annAt = new Map<string, number>();
  const rooms = new Map<string, Room>();
  const subs = new Set<WebSocket>();
  const lobbyInfo = () => ({ type: 'du_lobby', queue: queue.map(w => ({ n: w.n, map: w.map })), rooms: [...rooms.values()].filter(r => r.pub).map(r => ({ code: r.code, n: r.n, map: r.map })), nRooms: rooms.size, playing: matches.size });
  let lobT: any = null;
  const tellLobby = () => { if (lobT) return; lobT = setTimeout(() => { lobT = null; const d = lobbyInfo(); subs.forEach(ws => { if (ws.readyState === 1) o.send(ws, d); else subs.delete(ws); }); }, 150); };
  const closeRoom = (ws: WebSocket) => { for (const [c, r] of rooms) if (r.ws === ws) { rooms.delete(c); tellLobby(); } };
  function pair(a: { ws: WebSocket; n: string; map: string }, bws: WebSocket, bn: string, how: string) {
    const id = Math.random().toString(36).slice(2, 10), m: Match = { id, a: a.ws, b: bws, ka: (o.who(a.ws) || { key: '' }).key, kb: (o.who(bws) || { key: '' }).key, at: Date.now(), off: 0 };
    matches.set(id, m); byWs.set(a.ws, m); byWs.set(bws, m);
    const seed = Math.floor(Math.random() * 1e9);
    o.send(a.ws, { type: 'du_match', id, host: true, map: a.map, opp: bn, seed, how });
    o.send(bws, { type: 'du_match', id, host: false, map: a.map, opp: a.n, seed, how });
    tellLobby();
  }
  const qInfo = () => queue.map(w => ({ n: w.n, map: w.map }));
  const tellQueue = () => queue.forEach(w => o.send(w.ws, { type: 'du_q', list: qInfo() }));
  const leaveQueue = (ws: WebSocket) => { const i = queue.findIndex(w => w.ws === ws); if (i >= 0) { queue.splice(i, 1); tellQueue(); tellLobby(); } };
  function endMatch(ws: WebSocket, why: string) {
    const m = byWs.get(ws); if (!m) return;
    const other = m.a === ws ? m.b : m.a;
    byWs.delete(m.a); byWs.delete(m.b); matches.delete(m.id);
    o.send(other, { type: 'du_left', id: m.id, why });
    tellLobby();
  }
  const swp = setInterval(() => { const now = Date.now(); for (const m of [...matches.values()]) if (m.off && now - m.off > GRACE) endMatch(m.a.readyState === 1 ? m.b : m.a, 'disconnect'); }, 1500); (swp as any).unref?.();
  return {
    /* 運営：対戦・待っている部屋の一覧と、閉じる */
    adm: () => { const n = (w: WebSocket) => (o.who(w) || { n: '（切断中）' }).n; return [...[...matches.values()].map(m => ({ code: m.id, names: [n(m.a), n(m.b)], started: true, at: m.at, x: '' })), ...[...rooms.values()].map(r => ({ code: r.code, names: [r.n], started: false, at: r.at, x: r.map }))]; },
    admClose(code: string) { const m = matches.get(code); if (m) { byWs.delete(m.a); byWs.delete(m.b); matches.delete(code); for (const w of [m.a, m.b]) o.send(w, { type: 'du_left', id: m.id, why: 'admin' }); tellLobby(); return true; } const r = rooms.get(code); if (r) { rooms.delete(code); tellLobby(); return true; } return false; },
    peers(ws: WebSocket) { const m = byWs.get(ws); return m ? { id: 'du' + m.id, game: 'duel', list: [m.a, m.b] } : null; },
    admOut(ws: WebSocket) { endMatch(ws, 'leave'); leaveQueue(ws); closeRoom(ws); },
    count: () => queue.length,
    resume(ws: WebSocket, key: string) {
      if (!key || byWs.has(ws)) return;
      for (const m of matches.values()) { const side = m.ka === key ? 'a' : m.kb === key ? 'b' : ''; if (!side) continue; byWs.delete(m[side as 'a' | 'b']); m[side as 'a' | 'b'] = ws; byWs.set(ws, m); const other = side === 'a' ? m.b : m.a; if (other.readyState === 1) m.off = 0; o.send(ws, { type: 'du_ok', id: m.id }); o.send(other, { type: 'du_ok', id: m.id }); return; }
    },
    handle(ws: WebSocket, d: any) {
      const me = o.who(ws); if (!me) return;
      if (d.type === 'du_queue') {
        endMatch(ws, 'requeue'); leaveQueue(ws); closeRoom(ws);
        const map = MAPS.has(d.map) ? d.map : 'rooftop';
        const other = queue.find(w => w.ws !== ws && w.ws.readyState === 1 && w.n !== me.n);   // 同じ名前（同じ人の別のタブ）どうしでは組まない
        if (other) { queue.splice(queue.indexOf(other), 1); pair(other, ws, me.n, 'random'); tellQueue(); return; }
        queue.push({ ws, n: me.n, map, at: Date.now() }); tellQueue(); tellLobby();
        if (!me.muted && Date.now() - (annAt.get(me.n) || 0) > 120000) { annAt.set(me.n, Date.now()); o.announce({ type: 'dojo_ann', kind: 'duel_wait', n: me.n, floor: 'B1F' }); }
        return;
      }
      if (d.type === 'du_cancel') { leaveQueue(ws); closeRoom(ws); return; }
      if (d.type === 'du_lobby') { if (d.on) { subs.add(ws); o.send(ws, lobbyInfo()); } else subs.delete(ws); return; }
      if (d.type === 'du_room_make') {
        endMatch(ws, 'requeue'); leaveQueue(ws); closeRoom(ws);
        if (rooms.size > 200) { o.send(ws, { type: 'du_room_err', why: 'full' }); return; }
        let code = ''; for (let k = 0; k < 50 && (!code || rooms.has(code)); k++) code = String(1000 + Math.floor(Math.random() * 9000));
        const r: Room = { code, ws, n: me.n, map: MAPS.has(d.map) ? d.map : 'rooftop', pub: !!d.pub, at: Date.now() };
        rooms.set(code, r); o.send(ws, { type: 'du_room', code, map: r.map, pub: r.pub }); tellLobby();
        if (r.pub && !me.muted && Date.now() - (annAt.get(me.n) || 0) > 120000) { annAt.set(me.n, Date.now()); o.announce({ type: 'dojo_ann', kind: 'duel_wait', n: me.n, floor: 'B1F' }); }
        return;
      }
      if (d.type === 'du_room_join') {
        const code = String(d.code || '').replace(/\D/g, '').slice(0, 4), r = rooms.get(code);
        if (!r || r.ws.readyState !== 1) { if (r) rooms.delete(code); o.send(ws, { type: 'du_room_err', why: 'none', code }); tellLobby(); return; }
        if (r.ws === ws || r.n === me.n) { o.send(ws, { type: 'du_room_err', why: 'self', code }); return; }
        endMatch(ws, 'requeue'); leaveQueue(ws); closeRoom(ws);
        rooms.delete(code); pair(r, ws, me.n, 'room'); return;
      }
      if (d.type === 'du_peek') { o.send(ws, { type: 'du_q', list: qInfo() }); return; }
      if (d.type === 'du_leave') { endMatch(ws, 'leave'); return; }
      if (d.type === 'du_rel') {
        const m = byWs.get(ws); if (!m || m.id !== d.id) return;
        const now = Date.now(), r = rate.get(ws) || { t: now, n: 0 };
        if (now - r.t > 1000) { r.t = now; r.n = 0; } if (++r.n > 70) return; rate.set(ws, r);
        const raw = JSON.stringify(d.d || null); if (raw.length > 900) return;
        o.send(m.a === ws ? m.b : m.a, { type: 'du_rel', id: m.id, d: clean(d.d) });
        return;
      }
    },
    onClose(ws: WebSocket) { leaveQueue(ws); closeRoom(ws); subs.delete(ws); const m = byWs.get(ws); if (m) { m.off = Date.now(); o.send(m.a === ws ? m.b : m.a, { type: 'du_wait', id: m.id }); } }
  };
}
