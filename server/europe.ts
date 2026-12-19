/* ======================================================================
   ヨーロッパをコントロール（7F アミューズメント）のオンライン対戦（AI なし・2〜8 人）
   ・eu_make で 4 けたの番号の部屋を作る（作った人がホスト）→ eu_join で入る → eu_pick で国を選ぶ → ホストが eu_start
   ・ゲームの計算はホストのブラウザでする：ホストは eu_st（状態）・eu_ev（出来事）を全員へ、ほかの人は eu_cmd（操作）をホストへ
   ・ホストが抜けたら、次の人がホストになる（みんな同じ状態を持っているので続けられる）
   ・始まった部屋に同じ名前の人がもどってきたら、その国をまた動かせる
   ====================================================================== */
import type { WebSocket } from 'ws';

type Who = { n: string; muted: boolean };
type Mem = { ws: WebSocket | null; n: string; c: string };
type Room = { code: string; pub: boolean; started: boolean; host: string; mem: Mem[]; at: number };
const MAXP = 8;

export function createEurope(o: { send: (ws: WebSocket, d: any) => void; who: (ws: WebSocket) => Who | null; announce: (d: any) => void }) {
  const rooms = new Map<string, Room>();
  const byWs = new Map<WebSocket, Room>();
  const subs = new Set<WebSocket>();
  const rate = new WeakMap<WebSocket, { t: number; n: number; b: number }>();
  const annAt = new Map<string, number>();
  const info = (r: Room) => ({ code: r.code, pub: r.pub, started: r.started, host: r.host, mem: r.mem.map(m => ({ n: m.n, c: m.c, on: !!(m.ws && m.ws.readyState === 1) })) });
  const lobby = () => ({ type: 'eu_lobby', rooms: [...rooms.values()].filter(r => r.pub || r.started).map(r => ({ code: r.code, host: r.host, n: r.mem.filter(m => m.ws).length, started: r.started, pub: r.pub })).slice(0, 40) });
  let lobT: any = null;
  const tellLobby = () => { if (lobT) return; lobT = setTimeout(() => { lobT = null; const d = lobby(); subs.forEach(ws => { if (ws.readyState === 1) o.send(ws, d); else subs.delete(ws); }); }, 200); };
  const live = (r: Room) => r.mem.filter(m => m.ws && m.ws.readyState === 1);
  const tellRoom = (r: Room) => { const d = { type: 'eu_room', room: info(r) }; live(r).forEach(m => o.send(m.ws!, d)); };
  const hostWs = (r: Room) => { const m = r.mem.find(m => m.n === r.host); return m && m.ws && m.ws.readyState === 1 ? m.ws : null; };
  function leave(ws: WebSocket, why: string) {
    const r = byWs.get(ws); if (!r) return; byWs.delete(ws);
    const m = r.mem.find(m => m.ws === ws); if (!m) return;
    if (r.started || why === 'disconnect') m.ws = null; else r.mem.splice(r.mem.indexOf(m), 1);
    const left = live(r);
    if (!left.length) { if (why !== 'disconnect') { rooms.delete(r.code); tellLobby(); return; } setTimeout(() => { if (!live(r).length) { rooms.delete(r.code); tellLobby(); } }, 60000); return; }
    if (r.host === m.n) {
      /* ホストが切れた：つなぎ直しを 8 秒待ってから、次の人をホストにする */
      const give = () => { if (hostWs(r) || !rooms.has(r.code)) return; const nl = live(r); if (!nl.length) return; r.host = nl[0].n; o.send(nl[0].ws!, { type: 'eu_host' }); tellRoom(r); };
      if (why === 'disconnect') setTimeout(give, 8000); else give();
    }
    if (!r.started) r.mem = r.mem.filter(x => x.ws || why === 'disconnect');
    left.forEach(x => o.send(x.ws!, { type: 'eu_left', n: m.n, why }));
    tellRoom(r); tellLobby();
  }
  /* 回数と大きさの制限（ホストの状態は大きいので別のわく） */
  function ok(ws: WebSocket, bytes: number, maxN: number, maxB: number) {
    const now = Date.now(), r = rate.get(ws) || { t: now, n: 0, b: 0 };
    if (now - r.t > 1000) { r.t = now; r.n = 0; r.b = 0; }
    r.n++; r.b += bytes; rate.set(ws, r); return r.n <= maxN && r.b <= maxB;
  }
  const C_OK = /^[a-z]{2,3}$/;
  return {
    handle(ws: WebSocket, d: any) {
      const me = o.who(ws); if (!me) return;
      const t = d.type;
      if (t === 'eu_hello') {
        o.send(ws, { type: 'eu_me', n: me.n });
        let r = byWs.get(ws);
        /* つなぎ直したとき：同じ名前の席があれば、そこにもどす（ホストのままでいられる） */
        const code = String(d.code || '').replace(/\D/g, '').slice(0, 4);
        if (!r && code && rooms.has(code)) {
          const rr = rooms.get(code)!, seat = rr.mem.find(m => m.n === me.n);
          if (seat && (!seat.ws || seat.ws.readyState !== 1 || seat.ws === ws)) { seat.ws = ws; byWs.set(ws, rr); r = rr; tellRoom(rr); if (rr.started) { const h = hostWs(rr); if (h && h !== ws) o.send(h, { type: 'eu_need', n: me.n }); } }
        }
        if (r) o.send(ws, { type: 'eu_room', room: info(r) });
        return;
      }
      if (t === 'eu_lobby') { if (d.on) { subs.add(ws); o.send(ws, lobby()); } else subs.delete(ws); return; }
      if (t === 'eu_make') {
        leave(ws, 'leave');
        if (rooms.size > 100) { o.send(ws, { type: 'eu_err', why: '部屋がいっぱいです' }); return; }
        let code = ''; for (let k = 0; k < 50 && (!code || rooms.has(code)); k++) code = String(1000 + Math.floor(Math.random() * 9000));
        const r: Room = { code, pub: !!d.pub, started: false, host: me.n, mem: [{ ws, n: me.n, c: '' }], at: Date.now() };
        rooms.set(code, r); byWs.set(ws, r); tellRoom(r); tellLobby();
        if (r.pub && !me.muted && Date.now() - (annAt.get(me.n) || 0) > 120000) { annAt.set(me.n, Date.now()); o.announce({ type: 'dojo_ann', kind: 'europe_wait', n: me.n, floor: '7F' }); }
        return;
      }
      if (t === 'eu_join') {
        const code = String(d.code || '').replace(/\D/g, '').slice(0, 4), r = rooms.get(code);
        if (!r) { o.send(ws, { type: 'eu_err', why: code + ' の部屋はありません' }); return; }
        if (byWs.get(ws) === r) { tellRoom(r); return; }
        leave(ws, 'leave');
        const back = r.mem.find(m => m.n === me.n && (!m.ws || m.ws.readyState !== 1));
        if (r.started) {
          if (!back) { o.send(ws, { type: 'eu_err', why: 'この部屋はもう始まっています' }); return; }
          back.ws = ws; byWs.set(ws, r); tellRoom(r);
          const h = hostWs(r); if (h) o.send(h, { type: 'eu_need', n: me.n });          // ホストに今の状態を送ってもらう
          live(r).forEach(x => x.ws !== ws && o.send(x.ws!, { type: 'eu_back', n: me.n }));
          return;
        }
        if (back) { back.ws = ws; byWs.set(ws, r); tellRoom(r); return; }
        if (r.mem.some(m => m.n === me.n)) { o.send(ws, { type: 'eu_err', why: '同じ名前の人がもう入っています' }); return; }
        if (r.mem.length >= MAXP) { o.send(ws, { type: 'eu_err', why: '部屋がいっぱいです（8 人まで）' }); return; }
        r.mem.push({ ws, n: me.n, c: '' }); byWs.set(ws, r); tellRoom(r); tellLobby(); return;
      }
      const r = byWs.get(ws); if (!r) return;
      const m = r.mem.find(x => x.ws === ws); if (!m) return;
      if (t === 'eu_leave') { leave(ws, 'leave'); return; }
      if (t === 'eu_pick') {
        if (r.started) return; const c = String(d.c || '');
        if (c && (!C_OK.test(c) || r.mem.some(x => x !== m && x.c === c))) { o.send(ws, { type: 'eu_err', why: 'その国はほかの人が選んでいます' }); return; }
        m.c = c; tellRoom(r); return;
      }
      if (t === 'eu_start') {
        if (r.host !== m.n || r.started) return;
        const ms = live(r); if (ms.length < 2 || ms.some(x => !x.c)) { o.send(ws, { type: 'eu_err', why: '2 人以上で、全員が国を選ぶと始められます' }); return; }
        r.mem = ms; r.started = true; r.at = Date.now();
        ms.forEach(x => o.send(x.ws!, { type: 'eu_start', room: info(r) })); tellLobby(); return;
      }
      if (!r.started) return;
      if (t === 'eu_st' || t === 'eu_ev') {                     // ホスト → みんな（または 1 人）
        if (r.host !== m.n) return;
        const raw = typeof d.d === 'string' ? d.d : ''; if (!raw || raw.length > (t === 'eu_st' ? 400000 : 60000)) return;
        if (!ok(ws, raw.length, 30, 1500000)) return;
        const out = { type: t, d: raw };
        live(r).forEach(x => { if (x.ws !== ws && (!d.to || d.to === x.n)) o.send(x.ws!, out); });
        return;
      }
      if (t === 'eu_cmd') {                                     // ほかの人 → ホスト（だれの操作かはサーバーが付ける）
        if (r.host === m.n) return;
        const raw = typeof d.d === 'string' ? d.d : ''; if (!raw || raw.length > 4000 || !ok(ws, raw.length, 25, 40000)) return;
        const h = hostWs(r); if (h) o.send(h, { type: 'eu_cmd', from: m.c, n: m.n, d: raw });
        return;
      }
      if (t === 'eu_chat') {
        const s = String(d.s || '').slice(0, 80); if (!s || me.muted || !ok(ws, s.length, 4, 400)) return;
        live(r).forEach(x => o.send(x.ws!, { type: 'eu_chat', n: m.n, s }));
      }
    },
    onClose(ws: WebSocket) { subs.delete(ws); leave(ws, 'disconnect'); }
  };
}
