/* ======================================================================
   ガチデュエルのオンライン対戦（人どうしの 1 vs 1）
   ・du_queue で待ち行列に入る → 2 人そろったら du_match（先に待っていた人が「ホスト」）
   ・試合中のやりとりは du_rel でそのまま相手へ中継（中身は数と短い文字だけに絞る・回数を制限）
   ・相手が抜けたら du_left。待っている人がいることはビル中にお知らせ（1 人 2 分に 1 回まで）
   ====================================================================== */
import type { WebSocket } from 'ws';

type Who = { n: string; muted: boolean };
type Wait = { ws: WebSocket; n: string; map: string; at: number };
type Match = { id: string; a: WebSocket; b: WebSocket; at: number };
const MAPS = new Set(['rooftop', 'harbor', 'shrine', 'alley']);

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
  const qInfo = () => queue.map(w => ({ n: w.n, map: w.map }));
  const tellQueue = () => queue.forEach(w => o.send(w.ws, { type: 'du_q', list: qInfo() }));
  const leaveQueue = (ws: WebSocket) => { const i = queue.findIndex(w => w.ws === ws); if (i >= 0) { queue.splice(i, 1); tellQueue(); } };
  function endMatch(ws: WebSocket, why: string) {
    const m = byWs.get(ws); if (!m) return;
    const other = m.a === ws ? m.b : m.a;
    byWs.delete(m.a); byWs.delete(m.b); matches.delete(m.id);
    o.send(other, { type: 'du_left', id: m.id, why });
  }
  return {
    count: () => queue.length,
    handle(ws: WebSocket, d: any) {
      const me = o.who(ws); if (!me) return;
      if (d.type === 'du_queue') {
        endMatch(ws, 'requeue'); leaveQueue(ws);
        const map = MAPS.has(d.map) ? d.map : 'rooftop';
        const other = queue.find(w => w.ws !== ws && w.ws.readyState === 1);
        if (other) {
          queue.splice(queue.indexOf(other), 1);
          const id = Math.random().toString(36).slice(2, 10), m: Match = { id, a: other.ws, b: ws, at: Date.now() };
          matches.set(id, m); byWs.set(other.ws, m); byWs.set(ws, m);
          const seed = Math.floor(Math.random() * 1e9);
          o.send(other.ws, { type: 'du_match', id, host: true, map: other.map, opp: me.n, seed });
          o.send(ws, { type: 'du_match', id, host: false, map: other.map, opp: other.n, seed });
          tellQueue();
          return;
        }
        queue.push({ ws, n: me.n, map, at: Date.now() }); tellQueue();
        if (!me.muted && Date.now() - (annAt.get(me.n) || 0) > 120000) { annAt.set(me.n, Date.now()); o.announce({ type: 'dojo_ann', kind: 'duel_wait', n: me.n, floor: 'B1F' }); }
        return;
      }
      if (d.type === 'du_cancel') { leaveQueue(ws); return; }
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
    onClose(ws: WebSocket) { leaveQueue(ws); endMatch(ws, 'disconnect'); }
  };
}
