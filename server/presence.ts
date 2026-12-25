/* ======================================================================
   「見せ合い」型のオンライン部屋（きいろ館の鬼ごっこ など、iframe のゲーム用）
   ・pr_join { g: 部屋の名前（ゲーム名-合言葉）, create } → pr_you { id }（create で同じ名前の部屋があれば pr_err）
   ・pr_set { p: 文字列（6.4万字まで） } で自分の「今の様子」を置く → 変わった人の分だけ、50ms ごとに部屋のみんなへ pr_up
   ・抜けた人は pr_gone。中身はサーバーでは読まない（大きさと回数だけ制限）
   ====================================================================== */
import type { WebSocket } from 'ws';

type Who = { n: string; key: string; muted: boolean };
type Mem = { ws: WebSocket; key: string; id: string; p: string; dirty: boolean; off: number };
type Room = { g: string; mem: Map<WebSocket, Mem>; at: number };
const GRACE = 20000;          // 通信が切れても、この間につなぎ直せば同じ席にもどれる
const MAXM = 10, MAXP = 64000;

export function createPresence(o: { send: (ws: WebSocket, d: any) => void; who: (ws: WebSocket) => Who | null }) {
  const rooms = new Map<string, Room>();
  const byWs = new Map<WebSocket, Room>();
  const rate = new WeakMap<WebSocket, { t: number; n: number; b: number }>();
  let seq = 0;
  function leave(ws: WebSocket) {
    const r = byWs.get(ws); if (!r) return; byWs.delete(ws);
    const m = r.mem.get(ws); r.mem.delete(ws);
    if (!r.mem.size) { rooms.delete(r.g); return; }
    if (m) for (const x of r.mem.values()) o.send(x.ws, { type: 'pr_gone', id: m.id });
  }
  function drop(r: Room, m: Mem) { r.mem.delete(m.ws); byWs.delete(m.ws); if (!r.mem.size) { rooms.delete(r.g); return; } for (const x of r.mem.values()) o.send(x.ws, { type: 'pr_gone', id: m.id }); }
  const swp = setInterval(() => { const now = Date.now(); for (const r of rooms.values()) for (const m of [...r.mem.values()]) if (m.off && now - m.off > GRACE) drop(r, m); }, 2000); (swp as any).unref?.();
  const you = (r: Room, m: Mem) => ({ type: 'pr_you', id: m.id, L: [...r.mem.values()].filter(x => x !== m && x.p).map(x => ({ id: x.id, p: x.p })) });
  /* 50ms ごとに、変わった様子だけを配る */
  const timer = setInterval(() => {
    for (const r of rooms.values()) {
      const ch = [...r.mem.values()].filter(m => m.dirty); if (!ch.length) continue;
      const L = ch.map(m => { m.dirty = false; return { id: m.id, p: m.p }; });
      for (const x of r.mem.values()) { if (x.ws.readyState !== 1 || (x.ws as any).bufferedAmount > 600000) continue; const mine = L.filter(e => e.id !== x.id); if (mine.length) o.send(x.ws, { type: 'pr_up', L: mine }); }
    }
  }, 50);
  (timer as any).unref?.();
  return {
    /* 運営：部屋の一覧（中身は読まないので、名前は接続から引く） */
    adm: () => [...rooms.values()].map(r => ({ code: r.g, game: r.g.split('-')[0], names: [...r.mem.values()].map(m => (o.who(m.ws) || { n: '（切断中）' }).n), started: true, at: r.at, x: '' })),
    admClose(code: string) { const r = rooms.get(code); if (!r) return null; const L = [...r.mem.values()].map(m => m.ws); for (const m of [...r.mem.values()]) { byWs.delete(m.ws); } rooms.delete(code); return L; },
    admOut(ws: WebSocket) { leave(ws); },
    peers(ws: WebSocket) { const r = byWs.get(ws); return r ? { id: 'pr' + r.g + '-' + r.at, game: r.g.split('-')[0], list: [...r.mem.values()].map(m => m.ws) } : null; },
    resume(ws: WebSocket, key: string) {
      if (byWs.has(ws)) return;
      for (const r of rooms.values()) for (const m of r.mem.values()) if (m.key === key && m.ws !== ws) { r.mem.delete(m.ws); byWs.delete(m.ws); m.ws = ws; m.off = 0; m.dirty = true; r.mem.set(ws, m); byWs.set(ws, r); o.send(ws, you(r, m)); return; }
    },
    handle(ws: WebSocket, d: any) {
      const me = o.who(ws); if (!me) { if (d.type === 'pr_join') o.send(ws, { type: 'pr_err', why: 'who' }); return; }
      if (d.type === 'pr_join') {
        const g = String(d.g || '').toLowerCase(); if (!/^[a-z0-9-]{3,40}$/.test(g)) { o.send(ws, { type: 'pr_err', why: 'name' }); return; }
        leave(ws);
        let r = rooms.get(g);
        if (d.create && r && r.mem.size) { o.send(ws, { type: 'pr_err', why: 'exists' }); return; }
        if (!d.create && !r && !d.any) { o.send(ws, { type: 'pr_err', why: 'none' }); return; }
        if (!r) { r = { g, mem: new Map(), at: Date.now() }; rooms.set(g, r); }
        if (r.mem.size >= MAXM) { o.send(ws, { type: 'pr_err', why: 'full' }); return; }
        const m: Mem = { ws, key: me.key, off: 0, id: 'p' + (++seq).toString(36), p: '', dirty: false };
        r.mem.set(ws, m); byWs.set(ws, r);
        o.send(ws, you(r, m));
        return;
      }
      const r = byWs.get(ws); if (!r) { if (d.type === 'pr_set') o.send(ws, { type: 'pr_lost' }); return; } const m = r.mem.get(ws); if (!m) return;
      if (d.type === 'pr_set') {
        const p = typeof d.p === 'string' ? d.p : ''; if (p.length > MAXP) return;
        const now = Date.now(), q = rate.get(ws) || { t: now, n: 0, b: 0 };
        if (now - q.t > 1000) { q.t = now; q.n = 0; q.b = 0; } q.n++; q.b += p.length; rate.set(ws, q);
        if (q.n > 40 || q.b > 1200000) return;
        m.p = p; m.dirty = true; return;
      }
      if (d.type === 'pr_leave') leave(ws);
    },
    onClose(ws: WebSocket) { const r = byWs.get(ws), m = r && r.mem.get(ws); if (m) m.off = Date.now(); }
  };
}
