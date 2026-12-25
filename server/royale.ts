/* ======================================================================
   ガチデュエル「バトロワ」のオンライン（人は 30 人まで。足りない分はホストの画面が動かすボット）
   ・br_quick：同じマップ・人数の待合室に入る（なければ作る）。30 秒たつか、満員になるか、ホストが押すと始まる
   ・br_make / br_join：4 けたの番号の部屋（番号を教えた友だちだけ）。ホストが押すと始まる
   ・試合中の br_m は、中身を読まずに部屋のほかの人へ中継する（大きさと回数だけ制限）
   ・席は合言葉（key）で覚える。切れても 20 秒以内につなぎ直せば続けられる。ホストが止まったら自動で交代
   ====================================================================== */
import type { WebSocket } from 'ws';
type Who = { n: string; key: string; muted: boolean };
type Mem = { ws: WebSocket | null; key: string; n: string; i: number; off: number; gone: boolean; seen: number; box: any[] };
type Room = { code: string; pub: boolean; map: string; sq: number; started: boolean; host: Mem; mem: Mem[]; at: number; goAt: number; seed: number; seq: number };
const MAXP = 30, WAIT = 30000, GRACE = 20000, MAPS = new Set(['haruka', 'akane', 'yukine', 'nagisa', 'yoimachi']);

