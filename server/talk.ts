/* =====================================================================
   オンライン対戦中のチャット（全ゲーム共通）
   「いま同じ部屋で対戦・待ち合わせしている人」をサーバーが見つけて、その人たちだけに届ける。
   gc_on（話せるようになった）・gc_msg（ことば）・gc_off（終わり）・gc_err（送れなかった理由）
   ===================================================================== */
import type { WebSocket } from 'ws';
export type TalkGroup = { id: string; game: string; list: (WebSocket | null)[] };
type Msg = { i: number; f: string; n: string; s: string; t: number };
type Group = { id: string; game: string; mem: Set<WebSocket>; log: Msg[]; end: number; sig: string };
const LINGER = 60000, KEEP = 30, MAXLEN = 60;

export function createTalk(o: {
  all: () => Iterable<WebSocket>; find: (ws: WebSocket) => TalkGroup | null; send: (ws: WebSocket, d: any) => void;
  who: (ws: WebSocket) => { n: string; key: string; muted: boolean } | null; pid: (ws: WebSocket) => string; bad: (s: string) => boolean; note: (ws: WebSocket, s: string) => boolean;
}) {
  const G = new Map<string, Group>(), at = new Map<WebSocket, Group>(), rate = new WeakMap<WebSocket, number[]>(); let seq = Date.now() % 1e6;
  const open = (ws: WebSocket | null): ws is WebSocket => !!ws && ws.readyState === 1;
  const tell = (g: Group, ws: WebSocket) => o.send(ws, { type: 'gc_on', id: g.id, game: g.game, me: o.pid(ws), after: !!g.end, names: [...g.mem].filter(x => x !== ws && open(x)).map(x => ({ n: (o.who(x) || { n: '？' }).n, p: o.pid(x) })), log: g.log });
  function tick() {
    const now = Date.now(), live = new Map<string, { game: string; list: Set<WebSocket> }>();
    for (const ws of o.all()) { if (!open(ws)) continue; const f = o.find(ws); if (!f || live.has(f.id)) continue; live.set(f.id, { game: f.game, list: new Set(f.list.filter(open)) }); }
    for (const [id, l] of live) {
      let g = G.get(id); if (l.list.size < 2 && !g) continue;
      if (!g) G.set(id, g = { id, game: l.game, mem: new Set(), log: [], end: 0, sig: '' });
      if (l.list.size >= 2) { g.mem = l.list; g.end = 0; }
    }
    for (const g of [...G.values()]) {
      const l = live.get(g.id); if ((!l || l.list.size < 2) && !g.end) g.end = now + LINGER;      // 対戦が終わっても 1 分は「ありがとう」が言える
      for (const ws of [...g.mem]) if (!open(ws)) g.mem.delete(ws);
      if (g.end) for (const ws of [...g.mem]) { const f = o.find(ws); if (f && f.id !== g.id && G.has(f.id) && !G.get(f.id)!.end) g.mem.delete(ws); }   // 次の対戦へ移った人
      if ((g.end && g.end < now) || !g.mem.size) { G.delete(g.id); g.mem.clear(); }
    }
    /* 変わったところだけ知らせる */
    const nowAt = new Map<WebSocket, Group>(); for (const g of [...G.values()].sort((a, b) => b.end - a.end)) for (const ws of g.mem) nowAt.set(ws, g);   // 続いている部屋を優先
    for (const [ws] of at) if (!nowAt.has(ws)) { at.delete(ws); if (open(ws)) o.send(ws, { type: 'gc_off' }); }
    for (const g of G.values()) { const s = [...g.mem].map(w => o.pid(w) + (o.who(w) || { n: '' }).n).sort().join() + !!g.end, ch = s !== g.sig; g.sig = s; for (const ws of g.mem) if (nowAt.get(ws) === g && (ch || at.get(ws) !== g)) { at.set(ws, g); tell(g, ws); } }
  }
  const timer = setInterval(() => { try { tick(); } catch (e) { console.error('talk', e); } }, 1000); (timer as any).unref?.();
  return {
    handle(ws: WebSocket, d: any) {
      if (d.type !== 'gc_say') return; const g = at.get(ws), me = o.who(ws); if (!g || !me) { o.send(ws, { type: 'gc_err', why: 'none' }); return; }
      const s = String(typeof d.s === 'string' ? d.s : '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, ' ').trim().slice(0, MAXLEN); if (!s) return;
      if (me.muted) { o.send(ws, { type: 'gc_err', why: 'mute' }); return; }
      const now = Date.now(), r = (rate.get(ws) || []).filter(t => now - t < 8000); if (r.length >= 5) { o.send(ws, { type: 'gc_err', why: 'fast' }); return; } r.push(now); rate.set(ws, r);
      if (o.bad(s)) { o.send(ws, { type: 'gc_err', why: 'ng' }); return; }
      if (!o.note(ws, s)) { o.send(ws, { type: 'gc_err', why: 'mute' }); return; }      // 通報のとき、直近のことばとして運営に届く
      const m: Msg = { i: ++seq, f: o.pid(ws), n: me.n, s, t: now }; g.log.push(m); if (g.log.length > KEEP) g.log.shift();
      for (const x of g.mem) if (open(x)) o.send(x, { type: 'gc_msg', m, me: x === ws });
    },
    stop() { clearInterval(timer); }
  };
}