export function createRoyale(o: { send: (ws: WebSocket, d: any) => void; who: (ws: WebSocket) => Who | null; announce: (d: any) => void }) {
  const rooms = new Map<string, Room>(), byWs = new Map<WebSocket, Room>(), subs = new Set<WebSocket>(), rate = new WeakMap<WebSocket, { t: number; n: number; b: number }>(), annAt = new Map<string, number>();
  const on = (m: Mem): m is Mem & { ws: WebSocket } => !!(m.ws && m.ws.readyState === 1), live = (r: Room) => r.mem.filter(on);
  const info = (r: Room, m: Mem) => ({ type: 'br_room', code: r.code, pub: r.pub, map: r.map, sq: r.sq, me: m.i, host: r.host.i, left: r.goAt ? Math.max(0, r.goAt - Date.now()) : -1, mem: r.mem.filter(x => !x.gone).map(x => ({ i: x.i, n: x.n, on: on(x) })) });
  const tell = (r: Room) => live(r).forEach(m => o.send(m.ws, info(r, m)));
  const all = (r: Room, d: any, ex?: Mem) => live(r).forEach(m => m !== ex && o.send(m.ws, d));
  const list = () => ({ type: 'br_list', rooms: [...rooms.values()].filter(r => r.pub && !r.started).map(r => ({ code: r.code, map: r.map, sq: r.sq, n: r.mem.length })), playing: [...rooms.values()].filter(r => r.started).reduce((s, r) => s + live(r).length, 0) });
  let lt: any = null; const tellList = () => { if (lt) return; lt = setTimeout(() => { lt = null; const d = list(); subs.forEach(ws => ws.readyState === 1 ? o.send(ws, d) : subs.delete(ws)); }, 200); };
  function setHost(r: Room) { const c = live(r).filter(m => m !== r.host).sort((a, b) => b.seen - a.seen)[0] || live(r)[0]; if (!c) return; r.host = c; if (r.started) all(r, { type: 'br_host', i: c.i }); else tell(r); }
  function out(r: Room, m: Mem) { m.gone = true; m.ws = null; if (!r.started) r.mem = r.mem.filter(x => x !== m); const L = live(r); if (!L.length && !r.mem.some(x => !x.gone)) { rooms.delete(r.code); tellList(); return; } all(r, { type: 'br_left', i: m.i, n: m.n }); if (r.host === m) setHost(r); if (!r.started) tell(r); tellList(); }
  function quit(ws: WebSocket) { const r = byWs.get(ws); if (!r) return; byWs.delete(ws); const m = r.mem.find(x => x.ws === ws); if (m) out(r, m); }
  function start(r: Room) {
    if (r.started) return; r.mem = r.mem.filter(on); if (!r.mem.length) { rooms.delete(r.code); return; } if (!r.mem.includes(r.host)) r.host = r.mem[0];
    r.started = true; r.at = Date.now(); r.goAt = 0; r.seed = 1 + Math.floor(Math.random() * 2e9); const mem = r.mem.map(m => ({ i: m.i, n: m.n })); live(r).forEach(m => { m.seen = Date.now(); o.send(m.ws, { type: 'br_start', code: r.code, map: r.map, sq: r.sq, seed: r.seed, mem, me: m.i, host: r.host.i }); }); tellList();
  }
  function add(r: Room, ws: WebSocket, me: Who) { let n = me.n || 'ゲスト', k = 2; while (r.mem.some(m => m.n === n)) n = me.n + '(' + k++ + ')'; const m: Mem = { ws, key: me.key, n, i: r.seq++, off: 0, gone: false, seen: Date.now(), box: [] }; r.mem.push(m); byWs.set(ws, r); return m; }
  function make(ws: WebSocket, me: Who, d: any, pub: boolean) {
    if (rooms.size > 100) { o.send(ws, { type: 'br_err', why: '部屋がいっぱいです' }); return null; } let code = ''; for (let k = 0; k < 50 && (!code || rooms.has(code)); k++) code = String(1000 + Math.floor(Math.random() * 9000));
    const r: Room = { code, pub, map: MAPS.has(d.map) ? d.map : 'haruka', sq: d.sq === 3 ? 3 : 1, started: false, host: null as any, mem: [], at: Date.now(), goAt: pub ? Date.now() + WAIT : 0, seed: 0, seq: 0 }; rooms.set(code, r); r.host = add(r, ws, me); tell(r); tellList();
    if (pub && !me.muted && Date.now() - (annAt.get(me.n) || 0) > 120000) { annAt.set(me.n, Date.now()); o.announce({ type: 'dojo_ann', kind: 'royale_wait', n: me.n, floor: 'B1F' }); } return r;
  }
  const timer = setInterval(() => { const now = Date.now(); for (const r of [...rooms.values()]) try {
    for (const m of [...r.mem]) if (!m.gone && !on(m) && m.off && now - m.off > (r.started ? GRACE : 8000)) out(r, m); if (!rooms.has(r.code)) continue;
    if (!r.started) { if (r.goAt && now >= r.goAt) start(r); else if (!r.pub && now - r.at > 30 * 60e3) rooms.delete(r.code); continue; }
    if ((!on(r.host) || now - r.host.seen > 5000) && live(r).some(m => m !== r.host && now - m.seen < 3000)) setHost(r);
    if (now - r.at > 25 * 60e3) { all(r, { type: 'br_err', why: '時間切れで終わりました' }); r.mem.forEach(m => m.ws && byWs.delete(m.ws)); rooms.delete(r.code); }
  } catch (e) { console.error('royale tick', e); } }, 1000); (timer as any).unref?.();
  /* 位置の知らせは、人ごとに 90ms ぶんを 1 通にまとめて送る（30 人いても 1 人あたり 1 秒 11 通）。受け手がつまっている時は古い分を捨てる */
  const flush = setInterval(() => { for (const r of rooms.values()) if (r.started) for (const m of r.mem) { if (!m.box.length) continue; if (on(m) && (m.ws as any).bufferedAmount < 90000) o.send(m.ws, { type: 'br_m', L: m.box.map(b => [b[0], b[1]]), h: r.host.i }); m.box = []; } }, 90); (flush as any).unref?.();
  return {
    /* 運営：部屋の一覧と、閉じる */
    adm: () => [...rooms.values()].map(r => ({ code: r.code, names: r.mem.filter(m => !m.gone).map(m => m.n), started: r.started, at: r.at, x: r.map + (r.sq > 1 ? '・3人チーム' : '') })),
    admClose(code: string) { const r = rooms.get(code); if (!r) return false; all(r, { type: 'br_err', why: '運営がこの部屋を閉じました' }); r.mem.forEach(m => m.ws && byWs.delete(m.ws)); rooms.delete(code); tellList(); return true; },
    admOut(ws: WebSocket) { quit(ws); },
    peers(ws: WebSocket) { const r = byWs.get(ws); return r ? { id: 'br' + r.code + '-' + ((r as any).born ??= Date.now()), game: 'royale', list: r.mem.map(m => m.ws) } : null; },
    resume(ws: WebSocket, key: string) { if (byWs.has(ws)) return; for (const r of rooms.values()) { const m = r.mem.find(x => x.key === key && !x.gone); if (!m || m.ws === ws) continue; if (m.ws) byWs.delete(m.ws); m.ws = ws; m.off = 0; m.seen = Date.now(); byWs.set(ws, r); if (r.started) { o.send(ws, { type: 'br_host', i: r.host.i }); all(r, { type: 'br_back', i: m.i }, m); } else tell(r); return; } },
    handle(ws: WebSocket, d: any) {
      const me = o.who(ws); if (!me) return; const t = d.type;
      if (t === 'br_lobby') { if (d.on) { subs.add(ws); o.send(ws, list()); } else subs.delete(ws); return; }
      if (t === 'br_m') {
        const r = byWs.get(ws), m = r && r.mem.find(x => x.ws === ws); if (!r || !m || !r.started) return; m.seen = Date.now(); const raw = typeof d.d === 'string' ? d.d : ''; if (!raw || raw.length > 9000) return;
        const now = Date.now(), q = rate.get(ws) || { t: now, n: 0, b: 0 }; if (now - q.t > 1000) { q.t = now; q.n = 0; q.b = 0; } q.n++; q.b += raw.length; rate.set(ws, q); if (q.n > 140 || q.b > 260000) return;
        const e = { type: 'br_m', f: m.i, d: raw, h: r.host.i }, st = !!d.s; for (const x of live(r)) { if (x === m || (d.to != null && d.to !== x.i)) continue; if (st) { const k = x.box.findIndex(b => b[0] === m.i && b[2] === (raw.length > 400 ? 1 : 0)); if (k >= 0) x.box[k][1] = raw; else x.box.push([m.i, raw, raw.length > 400 ? 1 : 0]); } else o.send(x.ws, e); } return;
      }
      if (t === 'br_leave') { quit(ws); return; }
      if (t === 'br_quick') { quit(ws); const map = MAPS.has(d.map) ? d.map : '', sq = d.sq === 3 ? 3 : 1, r = [...rooms.values()].find(x => x.pub && !x.started && x.sq === sq && (!map || x.map === map) && live(x).length < MAXP && !x.mem.some(m => m.key === me.key)); if (r) { add(r, ws, me); const L = r.goAt - Date.now(); if (r.mem.length >= MAXP) r.goAt = Date.now() + 3000; else if (L < 9000) r.goAt = Date.now() + 9000; tell(r); tellList(); } else make(ws, me, { ...d, map: map || [...MAPS][Math.floor(Math.random() * MAPS.size)] }, true); return; }
      if (t === 'br_make') { quit(ws); make(ws, me, d, false); return; }
      if (t === 'br_join') { const code = String(d.code || '').replace(/\D/g, '').slice(0, 4), r = rooms.get(code); if (!r) { o.send(ws, { type: 'br_err', why: '部屋 ' + code + ' はありません' }); return; } if (r.started) { o.send(ws, { type: 'br_err', why: 'その部屋はもう始まっています' }); return; } if (r.mem.length >= MAXP) { o.send(ws, { type: 'br_err', why: '部屋がいっぱいです（30 人まで）' }); return; } if (byWs.get(ws) !== r) { quit(ws); add(r, ws, me); } tell(r); tellList(); return; }
      if (t === 'br_go') { const r = byWs.get(ws); if (r && r.host.ws === ws) start(r); return; }
      if (t === 'br_set') { const r = byWs.get(ws); if (r && !r.started && r.host.ws === ws && !r.pub) { if (MAPS.has(d.map)) r.map = d.map; if (d.sq) r.sq = d.sq === 3 ? 3 : 1; tell(r); } }
    },
    onClose(ws: WebSocket) { subs.delete(ws); const r = byWs.get(ws); if (!r) return; byWs.delete(ws); const m = r.mem.find(x => x.ws === ws); if (m) { m.ws = null; m.off = Date.now(); if (!r.started) tell(r); } }
  };
}
